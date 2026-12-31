// Files and WebDAV on littlefs.
#include <stdio.h>
#include <string.h>
#include "files.h"
#include "lfs.h"

#define CACHE 512u
#define PCAP 300u
#define FL_DEPTH 16
#define NCAP 258u
#define SEP '\x01'
#define TMP_PUT "/.~put"
#define TMP_CP "/.~cp"
#define A_DOC 'S'
#define A_AUTO 'A'
#define A_VER 'V'
#define A_JOB 'J'
#define LAYOUT 1u
#define FLAG_PAGE 1u
#define WEB_PRE ".~web\x01"
#define AVA_PRE ".~ava\x01"
#define TMP_WEB ".~wput"
#define A_WEB 'W'
#define WEB_NAME 31u
#define WEB_MAX 65535u
#define WEB_TAB 24u

typedef struct { uint8_t kind, gz, flags, pad, crc[4], time[4]; } fattr;

static const dc_flash *F;
static uint32_t (*NOW)(void);
static lfs_t L;
static struct lfs_config C;
static int on_;
static uint8_t *bufs;
static uint32_t gen_, count_, used_;
static int count_ok, used_ok, used_near;
static int owed;
static struct lfs_info inf;
static char pa[PCAP], pb[PCAP], pc[PCAP], pw[PCAP];
static char na[NCAP], nb[NCAP], ns[NCAP], nt[NCAP], nd[NCAP];
static char job[2u * (DC_PATH + 1u) + 2u];
static struct { int on, bad; lfs_file_t f; struct lfs_file_config fc; uint8_t buf[CACHE]; char path[DC_PATH + 1]; uint32_t left, len, crc; uint8_t kind, gz; } W;
struct fl_reader { lfs_file_t f; struct lfs_file_config fc; struct fl_reader *next; int open; char path[DC_PATH + 14]; uint8_t buf[CACHE]; };
static fl_reader *readers;
static struct { int live; uint32_t gen, pos; lfs_dir_t d; } E;
static struct { int ok, over; uint32_t n, seq; int seq_ok; struct { char name[WEB_NAME + 1u]; uint32_t len; } t[WEB_TAB]; } WB;
static char nw[sizeof WEB_PRE + WEB_NAME];
#define IX_HEAD 12u
#define IX_FIRST 2048u
static struct { uint8_t *b; uint32_t used, cap; int ok; } IX;

static int bd_read(const struct lfs_config *c, lfs_block_t b, lfs_off_t o, void *buf, lfs_size_t n) {
  (void)c;
  uint32_t at = b * FL_BLOCK + o, t[16];
  if (!((uintptr_t)buf & 3u) && !(n & 3u)) { F->read(at, buf, n); return 0; }
  for (uint8_t *dst = (uint8_t *)buf; n;) {
    uint32_t k = n > sizeof t ? (uint32_t)sizeof t : n;
    F->read(at, t, (k + 3u) & ~3u);
    memcpy(dst, t, k);
    at += k; dst += k; n -= k;
  }
  return 0;
}
static int bd_prog(const struct lfs_config *c, lfs_block_t b, lfs_off_t o, const void *buf, lfs_size_t n) {
  (void)c;
  uint32_t at = b * FL_BLOCK + o, t[16];
  if (!((uintptr_t)buf & 3u) && !(n & 3u)) return F->write(at, buf, n) ? 0 : LFS_ERR_IO;
  for (const uint8_t *src = (const uint8_t *)buf; n;) {
    uint32_t k = n > sizeof t ? (uint32_t)sizeof t : n;
    memset(t, 0xFF, sizeof t);
    memcpy(t, src, k);
    if (!F->write(at, t, (k + 3u) & ~3u)) return LFS_ERR_IO;
    at += k; src += k; n -= k;
  }
  return 0;
}
static int bd_erase(const struct lfs_config *c, lfs_block_t b) { (void)c; return F->erase(b * FL_BLOCK) ? 0 : LFS_ERR_IO; }
static int bd_sync(const struct lfs_config *c) { (void)c; return 0; }

