// Lists as lines of text and as records.
#include "rec.h"
#include <string.h>

static int num(const char *t, size_t n, int32_t *out) {
    size_t i = n && t[0] == '-';
    int32_t v = 0;
    if (i == n || n > 11) return 0;
    for (; i < n; i++) { if (t[i] < '0' || t[i] > '9') return 0; v = v * 10 + (t[i] - '0'); }
    *out = t[0] == '-' ? -v : v;
    return 1;
}

int rec_row(bl_w *w, uint32_t cls, const char *fmt, const char *t, size_t n, char sep) {
    const char *f[REC_MAX], *e = t + n;
    size_t l[REC_MAX];
    int32_t iv[REC_MAX];
    int k = 0, cnt = 0, nf = (int)strlen(fmt);
    if (!n) return 0;
    for (; k < nf; k++) {
        const char *q = k == nf - 1 ? 0 : (const char *)memchr(t, sep, (size_t)(e - t));
        f[k] = t; l[k] = (size_t)((q ? q : e) - t);
        if (!q) { k++; break; }
        t = q + 1;
    }
    for (int i = 0; i < k; i++) {
        int has = fmt[i] == 'i' ? num(f[i], l[i], &iv[i]) : l[i] && !(fmt[i] == 'S' && l[i] == 1 && f[i][0] == '-');
        if (has) cnt++; else l[i] = (size_t)-1;
    }
    bl_put_u(w, BL_CLASS); bl_put_u(w, cls); bl_put_u(w, (uint32_t)cnt);
    for (int i = 0; i < k; i++) {
        if (l[i] == (size_t)-1) continue;
        bl_put_u(w, (uint32_t)i);
        if (fmt[i] == 'i') bl_put_int(w, iv[i]);
        else if (fmt[i] == 'b') bl_put_bool(w, l[i] == 1 && f[i][0] == '1');
        else bl_put_str(w, (const uint8_t *)f[i], (uint32_t)l[i]);
    }
    return 1;
}

void rec_put(bl_w *w, uint32_t cls, const char *fmt, const char *t, size_t n, char row, char sep) {
    const char *e = t + n;
    while (t < e) {
        const char *q = row ? (const char *)memchr(t, row, (size_t)(e - t)) : 0;
        rec_row(w, cls, fmt, t, (size_t)((q ? q : e) - t), sep);
        if (!q) break;
        t = q + 1;
    }
}

int rec_line(const bl_rec *r, const char *fmt, char row, char sep, char *out, uint32_t cap) {
    bl_val v[REC_MAX], x;
    bl_it it;
    uint32_t slot, len = 0;
    int nf = (int)strlen(fmt);
    for (int i = 0; i < nf; i++) v[i].type = BL_NULL;
    bl_items(r, &it);
    while (bl_next_pair(&it, &slot, &x)) {
        if (slot >= (uint32_t)nf || v[slot].type != BL_NULL) return -1;
        char c = fmt[slot];
        if (c == 'i' ? x.type != BL_INT : c == 'b' ? x.type != BL_BOOL : x.type != BL_STR) return -1;
        if (x.type == BL_STR) for (uint32_t i = 0; i < x.v.s.n; i++) {
            char ch = (char)x.v.s.p[i];
            if (!ch || (row && ch == row) || ((int)slot < nf - 1 && ch == sep)) return -1;
        }
        v[slot] = x;
    }
    for (int i = 0; i < nf; i++) {
        char num10[12];
        const char *s = "";
        uint32_t n = 0;
        if (i) { if (len + 1 > cap) return -2; out[len++] = sep; }
        if (v[i].type == BL_STR) { s = (const char *)v[i].v.s.p; n = v[i].v.s.n; }
        else if (v[i].type == BL_BOOL || fmt[i] == 'b') { s = v[i].type == BL_BOOL && v[i].v.u ? "1" : "0"; n = 1; }
        else if (v[i].type == BL_INT) {
            uint32_t u = v[i].v.i < 0 ? 0u - (uint32_t)v[i].v.i : (uint32_t)v[i].v.i;
            int at = (int)sizeof num10;
            do { num10[--at] = (char)('0' + u % 10); u /= 10; } while (u);
            if (v[i].v.i < 0) num10[--at] = '-';
            s = num10 + at; n = (uint32_t)((int)sizeof num10 - at);
        }
        else if (fmt[i] == 'i') { s = "?"; n = 1; }
        else if (fmt[i] == 'S') { s = "-"; n = 1; }
        if (len + n > cap) return -2;
        memcpy(out + len, s, n); len += n;
    }
    return (int)len;
}

int rec_text(const uint8_t *p, uint32_t n, uint32_t cls, uint32_t two, const char *fmt, char row, char sep, char *out, uint32_t cap, uint32_t *len) {
    const uint8_t *p0 = p;
    uint32_t at = 0;
    *len = 0;
    while (n) {
        bl_rec r;
        int used = bl_read(p, n, &r), k;
        if (used <= 0 || r.op != BL_CLASS || (r.a != cls && r.a != two)) return SD_BAD_FORMAT;
        if (!row && p != p0) return SD_BAD_FORMAT;
        k = rec_line(&r, fmt, row, sep, out + at, cap - at);
        if (k < 0) return k == -2 ? SD_NO_SPACE : SD_BAD_FORMAT;
        at += (uint32_t)k;
        if (row) { if (at >= cap) return SD_NO_SPACE; out[at++] = row; }
        p += used; n -= (uint32_t)used;
    }
    *len = at;
    return SD_OK;
}

void rec_head(bl_w *w) { bl_put_u(w, BL_MAIN); bl_put_null(w); bl_put_null(w); bl_put_u(w, 0); }

int rec_body(const uint8_t **p, uint32_t *n) {
    bl_rec r;
    int used;
    if (!*n || (*p)[0] < BL_MAIN || (*p)[0] > BL_CLASS) return 0;
    used = bl_read(*p, *n, &r);
    if (used <= 0 || !BL_IS_EMPTY(&r)) return -1;
    *p += used; *n -= (uint32_t)used;
    return 1;
}
