// (Final Fantasy IV Complete Collection PC's copy, 2026-12-31, from Final Fight PC's. New: large pictures keep their detail (Icon), the strip in two halves
//  (LayoutIn::part), and the clock as a small picture of its own (drawBadge), because the game's picture lives on the video card here.)
// (Final Fight PC's copy of the shared engine, 2026-12-29, from FF6 PC's: the same look and rules. Here the panel is a strip beside
//  the game (drawPanel) and the clock goes over the game's own picture (drawClock). New: enemies with their life (TrackerData::bars).
//  The look is changed in A Link to the Past PC first, then here.)
#include <sstream>
// The screen as one picture: the game (with the ghost) and the side panels (map, tracker, splits), drawn in software
// so that what you see is exactly what F12 records. Text uses the launcher's Lato font (stb_truetype).
#include "run.h"
#include <cstring>
#include <cmath>
#include <algorithm>
#include <map>
// ---------------------------------------------------------------- canvas
static inline uint32_t mix(uint32_t d, uint32_t s, int a) {
    if (a >= 255) return s | 0xFF000000u; if (a <= 0) return d;
    uint32_t rb = ((s & 0xFF00FF) * a + (d & 0xFF00FF) * (255 - a)) >> 8 & 0xFF00FF, g = ((s & 0xFF00) * a + (d & 0xFF00) * (255 - a)) >> 8 & 0xFF00;
    return 0xFF000000u | rb | g;
}
void Canvas::fill(int x, int y, int W, int H, uint32_t c) {
    int x0 = std::max(0, x), y0 = std::max(0, y), x1 = std::min(w, x + W), y1 = std::min(h, y + H);
    for (int j = y0; j < y1; j++) { uint32_t *p = &px[(size_t)j * w]; for (int i = x0; i < x1; i++) p[i] = c | 0xFF000000u; }
}
void Canvas::blend(int x, int y, int W, int H, uint32_t c, int a) {
    int x0 = std::max(0, x), y0 = std::max(0, y), x1 = std::min(w, x + W), y1 = std::min(h, y + H);
    for (int j = y0; j < y1; j++) { uint32_t *p = &px[(size_t)j * w]; for (int i = x0; i < x1; i++) p[i] = mix(p[i], c, a); }
}
void Canvas::frame(int x, int y, int W, int H, uint32_t c, int t) { fill(x, y, W, t, c); fill(x, y + H - t, W, t, c); fill(x, y, t, H, c); fill(x + W - t, y, t, H, c); }
void Canvas::img(const Img &im, int x, int y, int sc, int alpha, bool gray) {
    if (!im.ok()) return;
    for (int j = 0; j < im.h * sc; j++) { int Y = y + j; if (Y < 0 || Y >= h) continue;
        for (int i = 0; i < im.w * sc; i++) { int X = x + i; if (X < 0 || X >= w) continue;
            uint32_t s = im.px[(size_t)(j / sc) * im.w + i / sc]; int a = (int)(s >> 24) * alpha / 255; if (!a) continue;
            if (gray) { int r = s >> 16 & 255, g = s >> 8 & 255, b = s & 255, l = (r * 3 + g * 6 + b) / 10 / 3 + 30; s = 0xFF000000u | l << 16 | l << 8 | l; }
            px[(size_t)Y * w + X] = mix(px[(size_t)Y * w + X], s, a); } }
}
void Canvas::imgFit(const Img &im, int x, int y, int W, int H, int alpha, bool gray) {
    if (!im.ok() || W <= 0 || H <= 0) return;
    int sc = std::max(1, std::min(W / im.w, H / im.h));
    if (sc >= 1 && im.w * sc <= W && im.h * sc <= H) { img(im, x + (W - im.w * sc) / 2, y + (H - im.h * sc) / 2, sc, alpha, gray); return; }
    double f = std::min((double)W / im.w, (double)H / im.h); int dw = std::max(1, (int)(im.w * f)), dh = std::max(1, (int)(im.h * f)), ox = x + (W - dw) / 2, oy = y + (H - dh) / 2;
    for (int j = 0; j < dh; j++) for (int i = 0; i < dw; i++) { int X = ox + i, Y = oy + j; if (X < 0 || Y < 0 || X >= w || Y >= h) continue;
        uint32_t s = im.px[(size_t)std::min(im.h - 1, (int)(j / f)) * im.w + std::min(im.w - 1, (int)(i / f))]; int a = (int)(s >> 24) * alpha / 255; if (a) px[(size_t)Y * w + X] = mix(px[(size_t)Y * w + X], s, a); }
}

// ---------------------------------------------------------------- layouts: A Link to the Past PC's side panels (ALttP PC rtk_panels.c)
// The same screen as ALttP PC, copied part for part: the game stays 4:3 in the middle of a 16:9 picture and the space
// at the sides shows a map and a tracker, drawn at the game's own pixel size in the game's own letters and digits (read
// from the running game's pattern tables; a small 5x7 font only for the signs the game has no tile for). Nothing covers
// the game. Layouts as ALttP PC's SidePanels: "1" = map left + tracker right, "tracker" = the game left + the big
// tracker right, "tracker-left" = the same with the tracker on the left, "0" = just the game (the race clock at the top
// right of the game, as ALttP PC draws it in its HUD). Only the splits, items and pictures are each game's own.
// "slim" (Zelda II first, 2026-12-07) = the game much bigger: shown in the 4:3 shape of a TV (320 x 240 game pixels, 3/4 of
// the 16:9 picture) with ALttP PC's tracker (WidePanel, the same rows in the same order: game, category, splits with their
// pictures, the big clock under them, previous segment / real / PB, items, big items, stats) fitted into a 105-pixel strip.
// Zelda 1 and Zelda II both use this one slim (Zelda 1's own narrower slim was dropped at the merge).
const char *nextLayout(const std::string &c) { return c == "0" ? "1" : c == "1" ? "tracker" : c == "tracker" ? "tracker-left" : c == "tracker-left" ? "slim" : "0"; }
static int sideOf(int visH) { return (visH * 16 / 9 - 256) / 2; }   // ALttP PC: (h * 16 / 9 - 256) / 2 game pixels a side
static int slimGameW(int visH) { return visH * 4 / 3; }   // the game in a 4:3 TV's shape: 320 game pixels wide for 240 rows
int layoutWidth(const std::string &layout, int visH, int scale, int *gameX, int *gameW, int srcW) {
    if (layout == "0") { if (gameW) *gameW = srcW * scale; if (gameX) *gameX = 0; return srcW * scale; }
    int side = sideOf(visH);
    if (layout == "slim") { if (gameW) *gameW = slimGameW(visH) * scale; if (gameX) *gameX = 0; return (256 + side * 2) * scale; }
    if (gameW) *gameW = 256 * scale;
    if (gameX) *gameX = (layout == "1" ? side : layout == "tracker" ? 0 : side * 2) * scale;
    return (256 + side * 2) * scale;
}
static const Img *pic(const LayoutIn &in, const std::string &k) { if (!in.pics) return nullptr; auto it = in.pics->find(k); return it == in.pics->end() || !it->second.ok() ? nullptr : &it->second; }

