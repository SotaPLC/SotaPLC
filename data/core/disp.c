// Dispatcher: groups, nodes, wires, snapshots.
#include "disp.h"
#include <string.h>

static const sd_host *H;
static sd_group *G[SD_MAX_GROUPS];
static uint8_t depth;

void sd_init(const sd_host *h) { H = h; memset(G, 0, sizeof G); depth = 0; }
sd_group *sd_at(int i) { return (i >= 0 && i < SD_MAX_GROUPS) ? G[i] : 0; }
static uint32_t STAMP;
uint32_t sd_stamp(void) { return STAMP; }
static void touched(sd_group *g) { g->stamp = ++STAMP; }

static char SELF[SD_ADDR], ROOTN[SD_NAME];
void sd_self(const char *device, const char *root) {
    memset(SELF, 0, sizeof SELF); memset(ROOTN, 0, sizeof ROOTN);
    if (device && root && device[0] && strlen(device) < SD_ADDR && strlen(root) < SD_NAME && !(device[1] == '-' && (device[0] == 'u' || device[0] == 'f' || device[0] == 'U' || device[0] == 'F'))) {
        for (uint32_t i = 0; device[i]; i++) SELF[i] = (char)(device[i] >= 'A' && device[i] <= 'Z' ? device[i] + 32 : device[i]);
        strcpy(ROOTN, root);
    }
}
static const char *far_name(const sd_group *g) { return SELF[0] && !strcmp(g->name, ROOTN) ? SELF : g->name; }
sd_group *sd_find(const uint8_t *name, uint32_t len) {
    for (int i = 0; i < SD_MAX_GROUPS; i++)
        if (G[i] && strlen(G[i]->name) == len && !memcmp(G[i]->name, name, len)) return G[i];
    uint32_t k = 0;
    while (k < len && SELF[k] && (name[k] >= 'A' && name[k] <= 'Z' ? name[k] + 32 : name[k]) == (uint8_t)SELF[k]) k++;
    if (SELF[0] && k == len && !SELF[k])
        for (int i = 0; i < SD_MAX_GROUPS; i++)
            if (G[i] && !strcmp(G[i]->name, ROOTN)) return G[i];
    return 0;
}

static sd_rec *rec_at(const sd_group *g, uint32_t i) { return SD_REC(g, i); }
static int room(sd_group *g) {
    if (g->n >= SD_MAX_REC) return 0;
    sd_rec **c = &g->chunk[g->n / SD_CHUNK];
    if (!*c) {
        if (!(*c = (sd_rec *)H->alloc(SD_CHUNK * sizeof(sd_rec)))) return 0;
        memset(*c, 0, SD_CHUNK * sizeof(sd_rec));
    }
    return 1;
}

static sd_group *open_group(const uint8_t *name, uint32_t len, uint32_t platform) {
    sd_group *g = sd_find(name, len);
    if (g || !len || len >= SD_NAME) return g;
    for (uint32_t i = 0; i < len; i++)
        if (name[i] < 0x21 || name[i] == '/' || name[i] == '\\' || (i == 0 && name[i] == '.')) return 0;
    for (int i = 0; i < SD_MAX_GROUPS; i++) {
        if (G[i]) continue;
        g = (sd_group *)H->alloc(sizeof *g);
        if (!g) return 0;
        memset(g, 0, sizeof *g);
        if (!room(g)) { H->free(g); return 0; }
        memcpy(g->name, name, len);
        g->platform = (uint8_t)platform;
        rec_at(g, 0)->kind = SD_MAIN;
        g->n = 1;
        touched(g);
        return G[i] = g;
    }
    return 0;
}

typedef struct { uint32_t id, n, len; uint8_t b[]; } stub_t;
#define SD_STUB_MAX 160
static const sd_class STUB SD_ROM(stub) = { SD_MAGIC, SD_ABI, 0xFFFFFFFFu, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0 };
#define IS_STUB(r) ((r)->cls == &STUB)
static uint8_t no_stub;

static void drop_rec(sd_rec *r) {
    if (r->kind == SD_NODE) {
        if (r->cls->drop) r->cls->drop(r->self, H->api);
        H->free(r->self);
    }
    memset(r, 0, sizeof *r);
}

void sd_close(sd_group *g) {
    STAMP++;
    for (int i = 0; i < SD_MAX_GROUPS; i++) if (G[i] == g) G[i] = 0;
    for (uint32_t i = 1; i < g->n; i++) drop_rec(rec_at(g, i));
    for (uint32_t c = 0; c < SD_MAX_REC / SD_CHUNK; c++) if (g->chunk[c]) H->free(g->chunk[c]);
    H->free(g);
}

static sd_rec *node_at(sd_group *g, uint32_t ref) {
    return (ref && ref < g->n && rec_at(g, ref)->kind == SD_NODE) ? rec_at(g, ref) : 0;
}

static sd_group *owner(void *self, uint32_t *idx) {
    for (int k = 0; k < SD_MAX_GROUPS; k++) {
        if (!G[k]) continue;
        for (uint32_t i = 1; i < G[k]->n; i++)
            if (rec_at(G[k], i)->kind == SD_NODE && rec_at(G[k], i)->self == self) { *idx = i; return G[k]; }
    }
    return 0;
}

