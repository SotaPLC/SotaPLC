// Wi-Fi, HTTP server, web documents and the 1 ms tick.
#include "sota.h"
#include "dna.h"
#include "link.h"
#include "uart.h"
#include "dbg.h"
#include "start.h"
#include "wifi_logic.h"
#include "store.h"
extern "C" {
#include "block.h"
#include "docs.h"
#if !defined(ESP32)
extern uint32_t _FS_start, _FS_end;
#endif
}
#if defined(ESP32)
#include <WiFi.h>
#define SOTA_CHIP "esp32"
#define FS_PTR sota_fs_map
#define FS_OFF sota_fs_off
#define FS_LEN sota_fs_len
void port_stat();
#else
#include <ESP8266WiFi.h>
#include <core_esp8266_waveform.h>
#define SOTA_CHIP "esp8266"
#define FS_PTR ((const uint8_t *)&_FS_start)
#define FS_OFF ((uint32_t)&_FS_start - 0x40200000)
#define FS_LEN ((uint32_t)&_FS_end - (uint32_t)&_FS_start)
#endif
#include <stdarg.h>

static const size_t SEG_MAX = 30;
static const size_t PATH_MAX_ = 128;
static const char WEB[] = "/";
static const size_t WEBN = sizeof WEB - 1;
static const uint32_t IO_TIMEOUT = 20000;
#ifdef ESP32
static const int CONNS = 8;
static const int WS_SUBS = 12;
#else
static const int CONNS = 4;
static const int WS_SUBS = 6;
#endif
static const uint32_t WS_TXMAX = 12288;
static const size_t STEP = 512;

enum { ST_FREE, ST_HEAD, ST_DRAIN, ST_DOC, ST_BODY, ST_MEM, ST_FW, ST_PUT, ST_FLUSH, ST_WS };
#if defined(ESP32)
enum { ST_DAV = ST_WS + 1 };
#include SOTA_PORT_CONN
#endif

struct Conn {
  WiFiClient c;
  uint8_t st = ST_FREE;
  uint32_t t;
  char line[300]; uint16_t n; bool first, tooLong;
  char method[10], path[PATH_MAX_ + 8];
  char user[18], role[14];
  long len, left;
  uint32_t xsize;
  uint32_t boot;
  uint8_t kind; bool cgz;
  bool gzip, expect, bad, head, raw, cookie, ver, renew;
  int code;
  const char *loc;
  const uint8_t *doc; uint32_t docLen, docPos;
  uint8_t phase;
  uint8_t *mem; uint32_t memLen, memPos;
  char out[640]; uint16_t outLen, outPos;
  bool ws, wskip; char wkey[28]; uint8_t whdr, wneed, wmask[4]; uint32_t wlen, wgot;
  uint8_t *tx; uint32_t txLen, txPos, rxAt, pingAt, pubAt;
  char subs[WS_SUBS][32]; uint32_t gens[WS_SUBS];
  bool dsub; uint32_t dstamp;
#if defined(ESP32)
  bool keep;
  FilesConn f;
#endif
};

static WiFiServer server(80);
static Conn conns[CONNS];
static bool apOn = false;
static bool moved;
static inline void touch(Conn &k) { k.t = millis(); moved = true; }
static uint32_t lastLoop = 0, maxGap = 0, nAcc = 0, nTimeout = 0;
static uint8_t lastReason = 0;

static volatile uint32_t tickCount = 0, tickMaxUs = 0, tickLast = 0;
static void (*volatile tickFn)() = nullptr;

#if defined(ESP32)
void IRAM_ATTR sota_tick(uint32_t us) {
  if (tickCount && us > tickMaxUs) tickMaxUs = us;
  tickLast = us;
  tickCount++;
  if (tickFn) tickFn();
}
#else
static IRAM_ATTR uint32_t tickIsr() {
  static const uint32_t PERIOD = F_CPU / 1000;
  uint32_t now = ESP.getCycleCount(), dt = now - tickLast;
  if (tickCount && dt < PERIOD - 400) return PERIOD - dt;
  if (tickCount) {
    uint32_t us = dt / (F_CPU / 1000000);
    if (us > tickMaxUs) tickMaxUs = us;
  }
  tickLast = now;
  tickCount++;
  if (tickFn) tickFn();
  return PERIOD;
}
#endif

void sota_on_tick(void (*fn)()) { tickFn = fn; }
uint32_t sota_ticks() { return tickCount; }

static int hexv(char c) {
  if (c >= '0' && c <= '9') return c - '0';
  c |= 0x20;
  return (c >= 'a' && c <= 'f') ? c - 'a' + 10 : -1;
}

static bool cleanPath(const char *in, char *out) {
  if (!strncmp(in, "http://", 7)) { in = strchr(in + 7, '/'); if (!in) in = "/"; }
  if (*in != '/') return false;
  size_t n = 0, seg = 0;
  bool dots = true;
  for (const char *p = in; *p && *p != '?' && *p != '#'; p++) {
    char c = *p;
    if (c == '%') {
      int a = hexv(p[1]), b = a < 0 ? -1 : hexv(p[2]);
      if (b < 0) return false;
      c = (char)(a * 16 + b);
      p += 2;
    }
    if ((uint8_t)c < 0x20 || c == '\\') return false;
    if (c == '/') {
      if (seg && dots) return false;
      if (n && out[n - 1] == '/') continue;
      seg = 0; dots = true;
    } else {
      if (++seg > SEG_MAX) return false;
      if (c != '.') dots = false;
    }
    if (n >= PATH_MAX_) return false;
    out[n++] = c;
  }
  if (seg && dots) return false;
  if (n > 1 && out[n - 1] == '/') n--;
  out[n] = 0;
  return true;
}

static bool fsPath(const char *in, char *out, bool *raw) {
  *raw = false;
  return cleanPath(in, out);
}
static void urlFor(const Conn &k, const char *fs, char *out, size_t cap) { (void)k; snprintf(out, cap, "%s", fs); }

static void outf(Conn &k, const char *fmt, ...) {
  va_list ap;
  va_start(ap, fmt);
  int n = vsnprintf(k.out + k.outLen, sizeof k.out - k.outLen, fmt, ap);
  va_end(ap);
  if (n > 0) k.outLen = (uint16_t)min((size_t)(k.outLen + n), sizeof k.out - 1);
}

static void flushOut(Conn &k) {
  if (k.outPos >= k.outLen) { k.outPos = k.outLen = 0; return; }
  int room = k.c.availableForWrite();
  if (room <= 0) return;
  size_t n = min((size_t)room, (size_t)(k.outLen - k.outPos));
  k.outPos += k.c.write((const uint8_t *)k.out + k.outPos, n);
  touch(k);
  if (k.outPos >= k.outLen) k.outPos = k.outLen = 0;
}

static void reply(Conn &k, int code, const char *text, const char *extra = "", const char *body = "") {
  outf(k, "HTTP/1.1 %d %s\r\nConnection: close\r\nContent-Length: %u\r\n%s\r\n%s", code, text, (unsigned)strlen(body), extra, body);
  k.st = ST_FLUSH;
}

static void replyCode(Conn &k, int code) {
  static const struct { int c; const char *t; } T[] = {
    {201, "Created"}, {204, "No Content"}, {400, "Bad Request"}, {401, "Unauthorized"}, {403, "Forbidden"}, {404, "Not Found"},
    {405, "Method Not Allowed"}, {409, "Conflict"}, {411, "Length Required"}, {412, "Precondition Failed"},
    {500, "Internal Server Error"}, {507, "Insufficient Storage"}};
  for (auto &x : T) if (x.c == code) return reply(k, code, x.t);
  if (code == 503) return reply(k, 503, "Busy", "Retry-After: 2\r\n");
  reply(k, code, "Error");
}

