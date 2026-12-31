// Fields of a server connection for files.
#pragma once
#include "files.h"
#include "docsel.h"

struct FilesConn {
  fl_reader *rd = nullptr;
  char *dest = nullptr;
  dav_walk walk = {0, 0};
  uint8_t depth = 1;
  bool over = true, slash = false;
};
