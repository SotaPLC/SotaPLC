// Pure logic of the port.
#pragma once
#include <stdint.h>
#include <string.h>
#if defined(__has_include)
#if __has_include("sdkconfig.h")
#include "sdkconfig.h"
#endif
#endif

#define PL_PLUG_AREA 0x8000u
#define PL_STORE_AREA 0x8000u
#define PL_MAP_PAGE 0x10000u

typedef struct { uint32_t base, end; } pl_area;

static inline int pl_area_make(pl_area *a, uint32_t d_off, uint32_t d_size, uint32_t p_off, uint32_t p_size, uint32_t s_off, uint32_t s_size) {
    a->base = a->end = 0;
    if (!d_size || !p_size || !s_size) return 0;
    if (d_off + d_size != p_off || p_off + p_size != s_off) return 0;
    if (p_size != PL_PLUG_AREA || s_size != PL_STORE_AREA) return 0;
    if (d_off % PL_MAP_PAGE || d_size % 4096u || s_off + s_size <= d_off) return 0;
    a->base = d_off; a->end = s_off + s_size;
    return 1;
}
typedef struct { uint32_t off, size; } pl_part;
#define PL_HOST_MIN 0x20000u
static inline int pl_area_carve(uint32_t off, uint32_t size, pl_part *d, pl_part *p, pl_part *s) {
    d->off = d->size = p->off = p->size = s->off = s->size = 0;
    if (size < PL_HOST_MIN || size % 4096u || off % PL_MAP_PAGE || off + size < off) return 0;
    s->size = PL_STORE_AREA; s->off = off + size - PL_STORE_AREA;
    p->size = PL_PLUG_AREA; p->off = s->off - PL_PLUG_AREA;
    d->off = off; d->size = p->off - off;
    return 1;
}
static inline int pl_area_ok(const pl_area *a, uint32_t addr, uint32_t len) {
    return len && a->end > a->base && addr >= a->base && addr < a->end && len <= a->end - addr;
}

static inline unsigned pl_reset(int r) {
    switch (r) {
        case 5: case 7: case 15: return 1;
        case 4: case 13: return 2;
        case 6: return 3;
        case 3: return 4;
        case 8: return 5;
        case 2: case 10: case 11: case 12: return 6;
        default: return 0;
    }
}

static inline int pl_nvs_wipe(int stale, int shared) { return stale && !shared; }

static inline int pl_core(int want, int cpus) { return want > 0 && want < cpus ? want : 0; }

static inline int pl_tls_refused(int code, int flags) {
    if (code < 0) code = -code;
    code &= ~0x7F;
    return flags || (code >= 0x2100 && code <= 0x2780) || code == 0x3000 || code == 0x7A00 || code == 0x7680;
}

typedef struct { uint8_t max, flash_lo, flash_hi, in_lo, in_hi; } pl_chip;
static const pl_chip PL_CHIPS[2] = { { 39, 6, 11, 34, 39 }, { 21, 12, 17, 1, 0 } };
#define PL_ESP32 (PL_CHIPS[0])
#define PL_ESP32C3 (PL_CHIPS[1])
#ifdef CONFIG_IDF_TARGET_ESP32C3
#define PL_CHIP PL_ESP32C3
#else
#define PL_CHIP PL_ESP32
#endif
static inline int pl_pin_bad_on(const pl_chip *c, uint64_t mask, uint32_t pin) {
    return pin > c->max || (pin >= c->flash_lo && pin <= c->flash_hi) || !(mask >> pin & 1u);
}
static inline int pl_pin_mode_on(const pl_chip *c, uint32_t pin, uint32_t mode) {
    if (pin >= c->in_lo && pin <= c->in_hi) return mode == 1u ? -1 : 0;
    return mode == 1u ? 1 : mode == 2u ? 2 : 0;
}
static inline int pl_pin_bad(uint64_t mask, uint32_t pin) { return pl_pin_bad_on(&PL_CHIP, mask, pin); }
static inline int pl_pin_mode(uint32_t pin, uint32_t mode) { return pl_pin_mode_on(&PL_CHIP, pin, mode); }
static inline int pl_group_denies(uint32_t gpins, uint32_t pin) {
    if (!(gpins >> 31)) return 0;
    return pin > 30u || !(gpins >> pin & 1u);
}

typedef struct { char ssid[33], pass[65]; } pl_wifi;
typedef struct { pl_wifi saved, cur; } pl_nets;

