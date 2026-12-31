// Framing of the serial stream.
#pragma once
#include <stdint.h>
#include <stddef.h>

#define UL_END 0xC0u
#define UL_ESC 0xDBu
#define UL_ESC_END 0xDCu
#define UL_ESC_ESC 0xDDu
#define UL_RESIDUE 0x2144DF1Cu

enum { UL_NONE = 0, UL_JUNK = -1, UL_BIG = -2 };

static inline uint32_t ul_crc(uint32_t crc, uint8_t b) {
    crc ^= b;
    for (int i = 0; i < 8; i++) crc = (crc >> 1) ^ (0xEDB88320u & (0u - (crc & 1u)));
    return crc;
}

typedef struct {
    uint8_t *buf;
    uint32_t cap, n;
    uint32_t crc;
    uint8_t esc, bad;
} ul_rx;

static inline void ul_rx_init(ul_rx *r, uint8_t *buf, uint32_t cap) { r->buf = buf; r->cap = cap; r->n = 0; r->crc = 0xFFFFFFFFu; r->esc = 0; r->bad = 0; }

static inline int ul_feed(ul_rx *r, uint8_t b) {
    if (b == UL_END) {
        uint32_t n = r->n, crc = ~r->crc;
        int torn = r->esc || r->bad;
        r->n = 0; r->crc = 0xFFFFFFFFu; r->esc = 0; r->bad = 0;
        if (!n) return UL_NONE;
        if (torn || n < 5 || crc != UL_RESIDUE) return UL_JUNK;
        if (n > r->cap) return UL_BIG;
        return (int)(n - 4);
    }
    if (r->esc) {
        r->esc = 0;
        if (b == UL_ESC_END) b = UL_END; else if (b == UL_ESC_ESC) b = UL_ESC; else r->bad = 1;
    } else if (b == UL_ESC) { r->esc = 1; return UL_NONE; }
    if (r->n < r->cap) r->buf[r->n] = b;
    if (r->n != 0xFFFFFFFFu) r->n++;
    r->crc = ul_crc(r->crc, b);
    return UL_NONE;
}

typedef struct { void (*put)(void *ctx, uint8_t b); void *ctx; uint32_t crc; } ul_tx_t;

static inline void ul_tx_byte(ul_tx_t *t, uint8_t b) {
    if (b == UL_END) { t->put(t->ctx, UL_ESC); t->put(t->ctx, UL_ESC_END); }
    else if (b == UL_ESC) { t->put(t->ctx, UL_ESC); t->put(t->ctx, UL_ESC_ESC); }
    else t->put(t->ctx, b);
}
static inline void ul_tx_begin(ul_tx_t *t, void (*put)(void *, uint8_t), void *ctx) { t->put = put; t->ctx = ctx; t->crc = 0xFFFFFFFFu; put(ctx, UL_END); }
static inline void ul_tx(ul_tx_t *t, const uint8_t *p, uint32_t n) { for (uint32_t i = 0; i < n; i++) { t->crc = ul_crc(t->crc, p[i]); ul_tx_byte(t, p[i]); } }
static inline void ul_tx_end(ul_tx_t *t) {
    uint32_t c = ~t->crc;
    for (int i = 0; i < 4; i++) ul_tx_byte(t, (uint8_t)(c >> (8 * i)));
    t->put(t->ctx, UL_END);
}
