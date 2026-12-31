// Debugger: interface.
#pragma once
#include <stdint.h>
#ifndef SOTA_DEBUG
#define SOTA_DEBUG 1
#endif
typedef void (*dbg_sink_t)(void *ctx, const char *group, const uint8_t *rec, uint32_t n);
#if SOTA_DEBUG
bool dbg_listen(dbg_sink_t fn, void *ctx, const char *group);
void dbg_forget(dbg_sink_t fn, void *ctx);
void dbg_set(bool on);
bool dbg_on();
inline const char *dbg_state() { return dbg_on() ? "on" : "off"; }
#else
inline bool dbg_listen(dbg_sink_t, void *, const char *) { return false; }
inline void dbg_forget(dbg_sink_t, void *) {}
inline void dbg_set(bool) {}
inline bool dbg_on() { return false; }
inline const char *dbg_state() { return "none"; }
#endif