#if defined(ESP32)
#include SOTA_PORT_SERVE
#endif
static void wsBus(void *ctx, const char *group, const uint8_t *rec, uint32_t n);
static void closeConn(Conn &k) {
#if defined(ESP32)
  filesClose(k);
#endif
  if (k.st == ST_WS) dbg_forget(wsBus, &k);
  if (k.mem) { free(k.mem); k.mem = nullptr; }
  if (k.tx) { free(k.tx); k.tx = nullptr; }
  if (k.st == ST_FW) fw_abort();
  if (k.st == ST_PUT) dc_abort();
  k.c.stop(1);
  k.st = ST_FREE;
}

static uint32_t docFlash() { return FS_OFF; }
static void dcRead(uint32_t off, void *dst, uint32_t n) { memcpy_P(dst, FS_PTR + off, n); }
static int dcWrite(uint32_t off, const void *src, uint32_t n) { return ESP.flashWrite(docFlash() + off, (const uint32_t *)src, n); }
static int dcErase(uint32_t off) { ESP.wdtFeed(); return ESP.flashEraseSector((docFlash() + off) / DC_SECT); }
static void *dcAlloc(uint32_t n) { return malloc(n); }
static void dcFree(void *p) { free(p); }
static dc_flash docArea = { 0, dcRead, dcWrite, dcErase, dcAlloc, dcFree };

static void docsSetup() {
  uint32_t whole = FS_LEN;
  docArea.size = whole > SOTA_DATA_AREA ? (whole - SOTA_DATA_AREA) & ~(DC_SECT - 1) : 0;
#if defined(ESP32)
  filesSetup();
#endif
  dc_init(&docArea);
}

static const char *docMime(const char *p) {
  const char *s = strrchr(p, '/'), *e = strrchr(s ? s : p, '.');
  if (!e) return "text/html; charset=utf-8";
  if (!strcmp(e, ".js")) return "text/javascript; charset=utf-8";
  if (!strcmp(e, ".css")) return "text/css; charset=utf-8";
  if (!strcmp(e, ".json")) return "application/json";
  if (!strcmp(e, ".svg")) return "image/svg+xml";
  if (!strcmp(e, ".png")) return "image/png";
  return "application/octet-stream";
}

static void sendDoc(Conn &k, const dc_doc &d, const char *path) {
#if defined(ESP32)
  if (docs_files()) { filesClose(k); k.f.rd = fl_open(path); if (!k.f.rd) return replyCode(k, 404); }
#endif
  k.doc = FS_PTR + d.data; k.docLen = d.len; k.docPos = 0;
  char ck[160] = "";
  if (k.renew) dna_keep_cookie(k.user, ck, sizeof ck);
  outf(k, "HTTP/1.1 200 OK\r\nConnection: close\r\nContent-Type: %s\r\nContent-Length: %u\r\n%s%sCache-Control: %s\r\n\r\n", docMime(path), (unsigned)k.docLen, d.gz ? "Content-Encoding: gzip\r\n" : "", ck,
       k.ver && d.kind != 4 ? "public, max-age=31536000, immutable" : "no-cache");
  k.st = (k.head || !k.docLen) ? ST_FLUSH : ST_DOC;
}

static void startDoc(Conn &k) {
  if (dc_busy()) return replyCode(k, 503);
  dc_doc d;
  if (dc_find(k.path, &d) && d.kind < 3 && (!d.kind || dna_web_node(k.path + 1))) return sendDoc(k, d, k.path);
  const char *app = k.path[1] ? k.path + 1 : "sotaos";
  if (!strchr(app, '/') && !strchr(app, '.')) {
    if (!dc_find("/~shell", &d)) {
#if defined(ESP32)
      return reply(k, 503, "No web", "Content-Type: text/html; charset=utf-8\r\n",
                   "<!doctype html><meta charset=utf-8><body style=\"font:14px system-ui;margin:12vh auto;max-width:28em;padding:0 16px\">"
                   "<h3>The web part is not installed</h3>The core is running. Flash the full image of this board again."
                   "<p lang=uk>Веб-частину не встановлено. Ядро працює: прошийте плату повним образом ще раз.");
#else
      char body[360];
      snprintf_P(body, sizeof body, PSTR("<!doctype html><meta charset=utf-8><body style=\"font:14px system-ui;margin:12vh auto;max-width:28em;padding:0 16px\">"
                 "<h3>Веб-частину не встановлено</h3>Ядро працює. Документи доливає <code>docs.py &lt;адреса&gt;</code>."));
      return reply(k, 503, "No web", "Content-Type: text/html; charset=utf-8\r\n", body);
#endif
    }
    if (st_has(ST_WEB, app)) return sendDoc(k, d, "/~shell");
    if (!k.path[1] && st_has(ST_WEB, "options")) return reply(k, 302, "Found", "Location: /options/\r\n");
  }
  replyCode(k, 404);
}

size_t sota_docs(char *out, size_t cap, uint32_t from, uint32_t max) {
  uint32_t size, used, live, count, it = 0, i = 0;
  dc_doc d;
  char path[DC_PATH + 1], line[DC_PATH + 48];
  dc_stat(&size, &used, &live, &count);
  size_t n = (size_t)snprintf(line, sizeof line, "area=%u used=%u live=%u docs=%u busy=%d\n", (unsigned)size, (unsigned)used, (unsigned)live, (unsigned)count, dc_busy());
  if (out && n < cap) memcpy(out, line, n);
  while (dc_each(&it, &d, path, sizeof path)) {
    if (i++ < from) continue;
    if (i - from > max) break;
    size_t l = (size_t)snprintf(line, sizeof line, "%s %u %u %u %08x\n", path, d.kind, d.gz, (unsigned)d.len, (unsigned)d.crc);
    if (out && n + l < cap) memcpy(out + n, line, l);
    n += l;
  }
  if (out && cap) out[n < cap ? n : cap - 1] = 0;
  return n;
}

int sota_doc_room() {
  for (auto &o : conns) if (o.st == ST_DOC) return 0;
  return dc_compact();
}

static void docChange(Conn &k) {
  k.left = max(k.len, 0L);
  k.st = ST_DRAIN;
  if (dc_busy()) { k.code = 503; return; }
#if defined(ESP32)
  if (docs_files() && !strcmp(k.method, "DELETE")) { k.code = filesDelete(k); return; }
#endif
  if (!strcmp(k.method, "DELETE")) { k.code = dc_delete(k.path) > 0 ? 204 : 404; return; }
  if (k.len < 0) { k.code = 411; return; }
  int r = dc_begin(k.path, (uint32_t)k.len, k.kind, k.cgz);
  if (r == DC_RECLAIM) {
    sota_doc_room();
    k.code = 503;
    return;
  }
#if defined(ESP32)
  if (r != DC_OK && docs_files()) { k.code = dav_put_refusal(r); return; }
#endif
  if (r != DC_OK) { k.code = r == DC_BUSY ? 409 : r == DC_WAIT ? 503 : r == DC_BAD ? 400 : 507; return; }
  k.st = ST_PUT;
  if (!k.left) { k.st = ST_FLUSH; replyCode(k, dc_end() ? 201 : 500); }
}

