// Final Fantasy IV for the shared speedrun engine (zrun/): which game is going on, how far the story is, and what the strip shows.
// It only reads the PSP's memory. Names come from the running game and portraits from the player's own disc file; nothing of the game is in here.
#include "race.h"
#include "zrun/run.h"
#include "zrun/util.h"
#include "psp.h"
#include <cstring>
#include <cstdlib>

static RaceInfo I; static PicMap P;
static int m8(uint32_t a) { const uint8_t *r = psp_isopen() ? psp_ram(a, 1) : nullptr; return r ? *r : 0; }
static uint32_t m32(uint32_t a) { return (uint32_t)(m8(a) | m8(a + 1) << 8 | m8(a + 2) << 16) | (uint32_t)m8(a + 3) << 24; }
static int m16(uint32_t a) { return m8(a) | m8(a + 1) << 8; }
enum : uint32_t { MAP = 0x08C4C6B4, POS = 0x08C4F5F8, CLOCK = 0x08BF73F4, ORDER = 0x08BF73F8, HERO = 0x08BF742C, HERO_SIZE = 0x170 };   // CLOCK: minutes, hours; ORDER: five places, FF = nobody; HERO: life, most life, magic, most magic (16 bits each)
// the story, place by place: the numbers of a place's maps (the game has several of one place, for before and after), and whose portrait stands beside it
static const struct { const char *id, *name, *six; int face; const char *maps; } kPlaces[] = {
    { "baron", "Baron Castle", "Baron", 0, "2-26 496-515 517 647 982-985 1147 1162-1167" },
    { "mistcave", "Mist Cave", "M.Cave", 1, "43 668-674 997" },
    { "mist", "Mist", "Mist", 3, "44-49 623 1142-1143" },
    { "kaipo", "Kaipo", "Kaipo", 2, "50-55 986-987 1127" },
    { "waterway", "Waterway", "Water", 5, "56-66 796-804" },
    { "damcyan", "Damcyan", "Damcyn", 6, "67-72 536-546 972 1126 1191-1199" },
    { "antlion", "Antlion's Den", "Antln", 6, "73-77" },
    { "hobs", "Mount Hobs", "Hobs", 7, "78-81 549-555 963-966" },
    { "fabul", "Fabul", "Fabul", 7, "82-94 556-568 967-971 1179-1190" },
    { "mysidia", "Mysidia", "Mysid", 8, "98-107 768 996 1155-1158 1177" },
    { "ordeals", "Mount Ordeals", "Ordeal", 9, "108-112 619 805 976-981 995 1139" },
    { "ancient", "Old Waterway", "OldWtr", 12, "113-117 1149" },
    { "troia", "Troia", "Troia", 4, "139-159 747-750 769-779 1136 1141 1150" },
    { "lodestone", "Lodestone", "Lodest", 5, "160-169 762-766" },
    { "zot", "Tower of Zot", "Zot", 2, "170-177" },
    { "dwarves", "Dwarf Castle", "Dwarf", 13, "224-244 696-702 1134-1135 1151 1153" },
    { "babil", "Tower of Babil", "Babil", 7, "186-213 601-618 626 793-795 973-975" },
    { "eblan", "Eblan Cave", "Eblan", 10, "178-185 570-577 989-990" },
    { "sealed", "Sealed Cave", "Sealed", 1, "251-273 578-600 703-705 1159" },
    { "moon", "The Moon", "Moon", 11, "296-300 335-336 826 828-829 65535" },
    { "giant", "Giant of Babil", "Giant", 4, "214-223" },
    { "core", "Moon's Core", "Core", 13, "301-334 816-825" },
    { "end", "The End", "End", 12, "493-495" },
};
// places that are no split: only their names
static const struct { const char *name, *maps; } kMore[] = {
    { "Opening", "0-1 624-625" }, { "Baron", "27-35 648 992 1132" }, { "Chocobo Forest", "36-42 677-678" }, { "Airship", "95-97 516 518-525 627-646 656-667 991 1125 1128-1131 1133 1137-1138 1160" }, { "Agart", "118-124 708-710 1178" }, { "Mythril", "125-129 1161" }, { "Eblan Castle", "130-138 569 780-790 1146 1152 1168-1176" }, { "Tomra", "245-250 1144 1148" }, { "Sylph Cave", "274-279" }, { "Passage of Eidolons", "280-282 706-707 1145" }, { "Feymarch", "283-292 526-535 988" }, { "Kokkol's Forge", "293-295" }, { "Hero's Trial", "348-416" }, { "Lunar Ruins", "417-492" } };
