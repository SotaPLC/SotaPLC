// State of the board: memory, storage, processor, tasks.
#include "freertos/FreeRTOS.h"
#include "freertos/task.h"
#include "esp_heap_caps.h"
#include "esp_system.h"
#include "esp_timer.h"
#include "Arduino.h"
#include "WiFi.h"
#include "disp.h"
#include "docsel.h"
#include "sota.h"
#include "sysinfo_logic.h"

const char *fw_version();
const char *dna_board_title();

#define PAGE "/system"

typedef struct { uint32_t loads, states; char load[SI_LOAD]; } sys_t;

static uint32_t sysAt, eyeAt, openAt;
static bool eyes, opened;
static uint32_t loads, states;
static char load[SI_LOAD];
static uint8_t busy[SI_CORES];
static uint32_t idleWas[SI_CORES], cpuAt;
static bool cpuOn;
static uint32_t docsFree, docsAll;
static si_task *tasks;
static uint32_t tasksN, tasksAll, tasksAt, tasksTurn;
static uint8_t *rec;

static uint32_t usNow() { return (uint32_t)esp_timer_get_time(); }
static uint32_t coresN() { return configNUMBER_OF_CORES < SI_CORES ? configNUMBER_OF_CORES : SI_CORES; }

static void cpuTake() {
  uint32_t now = usNow(), all = now - cpuAt;
  for (uint32_t c = 0; c < coresN(); c++) {
    uint32_t idle = (uint32_t)ulTaskGetIdleRunTimeCounterForCore((BaseType_t)c);
    busy[c] = cpuOn ? (uint8_t)si_busy(idle - idleWas[c], all) : 0;
    idleWas[c] = idle;
  }
  cpuAt = now; cpuOn = true;
}

static void tasksDrop() { free(tasks); tasks = nullptr; tasksN = tasksAll = 0; }

static bool tasksList(uint32_t now) {
  UBaseType_t cap = uxTaskGetNumberOfTasks() + 2;
  TaskStatus_t *s = (TaskStatus_t *)malloc(cap * sizeof *s);
  si_task *t = s ? (si_task *)calloc(cap, sizeof *t) : nullptr;
  UBaseType_t n = t ? uxTaskGetSystemState(s, cap, nullptr) : 0;
  for (UBaseType_t i = 0; i < n; i++) {
    BaseType_t core = xTaskGetCoreID(s[i].xHandle);
    t[i].h = s[i].xHandle; t[i].num = (uint32_t)s[i].xTaskNumber; t[i].run = (uint32_t)s[i].ulRunTimeCounter;
    t[i].stack = (uint32_t)s[i].usStackHighWaterMark; t[i].core = core == tskNO_AFFINITY ? -1 : (int8_t)core;
    strlcpy(t[i].name, s[i].pcTaskName, sizeof t[i].name);
  }
  free(s);
  if (!n) { free(t); return false; }
  uint32_t k = si_order(t, n), all = now - tasksAt;
  si_loads(t, k, tasks, tasks && all < SI_AGE ? tasksN : 0, all);
  tasksDrop();
  tasks = t; tasksN = k; tasksAll = n; tasksAt = now;
  return true;
}

static void tasksTake() {
  uint32_t now = usNow(), all = now - tasksAt;
  if (tasks && all < 100000) return;
  if (!tasks || tasksAll != uxTaskGetNumberOfTasks()) { tasksList(now); return; }
  if (tasksTurn >= tasksN) tasksTurn = 0;
  for (uint32_t i = 0; i < tasksN; i++) {
    TaskStatus_t s;
    vTaskGetInfo((TaskHandle_t)tasks[i].h, &s, pdFALSE, eReady);
    if ((uint32_t)s.xTaskNumber != tasks[i].num) { tasksList(now); return; }
    tasks[i].next = (uint32_t)s.ulRunTimeCounter;
    if (i == tasksTurn) tasks[i].stack = (uint32_t)uxTaskGetStackHighWaterMark((TaskHandle_t)tasks[i].h);
  }
  for (uint32_t i = 0; i < tasksN; i++) {
    tasks[i].load = (uint16_t)(all < SI_AGE ? si_tenths(tasks[i].next - tasks[i].run, all) : 0);
    tasks[i].run = tasks[i].next;
  }
  tasksAt = now; tasksTurn++;
}

static uint32_t heapAll() { static uint32_t n; if (!n) n = (uint32_t)heap_caps_get_total_size(MALLOC_CAP_DEFAULT); return n; }

static void measure() {
  cpuTake();
  docs_room(&docsAll, &docsFree);
  si_load(load, sizeof load, si_used(ESP.getFreeHeap(), heapAll()), si_used(docsFree, docsAll), si_cpu(busy, coresN()), fw_version());
  loads++;
  if (eyes) { tasksTake(); states++; }
}

static int sysGet(void *self, const sd_api *api, uint32_t slot, bl_val *v) {
  (void)self; (void)api;
  v->type = BL_STR; v->v.s.p = (const uint8_t *)""; v->v.s.n = 0;
  if (slot == 1) { v->v.s.p = (const uint8_t *)load; v->v.s.n = strlen(load); return SD_OK; }
  if (slot) return SD_BAD_SLOT;
  if (!eyes) tasksTake();
  char cpu[SI_CORES * 4 + 1];
  si_cores(cpu, sizeof cpu, busy, coresN());
  si_stat s = { dna_board_title(), fw_version(), cpu, (uint32_t)(esp_timer_get_time() / 1000000), ESP.getFreeHeap(), esp_get_minimum_free_heap_size(), heapAll(),
                docsFree, docsAll, WiFi.status() == WL_CONNECTED ? (int32_t)WiFi.RSSI() : 0 };
  uint32_t cap = SI_STAT_MAX + tasksN * SI_TASK_MAX;
  free(rec);
  rec = (uint8_t *)malloc(cap);
  if (rec) { v->v.s.p = rec; v->v.s.n = si_state(rec, cap, &s, tasks, tasksN); }
  return SD_OK;
}

static void sysLoop(void *self, const sd_api *api) {
  sys_t *n = (sys_t *)self;
  if (api->ms() - eyeAt > 100) {
    eyeAt = api->ms();
    bool on = sota_watched(PAGE);
    if (on && !eyes) { opened = true; openAt = eyeAt; tasksTake(); states++; }
    if (!on && (eyes || (tasks && usNow() - tasksAt > 600000000u))) { tasksDrop(); free(rec); rec = nullptr; opened = false; }
    eyes = on;
  }
  if (!loads || api->ms() - sysAt > 2000) { sysAt = api->ms(); measure(); }
  if (opened && api->ms() - openAt > 500) { opened = false; tasksTake(); states++; }
  if (n->loads != loads) {
    n->loads = loads;
    if (strcmp(n->load, load)) {
      strlcpy(n->load, load, sizeof n->load);
      bl_val d;
      d.type = BL_STR; d.v.s.p = (const uint8_t *)n->load; d.v.s.n = strlen(n->load);
      api->changed(self, 1);
      api->emit_v(self, 0, &d);
    }
  }
  if (n->states != states) { n->states = states; if (eyes) api->changed(self, 0); }
}

extern const sd_class SYSINFO_CLASS;
const sd_class SYSINFO_CLASS = { SD_MAGIC, SD_ABI, CL_SYSINFO, sizeof(sys_t), 2, 0, 0, nullptr, nullptr, sysGet, nullptr, sysLoop, nullptr };
