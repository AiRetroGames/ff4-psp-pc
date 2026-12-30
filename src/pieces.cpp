// The map editor's finder of single things (stools, pots, clocks ...), in C++: the same steps and the same results as the hack tool's own FF4PIECES.scan (tests/pieces.js compares every value).
#include "fast.h"
#include <algorithm>
#include <cmath>
#include <cstdlib>
#include <cstring>
#include <map>
#include <memory>
#include <set>
#include <functional>
namespace {
typedef uint8_t Mask[1024];
void clean(uint8_t *m, int minimum, int hole) {   // drop specks under `minimum` pixels, fill pinholes under `hole`
    std::vector<int> part, st; Mask seen;
    for (int pass = 0; pass < 2; pass++) { int want = pass == 0 ? 1 : 0, lim = pass == 0 ? minimum : hole; memset(seen, 0, 1024);
        for (int i = 0; i < 1024; i++) { if (seen[i] || m[i] != want) continue; bool edge = false; part.assign(1, i); seen[i] = 1; st.assign(1, i);
            while (!st.empty()) { int c = st.back(); st.pop_back(); int x = c & 31, y = c >> 5; if (x == 0 || x == 31 || y == 0 || y == 31) edge = true;
                int nb[4] = { x > 0 ? c - 1 : -1, x < 31 ? c + 1 : -1, y > 0 ? c - 32 : -1, y < 31 ? c + 32 : -1 };
                for (int q : nb) if (q >= 0 && !seen[q] && m[q] == want) { seen[q] = 1; part.push_back(q); st.push_back(q); } }
            if ((int)part.size() < lim && (pass == 0 || !edge)) for (int q : part) m[q] = want ? 0 : 1; } }
}
struct Info { int k = 0, bg = -1, c = -1, e = 0; Mask m = {}, s = {}; };   // k: 0 plain 1 rare 2 maybe 3 part
typedef std::shared_ptr<Info> InfoP;
inline int dif(const uint8_t *a, const uint8_t *b) { return std::abs(a[0] - b[0]) + std::abs(a[1] - b[1]) + std::abs(a[2] - b[2]); }
inline int key(const uint8_t *p) { return p[0] << 16 | p[1] << 8 | p[2]; }
}
void fast_scan(const ScanIn &R, ScanOut &O) {
    const int W = R.w, H = R.h, N = W * H, PW = W * 32, PH = H * 32; const uint16_t *L0 = R.L0, *L1 = R.L1;
    auto px = [&](int v) -> const uint8_t * { return v >= 0 && v < 1024 && R.at[v] >= 0 ? R.px + (size_t)R.at[v] * 4096 : nullptr; };
    auto blocked = [&](int q) { return R.blocked[q] != 0; };
    std::vector<int> cnt(1024, 0); std::vector<uint8_t> selfAdj(1024, 0); const uint8_t *open = R.open; const int32_t *freq = R.freq;
    for (int i = 0; i < N; i++) { int v = L0[i]; cnt[v]++; if ((i % W && L0[i - 1] == v) || (i >= W && L0[i - W] == v)) selfAdj[v] = 1; }
    O.reach.assign(N, 0); std::vector<int> seeds, rs;
    for (int i = 0; i < N; i++) if (R.door[i]) seeds.push_back(i);
    auto flood = [&](const std::vector<int> &from, std::vector<uint8_t> &mark) { int c = 0; rs.clear(); for (int q : from) if (!mark[q]) { mark[q] = 1; rs.push_back(q); }
        while (!rs.empty()) { int u = rs.back(); rs.pop_back(); int ux = u % W; c++; int nb[4] = { ux > 0 ? u - 1 : -1, ux < W - 1 ? u + 1 : -1, u - W, u + W }; for (int q : nb) if (q >= 0 && q < N && !mark[q] && !blocked(q)) { mark[q] = 1; rs.push_back(q); } } return c; };
    if (!seeds.empty()) flood(seeds, O.reach);
    else { int best = 0; std::vector<uint8_t> tmp(N, 0); for (int i = 0; i < N; i++) { if (tmp[i] || blocked(i)) continue; std::vector<uint8_t> one(N, 0); int c = flood(std::vector<int>(1, i), one); for (int j = 0; j < N; j++) if (one[j]) tmp[j] = 1; if (c > best) { best = c; O.reach = one; } } }
    std::vector<int> P; for (int v = 1; v < 1024; v++) if (freq[v] > 0 && px(v)) P.push_back(v);
    std::stable_sort(P.begin(), P.end(), [&](int a, int b) { return freq[a] > freq[b]; }); if (P.size() > 96) P.resize(96);
    const double thr = std::max(6.0, N * 0.03); std::vector<InfoP> INFO(1024); std::vector<std::shared_ptr<std::set<int>>> COM(1024);
    auto com = [&](int B) -> const std::set<int> & { if (!COM[B]) { const uint8_t *b = px(B); std::map<int, int> h; for (int p = 0; p < 1024; p++) h[key(b + p * 4)]++; COM[B] = std::make_shared<std::set<int>>(); for (auto &x : h) if (x.second >= 6) COM[B]->insert(x.first); } return *COM[B]; };
    auto simple = [](int k) { InfoP r = std::make_shared<Info>(); r->k = k; return r; };
    std::function<InfoP(int, int)> info = [&](int T, int depth) -> InfoP {
        if (INFO[T]) return INFO[T]; const uint8_t *a = px(T); if (!T || !a) return INFO[T] = simple(0);
        int best = -1, bs = 0;
        for (int B : P) { if (B == T || !((open[B] && !open[T]) || ((!open[T] || open[B]) && freq[B] > freq[T]))) continue; const uint8_t *b = px(B); int s = 0; for (int p = 0; p < 4096; p += 4) s += dif(a + p, b + p) <= 6; if (s > bs) { bs = s; best = B; } }
        if (best >= 0 && bs >= 120 && 1024 - bs >= 20) {
            if (!open[best] && freq[best] < 60) return INFO[T] = simple(1);
            const uint8_t *bb = px(best); InfoP r = std::make_shared<Info>(); uint8_t *m = r->m, *soft = r->s; const std::set<int> &CM = com(best); std::vector<float> la(1024), lb(1024);
            for (int p = 0; p < 1024; p++) { la[p] = (float)(a[p * 4] * 0.3 + a[p * 4 + 1] * 0.59 + a[p * 4 + 2] * 0.11); lb[p] = (float)(bb[p * 4] * 0.3 + bb[p * 4 + 1] * 0.59 + bb[p * 4 + 2] * 0.11); }
            for (int p = 0; p < 1024; p++) { const uint8_t *A = a + p * 4, *B = bb + p * 4; if (dif(A, B) <= 12) continue;
                double r0 = A[0] / (double)std::max<int>(1, B[0]), r1 = A[1] / (double)std::max<int>(1, B[1]), r2 = A[2] / (double)std::max<int>(1, B[2]), lo = std::min({ r0, r1, r2 }), hi = std::max({ r0, r1, r2 });
                if (hi <= 0.97 && lo >= 0.5 && hi - lo <= 0.06) { m[p] = 2; continue; }
                int x0 = p & 31, y0 = p >> 5, nw = 0; double sa = 0, sb = 0, saa = 0, sbb = 0, sab = 0;
                for (int wy = std::max(0, y0 - 2); wy <= std::min(31, y0 + 2); wy++) for (int wx = std::max(0, x0 - 2); wx <= std::min(31, x0 + 2); wx++) { double va = la[wy * 32 + wx], vb = lb[wy * 32 + wx]; sa += va; sb += vb; saa += va * va; sbb += vb * vb; sab += va * vb; nw++; }
                double vA = saa / nw - (sa / nw) * (sa / nw), vB = sbb / nw - (sb / nw) * (sb / nw), cv = sab / nw - (sa / nw) * (sb / nw);
                if (vB >= 9 && vA >= 2 && cv / std::sqrt(vA * vB) >= 0.8 && vA / vB >= 0.15 && vA / vB <= 6 && hi - lo <= 0.5) { m[p] = 2; continue; }
                m[p] = 1; }
            Mask any; for (int p = 0; p < 1024; p++) if (m[p] == 2) { soft[p] = 1; m[p] = 0; }
            clean(m, 12, 0); for (int p = 0; p < 1024; p++) any[p] = m[p] || soft[p] ? 1 : 0; clean(any, 12, 1025);
            for (int p = 0; p < 1024; p++) { if (!any[p]) { m[p] = 0; soft[p] = 0; } else if (!m[p] && !soft[p]) m[p] = 1; }
            InfoP IB = depth < 3 ? info(best, depth + 1) : nullptr; int bgT = best;
            if (IB && IB->k == 3) { for (int p = 0; p < 1024; p++) { if (IB->m[p]) { m[p] = 1; soft[p] = 0; } else if (IB->s[p] && !m[p]) soft[p] = 1; } bgT = IB->bg; }
            int c = 0; for (int p = 0; p < 1024; p++) c += m[p];
            if (!open[bgT] && c > 870) c = 0;
            int own = 0, inner = 0; for (int p = 0; p < 1024; p++) if (m[p]) { if (CM.count(key(a + p * 4))) own++; int x = p & 31, y = p >> 5; if (x > 0 && x < 31 && y > 0 && y < 31 && m[p - 1] && m[p + 1] && m[p - 32] && m[p + 32]) inner++; }
            if (c >= 12 && (own > c * 0.9 || inner < c * 0.4)) c = 0;
            if (c >= 12) { int eL = 0, eR = 0, eT = 0, eB = 0; for (int k = 0; k < 32; k++) { eL += m[k * 32]; eR += m[k * 32 + 31]; eT += m[k]; eB += m[992 + k]; }
                bool spans = (eL >= 24 && eR >= 24) || (eT >= 24 && eB >= 24);
                if (!(spans && cnt[T] >= thr)) { r->k = 3; r->bg = bgT; r->c = c; r->e = eL + eR + eT + eB; return INFO[T] = r; } }
            return INFO[T] = simple(0); }
        return INFO[T] = simple((cnt[T] >= thr && selfAdj[T]) || freq[T] >= 50 ? 0 : cnt[T] >= thr ? 2 : 1); };
    O.F.assign((size_t)PW * PH, 0); O.kind.assign(N, 0); O.bg.assign(N, -1); uint8_t *F = O.F.data(); auto &kind = O.kind; auto &bg = O.bg;   // kind: 0 '' 1 part 2 full
    auto put = [&](int n, const uint8_t *m, int bit) { int X = (n % W) * 32, Y = n / W * 32; for (int y = 0; y < 32; y++) { uint8_t *row = F + (size_t)(Y + y) * PW + X; for (int x = 0; x < 32; x++) if (!m || m[y * 32 + x]) row[x] |= bit; } };
    std::vector<int> full, walk, wfull;
    for (int n = 0; n < N; n++) { if (R.door[n]) continue; int v1 = L1[n]; if (v1) { const uint8_t *a1 = px(v1); if (a1) { Mask m1; for (int i = 0; i < 1024; i++) m1[i] = a1[i * 4 + 3] >= 128; put(n, m1, 2); } }
        InfoP I = info(L0[n], 0);
        if (!blocked(n) && O.reach[n]) { if (I->k == 3) { if (I->e <= 16) { put(n, I->m, 1); put(n, I->s, 8); kind[n] = 1; bg[n] = I->bg; } else walk.push_back(n); } else if ((I->k == 1 || I->k == 2) && !open[L0[n]]) wfull.push_back(n); continue; }
        if (I->k == 3) { put(n, I->m, 1); put(n, I->s, 8); kind[n] = 1; bg[n] = I->bg; } else if ((I->k == 1 || I->k == 2) && blocked(n) && !open[L0[n]]) full.push_back(n); }
    auto col = [&](int pi, int *o) { int X = pi % PW, Y = pi / PW, n2 = (Y >> 5) * W + (X >> 5), at = ((Y & 31) * 32 + (X & 31)) * 4; const uint8_t *t = L1[n2] ? px(L1[n2]) : nullptr; if (!t || t[at + 3] < 128) t = px(L0[n2]); for (int i = 0; i < 3; i++) o[i] = t ? t[at + i] : 0; };
    auto edge = [&](int a, int b, int mode, bool strict, int *o) { bool horiz = b == a + 1; int ax = (a % W) * 32, ay = a / W * 32, t = 0, sim = 0;
        for (int k = 0; k < 32; k++) { int pa = horiz ? (ay + k) * PW + ax + 31 : (ay + 31) * PW + ax + k, pb = horiz ? pa + 1 : pa + PW;
            if (mode == 1 ? !(F[pa] & 7) : mode == 2 ? !(F[pb] & 7) : !((F[pa] & 7) && (F[pb] & 7))) continue;
            t++; int c1[3], c2[3]; col(pa, c1); col(pb, c2); if (std::abs(c1[0] - c2[0]) + std::abs(c1[1] - c2[1]) + std::abs(c1[2] - c2[2]) <= (strict ? 24 + 0.12 * (c1[0] + c1[1] + c1[2] + c2[0] + c2[1] + c2[2]) : 120.0)) sim++; }
        o[0] = t; o[1] = sim; };
    struct Nb { int to, a, b; }; auto around = [&](int n, Nb *o) { int X = n % W, Y = n / W; o[0] = { X > 0 ? n - 1 : -1, n - 1, n }; o[1] = { X < W - 1 ? n + 1 : -1, n, n + 1 }; o[2] = { Y > 0 ? n - W : -1, n - W, n }; o[3] = { Y < H - 1 ? n + W : -1, n, n + W }; };
    bool grew = true; std::vector<uint8_t> isFull(N, 0); Nb nb[4]; int e[2];
    while (grew) { grew = false;
        for (int n : full) { if (isFull[n]) continue; bool ok = false; around(n, nb); for (int k = 0; k < 4 && !ok; k++) { if (nb[k].to < 0) continue; edge(nb[k].a, nb[k].b, nb[k].to == nb[k].a ? 1 : 2, false, e); if (e[0] >= 8 && e[1] >= e[0] * 0.5) ok = true; } if (ok) { isFull[n] = 1; put(n, nullptr, 1); kind[n] = 2; grew = true; } }
        for (int n = 0; n < N; n++) { if (kind[n] != 1 || isFull[n] || info(L0[n], 0)->c >= 300) continue; int sides = 0; around(n, nb); for (int k = 0; k < 4; k++) { if (nb[k].to < 0) continue; edge(nb[k].a, nb[k].b, nb[k].to == nb[k].a ? 1 : 2, false, e); if (e[0] >= 16 && e[1] >= e[0] * 0.6) sides++; } if (sides >= 2) { isFull[n] = 1; put(n, nullptr, 1); kind[n] = 2; bg[n] = -1; grew = true; } }
        for (int n : wfull) { if (isFull[n]) continue; bool ok = false; around(n, nb); for (int k = 0; k < 4 && !ok; k++) { if (nb[k].to < 0) continue; edge(nb[k].a, nb[k].b, nb[k].to == nb[k].a ? 1 : 2, false, e); if (e[0] >= 16 && e[1] >= e[0] * 0.6) ok = true; } if (ok) { isFull[n] = 1; put(n, nullptr, 1); kind[n] = 2; grew = true; } }
        for (int n : walk) { if (kind[n]) continue; InfoP I = info(L0[n], 0); bool ok = false; around(n, nb); put(n, I->m, 4);
            for (int k = 0; k < 4 && !ok; k++) { if (nb[k].to < 0 || !kind[nb[k].to]) continue; edge(nb[k].a, nb[k].b, 3, false, e); if (e[0] >= 6 && e[1] >= e[0] * 0.5) ok = true; }
            int X = (n % W) * 32, Y = n / W * 32; for (int y = 0; y < 32; y++) for (int x = 0; x < 32; x++) { uint8_t &f = F[(size_t)(Y + y) * PW + X + x]; if (f & 4) f = (f & 3) | (ok ? 1 : 0); }
            if (ok) { put(n, I->s, 8); kind[n] = 1; bg[n] = I->bg; grew = true; } } }
    std::vector<uint8_t> openH(N, 0), openV(N, 0);
    for (int n = 0; n < N; n++) { if (n % W < W - 1) { edge(n, n + 1, 0, !(kind[n] == 2 && kind[n + 1] == 2), e); if (e[0] >= 1 && e[1] >= e[0] * 0.5) openH[n] = 1; } if (n + W < N) { edge(n, n + W, 0, !(kind[n] == 2 && kind[n + W] == 2), e); if (e[0] >= 1 && e[1] >= e[0] * 0.5) openV[n] = 1; } }
    const int PN = PW * PH; O.lab.assign(PN, 0); int *lab = O.lab.data(); O.comps.assign(5, 0); std::vector<int> st;   // comps: n, x0, y0, x1, y1 for each; number 0 is nothing
    for (int i = 0; i < PN; i++) { if (!(F[i] & 3) || lab[i]) continue; int id = (int)O.comps.size() / 5, cn = 0, x0 = PW, y0 = PH, x1 = 0, y1 = 0; st.assign(1, i); lab[i] = id;
        while (!st.empty()) { int p = st.back(); st.pop_back(); int x = p % PW, y = p / PW, sq = (y >> 5) * W + (x >> 5); cn++; x0 = std::min(x0, x); x1 = std::max(x1, x); y0 = std::min(y0, y); y1 = std::max(y1, y);
            auto go = [&](int q) { if ((F[q] & 3) && !lab[q]) { lab[q] = id; st.push_back(q); } };
            if (x > 0 && ((x & 31) != 0 || openH[sq - 1])) go(p - 1);
            if (x < PW - 1 && ((x & 31) != 31 || openH[sq])) go(p + 1);
            if (y > 0 && ((y & 31) != 0 || openV[sq - W])) go(p - PW);
            if (y < PH - 1 && ((y & 31) != 31 || openV[sq])) go(p + PW); }
        int c5[5] = { cn, x0, y0, x1, y1 }; O.comps.insert(O.comps.end(), c5, c5 + 5); }
    std::vector<int> q1, q2; for (int i = 0; i < PN; i++) if (lab[i]) { int x = i % PW; if ((x > 0 && (F[i - 1] & 8) && !lab[i - 1]) || (x < PW - 1 && (F[i + 1] & 8) && !lab[i + 1]) || (i >= PW && (F[i - PW] & 8) && !lab[i - PW]) || (i + PW < PN && (F[i + PW] & 8) && !lab[i + PW])) q1.push_back(i); }
    for (int d = 0; d < 10 && !q1.empty(); d++) { q2.clear();
        for (int p : q1) { int x = p % PW, id = lab[p]; int *c = &O.comps[(size_t)id * 5]; int nbq[4] = { x > 0 ? p - 1 : -1, x < PW - 1 ? p + 1 : -1, p - PW, p + PW };
            for (int t : nbq) { if (t < 0 || t >= PN || lab[t] || !(F[t] & 8)) continue; lab[t] = id; F[t] |= 1; q2.push_back(t); c[0]++; int tx = t % PW, ty = t / PW; c[1] = std::min(c[1], tx); c[3] = std::max(c[3], tx); c[2] = std::min(c[2], ty); c[4] = std::max(c[4], ty); } }
        q1.swap(q2); }
    for (int i = 0; i < PN; i++) { if (F[i] & 8) F[i] &= 3; if (!lab[i]) F[i] = 0; }
}
// FF4POTS.cutMask: what of tile b is not the floor f it was drawn on. b, f: 1024 dots of 3 bytes.
void fast_cut(const uint8_t *b, const uint8_t *f, uint8_t *one) {
    auto d3 = [&](int i) { return dif(b + i * 3, f + i * 3); }; Mask m, t, seen; std::map<int, int> hist; std::set<int> common; int same = 0;
    for (int i = 0; i < 1024; i++) hist[key(f + i * 3)]++; for (auto &x : hist) if (x.second >= 6) common.insert(x.first);
    for (int i = 0; i < 1024; i++) if (d3(i) <= 6) same++; bool exact = same >= 300;
    for (int i = 0; i < 1024; i++) m[i] = d3(i) > (exact ? 12 : 40) && (exact || !common.count(key(b + i * 3)));
    auto at = [](const uint8_t *q, int x, int y) { return x >= 0 && y >= 0 && x < 32 && y < 32 && q[y * 32 + x]; };
    for (int i = 0; i < 1024; i++) { int x = i & 31, y = i >> 5; t[i] = m[i] || at(m, x - 1, y) || at(m, x + 1, y) || at(m, x, y - 1) || at(m, x, y + 1); }
    for (int i = 0; i < 1024; i++) { int x = i & 31, y = i >> 5; m[i] = t[i] && at(t, x - 1, y) && at(t, x + 1, y) && at(t, x, y - 1) && at(t, x, y + 1); }
    std::vector<int> st, out; auto flood = [&](int val) { out.clear(); while (!st.empty()) { int i = st.back(); st.pop_back(); out.push_back(i); int x = i & 31, y = i >> 5; int nb[4] = { x > 0 ? i - 1 : -1, x < 31 ? i + 1 : -1, y > 0 ? i - 32 : -1, y < 31 ? i + 32 : -1 }; for (int j : nb) if (j >= 0 && !seen[j] && m[j] == val) { seen[j] = 1; st.push_back(j); } } };
    memset(seen, 0, 1024); for (int k = 0; k < 32; k++) { int e[4] = { k, 992 + k, k * 32, k * 32 + 31 }; for (int j : e) if (!m[j] && !seen[j]) { seen[j] = 1; st.push_back(j); } }
    flood(0); memcpy(t, seen, 1024); for (int i = 0; i < 1024; i++) if (!t[i]) m[i] = 1;
    memset(seen, 0, 1024); memset(one, 0, 1024); for (int i = 0; i < 1024; i++) if (m[i] && !seen[i]) { seen[i] = 1; st.assign(1, i); flood(1); if (out.size() >= 16) for (int j : out) one[j] = 1; }
}
