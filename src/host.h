// What the operating system does for the program: files, file windows, web pages, downloads.
#ifndef FF_HOST_H
#define FF_HOST_H
#include <string>
#include <vector>
#include <cstdint>
typedef std::vector<uint8_t> Bytes;
// tests (FF_TEST): nothing may reach the screen, the speakers or the clipboard. Such calls are written to ff-blocked.txt instead
bool os_test(); void os_quiet(); void os_blocked(const std::string &what);
bool os_read(const std::string &path, Bytes &out);
bool os_write(const std::string &path, const void *d, size_t n);   // a new file first: a failed write never loses the old one
long long os_time(const std::string &path);                        // when it was written (seconds), 0 = no such file
bool os_canWrite(const std::string &dir);
long long os_size(const std::string &path);                        // -1 = no such file
std::vector<std::string> os_list(const std::string &dir);          // names; folders end in /
std::string os_find(const std::string &dir, const std::string &what);
bool os_dropFolder(const std::string &dir); bool os_copyFolder(const std::string &from, const std::string &to); void os_makeFolder(const std::string &dir);
// filter: "Name|*.a;*.b|Name|*.c"
std::string os_openDialog(void *sdlWindow, const std::string &title, const std::string &filter);
std::string os_saveDialog(void *sdlWindow, const std::string &title, const std::string &name, const std::string &filter);
void os_url(const std::string &url);                               // https pages only
bool os_fetch(const std::string &url, Bytes &out);                 // blocks: call on a thread
#endif
