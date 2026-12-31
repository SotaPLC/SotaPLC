// HTTP download in pieces.
#include "pull.h"
#include <stdlib.h>
#include <string.h>

enum { HEAD, BODY };
static struct pl_state {
  const pl_net *net;
  const pl_sink *sink;
  void *ctx;
  uint32_t max, len, got, seen;
  uint16_t ln;
  int16_t code;
  uint8_t st, first, begun, hasLen, packed;
  char line[96];
  uint8_t buf[PL_CHUNK];
} *S;
#define P (*S)

static int lower(int c) { return c >= 'A' && c <= 'Z' ? c + 32 : c; }
static int starts(const char *s, const char *word) {
  while (*word) if (lower((unsigned char)*s++) != *word++) return 0;
  return 1;
}

static int finish(int code, int abort) {
  if (abort && P.begun) P.sink->abort(P.ctx);
  P.net->close();
  free(S);
  S = NULL;
  return code;
}

static int header(void) {
  P.line[P.ln] = 0;
  if (P.first) {
    P.first = 0;
    if (P.ln < 12 || memcmp(P.line, "HTTP/", 5)) return 502;
    P.code = (int16_t)((P.line[9] - '0') * 100 + (P.line[10] - '0') * 10 + (P.line[11] - '0'));
    return P.code >= 100 && P.code <= 599 ? 0 : 502;
  }
  if (P.ln) {
    if (starts(P.line, "content-length:")) {
      const char *s = P.line + 15;
      uint32_t n = 0, digits = 0;
      while (*s == ' ') s++;
      while (*s >= '0' && *s <= '9' && digits < 9) { n = n * 10 + (uint32_t)(*s++ - '0'); digits++; }
      if (digits && (*s == 0 || *s == ' ')) { P.len = n; P.hasLen = 1; } else P.hasLen = 2;
    } else if (starts(P.line, "content-encoding:")) P.packed = 1;
    return 0;
  }
  if (P.code != 200) return P.code;
  if (P.packed) return 415;
  if (P.hasLen == 2) return 413;
  if (!P.hasLen || !P.len) return 411;
  if (P.len > P.max) return 413;
  int code = P.sink->begin(P.ctx, P.len);
  if (code) return code;
  P.begun = 1;
  P.st = BODY;
  return 0;
}

#if PL_TLS
static const pl_net *TLS;
void pl_tls(const pl_net *net) { TLS = net; }
#endif

int pl_start(const pl_net *net, const pl_sink *sink, void *ctx, const char *url, uint32_t max) {
  char host[44];
  uint32_t n = 0, port = 80;
  if (S) return 409;
#if PL_TLS
  int tls = url && !strncmp(url, "https://", 8);
  if (!url || (!tls && strncmp(url, "http://", 7))) return 400;
  const char *h = url + 7 + tls, *p = h;
  if (tls) port = 443;
#else
  if (!url || strncmp(url, "http://", 7)) return 400;
  const char *h = url + 7, *p = h;
#endif
  while (*p && *p != '/' && *p != ':') {
    char c = *p++;
    if (!((c >= 'a' && c <= 'z') || (c >= 'A' && c <= 'Z') || (c >= '0' && c <= '9') || c == '.' || c == '-') || n >= sizeof host - 1) return 400;
    host[n++] = c;
  }
  host[n] = 0;
  if (!n) return 400;
  if (*p == ':') {
    uint32_t digits = 0;
    for (port = 0, p++; *p >= '0' && *p <= '9' && digits < 5; p++, digits++) port = port * 10 + (uint32_t)(*p - '0');
    if (!digits || !port || port > 65535 || (*p && *p != '/')) return 400;
  }
  const char *path = *p ? p : "/";
  size_t pn = strlen(path);
  if (pn > 200) return 400;
  for (size_t i = 0; i < pn; i++) if ((unsigned char)path[i] <= ' ' || path[i] == 0x7f) return 400;
#if PL_TLS
  if (tls) {
    if (!TLS) return 501;
    net = TLS;
  }
#endif
  S = (struct pl_state *)calloc(1, sizeof *S);
  if (!S) return 503;
  if (!net->connect(host, (uint16_t)port)) { free(S); S = NULL; return 502; }
  P.net = net; P.sink = sink; P.ctx = ctx; P.max = max;
  P.first = 1; P.seen = net->now();
  char *q = (char *)P.buf;
  memcpy(q, "GET ", 4); q += 4;
  memcpy(q, path, pn); q += pn;
  memcpy(q, " HTTP/1.0\r\nHost: ", 17); q += 17;
  memcpy(q, host, n); q += n;
  memcpy(q, "\r\n\r\n", 4); q += 4;
  if (!net->send(P.buf, (uint32_t)(q - (char *)P.buf))) return finish(502, 0);
  return 0;
}

int pl_step(void) {
  if (!S) return 502;
  int r = P.net->recv(P.buf, PL_CHUNK);
  uint32_t now = P.net->now();
  if (r == 0) return now - P.seen > PL_SILENCE_MS ? finish(504, 1) : 0;
#if PL_TLS
  if (r == -2) return finish(495, 1);
#endif
  if (r < 0) return finish(502, 1);
  P.seen = now;
  uint32_t i = 0, n = (uint32_t)r;
  while (P.st == HEAD && i < n) {
    char c = (char)P.buf[i++];
    if (c == '\n') {
      if (P.ln && P.line[P.ln - 1] == '\r') P.ln--;
      int code = header();
      P.ln = 0;
      if (code) return finish(code, 0);
    } else if (P.ln < sizeof P.line - 1) P.line[P.ln++] = c;
  }
  if (P.st != BODY || i >= n) return 0;
  uint32_t take = n - i < P.len - P.got ? n - i : P.len - P.got;
  if (!P.sink->write(P.ctx, P.buf + i, take)) return finish(500, 1);
  P.got += take;
  if (P.got < P.len) return 0;
  int code = P.sink->end(P.ctx);
  return finish(code ? code : 200, 0);
}

void pl_stop(void) {
  if (S) finish(0, 1);
}
int pl_busy(void) { return S != NULL; }
uint32_t pl_got(void) { return S ? P.got : 0; }
uint32_t pl_len(void) { return S && P.hasLen == 1 ? P.len : 0; }
