// Timer: an event after a period.
#include "disp.h"

typedef struct { int32_t interval, autostop, count; uint32_t t; uint8_t enable, run, ready; } tm_t;

static void turn(tm_t *m, const sd_api *a, uint32_t on) {
    bl_val v;
    m->run = (uint8_t)on;
    a->changed(m, 3);
    if (!m->ready) return;
    v.type = BL_BOOL;
    v.v.u = on;
    a->emit_v(m, 2, &v);
}

static void start(tm_t *m, const sd_api *a) {
    m->count = 0;
    if (m->run) return;
    m->t = a->ms();
    turn(m, a, 1);
}

static void stop(tm_t *m, const sd_api *a) {
    if (!m->run) return;
    turn(m, a, 0);
    a->emit(m, 1);
}

static int tm_make(void *s, const sd_api *a) {
    tm_t *m = s;
    if (m->enable) start(m, a);
    m->ready = 1;
    return SD_OK;
}

static int tm_set(void *s, const sd_api *a, uint32_t slot, const bl_val *v) {
    tm_t *m = s;
    if (slot == 0 && v->type == BL_INT && v->v.i >= 0) m->interval = v->v.i;
    else if (slot == 2 && v->type == BL_INT && v->v.i >= 0) m->autostop = v->v.i;
    else if (slot == 1 && v->type == BL_BOOL) {
        m->enable = (uint8_t)v->v.u;
        if (m->ready) { if (m->enable) start(m, a); else stop(m, a); }
    } else return SD_BAD_SLOT;
    return SD_OK;
}

static int tm_get(void *s, const sd_api *a, uint32_t slot, bl_val *v) {
    tm_t *m = s;
    (void)a;
    if (slot > 3) return SD_BAD_SLOT;
    if (slot == 1 || slot == 3) { v->type = BL_BOOL; v->v.u = slot == 1 ? m->enable : m->run; return SD_OK; }
    v->type = BL_INT;
    v->v.i = slot == 0 ? m->interval : m->autostop;
    return SD_OK;
}

static int tm_call(void *s, const sd_api *a, uint32_t point, bl_it *args) {
    bl_val v;
    if (point == 0) start(s, a);
    else if (point == 1) stop(s, a);
    else if (point == 2) { if (((tm_t *)s)->run) stop(s, a); else start(s, a); }
    else if (point == 3) {
        if (!a->arg(args, &v) || (v.type != BL_BOOL && v.type != BL_INT)) return SD_BAD_SLOT;
        if (v.type == BL_BOOL ? v.v.u != 0 : v.v.i != 0) start(s, a); else stop(s, a);
    } else return SD_BAD_POINT;
    return SD_OK;
}

static void tm_loop(void *s, const sd_api *a) {
    tm_t *m = s;
    if (!m->run) return;
    uint32_t now = a->ms(), step = (uint32_t)(m->interval ? m->interval : 1000);
    if (now - m->t < step) return;
    m->t += step;
    if (now - m->t >= step) m->t = now;
    if (m->autostop) m->count++;
    a->emit(s, 0);
    if (m->autostop && m->count >= m->autostop) stop(m, a);
}

const sd_class sota_plug __attribute__((section(".hdr"), used)) =
    { SD_MAGIC, SD_ABI, CL_TIMER, sizeof(tm_t), 4, 3, 0, tm_make, tm_set, tm_get, tm_call, tm_loop, 0 };
