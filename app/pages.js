/* What is on the screen: the menu bar, the game, and the pages. Called every frame. */
var W = 0;   /* room for cards on this page */
function h1(t, sub) { ui.text(t, 3); if (sub) ui.text(sub, 1); ui.space(4); }
function note(t) { ui.text(t, 1); }
function lab(t) { ui.text(t, 1, null, false); }
function card(id, fn, w) { ui.child(id, w || 0, 0, 1); fn(); ui.endChild(); }
function btn(t, w, kind, on) { return ui.button(t, kind || 0, w || 0, on === undefined ? true : on); }
/* a small title over a box, boxes side by side */
function field(name, fn) { ui.group(); lab(name); fn(); ui.endGroup(); ui.same(14); }
function endFields() { ui.dummy(0, 0); }
/* things in rows that wrap */
function flow(list, w, fn, gap) { gap = gap || 8; var room = ui.avail()[0], n = Math.max(1, Math.floor((room + gap) / (w + gap))); list.forEach(function (x, i) { if (i % n) ui.same(gap); fn(x, i); }); }
/* a button that has to be pressed twice */
var arm = {};
function twice(id, t, again, kind) { var on = arm[id] && H.now() - arm[id] < 5; if (!btn((on ? again : t) + '##' + id, 0, on ? 3 : kind === undefined ? 2 : kind)) return false; if (on) { delete arm[id]; return true; } arm[id] = H.now(); return false; }
function check(t, v, fn) { var n = ui.check(t, !!v); if (n !== !!v) fn(n); }
function pick(id, opts, val, w, fn) { var i = -1; opts.forEach(function (o, k) { if (String(o[0]) === String(val)) i = k; }); var n = ui.combo(id, opts.map(function (o) { return o[1]; }), i, w); if (n !== i) fn(opts[n][0]); }
function box(id, val, max, w, fn, hint) { var v = ui.input(id, String(val), max, w, hint || ''); if (v !== null) fn(v); }
function go(p) { A.page = p; A.top = true; }
function credit(L) { ui.text('Thanks to', 1); L.forEach(function (x) { ui.same(6); ui.link(x[0], x[1]); }); }
function isNew(t) { ui.same(8); ui.text(t || 'EXPERIMENTAL', 1, '#ffc53d', false); ui.tip('New and not fully tested yet. If something looks wrong, switch it off and tell us what happened.'); }
function featCard(name, now, on, set, extra, w, can) { ui.child('f' + name, w, 0, 1); ui.dim(can === false && !on); check('##' + name, on, set); ui.endDim(); ui.same(10); ui.group(); ui.text(name, 2); note(now); if (extra) extra(); ui.endGroup(); ui.endChild(); }
function grid2(list, fn) { var room = ui.avail()[0], two = room > 620, w = two ? (room - 12) / 2 : room; for (var i = 0; i < list.length; i += 2) { fn(list[i], w); if (list[i + 1]) { if (two) ui.same(12); fn(list[i + 1], w); } } }

