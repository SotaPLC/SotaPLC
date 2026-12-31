// Course of an update.
#pragma once
#include <stdio.h>
#include "update_logic.h"

enum { UR_CHECK = 1, UR_UPDATE = 2 };
#define UR_DONE 1
enum { UR_S_NEW = 6, UR_S_FRESH = 7, UR_S_FAILED = 8 };
#ifndef PL_TLS
#define PL_TLS 0
#endif
#define UR_REPO_MAX 150u
#define UR_ITEM_TRIES 2
#define UR_ITEM_PAUSE 3000u
#define UR_BOOT_ROUNDS 6
#define UR_BOOT_PAUSE 10000u
#define UR_BOOT_MAX 3
#ifndef UR_SLICE
#define UR_SLICE 20u
#endif

typedef struct {
    void *u;
    const char *board;
    uint32_t fw_max;
    ul_have have;
    void *(*alloc)(void *u, uint32_t n);
    void (*release)(void *u, void *p);
    int (*get_mem)(void *u, const char *url, uint8_t *buf, uint32_t cap, uint32_t *len);
    int (*get_fw)(void *u, const char *url, const ul_entry *e);
    int (*get_doc)(void *u, const char *url, const ul_entry *e);
    int (*step)(void *u);
    int (*put_part)(void *u, uint32_t id, uint8_t *f, uint32_t n, uint32_t sum);
    int (*put_page)(void *u, const char *name, uint32_t nn, const uint8_t *b, uint32_t n);
    int (*mark)(void *u, const char *repo, const char *ver, int stage, int tries);
    void (*restart)(void *u);
    uint32_t (*now)(void *u);
    uint32_t (*crc)(const uint8_t *p, uint32_t n);
} ur_env;

enum { UR_P_IDLE, UR_P_DESC_GO, UR_P_DESC, UR_P_WIDE, UR_P_COUNT, UR_P_PICK, UR_P_ITEM_GO, UR_P_ITEM, UR_P_WAIT, UR_P_BOOT };

typedef struct {
    char avail[24];
    uint8_t busy, step;
    uint32_t left, all, skip, result;
    uint16_t error;
    uint8_t mode, phase, after, tries, resumed, marked, rounds, boots, wide, toolong, notls;
    uint16_t last;
    int ustep;
    uint32_t at, idx, len, since, pause, taken, rat;
    char *repos;
    char repo[UR_REPO_MAX + 1];
    char url[UR_REPO_MAX + 64];
    uint8_t *rel, *item, *take;
    ul_rel r;
    ul_entry e;
} ur_run;

static inline int ur_transient(int code) { return code == 502 || code == 503 || code == 504; }

static inline int ur_next_repo(ur_run *s) {
    const char *t = s->repos;
    while (t && t[s->rat]) {
        const char *p = t + s->rat, *nl = strchr(p, '\n');
        uint32_t n = nl ? (uint32_t)(nl - p) : (uint32_t)strlen(p);
        s->rat += n + (nl ? 1u : 0u);
        while (n && (p[n - 1] == '\r' || p[n - 1] == ' ' || p[n - 1] == '/')) n--;
        if (!PL_TLS && n > 8 && !memcmp(p, "https://", 8)) { s->notls = 1; continue; }
        if (n < 8 || (memcmp(p, "http://", 7) && !(n > 8 && !memcmp(p, "https://", 8)))) continue;
        if (n > UR_REPO_MAX) { s->toolong = 1; continue; }
        memcpy(s->repo, p, n);
        s->repo[n] = 0;
        return 1;
    }
    return 0;
}

static inline void ur_free(ur_run *s, const ur_env *env) {
    env->release(env->u, s->rel); env->release(env->u, s->item); env->release(env->u, s->repos); env->release(env->u, s->take);
    s->rel = s->item = s->take = 0;
    s->repos = 0;
}
static inline int ur_finish(ur_run *s, const ur_env *env, int code, uint32_t result) {
    ur_free(s, env);
    if (s->marked) env->mark(env->u, 0, 0, 0, 0);
    s->marked = 0;
    s->resumed = 0; s->boots = 0;
    s->busy = 0; s->phase = UR_P_IDLE;
    s->step = code ? UR_S_FAILED : s->mode == UR_CHECK && result ? UR_S_NEW : UR_S_FRESH;
    if (!code && s->mode == UR_CHECK) s->left = s->all;
    s->error = (uint16_t)code;
    s->result = code ? 0 : result;
    return code ? code : UR_DONE;
}
static inline void ur_stop(ur_run *s, const ur_env *env) { ur_free(s, env); s->busy = 0; s->phase = UR_P_IDLE; }

