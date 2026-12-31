// Codec of binary records: interface.
#ifndef SOTA_BLOCK_H
#define SOTA_BLOCK_H
#include <stddef.h>
#include <stdint.h>

#ifdef __cplusplus
extern "C" {
#endif

enum { BL_MAIN = 1, BL_CHANGE, BL_UNMAKE, BL_QUERY, BL_INVOKE, BL_WIRE, BL_FAIL, BL_CLASS };
#define BL_IS_EMPTY(r) ((r)->op == BL_MAIN && (r)->v1.type == BL_NULL && (r)->v2.type == BL_NULL)
enum { BL_NULL, BL_BOOL, BL_INT, BL_STR, BL_F32, BL_REF, BL_BYTES };
enum { BL_E_HEAD = -1, BL_E_TAG = -2, BL_E_SORT = -3, BL_E_VARINT = -4, BL_E_FIELD = -5 };

typedef struct {
    uint8_t type;
    union {
        int32_t i;
        uint32_t u;
        float f;
        struct { const uint8_t *p; uint32_t n; } s;
    } v;
} bl_val;

typedef struct {
    uint8_t op;
    uint32_t a, b, c, d, e;
    bl_val v1, v2;
    const uint8_t *items;
    uint32_t items_len, n;
} bl_rec;

int bl_read(const uint8_t *buf, size_t len, bl_rec *r);

typedef struct { const uint8_t *p, *end; uint32_t left; } bl_it;
void bl_items(const bl_rec *r, bl_it *it);
int bl_next_pair(bl_it *it, uint32_t *slot, bl_val *v);
int bl_next_val(bl_it *it, bl_val *v);

typedef struct { uint8_t *p; size_t cap, len; int overflow; } bl_w;
void bl_w_init(bl_w *w, uint8_t *buf, size_t cap);
void bl_put_u(bl_w *w, uint32_t n);
void bl_put_null(bl_w *w);
void bl_put_bool(bl_w *w, int b);
void bl_put_int(bl_w *w, int32_t i);
void bl_put_str(bl_w *w, const uint8_t *s, uint32_t n);
void bl_put_bytes(bl_w *w, const uint8_t *s, uint32_t n);
void bl_put_f32(bl_w *w, float f);
void bl_put_ref(bl_w *w, uint32_t n);
void bl_put_val(bl_w *w, const bl_val *v);

#ifdef __cplusplus
}
#endif

#endif
