// Web documents stored as a log in raw flash.
#include "docs.h"
#include <string.h>

#define MAGIC 0x434F4453u
#define HDR 28u
#define LIVE(s) (((s) & 3u) == 2u)
#define PATHW ((DC_PATH + 4u) / 4u)

static const dc_flash *F;
static uint32_t end_;
static uint32_t gen_;
static int broken;
static struct { int on; uint32_t at, pos, left, crc, n; union { uint32_t w; uint8_t b[4]; } s; } wr;
static struct { int on, tailing; uint32_t src, dst, left, fill, stop, tail, lim; uint8_t *buf; } cp;

static uint32_t rd(uint32_t off) { uint32_t w; F->read(off, &w, 4); return w; }
static uint32_t pad4(uint32_t n) { return (n + 3u) & ~3u; }

static uint32_t crc_add(uint32_t c, const uint8_t *p, uint32_t n) {
  static const uint32_t T[16] = { 0x00000000, 0x1DB71064, 0x3B6E20C8, 0x26D930AC, 0x76DC4190, 0x6B6B51F4, 0x4DB26158, 0x5005713C,
                                  0xEDB88320, 0xF00F9344, 0xD6D6A3E8, 0xCB61B38C, 0x9B64C2B0, 0x86D3D2D4, 0xA00AE278, 0xBDBDF21C };
  while (n--) { c ^= *p++; c = (c >> 4) ^ T[c & 15]; c = (c >> 4) ^ T[c & 15]; }
  return c;
}

static uint32_t head_sum(const uint32_t *h, const uint8_t *path, uint32_t pl) {
  uint32_t c = crc_add(0xFFFFFFFF, (const uint8_t *)&h[1], 4);
  c = crc_add(c, (const uint8_t *)&h[3], 4);
  c = crc_add(c, (const uint8_t *)&h[5], 4);
  return ~crc_add(c, path, pl);
}

static int rec_ok(uint32_t off, uint32_t *size) {
  uint32_t h[7], path[PATHW];
  if (off + HDR > F->size) return 0;
  F->read(off, h, HDR);
  uint32_t pl = (h[5] >> 16) & 0xFF;
  if (h[0] != MAGIC || !pl || pl > DC_PATH || h[1] > F->size - off || h[3] > F->size || h[1] != HDR + pad4(pl) + pad4(h[3])) return 0;
  F->read(off + HDR, path, pad4(pl));
  if (head_sum(h, (const uint8_t *)path, pl) != h[6]) return 0;
  *size = h[1];
  return 1;
}

static int clean(uint32_t from, uint32_t to) {
  uint32_t b[32];
  while (from < to) {
    uint32_t n = to - from < sizeof b ? to - from : (uint32_t)sizeof b;
    F->read(from, b, n);
    for (uint32_t i = 0; i < n / 4; i++) if (b[i] != 0xFFFFFFFFu) return 0;
    from += n;
  }
  return 1;
}

static void zero(uint32_t from, uint32_t to) {
  uint32_t z[16];
  memset(z, 0, sizeof z);
  while (from < to) {
    uint32_t n = to - from < sizeof z ? to - from : (uint32_t)sizeof z;
    if (!F->write(from, z, n)) return;
    from += n;
  }
}

static uint32_t data_crc(uint32_t off, uint32_t len) {
  uint32_t b[32], c = 0xFFFFFFFF;
  while (len) {
    uint32_t n = len < sizeof b ? len : (uint32_t)sizeof b;
    F->read(off, b, pad4(n));
    c = crc_add(c, (const uint8_t *)b, n);
    off += n; len -= n;
  }
  return ~c;
}

static int next(uint32_t *o, uint32_t *at, uint32_t h[7]) {
  while (*o < end_) {
    if (rd(*o) == 0) { *o += 4; continue; }
    if (*o + HDR > end_) return 0;
    F->read(*o, h, HDR);
    if (h[0] != MAGIC || h[1] < HDR || (h[1] & 3) || h[1] > end_ - *o) return 0;
    *at = *o; *o += h[1];
    return 1;
  }
  return 0;
}

static int path_eq(uint32_t at, const uint32_t *h, const char *path, uint32_t pl) {
  uint32_t p[PATHW];
  if (((h[5] >> 16) & 0xFF) != pl) return 0;
  F->read(at + HDR, p, pad4(pl));
  return !memcmp(p, path, pl);
}

static void fill(dc_doc *d, uint32_t at, const uint32_t *h) {
  d->at = at; d->data = at + HDR + pad4((h[5] >> 16) & 0xFF); d->len = h[3]; d->crc = h[4];
  d->kind = (uint8_t)h[5]; d->gz = (uint8_t)((h[5] >> 8) & 1);
}

