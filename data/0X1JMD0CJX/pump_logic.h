// Status signal of the pump.
#pragma once
#include <stdint.h>

static inline uint32_t pump_udiv(uint32_t n, uint32_t d) {
    uint32_t q = 0, r = 0;
    for (int i = 31; i >= 0; i--) { r = (r << 1) | (n >> i & 1u); if (r >= d) { r -= d; q |= 1u << i; } }
    return q;
}

static inline int32_t pump_duty(int32_t speed, int32_t prof, int32_t inv) {
    int32_t in;
    if (speed < 0) speed = 0;
    if (speed > 100) speed = 100;
    if (prof == 2) in = speed ? 15 + (int32_t)pump_udiv((uint32_t)(speed - 1) * 75u + 49u, 99u) : 2;
    else in = speed ? 84 - (int32_t)pump_udiv((uint32_t)(speed - 1) * 74u + 49u, 99u) : 100;
    return inv ? 100 - in : in;
}

static inline int pump_state(int32_t pct, int32_t *watts) {
    *watts = 0;
    if (pct >= 93) return 4;
    if (pct >= 88) return 3;
    if (pct >= 82) return 2;
    if (pct >= 72) return 1;
    *watts = pct < 0 ? 0 : pct > 70 ? 70 : pct;
    return 0;
}
