// Termojet APE heating pump.
#include "disp.h"
#include "pump_logic.h"

typedef struct { int32_t relay, pin, sig, hz, speed, duty, watts, ewatts; uint32_t t;
                 uint8_t prof, inv, sinv, on, state, estate, ok, ready, deny, meas; } pump_t;

static uint32_t hz_now(const pump_t *d) { return (uint32_t)(d->hz ? d->hz : 2000); }

static void say(pump_t *d, const sd_api *a) {
    bl_val v;
    v.type = BL_INT; v.v.i = d->state;
    d->estate = d->state; d->ewatts = d->watts;
    a->emit_v(d, 0, &v);
}

static void out(pump_t *d, const sd_api *a) {
    int32_t duty;
    if (!d->ready) return;
    duty = d->pin && !d->deny ? pump_duty(d->speed, d->prof + 1, d->inv) : 0;
    if (d->pin && !d->deny) a->pin_pwm((uint32_t)d->pin - 1u, pump_udiv((uint32_t)duty * 1023u + 50u, 100u));
    if (duty != d->duty) { d->duty = duty; a->changed(d, 9); }
}

static void tune(pump_t *d, const sd_api *a) {
    d->deny = (uint8_t)(d->pin && a->pwm_hz && a->pwm_hz((uint32_t)d->pin - 1u, hz_now(d)) < 0);
}

static void relay(pump_t *d, const sd_api *a) {
    if (d->ready && d->relay) a->pin_write((uint32_t)d->relay - 1u, d->on);
}

static void meas_start(pump_t *d, const sd_api *a) {
    d->meas = (uint8_t)(d->sig && a->pulse && a->pulse((uint32_t)d->sig - 1u, 0, 0) == 0);
    d->t = a->ms();
}

static void meas_stop(pump_t *d, const sd_api *a) {
    if (d->meas && a->pulse) a->pulse((uint32_t)d->sig - 1u, 2, 0);
    d->meas = 0;
}

static void put(pump_t *d, const sd_api *a, int ok, uint8_t state, int32_t watts) {
    int32_t diff = watts - d->ewatts;
    if (ok != d->ok) { d->ok = (uint8_t)ok; a->changed(d, 12); }
    if (state != d->state) { d->state = state; a->changed(d, 11); }
    if (watts != d->watts) { d->watts = watts; a->changed(d, 10); }
    if (diff < 0) diff = -diff;
    if (d->state != d->estate || diff >= 2) say(d, a);
}

static int pump_make(void *s, const sd_api *a) {
    pump_t *d = s;
    d->state = d->estate = 5;
    d->ready = 1;
    if (d->relay) { a->pin_mode((uint32_t)d->relay - 1u, 1); relay(d, a); }
    if (d->pin) { a->pin_mode((uint32_t)d->pin - 1u, 1); tune(d, a); }
    out(d, a);
    meas_start(d, a);
    return SD_OK;
}

static int port(int32_t *at, const bl_val *v) {
    if (v->v.i < -1 || v->v.i > SD_PIN_MAX) return SD_BAD_SLOT;
    *at = v->v.i + 1;
    return SD_OK;
}

static int pump_set(void *s, const sd_api *a, uint32_t slot, const bl_val *v) {
    pump_t *d = s;
    int r;
    if (slot == 4 || slot == 6) {
        if (v->type != BL_BOOL) return SD_BAD_SLOT;
        if (slot == 4) { d->inv = (uint8_t)(v->v.u != 0); out(d, a); }
        else d->sinv = (uint8_t)(v->v.u != 0);
        return SD_OK;
    }
    if (v->type != BL_INT || slot > 6) return SD_BAD_SLOT;
    if (slot == 2) {
        d->hz = v->v.i < 1000 ? 1000 : v->v.i > 2500 ? 2500 : v->v.i;
        if (d->ready) { tune(d, a); out(d, a); }
        return SD_OK;
    }
    if (slot == 3) {
        if (v->v.i != 0 && v->v.i != 1) return SD_BAD_SLOT;
        d->prof = (uint8_t)v->v.i;
        out(d, a);
        return SD_OK;
    }
    if (slot == 0) {
        int32_t was = d->relay;
        if ((r = port(&d->relay, v)) != SD_OK) return r;
        if (d->ready && was != d->relay) {
            if (was) { a->pin_write((uint32_t)was - 1u, 0); a->pin_mode((uint32_t)was - 1u, 0); }
            if (d->relay) { a->pin_mode((uint32_t)d->relay - 1u, 1); relay(d, a); }
        }
        return SD_OK;
    }
    if (slot == 1) {
        int32_t was = d->pin;
        if ((r = port(&d->pin, v)) != SD_OK) return r;
        if (d->ready && was != d->pin) {
            if (was) { a->pin_pwm((uint32_t)was - 1u, 0); a->pin_mode((uint32_t)was - 1u, 0); }
            if (d->pin) { a->pin_mode((uint32_t)d->pin - 1u, 1); tune(d, a); }
            out(d, a);
        }
        return SD_OK;
    }
    {
        int32_t was = d->sig;
        if (d->ready && v->v.i >= -1 && v->v.i <= SD_PIN_MAX && was != v->v.i + 1) meas_stop(d, a);
        if ((r = port(&d->sig, v)) != SD_OK) return r;
        if (d->ready && was != d->sig) { meas_start(d, a); if (!d->meas) put(d, a, 0, 5, 0); }
        return SD_OK;
    }
}

