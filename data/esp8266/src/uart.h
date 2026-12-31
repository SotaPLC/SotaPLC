// Exchange over the serial port: interface.
#pragma once
#include <stdint.h>
#include <stddef.h>

#ifndef SOTA_UART
#if defined(ESP32)
#define SOTA_UART 1
#else
#define SOTA_UART 0
#endif
#endif
#ifndef SOTA_INFO
#define SOTA_INFO SOTA_UART
#endif
#ifndef SOTA_UART_MAX
#define SOTA_UART_MAX 4096u
#endif

#ifndef SOTA_UART_ROOM
#define SOTA_UART_ROOM 4096
#endif

void uart_setup();
void uart_pump();
int uart_state(char *info, size_t cap);
