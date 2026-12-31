// A part file waiting to be put in place.
#pragma once
#include <stdint.h>
#include <stdlib.h>
#include <string.h>

#define PL_LAY_MAX 8192u
#define PL_LAY_TTL 120000u
typedef struct { uint8_t *p; uint32_t n, cls, at; } pl_lay;

static inline uint32_t pl_lay_cls(const char *s, uint32_t len) {
    if (len < 14 || len > 18 || memcmp(s, "/~/plug/", 8) || memcmp(s + len - 5, ".plug", 5)) return 0;
    uint32_t v = 0;
    for (uint32_t i = 8; i < len - 5; i++) {
        if (s[i] < '0' || s[i] > '9') return 0;
        v = v * 10 + (uint32_t)(s[i] - '0');
    }
    return v <= 65535 ? v : 0;
}
static inline void pl_lay_free(pl_lay *l) { free(l->p); l->p = NULL; l->n = l->cls = l->at = 0; }
static inline int pl_lay_put(pl_lay *l, uint32_t cls, uint32_t fcls, const uint8_t *body, uint32_t len, uint32_t now) {
    if (len > PL_LAY_MAX) return 413;
    if (!cls || len < 16 || fcls != cls) return 400;
    uint8_t *m = (uint8_t *)malloc(len);
    if (!m) return 507;
    memcpy(m, body, len);
    pl_lay_free(l);
    l->p = m; l->n = len; l->cls = cls; l->at = now;
    return 201;
}
static inline uint8_t *pl_lay_take(pl_lay *l, uint32_t cls, uint32_t *len) {
    if (!l->p || !cls || l->cls != cls) return NULL;
    uint8_t *m = l->p;
    *len = l->n;
    l->p = NULL; l->n = l->cls = l->at = 0;
    return m;
}
static inline int pl_lay_drop(pl_lay *l, uint32_t cls) {
    if (!l->p || l->cls != cls) return 404;
    pl_lay_free(l);
    return 204;
}
static inline void pl_lay_tick(pl_lay *l, uint32_t now) {
    if (l->p && (uint32_t)(now - l->at) > PL_LAY_TTL) pl_lay_free(l);
}