sd_group *sd_group_of(void *self) { uint32_t idx; return owner(self, &idx); }
static const sd_group *APPLY;
#define RUN(g, x) do { const sd_group *o_ = APPLY; APPLY = (g); x; APPLY = o_; } while (0)
static uint8_t outside;
const sd_group *sd_applying(void) { return APPLY; }
uint32_t sd_group_mem(const sd_group *g) {
    uint32_t n = 0;
    for (uint32_t i = 1; g && i < g->n; i++) if (SD_REC(g, i)->kind == SD_NODE)
        n += IS_STUB(SD_REC(g, i)) ? (uint32_t)sizeof(stub_t) + ((const stub_t *)SD_REC(g, i)->self)->len : SD_REC(g, i)->cls->size;
    return n;
}
static int32_t pins_recs(const uint8_t *p, uint32_t n, uint32_t *mask) {
    uint32_t m = 1u << 31;
    for (uint32_t i = 0; i < n;) {
        bl_rec r;
        bl_it it;
        bl_val x;
        uint32_t sl;
        int used = bl_read(p + i, n - i, &r);
        if (used <= 0 || r.op != BL_CLASS || r.a != CL_USE) return -1;
        bl_items(&r, &it);
        while (bl_next_pair(&it, &sl, &x)) {
            if (sl != 0 || x.type != BL_INT || x.v.i < 0 || x.v.i > 30) return -1;
            m |= 1u << x.v.i;
        }
        i += (uint32_t)used;
    }
    *mask = m;
    return 0;
}
static int32_t pins_of(const bl_val *v, uint32_t *mask) {
    uint32_t m = 1u << 31, n = 0, have = 0;
    if (v->type == BL_NULL || ((v->type == BL_STR || v->type == BL_BYTES) && !v->v.s.n)) { *mask = 0; return 0; }
    if ((v->type == BL_STR || v->type == BL_BYTES) && v->v.s.p[0] >= BL_MAIN && v->v.s.p[0] <= BL_CLASS) return pins_recs(v->v.s.p, v->v.s.n, mask);
    if (v->type != BL_STR) return -1;
    if (v->v.s.n == 1 && v->v.s.p[0] == '-') { *mask = m; return 0; }
    for (uint32_t i = 0; i <= v->v.s.n; i++) {
        uint8_t c = i < v->v.s.n ? v->v.s.p[i] : ',';
        if (c >= '0' && c <= '9') { n = n * 10 + (uint32_t)(c - '0'); have = 1; if (n > 30) return -1; }
        else if (c == ',' && have) { m |= 1u << n; n = 0; have = 0; }
        else return -1;
    }
    *mask = m;
    return 0;
}

int sd_arg(bl_it *args, bl_val *v) {
    bl_it it;
    uint32_t k;
    if (!args) return 0;
    it = *args;
    while (bl_next_pair(&it, &k, v)) if (k == 0) return v->type != BL_NULL;
    return 0;
}

void sd_emit(void *self, uint32_t point) { sd_emit_v(self, point, 0); }

static void fire(sd_group *g, uint32_t idx, uint32_t point, const bl_val *v);

static int far_node(const uint8_t *name, uint32_t len, sd_group **pg, uint16_t *pi) {
    for (int k = 0; k < SD_MAX_GROUPS; k++) {
        sd_group *p = G[k];
        for (uint32_t i = 1; p && i < p->n; i++) {
            const char *s = (const char *)rec_at(p, i)->self;
            if (rec_at(p, i)->kind == SD_NODE && rec_at(p, i)->cls == &SD_GROUP_CLASS && s[SD_NAME] && strlen(s) == len && !memcmp(s, name, len)) { *pg = p; *pi = (uint16_t)i; return 1; }
        }
    }
    return 0;
}

#define SD_GV 3
#define SD_PERIOD(p) ((p) ? ((p) < 50 ? 50 : (p)) : 1000)
static void spread(sd_group *g, uint32_t idx, uint32_t slot, const bl_val *v);

static void leave(sd_group *g, uint32_t point, const bl_val *v, int var) {
    int here = 0;
    for (int k = 0; k < SD_MAX_GROUPS; k++) {
        sd_group *p = G[k];
        if (!p || p == g) continue;
        for (uint32_t i = 1; i < p->n; i++)
            if (rec_at(p, i)->kind == SD_NODE && rec_at(p, i)->cls == &SD_GROUP_CLASS && !strcmp((const char *)rec_at(p, i)->self, g->name)) {
                if (var) spread(p, i, SD_GV + point, v); else fire(p, i, point, v);
                here = 1;
            }
    }
    if (!here && g->home[0] && H->remote && !(var && point + 1 >= SD_CONF)) H->remote(g->home, far_name(g), point + (var != 0), v, var ? SD_PERIOD(g->period) : -1);
}

static struct { sd_tap fn; void *ctx; } taps[SD_TAPS];
static int ntaps;
int sd_tap_add(sd_tap fn, void *ctx) {
    for (int i = 0; i < SD_TAPS; i++) if (taps[i].fn == fn && taps[i].ctx == ctx) return SD_OK;
    for (int i = 0; i < SD_TAPS; i++) if (!taps[i].fn) { taps[i].fn = fn; taps[i].ctx = ctx; ntaps++; return SD_OK; }
    return SD_NO_SPACE;
}
void sd_tap_del(sd_tap fn, void *ctx) {
    for (int i = 0; i < SD_TAPS; i++) if (taps[i].fn == fn && taps[i].ctx == ctx) { taps[i].fn = 0; taps[i].ctx = 0; ntaps--; }
}
#ifdef SD_NO_TAP
#define tap(g, op, idx, at, v, event) ((void)0)
#else
static void tap(const sd_group *g, uint32_t op, uint32_t idx, uint32_t at, const bl_val *v, int event) {
    uint8_t b[96];
    bl_w w;
    bl_val c;
    if (!ntaps) return;
    if (v && v->type == BL_STR && v->v.s.n > 64) { c = *v; c.v.s.n = 64; v = &c; }
    bl_w_init(&w, b, sizeof b);
    bl_put_u(&w, op); bl_put_u(&w, idx);
    if (op == BL_CHANGE) { bl_put_u(&w, 1); bl_put_u(&w, at); bl_put_val(&w, v); }
    else {
        int has = v && v->type != BL_NULL;
        bl_put_u(&w, at); bl_put_u(&w, (uint32_t)(has + (event != 0)));
        if (has) { bl_put_u(&w, 0); bl_put_val(&w, v); }
        if (event) { bl_put_u(&w, 1); bl_put_bool(&w, 1); }
    }
    if (w.overflow) return;
    for (int i = 0; i < SD_TAPS; i++) if (taps[i].fn) taps[i].fn(taps[i].ctx, g, b, (uint32_t)w.len);
}
#endif

void sd_emit_v(void *self, uint32_t point, const bl_val *v) {
    uint32_t idx;
    sd_group *g = owner(self, &idx);
    if (!g) return;
    tap(g, BL_INVOKE, idx, point, v, 1);
    fire(g, idx, point, v);
}

int sd_call(const sd_class *c, void *self, uint32_t point, const bl_val *v) {
    uint8_t b[64];
    bl_w w;
    bl_it data = {0, 0, 0};
    if (!c || !self || !c->call) return SD_BAD_REF;
    if (v && v->type != BL_NULL) {
        bl_w_init(&w, b, sizeof b);
        bl_put_u(&w, 0); bl_put_val(&w, v);
        if (w.overflow) return SD_NO_SPACE;
        data.p = b; data.end = b + w.len; data.left = 1;
    }
    { int e; RUN(sd_group_of(self), e = c->call(self, H->api, point, &data)); return e; }
}