static inline int ur_start(ur_run *s, const ur_env *env, int mode, const char *repos, uint32_t n) {
    uint8_t resumed = s->resumed, marked = s->marked, boots = s->boots;
    memset(s, 0, sizeof *s);
    s->resumed = resumed; s->marked = marked; s->boots = boots;
    s->repos = (char *)env->alloc(env->u, n + 1);
    if (!s->repos) { s->error = 503; s->step = UR_S_FAILED; return 503; }
    memcpy(s->repos, repos, n);
    s->repos[n] = 0;
    if (!ur_next_repo(s)) {
        int code = s->toolong ? 400 : s->notls ? 501 : 428;
        ur_free(s, env);
        s->error = (uint16_t)code;
        s->step = UR_S_FAILED;
        return code;
    }
    s->mode = (uint8_t)mode;
    s->busy = 1; s->step = 1; s->phase = UR_P_DESC_GO;
    return 0;
}

static inline int ur_boot(ur_run *s, const ur_env *env, const char *repo, const char *ver, int stage, int tries) {
    int code = stage == 1 && strcmp(ver, env->have.ver ? env->have.ver : "") ? 417 : tries >= UR_BOOT_MAX ? 508 : 0;
    char v[sizeof s->avail];
    snprintf(v, sizeof v, "%s", ver);
    memset(s, 0, sizeof *s);
    if (!code) {
        s->resumed = 1; s->boots = (uint8_t)(tries + 1);
        code = ur_start(s, env, UR_UPDATE, repo, (uint32_t)strlen(repo));
        if (!code) {
            s->marked = 1;
            if (!env->mark(env->u, s->repo, v, 0, tries + 1)) return ur_finish(s, env, 507, 0);
            return 0;
        }
    }
    s->marked = 1;
    return ur_finish(s, env, code, 0);
}

static inline void ur_peek(ur_run *s, int stage) { if (!s->busy) s->step = (uint8_t)(stage ? UL_FW : 1); }

static inline void ur_wait(ur_run *s, const ur_env *env, uint32_t ms, uint8_t after) {
    s->since = env->now(env->u); s->pause = ms; s->after = after; s->phase = UR_P_WAIT;
}
static inline int ur_desc_fail(ur_run *s, const ur_env *env, int code) {
    s->last = (uint16_t)code;
    if (ur_next_repo(s)) { s->phase = UR_P_DESC_GO; return 0; }
    if (s->resumed && ur_transient(code) && s->rounds < UR_BOOT_ROUNDS) {
        s->rounds++; s->rat = 0;
        ur_next_repo(s);
        ur_wait(s, env, UR_BOOT_PAUSE, UR_P_DESC_GO);
        return 0;
    }
    return ur_finish(s, env, code, 0);
}
static inline int ur_item_fail(ur_run *s, const ur_env *env, int code) {
    env->release(env->u, s->item);
    s->item = 0;
    if (ur_transient(code) && s->tries < UR_ITEM_TRIES) { s->tries++; ur_wait(s, env, UR_ITEM_PAUSE, UR_P_ITEM_GO); return 0; }
    return ur_finish(s, env, code, 0);
}
static inline int ur_ok(int code) { return code == 200 || code == 201 || code == 204; }

static inline int ur_opened(ur_run *s, const ur_env *env) {
    static const uint16_t WHY[] = { 0, 422, 413, 422, 412, 424, 413 };
    int code = ul_open(s->rel, s->len, env->board, env->fw_max, &s->r);
    if (code != UL_OK) return ur_desc_fail(s, env, WHY[code]);
    uint32_t n = s->r.ver.n < sizeof s->avail ? s->r.ver.n : (uint32_t)sizeof s->avail - 1;
    memcpy(s->avail, s->r.ver.p, n);
    s->avail[n] = 0;
    env->release(env->u, s->take);
    if (!(s->take = (uint8_t *)env->alloc(env->u, s->r.count / 8 + 1))) return ur_finish(s, env, 503, 0);
    memset(s->take, 0, s->r.count / 8 + 1);
    s->wide = 0; s->all = s->skip = 0;
    s->at = 0; s->idx = 0;
    s->phase = UR_P_WIDE;
    return 0;
}
static inline int ur_counted(ur_run *s, const ur_env *env) {
    if (s->mode == UR_CHECK) return ur_finish(s, env, 0, s->all);
    if (!s->all) return ur_finish(s, env, 0, 0);
    if (!env->mark(env->u, s->repo, s->avail, 0, s->boots)) return ur_finish(s, env, 507, 0);
    s->marked = 1;
    s->left = s->all; s->taken = 0;
    s->ustep = UL_FW; s->at = 0; s->idx = 0;
    s->phase = UR_P_PICK;
    return 0;
}

static inline int ur_taken(ur_run *s) { s->taken++; if (s->left) s->left--; s->phase = UR_P_PICK; return 0; }

