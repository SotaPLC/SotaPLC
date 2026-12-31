// Groups, installed parts, autostart and saving.
#include <time.h>
#include "dna.h"
#include "sota.h"
#include "store.h"
#include "link.h"
#include "uart.h"
#include "net.h"
#include "dbg.h"
#include "start.h"
#include "plug_logic.h"
#if defined(ESP32)
#include "sdkconfig.h"
#endif
#if defined(ESP32) && defined(CONFIG_SOTA_PARTS)
#define SOTA_PARTS32 1
#else
#define SOTA_PARTS32 0
#endif
#if SOTA_PARTS32
#include SOTA_PORT_PARTS
#include SOTA_PORT_LAY
#include "esp_heap_caps.h"
static pl_lay laid;
#endif
#include "pull.h"
#include "docs.h"
#include "lists.h"
#if defined(ESP32)
#include <WiFi.h>
#else
#include <ESP8266WiFi.h>
#endif
#include <WiFiUdp.h>
extern "C" {
#include "disp.h"
#include "pulse.h"
#include "auth.h"
#include "sha256.h"
#if defined(ESP32) || SOTA_MONO
extern const sd_class *const sota_static[];
extern const unsigned sota_static_n;
#endif
#if defined(ESP32)
extern const sd_alias_static sota_alias[];
extern const unsigned sota_alias_n;
#else
extern uint32_t _FS_end;
#endif
}

static const uint32_t AREA = SOTA_PLUG_AREA;
static const uint32_t SPLG = 0x474C5053;
static uint32_t base;
static uint32_t nextOff;
#if SOTA_PARTS32
static const int NLINKED = 16;
static const int NPARTS = 16;
static const sd_class *classes[32];
#else
static const sd_class *classes[16];
#endif
#if defined(ESP32)
static const int NALIAS = 4;
static sd_class aliasCls[NALIAS];
#endif
static int nclasses;

static inline uint32_t rd(uint32_t off) { return *(const uint32_t *)(base + off); }
#if SOTA_MONO
static inline bool inArea(const sd_class *c) { return (uint32_t)c >= base && (uint32_t)c < base + AREA; }
#endif
#if SOTA_MONO && !SOTA_PARTS32
static const sd_class *linkedClass(uint32_t id) {
  for (unsigned i = 0; i < sota_static_n; i++) if (sota_static[i]->id == id) return sota_static[i];
  return nullptr;
}
#endif
#if defined(ESP32)
static inline uint32_t flashOff(uint32_t off) { return sota_fs_off + sota_fs_len - SOTA_DATA_AREA + off; }
#else
static inline uint32_t flashOff(uint32_t off) { return base - 0x40200000 + off; }
#endif

static void eraseArea() {
  for (uint32_t s = 0; s < AREA / 4096; s++) { ESP.flashEraseSector(flashOff(0) / 4096 + s); yield(); }
}

#if SOTA_PARTS32
struct Part { sd_class *cls; uint32_t *code; uint32_t off, crc; int32_t base; };
static Part parts[NPARTS];
static int nparts, nlinked;
static uint32_t partsRev;
static uint32_t crcOf(const uint8_t *p, uint32_t n);
static int instances(const sd_class *c);
static int partOf(const sd_class *c) {
  for (int k = 0; k < nparts; k++) if (parts[k].cls == c) return k;
  return -1;
}
static const sd_class *linkedClass(uint32_t id) {
  for (unsigned i = 0; i < sota_static_n; i++) if (sota_static[i]->id == id) return sota_static[i];
  return nullptr;
}
static void partFree(Part *p) { heap_caps_free(p->code); free(p->cls); p->cls = nullptr; p->code = nullptr; }
static int partLoad(const uint8_t *f, uint32_t n, uint32_t off, uint32_t crc) {
  pl_part32 p;
  sd_class h;
  if (nparts >= NPARTS || pl_part32_parse(f, n, sizeof(sd_class), &p) != PL_PART_OK) return -1;
  memcpy(&h, p.blob, sizeof h);
  if (h.magic != SD_MAGIC || h.id != p.id) return -1;
  uint32_t ab = 0;
  if (sd_alias_is(&h) && pl_part32_alias(&p, sizeof(sd_class), &ab)) {
    sd_class *cls = (sd_class *)calloc(1, sizeof(sd_class));
    if (!cls) return -1;
    cls->id = h.id;
    parts[nparts] = { cls, nullptr, off, crc, (int32_t)ab };
    return nparts++;
  }
  if (!SD_ABI_OK(h.abi)) return -1;
  uint32_t cl = pl_part32_code_len(&p), dl = pl_part32_data_len(&p);
  uint32_t *code = (uint32_t *)heap_caps_malloc(cl ? cl : 4, MALLOC_CAP_EXEC | MALLOC_CAP_32BIT);
  uint8_t *data = (uint8_t *)malloc(dl);
  if (!code || !data) { heap_caps_free(code); free(data); return -1; }
  pl_part32_load(&p, code, data, (uint32_t)(uintptr_t)code, (uint32_t)(uintptr_t)data);
  parts[nparts] = { (sd_class *)data, code, off, crc, -1 };
  return nparts++;
}
static const sd_class *aliasBase(uint32_t id) {
  for (int k = 0; k < nparts; k++) if (parts[k].base < 0 && parts[k].cls->id == id) return parts[k].cls;
  return linkedClass(id);
}
static bool aliasBind(Part *p) {
  sd_alias a = { { SD_MAGIC, SD_ABI6, p->cls->id, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0 }, (uint32_t)p->base };
  sd_class out;
  bool was = p->cls->magic == SD_MAGIC;
  if (sd_alias_of(&a, aliasBase((uint32_t)p->base), &out) != 0) return was && instances(p->cls) > 0;
  if (!(was && p->cls->make != out.make && instances(p->cls) > 0)) *p->cls = out;
  return true;
}
static void scan32() {
  nclasses = 0;
  bool seen[NPARTS] = {};
  uint32_t off = 0;
  while (off + 8 <= AREA) {
    uint32_t magic = rd(off), len = rd(off + 4);
    if (magic == 0xFFFFFFFF) break;
    if ((magic != SPLG && magic != 0) || len < 8 || (len & 3) || len > AREA - off) {
      eraseArea();
      off = 0;
      break;
    }
    if (magic == SPLG) {
      const uint8_t *f = (const uint8_t *)(uintptr_t)(base + off + 8);
      uint32_t crc = crcOf(f, len - 8);
      int k = 0;
      while (k < nparts && (seen[k] || parts[k].crc != crc)) k++;
      if (k < nparts) parts[k].off = off; else k = partLoad(f, len - 8, off, crc);
      if (k >= 0) seen[k] = true;
    }
    off += len;
  }
  nextOff = off;
  int keep = 0;
  for (int k = 0; k < nparts; k++) {
    if (!seen[k] || !off) {
      if (!instances(parts[k].cls)) partFree(&parts[k]);
      continue;
    }
    parts[keep++] = parts[k];
  }
  nparts = keep;
  auto shadowed = [](uint32_t id) { for (int k = 0; k < nparts; k++) if (parts[k].cls->id == id) return true; return false; };
  for (unsigned i = 0; i < sota_static_n && nclasses < NLINKED; i++) if (!shadowed(sota_static[i]->id)) classes[nclasses++] = sota_static[i];
  for (unsigned i = 0; i < sota_alias_n && (int)i < NALIAS && nclasses < NLINKED; i++) {
    sd_alias a = { { SD_MAGIC, SD_ABI6, sota_alias[i].id, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0 }, sota_alias[i].base->id };
    if (!shadowed(sota_alias[i].id) && sd_alias_of(&a, sota_alias[i].base, &aliasCls[i]) == 0) classes[nclasses++] = &aliasCls[i];
  }
  nlinked = nclasses;
  for (int k = 0; k < nparts; k++) if (parts[k].base < 0) classes[nclasses++] = parts[k].cls;
  for (int k = 0; k < nparts; k++) if (parts[k].base >= 0 && aliasBind(&parts[k])) classes[nclasses++] = parts[k].cls;
}
#endif

static void scan() {
#if SOTA_PARTS32
  scan32();
  partsRev++;
  return;
#elif defined(ESP32)
  nclasses = 0;
  for (unsigned i = 0; i < sota_static_n && nclasses < 16; i++) classes[nclasses++] = sota_static[i];
  for (unsigned i = 0; i < sota_alias_n && (int)i < NALIAS && nclasses < 16; i++) {
    sd_alias a = { { SD_MAGIC, SD_ABI6, sota_alias[i].id, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0 }, sota_alias[i].base->id };
    if (sd_alias_of(&a, sota_alias[i].base, &aliasCls[i]) == 0) classes[nclasses++] = &aliasCls[i];
  }
  nextOff = AREA;
  return;
#endif
  nclasses = 0;
  int linked = 0;
#if SOTA_MONO
  for (unsigned i = 0; i < sota_static_n && nclasses < 16; i++) classes[nclasses++] = sota_static[i];
#endif
  linked = nclasses;
  uint32_t off = 0;
  while (off + 8 <= AREA) {
    uint32_t magic = rd(off), len = rd(off + 4);
    if (magic == 0xFFFFFFFF) break;
    if ((magic != SPLG && magic != 0) || len < 8 || (len & 3) || len > AREA - off) {
      eraseArea();
      off = 0;
      nclasses = linked;
      break;
    }
    const sd_class *c = (const sd_class *)(base + off + 8);
    if (magic == SPLG && c->magic == SD_MAGIC && SD_ABI_OK(c->abi)) {
      int k = 0;
      while (k < linked && classes[k]->id != c->id) k++;
      if (k < linked) classes[k] = c;
      else if (nclasses < 16) classes[nclasses++] = c;
    }
    off += len;
  }
  nextOff = off;
}

static const sd_class *findClass(uint32_t id) {
  for (int i = 0; i < nclasses; i++) if (classes[i]->id == id) return classes[i];
  return nullptr;
}

const sd_class *dna_link_lib(const char *scheme) {
  uint32_t w[2] = { 0, 0 };
  strncpy((char *)w, scheme, 7);
  for (int i = 0; i < nclasses; i++) {
    const sd_link_lib *b = (const sd_link_lib *)classes[i];
    if (classes[i]->id >= SD_LINK_ID && b->scheme[0] == w[0] && b->scheme[1] == w[1]) return classes[i];
  }
  return nullptr;
}

static int instances(const sd_class *c) {
  int n = 0;
  for (int k = 0; k < SD_MAX_GROUPS; k++) {
    sd_group *g = sd_at(k);
    if (!g) continue;
    for (uint32_t i = 1; i < g->n; i++) {
      if (SD_REC(g, i)->kind != SD_NODE) continue;
      uint32_t at = (uint32_t)SD_REC(g, i)->cls;
#if SOTA_PARTS32
      (void)at;
      if (c ? SD_REC(g, i)->cls == c : partOf(SD_REC(g, i)->cls) >= 0) n++;
#else
      if (c ? SD_REC(g, i)->cls == c : (at >= base && at < base + AREA)) n++;
#endif
    }
  }
  return n;
}

static const sd_class *builtinClass(uint32_t id);

static int plugPut(const uint8_t *blob, uint32_t len, bool replace = false) {
#if SOTA_PARTS32
  (void)blob; (void)len; (void)replace;
  return 415;
#endif
  uint32_t total = 8 + ((len + 3) & ~3u), addr = base + nextOff + 8;
  if (len < sizeof(sd_class) || nextOff + total > AREA) return 507;
  sd_class h;
  memcpy(&h, blob, sizeof h);
  if (h.magic != SD_MAGIC || !SD_ABI_OK(h.abi)) return 400;
  if (plug_refused(h.id, !!builtinClass(h.id))) return 409;
  if (findClass(h.id) && !replace) return 409;
  const uint32_t *fn = (const uint32_t *)&h.make;
  for (int i = 0; i < 6; i++) if (fn[i] && (fn[i] < addr || fn[i] >= addr + len)) return 400;
  for (uint32_t o = nextOff; o < nextOff + total; o += 4) if (rd(o) != 0xFFFFFFFF) return 507;
  uint32_t *buf = (uint32_t *)malloc(total);
  if (!buf) return 507;
  memset(buf, 0xff, total);
  memcpy(buf + 2, blob, len);
  bool ok = ESP.flashWrite(flashOff(nextOff + 8), buf + 2, total - 8);
  buf[0] = SPLG; buf[1] = total;
  ok = ok && ESP.flashWrite(flashOff(nextOff), buf, 8);
  free(buf);
  scan();
  if (ok && !replace && !start_empty()) {
    const sd_class *host = builtinClass(h.id), *part = findClass(h.id);
    if (host && part) sd_reclass(host, part);
  }
  return ok ? 201 : 507;
}

static const uint32_t SPRL = 0x4C525053;
static void relSave(uint32_t id, const uint8_t *file);
#if SOTA_PARTS32
static int plugPlace32(const uint8_t *file, uint32_t len, bool replace) {
  uint32_t m = 0, total = 8 + ((len + 3) & ~3u);
  pl_part32 p;
  sd_class h;
  memset(&h, 0, sizeof h);
  if (len >= 4) memcpy(&m, file, 4);
  int parse = pl_part32_parse(file, len, sizeof(sd_class), &p);
  if (parse == PL_PART_OK) memcpy(&h, p.blob, sizeof h);
  uint32_t ab = 0;
  bool alias = parse == PL_PART_OK && h.magic == SD_MAGIC && sd_alias_is(&h) && pl_part32_alias(&p, sizeof(sd_class), &ab);
  bool cls = parse == PL_PART_OK && h.magic == SD_MAGIC && (SD_ABI_OK(h.abi) || alias) && h.id == p.id;
  int no = pl_part32_verdict(m == SPRL, parse, cls, cls && plug_refused(h.id, !!builtinClass(h.id)), cls && partOf(findClass(h.id)) >= 0, replace,
                             nparts, NPARTS, total, nextOff <= AREA ? AREA - nextOff : 0);
  if (no) return no;
  if (alias && !aliasBase(ab)) return 424;
  for (uint32_t o = nextOff; o < nextOff + total; o += 4) if (rd(o) != 0xFFFFFFFF) return 507;
  uint32_t *buf = (uint32_t *)malloc(total);
  if (!buf) return 507;
  memset(buf, 0xff, total);
  memcpy(buf + 2, file, len);
  uint32_t at = nextOff, crc = crcOf((const uint8_t *)(buf + 2), total - 8);
  bool ok = ESP.flashWrite(flashOff(at + 8), buf + 2, total - 8);
  buf[0] = SPLG; buf[1] = total;
  ok = ok && ESP.flashWrite(flashOff(at), buf, 8);
  free(buf);
  const sd_class *host = findClass(h.id);
  if (!host) host = builtinClass(h.id);
  scan();
  int k = 0;
  while (k < nparts && !(parts[k].off == at && parts[k].crc == crc)) k++;
  if (ok && k == nparts) {
    uint32_t zero = 0;
    ESP.flashWrite(flashOff(at), &zero, 4);
    scan();
    return 507;
  }
  if (ok && !replace && !start_empty() && host && partOf(host) < 0) sd_reclass(host, parts[k].cls);
  return ok ? 201 : 507;
}
#endif
static int plugPlace(uint8_t *file, uint32_t len, bool replace = false) {
#if SOTA_PARTS32
  return plugPlace32(file, len, replace);
#endif
  if (len < 12) return 400;
  uint32_t h[3];
  memcpy(h, file, 12);
  if (h[0] != SPRL || h[2] > 512 || 12 + 4 * h[2] > len || h[1] > len - 12 - 4 * h[2]) return 400;
  uint32_t addr = base + nextOff + 8, n = h[2], blen = h[1];
  uint8_t *blob = file + 12 + 4 * n;
  for (uint32_t i = 0; i < n; i++) {
    uint32_t o, w;
    memcpy(&o, file + 12 + 4 * i, 4);
    if ((o & 3) || o + 4 > blen) return 400;
    memcpy(&w, blob + o, 4); w += addr; memcpy(blob + o, &w, 4);
  }
  sd_class hc;
  memcpy(&hc, blob, sizeof hc);
  int code = plugPut(blob, blen, replace);
  if (code == 201) relSave(hc.id, file);
  return code;
}

static void relKey(uint32_t id, char *k, size_t n) { snprintf(k, n, ".rl%u", (unsigned)id); }
static void relSave(uint32_t id, const uint8_t *file) {
  uint32_t n;
  memcpy(&n, file + 8, 4);
  uint16_t *tb = (uint16_t *)malloc(2 * n + 2);
  if (!tb) return;
  for (uint32_t i = 0; i < n; i++) {
    uint32_t o;
    memcpy(&o, file + 12 + 4 * i, 4);
    uint32_t j = i;
    while (j && tb[j - 1] > o) { tb[j] = tb[j - 1]; j--; }
    tb[j] = (uint16_t)o;
  }
  char k[16];
  relKey(id, k, sizeof k);
  st_put(ST_DNA, k, (const uint8_t *)tb, 2 * n);
  free(tb);
}
static bool packWrite(uint32_t sec, const uint8_t *buf, uint32_t n) {
  bool ok = ESP.flashEraseSector(flashOff(sec * 4096) / 4096);
  if (ok && n) ok = ESP.flashWrite(flashOff(sec * 4096), (uint32_t *)buf, (n + 3) & ~3u);
  yield();
  return ok;
}
static int plugPack0() {
#if defined(ESP32) && !SOTA_PARTS32
  return 204;
#endif
  uint32_t in = 0, gap = AREA;
  while (in + 8 <= AREA) {
    uint32_t m = rd(in), len = rd(in + 4);
    if (m == 0xFFFFFFFF) break;
    if (m == 0) { gap = in; break; }
    in += len;
  }
  if (gap == AREA) return 204;
  uint8_t *buf = (uint8_t *)malloc(4096);
  if (!buf) return 503;
  link_libs(false);
  struct Mv { uint32_t from, to, len; } mv[16];
  int nm = 0;
  uint32_t S = gap & ~4095u;
  for (;;) {
    in = 0;
    while (in + 8 <= AREA && rd(in) != 0xFFFFFFFF && in + rd(in + 4) <= S) in += rd(in + 4);
    if (in >= S) break;
    S = in & ~4095u;
  }
  uint32_t sec = S / 4096, fill = 0, out = in;
  bool ok = true;
  for (; fill < in - S; fill += 4) { uint32_t w = rd(S + fill); memcpy(buf + fill, &w, 4); }
  auto emit = [&](uint32_t w) {
    memcpy(buf + fill, &w, 4); fill += 4; out += 4;
    if (fill == 4096) { ok = ok && packWrite(sec, buf, 4096); sec++; fill = 0; }
  };
  while (ok && in + 8 <= AREA) {
    uint32_t m = rd(in), len = rd(in + 4);
    if (m == 0xFFFFFFFF) break;
    if (m == 0) { in += len; continue; }
    uint32_t tl = 0;
#if SOTA_PARTS32
    uint16_t *tb = nullptr;
#else
    const sd_class *c = (const sd_class *)(base + in + 8);
    char k[16];
    relKey(c->id, k, sizeof k);
    uint16_t *tb = (uint16_t *)st_get(ST_DNA, k, &tl);
    if (!tb && out < in) {
      uint32_t d = in - out;
      emit(0); emit(d);
      for (uint32_t i = 8; i < d; i += 4) emit(0xFFFFFFFF);
    }
#endif
    uint32_t delta = out - in;
    if (delta && nm < 16) mv[nm++] = { in, out, len };
    emit(m); emit(len);
    for (uint32_t o = 0, j = 0, n = tl / 2; o + 8 < len; o += 4) {
      uint32_t w = rd(in + 8 + o);
      while (j < n && tb[j] < o) j++;
      if (j < n && tb[j] == o) w += delta;
      emit(w);
    }
    free(tb);
    in += len;
  }
  if (ok && fill) { memset(buf + fill, 0xFF, 4096 - fill); ok = packWrite(sec, buf, fill); sec++; }
  for (; ok && sec * 4096 < in; sec++) ok = packWrite(sec, buf, 0);
  free(buf);
  for (int g = 0; g < SD_MAX_GROUPS; g++) {
    sd_group *gr = sd_at(g);
    for (uint32_t i = 1; gr && i < gr->n; i++) {
      uint32_t a = (uint32_t)SD_REC(gr, i)->cls;
      if (SD_REC(gr, i)->kind != SD_NODE || a < base || a >= base + AREA) continue;
      for (int j = 0; j < nm; j++)
        if (a - base - 8 >= mv[j].from && a - base - 8 < mv[j].from + mv[j].len) { SD_REC(gr, i)->cls = (const sd_class *)(a + mv[j].to - mv[j].from); break; }
    }
  }
  scan();
  return ok ? 204 : 507;
}
static int plugRelink(uint8_t *file, uint32_t len) {
#if defined(ESP32)
  return 409;
#endif
  uint32_t h[3];
  if (len < 12) return 400;
  memcpy(h, file, 12);
  if (h[0] != SPRL || h[2] > 512 || 12 + 4 * h[2] > len || h[1] > len - 12 - 4 * h[2]) return 400;
  uint8_t *blob = file + 12 + 4 * h[2];
  sd_class hc;
  memcpy(&hc, blob, sizeof hc);
  const sd_class *c = findClass(hc.id);
  if (!c) return 404;
  uint32_t at = (uint32_t)c, off = at - base - 8, blen = h[1];
  if (rd(off + 4) < 8 + blen) return 409;
  for (uint32_t i = 0; i < h[2]; i++) {
    uint32_t o, w;
    memcpy(&o, file + 12 + 4 * i, 4);
    if ((o & 3) || o + 4 > blen) return 400;
    memcpy(&w, blob + o, 4); w += at; memcpy(blob + o, &w, 4);
  }
  for (uint32_t o = 0; o + 4 <= blen; o += 4) { uint32_t w; memcpy(&w, blob + o, 4); if (rd(off + 8 + o) != w) return 409; }
  relSave(hc.id, file);
  return 204;
}

