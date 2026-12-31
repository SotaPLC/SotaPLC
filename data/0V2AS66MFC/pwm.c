// PWM output.
#include "map.h"
#include "svc.h"
#include "res.h"

typedef struct { int32_t pin, duty, real; uint8_t inv, ready; sd_map map; sd_svc svc; sd_res res; uint8_t hz, deny; } pw_t;

static uint32_t hz_of(uint32_t i) { return i == 1 ? 100u : i == 2 ? 500u : i == 3 ? 2000u : i == 4 ? 5000u : 1000u; }

static int tune(const pw_t *p, const sd_api *a, uint32_t i) {
    if (!p->pin || !a->pwm_hz) return 1;
    return a->pwm_hz((uint32_t)p->pin - 1, hz_of(i)) >= 0;
}

static void out(pw_t *p, const sd_api *a) {
    int32_t d;
    if (!p->ready) return;
    d = svc_pick(&p->svc, p->duty);
    d = d < 0 ? 0 : d > 1023 ? 1023 : d;
    if (p->deny) d = 0;
    else if (p->pin) a->pin_pwm((uint32_t)p->pin - 1, (uint32_t)(p->inv ? 1023 - d : d));
    if (d != p->real) { p->real = d; a->changed(p, 9); }
    res_mark(&p->res, a, p, d > 0);
}

static int pw_make(void *s, const sd_api *a) {
    pw_t *p = s;
    if (p->pin) a->pin_mode((uint32_t)p->pin - 1, 1);
    p->deny = (uint8_t)!tune(p, a, p->hz);
    p->ready = 1;
    svc_sync(&p->svc, a);
    out(p, a);
    return SD_OK;
}

static int pw_set(void *s, const sd_api *a, uint32_t slot, const bl_val *v) {
    pw_t *p = s;
    if (slot == 0 && v->type == BL_INT && v->v.i >= -1 && v->v.i <= SD_PIN_MAX) {
        if (p->ready && p->pin) { a->pin_pwm((uint32_t)p->pin - 1, 0); a->pin_mode((uint32_t)p->pin - 1, 0); }
        p->pin = v->v.i + 1;
        if (p->ready && p->pin) { a->pin_mode((uint32_t)p->pin - 1, 1); p->deny = (uint8_t)!tune(p, a, p->hz); }
    } else if (slot == 1 && v->type == BL_INT && v->v.i >= 0 && v->v.i <= 1023) p->duty = v->v.i;
    else if (slot == 2 && v->type == BL_BOOL) p->inv = (uint8_t)v->v.u;
    else if (slot == 3) return map_name(&p->map, v);
    else if (slot == 4) return map_rows(&p->map, a, v);
    else if (slot == 5) { int r = svc_names(&p->svc, a, v); if (r != SD_OK) return r; if (p->ready && svc_sync(&p->svc, a)) a->changed(p, 8); }
    else if (slot == 6) { int r = svc_value(&p->svc.off, v); if (r != SD_OK) return r; }
    else if (slot == 7) { int r = svc_value(&p->svc.on, v); if (r != SD_OK) return r; }
    else if (slot == 8 || slot == 9) return SD_OK;
    else if (slot == 10) { int r = res_name(&p->res, a, p, v); if (r != SD_OK) return r; }
    else if (slot == 11 && v->type == BL_INT && v->v.i >= 0 && v->v.i <= 4) {
        if (p->ready) { if (!tune(p, a, (uint32_t)v->v.i)) return SD_BAD_SLOT; p->deny = 0; }
        p->hz = (uint8_t)v->v.i;
    }
    else return SD_BAD_SLOT;
    out(p, a);
    return SD_OK;
}

static int pw_get(void *s, const sd_api *a, uint32_t slot, bl_val *v) {
    pw_t *p = s;
    (void)a;
    if (slot > 11) return SD_BAD_SLOT;
    if (slot == 11) { v->type = BL_INT; v->v.i = p->hz; return SD_OK; }
    if (slot == 10) { res_text(&p->res, v); return SD_OK; }
    if (slot == 5) { svc_text(&p->svc, v); return SD_OK; }
    if (slot > 5) { v->type = BL_INT; v->v.i = slot == 6 ? p->svc.off : slot == 7 ? p->svc.on : slot == 8 ? (p->svc.known ? p->svc.mode : 2) : p->real; return SD_OK; }
    if (slot >= 3) { map_get(&p->map, slot == 4, v); return SD_OK; }
    if (slot == 2) { v->type = BL_BOOL; v->v.u = p->inv; return SD_OK; }
    v->type = BL_INT;
    v->v.i = slot ? p->duty : p->pin - 1;
    return SD_OK;
}

static void pw_drop(void *s, const sd_api *a) {
    pw_t *p = s;
    map_drop(&p->map, a);
    svc_drop(&p->svc, a);
    res_drop(&p->res, a, p);
    if (!p->pin) return;
    if (!p->deny) a->pin_pwm((uint32_t)p->pin - 1, 0);
    a->pin_mode((uint32_t)p->pin - 1, 0);
}

static int pw_call(void *s, const sd_api *a, uint32_t point, bl_it *args) {
    pw_t *p = s;
    bl_val v;
    if (point) return SD_BAD_POINT;
    if (!a->arg(args, &v) || v.type != BL_INT) return SD_BAD_SLOT;
    if (p->map.rows) { v.v.i = map_look(&p->map, v.v.i); v.v.i = v.v.i < 0 ? 0 : v.v.i > 1023 ? 1023 : v.v.i; }
    else if (v.v.i < 0 || v.v.i > 1023) return SD_BAD_SLOT;
    p->duty = v.v.i;
    out(p, a);
    a->changed(s, 1);
    return SD_OK;
}

static void pw_loop(void *s, const sd_api *a) { pw_t *p = s; if (p->ready && svc_tick(&p->svc, a)) { a->changed(p, 8); out(p, a); } }

const sd_class sota_plug __attribute__((section(".hdr"), used)) =
    { SD_MAGIC, SD_ABI4, CL_PWM, sizeof(pw_t), 12, 12, 0, pw_make, pw_set, pw_get, pw_call, pw_loop, pw_drop };
