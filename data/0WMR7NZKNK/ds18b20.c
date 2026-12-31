// DS18B20 temperature sensor on a 1-Wire line.
#include "disp.h"

#define MAXF 16
enum { IDLE, CONV, SEEK, SCONV, SREAD };

typedef struct {
    uint8_t n, k, done;
    int8_t last;
    uint8_t rom[MAXF][8], ok[MAXF];
    int16_t raw[MAXF];
    char text[MAXF * 24 + 1];
} ds_find;

typedef struct {
    int32_t pin, period, bits;
    uint32_t t, tc;
    int16_t tenths;
    uint8_t rom[8], has_rom, cfg, phase, state, seek, want, go, scan_want, fresh, n85, up;
    uint8_t wrote, real;
    char ts[8], rt[17];
    ds_find *f;
} ds_t;

uint8_t ds_crc8(const uint8_t *p, int n) {
    uint8_t c = 0;
    while (n--) { uint8_t b = *p++; for (int i = 0; i < 8; i++) { uint8_t m = (c ^ b) & 1; c >>= 1; if (m) c ^= 0x8C; b >>= 1; } }
    return c;
}

static int32_t tenths(int16_t raw) { int32_t r = raw; return r < 0 ? -((-r * 10 + 8) >> 4) : (r * 10 + 8) >> 4; }

int ds_text(int16_t raw, char *out) {
    int32_t n = tenths(raw);
    int k = 0, lead = 0;
    uint32_t a = n < 0 ? (uint32_t)-n : (uint32_t)n, d;
    if (n < 0) out[k++] = '-';
    for (d = 0; a >= 1000; a -= 1000) d++;
    if (d) { out[k++] = (char)('0' + d); lead = 1; }
    for (d = 0; a >= 100; a -= 100) d++;
    if (d || lead) out[k++] = (char)('0' + d);
    for (d = 0; a >= 10; a -= 10) d++;
    out[k++] = (char)('0' + d);
    out[k++] = '.';
    out[k++] = (char)('0' + a);
    out[k] = 0;
    return k;
}

static void hex(const uint8_t *r, char *o) {
    for (uint32_t i = 0; i < 16; i++) {
        uint32_t n = (uint32_t)(r[i >> 1] >> ((i & 1u) ? 0 : 4)) & 15u;
        o[i] = (char)(n + (n < 10 ? '0' : 'A' - 10));
    }
    o[16] = 0;
}

static void text(bl_val *v, const char *s) {
    uint32_t n = 0;
    while (s[n]) n++;
    v->type = BL_STR; v->v.s.p = (const uint8_t *)s; v->v.s.n = n;
}

static uint32_t gpio(const ds_t *d) { return (uint32_t)d->pin - 1u; }
static uint32_t period(const ds_t *d) { return d->period <= 0 ? 10000u : d->period < 1000 ? 1000u : (uint32_t)d->period; }
static int32_t bits(const ds_t *d) { return 12 - d->bits; }
static uint32_t conv_ms(int32_t b) { return 94u << (b - 9); }

static int ok(const ds_t *d) { return d->fresh && !d->state; }
static void say_state(ds_t *d, const sd_api *a, uint8_t s) { int was = ok(d); if (d->state != s) { d->state = s; a->changed(d, 5); } if (ok(d) != was) a->changed(d, 8); }

static void fail(ds_t *d, const sd_api *a, uint8_t why) {
    bl_val v;
    d->phase = IDLE; d->want = 0; d->go = 0;
    d->cfg = 0; d->wrote = 0; d->real = 0;
    d->n85 = 0;
    say_state(d, a, why);
    v.type = BL_INT; v.v.i = why;
    a->emit_v(d, 1, &v);
}

static void select_(const ds_t *d, const sd_api *a, const uint8_t *rom) {
    uint32_t p = gpio(d);
    if (!rom) { a->ow(p, 1, 0xCC); return; }
    a->ow(p, 1, 0x55);
    for (int i = 0; i < 8; i++) a->ow(p, 1, rom[i]);
}

