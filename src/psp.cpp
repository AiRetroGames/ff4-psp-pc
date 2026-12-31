// The PSP: talks to the PPSSPP core through its libretro functions, which are linked into the program.
#include "psp.h"
#include "look.h"
#include <SDL_opengl.h>
#include <algorithm>
#include <cmath>
#include <cstdarg>
#include <cstdio>
#include <cstring>
#include <map>
#include <mutex>
#include "libretro/libretro-common/include/libretro.h"
#include "Core/Loaders.h"
#include "Core/MemMap.h"
#include "Core/System.h"
#include "Core/MIPS/MIPS.h"
#include "Core/FileLoaders/LocalFileLoader.h"
#include "Common/File/Path.h"
#include "Common/File/VFS/VFS.h"
#include "Common/Render/TextureAtlas.h"
#define STB_TRUETYPE_IMPLEMENTATION
#define STBTT_STATIC
#include "../third_party/imgui/imstb_truetype.h"

void (*psp_log)(int, const char *) = nullptr;
extern FileLoader *(*g_discHook)(const Path &);   // Core/Loaders.cpp (our patch)

// ---------- the disc: the player's file with the changes laid over it while it is read
static PspSetup S; static std::mutex g_om;
class OverLoader : public FileLoader {
	LocalFileLoader f; uint64_t base, size;
public:
	OverLoader(const Path &p) : f(p) { base = f.FileSize(); size = std::max(base, S.size); }
	bool Exists() override { return f.Exists(); }
	bool IsDirectory() override { return false; }
	s64 FileSize() override { return size; }
	Path GetPath() const override { return f.GetPath(); }
	size_t ReadAt(s64 at, size_t bytes, size_t count, void *data, Flags flags = Flags::NONE) override {
		uint64_t a = at, n = bytes * count; if (!bytes || a >= size) return 0; n = std::min(n, size - a);
		uint8_t *d = (uint8_t *)data; uint64_t k = a < base ? std::min(n, base - a) : 0;
		if (k && f.ReadAt(a, 1, k, d, flags) != k) return 0;
		if (k < n) memset(d + k, 0, n - k);
		std::lock_guard<std::mutex> lk(g_om); auto it = std::upper_bound(S.over.begin(), S.over.end(), a, [](uint64_t v, const PspExt &e) { return v < e.at; });
		if (it != S.over.begin()) --it;
		for (; it != S.over.end() && it->at < a + n; ++it) { uint64_t s = std::max(a, it->at), e = std::min(a + n, it->at + (uint64_t)it->bytes.size()); if (s < e) memcpy(d + (s - a), it->bytes.data() + (s - it->at), e - s); }
		return n / bytes;
	}
};
void psp_over(std::vector<PspExt> o) { std::sort(o.begin(), o.end(), [](const PspExt &a, const PspExt &b) { return a.at < b.at; }); std::lock_guard<std::mutex> lk(g_om); S.over.swap(o); }
static FileLoader *discHook(const Path &p) { return p == Path(S.iso) ? new OverLoader(p) : nullptr; }