static void fire(sd_group *g, uint32_t idx, uint32_t point, const bl_val *v) {
    uint8_t b[96], *heap = 0;
    bl_w w;
    bl_it data = {0, 0, 0};
    if (depth >= 8) return;
    if (!idx) tap(g, BL_INVOKE, 0, point, v, 1);
    if (v && v->type != BL_NULL) {
        bl_w_init(&w, b, sizeof b);
        bl_put_u(&w, 0); bl_put_val(&w, v);
        if (w.overflow) {
            if (!(heap = (uint8_t *)H->alloc(v->v.s.n + 16))) return;
            bl_w_init(&w, heap, v->v.s.n + 16);
            bl_put_u(&w, 0); bl_put_val(&w, v);
        }
        data.p = heap ? heap : b; data.end = data.p + w.len; data.left = 1;
    }
    depth++;
    for (uint32_t i = 1; i < g->n; i++) {
        sd_rec *w = rec_at(g, i);
        if (w->kind != SD_WIRE || w->sort != 0 || w->a != idx || w->b != point) continue;
        if (!w->c) { tap(g, BL_INVOKE, 0, w->d, v, 0); leave(g, w->d, v, 0); continue; }
        sd_rec *t = node_at(g, w->c);
        bl_it args = data;
        if (t && t->cls->call) { tap(g, BL_INVOKE, w->c, w->d, v, 0); RUN(g, t->cls->call(t->self, H->api, w->d, &args)); }
    }
    depth--;
    if (heap) H->free(heap);
}

#define GRP_PERIOD(s) (*(uint16_t *)((char *)(s) + SD_NAME + SD_ADDR))
static int grp_set(void *s, const sd_api *a, uint32_t slot, const bl_val *v) {
    char *to = (char *)s + (slot ? SD_NAME : 0);
    uint32_t cap = slot ? SD_ADDR : SD_NAME;
    (void)a;
    if (slot == 2) {
        if (v->type != BL_INT) return SD_BAD_SLOT;
        GRP_PERIOD(s) = (uint16_t)v->v.i;
        return SD_OK;
    }
    if (slot >= SD_GV + 8 && slot < SD_GV + 16) {
        sd_group *c = sd_find((const uint8_t *)s, (uint32_t)strlen((const char *)s));
        if (((const char *)s)[SD_NAME]) return H->remote ? H->remote((const char *)s + SD_NAME, (const char *)s, slot - SD_GV - 7, v, SD_PERIOD(GRP_PERIOD(s))) : SD_OK;
        if (!c) return SD_BAD_REF;
        spread(c, 0, slot - SD_GV - 8, v);
        return SD_OK;
    }
    if (slot > 1) return SD_BAD_SLOT;
    if (slot && (v->type == BL_NULL || (v->type == BL_STR && !v->v.s.n))) { memset(to, 0, cap); return SD_OK; }
    if (v->type != BL_STR || !v->v.s.n || v->v.s.n >= cap) return SD_BAD_SLOT;
    memset(to, 0, cap);
    memcpy(to, v->v.s.p, v->v.s.n);
    return SD_OK;
}
static int grp_get(void *s, const sd_api *a, uint32_t slot, bl_val *v) {
    const char *from = (const char *)s + (slot ? SD_NAME : 0);
    (void)a;
    if (slot == 2 && GRP_PERIOD(s)) { v->type = BL_INT; v->v.i = GRP_PERIOD(s); return SD_OK; }
    if (slot > 1 || (slot && !*from)) return SD_BAD_SLOT;
    v->type = BL_STR; v->v.s.p = (const uint8_t *)from; v->v.s.n = (uint32_t)strlen(from);
    return SD_OK;
}
static int grp_call(void *s, const sd_api *a, uint32_t point, bl_it *args) {
    sd_group *c = sd_find((const uint8_t *)s, (uint32_t)strlen((const char *)s));
    bl_val v;
    (void)a;
    if (((const char *)s)[SD_NAME]) return H->remote ? H->remote((const char *)s + SD_NAME, (const char *)s, point, sd_arg(args, &v) ? &v : 0, -1) : SD_OK;
    if (!c) return SD_BAD_REF;
    fire(c, 0, point, sd_arg(args, &v) ? &v : 0);
    return SD_OK;
}
const sd_class SD_GROUP_CLASS SD_ROM(group) = { SD_MAGIC, SD_ABI, CL_ESP8266, SD_NAME + SD_ADDR + 2, 3, 3, 0, 0, grp_set, grp_get, grp_call, 0, 0 };

typedef struct { uint8_t ins, outs; } hub_t;
static int hub_make(void *s, const sd_api *a) {
    hub_t *h = s;
    (void)a;
    if (!h->ins) h->ins = 1;
    if (!h->outs) h->outs = 2;
    return SD_OK;
}
static int hub_set(void *s, const sd_api *a, uint32_t slot, const bl_val *v) {
    hub_t *h = s;
    (void)a;
    if (slot > 1 || v->type != BL_INT || v->v.i < 1 || v->v.i > SD_HUB_MAX) return SD_BAD_SLOT;
    if (slot) h->outs = (uint8_t)v->v.i; else h->ins = (uint8_t)v->v.i;
    return SD_OK;
}
static int hub_get(void *s, const sd_api *a, uint32_t slot, bl_val *v) {
    hub_t *h = s;
    (void)a;
    if (slot > 1) return SD_BAD_SLOT;
    v->type = BL_INT; v->v.i = slot ? h->outs : h->ins;
    return SD_OK;
}
static int hub_call(void *s, const sd_api *a, uint32_t point, bl_it *args) {
    hub_t *h = s;
    bl_val v;
    const bl_val *d;
    (void)a;
    if (point >= h->ins) return SD_BAD_POINT;
    d = sd_arg(args, &v) ? &v : 0;
    for (uint32_t i = 0; i < h->outs; i++) sd_emit_v(s, i, d);
    return SD_OK;
}
const sd_class SD_HUB_CLASS SD_ROM(hub) = { SD_MAGIC, SD_ABI, CL_HUB, sizeof(hub_t), 2, 2, 0, hub_make, hub_set, hub_get, hub_call, 0, 0 };

static void spread(sd_group *g, uint32_t idx, uint32_t slot, const bl_val *v) {
    if (depth >= 8) return;
    depth++;
    for (uint32_t i = 1; i < g->n; i++) {
        sd_rec *w = rec_at(g, i), *t;
        if (w->kind != SD_WIRE || w->sort != 1 || w->a != idx || w->b != slot) continue;
        if (!w->c) leave(g, w->d, v, 1);
        else if ((t = node_at(g, w->c)) && t->cls->set) { int e; RUN(g, e = t->cls->set(t->self, H->api, w->d, v)); if (!e) sd_changed(t->self, w->d); }
    }
    depth--;
}

