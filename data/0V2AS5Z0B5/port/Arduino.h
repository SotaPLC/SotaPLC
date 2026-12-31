// Arduino names used by the shared code, on top of ESP-IDF.
#pragma once
#include <ctype.h>
#include <stdarg.h>
#include <stddef.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <time.h>
#include "esp_attr.h"
#include "port_logic.h"

#define HIGH 1
#define LOW 0
#define INPUT 0
#define OUTPUT 1
#define INPUT_PULLUP 2
#define A0 0

#define PROGMEM
#define PSTR(s) (s)
#define memcpy_P memcpy
#define snprintf_P snprintf

#ifdef __cplusplus
#include <algorithm>
using std::max;
using std::min;

extern "C" {
#endif
uint32_t millis(void);
uint32_t micros(void);
void delay(uint32_t ms);
void yield(void);
void pinMode(uint8_t pin, uint8_t mode);
void digitalWrite(uint8_t pin, uint8_t level);
int digitalRead(uint8_t pin);
int analogRead(uint8_t pin);
uint32_t analogReadMilliVolts(uint8_t pin);
int32_t spiOut(uint8_t sck, uint8_t mosi, uint32_t hz, const uint8_t *p, uint32_t n);
int owSetup(uint8_t pin);
int owReset(uint8_t pin);
int owBit(uint8_t pin, int bit);
int pulseStart(uint8_t pin);
int pulseTake(uint8_t pin, uint32_t *out);
void pulseStop(uint8_t pin);
void analogWriteRange(uint32_t range);
void analogWrite(uint8_t pin, int duty);
int pwmFreq(uint8_t pin, uint32_t hz);
void configTime(const char *tz, const char *server);

extern const uint8_t *sota_fs_map;
extern uint32_t sota_fs_off, sota_fs_len;
void port_setup(void);
#ifdef __cplusplus
}

class String {
  char b[68];
public:
  String(const char *s = "") { strlcpy(b, s ? s : "", sizeof b); }
  const char *c_str() const { return b; }
  unsigned length() const { return (unsigned)strlen(b); }
};

class HardwareSerial {
public:
  void begin(unsigned long);
  int available();
  int read();
  size_t read(char *buf, size_t n);
  size_t write(const uint8_t *buf, size_t n);
  int availableForWrite();
  void println(const char *s) { ::printf("%s\n", s); }
  void print(const char *s) { fputs(s, stdout); }
  int printf(const char *fmt, ...) __attribute__((format(printf, 2, 3)));
};
extern HardwareSerial Serial;

struct rst_info { uint32_t reason, exccause, epc1, epc2, epc3, excvaddr, depc; };

class EspClass {
public:
  bool flashRead(uint32_t addr, uint32_t *data, size_t size);
  bool flashRead(uint32_t addr, uint8_t *data, size_t size) { return flashRead(addr, (uint32_t *)(void *)data, size); }
  bool flashWrite(uint32_t addr, const uint32_t *data, size_t size);
  bool flashWrite(uint32_t addr, const uint8_t *data, size_t size) { return flashWrite(addr, (const uint32_t *)(const void *)data, size); }
  bool flashEraseSector(uint32_t sector);
  uint32_t getChipId();
  uint32_t getFreeHeap();
  uint32_t getMaxFreeBlockSize();
  uint32_t getSketchSize();
  const rst_info *getResetInfoPtr();
  String getResetReason();
  uint32_t random();
  void restart();
  bool rtcUserMemoryRead(uint32_t block, uint32_t *data, size_t size);
  bool rtcUserMemoryWrite(uint32_t block, uint32_t *data, size_t size);
  void wdtFeed();
};
extern EspClass ESP;
#endif
