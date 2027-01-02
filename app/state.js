/* The setup: what is changed in the game, undo, building the changes, save games, and running it. After Shadowrun PC's state.js. */
var T = TOOLUI, S = T.S, VERSION = '1.5.0', GAME = 'Final Fantasy IV: The Complete Collection';
var OPT0 = { stats: false, side: 0, race: false, run: 'all', gt: false, shape: 0, filter: 0, sun: 'off', scale: 3, full: false, volume: 100, mute: false, bgPause: true, slot: 1, ui: 0, keys: null, pads: null, disc: '' };
var OPT = null, A = { page: null, run: null, paused: false, toast: null, undo: [], redo: [], last: '', key: '', keep: [] }, C = null;   /* C = the save game that is open, null = without one */
function copy(o) { return JSON.parse(JSON.stringify(o)); }
function plainObj(v) { return v !== null && typeof v === 'object' && !Array.isArray(v); }
function goodState(o) { return plainObj(o) && o.v === 1; }
function mergeState(o) { return T.mergeState(copy(o)); }
function cf(n) { return (C ? 'save-' + C.id + '-' : 'ff-') + n; }
function json(name, bad) { try { var o = JSON.parse(H.readText(name) || 'null'); return o === null ? bad : o; } catch (e) { return bad; } }
var FILTERS = ['Sharp pixels', 'Smooth', 'TV lines', 'CRT TV', 'Old TV on a cable', 'Black and white TV'], FILTER_NOTE = ['Every pixel with hard edges.', 'Soft, a little blurry.', 'Sharp, with thin dark lines.', 'Glowing lines, color strips and a curved screen.', 'Colors bleed a little, like an old antenna plug.', 'Very noir.'];
/* the program's own settings are in ff-options.json; each save game has a copy of its own. Which disc file is used is the program's alone */
var OPTG = null;
function saveOpt() { if (C) H.write(cf('options.json'), JSON.stringify(OPT, null, 1)); else { OPTG = copy(OPT); H.write('ff-options.json', JSON.stringify(OPTG, null, 1)); } useOpt(); }
function goodOpt(o) { o = Object.assign({}, OPT0, plainObj(o) ? o : {}); delete o.light; if (!FILTERS[o.filter]) o.filter = 0; if (!SUNS.some(function (x) { return x[0] === o.sun; })) o.sun = 'off'; if (!SIDES[o.side]) o.side = 0; if (!Array.isArray(o.keys) || o.keys.length !== 16) o.keys = keysDef(); if (!Array.isArray(o.pads) || o.pads.length !== 12) o.pads = PADS0.slice(); return o; }
/* the settings of the save game that is open now. The first time it takes the program's own */
function takeOpt() { var was = OPT, o = C ? json(cf('options.json'), null) : OPTG, first = C && !plainObj(o); OPT = goodOpt(copy(first ? OPTG : o)); if (first) { delete OPT.spots; delete OPT.home; } OPT.disc = OPTG.disc; oldSpot(); if (first) H.write(cf('options.json'), JSON.stringify(OPT, null, 1)); if (!OPT.ui) H.uiScale(A.ui0); if (!!was.full !== !!OPT.full) H.full(OPT.full); useOpt(); }
/* what stands beside the game. F4 has its own: the plain numbers */
var SIDES = ['Just the game', 'Party left, timer right', 'All at the right', 'All at the left', 'Slim strip'], SIDE_W = [[], [112, 128], [150], [150], [106]];
function setSide(i) { OPT.stats = false; OPT.side = i; saveOpt(); } function sideAt() { return OPT.stats ? -1 : OPT.side; }
function setRace(v) { OPT.race = v; saveOpt(); }
/* the speedrun timer: which run, and a list of times for each kind of game */
var RACE_AT = null;
function tagOf(s) { var h = 5381, i; for (i = 0; i < s.length; i++) h = (h * 33 ^ s.charCodeAt(i)) >>> 0; return h.toString(16); }
function raceTag() { return !A.run ? '' : A.run.name ? '-p' + tagOf(A.run.name) : A.run.sig === (A.plain || (A.plain = keyOf(T.fresh()))) ? '' : '-' + tagOf(A.run.sig); }
function useRace() { var k = JSON.stringify([!!OPT.race, OPT.run, !!OPT.gt, raceTag()]); if (k === RACE_AT) return; if (RACE_AT !== null && H.raceNow()[0] === 1 && !A.parked) toast(OPT.race ? 'That run is over. The timer starts again with a new game.' : 'The timer is off.'); RACE_AT = k; H.raceSetup(!!OPT.race, OPT.run, !!OPT.gt, raceTag()); }
function raceNo() { if (!OPT.race || H.raceNow()[0] !== 1) return false; toast('Not while the timer runs. Start a new game or switch the timer off first.', true); return true; }
function useOpt() { H.volume(OPT.mute ? 0 : OPT.volume); if (OPT.ui) H.uiScale(OPT.ui); H.light(OPT.sun); H.bind(OPT.keys, OPT.pads); useRace(); }
function flipStats() { OPT.stats = !OPT.stats; saveOpt(); }
function toast(t, bad) { A.toast = { t: t, bad: !!bad, at: H.now(), len: bad ? 8 : /…$/.test(t) ? 25 : 4 }; }
/* two setups that make the same game have the same key */
function keyOf(st) { return T.norm(st) + '|' + (st.rz && st.rz.on ? T.rz.code(st.rz) : ''); }
/* after every change. A step can be undone */
function changed() { A.changes = null; var j = JSON.stringify(S.st); if (j === A.last) { redraw(); return; } A.undo.push(A.last); if (A.undo.length > 60) A.undo.shift(); A.redo = []; A.last = j; A.key = keyOf(S.st); H.write(cf('setup.json'), j); redraw(); }
function useState(o) { S.st = mergeState(o); try { T.tidy(); } catch (e) {} T.dropPlaces(); A.changes = null; }
function stepTo(from, to) { if (!from.length) return; to.push(A.last); A.last = from.pop(); useState(JSON.parse(A.last)); A.key = keyOf(S.st); H.write(cf('setup.json'), A.last); redraw(); }
function undo() { stepTo(A.undo, A.redo); } function redo() { stepTo(A.redo, A.undo); }
function replaceMain(o) { useState(o); changed(); }
function loadSetup() { var s = json(cf('setup.json'), null); useState(goodState(s) ? s : T.fresh()); A.last = JSON.stringify(S.st); A.key = keyOf(S.st); A.undo = []; A.redo = []; redraw(); }
function redraw() { A.root = null; }

