// Part files and their copies in executable memory.
#pragma once
#include <stdint.h>
#include <string.h>
#include "block.h"
#include "classes.h"

#define PL_PART32_WORDS 1024u

enum { PL_PART_OK, PL_PART_SHORT, PL_PART_MAGIC, PL_PART_CHIP, PL_PART_SIZE, PL_PART_CODE, PL_PART_WORD, PL_PART_AIM };

typedef struct {
    uint32_t id, len, nc, nd, code, code_end;
    const uint8_t *relc, *reld, *blob;
} pl_part32;

static inline uint32_t pl_w(const uint8_t *p) { uint32_t w; memcpy(&w, p, 4); return w; }

static inline const char *pl_part32_why(int e) {
    switch (e) {
    case PL_PART_OK: return "гаразд";
    case PL_PART_SHORT: return "файл обірвано: запис неповний";
    case PL_PART_MAGIC: return "це не файл деталі для ESP32";
    case PL_PART_CHIP: return "деталь зібрано для іншого процесора";
    case PL_PART_SIZE: return "у записі бракує поля або довжини не сходяться";
    case PL_PART_CODE: return "межі коду в блоці хибні";
    case PL_PART_WORD: return "зсув слова з адресою хибний";
    default: return "слово з адресою вказує не туди, куди каже його перелік";
    }
}

static inline int pl_part32_parse(const uint8_t *f, uint32_t n, uint32_t head, pl_part32 *p) {
    bl_rec r;
    bl_it it;
    bl_val v;
    uint32_t slot, have = 0;
    int chip = 0, used;
    memset(p, 0, sizeof *p);
    used = n ? bl_read(f, n, &r) : 0;
    if (!used) return PL_PART_SHORT;
    if (used < 0 || r.op != BL_CLASS || (r.a != CL_PLUG && r.a != CL_PLUG_TWO)) return PL_PART_MAGIC;
    if (n - (uint32_t)used > 3u) return PL_PART_SIZE;
    for (uint32_t i = (uint32_t)used; i < n; i++) if (f[i] != 0xFF) return PL_PART_SIZE;
    bl_items(&r, &it);
    while (bl_next_pair(&it, &slot, &v)) {
        if (slot > 7u || slot == 1u) continue;
        if (slot == 2u) { if (v.type != BL_STR) return PL_PART_SIZE; chip = v.v.s.n == 5u && !memcmp(v.v.s.p, "esp32", 5); }
        else if (slot == 0u || slot == 3u || slot == 4u) {
            if (v.type != BL_INT || v.v.i < 0) return PL_PART_SIZE;
            if (slot == 0u) p->id = (uint32_t)v.v.i; else if (slot == 3u) p->code = (uint32_t)v.v.i; else p->code_end = (uint32_t)v.v.i;
        } else {
            if (v.type != BL_BYTES || (v.v.s.n & 3u)) return PL_PART_SIZE;
            if (slot == 5u) { p->relc = v.v.s.p; p->nc = v.v.s.n / 4u; }
            else if (slot == 6u) { p->reld = v.v.s.p; p->nd = v.v.s.n / 4u; }
            else { p->blob = v.v.s.p; p->len = v.v.s.n; }
        }
        have |= 1u << slot;
    }
    if ((have & 0xFDu) != 0xFDu) return PL_PART_SIZE;
    if (!chip) return PL_PART_CHIP;
    if (p->nc > PL_PART32_WORDS || p->nd > PL_PART32_WORDS || p->len < head || p->len < 4u) return PL_PART_SIZE;
    if ((p->code & 3u) || (p->code_end & 3u) || p->code < head || p->code_end < p->code || p->code_end > p->len) return PL_PART_CODE;
    for (uint32_t i = 0, last = 0; i < p->nc + p->nd; i++) {
        uint32_t k = i < p->nc ? i : i - p->nc;
        uint32_t o = pl_w((i < p->nc ? p->relc : p->reld) + 4u * k), x;
        if ((o & 3u) || o > p->len - 4u || (k && o <= last)) return PL_PART_WORD;
        last = o;
        x = pl_w(p->blob + o);
        if (i < p->nc ? !(x >= p->code && x < p->code_end) : !(x < p->code || (x >= p->code_end && x <= p->len))) return PL_PART_AIM;
    }
    return PL_PART_OK;
}

static inline int pl_part32_alias(const pl_part32 *p, uint32_t head, uint32_t *base) {
    if (p->nc || p->nd || p->code != p->code_end || p->len != head + 4u) return 0;
    *base = pl_w(p->blob + head);
    return 1;
}

static inline int pl_part32_verdict(int foreign, int parse, int class_ok, int kernel_only, int in_area, int replace,
                                    int count, int cap, uint32_t need, uint32_t room) {
    if (foreign || parse == PL_PART_CHIP) return 415;
    if (parse != PL_PART_OK || !class_ok) return 400;
    if (kernel_only || (in_area && !replace)) return 409;
    if (count >= cap || need > room) return 507;
    return 0;
}

static inline uint32_t pl_part32_code_len(const pl_part32 *p) { return p->code_end - p->code; }
static inline uint32_t pl_part32_data_len(const pl_part32 *p) { return p->len - (p->code_end - p->code); }

static inline void pl_part32_load(const pl_part32 *p, uint32_t *code, uint8_t *data, uint32_t code_at, uint32_t data_at) {
    uint32_t cl = pl_part32_code_len(p);
    memcpy(data, p->blob, p->code);
    memcpy(data + p->code, p->blob + p->code_end, p->len - p->code_end);
    for (uint32_t o = 0; o < cl; o += 4) ((volatile uint32_t *)code)[o / 4] = pl_w(p->blob + p->code + o);
    for (uint32_t i = 0; i < p->nc + p->nd; i++) {
        uint32_t o = pl_w(i < p->nc ? p->relc + 4u * i : p->reld + 4u * (i - p->nc)), v = pl_w(p->blob + o), w;
        if (i < p->nc) w = code_at + (v - p->code);
        else w = data_at + (v < p->code ? v : v - cl);
        if (o >= p->code && o < p->code_end) ((volatile uint32_t *)code)[(o - p->code) / 4] = w;
        else memcpy(data + (o < p->code ? o : o - cl), &w, 4);
    }
}
