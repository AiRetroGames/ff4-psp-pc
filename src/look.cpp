// The light over the land. Every frame the game draws a map square by square, then the people, then what covers people (roofs, tree tops),
// then one sheet over the whole screen for its own fades, then windows and text. So what each dot of the picture is can be known exactly.
#include "look.h"
#include <chrono>
#include <algorithm>
#include <atomic>
#include <cmath>
#include <cstdio>
#include <cstring>
#include <ctime>
#include <mutex>
#include <map>
#include <vector>
#include "Core/MemMap.h"
#include "Core/HLE/sceDisplay.h"
#include "GPU/GPUState.h"
#include "GPU/Math3D.h"
#include "GPU/Common/VertexDecoderCommon.h"
extern void (*g_drawHook)(const void *, const void *, int, int, const VertexDecoder *, uint32_t);   // DrawEngineCommon.cpp (our patch)
extern void (*g_frameHook)(int); extern std::atomic<int> g_framesShown, g_framesMade;                            // libretro.cpp (our patch)

enum { W = 480, H = 272 };
static float cl(float v, float a, float b) { return v < a ? a : v > b ? b : v; }
static float ss(float a, float b, float x) { x = cl((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }
static float mix(float a, float b, float t) { return a + (b - a) * t; }

// ---------- the clock
static char g_mode[8] = "off"; static double g_hour = 9; static bool g_jump = true; static unsigned g_tick, g_eased; static float g_amt;
bool look_lit() { return strcmp(g_mode, "off") != 0; }
void look_hour(double h) { g_hour = fmod(h + 24, 24); }
static double hour() {
	if (!strcmp(g_mode, "clock")) { time_t t = time(nullptr); struct tm *q = localtime(&t); return q ? q->tm_hour + q->tm_min / 60. : 12; }
	if (!strcmp(g_mode, "day")) { double d = fmod(g_hour, 24) / 24; return 7 + 10 * (d < .5 ? 2 * d : 2 - 2 * d); }   // the sun goes over and back, no night
	return g_hour; }
double look_hourNow() { return hour(); }
void look_jump() { g_jump = true; }

// ---------- the place: the game keeps the whole file of a place in memory, with a list of names in front. Tile sheets, maps, walls
static uint8_t *ram(uint32_t a, uint32_t n) { return Memory::IsValidRange(a, n) ? Memory::GetPointerWriteUnchecked(a) : nullptr; }
#include "place.h"
static const Entry *entryOf(uint32_t tex) { for (auto &e : P.e) if (e.at == tex - 64) return &e; return nullptr; }
static bool placeOk() { for (auto &f : P.files) { uint8_t *q = ram(f.base + 16, 48); if (!q || (int)(rd32(f.base) & 0xFFFF) != f.n || rd32(f.base + 4) != f.at || strncasecmp((char *)q, f.name.c_str(), 47)) return false; } return !P.files.empty(); }   // still the same files in memory

// ---------- what the game draws
struct Vert { float x, y, u, v; };
struct Tex { const uint8_t *p, *pal; int w, h, stride, fmt, cfmt, mask, shift, start; bool swz, ok; };
struct Quad { Vert v[4]; int n, prim, sheet; uint32_t col; Tex t; };
enum { HW = W / 4, HH = H / 4 };
struct Pic {   // what is known of one picture of the game
	uint8_t k[W * H]; float hot[HH][HW][3]; int in; bool haze, air; bool scene, done, sun, world, clouds, own, wide; uint32_t veil; float cx, cy, hx, hy; bool hero; int nl; float lx[12], ly[12]; int rows; float ry[40], rw[40], col; char name[48]; float fit; int tiles; };
static Pic g_pic[2]; static int g_now = -1; static std::vector<Quad> g_q; static bool g_after; static std::map<uint32_t, uint32_t> g_lone; static int g_loneWait;   // g_lone: pictures that belong to no list, with a mark of what was there; looked for again when that changes, and now and then
static std::mutex g_m; static Pic g_ring[8]; static int g_ringNo[8]; static Pic g_show; static bool g_has;

static uint32_t clutColor(const Tex &t, int i) { i = ((i >> t.shift) & t.mask) | t.start; if (t.cfmt == 3) return ((const uint32_t *)t.pal)[i]; uint16_t c = ((const uint16_t *)t.pal)[i]; int a = t.cfmt == 0 ? 255 : t.cfmt == 1 ? (c >> 15) * 255 : (c >> 12) * 17; return (uint32_t)a << 24; }
static int alphaAt(const Tex &t, int x, int y) {   // 0..255, how much of the picture is there
	if (!t.ok) return 255; x &= t.w - 1; y &= t.h - 1; int i;
	if (t.fmt == 4) { int bx = t.stride / 2, o = t.swz ? ((y >> 3) * (bx >> 4) + (x >> 5)) * 128 + (y & 7) * 16 + (x >> 1 & 15) : y * bx + (x >> 1); i = t.p[o] >> (x & 1 ? 4 : 0) & 15; }
	else i = t.p[t.swz ? swiz(x, y, t.stride) : y * t.stride + x];
	int a = clutColor(t, i) >> 24; return t.cfmt == 3 ? std::min(255, a * 2) : a; }
static Tex texNow() {
	Tex t = {}; t.w = gstate.getTextureWidth(0); t.h = gstate.getTextureHeight(0); t.fmt = gstate.getTextureFormat(); uint32_t a = gstate.getTextureAddress(0); t.stride = std::max<int>(gstate.texbufwidth[0] & 0x7FF, t.fmt == 4 ? 32 : 16); t.swz = gstate.isTextureSwizzled();
	if (t.fmt != 4 && t.fmt != 5) return t; t.cfmt = gstate.getClutPaletteFormat(); t.mask = gstate.getClutIndexMask(); t.shift = gstate.getClutIndexShift(); t.start = gstate.getClutIndexStartPos(); int rows = (t.h + 7) & ~7;
	t.p = ram(a, (uint32_t)(t.stride * rows) >> (t.fmt == 4)); t.pal = ram(gstate.getClutAddress(), t.cfmt == 3 ? 64 : 32); t.ok = t.p && t.pal; if (t.ok && t.fmt == 5 && !ram(gstate.getClutAddress(), t.cfmt == 3 ? 1024 : 512)) t.ok = false; return t; }
template <class F> static void triangle(const Vert &a, const Vert &b, const Vert &c, F put) {
	float ar = (b.x - a.x) * (c.y - a.y) - (c.x - a.x) * (b.y - a.y); if (fabsf(ar) < .01f) return; int x0 = std::max(0, (int)ceilf(std::min({ a.x, b.x, c.x }) - .5f)), x1 = std::min(W - 1, (int)floorf(std::max({ a.x, b.x, c.x }) - .5f)), y0 = std::max(0, (int)ceilf(std::min({ a.y, b.y, c.y }) - .5f)), y1 = std::min(H - 1, (int)floorf(std::max({ a.y, b.y, c.y }) - .5f));
	float i = 1 / ar, dx1 = (c.y - a.y) * i, dx2 = -(b.y - a.y) * i; for (int y = y0; y <= y1; y++) for (int x = x0; x <= x1; x++) { float px = x + .5f - a.x, py = y + .5f - a.y, s = px * dx1 - py * (c.x - a.x) * i, t = px * dx2 + py * (b.x - a.x) * i; if (s < -.0005f || t < -.0005f || s + t > 1.0005f) continue; put(x, y, a.u + s * (b.u - a.u) + t * (c.u - a.u), a.v + s * (b.v - a.v) + t * (c.v - a.v)); } }
template <class F> static void shape(const Quad &q, F put) {
	if (q.prim == 6 && q.n == 2) { Vert a = q.v[0], d = q.v[1], b = a, c = a; b.x = d.x; b.u = d.u; c.y = d.y; c.v = d.v; triangle(a, b, c, put); triangle(b, c, d, put); return; }
	if (q.n >= 3) triangle(q.v[0], q.v[1], q.v[2], put); if (q.n == 4) { if (q.prim == 5) triangle(q.v[0], q.v[2], q.v[3], put); else triangle(q.v[1], q.v[2], q.v[3], put); } }

// Where the map stands: the tiles on the screen fit the map in one place only (the square of the hero decides where the land repeats itself)
static struct { uint32_t base; int map; int cx, cy; } C;
static bool findMap(int ox, int oy, const std::vector<int> &pick, float *fit) {   // ox, oy: how far the squares are off the corner of the screen
	int n = (int)pick.size(); if (n < 12) return false; int may = n / 5; int hx, hy; heroAt(hx, hy);
	auto test = [&](const Map &m, int cx, int cy, int limit) { int bad = 0, off = 0; for (int i : pick) { const Quad &q = g_q[i]; int x = cx + ((int)lroundf(q.v[0].x) - ox) / 32, y = cy + ((int)lroundf(q.v[0].y) - oy) / 32, v = P.sheets[q.sheet].bank * 256 + (int)lroundf(q.v[0].v / 32) * 16 + (int)lroundf(q.v[0].u / 32); int at = y * m.w + x;
		if (x < 0 || y < 0 || x >= m.w || y >= m.h) { if (++off > n * 2 / 3) return n; } else if ((m.cell[0][at] & 0x3FF) != v && (m.cell[1][at] & 0x3FF) != v && ++bad > limit) return bad; } return bad; };   // what is drawn past the edge of the map says nothing
	int bm = -1, bx = 0, by = 0, bb = may + 1; float bd = 1e9;
	if (C.base == P.files[0].base && C.map < (int)P.maps.size()) for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { int b = test(P.maps[C.map], C.cx + i, C.cy + j, may); float d = (float)(abs(i) + abs(j)); if (b < bb || (b == bb && d < bd)) { bb = b; bd = d; bm = C.map; bx = C.cx + i; by = C.cy + j; } }
	static int rest = 0; static uint32_t restAt = 0; if (rest > 0) rest--; if (restAt != P.files[0].base + g_q[pick[0]].sheet) rest = 0; bool poor = bm < 0 || bb > n / 20;
	if (poor && !rest) for (int k = 0; k < (int)P.maps.size(); k++) { const Map &m = P.maps[k]; if (!starts(P.sheets[g_q[pick[0]].sheet].name, m.name.substr(0, m.name.find('_') + 1).c_str())) continue; for (int y = -8; y < m.h; y++) for (int x = -15; x < m.w; x++) { int b = test(m, x, y, std::min(may, bb)); float d = 9 + fabsf(x + 7.f - hx) + fabsf(y + 4.f - hy); if (b < bb || (b == bb && d < bd)) { bb = b; bd = d; bm = k; bx = x; by = y; } } }
	if (poor && !rest && (bm < 0 || bb > n / 20)) { rest = 15; restAt = P.files[0].base + g_q[pick[0]].sheet; }   // nothing fits well: a full search takes long, so not again for every picture
	if (bm < 0) return false; C = { P.files[0].base, bm, bx, by }; *fit = 1 - (float)bb / n; return true; }

static bool glows(const uint8_t *c) { return c[0] > 185 && c[0] > c[2] + 90 && c[1] > 60; }   // fire and lava
static void drawScene(Pic &p) {   // everything up to the game's fade, now that all of it is known
	std::vector<int> pick; int ox = 0, oy = 0, first = -1, people = -1; bool world = false; p.tiles = 0;
	for (int i = 0; i < (int)g_q.size(); i++) { Quad &q = g_q[i]; if (q.sheet >= 0) { p.tiles++; world |= P.sheets[q.sheet].world; if (first < 0) first = i; if (people < 0 && P.sheets[q.sheet].bank < 2) pick.push_back(i); uint32_t c = q.col; if ((c & 255) < 0xE8 || (c >> 8 & 255) < 0xE8 || (c >> 16 & 255) < 0xE8) p.own = true; } else if (first >= 0 && people < 0 && q.sheet == -1) people = i; }
	if (first < 0) return; p.scene = true; p.world = world; { const std::string &n = P.sheets[g_q[first].sheet].name; if (p.clouds && starts(n, "ship_")) p.air = true; else if (starts(n, "ship_e")) p.own = true; } const Map *m = nullptr;
	if (world) { p.sun = starts(P.sheets[g_q[first].sheet].name, "wm_earth"); if (starts(P.sheets[g_q[first].sheet].name, "wm_under")) p.in = UNDER; strcpy(p.name, p.in ? "world below" : "world"); }   // the Moon keeps its own light
	else { const Vert &a = g_q[first].v[0]; ox = ((int)lroundf(a.x) % 32 + 32) % 32; oy = ((int)lroundf(a.y) % 32 + 32) % 32; if (findMap(ox, oy, pick, &p.fit)) { m = &P.maps[C.map]; p.sun = m->sun; p.cx = C.cx * 32.f - ox; p.cy = C.cy * 32.f - oy; snprintf(p.name, sizeof p.name, "%s", m->name.c_str()); } 
		else { const std::string &q = P.sheets[g_q[first].sheet].name; std::string pre = q.substr(0, q.find('_') + 1); int got = -1; bool same = true; if (std::none_of(P.maps.begin(), P.maps.end(), [&](const Map &k) { return starts(k.name, pre.c_str()); })) pre.clear();   // the game changed too many squares to tell which map it is: fine when every map it can be has the same kind of light
			for (int k = 0; k < (int)P.maps.size(); k++) if (starts(P.maps[k].name, pre.c_str())) { if (got < 0) got = k; else same &= P.maps[k].sun == P.maps[got].sun && P.maps[k].in == P.maps[got].in; }
			if (got >= 0 && same) { if (C.base != P.files[0].base || C.map >= (int)P.maps.size() || !starts(P.maps[C.map].name, pre.c_str())) C = { P.files[0].base, got, 0, 0 }; m = &P.maps[C.map]; p.sun = m->sun; p.cx = C.cx * 32.f - ox; p.cy = C.cy * 32.f - oy; snprintf(p.name, sizeof p.name, "%s", m->name.c_str()); } } }
	if (p.air) p.sun = true; if (m && !p.sun) p.in = m->in;   // in the air only the color of the hour: what lies below is far away
	 if (!p.sun && !p.in) return; memset(p.k, FAR, sizeof p.k); if (m) { const std::string &n = P.sheets[g_q[first].sheet].name; std::string fam = n.substr(0, n.rfind('_')); if (P.known != C.map || P.set != fam) townSheets(C.map, fam); } float best = 1e9; float wantX = 224, wantY = 124; if (m) { int hx, hy, fx, fy; if (heroAt(hx, hy, &fx, &fy)) { wantX = fx - p.cx; wantY = fy - p.cy - 4; } }
	bool folk = false; uint8_t *K = p.k; std::vector<std::pair<float, float>> tops;
	for (Quad &q : g_q) {
		if (q.sheet >= 0) { const Sheet &s = P.sheets[q.sheet]; const uint8_t *pal, *px = sheetPix(s, &pal); if (!px) continue;
			if (world) { shape(q, [&](int x, int y, float u, float v) { int a = (int)u & 511, b = (int)v & 511; if (pal[px[swiz(a, b, 512)] * 4 + 3] < 64) return; const uint8_t *c = pal + px[swiz(a, b, 512)] * 4; if (!s.kind.empty()) K[y * W + x] = s.kind[b * 512 + a]; if ((p.in || s.bank == 2) && glows(c)) { float *e = p.hot[y / 4][x / 4]; for (int j = 0; j < 3; j++) e[j] += c[j] / 4080.f; K[y * W + x] = HOT; } });
				if (s.bank < 3 && p.rows < 40) { float w = fabsf(q.v[1].x - q.v[0].x) + fabsf(q.v[2].x - q.v[0].x); (void)w; float y0 = std::min({ q.v[0].y, q.v[1].y, q.v[2].y, q.v[3].y }), xa = 1e9, xb = -1e9; for (auto &v : q.v) if (v.y < y0 + 1) { xa = std::min(xa, v.x); xb = std::max(xb, v.x); } bool had = false; for (int i = 0; i < p.rows; i++) had |= fabsf(p.ry[i] - y0) < 2; if (!had && xb - xa > 4) { p.ry[p.rows] = y0; p.rw[p.rows] = xb - xa; if (fabsf(y0 - 136) < 20) p.col = (240 - xa) / (xb - xa); p.rows++; } }
				continue; }
			if (s.kind.empty() || p.air) continue; shape(q, [&](int x, int y, float u, float v) { int a = (int)u & 511, b = (int)v & 511; const uint8_t *c = pal + px[swiz(a, b, 512)] * 4; if (c[3] < 64) return; K[y * W + x] = folk ? (uint8_t)SOLID : s.kind[b * 512 + a]; float *e = p.hot[y / 4][x / 4];
				if (s.bank == 2 && glows(c)) { for (int j = 0; j < 3; j++) e[j] += c[j] / 4080.f; K[y * W + x] = HOT; } }); continue; }
		if (q.sheet == -1) { folk = true; float mx = (q.v[0].x + q.v[3].x) / 2, my = (q.v[0].y + q.v[3].y) / 2; if ((q.col >> 24) < 0xA0) { tops.push_back({ mx, my }); continue; }   // the game's own shadow and mirror picture under a person
			float lowest = 1e9; for (auto &t : tops) if (fabsf(t.first - mx) < 14 && t.second - my > -12) lowest = std::min(lowest, t.second - my); bool fly = world && lowest > 26 && lowest < 120;   // its own shadow is far below it: an airship
			shape(q, [&](int x, int y, float u, float v) { if (alphaAt(q.t, (int)floorf(u), (int)floorf(v)) >= 96) K[y * W + x] = (uint8_t)(fly ? FLYER : ACTOR); }); float x = std::min(q.v[0].x, q.v[3].x), y = std::min(q.v[0].y, q.v[3].y), d = fabsf(x - wantX) + fabsf(y - wantY); if (d < best) { best = d; p.hx = (q.v[0].x + q.v[3].x) / 2; p.hy = (q.v[0].y + q.v[3].y) / 2; } } }
	p.hero = best < 60 || fabsf(p.hx - 240) + fabsf(p.hy - 140) < 7;   // the screen follows the leader
	for (int i = 1; i < p.rows; i++) for (int j = i; j && p.ry[j] < p.ry[j - 1]; j--) { std::swap(p.ry[j], p.ry[j - 1]); std::swap(p.rw[j], p.rw[j - 1]); }
}

// what it costs, for the tests: 0 = while the game draws, 1 = making the light, 2 = the video card (added by app.cpp)
static double g_cost[3][3], g_part = 0; static std::mutex g_costLock;
static double ms() { return std::chrono::duration<double, std::milli>(std::chrono::steady_clock::now().time_since_epoch()).count(); }
void look_cost(int k, double t) { std::lock_guard<std::mutex> l(g_costLock); g_cost[k][0] += t; g_cost[k][1]++; if (t > g_cost[k][2]) g_cost[k][2] = t; }
std::string look_costs() { std::lock_guard<std::mutex> l(g_costLock); char b[200]; int n = 0; for (auto &c : g_cost) n += snprintf(b + n, sizeof b - n, "%.2f/%.2f ms (%d)  ", c[0] / std::max(1., c[1]), c[2], (int)c[1]); memset(g_cost, 0, sizeof g_cost); return b; }
struct Timed { double t = ms(); ~Timed() { g_part += ms() - t; } };
static uint32_t markOf(uint32_t tex) { uint32_t h = 2166136261u; for (uint32_t o : { 0u, 0x40000u, 0x40100u, 0x9000u, 0x21000u }) if (uint8_t *q = ram(tex - 64 + o, 64)) for (int i = 0; i < 64; i += 4) { uint32_t v; memcpy(&v, q + i, 4); h = (h ^ v) * 16777619u; } return h; }
static void finish() { if (g_now < 0 || g_after) return; g_after = true; g_pic[g_now].done = true; drawScene(g_pic[g_now]); g_q.clear(); }   // the scene is complete: all that follows is text boxes

static void drawHook(const void *vv, const void *ii, int prim, int count, const VertexDecoder *, uint32_t) { Timed timed;
	uint32_t fb = gstate.getFrameBufAddress() & 0x1FFFFF; int b = fb == 0 ? 0 : fb == 0x88000 ? 1 : -1; if (b < 0 || count < 2) return;
	uint32_t t = gstate.vertType; int tc = t & 3, co = t >> 2 & 7, nr = t >> 5 & 3, po = t >> 7 & 3, ix = t >> 11 & 3; bool thr = t >> 23 & 1; if (!po || (t >> 9 & 3)) return;
	int o = 0, al = 1; auto put = [&](int sz, int n) { o = (o + sz - 1) & ~(sz - 1); int r = o; o += sz * n; if (sz > al) al = sz; return r; };
	int uo = tc ? put(tc == 3 ? 4 : tc, 2) : 0, cc = co ? put(co == 7 ? 4 : 2, 1) : 0; if (nr) put(nr == 3 ? 4 : nr, 3); int p0 = put(po == 3 ? 4 : po, 3), sz = (o + al - 1) & ~(al - 1);
	float M[16]; if (!thr) { float w[16], v[16], p[16], a[16]; ConvertMatrix4x3To4x4(w, gstate.worldMatrix); ConvertMatrix4x3To4x4(v, gstate.viewMatrix); memcpy(p, gstate.projMatrix, 64);
		auto mul = [](float *r, const float *A, const float *B) { float q[16]; for (int i = 0; i < 4; i++) for (int j = 0; j < 4; j++) { q[i * 4 + j] = 0; for (int k = 0; k < 4; k++) q[i * 4 + j] += A[i * 4 + k] * B[k * 4 + j]; } memcpy(r, q, 64); }; mul(a, w, v); mul(M, a, p); }
	uint32_t col = gstate.getMaterialAmbientRGBA();
	auto vert = [&](int i) { int k = ix && ii ? ix == 1 ? ((const uint8_t *)ii)[i] : ((const uint16_t *)ii)[i] : i; const uint8_t *q = (const uint8_t *)vv + k * sz; float u = 0, v = 0, x, y, z;
		if (tc == 3) { u = ((const float *)(q + uo))[0]; v = ((const float *)(q + uo))[1]; } else if (tc == 2) { u = ((const uint16_t *)(q + uo))[0]; v = ((const uint16_t *)(q + uo))[1]; if (!thr) { u /= 32768; v /= 32768; } } else if (tc) { u = q[uo]; v = q[uo + 1]; if (!thr) { u /= 128; v /= 128; } }
		if (!thr) { u = (u * getFloat24(gstate.texscaleu) + getFloat24(gstate.texoffsetu)) * gstate.getTextureWidth(0); v = (v * getFloat24(gstate.texscalev) + getFloat24(gstate.texoffsetv)) * gstate.getTextureHeight(0); }
		if (po == 3) { const float *g = (const float *)(q + p0); x = g[0]; y = g[1]; z = g[2]; } else if (po == 2) { const int16_t *g = (const int16_t *)(q + p0); x = g[0]; y = g[1]; z = g[2]; if (!thr) { x /= 32768; y /= 32768; z /= 32768; } } else { const int8_t *g = (const int8_t *)(q + p0); x = g[0]; y = g[1]; z = g[2]; if (!thr) { x /= 128; y /= 128; z /= 128; } }
		if (!thr) { float r[4]; for (int j = 0; j < 4; j++) r[j] = x * M[j] + y * M[4 + j] + z * M[8 + j] + M[12 + j]; float d = fabsf(r[3]) < 1e-6f ? 1e-6f : r[3]; x = r[0] / d * gstate.getViewportXScale() + gstate.getViewportXCenter() - gstate.getOffsetX(); y = r[1] / d * gstate.getViewportYScale() + gstate.getViewportYCenter() - gstate.getOffsetY(); }
		if (co == 7) col = *(const uint32_t *)(q + cc); return Vert{ cl(x, -4000, 4000), cl(y, -4000, 4000), u, v }; };
	bool all = false; if (thr && prim == 6 && count == 2) { Vert a = vert(0), c = vert(1); all = std::min(a.x, c.x) <= 0 && std::min(a.y, c.y) <= 0 && std::max(a.x, c.x) >= 480 && std::max(a.y, c.y) >= 272; }
	if (b != g_now || (all && gstate.isModeClear())) { finish(); g_now = b; g_after = false; g_q.clear(); memset(&g_pic[b], 0, sizeof(Pic)); if (!P.files.empty() && !placeOk()) { P = Place(); g_lone.clear(); } if (++g_loneWait > 90) { g_loneWait = 0; g_lone.clear(); } }   // a new picture begins
	Pic &p = g_pic[b]; if (gstate.isModeClear()) { if (count == 2 && prim == 6 && !g_q.empty()) finish(); return; }   // a text box begins by wiping its part
	if (all && !gstate.isTextureMapEnabled()) { finish(); if (col >> 24 > p.veil >> 24) p.veil = col; p.done = true; return; }   // the game's own fade: the scene is complete
	Quad q; q.prim = prim; q.sheet = -1; uint32_t tex = gstate.isTextureMapEnabled() ? gstate.getTextureAddress(0) : 0; bool pict = tex >= 0x04000000 && tex < 0x04178000;   // (a picture made of the screen itself)
	if (g_after) { if (pict || (!p.sun && !p.in) || (prim < 3)) return; q.t = tex ? texNow() : Tex(); int step = prim == 3 ? 3 : prim == 6 ? 2 : 0;
		auto box = [&] { q.col = col; if (q.col >> 24 < 48) return; int va = q.col >> 24; shape(q, [&](int x, int y, float u, float v) { if (alphaAt(q.t, (int)floorf(u), (int)floorf(v)) * va >= 60 * 255) p.k[y * W + x] = BOX; }); };
		if (step) { for (int i = 0; i + step <= count && i < 600; i += step) { q.n = step; for (int j = 0; j < step; j++) q.v[j] = vert(i + j); box(); } } else if (prim == 5) { q.n = 3; q.v[0] = vert(0); for (int i = 1; i + 1 < count; i++) { q.v[1] = vert(i); q.v[2] = vert(i + 1); box(); } } else { q.n = 3; for (int i = 0; i + 2 < count; i++) { for (int j = 0; j < 3; j++) q.v[j] = vert(i + j); box(); } } return; }
	if (thr || prim != 4 || count != 4 || !tex || pict || g_q.size() > 3000) return; q.n = 4; for (int i = 0; i < 4; i++) q.v[i] = vert(i); q.col = col; if (fabsf((q.v[1].x - q.v[0].x) * (q.v[2].y - q.v[0].y) - (q.v[2].x - q.v[0].x) * (q.v[1].y - q.v[0].y)) < 4) return;
	bool sheet = gstate.getTextureFormat() == GE_TFMT_CLUT8 && gstate.getTextureWidth(0) == 512 && gstate.getTextureHeight(0) == 512;
	for (int i = 0; i < (int)P.sheets.size(); i++) if (P.sheets[i].tex == tex) { q.sheet = i; g_q.push_back(q); return; }
	if (sheet && !entryOf(tex) && !(g_lone.count(tex) && g_lone[tex] == markOf(tex))) { size_t n = P.files.size(); if (!findPlace(tex)) g_lone[tex] = markOf(tex); else { if (P.files.size() <= n) g_q.clear(); for (int i = 0; i < (int)P.sheets.size(); i++) if (P.sheets[i].tex == tex) { q.sheet = i; g_q.push_back(q); return; } } }
	if (const Entry *e = entryOf(tex)) { const std::string &n = e->name; float bx0 = std::min(q.v[0].x, q.v[3].x), bx1 = std::max(q.v[0].x, q.v[3].x), by0 = std::min(q.v[0].y, q.v[3].y), by1 = std::max(q.v[0].y, q.v[3].y); bool wide = bx1 - bx0 > 180 && by1 - by0 > 120;
		if (has(n, "kumo")) p.clouds = true; else if (has(n, "sunshine") || has(n, "kaze")) {} else if (has(n, "taimatsu")) { if (p.nl < 12 && col >> 24 > 100) { p.lx[p.nl] = (bx0 + bx1) / 2; p.ly[p.nl++] = (by0 + by1) / 2; } } else if (wide && col >> 24 > 12) p.haze = true;   // mist, sand, rays of light: the game's own weather
		return; }
	if (sheet) return; q.t = texNow(); g_q.push_back(q); }
static std::string g_dumpTo; static std::atomic<int> g_dumpAt(0);   // tests
static void frameDone(int no);
static void frameHook(int no) {   // the end of a frame, on the PSP's side: which of its two pictures is on the screen
	if (int at = g_dumpAt; at && no >= at) { g_dumpAt = 0; if (FILE *f = fopen(g_dumpTo.c_str(), "wb")) { fwrite(ram(0x08800000, 0x1800000), 1, 0x1800000, f); fclose(f); } }
	if (!look_lit()) return; { Timed timed; frameDone(no); } look_cost(0, g_part); g_part = 0; }
static void frameDone(int no) { PSPPointer<u8> top; u32 line; GEBufferFormat f; if (!__DisplayGetFramebuf(&top, &line, &f, 0)) return; uint32_t fb = top.ptr & 0x1FFFFF; int b = fb == 0 ? 0 : fb == 0x88000 ? 1 : -1;
	if (b >= 0 && b == g_now) finish(); std::lock_guard<std::mutex> l(g_m); int i = no & 7; if (b < 0) memset(&g_ring[i], 0, sizeof(Pic)); else memcpy(&g_ring[i], &g_pic[b], sizeof(Pic)); g_ringNo[i] = no; }
static void hooks() { bool on = look_lit(); g_drawHook = on ? drawHook : nullptr; g_frameHook = on || g_dumpAt ? frameHook : nullptr; if (!on) g_has = false; }
void look_dump(const char *file) { g_dumpTo = file; g_dumpAt = g_framesShown + 5; hooks(); }
void look_light(const char *m) { size_t n = strlen(m); if (n >= sizeof g_mode || !strcmp(m, g_mode)) return; memcpy(g_mode, m, n + 1); g_jump = true; hooks(); }
void look_open() { std::lock_guard<std::mutex> l(g_m); g_framesShown = 0; g_framesMade = 0; P = Place(); g_now = -1; g_has = false; g_jump = true; C = {}; for (int &n : g_ringNo) n = -1; hooks(); }
bool look_ready() { return g_has; }
void look_frame() {
	g_tick++; if (!look_lit()) return; int no = g_framesShown; { std::lock_guard<std::mutex> l(g_m); int i = no & 7; if (g_ringNo[i] == no) { memcpy(&g_show, &g_ring[i], sizeof(Pic)); g_has = true; } }
	if (g_has && g_show.scene) g_hour = fmod(g_hour + 24 / (12 * 60 * 60 / 1.001), 24); }   // time passes while you play

// ---------- the light
static float L[H][W][3], D[H][W]; static uint16_t g_out[W * H * 4]; static char g_name[48];
static const float SKY[][4] = { { 0, .36f, .47f, 1.02f }, { 4.6f, .38f, .49f, 1.0f }, { 6, .86f, .68f, .74f }, { 7.2f, 1.06f, .88f, .74f }, { 9, 1.05f, 1.0f, .92f }, { 12, 1.07f, 1.06f, 1.02f }, { 15.5f, 1.08f, 1.02f, .90f }, { 17.6f, 1.12f, .82f, .58f }, { 18.8f, .92f, .60f, .62f }, { 20.4f, .42f, .49f, .98f }, { 24, .36f, .47f, 1.02f } };
static float cell(int x, int y) { unsigned h = (unsigned)x * 374761393u + (unsigned)y * 668265263u; h = (h ^ h >> 13) * 1274126177u; return ((h ^ h >> 16) & 1023) / 1023.f; }
static float cloud(float x, float y) { int i = (int)floorf(x), j = (int)floorf(y); float u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); return mix(mix(cell(i, j), cell(i + 1, j), u), mix(cell(i, j + 1), cell(i + 1, j + 1), u), v); }
static void put(const uint8_t *K);
static float g_carry, g_cx, g_cy; static bool g_new = true;   // the leader's light comes and goes softly when the leader does
static float carry(const Pic &p) { if (g_new) g_carry = p.hero; else g_carry = cl(g_carry + (p.hero ? .07f : -.07f), 0, 1); if (p.hero) { g_cx = p.hx; g_cy = p.hy; } g_new = false; return g_carry; }
static float shadeAt(int x, int y) { return y < 0 || y >= H || x < 0 || x >= W ? 0 : D[y][x]; }
static void cast(const uint8_t *K, float vx, float vy, float high, float man) {   // a shadow runs from everything that stands up, one row or column after the other, and gets lower on its way
	bool side = fabsf(vx) > vy; float dec = 1 / (side ? fabsf(vx) : vy), f = side ? vy / fabsf(vx) : vx / vy; int st = vx < 0 ? -1 : 1;
	for (int a = 0; a < (side ? W : H); a++) for (int b = 0; b < (side ? H : W); b++) { int x = side ? (st > 0 ? a : W - 1 - a) : b, y = side ? b : a; float d;
		if (side) d = mix(shadeAt(x - st, y), shadeAt(x - st, y - 1), f); else { float px = x - f; int i = (int)floorf(px); d = mix(shadeAt(i, y - 1), shadeAt(i + 1, y - 1), px - i); }
		d = d > dec ? d - dec : 0; int k = K[y * W + x]; float h = k == SOLID ? high : k == ACTOR ? man : 0; D[y][x] = h > d ? h : d; } }
static void inside(const Pic &p); static bool make(); bool look_make() { double t = ms(); bool r = make(); if (r) look_cost(1, ms() - t); return r; }
static void blur(float (*a)[HW][3], int r) { static float b[HH][HW][3]; for (int k = 0; k < 2; k++) {
	for (int y = 0; y < HH; y++) for (int c = 0; c < 3; c++) { float s = 0; for (int x = -r; x < HW; x++) { if (x + r < HW) s += a[y][x + r][c]; if (x - r - 1 >= 0) s -= a[y][x - r - 1][c]; if (x >= 0) b[y][x][c] = s / (2 * r + 1); } }
	for (int x = 0; x < HW; x++) for (int c = 0; c < 3; c++) { float s = 0; for (int y = -r; y < HH; y++) { if (y + r < HH) s += b[y + r][x][c]; if (y - r - 1 >= 0) s -= b[y - r - 1][x][c]; if (y >= 0) a[y][x][c] = s / (2 * r + 1); } } } }
static float G[HH][HW][3], F[HH][HW][3]; static bool g_glow;   // what fire and lava throw around them: near, and far
static void glowMap(const Pic &p) { g_glow = false; for (auto &a : p.hot) for (auto &b : a) g_glow |= b[0] > 0; if (!g_glow) return; memcpy(G, p.hot, sizeof G); blur(G, 4); memcpy(F, G, sizeof F); blur(F, 9); }
static void glow(float *q, int x, int y, float how) { if (!g_glow) return; float fx = cl((x + .5f) / 4 - .5f, 0, HW - 1.001f), fy = cl((y + .5f) / 4 - .5f, 0, HH - 1.001f); int i = (int)fx, j = (int)fy; fx -= i; fy -= j;
	for (int c = 0; c < 3; c++) { auto at = [&](float (*a)[HW][3]) { return mix(mix(a[j][i][c], a[j][i + 1][c], fx), mix(a[j + 1][i][c], a[j + 1][i + 1][c], fx), fy); }; float g = (at(G) * 1.5f + at(F) * 2.6f) * how, top = c ? c == 1 ? 1.12f : .95f : 1.4f; q[c] += fmaxf(0, top - q[c]) * (1 - expf(-g)); } }
static bool make() {
	unsigned n = g_tick - g_eased; g_eased = g_tick; if (!look_lit() || !g_has) return false; const Pic &p = g_show; const uint8_t *K = p.k;
	bool dark = p.veil >> 24 > 0xF0, tint = p.veil >> 24 > 8 && (p.veil & 0xFFFFFF) != 0; float want = p.scene && (p.sun || p.in) && !p.own && !tint ? 1 : 0;
	if (!p.scene) { g_jump = true; return false; } if (g_jump || dark || strcmp(g_name, p.name)) { g_amt = want; g_jump = false; g_new = true; strcpy(g_name, p.name); } else { float step = (n > 20 ? 20 : n) / 14.f; g_amt = g_amt < want ? fminf(want, g_amt + step) : fmaxf(want, g_amt - step); }
	if ((!p.sun && !p.in) || g_amt <= 0) return false; if (p.in) { inside(p); return true; }
	float h = (float)hour(), t = g_tick / 59.94f, amb[3]; { int i = 0; while (SKY[i + 1][0] < h) i++; float q = (h - SKY[i][0]) / (SKY[i + 1][0] - SKY[i][0]); for (int c = 0; c < 3; c++) amb[c] = mix(SKY[i][c + 1], SKY[i + 1][c + 1], q); }
	float night = 1 - ss(5.2f, 7, h) + ss(18, 20, h), day = 1 - night, a = (float)(night > .5f ? fmod(h + 6, 24) / 12 : (h - 6) / 12); a = cl(a, .04f, .96f) * 3.14159f;
	float sx = cosf(a), asx = fabsf(sx), vx = -sx * 1.55f, shade = mix(.46f, .20f, night) * (.55f + .45f * fabsf(night * 2 - 1)) * (p.haze ? .5f : 1); cast(K, vx, .62f, p.world ? 11 : 17, p.world ? 9 : 11);   // the sun from the east to the west, then the moon
	// where the land is under each dot, so that the water and the clouds stay on it
	static float rowY[H], rowW[H]; static double walkX, walkY; static float wasX, wasY; float u0 = p.cx, v0 = p.cy;
	if (p.world && p.rows > 2) { int r = 0; float f = 0; for (int y = 0; y < H; y++) { while (r + 2 < p.rows && p.ry[r + 1] <= y) r++; float g = (y - p.ry[r]) / std::max(1.f, p.ry[r + 1] - p.ry[r]); rowY[y] = (r + g) * 32; rowW[y] = std::max(4.f, mix(p.rw[r], p.rw[r + 1], g)); if (y == 136) f = r + g; }
		float cx = p.col - floorf(p.col), cy = f - floorf(f), dx = cx - wasX, dy = cy - wasY; dx -= roundf(dx); dy -= roundf(dy); walkX += dx; walkY += dy; wasX = cx; wasY = cy; u0 = (float)(fmod(walkX, 4096) * 32); v0 = (float)(fmod(walkY, 4096) * 32); float mid = rowY[136]; for (float &y : rowY) y -= mid; }
	bool flat = !(p.world && p.rows > 2); int si = sx > 0 ? 1 : -1; struct Lamp { float x, y, r, s, c[3]; } lamp[13]; int nl = 0; float flick = .5f + .5f * sinf(t * 11) * sinf(t * 7.3f + 1);
	if (night > .02f) { if (carry(p) > 0) lamp[nl++] = { g_cx, g_cy, 118, g_carry * night * .75f, { 1.12f, 1.0f, .80f } }; for (int i = 0; i < p.nl; i++) lamp[nl++] = { p.lx[i], p.ly[i], 74 + 6 * flick, night * .8f, { 1.30f, 1.02f, .68f } }; }
	if (night > .02f) glowMap(p);
	for (int y = 0; y < H; y++) for (int x = 0; x < W; x++) {
		int k = K[y * W + x]; float *q = L[y][x], v = 1, e[3] = { amb[0], amb[1], amb[2] }; if (k == BOX) { q[0] = q[1] = q[2] = 1; continue; }
		if (k == SOLID) { auto same = [&](int i, int j) { return i < 0 || j < 0 || i >= W || j >= H || K[j * W + i] == SOLID; }; float on = same(x + si, y) ? same(x + 2 * si, y) ? 0 : .5f : 1, off = same(x - si, y) ? same(x - 2 * si, y) ? 0 : .5f : 1, up = same(x, y - 1) ? same(x, y - 2) ? 0 : .5f : 1, dn = same(x, y + 1) ? same(x, y + 2) ? 0 : .5f : 1;   // the side to the sun is bright
			v += on * .16f * asx + up * .13f - off * .20f * asx - dn * .15f; }
		else if (k != ACTOR && k != FAR && k != FLYER) v -= shade * cl(D[y][x] * .4f, 0, 1);
		if (k == WATER || (day > 0 && !p.clouds && k != FAR)) { float lx = (flat ? u0 + x : u0 + (x - 240) / rowW[y] * 32) / 2, ly = (flat ? v0 + y : v0 + rowY[y]) / 2;
			if (k == WATER) { float r = sinf(lx * .21f + t * 1.1f + 2 * sinf(ly * .09f + t * .5f)) + sinf(ly * .47f - t * 1.5f + 1.6f * sinf(lx * .11f - t * .4f)); v += .055f * r; float g = r > 1.72f ? (r - 1.72f) * 2.6f : 0; g *= .35f + .65f * day; e[0] += g * (1.1f - .3f * night); e[1] += g; e[2] += g * .8f; }
			if (day > 0 && !p.clouds && k != FAR) { float c = cloud(lx / 118.f - t * .055f, ly / 84.f - t * .02f) * .7f + .3f * cloud(lx / 45.f - t * .07f, ly / 38.f); v *= 1 - .20f * day * ss(.56f, .74f, c); } }
		for (int c = 0; c < 3; c++) q[c] = e[c] * v;
		for (int i = 0; i < nl; i++) { const Lamp &m = lamp[i]; float dx = x - m.x, dy = (y - m.y) * 1.08f, d2 = dx * dx + dy * dy, r2 = m.r * m.r; if (d2 >= r2) continue; float z = 1 - d2 / r2; z = z * z * m.s; for (int c = 0; c < 3; c++) if (m.c[c] * v > q[c]) q[c] += (m.c[c] * v - q[c]) * z; }
		if (night > .02f) glow(q, x, y, night * (.94f + .06f * flick)); if (k == HOT) for (int c = 0; c < 3; c++) q[c] = mix(q[c], 1.03f, .8f);
		if (g_amt < 1) for (int c = 0; c < 3; c++) q[c] = mix(1, q[c], g_amt); }
	put(K); return true; }
static void put(const uint8_t *K) {
	for (int i = 0; i < W * H; i++) { const float *q = L[0][i]; uint16_t *o = g_out + i * 4; for (int c = 0; c < 3; c++) o[c] = (uint16_t)(cl(q[c], 0, 1.999f) * 32768); o[3] = K[i] == BOX ? 65535 : 0; } }
// without a sky: it is dark, and what gives light is the leader, torches, and everything that glows (fire, lava)
static void inside(const Pic &p) {
	static const float DARK[][3] = { { 1, 1, 1 }, { .56f, .58f, .72f }, { .76f, .69f, .68f }, { .60f, .65f, .80f }, { .66f, .57f, .60f } }; const float *amb = DARK[p.in]; const uint8_t *K = p.k; float t = g_tick / 59.94f, flick = .5f + .5f * sinf(t * 11) * sinf(t * 7.3f + 1);
	glowMap(p);
	struct Lamp { float x, y, r, s, c[3]; } lamp[13]; int nl = 0; if (carry(p) > 0) lamp[nl++] = { g_cx, g_cy, 190, g_carry, { 1.13f, 1.06f, .94f } }; for (int i = 0; i < p.nl; i++) lamp[nl++] = { p.lx[i], p.ly[i], 120 + 8 * flick, 1, { 1.38f, 1.04f, .68f } };
	for (int y = 0; y < H; y++) for (int x = 0; x < W; x++) { int k = K[y * W + x]; float *q = L[y][x]; if (k == BOX) { q[0] = q[1] = q[2] = 1; continue; } float v = 1;
		if (k == WATER) { float lx = (p.cx + x) / 2, ly = (p.cy + y) / 2, r = sinf(lx * .21f + t * 1.1f + 2 * sinf(ly * .09f + t * .5f)) + sinf(ly * .47f - t * 1.5f + 1.6f * sinf(lx * .11f - t * .4f)); v += .055f * r + (r > 1.72f ? (r - 1.72f) * .9f : 0); }
		for (int c = 0; c < 3; c++) q[c] = amb[c];
		for (int i = 0; i < nl; i++) { const Lamp &m = lamp[i]; float dx = x - m.x, dy = (y - m.y) * 1.08f, d2 = dx * dx + dy * dy, r2 = m.r * m.r; if (d2 >= r2) continue; float z = 1 - d2 / r2; z = z * z * m.s; for (int c = 0; c < 3; c++) if (m.c[c] > q[c]) q[c] += (m.c[c] - q[c]) * z; }
		glow(q, x, y, .94f + .06f * flick); for (int c = 0; c < 3; c++) q[c] *= v;
		if (k == HOT) for (int c = 0; c < 3; c++) q[c] = 1.03f;
		if (g_amt < 1) for (int c = 0; c < 3; c++) q[c] = mix(1, q[c], g_amt); }
	put(K); }
const uint16_t *look_map() { return g_out; }
const uint8_t *look_kinds() { return g_show.k; }
std::string look_say() { const Pic &p = g_show; char b[300]; snprintf(b, sizeof b, "has %d scene %d sun %d in %d haze %d air %d world %d clouds %d own %d veil %08x name %s fit %.2f tiles %d cam %.0f,%.0f hero %d %.0f,%.0f torches %d rows %d amt %.2f hour %.2f", g_has, p.scene, p.sun, p.in, p.haze, p.air, p.world, p.clouds, p.own, p.veil, p.name, p.fit, p.tiles, p.cx, p.cy, p.hero, p.hx, p.hy, p.nl, p.rows, g_amt, hour()); return b; }
