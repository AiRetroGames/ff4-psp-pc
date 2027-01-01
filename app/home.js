/* The home screen, after Zelda 1 PC's: Continue at the left, how to play at the right. Nick's idea: "options to select by type on that screen".
   OPT.home = { pick, mine, base }. pick is one of PICKS. While another one than My setup is on, mine holds My setup (its game changes and its look), so one
   click brings it back. base is what the pick was when it was clicked: when it differs now, the player changed something in it. */
var PICKS = [['orig', 'Original', 'The 2011 game, no changes'], ['mine', 'My setup', 'What you picked below'], ['lv1', 'Level 1 start', 'Everyone from the bottom'], ['rnd', 'Surprise me', 'A random game']];
var LOOKK = ['filter', 'shape', 'side', 'stats', 'race', 'run', 'gt'], LOOK0 = { filter: 0, shape: 0, side: 0, stats: false, race: false };
var HO = { naming: false, name: '', key: '', spot: null, focus: true, at: '' };
/* the tool's own switch only knows on and off, so the strength is set here */
function setGlow(v) { S.st.opts = S.st.opts || {}; S.st.opts.glow = v === 2 ? 2 : 1; changed(); }
function hm() { if (!plainObj(OPT.home)) OPT.home = { pick: 'mine', mine: null, base: '' }; return OPT.home; }
function lookOf() { var o = {}; LOOKK.forEach(function (k) { o[k] = OPT[k]; }); return o; }
function putLook(l) { LOOKK.forEach(function (k) { if (l[k] !== undefined) OPT[k] = l[k]; }); saveOpt(); }
function pickNow() { return tagOf(A.key) + JSON.stringify(lookOf()); }
function pickChanged() { var h = hm(); return h.pick !== 'mine' && h.base !== pickNow(); }
/* Surprise me only: a seed where Cecil and Kain do not start with weaker weapons, and lose at most one point of armor. The enemies are never rolled there, but with the weakest
   weapons the first boss was lost. A seed that is typed, a code and the randomizer page are not limited */
function startGear(c, k, it) { var s = FF4HEROES.start(c.w.elf, k, false, false), r = [0, 0]; ['rh', 'lh', 'head', 'body', 'arms'].forEach(function (q) { var e = s[q] > 0 && c.D.equip(s[q]); if (e) r[c.D.cat(s[q]) >= 19 ? 1 : 0] += it[s[q]] && it[s[q]].power !== undefined ? it[s[q]].power : e.power; }); return r; }
function seedFair(c, seed, lvl) { var it = FF4RZ.roll(c, { rz: { on: true, lvl: String(lvl), o: { gear: true }, seed: seed } }).item || {}; return [0, 1].every(function (k) { var a = startGear(c, k, {}), b = startGear(c, k, it); return b[0] >= a[0] && b[1] >= a[1] - 1; }); }
function fairSeed(q) { var c = T.rz.ctx(), s = T.rz.seed(), i = 0; while (c && i++ < 400 && !seedFair(c, s, q.lvl)) s = T.rz.seed(); return s; }
function pickSetup(p, go) {
  if (p === 'rnd' && !go && !T.rz.ctx()) { var on = function () { pickSetup(p, true); }; T.rz.ready().then(on, on); return; }
  leftPlay();
  var h = hm(), st, l; if (p === 'mine' && h.pick === 'mine') return; if (h.pick === 'mine') h.mine = { st: JSON.parse(A.last), look: lookOf() };
  if (p === 'mine') { st = h.mine.st; l = h.mine.look; h.mine = null; h.pick = p; h.base = ''; replaceMain(st); putLook(l); return; }
  st = T.fresh(); if (h.mine.st.fname) st.fname = h.mine.st.fname; l = copy(h.mine.look); if (p === 'orig') Object.assign(l, LOOK0); useState(st);
  if (p === 'lv1') T.presets().forEach(function (q) { if (q.id === 'lv1') for (var i = 0; i < 2; i++) T.rows().forEach(function (r) { var v = q.want(r); if (v !== null && r.get() !== v) r.set(v); }); });
  if (p === 'rnd') T.rz.suggested().forEach(function (q) { if (q.id === 'med') Object.assign(T.rz.now(), { on: true, lvl: String(q.lvl), o: copy(q.o), seed: fairSeed(q) }); });
  h.pick = p; changed(); putLook(l); h.base = pickNow(); saveOpt(); }
function keepPick() { var h = hm(); h.pick = 'mine'; h.mine = null; h.base = ''; saveOpt(); toast('This is My setup now.'); }

