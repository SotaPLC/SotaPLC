// Storage of web documents: names.
#pragma once
#include <stdint.h>
#ifdef __cplusplus
extern "C" {
#endif
int docs_files(void);
void docs_room(uint32_t *size, uint32_t *room);
void docs_clock(uint32_t (*now)(void));
#ifdef __cplusplus
}
#endif
