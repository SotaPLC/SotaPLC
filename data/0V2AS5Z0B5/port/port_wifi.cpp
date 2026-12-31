// Wi-Fi: access point, join, scan.
#include "freertos/FreeRTOS.h"
#include "esp_event.h"
#include "esp_mac.h"
#include "esp_netif.h"
#include "esp_sntp.h"
#include "esp_random.h"
#include "esp_timer.h"
#include "esp_wifi.h"
#include "nvs.h"
#include "WiFi.h"
#include "port_logic.h"
#include "sota.h"

WiFiClass WiFi;

#ifdef CONFIG_SOTA_WIFI_INHERIT
static const bool INHERIT = true;
#else
static const bool INHERIT = false;
#endif

static pl_nets net;
static esp_netif_t *nifSta, *nifAp;
static volatile bool staUp, wantConn;
static volatile uint32_t staIp;
static bool started;
static int curMode = WIFI_OFF;
static char apName[33];
static void (*onLost)(const WiFiEventStationModeDisconnected &);
static void (*onIp)(const WiFiEventStationModeGotIP &);
static esp_timer_handle_t retry;

static const int SCAN_MAX = 16;
static wifi_ap_record_t *found;
static volatile int8_t scanState = WIFI_SCAN_FAILED;
static volatile uint32_t scanAt;
static char hostName[33];

static uint32_t nowMs() { return (uint32_t)(esp_timer_get_time() / 1000); }
static bool scanning() {
  if (scanState == WIFI_SCAN_RUNNING && pl_scan_stale(scanAt, nowMs())) scanState = WIFI_SCAN_FAILED;
  return scanState == WIFI_SCAN_RUNNING;
}
static void connectNow() { if (wantConn && !staUp && !scanning()) esp_wifi_connect(); }
static void say(const char *what, esp_err_t rc) { if (rc != ESP_OK) printf("SOTA esp32: Wi-Fi: %s: %s (code 0x%x)\n", what, esp_err_to_name(rc), (unsigned)rc); }

static void onEvent(void *, esp_event_base_t base, int32_t id, void *data) {
  if (base == WIFI_EVENT && id == WIFI_EVENT_STA_START) connectNow();
  else if (base == WIFI_EVENT && id == WIFI_EVENT_STA_DISCONNECTED) {
    staUp = false; staIp = 0;
    WiFiEventStationModeDisconnected e = { (uint8_t)((wifi_event_sta_disconnected_t *)data)->reason };
    if (onLost) onLost(e);
    if (wantConn && retry && !esp_timer_is_active(retry)) esp_timer_start_once(retry, 1000000);
  } else if (base == IP_EVENT && id == IP_EVENT_STA_GOT_IP) {
    staIp = ((ip_event_got_ip_t *)data)->ip_info.ip.addr;
    staUp = true;
    esp_sntp_restart();
    WiFiEventStationModeGotIP e;
    if (onIp) onIp(e);
  } else if (base == WIFI_EVENT && id == WIFI_EVENT_SCAN_DONE) {
    uint16_t n = SCAN_MAX;
    if (!found) found = (wifi_ap_record_t *)calloc(SCAN_MAX, sizeof *found);
    if (((wifi_event_sta_scan_done_t *)data)->status == 0 && found && esp_wifi_scan_get_ap_records(&n, found) == ESP_OK) scanState = (int8_t)n;
    else { esp_wifi_clear_ap_list(); scanState = WIFI_SCAN_FAILED; }
    connectNow();
  }
}

