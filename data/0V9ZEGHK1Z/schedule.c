// Schedule: actions by time of day.
#include "disp.h"

#define ROWS 24u
#define TEXT 300u
#define DAY 86400u
#define DONE 0xFFFFFFFFu

typedef struct {
    char text[TEXT];
    uint32_t tick[ROWS];
    uint32_t t0, cyc, seen, keepAt;
    int32_t step, state;
    uint8_t mask[ROWS];
    uint8_t mode, loop, n, cur, run, ready, placed, back;
} sc_t;

static uint32_t udm(uint32_t n, uint32_t d, uint32_t *rem) {
    uint32_t q = 0, bit = 1;
    if (!d) { if (rem) *rem = 0; return 0; }
    while (d < n && !(d & 0x80000000u)) { d <<= 1; bit <<= 1; }
    while (bit) { if (n >= d) { n -= d; q |= bit; } d >>= 1; bit >>= 1; }
    if (rem) *rem = n;
    return q;
}

static void civil(uint32_t z, uint32_t *ym, uint32_t *d) {
    uint32_t era, doe, yoe, doy, mp, m;
    z += 719468u;
    era = udm(z, 146097u, &doe);
    yoe = udm(doe - udm(doe, 1460u, 0) + udm(doe, 36524u, 0) - udm(doe, 146096u, 0), 365u, 0);
    doy = doe - (365u * yoe + udm(yoe, 4u, 0) - udm(yoe, 100u, 0));
    mp = udm(5u * doy + 2u, 153u, 0);
    *d = doy - udm(153u * mp + 2u, 5u, 0) + 1u;
    m = mp < 10u ? mp + 3u : mp - 9u;
    *ym = (yoe + era * 400u + (m <= 2u ? 1u : 0u)) * 12u + m;
}

static void parse(sc_t *s) {
    uint32_t f[4], k = 0, num = 0, got = 0, col = 0, i = 0, t, j;
    uint8_t m = 0;
    s->n = 0;
    for (;; i++) {
        char c = s->text[i];
        if (c >= '0' && c <= '9') { num = num * 10u + (uint32_t)(c - '0'); got = 1; continue; }
        if (got) {
            if (!col) { if (k < 4) f[k++] = num; }
            else if (num >= 1 && num <= 8) m |= (uint8_t)(1u << (num - 1));
            num = 0; got = 0;
        }
        if (c == '\t') { col = 1; continue; }
        if (c != '\n' && c != 0) continue;
        t = DONE;
        if (s->mode == 2 && k) t = k == 1 ? f[0] : k == 2 ? f[0] * 60u + f[1] : f[0] * 3600u + f[1] * 60u + f[2];
        else if (s->mode == 0 && k) { t = f[0] * 3600u + (k > 1 ? f[1] * 60u : 0) + (k > 2 ? f[2] : 0); if (f[0] > 23 || t >= DAY) t = DONE; }
        else if (s->mode == 1 && k && f[0] >= 1 && f[0] <= 31) {
            uint32_t tod = (k > 1 ? f[1] * 3600u : 0) + (k > 2 ? f[2] * 60u : 0) + (k > 3 ? f[3] : 0);
            if (tod < DAY) t = (f[0] - 1u) * DAY + tod;
        }
        if (t != DONE && s->n < ROWS) {
            for (j = s->n; j && s->tick[j - 1] > t; j--) { s->tick[j] = s->tick[j - 1]; s->mask[j] = s->mask[j - 1]; }
            s->tick[j] = t; s->mask[j] = m; s->n++;
        }
        k = 0; col = 0; m = 0;
        if (!c) break;
    }
}

static void set_run(sc_t *s, const sd_api *a, uint8_t v) { if (s->run != v) { s->run = v; a->changed(s, 4); } }
static void set_state(sc_t *s, const sd_api *a, int32_t v) { if (s->state != v) { s->state = v; a->changed(s, 6); } }

static void fire(sc_t *s, const sd_api *a, uint32_t row) {
    uint32_t b;
    s->step = (int32_t)row + 1;
    a->changed(s, 5);
    for (b = 0; b < 8; b++) if (s->mask[row] >> b & 1) a->emit(s, b);
}

static void where(const sc_t *s, uint32_t now, uint32_t *cyc, uint32_t *pos) {
    uint32_t d, sec, dom, per;
    if (s->mode == 2) {
        uint32_t el = now > s->t0 ? now - s->t0 : 0;
        per = s->n ? s->tick[s->n - 1] : 0;
        if (s->loop && per) *cyc = udm(el, per, pos); else { *cyc = 0; *pos = el; }
        return;
    }
    d = udm(now, DAY, &sec);
    if (s->mode == 0) { *cyc = d; *pos = sec; return; }
    civil(d, cyc, &dom);
    *pos = (dom - 1u) * DAY + sec;
}