/* ---------- the player's disc file. It is only ever read ---------- */
function openDisc(path, after) {
  if (!H.disc(path)) { toast('That file could not be opened.', true); return; }
  A.wait = { t: 'Reading your game' }; var name = path.replace(/^.*[\\\/]/, '');
  T.open({ size: H.discSize(), read: function (at, n) { var b = H.discRead(at, n); return b ? Promise.resolve(b) : Promise.reject(new Error('it could not be read')); } }, name).then(function () { A.wait = null; A.keep = []; OPT.disc = OPTG.disc = path; H.write('ff-options.json', JSON.stringify(OPTG, null, 1)); useOpt(); artLoad(); if (after) after(); }, function (e) { A.wait = null; S.g = null; H.disc(''); toast(e.message, true); });
}

/* ---------- running the game ---------- */
function isDirty() { return !A.run || A.run.sig !== A.key; }
/* the changed pieces of the disc for a setup: done(null or { key, reps, size }). A few are kept, so going back and forth is quick */
function build(st, done) {
  var key = keyOf(st), hit = A.keep.filter(function (b) { return b.key === key; })[0]; if (hit) { done(hit); return; }
  if (key === keyOf(T.fresh())) { done({ key: key, reps: [], size: H.discSize() }); return; }   /* nothing changed: the disc as it is */
  if (A.wait) return; A.wait = { t: 'Putting your changes in' }; var t = H.now();
  A.job = function () {   /* the panel is on the screen first */
    T.build(st).then(function (r) { A.wait = null; if (!r.reps) { toast('Fix this first: ' + r.errs[0], true); done(null); return; }
      var b = { key: key, reps: r.reps, size: r.reps.size || H.discSize(), took: H.now() - t }; A.keep.unshift(b); A.keep.length = Math.min(A.keep.length, 3); done(b); }, function (e) { A.wait = null; H.log('build: ' + (e && e.stack || e)); toast('Your changes could not be put in: ' + (e && e.message || e), true); done(null); }); };
}
function start(b, st, name) {   /* the machine, with this game in it */
  H.raceNew(!!A.parked); var why = H.boot(b === true ? true : b.reps, b === true ? H.patchSize() : b.size, name ? 'ff-' + name + '-psp' : cf('psp').replace(/^ff-psp$/, 'ff-psp'), OPT.scale); if (why) { toast('The game could not start. ' + why, true); return false; }
  A.run = { sig: b === true ? '' : b.key, st: st, name: b === true ? name : '', reps: b === true ? null : b.reps, big: b === true ? 0 : b.size }; A.page = null; HO.play = true; A.paused = false; useRace(); A.parked = false; H.title((b === true ? name + ' - ' : S.st.fname ? S.st.fname + ' - ' : '') + 'Final Fantasy IV Complete Collection'); return true;
}
function playNow(quiet, then) {
  var st = JSON.stringify(S.st), n = changeCount();
  build(S.st, function (b) { if (!b || !start(b, st)) { if (then) then(false); return; } if (!quiet) toast(n ? 'Your game is on, with your changes in it.' : 'The original game is on.'); if (then) then(true); });
}
function resetGame() { var e = H.reset(); if (e) toast(e, true); A.page = null; A.paused = false; }

