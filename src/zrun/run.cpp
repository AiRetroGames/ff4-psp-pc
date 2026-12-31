// (FF6 PC's copy of the shared engine, 2026-12-23: the same look and rules; NES-only parts and other games' panels left out.
//  The look is changed in A Link to the Past PC first, then here.)
// Race engine: split lists, the race clock, personal bests, run history and ghosts (see run.h).
#include "run.h"
#include "util.h"
#include <cstdio>
#include <cstring>
#include <cstdlib>
#include <ctime>
#include <algorithm>
#include <sstream>

static const double FPS = 60 / 1.001;   // the PSP

std::string RunGame::eventLabel(const std::string &ev) { for (auto &e : events()) if (e.id == ev) return e.label; return ev; }
std::string RunGame::eventPic(const std::string &ev) { for (auto &e : events()) if (e.id == ev) return e.pic; return ""; }

static std::string trimS(const std::string &s) { size_t a = s.find_first_not_of(" \t\r\n"), b = s.find_last_not_of(" \t\r\n"); return a == std::string::npos ? "" : s.substr(a, b - a + 1); }

std::vector<Split> parseSplits(RunGame *g, const std::string &text) {
    std::vector<Split> o; std::stringstream ss(text); std::string t;
    auto evs = g->events();
    while (std::getline(ss, t, ',') && o.size() < 64) {
        t = trimS(t); if (t.empty()) continue;
        Split s; size_t at = t.find('@'), eq = t.find('=');
        std::string ev = t.substr(0, std::min(at, eq)); ev = trimS(ev);
        for (auto &c : ev) c = (char)tolower((unsigned char)c);
        bool known = false; for (auto &e : evs) if (e.id == ev) { known = true; s.name = e.label; s.pic = e.pic; }
        if (!known) continue;
        s.ev = ev;
        if (eq != std::string::npos) { std::string n = t.substr(eq + 1, at != std::string::npos && at > eq ? at - eq - 1 : std::string::npos); n = trimS(n); if (!n.empty()) s.name = n.substr(0, 40); }
        if (at != std::string::npos) { std::string p = t.substr(at + 1, eq != std::string::npos && eq > at ? eq - at - 1 : std::string::npos); p = trimS(p); if (!p.empty()) s.pic = p; }
        o.push_back(s);
    }
    return o;
}
std::string splitsText(const std::vector<Split> &v) {
    std::string o;
    for (auto &s : v) { if (!o.empty()) o += ", "; o += s.ev; o += "=" + s.name; if (!s.pic.empty()) o += "@" + s.pic; }
    return o;
}
std::string catKey(RunGame *g, const std::string &catId, const std::string &custom) {
    if (catId != "custom") { auto cs = g->categories(); for (auto &c : cs) if (c.id == catId) return catId; return cs.empty() ? "any" : cs[0].id; }   // unknown: the game's first (base) category
    std::string norm; for (auto &s : parseSplits(g, custom)) { norm += s.ev + ";"; }
    char b[32]; snprintf(b, sizeof b, "custom-%08x", crc32buf((const uint8_t *)norm.data(), norm.size())); return b;
}
std::string catLabel(RunGame *g, const std::string &catId) { for (auto &c : g->categories()) if (c.id == catId) return c.label; return catId == "custom" ? "Custom" : catId; }

std::string fmtTime(int64_t ms, bool tenths) {
    if (ms < 0) return "-:--"; char b[32]; int64_t s = ms / 1000; int h = (int)(s / 3600), m = (int)(s / 60 % 60), x = (int)(s % 60);
    if (h) snprintf(b, sizeof b, "%d:%02d:%02d", h, m, x); else snprintf(b, sizeof b, "%d:%02d", m, x);
    std::string o = b; if (tenths) { o += "."; o += (char)('0' + (int)(ms / 100 % 10)); } return o;
}
std::string fmtDelta(int64_t ms) { std::string s = fmtTime(ms < 0 ? -ms : ms, true); return (ms < 0 ? "-" : "+") + s; }

