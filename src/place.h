// What stands up, what is ground and what is water on every tile of a place, read from the file of the place that the game has in memory.
// Needs ram(address, size) from whoever includes it.
#pragma once
enum { GROUND = 0, SOLID, WATER, ACTOR, BOX, FAR, FLYER };
static uint32_t rd32(uint32_t a) { uint8_t *p = ram(a, 4); uint32_t v = 0; if (p) memcpy(&v, p, 4); return v; }
static bool heroAt(int &x, int &y, int *fx = nullptr, int *fy = nullptr) {   // the hero's square, and the exact spot in dots. The After Years keeps it somewhere else than the other two
	const int16_t *q = (const int16_t *)ram(0x08C4F5F8, 4), *t = (const int16_t *)ram(0x08C4E5BC, 16); x = q[0]; y = q[1]; if (fx) { *fx = x * 32; *fy = y * 32; } if (x || y) return true;
	int32_t ex, ey; memcpy(&ex, t, 4); memcpy(&ey, t + 2, 4); x = t[6]; y = t[7]; if ((x || y) && x >= 0 && y >= 0 && x < 1024 && y < 1024 && abs(ex - x * 32) <= 32 && abs(ey - y * 32) <= 32) { if (fx) { *fx = ex; *fy = ey; } return true; }
	x = y = -1; return false; }
struct Entry { std::string name; uint32_t at, size; };
struct Map { std::string name; const uint16_t *cell[2]; const uint8_t *hit; int w, h; bool sun; };
struct Sheet { std::string name; uint32_t tex; int bank; bool world; std::vector<uint8_t> kind; };   // kind: what each dot of the sheet is, where that doesn't depend on the map
struct File { uint32_t base; int n; uint32_t at, tex; std::string name; };
struct Place { std::vector<File> files; std::vector<Entry> e; std::vector<Map> maps; std::vector<Sheet> sheets; int known = -1; std::string set; };   // known: the map the sheets' kinds were worked out for
static Place P;
static bool starts(const std::string &s, const char *q) { return s.compare(0, strlen(q), q) == 0; }
static bool has(const std::string &s, const char *q) { return s.find(q) != std::string::npos; }
// Under the open sky, by the map's own name. The game's night versions (their names start with d), the world below, the Moon, the Lunar Ruins and the challenge dungeons keep their own light
static bool outdoors(const std::string &n) {
	static const char *in[] = { "town_baron", "town_mist", "town_kaipo", "town_agart", "town_mythril", "town_mysidia", "town_troia", "town_chocobo", "town_lodestone", "town_underground_waterway", "town_sougen", "town_ta_event",
		"castle1_baron", "castle1_damcyan", "castle1_eblan", "castle1_fabul", "castle1_troia", "castle1_ta_", "mountain_mist", "mountain_mount_", "mountain_new_entrance", "ship_adamant_forest", "ship_ta_ship", "ship_fabul", "ship_redwing_", "ship_falcon_03", "ship_falcon_04", "ship_falcon_06", "ship_falcon_10", "ship_falcon_14", "wm_earth" };
	static const char *out[] = { "ship_adamant_forest_01", "ship_ta_ship_07", "ship_redwing_01", "ship_redwing_08", "ship_redwing_11" };   // below deck, or up in the air
	for (auto o : out) if (starts(n, o)) return false; for (auto i : in) if (starts(n, i)) return true; return false; }