namespace z3 {
enum : uint32_t { kBg = 0x10161c, kLine = 0x34404c, kGold = 0xf2c94c, kText = 0xdde6ee, kMute = 0x7a8896, kGood = 0x6fd36f,
                  kBad = 0xff7a6a, kGhost = 0x7ab8ff, kCur = 0x1e3a6e };
static Canvas *C; static int S = 3, HH = 240; static unsigned frameCounter;
static void Px(int x, int y, uint32_t c) { C->fill(x * S, y * S, S, S, c); }
static void Rect(int x, int y, int w, int h, uint32_t c) { if (w > 0 && h > 0) C->fill(x * S, y * S, w * S, h * S, c); }
static void Frame(int x, int y, int w, int h, uint32_t c) { Rect(x, y, w, 1, c); Rect(x, y + h - 1, w, 1, c); Rect(x, y, 1, h, c); Rect(x + w - 1, y, 1, h, c); }
static uint32_t Dim(uint32_t c, int n) { return ((c >> 16 & 255) * n / 256) << 16 | ((c >> 8 & 255) * n / 256) << 8 | (c & 255) * n / 256; }
// ALttP PC's small font (rtk_setup.c kGlyphs), for the signs the game's own font has no tile for
static const char kGlyphChars[] = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789.,!?'-:()/\">%_+";
static const uint8_t kGlyphs[][7] = {
  {14,17,17,31,17,17,17},{30,17,17,30,17,17,30},{14,17,16,16,16,17,14},{30,17,17,17,17,17,30},{31,16,16,30,16,16,31},
  {31,16,16,30,16,16,16},{14,17,16,23,17,17,15},{17,17,17,31,17,17,17},{14,4,4,4,4,4,14},{7,2,2,2,2,18,12},
  {17,18,20,24,20,18,17},{16,16,16,16,16,16,31},{17,27,21,21,17,17,17},{17,17,25,21,19,17,17},{14,17,17,17,17,17,14},
  {30,17,17,30,16,16,16},{14,17,17,17,21,18,13},{30,17,17,30,20,18,17},{15,16,16,14,1,1,30},{31,4,4,4,4,4,4},
  {17,17,17,17,17,17,14},{17,17,17,17,17,10,4},{17,17,17,21,21,21,10},{17,17,10,4,10,17,17},{17,17,10,4,4,4,4},
  {31,1,2,4,8,16,31},{14,17,19,21,25,17,14},{4,12,4,4,4,4,14},{14,17,1,2,4,8,31},{31,2,4,2,1,17,14},
  {2,6,10,18,31,2,2},{31,16,30,1,1,17,14},{6,8,16,30,17,17,14},{31,1,2,4,8,8,8},{14,17,17,14,17,17,14},
  {14,17,17,15,1,2,12},{0,0,0,0,0,12,12},{0,0,0,0,12,4,8},{4,4,4,4,4,0,4},{14,17,1,2,4,0,4},
  {4,4,8,0,0,0,0},{0,0,0,31,0,0,0},{0,12,12,0,12,12,0},{2,4,8,8,8,4,2},{8,4,2,2,2,4,8},
  {1,1,2,4,8,16,16},{10,10,20,0,0,0,0},{8,4,2,1,2,4,8},{24,25,2,4,8,19,3},{0,0,0,0,0,0,31},{0,4,4,31,4,4,0} };
static int TextW(const char *s) { return (int)strlen(s) * 6 - 1; }
static void Text(int x, int y, const char *s, uint32_t c) {
    for (; *s; s++, x += 6) {
        char ch = *s >= 'a' && *s <= 'z' ? *s - 32 : *s; const char *p = ch ? strchr(kGlyphChars, ch) : nullptr;
        if (ch == ' ' || !p) continue;
        const uint8_t *g = kGlyphs[p - kGlyphChars];
        for (int r = 0; r < 7; r++) for (int b = 0; b < 5; b++) if (g[r] & (16 >> b)) Px(x + b, y + r, c);
    }
}
static void TextC(int x0, int w, int y, const char *s, uint32_t c) { Text(x0 + (w - TextW(s)) / 2, y, s, c); }

// ---------- the game's own letters and digits, read from its pattern tables (like ALttP PC reads its HUD tiles) ----------
static uint8_t g_dig[10][64], g_let[26][64]; static int g_let_w[26], g_dig_w[10]; static bool g_dig_ok, g_let_ok; static uint8_t g_face;
static int g_dig_adv = 8;
static void grabFont(RunGame *g) {   // letters sit at the left, each as wide as it is; digits all as wide as the widest
    auto grab = [&](char c, uint8_t *out, int &w) {
        uint8_t v8[64]; int left = 8, right = 0; if (!g->glyph(c, v8)) return false;
        for (int i = 0; i < 64; i++) if (v8[i]) { left = std::min(left, i & 7); right = std::max(right, (i & 7) + 1); }
        if (right <= left) return false;
        memset(out, 0, 64); for (int y = 0; y < 8; y++) for (int x = left; x < 8; x++) out[y * 8 + x - left] = v8[y * 8 + x];
        w = right - left + 1; return true;
    };
    bool ok = true; int adv = 0;
    for (int d = 0; d < 10; d++) { ok &= grab((char)('0' + d), g_dig[d], g_dig_w[d]); adv = std::max(adv, g_dig_w[d]); }
    for (int d = 0; d < 26; d++) ok &= grab((char)('A' + d), g_let[d], g_let_w[d]);
    for (int d = 0; d < 10; d++) { int sh = (adv - g_dig_w[d]) / 2; uint8_t t[64] = { 0 }; if (sh > 0) { for (int y = 0; y < 8; y++) for (int x = sh; x < 8; x++) t[y * 8 + x] = g_dig[d][y * 8 + x - sh]; memcpy(g_dig[d], t, 64); } }   // a 1 in the middle of its place
    if (ok) { g_face = 2; g_dig_adv = adv; g_dig_ok = g_let_ok = true; }
}
static int ZCharW(char ch) {
    if (ch >= 'a' && ch <= 'z') ch -= 32;
    if (g_let_ok && ch >= 'A' && ch <= 'Z') return g_let_w[ch - 'A'];
    if (g_let_ok && ch == ' ') return 4;
    return ch >= '0' && ch <= '9' && g_dig_ok ? g_dig_adv : (ch == ':' || ch == '.') && g_dig_ok ? 4 : 6;
}
static int ZW(const char *s) { int w = 0; for (; *s; s++) w += ZCharW(*s); return w - 1; }
// digits (and : .) and letters in the game's own font; sc = 1 or 2
static void ZTextS(int x, int y, const char *s, uint32_t c, int sc) {
    uint32_t shade = Dim(c, 150);
    for (; *s; s++) {
        char ch = *s >= 'a' && *s <= 'z' ? *s - 32 : *s; int adv = ZCharW(ch);
        const uint8_t *g = g_let_ok && ch >= 'A' && ch <= 'Z' ? g_let[ch - 'A'] : g_dig_ok && ch >= '0' && ch <= '9' ? g_dig[ch - '0'] : nullptr;
        if (g) {
            for (int py = 0; py < 8; py++) for (int px = 0; px < 8; px++) { int v = g[py * 8 + px]; if (v) Rect(x + px * sc, y + py * sc, sc, sc, v == g_face ? c : shade); }
        } else if (g_dig_ok && (ch == ':' || ch == '.')) {
            int dots[2] = { 2, 5 };
            for (int k = ch == '.' ? 1 : 0; k < 2; k++) Rect(x, y + dots[k] * sc, 2 * sc, 2 * sc, c);
        } else if (ch != ' ') {
            const char *p = strchr(kGlyphChars, ch);
            if (p) { const uint8_t *gl = kGlyphs[p - kGlyphChars]; for (int r = 0; r < 7; r++) for (int b = 0; b < 5; b++) if (gl[r] & (16 >> b)) Rect(x + b * sc, y + r * sc, sc, sc, c); }
        }
        x += adv * sc;
    }
}
static void ZText(int x, int y, const char *s, uint32_t c) { ZTextS(x, y, s, c, 1); }
static void ZTextC(int x0, int w, int y, const char *s, uint32_t c) { ZText(x0 + (w - ZW(s)) / 2, y, s, c); }
static std::string upper(std::string s) { for (auto &ch : s) if (ch >= 'a' && ch <= 'z') ch -= 32; return s; }

// a picture in a 16x16 box (the game's own sprite, shrunk if bigger), grey until you have it
static void ZText(int x, int y, const char *s, uint32_t c);
static int ZW(const char *s);
static std::string upper(std::string s);
static bool g_noLetters;
static void Icon(int x, int y, const Img *im, bool have, const std::string &label = "", bool fallback = true) {
    if (!im && !fallback) return;   // Zelda 1: every item and split has a picture, made a moment after play starts: nothing until then (no letters or boxes)
    if (!im && !label.empty()) {   // no picture in the game (Zelda II's spells): its first letters in the game's font
        std::string l = upper(label).substr(0, 2); if (ZW(l.c_str()) > 15) l = l.substr(0, 1);
        Frame(x, y, 16, 16, kLine); ZText(x + (16 - ZW(l.c_str())) / 2, y + 4, l.c_str(), have ? kText : kMute); return; }
    if (!im) { Frame(x + 2, y + 2, 12, 12, kLine); return; }
    if (im->w > 32 || im->h > 32) {   // a portrait: every dot of the window is the mean of what lies under it
        int B = 16 * S; double k = std::max(im->w, im->h) / (double)B; int dw = (int)(im->w / k), dh = (int)(im->h / k), ox = x * S + (B - dw) / 2, oy = y * S + (B - dh) / 2;
        for (int j = 0; j < dh; j++) for (int i = 0; i < dw; i++) { int X = ox + i, Y = oy + j; if (X < 0 || Y < 0 || X >= C->w || Y >= C->h) continue; int x0 = (int)(i * k), x1 = std::min(im->w, std::max(x0 + 1, (int)((i + 1) * k))), y0 = (int)(j * k), y1 = std::min(im->h, std::max(y0 + 1, (int)((j + 1) * k))); unsigned r = 0, g = 0, b = 0, a = 0, n = 0;
            for (int v = y0; v < y1; v++) for (int u = x0; u < x1; u++) { uint32_t c = im->px[(size_t)v * im->w + u], q = c >> 24; r += (c >> 16 & 255) * q; g += (c >> 8 & 255) * q; b += (c & 255) * q; a += q; n++; } if (!a) continue;
            uint32_t c = (r / a) << 16 | (g / a) << 8 | b / a; if (!have) { int l = (int)((r + g + b) / a) / 3; c = Dim((uint32_t)(l << 16 | l << 8 | l), 110); } uint32_t &d = C->px[(size_t)Y * C->w + X]; d = mix(d, c, (int)(a / n)); }
        return; }
    int sw = im->w, sh = im->h, f = std::max(1, std::max((sw + 15) / 16, (sh + 15) / 16)), dw = sw / f, dh = sh / f, ox = x + (16 - dw) / 2, oy = y + (16 - dh) / 2;
    for (int j = 0; j < dh; j++) for (int i = 0; i < dw; i++) {
        uint32_t c = im->px[(size_t)(j * f) * sw + i * f]; if ((c >> 24) < 128) continue;
        if (!have) { int l = ((c >> 16 & 255) + (c >> 8 & 255) + (c & 255)) / 3; c = Dim((uint32_t)(l << 16 | l << 8 | l), 110); }
        Px(ox + i, oy + j, c & 0xffffff);
    }
}

static void Clock(char *o, int64_t ms) {   // h:mm:ss or m:ss
    int64_t s = ms / 1000;
    if (s >= 3600) sprintf(o, "%d:%02d:%02d", (int)(s / 3600), (int)(s / 60 % 60), (int)(s % 60)); else sprintf(o, "%d:%02d", (int)(s / 60), (int)(s % 60));
}
// a split's time in a narrow strip: from an hour on 1H20 (FF6: runs of many hours; 1:20:45 has no room beside a name)
static void RowClock(char *o, int64_t ms, int w) { if (ms >= 3600000 && w < 120) sprintf(o, "%dH%02d", (int)(ms / 3600000), (int)(ms / 60000 % 60)); else Clock(o, ms); }
static std::vector<std::string> Wrap(const std::string &s, int maxW, int (*width)(const char *));
static void Delta(char *o, int64_t d) {   // -4.7 under a minute, -1:02 above
    int64_t ms = d < 0 ? -d : d;
    if (ms < 60000) sprintf(o, "%c%d.%d", d < 0 ? '-' : '+', (int)(ms / 1000), (int)(ms / 100 % 10));
    else sprintf(o, "%c%d:%02d", d < 0 ? '-' : '+', (int)(ms / 60000), (int)(ms / 1000 % 60));
}
// a split's name; the short one like ALttP PC's (PEN1, CRY1, MSWD): "TRIFORCE 3" -> TRI3, "WOODEN SWORD" -> WSWORD
static std::string SplitName(const Race &R, int k, bool shrt) {
    std::string n = upper(R.splits[k].name); size_t p = n.find(" ("); if (p != std::string::npos) n = n.substr(0, p);
    if (!shrt || n.size() <= 6) return n;
    if (R.g) { std::string q = R.g->shortName(R.splits[k].ev); if (!q.empty() && n == upper(R.g->eventLabel(R.splits[k].ev))) return upper(q); }
    std::vector<std::string> w; size_t a = 0; while (a < n.size()) { size_t b = n.find(' ', a); if (b == std::string::npos) b = n.size(); if (b > a) w.push_back(n.substr(a, b - a)); a = b + 1; }
    if (w.size() >= 2 && isdigit((unsigned char)w.back()[0])) return w[0].substr(0, 3) + w.back();
    for (size_t i = 1; i < w.size(); i++) if (w[i].find_first_not_of("0123456789") == std::string::npos) return w[0].substr(0, 3) + w[i];   // "CRYSTAL 1 PLACED" -> CRY1
    if (w.size() >= 2 && isdigit((unsigned char)w[0][0])) return w[1].substr(0, 3) + w[0].substr(0, w[0].find_first_not_of("0123456789"));   // "1ST CRYSTAL PLACED" -> CRY1
    std::string s; for (size_t i = 0; i + 1 < w.size(); i++) s += w[i][0];
    return (s + w.back()).substr(0, 6);
}
static int64_t SplitRef(const Race &R, int k) { return k >= 0 && k < (int)R.pbT.size() ? R.pbT[k] : -1; }   // your personal best
static int64_t Segment(const std::vector<int64_t> &t, int k) { if (t[k] < 0) return -1; for (int j = k - 1; j >= 0; j--) if (t[j] >= 0) return t[k] - t[j]; return t[k]; }
static int Cur(const Race &R) { return R.state == 2 ? (int)R.splits.size() : R.cur; }

// ---------- the map (left panel of the map + tracker layout) ----------
static void LeftPanel(const LayoutIn &in, int x0, int w) {
    int iw = w - 6, ix = x0 + 3;
    ZTextC(x0, w, 4, "MAP", kGold);
    int my = 14, mh = iw;
    Rect(ix - 1, my - 1, iw + 2, mh + 2, kLine);
    MapView m; int gx = -1, gy = -1; const GhostFrame *gf = nullptr; Race *R = in.race;
    if (R && R->ghostOk && R->state == 1 && R->frames < R->ghostPlay.size()) gf = &R->ghostPlay[R->frames];
    in.g->mapView(m, gf, &gx, &gy);
    bool blink = (frameCounter & 16) != 0;
    if (!m.img.ok()) { Rect(ix, my, iw, mh, 0x203040); TextC(x0, w, my + mh + 6, upper(m.title).c_str(), kText); return; }
    // around Link, one map pixel a game pixel
    int cx = m.lx >= 0 ? m.lx : m.img.w / 2, cy = m.ly >= 0 ? m.ly : m.img.h / 2;
    int ox = cx - iw / 2, oy = cy - mh / 2;
    if (ox > m.img.w - iw) ox = m.img.w - iw; if (oy > m.img.h - mh) oy = m.img.h - mh; if (ox < 0) ox = 0; if (oy < 0) oy = 0;
    for (int j = 0; j < mh; j++) for (int i = 0; i < iw; i++) {
        int sx = ox + i, sy = oy + j; uint32_t c = sx < m.img.w && sy < m.img.h ? m.img.px[(size_t)sy * m.img.w + sx] : 0;
        Px(ix + i, my + j, (c >> 24) ? c & 0xffffff : 0x203040);
    }
    if (gx >= 0) { int px = gx - ox, py = gy - oy; if (px >= 2 && py >= 2 && px < iw - 2 && py < mh - 2) { Rect(ix + px - 2, my + py - 2, 5, 5, 0x10203a); Rect(ix + px - 1, my + py - 1, 3, 3, kGhost); } }
    if (m.lx >= 0) { Rect(ix + cx - ox - 2, my + cy - oy - 2, 5, 5, blink ? 0xffffff : 0x101010); Rect(ix + cx - ox - 1, my + cy - oy - 1, 3, 3, 0xff3030); }
    // the whole map, small
    int wy = my + mh + 6, ws = iw, wh = std::max(1, m.img.h * iw / m.img.w);
    for (int j = 0; j < wh; j++) for (int i = 0; i < ws; i++) { uint32_t c = m.img.px[(size_t)(j * m.img.h / wh) * m.img.w + i * m.img.w / ws]; Px(ix + i, wy + j, (c >> 24) ? c & 0xffffff : 0x203040); }
    Frame(ix + ox * ws / m.img.w, wy + oy * wh / m.img.h, std::min(iw, m.img.w) * ws / m.img.w + 1, std::min(mh, m.img.h) * wh / m.img.h + 1, 0xffffff);
    if (m.lx >= 0) Rect(ix + m.lx * ws / m.img.w - 1, wy + m.ly * wh / m.img.h - 1, 3, 3, blink ? 0xffffff : 0xe04040);
    { int ty = wy + wh + 4; for (auto &l : Wrap(upper(m.title), w - 2, TextW)) { TextC(x0, w, ty, l.c_str(), kGood); ty += 9; } }
}

// ---------- the tracker beside the map: items, the big items, then the splits ----------
static void RightPanel(const LayoutIn &in, int x0, int w, int y0 = 0) {
    Race *R = in.race; TrackerData t; in.g->tracker(t);
    int ix = x0 + (w - 64) / 2;
    ZTextC(x0, w, y0 + 4, t.bigLabel.empty() ? "ITEMS" : t.bigLabel.c_str(), kGold);
    for (size_t j = 0; j < t.items.size(); j++) Icon(ix + (int)(j & 3) * 16, y0 + 14 + (int)(j >> 2) * 16, pic(in, t.items[j].pic), t.items[j].have, t.items[j].label, !g_noLetters);
    int y = y0 + 14 + (int)(t.items.size() + 3) / 4 * 16 + 2;
    if (!t.big.empty()) {   // Triforce pieces / crystals, small, in a row (like ALttP PC's crystals)
        int n = (int)t.big.size(), step = std::min(16, (w - 4) / n), bx = x0 + (w - step * n) / 2 - (16 - step) / 2;
        for (int k = 0; k < n; k++) Icon(bx + k * step, y - 2, pic(in, t.big[k].pic), t.big[k].have);
        y += 16;
    }
    Rect(x0 + 3, y, w - 6, 1, kLine);
    y += 4;
    if (!R || !R->cfg.on) { char s[24];
        if (!t.onlyStats) { snprintf(s, sizeof s, "HEARTS %d", t.heartsMax / 2); ZTextC(x0, w, y, s, kText); return; }
        for (auto &q : t.stats) { ZText(x0 + 3, y, upper(q.label).c_str(), kMute); if (ZW(upper(q.label).c_str()) + ZW(q.value.c_str()) + 10 > w) y += 9;
            ZText(x0 + w - 3 - ZW(q.value.c_str()), y, q.value.c_str(), kText); y += 10; }
        return; }
    // the splits (a window of six): green = ahead of your best, red = behind
    int n = (int)R->splits.size(), cur = Cur(*R);
    int first = n <= 6 ? 0 : cur - 2 < 0 ? 0 : cur - 2 > n - 6 ? n - 6 : cur - 2;
    const std::vector<int64_t> &T = R->mainT();
    for (int k = first; k < first + 6 && k < n; k++, y += 9) {
        int64_t mine = R->state ? T[k] : -1, ref = SplitRef(*R, k);
        char a[16];
        if (mine >= 0) RowClock(a, mine, w); else if (ref >= 0) RowClock(a, ref, w); else strcpy(a, "-");
        uint32_t c = mine < 0 ? kMute : (ref >= 0 ? (mine <= ref ? kGood : kBad) : kText);
        if (k == cur && R->state == 1) Rect(x0 + 1, y - 1, w - 2, 9, kCur);
        std::string nm = SplitName(*R, k, true); while (nm.size() > 1 && ZW(nm.c_str()) > w - 9 - ZW(a)) nm.pop_back();   // never over its time
        ZText(x0 + 3, y, nm.c_str(), mine >= 0 || k == cur ? kText : kMute);
        ZText(x0 + w - 3 - ZW(a), y, a, c);
    }
}

// ---------- the big tracker (the layouts without the map), laid out like a speedrun timer ----------
// a line too wide for the strip goes onto more lines at its spaces (Nick 2026-12-18: nothing cut off or past the strip's
// edge); only one word wider than the strip loses its last letters
static std::vector<std::string> Wrap(const std::string &s, int maxW, int (*width)(const char *)) {
    std::vector<std::string> out; std::string line, word; std::istringstream is(s);
    while (is >> word) {
        while (word.size() > 1 && width(word.c_str()) > maxW) word.pop_back();
        std::string t = line.empty() ? word : line + " " + word;
        if (!line.empty() && width(t.c_str()) > maxW) { out.push_back(line); line = word; } else line = t;
    }
    if (!line.empty()) out.push_back(line);
    return out;
}
static void WidePanel(const LayoutIn &in, int x0, int w) {
    Race *R = in.race; int xr = x0 + w - 4, y = 3;
    char t[48];
    bool race = R && R->cfg.on && R->state != 0 && in.part != 1;
    std::string title = in.g->title();
    std::string cat = R && R->cfg.on ? upper(R->catName) : upper(in.g->place());
    if (ZW(cat.c_str()) > w - 4) { size_t p = cat.find(" ("); if (p != std::string::npos) cat = cat.substr(0, p); }
    // a category too long for one line that has a name before a colon ("ZELDA UNIVERSE: COMPLETE"): that name takes the
    // title line and the rest is the category, so the strip keeps its two header lines and DEATHS stays on it (2026-12-18)
    if (ZW(cat.c_str()) > w - 4) { size_t p = cat.find(": "); if (p != std::string::npos) { title = cat.substr(0, p); cat = cat.substr(p + 2); } }
    for (auto &l : Wrap(title, w - 2, ZW)) { ZTextC(x0, w, y, l.c_str(), kText); y += 10; }
    for (auto &l : Wrap(cat, w - 4, ZW)) { ZTextC(x0, w, y + 1, l.c_str(), kGold); y += 11; }
    Rect(x0 + 2, y, w - 4, 1, kLine); y += 2;
    if (race) {
        const std::vector<int64_t> &sp = R->mainT(); int n = (int)R->splits.size(), cur = Cur(*R);
        const int rows = 6, rh = 16;   // a whole 16px picture per row
        std::vector<int> list;
        if (n <= rows) { for (int k = 0; k < n; k++) list.push_back(k); }
        else { int first = cur - 2; if (first < 0) first = 0; if (first > n - rows) first = n - rows; for (int k = first; k < first + rows - 1; k++) list.push_back(k); list.push_back(n - 1); }
        int lastDone = -1; for (int k = 0; k < n; k++) if (sp[k] >= 0) lastDone = k;
        int m = (int)list.size();
        // one name style for the whole list (Nick 2026-12-18: "WSWORD", "TRI1" next to "TRIFORCE 2" looked mixed): the
        // short names (ALttP PC's PEN1, CRY1) for every row when any row's full name would not fit beside a time
        bool shortAll = false;
        for (int r = 0; r < m; r++) { int k = list[r]; std::string nm = SplitName(*R, k, false); if (ZW(nm.c_str()) + 24 + ZW("0:00") > w - 4) shortAll = true; }
        for (int r = 0; r < m; r++, y += rh) {
            int k = list[r]; int64_t ref = SplitRef(*R, k);
            if (r == m - 1 && n > rows && list[r - 1] != n - 2) Rect(x0 + 2, y - 1, w - 4, 1, kLine);
            if (k == cur && R->state == 1) Rect(x0 + 1, y, w - 2, rh, kCur);
            // every split row has a picture, as ALttP PC's: the game's own sprite, else a "text:XX" box (Zelda II's spells,
            // techniques: the same letters the tracker shows), else its tag (Z1 / Z2 / Z3 in a Zelda Universe run)
            const std::string &sp_pic = R->splits[k].pic;
            std::string lab = !R->splits[k].tag.empty() ? R->splits[k].tag : sp_pic.compare(0, 5, "text:") == 0 ? sp_pic.substr(5) : "";
            Icon(x0 + 2, y, pic(in, sp_pic), true, lab, !(g_noLetters && lab.empty()));
            char tm[16];
            if (sp[k] >= 0) RowClock(tm, sp[k], w); else if (ref >= 0) RowClock(tm, ref, w); else strcpy(tm, "-");
            std::string nm = SplitName(*R, k, shortAll); if (ZW(nm.c_str()) + 24 + ZW(tm) > w - 4) nm = SplitName(*R, k, true);
            while (w < 120 && nm.size() > 1 && ZW(nm.c_str()) + 24 + ZW(tm) > w - 4) nm.pop_back();   // the slim strip: never over its time
            ZText(x0 + 20, y + 5, nm.c_str(), sp[k] >= 0 || k == cur ? 0xffffff : kMute);
            uint32_t tc = sp[k] >= 0 ? 0xffffff : kMute;
            if (sp[k] >= 0) { int64_t sg = Segment(sp, k); if (k < (int)R->bestSeg.size() && R->bestSeg[k] >= 0 && sg >= 0 && sg < R->bestSeg[k]) tc = kGold; }   // the best segment ever
            int tx = xr - ZW(tm);
            ZText(tx, y + 5, tm, tc);
            if (sp[k] >= 0 && ref >= 0) { char d[16]; Delta(d, sp[k] - ref); int dx = tx - 4 - ZW(d); if (dx > x0 + 20 + ZW(nm.c_str()) + 2) ZText(dx, y + 5, d, sp[k] - ref <= 0 ? kGood : kBad); }
        }
        y += 2;
        // the big timer: green ahead of your best, red behind, gold once the run beats it
        int64_t now = R->mainMs(), refNow = cur < n ? SplitRef(*R, cur) : -1, refLast = lastDone >= 0 ? SplitRef(*R, lastDone) : -1;
        bool pbHave = !R->pbT.empty() && R->pbT.back() >= 0;
        uint32_t col = 0xffffff;
        if (R->state == 2) col = R->newPb ? kGold : 0xffffff;
        else if (refNow >= 0 && now > refNow) col = kBad;
        else if (refLast >= 0) col = sp[lastDone] <= refLast ? kGood : kBad;
        else if (pbHave) col = kGood;
        Clock(t, now);
        char cs[8]; snprintf(cs, sizeof cs, ".%02d", (int)(now / 10 % 100));
        int bw = ZW(t) * 2 + ZW(cs) + 2;
        if (bw <= w - 5) { ZTextS(xr - bw, y + 2, t, col, 2); ZText(xr - ZW(cs), y + 9, cs, col); }
        else if (ZW(t) * 2 <= w - 5) ZTextS(xr - ZW(t) * 2, y + 2, t, col, 2);   // hours in the slim strip: no hundredths
        else { ZText(xr - ZW(t) - ZW(cs) - 1, y + 6, t, col); ZText(xr - ZW(cs), y + 6, cs, col); }
        y += 19;
        // previous segment against your best one, and real time / PB
        if (lastDone >= 0 && SplitRef(*R, lastDone) >= 0) {
            int64_t seg = Segment(sp, lastDone), refseg = -1; int prev = -1;
            for (int k = lastDone - 1; k >= 0; k--) if (sp[k] >= 0) { prev = k; break; }
            int64_t r1 = SplitRef(*R, lastDone), r0 = prev >= 0 ? SplitRef(*R, prev) : 0;
            if (r0 >= 0) refseg = r1 - r0;
            ZText(x0 + 4, y, w < 120 ? "LAST" : "LAST ONE", kMute);
            if (refseg >= 0) { char d[16]; Delta(d, seg - refseg); ZText(xr - ZW(d), y, d, seg - refseg <= 0 ? kGood : kBad); }
            y += 9;
        }
        char r2[24];
        if (R->cfg.gameTime) { Clock(r2, R->realMs()); ZText(x0 + 4, y, "REAL", kMute); ZText(x0 + 4 + ZW("REAL ") + 1, y, r2, kMute); }
        if (pbHave) { Clock(r2, R->pbT.back()); ZText(xr - ZW(r2), y, r2, kMute); ZText(xr - ZW(r2) - ZW("PB ") - 2, y, "PB", kMute); }
        y += 10;
        Rect(x0 + 2, y, w - 4, 1, kLine); y += 3;
    } else {
        y += 2;
    }
    // items, eight a row, then the big items (Triforce pieces / crystals) under them
    TrackerData tr; in.g->tracker(tr); if (in.part == 2 && race) return; if (in.part == 2) { tr.barsTitle.clear(); } if (in.part == 1 && !(R && R->cfg.on && R->state)) tr.stats.clear();
    int per = std::max(1, std::min(8, (w - 4) / 16)), rowW = per * 16;   // eight a row as ALttP PC; fewer in a narrower strip
    int ix = x0 + (w - rowW) / 2, haveItems = 0;
    for (size_t j = 0; j < tr.items.size(); j++) { Icon(ix + (int)(j % per) * 16, y + (int)(j / per) * 16, pic(in, tr.items[j].pic), tr.items[j].have, tr.items[j].label, !g_noLetters); haveItems += tr.items[j].have; }
    y += (int)(tr.items.size() + per - 1) / per * 16 + 1;
    if (!tr.big.empty()) {
        int nb = (int)tr.big.size(), step = std::min(16, rowW / nb);
        for (int k = 0; k < nb; k++) Icon(ix + k * step, y, pic(in, tr.big[k].pic), tr.big[k].have);
        y += 17;
    }
    // stats: the name at the left, the number at the right
    if (tr.onlyStats) {
        for (auto &q : tr.stats) { if (y + 9 > HH) break; std::string a = upper(q.label), b = upper(q.value); if (ZW(a.c_str()) + ZW(b.c_str()) + 10 > w) { ZText(x0 + 4, y, a.c_str(), kMute); y += 10; if (y + 9 > HH) break; ZText(xr - ZW(b.c_str()), y, b.c_str(), kText); } else { ZText(x0 + 4, y, a.c_str(), kMute); ZText(xr - ZW(b.c_str()), y, b.c_str(), kText); } y += 11; }
        if (!tr.barsTitle.empty() && y + 24 < HH) {   // who is on the screen and how much life they have left
            Rect(x0 + 2, y, w - 4, 1, kLine); y += 4; std::string b = tr.barsSum; ZText(x0 + 4, y, upper(tr.barsTitle).c_str(), kGold); ZText(xr - ZW(b.c_str()), y, b.c_str(), kGold); y += 12;
            for (auto &q : tr.bars) { if (y + 17 > HH) break; std::string v = std::to_string(q.value), nm = upper(q.label); Icon(x0 + 3, y, pic(in, q.pic), true); while (nm.size() > 1 && 24 + ZW(nm.c_str()) + 6 + ZW(v.c_str()) > w - 4) nm.pop_back();
                ZText(x0 + 22, y, nm.c_str(), kText); ZText(xr - ZW(v.c_str()), y, v.c_str(), kText);
                int bw = xr - x0 - 22, fw = q.max > 0 ? std::max(q.value > 0 ? 1 : 0, std::min(bw - 2, (bw - 2) * q.value / q.max)) : 0; Rect(x0 + 22, y + 10, bw, 5, kLine); Rect(x0 + 23, y + 11, fw, 3, q.value * 4 <= q.max ? kBad : q.value * 2 <= q.max ? kGold : kGood); y += 19; }
        }
        if (R && R->cfg.on && !race && in.part != 1 && R->state == 0 && y + 9 <= HH) ZText(x0 + 4, HH - 11, "TIMER READY", kMute);
        return;
    }
    // a few stats while there is room
    std::vector<std::string> st;
    if (!tr.onlyStats) {
        snprintf(t, sizeof t, "ITEMS %d/%d", haveItems, (int)tr.items.size()); st.push_back(t);
        if (tr.heartsMax) { snprintf(t, sizeof t, "HEARTS %d", tr.heartsMax / 2); st.push_back(t); }
    }
    for (auto &s : tr.stats) {
        std::string l = upper(s.label);
        st.push_back(l + " " + upper(s.value));
    }
    int n = (int)st.size();
    for (int i = 0; i < n && y + 8 <= HH; i += 2) {   // two a line, or one when they would touch
        if (ZW(st[i].c_str()) > w - 8 && st[i].rfind(' ') != std::string::npos) {   // too long for the strip: the value goes
            size_t sp = st[i].rfind(' ');                                          // under its name, at the right, not cut off
            std::string a = st[i].substr(0, sp), b = st[i].substr(sp + 1);
            ZText(x0 + 4, y, a.c_str(), kText); y += 10; if (y + 8 > HH) break;
            ZText(xr - ZW(b.c_str()), y, b.c_str(), kText); y += 10; i--; continue;   // the next one starts a new line
        }
        ZText(x0 + 4, y, st[i].c_str(), kText);
        if (i + 1 < n) {
            if (ZW(st[i].c_str()) + ZW(st[i + 1].c_str()) + 8 > w - 8) { y += 10; if (y + 8 > HH) break; ZText(x0 + 4, y, st[i + 1].c_str(), kText); }
            else ZText(xr - ZW(st[i + 1].c_str()), y, st[i + 1].c_str(), kText);
        }
        y += 10;
    }
    if (R && R->cfg.on && R->cfg.ghost && y + 8 <= HH) Text(x0 + 4, HH - 10, R->ghostOk ? "GHOST ON" : "GHOST: NONE YET", R->ghostOk ? kGhost : kMute);
}

// the race clock in the game (no side panels): top right, in the game's own digits, as ALttP PC draws it in its HUD row;
// the split's name on the row above it for a moment after each split
static void GameClock(const LayoutIn &in, int gx, int gw) {
    Race *R = in.race; if (!R || !R->cfg.on) return;
    int64_t ms = R->state ? R->mainMs() : 0, sec = ms / 1000; char t[24];   // h:mm:ss always, as ALttP PC's HUD clock (0:00:31)
    sprintf(t, "%d:%02d:%02d", (int)(sec / 3600), (int)(sec / 60 % 60), (int)(sec % 60));
    int x = gx + gw - 8 - ZW(t), y = 4;
    Rect(x - 2, y - 2, ZW(t) + 4, 11, 0x000000);
    ZText(x, y, t, R->state == 2 ? kGold : 0xffffff);
}
static void SplitBanner(const LayoutIn &in, int gx, int gw) {
    Race *R = in.race; if (!R || !R->cfg.on || R->popupFrames <= 0) return;
    std::string nm = upper(R->popup); char t[24] = "";
    if (R->state && nm != "GO!") { Clock(t, R->state == 2 ? R->mainT().back() : (R->cur > 0 ? R->mainT()[R->cur - 1] : 0)); }
    if (R->popupDelta) { char d[16]; Delta(d, R->popupDelta); strcat(t, " "); strcat(t, d); }
    int w1 = ZW(nm.c_str()), w2 = t[0] ? ZW(t) : 0, bw = std::max(w1, w2) + 8, bx = gx + gw - 4 - bw, by = 2;
    Rect(bx, by, bw, t[0] ? 21 : 11, 0x000000);
    ZText(bx + bw - 4 - w1, by + 2, nm.c_str(), R->popupKind == 3 ? kGold : 0xffffff);
    if (t[0]) ZText(bx + bw - 4 - w2, by + 12, t, R->popupKind == 1 ? kGood : R->popupKind == 2 ? kBad : R->popupKind == 3 ? kGold : kText);
}
}   // namespace z3

