// Network calls available to parts.
#include <Arduino.h>
#include <new>
#if defined(ESP32)
#include <WiFi.h>
#else
#include <ESP8266WiFi.h>
#endif
#include "net.h"

namespace {
const int NET_N = 4;
WiFiClient *tcp[NET_N];
}

extern "C" int32_t net_tcp_open(const char *host, uint32_t port) {
  if (WiFi.status() != WL_CONNECTED || !host || !*host || !port || port > 65535) return -1;
  for (int h = 0; h < NET_N; h++) {
    if (tcp[h]) continue;
    if (!(tcp[h] = new (std::nothrow) WiFiClient())) return -1;
    tcp[h]->setTimeout(1500);
    if (!tcp[h]->connect(host, (uint16_t)port)) { delete tcp[h]; tcp[h] = nullptr; return -1; }
    tcp[h]->setNoDelay(true);
    return h;
  }
  return -1;
}
extern "C" int32_t net_tcp_write(int32_t h, const uint8_t *p, uint32_t n) {
  if (h < 0 || h >= NET_N || !tcp[h] || !n) return 0;
  return (int32_t)tcp[h]->write(p, n);
}
extern "C" int32_t net_tcp_read(int32_t h, uint8_t *p, uint32_t cap) {
  if (h < 0 || h >= NET_N || !tcp[h]) return -1;
  int k = tcp[h]->available();
  if (k <= 0) return tcp[h]->connected() ? 0 : -1;
  int got = tcp[h]->read(p, (size_t)((uint32_t)k < cap ? (uint32_t)k : cap));
  return got < 0 ? 0 : got;
}
extern "C" void net_tcp_close(int32_t h) {
  if (h < 0 || h >= NET_N || !tcp[h]) return;
  tcp[h]->stop(); delete tcp[h]; tcp[h] = nullptr;
}
extern "C" void *net_mem(void *p, uint32_t n) {
  if (!n) { free(p); return nullptr; }
  return realloc(p, n);
}
