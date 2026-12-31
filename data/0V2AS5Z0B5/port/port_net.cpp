// TCP and UDP on lwIP sockets.
#include "WiFi.h"
#include "WiFiUdp.h"
#include "freertos/FreeRTOS.h"
#include "freertos/task.h"
#include "esp_task_wdt.h"
#include "lwip/ip4_addr.h"
#include "lwip/netdb.h"
#include "lwip/sockets.h"
#include "port_logic.h"

struct WiFiClient::Sock { int fd; int refs; bool werr; pl_rb rb; };

static bool again() { return errno == EAGAIN || errno == EWOULDBLOCK || errno == EINPROGRESS; }
static void unblock(int fd) { int on = 1; lwip_ioctl(fd, FIONBIO, &on); }
static int sockRx(void *ctx, unsigned char *buf, size_t n) {
  int r = lwip_recv(*(int *)ctx, buf, n, MSG_DONTWAIT);
  return r >= 0 ? r : again() ? PL_RX_NONE : PL_RX_ERR;
}
static bool ready(int fd, bool forWrite, uint32_t ms) {
  for (uint32_t t0 = millis();;) {
    fd_set set;
    FD_ZERO(&set);
    FD_SET(fd, &set);
    struct timeval tv = { 0, 20000 };
    int r = lwip_select(fd + 1, forWrite ? nullptr : &set, forWrite ? &set : nullptr, nullptr, &tv);
    if (r > 0) return true;
    if (r < 0 || millis() - t0 >= ms) return false;
    delay(1);
  }
}

WiFiClient::WiFiClient(int fd) {
  if (fd < 0) return;
  s = (Sock *)malloc(sizeof *s);
  if (!s) { lwip_close(fd); return; }
  s->fd = fd; s->refs = 1; s->werr = false; pl_rb_init(&s->rb);
}
WiFiClient::WiFiClient(const WiFiClient &o) : s(o.s), tmo(o.tmo) { if (s) s->refs++; }
WiFiClient &WiFiClient::operator=(const WiFiClient &o) {
  if (this != &o) { if (o.s) o.s->refs++; drop(); s = o.s; tmo = o.tmo; }
  return *this;
}
void WiFiClient::drop() {
  if (s && --s->refs == 0) { if (s->fd >= 0) lwip_close(s->fd); free(s); }
  s = nullptr;
}
void WiFiClient::stop(uint32_t) {
  if (s && s->fd >= 0) { lwip_close(s->fd); s->fd = -1; }
}
uint32_t WiFiClient::remoteIP() {
  struct sockaddr_in a = {};
  socklen_t n = sizeof a;
  if (!s || s->fd < 0 || lwip_getpeername(s->fd, (struct sockaddr *)&a, &n) != 0 || a.sin_family != AF_INET) return 0;
  return a.sin_addr.s_addr;
}
void WiFiClient::setNoDelay(bool on) { int v = on; if (s && s->fd >= 0) lwip_setsockopt(s->fd, IPPROTO_TCP, TCP_NODELAY, &v, sizeof v); }

int WiFiClient::connect(const char *host, uint16_t port) {
  drop();
  struct sockaddr_in to = {};
  to.sin_family = AF_INET; to.sin_port = htons(port);
  ip4_addr_t ip;
  if (ip4addr_aton(host, &ip)) to.sin_addr.s_addr = ip.addr;
  else {
    struct addrinfo hint = {}, *res = nullptr;
    hint.ai_family = AF_INET; hint.ai_socktype = SOCK_STREAM;
    bool watched = esp_task_wdt_delete(nullptr) == ESP_OK;
    int rc = lwip_getaddrinfo(host, nullptr, &hint, &res);
    if (watched) esp_task_wdt_add(nullptr);
    if (rc != 0 || !res) return 0;
    to.sin_addr = ((struct sockaddr_in *)res->ai_addr)->sin_addr;
    lwip_freeaddrinfo(res);
  }
  int fd = lwip_socket(AF_INET, SOCK_STREAM, 0);
  bool ok = fd >= 0;
  if (ok) {
    unblock(fd);
    ok = lwip_connect(fd, (struct sockaddr *)&to, sizeof to) == 0 || (again() && ready(fd, true, tmo));
    int err = 0;
    socklen_t n = sizeof err;
    if (ok) ok = lwip_getsockopt(fd, SOL_SOCKET, SO_ERROR, &err, &n) == 0 && err == 0;
  }
  if (!ok) { if (fd >= 0) lwip_close(fd); return 0; }
  s = (Sock *)malloc(sizeof *s);
  if (!s) { lwip_close(fd); return 0; }
  s->fd = fd; s->refs = 1; s->werr = false; pl_rb_init(&s->rb);
  return 1;
}

int WiFiClient::available() {
  if (!s || s->fd < 0) return 0;
  int n = pl_rb_avail(&s->rb, sockRx, &s->fd, millis());
  if (s->rb.err) s->werr = true;
  return n;
}
bool WiFiClient::connected() { return s && s->fd >= 0 && (available() > 0 || !s->rb.eof); }
uint8_t WiFiClient::status() { return (uint8_t)pl_tcp_state(s && s->fd >= 0, s && s->rb.eof, s && s->werr); }

int WiFiClient::availableForWrite() {
  if (!s || s->fd < 0 || s->werr) return 0;
  fd_set set;
  FD_ZERO(&set);
  FD_SET(s->fd, &set);
  struct timeval tv = { 0, 0 };
  return lwip_select(s->fd + 1, nullptr, &set, nullptr, &tv) > 0 ? 1024 : 0;
}

