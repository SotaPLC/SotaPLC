// Access rights, users, password hashes and session tokens.
#include "auth.h"
#include "sha256.h"
#include <stdio.h>
#include <string.h>

typedef struct { char tree[AU_TREE_MAX]; char users[AU_USERS_MAX]; char asks[AU_ASKS_MAX]; uint8_t *out[3]; uint8_t self; } roles_t;
static uint8_t KEY[32];

void au_key(const uint8_t key[32]) { memcpy(KEY, key, 32); }

static void hex(const uint8_t *p, int n, char *out) {
    static const char H[] = "0123456789abcdef";
    for (int i = 0; i < n; i++) { out[2 * i] = H[p[i] >> 4]; out[2 * i + 1] = H[p[i] & 15]; }
    out[2 * n] = 0;
}

static int same(const char *a, const char *b) {
    size_t n = strlen(a);
    unsigned d = (unsigned)(n ^ strlen(b));
    for (size_t i = 0; i < n && b[i]; i++) d |= (unsigned)(a[i] ^ b[i]);
    return d == 0;
}

static roles_t *roles(void) {
    roles_t *first = 0;
    for (int k = 0; k < SD_MAX_GROUPS; k++) {
        sd_group *g = sd_at(k);
        if (!g) continue;
        for (uint32_t i = 1; i < g->n; i++) {
            if (SD_REC(g, i)->kind != SD_NODE || SD_REC(g, i)->cls != &AU_ROLES) continue;
            roles_t *r = (roles_t *)SD_REC(g, i)->self;
            if (r->users[0]) return r;
            if (!first) first = r;
        }
    }
    return first;
}
void *au_self(void) { return roles(); }

int au_active(void) { return roles() != 0; }

int au_name_ok(const char *s, uint32_t max) {
    uint32_t n = 0;
    if (s[0] == '-') return 0;
    for (; s[n]; n++)
        if (n >= max || !((s[n] >= 'a' && s[n] <= 'z') || (s[n] >= '0' && s[n] <= '9') || s[n] == '_' || s[n] == '-')) return 0;
    return n > 0;
}

static int branch(const char *tree, const char *key, const char *role) {
    size_t kl = strlen(key), rl = strlen(role);
    for (const char *p = tree; *p;) {
        const char *e = strchr(p, '\n');
        if (!e) e = p + strlen(p);
        if ((size_t)(e - p) > kl && !strncmp(p, key, kl) && p[kl] == ' ') {
            int any = 0;
            for (const char *t = p + kl; t < e;) {
                while (t < e && *t == ' ') t++;
                const char *c = t;
                while (c < e && *c != ':' && *c != ' ') c++;
                if (c < e && *c == ':' && c + 1 < e && c[1] >= '0' && c[1] <= '7') {
                    if ((size_t)(c - t) == rl && !strncmp(t, role, rl)) return c[1] - '0';
                    if (c - t == 1 && *t == '*') any = c[1] - '0';
                }
                t = c;
                while (t < e && *t != ' ') t++;
            }
            return any;
        }
        p = *e ? e + 1 : e;
    }
    return -1;
}

int au_perm(const char *role, const char *res) {
    roles_t *r = roles();
    if (!r || !strcmp(role, "admin")) return 7;
    char key[160];
    snprintf(key, sizeof key, "%s", res);
    size_t n = strlen(key);
    if (n > 1 && key[n - 1] == '/') key[n - 1] = 0;
    for (;;) {
        int p = branch(r->tree, key, role);
        if (p >= 0) return p;
        if (key[0] == '@') { if (!key[1]) return 0; key[1] = 0; continue; }
        if (!strcmp(key, "/") || !strcmp(key, "/~")) return 0;
        char *s = strrchr(key, '/');
        if (!s) return 0;
        if (s == key) key[1] = 0; else *s = 0;
    }
}

int au_perm_of(const char *user, const char *role, const char *res) {
    if (res[0] == '@' && res[1] == 'u' && res[2] == '-' && au_name_ok(user, 16) && !strcmp(res + 3, user)) return 7;
    return au_perm(role, res);
}

