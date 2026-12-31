// Access rights and sign-in: interface.
#ifndef SOTA_AUTH_H
#define SOTA_AUTH_H
#include "disp.h"
#ifdef __cplusplus
extern "C" {
#endif

#define AU_R 4
#define AU_W 2
#define AU_X 1
#define AU_TREE_MAX 400
#if defined(ESP8266) || defined(ARDUINO_ARCH_ESP8266)
#define AU_USERS_MAX 320
#else
#define AU_USERS_MAX 1024
#endif
#define AU_TOKEN_MAX 80
#define AU_TOKEN_LIFE 86400u
#define AU_KEEP_LIFE 2592000u
#ifndef AU_ASK_N
#if defined(ESP8266) || defined(ARDUINO_ARCH_ESP8266)
#define AU_ASK_N 4
#else
#define AU_ASK_N 32
#endif
#endif
#define AU_ASKS_MAX (AU_ASK_N * 108)
enum { AU_JOIN_OK, AU_JOIN_OFF, AU_JOIN_BAD, AU_JOIN_TAKEN, AU_JOIN_FULL };

extern const sd_class AU_ROLES;

void au_key(const uint8_t key[32]);
int au_active(void);
void *au_self(void);
int au_home(const char *group);
void au_std_tree(const char *tree);
int au_perm(const char *role, const char *res);
int au_perm_of(const char *user, const char *role, const char *res);
int au_sys_class(uint32_t id);
int au_sp_ok(const uint8_t *p, uint32_t n);
int au_far_own(const char *user, const uint8_t *name, uint32_t len);
int au_far_may(const char *user, const bl_val *group, const uint8_t *rest, uint32_t n);
int au_far_node(const char *user, const bl_rec *r);
int au_far_node_change(const bl_rec *r);
int au_has_users(void);
static inline int au_held(uint32_t until, uint32_t now) { return until - now - 1u < 1000u; }
int au_net_may(const char *role);
int au_self_on(void);
int au_self_set(int on);
int au_ask(const char *name, const char *pass, const uint8_t salt[8], uint32_t now_s);
int au_ask_wait(const char *name, const char *pass);
int au_ask_accept(const char *name, const char *role);
int au_ask_reject(const char *name);
int au_ask_count(void);
void au_asks_put(bl_w *w, int secret);
int au_name_ok(const char *s, uint32_t max);
int au_login(const char *name, const char *pass, char *role, uint32_t cap);
int au_user_line(const char *name, char *out, uint32_t cap);
int au_user_raw(const char *line);
int au_user_set(const char *name, const char *role, const char *pass, const uint8_t salt[8]);
int au_user_del(const char *name);
uint32_t au_user_list(char *out, uint32_t cap);
const char *au_tree(void);
int au_tree_set(const char *tree, uint32_t n);
int au_role_grant(const char *role, const char *like);
int au_grant(const char *branch, const char *role, int bits);
int au_grant_rec(const uint8_t *p, uint32_t n);
void au_rights_put(bl_w *w);
void au_accounts_put(bl_w *w, int secret);
int au_logout(const char *name, uint32_t now_s);
void au_token(const char *name, const char *role, uint32_t now_s, char *out, uint32_t cap);
int au_token_check(const char *tok, uint32_t now_s, char *name, uint32_t ncap, char *role, uint32_t rcap);

#ifdef __cplusplus
}
#endif
#endif