void sd_changed(void *self, uint32_t slot) {
    uint32_t idx;
    bl_val v;
    sd_group *g = owner(self, &idx);
    if (!g || !rec_at(g, idx)->cls->get || rec_at(g, idx)->cls->get(self, H->api, slot, &v)) return;
    if (!(slot < 32 && (rec_at(g, idx)->cls->secret >> slot & 1))) tap(g, BL_CHANGE, idx, slot, &v, 0);
    spread(g, idx, slot, &v);
}

static void put_rec(bl_w *w, sd_out out, void *octx) {
    if (!w->overflow && out) out(octx, w->p, (uint32_t)w->len);
    w->len = 0; w->overflow = 0;
}

static void fail(uint32_t ref, int reason, sd_out out, void *octx) {
    uint8_t b[16];
    bl_w w;
    bl_w_init(&w, b, sizeof b);
    bl_put_u(&w, BL_FAIL); bl_put_u(&w, ref); bl_put_u(&w, (uint32_t)reason); bl_put_u(&w, 0);
    put_rec(&w, out, octx);
}
static void rights(void *ctx, const sd_group *g, sd_out out, void *octx) {
    uint8_t b[16];
    bl_w w;
    bl_w_init(&w, b, sizeof b);
    bl_put_u(&w, BL_CHANGE); bl_put_u(&w, 0); bl_put_u(&w, 1); bl_put_u(&w, SD_CONF_RIGHTS); bl_put_int(&w, H->rights ? H->rights(ctx, g) : 7);
    put_rec(&w, out, octx);
}

static __attribute__((noinline)) void put_stub(const stub_t *s, int bare, sd_out out, void *octx) {
    uint8_t sb[SD_STUB_MAX + 16];
    bl_w sw;
    bl_w_init(&sw, sb, sizeof sb);
    bl_put_u(&sw, BL_CLASS); bl_put_u(&sw, s->id); bl_put_u(&sw, bare ? 0 : s->n);
    if (!bare) { memcpy(sw.p + sw.len, s->b, s->len); sw.len += s->len; }
    put_rec(&sw, out, octx);
}

static void put_node(const sd_rec *r, uint32_t head, uint32_t arg, uint32_t upto, uint32_t hide, const uint8_t *map, sd_out out, void *octx) {
    uint8_t small[192], *b = small;
    uint64_t have = 0;
    bl_w w;
    bl_val v;
    uint32_t n = 0, need = 16;
    if (upto > 64) upto = 64;
    for (uint32_t s = 0; s < upto; s++) {
        if ((s < 32 && (hide >> s & 1)) || !r->cls->get || r->cls->get(r->self, H->api, s, &v)) continue;
        have |= (uint64_t)1 << s; n++;
        need += 12 + (v.type == BL_STR ? v.v.s.n : 0);
    }
    if (need > sizeof small && !(b = (uint8_t *)H->alloc(need))) {
        b = small; need = sizeof small; have = 0; n = 0;
    }
    bl_w_init(&w, b, need);
    bl_put_u(&w, head); bl_put_u(&w, arg); bl_put_u(&w, n);
    for (uint32_t s = 0; s < upto; s++) {
        if (!(have >> s & 1)) continue;
        if (r->cls->get(r->self, H->api, s, &v)) v.type = BL_NULL;
        if (map && v.type == BL_REF && v.v.u < SD_MAX_REC) v.v.u = map[v.v.u];
        bl_put_u(&w, s);
        bl_put_val(&w, &v);
    }
    if (w.overflow) {
        bl_w_init(&w, b, need);
        bl_put_u(&w, head); bl_put_u(&w, arg); bl_put_u(&w, 0);
    }
    put_rec(&w, out, octx);
    if (b != small) H->free(b);
}

void sd_snapshot(const sd_group *g, int flags, sd_out out, void *octx) {
    int compact = flags & SD_SNAP_COMPACT;
    uint8_t b[31 * 6 + 16], map[SD_MAX_REC];
    bl_w w;
    uint32_t next = 1;
    map[0] = 0;
    for (uint32_t i = 1; i < g->n; i++) map[i] = (uint8_t)((compact && rec_at(g, i)->kind == SD_HOLE) ? 0 : (compact ? next++ : i));
    bl_w_init(&w, b, sizeof b);
    bl_put_u(&w, BL_MAIN);
    if (g->home[0]) bl_put_str(&w, (const uint8_t *)g->home, (uint32_t)strlen(g->home)); else bl_put_null(&w);
    bl_put_str(&w, (const uint8_t *)g->name, (uint32_t)strlen(g->name)); bl_put_u(&w, g->platform);
    put_rec(&w, out, octx);
    if (g->period) {
        bl_val p;
        p.type = BL_INT; p.v.i = g->period;
        bl_put_u(&w, BL_CHANGE); bl_put_u(&w, 0); bl_put_u(&w, 1); bl_put_u(&w, 0); bl_put_val(&w, &p);
        put_rec(&w, out, octx);
    }
    if (g->pins) {
        uint8_t t[31 * 6 + 3];
        bl_w u;
        bl_w_init(&u, t, sizeof t);
        for (uint32_t p = 0; p < 31; p++) if (g->pins >> p & 1) { bl_put_u(&u, BL_CLASS); bl_put_u(&u, CL_USE); bl_put_u(&u, 1); bl_put_u(&u, 0); bl_put_int(&u, (int32_t)p); }
        if (!u.len) { bl_put_u(&u, BL_CLASS); bl_put_u(&u, CL_USE); bl_put_u(&u, 0); }
        bl_put_u(&w, BL_CHANGE); bl_put_u(&w, 0); bl_put_u(&w, 1); bl_put_u(&w, SD_CONF_PINS); bl_put_str(&w, t, (uint32_t)u.len);
        put_rec(&w, out, octx);
    }
    if (g->mem) {
        bl_put_u(&w, BL_CHANGE); bl_put_u(&w, 0); bl_put_u(&w, 1); bl_put_u(&w, SD_CONF_MEM); bl_put_int(&w, (int32_t)g->mem);
        put_rec(&w, out, octx);
    }
    for (uint32_t j = 0; H->conf && j < SD_CONF_N; j++) {
        bl_val c;
        if (H->conf(g, j, 0, &c, flags & SD_SNAP_STATE) || c.type != BL_STR || !c.v.s.n) continue;
        bl_put_u(&w, BL_CHANGE); bl_put_u(&w, 0); bl_put_u(&w, 1); bl_put_u(&w, SD_CONF + j); bl_put_val(&w, &c);
        put_rec(&w, out, octx);
    }
    for (uint32_t i = 1; i < g->n; i++) {
        const sd_rec *r = rec_at(g, i);
        if (r->kind == SD_NODE && IS_STUB(r)) {
            put_stub((const stub_t *)r->self, flags & SD_SNAP_STATE, out, octx);
        }
        else if (r->kind == SD_NODE) put_node(r, BL_CLASS, r->cls->id, (flags & SD_SNAP_STATE) ? r->cls->nslots : r->cls->ncfg,
                                         (flags & SD_SNAP_STATE) ? r->cls->secret : 0, compact ? map : 0, out, octx);
        else if (r->kind == SD_WIRE) {
            bl_put_u(&w, BL_WIRE); bl_put_u(&w, r->sort); bl_put_u(&w, map[r->a]); bl_put_u(&w, r->b); bl_put_u(&w, map[r->c]); bl_put_u(&w, r->d);
            put_rec(&w, out, octx);
        } else if (!compact) {
            bl_put_u(&w, BL_UNMAKE); bl_put_u(&w, i);
            put_rec(&w, out, octx);
        }
    }
}

