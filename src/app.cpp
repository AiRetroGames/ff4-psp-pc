// Final Fantasy IV Complete Collection PC: the program, from Shadowrun PC's app.cpp (itself from Tecmo Super Bowl PC). A window with a menu bar, the game, and the pages where you set it up.
// This file is the machine room (window, sound, pads, drawing). What is on the menus and pages, and everything that changes the
// game, is JavaScript: app/logic (from FF4 Complete Collection Creator) and app/*.js, run by QuickJS and drawn with Dear ImGui.
// The PSP is the PPSSPP core (psp.cpp). The player's disc file is only ever read (disc.cpp).
// Files live next to the program (or, if it can't write there, in the user's own folder): ff-*.json options, changes and
// presets, *-psp folders the game's own saves, *.st spots.
// Tests: FF_TEST=<file.js> is run after the pages load, and its global testFrame(n) is called every frame.
#include <algorithm>
#include <filesystem>
#include <fstream>
#include <iterator>
#include <SDL.h>
#include <atomic>
#include <cmath>
#include <map>
#include <mutex>
#include <string>
#include <thread>
#include <vector>
#include "imgui.h"
#include "imgui_internal.h"
#include "imgui_impl_sdl2.h"
#include "imgui_impl_opengl3.h"
#include <SDL_opengl.h>
extern "C" {
#include "quickjs.h"
#include "miniz.h"
}
#include "stb_image.h"
#include "imstb_truetype.h"
#include "psp.h"
#include "look.h"
#include "race.h"
#include "disc.h"
#include "fast.h"
#include "host.h"
#include "assets.h"   // made by tools/assets.py: the pages' JavaScript and the font

#define TITLE "Final Fantasy IV Complete Collection"
static SDL_Window *g_win; static SDL_GLContext g_gl, g_coreGl;   // two pens for one window: the pages' and the PSP's. They share their pictures
 static std::string g_dir;
static float g_ui = 1;               // size of the menus and pages (1 = 96 dots an inch)
static ImFont *g_font, *g_bold;
static JSRuntime *g_rt; static JSContext *g_js; static bool g_quit; static long g_tick;
static bool g_test; static void errorBox(const char *title, const char *text, SDL_Window *w) { if (os_test()) os_blocked(std::string("message box: ") + text); else SDL_ShowSimpleMessageBox(SDL_MESSAGEBOX_ERROR, title, text, w); }
static std::string at(const std::string &name) { return g_dir + name; }

// ---------- little helpers for calls from JavaScript
#define FN(name) static JSValue name(JSContext *c, JSValueConst self, int n, JSValueConst *a)
static std::string S(JSContext *c, JSValueConst v) { size_t n; const char *s = JS_ToCStringLen(c, &n, v); std::string r = s ? std::string(s, n) : ""; JS_FreeCString(c, s); return r; }
static double D(JSContext *c, JSValueConst v, double d = 0) { double r; return JS_IsUndefined(v) || JS_ToFloat64(c, &r, v) || std::isnan(r) ? d : r; }
#define STR(i) (n > (i) ? S(c, a[i]) : std::string())
#define NUM(i, d) (n > (i) ? D(c, a[i], d) : (double)(d))
#define YES(i) (n > (i) && JS_ToBool(c, a[i]) > 0)
static JSValue jstr(JSContext *c, const std::string &s) { return JS_NewStringLen(c, s.data(), s.size()); }
static uint8_t *bytesOf(JSContext *c, JSValueConst v, size_t *len) {
  size_t off = 0, l = 0, b = 0, sz = 0; JSValue ab = JS_GetTypedArrayBuffer(c, v, &off, &l, &b); *len = 0;
  if (JS_IsException(ab)) { JS_FreeValue(c, JS_GetException(c)); return NULL; }
  uint8_t *p = JS_GetArrayBuffer(c, &sz, ab); JS_FreeValue(c, ab); if (!p) return NULL; *len = l; return p + off;
}
static JSValue newBytes(JSContext *c, const uint8_t *d, size_t n) {
  JSValue ab = JS_NewArrayBufferCopy(c, d, n), g = JS_GetGlobalObject(c), k = JS_GetPropertyStr(c, g, "Uint8Array"), r = JS_CallConstructor(c, k, 1, &ab);
  JS_FreeValue(c, ab); JS_FreeValue(c, g); JS_FreeValue(c, k); return r;
}
static JSValue numArr(JSContext *c, std::initializer_list<double> L) { JSValue r = JS_NewArray(c); uint32_t i = 0; for (double v : L) JS_SetPropertyUint32(c, r, i++, JS_NewFloat64(c, v)); return r; }
static int lenOf(JSContext *c, JSValueConst v) { JSValue l = JS_GetPropertyStr(c, v, "length"); int r = (int)D(c, l); JS_FreeValue(c, l); return r; }
static std::string itemStr(JSContext *c, JSValueConst v, int i) { JSValue x = JS_GetPropertyUint32(c, v, i); std::string r = S(c, x); JS_FreeValue(c, x); return r; }
static double itemNum(JSContext *c, JSValueConst v, int i) { JSValue x = JS_GetPropertyUint32(c, v, i); double r = D(c, x); JS_FreeValue(c, x); return r; }
static void logErr(JSContext *c) {
  JSValue e = JS_GetException(c); std::string s = S(c, e); JSValue st = JS_GetPropertyStr(c, e, "stack"); if (!JS_IsUndefined(st)) s += "\n" + S(c, st);
  JS_FreeValue(c, st); JS_FreeValue(c, e); fprintf(stderr, "script error: %s\n", s.c_str());
  static int count; if (count++ < 20) { SDL_RWops *f = SDL_RWFromFile(at("ff-log.txt").c_str(), "a"); if (f) { s += "\n"; SDL_RWwrite(f, s.data(), 1, s.size()); SDL_RWclose(f); } }
  if (g_test) exit(3);
}
static JSValue call(const char *name, int n, JSValue *a) {   // takes the arguments
  JSValue g = JS_GetGlobalObject(g_js), f = JS_GetPropertyStr(g_js, g, name), r = JS_UNDEFINED;
  if (JS_IsFunction(g_js, f)) { r = JS_Call(g_js, f, g, n, a); if (JS_IsException(r)) { logErr(g_js); r = JS_UNDEFINED; } }
  for (int i = 0; i < n; i++) JS_FreeValue(g_js, a[i]);
  JS_FreeValue(g_js, f); JS_FreeValue(g_js, g); return r;
}
static void tell(const char *name, std::vector<JSValue> a = {}) { JS_FreeValue(g_js, call(name, (int)a.size(), a.data())); }

// ---------- pictures
struct Pic { GLuint t; int w, h; long used; };
static std::map<std::string, Pic> g_pics;
FN(h_tex) {   // tex(key, w, h, rgba, soft, [x, y, w, h] = only this part changed)
  std::string k = STR(0); int w = (int)NUM(1, 0), h = (int)NUM(2, 0); size_t len; uint8_t *p = n > 3 ? bytesOf(c, a[3], &len) : NULL; if (!p || w < 1 || h < 1 || w > 16384 || h > 16384 || len < (size_t)w * h * 4) return JS_FALSE;
  Pic &q = g_pics[k]; bool fresh = !q.t || q.w != w || q.h != h; if (!q.t) glGenTextures(1, &q.t); glBindTexture(GL_TEXTURE_2D, q.t); GLint f = YES(4) ? GL_LINEAR : GL_NEAREST;
  glTexParameteri(GL_TEXTURE_2D, GL_TEXTURE_MIN_FILTER, GL_LINEAR); glTexParameteri(GL_TEXTURE_2D, GL_TEXTURE_MAG_FILTER, f); glTexParameteri(GL_TEXTURE_2D, GL_TEXTURE_WRAP_S, GL_CLAMP_TO_EDGE); glTexParameteri(GL_TEXTURE_2D, GL_TEXTURE_WRAP_T, GL_CLAMP_TO_EDGE);
  if (fresh) glTexImage2D(GL_TEXTURE_2D, 0, GL_RGBA8, w, h, 0, GL_RGBA, GL_UNSIGNED_BYTE, p); else if (n > 5 && JS_IsObject(a[5])) { int x = ImClamp((int)itemNum(c, a[5], 0), 0, w), y = ImClamp((int)itemNum(c, a[5], 1), 0, h), pw = ImClamp((int)itemNum(c, a[5], 2), 0, w - x), ph = ImClamp((int)itemNum(c, a[5], 3), 0, h - y); if (pw && ph) { glPixelStorei(GL_UNPACK_ROW_LENGTH, w); glTexSubImage2D(GL_TEXTURE_2D, 0, x, y, pw, ph, GL_RGBA, GL_UNSIGNED_BYTE, p + ((size_t)y * w + x) * 4); glPixelStorei(GL_UNPACK_ROW_LENGTH, 0); } } else glTexSubImage2D(GL_TEXTURE_2D, 0, 0, 0, w, h, GL_RGBA, GL_UNSIGNED_BYTE, p); q.w = w; q.h = h; q.used = g_tick; return JS_TRUE;
}
FN(h_hasTex) { return JS_NewBool(c, g_pics.count(STR(0)) > 0); }
FN(h_dropTex) { std::string p = STR(0); for (auto i = g_pics.begin(); i != g_pics.end();) if (!i->first.compare(0, p.size(), p)) { glDeleteTextures(1, &i->second.t); i = g_pics.erase(i); } else ++i; return JS_UNDEFINED; }
static ImTextureID texId(GLuint t) { return (ImTextureID)t; }

// ---------- the pages' drawing calls. Sizes are in points; they grow with the size of the menus
static ImU32 hexCol(const std::string &s, float al = 1) { unsigned v = 0xffffff; if (s.size() > 1) v = (unsigned)strtoul(s.c_str() + 1, NULL, 16); return IM_COL32(v >> 16 & 255, v >> 8 & 255, v & 255, (int)(al * 255)); }
static ImVec4 rgb(unsigned v, float al = 1) { return ImVec4((v >> 16 & 255) / 255.f, (v >> 8 & 255) / 255.f, (v & 255) / 255.f, al); }
static const unsigned kBg = 0x15171c, kSide = 0x101216, kCard = 0x1d2027, kLine = 0x2c313b, kCtl = 0x2a2f3a, kCtlHi = 0x353c4a, kInk = 0xe8eaf0, kDim = 0xb3bac8, kAcc = 0x3d7eff, kAccHi = 0x5b93ff, kRed = 0xd8505a;
FN(u_text) { std::string s = STR(0); int size = (int)NUM(1, 0); bool wrap = n < 4 || YES(3);   // text(s, size 0 body 1 small 2 heading 3 title, color, wrap)
  static const float k[8] = { 15, 14, 17, 24, 36, 17, 21, 35 }; ImGui::PushFont(size > 1 && size != 5 ? g_bold : g_font, k[size & 7]); if (n > 2 && !JS_IsUndefined(a[2]) && !JS_IsNull(a[2])) ImGui::PushStyleColor(ImGuiCol_Text, hexCol(S(c, a[2]))); else ImGui::PushStyleColor(ImGuiCol_Text, rgb(size == 1 ? kDim : kInk));
  if (wrap) ImGui::PushTextWrapPos(0); ImGui::TextUnformatted(s.data(), s.data() + s.size()); if (wrap) ImGui::PopTextWrapPos(); ImGui::PopStyleColor(); ImGui::PopFont(); return JS_UNDEFINED; }
FN(u_big) { ImGui::PushFont(g_bold, (float)NUM(1, 40)); ImGui::PushStyleColor(ImGuiCol_Text, n > 2 ? hexCol(STR(2)) : IM_COL32(255, 255, 255, 255)); ImGui::PushTextWrapPos(0); ImGui::TextUnformatted(STR(0).c_str()); ImGui::PopTextWrapPos(); ImGui::PopStyleColor(); ImGui::PopFont(); return JS_UNDEFINED; }   // big(text, size, color)
FN(u_button) {   // button(label, kind 0 plain 1 main 2 quiet 3 danger, width, on)
  std::string s = STR(0); int kind = (int)NUM(1, 0); float w = (float)NUM(2, 0) * g_ui; bool on = n < 4 || YES(3);
  unsigned b = kind == 1 ? kAcc : kind == 3 ? 0x3a2329 : kCtl, h = kind == 1 ? kAccHi : kind == 3 ? 0x57303a : kCtlHi;
  ImGui::PushStyleColor(ImGuiCol_Button, rgb(b, kind == 2 ? 0 : 1)); ImGui::PushStyleColor(ImGuiCol_ButtonHovered, rgb(h)); ImGui::PushStyleColor(ImGuiCol_ButtonActive, rgb(b)); ImGui::PushStyleColor(ImGuiCol_Text, rgb(kind == 1 ? 0xffffff : kind == 3 ? 0xff9ba4 : kInk)); ImGui::PushStyleColor(ImGuiCol_Border, rgb(kLine, kind == 2 ? 1 : 0));
  if (!on) ImGui::BeginDisabled(); if (kind == 1) ImGui::PushFont(g_bold, 15); bool r = ImGui::Button(s.c_str(), ImVec2(w, 0)); if (kind == 1) ImGui::PopFont(); if (!on) ImGui::EndDisabled(); ImGui::PopStyleColor(5); return JS_NewBool(c, r); }
FN(u_check) {   // a switch: check(label, on) -> on
  std::string s = STR(0); bool v = YES(1); ImGuiWindow *w = ImGui::GetCurrentWindow(); float h = ImGui::GetFrameHeight(), th = 20 * g_ui, tw = 36 * g_ui; const char *e = ImGui::FindRenderedTextEnd(s.c_str());
  ImVec2 p = w->DC.CursorPos, ts = ImGui::CalcTextSize(s.c_str(), e); float gap = e > s.c_str() ? 10 * g_ui : 0; bool hit = ImGui::InvisibleButton(s.c_str(), ImVec2(tw + gap + ts.x, h), ImGuiButtonFlags_EnableNav); if (hit) v = !v;
  float t = v ? 1.f : 0.f; ImGuiStorage *st = ImGui::GetStateStorage(); float *an = st->GetFloatRef(ImGui::GetItemID(), t); *an += (t - *an) * ImMin(1.f, ImGui::GetIO().DeltaTime * 16); if (g_test) *an = t;
  ImVec4 off = rgb(ImGui::IsItemHovered() ? 0x4a5263 : 0x3a4150), on = rgb(ImGui::IsItemHovered() ? kAccHi : kAcc); ImVec4 col(off.x + (on.x - off.x) * *an, off.y + (on.y - off.y) * *an, off.z + (on.z - off.z) * *an, ImGui::GetStyle().Alpha);
  float y = p.y + (h - th) / 2; w->DrawList->AddRectFilled(ImVec2(p.x, y), ImVec2(p.x + tw, y + th), ImGui::GetColorU32(col), th / 2); w->DrawList->AddCircleFilled(ImVec2(p.x + th / 2 + (tw - th) * *an, y + th / 2), th / 2 - 3 * g_ui, IM_COL32_WHITE, 24);
  if (gap) w->DrawList->AddText(ImVec2(p.x + tw + gap, p.y + (h - ts.y) / 2), ImGui::GetColorU32(ImGuiCol_Text), s.c_str(), e); if (ImGui::IsItemHovered()) ImGui::SetMouseCursor(ImGuiMouseCursor_Hand); return JS_NewBool(c, v); }
FN(u_combo) {   // combo(id, items, index, width) -> index
  std::string id = "##" + STR(0); int i = (int)NUM(2, 0), r = i; float w = (float)NUM(3, 200); ImGui::SetNextItemWidth(w > 0 ? w * g_ui : -1); std::string cur = i >= 0 ? itemStr(c, a[1], i) : "";
  if (ImGui::BeginCombo(id.c_str(), cur.c_str(), ImGuiComboFlags_HeightLarge | (w > 0 ? 0 : ImGuiComboFlags_NoArrowButton))) { int m = lenOf(c, a[1]); ImGuiListClipper cl; cl.Begin(m); if (i >= 0) cl.IncludeItemByIndex(i); while (cl.Step()) for (int k = cl.DisplayStart; k < cl.DisplayEnd; k++) { ImGui::PushID(k); if (ImGui::Selectable(itemStr(c, a[1], k).c_str(), k == i)) r = k; if (k == i && ImGui::IsWindowAppearing()) ImGui::SetScrollHereY(); ImGui::PopID(); } ImGui::EndCombo(); }
  return JS_NewInt32(c, r); }
FN(u_input) {   // input(id, value, max letters, width, hint) -> the new text when you leave the box or press Enter, else null
  static std::map<ImGuiID, std::string> edits; std::string id = "##" + STR(0), v = STR(1); int max = (int)NUM(2, 64); float w = (float)NUM(3, 200); std::string hint = STR(4);
  ImGuiID k = ImGui::GetID(id.c_str()); auto f = edits.find(k); std::vector<char> b((size_t)max + 1 > v.size() + 1 ? max + 1 : v.size() + 1, 0); std::string &src = f != edits.end() ? f->second : v; memcpy(b.data(), src.data(), ImMin(src.size(), b.size() - 1));
  ImGui::SetNextItemWidth(w > 0 ? w * g_ui : -1); ImGui::InputTextWithHint(id.c_str(), hint.c_str(), b.data(), b.size(), ImGuiInputTextFlags_AutoSelectAll);
  if (ImGui::IsItemActive()) edits[k] = b.data(); JSValue r = JS_NULL;
  if (ImGui::IsItemDeactivated()) { std::string now = b.data(); edits.erase(k); if (now != v) r = jstr(c, now); }
  return r; }
FN(u_area) {   // area(id, value, rows, width) -> [text, state]: 0 as it was, 1 the text changed just now, 2 the box was left with new words
  static ImGuiID who; static std::string ed; std::string id = "##" + STR(0), v = STR(1); float w = (float)NUM(3, 0); ImGuiID k = ImGui::GetID(id.c_str()); std::string &src = who == k ? ed : v; std::vector<char> b(src.size() + 4096, 0); memcpy(b.data(), src.data(), src.size()); int st = 0;
  bool ch = ImGui::InputTextMultiline(id.c_str(), b.data(), b.size(), ImVec2(w > 0 ? w * g_ui : -1, ((float)NUM(2, 3) * 18 + 16) * g_ui), ImGuiInputTextFlags_WordWrap); std::string now = b.data();
  if (ImGui::IsItemActive()) { who = k; if (ch) st = 1; ed = now; } if (ImGui::IsItemDeactivated()) { if (who == k) now = ed; who = 0; st = now != STR(1) ? 2 : 0; }
  JSValue r = JS_NewArray(c); JS_SetPropertyUint32(c, r, 0, jstr(c, now)); JS_SetPropertyUint32(c, r, 1, JS_NewInt32(c, st)); return r; }
FN(u_released) { return JS_NewBool(c, ImGui::IsItemDeactivatedAfterEdit()); }
FN(u_itemSize) { ImVec2 v = ImGui::GetItemRectSize(); return numArr(c, { v.x / g_ui, v.y / g_ui }); }
FN(u_textSize) { static const float k[4] = { 15, 14, 17, 24 }; int z = (int)NUM(1, 0) & 3; ImGui::PushFont(z > 1 ? g_bold : g_font, k[z]); ImVec2 v = ImGui::CalcTextSize(STR(0).c_str(), NULL, true); ImGui::PopFont(); return JS_NewFloat64(c, v.x / g_ui); }
FN(u_back) { ImVec2 q = ImGui::GetCursorScreenPos(); ImGui::GetWindowDrawList()->AddRectFilled(q, ImVec2(q.x + (float)NUM(0, 0) * g_ui, q.y + (float)NUM(1, 0) * g_ui), hexCol(STR(2)), 6 * g_ui); return JS_UNDEFINED; }   // back(w, h, color): a colored box behind the next thing
FN(u_over) {   // over(text, x, y, color): small bold words on top of the last thing
  ImVec2 q = ImGui::GetItemRectMin(); q.x += (float)NUM(1, 0) * g_ui; q.y += (float)NUM(2, 0) * g_ui; std::string s = STR(0); ImGui::PushFont(g_bold, 13.5f); ImDrawList *d = ImGui::GetWindowDrawList(); d->AddText(ImVec2(q.x + 1, q.y + 1), IM_COL32(0, 0, 0, 220), s.c_str()); d->AddText(q, hexCol(STR(3)), s.c_str()); ImGui::PopFont(); return JS_UNDEFINED; }
FN(u_scrollBox) {   // scrollBox(id, w, h, [x, y] to go there): moves both ways
  ImGui::PushStyleColor(ImGuiCol_ChildBg, rgb(0x0b0c0f)); if (n > 3 && JS_IsArray(a[3])) ImGui::SetNextWindowScroll(ImVec2((float)itemNum(c, a[3], 0) * g_ui, (float)itemNum(c, a[3], 1) * g_ui)); ImGui::BeginChild(STR(0).c_str(), ImVec2((float)NUM(1, 0) * g_ui, (float)NUM(2, 0) * g_ui), 0, ImGuiWindowFlags_HorizontalScrollbar); ImGui::PopStyleColor(); return numArr(c, { ImGui::GetScrollX() / g_ui, ImGui::GetScrollY() / g_ui }); }