int au_far_own(const char *user, const uint8_t *name, uint32_t len) {
    uint32_t u = (uint32_t)strlen(user);
    if (!au_name_ok(user, 16) || len < u + 4 || memcmp(name, "f-", 2) || memcmp(name + 2, user, u) || name[2 + u] != '-') return 0;
    for (uint32_t i = u + 3; i < len; i++) if (name[i] < '0' || name[i] > '9') return 0;
    return 1;
}
int au_far_may(const char *user, const bl_val *group, const uint8_t *rest, uint32_t n) {
    if (group->type != BL_STR || !au_far_own(user, group->v.s.p, group->v.s.n)) return 0;
    while (n) {
        bl_rec r;
        bl_it it;
        uint32_t slot;
        bl_val v;
        int used = bl_read(rest, n, &r);
        if (used < 0) return 0;
        if (!used) break;
        if (r.op == BL_MAIN && (r.v1.type != BL_NULL || (r.v2.type != BL_NULL && (r.v2.type != BL_STR || !au_far_own(user, r.v2.v.s.p, r.v2.v.s.n))))) return 0;
        if (r.op == BL_CLASS && au_sys_class(r.a)) return 0;
        if (r.op == BL_CHANGE && !r.a) {
            bl_items(&r, &it);
            while (bl_next_pair(&it, &slot, &v)) if (slot == SD_CONF_PINS || slot == SD_CONF_MEM || slot == SD_CONF_HOME) return 0;
        }
        rest += used; n -= (uint32_t)used;
    }
    return 1;
}
int au_far_node(const char *user, const bl_rec *r) {
    bl_it it;
    uint32_t slot;
    bl_val v;
    int name = 0, addr = 0;
    bl_items(r, &it);
    while (bl_next_pair(&it, &slot, &v)) {
        if (slot == 0) name = v.type == BL_STR && au_far_own(user, v.v.s.p, v.v.s.n);
        if (slot == 1) addr = v.type == BL_STR && v.v.s.n > 0;
    }
    return name && addr;
}
int au_far_node_change(const bl_rec *r) {
    bl_it it;
    uint32_t slot;
    bl_val v;
    bl_items(r, &it);
    while (bl_next_pair(&it, &slot, &v)) if (slot == 0 || (slot == 1 && !(v.type == BL_STR && v.v.s.n > 0))) return 1;
    return 0;
}
int au_sp_ok(const uint8_t *p, uint32_t n) {
    if (!n || p[0] == '{') return 1;
    if (p[0] != BL_MAIN) return 0;
    while (n) {
        bl_rec r;
        int used = bl_read(p, n, &r);
        if (used <= 0) return 0;
        if (!(r.op == BL_MAIN ? r.v1.type == BL_NULL : r.op == BL_CLASS && (r.a == CL_LAYER || r.a == CL_LAYER_TWO))) return 0;
        p += used; n -= (uint32_t)used;
    }
    return 1;
}
int au_sys_class(uint32_t id) {
    static const uint8_t sys[] = { CL_WIFI, CL_FS, CL_ROLES, CL_LOGIN, CL_WEB, CL_USERS, CL_APPS, CL_TELEPORT, CL_ESP8266, CL_DEVICES, CL_LOADER, CL_LLM, CL_RTC, CL_SERVICE, CL_RESOURCE, CL_AGENT, CL_GIT, CL_ZBPRESENCE, CL_ZBMOTION, CL_ZBRELAY };
    id = sd_class_now(id);
    for (uint32_t i = 0; i < sizeof sys; i++) if (sys[i] == id) return 1;
    return 0;
}

static const char *user_line(const char *users, const char *name, const char **end) {
    size_t nl = strlen(name);
    for (const char *p = users; *p;) {
        const char *e = strchr(p, '\n');
        if (!e) e = p + strlen(p);
        if ((size_t)(e - p) > nl && !strncmp(p, name, nl) && p[nl] == ' ') { *end = e; return p; }
        p = *e ? e + 1 : e;
    }
    return 0;
}

int au_user_line(const char *name, char *out, uint32_t cap) {
    roles_t *r = roles();
    const char *e = 0, *p = r ? user_line(r->users, name, &e) : 0;
    if (!p || (uint32_t)(e - p) >= cap) return 0;
    memcpy(out, p, (size_t)(e - p));
    out[e - p] = 0;
    return 1;
}
static int user_put(roles_t *r, const char *name, const char *line) {
    const char *e = 0;
    char *p = (char *)user_line(r->users, name, &e);
    size_t n = strlen(line), was = p ? (size_t)(e - p) + (*e != 0) : 0;
    if (strlen(r->users) - was + n >= AU_USERS_MAX) return SD_NO_SPACE;
    if (!p) p = r->users + strlen(r->users);
    memmove(p + n, p + was, strlen(p + was) + 1);
    memcpy(p, line, n);
    return SD_OK;
}
int au_user_raw(const char *line) {
    roles_t *r = roles();
    char n[18], ro[14], s[18], h[66], put[120];
    if (!r) return SD_BAD_REF;
    if (sscanf(line, "%17s %13s %17s %65s", n, ro, s, h) != 4 || !au_name_ok(n, 16) || !au_name_ok(ro, 12)
        || strlen(s) != 16 || strspn(s, "0123456789abcdef") != 16 || strlen(h) != 64 || strspn(h, "0123456789abcdef") != 64) return SD_BAD_SLOT;
    snprintf(put, sizeof put, "%s %s %s %s\n", n, ro, s, h);
    return user_put(r, n, put);
}

int au_has_users(void) {
    roles_t *r = roles();
    return r && r->users[0];
}

int au_net_may(const char *role) {
    return !au_has_users() || (role && !strcmp(role, "admin"));
}

