// Update points of the loader node.
extern "C" {
#include "update_run.h"
}
#include "port_logic.h"
#include "rec.h"

const char *fw_version();
const char *fw_board();
uint32_t fw_slot_size();
bool fw_settled();

#define UPD_MARK ".~upd"
#define UPD_OWNER_MS 10000u

static ur_run upd;
static void *updSelf;
static uint32_t updSeen;
static uint8_t updBooted;
static uint8_t updPeeked;

static int updHasDoc(void *, const char *p, uint32_t n, uint32_t *len, uint32_t *sum) {
  char path[DC_PATH + 1];
  dc_doc d;
  if (n > DC_PATH) return 0;
  memcpy(path, p, n); path[n] = 0;
  if (!dc_find(path, &d)) return 0;
  *len = d.len; *sum = d.crc;
  return 1;
}
static int updHasUnder(void *, const char *p, uint32_t n) {
  char path[DC_PATH + 1];
  dc_doc d;
  uint32_t it = 0;
  while (dc_each(&it, &d, path, sizeof path)) if (strlen(path) >= n && !memcmp(path, p, n)) return 1;
  return 0;
}
static int updHasPart(void *, uint32_t id, uint32_t *sum) {
#if SOTA_PARTS32
  uint32_t ids[32], crcs[32];
  int k = sumsRead(ids, crcs, 32);
  if (partOf(findClass(id)) < 0) return 0;
  *sum = 0;
  for (int j = 0; j < k; j++) if (ids[j] == id) *sum = crcs[j];
  return 1;
#else
  (void)id; (void)sum;
  return 0;
#endif
}
static int updHasPage(void *, const char *p, uint32_t n, uint32_t *len, uint32_t *sum) {
  char name[64];
  uint32_t l = 0;
  if (!n || n >= sizeof name) return 0;
  memcpy(name, p, n); name[n] = 0;
  uint8_t *d = st_get(ST_WEB, name, &l);
  if (!d) return 0;
  *len = l; *sum = crcOf(d, l);
  free(d);
  return 1;
}

static struct { uint8_t *buf; uint32_t cap, got, *len; } updMem;
static int updMemBegin(void *, uint32_t len) { updMem.got = 0; return len > updMem.cap ? 413 : 0; }
static int updMemWrite(void *, const uint8_t *p, uint32_t n) {
  if (updMem.got + n > updMem.cap) return 0;
  memcpy(updMem.buf + updMem.got, p, n); updMem.got += n;
  return 1;
}
static int updMemEnd(void *) { *updMem.len = updMem.got; return 200; }
static void updMemAbort(void *) {}
static const pl_sink UPD_MEM = { updMemBegin, updMemWrite, updMemEnd, updMemAbort };
static struct { uint32_t size, sum, crc; } updFw;
static int updFwBegin(void *, uint32_t len) { updFw.crc = 0xFFFFFFFF; return len != updFw.size ? 400 : fw_begin(len, len); }
static int updFwWrite(void *, const uint8_t *p, uint32_t n) {
  for (uint32_t i = 0; i < n; i++) { updFw.crc ^= p[i]; for (int k = 0; k < 8; k++) updFw.crc = (updFw.crc >> 1) ^ (0xEDB88320 & -(updFw.crc & 1)); }
  return fw_write(p, n) ? 1 : 0;
}
static int updFwEnd(void *) {
  if (~updFw.crc != updFw.sum) { fw_abort(); return 400; }
  return fw_end();
}
static void updFwAbort(void *) { fw_abort(); }
static const pl_sink UPD_FW = { updFwBegin, updFwWrite, updFwEnd, updFwAbort };

static int updGetMem(void *, const char *url, uint8_t *buf, uint32_t cap, uint32_t *len) {
  updMem.buf = buf; updMem.cap = cap; updMem.len = len;
  return pl_start(&UP_NET, &UPD_MEM, nullptr, url, cap);
}
static int updGetFw(void *, const char *url, const ul_entry *e) {
  updFw.size = e->size; updFw.sum = e->sum;
  return pl_start(&UP_NET, &UPD_FW, nullptr, url, fw_slot_size());
}
static int updGetDoc(void *, const char *url, const ul_entry *e) {
  if (e->name.n > DC_PATH) return 400;
  memcpy(up.path, e->name.p, e->name.n); up.path[e->name.n] = 0;
  up.kind = e->kind; up.gz = e->gz; up.want = e->sum;
  return pl_start(&UP_NET, &UP_DOC, nullptr, url, LOADER_DOC_MAX);
}
static int updStep(void *) { return pl_step(); }

