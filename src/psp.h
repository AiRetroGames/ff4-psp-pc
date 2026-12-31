// Final Fantasy IV Complete Collection PC: the PSP. A small front for the PPSSPP core (GPL 2 or later), which is linked into the program.
#pragma once
#include <cstdint>
#include <string>
#include <vector>
struct PspExt { uint64_t at; std::vector<uint8_t> bytes; };          // bytes laid over the player's disc file while it is read. The file itself is never written.
struct PspSetup { std::string iso, sys, save; uint64_t size = 0; std::vector<PspExt> over; int scale = 2; };
typedef void *(*PspProc)(const char *);
void psp_option(const char *key, const char *value);                  // core options (before or while playing)
void psp_font(const uint8_t *otf);                                   // the font for the PSP's message boxes; once, before opening
bool psp_open(const PspSetup &s, PspProc getproc, std::string *err);  // the game's own GL context must be current for all of these
void psp_close();
void psp_over(std::vector<PspExt> o);                                 // other bytes over the disc from now on, while the game runs (the size stays)
bool psp_isopen();
enum { PSP_BOOTING, PSP_RUNNING, PSP_DEAD };
int psp_frame(uint32_t buttons, float ax, float ay);                  // one 60th of a second; buttons: P_ bits
enum { P_CROSS = 1, P_SQUARE = 2, P_SELECT = 4, P_START = 8, P_UP = 16, P_DOWN = 32, P_LEFT = 64, P_RIGHT = 128, P_CIRCLE = 256, P_TRIANGLE = 512, P_L = 1024, P_R = 2048 };
unsigned psp_texture(int *w, int *h);                                 // the picture (bottom row first)
bool psp_pixels(std::vector<uint8_t> &rgb, int *w, int *h);           // a copy, top row first
void psp_sound(std::vector<int16_t> &out);                            // new stereo sound since the last call, 44100 a second
bool psp_save(std::vector<uint8_t> &out);
bool psp_load(const uint8_t *d, size_t n);
uint8_t *psp_ram(uint32_t addr, uint32_t n);                          // memory at a PSP address, or null
void psp_poked(uint32_t addr, uint32_t n);                            // program bytes were changed there
extern void (*psp_log)(int level, const char *line);