// ---------- the letters and button signs for the PSP's own message boxes ("save this?"). Made here, from the program's own font (Inter); nothing of Sony's is used.
static const uint8_t *g_font; void psp_font(const uint8_t *otf) { g_font = otf; }
static std::vector<uint8_t> g_zim, g_meta;
static void letters() {
	const int W = 1024, H = 1024; std::vector<uint8_t> a((size_t)W * H); AtlasImage im[4] = {}; int x = 2, y = 2, row = 0;
	auto room = [&](int w, int h) { if (x + w + 2 > W) { x = 2; y += row + 2; row = 0; } row = std::max(row, h); return y + h + 2 < H; };
	static const char *N[4] = { "I_CROSS", "I_CIRCLE", "I_SQUARE", "I_TRIANGLE" };
	for (int k = 0; k < 4; k++) { const int S = 64; room(S, S);
		for (int j = 0; j < S; j++) for (int i = 0; i < S; i++) { int n = 0;
			for (int q = 0; q < 16; q++) { float u = (i + (q % 4 + .5f) / 4) / S * 2 - 1, v = (j + (q / 4 + .5f) / 4) / S * 2 - 1, t = .09f; bool on;
				if (k == 0) on = fabsf(u) < .72f && fabsf(v) < .72f && (fabsf(u - v) < t * 1.4f || fabsf(u + v) < t * 1.4f);
				else if (k == 1) on = fabsf(sqrtf(u * u + v * v) - .74f) < t;
				else if (k == 2) on = fabsf(std::max(fabsf(u), fabsf(v)) - .66f) < t;
				else on = fabsf(std::max(v - .56f, (fabsf(u) * 1.732f - v - 1.0f) / 2 + .08f)) < t;
				n += on; }
			a[(size_t)(y + j) * W + x + i] = n * 255 / 16; }
		im[k].u1 = (float)x / W; im[k].v1 = (float)y / H; im[k].u2 = (float)(x + S) / W; im[k].v2 = (float)(y + S) / H; im[k].w = im[k].h = 24; strcpy(im[k].name, N[k]); x += S + 2; }
	static const int R[4][2] = { { 0x20, 0x180 }, { 0x2010, 0x2028 }, { 0x20AC, 0x20AD }, { 0x2122, 0x2123 } }; std::vector<AtlasChar> ch; std::vector<AtlasCharRange> rg; stbtt_fontinfo f; float asc = 19;
	if (g_font && stbtt_InitFont(&f, g_font, stbtt_GetFontOffsetForIndex(g_font, 0))) { float s = stbtt_ScaleForPixelHeight(&f, 48); int as, de, lg; stbtt_GetFontVMetrics(&f, &as, &de, &lg); asc = as * s / 2;
		for (auto &r : R) { rg.push_back({ r[0], r[1], (int)ch.size() });
			for (int c = r[0]; c < r[1]; c++) { AtlasChar q = {}; int g = stbtt_FindGlyphIndex(&f, c); if (g) { int adv, lsb, w = 0, h = 0, ox = 0, oy = 0; stbtt_GetGlyphHMetrics(&f, g, &adv, &lsb); uint8_t *b = stbtt_GetGlyphBitmap(&f, s, s, g, &w, &h, &ox, &oy); if (!b) w = h = 1;
				if (w & 1) w++; if (h & 1) h++; int bw = 0, bh = 0; if (b) { int x0, y0, x1, y1; stbtt_GetGlyphBitmapBox(&f, g, s, s, &x0, &y0, &x1, &y1); bw = x1 - x0; bh = y1 - y0; }
				if (room(w, h)) { for (int j = 0; j < bh; j++) memcpy(&a[(size_t)(y + j) * W + x], b + (size_t)j * bw, bw);
					q.sx = (float)x / W; q.sy = (float)y / H; q.ex = (float)(x + w) / W; q.ey = (float)(y + h) / H; q.ox = ox / 2.f; q.oy = oy / 2.f; q.wx = adv * s / 2; q.pw = (w + 1) / 2; q.ph = (h + 1) / 2; x += w + 2; }
				if (b) stbtt_FreeBitmap(b, nullptr); } ch.push_back(q); } } }
	auto put = [](std::vector<uint8_t> &o, const void *p, size_t n) { o.insert(o.end(), (const uint8_t *)p, (const uint8_t *)p + n); };
	int zh[3] = { W, H, 1 }; g_zim.clear(); put(g_zim, "ZIMG", 4); put(g_zim, zh, 12); for (uint8_t v : a) { uint16_t p = 0xFFF0 | v >> 4; put(g_zim, &p, 2); }
	AtlasHeader ah = { ATLAS_MAGIC, 0, 1, 4 }; AtlasFontHeader fh = { 0, 24, asc, 0, (int)rg.size(), (int)ch.size(), "UBUNTU24" };
	g_meta.clear(); put(g_meta, &ah, sizeof ah); put(g_meta, im, sizeof im); put(g_meta, &fh, sizeof fh); put(g_meta, rg.data(), rg.size() * sizeof(AtlasCharRange)); put(g_meta, ch.data(), ch.size() * sizeof(AtlasChar));
}
struct MemRef : VFSFileReference { const std::vector<uint8_t> *d; }; struct MemOpen : VFSOpenFile { const std::vector<uint8_t> *d; size_t at = 0; };
class MemFiles : public VFSBackend {
	static const std::vector<uint8_t> *get(std::string_view p) { return p == "ppge_atlas.zim" ? &g_zim : p == "ppge_atlas.meta" ? &g_meta : nullptr; }
public:
	uint8_t *ReadFile(std::string_view p, size_t *n) override { auto *d = get(p); if (!d) return nullptr; uint8_t *r = new uint8_t[d->size() + 1]; memcpy(r, d->data(), d->size()); r[d->size()] = 0; *n = d->size(); return r; }
	bool GetFileListing(std::string_view, std::vector<File::FileInfo> *l, const char *) override { l->clear(); return false; }
	VFSFileReference *GetFile(std::string_view p) override { auto *d = get(p); if (!d) return nullptr; auto *r = new MemRef; r->d = d; return r; }
	bool GetFileInfo(VFSFileReference *r, File::FileInfo *i) override { i->exists = true; i->size = ((MemRef *)r)->d->size(); return true; }
	void ReleaseFile(VFSFileReference *r) override { delete r; }
	VFSOpenFile *OpenFileForRead(VFSFileReference *r, size_t *n) override { auto *o = new MemOpen; o->d = ((MemRef *)r)->d; *n = o->d->size(); return o; }
	void Rewind(VFSOpenFile *o) override { ((MemOpen *)o)->at = 0; }
	size_t Read(VFSOpenFile *f, void *b, size_t n) override { auto *o = (MemOpen *)f; n = std::min(n, o->d->size() - o->at); memcpy(b, o->d->data() + o->at, n); o->at += n; return n; }
	void CloseFile(VFSOpenFile *o) override { delete o; }
	bool GetFileInfo(std::string_view p, File::FileInfo *i) override { auto *d = get(p); i->exists = d != nullptr; i->size = d ? d->size() : 0; return d != nullptr; }
	std::string toString() const override { return "FF4 PC"; }
};
extern VFSBackend *(*g_assetHook)();   // libretro.cpp (our patch)