static int read9(const ds_t *d, const sd_api *a, const uint8_t *rom, uint8_t *s) {
    uint32_t p = gpio(d);
    int ff = 1;
    select_(d, a, rom);
    a->ow(p, 1, 0xBE);
    for (int i = 0; i < 9; i++) { s[i] = (uint8_t)a->ow(p, 2, 0); ff &= s[i] == 0xFF; }
    return ff ? 4 : ds_crc8(s, 9) ? 3 : 0;
}

static void accept(ds_t *d, const sd_api *a, int16_t raw) {
    int32_t t = tenths(raw);
    int ch = !d->fresh || t != d->tenths, was = ok(d);
    bl_val v;
    if (d->state) { d->state = 0; a->changed(d, 5); }
    d->tenths = (int16_t)t; d->fresh = 1;
    if (!was) a->changed(d, 8);
    ds_text(raw, d->ts);
    if (ch) a->changed(d, 4);
    if (ch || d->want) { text(&v, d->ts); a->emit_v(d, 0, &v); }
    d->want = 0;
}

static int next(ds_t *d, const sd_api *a) {
    ds_find *f = d->f;
    uint32_t p = gpio(d);
    uint8_t *r = f->rom[f->n];
    int zero = -1, rs = a->ow(p, 0, 0);
    if (rs <= 0) return rs ? -1 : 0;
    a->ow(p, 1, 0xF0);
    if (f->n) for (int i = 0; i < 8; i++) r[i] = f->rom[f->n - 1][i];
    for (int i = 0; i < 64; i++) {
        int want = i < f->last ? r[i / 8] >> (i % 8) & 1 : i == f->last;
        int32_t t = a->ow(p, 3, (uint32_t)want);
        if (t < 0 || (t & 3) == 3) return -1;
        int dir = (int)(t >> 2 & 1);
        if (!(t & 3) && !dir) zero = i;
        if (dir) r[i / 8] |= (uint8_t)(1u << (i % 8)); else r[i / 8] &= (uint8_t)~(1u << (i % 8));
    }
    f->last = (int8_t)zero;
    if (zero < 0) f->done = 1;
    return ds_crc8(r, 8) ? -1 : 1;
}

static void found_text(ds_find *f) {
    int k = 0;
    for (int i = 0; i < f->n; i++) {
        if (i) f->text[k++] = '\n';
        hex(f->rom[i], f->text + k); k += 16;
        f->text[k++] = '\t';
        if (f->ok[i]) k += ds_text(f->raw[i], f->text + k);
    }
    f->text[k] = 0;
}

static void scan_end(ds_t *d, const sd_api *a) {
    if (d->f) found_text(d->f);
    d->phase = IDLE; d->seek = 0;
    a->changed(d, 6); a->changed(d, 7);
}

static void forget(ds_t *d, const sd_api *a) {
    int was = ok(d);
    d->cfg = 0; d->wrote = 0; d->real = 0; d->n85 = 0;
    if (d->fresh) { d->fresh = 0; a->changed(d, 4); }
    if (was) a->changed(d, 8);
}