typedef struct { uint8_t *p; uint32_t n, cap; int over; } merge_buf;
static void merge_out(void *o, const uint8_t *p, uint32_t n) {
    merge_buf *b = o;
    if (b->n + n > b->cap) { b->over = 1; return; }
    memcpy(b->p + b->n, p, n);
    b->n += n;
}
typedef struct { sd_rec *r; uint8_t *cfg; uint32_t n; void *self; } sw_t;
static void sw_keep(void *octx, const uint8_t *p, uint32_t n) {
    sw_t *s = (sw_t *)octx;
    if ((s->cfg = (uint8_t *)H->alloc(n ? n : 1))) { memcpy(s->cfg, p, n); s->n = n; }
}
int sd_reclass(const sd_class *old, const sd_class *neu) {
    uint32_t k = 0, at = 0;
    sw_t *sw;
    int ok = 1;
    for (int j = 0; j < SD_MAX_GROUPS; j++) for (uint32_t i = 1; G[j] && i < G[j]->n; i++) if (rec_at(G[j], i)->kind == SD_NODE && rec_at(G[j], i)->cls == old) k++;
    if (!k) return SD_OK;
    if (!(sw = (sw_t *)H->alloc(k * sizeof *sw))) return SD_NO_SPACE;
    memset(sw, 0, k * sizeof *sw);
    for (int j = 0; j < SD_MAX_GROUPS; j++) for (uint32_t i = 1; G[j] && i < G[j]->n; i++) {
        sd_rec *r = rec_at(G[j], i);
        if (r->kind != SD_NODE || r->cls != old) continue;
        sw[at].r = r;
        put_node(r, BL_CHANGE, 0, old->ncfg, 0, 0, sw_keep, &sw[at]);
        if (neu->size != old->size) sw[at].self = H->alloc(neu->size ? neu->size : 1);
        if (!sw[at].cfg || (neu->size != old->size && !sw[at].self)) ok = 0;
        at++;
    }
    for (uint32_t i = 0; i < k; i++) {
        sd_rec *r = sw[i].r;
        bl_rec rec;
        if (ok && bl_read(sw[i].cfg, sw[i].n, &rec) > 0) {
            bl_it it;
            uint32_t slot;
            bl_val v;
            if (old->drop) old->drop(r->self, H->api);
            if (sw[i].self) { H->free(r->self); r->self = sw[i].self; sw[i].self = 0; }
            memset(r->self, 0, neu->size);
            r->cls = neu;
            bl_items(&rec, &it);
            while (bl_next_pair(&it, &slot, &v)) if (neu->set) neu->set(r->self, H->api, slot, &v);
            if (neu->make) neu->make(r->self, H->api);
        }
        if (sw[i].cfg) H->free(sw[i].cfg);
        if (sw[i].self) H->free(sw[i].self);
    }
    H->free(sw);
    return ok ? SD_OK : SD_NO_SPACE;
}

int sd_merge(sd_group *from, sd_group *to) {
    merge_buf b = { 0, 0, 3072, 0 };
    uint16_t map[SD_MAX_REC];
    uint8_t pk[SD_NAME + 24];
    bl_w w;
    sd_session s = { 0, 0, 0, 0, 0, 0, 0, 0, 0 };
    uint32_t live = 0, pos = 0, i = 0;
    if (!from || !to || from == to) return SD_BAD_REF;
    for (uint32_t k = 1; k < from->n; k++) live += rec_at(from, k)->kind != SD_HOLE;
    if (to->n + live > SD_MAX_REC) return SD_NO_SPACE;
    if (!(b.p = H->alloc(b.cap))) return SD_NO_SPACE;
    sd_snapshot(from, SD_SNAP_COMPACT, merge_out, &b);
    if (b.over) { H->free(b.p); return SD_NO_SPACE; }
    sd_close(from);
    bl_w_init(&w, pk, sizeof pk);
    bl_put_u(&w, BL_MAIN); bl_put_null(&w); bl_put_str(&w, (const uint8_t *)to->name, (uint32_t)strlen(to->name)); bl_put_u(&w, to->platform);
    sd_feed(&s, pk, (uint32_t)w.len, 0, 0);
    map[0] = 0;
    while (pos < b.n) {
        bl_rec r;
        int used = bl_read(b.p + pos, b.n - pos, &r);
        if (used <= 0) break;
        if (r.op == BL_CLASS && ++i < SD_MAX_REC) {
            uint16_t at = to->n;
            sd_feed(&s, b.p + pos, (uint32_t)used, 0, 0);
            map[i] = to->n > at ? at : 0;
        } else if (r.op == BL_WIRE && ++i < SD_MAX_REC) {
            map[i] = 0;
            if (r.b && r.d && r.b < SD_MAX_REC && r.d < SD_MAX_REC && map[r.b] && map[r.d]) {
                bl_w_init(&w, pk, sizeof pk);
                bl_put_u(&w, BL_WIRE); bl_put_u(&w, r.a); bl_put_u(&w, map[r.b]); bl_put_u(&w, r.c); bl_put_u(&w, map[r.d]); bl_put_u(&w, r.e);
                sd_feed(&s, pk, (uint32_t)w.len, 0, 0);
            }
        }
        pos += (uint32_t)used;
    }
    H->free(b.p);
    return SD_OK;
}

