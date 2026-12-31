// Pulse input: frequency and duty cycle.
#include "map.h"

typedef struct { int32_t pin, period, delta, duty, hz, value; uint32_t t; sd_map map;
                 uint8_t inv, ok, ready, on; } pulse_t;

static uint32_t udiv(uint32_t n, uint32_t d) {
    uint32_t q = 0, r = 0;
    int i;
    for (i = 31; i >= 0; i--) {
        r = (r << 1) | (n >> i & 1u);
        if (r >= d) { r -= d; q |= 1u << i; }
    }
    return q;
}

static uint32_t win(const pulse_t *d) { return (uint32_t)(d->period ? d->period : 1000); }

static void say(pulse_t *d, const sd_api *a, uint32_t point, int32_t n) {
    bl_val v;
    v.type = BL_INT; v.v.i = n;
    a->emit_v(d, point, &v);
}

static void mapped(pulse_t *d, const sd_api *a) {
    int32_t now = map_look(&d->map, d->duty);
    if (now == d->value) return;
    d->value = now;
    a->changed(d, 8);
    if (d->map.rows) say(d, a, 1, now);
}

static void start(pulse_t *d, const sd_api *a) {
    d->on = (uint8_t)(d->pin && a->pulse && a->pulse((uint32_t)d->pin - 1u, 0, 0) == 0);
    d->t = a->ms();
}

static void stop(pulse_t *d, const sd_api *a) {
    if (d->on && a->pulse) a->pulse((uint32_t)d->pin - 1u, 2, 0);
    d->on = 0;
}

static void lost(pulse_t *d, const sd_api *a) {
    if (d->hz) { d->hz = 0; a->changed(d, 7); }
    if (d->ok) { d->ok = 0; a->changed(d, 9); say(d, a, 2, 0); }
}

static int pulse_make(void *s, const sd_api *a) {
    pulse_t *d = s;
    start(d, a);
    d->value = map_look(&d->map, d->duty);
    d->ready = 1;
    return SD_OK;
}

static int pulse_set(void *s, const sd_api *a, uint32_t slot, const bl_val *v) {
    pulse_t *d = s;
    if (slot == 4) return map_name(&d->map, v);
    if (slot == 5) {
        int r = map_rows(&d->map, a, v);
        if (r == SD_OK && d->ready) mapped(d, a);
        return r;
    }
    if (slot == 2) {
        if (v->type != BL_BOOL) return SD_BAD_SLOT;
        d->inv = (uint8_t)(v->v.u != 0);
        return SD_OK;
    }
    if (v->type != BL_INT) return SD_BAD_SLOT;
    if (slot == 0) {
        if (v->v.i < -1 || v->v.i > SD_PIN_MAX) return SD_BAD_SLOT;
        if (d->ready) stop(d, a);
        d->pin = v->v.i + 1;
        if (d->ready) { start(d, a); if (!d->on) lost(d, a); }
        return SD_OK;
    }
    if (slot == 1) {
        if (v->v.i && (v->v.i < 100 || v->v.i > 60000)) return SD_BAD_SLOT;
        d->period = v->v.i;
        return SD_OK;
    }
    if (slot == 3) {
        if (v->v.i < 0 || v->v.i > 100) return SD_BAD_SLOT;
        d->delta = v->v.i;
        return SD_OK;
    }
    return SD_BAD_SLOT;
}

static int pulse_get(void *s, const sd_api *a, uint32_t slot, bl_val *v) {
    pulse_t *d = s;
    (void)a;
    if (slot > 9) return SD_BAD_SLOT;
    if (slot == 4 || slot == 5) { map_get(&d->map, slot == 5, v); return SD_OK; }
    if (slot == 2 || slot == 9) { v->type = BL_BOOL; v->v.u = slot == 2 ? d->inv : d->ok; return SD_OK; }
    v->type = BL_INT;
    v->v.i = slot == 0 ? d->pin - 1 : slot == 1 ? d->period : slot == 3 ? d->delta : slot == 6 ? d->duty : slot == 7 ? d->hz : d->value;
    return SD_OK;
}

static void pulse_loop(void *s, const sd_api *a) {
    pulse_t *d = s;
    uint32_t t = a->ms(), out[3] = {0, 0, 0}, n, span, high;
    int32_t lvl, duty, hz, diff;
    if (t - d->t < win(d)) return;
    if (!d->on) { if (d->pin && a->pulse) start(d, a); else d->t = t; return; }
    d->t = t;
    lvl = a->pulse((uint32_t)d->pin - 1u, 1, out);
    if (lvl < 0) { d->on = 0; lost(d, a); return; }
    n = out[0]; span = out[1]; high = out[2];
    if (!n || !span) {
        duty = (lvl != 0) != (d->inv != 0) ? 100 : 0;
        if (duty != d->duty) { d->duty = duty; a->changed(d, 6); }
        mapped(d, a);
        lost(d, a);
        return;
    }
    if (high > span) high = span;
    if (n <= 4000u) hz = (int32_t)udiv(n * 1000000u + (span >> 1), span);
    else { uint32_t ms = udiv(span, 1000u); hz = (int32_t)udiv(n * 1000u + (ms >> 1), ms ? ms : 1u); }
    while (span >= 0x2000000u) { span >>= 1; high >>= 1; }
    duty = (int32_t)udiv(high * 100u + (span >> 1), span);
    if (d->inv) duty = 100 - duty;
    if (hz != d->hz) { d->hz = hz; a->changed(d, 7); }
    if (!d->ok) { d->ok = 1; a->changed(d, 9); say(d, a, 2, 1); }
    diff = duty - d->duty;
    if (diff < 0) diff = -diff;
    if (diff >= (d->delta ? d->delta : 1)) {
        d->duty = duty;
        a->changed(d, 6);
        say(d, a, 0, duty);
        mapped(d, a);
    }
}

static void pulse_drop(void *s, const sd_api *a) { stop(s, a); map_drop(&((pulse_t *)s)->map, a); }

const sd_class sota_plug __attribute__((section(".hdr"), used)) =
    { SD_MAGIC, SD_ABI5, CL_PULSE, sizeof(pulse_t), 10, 6, 0, pulse_make, pulse_set, pulse_get, 0, pulse_loop, pulse_drop };