FN(u_slider) {   // slider(id, value, low, high, width, format) -> value
  std::string id = "##" + STR(0), fm = n > 5 ? STR(5) : "%d"; int v = (int)NUM(1, 0); float w = (float)NUM(4, 200); ImGui::SetNextItemWidth(w > 0 ? w * g_ui : -1); ImGui::SliderInt(id.c_str(), &v, (int)NUM(2, 0), (int)NUM(3, 100), fm.c_str(), ImGuiSliderFlags_AlwaysClamp); return JS_NewInt32(c, v); }
FN(u_color) {   // color(id, "#rrggbb", width) -> the new color when you let go, else null
  static float ed[3]; static ImGuiID who; static bool dirty; std::string id = STR(0), v = STR(1); float w = (float)NUM(2, 44) * g_ui; ImGui::PushID(id.c_str()); ImGuiID k = ImGui::GetID("pick"); JSValue r = JS_NULL;
  ImVec4 col = ImGui::ColorConvertU32ToFloat4(hexCol(v)); if (who == k && dirty) col = ImVec4(ed[0], ed[1], ed[2], 1);
  if (ImGui::ColorButton("##b", col, ImGuiColorEditFlags_NoTooltip | ImGuiColorEditFlags_NoDragDrop, ImVec2(w, 0))) { who = k; dirty = false; ed[0] = col.x; ed[1] = col.y; ed[2] = col.z; ImGui::OpenPopup("pick"); }
  if (ImGui::IsItemHovered()) ImGui::SetMouseCursor(ImGuiMouseCursor_Hand);
  bool open = ImGui::BeginPopup("pick"); if (open) { ImGui::SetNextItemWidth(220 * g_ui); if (ImGui::ColorPicker3("##p", ed, ImGuiColorEditFlags_NoSidePreview | ImGuiColorEditFlags_NoSmallPreview | ImGuiColorEditFlags_DisplayRGB | ImGuiColorEditFlags_DisplayHex)) dirty = true; ImGui::EndPopup(); }
  if (who == k && dirty && !ImGui::IsMouseDown(0) && !ImGui::GetIO().WantTextInput) { dirty = false; char b[8]; snprintf(b, sizeof b, "#%02x%02x%02x", (int)(ed[0] * 255 + .5f), (int)(ed[1] * 255 + .5f), (int)(ed[2] * 255 + .5f)); if (v != b) r = JS_NewString(c, b); }
  ImGui::PopID(); return r; }
FN(u_seg) {   // seg(id, labels, index) -> index: buttons side by side, one of them on
  std::string id = STR(0); int m = lenOf(c, a[1]), i = (int)NUM(2, 0); ImGui::PushID(id.c_str()); ImGui::PushStyleVar(ImGuiStyleVar_ItemSpacing, ImVec2(2 * g_ui, 4 * g_ui));
  for (int k = 0; k < m; k++) { if (k) ImGui::SameLine(); bool on = k == i; ImGui::PushStyleColor(ImGuiCol_Button, rgb(on ? kAcc : kCtl)); ImGui::PushStyleColor(ImGuiCol_ButtonHovered, rgb(on ? kAcc : kCtlHi)); ImGui::PushStyleColor(ImGuiCol_Text, rgb(on ? 0xffffff : 0xc8cdd8)); std::string s = itemStr(c, a[1], k); if (ImGui::Button(s.c_str())) i = k; ImGui::PopStyleColor(3); }
  ImGui::PopStyleVar(); ImGui::PopID(); return JS_NewInt32(c, i); }
FN(u_same) { ImGui::SameLine(0, n > 0 ? (float)NUM(0, 8) * g_ui : -1); return JS_UNDEFINED; }
FN(u_right) { float w = (float)NUM(0, 0) * g_ui; ImGui::SameLine(); ImGui::SetCursorPosX(ImMax(ImGui::GetCursorPosX(), ImGui::GetCursorPosX() + ImGui::GetContentRegionAvail().x - w)); return JS_UNDEFINED; }
FN(u_tight) { if (YES(0)) ImGui::PushStyleVar(ImGuiStyleVar_ItemSpacing, ImVec2(8 * g_ui, 2 * g_ui)); else ImGui::PopStyleVar(); return JS_UNDEFINED; }
FN(u_space) { ImGui::Dummy(ImVec2(0, (float)NUM(0, 8) * g_ui)); return JS_UNDEFINED; }
FN(u_sep) { ImGui::Separator(); return JS_UNDEFINED; }
FN(u_frameText) { ImGui::AlignTextToFramePadding(); return JS_UNDEFINED; }
static std::vector<bool> g_bars;   // a side bar itself never gets the cursor, only the lines in it
FN(u_child) {   // child(id, w, h, kind 0 plain 1 card 2 side bar 3 dark 4, 5 bare 6 scoreboard) h 0 = as tall as what is in it, w 0 = all that is left
  std::string id = STR(0); float w = (float)NUM(1, 0) * g_ui, h = (float)NUM(2, 0) * g_ui; int k = (int)NUM(3, 0); ImGui::PushStyleColor(ImGuiCol_ChildBg, k == 1 ? rgb(kCard) : k == 2 ? rgb(kSide) : k == 3 || k == 6 ? rgb(0x0b0c0f) : ImVec4(0, 0, 0, 0));
  ImGui::PushStyleVar(ImGuiStyleVar_WindowPadding, k == 1 ? ImVec2(18 * g_ui, 16 * g_ui) : k == 2 || k == 6 ? ImVec2(10 * g_ui, 12 * g_ui) : ImVec2(24 * g_ui, 20 * g_ui)); ImGui::PushStyleVar(ImGuiStyleVar_ChildRounding, k == 1 || k == 3 || k == 6 ? 10 * g_ui : 0);
  g_bars.push_back(k == 2); if (k == 2) ImGui::PushItemFlag(ImGuiItemFlags_NoNav, true); ImGui::BeginChild(id.c_str(), ImVec2(w, h), ((k == 0 && YES(4)) || k == 4 || k == 5 ? 0 : ImGuiChildFlags_AlwaysUseWindowPadding) | (h == 0 ? ImGuiChildFlags_AutoResizeY : 0) | (k == 2 ? 0 : ImGuiChildFlags_NavFlattened), k == 4 || k == 5 ? ImGuiWindowFlags_NoScrollbar | (k > 2 ? ImGuiWindowFlags_NoScrollWithMouse : 0) : 0); if (k == 2) ImGui::PushItemFlag(ImGuiItemFlags_NoNav, false); ImGui::PopStyleVar(2); ImGui::PopStyleColor(); return JS_UNDEFINED; }
FN(u_endChild) { bool bar = !g_bars.empty() && g_bars.back(); if (!g_bars.empty()) g_bars.pop_back(); if (bar) ImGui::PopItemFlag(); ImGui::EndChild(); if (bar) ImGui::PopItemFlag(); return JS_UNDEFINED; }
FN(u_group) { ImGui::BeginGroup(); ImGui::GetCurrentWindow()->DC.CurrLineTextBaseOffset = 0; return JS_UNDEFINED; }
FN(u_endGroup) { ImGui::EndGroup(); return JS_UNDEFINED; }
FN(u_image) { Pic *p = g_pics.count(STR(0)) ? &g_pics[STR(0)] : NULL; float w = (float)NUM(1, 0) * g_ui, h = (float)NUM(2, 0) * g_ui; if (p) ImGui::Image(ImTextureRef(texId(p->t)), ImVec2(w, h)); else ImGui::Dummy(ImVec2(w, h)); return JS_UNDEFINED; }
FN(u_tile) {   // tile(id, picture, picture w, h, label, on, changed, box w, box h) -> pressed: a picture button with its name under it
  std::string id = STR(0), lab = STR(4); Pic *p = g_pics.count(STR(1)) ? &g_pics[STR(1)] : NULL; float pw = (float)NUM(2, 0) * g_ui, ph = (float)NUM(3, 0) * g_ui, w = (float)NUM(7, 80) * g_ui, h = (float)NUM(8, 80) * g_ui; bool on = YES(5), chg = YES(6);
  size_t nl = lab.find('\n'); std::string more; ImVec2 mz(0, 0); if (nl != std::string::npos && !p) { more = lab.substr(nl + 1); lab.resize(nl); ImGui::PushFont(g_font, 13.5f); mz = ImGui::CalcTextSize(more.c_str(), NULL, false, w - 24 * g_ui); ImGui::PopFont(); h = mz.y + ImGui::GetFontSize() + 21 * g_ui; }   // a title with a few words under it
  ImVec2 q = ImGui::GetCursorScreenPos(); bool r = ImGui::InvisibleButton(id.c_str(), ImVec2(w, h), ImGuiButtonFlags_EnableNav), hov = ImGui::IsItemHovered(); ImDrawList *d = ImGui::GetWindowDrawList(); float rd = 8 * g_ui;
  if (!more.empty()) { d->AddRectFilled(q, ImVec2(q.x + w, q.y + h), ImGui::GetColorU32(rgb(on ? 0x22345c : hov ? 0x2c323e : 0x232730)), rd); if (on) d->AddRect(q, ImVec2(q.x + w, q.y + h), ImGui::GetColorU32(rgb(kAccHi)), rd, 0, 2 * g_ui);
    d->AddText(ImVec2(q.x + 12 * g_ui, q.y + 8 * g_ui), ImGui::GetColorU32(rgb(0xffffff)), lab.c_str()); float y = q.y + 12 * g_ui + ImGui::GetFontSize(); ImGui::PushFont(g_font, 13.5f); d->AddText(ImGui::GetFont(), ImGui::GetFontSize(), ImVec2(q.x + 12 * g_ui, y), ImGui::GetColorU32(rgb(0xa9b0be)), more.c_str(), NULL, w - 24 * g_ui); ImGui::PopFont(); if (hov) ImGui::SetMouseCursor(ImGuiMouseCursor_Hand); return JS_NewBool(c, r); }
  d->AddRectFilled(q, ImVec2(q.x + w, q.y + h), ImGui::GetColorU32(rgb(on ? 0x22345c : hov ? 0x2c323e : 0x232730)), rd); if (on) d->AddRect(q, ImVec2(q.x + w, q.y + h), ImGui::GetColorU32(rgb(kAccHi)), rd, 0, 2 * g_ui);
  ImGui::PushFont(g_font, 13.5f); float wrapW = w - 8 * g_ui; ImVec2 ts = lab.empty() ? ImVec2(0, 0) : ImGui::CalcTextSize(lab.c_str(), NULL, false, wrapW); float top = q.y + ImMax(4 * g_ui, (h - ph - ts.y - (lab.empty() ? 0 : 5 * g_ui)) / 2);
  if (p) d->AddImage(ImTextureRef(texId(p->t)), ImVec2(q.x + (w - pw) / 2, top), ImVec2(q.x + (w + pw) / 2, top + ph));
  for (size_t at = 0, e; !lab.empty() && at <= lab.size(); at = e + 1) { e = lab.find('\n', at); if (e == std::string::npos) e = lab.size(); const char *b = lab.c_str() + at, *z = lab.c_str() + e; ImVec2 one = ImGui::CalcTextSize(b, z, false, wrapW); d->AddText(ImGui::GetFont(), ImGui::GetFontSize(), ImVec2(q.x + (w - one.x) / 2, top + ph + 5 * g_ui), ImGui::GetColorU32(rgb(on || hov ? kInk : 0xc0c6d2)), b, z, wrapW); top += one.y; } ImGui::PopFont();
  if (chg) d->AddCircleFilled(ImVec2(q.x + w - 8 * g_ui, q.y + 8 * g_ui), 3.5f * g_ui, ImGui::GetColorU32(rgb(0xffb340))); if (hov) ImGui::SetMouseCursor(ImGuiMouseCursor_Hand); return JS_NewBool(c, r); }
FN(u_swatch) {   // swatch(id, "#color" or "", on, size)
  std::string id = STR(0), v = STR(1); float s = (float)NUM(3, 26) * g_ui; bool on = YES(2); ImVec2 q = ImGui::GetCursorScreenPos(), e(q.x + s, q.y + s); bool r = ImGui::InvisibleButton(id.c_str(), ImVec2(s, s), ImGuiButtonFlags_EnableNav); ImDrawList *d = ImGui::GetWindowDrawList();
  if (v.empty()) { d->AddRectFilled(q, e, ImGui::GetColorU32(rgb(0x3a3f4a)), 5 * g_ui); d->AddLine(ImVec2(q.x + 5 * g_ui, e.y - 5 * g_ui), ImVec2(e.x - 5 * g_ui, q.y + 5 * g_ui), IM_COL32(255, 120, 120, 255), 2 * g_ui); } else d->AddRectFilled(q, e, hexCol(v), 5 * g_ui);
  d->AddRect(q, e, ImGui::GetColorU32(rgb(on ? 0xffffff : 0x4a5060)), 5 * g_ui, 0, (on ? 2.5f : 1) * g_ui); if (ImGui::IsItemHovered()) ImGui::SetMouseCursor(ImGuiMouseCursor_Hand); return JS_NewBool(c, r); }
FN(u_nav) {   // nav(label, on, count) -> pressed: a line in the side bar
  std::string s = STR(0), num = STR(2); bool on = YES(1); ImVec2 q = ImGui::GetCursorScreenPos(); float w = ImGui::GetContentRegionAvail().x, h = 27 * g_ui; bool r = ImGui::InvisibleButton(s.c_str(), ImVec2(w, h), ImGuiButtonFlags_EnableNav), hov = ImGui::IsItemHovered(); ImDrawList *d = ImGui::GetWindowDrawList();
  if (on || hov) d->AddRectFilled(q, ImVec2(q.x + w, q.y + h), ImGui::GetColorU32(rgb(on ? 0x263043 : 0x1c2029)), 7 * g_ui); if (on) d->AddRectFilled(ImVec2(q.x, q.y + 6 * g_ui), ImVec2(q.x + 3 * g_ui, q.y + h - 6 * g_ui), ImGui::GetColorU32(rgb(kAccHi)), 2 * g_ui);
  float ty = q.y + (h - ImGui::GetFontSize()) / 2; d->AddText(ImVec2(q.x + 12 * g_ui, ty), ImGui::GetColorU32(rgb(on ? 0xffffff : 0xbcc3d0)), s.c_str()); if (!num.empty()) { ImVec2 t = ImGui::CalcTextSize(num.c_str()); d->AddText(ImVec2(q.x + w - t.x - 10 * g_ui, ty), ImGui::GetColorU32(rgb(0xffb340)), num.c_str()); }
  if (hov) ImGui::SetMouseCursor(ImGuiMouseCursor_Hand); return JS_NewBool(c, r); }
// ---------- the home screen (app/home.js)
FN(u_press) {   // press(id, title, line under it, kind 0 plain 1 main 2 a choice 3 the choice that is on, w, h) -> pressed
  std::string id = "##" + STR(0), t = STR(1), u = STR(2); int k = (int)NUM(3, 0); float w = (float)NUM(4, 200) * g_ui, h = (float)NUM(5, 44) * g_ui; ImVec2 q = ImGui::GetCursorScreenPos(), e(q.x + w, q.y + h); bool r = ImGui::InvisibleButton(id.c_str(), ImVec2(w, h), ImGuiButtonFlags_EnableNav), hov = ImGui::IsItemHovered(), pic = k > 1; ImDrawList *d = ImGui::GetWindowDrawList(); float rd = 9 * g_ui, in = 14 * g_ui;
  d->AddRectFilled(q, e, ImGui::GetColorU32(rgb(k == 1 ? hov ? kAccHi : kAcc : k == 3 ? 0x1d2840 : pic ? hov ? 0x262b35 : kCard : hov ? kCtlHi : kCtl)), rd); if (k == 3) d->AddRect(q, e, ImGui::GetColorU32(rgb(kAcc)), rd, 0, 2 * g_ui);
  d->PushClipRect(ImVec2(q.x + 6 * g_ui, q.y), ImVec2(e.x - 6 * g_ui, e.y), true); ImGui::PushFont(g_bold, k == 1 && !u.empty() ? 24.f : 19.f); ImVec2 tz = ImGui::CalcTextSize(t.c_str()); float bh = 0; if (!u.empty()) bh = 19 * g_ui; float y = q.y + (h - tz.y - bh) / 2; d->AddText(ImVec2(pic ? q.x + in : q.x + (w - tz.x) / 2, y), ImGui::GetColorU32(rgb(k == 1 ? 0xffffff : kInk)), t.c_str()); ImGui::PopFont();
  if (!u.empty()) { float fs = 15.5f; ImGui::PushFont(g_font, fs); ImVec2 uz = ImGui::CalcTextSize(u.c_str()); if (uz.x > w - 16 * g_ui) { fs *= (w - 16 * g_ui) / uz.x; ImGui::PopFont(); ImGui::PushFont(g_font, fs); uz = ImGui::CalcTextSize(u.c_str()); } d->AddText(ImVec2(pic ? q.x + in : q.x + (w - uz.x) / 2, y + tz.y + 1 * g_ui), ImGui::GetColorU32(rgb(k == 1 ? 0xeaf1ff : kDim)), u.c_str()); ImGui::PopFont(); }
  d->PopClipRect(); if (hov) ImGui::SetMouseCursor(ImGuiMouseCursor_Hand); return JS_NewBool(c, r); }
static void lineText(ImVec2 q, float w, float h, const std::string &s, const std::string &why) {
  ImDrawList *d = ImGui::GetWindowDrawList(); ImGui::PushFont(g_font, 17.5f); ImVec2 t = ImGui::CalcTextSize(s.c_str()); d->AddText(ImVec2(q.x, q.y + (h - t.y) / 2), ImGui::GetColorU32(rgb(why.empty() ? kInk : 0x8c94a5)), s.c_str()); ImGui::PopFont(); if (why.empty()) return;
  float room = w - t.x - 8 * g_ui, fs = 15; ImGui::PushFont(g_font, fs); t = ImGui::CalcTextSize(why.c_str()); if (t.x > room) { ImGui::PopFont(); ImGui::PushFont(g_font, fs * room / t.x); t = ImGui::CalcTextSize(why.c_str()); } d->AddText(ImVec2(q.x + w - t.x, q.y + (h - t.y) / 2), ImGui::GetColorU32(rgb(0xd9b25c)), why.c_str()); ImGui::PopFont(); }
FN(u_line) {   // line(name, on, why not or "") -> on: a name at the left and its switch at the right
  std::string s = STR(0), why = n > 2 ? STR(2) : ""; bool v = YES(1), off = !why.empty(); ImVec2 q = ImGui::GetCursorScreenPos(); float w = ImGui::GetContentRegionAvail().x, h = 31 * g_ui, tw = 36 * g_ui, th = 20 * g_ui; if (off) ImGui::BeginDisabled(); bool r = ImGui::InvisibleButton(s.c_str(), ImVec2(w, h), ImGuiButtonFlags_EnableNav); if (off) ImGui::EndDisabled(); bool hov = !off && ImGui::IsItemHovered(); if (r && !off) v = !v; lineText(q, w, h, s, why); if (off) return JS_NewBool(c, v);
  ImDrawList *d = ImGui::GetWindowDrawList(); float x = q.x + w - tw, y = q.y + (h - th) / 2; d->AddRectFilled(ImVec2(x, y), ImVec2(x + tw, y + th), ImGui::GetColorU32(rgb(v ? hov ? kAccHi : kAcc : hov ? 0x4a5263 : 0x3a4150)), th / 2); d->AddCircleFilled(ImVec2(v ? x + tw - th / 2 : x + th / 2, y + th / 2), th / 2 - 3 * g_ui, IM_COL32_WHITE, 24); if (hov) ImGui::SetMouseCursor(ImGuiMouseCursor_Hand); return JS_NewBool(c, v); }