static void kill(uint32_t at, uint32_t state) { state &= ~2u; F->write(at + 8, &state, 4); }

static void drop_older(uint32_t keep, const uint32_t *kh) {
  uint32_t kp[PATHW], pl = (kh[5] >> 16) & 0xFF, o = 0, at, h[7];
  F->read(keep + HDR, kp, pad4(pl));
  while (o < keep && next(&o, &at, h))
    if (at < keep && LIVE(h[2]) && path_eq(at, h, (const char *)kp, pl)) kill(at, h[2]);
}

void dc_init(const dc_flash *f) {
  F = f; end_ = 0; broken = 0; wr.on = 0; wr.n = 0; cp.on = 0;
  if (!F || !F->size) { broken = 1; return; }
  for (int pass = 0;; pass++) {
    uint32_t o = 0, sz = 0;
    for (;;) {
      if (o + 4 > F->size) break;
      if (rd(o) == 0) { o += 4; continue; }
      if (!rec_ok(o, &sz)) break;
      o += sz;
    }
    end_ = o;
    if (clean(o, F->size)) break;
    if (pass == 2) { broken = 1; break; }
    uint32_t lim = (o + DC_SECT - 1) & ~(DC_SECT - 1);
    zero(o, lim);
    for (uint32_t s = lim; s < F->size; s += DC_SECT) if (!clean(s, s + DC_SECT)) F->erase(s);
  }
  uint32_t o = 0, at, h[7];
  while (next(&o, &at, h)) {
    if (!LIVE(h[2])) continue;
    if (data_crc(at + HDR + pad4((h[5] >> 16) & 0xFF), h[3]) != h[4]) kill(at, h[2]); else drop_older(at, h);
  }
}

int dc_find(const char *path, dc_doc *d) {
  uint32_t pl = (uint32_t)strlen(path), o = 0, at, h[7];
  int found = 0;
  if (!F || broken || cp.on || !pl || pl > DC_PATH) return 0;
  while (next(&o, &at, h))
    if (LIVE(h[2]) && path_eq(at, h, path, pl)) { fill(d, at, h); found = 1; }
  return found;
}

int dc_each(uint32_t *it, dc_doc *d, char *path, uint32_t cap) {
  uint32_t at, h[7], p[PATHW];
  if (!F || broken || cp.on) return 0;
  while (next(it, &at, h)) {
    if (!LIVE(h[2])) continue;
    uint32_t pl = (h[5] >> 16) & 0xFF;
    fill(d, at, h);
    if (path && cap) {
      F->read(at + HDR, p, pad4(pl));
      if (pl >= cap) pl = cap - 1;
      memcpy(path, p, pl); path[pl] = 0;
    }
    return 1;
  }
  return 0;
}

void dc_stat(uint32_t *size, uint32_t *used, uint32_t *live, uint32_t *count) {
  uint32_t o = 0, at, h[7], l = 0, n = 0;
  if (F && !broken && !cp.on) while (next(&o, &at, h)) if (LIVE(h[2])) { l += h[1]; n++; }
  *size = F ? F->size : 0; *used = end_; *live = l; *count = n;
}

int dc_begin(const char *path, uint32_t len, uint32_t kind, uint32_t gz) {
  uint32_t pl = (uint32_t)strlen(path);
  if (!F || broken) return DC_FULL;
  if (cp.on) return DC_WAIT;
  if (wr.on) return DC_BUSY;
  if (path[0] != '/' || pl > DC_PATH || kind > 255) return DC_BAD;
  if (len > F->size) return DC_FULL;
  uint32_t size = HDR + pad4(pl) + pad4(len);
  if (size > F->size - end_) {
    uint32_t a, b, live, n;
    dc_stat(&a, &b, &live, &n);
    return size <= F->size - live ? DC_RECLAIM : DC_FULL;
  }
  uint32_t h[7 + PATHW];
  memset(h, 0, sizeof h);
  h[0] = MAGIC; h[1] = size; h[2] = 0xFFFFFFFFu; h[3] = len; h[4] = 0xFFFFFFFFu; h[5] = (kind & 0xFF) | ((gz ? 1u : 0u) << 8) | (pl << 16);
  memcpy(&h[7], path, pl);
  h[6] = head_sum(h, (const uint8_t *)&h[7], pl);
  if (!F->write(end_, h, HDR + pad4(pl))) { broken = 1; return DC_FULL; }
  wr.on = 1; wr.at = end_; wr.pos = end_ + HDR + pad4(pl); wr.left = len; wr.crc = 0xFFFFFFFFu; wr.n = 0;
  end_ += size;
  return DC_OK;
}