struct AppList { char *out; size_t cap, n; };
size_t sota_apps(char *out, size_t cap) {
  AppList a = { out, cap, 0 };
  st_each(ST_WEB, [](const char *name, const uint8_t *d, uint32_t len, void *ctx) {
    AppList *l = (AppList *)ctx;
    if (!dna_web_node(name)) return;
    char label[41] = "", icon[24] = "";
    bl_rec r;
    int u = bl_read(d, len, &r);
    if (u > 0 && r.op == BL_MAIN && bl_read(d + u, len - (uint32_t)u, &r) > 0 && r.op == BL_CHANGE && !r.a) {
      bl_it it;
      uint32_t slot;
      bl_val v;
      bl_items(&r, &it);
      while (bl_next_pair(&it, &slot, &v)) {
        if (slot == 4 && v.type == BL_BOOL && !v.v.u) return;
        if (slot == 1 && v.type == BL_STR && v.v.s.n < sizeof label) { memcpy(label, v.v.s.p, v.v.s.n); label[v.v.s.n] = 0; }
        if (slot == 10 && v.type == BL_STR && v.v.s.n < sizeof icon) { memcpy(icon, v.v.s.p, v.v.s.n); icon[v.v.s.n] = 0; }
      }
    }
    if (l->n + 100 < l->cap) l->n += snprintf(l->out + l->n, l->cap - l->n, "%s%s%s%s%s\n", name, icon[0] ? ":" : "", icon, label[0] ? " " : "", label);
  }, &a, 512);
  uint32_t it = 0;
  dc_doc d;
  char path[DC_PATH + 1];
  while (a.n + 76 < cap && dc_each(&it, &d, path, sizeof path))
#if defined(ESP32)
    if (d.kind == 1 && strlen(path) < 32 && !st_has(ST_WEB, path + 1) && dna_web_node(path + 1)) a.n += snprintf(out + a.n, cap - a.n, "%s\n", path + 1);
#else
    if (d.kind == 1 && strlen(path) < 32 && dna_web_node(path + 1)) a.n += snprintf(out + a.n, cap - a.n, "%s\n", path + 1);
#endif
  return a.n;
}

#ifdef ESP32
static const int WS_MAX = 6;
#else
static const int WS_MAX = 2;
#endif
static const uint32_t WS_PEEK = 96;
static const uint32_t WS_IDLE = 35000;

static void sha1(const uint8_t *msg, size_t len, uint8_t out[20]) {
  uint32_t h[5] = { 0x67452301, 0xEFCDAB89, 0x98BADCFE, 0x10325476, 0xC3D2E1F0 };
  uint8_t blk[64];
  size_t total = len + 9;
  total += (64 - total % 64) % 64;
  for (size_t off = 0; off < total; off += 64) {
    for (size_t i = 0; i < 64; i++) {
      size_t p = off + i;
      blk[i] = p < len ? msg[p] : p == len ? 0x80 : p >= total - 4 ? (uint8_t)(((uint32_t)len * 8) >> (8 * (total - 1 - p))) : 0;
    }
    uint32_t w[80], a = h[0], b = h[1], c = h[2], d = h[3], e = h[4];
    for (int i = 0; i < 16; i++) w[i] = ((uint32_t)blk[i * 4] << 24) | ((uint32_t)blk[i * 4 + 1] << 16) | ((uint32_t)blk[i * 4 + 2] << 8) | blk[i * 4 + 3];
    for (int i = 16; i < 80; i++) { uint32_t x = w[i - 3] ^ w[i - 8] ^ w[i - 14] ^ w[i - 16]; w[i] = (x << 1) | (x >> 31); }
    for (int i = 0; i < 80; i++) {
      uint32_t f = i < 20 ? ((b & c) | (~b & d)) + 0x5A827999 : i < 40 ? (b ^ c ^ d) + 0x6ED9EBA1 : i < 60 ? ((b & c) | (b & d) | (c & d)) + 0x8F1BBCDC : (b ^ c ^ d) + 0xCA62C1D6;
      uint32_t t = ((a << 5) | (a >> 27)) + f + e + w[i];
      e = d; d = c; c = (b << 30) | (b >> 2); b = a; a = t;
    }
    h[0] += a; h[1] += b; h[2] += c; h[3] += d; h[4] += e;
  }
  for (int i = 0; i < 20; i++) out[i] = (uint8_t)(h[i / 4] >> (24 - 8 * (i % 4)));
}

static void b64(const uint8_t *in, size_t n, char *out) {
  static const char T[] = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
  size_t o = 0;
  for (size_t i = 0; i < n; i += 3) {
    uint32_t v = ((uint32_t)in[i] << 16) | (i + 1 < n ? (uint32_t)in[i + 1] << 8 : 0) | (i + 2 < n ? in[i + 2] : 0);
    out[o++] = T[v >> 18]; out[o++] = T[(v >> 12) & 63];
    out[o++] = i + 1 < n ? T[(v >> 6) & 63] : '=';
    out[o++] = i + 2 < n ? T[v & 63] : '=';
  }
  out[o] = 0;
}

static bool wsRaw(Conn &k, uint8_t op, const uint8_t *a, uint32_t an, const uint8_t *b, uint32_t bn, const uint8_t *c, uint32_t cn) {
  size_t body = an + bn + cn, hdr = body < 126 ? 2 : 4;
  uint32_t was = k.tx ? k.txLen : 0;
  if (was && was + hdr + body > WS_TXMAX) return false;
  uint8_t *buf = (uint8_t *)realloc(k.tx, was + hdr + body);
  if (!buf) return false;
  if (!k.tx) k.txPos = 0;
  k.tx = buf;
  uint8_t *f = k.tx + was;
  f[0] = 0x80 | op;
  if (hdr == 2) f[1] = (uint8_t)body; else { f[1] = 126; f[2] = (uint8_t)(body >> 8); f[3] = (uint8_t)body; }
  uint8_t *p = f + hdr;
  if (an) memcpy(p, a, an);
  if (bn) memcpy(p + an, b, bn);
  if (cn) memcpy(p + an + bn, c, cn);
  k.txLen = was + hdr + body;
  return true;
}

static const uint8_t WS_EMPTY[] = { 1, 0, 0, 0 };

static bool wsSend(Conn &k, uint32_t tag, const char *path, const uint8_t *data, uint32_t n, const uint8_t *head = WS_EMPTY, uint32_t hn = sizeof WS_EMPTY,
                   uint32_t slot = 0, int32_t iv = 0, const char *sv = nullptr) {
  uint8_t t[72];
  bl_w w;
  bl_w_init(&w, t, sizeof t);
  sd_env_topic(&w, (const uint8_t *)path, strlen(path), 'o', tag, slot ? 1 : 0);
  if (slot) { bl_put_u(&w, slot); if (sv) bl_put_str(&w, (const uint8_t *)sv, strlen(sv)); else bl_put_int(&w, iv); }
  return !w.overflow && wsRaw(k, 2, head, hn, t, w.len, data, n);
}
static bool wsFail(Conn &k, uint32_t tag, const char *path, uint8_t why) {
  const uint8_t f[4] = { BL_FAIL, 0, why, 0 };
  return wsSend(k, tag, path, f, sizeof f);
}

static void wsOpen(Conn &k) {
  k.wskip = false;
  int live = 0;
  for (auto &o : conns) if (o.st == ST_WS) live++;
  if (live >= WS_MAX || !k.wkey[0]) return reply(k, live >= WS_MAX ? 503 : 400, "No channel");
  char src[80];
  uint8_t hash[20];
  char acc[32];
  int n = snprintf(src, sizeof src, "%s258EAFA5-E914-47DA-95CA-C5AB0DC85B11", k.wkey);
  sha1((const uint8_t *)src, (size_t)n, hash);
  b64(hash, 20, acc);
  outf(k, "HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: %s\r\n\r\n", acc);
  k.st = ST_WS;
  k.whdr = 0; k.wneed = 2; k.tx = nullptr;
  k.rxAt = k.pingAt = k.pubAt = millis();
  memset(k.subs, 0, sizeof k.subs);
  k.dsub = false;
  wsSend(k, 0, "~", nullptr, 0, WS_EMPTY, sizeof WS_EMPTY, SD_ENV_BOOT, (int32_t)dna_boot());
}

static bool wsTarget(const char *p) { return strncmp(p, "/~/", 3) || !strncmp(p, "/~/tp/", 6) || !strcmp(p, "/~/dna"); }

static char wsCookie[168];
static uint32_t wsTicket, wsCookieAt;

static const uint8_t WS_ASK[] = { 1, 0, 4, 0, 0 };

