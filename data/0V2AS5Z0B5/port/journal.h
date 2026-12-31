// The document log: names.
#pragma once
#include "docs.h"
#ifdef __cplusplus
extern "C" {
#endif
void jr_init(const dc_flash *f);
int jr_find(const char *path, dc_doc *d);
int jr_each(uint32_t *it, dc_doc *d, char *path, uint32_t cap);
int jr_begin(const char *path, uint32_t len, uint32_t kind, uint32_t gz);
int jr_write(const uint8_t *p, uint32_t n);
int jr_end(void);
void jr_abort(void);
int jr_delete(const char *path);
int jr_compact(void);
int jr_step(void);
int jr_busy(void);
void jr_stat(uint32_t *size, uint32_t *used, uint32_t *live, uint32_t *count);
uint32_t jr_gen(void);
#ifdef __cplusplus
}
#endif
