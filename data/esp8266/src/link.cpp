// Links between devices, independent of the transport.
#include <Arduino.h>
#include "link.h"
#include "uart.h"
#include "dna.h"
#include "store.h"
#include "dbg.h"
extern "C" {
#include "sha256.h"
}

namespace {
struct Link {
  void *self; const char *box; link_send_t send;
  const sd_class *cls;
  char *addr;
  int8_t slot, err;
  char scheme[8], own[18];
#if SOTA_UART
  char trust[10];
#endif
  bool up, hello;
  struct { char path[24]; uint32_t gen, at; char role[14], who[18]; } bs[4];
  struct { bool on; uint32_t at, stamp; char who[18]; } ds[3];
  struct { bool on; uint32_t at; char group[SD_NAME], who[18]; } bw[3];
  uint32_t pushAt;
};
Link *L[LINK_N + SOTA_UART];
const int LINK_Q = 8;
struct { Link *l; uint8_t *d; uint32_t n; } q[LINK_Q];

uint32_t epoch;
Link *of(void *self) { for (auto l : L) if (l && self && l->self == self) return l; return nullptr; }
Link *at(int slot) { for (auto l : L) if (l && l->slot == slot) return l; return nullptr; }
uint32_t secs() {
  static uint32_t s, m0;
  uint32_t d = (millis() - m0) / 1000;
  s += d; m0 += d * 1000;
  return s;
}
uint32_t myT() {
  static uint32_t boots, era;
  if (!boots) {
    uint32_t l = 0, b = 0;
    uint8_t *d = st_get(ST_DNA, ".mqb", &l);
    if (d && l == 4) memcpy(&b, d, 4);
    free(d);
    boots = b + 1 ? b + 1 : 1;
    st_put(ST_DNA, ".mqb", (const uint8_t *)&boots, 4);
  }
  uint32_t s = secs();
  if (s >> 20 != era) {
    era = s >> 20;
    uint32_t b = boots + era;
    st_put(ST_DNA, ".mqb", (const uint8_t *)&b, 4);
  }
  return (boots << 20) + s;
}
const uint8_t EMPTY[] = { 1, 0, 0, 0 };
const uint8_t ASK[] = { 1, 0, 4, 0, 0 };
const uint32_t WIN = 20, KEYS_N = 6, RING_N = 64, RING_KEY = 32;
struct { char who[18]; uint32_t t, at; } seen[KEYS_N];
uint32_t rn[RING_N], rt[RING_N];
uint8_t rk[RING_N];
uint32_t want(int k) { return seen[k].t + (secs() - seen[k].at); }
uint8_t fresh(const char *who, uint32_t t, uint32_t n) {
  int at = -1;
  for (int i = 0; i < (int)KEYS_N && at < 0; i++) if (!strcmp(seen[i].who, who)) at = i;
  if (at < 0) {
    for (int i = 0; i < (int)KEYS_N && at < 0; i++) if (!seen[i].who[0]) at = i;
    if (at < 0) return SD_NO_SPACE;
    strlcpy(seen[at].who, who, sizeof seen[at].who); seen[at].t = t; seen[at].at = secs();
  }
  else if ((int32_t)(want(at) - t) > (int32_t)WIN) return SD_REPLAY;
  int free = -1, mine = 0;
  for (int i = 0; i < (int)RING_N; i++) {
    if (rk[i] && (int32_t)(want(rk[i] - 1) - rt[i]) > (int32_t)WIN) rk[i] = 0;
    if (rk[i] == at + 1 && rn[i] == n) return SD_REPLAY;
    if (rk[i] == at + 1) mine++;
    if (!rk[i] && free < 0) free = i;
  }
  if (free < 0 || mine >= (int)RING_KEY) return SD_NO_SPACE;
  rk[free] = (uint8_t)(at + 1); rn[free] = n; rt[free] = t;
  if ((int32_t)(t - want(at)) > 0) { seen[at].t = t; seen[at].at = secs(); }
  return 0;
}
bool out(Link *l, sd_link_out *o) {
  if (l->send) return l->send(l->self, o);
  bl_val v; v.type = BL_STR; v.v.s.p = (const uint8_t *)o; v.v.s.n = sizeof *o;
  return sd_call(l->cls, l->self, 0, &v) == SD_OK;
}
bool frameTo(Link *l, const char *box, char dir, uint32_t tag, const char *path, const uint8_t *head, uint32_t hn, const uint8_t *body, uint32_t bn, const char *key,
             bool read = false, uint32_t boot = 0, const int32_t *count = nullptr) {
  uint8_t t[128];
  bl_w w;
  uint32_t al = strlen(path);
  if (al > 40) return false;
  if (!head) { head = EMPTY; hn = sizeof EMPTY; }
  bl_w_init(&w, t, sizeof t);
  sd_env_topic(&w, (const uint8_t *)path, al, dir, tag, (read ? 1 : 0) + (boot ? 1 : 0) + (key ? 3 : 0));
  if (read) { bl_put_u(&w, SD_ENV_READ); bl_put_int(&w, 1); }
  if (boot) { bl_put_u(&w, SD_ENV_BOOT); bl_put_int(&w, (int32_t)boot); }
  if (key) {
    bl_put_u(&w, SD_ENV_TIME); bl_put_int(&w, (int32_t)myT());
    bl_put_u(&w, SD_ENV_COUNT); bl_put_int(&w, count ? *count : (int32_t)ESP.random());
    if (w.overflow) return false;
    const uint8_t *hp[4] = { (const uint8_t *)"SOTA", head, t, body }; size_t hl[4] = { 4, hn, w.len, bn };
    uint8_t mac[32];
    char hex[33];
    hmac_sha256_v((const uint8_t *)key, strlen(key), hp, hl, 4, mac);
    for (int i = 0; i < 16; i++) snprintf(hex + i * 2, 3, "%02x", mac[i]);
    bl_put_u(&w, SD_ENV_SIGN); bl_put_str(&w, (const uint8_t *)hex, 32);
  }
  if (w.overflow) return false;
  const uint8_t *pp[3] = { head, t, body }; uint32_t pl[3] = { hn, (uint32_t)w.len, bn };
  sd_link_out o = { box, (uint32_t)dir, pp, pl, 3 };
  return out(l, &o);
}
void refuse(Link *l, uint32_t tag, const char *path, uint8_t why, const char *key = nullptr, const int32_t *count = nullptr) {
  const uint8_t f[4] = { BL_FAIL, 0, why, 0 };
  frameTo(l, l->box, 'o', tag, path, nullptr, 0, f, sizeof f, key, false, key ? dna_boot() : 0, count);
}
void subTo(Link *l, const char *path, const char *role, const char *who) {
  const int N = sizeof l->bs / sizeof l->bs[0];
  int at = -1, old = 0;
  for (int i = 0; i < N; i++) { if (!strcmp(l->bs[i].path, path) && !strcmp(l->bs[i].who, who)) at = i; if ((int32_t)(l->bs[i].at - l->bs[old].at) < 0) old = i; }
  for (int i = 0; i < N && at < 0; i++) if (!l->bs[i].path[0]) at = i;
  if (at < 0) at = old;
  if (strcmp(l->bs[at].path, path) || strcmp(l->bs[at].who, who)) { strlcpy(l->bs[at].path, path, sizeof l->bs[at].path); l->bs[at].gen = dna_web_gen(path); }
  l->bs[at].at = millis();
  strlcpy(l->bs[at].role, role, sizeof l->bs[at].role);
  strlcpy(l->bs[at].who, who, sizeof l->bs[at].who);
}
void dnaTo(Link *l, const char *who) {
  int at = -1;
  for (int i = 0; i < 3 && at < 0; i++) if (l->ds[i].on && !strcmp(l->ds[i].who, who)) at = i;
  for (int i = 0; i < 3 && at < 0; i++) if (!l->ds[i].on) at = i;
  if (at < 0) { at = 0; for (int i = 1; i < 3; i++) if ((int32_t)(l->ds[i].at - l->ds[at].at) < 0) at = i; }
  l->ds[at].on = true; l->ds[at].at = millis(); l->ds[at].stamp = dna_stamp();
  strlcpy(l->ds[at].who, who, sizeof l->ds[at].who);
}
void linkBus(void *ctx, const char *group, const uint8_t *rec, uint32_t n);
void busListen(Link *l) {
  dbg_forget(linkBus, l);
  for (auto &b : l->bw) if (b.on) dbg_listen(linkBus, l, b.group);
}
void busTo(Link *l, const char *group, const char *who) {
  int at = -1;
  for (int i = 0; i < 3 && at < 0; i++) if (l->bw[i].on && !strcmp(l->bw[i].group, group) && !strcmp(l->bw[i].who, who)) at = i;
  for (int i = 0; i < 3 && at < 0; i++) if (!l->bw[i].on) at = i;
  bool evict = at < 0;
  if (evict) { at = 0; for (int i = 1; i < 3; i++) if ((int32_t)(l->bw[i].at - l->bw[at].at) < 0) at = i; }
  l->bw[at].on = true; l->bw[at].at = millis();
  strlcpy(l->bw[at].group, group, sizeof l->bw[at].group); strlcpy(l->bw[at].who, who, sizeof l->bw[at].who);
  if (evict) busListen(l);
}
void linkBus(void *ctx, const char *group, const uint8_t *rec, uint32_t n) {
  Link *l = (Link *)ctx;
  char path[32];
  int pl = snprintf(path, sizeof path, "/~/bus/%s", group);
  bool live = false;
  for (auto x : L) if (x == l) live = true;
  if (!live || !l->up || pl >= (int)sizeof path) return;
  const sd_group *g = sd_find((const uint8_t *)group, strlen(group));
  uint8_t h[40];
  bl_w w;
  bl_w_init(&w, h, sizeof h);
  bl_put_u(&w, BL_MAIN); bl_put_null(&w); bl_put_str(&w, (const uint8_t *)group, strlen(group)); bl_put_u(&w, g ? g->platform : 0);
  if (w.overflow) return;
  for (auto &b : l->bw) {
    if (!b.on || strcmp(b.group, group)) continue;
    char k[34];
    bool signed_ = b.who[0] && dna_key_of(b.who, k, sizeof k);
    if (!b.who[0] || signed_) frameTo(l, l->box, 'o', 0, path, h, (uint32_t)w.len, rec, n, signed_ ? k : nullptr, false, signed_ ? dna_boot() : 0);
    memset(k, 0, sizeof k);
  }
}
void push(Link *l) {
  uint32_t now = millis();
  if (!l->up || !l->box || !l->box[0] || (int32_t)(now - l->pushAt) < 100) return;
  l->pushAt = now;
  if (l->hello) {
    l->hello = false;
    frameTo(l, l->box, 'o', 0, "~", nullptr, 0, nullptr, 0, nullptr, false, dna_boot());
    return;
  }
  for (auto &s : l->bs) {
    if (!s.path[0]) continue;
    if ((int32_t)(now - s.at) > 120000) { s.path[0] = 0; continue; }
    uint32_t g = dna_web_gen(s.path);
    if (!g) { s.path[0] = 0; continue; }
    if (g == s.gen) continue;
    s.gen = g;
    uint8_t *resp = nullptr; uint32_t rn = 0; const char *ct; char hdr[8];
    hdr[0] = 0;
    uint32_t was = epoch;
    char k[34];
    bool signed_ = s.who[0] && dna_key_of(s.who, k, sizeof k);
    int code = dna_http("POST", s.path, ASK, sizeof ASK, "-", s.role, &resp, &rn, &ct, hdr, sizeof hdr);
    if (code < 300 && !sd_refusal(resp, rn) && was == epoch && l->up && (!s.who[0] || signed_))
      frameTo(l, l->box, 'o', 0, s.path, ASK, sizeof ASK, resp, rn, signed_ ? k : nullptr, false, signed_ ? dna_boot() : 0);
    memset(k, 0, sizeof k);
    free(resp);
    return;
  }
  for (auto &d : l->ds) {
    if (d.on && (int32_t)(now - d.at) > 120000) d.on = false;
    if (!d.on || dna_stamp() == d.stamp) continue;
    uint8_t *pk = (uint8_t *)malloc(340);
    if (!pk) return;
    uint32_t n = dna_changed(d.stamp, pk, 340);
    d.stamp = dna_stamp();
    char k[34];
    bool signed_ = d.who[0] && dna_key_of(d.who, k, sizeof k);
    if (!d.who[0] || signed_) frameTo(l, l->box, 'o', 0, "/~/dna", nullptr, 0, pk, n, signed_ ? k : nullptr, false, signed_ ? dna_boot() : 0);
    memset(k, 0, sizeof k);
    free(pk);
    return;
  }
}
int hexv(uint8_t c) { return c >= '0' && c <= '9' ? c - '0' : c >= 'a' && c <= 'f' ? c - 'a' + 10 : -1; }
void exec(Link *l, uint8_t *d, uint32_t n) {
  static char path[41], user[18], role[14], key[34];
  static sd_env e;
  if (sd_env_take(d, n, &e) != SD_OK || e.dir != 'i' || e.ticket || (e.mark && !(e.sig && e.boot))) return refuse(l, 0, "~", SD_BAD_FORMAT);
  bool fits = e.topic_n && e.topic_n <= 40;
  if (fits) { memcpy(path, e.topic, e.topic_n); path[e.topic_n] = 0; } else strcpy(path, "~");
  uint32_t tag = e.tag;
  bool get = e.read;
  const uint8_t *pk = d + e.cut;
  uint32_t pn = n - e.cut;
  strcpy(user, "-"); strcpy(role, "anon"); key[0] = 0;
#if SOTA_UART
  if (l->trust[0] && !e.sig) { strlcpy(user, l->trust, sizeof user); strcpy(role, "admin"); }
#endif
  auto no = [&](const char *p, uint8_t why) { refuse(l, tag, p, why, key[0] ? key : nullptr, e.sig ? &e.count : nullptr); memset(key, 0, sizeof key); };
  if (e.sig) {
    uint8_t sg[16];
    bool ok = true;
    for (int i = 0; i < 16; i++) { int hi = hexv(e.sign[i * 2]), lo = hexv(e.sign[i * 2 + 1]); if (hi < 0 || lo < 0) ok = false; sg[i] = (uint8_t)((hi << 4) | lo); }
    const uint8_t *pp[3] = { (const uint8_t *)"SOTA", d, pk }; size_t pl[3] = { 4, e.sat, pn };
    if (!ok || !dna_key_mac(pp, pl, 3, sg, user, sizeof user, role, sizeof role, key, sizeof key)) { memset(key, 0, sizeof key); return refuse(l, tag, path, SD_BAD_SIGN); }
    if (e.boot && (uint32_t)e.boot != dna_boot()) return no(path, SD_RESTARTED);
    if (uint8_t why = fresh(user, (uint32_t)e.time, (uint32_t)e.count)) return no(path, why);
  }
  if (!fits) return no("~", SD_UNKNOWN_ADDRESS);
  const char *K = key[0] ? key : nullptr;
  const int32_t *C = e.sig ? &e.count : nullptr;
  if (get && pn) return no(path, SD_BAD_FORMAT);
  if (!get && !pn) {
    bool bus = !strncmp(path, "/~/bus/", 7) && path[7];
    char res[40];
    snprintf(res, sizeof res, "@%s", bus ? path + 7 : "");
    bool may = bus ? dna_allowed(role, res, 4) : dna_allowed(role, path, 1);
    if (!may) return no(path, SD_DENIED);
    const char *me = K ? user : "";
    memset(key, 0, sizeof key);
    for (auto &s : l->bs) if (!strcmp(s.path, path) && !strcmp(s.who, me)) s.path[0] = 0;
    if (!strcmp(path, "/~/dna")) for (auto &x : l->ds) if (x.on && !strcmp(x.who, me)) x.on = false;
    if (bus) { for (auto &b : l->bw) if (b.on && !strcmp(b.group, path + 7) && !strcmp(b.who, me)) b.on = false; busListen(l); }
    return;
  }
  if (!get && !strncmp(path, "/~/bus/", 7) && path[7]) {
    char res[40];
    snprintf(res, sizeof res, "@%s", path + 7);
    uint8_t why = !dna_allowed(role, res, 4) ? SD_DENIED : dbg_listen(linkBus, l, path + 7) ? 0 : SD_DEBUG_OFF;
    if (why) return no(path, why);
    busTo(l, path + 7, K ? user : "");
    if (tag) frameTo(l, l->box, 'o', tag, path, d, e.head, nullptr, 0, K, false, K ? dna_boot() : 0, C);
    memset(key, 0, sizeof key);
    return;
  }
  bool clean = path[0] == '/' && !strstr(path, "..") && !strpbrk(path, " \r\n\\");
  bool target = get ? !strncmp(path, "/~/", 3) : (strncmp(path, "/~/", 3) || !strncmp(path, "/~/tp/", 6) || !strcmp(path, "/~/dna"));
  int code;
  uint8_t *resp = nullptr; uint32_t rn = 0;
  uint32_t was = epoch;
  const uint8_t *echo = EMPTY;
  uint32_t en = sizeof EMPTY;
  bl_rec m;
  int hk = get ? 0 : bl_read(pk, pn, &m);
  if (hk > 0 && m.op == BL_MAIN) { echo = pk; en = (uint32_t)hk; }
  if (!clean || !target) code = 404;
  else if (!dna_allowed(role, path, get ? 4 : 1)) code = 403;
  else {
    const char *ctype; char hdr[8];
    hdr[0] = 0;
    code = dna_http(get ? "GET" : "POST", path, get ? nullptr : pk, get ? 0 : pn, user, role, &resp, &rn, &ctype, hdr, sizeof hdr);
  }
  if (was == epoch && l->up) {
    uint8_t why = code < 300 && !get ? sd_refusal(resp, rn) : 0;
    if (code >= 300 || why) refuse(l, tag, path, why ? why : sd_why(code), K, C);
    else {
      if (!frameTo(l, l->box, 'o', tag, path, echo, en, resp, rn, K, get, K ? dna_boot() : 0, C)) refuse(l, tag, path, SD_NO_SPACE, K, C);
      if (!get && !strcmp(path, "/~/dna")) dnaTo(l, K ? user : "");
      else if (!get && strncmp(path, "/~/web/", 7) && strlen(path) < sizeof l->bs[0].path) subTo(l, path, role, K ? user : "");
    }
  }
  memset(key, 0, sizeof key);
  free(resp);
}
struct Parts { const char *user, *sec, *where; size_t ul, sl; };
Parts partsOf(const char *rest) {
  const char *a = strrchr(rest, '@');
  if (!a) return { nullptr, nullptr, rest, 0, 0 };
  const char *c = (const char *)memchr(rest, ':', a - rest);
  return { rest, c ? c + 1 : nullptr, a + 1, (size_t)((c ? c : a) - rest), c ? (size_t)(a - c - 1) : 0 };
}
void forget(Link *l) {
  for (auto &x : q) if (x.l == l) { free(x.d); x.d = nullptr; x.l = nullptr; }
  dbg_forget(linkBus, l);
  for (auto &x : L) if (x == l) x = nullptr;
  if (l->addr) { memset(l->addr, 0, strlen(l->addr)); free(l->addr); }
  free(l);
  epoch++;
}
void lower(Link *l) {
  if (!l->self || !l->cls) return;
  for (auto &x : q) if (x.l == l) { free(x.d); x.d = nullptr; x.l = nullptr; }
  dbg_forget(linkBus, l);
  if (l->cls->drop) l->cls->drop(l->self, dna_api());
  memset(l->self, 0, l->cls->size);
  free(l->self);
  l->self = nullptr; l->cls = nullptr; l->up = false; l->err = -6;
  epoch++;
}
void raise(Link *l) {
  if (l->self || !l->addr) return;
  const sd_class *c = dna_link_lib(l->scheme);
  if (!c) { l->err = -6; return; }
  void *self = calloc(1, c->size ? c->size : 4);
  if (!self) { l->err = -5; return; }
  Parts p = partsOf(l->addr + strlen(l->scheme) + 1);
  const char *v[3] = { p.where, p.user, p.sec }; size_t n[3] = { strlen(p.where), p.ul, p.sl };
  int e = SD_OK;
  for (int s = 2; s >= 0 && !e && c->set; s--) {
    bl_val x; x.type = BL_STR; x.v.s.p = (const uint8_t *)(v[s] ? v[s] : ""); x.v.s.n = (uint32_t)n[s];
    if ((uint32_t)s < c->ncfg) e = c->set(self, dna_api(), (uint32_t)s, &x); else if (n[s]) e = SD_BAD_SLOT;
  }
  if (!e && c->make) e = c->make(self, dna_api());
  if (e) { free(self); l->err = -7; return; }
  l->cls = c; l->self = self; l->err = 0; l->up = false; l->hello = false;
  dna_name(l->own, sizeof l->own); l->box = l->own;
}
}