extern "C" void port_wifi_setup(void) {
  esp_netif_init();
  esp_event_loop_create_default();
  nifSta = esp_netif_create_default_wifi_sta();
  nifAp = esp_netif_create_default_wifi_ap();
  uint8_t mac[6] = {};
  esp_read_mac(mac, ESP_MAC_WIFI_STA);
  pl_hostname(hostName, mac);
  if (nifSta) esp_netif_set_hostname(nifSta, hostName);
  if (nifAp) esp_netif_set_hostname(nifAp, hostName);
  wifi_init_config_t ic = WIFI_INIT_CONFIG_DEFAULT();
  say("the driver did not start, there will be no network", esp_wifi_init(&ic));
  wifi_config_t old = {};
  bool inherit = INHERIT && esp_wifi_get_config(WIFI_IF_STA, &old) == ESP_OK;
  esp_wifi_set_storage(WIFI_STORAGE_RAM);
  esp_event_handler_instance_register(WIFI_EVENT, ESP_EVENT_ANY_ID, onEvent, nullptr, nullptr);
  esp_event_handler_instance_register(IP_EVENT, IP_EVENT_STA_GOT_IP, onEvent, nullptr, nullptr);
  esp_timer_create_args_t rt = {};
  rt.callback = [](void *) { connectNow(); };
  rt.name = "sota-wifi";
  esp_timer_create(&rt, &retry);
  nvs_handle_t h;
  if (nvs_open("sota", NVS_READONLY, &h) == ESP_OK) {
    size_t n = sizeof net.saved;
    if (nvs_get_blob(h, "wifi", &net.saved, &n) != ESP_OK || n != sizeof net.saved) memset(&net.saved, 0, sizeof net.saved);
    net.saved.ssid[32] = 0; net.saved.pass[64] = 0;
    nvs_close(h);
  }
  if (pl_net_inherit(&net, inherit, old.sta.ssid, old.sta.password)) sota_wifi_set(net.cur.ssid, net.cur.pass);
  memset(&old, 0, sizeof old);
}

bool wifi_station_get_config_default(station_config *c) {
  memset(c, 0, sizeof *c);
  memcpy(c->ssid, net.saved.ssid, 32); memcpy(c->password, net.saved.pass, 64);
  return true;
}
bool wifi_station_get_config(station_config *c) {
  memset(c, 0, sizeof *c);
  memcpy(c->ssid, net.cur.ssid, 32); memcpy(c->password, net.cur.pass, 64);
  return true;
}
bool wifi_station_set_config(station_config *c) {
  char s[33] = {}, p[65] = {};
  memcpy(s, c->ssid, 32); memcpy(p, c->password, 64);
  pl_net_begin(&net, s, p);
  pl_net_save(&net);
  memset(p, 0, sizeof p);
  nvs_handle_t h;
  if (nvs_open("sota", NVS_READWRITE, &h) != ESP_OK) return false;
  bool ok = nvs_set_blob(h, "wifi", &net.saved, sizeof net.saved) == ESP_OK && nvs_commit(h) == ESP_OK;
  nvs_close(h);
  return ok;
}
bool wifi_station_disconnect() { wantConn = false; return esp_wifi_disconnect() == ESP_OK; }
uint32_t os_random() { return esp_random(); }

WiFiEventHandler WiFiClass::onStationModeDisconnected(void (*fn)(const WiFiEventStationModeDisconnected &)) { onLost = fn; return 1; }
WiFiEventHandler WiFiClass::onStationModeGotIP(void (*fn)(const WiFiEventStationModeGotIP &)) { onIp = fn; return 2; }

void WiFiClass::mode(int m) {
  if (m == curMode && started) return;
  if (!(m & WIFI_STA)) { wantConn = false; staUp = false; staIp = 0; }
  esp_wifi_set_mode((wifi_mode_t)m);
  curMode = m;
  if (m != WIFI_OFF && !started) {
    esp_err_t rc = esp_wifi_start();
    say("the radio did not turn on", rc);
    started = rc == ESP_OK;
    esp_wifi_set_ps(WIFI_PS_NONE);
  }
}
int WiFiClass::getMode() { return curMode; }