static int bankOf(const std::string &n) { return has(n, "_base") ? 0 : has(n, "_var") ? 1 : has(n, "_anm") ? 2 : 3; }
static bool bluish(const uint8_t *c) { return c[2] + 12 >= c[1] && c[2] > c[0] + 14 && c[1] > c[0] + 8; }
static const uint8_t *sheetPix(const Sheet &s, const uint8_t **pal) { uint8_t *t = ram(s.tex - 64, 64 + 512 * 512 + 1024); if (!t) return nullptr; *pal = t + 64 + 512 * 512; return t + 64; }
static int swiz(int x, int y, int stride) { return ((y >> 3) * (stride >> 4) + (x >> 4)) * 128 + (y & 7) * 16 + (x & 15); }
static void worldSheets(const std::string &set) {   // on a world map: the colors that are common on flat land are ground, the rest of a forest, a mountain or a town stands up
	const uint8_t *flag = nullptr; for (auto &e : P.e) if (e.name == set + "_flag00.bin" && e.size >= 768) { flag = ram(e.at, 768); break; } if (!flag) return;
	std::vector<float> g(4096), s(4096); float ng = 1, ns = 1; auto q = [](const uint8_t *c) { return c[0] >> 4 << 8 | c[1] >> 4 << 4 | c[2] >> 4; };
	for (int pass = 0; pass < 2; pass++) for (auto &h : P.sheets) { if (!starts(h.name, (set + "_").c_str())) continue; const uint8_t *pal, *px = sheetPix(h, &pal); if (!px) continue; if (pass) h.kind.assign(512 * 512, 0);
		for (int y = 0; y < 512; y++) for (int x = 0; x < 512; x++) { const uint8_t *c = pal + px[swiz(x, y, 512)] * 4; if (c[3] < 32) continue; int f = h.bank < 3 ? flag[h.bank * 256 + (y >> 5) * 16 + (x >> 5)] : 5; bool up = f == 1 || f == 4 || f == 5 || f == 6 || f == 7 || f == 11, wet = c[2] > c[0] + 40 && c[2] > c[1] + 14;
			if (!pass) { if (up) { s[q(c)]++; ns++; } else if (f < 4) { g[q(c)]++; ng++; } } else h.kind[y * 512 + x] = wet && h.bank == 2 ? WATER : up && g[q(c)] / ng < .45f * s[q(c)] / ns ? SOLID : GROUND; }
		if (pass) for (int T = 0; T < 256; T++) { int X = T % 16 * 32, Y = T / 16 * 32, q[33][33] = {}; for (int y = 0; y < 32; y++) for (int x = 0; x < 32; x++) q[y + 1][x + 1] = (h.kind[(Y + y) * 512 + X + x] == SOLID) + q[y][x + 1] + q[y + 1][x] - q[y][x];
			for (int y = 0; y < 32; y++) for (int x = 0; x < 32; x++) { uint8_t &r = h.kind[(Y + y) * 512 + X + x]; if (r == WATER) continue; int x0 = std::max(0, x - 2), y0 = std::max(0, y - 2), x1 = std::min(32, x + 3), y1 = std::min(32, y + 3), n = q[y1][x1] - q[y0][x1] - q[y1][x0] + q[y0][x0]; r = n * 2 > (x1 - x0) * (y1 - y0) ? SOLID : GROUND; } } } }
static bool findPlace(uint32_t tex) {   // from the address of a tile sheet back to the list of names. The After Years has its world in two files, so there can be more than one
	const uint32_t low = std::max(0x08800010u, tex - 0x1400000), want = tex - 64; const uint8_t *all = ram(low, tex - low); if (!all) return false;
	for (uint32_t a = want - 16; a > low; a -= 16) { uint32_t got; memcpy(&got, all + (a - low) + 4, 4); if (got != want) continue; uint8_t *p = ram(a, 64); if (!p || memcmp(p + 16 + strnlen((char *)p + 16, 44) - 4, ".tm2", 4)) continue; uint32_t idx = rd32(a + 12); if (idx > 200) continue; uint32_t base = a - 64 * idx; int n = rd32(base) & 0xFFFF; if (rd32(base + 12) != 0 || n <= (int)idx || n > 200) continue;
		if (P.files.size() > 3) P = Place(); P.known = -1; size_t e0 = P.e.size(), s0 = P.sheets.size(); for (int k = 0; k < n; k++) { uint8_t *r = ram(base + 64 * k, 64); if (!r) return false; Entry e; e.name.assign((char *)r + 16, strnlen((char *)r + 16, 47)); for (char &c : e.name) c = (char)tolower(c); e.at = rd32(base + 64 * k + 4); e.size = rd32(base + 64 * k + 8); if (!ram(e.at, 16)) e.size = 0; P.e.push_back(e); }
		P.files.push_back({ base, n, P.e[e0].at, tex, P.e[e0].name });
		for (size_t k = e0; k < P.e.size(); k++) if (const Entry &e = P.e[k]; e.size == 263232 && (starts(e.name, "wm_") || has(e.name, "_base") || has(e.name, "_var") || has(e.name, "_anm")) && has(e.name, ".tm2") && !has(e.name, "_bg.")) { Sheet s; s.name = e.name; s.tex = e.at + 64; s.bank = bankOf(e.name); s.world = starts(e.name, "wm_"); P.sheets.push_back(s); }
		for (size_t k = e0; k < P.e.size(); k++) if (const Entry e = P.e[k]; has(e.name, ".cn2") && !starts(e.name, "wm_") && !has(e.name, "_bg.") && e.size > 8) { uint8_t *d = ram(e.at, e.size); if (!d) continue; Map m; m.name = e.name.substr(0, e.name.size() - 4); m.w = d[0] | d[1] << 8; m.h = d[2] | d[3] << 8; if (m.w < 1 || m.h < 1 || m.w > 256 || m.h > 256 || 4u + m.w * m.h * 4 > e.size) continue;
			m.cell[0] = (const uint16_t *)(d + 4); m.cell[1] = m.cell[0] + m.w * m.h; m.hit = nullptr; m.sun = outdoors(m.name); for (auto &h : P.e) if (h.name == m.name + "_hit.cns" && h.size >= (uint32_t)(m.w * m.h)) m.hit = ram(h.at, m.w * m.h);
			P.maps.push_back(m); }
		for (size_t k = s0; k < P.sheets.size(); k++) if (P.sheets[k].world && P.sheets[k].kind.empty()) worldSheets(P.sheets[k].name.substr(0, P.sheets[k].name.rfind('_'))); return true; }
	return false; }
