// (FF6 PC's copy of the shared engine, 2026-12-23: the same look and rules; NES-only parts and other games' panels left out.
//  The look is changed in A Link to the Past PC first, then here.)
// Race timer, splits, personal bests, run history, ghost, tracker panels, screen layouts and video recording.
// Game-agnostic (shared by Zelda 1 PC and Zelda II PC): a game file (game_z1.cpp / game_z2.cpp) says which events
// the game has (read from RAM), its categories, what the tracker shows and how its pictures are drawn
// from the player's own ROM at run time. Nothing here holds game graphics or data.
#pragma once
#include <string>
#include <vector>
#include <map>
#include <cstdint>
// The running machine as the race layer sees it
struct View { const uint8_t *ram = nullptr, *vram = nullptr; const uint16_t *cgram = nullptr; };
typedef View agnes_t;

struct Img { int w = 0, h = 0; std::vector<uint32_t> px; bool ok() const { return w > 0; } Img() {} Img(int W, int H) : w(W), h(H), px((size_t)W * H, 0) {} };  // ARGB, alpha 0 = see-through
typedef std::map<std::string, Img> PicMap;

struct EventDef { std::string id, label, pic, group; };      // id as used in split lists ("item:bow"), group for the split builder
struct CatDef { std::string id, label, splits, help; };       // splits = a split list (the same text as CustomSplits)
struct Split { std::string ev, name, pic, tag; };   // tag: letters shown when there is no picture (a Zelda Universe split of another game: Z1 / Z2 / Z3)

struct GhostSpr { uint8_t tile = 0, attr = 0; int8_t dx = 0, dy = 0; };
struct GhostFrame { uint16_t area = 0xFFFF; uint8_t x = 0, y = 0; std::vector<GhostSpr> spr; };   // area 0xFFFF = Link not on screen

struct TrackItem { std::string pic, label; bool have = false; int count = -1; };
struct TrackStat { std::string label, value; };
struct TrackBar { std::string pic, label; int value = 0, max = 0; };   // Final Fight: somebody's life
struct TrackerData { std::vector<TrackBar> bars; std::string barsTitle, barsSum; std::vector<TrackItem> items, big; std::string bigLabel; std::vector<TrackStat> stats; int hearts = 0, heartsMax = 0; bool onlyStats = false;
    // Zelda 1 slim panel (A2, Nick 2026-12-19): the 8 B items in the subscreen's order, the selected one, the Triforce piece
    // bits of levels 1-8, Ganon beaten, heart containers found / in the game
    std::vector<TrackItem> bItems; int bSel = -1, triBits = -1, heartsFound = -1, heartsTotal = 0; bool ganon = false; };   // hearts counted in halves; onlyStats: the stat lines are just `stats` (no ITEMS / HEARTS lines)

struct MapView { Img img; std::string title; int lx = -1, ly = -1; };   // a map picture with Link's spot on it

class RunGame {
public:
    virtual ~RunGame() {}
    virtual const char *key() = 0;                                   // "z1" / "z2"
    virtual std::vector<EventDef> events() = 0;                      // everything a split can wait for
    virtual std::vector<CatDef> categories() = 0;                    // the ready-made runs (custom is added by the engine)
    virtual void frame(agnes_t *nes, const uint32_t *screen) = 0;    // after every emulated frame (screen = the 256x240 picture, may be null)
    virtual void forget() = 0;                                       // reset / state loaded: no edges from the jump
    virtual int fileStarted() = 0;                                   // a save file started playing this frame: 1 = an old file, 2 = a brand-new file (starts a race)
    virtual bool inGame() = 0;                                       // a file is being played
    virtual bool gameTimeTicks() = 0;                                // this frame counts as game time
    virtual bool eventNow(const std::string &ev) = 0;                // the split event happened this frame (or holds now, for "have it" events)
    virtual void tracker(TrackerData &t) = 0;
    virtual bool ghostNow(agnes_t *nes, GhostFrame &g) = 0;          // where Link is and how he looks this frame
    virtual void drawGhost(agnes_t *nes, const GhostFrame &g, uint32_t *screen, int alpha) = 0;   // draws a ghost on the 256x240 picture when it is in the same place
    virtual void mapView(MapView &m, const GhostFrame *ghost, int *gx, int *gy) = 0;             // the map panel (ghost spot too)
    virtual void makePics(agnes_t *nes, PicMap &pics) {}             // (Zelda 1 PC: boots a copy; z1port draws them live, see livePics)
    virtual bool livePics(agnes_t *nes, PicMap &pics) { return false; }   // pictures from the running game (true = something new)
    virtual void setRom(const std::vector<uint8_t> &rom) {}           // the ROM being played (pictures read its tables)
    virtual std::string shortName(const std::string &ev) { return ""; }   // six letters for the slim strip ("" = made from the name)
    virtual std::string place() { return "ADVENTURE"; }             // the second line when the timer is off
    virtual const char *title() = 0;                                 // the first line of the big tracker
    virtual bool glyph(char c, uint8_t out[64]) = 0;                 // a letter or digit in the game's own font, 8 x 8 (0 none, 1 shade, 2 face)
    virtual void saveRun(std::string &o) = 0;                        // what the game file must remember of a run that goes on at the next start
    virtual void loadRun(const std::string &s) = 0;
    virtual std::string eventLabel(const std::string &ev);           // a friendly name for any event id
    virtual std::string eventPic(const std::string &ev);
};
RunGame *makeRunGame();   // from the game file