static void wsSub(Conn &k, const char *path, uint32_t gen) {
  int at = -1;
  for (int i = 0; i < WS_SUBS; i++) if (!strcmp(k.subs[i], path)) at = i;
  for (int i = 0; i < WS_SUBS && at < 0; i++) if (!k.subs[i][0]) at = i;
  if (at < 0) { memmove(k.subs[0], k.subs[1], sizeof k.subs - sizeof k.subs[0]); memmove(k.gens, k.gens + 1, sizeof k.gens - sizeof k.gens[0]); at = WS_SUBS - 1; }
  strlcpy(k.subs[at], path, sizeof k.subs[at]);
  k.gens[at] = gen;
}
#if defined(ESP32)
bool sota_watched(const char *page) {
  size_t n = strlen(page);
  for (auto &k : conns) if (k.st == ST_WS) for (auto &s : k.subs) if (!strncmp(s, page, n) && (!s[n] || (s[n] == '/' && !s[n + 1]))) return true;
  return false;
}
#endif
static void wsBus(void *ctx, const char *group, const uint8_t *rec, uint32_t n) {
  Conn &o = *(Conn *)ctx;
  char path[32];
  snprintf(path, sizeof path, "/~/bus/%s", group);
  const char *to = path;
  for (auto &sub : o.subs) if (!strncmp(sub, "/~/bus/", 7) && strcmp(sub, path)) {
    const sd_group *g = sd_find((const uint8_t *)sub + 7, strlen(sub + 7));
    if (g && !strcmp(g->name, group)) { to = sub; break; }
  }
  if (o.st != ST_WS) return;
  const sd_group *g = sd_find((const uint8_t *)group, strlen(group));
  uint8_t f[96];
  bl_w w;
  bl_w_init(&w, f, sizeof f);
  sd_env_head(&w, (const uint8_t *)group, strlen(group), g ? g->platform : 0, (const uint8_t *)to, strlen(to), 0);
  if (!w.overflow) wsRaw(o, 2, f, w.len, rec, n, nullptr, 0);
}
static bool wsPacket(Conn &k, uint32_t tag, const char *path, const uint8_t *head, uint32_t hn, const uint8_t *data, uint32_t n) {
  static char clean[PATH_MAX_ + 8];
  auto refuse = [&](int code, uint8_t why = 0) { if (data) wsFail(k, tag, path, why ? why : sd_why(code)); return code != 507; };
  if (!cleanPath(path, clean)) return refuse(404);
  if (!strncmp(clean, "/~/bus/", 7)) {
    if (!data) return true;
    char res[32];
    snprintf(res, sizeof res, "@%s", clean + 7);
    if (!clean[7]) return refuse(404);
    if (!dna_allowed(k.role, res, 4)) return refuse(403);
    if (n && (data[0] == BL_QUERY || data[0] == BL_INVOKE || data[0] == BL_CHANGE)) {
      if (!dbg_on()) return refuse(409, SD_DEBUG_OFF);
      static char page[PATH_MAX_ + 8];
      snprintf(page, sizeof page, "/~/web/%s", path + 7);
      const char *to = data[0] == BL_QUERY ? page : path;
      for (auto &o : conns) if (&o != &k && o.st == ST_WS) for (auto &sub : o.subs) if (!strcmp(sub, to)) { wsSend(o, 0, path, data, n, head, hn); break; }
      return true;
    }
    const sd_group *bg = sd_find((const uint8_t *)(clean + 7), strlen(clean + 7));
    bool mine = bg != nullptr;
    if (mine ? !dbg_listen(wsBus, &k, bg->name) : !dbg_on()) return refuse(409, SD_DEBUG_OFF);
    wsSub(k, path, 0);
    if (tag) wsSend(k, tag, path, nullptr, 0, head, hn);
    return true;
  }
  if (!strncmp(clean, "/~/web/", 7)) {
    if (!data) return true;
    bl_rec m;
    bool edit = bl_read(data, n, &m) > 0 && m.op == BL_MAIN && m.v1.type == BL_STR;
    if (!dna_allowed(k.role, clean, edit ? 2 : 4)) return refuse(403);
    if (edit) for (auto &o : conns) if (&o != &k && o.st == ST_WS) for (auto &sub : o.subs) if (!strcmp(sub, path)) { wsSend(o, 0, path, data, n, head, hn); break; }
    if (tag) wsSend(k, tag, path, nullptr, 0, head, hn);
    wsSub(k, path, 0);
    return true;
  }
  if (!wsTarget(clean)) return refuse(404);
  if (!dna_allowed(k.role, clean, 1)) return refuse(403);
  uint8_t *resp = nullptr; uint32_t rn = 0; const char *ctype;
  static char hdr[168];
  hdr[0] = 0;
  const uint8_t *echo = data ? WS_EMPTY : WS_ASK;
  uint32_t en = data ? sizeof WS_EMPTY : sizeof WS_ASK;
  bl_rec m;
  int hk = data ? bl_read(data, n, &m) : 0;
  if (hk > 0 && m.op == BL_MAIN) { echo = data; en = (uint32_t)hk; }
  dnaPeer = (uint32_t)k.c.remoteIP();
#if defined(ESP32)
  dnaKeep = k.keep;
#endif
  int code = dna_http("POST", clean, data ? data : WS_ASK, data ? n : sizeof WS_ASK, k.user, k.role, &resp, &rn, &ctype, hdr, sizeof hdr);
  dnaPeer = 0;
  if (hdr[0] && data) {
    strlcpy(wsCookie, hdr, sizeof wsCookie);
    wsTicket = (uint32_t)os_random() | 1;
    wsCookieAt = millis();
    char t[9];
    snprintf(t, sizeof t, "%08x", (unsigned)wsTicket);
    wsSend(k, 0, "~", nullptr, 0, WS_EMPTY, sizeof WS_EMPTY, SD_ENV_TICKET, 0, t);
  }
  uint8_t why = code < 300 ? sd_refusal(resp, rn) : 0;
  bool sent = code < 300 && !why ? wsSend(k, tag, path, resp, rn, echo, en) : false;
  if (code < 300 && !why && !sent) code = 507;
  if (why) refuse(code, why);
  else if (code >= 300) refuse(code);
  free(resp);
  if (!data || code >= 300 || why) return code != 507 && why != SD_NO_SPACE;
  if (!strcmp(clean, "/~/dna")) { k.dsub = true; k.dstamp = dna_stamp(); return true; }
  wsSub(k, path, dna_web_gen(clean));
  return true;
}

static void wsFrame(Conn &k) {
  uint8_t op = (uint8_t)k.line[0] & 0x0F;
  k.rxAt = millis();
  if (op == 8) { free(k.mem); k.mem = nullptr; return closeConn(k); }
  if (op == 9) wsRaw(k, 10, nullptr, 0, nullptr, 0, k.mem, min(k.wlen, (uint32_t)125));
  else if (op == 2) {
    static char path[sizeof k.subs[0]];
    static sd_env e;
    if (sd_env_take(k.mem, k.wlen, &e) != SD_OK || e.dir != 'i' || e.mark || e.sig || e.read) wsFail(k, 0, "~", SD_BAD_FORMAT);
    else if (e.topic_n >= sizeof path) wsFail(k, e.tag, "~", SD_UNKNOWN_ADDRESS);
    else {
    memcpy(path, e.topic, e.topic_n);
    path[e.topic_n] = 0;
    if (e.cut == k.wlen) { for (auto &s : k.subs) if (!strcmp(s, path)) s[0] = 0; if (!strcmp(path, "/~/dna")) k.dsub = false;
      if (!strncmp(path, "/~/bus/", 7)) { dbg_forget(wsBus, &k); for (auto &s : k.subs) if (!strncmp(s, "/~/bus/", 7) && sd_find((const uint8_t *)(s + 7), strlen(s + 7)) && !dbg_listen(wsBus, &k, s + 7)) s[0] = 0; } }
    else wsPacket(k, e.tag, path, k.mem, e.head, k.mem + e.cut, k.wlen - e.cut);
    }
  }
  free(k.mem); k.mem = nullptr;
  k.whdr = 0; k.wneed = 2;
}

