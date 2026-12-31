// What to take from a release.
#pragma once
#include <stdint.h>
#include <string.h>
#include "block.h"
#include "classes.h"

#define UL_REL_MAX 49152u
#define UL_NAME_MAX 127u

enum { UL_OK, UL_SHORT, UL_BIG, UL_FORM, UL_BOARD, UL_NOFW, UL_FWBIG };
enum { UL_FW = 2, UL_DOC = 3, UL_PART = 4, UL_PAGE = 5 };
enum { UL_KEEP, UL_TAKE, UL_SKIP };

typedef struct { const char *p; uint32_t n; } ul_str;

typedef struct {
    ul_str name;
    uint32_t size, sum, id;
    uint8_t what, live, kind, gz, has;
} ul_entry;

typedef struct {
    const uint8_t *b;
    uint32_t n, first, count;
    ul_str ver;
    uint32_t v[3];
} ul_rel;

typedef struct {
    const char *ver;
    int (*doc)(void *u, const char *path, uint32_t n, uint32_t *len, uint32_t *sum);
    int (*under)(void *u, const char *prefix, uint32_t n);
    int (*part)(void *u, uint32_t id, uint32_t *sum);
    int (*page)(void *u, const char *name, uint32_t n, uint32_t *len, uint32_t *sum);
    void *u;
} ul_have;

static inline const char *ul_why(int e) {
    switch (e) {
    case UL_OK: return "гаразд";
    case UL_SHORT: return "опис випуску порожній або обірваний";
    case UL_BIG: return "опис випуску більший за 48 КБ";
    case UL_FORM: return "в описі випуску запис не за формою";
    case UL_BOARD: return "випуск зібрано для іншої плати";
    case UL_NOFW: return "у випуску немає ядра для цієї плати";
    default: return "образ ядра у випуску більший за слот плати";
    }
}

static inline int ul_has(ul_str s, const char *lit) { size_t l = strlen(lit); return s.n >= l && !memcmp(s.p, lit, l); }
static inline int ul_is(ul_str s, const char *lit) { return s.n == strlen(lit) && !memcmp(s.p, lit, s.n); }

static inline int ul_ver(const char *p, uint32_t n, uint32_t v[3]) {
    uint32_t i = 0;
    for (int k = 0; k < 3; k++) {
        uint32_t x = 0, digits = 0;
        while (i < n && p[i] >= '0' && p[i] <= '9' && digits < 6) { x = x * 10 + (uint32_t)(p[i] - '0'); i++; digits++; }
        if (!digits || digits > 5) return 0;
        v[k] = x;
        if (k < 2) { if (i >= n || p[i] != '.') return 0; i++; }
    }
    return i == n;
}

static inline int ul_cmp(const ul_rel *r, const char *have) {
    uint32_t h[3];
    if (!have || !ul_ver(have, (uint32_t)strlen(have), h)) return 1;
    for (int k = 0; k < 3; k++) if (r->v[k] != h[k]) return r->v[k] > h[k] ? 1 : -1;
    return 0;
}

static inline int ul_hex8(const uint8_t *p, uint32_t n, uint32_t *out) {
    uint32_t x = 0;
    if (n != 8) return 0;
    for (uint32_t i = 0; i < 8; i++) {
        uint8_t c = p[i];
        uint32_t d = c >= '0' && c <= '9' ? (uint32_t)(c - '0') : c >= 'a' && c <= 'f' ? (uint32_t)(c - 'a' + 10) : c >= 'A' && c <= 'F' ? (uint32_t)(c - 'A' + 10) : 16u;
        if (d > 15) return 0;
        x = (x << 4) | d;
    }
    *out = x;
    return 1;
}

static inline int ul_is_mark(const ul_entry *e) { return e->what == UL_DOC && !e->live && !e->size && !e->has; }
static inline ul_str ul_page_name(const ul_entry *e) { ul_str s = { e->name.p + 7, e->name.n - 7 }; return s; }

