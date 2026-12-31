// Answers of the service addresses as records.
#pragma once
#include <stdint.h>
#include <string.h>
#include "block.h"
#include "classes.h"

enum { PL_ANS_FW, PL_ANS_PLUG, PL_ANS_DOC };
static const struct { const char *path; int kind; } PL_ANS_PATHS[] = { { "/~/fw", PL_ANS_FW }, { "/~/start", PL_ANS_FW }, { "/~/plug", PL_ANS_PLUG }, { "/~/doc", PL_ANS_DOC } };
static inline int pl_ans_kind(const char *path) {
    for (size_t i = 0; i < sizeof PL_ANS_PATHS / sizeof PL_ANS_PATHS[0]; i++) {
        size_t n = strlen(PL_ANS_PATHS[i].path);
        if (!strncmp(path, PL_ANS_PATHS[i].path, n) && (!path[n] || path[n] == '/')) return PL_ANS_PATHS[i].kind;
    }
    return -1;
}
static inline uint32_t pl_ans_cap(int kind, uint32_t n) { return (kind == PL_ANS_PLUG ? 4 : kind == PL_ANS_DOC ? 2 : 1) * n + 64; }

enum { PL_T_INT, PL_T_STR, PL_T_ON };

typedef struct { const char *key; uint8_t slot, type; } pl_ans_key;

static const pl_ans_key PL_FW_KEYS[] = {
    { "version", 0, PL_T_STR }, { "sketch", 1, PL_T_INT }, { "area", 2, PL_T_INT }, { "sign", 3, PL_T_ON }, { "key", 4, PL_T_INT },
    { "err", 5, PL_T_INT }, { "board", 6, PL_T_STR }, { "reset", 7, PL_T_INT }, { "exc", 8, PL_T_INT }, { "up", 9, PL_T_INT },
    { "epc", 10, PL_T_STR }, { "addr", 11, PL_T_STR }, { "heap", 12, PL_T_INT }, { "blk", 13, PL_T_INT }, { "slot", 14, PL_T_STR },
    { "files", 15, PL_T_STR }, { "start", 16, PL_T_STR }, { "why", 17, PL_T_STR }, { "fails", 18, PL_T_INT }, { 0, 0, 0 } };
static const pl_ans_key PL_AREA_KEYS[] = {
    { "base", 0, PL_T_STR }, { "next", 1, PL_T_STR }, { "free", 2, PL_T_INT }, { "abi", 3, PL_T_INT }, { "chip", 4, PL_T_STR },
    { "area", 5, PL_T_INT }, { "used", 6, PL_T_INT }, { "live", 7, PL_T_INT }, { "docs", 8, PL_T_INT }, { "busy", 9, PL_T_INT }, { 0, 0, 0 } };

static inline void pl_ans_str(bl_w *w, uint32_t slot, const char *p, size_t n) { bl_put_u(w, slot); bl_put_str(w, (const uint8_t *)p, (uint32_t)n); }

static inline int32_t pl_ans_num(const char *p, const char *e, const char **end) {
    uint32_t v = 0;
    while (p < e && *p >= '0' && *p <= '9') { v = v > 214748364u ? 0x7FFFFFFFu : v * 10 + (uint32_t)(*p - '0'); if (v > 0x7FFFFFFFu) v = 0x7FFFFFFFu; p++; }
    if (end) *end = p;
    return (int32_t)v;
}

static inline void pl_ans_kv(bl_w *w, uint32_t cls, const pl_ans_key *keys, const char *t, size_t n) {
    uint32_t count = 0;
    for (int pass = 0; pass < 2; pass++) {
        if (pass) { bl_put_u(w, BL_CLASS); bl_put_u(w, cls); bl_put_u(w, count); }
        for (const char *p = t, *e = t + n; p < e;) {
            while (p < e && *p == ' ') p++;
            const char *q = p;
            while (q < e && *q != ' ') q++;
            const char *eq = (const char *)memchr(p, '=', (size_t)(q - p));
            if (eq) {
                for (const pl_ans_key *k = keys; k->key; k++) {
                    if (strlen(k->key) != (size_t)(eq - p) || memcmp(k->key, p, (size_t)(eq - p))) continue;
                    if (!pass) { count++; break; }
                    const char *v = eq + 1;
                    size_t vl = (size_t)(q - v);
                    if (k->type == PL_T_STR) pl_ans_str(w, k->slot, v, vl);
                    else if (k->type == PL_T_ON) { bl_put_u(w, k->slot); bl_put_bool(w, vl == 2 && !memcmp(v, "on", 2)); }
                    else { bl_put_u(w, k->slot); bl_put_int(w, pl_ans_num(v, q, 0)); }
                    break;
                }
            }
            p = q;
        }
    }
}