/* ---------- the tool's own pages, drawn with this program's widgets (dom.js, draw.js) ---------- */
function toolPage(id) {
  return function () {
    if (!A.root || A.rootOf !== id) {
      var old = A.rootOf === id && A.shown, err = false; A.rootOf = id;
      try { S.tab = id; A.root = T.view(id); } catch (e) { WEB.console.error('page ' + id, e); A.root = A.shown = null; err = true; h1(NAMES_OF[id] || 'This page'); note('This page could not be shown with the changes you have now. Undo (Ctrl + Z) brings the last ones back.'); }
      if (err) return;
      if (old) { var K = {}; old.querySelectorAll('[data-keep]').forEach(function (e) { K[e.getAttribute('data-keep')] = e; }); A.root.querySelectorAll('[data-keep]').forEach(function (e) { var o = K[e.getAttribute('data-keep')]; if (o && o.tag === e.tag) e.replaceWith(o); }); }
      WEB.setRoot(A.root); A.late = old ? 2 : 0; if (!old) A.shown = A.root;
    }
    /* the new page fills itself in a moment later: until then the one before stays, so nothing flickers */
    if (A.late > 0) A.late--; else if (A.shown !== A.root) { A.shown = A.root; A.shown.querySelectorAll('.mapbox').forEach(function (b) { b._want = 2; }); }
    DRAW.page(A.shown, ui.avail()[0]);
  };
}
/* ---------- PLAY ---------- */
function tiles(L, h, fn) { var room = ui.avail()[0], n = Math.min(L.length, room > 760 ? L.length > 5 ? 6 : 5 : 3), w = Math.floor((room - 12 * (n - 1)) / n); L.forEach(function (x, i) { if (i % n) ui.same(12); fn(x, w, h); }); }
function pageRules() {
  h1('Features', 'Switches that change how the game plays. Everything from the FF4 PSP Creator. All off is the original game.');
  var P = T.presets(), cur = P.filter(T.match)[0], R = {}; T.rows().forEach(function (r) { R[r.id] = r; }); T.warm();
  ui.text('Quick picks', 2); tiles(P, 66, function (p, w, h) { if (ui.tile('lv' + p.id, '', 0, 0, p.name + '\n' + p.about, cur === p, false, w, h)) { T.rows().forEach(function (r) { var v = p.want(r); if (v !== null && r.get() !== v) r.set(v); }); T.rows().forEach(function (r) { var v = p.want(r); if (v !== null && r.get() !== v) r.set(v); }); changed(); toast('“' + p.name + '” is set. Your own maps, words and numbers stay as they are.'); } }); ui.space(6);
  function sw(id, words, w, extra, can) { var r = R[id], on = r.get(); featCard(r.name, words || r.info, on, function (v) { r.set(v); changed(); }, extra, w, can); }
  ui.text('Helpers and items', 2); grid2(['glow', 'ff2heal'], function (id, w) { sw(id, id === 'glow' ? 'A soft light on every square that hides an item, so you can spot it if you look closely.' : 'Like the 1991 Super Nintendo release: one item called Heal, 100 gil, cures everything except KO. It takes the place of Eye Drops, Antidote, Echo Herbs, Gold Needle, Maiden’s Kiss, Mallet, Diet Ration and Cross in every shop, chest and monster drop. Remedy and Phoenix Down stay.', w, id === 'glow' ? function () { if (T.glow()) pick('glw', [[1, 'Very faint'], [2, 'A little easier to see']], T.glow(), 220, function (v) { setGlow(+v); }); } : null); });
  ui.space(4); ui.text('Your party', 2); note('A level 1 start and Golbez need room in the game. “Final Fantasy IV only” makes that room, so switch it on first.');
  var only = T.optOn('ff4only'), hs = T.hero();
  grid2(['ff4only', 'lv1', 'golbez'].concat(hs.golbez ? ['golbezJoin'] : []), function (id, w) {
    if (id === 'ff4only') sw(id, 'Interlude and The After Years are taken off the start menu. That frees room for more: new gear, chests, doors and rooms, a level 1 start and Golbez.', w);
    else if (id === 'lv1') sw(id, 'Every hero who normally joins at a higher level joins at level 1 with 0 EXP and grows from there. They keep their gear and spells. At their old level they are about as strong as they used to be.', w, hs.lv1 && !only ? need : null, only);
    else if (id === 'golbez') sw(id, 'Gets Golbez ready as a level 1 hero with Attack, Black Magic and Items. He joins where one of your own events brings him in (Maps, Event), or by himself with the switch beside this one.', w, hs.golbez && !only ? need : null, only);
    else sw(id, 'Golbez joins right after the opening Red Wings scene.', w); });
  function need() { ui.text('Needs “Final Fantasy IV only”. Switch that on, or switch this off.', 1, '#ffb340'); }
  ui.space(4); note('Good to know: every changed game also gets the Creator’s smaller clay pots, the same as on the web page. Start a new game after big changes: a saved game keeps its old heroes and opened chests.');
}
var RZ = { code: '', name: '' };
function rzOff(p) { return p.on === false; }
function rzSet(o, words) { var z = T.rz.now(); Object.assign(z, copy(o)); if (z.on && !z.seed) z.seed = T.rz.seed(); delete z.base; changed(); if (words) toast(words); }
function pageRnd() {
  var z = T.rz.now(), P = T.rz.suggested(), cur = P.filter(T.rz.match)[0], mine = T.rz.mine(); T.warm();
  h1('Randomizer', 'Set up your game first, then roll on top of it. The same seed always gives the same game, so a friend can play yours.');
  tiles(P, 74, function (p, w, h) { if (ui.tile('rz' + p.id, '', 0, 0, p.name + '\n' + p.about, cur === p, false, w, h)) rzSet(p.on ? { on: true, lvl: String(p.lvl), o: p.o } : { on: false }); });
  card('rnd1', function () { box('rzc', RZ.code, 40, 300, function (v) { RZ.code = v; }, 'Paste a friend’s code: FF4R-...'); ui.same(); if (btn('Load code')) { var r = T.rz.read(RZ.code); if (!r) toast('That isn’t a randomizer code. It looks like FF4R-2F-K4QZ8A.', true); else { RZ.code = ''; rzSet({ on: true, lvl: r.lvl, o: r.o, seed: r.seed }, 'Your friend’s rolls are set. Press Play to start.'); } } if (z.on) { ui.same(); if (btn('Copy my code', 0, 2)) { H.copy(T.rz.code(z)); toast('Your code ' + T.rz.code(z) + ' is copied. Send it to a friend.'); } } });
  if (z.on) card('rnd2', function () { field('Seed', function () { box('seed', z.seed, 12, 160, function (v) { rzSet({ seed: T.rz.clean(v) || T.rz.seed() }); }); ui.same(); if (btn('New seed')) rzSet({ seed: T.rz.seed() }); }); field('How far the rolls go', function () { pick('lvl', T.rz.levels, z.lvl, 160, function (v) { rzSet({ lvl: v }); }); }); endFields(); });
  if (z.on) { ui.text('What it rolls', 2); grid2(T.rz.parts(), function (p, w2) { featCard(p[1], p[2], !!(z.o && z.o[p[0]]) && !p[3], function (v) { var o = copy(z.o || {}); o[p[0]] = v; rzSet({ o: o }); }, null, w2, !p[3]); });
    if (ui.fold('What this seed rolls (spoilers)')) { if (!T.rz.ctx()) { T.rz.ready().catch(function () {}); note('Reading your game...'); } else { if (RZ.key !== A.last) { RZ.key = A.last; try { RZ.sp = T.rz.rolled(); } catch (e) { RZ.sp = ['Not available for this setup.']; H.log('rolled: ' + e.stack); } } RZ.sp.forEach(function (t) { note('•  ' + t); }); } } }
  ui.text('Your randomizers', 2); card('rzm', function () { if (!mine.length) note('None yet. Switch the randomizer on, give your rolls a name and keep them here, seed and all.');
    mine.forEach(function (p, i) { ui.push('rm' + i); ui.frameText(); ui.text(p.name, 0, null, false); ui.same(16); if (btn('Load')) rzSet({ on: true, lvl: p.lvl, o: p.o, seed: p.seed }, '“' + p.name + '” is set, seed ' + p.seed + '.'); ui.same(); if (z.on && twice('ru' + i, 'Update', 'Press again to update')) { mine[i] = { name: p.name, lvl: z.lvl, o: copy(z.o), seed: z.seed, t: new Date().toISOString() }; T.rz.keep(mine); } if (z.on) ui.same(); if (btn('Share code', 0, 2)) { H.copy(T.rz.code(p)); toast('Code for “' + p.name + '” copied.'); } ui.same(); if (twice('rd' + i, 'Delete', 'Press again to delete')) { mine.splice(i, 1); T.rz.keep(mine); } ui.pop(); });
    if (z.on && mine.length < 6) { box('rzn', RZ.name, 40, 240, function (v) { RZ.name = v; }, 'Name these rolls'); ui.same(); if (btn('Save mine')) { var nm = RZ.name.trim(); if (!nm) toast('Give your rolls a name first.', true); else { mine = mine.filter(function (p) { return p.name !== nm; }); mine.push({ name: nm, lvl: z.lvl, o: copy(z.o), seed: z.seed, t: new Date().toISOString() }); T.rz.keep(mine); RZ.name = ''; toast('Kept as “' + nm + '”.'); } } } });
  ['Nothing you made is changed: switch the randomizer off and your game is back.', 'Start a new game after you change the rolls. An old save keeps its heroes and opened chests.', 'Chests and shops you set yourself stay the way you made them.', 'Bosses, story fights and key items are never rolled.', 'The codes work both ways between this program and the FF4 PSP Creator.'].forEach(function (t) { note('•  ' + t); });
}