static void wsStep(Conn &k) {
  uint32_t now = millis();
  if (now - k.rxAt > WS_IDLE) { nTimeout++; return closeConn(k); }
  if (k.tx && !k.outLen) {
    uint32_t n = min((uint32_t)STEP, k.txLen - k.txPos);
    memcpy(k.out, k.tx + k.txPos, n);
    k.outLen = (uint16_t)n;
    k.txPos += n;
    if (k.txPos >= k.txLen) { free(k.tx); k.tx = nullptr; }
  }
  for (int budget = (int)STEP; budget > 0 && !k.tx && k.st == ST_WS;) {
    if (k.whdr < k.wneed) {
      int ch = k.c.read();
      if (ch < 0) break;
      touch(k); budget--;
      k.line[k.whdr++] = (char)ch;
      if (k.whdr == 2) { uint8_t l = (uint8_t)k.line[1] & 0x7F; k.wneed = 2 + (l == 126 ? 2 : 0) + 4; if (l == 127 || !((uint8_t)k.line[1] & 0x80) || !((uint8_t)k.line[0] & 0x80)) return closeConn(k); }
      if (k.whdr < k.wneed) continue;
      uint8_t l = (uint8_t)k.line[1] & 0x7F;
      k.wlen = l == 126 ? (((uint32_t)(uint8_t)k.line[2] << 8) | (uint8_t)k.line[3]) : l;
      memcpy(k.wmask, k.line + k.wneed - 4, 4);
      k.wgot = 0;
      if (k.wlen > 8192 + 64) { k.mem = nullptr; return closeConn(k); }
      if (!(k.mem = (uint8_t *)malloc(k.wlen + 4))) {
        if (k.wlen) k.wskip = true; else { k.whdr = 0; k.wneed = 2; }
        continue;
      }
      if (!k.wlen) wsFrame(k);
      continue;
    }
    if (k.wskip) {
      uint8_t junk[32];
      int n = k.c.read(junk, (size_t)min((uint32_t)min(budget, (int)sizeof junk), k.wlen - k.wgot));
      if (n <= 0) break;
      touch(k); budget -= n;
      for (int i = 0; i < n && k.wgot + i < WS_PEEK; i++) k.line[8 + k.wgot + i] = (char)(junk[i] ^ k.wmask[(k.wgot + i) & 3]);
      k.wgot += n;
      if (k.wgot >= k.wlen) {
        static char path[sizeof k.subs[0]];
        sd_env e;
        bool known = sd_env_take((const uint8_t *)k.line + 8, min(k.wlen, WS_PEEK), &e) == SD_OK && e.topic_n && e.topic_n < sizeof path;
        if (known) { memcpy(path, e.topic, e.topic_n); path[e.topic_n] = 0; }
        k.wskip = false; k.whdr = 0; k.wneed = 2; k.rxAt = millis();
        if (((uint8_t)k.line[0] & 0x0F) == 2) wsFail(k, known ? e.tag : 0, known ? path : "~", SD_NO_SPACE);
      }
      continue;
    }
    int n = k.c.read(k.mem + k.wgot, (size_t)min((uint32_t)budget, k.wlen - k.wgot));
    if (n <= 0) break;
    touch(k); budget -= n;
    for (int i = 0; i < n; i++) k.mem[k.wgot + i] ^= k.wmask[(k.wgot + i) & 3];
    k.wgot += n;
    if (k.wgot >= k.wlen) wsFrame(k);
  }
  if (k.st != ST_WS || k.tx || k.mem || k.wskip) return;
  if ((int32_t)(now - k.pubAt) >= 100) {
    k.pubAt = now;
    for (int i = 0; i < WS_SUBS; i++) {
      if (!k.subs[i][0] || !strncmp(k.subs[i], "/~/web/", 7) || !strncmp(k.subs[i], "/~/bus/", 7)) continue;
      static char clean[PATH_MAX_ + 8];
      uint32_t g = cleanPath(k.subs[i], clean) ? dna_web_gen(clean) : 0;
      if (!g) { k.subs[i][0] = 0; continue; }
      if (g == k.gens[i]) continue;
      if (wsPacket(k, 0, k.subs[i], nullptr, 0, nullptr, 0)) k.gens[i] = g;
      else k.pubAt = now + 900;
      return;
    }
  }
  if (k.dsub && dna_stamp() != k.dstamp) {
    static uint8_t pk[340];
    uint32_t n = dna_changed(k.dstamp, pk, sizeof pk), st = dna_stamp();
    if (wsSend(k, 0, "/~/dna", pk, n)) k.dstamp = st;
    return;
  }
  if (now - k.pingAt > 10000) { k.pingAt = now; wsRaw(k, 9, nullptr, 0, nullptr, 0, nullptr, 0); }
}

