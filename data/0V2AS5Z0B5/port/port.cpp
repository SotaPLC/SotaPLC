// Time, pins, console and flash on top of ESP-IDF.
#include "freertos/FreeRTOS.h"
#include "freertos/task.h"
#include "driver/gpio.h"
#include "driver/ledc.h"
#include "driver/spi_master.h"
#include "driver/uart.h"
#include "driver/uart_vfs.h"
#include "esp_adc/adc_cali_scheme.h"
#include "esp_adc/adc_oneshot.h"
#include "esp_flash.h"
#include "esp_heap_caps.h"
#include "esp_image_format.h"
#include "esp_mac.h"
#include "esp_rom_sys.h"
#include "esp_ota_ops.h"
#include "esp_partition.h"
#include "esp_random.h"
#include "esp_sntp.h"
#include "esp_system.h"
#include "esp_task_wdt.h"
#include "esp_timer.h"
#include "nvs_flash.h"
#include "spi_flash_mmap.h"
#include "Arduino.h"
#include "pulse.h"
#include "port_logic.h"

extern "C" void port_wifi_setup(void);

HardwareSerial Serial;
EspClass ESP;

static void fed() { if (esp_task_wdt_status(NULL) == ESP_OK) esp_task_wdt_reset(); }

uint32_t millis(void) { return (uint32_t)(esp_timer_get_time() / 1000); }
uint32_t micros(void) { return (uint32_t)esp_timer_get_time(); }
void delay(uint32_t ms) { fed(); if (ms) vTaskDelay(pdMS_TO_TICKS(ms) ? pdMS_TO_TICKS(ms) : 1); }
void yield(void) { fed(); taskYIELD(); }

static int8_t pwmPin[LEDC_CHANNEL_MAX];
static uint8_t pwmTm[LEDC_CHANNEL_MAX];
static uint32_t pwmHz[LEDC_TIMER_MAX];
static uint8_t pwmUse[LEDC_TIMER_MAX];
static uint16_t pwmWant[34];

static void pwmFree(uint8_t pin) {
  if (pin < 34) pwmWant[pin] = 0;
  for (int ch = 0; ch < LEDC_CHANNEL_MAX; ch++)
    if (pwmPin[ch] == (int8_t)(pin + 1)) {
      ledc_stop(LEDC_LOW_SPEED_MODE, (ledc_channel_t)ch, 0); pwmPin[ch] = 0;
      if (pwmUse[pwmTm[ch]]) pwmUse[pwmTm[ch]]--;
    }
}
static bool pwmTimer(int t, uint32_t hz) {
  ledc_timer_config_t c = {};
  c.speed_mode = LEDC_LOW_SPEED_MODE; c.duty_resolution = LEDC_TIMER_10_BIT; c.timer_num = (ledc_timer_t)t; c.freq_hz = hz; c.clk_cfg = LEDC_AUTO_CLK;
  if (ledc_timer_config(&c) != ESP_OK) return false;
  pwmHz[t] = hz;
  return true;
}

static uint64_t owUp;

void pinMode(uint8_t pin, uint8_t mode) {
  if (pin < 64) owUp &= ~(1ULL << pin);
  int m = pl_pin_mode(pin, mode);
  if (pin > 39 || m < 0) return;
  pwmFree(pin);
  gpio_config_t c = {};
  c.pin_bit_mask = 1ULL << pin;
  c.mode = m == 1 ? GPIO_MODE_OUTPUT : GPIO_MODE_INPUT;
  c.pull_up_en = m == 2 ? GPIO_PULLUP_ENABLE : GPIO_PULLUP_DISABLE;
  gpio_config(&c);
}
void digitalWrite(uint8_t pin, uint8_t level) { if (pin <= 33) gpio_set_level((gpio_num_t)pin, level ? 1 : 0); }
int digitalRead(uint8_t pin) { return pin <= 39 ? gpio_get_level((gpio_num_t)pin) : 0; }
int analogRead(uint8_t) { return 0; }