static void pass_hash(const char *salt_hex, const char *pass, char out[65]);
int au_self_on(void) { roles_t *r = roles(); return r && r->self && r->users[0]; }
int au_self_set(int on) { roles_t *r = roles(); if (!r) return SD_BAD_REF; r->self = on != 0; return SD_OK; }
int au_ask_count(void) {
    roles_t *r = roles();
    int n = 0;
    for (const char *p = r ? r->asks : ""; *p; p++) n += *p == '\n';
    return n;
}
int au_ask(const char *name, const char *pass, const uint8_t salt[8], uint32_t now_s) {
    roles_t *r = roles();
    char sh[17], h[65];
    const char *e;
    size_t len;
    if (!pass) pass = "";
    hex(salt, 8, sh);
    pass_hash(sh, pass, h);
    if (!au_self_on()) return AU_JOIN_OFF;
    if (!au_name_ok(name, 16) || strlen(pass) < 6 || strlen(pass) > 64) return AU_JOIN_BAD;
    if (user_line(r->users, name, &e) || user_line(r->asks, name, &e)) return AU_JOIN_TAKEN;
    if (au_ask_count() >= AU_ASK_N) return AU_JOIN_FULL;
    len = strlen(r->asks);
    int k = snprintf(r->asks + len, AU_ASKS_MAX - len, "%s %s %s %08lx\n", name, sh, h, (unsigned long)now_s);
    if (k < 0 || len + (size_t)k >= AU_ASKS_MAX) { r->asks[len] = 0; return AU_JOIN_FULL; }
    return AU_JOIN_OK;
}
int au_ask_wait(const char *name, const char *pass) {
    roles_t *r = roles();
    const char *e, *p = r && au_name_ok(name, 16) ? user_line(r->asks, name, &e) : 0;
    char salt[20], want[68], got[65];
    if (!pass) pass = "";
    if (!p || sscanf(p, "%*s %19s %67s", salt, want) != 2) { pass_hash("0000000000000000", pass, got); return 0; }
    pass_hash(salt, pass, got);
    return same(got, want);
}
static int role_known(const char *tree, const char *role) {
    size_t n = strlen(role);
    if (!strcmp(role, "admin")) return 1;
    if (!au_name_ok(role, 12)) return 0;
    for (const char *p = strstr(tree, role); p; p = strstr(p + 1, role))
        if (p > tree && p[-1] == ' ' && p[n] == ':') return 1;
    return 0;
}
int au_ask_accept(const char *name, const char *role) {
    roles_t *r = roles();
    const char *e, *u, *p = r && au_name_ok(name, 16) ? user_line(r->asks, name, &e) : 0;
    char salt[20], hash[68], line[120];
    if (!p) return SD_BAD_REF;
    if (!role || !role_known(r->tree, role)) return SD_BAD_SLOT;
    if (user_line(r->users, name, &u)) return SD_BAD_FORMAT;
    if (sscanf(p, "%*s %19s %67s", salt, hash) != 2) return SD_BAD_FORMAT;
    snprintf(line, sizeof line, "%s %s %s %s", name, role, salt, hash);
    int x = au_user_raw(line);
    if (x != SD_OK) return x;
    return au_ask_reject(name);
}
int au_ask_reject(const char *name) {
    roles_t *r = roles();
    const char *e, *p = r ? user_line(r->asks, name, &e) : 0;
    if (!p) return SD_BAD_REF;
    if (*e) e++;
    memmove((char *)p, e, strlen(e) + 1);
    return SD_OK;
}

static void pass_hash(const char *salt_hex, const char *pass, char out[65]) {
    uint8_t mac[32];
    hmac_sha256((const uint8_t *)salt_hex, strlen(salt_hex), (const uint8_t *)pass, strlen(pass), mac);
    hex(mac, 32, out);
}

int au_login(const char *name, const char *pass, char *role, uint32_t cap) {
    roles_t *r = roles();
    const char *e, *p = r && au_name_ok(name, 16) ? user_line(r->users, name, &e) : 0;
    char urole[16], salt[20], want[68], got[65];
    if (!p || sscanf(p, "%*s %15s %19s %67s", urole, salt, want) != 3) {
        pass_hash("0000000000000000", pass, got);
        return 0;
    }
    pass_hash(salt, pass, got);
    if (!same(got, want)) return 0;
    snprintf(role, cap, "%s", urole);
    return 1;
}

int au_user_del(const char *name) {
    roles_t *r = roles();
    const char *e, *p = r ? user_line(r->users, name, &e) : 0;
    if (!p) return SD_BAD_REF;
    if (*e) e++;
    memmove((char *)p, e, strlen(e) + 1);
    return SD_OK;
}

uint32_t au_user_list(char *out, uint32_t cap) {
    roles_t *r = roles();
    uint32_t n = 0;
    if (cap) out[0] = 0;
    for (const char *p = r ? r->users : ""; *p;) {
        const char *e = strchr(p, '\n'), *sp = strchr(p, ' ');
        const char *sp2 = sp ? strchr(sp + 1, ' ') : 0;
        if (!e) e = p + strlen(p);
        if (sp2 && sp2 < e && n + (uint32_t)(sp2 - p) + 2 < cap) { memcpy(out + n, p, (size_t)(sp2 - p)); n += (uint32_t)(sp2 - p); out[n++] = '\n'; out[n] = 0; }
        p = *e ? e + 1 : e;
    }
    return n;
}

const char *au_tree(void) { roles_t *r = roles(); return r ? r->tree : 0; }

static int tree_of(const uint8_t *p, uint32_t n, char *out, uint32_t cap);
int au_tree_set(const char *tree, uint32_t n) {
    roles_t *r = roles();
    if (!r) return SD_BAD_REF;
    if (n && (uint8_t)tree[0] >= BL_MAIN && (uint8_t)tree[0] <= BL_CLASS) {
        char t[AU_TREE_MAX];
        int e = tree_of((const uint8_t *)tree, n, t, sizeof t);
        if (e) return e;
        strcpy(r->tree, t);
        return SD_OK;
    }
    if (n >= AU_TREE_MAX) return SD_NO_SPACE;
    memcpy(r->tree, tree, n);
    r->tree[n] = 0;
    return SD_OK;
}

