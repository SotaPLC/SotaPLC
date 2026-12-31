// Builds the littlefs image on a computer with the code of the board.
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include "files.h"

static uint8_t *disk;
static uint32_t stamp;
static void f_read(uint32_t off, void *dst, uint32_t n) { memcpy(dst, disk + off, n); }
static int f_write(uint32_t off, const void *src, uint32_t n) { for (uint32_t i = 0; i < n; i++) disk[off + i] &= ((const uint8_t *)src)[i]; return 1; }
static int f_erase(uint32_t off) { memset(disk + off, 0xFF, FL_BLOCK); return 1; }
static void *f_alloc(uint32_t n) { return malloc(n); }
static void f_release(void *p) { free(p); }
static dc_flash F = { 0, f_read, f_write, f_erase, f_alloc, f_release };
static uint32_t now(void) { return stamp; }

static uint32_t crc32(const uint8_t *p, uint32_t n) {
  uint32_t c = 0xFFFFFFFFu;
  while (n--) { c ^= *p++; for (int k = 0; k < 8; k++) c = (c >> 1) ^ (0xEDB88320u & (0u - (c & 1u))); }
  return ~c;
}

static uint8_t *slurp(const char *file, uint32_t *len) {
  FILE *f = fopen(file, "rb");
  if (!f) return 0;
  fseek(f, 0, SEEK_END); long n = ftell(f); fseek(f, 0, SEEK_SET);
  uint8_t *b = malloc(n > 0 ? (size_t)n : 1);
  if (!b || n < 0 || (n && fread(b, 1, (size_t)n, f) != (size_t)n)) { fclose(f); free(b); return 0; }
  fclose(f); *len = (uint32_t)n; return b;
}

static int split(char *line, char **f, int cap) {
  int n = 0;
  line[strcspn(line, "\r\n")] = 0;
  for (char *p = line; n < cap; ) { f[n++] = p; p = strchr(p, '\t'); if (!p) break; *p++ = 0; }
  return n;
}

static uint8_t *doc_read(const char *path, uint32_t len) {
  uint8_t *got = malloc(len ? len : 1); uint32_t n = 0, k;
  fl_reader *rd = fl_open(path);
  if (!rd || !got) { free(got); if (rd) fl_close(rd); return 0; }
  while (n < len && (k = fl_read(rd, got + n, len - n)) > 0) n += k;
  fl_close(rd);
  if (n != len) { free(got); return 0; }
  return got;
}

static int walk(const char *list, int pass, unsigned *docs, unsigned *webs) {
  static char line[2048];
  char *f[6];
  unsigned row = 0;
  int rc = 0;
  FILE *in = fopen(list, "r");
  if (!in) { printf("no list file %s\n", list); return 2; }
  *docs = *webs = 0;
  while (!rc && fgets(line, sizeof line, in)) {
    uint32_t len = 0; uint8_t *data = 0, *got = 0;
    row++;
    if (!line[strcspn(line, "\r\n")] && !line[0]) continue;
    if (line[0] == '\n' || line[0] == '\r') continue;
    int n = split(line, f, 6);
    if (n == 5 && !strcmp(f[0], "D")) {
      unsigned kind = (unsigned)strtoul(f[1], 0, 10), gz = (unsigned)strtoul(f[2], 0, 10);
      if (!(data = slurp(f[4], &len))) { printf("line %u: no file %s\n", row, f[4]); rc = 2; }
      else if (!pass) {
        int r = fl_begin(f[3], len, kind, gz);
        if (r == DC_BAD) { printf("line %u: bad document address %s\n", row, f[3]); rc = 2; }
        else if (r != DC_OK || (len && !fl_write(data, len)) || !fl_end()) { fl_abort(); printf("document %s (%u bytes) does not fit into the area of %u bytes\n", f[3], (unsigned)len, (unsigned)F.size); rc = 1; }
      } else {
        dc_doc d;
        if (!fl_find(f[3], &d) || d.len != len || d.kind != kind || d.gz != gz || d.crc != crc32(data, len)) { printf("document %s: the image has another one (length, kind or checksum)\n", f[3]); rc = 1; }
        else if (!(got = doc_read(f[3], len)) || memcmp(got, data, len)) { printf("document %s: other contents in the image\n", f[3]); rc = 1; }
      }
      ++*docs;
    } else if (n == 3 && !strcmp(f[0], "W")) {
      if (!(data = slurp(f[2], &len))) { printf("line %u: no file %s\n", row, f[2]); rc = 2; }
      else if (!pass) {
        if (!fl_web_put(f[1], data, len)) { printf("web group %s (%u bytes) does not fit into the area of %u bytes\n", f[1], (unsigned)len, (unsigned)F.size); rc = 1; }
      } else {
        uint32_t l = 0;
        got = malloc(len ? len : 1);
        if (!got || !fl_web_len(f[1], &l) || l != len || fl_web_read(f[1], got, len) != len || memcmp(got, data, len)) { printf("web group %s: other contents in the image\n", f[1]); rc = 1; }
      }
      ++*webs;
    } else if (n == 2 && !strcmp(f[0], "M")) {
      int r = pass ? dav_kind(f[1]) : dav_mkcol(f[1]);
      if (r != (pass ? 2 : 201)) { printf("folder %s: not written to the image (%d)\n", f[1], r); rc = 1; }
    } else { printf("line %u of the list is not clear (expected: D <kind> <gz> <address> <file>, M <folder>/ or W <group> <file>, separated by tabs)\n", row); rc = 2; }
    free(data); free(got);
  }
  fclose(in);
  return rc;
}

