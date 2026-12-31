// files for the race engine
#include "util.h"
#include <cstdio>
#include <cstdint>
#include <sys/stat.h>
#ifdef _WIN32
#include <direct.h>
#include <windows.h>
// names are UTF-8 in here, wide for Windows
static std::wstring wide(const std::string &s) { int n = MultiByteToWideChar(CP_UTF8, 0, s.data(), (int)s.size(), NULL, 0); std::wstring w((size_t)n, L' '); MultiByteToWideChar(CP_UTF8, 0, s.data(), (int)s.size(), &w[0], n); return w; }
#define fopen(p, m) _wfopen(wide(p).c_str(), L##m)
#define MKDIR(p) _wmkdir(wide(p).c_str())
#else
#define fopen(p, m) fopen((p).c_str(), m)
#define MKDIR(p) mkdir((p).c_str(), 0755)
#endif
bool readFile(const std::string &p, std::vector<uint8_t> &o) { FILE *f = fopen(p, "rb"); if (!f) return false; o.clear(); uint8_t b[4096]; size_t n; while ((n = fread(b, 1, sizeof b, f)) > 0) o.insert(o.end(), b, b + n); fclose(f); return true; }
bool readText(const std::string &p, std::string &o) { std::vector<uint8_t> b; if (!readFile(p, b)) return false; o.assign(b.begin(), b.end()); return true; }
bool writeFile(const std::string &p, const void *d, size_t n) { FILE *f = fopen(p, "wb"); if (!f) return false; bool ok = fwrite(d, 1, n, f) == n; return fclose(f) == 0 && ok; }
bool writeText(const std::string &p, const std::string &s) { return writeFile(p, s.data(), s.size()); }
bool fileExists(const std::string &p) {
#ifdef _WIN32
    return GetFileAttributesW(wide(p).c_str()) != INVALID_FILE_ATTRIBUTES;
#else
    struct stat s; return stat(p.c_str(), &s) == 0;
#endif
}
bool makeDirs(const std::string &p) { for (size_t i = 1; i <= p.size(); i++) if (i == p.size() || p[i] == '/' || p[i] == '\\') MKDIR(p.substr(0, i)); return fileExists(p); }
std::string dirOf(const std::string &p) { size_t a = p.find_last_of("/\\"); return a == std::string::npos ? "." : p.substr(0, a); }
std::string joinPath(const std::string &a, const std::string &b) { return a.empty() ? b : a.back() == '/' || a.back() == '\\' ? a + b : a + "/" + b; }
uint32_t crc32buf(const uint8_t *p, size_t n) { uint32_t c = ~0u; while (n--) { c ^= *p++; for (int k = 0; k < 8; k++) c = c >> 1 ^ (0xEDB88320u & (0u - (c & 1))); } return ~c; }
void deleteFileAt(const std::string &p) {
#ifdef _WIN32
    _wremove(wide(p).c_str());
#else
    remove(p.c_str());
#endif
}