static inline void pl_net_begin(pl_nets *n, const char *ssid, const char *pass) {
    pl_wifi w;
    memset(&w, 0, sizeof w);
    strncpy(w.ssid, ssid ? ssid : "", sizeof w.ssid - 1);
    strncpy(w.pass, pass ? pass : "", sizeof w.pass - 1);
    n->cur = w;
}
static inline void pl_net_save(pl_nets *n) { n->saved = n->cur; }
static inline int pl_net_saved(const pl_nets *n) { return n->saved.ssid[0] != 0; }
static inline int pl_net_inherit(pl_nets *n, int enabled, const unsigned char ssid[32], const unsigned char pass[64]) {
    if (!enabled || pl_net_saved(n) || !ssid || !ssid[0]) return 0;
    memset(&n->cur, 0, sizeof n->cur);
    memcpy(n->cur.ssid, ssid, 32);
    if (pass) memcpy(n->cur.pass, pass, 64);
    return 1;
}

#define PL_HOST_LEN 11
static inline void pl_hostname(char out[PL_HOST_LEN], const unsigned char mac[6]) {
    static const char hex[] = "0123456789ABCDEF";
    memcpy(out, "ESP-", 4);
    for (int i = 0; i < 3; i++) { out[4 + i * 2] = hex[mac[3 + i] >> 4]; out[5 + i * 2] = hex[mac[3 + i] & 15]; }
    out[10] = 0;
}

static inline uint32_t pl_duty(int duty) { return duty <= 0 ? 0u : duty >= 1023 ? 1024u : (uint32_t)duty; }

static inline int pl_pwm_timer(const uint32_t *hz, const uint8_t *use, int n, int cur, uint32_t want) {
    int t;
    for (t = 0; t < n; t++) if (use[t] && hz[t] == want) return t;
    if (cur >= 0 && cur < n && use[cur] == 1) return cur;
    for (t = 0; t < n; t++) if (!use[t]) return t;
    return -1;
}

#define PL_SCAN_MS 15000u
static inline int pl_scan_stale(uint32_t started_ms, uint32_t now_ms) { return now_ms - started_ms >= PL_SCAN_MS; }

static inline size_t pl_room(int len, size_t cap) { return len < 0 || (size_t)len + 1 >= cap ? 0 : cap - (size_t)len - 1; }

enum { PL_TCP_CLOSED = 0, PL_TCP_OPEN = 4, PL_TCP_HALF = 7 };
static inline int pl_tcp_state(int has_sock, int eof, int broken) { return !has_sock || broken ? PL_TCP_CLOSED : eof ? PL_TCP_HALF : PL_TCP_OPEN; }
static inline int pl_conn_lost(int state, int unread, int waits_input) { return state == PL_TCP_CLOSED || (state == PL_TCP_HALF && !unread && waits_input); }

enum { PL_PLACE_FREE = 0, PL_PLACE_BUSY = 1, PL_PLACE_MUTE = 2 };
#define PL_SPARE_MS 1000u
static inline int pl_spare(const uint8_t *place, const uint32_t *at, int n, uint32_t now) {
  int v = -1;
  for (int i = 0; i < n; i++) {
    if (place[i] == PL_PLACE_FREE) return -1;
    if (place[i] == PL_PLACE_MUTE && now - at[i] >= PL_SPARE_MS && (v < 0 || now - at[i] > now - at[v])) v = i;
  }
  return v;
}

#define PL_RB 256
enum { PL_RX_NONE = -1, PL_RX_ERR = -2 };
typedef int (*pl_rx)(void *ctx, unsigned char *buf, size_t n);
typedef struct { uint16_t n, p; uint32_t dry; unsigned char has_dry, eof, err; unsigned char b[PL_RB]; } pl_rb;
static inline void pl_rb_init(pl_rb *r) { r->n = r->p = 0; r->dry = 0; r->has_dry = r->eof = r->err = 0; }
static inline int pl_rb_pull(pl_rb *r, unsigned char *buf, size_t n, pl_rx rx, void *ctx, uint32_t now) {
  if (r->eof || (r->has_dry && r->dry == now)) return 0;
  int got = rx(ctx, buf, n);
  if (got > 0) { r->has_dry = 0; return got; }
  if (got == 0) r->eof = 1;
  else if (got == PL_RX_ERR) r->eof = r->err = 1;
  else { r->has_dry = 1; r->dry = now; }
  return 0;
}
static inline int pl_rb_avail(pl_rb *r, pl_rx rx, void *ctx, uint32_t now) {
  if (r->p >= r->n) { r->p = 0; r->n = (uint16_t)pl_rb_pull(r, r->b, PL_RB, rx, ctx, now); }
  return r->n - r->p;
}
static inline int pl_rb_read(pl_rb *r, unsigned char *buf, size_t n, pl_rx rx, void *ctx, uint32_t now) {
  if (!n) return 0;
  if (r->p >= r->n && n >= PL_RB) return pl_rb_pull(r, buf, n, rx, ctx, now);
  size_t have = (size_t)pl_rb_avail(r, rx, ctx, now);
  if (have > n) have = n;
  memcpy(buf, r->b + r->p, have);
  r->p = (uint16_t)(r->p + have);
  return (int)have;
}