// ---------------------------------------------------------------- records
static std::string recDir(const std::string &gameDir, const std::string &key) { return joinPath(joinPath(gameDir, "records"), key); }
static std::string joinT(const std::vector<int64_t> &v) { std::string o; for (size_t i = 0; i < v.size(); i++) { if (i) o += ","; o += std::to_string((long long)v[i]); } return o; }
static std::vector<int64_t> splitT(const std::string &s) { std::vector<int64_t> o; std::stringstream ss(s); std::string t; while (std::getline(ss, t, ',')) o.push_back(t.empty() ? -1 : atoll(t.c_str())); return o; }
bool Records::load(const std::string &gameDir, const std::string &k) {
    key = k; dir = recDir(gameDir, k); names.clear(); runs.clear();
    std::string t; if (!readText(joinPath(dir, "history.txt"), t)) return false;
    std::stringstream ss(t); std::string line;
    while (std::getline(ss, line)) {
        line = trimS(line); if (line.empty()) continue;
        if (line.compare(0, 8, "splits: ") == 0) { names.clear(); std::stringstream s2(line.substr(8)); std::string n; while (std::getline(s2, n, '|')) names.push_back(n); continue; }
        if (line[0] == '#') continue;
        // date;finished;rt;gt
        std::vector<std::string> f; std::stringstream s3(line); std::string x; while (std::getline(s3, x, ';')) f.push_back(x);
        if (f.size() < 4) continue;
        RunRec r; r.date = f[0]; r.finished = f[1] == "1"; r.rt = splitT(f[2]); r.gt = splitT(f[3]);
        r.rt.resize(names.size(), -1); r.gt.resize(names.size(), -1); runs.push_back(r);
    }
    return true;
}
bool Records::append(const std::string &gameDir, const RunRec &r, const std::vector<Split> &sp) {
    dir = recDir(gameDir, key); makeDirs(dir);
    std::string p = joinPath(dir, "history.txt"), t; readText(p, t);
    std::string sl = "splits: "; for (size_t i = 0; i < sp.size(); i++) { if (i) sl += "|"; std::string n = sp[i].name; for (auto &c : n) if (c == '|' || c == ';' || c == '\n') c = ' '; sl += n; }
    if (t.empty()) t = "# Race history: one run a line (date;finished;real time ms per split;game time ms per split). -1 = not reached.\r\n";
    bool same = names.size() == sp.size(); if (same) { std::string cur = "splits: "; for (size_t i = 0; i < names.size(); i++) { if (i) cur += "|"; cur += names[i]; } same = cur == sl; }
    if (!same) t += sl + "\r\n";
    t += r.date + ";" + (r.finished ? "1" : "0") + ";" + joinT(r.rt) + ";" + joinT(r.gt) + "\r\n";
    bool ok = writeText(p, t); load(gameDir, key); return ok;
}
int Records::pb(bool gt) const {
    int best = -1; for (size_t i = 0; i < runs.size(); i++) { auto &r = runs[i]; if (!r.finished) continue; auto &v = gt ? r.gt : r.rt; if (v.empty() || v.back() < 0) continue;
        if (best < 0 || v.back() < (gt ? runs[best].gt : runs[best].rt).back()) best = (int)i; }
    return best;
}
std::vector<int64_t> Records::bestSegs(bool gt) const {
    std::vector<int64_t> o(names.size(), -1);
    for (auto &r : runs) { auto &v = gt ? r.gt : r.rt; for (size_t i = 0; i < v.size() && i < o.size(); i++) { if (v[i] < 0) break; int64_t prev = i ? v[i - 1] : 0; if (prev < 0) break; int64_t s = v[i] - prev; if (o[i] < 0 || s < o[i]) o[i] = s; } }
    return o;
}
std::vector<int64_t> Records::avgSegs(bool gt) const {
    std::vector<int64_t> o(names.size(), -1); std::vector<int64_t> sum(names.size(), 0), n(names.size(), 0);
    for (auto &r : runs) { auto &v = gt ? r.gt : r.rt; for (size_t i = 0; i < v.size() && i < o.size(); i++) { if (v[i] < 0) break; int64_t prev = i ? v[i - 1] : 0; sum[i] += v[i] - prev; n[i]++; } }
    for (size_t i = 0; i < o.size(); i++) if (n[i]) o[i] = sum[i] / n[i];
    return o;
}
std::vector<std::string> recordKeys(const std::string &gameDir) {
    std::vector<std::string> o; std::string d = joinPath(gameDir, "records");
    // folders: listFiles only lists files, so look for each folder's history.txt through a list kept in records/index.txt
    std::string t; if (readText(joinPath(d, "index.txt"), t)) { std::stringstream ss(t); std::string k; while (std::getline(ss, k)) { k = trimS(k); if (!k.empty() && fileExists(joinPath(joinPath(d, k), "history.txt"))) o.push_back(k); } }
    return o;
}
static void indexAdd(const std::string &gameDir, const std::string &key) {
    std::string d = joinPath(gameDir, "records"), p = joinPath(d, "index.txt"), t; makeDirs(d); readText(p, t);
    if (("\n" + t).find("\n" + key + "\r\n") != std::string::npos || ("\n" + t).find("\n" + key + "\n") != std::string::npos) return;
    writeText(p, t + key + "\r\n");
}
bool deleteRecords(const std::string &gameDir, const std::string &key) {
    std::string d = recDir(gameDir, key); deleteFileAt(joinPath(d, "history.txt"));
    deleteFileAt(joinPath(joinPath(gameDir, "ghosts"), key + "-best.ghost")); deleteFileAt(joinPath(joinPath(gameDir, "ghosts"), key + "-last.ghost"));
    return !fileExists(joinPath(d, "history.txt"));
}

