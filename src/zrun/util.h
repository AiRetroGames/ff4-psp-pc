#pragma once
#include <string>
#include <vector>
#include <cstdint>
#include <cstddef>
bool readFile(const std::string &path, std::vector<uint8_t> &out);
bool readText(const std::string &path, std::string &out);
bool writeFile(const std::string &path, const void *data, size_t n);
bool writeText(const std::string &path, const std::string &s);
bool fileExists(const std::string &path);
bool makeDirs(const std::string &path);
std::string dirOf(const std::string &path);
std::string joinPath(const std::string &a, const std::string &b);
uint32_t crc32buf(const uint8_t *p, size_t n);
void deleteFileAt(const std::string &path);