// Five tile sets looked through by eye, because castles, their towers and rows of trees can't be told apart by walls and colors alone, and some places come without walls. Our own notes:
// which tiles lie flat, which are part flat (told by their colors), and which are the foot of a tree. The round feet of the towers have the same numbers in every castle. All the others stand up. In the last quarter, the moving tiles, it is the other way round: up = what stands up there
struct Notes { const char *set, *flat, *part, *foot, *up; };
static const Notes *notesOf(const std::string &set) {
	static const Notes n[] = {
		{ "castle1_a", "1-9 17-19 74-78 127 136-140 145 147-148 150-154 160-161 178-179 185-188 208-215 224 226-232 241-249 257-259 282 307-312 321-322 337-338 353-355 358 378-380 417 432", "349 454-456", "143 146 149 173 207 218 223 225 238-239 250", "624-720" },
		{ "castle1_b", "9-11 74-78 104 136 257-259 275 281-282 290-291 306-312 321-322 337-338 353-354", "1-8 327-330", "", "624-720" },
		{ "castle1_c", "9 13-14 72-78 136-140 150-154 168-170 185-186 214-218 224 230-235 250 258-259 282 290-291 306 308-311 321-322 337-338 353-355 378-380 392 417 432-434 445-447", "85-86", "", "640-720" },
		{ "town_a", "2-7 10-14 17 20-21 26-28 48 51 64-65 70 80 82 86-88 96-97 101 103 119-123 125-126 133-134 139-141 146-147 153-154 257-264 271 273-276 278-280 291-298 307-308 311 332-333 401-404 417-418 420-421 423-426 433-435 438 440-442 449 456-458 464 471-473 480-485 495-501 505-506", "15-16 29 56 59 63 89-90 155 158-159 213 281-283 285 331 486-487 502-503 612", "24-25 71 462-463 493-494", "512 640 728 764" },
		{ "town_b", "2-7 10-14 17 20-21 26-28 85-88 101 103 117-118 120 122-125 140-142 240-244 246-253 262 274 277-278 293-294 298 303 312-319 332 334 424-426 440-442 456-458 480-485 496-501 506", "16 29 180-181 198", "24-25 462-463 493-494", "" } };
	for (auto &q : n) if (set == q.set) return &q; return nullptr; }
