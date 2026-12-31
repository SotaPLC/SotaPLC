// Memory cell.
#include "disp.h"

#define CAP 63

typedef struct { uint8_t type, n, pad[2]; uint32_t u; char s[CAP + 1]; } cell;
typedef struct { cell def, val; uint8_t ready, pad[3]; } mem_s;

static void put(cell *c, const bl_val *v) {
    c->type = v->type;
    c->n = 0;
    c->u = 0;
    if (v->type == BL_STR) {
        uint32_t n = v->v.s.n;
        if (n > CAP) { n = CAP; while (n && (v->v.s.p[n] & 0xC0) == 0x80) n--; }
        for (uint32_t i = 0; i < n; i++) c->s[i] = (char)v->v.s.p[i];
        c->s[n] = 0;
        c->n = (uint8_t)n;
    } else if (v->type == BL_INT || v->type == BL_BOOL || v->type == BL_F32) c->u = v->v.u;
    else c->type = BL_NULL;
}

static void copy(cell *to, const cell *from) {
    to->type = from->type; to->n = from->n; to->u = from->u;
    for (uint32_t i = 0; i <= from->n; i++) to->s[i] = from->s[i];
}

static void get(const cell *c, bl_val *v) {
    v->type = c->type;
    if (c->type == BL_STR) { v->v.s.p = (const uint8_t *)c->s; v->v.s.n = c->n; }
    else v->v.u = c->u;
}

int memory_int(const uint8_t *s, uint32_t n, int32_t *out) {
    uint32_t i = 0, x = 0;
    int neg = 0;
    if (i < n && s[i] == '-') { neg = 1; i++; }
    if (i >= n || n - i > 9 || (s[i] == '0' && n - i > 1)) return -1;
    for (; i < n; i++) { if (s[i] < '0' || s[i] > '9') return -1; x = x * 10 + (s[i] - '0'); }
    if (neg && !x) return -1;
    *out = neg ? -(int32_t)x : (int32_t)x;
    return 0;
}

static void fire(mem_s *m, const sd_api *a) {
    bl_val v;
    get(&m->val, &v);
    a->changed(m, 1);
    a->emit_v(m, 0, &v);
}

static int mem_make(void *s, const sd_api *a) {
    mem_s *m = s;
    (void)a;
    copy(&m->val, &m->def);
    m->ready = 1;
    return SD_OK;
}

static int mem_set(void *s, const sd_api *a, uint32_t slot, const bl_val *v) {
    mem_s *m = s;
    (void)a;
    if (slot != 0 || v->type == BL_REF) return SD_BAD_SLOT;
    int32_t i;
    if (v->type == BL_STR && !memory_int(v->v.s.p, v->v.s.n, &i)) { bl_val w; w.type = BL_INT; w.v.i = i; put(&m->def, &w); }
    else put(&m->def, v);
    return SD_OK;
}

static int mem_get(void *s, const sd_api *a, uint32_t slot, bl_val *v) {
    mem_s *m = s;
    (void)a;
    if (slot > 1) return SD_BAD_SLOT;
    get(slot ? &m->val : &m->def, v);
    return SD_OK;
}

static int mem_call(void *s, const sd_api *a, uint32_t point, bl_it *args) {
    mem_s *m = s;
    if (point == 0) {
        bl_val v;
        if (a->arg(args, &v)) put(&m->val, &v);
    } else if (point == 1) copy(&m->val, &m->def);
    else if (point == 2) { bl_val v; get(&m->def, &v); a->emit_v(m, 0, &v); return SD_OK; }
    else return SD_BAD_POINT;
    fire(m, a);
    return SD_OK;
}

const sd_class sota_plug __attribute__((section(".hdr"), used)) =
    { SD_MAGIC, SD_ABI, CL_MEMORY, sizeof(mem_s), 2, 1, 0, mem_make, mem_set, mem_get, mem_call, 0, 0 };
