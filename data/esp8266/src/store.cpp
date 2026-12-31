// Groups in raw flash sectors, two copies of each.
#include "store.h"
#include "sota.h"
#include <Arduino.h>

#if defined(ESP32)
static uint32_t fsEnd() { return sota_fs_off + sota_fs_len; }
extern "C" {
#include SOTA_PORT_FILES
}
static bool rawOnly;
static bool webFiles(int obj) { return obj == ST_WEB && !rawOnly && fl_on(); }
static bool webPut(const char *name, const uint8_t *data, uint32_t len) {
  bool ok = fl_web_put(name, data, len) == 1;
  if (!ok && data) return false;
  rawOnly = true;
  bool gone = st_put(ST_WEB, name, nullptr, 0);
  rawOnly = false;
  return ok && (gone || data);
}
#else
extern "C" uint32_t _FS_end;
static uint32_t fsEnd() { return (uint32_t)(uintptr_t)&_FS_end - 0x40200000; }
#endif
static const uint32_t SECT = 4096;
static const uint32_t MAGIC = 0x4A424F53;
struct Head { uint32_t magic, seq, len, crc; };

static uint32_t at(int obj, int copy) { return fsEnd() - SOTA_DATA_AREA + ST_BASE + (uint32_t)(obj * 2 + copy) * ST_COPY; }

static uint32_t crcAdd(uint32_t c, const uint8_t *p, uint32_t n) {
  while (n--) { c ^= *p++; for (int i = 0; i < 8; i++) c = (c >> 1) ^ (0xEDB88320 & -(c & 1)); }
  return c;
}

static bool valid(int obj, int copy, uint32_t *len, uint32_t *seq) {
  Head h;
  if (!ESP.flashRead(at(obj, copy), (uint32_t *)&h, sizeof h) || h.magic != MAGIC || h.len > ST_MAX) return false;
  uint32_t c = 0xFFFFFFFF, buf[32];
  for (uint32_t o = 0; o < h.len; o += sizeof buf) {
    uint32_t k = h.len - o < sizeof buf ? h.len - o : sizeof buf;
    if (!ESP.flashRead(at(obj, copy) + sizeof h + o, buf, (k + 3) & ~3u)) return false;
    c = crcAdd(c, (const uint8_t *)buf, k);
  }
  if (~c != h.crc) return false;
  *len = h.len; *seq = h.seq;
  return true;
}

static int active(int obj, uint32_t *seq) {
  uint32_t n, s[2] = {0, 0};
  int ok[2];
  for (int c = 0; c < 2; c++) ok[c] = valid(obj, c, &n, &s[c]);
  int a = ok[0] && ok[1] ? (s[1] > s[0] ? 1 : 0) : ok[0] ? 0 : ok[1] ? 1 : -1;
  if (seq) *seq = a < 0 ? 0 : s[a];
  return a;
}

static bool rd(uint32_t addr, uint8_t *dst, uint32_t n) {
  uint32_t w[16];
  while (n) {
    uint32_t a = addr & ~3u, skip = addr - a, k = sizeof w - skip;
    if (k > n) k = n;
    if (!ESP.flashRead(a, w, (skip + k + 3) & ~3u)) return false;
    memcpy(dst, (const uint8_t *)w + skip, k);
    addr += k; dst += k; n -= k;
  }
  return true;
}

template <typename F> static bool walk(uint32_t src, uint32_t n, F fn) {
  for (uint32_t o = 0; o + 3 <= n;) {
    uint8_t h[34];
    if (!rd(src + o, h, 1)) return false;
    uint32_t l = h[0], d = o + 1 + l;
    if (!l || l > 31 || d + 2 > n) break;
    if (!rd(src + o + 1, h + 1, l + 2)) return false;
    uint32_t dl = h[1 + l] | (uint32_t)h[2 + l] << 8;
    if (d + 2 + dl > n) break;
    char name[32];
    memcpy(name, h + 1, l); name[l] = 0;
    if (fn(o, name, src + d + 2, dl, 1 + l + 2 + dl)) break;
    o = d + 2 + dl;
  }
  return true;
}

static bool current(int obj, uint32_t *src, uint32_t *n, uint32_t *seq) {
  int a = active(obj, seq);
  *n = 0; *src = 0;
  if (a < 0 || !valid(obj, a, n, seq)) return false;
  *src = at(obj, a) + sizeof(Head);
  return true;
}

uint8_t *st_get(int obj, const char *name, uint32_t *len) {
  uint32_t src, n, seq;
  uint8_t *out = nullptr;
  *len = 0;
#if defined(ESP32)
  if (webFiles(obj) && fl_web_len(name, &n)) {
    if ((out = (uint8_t *)malloc(n ? n : 1)) && fl_web_read(name, out, n) != n) { free(out); out = nullptr; }
    if (out) *len = n;
    return out;
  }
#endif
  if (!current(obj, &src, &n, &seq)) return nullptr;
  walk(src, n, [&](uint32_t, const char *nm, uint32_t d, uint32_t dl, uint32_t) {
    if (strcmp(nm, name)) return false;
    if ((out = (uint8_t *)malloc(dl ? dl : 1)) && !rd(d, out, dl)) { free(out); out = nullptr; }
    if (out) *len = dl;
    return true;
  });
  return out;
}

