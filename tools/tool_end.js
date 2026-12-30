
  /* ---------- from here on: the PC program's own answers to what a web page does (tools/tool_end.js). Functions of the same name above are replaced by these ---------- */
  function save() { PC.changed(); }
  function render() { PC.redraw(); }
  function top(t, bad) { if (t) PC.toast(t, bad); }
  function go(t) { PC.go(t); }
  function wzNow() { return S.tab; }
  function refreshBar() {}
  /* which rooms each place holds, read from the disc the first time it is needed (a room that is in two places belongs to the first) */
  function mapIndex() {
    if (mapIndex.g === S.g || !S.g) return FF4_MAPINDEX; mapIndex.g = S.g; var got = {}; Object.keys(FF4_MAPINDEX).forEach(function (c) { delete FF4_MAPINDEX[c]; });
    Object.keys(S.g.table).forEach(function (p) { if (!/^data\/CN_[^/]+\.lzs$/.test(p) || /_(char|mon)\.lzs$/.test(p)) return; var fi = S.g.table[p], d = S.g.cache[p] || HOST.unpack(HOST.discRead(S.g.pac1.lba * 2048 + fi.off, fi.real));
      FF4_MAPINDEX[p.slice(5, -4)] = FF4.entries(d).map(function (e) { return e.name.toLowerCase(); }).filter(function (m) { return /\.cn2$/.test(m) && !got[m] && (got[m] = 1); }); });
    return FF4_MAPINDEX; }
  function load() { return fresh(); }
  function paradeLoad() {} function isoSave() {} function isoForget() {} function isoRestore() {} function showForget() {}
  function pvInfo(name, text) { return h('span', { class: 'pvi', title: text }); }
  function saveFiles(name, files, words) { PC.saveFile(files[0].name, files[0].data.bytes || files[0].data, words); }
  /* the player's disc: src = { size, read(at, length) } */
  function openGame(src, name) {
    return FF4.open(src).then(function (g) {
      return FF4.file(g, 'data/message/message_en.lzs').then(function (d) { g.text = FF4.textLoad(d); g.textDec = d; S.g = g; S.name = name; Object.keys(CACHE).forEach(function (k) { delete CACHE[k]; }); return Promise.all([ivLoad(), worldReady() ? null : S.wLoading]); });
    }).catch(function (e) {
      var w = e && e.message || String(e); S.g = null;
      throw new Error(w === 'size' ? 'That’s not the right copy. Use an unchanged US copy of ' + GAMEN + ' (ULUS10560).' : w === 'id' ? 'That disc is a different game or version. Use the US ' + GAMEN + ' (ULUS10560).' : 'Couldn’t read that file: ' + w);
    });
  }
  /* what the tool's own save button does, up to the list of changed pieces of the disc: { errs, reps } */
  function buildReps(st) {
    KEPT.on = true; var real = S.st, other = !!st && st !== real; if (other) { S.st = st; dropPlaces(); }
    return Promise.all([ivLoad(), worldReady() ? null : S.wLoading, rzOn() ? rzReady() : null]).then(buildChanges).then(function (r) {
      if (r.errs.length) return { errs: r.errs, reps: null };
      return FF4.buildReplacements(S.g, r.changes).then(function (reps) { return FF4W.programEdits(S.g, r.prog).then(function (pr) { if (pr) { reps.push(pr); reps.sort(function (a, b) { return a.at - b.at; }); } return { errs: [], reps: reps }; }); });
    }).then(function (x) { KEPT.on = false; keptSave(); if (other) { S.st = real; dropPlaces(); } return x; }, function (e) { KEPT.on = false; if (other) { S.st = real; dropPlaces(); } throw e; });
  }
  function dropPlaces() { Object.keys(CACHE).forEach(function (k) { delete CACHE[k]; }); }
  /* where the party is: the name of a map number */
  function placeOf(n) {
    if (!S.w) return ''; if (!placeOf.rev) { placeOf.rev = {}; Object.keys(FF4_MAPINDEX).forEach(function (c) { FF4_MAPINDEX[c].forEach(function (m) { m = m.toLowerCase(); if (!placeOf.rev[m]) placeOf.rev[m] = c; }); }); }
    var f = '', c; try { f = S.w.mapFile(n); } catch (e) {} if (!f) return ''; c = placeOf.rev[f.toLowerCase()]; if (!c) return ''; var a = areaName(c), m = mapName(c, f); return m.indexOf(a) >= 0 || /^(Overworld|Underworld|The Moon)/.test(m) ? m : a + ', ' + m;
  }
  KIT = { tabShown: function () { return true; }, isPublic: function () { return true; }, cfgGet: function (k, d) { return d; }, editing: function () { return false; }, record: function () {} };
  S.st = fresh(); S.side = 'create';
  var _br = FF4.buildReplacements; FF4.buildReplacements = function (g, c) { var o = {}; Object.keys(c).sort().forEach(function (k) { o[k] = c[k]; }); return _br(g, o); };   /* always in the same order, so the same setup makes the very same game */
  /* the smaller pots and the credit picture are the same in every changed game and slow to work out: what they change is kept in a file next to the program, by the fingerprint of the original bytes */
  var KEPT = { on: false, all: null, neu: false }, KFILE = 'ff-pots.dat';
  function kept() {
    if (KEPT.all) return KEPT.all; var K = KEPT.all = {}, b = HOST.read(KFILE), at = 0; if (!b) return K; try { b = HOST.inflate(b, true); } catch (e) { b = null; } if (!b || HOST.fromUtf8(b.subarray(0, 8)) !== KSIGN) return K;
    for (at = 8; at + 24 <= b.length;) { var n = (b[at + 20] | b[at + 21] << 8 | b[at + 22] << 16 | b[at + 23] << 24) >>> 0; K[hexOf(b.subarray(at, at + 20))] = b.slice(at + 24, at + 24 + n); at += 24 + n; } return K; }
  function keptSave() { if (!KEPT.neu) return; KEPT.neu = false; var K = KEPT.all, ks = Object.keys(K), n = 8; ks.forEach(function (k) { n += 24 + K[k].length; }); var o = new Uint8Array(n), at = 20; o.set(HOST.utf8(KSIGN)); at = 8;
    ks.forEach(function (k) { var v = K[k], i; for (i = 0; i < 20; i++) o[at + i] = parseInt(k.substr(i * 2, 2), 16); for (i = 0; i < 4; i++) o[at + 20 + i] = v.length >>> (8 * i) & 255; o.set(v, at + 24); at += 24 + v.length; }); HOST.write(KFILE, HOST.deflate(o)); }
  function hexOf(b) { var s = '', i; for (i = 0; i < b.length; i++) s += (b[i] < 16 ? '0' : '') + b[i].toString(16); return s; }
  var KSIGN = ('P' + '@VERSION@' + '        ').slice(0, 8), _ap = FF4POTS.apply, _en = FF4TITLE.encode;
  function sign(words, list) { return hexOf(HOST.hash(1, HOST.utf8(words + ' ' + list.map(function (b) { return hexOf(HOST.hash(1, b)); }).join(' ')))); }
  FF4POTS.apply = function (c, d) { if (!KEPT.on) return _ap(c, d); var K = kept(), k = sign('pots ' + c, [d]); if (K[k] && HOST.patch(d, K[k])) return 1; var was = d.slice(), n = _ap(c, d); K[k] = HOST.diff(was, d); KEPT.neu = true; return n; };
  FF4TITLE.encode = function (od, e, rgba) { if (!KEPT.on) return _en(od, e, rgba); var K = kept(), k = sign('picture', [od.subarray(e.off, e.off + e.size), new Uint8Array(rgba.buffer, rgba.byteOffset, rgba.byteLength)]); if (K[k]) return K[k].slice(); var r = _en(od, e, rgba); if (r && r.length) { K[k] = r.slice(); KEPT.neu = true; } return r; };
  return { S: S, version: '@VERSION@', open: openGame, build: buildReps, fresh: fresh, mergeState: mergeState, tidy: tidyCuts, dropPlaces: dropPlaces, norm: pvNorm, view: viewFor, warm: warmUp,
    areas: areas, mapIndex: mapIndex, worldPics: function () { return wPics(); }, changeItems: changeItems, changeCount: changeCount, fileBase: fileBase, optOn: optOn, setOpt: setOpt, glow: glowLevel, hero: heroSt, face: heroFace, place: placeOf, heroName: charName,
    rows: pvRows, presets: pvSuggested, match: pvMatch, needsRoom: pvNeedsRoom, tool: TOOL,
    rz: { now: rz, on: rzOn, levels: RZ_LVLS, lvlName: rzLvlName, parts: rzParts, suggested: rzSuggested, match: rzMatch, seed: rzNewSeed, clean: rzCleanSeed, code: rzCode, read: rzParse, ready: rzReady, ctx: rzCtx, rolled: rzRolled, mine: rzCustom, keep: rzStoreCustom, PARTS: FF4RZ.PARTS } };
})(WEB, WEB.document, WEB.localStorage, { play: function () {} }, {}, undefined, WEB.performance, WEB.URL, WEB.Blob, WEB.Image, WEB.FileReader, WEB.setTimeout, WEB.clearTimeout, WEB.setInterval, WEB.clearInterval, WEB.ImageData, WEB.console, 1200, 768);