static int set_pairs(sd_rec *r, const bl_rec *in, int notify) {
    bl_it it;
    bl_val v;
    uint32_t slot;
    bl_items(in, &it);
    while (bl_next_pair(&it, &slot, &v)) {
        int e = r->cls->set ? r->cls->set(r->self, H->api, slot, &v) : SD_BAD_SLOT;
        if (e) return e;
        if (notify) sd_changed(r->self, slot);
    }
    return SD_OK;
}

static void hole(sd_group *g) { memset(rec_at(g, g->n), 0, sizeof(sd_rec)); g->n++; }
static int user_group(const sd_group *g) { return (g->name[0] == 'u' || g->name[0] == 'f') && g->name[1] == '-'; }

static int apply(sd_group *g, const bl_rec *in, uint32_t *ref, sd_out out, void *octx) {
    sd_rec *r;
    *ref = in->a;
    switch (in->op) {
    case BL_CLASS: {
        *ref = g->n;
        if (!room(g)) return SD_NO_SPACE;
        const sd_class *c = H->find_class(in->a);
        if (!c || c->magic != SD_MAGIC || !SD_ABI_OK(c->abi)) {
            uint32_t keep = in->items_len <= SD_STUB_MAX ? in->items_len : 0, need = (uint32_t)sizeof(stub_t) + keep;
            stub_t *s;
            if (no_stub) return SD_UNKNOWN_CLASS;
            if (user_group(g)) { hole(g); return SD_UNKNOWN_CLASS; }
            if (outside && g->mem && sd_group_mem(g) + need > g->mem) return SD_NO_SPACE;
            if (!(s = (stub_t *)H->alloc(need))) return SD_NO_SPACE;
            s->id = in->a; s->n = keep ? in->n : 0; s->len = keep;
            memcpy(s->b, in->items, keep);
            r = rec_at(g, g->n++);
            r->self = s; r->cls = &STUB; r->kind = SD_NODE;
            touched(g);
            return SD_UNKNOWN_CLASS;
        }
        if (outside && g->mem && sd_group_mem(g) + c->size > g->mem) return SD_NO_SPACE;
        r = rec_at(g, g->n);
        r->self = H->alloc(c->size ? c->size : 4);
        if (!r->self) return SD_NO_SPACE;
        memset(r->self, 0, c->size);
        r->cls = c;
        r->kind = SD_NODE;
        g->n++;
        int e, made = 0;
        RUN(g, { e = set_pairs(r, in, 0); if (!e && c->make) e = c->make(r->self, H->api); });
        if (!e) { made = 1; if (outside && H->verdict) e = H->verdict(); }
        if (e && made && c->make && c->drop) { RUN(g, c->drop(r->self, H->api)); if (H->verdict) H->verdict(); }
        if (e) {
            if (!c->make && c->drop) c->drop(r->self, H->api);
            g->n--; H->free(r->self); memset(r, 0, sizeof *r); return e;
        }
        touched(g);
        return SD_OK;
    }
    case BL_CHANGE:
        if (!in->a) {
            bl_it it;
            uint32_t slot;
            bl_val v;
            bl_items(in, &it);
            while (bl_next_pair(&it, &slot, &v)) {
                if (slot == SD_CONF_PINS) {
                    uint32_t m;
                    if (pins_of(&v, &m)) return SD_BAD_FORMAT;
                    g->pins = m; touched(g);
                }
                else if (slot == SD_CONF_MEM) {
                    if (v.type != BL_INT && v.type != BL_NULL) return SD_BAD_FORMAT;
                    if (v.type == BL_INT && v.v.i < 0) return SD_BAD_FORMAT;
                    uint32_t m = v.type == BL_INT ? (uint32_t)v.v.i : 0;
                    if (m && m < sd_group_mem(g)) return SD_NO_SPACE;
                    g->mem = m; touched(g);
                }
                else if (slot == SD_CONF_HOME) {
                    if (v.type != BL_NULL && (v.type != BL_STR || v.v.s.n >= SD_ADDR)) return SD_BAD_FORMAT;
                    memset(g->home, 0, SD_ADDR);
                    if (v.type == BL_STR) memcpy(g->home, v.v.s.p, v.v.s.n);
                    touched(g);
                }
                else if (slot >= SD_CONF) {
                    int e = H->conf && slot < SD_CONF + SD_CONF_N ? H->conf(g, slot - SD_CONF, &v, 0, 0) : SD_BAD_SLOT;
                    if (e) return e;
                    touched(g);
                }
                else if (slot) spread(g, 0, slot - 1, &v);
                else if (v.type == BL_INT) { g->period = (uint16_t)v.v.i; touched(g); }
                else return SD_BAD_SLOT;
            }
            return SD_OK;
        }
        if (!(r = node_at(g, in->a))) return SD_BAD_REF;
        if (IS_STUB(r)) return SD_UNKNOWN_CLASS;
        {
            int e;
            RUN(g, e = set_pairs(r, in, 1));
            if (!e && outside && H->verdict) e = H->verdict();
            bl_it it;
            uint32_t slot;
            bl_val v;
            bl_items(in, &it);
            while (!e && bl_next_pair(&it, &slot, &v)) if (slot < r->cls->ncfg) { touched(g); break; }
            return e;
        }
    case BL_UNMAKE:
        if (in->a == g->n) {
            if (!room(g)) return SD_NO_SPACE;
            g->n++;
            return SD_OK;
        }
        if (!in->a) { sd_close(g); return SD_OK; }
        if (in->a >= g->n || rec_at(g, in->a)->kind == SD_HOLE) return SD_BAD_REF;
        {
            int node = rec_at(g, in->a)->kind == SD_NODE;
            drop_rec(rec_at(g, in->a));
            if (node)
                for (uint32_t i = 1; i < g->n; i++)
                    if (rec_at(g, i)->kind == SD_WIRE && (rec_at(g, i)->a == in->a || rec_at(g, i)->c == in->a)) drop_rec(rec_at(g, i));
        }
        touched(g);
        return SD_OK;
    case BL_QUERY: {
        *ref = 0;
        if (in->a == 0) { sd_snapshot(g, SD_SNAP_STATE, out, octx); return SD_OK; }
        if (in->a == 2) return H->info ? H->info(out, octx) : SD_BAD_FORMAT;
        if (in->a == 3) return H->view ? H->view(g, out, octx) : SD_BAD_FORMAT;
        if (in->a != 1) return SD_BAD_FORMAT;
        bl_it it;
        bl_val v;
        bl_items(in, &it);
        if (!bl_next_val(&it, &v) || v.type != BL_REF) return SD_BAD_FORMAT;
        *ref = v.v.u;
        if (!(r = node_at(g, v.v.u))) return SD_BAD_REF;
        if (IS_STUB(r)) return SD_UNKNOWN_CLASS;
        put_node(r, BL_CHANGE, v.v.u, r->cls->nslots, r->cls->secret, 0, out, octx);
        return SD_OK;
    }
    case BL_INVOKE:
        if (in->a == 0) {
            bl_it it;
            bl_val v;
            bl_items(in, &it);
            fire(g, 0, in->b, sd_arg(&it, &v) ? &v : 0);
            return SD_OK;
        }
        if (!(r = node_at(g, in->a))) return SD_BAD_REF;
        if (IS_STUB(r)) return SD_UNKNOWN_CLASS;
        if (!r->cls->call) return SD_BAD_POINT;
        {
            bl_it it, peek;
            bl_val v;
            bl_items(in, &it);
            peek = it;
            tap(g, BL_INVOKE, in->a, in->b, sd_arg(&peek, &v) ? &v : 0, 0);
            { int e; RUN(g, e = r->cls->call(r->self, H->api, in->b, &it)); return e; }
        }
    case BL_WIRE:
        *ref = g->n;
        if (!room(g)) return SD_NO_SPACE;
        if ((in->b && !node_at(g, in->b)) || (in->d && !node_at(g, in->d)) || (!in->b && !in->d)) return SD_BAD_REF;
        if (in->a == 1 && in->d && node_at(g, in->d)->cls == &SD_GROUP_CLASS && in->e < SD_GV) return SD_BAD_SLOT;
        r = rec_at(g, g->n++);
        r->kind = SD_WIRE; r->sort = (uint8_t)in->a;
        r->a = (uint16_t)in->b; r->b = (uint16_t)in->c; r->c = (uint16_t)in->d; r->d = (uint16_t)in->e;
        if (r->sort == 1) {
            sd_rec *s = node_at(g, in->b), *t = node_at(g, in->d);
            bl_val v;
            if (s && s->cls->get && !s->cls->get(s->self, H->api, in->c, &v) && v.type != BL_NULL) {
                if (!t) leave(g, in->e, &v, 1);
                else if (t->cls->set) { int e; RUN(g, e = t->cls->set(t->self, H->api, in->e, &v)); if (!e) sd_changed(t->self, in->e); }
            }
        }
        touched(g);
        return SD_OK;
    case BL_FAIL: return SD_OK;
    }
    return SD_BAD_FORMAT;
}

