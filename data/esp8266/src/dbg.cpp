// Debugger: live exchange of the groups.
#include <string.h>
#include "dbg.h"
#if SOTA_DEBUG
extern "C" {
#include "disp.h"
}
namespace {
const int DBG_N = 4;
struct { dbg_sink_t fn; void *ctx; char group[SD_NAME]; } sink[DBG_N];
bool on = true, tapped;
void tap(void *, const sd_group *g, const uint8_t *rec, uint32_t n) {
  for (auto &s : sink) if (s.fn && !strcmp(s.group, g->name)) s.fn(s.ctx, g->name, rec, n);
}
void sync() {
  bool need = false;
  for (auto &s : sink) if (s.fn) need = true;
  if (need && !tapped) tapped = sd_tap_add(tap, nullptr) == SD_OK;
  else if (!need && tapped) { sd_tap_del(tap, nullptr); tapped = false; }
}
}
bool dbg_listen(dbg_sink_t fn, void *ctx, const char *group) {
  if (!on || !group || !*group || strlen(group) >= SD_NAME) return false;
  for (auto &s : sink) if (s.fn == fn && s.ctx == ctx && !strcmp(s.group, group)) return true;
  for (auto &s : sink) if (!s.fn) { s.fn = fn; s.ctx = ctx; strcpy(s.group, group); sync(); return tapped; }
  return false;
}
void dbg_forget(dbg_sink_t fn, void *ctx) {
  for (auto &s : sink) if (s.fn == fn && s.ctx == ctx) { s.fn = nullptr; s.ctx = nullptr; s.group[0] = 0; }
  sync();
}
void dbg_set(bool v) {
  on = v;
  if (!on) { for (auto &s : sink) { s.fn = nullptr; s.ctx = nullptr; s.group[0] = 0; } sync(); }
}
bool dbg_on() { return on; }
#endif