/* ---------- save games ---------- */
var NS = { name: '' };
function pageSaves() {
  var G = saves(), cw = coverWidth(); ui.group(); coverView(cw); ui.endGroup(); ui.same(26); ui.child('savr', 0, 0, 5); bigName(cw);
  if (btn('Back to Home', 0, 2)) { A.page = 'home'; A.top = true; } if (HO.at !== 'saves') ui.focus(!!(A.pad || H.navAt()[2])); ui.text('Who’s playing?', 3); note('Each save game keeps its own changes and settings, so you come back to the game just the way you left it.'); ui.space(4);
  G.list.forEach(function (c) { ui.push('sg' + c.id); card('sg', function () { ui.group(); ui.text(c.name, 2); note((c.where || 'Title screen') + '   ' + when(c.at) + (c.n ? '   ' + c.n + ' change' + (c.n === 1 ? '' : 's') : '')); ui.endGroup(); ui.right(230); if (btn('Play', 90, 1)) A.after = function () { openSave(c); }; ui.same(); if (twice('sd' + c.id, 'Delete', 'Press again')) A.after = function () { dropSave(c); toast(c.name + ' is gone.'); }; }); ui.pop(); });
  card('sgn', function () { ui.text('New save game', 2); note('It starts with what is picked on Home.'); box('sgname', NS.name, 24, 260, function (v) { NS.name = v; }, 'Your name'); ui.same(); if (btn('Start', 90, G.list.length ? 0 : 1)) { var n = NS.name.trim(); if (!n) toast('Type a name first.', true); else { NS.name = ''; A.after = function () { newSave(n); }; } } });
  if (btn('Play without a save game', 0, 2)) A.after = function () { openSave(null); }; ui.endChild();
}