static void walk_stop(void) {
  if (E.live) lfs_dir_close(&L, &E.d);
  E.live = 0;
}
static void drop_handles(void) {
  for (fl_reader *r = readers; r; r = r->next) r->open = 0;
  W.on = 0;
  E.live = 0;
}
void fl_off(void) {
  if (on_) {
    walk_stop();
    for (fl_reader *r = readers; r; r = r->next) if (r->open) { lfs_file_close(&L, &r->f); r->open = 0; }
    lfs_unmount(&L);
  }
  drop_handles();
  if (bufs && F) F->release(bufs);
  if (IX.b && F) F->release(IX.b);
  IX.b = 0; IX.used = IX.cap = 0; IX.ok = 0;
  bufs = 0; on_ = 0; count_ok = used_ok = used_near = 0;
  WB.ok = WB.seq_ok = 0;
}
static int setup(const dc_flash *f, uint32_t (*now)(void)) {
  fl_off();
  if (!f || f->size < FL_MIN_BLOCKS * FL_BLOCK) return 0;
  F = f; NOW = now;
  uint32_t blocks = f->size / FL_BLOCK, look = (blocks + 63u) / 64u * 8u;
  if (look > 64u) look = 64u;
  bufs = (uint8_t *)f->alloc(2u * CACHE + look);
  if (!bufs) return 0;
  memset(&C, 0, sizeof C);
  C.read = bd_read; C.prog = bd_prog; C.erase = bd_erase; C.sync = bd_sync;
  C.read_size = 4; C.prog_size = 4; C.block_size = FL_BLOCK; C.block_count = blocks; C.block_cycles = 500;
  C.cache_size = CACHE; C.lookahead_size = look;
  C.read_buffer = bufs; C.prog_buffer = bufs + CACHE; C.lookahead_buffer = bufs + 2u * CACHE;
  return 1;
}
static const char *nm(char *out, const char *p, int dir) {
  size_t n = 0;
  for (const char *s = p + 1; *s && n + 2 < NCAP; s++) out[n++] = *s == '/' ? SEP : *s;
  if (dir && n) out[n++] = SEP;
  out[n] = 0;
  return out;
}
static int has(const char *name) {
  uint8_t b;
  lfs_ssize_t r = lfs_getattr(&L, name, A_AUTO, &b, 1);
  return r >= 0 || r == LFS_ERR_NOATTR;
}
static int kind_of(const char *p) {
  if (!p[1] && p[0] == '/') return 2;
  if (!lfs_stat(&L, nm(na, p, 0), &inf)) return 1;
  return has(nm(na, p, 1)) ? 2 : 0;
}
static int sweep_rm(const char *pre) {
  size_t pn = strlen(pre);
  for (;;) {
    lfs_dir_t d;
    int did = 0, e = 0;
    if (lfs_dir_open(&L, &d, "/")) return LFS_ERR_IO;
    while (!e && lfs_dir_read(&L, &d, &inf) > 0)
      if (inf.type == LFS_TYPE_REG && !strncmp(inf.name, pre, pn)) { e = lfs_remove(&L, inf.name); did = 1; }
    lfs_dir_close(&L, &d);
    if (e || !did) return e;
  }
}
static int rm_tree(const char *p) {
  int k = kind_of(p);
  if (!k) return LFS_ERR_NOENT;
  if (k == 1) return lfs_remove(&L, nm(na, p, 0));
  return sweep_rm(nm(ns, p, 1));
}
static int dir_empty(const char *p) {
  lfs_dir_t d;
  int any = 0;
  size_t pn = strlen(nm(ns, p, 1));
  if (lfs_dir_open(&L, &d, "/")) return 0;
  while (!any && lfs_dir_read(&L, &d, &inf) > 0)
    any = inf.type == LFS_TYPE_REG && !strncmp(inf.name, ns, pn) && inf.name[pn];
  lfs_dir_close(&L, &d);
  return !any;
}
static int mk_name(const char *name) {
  lfs_file_t f;
  struct lfs_file_config fc;
  uint8_t *m = (uint8_t *)F->alloc(CACHE);
  if (!m) return LFS_ERR_NOMEM;
  memset(&fc, 0, sizeof fc);
  fc.buffer = m;
  int e = lfs_file_opencfg(&L, &f, name, LFS_O_WRONLY | LFS_O_CREAT, &fc);
  if (!e) e = lfs_file_close(&L, &f);
  F->release(m);
  return e;
}
static int mk_dir(const char *p, int autodir) {
  uint8_t one = 1;
  int e = mk_name(nm(na, p, 1));
  if (!e && autodir) e = lfs_setattr(&L, na, A_AUTO, &one, 1);
  return e;
}
static int mv_run(const char *s, const char *t) {
  size_t sn = strlen(nm(ns, s, 1)), tn = strlen(nm(nt, t, 1));
  for (;;) {
    lfs_dir_t d;
    int did = 0, e = 0;
    if (lfs_dir_open(&L, &d, "/")) return LFS_ERR_IO;
    while (!e && lfs_dir_read(&L, &d, &inf) > 0) {
      if (inf.type != LFS_TYPE_REG || strncmp(inf.name, ns, sn)) continue;
      size_t rn = strlen(inf.name + sn);
      if (tn + rn + 1 > NCAP) { e = LFS_ERR_NAMETOOLONG; break; }
      memcpy(nd, nt, tn); memcpy(nd + tn, inf.name + sn, rn + 1);
      e = lfs_rename(&L, inf.name, nd);
      did = 1;
    }
    lfs_dir_close(&L, &d);
    if (e || !did) return e;
  }
}
static int page_run(const char *p);
static void changed(void) { gen_++; count_ok = used_ok = 0; IX.ok = 0; }
static int job_set(char op, const char *s, const char *t) {
  size_t sn = strlen(s) + 1, tn = t ? strlen(t) + 1 : 0;
  if (1 + sn + tn > sizeof job) return LFS_ERR_NAMETOOLONG;
  job[0] = op; memcpy(job + 1, s, sn);
  if (t) memcpy(job + 1 + sn, t, tn);
  return lfs_setattr(&L, "/", A_JOB, job, (lfs_size_t)(1 + sn + tn));
}
static int job_done(void) { return lfs_removeattr(&L, "/", A_JOB); }
static int io(int e) { return e == LFS_ERR_IO || e == LFS_ERR_CORRUPT; }
static int recover(void) {
  static char s[DC_PATH + 2], t[DC_PATH + 2];
  int e = lfs_fs_mkconsistent(&L);
  if (io(e)) return e;
  lfs_ssize_t n = lfs_getattr(&L, "/", A_JOB, job, sizeof job);
  if (n > 0) {
    size_t sn = 0;
    e = LFS_ERR_INVAL;
    if (n > 2 && n <= (lfs_ssize_t)sizeof job && !job[n - 1] && (sn = strlen(job + 1)) > 1 && sn <= DC_PATH) {
      memcpy(s, job + 1, sn + 1);
      if (job[0] == 'D' && (size_t)n == 2 + sn) e = page_run(s);
      else if (job[0] == 'M' && (size_t)n > 3 + sn && strlen(job + 2 + sn) == (size_t)n - 3 - sn && (size_t)n - 3 - sn <= DC_PATH) {
        memcpy(t, job + 2 + sn, (size_t)n - 2 - sn);
        e = mv_run(s, t);
      }
    }
    if (io(e) || io(e = job_done())) return e;
  }
  if (io(e = lfs_remove(&L, nm(na, TMP_PUT, 0))) || io(e = lfs_remove(&L, nm(na, TMP_CP, 0))) || io(e = lfs_remove(&L, TMP_WEB))) return e;
  if (has(nm(na, TMP_CP, 1)) && io(e = sweep_rm(nm(ns, TMP_CP, 1)))) return e;
  return 0;
}
static int up(int fresh) {
  uint8_t v = LAYOUT;
  if (lfs_mount(&L, &C)) return 0;
  if (fresh ? lfs_setattr(&L, "/", A_VER, &v, 1) != 0 : (lfs_getattr(&L, "/", A_VER, &v, 1) != 1 || v != LAYOUT)) { lfs_unmount(&L); return 0; }
  on_ = 1; owed = 0;
  IX.ok = 0;
  WB.ok = WB.seq_ok = 0;
  if (recover()) {
    lfs_unmount(&L);
    if (lfs_mount(&L, &C)) { on_ = 0; return 0; }
    owed = 1;
  }
  return 1;
}
int fl_mount(const dc_flash *f, uint32_t (*now)(void)) {
  if (!setup(f, now)) return 0;
  if (up(0)) return 1;
  F->release(bufs); bufs = 0;
  return 0;
}
int fl_format(const dc_flash *f, uint32_t (*now)(void)) {
  if (!setup(f, now)) return 0;
  if (!lfs_format(&L, &C) && up(1)) { gen_++; return 1; }
  F->release(bufs); bufs = 0;
  return 0;
}
int fl_on(void) { return on_; }
static void resync(int err) {
  if (!io(err)) return;
  drop_handles();
  lfs_unmount(&L);
  on_ = 0;
  if (!up(0)) { F->release(bufs); bufs = 0; }
}
static int ready(void) {
  if (!on_) return 0;
  if (!owed) return 1;
  int e = recover();
  if (!e) { owed = 0; changed(); return 1; }
  resync(e);
  return 0;
}

