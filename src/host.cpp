#include "host.h"
#include <SDL.h>
#include <sys/stat.h>
#ifdef _WIN32
#define WIN32_LEAN_AND_MEAN
#include <windows.h>
#include <commdlg.h>
#include <shellapi.h>
#include <winhttp.h>
#include <SDL_syswm.h>
static std::wstring wide(const std::string &s) { int n = MultiByteToWideChar(CP_UTF8, 0, s.data(), (int)s.size(), NULL, 0); std::wstring w(n, 0); MultiByteToWideChar(CP_UTF8, 0, s.data(), (int)s.size(), &w[0], n); return w; }
static std::string utf8(const wchar_t *w) { int n = WideCharToMultiByte(CP_UTF8, 0, w, -1, NULL, 0, NULL, NULL); std::string s(n > 0 ? n - 1 : 0, 0); if (n > 1) WideCharToMultiByte(CP_UTF8, 0, w, -1, &s[0], n, NULL, NULL); return s; }
static HWND hwndOf(void *win) { SDL_SysWMinfo i; SDL_VERSION(&i.version); return win && SDL_GetWindowWMInfo((SDL_Window *)win, &i) ? i.info.win.window : NULL; }
#else
#include <unistd.h>
#include <sys/wait.h>
#endif

bool os_read(const std::string &path, Bytes &out) {
  SDL_RWops *f = SDL_RWFromFile(path.c_str(), "rb"); if (!f) return false;
  Sint64 n = SDL_RWsize(f); bool ok = n >= 0 && n < (200 << 20);
  if (ok) { out.resize((size_t)n); ok = n == 0 || SDL_RWread(f, out.data(), 1, (size_t)n) == (size_t)n; }
  SDL_RWclose(f); return ok;
}
bool os_write(const std::string &path, const void *d, size_t n) {
  std::string tmp = path + ".new"; SDL_RWops *f = SDL_RWFromFile(tmp.c_str(), "wb"); if (!f) return false;
  bool ok = SDL_RWwrite(f, d, 1, n) == n; if (SDL_RWclose(f)) ok = false;
#ifdef _WIN32
  if (ok) ok = MoveFileExW(wide(tmp).c_str(), wide(path).c_str(), MOVEFILE_REPLACE_EXISTING) != 0; else DeleteFileW(wide(tmp).c_str());
#else
  if (ok) ok = rename(tmp.c_str(), path.c_str()) == 0; else remove(tmp.c_str());
#endif
  return ok;
}
long long os_time(const std::string &path) {
#ifdef _WIN32
  struct _stat64 s; return _wstat64(wide(path).c_str(), &s) ? 0 : (long long)s.st_mtime;
#else
  struct stat s; return stat(path.c_str(), &s) ? 0 : (long long)s.st_mtime;
#endif
}
bool os_canWrite(const std::string &dir) {
  std::string p = dir + "ff-test.tmp"; if (!os_write(p, "x", 1)) return false;
#ifdef _WIN32
  DeleteFileW(wide(p).c_str());
#else
  remove(p.c_str());
#endif
  return true;
}

