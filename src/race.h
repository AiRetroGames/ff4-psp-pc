// The speedrun timer and the strip beside the game: Final Fantasy IV's side of the shared engine in zrun/
#pragma once
#include <string>
#include <vector>
#include <cstdint>
struct RaceInfo { std::string place; std::vector<std::vector<std::string>> stats; };
void race_pic(const std::string &name, int w, int h, const uint8_t *rgba);   // a portrait out of the player's own disc file
void race_setup(const std::string &dir, bool on, const std::string &cat, bool gameTime, const std::string &tag);
void race_frame(void);                                          // after every frame of the game
void race_wall(double sec);                                     // the game stood still (menus, pause): the real clock goes on
void race_forget(void);                                         // after a spot or going back: nothing "happened" just now
bool race_running(void);
void race_stop(void);                                           // another game starts: the race is over (its times so far are kept)
void race_new(void);                                            // the same, but it is kept somewhere else already
bool race_keep(const std::string &path);
bool race_resume(const std::string &path);
int race_stateNow(void); double race_ms(void); int race_split(void);
void race_info(const RaceInfo &i);
const uint32_t *race_panel(int w, int h, int scale, bool left, int part, int *W, int *H);
const uint32_t *race_badge(int scale, bool panel, int *W, int *H);   // the clock over the game, or null
struct RaceCat { std::string id, label, help; }; std::vector<RaceCat> race_cats(void);
struct RacePast { std::string date; bool done; int64_t ms; int splits; }; std::vector<RacePast> race_past(void);
bool race_wipe(void);
bool race_atLast(void); bool race_finish(void);                 // only the last split is left; the player says it is done
std::string race_place(int map);                                 // the name of a place, or ""