FN(u_drop) {   // drop(name, items, index, why not or "") -> index: a name at the left and its list at the right
  std::string s = STR(0), why = n > 3 ? STR(3) : ""; int i = (int)NUM(2, 0), r = i; ImVec2 q = ImGui::GetCursorScreenPos(); float w = ImGui::GetContentRegionAvail().x, h = 31 * g_ui; lineText(q, w, h, s, why); if (!why.empty()) { ImGui::BeginDisabled(); ImGui::InvisibleButton(s.c_str(), ImVec2(w, h)); ImGui::EndDisabled(); return JS_NewInt32(c, i); }
  ImGui::PushFont(g_font, 17.5f); std::string cur = i >= 0 ? itemStr(c, a[1], i) : ""; ImGui::PushStyleVar(ImGuiStyleVar_FramePadding, ImVec2(9 * g_ui, 3.5f * g_ui)); float bh = ImGui::GetFrameHeight(), room = w - ImGui::CalcTextSize(s.c_str()).x - 10 * g_ui, bw = ImMin(room, ImGui::CalcTextSize(cur.c_str()).x + 18 * g_ui + bh); ImGui::SetCursorScreenPos(ImVec2(q.x + w - bw, q.y + (h - bh) / 2)); ImGui::SetNextItemWidth(bw); std::string id = "##" + s;
  bool open = ImGui::BeginCombo(id.c_str(), cur.c_str(), ImGuiComboFlags_HeightLarge | ImGuiComboFlags_PopupAlignLeft); ImGui::PopStyleVar(); if (open) { int m = lenOf(c, a[1]); for (int k = 0; k < m; k++) { ImGui::PushID(k); if (ImGui::Selectable(itemStr(c, a[1], k).c_str(), k == i)) r = k; if (k == i && ImGui::IsWindowAppearing()) { ImGui::SetScrollHereY(); ImGui::SetItemDefaultFocus(); } ImGui::PopID(); } ImGui::EndCombo(); } ImGui::PopFont(); return JS_NewInt32(c, r); }
FN(u_sideways) {   // sideways() -> [-1 left or 1 right was just pressed (arrow keys, controller), else 0; where the cursor is now, from the left]
  ImGuiContext &g = *ImGui::GetCurrentContext(); ImGuiWindow *w = g.NavWindow; double d = 0, x = 0; if (w && w->RootWindow && !strcmp(w->RootWindow->Name, "##page") && !g.ActiveId && g.NavId) { x = (ImGui::WindowRectRelToAbs(w, w->NavRectRel[0]).Min.x) / g_ui; if (ImGui::IsKeyPressed(ImGuiKey_LeftArrow) || ImGui::IsKeyPressed(ImGuiKey_GamepadDpadLeft) || ImGui::IsKeyPressed(ImGuiKey_GamepadLStickLeft)) d = -1; else if (ImGui::IsKeyPressed(ImGuiKey_RightArrow) || ImGui::IsKeyPressed(ImGuiKey_GamepadDpadRight) || ImGui::IsKeyPressed(ImGuiKey_GamepadLStickRight)) d = 1; }
  return numArr(c, { d, x }); }
FN(u_more) {   // more(text) -> pressed: a link to another page of this program
  std::string s = STR(0); ImGui::PushFont(g_font, 16); ImVec2 q = ImGui::GetCursorScreenPos(), t = ImGui::CalcTextSize(s.c_str()); bool r = ImGui::InvisibleButton(s.c_str(), ImVec2(t.x, t.y + 4 * g_ui), ImGuiButtonFlags_EnableNav), hov = ImGui::IsItemHovered(); ImGui::GetWindowDrawList()->AddText(ImVec2(q.x, q.y + 2 * g_ui), ImGui::GetColorU32(rgb(hov ? 0xb4ccff : 0x7ba6ff)), s.c_str()); if (hov) ImGui::SetMouseCursor(ImGuiMouseCursor_Hand); ImGui::PopFont(); return JS_NewBool(c, r); }
FN(u_icon) {   // icon(name): our own line drawings, 20 points wide, on a grid of 24
  std::string s = STR(0); ImVec2 q = ImGui::GetCursorScreenPos(); float k = 20 * g_ui / 24, t = 2 * k; ImDrawList *d = ImGui::GetWindowDrawList(); ImU32 col = ImGui::GetColorU32(rgb(0xe5b045)); auto P = [&](float x, float y) { return ImVec2(q.x + x * k, q.y + y * k); };
  auto L = [&](std::vector<ImVec2> v, bool shut) { for (auto &p : v) p = P(p.x, p.y); d->AddPolyline(v.data(), (int)v.size(), col, shut ? ImDrawFlags_Closed : 0, t); }; auto B = [&](float x, float y, float w, float h) { d->AddRect(P(x, y), P(x + w, y + h), col, 2 * k, 0, t); };
  if (s == "pic") { B(3, 4, 18, 13); L({ { 8, 21 }, { 16, 21 } }, false); } else if (s == "snd") { L({ { 4, 9 }, { 4, 15 }, { 8, 15 }, { 13, 19 }, { 13, 5 }, { 8, 9 } }, true); d->PathArcTo(P(15.5f, 12), 4.5f * k, -.95f, .95f, 12); d->PathStroke(col, 0, t); } else if (s == "hero") { L({ { 14, 4 }, { 20, 3 }, { 19, 9 }, { 10, 18 }, { 5, 13 } }, true); L({ { 4, 20 }, { 8, 16 } }, false); }
  else if (s == "foe") { d->AddCircle(P(12, 10), 7 * k, col, 32, t); d->AddCircleFilled(P(9.3f, 10), 1.4f * k, col); d->AddCircleFilled(P(14.7f, 10), 1.4f * k, col); L({ { 9, 17 }, { 9, 21 } }, false); L({ { 15, 17 }, { 15, 21 } }, false); } else if (s == "map") { L({ { 3, 6 }, { 9, 4 }, { 15, 6 }, { 21, 4 }, { 21, 18 }, { 15, 20 }, { 9, 18 }, { 3, 20 } }, true); L({ { 9, 4 }, { 9, 18 } }, false); L({ { 15, 6 }, { 15, 20 } }, false); } else if (s == "rnd") { B(4, 4, 16, 16); for (float v : { 8.5f, 12.f, 15.5f }) d->AddCircleFilled(P(v, v), 1.5f * k, col); } else { B(3, 4, 18, 16); L({ { 15, 4 }, { 15, 20 } }, false); }
  ImGui::Dummy(ImVec2(20 * g_ui, 20 * g_ui)); return JS_UNDEFINED; }
FN(u_table) {   // table(id, [[title, width, tip], ...]) width 0 = a share of what is left
  std::string id = STR(0); int m = lenOf(c, a[1]); ImGui::PushStyleVar(ImGuiStyleVar_CellPadding, ImVec2(5 * g_ui, 4 * g_ui)); bool ok = ImGui::BeginTable(id.c_str(), m, ImGuiTableFlags_RowBg | ImGuiTableFlags_BordersInnerH | ImGuiTableFlags_SizingFixedFit); ImGui::PopStyleVar(); if (!ok) return JS_FALSE;
  std::vector<std::string> tips; for (int i = 0; i < m; i++) { JSValue x = JS_GetPropertyUint32(c, a[1], i); float w = (float)itemNum(c, x, 1); ImGui::TableSetupColumn(itemStr(c, x, 0).c_str(), w > 0 ? ImGuiTableColumnFlags_WidthFixed : ImGuiTableColumnFlags_WidthStretch, w * g_ui); JSValue t = JS_GetPropertyUint32(c, x, 2); tips.push_back(JS_IsUndefined(t) ? "" : S(c, t)); JS_FreeValue(c, t); JS_FreeValue(c, x); }
  bool titled = false; for (int i = 0; i < m; i++) { const char *nm = ImGui::TableGetColumnName(i); titled |= ImGui::FindRenderedTextEnd(nm) > nm; } if (!titled) return JS_TRUE;
  ImGui::TableNextRow(); ImGui::PushFont(g_font, 13.5f); ImGui::PushStyleColor(ImGuiCol_Text, rgb(kDim)); for (int i = 0; i < m; i++) { ImGui::TableSetColumnIndex(i); ImGui::PushTextWrapPos(0); const char *nm = ImGui::TableGetColumnName(i); ImGui::TextUnformatted(nm, ImGui::FindRenderedTextEnd(nm)); ImGui::PopTextWrapPos(); if (!tips[i].empty() && ImGui::IsItemHovered()) { ImGui::PushStyleColor(ImGuiCol_Text, rgb(kInk)); ImGui::SetTooltip("%s", tips[i].c_str()); ImGui::PopStyleColor(); } } ImGui::PopStyleColor(); ImGui::PopFont();
  return JS_TRUE; }
FN(u_row) { ImGui::TableNextRow(); return JS_UNDEFINED; }
FN(u_col) { ImGui::TableNextColumn(); return JS_UNDEFINED; }
FN(u_endTable) { ImGui::EndTable(); return JS_UNDEFINED; }
FN(u_tip) { if (ImGui::IsItemHovered(ImGuiHoveredFlags_AllowWhenDisabled | ImGuiHoveredFlags_DelayShort)) { ImGui::PushStyleVar(ImGuiStyleVar_WindowPadding, ImVec2(10 * g_ui, 8 * g_ui)); ImGui::BeginTooltip(); ImGui::PushTextWrapPos(320 * g_ui); ImGui::TextUnformatted(STR(0).c_str()); ImGui::PopTextWrapPos(); ImGui::EndTooltip(); ImGui::PopStyleVar(); } return JS_UNDEFINED; }
FN(u_link) { std::string s = STR(0), u = STR(1); ImGui::PushStyleColor(ImGuiCol_TextLink, rgb(0x7fabff)); if (ImGui::TextLink(s.c_str())) os_url(u); if (ImGui::IsItemHovered()) ImGui::SetTooltip("%s", u.c_str()); ImGui::PopStyleColor(); return JS_UNDEFINED; }
FN(u_avail) { ImVec2 v = ImGui::GetContentRegionAvail(); return numArr(c, { v.x / g_ui, v.y / g_ui }); }
FN(u_cursor) { ImVec2 v = ImGui::GetCursorPos(); if (n > 1) ImGui::SetCursorPos(ImVec2((float)NUM(0, 0) * g_ui, (float)NUM(1, 0) * g_ui)); return numArr(c, { v.x / g_ui, v.y / g_ui }); }
FN(u_push) { ImGui::PushID(STR(0).c_str()); return JS_UNDEFINED; }
FN(u_pop) { ImGui::PopID(); return JS_UNDEFINED; }
FN(u_fold) { return JS_NewBool(c, ImGui::CollapsingHeader(STR(0).c_str(), YES(1) ? ImGuiTreeNodeFlags_DefaultOpen : 0)); }
FN(u_dim) { ImGui::BeginDisabled(YES(0)); return JS_UNDEFINED; }
FN(u_endDim) { ImGui::EndDisabled(); return JS_UNDEFINED; }
FN(u_progress) { ImGui::PushStyleColor(ImGuiCol_PlotHistogram, rgb(kAcc)); ImGui::ProgressBar((float)NUM(0, 0), ImVec2(-1, 0), STR(1).c_str()); ImGui::PopStyleColor(); return JS_UNDEFINED; }
FN(u_focus) { if (n > 0) { ImGuiContext &g = *ImGui::GetCurrentContext(); ImGui::SetFocusID(g.LastItemData.ID, g.CurrentWindow); } else ImGui::FocusItem(); ImGui::SetNavCursorVisible(n < 1 || YES(0)); return JS_UNDEFINED; }   // the last thing gets the controller's cursor
FN(u_focusNext) { ImGui::SetKeyboardFocusHere(); return JS_UNDEFINED; }   // the first thing after this gets it
static int g_drawAll;
#ifdef IMGUI_ENABLE_TEST_ENGINE   // (tests, a build of its own) every place on the screen that can be clicked
struct Place { ImRect r; int flags, frame; std::string win, label; }; static std::map<ImGuiID, Place> g_places;
void ImGuiTestEngineHook_ItemAdd(ImGuiContext *g, ImGuiID id, const ImRect &bb, const ImGuiLastItemData *d) { ImGuiWindow *w = g->CurrentWindow; if (!d || !w || !w->RootWindow || strcmp(w->RootWindow->Name, "##page")) return; Place &p = g_places[id]; p.r = bb; p.flags = d->ItemFlags; p.frame = g->FrameCount; p.win = w->Name; }
void ImGuiTestEngineHook_ItemInfo(ImGuiContext *g, ImGuiID id, const char *label, ImGuiItemStatusFlags) { auto p = g_places.find(id); if (p != g_places.end()) p->second.label = label ? label : ""; }
void ImGuiTestEngineHook_Log(ImGuiContext *, const char *, ...) {} const char *ImGuiTestEngine_FindItemDebugLabel(ImGuiContext *, ImGuiID) { return NULL; }
FN(h_places) { ImGuiContext &g = *ImGui::GetCurrentContext(); g.TestEngineHookItems = true; JSValue r = JS_NewArray(c); int i = 0; for (auto &q : g_places) { Place &p = q.second; if (p.frame < g.FrameCount - 1) continue; JSValue o = numArr(c, { (double)q.first, p.r.Min.x / g_ui, p.r.Min.y / g_ui, p.r.GetWidth() / g_ui, p.r.GetHeight() / g_ui, (double)((p.flags & ImGuiItemFlags_NoNav ? 1 : 0) | (p.flags & ImGuiItemFlags_Disabled ? 2 : 0)) }); JS_SetPropertyUint32(c, o, 6, JS_NewString(c, p.win.c_str())); JS_SetPropertyUint32(c, o, 7, JS_NewString(c, p.label.c_str())); JS_SetPropertyUint32(c, r, i++, o); } return r; }
#else
FN(h_places) { return JS_NewArray(c); }
#endif
FN(h_drawAll) { g_drawAll = g_test ? (int)NUM(0, 0) : 0; return JS_UNDEFINED; }   // (tests) 1 draws what is scrolled away too, 2 only what is on the screen
FN(u_visible) {   // would something this tall be on the screen here? While the keys or a controller move the cursor, a screen above and below counts too: they can only step to what is drawn
  ImVec2 q = ImGui::GetCursorScreenPos(); float m = ImGui::GetCurrentContext()->NavCursorVisible && g_drawAll != 2 ? ImGui::GetIO().DisplaySize.y : 0; return JS_NewBool(c, g_drawAll == 1 || ImGui::IsRectVisible(ImVec2(q.x, q.y - m), ImVec2(q.x + 20, q.y + (float)NUM(0, 0) * g_ui + m))); }
FN(h_navWin) { ImGuiContext &g = *ImGui::GetCurrentContext(); ImGuiWindow *w = g.NavWindow; if (!w) return JS_NewString(c, "none"); ImRect r = ImGui::WindowRectRelToAbs(w, w->NavRectRel[g.NavLayer]); char b[400]; snprintf(b, sizeof b, "%s | id %08x child %08x layer %d | %.0f,%.0f %.0fx%.0f | active %08x", w->Name, g.NavId, w->ChildId, (int)g.NavLayer, r.Min.x, r.Min.y, r.GetWidth(), r.GetHeight(), g.ActiveId); return JS_NewString(c, b); }   // (tests)
FN(h_navAt) {   // where the controller's cursor is: [id, 1 in the side bar 2 on the page 3 inside a picture that moves (the map) 0 in a list or box, 1 when it is shown]
  ImGuiContext &g = *ImGui::GetCurrentContext(); ImGuiWindow *w = g.NavWindow; int at = 0;
  if (w && !g.ActiveId && w->RootWindow && !strcmp(w->RootWindow->Name, "##page")) at = strstr(w->Name, "/side_") ? 1 : w != w->RootWindow && !(w->ChildFlags & ImGuiChildFlags_NavFlattened) ? 3 : 2; return numArr(c, { (double)g.NavId, (double)at, g.NavCursorVisible ? 1. : 0. }); }
FN(u_scrollTop) { ImGui::SetScrollY(n > 0 ? (float)NUM(0, 0) * g_ui : 0); return JS_UNDEFINED; }
FN(u_menuBar) { return JS_NewBool(c, ImGui::BeginMainMenuBar()); }
FN(u_endMenuBar) { ImGui::EndMainMenuBar(); return JS_UNDEFINED; }
FN(u_menu) { return JS_NewBool(c, ImGui::BeginMenu(STR(0).c_str(), n < 2 || YES(1))); }
FN(u_endMenu) { ImGui::EndMenu(); return JS_UNDEFINED; }
FN(u_item) { return JS_NewBool(c, ImGui::MenuItem(STR(0).c_str(), n > 1 && JS_IsString(a[1]) ? STR(1).c_str() : NULL, YES(2), n < 4 || YES(3))); }
FN(u_menuOpen) { return JS_NewBool(c, ImGui::IsPopupOpen("", ImGuiPopupFlags_AnyPopup)); }
FN(u_canvas) {   // canvas(id, picture, w, h, cell) -> [x, y, state] 0 away 1 over 2 pressed now 3 held 4 let go now (x, y in 0..1); cell = grid step in points
  std::string id = STR(0); Pic *p = g_pics.count(STR(1)) ? &g_pics[STR(1)] : NULL; float w = (float)NUM(2, 0) * g_ui, h = (float)NUM(3, 0) * g_ui, g = (float)NUM(4, 0) * g_ui; ImVec2 q = ImGui::GetCursorScreenPos(); ImGui::InvisibleButton(id.c_str(), ImVec2(w, h)); ImDrawList *d = ImGui::GetWindowDrawList();
  if (p) d->AddImage(ImTextureRef(texId(p->t)), q, ImVec2(q.x + w, q.y + h)); if (g >= 5 * g_ui) { for (float x = g; x < w - 1; x += g) d->AddLine(ImVec2(q.x + x, q.y), ImVec2(q.x + x, q.y + h), IM_COL32(0, 0, 0, 50)); for (float y = g; y < h - 1; y += g) d->AddLine(ImVec2(q.x, q.y + y), ImVec2(q.x + w, q.y + y), IM_COL32(0, 0, 0, 50)); }
  ImVec2 m = ImGui::GetIO().MousePos; int st = ImGui::IsItemActivated() ? 2 : ImGui::IsItemDeactivated() ? 4 : ImGui::IsItemActive() ? 3 : ImGui::IsItemHovered() ? 1 : 0; return numArr(c, { (m.x - q.x) / w, (m.y - q.y) / h, (double)st }); }
FN(u_layers) {   // layers(id, [pictures], [how strong], w, h) -> [x, y, state, button]: pictures on top of each other, as one. State as in canvas; button 0 left 1 middle 2 right
  std::string id = STR(0); float w = (float)NUM(3, 0) * g_ui, h = (float)NUM(4, 0) * g_ui; ImVec2 q = ImGui::GetCursorScreenPos(); ImGui::InvisibleButton(id.c_str(), ImVec2(w, h), ImGuiButtonFlags_MouseButtonLeft | ImGuiButtonFlags_MouseButtonRight | ImGuiButtonFlags_MouseButtonMiddle); ImDrawList *d = ImGui::GetWindowDrawList();
  int m = lenOf(c, a[1]); for (int i = 0; i < m; i++) { auto p = g_pics.find(itemStr(c, a[1], i)); if (p != g_pics.end()) d->AddImage(ImTextureRef(texId(p->second.t)), q, ImVec2(q.x + w, q.y + h), ImVec2(0, 0), ImVec2(1, 1), IM_COL32(255, 255, 255, (int)(ImClamp(itemNum(c, a[2], i), 0.0, 1.0) * 255))); }
  static int btn; if (ImGui::IsItemActivated()) btn = ImGui::IsMouseDown(1) ? 2 : ImGui::IsMouseDown(2) ? 1 : 0;
  ImVec2 v = ImGui::GetIO().MousePos; int st = ImGui::IsItemActivated() ? 2 : ImGui::IsItemDeactivated() ? 4 : ImGui::IsItemActive() ? 3 : ImGui::IsItemHovered() ? 1 : 0; return numArr(c, { (v.x - q.x) / w, (v.y - q.y) / h, (double)st, (double)btn }); }
FN(u_wheel) { return numArr(c, { (double)ImGui::GetIO().MouseWheel, ImGui::GetIO().KeyCtrl ? 1.0 : 0.0 }); }
FN(u_cur) { static const int k[] = { ImGuiMouseCursor_Arrow, ImGuiMouseCursor_Hand, ImGuiMouseCursor_ResizeAll }; ImGui::SetMouseCursor(k[ImClamp((int)NUM(0, 0), 0, 2)]); return JS_UNDEFINED; }
FN(u_shape) {   // shape("#color", [x, y, ...], scale, dx, dy): filled, from the place where the next thing goes
  int m = lenOf(c, a[1]) / 2; float k = (float)NUM(2, 1) * g_ui; ImVec2 q = ImGui::GetCursorScreenPos(); std::vector<ImVec2> v; for (int i = 0; i < m; i++) v.push_back(ImVec2(q.x + (float)NUM(3, 0) * g_ui + (float)itemNum(c, a[1], i * 2) * k, q.y + (float)NUM(4, 0) * g_ui + (float)itemNum(c, a[1], i * 2 + 1) * k)); ImGui::GetWindowDrawList()->AddConcavePolyFilled(v.data(), m, hexCol(STR(0))); return JS_UNDEFINED; }
