// Storage of groups: interface.
#pragma once
#include <stdint.h>

enum { ST_DNA = 0, ST_WEB = 1 };
#define ST_BASE 0x8000u
#define ST_COPY 0x2000u
#define ST_MAX (ST_COPY - 16u)

uint8_t *st_get(int obj, const char *name, uint32_t *len);
bool st_put(int obj, const char *name, const uint8_t *data, uint32_t len);
void st_each(int obj, void (*fn)(const char *name, const uint8_t *data, uint32_t len, void *ctx), void *ctx, uint32_t head = 0);
bool st_has(int obj, const char *name);
void st_format();
uint32_t st_used(int obj);
uint32_t st_seq(int obj);