static int okpath(const char *p, int dir) {
  if (!p || p[0] != '/' || strchr(p, SEP)) return 0;
  size_t n = strlen(p);
  if (n > DC_PATH) return 0;
  if (n == 1) return dir;
  int parts = 0;
  for (const char *s = p + 1;;) {
    const char *e = strchr(s, '/');
    size_t l = e ? (size_t)(e - s) : strlen(s);
    if (!l) return dir && e == 0 && parts > 0;
    if ((l == 1 && s[0] == '.') || (l == 2 && s[0] == '.' && s[1] == '.') || (l >= 2 && s[0] == '.' && s[1] == '~')) return 0;
    if (++parts > FL_DEPTH) return 0;
    if (!e) return 1;
    s = e + 1;
  }
}
static int npath(const char *in, char *out, int *slash) {
  if (!okpath(in, 1)) return 0;
  size_t n = strlen(in);
  int s = n > 1 && in[n - 1] == '/';
  memcpy(out, in, n + 1);
  if (s) out[n - 1] = 0;
  if (slash) *slash = s;
  return 1;
}
static void parent_of(const char *p, char *out) {
  const char *e = strrchr(p, '/');
  size_t n = e > p ? (size_t)(e - p) : 1;
  memmove(out, p, n); out[n] = 0;
}
static int under(const char *p, const char *dir) {
  size_t n = strlen(dir);
  if (n == 1) return p[1] != 0;
  return !strncmp(p, dir, n) && p[n] == '/';
}
static uint32_t rd32(const uint8_t *b) { return b[0] | (uint32_t)b[1] << 8 | (uint32_t)b[2] << 16 | (uint32_t)b[3] << 24; }
static void wr32(uint8_t *b, uint32_t v) { b[0] = (uint8_t)v; b[1] = (uint8_t)(v >> 8); b[2] = (uint8_t)(v >> 16); b[3] = (uint8_t)(v >> 24); }
static void attr_get(const char *file, fattr *a) {
  memset(a, 0, sizeof *a);
  if (lfs_getattr(&L, nm(na, file, 0), A_DOC, a, sizeof *a) != (lfs_ssize_t)sizeof *a) memset(a, 0, sizeof *a);
}
static int resolve(const char *addr, char *out) {
  if (!on_ || !okpath(addr, 0)) return 0;
  int k = kind_of(addr);
  if (k == 1) { strcpy(out, addr); return 1; }
  if (k != 2) return 0;
  snprintf(out, PCAP, "%s/index.html", addr);
  return kind_of(out) == 1;
}
static void stale(const char *p, int tree) {
  for (fl_reader *r = readers; r; r = r->next)
    if (r->open && (!strcmp(r->path, p) || (tree && under(r->path, p)))) { lfs_file_close(&L, &r->f); r->open = 0; }
}
static int prune(char *dir) {
  uint8_t a;
  int e = 0;
  while (dir[1] && lfs_getattr(&L, nm(na, dir, 1), A_AUTO, &a, 1) == 1 && dir_empty(dir) && !(e = lfs_remove(&L, nm(na, dir, 1)))) parent_of(dir, dir);
  return e;
}
static uint32_t free_blocks(void) {
  if (!used_ok) { lfs_ssize_t u = lfs_fs_size(&L); used_ = u < 0 ? C.block_count : (uint32_t)u; used_ok = used_near = 1; }
  return used_ < C.block_count ? C.block_count - used_ : 0;
}
static uint32_t blocks(uint32_t len) { return len > FL_BLOCK / 8u ? (len + FL_BLOCK - 9u) / (FL_BLOCK - 8u) : 0; }
static void room_move(uint32_t was, uint32_t now) {
  if (used_ok || !used_near) return;
  used_ += blocks(now);
  used_ -= blocks(was) < used_ ? blocks(was) : used_;
}
void fl_room(uint32_t *size, uint32_t *room) {
  *size = *room = 0;
  if (!on_) return;
  if (!used_near) free_blocks();
  *size = C.block_count * FL_BLOCK;
  *room = used_ < C.block_count ? (C.block_count - used_) * FL_BLOCK : 0;
}