/* ---------- files ---------- */
function takeFile(f) {
  var n = f.name, x = (/\.([^.]*)$/.exec(n) || ['', ''])[1].toLowerCase(), base = n.replace(/\.[^.]*$/, ''), d = f.data; if (A.wait) return;
  if (/^(cso|chd|zso|dax|jso)$/.test(x)) { toast('That is a squeezed disc file (.' + x + '). Turn it into a plain .iso first (PPSSPP or maxcso can do it), then open the .iso.', true); return; }
  if (/^(zip|7z|rar)$/.test(x)) { toast('Unzip that file first, then open the file inside.', true); return; }
  if (x === 'json') { if (d) takeSettings(d); return; }
  if (x === 'bps') { if (!S.g) { toast('Load your own game first. The patch goes on top of it.', true); return; } if (!d) { toast('That file could not be read.', true); return; }
    if (!H.openBps(d)) { toast('That is not a BPS patch.', true); return; } A.wait = { t: 'Opening the patch', job: true, stop: true, done: function (j) { if (!j.ok) { toast(j.err || 'That patch could not be opened.', true); return; } park(); var id = base.replace(/[^\w-]+/g, '_').slice(0, 40) || 'patch'; if (start(true, '', id)) { A.run.name = base; toast(base + ' is on. File, Back to my game returns to yours.'); } } }; return; }
  if (x !== 'iso' && f.size !== 880771072) { toast('That isn’t a PSP game disc file. Choose your ' + GAME + ' .iso file.', true); return; }
  if (S.g) { park(); H.stop(); A.run = null; } openDisc(f.path, function () { toast('Your game is loaded.'); openLast(); A.page = 'home'; });
}
function takeSettings(d) { var o; try { o = JSON.parse(H.fromUtf8(d)); } catch (e) {} if (!S.g) { toast('Load your own game first.', true); return; } if (!goodState(o)) { toast('That is not a settings file from this game or the FF4 PSP Creator.', true); return; } replaceMain(o); toast('Settings opened. Press Play to start the game with them.'); }
function openAny() { var f = H.open(S.g ? 'Open a patch, settings or game file' : 'Choose your game file', S.g ? 'Patch, settings or game|*.bps;*.json;*.iso|All files|*.*' : 'PSP disc file|*.iso|All files|*.*'); if (f) takeFile(f); }
/* a spot remembers the setup it was saved with, so it always opens in the right game */
function spotWords() { return JSON.stringify({ key: A.run.sig, name: A.run.name, st: A.run.st, core: H.core() }); }
function saveState(i) { if (!H.isOn() || !A.run) return; if (!H.ready()) { toast('Wait until the game is up.', true); return; } if (A.run.name) { toast('This is a friend’s patch. Save inside the game itself here.', true); return; } OPT.slot = i; saveOpt(); if (H.saveState(cf('spot' + i + '.st'), spotWords())) toast('Saved your spot in slot ' + i + '.'); else toast('Your spot could not be saved.', true); }
function openSpot(file, done) {   /* done(true), or done(words) when it could not */
  var w = H.spotInfo(file), o = null; if (w === null) { done('none'); return; } try { o = JSON.parse(w); } catch (e) {} if (!o || o.core !== H.core()) { done('That spot is from another version of this program and can’t be opened. The game’s own saves always work.'); return; }
  function go() { done(H.loadState(file) ? true : 'That spot could not be opened.'); }
  if (A.run && !A.run.name && A.run.sig === o.key && H.isOn()) { if (H.ready()) { go(); return; } }
  var st = mergeState(JSON.parse(o.st)); build(st, function (b) { if (!b || !start(b, o.st)) { done('That spot could not be opened.'); return; } A.wait = { t: 'Going back to your spot', ready: function () { go(); } }; });
}
function loadState(i) { if (!S.g || A.wait || raceNo()) return; OPT.slot = i; saveOpt(); var was = A.run && A.run.sig; openSpot(cf('spot' + i + '.st'), function (r) { if (r === true) { A.page = null; A.paused = false; toast('Back to your spot in slot ' + i + '.' + (A.run.sig !== was ? ' The game has the changes it had back then.' : '')); } else toast(r === 'none' ? 'Slot ' + i + ' is empty.' : r, true); }); }
function when(t) { if (!t) return 'empty'; var d = new Date(t * 1000), h = d.getHours(); return ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][d.getMonth()] + ' ' + d.getDate() + ', ' + (h % 12 || 12) + ':' + ('0' + d.getMinutes()).slice(-2) + (h < 12 ? ' AM' : ' PM'); }
function slotTime(i) { return when(H.time(cf('spot' + i + '.st'))); }