struct Out { uint32_t base, off, crc, n; bool ok; uint32_t buf[64]; };
static void put(Out &o, const uint8_t *p, uint32_t n) {
  o.crc = crcAdd(o.crc, p, n);
  while (n && o.ok) {
    uint32_t k = sizeof o.buf - o.n;
    if (k > n) k = n;
    memcpy((uint8_t *)o.buf + o.n, p, k);
    o.n += k; p += k; n -= k;
    if (o.n == sizeof o.buf) { o.ok = ESP.flashWrite(o.base + sizeof(Head) + o.off, o.buf, o.n); o.off += o.n; o.n = 0; }
  }
}
static void copy(Out &o, uint32_t src, uint32_t n) {
  uint8_t t[64];
  while (n && o.ok) {
    uint32_t k = n < sizeof t ? n : sizeof t;
    if (!rd(src, t, k)) { o.ok = false; return; }
    put(o, t, k);
    src += k; n -= k;
  }
}
static bool same(uint32_t src, const uint8_t *p, uint32_t n) {
  uint8_t t[64];
  for (uint32_t o = 0; o < n; o += sizeof t) {
    uint32_t k = n - o < sizeof t ? n - o : sizeof t;
    if (!rd(src + o, t, k) || memcmp(t, p + o, k)) return false;
  }
  return true;
}

bool st_put(int obj, const char *name, const uint8_t *data, uint32_t len) {
#if defined(ESP32)
  if (webFiles(obj)) return webPut(name, data, len);
#endif
  size_t nl = strlen(name);
  if (!nl || nl > 31 || len > 0xFFFF) return false;
  uint32_t src, n, seq = 0, add = data ? 1 + nl + 2 + len : 0;
  int32_t at0 = -1;
  uint32_t dl = 0, whole = 0, d = 0;
  bool has = current(obj, &src, &n, &seq);
  if (has && !walk(src, n, [&](uint32_t o, const char *nm, uint32_t dd, uint32_t l, uint32_t w) {
        if (strcmp(nm, name)) return false;
        at0 = (int32_t)o; d = dd; dl = l; whole = w;
        return true;
      })) return false;
  if (!data && at0 < 0) return true;
  if (data && at0 >= 0 && dl == len && same(d, data, len)) return true;
  uint32_t total = n - (at0 >= 0 ? whole : 0) + add;
  if (total > ST_MAX) return false;
  int to = active(obj, nullptr) == 0 ? 1 : 0;
  Out o;
  o.base = at(obj, to); o.off = 0; o.crc = 0xFFFFFFFF; o.n = 0; o.ok = true;
  for (uint32_t s = 0; s < ST_COPY / SECT; s++) if (!ESP.flashEraseSector(o.base / SECT + s)) return false;
  if (has && at0 >= 0) { copy(o, src, (uint32_t)at0); copy(o, src + (uint32_t)at0 + whole, n - (uint32_t)at0 - whole); }
  else if (has) copy(o, src, n);
  if (data) {
    uint8_t h[34];
    h[0] = (uint8_t)nl; memcpy(h + 1, name, nl); h[1 + nl] = (uint8_t)len; h[2 + nl] = (uint8_t)(len >> 8);
    put(o, h, 3 + nl);
    put(o, data, len);
  }
  if (o.ok && o.n) {
    uint32_t m = (o.n + 3) & ~3u;
    memset((uint8_t *)o.buf + o.n, 0xFF, m - o.n);
    o.ok = ESP.flashWrite(o.base + sizeof(Head) + o.off, o.buf, m);
  }
  if (!o.ok) return false;
  Head h = { MAGIC, seq + 1, total, ~o.crc };
  return ESP.flashWrite(o.base, (uint32_t *)&h, sizeof h);
}

void st_each(int obj, void (*fn)(const char *name, const uint8_t *data, uint32_t len, void *ctx), void *ctx, uint32_t head) {
  uint32_t src, n, seq;
#if defined(ESP32)
  if (webFiles(obj)) {
    char nm[32];
    for (uint32_t it = 0, dl; fl_web_each(&it, nm, sizeof nm, &dl);) {
      if (head && dl > head) dl = head;
      uint8_t *b = (uint8_t *)malloc(dl ? dl : 1);
      if (b && fl_web_read(nm, b, dl) == dl) fn(nm, b, dl, ctx);
      free(b);
    }
  }
#endif
  if (!current(obj, &src, &n, &seq)) return;
  walk(src, n, [&](uint32_t, const char *nm, uint32_t d, uint32_t dl, uint32_t) {
#if defined(ESP32)
    if (webFiles(obj) && fl_web_len(nm, nullptr)) return false;
#endif
    if (head && dl > head) dl = head;
    uint8_t *b = (uint8_t *)malloc(dl ? dl : 1);
    if (b && rd(d, b, dl)) fn(nm, b, dl, ctx);
    free(b);
    return false;
  });
}

bool st_has(int obj, const char *name) {
  uint32_t src, n, seq;
  bool hit = false;
#if defined(ESP32)
  if (webFiles(obj) && fl_web_len(name, nullptr)) return true;
#endif
  if (!current(obj, &src, &n, &seq)) return false;
  walk(src, n, [&](uint32_t, const char *nm, uint32_t, uint32_t, uint32_t) { return hit = !strcmp(nm, name); });
  return hit;
}

void st_format() { for (int o = 0; o < 2; o++) for (uint32_t s = 0; s < 2 * ST_COPY / SECT; s++) ESP.flashEraseSector(at(o, 0) / SECT + s); }

uint32_t st_seq(int obj) {
  uint32_t s = 0;
  for (int c = 0; c < 2; c++) { Head h; if (ESP.flashRead(at(obj, c), (uint32_t *)&h, sizeof h) && h.magic == MAGIC && h.seq > s) s = h.seq; }
#if defined(ESP32)
  if (webFiles(obj)) s += fl_web_seq();
#endif
  return s;
}

uint32_t st_used(int obj) {
  uint32_t n = 0, seq;
  int a = active(obj, &seq);
  if (a >= 0) valid(obj, a, &n, &seq);
#if defined(ESP32)
  if (webFiles(obj)) n += fl_web_used();
#endif
  return n;
}
