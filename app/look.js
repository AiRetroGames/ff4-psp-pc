/* The look: HD, and the sun, the moon and their shadows (src/look.cpp). Picture only: the game never notices.
   Which places stand under the open sky is in src/place.h. Everywhere else, and in every scene that the game colors itself, the game's own light stays. */
var LIGHTS = [['off', 'Off'], ['cycle', 'Day and night'], ['day', 'Moving sun, no night'], ['clock', 'Same time as this PC']];
var LIGHT_NOTE = { off: 'The original colors.', cycle: 'The sun moves over the land, then the moon. A whole day takes 12 minutes of play. Trees, rocks, houses and people throw shadows, water glitters, and at night your leader carries a light.', day: 'The sun goes from morning to evening and back. It never gets dark.', clock: 'When it is night at your place, it is night in the game.' };
var LIGHT_WHERE = 'Only under the open sky: the world map, towns, castle yards, mountains and harbors, in all three parts. Houses, caves, the world below, the Moon, the challenge dungeons, airship decks, battles, menus, videos and scenes with a color of their own keep their own light. Towns the game already shows at night stay as they are. In places only seen in story scenes, only people throw shadows.';
function lightAt() { for (var i = 0; i < LIGHTS.length; i++) if (LIGHTS[i][0] === OPT.light) return i; return 0; }
function hdOn() { return OPT.filter === 6; }
function setLight(v) { OPT.light = v; saveOpt(); }
function flipHd() { OPT.filter = hdOn() ? 0 : 6; saveOpt(); toast(hdOn() ? 'HD is on.' : 'HD is off.'); }
function flipLight() { setLight(OPT.light === 'off' ? 'cycle' : 'off'); toast(OPT.light === 'off' ? 'The moving sun is off.' : 'The moving sun is on.'); }
function fullLook(on) { OPT.light = on ? 'cycle' : 'off'; OPT.filter = on ? 6 : 0; saveOpt(); toast(on ? 'HD and the moving sun are on.' : 'The picture is the original again.'); }