int dc_write(const uint8_t *p, uint32_t n) {
  if (!wr.on || n > wr.left) return 0;
  wr.crc = crc_add(wr.crc, p, n);
  wr.left -= n;
  while (n) {
    if (wr.n || n < 4) {
      wr.s.b[wr.n++] = *p++; n--;
      if (wr.n == 4) { if (!F->write(wr.pos, &wr.s.w, 4)) return 0; wr.pos += 4; wr.n = 0; }
      continue;
    }
    uint32_t b[32], k = n & ~3u;
    if (k > sizeof b) k = (uint32_t)sizeof b;
    memcpy(b, p, k);
    if (!F->write(wr.pos, b, k)) return 0;
    wr.pos += k; p += k; n -= k;
  }
  return 1;
}

void dc_abort(void) {
  if (!wr.on) return;
  uint32_t st = 0xFFFFFFFDu;
  F->write(wr.at + 8, &st, 4);
  wr.on = 0; wr.n = 0;
}

int dc_end(void) {
  if (!wr.on) return 0;
  if (wr.left) { dc_abort(); return 0; }
  if (wr.n) {
    memset(wr.s.b + wr.n, 0xFF, 4 - wr.n);
    if (!F->write(wr.pos, &wr.s.w, 4)) { dc_abort(); return 0; }
    wr.n = 0;
  }
  uint32_t crc = ~wr.crc, st = 0xFFFFFFFEu, h[7];
  if (!F->write(wr.at + 16, &crc, 4) || !F->write(wr.at + 8, &st, 4)) { dc_abort(); return 0; }
  wr.on = 0;
  F->read(wr.at, h, HDR);
  drop_older(wr.at, h);
  gen_++;
  return 1;
}

int dc_delete(const char *path) {
  uint32_t pl = (uint32_t)strlen(path), o = 0, at, h[7];
  int n = 0;
  if (!F || broken) return 0;
  if (cp.on) return -1;
  if (!pl || pl > DC_PATH) return 0;
  while (next(&o, &at, h))
    if (LIVE(h[2]) && path_eq(at, h, path, pl)) { kill(at, h[2]); n = 1; }
  gen_ += (uint32_t)n;
  return n;
}

uint32_t dc_gen(void) { return gen_; }

int dc_compact(void) {
  uint32_t o = 0, at = 0, h[7], first = end_;
  if (!F || broken || cp.on || wr.on) return 0;
  while (o < end_) {
    if (rd(o) == 0) { first = o; break; }
    uint32_t was = o;
    if (!next(&o, &at, h)) return 0;
    if (!LIVE(h[2])) { first = was; break; }
  }
  if (first >= end_) return 0;
  if (!(cp.buf = (uint8_t *)F->alloc(DC_SECT))) return 0;
  cp.fill = first & (DC_SECT - 1);
  if (cp.fill) F->read(first - cp.fill, cp.buf, cp.fill);
  cp.src = cp.dst = first; cp.left = 0; cp.stop = end_; cp.lim = (end_ + DC_SECT - 1) & ~(DC_SECT - 1); cp.tail = 0; cp.tailing = 0; cp.on = 1;
  return 1;
}

int dc_step(void) {
  if (!cp.on) return 0;
  if (!cp.tailing) {
    while (cp.fill < DC_SECT && cp.src < cp.stop) {
      if (!cp.left) {
        uint32_t h[3];
        if (rd(cp.src) == 0) { cp.src += 4; continue; }
        if (cp.src + HDR > cp.stop) { cp.stop = cp.src; break; }
        F->read(cp.src, h, 12);
        if (h[0] != MAGIC || h[1] < HDR || (h[1] & 3) || h[1] > cp.stop - cp.src) { cp.stop = cp.src; break; }
        if (!LIVE(h[2])) { cp.src += h[1]; continue; }
        cp.left = h[1];
      }
      uint32_t n = DC_SECT - cp.fill < cp.left ? DC_SECT - cp.fill : cp.left;
      F->read(cp.src, cp.buf + cp.fill, n);
      cp.fill += n; cp.src += n; cp.left -= n; cp.dst += n;
    }
    if (cp.fill) {
      uint32_t base = cp.dst - cp.fill;
      F->erase(base);
      F->write(base, cp.buf, cp.fill);
      if (cp.fill == DC_SECT) cp.fill = 0;
    }
    if (cp.src >= cp.stop) { cp.tail = (cp.dst + DC_SECT - 1) & ~(DC_SECT - 1); cp.tailing = 1; }
    return 1;
  }
  uint32_t t = cp.tail, lim = cp.lim;
  while (t < lim && clean(t, t + DC_SECT)) t += DC_SECT;
  if (t < lim) { F->erase(t); t += DC_SECT; }
  cp.tail = t;
  if (t >= lim) {
    end_ = cp.dst;
    F->release(cp.buf);
    cp.buf = 0; cp.on = 0;
  }
  return cp.on;
}

int dc_busy(void) { return cp.on; }