static inline const char *pl_ans_find(const char *t, size_t n, const char *key, size_t *len) {
    size_t kl = strlen(key);
    for (const char *p = t, *e = t + n; p < e;) {
        while (p < e && *p == ' ') p++;
        const char *q = p;
        while (q < e && *q != ' ') q++;
        if ((size_t)(q - p) > kl && !memcmp(p, key, kl) && p[kl] == '=') { *len = (size_t)(q - p) - kl - 1; return p + kl + 1; }
        p = q;
    }
    *len = 0;
    return 0;
}

static inline int pl_ans_at(const char *list, size_t n, uint32_t id) {
    int k = 0;
    for (const char *p = list, *e = list + n; p < e; k++) {
        const char *end;
        uint32_t v = (uint32_t)pl_ans_num(p, e, &end);
        if (end == p) break;
        if (v == id) return k;
        p = end < e && *end == ',' ? end + 1 : e;
    }
    return -1;
}

static inline void pl_ans_doc(bl_w *w, const char *p, const char *le) {
    const char *f[4], *s = le;
    for (int k = 3; k >= 0; k--) {
        while (s > p && s[-1] != ' ') s--;
        if (s <= p + 1) return;
        f[k] = s--;
    }
    bl_put_u(w, BL_CLASS); bl_put_u(w, CL_ENTRY); bl_put_u(w, 5);
    pl_ans_str(w, 0, p, (size_t)(f[0] - 1 - p));
    bl_put_u(w, 1); bl_put_int(w, pl_ans_num(f[2], f[3] - 1, 0));
    bl_put_u(w, 3); bl_put_int(w, pl_ans_num(f[0], f[1] - 1, 0));
    bl_put_u(w, 4); bl_put_bool(w, *f[1] != '0');
    pl_ans_str(w, 5, f[3], (size_t)(le - f[3]));
}

static inline uint32_t pl_answer(int kind, const char *t, size_t n, uint8_t *out, size_t cap) {
    bl_w w;
    bl_w_init(&w, out, cap);
    while (n && (t[n - 1] == '\n' || t[n - 1] == 0)) n--;
    if (kind == PL_ANS_FW) pl_ans_kv(&w, CL_FW, PL_FW_KEYS, t, n);
    else if (kind == PL_ANS_PLUG) {
        size_t pl, cl;
        const char *parts = pl_ans_find(t, n, "parts", &pl), *cls = pl_ans_find(t, n, "classes", &cl);
        pl_ans_kv(&w, CL_AREA, PL_AREA_KEYS, t, n);
        for (const char *p = cls, *e = cls ? cls + cl : 0; p && p < e;) {
            const char *end;
            uint32_t id = (uint32_t)pl_ans_num(p, e, &end);
            if (end == p) break;
            int at = parts ? pl_ans_at(parts, pl, id) : -1;
            bl_put_u(&w, BL_CLASS); bl_put_u(&w, CL_PLUG); bl_put_u(&w, at >= 0 ? 3 : 1);
            bl_put_u(&w, 0); bl_put_int(&w, (int32_t)id);
            if (at >= 0) { pl_ans_str(&w, 2, "esp32", 5); bl_put_u(&w, 8); bl_put_int(&w, at); }
            p = end < e && *end == ',' ? end + 1 : e;
        }
    } else {
        const char *e = t + n, *nl = (const char *)memchr(t, '\n', n);
        pl_ans_kv(&w, CL_AREA, PL_AREA_KEYS, t, nl ? (size_t)(nl - t) : n);
        for (const char *p = nl ? nl + 1 : e; p < e;) {
            const char *q = (const char *)memchr(p, '\n', (size_t)(e - p));
            pl_ans_doc(&w, p, q ? q : e);
            if (!q) break;
            p = q + 1;
        }
    }
    return w.overflow ? 0 : (uint32_t)w.len;
}
