// Codec of binary records.
#include "block.h"
#include <string.h>

typedef struct { const uint8_t *p, *end; int st; } rd;

static uint32_t rd_u(rd *r) {
    uint32_t n = 0;
    for (int i = 0; i < 5; i++) {
        if (r->p >= r->end) { r->st = 0; return 0; }
        uint8_t b = *r->p++;
        if (i == 4 && b > 0x0f) { r->st = BL_E_VARINT; return 0; }
        n |= (uint32_t)(b & 0x7f) << (7 * i);
        if (!(b & 0x80)) return n;
    }
    r->st = BL_E_VARINT;
    return 0;
}

static void rd_val(rd *r, bl_val *v) {
    if (r->p >= r->end) { r->st = 0; return; }
    uint8_t t = *r->p++;
    if (t >= 40) { v->type = BL_INT; v->v.i = t - 40; return; }
    if (t >= 8) { v->type = BL_REF; v->v.u = t - 8; return; }
    switch (t) {
    case 0: v->type = BL_NULL; v->v.u = 0; return;
    case 1: case 2: v->type = BL_BOOL; v->v.u = t - 1; return;
    case 3: {
        uint32_t z = rd_u(r);
        v->type = BL_INT;
        v->v.i = (int32_t)((z >> 1) ^ (0u - (z & 1)));
        return;
    }
    case 4: {
        uint32_t n = rd_u(r);
        if (r->st <= 0) return;
        if ((size_t)(r->end - r->p) < n) { r->st = 0; return; }
        v->type = BL_STR; v->v.s.p = r->p; v->v.s.n = n;
        r->p += n;
        return;
    }
    case 5:
        if (r->end - r->p < 4) { r->st = 0; return; }
        v->type = BL_F32; memcpy(&v->v.f, r->p, 4);
        r->p += 4;
        return;
    case 6: v->type = BL_REF; v->v.u = rd_u(r); return;
    case 7: {
        uint32_t n = rd_u(r);
        if (r->st <= 0) return;
        if ((size_t)(r->end - r->p) < n) { r->st = 0; return; }
        v->type = BL_BYTES; v->v.s.p = r->p; v->v.s.n = n;
        r->p += n;
        return;
    }
    default: r->st = BL_E_TAG;
    }
}

static void rd_items(rd *r, bl_rec *o, int pairs) {
    bl_val v;
    o->n = rd_u(r);
    o->items = r->p;
    for (uint32_t i = 0; i < o->n && r->st > 0; i++) {
        if (pairs) rd_u(r);
        if (r->st > 0) rd_val(r, &v);
    }
    o->items_len = (uint32_t)(r->p - o->items);
}

int bl_read(const uint8_t *buf, size_t len, bl_rec *o) {
    rd r = { buf, buf + len, 1 };
    if (!len) return 0;
    memset(o, 0, sizeof *o);
    o->op = *r.p++;
    switch (o->op) {
    case 0:
        o->op = BL_MAIN; o->v1.type = BL_NULL; o->v2.type = BL_NULL;
        break;
    case BL_MAIN:
        rd_val(&r, &o->v1);
        if (r.st > 0) rd_val(&r, &o->v2);
        if (r.st > 0) o->a = rd_u(&r);
        if (r.st > 0 && ((o->v1.type != BL_STR && o->v1.type != BL_NULL) ||
                         (o->v2.type != BL_STR && o->v2.type != BL_NULL))) r.st = BL_E_FIELD;
        break;
    case BL_CHANGE: o->a = rd_u(&r); if (r.st > 0) rd_items(&r, o, 1); break;
    case BL_UNMAKE: o->a = rd_u(&r); break;
    case BL_QUERY:  o->a = rd_u(&r); if (r.st > 0) rd_items(&r, o, 0); break;
    case BL_INVOKE:
        o->a = rd_u(&r);
        if (r.st > 0) o->b = rd_u(&r);
        if (r.st > 0) rd_items(&r, o, 1);
        break;
    case BL_WIRE:
        o->a = rd_u(&r);
        if (r.st > 0 && o->a > 1) { r.st = BL_E_SORT; break; }
        if (r.st > 0) o->b = rd_u(&r);
        if (r.st > 0) o->c = rd_u(&r);
        if (r.st > 0) o->d = rd_u(&r);
        if (r.st > 0) o->e = rd_u(&r);
        break;
    case BL_FAIL:
        o->a = rd_u(&r);
        if (r.st > 0) o->b = rd_u(&r);
        if (r.st > 0) rd_items(&r, o, 0);
        break;
    case BL_CLASS: o->a = rd_u(&r); if (r.st > 0) rd_items(&r, o, 1); break;
    default: return BL_E_HEAD;
    }
    return r.st > 0 ? (int)(r.p - buf) : r.st;
}

