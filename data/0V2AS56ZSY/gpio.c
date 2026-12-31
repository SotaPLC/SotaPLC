// Digital pin: input or output.
#include "disp.h"

typedef struct { int32_t pin; uint32_t t; uint8_t mode, value, inv, ready, raw; } gp_t;
#define PIN(g) ((uint32_t)(g)->pin - 1)

static void out(gp_t *g, const sd_api *a) { if (g->ready && g->mode == 1 && g->pin) a->pin_write(PIN(g), (uint32_t)(g->value ^ g->inv)); }

static int gp_make(void *s, const sd_api *a) {
    gp_t *g = s;
    g->ready = 1;
    if (!g->pin) return SD_OK;
    a->pin_mode(PIN(g), g->mode);
    if (g->mode == 1) out(g, a);
    else g->raw = g->value = (uint8_t)((a->pin_read(PIN(g)) != 0) ^ g->inv);
    return SD_OK;
}

static int gp_set(void *s, const sd_api *a, uint32_t slot, const bl_val *v) {
    gp_t *g = s;
    if (slot == 0 && v->type == BL_INT && v->v.i >= -1 && v->v.i <= SD_PIN_MAX) {
        if (g->ready && g->pin) a->pin_mode(PIN(g), 0);
        g->pin = v->v.i + 1;
        if (g->ready && g->pin) a->pin_mode(PIN(g), g->mode);
    } else if (slot == 1 && v->type == BL_INT && v->v.i >= 0 && v->v.i <= 2) {
        if (g->ready && g->mode != 1 && v->v.i == 1 && g->value) { g->value = 0; a->changed(s, 2); }
        g->mode = (uint8_t)v->v.i;
        if (g->ready && g->pin) a->pin_mode(PIN(g), g->mode);
    } else if (slot == 2 && (v->type == BL_BOOL || v->type == BL_INT)) {
        if (g->mode == 1) g->value = (uint8_t)(v->type == BL_BOOL ? v->v.u != 0 : v->v.i != 0);
    } else if (slot == 3 && v->type == BL_BOOL) g->inv = (uint8_t)v->v.u;
    else return SD_BAD_SLOT;
    out(g, a);
    return SD_OK;
}

static int gp_get(void *s, const sd_api *a, uint32_t slot, bl_val *v) {
    gp_t *g = s;
    (void)a;
    if (slot > 3) return SD_BAD_SLOT;
    if (slot < 2) { v->type = BL_INT; v->v.i = slot ? g->mode : g->pin - 1; return SD_OK; }
    v->type = BL_BOOL;
    v->v.u = slot == 2 ? g->value : g->inv;
    return SD_OK;
}

static int gp_call(void *s, const sd_api *a, uint32_t point, bl_it *args) {
    gp_t *g = s;
    bl_val v;
    if (point > 3 || g->mode != 1) return SD_BAD_POINT;
    if (point == 3) {
        if (!a->arg(args, &v) || (v.type != BL_BOOL && v.type != BL_INT)) return SD_BAD_SLOT;
        g->value = (uint8_t)(v.type == BL_BOOL ? v.v.u != 0 : v.v.i != 0);
    } else g->value = (uint8_t)(point == 0 ? 1 : point == 1 ? 0 : !g->value);
    out(g, a);
    a->changed(s, 2);
    return SD_OK;
}

static void gp_loop(void *s, const sd_api *a) {
    gp_t *g = s;
    if (g->mode == 1 || !g->pin) return;
    uint8_t now = (uint8_t)((a->pin_read(PIN(g)) != 0) ^ g->inv);
    uint32_t t = a->ms();
    if (now != g->raw) { g->raw = now; g->t = t; return; }
    if (now == g->value || t - g->t < 20) return;
    g->value = now;
    a->changed(s, 2);
    a->emit(s, 0);
    a->emit(s, now ? 1 : 2);
}

static void gp_drop(void *s, const sd_api *a) { gp_t *g = s; if (g->pin) a->pin_mode(PIN(g), 0); }

const sd_class sota_plug __attribute__((section(".hdr"), used)) =
    { SD_MAGIC, SD_ABI, CL_GPIO, sizeof(gp_t), 4, 4, 0, gp_make, gp_set, gp_get, gp_call, gp_loop, gp_drop };