/* ---------- save games: each has a name, its own changes, its own folder of the game's saves, its spots, and goes on right where you left it ---------- */
var SG = null;
function saves() { if (!SG) { SG = json('ff-saves.json', null); if (!SG || !Array.isArray(SG.list)) SG = { list: [], next: 1 }; } return SG; }
function savesWrite() { H.write('ff-saves.json', JSON.stringify(SG, null, 1)); }
/* The exact spots: one for every version of the game that was played in this save game, so a change to the game never costs the spot from before it.
   OPT.spots = { kind: { at, where, f: its file, r: the file of its speedrun, sig: what was saved inside the game then } }. The spot itself knows its changes */
function spots() { return plainObj(OPT.spots) ? OPT.spots : {}; }   /* none yet for a moment while the disc is opened */
function oldSpot() {   /* before 1.4.0 there was one, resume.st: it stays where it is. Its place was often called Title screen by mistake, so that name is left out */
  if (plainObj(OPT.spots)) return; OPT.spots = {}; var f = cf('resume.st'), w = H.time(f) ? H.spotInfo(f) : null, o = null; try { o = JSON.parse(w); } catch (e) {} if (!o || !o.key) return;
  OPT.spots[tagOf(o.key)] = { at: C ? C.at : H.time(f), where: C && C.where !== 'Title screen' ? C.where || '' : '', f: 'resume.st', r: 'race.txt' }; }
function park() {
  if (!A.run || A.run.name || !H.isOn() || !H.ready()) return; var k = tagOf(A.run.sig), w = where(), P = spots(), f = 'resume-' + k + '.st', now = H.wall();
  if (w === 'Title screen' && P[k] && P[k].where !== w && H.time(cf(P[k].f))) { if (C) { C.at = now; savesWrite(); } return; }   /* the title screen is no spot to come back to when there is a better one */
  if (!H.saveState(cf(f), spotWords())) return; H.raceKeep(cf('race-' + k + '.txt')); A.parked = true; P[k] = { at: now, where: w, f: f, r: 'race-' + k + '.txt', sig: H.savedSig(cf('psp')) }; HO.key = ''; saveOpt(); if (C) { C.at = now; C.where = w; C.n = changeCount(); savesWrite(); } }
/* go on in the save game that is open: in the game that is on, at the exact spot, or from the last save inside the game. old: the exact spot although the save inside is newer */
function contGame(old) {
  if (A.wait) return; if (A.run && A.run.name) { H.stop(); A.run = null; } else if (A.run && H.isOn() && !isDirty()) { A.page = null; A.paused = false; return; }
  park(); HO.key = ''; var s = spotNow(), back = A.page;
  function fresh(why) { playNow(true, function (ok) { if (!ok) { A.page = back || 'home'; return; } asPlayed(); toast(why || (changeCount() ? 'Your game is on, with your changes in it.' : 'The original game is on.'), !!why); }); }
  if (s.sp && (s.ok || old)) openSpot(cf(s.sp.f), function (r) { if (r !== true) { fresh(r === 'none' ? '' : r); return; } A.page = null; A.paused = false; H.raceResume(cf(s.sp.r)); asPlayed(); toast(C ? 'Welcome back, ' + C.name + '. ' + (s.sp.where || '') : 'Right where you left it.'); }); else fresh(); }