static adc_oneshot_unit_handle_t adcUnit[2];
static adc_cali_handle_t adcCali[2][10];
static uint16_t adcSet[2];
uint32_t analogReadMilliVolts(uint8_t pin) {
  adc_unit_t u;
  adc_channel_t ch;
  if (adc_oneshot_io_to_channel(pin, &u, &ch) != ESP_OK || (int)u > 1 || (int)ch > 9) return 0;
  if (!adcUnit[u]) {
    adc_oneshot_unit_init_cfg_t ic = {};
    ic.unit_id = u;
    if (adc_oneshot_new_unit(&ic, &adcUnit[u]) != ESP_OK) { adcUnit[u] = nullptr; return 0; }
  }
  if (!(adcSet[u] & (1u << ch))) {
    adc_oneshot_chan_cfg_t cc = {};
    cc.atten = ADC_ATTEN_DB_12; cc.bitwidth = ADC_BITWIDTH_DEFAULT;
    if (adc_oneshot_config_channel(adcUnit[u], ch, &cc) != ESP_OK) return 0;
#if ADC_CALI_SCHEME_CURVE_FITTING_SUPPORTED
    adc_cali_curve_fitting_config_t k = {};
    k.unit_id = u; k.chan = ch; k.atten = ADC_ATTEN_DB_12; k.bitwidth = ADC_BITWIDTH_DEFAULT;
    if (adc_cali_create_scheme_curve_fitting(&k, &adcCali[u][ch]) != ESP_OK) adcCali[u][ch] = nullptr;
#elif ADC_CALI_SCHEME_LINE_FITTING_SUPPORTED
    adc_cali_line_fitting_config_t k = {};
    k.unit_id = u; k.atten = ADC_ATTEN_DB_12; k.bitwidth = ADC_BITWIDTH_DEFAULT;
    if (adc_cali_create_scheme_line_fitting(&k, &adcCali[u][ch]) != ESP_OK) adcCali[u][ch] = nullptr;
#endif
    adcSet[u] |= (uint16_t)(1u << ch);
  }
  int raw = 0, mv = 0;
  if (adc_oneshot_read(adcUnit[u], ch, &raw) != ESP_OK) return 0;
  if (adcCali[u][ch] && adc_cali_raw_to_voltage(adcCali[u][ch], raw, &mv) == ESP_OK) return mv > 0 ? (uint32_t)mv : 1u;
  return (uint32_t)raw * 3100u / 4095u + (raw ? 0u : 1u);
}
void analogWriteRange(uint32_t) {}

void analogWrite(uint8_t pin, int duty) {
  if (pin > 33) return;
  int ch = -1;
  for (int i = 0; i < LEDC_CHANNEL_MAX; i++) if (pwmPin[i] == (int8_t)(pin + 1)) ch = i;
  if (ch < 0) {
    for (int i = 0; i < LEDC_CHANNEL_MAX && ch < 0; i++) if (!pwmPin[i]) ch = i;
    if (ch < 0) { pinMode(pin, OUTPUT); digitalWrite(pin, duty >= 512); return; }
    uint32_t want = pwmWant[pin] ? pwmWant[pin] : 1000u;
    int t = pl_pwm_timer(pwmHz, pwmUse, LEDC_TIMER_MAX, -1, want);
    if (t < 0) return;
    if (!pwmUse[t] && !pwmTimer(t, want)) return;
    ledc_channel_config_t c = {};
    c.gpio_num = pin; c.speed_mode = LEDC_LOW_SPEED_MODE; c.channel = (ledc_channel_t)ch; c.timer_sel = (ledc_timer_t)t;
    if (ledc_channel_config(&c) != ESP_OK) return;
    pwmPin[ch] = (int8_t)(pin + 1); pwmTm[ch] = (uint8_t)t; pwmUse[t]++;
  }
  ledc_set_duty(LEDC_LOW_SPEED_MODE, (ledc_channel_t)ch, pl_duty(duty));
  ledc_update_duty(LEDC_LOW_SPEED_MODE, (ledc_channel_t)ch);
}