static void act(Conn &k) {
  if (k.code == 302) {
    char loc[40];
    snprintf(loc, sizeof loc, "Location: %s\r\n", k.loc);
    return reply(k, 302, "Found", loc);
  }
  if (k.code == 401) return reply(k, 401, "Unauthorized", "WWW-Authenticate: Basic realm=\"Sota SK\", charset=\"UTF-8\"\r\n");
  if (k.code == 403 && !k.raw && !strcmp(k.method, "GET")) {
#if defined(ESP32)
    static const char NO_RIGHT[] = "<!doctype html><meta charset=utf-8><body style=\"font:14px system-ui;margin:12vh auto;max-width:28em;padding:0 16px;background:#0a0c10;color:#c8cdd8\">"
        "<h3>No permission</h3>User <b>%s</b>, group <b>%s</b>. An administrator grants it: Settings, Users."
        "<p lang=uk>Немає прав. Їх дає адміністратор: «Налаштування», «Користувачі»."
        "<p><a style=color:#7fb0ff href=\"/login/\">Sign in · Увійти</a>";
    static_assert(110 + sizeof NO_RIGHT + sizeof k.user + sizeof k.role <= sizeof k.out, "сторінка 403 довша за буфер відповіді");
    char url[PATH_MAX_ + 8], body[sizeof NO_RIGHT + sizeof k.user + sizeof k.role];
    urlFor(k, k.path, url, sizeof url);
    if (strncmp(url, "/~/", 3)) {
      snprintf(body, sizeof body, NO_RIGHT, k.user, k.role);
#else
    char url[PATH_MAX_ + 8], body[480];
    urlFor(k, k.path, url, sizeof url);
    if (strncmp(url, "/~/", 3)) {
      snprintf_P(body, sizeof body, PSTR("<!doctype html><meta charset=utf-8><body style=\"font:14px system-ui;margin:12vh auto;max-width:28em;padding:0 16px;background:#0a0c10;color:#c8cdd8\">"
               "<h3>Немає прав</h3>Користувач <b>%s</b>, роль <b>%s</b>: цю сторінку не дозволено. Роль треба додати в «Права»."
               "<p><a style=color:#7fb0ff href=\"/login/\">Увійти іншим іменем</a>"), k.user, k.role);
#endif
      return reply(k, 403, "Forbidden", "Content-Type: text/html; charset=utf-8\r\n", body);
    }
  }
  if (k.code) return replyCode(k, k.code);
#if defined(ESP32)
  if (filesDav(k)) return;
#endif
  replyCode(k, 405);
}

static void sysDone(Conn &k) {
  uint8_t *resp; uint32_t n; const char *ctype;
  static char hdr[200];
  hdr[0] = 0;
  if (!strcmp(k.path, "/~/cookie")) {
    uint32_t t = k.memLen == 4 ? ((uint32_t)k.mem[0] << 24) | ((uint32_t)k.mem[1] << 16) | ((uint32_t)k.mem[2] << 8) | k.mem[3] : 0;
    bool ok = wsTicket && t == wsTicket && millis() - wsCookieAt < 10000;
    if (k.mem) { free(k.mem); k.mem = nullptr; }
    if (ok) { strlcpy(hdr, wsCookie, sizeof hdr); wsTicket = 0; wsCookie[0] = 0; }
    return reply(k, ok ? 200 : 403, ok ? "OK" : "Forbidden", hdr);
  }
  if (k.boot && k.boot != dna_boot()) {
    if (k.mem) { free(k.mem); k.mem = nullptr; }
    snprintf(hdr, sizeof hdr, "X-Boot: %08x\r\n", (unsigned)dna_boot());
    return reply(k, 409, "Restarted", hdr);
  }
  dnaPeer = (uint32_t)k.c.remoteIP();
#if defined(ESP32)
  dnaKeep = k.keep;
#endif
  int code = dna_http(k.method, k.path, k.mem, k.memLen, k.user, k.role, &resp, &n, &ctype, hdr, sizeof hdr - 24);
  dnaPeer = 0;
  snprintf(hdr + strlen(hdr), sizeof hdr - strlen(hdr), "X-Boot: %08x\r\n", (unsigned)dna_boot());
  if (k.mem) free(k.mem);
  k.mem = resp; k.memLen = n; k.memPos = 0;
  outf(k, "HTTP/1.1 %d %s\r\nConnection: close\r\nContent-Type: %s\r\nContent-Length: %u\r\n%s\r\n",
       code, code < 300 ? "OK" : "Error", ctype, (unsigned)n, hdr);
  k.st = n ? ST_MEM : ST_FLUSH;
}

static bool permitted(Conn &k) {
  char url[PATH_MAX_ + 8];
  urlFor(k, k.path, url, sizeof url);
  if (!strcmp(url, "/~/login") || !strcmp(url, "/~/logout") || !strcmp(url, "/~/cookie")) return true;
#if defined(ESP32)
  int ava = dna_ava_may(url, k.role);
  if (ava >= 0) return ava;
#endif
  const char *m = k.method;
  int need = (!strcmp(m, "GET") || !strcmp(m, "HEAD") || !strcmp(m, "PROPFIND") || !strcmp(m, "OPTIONS")) ? 4 : !strcmp(m, "POST") ? 1 : 2;
  return dna_allowed(k.role, url, need);
}

static void onHeaderEnd(Conn &k) {
  if (k.bad) { k.code = 400; k.left = max(k.len, 0L); k.st = ST_DRAIN; return; }
  if (k.ws && !k.raw && !strcmp(k.path, "/~/ws") && !strcmp(k.method, "GET")) return wsOpen(k);
  if (!permitted(k)) {
    bool home = !k.raw && !strcmp(k.path, WEB) && !strcmp(k.method, "GET") && !strcmp(k.role, "anon");
    k.code = home ? 302 : (!k.cookie && !strcmp(k.role, "anon") && strcmp(k.method, "GET") && strcmp(k.method, "POST")) ? 401 : 403;
    k.loc = "/login/";
    k.left = max(k.len, 0L);
    k.st = ST_DRAIN;
    return;
  }
  if (apOn && !k.raw && !strcmp(k.path, WEB) && !strcmp(k.method, "GET") && !strcmp(k.role, "anon")) {
    k.code = 302;
    k.loc = "/login/";
    k.st = ST_DRAIN;
    return;
  }
  if (!k.raw && strncmp(k.path, "/~/", 3) && (!strcmp(k.method, "PUT") || !strcmp(k.method, "DELETE"))) return docChange(k);
  if (!k.raw && !strcmp(k.path, "/~/fw") && !strcmp(k.method, "PUT")) {
    k.left = max(k.len, 0L);
    k.code = k.len > 0 ? fw_begin((uint32_t)k.len, k.xsize) : 411;
    k.st = k.code ? ST_DRAIN : ST_FW;
    return;
  }
  if (!k.raw && (!strncmp(k.path, "/~/", 3) || !strcmp(k.method, "POST"))) {
    k.left = max(k.len, 0L);
    k.memLen = 0;
    if (k.left > 8192 || !(k.mem = (uint8_t *)malloc(k.left + 4))) { k.mem = nullptr; k.code = 507; k.st = ST_DRAIN; return; }
    k.st = ST_BODY;
    if (!k.left) sysDone(k);
    return;
  }
  k.head = !strcmp(k.method, "HEAD");
  if (!strcmp(k.method, "GET") || k.head) return startDoc(k);
  k.left = max(k.len, 0L);
  k.st = ST_DRAIN;
}

static void onLine(Conn &k) {
  char *line = k.line;
  if (k.first) {
    k.first = false;
    char *sp1 = strchr(line, ' '), *sp2 = sp1 ? strchr(sp1 + 1, ' ') : nullptr;
    if (!sp2 || k.tooLong) { k.bad = true; return; }
    *sp1 = *sp2 = 0;
    strlcpy(k.method, line, sizeof k.method);
    if (!fsPath(sp1 + 1, k.path, &k.raw)) k.bad = true;
#if defined(ESP32)
    filesFirst(k, sp1 + 1);
#endif
    { const char *q = strchr(sp1 + 1, '?'); k.ver = q && !strncmp(q, "?v=", 3) && q[3]; }
    return;
  }
  char *v = strchr(line, ':');
  if (!v) return;
  *v++ = 0;
  while (*v == ' ') v++;
#if defined(ESP32)
  if (filesHeader(k, line, v)) return;
#endif
  if (!strcasecmp(line, "Content-Length")) k.len = atol(v);
  else if (!strcasecmp(line, "Accept-Encoding")) k.gzip = strstr(v, "gzip") != nullptr;
  else if (!strcasecmp(line, "Expect")) k.expect = !strncasecmp(v, "100", 3);
  else if (!strcasecmp(line, "X-Size")) k.xsize = strtoul(v, nullptr, 10);
  else if (!strcasecmp(line, "X-Kind")) k.kind = (uint8_t)strtoul(v, nullptr, 10);
  else if (!strcasecmp(line, "Content-Encoding")) k.cgz = !strncasecmp(v, "gzip", 4);
  else if (!strcasecmp(line, "X-Boot")) k.boot = strtoul(v, nullptr, 16);
  else if (!strcasecmp(line, "Upgrade")) k.ws = !strncasecmp(v, "websocket", 9);
  else if (!strcasecmp(line, "Sec-WebSocket-Key")) strlcpy(k.wkey, v, sizeof k.wkey);
  else if (!strcasecmp(line, "Authorization") && !strncasecmp(v, "Basic ", 6)) dna_basic(v + 6, k.user, sizeof k.user, k.role, sizeof k.role);
  else if (!strcasecmp(line, "Authorization") && !strncasecmp(v, "Bearer ", 7)) dna_key(v + 7, k.user, sizeof k.user, k.role, sizeof k.role);
  else if (!strcasecmp(line, "Cookie")) {
    k.cookie = true;
    char *t = strstr(v, "sota_token=");
    if (t) {
      t += 11;
      t[strcspn(t, "; ")] = 0;
      k.renew = dna_auth(t, k.user, sizeof k.user, k.role, sizeof k.role);
#if defined(ESP32)
      { const char *d = strchr(t, '.'); k.keep = k.user[0] != '-' && d && d[1] == '*' && d[2] == '.'; }
#endif
    }
  }
}

static bool lostConn(Conn &k) {
#if defined(ESP32)
  bool unread = k.c.available() > 0;
  bool waits = k.st == ST_HEAD || ((k.st == ST_DRAIN || k.st == ST_BODY || k.st == ST_FW || k.st == ST_PUT) && k.left > 0);
  return pl_conn_lost(k.c.status(), unread, waits);
#else
  return !k.c.connected() && !k.c.available() && k.st != ST_FLUSH;
#endif
}

static void stepHttp(Conn &k) __attribute__((noinline));
static void step(Conn &k) {
  flushOut(k);
  if (k.st == ST_WS) { wsStep(k); if (k.st != ST_FREE && !k.c.connected() && !k.c.available()) closeConn(k); return; }
  stepHttp(k);
}
static void stepHttp(Conn &k) {
  if (millis() - k.t > IO_TIMEOUT) { nTimeout++; return closeConn(k); }
  static uint8_t buf[STEP];
  switch (k.st) {
  case ST_HEAD:
    for (size_t i = 0; i < STEP && k.st == ST_HEAD; i++) {
      int ch = k.c.read();
      if (ch < 0) break;
      touch(k);
      if (ch == '\r') continue;
      if (ch != '\n') { if (k.n + 1 < sizeof k.line) k.line[k.n++] = (char)ch; else k.tooLong = true; continue; }
      k.line[k.n] = 0;
      bool blank = (k.n == 0);
      k.n = 0;
      if (blank && !k.first) onHeaderEnd(k); else if (!blank) { onLine(k); k.tooLong = false; }
    }
    break;
  case ST_DRAIN:
    if (k.left > 0) {
      int n = k.c.read(buf, (size_t)min(k.left, (long)STEP));
      if (n > 0) { k.left -= n; touch(k); }
    }
    if (k.left <= 0) { k.st = ST_FLUSH; act(k); }
    break;
  case ST_DOC:
    if (!k.outLen) {
      uint32_t n = min((uint32_t)STEP, k.docLen - k.docPos);
#if defined(ESP32)
      if (k.f.rd) { n = fl_read(k.f.rd, k.out, n); if (!n) { closeConn(k); break; } } else
#endif
      memcpy_P(k.out, k.doc + k.docPos, n);
      k.outLen = (uint16_t)n;
      k.docPos += n;
      touch(k);
      if (k.docPos >= k.docLen) k.st = ST_FLUSH;
    }
    break;
  case ST_FW: {
    int n = k.c.read(buf, (size_t)min(k.left, (long)STEP));
    if (n > 0) {
      touch(k);
      k.left -= n;
      if (!fw_write(buf, (size_t)n)) { fw_abort(); k.code = 507; k.st = ST_DRAIN; break; }
    }
    if (k.left <= 0) {
      int code = fw_end();
      k.st = ST_FLUSH;
      if (code == 200) reply(k, 200, "OK", "", "updated, restarting\n"); else replyCode(k, code);
    }
    break;
  }
  case ST_PUT: {
    int n = k.c.read(buf, (size_t)min(k.left, (long)STEP));
    if (n > 0) {
      touch(k);
      k.left -= n;
      if (!dc_write(buf, (uint32_t)n)) { dc_abort(); k.code = 507; k.st = ST_DRAIN; break; }
    }
    if (k.left <= 0) { k.st = ST_FLUSH; replyCode(k, dc_end() ? 201 : 500); }
    break;
  }
  case ST_BODY: {
    int n = k.c.read(k.mem + k.memLen, (size_t)min(k.left, (long)STEP));
    if (n > 0) { k.memLen += n; k.left -= n; touch(k); }
    if (k.left <= 0) sysDone(k);
    break;
  }
  case ST_MEM:
    if (!k.outLen) {
      uint32_t n = min((uint32_t)STEP, k.memLen - k.memPos);
      memcpy(k.out, k.mem + k.memPos, n);
      k.outLen = (uint16_t)n;
      k.memPos += n;
      if (k.memPos >= k.memLen) k.st = ST_FLUSH;
    }
    break;
  case ST_FLUSH:
    if (!k.outLen) closeConn(k);
    break;
#if defined(ESP32)
  case ST_DAV:
    filesDavStep(k);
    break;
#endif
  }
  if (k.st != ST_FREE && lostConn(k)) closeConn(k);
}

static void acceptNew() {
#if defined(ESP32)
  uint8_t place[CONNS]; uint32_t at[CONNS];
  for (int i = 0; i < CONNS; i++) {
    const Conn &k = conns[i];
    place[i] = k.st == ST_FREE ? PL_PLACE_FREE : k.st == ST_HEAD && k.first && !k.n ? PL_PLACE_MUTE : PL_PLACE_BUSY;
    at[i] = k.t;
  }
  int spare = pl_spare(place, at, CONNS, millis());
  if (spare >= 0) closeConn(conns[spare]);
#endif
  for (auto &k : conns) {
    if (k.st != ST_FREE) continue;
    WiFiClient c = server.accept();
    if (!c) return;
    nAcc++;
    k.c = c;
    k.st = ST_HEAD;
    touch(k);
    k.n = 0; k.first = true; k.tooLong = false; k.bad = false;
    k.method[0] = k.path[0] = 0;
    k.len = -1; k.left = 0; k.gzip = k.expect = false;
    k.code = 0; k.outLen = k.outPos = 0; k.mem = nullptr; k.raw = false; k.cookie = false; k.ver = false; k.renew = false; k.ws = false; k.wkey[0] = 0; k.tx = nullptr;
    strcpy(k.user, "-"); strcpy(k.role, "anon"); k.xsize = 0; k.boot = 0; k.kind = 0; k.cgz = false; k.loc = "/login/";
#if defined(ESP32)
    k.keep = false;
#endif
  }
}

static const uint32_t AP_HOLD = 180000;
static uint32_t modeAt, connMs, upAt;
static int svcPin = -1;
static uint32_t svcAt;

static const uint32_t TRIAL_MS = 40000;
static uint8_t trial;
static volatile uint8_t trialSeen;
static uint8_t trialWhy;
#if defined(ESP32)
static const uint32_t AP_AFTER = 120000;
static uint32_t apOffAt;
#endif
static bool trialFromAp;
static uint32_t trialAt;
static volatile bool gotIp;

static bool savedConf(char *ssid, char *pass) {
  station_config c;
  if (!wifi_station_get_config_default(&c)) return false;
  memcpy(ssid, c.ssid, 32); ssid[32] = 0;
  if (pass) { memcpy(pass, c.password, 64); pass[64] = 0; }
  memset(&c, 0, sizeof c);
  return ssid[0] != 0;
}

static bool savedBegin() {
  char s[33], p[65];
  bool ok = savedConf(s, p);
  if (ok) WiFi.begin(s, p);
  memset(p, 0, sizeof p);
  return ok;
}

static bool haveSaved() { char s[33]; return savedConf(s, nullptr); }

static uint16_t tries;
int sota_wifi_trial() { return trial; }
int sota_wifi_tries() { return tries; }
#if defined(ESP32)
int sota_wifi_why() { return trialWhy; }
#else
int sota_wifi_why() { return 0; }
#endif

static void apStart();
void sota_ap() { if (!apOn) apStart(); }

static void staStart() {
  bool up = WiFi.status() == WL_CONNECTED;
  WiFi.softAPdisconnect(true);
  WiFi.mode(WIFI_STA);
  if (!up) savedBegin();
  apOn = false;
  modeAt = upAt = millis();
#if defined(ESP32)
  apOffAt = 0;
#endif
}

static void apStart() {
  char name[16];
  uint8_t m[6];
  WiFi.macAddress(m);
  snprintf(name, sizeof name, "sota-%02x%02x%02x", m[3], m[4], m[5]);
  WiFi.mode(WiFi.status() == WL_CONNECTED ? WIFI_AP_STA : WIFI_AP);
  WiFi.softAP(name);
  apOn = true;
  modeAt = millis();
}

static char newSsid[33], newPass[65];
static uint32_t applyAt;
void sota_wifi_set(const char *ssid, const char *pass) {
  strlcpy(newSsid, ssid, sizeof newSsid);
  strlcpy(newPass, pass, sizeof newPass);
  applyAt = millis() + 500;
}

static void stat() {
  uint32_t tmax = tickMaxUs, tn = tickCount;
  uint32_t dsize, dused, dlive, dcount;
  dc_stat(&dsize, &dused, &dlive, &dcount);
  tickMaxUs = 0;
  Serial.printf("STAT ip=%s ap=%d wifi=%d mode=%d conn=%u reason=%u rssi=%d heap=%u maxblock=%u dna=%u web=%u docs=%u/%u sketch=%u acc=%u timeout=%u gap=%u tick=%u ticks=%u ms=%lu rst=%u\n",
                WiFi.localIP().toString().c_str(), apOn, WiFi.status() == WL_CONNECTED, (int)WiFi.getMode(), connMs, lastReason, (int)WiFi.RSSI(), ESP.getFreeHeap(), ESP.getMaxFreeBlockSize(),
                (unsigned)st_used(ST_DNA), (unsigned)st_used(ST_WEB), (unsigned)dcount, (unsigned)dused, ESP.getSketchSize(), nAcc, nTimeout, maxGap, tmax, tn, millis(), (unsigned)ESP.getResetInfoPtr()->reason);
  maxGap = 0;
}

#if !SOTA_UART
static void console() {
  static char buf[160];
  static size_t n = 0;
  while (Serial.available()) {
    char ch = (char)Serial.read();
    if (ch == '\r') continue;
    if (ch != '\n') { if (n + 1 < sizeof buf) buf[n++] = ch; continue; }
    buf[n] = 0; n = 0;
    if (!strncmp(buf, "wifi ", 5)) {
      char *pass = strchr(buf + 5, ' ');
      if (!pass) continue;
      *pass++ = 0;
      sota_wifi_set(buf + 5, pass);
      memset(buf, 0, sizeof buf);
      Serial.println("WIFI saved");
    } else if (!strcmp(buf, "net")) {
      station_config c;
      wifi_station_get_config_default(&c);
      Serial.printf("NET saved ssid=%.32s passlen=%u", (const char *)c.ssid, (unsigned)strnlen((const char *)c.password, 64));
      wifi_station_get_config(&c);
      Serial.printf(" current ssid=%.32s passlen=%u trial=%u\n", (const char *)c.ssid, (unsigned)strnlen((const char *)c.password, 64), trial);
      memset(&c, 0, sizeof c);
    } else if (!strcmp(buf, "stat")) {
      stat();
#if defined(ESP32)
      port_stat();
#endif
    }
    else if (!strcmp(buf, "format")) { st_format(); Serial.println("FORMAT done"); }
#if SOTA_START
    else if (!strncmp(buf, "start", 5)) {
      char t[48];
      const char *arg = buf[5] == ' ' ? buf + 6 : "";
      if (*arg) Serial.println(start_request(arg, strlen(arg)) == 200 ? "START restarting" : "START ? empty | normal");
      else { start_info(t, sizeof t); Serial.println(t); }
    }
#endif
  }
}
#endif

#if SOTA_INFO
static uint32_t paceAt, paceTick, paceGap;
static void paceRoll(uint32_t now) {
  if (now - paceAt < 10000u) return;
  paceAt = now; paceTick = tickMaxUs; paceGap = maxGap; tickMaxUs = 0; maxGap = 0;
}
void sota_pace(uint32_t *ticks, uint32_t *ms, uint32_t *tick_us, uint32_t *gap_ms) {
  uint32_t t = tickMaxUs, g = maxGap;
  *ticks = tickCount; *ms = millis();
  if (paceTick > t) t = paceTick;
  if (paceGap > g) g = paceGap;
  *tick_us = t; *gap_ms = g;
}
#endif

void sota_setup(int service_pin) {
  Serial.begin(115200);
  start_setup(service_pin);
  WiFi.persistent(false);
  WiFi.setAutoReconnect(true);
  static WiFiEventHandler onLost = WiFi.onStationModeDisconnected([](const WiFiEventStationModeDisconnected &e) {
    lastReason = (uint8_t)e.reason;
#if defined(ESP32)
    if (trial == 1) trialSeen = wl_seen(trialSeen, (uint8_t)e.reason);
#endif
  });
  static WiFiEventHandler onIp = WiFi.onStationModeGotIP([](const WiFiEventStationModeGotIP &) { gotIp = true; });
  WiFi.mode(WIFI_STA);
  WiFi.setSleepMode(WIFI_NONE_SLEEP);
  if (haveSaved()) { WiFi.begin(); modeAt = millis(); } else apStart();
  svcPin = service_pin;
  if (svcPin >= 0) pinMode(svcPin, INPUT_PULLUP);
  docsSetup();
  dna_setup();
#if SOTA_UART
  uart_setup();
#endif
  server.begin();
#if !defined(ESP32)
  setTimer1Callback(tickIsr);
#endif
  char info[240];
  fw_info(info, sizeof info);
  Serial.printf("\nSOTA " SOTA_CHIP " boot reset=%s %s\n", ESP.getResetReason().c_str(), info);
  stat();
}

#if defined(ESP32)
static void netStep() {
#else
void sota_loop() {
#endif
  uint32_t now = millis();
  moved = false;
  if (lastLoop && now - lastLoop > maxGap) maxGap = now - lastLoop;
  lastLoop = now;
#if SOTA_INFO
  paceRoll(now);
#endif
#if SOTA_UART
  uart_pump();
#else
  console();
#endif
  if (applyAt && (int32_t)(now - applyAt) > 0) {
    applyAt = 0;
    trialFromAp = apOn;
#if defined(ESP32)
    if (apOn) { WiFi.mode(WIFI_AP_STA); apOffAt = 0; }
    else WiFi.mode(WIFI_STA);
#else
    WiFi.softAPdisconnect(true);
    WiFi.mode(WIFI_STA);
#endif
    wifi_station_disconnect();
    gotIp = false;
    trialSeen = 0; trialWhy = 0;
    trial = 1;
    WiFi.begin(newSsid, newPass);
    memset(newPass, 0, sizeof newPass);
#if !defined(ESP32)
    apOn = false;
#endif
    modeAt = trialAt = now;
    tries++;
  }
  if (trial == 1) {
    if (gotIp && WiFi.status() == WL_CONNECTED) {
      station_config c;
      wifi_station_get_config(&c);
      wifi_station_set_config(&c);
      memset(&c, 0, sizeof c);
      trial = 2;
#if defined(ESP32)
      if (apOn) apOffAt = now + AP_AFTER;
#endif
    } else if (now - trialAt > TRIAL_MS) {
#if defined(ESP32)
      trialWhy = wl_why(trialSeen);
#endif
      trial = 3;
      wifi_station_disconnect();
#if defined(ESP32)
      if (trialFromAp && apOn) WiFi.mode(WIFI_AP);
      else
#endif
      if (trialFromAp || !savedBegin()) apStart();
    }
  }
  if (!apOn) {
    if (!connMs && WiFi.status() == WL_CONNECTED) connMs = now;
    if (trial != 1 && WiFi.status() != WL_CONNECTED && now - modeAt > 30000) { savedBegin(); modeAt = now; }
    if (WiFi.status() == WL_CONNECTED) upAt = now;
    else if (trial != 1 && now - upAt > 120000) { upAt = now; apStart(); }
  } else if (now - modeAt > AP_HOLD && WiFi.softAPgetStationNum() == 0 && haveSaved()) staStart();
#if defined(ESP32)
  if (apOn && apOffAt && trial != 1 && (int32_t)(now - apOffAt) > 0) staStart();
#endif
  if (svcPin >= 0) {
    if ((dna_pins() >> svcPin & 1) || digitalRead(svcPin)) svcAt = now;
    else if (now - svcAt > 5000) { svcAt = now; sota_ap(); }
  }
  acceptNew();
  for (auto &k : conns) if (k.st != ST_FREE) step(k);
  if (dc_busy()) { dc_step(); moved = true; }
#if defined(ESP32)
}
bool sota_net_step() { netStep(); fw_loop(); return moved || Serial.available(); }
void sota_run_step() { dna_loop(); start_loop(); link_pump(); }
#else
  dna_loop();
  start_loop();
  link_pump();
  fw_loop();
  if (!moved && !Serial.available()) delay(1);
}
#endif