int au_role_grant(const char *role, const char *like) {
    roles_t *r = roles();
    char out[AU_TREE_MAX];
    size_t rl = strlen(role), ll = strlen(like), n = 0;
    int added = 0;
    if (!r) return SD_BAD_REF;
    if (!strcmp(role, like) || !strcmp(role, "admin")) return SD_OK;
    for (const char *p = r->tree; *p;) {
        const char *e = strchr(p, '\n'), *t = p;
        char grant = 0;
        if (!e) e = p + strlen(p);
        while (t < e && *t != ' ') t++;
        while (t < e) {
            while (t < e && *t == ' ') t++;
            const char *c = t;
            while (c < e && *c != ':' && *c != ' ') c++;
            if (c < e && *c == ':') {
                if ((size_t)(c - t) == rl && !strncmp(t, role, rl)) return SD_OK;
                if ((size_t)(c - t) == ll && !strncmp(t, like, ll) && c + 1 < e && c[1] >= '0' && c[1] <= '7') grant = c[1];
            }
            t = c;
            while (t < e && *t != ' ') t++;
        }
        size_t len = (size_t)(e - p), need = len + (grant ? rl + 3 : 0) + (*e ? 1 : 0);
        if (n + need >= sizeof out) return SD_NO_SPACE;
        memcpy(out + n, p, len); n += len;
        if (grant) { out[n++] = ' '; memcpy(out + n, role, rl); n += rl; out[n++] = ':'; out[n++] = grant; added = 1; }
        if (*e) out[n++] = '\n';
        p = *e ? e + 1 : e;
    }
    if (added) { memcpy(r->tree, out, n); r->tree[n] = 0; }
    return SD_OK;
}

int au_grant(const char *branch, const char *role, int bits) {
    roles_t *r = roles();
    char out[AU_TREE_MAX];
    size_t bl = strlen(branch), rl = strlen(role), n = 0;
    int found = 0;
    if (!r) return SD_BAD_REF;
    if (!bl || strpbrk(branch, " \t\r\n") || !(au_name_ok(role, 12) || !strcmp(role, "*")) || bits < 0 || bits > 7) return SD_BAD_FORMAT;
    for (const char *p = r->tree; *p;) {
        const char *e = strchr(p, '\n');
        if (!e) e = p + strlen(p);
        size_t len = (size_t)(e - p);
        if (len > bl && !strncmp(p, branch, bl) && p[bl] == ' ') {
            const char *t = p + bl;
            int put = 0;
            if (n + bl >= sizeof out) return SD_NO_SPACE;
            memcpy(out + n, p, bl); n += bl;
            while (t < e) {
                while (t < e && *t == ' ') t++;
                const char *c = t;
                while (c < e && *c != ' ') c++;
                if (c == t) break;
                size_t wl = (size_t)(c - t);
                int mine = wl == rl + 2 && !strncmp(t, role, rl) && t[rl] == ':';
                if (n + 1 + wl >= sizeof out) return SD_NO_SPACE;
                out[n++] = ' ';
                if (mine) { memcpy(out + n, role, rl); n += rl; out[n++] = ':'; out[n++] = (char)('0' + bits); put = 1; }
                else { memcpy(out + n, t, wl); n += wl; }
                t = c;
            }
            if (!put) {
                if (n + rl + 3 >= sizeof out) return SD_NO_SPACE;
                out[n++] = ' '; memcpy(out + n, role, rl); n += rl; out[n++] = ':'; out[n++] = (char)('0' + bits);
            }
            found = 1;
        } else {
            if (n + len >= sizeof out) return SD_NO_SPACE;
            memcpy(out + n, p, len); n += len;
        }
        if (*e) { if (n + 1 >= sizeof out) return SD_NO_SPACE; out[n++] = '\n'; }
        p = *e ? e + 1 : e;
    }
    if (!found) {
        size_t need = (n ? 1 : 0) + bl + 1 + rl + 2;
        if (n + need >= sizeof out) return SD_NO_SPACE;
        if (n) out[n++] = '\n';
        memcpy(out + n, branch, bl); n += bl; out[n++] = ' ';
        memcpy(out + n, role, rl); n += rl; out[n++] = ':'; out[n++] = (char)('0' + bits);
    }
    out[n] = 0;
    memcpy(r->tree, out, n + 1);
    return SD_OK;
}

int au_user_set(const char *name, const char *role, const char *pass, const uint8_t salt[8]) {
    roles_t *r = roles();
    char salt_hex[17], h[65], line[120];
    if (!r) return SD_BAD_REF;
    if (!au_name_ok(name, 16) || !au_name_ok(role, 12) || strlen(pass) < 6 || strlen(pass) > 64) return SD_BAD_SLOT;
    hex(salt, 8, salt_hex);
    pass_hash(salt_hex, pass, h);
    snprintf(line, sizeof line, "%s %s %s %s\n", name, role, salt_hex, h);
    return user_put(r, name, line);
}