// ghost file: "ZGHOST1\n" key "\n" then frames: u16 area, u8 x, u8 y, u8 n, n x (tile, attr, dx, dy); RLE: area 0xFFFE + u16 count repeats the last frame
bool saveGhost(const std::string &path, const std::string &key, const std::vector<GhostFrame> &f) {
    std::vector<uint8_t> b; std::string h = "ZGHOST1\n" + key + "\n"; b.insert(b.end(), h.begin(), h.end());
    auto same = [](const GhostFrame &a, const GhostFrame &c) { if (a.area != c.area || a.x != c.x || a.y != c.y || a.spr.size() != c.spr.size()) return false; for (size_t i = 0; i < a.spr.size(); i++) if (memcmp(&a.spr[i], &c.spr[i], sizeof(GhostSpr))) return false; return true; };
    for (size_t i = 0; i < f.size();) {
        size_t j = i + 1; while (j < f.size() && j - i < 65535 && same(f[j], f[i])) j++;
        auto &g = f[i]; b.push_back(g.area & 255); b.push_back(g.area >> 8); b.push_back(g.x); b.push_back(g.y); b.push_back((uint8_t)std::min<size_t>(g.spr.size(), 16));
        for (size_t k = 0; k < g.spr.size() && k < 16; k++) { b.push_back(g.spr[k].tile); b.push_back(g.spr[k].attr); b.push_back((uint8_t)g.spr[k].dx); b.push_back((uint8_t)g.spr[k].dy); }
        if (j - i > 1) { size_t n = j - i - 1; b.push_back(0xFE); b.push_back(0xFF); b.push_back(n & 255); b.push_back(n >> 8); }
        i = j;
    }
    makeDirs(dirOf(path)); return writeFile(path, b.data(), b.size());
}
bool loadGhost(const std::string &path, std::vector<GhostFrame> &f) {
    f.clear(); std::vector<uint8_t> b; if (!readFile(path, b) || b.size() < 9 || memcmp(b.data(), "ZGHOST1\n", 8)) return false;
    size_t p = 8; while (p < b.size() && b[p] != '\n') p++; p++;
    while (p + 2 <= b.size()) {
        uint16_t a = b[p] | b[p + 1] << 8;
        if (a == 0xFFFE) { if (p + 4 > b.size() || f.empty()) break; size_t n = b[p + 2] | b[p + 3] << 8; GhostFrame last = f.back(); for (size_t i = 0; i < n; i++) f.push_back(last); p += 4; continue; }
        if (p + 5 > b.size()) break; GhostFrame g; g.area = a; g.x = b[p + 2]; g.y = b[p + 3]; int n = b[p + 4]; p += 5;
        if (p + n * 4 > b.size()) break;
        for (int k = 0; k < n; k++) { GhostSpr s; s.tile = b[p]; s.attr = b[p + 1]; s.dx = (int8_t)b[p + 2]; s.dy = (int8_t)b[p + 3]; g.spr.push_back(s); p += 4; }
        f.push_back(g);
    }
    return !f.empty();
}