static inline int ul_entry_of(const bl_rec *r, ul_entry *e) {
    bl_it it;
    bl_val v;
    uint32_t slot;
    int have_size = 0;
    memset(e, 0, sizeof *e);
    if (r->op != BL_CLASS || (r->a != CL_ENTRY && r->a != CL_ENTRY_TWO)) return 0;
    bl_items(r, &it);
    while (bl_next_pair(&it, &slot, &v)) {
        if (slot == 0) { if (v.type != BL_STR) return 0; e->name.p = (const char *)v.v.s.p; e->name.n = v.v.s.n; }
        else if (slot == 1) { if (v.type != BL_INT || v.v.i < 0) return 0; e->size = (uint32_t)v.v.i; have_size = 1; }
        else if (slot == 2) { if (v.type != BL_BOOL) return 0; e->live = v.v.u ? 1 : 0; }
        else if (slot == 3) { if (v.type != BL_INT || v.v.i < 0 || v.v.i > 255) return 0; e->kind = (uint8_t)v.v.i; }
        else if (slot == 4) { if (v.type != BL_BOOL) return 0; e->gz = v.v.u ? 1 : 0; }
        else if (slot == 5) {
            if (v.type != BL_STR) return 0;
            if (v.v.s.n) { if (!ul_hex8(v.v.s.p, v.v.s.n, &e->sum)) return 0; e->has = 1; }
        }
    }
    ul_str s = e->name;
    if (!have_size || !s.n || s.n > UL_NAME_MAX || s.p[0] != '/') return 0;
    for (uint32_t i = 0; i < s.n; i++) {
        uint8_t c = (uint8_t)s.p[i];
        if (c < 0x20 || c == 0x7F) return 0;
        if (c == '/' && i + 2 < s.n + 0u && s.p[i + 1] == '.' && s.p[i + 2] == '.' && (i + 3 == s.n || s.p[i + 3] == '/')) return 0;
    }
    if (ul_is(s, "/~/fw")) { e->what = UL_FW; return e->live && e->has; }
    if (ul_has(s, "/~/plug/")) {
        uint32_t id = 0, digits = s.n - 8;
        if (!digits || digits > 9) return 0;
        for (uint32_t i = 8; i < s.n; i++) { if (s.p[i] < '0' || s.p[i] > '9') return 0; id = id * 10 + (uint32_t)(s.p[i] - '0'); }
        e->what = UL_PART;
        e->id = id;
        return e->has && e->size > 0;
    }
    if (ul_has(s, "/~/web/")) {
        if (s.n == 7 || memchr(s.p + 7, '/', s.n - 7)) return 0;
        e->what = UL_PAGE;
        return e->has && e->size > 0;
    }
    if (ul_is(s, "/~") || ul_has(s, "/~/")) return 0;
    e->what = UL_DOC;
    return e->live ? e->has : (e->size && e->has) || (!e->size && !e->has);
}

static inline int ul_each(const ul_rel *r, uint32_t *at, ul_entry *e) {
    bl_rec rec;
    uint32_t i = *at ? *at : r->first;
    if (i >= r->n) return 0;
    int used = bl_read(r->b + i, r->n - i, &rec);
    if (used <= 0 || !ul_entry_of(&rec, e)) return 0;
    *at = i + (uint32_t)used;
    return 1;
}

static inline int ul_open(const uint8_t *b, uint32_t n, const char *board, uint32_t fw_max, ul_rel *r) {
    bl_rec rec;
    bl_it it;
    bl_val v;
    uint32_t slot, fws = 0;
    ul_str brd = { 0, 0 };
    ul_entry e;
    memset(r, 0, sizeof *r);
    if (!n) return UL_SHORT;
    if (n > UL_REL_MAX) return UL_BIG;
    int used = bl_read(b, n, &rec);
    if (!used) return UL_SHORT;
    if (used < 0 || rec.op != BL_CLASS || (rec.a != CL_FW && rec.a != CL_FW_TWO)) return UL_FORM;
    bl_items(&rec, &it);
    while (bl_next_pair(&it, &slot, &v)) {
        if (slot != 0 && slot != 6) continue;
        if (v.type != BL_STR) return UL_FORM;
        if (slot == 0) { r->ver.p = (const char *)v.v.s.p; r->ver.n = v.v.s.n; }
        else { brd.p = (const char *)v.v.s.p; brd.n = v.v.s.n; }
    }
    if (!brd.p || !ul_is(brd, board)) return UL_BOARD;
    if (r->ver.p && !ul_ver(r->ver.p, r->ver.n, r->v)) return UL_FORM;
    r->b = b;
    r->n = n;
    r->first = (uint32_t)used;
    for (uint32_t i = r->first; i < n; i += (uint32_t)used) {
        used = bl_read(b + i, n - i, &rec);
        if (!used) return UL_SHORT;
        if (used < 0 || !ul_entry_of(&rec, &e)) return UL_FORM;
        if (e.what == UL_FW) {
            if (++fws > 1) return UL_FORM;
            if (!e.size || e.size > fw_max) return UL_FWBIG;
        }
        r->count++;
    }
    return r->ver.p && fws ? UL_OK : UL_NOFW;
}

