#include "disc.h"
#include "fast.h"
#include <SDL.h>
#include <algorithm>
#include <atomic>
#include <functional>
#include <cstring>
#include <mutex>
#include <stdexcept>
#include <thread>
#define WIN32_LEAN_AND_MEAN
#include <windows.h>
static std::wstring wide(const std::string &s) { int n = MultiByteToWideChar(CP_UTF8, 0, s.data(), (int)s.size(), NULL, 0); std::wstring w(n, 0); MultiByteToWideChar(CP_UTF8, 0, s.data(), (int)s.size(), &w[0], n); return w; }
static HANDLE g_f = INVALID_HANDLE_VALUE; static std::string g_path; static uint64_t g_size;
void disc_close() { if (g_f != INVALID_HANDLE_VALUE) CloseHandle(g_f); g_f = INVALID_HANDLE_VALUE; g_path.clear(); g_size = 0; }
bool disc_open(const std::string &p) {
  HANDLE f = CreateFileW(wide(p).c_str(), GENERIC_READ, FILE_SHARE_READ | FILE_SHARE_WRITE | FILE_SHARE_DELETE, NULL, OPEN_EXISTING, 0, NULL); if (f == INVALID_HANDLE_VALUE) return false;
  LARGE_INTEGER z; if (!GetFileSizeEx(f, &z)) { CloseHandle(f); return false; } job_stop(); disc_close(); g_f = f; g_path = p; g_size = z.QuadPart; return true; }
const std::string &disc_path() { return g_path; } uint64_t disc_size() { return g_size; }
bool disc_read(uint64_t at, uint8_t *d, size_t n) {   // from any thread
  while (n) { OVERLAPPED o = {}; o.Offset = (DWORD)at; o.OffsetHigh = (DWORD)(at >> 32); DWORD got = 0, k = (DWORD)std::min<size_t>(n, 16 << 20); if (g_f == INVALID_HANDLE_VALUE || !ReadFile(g_f, d, k, &got, &o) || !got) return false; at += got; d += got; n -= got; } return true; }

static std::thread g_t; static std::mutex g_m; static Job g_job; static std::atomic<bool> g_stop; static std::vector<PspExt> g_over; static uint64_t g_osize;
std::vector<PspExt> &job_over() { return g_over; } uint64_t &job_size() { return g_osize; }
void job_stop() { g_stop = true; if (g_t.joinable()) g_t.join(); g_stop = false; std::lock_guard<std::mutex> l(g_m); g_job = Job(); }
bool job_now(Job &j) { { std::lock_guard<std::mutex> l(g_m); if (!g_job.kind) return false; j = g_job; if (!j.done) return true; } if (g_t.joinable()) g_t.join(); g_job = Job(); return true; }
static void part(double p) { std::lock_guard<std::mutex> l(g_m); g_job.part = (float)p; if (g_stop) throw std::runtime_error("stop"); }
template <class F> static bool start(int kind, F f) {
  job_stop(); g_job.kind = kind; g_t = std::thread([f] { Job r; std::string e; try { f(r); r.ok = true; } catch (std::exception &x) { e = x.what(); } std::lock_guard<std::mutex> l(g_m); g_job.crcA = r.crcA; g_job.crcB = r.crcB; g_job.ok = r.ok; g_job.err = e; g_job.done = true; }); return true; }
static void lay(const std::vector<PspExt> &L, uint64_t a, uint8_t *d, size_t n) { for (auto &e : L) { uint64_t s = std::max(a, e.at), t = std::min(a + n, e.at + (uint64_t)e.bytes.size()); if (s < t) memcpy(d + (s - a), e.bytes.data() + (s - e.at), t - s); } }
static const size_t CH = 8 << 20;
static void whole(const std::vector<PspExt> &L, uint64_t size, std::function<void(uint64_t, const uint8_t *, size_t, const uint8_t *, size_t)> f) {   // (at, original, its length, changed, its length)
  Bytes a(CH), b; for (uint64_t at = 0; at < size; at += CH) { size_t n = (size_t)std::min<uint64_t>(CH, size - at), s = at < g_size ? (size_t)std::min<uint64_t>(n, g_size - at) : 0; std::fill(a.begin(), a.end(), 0); if (s && !disc_read(at, a.data(), s)) throw std::runtime_error("Your game file could not be read."); b.assign(a.begin(), a.begin() + n); lay(L, at, b.data(), n); f(at, a.data(), s, b.data(), n); part((double)(at + n) / size); } }