static int hexn(const char *s, size_t n);
static int fields(const char *p, const char *e, const char *f[5], size_t n[5]) {
    int k = 0;
    for (const char *s = p; s < e && k < 5;) {
        while (s < e && (*s == ' ' || *s == '\t' || *s == '\r')) s++;
        if (s >= e) break;
        f[k] = s;
        while (s < e && *s != ' ' && *s != '\t' && *s != '\r') s++;
        n[k] = (size_t)(s - f[k]);
        k++;
    }
    return k;
}
static int user_fields(const char *name, char *role, uint32_t rcap, char hash[68], uint32_t *since) {
    roles_t *r = roles();
    const char *e, *p = r && au_name_ok(name, 16) ? user_line(r->users, name, &e) : 0, *f[5];
    size_t n[5];
    int k = p ? fields(p, e, f, n) : 0;
    if (k < 4 || n[1] > 15 || n[3] != 64) return 0;
    if (role) snprintf(role, rcap, "%.*s", (int)n[1], f[1]);
    if (hash) { memcpy(hash, f[3], 64); hash[64] = 0; }
    if (since) {
        *since = 0;
        int ok = k == 5 && n[4] == 8;
        for (size_t i = 0; ok && i < 8; i++) ok = (f[4][i] >= '0' && f[4][i] <= '9') || (f[4][i] >= 'a' && f[4][i] <= 'f');
        if (ok) for (int i = 0; i < 8; i++) *since = *since << 4 | (uint32_t)(f[4][i] <= '9' ? f[4][i] - '0' : f[4][i] - 'a' + 10);
    }
    return 1;
}
int au_logout(const char *name, uint32_t now_s) {
    roles_t *r = roles();
    const char *e, *p = r && au_name_ok(name, 16) ? user_line(r->users, name, &e) : 0, *f[5];
    size_t n[5];
    int k = p ? fields(p, e, f, n) : 0;
    if (k < 4 || n[3] != 64) return SD_BAD_REF;
    uint32_t old = 0;
    user_fields(name, 0, 0, 0, &old);
    uint32_t mark = now_s > old ? now_s : old + 1;
    char *q = r->users + (f[3] + n[3] - r->users), *t = r->users + (e - r->users);
    size_t tail = strlen(t), at = (size_t)(q - r->users);
    if (at + 9 + tail >= AU_USERS_MAX) return SD_NO_SPACE;
    memmove(q + 9, t, tail + 1);
    char m[10];
    snprintf(m, sizeof m, " %08lx", (unsigned long)mark);
    memcpy(q, m, 9);
    return SD_OK;
}
static void keep_key(const char *hash, uint32_t mark, uint8_t key[32]) {
    char m[20];
    int n = mark ? snprintf(m, sizeof m, "sota-keep%08lx", (unsigned long)mark) : snprintf(m, sizeof m, "sota-keep");
    hmac_sha256((const uint8_t *)hash, strlen(hash), (const uint8_t *)m, (size_t)n, key);
}
static void sign(const uint8_t *key, char *out, uint32_t cap) {
    uint8_t mac[32];
    char sig[33];
    size_t n = strlen(out);
    hmac_sha256(key, 32, (const uint8_t *)out, n, mac);
    hex(mac, 16, sig);
    snprintf(out + n, cap - (uint32_t)n, ".%s", sig);
}

void au_token(const char *name, const char *role, uint32_t now_s, char *out, uint32_t cap) {
    uint8_t k[32];
    char h[68];
    uint32_t mark = 0;
    snprintf(out, cap, "%s.%s.%lu", name, role, (unsigned long)now_s);
    if (strcmp(role, "*")) { sign(KEY, out, cap); return; }
    if (!user_fields(name, 0, 0, h, &mark)) { if (cap) out[0] = 0; return; }
    keep_key(h, mark, k);
    sign(k, out, cap);
}

int au_token_check(const char *tok, uint32_t now_s, char *name, uint32_t ncap, char *role, uint32_t rcap) {
    char buf[AU_TOKEN_MAX], want[AU_TOKEN_MAX], n[20], r[16], cur[16], h[68];
    unsigned long issued;
    int keep;
    if (strlen(tok) >= sizeof buf) return 0;
    strcpy(buf, tok);
    for (char *p = buf; *p; p++) if (*p == '.') *p = ' ';
    if (sscanf(buf, "%17s %13s %lu", n, r, &issued) != 3 || !au_name_ok(n, 16)) return 0;
    keep = !strcmp(r, "*");
    if (!keep && !au_name_ok(r, 12)) return 0;
    if (!user_fields(n, cur, sizeof cur, h, 0)) return 0;
    au_token(n, r, (uint32_t)issued, want, sizeof want);
    if (!want[0] || !same(tok, want)) return 0;
    if (keep) {
        if (issued && now_s && (issued > now_s || now_s - issued > AU_KEEP_LIFE)) return 0;
    } else if (issued > now_s || now_s - issued > AU_TOKEN_LIFE) return 0;
    snprintf(name, ncap, "%s", n);
    snprintf(role, rcap, "%s", cur);
    return 1;
}