#if defined(SD_TWO_FUTURE) && (defined(ARDUINO) || defined(ESP8266))
#error "SD_TWO_FUTURE - lyshe dlia testiv na PK: u proshyvtsi maibutnii nomer klasu z zapysu ne pryimaietsia"
#endif
static const uint32_t CL_PAIR[][2] SD_ROM(pairs) = {
#define SD_PAIR(id, other) { other, id },
    CL_PAIRS(SD_PAIR)
#if CL_PAIRS_OLD || defined(SD_TWO_FUTURE)
    CL_PAIRS_PARTS(SD_PAIR)
#endif
#if defined(ESP32)
    CL_PAIRS_ESP32(SD_PAIR)
#endif
#undef SD_PAIR
};
int sd_alias_is(const sd_class *h) {
    return h && h->magic == SD_MAGIC && h->abi == SD_ABI6 && !h->make && !h->set && !h->get && !h->call && !h->loop && !h->drop;
}

int sd_alias_of(const sd_alias *a, const sd_class *base, sd_class *out) {
    memset(out, 0, sizeof *out);
    if (!a || !sd_alias_is(&a->c) || !base || base->id != a->base || a->c.id == a->base) return -1;
    if (base->magic != SD_MAGIC || !SD_ABI_OK(base->abi)) return -1;
    *out = *base;
    out->id = a->c.id;
    return 0;
}

uint32_t sd_class_now(uint32_t n) {
    for (uint32_t i = 0; i < sizeof CL_PAIR / sizeof CL_PAIR[0]; i++) if (CL_PAIR[i][0] == n) return CL_PAIR[i][1];
    return n;
}

uint32_t sd_feed(sd_session *s, const uint8_t *buf, uint32_t len, sd_out out, void *octx) {
    uint32_t pos = 0;
    while (pos < len) {
        bl_rec r;
        int used = bl_read(buf + pos, len - pos, &r);
        if (used == 0) break;
        if (used < 0) { fail(0, SD_BAD_FORMAT, out, octx); return len; }
        pos += (uint32_t)used;
#if CL_PAIRS_OLD || defined(SD_TWO_FUTURE)
        if (r.op == BL_CLASS) r.a = sd_class_now(r.a);
#endif
        int e;
        uint32_t ref = 0;
        if (r.op == BL_MAIN) {
            s->seen = 1;
            s->g = 0;
            s->far = 0;
            if (BL_IS_EMPTY(&r)) continue;
            if (r.v2.type != BL_STR) e = SD_BAD_FORMAT;
            else if (H->allow && (e = H->allow(s->ctx, sd_find(r.v2.v.s.p, r.v2.v.s.n), &r))) ;
            else if (!sd_find(r.v2.v.s.p, r.v2.v.s.n) && far_node(r.v2.v.s.p, r.v2.v.s.n, &s->far, &s->fari)) e = SD_OK;
            else {
                int fresh = !sd_find(r.v2.v.s.p, r.v2.v.s.n);
                e = (s->g = open_group(r.v2.v.s.p, r.v2.v.s.n, r.a)) ? SD_OK : SD_NO_SPACE;
                if (s->g && fresh && s->ctx && r.v2.v.s.n > 2 && (r.v2.v.s.p[0] == 'u' || r.v2.v.s.p[0] == 'f') && r.v2.v.s.p[1] == '-') s->g->pins = 1u << 31;
                if (s->g) s->last = s->g;
                s->alias = s->g && (strlen(s->g->name) != r.v2.v.s.n || memcmp(s->g->name, r.v2.v.s.p, r.v2.v.s.n));
                if (s->g && r.v1.type == BL_STR && r.v1.v.s.n && r.v1.v.s.n < SD_ADDR) { memset(s->g->home, 0, SD_ADDR); memcpy(s->g->home, r.v1.v.s.p, r.v1.v.s.n); }
            }
        } else if (!s->g && s->far) {
            if ((r.op != BL_INVOKE && r.op != BL_CHANGE) || r.a) e = SD_BAD_REF;
            else if (H->allow && (e = H->allow(s->ctx, s->far, &r))) ;
            else {
                bl_it it;
                bl_val v;
                uint32_t slot;
                bl_items(&r, &it);
                if (r.op == BL_INVOKE) fire(s->far, s->fari, r.b, sd_arg(&it, &v) ? &v : 0);
                else while (bl_next_pair(&it, &slot, &v)) if (slot) spread(s->far, s->fari, SD_GV + slot - 1, &v);
                e = SD_OK;
            }
        } else if (!s->g) {
            if (s->seen || s->stream) continue;
            s->seen = 1;
            e = SD_BAD_FORMAT;
        }
        else if (s->alias && r.op == BL_UNMAKE && !r.a) { e = SD_DENIED; ref = 0; }
        else if (H->allow && (e = H->allow(s->ctx, s->g, &r))) {
            ref = r.a;
            if (e == SD_UNKNOWN_CLASS && r.op == BL_CLASS && room(s->g)) { ref = s->g->n; hole(s->g); }
        }
        else if (r.op == BL_QUERY && r.a == SD_SEL_RIGHTS) { rights(s->ctx, s->g, out, octx); e = SD_OK; }
        else {
            outside = s->ctx != 0;
            no_stub = s->holes;
            e = apply(s->g, &r, &ref, out, octx);
            outside = 0; no_stub = 0;
            if (!e && r.op == BL_UNMAKE && !r.a) s->g = s->last = 0;
#ifndef SD_NO_HOLES
            if (e && s->holes && (r.op == BL_CLASS || r.op == BL_WIRE) && ref == s->g->n && room(s->g)) hole(s->g);
#endif
        }
        if (e) fail(ref, e, out, octx);
    }
    return pos;
}

