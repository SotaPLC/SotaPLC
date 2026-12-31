// State of the board: pure logic.
#pragma once
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include "block.h"
#include "classes.h"

#define SI_CORES 2u
#define SI_NAME 16u
#define SI_LOAD 40u
#define SI_AGE 3600000000u
typedef struct { void *h; uint32_t num, run, next, stack; uint16_t load; int8_t core; char name[SI_NAME]; } si_task;
typedef struct { const char *board, *version, *cpu; uint32_t up, heap, heapmin, heapall, docs, docsall; int32_t rssi; } si_stat;

static inline uint32_t si_tenths(uint32_t part, uint32_t whole) {
    uint64_t x = whole ? ((uint64_t)part * 1000u + whole / 2u) / whole : 0u;
    return x > 1000u ? 1000u : (uint32_t)x;
}
static inline uint32_t si_busy(uint32_t idle, uint32_t whole) { return whole ? (1000u - si_tenths(idle, whole) + 5u) / 10u : 0u; }
static inline uint32_t si_used(uint32_t free, uint32_t all) {
    return !all || free >= all ? 0u : (uint32_t)(((uint64_t)(all - free) * 100u + all / 2u) / all);
}
static inline uint32_t si_cpu(const uint8_t *core, uint32_t n) {
    uint32_t top = 0, sum = 0;
    for (uint32_t i = 0; i < n; i++) { sum += core[i]; if (core[i] > top) top = core[i]; }
    return !n ? 0u : n <= 2u ? top : (sum + n / 2u) / n;
}
static inline void si_cores(char *out, uint32_t cap, const uint8_t *core, uint32_t n) {
    uint32_t at = 0;
    if (cap) out[0] = 0;
    for (uint32_t i = 0; i < n && at < cap; i++) at += (uint32_t)snprintf(out + at, cap - at, i ? " %u" : "%u", (unsigned)core[i]);
}
static inline void si_load(char *out, uint32_t cap, uint32_t mem, uint32_t store, uint32_t cpu, const char *version) {
    snprintf(out, cap, "%u %u %u %s", (unsigned)mem, (unsigned)store, (unsigned)cpu, version);
}

static inline int si_by_num(const void *a, const void *b) {
    uint32_t x = ((const si_task *)a)->num, y = ((const si_task *)b)->num;
    return x < y ? -1 : x > y;
}
static inline uint32_t si_order(si_task *t, uint32_t n) {
    uint32_t k = 0;
    for (uint32_t i = 0; i < n; i++) if (strncmp(t[i].name, "IDLE", 4)) { if (k != i) t[k] = t[i]; k++; }
    if (k > 1) qsort(t, k, sizeof *t, si_by_num);
    return k;
}
static inline void si_loads(si_task *t, uint32_t n, const si_task *was, uint32_t m, uint32_t whole) {
    for (uint32_t i = 0; i < n; i++) {
        uint32_t before = 0;
        for (uint32_t j = 0; j < m; j++) if (was[j].num == t[i].num) before = was[j].run;
        t[i].load = (uint16_t)(m ? si_tenths(t[i].run - before, whole) : 0u);
    }
}

static inline int32_t si_top(uint32_t x) { return x > 2147483647u ? 2147483647 : (int32_t)x; }
static inline void si_put_num(bl_w *w, uint32_t slot, int32_t v) { bl_put_u(w, slot); bl_put_int(w, v); }
static inline void si_put_text(bl_w *w, uint32_t slot, const char *s) { bl_put_u(w, slot); bl_put_str(w, (const uint8_t *)s, (uint32_t)strlen(s)); }
#define SI_STAT_MAX 160u
#define SI_TASK_MAX 48u
static inline uint32_t si_state(uint8_t *out, uint32_t cap, const si_stat *s, const si_task *t, uint32_t n) {
    bl_w w;
    bl_w_init(&w, out, cap);
    bl_put_u(&w, BL_CLASS); bl_put_u(&w, CL_SYSSTAT); bl_put_u(&w, 10);
    si_put_text(&w, 0, s->board); si_put_text(&w, 1, s->version);
    si_put_num(&w, 2, si_top(s->up)); si_put_num(&w, 3, si_top(s->heap)); si_put_num(&w, 4, si_top(s->heapmin)); si_put_num(&w, 5, si_top(s->heapall));
    si_put_num(&w, 6, si_top(s->docs)); si_put_num(&w, 7, si_top(s->docsall));
    si_put_text(&w, 8, s->cpu); si_put_num(&w, 9, s->rssi);
    for (uint32_t i = 0; i < n; i++) {
        bl_put_u(&w, BL_CLASS); bl_put_u(&w, CL_SYSTASK); bl_put_u(&w, 5);
        si_put_text(&w, 0, t[i].name); si_put_num(&w, 1, t[i].core); si_put_num(&w, 2, t[i].load);
        si_put_num(&w, 3, si_top(t[i].stack)); si_put_num(&w, 4, 0);
    }
    return w.overflow ? 0u : (uint32_t)w.len;
}