static void ds_loop_(ds_t *d, const sd_api *a) {
    uint32_t now = a->ms(), p = gpio(d);
    uint8_t s[9];
    int r;
    if (!d->pin) return;
    switch (d->phase) {
    case IDLE:
        if (d->scan_want) {
            d->scan_want = 0;
            if (!d->f) d->f = a->mem(0, sizeof *d->f);
            if (!d->f) { d->seek = 0; a->changed(d, 7); return; }
            d->f->n = 0; d->f->done = 0; d->f->last = -1; d->f->text[0] = 0;
            d->phase = SEEK;
            return;
        }
        if (!d->want && !d->go && now - d->t < period(d)) return;
        d->t = now; d->go = 0;
        r = a->ow(p, 0, 0);
        if (r <= 0) { fail(d, a, r < 0 ? 2 : 1); return; }
        select_(d, a, d->has_rom ? d->rom : 0);
        if (d->cfg != bits(d)) {
            a->ow(p, 1, 0x4E); a->ow(p, 1, 0x4B); a->ow(p, 1, 0x46); a->ow(p, 1, (uint32_t)((bits(d) - 9) << 5 | 0x1F));
            d->cfg = (uint8_t)bits(d); d->wrote = 1; d->go = 1;
            return;
        }
        a->ow(p, 1, 0x44);
        d->tc = now; d->phase = CONV;
        return;
    case CONV:
        if (now - d->tc < conv_ms(d->real > bits(d) ? d->real : bits(d))) return;
        d->phase = IDLE;
        r = a->ow(p, 0, 0);
        if (r <= 0) { fail(d, a, r < 0 ? 2 : 1); return; }
        r = read9(d, a, d->has_rom ? d->rom : 0, s);
        if (r) { fail(d, a, (uint8_t)r); return; }
        r = 9 + (s[4] >> 5 & 3);
        if (r != bits(d) && r != d->real) {
            if (!d->wrote) { d->cfg = 0; d->go = 1; say_state(d, a, 5); return; }
            d->real = (uint8_t)r;
            if (r > bits(d)) { d->go = 1; say_state(d, a, 5); return; }
        }
        if (r == bits(d)) d->real = 0;
        d->wrote = 0;
        if ((s[0] | s[1] << 8) == 0x0550 && !d->n85) {
            d->n85 = 1; d->go = 1; say_state(d, a, 5);
            return;
        }
        if ((s[0] | s[1] << 8) != 0x0550) d->n85 = 0;
        accept(d, a, (int16_t)(s[0] | s[1] << 8));
        return;
    case SEEK:
        if (d->f->done || d->f->n >= MAXF) {
            if (!d->f->n || a->ow(p, 0, 0) <= 0) { scan_end(d, a); return; }
            a->ow(p, 1, 0xCC); a->ow(p, 1, 0x44);
            d->tc = now; d->phase = SCONV;
            return;
        }
        r = next(d, a);
        if (r > 0) { d->f->ok[d->f->n] = 0; d->f->n++; }
        else d->f->done = 1;
        return;
    case SCONV:
        if (now - d->tc < conv_ms(12)) return;
        d->f->k = 0; d->phase = SREAD;
        return;
    case SREAD:
        if (d->f->k < d->f->n) {
            ds_find *f = d->f;
            f->ok[f->k] = a->ow(p, 0, 0) > 0 && !read9(d, a, f->rom[f->k], s);
            f->raw[f->k] = (int16_t)(s[0] | s[1] << 8);
            f->k++;
        }
        if (d->f->k >= d->f->n) scan_end(d, a);
        return;
    }
}

static void ds_loop(void *s, const sd_api *a) { ds_loop_(s, a); }

static int ds_make(void *s, const sd_api *a) {
    ds_t *d = s;
    d->up = 1; d->phase = IDLE;
    if (!d->pin) { d->state = 6; return SD_OK; }
    a->pin_mode(gpio(d), 2);
    d->t = a->ms() - period(d) + 1000u;
    return SD_OK;
}

static int unhex(int c) { return c >= '0' && c <= '9' ? c - '0' : c >= 'A' && c <= 'F' ? c - 'A' + 10 : c >= 'a' && c <= 'f' ? c - 'a' + 10 : -1; }

