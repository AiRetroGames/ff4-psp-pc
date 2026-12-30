# Cuts the FF4 PSP Creator's own code out of its page: build_tool.py <page.html> <app/logic folder>
#   eng.js   FF4, FF4W, FF4ITEMS ... : everything that reads, changes and builds the game (unchanged; the slowest loops also have a C++ twin, tools/eng_end.js)
#   tool.js  its editor pages (unchanged), with the few calls that belong to a web page answered by the program (tools/tool_end.js)
# Run it again when the tool has a new version, then run tests/same.js.
import re, sys, os
from nocomment import strip
page, out = sys.argv[1], sys.argv[2]; T = os.path.dirname(os.path.abspath(__file__))
s = open(page, encoding='utf8').read()
rd = lambda f: open(os.path.join(T, f), encoding='utf8').read()
scripts = [m.group(1) for m in re.finditer(r'<script[^>]*>(.*?)</script>', s, re.S)]
eng = next(x for x in scripts if 'var FF4 = (function' in x); ui = next(x for x in scripts if 'FF4 Complete Collection Creator: screens' in x)
def put(t, a, b):
    if t.count(a) != 1: sys.exit(f'build_tool.py: {t.count(a)} times instead of once: {a[:60]}')
    return t.replace(a, b)
ver = re.search(r'v(0\.\d+\.\d+)', s[:200000]); ver = max(re.findall(r'\bv(0\.\d\d?\.\d+)', eng + ui), key=lambda v: [int(x) for x in v.split('.')])
eng = put(eng, '  return { GAME: GAME, Reader: Reader,', rd('eng_end.js') + '  return { GAME: GAME, Reader: Reader,')
eng = put(eng, '  return { scan: scan, take: take,', rd('pieces_end.js') + '  return { scan: scanFast, scanJs: scan, take: take,')
eng = put(eng, 'return { cutMask: cutMask,', 'return { cutMask: cutMask, cutMaskJs: cutMask0,')
# smart edges on the world maps: the two long loops of FF4AUTO.learn are done in C++ (tests/edges.js checks that what it learns is the same)
a = eng.index('  function learn(o) {'); z = eng.index('  /* agreement of touching corners on a map'); slow = eng[a:z].replace('function learn(o)', 'function learnJs(o)')
eng = put(eng, "var R = RP[mm]; for (var j = 0; j < R.length; j++) { var q = R[j], dd = (p[0] - q[0]) * (p[0] - q[0]) + (p[1] - q[1]) * (p[1] - q[1]) + (p[2] - q[2]) * (p[2] - q[2]); if (dd < bd) { bd = dd; best = mm; } } });",
    "var R = RP[mm], dd = R.length ? H.closest(p[0], p[1], p[2], R.dots = R.dots || Uint8Array.from([].concat.apply([], R))) : 1e9; if (dd < bd) { bd = dd; best = mm; } });")
i = eng.index('      o.maps.forEach(function (pl) {\n        for (var y = 0; y < o.h; y++) for (var x = 0; x < o.w; x++) {\n          var v = pl[y * o.w + x] & 0x3FF; if (!C[v]) continue;'); j = eng.index('      var N = {};', i)
eng = eng[:i] + '''      var CT = new Int8Array(4096).fill(-1); Object.keys(C).forEach(function (v) { for (var k = 0; k < 4; k++) CT[v * 4 + k] = C[v][k]; });
      var VT = new Int32Array(4096 * NM); o.maps.forEach(function (pl) { H.votes(NM, o.w, o.h, Uint16Array.from(pl), CT, VT); });
      used.forEach(function (v) { for (var k = 0; k < 4; k++) for (var mm = 0; mm < NM; mm++) V[v][k][mm] = VT[(v * 4 + k) * NM + mm]; });
''' + eng[j:]
eng = put(eng, '  /* agreement of touching corners on a map', slow + '  /* agreement of touching corners on a map'); eng = put(eng, 'return { WORLDS: WORLDS,', 'return { learnJs: learnJs, WORLDS: WORLDS,')
# tables the web page carries that were read out of the game: here they come from the player's own disc (tests/tables.js checks that they are the same)
import json
def table(t, name, new):
    m = re.search(r'^( *)var ' + name + r' = (.*?);[ \t]*$', t, re.M); keep[name] = m.group(2); return t[:m.start()] + m.group(1) + 'var ' + name + ' = ' + new + ';' + t[m.end():]