static int recs(const bl_val *v) { return v->v.s.n && v->v.s.p[0] >= BL_MAIN && v->v.s.p[0] <= BL_CLASS; }
static int word(const bl_val *v, char *out, uint32_t cap) {
    if (v->type != BL_STR || !v->v.s.n || v->v.s.n >= cap) return 0;
    for (uint32_t i = 0; i < v->v.s.n; i++) if (memchr(" \t\r\n", v->v.s.p[i], 4) || !v->v.s.p[i]) return 0;
    memcpy(out, v->v.s.p, v->v.s.n); out[v->v.s.n] = 0;
    return 1;
}
static int hexn(const char *s, size_t n) {
    if (strlen(s) != n) return 0;
    for (; *s; s++) if (!((*s >= '0' && *s <= '9') || (*s >= 'a' && *s <= 'f'))) return 0;
    return 1;
}
static int tree_of(const uint8_t *p, uint32_t n, char *out, uint32_t cap) {
    uint32_t len = 0, at = 0, bl = 0;
    out[0] = 0;
    while (n) {
        bl_rec r; bl_it it; bl_val v; uint32_t slot;
        char br[160], role[16];
        int bits = -1, used = bl_read(p, n, &r);
        if (used <= 0 || r.op != BL_CLASS || (r.a != CL_RIGHT && r.a != CL_RIGHT_TWO)) return SD_BAD_FORMAT;
        br[0] = role[0] = 0;
        bl_items(&r, &it);
        while (bl_next_pair(&it, &slot, &v)) {
            if (slot == 0 && word(&v, br, sizeof br)) continue;
            if (slot == 1 && word(&v, role, sizeof role)) continue;
            if (slot == 2 && v.type == BL_INT && v.v.i >= 0 && v.v.i <= 7) { bits = v.v.i; continue; }
            return SD_BAD_FORMAT;
        }
        if (!br[0] || bits < 0 || !(au_name_ok(role, 12) || !strcmp(role, "*"))) return SD_BAD_FORMAT;
        size_t b = strlen(br), rl = strlen(role);
        int same_br = len && b == bl && !memcmp(out + at, br, b);
        size_t need = (same_br ? 0 : b + (len ? 1 : 0)) + 1 + rl + 2;
        if (len + need >= cap) return SD_NO_SPACE;
        if (!same_br) { if (len) out[len++] = '\n'; at = len; bl = (uint32_t)b; memcpy(out + len, br, b); len += (uint32_t)b; }
        out[len++] = ' '; memcpy(out + len, role, rl); len += (uint32_t)rl; out[len++] = ':'; out[len++] = (char)('0' + bits);
        out[len] = 0;
        p += used; n -= (uint32_t)used;
    }
    return SD_OK;
}
static int users_of(const uint8_t *p, uint32_t n, char *out, uint32_t cap) {
    uint32_t len = 0;
    out[0] = 0;
    while (n) {
        bl_rec r; bl_it it; bl_val v; uint32_t slot;
        char f[5][68];
        int used = bl_read(p, n, &r);
        if (used <= 0 || r.op != BL_CLASS || (r.a != CL_ACCOUNT && r.a != CL_ACCOUNT_TWO)) return SD_BAD_FORMAT;
        memset(f, 0, sizeof f);
        bl_items(&r, &it);
        while (bl_next_pair(&it, &slot, &v)) if (slot > 4 || !word(&v, f[slot], sizeof f[slot])) return SD_BAD_FORMAT;
        if (!au_name_ok(f[0], 16) || !au_name_ok(f[1], 12) || !hexn(f[2], 16) || !hexn(f[3], 64) || (f[4][0] && !hexn(f[4], 8))) return SD_BAD_FORMAT;
        int k = snprintf(out + len, cap - len, f[4][0] ? "%s %s %s %s %s\n" : "%s %s %s %s\n", f[0], f[1], f[2], f[3], f[4]);
        if (k < 0 || len + (uint32_t)k >= cap) return SD_NO_SPACE;
        len += (uint32_t)k;
        p += used; n -= (uint32_t)used;
    }
    return SD_OK;
}

static int asks_of(const uint8_t *p, uint32_t n, char *out, uint32_t cap) {
    uint32_t len = 0, cnt = 0;
    out[0] = 0;
    while (n) {
        bl_rec r; bl_it it; bl_val v; uint32_t slot, seen = 0;
        char f[3][68];
        int32_t when = 0;
        int used = bl_read(p, n, &r);
        if (used <= 0 || r.op != BL_CLASS || (r.a != CL_ASK && r.a != CL_ASK_TWO)) return SD_BAD_FORMAT;
        memset(f, 0, sizeof f);
        bl_items(&r, &it);
        while (bl_next_pair(&it, &slot, &v)) {
            if (slot > 3) return SD_BAD_FORMAT;
            if (slot == 3) { if (v.type != BL_INT) return SD_BAD_FORMAT; when = v.v.i; }
            else if (!word(&v, f[slot], sizeof f[slot])) return SD_BAD_FORMAT;
            seen |= 1u << slot;
        }
        if (!(seen & 7) || !au_name_ok(f[0], 16) || !hexn(f[1], 16) || !hexn(f[2], 64)) return SD_BAD_FORMAT;
        if (++cnt > AU_ASK_N) return SD_NO_SPACE;
        int k = snprintf(out + len, cap - len, "%s %s %s %08lx\n", f[0], f[1], f[2], (unsigned long)(uint32_t)when);
        if (k < 0 || len + (uint32_t)k >= cap) return SD_NO_SPACE;
        len += (uint32_t)k;
        p += used; n -= (uint32_t)used;
    }
    return SD_OK;
}
static void asks_put(bl_w *w, const char *a, int secret) {
    while (*a) {
        const char *e = strchr(a, '\n');
        char nm[20], sl[20], hs[68];
        unsigned long when = 0;
        if (!e) e = a + strlen(a);
        if (sscanf(a, "%19s %19s %67s %lx", nm, sl, hs, &when) == 4) {
            bl_put_u(w, BL_CLASS); bl_put_u(w, CL_ASK); bl_put_u(w, secret ? 4 : 2);
            bl_put_u(w, 0); bl_put_str(w, (const uint8_t *)nm, (uint32_t)strlen(nm));
            if (secret) {
                bl_put_u(w, 1); bl_put_str(w, (const uint8_t *)sl, (uint32_t)strlen(sl));
                bl_put_u(w, 2); bl_put_str(w, (const uint8_t *)hs, (uint32_t)strlen(hs));
            }
            bl_put_u(w, 3); bl_put_int(w, (int32_t)(uint32_t)when);
        }
        a = *e ? e + 1 : e;
    }
}
void au_asks_put(bl_w *w, int secret) { roles_t *r = roles(); asks_put(w, r ? r->asks : "", secret); }