FN(u_dummy) { ImGui::Dummy(ImVec2((float)NUM(0, 0) * g_ui, (float)NUM(1, 0) * g_ui)); return JS_UNDEFINED; }
FN(u_panel) {   // panel(width): a menu over the game, in the middle
  ImGuiViewport *v = ImGui::GetMainViewport(); float w = ImMin((float)NUM(0, 420) * g_ui, v->Size.x - 20 * g_ui); ImGui::GetBackgroundDrawList(); ImGui::SetNextWindowPos(ImVec2(v->Size.x / 2, v->Size.y / 2), 0, ImVec2(.5f, .5f)); ImGui::SetNextWindowSizeConstraints(ImVec2(w, 0), ImVec2(w, v->Size.y - 20 * g_ui)); ImGui::PushStyleVar(ImGuiStyleVar_WindowPadding, ImVec2(18 * g_ui, 16 * g_ui)); ImGui::PushStyleVar(ImGuiStyleVar_WindowRounding, 14 * g_ui); ImGui::PushStyleVar(ImGuiStyleVar_WindowBorderSize, 1); ImGui::PushStyleColor(ImGuiCol_WindowBg, rgb(kSide, .96f)); ImGui::PushStyleColor(ImGuiCol_Border, rgb(kAccHi, .5f));
  ImGui::Begin("##quick", NULL, ImGuiWindowFlags_NoDecoration | ImGuiWindowFlags_AlwaysAutoResize | ImGuiWindowFlags_NoFocusOnAppearing | ImGuiWindowFlags_NoNav); ImGui::PopStyleColor(2); ImGui::PopStyleVar(3); ImGui::BringWindowToDisplayFront(ImGui::GetCurrentWindow()); return JS_UNDEFINED; }
FN(u_toast) {   // toast(text, bad, alpha)
  std::string s = STR(0); bool bad = YES(1); ImGuiViewport *v = ImGui::GetMainViewport(); ImGui::SetNextWindowPos(ImVec2(v->Size.x / 2, v->Size.y - 28 * g_ui), 0, ImVec2(.5f, 1)); ImGui::SetNextWindowSizeConstraints(ImVec2(0, 0), ImVec2(ImMin(620 * g_ui, v->Size.x - 40 * g_ui), 1e6f));
  ImGui::PushStyleVar(ImGuiStyleVar_Alpha, (float)NUM(2, 1)); ImGui::PushStyleVar(ImGuiStyleVar_WindowPadding, ImVec2(18 * g_ui, 12 * g_ui)); ImGui::PushStyleVar(ImGuiStyleVar_WindowRounding, 10 * g_ui); ImGui::PushStyleColor(ImGuiCol_WindowBg, rgb(bad ? 0x5a2229 : 0x2b3444));
  ImGui::Begin("##toast", NULL, ImGuiWindowFlags_NoDecoration | ImGuiWindowFlags_AlwaysAutoResize | ImGuiWindowFlags_NoInputs | ImGuiWindowFlags_NoFocusOnAppearing | ImGuiWindowFlags_NoNav); ImGui::BringWindowToDisplayFront(ImGui::GetCurrentWindow());
  float w = ImGui::CalcTextSize(s.c_str()).x; if (w > 580 * g_ui) { ImGui::Dummy(ImVec2(580 * g_ui, 0)); ImGui::PushTextWrapPos(580 * g_ui); ImGui::TextUnformatted(s.c_str()); ImGui::PopTextWrapPos(); } else ImGui::TextUnformatted(s.c_str()); ImGui::End(); ImGui::PopStyleColor(); ImGui::PopStyleVar(3); return JS_UNDEFINED; }
static bool g_overGame;
FN(u_page) {   // page(top): a window over everything under the menu bar; false = the menu bar isn't there
  ImGuiViewport *v = ImGui::GetMainViewport(); bool game = YES(0); ImVec2 p = game ? v->Pos : v->WorkPos, s = game ? v->Size : v->WorkSize; if (game && YES(1)) { p = v->WorkPos; s = v->WorkSize; } ImGui::SetNextWindowPos(p); ImGui::SetNextWindowSize(s);
  ImGui::PushStyleVar(ImGuiStyleVar_WindowPadding, ImVec2(0, 0)); ImGui::PushStyleVar(ImGuiStyleVar_WindowBorderSize, 0); ImGui::PushStyleColor(ImGuiCol_WindowBg, rgb(game ? 0 : kBg)); ImGui::Begin(game ? "##game" : "##page", NULL, ImGuiWindowFlags_NoDecoration | ImGuiWindowFlags_NoMove | ImGuiWindowFlags_NoSavedSettings | ImGuiWindowFlags_NoBringToFrontOnFocus | ImGuiWindowFlags_NoScrollWithMouse); ImGui::PopStyleColor(); ImGui::PopStyleVar(2); return JS_UNDEFINED; }
FN(u_endPage) { ImGui::End(); return JS_UNDEFINED; }

// ---------- the picture of the game: the PSP's picture goes through a small program on the video card (the screen filter) into a picture as large as the window needs
enum { F_SHARP, F_SMOOTH, F_LINES, F_CRT, F_CABLE, F_MONO, F_COUNT };
#define GLF(X) X(PFNGLGENFRAMEBUFFERSPROC, GenFramebuffers) X(PFNGLBINDFRAMEBUFFERPROC, BindFramebuffer) X(PFNGLFRAMEBUFFERTEXTURE2DPROC, FramebufferTexture2D) X(PFNGLCREATESHADERPROC, CreateShader) X(PFNGLSHADERSOURCEPROC, ShaderSource) X(PFNGLCOMPILESHADERPROC, CompileShader) \
  X(PFNGLGETSHADERIVPROC, GetShaderiv) X(PFNGLGETSHADERINFOLOGPROC, GetShaderInfoLog) X(PFNGLCREATEPROGRAMPROC, CreateProgram) X(PFNGLATTACHSHADERPROC, AttachShader) X(PFNGLLINKPROGRAMPROC, LinkProgram) X(PFNGLGETPROGRAMIVPROC, GetProgramiv) X(PFNGLUSEPROGRAMPROC, UseProgram) \
  X(PFNGLGETUNIFORMLOCATIONPROC, GetUniformLocation) X(PFNGLUNIFORM1IPROC, Uniform1i) X(PFNGLUNIFORM2FPROC, Uniform2f) X(PFNGLGENVERTEXARRAYSPROC, GenVertexArrays) X(PFNGLBINDVERTEXARRAYPROC, BindVertexArray) X(PFNGLACTIVETEXTUREPROC, ActiveTexture) X(PFNGLBINDSAMPLERPROC, BindSampler)
#define X(T, N) static T g##N;
GLF(X)
#undef X
static const char kVert[] = "#version 330 core\nout vec2 uv; void main() { vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); uv = p; gl_Position = vec4(p * 2.0 - 1.0, 0, 1); }";
// One program for all filters. 'src' is the PSP's picture (480 x 272, or a whole number of times that)
static const char kFrag[] = R"(#version 330 core
in vec2 uv; out vec4 o; uniform sampler2D src; uniform int kind; uniform vec2 size, outs;   // size: the PSP's own dots, outs: the picture made
const float PI = 3.14159265;
vec3 soft(vec2 p) { return texture(src, p).rgb; }
vec3 sharp(vec2 p) { vec2 ts = vec2(textureSize(src, 0)), t = p * ts, k = max(floor(outs / ts), 1.0), f = fract(t), r = vec2(0.5) - 0.5 / k, d = f - 0.5; vec2 q = (d - clamp(d, -r, r)) * k + 0.5; return texture(src, (floor(t) + q) / ts).rgb; }
vec3 catmull(vec2 p) { vec2 ts = vec2(textureSize(src, 0)), s = p * ts, c = floor(s - 0.5) + 0.5, f = s - c, w0 = f * (-0.5 + f * (1.0 - 0.5 * f)), w1 = 1.0 + f * f * (-2.5 + 1.5 * f), w2 = f * (0.5 + f * (2.0 - 1.5 * f)), w3 = f * f * (-0.5 + 0.5 * f), w12 = w1 + w2, a = (c - 1.0) / ts, b = (c + w2 / w12) / ts, d = (c + 2.0) / ts;
  vec3 r = (texture(src, vec2(b.x, a.y)).rgb * w0.y + texture(src, vec2(b.x, d.y)).rgb * w3.y) * w12.x + (texture(src, vec2(a.x, b.y)).rgb * w0.x + texture(src, b).rgb * w12.x + texture(src, vec2(d.x, b.y)).rgb * w3.x) * w12.y; return clamp(r / ((w0.y + w3.y) * w12.x + (w0.x + w12.x + w3.x) * w12.y), 0.0, 1.0); }
vec3 tv(vec2 p) {   // a beam of light for every line of dots, seen through a mask of red, green and blue strips
  float y = p.y * size.y, l = floor(y), f = fract(y) - 0.5; vec2 q = vec2(p.x, (l + 0.5) / size.y); vec3 c = texture(src, q).rgb;
  if (kind == 4) { float d = 1.0 / size.x, Y = 0.0; vec3 s = vec3(0); float w = 0.0; for (int i = -4; i <= 4; i++) { float g = exp(-float(i * i) / 7.0); s += texture(src, q + vec2(float(i) * d * 0.9, 0)).rgb * g; w += g; } s /= w; const vec3 L = vec3(0.299, 0.587, 0.114); vec3 n = (texture(src, q - vec2(d * 0.6, 0)).rgb + c * 2.0 + texture(src, q + vec2(d * 0.6, 0)).rgb) / 4.0; c = s - dot(s, L) + dot(n, L); }
  if (kind == 5) c = vec3(dot(c, vec3(0.299, 0.587, 0.114))) * vec3(0.97, 1.0, 1.04);
  float per = outs.y / size.y, b = max(max(c.r, c.g), c.b), wide = mix(0.30, 0.46, b), beam = per < 2.0 ? 1.0 : mix(1.0, exp(-f * f / (wide * wide)), min(1.0, per - 1.6)); c = pow(c, vec3(1.1)) * beam * 1.22;
  if (kind != 5 && per >= 2.5) { float m = mod(gl_FragCoord.x, 3.0); c *= vec3(m < 1.0 ? 1.12 : 0.9, m >= 1.0 && m < 2.0 ? 1.12 : 0.9, m >= 2.0 ? 1.12 : 0.9); }
  return min(c, 1.0); }
void main() { vec2 p = vec2(uv.x, uv.y); vec3 c = kind == 0 ? sharp(p) : kind == 1 ? catmull(p) : kind == 2 ? sharp(p) : tv(p); if (kind == 2 && outs.y >= size.y * 1.9) { float f = fract(p.y * size.y); c *= f > 0.68 ? 0.62 : 1.0; } o = vec4(c, 1); }
)";
// The light of look.cpp on the finished picture. By the moon, what has no blue of its own gets some, and what is very bright gets less
static const char kLight[] = R"(#version 330 core
in vec2 uv; out vec4 o; uniform sampler2D src, light;
void main() {
  vec3 c = texture(src, uv).rgb; vec2 p = vec2(uv.x, 1.0 - uv.y) * vec2(480, 272), t = p - 0.5, f = fract(t); ivec2 i = ivec2(floor(t)); const ivec2 top = ivec2(479, 271);
  if (texelFetch(light, clamp(ivec2(p), ivec2(0), top), 0).a > 0.5) { o = vec4(c, 1); return; }   // windows and text: sharp edges, no light
  vec3 l = vec3(0); float w = 0.0; for (int k = 0; k < 4; k++) { ivec2 q = ivec2(k & 1, k >> 1); vec4 v = texelFetch(light, clamp(i + q, ivec2(0), top), 0); float g = (q.x == 1 ? f.x : 1.0 - f.x) * (q.y == 1 ? f.y : 1.0 - f.y) * (1.0 - v.a); l += v.rgb * g; w += g; }
  l = l / max(w, 0.0001) * (65535.0 / 32768.0); float m = max(l.b - l.r, 0.0); vec3 z = c * l; z.b += max(c.r + 2.0 * c.g - 3.0 * c.b, 0.0) * m * 0.25; z -= z * z * m * 0.5; o = vec4(z, 1); }
)";
static GLuint g_prog, g_litProg, g_vao, g_fbo, g_lightTex; struct Made { GLuint t; int w, h; }; static Made g_mk, g_lit; static bool g_lightNew, g_lightOn; static GLint g_uK, g_uS, g_uO;
static bool glStart() {
#define X(T, N) if (!(g##N = (T)SDL_GL_GetProcAddress("gl" #N))) return false;
  GLF(X)
#undef X
  auto program = [](const char *frag) -> GLuint { const char *src[2] = { kVert, frag }; GLuint p = gCreateProgram(); for (int i = 0; i < 2; i++) { GLuint s = gCreateShader(i ? GL_FRAGMENT_SHADER : GL_VERTEX_SHADER); gShaderSource(s, 1, &src[i], NULL); gCompileShader(s); GLint ok = 0; gGetShaderiv(s, GL_COMPILE_STATUS, &ok); if (!ok) { char b[2000]; gGetShaderInfoLog(s, sizeof b, NULL, b); fprintf(stderr, "filter: %s\n", b); return 0; } gAttachShader(p, s); }
    gLinkProgram(p); GLint ok = 0; gGetProgramiv(p, GL_LINK_STATUS, &ok); return ok ? p : 0; };
  g_prog = program(kFrag); g_litProg = program(kLight); if (!g_prog || !g_litProg) return false; g_uK = gGetUniformLocation(g_prog, "kind"); g_uS = gGetUniformLocation(g_prog, "size"); g_uO = gGetUniformLocation(g_prog, "outs"); gUseProgram(g_litProg); gUniform1i(gGetUniformLocation(g_litProg, "light"), 1); gUseProgram(0); gGenVertexArrays(1, &g_vao); gGenFramebuffers(1, &g_fbo); return true; }
static void into(Made &m, int w, int h) {   // the next drawing goes into this picture
  if (!m.t || m.w != w || m.h != h) { if (!m.t) glGenTextures(1, &m.t); glBindTexture(GL_TEXTURE_2D, m.t); glTexImage2D(GL_TEXTURE_2D, 0, GL_RGBA8, w, h, 0, GL_RGBA, GL_UNSIGNED_BYTE, NULL); for (GLenum p : { GL_TEXTURE_MIN_FILTER, GL_TEXTURE_MAG_FILTER }) glTexParameteri(GL_TEXTURE_2D, p, GL_LINEAR); for (GLenum p : { GL_TEXTURE_WRAP_S, GL_TEXTURE_WRAP_T }) glTexParameteri(GL_TEXTURE_2D, p, GL_CLAMP_TO_EDGE); m.w = w; m.h = h; }
  gFramebufferTexture2D(GL_FRAMEBUFFER, GL_COLOR_ATTACHMENT0, GL_TEXTURE_2D, m.t, 0); glViewport(0, 0, w, h); }
static bool lightMap() {   // the light for the frame that is shown now, as a small picture on the video card
  if (!look_lit()) { g_lightOn = false; return false; }
  if (g_lightNew) { g_lightNew = false; g_lightOn = look_make(); if (g_lightOn) { bool first = !g_lightTex; if (first) glGenTextures(1, &g_lightTex); glBindTexture(GL_TEXTURE_2D, g_lightTex); if (first) { glTexImage2D(GL_TEXTURE_2D, 0, GL_RGBA16, 480, 272, 0, GL_RGBA, GL_UNSIGNED_SHORT, NULL); for (GLenum p : { GL_TEXTURE_MIN_FILTER, GL_TEXTURE_MAG_FILTER }) glTexParameteri(GL_TEXTURE_2D, p, GL_NEAREST); } glTexSubImage2D(GL_TEXTURE_2D, 0, 0, 0, 480, 272, GL_RGBA, GL_UNSIGNED_SHORT, look_map()); } }
  return g_lightOn; }
static GLuint filtering(int kind, int w, int h);
static GLuint filtered(int kind, int w, int h) { if (!g_test) return filtering(kind, w, h); glFinish(); Uint64 t = SDL_GetPerformanceCounter(); GLuint r = filtering(kind, w, h); glFinish(); look_cost(2, (SDL_GetPerformanceCounter() - t) * 1000. / SDL_GetPerformanceFrequency()); return r; }
static GLuint filtering(int kind, int w, int h) {
  int tw, th; GLuint t = psp_texture(&tw, &th); bool lit = lightMap(); gBindFramebuffer(GL_FRAMEBUFFER, g_fbo); glDisable(GL_BLEND); glDisable(GL_SCISSOR_TEST); glDisable(GL_DEPTH_TEST); glDisable(GL_CULL_FACE); gActiveTexture(GL_TEXTURE0); gBindSampler(0, 0); gBindVertexArray(g_vao);
  into(g_mk, w, h); glBindTexture(GL_TEXTURE_2D, t); gUseProgram(g_prog); gUniform1i(g_uK, kind); gUniform2f(g_uS, 480, 272); gUniform2f(g_uO, (float)w, (float)h); glDrawArrays(GL_TRIANGLES, 0, 3); GLuint r = g_mk.t;
  if (lit) { into(g_lit, w, h); gUseProgram(g_litProg); gActiveTexture(GL_TEXTURE0 + 1); gBindSampler(1, 0); glBindTexture(GL_TEXTURE_2D, g_lightTex); gActiveTexture(GL_TEXTURE0); glBindTexture(GL_TEXTURE_2D, g_mk.t); glDrawArrays(GL_TRIANGLES, 0, 3); gActiveTexture(GL_TEXTURE0 + 1); glBindTexture(GL_TEXTURE_2D, 0); gActiveTexture(GL_TEXTURE0); r = g_lit.t; }
  gBindVertexArray(0); gUseProgram(0); gBindFramebuffer(GL_FRAMEBUFFER, 0); return r; }
// a picture tube: the glass bulges a little and the corners are darker
static void tube(ImTextureID t, ImVec2 p0, ImVec2 p1) {
  const int NX = 48, NY = 32; ImDrawList *dl = ImGui::GetWindowDrawList(); dl->PushTexture(ImTextureRef(t)); dl->PrimReserve(NX * NY * 6, (NX + 1) * (NY + 1)); unsigned i0 = dl->_VtxCurrentIdx;
  for (int y = 0; y < NY; y++) for (int x = 0; x < NX; x++) { unsigned i = i0 + y * (NX + 1) + x; dl->PrimWriteIdx((ImDrawIdx)i); dl->PrimWriteIdx((ImDrawIdx)(i + 1)); dl->PrimWriteIdx((ImDrawIdx)(i + NX + 2)); dl->PrimWriteIdx((ImDrawIdx)i); dl->PrimWriteIdx((ImDrawIdx)(i + NX + 2)); dl->PrimWriteIdx((ImDrawIdx)(i + NX + 1)); }
  for (int y = 0; y <= NY; y++) for (int x = 0; x <= NX; x++) {
    float u = 2.f * x / NX - 1, v = 2.f * y / NY - 1, k = 1 - .012f * v * v, l = 1 - .02f * u * u, r = (u * u + v * v) / 2; int c = (int)(255 * (1 - .38f * r * r * r));
    dl->PrimWriteVtx(ImVec2((p0.x + p1.x) / 2 + u * k * (p1.x - p0.x) / 2, (p0.y + p1.y) / 2 + v * l * (p1.y - p0.y) / 2), ImVec2((float)x / NX, 1 - (float)y / NY), IM_COL32(c, c, c, 255)); }
  dl->PopTexture(); }
static void stripTex(GLuint *t, int w, int h, const uint32_t *p) { bool fresh = !*t; if (fresh) glGenTextures(1, t); glBindTexture(GL_TEXTURE_2D, *t); if (fresh) { glTexParameteri(GL_TEXTURE_2D, GL_TEXTURE_MIN_FILTER, GL_NEAREST); glTexParameteri(GL_TEXTURE_2D, GL_TEXTURE_MAG_FILTER, GL_NEAREST); glTexParameteri(GL_TEXTURE_2D, GL_TEXTURE_WRAP_S, GL_CLAMP_TO_EDGE); glTexParameteri(GL_TEXTURE_2D, GL_TEXTURE_WRAP_T, GL_CLAMP_TO_EDGE); } glTexImage2D(GL_TEXTURE_2D, 0, GL_RGB8, w, h, 0, GL_BGRA, GL_UNSIGNED_BYTE, p); }
static bool g_shown;   // the PSP has drawn something since it was started
FN(u_game) {   // game(filter, shape 0 as on the PSP 1 fill the window 2 whole pixels only, 1 = with the clock 2 = the clock is in the strip): the game, as large as fits
  int f = ImClamp((int)NUM(0, 0), 0, F_COUNT - 1), shape = (int)NUM(1, 0); ImVec2 av = ImGui::GetContentRegionAvail(), q = ImGui::GetCursorScreenPos(); if (av.x < 8 || av.y < 8) return JS_UNDEFINED;
  float k = ImMin(av.x / 480, av.y / 272); if (shape == 2 && k > 1) k = floorf(k); float dw = shape == 1 ? floorf(av.x) : floorf(480 * k), dh = shape == 1 ? floorf(av.y) : floorf(272 * k); ImVec2 p0(floorf(q.x + (av.x - dw) / 2), floorf(q.y + (av.y - dh) / 2)), p1(p0.x + dw, p0.y + dh);
  if (psp_isopen() && g_shown) { GLuint t = filtered(f, (int)dw, (int)dh); if (f == F_CRT || f == F_MONO) tube(texId(t), p0, p1); else ImGui::GetWindowDrawList()->AddImage(ImTextureRef(texId(t)), p0, p1, ImVec2(0, 1), ImVec2(1, 0)); }
  if (n > 2 && NUM(2, 0) > 0) { static GLuint t; int k = ImMax(1, (int)(dh / 180)), W, H; const uint32_t *p = race_badge(k, NUM(2, 0) > 1, &W, &H); if (p) { stripTex(&t, W, H, p); ImGui::GetWindowDrawList()->AddImage(ImTextureRef(texId(t)), ImVec2(p1.x - W, p0.y), ImVec2(p1.x, p0.y + H)); } }
  ImVec2 mp = ImGui::GetIO().MousePos; g_overGame = ImGui::IsWindowHovered() && mp.y >= q.y; return JS_UNDEFINED; }