static uint32_t ix_size(const uint8_t *e) { return IX_HEAD + e[11]; }
static int ix_cmp(const char *a, const char *b) {
  for (a++, b++;; a++, b++) {
    uint8_t x = *a == '/' ? (uint8_t)SEP : (uint8_t)*a, y = *b == '/' ? (uint8_t)SEP : (uint8_t)*b;
    if (x == y) { if (!x) return 0; continue; }
    if (!x || !y) return x ? -1 : 1;
    return x < y ? -1 : 1;
  }
}
static int ix_page(const char *real, uint8_t flags) {
  const char *leaf = strrchr(real, '/');
  return (flags & FLAG_PAGE) && leaf && leaf > real && !strcmp(leaf + 1, "index.html");
}
static uint32_t ix_at(const char *real, int *hit) {
  uint32_t at = 0;
  int c = 1;
  while (at < IX.used && (c = ix_cmp((const char *)IX.b + at + IX_HEAD, real)) < 0) at += ix_size(IX.b + at);
  *hit = at < IX.used && !c;
  return at;
}
static uint32_t ix_len(const char *real) {
  int hit = 0;
  uint32_t at = IX.ok ? ix_at(real, &hit) : 0;
  return hit ? rd32(IX.b + at) : 0;
}
static void ix_del(const char *real) {
  int hit;
  uint32_t at = ix_at(real, &hit);
  if (!hit) return;
  uint32_t n = ix_size(IX.b + at);
  memmove(IX.b + at, IX.b + at + n, IX.used - at - n);
  IX.used -= n;
}
static struct { const char *real; uint32_t len, crc; uint8_t kind, gz, page; } D;
static void d_set(const char *real, uint32_t len, const fattr *a) {
  D.real = real; D.len = len; D.crc = rd32(a->crc); D.kind = a->kind; D.gz = a->gz; D.page = (uint8_t)ix_page(real, a->flags);
}
static int ix_put(void) {
  uint32_t pl = (uint32_t)strlen(D.real) + 1u, need = IX_HEAD + pl;
  if (pl > 255u) return 0;
  ix_del(D.real);
  if (IX.used + need > IX.cap) {
    uint32_t cap = IX.used + need + IX_FIRST;
    uint8_t *more = (uint8_t *)F->alloc(cap);
    if (!more) return 0;
    if (IX.b) { memcpy(more, IX.b, IX.used); F->release(IX.b); }
    IX.b = more; IX.cap = cap;
  }
  int hit;
  uint32_t at = ix_at(D.real, &hit);
  uint8_t *e = IX.b + at;
  memmove(e + need, e, IX.used - at);
  wr32(e, D.len); wr32(e + 4, D.crc);
  e[8] = D.kind; e[9] = D.gz; e[10] = D.page; e[11] = (uint8_t)pl;
  memcpy(e + IX_HEAD, D.real, pl);
  IX.used += need;
  return 1;
}
static int root_next(lfs_dir_t *dir) {
  fattr a;
  while (lfs_dir_read(&L, dir, &inf) > 0) {
    size_t l = strlen(inf.name);
    if (inf.type != LFS_TYPE_REG || !l || inf.name[l - 1] == SEP || (inf.name[0] == '.' && inf.name[1] == '~') || l + 2 > PCAP) continue;
    pw[0] = '/';
    for (size_t i = 0; i <= l; i++) pw[1 + i] = inf.name[i] == SEP ? '/' : inf.name[i];
    if (lfs_getattr(&L, inf.name, A_DOC, &a, sizeof a) != (lfs_ssize_t)sizeof a) memset(&a, 0, sizeof a);
    d_set(pw, inf.size, &a);
    return 1;
  }
  return 0;
}
static int ix_build(void) {
  lfs_dir_t d;
  int ok = 1;
  IX.used = 0; IX.ok = 0;
  if (!IX.b) {
    IX.b = (uint8_t *)F->alloc(IX_FIRST);
    if (!IX.b) return 0;
    IX.cap = IX_FIRST;
  }
  if (lfs_dir_open(&L, &d, "/")) return 0;
  while (ok && root_next(&d)) ok = ix_put();
  lfs_dir_close(&L, &d);
  return IX.ok = ok;
}
static int ix_each(uint32_t it, uint32_t cap) {
  for (uint32_t at = 0; at < IX.used; at += ix_size(IX.b + at)) {
    const uint8_t *e = IX.b + at;
    if ((uint32_t)e[11] - (e[10] ? 12u : 1u) >= cap || it--) continue;
    D.real = (const char *)e + IX_HEAD; D.len = rd32(e); D.crc = rd32(e + 4); D.kind = e[8]; D.gz = e[9]; D.page = e[10];
    return 1;
  }
  return 0;
}
static int give(dc_doc *d, char *path, uint32_t cap) {
  uint32_t pl = (uint32_t)strlen(D.real) - (D.page ? 11u : 0u);
  if (pl >= cap) return 0;
  memcpy(path, D.real, pl);
  path[pl] = 0;
  d->at = d->data = 0; d->len = D.len; d->crc = D.crc; d->kind = D.kind; d->gz = D.gz;
  return 1;
}
static int ix_ready(void) { return IX.ok || ix_build(); }
static const uint8_t *ix_doc(const char *addr, char *out) {
  int hit;
  size_t n = strlen(addr);
  uint32_t at = ix_at(addr, &hit);
  if (hit) { memcpy(out, addr, n + 1); return IX.b + at; }
  if (n + 12u > PCAP) return 0;
  memcpy(out, addr, n);
  memcpy(out + n, "/index.html", 12);
  at = ix_at(out, &hit);
  return hit ? IX.b + at : 0;
}
int fl_find(const char *path, dc_doc *d) {
  if (!on_ || !okpath(path, 0)) return 0;
  if (ix_ready()) {
    const uint8_t *e = ix_doc(path, pa);
    if (!e) return 0;
    d->at = d->data = 0; d->len = rd32(e); d->crc = rd32(e + 4); d->kind = e[8]; d->gz = e[9];
    return 1;
  }
  fattr a;
  if (!resolve(path, pa)) return 0;
  attr_get(pa, &a);
  d->at = d->data = 0; d->len = inf.size; d->crc = rd32(a.crc); d->kind = a.kind; d->gz = a.gz;
  return 1;
}
static int walk_start(void) {
  walk_stop();
  if (lfs_dir_open(&L, &E.d, "/")) return 0;
  E.live = 1; E.gen = gen_; E.pos = 0;
  return 1;
}
int fl_each(uint32_t *it, dc_doc *d, char *path, uint32_t cap) {
  if (!on_) return 0;
  if (IX.ok || (!*it && ix_build())) {
    if (!ix_each(*it, cap)) return 0;
    give(d, path, cap);
  } else {
    if (!E.live || E.gen != gen_ || E.pos != *it) {
      if (!walk_start()) return 0;
      for (; E.pos < *it; E.pos++) if (!root_next(&E.d)) { walk_stop(); return 0; }
    }
    do { if (!root_next(&E.d)) { walk_stop(); return 0; } } while (!give(d, path, cap));
    E.pos++;
  }
  (*it)++;
  return 1;
}
int fl_begin(const char *path, uint32_t len, uint32_t kind, uint32_t gz) {
  if (!on_) return DC_FULL;
  if (W.on) return DC_BUSY;
  if (!ready()) return DC_FULL;
  if (!okpath(path, 0) || kind > 255) return DC_BAD;
  if (len / (FL_BLOCK - 8u) + 2u > free_blocks()) return DC_FULL;
  walk_stop();
  int e = lfs_remove(&L, nm(na, TMP_PUT, 0));
  memset(&W.fc, 0, sizeof W.fc);
  W.fc.buffer = W.buf;
  if (!io(e)) e = lfs_file_opencfg(&L, &W.f, na, LFS_O_WRONLY | LFS_O_CREAT | LFS_O_TRUNC, &W.fc);
  if (e) { resync(e); return DC_FULL; }
  strcpy(W.path, path);
  W.left = W.len = len; W.crc = 0xFFFFFFFFu; W.kind = (uint8_t)kind; W.gz = gz ? 1 : 0; W.bad = 0; W.on = 1;
  used_ok = 0;
  return DC_OK;
}
int fl_write(const uint8_t *p, uint32_t n) {
  if (!on_ || !W.on || W.bad) return 0;
  if (n > W.left) { W.bad = 1; return 0; }
  lfs_ssize_t w = lfs_file_write(&L, &W.f, p, n);
  if (w != (lfs_ssize_t)n) { W.bad = 1; if (w < 0) resync((int)w); return 0; }
  W.crc = lfs_crc(W.crc, p, n);
  W.left -= n;
  return 1;
}
void fl_abort(void) {
  if (!on_ || !W.on) { W.on = 0; return; }
  W.on = 0;
  int e = lfs_file_close(&L, &W.f);
  if (!io(e)) e = lfs_remove(&L, nm(na, TMP_PUT, 0));
  resync(e);
  used_ok = 0;
}
static int page_run(const char *p) {
  fattr a;
  int e;
  if (lfs_stat(&L, nm(na, p, 0), &inf)) return 0;
  IX.ok = 0;
  attr_get(p, &a);
  a.flags |= FLAG_PAGE;
  if ((e = lfs_setattr(&L, nm(na, p, 0), A_DOC, &a, sizeof a)) || (e = mk_dir(p, 1))) return e;
  stale(p, 0);
  snprintf(pb, PCAP, "%s/index.html", p);
  return lfs_rename(&L, nm(na, p, 0), nm(nb, pb, 0));
}
static int to_dir(const char *p) {
  int e = job_set('D', p, 0);
  if (!e) e = page_run(p);
  if (!e) e = job_done();
  return e;
}
static int make_parents(const char *path) {
  int e;
  strcpy(pc, path);
  for (char *s = strchr(pc + 1, '/'); s; s = strchr(s + 1, '/')) {
    *s = 0;
    int k = kind_of(pc);
    e = k == 1 ? to_dir(pc) : !k ? mk_dir(pc, 1) : 0;
    *s = '/';
    if (e) return e;
  }
  return 0;
}
int fl_end(void) {
  fattr a;
  if (!on_ || !W.on) return 0;
  W.on = 0;
  int e = lfs_file_close(&L, &W.f);
  if (e || W.bad || W.left) { if (!io(e)) e = lfs_remove(&L, nm(na, TMP_PUT, 0)); resync(e); used_ok = 0; return 0; }
  memset(&a, 0, sizeof a);
  a.kind = W.kind; a.gz = W.gz;
  wr32(a.crc, ~W.crc); wr32(a.time, NOW ? NOW() : 0);
  if (!(e = make_parents(W.path))) {
    int k = kind_of(W.path);
    if (k == 2) { snprintf(pa, PCAP, "%s/index.html", W.path); a.flags |= FLAG_PAGE; } else strcpy(pa, W.path);
    if (!(e = lfs_setattr(&L, nm(na, TMP_PUT, 0), A_DOC, &a, sizeof a))) {
      stale(pa, 0);
      e = lfs_rename(&L, na, nm(nb, pa, 0));
    }
  }
  int keep = IX.ok;
  uint32_t was = e ? 0 : ix_len(pa);
  changed();
  if (e) { if (!io(e)) e = lfs_remove(&L, nm(na, TMP_PUT, 0)); resync(e); return 0; }
  room_move(was, W.len);
  if (keep) { d_set(pa, W.len, &a); IX.ok = ix_put(); }
  return 1;
}
static int doc_remove(char *file) {
  walk_stop();
  stale(file, 0);
  int e = lfs_remove(&L, nm(na, file, 0));
  if (e) { resync(e); return 0; }
  int keep = IX.ok;
  uint32_t was = ix_len(file);
  if (keep) ix_del(file);
  parent_of(file, file);
  e = prune(file);
  resync(e);
  changed();
  room_move(was, 0);
  if (keep && !e) IX.ok = 1;
  return 1;
}
int fl_delete(const char *path) {
  if (!ready() || !resolve(path, pa)) return 0;
  return doc_remove(pa);
}
void fl_stat(uint32_t *size, uint32_t *used, uint32_t *live, uint32_t *count) {
  *size = *used = *live = *count = 0;
  if (!on_) return;
  if (!count_ok) {
    dc_doc d;
    for (count_ = 0; fl_each(&count_, &d, pc, PCAP);) {}
    count_ok = 1;
  }
  *size = C.block_count * FL_BLOCK;
  *used = *live = (C.block_count - free_blocks()) * FL_BLOCK;
  *count = count_;
}
uint32_t fl_gen(void) { return gen_; }

