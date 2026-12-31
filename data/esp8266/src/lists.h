// Service lists: interface.
#ifndef SOTA_LISTS_H
#define SOTA_LISTS_H
#include "rec.h"

#ifdef __cplusplus
extern "C" {
#endif

enum { LV_NUMS,
       LV_SUMS,
       LV_WEBS,
       LV_REPOS,
       LV_PEERS,
       LV_KEYS,
       LV_SEEN,
       LV_NETS,
       LV_LLM,
       LV_APPS };
enum { LS_PLUGS,
       LS_REPOS,
       LS_LLM,
       LS_ABOUT,
       LS_DEV };

void ls_entry(bl_w *w, const char *name, int32_t size, int live);
uint32_t ls_room(const char *t, uint32_t n, char row);
void ls_slot(bl_w *w, int view, const char *t, uint32_t n);
int ls_in(int view, const bl_val *v, char *out, uint32_t cap, uint32_t *len);
uint32_t ls_pack(int kind, const char *t, uint32_t n, uint8_t *out, uint32_t cap);
int ls_unpack(int kind, const uint8_t *p, uint32_t n, char *out, uint32_t cap, uint32_t *len);

#ifdef __cplusplus
}
#endif
#endif