/* ---------- SHARE ---------- */
var SV = { name: '', code: '' };
function pageSave() {
  var L = changeList(), n = changeCount(); h1('Save and share', n ? 'What you changed: ' + n + ' thing' + (n === 1 ? '' : 's') : 'No changes yet. Your game is the original right now.');
  if (n) card('chg', function () { L.forEach(function (t, i) { ui.push('c' + i); ui.text('•  ' + (t.length > 220 ? t.slice(0, 217) + '...' : t), 0); if (t.length > 220) ui.tip(t.slice(0, 1500)); ui.pop(); }); });
  ui.text('Your game', 2); card('sign', function () { field('Name', function () { box('fname', S.st.fname || '', 60, 300, function (v) { S.st.fname = v.trim(); changed(); }, 'My Final Fantasy IV'); }); endFields();
    if (btn('Save patch to share (BPS)', 0, 1)) A.after = function () { saveAs('bps'); }; ui.same(); if (btn('Save game file (just for you)')) A.after = function () { saveAs('iso'); }; ui.same(); if (btn('Save settings', 0, 2)) saveAs('json'); ui.same(); if (btn('Open settings', 0, 2)) { var f = H.open('Open settings', 'Settings|*.json'); if (f && f.data) takeSettings(f.data); }
    note('The patch (16 to 20 MB) is the one to share. Your friend opens it here with File, Open, or puts it on their own disc file with a BPS patcher. Please don’t share the whole game file. Settings files work in the FF4 PSP Creator too.'); });
  ui.text('Your presets', 2); card('pre', function () { var P = presets(); if (!P.length) note('No presets yet. Set up your game, give it a name and save it here.');
    P.forEach(function (p, i) { ui.push('p' + i); var eq = p.key === undefined ? (p.key = keyOf(mergeState(JSON.parse(p.json)))) === A.key : p.key === A.key; ui.frameText(); ui.text(p.name, 0, null, false); ui.same(16); if (btn('Load', 0, 0, !eq)) { replaceMain(JSON.parse(p.json)); toast('“' + p.name + '” is set. Press Play to start it.'); } ui.same(); if (!eq && twice('pu' + i, 'Update', 'Press again to update')) { P[i].json = JSON.stringify(S.st); P[i].key = undefined; pSet(P); toast('“' + p.name + '” is up to date.'); } if (!eq) ui.same(); if (btn('Share code', 0, 2)) { H.copy(seedMake(p.name, JSON.parse(p.json))); toast('Share code for “' + p.name + '” copied. Send it to a friend.'); } ui.same(); if (twice('pd' + i, 'Delete', 'Press again to delete')) { P.splice(i, 1); pSet(P); } ui.pop(); });
    if (P.length < 6) { box('pname', SV.name, 40, 240, function (v) { SV.name = v; }, 'Name this setup'); ui.same(); if (btn('Save preset')) { var nm = SV.name.trim(); if (!nm) toast('Give your preset a name first.', true); else { P = P.filter(function (p) { return p.name !== nm; }); P.push({ name: nm, json: JSON.stringify(S.st), t: new Date().toISOString() }); pSet(P); SV.name = ''; toast('Saved this setup as “' + nm + '”.'); } } } else note('You can keep 6 presets. Delete one to make room.');
    ui.space(4); box('code', SV.code, 900000, 420, function (v) { SV.code = v; }, 'Paste a share code: FF4PC-...'); ui.same(); if (btn('Load code')) { try { var q = seedRead(SV.code); if (presets().length < 6) { var Q = presets().filter(function (p) { return p.name !== q.n; }); Q.push({ name: q.n, json: JSON.stringify(q.s) }); pSet(Q); } replaceMain(q.s); SV.code = ''; toast('Loaded “' + q.n + '” from the code. Press Play to start it.'); } catch (e) { toast(e.message, true); } }
    note('These codes hold a whole setup and open in this program. For the web page, use Save settings (a file) or the randomizer’s own code.'); });
  if (n && twice('all', 'Reset everything', 'Press again to undo every change', 3)) { replaceMain(T.fresh()); toast('Everything is back to the original game. Undo brings your changes back.'); }
}
/* ---------- SETTINGS ---------- */
var SCALES = [[1, 'As on the PSP'], [2, '2 times sharper'], [3, '3 times sharper'], [4, '4 times sharper'], [5, '5 times sharper'], [6, '6 times sharper']];
function pageVideo() {
  h1('Video'); card('vid', function () {
    field('Information beside the game', sidePick); field('Sun and shadows (F8)', function () { pick('sun', SUNS, OPT.sun, 230, setSun); }); endFields(); note(SUN_NOTE[OPT.sun] + (OPT.sun === 'off' ? '' : ' ' + SUN_WHERE)); ui.space(2); check('Numbers beside the game (F4)', OPT.stats, flipStats); ui.space(2); check('Full screen (F11)', OPT.full, setFull); ui.space(2);
    field('Screen filter', function () { pick('flt', FILTERS.map(function (t, i) { return [i, t]; }), OPT.filter, 200, function (v) { OPT.filter = +v; saveOpt(); }); }); field('Shape', function () { pick('shp', [[0, 'As on the PSP'], [1, 'Fill the window'], [2, 'Whole pixels only']], OPT.shape, 190, function (v) { OPT.shape = +v; saveOpt(); }); }); field('Drawing', function () { pick('scl', SCALES, OPT.scale, 190, function (v) { OPT.scale = +v; H.scale(OPT.scale); saveOpt(); }); }); field('Menus and pages', function () { pick('uis', [[0, 'Automatic size'], [1, '100%'], [1.25, '125%'], [1.5, '150%'], [1.75, '175%'], [2, '200%'], [2.5, '250%']], OPT.ui, 170, function (v) { OPT.ui = +v; if (!OPT.ui) H.uiScale(A.ui0); saveOpt(); }); }); endFields(); note(FILTER_NOTE[OPT.filter] || ''); if (H.isOn()) { ui.space(4); ui.child('peek', Math.min(ui.avail()[0], 760), 432, 5); ui.game(OPT.filter, OPT.shape); ui.endChild(); } });
}
function sidePick() { pick('sde', (OPT.stats ? [[-1, 'Numbers (F4)']] : []).concat(SIDES.map(function (t, i) { return [i, t]; })), sideAt(), 230, function (v) { setSide(+v); }); }
var RACE_DEL = false;
function pageRace() {
  h1('Speedrun', 'A clock with a split for each new place of the story. It starts by itself with New Game in Final Fantasy IV.');
  var N = H.raceNow(), cats = H.raceCats(), cat = cats.filter(function (x) { return x[0] === OPT.run; })[0] || cats[0];
  card('rc', function () {
    check('Speedrun timer', !!OPT.race, function (v) { if (v && !OPT.side) { OPT.side = 2; OPT.stats = false; } setRace(v); }); ui.space(2);
    field('Run', function () { pick('rcat', cats.map(function (x) { return [x[0], x[1]]; }), cat[0], 200, function (v) { OPT.run = v; saveOpt(); }); });
    field('Clock', function () { pick('rclk', [[0, 'Real time'], [1, 'Time in the game']], OPT.gt ? 1 : 0, 200, function (v) { OPT.gt = !!+v; saveOpt(); }); }); field('Information beside the game', sidePick); endFields();
    note(cat[2] + '. ' + (OPT.gt ? 'This clock stands still while the program is paused.' : 'Real time goes on in pauses and in these pages.')); note('While it runs, going back to a spot and faster speeds are off. Close the program and the run goes on next time. The Interlude and The After Years have no timer yet.');
    if (OPT.race) { ui.space(4); ui.text(N[0] === 1 ? 'Running: ' + clockText(N[1] / 1000) : N[0] === 2 ? 'Finished: ' + clockText(N[1] / 1000) : 'Ready. Start a new game.', 0, '#ffb340'); if (N[3]) { if (btn('The run is done', 0, 1)) raceDone(); note('Not confirmed yet: that the clock stops by itself when the credits begin. If it does not, press this button or pick it in the quick menu.'); } } });
  card('rl', function () {
    ui.text('Your times', 2); note(cat[1] + (raceTag() ? ', in the game with these changes' : ', in the original game') + '. Each kind of game has its own list.');
    var L = OPT.race ? H.racePast().sort(function (a, b) { return a[1] !== b[1] ? (a[1] ? -1 : 1) : a[1] ? a[2] - b[2] : b[3] - a[3] || a[2] - b[2]; }).slice(0, 10) : []; if (!L.length) { note(OPT.race ? 'Nothing yet.' : 'Switch the timer on to see them.'); return; }
    L.forEach(function (x, i) { ui.text((i + 1) + '.   ' + clockText(x[2] / 1000) + '   ' + (x[1] ? 'Finished' : x[3] + ' split' + (x[3] === 1 ? '' : 's')) + '   ' + x[0], 0, x[1] && !i ? '#ffb340' : undefined); });
    if (N[0] !== 1) { ui.space(4); if (!RACE_DEL) { if (btn('Delete these times', 0, 2)) RACE_DEL = true; } else { ui.text('Delete all times in this list? They can not come back.'); if (btn('Yes, delete them', 0, 2)) { RACE_DEL = false; toast(H.raceWipe() ? 'Those times are gone.' : 'They could not be deleted.'); } ui.same(8); if (btn('No, keep them', 0, 2)) RACE_DEL = false; } } });
}
function setFull(v) { OPT.full = v; saveOpt(); H.full(v); }
function pageSound() { h1('Sound'); card('snd', function () { field('Volume', function () { var v = ui.slider('vol', OPT.volume, 0, 100, 320, '%d%%'); if (v !== OPT.volume) { OPT.volume = v; saveOpt(); } }); endFields(); check('Mute (M)', OPT.mute, function (v) { OPT.mute = v; saveOpt(); }); check('Pause when I go to another window', OPT.bgPause, function (v) { OPT.bgPause = v; saveOpt(); }); }); }
var BTN = ['Cross', 'Square', 'Select', 'Start', 'Up', 'Down', 'Left', 'Right', 'Circle', 'Triangle', 'L', 'R', 'Stick up', 'Stick down', 'Stick left', 'Stick right'], BORDER = [4, 5, 6, 7, 12, 13, 14, 15, 0, 8, 1, 9, 10, 11, 3, 2];
var KEYS0 = ['X', 'A', 'Right Shift', 'Return', 'Up', 'Down', 'Left', 'Right', 'Z', 'S', 'Q', 'W', 'I', 'K', 'J', 'L'], PADS0 = [0, 2, 4, 6, 11, 12, 13, 14, 1, 3, 9, 10], CAP = null;
function pageControls() {
  var P = H.pads(); h1('Controls', 'Click a box, then press the key or the controller button you want. Esc cancels, B on a controller leaves a key box, and after 6 seconds it stays as it was. Both sticks of a controller pressed together (L3 and R3) open the quick menu during a game.');
  card('ctl', function () { note(P[0] || P[1] ? 'Controller: ' + P.filter(Boolean).join(' and ') : 'No controller. Plug one in and it shows up here.'); if (!ui.table('ct', [['Button', 90], ['Key', 160], ['Controller', 160], ['##g', 16], ['Button##2', 80], ['Key##2', 160], ['Controller##2', 160]])) return;
    for (var i = 0; i < 8; i++) { ui.row(); [i, i + 8].forEach(function (q, s) { var b = BORDER[q]; if (s) ui.col(); ui.col(); ui.frameText(); ui.text(BTN[b], 0, null, false); [1, 2].forEach(function (k) { ui.col(); if (k === 2 && b > 11) { ui.frameText(); note('Left stick'); return; } var on = CAP && CAP.b === b && CAP.k === k, v = k === 1 ? H.keyName(OPT.keys[b]) : padName(OPT.pads[b]); if (btn((on ? (k === 1 ? 'Press a key...' : 'Press a button...') : v || 'None') + '###' + b + '.' + k, 144, on ? 1 : 0)) { CAP = { b: b, k: k, t: H.now() }; H.capture(k); } }); }); } ui.endTable(); });
  if (btn('Back to the usual controls', 0, 2)) { OPT.keys = keysDef(); OPT.pads = PADS0.slice(); saveOpt(); }
  ui.text('In the game', 2); card('how', function () { note(HOWTO); });
}
var HOWTO = 'D-pad or stick  walk\nCross  talk, open, OK\nCircle  back\nTriangle  the menu\nL and R  the next hero or page in the menus';
function padName(b) { return { a: 'A / Cross', b: 'B / Circle', x: 'X / Square', y: 'Y / Triangle', back: 'Back / Share', start: 'Start / Options', leftshoulder: 'Left bumper', rightshoulder: 'Right bumper', dpup: 'D-pad up', dpdown: 'D-pad down', dpleft: 'D-pad left', dpright: 'D-pad right', leftstick: 'Left stick press', rightstick: 'Right stick press', guide: 'Guide' }[H.padName(b)] || H.padName(b); }
function keysDef() { return KEYS0.map(function (n) { return n ? H.keyCode(n) : 0; }); }
function gotButton(kind, v) { if (!CAP) return; var c = CAP; CAP = null; if (kind === 3) return; var L = kind === 1 ? OPT.keys : OPT.pads; L.forEach(function (x, i) { if (x === v) L[i] = kind === 1 ? 0 : -1; }); L[c.b] = v; saveOpt(); }
/* ---------- HELP ---------- */
function pageKeys() { h1('Keys and help'); card('keys', function () { note(KEYS_TEXT); }); ui.text('How the changes work', 2); card('hc', function () { note('Everything you switch on or edit is only a list of changes. Your own disc file is never touched. Press Play and the program lays the changes over your file while the game reads it, with the same bytes the FF4 PSP Creator would write.\n\nThe game’s own saves belong to your save game here and still work when you change things. Big changes, like heroes, chests and new rooms, are best tried from a new game.\n\nA spot saved with F6 remembers the changes it was saved with. Go back to it and the game has those changes again. Your newest changes wait behind Play.'); });
  ui.text('Something wrong?', 2); card('hw', function () { note('The game does not start: check that your disc file is an unchanged US copy (ULUS10560), 880,771,072 bytes.\nThe picture is slow: under Video, set Drawing to a lower number and the filter to Sharp pixels, and switch Sun and shadows off.\nA feature marked not seen in the game yet: it comes from the Creator the same way. If it goes wrong, switch it off and press Play.'); }); }
