// Which class to take: built into the firmware or installed.
#pragma once
#include <stdint.h>
#include "../../core/classes.h"

enum { PLUG_HOST = 0, PLUG_PART = 1, PLUG_NONE = 2 };

static inline int plug_may_override(uint32_t id) { return id == CL_APPS || id == CL_LLM || id == CL_RTC || id == CL_HUB; }

static inline int plug_pick(uint32_t id, int host, int part, int parts_off) {
    if (part && !parts_off && (!host || plug_may_override(id))) return PLUG_PART;
    return host ? PLUG_HOST : PLUG_NONE;
}

static inline int plug_refused(uint32_t id, int host) { return host && !plug_may_override(id); }