// strip(0, width of all strips): first of all, how large the dots can be. strip(width in small dots, left, part): the strip beside the game, as tall as there is room. Returns its width; draws only with a second argument
FN(u_strip) { ImVec2 av = ImGui::GetContentRegionAvail(), q = ImGui::GetCursorScreenPos(); if (av.x < 60 || av.y < 60) return JS_NewFloat64(c, 0); static int k = 1; if (!NUM(0, 0)) { k = ImMax(1, ImMin((int)floorf(av.y / 236), (int)floorf(av.x * .42f / ImMax(60.f, (float)NUM(1, 150))))); return JS_UNDEFINED; } int ww = ImClamp((int)NUM(0, 150), 60, 300), hh = (int)ceilf(av.y / k); if (n < 2) return JS_NewFloat64(c, ww * k / g_ui);
  static GLuint t[3]; int part = ImClamp((int)NUM(2, 0), 0, 2), W, H; const uint32_t *p = race_panel(ww, hh, k, YES(1), part, &W, &H); stripTex(&t[part], W, H, p); q.x = floorf(q.x); q.y = floorf(q.y); ImGui::GetWindowDrawList()->AddImage(ImTextureRef(texId(t[part])), q, ImVec2(q.x + W, q.y + H)); return JS_NewFloat64(c, ww * k / g_ui); }

// ---------- the machine: files, the game, sound, options
static bool g_testMouse; static SDL_AudioDeviceID g_audio; static int g_volume = 100; static double g_level; static bool g_run; static int g_speed = 1; static int g_gameState = PSP_DEAD; static long g_gameFrames; static PspSetup g_setup;
struct CoreGl { CoreGl() { SDL_GL_MakeCurrent(g_win, g_coreGl); } ~CoreGl() { glFlush(); SDL_GL_MakeCurrent(g_win, g_gl); } };
static void gameRun(int n, uint32_t b, float ax, float ay) {
  if (n) g_lightNew = true;
  static std::vector<int16_t> s; double sum = 0; size_t cnt = 0; { CoreGl g; for (int i = 0; i < n; i++) { int r = psp_frame(b, ax, ay); if (r == PSP_RUNNING) { g_gameFrames++; race_frame(); } if (r != g_gameState) { g_gameState = r; if (r == PSP_RUNNING) g_shown = true; }
    psp_sound(s); if (g_test) { for (int16_t v : s) sum += (double)v * v; cnt += s.size(); } if (g_volume != 100) for (auto &v : s) v = (int16_t)(v * g_volume / 100); if (g_audio && !g_test && !s.empty() && SDL_GetQueuedAudioSize(g_audio) <= 735 * 4 * 7) SDL_QueueAudio(g_audio, s.data(), (Uint32)s.size() * 2); } } if (cnt) g_level = sqrt(sum / cnt); }
static void gameClose() { if (!psp_isopen()) return; for (int i = 0; i < 2000 && g_gameState == PSP_BOOTING; i++) gameRun(1, 0, 0, 0); CoreGl g; psp_close(); g_gameState = PSP_DEAD; g_shown = false; if (g_audio) SDL_ClearQueuedAudio(g_audio); }
static std::string gameOpen() {
  gameClose(); std::string err; bool ok; { CoreGl g; ok = psp_open(g_setup, SDL_GL_GetProcAddress, &err); } if (!ok) return err.empty() ? "The game could not be started." : err; g_gameState = PSP_BOOTING; g_gameFrames = 0; g_shown = false; return ""; }
static std::vector<PspExt> extents(JSContext *c, JSValueConst v) {   // [{ at, bytes }]
  std::vector<PspExt> r; if (!JS_IsArray(v)) return r; int m = lenOf(c, v); for (int i = 0; i < m; i++) { JSValue x = JS_GetPropertyUint32(c, v, i), p = JS_GetPropertyStr(c, x, "at"), b = JS_GetPropertyStr(c, x, "bytes"); size_t l; uint8_t *d = bytesOf(c, b, &l); if (d) { PspExt e; e.at = (uint64_t)D(c, p); e.bytes.assign(d, d + l); r.push_back(std::move(e)); } JS_FreeValue(c, x); JS_FreeValue(c, p); JS_FreeValue(c, b); } return r; }
FN(h_boot) {   // boot(changes or true for the opened patch, size, save folder, scale) -> "" or why not
  PspSetup s; s.iso = disc_path(); if (s.iso.empty()) return JS_NewString(c, "Your game file is not there."); s.over = JS_IsBool(a[0]) ? job_over() : extents(c, a[0]); s.size = (uint64_t)NUM(1, 0); s.save = at(STR(2)); s.sys = s.save; s.scale = ImClamp((int)NUM(3, 2), 1, 8); os_makeFolder(s.save); g_setup = std::move(s); return jstr(c, gameOpen()); }
FN(h_reset) { race_stop(); return jstr(c, gameOpen()); }
// raceInfo(place, [[name, value]...]): what the strip shows
FN(h_raceInfo) { RaceInfo i; i.place = STR(0); int m = n > 1 ? lenOf(c, a[1]) : 0; for (int k = 0; k < m; k++) { JSValue q = JS_GetPropertyUint32(c, a[1], k); i.stats.push_back({ itemStr(c, q, 0), itemStr(c, q, 1) }); JS_FreeValue(c, q); } race_info(i); return JS_UNDEFINED; }
FN(h_racePic) { size_t m; uint8_t *d = bytesOf(c, a[3], &m); int w = (int)NUM(1, 0), h = (int)NUM(2, 0); if (d && w > 0 && h > 0 && w <= 512 && h <= 512 && m >= (size_t)w * h * 4) race_pic(STR(0), w, h, d); return JS_UNDEFINED; }   // racePic(name, w, h, rgba)
FN(h_raceSetup) { race_setup(at(""), YES(0), STR(1), YES(2), STR(3)); return JS_UNDEFINED; }   // raceSetup(on, run, only time in the game, which game)
FN(h_raceKeep) { return JS_NewBool(c, race_keep(at(STR(0)))); }
FN(h_raceResume) { return JS_NewBool(c, race_resume(at(STR(0)))); }
FN(h_raceNew) { if (YES(0)) race_new(); else race_stop(); return JS_UNDEFINED; }   // another game starts. true = the run is kept in a file, it goes on later
FN(h_raceNow) { return numArr(c, { (double)race_stateNow(), race_ms(), (double)race_split(), race_atLast() ? 1. : 0. }); }   // [-1 off 0 waiting 1 running 2 done, ms, splits done, only the last one left]
FN(h_raceFinish) { return JS_NewBool(c, race_finish()); }
FN(h_raceCats) { JSValue r = JS_NewArray(c); uint32_t i = 0; for (auto &k : race_cats()) { JSValue e = JS_NewArray(c); JS_SetPropertyUint32(c, e, 0, jstr(c, k.id)); JS_SetPropertyUint32(c, e, 1, jstr(c, k.label)); JS_SetPropertyUint32(c, e, 2, jstr(c, k.help)); JS_SetPropertyUint32(c, r, i++, e); } return r; }
FN(h_racePast) { JSValue r = JS_NewArray(c); uint32_t i = 0; for (auto &k : race_past()) { JSValue e = JS_NewArray(c); JS_SetPropertyUint32(c, e, 0, jstr(c, k.date)); JS_SetPropertyUint32(c, e, 1, JS_NewBool(c, k.done)); JS_SetPropertyUint32(c, e, 2, JS_NewFloat64(c, (double)k.ms)); JS_SetPropertyUint32(c, e, 3, JS_NewInt32(c, k.splits)); JS_SetPropertyUint32(c, r, i++, e); } return r; }
FN(h_placeName) { return jstr(c, race_place((int)NUM(0, -1))); }
FN(h_raceWipe) { return JS_NewBool(c, race_wipe()); }
FN(h_stop) { gameClose(); return JS_UNDEFINED; }
FN(h_isOn) { return JS_NewBool(c, psp_isopen() && g_gameState != PSP_DEAD); }
FN(h_ready) { return JS_NewBool(c, g_gameState == PSP_RUNNING); }   // past the start: spots can be loaded
FN(h_over) { CoreGl g; g_setup.over = extents(c, a[0]); psp_over(g_setup.over); return JS_UNDEFINED; }
FN(h_light) { look_light(STR(0).c_str()); return JS_UNDEFINED; }   // light(mode): off, cycle, day, clock
FN(h_hour) { if (n > 0) look_hour(NUM(0, 9)); return JS_NewFloat64(c, look_hourNow()); }
FN(h_lightSay) { return jstr(c, look_say()); }
FN(h_raw) {   // tests: raw(file, kinds?): the PSP's picture as it is, or what the light thinks each dot is
  if (YES(1)) { FILE *f = fopen(STR(0).c_str(), "wb"); if (f) { fprintf(f, "P5\n480 272\n255\n"); fwrite(look_kinds(), 1, 480 * 272, f); fclose(f); } return JS_UNDEFINED; }
  std::vector<uint8_t> v; int w = 0, h = 0; { CoreGl g; psp_pixels(v, &w, &h); } FILE *f = fopen(STR(0).c_str(), "wb"); if (f) { fprintf(f, "P6\n%d %d\n255\n", w, h); fwrite(v.data(), 1, v.size(), f); fclose(f); } return JS_UNDEFINED; }
FN(h_scale) { g_setup.scale = ImClamp((int)NUM(0, 2), 1, 8); char b[32]; snprintf(b, sizeof b, "%dx%d", 480 * g_setup.scale, 272 * g_setup.scale); psp_option("ppsspp_internal_resolution", b); return JS_UNDEFINED; }
FN(h_run) { g_run = YES(0); return JS_UNDEFINED; }
FN(h_volume) { g_volume = (int)NUM(0, 100); return JS_UNDEFINED; }
FN(h_speed) { g_speed = ImClamp((int)NUM(0, 1), 1, 8); return JS_UNDEFINED; }
FN(h_frames) { gameRun((int)NUM(0, 1), (uint32_t)NUM(1, 0), (float)NUM(2, 0), (float)NUM(3, 0)); return JS_UNDEFINED; }   // frames(n, buttons, stick x, y)
FN(h_count) { return JS_NewInt64(c, g_gameFrames); }
FN(h_ram) { uint32_t p = (uint32_t)NUM(0, 0), m = (uint32_t)NUM(1, 0); uint8_t *r = psp_ram(p, m); return r ? newBytes(c, r, m) : JS_NULL; }
FN(h_peek) { int b = (int)NUM(1, 1); uint32_t p = (uint32_t)NUM(0, 0); uint8_t *r = psp_ram(p, b); if (!r) return JS_NewInt32(c, 0); uint32_t v = 0; memcpy(&v, r, ImClamp(b, 1, 4)); return JS_NewFloat64(c, v); }
FN(h_poke) { uint32_t p = (uint32_t)NUM(0, 0); size_t l; uint8_t *d = bytesOf(c, a[1], &l), *r = d ? psp_ram(p, (uint32_t)l) : NULL; if (r) { memcpy(r, d, l); psp_poked(p, (uint32_t)l); } return JS_NewBool(c, r != NULL); }
FN(h_findRam) {   // findRam(bytes, from) -> address or 0
  size_t l; uint8_t *d = bytesOf(c, a[0], &l), *r = psp_ram(0x08800000, 0x03000000); if (!d || !r || !l) return JS_NewInt32(c, 0); uint32_t f = (uint32_t)NUM(1, 0x08800000) - 0x08800000, e = 0x03000000 - (uint32_t)l;
  for (uint8_t *p = r + f; (p = (uint8_t *)memchr(p, d[0], r + e - p)) != NULL; p++) if (!memcmp(p, d, l)) return JS_NewInt64(c, 0x08800000 + (p - r)); return JS_NewInt32(c, 0); }
FN(h_reprog) {   // reprog(old program, new program, test only) -> [bytes changed, words that were not what they should be]: the running program becomes the new one
  size_t n0, n1; uint8_t *o = bytesOf(c, a[0], &n0), *w = bytesOf(c, a[1], &n1); const uint32_t base = 0x08804000, head = 0xC0; if (!o || !w || n0 != n1) return JS_NULL; int done = 0, odd = 0; bool dry = YES(2);
  for (size_t i = head; i + 4 <= n0; i += 4) { uint32_t x, y, z; memcpy(&x, o + i, 4); memcpy(&y, w + i, 4); if (x == y) continue; uint32_t p = base + (uint32_t)(i - head); uint8_t *r = psp_ram(p, 4); if (!r) { odd++; continue; } memcpy(&z, r, 4); if (z == y) continue;
    if (z == x) z = y; else if (z == x + base) z = y + base; else { odd++; if (!YES(3)) continue; z = y; } done += 4; if (!dry) { memcpy(r, &z, 4); psp_poked(p, 4); } }
  return numArr(c, { (double)done, (double)odd }); }
// the disc and the long jobs with it
FN(h_disc) { return JS_NewBool(c, disc_open(STR(0))); }
FN(h_discPath) { return jstr(c, disc_path()); }
FN(h_discSize) { return JS_NewFloat64(c, (double)disc_size()); }
FN(h_discRead) { uint64_t p = (uint64_t)NUM(0, 0); double m = NUM(1, 0); if (m < 0 || m > 512e6) return JS_NULL; Bytes b((size_t)m); return disc_read(p, b.data(), b.size()) ? newBytes(c, b.data(), b.size()) : JS_NULL; }
FN(h_saveDisc) { return JS_NewBool(c, job_save(STR(0), extents(c, a[1]), (uint64_t)NUM(2, 0))); }
FN(h_savePatch) {   // savePatch(path, changes, size, words about it)
  std::vector<std::vector<Part>> P; int m = lenOf(c, a[1]); for (int i = 0; i < m; i++) { JSValue x = JS_GetPropertyUint32(c, a[1], i), p = JS_GetPropertyStr(c, x, "pieces"); std::vector<Part> v; if (JS_IsArray(p)) for (int k = 0, z = lenOf(c, p); k < z; k++) { JSValue q = JS_GetPropertyUint32(c, p, k); bool src = itemStr(c, q, 0) == "src"; v.push_back({ src, (uint64_t)itemNum(c, q, 1), (uint64_t)itemNum(c, q, 2), src ? (uint64_t)itemNum(c, q, 3) : 0 }); JS_FreeValue(c, q); } P.push_back(v); JS_FreeValue(c, p); JS_FreeValue(c, x); }
  auto E = extents(c, a[1]); return JS_NewBool(c, E.size() == P.size() && job_patch(STR(0), E, P, (uint64_t)NUM(2, 0), STR(3))); }
FN(h_diff) {   // diff(before, after) -> what changed, small; patch(bytes, that) puts it in
  size_t pn, m; uint8_t *p = bytesOf(c, a[0], &pn), *q = bytesOf(c, a[1], &m); if (!p || !q || pn != m) return JS_NULL; Bytes o; auto w = [&](uint32_t v) { for (int i = 0; i < 4; i++) o.push_back((uint8_t)(v >> 8 * i)); };
  for (size_t i = 0; i < pn;) { if (p[i] == q[i]) { i++; continue; } size_t s = i, e = i + 1; for (size_t k = i + 1; k < pn && k < e + 8; k++) if (p[k] != q[k]) e = k + 1; w((uint32_t)s); w((uint32_t)(e - s)); o.insert(o.end(), q + s, q + e); i = e; } return newBytes(c, o.data(), o.size()); }
FN(h_patch) { size_t pn, m; uint8_t *p = bytesOf(c, a[0], &pn), *q = bytesOf(c, a[1], &m); if (!p || !q) return JS_FALSE; for (size_t i = 0; i + 8 <= m;) { uint32_t s, l; memcpy(&s, q + i, 4); memcpy(&l, q + i + 4, 4); i += 8; if ((uint64_t)s + l > pn || i + l > m) return JS_FALSE; memcpy(p + s, q + i, l); i += l; } return JS_TRUE; }
FN(h_pow) { return JS_NewFloat64(c, (double)powl((long double)NUM(0, 0), (long double)NUM(1, 0))); }   // rounded the way Chrome's are (checked on 12,000 numbers), so the same seed gives the same game here and on the web page
FN(h_exp) { return JS_NewFloat64(c, (double)expl((long double)NUM(0, 0))); }
FN(h_ln) { return JS_NewFloat64(c, (double)logl((long double)NUM(0, 0))); }
FN(h_core) { return JS_NewString(c, "ppsspp 2.0.2 a"); }   // spots only open with the same machine they were made on
FN(h_crcDisc) { return JS_NewBool(c, job_crc(extents(c, a[0]), (uint64_t)NUM(1, 0))); }
FN(h_openBps) { size_t l; uint8_t *d = bytesOf(c, a[0], &l); return JS_NewBool(c, d && job_bps(Bytes(d, d + l))); }
FN(h_patchSize) { return JS_NewFloat64(c, (double)job_size()); }
FN(h_job) { Job j; if (!job_now(j)) return JS_NULL; JSValue r = JS_NewObject(c); JS_SetPropertyStr(c, r, "part", JS_NewFloat64(c, j.part)); JS_SetPropertyStr(c, r, "done", JS_NewBool(c, j.done)); JS_SetPropertyStr(c, r, "ok", JS_NewBool(c, j.ok)); JS_SetPropertyStr(c, r, "err", jstr(c, j.err)); JS_SetPropertyStr(c, r, "a", JS_NewFloat64(c, j.crcA)); JS_SetPropertyStr(c, r, "b", JS_NewFloat64(c, j.crcB)); return r; }
FN(h_jobStop) { job_stop(); return JS_UNDEFINED; }
// the hack tool's slow parts (fast.cpp)
static JSValue obj(JSContext *c, std::initializer_list<std::pair<const char *, JSValue>> L) { JSValue r = JS_NewObject(c); for (auto &p : L) JS_SetPropertyStr(c, r, p.first, p.second); return r; }
FN(h_unpack) { size_t l; uint8_t *d = bytesOf(c, a[0], &l); if (!d) return JS_NULL; Bytes o; fast_unpack(d, l, o); return newBytes(c, o.data(), o.size()); }
FN(h_repack) { size_t l0, l1, l2; uint8_t *o = bytesOf(c, a[0], &l0), *d = bytesOf(c, a[1], &l1), *e = bytesOf(c, a[2], &l2); if (!o || !d || !e) return JS_NULL; Bytes r; std::vector<Piece> P; fast_repack(o, l0, d, l1, e, l2, r, P);
  JSValue L = JS_NewArray(c); for (size_t i = 0; i < P.size(); i++) { JSValue p = JS_NewArray(c); JS_SetPropertyUint32(c, p, 0, JS_NewString(c, P[i].src ? "src" : "new")); JS_SetPropertyUint32(c, p, 1, JS_NewFloat64(c, P[i].a)); JS_SetPropertyUint32(c, p, 2, JS_NewFloat64(c, P[i].b)); if (P[i].src == 1) JS_SetPropertyUint32(c, p, 3, JS_NewFloat64(c, P[i].c)); JS_SetPropertyUint32(c, L, (uint32_t)i, p); } return obj(c, { { "bytes", newBytes(c, r.data(), r.size()) }, { "pieces", L } }); }