int pwmFreq(uint8_t pin, uint32_t hz) {
  if (pin > 33 || hz < 1 || hz > 40000) return -1;
  int ch = -1;
  for (int i = 0; i < LEDC_CHANNEL_MAX; i++) if (pwmPin[i] == (int8_t)(pin + 1)) ch = i;
  int cur = ch < 0 ? -1 : pwmTm[ch];
  int t = pl_pwm_timer(pwmHz, pwmUse, LEDC_TIMER_MAX, cur, hz);
  if (t < 0) return -1;
  if (ch < 0) { pwmWant[pin] = (uint16_t)hz; return 0; }
  if (t == cur) return pwmHz[t] == hz || pwmTimer(t, hz) ? 0 : -1;
  if (!pwmUse[t] && !pwmTimer(t, hz)) return -1;
  if (ledc_bind_channel_timer(LEDC_LOW_SPEED_MODE, (ledc_channel_t)ch, (ledc_timer_t)t) != ESP_OK) return -1;
  pwmUse[cur]--; pwmUse[t]++; pwmTm[ch] = (uint8_t)t;
  return 0;
}

void configTime(const char *tz, const char *server) {
  setenv("TZ", tz, 1);
  tzset();
  esp_sntp_stop();
  esp_sntp_setoperatingmode(ESP_SNTP_OPMODE_POLL);
  esp_sntp_setservername(0, server);
  esp_sntp_init();
}

void HardwareSerial::begin(unsigned long) {
  if (uart_is_driver_installed(UART_NUM_0)) return;
  if (uart_driver_install(UART_NUM_0, 8192, 8192, 0, nullptr, 0) == ESP_OK) uart_vfs_dev_use_driver(UART_NUM_0);
}
int HardwareSerial::available() {
  size_t n = 0;
  return uart_get_buffered_data_len(UART_NUM_0, &n) == ESP_OK ? (int)n : 0;
}
int HardwareSerial::read() {
  uint8_t c;
  return uart_read_bytes(UART_NUM_0, &c, 1, 0) == 1 ? c : -1;
}
size_t HardwareSerial::read(char *buf, size_t n) {
  int got = uart_read_bytes(UART_NUM_0, buf, (uint32_t)n, 0);
  return got > 0 ? (size_t)got : 0;
}
size_t HardwareSerial::write(const uint8_t *buf, size_t n) {
  fflush(stdout);
  int sent = uart_write_bytes(UART_NUM_0, buf, n);
  return sent > 0 ? (size_t)sent : 0;
}
int HardwareSerial::availableForWrite() {
  size_t n = 0;
  return uart_get_tx_buffer_free_size(UART_NUM_0, &n) == ESP_OK ? (int)n : 0;
}
int HardwareSerial::printf(const char *fmt, ...) {
  va_list a;
  va_start(a, fmt);
  int n = vprintf(fmt, a);
  va_end(a);
  fflush(stdout);
  return n;
}

const uint8_t *sota_fs_map;
uint32_t sota_fs_off, sota_fs_len;
static pl_area area;

bool EspClass::flashRead(uint32_t addr, uint32_t *data, size_t size) {
  if (!pl_area_ok(&area, addr, (uint32_t)size)) return false;
  if (sota_fs_map && addr >= sota_fs_off && addr - sota_fs_off + size <= sota_fs_len) { memcpy(data, sota_fs_map + (addr - sota_fs_off), size); return true; }
  return esp_flash_read(NULL, data, addr, size) == ESP_OK;
}
bool EspClass::flashWrite(uint32_t addr, const uint32_t *data, size_t size) {
  return pl_area_ok(&area, addr, (uint32_t)size) && esp_flash_write(NULL, data, addr, size) == ESP_OK;
}
bool EspClass::flashEraseSector(uint32_t sector) {
  fed();
  return sector < 0x100000u && pl_area_ok(&area, sector * 4096u, 4096u) && esp_flash_erase_region(NULL, sector * 4096u, 4096u) == ESP_OK;
}