static inline int ul_wide(const ul_rel *r, const ul_have *h) {
    uint32_t at = 0;
    ul_entry e;
    while (ul_each(r, &at, &e)) if (ul_is_mark(&e) && h->under(h->u, e.name.p, e.name.n)) return 1;
    return 0;
}

static inline int ul_want(const ul_rel *r, const ul_entry *e, const ul_have *h, int wide) {
    uint32_t len = 0, sum = 0;
    int cmp = ul_cmp(r, h->ver);
    if (cmp < 0) return UL_KEEP;
    if (e->what == UL_FW) return cmp > 0 ? UL_TAKE : UL_KEEP;
    if (e->what == UL_PART) return h->part(h->u, e->id, &sum) && sum != e->sum ? UL_TAKE : UL_KEEP;
    if (e->what == UL_PAGE) {
        ul_str name = ul_page_name(e);
        uint32_t at = 0;
        ul_entry p;
        if (!e->live) return UL_KEEP;
        if (!h->page(h->u, name.p, name.n, &len, &sum)) return UL_TAKE;
        if (len == e->size && sum == e->sum) return UL_KEEP;
        while (ul_each(r, &at, &p))
            if (p.what == UL_PAGE && !p.live && p.name.n == e->name.n && !memcmp(p.name.p, e->name.p, p.name.n) && p.size == len && p.sum == sum) return UL_TAKE;
        return UL_SKIP;
    }
    if (ul_is_mark(e)) return UL_KEEP;
    int there = h->doc(h->u, e->name.p, e->name.n, &len, &sum);
    if (there ? len == e->size && sum == e->sum : !e->live) return UL_KEEP;
    return wide ? UL_SKIP : UL_TAKE;
}

static inline void ul_count(const ul_rel *r, const ul_have *h, uint32_t *all, uint32_t *skip) {
    uint32_t at = 0;
    ul_entry e;
    int wide = ul_wide(r, h);
    *all = *skip = 0;
    while (ul_each(r, &at, &e)) {
        int w = ul_want(r, &e, h, wide);
        *all += w == UL_TAKE;
        *skip += w == UL_SKIP;
    }
}

static inline int ul_next(const ul_rel *r, const ul_have *h, int wide, int *step, uint32_t *at, ul_entry *e) {
    for (; *step >= UL_FW && *step <= UL_PAGE; (*step)++, *at = 0)
        while (ul_each(r, at, e)) if (e->what == *step && ul_want(r, e, h, wide) == UL_TAKE) return 1;
    *step = 0;
    return 0;
}

static inline uint32_t ul_obj(const ul_entry *e, char *out, uint32_t cap) {
    static const char HEX[] = "0123456789abcdef", HEAD[] = "release/obj/";
    char t[40];
    uint32_t n = 0, size = e->size, digits = 0;
    char d[10];
    memcpy(t, HEAD, sizeof HEAD - 1);
    n = sizeof HEAD - 1;
    for (int k = 7; k >= 0; k--) t[n++] = HEX[(e->sum >> (4 * k)) & 15u];
    t[n++] = '-';
    do { d[digits++] = (char)('0' + size % 10); size /= 10; } while (size);
    while (digits) t[n++] = d[--digits];
    if (n + 1 > cap) return 0;
    memcpy(out, t, n);
    out[n] = 0;
    return n;
}
