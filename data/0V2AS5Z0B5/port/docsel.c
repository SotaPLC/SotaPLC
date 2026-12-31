// Storage of web documents: file system or log.
#include "docsel.h"
#include "files.h"
#include "journal.h"

static const dc_flash *F;
static uint32_t (*NOW)(void);
static int lfs_;
static uint32_t base;

int docs_files(void) { return lfs_; }
void docs_clock(uint32_t (*now)(void)) { NOW = now; }

static void to_files(void) {
  uint32_t size, used, live, count;
  if (!F || jr_busy()) return;
  jr_stat(&size, &used, &live, &count);
  if (count) return;
  uint32_t g = jr_gen();
  if (fl_format(F, NOW)) { lfs_ = 1; base = g + 1u - fl_gen(); return; }
  jr_init(F);
}
void dc_init(const dc_flash *f) {
  F = f; lfs_ = 0; base = 0;
  if (fl_mount(f, NOW)) { lfs_ = 1; return; }
  jr_init(f);
  to_files();
}
int dc_find(const char *path, dc_doc *d) { return lfs_ ? fl_find(path, d) : jr_find(path, d); }
int dc_each(uint32_t *it, dc_doc *d, char *path, uint32_t cap) { return lfs_ ? fl_each(it, d, path, cap) : jr_each(it, d, path, cap); }
int dc_begin(const char *path, uint32_t len, uint32_t kind, uint32_t gz) { return lfs_ ? fl_begin(path, len, kind, gz) : jr_begin(path, len, kind, gz); }
int dc_write(const uint8_t *p, uint32_t n) { return lfs_ ? fl_write(p, n) : jr_write(p, n); }
int dc_end(void) { return lfs_ ? fl_end() : jr_end(); }
void dc_abort(void) { if (lfs_) fl_abort(); else jr_abort(); }
int dc_delete(const char *path) {
  if (lfs_) return fl_delete(path);
  int r = jr_delete(path);
  if (r > 0) to_files();
  return r;
}
int dc_compact(void) { return lfs_ ? 0 : jr_compact(); }
int dc_step(void) { return lfs_ ? 0 : jr_step(); }
int dc_busy(void) { return lfs_ ? 0 : jr_busy(); }
void dc_stat(uint32_t *size, uint32_t *used, uint32_t *live, uint32_t *count) { if (lfs_) fl_stat(size, used, live, count); else jr_stat(size, used, live, count); }
void docs_room(uint32_t *size, uint32_t *room) {
  uint32_t used, live, count;
  if (lfs_) { fl_room(size, room); return; }
  jr_stat(size, &used, &live, &count);
  *room = *size > live ? *size - live : 0;
}
uint32_t dc_gen(void) { return lfs_ ? base + fl_gen() : jr_gen(); }
