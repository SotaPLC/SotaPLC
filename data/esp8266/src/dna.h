// Groups and installed parts: interface.
#pragma once
#include <Arduino.h>

void dna_setup();
void dna_loop();
uint32_t dna_boot();

bool dna_auth(const char *token, char *user, size_t ucap, char *role, size_t rcap);
void dna_keep_cookie(const char *user, char *hdr, size_t cap);
void dna_basic(const char *b64, char *user, size_t ucap, char *role, size_t rcap);
uint32_t dna_pins();
bool dna_key(const char *key, char *user, size_t ucap, char *role, size_t rcap);
bool dna_web_node(const char *name);
uint32_t dna_web_gen(const char *path);
uint32_t dna_stamp();
uint32_t dna_changed(uint32_t since, uint8_t *out, uint32_t cap);
bool dna_allowed(const char *role, const char *url, int need);
#if defined(ESP32)
int dna_ava_may(const char *url, const char *role);
extern bool dnaKeep;
#endif
struct sd_api;
void dna_name(char *out, size_t cap);
bool dna_key_of(const char *who, char *key, size_t kcap);
bool dna_key_mac(const uint8_t *const *parts, const size_t *lens, int np, const uint8_t *sig, char *user, size_t ucap, char *role, size_t rcap, char *key, size_t kcap);

extern uint32_t dnaPeer;
int dna_http(const char *method, const char *path, const uint8_t *body, uint32_t len, const char *user, const char *role,
             uint8_t **resp, uint32_t *respLen, const char **ctype, char *hdr, size_t hcap);