// ---------------------------------------------------------------- the race
static std::string nowDate() { time_t t = time(NULL); struct tm *m = localtime(&t); char b[32]; strftime(b, sizeof b, "%Y-%m-%d %H:%M", m); return b; }
static std::string ghostPath(const std::string &dir, const std::string &key, const char *which) { return joinPath(joinPath(dir, "ghosts"), key + "-" + which + ".ghost"); }

void Race::setup(RunGame *game, const RaceCfg &c) {
    g = game; cfg = c; state = 0; frames = gtFrames = 0; extraSec = 0; cur = 0;
    std::string list = c.custom;
    if (c.cat != "custom") { list.clear(); auto cs = g->categories(); for (auto &k : cs) if (k.id == c.cat) list = k.splits; if (list.empty() && !cs.empty()) { cfg.cat = cs[0].id; list = cs[0].splits; } }
    splits = parseSplits(g, list);
    if (splits.empty()) { auto cs = g->categories(); if (!cs.empty()) { splits = parseSplits(g, cs[0].splits); cfg.cat = cs[0].id; } }
    key = catKey(g, cfg.cat, list) + cfg.tag; catName = cfg.cat == "custom" ? "Custom: " + std::to_string(splits.size()) + " splits" : catLabel(g, cfg.cat);
    rt.assign(splits.size(), -1); gt.assign(splits.size(), -1);
    rec.load(cfg.gameDir, key); pbIdx = rec.pb(cfg.gameTime);
    pbT.clear(); if (pbIdx >= 0 && rec.names.size() == splits.size()) pbT = cfg.gameTime ? rec.runs[pbIdx].gt : rec.runs[pbIdx].rt;
    bestSeg = rec.names.size() == splits.size() ? rec.bestSegs(cfg.gameTime) : std::vector<int64_t>(splits.size(), -1);
    ghostOk = false; ghostPlay.clear(); ghostRec.clear();
    if (cfg.ghost) { std::string gp = cfg.ghostFile.empty() ? ghostPath(cfg.gameDir, key, "best") : (cfg.ghostFile.find(':') != std::string::npos || cfg.ghostFile[0] == '/' ? cfg.ghostFile : joinPath(cfg.gameDir, cfg.ghostFile)); ghostOk = loadGhost(gp, ghostPlay); }
}
int64_t Race::realMs() const { return (int64_t)((frames / FPS + extraSec) * 1000.0); }
int64_t Race::gameMs() const { return (int64_t)(gtFrames / FPS * 1000.0); }

void Race::stop(bool save) {
    if (state != 1) { state = 0; return; }
    bool anyHeld = false; for (char h : held) anyHeld |= h != 0;
    if (anyHeld) save = false;   // a run on a file that already had split items: not a record
    if (save && cur > 0) { RunRec r; r.date = nowDate(); r.finished = false; r.rt = rt; r.gt = gt; rec.key = key; rec.append(cfg.gameDir, r, splits); indexAdd(cfg.gameDir, key); }
    if (save && !ghostRec.empty()) saveGhost(ghostPath(cfg.gameDir, key, "last"), key, ghostRec);
    state = 0;
}

