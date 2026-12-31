// Pulse counting on an input.
#ifndef SD_PULSE_H
#define SD_PULSE_H
#include <stdint.h>

typedef struct {
    uint32_t rise;
    uint32_t pend;
    uint32_t n, span, high;
    uint8_t lvl, has;
} sd_pulse;

static inline void sd_pulse_start(sd_pulse *p, uint32_t lvl) {
    p->rise = p->pend = p->n = p->span = p->high = 0;
    p->lvl = (uint8_t)!!lvl;
    p->has = 0;
}

static inline __attribute__((always_inline)) void sd_pulse_edge(sd_pulse *p, uint32_t lvl, uint32_t t) {
    lvl = !!lvl;
    if (lvl == p->lvl) return;
    p->lvl = (uint8_t)lvl;
    if (lvl) {
        if (p->has) { p->n++; p->span += t - p->rise; p->high += p->pend; }
        p->rise = t; p->pend = 0; p->has = 1;
    } else if (p->has) p->pend = t - p->rise;
}

static inline uint32_t sd_pulse_take(sd_pulse *p, uint32_t *out) {
    out[0] = p->n; out[1] = p->span; out[2] = p->high;
    if (!p->n) p->has = 0;
    p->n = p->span = p->high = 0;
    return p->lvl;
}

typedef struct { sd_pulse p; uint8_t pin, on; } sd_pulse_in;

static inline sd_pulse_in *sd_pulse_of(sd_pulse_in *t, uint32_t n, uint32_t pin) {
    uint32_t i;
    for (i = 0; i < n; i++) if (t[i].on && t[i].pin == pin) return &t[i];
    return 0;
}

static inline int32_t sd_pulse_grab(sd_pulse_in *t, uint32_t n, uint32_t pin, sd_pulse_in **got) {
    uint32_t i;
    *got = 0;
    if (sd_pulse_of(t, n, pin)) return -2;
    for (i = 0; i < n; i++) if (!t[i].on) { *got = &t[i]; return 0; }
    return -1;
}
#endif
