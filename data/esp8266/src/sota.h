// Entry points of the firmware.
#pragma once
#include <Arduino.h>

#define SOTA_DATA_AREA 0x10000u
#define SOTA_PLUG_AREA 0x8000u

void sota_setup(int service_pin = -1);
void sota_ap();
void sota_loop();

void sota_on_tick(void (*fn)());
uint32_t sota_ticks();
void sota_pace(uint32_t *ticks, uint32_t *ms, uint32_t *tick_us, uint32_t *gap_ms);

void sota_wifi_set(const char *ssid, const char *pass);
int sota_wifi_trial();
int sota_wifi_tries();
int sota_wifi_why();

#if defined(ESP32)
bool sota_watched(const char *page);
#endif

size_t sota_apps(char *out, size_t cap);
size_t sota_docs(char *out, size_t cap, uint32_t from = 0, uint32_t max = 0xFFFFFFFF);

#ifndef SOTA_PULL
#define SOTA_PULL 1
#endif
int sota_doc_room();
int fw_begin(uint32_t len, uint32_t fullSize);
bool fw_write(const uint8_t *p, size_t n);
int fw_end();
void fw_abort();
int fw_info(char *out, size_t cap);
void fw_loop();