static int pump_get(void *s, const sd_api *a, uint32_t slot, bl_val *v) {
    pump_t *d = s;
    (void)a;
    if (slot > 12) return SD_BAD_SLOT;
    if (slot == 4 || slot == 6 || slot == 8 || slot == 12) {
        v->type = BL_BOOL;
        v->v.u = slot == 4 ? d->inv : slot == 6 ? d->sinv : slot == 8 ? d->on : d->ok;
        return SD_OK;
    }
    v->type = BL_INT;
    v->v.i = slot == 0 ? d->relay - 1 : slot == 1 ? d->pin - 1 : slot == 2 ? (int32_t)hz_now(d) : slot == 3 ? d->prof
           : slot == 5 ? d->sig - 1 : slot == 7 ? d->speed : slot == 9 ? d->duty : slot == 10 ? d->watts : d->state;
    return SD_OK;
}

static int pump_call(void *s, const sd_api *a, uint32_t point, bl_it *args) {
    pump_t *d = s;
    bl_val v;
    if (point > 2) return SD_BAD_POINT;
    if (point < 2) {
        uint8_t on = (uint8_t)(point == 0);
        if (on != d->on) { d->on = on; a->changed(d, 8); }
        relay(d, a);
        return SD_OK;
    }
    if (!a->arg(args, &v) || v.type != BL_INT) return SD_BAD_SLOT;
    v.v.i = v.v.i < 0 ? 0 : v.v.i > 100 ? 100 : v.v.i;
    if (v.v.i != d->speed) { d->speed = v.v.i; a->changed(d, 7); }
    out(d, a);
    return SD_OK;
}

static void pump_loop(void *s, const sd_api *a) {
    pump_t *d = s;
    uint32_t t = a->ms(), o[3] = {0, 0, 0}, span, high;
    int32_t lvl, pct, watts;
    uint8_t st;
    if (t - d->t < 1000u) return;
    if (!d->meas) { if (d->sig && a->pulse) meas_start(d, a); else d->t = t; return; }
    d->t = t;
    lvl = a->pulse((uint32_t)d->sig - 1u, 1, o);
    if (lvl < 0) { d->meas = 0; put(d, a, 0, 5, 0); return; }
    span = o[1]; high = o[2];
    if (!o[0] || !span) { put(d, a, 0, 5, 0); return; }
    if (high > span) high = span;
    while (span >= 0x2000000u) { span >>= 1; high >>= 1; }
    pct = (int32_t)pump_udiv(high * 100u + (span >> 1), span);
    if (d->sinv) pct = 100 - pct;
    st = (uint8_t)pump_state(pct, &watts);
    put(d, a, 1, st, watts);
}

static void pump_drop(void *s, const sd_api *a) {
    pump_t *d = s;
    meas_stop(d, a);
    if (d->pin) { a->pin_pwm((uint32_t)d->pin - 1u, 0); a->pin_mode((uint32_t)d->pin - 1u, 0); }
    if (d->relay) { a->pin_write((uint32_t)d->relay - 1u, 0); a->pin_mode((uint32_t)d->relay - 1u, 0); }
}

const sd_class sota_plug __attribute__((section(".hdr"), used)) =
    { SD_MAGIC, SD_ABI5, CL_APEPUMP, sizeof(pump_t), 13, 7, 0, pump_make, pump_set, pump_get, pump_call, pump_loop, pump_drop };