fl_reader *fl_open(const char *path) {
  if (!on_ || !okpath(path, 0)) return 0;
  if (ix_ready() ? !ix_doc(path, pa) : !resolve(path, pa)) return 0;
  fl_reader *r = (fl_reader *)F->alloc(sizeof *r);
  if (!r) return 0;
  memset(&r->fc, 0, sizeof r->fc);
  r->fc.buffer = r->buf;
  if (strlen(pa) >= sizeof r->path || lfs_file_opencfg(&L, &r->f, nm(na, pa, 0), LFS_O_RDONLY, &r->fc)) { F->release(r); return 0; }
  strcpy(r->path, pa);
  r->open = 1; r->next = readers; readers = r;
  return r;
}
uint32_t fl_read(fl_reader *r, void *dst, uint32_t n) {
  if (!on_ || !r || !r->open) return 0;
  lfs_ssize_t k = lfs_file_read(&L, &r->f, dst, n);
  return k > 0 ? (uint32_t)k : 0;
}
void fl_close(fl_reader *r) {
  if (!r) return;
  if (on_ && r->open) lfs_file_close(&L, &r->f);
  for (fl_reader **p = &readers; *p; p = &(*p)->next) if (*p == r) { *p = r->next; break; }
  if (F) F->release(r);
}