bool os_test() { static bool t = getenv("FF_TEST") != NULL; return t; }
void os_blocked(const std::string &what) { if (FILE *f = fopen("ff-blocked.txt", "a")) { fprintf(f, "%s\n", what.c_str()); fclose(f); } }
#ifdef _WIN32
// every call of the whole program, SDL and the PSP core included, goes through the list of imports: there they are replaced
static int WINAPI q_boxA(HWND, LPCSTR t, LPCSTR, UINT) { os_blocked(std::string("message box: ") + (t ? t : "")); return IDOK; }
static int WINAPI q_boxW(HWND, LPCWSTR t, LPCWSTR, UINT) { os_blocked("message box: " + utf8(t ? t : L"")); return IDOK; }
static HINSTANCE WINAPI q_shell(HWND, LPCWSTR, LPCWSTR f, LPCWSTR, LPCWSTR, INT) { os_blocked("open: " + utf8(f ? f : L"")); return (HINSTANCE)42; }
static BOOL WINAPI q_openFile(LPOPENFILENAMEW o) { os_blocked("open file window: " + utf8(o->lpstrTitle ? o->lpstrTitle : L"")); return FALSE; }
static BOOL WINAPI q_saveFile(LPOPENFILENAMEW o) { os_blocked("save file window: " + utf8(o->lpstrTitle ? o->lpstrTitle : L"")); return FALSE; }
static INT_PTR WINAPI q_dialog(HINSTANCE, LPCDLGTEMPLATEW, HWND, DLGPROC, LPARAM) { os_blocked("dialog"); return 0; }
static BOOL WINAPI q_flash(PFLASHWINFO) { return FALSE; }
static BOOL WINAPI q_front(HWND) { os_blocked("window to the front"); return FALSE; }
static BOOL WINAPI q_show(HWND w, int how) { if (how == SW_HIDE) return ShowWindowAsync(w, SW_HIDE); os_blocked("show window"); return FALSE; }
static HANDLE WINAPI q_clip(UINT, HANDLE) { os_blocked("clipboard"); return NULL; }
static BOOL WINAPI q_clipEmpty() { return FALSE; }
static int q_system(const char *s) { os_blocked(std::string("run: ") + (s ? s : "")); return -1; }
static FILE *q_popen(const char *s, const char *) { os_blocked(std::string("run: ") + (s ? s : "")); return NULL; }
void os_quiet() {
  if (!os_test()) return; SetErrorMode(SEM_FAILCRITICALERRORS | SEM_NOGPFAULTERRORBOX | SEM_NOOPENFILEERRORBOX); SetPriorityClass(GetCurrentProcess(), BELOW_NORMAL_PRIORITY_CLASS); _putenv("SDL_AUDIODRIVER=dummy");
  static const struct { const char *n; void *f; } L[] = { { "MessageBoxA", (void *)q_boxA }, { "MessageBoxW", (void *)q_boxW }, { "ShellExecuteW", (void *)q_shell }, { "GetOpenFileNameW", (void *)q_openFile }, { "GetSaveFileNameW", (void *)q_saveFile }, { "DialogBoxIndirectParamW", (void *)q_dialog },
    { "FlashWindowEx", (void *)q_flash }, { "SetForegroundWindow", (void *)q_front }, { "ShowWindow", (void *)q_show }, { "SetClipboardData", (void *)q_clip }, { "EmptyClipboard", (void *)q_clipEmpty }, { "system", (void *)q_system }, { "_popen", (void *)q_popen } };
  uint8_t *b = (uint8_t *)GetModuleHandleW(NULL); auto *nt = (IMAGE_NT_HEADERS *)(b + ((IMAGE_DOS_HEADER *)b)->e_lfanew); auto *d = (IMAGE_IMPORT_DESCRIPTOR *)(b + nt->OptionalHeader.DataDirectory[IMAGE_DIRECTORY_ENTRY_IMPORT].VirtualAddress); int found = 0;
  for (; d->Name; d++) { auto *n = (IMAGE_THUNK_DATA *)(b + d->OriginalFirstThunk), *t = (IMAGE_THUNK_DATA *)(b + d->FirstThunk); for (; n->u1.AddressOfData; n++, t++) if (!IMAGE_SNAP_BY_ORDINAL(n->u1.Ordinal)) { const char *s = (const char *)((IMAGE_IMPORT_BY_NAME *)(b + n->u1.AddressOfData))->Name;
    for (auto &q : L) if (!strcmp(s, q.n)) { DWORD o; if (!VirtualProtect(&t->u1.Function, 8, PAGE_READWRITE, &o)) _Exit(9); t->u1.Function = (ULONGLONG)q.f; VirtualProtect(&t->u1.Function, 8, o, &o); found++; } } }
  os_blocked("blocked calls: " + std::to_string(found)); if (found < 8) _Exit(9);   // never run a test without the block
}
long long os_size(const std::string &path) { struct _stat64 s; return _wstat64(wide(path).c_str(), &s) || (s.st_mode & _S_IFDIR) ? -1 : (long long)s.st_size; }
std::vector<std::string> os_list(const std::string &dir) { std::vector<std::string> r; WIN32_FIND_DATAW d; HANDLE h = FindFirstFileW((wide(dir) + L"\\*").c_str(), &d); if (h != INVALID_HANDLE_VALUE) { do { std::string n = utf8(d.cFileName); if (n != "." && n != "..") r.push_back(d.dwFileAttributes & FILE_ATTRIBUTE_DIRECTORY ? n + "/" : n); } while (FindNextFileW(h, &d)); FindClose(h); } return r; }
std::string os_find(const std::string &dir, const std::string &what) { WIN32_FIND_DATAW d; HANDLE h = FindFirstFileW(wide(dir + what).c_str(), &d); if (h == INVALID_HANDLE_VALUE) return ""; FindClose(h); return utf8(d.cFileName); }
bool os_dropFolder(const std::string &dir) { for (auto &n : os_list(dir)) { if (n.back() == '/') os_dropFolder(dir + "/" + n.substr(0, n.size() - 1)); else DeleteFileW(wide(dir + "/" + n).c_str()); } return RemoveDirectoryW(wide(dir).c_str()) != 0; }
bool os_copyFolder(const std::string &a, const std::string &b) { CreateDirectoryW(wide(b).c_str(), NULL); bool ok = true; for (auto &n : os_list(a)) { if (n.back() == '/') ok &= os_copyFolder(a + "/" + n.substr(0, n.size() - 1), b + "/" + n.substr(0, n.size() - 1)); else ok &= CopyFileW(wide(a + "/" + n).c_str(), wide(b + "/" + n).c_str(), FALSE) != 0; } return ok; }
void os_makeFolder(const std::string &dir) { CreateDirectoryW(wide(dir).c_str(), NULL); }
static std::string dialog(void *win, bool save, const std::string &title, const std::string &name, const std::string &filter) {
  if (const char *t = getenv("FF_DIALOG")) return t;   // tests
  if (os_test()) { os_blocked((save ? "save file window: " : "open file window: ") + title); return ""; }
  std::wstring f = wide(filter), t = wide(title), n = wide(name); for (auto &c : f) if (c == L'|') c = 0; f += L'\0'; f += L'\0';
  std::vector<wchar_t> buf(4096, 0); n = n.substr(0, 200); std::copy(n.begin(), n.end(), buf.begin());
  OPENFILENAMEW o; memset(&o, 0, sizeof o); o.lStructSize = sizeof o; o.hwndOwner = hwndOf(win); o.lpstrFilter = f.c_str(); o.lpstrFile = buf.data(); o.nMaxFile = (DWORD)buf.size(); o.lpstrTitle = t.c_str();
  o.Flags = OFN_NOCHANGEDIR | OFN_EXPLORER | (save ? OFN_OVERWRITEPROMPT | OFN_PATHMUSTEXIST : OFN_FILEMUSTEXIST);
  size_t dot = name.rfind('.'); std::wstring ext = dot == std::string::npos ? L"" : wide(name.substr(dot + 1)); if (save && !ext.empty()) o.lpstrDefExt = ext.c_str();
  return (save ? GetSaveFileNameW(&o) : GetOpenFileNameW(&o)) ? utf8(buf.data()) : "";
}
void os_url(const std::string &url) { if (os_test()) { os_blocked("web page: " + url); return; } if (!url.compare(0, 8, "https://")) ShellExecuteW(NULL, L"open", wide(url).c_str(), NULL, NULL, SW_SHOWNORMAL); }
bool os_fetch(const std::string &url, Bytes &out) {
  std::wstring u = wide(url); URL_COMPONENTS c; memset(&c, 0, sizeof c); c.dwStructSize = sizeof c; wchar_t host[300], path[8000]; c.lpszHostName = host; c.dwHostNameLength = 300; c.lpszUrlPath = path; c.dwUrlPathLength = 8000;
  if (!WinHttpCrackUrl(u.c_str(), 0, 0, &c) || c.nScheme != INTERNET_SCHEME_HTTPS) return false;
  HINTERNET s = WinHttpOpen(L"retro-game-pc/1.0", WINHTTP_ACCESS_TYPE_DEFAULT_PROXY, NULL, NULL, 0), h = s ? WinHttpConnect(s, host, c.nPort, 0) : NULL, r = h ? WinHttpOpenRequest(h, L"GET", path, NULL, NULL, NULL, WINHTTP_FLAG_SECURE) : NULL;
  bool ok = r && (WinHttpSetTimeouts(r, 10000, 10000, 15000, 15000), WinHttpSendRequest(r, NULL, 0, NULL, 0, 0, 0)) && WinHttpReceiveResponse(r, NULL);
  if (ok) { DWORD code = 0, n = sizeof code; WinHttpQueryHeaders(r, WINHTTP_QUERY_STATUS_CODE | WINHTTP_QUERY_FLAG_NUMBER, NULL, &code, &n, NULL); ok = code == 200; }
  while (ok) { DWORD n = 0, got = 0; if (!WinHttpQueryDataAvailable(r, &n)) { ok = false; break; } if (!n) break; size_t at = out.size(); if (at + n > (16u << 20)) { ok = false; break; } out.resize(at + n); if (!WinHttpReadData(r, &out[at], n, &got)) { ok = false; break; } out.resize(at + got); }
  if (r) WinHttpCloseHandle(r); if (h) WinHttpCloseHandle(h); if (s) WinHttpCloseHandle(s);
  return ok;
}
#else
static bool runOut(std::vector<std::string> a, Bytes &out, size_t max) {   // no shell, so nothing in the words can run
  int p[2]; if (pipe(p)) return false; pid_t k = fork();
  if (k == 0) { dup2(p[1], 1); close(p[0]); close(p[1]); std::vector<char *> v; for (auto &s : a) v.push_back(&s[0]); v.push_back(NULL); execvp(v[0], v.data()); _exit(127); }
  close(p[1]); uint8_t b[8192]; ssize_t n; bool ok = k > 0; while ((n = read(p[0], b, sizeof b)) > 0) if (out.size() < max) out.insert(out.end(), b, b + n);
  close(p[0]); int st = 1; if (k > 0) waitpid(k, &st, 0); return ok && st == 0;
}
static std::string ask(std::vector<std::string> a) { if (const char *t = getenv("FF_DIALOG")) return t; Bytes o; if (!runOut(a, o, 8192)) return ""; std::string s(o.begin(), o.end()); while (!s.empty() && s.back() == '\n') s.pop_back(); return s; }
static std::string dialog(void *, bool save, const std::string &title, const std::string &name, const std::string &filter) {
  std::vector<std::string> a = { "zenity", "--file-selection", "--title=" + title }; if (save) { a.push_back("--save"); a.push_back("--confirm-overwrite"); a.push_back("--filename=" + name); }
  size_t i = filter.find('|'); if (i != std::string::npos) { std::string w = filter.substr(i + 1, filter.find('|', i + 1) - i - 1); for (auto &c : w) if (c == ';') c = ' '; a.push_back("--file-filter=" + filter.substr(0, i) + " | " + w); }
  return ask(a);
}
void os_url(const std::string &url) { if (os_test()) { os_blocked("web page: " + url); return; } if (url.compare(0, 8, "https://")) return; if (fork() == 0) { if (fork() == 0) { execlp("xdg-open", "xdg-open", url.c_str(), (char *)NULL); _exit(127); } _exit(0); } wait(NULL); }
bool os_fetch(const std::string &url, Bytes &out) { return !url.compare(0, 8, "https://") && runOut({ "curl", "-sfL", "--proto", "=https", "--max-time", "20", "-A", "retro-game-pc/1.0", url }, out, 16u << 20); }
#endif
std::string os_openDialog(void *w, const std::string &t, const std::string &f) { return dialog(w, false, t, "", f); }
std::string os_saveDialog(void *w, const std::string &t, const std::string &n, const std::string &f) { return dialog(w, true, t, n, f); }
