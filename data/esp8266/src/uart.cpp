// Exchange over the USB serial port.
#include <Arduino.h>
#include "uart.h"
#if SOTA_UART
#include "link.h"
#include "uart_logic.h"
extern "C" {
#include "block.h"
}

namespace {
int me;
uint8_t *buf;
ul_rx rx;
uint32_t nIn, nOut, nBad, nDrop, heardAt;
bool heard, on;
char in[128];
int inN, inAt;

struct Wire { uint8_t *p; uint32_t n, cap; };
void put(void *ctx, uint8_t b) { Wire *w = (Wire *)ctx; if (w->n < w->cap) w->p[w->n] = b; w->n++; }

bool send(void *, const sd_link_out *o) {
  uint32_t total = 0;
  for (uint32_t i = 0; i < o->k; i++) total += o->lens[i];
  Wire w = { nullptr, 0, 2 * (total + 4) + 2 };
  if (!(w.p = (uint8_t *)malloc(w.cap))) return false;
  ul_tx_t t;
  ul_tx_begin(&t, put, &w);
  for (uint32_t i = 0; i < o->k; i++) ul_tx(&t, o->parts[i], o->lens[i]);
  ul_tx_end(&t);
  int room = Serial.availableForWrite();
  bool fits = room >= (int)w.n || room >= SOTA_UART_ROOM;
  if (fits) { Serial.write(w.p, w.n); nOut++; } else nDrop++;
  free(w.p);
  return fits;
}
void refuseBig() {
  static const uint8_t EMPTY[] = { 1, 0, 0, 0 }, F[] = { BL_FAIL, 0, SD_NO_SPACE, 0 };
  uint8_t t[16];
  bl_w w;
  bl_w_init(&w, t, sizeof t);
  sd_env_topic(&w, (const uint8_t *)"~", 1, 'o', 0, 0);
  if (w.overflow) return;
  const uint8_t *pp[3] = { EMPTY, t, F }; uint32_t pl[3] = { sizeof EMPTY, (uint32_t)w.len, sizeof F };
  sd_link_out o = { "", (uint32_t)'o', pp, pl, 3 };
  send(nullptr, &o);
}
}

void uart_setup() {
  if (!(buf = (uint8_t *)malloc(SOTA_UART_MAX + 4))) return;
  ul_rx_init(&rx, buf, SOTA_UART_MAX + 4);
  if (!link_add(&me, "uart", nullptr, send)) return;
  link_trust(&me, "-uart");
  on = true;
  link_up(&me, true);
}

void uart_pump() {
  if (!buf) return;
  for (int round = 0; round < 8; round++) {
    if (inAt >= inN) {
      inAt = 0;
      if ((inN = (int)Serial.read(in, sizeof in)) <= 0) { inN = 0; return; }
    }
    while (inAt < inN) {
      if (!link_room()) return;
      int k = ul_feed(&rx, (uint8_t)in[inAt++]);
      if (k > 0) { nIn++; heard = true; heardAt = millis(); link_in(&me, buf, (uint32_t)k); }
      else if (k == UL_BIG) { nBad++; refuseBig(); }
      else if (k == UL_JUNK) nBad++;
    }
  }
}

int uart_state(char *info, size_t cap) {
  if (!on) { snprintf(info, cap, "115200 off"); return 0; }
  snprintf(info, cap, "115200 in=%u out=%u bad=%u drop=%u", (unsigned)nIn, (unsigned)nOut, (unsigned)nBad, (unsigned)nDrop);
  return heard && millis() - heardAt < 30000u ? 2 : 0;
}
#endif
