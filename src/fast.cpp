#undef _WIN32_WINNT
#define _WIN32_WINNT 0x0A00
#define NTDDI_VERSION 0x0A000000
#include "fast.h"
#include <cmath>
#include <algorithm>
#include <algorithm>
#include <cstring>
#define WIN32_LEAN_AND_MEAN
#include <windows.h>
#include <bcrypt.h>
#include "miniz.h"
static uint32_t u32(const uint8_t *p) { return p[0] | p[1] << 8 | p[2] << 16 | (uint32_t)p[3] << 24; }
static const int N = 4096, F = 18;
void fast_unpack(const uint8_t *src, size_t n, Bytes &out) {
  if (n < 4) { out.clear(); return; } uint32_t size = u32(src), d = 0; if (size > 256u << 20) size = 0; out.assign(size, 0); uint8_t ring[4096] = {}; int r = N - F, k = 0; size_t s = 4; unsigned flags = 0;
  while (s < n && d < size) {
    if (k % 8 == 0) flags = src[s++];
    if (flags & 1) { uint8_t c = s < n ? src[s] : 0; s++; out[d++] = c; ring[r] = c; r = (r + 1) & 4095; }
    else { int i = s < n ? src[s] : 0, j = s + 1 < n ? src[s + 1] : 0; s += 2; i |= (j & 0xF0) << 4; j = (j & 15) + 2; for (int q = 0; q <= j; q++) { uint8_t x = ring[(i + q) & 4095]; if (d < size) out[d++] = x; ring[r] = x; r = (r + 1) & 4095; } }
    flags >>= 1; k++; }
}
struct Tok { int l, s; };
static void tokens(const uint8_t *data, int len, int a, int b, std::vector<Tok> &toks) {
  static std::vector<int> head(1 << 16), prev; std::fill(head.begin(), head.end(), -1); if ((int)prev.size() < len) prev.resize(len);
  auto key = [&](int p) { return data[p] | data[p + 1] << 8 | data[p + 2] << 16; }; auto hash = [](int k) { return (unsigned)(k * 2654435761u) >> 16; };
  auto add = [&](int p) { if (p + 3 > len) return; unsigned h = hash(key(p)); prev[p] = head[h]; head[h] = p; }; auto pop = [&](int p) { head[hash(key(p))] = prev[p]; };
  auto find = [&](int d) { Tok t = { 0, 0 }; if (d + 3 > b) return t; int k = key(d), maxl = std::min(F, b - d), n = 0;
    for (int s = head[hash(k)]; s >= 0 && n < 256; s = prev[s]) { if (d - s > N - F) break; if (key(s) != k) continue; n++; int l = 3; while (l < maxl && data[s + l] == data[d + l]) l++; if (l > t.l) { t.l = l; t.s = s; if (l == maxl) break; } } return t; };
  toks.clear(); for (int p = std::max(0, a - (N - F)); p < a; p++) add(p);
  for (int d = a; d < b;) { Tok m = find(d); if (m.l >= 3 && m.l < F && d + 1 < b) { bool in = d + 3 <= len; add(d); Tok m2 = find(d + 1); if (in) pop(d); if (m2.l > m.l + 1) m = { 0, 0 }; }
    int step; if (m.l >= 3) { toks.push_back(m); step = m.l; } else { toks.push_back({ 1, -1 }); step = 1; } for (int k = d; k < d + step; k++) add(k); d += step; }
}
static void pad(std::vector<Tok> &t) {
  for (int guard = 0; t.size() % 8 && guard < 64; guard++) { int need = 8 - t.size() % 8, i = (int)t.size() - 1;
    for (; i >= 0; i--) { Tok q = t[i]; if (q.s >= 0 && q.l >= 4) { t[i] = { 1, -1 }; t.insert(t.begin() + i + 1, { q.l - 1, q.s + 1 }); break; } if (q.s >= 0 && q.l == 3 && need >= 2) { t[i] = { 1, -1 }; t.insert(t.begin() + i + 1, 2, { 1, -1 }); break; } }
    if (i < 0) return; } }
