// Network calls available to parts: interface.
#pragma once
#include <stdint.h>
#ifdef __cplusplus
extern "C" {
#endif
int32_t net_tcp_open(const char *host, uint32_t port);
int32_t net_tcp_write(int32_t h, const uint8_t *p, uint32_t n);
int32_t net_tcp_read(int32_t h, uint8_t *p, uint32_t cap);
void net_tcp_close(int32_t h);
void *net_mem(void *p, uint32_t n);
#ifdef __cplusplus
}
#endif