function pageAbout() {
  h1('Final Fantasy IV Complete Collection PC', 'Version ' + VERSION + ', with the FF4 PSP Creator ' + T.version + '. A fan project. The game itself comes from your own disc.');
  card('ab', function () { note('Not affiliated with, endorsed by or sponsored by Square Enix, Sony or anyone else who made or owns a piece of this game. Final Fantasy IV belongs to Square Enix. Nothing of the game is in this program, and nothing of the PSP’s own software: it plays the disc file you choose. If you pass the program on, leave out your disc file and your saves.\n\nYour options, saves and spots are kept in: ' + H.folder() + (OPT.disc ? '\nYour disc file: ' + OPT.disc : '')); if (btn('Use another copy of the game file', 0, 2)) openAny(); });
  ui.text('Thanks', 2); card('th', function () { [['PPSSPP, by Henrik Rydgård and everyone who works on it', 'https://www.ppsspp.org', 'the PSP inside this program (GPL).'], ['SDL, Dear ImGui, QuickJS-ng, miniz, stb, Inter', 'https://github.com/ocornut/imgui', 'the window, the menus and the letters.'], ['Source code', 'https://github.com/AiRetroGames/ff4-psp-pc', 'This program is free software under the GNU GPL, version 3. You may share it and change it, and you can ask for its source. See LICENSES.txt.']].forEach(function (c) { ui.link(c[0], c[1]); note(c[2]); }); });
}
var NAV = [['PLAY', [['rules', 'Features', pageRules], ['rnd', 'Randomizer', pageRnd]]],
  ['CREATE', [['maps', 'Maps'], ['items', 'Gear, items, magic'], ['heroes', 'Heroes'], ['monsters', 'Monsters'], ['text', 'Text and dialogue'], ['title', 'Start screen']]],
  ['SHARE', [['save', 'Save and share', pageSave]]], ['SETTINGS', [['video', 'Video', pageVideo], ['sound', 'Sound', pageSound], ['controls', 'Controls', pageControls], ['race', 'Speedrun', pageRace]]], ['HELP', [['keys', 'Keys and help', pageKeys], ['about', 'About', pageAbout]]]];