int au_grant_rec(const uint8_t *p, uint32_t n) {
    char t[200], *sp, *col;
    bl_rec r;
    if (!n || bl_read(p, n, &r) != (int)n) return SD_BAD_FORMAT;
    if (tree_of(p, n, t, sizeof t) != SD_OK || !(sp = strchr(t, ' ')) || !(col = strrchr(sp, ':'))) return SD_BAD_FORMAT;
    *sp = 0; *col = 0;
    return au_grant(t, sp + 1, col[1] - '0');
}
static void rights_put(bl_w *w, const char *tree) {
    for (const char *p = tree; *p;) {
        const char *e = strchr(p, '\n'), *b = p, *t;
        if (!e) e = p + strlen(p);
        for (t = p; t < e && *t != ' '; t++) {}
        size_t bl = (size_t)(t - b);
        while (t < e) {
            while (t < e && *t == ' ') t++;
            const char *c = t, *col = 0;
            while (c < e && *c != ' ') { if (*c == ':') col = c; c++; }
            if (col && c - col == 2 && col[1] >= '0' && col[1] <= '7' && col > t) {
                bl_put_u(w, BL_CLASS); bl_put_u(w, CL_RIGHT); bl_put_u(w, 3);
                bl_put_u(w, 0); bl_put_str(w, (const uint8_t *)b, (uint32_t)bl);
                bl_put_u(w, 1); bl_put_str(w, (const uint8_t *)t, (uint32_t)(col - t));
                bl_put_u(w, 2); bl_put_int(w, col[1] - '0');
            }
            t = c;
        }
        p = *e ? e + 1 : e;
    }
}

void au_rights_put(bl_w *w) { roles_t *r = roles(); rights_put(w, r ? r->tree : ""); }
static void accounts_put(bl_w *w, const char *u, int secret) {
    while (*u) {
        const char *e = strchr(u, '\n'), *p = u, *f[5];
        uint32_t fl[5];
        int k = 0;
        if (!e) e = u + strlen(u);
        while (p < e && k < 5) {
            while (p < e && *p == ' ') p++;
            if (p >= e) break;
            f[k] = p;
            while (p < e && *p != ' ') p++;
            fl[k] = (uint32_t)(p - f[k]);
            k++;
        }
        if (k >= 2) {
            int n = secret ? k : 2;
            bl_put_u(w, BL_CLASS); bl_put_u(w, CL_ACCOUNT); bl_put_u(w, (uint32_t)n);
            for (int i = 0; i < n; i++) { bl_put_u(w, (uint32_t)i); bl_put_str(w, (const uint8_t *)f[i], fl[i]); }
        }
        u = *e ? e + 1 : e;
    }
}
void au_accounts_put(bl_w *w, int secret) { roles_t *r = roles(); accounts_put(w, r ? r->users : "", secret); }
static uint8_t *recs_mem(void *(*mem)(void *, uint32_t), const char *src, int slot, uint32_t *n) {
    for (uint32_t cap = 256; mem && cap <= 8192; cap *= 2) {
        uint8_t *b = mem(0, cap);
        bl_w w;
        if (!b) return 0;
        bl_w_init(&w, b, cap);
        if (slot == 2) asks_put(&w, src, 1); else if (slot) accounts_put(&w, src, 1); else rights_put(&w, src);
        if (!w.overflow) {
            uint8_t *x = mem(b, w.len ? (uint32_t)w.len : 1);
            *n = (uint32_t)w.len;
            return x ? x : b;
        }
        mem(b, 0);
    }
    return 0;
}