void drawLayout(Canvas &cv, const LayoutIn &in) {
    using namespace z3;
    int gx, gw, S0 = in.scale, W = layoutWidth(in.layout, in.srcH, S0, &gx, &gw, in.srcW), H = in.srcH * S0, k = in.k;
    cv.size(W, H);
    bool panels = in.layout != "0";
    // with side panels only the game's own 256 columns; "slim" stretches them to a TV's 4:3 shape
    int x0 = panels ? (in.srcW - 256) / 2 : 0, cols = panels ? 256 : in.srcW;
    static std::vector<int> col; col.resize(gw); for (int i = 0; i < gw; i++) col[i] = x0 * k + (int)((int64_t)i * cols * k / gw);
    for (int j = 0; j < H; j++) { const uint32_t *src = in.game + (size_t)(j * k / S0) * in.srcW * k; uint32_t *d = &cv.px[(size_t)j * W + gx];
        for (int i = 0; i < gw; i++) d[i] = src[col[i]] | 0xFF000000u; }
    C = &cv; S = S0; HH = in.srcH; frameCounter++;
    if (in.g && !g_dig_ok) grabFont(in.g);
    int ggx = gx / S, ggw = gw / S, wpx = W / S;
    if (panels) {
        int side = sideOf(in.srcH);
        if (ggx > 0) Rect(0, 0, ggx, HH, kBg);
        if (ggx + ggw < wpx) Rect(ggx + ggw, 0, wpx - ggx - ggw, HH, kBg);
        if (ggx > 0) Rect(ggx - 1, 0, 1, HH, kLine);
        if (ggx + ggw < wpx) Rect(ggx + ggw, 0, 1, HH, kLine);
        if (in.g && in.g->inGame()) {
            if (in.layout == "1") { LeftPanel(in, 0, side - 1); RightPanel(in, side + 256 + 1, side - 1); GameClock(in, ggx, ggw); }
            else if (in.layout == "slim") WidePanel(in, ggx + ggw + 1, wpx - ggx - ggw - 1);
            else if (in.layout == "tracker") WidePanel(in, 256 + 1, side * 2 - 1);
            else WidePanel(in, 0, side * 2 - 1);
        }
    } else if (in.g) GameClock(in, ggx, ggw);
    if (in.g) SplitBanner(in, ggx, ggw);
    if (!in.msg.empty()) {   // the layout's name and other notes: over the bottom of the game, as ALttP PC shows its layout name
        std::string m = upper(in.msg); int lw = TextW(m.c_str()) + 12, lx = ggx + (ggw - lw) / 2;
        Rect(lx, HH - 18, lw, 13, 0x2a3a4a);
        Text(lx + 6, HH - 15, m.c_str(), kGold);
    }
}