static bool listed(const char *q, int v) { while (*q) { char *e; int a = (int)strtol(q, &e, 10), b = a; if (*e == '-') b = (int)strtol(e + 1, &e, 10); if (v >= a && v <= b) return true; q = *e ? e + 1 : e; } return false; }
static void notedSheets(const Map &m, const std::string &fam, const Notes &N) {
	enum { FLAT, UP, PART, FOOT, ROUND }; uint8_t cls[768], used[768] = { 0 }; for (int v = 0; v < 768; v++) { int w = v < 512 ? v : v & ~3; cls[v] = fam[0] == 'c' && listed("32-33 155-156 416 532 536", w) ? ROUND : listed(N.part, w) ? PART : listed(N.foot, w) ? FOOT : (w < 512 ? !listed(N.flat, w) : listed(N.up, w)) ? UP : FLAT; }   // moving tiles come in fours
	for (int i = 0; i < m.w * m.h * 2; i++) if (int v = m.cell[0][i] & 0x3FF; v && v < 768) used[v] = 1;
	std::vector<float> g(4096), u(4096), c(4096); auto rgb = [](const uint8_t *c) { return c[0] >> 4 << 8 | c[1] >> 4 << 4 | c[2] >> 4; };
	for (int pass = 0; pass < 2; pass++) for (auto &h : P.sheets) { if (!starts(h.name, (fam + "_").c_str()) || h.bank > 2) continue; const uint8_t *pal, *px = sheetPix(h, &pal); if (!px) continue; if (pass) h.kind.assign(512 * 512, 0);
		for (int t = 0; t < 256; t++) { int v = h.bank * 256 + t, X = t % 16 * 32, Y = t / 16 * 32; auto at = [&](int x, int y) { return pal + px[swiz(X + x, Y + y, 512)] * 4; };
			if (!pass) { if (!used[v]) continue; float n = 1; std::fill(c.begin(), c.end(), 0.f); for (int y = 0; y < 32; y++) for (int x = 0; x < 32; x++) { const uint8_t *q = at(x, y); if (q[3] >= 32 && !(h.bank == 2 && bluish(q))) { c[rgb(q)]++; n++; } } if (n < 200) continue; auto &to = cls[v] == FLAT ? g : u; for (int i = 0; i < 4096; i++) to[i] = std::max(to[i], c[i] / n); continue; }
			if (!used[v] && h.bank != 2) continue; bool wet = false; float side = v == 33 || v == 156 || v == 416 || (v & ~3) == 536 ? 0 : 31; int up[33][33] = {}, all[33][33] = {}, blue[33][33] = {};
			for (int y = 0; y < 32; y++) for (int x = 0; x < 32; x++) { const uint8_t *q = at(x, y); bool full = q[3] >= 32, b = full && h.bank == 2 && bluish(q); wet |= b; bool r = full && !b && (cls[v] == UP || (cls[v] == PART && u[rgb(q)] >= g[rgb(q)]) || (cls[v] == ROUND && y < 8 + 20 * std::sqrt(std::max(0.f, 1 - (side - x) * (side - x) / 1024.f))) || (cls[v] == FOOT && y < 27 - (x - 16) * (x - 16) / 22)); auto add = [&](int (*s)[33], int k) { s[y + 1][x + 1] = k + s[y][x + 1] + s[y + 1][x] - s[y][x]; }; add(up, r); add(all, full); add(blue, b); h.kind[(Y + y) * 512 + X + x] = r ? SOLID : GROUND; }
			if (cls[v] != PART && !wet) continue; auto sum = [](int (*s)[33], int x, int y, int d) { int x0 = std::max(0, x - d), y0 = std::max(0, y - d), x1 = std::min(32, x + d + 1), y1 = std::min(32, y + d + 1); return s[y1][x1] - s[y0][x1] - s[y1][x0] + s[y0][x0]; };
			for (int y = 0; y < 32; y++) for (int x = 0; x < 32; x++) { int a = sum(all, x, y, 3), b = sum(blue, x, y, 3), r = sum(up, x, y, 3); h.kind[(Y + y) * 512 + X + x] = b * 5 > a * 2 ? WATER : r * 2 > a ? SOLID : GROUND; } } } }
