// The player's disc file (only ever read), and the long jobs with it: saving a changed copy, checksums, opening a patch.
#pragma once
#include <cstdint>
#include <string>
#include <vector>
#include "psp.h"
typedef std::vector<uint8_t> Bytes;
bool disc_open(const std::string &path);                 // false = not there
void disc_close();
const std::string &disc_path();
uint64_t disc_size();
bool disc_read(uint64_t at, uint8_t *d, size_t n);
struct Job { int kind = 0; float part = 0; bool done = false, ok = false; std::string err; uint32_t crcA = 0, crcB = 0; };   // kind 1 save, 2 checksums, 3 patch
bool job_save(const std::string &to, std::vector<PspExt> over, uint64_t size);
bool job_crc(std::vector<PspExt> over, uint64_t size);    // crcA = the player's disc, crcB = the changed one
struct Part { bool src; uint64_t a, b, c; };                 // how the changed bytes were made: new ones from a, b long; or b long, the same as the disc at c
bool job_patch(const std::string &to, std::vector<PspExt> over, std::vector<std::vector<Part>> parts, uint64_t size, std::string meta);   // a BPS patch, the same as FF4.buildBps makes
bool job_bps(Bytes patch);                               // when done: job_over() is what it changes
bool job_now(Job &j);                                    // false = none. A finished one is given once
void job_stop();
std::vector<PspExt> &job_over(); uint64_t &job_size();