/* open another save game (null = without one), without starting it */
function useSave(c) { park(); H.stop(); A.run = null; C = c; takeOpt(); loadSetup(); asPlayed(); HO.key = ''; HO.focus = true; }
/* from the list of save games: on it goes, unless Home has something to say first */
function openSave(c) { if (A.wait) return; if (c !== C || (A.run && A.run.name)) useSave(c); var s = spotNow(); if (s.ok || s.why === 'none') contGame(); else { A.page = 'home'; A.top = true; } }
/* the save game that was played last is open when the program starts */
function openLast() { var L = saves().list.slice().sort(function (a, b) { return b.at - a.at; }), P = plainObj(OPTG.spots) ? OPTG.spots : {}, t = H.time('ff-resume.st'); Object.keys(P).forEach(function (k) { t = Math.max(t, P[k].at || 0); }); useSave(L.length && L[0].at >= t ? L[0] : null); }
/* how the open save game was last played: what is picked for a new game after that does not stay behind in this one */
function asPlayed() { HO.was = { c: C, j: A.last, look: lookOf(), home: copy(hm()) }; }
/* what was set while playing belongs to this save game */
function leftPlay() { if (HO.play) { HO.play = false; asPlayed(); } }
function newSave(name) {   /* with what is picked now: the changes in the game, the look and My setup */
  leftPlay(); var G = saves(), j = A.last, h = copy(hm()), l = lookOf(), w = HO.was; park(); H.stop(); A.run = null; if (w && w.c === C) { H.write(cf('setup.json'), w.j); Object.assign(OPT, w.look); OPT.home = w.home; saveOpt(); }
  C = { id: G.next++, name: name, at: H.wall(), where: 'Title screen', n: 0 }; G.list.unshift(C); savesWrite(); Object.assign(OPT, l); OPT.home = h; OPT.spots = {}; H.write(cf('setup.json'), j); loadSetup(); saveOpt(); asPlayed(); playNow(true, function (ok) { if (ok) toast('Have a good journey, ' + name + '.'); else A.page = 'home'; }); }
function dropSave(c) {
  var P = (C === c ? OPT : json('save-' + c.id + '-options.json', {})).spots || {}; if (C === c) { H.stop(); A.run = null; } Object.keys(P).reduce(function (L, k) { return L.concat([P[k].f, P[k].r]); }, ['setup.json', 'options.json', 'race.txt', 'resume.st', 'spot1.st', 'spot2.st', 'spot3.st', 'spot4.st', 'spot5.st', 'spot6.st']).forEach(function (f) { H.delete('save-' + c.id + '-' + f); });
  H.dropFolder('save-' + c.id + '-psp'); SG.list = SG.list.filter(function (x) { return x !== c; }); savesWrite(); if (C === c) openLast(); }
function saveList() { leftPlay(); park(); A.page = 'saves'; A.top = true; }

/* ---------- what was changed. The tool's own words ---------- */
function changeList() { if (!A.changes) { try { A.changes = S.g ? T.changeItems() : []; A.changeN = S.g ? T.changeCount() : 0; } catch (e) { A.changes = []; H.log('changes: ' + e.message + e.stack); } } return A.changes; }
function changeCount() { changeList(); return A.changeN || 0; }

