// Service groups: one mode for many outputs.
#ifndef SD_SVC_H
#define SD_SVC_H
#include "disp.h"

#define SD_SVC_TEXT 63u

typedef struct { char *names; uint32_t n, t; int32_t off, on; uint8_t mode, known, pad[2]; } sd_svc;

static inline uint32_t svc_now(const sd_svc *s, const sd_api *a) {
    uint32_t i = 0, m = 2;
    while (s->names && i < s->n) {
        uint32_t b, e;
        while (i < s->n && (s->names[i] == ',' || s->names[i] == ' ')) i++;
        b = i;
        while (i < s->n && s->names[i] != ',') i++;
        e = i;
        while (e > b && s->names[e - 1] == ' ') e--;
        if (e > b) { int32_t g = a->svc(s->names + b, e - b); if (g < 0) g = 0; if ((uint32_t)g < m) m = (uint32_t)g; }
    }
    return m;
}

static inline int svc_sync(sd_svc *s, const sd_api *a) {
    uint32_t m = svc_now(s, a);
    if (s->known && m == s->mode) return 0;
    s->mode = (uint8_t)m;
    s->known = 1;
    return 1;
}

static inline int svc_tick(sd_svc *s, const sd_api *a) {
    uint32_t t;
    if (!s->names && s->known && s->mode == 2) return 0;
    t = a->ms();
    if (s->known && t - s->t < 20u) return 0;
    s->t = t;
    return svc_sync(s, a);
}

static inline int32_t svc_pick(const sd_svc *s, int32_t in) { return !s->known || s->mode == 2 ? in : s->mode ? s->on : s->off; }

static inline int svc_names(sd_svc *s, const sd_api *a, const bl_val *v) {
    char *p = 0;
    if (v->type != BL_STR || v->v.s.n > SD_SVC_TEXT) return SD_BAD_FORMAT;
    if (v->v.s.n && !(p = a->mem(0, v->v.s.n))) return SD_NO_SPACE;
    for (uint32_t i = 0; i < v->v.s.n; i++) p[i] = (char)v->v.s.p[i];
    if (s->names) a->mem(s->names, 0);
    s->names = p;
    s->n = v->v.s.n;
    return SD_OK;
}

static inline int svc_value(int32_t *to, const bl_val *v) {
    if (v->type == BL_INT) *to = v->v.i; else if (v->type == BL_BOOL) *to = v->v.u ? 1 : 0; else return SD_BAD_SLOT;
    return SD_OK;
}

static inline void svc_text(const sd_svc *s, bl_val *v) { v->type = BL_STR; v->v.s.p = (const uint8_t *)(s->names ? s->names : (const char *)s); v->v.s.n = s->names ? s->n : 0; }

static inline void svc_drop(sd_svc *s, const sd_api *a) { if (s->names) a->mem(s->names, 0); s->names = 0; s->n = 0; }

#endif
