/* Puts an editor page of the tool (elements from dom.js) on the screen with the program's own widgets. Called every frame. */
var DRAW = (function () {
  var has = WEB.has, live = {}, texN = 0;
  function tw(n, t, z) { if (n._tx !== t) { n._tx = t; n._tw = ui.textSize(t, z || 0); } return n._tw; }
  /* little pictures the program's letters do not have are left out */
  function clean(t) { return t.replace(/\uFF0B/g, '+').replace(/[\u2715\u2716]/g, '×').replace(/\u270E/g, '*').replace(/[\uD800-\uDFFF\u2600-\u27BF\uFE0F\u2B00-\u2BFF]/g, '').replace(/\s+/g, ' '); }
  function say(n) {
    if (n._say !== undefined && n._sayT === n.textContent) return n._say; var raw = n.textContent, t;
    if ((n.tag === 'button' || n.tag === 'summary') && n.kids.length > 1) t = n.kids.filter(function (k) { return shown(k) && k.textContent.trim(); }).map(function (k) { return clean(k.textContent).trim(); }).join(n.tag === 'button' && picOf(n) ? '\n' : '   '); else t = clean(raw);
    if (!t.trim() && n.tag === 'button') t = n.a['aria-label'] || t; n._sayT = raw; return n._say = t; }
  function pic(cv, soft) { if (cv.dirty || !cv.key) { var p = cv.key && cv.part; cv.key = cv.key || 'cv' + cv.uid; if (!cv._d) cv._d = new Uint8ClampedArray(cv._w * cv._h * 4), cv._q = new Uint32Array(cv._d.buffer); if (cv._w && cv._h) H.tex(cv.key, cv._w, cv._h, cv._d, !!soft, p ? [p[0], p[1], p[2] - p[0], p[3] - p[1]] : undefined); cv.dirty = false; cv.part = null; } live[cv.uid] = cv; cv.seen = texN; return cv.key; }
  /* pictures of pages that are gone give their memory back */
  function sweep() { texN++; if (texN % 90) return; Object.keys(live).forEach(function (k) { var c = live[k]; if (texN - c.seen > 120) { H.dropTex(c.key); c.key = null; delete live[k]; } }); }
  function px(s) { var m = /^([\d.]+)px$/.exec(String(s || '')); return m ? +m[1] : 0; }
  function find(n, f) { for (var i = 0; i < n.kids.length; i++) { var k = n.kids[i]; if (k.nodeType !== 1) continue; if (f(k)) return k; k = find(k, f); if (k) return k; } return null; }
  function picOf(n) { return find(n, function (k) { return k.tag === 'canvas' || k.tag === 'img'; }); }
  function cvOf(p) { return p.tag === 'img' ? WEB.decode(p.src) : p; }
  function size(p, room) { var c = cvOf(p); if (!c) return [0, 0]; var w = px(p.style.width) || (p.style.width === '100%' ? room : c._w), m = px(p.style.maxWidth); if (has(p, 'lvpic')) w = room; if (m) w = Math.min(w, m); if (p.style.maxWidth !== 'none') w = Math.min(w, room); return [w, w * c._h / c._w]; }
  var INLINE = { span: 1, b: 1, i: 1, em: 1, strong: 1, a: 1, button: 1, select: 1, input: 1, img: 1, canvas: 1, label: 1 };
  function inline(k) { return k.nodeType === 3 || (INLINE[k.tag] === 1 && !has(k, 'colslide')); }
  function wordsOnly(k) { return k.nodeType === 3 || (/^(span|b|i|em|strong)$/.test(k.tag) && k.kids.every(wordsOnly)); }
  function shown(k) { return k.nodeType === 3 ? k.t !== '' : !k.hidden && !(/^(p|span|b|small)$/.test(k.tag) && !k.kids.some(shown)) && !(has(k, 'textmeta') && !k.textContent.trim()) && !has(k, 'sr') && !has(k, 'edgrow') && !has(k, 'vsep') && !(k.tag === 'input' && k.a.type === 'file') && k.tag !== 'style'; }
  var GRID = { txnames: 230, mongrid: 330, rzseed: 220, terrgrid: 300, boxslots: 210, featgrid: 250 };
  function gridMin(n) { for (var g in GRID) if (has(n, g)) return GRID[g]; if (n.style.display !== 'grid') return 0; var m = /minmax\((?:min\(100%,\s*)?(\d+)px/.exec(n.style.gridTemplateColumns || ''); return m ? +m[1] : 1000; }
  function flowing(n) { return /(^| )(bar|edbar|edstatus|mapfloat|vtoolsrow|ivtypes|ivtitle|ivchecks|npclist|sprgrid|objgrid|objsize|matrow|hrrow|hrnav|monhead|textmeta|evtools|evhead|txhead|herostats|cardhead|curtile|featlink|ivnums|pickline)( |$)/.test(n.cls) || n.style.display === 'flex'; }
  function selW(n) { if (n._sw === undefined || n._swn !== n.kids.length) { n._swn = n.kids.length; var best = ''; n.options.forEach(function (o) { var t = o.textContent; if (t.length > best.length) best = t; }); n._sw = Math.max(110, Math.min(has(n.parentNode || n, 'edsel') ? 290 : 430, ui.textSize(best, 0) + 58)); } return n._sw; }
  function inW(n) { var t = n.a.type; return t === 'color' ? 40 : t === 'range' ? 330 : t === 'number' ? 120 : t === 'checkbox' ? 36 : Math.max(+n.a.maxlength > 30 || !n.a.maxlength ? 260 : 170, n.a.placeholder ? ui.textSize(n.a.placeholder, 0) + 26 : 0); }
  function aria(n, k) { return n.a['aria-' + k] === 'true' || k === 'pressed' && (n.a['aria-selected'] === 'true' || has(n, 'on') || has(n, 'cur')); }
  /* how wide something in a row will be */
  function wide(n, room) {
    if (n.nodeType === 3) return tw(n, n.t.replace(/\s+/g, ' '), 0);
    if (n.tag === 'button') { if (n.style.background || has(n, 'clear')) return 30; var p = picOf(n), t = say(n).trim(); if (p) { var s = size(p, 200); return Math.max(54, s[0] + 12, t ? tw(n, t, 1) + 16 : 0); } return tw(n, t, 0) + 26; }
    if (n.tag === 'select') return selW(n); if (n.tag === 'input') return inW(n); if (n.tag === 'canvas' || n.tag === 'img') return size(n, room)[0];
    if (has(n, 'seg')) return n.kids.reduce(function (a, k) { return a + tw(k, say(k), 0) + 26; }, 0);
    if (n.tag === 'label' && (has(n, 'chk') || find(n, function (k) { return k.tag === 'input' && k.a.type === 'checkbox'; }))) return tw(n, say(n), 0) + 48;
    if (n.tag === 'label') { var w = 0; n.kids.forEach(function (k) { if (shown(k) && k.tag !== 'small') w = Math.max(w, wide(k, room)); }); return w; }
    if (wordsOnly(n)) return Math.min(room, tw(n, say(n), has(n, 'note') ? 1 : 0));
    if (/^(p|h3|h4|li)$/.test(n.tag) && n.kids.every(function (k) { return k.nodeType === 3; })) return Math.min(room, tw(n, say(n), n.tag === 'p' ? 1 : 2));
    if (n.style.width && px(n.style.width)) return px(n.style.width);
    var m = 0; n.kids.forEach(function (k) { if (shown(k)) m = Math.max(m, wide(k, room)); }); return Math.min(room, flowing(n) ? n.kids.reduce(function (a, k) { return a + (shown(k) ? wide(k, room) + 8 : 0); }, 0) : m);
  }
  function text(n, z, col) { var t = say(n).trim(); if (t) ui.text(t, z, col); }
  function bad(n) { return has(n, 'bad') ? '#ff8b95' : undefined; }
  function go(k, id, room, cx) { if (k.nodeType === 3) { var t = clean(k.t); if (t.trim()) { if (cx && cx.row) ui.frameText(); ui.text(t, cx && cx.z || 0, null, !(cx && cx.row)); } return; } if (inline(k)) one(k, id, room, cx || {}); else block(k, id, room, cx || {}); }
  /* a row that wraps */
  function flow(n, id, room, cx) {
    var x = 0, gap = /gfxpal|colboxes|gfxstrip/.test(n.cls) ? 4 : 8, tall = 0, first = true, L = n.kids.filter(shown), widgets = L.some(function (k) { return k.nodeType === 1 && (k.tag === 'button' || k.tag === 'select' || k.tag === 'input' || has(k, 'seg')); });
    L.forEach(function (k) { if (k.tag === 'button') { var p = picOf(k); if (p) tall = Math.max(tall, size(p, 200)[1]); } });
    L.forEach(function (k, i) { if (k.nodeType === 3 && !k.t.trim()) return; var w = wide(k, room); if (!first && x + gap + w <= room) { ui.same(gap); x += gap + w; } else x = w; first = false; ui.group(); go(k, id + '.' + i, Math.min(room, Math.max(w, 40)), { row: widgets, tall: tall, z: cx.z }); ui.endGroup(); });
  }
  function grid(n, id, room, min) {
    var L = n.kids.filter(shown), gap = 14, c = Math.max(1, Math.min(L.length, Math.floor((room + gap) / (min + gap)))), w = Math.floor((room - gap * (c - 1)) / c); if (min >= 300 && L.length > c) c = Math.max(1, c);
    L.forEach(function (k, i) { if (i % c) ui.same(gap); if (has(k, 'card')) { ui.child('g' + id + '.' + i, w, 0, 1); inside(k, id + '.' + i, w - 36, {}); ui.endChild(); } else { ui.child('g' + id + '.' + i, w, 0, 5); go(k, id + '.' + i, w, { cell: true }); ui.endChild(); } });
  }
  function field(n, id, room) { var L = n.kids.filter(shown), lab = L[0], c = L.slice(1), chg = c.some(function (k) { return has(k, 'chg'); }); if (lab && lab.tag === 'span') ui.text(say(lab), 1, chg ? '#ffb340' : null); else c = L; c.forEach(function (k, i) { if (k.tag === 'small') ui.tip(say(k)); else go(k, id + '.' + i, room, {}); }); }
  function turn(n, v) { n.checked = v; n.fire('input'); n.fire('change'); }
  function one(n, id, room, cx) {
    var t, w, v, p, s, q; if (n.disabled) ui.dim(true);
    if (n.tag === 'button') {
      t = say(n).trim(); p = picOf(n);
      if (n.style.background || has(n, 'clear')) { if (ui.swatch('b' + id, has(n, 'clear') ? '' : n.style.background, aria(n, 'pressed'), 30)) n.fire('click'); ui.tip(n.a.title || ''); }
      else if (p) { var card = has(n, 'lvcard'), b = card && n.querySelector('b'), ab = card && n.querySelector('.pvabout'); w = card ? room : wide(n, room); s = size(p, card ? room - 14 : 200); if (card) t = say(b) + '\n' + say(ab); q = card ? s[1] + 74 : (cx.tall || s[1]) + (t ? t.indexOf('\n') > 0 ? 44 : 28 : 12); if (ui.tile('b' + id, pic(cvOf(p)), s[0], s[1], t, aria(n, 'pressed'), false, w, q)) n.fire('click'); }
      else { var on = aria(n, 'pressed'); if (ui.button(t + '##' + id, on || /wiznext|nesbtn/.test(n.cls) ? 1 : has(n, 'danger') ? 3 : has(n, 'ghost') ? 2 : 0, 0, true)) n.fire('click'); if (n.a.title) ui.tip(n.a.title); }
    } else if (has(n, 'pvi')) { ui.text('(?)', 1, null, false); ui.tip(n.a.title || ''); }
    else if (n.tag === 'select') { var o = n.options, i = -1, val = n.value; if (!n._o || n._o.length !== o.length) n._o = o.map(function (x) { return clean(x.textContent).replace(' * (changed)', ' (changed)'); }); o.forEach(function (x, k) { if (i < 0 && x.value === val) i = k; }); v = ui.combo('s' + id, n._o, i, Math.min(room || 430, selW(n))); if (v !== i && o[v]) { n.value = o[v].value; n.fire('change'); } }
    else if (n.tag === 'input') input(n, id, room);
    else if (n.tag === 'canvas') canvas(n, id, room); else if (n.tag === 'img') { p = cvOf(n); if (p) { s = size(n, room); ui.image(pic(p), s[0], s[1]); } }
    else if (n.tag === 'a') { if (/^https:/.test(n.a.href || '')) ui.link(say(n), n.a.href); else text(n, 0); }
    else if (n.tag === 'label') { p = find(n, function (k) { return k.tag === 'input' && k.a.type === 'checkbox'; }); if (p) { if (p.disabled) ui.dim(true); v = ui.check(say(n).trim() + '##' + id, p.checked); if (p.disabled) ui.endDim(); if (v !== p.checked) turn(p, v); } else field(n, id, room); }
    else if (wordsOnly(n)) { if (cx.row) ui.frameText(); if (has(n, 'chip') || has(n, 'wiztag')) ui.text(say(n), 1, has(n, 'ok') ? '#7ddc8a' : '#ffb340', false); else ui.text(say(n), cx.z !== undefined && cx.z || (has(n, 'note') ? 1 : 0), null, !cx.row); } else inside(n, id, room, cx);
    if (n.disabled) ui.endDim();
  }
  function input(n, id, room) {
    var t = n.a.type || 'text', v, w = Math.min(inW(n), room || 400); if (n.a.readonly !== undefined) { ui.text(n.value, 0); return; }
    if (t === 'checkbox') { v = ui.check('##' + id, n.checked); if (v !== n.checked) turn(n, v); }
    else if (t === 'range') { v = ui.slider('i' + id, +n.value, +n.a.min, +n.a.max, w); if (v !== +n.value) { n.value = v; n._moved = true; n.fire('input'); } if (ui.released() && n._moved) { n._moved = false; n.fire('change'); } }
    else if (t === 'color') { v = ui.color('i' + id, n.value, w); if (v) { n.value = v; n.fire('input'); n.fire('change'); } if (n.a.title) ui.tip(n.a.title); }
    else { v = ui.input('i' + id, n.value, +n.a.maxlength || 200, w, n.a.placeholder || ''); if (v !== null) { n.value = v; n.fire('input'); n.fire('change'); } }
  }
  function canvas(n, id, room) {
    var s = size(n, room), k = pic(n), hot = n.on && (n.on.pointerdown || n.on.click || n.on.pointermove); n.box = s;
    if (hot) point(n, ui.layers('c' + id, [k], [1], s[0], s[1]), s); else ui.image(k, s[0], s[1]);
  }
  /* the mouse on a picture: [x, y, 0 away 1 over 2 pressed 3 held 4 let go, button] */
  function point(n, r, s) {
    var st = r[2], e = { clientX: r[0] * s[0], clientY: r[1] * s[1], button: r[3], buttons: st === 3 || st === 2 ? 1 : 0 }, moved = n.ex !== e.clientX || n.ey !== e.clientY;
    if (st === 2) { if (r[3] === 2) n.fire('contextmenu', e); else n.fire('pointerdown', e); } else if (st === 3) { if (moved) { var ox = n.ex, oy = n.ey, d = Math.min(200, Math.ceil(Math.max(Math.abs(e.clientX - ox), Math.abs(e.clientY - oy)) / 8)), i; for (i = 1; i < d; i++) n.fire('pointermove', { clientX: ox + (e.clientX - ox) * i / d, clientY: oy + (e.clientY - oy) * i / d, button: r[3], buttons: 1 }); n.fire('pointermove', e); } }   /* a quick stroke leaves no gaps */ else if (st === 4) { if (moved) n.fire('pointermove', e); n.fire('pointerup', e); if (r[3] !== 2 && r[0] >= 0 && r[1] >= 0 && r[0] < 1 && r[1] < 1) n.fire('click', e); } else if (st === 1) { if (moved || !n.inn) n.fire('pointermove', e); }
    if (st && !n.inn) n.inn = true; else if (!st && n.inn) { n.inn = false; n.fire('pointerleave', e); } n.ex = e.clientX; n.ey = e.clientY;
  }
  /* the map: its pictures lie on top of each other, the last one takes the mouse */
  function stack(n, id, room) {
    var L = n.kids.filter(function (k) { return k.tag === 'canvas' && shown(k); }), W = px(L[0].style.width) || L[0]._w, HH = px(L[0].style.height) || L[0]._h, last = L[L.length - 1]; last.box = [W, HH];
    var r = ui.layers('m' + id, L.map(function (k) { return pic(k); }), L.map(function (k) { return k.style.opacity ? +k.style.opacity : 1; }), W, HH); point(last, r, [W, HH]);
  }
  function para(n, id, room, z, col) { if (n.kids.every(wordsOnly)) { text(n, z, col); return; } var x = 0, first = true; n.kids.forEach(function (k, i) { if (!shown(k)) return; var t = say(k); if (k.nodeType === 3 && !t.trim()) return; var w = wordsOnly(k) ? ui.textSize(t, z) : wide(k, room); if (k.tag === 'a') w = ui.textSize(t, 0); if (!first && x + w <= room) { ui.same(k.nodeType === 3 || k.tag === 'a' || wordsOnly(k) ? 0 : 8); x += w; } else x = w; first = false; if (wordsOnly(k)) ui.text(t, z, col, w > room); else go(k, id + '.' + i, room, { z: z }); }); }
  /* what is in it, one under the other; words and buttons that follow each other share a row */
  function inside(n, id, room, cx) {
    var L = n.kids.filter(shown), i = 0, run; while (i < L.length) { if (!inline(L[i])) { block(L[i], id + '.' + i, room, cx); i++; continue; } run = []; var at = i; while (i < L.length && inline(L[i])) run.push(L[i++]); if (run.length === 1) go(run[0], id + '.' + at, room, cx); else flow({ kids: run, cls: '', nodeType: 1 }, id + '_' + at, room, cx); }
  }
  function block(n, id, room, cx) {
    var t = n.tag, w, v, r; if (n.nodeType === 3) { go(n, id, room, cx); return; }
    if (t === 'h1' || t === 'h2') { text(n, 3); return; } if (t === 'h3' || t === 'h4') { if (n.kids.every(wordsOnly)) text(n, 2); else flow(n, id, room, { z: 2 }); return; }
    if (t === 'p') { if (has(n, 'gfxpick')) flow(n, id, room, cx); else para(n, id, room, has(n, 'note') || has(n, 'credit') || has(n, 'bad') ? 1 : 0, bad(n)); return; }
    if (t === 'textarea') { v = ui.area('t' + id, n.value, +n.a.rows || 3, 0); if (v[1] && v[0] !== n.value) { n.value = v[0]; if (v[1] === 1) n.fire('input'); } if (v[1] === 2) n.fire('change'); return; }
    if (t === 'details') { if (has(n, 'card')) { ui.child('k' + id, 0, 0, 1); room -= 36; } var sm = n.kids.filter(function (k) { return k.tag === 'summary'; })[0]; r = ui.fold(say(sm).trim() + '##f' + id, n.open); if (r !== n.open) { n.open = r; n.fire('toggle'); } if (r) { ui.space(2); n.kids.forEach(function (k, i) { if (k !== sm && shown(k)) go(k, id + '.' + i, room, {}); }); } if (has(n, 'card')) ui.endChild(); return; }
    if (t === 'li') { var g = n.kids.length === 2 && n.kids[0].tag === 'b' && n.kids[1].tag === 'span'; if (g) { text(n.kids[0], 0); text(n.kids[1], 1); ui.space(2); } else if (n.kids.every(wordsOnly)) ui.text('•  ' + say(n).trim(), 1); else inside(n, id, room, cx); return; }
    if (has(n, 'colslide')) { ui.frameText(); ui.text(say(n.kids[0]), 0, null, false); ui.same(0); ui.cursor(130, ui.cursor()[1]); one(n.kids[1], id + '.1', room, {}); return; }
    if (t === 'table') { table(n, id); return; }
    if (has(n, 'wzrail')) { r = ui.seg('w' + id, n.kids.map(function (k) { var s = say(k).trim(); return s.replace(/^(\d+)\s*/, '$1  '); }), v = n.kids.map(function (k) { return has(k.kids[0], 'on'); }).indexOf(true)); if (r !== v) n.kids[r].kids[0].fire('click'); return; }
    if (has(n, 'seg') && n.kids.some(function (k) { return k.tag !== 'button' || k.a['aria-label']; })) { n.kids.forEach(function (k, i) { if (i) ui.same(4); go(k, id + '.' + i, 80, { row: true }); }); return; }
    if (has(n, 'seg')) { v = -1; n.kids.forEach(function (k, i) { if (aria(k, 'pressed')) v = i; }); r = ui.seg('w' + id, n.kids.map(say), v); if (r !== v && n.kids[r]) n.kids[r].fire('click'); return; }
    if (has(n, 'meter')) { ui.progress((parseFloat(n.kids[0].style.width) || 0) / 100, ''); return; }
    if (n.style.background && picOf(n)) { var pc = picOf(n); if (!px(n.style.width)) { if (!cvOf(pc)) return; s = size(pc, room); ui.back(s[0], s[1], n.style.background); one(pc, id + '.0', room, cx); return; } var cv = cvOf(pc), W = px(n.style.width), HH = px(n.style.height), s = size(pc, W); ui.group(); ui.back(W, HH, n.style.background); var at = ui.cursor(); ui.dummy(W, HH); ui.cursor(at[0] + (W - s[0]) / 2, at[1] + (HH - s[1]) / 2); ui.image(pic(cv), s[0], s[1]); ui.cursor(at[0], at[1] + HH + 8); ui.dummy(1, 0); ui.endGroup(); return; }
    if (n.style.overflow === 'auto') { var c = picOf(n), z = c ? size(c, 1e9) : [room, 300]; v = Math.min(z[1] + 14, 470); r = ui.scrollBox('x' + id, Math.min(room, z[0] + 14), v, n.goto ? n.at : undefined); if (n.goto) n.goto--; else n.at = r; n.box = [Math.min(room, z[0] + 14), v]; inside(n, id, 1e9, cx); ui.endChild(); return; }
    w = gridMin(n); if (w) { grid(n, id, room, w); return; }
    if (has(n, 'mapws')) { mapws(n, id, room); return; }
    if (has(n, 'card')) { if (n.tall && !ui.visible(n.tall)) { ui.dummy(10, n.tall); return; } ui.child('k' + id, cx.cell ? room : 0, 0, 1); inside(n, id, ui.avail()[0], {}); ui.endChild(); n.tall = ui.itemSize()[1]; return; }
    if (has(n, 'twocol') || has(n, 'ivgrid')) { columns(n, id, room); return; }
    if (has(n, 'ivcards')) { cards(n, id, room); return; }
    if (has(n, 'npchead') || has(n, 'opthead')) { head(n, id, room); return; }
    if (has(n, 'evkinds')) { n.kids.forEach(function (k, i) { if (ui.tile('e' + id + '.' + i, '', 0, 0, k.kids.filter(function (q) { return !has(q, 'evi'); }).map(function (q) { return clean(q.textContent).trim(); }).filter(Boolean).join('\n'), aria(k, 'pressed'), false, room, 54)) k.fire('click'); }); return; }
    if (has(n, 'ptabs')) { v = -1; n.kids.forEach(function (k, i) { if (aria(k, 'pressed')) v = i; }); r = ui.seg('w' + id, n.kids.map(say), v); if (r !== v && n.kids[r]) n.kids[r].fire('click'); return; }
    if (has(n, 'txlist')) { list(n, id); return; }
    if (has(n, 'textline')) { ui.push('l' + id); inside(n, id, room, {}); ui.pop(); ui.space(3); return; }
    if (has(n, 'npctalk')) { ui.child('n' + id, 0, 0, 1); inside(n, id, ui.avail()[0], {}); ui.endChild(); return; }
    if (flowing(n)) { flow(n, id, room, cx); return; }
    inside(n, id, room, cx);
  }
  function tall() { return DRAW.tall - ui.cursor()[1] - 4; }
  /* the list on the left and what is picked on the right, each with its own scroll bar */
  function columns(n, id, room) {
    var L = n.kids.filter(shown), h = Math.max(420, tall() - (n.parentNode && n.parentNode.kids[n.parentNode.kids.length - 1] !== n ? 30 : 0)), w = has(n, 'txws') ? 330 : Math.max(330, Math.min(has(n, 'ivgrid') ? 560 : 440, room * (has(n, 'ivgrid') ? 0.44 : 0.38)));
    if (room < 640 || L.length !== 2) { L.forEach(function (k, i) { go(k, id + '.' + i, room, {}); }); return; }
    L.forEach(function (k, i) { if (i) ui.same(12); ui.child('c' + id + i, i ? 0 : w, h, 0, true); block(k, id + '.' + i, ui.avail()[0], {}); ui.endChild(); });
  }
  /* small picture cards in even columns; the ones out of sight are only counted */
  function cards(n, id, room) {
    var mon = has(n, 'moncards'), gap = 8, c = Math.max(1, Math.floor((room + gap) / ((mon ? 112 : 108) + gap))), w = Math.floor((room - gap * (c - 1)) / c), at = 0;
    n.kids.forEach(function (k, i) { if (!shown(k)) return; if (k.tag !== 'button') { at = 0; if (has(k, 'mongrphead')) { ui.space(2); ui.text(k.kids.map(function (x) { return clean(x.textContent); }).join('   '), 1); } else go(k, id + '.' + i, room, {}); return; }
      var p = picOf(k), cv = p && cvOf(p), s = cv ? size(p, w - 12) : [0, 0], h; if (s[1] > 84) s = [s[0] * 84 / s[1], 84]; h = mon ? 130 : cv ? s[1] + 48 : 46; if (at % c) ui.same(gap); at++;
      if (!ui.visible(h)) { ui.dummy(w, h); return; } if (ui.tile('b' + id + '.' + i, cv ? pic(cv) : '', s[0], s[1], say(k).replace(/   /g, '\n'), aria(k, 'pressed'), has(k, 'chg'), w, h)) k.fire('click'); });
  }
  function list(n, id) { n.kids.forEach(function (k, i) { if (!shown(k)) return; if (k.tag !== 'button') { go(k, id + '.' + i, ui.avail()[0], {}); return; } var c = k.kids.length > 1 ? clean(k.kids[k.kids.length - 1].textContent) : '', t = clean((k.kids.length > 1 ? k.kids[0] : k).textContent).trim(); ui.push(id + i); if (ui.nav(t, aria(k, 'pressed'), c)) k.fire('click'); ui.pop(); }); }
  /* a picture, words, and a button at the end */
  function head(n, id, room) {
    var L = n.kids.filter(shown), left = 0; L.forEach(function (k) { if (k.tag !== 'div' && k.tag !== 'h3') left += wide(k, room) + 10; });
    L.forEach(function (k, i) { if (i) ui.same(10); if (k.tag === 'div' || k.tag === 'h3') { var w = Math.max(80, room - left - 6); ui.child('h' + id + i, w, 0, 5); if (k.tag === 'h3') text(k, 2); else inside(k, id + '.' + i, w, {}); ui.endChild(); } else { ui.group(); go(k, id + '.' + i, room, {}); ui.endGroup(); } });
  }
  /* the map editor: tools | map | what to paint with */
  function mapws(n, id, room) {
    var part = function (c) { return find(n, function (k) { return has(k, c); }); }, tools = part('vtools'), box = part('mapbox'), fl = part('mapfloat'), pal = part('palbox'), st = part('edstatus'), h, side = room > 1500 ? 400 : 330, mid, k, r, b;
    n.kids.forEach(function (x, i) { if (x.nodeType === 1 && shown(x) && !has(x, 'ws') && !has(x, 'edstatus')) go(x, id + '.' + i, room, {}); });
    h = Math.max(300, tall() - 42); mid = room - side - 10;
    if (tools && shown(tools)) { mid -= 134; ui.child('tl' + id, 124, h, 0, true); b = false; tools.kids.forEach(function (t, i) { if (t.tag !== 'button') { b = b || has(t, 'vsep'); return; } if (has(t, 'vb') && !b) { b = true; } if (has(t, 'vb') && !has(tools.kids[i - 1], 'vb')) { ui.space(4); ui.text('Brush size', 1); } var w = t.kids.filter(function (q) { return has(q, 'vl'); })[0], y = t.kids.filter(function (q) { return has(q, 'vk'); })[0]; if (ui.button((w ? clean(w.textContent) + '  (' + clean(y.textContent) + ')' : say(t)) + '##' + id + i, aria(t, 'pressed') ? 1 : 0, 122, !t.disabled)) t.fire('click'); if (t.a.title) ui.tip(t.a.title); }); ui.endChild(); ui.same(10); }
    ui.group(); k = box.kids.filter(function (x) { return has(x, 'mapstack'); })[0];
    r = ui.scrollBox('map' + id, mid, h - 42, box._want ? [box.scrollLeft || 0, box.scrollTop || 0] : undefined); box.box = [mid, h - 42];
    if (k) { if (box._want) box._want--; else if (r[0] !== box.scrollLeft || r[1] !== box.scrollTop) { box.scrollLeft = r[0]; box.scrollTop = r[1]; if (box.onscroll) box.onscroll(); }
      stack(k, id, mid); b = H.navAt(); if (b[2] && b[1] > 1) ui.over(b[1] === 3 ? 'Arrows or D-pad: move the map.  Esc or B: back to the buttons' : 'Enter or A on the map: move it', r[0] + 10, r[1] + 8, '#ffffff'); r = ui.wheel(); if (r[1] && r[0]) { b = find(fl, function (q) { return q.tag === 'button' && q.a['aria-label'] === (r[0] > 0 ? 'Bigger' : 'Smaller'); }); if (b && !b.disabled) b.fire('click'); } }
    else { ui.space(8); inside(box, id + '.b', mid, {}); if (!box.kids.length) ui.text('Opening the map…', 1); } ui.endChild(); flow(fl, id + '.f', mid, {}); ui.endGroup(); ui.same(10);
    ui.child('pal' + id, side, h, 0, true); block(pal, id + '.p', ui.avail()[0], {}); ui.endChild(); if (st) flow(st, id + '.s', room, {});
  }
  function table(n, id) { var rows = [], hd = [], trs = []; (function walk(x) { x.kids.forEach(function (k) { if (k.tag === 'tr') { if (k.kids[0] && k.kids[0].tag === 'th' && k.kids.length > 2) hd = k.kids.map(say); else { rows.push(k.kids.map(say)); trs.push(k); } } else if (k.nodeType === 1) walk(k); }); })(n); if (!hd.length) hd = (rows[0] || []).map(function () { return ''; }); if (!hd.length || !ui.table('t' + id, hd.map(function (x, i) { return [x + '##' + i, i ? 100 : 0]; }))) return; rows.forEach(function (r, i) { ui.row(); var t = trs[i], hot = t.on && t.on.click; r.forEach(function (c, j) { ui.col(); if (hot && !j) { if (ui.button(c + '##r' + i, has(t, 'on') ? 1 : 2, 44, true)) t.fire('click'); } else ui.text(c, 0, has(t, 'chg') ? '#ffb340' : null); }); }); ui.endTable(); }
  return { page: function (root, room) { inside(root, 'p', room, {}); }, sweep: sweep, pic: pic, size: size };
})();