bool job_save(const std::string &to, std::vector<PspExt> over, uint64_t size) {
  return start(1, [to, over, size](Job &) { std::wstring w = wide(to), t = w + L".part"; HANDLE f = CreateFileW(t.c_str(), GENERIC_WRITE, 0, NULL, CREATE_ALWAYS, 0, NULL); if (f == INVALID_HANDLE_VALUE) throw std::runtime_error("The file could not be written there.");
    try { whole(over, std::max(size, g_size), [&](uint64_t, const uint8_t *, size_t, const uint8_t *b, size_t n) { DWORD k = 0; if (!WriteFile(f, b, (DWORD)n, &k, NULL) || k != n) throw std::runtime_error("The file could not be written. Is the disk full?"); }); } catch (...) { CloseHandle(f); DeleteFileW(t.c_str()); throw; }
    CloseHandle(f); if (!MoveFileExW(t.c_str(), w.c_str(), MOVEFILE_REPLACE_EXISTING)) { DeleteFileW(t.c_str()); throw std::runtime_error("The file could not be written there."); } }); }
bool job_crc(std::vector<PspExt> over, uint64_t size) {
  return start(2, [over, size](Job &r) { uint32_t a = ~0u, b = ~0u; whole(over, std::max(size, g_size), [&](uint64_t, const uint8_t *o, size_t s, const uint8_t *c, size_t n) { if (s) a = fast_crc(a, o, s); b = fast_crc(b, c, n); }); r.crcA = ~a; r.crcB = ~b; }); }
bool job_patch(const std::string &to, std::vector<PspExt> over, std::vector<std::vector<Part>> parts, uint64_t size, std::string meta) {
  return start(4, [to, over, parts, size, meta](Job &r) {
    Bytes o; uint64_t tsize = std::max(size, g_size), pos = 0; int64_t srcRel = 0; auto num = [&](uint64_t x) { for (;;) { uint8_t y = x & 127; x >>= 7; if (!x) { o.push_back(0x80 | y); return; } o.push_back(y); x--; } }; auto same = [&](uint64_t n) { while (n) { uint64_t k = std::min<uint64_t>(n, 1 << 28); num((k - 1) * 4); n -= k; } };
    for (char c : std::string("BPS1")) o.push_back((uint8_t)c); num(g_size); num(tsize); num(meta.size()); for (char c : meta) o.push_back((uint8_t)c); Bytes old;
    for (size_t k = 0; k < over.size(); k++) { auto &e = over[k]; if (e.at < pos) throw std::runtime_error("The patch could not be made."); same(e.at - pos); size_t n = e.bytes.size(), have = e.at < g_size ? (size_t)std::min<uint64_t>(n, g_size - e.at) : 0; old.assign(have, 0); if (have && !disc_read(e.at, old.data(), have)) throw std::runtime_error("Your game file could not be read.");
      const uint8_t *b = e.bytes.data(); auto eq = [&](size_t i) { return i < have && b[i] == old[i]; }; auto P = parts[k]; if (P.empty()) P.push_back({ false, 0, n, 0 });
      for (auto &p : P) { if (p.src) { num((p.b - 1) * 4 + 2); int64_t d = (int64_t)p.c - srcRel; num((uint64_t)(d < 0 ? -d : d) * 2 + (d < 0)); srcRel = p.c + p.b; continue; }
        size_t i = p.a, end = p.a + p.b; if (end > n) throw std::runtime_error("The patch could not be made."); while (i < end) { if (eq(i)) { size_t s = i; while (i < end && eq(i)) i++; if (i - s >= 8) { num((i - s - 1) * 4); continue; } i = s; }
          size_t q = i; auto run = [&](size_t at) { if (at + 8 > end) return false; for (int z = 0; z < 8; z++) if (!eq(at + z)) return false; return true; }; while (q < end && !(eq(q) && run(q))) q++; num((q - i - 1) * 4 + 1); o.insert(o.end(), b + i, b + q); i = q; } }
      pos = e.at + n; }
    if (pos < tsize) { if (tsize > g_size) throw std::runtime_error("The patch could not be made."); same(tsize - pos); }
    uint32_t a = ~0u, b = ~0u; whole(over, tsize, [&](uint64_t, const uint8_t *q, size_t s, const uint8_t *c, size_t n) { if (s) a = fast_crc(a, q, s); b = fast_crc(b, c, n); }); r.crcA = ~a; r.crcB = ~b;
    auto w32 = [&](uint32_t v) { for (int i = 0; i < 4; i++) o.push_back((uint8_t)(v >> 8 * i)); }; w32(~a); w32(~b); w32(~fast_crc(~0u, o.data(), o.size()));
    std::wstring w = wide(to), t = w + L".part"; HANDLE f = CreateFileW(t.c_str(), GENERIC_WRITE, 0, NULL, CREATE_ALWAYS, 0, NULL); if (f == INVALID_HANDLE_VALUE) throw std::runtime_error("The file could not be written there."); DWORD k = 0; bool ok = WriteFile(f, o.data(), (DWORD)o.size(), &k, NULL) && k == o.size(); CloseHandle(f);
    if (!ok || !MoveFileExW(t.c_str(), w.c_str(), MOVEFILE_REPLACE_EXISTING)) { DeleteFileW(t.c_str()); throw std::runtime_error("The file could not be written there."); } }); }