// ---------- the picture: a texture the core draws into
#define GLF(X) X(PFNGLGENFRAMEBUFFERSPROC, GenFramebuffers) X(PFNGLBINDFRAMEBUFFERPROC, BindFramebuffer) X(PFNGLFRAMEBUFFERTEXTURE2DPROC, FramebufferTexture2D) X(PFNGLGENRENDERBUFFERSPROC, GenRenderbuffers) \
	X(PFNGLBINDRENDERBUFFERPROC, BindRenderbuffer) X(PFNGLRENDERBUFFERSTORAGEPROC, RenderbufferStorage) X(PFNGLFRAMEBUFFERRENDERBUFFERPROC, FramebufferRenderbuffer) X(PFNGLDELETEFRAMEBUFFERSPROC, DeleteFramebuffers) X(PFNGLDELETERENDERBUFFERSPROC, DeleteRenderbuffers)
#define X(T, N) static T p##N;
GLF(X)
#undef X
static PspProc g_proc; static GLuint g_fbo, g_tex, g_rb; static int g_tw, g_th, g_w, g_h;
static void target(int w, int h) {
	if (w == g_tw && h == g_th) return;
	GLint old = 0; glGetIntegerv(GL_TEXTURE_BINDING_2D, &old);
	if (!g_fbo) { pGenFramebuffers(1, &g_fbo); glGenTextures(1, &g_tex); pGenRenderbuffers(1, &g_rb); }
	glBindTexture(GL_TEXTURE_2D, g_tex); glTexImage2D(GL_TEXTURE_2D, 0, GL_RGBA8, w, h, 0, GL_RGBA, GL_UNSIGNED_BYTE, nullptr);
	glTexParameteri(GL_TEXTURE_2D, GL_TEXTURE_MIN_FILTER, GL_LINEAR); glTexParameteri(GL_TEXTURE_2D, GL_TEXTURE_MAG_FILTER, GL_LINEAR);
	glTexParameteri(GL_TEXTURE_2D, GL_TEXTURE_WRAP_S, GL_CLAMP_TO_EDGE); glTexParameteri(GL_TEXTURE_2D, GL_TEXTURE_WRAP_T, GL_CLAMP_TO_EDGE);
	glBindTexture(GL_TEXTURE_2D, old);
	pBindRenderbuffer(GL_RENDERBUFFER, g_rb); pRenderbufferStorage(GL_RENDERBUFFER, GL_DEPTH24_STENCIL8, w, h); pBindRenderbuffer(GL_RENDERBUFFER, 0);
	pBindFramebuffer(GL_FRAMEBUFFER, g_fbo);
	pFramebufferTexture2D(GL_FRAMEBUFFER, GL_COLOR_ATTACHMENT0, GL_TEXTURE_2D, g_tex, 0); pFramebufferRenderbuffer(GL_FRAMEBUFFER, GL_DEPTH_STENCIL_ATTACHMENT, GL_RENDERBUFFER, g_rb);
	glClearColor(0, 0, 0, 1); glClear(GL_COLOR_BUFFER_BIT); pBindFramebuffer(GL_FRAMEBUFFER, 0);
	g_tw = w; g_th = h;
}

