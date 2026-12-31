// Tasks on two processor cores, the lock and the tick.
#include "freertos/FreeRTOS.h"
#include "freertos/semphr.h"
#include "freertos/task.h"
#include "driver/gptimer.h"
#include "esp_cpu.h"
#include "esp_rom_sys.h"
#include "esp_task_wdt.h"
#include "Arduino.h"
#include "tasks.h"
#include "port_logic.h"
#include "sota.h"

void sota_tick(uint32_t us);
bool sota_net_step();
void sota_run_step();

static SemaphoreHandle_t lock;
static volatile bool runWaits;
static uint32_t perUs;
static uint32_t tickLast;

static bool IRAM_ATTR onTick(gptimer_handle_t, const gptimer_alarm_event_data_t *, void *) {
  uint32_t now = esp_cpu_get_cycle_count(), us = (now - tickLast) / perUs;
  tickLast = now;
  sota_tick(us);
  return false;
}

static void tickStart() {
  perUs = esp_rom_get_cpu_ticks_per_us();
  tickLast = esp_cpu_get_cycle_count();
  gptimer_handle_t t = nullptr;
  gptimer_config_t cfg = {};
  cfg.clk_src = GPTIMER_CLK_SRC_DEFAULT; cfg.direction = GPTIMER_COUNT_UP; cfg.resolution_hz = 1000000;
  gptimer_event_callbacks_t cb = {};
  cb.on_alarm = onTick;
  gptimer_alarm_config_t al = {};
  al.alarm_count = 1000; al.reload_count = 0; al.flags.auto_reload_on_alarm = true;
  if (gptimer_new_timer(&cfg, &t) != ESP_OK || gptimer_register_event_callbacks(t, &cb, nullptr) != ESP_OK
      || gptimer_set_alarm_action(t, &al) != ESP_OK || gptimer_enable(t) != ESP_OK || gptimer_start(t) != ESP_OK)
    printf("SOTA esp32: the 1 ms tick did not start\n");
}

static void take() {
  while (xSemaphoreTake(lock, pdMS_TO_TICKS(1000)) != pdTRUE) esp_task_wdt_reset();
}

static void netTask(void *) {
  esp_task_wdt_add(nullptr);
  for (;;) {
    take();
    bool busy = sota_net_step();
    xSemaphoreGive(lock);
    esp_task_wdt_reset();
    for (int i = 0; runWaits && i < 1000; i++) taskYIELD();
    if (!busy) vTaskDelay(1);
  }
}

void port_stat();

static void runTask(void *pin) {
  xSemaphoreTake(lock, portMAX_DELAY);
  port_setup();
  sota_setup((int)(intptr_t)pin);
  tickStart();
  xSemaphoreGive(lock);
  esp_task_wdt_add(nullptr);
  xTaskCreatePinnedToCore(netTask, SOTA_TASK_NET_NAME, SOTA_TASK_NET_STACK, nullptr, SOTA_TASK_NET_PRIO, nullptr, pl_core(SOTA_TASK_NET_CORE, configNUMBER_OF_CORES));
  port_stat();
  for (;;) {
    runWaits = true;
    take();
    runWaits = false;
    sota_run_step();
    xSemaphoreGive(lock);
    esp_task_wdt_reset();
    vTaskDelay(1);
  }
}

uint32_t port_stack_min() {
  uint32_t least = 0xFFFFFFFFu;
  for (const char *name : { SOTA_TASK_NET_NAME, SOTA_TASK_RUN_NAME }) {
    TaskHandle_t t = xTaskGetHandle(name);
    if (t) { uint32_t w = (uint32_t)uxTaskGetStackHighWaterMark(t); if (w < least) least = w; }
  }
  return least == 0xFFFFFFFFu ? 0 : least;
}

void port_stat() {
  for (const char *name : { SOTA_TASK_NET_NAME, SOTA_TASK_RUN_NAME }) {
    TaskHandle_t t = xTaskGetHandle(name);
    if (t) printf("TASK %s core=%d prio=%u stackfree=%u\n", name, (int)xTaskGetCoreID(t), (unsigned)uxTaskPriorityGet(t), (unsigned)uxTaskGetStackHighWaterMark(t));
  }
}

extern "C" void sota_main(int service_pin) {
  lock = xSemaphoreCreateMutex();
  sota_tls_start();
  Serial.begin(115200);
  xTaskCreatePinnedToCore(runTask, SOTA_TASK_RUN_NAME, SOTA_TASK_RUN_STACK, (void *)(intptr_t)service_pin, SOTA_TASK_RUN_PRIO, nullptr, pl_core(SOTA_TASK_RUN_CORE, configNUMBER_OF_CORES));
  vTaskDelete(nullptr);
}
