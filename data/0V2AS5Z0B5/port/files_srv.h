// Files and WebDAV inside the HTTP server.
#pragma once
#include <time.h>

static uint32_t filesNow() { time_t t = time(nullptr); return t > 1600000000 ? (uint32_t)t : 0; }
static void filesSetup() { docs_clock(filesNow); }

static void filesClose(Conn &k) {
  if (k.f.rd) { fl_close(k.f.rd); k.f.rd = nullptr; }
  if (k.f.dest) { free(k.f.dest); k.f.dest = nullptr; }
}

static void filesFirst(Conn &k, const char *url) {
  size_t n = strcspn(url, "?#");
  k.f.slash = n > 1 && url[n - 1] == '/';
  k.f.depth = 1; k.f.over = true; k.f.walk = {0, 0};
}

static bool filesHeader(Conn &k, const char *name, const char *v) {
  if (!strcasecmp(name, "Depth")) { k.f.depth = (*v != '0'); return true; }
  if (!strcasecmp(name, "Overwrite")) { k.f.over = (*v != 'F' && *v != 'f'); return true; }
  if (!strcasecmp(name, "Destination")) {
    if (!k.f.dest) k.f.dest = (char *)malloc(DC_PATH + 2);
    if (k.tooLong || !k.f.dest || !dav_dest(v, k.f.dest, DC_PATH + 2)) k.bad = true;
    return true;
  }
  return false;
}

static void filesPath(const Conn &k, char *out, size_t cap) { snprintf(out, cap, "%s%s", k.path, k.f.slash && k.path[1] ? "/" : ""); }

static int filesDelete(Conn &k) {
  char p[DC_PATH + 3];
  filesPath(k, p, sizeof p);
  return dav_delete(p);
}

static bool filesDav(Conn &k) {
  const char *m = k.method;
  char p[DC_PATH + 3];
  if (!docs_files() || k.raw || !strncmp(k.path, "/~/", 3)) return false;
  filesPath(k, p, sizeof p);
  if (!strcmp(m, "OPTIONS")) {
    static char h[160];
    snprintf(h, sizeof h, "DAV: 1, 2\r\nAllow: %s\r\nMS-Author-Via: DAV\r\n", dav_allow());
    reply(k, 200, "OK", h);
    return true;
  }
  if (!strcmp(m, "PROPFIND")) {
    if (!dav_kind(p)) { replyCode(k, 404); return true; }
    if (k.mem) free(k.mem);
    k.mem = (uint8_t *)malloc(FL_CHUNK);
    if (!k.mem) { replyCode(k, 507); return true; }
    k.memLen = k.memPos = 0;
    outf(k, "HTTP/1.1 207 Multi-Status\r\nConnection: close\r\nContent-Type: application/xml; charset=utf-8\r\nTransfer-Encoding: chunked\r\n\r\n");
    k.st = ST_DAV;
    return true;
  }
  if (!strcmp(m, "MKCOL")) { replyCode(k, k.len > 0 ? 415 : dav_mkcol(p)); return true; }
  if (!strcmp(m, "COPY") || !strcmp(m, "MOVE")) {
    char url[DC_PATH + 3];
    if (!k.f.dest) { replyCode(k, 400); return true; }
    strlcpy(url, k.f.dest, sizeof url);
    size_t n = strlen(url);
    if (n > 1 && url[n - 1] == '/') url[n - 1] = 0;
    if (!strncmp(url, "/~/", 3) || !dna_allowed(k.role, url, 2)) { replyCode(k, 403); return true; }
    replyCode(k, dav_transfer(p, k.f.dest, m[0] == 'M', k.f.over));
    return true;
  }
  if (!strcmp(m, "LOCK")) {
    static char body[512];
    if (!dav_lock(p, body, sizeof body)) { replyCode(k, 500); return true; }
    reply(k, 200, "OK", "Content-Type: application/xml; charset=utf-8\r\nLock-Token: <opaquelocktoken:sota-files>\r\n", body);
    return true;
  }
  if (!strcmp(m, "UNLOCK")) { replyCode(k, 204); return true; }
  return false;
}

static void filesDavStep(Conn &k) {
  if (k.outLen) return;
  if (k.memPos >= k.memLen) {
    char p[DC_PATH + 3];
    filesPath(k, p, sizeof p);
    k.memLen = dav_list(p, k.f.depth, &k.f.walk, (char *)k.mem, FL_CHUNK);
    k.memPos = 0;
    if (!k.memLen) { outf(k, "0\r\n\r\n"); k.st = ST_FLUSH; return; }
    outf(k, "%x\r\n", (unsigned)k.memLen);
  }
  uint32_t n = min((uint32_t)(sizeof k.out - k.outLen - 2), k.memLen - k.memPos);
  memcpy(k.out + k.outLen, k.mem + k.memPos, n);
  k.outLen = (uint16_t)(k.outLen + n);
  k.memPos += n;
  if (k.memPos >= k.memLen) { memcpy(k.out + k.outLen, "\r\n", 2); k.outLen = (uint16_t)(k.outLen + 2); }
  touch(k);
}