/* ---------- presets, kept the way the FF4 PSP Creator keeps them: [{ name, json, t }] ---------- */
function presets() { return A.presets || (A.presets = json('ff-presets.json', [])); }
function pSet(v) { H.write('ff-presets.json', JSON.stringify(v)); A.presets = v; redraw(); }
/* a whole setup as a code. The Creator's page has codes for the randomizer only (FF4R-...); those work both ways */
function seedMake(name, st) { return 'FF4PC-' + H.btoa(H.deflate(H.utf8(JSON.stringify({ n: name, s: st })))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
function seedRead(code) {
  var m = /^FF4PC-([A-Za-z0-9_-]+)$/.exec(String(code || '').replace(/\s+/g, '')), o = null; if (!m) throw new Error(String(code || '').trim() ? 'That doesn’t look like a share code. Copy the whole code and try again.' : 'Paste a share code first.');
  try { o = JSON.parse(H.fromUtf8(H.inflate(H.atob(m[1].replace(/-/g, '+').replace(/_/g, '/'))))); } catch (e) {} if (!o || !goodState(o.s)) throw new Error('That code is missing a piece. Copy the whole code and try again.'); o.n = String(o.n || 'Friend’s setup').slice(0, 40); return o;
}
/* ---------- saving files ---------- */
function saveAs(what) {
  if (A.wait) return; if (what === 'json') { var n0 = H.saveAs('Save your settings', T.fileBase('my-ff4') + '-settings.json', 'Settings|*.json', H.utf8(JSON.stringify(S.st, null, 1))); if (n0 === null) toast('That file could not be saved.', true); else if (n0) toast('Saved ' + n0 + '.'); return; }
  if (!changeCount()) { toast('Nothing is changed yet, so there is nothing to save.', true); return; }
  build(S.st, function (b) {
    if (!b) return; var base = T.fileBase('my-ff4');
    if (what === 'iso') { var p = H.askSave('Save the game file', base + '.iso', 'PSP disc file|*.iso'); if (!p) return; if (!H.saveDisc(p, b.reps, b.size)) { toast('That file could not be saved.', true); return; } A.wait = { t: 'Saving your game file (880 MB)', job: true, stop: true, done: function (j) { toast(j.ok ? 'Saved ' + p.replace(/^.*[\\\/]/, '') + '. It is just for you. To share, use the patch.' : j.err || 'That file could not be saved.', !j.ok); } }; return; }
    var q = H.askSave('Save the patch', base + '.bps', 'BPS patch|*.bps'); if (!q) return; if (!H.savePatch(q, b.reps, b.size, T.tool)) { toast('The patch could not be made.', true); return; }
    A.wait = { t: 'Making the patch', job: true, stop: true, done: function (j) { toast(j.ok ? 'Saved ' + q.replace(/^.*[\\\/]/, '') + '. That is the one to share.' : j.err || 'The patch could not be made.', !j.ok); } };
  });
}
function saveFile(name, bytes, words) { var x = (/\.([a-z0-9]+)$/i.exec(name) || ['', ''])[1], n = H.saveAs('Save', name, x.toUpperCase() + ' file|*.' + x, bytes); if (n === null) toast('That file could not be saved.', true); else if (n) toast(words || 'Saved ' + n + '.'); }

/* ---------- what the game remembers right now ---------- */
function where() { var n = H.isOn() ? H.peek(0x08C4C6B4, 2) : 0; return yearsOn() ? 'The After Years' : !playing() ? 'Title screen' : (n < 1200 && T.place(n)) || H.placeName(n) || 'Somewhere new'; }
function yearsOn() { var p = H.peek; return !playing() && H.isOn() && H.ready() && p(0x08C4E5C8, 2) + p(0x08C4E5CA, 2) > 0 && p(0x08C4E5C8, 2) < 1024 && p(0x08C4E5CA, 2) < 1024 && p(0x08C4E5C8, 4) !== 0x1010101; }   /* 1010101: nothing was ever written there */
/* the opening behind the title screen also has a place: the world map at 2, 0 */
function playing() { return ((H.peek(0x08C4F5F8, 2) > 0 && H.peek(0x08C4F5FA, 2) > 0) || (H.peek(0x08C4C6B4, 2) > 0 && H.peek(0x08C4C6B4, 2) < 1200)) && H.isOn() && H.ready() && H.peek(0x08AE1658, 4) !== 0 && H.peek(0x08C4F5F8, 2) + H.peek(0x08C4F5FA, 2) > 0 && H.peek(0x08C4F5F8, 2) < 1024 && H.peek(0x08C4F5FA, 2) < 1024 && (H.peek(0x08C4C6B4, 2) < 1200 || H.peek(0x08C4C6B4, 2) > 65532); }
/* what the tool's own pages ask of the program (tools/tool_end.js) */
var PC = { changed: changed, redraw: redraw, toast: toast, go: function (t) { go(t); }, saveFile: saveFile };