typedef char pre_same[sizeof WEB_PRE == sizeof AVA_PRE ? 1 : -1];
static const char *sname(const char *pre, const char *name) {
  size_t l = name ? strlen(name) : 0;
  if (!l || l > WEB_NAME || strchr(name, '/') || strchr(name, SEP)) return 0;
  memcpy(nw, pre, sizeof WEB_PRE - 1u);
  memcpy(nw + sizeof WEB_PRE - 1u, name, l + 1u);
  return nw;
}
static const char *wname(const char *name) { return sname(WEB_PRE, name); }
static const char *web_next(lfs_dir_t *d) {
  while (lfs_dir_read(&L, d, &inf) > 0) {
    const char *leaf = inf.name + sizeof WEB_PRE - 1u;
    if (inf.type != LFS_TYPE_REG || strncmp(inf.name, WEB_PRE, sizeof WEB_PRE - 1u) || !*leaf || strlen(leaf) > WEB_NAME) continue;
    return leaf;
  }
  return 0;
}
static void web_scan(void) {
  lfs_dir_t d;
  const char *leaf;
  WB.n = 0; WB.over = 0; WB.ok = 1;
  if (lfs_dir_open(&L, &d, "/")) return;
  while ((leaf = web_next(&d))) {
    if (WB.n == WEB_TAB) { WB.over = 1; break; }
    strcpy(WB.t[WB.n].name, leaf);
    WB.t[WB.n++].len = inf.size;
  }
  lfs_dir_close(&L, &d);
}
int fl_web_len(const char *name, uint32_t *len) {
  if (len) *len = 0;
  if (!on_ || !wname(name)) return 0;
  if (!WB.ok) web_scan();
  inf.type = 0;
  for (uint32_t i = 0; i < WB.n; i++) if (!strcmp(WB.t[i].name, name)) { inf.type = LFS_TYPE_REG; inf.size = WB.t[i].len; }
  if (inf.type != LFS_TYPE_REG && (!WB.over || lfs_stat(&L, nw, &inf) || inf.type != LFS_TYPE_REG)) return 0;
  if (len) *len = inf.size;
  return 1;
}
static uint32_t srv_read(void *dst, uint32_t cap) {
  lfs_file_t f;
  struct lfs_file_config fc;
  uint8_t *buf = (uint8_t *)F->alloc(CACHE);
  if (!buf) return 0;
  memset(&fc, 0, sizeof fc);
  fc.buffer = buf;
  lfs_ssize_t k = 0;
  if (!lfs_file_opencfg(&L, &f, nw, LFS_O_RDONLY, &fc)) {
    k = lfs_file_read(&L, &f, dst, cap);
    lfs_file_close(&L, &f);
  }
  F->release(buf);
  return k > 0 ? (uint32_t)k : 0;
}
uint32_t fl_web_read(const char *name, void *dst, uint32_t cap) { return on_ && cap && wname(name) ? srv_read(dst, cap) : 0; }
uint32_t fl_web_seq(void) {
  uint8_t b[4];
  if (!on_) return 0;
  if (!WB.seq_ok) { WB.seq = lfs_getattr(&L, "/", A_WEB, b, 4) == 4 ? rd32(b) : 0; WB.seq_ok = 1; }
  return WB.seq;
}
static int web_bump(void) {
  uint8_t b[4];
  wr32(b, fl_web_seq() + 1u);
  int e = lfs_setattr(&L, "/", A_WEB, b, 4);
  if (!e) WB.seq++;
  return e;
}
static int srv_put(const uint8_t *data, uint32_t len, int (*mark)(void)) {
  lfs_file_t f;
  struct lfs_file_config fc;
  int e;
  if (!data) {
    if (lfs_stat(&L, nw, &inf)) return 1;
    walk_stop();
    used_ok = 0;
    e = mark ? mark() : 0;
    if (!e) e = lfs_remove(&L, nw);
    if (e) { resync(e); return 0; }
    return 1;
  }
  if (len / (FL_BLOCK - 8u) + 2u > free_blocks()) return 0;
  uint8_t *buf = (uint8_t *)F->alloc(CACHE);
  if (!buf) return 0;
  walk_stop();
  used_ok = 0;
  e = lfs_remove(&L, TMP_WEB);
  memset(&fc, 0, sizeof fc);
  fc.buffer = buf;
  if (!io(e) && !(e = lfs_file_opencfg(&L, &f, TMP_WEB, LFS_O_WRONLY | LFS_O_CREAT | LFS_O_TRUNC, &fc))) {
    lfs_ssize_t w = len ? lfs_file_write(&L, &f, data, len) : 0;
    e = lfs_file_close(&L, &f);
    if (w != (lfs_ssize_t)len) e = w < 0 ? (int)w : LFS_ERR_NOSPC;
    else if (!e && mark) e = mark();
    if (!e) e = lfs_rename(&L, TMP_WEB, nw);
    if (e && !io(e)) { int e2 = lfs_remove(&L, TMP_WEB); if (io(e2)) e = e2; }
  }
  F->release(buf);
  if (e) { resync(e); return 0; }
  return 1;
}
int fl_web_put(const char *name, const uint8_t *data, uint32_t len) {
  if (!wname(name) || len > WEB_MAX || !ready()) return 0;
  WB.ok = 0;
  return srv_put(data, len, web_bump);
}
int fl_web_each(uint32_t *it, char *name, uint32_t cap, uint32_t *len) {
  if (!on_) return 0;
  if (!WB.ok) web_scan();
  if (*it < WB.n) {
    size_t l = strlen(WB.t[*it].name);
    if (l >= cap) return 0;
    memcpy(name, WB.t[*it].name, l + 1u);
    *len = WB.t[*it].len;
    (*it)++;
    return 1;
  }
  if (!WB.over) return 0;
  lfs_dir_t d;
  uint32_t i = 0;
  int hit = 0;
  const char *leaf;
  if (lfs_dir_open(&L, &d, "/")) return 0;
  while (!hit && (leaf = web_next(&d))) {
    if (i++ < *it || strlen(leaf) >= cap) continue;
    strcpy(name, leaf);
    *len = inf.size;
    hit = 1;
  }
  lfs_dir_close(&L, &d);
  if (hit) (*it)++;
  return hit;
}
uint32_t fl_web_used(void) {
  uint32_t it = 0, len, sum = 0;
  char name[WEB_NAME + 1u];
  while (fl_web_each(&it, name, sizeof name, &len)) sum += len;
  return sum;
}

int fl_ava_put(const char *name, const uint8_t *data, uint32_t len) {
  if (!sname(AVA_PRE, name) || (data && !len) || !ready()) return 0;
  return srv_put(data, len, 0);
}
uint32_t fl_ava_read(const char *name, void *dst, uint32_t cap) { return on_ && cap && sname(AVA_PRE, name) ? srv_read(dst, cap) : 0; }

