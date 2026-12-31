// SHA-256 and HMAC: interface.
#ifndef SOTA_SHA256_H
#define SOTA_SHA256_H
#include <stddef.h>
#include <stdint.h>
#ifdef __cplusplus
extern "C" {
#endif
void sha256(const uint8_t *data, size_t len, uint8_t out[32]);
void hmac_sha256(const uint8_t *key, size_t klen, const uint8_t *msg, size_t mlen, uint8_t out[32]);
void hmac_sha256_v(const uint8_t *key, size_t klen, const uint8_t *const *parts, const size_t *lens, int n, uint8_t out[32]);
#ifdef __cplusplus
}
#endif
#endif
