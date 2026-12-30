// The slow number work of the hack tool, in C++: the same results as its own JavaScript, byte for byte (tests/same.js checks).
#pragma once
#include <cstdint>
#include <vector>
typedef std::vector<uint8_t> Bytes;
struct Piece { int src; uint32_t a, b, c; };                         // src 1: ['src', a, b, c]; src 0: ['new', a, b]; src 2: ['src', a, b]
void fast_unpack(const uint8_t *s, size_t n, Bytes &out);            // LZSS, as FF4.lzssDecode
void fast_repack(const uint8_t *orig, size_t on, const uint8_t *dec, size_t dn, const uint8_t *nd, size_t nn, Bytes &out, std::vector<Piece> &pieces);   // FF4.lzssResync
uint32_t fast_crc(uint32_t c, const uint8_t *d, size_t n);           // no final flip
bool fast_tim2(const uint8_t *c, size_t len, size_t o, int *w, int *h, Bytes &rgba);
bool fast_hash(int bits, const uint8_t *d, size_t n, uint8_t *out);  // 1 = SHA-1, 256 = SHA-256
bool fast_aes(bool enc, const uint8_t *key, const uint8_t *iv, const uint8_t *d, size_t n, uint8_t *out);   // AES-128-CBC, whole blocks, no padding
void fast_map(int w, int h, int cs, const uint16_t *a, const uint16_t *b, const uint8_t *const sheet[4], const int sw[4], const int sh[4], Bytes &out);   // FF4.drawMap
struct Blit { uint8_t *d; int dw, dh; const uint8_t *s; int sw, sh; double sx, sy, sW, sH, x, y, w, h, alpha; bool smooth, atop; };
void fast_blit(const Blit &b);                                       // a canvas' drawImage, with a browser's rounding of see-through colours
struct ScanIn { int w, h; const uint16_t *L0, *L1; const int32_t *at, *freq; const uint8_t *px, *open, *blocked, *door; };   // at[1024]: which 32 x 32 picture in px a tile has, or -1
struct ScanOut { Bytes F, kind, reach; std::vector<int32_t> lab, bg, comps; };
void fast_scan(const ScanIn &in, ScanOut &out);                      // FF4PIECES.scan
void fast_cut(const uint8_t *b, const uint8_t *f, uint8_t *one);     // FF4POTS.cutMask