#if SOTA_PARTS32
static int plugDelete32(const char *idText) {
  if (!*idText) {
    if (instances(nullptr) || link_uses(nullptr)) return 409;
    eraseArea();
    scan();
    return 204;
  }
  const sd_class *c = findClass((uint32_t)atoi(idText));
  for (int j = 0; !c && j < nparts; j++) if (parts[j].cls->id == (uint32_t)atoi(idText)) c = parts[j].cls;
  int k = partOf(c);
  if (!c) return 404;
  if (k < 0) return 409;
  for (int j = 0; parts[k].base < 0 && j < nparts; j++) if (parts[j].base == (int32_t)c->id) return 409;
  if (instances(c)) {
    const sd_class *host = builtinClass(c->id);
    if (!host) host = linkedClass(c->id);
    if (!host || sd_reclass(c, host) != SD_OK) return 409;
  }
  if (instances(c) || link_uses(c)) return 409;
  uint32_t zero = 0;
  ESP.flashWrite(flashOff(parts[k].off), &zero, 4);
  scan();
  return 204;
}
#endif
static int plugDelete(const char *idText) {
#if SOTA_PARTS32
  return plugDelete32(idText);
#elif defined(ESP32)
  return 409;
#endif
  if (!*idText) {
    if (instances(nullptr) || link_uses(nullptr)) return 409;
    eraseArea();
    scan();
    return 204;
  }
  const sd_class *c = findClass((uint32_t)atoi(idText));
  if (!c) return 404;
#if SOTA_MONO
  if (!inArea(c)) return 409;
#endif
  if (instances(c)) {
    const sd_class *host = builtinClass(c->id);
#if SOTA_MONO
    if (!host) host = linkedClass(c->id);
#endif
    if (!host || sd_reclass(c, host) != SD_OK) return 409;
  }
  if (instances(c) || link_uses(c)) return 409;
  uint32_t zero = 0, id = c->id;
  ESP.flashWrite(flashOff((uint32_t)c - base - 8), &zero, 4);
  scan();
  char k[16];
  relKey(id, k, sizeof k);
  st_put(ST_DNA, k, nullptr, 0);
  return 204;
}

static int plugPack() { int code = plugPack0(); link_libs(true); return code; }

static void *hAlloc(uint32_t n) { return malloc(n); }
static void hFree(void *p) { free(p); }
static uint32_t aMs() { return millis(); }
#if defined(ESP32)
typedef uint64_t pins_t;
#else
typedef uint32_t pins_t;
#endif
static pins_t pinsUsed;
uint32_t dna_pins() { return (uint32_t)pinsUsed; }
static pins_t pinsOut;
#ifndef SOTA_PINS
#if defined(ESP32)
#define SOTA_PINS 0ULL
#else
#define SOTA_PINS 0x1F03FU
#endif
#endif
#ifndef SOTA_HEAP_MIN
#define SOTA_HEAP_MIN 0
#endif
#ifndef SOTA_BLOCK_MIN
#define SOTA_BLOCK_MIN 0
#endif
#if defined(ESP32)
static bool pinBad(uint32_t p) { return pl_pin_bad(SOTA_PINS, p); }
#else
static bool pinBad(uint32_t p) { return p > 16 || (p >= 6 && p <= 11) || !(SOTA_PINS >> p & 1); }
#endif
static bool pinDeny;
static bool pinOff(uint32_t p) {
  const sd_group *g = sd_applying();
#if defined(ESP32)
  if (!g || !pl_group_denies(g->pins, p)) return false;
#else
  if (!g || !(g->pins >> 31) || (g->pins >> p & 1)) return false;
#endif
  pinDeny = true;
  return true;
}
static int hVerdict() { bool d = pinDeny; pinDeny = false; return d ? SD_DENIED : SD_OK; }
#if !defined(ESP32)
static uint32_t owUp;
static uint32_t pwmHeld;
static uint16_t pwmHzNow = 1000;
#endif
static void aPinMode(uint32_t pin, uint32_t mode) {
  if (pinBad(pin) || pinOff(pin)) return;
#if !defined(ESP32)
  owUp &= ~(1u << pin);
  pwmHeld &= ~(1u << pin);
#endif
#if defined(ESP32)
  if (pl_pin_mode(pin, mode) < 0) return;
#endif
  pinsUsed |= (pins_t)1 << pin;
  if (mode == 1) pinsOut |= (pins_t)1 << pin; else pinsOut &= ~((pins_t)1 << pin);
  pinMode(pin, mode == 1 ? OUTPUT : mode == 2 ? INPUT_PULLUP : INPUT);
}
static void aPinWrite(uint32_t pin, uint32_t v) {
  if (pinBad(pin) || pinOff(pin)) return;
  if (!(pinsOut >> pin & 1)) aPinMode(pin, 1);
  digitalWrite(pin, v ? HIGH : LOW);
}
static uint32_t aPinRead(uint32_t pin) { return pinBad(pin) ? 0 : digitalRead(pin); }
static uint32_t aAdc() { return analogRead(A0); }
#if defined(ESP32)
static uint32_t aMv(uint32_t pin) { return pinBad(pin) || pinOff(pin) ? 0 : analogReadMilliVolts((uint8_t)pin); }
#else
static uint32_t aMv(uint32_t) { return (uint32_t)analogRead(A0) * 1000u / 1024u; }
#endif
#if defined(ESP32)
static int32_t aSpi(uint32_t sck, uint32_t mosi, uint32_t hz, const uint8_t *p, uint32_t n) {
  if (pinBad(sck) || pinBad(mosi)) return -1;
  return spiOut((uint8_t)sck, (uint8_t)mosi, hz, p, n);
}
#else
static int32_t aSpi(uint32_t, uint32_t, uint32_t, const uint8_t *, uint32_t) { return -1; }
#endif
#if !defined(ESP32)
static int owSetup(uint8_t p) {
  if (p > 15) return -1;
  if (owUp >> p & 1) return 0;
  pinMode(p, INPUT_PULLUP);
  GPOC = 1u << p;
  owUp |= 1u << p;
  return 0;
}
static int IRAM_ATTR owReset(uint8_t p) {
  if (!GPIP(p)) { delayMicroseconds(250); if (!GPIP(p)) return -1; }
  GPES = 1u << p; delayMicroseconds(480);
  uint32_t ps = xt_rsil(15);
  GPEC = 1u << p; delayMicroseconds(70);
  int r = !GPIP(p);
  xt_wsr_ps(ps);
  delayMicroseconds(410);
  return r;
}
static int IRAM_ATTR owBit(uint8_t p, int b) {
  int r = 1;
  uint32_t ps = xt_rsil(15);
  GPES = 1u << p; delayMicroseconds(b ? 3 : 60);
  GPEC = 1u << p;
  if (b) { delayMicroseconds(8); r = GPIP(p); }
  xt_wsr_ps(ps);
  delayMicroseconds(b ? 55 : 5);
  return r;
}
#endif
static int32_t aOw(uint32_t pin, uint32_t op, uint32_t v) {
  if (pinBad(pin) || pinOff(pin) || owSetup((uint8_t)pin)) return -2;
  uint8_t p = (uint8_t)pin;
  pinsUsed |= (pins_t)1 << pin;
  if (op == 0) return owReset(p);
  if (op == 1) { for (int i = 0; i < 8; i++) owBit(p, v >> i & 1); return 0; }
  if (op == 2) { uint32_t r = 0; for (int i = 0; i < 8; i++) r |= (uint32_t)owBit(p, 1) << i; return (int32_t)r; }
  if (op == 3) {
    int a = owBit(p, 1), c = owBit(p, 1);
    if (a && c) return 3;
    int d = a != c ? a : (int)(v & 1);
    owBit(p, d);
    return a | c << 1 | d << 2;
  }
  return -2;
}
static uint8_t *aWebDoc(const char *name, uint32_t *n);
static uint32_t aWebSeq();
static int32_t aWebVal(const char *name, uint32_t i, bl_val *v);
static int32_t aPwmHz(uint32_t pin, uint32_t hz) {
  if (pinBad(pin) || pinOff(pin) || hz < 100 || hz > 40000) return -1;
#if defined(ESP32)
  return pwmFreq((uint8_t)pin, hz);
#else
  if (hz != pwmHzNow) {
    if (pwmHeld & ~(1u << pin)) return -1;
    pwmHzNow = (uint16_t)hz; analogWriteFreq(hz);
  }
  pwmHeld |= 1u << pin;
  return 0;
#endif
}
#if !defined(ESP32)
#define PULSE_MAX 2
static sd_pulse_in pulseSlot[PULSE_MAX];
static void IRAM_ATTR pulseIsr(void *arg) {
  sd_pulse_in *s = (sd_pulse_in *)arg;
  sd_pulse_edge(&s->p, GPIP(s->pin), micros());
}
static int pulseStart(uint8_t pin) {
  if (pin > 15) return -2;
  sd_pulse_in *s;
  int r = (int)sd_pulse_grab(pulseSlot, PULSE_MAX, pin, &s);
  if (r) return r;
  pinMode(pin, INPUT);
  s->pin = pin;
  sd_pulse_start(&s->p, digitalRead(pin));
  s->on = 1;
  attachInterruptArg(pin, pulseIsr, s, CHANGE);
  return 0;
}
static int pulseTake(uint8_t pin, uint32_t *out) {
  sd_pulse_in *s = sd_pulse_of(pulseSlot, PULSE_MAX, pin);
  if (!s) return -2;
  noInterrupts();
  int lvl = (int)sd_pulse_take(&s->p, out);
  interrupts();
  return out[0] ? lvl : (int)!!GPIP(pin);
}
static void pulseStop(uint8_t pin) {
  sd_pulse_in *s = sd_pulse_of(pulseSlot, PULSE_MAX, pin);
  if (!s) return;
  detachInterrupt(pin);
  s->on = 0;
}
#endif
static int32_t aPulse(uint32_t pin, uint32_t op, uint32_t *out) {
  if (pinBad(pin)) return -2;
  if (op == 0) {
    if (pinOff(pin)) return -2;
    int r = pulseStart((uint8_t)pin);
    if (!r) {
      pinsUsed |= (pins_t)1 << pin; pinsOut &= ~((pins_t)1 << pin);
#if !defined(ESP32)
      owUp &= ~(1u << pin); pwmHeld &= ~(1u << pin);
#endif
    }
    return r;
  }
  if (op == 1) return out ? pulseTake((uint8_t)pin, out) : -2;
  if (op == 2) { pulseStop((uint8_t)pin); return 0; }
  return -2;
}
static void aPwm(uint32_t pin, uint32_t duty) { if (pinBad(pin) || pinOff(pin)) return; pinsUsed |= (pins_t)1 << pin; pinsOut &= ~((pins_t)1 << pin); analogWriteRange(1023); analogWrite(pin, duty > 1023 ? 1023 : duty); }
static uint32_t aName(char *out, uint32_t cap) { dna_name(out, cap); return strlen(out); }
static uint32_t aNow() {
  time_t t = time(nullptr);
  if (t < 1700000000) return 0;
  struct tm lt;
  localtime_r(&t, &lt);
  int32_t y = lt.tm_year + 1900, m = lt.tm_mon + 1;
  y -= m <= 2;
  int32_t era = y / 400, yoe = y - era * 400, doy = (153 * (m + (m > 2 ? -3 : 9)) + 2) / 5 + lt.tm_mday - 1, doe = yoe * 365 + yoe / 4 - yoe / 100 + doy;
  return (uint32_t)(era * 146097 + doe - 719468) * 86400u + (uint32_t)lt.tm_hour * 3600u + (uint32_t)lt.tm_min * 60u + (uint32_t)lt.tm_sec;
}
static int saveGroup(sd_group *g);
static void aKeep(void *self) { sd_group *g = sd_group_of(self); if (g) saveGroup(g); }
#ifndef SD_NO_SVC
#define SVC_N 8
static struct { void *self; char name[16]; int8_t mode; } SVC[SVC_N];
static void aSvcSet(void *self, const char *name, uint32_t n, int32_t mode) {
  int at = -1;
  for (int i = 0; i < SVC_N; i++) { if (SVC[i].self == self) { at = i; break; } if (at < 0 && !SVC[i].self) at = i; }
  if (at < 0) return;
  if (mode < 0 || !n) { if (SVC[at].self == self) SVC[at].self = nullptr; return; }
  if (n > 15) n = 15;
  SVC[at].self = self; memcpy(SVC[at].name, name, n); SVC[at].name[n] = 0; SVC[at].mode = (int8_t)(mode > 2 ? 2 : mode);
}
static int32_t aSvc(const char *name, uint32_t n) {
  int32_t m = -1;
  for (int i = 0; i < SVC_N; i++) if (SVC[i].self && strlen(SVC[i].name) == n && !memcmp(SVC[i].name, name, n) && (m < 0 || SVC[i].mode < m)) m = SVC[i].mode;
  return m;
}
#define RUN_N 16
static struct { void *self; char name[16]; uint8_t on; } RUN[RUN_N];
static void aRunSet(void *self, const char *name, uint32_t n, int32_t on) {
  int at = -1;
  for (int i = 0; i < RUN_N; i++) { if (RUN[i].self == self) { at = i; break; } if (at < 0 && !RUN[i].self) at = i; }
  if (at < 0) return;
  if (on < 0 || !n) { if (RUN[at].self == self) RUN[at].self = nullptr; return; }
  if (n > 15) n = 15;
  RUN[at].self = self; memcpy(RUN[at].name, name, n); RUN[at].name[n] = 0; RUN[at].on = on != 0;
}
static uint32_t aRun(const char *name, uint32_t n) {
  uint32_t k = 0;
  for (int i = 0; i < RUN_N; i++) if (RUN[i].self && RUN[i].on && strlen(RUN[i].name) == n && !memcmp(RUN[i].name, name, n)) k++;
  return k;
}
#else
static void aSvcSet(void *, const char *, uint32_t, int32_t) {}
static int32_t aSvc(const char *, uint32_t) { return 2; }
static void aRunSet(void *, const char *, uint32_t, int32_t) {}
static uint32_t aRun(const char *, uint32_t) { return 0; }
#endif
static const sd_api API PROGMEM = { sd_emit, sd_changed, aMs, aPinMode, aPinWrite, aPinRead, aAdc, aPwm, sd_emit_v, sd_arg,
                                    net_tcp_open, net_tcp_write, net_tcp_read, net_tcp_close, net_mem, aName,
                                    link_api_state, link_api_in,
                                    aNow, aKeep,
                                    aSvc, aSvcSet,
                                    aRun, aRunSet,
                                    aMv,
                                    aSpi, aWebDoc, aWebSeq, aWebVal,
                                    aOw,
                                    aPwmHz,
                                    aPulse };

struct Buf { uint8_t *p; uint32_t n, cap; bool over; uint32_t max; };
static void toBuf(void *o, const uint8_t *p, uint32_t n) {
  Buf *b = (Buf *)o;
  if (b->p && b->n + n > b->cap && b->max > b->cap) {
    uint32_t c = b->n + n + 192;
    if (c > b->max) c = b->max;
    uint8_t *q = c >= b->n + n ? (uint8_t *)realloc(b->p, c) : nullptr;
    if (q) { b->p = q; b->cap = c; }
  }
  if (!b->p || b->n + n > b->cap) { b->over = true; return; }
  memcpy(b->p + b->n, p, n);
  b->n += n;
}

static int saveGroup(sd_group *g) {
  if (start_empty()) return SD_DENIED;
#if defined(ESP32)
  const uint32_t most = 8176;
#else
  const uint32_t most = 3072;
#endif
  Buf b = { (uint8_t *)malloc(512), 0, 512, false, most };
  if (!b.p) return SD_NO_SPACE;
  sd_snapshot(g, SD_SNAP_COMPACT, toBuf, &b);
  bool ok = !b.over && st_put(ST_DNA, g->name, b.p, b.n);
  free(b.p);
  return ok ? SD_OK : SD_NO_SPACE;
}

static const char *reqUser = "-", *reqRole = "anon";
static bool secretEmit, onceAny;
static char reqCookie[160];
static bool reqActive = false;
uint32_t dnaPeer;
#if defined(ESP32)
bool dnaKeep;
#endif

static uint8_t *lsBuf;
static void lsOut(bl_val *v, int view, const char *t, uint32_t n, uint32_t n2 = 0) {
  bl_w w;
  uint32_t cap = ls_room(t, n + 1 + n2, view <= LV_WEBS ? ',' : '\n') + 16;
  free(lsBuf);
  lsBuf = n + n2 ? (uint8_t *)malloc(cap) : nullptr;
  v->type = BL_STR; v->v.s.p = (const uint8_t *)""; v->v.s.n = 0;
  if (!lsBuf) return;
  bl_w_init(&w, lsBuf, cap);
  if (n) ls_slot(&w, view, t, n);
  if (n2) ls_slot(&w, LV_WEBS, t + n + 1, n2);
  if (!w.overflow) { v->v.s.p = lsBuf; v->v.s.n = (uint32_t)w.len; }
}
static char *lsGet(const char *name, int kind, uint32_t *len) {
  uint32_t n = 0, l = 0;
  uint8_t *d = st_get(ST_DNA, name, &n);
  char *t = d ? (char *)malloc(n + 1) : nullptr;
  if (t && ls_unpack(kind, d, n, t, n, &l)) { memset(t, 0, n); l = 0; }
  if (t) t[l] = 0;
  if (d) memset(d, 0, n);
  free(d);
  if (len) *len = l;
  return t;
}
static bool lsPut(const char *name, int kind, const char *t, uint32_t n) {
  if (!n) return st_put(ST_DNA, name, nullptr, 0);
  uint32_t cap = kind == LS_ABOUT ? n + 16 : ls_room(t, n, '\n');
  uint8_t *b = (uint8_t *)malloc(cap);
  uint32_t l = b ? ls_pack(kind, t, n, b, cap) : 0;
  bool ok = l && st_put(ST_DNA, name, b, l);
  if (b) memset(b, 0, cap);
  free(b);
  return ok;
}
static bool reqMay(const char *res, int bit) { return !reqActive || !au_active() || (au_perm_of(reqUser, reqRole, res) & bit); }
static void valStr(const bl_val *v, char *out, size_t cap) {
  out[0] = 0;
  if (v->type == BL_STR && v->v.s.n < cap) { memcpy(out, v->v.s.p, v->v.s.n); out[v->v.s.n] = 0; }
}
extern const sd_class LOGIN_CLASS, WIFI_CLASS, USERS_CLASS, APPS_CLASS, LOADER_CLASS, LLM_CLASS, RTC_CLASS;
static void rolesEnsure();
static bool sotaSave();
struct Buf;
static int httpPost(const char *hostport, const char *path, const char *key, const uint8_t *a, uint32_t an, const uint8_t *b, uint32_t bn, uint8_t **resp, uint32_t *respLen, uint32_t cap);
static int hRemote(const char *addr, const char *group, uint32_t point, const bl_val *v, int wait);
static void farFlush();