bool job_bps(Bytes p) {
  return start(3, [p](Job &r) {
    const char *bad = "That patch file is damaged."; auto le = [&](size_t o) { return p[o] | p[o + 1] << 8 | p[o + 2] << 16 | (uint32_t)p[o + 3] << 24; };
    if (p.size() < 19 || memcmp(p.data(), "BPS1", 4)) throw std::runtime_error("That is not a BPS patch."); if (~fast_crc(~0u, p.data(), p.size() - 4) != le(p.size() - 4)) throw std::runtime_error(bad);
    size_t i = 4, end = p.size() - 12; auto num = [&]() { uint64_t d = 0, s = 1; for (;;) { if (i >= end) throw std::runtime_error(bad); uint8_t x = p[i++]; d += (x & 127) * s; if (x & 128) return d; s <<= 7; d += s; if (d > 1ull << 40) throw std::runtime_error(bad); } };
    if (num() != g_size) throw std::runtime_error("That patch was made for a different game file."); uint64_t n = num(), meta = num(); if (n > 3ull << 30 || meta > end - i) throw std::runtime_error(bad); i += meta;
    std::vector<PspExt> L; uint64_t o = 0, so = 0, to = 0, room = 0; auto put = [&](const uint8_t *d, uint64_t l) { room += l; if (room > 1ull << 30) throw std::runtime_error("That patch changes too much of the game."); if (L.empty() || L.back().at + L.back().bytes.size() != o) { L.push_back({}); L.back().at = o; } auto &b = L.back().bytes; b.insert(b.end(), d, d + l); o += l; };
    auto out = [&](uint64_t at, uint8_t *d, size_t l) { memset(d, 0, l); if (at < g_size && !disc_read(at, d, (size_t)std::min<uint64_t>(l, g_size - at))) throw std::runtime_error("Your game file could not be read."); auto it = std::upper_bound(L.begin(), L.end(), at, [](uint64_t v, const PspExt &e) { return v < e.at; }); if (it != L.begin()) --it; for (; it != L.end() && it->at < at + l; ++it) { uint64_t s = std::max(at, it->at), e = std::min(at + l, it->at + (uint64_t)it->bytes.size()); if (s < e) memcpy(d + (s - at), it->bytes.data() + (s - it->at), e - s); } };
    Bytes tmp; while (i < end) { uint64_t v = num(), l = (v >> 2) + 1; int a = v & 3; if (o + l > n) throw std::runtime_error(bad);
      if (a == 0) { if (o + l > g_size) throw std::runtime_error(bad); o += l; } else if (a == 1) { if (l > end - i) throw std::runtime_error(bad); put(&p[i], l); i += l; }
      else { uint64_t d = num(); int64_t k = (d >> 1) * (d & 1 ? -1 : 1); if (a == 2) { so += k; if (so > g_size || so + l > g_size) throw std::runtime_error(bad); if (so == o) { o += l; so += l; } else while (l) { size_t m = (size_t)std::min<uint64_t>(l, 1 << 20); tmp.resize(m); if (!disc_read(so, tmp.data(), m)) throw std::runtime_error("Your game file could not be read."); put(tmp.data(), m); so += m; l -= m; } }
        else { to += k; if (to >= o) throw std::runtime_error(bad); while (l) { size_t m = (size_t)std::min<uint64_t>(std::min<uint64_t>(l, 1 << 20), o - to); tmp.resize(m); out(to, tmp.data(), m); put(tmp.data(), m); to += m; l -= m; } } } }
    if (o != n) throw std::runtime_error(bad); uint32_t a = ~0u, b = ~0u; whole(L, std::max(n, g_size), [&](uint64_t at, const uint8_t *q, size_t s, const uint8_t *c, size_t m) { if (s) a = fast_crc(a, q, s); if (at < n) b = fast_crc(b, c, (size_t)std::min<uint64_t>(m, n - at)); });
    if (~a != le(end)) throw std::runtime_error("That patch was made for a different game file."); if (~b != le(end + 4)) throw std::runtime_error(bad); r.crcA = ~a; r.crcB = ~b; g_over = std::move(L); g_osize = n; }); }