static int ds_set(void *s, const sd_api *a, uint32_t slot, const bl_val *v) {
    ds_t *d = s;
    if (slot >= 4 && slot <= 8) return SD_OK;
    if (slot > 8) return SD_BAD_SLOT;
    if (slot == 3) {
        uint8_t r[8];
        if (v->type != BL_STR || (v->v.s.n != 0 && v->v.s.n != 16)) return SD_BAD_SLOT;
        for (uint32_t i = 0; i < v->v.s.n; i += 2) {
            int h = unhex(v->v.s.p[i]), l = unhex(v->v.s.p[i + 1]);
            if (h < 0 || l < 0) return SD_BAD_SLOT;
            r[i / 2] = (uint8_t)(h << 4 | l);
        }
        d->has_rom = v->v.s.n != 0;
        for (int i = 0; i < 8; i++) d->rom[i] = d->has_rom ? r[i] : 0;
        forget(d, a);
        if (d->up) {
            if (d->phase == CONV) d->phase = IDLE;
            if (d->pin) d->go = 1;
        }
        return SD_OK;
    }
    if (v->type != BL_INT) return SD_BAD_SLOT;
    if (slot == 0) {
        if (v->v.i < -1 || v->v.i > SD_PIN_MAX) return SD_BAD_SLOT;
        if (d->pin == v->v.i + 1) return SD_OK;
        if (d->up && d->pin) a->pin_mode(gpio(d), 0);
        d->pin = v->v.i + 1;
        forget(d, a);
        if (d->up) {
            if (d->seek) { d->scan_want = 0; if (d->f) d->f->n = 0; scan_end(d, a); }
            else if (d->phase == CONV) d->phase = IDLE;
            if (d->pin) { a->pin_mode(gpio(d), 2); d->go = 1; if (d->state == 6) say_state(d, a, 0); }
            else say_state(d, a, 6);
        }
        return SD_OK;
    }
    if (slot == 1) { if (v->v.i < 0) return SD_BAD_SLOT; d->period = v->v.i; return SD_OK; }
    if (v->v.i < 0 || v->v.i > 3) return SD_BAD_SLOT;
    d->bits = v->v.i;
    return SD_OK;
}

static int ds_get(void *s, const sd_api *a, uint32_t slot, bl_val *v) {
    ds_t *d = s;
    (void)a;
    switch (slot) {
    case 0: v->type = BL_INT; v->v.i = d->pin - 1; return SD_OK;
    case 1: v->type = BL_INT; v->v.i = (int32_t)period(d); return SD_OK;
    case 2: v->type = BL_INT; v->v.i = d->bits; return SD_OK;
    case 3: if (d->has_rom) hex(d->rom, d->rt); else d->rt[0] = 0; text(v, d->rt); return SD_OK;
    case 4: if (!d->fresh) v->type = BL_NULL; else text(v, d->ts); return SD_OK;
    case 5: v->type = BL_INT; v->v.i = d->state; return SD_OK;
    case 6: text(v, d->f ? d->f->text : d->rt + 16); return SD_OK;
    case 7: v->type = BL_INT; v->v.i = d->seek; return SD_OK;
    case 8: v->type = BL_BOOL; v->v.u = (uint32_t)ok(d); return SD_OK;
    }
    return SD_BAD_SLOT;
}

static int ds_call(void *s, const sd_api *a, uint32_t point, bl_it *args) {
    ds_t *d = s;
    (void)args;
    if (point == 0) { d->want = 1; return SD_OK; }
    if (point == 1) {
        if (d->pin && !d->seek) { d->seek = 1; d->scan_want = 1; a->changed(d, 7); }
        return SD_OK;
    }
    return SD_BAD_POINT;
}

static void ds_drop(void *s, const sd_api *a) {
    ds_t *d = s;
    if (d->f) { a->mem(d->f, 0); d->f = 0; }
    if (d->pin) a->pin_mode(gpio(d), 0);
}

const sd_class sota_plug __attribute__((section(".hdr"), used)) =
    { SD_MAGIC, SD_ABI4, CL_DS18B20, sizeof(ds_t), 9, 4, 0, ds_make, ds_set, ds_get, ds_call, ds_loop, ds_drop };
