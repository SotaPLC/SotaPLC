// Lists as lines and as records: interface.
#ifndef SOTA_REC_H
#define SOTA_REC_H
#include "block.h"
#include "disp.h"

#ifdef __cplusplus
extern "C" {
#endif

#define REC_MAX 5

int rec_row(bl_w *w, uint32_t cls, const char *fmt, const char *t, size_t n, char sep);
void rec_put(bl_w *w, uint32_t cls, const char *fmt, const char *t, size_t n, char row, char sep);
int rec_line(const bl_rec *r, const char *fmt, char row, char sep, char *out, uint32_t cap);
int rec_text(const uint8_t *p, uint32_t n, uint32_t cls, uint32_t two, const char *fmt, char row, char sep, char *out, uint32_t cap, uint32_t *len);
void rec_head(bl_w *w);
int rec_body(const uint8_t **p, uint32_t *n);

#ifdef __cplusplus
}
#endif
#endif