// ---------------------------------------------------------------- the strip beside the game, and the clock over it
void drawPanel(Canvas &cv, const LayoutIn &in, int w, int hh, bool left) {
    using namespace z3; cv.size(w * in.scale, hh * in.scale); C = &cv; S = in.scale; HH = hh; frameCounter++; if (in.g && !g_dig_ok) grabFont(in.g);
    Rect(0, 0, w, hh, kBg); Rect(left ? w - 1 : 0, 0, 1, hh, kLine); if (in.g) WidePanel(in, left ? 0 : 1, w - 1);
}
// the clock (no strip) and, for a moment, the name of a split: a picture as small as it can be. False = nothing to show
bool drawBadge(Canvas &cv, const LayoutIn &in, bool panel) {
    using namespace z3; Race *R = in.race; if (!R || !R->cfg.on || !in.g || (panel && R->popupFrames <= 0)) return false; S = in.scale; HH = 24; C = &cv; if (!g_dig_ok) grabFont(in.g);
    char t[24]; int64_t s = R->state ? R->mainMs() / 1000 : 0; sprintf(t, "%d:%02d:%02d", (int)(s / 3600), (int)(s / 60 % 60), (int)(s % 60)); int w = ZW(t) + 16, h = 15;
    if (R->popupFrames > 0) { w = std::max(w, std::max(ZW(upper(R->popup).c_str()), 80) + 20); h = 25; }
    if (cv.w != w * S || cv.h != h * S) cv.size(w * S, h * S); std::fill(cv.px.begin(), cv.px.end(), 0xFF000000u); if (R->popupFrames > 0) SplitBanner(in, 0, w); else GameClock(in, 0, w); return true;
}