static int roles_set(void *s, const sd_api *a, uint32_t slot, const bl_val *v) {
    roles_t *r = s;
    (void)a;
    if (slot == 3) {
        if (v->type != BL_BOOL && v->type != BL_INT) return SD_BAD_SLOT;
        r->self = v->v.u != 0;
        return SD_OK;
    }
    if (v->type != BL_STR) return SD_BAD_SLOT;
    if (slot == 2) {
        char text[AU_ASKS_MAX];
        int e;
        if (!v->v.s.n) { r->asks[0] = 0; return SD_OK; }
        if (!recs(v)) return SD_BAD_FORMAT;
        if ((e = asks_of(v->v.s.p, v->v.s.n, text, AU_ASKS_MAX))) return e;
        strcpy(r->asks, text);
        return SD_OK;
    }
    if (slot <= 1 && recs(v)) {
        char text[AU_TREE_MAX > AU_USERS_MAX ? AU_TREE_MAX : AU_USERS_MAX];
        int e = slot ? users_of(v->v.s.p, v->v.s.n, text, AU_USERS_MAX) : tree_of(v->v.s.p, v->v.s.n, text, AU_TREE_MAX);
        if (e) return e;
        strcpy(slot ? r->users : r->tree, text);
        return SD_OK;
    }
    if (slot == 0 && v->v.s.n < AU_TREE_MAX) { memcpy(r->tree, v->v.s.p, v->v.s.n); r->tree[v->v.s.n] = 0; return SD_OK; }
    if (slot == 1 && v->v.s.n < AU_USERS_MAX) { memcpy(r->users, v->v.s.p, v->v.s.n); r->users[v->v.s.n] = 0; return SD_OK; }
    return SD_BAD_SLOT;
}

static int roles_get(void *s, const sd_api *a, uint32_t slot, bl_val *v) {
    roles_t *r = s;
    void *(*mem)(void *, uint32_t) = a ? a->mem : 0;
    const char *src;
    uint32_t n = 0;
    if (slot == 3) { v->type = BL_BOOL; v->v.u = r->self; return SD_OK; }
    if (slot > 2) return SD_BAD_SLOT;
    if (r->out[slot] && mem) mem(r->out[slot], 0);
    r->out[slot] = 0;
    src = slot == 2 ? r->asks : slot ? r->users : r->tree;
    v->type = BL_STR; v->v.s.p = (const uint8_t *)""; v->v.s.n = 0;
    if (!*src) return SD_OK;
    if (!(r->out[slot] = recs_mem(mem, src, (int)slot, &n))) return SD_NO_SPACE;
    v->v.s.p = r->out[slot]; v->v.s.n = n;
    return SD_OK;
}
static void roles_drop(void *s, const sd_api *a) {
    roles_t *r = s;
    for (int i = 0; i < 3; i++) if (r->out[i] && a && a->mem) a->mem(r->out[i], 0);
    r->out[0] = r->out[1] = r->out[2] = 0;
}

static const char *STD_TREE_TEXT;
void au_std_tree(const char *tree) { STD_TREE_TEXT = tree; }
static int roles_make(void *s, const sd_api *a) {
    roles_t *r = s;
    (void)a;
    if (!r->tree[0] && STD_TREE_TEXT && strlen(STD_TREE_TEXT) < AU_TREE_MAX) strcpy(r->tree, STD_TREE_TEXT);
    return SD_OK;
}

const sd_class AU_ROLES = { SD_MAGIC, SD_ABI, CL_ROLES, sizeof(roles_t), 4, 4, (1u << 1) | (1u << 2), roles_make, roles_set, roles_get, 0, 0, roles_drop };

static void home_scan(sd_group *home, roles_t **here, roles_t **r, sd_group **g, uint32_t *at) {
    *here = *r = 0;
    for (int k = 0; k < SD_MAX_GROUPS; k++) {
        sd_group *x = sd_at(k);
        if (!x) continue;
        for (uint32_t i = 1; i < x->n; i++) {
            if (SD_REC(x, i)->kind != SD_NODE || SD_REC(x, i)->cls != &AU_ROLES) continue;
            if (x == home) { if (!*here) *here = (roles_t *)SD_REC(x, i)->self; }
            else if (!*r) { *r = (roles_t *)SD_REC(x, i)->self; *g = x; *at = i; }
        }
    }
}
static void home_feed(const char *group, uint32_t op, uint32_t a, uint32_t b) {
    uint8_t pk[SD_NAME + 16];
    bl_w w;
    sd_session s = { 0, 0, 0, 0, 0, 0, 0, 0, 0 };
    bl_w_init(&w, pk, sizeof pk);
    bl_put_u(&w, BL_MAIN); bl_put_null(&w); bl_put_str(&w, (const uint8_t *)group, (uint32_t)strlen(group)); bl_put_u(&w, 0);
    bl_put_u(&w, op); bl_put_u(&w, a);
    if (op == BL_CLASS) bl_put_u(&w, b);
    sd_feed(&s, pk, (uint32_t)w.len, 0, 0);
}
int au_home(const char *name) {
    int made = 0;
    for (int turn = 0; turn < 8; turn++) {
        roles_t *here, *r;
        sd_group *g = 0;
        uint32_t at = 0;
        int fresh = 0;
        home_scan(sd_find((const uint8_t *)name, (uint32_t)strlen(name)), &here, &r, &g, &at);
        if (!r) break;
        if (!here) {
            home_feed(name, BL_CLASS, CL_ROLES, 0);
            home_scan(sd_find((const uint8_t *)name, (uint32_t)strlen(name)), &here, &r, &g, &at);
            if (!here || !r) break;
            fresh = 1;
        }
        if (fresh || (!here->users[0] && r->users[0])) {
            memcpy(here->users, r->users, sizeof here->users);
            if (r->tree[0]) memcpy(here->tree, r->tree, sizeof here->tree);
            made = 1;
        }
        home_feed(g->name, BL_UNMAKE, at, 0);
    }
    return made;
}