// ---------- what the core asks for
static std::map<std::string, std::string> g_opt; static bool g_optNew, g_open, g_dead, g_drew, g_init; static retro_hw_render_callback g_hw;
static uint32_t g_btn; static float g_ax, g_ay; static std::mutex g_sm; static std::vector<int16_t> g_snd;
void psp_option(const char *k, const char *v) { auto &o = g_opt[k]; if (o != v) { o = v; g_optNew = true; } }
static uintptr_t hw_fbo() { return g_fbo; }
static retro_proc_address_t hw_proc(const char *s) { return (retro_proc_address_t)g_proc(s); }
static void logger(enum retro_log_level lv, const char *f, ...) { if (!psp_log) return; char b[2048]; va_list a; va_start(a, f); vsnprintf(b, sizeof b, f, a); va_end(a); psp_log(lv, b); }
static bool env(unsigned cmd, void *d) {
	switch (cmd) {
	case RETRO_ENVIRONMENT_SET_PIXEL_FORMAT: return true;
	case RETRO_ENVIRONMENT_GET_INPUT_BITMASKS: return true;
	case RETRO_ENVIRONMENT_GET_LOG_INTERFACE: ((retro_log_callback *)d)->log = logger; return true;
	case RETRO_ENVIRONMENT_GET_SYSTEM_DIRECTORY: *(const char **)d = S.sys.c_str(); return true;
	case RETRO_ENVIRONMENT_GET_SAVE_DIRECTORY: *(const char **)d = S.save.c_str(); return true;
	case RETRO_ENVIRONMENT_GET_PREFERRED_HW_RENDER: *(unsigned *)d = RETRO_HW_CONTEXT_OPENGL_CORE; return true;
	case RETRO_ENVIRONMENT_SET_HW_RENDER: { auto *h = (retro_hw_render_callback *)d; if (h->context_type != RETRO_HW_CONTEXT_OPENGL_CORE) return false; h->get_current_framebuffer = hw_fbo; h->get_proc_address = hw_proc; g_hw = *h; return true; }
	case RETRO_ENVIRONMENT_GET_VARIABLE: { auto *v = (retro_variable *)d; auto it = g_opt.find(v->key); if (it == g_opt.end()) { v->value = nullptr; return false; } v->value = it->second.c_str(); return true; }
	case RETRO_ENVIRONMENT_GET_VARIABLE_UPDATE: *(bool *)d = g_optNew; g_optNew = false; return true;
	case RETRO_ENVIRONMENT_SET_SYSTEM_AV_INFO: { auto *a = (retro_system_av_info *)d; target(a->geometry.max_width, a->geometry.max_height); return true; }
	case RETRO_ENVIRONMENT_SET_GEOMETRY: return true;
	case RETRO_ENVIRONMENT_SHUTDOWN: g_dead = true; return true;
	}
	return false;
}
static void cb_video(const void *d, unsigned w, unsigned h, size_t) { if (d == RETRO_HW_FRAME_BUFFER_VALID) { g_w = w; g_h = h; g_drew = true; } }
static size_t cb_audio(const int16_t *d, size_t n) { std::lock_guard<std::mutex> l(g_sm); if (g_snd.size() < 44100 * 4) g_snd.insert(g_snd.end(), d, d + n * 2); return n; }
static void cb_poll() {}
static int16_t cb_input(unsigned port, unsigned dev, unsigned idx, unsigned id) {
	if (port) return 0;
	if (dev == RETRO_DEVICE_ANALOG && idx == RETRO_DEVICE_INDEX_ANALOG_LEFT) return (int16_t)((id == RETRO_DEVICE_ID_ANALOG_X ? g_ax : g_ay) * 32767);
	if (dev != RETRO_DEVICE_JOYPAD || id != RETRO_DEVICE_ID_JOYPAD_MASK) return 0;
	static const int M[12] = { RETRO_DEVICE_ID_JOYPAD_B, RETRO_DEVICE_ID_JOYPAD_Y, RETRO_DEVICE_ID_JOYPAD_SELECT, RETRO_DEVICE_ID_JOYPAD_START, RETRO_DEVICE_ID_JOYPAD_UP, RETRO_DEVICE_ID_JOYPAD_DOWN, RETRO_DEVICE_ID_JOYPAD_LEFT, RETRO_DEVICE_ID_JOYPAD_RIGHT,
		RETRO_DEVICE_ID_JOYPAD_A, RETRO_DEVICE_ID_JOYPAD_X, RETRO_DEVICE_ID_JOYPAD_L, RETRO_DEVICE_ID_JOYPAD_R };
	int r = 0; for (int i = 0; i < 12; i++) if (g_btn >> i & 1) r |= 1 << M[i];
	return (int16_t)r;
}