static bool isOf(const char *maps, int m) { for (const char *p = maps; *p;) { char *e; long a = strtol(p, &e, 10), b = a; if (*e == '-') b = strtol(e + 1, &e, 10); if (m >= a && m <= b) return true; p = *e ? e + 1 : e; } return false; }
std::string race_place(int m) { if (m == 0 || m == 65533) return "World map"; if (m == 65534) return "Underworld"; if (m == 65535) return "The Moon";   // under the open sky (0 = a game that was just loaded)
    for (auto &p : kPlaces) if (isOf(p.maps, m)) return p.name; for (auto &p : kMore) if (isOf(p.maps, m)) return p.name; return ""; }
enum { PLACES = sizeof kPlaces / sizeof *kPlaces, ORDEALS = 10 };

// in a fight the life of a hero is counted in the fight's own list, and the hero's record gets it only when the fight is over
static int fightLife(int row) {
    static const int place[5] = { 1, 3, 0, 4, 2 }; uint32_t f = m32(0x08AB789C), p = f ? m32(f + 0x324) : 0, v; if (p < 0x08800000 || p >= 0x0A000000) return -1; v = m32(p + 0x798 * place[row] + 0x1C); return v <= 9999 ? (int)v : -1; }

struct FF4 : RunGame {
    uint32_t seen = 0; bool one = false, on = false, atStart = false, fresh = false; int last = -1, same = 0;
    std::string shortName(const std::string &ev) override { for (auto &p : kPlaces) if (ev.compare(6, std::string::npos, p.id) == 0) return p.six; return ""; }
    static bool there() { int x = m16(POS), y = m16(POS + 2); return x < 1024 && y < 1024 && x + y > 0 && (m16(MAP) < 1200 || m16(MAP) >= 65533); }   // on a map of FF4 or the Interlude. The After Years leaves these empty
    const char *key() override { return "ff4"; }
    std::vector<EventDef> events() override { std::vector<EventDef> e; for (auto &p : kPlaces) e.push_back({ std::string("place:") + p.id, p.name, "f" + std::to_string(p.face), "Places" }); return e; }
    std::vector<CatDef> categories() override { std::string a, b; for (int i = 0; i < PLACES; i++) { std::string s = std::string(i ? "," : "") + "place:" + kPlaces[i].id; a += s; if (i <= ORDEALS) b += s; }
        return { { "all", "The whole story", a, "Final Fantasy IV from New Game to the credits, a split for each new place" }, { "dark", "To Mount Ordeals", b, "Only the Dark Knight's part" } }; }
    bool inGame() override { return on; }
    void step() {
        fresh = false; on = psp_isopen() && there(); int map = on ? m16(MAP) : -1; if (map == last) same++; else { last = map; same = 0; }
        bool start = on && map == 0 && m16(POS) == 240 && m16(POS + 2) == 230 && !m8(CLOCK) && !m8(CLOCK + 1);   // the airships of the opening: only a new game is here with no time played
        if (same > 5) { if (start && !atStart && !one) { fresh = true; seen = 0; } atStart = start; one = false; }
        if (same == 20 && map > 0) for (int i = 0; i < PLACES; i++) if (isOf(kPlaces[i].maps, map)) seen |= 1u << i; }
    void frame(agnes_t *, const uint32_t *) override { step(); }
    void forget() override { one = true; fresh = false; last = -1; same = 0; }
    int fileStarted() override { return fresh ? 2 : 0; }
    bool gameTimeTicks() override { return on; }
    bool eventNow(const std::string &ev) override { for (int i = 0; i < PLACES; i++) if (ev.compare(6, std::string::npos, kPlaces[i].id) == 0) return seen >> i & 1; return false; }
    static std::string nameOf(int hero) { std::string s; for (int i = 0; i < 8; i++) { int c = m8(HERO + hero * HERO_SIZE - 0x20 + i); if (c >= 0x0B && c <= 0x24) s += (char)('a' + c - 0x0B); else if (c >= 0x25 && c <= 0x3E) s += (char)('A' + c - 0x25); else if (c) s += '?'; else break; } return s; }
    void tracker(TrackerData &t) override { t.onlyStats = true; for (auto &s : I.stats) if (s.size() > 1) t.stats.push_back({ s[0], s[1] }); if (I.stats.empty() || !there()) return; t.barsTitle = "Party";   // The After Years counts life somewhere else until its menu is opened: no party there
        for (int k = 0; k < 5; k++) { int h = m8(ORDER + k); if (h > 15) continue; uint32_t a = HERO + h * HERO_SIZE; int full = m16(a + 2), job = m8(a + 12); if (!full) continue; std::string n = nameOf(h); if (n.empty()) continue; int life = fightLife(k);
            t.bars.push_back({ job < 15 ? "f" + std::to_string(job) : "text:" + n.substr(0, 1), n + " " + std::to_string(m8(a + 11)), life < 0 ? m16(a) : life, full }); } }
    bool ghostNow(agnes_t *, GhostFrame &) override { return false; } void drawGhost(agnes_t *, const GhostFrame &, uint32_t *, int) override {} void mapView(MapView &, const GhostFrame *, int *, int *) override {}
    std::string place() override { return I.place; }
    const char *title() override { return "Final Fantasy IV"; }
    bool glyph(char, uint8_t *) override { return false; }   // the PSP's letters are too large for the strip: the shared small ones
    void saveRun(std::string &o) override { o = std::to_string(seen); }
    void loadRun(const std::string &s) override { seen = (uint32_t)strtoul(s.c_str(), nullptr, 10); }
};
static FF4 G; static Race Q; static RaceCfg cfg; static bool ready;

