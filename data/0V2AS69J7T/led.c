// Output: LED, RGB LED or relay.
#include "map.h"
#include "svc.h"
#include "res.h"

typedef struct { int32_t pin; uint8_t on, inv, ready, color, g, b, slow, cut; int32_t period, from, to; uint32_t t0, duty; sd_map map; int32_t input; sd_svc svc; uint8_t real; sd_res res; } led_t;

static uint32_t udiv(uint32_t n, uint32_t d) {
    uint32_t q = 0, bit = 1;
    while (d < n && !(d & 0x80000000u)) { d <<= 1; bit <<= 1; }
    while (bit) { if (n >= d) { n -= d; q |= bit; } d >>= 1; bit >>= 1; }
    return q;
}

static void chan(led_t *l, const sd_api *a, int32_t pin, uint32_t lit) { if (pin >= 0) a->pin_write((uint32_t)pin, lit ^ l->inv); }

static void out(led_t *l, const sd_api *a) {
    uint32_t lit;
    if (!l->ready) return;
    lit = svc_pick(&l->svc, l->on) != 0;
    chan(l, a, l->pin - 1, lit && (!l->color || (l->color & 1)));
    chan(l, a, (int32_t)l->g - 1, lit && (l->color & 2));
    chan(l, a, (int32_t)l->b - 1, lit && (l->color & 4));
    if (lit != l->real) { l->real = (uint8_t)lit; a->changed(l, 18); }
    res_mark(&l->res, a, l, (int)lit);
}

static uint32_t share(const led_t *l, int32_t v) {
    int32_t lo = l->from, hi = l->to;
    uint32_t span, d;
    if (lo == hi) { lo = 0; hi = 255; }
    if (hi > lo) { if (v <= lo) return 0; if (v >= hi) return 1000; span = (uint32_t)hi - (uint32_t)lo; d = (uint32_t)v - (uint32_t)lo; }
    else { if (v >= lo) return 0; if (v <= hi) return 1000; span = (uint32_t)lo - (uint32_t)hi; d = (uint32_t)lo - (uint32_t)v; }
    while (span > 4000000u) { span >>= 1; d >>= 1; }
    return udiv(d * 1000u + span / 2, span);
}

static void slow(led_t *l, const sd_api *a) {
    uint32_t sec = (uint32_t)(l->period > 0 ? l->period : 10), per = sec * 1000u, el = a->ms() - l->t0, lit, on = sec * l->duty, min = sec * 20u;
    if (el >= per) { l->t0 += per; el -= per; l->cut = 0; if (el >= per) { l->t0 += el; el = 0; } }
    if (on < min) on = 0; else if (per - on < min) on = per;
    lit = !l->cut && el < on;
    if (lit == l->on) return;
    if (!lit) l->cut = 1;
    l->on = (uint8_t)lit;
    out(l, a);
    a->changed(l, 1);
}

static void seen(led_t *l, const sd_api *a, int32_t v) { if (v != l->input) { l->input = v; a->changed(l, 13); } }

static void duty(led_t *l, const sd_api *a, uint32_t d, int now) {
    if (now) { int same = l->from == l->to; l->t0 = a->ms(); l->cut = 0; seen(l, a, d ? (same ? 255 : l->to) : (same ? 0 : l->from)); }
    if (d != l->duty) { l->duty = d; a->changed(l, 12); }
    if (l->ready) slow(l, a);
}

static void mode(led_t *l, const sd_api *a, uint32_t m) {
    if (l->pin) a->pin_mode((uint32_t)l->pin - 1, m);
    if (l->g) a->pin_mode((uint32_t)l->g - 1, m);
    if (l->b) a->pin_mode((uint32_t)l->b - 1, m);
}

static int led_make(void *s, const sd_api *a) {
    led_t *l = s;
    mode(l, a, 1);
    l->ready = 1;
    svc_sync(&l->svc, a);
    if (l->slow) { l->on = 0; l->duty = 0; l->cut = 0; l->t0 = a->ms(); }
    out(l, a);
    return SD_OK;
}

