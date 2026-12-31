// PID controller.
#include "disp.h"

#define QLIM 0x7FFF0000
#define TXT 12

typedef struct {
    int32_t kp, ki, kd, dt, min, max, sp, in, prev, out, integ, kidt, kddt;
    uint32_t t;
    uint8_t rev, mode, autom, have, ready, pad[3];
    char txt[TXT * 6];
} pid_s;

static int32_t sat(int64_t x) { return x > QLIM ? QLIM : x < -QLIM ? -QLIM : (int32_t)x; }

static int32_t qmul(int32_t a, int32_t b) {
    int neg = (a < 0) != (b < 0);
    uint32_t x = a < 0 ? 0u - (uint32_t)a : (uint32_t)a, y = b < 0 ? 0u - (uint32_t)b : (uint32_t)b;
    uint32_t xh = x >> 16, xl = x & 0xFFFF, yh = y >> 16, yl = y & 0xFFFF;
    uint64_t r = ((uint64_t)(xh * yh) << 32) + ((uint64_t)(xh * yl) << 16) + ((uint64_t)(xl * yh) << 16) + (uint64_t)(xl * yl) + 0x8000;
    r >>= 16;
    if (r > QLIM) r = QLIM;
    return neg ? -(int32_t)r : (int32_t)r;
}

static uint64_t udiv(uint64_t n, uint32_t d) {
    uint64_t q = 0, r = 0;
    for (int i = 0; i < 64; i++) {
        r = (r << 1) | (n >> 63); n <<= 1; q <<= 1;
        if (r >= d) { r -= d; q |= 1; }
    }
    return q;
}

static uint64_t mulk(uint32_t x, uint32_t k) { return ((uint64_t)((x >> 16) * k) << 16) + (uint64_t)((x & 0xFFFF) * k); }

int pid_parse(const uint8_t *s, uint32_t n, int32_t *q) {
    uint32_t i = 0, ip = 0, fr = 0, pw = 1, digits = 0;
    int neg = 0;
    while (i < n && s[i] == ' ') i++;
    if (i < n && (s[i] == '-' || s[i] == '+')) neg = s[i++] == '-';
    for (; i < n && s[i] >= '0' && s[i] <= '9'; i++, digits++) { ip = ip * 10 + (s[i] - '0'); if (ip > 32767) return -1; }
    if (i < n && (s[i] == '.' || s[i] == ',')) {
        for (i++; i < n && s[i] >= '0' && s[i] <= '9'; i++, digits++) if (pw < 1000000) { fr = fr * 10 + (s[i] - '0'); pw *= 10; }
    }
    while (i < n && s[i] == ' ') i++;
    if (i != n || !digits) return -1;
    int64_t v = ((int64_t)ip << 16) + (int64_t)udiv(((uint64_t)fr << 16) + pw / 2, pw);
    *q = sat(neg ? -v : v);
    return 0;
}

static int32_t from_f32(uint32_t b) {
    uint32_t ex = (b >> 23) & 0xFF, m = (b & 0x7FFFFF) | 0x800000;
    if (!ex) return 0;
    int sh = (int)ex - 127 - 7;
    int32_t q = sh >= 8 ? QLIM : sh >= 0 ? (int32_t)(m << sh) : sh > -32 ? (int32_t)(m >> -sh) : 0;
    if (q > QLIM || q < 0) q = QLIM;
    return b >> 31 ? -q : q;
}

static int val(const bl_val *v, int32_t *q) {
    if (v->type == BL_INT) { *q = v->v.i > 32767 ? QLIM : v->v.i < -32767 ? -QLIM : v->v.i * 65536; return 0; }
    if (v->type == BL_BOOL) { *q = v->v.u ? 65536 : 0; return 0; }
    if (v->type == BL_F32) { if (((v->v.u >> 23) & 0xFF) == 0xFF) return -1; *q = from_f32(v->v.u); return 0; }
    if (v->type == BL_STR) return pid_parse(v->v.s.p, v->v.s.n, q);
    return -1;
}

static char *dig(char *o, uint32_t *x, uint32_t p, int *go) {
    char c = '0';
    while (*x >= p) { *x -= p; c++; }
    if (c != '0' || *go || p == 1) { *o++ = c; *go = 1; }
    return o;
}

void pid_text(int32_t q, char *o) {
    uint32_t x = q < 0 ? 0u - (uint32_t)q : (uint32_t)q, ip = x >> 16, fr = ((x & 0xFFFF) * 1000u + 0x8000) >> 16;
    int go = 0;
    if (fr >= 1000) { fr -= 1000; ip++; }
    if (q < 0 && (ip || fr)) *o++ = '-';
    o = dig(o, &ip, 10000, &go); o = dig(o, &ip, 1000, &go); o = dig(o, &ip, 100, &go); o = dig(o, &ip, 10, &go); o = dig(o, &ip, 1, &go);
    if (fr) {
        *o++ = '.';
        go = 1;
        o = dig(o, &fr, 100, &go); o = dig(o, &fr, 10, &go); o = dig(o, &fr, 1, &go);
        while (o[-1] == '0') o--;
    }
    *o = 0;
}

static void coefs(pid_s *p) {
    uint32_t dt = (uint32_t)(p->dt > 0 ? p->dt : 100);
    p->kidt = qmul(p->ki, (int32_t)udiv((uint64_t)dt << 16, 1000));
    uint32_t kd = p->kd < 0 ? 0u - (uint32_t)p->kd : (uint32_t)p->kd;
    uint64_t r = udiv(mulk(kd, 1000), dt);
    int32_t m = r > QLIM ? QLIM : (int32_t)r;
    p->kddt = p->kd < 0 ? -m : m;
}