// In a town: squares that can be reached on foot are ground, and so is every tile that is common there. Tiles nobody ever walks on stand up, except for their dots in the colors of the ground
static void townSheets(int mi, const std::string &fam) {   // fam: the tile set it is drawn with, like town_a
	const Map &m = P.maps[mi]; P.known = mi; P.set = fam;
	if (const Notes *N = notesOf(fam)) { notedSheets(m, fam, *N); return; }
	if (!m.hit) {   // places that are only seen in story scenes have no walls: only the water is told apart there
		for (auto &h : P.sheets) { if (!starts(h.name, (fam + "_").c_str()) || h.bank > 2) continue; const uint8_t *pal, *px = sheetPix(h, &pal); if (!px) continue; h.kind.assign(512 * 512, 0); if (h.bank == 2) for (int y = 0; y < 512; y++) for (int x = 0; x < 512; x++) { const uint8_t *c = pal + px[swiz(x, y, 512)] * 4; if (c[3] >= 32 && bluish(c)) h.kind[y * 512 + x] = WATER; } } return; } int n = m.w * m.h; std::vector<uint8_t> in(n); std::vector<int> q; auto free = [&](int i) { int h = m.hit[i]; return !((h & 1) && (h & 0xF0) != 0x10); };
	// doors and ways out are borders (behind a way out is only scenery). Of the pieces of land that are left, those with two different doors count, the one with the most, and the one the hero is on
	auto open = [&](int i) { return free(i) && !(m.hit[i] & 0x40); }; std::vector<int> part(n, -1); std::vector<uint64_t> doors; std::vector<int> big; int hx, hy, hero = -1; heroAt(hx, hy);
	for (int s0 = 0; s0 < n; s0++) { if (part[s0] >= 0 || !open(s0)) continue; int id = (int)doors.size(); doors.push_back(0); q.assign(1, s0); part[s0] = id;
		for (size_t k = 0; k < q.size(); k++) { int i = q[k], x = i % m.w, y = i / m.w; const int nx[] = { x - 1, x + 1, x, x }, ny[] = { y, y, y - 1, y + 1 }; for (int d = 0; d < 4; d++) { if (nx[d] < 0 || ny[d] < 0 || nx[d] >= m.w || ny[d] >= m.h) continue; int t = ny[d] * m.w + nx[d]; if (m.hit[t] & 0x40) doors[id] |= 1ull << (m.hit[t] & 63); else if (part[t] < 0 && open(t)) { part[t] = id; q.push_back(t); } } } big.push_back((int)q.size()); }
	int best = -1; auto cnt = [&](int i) { return __builtin_popcountll(doors[i]) * 100000 + big[i]; }; for (int i = 0; i < (int)doors.size(); i++) if (best < 0 || cnt(i) > cnt(best)) best = i;
	if (hx >= 0 && hy >= 0 && hx < m.w && hy < m.h) hero = part[hy * m.w + hx]; for (int i = 0; i < n; i++) in[i] = part[i] >= 0 && (part[i] == best || part[i] == hero || __builtin_popcountll(doors[part[i]]) > 1);
	
	std::vector<uint8_t> rim(doors.size()); for (int i = 0; i < n; i++) if (part[i] >= 0 && (i % m.w == 0 || i % m.w == m.w - 1 || i < m.w || i >= n - m.w)) rim[part[i]] = 1;
	std::vector<int> al(768), wk(768), bl(768), top(768); for (int L = 0; L < 2; L++) for (int i = 0; i < n; i++) { int v = m.cell[L][i] & 0x3FF; if (v && v < 768) { al[v]++; top[v] += L; bl[v] += !free(i) || (part[i] >= 0 && !in[i] && !rim[part[i]]);   // blocked, or an island nobody gets to, like the middle of a roof
		 if (in[i] && !(L == 0 && (m.cell[1][i] & 0x3FF))) wk[v]++; } }
	enum { FLAT, MIXED }; uint8_t cls[768]; for (int v = 0; v < 768; v++) cls[v] = wk[v] * 5 >= al[v] && wk[v] ? FLAT : MIXED;
	auto rgb = [](const uint8_t *c) { return c[0] >> 4 << 8 | c[1] >> 4 << 4 | c[2] >> 4; }; struct Hist { std::vector<float> c; float n; std::vector<std::pair<int, float>> has; }; std::vector<Hist> hist(768); std::vector<int> flat; std::vector<float> g(4096);
	for (auto &h : P.sheets) { if (!starts(h.name, (fam + "_").c_str()) || h.bank > 2) continue; const uint8_t *pal, *px = sheetPix(h, &pal); if (!px) continue; for (int t = 0; t < 256; t++) { int v = h.bank * 256 + t; if (!al[v]) continue; Hist &q = hist[v]; q.c.assign(4096, 0); q.n = 1; for (int y = 0; y < 32; y++) for (int x = 0; x < 32; x++) { const uint8_t *c = pal + px[swiz(t % 16 * 32 + x, t / 16 * 32 + y, 512)] * 4; if (c[3] >= 32 && !(h.bank == 2 && bluish(c))) { q.c[rgb(c)]++; q.n++; } } for (int i = 0; i < 4096; i++) if (q.c[i] > 0) q.has.push_back({ i, q.c[i] / q.n }); if (cls[v] == FLAT && q.n > 200) flat.push_back(v); } }
	for (int v : flat) for (auto &c : hist[v].has) g[c.first] = std::max(g[c.first], c.second);   // how common a color is on the ground it is most common on
	float like[768] = { 0 }; for (int v = 0; v < 768; v++) if (al[v] && hist[v].n > 1 && cls[v] == MIXED) { for (int f : flat) { float a = 0; auto x = hist[v].has.begin(), xe = hist[v].has.end(); auto y = hist[f].has.begin(), ye = hist[f].has.end(); while (x != xe && y != ye) { if (x->first < y->first) ++x; else if (y->first < x->first) ++y; else { a += std::min(x->second, y->second); ++x; ++y; } } like[v] = std::max(like[v], a); } if (hist[v].n > 900 && like[v] > (bl[v] * 2 > al[v] ? .88f : top[v] * 2 > al[v] ? .86f : .70f)) cls[v] = FLAT; }
	std::vector<float> u(4096); for (int v = 0; v < 768; v++) if (al[v] && hist[v].n > 1 && cls[v] == MIXED) for (auto &c : hist[v].has) u[c.first] = std::max(u[c.first], c.second);
	for (auto &h : P.sheets) { if (!starts(h.name, (fam + "_").c_str()) || h.bank > 2) continue; const uint8_t *pal, *px = sheetPix(h, &pal); if (!px) continue; h.kind.assign(512 * 512, 0);
		for (int t = 0; t < 256; t++) { int v = h.bank * 256 + t; if (!al[v] && h.bank != 2) continue; int X = t % 16 * 32, Y = t / 16 * 32; uint8_t k[32][32];
			for (int y = 0; y < 32; y++) for (int x = 0; x < 32; x++) { const uint8_t *c = pal + px[swiz(X + x, Y + y, 512)] * 4; k[y][x] = 0; if (c[3] < 32) continue; bool wet = h.bank == 2 && bluish(c); k[y][x] = wet ? WATER : cls[v] == FLAT ? GROUND : like[v] > .22f && g[rgb(c)] > 1.0f * u[rgb(c)] ? GROUND : SOLID; }
			int sw[33][33] = {}, so[33][33] = {}, sa[33][33] = {}; for (int y = 0; y < 32; y++) for (int x = 0; x < 32; x++) { bool full = pal[px[swiz(X + x, Y + y, 512)] * 4 + 3] >= 32; auto add = [&](int (*q)[33], int v) { q[y + 1][x + 1] = v + q[y][x + 1] + q[y + 1][x] - q[y][x]; }; add(sw, k[y][x] == WATER); add(so, full && k[y][x] == SOLID); add(sa, full); }
			auto sum = [](int (*q)[33], int x, int y, int d) { int x0 = std::max(0, x - d), y0 = std::max(0, y - d), x1 = std::min(32, x + d + 1), y1 = std::min(32, y + d + 1); return q[y1][x1] - q[y0][x1] - q[y1][x0] + q[y0][x0]; };
			for (int y = 0; y < 32; y++) for (int x = 0; x < 32; x++) { int r = k[y][x]; if (h.bank == 2) { int a = (std::min(31, x + 3) - std::max(0, x - 3) + 1) * (std::min(31, y + 3) - std::max(0, y - 3) + 1), b = sum(sw, x, y, 3); if (b * 5 > a * 2) r = WATER; else if (r == WATER && b * 5 < a) r = GROUND; } if (r != WATER && cls[v] == MIXED) { int a = sum(sa, x, y, 4), b = sum(so, x, y, 4); r = b * 20 > a * (bl[v] * 10 > al[v] * 7 ? 5 : 8) ? SOLID : GROUND; } h.kind[(Y + y) * 512 + X + x] = (uint8_t)r; } } } }
