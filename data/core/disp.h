// Dispatcher: interface and the calls available to parts.
#ifndef SOTA_DISP_H
#define SOTA_DISP_H
#include "block.h"
#include "classes.h"

#ifdef __cplusplus
extern "C" {
#endif

#ifndef SD_MAX_REC
#define SD_MAX_REC 96
#endif
#define SD_CHUNK 8
typedef char sd_max_rec_fits[(SD_MAX_REC % SD_CHUNK == 0 && SD_MAX_REC <= 255) ? 1 : -1];
#define SD_MAX_GROUPS 10
#define SD_NAME 24
#define SD_ADDR 20
#define SD_MAGIC 0x41544F53u
#define SD_ABI 2u
#define SD_ABI3 3u
#define SD_ABI4 4u
#define SD_ABI5 5u
#define SD_ABI_OK(a) ((a) == SD_ABI || (a) == SD_ABI3 || (a) == SD_ABI4 || (a) == SD_ABI5)
#define SD_ABI6 6u

enum { SD_OK, SD_BAD_FORMAT, SD_UNKNOWN_CLASS, SD_BAD_REF, SD_BAD_SLOT, SD_BAD_POINT, SD_DENIED, SD_NAME_TAKEN, SD_NO_SPACE,
       SD_UNKNOWN_ADDRESS, SD_BAD_SIGN, SD_REPLAY, SD_DEBUG_OFF, SD_UNREACHABLE, SD_RESTARTED };

typedef struct sd_api {
    void (*emit)(void *self, uint32_t point);
    void (*changed)(void *self, uint32_t slot);
    uint32_t (*ms)(void);
    void (*pin_mode)(uint32_t pin, uint32_t mode);
    void (*pin_write)(uint32_t pin, uint32_t v);
    uint32_t (*pin_read)(uint32_t pin);
    uint32_t (*adc_read)(void);
    void (*pin_pwm)(uint32_t pin, uint32_t duty);
    void (*emit_v)(void *self, uint32_t point, const bl_val *v);
    int (*arg)(bl_it *args, bl_val *v);
    int32_t (*tcp_open)(const char *host, uint32_t port);
    int32_t (*tcp_write)(int32_t h, const uint8_t *p, uint32_t n);
    int32_t (*tcp_read)(int32_t h, uint8_t *p, uint32_t cap);
    void (*tcp_close)(int32_t h);
    void *(*mem)(void *p, uint32_t n);
    uint32_t (*name)(char *out, uint32_t cap);
    void (*link_state)(void *self, int32_t up);
    void (*link_in)(void *self, const uint8_t *frame, uint32_t n);
    uint32_t (*now)(void);
    void (*keep)(void *self);
    int32_t (*svc)(const char *name, uint32_t n);
    void (*svc_set)(void *self, const char *name, uint32_t n, int32_t mode);
    uint32_t (*run)(const char *name, uint32_t n);
    void (*run_set)(void *self, const char *name, uint32_t n, int32_t on);
    uint32_t (*adc_mv)(uint32_t pin);
    int32_t (*spi_out)(uint32_t sck, uint32_t mosi, uint32_t hz, const uint8_t *p, uint32_t n);
    uint8_t *(*web_doc)(const char *name, uint32_t *n);
    uint32_t (*web_seq)(void);
    int32_t (*web_val)(const char *name, uint32_t i, bl_val *v);
    int32_t (*ow)(uint32_t pin, uint32_t op, uint32_t v);
    int32_t (*pwm_hz)(uint32_t pin, uint32_t hz);
    int32_t (*pulse)(uint32_t pin, uint32_t op, uint32_t *out);
} sd_api;

#define SD_LINK_ID 200
typedef struct {
    const char *box;
    uint32_t dir;
    const uint8_t *const *parts; const uint32_t *lens; uint32_t k;
} sd_link_out;

typedef struct sd_class {
    uint32_t magic, abi, id;
    uint32_t size;
    uint32_t nslots;
    uint32_t ncfg;
    uint32_t secret;
    int (*make)(void *self, const sd_api *api);
    int (*set)(void *self, const sd_api *api, uint32_t slot, const bl_val *v);
    int (*get)(void *self, const sd_api *api, uint32_t slot, bl_val *v);
    int (*call)(void *self, const sd_api *api, uint32_t point, bl_it *args);
    void (*loop)(void *self, const sd_api *api);
    void (*drop)(void *self, const sd_api *api);
} sd_class;

typedef struct { sd_class c; uint32_t scheme[2]; } sd_link_lib;
#define SD_SCHEME(a, b, c, d) ((uint32_t)(a) | (uint32_t)(b) << 8 | (uint32_t)(c) << 16 | (uint32_t)(d) << 24)

typedef struct { sd_class c; uint32_t base; } sd_alias;
int sd_alias_is(const sd_class *h);
int sd_alias_of(const sd_alias *a, const sd_class *base, sd_class *out);
typedef struct { uint32_t id; const sd_class *base; } sd_alias_static;

typedef struct { uint8_t kind, sort; uint16_t a, b, c, d; const sd_class *cls; void *self; } sd_rec;
enum { SD_HOLE, SD_NODE, SD_WIRE, SD_MAIN };

typedef struct sd_group {
    char name[SD_NAME];
    uint16_t n;
    uint8_t platform;
    uint32_t stamp;
    char home[SD_ADDR];
    uint32_t pins, mem;
    uint16_t period;
    sd_rec *chunk[SD_MAX_REC / SD_CHUNK];
} sd_group;
#define SD_REC(g, i) (&(g)->chunk[(i) / SD_CHUNK][(i) % SD_CHUNK])

typedef void (*sd_out)(void *octx, const uint8_t *p, uint32_t n);

typedef struct sd_host {
    void *(*alloc)(uint32_t n);
    void (*free)(void *p);
    const sd_class *(*find_class)(uint32_t id);
    int (*allow)(void *ctx, const sd_group *g, const bl_rec *r);
    const sd_api *api;
    int (*remote)(const char *addr, const char *group, uint32_t point, const bl_val *v, int wait);
    int (*info)(sd_out out, void *octx);
    int (*conf)(const sd_group *g, uint32_t j, const bl_val *set, bl_val *get, int reader);
    int (*view)(const sd_group *g, sd_out out, void *octx);
    int (*verdict)(void);
    int (*rights)(void *ctx, const sd_group *g);
} sd_host;
#if defined(ESP8266) || defined(ARDUINO_ARCH_ESP8266)
#define SD_ROM(tag) __attribute__((section(".irom.text.sd_" #tag), aligned(4)))
#else
#define SD_ROM(tag)
#endif
#if defined(ESP32)
#define SD_PIN_MAX 39
#else
#define SD_PIN_MAX 16
#endif
#define SD_CONF 240
#define SD_CONF_N 8
#define SD_CONF_LINK 2
#define SD_CONF_PINS (SD_CONF + 8)
#define SD_CONF_MEM (SD_CONF + 9)
#define SD_CONF_HOME (SD_CONF + 10)
#define SD_SEL_RIGHTS 4
#define SD_CONF_RIGHTS 259
#define SD_LINK_ADDR 112

typedef struct { sd_group *g; void *ctx; sd_group *last; sd_group *far; uint16_t fari; uint8_t holes; uint8_t alias; uint8_t seen; uint8_t stream; } sd_session;

void sd_init(const sd_host *h);
sd_group *sd_find(const uint8_t *name, uint32_t len);
uint32_t sd_class_now(uint32_t n);
void sd_self(const char *device, const char *root);
sd_group *sd_at(int i);
uint32_t sd_stamp(void);
void sd_close(sd_group *g);
sd_group *sd_group_of(void *self);
const sd_group *sd_applying(void);
uint32_t sd_group_mem(const sd_group *g);

static inline uint8_t sd_why(int code) {
    return code == 401 || code == 403 ? SD_DENIED : code == 404 ? SD_UNKNOWN_ADDRESS : code == 409 ? SD_RESTARTED
         : code == 413 || code == 507 ? SD_NO_SPACE : code >= 500 ? SD_UNREACHABLE : SD_BAD_FORMAT;
}

static inline uint8_t sd_refusal(const uint8_t *p, uint32_t n) {
    return n == 8 && p[0] == 1 && !p[1] && !p[2] && !p[3] && p[4] == 7 && !p[5] && p[6] && p[6] < 128 && !p[7] ? p[6] : 0;
}

static inline uint8_t sd_far_why(int code) {
    return code == 401 ? SD_BAD_SIGN : code == 403 ? SD_DENIED : code == 404 ? SD_UNKNOWN_ADDRESS : code == 413 || code == 507 ? SD_NO_SPACE
         : code >= 400 && code < 500 ? SD_BAD_FORMAT : SD_UNREACHABLE;
}

uint32_t sd_feed(sd_session *s, const uint8_t *buf, uint32_t len, sd_out out, void *octx);

#define SD_ENV_TOPIC 251
#define SD_ENV_TAG 252
#define SD_ENV_TIME 253
#define SD_ENV_COUNT 254
#define SD_ENV_SIGN 255
#define SD_ENV_BOOT 256
#define SD_ENV_TICKET 257
#define SD_ENV_READ 258
typedef struct {
    const uint8_t *topic; uint32_t topic_n;
    char dir;
    uint8_t sig;
    uint8_t mark;
    uint8_t read;
    uint8_t ticket;
    uint32_t tag;
    uint32_t head, cut, body;
    uint32_t sat;
    int32_t time, count;
    int32_t boot;
    const uint8_t *sign;
} sd_env;
int sd_env_take(const uint8_t *p, uint32_t n, sd_env *e);
void sd_env_topic(bl_w *w, const uint8_t *topic, uint32_t tn, char dir, uint32_t tag, uint32_t more);
void sd_env_head(bl_w *w, const uint8_t *group, uint32_t gn, uint32_t platform, const uint8_t *topic, uint32_t tn, uint32_t tag);

enum { SD_SNAP_COMPACT = 1, SD_SNAP_STATE = 2 };
void sd_snapshot(const sd_group *g, int flags, sd_out out, void *octx);

int sd_merge(sd_group *from, sd_group *to);

int sd_reclass(const sd_class *old, const sd_class *neu);

void sd_loop(void);
void sd_emit(void *self, uint32_t point);
void sd_emit_v(void *self, uint32_t point, const bl_val *v);
extern const sd_class SD_GROUP_CLASS;
#define SD_HUB_MAX 8
extern const sd_class SD_HUB_CLASS;
int sd_call(const sd_class *c, void *self, uint32_t point, const bl_val *v);

typedef void (*sd_tap)(void *ctx, const sd_group *g, const uint8_t *rec, uint32_t n);
int sd_tap_add(sd_tap fn, void *ctx);
void sd_tap_del(sd_tap fn, void *ctx);
#define SD_TAPS 3
int sd_arg(bl_it *args, bl_val *v);
void sd_changed(void *self, uint32_t slot);

#ifdef __cplusplus
}
#endif
#endif