#define FS_VIEW_MAX 1200u
#define FS_SP_MAX 2048u
static bool isSp(const char *n) { size_t l = strlen(n); return l > 3 && !strcmp(n + l - 3, ".sp"); }
typedef struct { bl_val name, data; uint8_t *view; uint32_t vn; } fs_t;
static void viewKeyOf(const char *group, char *key) {
  bool taken = !strcmp(group, "llm") || !strcmp(group, "about") || !strcmp(group, "repos") || !strcmp(group, "plugs") || !strcmp(group, "mqb");
  key[0] = '.'; if (taken) key[1] = '_';
  strlcpy(key + 1 + taken, group, SD_NAME - taken);
}
static void viewKey(const sd_group *g, char *key) { viewKeyOf(g->name, key); }
static void viewFree(fs_t *f) { free(f->view); f->view = nullptr; f->vn = 0; }
static void fsForget(fs_t *f) { free(f->view); memset(f, 0, sizeof *f); }
static sd_group *fsTarget(fs_t *f, void *self) {
  char n[SD_NAME];
  valStr(&f->name, n, sizeof n);
  return n[0] ? sd_find((const uint8_t *)n, strlen(n)) : sd_group_of(self);
}
static int fsSet(void *self, const sd_api *api, uint32_t slot, const bl_val *v) {
  (void)api;
  if (slot > 1 || v->type != BL_STR) return SD_BAD_SLOT;
  (slot ? ((fs_t *)self)->data : ((fs_t *)self)->name) = *v;
  if (!slot) viewFree((fs_t *)self);
  return SD_OK;
}
static int fsGet(void *self, const sd_api *api, uint32_t slot, bl_val *v) {
  (void)api;
  fs_t *f = (fs_t *)self;
  if (slot == 2) {
    char sp[SD_NAME];
    valStr(&f->name, sp, sizeof sp);
    if (sp[0] == '~' || sp[0] == '.') return SD_BAD_SLOT;
    if (isSp(sp)) {
      char res[SD_NAME + 2] = "@";
      if (!strncmp(sp, "u-", 2)) { strlcpy(res + 1, sp, SD_NAME); res[strlen(res) - 3] = 0; }
      if (!reqMay(res, AU_R)) return SD_BAD_SLOT;
      if (!f->view) f->view = st_get(ST_DNA, sp, &f->vn);
      if (!f->view) return SD_BAD_SLOT;
      v->type = BL_STR; v->v.s.p = f->view; v->v.s.n = f->vn;
      return SD_OK;
    }
    sd_group *g = fsTarget(f, self);
    if (!g) return SD_BAD_SLOT;
    if (!f->view) { char key[SD_NAME + 2]; viewKey(g, key); f->view = st_get(ST_DNA, key, &f->vn); }
    if (!f->view) return SD_BAD_SLOT;
    v->type = BL_STR; v->v.s.p = f->view; v->v.s.n = f->vn;
    return SD_OK;
  }
  if (slot > 1) return SD_BAD_SLOT;
  *v = slot ? f->data : f->name;
  return SD_OK;
}
static void fsLoop(void *self, const sd_api *api) {
  (void)api;
  fs_t *f = (fs_t *)self;
  if (f->view || f->name.type || f->data.type) fsForget(f);
}
static void fsDrop(void *self, const sd_api *api) { (void)api; viewFree((fs_t *)self); }
static int fsCall(void *self, const sd_api *api, uint32_t point, bl_it *args) {
  (void)args;
  fs_t *f = (fs_t *)self;
  sd_group *g = sd_group_of(self);
  if (!g) return SD_BAD_REF;
  if (point > 3) return SD_BAD_POINT;
  char name[SD_NAME + 2];
  bl_val data = f->data;
  if (point < 2) {
    char gname[SD_NAME];
    int e = SD_DENIED;
    valStr(&f->name, gname, sizeof gname);
    fsForget(f);
    if (!gname[0]) {
      if (point == 1) { e = SD_BAD_FORMAT; goto done; }
      strlcpy(gname, g->name, sizeof gname);
    }
    {
      sd_group *named = isSp(gname) ? nullptr : sd_find((const uint8_t *)gname, strlen(gname));
      if (named && strcmp(named->name, gname)) {
        if (point == 1) goto done;
        strlcpy(gname, named->name, sizeof gname);
      }
    }
    {
      char res[SD_NAME + 2] = "@";
      if (!isSp(gname)) { if (point == 0 || strncmp(gname, "u-", 2)) strlcpy(res + 1, gname, SD_NAME); }
      else if (!strncmp(gname, "u-", 2)) { strlcpy(res + 1, gname, SD_NAME); res[strlen(res) - 3] = 0; }
      if (!reqMay(res, AU_W)) goto done;
    }
    if (start_empty()) goto done;
    if (isSp(gname)) {
      bool keep = point == 0 && data.type == BL_STR && data.v.s.n > 2;
      bool ok = (point == 1 || (data.type == BL_STR && data.v.s.n <= FS_SP_MAX && au_sp_ok(data.v.s.p, data.v.s.n))) &&
          st_put(ST_DNA, gname, keep ? data.v.s.p : nullptr, keep ? data.v.s.n : 0);
      e = ok ? SD_OK : SD_NO_SPACE;
      goto done;
    }
    g = sd_find((const uint8_t *)gname, strlen(gname));
    viewKeyOf(gname, name);
    e = SD_OK;
    if (point == 1) e = st_put(ST_DNA, gname, nullptr, 0) && st_put(ST_DNA, name, nullptr, 0) ? SD_OK : SD_NO_SPACE;
    else if (!g) e = SD_BAD_REF;
    else if ((e = saveGroup(g)) == SD_OK && data.type == BL_STR && data.v.s.n) {
      bool keep = data.v.s.n > 2;
      if (data.v.s.n > FS_VIEW_MAX || !st_put(ST_DNA, name, keep ? data.v.s.p : nullptr, keep ? data.v.s.n : 0)) e = SD_NO_SPACE;
    }
  done:
    api->emit(self, e == SD_OK ? 0 : 1);
    return e;
  }
  valStr(&f->name, name, SD_NAME);
  memset(f, 0, offsetof(fs_t, view));
  char page[SD_NAME + 8] = "/~/web/"; strlcpy(page + 7, name, SD_NAME);
  bool ok = reqMay(page, AU_W) && au_name_ok(name, SD_NAME - 1);
  if (ok && point == 2) ok = data.type == BL_STR && data.v.s.n && st_put(ST_WEB, name, data.v.s.p, data.v.s.n);
  else if (ok) ok = st_put(ST_WEB, name, nullptr, 0);
  api->emit(self, ok ? 0 : 1);
  return SD_OK;
}
static const sd_class FS_CLASS PROGMEM = { SD_MAGIC, SD_ABI, CL_FS, sizeof(fs_t), 3, 0, 0x3u, nullptr, fsSet, fsGet, fsCall, fsLoop, fsDrop };

static int webRights(const char *page) {
  if (!reqActive || !au_active()) return 7;
  char res[SD_NAME + 8] = "/~/web/";
  strlcpy(res + 7, page, SD_NAME);
  return au_perm_of(reqUser, reqRole, res);
}
#ifdef SOTA_PORT_OWN
static int32_t webAva();
#endif
#include "webnode.h"
static uint8_t *aWebDoc(const char *name, uint32_t *n) { *n = 0; return name && *name ? st_get(ST_WEB, name, n) : nullptr; }
static uint32_t aWebSeq() { return st_seq(ST_WEB); }
static int32_t aWebVal(const char *name, uint32_t i, bl_val *v) {
  if (!name || i >= WEB_N) return -1;
  for (int k = 0; k < SD_MAX_GROUPS; k++) {
    sd_group *g = sd_at(k);
    for (uint32_t n = 1; g && n < g->n; n++)
      if (SD_REC(g, n)->kind == SD_NODE && SD_REC(g, n)->cls == &WEB_CLASS && !strcmp(((web_t *)SD_REC(g, n)->self)->name, name)) { *v = ((web_t *)SD_REC(g, n)->self)->out[i]; return 0; }
  }
  return -1;
}

static int failBody(uint8_t why, uint8_t **resp, uint32_t *respLen, const char **ctype) {
  uint8_t *p = (uint8_t *)malloc(8);
  if (!p) return 507;
  const uint8_t f[8] = { BL_MAIN, 0, 0, 0, BL_FAIL, 0, why, 0 };
  memcpy(p, f, sizeof f);
  *resp = p; *respLen = sizeof f; *ctype = "application/octet-stream";
  return 200;
}

static int contour(const sd_class *cls, const char *path, uint8_t *body, uint32_t len, uint8_t **resp, uint32_t *respLen, const char **ctype) {
  char name[SD_NAME];
  strlcpy(name, path + 1, sizeof name);
  for (char *e = name + strlen(name); e > name && e[-1] == '/';) *--e = 0;
  if (!*name && cls == &WEB_CLASS) strcpy(name, "sotaos");
  sd_group *g = nullptr;
  uint32_t N = 0;
  for (int i = 0; i < SD_MAX_GROUPS && !N; i++) {
    if (!(g = sd_at(i))) continue;
    for (uint32_t n = 1; n < g->n; n++)
      if (SD_REC(g, n)->kind == SD_NODE && SD_REC(g, n)->cls == cls && !strcmp(((web_t *)SD_REC(g, n)->self)->name, name)) { N = n; break; }
  }
  if (!N) return failBody(SD_UNKNOWN_ADDRESS, resp, respLen, ctype);
  for (uint32_t pos = 0; pos < len;) {
    bl_rec r;
    int used = bl_read(body + pos, len - pos, &r);
    if (used <= 0) return failBody(SD_BAD_FORMAT, resp, respLen, ctype);
    if (r.op == BL_INVOKE ? r.a != 0 || N > 127 : r.op != BL_MAIN) return failBody(SD_DENIED, resp, respLen, ctype);
    pos += (uint32_t)used;
  }
  Buf b = { (uint8_t *)malloc(256), 0, 256, false, 2048 };
  if (!b.p) return failBody(SD_NO_SPACE, resp, respLen, ctype);
  uint8_t pk[SD_NAME + 16];
  bl_w w;
  bl_w_init(&w, pk, sizeof pk);
  bl_put_u(&w, BL_MAIN); bl_put_null(&w); bl_put_str(&w, (const uint8_t *)g->name, strlen(g->name)); bl_put_u(&w, 0);
  ((web_t *)SD_REC(g, N)->self)->now = 0;
  sd_session s = { nullptr, nullptr, nullptr };
  sd_feed(&s, pk, w.len, toBuf, &b);
  for (uint32_t pos = 0; pos < len;) {
    bl_rec r;
    int used = bl_read(body + pos, len - pos, &r);
    if (r.op == BL_INVOKE) {
      body[pos + 1] = (uint8_t)N;
      sd_feed(&s, body + pos, (uint32_t)used, toBuf, &b);
    }
    pos += (uint32_t)used;
  }
  bl_w_init(&w, pk, sizeof pk);
  bl_put_u(&w, BL_QUERY); bl_put_u(&w, 1); bl_put_u(&w, 1); bl_put_ref(&w, N);
  sd_feed(&s, pk, w.len, toBuf, &b);
  if (b.over) { free(b.p); return failBody(SD_NO_SPACE, resp, respLen, ctype); }
  *resp = b.p; *respLen = b.n; *ctype = "application/octet-stream";
  return 200;
}

extern const sd_class DEV_CLASS;
static bool bootFeed;
#if defined(ESP32)
extern const sd_class SYSINFO_CLASS;
#endif
static const sd_class *builtinClass(uint32_t id) {
#if defined(ESP32)
  if (id == CL_SYSINFO) return &SYSINFO_CLASS;
#endif
  return id == CL_WIFI ? &WIFI_CLASS : id == CL_FS ? &FS_CLASS : id == CL_ROLES ? &AU_ROLES : id == CL_LOGIN ? &LOGIN_CLASS : id == CL_WEB ? &WEB_CLASS : id == CL_USERS ? &USERS_CLASS : id == CL_TELEPORT ? &TP_CLASS : id == CL_ESP8266 ? &SD_GROUP_CLASS : id == CL_HUB ? &SD_HUB_CLASS
       : id == CL_APPS ? &APPS_CLASS : id == CL_RTC ? &RTC_CLASS : id == CL_DEVICES ? &DEV_CLASS : id == CL_LOADER ? &LOADER_CLASS : id == CL_LLM ? &LLM_CLASS : nullptr;
}
static const sd_class *hostClass(uint32_t id) {
  const sd_class *host = builtinClass(id), *part = findClass(id);
  int pick = plug_pick(id, !!host, !!part, bootFeed && start_empty());
  return pick == PLUG_PART ? part : pick == PLUG_HOST ? host : nullptr;
}

static int hAllow(void *ctx, const sd_group *g, const bl_rec *r) {
  pinDeny = false;
  if (r->op == BL_CLASS && r->a >= SD_LINK_ID) return SD_DENIED;
  if (ctx && r->op == BL_CLASS && (ESP.getFreeHeap() < SOTA_HEAP_MIN + 64 || ESP.getMaxFreeBlockSize() < SOTA_BLOCK_MIN)) return SD_NO_SPACE;
  if (!ctx || !au_active()) return SD_OK;
  if (!(au_perm_of(reqActive ? reqUser : "-", (const char *)ctx, "@") & AU_W)) {
    const char *who = reqActive ? reqUser : "-";
    if (r->op == BL_MAIN && r->v1.type == BL_STR && r->v1.v.s.n) return SD_DENIED;
    if (r->op == BL_CLASS && r->a == CL_ESP8266) { if (!au_far_node(who, r)) return SD_DENIED; }
    else if (r->op == BL_CLASS && au_sys_class(r->a)) return SD_DENIED;
    else if (r->op == BL_CLASS && !findClass(r->a)) return SD_UNKNOWN_CLASS;
    if (r->op == BL_CHANGE && r->a && g && r->a < g->n && SD_REC(g, r->a)->kind == SD_NODE && SD_REC(g, r->a)->cls == &SD_GROUP_CLASS && au_far_node_change(r)) return SD_DENIED;
    if (r->op == BL_UNMAKE && !r->a && g && !strncmp(g->name, "u-", 2)) return SD_DENIED;
    if (r->op == BL_CHANGE && !r->a) {
      bl_it it; uint32_t slot; bl_val v;
      bl_items(r, &it);
      while (bl_next_pair(&it, &slot, &v)) if (slot == SD_CONF_PINS || slot == SD_CONF_MEM || slot == SD_CONF_HOME) return SD_DENIED;
    }
  }
  char res[SD_NAME + 2] = "@";
  if (r->op == BL_MAIN) { if (r->v2.type == BL_STR && r->v2.v.s.n < SD_NAME) memcpy(res + 1, r->v2.v.s.p, r->v2.v.s.n); }
  else if (g) strlcpy(res + 1, g->name, SD_NAME);
  int have = au_perm_of(reqActive ? reqUser : "-", (const char *)ctx, res);
  int need = r->op == BL_MAIN ? 7 : r->op == BL_QUERY ? (r->a == SD_SEL_RIGHTS ? 7 : AU_R) : r->op == BL_INVOKE ? AU_X : r->op == BL_FAIL ? 7 : AU_W;
  return (have & need) ? SD_OK : SD_DENIED;
}
static int hRights(void *ctx, const sd_group *g) {
  if (!ctx || !au_active() || !g) return 7;
  char res[SD_NAME + 2] = "@";
  strlcpy(res + 1, g->name, SD_NAME);
  return au_perm_of(reqActive ? reqUser : "-", (const char *)ctx, res);
}

static void feedSaved(const char *name, const uint8_t *data, uint32_t len, void *first) {
  if (name[0] == '.' || isSp(name)) return;
  if ((strcmp(name, "sota") == 0) != (first != nullptr)) return;
  sd_session s = { nullptr, nullptr, nullptr };
  s.holes = start_empty();
  sd_feed(&s, data, len, nullptr, nullptr);
}

static const char STD_TREE[] = "/ user:5\n/login *:5\n/sota.js *:4\n/page *:4\n/index *:4\n/~/dna user:5\n/~/web user:4\n/~/web/login *:4\n@ user:4";
#if __has_include("board_desc.h")
#include "board_desc.h"
#else
#define SOTA_BOARD_DESC_N 0u
static const uint8_t SOTA_BOARD_DESC[1] PROGMEM = { 0 };
#endif
#if defined(ESP32)
const char *dna_board_title() {
  static char t[64];
  for (uint32_t at = 0; !t[0] && at < SOTA_BOARD_DESC_N;) {
    bl_rec r; bl_it it; bl_val v; uint32_t slot;
    int used = bl_read(SOTA_BOARD_DESC + at, SOTA_BOARD_DESC_N - at, &r);
    if (used <= 0) break;
    at += (uint32_t)used;
    if (r.op != BL_CLASS || r.a != CL_BOARD) continue;
    bl_items(&r, &it);
    while (bl_next_pair(&it, &slot, &v)) if (slot == 1) valStr(&v, t, sizeof t);
  }
  return t[0] ? t : "ESP32";
}
#endif
static void netNameNow(char *nm, size_t cap) {
  strlcpy(nm, WiFi.hostname().c_str(), cap);
  for (char *q = nm; *q; q++) *q = (char)tolower(*q);
}
void dna_name(char *out, size_t cap) { netNameNow(out, cap); }
static int chWifi(char *info, size_t cap) {
  if (WiFi.status() == WL_CONNECTED) { snprintf(info, cap, "%s %s", WiFi.SSID().c_str(), WiFi.localIP().toString().c_str()); return 2; }
  if (WiFi.getMode() & WIFI_AP) { snprintf(info, cap, "%s %s", WiFi.softAPSSID().c_str(), WiFi.softAPIP().toString().c_str()); return 1; }
  return 0;
}
#if SOTA_UART
static int chUart(char *info, size_t cap) { return uart_state(info, cap); }
#else
static int chUart(char *, size_t) { return -9; }
#endif
static const struct { const char *name; int (*state)(char *info, size_t cap); } CHANS[] = { { "wifi", chWifi }, { "uart", chUart } };
static void chanRecs(bl_w *w) {
  for (auto &c : CHANS) {
    char info[64];
    info[0] = 0;
    int st = c.state(info, sizeof info);
    bl_put_u(w, BL_CLASS); bl_put_u(w, CL_CHAN); bl_put_u(w, info[0] ? 3u : 2u);
    bl_put_u(w, 0); bl_put_int(w, st);
    bl_put_u(w, 1); bl_put_str(w, (const uint8_t *)c.name, strlen(c.name));
    if (info[0]) { bl_put_u(w, 2); bl_put_str(w, (const uint8_t *)info, strlen(info)); }
  }
}
#define INFO_LIST 720u
static int hInfo(sd_out out, void *octx) {
  const uint32_t n = SOTA_BOARD_DESC_N;
  char nm[18];
  netNameNow(nm, sizeof nm);
  uint8_t *b = (uint8_t *)malloc(n + 64 + INFO_LIST);
  if (!b) return SD_NO_SPACE;
  bl_w w; bl_w_init(&w, b, 64);
  const char *dg = dbg_state();
  bl_put_u(&w, BL_CHANGE); bl_put_u(&w, 0); bl_put_u(&w, 2);
  bl_put_u(&w, 1); bl_put_str(&w, (const uint8_t *)nm, strlen(nm));
  bl_put_u(&w, 2); bl_put_str(&w, (const uint8_t *)dg, strlen(dg));
  memcpy_P(b + w.len, SOTA_BOARD_DESC, n);
  bl_w t; bl_w_init(&t, b + w.len + n, 64 + INFO_LIST - w.len);
  static const char *const CORE[] = { "ws", "webdav" };
  for (const char *c : CORE) {
    bl_put_u(&t, BL_CLASS); bl_put_u(&t, CL_PROTO); bl_put_u(&t, 3);
    bl_put_u(&t, 0); bl_put_int(&t, 0); bl_put_u(&t, 1); bl_put_int(&t, 2); bl_put_u(&t, 2); bl_put_str(&t, (const uint8_t *)c, strlen(c));
  }
  link_recs(&t);
  chanRecs(&t);
  int e = w.overflow || t.overflow ? SD_NO_SPACE : SD_OK;
  if (!e) out(octx, b, w.len + n + t.len);
  free(b);
  return e;
}
static int hView(const sd_group *g, sd_out out, void *octx) {
  char key[SD_NAME + 4];
  uint32_t n = 0;
  uint8_t *d = nullptr;
  if (g->name[0] != '~' && g->name[0] != '.') {
    snprintf(key, sizeof key, "%s.sp", g->name);
    d = st_get(ST_DNA, key, &n);
    if (!d) { viewKeyOf(g->name, key); d = st_get(ST_DNA, key, &n); }
  }
  if (!d) n = 0;
  uint8_t *b = (uint8_t *)malloc(n + 16);
  if (!b) { free(d); return SD_NO_SPACE; }
  bl_w w; bl_w_init(&w, b, n + 16);
  bl_put_u(&w, BL_CHANGE); bl_put_u(&w, 0); bl_put_u(&w, 1); bl_put_u(&w, 0); bl_put_str(&w, d ? d : (const uint8_t *)"", n);
  if (!w.overflow) out(octx, b, w.len);
  free(b); free(d);
  return SD_OK;
}
static char netName[18];
static int hConf(const sd_group *g, uint32_t j, const bl_val *set, bl_val *get, int reader) {
  if (strcmp(g->name, "sota") || j >= SD_CONF_LINK + (uint32_t)LINK_N || (j == 1 && !SOTA_DEBUG)) return SD_BAD_SLOT;
  if (j >= SD_CONF_LINK) {
    if (!get && bootFeed && start_empty()) return SD_OK;
    if (get) { uint32_t n; get->v.s.p = link_addr_get(j - SD_CONF_LINK, reader != 0, &n); get->type = BL_STR; get->v.s.n = n; return SD_OK; }
    return link_addr_put(j - SD_CONF_LINK, set);
  }
  if (get) {
    const char *t = j ? (dbg_on() ? "" : "off") : netName;
    get->type = BL_STR; get->v.s.p = (const uint8_t *)t; get->v.s.n = strlen(t);
    return SD_OK;
  }
  char t[18];
  size_t n = set->type == BL_STR ? set->v.s.n : 0;
  if ((set->type != BL_STR && set->type != BL_NULL) || n >= 17u) return SD_BAD_FORMAT;
  memcpy(t, set->v.s.p, n); t[n] = 0;
  if (j) {
    if (n && strcmp(t, "on") && strcmp(t, "off")) return SD_BAD_FORMAT;
    dbg_set(strcmp(t, "off") != 0);
    return SD_OK;
  }
  if (n && (t[0] == '-' || strspn(t, "abcdefghijklmnopqrstuvwxyz0123456789-") < n)) return SD_BAD_FORMAT;
  if (n > 1 && t[1] == '-' && (t[0] == 'u' || t[0] == 'f')) return SD_BAD_FORMAT;
  strlcpy(netName, t, sizeof netName);
  if (!n) snprintf(t, sizeof t, "ESP-%06X", (unsigned)ESP.getChipId());
  WiFi.hostname(t);
  sd_self(t, "sota");
  link_rename();
  return SD_OK;
}
static const sd_host HOST PROGMEM = { hAlloc, hFree, hostClass, hAllow, &API, hRemote, hInfo, hConf, hView, hVerdict, hRights };
const sd_api *dna_api() { return &API; }

static uint32_t bootId;
uint32_t dna_boot() { return bootId; }

#ifdef SOTA_PORT_UPDATE
static uint32_t sessBase;
static void sessTake(uint32_t key[8]);
static void sessSettle();
static uint32_t sessNow() { return sessBase + millis() / 1000; }
#else
static uint32_t sessNow() { return millis() / 1000; }
#endif

void dna_setup() {
  bootId = ESP.random() | 1u;
#if defined(ESP32)
  base = (uint32_t)(uintptr_t)(sota_fs_map + sota_fs_len - SOTA_DATA_AREA);
#else
  base = (uint32_t)&_FS_end - SOTA_DATA_AREA;
#endif
  scan();
  sd_init(&HOST);
  uint32_t key[8];
  for (auto &w : key) w = ESP.random();
#ifdef SOTA_PORT_UPDATE
  sessTake(key);
#endif
  au_key((const uint8_t *)key);
  au_std_tree(STD_TREE);
  bootFeed = true;
  if (start_empty()) Serial.println("START empty: saved groups are raised without loadable parts");
  st_each(ST_DNA, feedSaved, (void *)1);
  st_each(ST_DNA, feedSaved, nullptr);
  bootFeed = false;
  sd_self(WiFi.hostname().c_str(), "sota");
}

void dna_loop() {
  sd_loop(); farFlush();
#ifdef SOTA_PORT_UPDATE
  sessSettle();
#endif
}

static uint32_t wallNow() { time_t t = time(nullptr); return t >= 1700000000 ? (uint32_t)t : 0; }

