// Start mode: interface.
#pragma once
#include <Arduino.h>

#ifndef SOTA_START
#define SOTA_START 1
#endif
#ifndef SOTA_START_PIN
#define SOTA_START_PIN 0
#endif

#if SOTA_START
void start_setup(int service_pin);
bool start_empty();
int start_info(char *out, size_t cap);
int start_request(const char *body, size_t n);
void start_loop();
void start_restart();
#else
inline void start_setup(int) {}
inline bool start_empty() { return false; }
inline int start_info(char *out, size_t cap) { if (cap) out[0] = 0; return 0; }
inline int start_request(const char *, size_t) { return 404; }
inline void start_loop() {}
inline void start_restart() { ESP.restart(); }
#endif
