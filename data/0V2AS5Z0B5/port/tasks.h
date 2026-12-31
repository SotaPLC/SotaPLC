// Tasks: core, priority, stack.
#pragma once

#define SOTA_TASK_NET_NAME "sota-net"
#define SOTA_TASK_NET_CORE 0
#define SOTA_TASK_NET_PRIO 5
#define SOTA_TASK_NET_STACK 8192

#define SOTA_TASK_RUN_NAME "sota-run"
#define SOTA_TASK_RUN_CORE 1
#define SOTA_TASK_RUN_PRIO 6
#define SOTA_TASK_RUN_STACK 8192

#define SOTA_TASK_TLS_NAME "sota-tls"
#define SOTA_TASK_TLS_CORE 0
#define SOTA_TASK_TLS_PRIO 1
#define SOTA_TASK_TLS_STACK 10240

#ifdef __cplusplus
extern "C" {
#endif
void sota_main(int service_pin);
void sota_tls_start(void);
#ifdef __cplusplus
}
#endif