static void areaSetup() {
  const esp_partition_t *d = esp_partition_find_first((esp_partition_type_t)0x40, (esp_partition_subtype_t)0x00, "docs");
  const esp_partition_t *p = esp_partition_find_first((esp_partition_type_t)0x40, (esp_partition_subtype_t)0x01, "plug");
  const esp_partition_t *s = esp_partition_find_first((esp_partition_type_t)0x40, (esp_partition_subtype_t)0x02, "store");
  pl_part pd = { d ? d->address : 0, d ? d->size : 0 }, pp = { p ? p->address : 0, p ? p->size : 0 }, ps = { s ? s->address : 0, s ? s->size : 0 };
  const char *host = CONFIG_SOTA_AREA_PARTITION;
  if (!d && !p && !s && host[0]) {
    const esp_partition_t *hp = esp_partition_find_first(ESP_PARTITION_TYPE_ANY, ESP_PARTITION_SUBTYPE_ANY, host);
    if (!hp || !pl_area_carve(hp->address, hp->size, &pd, &pp, &ps))
      printf("\nSOTA esp32: board partition \"%s\" %s\n", host, hp ? "does not fit (it must start on a 64 KB border, be a multiple of 4 KB and at least 128 KB)" : "not found");
  }
  const void *map = nullptr;
  spi_flash_mmap_handle_t h;
  if (pl_area_make(&area, pd.off, pd.size, pp.off, pp.size, ps.off, ps.size)
      && spi_flash_mmap(area.base, area.end - area.base, SPI_FLASH_MMAP_DATA, &map, &h) == ESP_OK) {
    sota_fs_map = (const uint8_t *)map; sota_fs_off = area.base; sota_fs_len = area.end - area.base;
    return;
  }
  area.base = area.end = 0;
  const uint32_t n = 0x11000;
  uint8_t *ram = (uint8_t *)malloc(n);
  if (ram) memset(ram, 0xFF, n);
  sota_fs_map = ram; sota_fs_off = 0; sota_fs_len = ram ? n : 0;
  printf("\nSOTA esp32: no storage area (docs=%d plug=%d store=%d): empty start, nothing is written to flash\n", !!d, !!p, !!s);
  if (!ram) { printf("SOTA esp32: no memory for an empty area either: restart in 5 s\n"); vTaskDelay(pdMS_TO_TICKS(5000)); esp_restart(); }
}

static rst_info rst;
RTC_NOINIT_ATTR static uint32_t rtcMem[128];

uint32_t EspClass::getChipId() {
  uint8_t m[6] = {};
  esp_efuse_mac_get_default(m);
  return (uint32_t)m[3] << 16 | (uint32_t)m[4] << 8 | m[5];
}
uint32_t EspClass::getFreeHeap() { return esp_get_free_heap_size(); }
uint32_t EspClass::getMaxFreeBlockSize() { return (uint32_t)heap_caps_get_largest_free_block(MALLOC_CAP_DEFAULT); }
uint32_t EspClass::getSketchSize() {
  static uint32_t n;
  if (!n) {
    const esp_partition_t *p = esp_ota_get_running_partition();
    esp_image_metadata_t m;
    if (p) {
      esp_partition_pos_t pos = { p->address, p->size };
      if (esp_image_get_metadata(&pos, &m) == ESP_OK) n = m.image_len;
    }
  }
  return n;
}
const rst_info *EspClass::getResetInfoPtr() { return &rst; }
String EspClass::getResetReason() {
  static const char *const name[] = { "power", "hw-wdt", "exception", "task-wdt", "restart", "sleep", "external" };
  return String(name[rst.reason <= 6 ? rst.reason : 0]);
}
uint32_t EspClass::random() { return esp_random(); }
void EspClass::restart() { fflush(stdout); esp_restart(); }
bool EspClass::rtcUserMemoryRead(uint32_t block, uint32_t *data, size_t size) {
  if (block > 127 || size > (128 - block) * 4) return false;
  memcpy(data, rtcMem + block, size);
  return true;
}
bool EspClass::rtcUserMemoryWrite(uint32_t block, uint32_t *data, size_t size) {
  if (block > 127 || size > (128 - block) * 4) return false;
  memcpy(rtcMem + block, data, size);
  return true;
}
void EspClass::wdtFeed() { fed(); }