FN(h_crc) { size_t l; uint8_t *d = bytesOf(c, a[1], &l); return JS_NewFloat64(c, fast_crc((uint32_t)NUM(0, 0), d, d ? l : 0)); }
static JSValue clamped(JSContext *c, const Bytes &b) { JSValue ab = JS_NewArrayBufferCopy(c, b.data(), b.size()), g = JS_GetGlobalObject(c), k = JS_GetPropertyStr(c, g, "Uint8ClampedArray"), r = JS_CallConstructor(c, k, 1, &ab); JS_FreeValue(c, ab); JS_FreeValue(c, g); JS_FreeValue(c, k); return r; }
FN(h_tim2) { size_t l; uint8_t *d = bytesOf(c, a[0], &l); int w, h; Bytes o; if (!d || !fast_tim2(d, l, (size_t)NUM(1, 0), &w, &h, o)) return JS_NULL; return obj(c, { { "w", JS_NewInt32(c, w) }, { "h", JS_NewInt32(c, h) }, { "rgba", clamped(c, o) } }); }
FN(h_hash) { size_t l; uint8_t *d = bytesOf(c, a[1], &l), o[32]; int b = (int)NUM(0, 256); return d && fast_hash(b, d, l, o) ? newBytes(c, o, b == 1 ? 20 : 32) : JS_NULL; }
FN(h_aes) { size_t lk, li, l; uint8_t *k = bytesOf(c, a[1], &lk), *v = bytesOf(c, a[2], &li), *d = bytesOf(c, a[3], &l); if (!k || !v || !d || lk != 16 || li != 16 || l % 16) return JS_NULL; Bytes o(l); return fast_aes(YES(0), k, v, d, l, o.data()) ? newBytes(c, o.data(), l) : JS_NULL; }   // aes(lock?, key, iv, whole blocks)
FN(h_png) { size_t l; uint8_t *d = bytesOf(c, a[2], &l); int w = (int)NUM(0, 0), h = (int)NUM(1, 0); if (!d || l < (size_t)w * h * 4) return JS_NULL; size_t n2 = 0; void *p = tdefl_write_image_to_png_file_in_memory_ex(d, w, h, 4, &n2, 6, MZ_FALSE); if (!p) return JS_NULL; JSValue r = newBytes(c, (uint8_t *)p, n2); mz_free(p); return r; }


FN(h_scan) {   // scan(w, h, floor, top, which picture, how often, pictures, walked on, blocked, doors) -> [marks, kind, reach, labels, plain tile, pieces]
    size_t l[8]; uint8_t *p[8]; for (int i = 0; i < 8; i++) { p[i] = bytesOf(c, a[2 + i], &l[i]); if (!p[i]) return JS_NULL; }
    ScanIn in; in.w = (int)NUM(0, 0); in.h = (int)NUM(1, 0); size_t N = (size_t)in.w * in.h; if (in.w < 1 || in.h < 1 || N > 65536 || l[0] < N * 2 || l[1] < N * 2 || l[2] < 4096 || l[3] < 4096 || l[5] < 1024 || l[6] < N || l[7] < N) return JS_NULL;
    in.L0 = (uint16_t *)p[0]; in.L1 = (uint16_t *)p[1]; in.at = (int32_t *)p[2]; in.freq = (int32_t *)p[3]; in.px = p[4]; in.open = p[5]; in.blocked = p[6]; in.door = p[7];
    for (size_t i = 0; i < N; i++) if (in.L0[i] > 1023 || in.L1[i] > 1023) return JS_NULL; for (int i = 0; i < 1024; i++) if (in.at[i] >= 0 && (size_t)(in.at[i] + 1) * 4096 > l[4]) return JS_NULL;
    ScanOut o; fast_scan(in, o); JSValue r = JS_NewArray(c); const Bytes *b[3] = { &o.F, &o.kind, &o.reach }; const std::vector<int32_t> *v[3] = { &o.lab, &o.bg, &o.comps };
    for (int i = 0; i < 3; i++) { JS_SetPropertyUint32(c, r, i, newBytes(c, b[i]->data(), b[i]->size())); JS_SetPropertyUint32(c, r, 3 + i, newBytes(c, (const uint8_t *)v[i]->data(), v[i]->size() * 4)); }
    return r; }
FN(h_cut) { size_t l, k; uint8_t *b = bytesOf(c, a[0], &l), *f = bytesOf(c, a[1], &k), o[1024]; if (!b || !f || l < 3072 || k < 3072) return JS_NULL; fast_cut(b, f, o); return newBytes(c, o, 1024); }
FN(h_closest) { size_t l; uint8_t *d = bytesOf(c, a[3], &l); int r = (int)NUM(0, 0), g = (int)NUM(1, 0), b = (int)NUM(2, 0), best = 1000000000; for (size_t i = 0; d && i + 2 < l; i += 3) { int x = r - d[i], y = g - d[i + 1], z = b - d[i + 2]; x = x * x + y * y + z * z; if (x < best) best = x; } return JS_NewInt32(c, best); }   // closest(r, g, b, colours): the smallest distance
FN(h_votes) {   // votes(kinds, w, h, map, corner kinds of each tile, votes): what the neighbours of each tile's corners are, added to the votes
    size_t lm, lc, lv; int nm = (int)NUM(0, 0), w = (int)NUM(1, 0), h = (int)NUM(2, 0); uint16_t *m = (uint16_t *)bytesOf(c, a[3], &lm); int8_t *C = (int8_t *)bytesOf(c, a[4], &lc); int32_t *V = (int32_t *)bytesOf(c, a[5], &lv);
    if (!m || !C || !V || nm < 1 || w < 1 || h < 1 || lm < (size_t)w * h * 2 || lc < 4096 || lv < (size_t)16384 * nm) return JS_FALSE; for (int i = 0; i < 4096; i++) if (C[i] >= nm) return JS_FALSE;
    for (int y = 0; y < h; y++) for (int x = 0; x < w; x++) { int v = m[y * w + x] & 0x3FF; if (C[v * 4] < 0) continue;
        for (int k = 0; k < 4; k++) { int dx = k & 1 ? 1 : -1, dy = k >> 1 ? 1 : -1, q[3][3] = { { dx, 0, k ^ 1 }, { 0, dy, k ^ 2 }, { dx, dy, k ^ 3 } }; int32_t *o = V + (v * 4 + k) * nm;
            for (auto &e : q) { int X = x + e[0], Y = y + e[1]; if (X < 0 || Y < 0 || X >= w || Y >= h) continue; int t = C[(m[Y * w + X] & 0x3FF) * 4 + e[2]]; if (t >= 0) o[t]++; }
            o[C[v * 4 + k]] += 2; } }
    return JS_TRUE; }
FN(h_near) {   // near(a, b, c, mask): how many of a tile's 1024 dots look like b's (and not like c's; and are in the mask)
    size_t l; uint8_t *p[4]; for (int i = 0; i < 4; i++) { p[i] = n > i && !JS_IsNull(a[i]) && !JS_IsUndefined(a[i]) ? bytesOf(c, a[i], &l) : nullptr; if (p[i] && l < (i == 3 ? 1024u : 4096u)) return JS_NewInt32(c, 0); } if (!p[0] || !p[1]) return JS_NewInt32(c, 0);
    int r = 0; auto like = [&](const uint8_t *x, const uint8_t *y) { return abs(x[0] - y[0]) + abs(x[1] - y[1]) + abs(x[2] - y[2]) <= 12; };
    for (int i = 0; i < 1024; i++) if ((!p[3] || p[3][i]) && like(p[0] + i * 4, p[1] + i * 4) && !(p[2] && like(p[0] + i * 4, p[2] + i * 4))) r++; return JS_NewInt32(c, r); }
FN(h_map) {   // map(w, h, square, floor, top, [4 sheets]) -> picture
  size_t la, lb; uint8_t *A = bytesOf(c, a[3], &la), *B = bytesOf(c, a[4], &lb); int w = (int)NUM(0, 0), h = (int)NUM(1, 0), cs = (int)NUM(2, 32); if (!A || !B || w < 1 || h < 1 || w > 256 || h > 256 || (cs != 32 && cs != 16 && cs != 8 && cs != 4) || la < (size_t)w * h * 2 || lb < (size_t)w * h * 2) return JS_NULL;
  const uint8_t *sh[4] = { NULL, NULL, NULL, NULL }; int sw[4] = { 0 }, hh[4] = { 0 }; for (int i = 0; i < 4; i++) { JSValue q = JS_GetPropertyUint32(c, a[5], i); if (JS_IsObject(q)) { JSValue x = JS_GetPropertyStr(c, q, "rgba"), y = JS_GetPropertyStr(c, q, "w"), z = JS_GetPropertyStr(c, q, "h"); size_t l; uint8_t *p = bytesOf(c, x, &l); JS_ToInt32(c, &sw[i], y); JS_ToInt32(c, &hh[i], z); if (p && l >= (size_t)sw[i] * hh[i] * 4) sh[i] = p; JS_FreeValue(c, x); } JS_FreeValue(c, q); }
  Bytes o; fast_map(w, h, cs, (uint16_t *)A, (uint16_t *)B, sh, sw, hh, o); return clamped(c, o); }
FN(h_blit) {   // blit(to, w, h, from, w, h, [sx, sy, sw, sh, dx, dy, dw, dh], how strong, smooth, atop)
  size_t l, m; Blit b; b.d = bytesOf(c, a[0], &l); b.dw = (int)NUM(1, 0); b.dh = (int)NUM(2, 0); b.s = bytesOf(c, a[3], &m); b.sw = (int)NUM(4, 0); b.sh = (int)NUM(5, 0); if (!b.d || !b.s || l < (size_t)b.dw * b.dh * 4 || m < (size_t)b.sw * b.sh * 4) return JS_FALSE;
  double *v[] = { &b.sx, &b.sy, &b.sW, &b.sH, &b.x, &b.y, &b.w, &b.h }; for (int i = 0; i < 8; i++) *v[i] = itemNum(c, a[6], i); b.alpha = NUM(7, 1); b.smooth = YES(8); b.atop = YES(9); fast_blit(b); return JS_TRUE; }
/* words for pictures: textMask(font, size, bold, words, line width) -> { w, h, x, y, data } (x, y = where its corner is, from the left end of the words and the line they stand on), up, down (how tall the letters are) */
FN(h_textMask) {
  static std::map<std::string, Bytes> F; std::string f = STR(0), t = STR(3); float size = (float)NUM(1, 16), line = (float)NUM(4, 0); bool bold = YES(2); std::string key = f + (bold ? "+" : "");
  if (!F.count(key)) { Bytes d; struct { const char *n, *a, *b; } W[] = { { "Georgia", "georgia.ttf", "georgiab.ttf" }, { "Arial", "arial.ttf", "arialbd.ttf" }, { "Arial Black", "ariblk.ttf", "ariblk.ttf" } }; const char *win = getenv("WINDIR"); for (auto &w : W) if (f == w.n) os_read(std::string(win ? win : "C:\\Windows") + "\\Fonts\\" + (bold ? w.b : w.a), d);
    if (f == "Cinzel") d.assign(kCinzel, kCinzel + sizeof kCinzel); if (f == "Pixelify Sans") d.assign(kPixelify, kPixelify + sizeof kPixelify); if (f == "Press Start 2P") d.assign(kPress, kPress + sizeof kPress); if (d.empty()) d.assign(bold ? kFontBold : kFont, bold ? kFontBold + sizeof kFontBold : kFont + sizeof kFont); F[key] = d; }
  Bytes &d = F[key]; stbtt_fontinfo I; if (!stbtt_InitFont(&I, d.data(), stbtt_GetFontOffsetForIndex(d.data(), 0))) return JS_NULL; float k = stbtt_ScaleForMappingEmToPixels(&I, size); int up, dn, gap; stbtt_GetFontVMetrics(&I, &up, &dn, &gap);
  bool thick = bold && (f == "Cinzel" || f == "Pixelify Sans" || f == "Press Start 2P"); std::vector<int> cp; for (size_t i = 0; i < t.size();) { unsigned ch = 0; int m = ImTextCharFromUtf8(&ch, t.data() + i, t.data() + t.size()); i += m > 0 ? m : 1; cp.push_back((int)ch); }
  float x = 0; for (size_t i = 0; i < cp.size(); i++) { int ad, lb; stbtt_GetCodepointHMetrics(&I, cp[i], &ad, &lb); x += ad * k; if (i + 1 < cp.size()) x += stbtt_GetCodepointKernAdvance(&I, cp[i], cp[i + 1]) * k; } float adv = x;
  int pad = (int)ceilf(line) + 3 + (int)(size / 3), w = (int)ceilf(adv) + 2 * pad, h = (int)ceilf((up - dn) * k) + 2 * pad, base = pad + (int)ceilf(up * k); if (w > 8192 || h > 4096) return JS_NULL; Bytes o((size_t)w * h, 0); x = (float)pad;
  for (size_t i = 0; i < cp.size(); i++) { int ad, lb, x0, y0, gw, gh; stbtt_GetCodepointHMetrics(&I, cp[i], &ad, &lb); float fx = x - floorf(x); unsigned char *g = stbtt_GetCodepointBitmapSubpixel(&I, k, k, fx, 0, cp[i], &gw, &gh, &x0, &y0);
    for (int e = 0; e < (thick ? 2 : 1); e++) for (int j = 0; j < gh; j++) for (int q = 0; q < gw; q++) { int X = (int)floorf(x) + x0 + q + e * ImMax(1, (int)(size / 24)), Y = base + y0 + j; if (X >= 0 && Y >= 0 && X < w && Y < h) o[(size_t)Y * w + X] = ImMax(o[(size_t)Y * w + X], g[j * gw + q]); } stbtt_FreeBitmap(g, NULL);
    x += ad * k; if (i + 1 < cp.size()) x += stbtt_GetCodepointKernAdvance(&I, cp[i], cp[i + 1]) * k; }
  if (line > 0) { Bytes s = o; float r = line / 2; int R = (int)ceilf(r + 1); for (int y = 0; y < h; y++) for (int q = 0; q < w; q++) { int best = 0; for (int j = -R; j <= R && best < 255; j++) for (int i = -R; i <= R; i++) { int X = q + i, Y = y + j; if (X < 0 || Y < 0 || X >= w || Y >= h || !s[(size_t)Y * w + X]) continue; float e = ImClamp(r + .5f - sqrtf((float)(i * i + j * j)), 0.f, 1.f); best = ImMax(best, (int)(s[(size_t)Y * w + X] * e)); } o[(size_t)y * w + q] = (uint8_t)best; } }
  return obj(c, { { "w", JS_NewInt32(c, w) }, { "h", JS_NewInt32(c, h) }, { "x", JS_NewInt32(c, -pad) }, { "y", JS_NewInt32(c, -base) }, { "adv", JS_NewFloat64(c, adv) }, { "up", JS_NewFloat64(c, up * k) }, { "down", JS_NewFloat64(c, -dn * k) }, { "data", newBytes(c, o.data(), o.size()) } }); }
FN(h_wall) { return JS_NewFloat64(c, (double)time(NULL)); }
FN(h_delete) { return JS_NewBool(c, remove(at(STR(0)).c_str()) == 0); }

// spots: where the PSP is right now, and which changes it was running with. Loading one doesn't check that: the pages do
static const char kState[] = "FFPC01";
static bool spotHead(const Bytes &b, std::string *info, size_t *at2) { uint32_t n; if (b.size() < 16 || memcmp(b.data(), kState, 6)) return false; memcpy(&n, &b[8], 4); if (n > b.size() - 16) return false; info->assign((const char *)&b[16], n); *at2 = 16 + n; return true; }
FN(h_saveState) {   // saveState(file, words about it)
  Bytes s; { CoreGl g; if (!psp_save(s)) return JS_FALSE; } std::string w = STR(1); uint32_t n1 = (uint32_t)w.size(), n2 = (uint32_t)s.size(); uLong m = compressBound(n2); Bytes b(16 + n1 + m, 0); memcpy(b.data(), kState, 6); memcpy(&b[8], &n1, 4); memcpy(&b[12], &n2, 4); memcpy(&b[16], w.data(), n1);
  if (compress2(&b[16 + n1], &m, s.data(), n2, 1) != Z_OK) return JS_FALSE; return JS_NewBool(c, os_write(at(STR(0)), b.data(), 16 + n1 + m)); }
FN(h_spotInfo) { SDL_RWops *f = SDL_RWFromFile(at(STR(0)).c_str(), "rb"); if (!f) return JS_NULL; Bytes b(16); uint32_t m = 0; if (SDL_RWread(f, b.data(), 1, 16) == 16 && !memcmp(b.data(), kState, 6)) memcpy(&m, &b[8], 4); if (m > 64u << 20) m = 0; b.resize(16 + m); if (m) b.resize(16 + SDL_RWread(f, &b[16], 1, m)); SDL_RWclose(f); std::string s; size_t k; return spotHead(b, &s, &k) ? jstr(c, s) : JS_NewString(c, ""); }   // null = none there, "" = not a spot
FN(h_loadState) {   // true = the PSP is there now
  Bytes b; if (!os_read(at(STR(0)), b)) return JS_FALSE; std::string s; size_t k; if (!spotHead(b, &s, &k)) return JS_FALSE; uint32_t n2; memcpy(&n2, &b[12], 4); if (n2 > 200u << 20) return JS_FALSE; Bytes o(n2); uLong m = n2; if (uncompress(o.data(), &m, &b[k], (uLong)(b.size() - k)) != Z_OK || m != n2) return JS_FALSE;
  for (int i = 0; i < 2000 && g_gameState == PSP_BOOTING; i++) gameRun(1, 0, 0, 0); bool ok; { CoreGl g; ok = psp_load(o.data(), o.size()); } race_forget(); if (g_audio) SDL_ClearQueuedAudio(g_audio); return JS_NewBool(c, ok); }

FN(h_time) { return JS_NewFloat64(c, (double)os_time(at(STR(0)))); }
FN(h_read) { Bytes b; return os_read(at(STR(0)), b) ? newBytes(c, b.data(), b.size()) : JS_NULL; }
FN(h_readText) { Bytes b; return os_read(at(STR(0)), b) ? JS_NewStringLen(c, (char *)b.data(), b.size()) : JS_NULL; }
FN(h_write) { size_t m; uint8_t *p = JS_IsString(a[1]) ? NULL : bytesOf(c, a[1], &m); if (p) return JS_NewBool(c, os_write(at(STR(0)), p, m)); std::string s = STR(1); return JS_NewBool(c, os_write(at(STR(0)), s.data(), s.size())); }
FN(h_folder) { return jstr(c, g_dir); }
static JSValue opened(JSContext *c, const std::string &path) {   // { name, path, size, data }: data only for small files; a disc is read piece by piece (H.disc)
  Bytes b; JSValue r = JS_NewObject(c); size_t s = path.find_last_of("/\\"); long long z = os_size(path); JS_SetPropertyStr(c, r, "name", jstr(c, s == std::string::npos ? path : path.substr(s + 1))); JS_SetPropertyStr(c, r, "path", jstr(c, path)); JS_SetPropertyStr(c, r, "size", JS_NewFloat64(c, (double)z)); JS_SetPropertyStr(c, r, "data", z >= 0 && z < 200 << 20 && os_read(path, b) ? newBytes(c, b.data(), b.size()) : JS_NULL); return r; }
FN(h_open) { std::string p = os_openDialog(g_win, STR(0), STR(1)); return p.empty() ? JS_NULL : opened(c, p); }   // open(title, filter) -> { name, data }
FN(h_openPath) { std::string p = STR(0); return os_size(p) < 0 ? JS_NULL : opened(c, p); }
FN(h_askSave) { return jstr(c, os_saveDialog(g_win, STR(0), STR(1), STR(2))); }   // askSave(title, name, filter) -> path or ""
FN(h_find) { std::string p = os_find(g_dir, STR(0)); return jstr(c, p.empty() ? p : g_dir + p); }   // find("*.iso"): the first such file next to the program
// what is saved inside the game: a number over the names and bytes of every file in a save game's folder, "" = nothing saved yet. Only read. The game's own System folder (its settings) does not count
FN(h_savedSig) {
  namespace fs = std::filesystem; std::error_code e; std::vector<fs::path> L; fs::path top = fs::u8path(at(STR(0)));
  for (fs::recursive_directory_iterator i(top, e), end; !e && i != end; i.increment(e)) { std::error_code q; if (i->is_regular_file(q) && i->path().generic_u8string().find(u8"/SAVEDATA/") != std::string::npos && i->path().generic_u8string().find(u8"System/") == std::string::npos) L.push_back(i->path()); }
  if (L.empty()) return JS_NewString(c, ""); std::sort(L.begin(), L.end()); uint64_t h = 1469598103934665603ull; auto add = [&](const char *p, size_t m) { for (size_t i = 0; i < m; i++) h = (h ^ (uint8_t)p[i]) * 1099511628211ull; };
  for (auto &p : L) { std::string s = p.lexically_relative(top).generic_string(); add(s.data(), s.size() + 1); std::ifstream f(p, std::ios::binary); std::string d((std::istreambuf_iterator<char>(f)), std::istreambuf_iterator<char>()); add(d.data(), d.size()); }
  char t[20]; snprintf(t, sizeof t, "%016llx", (unsigned long long)h); return JS_NewString(c, t); }
