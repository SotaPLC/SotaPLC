// Wi-Fi and TCP with Arduino names.
#pragma once
#include "Arduino.h"

enum { WIFI_OFF = 0, WIFI_STA = 1, WIFI_AP = 2, WIFI_AP_STA = 3 };
enum { WL_IDLE_STATUS = 0, WL_CONNECTED = 3, WL_DISCONNECTED = 6 };
enum { WIFI_SCAN_RUNNING = -1, WIFI_SCAN_FAILED = -2 };
enum { ENC_TYPE_NONE = 7 };
enum { WIFI_NONE_SLEEP = 0 };

class IPAddress {
  uint32_t a;
public:
  IPAddress(uint32_t net = 0) : a(net) {}
  IPAddress(uint8_t b0, uint8_t b1, uint8_t b2, uint8_t b3) : a((uint32_t)b0 | (uint32_t)b1 << 8 | (uint32_t)b2 << 16 | (uint32_t)b3 << 24) {}
  operator uint32_t() const { return a; }
  String toString() const;
};

struct WiFiEventStationModeDisconnected { uint8_t reason; };
struct WiFiEventStationModeGotIP {};
typedef int WiFiEventHandler;

class WiFiClass {
public:
  void persistent(bool) {}
  void setAutoReconnect(bool) {}
  void setSleepMode(int) {}
  WiFiEventHandler onStationModeDisconnected(void (*fn)(const WiFiEventStationModeDisconnected &));
  WiFiEventHandler onStationModeGotIP(void (*fn)(const WiFiEventStationModeGotIP &));
  void mode(int m);
  int getMode();
  void begin();
  void begin(const char *ssid, const char *pass);
  void disconnect();
  int status();
  IPAddress localIP();
  int32_t RSSI();
  String SSID();
  void macAddress(uint8_t *mac);
  String hostname();
  void hostname(const char *name);
  bool softAP(const char *name);
  void softAPdisconnect(bool off);
  int softAPgetStationNum();
  IPAddress softAPIP();
  String softAPSSID();
  int8_t scanNetworks(bool async);
  int8_t scanComplete();
  void scanDelete();
  String SSID(int i);
  int32_t RSSI(int i);
  uint8_t encryptionType(int i);
};
extern WiFiClass WiFi;

struct station_config { uint8_t ssid[32]; uint8_t password[64]; };
bool wifi_station_get_config_default(station_config *c);
bool wifi_station_get_config(station_config *c);
bool wifi_station_set_config(station_config *c);
bool wifi_station_disconnect();
uint32_t os_random();

class WiFiClient {
  struct Sock;
  Sock *s = nullptr;
  uint32_t tmo = 1000;
  void drop();
public:
  WiFiClient() {}
  explicit WiFiClient(int fd);
  WiFiClient(const WiFiClient &o);
  WiFiClient &operator=(const WiFiClient &o);
  ~WiFiClient() { drop(); }
  operator bool() { return connected(); }
  void setTimeout(uint32_t ms) { tmo = ms; }
  void setNoDelay(bool on);
  int connect(const char *host, uint16_t port);
  bool connected();
  uint8_t status();
  int available();
  int availableForWrite();
  int read();
  int read(uint8_t *buf, size_t n);
  int read(char *buf, size_t n) { return read((uint8_t *)buf, n); }
  size_t readBytesUntil(char end, char *buf, size_t n);
  size_t write(const uint8_t *buf, size_t n);
  size_t write(const char *s) { return write((const uint8_t *)s, strlen(s)); }
  size_t printf(const char *fmt, ...) __attribute__((format(printf, 2, 3)));
  void stop(uint32_t wait = 0);
  uint32_t remoteIP();
};

class WiFiServer {
  uint16_t port;
  int fd = -1;
public:
  explicit WiFiServer(uint16_t p) : port(p) {}
  void begin();
  WiFiClient accept();
};
