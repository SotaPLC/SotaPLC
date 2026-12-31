// The firmware status line and the board mark.
#include "esp_ota_ops.h"
#include "Arduino.h"
#include "sota.h"
#include "start.h"
#include "port_logic.h"
#include "docsel.h"

#ifndef SOTA_VERSION
#define SOTA_VERSION "dev"
#endif
static const char verMark[] = "SOTAVER=" SOTA_VERSION;
#define VERSION (verMark + 8)

extern "C" const char sota_board[] __attribute__((weak));

#ifndef SOTA_BOARD_ID
#define SOTA_BOARD_ID "esp32"
#endif
static const char brdMark[] = PL_FW_MARK SOTA_BOARD_ID "\n";
static const char *volatile brdRef = brdMark;
static pl_fw fw;
static bool fwReady;
static esp_ota_handle_t ota;
static const esp_partition_t *dst;
static uint32_t restartAt;
static int confirmed;

static pl_fw *state() {
  if (!fwReady) {
    char me[sizeof fw.board];
    const char *id = brdRef + sizeof PL_FW_MARK - 1;
    size_t n = strcspn(id, "\n");
    if (n >= sizeof me) n = sizeof me - 1;
    memcpy(me, id, n);
    me[n] = 0;
    pl_fw_init(&fw, me);
    fwReady = true;
  }
  return &fw;
}

const char *fw_version() { return VERSION; }
const char *fw_board() { return state()->board; }
uint32_t fw_slot_size() { const esp_partition_t *p = esp_ota_get_next_update_partition(nullptr); return p ? p->size : 0u; }
bool fw_settled() { return confirmed != 0; }

int fw_info(char *out, size_t cap) {
  const rst_info *ri = ESP.getResetInfoPtr();
  const esp_partition_t *slot = esp_ota_get_running_partition();
#if SOTA_START
  char st[48] = " ";
  start_info(st + 1, sizeof st - 1);
#else
  const char *st = "";
#endif
  return snprintf(out, cap, "version=%s sketch=%u area=%u sign=off key=0 err=%u board=%s reset=%u exc=0 up=%u epc=%08x addr=%08x heap=%u blk=%u slot=%s files=%s%s\n", VERSION,
                  (unsigned)ESP.getSketchSize(), slot ? (unsigned)slot->size : 0u, (unsigned)state()->err, sota_board ? sota_board : "esp32", (unsigned)ri->reason,
                  (unsigned)(millis() / 1000), 0u, 0u, (unsigned)ESP.getFreeHeap(), (unsigned)ESP.getMaxFreeBlockSize(), slot ? slot->label : "-", docs_files() ? "lfs" : "journal", st);
}

int fw_begin(uint32_t len, uint32_t) {
  pl_fw *f = state();
  dst = esp_ota_get_next_update_partition(nullptr);
  int code = pl_fw_begin(f, len, dst ? dst->size : 0u);
  if (code) return code;
  if (esp_ota_begin(dst, len, &ota) != ESP_OK) { pl_fw_abort(f); f->err = 1; return 507; }
  return 0;
}

bool fw_write(const uint8_t *p, size_t n) {
  pl_fw *f = state();
  if (!pl_fw_feed(f, p, n)) return false;
  if (esp_ota_write(ota, p, n) != ESP_OK) { f->err = 1; return false; }
  return true;
}

void fw_abort() {
  pl_fw *f = state();
  if (!f->active) return;
  esp_ota_abort(ota);
  pl_fw_abort(f);
}

int fw_end() {
  pl_fw *f = state();
  if (!f->active) return 409;
  int code = pl_fw_end(f);
  if (code != 200) { esp_ota_abort(ota); return code; }
  if (esp_ota_end(ota) != ESP_OK) { f->err = 5; return 400; }
  if (esp_ota_set_boot_partition(dst) != ESP_OK) { f->err = 6; return 400; }
  restartAt = millis() + 800;
  return 200;
}

void fw_loop() {
  if (restartAt && (int32_t)(millis() - restartAt) > 0) start_restart();
  if (confirmed) return;
  static int8_t pending = -1;
  if (pending < 0) {
    esp_ota_img_states_t st;
    const esp_partition_t *run = esp_ota_get_running_partition();
    pending = run && esp_ota_get_state_partition(run, &st) == ESP_OK && st == ESP_OTA_IMG_PENDING_VERIFY;
  }
  if (!pending) { confirmed = 1; return; }
  if (pl_fw_confirm(1, !start_empty(), millis(), &confirmed)) esp_ota_mark_app_valid_cancel_rollback();
}
