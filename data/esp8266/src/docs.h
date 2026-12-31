// Web documents: interface.
#pragma once
#include <stdint.h>
#ifdef __cplusplus
extern "C" {
#endif

#define DC_SECT 4096u
#define DC_PATH 127u

typedef struct {
  uint32_t size;
  void (*read)(uint32_t off, void *dst, uint32_t n);
  int (*write)(uint32_t off, const void *src, uint32_t n);
  int (*erase)(uint32_t off);
  void *(*alloc)(uint32_t n);
  void (*release)(void *p);
} dc_flash;

typedef struct {
  uint32_t at;
  uint32_t data;
  uint32_t len, crc;
  uint8_t kind, gz;
} dc_doc;

enum { DC_OK = 0, DC_BUSY, DC_WAIT, DC_RECLAIM, DC_FULL, DC_BAD };

void dc_init(const dc_flash *f);
int dc_find(const char *path, dc_doc *d);
int dc_each(uint32_t *it, dc_doc *d, char *path, uint32_t cap);

int dc_begin(const char *path, uint32_t len, uint32_t kind, uint32_t gz);
int dc_write(const uint8_t *p, uint32_t n);
int dc_end(void);
void dc_abort(void);
int dc_delete(const char *path);

int dc_compact(void);
int dc_step(void);
int dc_busy(void);
void dc_stat(uint32_t *size, uint32_t *used, uint32_t *live, uint32_t *count);
uint32_t dc_gen(void);

#ifdef __cplusplus
}
#endif