void port_setup(void) {
  rst.reason = pl_reset((int)esp_reset_reason());
  esp_err_t e = nvs_flash_init();
  if (pl_nvs_wipe(e == ESP_ERR_NVS_NO_FREE_PAGES || e == ESP_ERR_NVS_NEW_VERSION_FOUND, CONFIG_SOTA_AREA_PARTITION[0] != 0)) { nvs_flash_erase(); e = nvs_flash_init(); }
  if (e != ESP_OK) printf("\nSOTA esp32: the nvs settings storage does not open (%s): the network will not be saved%s\n", esp_err_to_name(e),
                          CONFIG_SOTA_AREA_PARTITION[0] ? "; it is shared with the factory firmware, so it is not erased" : "");
  areaSetup();
  port_wifi_setup();
}

static portMUX_TYPE owMux = portMUX_INITIALIZER_UNLOCKED;
int owSetup(uint8_t p) {
  if (p > 33) return -1;
  if (owUp >> p & 1) return 0;
  pwmFree(p);
  gpio_config_t c = {};
  c.pin_bit_mask = 1ULL << p; c.mode = GPIO_MODE_INPUT_OUTPUT_OD; c.pull_up_en = GPIO_PULLUP_ENABLE;
  gpio_config(&c);
  gpio_set_level((gpio_num_t)p, 1);
  owUp |= 1ULL << p;
  return 0;
}
int owReset(uint8_t p) {
  gpio_num_t g = (gpio_num_t)p;
  if (!gpio_get_level(g)) { esp_rom_delay_us(250); if (!gpio_get_level(g)) return -1; }
  gpio_set_level(g, 0); esp_rom_delay_us(480);
  portENTER_CRITICAL(&owMux);
  gpio_set_level(g, 1); esp_rom_delay_us(70);
  int r = !gpio_get_level(g);
  portEXIT_CRITICAL(&owMux);
  esp_rom_delay_us(410);
  return r;
}
int owBit(uint8_t p, int b) {
  gpio_num_t g = (gpio_num_t)p;
  int r = 1;
  portENTER_CRITICAL(&owMux);
  gpio_set_level(g, 0); esp_rom_delay_us(b ? 3 : 60);
  gpio_set_level(g, 1);
  if (b) { esp_rom_delay_us(8); r = gpio_get_level(g); }
  portEXIT_CRITICAL(&owMux);
  esp_rom_delay_us(b ? 55 : 5);
  return r;
}

