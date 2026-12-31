// Run-hours counter used by outputs and sensors.
#ifndef SD_RES_H
#define SD_RES_H
#include "disp.h"

typedef struct { char name[16]; uint8_t n, on, told, pad; } sd_res;

static inline void res_mark(sd_res *r, const sd_api *a, void *self, int on) {
    if (!r->n || (r->told && r->on == (on != 0))) return;
    r->on = (uint8_t)(on != 0);
    r->told = 1;
    a->run_set(self, r->name, r->n, r->on);
}

static inline int res_name(sd_res *r, const sd_api *a, void *self, const bl_val *v) {
    if (v->type != BL_STR || v->v.s.n > 15) return SD_BAD_FORMAT;
    if (r->told) a->run_set(self, r->name, r->n, -1);
    for (uint32_t i = 0; i < 16; i++) r->name[i] = i < v->v.s.n ? (char)v->v.s.p[i] : 0;
    r->n = (uint8_t)v->v.s.n;
    r->told = 0;
    return SD_OK;
}

static inline void res_text(const sd_res *r, bl_val *v) { v->type = BL_STR; v->v.s.p = (const uint8_t *)r->name; v->v.s.n = r->n; }

static inline void res_drop(sd_res *r, const sd_api *a, void *self) { if (r->told) a->run_set(self, r->name, r->n, -1); r->told = 0; }

#endif