static void write(const uint8_t *data, int d, const std::vector<Tok> &t, Bytes &out) {
  for (size_t i = 0; i < t.size(); i += 8) { size_t fp = out.size(); int flags = 0; out.push_back(0); for (int k = 0; k < 8 && i + k < t.size(); k++) { Tok q = t[i + k]; if (q.s < 0) { flags |= 1 << k; out.push_back(data[d]); d++; } else { int pos = (N - F + q.s) & 4095; out.push_back(pos & 255); out.push_back(((pos >> 4) & 0xF0) | (q.l - 3)); d += q.l; } } out[fp] = flags; } }
void fast_repack(const uint8_t *orig, size_t on, const uint8_t *od, size_t dn, const uint8_t *nd, size_t nn, Bytes &out, std::vector<Piece> &pieces) {
  std::vector<std::pair<int, int>> G; { uint32_t size = u32(orig); size_t s = 4; uint32_t d = 0; while (s < on && d < size) { unsigned fl = orig[s]; G.push_back({ (int)s, (int)d }); s++; for (int t = 0; t < 8 && s < on && d < size; t++) { if (fl & 1) { s++; d++; } else { d += (s + 1 < on ? orig[s + 1] & 15 : 0) + 3; s += 2; } fl >>= 1; } } G.push_back({ (int)s, (int)std::min(d, size) }); }
  std::vector<int> diffs; int L = (int)std::max(dn, nn); for (int i = 0; i < L; i++) if (i >= (int)dn || i >= (int)nn || od[i] != nd[i]) diffs.push_back(i);
  out.clear(); pieces.clear(); for (int i = 0; i < 4; i++) out.push_back((uint8_t)(nn >> (8 * i)));
  if (diffs.empty() && nn == dn) { out.insert(out.end(), orig + 4, orig + on); pieces.push_back({ 0, 0, 4, 0 }); pieces.push_back({ 2, 4, (uint32_t)on - 4, 0 }); return; }
  size_t gi = 0, di = 0; int pos = 4; std::vector<Tok> toks;
  auto copy = [&](int to) { if (to > pos) { pieces.push_back({ 1, (uint32_t)pos, (uint32_t)(to - pos), (uint32_t)out.size() }); for (int k = pos; k < to; k++) out.push_back(k < (int)on ? orig[k] : 0); pos = to; } };
  while (di < diffs.size()) {
    int lo = diffs[di]; while (gi + 2 < G.size() && G[gi + 1].second <= lo) gi++; copy(G[gi].first); int start = G[gi].second, hi = lo; size_t k2 = gi; bool ok = false;
    while (!ok) { while (di < diffs.size() && diffs[di] <= hi + N) { hi = diffs[di]; di++; } k2 = gi; while (k2 + 1 < G.size() && G[k2].second < hi + N + 1) k2++;
      if (G[k2].second >= hi + N + 1 && G[k2].second < (int)std::min(dn, nn) && k2 + 1 < G.size()) { if (di < diffs.size() && diffs[di] < G[k2].second) { hi = diffs[di]; continue; } ok = true; } else break; }
    int end = ok ? G[k2].second : (int)nn; uint32_t from = (uint32_t)out.size(); tokens(nd, (int)nn, start, end, toks); if (ok) pad(toks); write(nd, start, toks, out); pieces.push_back({ 0, from, (uint32_t)out.size() - from, 0 });
    if (ok) { pos = G[k2].first; gi = k2; } else { pos = (int)on; break; } }
  copy((int)on); pieces.insert(pieces.begin(), { 0, 0, 4, 0 });
}
uint32_t fast_crc(uint32_t c, const uint8_t *d, size_t n) {
  static uint32_t T[8][256]; if (!T[0][1]) { for (int i = 0; i < 256; i++) { uint32_t v = i; for (int k = 0; k < 8; k++) v = v & 1 ? 0xEDB88320u ^ v >> 1 : v >> 1; T[0][i] = v; } for (int i = 0; i < 256; i++) for (int k = 1; k < 8; k++) T[k][i] = T[0][T[k - 1][i] & 255] ^ T[k - 1][i] >> 8; }
  while (n >= 8) { uint32_t a = c ^ u32(d), b = u32(d + 4); c = T[7][a & 255] ^ T[6][a >> 8 & 255] ^ T[5][a >> 16 & 255] ^ T[4][a >> 24] ^ T[3][b & 255] ^ T[2][b >> 8 & 255] ^ T[1][b >> 16 & 255] ^ T[0][b >> 24]; d += 8; n -= 8; }
  while (n--) c = T[0][(c ^ *d++) & 255] ^ c >> 8; return c; }