bool dna_auth(const char *token, char *user, size_t ucap, char *role, size_t rcap) {
  const char *dot = token ? strchr(token, '.') : nullptr;
  bool keep = dot && dot[1] == '*' && dot[2] == '.';
  uint32_t wall = wallNow();
  if (!token || !*token || !au_token_check(token, keep ? wall : sessNow(), user, ucap, role, rcap)) {
    strlcpy(user, "-", ucap);
    strlcpy(role, "anon", rcap);
    return false;
  }
  uint32_t issued = keep ? strtoul(dot + 3, nullptr, 10) : 0;
  return keep && wall && issued && wall - issued >= 86400u;
}
void dna_keep_cookie(const char *user, char *hdr, size_t cap) {
  char tok[AU_TOKEN_MAX];
  au_token(user, "*", wallNow(), tok, sizeof tok);
  if (!tok[0]) { if (cap) hdr[0] = 0; return; }
  snprintf(hdr, cap, "Set-Cookie: sota_token=%s; Path=/; HttpOnly; SameSite=Lax; Max-Age=%lu\r\n", tok, (unsigned long)AU_KEEP_LIFE);
}

bool dna_allowed(const char *role, const char *url, int need) { return (au_perm(role, url) & need) != 0; }

bool dna_web_node(const char *name) {
  if (!*name) name = "sotaos";
  for (int i = 0; i < SD_MAX_GROUPS; i++) {
    sd_group *g = sd_at(i);
    for (uint32_t n = 1; g && n < g->n; n++)
      if (SD_REC(g, n)->kind == SD_NODE && SD_REC(g, n)->cls == &WEB_CLASS && !strcmp(((web_t *)SD_REC(g, n)->self)->name, name)) return true;
  }
  return false;
}
uint32_t dna_web_gen(const char *path) {
  bool tp = !strncmp(path, "/~/tp/", 6);
  char name[SD_NAME];
  strlcpy(name, path + (tp ? 6 : 1), sizeof name);
  for (char *e = name + strlen(name); e > name && e[-1] == '/';) *--e = 0;
  if (!*name && !tp) strcpy(name, "sotaos");
  uint32_t sum = 0;
  bool any = false;
  for (int i = 0; i < SD_MAX_GROUPS; i++) {
    sd_group *g = sd_at(i);
    for (uint32_t n = 1; g && n < g->n; n++)
      if (SD_REC(g, n)->kind == SD_NODE && SD_REC(g, n)->cls == (tp ? &TP_CLASS : &WEB_CLASS) && !strcmp(((web_t *)SD_REC(g, n)->self)->name, name)) { sum += ((web_t *)SD_REC(g, n)->self)->gen; any = true; }
  }
  return any ? sum + 1 : 0;
}
uint32_t dna_stamp() { return sd_stamp(); }
uint32_t dna_changed(uint32_t since, uint8_t *out, uint32_t cap) {
  bl_w w;
  bl_w_init(&w, out, cap);
  for (int i = 0; i < SD_MAX_GROUPS; i++) {
    sd_group *g = sd_at(i);
    if (!g || (int32_t)(g->stamp - since) <= 0 || w.len + SD_NAME + 8 > cap) continue;
    bl_put_u(&w, BL_MAIN); bl_put_null(&w); bl_put_str(&w, (const uint8_t *)g->name, strlen(g->name)); bl_put_u(&w, g->platform);
  }
  if (!w.len && cap >= 4) { bl_put_u(&w, BL_MAIN); bl_put_null(&w); bl_put_null(&w); bl_put_u(&w, 0); }
  return w.len;
}

static uint32_t lockUntil;

static size_t b64dec(const char *s, char *out, size_t cap) {
  static const char T[] = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
  uint32_t acc = 0; int bits = 0; size_t n = 0;
  for (; *s && *s != '='; s++) {
    const char *p = strchr(T, *s);
    if (!p) return 0;
    acc = acc << 6 | (uint32_t)(p - T); bits += 6;
    if (bits >= 8) { bits -= 8; if (n >= cap) return 0; out[n++] = (char)(acc >> bits); }
  }
  return n;
}

void dna_basic(const char *b64, char *user, size_t ucap, char *role, size_t rcap) {
  strlcpy(user, "-", ucap);
  strlcpy(role, "anon", rcap);
  char buf[100], r[16];
  size_t n = b64dec(b64, buf, sizeof buf - 1);
  buf[n] = 0;
  char *c = n ? strchr(buf, ':') : nullptr;
  if (c && !au_held(lockUntil, millis())) {
    *c = 0;
    if (au_login(buf, c + 1, r, sizeof r)) { strlcpy(user, buf, ucap); strlcpy(role, r, rcap); }
    else lockUntil = millis() + 1000;
  }
  memset(buf, 0, sizeof buf);
}

static bool sotaSave() {
  sd_group *g = au_self() ? sd_group_of(au_self()) : nullptr;
  return g && saveGroup(g) == SD_OK;
}

static int lines(char *t, char **out, int max) {
  int n = 0;
  for (char *p = t; n < max && p;) {
    out[n++] = p;
    char *e = strchr(p, '\n');
    if (e) { *e = 0; if (e > p && e[-1] == '\r') e[-1] = 0; }
    p = e ? e + 1 : nullptr;
  }
  return n;
}

static void rolesEnsure() {
  if (au_active()) return;
  static uint8_t pk[200];
  bl_w w;
  bl_w_init(&w, pk, sizeof pk);
  bl_put_u(&w, BL_MAIN); bl_put_null(&w); bl_put_str(&w, (const uint8_t *)"setup", 5); bl_put_u(&w, 0);
  bl_put_u(&w, BL_CLASS); bl_put_u(&w, CL_ROLES); bl_put_u(&w, 1); bl_put_u(&w, 0); bl_put_str(&w, (const uint8_t *)STD_TREE, sizeof STD_TREE - 1);
  sd_session s = { nullptr, nullptr, nullptr };
  sd_feed(&s, pk, w.len, nullptr, nullptr);
}
static int doLogin(const char *name, const char *pass, char *hdr, size_t hcap, char *role, size_t rcap, bool keep) {
  char tok[AU_TOKEN_MAX];
  strlcpy(role, "admin", rcap);
  if (!au_has_users()) {
    if (!au_name_ok(name, 16) || strlen(pass) < 6) return 400;
    rolesEnsure();
    uint32_t salt[2] = { ESP.random(), ESP.random() };
    if (au_user_set(name, "admin", pass, (const uint8_t *)salt) != SD_OK || !sotaSave()) return 507;
  } else {
    if (au_held(lockUntil, millis())) return 429;
    if (!au_login(name, pass, role, rcap)) {
      if (au_ask_wait(name, pass)) return 202;
      lockUntil = millis() + 1000; return 401;
    }
    if (keep) { dna_keep_cookie(name, hdr, hcap); if (hdr[0]) return 200; }
  }
  au_token(name, role, sessNow(), tok, sizeof tok);
  snprintf(hdr, hcap, "Set-Cookie: sota_token=%s; Path=/; HttpOnly; SameSite=Lax\r\n", tok);
  return 200;
}

typedef struct { bl_val user, pass, again; uint8_t open, ready, keep, self; } login_t;
static struct { uint32_t ip, at; } joins[4];
static int loginSet(void *self, const sd_api *api, uint32_t slot, const bl_val *v) {
  (void)api;
  login_t *l = (login_t *)self;
  if (slot == 3) {
    if (v->type == BL_BOOL || v->type == BL_INT) { l->keep = v->v.u != 0; return SD_OK; }
    return SD_BAD_SLOT;
  }
  if ((slot > 1 && slot != 4) || v->type != BL_STR) return SD_BAD_SLOT;
  (slot == 4 ? l->again : slot ? l->pass : l->user) = *v;
  return SD_OK;
}
static int loginGet(void *self, const sd_api *api, uint32_t slot, bl_val *v) {
  (void)api;
  login_t *l = (login_t *)self;
  if (slot == 0) *v = l->user;
  else if (slot == 1) *v = l->pass;
  else if (slot == 2) { v->type = BL_BOOL; v->v.u = !au_has_users(); }
  else if (slot == 3) { v->type = BL_BOOL; v->v.u = l->keep; }
  else if (slot == 4) *v = l->again;
  else if (slot == 5) { v->type = BL_BOOL; v->v.u = au_self_on(); }
  else return SD_BAD_SLOT;
  return SD_OK;
}
static int loginCall(void *self, const sd_api *api, uint32_t point, bl_it *args) {
  (void)args;
  login_t *l = (login_t *)self;
  if (point == 1) {
    snprintf(reqCookie, sizeof reqCookie, "Set-Cookie: sota_token=; Path=/; Max-Age=0\r\n");
    if (reqActive && au_has_users() && reqUser[0] != '-' && reqUser[0] != '~' && au_logout(reqUser, wallNow()) == SD_OK) sotaSave();
    api->emit(self, 2);
    return SD_OK;
  }
  if (point > 2) return SD_BAD_POINT;
  char name[20] = "", pass[72] = "", role[16];
  if (l->user.type == BL_STR && l->user.v.s.n < sizeof name) memcpy(name, l->user.v.s.p, l->user.v.s.n);
  if (l->pass.type == BL_STR && l->pass.v.s.n < sizeof pass) memcpy(pass, l->pass.v.s.p, l->pass.v.s.n);
  bool same = l->again.type == BL_STR && l->pass.type == BL_STR && l->again.v.s.n == l->pass.v.s.n && !memcmp(l->again.v.s.p, l->pass.v.s.p, l->pass.v.s.n);
  memset(&l->user, 0, 3 * sizeof l->user);
  if (point == 2) {
    uint32_t salt[2] = { ESP.random(), ESP.random() }, now = millis();
    int slot = 0, fresh = 0, known = 0, j;
    for (int i = 0; i < 4 && !known; i++) if (joins[i].ip == dnaPeer) { slot = i; known = 1; fresh = now - joins[i].at < 10000; }
    for (int i = 1; i < 4 && !known; i++) if (joins[i].at < joins[slot].at) slot = i;
    if (au_self_on() && (!same || fresh)) {
      au_ask_wait("-", pass);
      j = !same ? AU_JOIN_BAD : AU_JOIN_FULL;
    } else j = au_ask(name, pass, (const uint8_t *)salt, (uint32_t)wallNow());
    memset(pass, 0, sizeof pass);
    if (j == AU_JOIN_OK || j == AU_JOIN_TAKEN) { joins[slot].ip = dnaPeer; joins[slot].at = now; }
    if (j == AU_JOIN_OK && !sotaSave()) { au_ask_reject(name); j = AU_JOIN_FULL; }
    api->emit(self, j == AU_JOIN_OK ? 5 : j == AU_JOIN_BAD ? 3 : j == AU_JOIN_TAKEN ? 6 : j == AU_JOIN_FULL ? 7 : 1);
    return SD_OK;
  }
  bool keep = l->keep;
  l->keep = 0;
  int c = doLogin(name, pass, reqCookie, sizeof reqCookie, role, sizeof role, keep);
  memset(pass, 0, sizeof pass);
  api->emit(self, c == 200 ? 0 : c == 202 ? 8 : c == 400 ? 3 : c == 429 ? 4 : 1);
  return SD_OK;
}
static void loginLoop(void *self, const sd_api *api) {
  login_t *l = (login_t *)self;
  uint8_t o = !au_has_users(), on = au_self_on();
  if (l->ready && on != l->self) api->changed(self, 5);
  l->self = on;
  if (l->ready && o == l->open) return;
  l->open = o; l->ready = 1;
  api->changed(self, 2);
}
const sd_class LOGIN_CLASS PROGMEM = { SD_MAGIC, SD_ABI, CL_LOGIN, sizeof(login_t), 6, 0, 0x12u, nullptr, loginSet, loginGet, loginCall, loginLoop, nullptr };

typedef struct { bl_val name, pass; char ssid[33], ip[16]; uint32_t seen; int32_t rssi; uint8_t ap, trial, scanning, ready; int8_t kst; uint32_t t; } wifi_t;
static char *wifiList;
static uint32_t wifiGen, wifiAt;
static int wifiSet(void *self, const sd_api *api, uint32_t slot, const bl_val *v) {
  (void)api;
  if (slot > 1 || v->type != BL_STR) return SD_BAD_SLOT;
  (slot ? ((wifi_t *)self)->pass : ((wifi_t *)self)->name) = *v;
  return SD_OK;
}
static int8_t wifiKind(const wifi_t *w) { return WiFi.status() == WL_CONNECTED ? 2 : w->ap ? 1 : w->ssid[0] ? 0 : -1; }
static void kindsOut(const wifi_t *w, bl_val *v) {
  char info[56];
  int8_t st = wifiKind(w);
#if defined(ESP32)
  uint8_t why = sota_wifi_trial() == 3 ? (uint8_t)sota_wifi_why() : 0;
#else
  const uint8_t why = 0;
#endif
  info[0] = 0;
  if (st == 2) snprintf(info, sizeof info, "%s %s", w->ssid, w->ip);
  else if (st == 1) snprintf(info, sizeof info, "%s %s", WiFi.softAPSSID().c_str(), WiFi.softAPIP().toString().c_str());
  v->type = BL_STR; v->v.s.p = (const uint8_t *)""; v->v.s.n = 0;
  free(lsBuf);
  if (!(lsBuf = (uint8_t *)malloc(96))) return;
  bl_w o;
  bl_w_init(&o, lsBuf, 96);
  bl_put_u(&o, BL_CLASS); bl_put_u(&o, CL_CHAN); bl_put_u(&o, 2u + (info[0] ? 1u : 0u) + (st == 2 ? 1u : 0u) + (why ? 1u : 0u));
  bl_put_u(&o, 0); bl_put_int(&o, st);
  bl_put_u(&o, 1); bl_put_str(&o, (const uint8_t *)"wifi", 4);
  if (info[0]) { bl_put_u(&o, 2); bl_put_str(&o, (const uint8_t *)info, strlen(info)); }
  if (st == 2) { bl_put_u(&o, 3); bl_put_int(&o, w->rssi); }
  if (why) { bl_put_u(&o, 4); bl_put_int(&o, why); }
  if (!o.overflow) { v->v.s.p = lsBuf; v->v.s.n = (uint32_t)o.len; }
}
static int wifiGet(void *self, const sd_api *api, uint32_t slot, bl_val *v) {
  (void)api;
  wifi_t *w = (wifi_t *)self;
  const char *t = slot == 2 ? w->ssid : slot == 3 ? w->ip : slot == 7 ? (wifiList ? wifiList : "") : nullptr;
  if (slot == 0) *v = w->name;
  else if (slot == 1) *v = w->pass;
  else if (slot == 7) lsOut(v, LV_NETS, t, strlen(t));
  else if (slot == 8) kindsOut(w, v);
  else if (t) { v->type = BL_STR; v->v.s.p = (const uint8_t *)t; v->v.s.n = strlen(t); }
  else if (slot == 4) { v->type = BL_INT; v->v.i = w->rssi; }
  else if (slot == 5) { v->type = BL_BOOL; v->v.u = w->ap; }
  else if (slot == 6) { v->type = BL_INT; v->v.i = w->trial; }
  else return SD_BAD_SLOT;
  return SD_OK;
}
static bool netMay() { return !reqActive || au_net_may(reqRole); }
static int wifiCall(void *self, const sd_api *api, uint32_t point, bl_it *args) {
  (void)api; (void)args;
  wifi_t *w = (wifi_t *)self;
  if (point == 1) {
    if (WiFi.scanComplete() != WIFI_SCAN_RUNNING) WiFi.scanNetworks(true);
    w->scanning = 1;
    return SD_OK;
  }
  if (point == 2) {
    if (!netMay()) return SD_DENIED;
    sota_ap();
    return SD_OK;
  }
  if (point != 0) return SD_BAD_POINT;
  char name[33], pass[65];
  valStr(&w->name, name, sizeof name);
  valStr(&w->pass, pass, sizeof pass);
  memset(&w->name, 0, sizeof w->name);
  memset(&w->pass, 0, sizeof w->pass);
  if (!netMay()) return SD_DENIED;
  if (!*name) return SD_BAD_SLOT;
  sota_wifi_set(name, pass);
  memset(pass, 0, sizeof pass);
  return SD_OK;
}
static void wifiLoop(void *self, const sd_api *api) {
  wifi_t *w = (wifi_t *)self;
  int8_t st = w->scanning ? WiFi.scanComplete() : WIFI_SCAN_RUNNING;
  if (st >= 0) {
    size_t need = 1;
    for (int i = 0; i < st && i < 12; i++) need += WiFi.SSID(i).length() + 10;
    free(wifiList);
    if ((wifiList = (char *)malloc(need))) {
      size_t n = 0;
      wifiList[0] = 0;
      for (int i = 0; i < st && i < 12 && n < need; i++)
        n += snprintf(wifiList + n, need - n, "%d %d %s\n", (int)WiFi.RSSI(i), WiFi.encryptionType(i) == ENC_TYPE_NONE, WiFi.SSID(i).c_str());
    }
    WiFi.scanDelete();
    wifiGen++; wifiAt = api->ms();
  } else if (w->scanning && st == WIFI_SCAN_FAILED && w->seen == wifiGen) w->scanning = 0;
  if (wifiList && api->ms() - wifiAt > 60000) { free(wifiList); wifiList = nullptr; wifiGen++; }
  if (w->seen != wifiGen) {
    w->seen = wifiGen;
    api->changed(self, 7);
    if (w->scanning) { w->scanning = 0; api->emit(self, 1); }
  }
  if (w->ready && api->ms() - w->t < 1000) return;
  w->t = api->ms();
  char ssid[33], ip[16];
  strlcpy(ssid, WiFi.SSID().c_str(), sizeof ssid);
  strlcpy(ip, WiFi.localIP().toString().c_str(), sizeof ip);
  int32_t rssi = WiFi.status() == WL_CONNECTED ? (int32_t)WiFi.RSSI() : 0;
  rssi -= rssi % 5;
  uint8_t ap = (WiFi.getMode() & WIFI_AP) != 0, trial = (uint8_t)sota_wifi_trial();
  bool any = !w->ready, net = !w->ready;
  if (!w->ready || strcmp(ssid, w->ssid)) { strcpy(w->ssid, ssid); api->changed(self, 2); any = net = true; }
  if (!w->ready || strcmp(ip, w->ip)) { strcpy(w->ip, ip); api->changed(self, 3); any = net = true; }
  if (!w->ready || rssi != w->rssi) { w->rssi = rssi; api->changed(self, 4); any = net = true; }
  if (!w->ready || ap != w->ap) { w->ap = ap; api->changed(self, 5); any = net = true; }
  int8_t kst = wifiKind(w);
  if (net || kst != w->kst || trial != w->trial) { w->kst = kst; api->changed(self, 8); any = true; }
  if (!w->ready || trial != w->trial) { w->trial = trial; api->changed(self, 6); any = true; }
  w->ready = 1;
  if (any) api->emit(self, 0);
}
static void wifiDrop(void *self, const sd_api *api) { (void)self; (void)api; }
const sd_class WIFI_CLASS PROGMEM = { SD_MAGIC, SD_ABI, CL_WIFI, sizeof(wifi_t), 9, 0, 0x2u, nullptr, wifiSet, wifiGet, wifiCall, wifiLoop, wifiDrop };

typedef struct { char tz[48], server[40], time[6], date[11], both[17]; uint8_t synced, armed; uint32_t t; } rtc_t;
static char rtcSrv[40];
static void rtcArm(rtc_t *r) { strlcpy(rtcSrv, r->server[0] ? r->server : "pool.ntp.org", sizeof rtcSrv); configTime(r->tz[0] ? r->tz : "EET-2EEST,M3.5.0/3,M10.5.0/4", rtcSrv); r->armed = 1; }
static int rtcSet(void *self, const sd_api *api, uint32_t slot, const bl_val *v) {
  (void)api;
  rtc_t *r = (rtc_t *)self;
  if (slot > 1 || v->type != BL_STR || v->v.s.n >= (slot ? sizeof r->server : sizeof r->tz)) return SD_BAD_SLOT;
  char *to = slot ? r->server : r->tz;
  memcpy(to, v->v.s.p, v->v.s.n); to[v->v.s.n] = 0;
  r->armed = 0;
  return SD_OK;
}
static int rtcGet(void *self, const sd_api *api, uint32_t slot, bl_val *v) {
  (void)api;
  rtc_t *r = (rtc_t *)self;
  const char *t = slot == 0 ? r->tz : slot == 1 ? r->server : slot == 2 ? r->time : slot == 3 ? r->date : nullptr;
  if (t) { v->type = BL_STR; v->v.s.p = (const uint8_t *)t; v->v.s.n = strlen(t); }
  else if (slot == 4) { v->type = BL_BOOL; v->v.u = r->synced; }
  else return SD_BAD_SLOT;
  return SD_OK;
}
static void rtcLoop(void *self, const sd_api *api) {
  rtc_t *r = (rtc_t *)self;
  if (!r->armed) rtcArm(r);
  if (api->ms() - r->t < 1000) return;
  r->t = api->ms();
  time_t now = time(nullptr);
  if (now < 1700000000) return;
  struct tm lt;
  localtime_r(&now, &lt);
  char hm[6];
  snprintf(hm, sizeof hm, "%02d:%02d", lt.tm_hour, lt.tm_min);
  if (r->synced && !strcmp(hm, r->time)) return;
  memcpy(r->time, hm, sizeof hm);
  snprintf(r->date, sizeof r->date, "%04d-%02d-%02d", lt.tm_year + 1900, lt.tm_mon + 1, lt.tm_mday);
  snprintf(r->both, sizeof r->both, "%s %s", r->time, r->date);
  if (!r->synced) { r->synced = 1; api->changed(self, 4); }
  api->changed(self, 2);
  api->changed(self, 3);
  bl_val d;
  d.type = BL_STR; d.v.s.p = (const uint8_t *)r->both; d.v.s.n = strlen(r->both);
  api->emit_v(self, 0, &d);
}
const sd_class RTC_CLASS PROGMEM = { SD_MAGIC, SD_ABI, CL_RTC, sizeof(rtc_t), 5, 2, 0, nullptr, rtcSet, rtcGet, nullptr, rtcLoop, nullptr };

