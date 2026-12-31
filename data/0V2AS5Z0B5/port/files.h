// Files and WebDAV: interface.
#pragma once
#include "docs.h"
#ifdef __cplusplus
extern "C" {
#endif

#define FL_BLOCK 4096u
#define FL_MIN_BLOCKS 128u
#define FL_CHUNK 768u

int fl_mount(const dc_flash *f, uint32_t (*now)(void));
int fl_format(const dc_flash *f, uint32_t (*now)(void));
int fl_on(void);
void fl_off(void);

int fl_find(const char *path, dc_doc *d);
int fl_each(uint32_t *it, dc_doc *d, char *path, uint32_t cap);
int fl_begin(const char *path, uint32_t len, uint32_t kind, uint32_t gz);
static inline int dav_put_refusal(int r) { return r == DC_BUSY || r == DC_WAIT ? 503 : r == DC_BAD ? 400 : 507; }
int fl_write(const uint8_t *p, uint32_t n);
int fl_end(void);
void fl_abort(void);
int fl_delete(const char *path);
void fl_stat(uint32_t *size, uint32_t *used, uint32_t *live, uint32_t *count);
void fl_room(uint32_t *size, uint32_t *room);
uint32_t fl_gen(void);

typedef struct fl_reader fl_reader;
fl_reader *fl_open(const char *path);
uint32_t fl_read(fl_reader *r, void *dst, uint32_t n);
void fl_close(fl_reader *r);

int fl_web_len(const char *name, uint32_t *len);
uint32_t fl_web_read(const char *name, void *dst, uint32_t cap);
int fl_web_put(const char *name, const uint8_t *data, uint32_t len);
int fl_web_each(uint32_t *it, char *name, uint32_t cap, uint32_t *len);
uint32_t fl_web_seq(void);
uint32_t fl_web_used(void);

int fl_ava_put(const char *name, const uint8_t *data, uint32_t len);
uint32_t fl_ava_read(const char *name, void *dst, uint32_t cap);

typedef struct { uint32_t it; uint8_t st; } dav_walk;
const char *dav_allow(void);
int dav_kind(const char *path);
uint32_t dav_list(const char *path, int depth, dav_walk *w, char *out, uint32_t cap);
int dav_mkcol(const char *path);
int dav_delete(const char *path);
int dav_transfer(const char *src, const char *dst, int move, int over);
int dav_dest(const char *hdr, char *out, uint32_t cap);
uint32_t dav_lock(const char *path, char *out, uint32_t cap);

#ifdef __cplusplus
}
#endif