void race_pic(const std::string &name, int w, int h, const uint8_t *p) { Img m(w, h); for (int i = 0; i < w * h; i++) m.px[i] = (uint32_t)p[i * 4 + 3] << 24 | (uint32_t)p[i * 4] << 16 | (uint32_t)p[i * 4 + 1] << 8 | p[i * 4 + 2]; P[name] = m; }
void race_setup(const std::string &dir, bool on, const std::string &cat, bool gameTime, const std::string &tag) { cfg.gameDir = dir; cfg.on = on; cfg.cat = cat; cfg.gameTime = gameTime; cfg.tag = tag; if (ready) Q.stop(true); ready = true; Q.setup(&G, cfg); }
void race_frame(void) { G.step(); if (ready) Q.frame(nullptr); }
void race_wall(double s) { if (ready) Q.wall(s); }
void race_forget(void) { G.forget(); }
bool race_running(void) { return ready && Q.cfg.on && Q.state == 1; }
void race_stop(void) { if (ready) { Q.stop(true); Q.setup(&G, cfg); } G.seen = 0; G.atStart = false; G.last = -1; }
void race_new(void) { if (ready) { Q.state = 0; Q.setup(&G, cfg); } G.seen = 0; G.atStart = false; G.last = -1; }
bool race_finish(void) { if (!race_running() || Q.cur != (int)Q.splits.size() - 1) return false; for (int i = 0; i < PLACES; i++) if (Q.splits.back().ev.compare(6, std::string::npos, kPlaces[i].id) == 0) G.seen |= 1u << i; return true; }
bool race_atLast(void) { return race_running() && Q.cur == (int)Q.splits.size() - 1; }
bool race_keep(const std::string &p) { return ready && Q.keep(p); }
bool race_resume(const std::string &p) { G.forget(); return ready && Q.resume(p); }
int race_stateNow(void) { return ready && Q.cfg.on ? Q.state : -1; }
double race_ms(void) { return ready ? (double)Q.mainMs() : 0; } int race_split(void) { return ready ? Q.cur : 0; }
void race_info(const RaceInfo &i) { I = i; }
static LayoutIn what(int scale) { LayoutIn in; in.scale = scale; in.race = &Q; in.g = &G; in.pics = &P; return in; }
const uint32_t *race_panel(int w, int h, int scale, bool left, int part, int *W, int *H) { static Canvas cv; LayoutIn in = what(scale); in.part = part; drawPanel(cv, in, w, h, left); *W = cv.w; *H = cv.h; return cv.px.data(); }
const uint32_t *race_badge(int scale, bool panel, int *W, int *H) { static Canvas cv; if (!ready || !drawBadge(cv, what(scale), panel)) return nullptr; *W = cv.w; *H = cv.h; return cv.px.data(); }
std::vector<RaceCat> race_cats(void) { std::vector<RaceCat> o; for (auto &c : G.categories()) o.push_back({ c.id, c.label, c.help }); return o; }
std::vector<RacePast> race_past(void) { std::vector<RacePast> o; if (ready) for (auto &r : Q.rec.runs) { auto &v = cfg.gameTime ? r.gt : r.rt; int n = 0; int64_t last = 0; for (auto t : v) if (t >= 0) { n++; last = t; } o.push_back({ r.date, r.finished, last, n }); } return o; }
bool race_wipe(void) { if (!ready || Q.state == 1) return false; bool ok = deleteRecords(cfg.gameDir, Q.key); Q.setup(&G, cfg); return ok; }