int link_addr_set(uint32_t j, const char *addr, uint32_t n) {
  if (j >= (uint32_t)LINK_N) return SD_BAD_SLOT;
  Link *old = at((int)j);
  if (!n) { if (old) { lower(old); forget(old); } return SD_OK; }
  uint32_t sn = 0;
  while (sn < n && sn < 8 && ((addr[sn] >= 'a' && addr[sn] <= 'z') || (addr[sn] >= '0' && addr[sn] <= '9'))) sn++;
  if (!sn || sn > 7 || sn + 1 >= n || addr[sn] != ':' || n >= SD_LINK_ADDR) return SD_BAD_FORMAT;
  for (uint32_t i = 0; i < n; i++) if ((uint8_t)addr[i] <= ' ' || addr[i] == 127) return SD_BAD_FORMAT;
  char *a = (char *)malloc(SD_LINK_ADDR);
  if (!a) return SD_NO_SPACE;
  memcpy(a, addr, n); a[n] = 0;
  Parts p = partsOf(a + sn + 1);
  if (!p.where[0]) { free(a); return SD_BAD_FORMAT; }
  if (p.sl == 1 && p.sec[0] == '*') {
    Parts o = old ? partsOf(old->addr + strlen(old->scheme) + 1) : Parts{ nullptr, nullptr, "", 0, 0 };
    size_t head = (size_t)(p.sec - a), tail = strlen(p.where) + 1;
    if (head + o.sl + 1 + tail > SD_LINK_ADDR) { free(a); return SD_BAD_FORMAT; }
    memmove(a + head + o.sl + 1, p.where, tail);
    if (o.sl) memcpy(a + head, o.sec, o.sl);
    a[head + o.sl] = '@';
  }
  if (old && !strcmp(old->addr, a)) { free(a); return SD_OK; }
  Link *l = old;
  for (auto &x : L) if (!l && !x && (x = (Link *)calloc(1, sizeof(Link)))) l = x;
  if (!l) { free(a); return SD_NO_SPACE; }
  if (old) { lower(old); memset(old->addr, 0, strlen(old->addr)); free(old->addr); memset(old->bs, 0, sizeof old->bs); memset(old->ds, 0, sizeof old->ds); memset(old->bw, 0, sizeof old->bw); epoch++; }
  char *fit = (char *)realloc(a, strlen(a) + 1);
  l->addr = fit ? fit : a; l->slot = (int8_t)j; l->send = nullptr; l->up = false;
  memcpy(l->scheme, l->addr, sn); l->scheme[sn] = 0;
  raise(l);
  return SD_OK;
}
int link_addr_put(uint32_t j, const bl_val *v) {
  if (v->type == BL_NULL) return link_addr_set(j, "", 0);
  if (v->type != BL_STR && v->type != BL_BYTES) return SD_BAD_FORMAT;
  const uint8_t *p = v->v.s.p;
  uint32_t n = v->v.s.n;
  if (!n || p[0] < BL_MAIN || p[0] > BL_CLASS) return v->type == BL_STR ? link_addr_set(j, (const char *)p, n) : SD_BAD_FORMAT;
  bl_rec r; bl_it it; bl_val x; uint32_t sl;
  int used = bl_read(p, n, &r);
  if (used <= 0 || (uint32_t)used != n || r.op != BL_CLASS || r.a != CL_ADDR) return SD_BAD_FORMAT;
  const uint8_t *f[4] = { nullptr, nullptr, nullptr, nullptr };
  uint32_t fl[4] = { 0, 0, 0, 0 };
  bl_items(&r, &it);
  while (bl_next_pair(&it, &sl, &x)) { if (sl > 3 || x.type != BL_STR) return SD_BAD_FORMAT; f[sl] = x.v.s.p; fl[sl] = x.v.s.n; }
  if (!fl[0] || !fl[3] || memchr(f[1] ? f[1] : p, ':', fl[1]) || memchr(f[3], '@', fl[3])) return SD_BAD_FORMAT;
  if (fl[0] + fl[1] + fl[2] + fl[3] + 3 >= SD_LINK_ADDR) return SD_BAD_FORMAT;
  char a[SD_LINK_ADDR];
  uint32_t k = 0;
  memcpy(a + k, f[0], fl[0]); k += fl[0]; a[k++] = ':';
  if (fl[1] || fl[2]) { if (fl[1]) { memcpy(a + k, f[1], fl[1]); k += fl[1]; } if (fl[2]) { a[k++] = ':'; memcpy(a + k, f[2], fl[2]); k += fl[2]; } a[k++] = '@'; }
  memcpy(a + k, f[3], fl[3]); k += fl[3];
  int e = link_addr_set(j, a, k);
  memset(a, 0, sizeof a);
  return e;
}
const uint8_t *link_addr_get(uint32_t j, bool reader, uint32_t *n) {
  static uint8_t shown[SD_LINK_ADDR + 16];
  memset(shown, 0, sizeof shown);
  *n = 0;
  Link *l = j < (uint32_t)LINK_N ? at((int)j) : nullptr;
  if (!l) return shown;
  Parts p = partsOf(l->addr + strlen(l->scheme) + 1);
  bl_w w; bl_w_init(&w, shown, sizeof shown);
  bl_put_u(&w, BL_CLASS); bl_put_u(&w, CL_ADDR); bl_put_u(&w, 2u + (p.ul ? 1u : 0u) + (p.sec ? 1u : 0u));
  bl_put_u(&w, 0); bl_put_str(&w, (const uint8_t *)l->scheme, strlen(l->scheme));
  if (p.ul) { bl_put_u(&w, 1); bl_put_str(&w, (const uint8_t *)p.user, (uint32_t)p.ul); }
  if (p.sec) { bl_put_u(&w, 2); if (reader) bl_put_str(&w, (const uint8_t *)"*", 1); else bl_put_str(&w, (const uint8_t *)p.sec, (uint32_t)p.sl); }
  bl_put_u(&w, 3); bl_put_str(&w, (const uint8_t *)p.where, strlen(p.where));
  *n = w.overflow ? 0 : (uint32_t)w.len;
  return shown;
}
void link_libs(bool up) { for (auto l : L) if (l && l->addr) { if (up) raise(l); else lower(l); } }
bool link_uses(const sd_class *c) { for (auto l : L) if (l && l->cls && (!c || l->cls == c)) return true; return false; }
void link_recs(bl_w *w) {
  for (int j = 0; j < LINK_N; j++) {
    Link *l = at(j);
    if (!l) continue;
    bl_val v; v.type = BL_INT; v.v.i = l->err;
    if (l->self && l->cls->get && !l->cls->get(l->self, dna_api(), 3, &v) && v.type != BL_INT) v.v.i = 0;
    Parts p = partsOf(l->addr + strlen(l->scheme) + 1);
    bl_put_u(w, BL_CLASS); bl_put_u(w, CL_PROTO); bl_put_u(w, p.ul ? 5u : 4u);
    bl_put_u(w, 0); bl_put_int(w, (int32_t)(SD_CONF + SD_CONF_LINK + j));
    bl_put_u(w, 1); bl_put_int(w, v.v.i);
    bl_put_u(w, 2); bl_put_str(w, (const uint8_t *)l->scheme, strlen(l->scheme));
    if (p.ul) { bl_put_u(w, 3); bl_put_str(w, (const uint8_t *)p.user, (uint32_t)p.ul); }
    bl_put_u(w, 4); bl_put_str(w, (const uint8_t *)p.where, strlen(p.where));
  }
}

