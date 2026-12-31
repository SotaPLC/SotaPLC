// Own password and picture: pure logic.
#pragma once
#include <stdint.h>
#include <string.h>
#include "block.h"
#include "classes.h"

#define PL_AVA_MAX 3072u
#define PL_OWN_PASS 65u

static inline const char *pl_ava_type(const uint8_t *p, uint32_t n) {
    if (n >= 8 && !memcmp(p, "\x89PNG\r\n\x1a\n", 8)) return "image/png";
    if (n >= 3 && !memcmp(p, "\xff\xd8\xff", 3)) return "image/jpeg";
    if (n >= 12 && !memcmp(p, "RIFF", 4) && !memcmp(p + 8, "WEBP", 4)) return "image/webp";
    return 0;
}
static inline int pl_ava_ok(const uint8_t *p, uint32_t n) { return n && n <= PL_AVA_MAX && pl_ava_type(p, n) != 0; }

static inline int32_t pl_ava_mark(const uint8_t *p, uint32_t n) {
    uint32_t h = 2166136261u;
    if (!n) return 0;
    for (uint32_t i = 0; i < n; i++) h = (h ^ p[i]) * 16777619u;
    h = (h ^ (h >> 31)) & 0x7FFFFFFFu;
    return h ? (int32_t)h : 1;
}

static inline int pl_ava_url(const char *url, char name[17]) {
    uint32_t n = 0;
    name[0] = 0;
    if (strncmp(url, "/~/user/", 8)) return 0;
    for (url += 8; (*url >= 'a' && *url <= 'z') || (*url >= '0' && *url <= '9') || *url == '_' || *url == '-'; url++) {
        if (n == 16) { name[0] = 0; return 0; }
        name[n++] = *url;
    }
    name[n] = 0;
    if (n && !strcmp(url, "/ava")) return 1;
    name[0] = 0;
    return 0;
}

typedef struct { char old[PL_OWN_PASS], pass[PL_OWN_PASS]; const uint8_t *ava; uint32_t ava_n; uint8_t pass_on, ava_on; } pl_own;
static inline int pl_own_text(const bl_val *v, char out[PL_OWN_PASS]) {
    if (v->type != BL_STR || v->v.s.n >= PL_OWN_PASS || (v->v.s.n && memchr(v->v.s.p, 0, v->v.s.n))) return 0;
    if (v->v.s.n) memcpy(out, v->v.s.p, v->v.s.n);
    out[v->v.s.n] = 0;
    return 1;
}
static inline int pl_own_read(const uint8_t *p, uint32_t n, pl_own *o) {
    bl_rec r;
    bl_it it;
    bl_val v;
    uint32_t slot;
    int old = 0, ok = 1;
    memset(o, 0, sizeof *o);
    if (!p || !n || bl_read(p, n, &r) != (int)n || r.op != BL_CLASS || (r.a != CL_OWN && r.a != CL_OWN_TWO)) return 0;
    bl_items(&r, &it);
    while (ok && bl_next_pair(&it, &slot, &v)) {
        if (slot == 0) ok = old = pl_own_text(&v, o->old);
        else if (slot == 1) { ok = pl_own_text(&v, o->pass); o->pass_on = 1; }
        else if (slot == 2) { ok = v.type == BL_BYTES || v.type == BL_STR; if (ok) { o->ava = v.v.s.p; o->ava_n = v.v.s.n; o->ava_on = 1; } }
    }
    if (ok && (!o->pass_on || old) && (o->pass_on || o->ava_on)) return 1;
    memset(o, 0, sizeof *o);
    return 0;
}
