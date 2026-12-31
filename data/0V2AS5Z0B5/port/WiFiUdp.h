// UDP with Arduino names.
#pragma once
#include "WiFi.h"

class WiFiUDP {
  int fd = -1;
  uint8_t in[512], out[512];
  int inLen = 0, inPos = 0, outLen = 0;
  uint32_t fromIp = 0, toIp = 0;
  uint16_t fromPort = 0, toPort = 0;
public:
  uint8_t begin(uint16_t port);
  int beginPacket(IPAddress ip, uint16_t port);
  size_t write(const uint8_t *buf, size_t n);
  size_t printf(const char *fmt, ...) __attribute__((format(printf, 2, 3)));
  int endPacket();
  int parsePacket();
  int read(uint8_t *buf, size_t n);
  int read(char *buf, size_t n) { return read((uint8_t *)buf, n); }
  IPAddress remoteIP() { return IPAddress(fromIp); }
  uint16_t remotePort() { return fromPort; }
};
