// The page node and the teleport node.
#pragma once
#define WEB_N 8
typedef struct { char name[SD_NAME]; bl_val in[WEB_N], out[WEB_N], val[WEB_N]; char *str[WEB_N], *vstr[WEB_N]; uint32_t ev[WEB_N]; uint8_t now, once; uint16_t gen; } web_t;
static void tpCall(void *self, uint32_t j, const bl_val *v);
static bool tpPull(void *self, uint32_t mask);
static void tpShare(void *self, uint32_t i);
static int webSet(void *self, const sd_api *api, uint32_t slot, const bl_val *v) {
  (void)api;
  web_t *w = (web_t *)self;
  if (slot == 0) {
    if (v->type != BL_STR || v->v.s.n >= SD_NAME) return SD_BAD_SLOT;
    memset(w->name, 0, sizeof w->name);
    memcpy(w->name, v->v.s.p, v->v.s.n);
    return SD_OK;
  }
  if (slot < 1 + WEB_N || slot >= 1 + 2 * WEB_N) return SD_BAD_SLOT;
  uint32_t i = slot - 1 - WEB_N;
  free(w->str[i]);
  w->str[i] = nullptr;
  w->out[i] = *v;
  if (v->type == BL_STR || v->type == BL_BYTES) {
    if (v->v.s.n > 1600 || !(w->str[i] = (char *)malloc(v->v.s.n + 1))) { w->out[i].type = BL_NULL; tpShare(self, i); return SD_NO_SPACE; }
    memcpy(w->str[i], v->v.s.p, v->v.s.n);
    w->out[i].v.s.p = (const uint8_t *)w->str[i];
  }
  w->gen++;
  tpShare(self, i);
  return SD_OK;
}
static int webGet(void *self, const sd_api *api, uint32_t slot, bl_val *v) {
  (void)api;
  web_t *w = (web_t *)self;
  if (slot == 0) { v->type = BL_STR; v->v.s.p = (const uint8_t *)w->name; v->v.s.n = strlen(w->name); }
  else if (slot < 1 + WEB_N) *v = w->in[slot - 1];
  else if (slot < 1 + 2 * WEB_N) *v = w->out[slot - 1 - WEB_N];
  else if (slot < 1 + 3 * WEB_N) { v->type = BL_INT; v->v.i = (int32_t)w->ev[slot - 1 - 2 * WEB_N]; }
  else if (slot < 3 + 3 * WEB_N) { const char *t = slot == 1 + 3 * WEB_N ? reqUser : reqRole; v->type = BL_STR; v->v.s.p = (const uint8_t *)t; v->v.s.n = strlen(t); }
  else if (slot == 3 + 3 * WEB_N) { v->type = BL_INT; v->v.i = w->now; }
  else if (slot < 4 + 4 * WEB_N) *v = w->val[slot - 4 - 3 * WEB_N];
  else return SD_BAD_SLOT;
  return SD_OK;
}
static int webCall(void *self, const sd_api *api, uint32_t point, bl_it *args) {
  web_t *w = (web_t *)self;
  if (point < WEB_N) {
    uint32_t slot;
    bl_val v;
    bl_val data;
    uint32_t mine = 0;
    data.type = BL_NULL;
    while (bl_next_pair(args, &slot, &v)) {
      if (slot == 0) { data = v; continue; }
      if (slot < 1 || slot > WEB_N) return SD_BAD_SLOT;
      w->in[slot - 1] = v;
      mine |= 1u << (slot - 1);
      api->changed(self, slot);
    }
    api->emit_v(self, point, &data);
    if (!tpPull(self, mine)) memset(w->in, 0, sizeof w->in);
    return SD_OK;
  }
  if (point < 2 * WEB_N) {
    bl_val v;
    bool has = sd_arg(args, &v);
    uint32_t i = point - WEB_N;
    free(w->vstr[i]); w->vstr[i] = nullptr;
    w->val[i].type = BL_NULL;
    if (has && v.type != BL_STR && v.type != BL_BYTES) w->val[i] = v;
    else if (has && v.v.s.n <= 400 && (w->vstr[i] = (char *)malloc(v.v.s.n + 1))) {
      memcpy(w->vstr[i], v.v.s.p, v.v.s.n); w->vstr[i][v.v.s.n] = 0;
      w->val[i] = v; w->val[i].v.s.p = (const uint8_t *)w->vstr[i];
    }
    if (secretEmit) { w->once |= (uint8_t)(1u << i); onceAny = true; }
    w->ev[point - WEB_N]++; w->now |= (uint8_t)(1u << (point - WEB_N)); api->changed(self, 1 + 2 * WEB_N + point - WEB_N);
    w->gen++;
    tpCall(self, point - WEB_N, has ? &v : nullptr);
    return SD_OK;
  }
  return SD_BAD_POINT;
}
static void tpGone(void *self);
static void webDrop(void *self, const sd_api *api) {
  (void)api;
  tpGone(self);
  for (auto &t : ((web_t *)self)->str) { free(t); t = nullptr; }
  for (auto &t : ((web_t *)self)->vstr) { free(t); t = nullptr; }
}
static int webPageGet(void *self, const sd_api *api, uint32_t slot, bl_val *v) {
#ifdef SOTA_PORT_OWN
  if (slot == 5 + 4 * WEB_N) { v->type = BL_INT; v->v.i = webAva(); return SD_OK; }
#endif
  if (slot != 4 + 4 * WEB_N) return webGet(self, api, slot, v);
  v->type = BL_INT; v->v.i = webRights(((web_t *)self)->name);
  return SD_OK;
}
#ifdef SOTA_PORT_OWN
static const sd_class WEB_CLASS PROGMEM = { SD_MAGIC, SD_ABI, CL_WEB, sizeof(web_t), 6 + 4 * WEB_N, 1, 0x1FEu, nullptr, webSet, webPageGet, webCall, nullptr, webDrop };
#else
static const sd_class WEB_CLASS PROGMEM = { SD_MAGIC, SD_ABI, CL_WEB, sizeof(web_t), 5 + 4 * WEB_N, 1, 0x1FEu, nullptr, webSet, webPageGet, webCall, nullptr, webDrop };
#endif
static const sd_class TP_CLASS PROGMEM = { SD_MAGIC, SD_ABI, CL_TELEPORT, sizeof(web_t), 4 + 4 * WEB_N, 1, 0x1FEu, nullptr, webSet, webGet, webCall, nullptr, webDrop };
template <typename F> static void tpPeers(void *self, F fn) {
  const web_t *me = nullptr;
  for (int k = 0; k < SD_MAX_GROUPS && !me; k++) {
    sd_group *g = sd_at(k);
    for (uint32_t n = 1; g && n < g->n; n++) if (SD_REC(g, n)->kind == SD_NODE && SD_REC(g, n)->self == self && SD_REC(g, n)->cls == &TP_CLASS) me = (const web_t *)self;
  }
  if (!me || !me->name[0]) return;
  for (int k = 0; k < SD_MAX_GROUPS; k++) {
    sd_group *g = sd_at(k);
    for (uint32_t n = 1; g && n < g->n; n++) {
      sd_rec *r = SD_REC(g, n);
      if (r->kind == SD_NODE && r->cls == &TP_CLASS && r->self != self && !strcmp(((web_t *)r->self)->name, me->name)) fn((web_t *)r->self);
    }
  }
}
static void tpCall(void *self, uint32_t j, const bl_val *v) { tpPeers(self, [&](web_t *p) { sd_emit_v(p, j, v); }); }
static void tpShare(void *self, uint32_t i) {
  const bl_val v = ((web_t *)self)->out[i];
  tpPeers(self, [&](web_t *p) { p->in[i] = v; sd_changed(p, 1 + i); });
}
static bool tpPull(void *self, uint32_t mask) {
  web_t *w = (web_t *)self;
  bool end = false;
  for (uint32_t i = 0; i < WEB_N; i++) if (mask >> i & 1) w->in[i].type = BL_NULL;
  tpPeers(self, [&](web_t *p) {
    end = true;
    for (uint32_t i = 0; i < WEB_N; i++) if ((mask >> i & 1) && w->in[i].type == BL_NULL && p->out[i].type != BL_NULL) w->in[i] = p->out[i];
  });
  if (!end) {
    for (int k = 0; k < SD_MAX_GROUPS && !end; k++) {
      sd_group *g = sd_at(k);
      for (uint32_t n = 1; g && n < g->n; n++) if (SD_REC(g, n)->kind == SD_NODE && SD_REC(g, n)->self == self && SD_REC(g, n)->cls == &TP_CLASS) end = true;
    }
  }
  return end;
}
static bool tpSame(const bl_val *a, const bl_val *b) {
  if (a->type != b->type || a->type == BL_NULL) return false;
  if (a->type == BL_STR) return a->v.s.p == b->v.s.p && a->v.s.n == b->v.s.n;
  return a->v.u == b->v.u;
}
static void tpGone(void *self) {
  web_t *me = (web_t *)self;
  tpPeers(self, [&](web_t *p) {
    for (uint32_t i = 0; i < WEB_N; i++) {
      if (!tpSame(&p->in[i], &me->out[i])) continue;
      p->in[i].type = BL_NULL;
      tpPeers(p, [&](web_t *q) { if (q != me && p->in[i].type == BL_NULL && q->out[i].type != BL_NULL) p->in[i] = q->out[i]; });
      sd_changed(p, 1 + i);
    }
  });
}
