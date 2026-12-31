// Service lists as records.
#include "lists.h"
#include "classes.h"
#include <string.h>

typedef struct { uint16_t cls, two; const char *fmt; char row, sep; } ls_kind;
static const ls_kind VIEW[] = {
      { CL_PLUG, CL_PLUG_TWO, "i", ',', 0 },
      { CL_PLUG, CL_PLUG_TWO, "iS", ',', ':' },
      { CL_WEBC, CL_WEBC_TWO, "s", ',', 0 },
      { CL_SOURCE, CL_SOURCE_TWO, "s", '\n', 0 },
      { CL_PEER, CL_PEER_TWO, "ss", '\n', ' ' },
      { CL_PKEY, CL_PKEY_TWO, "ss", '\n', ' ' },
      { CL_SEEN, CL_SEEN_TWO, "ssS", '\n', ' ' },
      { CL_NET, CL_NET_TWO, "ibs", '\n', ' ' },
      { CL_ENDPOINT, CL_ENDPOINT_TWO, "ssss", 0, '\n' },
};
static const ls_kind STORE[] = {
      { CL_PLUG, CL_PLUG_TWO, "is", '\n', ' ' },
      { CL_SOURCE, CL_SOURCE_TWO, "s", '\n', 0 },
      { CL_ENDPOINT, CL_ENDPOINT_TWO, "ssss", 0, '\n' },
};
static const char F_PKEY[] = "ssss", F_PEER[] = "sss";

uint32_t ls_room(const char *t, uint32_t n, char row) {
    uint32_t rows = 1;
    for (uint32_t i = 0; i < n; i++) if (t[i] == row) rows++;
    return n + 4 + rows * (3 + 4 * REC_MAX);
}

static void str_slot(bl_w *w, uint32_t slot, const char *p, size_t n) { bl_put_u(w, slot); bl_put_str(w, (const uint8_t *)p, (uint32_t)n); }

static void app_row(bl_w *w, const char *t, size_t n) {
    const char *sp = (const char *)memchr(t, ' ', n);
    size_t head = sp ? (size_t)(sp - t) : n, name = sp ? n - head - 1 : 0;
    const char *col = (const char *)memchr(t, ':', head);
    size_t key = col ? (size_t)(col - t) : head, icon = col ? head - key - 1 : 0;
    if (!key) return;
    bl_put_u(w, BL_CLASS); bl_put_u(w, CL_APP); bl_put_u(w, 1u + (icon ? 1 : 0) + (name ? 1 : 0));
    str_slot(w, 0, t, key);
    if (icon) str_slot(w, 1, col + 1, icon);
    if (name) str_slot(w, 2, sp + 1, name);
}

void ls_entry(bl_w *w, const char *name, int32_t size, int live) {
    bl_put_u(w, BL_CLASS); bl_put_u(w, CL_ENTRY); bl_put_u(w, 2);
    str_slot(w, 0, name, strlen(name));
    if (size >= 0) { bl_put_u(w, 1); bl_put_int(w, size); }
    else { bl_put_u(w, 2); bl_put_bool(w, live); }
}

void ls_slot(bl_w *w, int view, const char *t, uint32_t n) {
    if (view != LV_APPS) { const ls_kind *k = &VIEW[view]; rec_put(w, k->cls, k->fmt, t, n, k->row, k->sep); return; }
    for (const char *e = t + n; t < e;) {
        const char *q = (const char *)memchr(t, '\n', (size_t)(e - t));
        app_row(w, t, (size_t)((q ? q : e) - t));
        if (!q) break;
        t = q + 1;
    }
}

int ls_in(int view, const bl_val *v, char *out, uint32_t cap, uint32_t *len) {
    const ls_kind *k = &VIEW[view];
    *len = 0;
    if (v->type != BL_STR && v->type != BL_BYTES) return SD_BAD_FORMAT;
    if (v->v.s.n && v->v.s.p[0] >= BL_MAIN && v->v.s.p[0] <= BL_CLASS)
        return rec_text(v->v.s.p, v->v.s.n, k->cls, k->two, k->fmt, k->row, k->sep, out, cap, len);
    if (v->v.s.n > cap) return SD_NO_SPACE;
    memcpy(out, v->v.s.p, v->v.s.n);
    *len = v->v.s.n;
    return SD_OK;
}

uint32_t ls_pack(int kind, const char *t, uint32_t n, uint8_t *out, uint32_t cap) {
    bl_w w;
    bl_w_init(&w, out, cap);
    rec_head(&w);
    if (kind == LS_ABOUT) { bl_put_u(&w, BL_CLASS); bl_put_u(&w, CL_ENDPOINT); bl_put_u(&w, 1); str_slot(&w, 4, t, n); }
    else if (kind == LS_DEV) {
        for (const char *e = t + n; t < e;) {
            const char *q = (const char *)memchr(t, '\n', (size_t)(e - t));
            size_t l = (size_t)((q ? q : e) - t);
            if (l > 2 && t[1] == ' ' && (t[0] == 'k' || t[0] == 'd')) rec_row(&w, t[0] == 'k' ? CL_PKEY : CL_PEER, t[0] == 'k' ? F_PKEY : F_PEER, t + 2, l - 2, ' ');
            if (!q) break;
            t = q + 1;
        }
    }
    else { const ls_kind *k = &STORE[kind]; rec_put(&w, k->cls, k->fmt, t, n, k->row, k->sep); }
    return w.overflow ? 0 : (uint32_t)w.len;
}

int ls_unpack(int kind, const uint8_t *p, uint32_t n, char *out, uint32_t cap, uint32_t *len) {
    int form = rec_body(&p, &n), rc;
    uint32_t at = 0;
    *len = 0;
    if (form < 0) return -1;
    if (!form) {
        if (n > cap) return -2;
        memcpy(out, p, n);
        *len = n;
        return 0;
    }
    if (kind != LS_ABOUT && kind != LS_DEV) {
        const ls_kind *k = &STORE[kind];
        rc = rec_text(p, n, k->cls, k->two, k->fmt, k->row, k->sep, out, cap, len);
        return rc == SD_OK ? 0 : rc == SD_NO_SPACE ? -2 : -1;
    }
    while (n) {
        bl_rec r;
        int used = bl_read(p, n, &r);
        if (used <= 0 || r.op != BL_CLASS) return -1;
        if (kind == LS_ABOUT) {
            bl_it it; bl_val v; uint32_t slot;
            if ((r.a != CL_ENDPOINT && r.a != CL_ENDPOINT_TWO) || at) return -1;
            bl_items(&r, &it);
            if (!bl_next_pair(&it, &slot, &v) || slot != 4 || v.type != BL_STR || !v.v.s.n) return -1;
            if (v.v.s.n > cap) return -2;
            memcpy(out, v.v.s.p, v.v.s.n); at = v.v.s.n;
        } else {
            int key = r.a == CL_PKEY || r.a == CL_PKEY_TWO, k;
            if (!key && r.a != CL_PEER && r.a != CL_PEER_TWO) return -1;
            if (at + 3 > cap) return -2;
            out[at++] = key ? 'k' : 'd'; out[at++] = ' ';
            k = rec_line(&r, key ? F_PKEY : F_PEER, '\n', ' ', out + at, cap - at - 1);
            if (k < 0) return k == -2 ? -2 : -1;
            at += (uint32_t)k;
            out[at++] = '\n';
        }
        p += used; n -= (uint32_t)used;
    }
    if (kind == LS_ABOUT && !at) return -1;
    *len = at;
    return 0;
}