void sd_loop(void) {
    for (int k = 0; k < SD_MAX_GROUPS; k++) {
        if (!G[k]) continue;
        for (uint32_t i = 1; i < G[k]->n; i++) {
            sd_rec *r = rec_at(G[k], i);
            if (r->kind == SD_NODE && r->cls->loop) RUN(G[k], r->cls->loop(r->self, H->api));
        }
    }
}

int sd_env_take(const uint8_t *p, uint32_t n, sd_env *e) {
    bl_rec r;
    bl_it it;
    bl_val v;
    uint32_t slot, left;
    int k = bl_read(p, n, &r), have = 0;
    memset(e, 0, sizeof *e);
    if (k <= 0 || r.op != BL_MAIN) return SD_BAD_FORMAT;
    e->head = e->cut = (uint32_t)k; e->body = n;
    k = bl_read(p + e->head, n - e->head, &r);
    if (k <= 0 || r.op != BL_CHANGE || r.a || !r.n) return SD_OK;
    bl_items(&r, &it);
    while (bl_next_pair(&it, &slot, &v)) if (slot < SD_ENV_TOPIC || slot > SD_ENV_READ) return SD_OK;
    bl_items(&r, &it);
    left = r.n;
    while (bl_next_pair(&it, &slot, &v)) {
        left--;
        if (slot == SD_ENV_TOPIC) {
            if (v.type != BL_STR || v.v.s.n < 3 || v.v.s.p[v.v.s.n - 2] != '/' || (v.v.s.p[v.v.s.n - 1] != 'i' && v.v.s.p[v.v.s.n - 1] != 'o')) return SD_BAD_FORMAT;
            e->topic = v.v.s.p; e->topic_n = v.v.s.n - 2; e->dir = (char)v.v.s.p[v.v.s.n - 1];
        }
        else if (slot == SD_ENV_TAG) {
            if (v.type != BL_INT || v.v.i < 1) return SD_BAD_FORMAT;
            e->tag = (uint32_t)v.v.i;
        }
        else if (slot == SD_ENV_TIME || slot == SD_ENV_COUNT) {
            if (v.type != BL_INT) return SD_BAD_FORMAT;
            if (slot == SD_ENV_TIME) { e->time = v.v.i; have |= 1; } else { e->count = v.v.i; have |= 2; }
        }
        else if (slot == SD_ENV_SIGN) {
            if (v.type != BL_STR || v.v.s.n != 32 || left || v.v.s.p + 32 != p + e->head + (uint32_t)k) return SD_BAD_FORMAT;
            e->sign = v.v.s.p; e->sat = (uint32_t)(v.v.s.p - p) - 4; e->sig = 1;
        }
        else if (slot == SD_ENV_READ) {
            if (v.type != BL_INT || v.v.i != 1) return SD_BAD_FORMAT;
            e->read = 1;
        }
        else if (slot == SD_ENV_BOOT ? v.type != BL_INT : v.type != BL_STR) return SD_BAD_FORMAT;
        else {
            if (slot == SD_ENV_BOOT) e->boot = v.v.i;
            if (slot == SD_ENV_TICKET && v.v.s.n) e->ticket = 1;
            if (slot == SD_ENV_BOOT ? v.v.i != 0 : v.v.s.n != 0) e->mark = 1;
        }
    }
    if (e->sig && (have != 3 || p[e->sat] != 0xff || p[e->sat + 1] != 0x01)) return SD_BAD_FORMAT;
    e->cut = e->head + (uint32_t)k;
    return SD_OK;
}

void sd_env_topic(bl_w *w, const uint8_t *topic, uint32_t tn, char dir, uint32_t tag, uint32_t more) {
    bl_put_u(w, BL_CHANGE); bl_put_u(w, 0); bl_put_u(w, (tag ? 2 : 1) + more);
    bl_put_u(w, SD_ENV_TOPIC);
    bl_put_u(w, 4); bl_put_u(w, tn + 2);
    if (w->len + tn + 2 <= w->cap) { memcpy(w->p + w->len, topic, tn); w->p[w->len + tn] = '/'; w->p[w->len + tn + 1] = (uint8_t)dir; w->len += tn + 2; }
    else w->overflow = 1;
    if (tag) { bl_put_u(w, SD_ENV_TAG); bl_put_int(w, (int32_t)tag); }
}

void sd_env_head(bl_w *w, const uint8_t *group, uint32_t gn, uint32_t platform, const uint8_t *topic, uint32_t tn, uint32_t tag) {
    bl_put_u(w, BL_MAIN); bl_put_null(w);
    if (gn) bl_put_str(w, group, gn); else bl_put_null(w);
    bl_put_u(w, platform);
    sd_env_topic(w, topic, tn, 'o', tag, 0);
}
