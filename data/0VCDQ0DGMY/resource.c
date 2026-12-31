// Run-hours counter.
#include "disp.h"

#define KEEP_S 600u

typedef struct { char name[16]; int32_t limit; uint32_t sec, starts, t, kept, hours; uint8_t n, run, over, ready, dirty, pad[3]; } rs_t;

static uint32_t udiv(uint32_t n, uint32_t d) {
    uint32_t q = 0, bit = 1;
    while (d < n && !(d & 0x80000000u)) { d <<= 1; bit <<= 1; }
    while (bit) { if (n >= d) { n -= d; q |= bit; } d >>= 1; bit >>= 1; }
    return q;
}

static void sum(rs_t *r, const sd_api *a) {
    uint32_t h = udiv(r->sec, 3600u);
    uint8_t over = (uint8_t)(r->limit > 0 && h >= (uint32_t)r->limit);
    if (h != r->hours) { r->hours = h; if (r->ready) a->changed(r, 5); }
    if (over != r->over) {
        r->over = over;
        if (r->ready) { a->changed(r, 6); if (over) { bl_val v; v.type = BL_INT; v.v.i = (int32_t)h; a->emit_v(r, 0, &v); } }
    }
}

static int rs_make(void *p, const sd_api *a) {
    rs_t *r = p;
    r->hours = udiv(r->sec, 3600u);
    r->over = (uint8_t)(r->limit > 0 && r->hours >= (uint32_t)r->limit);
    r->t = a->ms();
    r->ready = 1;
    return SD_OK;
}

static int rs_set(void *p, const sd_api *a, uint32_t slot, const bl_val *v) {
    rs_t *r = p;
    if (slot == 0 && v->type == BL_STR && v->v.s.n <= 15) {
        for (uint32_t i = 0; i < 16; i++) r->name[i] = i < v->v.s.n ? (char)v->v.s.p[i] : 0;
        r->n = (uint8_t)v->v.s.n;
    } else if (slot == 1 && v->type == BL_INT && v->v.i >= 0) { r->limit = v->v.i; sum(r, a); }
    else if (slot == 2 && v->type == BL_INT && v->v.i >= 0) { r->sec = (uint32_t)v->v.i; sum(r, a); }
    else if (slot == 3 && v->type == BL_INT && v->v.i >= 0) r->starts = (uint32_t)v->v.i;
    else if (slot >= 4 && slot <= 6) return SD_OK;
    else return SD_BAD_SLOT;
    return SD_OK;
}

static int rs_get(void *p, const sd_api *a, uint32_t slot, bl_val *v) {
    rs_t *r = p;
    (void)a;
    if (slot > 6) return SD_BAD_SLOT;
    if (slot == 0) { v->type = BL_STR; v->v.s.p = (const uint8_t *)r->name; v->v.s.n = r->n; return SD_OK; }
    if (slot == 4 || slot == 6) { v->type = BL_BOOL; v->v.u = slot == 4 ? r->run : r->over; return SD_OK; }
    v->type = BL_INT;
    v->v.i = slot == 1 ? r->limit : slot == 2 ? (int32_t)r->sec : slot == 3 ? (int32_t)r->starts : (int32_t)r->hours;
    return SD_OK;
}

static int rs_call(void *p, const sd_api *a, uint32_t point, bl_it *args) {
    rs_t *r = p;
    (void)args;
    if (point) return SD_BAD_POINT;
    r->sec = 0; r->starts = 0;
    a->changed(r, 2); a->changed(r, 3);
    sum(r, a);
    r->dirty = 0; r->kept = 0;
    a->keep(r);
    return SD_OK;
}

static void rs_loop(void *p, const sd_api *a) {
    rs_t *r = p;
    uint32_t now = a->ms();
    uint8_t run;
    if (!r->ready || now - r->t < 1000u) return;
    r->t += 1000u;
    if (now - r->t >= 1000u) r->t = now;
    run = (uint8_t)(r->n && a->run(r->name, r->n) > 0);
    if (run != r->run) { r->run = run; a->changed(r, 4); if (run) { r->starts++; a->changed(r, 3); r->dirty = 1; } }
    if (run) { r->sec++; r->dirty = 1; a->changed(r, 2); sum(r, a); }
    if (r->dirty && ++r->kept >= KEEP_S) { r->kept = 0; r->dirty = 0; a->keep(r); }
}

const sd_class sota_plug __attribute__((section(".hdr"), used)) =
    { SD_MAGIC, SD_ABI3, CL_RESOURCE, sizeof(rs_t), 7, 4, 0, rs_make, rs_set, rs_get, rs_call, rs_loop, 0 };
