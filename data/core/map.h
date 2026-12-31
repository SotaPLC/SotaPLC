// Lookup table "input -> output" for parts.
#ifndef SD_MAP_H
#define SD_MAP_H
#include "disp.h"

#define SD_MAP_NAME 32u
#define SD_MAP_TEXT 240u

typedef struct { char *rows; uint32_t n; char name[SD_MAP_NAME]; } sd_map;

static inline int map_int(const char *p, uint32_t n, uint32_t *at, int32_t *out) {
    uint32_t i = *at, v = 0, d = 0;
    int neg = 0;
    while (i < n && (p[i] == ' ' || p[i] == '\t' || p[i] == '\r')) i++;
    if (i < n && p[i] == '-') { neg = 1; i++; }
    for (; i < n && p[i] >= '0' && p[i] <= '9'; i++, d++) if (v < 200000000u) v = v * 10u + (uint32_t)(p[i] - '0');
    if (!d || (i < n && p[i] == '.')) return 0;
    *out = neg ? -(int32_t)v : (int32_t)v;
    *at = i;
    return 1;
}

static inline int32_t map_look(const sd_map *m, int32_t v) {
    int32_t best_in = 0, best_out = 0, low_in = 0, low_out = 0, in, out;
    int has = 0, any = 0;
    uint32_t i = 0;
    while (m->rows && i < m->n) {
        uint32_t at = i;
        if (map_int(m->rows, m->n, &at, &in)) {
            while (at < m->n && m->rows[at] != '\n' && m->rows[at] != '-' && (m->rows[at] < '0' || m->rows[at] > '9')) at++;
            if (map_int(m->rows, m->n, &at, &out)) {
                if (in <= v && (!has || in >= best_in)) { best_in = in; best_out = out; has = 1; }
                if (!any || in < low_in) { low_in = in; low_out = out; }
                any = 1;
            }
        }
        while (i < m->n && m->rows[i] != '\n') i++;
        i++;
    }
    return has ? best_out : any ? low_out : v;
}

static inline int map_name(sd_map *m, const bl_val *v) {
    if (v->type != BL_STR || v->v.s.n >= SD_MAP_NAME) return SD_BAD_FORMAT;
    for (uint32_t i = 0; i < SD_MAP_NAME; i++) m->name[i] = i < v->v.s.n ? (char)v->v.s.p[i] : 0;
    return SD_OK;
}

static inline int map_rows(sd_map *m, const sd_api *a, const bl_val *v) {
    char *p = 0;
    if (v->type != BL_STR || v->v.s.n > SD_MAP_TEXT) return SD_BAD_FORMAT;
    if (v->v.s.n && !(p = a->mem(0, v->v.s.n))) return SD_NO_SPACE;
    for (uint32_t i = 0; i < v->v.s.n; i++) p[i] = (char)v->v.s.p[i];
    if (m->rows) a->mem(m->rows, 0);
    m->rows = p;
    m->n = v->v.s.n;
    return SD_OK;
}

static inline void map_get(const sd_map *m, int rows, bl_val *v) {
    uint32_t n = 0;
    v->type = BL_STR;
    if (rows) { v->v.s.p = (const uint8_t *)(m->rows ? m->rows : m->name); v->v.s.n = m->rows ? m->n : 0; return; }
    while (n < SD_MAP_NAME && m->name[n]) n++;
    v->v.s.p = (const uint8_t *)m->name;
    v->v.s.n = n;
}

static inline void map_drop(sd_map *m, const sd_api *a) { if (m->rows) a->mem(m->rows, 0); m->rows = 0; m->n = 0; }

#endif