static inline int ur_step(ur_run *s, const ur_env *env) {
    int code;
    for (;;) switch (s->phase) {
    case UR_P_DESC_GO:
        s->step = 1;
        if (!s->rel && !(s->rel = (uint8_t *)env->alloc(env->u, UL_REL_MAX))) return ur_finish(s, env, 503, 0);
        snprintf(s->url, sizeof s->url, "%s/release/%s.rel", s->repo, env->board);
        code = env->get_mem(env->u, s->url, s->rel, UL_REL_MAX, &s->len);
        if (code) { if ((code = ur_desc_fail(s, env, code))) return code; break; }
        s->phase = UR_P_DESC;
        return 0;
    case UR_P_DESC:
        code = env->step(env->u);
        if (!code) return 0;
        code = ur_ok(code) ? ur_opened(s, env) : ur_desc_fail(s, env, code);
        if (code) return code;
        break;
    case UR_P_WIDE: {
        uint32_t t0 = env->now(env->u);
        while (!s->wide && ul_each(&s->r, &s->at, &s->e)) {
            if (!ul_is_mark(&s->e)) continue;
            if (env->have.under(env->have.u, s->e.name.p, s->e.name.n)) s->wide = 1;
            else if ((uint32_t)(env->now(env->u) - t0) >= UR_SLICE) return 0;
        }
        s->at = 0; s->idx = 0;
        s->phase = UR_P_COUNT;
        break;
    }
    case UR_P_COUNT: {
        uint32_t t0 = env->now(env->u);
        while (ul_each(&s->r, &s->at, &s->e)) {
            int want = ul_want(&s->r, &s->e, &env->have, s->wide);
            if (want == UL_TAKE) { s->all++; s->take[s->idx >> 3] |= (uint8_t)(1u << (s->idx & 7)); }
            s->skip += want == UL_SKIP;
            s->idx++;
            if ((uint32_t)(env->now(env->u) - t0) >= UR_SLICE) return 0;
        }
        if ((code = ur_counted(s, env))) return code;
        break;
    }
    case UR_P_PICK: {
        int found = 0;
        while (s->ustep >= UL_FW && s->ustep <= UL_PAGE && !found) {
            if (!ul_each(&s->r, &s->at, &s->e)) { s->ustep++; s->at = 0; s->idx = 0; continue; }
            found = s->e.what == s->ustep && (s->take[s->idx >> 3] >> (s->idx & 7) & 1);
            s->idx++;
        }
        if (!found) return ur_finish(s, env, 0, s->taken);
        s->step = s->e.what; s->tries = 0;
        s->phase = UR_P_ITEM_GO;
        break;
    }
    case UR_P_ITEM_GO: {
        size_t n = strlen(s->repo);
        memcpy(s->url, s->repo, n);
        s->url[n] = '/';
        ul_obj(&s->e, s->url + n + 1, (uint32_t)(sizeof s->url - n - 1));
        if (s->e.what == UL_FW) code = env->get_fw(env->u, s->url, &s->e);
        else if (s->e.what == UL_DOC) code = env->get_doc(env->u, s->url, &s->e);
        else {
            if (!(s->item = (uint8_t *)env->alloc(env->u, s->e.size))) return ur_finish(s, env, 503, 0);
            code = env->get_mem(env->u, s->url, s->item, s->e.size, &s->len);
        }
        if (code) { if ((code = ur_item_fail(s, env, code))) return code; break; }
        s->phase = UR_P_ITEM;
        return 0;
    }
    case UR_P_ITEM:
        code = env->step(env->u);
        if (!code) return 0;
        if (!ur_ok(code)) { if ((code = ur_item_fail(s, env, code))) return code; break; }
        if (s->e.what == UL_FW) {
            env->mark(env->u, s->repo, s->avail, 1, 0);
            s->phase = UR_P_BOOT;
            env->restart(env->u);
            return 0;
        }
        if (s->e.what != UL_DOC) {
            if (s->len != s->e.size || env->crc(s->item, s->len) != s->e.sum) code = 400;
            else if (s->e.what == UL_PART) { code = env->put_part(env->u, s->e.id, s->item, s->len, s->e.sum); }
            else { ul_str name = ul_page_name(&s->e); code = env->put_page(env->u, name.p, name.n, s->item, s->len); }
            if (!ur_ok(code)) { if ((code = ur_item_fail(s, env, code))) return code; break; }
            env->release(env->u, s->item);
            s->item = 0;
        }
        ur_taken(s);
        break;
    case UR_P_WAIT:
        if ((uint32_t)(env->now(env->u) - s->since) < s->pause) return 0;
        s->phase = s->after;
        break;
    default:
        return 0;
    }
}
