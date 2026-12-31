// Input: button or dry contact.
#include "res.h"

typedef struct { int32_t pin; uint8_t high, pressed, raw, ready; uint32_t t; uint8_t latch, start, state; sd_res res; } btn_t;

static void say(btn_t *b, const sd_api *a, uint32_t on) {
    bl_val v;
    b->state = (uint8_t)on;
    a->changed(b, 6);
    v.type = BL_BOOL;
    v.v.u = on;
    a->emit_v(b, 2, &v);
}

static int btn_make(void *s, const sd_api *a) {
    btn_t *b = s;
    if (b->pin) a->pin_mode((uint32_t)b->pin - 1, 2);
    b->state = b->latch && b->start;
    b->ready = 1;
    res_mark(&b->res, a, b, 0);
    return SD_OK;
}

static int btn_set(void *s, const sd_api *a, uint32_t slot, const bl_val *v) {
    btn_t *b = s;
    if (slot == 0 && v->type == BL_INT && v->v.i >= -1 && v->v.i <= SD_PIN_MAX) {
        if (b->ready && b->pin) a->pin_mode((uint32_t)b->pin - 1, 0);
        b->pin = v->v.i + 1;
        if (b->ready && b->pin) a->pin_mode((uint32_t)b->pin - 1, 2);
    }
    else if (slot == 1 && v->type == BL_BOOL) b->high = (uint8_t)v->v.u;
    else if (slot == 2) return SD_OK;
    else if (slot == 3) { int r = res_name(&b->res, a, b, v); if (r != SD_OK) return r; if (b->ready) res_mark(&b->res, a, b, b->pressed); }
    else if (slot == 4 && v->type == BL_BOOL) {
        b->latch = (uint8_t)v->v.u;
        if (b->ready && !b->latch && b->state != b->pressed) say(b, a, b->pressed);
    }
    else if (slot == 5 && v->type == BL_BOOL) b->start = (uint8_t)v->v.u;
    else return SD_BAD_SLOT;
    return SD_OK;
}

static int btn_get(void *s, const sd_api *a, uint32_t slot, bl_val *v) {
    btn_t *b = s;
    (void)a;
    if (slot == 0) { v->type = BL_INT; v->v.i = b->pin - 1; return SD_OK; }
    if (slot == 3) { res_text(&b->res, v); return SD_OK; }
    if (slot > 6) return SD_BAD_SLOT;
    v->type = BL_BOOL;
    v->v.u = slot == 1 ? b->high : slot == 2 ? b->pressed : slot == 4 ? b->latch : slot == 5 ? b->start : b->state;
    return SD_OK;
}

static void btn_loop(void *s, const sd_api *a) {
    btn_t *b = s;
    uint8_t now;
    uint32_t t = a->ms();
    if (!b->pin) return;
    now = (uint8_t)((a->pin_read((uint32_t)b->pin - 1) != 0) == (b->high != 0));
    if (now != b->raw) { b->raw = now; b->t = t; return; }
    if (now == b->pressed || t - b->t < 20) return;
    b->pressed = now;
    res_mark(&b->res, a, b, now);
    a->changed(s, 2);
    if (now || !b->latch) a->emit(s, now ? 0 : 1);
    if (!b->latch) say(b, a, now);
    else if (now) say(b, a, !b->state);
}

static void btn_drop(void *s, const sd_api *a) { btn_t *b = s; res_drop(&b->res, a, b); if (b->pin) a->pin_mode((uint32_t)b->pin - 1, 0); }

const sd_class sota_plug __attribute__((section(".hdr"), used)) =
    { SD_MAGIC, SD_ABI3, CL_BUTTON, sizeof(btn_t), 7, 6, 0, btn_make, btn_set, btn_get, 0, btn_loop, btn_drop };