bool psp_isopen() { return g_open; }
bool psp_open(const PspSetup &s, PspProc getproc, std::string *err) {
	psp_close(); S = s; std::sort(S.over.begin(), S.over.end(), [](const PspExt &a, const PspExt &b) { return a.at < b.at; });
	g_proc = getproc;
#define X(T, N) if (!(p##N = (T)getproc("gl" #N))) { if (err) *err = "This computer's graphics driver is too old (OpenGL 3.3 is needed)."; return false; }
	GLF(X)
#undef X
	g_discHook = discHook; if (g_zim.empty()) letters(); g_assetHook = [] { return (VFSBackend *)new MemFiles; }; g_dead = g_drew = false; g_snd.clear(); g_btn = 0; g_ax = g_ay = 0;
	char sc[32]; snprintf(sc, sizeof sc, "%dx%d", 480 * S.scale, 272 * S.scale); psp_option("ppsspp_internal_resolution", sc);
	retro_set_environment(env); retro_set_video_refresh(cb_video); retro_set_audio_sample_batch(cb_audio); retro_set_input_poll(cb_poll); retro_set_input_state(cb_input);
	look_open(); retro_init(); g_init = true; target(480 * S.scale, 272 * S.scale);
	retro_game_info gi = {}; gi.path = S.iso.c_str();
	if (!retro_load_game(&gi)) { if (err) *err = "The game could not be started."; retro_deinit(); g_init = false; return false; }
	retro_system_av_info av; retro_get_system_av_info(&av); target(av.geometry.max_width, av.geometry.max_height); g_w = g_tw; g_h = g_th;
	g_hw.context_reset(); g_open = true; return true;
}
void psp_close() {
	if (!g_open) return; g_open = false;
	if (g_hw.context_destroy) g_hw.context_destroy();
	retro_unload_game(); retro_deinit(); g_init = false;
	if (g_fbo) { pDeleteFramebuffers(1, &g_fbo); glDeleteTextures(1, &g_tex); pDeleteRenderbuffers(1, &g_rb); g_fbo = g_tex = g_rb = 0; g_tw = g_th = 0; }
}
int psp_frame(uint32_t b, float ax, float ay) {
	if (!g_open || g_dead) return PSP_DEAD;
	bool was = PollBootState() == BootState::Complete; g_btn = b; g_ax = ax; g_ay = ay; retro_run(); look_frame();
	return g_dead ? PSP_DEAD : was ? PSP_RUNNING : PSP_BOOTING;
}
unsigned psp_texture(int *w, int *h) { *w = g_w; *h = g_h; return g_tex; }
bool psp_pixels(std::vector<uint8_t> &o, int *w, int *h) {
	if (!g_fbo) return false; *w = g_w; *h = g_h; std::vector<uint8_t> t((size_t)g_w * g_h * 3); o.resize(t.size());
	pBindFramebuffer(GL_FRAMEBUFFER, g_fbo); glPixelStorei(GL_PACK_ALIGNMENT, 1); glReadPixels(0, 0, g_w, g_h, GL_RGB, GL_UNSIGNED_BYTE, t.data()); glPixelStorei(GL_PACK_ALIGNMENT, 4); pBindFramebuffer(GL_FRAMEBUFFER, 0);
	for (int y = 0; y < g_h; y++) memcpy(&o[(size_t)y * g_w * 3], &t[(size_t)(g_h - 1 - y) * g_w * 3], (size_t)g_w * 3);
	return true;
}
void psp_sound(std::vector<int16_t> &o) { std::lock_guard<std::mutex> l(g_sm); o.swap(g_snd); g_snd.clear(); }
bool psp_save(std::vector<uint8_t> &o) { if (!g_open) return false; o.resize(retro_serialize_size()); return retro_serialize(o.data(), o.size()); }
bool psp_load(const uint8_t *d, size_t n) { look_jump(); return g_open && retro_unserialize(d, n); }
uint8_t *psp_ram(uint32_t a, uint32_t n) { return g_open && Memory::IsActive() && Memory::IsValidRange(a, n) ? Memory::GetPointerWriteUnchecked(a) : nullptr; }
void psp_poked(uint32_t a, uint32_t n) { if (g_open && currentMIPS) currentMIPS->InvalidateICacheRangeDeferred(a, n); }
