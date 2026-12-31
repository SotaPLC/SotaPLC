// Why a Wi-Fi join failed, in words.
#pragma once
#include <stdint.h>

enum { WL_WHY_NONE = 0, WL_WHY_PASS = 1, WL_WHY_NONET = 2, WL_WHY_WEAK = 3 };

static inline uint8_t wl_why(uint8_t reason) {
    switch (reason) {
    case 0: case 8: return WL_WHY_NONE;
    case 2: case 14: case 15: case 23: case 202: case 204: return WL_WHY_PASS;
    case 201: case 210: case 211: return WL_WHY_NONET;
    default: return WL_WHY_WEAK;
    }
}

static inline uint8_t wl_rank(uint8_t why) { return why == WL_WHY_PASS ? 3 : why == WL_WHY_NONET ? 2 : why == WL_WHY_WEAK ? 1 : 0; }
static inline uint8_t wl_seen(uint8_t prev, uint8_t reason) {
    uint8_t r = wl_rank(wl_why(reason));
    return r && r >= wl_rank(wl_why(prev)) ? reason : prev;
}