static int updPutPart(void *, uint32_t id, uint8_t *f, uint32_t n, uint32_t sum) {
  if (plugClass(f, n) != id) return 400;
  uint8_t *again = (uint8_t *)malloc(n);
  if (!again) return 503;
  memcpy(again, f, n);
  int code = plugInstall(f, n, id, sum);
  if (code == 507 && plugPack() == 204) code = findClass(id) ? plugInstall(again, n, id, sum) : plugPlace(again, n);
  free(again);
  if (code == 201 || code == 204) sumsWrite(id, sum, true);
  return code;
}
static int updPutPage(void *, const char *name, uint32_t nn, const uint8_t *b, uint32_t n) {
  char page[64];
  if (!nn || nn >= sizeof page) return 400;
  memcpy(page, name, nn); page[nn] = 0;
  return st_put(ST_WEB, page, b, n) ? 204 : 507;
}

static int updMark(void *, const char *repo, const char *ver, int stage, int tries) {
  uint8_t b[UR_REPO_MAX + 96];
  bl_w w;
  if (!repo) { st_put(ST_DNA, UPD_MARK, nullptr, 0); return 1; }
  bl_w_init(&w, b, sizeof b);
  rec_head(&w);
  bl_put_u(&w, BL_CLASS); bl_put_u(&w, CL_SOURCE); bl_put_u(&w, 1);
  bl_put_u(&w, 0); bl_put_str(&w, (const uint8_t *)repo, (uint32_t)strlen(repo));
  bl_put_u(&w, BL_CLASS); bl_put_u(&w, CL_FW); bl_put_u(&w, 3);
  bl_put_u(&w, 0); bl_put_str(&w, (const uint8_t *)ver, (uint32_t)strlen(ver));
  bl_put_u(&w, 16); bl_put_str(&w, (const uint8_t *)(stage ? "written" : "taking"), stage ? 7 : 6);
  bl_put_u(&w, 18); bl_put_int(&w, tries);
  return !w.overflow && st_put(ST_DNA, UPD_MARK, b, (uint32_t)w.len) ? 1 : 0;
}
static int updMarked(char *repo, size_t rcap, char *ver, size_t vcap, int *stage, int *tries) {
  uint32_t n = 0;
  uint8_t *d = st_get(ST_DNA, UPD_MARK, &n);
  const uint8_t *p = d;
  int ok = 0;
  if (!d) return 0;
  repo[0] = ver[0] = 0; *stage = *tries = 0;
  if (rec_body(&p, &n) >= 0)
    for (uint32_t i = 0; i < n;) {
      bl_rec r;
      bl_it it;
      bl_val v;
      uint32_t slot;
      int used = bl_read(p + i, n - i, &r);
      if (used <= 0) break;
      i += (uint32_t)used;
      if (r.op != BL_CLASS) continue;
      bl_items(&r, &it);
      while (bl_next_pair(&it, &slot, &v)) {
        if (r.a == CL_SOURCE && slot == 0 && v.type == BL_STR && v.v.s.n < rcap) { memcpy(repo, v.v.s.p, v.v.s.n); repo[v.v.s.n] = 0; }
        if (r.a == CL_FW && slot == 0 && v.type == BL_STR && v.v.s.n < vcap) { memcpy(ver, v.v.s.p, v.v.s.n); ver[v.v.s.n] = 0; }
        if (r.a == CL_FW && slot == 16 && v.type == BL_STR) *stage = v.v.s.n == 7 && !memcmp(v.v.s.p, "written", 7);
        if (r.a == CL_FW && slot == 18 && v.type == BL_INT) *tries = v.v.i;
      }
    }
  ok = repo[0] && ver[0];
  free(d);
  if (!ok) st_put(ST_DNA, UPD_MARK, nullptr, 0);
  return ok;
}

static void *updAlloc(void *, uint32_t n) { return malloc(n ? n : 1); }
static void updFree(void *, void *p) { free(p); }
static uint32_t sessKey[8];
static void sessPut(pl_ss *r) { ESP.rtcUserMemoryWrite(PL_SS_BLOCK, (uint32_t *)r, sizeof *r); }
static void sessTake(uint32_t key[8]) {
  pl_ss r;
  if (ESP.rtcUserMemoryRead(PL_SS_BLOCK, (uint32_t *)&r, sizeof r)) { pl_ss_take(&r, key, &sessBase); sessPut(&r); }
  memcpy(sessKey, key, sizeof sessKey);
}
static void sessSettle() {
  static bool done;
  if (done || !fw_settled()) return;
  done = true;
  pl_ss r;
  pl_ss_drop(&r);
  sessPut(&r);
}
static void updRestart(void *) {
  pl_ss r;
  pl_ss_keep(&r, sessKey, sessNow());
  sessPut(&r);
}
static uint32_t updNow(void *) { return millis(); }
static uint32_t updCrc(const uint8_t *p, uint32_t n) { return crcOf(p, n); }
static void updEnv(ur_env *e) {
  memset(e, 0, sizeof *e);
  e->board = fw_board(); e->fw_max = fw_slot_size();
  e->have.ver = fw_version(); e->have.doc = updHasDoc; e->have.under = updHasUnder; e->have.part = updHasPart; e->have.page = updHasPage;
  e->alloc = updAlloc; e->release = updFree;
  e->get_mem = updGetMem; e->get_fw = updGetFw; e->get_doc = updGetDoc; e->step = updStep;
  e->put_part = updPutPart; e->put_page = updPutPage; e->mark = updMark; e->restart = updRestart; e->now = updNow; e->crc = updCrc;
}