FN(h_dropFolder) { std::string f = STR(0); if (f.size() < 5 || f.compare(f.size() - 4, 4, "-psp") || f.find_first_of("/\\:.") != std::string::npos) return JS_FALSE; return JS_NewBool(c, os_dropFolder(at(f))); }   // only a save game's own folder of saves
FN(h_copyFolder) { std::string f = STR(0), t = STR(1); return JS_NewBool(c, f.find("..") == std::string::npos && t.find("..") == std::string::npos && os_copyFolder(at(f), at(t))); }
FN(h_folderList) { JSValue r = JS_NewArray(c); uint32_t i = 0; for (auto &s : os_list(at(STR(0)))) JS_SetPropertyUint32(c, r, i++, jstr(c, s)); return r; }

FN(h_saveAs) {   // saveAs(title, name, filter, data) -> the file's name, "" = canceled, null = it could not be written
  std::string p = os_saveDialog(g_win, STR(0), STR(1), STR(2)); if (p.empty()) return JS_NewString(c, ""); size_t m; uint8_t *d = JS_IsString(a[3]) ? NULL : bytesOf(c, a[3], &m); std::string s = d ? "" : STR(3); bool ok = d ? os_write(p, d, m) : os_write(p, s.data(), s.size()); size_t k = p.find_last_of("/\\"); return ok ? jstr(c, k == std::string::npos ? p : p.substr(k + 1)) : JS_NULL; }
FN(h_url) { os_url(STR(0)); return JS_UNDEFINED; }
FN(h_copy) { if (g_test) { os_blocked("clipboard"); return JS_UNDEFINED; } SDL_SetClipboardText(STR(0).c_str()); return JS_UNDEFINED; }
FN(h_paste) { char *s = SDL_GetClipboardText(); JSValue r = JS_NewString(c, s ? s : ""); SDL_free(s); return r; }
FN(h_picture) {   // picture(file bytes) -> { w, h, data } or null
  size_t m; uint8_t *d = bytesOf(c, a[0], &m); int w, h, k; if (!d || !stbi_info_from_memory(d, (int)m, &w, &h, &k) || (double)w * h > 40e6) return JS_NULL; uint8_t *p = stbi_load_from_memory(d, (int)m, &w, &h, &k, 4); if (!p) return JS_NULL;
  JSValue r = JS_NewObject(c); JS_SetPropertyStr(c, r, "w", JS_NewInt32(c, w)); JS_SetPropertyStr(c, r, "h", JS_NewInt32(c, h)); JS_SetPropertyStr(c, r, "data", newBytes(c, p, (size_t)w * h * 4)); stbi_image_free(p); return r; }
FN(h_deflate) {   // raw deflate, as in the ROM hack tool's codes
  size_t m; uint8_t *d = bytesOf(c, a[0], &m); if (!d) return JS_NULL; z_stream z; memset(&z, 0, sizeof z); if (deflateInit2(&z, 9, Z_DEFLATED, -15, 9, Z_DEFAULT_STRATEGY) != Z_OK) return JS_NULL; Bytes o(deflateBound(&z, (uLong)m) + 16); z.next_in = d; z.avail_in = (uInt)m; z.next_out = o.data(); z.avail_out = (uInt)o.size(); int k = deflate(&z, Z_FINISH); size_t n2 = z.total_out; deflateEnd(&z); return k == Z_STREAM_END ? newBytes(c, o.data(), n2) : JS_NULL; }