#define PL_FW_MARK "SOTABRD="
#define PL_FW_MAGIC 0xE9u
#define PL_FW_CONFIRM_MS 30000u
typedef struct {
    char board[24], name[24];
    uint32_t total, got;
    uint8_t active, err, mi, ni, seen;
} pl_fw;

static inline void pl_fw_init(pl_fw *f, const char *board) {
    memset(f, 0, sizeof *f);
    strncpy(f->board, board ? board : "", sizeof f->board - 1);
}
static inline int pl_fw_begin(pl_fw *f, uint32_t len, uint32_t slot) {
    if (f->active) return 409;
    if (!slot) return 501;
    if (!len || len > slot) return 507;
    f->total = len; f->got = 0; f->mi = f->ni = f->seen = 0; f->name[0] = 0; f->err = 0; f->active = 1;
    return 0;
}
static inline int pl_fw_feed(pl_fw *f, const unsigned char *p, size_t n) {
    static const char mark[] = PL_FW_MARK;
    if (!f->active) return 0;
    if (!f->got && n && p[0] != PL_FW_MAGIC) { f->err = 2; return 0; }
    for (size_t i = 0; i < n && f->seen != 2; i++) {
        unsigned char c = p[i];
        if (f->seen == 1) {
            if (c == '\n' || !c) {
                f->name[f->ni] = 0;
                if (f->ni) f->seen = 2;
                else { f->seen = 0; f->mi = 0; }
            } else if (f->ni + 1u < sizeof f->name) f->name[f->ni++] = (char)c;
            else { f->seen = 0; f->mi = 0; }
        } else if (c == (unsigned char)mark[f->mi]) {
            if (++f->mi == sizeof mark - 1) { f->seen = 1; f->ni = 0; f->mi = 0; }
        } else f->mi = c == (unsigned char)mark[0];
    }
    f->got += (uint32_t)n;
    return 1;
}
static inline int pl_fw_end(pl_fw *f) {
    if (!f->active) return 409;
    f->active = 0;
    if (f->got != f->total) { f->err = 3; return 400; }
    if (f->seen != 2 || strcmp(f->name, f->board)) { f->err = 4; return 400; }
    return 200;
}
static inline void pl_fw_abort(pl_fw *f) { f->active = 0; }
static inline int pl_fw_confirm(int pending, int normal_start, uint32_t up_ms, int *said) {
    if (!pending || !normal_start || *said || up_ms < PL_FW_CONFIRM_MS) return 0;
    *said = 1;
    return 1;
}

#define PL_SS_BLOCK 64
#define PL_SS_BOOTS 2u
typedef struct { uint32_t boots, secs, key[8], sum; } pl_ss;
static inline uint32_t pl_ss_sum(const pl_ss *r) {
    const unsigned char *p = (const unsigned char *)r;
    uint32_t h = 2166136261u;
    for (size_t i = 0; i < sizeof *r - sizeof r->sum; i++) h = (h ^ p[i]) * 16777619u;
    return h;
}
static inline void pl_ss_drop(pl_ss *r) { memset(r, 0, sizeof *r); }
static inline void pl_ss_keep(pl_ss *r, const uint32_t key[8], uint32_t now_s) {
    r->boots = PL_SS_BOOTS; r->secs = now_s;
    memcpy(r->key, key, sizeof r->key);
    r->sum = pl_ss_sum(r);
}
static inline int pl_ss_take(pl_ss *r, uint32_t key[8], uint32_t *base) {
    if (r->sum != pl_ss_sum(r) || !r->boots || r->boots > PL_SS_BOOTS) { pl_ss_drop(r); return 0; }
    memcpy(key, r->key, sizeof r->key);
    *base = r->secs + 1u;
    if (!--r->boots) pl_ss_drop(r); else r->sum = pl_ss_sum(r);
    return 1;
}
