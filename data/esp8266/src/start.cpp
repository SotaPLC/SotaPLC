// Start mode: normal or empty.
#include "start.h"
#if SOTA_START
#if !defined(ESP32)
extern "C" {
#include <user_interface.h>
}
#endif
#include "start_logic.h"

#define START_RTC 100
static_assert(START_RTC >= 32 && START_RTC * 4 + sizeof(start_rec) <= 512, "позначка запуску: поза командою завантажувача і в межах пам'яті RTC");

static start_rec rec;
static bool stable;
static uint32_t restartAt;

static void save() { ESP.rtcUserMemoryWrite(START_RTC, (uint32_t *)&rec, sizeof rec); }

void start_setup(int pin) {
  if (!ESP.rtcUserMemoryRead(START_RTC, (uint32_t *)&rec, sizeof rec)) memset(&rec, 0, sizeof rec);
  bool low = false;
#if SOTA_START_PIN
  if (pin >= 0) {
    pinMode(pin, INPUT_PULLUP);
    delay(2);
    if (digitalRead(pin) == LOW) {
      low = true;
      for (uint32_t t0 = millis(); millis() - t0 < START_PIN_MS; delay(10))
        if (digitalRead(pin) != LOW) { low = false; break; }
    }
  }
#else
  (void)pin;
#endif
  const rst_info *ri = ESP.getResetInfoPtr();
  start_boot(&rec, ri ? (unsigned)ri->reason : 0u, low);
  save();
}

bool start_empty() { return rec.mode == START_EMPTY; }

int start_info(char *out, size_t cap) {
  int n = snprintf(out, cap, "start=%s why=%s fails=%u", start_mode_name(rec.mode), start_why_name(rec.why), (unsigned)rec.fails);
  return n < 0 ? 0 : (size_t)n < cap ? n : (int)cap - 1;
}

int start_request(const char *body, size_t n) {
  while (n && (body[n - 1] == '\n' || body[n - 1] == '\r' || body[n - 1] == ' ')) n--;
  bool empty = n == 5 && !memcmp(body, "empty", 5);
  if (!empty && !(n == 6 && !memcmp(body, "normal", 6))) return 400;
  start_want(&rec, empty);
  save();
  restartAt = millis() + 800;
  if (!restartAt) restartAt = 1;
  return 200;
}

void start_restart() {
  start_own(&rec);
  save();
  ESP.restart();
}

void start_loop() {
  if (!stable && millis() > START_STABLE_MS) {
    stable = true;
    start_stable(&rec);
    save();
  }
  if (restartAt && (int32_t)(millis() - restartAt) > 0) start_restart();
}
#endif
