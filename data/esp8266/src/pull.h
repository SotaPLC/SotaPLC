// HTTP download in pieces: interface.
#pragma once
#include <stdint.h>
#ifdef __cplusplus
extern "C" {
#endif

#define PL_CHUNK 1460u
#ifndef PL_SILENCE_MS
#define PL_SILENCE_MS 8000u
#endif
#ifndef PL_TLS
#define PL_TLS 0
#endif

typedef struct {
  int (*connect)(const char *host, uint16_t port);
  int (*send)(const void *p, uint32_t n);
  int (*recv)(void *p, uint32_t cap);
  void (*close)(void);
  uint32_t (*now)(void);
} pl_net;

typedef struct {
  int (*begin)(void *ctx, uint32_t len);
  int (*write)(void *ctx, const uint8_t *p, uint32_t n);
  int (*end)(void *ctx);
  void (*abort)(void *ctx);
} pl_sink;

int pl_start(const pl_net *net, const pl_sink *sink, void *ctx, const char *url, uint32_t max);
#if PL_TLS
void pl_tls(const pl_net *net);
#endif
int pl_step(void);
void pl_stop(void);
int pl_busy(void);
uint32_t pl_got(void);
uint32_t pl_len(void);

#ifdef __cplusplus
}
#endif