bool fast_tim2(const uint8_t *c, size_t len, size_t o, int *W, int *H, Bytes &out) {
  if (o + 40 > len || memcmp(c + o, "TIM2", 4)) return false; size_t p = o + 16; uint32_t clut = u32(c + p + 4), img = u32(c + p + 8), hsz = c[p + 12] | c[p + 13] << 8; int it = c[p + 19], w = c[p + 20] | c[p + 21] << 8, h = c[p + 22] | c[p + 23] << 8;
  if ((it != 5 && it != 4) || h % 8 || (it == 5 ? w % 16 : w % 32) || p + hsz + img + (size_t)clut > len) return false;
  size_t px = p + hsz, pal = px + img; bool four = it == 4; int per = four ? w / 32 : w / 16; out.assign((size_t)w * h * 4, 0); auto at = [&](size_t i) { return i < len ? c[i] : 0; };
  for (int y = 0; y < h; y++) for (int x = 0; x < w; x++) { int ix; if (four) { size_t nb = (size_t)((y >> 3) * per + (x >> 5)) * 256 + (y & 7) * 32 + (x & 31); int by = at(px + (nb >> 1)); ix = nb & 1 ? by >> 4 : by & 15; } else ix = at(px + (size_t)((y >> 3) * per + (x >> 4)) * 128 + (y & 7) * 16 + (x & 15));
    size_t q = pal + ix * 4, t = ((size_t)y * w + x) * 4; out[t] = at(q); out[t + 1] = at(q + 1); out[t + 2] = at(q + 2); out[t + 3] = std::min(255, at(q + 3) * 2); }
  *W = w; *H = h; return true; }
bool fast_hash(int bits, const uint8_t *d, size_t n, uint8_t *out) { return BCryptHash(bits == 1 ? BCRYPT_SHA1_ALG_HANDLE : BCRYPT_SHA256_ALG_HANDLE, NULL, 0, (PUCHAR)d, (ULONG)n, out, bits == 1 ? 20 : 32) >= 0; }
bool fast_aes(bool enc, const uint8_t *key, const uint8_t *iv, const uint8_t *d, size_t n, uint8_t *out) {
  BCRYPT_KEY_HANDLE k; uint8_t v[16]; memcpy(v, iv, 16); if (BCryptGenerateSymmetricKey(BCRYPT_AES_CBC_ALG_HANDLE, &k, NULL, 0, (PUCHAR)key, 16, 0) < 0) return false; ULONG got = 0;
  NTSTATUS r = enc ? BCryptEncrypt(k, (PUCHAR)d, (ULONG)n, NULL, v, 16, out, (ULONG)n, &got, 0) : BCryptDecrypt(k, (PUCHAR)d, (ULONG)n, NULL, v, 16, out, (ULONG)n, &got, 0); BCryptDestroyKey(k); return r >= 0 && got == n; }

void fast_map(int w, int h, int cs, const uint16_t *a, const uint16_t *b, const uint8_t *const sheet[4], const int sw[4], const int shh[4], Bytes &out) {
  int st = 32 / cs, W = w * cs; out.assign((size_t)W * h * cs * 4, 0);
  for (int L = 0; L < 2; L++) { const uint16_t *P = L ? b : a; for (int cy = 0; cy < h; cy++) for (int cx = 0; cx < w; cx++) {
    int v = P[cy * w + cx] & 0x3FF, k = v >> 8; if (!v || !sheet[k]) continue; int t = v & 255, per = sw[k] / 32; if (per < 1 || t >= per * (shh[k] / 32)) continue; int tx = t % per * 32, ty = t / per * 32;
    for (int y = 0; y < cs; y++) { const uint8_t *s = sheet[k] + ((size_t)(ty + y * st) * sw[k] + tx) * 4; uint8_t *d = &out[((size_t)(cy * cs + y) * W + cx * cs) * 4]; for (int x = 0; x < cs; x++, s += st * 4, d += 4) if (s[3]) { d[0] = s[0]; d[1] = s[1]; d[2] = s[2]; d[3] = 255; } } } } }
