// Downloads from https:// addresses.
#include "sdkconfig.h"
#include "tasks.h"
#if !CONFIG_SOTA_TLS
void sota_tls_start(void) {}
#else
#include <atomic>
#include <new>
#include <string.h>
#include <stdlib.h>
#include "Arduino.h"
#include "freertos/FreeRTOS.h"
#include "freertos/task.h"
#include "freertos/semphr.h"
#include "esp_task_wdt.h"
#include "lwip/sockets.h"
#include "esp_tls.h"
#include "esp_crt_bundle.h"
#include "pull.h"
#include "port_logic.h"

enum { T_GO = 0, T_UP = 1, T_DOWN = 2, T_CERT = 3, T_LEFT = 4 };
struct Conn {
  std::atomic<int> st;
  esp_tls_t *t;
  char host[44];
  uint16_t port;
  uint16_t reqn;
  uint8_t req[320];
};
static Conn *cur;

#if CONFIG_ESP_TLS_CLIENT_SESSION_TICKETS
struct Kept { esp_tls_client_session_t *s; char host[44]; uint16_t port; };
static std::atomic<Kept *> kept;
static void keptFree(Kept *k) { if (k) { esp_tls_free_client_session(k->s); free(k); } }
#endif

static SemaphoreHandle_t wdLock;
static int wdQuiet;
static bool wdWas;
static void idleWatch(bool on) {
  if (!wdLock) return;
  TaskHandle_t idle = xTaskGetIdleTaskHandleForCore(xPortGetCoreID());
  xSemaphoreTake(wdLock, portMAX_DELAY);
  if (!on) { if (wdQuiet++ == 0) wdWas = esp_task_wdt_delete(idle) == ESP_OK; }
  else if (--wdQuiet == 0 && wdWas) esp_task_wdt_add(idle);
  xSemaphoreGive(wdLock);
}

static void tlsTask(void *arg) {
  Conn *c = (Conn *)arg;
  int res = T_DOWN;
  esp_tls_cfg_t cfg = {};
  cfg.crt_bundle_attach = esp_crt_bundle_attach;
  cfg.timeout_ms = 7000;
#if CONFIG_ESP_TLS_CLIENT_SESSION_TICKETS
  Kept *k = kept.exchange(nullptr);
  if (k && (k->port != c->port || strcmp(k->host, c->host))) { keptFree(k); k = nullptr; }
  if (k) cfg.client_session = k->s;
#endif
  esp_tls_t *t = esp_tls_init();
  if (t) {
    idleWatch(false);
    int up = esp_tls_conn_new_sync(c->host, (int)strlen(c->host), c->port, &cfg, t);
    idleWatch(true);
    if (up == 1) {
      int fd = -1, on = 1;
      if (esp_tls_get_conn_sockfd(t, &fd) == ESP_OK && fd >= 0) lwip_ioctl(fd, FIONBIO, &on);
      res = T_UP;
#if CONFIG_ESP_TLS_CLIENT_SESSION_TICKETS
      Kept *n = (Kept *)calloc(1, sizeof *n);
      if (n && (n->s = esp_tls_get_client_session(t)) != nullptr) {
        strcpy(n->host, c->host);
        n->port = c->port;
        keptFree(kept.exchange(n));
      } else free(n);
#endif
    } else {
      int code = 0, flags = 0;
      esp_tls_error_handle_t h = nullptr;
      if (esp_tls_get_error_handle(t, &h) == ESP_OK && h) esp_tls_get_and_clear_last_error(h, &code, &flags);
      if (pl_tls_refused(code, flags)) res = T_CERT;
      esp_tls_conn_destroy(t);
      t = nullptr;
    }
  }
#if CONFIG_ESP_TLS_CLIENT_SESSION_TICKETS
  keptFree(k);
#endif
  c->t = t;
  int was = T_GO;
  if (!c->st.compare_exchange_strong(was, res)) {
    if (t) esp_tls_conn_destroy(t);
    free(c);
  }
  vTaskDelete(nullptr);
}

static void tlsClose(void) {
  Conn *c = cur;
  cur = nullptr;
  if (!c) return;
  int was = T_GO;
  if (c->st.compare_exchange_strong(was, T_LEFT)) return;
  if (c->t) esp_tls_conn_destroy(c->t);
  free(c);
}
static int tlsConnect(const char *host, uint16_t port) {
  tlsClose();
  Conn *c = (Conn *)calloc(1, sizeof *c);
  if (!c || strlen(host) >= sizeof c->host) { free(c); return 0; }
  new (&c->st) std::atomic<int>(T_GO);
  strcpy(c->host, host);
  c->port = port;
  if (xTaskCreatePinnedToCore(tlsTask, SOTA_TASK_TLS_NAME, SOTA_TASK_TLS_STACK, c, SOTA_TASK_TLS_PRIO, nullptr, pl_core(SOTA_TASK_TLS_CORE, configNUMBER_OF_CORES)) != pdPASS) { free(c); return 0; }
  cur = c;
  return 1;
}
static int tlsWrite(Conn *c, const uint8_t *p, uint32_t n) {
  for (uint32_t t0 = millis(), sent = 0; sent < n;) {
    ssize_t r = esp_tls_conn_write(c->t, p + sent, n - sent);
    if (r > 0) { sent += (uint32_t)r; continue; }
    if ((r != ESP_TLS_ERR_SSL_WANT_READ && r != ESP_TLS_ERR_SSL_WANT_WRITE) || millis() - t0 >= 3000) return 0;
    delay(1);
  }
  return 1;
}
static int tlsSend(const void *p, uint32_t n) {
  Conn *c = cur;
  if (!c) return 0;
  int st = c->st.load();
  if (st == T_UP && !c->reqn) return tlsWrite(c, (const uint8_t *)p, n);
  if (st != T_GO && st != T_UP) return 1;
  if (n > sizeof c->req - c->reqn) return 0;
  memcpy(c->req + c->reqn, p, n);
  c->reqn = (uint16_t)(c->reqn + n);
  return 1;
}
static int tlsRecv(void *p, uint32_t cap) {
  Conn *c = cur;
  if (!c) return -1;
  int st = c->st.load();
  if (st == T_GO) return 0;
  if (st == T_CERT) return -2;
  if (st != T_UP) return -1;
  if (c->reqn) {
    uint16_t n = c->reqn;
    c->reqn = 0;
    if (!tlsWrite(c, c->req, n)) return -1;
  }
  ssize_t r = esp_tls_conn_read(c->t, p, cap);
  if (r > 0) return (int)r;
  return r == ESP_TLS_ERR_SSL_WANT_READ || r == ESP_TLS_ERR_SSL_WANT_WRITE ? 0 : -1;
}
static uint32_t tlsNow(void) { return millis(); }

static const pl_net TLS_NET = { tlsConnect, tlsSend, tlsRecv, tlsClose, tlsNow };
void sota_tls_start(void) { wdLock = xSemaphoreCreateMutex(); pl_tls(&TLS_NET); }
#endif