#ifdef SOTA_PORT_OWN
#include SOTA_PORT_OWN
#endif
struct UvNames { char *buf; uint32_t n, cap; };
static void uvAdd(UvNames *s, const char *name) {
  size_t l = strlen(name);
  if (!l || *name == '.' || *name == '~' || strchr(name, '.') || s->n + l + 1 > s->cap) return;
  for (uint32_t i = 0; i < s->n; i += (uint32_t)strlen(s->buf + i) + 1) if (!strcmp(s->buf + i, name)) return;
  memcpy(s->buf + s->n, name, l + 1); s->n += (uint32_t)l + 1;
}
static int uvCmp(const void *a, const void *b) { return strcmp(*(const char *const *)a, *(const char *const *)b); }
static void uvEntries(bl_w *w, UvNames *s, const char *pre) {
  const char *at[48]; uint32_t k = 0;
  for (uint32_t i = 0; i < s->n && k < 48; i += (uint32_t)strlen(s->buf + i) + 1) at[k++] = s->buf + i;
  qsort(at, k, sizeof at[0], uvCmp);
  for (uint32_t i = 0; i < k; i++) {
    char e[SD_NAME + 8]; int l = snprintf(e, sizeof e, "%s%s", pre, at[i]);
    bl_put_u(w, BL_CLASS); bl_put_u(w, CL_ENTRY); bl_put_u(w, 1); bl_put_u(w, 0); bl_put_str(w, (const uint8_t *)e, (uint32_t)l);
  }
}
static uint8_t *usersView(uint32_t *len) {
  UvNames pg = { (char *)malloc(600), 0, 600 }, gr = { (char *)malloc(600), 0, 600 };
  uint8_t *out = nullptr;
  if (pg.buf && gr.buf) {
    st_each(ST_WEB, [](const char *n, const uint8_t *, uint32_t, void *c) { uvAdd((UvNames *)c, n); }, &pg, 1);
    for (int i = 0; i < SD_MAX_GROUPS; i++) {
      sd_group *g = sd_at(i);
      for (uint32_t n = 1; g && n < g->n; n++)
        if (SD_REC(g, n)->kind == SD_NODE && SD_REC(g, n)->cls == &WEB_CLASS) uvAdd(&pg, ((web_t *)SD_REC(g, n)->self)->name);
    }
    st_each(ST_DNA, [](const char *n, const uint8_t *, uint32_t, void *c) { uvAdd((UvNames *)c, n); }, &gr, 1);
    for (uint32_t cap = 1024; !out && cap <= 4096; cap *= 2) {
      uint8_t *b = (uint8_t *)malloc(cap);
      if (!b) break;
      bl_w w; bl_w_init(&w, b, cap);
      static const char *const SVC[] = { "/", "/~/dna", "/~/fw", "/~/user", "/~/web" };
      for (const char *e : SVC) { bl_put_u(&w, BL_CLASS); bl_put_u(&w, CL_ENTRY); bl_put_u(&w, 1); bl_put_u(&w, 0); bl_put_str(&w, (const uint8_t *)e, (uint32_t)strlen(e)); }
      uvEntries(&w, &pg, "/~/web/");
      bl_put_u(&w, BL_CLASS); bl_put_u(&w, CL_ENTRY); bl_put_u(&w, 1); bl_put_u(&w, 0); bl_put_str(&w, (const uint8_t *)"@", 1);
      uvEntries(&w, &gr, "@");
      au_rights_put(&w);
      if (w.overflow) { free(b); continue; }
      *len = (uint32_t)w.len;
      out = (uint8_t *)realloc(b, w.len ? w.len : 1);
      if (!out) out = b;
    }
  }
  free(pg.buf); free(gr.buf);
  return out;
}
typedef struct { bl_val name, role, pass, tree, right; char *list; uint8_t *view; uint32_t t; uint16_t sum, asum; uint8_t ready, onSet, onVal;
#ifdef SOTA_PORT_OWN
  bl_val me;
#endif
} users_t;
static int usersSet(void *self, const sd_api *api, uint32_t slot, const bl_val *v) {
  (void)api;
  users_t *u = (users_t *)self;
  if (slot == 7) {
    if (v->type != BL_BOOL && v->type != BL_INT) return SD_BAD_SLOT;
    u->onSet = 1; u->onVal = v->v.u != 0;
    return SD_OK;
  }
#ifdef SOTA_PORT_OWN
  if (slot == 9) { if (v->type != BL_STR && v->type != BL_BYTES) return SD_BAD_SLOT; u->me = *v; return SD_OK; }
#endif
  if ((slot > 3 && slot != 6) || !(v->type == BL_STR || ((slot == 6 || slot == 3) && v->type == BL_BYTES))) return SD_BAD_SLOT;
  (slot == 0 ? u->name : slot == 1 ? u->role : slot == 2 ? u->pass : slot == 3 ? u->tree : u->right) = *v;
  return SD_OK;
}
static int usersGet(void *self, const sd_api *api, uint32_t slot, bl_val *v) {
  (void)api;
  users_t *u = (users_t *)self;
#ifdef SOTA_PORT_OWN
  if (slot == 9) { *v = u->me; return SD_OK; }
#endif
  if (slot < 4 || slot == 6) { *v = slot == 0 ? u->name : slot == 1 ? u->role : slot == 2 ? u->pass : slot == 3 ? u->tree : u->right; return SD_OK; }
  if (slot == 7) { v->type = BL_BOOL; v->v.u = u->onSet ? u->onVal : au_self_on(); return SD_OK; }
  if (slot > 8) return SD_BAD_SLOT;
  if (slot == 5) {
    uint32_t n = 0;
    free(u->view); u->view = au_tree() ? usersView(&n) : nullptr;
    v->type = BL_STR; v->v.s.p = u->view ? u->view : (const uint8_t *)""; v->v.s.n = u->view ? n : 0;
    return SD_OK;
  }
  uint32_t n = 0;
  free(u->list); u->list = nullptr;
  for (uint32_t cap = 128; !u->list && cap <= 2048; cap *= 2) {
    uint8_t *b = (uint8_t *)malloc(cap);
    if (!b) break;
    bl_w w; bl_w_init(&w, b, cap);
    if (slot == 8) au_asks_put(&w, 0); else au_accounts_put(&w, 0);
    if (w.overflow) { free(b); continue; }
    n = (uint32_t)w.len;
    u->list = (char *)realloc(b, n ? n : 1);
    if (!u->list) u->list = (char *)b;
  }
  v->type = BL_STR; v->v.s.p = u->list ? (const uint8_t *)u->list : (const uint8_t *)""; v->v.s.n = u->list ? n : 0;
  return SD_OK;
}
static int usersCall(void *self, const sd_api *api, uint32_t point, bl_it *args) {
  (void)args;
  users_t *u = (users_t *)self;
#ifdef SOTA_PORT_OWN
  if (point == 7) {
    bl_val me = u->me;
    u->me.type = BL_NULL;
    api->emit(self, usersOwn(&me));
    return SD_OK;
  }
#endif
  if (point > 6) return SD_BAD_POINT;
  char name[20], role[16], pass[72];
  valStr(&u->name, name, sizeof name);
  valStr(&u->role, role, sizeof role);
  valStr(&u->pass, pass, sizeof pass);
  bl_val tree = u->tree, right = u->right;
  uint8_t onSet = u->onSet, onVal = u->onVal;
  u->onSet = 0;
  memset(&u->name, 0, 5 * sizeof(bl_val));
  bool ok = au_active() && reqMay("/~/user", AU_W), bad = false;
  if (ok && point == 0) {
    uint32_t salt[2] = { ESP.random(), ESP.random() };
    int e = au_user_set(name, role, pass, (const uint8_t *)salt);
    ok = e == SD_OK; bad = e == SD_BAD_SLOT;
    if (ok) { au_role_grant(role, "user"); api->changed(self, 5); }
  } else if (ok && point == 1) {
    bad = !strcmp(name, reqUser);
    int e = bad ? SD_BAD_SLOT : au_user_del(name);
    ok = e == SD_OK || (e == SD_BAD_REF && name[0]);
    bad = !ok;
#ifdef SOTA_PORT_OWN
    if (ok) avaDel(name);
#endif
  }
  else if (ok && point == 4) {
    int e = au_ask_accept(name, role);
    ok = e == SD_OK; bad = !ok;
  }
  else if (ok && point == 5) { ok = au_ask_reject(name) == SD_OK; bad = !ok; }
  else if (ok && point == 6) { ok = onSet && au_self_set(onVal) == SD_OK; bad = !ok; }
  else if (ok && point == 3) {
    int e = right.type == BL_STR || right.type == BL_BYTES ? au_grant_rec(right.v.s.p, right.v.s.n) : SD_BAD_FORMAT;
    ok = e == SD_OK; bad = e == SD_BAD_FORMAT;
  }
  else if (ok) {
    int e = (tree.type == BL_STR || tree.type == BL_BYTES) && tree.v.s.n > 0 ? au_tree_set((const char *)tree.v.s.p, tree.v.s.n) : SD_BAD_SLOT;
    ok = e == SD_OK; bad = e == SD_BAD_FORMAT;
  }
  memset(pass, 0, sizeof pass);
  if (ok) ok = sotaSave();
  if (point == 4) { api->changed(self, 4); api->changed(self, 8); }
  else if (point == 5) api->changed(self, 8);
  else if (point == 6) api->changed(self, 7);
  else api->changed(self, point >= 2 ? 5 : 4);
  api->emit(self, ok ? 0 : bad ? 2 : 1);
  return SD_OK;
}
static void usersLoop(void *self, const sd_api *api) {
  users_t *u = (users_t *)self;
  if (u->ready && api->ms() - u->t < 2000) return;
  u->t = api->ms();
  char list[AU_USERS_MAX];
  au_user_list(list, sizeof list);
  uint16_t sum = 0;
  for (const char *p = list; *p; p++) sum = (uint16_t)(sum * 31 + (uint8_t)*p);
  for (const char *p = au_tree() ? au_tree() : ""; *p; p++) sum = (uint16_t)(sum * 31 + (uint8_t)*p);
  uint16_t asum = (uint16_t)(au_ask_count() * 131 + au_self_on());
  if (u->ready && asum != u->asum) { api->changed(self, 7); api->changed(self, 8); }
  u->asum = asum;
  if (u->ready && sum == u->sum) return;
  u->sum = sum; u->ready = 1;
  api->changed(self, 4);
  api->changed(self, 5);
}
static void usersDrop(void *self, const sd_api *api) { (void)api; users_t *u = (users_t *)self; free(u->list); u->list = nullptr; free(u->view); u->view = nullptr; }
#ifdef SOTA_PORT_OWN
const sd_class USERS_CLASS PROGMEM = { SD_MAGIC, SD_ABI, CL_USERS, sizeof(users_t), 10, 0, 0x204u, nullptr, usersSet, usersGet, usersCall, usersLoop, usersDrop };
#else
const sd_class USERS_CLASS PROGMEM = { SD_MAGIC, SD_ABI, CL_USERS, sizeof(users_t), 9, 0, 0x4u, nullptr, usersSet, usersGet, usersCall, usersLoop, usersDrop };
#endif

#ifndef SOTA_VERSION
#define SOTA_VERSION "dev"
#endif
#if defined(ESP32)
typedef struct { char *list; uint32_t t; uint16_t sum; uint8_t ready; uint32_t web, docs, stamp; } apps_t;
#else
typedef struct { char *list; uint32_t t; uint16_t sum; uint8_t ready; } apps_t;
#endif
static int appsGet(void *self, const sd_api *api, uint32_t slot, bl_val *v) {
  (void)api;
  apps_t *a = (apps_t *)self;
  if (slot > 1) return SD_BAD_SLOT;
  const char *t = slot ? SOTA_VERSION : a->list ? a->list : "";
  if (!slot) { lsOut(v, LV_APPS, t, strlen(t)); return SD_OK; }
  v->type = BL_STR; v->v.s.p = (const uint8_t *)t; v->v.s.n = strlen(t);
  return SD_OK;
}
static void appsLoop(void *self, const sd_api *api) {
  apps_t *a = (apps_t *)self;
#if defined(ESP32)
  uint32_t web = st_seq(ST_WEB), docs = dc_gen(), stamp = sd_stamp();
  if (a->ready && web == a->web && docs == a->docs && stamp == a->stamp) return;
#else
  if (a->ready && api->ms() - a->t < 1500) return;
  a->t = api->ms();
#endif
  char *now = (char *)malloc(640);
  if (!now) return;
#if defined(ESP32)
  a->web = web; a->docs = docs; a->stamp = stamp;
#endif
  size_t n = sota_apps(now, 639);
  now[n] = 0;
  uint16_t sum = 0;
  for (size_t i = 0; i < n; i++) sum = (uint16_t)(sum * 31 + (uint8_t)now[i]);
  if (a->ready && sum == a->sum) { free(now); return; }
  char *keep = (char *)realloc(now, n + 1);
  free(a->list);
  a->list = keep ? keep : now;
  a->sum = sum; a->ready = 1;
  api->changed(self, 0);
}
static void appsDrop(void *self, const sd_api *api) { (void)api; free(((apps_t *)self)->list); ((apps_t *)self)->list = nullptr; }
const sd_class APPS_CLASS PROGMEM = { SD_MAGIC, SD_ABI, CL_APPS, sizeof(apps_t), 2, 0, 0, nullptr, nullptr, appsGet, nullptr, appsLoop, appsDrop };

#define DEV_STORE ".~dev"
#define DEV_MAX 1100
#define DEV_PORT 8267
#define HOSTCH "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789.-:"
static size_t boxScheme(const char *h) {
  size_t n = strspn(h, "abcdefghijklmnopqrstuvwxyz");
  return n > 1 && n < 8 && h[n] == ':' && h[n + 1] ? n : 0;
}
#define BOXCH HOSTCH "/_"
static char *devText;
static WiFiUDP devUdp;
static bool devUdpUp;
static uint32_t devAt;
static char *devAll() {
  devAt = millis();
  if (!devText && (devText = (char *)calloc(1, DEV_MAX))) {
    uint32_t l = 0, n = 0;
    uint8_t *d = st_get(ST_DNA, DEV_STORE, &l);
    if (d && ls_unpack(LS_DEV, d, l, devText, DEV_MAX - 1, &n)) memset(devText, 0, DEV_MAX);
    if (d) memset(d, 0, l);
    free(d);
  }
  return devText;
}
static char *devNext(char *p) { char *e = strchr(p, '\n'); return e ? e + 1 : p + strlen(p); }
static char *devLine(char kind, const char *name) {
  size_t n = strlen(name);
  for (char *p = devAll(); p && *p; p = devNext(p))
    if (p[0] == kind && p[1] == ' ' && !strncmp(p + 2, name, n) && p[2 + n] == ' ') return p;
  return nullptr;
}
static void devCut(char kind, const char *name) {
  char *p = devLine(kind, name);
  if (p) { char *e = devNext(p); memmove(p, e, strlen(e) + 1); }
}
static bool devAdd(const char *line) {
  char *t = devAll();
  size_t n = t ? strlen(t) : DEV_MAX, m = strlen(line);
  if (n + m + 1 >= DEV_MAX) return false;
  memcpy(t + n, line, m + 1);
  return true;
}
bool dna_key(const char *key, char *user, size_t ucap, char *role, size_t rcap) {
  if (strlen(key) != 32) return false;
  for (char *p = devAll(); p && *p; p = devNext(p)) {
    char u[18] = "~", r[14], k[34];
    if (p[0] != 'k' || sscanf(p, "k %16s %*s %13s %33s", u + 1, r, k) != 3 || strlen(k) != 32) continue;
    uint8_t diff = 0;
    for (int i = 0; i < 32; i++) diff |= (uint8_t)(k[i] ^ key[i]);
    if (!diff) { strlcpy(user, u, ucap); strlcpy(role, r, rcap); return true; }
  }
  return false;
}
bool dna_key_of(const char *who, char *key, size_t kcap) {
  if (!who || who[0] != '~') return false;
  for (char *p = devAll(); p && *p; p = devNext(p)) {
    char u[17], k[34];
    if (p[0] != 'k' || sscanf(p, "k %16s %*s %*s %33s", u, k) != 2 || strlen(k) != 32) continue;
    bool me = !strcmp(u, who + 1);
    if (me) strlcpy(key, k, kcap);
    memset(k, 0, sizeof k);
    if (me) return true;
  }
  return false;
}
bool dna_key_mac(const uint8_t *const *parts, const size_t *lens, int np, const uint8_t *sig, char *user, size_t ucap, char *role, size_t rcap, char *key, size_t kcap) {
  for (char *p = devAll(); p && *p; p = devNext(p)) {
    char u[18] = "~", r[14], k[34];
    if (p[0] != 'k' || sscanf(p, "k %16s %*s %13s %33s", u + 1, r, k) != 3 || strlen(k) != 32) continue;
    uint8_t mac[32], diff = 0;
    hmac_sha256_v((const uint8_t *)k, 32, parts, lens, np, mac);
    for (int i = 0; i < 16; i++) diff |= (uint8_t)(mac[i] ^ sig[i]);
    bool me = !diff;
    if (me) { strlcpy(user, u, ucap); strlcpy(role, r, rcap); strlcpy(key, k, kcap); }
    memset(k, 0, sizeof k); memset(mac, 0, sizeof mac);
    if (me) return true;
  }
  return false;
}
struct devs_t { bl_val name, url, key, kname; char issued[34]; char *out, *found; uint32_t t; uint8_t scanning; };
static int devSet(void *self, const sd_api *api, uint32_t slot, const bl_val *v) {
  (void)api;
  devs_t *d = (devs_t *)self;
  if (slot > 3 || v->type != BL_STR) return SD_BAD_SLOT;
  (&d->name)[slot] = *v;
  return SD_OK;
}
static int devGet(void *self, const sd_api *api, uint32_t slot, bl_val *v) {
  (void)api;
  devs_t *d = (devs_t *)self;
  if (slot < 4) { *v = (&d->name)[slot]; return SD_OK; }
  if (slot > 7) return SD_BAD_SLOT;
  const char *t = slot == 6 ? (d->found ? d->found : "") : d->issued;
  if (slot < 6) {
    size_t need = 1, n = 0;
    char a[18], b[44];
    for (char *p = devAll(); p && *p; p = devNext(p))
      if (p[0] == (slot == 4 ? 'd' : 'k') && sscanf(p + 2, "%17s %43s", a, b) == 2) need += strlen(a) + strlen(b) + 2;
    free(d->out);
    d->out = (char *)malloc(need);
    for (char *p = devAll(); d->out && p && *p; p = devNext(p)) {
      if (p[0] != (slot == 4 ? 'd' : 'k') || sscanf(p + 2, "%17s %43s", a, b) != 2) continue;
      n += snprintf(d->out + n, need - n, "%s %s\n", a, b);
      if (n >= need) { n = need - 1; break; }
    }
    if (d->out) d->out[n] = 0;
    t = d->out ? d->out : "";
  }
  if (slot == 7) { v->type = BL_STR; v->v.s.p = (const uint8_t *)t; v->v.s.n = strlen(t); return SD_OK; }
  lsOut(v, slot == 4 ? LV_PEERS : slot == 5 ? LV_KEYS : LV_SEEN, t, strlen(t));
  if (slot < 6) { free(d->out); d->out = nullptr; }
  return SD_OK;
}
static int devCall(void *self, const sd_api *api, uint32_t point, bl_it *args) {
  (void)args;
  devs_t *d = (devs_t *)self;
  if (point > 5) return SD_BAD_POINT;
  char name[18], url[52], key[68];
  const size_t LN = 150, AC = 130, PK = 330;
  char *line = (char *)malloc(LN + AC + PK);
  if (!line) { api->emit(self, 1); return SD_OK; }
  char *acct = line + LN;
  uint8_t *pk = (uint8_t *)line + LN + AC;
  memset(line, 0, LN + AC + PK);
  valStr(&d->name, name, sizeof name);
  valStr(&d->url, url, sizeof url);
  valStr(&d->key, key, sizeof key);
  if (point == 2 || point == 3) valStr(&d->kname, name, sizeof name);
  if (point == 5) valStr(&d->kname, acct, AC);
  memset(&d->name, 0, 4 * sizeof(bl_val));
  d->issued[0] = 0;
  bool ok = reqMay("/~/user", AU_W) && devAll();
  if (ok && point == 4) {
    if (!d->found) d->found = (char *)malloc(400);
    ok = d->found && devUdpUp;
    if (ok) {
      d->found[0] = 0; d->t = api->ms(); d->scanning = 1;
      devUdp.beginPacket(IPAddress(255, 255, 255, 255), DEV_PORT); devUdp.write((const uint8_t *)"SOTA?", 5); devUdp.endPacket();
      free(line);
      return SD_OK;
    }
  } else if (ok) {
    ok = au_name_ok(name, 16) || (point == 5 && reqUser[0] == '~');
    if (ok && point == 0) {
      const char *h = !strncmp(url, "http://", 7) ? url + 7 : url;
      size_t sn = boxScheme(h);
      bool box = sn > 0;
      size_t hn = box ? strlen(h) : strcspn(h, "/"), kn = strlen(key);
      bool basic = strchr(key, ':') != nullptr;
      bool keyOk = kn >= 8 && kn < 66 && !strpbrk(key, basic ? "\r\n" : " \r\n");
      ok = hn > (box ? sn + 1 : 0u) && hn < 44 && strspn(h, box ? BOXCH : HOSTCH) >= hn && (box ? keyOk && !basic && !strchr(key, ' ') : !kn || keyOk);
      if (ok && !box) {
        char me[18], hp[44], mine[34] = "-";
        netNameNow(me, sizeof me);
        snprintf(hp, sizeof hp, "%.*s", (int)hn, h);
        if (au_active() && reqUser[0] != '-' && reqUser[0] != '~') {
          for (int i = 0; i < 4; i++) snprintf(mine + 8 * i, 9, "%08x", (unsigned)ESP.random());
          devCut('k', name);
          snprintf(line, LN, "k %s %s %s %s\n", name, reqUser, reqRole, mine);
          ok = devAdd(line);
        }
        acct[0] = 0;
        bool mineAcct = !kn && au_active() && reqUser[0] != '-' && reqUser[0] != '~' && au_user_line(reqUser, acct, AC) == 1;
        if (!mineAcct) acct[0] = 0;
        else { char *sp = acct; for (int f = 0; f < 4 && sp; f++) sp = strchr(sp + 1, ' '); if (sp) *sp = 0; }
        if (ok && !kn) ok = mineAcct;
        bl_w w;
        bl_w_init(&w, pk, PK);
        bl_put_u(&w, BL_MAIN); bl_put_null(&w); bl_put_str(&w, (const uint8_t *)"", 0); bl_put_u(&w, 0);
        bl_put_u(&w, BL_INVOKE); bl_put_u(&w, 0); bl_put_u(&w, 5); bl_put_u(&w, 4);
        bl_put_u(&w, 1); bl_put_str(&w, (const uint8_t *)me, strlen(me));
        const String ip = WiFi.localIP().toString();
        bl_put_u(&w, 2); bl_put_str(&w, (const uint8_t *)ip.c_str(), ip.length());
        bl_put_u(&w, 3); bl_put_str(&w, (const uint8_t *)mine, strlen(mine));
        bl_put_u(&w, 4); bl_put_str(&w, (const uint8_t *)acct, strlen(acct));
        uint8_t *resp = nullptr;
        uint32_t rl = 0;
        int code = ok ? httpPost(hp, "/devices/", kn ? key : nullptr, pk, w.len, nullptr, 0, &resp, &rl, 320) : 0;
        ok = ok && code == 200;
        memset(pk, 0, PK);
        bool heard = false;
        for (uint32_t pos = 0; ok && pos < rl;) {
          bl_rec r;
          int used = bl_read(resp + pos, rl - pos, &r);
          if (used <= 0) break;
          pos += (uint32_t)used;
          bl_it it;
          uint32_t slot;
          bl_val v;
          if (r.op != BL_CHANGE) continue;
          bl_items(&r, &it);
          while (bl_next_pair(&it, &slot, &v)) {
            if (slot == 12 && v.type == BL_STR && v.v.s.n == 32 && (!kn || basic)) { memcpy(key, v.v.s.p, 32); key[32] = 0; kn = 32; basic = false; }
            if (slot == 27 && v.type == BL_INT && (v.v.i & 1)) heard = true;
          }
        }
        free(resp);
        ok = ok && heard && kn > 0 && !basic;
        memset(mine, 0, sizeof mine);
      }
      if (ok) { devCut('d', name); snprintf(line, LN, "d %s %.*s %s\n", name, (int)hn, h, key); ok = devAdd(line); }
      else { free(devText); devText = nullptr; ok = false; }
    } else if (ok && point == 2) {
      ok = au_active() && reqUser[0] != '-' && reqUser[0] != '~';
      if (ok) {
        for (int i = 0; i < 4; i++) snprintf(d->issued + 8 * i, 9, "%08x", (unsigned)ESP.random());
        devCut('k', name);
        snprintf(line, LN, "k %s %s %s %s\n", name, reqUser, reqRole, d->issued);
        ok = devAdd(line);
        if (!ok) d->issued[0] = 0;
      }
    } else if (ok && point == 5) {
      bool open = !au_has_users(), byKey = reqUser[0] == '~', byOwner = !open && !byKey && reqUser[0] != '-' && !strcmp(reqRole, "admin");
      char u[18], r[14];
      if (byOwner) { strlcpy(u, reqUser, sizeof u); strlcpy(r, reqRole, sizeof r); }
      const char *nm = byKey ? reqUser + 1 : name;
      size_t hn = strlen(url), kn = strlen(key);
      ok = (open ? sscanf(acct, "%17s %13s", u, r) == 2 : byKey || byOwner) && hn > 0 && hn < 44 && strspn(url, HOSTCH) >= hn && kn > 0 && kn < 66 && !strpbrk(key, " \r\n");
      if (ok && open) { rolesEnsure(); ok = au_user_raw(acct) == SD_OK; }
      if (ok) { devCut('d', nm); snprintf(line, LN, "d %s %s %s\n", nm, url, key); ok = devAdd(line); }
      if (ok && (open || byOwner)) {
        for (int i = 0; i < 4; i++) snprintf(d->issued + 8 * i, 9, "%08x", (unsigned)ESP.random());
        devCut('k', nm);
        snprintf(line, LN, "k %s %s %s %s\n", nm, u, r, d->issued);
        ok = devAdd(line) && sotaSave();
        if (!ok) d->issued[0] = 0;
      }
    } else if (ok) devCut(point == 1 ? 'd' : 'k', name);
    if (ok) ok = lsPut(DEV_STORE, LS_DEV, devText, strlen(devText));
  }
  memset(key, 0, sizeof key); memset(line, 0, LN + AC + PK); free(line);
  api->changed(self, 4); api->changed(self, 5); api->changed(self, 7);
  api->emit(self, ok ? 0 : 1);
  return SD_OK;
}
static void devLoop(void *self, const sd_api *api) {
  devs_t *d = (devs_t *)self;
  if (!devUdpUp) devUdpUp = devUdp.begin(DEV_PORT) == 1;
  char b[64];
  int n = devUdpUp && devUdp.parsePacket() > 0 ? devUdp.read(b, sizeof b - 1) : 0;
  if (n > 0) {
    b[n] = 0;
    if (!strncmp(b, "SOTA?", 5)) {
      char list[AU_USERS_MAX];
      au_user_list(list, sizeof list);
      list[strcspn(list, " \n")] = 0;
      devUdp.beginPacket(devUdp.remoteIP(), devUdp.remotePort());
      devUdp.printf("SOTA! %s %s", WiFi.hostname().c_str(), *list ? list : "-");
      devUdp.endPacket();
    } else if (!strncmp(b, "SOTA! ", 6) && d->scanning && d->found) {
      char host[18], owner[18] = "-";
      size_t at = strlen(d->found);
      if (sscanf(b + 6, "%17s %17s", host, owner) >= 1 && at < 340) {
        for (char *q = host; *q; q++) *q = (char)tolower(*q);
        char row[64];
        snprintf(row, sizeof row, "%s %s ", host, devUdp.remoteIP().toString().c_str());
        if (!strstr(d->found, row)) snprintf(d->found + at, 400 - at, "%s%s\n", row, owner);
      }
    }
  }
  if (d->out) { free(d->out); d->out = nullptr; }
  if (devText && millis() - devAt > 3000) { memset(devText, 0, DEV_MAX); free(devText); devText = nullptr; }
  if (d->found && !d->scanning && api->ms() - d->t > 5000) { free(d->found); d->found = nullptr; }
  if (d->scanning && api->ms() - d->t > 900) { d->scanning = 0; api->changed(self, 6); api->emit(self, 2); }
}
static void devDrop(void *self, const sd_api *api) { (void)api; devs_t *d = (devs_t *)self; free(d->out); free(d->found); d->out = d->found = nullptr; }
const sd_class DEV_CLASS PROGMEM = { SD_MAGIC, SD_ABI, CL_DEVICES, sizeof(devs_t), 8, 0, 0x4u, nullptr, devSet, devGet, devCall, devLoop, devDrop };

