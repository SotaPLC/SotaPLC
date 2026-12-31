// Links between devices: interface.
#pragma once
#include <stdint.h>
#include <stddef.h>

extern "C" {
#include "disp.h"
}
typedef bool (*link_send_t)(void *self, const sd_link_out *o);

int link_addr_set(uint32_t j, const char *addr, uint32_t n);
int link_addr_put(uint32_t j, const bl_val *v);
const uint8_t *link_addr_get(uint32_t j, bool reader, uint32_t *n);
void link_libs(bool raise);
bool link_uses(const sd_class *c);
void link_recs(bl_w *w);

bool link_add(void *self, const char *scheme, const char *box, link_send_t send);
void link_trust(void *self, const char *user);
bool link_room();
extern "C" void link_api_state(void *self, int32_t up);
extern "C" void link_api_in(void *self, const uint8_t *frame, uint32_t n);
void link_rename();
void link_drop(void *self);
void link_up(void *self, bool up);
void link_in(void *self, const uint8_t *d, uint32_t n);
void link_pump();
bool link_send(const char *scheme, const char *box, const char *path, const uint8_t *pk, uint32_t n, const char *key);
const int LINK_N = 4;
const sd_class *dna_link_lib(const char *scheme);
const sd_api *dna_api();
