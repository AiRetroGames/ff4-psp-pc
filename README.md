# Final Fantasy IV Complete Collection PC
Plays the PSP game Final Fantasy IV: The Complete Collection from the player's own disc file (US, ULUS10560), with the features, randomizer and editors of the FF4 PSP Creator.
The disc file is only read: changes are laid over it in memory. Nothing of the game and nothing of the PSP's system software is in the program or here.

## Build (Windows, MinGW-w64 gcc 16, cmake, ninja, python 3)
1. `bash tools/core.sh` fetches PPSSPP 2.0.2, puts `tools/core.patch` on it and builds it in `core/`.
2. `make SDL=<SDL2-devel mingw>/x86_64-w64-mingw32` makes `out/win/Final Fantasy IV Complete Collection.exe`.
3. `python tools/licenses.py` writes `package/LICENSES.txt`.

## What is where
| | |
|---|---|
| `src/psp.cpp` | PPSSPP as a machine in the program |
| `src/disc.cpp` | the player's disc file with the changes laid over it, patches, saving |
| `src/app.cpp`, `host.cpp` | window, menus, sound, controllers, screen filters, and what the scripts may ask for |
| `src/look.cpp`, `place.h` | sun, shadows, day and night, lights in the dark: which dot of the picture is what, and the light on it. Picture only |
| `src/fast.cpp`, `pieces.cpp` | slow parts of the web tool, again in C++, with the same result to the byte |
| `app/logic/eng.js`, `tool.js` | the web tool's own code, cut out of its page by `tools/build_tool.py` (the page itself is not here) |
| `app/logic/dom.js`, `draw.js` | draw the web tool's pages with the program's own menus |
| `src/race.cpp`, `src/zrun/` | the strip beside the game and the speedrun timer: they only read the PSP's memory |
| `app/home.js` | the home screen: Continue, the four choices and the boxes |
| `app/cover.js` | the cover on the start page, drawn from the player's disc file each time |
| `app/*.js` | save games, spots, quick menu, pages |

Four tables that the web page carries (map list, script lengths, world pictures, old program words) are read from the player's disc here instead.

## Tests
`FF4_GAME=<folder with your disc file> bash tests/one.sh tables` and so on. They run in a hidden, silent window.
`tour.js` goes through every split, `outside.js` walks out of towns, `fight.js` checks life in a fight, `settings.js` and `restart1/2.js` the settings of each save game, `memory.js` that the strip changes nothing.
The light: `suntour.js` photographs chosen places at chosen hours, `sunsteady.js` and `sunscroll.js` with `sunscroll.py` check that nothing flickers, `sunmem.js` with `sunmem.py` that the game itself never notices, `sunkeys.js` the keys and menus, `after.js`, `interlude.js` and `hero.js` do the other two parts.
`same.sh` compares changed games with the web tool's own (made by `web.js` in Chrome), `pl.sh` plays from save games, `pages.sh` takes pictures of every page,
`inside.cpp` looks for pieces of the game in the finished program (`dump.js` unpacks the game for it).

## License
GPL 3, see LICENSE and package/LICENSES.txt. PPSSPP is by Henrik Rydgård and contributors. Whoever gets the program must also be able to get this source.
Final Fantasy IV belongs to Square Enix. A fan project, not affiliated with Square Enix or Sony.
