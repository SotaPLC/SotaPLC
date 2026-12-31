// Service mode for a group of outputs.
#include "disp.h"

typedef struct { char name[16]; uint8_t n, mode, alarm, ready; } sv_t;

static void say(sv_t *s, const sd_api *a) { if (s->ready) a->svc_set(s, s->name, s->n, s->alarm ? 0 : s->mode); }

static void fire(sv_t *s, const sd_api *a) {
    bl_val v;
    say(s, a);
    a->changed(s, 3);
    v.type = BL_INT; v.v.i = s->alarm ? 3 : s->mode;
    a->emit_v(s, 0, &v);
}

static int sv_make(void *p, const sd_api *a) {
    sv_t *s = p;
    s->ready = 1;
    say(s, a);
    return SD_OK;
}

static int sv_set(void *p, const sd_api *a, uint32_t slot, const bl_val *v) {
    sv_t *s = p;
    if (slot == 0 && v->type == BL_STR && v->v.s.n <= 15) {
        if (s->ready) a->svc_set(s, s->name, s->n, -1);
        for (uint32_t i = 0; i < 16; i++) s->name[i] = i < v->v.s.n ? (char)v->v.s.p[i] : 0;
        s->n = (uint8_t)v->v.s.n;
        say(s, a);
    } else if (slot == 1 && v->type == BL_INT && v->v.i >= 0 && v->v.i <= 2) {
        s->mode = (uint8_t)v->v.i;
        if (s->ready) fire(s, a);
    } else if (slot == 2 || slot == 3) return SD_OK;
    else return SD_BAD_SLOT;
    return SD_OK;
}

static int sv_get(void *p, const sd_api *a, uint32_t slot, bl_val *v) {
    sv_t *s = p;
    (void)a;
    if (slot > 3) return SD_BAD_SLOT;
    if (slot == 0) { v->type = BL_STR; v->v.s.p = (const uint8_t *)s->name; v->v.s.n = s->n; return SD_OK; }
    if (slot == 2) { v->type = BL_BOOL; v->v.u = s->alarm; return SD_OK; }
    v->type = BL_INT;
    v->v.i = slot == 1 ? s->mode : s->alarm ? 3 : s->mode;
    return SD_OK;
}

static int sv_call(void *p, const sd_api *a, uint32_t point, bl_it *args) {
    sv_t *s = p;
    bl_val v;
    if (point > 1) return SD_BAD_POINT;
    if (!a->arg(args, &v)) return SD_BAD_SLOT;
    if (point == 0) {
        int32_t m = -1;
        if (v.type == BL_INT) m = v.v.i;
        else if (v.type == BL_STR && v.v.s.n == 1) m = (int32_t)v.v.s.p[0] - '0';
        if (m < 0 || m > 2) return SD_BAD_SLOT;
        if ((uint8_t)m == s->mode) return SD_OK;
        s->mode = (uint8_t)m;
        a->changed(s, 1);
        fire(s, a);
        a->keep(s);
    } else {
        uint8_t on;
        if (v.type != BL_BOOL && v.type != BL_INT) return SD_BAD_SLOT;
        on = (uint8_t)(v.type == BL_BOOL ? v.v.u != 0 : v.v.i != 0);
        if (on == s->alarm) return SD_OK;
        s->alarm = on;
        a->changed(s, 2);
        fire(s, a);
    }
    return SD_OK;
}

static void sv_drop(void *p, const sd_api *a) { sv_t *s = p; a->svc_set(s, s->name, s->n, -1); }

const sd_class sota_plug __attribute__((section(".hdr"), used)) =
    { SD_MAGIC, SD_ABI3, CL_SERVICE, sizeof(sv_t), 4, 2, 0, sv_make, sv_set, sv_get, sv_call, 0, sv_drop };