bool link_add(void *self, const char *scheme, const char *box, link_send_t send) {
  Link *l = of(self);
  for (auto &x : L) if (!l && !x && (x = (Link *)calloc(1, sizeof(Link)))) l = x;
  if (!l) return false;
  bool up = l->self == self && l->up;
  memset(l, 0, sizeof *l);
  l->self = self; l->send = send; l->up = up; l->hello = up; l->slot = -1;
  strlcpy(l->scheme, scheme ? scheme : "", sizeof l->scheme);
  if (box) l->box = box; else { dna_name(l->own, sizeof l->own); l->box = l->own; }
  return true;
}
#if SOTA_UART
void link_trust(void *self, const char *user) {
  Link *l = of(self);
  if (l && !l->addr) strlcpy(l->trust, user, sizeof l->trust);
}
#endif
void link_api_in(void *self, const uint8_t *frame, uint32_t n) { link_in(self, frame, n); }
void link_api_state(void *self, int32_t up) { link_up(self, up != 0); }
void link_rename() {
  for (auto l : L) {
    if (!l || l->box != l->own) continue;
    dna_name(l->own, sizeof l->own);
#if SOTA_UART
    if (!l->cls) continue;
#endif
    l->up = false;
    if (l->cls) sd_call(l->cls, l->self, 1, nullptr);
  }
}
void link_drop(void *self) {
  Link *l = of(self);
  if (l && !l->addr) forget(l);
}
void link_up(void *self, bool up) {
  Link *l = of(self);
  if (!l) return;
  if (up && !l->up) l->hello = true;
  if (up && l->cls) dna_name(l->own, sizeof l->own);
  if (!up) { dbg_forget(linkBus, l); memset(l->bw, 0, sizeof l->bw); }
  l->up = up;
}
void link_in(void *self, const uint8_t *d, uint32_t n) {
  Link *l = of(self);
  int at = -1;
  for (int i = 0; i < LINK_Q && at < 0; i++) if (!q[i].d) at = i;
  if (!l || at < 0 || !n || !(q[at].d = (uint8_t *)malloc(n))) return;
  memcpy(q[at].d, d, n); q[at].n = n; q[at].l = l;
}
#if SOTA_UART
bool link_room() { for (auto &x : q) if (!x.d) return true; return false; }
#endif
void link_pump() {
  secs();
  for (auto l : L) if (l && l->self && l->cls && l->cls->loop) l->cls->loop(l->self, dna_api());
  for (auto &x : q) {
    if (!x.d) continue;
    uint8_t *d = x.d; uint32_t n = x.n; Link *l = x.l;
    x.d = nullptr; x.l = nullptr;
    if (l && l->up) exec(l, d, n);
    free(d);
    return;
  }
  for (auto l : L) if (l) push(l);
}
bool link_send(const char *scheme, const char *box, const char *path, const uint8_t *pk, uint32_t n, const char *key) {
  for (auto l : L) {
    if (!l || !l->up || strcmp(l->scheme, scheme)) continue;
    return frameTo(l, box, 'i', 0, path, nullptr, 0, pk, n, key && *key ? key : nullptr);
  }
  return false;
}