static void restart(sc_t *s, const sd_api *a, uint8_t back) {
    uint32_t now = a->now();
    s->t0 = now > 1u ? now : 0;
    s->placed = 0; s->back = back;
    a->changed(s, 3);
    s->keepAt = a->ms() | 1u;
}

static int sc_make(void *p, const sd_api *a) {
    sc_t *s = p;
    (void)a;
    parse(s);
    s->ready = 1; s->placed = 0;
    s->back = 1;
    return SD_OK;
}

static int sc_set(void *p, const sd_api *a, uint32_t slot, const bl_val *v) {
    sc_t *s = p;
    uint32_t i, n;
    if (slot == 0 && v->type == BL_INT && v->v.i >= 0 && v->v.i <= 2) s->mode = (uint8_t)v->v.i;
    else if (slot == 1 && v->type == BL_BOOL) s->loop = (uint8_t)v->v.u;
    else if (slot == 2 && (v->type == BL_STR || v->type == BL_NULL)) {
        n = v->type == BL_STR ? v->v.s.n : 0;
        if (n >= TEXT) return SD_BAD_FORMAT;
        for (i = 0; i < n; i++) s->text[i] = (char)v->v.s.p[i];
        s->text[n] = 0;
    } else if (slot == 3 && v->type == BL_INT) { s->t0 = (uint32_t)v->v.i; s->placed = 0; return SD_OK; }
    else return SD_BAD_SLOT;
    if (!s->ready) return SD_OK;
    parse(s);
    if (s->t0 != 1u) restart(s, a, s->mode == 2 || !s->t0);
    return SD_OK;
}

static int sc_get(void *p, const sd_api *a, uint32_t slot, bl_val *v) {
    sc_t *s = p;
    uint32_t n = 0;
    (void)a;
    if (slot > 6) return SD_BAD_SLOT;
    if (slot == 2) { while (s->text[n]) n++; v->type = BL_STR; v->v.s.p = (const uint8_t *)s->text; v->v.s.n = n; return SD_OK; }
    if (slot == 1 || slot == 4) { v->type = BL_BOOL; v->v.u = slot == 1 ? s->loop : s->run; return SD_OK; }
    v->type = BL_INT;
    v->v.i = slot == 0 ? s->mode : slot == 3 ? (int32_t)s->t0 : slot == 5 ? s->step : s->state;
    return SD_OK;
}

static int sc_call(void *p, const sd_api *a, uint32_t point, bl_it *args) {
    sc_t *s = p;
    (void)args;
    if (point == 0) restart(s, a, 1);
    else if (point == 1) { s->t0 = 1u; a->changed(s, 3); s->keepAt = a->ms() | 1u; set_run(s, a, 0); }
    else return SD_BAD_POINT;
    return SD_OK;
}

static void sc_loop(void *p, const sd_api *a) {
    sc_t *s = p;
    uint32_t ms = a->ms(), now, cyc, pos, c0, p0;
    if (s->keepAt && ms - s->keepAt > 3000u) { s->keepAt = 0; a->keep(s); }
    if (s->placed && ms - s->seen < 200u) return;
    s->seen = ms;
    now = a->now();
    if (!now) { set_state(s, a, -1); return; }
    set_state(s, a, 0);
    if (!s->n || s->t0 == 1u) { set_run(s, a, 0); return; }
    if (!s->t0) restart(s, a, 1);
    where(s, now, &cyc, &pos);
    if (!s->loop && s->mode != 2) {
        where(s, s->t0, &c0, &p0);
        if (cyc != c0) { cyc = c0; pos = DONE; }
    }
    if (!s->placed) {
        s->placed = 1; s->cyc = cyc;
        for (s->cur = 0; s->cur < s->n && s->tick[s->cur] <= pos; s->cur++) { }
        if (s->back) {
            uint32_t r = s->cur ? s->cur - 1u : s->n - 1u, t = s->tick[r], i;
            if (s->cur || (s->loop && (s->mode != 2 || cyc))) for (i = 0; i < s->n; i++) if (s->tick[i] == t) fire(s, a, i);
        }
        s->back = 0;
    }
    if (cyc != s->cyc) {
        if (s->mode == 2) while (s->cur < s->n) fire(s, a, s->cur++);
        s->cyc = cyc; s->cur = 0;
    }
    while (s->cur < s->n && s->tick[s->cur] <= pos) fire(s, a, s->cur++);
    if (!s->loop && s->cur >= s->n) {
        if (s->run) { set_run(s, a, 0); a->emit(s, 8); }
        return;
    }
    set_run(s, a, 1);
}

const sd_class sota_plug __attribute__((section(".hdr"), used)) =
    { SD_MAGIC, SD_ABI, CL_SCHEDULE, sizeof(sc_t), 7, 4, 0, sc_make, sc_set, sc_get, sc_call, sc_loop, 0 };