#define LOADER_MAX 8192u
#ifndef LOADER_FW_MAX
#define LOADER_FW_MAX 700416u
#endif
#define LOADER_DOC_MAX 262144u
typedef struct { char url[SOTA_PULL ? 160 : 100]; uint8_t state, pack, go; uint16_t error; uint32_t usedAt, usedSum, packAt, told, mktSum;
#if defined(ESP32)
  uint32_t usedStamp;
  uint32_t partsSeen;
#endif
} loader_t;
#ifdef SOTA_PORT_UPDATE
#define SOTA_UPDATE 1
static int updGet(uint32_t slot, bl_val *v);
#else
#define SOTA_UPDATE 0
#endif
static int numAdd(char *t, size_t cap, size_t n, unsigned x) { return snprintf(t + n, cap - n, n ? ",%u" : "%u", x); }
static uint32_t usedText(char *out, size_t cap) {
  size_t n = 0;
  out[0] = 0;
  for (int i = 0; i < nclasses && n + 12 < cap; i++) if (instances(classes[i]) || link_uses(classes[i])) n += numAdd(out, cap, n, classes[i]->id);
  return (uint32_t)n;
}
static char *pr;
#define LOADER_SUMS ".plugs"
static uint32_t crcOf(const uint8_t *p, uint32_t n) {
  uint32_t c = 0xFFFFFFFF;
  while (n--) { c ^= *p++; for (int i = 0; i < 8; i++) c = (c >> 1) ^ (0xEDB88320 & -(c & 1)); }
  return ~c;
}
static int sumsRead(uint32_t *ids, uint32_t *crcs, int cap) {
  uint32_t n = 0;
  char *d = lsGet(LOADER_SUMS, LS_PLUGS, &n);
  int k = 0;
  char line[24];
  for (uint32_t i = 0, s = 0; d && i <= n && k < cap; i++) {
    if (i < n && d[i] != '\n') continue;
    uint32_t l = i - s < sizeof line - 1 ? i - s : sizeof line - 1;
    memcpy(line, d + s, l); line[l] = 0; s = i + 1;
    char *e;
    unsigned long id = strtoul(line, &e, 10);
    if (e == line || *e != ' ') continue;
    ids[k] = (uint32_t)id; crcs[k] = (uint32_t)strtoul(e + 1, nullptr, 16); k++;
  }
  free(d);
  return k;
}
static bool sumsWrite(uint32_t id, uint32_t crc, bool keep) {
  uint32_t ids[32], crcs[32];
  int k = sumsRead(ids, crcs, 31), m = 0;
  for (int i = 0; i < k; i++) if (ids[i] != id) { ids[m] = ids[i]; crcs[m] = crcs[i]; m++; }
  if (keep) { ids[m] = id; crcs[m] = crc; m++; }
  char tx[32 * 16];
  size_t o = 0;
  for (int i = 0; i < m && o + 21 < sizeof tx; i++) o += snprintf(tx + o, sizeof tx - o, "%u %08x\n", (unsigned)ids[i], (unsigned)crcs[i]);
  return lsPut(LOADER_SUMS, LS_PLUGS, tx, (uint32_t)o);
}

static int plugInstall(uint8_t *f, uint32_t n, uint32_t id, uint32_t crc) {
  const sd_class *old = findClass(id);
#if SOTA_PARTS32
  int was = partOf(old);
  if (!old || was < 0) { int code = plugPlace32(f, n, false); link_libs(true); return code; }
  {
    uint32_t ids[32], crcs[32];
    int k = sumsRead(ids, crcs, 32), j = 0;
    while (j < k && ids[j] != id) j++;
    if (j < k && crcs[j] == crc) return 409;
    if (!instances(old)) {
      char t[12];
      snprintf(t, sizeof t, "%u", (unsigned)id);
      link_libs(false);
      int code = plugDelete32(t) == 204 ? plugPlace32(f, n, false) : 409;
      link_libs(true);
      return code;
    }
    uint32_t oldOff = parts[was].off;
    int code = plugPlace32(f, n, true);
    if (code != 201) return code;
    const sd_class *neu = nullptr;
    uint32_t neuOff = 0, zero = 0;
    for (int i = 0; i < nparts; i++) if (parts[i].cls->id == id && parts[i].cls != old) { neu = parts[i].cls; neuOff = parts[i].off; }
    if (!neu) return 500;
    bool moved = sd_reclass(old, neu) == SD_OK;
    ESP.flashWrite(flashOff(moved ? oldOff : neuOff), &zero, 4);
    scan();
    return moved ? 201 : 507;
  }
#endif
  if (!old) { int code = plugPlace(f, n); link_libs(true); return code; }
  uint32_t ids[32], crcs[32];
  int k = sumsRead(ids, crcs, 32), j = 0;
  while (j < k && ids[j] != id) j++;
  if (j < k && crcs[j] == crc) return 409;
  if (!instances(old)) {
    char t[12];
    snprintf(t, sizeof t, "%u", (unsigned)id);
    link_libs(false);
    int code = plugDelete(t) == 204 ? plugPlace(f, n) : 409;
    link_libs(true);
    return code;
  }
  int code = plugPlace(f, n, true);
  if (code != 201) return code;
  const sd_class *neu = nullptr;
  for (int i = 0; i < nclasses; i++) if (classes[i]->id == id && classes[i] != old) neu = classes[i];
  uint32_t zero = 0;
  if (!neu) return 500;
  bool moved = sd_reclass(old, neu) == SD_OK;
  ESP.flashWrite(flashOff((uint32_t)(moved ? old : neu) - base - 8), &zero, 4);
  scan();
  return moved ? 201 : 507;
}