static int32_t lim(int64_t x, const pid_s *p) {
    int64_t lo = (int64_t)p->min << 16, hi = (int64_t)p->max << 16;
    return (int32_t)(x < lo ? lo : x > hi ? hi : x);
}

static int32_t round_q(int32_t q) { return (int32_t)(((int64_t)q + 0x8000) >> 16); }

static void compute(pid_s *p, const sd_api *a) {
    int32_t err = sat((int64_t)p->sp - p->in), din = sat((int64_t)p->prev - p->in);
    p->prev = p->in;
    if (p->rev) { err = -err; din = -din; }
    int64_t out = p->mode ? 0 : qmul(err, p->kp);
    out += qmul(din, p->kddt);
    int64_t ig = (int64_t)p->integ + qmul(err, p->kidt);
    if (p->mode) ig += qmul(din, p->kp);
    p->integ = lim(ig, p);
    p->out = lim(out + p->integ, p);
    a->changed(p, 11);
    a->changed(p, 12);
    bl_val v;
    v.type = BL_INT; v.v.i = round_q(p->out);
    a->emit_v(p, 0, &v);
}

static int pid_make(void *s, const sd_api *a) {
    pid_s *p = s;
    if (p->dt <= 0) p->dt = 100;
    if (!p->min && !p->max) p->max = 255;
    coefs(p);
    p->t = a->ms();
    p->ready = 1;
    return SD_OK;
}

static int pid_set(void *s, const sd_api *a, uint32_t slot, const bl_val *v) {
    pid_s *p = s;
    int32_t q;
    (void)a;
    if (slot <= 2 || slot == 8) {
        if (val(v, &q)) return SD_BAD_SLOT;
        if (slot == 0) p->kp = q; else if (slot == 1) p->ki = q; else if (slot == 2) p->kd = q; else p->sp = q;
    } else if (slot == 3 && v->type == BL_INT && v->v.i >= 0 && v->v.i <= 60000) p->dt = v->v.i;
    else if ((slot == 4 || slot == 5) && v->type == BL_INT && v->v.i >= -32767 && v->v.i <= 32767) { if (slot == 4) p->min = v->v.i; else p->max = v->v.i; }
    else if (slot == 6 && v->type == BL_BOOL) p->rev = (uint8_t)v->v.u;
    else if (slot == 7 && v->type == BL_INT && (v->v.i == 0 || v->v.i == 1)) p->mode = (uint8_t)v->v.i;
    else if (slot == 9 && v->type == BL_BOOL) { p->autom = (uint8_t)v->v.u; if (p->ready) p->t = a->ms(); }
    else return SD_BAD_SLOT;
    if (p->ready && (slot <= 3)) { if (p->dt <= 0) p->dt = 100; coefs(p); }
    return SD_OK;
}

static void text(bl_val *v, char *buf, int32_t q) {
    uint32_t n = 0;
    pid_text(q, buf);
    while (buf[n]) n++;
    v->type = BL_STR; v->v.s.p = (const uint8_t *)buf; v->v.s.n = n;
}

static int pid_get(void *s, const sd_api *a, uint32_t slot, bl_val *v) {
    pid_s *p = s;
    (void)a;
    switch (slot) {
    case 0: text(v, p->txt, p->kp); break;
    case 1: text(v, p->txt + TXT, p->ki); break;
    case 2: text(v, p->txt + TXT * 2, p->kd); break;
    case 8: text(v, p->txt + TXT * 3, p->sp); break;
    case 10: if (!p->have) { v->type = BL_NULL; break; } text(v, p->txt + TXT * 4, p->in); break;
    case 12: text(v, p->txt + TXT * 5, p->integ); break;
    case 3: v->type = BL_INT; v->v.i = p->dt; break;
    case 4: v->type = BL_INT; v->v.i = p->min; break;
    case 5: v->type = BL_INT; v->v.i = p->max; break;
    case 7: v->type = BL_INT; v->v.i = p->mode; break;
    case 11: v->type = BL_INT; v->v.i = round_q(p->out); break;
    case 6: v->type = BL_BOOL; v->v.u = p->rev; break;
    case 9: v->type = BL_BOOL; v->v.u = p->autom; break;
    default: return SD_BAD_SLOT;
    }
    return SD_OK;
}

static int pid_call(void *s, const sd_api *a, uint32_t point, bl_it *args) {
    pid_s *p = s;
    bl_val v;
    int32_t q;
    if (point == 0 || point == 1) {
        if (!a->arg(args, &v) || val(&v, &q)) return SD_BAD_FORMAT;
        if (point == 0) { if (!p->have) p->prev = q; p->in = q; p->have = 1; a->changed(p, 10); }
        else { p->sp = q; a->changed(p, 8); }
    } else if (point == 2) { if (p->have) compute(p, a); }
    else if (point == 3) { p->integ = 0; p->prev = p->in; a->changed(p, 12); }
    else return SD_BAD_POINT;
    return SD_OK;
}

static void pid_loop(void *s, const sd_api *a) {
    pid_s *p = s;
    if (!p->autom || !p->have) return;
    uint32_t now = a->ms(), step = (uint32_t)p->dt;
    if (now - p->t < step) return;
    p->t += step;
    if (now - p->t >= step) p->t = now;
    compute(p, a);
}

const sd_class sota_plug __attribute__((section(".hdr"), used)) =
    { SD_MAGIC, SD_ABI, CL_PID, sizeof(pid_s), 13, 10, 0, pid_make, pid_set, pid_get, pid_call, pid_loop, 0 };