// split lists: "ev=Name@pic, ev, ..." (up to 24)
std::vector<Split> parseSplits(RunGame *g, const std::string &text);
std::string splitsText(const std::vector<Split> &v);
std::string catKey(RunGame *g, const std::string &catId, const std::string &custom);   // folder name for its records
std::string catLabel(RunGame *g, const std::string &catId);
std::string fmtTime(int64_t ms, bool tenths = true);   // 1:02:03.4
std::string fmtDelta(int64_t ms);                      // +0:05.1 / -1:02.0

// ---------------------------------------------------------------- records (game folder: records/<key>/history.txt, ghosts/<key>-best.ghost)
struct RunRec { std::string date; bool finished = false; std::vector<int64_t> rt, gt; };   // cumulative ms per split, -1 = not reached
struct Records {
    std::string key, dir; std::vector<std::string> names; std::vector<RunRec> runs;
    bool load(const std::string &gameDir, const std::string &key);
    bool append(const std::string &gameDir, const RunRec &r, const std::vector<Split> &sp);
    int pb(bool gt) const;                                       // index of the personal best (finished, fastest), -1 none
    std::vector<int64_t> bestSegs(bool gt) const;                // best time ever for each split's segment (-1 none)
    std::vector<int64_t> avgSegs(bool gt) const;
};
std::vector<std::string> recordKeys(const std::string &gameDir);  // every records/<key> folder
bool deleteRecords(const std::string &gameDir, const std::string &key);

bool saveGhost(const std::string &path, const std::string &key, const std::vector<GhostFrame> &f);
bool loadGhost(const std::string &path, std::vector<GhostFrame> &f);

// ---------------------------------------------------------------- the race
struct RaceCfg { bool on = false, gameTime = false, ghost = false, locked = false; std::string cat = "any", custom, ghostFile, gameDir, tag; };
struct Race {
    RunGame *g = nullptr; RaceCfg cfg; std::vector<Split> splits; std::string key, catName;
    int state = 0;                       // 0 waiting for a new file, 1 running, 2 finished
    uint64_t frames = 0, gtFrames = 0; double extraSec = 0;   // real time = frames + paused time
    int cur = 0; std::vector<int64_t> rt, gt;
    std::vector<char> held;              // splits the file already had when the race started (no time; the run is not saved)
    Records rec; int pbIdx = -1; std::vector<int64_t> pbT, bestSeg;
    std::vector<GhostFrame> ghostRec, ghostPlay; bool ghostOk = false;
    std::string popup; int popupFrames = 0; int64_t popupDelta = 0; int popupKind = 0;   // kind 0 normal, 1 ahead, 2 behind, 3 gold
    bool newPb = false; uint64_t endFrame = 0;
    int64_t msOverride = -1;             // the Zelda Universe run's clock (universeRace), -1 = this race's own
    void setup(RunGame *game, const RaceCfg &c);
    void frame(agnes_t *nes);            // after each emulated frame
    void wall(double sec) { if (state == 1) extraSec += sec; }
    bool keep(const std::string &path) const;   // the run as a file, to go on with at the next start
    bool resume(const std::string &path);
    void stop(bool save);                // quit / reset: keeps an unfinished run in the history
    int64_t realMs() const; int64_t gameMs() const; int64_t mainMs() const { return msOverride >= 0 ? msOverride : cfg.gameTime ? gameMs() : realMs(); }
    const std::vector<int64_t> &mainT() const { return cfg.gameTime ? gt : rt; }
    bool running() const { return state == 1; }
    bool blocksHelp() const { return cfg.on && state == 1; }   // rewind, fast forward and loading states are off in a race
};

// ---------------------------------------------------------------- the screen: game + side panels on one picture (also what F12 records)
struct Canvas {
    int w = 0, h = 0; std::vector<uint32_t> px;
    void size(int W, int H) { if (W != w || H != h) { w = W; h = H; px.assign((size_t)W * H, 0xFF000000u); } }
    void fill(int x, int y, int W, int H, uint32_t c);
    void blend(int x, int y, int W, int H, uint32_t c, int a);
    void frame(int x, int y, int W, int H, uint32_t c, int t = 1);
    void img(const Img &im, int x, int y, int scale, int alpha = 255, bool gray = false);
    void imgFit(const Img &im, int x, int y, int W, int H, int alpha = 255, bool gray = false);
};
struct LayoutIn {
    const uint32_t *game = nullptr; int srcW = 256, srcH = 224, k = 1;   // the game's picture, k times srcW x srcH
    std::string layout = "0"; Race *race = nullptr; RunGame *g = nullptr; PicMap *pics = nullptr; agnes_t *nes = nullptr;
    std::string msg; int scale = 3, part = 0;   // part: 0 everything, 1 only the game's state, 2 only the race
};
void drawLayout(Canvas &cv, const LayoutIn &in);
int layoutWidth(const std::string &layout, int visH, int scale, int *gameX, int *gameW, int srcW);
void drawPanel(Canvas &cv, const LayoutIn &in, int w, int hh, bool left);   // only the strip, w x hh game pixels, in.scale times larger
bool drawBadge(Canvas &cv, const LayoutIn &in, bool panel);   // the clock and the split's name as a small picture
const char *nextLayout(const std::string &cur);