#define LOADER_REPOS ".repos"
#define LOADER_REPOS_MAX 1024
static int b64(const uint8_t *s, uint32_t n, uint8_t *out) {
  uint32_t acc = 0; int bits = 0, o = 0;
  for (uint32_t i = 0; i < n; i++) {
    uint8_t c = s[i]; int d;
    if (c >= 'A' && c <= 'Z') d = c - 'A'; else if (c >= 'a' && c <= 'z') d = c - 'a' + 26; else if (c >= '0' && c <= '9') d = c - '0' + 52;
    else if (c == '+') d = 62; else if (c == '/') d = 63; else if (c == '=' || c == '\n' || c == '\r') continue; else return -1;
    acc = (acc << 6) | (uint32_t)d; bits += 6;
    if (bits >= 8) { bits -= 8; out[o++] = (uint8_t)(acc >> bits); }
  }
  return o;
}
static uint32_t plugClass(const uint8_t *f, uint32_t n) {
  uint32_t h[3] = { 0, 0, 0 }, id = 0;
#if SOTA_PARTS32
  pl_part32 p;
  if (pl_part32_parse(f, n, 12, &p) == PL_PART_OK) id = p.id;
  return id;
#endif
  if (n >= 12) memcpy(h, f, 12);
  if (h[2] < 512 && 12 + 4 * h[2] + 12 <= n) memcpy(&id, f + 12 + 4 * h[2] + 8, 4);
  return id;
}
static bool listHas(const char *s, uint32_t id) {
  while (*s) {
    char *e;
    unsigned long x = strtoul(s, &e, 10);
    if (e != s && x == id && (*e == ',' || !*e)) return true;
    s = strchr(s, ',');
    if (!s) break;
    s++;
  }
  return false;
}
struct PageUse { char *out; size_t cap, n; int seen; bool unknown; };
static void pageUse(const char *, const uint8_t *d, uint32_t len, void *ctx) {
  PageUse *u = (PageUse *)ctx;
  u->seen++;
  for (uint32_t o = 0; o < len;) {
    bl_rec r;
    int k = bl_read(d + o, len - o, &r);
    if (k <= 0) { u->unknown = true; return; }
    o += (uint32_t)k;
    if (r.op != BL_CLASS || listHas(u->out, r.a)) continue;
    int w = numAdd(u->out, u->cap, u->n, r.a);
    if (w < 0 || u->n + (size_t)w + 3 >= u->cap) { u->out[u->n] = 0; u->unknown = true; return; }
    u->n += (size_t)w;
  }
}
static void pageCount(const char *, const uint8_t *, uint32_t, void *ctx) { (*(int *)ctx)++; }
static uint32_t pagesUsed(char *out, size_t cap) {
#if defined(ESP32)
  static char keep[192];
  static uint32_t keepSeq, keepN;
  static bool keepOk;
  uint32_t seq = st_seq(ST_WEB);
  if (keepOk && keepSeq == seq && keepN + 3 < cap) { memcpy(out, keep, keepN + 1); return keepN; }
#endif
  PageUse u = { out, cap, 0, 0, false };
  out[0] = 0;
  int pages = 0;
  st_each(ST_WEB, pageCount, &pages, 1);
  st_each(ST_WEB, pageUse, &u);
#if defined(ESP32)
  keepOk = !u.unknown && u.seen >= pages && u.n < sizeof keep;
  if (keepOk) { memcpy(keep, out, u.n); keep[u.n] = 0; keepN = (uint32_t)u.n; keepSeq = seq; }
#endif
  if ((u.unknown || u.seen < pages) && u.n + 2 < cap) u.n += (size_t)snprintf(out + u.n, cap - u.n, u.n ? ",?" : "?");
  return (uint32_t)u.n;
}
static uint32_t websText(char *out, size_t cap) {
  uint32_t it = 0;
  dc_doc d;
  char path[64];
  size_t n = 0;
  out[0] = 0;
  while (dc_each(&it, &d, path, sizeof path)) {
    if (strncmp(path, "/index/", 7)) continue;
    const char *c = path + 7, *sl = strchr(c, '/');
    if (!sl || sl == c || strcmp(sl, "/conf.sa")) continue;
    int w = snprintf(out + n, cap - n, n ? ",%.*s" : "%.*s", (int)(sl - c), c);
    if (w < 0 || n + (size_t)w >= cap) { out[n] = 0; break; }
    n += (size_t)w;
  }
  return (uint32_t)n;
}
#if SOTA_INFO
#if defined(ESP32)
uint32_t port_stack_min();
#endif
static int loaderInfo(uint32_t slot, bl_val *v) {
  static char text[240], hex[9];
  static const char *const KEY[] = { "version", "board", "sketch", "area", "sign", "up", "heap", "blk", "reset", "exc", "epc", "addr", "err", "start", "why", "fails" };
  if (slot >= 8 && slot <= 23) {
    fw_info(text, sizeof text);
    const char *key = KEY[slot - 8], *at = text;
    size_t kl = strlen(key), n = 0;
    while (at && (strncmp(at, key, kl) || at[kl] != '=')) { at = strchr(at, ' '); if (at) at++; }
    if (at) { at += kl + 1; n = strcspn(at, " \n"); }
    bool str = slot == 8 || slot == 9 || slot == 18 || slot == 19 || slot == 21 || slot == 22;
    if (slot == 12) { v->type = BL_BOOL; v->v.u = at && n == 2 && !memcmp(at, "on", 2); }
    else if (str) { v->type = BL_STR; v->v.s.p = (const uint8_t *)(at ? at : ""); v->v.s.n = (uint32_t)n; }
    else { v->type = BL_INT; v->v.i = at ? (int32_t)strtoul(at, nullptr, 10) : 0; }
    return SD_OK;
  }
  if (slot == 24 || slot == 25) {
    snprintf(hex, sizeof hex, "%08x", (unsigned)(base + (slot == 25 ? nextOff + 8 : 0)));
    v->type = BL_STR; v->v.s.p = (const uint8_t *)hex; v->v.s.n = 8;
    return SD_OK;
  }
  uint32_t ticks, ms, tick, gap;
  sota_pace(&ticks, &ms, &tick, &gap);
  v->type = BL_INT;
  if (slot == 26) v->v.i = (int32_t)SD_ABI;
  else if (slot == 29) v->v.i = (int32_t)(ticks & 0x7FFFFFFFu);
  else if (slot == 30) v->v.i = (int32_t)(ms & 0x7FFFFFFFu);
  else if (slot == 31) v->v.i = (int32_t)tick;
  else if (slot == 32) v->v.i = (int32_t)gap;
#if defined(ESP32)
  else if (slot == 33) v->v.i = (int32_t)port_stack_min();
#else
  else if (slot == 33) v->v.i = (int32_t)ESP.getFreeContStack();
#endif
  else return SD_BAD_SLOT;
  return SD_OK;
}
#endif
static int loaderGet(void *self, const sd_api *api, uint32_t slot, bl_val *v) {
  (void)api;
  loader_t *l = (loader_t *)self;
  static char list[64];
  static char sums[16 * 14], used[192], webs[160];
  if (slot == 6) {
    uint32_t n = usedText(used, sizeof used);
    lsOut(v, LV_NUMS, used, n, pagesUsed(used + n + 1, sizeof used - n - 1));
    return SD_OK;
  }
  if (slot == 28) { lsOut(v, LV_WEBS, webs, websText(webs, sizeof webs)); return SD_OK; }
  if (slot == 27) {
    uint32_t size, used_, live, count;
    dc_stat(&size, &used_, &live, &count);
    v->type = BL_INT; v->v.i = (int32_t)(size > live ? size - live : 0);
    return SD_OK;
  }
  if (slot == 5) {
    uint32_t ids[32], crcs[32];
    int k = sumsRead(ids, crcs, 32);
    size_t n = 0;
    sums[0] = 0;
    for (int i = 0; i < nclasses && n + 21 < sizeof sums; i++) {
#if SOTA_PARTS32
      if (partOf(classes[i]) < 0) continue;
      bool more = n > 0;
#elif SOTA_MONO
      if (!inArea(classes[i])) continue;
      bool more = n > 0;
#else
      bool more = i > 0;
#endif
      int j = 0;
      while (j < k && ids[j] != classes[i]->id) j++;
      n += j < k ? snprintf(sums + n, sizeof sums - n, more ? ",%u:%08x" : "%u:%08x", (unsigned)classes[i]->id, (unsigned)crcs[j])
                 : snprintf(sums + n, sizeof sums - n, more ? ",%u:-" : "%u:-", (unsigned)classes[i]->id);
    }
    lsOut(v, LV_SUMS, sums, (uint32_t)n);
    return SD_OK;
  }
  if (slot == 4) {
    uint32_t n = 0;
    char *t = lsGet(LOADER_REPOS, LS_REPOS, &n);
    lsOut(v, LV_REPOS, t ? t : "", n);
    free(t);
    return SD_OK;
  }
  if (slot == 0) {
    size_t n = 0;
    list[0] = 0;
    for (int i = 0; i < nclasses && n + 12 < sizeof list; i++) n += numAdd(list, sizeof list, n, classes[i]->id);
    lsOut(v, LV_NUMS, list, (uint32_t)n);
  } else if (slot == 1) { v->type = BL_INT; v->v.i = (int32_t)(AREA - nextOff > 8 ? AREA - nextOff - 8 : 0); }
  else if (slot == 2) { v->type = BL_INT; v->v.i = l->state; }
  else if (slot == 3) { v->type = BL_INT; v->v.i = l->error; }
#if SOTA_PULL
  else if (slot == 7) { v->type = BL_INT; v->v.i = (int32_t)pl_got(); }
#endif
#if SOTA_UPDATE
  else if (slot >= 34 && slot <= 38) return updGet(slot, v);
#endif
#if SOTA_INFO
  else if (slot >= 8) return loaderInfo(slot, v);
#endif
  else return SD_BAD_SLOT;
  return SD_OK;
}
static int loaderSet(void *self, const sd_api *api, uint32_t slot, const bl_val *v) { (void)self; (void)api; (void)slot; (void)v; return SD_BAD_SLOT; }
static void loaderDone(void *self, const sd_api *api, int code, uint32_t id) {
  loader_t *l = (loader_t *)self;
  bl_val v;
  l->state = 0; l->error = code == 201 || code == 204 ? 0 : (uint16_t)code;
#if SOTA_PARTS32
  l->partsSeen = partsRev;
#endif
  for (uint32_t s = 0; s < 4; s++) api->changed(self, s);
  api->changed(self, 5);
  v.type = BL_INT; v.v.i = l->error ? code : (int32_t)id;
  api->emit_v(self, l->error ? 1 : 0, &v);
}
#if SOTA_PULL
static WiFiClient *upNet;
static int upConnect(const char *host, uint16_t port) {
  upNet = new WiFiClient();
  upNet->setTimeout(3000);
  if (upNet->connect(host, port)) return 1;
  delete upNet; upNet = nullptr;
  return 0;
}
static int upSend(const void *p, uint32_t n) { return upNet && upNet->write((const uint8_t *)p, n) == n; }
static int upRecv(void *p, uint32_t cap) {
  if (!upNet) return -1;
  int av = upNet->available();
  if (av > 0) return upNet->read((uint8_t *)p, (size_t)av < cap ? (size_t)av : cap);
  return upNet->connected() ? 0 : -1;
}
static void upClose() { if (upNet) { upNet->stop(); delete upNet; upNet = nullptr; } }
static uint32_t upNow() { return millis(); }
static const pl_net UP_NET = { upConnect, upSend, upRecv, upClose, upNow };
static struct { char path[DC_PATH + 1]; uint8_t kind, gz; uint32_t want, crc, full; } up;
static int upFwBegin(void *, uint32_t len) { return fw_begin(len, up.full); }
static int upFwWrite(void *, const uint8_t *p, uint32_t n) { return fw_write(p, n) ? 1 : 0; }
static int upFwEnd(void *) { return fw_end(); }
static void upFwAbort(void *) { fw_abort(); }
static const pl_sink UP_FW = { upFwBegin, upFwWrite, upFwEnd, upFwAbort };
static int upDocBegin(void *, uint32_t len) {
  if (dc_busy()) return 503;
  int r = dc_begin(up.path, len, up.kind, up.gz);
  if (r == DC_RECLAIM) { sota_doc_room(); return 503; }
  up.crc = 0xFFFFFFFF;
  return r == DC_OK ? 0 : r == DC_BUSY ? 409 : r == DC_WAIT ? 503 : r == DC_BAD ? 400 : 507;
}
static int upDocWrite(void *, const uint8_t *p, uint32_t n) {
  for (uint32_t i = 0; i < n; i++) { up.crc ^= p[i]; for (int k = 0; k < 8; k++) up.crc = (up.crc >> 1) ^ (0xEDB88320 & -(up.crc & 1)); }
  return dc_write(p, n);
}
static int upDocEnd(void *) {
  if (~up.crc != up.want) { dc_abort(); return 400; }
  return dc_end() ? 201 : 500;
}
static void upDocAbort(void *) { dc_abort(); }
static const pl_sink UP_DOC = { upDocBegin, upDocWrite, upDocEnd, upDocAbort };
static int upAsk(loader_t *l, uint32_t point, const bl_val *v) {
  char arg[sizeof up.path + sizeof l->url + 32], *f[5];
  int nf = 0;
  if (v->type != BL_STR || v->v.s.n < 12 || v->v.s.n >= sizeof arg) return 400;
  memcpy(arg, v->v.s.p, v->v.s.n); arg[v->v.s.n] = 0;
  for (char *s = arg; nf < 5;) { f[nf++] = s; char *e = strchr(s, '\n'); if (!e) break; *e = 0; s = e + 1; }
  const char *url = f[nf - 1];
  if (point == 6) {
    url = f[0];
    if (!reqActive || !reqMay("/~/fw", AU_W)) return 403;
    if (nf != 2 || !(up.full = strtoul(f[1], nullptr, 10))) return 400;
  } else {
    if (nf != 5 || f[0][0] != '/' || !strncmp(f[0], "/~/", 3) || strlen(f[0]) > DC_PATH) return 400;
    if (!reqActive || !reqMay(f[0], AU_W)) return 403;
    strlcpy(up.path, f[0], sizeof up.path);
    up.kind = (uint8_t)atoi(f[1]); up.gz = atoi(f[2]) != 0; up.want = strtoul(f[3], nullptr, 16);
  }
#if PL_TLS
  if (strlen(url) >= sizeof l->url || (strncmp(url, "http://", 7) && strncmp(url, "https://", 8))) return 400;
#else
  if (strlen(url) >= sizeof l->url || strncmp(url, "http://", 7)) return 400;
#endif
  strlcpy(l->url, url, sizeof l->url);
  return 0;
}
static void loaderBusy(void *self, const sd_api *api) {
  bl_val v;
  v.type = BL_INT; v.v.i = 409;
  api->emit_v(self, 1, &v);
}
#endif
#if SOTA_UPDATE
#include SOTA_PORT_UPDATE
#endif
static int loaderCall(void *self, const sd_api *api, uint32_t point, bl_it *args) {
  loader_t *l = (loader_t *)self;
  bl_val v;
  if (point > (SOTA_UPDATE ? 9u : SOTA_INFO ? 7u : SOTA_PULL ? 6u : 4u) || (point > (SOTA_PULL ? 6u : 4u) && point < 7)) return SD_BAD_POINT;
  if (!reqMay("/~/plug", AU_W)) { loaderDone(self, api, 403, 0); return SD_OK; }
#if SOTA_PULL
  if (l->state > 1) { loaderBusy(self, api); return SD_OK; }
#endif
#if SOTA_UPDATE
  if (updElse(self)) { loaderBusy(self, api); return SD_OK; }
#endif
#if SOTA_INFO
  if (point == 7) {
    if (!reqActive || !reqMay("/~/start", AU_W)) { loaderDone(self, api, 403, 0); return SD_OK; }
    if (!api->arg(args, &v) || v.type != BL_STR) { loaderDone(self, api, 400, 0); return SD_OK; }
    int code = start_request((const char *)v.v.s.p, v.v.s.n);
    loaderDone(self, api, code == 200 ? 204 : code == 404 ? 405 : code, 0);
    return SD_OK;
  }
#endif
#if SOTA_UPDATE
  if (point > 7) return updCall(l, self, api, point, args);
#endif
#if SOTA_PULL
  if (point > 4) {
    if (l->state) { loaderBusy(self, api); return SD_OK; }
    if (!api->arg(args, &v)) v.type = BL_NULL;
    int code = upAsk(l, point, &v);
    if (code) { loaderDone(self, api, code, 0); return SD_OK; }
    l->state = point == 6 ? 3 : 2; l->go = 1; l->told = 0; l->error = 0;
    api->changed(self, 2);
    return SD_OK;
  }
#endif
  if (point == 2) {
    if (!api->arg(args, &v)) v.type = BL_NULL;
    uint32_t tn = 0;
    char *tx = v.type == BL_NULL ? nullptr : (char *)malloc(LOADER_REPOS_MAX);
    bool bad = v.type != BL_NULL && (!tx || ls_in(LV_REPOS, &v, tx, LOADER_REPOS_MAX, &tn) != SD_OK);
    for (uint32_t i = 0, s = 0; !bad && tn && i <= tn; i++) {
      if (i < tn && tx[i] != '\n') continue;
      uint32_t len = i - s; const char *ln = tx + s;
      bad = len && ((len < 8 || (memcmp(ln, "http://", 7) && memcmp(ln, "https://", 8))) || memchr(ln, ' ', len) || memchr(ln, '\t', len));
      s = i + 1;
    }
    bool saved = !bad && lsPut(LOADER_REPOS, LS_REPOS, tx, tn);
    free(tx);
    if (!saved) { loaderDone(self, api, bad ? 400 : 507, 0); return SD_OK; }
    api->changed(self, 4);
    loaderDone(self, api, 204, 0);
    return SD_OK;
  }
  if (point == 3) {
    if (l->state) { loaderDone(self, api, 409, 0); return SD_OK; }
#if SOTA_PARTS32
    {
      bl_it peek = *args;
      bl_val a;
      uint32_t lc = api->arg(&peek, &a) && a.type == BL_STR ? pl_lay_cls((const char *)a.v.s.p, a.v.s.n) : 0;
      if (lc) {
        uint32_t n = 0;
        uint8_t *f = pl_lay_take(&laid, lc, &n);
        if (!f) { loaderDone(self, api, 404, 0); return SD_OK; }
        uint32_t crc = crcOf(f, n);
        int code = plugInstall(f, n, lc, crc);
        if (code == 507 && plugPack() == 204) code = findClass(lc) ? plugInstall(f, n, lc, crc) : plugPlace(f, n);
        if (code == 201 || code == 204) sumsWrite(lc, crc, true);
        free(f);
        loaderDone(self, api, code, lc);
        return SD_OK;
      }
    }
#endif
    if (!api->arg(args, &v) || v.type != BL_STR || v.v.s.n < 16 || v.v.s.n > 6144) { loaderDone(self, api, v.type == BL_STR && v.v.s.n > 6144 ? 413 : 400, 0); return SD_OK; }
    uint8_t *f = (uint8_t *)malloc(v.v.s.n * 3 / 4 + 4);
    if (!f) { loaderDone(self, api, 503, 0); return SD_OK; }
    int n = b64(v.v.s.p, v.v.s.n, f);
    uint32_t id = n > 0 ? plugClass(f, (uint32_t)n) : 0, crc = n > 0 ? crcOf(f, (uint32_t)n) : 0;
    int code = n > 0 ? plugInstall(f, (uint32_t)n, id, crc) : 400;
    if (code == 507 && plugPack() == 204) {
      n = b64(v.v.s.p, v.v.s.n, f);
      code = findClass(id) ? plugInstall(f, (uint32_t)n, id, crc) : plugPlace(f, (uint32_t)n);
    }
    if (code == 201 || code == 204) sumsWrite(id, crc, true);
    free(f);
    loaderDone(self, api, code, id);
    return SD_OK;
  }
  if (point == 1) {
    char id[12];
    if (!api->arg(args, &v) || v.type != BL_INT) { loaderDone(self, api, 400, 0); return SD_OK; }
    snprintf(id, sizeof id, "%u", (unsigned)v.v.i);
    int code = start_empty() ? 409 : plugDelete(id);
    if (code == 204) { sumsWrite((uint32_t)v.v.i, 0, false); l->pack = plugPack() != 204; l->packAt = millis(); }
    loaderDone(self, api, code, (uint32_t)v.v.i);
    if (l->pack) { l->error = 503; api->changed(self, 3); }
    return SD_OK;
  }
  if (point == 4) {
    if (!api->arg(args, &v) || v.type != BL_STR || v.v.s.n < 16 || v.v.s.n > 6144) { loaderDone(self, api, 400, 0); return SD_OK; }
    uint8_t *f = (uint8_t *)malloc(v.v.s.n * 3 / 4 + 4);
    if (!f) { loaderDone(self, api, 503, 0); return SD_OK; }
    int n = b64(v.v.s.p, v.v.s.n, f);
    uint32_t id = n > 0 ? plugClass(f, (uint32_t)n) : 0, crc = n > 0 ? crcOf(f, (uint32_t)n) : 0;
    int code = n > 0 ? plugRelink(f, (uint32_t)n) : 400;
    if (code == 204) sumsWrite(id, crc, true);
    free(f);
    loaderDone(self, api, code, id);
    return SD_OK;
  }
  if (l->state) { loaderDone(self, api, 409, 0); return SD_OK; }
  if (!api->arg(args, &v) || v.type != BL_STR || v.v.s.n < 8 || v.v.s.n >= sizeof l->url || memcmp(v.v.s.p, "http://", 7)) { loaderDone(self, api, 400, 0); return SD_OK; }
  memcpy(l->url, v.v.s.p, v.v.s.n); l->url[v.v.s.n] = 0;
  l->state = 1; l->error = 0;
  api->changed(self, 2);
  return SD_OK;
}
static int httpGet(const char *url, uint8_t **resp, uint32_t *respLen, uint32_t cap);
static void loaderLoop(void *self, const sd_api *api) {
  loader_t *l = (loader_t *)self;
#if SOTA_PARTS32
  pl_lay_tick(&laid, millis());
#endif
#if SOTA_UPDATE
  if (updLoop(l, self, api)) return;
#endif
  if (l->pack && millis() - l->packAt > 1000) {
    l->packAt = millis();
    if (plugPack() == 204) { l->pack = 0; l->error = 0; for (uint32_t s = 0; s < 4; s++) api->changed(self, s); }
  }
#if defined(ESP32)
  uint32_t stamp = sd_stamp();
#if SOTA_PARTS32
  if (partsRev != l->partsSeen) {
    l->partsSeen = partsRev;
    api->changed(self, 0); api->changed(self, 1); api->changed(self, 5);
  }
#endif
  if (stamp != l->usedStamp || (dc_gen() * 2654435761u ^ st_seq(ST_WEB)) != l->mktSum) {
    l->usedStamp = stamp;
#else
  if (millis() - l->usedAt > 2000) {
#endif
    char t[16 * 6];
    uint32_t n = usedText(t, sizeof t), s = 2166136261u;
    for (uint32_t i = 0; i < n; i++) s = (s ^ (uint8_t)t[i]) * 16777619u;
    l->usedAt = millis();
    if (s != l->usedSum) { l->usedSum = s; api->changed(self, 6); }
    uint32_t m = dc_gen() * 2654435761u ^ st_seq(ST_WEB);
    if (m != l->mktSum) { bool first = !l->mktSum; l->mktSum = m; if (!first) { api->changed(self, 6); api->changed(self, 27); api->changed(self, 28); } }
  }
#if SOTA_PULL
  if (l->state > 1) {
    int code = 0;
    if (l->go) { l->go = 0; code = pl_start(&UP_NET, l->state == 3 ? &UP_FW : &UP_DOC, nullptr, l->url, l->state == 3 ? LOADER_FW_MAX : LOADER_DOC_MAX); }
    if (!code && !(code = pl_step())) {
      if (pl_got() - l->told >= 16384) { l->told = pl_got(); api->changed(self, 7); }
      return;
    }
    loaderDone(self, api, code == 200 ? 204 : code, 0);
    api->changed(self, 7);
    return;
  }
#endif
  if (l->state != 1) return;
  uint8_t *f = nullptr;
  uint32_t n = 0, id = 0;
  int code = httpGet(l->url, &f, &n, LOADER_MAX);
  if (code == 200) {
    id = plugClass(f, n);
    uint32_t crc = crcOf(f, n);
    code = plugInstall(f, n, id, crc);
    if (code == 201 || code == 204) sumsWrite(id, crc, true);
  }
  free(f);
  loaderDone(self, api, code, id);
}
const sd_class LOADER_CLASS PROGMEM = { SD_MAGIC, SD_ABI, CL_LOADER, sizeof(loader_t), SOTA_UPDATE ? 39 : SOTA_INFO ? 34 : 29, 0, 0, nullptr, loaderSet, loaderGet, loaderCall, loaderLoop, nullptr };

#define LLM_STORE ".llm"
#define LLM_ABOUT ".about"
#define LLM_ABOUT_MAX 2048
static char *llmRead() {
  return lsGet(LLM_STORE, LS_LLM, nullptr);
}
static void llmField(const char *t, int k, char *out, size_t cap) {
  out[0] = 0;
  for (int i = 0; t && i < k; i++) { t = strchr(t, '\n'); if (t) t++; }
  if (!t) return;
  size_t n = strcspn(t, "\n");
  if (n >= cap) n = cap - 1;
  memcpy(out, t, n); out[n] = 0;
}
static void llmFail(void *self, const sd_api *api, int code) { bl_val v; v.type = BL_INT; v.v.i = code; api->emit_v(self, 1, &v); }
static int llmGet(void *self, const sd_api *api, uint32_t slot, bl_val *v) {
  (void)self; (void)api;
  static char f[164];
  if (slot == 3) {
    free(pr); pr = nullptr;
    uint32_t n = 0;
    pr = reqMay("/~/llm", AU_W) ? lsGet(LLM_ABOUT, LS_ABOUT, &n) : nullptr;
    v->type = BL_STR; v->v.s.p = (const uint8_t *)(pr ? pr : ""); v->v.s.n = pr ? n : 0;
    return SD_OK;
  }
  if (slot > 4) return SD_BAD_SLOT;
  char *t = llmRead();
  llmField(t, slot == 4 ? 3 : slot == 2 ? 2 : (int)slot, f, sizeof f);
  free(t);
  if (slot == 2) { v->type = BL_BOOL; v->v.u = f[0] != 0; return SD_OK; }
  v->type = BL_STR; v->v.s.p = (const uint8_t *)f; v->v.s.n = strlen(f);
  return SD_OK;
}
static int llmSet(void *self, const sd_api *api, uint32_t slot, const bl_val *v) { (void)self; (void)api; (void)slot; (void)v; return SD_BAD_SLOT; }
static int llmCall(void *self, const sd_api *api, uint32_t point, bl_it *args) {
  if (point > 2) return SD_BAD_POINT;
  if (!reqMay("/~/llm", AU_W)) { llmFail(self, api, 403); return SD_OK; }
  if (point == 2) {
    bl_val d;
    if (!api->arg(args, &d)) d.type = BL_NULL;
    if ((d.type != BL_STR && d.type != BL_NULL) || (d.type == BL_STR && d.v.s.n > LLM_ABOUT_MAX)) { llmFail(self, api, 400); return SD_OK; }
    bool put = d.type == BL_STR && d.v.s.n;
    if (!lsPut(LLM_ABOUT, LS_ABOUT, (const char *)d.v.s.p, put ? d.v.s.n : 0)) { llmFail(self, api, 507); return SD_OK; }
    api->changed(self, 3);
    api->emit(self, 2);
    return SD_OK;
  }
  if (point == 0) {
    char *t = llmRead();
    bl_val v;
    lsOut(&v, LV_LLM, t ? t : "", t ? strlen(t) : 0);
    secretEmit = true;
    api->emit_v(self, 0, &v);
    secretEmit = false;
    if (lsBuf) memset(lsBuf, 0, v.v.s.n);
    free(lsBuf); lsBuf = nullptr;
    if (t) memset(t, 0, strlen(t));
    free(t);
    return SD_OK;
  }
  bl_val d;
  if (!api->arg(args, &d)) { llmFail(self, api, 400); return SD_OK; }
  enum { IN = 564, URL = 164, MODEL = 52, KEY = 164, OPTS = 164, OUT = 564, ALL = IN + URL + MODEL + KEY + OPTS + OUT };
  char *mem = (char *)malloc(ALL);
  if (!mem) { llmFail(self, api, 507); return SD_OK; }
  char *in = mem, *url = in + IN, *model = url + URL, *key = model + MODEL, *opts = key + KEY, *out = opts + OPTS;
  uint32_t inN = 0;
  bool ok = ls_in(LV_LLM, &d, in, 560, &inN) == SD_OK;
  in[inN] = 0;
  llmField(in, 0, url, URL); llmField(in, 1, model, MODEL); llmField(in, 2, key, KEY); llmField(in, 3, opts, OPTS);
  ok = ok && (!strncmp(url, "https://", 8) || !strncmp(url, "http://", 7)) && model[0] && !strpbrk(url, " \r\t") && !strpbrk(key, " \r\t");
  if (ok && !key[0]) { char *old = llmRead(); llmField(old, 2, key, KEY); if (old) memset(old, 0, strlen(old)); free(old); }
  int n = ok ? snprintf(out, OUT, "%s\n%s\n%s\n%s", url, model, key, opts) : 0;
  ok = ok && n > 0 && n < OUT && lsPut(LLM_STORE, LS_LLM, out, (uint32_t)n);
  memset(mem, 0, ALL);
  free(mem);
  if (!ok) { llmFail(self, api, 400); return SD_OK; }
  for (uint32_t s = 0; s < 5; s++) if (s != 3) api->changed(self, s);
  api->emit(self, 2);
  return SD_OK;
}
const sd_class LLM_CLASS PROGMEM = { SD_MAGIC, SD_ABI, CL_LLM, 4, 5, 0, 0, nullptr, llmSet, llmGet, llmCall, nullptr, nullptr };

static int forward(const bl_rec *m, const uint8_t *rest, uint32_t restLen, const char *role, uint8_t **resp, uint32_t *respLen, const char **ctype) {
  if (au_active() && !(au_perm(role, "@") & AU_W) && !au_far_may(reqActive ? reqUser : "-", &m->v2, rest, restLen)) return failBody(SD_DENIED, resp, respLen, ctype);
  char name[SD_ADDR], host[44], key[68];
  if (m->v1.v.s.n >= sizeof name) return failBody(SD_UNKNOWN_ADDRESS, resp, respLen, ctype);
  memcpy(name, m->v1.v.s.p, m->v1.v.s.n); name[m->v1.v.s.n] = 0;
  const char *p = devLine('d', name);
  if (!p || sscanf(p, "d %*s %43s %67s", host, key) != 2) return failBody(SD_UNKNOWN_ADDRESS, resp, respLen, ctype);
  uint8_t hd[SD_NAME + 16];
  bl_w w;
  bl_w_init(&w, hd, sizeof hd);
  bl_put_u(&w, BL_MAIN); bl_put_null(&w); bl_put_val(&w, &m->v2); bl_put_u(&w, m->a);
  int code = httpPost(host, "/~/dna", key, hd, w.len, rest, restLen, resp, respLen, 3072 + FS_VIEW_MAX);
  memset(key, 0, sizeof key);
  *ctype = "application/octet-stream";
  if (code == 200) return 200;
  free(*resp); *resp = nullptr; *respLen = 0;
  return failBody(sd_far_why(code), resp, respLen, ctype);
}
static int httpPost(const char *hostport, const char *path, const char *key, const uint8_t *a, uint32_t an, const uint8_t *b, uint32_t bn, uint8_t **resp, uint32_t *respLen, uint32_t cap) {
  char host[44], ln[80];
  strlcpy(host, hostport, sizeof host);
  uint16_t port = 80;
  char *colon = strchr(host, ':');
  if (colon) { *colon = 0; port = (uint16_t)atoi(colon + 1); }
  WiFiClient c;
  c.setTimeout(3000);
  if (!c.connect(host, port)) return 502;
  c.printf("POST %s HTTP/1.0\r\nHost: %s\r\n", path, host);
  if (key && strchr(key, ':')) {
    static const char T[] = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
    char b64[140]; size_t n = strlen(key), o = 0;
    for (size_t i = 0; i < n && o + 4 < sizeof b64; i += 3) {
      uint32_t v = (uint8_t)key[i] << 16 | (i + 1 < n ? (uint8_t)key[i + 1] << 8 : 0) | (i + 2 < n ? (uint8_t)key[i + 2] : 0);
      b64[o++] = T[v >> 18 & 63]; b64[o++] = T[v >> 12 & 63]; b64[o++] = i + 1 < n ? T[v >> 6 & 63] : '='; b64[o++] = i + 2 < n ? T[v & 63] : '=';
    }
    b64[o] = 0;
    c.printf("Authorization: Basic %s\r\n", b64);
    memset(b64, 0, sizeof b64);
  } else if (key && *key) c.printf("Authorization: Bearer %s\r\n", key);
  c.printf("Content-Length: %u\r\n\r\n", (unsigned)(an + bn));
  c.write(a, an);
  if (bn) c.write(b, bn);
  size_t n = c.readBytesUntil('\n', ln, sizeof ln - 1);
  ln[n] = 0;
  int code = n > 12 ? atoi(ln + 9) : 0;
  long want = -1;
  for (bool cont = false;;) {
    n = c.readBytesUntil('\n', ln, sizeof ln - 1);
    bool full = n == sizeof ln - 1;
    if (!cont) { if (n <= 1 && !full) break; ln[n] = 0; if (!strncasecmp(ln, "Content-Length:", 15)) want = atol(ln + 15); }
    cont = full;
  }
  uint32_t got = 0;
  if (want >= 0 && (uint32_t)want < cap) cap = (uint32_t)want ? (uint32_t)want : 1;
  uint8_t *out = (uint8_t *)malloc(cap);
  if (!out) { c.stop(); return 507; }
  for (uint32_t t0 = millis(); (want < 0 || (long)got < want) && got < cap && millis() - t0 < 4000;) {
    int av = c.available();
    if (av > 0) got += (uint32_t)c.read(out + got, (size_t)av < cap - got ? (size_t)av : cap - got);
    else if (!c.connected() && !c.available()) break;
    else delay(1);
  }
  c.stop();
  *resp = out; *respLen = got;
  return code ? code : 502;
}

static int httpGet(const char *url, uint8_t **resp, uint32_t *respLen, uint32_t cap) {
  char host[44], ln[96];
  *resp = nullptr; *respLen = 0;
  const char *h = url + 7, *path = strchr(h, '/');
  size_t hn = path ? (size_t)(path - h) : strlen(h);
  if (!hn || hn >= sizeof host || strspn(h, HOSTCH) < hn) return 400;
  memcpy(host, h, hn); host[hn] = 0;
  uint16_t port = 80;
  char *colon = strchr(host, ':');
  if (colon) { *colon = 0; port = (uint16_t)atoi(colon + 1); }
  WiFiClient c;
  c.setTimeout(3000);
  if (!c.connect(host, port)) return 502;
  c.printf("GET %s HTTP/1.0\r\nHost: %s\r\n\r\n", path ? path : "/", host);
  size_t n = c.readBytesUntil('\n', ln, sizeof ln - 1);
  ln[n] = 0;
  int code = n > 12 ? atoi(ln + 9) : 0;
  long want = -1;
  bool gz = false;
  while ((n = c.readBytesUntil('\n', ln, sizeof ln - 1)) > 1) {
    ln[n] = 0;
    if (!strncasecmp(ln, "Content-Length:", 15)) want = atol(ln + 15);
    if (!strncasecmp(ln, "Content-Encoding:", 17) && strstr(ln + 17, "gzip")) gz = true;
  }
  if (code != 200) { c.stop(); return code ? code : 502; }
  if (gz || want > (long)cap) { c.stop(); return 413; }
  if (want > 0) cap = (uint32_t)want;
  uint8_t *out = (uint8_t *)malloc(cap);
  if (!out) { c.stop(); return 503; }
  uint32_t got = 0;
  for (uint32_t t0 = millis(); (want < 0 || (long)got < want) && got < cap && millis() - t0 < 4000;) {
    int av = c.available();
    if (av > 0) got += (uint32_t)c.read(out + got, (size_t)av < cap - got ? (size_t)av : cap - got);
    else if (!c.connected() && !c.available()) break;
    else delay(1);
  }
  c.stop();
  if (want >= 0 && (long)got != want) { free(out); return 502; }
  *resp = out; *respLen = got;
  return 200;
}

#define FAR_N 6
struct FarCall { char addr[SD_ADDR]; uint8_t len, head; uint32_t due; uint8_t pk[SD_NAME + 100]; };
static FarCall *farQ, farOne;
static uint8_t farN;
static int hRemote(const char *addr, const char *group, uint32_t point, const bl_val *v, int wait) {
  FarCall &c = farOne;
  bl_w w;
  strlcpy(c.addr, addr, sizeof c.addr);
  bl_w_init(&w, c.pk, sizeof c.pk);
  bl_put_u(&w, BL_MAIN); bl_put_null(&w); bl_put_str(&w, (const uint8_t *)group, strlen(group)); bl_put_u(&w, 0);
  if (wait < 0) {
    bl_put_u(&w, BL_INVOKE); bl_put_u(&w, 0); bl_put_u(&w, point);
    c.head = (uint8_t)w.len;
    bl_put_u(&w, v ? 1 : 0);
    if (v) { bl_put_u(&w, 0); bl_put_val(&w, v); }
  } else {
    bl_put_u(&w, BL_CHANGE); bl_put_u(&w, 0); bl_put_u(&w, 1); bl_put_u(&w, point);
    c.head = (uint8_t)w.len;
    bl_put_val(&w, v);
  }
  if (w.overflow) return SD_NO_SPACE;
  if (!farQ && !(farQ = (FarCall *)malloc(FAR_N * sizeof(FarCall)))) return SD_NO_SPACE;
  c.len = (uint8_t)w.len;
  c.due = millis() + (wait < 0 ? 0 : wait);
  for (uint8_t i = 0; i < farN; i++) if (farQ[i].head == c.head && !strcmp(farQ[i].addr, addr) && !memcmp(farQ[i].pk, c.pk, c.head)) { c.due = farQ[i].due; farQ[i] = c; return SD_OK; }
  if (farN == FAR_N) { memmove(farQ, farQ + 1, (FAR_N - 1) * sizeof(FarCall)); farN--; }
  farQ[farN++] = c;
  return SD_OK;
}
static void farFlush() {
  static WiFiClient c;
  static bool busy;
  static uint32_t at, downAt;
  static char down[SD_ADDR];
  if (busy) {
    if (!c.available() && c.connected() && millis() - at < 3000) return;
    c.stop();
    busy = false;
  }
  uint8_t q = 0;
  while (q < farN && (int32_t)(millis() - farQ[q].due) < 0) q++;
  if (q == farN) return;
  farOne = farQ[q];
  memmove(farQ + q, farQ + q + 1, (--farN - q) * sizeof(FarCall));
  if (!strcmp(down, farOne.addr) && millis() - downAt < 5000) return;
  char host[44], key[68];
  const char *p = devLine('d', farOne.addr);
  if (!p || sscanf(p, "d %*s %43s %67s", host, key) != 2) return;
  if (size_t sn = boxScheme(host)) {
    host[sn] = 0;
    bool sent = link_send(host, host + sn + 1, "/~/dna", farOne.pk, farOne.len, key);
    memset(key, 0, sizeof key);
    if (!sent) { strlcpy(down, farOne.addr, sizeof down); downAt = millis(); }
    return;
  }
  uint16_t port = 80;
  char *colon = strchr(host, ':');
  if (colon) { *colon = 0; port = (uint16_t)atoi(colon + 1); }
  c.setTimeout(1500);
  if (!c.connect(host, port)) { strlcpy(down, farOne.addr, sizeof down); downAt = millis(); memset(key, 0, sizeof key); return; }
  c.printf("POST /~/dna HTTP/1.0\r\nHost: %s\r\nAuthorization: Bearer %s\r\nContent-Length: %u\r\n\r\n", host, key, (unsigned)farOne.len);
  c.write(farOne.pk, farOne.len);
  memset(key, 0, sizeof key);
  at = millis();
  busy = true;
}

static int dnaHttp(const char *method, const char *path, const uint8_t *body, uint32_t len, const char *user, const char *role,
                   uint8_t **resp, uint32_t *respLen, const char **ctype, char *hdr, size_t hcap);

static void reqSweep() {
  for (int k = 0; k < SD_MAX_GROUPS; k++) {
    sd_group *g = sd_at(k);
    for (uint32_t i = 1; g && i < g->n; i++) {
      sd_rec *r = SD_REC(g, i);
      if (r->kind != SD_NODE) continue;
      const sd_class *c = r->cls;
      int vals = c == &WIFI_CLASS ? 2 : c == &LOGIN_CLASS ? 3 : c == &USERS_CLASS || c == &DEV_CLASS ? 4 : 0;
      if (vals) memset(r->self, 0, (size_t)vals * sizeof(bl_val));
#ifdef SOTA_PORT_OWN
      if (c == &USERS_CLASS) ((users_t *)r->self)->me.type = BL_NULL;
#endif
      if (c == &DEV_CLASS && ((devs_t *)r->self)->issued[0]) { memset(((devs_t *)r->self)->issued, 0, sizeof ((devs_t *)r->self)->issued); sd_changed(r->self, 7); }
      if (c != &WEB_CLASS && c != &TP_CLASS) continue;
      web_t *w = (web_t *)r->self;
      if (c == &WEB_CLASS) memset(w->in, 0, sizeof w->in);
      for (int j = 0; onceAny && j < WEB_N; j++) if (w->once >> j & 1) {
        if (w->vstr[j]) { memset(w->vstr[j], 0, w->val[j].type == BL_STR ? w->val[j].v.s.n : 0); free(w->vstr[j]); w->vstr[j] = nullptr; }
        w->val[j].type = BL_NULL;
      }
      w->once = 0;
    }
  }
  onceAny = false;
  free(lsBuf); lsBuf = nullptr;
  if (pr) { free(pr); pr = nullptr; }
}

int dna_http(const char *method, const char *path, const uint8_t *body, uint32_t len, const char *user, const char *role,
             uint8_t **resp, uint32_t *respLen, const char **ctype, char *hdr, size_t hcap) {
  reqUser = user; reqRole = role; reqCookie[0] = 0; reqActive = true;
#ifdef SOTA_PORT_OWN
  reqBody = body; reqBodyLen = len;
#endif
  int code = dnaHttp(method, path, body, len, user, role, resp, respLen, ctype, hdr, hcap);
  if (reqCookie[0] && !hdr[0]) strlcpy(hdr, reqCookie, hcap);
  reqSweep();
#ifdef SOTA_PORT_OWN
  reqBody = nullptr; reqBodyLen = 0;
#endif
  reqUser = "-"; reqRole = "anon"; reqActive = false;
  return code;
}

#if defined(ESP32)
#include SOTA_PORT_ANSWER
static int answerRecords(const char *path, uint8_t **resp, uint32_t *respLen, const char **ctype) {
  int kind = pl_ans_kind(path);
  uint32_t cap = kind < 0 ? 0 : pl_ans_cap(kind, *respLen), n = 0;
  uint8_t *out = kind < 0 ? nullptr : (uint8_t *)malloc(cap);
  if (out) n = pl_answer(kind, (const char *)*resp, *respLen, out, cap);
  free(*resp);
  if (!n) { free(out); *resp = nullptr; *respLen = 0; return 507; }
  *resp = out; *respLen = n; *ctype = "application/octet-stream";
  return 200;
}
#endif

static int dnaHttp(const char *method, const char *path, const uint8_t *body, uint32_t len, const char *user, const char *role,
             uint8_t **resp, uint32_t *respLen, const char **ctype, char *hdr, size_t hcap) {
  *resp = nullptr; *respLen = 0; *ctype = "text/plain";
  if (!strcmp(method, "POST") && strncmp(path, "/~/", 3)) return contour(&WEB_CLASS, path, (uint8_t *)body, len, resp, respLen, ctype);
  if (!strcmp(method, "POST") && !strncmp(path, "/~/tp/", 6)) return contour(&TP_CLASS, path + 5, (uint8_t *)body, len, resp, respLen, ctype);
#ifdef SOTA_PORT_OWN
  char who[17];
  if (pl_ava_url(path, who)) return strcmp(method, "GET") ? 405 : avaGet(who, resp, respLen, ctype, hdr, hcap);
#endif
#if SOTA_START
  if (!strcmp(path, "/~/start")) {
    if (!strcmp(method, "PUT")) return start_request((const char *)body, len);
    if (strcmp(method, "GET")) return 405;
    char *t = (char *)malloc(64);
    if (!t) return 507;
    int sl = start_info(t, 63);
    t[sl++] = '\n';
    *respLen = (uint32_t)sl;
    *resp = (uint8_t *)t;
#if defined(ESP32)
    return answerRecords(path, resp, respLen, ctype);
#endif
    return 200;
  }
#endif
  if (!strcmp(path, "/~/fw") && !strcmp(method, "GET")) {
    char *t = (char *)malloc(240);
    if (!t) return 507;
    uint32_t fl = (uint32_t)fw_info(t, 240);
    *respLen = fl < 240 ? fl : 239;
    *resp = (uint8_t *)t;
#if defined(ESP32)
    return answerRecords(path, resp, respLen, ctype);
#endif
    return 200;
  }
  if (!strncmp(path, "/~/plug", 7) && (!path[7] || path[7] == '/')) {
    const char *id = path[7] ? path + 8 : "";
    if (!strcmp(method, "GET") && !*id) {
#if SOTA_PARTS32
      const int cap = 400;
      char *t = (char *)malloc(cap);
      if (!t) return 507;
      int n = snprintf(t, cap, "base=%08x next=%08x free=%u abi=%u chip=esp32 parts=", (unsigned)base, (unsigned)(base + nextOff + 8),
                       (unsigned)(AREA - nextOff > 8 ? AREA - nextOff - 8 : 0), (unsigned)SD_ABI);
      for (int i = 0; i < nparts && n < cap - 12; i++) n += snprintf(t + n, cap - n, i ? ",%u" : "%u", (unsigned)parts[i].cls->id);
      n += snprintf(t + n, cap - n, " classes=");
      for (int i = 0; i < nclasses && n < cap - 12; i++) n += snprintf(t + n, cap - n, i ? ",%u" : "%u", (unsigned)classes[i]->id);
#elif SOTA_MONO
      const int cap = 260;
      char *t = (char *)malloc(cap);
      if (!t) return 507;
      int n = snprintf(t, cap, "base=%08x next=%08x free=%u abi=%u parts=", (unsigned)base, (unsigned)(base + nextOff + 8),
                       (unsigned)(AREA - nextOff > 8 ? AREA - nextOff - 8 : 0), (unsigned)SD_ABI);
      for (int i = 0, m = 0; i < nclasses && n < cap - 12; i++) if (inArea(classes[i])) n += snprintf(t + n, cap - n, m++ ? ",%u" : "%u", (unsigned)classes[i]->id);
      n += snprintf(t + n, cap - n, " classes=");
      for (int i = 0; i < nclasses && n < cap - 12; i++) n += snprintf(t + n, cap - n, i ? ",%u" : "%u", (unsigned)classes[i]->id);
#else
      char *t = (char *)malloc(160);
      if (!t) return 507;
      int n = snprintf(t, 160, "base=%08x next=%08x free=%u abi=%u classes=", (unsigned)base, (unsigned)(base + nextOff + 8),
                       (unsigned)(AREA - nextOff > 8 ? AREA - nextOff - 8 : 0), (unsigned)SD_ABI);
      for (int i = 0; i < nclasses && n < 150; i++) n += snprintf(t + n, 160 - n, i ? ",%u" : "%u", (unsigned)classes[i]->id);
#endif
      *resp = (uint8_t *)t; *respLen = (uint32_t)n;
#if defined(ESP32)
      return answerRecords(path, resp, respLen, ctype);
#endif
      return 200;
    }
#if SOTA_PARTS32
    { uint32_t lc = pl_lay_cls(path, (uint32_t)strlen(path));
      if (lc && !strcmp(method, "PUT")) return pl_lay_put(&laid, lc, plugClass(body, len), body, len, millis());
      if (lc && !strcmp(method, "DELETE")) return pl_lay_drop(&laid, lc);
      if (lc) return 405; }
#endif
    if (!strcmp(method, "PUT") && !*id) {
      uint32_t m = 0;
      if (len >= 4) memcpy(&m, body, 4);
#if SOTA_PARTS32
      { int code = plugPlace32(body, len, false);
        if (code == 201) sumsWrite(plugClass((uint8_t *)body, len), crcOf(body, len), true);
        return code; }
#endif
      return m == SPRL ? plugPlace((uint8_t *)body, len) : plugPut(body, len);
    }
#if SOTA_PARTS32
    if (!strcmp(method, "DELETE")) { int code = start_empty() ? 409 : plugDelete(id); if (code == 204) sumsWrite((uint32_t)atoi(id), 0, false); return code; }
#endif
    if (!strcmp(method, "DELETE")) return start_empty() ? 409 : plugDelete(id);
    return 405;
  }
  if (!strcmp(path, "/~/doc") || !strncmp(path, "/~/doc/", 7)) {
    if (strcmp(method, "GET")) return 405;
    uint32_t from = path[6] ? (uint32_t)atoi(path + 7) : 0;
    size_t n = sota_docs(nullptr, 0, from, 30);
    char *t = (char *)malloc(n + 1);
    if (!t) return 507;
    *respLen = (uint32_t)sota_docs(t, n + 1, from, 30);
    *resp = (uint8_t *)t;
#if defined(ESP32)
    if (*respLen > n) *respLen = (uint32_t)n;
    return answerRecords(path, resp, respLen, ctype);
#endif
    return 200;
  }
  if (!strcmp(path, "/~/dna") && !strcmp(method, "GET")) {
    const uint32_t CAP = SD_MAX_GROUPS * (SD_NAME + 8);
    uint8_t *t = (uint8_t *)malloc(CAP);
    if (!t) return 507;
    bl_w w;
    bl_w_init(&w, t, CAP);
    for (int i = 0; i < SD_MAX_GROUPS; i++) {
      sd_group *g = sd_at(i);
      if (!g) continue;
      char res[SD_NAME + 2] = "@";
      strlcpy(res + 1, g->name, SD_NAME);
      if (au_active() && !(au_perm_of(user, role, res) & AU_R)) continue;
      ls_entry(&w, g->name, -1, !st_has(ST_DNA, g->name));
    }
    *resp = t; *respLen = w.overflow ? 0 : (uint32_t)w.len; *ctype = "application/octet-stream";
    return 200;
  }
  if (!strncmp(path, "/~/web", 6) && (!path[6] || path[6] == '/')) {
    const char *name = path[6] ? path + 7 : "";
    if (!strcmp(method, "GET") && !*name) {
      Buf b = { (uint8_t *)malloc(900), 0, 900, false, 4096 };
      if (!b.p) return 507;
      st_each(ST_WEB, [](const char *n, const uint8_t *, uint32_t l, void *o) {
        uint8_t ln[48]; bl_w w; bl_w_init(&w, ln, sizeof ln); ls_entry(&w, n, (int32_t)l, 0);
        if (!w.overflow) toBuf(o, ln, (uint32_t)w.len);
      }, &b);
      if (b.over) { free(b.p); return 507; }
      *resp = b.p; *respLen = b.n; *ctype = "application/octet-stream";
      return 200;
    }
    if (!au_name_ok(name, 24)) return 400;
    if (!strcmp(method, "GET")) {
      uint32_t l;
      uint8_t *d = st_get(ST_WEB, name, &l);
      if (!d) return 404;
      *resp = d; *respLen = l; *ctype = "application/octet-stream";
      return 200;
    }
    return 405;
  }
  if (!strcmp(path, "/~/dna") && !strcmp(method, "POST")) {
    { bl_rec m;
      int used = bl_read(body, len, &m);
      if (used > 0 && m.op == BL_MAIN && m.v1.type == BL_STR && m.v1.v.s.n) return forward(&m, body + used, len - (uint32_t)used, role, resp, respLen, ctype); }
    Buf b = { (uint8_t *)malloc(512), 0, 512, false, 3072 + FS_SP_MAX };
    if (!b.p) return 507;
    sd_session s = { nullptr, (void *)role, nullptr };
    bl_rec m0;
    bool fresh = user[0] == '~' && bl_read(body, len, &m0) > 0 && m0.op == BL_MAIN && m0.v2.type == BL_STR && !sd_find(m0.v2.v.s.p, m0.v2.v.s.n);
    sd_feed(&s, body, len, toBuf, &b);
    if (fresh && s.last && !s.last->home[0]) strlcpy(s.last->home, user + 1, SD_ADDR);
    *resp = b.p; *respLen = b.n; *ctype = "application/octet-stream";
    return b.over ? 507 : 200;
  }
  return 404;
}