static int list(const char *image, uint32_t area) {
  uint32_t len = 0, it = 0, l;
  dc_doc d; char path[DC_PATH + 1], name[64];
  uint8_t *b = slurp(image, &len);
  if (!b || len != area) { printf("image %s: %u bytes, but the area is %u bytes\n", image, (unsigned)len, (unsigned)area); free(b); return 2; }
  disk = b;
  if (fl_mount(&F, now) != 1) { printf("образ %s не піднімається: файлової системи в ньому немає\n", image); free(b); return 1; }
  while (fl_each(&it, &d, path, sizeof path)) {
    uint8_t *got = doc_read(path, d.len);
    if (!got) { printf("document %s does not read\n", path); fl_off(); free(b); return 1; }
    printf("D %u %u %u %08x %s\n", (unsigned)d.kind, (unsigned)d.gz, (unsigned)d.len, (unsigned)crc32(got, d.len), path);
    free(got);
  }
  for (it = 0; fl_web_each(&it, name, sizeof name, &l); ) {
    uint8_t *got = malloc(l ? l : 1);
    if (!got || fl_web_read(name, got, l) != l) { printf("web group %s does not read\n", name); free(got); fl_off(); free(b); return 1; }
    printf("W %u %08x %s\n", (unsigned)l, (unsigned)crc32(got, l), name);
    free(got);
  }
  fl_off(); free(b);
  return 0;
}

int main(int argc, char **argv) {
  unsigned docs = 0, webs = 0; uint32_t size, used, live, count; int r;
  if (argc == 4 && !strcmp(argv[1], "--list")) {
    F.size = (uint32_t)strtoul(argv[3], 0, 10) * FL_BLOCK;
    return list(argv[2], F.size);
  }
  if (argc != 5) { printf("mkfs <image> <blocks> <time> <list>  or  mkfs --list <image> <blocks>\n"); return 2; }
  remove(argv[1]);
  F.size = (uint32_t)strtoul(argv[2], 0, 10) * FL_BLOCK; stamp = (uint32_t)strtoul(argv[3], 0, 10);
  if (!F.size || !(disk = malloc(F.size))) { printf("область %u Б не розмічається\n", (unsigned)F.size); return 1; }
  memset(disk, 0xFF, F.size);
  if (!fl_format(&F, now)) { printf("область %u Б не розмічається: замала для файлової системи (треба від %u блоків)\n", (unsigned)F.size, (unsigned)FL_MIN_BLOCKS); free(disk); return 1; }
  r = walk(argv[4], 0, &docs, &webs);
  fl_off();
  if (!r && fl_mount(&F, now) != 1) { printf("the new image does not mount\n"); r = 1; }
  if (!r) r = walk(argv[4], 1, &docs, &webs);
  if (!r) {
    fl_stat(&size, &used, &live, &count);
    if (count != docs) { printf("the file system has %u documents, but %u were written\n", (unsigned)count, docs); r = 1; }
  }
  fl_off();
  if (r) { free(disk); return r; }
  FILE *out = fopen(argv[1], "wb");
  if (!out || fwrite(disk, 1, F.size, out) != F.size || fclose(out)) { printf("image %s could not be saved\n", argv[1]); remove(argv[1]); free(disk); return 2; }
  printf("image %u bytes: %u documents, %u web groups, %u KB of %u KB used, %u KB free\n", (unsigned)F.size, docs, webs, (unsigned)(used / 1024), (unsigned)(size / 1024), (unsigned)((size - used) / 1024));
  free(disk);
  return 0;
}
