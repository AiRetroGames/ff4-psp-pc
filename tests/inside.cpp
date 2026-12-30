// inside <program or folder file list...> -- <game files...>: pieces of the game (16 bytes or longer, not plain fill) in the program
#include <cstdio>
#include <cstring>
#include <cstdint>
#include <vector>
#include <string>
#include <algorithm>
#include <map>
#include <set>
typedef std::vector<uint8_t> B; static B rd(const char *p) { B b; FILE *f = fopen(p, "rb"); if (!f) { printf("no %s\n", p); return b; } _fseeki64(f, 0, 2); long long n = _ftelli64(f); rewind(f); b.resize(n); size_t g = fread(b.data(), 1, n, f); b.resize(g); fclose(f); return b; }
static inline uint64_t h16(const uint8_t *p) { uint64_t a, b; memcpy(&a, p, 8); memcpy(&b, p + 8, 8); a = (a ^ (b * 0x9E3779B97F4A7C15ull)) * 0xD6E8FEB86659FD93ull; return a ^ (a >> 32); }
int main(int c, char **v) {
  B x; int i = 1; for (; i < c && strcmp(v[i], "--"); i++) { B b = rd(v[i]); x.insert(x.end(), b.begin(), b.end()); }
  std::vector<uint64_t> bits(1u << 26); std::vector<std::pair<uint64_t, uint32_t>> at; at.reserve(x.size());
  for (size_t k = 0; k + 16 <= x.size(); k++) { uint64_t h = h16(&x[k]); at.push_back({ h, (uint32_t)k }); uint32_t s = (uint32_t)h; bits[s >> 6] |= 1ull << (s & 63); }
  std::sort(at.begin(), at.end()); long long tot = 0, found = 0; struct Hit { size_t n; std::string f, t; size_t gx; }; std::map<uint32_t, Hit> hits;
  std::vector<std::string> L; for (i++; i < c; i++) { if (v[i][0] == '@') { FILE *f = fopen(v[i] + 1, "r"); char s[600]; while (fgets(s, 600, f)) { s[strcspn(s, "\r\n")] = 0; L.push_back(s); } fclose(f); } else L.push_back(v[i]); }
  for (auto &p : L) { B g = rd(p.c_str()); tot += g.size(); for (size_t k = 0; k + 16 <= g.size();) { uint64_t h = h16(&g[k]); uint32_t s = (uint32_t)h; if (!(bits[s >> 6] >> (s & 63) & 1)) { k++; continue; }
      bool seen[256] = {}; int d = 0; for (int q = 0; q < 16; q++) if (!seen[g[k + q]]) { seen[g[k + q]] = true; d++; } if (d <= 5) { k++; continue; }
      auto it = std::lower_bound(at.begin(), at.end(), std::make_pair(h, 0u)); size_t best = 0; uint32_t bo = 0; for (int m = 0; it != at.end() && it->first == h && m < 200; ++it, m++) { size_t o = it->second, n = 0; while (o + n < x.size() && k + n < g.size() && x[o + n] == g[k + n]) n++; if (n > best) { best = n; bo = (uint32_t)o; } }
      if (best < 16) { k++; continue; } found += best; Hit &H = hits[bo]; if (best > H.n) { std::string t; for (size_t q = 0; q < best && q < 60; q++) t += g[k + q] >= 32 && g[k + q] < 127 ? (char)g[k + q] : '.'; H = { best, p, t, k }; } k += best; } }
  printf("program %zu bytes, game %lld bytes, %zu different places\n", x.size(), tot, hits.size()); std::vector<std::pair<size_t, uint32_t>> S; for (auto &q : hits) S.push_back({ q.second.n, q.first }); std::sort(S.rbegin(), S.rend());
  for (size_t k = 0; k < S.size() && k < 5000; k++) { Hit &H = hits[S[k].second]; printf("%6zu  at %8x  %s @%zx  %s\n", H.n, S[k].second, H.f.substr(H.f.find_last_of("/\\") + 1).c_str(), H.gx, H.t.c_str()); } }