var PAGES = {}, NAMES_OF = {}, WIDE = { maps: 1, items: 1, heroes: 1, monsters: 1, text: 1 }; NAV.forEach(function (G) { G[1].forEach(function (p) { PAGES[p[0]] = p[2] || toolPage(p[0]); NAMES_OF[p[0]] = p[1]; }); });
/* the tool's names for pages that are the program's own here */
var TOOL_PAGE = { phelp: 'rules', feats: 'rules', savetab: 'save', home: 'rules' };
go = function (p) { p = TOOL_PAGE[p] || p; A.page = PAGES[p] ? p : 'rules'; A.top = true; redraw(); };
function menuPage(id, t) { if (ui.item(t, '', A.page === id, !!S.g)) { A.page = id; A.top = true; } }
function menuGroup(i) { NAV[i][1].forEach(function (p) { menuPage(p[0], p[1]); }); }
function menus() {
  if (!ui.menuBar()) return; var on = H.isOn(), other = A.run && A.run.name;
  if (ui.menu('File')) { if (ui.item('Home', '', A.page === 'home', !!S.g)) goHome(); if (ui.item('Save games...', '', false, !!S.g)) saveList(); ui.sep(); if (ui.item('Open game, patch or settings...', 'Ctrl+O')) openAny(); if (other && ui.item('Back to my game')) backHome(); ui.sep(); if (ui.item('Save patch to share (BPS)...', '', false, !!S.g)) A.after = function () { saveAs('bps'); }; if (ui.item('Save game file...', '', false, !!S.g)) A.after = function () { saveAs('iso'); }; if (ui.item('Save settings...', '', false, !!S.g)) saveAs('json'); if (ui.item('Presets and share codes...', '', false, !!S.g)) menuGo('save'); ui.sep(); if (ui.item('Exit', 'Alt+F4')) H.quit(); ui.endMenu(); }
  if (ui.menu('Game', on)) { if (ui.item(A.paused ? 'Go on' : 'Pause', 'P', A.paused)) A.paused = !A.paused; if (ui.item('Reset')) resetGame(); ui.sep(); if (ui.item('Save my spot', 'F6')) saveState(OPT.slot); if (ui.item('Back to my spot', 'F7')) loadState(OPT.slot); [['Save in slot', saveState], ['Load slot', loadState]].forEach(function (x) { if (ui.menu(x[0])) { for (var i = 1; i < 7; i++) if (ui.item('Slot ' + i, slotTime(i), i === OPT.slot)) x[1](i); ui.endMenu(); } }); ui.sep(); if (ui.menu('Speed')) { [1, 2, 4].forEach(function (n) { if (ui.item(n === 1 ? 'Normal' : n + ' times', n === 1 ? '' : 'hold Tab = 4 times', (A.speed || 1) === n)) { A.speed = n; H.speed(n); } }); ui.endMenu(); } ui.endMenu(); }
  if (ui.menu('Edit', !!S.g)) { if (ui.item('Undo', 'Ctrl+Z', false, !!A.undo.length)) undo(); if (ui.item('Redo', 'Ctrl+Y', false, !!A.redo.length)) redo(); ui.sep(); menuGroup(1); ui.endMenu(); }
  if (ui.menu('Options', !!S.g)) { menuGroup(0); ui.sep(); menuGroup(3); ui.endMenu(); }
  if (ui.menu('View')) { if (ui.item('Full screen', 'F11', OPT.full)) setFull(!OPT.full); if (ui.item('Numbers beside the game', 'F4', OPT.stats)) flipStats(); if (ui.menu('Information beside the game')) { SIDES.forEach(function (t, i) { if (ui.item(t, '', sideAt() === i)) setSide(i); }); ui.endMenu(); } if (ui.item('Speedrun timer', '', !!OPT.race)) setRace(!OPT.race); ui.sep(); if (ui.menu('Screen filter')) { FILTERS.forEach(function (t, i) { if (ui.item(t, '', OPT.filter === i)) { OPT.filter = i; saveOpt(); } }); ui.endMenu(); } if (ui.menu('Sun and shadows')) { SUNS.forEach(function (x) { if (ui.item(x[1], x[0] === 'cycle' ? 'F8' : '', OPT.sun === x[0])) setSun(x[0]); }); ui.endMenu(); } if (ui.menu('Window size', !OPT.full)) { [1, 2, 3, 4].forEach(function (k) { if (ui.item(k === 1 ? 'PSP size' : k + ' times')) { var z = H.winSize(); H.size(480 * k + (OPT.stats ? 240 : OPT.side ? A.stripW || 0 : 0), 272 * k + Math.round(z[2])); } }); ui.endMenu(); } ui.endMenu(); }
  if (ui.menu('Help', !!S.g)) { menuGroup(4); ui.endMenu(); }
  if (on) { var s = (other ? other : C ? C.name : '') + (A.paused ? '   Paused' : ''); if (s) { ui.right(300); ui.text(s, 1, null, false); } }
  ui.endMenuBar();
}
function menuGo(p) { A.page = p; A.top = true; }
/* back from a patch to your own game, where you left it */
function backHome() { H.stop(); A.run = null; HO.key = ''; openSave(C); }
function side() {
  ui.child('side', 214, -0.01, 2); var other = A.run && A.run.name, d = isDirty(), n = changeCount();
  if (btn(other ? 'Play my game' : d ? (A.run ? 'Play with changes' : 'Play') : 'Back to the game', ui.avail()[0], 1)) { if (other) A.after = backHome; else if (d) A.after = function () { contGame(); }; else A.page = null; }
  ui.text(other ? '' : !d ? (n ? n + ' change' + (n === 1 ? '' : 's') + ' in this game' : 'The original game') : A.run ? (n ? n + ' change' + (n === 1 ? '' : 's') + '. ' : '') + 'The game starts again with them.' : '', 1);
  if (d && A.run) { if (btn(other ? 'Back to ' + (other.length > 16 ? 'the patch' : other) : 'Go on without them', ui.avail()[0], 2)) A.page = null; } ui.tight(true);
  ui.space(3); if (ui.nav('Home', false, '')) goHome(); ui.space(3); lab('SAVE GAME'); ui.space(2); if (ui.nav(C ? 'All save games' : 'Save games', false, C ? C.name.slice(0, 10) : '')) saveList();
  NAV.forEach(function (G) { ui.space(3); lab(G[0]); ui.space(2); G[1].forEach(function (p) { var at = A.page === p[0]; if (ui.nav(p[1], at, '')) menuGo(p[0]); if (at && QM.at !== p[0]) { QM.at = p[0]; ui.focus(!!(A.pad || QM.show || H.navAt()[2])); QM.show = false; } }); }); ui.tight(false); ui.endChild();
}
function welcome() {
  ui.page(false); var v = ui.avail(), w = Math.min(900, v[0] - 40), cw = coverWidth(); ui.cursor((v[0] - w) / 2, Math.max(20, v[1] / 2 - 220)); ui.child('welcome', w, 0, 1); ui.group(); coverView(cw); ui.endGroup(); ui.same(26); ui.child('welr', 0, 0, 5); bigName(cw); ui.space(6); ui.text('Choose your own copy of the game to start: ' + GAME + ' for the PSP, US version (ULUS10560), as an .iso file made from your UMD.'); ui.space(6); if (btn('Choose your game file...', 260, 1)) openAny(); ui.space(4); note('You can also drop the file on this window, or put it next to the program. It is only ever read, stays where it is and is never sent anywhere. Next time the game opens by itself.'); ui.endChild(); ui.endChild(); ui.endPage();
}
/* ---------- the game, and what is beside it (F4) ---------- */
function gameView(bar) {
  ui.page(true, bar); if (!OPT.stats && !OPT.side) { ui.game(OPT.filter, OPT.shape, OPT.race ? 1 : 0); ui.endPage(); return; } if (!OPT.stats) { stripView(); ui.endPage(); return; }
  ui.child('gm', ui.avail()[0] - 240, -0.01, 4); ui.game(OPT.filter, OPT.shape, OPT.race ? 1 : 0); ui.endChild(); ui.same(0); ui.child('st', 0, -0.01, 6); statsView(); ui.endChild(); ui.endPage();
}
/* the strips: 0 all of it, 1 the party, 2 the timer (or place and gold while no run is going) */
function stripView() {
  var L = SIDE_W[OPT.side], all = ui.avail()[0]; tellStrip(); ui.strip(0, L.reduce(function (a, b) { return a + b; }, 0)); var w = L.map(function (x) { return ui.strip(x); }), sum = w.reduce(function (a, b) { return a + b; }, 0); A.stripW = Math.round(sum);
  function st(i, left, part) { ui.child('st' + i, w[i], -0.01, 4); ui.strip(L[i], left, part); ui.endChild(); }
  if (OPT.side === 1) { st(0, true, 1); ui.same(0); } else if (OPT.side === 3) { st(0, true, 0); ui.same(0); }
  ui.child('gm', all - sum, -0.01, 4); ui.game(OPT.filter, OPT.shape, OPT.race ? 2 : 0); ui.endChild(); if (OPT.side === 1) { ui.same(0); st(1, false, 2); } else if (OPT.side !== 3) { ui.same(0); st(0, false, 0); }
}
function clockText(s) { s = Math.floor(s); return Math.floor(s / 3600) + ':' + ('0' + Math.floor(s / 60) % 60).slice(-2) + ':' + ('0' + s % 60).slice(-2); }
function raceDone() { if (H.raceFinish()) { A.page = null; toast('The clock has stopped.'); } }
function tellStrip() {
  if (A.toldAt && H.count() >= A.toldAt && H.count() - A.toldAt < 15) return; A.toldAt = H.count(); var p = H.peek, years = yearsOn();
  if (!playing() && !years) { H.raceInfo('Title screen', []); return; }
  var w = years ? 'The After Years' : where(); H.raceInfo(w, (years ? [] : [['Gil', String(p(0x08BFB500, 4))]]).concat([['Played', p(0x08BF73F5, 1) + ':' + ('0' + p(0x08BF73F4, 1)).slice(-2)]]));
}
function statsView() { ui.text('Right now', 3, '#8fb6ff'); ui.space(4); lab('PLACE'); ui.text(where(), 0); ui.space(4); if (playing()) { lab('SQUARE'); ui.text(H.peek(0x08C4F5F8, 2) + ', ' + H.peek(0x08C4F5FA, 2), 0); } }
/* long work: a small panel, and the window stays alive */
function waitView() {
  var w = A.wait; if (!w) return;
  w.at = w.at || H.now(); if (H.now() - w.at < 0.25 && !w.job) return; ui.panel(420); ui.text(w.t, 2); ui.progress(w.job ? w.part || 0 : -1, ''); if (w.stop && btn('Cancel', 0, 2)) { H.jobStop(); A.wait = null; toast('Stopped.'); } ui.endPage();
}
/* goes on also while the window is hidden or minimized */
function waitTick() {
  var w = A.wait, j; if (!w) return; if (w.job) { j = H.job(); if (!j || j.done) { A.wait = null; if (j) w.done(j); return; } w.part = j.part; }
  if (w.ready) { if (H.ready()) { A.wait = null; w.ready(); return; } if (!H.isOn()) { A.wait = null; toast('The game could not start.', true); } }
}
function appFrame() {
  waitTick();
  if (CAP && (H.now() - CAP.t > 6 || A.page !== 'controls')) { CAP = null; H.capture(0); }   /* nobody pressed anything: leave it as it was */
  WEB.tick(); DRAW.sweep(); if (A.job && A.wait && A.wait.seen) { var jb = A.job; A.job = null; jb(); } if (A.wait) A.wait.seen = true; var pd = H.pads().some(Boolean); if (pd !== !!A.pad) { A.pad = pd; if (pd && !QM.told) { QM.told = true; toast('Controller ready. Press both sticks together (L3 and R3) for the quick menu.'); } }
  if (A.after) { var fn = A.after; A.after = null; fn(); }
  var play = !A.page && !!S.g && H.isOn(), bar = !OPT.full || !play || ui.menuOpen() || (H.mouseY() < 34 && H.idle() < 3); if (bar) menus();
  play = !A.page && !!S.g && H.isOn(); if (QM.on && !play) qmClose(); padFor(); if (!A.page) QM.at = null; H.run(play && !A.paused && !A.blur && !QM.on && (!A.wait || !!A.wait.ready) || !!(A.wait && A.wait.ready));
  if (play) HO.play = true; else if (A.page) leftPlay();
  if (!S.g) welcome();
  else if (A.page === 'home') { if (HO.at !== 'home') { HO.focus = true; HO.naming = false; } ui.page(false); pageHome(); ui.endPage(); }
  else if (A.page === 'saves') { ui.page(false); ui.child('savp', 0, -0.01, 0); var vr = ui.avail()[0], W = Math.min(960, vr); if (vr > W) ui.cursor(24 + (vr - W) / 2, 20); ui.child('savb', W, 0, 0, true); pageSaves(); ui.space(20); ui.endChild(); ui.endChild(); ui.endPage(); }
  else if (play) { gameView(bar); if (QM.on) qmView(); }
  else {
    if (!A.page) A.page = 'home'; if (A.page === 'home') return; ui.page(false); side(); var pg = A.page && PAGES[A.page] ? A.page : 'rules'; A.lastPage = pg; if (A.wait && !A.wait.job && !PAGES[pg].own && !OWN[pg]) { ui.same(0); ui.child('mainw', 0, -0.01, 0); ui.endChild(); ui.endPage(); waitView(); showToast(); return; } ui.same(0); ui.child('main_' + pg, 0, -0.01, 0); if (A.top) { ui.scrollTop(); A.top = false; }
    DRAW.tall = ui.avail()[1]; ui.child('body', WIDE[pg] ? ui.avail()[0] : Math.min(1080, ui.avail()[0]), 0, 0, true); if (QM.into) { QM.into = false; ui.focusNext(); } PAGES[pg](); if (!WIDE[pg]) ui.space(20); ui.endChild(); ui.endChild(); ui.endPage();
  }
  HO.at = A.page; waitView();
  showToast();
}
var OWN = { race: 1, save: 1, video: 1, sound: 1, controls: 1, keys: 1, about: 1 };
function showToast() {
  var X = A.toast; if (X) { var a = H.now() - X.at; if (a > X.len) A.toast = null; else ui.toast(X.t, X.bad, Math.min(1, a / 0.15, (X.len - a) / 0.4)); }
}
function appKey(k, ctrl, alt) {
  if (A.wait) return;
  if (ctrl && k === 'O') { openAny(); return; } if (alt && k === 'Return') { setFull(!OPT.full); return; } if (H.typing() || !S.g || A.wait) return; if (A.page === 'maps' && !ctrl && !alt && WEB.key(k.length === 1 ? k.toLowerCase() : k)) return;
  if ((k === 'Left' || k === 'Right') && !ctrl && !alt) { sideStep(k.toLowerCase()); return; }
  if (ctrl && k === 'Z') undo(); else if (ctrl && k === 'Y') redo(); else if (ctrl || alt) return;
  else if (k === 'F4') flipStats(); else if (k === 'F6') saveState(OPT.slot); else if (k === 'F7') loadState(OPT.slot); else if (k === 'F8') flipSun(); else if (k === 'F11') setFull(!OPT.full);
  else if (k === 'Escape') { if (ui.menuOpen() || (A.page && H.navAt()[1] === 3)) return; if (QM.on) { qmClose(); return; } if (A.page) { if (H.isOn() && A.run) A.page = null; else if (A.page !== 'home') menuGo('home'); } else menuGo(A.lastPage || 'home'); }
  else if (!A.page && k === 'P' && !bound('P')) A.paused = !A.paused; else if (k === 'M' && !bound('M')) { OPT.mute = !OPT.mute; saveOpt(); toast(OPT.mute ? 'Sound is off.' : 'Sound is on.'); }
}
function bound(n) { return OPT.keys.indexOf(H.keyCode(n)) >= 0; }
function appBlur() { if (OPT.bgPause) A.blur = true; } function appFocus() { A.blur = false; }
function droppedFile(f) { takeFile(f); }
function appStart(f) {
  A.ui0 = H.uiScale(); OPTG = goodOpt(json('ff-options.json', {})); OPT = copy(OPTG); coverStart(); useOpt(); if (OPT.full) H.full(true);
  if (f) { takeFile(f); return; } var p = OPT.disc && H.openPath(OPT.disc) ? OPT.disc : H.find('*.iso'); if (p) openDisc(p, function () { openLast(); A.page = 'home'; });
}
function appEnd() { park(); }