/* ---------- can Continue go back to the exact spot? ok, or why not: none, changed, older ---------- */
function spotNow() {
  var run = A.run && !A.run.name && H.isOn(), P = spots(), key = [A.key, C && C.id, run ? A.run.sig : '', Object.keys(P).length, Math.floor(H.now())].join('\n'); if (HO.key === key) return HO.spot; HO.key = key;
  if (run && !isDirty()) return HO.spot = { ok: true, run: true, sp: { at: H.wall(), where: where() } };
  var s = { ok: false }, k = tagOf(A.key), sig = H.savedSig(cf('psp')), L = Object.keys(P).filter(function (x) { return H.time(cf(P[x].f)); }).sort(function (a, b) { return P[b].at - P[a].at; });
  s.last = run ? { at: H.wall(), where: where(), st: A.run.st } : L.length ? P[L[0]] : null; s.sp = L.indexOf(k) >= 0 ? P[k] : null; s.saved = !!sig;
  if (!s.sp) s.why = s.last && s.last.where !== 'Title screen' ? 'changed' : 'none'; else if (!run && s.sp.sig !== undefined && s.sp.sig !== sig) s.why = 'older'; else s.ok = true;
  return HO.spot = s; }
function clock(t) { var d = new Date(t * 1000), n = new Date(), day = function (x) { return new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime(); }, q = Math.round((day(n) - day(d)) / 864e5), w = when(t); return q === 0 ? 'today, ' + w.split(', ')[1] : q === 1 ? 'yesterday, ' + w.split(', ')[1] : w; }
function spotText(p) { return (p.where ? p.where + ', ' : '') + clock(p.at); }
function changeBack(p) { var st = p.st, o; if (!st) { try { o = JSON.parse(H.spotInfo(cf(p.f))); st = o.st; } catch (e) {} } if (!st) { toast('That spot could not be read.', true); return; } replaceMain(JSON.parse(st)); toast('The game is as it was at that spot.'); }
function goHome() { leftPlay(); park(); A.page = 'home'; }

/* ---------- the left side ---------- */
function newName() { var L = saves().list, b = (L.length ? L.slice().sort(function (a, c) { return c.at - a.at; })[0].name : 'Cecil').replace(/\s*\d+$/, '') || 'Cecil', n = b, i = 2; while (L.some(function (x) { return x.name.toLowerCase() === n.toLowerCase(); })) n = b.slice(0, 20) + ' ' + i++; return n.slice(0, 24); }
function amber(t) { ui.text(t, 0, '#ffc53d'); }
function homeLeft(w) {
  var s = spotNow(), other = A.run && A.run.name, any = C || s.last || s.run, focus = HO.focus && !HO.naming; HO.focus = false;
  if (other || any) { var p = s.sp, who = C ? C.name : 'Without a save game', sub = other ? 'Back to your own game' : s.ok ? who + ' · ' + (p.where ? p.where + ' · ' : '') + (s.run ? 'now' : clock(p.at)) : who + ' · ' + (s.saved ? 'your save inside the game' : 'from the start'); if (ui.press('cont', 'Continue', sub, 1, w, 72)) A.after = function () { contGame(); }; if (focus) ui.focus(!!A.pad); if (HO.left) { HO.left = false; ui.focus(true); } }
  if (!other && !s.ok && s.why !== 'none') { ui.space(2);
    var go2 = s.saved ? 'Continue starts at the title screen, with your last save inside the game.' : 'You have not saved inside the game yet, so Continue starts from the beginning.';
    if (s.why === 'changed') { amber('Can’t use your exact spot (' + spotText(s.last) + '): the game itself is different now. ' + go2 + ' Your spot is kept. Change the game back and Continue finds it again.'); if (btn('Change it back', w)) A.after = function () { changeBack(s.last); }; }
    else { amber('You saved inside the game after your exact spot (' + spotText(s.sp) + '). ' + go2); if (btn('Use the older spot', w)) A.after = function () { contGame(true); }; } }
  ui.space(1);
  if (HO.naming) { lab('Name of the new game'); box('hname', HO.name, 24, w, function (v) { HO.name = v; }, 'Your name'); if (ui.press('start', 'Start', '', 1, (w - 8) / 2, 44)) A.after = function () { var n = HO.name.trim(); if (!n) toast('Type a name first.', true); else { HO.naming = false; newSave(n); } }; if (HO.nf) { HO.nf = false; ui.focus(!!A.pad); } ui.same(8); if (ui.press('nono', 'Cancel', '', 0, (w - 8) / 2, 44)) { HO.naming = false; HO.focus = true; } ui.text('It starts with what is picked on this screen.', 0, '#b3bac8'); }
  else { if (ui.press('new', 'New game', '', any || other ? 0 : 1, w, 44)) { HO.naming = HO.nf = true; HO.name = newName(); } if (!any && !other && (focus || HO.left)) { ui.focus(HO.left || !!A.pad); HO.left = false; } }
  var n2 = saves().list.filter(function (x) { return x !== C; }).length; if (ui.press('others', n2 ? 'Other saves (' + n2 + ')' : 'Save games', '', 0, w, 44)) saveList();
  ui.space(1); var yc = 'Your choices are saved by themselves.', at = ui.cursor(); ui.cursor(at[0] + Math.max(0, (w - ui.textSize(yc, 0)) / 2), at[1]); ui.text(yc, 0, '#b3bac8'); }