#define PULSE_MAX 4
static sd_pulse_in pulseSlot[PULSE_MAX];
static portMUX_TYPE pulseMux = portMUX_INITIALIZER_UNLOCKED;
static bool pulseSvc;
static void IRAM_ATTR pulseIsr(void *arg) {
  sd_pulse_in *s = (sd_pulse_in *)arg;
  uint32_t t = (uint32_t)esp_timer_get_time(), l = (uint32_t)gpio_get_level((gpio_num_t)s->pin);
  portENTER_CRITICAL_ISR(&pulseMux);
  sd_pulse_edge(&s->p, l, t);
  portEXIT_CRITICAL_ISR(&pulseMux);
}
int pulseStart(uint8_t pin) {
  if (pin > 39) return -2;
  sd_pulse_in *s;
  int r = (int)sd_pulse_grab(pulseSlot, PULSE_MAX, pin, &s);
  if (r) return r;
  if (!pulseSvc) { esp_err_t e = gpio_install_isr_service(0); if (e != ESP_OK && e != ESP_ERR_INVALID_STATE) return -2; pulseSvc = true; }
  pinMode(pin, INPUT);
  portENTER_CRITICAL(&pulseMux);
  s->pin = pin;
  sd_pulse_start(&s->p, (uint32_t)gpio_get_level((gpio_num_t)pin));
  s->on = 1;
  portEXIT_CRITICAL(&pulseMux);
  gpio_set_intr_type((gpio_num_t)pin, GPIO_INTR_ANYEDGE);
  if (gpio_isr_handler_add((gpio_num_t)pin, pulseIsr, s) != ESP_OK) { s->on = 0; return -2; }
  return 0;
}
int pulseTake(uint8_t pin, uint32_t *out) {
  sd_pulse_in *s = sd_pulse_of(pulseSlot, PULSE_MAX, pin);
  if (!s) return -2;
  portENTER_CRITICAL(&pulseMux);
  int lvl = (int)sd_pulse_take(&s->p, out);
  portEXIT_CRITICAL(&pulseMux);
  return out[0] ? lvl : gpio_get_level((gpio_num_t)pin);
}
void pulseStop(uint8_t pin) {
  sd_pulse_in *s = sd_pulse_of(pulseSlot, PULSE_MAX, pin);
  if (!s) return;
  gpio_isr_handler_remove((gpio_num_t)pin);
  gpio_set_intr_type((gpio_num_t)pin, GPIO_INTR_DISABLE);
  s->on = 0;
}

static spi_device_handle_t spiDev = nullptr;
static int spiSck = -1, spiMosi = -1;
static uint32_t spiHz = 0;
static uint8_t *spiBuf = nullptr;
#define SPI_CHUNK 4092
int32_t spiOut(uint8_t sck, uint8_t mosi, uint32_t hz, const uint8_t *p, uint32_t n) {
  if (!spiBuf && !(spiBuf = (uint8_t *)heap_caps_malloc(SPI_CHUNK, MALLOC_CAP_DMA))) return -1;
  if (sck != spiSck || mosi != spiMosi || hz != spiHz) {
    if (spiDev) { spi_bus_remove_device(spiDev); spiDev = nullptr; }
    if (spiSck >= 0) spi_bus_free(SPI2_HOST);
    spiSck = spiMosi = -1;
    spi_bus_config_t bc = {};
    bc.mosi_io_num = mosi; bc.miso_io_num = -1; bc.sclk_io_num = sck; bc.quadwp_io_num = -1; bc.quadhd_io_num = -1;
    bc.max_transfer_sz = SPI_CHUNK;
    if (spi_bus_initialize(SPI2_HOST, &bc, SPI_DMA_CH_AUTO) != ESP_OK) return -1;
    spi_device_interface_config_t dc = {};
    dc.clock_speed_hz = (int)hz; dc.mode = 0; dc.spics_io_num = -1; dc.queue_size = 1;
    if (spi_bus_add_device(SPI2_HOST, &dc, &spiDev) != ESP_OK) { spi_bus_free(SPI2_HOST); return -1; }
    spiSck = sck; spiMosi = mosi; spiHz = hz;
  }
  while (n) {
    uint32_t k = n > SPI_CHUNK ? SPI_CHUNK : n;
    memcpy(spiBuf, p, k);
    spi_transaction_t tr = {};
    tr.length = k * 8; tr.tx_buffer = spiBuf;
    if (spi_device_polling_transmit(spiDev, &tr) != ESP_OK) return -1;
    p += k; n -= k;
  }
  return 0;
}