void Race::frame(agnes_t *nes) {
    if (!cfg.on || !g) return;
    if (popupFrames > 0) popupFrames--;
    int fs = g->fileStarted();
    if (fs == 2 && state == 1) stop(true);   // a brand-new file during a race: that race ends (kept in the history), a new one starts
    if (fs && state != 1) {   // a new race: the clock starts as a file starts
        state = 1; frames = gtFrames = 0; extraSec = 0; cur = 0; rt.assign(splits.size(), -1); gt.assign(splits.size(), -1); held.assign(splits.size(), 0); ghostRec.clear(); newPb = false;
        popup = "GO!"; popupFrames = 90; popupKind = 0; popupDelta = 0;
    }
    if (state != 1) return;
    frames++; if (g->gameTimeTicks()) gtFrames++;
    /* Nick 2026-12-18: a file that already has a split's item (a loaded save, or a preset that starts with it) must not
     * finish that split at 0:00. Whatever holds in the race's first second is the file's own: that split gets no time,
     * is passed over, and the run is not saved as a record or ghost. */
    if (held.size() != splits.size()) held.assign(splits.size(), 0);
    bool anyHeld = false;
    if (frames <= 60) for (int k = cur; k < (int)splits.size(); k++) if (!held[k] && g->eventNow(splits[k].ev)) held[k] = 1;
    for (char h : held) anyHeld |= h != 0;
    while (cur < (int)splits.size() && (held[cur] || g->eventNow(splits[cur].ev))) {
        if (held[cur]) { cur++; if (cur == (int)splits.size()) { state = 2; endFrame = frames; popup = "FINISHED"; popupFrames = 600; popupKind = 0; popupDelta = 0; } continue; }
        rt[cur] = realMs(); gt[cur] = gameMs();
        int64_t t = mainT()[cur], seg = t - (cur ? mainT()[cur - 1] : 0);
        popup = splits[cur].name; popupFrames = 180; popupKind = 0; popupDelta = 0;
        if (cur < (int)pbT.size() && pbT[cur] >= 0) { popupDelta = t - pbT[cur]; popupKind = popupDelta < 0 ? 1 : 2; }
        if (cur < (int)bestSeg.size() && (bestSeg[cur] < 0 || seg < bestSeg[cur])) { if (bestSeg[cur] >= 0) popupKind = 3; }
        cur++;
        if (cur == (int)splits.size()) {   // finished
            state = 2; endFrame = frames;
            if (anyHeld) { popup = "FINISHED"; popupFrames = 600; popupKind = 0; popupDelta = 0; break; }   // not a whole run: not saved
            RunRec r; r.date = nowDate(); r.finished = true; r.rt = rt; r.gt = gt; rec.key = key;
            int64_t fin = mainT().back(); newPb = pbT.empty() || pbT.back() < 0 || fin < pbT.back();
            rec.append(cfg.gameDir, r, splits); indexAdd(cfg.gameDir, key);
            saveGhost(ghostPath(cfg.gameDir, key, "last"), key, ghostRec);
            if (newPb) saveGhost(ghostPath(cfg.gameDir, key, "best"), key, ghostRec);
            popup = newPb ? "NEW PERSONAL BEST!" : "FINISHED"; popupFrames = 600; popupKind = newPb ? 3 : 0; popupDelta = pbT.empty() || pbT.back() < 0 ? 0 : fin - pbT.back();
            pbIdx = rec.pb(cfg.gameTime);
            break;
        }
    }
}

// a run that goes on at the next start: one text file
bool Race::keep(const std::string &path) const {
    std::string s = "run 1\nkey " + key + "\nstate " + std::to_string(state) + "\nframes " + std::to_string(frames) + "\ngame " + std::to_string(gtFrames) + "\nextra " + std::to_string(extraSec)
        + "\ncur " + std::to_string(cur) + "\nrt " + joinT(rt) + "\ngt " + joinT(gt) + "\nheld ";
    for (char h : held) s += h ? '1' : '0';
    std::string g2; if (g) g->saveRun(g2);
    return writeText(path, s + "\nown " + g2 + "\n");
}
bool Race::resume(const std::string &path) {
    std::string t; if (!readText(path, t)) return false;
    std::map<std::string, std::string> v; std::stringstream ss(t); std::string l;
    while (std::getline(ss, l)) { l = trimS(l); size_t p = l.find(' '); if (p != std::string::npos) v[l.substr(0, p)] = l.substr(p + 1); }
    if (g) g->loadRun(v["own"]);   // what the game file counts goes on without a race too
    if (v["run"] != "1" || v["key"] != key || v["state"] != "1") return false;
    std::vector<int64_t> a = splitT(v["rt"]), b = splitT(v["gt"]); size_t n = splits.size();
    if (a.size() != n || b.size() != n || v["held"].size() != n) return false;
    rt = a; gt = b; held.assign(n, 0); for (size_t i = 0; i < n; i++) held[i] = v["held"][i] == '1';
    frames = strtoull(v["frames"].c_str(), nullptr, 10); gtFrames = strtoull(v["game"].c_str(), nullptr, 10); extraSec = atof(v["extra"].c_str()); cur = std::max(0, std::min((int)n, atoi(v["cur"].c_str())));
    state = 1;
    return true;
}
