// Own password and picture: the point of the users node.
extern "C" {
#include "files.h"
}
#include "own_logic.h"

static const uint8_t *reqBody;
static uint32_t reqBodyLen;

static struct { char name[17]; bool known; int32_t mark; } avaMem[12];
static uint8_t avaNext;
static void avaForget(const char *name) { for (auto &a : avaMem) if (!strcmp(a.name, name)) a.known = false; }
static int32_t avaMark(const char *name) {
  for (auto &a : avaMem) if (a.known && !strcmp(a.name, name)) return a.mark;
  uint8_t *b = (uint8_t *)malloc(PL_AVA_MAX);
  if (!b) return 0;
  int32_t mark = pl_ava_mark(b, fl_ava_read(name, b, PL_AVA_MAX));
  free(b);
  auto &a = avaMem[avaNext++ % (sizeof avaMem / sizeof *avaMem)];
  strlcpy(a.name, name, sizeof a.name);
  a.mark = mark; a.known = true;
  return mark;
}
static bool reqMan() { return reqActive && au_active() && reqUser[0] && reqUser[0] != '-' && reqUser[0] != '~'; }
static int32_t webAva() { return reqMan() ? avaMark(reqUser) : 0; }

static bool avaPut(const char *name, const uint8_t *p, uint32_t n) {
  if (!fl_ava_put(name, n ? p : nullptr, n)) return false;
  avaForget(name);
  for (int i = 0; i < SD_MAX_GROUPS; i++) {
    sd_group *g = sd_at(i);
    for (uint32_t k = 1; g && k < g->n; k++) if (SD_REC(g, k)->kind == SD_NODE && SD_REC(g, k)->cls == &WEB_CLASS) ((web_t *)SD_REC(g, k)->self)->gen++;
  }
  return true;
}
static void avaDel(const char *name) { avaPut(name, nullptr, 0); }

static int usersOwn(const bl_val *me) {
  char was[128];
  if (!reqMan() || !au_user_line(reqUser, was, sizeof was)) return 1;
  bool bytes = me->type == BL_STR || me->type == BL_BYTES;
  pl_own o;
  int ev = bytes && pl_own_read(me->v.s.p, me->v.s.n, &o) && (!o.ava_on || !o.ava_n || pl_ava_ok(o.ava, o.ava_n)) ? 0 : 2;
  if (!ev && o.pass_on) {
    char role[16];
    uint32_t salt[2] = { ESP.random(), ESP.random() };
    if (au_held(lockUntil, millis())) ev = 2;
    else if (!au_login(reqUser, o.old, role, sizeof role)) { lockUntil = millis() + 1000; ev = 2; }
    else if (strlen(o.pass) < 6) ev = 2;
    else if (o.ava_on && !avaPut(reqUser, o.ava, o.ava_n)) ev = 1;
    else {
      o.ava_on = 0;
      int e = au_user_set(reqUser, role, o.pass, (const uint8_t *)salt);
      ev = e == SD_BAD_SLOT ? 2 : e != SD_OK ? 1 : 0;
      if (!ev && !sotaSave()) {
        const char *out = strrchr(was, ' ') + 1;
        ev = 1; au_user_raw(was);
        if (strlen(out) == 8) au_logout(reqUser, strtoul(out, nullptr, 16));
      }
      if (!ev && dnaKeep) dna_keep_cookie(reqUser, reqCookie, sizeof reqCookie);
    }
  }
  if (!ev && o.ava_on && !avaPut(reqUser, o.ava, o.ava_n)) ev = 1;
  memset(&o, 0, sizeof o); memset(was, 0, sizeof was);
  if (bytes && reqBody && me->v.s.p >= reqBody && me->v.s.p + me->v.s.n <= reqBody + reqBodyLen) memset((void *)me->v.s.p, 0, me->v.s.n);
  return ev;
}

static int avaGet(const char *name, uint8_t **resp, uint32_t *respLen, const char **ctype, char *hdr, size_t hcap) {
  uint8_t *b = (uint8_t *)malloc(PL_AVA_MAX);
  if (!b) return 507;
  uint32_t n = fl_ava_read(name, b, PL_AVA_MAX);
  const char *type = pl_ava_type(b, n);
  if (!type) { free(b); return 404; }
  *resp = b; *respLen = n; *ctype = type;
  strlcpy(hdr, "Cache-Control: max-age=31536000, immutable\r\n", hcap);
  return 200;
}
int dna_ava_may(const char *url, const char *role) {
  char name[17];
  if (!pl_ava_url(url, name)) return -1;
  return !au_active() || !au_has_users() || strcmp(role, "anon") != 0;
}
