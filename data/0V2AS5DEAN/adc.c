// Analog input.
#include "map.h"
#include "res.h"

typedef struct { int32_t period, delta, value, raw; uint32_t t; sd_map map; uint8_t ready; sd_res res;
                 int32_t pin, warm; uint32_t tm; uint8_t mins, ok, got, told; } adc_t;

static void say(adc_t *d, const sd_api *a) {
    bl_val v;
    a->changed(d, 2);
    v.type = BL_INT; v.v.i = d->value;
    a->emit_v(d, 0, &v);
}

static int measure(const adc_t *d, const sd_api *a, int32_t *raw) {
#ifdef ESP32
    uint32_t mv;
    if (!d->pin) return 0;
    mv = a->adc_mv((uint32_t)d->pin - 1u);
    if (!mv) return 0;
    *raw = (int32_t)mv;
#else
    (void)d;
    *raw = (int32_t)a->adc_read();
#endif
    return 1;
}

static int hot(const adc_t *d) { return d->mins >= d->warm; }

static void state(adc_t *d, const sd_api *a, int got) {
    uint8_t ok = (uint8_t)(got && hot(d));
    if (ok == d->ok) return;
    d->ok = ok;
    a->changed(d, 8);
    if (ok && d->warm && !d->told) { d->told = 1; say(d, a); }
}

static void take(const adc_t *d, const sd_api *a) {
#ifdef ESP32
    if (d->pin && a->pin_mode) a->pin_mode((uint32_t)d->pin - 1u, 0);
#else
    (void)d; (void)a;
#endif
}

static int adc_make(void *s, const sd_api *a) {
    adc_t *d = s;
    int got;
    take(d, a);
    got = measure(d, a, &d->raw);
    d->value = map_look(&d->map, d->raw);
    d->tm = a->ms();
    d->ready = 1;
    d->got = (uint8_t)got;
    d->ok = (uint8_t)(got && hot(d));
    res_mark(&d->res, a, d, 1);
    return SD_OK;
}

static int adc_set(void *s, const sd_api *a, uint32_t slot, const bl_val *v) {
    adc_t *d = s;
    if (slot == 2 || slot == 8) return SD_OK;
    if (slot == 6) {
        if (v->type != BL_INT || v->v.i < -1 || v->v.i > SD_PIN_MAX) return SD_BAD_SLOT;
        d->pin = v->v.i + 1;
        d->t = 0;
        if (d->ready) take(d, a);
        return SD_OK;
    }
    if (slot == 7) {
        if (v->type != BL_INT || v->v.i < 0 || v->v.i > 60) return SD_BAD_SLOT;
        d->warm = v->v.i;
        return SD_OK;
    }
    if (slot == 5) { int r = res_name(&d->res, a, d, v); if (r == SD_OK && d->ready) res_mark(&d->res, a, d, 1); return r; }
    if (slot == 3) return map_name(&d->map, v);
    if (slot == 4) {
        int r = map_rows(&d->map, a, v);
        if (r == SD_OK && d->ready) { int32_t now = map_look(&d->map, d->raw); if (now != d->value) { d->value = now; if (d->ok) say(d, a); } }
        return r;
    }
    if (v->type != BL_INT || v->v.i < 0) return SD_BAD_SLOT;
    if (slot == 0) d->period = v->v.i;
    else if (slot == 1) d->delta = v->v.i;
    else return SD_BAD_SLOT;
    return SD_OK;
}

static int adc_get(void *s, const sd_api *a, uint32_t slot, bl_val *v) {
    adc_t *d = s;
    (void)a;
    if (slot > 8) return SD_BAD_SLOT;
    if (slot >= 6) { v->type = BL_INT; v->v.i = slot == 6 ? d->pin - 1 : slot == 7 ? d->warm : d->ok; return SD_OK; }
    if (slot == 5) { res_text(&d->res, v); return SD_OK; }
    if (slot >= 3) { map_get(&d->map, slot == 4, v); return SD_OK; }
    v->type = BL_INT;
    v->v.i = slot == 0 ? d->period : slot == 1 ? d->delta : d->value;
    return SD_OK;
}

static void adc_loop(void *s, const sd_api *a) {
    adc_t *d = s;
    uint32_t t = a->ms();
    int32_t raw = 0, diff, now;
    int got;
    while (d->mins < 61 && t - d->tm >= 60000u) { d->tm += 60000u; d->mins++; }
    if (d->t && t - d->t < (uint32_t)(d->period ? d->period : 200)) { if (!d->ok && d->warm) state(d, a, d->got); return; }
    d->t = t ? t : 1;
    got = measure(d, a, &raw);
    d->got = (uint8_t)got;
    if (got) {
        diff = raw - d->raw;
        if (diff < 0) diff = -diff;
        if (diff >= (d->delta ? d->delta : 8)) {
            d->raw = raw;
            now = map_look(&d->map, raw);
            if (!d->map.rows || now != d->value) {
                d->value = now;
                if (d->ok) say(d, a);
            }
        }
    }
    state(d, a, got);
}

static void adc_drop(void *s, const sd_api *a) { map_drop(&((adc_t *)s)->map, a); res_drop(&((adc_t *)s)->res, a, s); }

const sd_class sota_plug __attribute__((section(".hdr"), used)) =
    { SD_MAGIC, SD_ABI3, CL_ADC, sizeof(adc_t), 9, 8, 0, adc_make, adc_set, adc_get, 0, adc_loop, adc_drop };
