// Final Fantasy IV Complete Collection PC: day and night, the moving sun, shadows and glittering water.
// Picture only. It watches what the game draws and reads the map the game has in memory. It never changes anything of the game.
#pragma once
#include <cstdint>
#include <string>
void look_light(const char *mode);      // off, cycle (a day lasts 12 minutes of play), day (no night), clock (this PC's time)
void look_hour(double h);               // sets the time of day, 0..24
double look_hourNow();
bool look_lit();                        // a light is chosen (it may still do nothing where the game has its own)
void look_open();                       // a game starts
void look_jump();                       // the game was started or a spot was opened: no fade
void look_frame();                      // after every frame that is shown
bool look_ready();                      // the picture that is shown now is known
bool look_make();                       // works out the light for the frame that is shown now; false = it changes nothing
const uint16_t *look_map();             // 480 x 272 x 4: red, green and blue light (32768 = as it is), and 65535 where the light keeps off
std::string look_say();                 // tests: what it thinks it sees
const uint8_t *look_kinds();            // tests: 480 x 272, what every dot is
void look_dump(const char *file);   // tests: the game's memory at the end of a coming frame
void look_cost(int k, double ms); std::string look_costs();   // tests: how long it takes, on average and at worst