int WiFiClient::read(uint8_t *buf, size_t n) {
  if (!s || s->fd < 0 || !n) return 0;
  int r = pl_rb_read(&s->rb, buf, n, sockRx, &s->fd, millis());
  if (s->rb.err) s->werr = true;
  return r;
}
int WiFiClient::read() { uint8_t b; return read(&b, 1) == 1 ? b : -1; }

size_t WiFiClient::readBytesUntil(char end, char *buf, size_t n) {
  size_t got = 0;
  for (uint32_t t0 = millis(); got < n;) {
    int c = read();
    if (c < 0) {
      if (!connected() || millis() - t0 >= tmo) break;
      delay(1);
      continue;
    }
    if ((char)c == end) break;
    buf[got++] = (char)c;
  }
  return got;
}

size_t WiFiClient::write(const uint8_t *buf, size_t n) {
  size_t sent = 0;
  if (!s || s->fd < 0) return 0;
  for (uint32_t t0 = millis(); sent < n;) {
    int r = lwip_send(s->fd, buf + sent, n - sent, MSG_DONTWAIT);
    if (r > 0) { sent += (size_t)r; continue; }
    if (r < 0 && !again()) { s->rb.eof = 1; s->werr = true; break; }
    uint32_t spent = millis() - t0;
    if (spent >= tmo || !ready(s->fd, true, tmo - spent)) break;
  }
  return sent;
}

size_t WiFiClient::printf(const char *fmt, ...) {
  char t[256], *p = t;
  va_list a;
  va_start(a, fmt);
  int n = vsnprintf(t, sizeof t, fmt, a);
  va_end(a);
  if (n < 0) return 0;
  if ((size_t)n >= sizeof t) {
    p = (char *)malloc((size_t)n + 1);
    if (!p) return 0;
    va_start(a, fmt);
    vsnprintf(p, (size_t)n + 1, fmt, a);
    va_end(a);
  }
  size_t w = write((const uint8_t *)p, (size_t)n);
  if (p != t) free(p);
  return w;
}

void WiFiServer::begin() {
  if (fd >= 0) return;
  fd = lwip_socket(AF_INET, SOCK_STREAM, 0);
  if (fd < 0) return;
  int on = 1;
  lwip_setsockopt(fd, SOL_SOCKET, SO_REUSEADDR, &on, sizeof on);
  struct sockaddr_in a = {};
  a.sin_family = AF_INET; a.sin_port = htons(port); a.sin_addr.s_addr = htonl(INADDR_ANY);
  if (lwip_bind(fd, (struct sockaddr *)&a, sizeof a) != 0 || lwip_listen(fd, 4) != 0) { lwip_close(fd); fd = -1; return; }
  unblock(fd);
}
WiFiClient WiFiServer::accept() {
  if (fd < 0) return WiFiClient();
  int c = lwip_accept(fd, nullptr, nullptr);
  if (c < 0) return WiFiClient();
  unblock(c);
  return WiFiClient(c);
}

uint8_t WiFiUDP::begin(uint16_t port) {
  if (fd >= 0) lwip_close(fd);
  fd = lwip_socket(AF_INET, SOCK_DGRAM, 0);
  if (fd < 0) return 0;
  int on = 1;
  lwip_setsockopt(fd, SOL_SOCKET, SO_BROADCAST, &on, sizeof on);
  lwip_setsockopt(fd, SOL_SOCKET, SO_REUSEADDR, &on, sizeof on);
  struct sockaddr_in a = {};
  a.sin_family = AF_INET; a.sin_port = htons(port); a.sin_addr.s_addr = htonl(INADDR_ANY);
  if (lwip_bind(fd, (struct sockaddr *)&a, sizeof a) != 0) { lwip_close(fd); fd = -1; return 0; }
  unblock(fd);
  return 1;
}
int WiFiUDP::beginPacket(IPAddress ip, uint16_t port) { toIp = ip; toPort = port; outLen = 0; return fd >= 0; }
size_t WiFiUDP::write(const uint8_t *buf, size_t n) {
  if (n > sizeof out - (size_t)outLen) n = sizeof out - (size_t)outLen;
  memcpy(out + outLen, buf, n);
  outLen += (int)n;
  return n;
}
size_t WiFiUDP::printf(const char *fmt, ...) {
  va_list a;
  va_start(a, fmt);
  size_t room = pl_room(outLen, sizeof out);
  int n = room ? vsnprintf((char *)out + outLen, room + 1, fmt, a) : 0;
  va_end(a);
  if (n <= 0) return 0;
  if ((size_t)n > room) n = (int)room;
  outLen += n;
  return (size_t)n;
}
int WiFiUDP::endPacket() {
  if (fd < 0) return 0;
  struct sockaddr_in a = {};
  a.sin_family = AF_INET; a.sin_port = htons(toPort); a.sin_addr.s_addr = toIp;
  int r = lwip_sendto(fd, out, (size_t)outLen, MSG_DONTWAIT, (struct sockaddr *)&a, sizeof a);
  outLen = 0;
  return r > 0;
}
int WiFiUDP::parsePacket() {
  if (fd < 0) return 0;
  struct sockaddr_in a = {};
  socklen_t n = sizeof a;
  int r = lwip_recvfrom(fd, in, sizeof in, MSG_DONTWAIT, (struct sockaddr *)&a, &n);
  inPos = 0;
  inLen = r > 0 ? r : 0;
  if (r > 0) { fromIp = a.sin_addr.s_addr; fromPort = ntohs(a.sin_port); }
  return inLen;
}
int WiFiUDP::read(uint8_t *buf, size_t n) {
  if ((int)n > inLen - inPos) n = (size_t)(inLen - inPos);
  memcpy(buf, in + inPos, n);
  inPos += (int)n;
  return (int)n;
}