static int led_set(void *s, const sd_api *a, uint32_t slot, const bl_val *v) {
    led_t *l = s;
    if ((slot == 0 || slot == 4 || slot == 5) && v->type == BL_INT && v->v.i >= -1 && v->v.i <= SD_PIN_MAX) {
        if (l->ready) mode(l, a, 0);
        if (slot == 0) l->pin = v->v.i + 1;
        else if (slot == 4) l->g = (uint8_t)(v->v.i + 1);
        else l->b = (uint8_t)(v->v.i + 1);
        if (l->ready) mode(l, a, 1);
    } else if (slot == 1 && v->type == BL_BOOL) {
        if (l->slow && l->ready) { duty(l, a, v->v.u ? 1000 : 0, 1); return SD_OK; }
        l->on = (uint8_t)v->v.u;
    } else if (slot == 2 && v->type == BL_BOOL) l->inv = (uint8_t)v->v.u;
    else if (slot == 3 && v->type == BL_INT && v->v.i >= 0 && v->v.i <= 7) l->color = (uint8_t)v->v.i;
    else if (slot == 6 && v->type == BL_BOOL) {
        l->slow = (uint8_t)v->v.u;
        if (l->slow && l->ready) duty(l, a, l->on ? 1000 : 0, 1);
    } else if (slot == 7 && v->type == BL_INT && v->v.i >= 0 && v->v.i <= 3600) l->period = v->v.i;
    else if (slot == 8 && v->type == BL_INT) l->from = v->v.i;
    else if (slot == 9 && v->type == BL_INT) l->to = v->v.i;
    else if (slot == 10) return map_name(&l->map, v);
    else if (slot == 11) return map_rows(&l->map, a, v);
    else if (slot == 12 || slot == 13) return SD_OK;
    else if (slot == 14) { int r = svc_names(&l->svc, a, v); if (r != SD_OK) return r; if (l->ready && svc_sync(&l->svc, a)) a->changed(l, 17); }
    else if (slot == 15) { int r = svc_value(&l->svc.off, v); if (r != SD_OK) return r; }
    else if (slot == 16) { int r = svc_value(&l->svc.on, v); if (r != SD_OK) return r; }
    else if (slot == 17 || slot == 18) return SD_OK;
    else if (slot == 19) { int r = res_name(&l->res, a, l, v); if (r != SD_OK) return r; }
    else return SD_BAD_SLOT;
    out(l, a);
    return SD_OK;
}

static int led_get(void *s, const sd_api *a, uint32_t slot, bl_val *v) {
    led_t *l = s;
    (void)a;
    if (slot > 19) return SD_BAD_SLOT;
    if (slot == 19) { res_text(&l->res, v); return SD_OK; }
    if (slot == 14) { svc_text(&l->svc, v); return SD_OK; }
    if (slot == 18) { v->type = BL_BOOL; v->v.u = l->real; return SD_OK; }
    if (slot >= 15) { v->type = BL_INT; v->v.i = slot == 15 ? l->svc.off : slot == 16 ? l->svc.on : (l->svc.known ? l->svc.mode : 2); return SD_OK; }
    if (slot == 13) { v->type = BL_INT; v->v.i = l->input; return SD_OK; }
    if (slot == 10 || slot == 11) { map_get(&l->map, slot == 11, v); return SD_OK; }
    if (slot == 1 || slot == 2 || slot == 6) { v->type = BL_BOOL; v->v.u = slot == 1 ? l->on : slot == 2 ? l->inv : l->slow; return SD_OK; }
    v->type = BL_INT;
    if (slot >= 7) {
        int same = l->from == l->to;
        v->v.i = slot == 7 ? (l->period > 0 ? l->period : 10) : slot == 8 ? (same ? 0 : l->from) : slot == 9 ? (same ? 255 : l->to) : (int32_t)udiv(l->duty + 5, 10);
    } else v->v.i = slot == 0 ? l->pin - 1 : slot == 3 ? l->color : (int32_t)(slot == 4 ? l->g : l->b) - 1;
    return SD_OK;
}

static int led_call(void *s, const sd_api *a, uint32_t point, bl_it *args) {
    led_t *l = s;
    bl_val v;
    if (point > 3) return SD_BAD_POINT;
    if (point == 3) {
        if (!a->arg(args, &v) || (v.type != BL_BOOL && v.type != BL_INT)) return SD_BAD_SLOT;
        if (l->slow) { if (v.type == BL_INT) { seen(l, a, v.v.i); duty(l, a, share(l, map_look(&l->map, v.v.i)), 0); } else duty(l, a, v.v.u ? 1000 : 0, 1); return SD_OK; }
        l->on = (uint8_t)(v.type == BL_BOOL ? v.v.u != 0 : v.v.i != 0);
    } else if (l->slow) { duty(l, a, point == 0 ? 1000 : point == 1 ? 0 : l->duty ? 0 : 1000, 1); return SD_OK; }
    else l->on = point == 0 ? 1 : point == 1 ? 0 : !l->on;
    out(l, a);
    a->changed(s, 1);
    return SD_OK;
}

static void led_loop(void *s, const sd_api *a) {
    led_t *l = s;
    if (!l->ready) return;
    if (svc_tick(&l->svc, a)) { a->changed(l, 17); out(l, a); }
    if (l->slow) slow(l, a);
}

static void led_drop(void *s, const sd_api *a) { map_drop(&((led_t *)s)->map, a); svc_drop(&((led_t *)s)->svc, a); res_drop(&((led_t *)s)->res, a, s); mode(s, a, 0); }

const sd_class sota_plug __attribute__((section(".hdr"), used)) =
    { SD_MAGIC, SD_ABI3, CL_LED, sizeof(led_t), 20, 20, 0, led_make, led_set, led_get, led_call, led_loop, led_drop };
