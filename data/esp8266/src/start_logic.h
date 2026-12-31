// How the start mode is chosen.
#pragma once
#include <stdint.h>

#define START_MAGIC 0x53544131u
#define START_FAILS 3
#define START_STABLE_MS 60000u
#define START_PIN_MS 1000u

enum { START_NORMAL = 0, START_EMPTY = 1 };
enum { START_WHY_NONE = 0, START_WHY_CMD = 1, START_WHY_PIN = 2, START_WHY_CRASH = 3 };
#define START_IS_CRASH(reason) ((reason) >= 1u && (reason) <= 3u)
#define START_WANT_EMPTY 1u
#define START_OWN 2u

typedef struct {
    uint32_t magic;
    uint8_t fails;
    uint8_t want;
    uint8_t mode, why;
    uint32_t sum;
} start_rec;

static inline uint32_t start_sum(const start_rec *r) {
    uint32_t h = 2166136261u;
    const uint8_t *p = (const uint8_t *)r;
    for (int i = 0; i < 8; i++) { h ^= p[i]; h *= 16777619u; }
    return h;
}
static inline int start_valid(const start_rec *r) { return r->magic == START_MAGIC && r->sum == start_sum(r) && r->want <= (START_WANT_EMPTY | START_OWN); }
static inline void start_seal(start_rec *r) { r->magic = START_MAGIC; r->sum = start_sum(r); }

static inline int start_boot(start_rec *r, unsigned reason, int pin_low) {
    if (!start_valid(r)) { r->fails = 0; r->want = 0; }
    r->mode = START_NORMAL; r->why = START_WHY_NONE;
    if (START_IS_CRASH(reason) || (reason == 4u && !(r->want & START_OWN))) { if (r->fails < 255) r->fails++; }
    else r->fails = 0;
    if (pin_low) { r->mode = START_EMPTY; r->why = START_WHY_PIN; }
    else if (r->want & START_WANT_EMPTY) { r->mode = START_EMPTY; r->why = START_WHY_CMD; }
    else if (r->fails >= START_FAILS) { r->mode = START_EMPTY; r->why = START_WHY_CRASH; }
    r->want = 0;
    start_seal(r);
    return r->mode;
}
static inline void start_stable(start_rec *r) { r->fails = 0; start_seal(r); }
static inline void start_want(start_rec *r, int empty) { r->want = (uint8_t)((r->want & START_OWN) | (empty ? START_WANT_EMPTY : 0u)); start_seal(r); }
static inline void start_own(start_rec *r) { r->want |= START_OWN; start_seal(r); }

static inline const char *start_mode_name(unsigned mode) { return mode == START_EMPTY ? "empty" : "normal"; }
static inline const char *start_why_name(unsigned why) {
    return why == START_WHY_CMD ? "cmd" : why == START_WHY_PIN ? "pin" : why == START_WHY_CRASH ? "crash" : "none";
}