/* ---------- the six boxes: [icon, title, rows, links]. A row is ['s', name, on, set, why not, tip] or ['d', name, list, value, set, why not, tip] ---------- */
function boxes() {
  var R = {}, z = T.rz.now(), hs = T.hero(), only = T.optOn('ff4only'), room = only && T.needsRoom(), vol = [], vn = OPT.mute ? 0 : OPT.volume, i, no = z.on ? '' : 'needs the randomizer', parts = {}; T.rows().forEach(function (r) { R[r.id] = r; }); T.rz.parts().forEach(function (p) { parts[p[0]] = p; });
  for (i = 0; i <= 100; i += 10) vol.push([i, i ? i + '%' : 'Off']); if (vn % 10) { vol.push([vn, vn + '%']); vol.sort(function (a, b) { return a[0] - b[0]; }); }
  function O(k, num) { return function (v) { OPT[k] = num ? +v : v; saveOpt(); }; } function G(id) { return function (v) { R[id].set(v); changed(); }; }
  function roll(id, name) { return ['s', name, !!(z.on && z.o && z.o[id]) && !parts[id][3], function (v) { var o = copy(z.o || {}); o[id] = v; rzSet({ o: o }); }, no || (parts[id][3] ? 'not in this game' : ''), parts[id][2]]; }
  return [
    ['pic', 'Picture', [['d', 'Screen filter', FILTERS.map(function (t, k) { return [k, t]; }), OPT.filter, O('filter', true), '', FILTER_NOTE[OPT.filter]], ['d', 'Shape', [[0, 'As on the PSP'], [1, 'Fill the window'], [2, 'Whole pixels only']], OPT.shape, O('shape', true), ''],
      ['d', 'Drawing', SCALES, OPT.scale, function (v) { OPT.scale = +v; H.scale(OPT.scale); saveOpt(); }, '', 'How fine the game is drawn. Lower is lighter for the computer.'], ['s', 'Full screen', OPT.full, setFull, '', 'F11 does this too.']], [['All picture options', 'video']]],
    ['snd', 'Sound', [['d', 'Volume', vol, vn, function (v) { OPT.mute = !+v; if (+v) OPT.volume = +v; saveOpt(); }, ''], ['s', 'Pause in other windows', OPT.bgPause, O('bgPause'), '', 'The game waits while you are in another window.']], [['All sound options', 'sound'], ['Controls', 'controls']]],
    ['hero', 'Party', [['s', 'Final Fantasy IV only', only, function (v) { if (!v) ['lv1', 'golbezJoin', 'golbez'].forEach(function (k) { if (R[k].get()) R[k].set(false); }); R.ff4only.set(v); changed(); }, room ? 'your new things need it' : '', 'Takes the Interlude and The After Years off the start menu. That makes room for a level 1 start and Golbez.'],
      ['s', 'Everyone starts at level 1', !!hs.lv1, G('lv1'), !only && !hs.lv1 ? 'needs IV only' : '', 'Every hero joins at level 1 and grows from there. Counts from a new game.'], ['s', 'Golbez can be played', !!hs.golbez, G('golbez'), !only && !hs.golbez ? 'needs IV only' : '', 'A level 1 hero with Black Magic. One of your own events can bring him in.'],
      ['s', 'Golbez joins by himself', !!hs.golbezJoin, G('golbezJoin'), !hs.golbez ? 'needs Golbez' : '', 'Right after the opening Red Wings scene.']], [['Heroes', 'heroes'], ['All features', 'rules']]],
    ['map', 'World and items', [['d', 'Glow on hidden items', [[0, 'Off'], [1, 'Very faint'], [2, 'Easier to see']], T.glow(), function (v) { if (+v) setGlow(+v); else { R.glow.set(false); changed(); } }, '', 'A soft light on every square that hides an item.'], ['s', 'One Heal item for all cures', R.ff2heal.get(), G('ff2heal'), '', 'As in the 1991 Super Nintendo release: Heal, 100 gil, cures everything except KO.']], [['Maps', 'maps'], ['Items', 'items'], ['Monsters', 'monsters'], ['Text', 'text']]],
    ['rnd', 'Randomizer', [['s', 'Randomizer', !!z.on, function (v) { rzSet({ on: v }); }, '', 'Mixes up what is in the game. The same seed always gives the same game.'], ['d', 'How far it goes', T.rz.levels, z.lvl, function (v) { rzSet({ lvl: v }); }, no], roll('chests', 'Treasure chests'), roll('shops', 'What shops sell'), roll('mons', 'Monster toughness')], [['Seed, codes and all rolls', 'rnd']]],
    ['side', 'Beside the game', [['d', 'Layout', [[-1, 'Numbers']].concat(SIDES.map(function (t, k) { return [k, t]; })), sideAt(), function (v) { if (+v < 0) { OPT.stats = true; saveOpt(); } else setSide(+v); }, ''], ['s', 'Speedrun timer', !!OPT.race, setRace, '', 'Starts by itself with New Game in Final Fantasy IV.'],
      ['d', 'Run', H.raceCats().map(function (x) { return [x[0], x[1]]; }), OPT.run, O('run'), OPT.race ? '' : 'needs the timer'], ['d', 'Clock', [[0, 'Real time'], [1, 'Time in the game']], OPT.gt ? 1 : 0, function (v) { OPT.gt = !!+v; saveOpt(); }, OPT.race ? '' : 'needs the timer']], [['Timer and your times', 'race']]]]; }