void bl_items(const bl_rec *r, bl_it *it) {
    it->p = r->items; it->end = r->items + r->items_len; it->left = r->n;
}

int bl_next_pair(bl_it *it, uint32_t *slot, bl_val *v) {
    if (!it->left) return 0;
    rd r = { it->p, it->end, 1 };
    *slot = rd_u(&r);
    rd_val(&r, v);
    it->p = r.p; it->left--;
    return r.st > 0;
}

int bl_next_val(bl_it *it, bl_val *v) {
    if (!it->left) return 0;
    rd r = { it->p, it->end, 1 };
    rd_val(&r, v);
    it->p = r.p; it->left--;
    return r.st > 0;
}

void bl_w_init(bl_w *w, uint8_t *buf, size_t cap) { w->p = buf; w->cap = cap; w->len = 0; w->overflow = 0; }

static void put(bl_w *w, uint8_t b) {
    if (w->len < w->cap) w->p[w->len++] = b; else w->overflow = 1;
}

void bl_put_u(bl_w *w, uint32_t n) {
    while (n >= 0x80) { put(w, (uint8_t)(n | 0x80)); n >>= 7; }
    put(w, (uint8_t)n);
}

void bl_put_null(bl_w *w) { put(w, 0); }
void bl_put_bool(bl_w *w, int b) { put(w, b ? 2 : 1); }

void bl_put_int(bl_w *w, int32_t i) {
    if (i >= 0 && i <= 87) { put(w, (uint8_t)(40 + i)); return; }
    put(w, 3);
    bl_put_u(w, ((uint32_t)i << 1) ^ (uint32_t)(i >> 31));
}

static void put_blob(bl_w *w, uint8_t tag, const uint8_t *s, uint32_t n) {
    put(w, tag);
    bl_put_u(w, n);
    if (w->cap - w->len < n) { w->overflow = 1; return; }
    memcpy(w->p + w->len, s, n);
    w->len += n;
}

void bl_put_str(bl_w *w, const uint8_t *s, uint32_t n) { put_blob(w, 4, s, n); }
void bl_put_bytes(bl_w *w, const uint8_t *s, uint32_t n) { put_blob(w, 7, s, n); }

void bl_put_f32(bl_w *w, float f) {
    uint8_t b[4];
    memcpy(b, &f, 4);
    put(w, 5);
    for (int i = 0; i < 4; i++) put(w, b[i]);
}

void bl_put_ref(bl_w *w, uint32_t n) {
    if (n <= 31) { put(w, (uint8_t)(8 + n)); return; }
    put(w, 6);
    bl_put_u(w, n);
}

void bl_put_val(bl_w *w, const bl_val *v) {
    switch (v->type) {
    case BL_NULL: bl_put_null(w); break;
    case BL_BOOL: bl_put_bool(w, (int)v->v.u); break;
    case BL_INT:  bl_put_int(w, v->v.i); break;
    case BL_STR:  bl_put_str(w, v->v.s.p, v->v.s.n); break;
    case BL_F32:  bl_put_f32(w, v->v.f); break;
    case BL_REF:  bl_put_ref(w, v->v.u); break;
    case BL_BYTES: bl_put_bytes(w, v->v.s.p, v->v.s.n); break;
    }
}