static int updGet(uint32_t slot, bl_val *v) {
  if (slot == 34) { v->type = BL_STR; v->v.s.p = (const uint8_t *)upd.avail; v->v.s.n = (uint32_t)strlen(upd.avail); return SD_OK; }
  v->type = BL_INT;
  v->v.i = slot == 35 ? upd.step : slot == 36 ? (int32_t)upd.left : slot == 37 ? (int32_t)upd.all : (int32_t)upd.skip;
  return SD_OK;
}
static void updTold(void *self, const sd_api *api) { for (uint32_t s = 34; s <= 38; s++) api->changed(self, s); }
static void updOwn(loader_t *l, void *self, const sd_api *api) {
  updSelf = self; updSeen = millis();
  l->state = 4; l->error = 0; l->told = 0;
  api->changed(self, 2); api->changed(self, 3);
  updTold(self, api);
}
static int updCall(loader_t *l, void *self, const sd_api *api, uint32_t point, bl_it *args) {
  bl_val v;
  ur_env e;
  if (l->state || (upd.busy && millis() - updSeen < UPD_OWNER_MS)) { loaderBusy(self, api); return SD_OK; }
  if (point == 9 && (!reqActive || !reqMay("/~/fw", AU_W))) {
    if (!upd.busy) { upd.step = UR_S_FAILED; updTold(self, api); }
    loaderDone(self, api, 403, 0);
    return SD_OK;
  }
  if (point == 9 && !updBooted && !start_empty()) { loaderBusy(self, api); return SD_OK; }
  updEnv(&e);
  if (upd.busy) { pl_stop(); ur_stop(&upd, &e); }
  uint32_t n = 0;
  char *list = nullptr;
  int code;
  if (api->arg(args, &v) && v.type != BL_NULL) {
    code = v.type == BL_STR && ((v.v.s.n > 7 && !memcmp(v.v.s.p, "http://", 7)) || (v.v.s.n > 8 && !memcmp(v.v.s.p, "https://", 8))) ? ur_start(&upd, &e, point == 9 ? UR_UPDATE : UR_CHECK, (const char *)v.v.s.p, v.v.s.n) : 400;
  } else {
    list = lsGet(LOADER_REPOS, LS_REPOS, &n);
    code = ur_start(&upd, &e, point == 9 ? UR_UPDATE : UR_CHECK, list ? list : "", list ? n : 0);
    free(list);
  }
  if (code) { upd.step = UR_S_FAILED; updTold(self, api); loaderDone(self, api, code, 0); return SD_OK; }
  updOwn(l, self, api);
  return SD_OK;
}
static bool updElse(void *self) { return upd.busy && updSelf != self && millis() - updSeen < UPD_OWNER_MS; }
static bool updLoop(loader_t *l, void *self, const sd_api *api) {
  ur_env e;
  if (!updPeeked && !start_empty()) {
    char repo[UR_REPO_MAX + 1], ver[sizeof upd.avail];
    int stage, tries;
    updPeeked = 1;
    if (updMarked(repo, sizeof repo, ver, sizeof ver, &stage, &tries)) { ur_peek(&upd, stage); updTold(self, api); }
  }
  if (!updBooted && !upd.busy && millis() > 15000 && fw_settled() && !start_empty()) {
    char repo[UR_REPO_MAX + 1], ver[sizeof upd.avail];
    int stage, tries;
    updBooted = 1;
    if (updMarked(repo, sizeof repo, ver, sizeof ver, &stage, &tries)) {
      updEnv(&e);
      int code = ur_boot(&upd, &e, repo, ver, stage, tries);
      if (code) { updTold(self, api); loaderDone(self, api, code, 0); return false; }
      updOwn(l, self, api);
    }
  }
  if (l->state == 4 && (!upd.busy || updSelf != self)) { l->state = 0; api->changed(self, 2); }
  if (!upd.busy) return false;
  if (updSelf != self) {
    if (millis() - updSeen < UPD_OWNER_MS) return false;
    updOwn(l, self, api);
  }
  updSeen = millis();
  uint8_t step = upd.step;
  uint32_t left = upd.left;
  updEnv(&e);
  int code = ur_step(&upd, &e);
  if (upd.step != step) updTold(self, api);
  else if (upd.left != left) api->changed(self, 36);
  if (pl_got() < l->told || pl_got() - l->told >= 16384) { l->told = pl_got(); api->changed(self, 7); }
  if (!code) return true;
  updTold(self, api);
  loaderDone(self, api, code == UR_DONE ? 204 : code, upd.result);
  api->changed(self, 7);
  return true;
}