function homeBox(b, w, h) {
  ui.child('hb' + b[0], w, h, 1); var x = 18, y = 15; ui.cursor(x, y); ui.icon(b[0]); ui.cursor(x + 30, y - 3); ui.text(b[1], 6, null, false); y += 32;
  b[2].forEach(function (q) { ui.cursor(x, y); if (q[0] === 's') { var v = ui.line(q[1], !!q[2], q[4]); if (v !== !!q[2]) A.after = function () { q[3](v); }; if (q[5]) ui.tip(q[5]); } else { var i = -1; q[2].forEach(function (o, k) { if (String(o[0]) === String(q[3])) i = k; }); var n = ui.drop(q[1], q[2].map(function (o) { return o[1]; }), i, q[5]); if (n !== i) A.after = function () { q[4](q[2][n][0]); }; if (q[6]) ui.tip(q[6]); } y += 32; });
  ui.cursor(x, h - 43); b[3].forEach(function (m, i) { if (i) ui.same(14); if (ui.more(m[0] + ' ›')) go(m[1]); }); ui.endChild(); }
function homeRight() {
  var h = hm(), w = ui.avail()[0], ch = pickChanged(), n = w > 700 ? 4 : 2, gap = 10, bw = (w - gap * (n - 1)) / n; T.warm();
  ui.text('Final Fantasy IV: The Complete Collection', w > 760 ? 7 : 3); ui.text(A.run && A.run.name ? A.run.name + ' is on. Continue goes back to your own game.' : 'Pick how you want to play, then press Continue.', 5, '#b3bac8'); ui.space(4);
  PICKS.forEach(function (p, i) { if (i % n) ui.same(gap); var on = h.pick === p[0], sub = on && ch ? 'With your changes' : on && p[0] === 'rnd' ? 'Click for another one' : p[2]; if (ui.press('pk' + p[0], p[1], sub, on ? 3 : 2, bw, 64)) A.after = function () { pickSetup(p[0]); }; if (on && HO.right) { HO.right = false; ui.focus(true); } });
  if (h.pick !== 'mine') { ui.frameText(); ui.text(ch ? 'You changed something in it. My setup is kept as it was.' : 'My setup is kept. Click it to get it back.', 0, '#b3bac8'); if (ch) { ui.same(12); if (twice('kp', 'Make this My setup', 'Press again: the old one goes')) A.after = keepPick; } } else ui.space(1);
  var cols = w > 820 ? 3 : w > 540 ? 2 : 1, cw = (w - 12 * (cols - 1)) / cols; boxes().forEach(function (b, i) { if (i % cols) ui.same(12); homeBox(b, cw, 254); }); }
function pageHome() {
  A.lastPage = 'home'; ui.child('homep', 0, -0.01, 0); if (A.top) { ui.scrollTop(); A.top = false; } var a = ui.avail(), W = Math.min(a[0], 1340), left = a[0] > 860 ? 262 : a[0] > 700 ? 220 : 0;
  var sw = ui.sideways(); if (sw[0]) HO.mv = [sw[0], sw[1], 3]; else if (HO.mv && !--HO.mv[2]) { var m = HO.mv; HO.mv = null; if (left && (sw[1] - m[1]) * m[0] <= 1) { if (m[0] < 0) HO.left = true; else if (sw[1] < 24 + (a[0] - W) / 2 + left) HO.right = true; } }   /* nothing on that side: step between the buttons at the left and the choices */
  if (a[0] > W) ui.cursor(24 + (a[0] - W) / 2, 20);
  ui.child('homel', left || W, 0, 4); if (left) coverView(left); homeLeft(left || W); ui.endChild(); if (left) ui.same(26);
  ui.child('homer', left ? W - left - 26 : W, 0, 4); homeRight(); ui.space(6); ui.endChild(); ui.endChild(); }