FN(h_inflate) { size_t m; uint8_t *d = bytesOf(c, a[0], &m); if (!d) return JS_NULL; z_stream z; memset(&z, 0, sizeof z); if (inflateInit2(&z, -15) != Z_OK) return JS_NULL; Bytes o(YES(1) ? 64 << 20 : 8 << 20); z.next_in = d; z.avail_in = (uInt)m; z.next_out = o.data(); z.avail_out = (uInt)o.size(); int k = inflate(&z, Z_FINISH); size_t n2 = z.total_out; inflateEnd(&z); return k == Z_STREAM_END ? newBytes(c, o.data(), n2) : JS_NULL; }
FN(h_utf8) { std::string s = STR(0); return newBytes(c, (const uint8_t *)s.data(), s.size()); }
FN(h_fromUtf8) { size_t m; uint8_t *d = bytesOf(c, a[0], &m); return d ? JS_NewStringLen(c, (char *)d, m) : JS_NULL; }
FN(h_atob) { static int8_t T[256]; if (!T['B']) { memset(T, -1, 256); const char *k = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/"; for (int i = 0; i < 64; i++) T[(uint8_t)k[i]] = i; } std::string s = STR(0); Bytes o; uint32_t v = 0; int b = 0; for (uint8_t x : s) { if (T[x] < 0) continue; v = v << 6 | T[x]; if ((b += 6) >= 8) o.push_back((uint8_t)(v >> (b -= 8))); } return newBytes(c, o.data(), o.size()); }
FN(h_btoa) { const char *k = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/"; size_t m; uint8_t *d = bytesOf(c, a[0], &m); std::string o; for (size_t i = 0; d && i < m; i += 3) { uint32_t v = d[i] << 16 | (i + 1 < m ? d[i + 1] << 8 : 0) | (i + 2 < m ? d[i + 2] : 0); o += k[v >> 18]; o += k[v >> 12 & 63]; o += i + 1 < m ? k[v >> 6 & 63] : '='; o += i + 2 < m ? k[v & 63] : '='; } return jstr(c, o); }
struct Got { int id; bool ok; Bytes b; }; static std::mutex g_gotLock; static std::vector<Got> g_got; static std::atomic<int> g_threads;
FN(h_fetch) {   // fetch(url, id): gotFile(id, bytes or null) is called when it is here
  std::string u = STR(0); int id = (int)NUM(1, 0); g_threads++; std::thread([u, id] { Got g; g.id = id; g.ok = os_fetch(u, g.b); { std::lock_guard<std::mutex> l(g_gotLock); g_got.push_back(std::move(g)); } g_threads--; }).detach(); return JS_UNDEFINED; }
FN(h_full) { if (g_test) { os_blocked("full screen"); return JS_UNDEFINED; } SDL_SetWindowFullscreen(g_win, YES(0) ? SDL_WINDOW_FULLSCREEN_DESKTOP : 0); return JS_UNDEFINED; }
FN(h_size) { SDL_SetWindowSize(g_win, (int)NUM(0, 1200), (int)NUM(1, 700)); return JS_UNDEFINED; }
FN(h_winSize) { int w, h; SDL_GetWindowSize(g_win, &w, &h); return numArr(c, { (double)w, (double)h, (double)ImGui::GetFrameHeight(), (double)(SDL_GetWindowFlags(g_win) & SDL_WINDOW_MAXIMIZED ? 1 : 0) }); }
FN(h_title) { SDL_SetWindowTitle(g_win, STR(0).c_str()); return JS_UNDEFINED; }
FN(h_quit) { g_quit = true; return JS_UNDEFINED; }
FN(h_now) { return JS_NewFloat64(c, SDL_GetTicks64() / 1000.0); }
static Uint64 g_mouseMoved; FN(h_idle) { return JS_NewFloat64(c, (SDL_GetTicks64() - g_mouseMoved) / 1000.0); }
FN(h_mouseY) { return JS_NewFloat64(c, ImGui::GetIO().MousePos.y / g_ui); }
// controls: 16 keys (scancodes; the last four are the stick: up, down, left, right) and 12 pad buttons (100 + n = a trigger)
static int g_keys[16], g_padBtn[12], g_capture; static SDL_GameController *g_pad[2]; static uint32_t g_forced; static float g_fx, g_fy;
FN(h_bind) { for (int i = 0; i < 16; i++) g_keys[i] = (int)itemNum(c, a[0], i); for (int i = 0; i < 12; i++) g_padBtn[i] = (int)itemNum(c, a[1], i); return JS_UNDEFINED; }
FN(h_capture) { g_capture = (int)NUM(0, 0); return JS_UNDEFINED; }   // 0 no, 1 a key, 2 a pad button: gotButton(kind, number)
FN(h_keyName) { return JS_NewString(c, SDL_GetScancodeName((SDL_Scancode)(int)NUM(0, 0))); }
FN(h_keyCode) { return JS_NewInt32(c, SDL_GetScancodeFromName(STR(0).c_str())); }
FN(h_padName) { int b = (int)NUM(0, 0); static const char *ax[] = { "Left trigger", "Right trigger" }; const char *s = b >= 100 ? (b < 102 ? ax[b - 100] : "") : SDL_GameControllerGetStringForButton((SDL_GameControllerButton)b); return JS_NewString(c, s ? s : ""); }
FN(h_pads) { JSValue r = JS_NewArray(c); for (int i = 0; i < 2; i++) JS_SetPropertyUint32(c, r, i, g_pad[i] ? JS_NewString(c, SDL_GameControllerName(g_pad[i]) ? SDL_GameControllerName(g_pad[i]) : "Controller") : JS_NULL); return r; }
// for tests
FN(h_force) { g_forced = (uint32_t)NUM(0, 0); g_fx = (float)NUM(1, 0); g_fy = (float)NUM(2, 0); return JS_UNDEFINED; }
FN(h_level) { return JS_NewFloat64(c, g_level); }
static std::string g_shot; FN(h_shot) { g_shot = STR(0); return JS_UNDEFINED; }
FN(h_log) { printf("%s\n", STR(0).c_str()); fflush(stdout); return JS_UNDEFINED; }
FN(h_uiScale) { if (n > 0) { float s = (float)NUM(0, 1); if (s >= .6f && s <= 4) g_ui = s; } return JS_NewFloat64(c, g_ui); }
FN(h_typing) { return JS_NewBool(c, ImGui::GetIO().WantTextInput); }

struct Def { const char *n; JSCFunction *f; };
static const Def kUi[] = { { "strip", u_strip }, { "big", u_big }, { "press", u_press }, { "line", u_line }, { "drop", u_drop }, { "more", u_more }, { "icon", u_icon }, { "sideways", u_sideways }, { "text", u_text }, { "panel", u_panel }, { "button", u_button }, { "check", u_check }, { "combo", u_combo }, { "input", u_input }, { "slider", u_slider }, { "area", u_area }, { "released", u_released }, { "itemSize", u_itemSize }, { "textSize", u_textSize }, { "visible", u_visible }, { "back", u_back }, { "over", u_over }, { "scrollBox", u_scrollBox }, { "color", u_color }, { "seg", u_seg }, { "same", u_same }, { "right", u_right }, { "space", u_space }, { "tight", u_tight }, { "sep", u_sep }, { "frameText", u_frameText }, { "child", u_child }, { "endChild", u_endChild }, { "group", u_group }, { "endGroup", u_endGroup }, { "image", u_image }, { "tile", u_tile }, { "swatch", u_swatch }, { "nav", u_nav }, { "table", u_table }, { "row", u_row }, { "col", u_col }, { "endTable", u_endTable }, { "tip", u_tip }, { "link", u_link }, { "avail", u_avail }, { "cursor", u_cursor }, { "push", u_push }, { "pop", u_pop }, { "fold", u_fold }, { "dim", u_dim }, { "endDim", u_endDim }, { "progress", u_progress }, { "focus", u_focus }, { "focusNext", u_focusNext }, { "scrollTop", u_scrollTop }, { "menuBar", u_menuBar }, { "endMenuBar", u_endMenuBar }, { "menu", u_menu }, { "endMenu", u_endMenu }, { "item", u_item }, { "menuOpen", u_menuOpen }, { "canvas", u_canvas }, { "layers", u_layers }, { "wheel", u_wheel }, { "cur", u_cur }, { "shape", u_shape }, { "dummy", u_dummy }, { "toast", u_toast }, { "page", u_page }, { "endPage", u_endPage }, { "game", u_game } };
// ---------- the menus on a controller
static bool g_padUi, g_padHold, g_padBoth, g_padNav, g_padDeaf; static Uint64 g_padNext; static int g_padWas;   // Ui: its buttons work a menu; Hold: the game waits until every button is let go
FN(h_padUi) { bool on = YES(0), nav = YES(1); if (g_padUi && !on) g_padHold = true; g_padUi = on; ImGuiIO &io = ImGui::GetIO(); g_padNav = nav; if (YES(2)) io.ConfigFlags |= ImGuiConfigFlags_NavEnableKeyboard; else io.ConfigFlags &= ~ImGuiConfigFlags_NavEnableKeyboard; ImGui::GetStyle().Colors[ImGuiCol_NavCursor] = rgb(kAccHi, nav ? 1 : 0); return JS_UNDEFINED; }
FN(h_navKey) { static const char *k = "UDLRAudlra"; static const ImGuiKey v[] = { ImGuiKey_GamepadDpadUp, ImGuiKey_GamepadDpadDown, ImGuiKey_GamepadDpadLeft, ImGuiKey_GamepadDpadRight, ImGuiKey_GamepadFaceDown, ImGuiKey_UpArrow, ImGuiKey_DownArrow, ImGuiKey_LeftArrow, ImGuiKey_RightArrow, ImGuiKey_Enter }; std::string s = STR(0); const char *p = strchr(k, s[0]); ImGuiIO &io = ImGui::GetIO(); io.BackendFlags |= ImGuiBackendFlags_HasGamepad; if (p && p - k > 4) { static const SDL_Keycode sk[] = { SDLK_UP, SDLK_DOWN, SDLK_LEFT, SDLK_RIGHT, SDLK_RETURN }; SDL_Event e; SDL_zero(e); e.type = YES(1) ? SDL_KEYDOWN : SDL_KEYUP; e.key.windowID = SDL_GetWindowID(g_win); e.key.keysym.sym = sk[p - k - 5]; e.key.keysym.scancode = SDL_GetScancodeFromKey(e.key.keysym.sym); SDL_PushEvent(&e); } else if (p) io.AddKeyEvent(v[p - k], YES(1)); return JS_UNDEFINED; }   // (tests)

// (tests) a controller that isn't there: virtualPad(button, down)
FN(h_virtualPad) { static SDL_Joystick *J[2]; if (!g_test) return JS_UNDEFINED; SDL_Joystick *&j = J[(int)NUM(2, 0) & 1]; if (!j) { SDL_SetHint(SDL_HINT_JOYSTICK_ALLOW_BACKGROUND_EVENTS, "1"); int i = SDL_JoystickAttachVirtual(SDL_JOYSTICK_TYPE_GAMECONTROLLER, 6, 15, 0); j = i < 0 ? NULL : SDL_JoystickOpen(i); } if (j) SDL_JoystickSetVirtualButton(j, (int)NUM(0, 0), YES(1)); return JS_NewBool(c, j != NULL); }   // virtualPad(button, down, which)

// (tests) mouse(x, y, buttons 1 left 2 right, wheel, ctrl): moves the menus' mouse, in window dots
FN(h_mouse) { if (!g_test) return JS_UNDEFINED; ImGuiIO &io = ImGui::GetIO(); g_mouseMoved = SDL_GetTicks64(); g_testMouse = true; io.AddMousePosEvent((float)NUM(0, 0), (float)NUM(1, 0)); int b = (int)NUM(2, 0); io.AddMouseButtonEvent(0, b & 1); io.AddMouseButtonEvent(1, b >> 1 & 1); if (NUM(3, 0)) io.AddMouseWheelEvent(0, (float)NUM(3, 0)); io.AddKeyEvent(ImGuiMod_Ctrl, YES(4)); return JS_UNDEFINED; }
FN(h_costs) { return jstr(c, look_costs()); }   // tests
FN(h_ramOut) { look_dump(STR(0).c_str()); return JS_UNDEFINED; }   // tests: the game's memory at the end of the frame five from now
static const Def kHost[] = { { "ramOut", h_ramOut }, { "costs", h_costs }, { "light", h_light }, { "hour", h_hour }, { "lightSay", h_lightSay }, { "raw", h_raw }, { "places", h_places }, { "drawAll", h_drawAll }, { "raceInfo", h_raceInfo }, { "savedSig", h_savedSig }, { "raceFinish", h_raceFinish }, { "placeName", h_placeName }, { "racePic", h_racePic }, { "raceSetup", h_raceSetup }, { "raceKeep", h_raceKeep }, { "raceResume", h_raceResume }, { "raceNew", h_raceNew }, { "raceNow", h_raceNow }, { "raceCats", h_raceCats }, { "racePast", h_racePast }, { "raceWipe", h_raceWipe }, { "mouse", h_mouse }, { "virtualPad", h_virtualPad }, { "padUi", h_padUi }, { "navKey", h_navKey }, { "navAt", h_navAt }, { "navWin", h_navWin }, { "tex", h_tex }, { "map", h_map }, { "scan", h_scan }, { "closest", h_closest }, { "votes", h_votes }, { "cut", h_cut }, { "near", h_near }, { "blit", h_blit }, { "textMask", h_textMask }, { "hasTex", h_hasTex }, { "dropTex", h_dropTex }, { "boot", h_boot }, { "reset", h_reset }, { "isOn", h_isOn }, { "run", h_run }, { "stop", h_stop }, { "ready", h_ready }, { "over", h_over }, { "scale", h_scale }, { "frames", h_frames }, { "count", h_count }, { "ram", h_ram }, { "peek", h_peek }, { "poke", h_poke }, { "findRam", h_findRam }, { "reprog", h_reprog }, { "disc", h_disc }, { "discPath", h_discPath }, { "discSize", h_discSize }, { "discRead", h_discRead }, { "saveDisc", h_saveDisc }, { "crcDisc", h_crcDisc }, { "savePatch", h_savePatch }, { "core", h_core }, { "diff", h_diff }, { "patch", h_patch }, { "pow", h_pow }, { "exp", h_exp }, { "ln", h_ln }, { "openBps", h_openBps }, { "patchSize", h_patchSize }, { "job", h_job }, { "jobStop", h_jobStop }, { "unpack", h_unpack }, { "repack", h_repack }, { "crc", h_crc }, { "tim2", h_tim2 }, { "hash", h_hash }, { "aes", h_aes }, { "png", h_png }, { "saveState", h_saveState }, { "spotInfo", h_spotInfo }, { "loadState", h_loadState }, { "openPath", h_openPath }, { "askSave", h_askSave }, { "find", h_find }, { "dropFolder", h_dropFolder }, { "copyFolder", h_copyFolder }, { "folderList", h_folderList }, { "volume", h_volume }, { "speed", h_speed }, { "wall", h_wall }, { "delete", h_delete }, { "time", h_time }, { "read", h_read }, { "readText", h_readText }, { "write", h_write }, { "folder", h_folder }, { "open", h_open }, { "saveAs", h_saveAs }, { "url", h_url }, { "copy", h_copy }, { "paste", h_paste }, { "picture", h_picture }, { "deflate", h_deflate }, { "inflate", h_inflate }, { "utf8", h_utf8 }, { "fromUtf8", h_fromUtf8 }, { "atob", h_atob }, { "btoa", h_btoa }, { "fetch", h_fetch }, { "full", h_full }, { "size", h_size }, { "winSize", h_winSize }, { "title", h_title }, { "quit", h_quit }, { "now", h_now }, { "idle", h_idle }, { "mouseY", h_mouseY }, { "bind", h_bind }, { "capture", h_capture }, { "keyName", h_keyName }, { "keyCode", h_keyCode }, { "padName", h_padName }, { "pads", h_pads }, { "force", h_force }, { "level", h_level }, { "shot", h_shot }, { "log", h_log }, { "uiScale", h_uiScale }, { "typing", h_typing } };
static void defs(const char *name, const Def *d, size_t m) { JSValue g = JS_GetGlobalObject(g_js), o = JS_NewObject(g_js); for (size_t i = 0; i < m; i++) JS_SetPropertyStr(g_js, o, d[i].n, JS_NewCFunction(g_js, d[i].f, d[i].n, 0)); JS_SetPropertyStr(g_js, g, name, o); JS_FreeValue(g_js, g); }
static bool runJs(const char *src, size_t n, const char *name) { std::string s(src, n); JSValue r = JS_Eval(g_js, s.c_str(), n, name, JS_EVAL_TYPE_GLOBAL); bool ok = !JS_IsException(r); if (!ok) logErr(g_js); JS_FreeValue(g_js, r); return ok; }

// ---------- window
static void style() {
  ImGuiStyle s; s.FontSizeBase = 15; s.FontScaleDpi = g_ui; s.WindowRounding = 8; s.ChildRounding = 8; s.FrameRounding = 7; s.PopupRounding = 9; s.GrabRounding = 6; s.ScrollbarRounding = 8; s.ScrollbarSize = 12; s.FramePadding = ImVec2(12, 7); s.ItemSpacing = ImVec2(8, 8); s.ItemInnerSpacing = ImVec2(8, 6); s.WindowPadding = ImVec2(12, 10); s.WindowBorderSize = 0; s.FrameBorderSize = 1; s.PopupBorderSize = 1; s.ChildBorderSize = 0; s.GrabMinSize = 14; s.DisabledAlpha = .4f; s.SeparatorTextBorderSize = 1; s.ScaleAllSizes(g_ui);
  ImVec4 *c = s.Colors; auto set = [&](int i, unsigned v, float al = 1) { c[i] = rgb(v, al); };
  set(ImGuiCol_Text, kInk); set(ImGuiCol_TextDisabled, 0x6e7686); set(ImGuiCol_WindowBg, kBg); set(ImGuiCol_PopupBg, 0x21252d); set(ImGuiCol_Border, kLine); set(ImGuiCol_FrameBg, 0x262a33); set(ImGuiCol_FrameBgHovered, 0x2e3440); set(ImGuiCol_FrameBgActive, 0x343b49); set(ImGuiCol_MenuBarBg, 0x1a1d23); set(ImGuiCol_ScrollbarBg, 0, 0); set(ImGuiCol_ScrollbarGrab, 0x3a404d); set(ImGuiCol_ScrollbarGrabHovered, 0x4a5262); set(ImGuiCol_ScrollbarGrabActive, 0x5a6376); set(ImGuiCol_CheckMark, kAccHi); set(ImGuiCol_SliderGrab, kAcc); set(ImGuiCol_SliderGrabActive, kAccHi); set(ImGuiCol_Button, kCtl); set(ImGuiCol_ButtonHovered, kCtlHi); set(ImGuiCol_ButtonActive, kCtl); set(ImGuiCol_Header, 0x2a3140); set(ImGuiCol_HeaderHovered, 0x313a4c); set(ImGuiCol_HeaderActive, 0x384258); set(ImGuiCol_Separator, kLine); set(ImGuiCol_TableRowBgAlt, 0xffffff, .015f); set(ImGuiCol_TableBorderLight, 0x282d36); set(ImGuiCol_TextSelectedBg, kAcc, .45f); set(ImGuiCol_NavCursor, 0, 0); set(ImGuiCol_InputTextCursor, kInk);
  s.Colors[ImGuiCol_NavCursor] = ImGui::GetStyle().Colors[ImGuiCol_NavCursor]; ImGui::GetStyle() = s; }   // h_padUi says when the cursor has a colour
static float dpiOf() {   // the automatic size: a third bigger than Windows' own, as long as a page still fits the screen
  int d = SDL_GetWindowDisplayIndex(g_win); float v = 96; if (d < 0 || SDL_GetDisplayDPI(d, NULL, &v, NULL)) v = 96; float s = v / 96; if (s < 1 || s > 4) s = 1; s *= 1.35f;
  SDL_Rect r; if (d >= 0 && !SDL_GetDisplayUsableBounds(d, &r)) s = ImMin(s, ImMin(r.w / 1160.f, r.h / 700.f)); return ImMax(1.f, roundf(s * 20) / 20); }
static bool newBoxes() { for (ImGuiWindow *w : ImGui::GetCurrentContext()->Windows) if (w->Active && w->Appearing && (w->ChildFlags & ImGuiChildFlags_AutoResizeY)) return true; return false; }   // boxes that are new on screen don't know their height yet
static void findPads() {
  for (int i = 0; i < 2; i++) if (g_pad[i] && !SDL_GameControllerGetAttached(g_pad[i])) { SDL_GameControllerClose(g_pad[i]); g_pad[i] = NULL; }
  for (int j = 0; j < SDL_NumJoysticks(); j++) if (SDL_IsGameController(j) && !SDL_GameControllerFromInstanceID(SDL_JoystickGetDeviceInstanceID(j))) for (int i = 0; i < 2; i++) if (!g_pad[i]) { g_pad[i] = SDL_GameControllerOpen(j); break; } }
static int padDirs() { int m = 0; for (int i = 0; i < 2; i++) if (g_pad[i]) { SDL_GameController *c = g_pad[i]; int x = SDL_GameControllerGetAxis(c, SDL_CONTROLLER_AXIS_LEFTX), y = SDL_GameControllerGetAxis(c, SDL_CONTROLLER_AXIS_LEFTY);
  for (int d = 0; d < 4; d++) if (SDL_GameControllerGetButton(c, (SDL_GameControllerButton)(SDL_CONTROLLER_BUTTON_DPAD_UP + d))) m |= 1 << d; if (y < -18000) m |= 1; if (y > 18000) m |= 2; if (x < -18000) m |= 4; if (x > 18000) m |= 8; } return m; }
static bool padAny() { if (padDirs()) return true; for (int i = 0; i < 2; i++) if (g_pad[i]) for (int b = 0; b < SDL_CONTROLLER_BUTTON_MAX; b++) if (SDL_GameControllerGetButton(g_pad[i], (SDL_GameControllerButton)b)) return true; return false; }
static void padMenu() {   // up, down, left and right in the quick menu; they repeat when held
  if (!g_padUi) { g_padWas = 0; return; } int m = padDirs(); Uint64 t = SDL_GetTicks64(); static const char *n[] = { "up", "down", "left", "right" };
  if (m && (m != g_padWas || t >= g_padNext)) { g_padNext = t + (m != g_padWas ? 380 : 110); for (int d = 0; d < 4; d++) if (m >> d & 1) { tell("appPad", { JS_NewString(g_js, n[d]) }); break; } } g_padWas = m; }
static void padMenus() {   // the menus do not hear a controller while the Controls page waits for a button, and not before that button is let go
  if (g_capture) g_padDeaf = true; else if (g_padDeaf && !padAny()) g_padDeaf = false; int &f = ImGui::GetIO().ConfigFlags; f = g_padNav && !g_padDeaf ? f | ImGuiConfigFlags_NavEnableGamepad : f & ~ImGuiConfigFlags_NavEnableGamepad; }
static void padButton(const SDL_ControllerButtonEvent &e) {
  int b = e.button; SDL_GameController *c = SDL_GameControllerFromInstanceID(e.which);
  if (b == SDL_CONTROLLER_BUTTON_LEFTSTICK || b == SDL_CONTROLLER_BUTTON_RIGHTSTICK) { if (!g_padBoth && c && SDL_GameControllerGetButton(c, SDL_CONTROLLER_BUTTON_LEFTSTICK) && SDL_GameControllerGetButton(c, SDL_CONTROLLER_BUTTON_RIGHTSTICK)) { g_padBoth = true; tell("appPad", { JS_NewString(g_js, "menu") }); } return; }
  if (b < SDL_CONTROLLER_BUTTON_DPAD_UP || b > SDL_CONTROLLER_BUTTON_DPAD_RIGHT) { const char *s = SDL_GameControllerGetStringForButton((SDL_GameControllerButton)b); if (s) tell("appPad", { JS_NewString(g_js, s) }); } }
static bool padDown(int p, int b) {
  if (g_padUi || g_padHold) return false; SDL_GameController *c = g_pad[p]; if (!c) return false; int k = g_padBtn[b];
  return k >= 100 ? SDL_GameControllerGetAxis(c, k == 100 ? SDL_CONTROLLER_AXIS_TRIGGERLEFT : SDL_CONTROLLER_AXIS_TRIGGERRIGHT) > 12000 : k >= 0 && SDL_GameControllerGetButton(c, (SDL_GameControllerButton)k); }
static uint32_t input(float *ax, float *ay) {
  if (g_padHold && !padAny()) g_padHold = false; uint32_t r = g_forced; float x = g_fx, y = g_fy;
  const Uint8 *k = SDL_GetKeyboardState(NULL); SDL_Keymod m = SDL_GetModState(); bool free = !ImGui::GetIO().WantTextInput && !(m & KMOD_CTRL) && !g_test;
  auto key = [&](int i) { int s = g_keys[i]; return free && s > 0 && s < SDL_NUM_SCANCODES && k[s] && !(s == SDL_SCANCODE_RETURN && (m & KMOD_ALT)); };
  for (int b = 0; b < 12; b++) if (key(b) || padDown(0, b) || padDown(1, b)) r |= 1u << b;
  if (key(12)) y -= 1; if (key(13)) y += 1; if (key(14)) x -= 1; if (key(15)) x += 1;
  if (!g_padUi && !g_padHold) for (int p = 0; p < 2; p++) if (g_pad[p]) { float u = SDL_GameControllerGetAxis(g_pad[p], SDL_CONTROLLER_AXIS_LEFTX) / 32767.f, v = SDL_GameControllerGetAxis(g_pad[p], SDL_CONTROLLER_AXIS_LEFTY) / 32767.f, l = sqrtf(u * u + v * v); if (l > .2f) { float f = ImMin(1.f, (l - .2f) / .75f) / l; x += u * f; y += v * f; } }
  *ax = ImClamp(x, -1.f, 1.f); *ay = ImClamp(y, -1.f, 1.f); return r; }

int main(int argc, char **argv) {
  SDL_SetHint(SDL_HINT_WINDOWS_DPI_AWARENESS, "permonitorv2"); SDL_SetHint(SDL_HINT_IME_SHOW_UI, "1");
  os_quiet();
  if (SDL_Init(SDL_INIT_VIDEO | SDL_INIT_AUDIO | SDL_INIT_GAMECONTROLLER)) { if (SDL_Init(SDL_INIT_VIDEO | SDL_INIT_GAMECONTROLLER)) { errorBox(TITLE, SDL_GetError(), NULL); return 1; } }
  char *base = SDL_GetBasePath(); g_dir = base ? base : "./"; SDL_free(base); if (!os_canWrite(g_dir)) { char *p = SDL_GetPrefPath("", TITLE); if (p) g_dir = p; SDL_free(p); }
  const char *test = getenv("FF_TEST"); g_test = test != NULL;
  SDL_GL_SetAttribute(SDL_GL_CONTEXT_MAJOR_VERSION, 3); SDL_GL_SetAttribute(SDL_GL_CONTEXT_MINOR_VERSION, 3); SDL_GL_SetAttribute(SDL_GL_CONTEXT_PROFILE_MASK, SDL_GL_CONTEXT_PROFILE_CORE); SDL_GL_SetAttribute(SDL_GL_DOUBLEBUFFER, 1);
  g_win = SDL_CreateWindow(TITLE, SDL_WINDOWPOS_CENTERED, SDL_WINDOWPOS_CENTERED, 1200, 768, SDL_WINDOW_OPENGL | SDL_WINDOW_RESIZABLE | SDL_WINDOW_ALLOW_HIGHDPI | SDL_WINDOW_HIDDEN); if (!g_win) { errorBox(TITLE, SDL_GetError(), NULL); return 1; }
  g_ui = g_test && !getenv("FF_UI") ? 1 : dpiOf(); if (g_ui != 1) { SDL_Rect b; int w = (int)(1200 * g_ui), h = (int)(768 * g_ui); if (!SDL_GetDisplayUsableBounds(SDL_GetWindowDisplayIndex(g_win), &b)) { w = ImMin(w, b.w - 40); h = ImMin(h, b.h - 80); } SDL_SetWindowSize(g_win, w, h); SDL_SetWindowPosition(g_win, SDL_WINDOWPOS_CENTERED, SDL_WINDOWPOS_CENTERED); } SDL_SetWindowMinimumSize(g_win, (int)(760 * g_ui), (int)(480 * g_ui));
  if (g_test) { int x, y; const char *e = getenv("FF_WINSIZE"); if (e && sscanf(e, "%d,%d", &x, &y) == 2) SDL_SetWindowSize(g_win, x, y); }   // tests: a full screen's size without filling the screen
  { SDL_Surface *s = NULL; int w, h, k; uint8_t *p = stbi_load_from_memory(kIcon, sizeof kIcon, &w, &h, &k, 4); if (p) { s = SDL_CreateRGBSurfaceWithFormatFrom(p, w, h, 32, w * 4, SDL_PIXELFORMAT_ABGR8888); SDL_SetWindowIcon(g_win, s); SDL_FreeSurface(s); stbi_image_free(p); } }
  g_gl = SDL_GL_CreateContext(g_win); if (g_gl) { SDL_GL_SetAttribute(SDL_GL_SHARE_WITH_CURRENT_CONTEXT, 1); g_coreGl = SDL_GL_CreateContext(g_win); SDL_GL_MakeCurrent(g_win, g_gl); }
  if (!g_coreGl || !glStart()) { errorBox(TITLE, "This program needs a graphics card with OpenGL 3.3. Updating the graphics driver often helps.", g_win); return 1; } SDL_GL_SetSwapInterval(g_test ? 0 : 1);
  IMGUI_CHECKVERSION(); ImGui::CreateContext(); ImGuiIO &io = ImGui::GetIO(); io.IniFilename = NULL; io.LogFilename = NULL; io.ConfigErrorRecoveryEnableAssert = false; io.ConfigErrorRecoveryEnableTooltip = false; ImGui_ImplSDL2_InitForOpenGL(g_win, g_gl); ImGui_ImplSDL2_SetGamepadMode(ImGui_ImplSDL2_GamepadMode_AutoAll); ImGui_ImplOpenGL3_Init("#version 330 core");
  ImFontConfig fc; fc.FontDataOwnedByAtlas = false; g_font = io.Fonts->AddFontFromMemoryTTF((void *)kFont, sizeof kFont, 15, &fc); g_bold = io.Fonts->AddFontFromMemoryTTF((void *)kFontBold, sizeof kFontBold, 15, &fc);
  g_rt = JS_NewRuntime(); JS_SetMaxStackSize(g_rt, 0); g_js = JS_NewContext(g_rt); defs("ui", kUi, sizeof kUi / sizeof *kUi); defs("H", kHost, sizeof kHost / sizeof *kHost);
  for (auto &f : kScripts) if (!runJs((const char *)f.d, f.n, f.name)) { errorBox(TITLE, "The program could not start. See ff-log.txt.", g_win); return 1; }
  psp_font(kFont); if (test) { Bytes b; if (!os_read(test, b) || !runJs((char *)b.data(), b.size(), "test")) return 3; }
  SDL_AudioSpec want; SDL_zero(want); want.freq = 44100; want.format = AUDIO_S16SYS; want.channels = 2; want.samples = 1024; g_audio = SDL_OpenAudioDevice(NULL, 0, &want, NULL, 0); if (g_audio) SDL_PauseAudioDevice(g_audio, 0);
  findPads(); { std::vector<JSValue> v; if (argc > 1) v.push_back(opened(g_js, argv[1])); tell("appStart", v); } style(); float styled = g_ui; if (!g_test) SDL_ShowWindow(g_win);
  double acc = 0; const double ft = 1.001 / 60; Uint64 fq = SDL_GetPerformanceFrequency(), last = SDL_GetPerformanceCounter(); 
  while (!g_quit) {
    SDL_Event e; bool idle = !g_run && !g_test && !g_threads && !JS_IsJobPending(g_rt);
    while (idle ? SDL_WaitEventTimeout(&e, 30) : SDL_PollEvent(&e)) { idle = false;
      if (g_capture && (e.type == SDL_KEYDOWN || e.type == SDL_CONTROLLERBUTTONDOWN || e.type == SDL_CONTROLLERAXISMOTION)) { int kind = 0, v = 0; if (e.type == SDL_KEYDOWN && !e.key.repeat) { kind = 1; v = e.key.keysym.scancode; if (v == SDL_SCANCODE_ESCAPE) { kind = 3; v = 0; } } else if (e.type == SDL_CONTROLLERBUTTONDOWN) { kind = 2; v = e.cbutton.button; } else if (e.type == SDL_CONTROLLERAXISMOTION && e.caxis.value > 20000 && e.caxis.axis >= SDL_CONTROLLER_AXIS_TRIGGERLEFT) { kind = 2; v = 100 + e.caxis.axis - SDL_CONTROLLER_AXIS_TRIGGERLEFT; } if (g_capture == 1 && kind == 2 && v == SDL_CONTROLLER_BUTTON_B) kind = 3;   /* B of a controller leaves a key box, or it would wait for a keyboard for ever */ if (kind == 3 || kind == g_capture) { g_capture = 0; tell("gotButton", { JS_NewInt32(g_js, kind), JS_NewInt32(g_js, v) }); } continue; }
      ImGui_ImplSDL2_ProcessEvent(&e);
      switch (e.type) {
        case SDL_QUIT: g_quit = true; break;
        case SDL_MOUSEMOTION: case SDL_MOUSEBUTTONDOWN: g_mouseMoved = SDL_GetTicks64(); break;
        case SDL_CONTROLLERBUTTONUP: if (e.cbutton.button == SDL_CONTROLLER_BUTTON_LEFTSTICK || e.cbutton.button == SDL_CONTROLLER_BUTTON_RIGHTSTICK) g_padBoth = false; break;
        case SDL_CONTROLLERBUTTONDOWN: padButton(e.cbutton); break;
        case SDL_CONTROLLERDEVICEADDED: case SDL_CONTROLLERDEVICEREMOVED: findPads(); break;
        case SDL_DROPFILE: tell("droppedFile", { opened(g_js, e.drop.file) }); SDL_free(e.drop.file); break;
        case SDL_WINDOWEVENT: if (e.window.event == SDL_WINDOWEVENT_FOCUS_LOST) tell("appBlur"); if (e.window.event == SDL_WINDOWEVENT_FOCUS_GAINED) tell("appFocus"); break;
        case SDL_KEYDOWN: if (!e.key.repeat) tell("appKey", { JS_NewString(g_js, SDL_GetKeyName(e.key.keysym.sym)), JS_NewBool(g_js, e.key.keysym.mod & KMOD_CTRL), JS_NewBool(g_js, e.key.keysym.mod & KMOD_ALT), JS_NewBool(g_js, e.key.keysym.mod & KMOD_SHIFT) }); break; } }
    { std::vector<Got> got; { std::lock_guard<std::mutex> l(g_gotLock); got.swap(g_got); } for (auto &g : got) tell("gotFile", { JS_NewInt32(g_js, g.id), g.ok ? newBytes(g_js, g.b.data(), g.b.size()) : JS_NULL }); }
    { JSContext *x; int r; Uint64 t = SDL_GetTicks64(); while ((r = JS_ExecutePendingJob(g_rt, &x)) != 0) { if (r < 0) logErr(x); if (SDL_GetTicks64() - t > 25) break; } }   // long work is cut in pieces, so the window stays alive
    padMenu();
    if (g_test) tell("testFrame", { JS_NewInt64(g_js, g_tick) });
    Uint64 now = SDL_GetPerformanceCounter(); acc += (double)(now - last) / fq; last = now; if (acc > .25 && !g_test) race_wall(acc - ft); if (acc > .25 || g_test) acc = ft;   // after a stall, don't race to catch up
    if (g_run && psp_isopen() && acc >= ft - .002) { int runs = 0; while (acc >= ft - .002) { acc -= ft; runs++; } int race1 = runs; runs *= !g_test && !io.WantTextInput && SDL_GetKeyboardState(NULL)[SDL_SCANCODE_TAB] ? 4 : g_speed; if (race_running()) runs = race1; float ax, ay; uint32_t b = input(&ax, &ay); gameRun(runs, b, ax, ay); }
    else if (!g_run) { if (!g_test) race_wall(acc); acc = 0; }
    if (styled != g_ui) { style(); styled = g_ui; }
    if (g_test && g_run && g_shot.empty() && !g_threads && !g_testMouse) { g_tick++; continue; }   // tests: only the pictures that are asked for
    ImGui_ImplOpenGL3_NewFrame(); padMenus(); ImGui_ImplSDL2_NewFrame(); ImGui::NewFrame(); bool was = g_overGame; g_overGame = false; tell("appFrame");
    if (newBoxes()) { ImGui::EndFrame(); ImGui_ImplSDL2_NewFrame(); ImGui::NewFrame(); g_overGame = false; tell("appFrame"); }   // so that frame is made once more before it is shown
    (void)was; if (g_overGame && SDL_GetTicks64() - g_mouseMoved > 2000 && !g_test) ImGui::SetMouseCursor(ImGuiMouseCursor_None);
    ImGui::Render(); { int w, h; SDL_GL_GetDrawableSize(g_win, &w, &h); glViewport(0, 0, w, h); } glClearColor(0, 0, 0, 1); glClear(GL_COLOR_BUFFER_BIT); ImGui_ImplOpenGL3_RenderDrawData(ImGui::GetDrawData());
    if (!g_shot.empty()) { int w, h; SDL_GL_GetDrawableSize(g_win, &w, &h); std::vector<uint8_t> p((size_t)w * h * 4); glPixelStorei(GL_PACK_ALIGNMENT, 4); glReadPixels(0, 0, w, h, GL_RGBA, GL_UNSIGNED_BYTE, p.data()); SDL_Surface *s = SDL_CreateRGBSurfaceWithFormat(0, w, h, 24, SDL_PIXELFORMAT_RGB24); for (int y = 0; y < h; y++) for (int x = 0; x < w; x++) memcpy((uint8_t *)s->pixels + y * s->pitch + x * 3, &p[((size_t)(h - 1 - y) * w + x) * 4], 3); SDL_SaveBMP(s, g_shot.c_str()); SDL_FreeSurface(s); g_shot.clear(); }
    SDL_GL_SwapWindow(g_win); g_tick++;
  }
  tell("appEnd"); job_stop(); gameClose(); if (g_audio) SDL_CloseAudioDevice(g_audio); SDL_Quit(); _Exit(0);
}
