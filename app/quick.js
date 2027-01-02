/* ---------- the quick menu: press both sticks of a controller (L3 and R3), as in Tecmo Super Bowl PC ----------
   Up and down pick a line, left and right change it, A does it, B or both sticks again go back to the game. */
var QM = { on: false, i: 0 };
function qmLines() {
  var yes = function (v) { return v ? 'On' : 'Off'; }, step = function (v, d, n) { return (v + d + n) % n; }, sp = [1, 2, 4];
  return [['Go on', '', null, qmClose]].concat(H.raceNow()[3] ? [['The run is done', '', null, function () { qmClose(); raceDone(); }]] : [], [['Information beside the game', OPT.stats ? 'Numbers' : SIDES[OPT.side], function (d) { setSide(OPT.stats ? 0 : step(OPT.side, d, SIDES.length)); }], ['Numbers beside the game', yes(OPT.stats), flipStats], ['Speedrun timer', yes(OPT.race), function () { setRace(!OPT.race); }],
    ['Screen filter', FILTERS[OPT.filter], function (d) { OPT.filter = step(OPT.filter, d, FILTERS.length); saveOpt(); }], ['Sun and shadows', SUNS[sunAt()][1], function (d) { setSun(SUNS[step(sunAt(), d, SUNS.length)][0]); }], ['Full screen', yes(OPT.full), function () { setFull(!OPT.full); }],
    ['Volume', OPT.mute ? 'Off' : OPT.volume + '%', function (d) { var v = OPT.mute ? 0 : OPT.volume; v = Math.max(0, Math.min(100, Math.round(v / 10) * 10 + d * 10)); OPT.mute = !v; if (v) OPT.volume = v; saveOpt(); }],
    ['Game speed', (A.speed || 1) === 1 ? 'Normal' : A.speed + ' times', function (d) { A.speed = sp[step(Math.max(0, sp.indexOf(A.speed || 1)), d, 3)]; H.speed(A.speed); }],
    ['Save slot', String(OPT.slot), function (d) { OPT.slot = step(OPT.slot - 1, d, 6) + 1; saveOpt(); }],
    ['Save my spot', '', null, function () { qmClose(); saveState(OPT.slot); }], ['Back to my spot', '', null, function () { qmClose(); loadState(OPT.slot); }],
    ['All options', '', null, function () { qmClose(); go(A.lastPage && A.lastPage !== 'home' ? A.lastPage : 'rules'); }], ['Home', '', null, function () { qmClose(); goHome(); }], ['Save games', '', null, function () { qmClose(); saveList(); }]]);
}
function qmOpen() { if (A.page || !H.isOn()) return; QM.on = true; QM.i = 0; }
function qmClose() { QM.on = false; }
function qmDo(L, d) { if (L[2]) L[2](d); else if (!d && L[3]) L[3](); }
function qmView() {
  var L = qmLines(); if (QM.i >= L.length) QM.i = L.length - 1; var hit = -1;
  ui.panel(440); ui.text('Quick menu', 2); ui.tight(true); L.forEach(function (x, i) { if (ui.nav(x[0], i === QM.i, x[2] && i === QM.i ? '<  ' + x[1] + '  >' : x[1])) hit = i; }); ui.tight(false); ui.space(2); note('Up and down to pick, left and right to change, A to choose, B to go back to the game.'); ui.endPage();
  if (hit >= 0) { QM.i = hit; qmDo(L[hit], L[hit][2] ? 1 : 0); }
}
/* left or right with nothing on that side: step between the side bar and the page */
function sideStep(b) { if (A.page && A.page !== 'home' && A.page !== 'saves') QM.go = [b, 3, H.navAt()[0]]; }
/* a button of the controller, by name; 'menu' is both sticks together */
function appPad(b) {
  if (!S.g || CAP || A.wait) return;
  if (QM.on) { var L = qmLines(), n = L.length; if (b === 'up') QM.i = (QM.i + n - 1) % n; else if (b === 'down') QM.i = (QM.i + 1) % n; else if (b === 'left') { if (L[QM.i][2]) qmDo(L[QM.i], -1); } else if (b === 'right') { if (L[QM.i][2]) qmDo(L[QM.i], 1); } else if (b === 'a') qmDo(L[QM.i], L[QM.i][2] ? 1 : 0); else if (b === 'b' || b === 'menu' || b === 'start') qmClose(); return; }
  if (b === 'left' || b === 'right') sideStep(b);
  if (b === 'menu') { if (!A.page) qmOpen(); else appKey('Escape'); } else if (b === 'b' && A.page && !ui.menuOpen() && H.navAt()[1] !== 3) appKey('Escape');   /* inside the map, B only steps out of it */
}
/* the controller belongs to the game, the quick menu or the pages: once a frame */
function padFor() {
  if (QM.go && !--QM.go[1]) { var g = QM.go, at = H.navAt(); QM.go = null; if (A.page && at[0] === g[2] && at[1] === (g[0] === 'left' ? 2 : 1)) { if (g[0] === 'left') { QM.at = null; QM.show = true; } else QM.into = true; } }
  var w = QM.on ? 1 : A.page || !S.g ? 3 : 0; if (w !== QM.who) { QM.who = w; H.padUi(w > 0, w >= 2, w === 3); } }
