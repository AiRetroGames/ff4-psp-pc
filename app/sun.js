/* Sun and shadows (src/look.cpp): the sun, the moon, and lights in the dark. Picture only: the game never notices.
   Which places stand under the open sky is in src/place.h. Scenes that the game colors itself keep their own light. */
var SUNS = [['off', 'Off'], ['cycle', 'Day and night'], ['day', 'Moving sun, no night'], ['clock', 'Same time as this PC']];
var SUN_NOTE = { off: 'The original colors.', cycle: 'The sun moves over the land, then the moon. A whole day takes 12 minutes of play. Trees, rocks, houses and people throw shadows, water glitters, and at night your leader carries a light.', day: 'The sun goes from morning to evening and back. It never gets dark outside.', clock: 'When it is night at your place, it is night in the game.' };
var SUN_WHERE = 'Under the open sky in all three parts: the sun, shadows and the time of day. In caves, towers and houses: no sun, but your leader’s light, and the glow of torches and lava. Battles, menus, text, videos and scenes with a color of their own stay as they are.';
function sunAt() { for (var i = 0; i < SUNS.length; i++) if (SUNS[i][0] === OPT.sun) return i; return 0; }
function setSun(v) { OPT.sun = v; saveOpt(); }
function flipSun() { setSun(OPT.sun === 'off' ? 'cycle' : 'off'); toast(OPT.sun === 'off' ? 'Sun and shadows are off.' : 'Sun and shadows are on.'); }