void WiFiClass::begin(const char *ssid, const char *pass) {
  pl_net_begin(&net, ssid, pass);
  if (!(curMode & WIFI_STA)) mode(curMode | WIFI_STA);
  wifi_config_t c = {};
  memcpy(c.sta.ssid, net.cur.ssid, 32);
  memcpy(c.sta.password, net.cur.pass, 64);
  if (staUp || wantConn) esp_wifi_disconnect();
  staUp = false; staIp = 0;
  esp_wifi_set_config(WIFI_IF_STA, &c);
  memset(&c, 0, sizeof c);
  wantConn = true;
  connectNow();
}
void WiFiClass::begin() { if (pl_net_saved(&net)) begin(net.saved.ssid, net.saved.pass); }
void WiFiClass::disconnect() { wifi_station_disconnect(); }
int WiFiClass::status() { return staUp ? WL_CONNECTED : WL_DISCONNECTED; }
IPAddress WiFiClass::localIP() { return IPAddress((uint32_t)staIp); }
int32_t WiFiClass::RSSI() { wifi_ap_record_t a; return staUp && esp_wifi_sta_get_ap_info(&a) == ESP_OK ? a.rssi : 0; }
String WiFiClass::SSID() { return String(net.cur.ssid); }
void WiFiClass::macAddress(uint8_t *mac) { esp_read_mac(mac, ESP_MAC_WIFI_STA); }
String WiFiClass::hostname() { return String(hostName); }
void WiFiClass::hostname(const char *name) {
  strlcpy(hostName, name ? name : "", sizeof hostName);
  if (nifSta) esp_netif_set_hostname(nifSta, hostName);
  if (nifAp) esp_netif_set_hostname(nifAp, hostName);
}

bool WiFiClass::softAP(const char *name) {
  if (!(curMode & WIFI_AP)) mode(curMode | WIFI_AP);
  wifi_config_t c = {};
  strlcpy(apName, name, sizeof apName);
  c.ap.ssid_len = (uint8_t)strlen(apName);
  memcpy(c.ap.ssid, apName, c.ap.ssid_len);
  c.ap.channel = 1; c.ap.max_connection = 4; c.ap.authmode = WIFI_AUTH_OPEN;
  return esp_wifi_set_config(WIFI_IF_AP, &c) == ESP_OK;
}
void WiFiClass::softAPdisconnect(bool off) { if (off && (curMode & WIFI_AP)) mode(curMode & ~WIFI_AP); }
int WiFiClass::softAPgetStationNum() { wifi_sta_list_t l = {}; return (curMode & WIFI_AP) && esp_wifi_ap_get_sta_list(&l) == ESP_OK ? l.num : 0; }
IPAddress WiFiClass::softAPIP() { esp_netif_ip_info_t i = {}; return IPAddress(nifAp && esp_netif_get_ip_info(nifAp, &i) == ESP_OK ? (uint32_t)i.ip.addr : 0u); }
String WiFiClass::softAPSSID() { return String(apName); }

int8_t WiFiClass::scanNetworks(bool) {
  if (!(curMode & WIFI_STA)) mode(curMode | WIFI_STA);
  scanAt = nowMs();
  scanState = WIFI_SCAN_RUNNING;
  if (esp_wifi_scan_start(nullptr, false) != ESP_OK) scanState = WIFI_SCAN_FAILED;
  return scanState;
}
int8_t WiFiClass::scanComplete() {
  bool was = scanState == WIFI_SCAN_RUNNING;
  if (was && !scanning()) connectNow();
  return scanState;
}
void WiFiClass::scanDelete() { if (scanState >= 0) scanState = WIFI_SCAN_FAILED; free(found); found = nullptr; }
String WiFiClass::SSID(int i) { return String(found && i >= 0 && i < scanState ? (const char *)found[i].ssid : ""); }
int32_t WiFiClass::RSSI(int i) { return found && i >= 0 && i < scanState ? found[i].rssi : 0; }
uint8_t WiFiClass::encryptionType(int i) { return found && i >= 0 && i < scanState && found[i].authmode != WIFI_AUTH_OPEN ? 4 : ENC_TYPE_NONE; }

String IPAddress::toString() const {
  char t[16];
  snprintf(t, sizeof t, "%u.%u.%u.%u", (unsigned)(a & 255), (unsigned)(a >> 8 & 255), (unsigned)(a >> 16 & 255), (unsigned)(a >> 24));
  return String(t);
}