static inline int mul255(int a, int b) { int p = a * b + 128; return (p + (p >> 8)) >> 8; }
static uint8_t back(int c, int a) { volatile float k = 1.0f / 255, i = a * k, q = c * k; i = 1.0f / i; q = q * i; q = q * 255.0f; return (uint8_t)std::min(255.0f, std::nearbyintf(q)); }   // the browser's own rounding (without the graphics card): halves go to the even number
void fast_blit(const Blit &b) {
  int x0 = std::max(0, (int)std::lround(b.x)), y0 = std::max(0, (int)std::lround(b.y)), x1 = std::min(b.dw, (int)std::lround(b.x + b.w)), y1 = std::min(b.dh, (int)std::lround(b.y + b.h)); if (x1 <= x0 || y1 <= y0 || b.w <= 0 || b.h <= 0) return;
  double fx = b.sW / b.w, fy = b.sH / b.h; bool plain = std::fabs(fx - 1) < 1e-9 && std::fabs(fy - 1) < 1e-9, soft = b.smooth && !plain;
  auto px = [&](int x, int y, double *o, double k) { x = std::clamp(x, 0, b.sw - 1); y = std::clamp(y, 0, b.sh - 1); const uint8_t *p = b.s + ((size_t)y * b.sw + x) * 4; double a = p[3] * k; o[0] += p[0] * a; o[1] += p[1] * a; o[2] += p[2] * a; o[3] += a; };
  for (int y = y0; y < y1; y++) for (int x = x0; x < x1; x++) {
    double cx = b.sx + (x + .5 - b.x) * fx, cy = b.sy + (y + .5 - b.y) * fy; double r, g, bl, a;   // colour 0..255, a 0..1
    if (!soft) { int ix = (int)std::floor(cx), iy = (int)std::floor(cy); if (ix < 0 || iy < 0 || ix >= b.sw || iy >= b.sh) continue; const uint8_t *p = b.s + ((size_t)iy * b.sw + ix) * 4; if (!p[3]) continue; r = p[0]; g = p[1]; bl = p[2]; a = p[3]; }
    else { double o[4] = { 0, 0, 0, 0 }, n = 0; if (fx > 1 || fy > 1) { double ux = std::max(fx, 1.0), uy = std::max(fy, 1.0), ax = cx - ux / 2, bx = cx + ux / 2, ay = cy - uy / 2, by = cy + uy / 2; for (int j = (int)std::floor(ay); j < by; j++) for (int i = (int)std::floor(ax); i < bx; i++) { double k = (std::min(bx, i + 1.0) - std::max(ax, (double)i)) * (std::min(by, j + 1.0) - std::max(ay, (double)j)); if (k > 0) { px(i, j, o, k); n += k; } } }
      else { double u = cx - .5, v = cy - .5; int i = (int)std::floor(u), j = (int)std::floor(v); u -= i; v -= j; px(i, j, o, (1 - u) * (1 - v)); px(i + 1, j, o, u * (1 - v)); px(i, j + 1, o, (1 - u) * v); px(i + 1, j + 1, o, u * v); n = 1; }
      if (n <= 0 || o[3] <= 0) continue; r = o[0] / o[3]; g = o[1] / o[3]; bl = o[2] / o[3]; a = o[3] / n; }
    a *= b.alpha; uint8_t *d = b.d + ((size_t)y * b.dw + x) * 4;
    if (b.atop) { double t = a / 255; d[0] = (uint8_t)std::lround(r * t + d[0] * (1 - t)); d[1] = (uint8_t)std::lround(g * t + d[1] * (1 - t)); d[2] = (uint8_t)std::lround(bl * t + d[2] * (1 - t)); continue; }
    if (a >= 254.5) { d[0] = (uint8_t)std::lround(r); d[1] = (uint8_t)std::lround(g); d[2] = (uint8_t)std::lround(bl); d[3] = 255; continue; }
    int ia = (int)std::lround(a); if (!ia) continue; int pr = mul255((int)std::lround(r), ia), pg = mul255((int)std::lround(g), ia), pb = mul255((int)std::lround(bl), ia), da = d[3];   // as the browser keeps it: colour times how solid
    if (da) { int k = 255 - ia; pr += mul255(mul255(d[0], da), k); pg += mul255(mul255(d[1], da), k); pb += mul255(mul255(d[2], da), k); ia += mul255(da, k); if (ia > 255) ia = 255; }
d[0] = back(pr, ia); d[1] = back(pg, ia); d[2] = back(pb, ia); d[3] = (uint8_t)ia; } }