keep = {}
eng = table(eng, 'FF4_MAPINDEX', '{}'); eng = table(eng, 'FF4_OPLEN', '[]')
eng = put(eng, "return { loc: loc, enc: enc, inf: inf, plain: plain, elf: elf, vo:", "for (var ol = 0; ol < 284; ol++) FF4_OPLEN[ol] = elf[0x28D638 + ol] + 1;   /* how long each script command is */\n            return { loc: loc, enc: enc, inf: inf, plain: plain, elf: elf, vo:")
eng = put(eng, "OPLEN = typeof FF4_OPLEN !== 'undefined' ? FF4_OPLEN : [];", "OPLEN = FF4_OPLEN;")
ui = table(ui, 'WORLD_OBJS', '{ wld_map00: 1, wld_map00s: 1, wld_map01: 1, wld_map02: 1 }')
ui = put(ui, "if (!L) L = WORLD_OBJS[S.area]; if (!L) return;", "if (!L) return;")
ui = put(ui, "var MAPIDX = typeof FF4_MAPINDEX !== 'undefined' ? FF4_MAPINDEX : {}, MAPAT = null;", "var MAPAT = null;")
ui = ui.replace("Object.keys(MAPIDX).forEach(function (c) { MAPIDX[c]", "Object.keys(mapIndex()).forEach(function (c) { FF4_MAPINDEX[c]").replace("Object.keys(FF4_MAPINDEX)", "Object.keys(mapIndex())").replace("MAPIDX[", "mapIndex()[").replace("(FF4_mapIndex()[c]", "(FF4_MAPINDEX[c]")
m = re.search(r'var FF4ONLY = (\[\[.*?\]\]);', eng); keep['FF4ONLY'] = m.group(1); L = [[int(x, 16) for x in y.split(',')] for y in re.findall(r'\[(0x[^\[\]]*)\]', m.group(1))]
eng = eng[:m.start()] + 'var FF4ONLY = [' + ','.join('[0x%X,%d,0x%08X]' % (o, ((a * 2654435761) & 0xFFFFFFFF) >> 16, n) for o, a, n in L) + '];   /* place, a check number of what must be there, what goes there */' + eng[m.end():]
eng = put(eng, 'if (w !== p[1] && w !== p[2]) bad++;', 'if (Math.imul(w, 2654435761) >>> 16 !== p[1] && w !== p[2]) bad++;')
open(os.path.join(out, '../../tooldata/tables.json'), 'w').write(json.dumps(keep))   # only for the test; not in the program and not in the repository
# the tool's page for its maker is not used here
m = re.search(r'\n  function adminOverview\(\) \{.*?\n  \}\n', ui, re.S); ui = ui[:m.start()] + '\n  function adminOverview() { return null; }\n' + ui[m.end():]
# the map editor fetched the same tile picture anew for every dot it looked at: now it keeps it (same picture, 20 times faster in a script)
ui = put(ui, "wt = tilePx(rawSheet(C, fam.banks[wv >> 8]), wv & 255), wo =", "wt = TPK[wv] !== undefined ? TPK[wv] : (TPK[wv] = tilePx(rawSheet(C, fam.banks[wv >> 8]), wv & 255)), wo =")
# ... and the same for tiles as lists of dots, for cutting one tile off another, and for the best floor under a tile
ui = put(ui, "function tileRgb(sh, t) { var per", "function tileRgb(sh, t) { var K = sh.kRgb = sh.kRgb || {}; return K[t] || (K[t] = tileRgb0(sh, t)); }\n  function tileRgb0(sh, t) { var per")
ui = put(ui, "function tileRgba(C, name, t) { var sh = rawSheet(C, name); if (!sh) return null; var per", "function tileRgba(C, name, t) { var sh = rawSheet(C, name); if (!sh) return null; var K = sh.kRgba = sh.kRgba || {}; return K[t] || (K[t] = tileRgba0(sh, t)); }\n  function tileRgba0(sh, t) { var per")
eng = put(eng, "function cutMask(b, f) {", "var CUTK = new WeakMap(), FLAT = new WeakMap();\n  function cutMask(b, f) { var K = CUTK.get(b); if (!K) CUTK.set(b, K = new WeakMap()); var m = K.get(f); if (!m) K.set(f, m = H.cut(dots(b), dots(f))); return m.slice(); }\n  function dots(a) { var o = FLAT.get(a), i; if (!o) { o = new Uint8Array(3072); for (i = 0; i < 1024; i++) { o[i * 3] = a[i][0]; o[i * 3 + 1] = a[i][1]; o[i * 3 + 2] = a[i][2]; } FLAT.set(a, o); } return o; }\n  function cutMask0(b, f) {")
ui = put(ui, "var MK = {}, maskOf", "var MK = M && !box ? (M.kMK = M.kMK || {}) : {}, maskOf")   # the same room looked at square after square
ui = put(ui, "var PX = {}, pixOf", "var PX = M && !box ? (M.kPX = M.kPX || {}) : {}, pixOf")
ui = put(ui, "if (tv === fT || tv === bT || inPiece[tv]) return; var tC = tilePx(rawSheet(C, fam.banks[tv >> 8]), tv & 255);", "if (tv === fT || tv === bT || inPiece[tv]) return; var tC = tpx(tv);")
ui = put(ui, "for (var d9 = 0; d9 < 1024; d9++) if (near(a9, tC, d9) && !(b9 && near(a9, b9, d9))) n9++;", "n9 = HOST.near(a9, tC, b9);")
ui = put(ui, "for (d2 = 0; d2 < 1024; d2++) if (dm[d2]) { if (near(tA, tC, d2)) hitN++; else keepN++; }", "hitN = HOST.near(tA, tC, null, dm); keepN = HOST.near(tA, tA, null, dm) - hitN;")
ui = put(ui, "C.things = C.things || {};", "C.things = C.things || {}; var TPK = {};")
ui = put(ui, "for (var q = 0; q < 128; q++) o[y * 128 + q] = sh.rgba[s0 + q]; } return o; }", "o.set(sh.rgba.subarray(s0, s0 + 128), y * 128); } return o; }")
a = ui.index('(function () {'); b = ui.index('  /* ---------- start ---------- */')
body = ui[a + len('(function () {\n'):b]
body = re.sub(r"data:image/[a-z+]+;base64,[A-Za-z0-9+/=]{300,}", '', body)   # logos of the web page
head = ("/* Made by tools/build_tool.py from the FF4 PSP Creator's page: do not edit by hand. */\n"
        "var TOOLUI = (function (window, document, localStorage, Sfx, navigator, indexedDB, performance, URL, Blob, Image, FileReader, setTimeout, clearTimeout, setInterval, clearInterval, ImageData, console, innerWidth, innerHeight) {\n")
open(os.path.join(out, 'eng.js'), 'w', encoding='utf8', newline='\n').write('/* Made by tools/build_tool.py from the FF4 PSP Creator\'s page: do not edit by hand. */\n' + strip(eng, 'Nick'))
open(os.path.join(out, 'tool.js'), 'w', encoding='utf8', newline='\n').write(strip(head + body, 'Nick') + rd('tool_end.js').replace('@VERSION@', ver))
print('eng.js', len(eng), 'tool.js', len(head + body), 'version', ver)
