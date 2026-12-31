// Parts that can be linked into the firmware; the kit of the board turns them on.
#include "disp.h"
#include "classes.h"

#ifdef SOTA_KIT_led
extern const sd_class sota_cls_led;
#endif
#ifdef SOTA_KIT_button
extern const sd_class sota_cls_button;
#endif
#ifdef SOTA_KIT_adc
extern const sd_class sota_cls_adc;
#endif
#ifdef SOTA_KIT_timer
extern const sd_class sota_cls_timer;
#endif
#ifdef SOTA_KIT_gpio
extern const sd_class sota_cls_gpio;
#endif
#ifdef SOTA_KIT_pwm
extern const sd_class sota_cls_pwm;
#endif
#ifdef SOTA_KIT_pid
extern const sd_class sota_cls_pid;
#endif
#ifdef SOTA_KIT_memory
extern const sd_class sota_cls_memory;
#endif
#ifdef SOTA_KIT_schedule
extern const sd_class sota_cls_schedule;
#endif
#ifdef SOTA_KIT_service
extern const sd_class sota_cls_service;
#endif
#ifdef SOTA_KIT_resource
extern const sd_class sota_cls_resource;
#endif
#ifdef SOTA_KIT_pulse
extern const sd_class sota_cls_pulse;
#endif
#ifdef SOTA_KIT_ds18b20
extern const sd_class sota_cls_ds18b20;
#endif
#ifdef SOTA_KIT_apepump
extern const sd_class sota_cls_apepump;
#endif

const sd_class *const sota_static[] = {
#ifdef SOTA_KIT_led
    &sota_cls_led,
#endif
#ifdef SOTA_KIT_button
    &sota_cls_button,
#endif
#ifdef SOTA_KIT_adc
    &sota_cls_adc,
#endif
#ifdef SOTA_KIT_timer
    &sota_cls_timer,
#endif
#ifdef SOTA_KIT_gpio
    &sota_cls_gpio,
#endif
#ifdef SOTA_KIT_pwm
    &sota_cls_pwm,
#endif
#ifdef SOTA_KIT_pid
    &sota_cls_pid,
#endif
#ifdef SOTA_KIT_memory
    &sota_cls_memory,
#endif
#ifdef SOTA_KIT_schedule
    &sota_cls_schedule,
#endif
#ifdef SOTA_KIT_service
    &sota_cls_service,
#endif
#ifdef SOTA_KIT_resource
    &sota_cls_resource,
#endif
#ifdef SOTA_KIT_pulse
    &sota_cls_pulse,
#endif
#ifdef SOTA_KIT_ds18b20
    &sota_cls_ds18b20,
#endif
#ifdef SOTA_KIT_apepump
    &sota_cls_apepump,
#endif
    0
};
const unsigned sota_static_n = sizeof sota_static / sizeof sota_static[0] - 1;

const sd_alias_static sota_alias[] = {
#if defined(SOTA_KIT_mq135gas) && defined(SOTA_KIT_adc)
    { CL_MQ135GAS, &sota_cls_adc },
#endif
    { 0, 0 }
};
const unsigned sota_alias_n = sizeof sota_alias / sizeof sota_alias[0] - 1;
