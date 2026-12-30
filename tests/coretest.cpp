// The PSP core on its own, without the menu: coretest <iso> <sysdir> <savedir> <script.txt> <outdir> [scale]
// script lines: wait N | hold BTNS N | tap BTNS [every after] | stick x y N | shot name | save file | load file | peek16 addr | speed N | say text
#include <SDL.h>
#include <cmath>
#include <chrono>
#include <cstdio>
#include <cstring>
#include <fstream>
#include <sstream>
#include "../src/psp.h"
static std::string out; static double loud; static long frames;
static void step(uint32_t b, float x, float y) { int r = psp_frame(b, x, y); frames++; std::vector<int16_t> s; psp_sound(s); for (auto v : s) loud = std::max(loud, (double)std::abs((int)v)); if (r == PSP_DEAD) { puts("DEAD"); fflush(stdout); _Exit(3); } }
static uint32_t btn(const std::string &t) { uint32_t r = 0; std::stringstream s(t); std::string w; static const char *N[] = { "cross", "square", "select", "start", "up", "down", "left", "right", "circle", "triangle", "l", "r" }; while (std::getline(s, w, '+')) for (int i = 0; i < 12; i++) if (w == N[i]) r |= 1 << i; return r; }
static void shot(const std::string &n) { std::vector<uint8_t> p; int w, h; psp_pixels(p, &w, &h); SDL_Surface *s = SDL_CreateRGBSurfaceWithFormatFrom(p.data(), w, h, 24, w * 3, SDL_PIXELFORMAT_RGB24); SDL_SaveBMP(s, (out + "/" + n + ".bmp").c_str()); SDL_FreeSurface(s); }
int main(int c, char **v) {
	SDL_SetHint(SDL_HINT_WINDOWS_DPI_AWARENESS, "permonitorv2"); SDL_Init(SDL_INIT_VIDEO);
	SDL_GL_SetAttribute(SDL_GL_CONTEXT_MAJOR_VERSION, 3); SDL_GL_SetAttribute(SDL_GL_CONTEXT_MINOR_VERSION, 3); SDL_GL_SetAttribute(SDL_GL_CONTEXT_PROFILE_MASK, SDL_GL_CONTEXT_PROFILE_CORE);
	SDL_Window *w = SDL_CreateWindow("coretest", 0, 0, 320, 200, SDL_WINDOW_HIDDEN | SDL_WINDOW_OPENGL); SDL_GLContext g = SDL_GL_CreateContext(w); if (!g) { puts(SDL_GetError()); return 1; } SDL_GL_SetSwapInterval(0);
	static FILE *lf; out = v[5]; lf = fopen((out + "/core.log").c_str(), "w"); psp_log = [](int l, const char *t) { fprintf(lf, "%d %s", l, t); if (!*t || t[strlen(t) - 1] != '\n') fputc('\n', lf); fflush(lf); };
	std::ifstream ff("@ROOT@/third_party/inter/Inter-Regular.otf", std::ios::binary); static std::vector<char> fd((std::istreambuf_iterator<char>(ff)), {}); psp_font((uint8_t *)fd.data());
	PspSetup s; s.iso = v[1]; s.sys = v[2]; s.save = v[3]; s.scale = c > 6 ? atoi(v[6]) : 2; std::string e;
	auto t0 = std::chrono::steady_clock::now(); if (!psp_open(s, SDL_GL_GetProcAddress, &e)) { puts(e.c_str()); return 1; }
	int n = 0; while (psp_frame(0, 0, 0) == PSP_BOOTING && n < 6000) { n++; SDL_Delay(2); }
	auto now = [&] { return std::chrono::duration<double>(std::chrono::steady_clock::now() - t0).count(); };
	printf("booted %d frames %.2f s\n", n, now()); fflush(stdout);
	std::ifstream f(v[4]); std::string line;
	while (std::getline(f, line)) {
		std::stringstream l(line); std::string k, a; l >> k; if (k.empty() || k[0] == '#') continue; int m = 0;
		if (k == "wait") { l >> m; while (m--) step(0, 0, 0); }
		else if (k == "hold") { l >> a >> m; uint32_t b = btn(a); while (m--) step(b, 0, 0); step(0, 0, 0); }
		else if (k == "tap") { int hold = 6, after = 24; l >> a; l >> hold >> after; uint32_t b = btn(a); for (int i = 0; i < hold; i++) step(b, 0, 0); for (int i = 0; i < after; i++) step(0, 0, 0); }
		else if (k == "stick") { float x, y; l >> x >> y >> m; while (m--) step(0, x, y); }
		else if (k == "shot") { l >> a; shot(a); }
		else if (k == "save") { l >> a; std::vector<uint8_t> d; bool ok = psp_save(d); std::ofstream(out + "/" + a, std::ios::binary).write((char *)d.data(), d.size()); printf("save %d %zu\n", ok, d.size()); }
		else if (k == "load") { l >> a; std::ifstream i(out + "/" + a, std::ios::binary); std::vector<char> d((std::istreambuf_iterator<char>(i)), {}); printf("load %d\n", psp_load((uint8_t *)d.data(), d.size())); }
		else if (k == "peek16") { l >> a; uint32_t x = strtoul(a.c_str(), 0, 16); uint8_t *p = psp_ram(x, 2); printf("%s = %d\n", a.c_str(), p ? p[0] | p[1] << 8 : -1); }
		else if (k == "speed") { l >> m; double a0 = now(); int q = m; while (q--) step(0, 0, 0); double d = now() - a0; printf("speed %d frames %.2f s = %.0f a second\n", m, d, m / d); }
		else if (k == "loud") { printf("loudest %.0f\n", loud); loud = 0; }
		else printf("?? %s\n", line.c_str());
		fflush(stdout);
	}
	psp_close(); printf("closed %.1f s\n", now()); fflush(stdout); return 0;
}