const char *dav_allow(void) { return "OPTIONS, GET, HEAD, PUT, DELETE, PROPFIND, MKCOL, COPY, MOVE, LOCK, UNLOCK"; }
int dav_kind(const char *path) {
  if (!on_ || !npath(path, pa, 0)) return 0;
  return kind_of(pa);
}
int dav_mkcol(const char *path) {
  if (!on_) return 507;
  if (!npath(path, pa, 0)) return 400;
  if (kind_of(pa)) return 405;
  parent_of(pa, pb);
  if (kind_of(pb) != 2) return 409;
  if (!ready()) return 507;
  walk_stop();
  int e = mk_dir(pa, 0);
  if (e) { resync(e); return 507; }
  changed();
  return 201;
}
int dav_delete(const char *path) {
  int slash;
  if (!npath(path, pa, &slash)) return 400;
  if (!on_) return 404;
  if (!pa[1]) return 403;
  int k = kind_of(pa);
  if (!k || (k == 1 && slash)) return 404;
  if (!ready()) return 507;
  if (k == 1) return doc_remove(pa) ? 204 : 404;
  if (!slash) {
    size_t n = strlen(pa);
    snprintf(pa + n, PCAP - n, "/index.html");
    if (kind_of(pa) == 1) return doc_remove(pa) ? 204 : 404;
    pa[n] = 0;
  }
  walk_stop();
  stale(pa, 1);
  int e = rm_tree(pa);
  changed();
  if (e) { resync(e); return 404; }
  free_blocks();
  return 204;
}
static int copy_file(const char *src, const char *dst) {
  fattr a;
  lfs_file_t in, out;
  struct lfs_file_config ci, co;
  uint8_t *m = (uint8_t *)F->alloc(2u * CACHE + 256u);
  if (!m) return LFS_ERR_NOMEM;
  memset(&ci, 0, sizeof ci); memset(&co, 0, sizeof co);
  ci.buffer = m; co.buffer = m + CACHE;
  int e = lfs_file_opencfg(&L, &in, src, LFS_O_RDONLY, &ci);
  if (!e) {
    e = lfs_file_opencfg(&L, &out, dst, LFS_O_WRONLY | LFS_O_CREAT | LFS_O_TRUNC, &co);
    if (!e) {
      for (lfs_ssize_t n; !e && (n = lfs_file_read(&L, &in, m + 2u * CACHE, 256)) != 0;) {
        if (n < 0) e = (int)n;
        else { lfs_ssize_t w = lfs_file_write(&L, &out, m + 2u * CACHE, (lfs_size_t)n); if (w != n) e = w < 0 ? (int)w : LFS_ERR_NOSPC; }
      }
      int c = lfs_file_close(&L, &out);
      if (!e) e = c;
    }
    lfs_file_close(&L, &in);
  }
  F->release(m);
  if (e) return e;
  if (lfs_getattr(&L, src, A_DOC, &a, sizeof a) == (lfs_ssize_t)sizeof a) e = lfs_setattr(&L, dst, A_DOC, &a, sizeof a);
  return e;
}
static int copy_tree(const char *s, const char *t) {
  int e = mk_dir(t, 0);
  size_t sn = strlen(nm(ns, s, 1)), tn = strlen(nm(nt, t, 1));
  while (!e) {
    lfs_dir_t d;
    int did = 0;
    if (lfs_dir_open(&L, &d, "/")) return LFS_ERR_IO;
    while (!e && lfs_dir_read(&L, &d, &inf) > 0) {
      if (inf.type != LFS_TYPE_REG || strncmp(inf.name, ns, sn) || !inf.name[sn]) continue;
      size_t rn = strlen(inf.name + sn);
      if (tn + rn + 1 > NCAP) { e = LFS_ERR_NAMETOOLONG; break; }
      memcpy(nd, nt, tn); memcpy(nd + tn, inf.name + sn, rn + 1);
      if (has(nd)) continue;
      if (inf.name[sn + rn - 1] == SEP) e = mk_name(nd);
      else { memcpy(nb, inf.name, sn + rn + 1); e = copy_file(nb, nd); }
      did = 1;
    }
    lfs_dir_close(&L, &d);
    if (!did) break;
  }
  return e;
}
static int fits(const char *s, const char *t) {
  lfs_dir_t d;
  int ok = 1;
  size_t sn = strlen(nm(ns, s, 1)), tn = strlen(nm(nt, t, 1));
  if (lfs_dir_open(&L, &d, "/")) return 0;
  while (ok && lfs_dir_read(&L, &d, &inf) > 0) {
    if (inf.type != LFS_TYPE_REG || strncmp(inf.name, ns, sn)) continue;
    size_t rn = strlen(inf.name + sn);
    if (rn && inf.name[sn + rn - 1] == SEP) rn--;
    ok = tn + rn + 1 <= DC_PATH;
  }
  lfs_dir_close(&L, &d);
  return ok;
}
static int cp_clear(void) {
  int e = lfs_remove(&L, nm(na, TMP_CP, 0));
  if (!io(e)) e = sweep_rm(nm(ns, TMP_CP, 1));
  return io(e) ? e : 0;
}
int dav_transfer(const char *src, const char *dst, int move, int over) {
  static char s[PCAP], t[PCAP];
  int sslash, e = 0;
  if (!npath(src, s, &sslash) || !npath(dst, t, 0)) return 400;
  if (!on_) return 404;
  if (!s[1] || !t[1]) return 403;
  int ks = kind_of(s);
  if (!ks || (ks == 1 && sslash)) return 404;
  if (!strcmp(s, t) || under(t, s) || under(s, t)) return 403;
  parent_of(t, pb);
  if (kind_of(pb) != 2) return 409;
  int kd = kind_of(t);
  if (kd && !over) return 412;
  if (ks == 2 && !fits(s, t)) return 400;
  if (!ready()) return 507;
  walk_stop();
  if (!move) {
    if (!(e = cp_clear())) e = ks == 1 ? copy_file(nm(na, s, 0), nm(nb, TMP_CP, 0)) : copy_tree(s, TMP_CP);
    if (e) { if (!io(e)) e = cp_clear(); resync(e); changed(); return 507; }
  } else stale(s, 1);
  if (kd) {
    stale(t, 1);
    if (kd == 2 || ks == 2) e = rm_tree(t);
  }
  const char *from = move ? s : TMP_CP;
  if (!e && ks == 1) e = lfs_rename(&L, nm(na, from, 0), nm(nb, t, 0));
  if (!e && ks == 2 && !(e = job_set('M', from, t)) && !(e = mv_run(from, t))) e = job_done();
  changed();
  if (e) { resync(e); return 507; }
  if (!move || kd) free_blocks();
  return kd ? 204 : 201;
}
static int hexv(char c) { return c >= '0' && c <= '9' ? c - '0' : c >= 'a' && c <= 'f' ? c - 'a' + 10 : c >= 'A' && c <= 'F' ? c - 'A' + 10 : -1; }
int dav_dest(const char *hdr, char *out, uint32_t cap) {
  if (!hdr || !cap) return 0;
  const char *p = strstr(hdr, "://");
  if (p) { p = strchr(p + 3, '/'); if (!p) return 0; } else p = hdr;
  uint32_t n = 0;
  for (; *p; p++) {
    int c = (unsigned char)*p;
    if (c == '%') {
      int a = hexv(p[1]), b = a < 0 ? -1 : hexv(p[2]);
      if (b < 0 || !(c = a * 16 + b)) return 0;
      p += 2;
    }
    if (n + 1 >= cap) return 0;
    out[n++] = (char)c;
  }
  out[n] = 0;
  return okpath(out, 1);
}
static uint32_t enc(const char *p, int slash, char *out, uint32_t cap) {
  static const char hex[] = "0123456789ABCDEF";
  uint32_t n = 0;
  for (; *p; p++) {
    unsigned char c = (unsigned char)*p;
    int plain = (c >= '0' && c <= '9') || (c >= 'A' && c <= 'Z') || (c >= 'a' && c <= 'z') || c == '-' || c == '.' || c == '_' || c == '~' || c == '/';
    if (n + (plain ? 1u : 3u) + 2u > cap) return 0;
    if (plain) out[n++] = (char)c; else { out[n++] = '%'; out[n++] = hex[c >> 4]; out[n++] = hex[c & 15]; }
  }
  if (slash && (!n || out[n - 1] != '/')) out[n++] = '/';
  out[n] = 0;
  return n;
}
static uint32_t rfc1123(uint32_t t, char *out, uint32_t cap) {
  static const char wd[] = "ThuFriSatSunMonTueWed", mo[] = "JanFebMarAprMayJunJulAugSepOctNovDec";
  uint32_t days = t / 86400u, s = t % 86400u, z = days + 719468u, era = z / 146097u, doe = z - era * 146097u;
  uint32_t yoe = (doe - doe / 1460u + doe / 36524u - doe / 146096u) / 365u, doy = doe - (365u * yoe + yoe / 4u - yoe / 100u);
  uint32_t mp = (5u * doy + 2u) / 153u, d = doy - (153u * mp + 2u) / 5u + 1u, m = mp < 10u ? mp + 3u : mp - 9u, y = yoe + era * 400u + (m <= 2u);
  return (uint32_t)snprintf(out, cap, "%.3s, %02u %.3s %04u %02u:%02u:%02u GMT", wd + days % 7u * 3u, (unsigned)d, mo + (m - 1u) * 3u, (unsigned)y,
                            (unsigned)(s / 3600u), (unsigned)(s / 60u % 60u), (unsigned)(s % 60u));
}
static uint32_t element(const char *p, int dir, uint32_t len, char *out, uint32_t cap) {
  static char href[3u * PCAP / 2u];
  char more[160] = "";
  fattr a;
  if (!enc(p, dir, href, sizeof href)) return 0;
  if (!dir) {
    attr_get(p, &a);
    int n = snprintf(more, sizeof more, "<D:getcontentlength>%u</D:getcontentlength><D:getetag>\"%08x\"</D:getetag>", (unsigned)len, (unsigned)rd32(a.crc));
    if (rd32(a.time)) {
      char when[40];
      rfc1123(rd32(a.time), when, sizeof when);
      snprintf(more + n, sizeof more - (size_t)n, "<D:getlastmodified>%s</D:getlastmodified>", when);
    }
  }
  int n = snprintf(out, cap, "<D:response><D:href>%s</D:href><D:propstat><D:prop><D:resourcetype>%s</D:resourcetype>%s</D:prop>"
                   "<D:status>HTTP/1.1 200 OK</D:status></D:propstat></D:response>", href, dir ? "<D:collection/>" : "", more);
  return n > 0 && (uint32_t)n < cap ? (uint32_t)n : 0;
}
uint32_t dav_list(const char *path, int depth, dav_walk *w, char *out, uint32_t cap) {
  static const char head[] = "<?xml version=\"1.0\" encoding=\"utf-8\"?><D:multistatus xmlns:D=\"DAV:\">", tail[] = "</D:multistatus>";
  static char dir[PCAP], el[FL_CHUNK];
  uint32_t n = 0;
  if (!on_ || cap < FL_CHUNK || w->st > 2 || !npath(path, dir, 0)) return 0;
  int k = kind_of(dir);
  if (!k) return 0;
  uint32_t flen = k == 1 ? inf.size : 0;
  if (w->st == 0) {
    memcpy(out, head, sizeof head - 1); n = sizeof head - 1;
    n += element(dir, k == 2, flen, out + n, cap - n);
    w->st = (k == 2 && depth > 0) ? 1 : 2;
    w->it = 0;
  }
  if (w->st == 1) {
    lfs_dir_t d;
    uint32_t i = 0;
    if (lfs_dir_open(&L, &d, "/")) w->st = 2;
    else {
      size_t dn = dir[1] ? strlen(dir) : 0, pn = strlen(nm(ns, dir, 1));
      for (;;) {
        if (lfs_dir_read(&L, &d, &inf) <= 0) { w->st = 2; break; }
        if (inf.type != LFS_TYPE_REG || strncmp(inf.name, ns, pn) || !inf.name[pn]) continue;
        const char *leaf = inf.name + pn, *sep = strchr(leaf, SEP);
        int isdir = sep != 0;
        if ((sep && sep[1]) || (!pn && leaf[0] == '.' && leaf[1] == '~')) continue;
        if (i++ < w->it) continue;
        uint32_t l = 0;
        size_t ln = strlen(leaf) - (size_t)isdir;
        if (dn + 2 + ln <= PCAP) {
          uint32_t len = inf.size;
          dir[dn] = '/'; memcpy(dir + dn + 1, leaf, ln); dir[dn + 1 + ln] = 0;
          l = element(dir, isdir, len, el, sizeof el);
          dir[dn] = 0;
          if (!dn) { dir[0] = '/'; dir[1] = 0; }
        }
        if (l && n + l > cap) break;
        if (l) { memcpy(out + n, el, l); n += l; }
        w->it++;
      }
      lfs_dir_close(&L, &d);
    }
  }
  if (w->st == 2 && n + sizeof tail - 1 <= cap) { memcpy(out + n, tail, sizeof tail - 1); n += sizeof tail - 1; w->st = 3; }
  return n;
}
uint32_t dav_lock(const char *path, char *out, uint32_t cap) {
  (void)path;
  int n = snprintf(out, cap, "<?xml version=\"1.0\" encoding=\"utf-8\"?><D:prop xmlns:D=\"DAV:\"><D:lockdiscovery><D:activelock>"
                   "<D:locktype><D:write/></D:locktype><D:lockscope><D:exclusive/></D:lockscope><D:depth>0</D:depth>"
                   "<D:timeout>Second-3600</D:timeout><D:locktoken><D:href>opaquelocktoken:sota-files</D:href></D:locktoken>"
                   "</D:activelock></D:lockdiscovery></D:prop>");
  return n > 0 && (uint32_t)n < cap ? (uint32_t)n : 0;
}
