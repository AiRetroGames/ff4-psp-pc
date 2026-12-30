/* Made by tools/build_tool.py from the FF4 PSP Creator's page: do not edit by hand. */
var TOOLUI = (function (window, document, localStorage, Sfx, navigator, indexedDB, performance, URL, Blob, Image, FileReader, setTimeout, clearTimeout, setInterval, clearInterval, ImageData, console, innerWidth, innerHeight) {
  var $ = function (s, r) { return (r || document).querySelector(s); };
  function h(tag, attrs) {
    var el = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      var v = attrs[k];
      if (v === null || v === undefined || v === false) return;
      if (k === 'class') el.className = v;
      else if (k === 'text') el.textContent = v;
      else if (k.slice(0, 2) === 'on') el.addEventListener(k.slice(2), v);
      else el.setAttribute(k, v === true ? '' : v);
    });
    for (var i = 2; i < arguments.length; i++) add(el, arguments[i]);
    return el;
  }
  function add(el, c) { if (c === null || c === undefined || c === false) return; if (Array.isArray(c)) c.forEach(function (x) { add(el, x); }); else el.appendChild(typeof c === 'object' ? c : document.createTextNode(String(c))); }

  var KIT = null, TOOL = 'FF4 Complete Collection Creator', GAMEN = 'Final Fantasy IV: The Complete Collection';
  var S = { g: null, name: '', st: null, tab: 'home', area: null, map: null, zoom: 2, mode: 'look', brush: null, q: '', textSel: null, busy: false };
  window.__ff4dbg = function (w) { return !window.__dbg ? null : w === 'container' ? container : w === 'sheet' ? spriteSheet : S; };   /* test hook: only answers when a test set window.__dbg */
  var LS = 'ff4cc_state_v1', NAMES = FF4_NAMES;
  function fresh() { return { v: 1, text: {}, cells: {}, hit: {}, chest: {}, ppl: {}, add: {}, door: {}, wwarp: {}, went: {}, wobj: {}, wlab: {}, item: {}, spell: {}, make: {}, shop: {}, hero: {}, tay: {}, quest: {}, opts: {}, newchest: {}, fname: '' }; }
  function save() { var j = JSON.stringify(S.st); try { localStorage.setItem(LS, j); } catch (e) {} if (KIT) KIT.record(j); }
  function plain() { return KIT && KIT.isPublic(); }
  function load() { try { var o = JSON.parse(localStorage.getItem(LS) || 'null'); if (o && o.v === 1) return mergeState(o); } catch (e) {} return fresh(); }
  function mergeState(o) { var f = fresh(); Object.keys(f).forEach(function (k) { if (o[k] === undefined) o[k] = f[k]; }); return o; }
  function changeCount() { var n = newRooms().length + titleMine().length + Object.keys(S.st.newdoor || {}).length + Object.keys(S.st.text).length + Object.keys(S.st.chest).length + Object.keys(S.st.newchest || {}).length + Object.keys(S.st.ppl).length + Object.keys(S.st.door).length + Object.keys(S.st.went || {}).length + Object.keys(S.st.wobj || {}).length + Object.keys(S.st.item || {}).length + Object.keys(S.st.spell || {}).length + Object.keys(S.st.make || {}).length + Object.keys(S.st.shop || {}).length + FF4HEROES.count(S.st.hero) + 0 + (S.st.opts && S.st.opts.pots ? 1 : 0) + (optOn('baronOpen') ? 1 : 0) + (optOn('cecilIntro') ? 1 : 0) + (optOn('ff4only') ? 1 : 0) + (glowLevel() ? 1 : 0) + (optOn('ff2heal') ? 1 : 0) + (rzOn() ? 1 : 0); Object.keys(S.st.add).forEach(function (k) { n += S.st.add[k].length; }); Object.keys(S.st.cells).forEach(function (k) { n += Object.keys(S.st.cells[k]).length; }); Object.keys(S.st.hit).forEach(function (k) { n += Object.keys(S.st.hit[k]).length; }); return n; }
  /* a toast at the bottom; a message ending in … (work going on) stays longer, or until the next one */
  function top(t, bad) { if (bad && window.Sfx) Sfx.play('error'); var m = $('#topMsg'); if (!m) return; m.className = 'toast' + (t ? ' show' : '') + (bad ? ' bad' : ''); m.textContent = t || ''; clearTimeout(top.tm); if (t) top.tm = setTimeout(function () { m.classList.remove('show'); }, /…$/.test(t) ? 25000 : bad ? 12000 : 7000); }

  /* ---------- names (from this page; the game itself has no list of place names) ---------- */
  function areaName(c) {
    if (typeof WORLDS !== 'undefined' && WORLDS[c]) return WORLDS[c];
    var a = NAMES.area[c]; if (!a) return c.replace(/^CN_/, '').replace(/_/g, ' ');
    /* number the parts among the places the list really shows, so there's never a 'part 5' without parts 3 and 4 */
    var vis = null; try { if (S.g) { if (S.visG !== S.g) { S.visG = S.g; S.visAreas = areas().reduce(function (o, k) { o[k] = 1; return o; }, {}); } vis = S.visAreas; } } catch (e) {}
    var same = Object.keys(NAMES.area).filter(function (k) { return NAMES.area[k].n === a.n && (vis ? vis[k] : !(typeof NOT_FF4 !== 'undefined' && NOT_FF4[k])); }).sort();
    return same.length > 1 ? a.n + ' (part ' + (same.indexOf(c) + 1) + ')' : a.n;
  }
  var KIND = { townroom: 'Room', dtownroom: 'Room', town: 'Town', dtown: 'Town', castleroom1: 'Room', castleroom2: 'Room', dcastleroom1: 'Room', dcastleroom2: 'Room', castle1: 'Castle', castle2: 'Castle', dcastle1: 'Castle',
    cave1: 'Cave', cave2: 'Cave', cave1water: 'Water cave', mountain: 'Mountain', ship: 'Ship', crystal1: 'Crystal room', crystal2: 'Crystal room', machine1: 'Machine room', machine2: 'Machine room', moonway: 'Moon path',
    underground: 'Underground', last1: 'Depths', last2: 'Depths', rakka: 'Falling area', llusiontown: 'Illusion town' };
  var ROOMS = typeof FF4_ROOMS !== 'undefined' ? FF4_ROOMS : {}, SHOPK = typeof FF4_SHOPKINDS !== 'undefined' ? FF4_SHOPKINDS : [];
   
  var DECKEEP = typeof FF4_DECOR !== 'undefined' ? FF4_DECOR : {}, DECANY = {}; Object.keys(DECKEEP).forEach(function (k) { DECKEEP[k].forEach(function (g) { DECANY[g] = 1; }); });
  function decKept(place, fam, sig) { var L = DECKEEP[place + '|' + fam]; return L ? L.indexOf(sig) >= 0 : !!DECANY[sig]; }
  function mapName(c, m) {
    var nr0 = typeof newRoomOf === 'function' ? newRoomOf(m) : null; if (nr0) return '★ ' + nr0.name;
    var named = ROOMS[m.toLowerCase()]; if (named) return named;
    var wm = /^wm_(earth|under|luna)(\d+)([a-z]?)\./i.exec(m);
    if (wm) return { earth: 'Overworld', under: 'Underworld', luna: 'The Moon' }[wm[1].toLowerCase()] + (+wm[2] > 1 ? ' ' + +wm[2] : '') + (wm[3] ? ' (' + wm[3].toUpperCase() + ')' : '');
    if (/^castleroom/i.test(m) && /town|village/i.test(c)) { var nb = parseInt(m.replace(/\.[^.]+$/, '').split('_').pop(), 10); return 'Building' + (isNaN(nb) ? '' : ' ' + nb); }
    var stem = m.replace(/\.[^.]+$/, ''), bg = /_bg$/i.test(stem), p = stem.replace(/_bg$/i, '').split('_'), kind = KIND[p[0].toLowerCase()] || p[0], num = parseInt(p[p.length - 1], 10);
    if (kind === 'Town' && num === 1 && !bg) return 'Town';
    return kind + (isNaN(num) ? '' : ' ' + num) + (bg ? ' (background layer)' : '');
  }

  /* ---------- loading the game ---------- */
  /* ---------- remember the game in this browser (IndexedDB keeps its own copy; never uploaded) ---------- */
  var ISODB = 'ff4cc_iso_v1';
  function isoDb(fn) { try { var q = indexedDB.open(ISODB, 1); q.onupgradeneeded = function () { q.result.createObjectStore('iso'); }; q.onsuccess = function () { try { fn(q.result); } catch (e) {} }; q.onerror = function () {}; } catch (e) {} }
  function isoSave(f) {
    top('✓ Your game is loaded. Saving it in this browser so it opens by itself next time…');
    try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) {}
    isoDb(function (db) {
      var tx = db.transaction('iso', 'readwrite'); tx.objectStore('iso').put({ name: f.name, file: f }, 'last');
      tx.oncomplete = function () { showForget(true); top('✓ ' + GAMEN + ' is loaded and remembered on this computer. It stays in your browser and is never uploaded.'); };
      tx.onerror = tx.onabort = function () { try { console.warn('remember failed', tx.error && tx.error.name, tx.error && tx.error.message); } catch (e) {} top('Your game is loaded, but this browser has no room to remember it (it needs about 880 MB). You’ll pick it again next time.'); };
    });
  }
  function isoForget() { isoDb(function (db) { var tx = db.transaction('iso', 'readwrite'); tx.objectStore('iso').delete('last'); tx.oncomplete = function () { showForget(false); top('Forgotten. The browser’s copy of your game is deleted; load it again next time.'); }; }); }
  function isoRestore() { isoDb(function (db) { var g = db.transaction('iso').objectStore('iso').get('last'); g.onsuccess = function () { var o = g.result; if (!o || !o.file || S.g) return; showForget(true); top('Opening your remembered game…'); loadFile(o.file, true); }; }); }
  function showForget(on) { var b = $('#forgetIso'); if (b) b.hidden = !on; }
  function loadFile(f, fromSaved) {
    if (!f) return;
    if (!/\.iso$/i.test(f.name) && f.size !== FF4.GAME.isoSize) { top(plain() ? 'That isn’t a PSP game disc image. Choose your ' + GAMEN + ' .iso file.' : 'Not an .iso (' + f.name + ').', true); return; }
    top('Checking your game…');
    FF4.open(f).then(function (g) {
      S.g = g; S.name = f.name;
      /* the game's own menu picture from your ISO, shown on the game card until a cover is added */
      FF4.isoFind(g.rd, '/PSP_GAME/ICON0.PNG').then(function (l) { return g.rd.read(l.lba * 2048, l.size); }).then(function (b) { S.icon = URL.createObjectURL(new Blob([b], { type: 'image/png' })); render(); }).catch(function () {});
      return FF4.file(g, 'data/message/message_en.lzs').then(function (d) { g.text = FF4.textLoad(d); g.textDec = d; });
    }).then(function () {
      var chip = $('#romChip'); chip.className = 'chip ok'; chip.textContent = 'Game recognized';
      $('#romMeta').textContent = plain() ? GAMEN + ' (US)' : 'ULUS10560, PAC1 at LBA ' + S.g.pac1.lba + ', ' + Object.keys(S.g.table).length + ' files';
      top('✓ ' + GAMEN + ' is loaded. It stays in your browser and is never uploaded.');
      if (!fromSaved) isoSave(f);
      paradeLoad(); wzLoaded();
      render();
    }).catch(function (e) {
      S.g = null; if (fromSaved) isoForget();
      var why = e && e.message;
      top(why === 'size' ? (plain() ? 'That’s not the right copy. Use an unchanged US copy of ' + GAMEN + ' (ULUS10560).' : 'Size ' + f.size + ' bytes; the US ISO is ' + FF4.GAME.isoSize + '.') :
        why === 'id' ? 'That disc is a different game or version. Use the US ' + GAMEN + ' (ULUS10560).' : 'Couldn’t read that file: ' + why, true);
      render();
    });
  }
  /* the party marches across the top (HD skin, v0.7.0): each hero's battle sprite sheet from YOUR ISO (BattleFF4Char.lzs, 256x144,
     48x48 frames; the first two frames of the top row are the standing/walking poses, facing left, so they walk right to left). */
  var PARADE = [12, 1, 13, 2, 10, 7, 6, 5, 8, 9, 4, 11, 0, 14];
  function paradeLoad() {
    var el = $('#parade'); if (!el || !S.g) return;
    FF4.file(S.g, 'data/battle/BattleFF4Char.lzs').then(function (c) {
      var ents = FF4.entries(c), sheets = [];
      PARADE.forEach(function (k) {
        var nm = 'bchara_4_' + ('0' + k).slice(-2) + '.tm2', e = ents.filter(function (x) { return x.name === nm; })[0]; if (!e) return;
        var p = FF4.pic(c, e.off, e.size); if (!p) return;
        var cv = document.createElement('canvas'); cv.width = p.w; cv.height = p.h; var id = new ImageData(p.w, p.h);
        id.data.set(p.rgba.subarray(0, p.w * p.h * 4)); cv.getContext('2d').putImageData(id, 0, 0); sheets.push(cv.toDataURL());
      });
      if (!sheets.length) return;
      var W = Math.max(320, el.clientWidth || (el.parentNode && el.parentNode.clientWidth) || 1000), gap = 56, speed = 42, n = sheets.length, dur = (W + 80 + n * gap + 240) / speed;
      el.replaceChildren.apply(el, sheets.map(function (u, i) {
        var d = document.createElement('div'); d.className = 'walker';
        d.style.backgroundImage = 'url(' + u + ')';
        d.style.setProperty('--from', (W + 20) + 'px'); d.style.setProperty('--dur', dur.toFixed(1) + 's'); d.style.setProperty('--delay', (i * gap / speed).toFixed(2) + 's'); d.style.setProperty('--i', i);
        d.style.transform = 'translateX(' + (W + 20) + 'px)';
        return d;
      }));
      el.hidden = false;
      
    }).catch(function () {});
  }
  



  function paradeMonsters(el, W) {
    Promise.all(['wld_map00', 'wld_map01', 'wld_map02'].map(function (n) { return FF4.file(S.g, 'data/battle/ff4mon/' + n + '_mon.lzs').catch(function () { return null; }); })).then(function (cs) {
      var pics = [], seen = {};
      cs.forEach(function (c) {
        if (!c) return;
        FF4.entries(c).forEach(function (e) {
          if (seen[e.name]) return; seen[e.name] = 1;
          var d, p; try { d = FF4.lzssDecode(c.subarray(e.off, e.off + e.size)); p = FF4.pic(d, 0, d.length); } catch (x) { return; }
          if (!p || p.w !== 64 || p.h !== 64) return;
          var x0 = 64, y0 = 64, x1 = -1, y1 = -1;
          for (var y = 0; y < 64; y++) for (var x = 0; x < 64; x++) if (p.rgba[(y * 64 + x) * 4 + 3] > 16) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
          if (x1 < 0) return;
          var sig = (x1 - x0) + ':' + (y1 - y0) + ':'; for (var q = 0; q < 64 * 64; q += 37) sig += p.rgba[q * 4 + 3] > 16 ? 1 : 0;   /* same outline = recolored copy: keep one */
          if (seen[sig]) return; seen[sig] = 1;
          var cv = document.createElement('canvas'); cv.width = 64; cv.height = 64; var id = new ImageData(64, 64); id.data.set(p.rgba.subarray(0, 64 * 64 * 4)); cv.getContext('2d').putImageData(id, 0, 0);
          var cut = document.createElement('canvas'); cut.width = x1 - x0 + 1; cut.height = y1 - y0 + 1; cut.getContext('2d').drawImage(cv, x0, y0, cut.width, cut.height, 0, 0, cut.width, cut.height);
          pics.push({ u: cut.toDataURL(), w: cut.width, h: cut.height });
        });
      });
      if (!pics.length) return;
      for (var i = pics.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = pics[i]; pics[i] = pics[j]; pics[j] = t; }
      pics.slice(0, 4).forEach(function (m, i) {
        var k = 40 / Math.max(m.w, m.h), w = Math.round(m.w * k), hh = Math.round(m.h * k), span = Math.max(100, W - w - 8), speed = 26 + Math.random() * 14, dur = 2 * span / speed;
        var d = document.createElement('div'); d.className = 'mon';
        d.style.width = w + 'px'; d.style.height = hh + 'px';
        d.style.setProperty('--from', span + 'px'); d.style.setProperty('--dur', dur.toFixed(1) + 's'); d.style.setProperty('--delay', (-Math.random() * dur).toFixed(1) + 's'); d.style.setProperty('--i', i + 3);
        var im = document.createElement('img'); im.src = m.u; im.alt = ''; im.style.animationDelay = (-Math.random()).toFixed(2) + 's';
        d.appendChild(im); el.appendChild(d);
      });
    });
  }
  function charName(id) { var t = S.g && S.g.text; if (!t) return 'Hero ' + id; var raw = t.raw[358 + id]; return raw ? FF4.textDecode(raw) : 'Hero ' + id; }

  /* ---------- tabs ---------- */
  var TABS = [['home', 'Home'], ['wplay', 'Play Wizard'], ['wcreate', 'Create Wizard'], ['phelp', 'Features'], ['rnd', 'Randomizer'], ['feats', 'New Features / Enhancements'], ['maps', 'Maps'], ['items', 'Weapons, items and magic'], ['heroes', 'Heroes'], ['monsters', 'Monsters'], ['text', 'Text and dialogue'], ['title', 'Start screen'], ['savetab', 'Save and share'],
    ['media', 'Media'], ['support', 'Links and support'], ['suggest', 'Suggest and Report'], ['testing', 'Testing / Debug'], ['admin', 'Admin'], ['adminov', 'Admin Overview']];
  


   
  var SIDE_PAGES = { play: ['wplay', 'phelp', 'rnd'], create: ['wcreate', 'maps', 'items', 'heroes', 'monsters', 'text', 'title'] };
  var NAV_START = ['Start', ['home', 'feats']], NAV_SAVE = ['Save and share', ['savetab']], NAV_COMMUNITY = ['Community', ['media', 'support', 'suggest']], NAV_ADMIN = ['Admin', ['admin', 'adminov', 'testing']];
  var NAV = {
    play: [NAV_START, ['Play Wizard', ['wplay']], ['Features', SIDE_PAGES.play.slice(1)], NAV_SAVE, NAV_COMMUNITY, NAV_ADMIN],
    create: [NAV_START, ['Create Wizard', ['wcreate']], ['Make your game', SIDE_PAGES.create.slice(1)], NAV_SAVE, NAV_COMMUNITY, NAV_ADMIN],
    none: [NAV_START, NAV_SAVE, NAV_COMMUNITY, NAV_ADMIN] };
  var SIDES = [['play', '▶ PLAY', 'Just play: switch features on or off'], ['create', '✎ CREATE', 'Make your own version of the game']];
  var LS_SIDE = 'ff4cc_side', OLD_TABS = { wizard: 'home', mode: 'home', go: 'savetab', pparty: 'phelp' };   /* pages of older versions */
  S.side = null; try { var sd0 = localStorage.getItem(LS_SIDE); if (sd0 === 'play' || sd0 === 'create') S.side = sd0; } catch (e) {}
  function sideSet(m) { S.side = m; try { localStorage.setItem(LS_SIDE, m); } catch (e) {} }
  /* the side's first page; with no game yet that page is the "Load your game" card, and it opens by itself once the game is loaded */
  function pickSide(m) { sideSet(m); wzLoaded(); go(SIDE_PAGES[m][0]); }
  


  var ED_TABS = { maps: 1, items: 1, heroes: 1, monsters: 1, text: 1 };
  var SVG = function (d) { return '<svg viewBox="0 0 20 20" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>'; };
  var ICON = {
    wplay: SVG('<path d="M6 3.5 16 10 6 16.5z"/>'),
    wcreate: SVG('<path d="M13.5 3.5l3 3L7 16H4v-3z"/><path d="M11.5 5.5l3 3"/>'),
    phelp: SVG('<path d="M10 2.5v3M10 14.5v3M2.5 10h3M14.5 10h3"/><path d="M10 7l1 2 2 1-2 1-1 2-1-2-2-1 2-1z"/>'),
    rnd: SVG('<rect x="3" y="3" width="14" height="14" rx="2.5"/><circle cx="7" cy="7" r="1"/><circle cx="13" cy="7" r="1"/><circle cx="10" cy="10" r="1"/><circle cx="7" cy="13" r="1"/><circle cx="13" cy="13" r="1"/>'),
    home: SVG('<path d="M3 9.5 10 3.5l7 6"/><path d="M5 8.5V16.5h10V8.5"/><path d="M8.5 16.5v-4h3v4"/>'),
    feats: SVG('<path d="M10 2.8l2.2 4.6 5 .7-3.6 3.5.9 5-4.5-2.4-4.5 2.4.9-5L2.8 8.1l5-.7z"/>'),
    maps: SVG('<path d="M2.5 5 7.5 3l5 2 5-2v12l-5 2-5-2-5 2z"/><path d="M7.5 3v12M12.5 5v12"/>'),
    items: SVG('<path d="M15.5 2.5 8 10M15.5 2.5h2v2L10 12"/><path d="M6 10.5 9.5 14M4.5 12l3.5 3.5M3 17l3-3"/>'),
    heroes: SVG('<circle cx="10" cy="6" r="3"/><path d="M4 17c.6-3.6 3-5.5 6-5.5s5.4 1.9 6 5.5"/>'),
    monsters: SVG('<path d="M4 9a6 6 0 0 1 12 0v6.5l-2-1.5-2 1.5-2-1.5-2 1.5-2-1.5-2 1.5z"/><circle cx="7.6" cy="9" r="1"/><circle cx="12.4" cy="9" r="1"/>'),
    text: SVG('<path d="M3 4.5h14v9H8l-4 3v-3H3z"/><path d="M6 8h8M6 10.5h5"/>'),
    title: SVG('<rect x="2.5" y="4" width="15" height="11" rx="1.5"/><path d="M6 8h8M7.5 11h5"/>'),
    savetab: SVG('<path d="M4 3h10l2.5 2.5V17h-13z"/><path d="M7 3v4h6V3"/><rect x="6.5" y="10.5" width="7" height="4.5"/>'),
    media: SVG('<rect x="2.5" y="4" width="15" height="12" rx="2"/><path d="M8.5 7.5v5l4-2.5z"/>'),
    support: SVG('<path d="M8.5 11.5a3 3 0 0 0 4.2 0l2.6-2.6a3 3 0 0 0-4.2-4.2l-1 1"/><path d="M11.5 8.5a3 3 0 0 0-4.2 0l-2.6 2.6a3 3 0 0 0 4.2 4.2l1-1"/>'),
    suggest: SVG('<path d="M5 17V3.5M5 4h10l-2 3.5 2 3.5H5"/>'),
    testing: SVG('<rect x="6" y="6" width="8" height="10" rx="4"/><path d="M10 6V3.5M6 10H3M17 10h-3M6 14l-2 1.5M14 14l2 1.5M7.5 4.5 6 3M12.5 4.5 14 3"/>'),
    admin: SVG('<circle cx="10" cy="10" r="2.6"/><path d="M10 2.5v2.2M10 15.3v2.2M2.5 10h2.2M15.3 10h2.2M4.7 4.7l1.6 1.6M13.7 13.7l1.6 1.6M4.7 15.3l1.6-1.6M13.7 6.3l1.6-1.6"/>'),
    adminov: SVG('<rect x="3" y="3" width="6" height="6"/><rect x="11" y="3" width="6" height="6"/><rect x="3" y="11" width="6" height="6"/><rect x="11" y="11" width="6" height="6"/>'),
    pencil: SVG('<path d="M13.5 3.5l3 3L7 16H4v-3z"/><path d="M11.5 5.5l3 3"/>'),
    rect: SVG('<rect x="3.5" y="5" width="13" height="10" rx="1"/>'),
    fill: SVG('<path d="M4 9.5 9.5 4l6 6-5.5 5.5z"/><path d="M4 9.5h11.5"/><path d="M17 13.5c0 1.4-.7 2.5-1.5 2.5S14 14.9 14 13.5c0-1 1.5-2.8 1.5-2.8s1.5 1.8 1.5 2.8z"/>'),
    pick: SVG('<path d="M12.5 3.5a2.1 2.1 0 0 1 3 3L14 8l-2-2z"/><path d="M12 6 5 13l-1 3 3-1 7-7"/>'),
    copy: SVG('<rect x="7" y="7" width="9.5" height="9.5" rx="1"/><path d="M13 7V4.5a1 1 0 0 0-1-1H4.5a1 1 0 0 0-1 1V12a1 1 0 0 0 1 1H7"/>'),
    paste: SVG('<rect x="4" y="4" width="12" height="13" rx="1"/><path d="M7.5 4V2.8h5V4"/><path d="M7 9h6M7 12h4"/>'),
    lift: SVG('<path d="M6 9V5.5a1.5 1.5 0 0 1 3 0V9M9 8.5V4a1.5 1.5 0 0 1 3 0v4.5M12 8.5V5.5a1.5 1.5 0 0 1 3 0V11c0 3.5-2.2 6-5.5 6S4 15 3.5 12.5L3 10.5a1.4 1.4 0 0 1 2.6-1L6 11"/>'),
    erase: SVG('<path d="M8 16.5h8.5"/><path d="M11.5 4 16 8.5l-7 7H6l-2.5-2.5z"/><path d="M8 7.5l4.5 4.5"/>'),
    move: SVG('<path d="M10 2.5v15M2.5 10h15"/><path d="M8 4.5 10 2.5l2 2M8 15.5l2 2 2-2M4.5 8 2.5 10l2 2M15.5 8l2 2-2 2"/>'),
    undo: SVG('<path d="M7.5 5 3.5 9l4 4"/><path d="M3.5 9H12a4.5 4.5 0 0 1 0 9h-2"/>'),
    redo: SVG('<path d="M12.5 5l4 4-4 4"/><path d="M16.5 9H8a4.5 4.5 0 0 0 0 9h2"/>')
  };
  function ico(n) { var sp = h('span', { class: 'ico' }); sp.innerHTML = ICON[n] || ''; return sp; }
  function tabLabel(t) { var x = TABS.filter(function (y) { return y[0] === t; })[0]; return x ? x[1] : t; }
  function go(t) {
    t = OLD_TABS[t] || t;
    ['play', 'create'].forEach(function (m) { if (S.side !== m && SIDE_PAGES[m].indexOf(t) >= 0) sideSet(m); });
    S.tab = t; S.navOpen = null; render();
    var v = document.querySelector('.mainpane') || $('#view'), tp = v.getBoundingClientRect().top;
    if (tp < 0) window.scrollTo(0, Math.max(0, window.scrollY + tp - 12));
  }
  function navGroups() {
    return NAV[S.side || 'none'].map(function (g) { return [g[0], g[1].filter(function (t) { return KIT.tabShown(t); })]; }).filter(function (g) { return g[1].length; });
  }
  function navBuild() {
    var tabs = $('#tabs'), gs = navGroups(), cur = gs.filter(function (g) { return g[1].indexOf(S.tab) >= 0; })[0], open = gs.filter(function (g) { return g[0] === S.navOpen; })[0] || cur || gs[0];
    $('#expBar').replaceChildren(h('div', { class: 'navexp', role: 'group', 'aria-label': 'What do you want to do?' }, SIDES.map(function (x) { var on = S.side === x[0];
      return h('button', { type: 'button', class: 'navside-btn ' + x[0] + (on ? ' on' : ''), 'aria-pressed': on ? 'true' : 'false', title: x[2], onclick: function () { pickSide(x[0]); } }, h('b', null, x[1])); })));
    var heads = h('div', { class: 'navheads' }, gs.map(function (g) {
      return h('button', { type: 'button', class: 'navhead' + (g === open ? ' open' : '') + (g === cur ? ' has' : ''), 'aria-expanded': g === open ? 'true' : 'false', onclick: function () { S.navOpen = g[0]; navBuild(); } }, g[0]); }));
    var pages = h('div', { class: 'navpages', role: 'tablist', 'aria-label': open[0] }, open[1].map(function (t) {
      return h('button', { type: 'button', class: 'tab' + (t === 'admin' || t === 'adminov' ? ' admtab' : ''), role: 'tab', 'aria-selected': S.tab === t ? 'true' : 'false', onclick: function () { go(t); } },
        ICON[t] ? ico(t) : null, h('span', { class: 'tablbl' }, tabLabel(t)));
    }));
    tabs.replaceChildren(heads, pages);
    [heads.querySelector('.open'), pages.querySelector('[aria-selected="true"]')].forEach(function (e) { if (e) e.parentNode.scrollLeft = e.offsetLeft - e.parentNode.offsetLeft - (e.parentNode.clientWidth - e.offsetWidth) / 2; });
  }
  function gameBar() { $('#romBtn').hidden = !!S.g; $('#gameMenu').hidden = !S.g; $('#playTop').hidden = !S.g; if (!S.g) $('#gameMenu').open = false; }
  /* ---------- game card and the admin's box pictures ---------- */
  function shrinkPic(file, room, done) {
    var rd = new FileReader();
    rd.onload = function () {
      var im = new Image();
      im.onload = function () {
        var cap = Math.min(45000, room), k = Math.min(1, 480 / im.height, 360 / im.width), u = null;
        for (var pass = 0; pass < 6; pass++) {
          var c = document.createElement('canvas'); c.width = Math.max(1, Math.round(im.width * k)); c.height = Math.max(1, Math.round(im.height * k));
          var g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height);
          var q = 0.85; u = c.toDataURL('image/jpeg', q);
          while (u.length > cap && q > 0.45) { q -= 0.1; u = c.toDataURL('image/jpeg', q); }
          if (u.length <= cap) break;
          k *= 0.8;
        }
        done(u && u.length <= cap ? u : null, u ? 'full' : 'bad');
      };
      im.onerror = function () { done(null, 'bad'); };
      im.src = rd.result;
    };
    rd.readAsDataURL(file);
  }
  function boxAdmin() {
    function slot(key, name) {
      var cur = KIT.cfgGet(key, null), inp = h('input', { type: 'file', accept: 'image/*', hidden: true, 'aria-label': 'Pick a picture for the ' + name.toLowerCase() });
      inp.addEventListener('change', function () {
        var f = inp.files && inp.files[0]; inp.value = ''; if (!f) return;
        var room = KIT.cfgRoom(key);
        if (room < 6000) { top('Your admin settings are full, so there is no room for this picture. Remove some Support logos first.', true); return; }
        shrinkPic(f, room, function (u, why) {
          if (!u) { top(why === 'full' ? 'That picture would not shrink small enough to fit with your other admin settings. Try a simpler photo.' : 'That file didn’t open as a picture. Try a JPG or PNG.', true); return; }
          KIT.cfgSet(key, u); render(); top(name + ' picture saved. It shows on the game card now.');
        });
      });
      return h('div', { class: 'boxslot' }, h('b', null, name), cur ? h('img', { src: cur, alt: name }) : h('span', { class: 'boxnone big', text: 'No picture yet' }),
        h('div', { class: 'bar' }, h('button', { type: 'button', class: 'small', onclick: function () { inp.click(); } }, cur ? 'Change' : 'Upload'),
          cur ? h('button', { type: 'button', class: 'ghost small danger', onclick: function () { KIT.cfgSet(key, undefined); render(); top(name + ' picture removed.'); } }, 'Remove') : null), inp);
    }
    return h('section', { class: 'card' }, h('h3', null, 'Game card picture'), h('p', { class: 'note', text: 'The cover photo for the game card on Home. It shows on the card and opens big when someone clicks it. Use your own photo.' }), h('div', { class: 'boxslots' }, slot('boxFront', 'Front cover')));
  }
  function adminPlus() { var v = KIT.adminView(), first = v && v.querySelector('section.card'); if (first) first.after(boxAdmin()); else if (v) v.appendChild(boxAdmin()); return v; }
  function boxBig(src) {
    var box = h('div', { class: 'fvov', role: 'dialog', 'aria-label': GAMEN + ' cover', onclick: function (e) { if (e.target === box) box.remove(); } },
      h('div', { class: 'fvbox boxbig' }, h('div', { class: 'bar' }, h('b', null, GAMEN), h('span', { class: 'grow' }), h('button', { class: 'ghost small', onclick: function () { box.remove(); } }, 'Close')),
        h('img', { src: src, alt: GAMEN + ' cover, front', style: 'width:100%;max-width:420px;height:auto;border-radius:6px;display:block;margin:8px auto 0' }),
        h('p', { class: 'note' }, 'The game and its art belong to their owners. Shown here just for fun; I’m not connected to the people who made it.')));
    document.addEventListener('keydown', function esc(e) { if (e.key === 'Escape') { box.remove(); document.removeEventListener('keydown', esc); } });
    document.body.appendChild(box);
  }
  

  var WZ = { play: [['load', 'Load your game'], ['fpre', 'Presets'], ['fhelp', 'Helpers and items'], ['fparty', 'Your party'], ['rnd', 'Randomizer'], ['savetab', 'Save and play']],
    create: [['load', 'Load your game'], ['maps', 'Maps'], ['items', 'Weapons, items and magic'], ['heroes', 'Heroes'], ['monsters', 'Monsters'], ['text', 'Text and dialogue'], ['title', 'Start screen'], ['savetab', 'Save and play']] };
  var WZ_NAME = { play: 'Play Wizard', create: 'Create Wizard' }, WZ_LS = 'ff4cc_wizard_v2', WZ_OLD = 'ff4cc_wizard_v1';
  var WZ_ABOUT = { play: 'Play the game your way: load it, switch on the features you like one step at a time, then save it and play. Every step is optional.',
    create: 'Make your own version, one editor per step: maps, gear and magic, heroes, monsters, words and the start screen. Skip any step you don’t need.' };
  function wzSteps(sd) { return WZ[sd].filter(function (x) { return x[0] === 'load' || KIT.tabShown(/^f(pre|help|party)$/.test(x[0]) ? 'phelp' : x[0]); }); }
  function wzAt(sd) {
    if (!S.wz) { S.wz = { play: 0, create: 0 }; try { var o = JSON.parse(localStorage.getItem(WZ_LS) || 'null'), o1 = o ? null : JSON.parse(localStorage.getItem(WZ_OLD) || 'null'); if (o1) o = { play: [0, 2, 3, 5][+o1.play || 0], create: o1.create };   /* v0.14.0 had 4 Play steps */
      if (o) { S.wz.play = +o.play || 0; S.wz.create = +o.create || 0; } } catch (e) {} }
    return Math.max(0, Math.min(wzSteps(sd).length - 1, S.wz[sd] || 0));
  }
  function wzSet(sd, i) { wzAt(sd); S.wz[sd] = i; try { localStorage.setItem(WZ_LS, JSON.stringify(S.wz)); } catch (e) {} render();
    var v = $('#view'), tp = v ? v.getBoundingClientRect().top : 0; if (tp < 0) window.scrollTo(0, Math.max(0, window.scrollY + tp - 12)); }
  /* the page itself is in the step (skill: "embed the real tab views"), so nobody has to leave the wizard and come back */
  function wzStepView(sd, id) {
    if (id === 'load') return S.g ? h('section', { class: 'card' }, h('h3', null, 'Your game is loaded'), h('p', { class: 'note', text: 'Press Next to go on.' })) : emptyView();
    if (id === 'savetab') return saveView();
    if (!S.g) return emptyView();
    if (id === 'fpre') { warmUp(); return pvView(); }
    if (id === 'rnd') { warmUp(); return rzView(false, true); }
    if (id === 'fhelp' || id === 'fparty') { warmUp(); return h('div', { class: 'stack' }, featGroup(id)); }
    return viewFor(id);
  }
  function wzSide() { return S.tab === 'wplay' ? 'play' : S.tab === 'wcreate' ? 'create' : null; }
  function wzNow() { var sd = wzSide(); return sd ? wzSteps(sd)[wzAt(sd)][0] : S.tab; }   /* the page on screen, also when it sits in a wizard step */
  function wzLoaded() { ['play', 'create'].forEach(function (sd) { if (S.g && wzAt(sd) === 0) S.wz[sd] = 1; }); }   /* the game is loaded, so that step is done */
  function wizardView(sd) {
    var steps = wzSteps(sd), i = wzAt(sd), cur = steps[i], last = i === steps.length - 1;
    var head = h('section', { class: 'card wzhead' }, h('h2', null, WZ_NAME[sd]), h('p', { class: 'note', text: WZ_ABOUT[sd] }),
      h('ol', { class: 'wzrail', 'aria-label': WZ_NAME[sd] + ' steps' }, steps.map(function (x, k) {
        return h('li', null, h('button', { type: 'button', class: 'wzchip' + (k === i ? ' on' : k < i ? ' done' : ''), 'aria-current': k === i ? 'step' : null, onclick: function () { wzSet(sd, k); } }, h('i', null, String(k + 1)), x[1])); })),
      h('p', { class: 'note' }, h('b', null, 'Step ' + (i + 1) + ' of ' + steps.length + ': ' + cur[1])));
    var bar = h('div', { class: 'wzbar' },
      h('button', { type: 'button', class: 'ghost', disabled: i === 0 ? true : null, onclick: function () { wzSet(sd, i - 1); } }, '← Back'), h('span', { class: 'sp' }),
      last ? null : h('button', { type: 'button', class: 'wiznext', onclick: function () { wzSet(sd, i + 1); } }, 'Next: ' + steps[i + 1][1] + ' →'));
    return h('div', { class: 'stack' }, head, wzStepView(sd, cur[0]), bar);
  }
  (function () { var st = document.createElement('style'); st.id = 'wz-css'; st.textContent =
    '.wzhead{display:flex;flex-direction:column;gap:10px}.wzhead h2{margin:0}.wzhead .note{margin:0}' +
    '.wzrail{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:6px;margin:0;padding:0;list-style:none}' +
    '.wzchip{display:flex;align-items:center;gap:8px;width:100%;min-height:40px;padding:6px 10px;border:1px solid var(--line);border-radius:8px;background:var(--panel);color:var(--ink);font-weight:600;font-size:14px;text-align:left;cursor:pointer}' +
    '.wzchip i{font-style:normal;display:inline-grid;place-items:center;flex:none;width:24px;height:24px;border-radius:50%;border:1px solid var(--line);font-size:12px}' +
    '.wzchip.done i{background:var(--panel-2)}.wzchip.on{background:var(--ink);color:var(--bg);border-color:var(--ink);box-shadow:0 0 0 2px var(--accent)}.wzchip.on i{border-color:var(--bg)}' +
    '.wzbar{display:flex;flex-wrap:wrap;align-items:center;gap:10px;justify-content:space-between;padding:14px 0 4px;border-top:1px solid var(--line)}.wzbar .sp{flex:1}' +
    '@media(max-width:600px){.wzrail{grid-template-columns:repeat(2,minmax(0,1fr))}.wzbar button{flex:1 1 140px}}';
    document.head.appendChild(st); })();
  function viewFor(t) {
    if (t === 'home') return homePage(); if (t === 'feats') return featsView();
    if (t === 'wplay') return wizardView('play'); if (t === 'wcreate') return wizardView('create');
    if (t === 'phelp') return S.g ? playFeats() : emptyView(); if (t === 'rnd') return S.g ? rndView() : emptyView();
    if (t === 'maps') return S.g ? mapsView() : emptyView(); if (t === 'text') return S.g ? textView() : emptyView(); if (t === 'title') return S.g ? titleView() : emptyView(); if (t === 'items') return S.g ? itemsView() : emptyView(); if (t === 'heroes') return S.g ? heroesView() : emptyView(); if (t === 'monsters') return S.g ? monstersView() : emptyView(); if (t === 'savetab') return saveView();
    if (t === 'media') return KIT.mediaView(); if (t === 'support') return KIT.supportView({ links: true }); if (t === 'suggest') return KIT.suggestView();
    if (t === 'testing') return testingView(); if (t === 'admin') return adminPlus(); if (t === 'adminov') return adminOverview();
    return homePage();
  }
  function render() {
    if (render.busy) { render.again = true; return; }
    render.busy = true;
    try { renderNow(); } finally { render.busy = false; }
    if (render.again) { render.again = false; setTimeout(render, 0); }
  }
  


  function logoTrim(im) {
    var W = im.naturalWidth || im.width, H = im.naturalHeight || im.height, all = { x: 0, y: 0, w: W, h: H };
    try {
      var c = document.createElement('canvas'); c.width = W; c.height = H; var g = c.getContext('2d'); g.drawImage(im, 0, 0);
      var d = g.getImageData(0, 0, W, H).data, x0 = W, y0 = H, x1 = -1, y1 = -1;
      for (var y = 0; y < H; y++) for (var x = 0; x < W; x++) if (d[(y * W + x) * 4 + 3] > 12) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
      if (x1 < 0) return all;
      x0 = Math.max(0, x0 - 2); y0 = Math.max(0, y0 - 2); x1 = Math.min(W - 1, x1 + 2); y1 = Math.min(H - 1, y1 + 2);
      return { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
    } catch (e) { return all; }
  }
  function logoFrom(file, done) {
    var rd = new FileReader();
    rd.onload = function () {
      var im = new Image();
      im.onload = function () { var b = logoTrim(im), k = Math.min(650 / b.w, 120 / b.h, 1), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(b.w * k)); c.height = Math.max(1, Math.round(b.h * k)); c.getContext('2d').drawImage(im, b.x, b.y, b.w, b.h, 0, 0, c.width, c.height); done(c.toDataURL('image/png'), c.width, c.height); };
      im.onerror = function () { top('That file is not a picture.', true); };
      im.src = rd.result;
    };
    rd.readAsDataURL(file);
  }
  var logoCut = {}, logoKey = null;
  function logoShow(img, src) {
    if (logoCut[src]) { img.src = logoCut[src]; return; }
    var im = new Image();
    im.onload = function () { var b = logoTrim(im), u = src; if (b.w < im.naturalWidth || b.h < im.naturalHeight) { var c = document.createElement('canvas'); c.width = b.w; c.height = b.h; c.getContext('2d').drawImage(im, b.x, b.y, b.w, b.h, 0, 0, b.w, b.h); u = c.toDataURL('image/png'); } logoCut[src] = u; img.src = u; };
    im.onerror = function () { img.src = src; };
    im.src = src;
  }
  function logoUi() {
    var box = $('#logoBox'); if (!box || !KIT) return;
    var src = KIT.cfgGet('logo', ''), adm = !!(KIT.editing && KIT.editing()), key = (src ? src.length + ':' + src.slice(-40) : '') + '|' + adm;
    document.body.classList.toggle('haslogo', !!src);
    box.hidden = !src && !adm;
    if (key === logoKey) return; logoKey = key;
    box.textContent = '';
    if (src) { var limg = h('img', { alt: 'FF4 Complete Collection Creator' }); logoShow(limg, src); box.appendChild(limg); }
    if (!adm) return;
    var fi = h('input', { type: 'file', accept: 'image/*', hidden: true });
    fi.addEventListener('change', function () { var x = fi.files[0]; if (!x) return; logoFrom(x, function (u, w, hh) { KIT.cfgSet('logo', u); KIT.cfgSet('logoT', Date.now()); logoKey = null; render(); top('Title picture saved (' + w + ' × ' + hh + '). It goes into the public version.'); }); });
    var pick = h('button', { type: 'button', class: 'small', onclick: function () { fi.click(); } }, src ? 'Change title picture' : 'Add title picture');
    if (!src) box.appendChild(h('div', { class: 'logoempty' }, h('b', null, 'Admin: title picture'), h('span', { text: 'Add a picture to show here instead of the tool name. Up to 650 × 120; bigger pictures are shrunk to fit. Only you see this box.' }), h('div', { class: 'logoadm' }, pick)));
    else box.appendChild(h('div', { class: 'logoadm' }, pick, h('button', { type: 'button', class: 'ghost small danger', onclick: function () { KIT.cfgSet('logo', undefined); KIT.cfgSet('logoT', Date.now()); logoKey = null; render(); top('Title picture removed.'); } }, 'Remove'), h('span', { class: 'note', text: 'Admin only' })));
    box.appendChild(fi);
  }
  function renderNow() {
    logoUi();
    if (!KIT.tabShown(S.tab)) S.tab = 'home';
    var pg = wzNow(), key = S.tab + '/' + pg; document.body.dataset.sec = pg; document.body.classList.toggle('ed', !!ED_TABS[pg]);
    navBuild(); gameBar();
    var v = $('#view'), same = render.tab === key, y = window.scrollY;
    var keep = {}; if (same) v.querySelectorAll('[data-keep]').forEach(function (e) { keep[e.getAttribute('data-keep')] = e; });
    var nv = viewFor(S.tab);
    if (S.tab === 'home') { var hs = [KIT.homeSide && KIT.homeSide(), KIT.faqView && KIT.faqView()].filter(Boolean); if (hs.length) nv.appendChild(h('div', { class: 'navside' + (hs.length > 1 ? ' two' : '') }, hs.map(function (x) { return h('div', { class: 'tabside' }, x); }))); }
    if (same) nv.querySelectorAll('[data-keep]').forEach(function (e) { var o = keep[e.getAttribute('data-keep')]; if (o && o.tagName === e.tagName) e.replaceWith(o); });
    v.replaceChildren(nv); render.tab = key;
    if (same) window.scrollTo(0, y);
    refreshBar();
  }
  function refreshBar() { var fn = $('#fileName'); if (fn && S.st && document.activeElement !== fn) fn.value = S.st.fname || ''; var c = $('#chgCount'); if (c) c.textContent = changeCount() ? changeCount() + ' changes' : 'No changes yet'; }

  /* ---------- the PLAY side's features ---------- */
  function onOff(on, word) { return h('span', { class: 'onoff' + (on ? ' on' : ''), text: word || (on ? 'ON' : 'OFF') }); }
   
  function swOnOff(on, set, label) {
    var c = h('input', { type: 'checkbox', role: 'switch', 'aria-label': label || null }); c.checked = !!on;
    var word = h('b', { class: 'swword', text: on ? 'ON' : 'OFF' }), lab = h('label', { class: 'onsw' + (on ? ' on' : '') }, c, h('span', { class: 'swknob', 'aria-hidden': 'true' }), word);
    c.addEventListener('change', function () { lab.classList.toggle('on', c.checked); word.textContent = c.checked ? 'ON' : 'OFF'; set(c.checked); });
    return lab;
  }
  /* one switch as a card that says ON or OFF. o = { on, title, note, set, pic, child, warn } */
  function optCard(o) {
    return h('section', { class: 'card optcard' + (o.on ? ' on' : '') + (o.child ? ' child' : ''), 'data-opt': o.id }, h('div', { class: 'opthead' }, h('div', { class: 'optl' }, o.pic || null, h('b', null, o.title)), swOnOff(o.on, o.set, o.title)),
      o.warn ? h('p', { class: 'note bad', text: o.warn }) : null, h('p', { class: 'note', text: o.note }));
  }
  function healCard() {
    return optCard({ id: 'ff2heal', on: optOn('ff2heal'), title: 'Final Fantasy 2 US Recover Items', set: function (v) { setOpt('ff2heal', v); },
      note: 'Like the 1991 Super Nintendo release (Final Fantasy II in the US): one item called Heal, 100 gil, cures every status ailment except KO. It takes the place of Eye Drops, Antidote, Echo Herbs, Gold Needle, Maiden’s Kiss, Mallet, Diet Ration and Cross in every shop and treasure chest. Any of those you still get another way (a monster drop) turns into Heal too. Remedy and Phoenix Down stay as they are.' });
  }
  /* Golbez and the level 1 start live in the room that "Final Fantasy IV only" frees, so they show once it is on. One that was already
     on stays in sight when it is switched off, with the reason the game can't be saved. */
  function partyCards() {
    var hs = heroSt(), only = optOn('ff4only'), need = only ? null : 'Needs “Final Fantasy IV only”. Switch that on, or switch this off, before you save.';
    function put(k, v) { if (v) hs[k] = true; else delete hs[k]; if (k === 'golbez' && !v) delete hs.golbezJoin; save(); render(); }
    return [optCard({ id: 'ff4only', on: only, title: 'Final Fantasy IV only', set: function (v) { setOpt('ff4only', v); },
        note: 'Interlude and The After Years are taken off the start menu; Final Fantasy IV, Gallery Mode, BGM change and Data Install stay. That frees room for more: new gear, chests, doors and rooms, and ' + (only ? 'the two hero changes below.' : 'two hero changes that show up here once this is on (everyone starts at level 1, and Golbez as a hero).') }),
      only || hs.lv1 ? optCard({ id: 'lv1', child: true, on: !!hs.lv1, title: 'Everyone starts at level 1', warn: hs.lv1 ? need : null, set: function (v) { put('lv1', v); },
        note: 'Every hero who normally joins at a higher level (Cecil, Kain, Rosa, Cid, Tellah, Edward, Yang, Palom, Porom, Edge and FuSoYa) joins at level 1 with 0 EXP instead, and gets new level-up rows from level 1 up to their old level. A hero who reaches the old level has about the HP, MP and stats they used to join with, and from there on they grow exactly as before. They keep their starting gear and spells. The low levels follow Rydia’s own level 1 growth, scaled to each hero. You can still change any number on the Heroes page, under Starting stats and Level-up growth.' }) : null,
      only || hs.golbez ? optCard({ id: 'golbez', child: true, on: !!hs.golbez, pic: heroFace(14), title: 'Golbez can be played', warn: hs.golbez ? need : null, set: function (v) { put('golbez', v); },
        note: 'This only gets Golbez ready as a hero. He does not join by himself: bring him in where your story wants him, in Maps with Event, “A hero joins your party”, and pick Golbez, or switch on the card that shows below. Golbez starts at level 1 with Paladin Cecil’s level 1 numbers and Dark Knight Cecil’s gear. In battle he gets Attack, Black Magic (he starts with Fire and learns Palom’s spells) and Items, and he levels up with his own table: Paladin Cecil’s growth, except that where Cecil gains only Intellect he gains Spirit, and the other way round. You can change all of it on the Heroes page.' }) : null,
      hs.golbez ? optCard({ id: 'golbezJoin', child: true, on: !!hs.golbezJoin, title: 'Golbez joins by himself', set: function (v) { put('golbezJoin', v); }, note: 'Also have him join by himself right after the opening Red Wings scene.' }) : null];
  }
  function warmUp() { if (!S.g) return; ivLoad(); worldReady(); }   /* the tables a save needs, read before anyone presses Save */
  function playFeats() {   /* every PLAY switch on one page, in groups */
    warmUp();
    return h('div', { class: 'stack' }, h('section', { class: 'card steplead' }, h('h2', null, 'Features'),
        h('p', { class: 'note', text: 'Switch on what you want, then press Play it now at the top. Every game you save here also gets the smaller clay pots.' })),
      pvView(), featGroup('fhelp'), featGroup('fparty'));
  }
  function featGroup(id) {   /* one group of switches: a part of the Features page, and one step of the Play Wizard */
    function head(name, text) { return h('div', { class: 'featgroup' }, h('h3', null, name), h('p', { class: 'note', text: text })); }
    return id === 'fhelp' ? [head('Helpers and items', 'Make the game easier to get around in.'), glowCard(), healCard()] :
      [head('Your party', 'Start everyone from the bottom, or bring Golbez along.')].concat(partyCards());
  }
  


  var PV_LS = 'kit_custom_ff4cc', PV_MAX = 6, pvPopEl = null;
  /* the switches a preset sets: { id, name, info, get, set, show } */
  function pvRows() {
    var o = function (k) { return function () { return optOn(k); }; }, so = function (k) { return function (v) { S.st.opts = S.st.opts || {}; if (v) S.st.opts[k] = true; else delete S.st.opts[k]; }; };
    var hg = function (k) { return function () { return !!heroSt()[k]; }; }, hset = function (k) { return function (v) { var hs = heroSt(); if (v) hs[k] = true; else delete hs[k]; if (k === 'golbez' && !v) delete hs.golbezJoin; }; }, only = function (k) { return function () { return optOn('ff4only') || !!heroSt()[k]; }; };
    return [
      { id: 'glow', name: 'Faint glow on hidden items', info: 'A soft light on every square that hides an item, so you can spot them if you look closely. Pick how bright on the Features page.', get: function () { return !!glowLevel(); }, set: function (v) { S.st.opts = S.st.opts || {}; if (v) S.st.opts.glow = glowLevel() || S.glowLast || 1; else { S.glowLast = glowLevel() || 1; delete S.st.opts.glow; } } },
      { id: 'ff2heal', name: 'Final Fantasy 2 US Recover Items', info: 'One item called Heal (100 gil) cures every status ailment except KO, like the 1991 Super Nintendo game. It takes the place of all the single cures.', get: o('ff2heal'), set: so('ff2heal') },
      { id: 'ff4only', name: 'Final Fantasy IV only', info: 'Interlude and The After Years are taken off the start menu. That frees the room the level 1 start and Golbez need.', get: o('ff4only'), set: so('ff4only') },
      { id: 'lv1', name: 'Everyone starts at level 1', info: 'Every hero joins at level 1 with 0 EXP and grows from there.', get: hg('lv1'), set: hset('lv1'), show: only('lv1') },
      { id: 'golbez', name: 'Golbez can be played', info: 'Gets Golbez ready as a level 1 hero with Black Magic. One of your own events can bring him in.', get: hg('golbez'), set: hset('golbez'), show: only('golbez') },
      { id: 'golbezJoin', name: 'Golbez joins by himself', info: 'Golbez joins right after the opening Red Wings scene.', get: hg('golbezJoin'), set: hset('golbezJoin'), show: function () { return !!heroSt().golbez; } }];
  }
  /* your own work that sits in the room "Final Fantasy IV only" frees: a preset then leaves that switch alone */
  function pvNeedsRoom() { return Object.keys(S.st.make || {}).some(function (k) { return FF4ITEMS.isExtra(+k); }) || newRooms().length > 0 || ['newchest', 'newdoor'].some(function (k) { return Object.keys(S.st[k] || {}).some(function (m) { return (S.st[k][m] || []).length; }); }); }
  function pvSuggested() {
    function want(L) { return function (r) { var on = L.indexOf(r.id) >= 0; return r.id === 'ff4only' && !on && pvNeedsRoom() ? null : on; }; }
    return pvOverride([
      { id: '1', name: 'Original', about: 'The game as it was', want: want([]) },
      { id: '2', name: 'Quality of Life', about: 'Small comforts', want: want(['glow', 'ff2heal']) },
      { id: 'lv1', name: 'Level 1 Start', about: 'Everyone from the bottom', want: want(['ff4only', 'lv1']) },
      { id: 'golbez', name: 'Golbez Joins', about: 'The villain on your side', want: want(['ff4only', 'golbez', 'golbezJoin']) },
      { id: '3', name: 'Everything', about: 'Every switch on', want: want(['glow', 'ff2heal', 'ff4only', 'lv1', 'golbez', 'golbezJoin']) }]);
  }
  /* the admin's own defaults and words for a suggested preset (cfg.x.pvDefaults[id] = { on: [ids], name, about }) */
  function pvOverride(list) {
    var O = KIT.cfgGet('pvDefaults', {}) || {};
    list.forEach(function (p) { var o = O[p.id]; if (!o) return; if (o.name) p.name = o.name; if (o.about) p.about = o.about; if (!o.on) return;
      p.own = true; p.want = function (r) { var on = o.on.indexOf(r.id) >= 0; return r.id === 'ff4only' && !on && pvNeedsRoom() ? null : on; }; });
    return list;
  }
  function pvAdminBar(p) {
    if (!(KIT.editing && KIT.editing()) || !p || p.st) return null;
    function store(fn) { var O = JSON.parse(JSON.stringify(KIT.cfgGet('pvDefaults', {}) || {})); fn(O); KIT.cfgSet('pvDefaults', O); render(); }
    var nm = h('input', { type: 'text', maxlength: 24, 'aria-label': 'Preset name' }), ab = h('input', { type: 'text', maxlength: 32, 'aria-label': 'Short words on the card' }); nm.value = p.name; ab.value = p.about || '';
    return h('div', { class: 'pvadmin', 'data-kit-ui': '' }, h('b', null, 'Admin: “' + p.name + '” defaults'), h('span', { class: 'note', text: p.own ? 'Using your own defaults.' : 'Using the built-in defaults.' }),
      h('button', { type: 'button', class: 'small', disabled: p.on ? true : null, onclick: function () { var on = pvRows().filter(function (r) { return r.get(); }).map(function (r) { return r.id; });
        store(function (O) { O[p.id] = Object.assign({}, O[p.id], { on: on }); }); top('“' + p.name + '” now turns on the boxes ticked here, for everyone.'); } }, p.on ? 'These are its defaults' : 'Make the boxes ticked here its defaults'),
      p.own ? h('button', { type: 'button', class: 'ghost small', onclick: function () { store(function (O) { delete (O[p.id] || {}).on; }); top('“' + p.name + '” is back to its built-in defaults.'); } }, 'Back to built-in defaults') : null,
      h('div', { class: 'pvsave' }, nm, ab, h('button', { type: 'button', class: 'small', onclick: function () { var n = nm.value.trim(); if (!n) { top('Give the preset a name first.', true); return; }
        store(function (O) { O[p.id] = Object.assign({}, O[p.id], { name: n, about: ab.value.trim() }); }); top('The preset is now called “' + n + '” for everyone.'); } }, 'Rename')));
  }
  function pvCustom() { try { var a = JSON.parse(localStorage.getItem(PV_LS) || 'null'); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
  function pvStoreCustom(W) { try { localStorage.setItem(PV_LS, JSON.stringify(W)); return true; } catch (e) { return false; } }
  function pvMine() {
    var out = [];
    pvCustom().forEach(function (c, i) { try { var cs = JSON.parse(c.json), z = cs.rz && cs.rz.on ? ' · Randomizer ' + rzLvlName(cs.rz.lvl) + ', seed ' + (cs.rz.seed || '?') : ''; out.push({ id: 'c:' + c.name, name: c.name, about: 'Saved ' + (c.t ? new Date(c.t).toLocaleDateString() : 'by you') + z, st: cs, mine: i }); } catch (e) {} });
    return out;
  }
  /* the settings with bookkeeping and empty lists taken out, in a fixed order */
  function pvNorm(st) {
    var c = JSON.parse(JSON.stringify(st)); delete c.pvBase; delete c.rz; delete c.fname;
    return (function enc(v) { if (v === null || typeof v !== 'object') return v === false ? '' : JSON.stringify(v); if (Array.isArray(v)) return '[' + v.map(function (x) { return enc(x) || '0'; }).join(',') + ']';
      var s = Object.keys(v).sort().map(function (k) { var e = enc(v[k]); return e === '' || e === '[]' ? '' : JSON.stringify(k) + ':' + e; }).filter(Boolean).join(','); return s ? '{' + s + '}' : ''; })(c);
  }
  function pvMatch(p) {
    if (p.st) return pvNorm(p.st) === pvNorm(S.st);
    return pvRows().every(function (r) { var w = p.want(r); return w === null || r.get() === w; });
  }
  function pvApply(p) {
    if (p.on) return;
    if (p.st) { var keepRz = S.st.rz, fn = S.st.fname; S.st = mergeState(JSON.parse(JSON.stringify(p.st))); if (!p.st.rz) { if (keepRz) S.st.rz = keepRz; else delete S.st.rz; } S.st.fname = p.st.fname || fn; try { tidyCuts(); } catch (e) {} }   /* a saved game brings its randomizer back too */
    else pvRows().forEach(function (r) { var w = p.want(r); if (w !== null && r.get() !== w) r.set(w); });
    S.st.pvBase = p.id; save(); render();
    top('“' + p.name + '” is on. The list ' + (innerWidth <= 760 ? 'below' : 'on the right') + ' shows what you get. Undo takes it back.');
  }
  function pvInfo(name, text) { return h('button', { type: 'button', class: 'pvi', 'aria-label': 'What “' + name + '” does', 'aria-expanded': 'false', onclick: function (e) { e.stopPropagation(); pvPop(e.currentTarget, name, text); } }, 'i'); }
  function pvClose() { if (pvPopEl) { if (pvPopEl._btn) pvPopEl._btn.setAttribute('aria-expanded', 'false'); pvPopEl.remove(); pvPopEl = null; } }
  function pvPop(btn, name, text) {
    var same = pvPopEl && pvPopEl._btn === btn; pvClose(); if (same) return;
    var r = btn.getBoundingClientRect();
    pvPopEl = h('div', { class: 'pvpop', role: 'dialog', 'aria-label': name }, h('b', null, name), h('p', { text: String(text || '') }));
    pvPopEl._btn = btn; btn.setAttribute('aria-expanded', 'true'); document.body.appendChild(pvPopEl);
    var w = pvPopEl.offsetWidth, ht = pvPopEl.offsetHeight, y = r.bottom + 6; if (y + ht > innerHeight - 8) y = Math.max(8, r.top - ht - 6);
    pvPopEl.style.top = y + 'px'; pvPopEl.style.left = Math.max(8, Math.min(innerWidth - w - 8, r.left - 12)) + 'px';
  }
  document.addEventListener('click', function (e) { if (pvPopEl && !pvPopEl.contains(e.target)) pvClose(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') pvClose(); });
  window.addEventListener('scroll', pvClose, true);
  /* only one card is ever Selected: the preset this game started from when it still matches, else your own, else the first suggested one */
  function pvState() {
    var sug = pvSuggested(), mine = pvMine(), all = sug.concat(mine), hits = mine.concat(sug).filter(pvMatch), cur = hits.filter(function (p) { return p.id === S.st.pvBase; })[0] || hits[0] || null;
    all.forEach(function (p) { p.on = p === cur; });
    if (!cur) { cur = all.filter(function (p) { return p.id === S.st.pvBase; })[0] || null; if (cur) cur.upd = true; }
    return { sug: sug, mine: mine, cur: cur };
  }
  function pvSaveAs(n) {
    n = String(n || '').trim(); if (!n) { top('Give your preset a name first.', true); return; }
    var C = pvCustom(), at = C.map(function (x) { return x.name; }).indexOf(n); if (at < 0 && C.length >= PV_MAX) { top('You can keep ' + PV_MAX + ' presets. Delete one to make room.', true); return; }
    var was = S.st.pvBase; S.st.pvBase = 'c:' + n;
    var e = { name: n, json: JSON.stringify(S.st), t: new Date().toISOString() }; if (at >= 0) C[at] = e; else C.push(e);
    if (!pvStoreCustom(C)) { if (was) S.st.pvBase = was; else delete S.st.pvBase; top('This browser has no room to keep that preset. Use Export settings on Save and share to keep it as a file.', true); return; }
    save(); render(); top((at >= 0 ? 'Updated your “' : 'Saved your settings as “') + n + '”. It’s under Your presets' + (S.st.rz && S.st.rz.on ? ', with its randomizer (seed ' + S.st.rz.seed + ').' : '.'));
  }
  function pvRename(p, n) {
    n = String(n || '').trim(); if (!n) { top('Give your preset a name first.', true); return; } if (n === p.name) return;
    if (pvMine().some(function (q) { return q.name === n; })) { top('You already have a preset called “' + n + '”.', true); return; }
    pvStoreCustom(pvCustom().map(function (c) { if (c.name === p.name) c.name = n; return c; })); if (S.st.pvBase === p.id) { S.st.pvBase = 'c:' + n; save(); }
    render(); top('Renamed “' + p.name + '” to “' + n + '”.');
  }
  function freeName(base, names) { var n = base, i = 2; while (names.indexOf(n) >= 0) n = base + ' ' + i++; return n; }
  function nameBox(value, label, btn, ghost, run) {
    var nm = h('input', { type: 'text', maxlength: 40, 'aria-label': label }); nm.value = value; nm.addEventListener('keydown', function (e) { if (e.key === 'Enter') run(nm.value); });
    return h('div', { class: 'pvsave' }, nm, h('button', { type: 'button', class: 'small' + (ghost ? ' ghost' : ''), onclick: function () { run(nm.value); } }, btn));
  }
  function pvSaveBox(cur, label) { return nameBox(cur && cur.mine !== undefined ? cur.name : freeName('My Game Preset', pvCustom().map(function (c) { return c.name; })), 'Name for your own preset', label || 'Save mine', false, pvSaveAs); }
  /* delete asks with a second press (the page can't show a question box) */
  function delBtn(p, key, run) {
    var asking = S[key] && S[key].id === p.id && Date.now() - S[key].t < 5000;
    return h('button', { type: 'button', class: 'ghost small danger', onclick: function () { if (asking) { S[key] = null; run(); return; } var id = p.id; S[key] = { id: id, t: Date.now() }; render(); setTimeout(function () { if (S[key] && S[key].id === id) { S[key] = null; render(); } }, 5000); } }, asking ? 'Click again to delete “' + p.name + '”' : 'Delete this preset');
  }
  /* a live switch in the list on the right */
  function pvBox(name, on, dis, set, info, extra) {
    var c = h('input', { type: 'checkbox', 'aria-label': name }); c.checked = !!on; if (dis) c.disabled = true; c.addEventListener('change', function () { set(c.checked); });
    return h('li', { class: on ? 'on' : null }, h('label', { class: 'pvck', title: dis || null }, c, h('span', { text: name })), extra || null, pvInfo(name, info));
  }
  function pvCard(p, sel, run) {
    return h('button', { type: 'button', class: 'preset pvcard' + (sel ? ' on' : '') + (p.upd ? ' upd' : ''), 'aria-current': sel || p.upd ? 'true' : null, title: p.upd ? 'Click to put “' + p.name + '” back the way it comes' : null, onclick: function () { run(p); } },
      h('span', { class: 'presethead' }, h('b', null, p.name), p.upd ? h('span', { class: 'pvupd', text: '(Updated)' }) : null, sel ? h('span', { class: 'chip ok', text: 'Selected' }) : null), h('span', { class: 'pvabout', text: p.about }));
  }
  function pvView() {
    var P = pvState(), cur = P.cur, rows = pvRows().filter(function (r) { return !r.show || r.show(); }), nOn = rows.filter(function (r) { return r.get(); }).length, more = editItems();
    var left = h('div', { class: 'pvleft' }, h('span', { class: 'kitlab', text: 'Suggested' }), h('div', { class: 'pvcards' }, P.sug.map(function (p) { return pvCard(p, p.on, pvApply); })),
      P.mine.length ? [h('span', { class: 'kitlab', text: 'Your presets' }), h('div', { class: 'pvcards' }, P.mine.map(function (p) { return pvCard(p, p.on, pvApply); }))] : null, pvSaveBox(cur));
    var right = h('div', { class: 'pvright' },
      h('div', { class: 'pvhead' }, h('h4', { class: 'homeh' }, cur ? cur.name + (cur.upd ? ' (Updated)' : '') : 'Your own mix'), h('span', { class: 'chip ' + (!cur ? 'mute' : cur.upd ? 'warn' : 'ok'), text: !cur ? 'Custom mix' : cur.upd ? 'Updated' : 'Selected' })),
      h('p', { class: 'pvlead' }, h('b', null, 'Everything in the original game you know and love'), nOn ? ', plus:' : '. Tick anything below to add it.'),
      h('ul', { class: 'pvlist pvlive' }, rows.map(function (r) { return pvBox(r.name, r.get(), null, function (v) { r.set(v); save(); render(); }, r.info); })), pvAdminBar(cur),
      more.length ? [h('p', { class: 'pvlead pvadd' }, h('b', null, 'Additional updates:')), h('ul', { class: 'pvlist' }, more.map(function (c) { return h('li', null, h('span', { text: c[0] }), pvInfo(c[0], c[1])); }))] : null,
      h('div', { class: 'pvfoot' }, h('span', { class: 'kitlab', text: cur && cur.upd ? 'Keep these changes?' : 'Save these settings as your own preset:' }), pvSaveBox(cur, cur && cur.upd && cur.mine !== undefined ? 'Save changes' : 'Save mine'),
        cur && cur.upd ? h('button', { type: 'button', class: 'ghost small', onclick: function () { cur.upd = false; pvApply(cur); } }, 'Back to “' + cur.name + '”') : null,
        cur && cur.mine !== undefined ? [h('span', { class: 'kitlab', text: 'Rename this preset:' }), nameBox(cur.name, 'New name for “' + cur.name + '”', 'Rename', true, function (n) { pvRename(cur, n); }),
          delBtn(cur, 'pvDelAsk', function () { pvStoreCustom(pvCustom().filter(function (c) { return c.name !== cur.name; })); if (S.st.pvBase === cur.id) { delete S.st.pvBase; save(); } render(); top('Deleted your “' + cur.name + '” preset.'); })] : null));
    return h('section', { class: 'card lvlcard pvcard-wrap', 'aria-label': 'Presets' }, h('div', { class: 'lvlhead' }, h('h3', null, 'Presets'), h('span', { class: 'note', text: 'Pick one, then tick what you want. Your own maps, words and other edits stay as they are.' })), h('div', { class: 'pv2' }, left, right));
  }

  

  var RZ_LVLS = [['1', 'Mild'], ['2', 'Medium'], ['3', 'Wild'], ['4', 'Chaos']], RZ_LS = 'kit_rz_ff4cc';
  function rzLvlName(l) { var x = RZ_LVLS.filter(function (v) { return v[0] === String(l); })[0]; return x ? x[1] : 'Medium'; }
  function rzPct(k) { return RZ_LVLS.map(function (l, i) { var g = FF4RZ.RANGE[k][i]; return l[1] + ' ' + g[0] + '% to ' + g[1] + '%'; }).join(', ') + '.'; }
  /* [id, name, what it does, why it can't be on (or null)] */
  function rzParts() {
    return [
      ['chests', 'Treasure chests', 'What is in the chests and hidden spots, all over the game. Mild: healing trades with healing, gear with gear. Medium: anything can be anywhere. On both, every treasure is still in the game, just somewhere else. Wild and Chaos: every chest gets something new (Chaos adds the rare gear of the bonus dungeons). The Rat Tail stays where it is, and so do chests you set yourself.', null],
      ['shops', 'What shops sell', 'Every shop sells different things. Weapons stay weapons and armor stays armor. Mild and Medium keep to about the same price. Potion, Phoenix Down, Tent and Gysahl Greens never leave a shop that sells them. Shops you changed yourself stay as you made them.', null],
      ['prices', 'Prices', 'Every price goes up or down, and what you get for selling goes with it. ' + rzPct('prices'), null],
      ['gear', 'Weapon and armor strength', 'The attack of every weapon and the defense of every piece of armor. No armor gets stronger than the best of its kind in the original game. ' + rzPct('gear'), null],
      ['mp', 'What magic costs', 'The MP of every spell your heroes cast. ' + rzPct('mp'), null],
      ['magic', 'How strong magic is', 'Spells that hurt or heal get stronger or weaker. Monsters that cast the same spell get the change too. ' + rzPct('magic'), null],
      ['heroes', 'Heroes’ stats', 'A hero’s Strength, Agility, Stamina, Intellect and Spirit trade places, at the start and at every level-up, so they grow like somebody else. Mild trades two of them. Medium mixes the first three, and maybe trades the last two. Wild and Chaos mix all five.', null],
      ['mons', 'Monster toughness', 'The HP and attack of the monsters you run into. Bosses and story fights keep their own. HP: ' + rzPct('hp') + ' Attack: ' + rzPct('atk'), null],
      ['loot', 'EXP and gil from monsters', 'What the monsters you run into are worth. Bosses and story fights keep their own. ' + rzPct('loot'), null],
      ['who', 'Different monsters', 'Meeting other monsters than the ones that live there. Not possible yet: the game loads the monster pictures place by place, so a monster from somewhere else has no picture to show.', 'Coming later']];
  }
  function rzWith(list) { var o = {}; FF4RZ.PARTS.forEach(function (k) { o[k] = list.indexOf(k) >= 0; }); return o; }
  function rzSuggested() {
    return [
      { id: 'off', name: 'Off', about: 'No rolls, no surprises', on: false },
      { id: 'mild', name: 'Mild', about: 'A light shuffle', on: true, lvl: '1', o: rzWith(['chests', 'shops']) },
      { id: 'med', name: 'Medium', about: 'Anything, anywhere', on: true, lvl: '2', o: rzWith(['chests', 'shops', 'prices', 'gear']) },
      { id: 'wild', name: 'Wild', about: 'Hold on tight', on: true, lvl: '3', o: rzWith(['chests', 'shops', 'prices', 'gear', 'mp', 'magic', 'heroes', 'mons', 'loot']) },
      { id: 'chaos', name: 'Chaos', about: 'Everything. Good luck!', on: true, lvl: '4', o: rzWith(FF4RZ.PARTS) },
      { id: 'hunt', name: 'Treasure hunt', about: 'Only the chests', on: true, lvl: '2', o: rzWith(['chests']) }];
  }
  function rz() { if (!S.st.rz) S.st.rz = FF4RZ.fresh(); return S.st.rz; }
  function rzOn() { return !!(S.st.rz && S.st.rz.on); }
  function rzNewSeed() { var c = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', t = ''; for (var i = 0; i < 6; i++) t += c[Math.floor(Math.random() * c.length)]; return t; }
  function rzCleanSeed(v) { return String(v || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12); }
  function rzEff(o) { var e = {}; rzParts().forEach(function (p) { e[p[0]] = !!(o && o[p[0]]) && !p[3]; }); return e; }
  function rzMatch(p) {
    var z = rz(); if (!p.on) return !z.on; if (!z.on || String(z.lvl) !== String(p.lvl)) return false;
    var a = rzEff(z.o), b = rzEff(p.o); return FF4RZ.PARTS.every(function (k) { return a[k] === b[k]; }) && (p.seed === undefined || rzCleanSeed(p.seed) === rzCleanSeed(z.seed));
  }
  function rzCustom() { try { var a = JSON.parse(localStorage.getItem(RZ_LS) || 'null'); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
  function rzStoreCustom(W) { try { localStorage.setItem(RZ_LS, JSON.stringify(W)); return true; } catch (e) { return false; } }
  function rzState() {
    var sug = rzSuggested(), mine = rzCustom().map(function (c, i) { return { id: 'c:' + c.name, name: c.name, about: 'Seed ' + (c.seed || '?'), on: true, lvl: c.lvl, o: c.o, seed: c.seed, mine: i }; }), all = sug.concat(mine), z = rz();
    var hits = mine.concat(sug).filter(rzMatch), cur = hits.filter(function (p) { return p.id === z.base; })[0] || hits[0] || null;
    all.forEach(function (p) { p.sel = p === cur; });
    if (!cur) { cur = all.filter(function (p) { return p.id === z.base; })[0] || null; if (cur) cur.upd = true; }
    return { sug: sug, mine: mine, cur: cur };
  }
  function rzSet(fn, msg) { fn(rz()); save(); render(); if (msg) top(typeof msg === 'function' ? msg() : msg); }
  function rzApply(p) {
    if (p.sel) return;
    rzSet(function (z) { z.on = !!p.on; z.base = p.id; if (p.on) { z.lvl = String(p.lvl); z.o = JSON.parse(JSON.stringify(p.o)); z.seed = p.seed !== undefined ? rzCleanSeed(p.seed) : z.seed || rzNewSeed(); } },
      function () { return p.on ? '“' + p.name + '” is on, seed ' + rz().seed + '. Undo takes it back.' : 'The randomizer is off. Your game is just the way you set it.'; });
  }
  /* share code: FF4R-<level><parts, base 36>-<seed> */
  function rzCode(z) { var m = 0; FF4RZ.PARTS.forEach(function (k, i) { if (z.o && z.o[k]) m |= 1 << i; }); return 'FF4R-' + (z.lvl || 2) + m.toString(36).toUpperCase() + '-' + (z.seed || 'FINALFANTASY'); }
  function rzParse(t) {
    var m = /^FF4R-([1-4])([0-9A-Z]{1,6})-([A-Z0-9]{1,12})$/.exec(String(t || '').trim().toUpperCase()); if (!m) return null;
    var bits = parseInt(m[2], 36), o = {}; if (bits >= 1 << FF4RZ.PARTS.length) return null; FF4RZ.PARTS.forEach(function (k, i) { o[k] = !!(bits & (1 << i)); }); return { lvl: m[1], o: o, seed: m[3] };
  }
  function rzSaveAs(n) {
    n = String(n || '').trim(); if (!n) { top('Give your randomizer preset a name first.', true); return; }
    var z = rz(), C = rzCustom(), at = C.map(function (x) { return x.name; }).indexOf(n); if (at < 0 && C.length >= PV_MAX) { top('You can keep ' + PV_MAX + ' randomizer presets. Delete one to make room.', true); return; }
    if (!z.on) { top('Switch something on first, then save it.', true); return; }
    var e = { name: n, lvl: z.lvl, o: JSON.parse(JSON.stringify(z.o)), seed: z.seed, t: new Date().toISOString() }; if (at >= 0) C[at] = e; else C.push(e);
    if (!rzStoreCustom(C)) { top('This browser has no room to keep that. Its share code is ' + rzCode(z) + '.', true); return; }
    rzSet(function (z2) { z2.base = 'c:' + n; }, (at >= 0 ? 'Updated your “' : 'Saved your randomizer as “') + n + '”. It’s under Your randomizers. Its share code is ' + rzCode(z) + '.');
  }
  /* the tables the rolls start from; the monsters are read once, from the loaded game */
  function rzReady() {
    if (S.rzP && S.rzP.g === S.g) return S.rzP;
    var g = S.g; S.rzMons = null;
    S.rzP = Promise.all([ivLoad(), worldReady() ? null : S.wLoading, FF4.file(g, FF4ITEMS.TADAT)]).then(function (r) { var e = FF4.entries(r[2]).filter(function (x) { return x.name === 'monster.dat'; })[0]; if (!e) throw new Error('monster.dat was not found'); S.rzMons = FF4MON.fight(S.iv.D.e, FF4MON.parse(r[2].subarray(e.off, e.off + e.size))); render(); });
    S.rzP.g = g; S.rzP.catch(function () { S.rzP = null; }); return S.rzP;
  }
  function rzCtx() { return S.rzMons && S.w && S.iv && S.iv.D ? { w: S.w, D: S.iv.D, I: FF4ITEMS, H: FF4HEROES, M: FF4MON, mons: S.rzMons, spots: FF4_CHESTS } : null; }
  /* what the current seed rolls, in plain words */
  function rzRolled() {
    var c = rzCtx(); if (!c || !rzOn()) return []; var r = FF4RZ.roll(c, S.st), o = rzEff(rz().o), out = [], D = c.D, own = S.st;
    function pct(a, b) { return Math.round(100 * a / b) + '%'; }
    if (o.chests) { var L = FF4RZ.chestList(c), ch = L.filter(function (t) { return r.chest[t.id] && !(own.chest || {})[t.id]; }), rare = ch.filter(function (t) { var i = r.chest[t.id].item; return i !== 0xffff && D.equip(i) && D.item(i).price > 20000; }).slice(0, 3);
      out.push('Treasure chests: ' + ch.length + ' of ' + L.length + ' hold something else.' + (ch[0] ? ' The first one in Baron Castle holds ' + (r.chest[ch[0].id].item === 0xffff ? r.chest[ch[0].id].gil + ' gil' : itemName(r.chest[ch[0].id].item)) + '.' : '')); }
    if (o.shops) { var sh = Object.keys(r.shop).filter(function (k) { return !(own.shop || {})[k]; }); out.push('What shops sell: ' + sh.length + ' of 53 shops changed.' + (r.shop[5] ? ' The first weapon shop sells ' + r.shop[5].map(itemName).join(', ') + '.' : '')); }
    if (o.prices) out.push('Prices: a Potion costs ' + r.item[206].price + ' gil, a Phoenix Down ' + r.item[212].price + ', a Tent ' + r.item[226].price + '.');
    if (o.gear) { var best = null; Object.keys(r.item).forEach(function (i) { var q = D.equip(+i); if (!q || !q.power || r.item[i].power === undefined || D.cat(+i) >= 19) return; var f = r.item[i].power / q.power; if (!best || f > best[1]) best = [+i, f]; }); if (best) out.push('Weapon and armor strength: the biggest winner is ' + itemName(best[0]) + ', attack ' + D.equip(best[0]).power + ' to ' + r.item[best[0]].power + '.'); }
    if (o.mp) out.push('What magic costs: Fire ' + r.spell[29].mp + ' MP, Cure ' + r.spell[14].mp + ' MP, Holy ' + r.spell[11].mp + ' MP.');
    if (o.magic) out.push('How strong magic is: Fire ' + pct(r.spell[29].power, D.spell(29).power) + ', Cure ' + pct(r.spell[14].power, D.spell(14).power) + ', Flare ' + pct(r.spell[48].power, D.spell(48).power) + ' of normal.');
    if (o.heroes) out.push('Heroes’ stats: Cecil starts with ' + r.hero.start[0].st.map(function (v, j) { return FF4HEROES.STATS[j] + ' ' + v; }).join(', ') + '.');
    if (o.mons) out.push('Monster toughness: a Goblin has ' + r.rzMon[0].hp + ' HP (6 in the original game).');
    if (o.loot) out.push('EXP and gil: a Goblin is worth ' + r.rzMon[0].exp + ' EXP and ' + r.rzMon[0].gil + ' gil (28 and 5 in the original game).');
    return out;
  }
  function rzPanel(cur, full) {
    var z = rz();
    var head = h('div', { class: 'pvhead' }, h('h4', { class: 'homeh' }, cur ? cur.name + (cur.upd ? ' (Updated)' : '') : z.on ? 'Your own rolls' : 'Off'), h('span', { class: 'chip ' + (!cur ? 'mute' : cur.sel ? 'ok' : 'warn'), text: !cur ? 'Custom mix' : cur.sel ? 'Selected' : 'Updated' }));
    var items = rzParts().map(function (q) { var on = z.on && z.o && z.o[q[0]] && !q[3];
      return pvBox(q[1], on, q[3], function (v) { rzSet(function (y) { if (v && !y.on) { y.on = true; y.o = rzWith([]); y.seed = y.seed || rzNewSeed(); } y.o = y.o || {}; y.o[q[0]] = v; }); }, q[2], q[3] ? h('span', { class: 'chip warn pvdev', text: q[3] }) : null); });
    var lv = h('div', { class: 'modebar', role: 'group', 'aria-label': 'How far the rolls go' }, h('span', { class: 'kitlab', text: 'How far the rolls go:' }), RZ_LVLS.map(function (l) {
      return h('button', { type: 'button', class: 'pick', 'aria-pressed': z.on && String(z.lvl) === l[0] ? 'true' : 'false', onclick: function () { rzSet(function (y) { y.lvl = l[0]; if (!y.on) { y.on = true; y.seed = y.seed || rzNewSeed(); } }); } }, l[1]); }));
    var seed = h('input', { type: 'text', maxlength: 12, 'aria-label': 'Seed', class: 'rzseedin' }); seed.value = z.seed || '';
    seed.addEventListener('change', function () { var v = rzCleanSeed(seed.value); rzSet(function (y) { y.seed = v || rzNewSeed(); if (!y.on) y.on = true; }, function () { return 'Seed ' + rz().seed + ' is on.'; }); });
    var code = z.on ? rzCode(z) : '', paste = h('input', { type: 'text', maxlength: 40, placeholder: 'Paste a share code', 'aria-label': 'Paste a share code' });
    function loadCode() { var q = rzParse(paste.value); if (!q) { top('That isn’t a share code. It looks like FF4R-2F-K4QZ8A.', true); return; } rzSet(function (y) { y.on = true; y.lvl = q.lvl; y.o = q.o; y.seed = q.seed; delete y.base; }, 'Loaded the share code: ' + rzLvlName(q.lvl) + ', seed ' + q.seed + '.'); }
    paste.addEventListener('keydown', function (e) { if (e.key === 'Enter') loadCode(); });
    function copy() { var no = function () { top('Copy didn’t work here. The code is ' + code + '.'); }; try { navigator.clipboard.writeText(code).then(function () { top('Copied ' + code + '. Anyone who pastes it gets the same rolls.'); }, no); } catch (e) { no(); } }
    var seedRow = h('div', { class: 'rzseed' },
      h('div', { class: 'fl' }, h('span', null, 'Seed'), h('div', { class: 'pvsave' }, seed, h('button', { type: 'button', class: 'small ghost', onclick: function () { rzSet(function (y) { y.seed = rzNewSeed(); if (!y.on) y.on = true; }, function () { return 'New seed: ' + rz().seed + '.'; }); } }, 'New seed'))),
      h('div', { class: 'fl' }, h('span', null, 'Share code'), h('div', { class: 'pvsave' }, h('input', { type: 'text', readonly: true, value: code, 'aria-label': 'Share code', class: 'rzcode' }), h('button', { type: 'button', class: 'small ghost', disabled: code ? null : true, onclick: copy }, 'Copy'))),
      h('div', { class: 'fl' }, h('span', null, 'A friend’s code'), h('div', { class: 'pvsave' }, paste, h('button', { type: 'button', class: 'small ghost', onclick: loadCode }, 'Load'))));
    var spoil = null;
    if (full && z.on) { if (!rzCtx()) rzReady().catch(function () {}); var list = rzRolled(); spoil = h('details', { class: 'rzspoil', open: S.rzOpen ? true : null, ontoggle: function (e) { S.rzOpen = e.currentTarget.open; } }, h('summary', null, 'What this seed rolls (spoilers)'), list.length ? h('ul', { class: 'pvlist' }, list.map(function (t) { return h('li', null, h('span', { text: t })); })) : h('p', { class: 'note', text: rzCtx() ? 'Nothing is switched on.' : 'Reading your game…' })); }
    var names = rzCustom().map(function (c) { return c.name; });
    var foot = h('div', { class: 'pvfoot' }, h('span', { class: 'kitlab', text: cur && cur.upd ? 'Keep these rolls?' : 'Save these rolls (with the seed) as your own:' }), nameBox(cur && cur.mine !== undefined ? cur.name : freeName('My Randomizer', names), 'Name for your own randomizer preset', cur && cur.upd && cur.mine !== undefined ? 'Save changes' : 'Save mine', false, rzSaveAs),
      cur && cur.upd ? h('button', { type: 'button', class: 'ghost small', onclick: function () { cur.upd = false; rzApply(cur); } }, 'Back to “' + cur.name + '”') : null,
      cur && cur.mine !== undefined ? delBtn(cur, 'rzDelAsk', function () { rzStoreCustom(rzCustom().filter(function (c) { return c.name !== cur.name; })); if (rz().base === cur.id) { delete rz().base; save(); } render(); top('Deleted your “' + cur.name + '” randomizer.'); }) : null);
    return [head, h('p', { class: 'pvlead' }, h('b', null, 'On top of the game you set up, roll:')), h('ul', { class: 'pvlist pvlive' }, items), lv, seedRow, spoil, foot];
  }
  function rzView(full, inWiz) {
    var P = rzState();
    var left = h('div', { class: 'pvleft' }, h('span', { class: 'kitlab', text: 'Suggested' }), h('div', { class: 'pvcards' }, P.sug.map(function (p) { return pvCard(p, p.sel, rzApply); })),
      P.mine.length ? [h('span', { class: 'kitlab', text: 'Your randomizers' }), h('div', { class: 'pvcards' }, P.mine.map(function (p) { return pvCard(p, p.sel, rzApply); }))] : null);
    return h('section', { class: 'card lvlcard pvcard-wrap rzcard', 'aria-label': 'Randomizer presets' }, h('div', { class: 'lvlhead' }, h('h3', null, 'Randomizer'), h('span', { class: 'note', text: 'Set up your game first, then roll on top of it here. Same seed, same game.' })),
      h('div', { class: 'pv2' }, left, h('div', { class: 'pvright' }, rzPanel(P.cur, full))));
  }
  function rndView() {
    warmUp();
    return h('div', { class: 'stack' }, h('section', { class: 'card steplead' }, h('h2', null, 'Randomizer'), h('p', { class: 'note', text: 'Treasure, shops, prices, gear, magic, heroes and monsters can all be rolled from a seed. The same seed with the same switches always makes the same game, so you can share it.' })),
      rzView(true),
      h('section', { class: 'card' }, h('h3', null, 'How it works'), h('ul', { class: 'gtips' }, [
        'The rolls happen when you save your game. Nothing you made is changed: switch the randomizer off and your game is back.',
        'Start a new game after you save. A game saved in PPSSPP before that keeps its old heroes and opened chests.',
        'Chests and shops you set yourself stay the way you made them. Numbers you changed (prices, gear, magic, heroes) are what the rolls start from.',
        'Bosses, story fights and key items are never rolled.',
        'A share code holds the level, the switches and the seed. A friend who pastes it gets the same rolls on their own copy of the game.'].map(function (t) { return h('li', { text: t }); }))));
  }
  /* the features live on the PLAY side only; an editor that leans on one says where it is (the link flips the switch) */
  function featLink(text, t) { return h('section', { class: 'card featlink' }, h('p', { class: 'note', text: text }), h('button', { type: 'button', class: 'ghost small', onclick: function () { go(t); } }, 'Open ' + tabLabel(t) + ' →')); }
  /* ---------- Start screen (v0.9.48): the pictures in data/title.lzs. S.st.title[file] = the changed picture as a PNG data URL ---------- */
  var TITLE_PICS = [
    ['titleffivcc_rogo_en.tm2', 'Logo', 'The big logo and the lines under it. This is where “The Complete Collection” is written.'],
    ['titleffivcc_bg.tm2', 'Background', 'The picture behind everything. The screen shows the left 480 of its 512 dots.'],
    ['titleffivcc_kenri.tm2', 'Copyright lines', 'The small print at the bottom of the screen.'],
    ['titleffivcc_push_en.tm2', 'Press any button', ''],
    ['titleffivcc_midashi_ff4cc.tm2', 'Small title strip', 'The collection’s name written small.'],
    ['titleffivcc_ff4.tm2', 'Menu word: FINAL FANTASY IV', ''], ['newgame_en.tm2', 'Menu word: New Game', ''], ['loadgame_en.tm2', 'Menu word: Load Game', ''],
    ['titleffivcc_gallery_en.tm2', 'Menu word: Gallery', ''], ['bgmchange_en.tm2', 'Menu word: BGM change', ''], ['titleffivcc_install_en.tm2', 'Menu word: Data Install', ''], ['back_en.tm2', 'Menu word: Back', '']];
  var TITLE_LOGO = 'titleffivcc_rogo_en.tm2', TITLE_FONTS = [['Cinzel', 'Cinzel (like the game’s menu words)'], ['Georgia', 'Georgia'], ['Arial', 'Arial'], ['Arial Black', 'Arial Black'], ['Pixelify Sans', 'Pixelify Sans'], ['Press Start 2P', 'Press Start 2P']];
  var TT = null, TW = {}, TUNDO = {}, TTOOL = { text: 'My Edition', font: 'Cinzel', size: 22, color: '#101010', bold: true, line: false, lineColor: '#ffffff' };
  

  function titleLocks() { var L = {}; L[FF4TITLE.KENRI] = FF4TITLE.KENRI_PNG; var c = KIT && KIT.cfgGet ? KIT.cfgGet('titleLock', null) : null; if (c) Object.keys(c).forEach(function (k) { if (c[k]) L[k] = c[k]; }); return L; }
  function titleAdmin() { return !!(KIT && KIT.editing && KIT.editing()); }
  function titleLockSet(name, url) { var c = Object.assign({}, KIT.cfgGet('titleLock', null) || {}); if (url) c[name] = url; else delete c[name]; KIT.cfgSet('titleLock', Object.keys(c).length ? c : undefined); }
  function titleMine() { var L = titleLocks(), ad = S.titleAdm || {}; return Object.keys(S.st.title || {}).filter(function (k) { return !L[k] || ad[k]; }); }
  function titleLoad() {
    if (TT && TT.g === S.g) return true; if (titleLoad.busy) return false; titleLoad.busy = true; var g = S.g; TW = {}; TUNDO = {};
    FF4.file(g, FF4TITLE.FILE).then(function (d) { var o = {}; FF4.entries(d).forEach(function (e) { o[e.name.toLowerCase()] = e; }); TT = { g: g, d: d, ents: o, pics: {} }; titleLoad.busy = false; render(); })
      .catch(function (e) { TT = { g: g, err: String((e && e.message) || e) }; titleLoad.busy = false; render(); });
    return false;
  }
  function titleOrig(name) { if (TT.pics[name] === undefined) { var e = TT.ents[name]; TT.pics[name] = e ? FF4.pic(TT.d, e.off, e.size) : null; } return TT.pics[name]; }
  function titleCanvas(name, then) {   /* the working copy of a picture: the saved change, or the game's own */
    if (TW[name]) { then(TW[name]); return; }
    var o = titleOrig(name), cv = document.createElement('canvas'); cv.width = o.w; cv.height = o.h; var ctx = cv.getContext('2d');
    ctx.putImageData(new ImageData(new Uint8ClampedArray(o.rgba), o.w, o.h), 0, 0);
    var url = (S.st.title || {})[name]; if (!url) { TW[name] = cv; then(cv); return; }
    var im = new Image(); im.onload = function () { ctx.clearRect(0, 0, o.w, o.h); ctx.drawImage(im, 0, 0, o.w, o.h); TW[name] = cv; then(cv); }; im.onerror = function () { TW[name] = cv; then(cv); }; im.src = url;
  }
  function titleCommit(name) { S.st.title = S.st.title || {}; S.st.title[name] = TW[name].toDataURL('image/png'); save(); refreshBar(); }
  function titleSnap(name) { var cv = TW[name]; (TUNDO[name] = TUNDO[name] || []).push(cv.getContext('2d').getImageData(0, 0, cv.width, cv.height)); if (TUNDO[name].length > 20) TUNDO[name].shift(); }
  function titleCard(P) {
    var name = P[0], o = titleOrig(name), card = h('section', { class: 'card' }), lockUrl = titleLocks()[name], adm = titleAdmin(), admEdit = adm && (S.titleAdm || {})[name];
    if (lockUrl && !admEdit) {
      card.appendChild(h('div', { class: 'npchead' }, h('div', null, h('h4', null, P[1] + ' (locked)'), h('p', { class: 'note', text: 'This is the tool’s own picture. Every game the tool saves gets it, and it can’t be changed here.' }))));
      card.appendChild(h('div', { style: 'display:inline-block;max-width:100%;border:1px solid rgba(128,128,128,.6);background:#e6e9f6' }, h('img', { src: lockUrl, alt: P[1], style: 'display:block;width:' + Math.round((o ? o.w : 512) * 1.5) + 'px;max-width:100%;height:auto;image-rendering:pixelated' })));
      if (adm) card.appendChild(h('div', { class: 'bar' },
        h('button', { type: 'button', class: 'small', onclick: function () { S.st.title = S.st.title || {}; S.st.title[name] = lockUrl; delete TW[name]; delete TUNDO[name]; (S.titleAdm = S.titleAdm || {})[name] = true; save(); render(); } }, 'Admin: change it'),
        (KIT.cfgGet('titleLock', null) || {})[name] ? h('button', { type: 'button', class: 'small ghost danger', onclick: function () { titleLockSet(name, null); render(); top(name === FF4TITLE.KENRI ? 'Lock removed. The built-in copyright lines are the default again.' : 'Lock removed. Everyone can change this picture again.'); } }, 'Admin: remove this lock') : null));
      return card;
    }
    var changed = !!(S.st.title || {})[name];
    if (!o) { card.appendChild(h('p', { class: 'note bad', text: P[1] + ': this picture was not found in your game.' })); return card; }
    var view = h('canvas', { width: o.w, height: o.h, 'aria-label': P[1], style: 'display:block;width:' + Math.round(o.w * (o.w <= 256 ? 2 : 1.5)) + 'px;max-width:100%;height:auto;aspect-ratio:' + o.w + ' / ' + o.h + ';image-rendering:pixelated;cursor:crosshair;touch-action:none' }), vx = view.getContext('2d');
    var dark = !!(S.titleDark || {})[name], wrap = h('div', { style: 'display:inline-block;max-width:100%;border:1px solid rgba(128,128,128,.6);background:' + (dark ? '#20242c' : '#e6e9f6') }, view);
    var redraw = function (box) { titleCanvas(name, function (cv) { vx.clearRect(0, 0, o.w, o.h); vx.drawImage(cv, 0, 0); if (box) { vx.strokeStyle = '#ff3b3b'; vx.lineWidth = 1; vx.strokeRect(box[0] + .5, box[1] + .5, box[2], box[3]); } }); };
    redraw();
    var at = function (ev) { var r = view.getBoundingClientRect(); return [Math.round((ev.clientX - r.left) * o.w / r.width), Math.round((ev.clientY - r.top) * o.h / r.height)]; };
    var tool = S.titleTool && S.titleTool.name === name ? S.titleTool.kind : null, drag = null;
    view.addEventListener('pointerdown', function (ev) {
      if (tool === 'text') { var p = at(ev), T = TTOOL, font = (T.bold ? '700 ' : '400 ') + T.size + 'px "' + T.font + '", serif';
        var put = function () { titleCanvas(name, function (cv) { titleSnap(name); var c = cv.getContext('2d'); c.font = font; c.textAlign = 'center'; c.textBaseline = 'middle';
          if (T.line) { c.strokeStyle = T.lineColor; c.lineWidth = Math.max(2, Math.round(T.size / 7)); c.lineJoin = 'round'; c.strokeText(T.text, p[0], p[1]); }
          c.fillStyle = T.color; c.fillText(T.text, p[0], p[1]); titleCommit(name); render(); }); };
        if (document.fonts && document.fonts.load) document.fonts.load(font, T.text).then(put, put); else put(); return; }
      if (tool === 'erase') { drag = at(ev); view.setPointerCapture(ev.pointerId); }
    });
    view.addEventListener('pointermove', function (ev) { if (!drag) return; var p = at(ev); redraw([Math.min(drag[0], p[0]), Math.min(drag[1], p[1]), Math.abs(p[0] - drag[0]), Math.abs(p[1] - drag[1])]); });
    view.addEventListener('pointerup', function (ev) { if (!drag) return; var p = at(ev), x0 = Math.max(0, Math.min(drag[0], p[0])), y0 = Math.max(0, Math.min(drag[1], p[1])), w2 = Math.abs(p[0] - drag[0]), h2 = Math.abs(p[1] - drag[1]); drag = null;
      if (w2 < 2 || h2 < 2) { redraw(); return; } titleCanvas(name, function (cv) { titleSnap(name); cv.getContext('2d').clearRect(x0, y0, w2, h2); titleCommit(name); render(); }); });
    var file = h('input', { type: 'file', accept: 'image/png,image/jpeg,image/webp,image/gif', style: 'display:none' });
    file.addEventListener('change', function () { var f = file.files && file.files[0]; if (!f) return; var u = URL.createObjectURL(f), im = new Image();
      im.onload = function () { titleCanvas(name, function (cv) { titleSnap(name); var c = cv.getContext('2d'), cover = name === 'titleffivcc_bg.tm2', vw = name === FF4TITLE.KENRI ? FF4TITLE.SAFE1 - FF4TITLE.SAFE0 + 1 : o.w, sc = cover ? Math.max(o.w / im.width, o.h / im.height) : Math.min(vw / im.width, o.h / im.height, 1e9), dw = im.width * sc, dh = im.height * sc;
        c.clearRect(0, 0, o.w, o.h); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high'; c.drawImage(im, (o.w - dw) / 2, (o.h - dh) / 2, dw, dh); URL.revokeObjectURL(u); titleCommit(name); render(); top(vw < o.w ? 'Picture put in. The game shows only the middle ' + vw + ' of its ' + o.w + ' dots, so it is fitted to ' + vw + ' by ' + o.h + '.' : 'Picture put in. It is fitted to ' + o.w + ' by ' + o.h + ' dots.'); }); };
      im.onerror = function () { URL.revokeObjectURL(u); top('That file could not be read as a picture.', true); }; im.src = u; });
    var tbtn = function (kind, label) { return h('button', { type: 'button', class: 'small' + (tool === kind ? '' : ' ghost'), 'aria-pressed': tool === kind ? 'true' : 'false', onclick: function () { S.titleTool = tool === kind ? null : { name: name, kind: kind }; render(); } }, label); };
    card.appendChild(h('div', { class: 'npchead' }, h('div', null, h('h4', null, P[1] + (changed ? ' (changed)' : '')), h('p', { class: 'note', text: (P[2] ? P[2] + ' ' : '') + o.w + ' by ' + o.h + ' dots.' }))));
    card.appendChild(wrap);
    card.appendChild(h('div', { class: 'bar' }, file,
      h('button', { type: 'button', class: 'small', onclick: function () { file.click(); } }, 'Import a picture'),
      tbtn('text', 'Add text'), tbtn('erase', 'Erase a box'),
      h('button', { type: 'button', class: 'small ghost', onclick: function () { titleCanvas(name, function (cv) { cv.toBlob(function (b) { saveFiles(name.replace(/\.tm2$/, '') + '.png', [{ name: name.replace(/\.tm2$/, '') + '.png', data: b }], 'Saved the picture.', true); }, 'image/png'); }); } }, 'Save as PNG'),
      h('button', { type: 'button', class: 'small ghost', onclick: function () { (S.titleDark = S.titleDark || {})[name] = !dark; render(); } }, dark ? 'Light backdrop' : 'Dark backdrop'),
      (TUNDO[name] || []).length ? h('button', { type: 'button', class: 'small ghost', onclick: function () { var im = TUNDO[name].pop(); TW[name].getContext('2d').putImageData(im, 0, 0); titleCommit(name); render(); } }, 'Undo') : null,
      changed ? h('button', { type: 'button', class: 'small ghost danger', onclick: function () { delete S.st.title[name]; delete TW[name]; delete TUNDO[name]; if (S.titleAdm) delete S.titleAdm[name]; save(); render(); top(lockUrl ? 'Back to the locked picture.' : 'Back to the game’s own picture.'); } }, 'Put it back') : null,
      adm && changed ? h('button', { type: 'button', class: 'small', onclick: function () { titleCanvas(name, function (cv) { titleLockSet(name, cv.toDataURL('image/png')); delete S.st.title[name]; if (S.titleAdm) delete S.titleAdm[name]; delete TW[name]; delete TUNDO[name]; save(); render(); top('Locked. Every game the tool saves now gets this picture, and visitors can’t change it.'); }); } }, 'Admin: lock as default') : null));
    if (tool === 'text') {
      var T = TTOOL, ti = h('input', { type: 'text', value: T.text, 'aria-label': 'Text to add', style: 'width:16em' }); ti.addEventListener('input', function () { T.text = ti.value; });
      var fs = h('select', { 'aria-label': 'Font' }, TITLE_FONTS.map(function (f) { return h('option', { value: f[0] }, f[1]); })); fs.value = T.font; fs.addEventListener('change', function () { T.font = fs.value; });
      var sz = h('input', { type: 'number', min: 6, max: 120, value: T.size, 'aria-label': 'Size', style: 'width:4.5em' }); sz.addEventListener('change', function () { T.size = Math.max(6, Math.min(120, +sz.value || 22)); });
      var co = h('input', { type: 'color', value: T.color, 'aria-label': 'Text colour' }); co.addEventListener('input', function () { T.color = co.value; });
      var bo = h('input', { type: 'checkbox' }); bo.checked = T.bold; bo.addEventListener('change', function () { T.bold = bo.checked; });
      var li = h('input', { type: 'checkbox' }); li.checked = T.line; li.addEventListener('change', function () { T.line = li.checked; });
      var lc = h('input', { type: 'color', value: T.lineColor, 'aria-label': 'Outline colour' }); lc.addEventListener('input', function () { T.lineColor = lc.value; });
      card.appendChild(h('div', { class: 'bar' }, h('span', null, 'Text '), ti, fs, h('span', null, ' Size '), sz, co, h('label', null, bo, ' Bold'), h('label', null, li, ' Outline'), lc));
      card.appendChild(h('p', { class: 'note', text: 'Now click the picture where the middle of the text should go. Erase the old words first with “Erase a box”.' }));
    } else if (tool === 'erase') card.appendChild(h('p', { class: 'note', text: 'Drag a box over the part to wipe out. It becomes see-through.' }));
    return card;
  }
  function titleView() {
    var wrap = h('div', { class: 'stack' });
    wrap.appendChild(h('section', { class: 'card' }, h('h3', null, 'Start screen'),
      h('p', { class: 'note', text: 'The first screen of the game is made of pictures, even its words. Change any of them here: bring in your own picture, or wipe out the old words and type new ones. A picture keeps its size, and the game allows 256 colours in the big ones and 16 in the small word strips, so a photo loses a little.' }),
      h('p', { class: 'note', text: 'A changed logo is also used for the French and Japanese screens. Not yet seen in the game.' })));
    if (!titleLoad()) { wrap.appendChild(h('section', { class: 'card' }, h('p', { class: 'note', text: 'Reading the start screen pictures…' }))); return wrap; }
    if (TT.err) { wrap.appendChild(h('section', { class: 'card' }, h('p', { class: 'note bad', text: 'The start screen pictures could not be read: ' + TT.err }))); return wrap; }
    TITLE_PICS.forEach(function (P) { wrap.appendChild(titleCard(P)); });
    return wrap;
  }
  /* for Save: resolves to a function (the file's own bytes -> the changed file), or null when nothing is changed */
  function titleChanges() {
    var ed = {}, mine = titleMine(), L = titleLocks(); Object.keys(L).forEach(function (k) { ed[k] = L[k]; }); mine.forEach(function (k) { ed[k] = S.st.title[k]; });   /* locked pictures always; an admin's try-out of one wins while he is editing it */
    var names = Object.keys(ed);
    return FF4.file(S.g, FF4TITLE.FILE).then(function (d) {
      var E = {}; FF4.entries(d).forEach(function (e) { E[e.name.toLowerCase()] = e; });
      return Promise.all(names.map(function (nm) { return new Promise(function (ok, bad) { var e = E[nm], o = e ? FF4.pic(d, e.off, e.size) : null; if (!o) { bad(new Error('picture ' + nm + ' is not in this game')); return; }
        var im = new Image(); im.onload = function () { var cv = document.createElement('canvas'); cv.width = o.w; cv.height = o.h; var c = cv.getContext('2d'); c.drawImage(im, 0, 0, o.w, o.h); var px0 = c.getImageData(0, 0, o.w, o.h).data; ok([nm, nm === FF4TITLE.KENRI ? FF4TITLE.fitSafe(px0, o.w, o.h) : px0, o]); }; im.onerror = function () { bad(new Error('picture ' + nm + ' could not be read back')); }; im.src = ed[nm]; }); }));
    }).then(function (list) {
      return function (od) {
        var E = {}, repl = {}; FF4.entries(od).forEach(function (e) { E[e.name.toLowerCase()] = e; });
        list.forEach(function (q) { var nm = q[0], rgba = q[1]; repl[nm] = FF4TITLE.encode(od, E[nm], rgba);
          if (nm === TITLE_LOGO) {
            ['titleffivcc_rogo_fr.tm2', 'titleffivcc_rogo_jp.tm2'].forEach(function (o2) { if (E[o2] && !ed[o2]) { var p2 = FF4.pic(od, E[o2].off, E[o2].size); if (p2 && p2.w === q[2].w && p2.h === q[2].h) repl[o2] = FF4TITLE.encode(od, E[o2], rgba); } });
            /* the same logo again inside a full-screen picture (…_noseen_*): put the new one where the old one sat */
            var ne = E['titleffivcc_noseen_en.tm2'], np = ne ? FF4.pic(od, ne.off, ne.size) : null, b0 = FF4TITLE.bbox(FF4.pic(od, E[nm].off, E[nm].size)), b1 = np ? FF4TITLE.bbox(np) : null;
            if (np && b0 && b1) { var dx = b1[0] - b0[0], dy = b1[1] - b0[1], W = q[2].w, H = q[2].h, big = new Uint8ClampedArray(np.w * np.h * 4);
              for (var y = 0; y < H; y++) { var ty = y + dy; if (ty < 0 || ty >= np.h) continue; for (var x = 0; x < W; x++) { var tx = x + dx; if (tx < 0 || tx >= np.w) continue; var s = (y * W + x) * 4, t = (ty * np.w + tx) * 4; big[t] = rgba[s]; big[t + 1] = rgba[s + 1]; big[t + 2] = rgba[s + 2]; big[t + 3] = rgba[s + 3]; } }
              ['titleffivcc_noseen_en.tm2', 'titleffivcc_noseen_fr.tm2', 'titleffivcc_noseen_jp.tm2'].forEach(function (o3) { if (E[o3]) repl[o3] = FF4TITLE.encode(od, E[o3], big); }); }
          } });
        return FF4TITLE.rebuild(od, repl);
      };
    });
  }
  function emptyView() {
    return h('div', { class: 'stack' }, h('section', { class: 'card empty' }, h('h3', null, 'Load your game to start'),
      h('p', { class: 'note', text: 'You need your own copy of ' + GAMEN + ' for the PSP (US version), as an .iso file. It stays in your browser and is never uploaded.' }),
      h('div', { class: 'bar' }, h('button', { type: 'button', onclick: function () { $('#romfile').click(); } }, 'Load your game'), h('button', { type: 'button', class: 'ghost', onclick: function () { go('feats'); } }, 'See what you can change'))));
  }

  /* ---------- Maps ---------- */
  var CACHE = {};
  




  var NEWSLOTS = [[342, 'ship_etc_01.cn2'], [343, 'ship_etc_02.cn2'], [344, 'ship_etc_03.cn2']];
  function newRooms() { return (S.st && S.st.newmaps) || []; }
  function newRoomOf(file) { file = String(file || '').toLowerCase(); return newRooms().filter(function (r) { return NEWSLOTS[r.slot] && NEWSLOTS[r.slot][1] === file; })[0] || null; }
  function withNewRooms(c, d) {
    var rooms = newRooms().filter(function (r) { return r.area === c; }); if (!rooms.length) return d;
    var ents = FF4.entries(d), n = ents.length, files = [];
    rooms.forEach(function (r) {
      var te = ents.filter(function (e) { return e.name.toLowerCase() === r.tpl.toLowerCase(); })[0], m = te ? FF4.mapCells(d, te.off, te.size) : null; if (!m) return;
      var th = ents.filter(function (e) { return e.name.toLowerCase() === r.tpl.toLowerCase().replace(/\.cn2$/, '_hit.cns'); })[0], N0 = m.w * m.h, N = r.w * r.h;
      var layers = th && th.size % N0 === 0 ? th.size / N0 : 1, plain = !!(th && th.size % N0 === 0);
      var cn = new Uint8Array(4 + N * 6), hb = new Uint8Array(layers * N);
      cn[0] = r.w & 255; cn[1] = r.w >> 8; cn[2] = r.h & 255; cn[3] = r.h >> 8;
      for (var y = 0; y < r.h; y++) for (var x = 0; x < r.w; x++) { var inside = x < m.w && y < m.h, j = y * r.w + x, i0 = y * m.w + x;
        for (var L = 0; L < 3; L++) { var v = inside ? m.pl[L][i0] : 0, o = 4 + (L * N + j) * 2; cn[o] = v & 255; cn[o + 1] = v >> 8; }
        for (var hl = 0; hl < layers; hl++) { var hv = inside && plain ? d[th.off + hl * N0 + i0] : (inside ? 0 : 1); if (hv >= 0x20 && hv < 0x40) hv = 0; hb[hl * N + j] = hv; } }
      var stem = NEWSLOTS[r.slot][1].replace(/\.cn2$/, '');
      files.push([stem + '.cn2', cn], [stem + '_hit.cns', hb]);
    });
    if (!files.length) return d;
    var shift = files.length * 64, base = n * 64, al = function (v) { return (v + 31) & ~31; }, total = al(d.length + shift);
    var offs = files.map(function (f) { var o = total; total = al(total + f[1].length); return o; }), out = new Uint8Array(total);
    out.set(d.subarray(0, base), 0); out.set(d.subarray(base), base + shift);
    var p32 = function (o, v) { out[o] = v & 255; out[o + 1] = (v >>> 8) & 255; out[o + 2] = (v >>> 16) & 255; out[o + 3] = (v >>> 24) & 255; };
    for (var k = 0; k < n; k++) p32(64 * k + 4, ents[k].off + shift);
    var w0 = (d[0] | d[1] << 8 | d[2] << 16 | d[3] << 24) >>> 0; p32(0, ((w0 & ~0xFFFF) | (n + files.length)) >>> 0);
    files.forEach(function (f, q) { var e = 64 * (n + q); for (var z = 0; z < 64; z++) out[e + z] = 0; p32(e + 4, offs[q]); p32(e + 8, f[1].length); p32(e + 12, n + q);
      for (var c2 = 0; c2 < f[0].length && c2 < 47; c2++) out[e + 16 + c2] = f[0].charCodeAt(c2); out.set(f[1], offs[q]); });
    return out;
  }
  function newRoomDoors(r, hb, w, h) {   /* the room's exits: the copied room's exit list, each on the squares that carry its number */
    var tm = S.w ? (S.w.byName[r.tpl.toLowerCase()] || [])[0] : undefined, out = [], cells = {}; if (tm === undefined || !hb) return out;
    for (var i = 0; i < w * h; i++) { var v = hb[i]; if ((v & 0xC0) === 0x40) (cells[v & 0x3f] = cells[v & 0x3f] || []).push([i % w, Math.floor(i / w)]); }
    S.w.exits(tm).forEach(function (e) { (cells[e.n] || []).forEach(function (c, j) { out.push(Object.assign({}, e, { cx: c[0], cy: c[1], id: 'nx:' + r.slot + ':' + e.n, first: j === 0 })); }); });
    return out;
  }
  function newRoomMake(area, tpl, w, h, name) {
    var used = {}; newRooms().forEach(function (r) { used[r.slot] = 1; });
    var slot = [0, 1, 2].filter(function (k) { return !used[k]; })[0]; if (slot === undefined) return null;
    var r = { slot: slot, area: area, tpl: tpl, w: w, h: h, name: name || 'New room ' + (slot + 1) };
    (S.st.newmaps = S.st.newmaps || []).push(r); delete CACHE[area]; MAPAT = null; return r;
  }
  /* people in new rooms (v0.9.43): each spare map takes a people list (OBJTAB index) and the map script its first entry names.
     These four lists are used by no FF4 map (0-627); 707 and 1328 are already bare map scripts. */
  var NEWPPL = [[267, 707], [455, 1328], [303, 1145]];
  function newRoomDrop(r) {
    var file = NEWSLOTS[r.slot][1], key = Object.keys(S.st.cells).concat(Object.keys(S.st.hit)).filter(function (k) { return k.split('/')[0] === r.area && k.split('/')[1].toLowerCase() === file; });
    key.forEach(function (k) { delete S.st.cells[k]; delete S.st.hit[k]; if (S.st.placed) delete S.st.placed[k]; if (S.st.under) delete S.st.under[k]; });
    Object.keys(S.st.door).forEach(function (id) { if (id.indexOf('nx:' + r.slot + ':') === 0) delete S.st.door[id]; else if (S.st.door[id].target === NEWSLOTS[r.slot][0]) delete S.st.door[id]; });
    if (S.st.newchest) delete S.st.newchest[file];
    if (S.st.add) delete S.st.add[file];
    if (S.st.newdoor) { delete S.st.newdoor[file]; Object.keys(S.st.newdoor).forEach(function (mk) { for (var k = S.st.newdoor[mk] ? S.st.newdoor[mk].length - 1 : -1; k >= 0; k--) if (S.st.newdoor[mk] && S.st.newdoor[mk][k].target === NEWSLOTS[r.slot][0]) newDoorDrop(mk, k); }); }
    S.st.newmaps = newRooms().filter(function (q) { return q !== r; }); if (!S.st.newmaps.length) delete S.st.newmaps; delete CACHE[r.area];
  }
  function container(c) {
    if (CACHE[c]) return Promise.resolve(CACHE[c]);
    return FF4.file(S.g, 'data/' + c + '.lzs').then(function (d) {
      d = withNewRooms(c, d);
      var ents = FF4.entries(d), maps = ents.filter(function (e) { return /\.cn2$/i.test(e.name) && e.size > 4; }).map(function (e) {
        var m = FF4.mapCells(d, e.off, e.size); return m ? { name: e.name, e: e, m: m } : null; }).filter(Boolean);
      var seen = {}; maps = maps.filter(function (x) { if (seen[x.e.off]) return false; seen[x.e.off] = 1; return true; });
      var rank = function (n) { n = n.toLowerCase(); return /^(d?town|castle\d|d?castle\d|village)_/.test(n) ? 0 : ROOMS[n] ? 1 : 2; };
      maps.sort(function (a, b) { return rank(a.name) - rank(b.name); });
      CACHE[c] = { name: c, d: d, ents: ents, maps: maps, sheets: {} }; return CACHE[c];
    });
  }
  /* smaller pots: preview uses a copy of the place file with the pots shrunk */
  function potsOn() { return true; }    
  function optOn(k) { return !!(S.st.opts && S.st.opts[k]); }
  




  var GLOW = [0, 0.3, 0.55];
  function glowLevel() { var v = S.st.opts && S.st.opts.glow; return v === 2 ? 2 : v ? 1 : 0; }
  function glowConts() {
    var out = {}; if (!glowLevel() || !S.w) return [];
    var rev = {}; Object.keys(mapIndex()).forEach(function (c) { FF4_MAPINDEX[c].forEach(function (m) { var k = m.toLowerCase(); if (!rev[k]) rev[k] = c; }); });
    for (var mid = 0; mid < 628; mid++) if (S.w.treasures(mid).some(function (t) { return t.kind === 0; })) { var c = rev[S.w.mapFile(mid).toLowerCase()]; if (c) out[c] = 1; }
    Object.keys(S.st.newchest || {}).forEach(function (k) { (S.st.newchest[k] || []).forEach(function (n) { if (n.hidden && n.area) out[n.area] = 1; }); });
    return Object.keys(out);
  }
  function glowPlan(c, C, d, GP) {
    var a = GLOW[glowLevel()], CU = S.st.cuts = S.st.cuts || {}, had = !!CU[c], list = CU[c] = CU[c] || [], saved = list.slice(), out = [], done = 0, skip = 0, made = {};
    (GP ? GP.cuts : []).forEach(function (q) { if (list.indexOf(q) < 0) list.push(q); });
    try {
      C.maps.forEach(function (x) {
        var nm = x.name.toLowerCase(), he = C.ents.filter(function (q) { return q.name.toLowerCase() === nm.replace(/\.cn2$/, '_hit.cns'); })[0]; if (!he) return;
        var N = x.m.w * x.m.h, mids = S.w.byName[nm] || [], tr = []; for (var z = 0; z < mids.length && !tr.length; z++) tr = S.w.treasures(mids[z]);
        var nc = (S.st.newchest || {})[nm] || [], fam = famFor(C, x); if (!fam) return;
        var layers = Math.max(1, Math.floor(he.size / N));
        for (var i = 0; i < N; i++) {
          var hv = -1; for (var L = 0; L < layers; L++) { var b = d[he.off + L * N + i]; if (b >= 0x20 && b < 0x40) { hv = b; break; } } if (hv < 0) continue;
          var n = hv - 0x20, X = i % x.m.w, Y = Math.floor(i / x.m.w);
          var hidden = n < tr.length ? tr[n].kind === 0 : nc.some(function (q) { return q.hidden && q.x === X && q.y === Y; }); if (!hidden) continue;
          var o0 = x.e.off + 4 + i * 2, o1 = x.e.off + 4 + (N + i) * 2, v0 = d[o0] | (d[o0 + 1] << 8), v1 = d[o1] | (d[o1 + 1] << 8), t0 = v0 & 0x3FF, t1 = v1 & 0x3FF;
          if (!t0 || (t0 >> 8) > 1 || (t1 && (t1 >> 8) > 1) || !fam.banks[t0 >> 8] || (t1 && !fam.banks[t1 >> 8])) { skip++; continue; }
          var key = fam.fam + ':' + t0 + ':' + t1, v = made[key];
          if (v === undefined) {
            var parts = [{ ls: fam.banks[t0 >> 8], lt: t0 & 255, solid: 1 }]; if (t1) parts.push({ ls: fam.banks[t1 >> 8], lt: t1 & 255 }); parts.push({ glow: a });
            var before = list.length; v = cutSlot0(C, fam, t0, 0, parts); if (v !== null && list.length > before) out.push(list[list.length - 1]); else v = null; made[key] = v;
          }
          if (v === null) { skip++; continue; }
          var nv = (v0 & ~0x3FF) | v; d[o0] = nv & 255; d[o0 + 1] = nv >> 8;
          if (t1) { var n1 = v1 & ~0x3FF; d[o1] = n1 & 255; d[o1 + 1] = n1 >> 8; }
          done++;
        }
      });
    } finally { if (had) CU[c] = saved; else delete CU[c]; }
    return { cuts: out, done: done, skip: skip };
  }
  var INTRO_SLOT = 96;   /* the alternate Cecil intro keeps new-gear slot 96 for its hidden +100 Strength Dark Shield */
  function introGear() {
    if (!optOn('cecilIntro') || !S.w) return null;
    var D = new FF4ITEMS.Data(S.w.elf), st = D.equip(98).stats.slice(); st[0] = Math.min(127, st[0] + 100);
    var make = {}, item = {}; make[INTRO_SLOT] = 98; item[INTRO_SLOT] = { stats: st };
    return { make: make, item: item };
  }
  function setOpt(k, on) { S.st.opts = S.st.opts || {}; if (on) S.st.opts[k] = true; else delete S.st.opts[k]; save(); render(); }
  function potted(C) { if (!C.dp) { C.dp = C.d.slice(); FF4POTS.apply(C.name, C.dp); } return C.dp; }
  function setPots(on) {
    S.st.opts = S.st.opts || {}; if (on) S.st.opts.pots = true; else delete S.st.opts.pots; save();
    Object.keys(CACHE).forEach(function (k) { CACHE[k].sheets = {}; });
    if (on && !S.potsReady) FF4POTS.outline(S.g).then(function () { S.potsReady = true; Object.keys(CACHE).forEach(function (k) { CACHE[k].sheets = {}; }); render(); });
    render();
  }
  function sheet(C, name) {
    if (C.sheets[name] !== undefined) return C.sheets[name];
    var e = C.ents.filter(function (x) { return x.name.toLowerCase() === name; })[0];
    C.sheets[name] = e ? FF4.tim2(potsOn() && S.potsReady && FF4POTS.has(C.name) ? potted(C) : C.d, e.off) : null;
    if (C.sheets[name]) cutsInto(C, name, C.sheets[name]);
    return C.sheets[name];
  }
  /* decor cut-outs (see FF4POTS.cutMask): S.st.cuts[place] = [{bs, bt, fs, ft, ss, st, v}] = body sheet/tile, floor sheet/tile, the blank
     slot it goes in and that slot's map value. The preview draws them into the slot; the build writes them into the place's sheets. */
  function rawSheet(C, name) {
    C.raw = C.raw || {}; if (C.raw[name] !== undefined) return C.raw[name];
    var e = C.ents.filter(function (x) { return x.name.toLowerCase() === name; })[0];
    return (C.raw[name] = e ? FF4.tim2(potsOn() && S.potsReady && FF4POTS.has(C.name) ? potted(C) : C.d, e.off) : null);
  }
  function tileRgb(sh, t) { var K = sh.kRgb = sh.kRgb || {}; return K[t] || (K[t] = tileRgb0(sh, t)); }
  function tileRgb0(sh, t) { var per = sh.w / 32, out = []; for (var y = 0; y < 32; y++) for (var x = 0; x < 32; x++) { var o = ((Math.floor(t / per) * 32 + y) * sh.w + (t % per) * 32 + x) * 4; out.push([sh.rgba[o], sh.rgba[o + 1], sh.rgba[o + 2]]); } return out; }
  function cutsInto(C, name, sh) {
    ((S.st.cuts || {})[C.name] || []).forEach(function (c) {
      if (c.ss !== name) return;
      if (c.parts) { if (c.parts.length > 12) c.parts = FF4POTS.prune(function (nm, t) { return tileRgba(C, nm, t); }, c.parts);   /* an old save's overgrown piece */
        var pic = FF4POTS.compose(function (nm, t) { return tileRgba(C, nm, t); }, c.parts), per0 = sh.w / 32;
        for (var y0 = 0; y0 < 32; y0++) for (var x0 = 0; x0 < 32; x0++) { var i0 = y0 * 32 + x0, o9 = ((Math.floor(c.st / per0) * 32 + y0) * sh.w + (c.st % per0) * 32 + x0) * 4, q9 = pic[i0];
          sh.rgba[o9] = q9[0]; sh.rgba[o9 + 1] = q9[1]; sh.rgba[o9 + 2] = q9[2]; sh.rgba[o9 + 3] = q9[3]; }
        return; }
      var B = rawSheet(C, c.bs), F = rawSheet(C, c.fs); if (!B || !F) return;
      var b = tileRgb(B, c.bt), m = FF4POTS.cutMask(b, tileRgb(F, c.ft)), per = sh.w / 32;
      for (var y = 0; y < 32; y++) for (var x = 0; x < 32; x++) { var i = y * 32 + x, o = ((Math.floor(c.st / per) * 32 + y) * sh.w + (c.st % per) * 32 + x) * 4;
        if (m[i]) { sh.rgba[o] = b[i][0]; sh.rgba[o + 1] = b[i][1]; sh.rgba[o + 2] = b[i][2]; sh.rgba[o + 3] = 255; } else sh.rgba[o + 3] = 0; }
    });
  }
  /* a cut-out of body tile bv drawn on floor fv (map values of family fam): reuse one made before, or take a blank tile no map of this place
     uses (the body's own sheet first, then the other sheet; never the animation sheet). null = no room. */
  function tileRgba(C, name, t) { var sh = rawSheet(C, name); if (!sh) return null; var K = sh.kRgba = sh.kRgba || {}; return K[t] || (K[t] = tileRgba0(sh, t)); }
  function tileRgba0(sh, t) { var per = sh.w / 32, out = [];
    for (var y = 0; y < 32; y++) for (var x = 0; x < 32; x++) { var o = ((Math.floor(t / per) * 32 + y) * sh.w + (t % per) * 32 + x) * 4; out.push([sh.rgba[o], sh.rgba[o + 1], sh.rgba[o + 2], sh.rgba[o + 3]]); } return out; }
  /* what a top-layer value is made of, as compose() parts: one of our cut-outs, a free-placed square, or the game's own tile */
  function partsOf(C, fam, v) {
    v = v & 0x3FF; if (!v) return [];
    var c = ((S.st.cuts || {})[C.name] || []).filter(function (q) { return q.ss === fam.banks[v >> 8] && q.st === (v & 255); })[0];
    if (c) return c.parts ? c.parts.map(function (p) { return Object.assign({}, p); }) : [{ bs: c.bs, bt: c.bt, fs: c.fs, ft: c.ft }];
    return [{ ls: fam.banks[v >> 8], lt: v & 255 }];
  }
  /* a square made of parts, in a free slot (reused when the same parts were made before) */
  



  function groundPlan(c, C) {
    var list = (S.st.cuts || {})[c] || [], uses = {}, over = {}, out = [], left = 0, l0 = [];   /* l0: cut-out tiles a map uses on its bottom layer; they must be written too (v0.9.46) */
    if (/^wld_/i.test(c)) return { over: {}, cuts: list.filter(function (q) { return Object.keys(S.st.cells).some(function (k) { if (k.split('/')[0] !== c) return false; var ed = S.st.cells[k]; return Object.keys(ed).some(function (z) { return z.charAt(0) === '1' && (ed[z] & 0x3FF) === q.v; }); }); }), left: 0 };   /* world maps keep their top layer (a moved castle was checked in game that way) */
    C.maps.forEach(function (x) {
      var key = cellKey(c, x.name), ed = S.st.cells[key]; if (!ed) return;
      var nrG = newRoomOf(x.name), nmG = nrG ? nrG.tpl : x.name, pick = NAMES.pick[cellKey(c, nmG)] || (S.w && S.w.tileset ? S.w.tileset(nmG, c) : null), fam = FF4.sheetFor(C.ents, nmG, pick); if (!fam) return;
      Object.keys(ed).forEach(function (k) { if (k.charAt(0) !== '0') return; var s0 = ed[k] & 0x3FF, q0 = list.filter(function (z) { return z.ss === fam.banks[s0 >> 8] && z.st === (s0 & 255); })[0]; if (q0 && l0.indexOf(q0) < 0) l0.push(q0); });
      

      if (nrG && x.m && x.m.pl) [0, 1].forEach(function (pl) { var P = x.m.pl[pl]; for (var ci = 0; ci < P.length; ci++) { if (ed[pl + ',' + ci] !== undefined) continue; var sB = P[ci] & 0x3FF; if (!sB) continue;
        var qB = list.filter(function (z) { return z.ss === fam.banks[sB >> 8] && z.st === (sB & 255); })[0]; if (qB && l0.indexOf(qB) < 0) l0.push(qB); } });
      Object.keys(ed).forEach(function (k) { if (k.charAt(0) !== '1') return; var i = +k.split(',')[1], sv = ed[k] & 0x3FF, b = sv >> 8;
        var q = list.filter(function (z) { return z.ss === fam.banks[b] && z.st === (sv & 255); })[0]; if (!q) return;
        var g = ed['0,' + i] !== undefined ? ed['0,' + i] : x.m.pl[0][i], gt = g & 0x3FF;
        var gslot = list.some(function (z) { return z.ss === fam.banks[gt >> 8] && z.st === (gt & 255); });
        var id = fam.fam + ':' + sv; (uses[id] = uses[id] || { q: q, fam: fam, sv: sv, L: [] }).L.push({ key: key, i: i, g: g, gt: gt, o1: x.m.pl[1][i], ok: (x.m.pl[1][i] & 0x3FF) === 0 && !gslot && !!fam.banks[gt >> 8] }); });
    });
    var saved = list.slice();
    Object.keys(uses).forEach(function (id) {
      var U = uses[id], q = U.q, fam = U.fam, own = q.parts ? q.parts : [{ bs: q.bs, bt: q.bt, fs: q.fs, ft: q.ft }], byG = {}, stay = l0.indexOf(q) >= 0;
      U.L.forEach(function (u) { if (u.ok) (byG[u.gt] = byG[u.gt] || []).push(u); else stay = true; });
      




      var gKeys = Object.keys(byG); gKeys = gKeys.slice(1).concat(gKeys.slice(0, 1));
      gKeys.forEach(function (gt, n) { gt = +gt; n = n === gKeys.length - 1 ? 0 : n + 1;
        var parts = [{ ls: fam.banks[gt >> 8], lt: gt & 255, solid: 1 }].concat(own), v = null, ent = null;
        if (!stay && n === 0) { v = U.sv; ent = { parts: parts, ss: q.ss, st: q.st, v: q.v }; }
        else { var before = S.st.cuts[c].length; v = cutSlot0(C, fam, 0, 0, parts);
          if (v !== null) { ent = S.st.cuts[c].length > before ? S.st.cuts[c][S.st.cuts[c].length - 1] : S.st.cuts[c].filter(function (z) { return z.ss === fam.banks[v >> 8] && z.st === (v & 255); })[0] || null; if (!ent) v = null; } }
        if (v === null) { stay = true; left += byG[gt].length; return; }
        if (out.indexOf(ent) < 0) out.push(ent);
        byG[gt].forEach(function (u) { var o = over[u.key] = over[u.key] || {}; o['0,' + u.i] = (u.g & ~0x3FF) | v; o['1,' + u.i] = u.o1 & ~0x3FF; }); });
      if (stay) out.push(q);
    });
    if (S.st.cuts && S.st.cuts[c]) S.st.cuts[c] = saved;
    l0.forEach(function (q) { if (out.indexOf(q) < 0) out.push(q); });
    return { over: over, cuts: out, left: left, l0: l0.length };
  }
  function tidyCuts() { var CU = S.st && S.st.cuts; if (!CU) return; Object.keys(CU).forEach(function (c) { (CU[c] || []).forEach(function (q) { if (q.parts && (q.parts.length > 12 || q.parts.some(function (p) { return p.cs; }))) q.parts = FF4POTS.flat(q.parts); }); }); }
  function compSlot(C, fam, parts) {
    parts = FF4POTS.prune(function (nm, t) { return tileRgba(C, nm, t); }, parts);
    var list = ((S.st.cuts = S.st.cuts || {})[C.name] = S.st.cuts[C.name] || []), key = JSON.stringify(parts);
    var have = list.filter(function (c) { return c.parts && JSON.stringify(c.parts) === key; })[0];
    if (have) { var hb = fam.banks.indexOf(have.ss); if (hb >= 0) return hb * 256 + have.st; }
    return cutSlot(C, fam, 0, 0, parts);
  }
  


  function cutSlot(C, fam, bv, fv, parts) {
    var v = cutSlot0(C, fam, bv, fv, parts); if (v !== null) return v;
    var list = (S.st.cuts || {})[C.name] || [], live = {};
    C.maps.forEach(function (q) { curCells(C, q).pl.forEach(function (pl) { pl.forEach(function (c) { live[c & 0x3FF] = 1; }); }); });
    [S.clip, S.moveSel && S.moveSel.clip].forEach(function (cl) { if (cl && cl.pl) cl.pl.forEach(function (pl) { (pl || []).forEach(function (c) { if (c) live[c & 0x3FF] = 1; }); }); });
    var keep = list.filter(function (c) { var b = fam.banks.indexOf(c.ss); return b < 0 || live[b * 256 + c.st]; });
    if (keep.length === list.length) return null;
    S.st.cuts[C.name] = keep; C.sheets = {}; C.look = {};
    return cutSlot0(C, fam, bv, fv, parts);
  }
  function cutSlot0(C, fam, bv, fv, parts) {
    var list = ((S.st.cuts = S.st.cuts || {})[C.name] = S.st.cuts[C.name] || []), bs = fam.banks[bv >> 8], fs = fam.banks[fv >> 8];
    var have = parts ? null : list.filter(function (c) { return c.bs === bs && c.bt === (bv & 255) && c.fs === fs && c.ft === (fv & 255); })[0];
    if (have) { var hb = fam.banks.indexOf(have.ss); if (hb >= 0) return hb * 256 + have.st; }
    var used = {};
    C.maps.forEach(function (q) { var f2 = famFor(C, q); if (!f2 || f2.fam !== fam.fam) return; curCells(C, q).pl.forEach(function (pl) { pl.forEach(function (v) { used[v & 0x3FF] = 1; }); }); });
    list.forEach(function (c) { var b2 = fam.banks.indexOf(c.ss); if (b2 >= 0) used[b2 * 256 + c.st] = 1; });
    var order = [bv >> 8].concat([1, 0].filter(function (b) { return b !== bv >> 8; })), DEAD = typeof FF4_DEAD !== 'undefined' ? FF4_DEAD : {};
    for (var pass = 0; pass < 2; pass++) for (var k = 0; k < order.length; k++) {
      var bk = order[k], e = C.ents.filter(function (x) { return x.name.toLowerCase() === fam.banks[bk]; })[0]; if (!e) continue;
      var sh0 = FF4.tim2(C.d, e.off); if (!sh0) continue; var per = sh0.w / 32, nT = Math.min(256, per * (sh0.h / 32));
      for (var t = 1; t < nT; t++) {
        if (used[bk * 256 + t]) continue;
        if (pass === 1) { var dm = DEAD[fam.banks[bk]]; if (!dm || !(parseInt(dm.substr((t >> 3) * 2, 2), 16) >> (t & 7) & 1)) continue; }   /* second pass: art no map in the whole game uses */
        var o0 = (Math.floor(t / per) * 32 * sh0.w + (t % per) * 32) * 4, blank = true;
        for (var y = 0; y < 32 && blank && pass === 0; y++) for (var x = 0; x < 32; x++) { var o = ((Math.floor(t / per) * 32 + y) * sh0.w + (t % per) * 32 + x) * 4;
          if (sh0.rgba[o] !== sh0.rgba[o0] || sh0.rgba[o + 1] !== sh0.rgba[o0 + 1] || sh0.rgba[o + 2] !== sh0.rgba[o0 + 2] || sh0.rgba[o + 3] !== sh0.rgba[o0 + 3]) { blank = false; break; } }
        if (!blank) continue;
        list.push(parts ? { parts: parts, ss: fam.banks[bk], st: t, v: bk * 256 + t } : { bs: bs, bt: bv & 255, fs: fs, ft: fv & 255, ss: fam.banks[bk], st: t, v: bk * 256 + t });
        delete C.sheets[fam.banks[bk]]; C.look = {};
        return bk * 256 + t;
      }
    }
    return null;
  }
  /* turn a picked decor object into a real object: each body square becomes its cut-out on the top layer and the floor under it is left
     alone. Returns how many squares could not be cut (no room). */
  function asObject(C, fam, clip, o) {
    if (!o.fl || o.fl.length !== clip.w * clip.h || o.kind !== 'decor') return 0;
    var miss = 0;
    for (var k = 0; k < clip.w * clip.h; k++) {
      if (clip.pl[1][k] !== null && clip.pl[1][k] !== undefined) { clip.pl[0][k] = null; continue; }   /* a top-layer piece: the ground under it stays the map's own */
      var bv = clip.pl[0][k], fv = o.fl[k]; if (bv === null || bv === undefined || fv === null || fv === undefined) continue;
      fv = floorFor(C, fam, bv, fv); if (fv === null) continue;
      var sv = cutSlot(C, fam, bv, fv); if (sv === null) { miss++; continue; }
      clip.pl[1][k] = sv; clip.pl[0][k] = null;
    }
    return miss;
  }
  /* the floor square a decor piece was drawn on (null: nothing behind it matches, keep the square as it is) */
  function floorFor(C, fam, bv, fv) {
    {
      if (Array.isArray(fv)) {   /* the background that matches the most pixels of the body */
        var BS = rawSheet(C, fam.banks[bv >> 8]), bp = BS ? tileRgb(BS, bv & 255) : null, bestF = fv[0], bm = -1;
        if (bp) fv.forEach(function (cv) { var FS = rawSheet(C, fam.banks[cv >> 8]); if (!FS) return; var fp = tileRgb(FS, cv & 255), n = 0; for (var q = 0; q < 1024; q++) { var d3 = Math.abs(bp[q][0] - fp[q][0]) + Math.abs(bp[q][1] - fp[q][1]) + Math.abs(bp[q][2] - fp[q][2]); if (d3 <= 40) n++; if (d3 <= 6) n += 2; } if (n > bm) { bm = n; bestF = cv; } });
        fv = fv === null || Array.isArray(fv) ? bestF : fv; if (bm >= 0 && bm < 40) return null;   /* nothing behind it matches: keep the square as it is */
      }
      return fv;
    }
  }
  var WORLDS = { wld_map00: 'World map: Overworld', wld_map00s: 'World map: Overworld (later)', wld_map01: 'World map: Underworld', wld_map02: 'World map: The Moon' };
  

  var NOT_FF4 = ('CaiD CeodoreD EdgeD GilD GolD1 GolD2 GolD3 PalD1 PalD2 PalD3 PalD4 PorD RydiaD YangD adamant_forest adamant_isle_cave agart_cavity agart_mine ' +
    'baron_d_castle baron_d_town damcyan_d depths1_1 depths1_2 depths1_3 depths2_1 depths2_2 depths2_3 depths3_1 depths3_2 developer_room devil_load dwarven_minepath etc3 ' +
    'fabul_d learning_tower magic_ship mini_map mist_cliff mist_d_village mysidia4 mysidia5 rakka1 rakka2 rakka3 staff_roll ta_eblan_castle ta_eblan_d_castle ta_event1 ta_event2 ' +
    'ta_event3 ta_event4 ta_event5 ta_kaisou ta_luna ta_ship ta_sougen troia_d_castle troia_d_town troia_waterway true_moon1 true_moon2 true_moon3').split(' ').reduce(function (o, k) { o['CN_' + k] = 1; return o; }, {});
  function areas() { return Object.keys(S.g.table).filter(function (p) { return /^data\/CN_[^/]+\.lzs$/.test(p) && !/_(char|mon)\.lzs$/.test(p); }).map(function (p) { return p.slice(5, -4); }).filter(function (c) { return !NOT_FF4[c]; })
    .sort(function (a, b) { return areaName(a).localeCompare(areaName(b)); }).concat(Object.keys(WORLDS).filter(function (w) { return S.g.table['data/' + w + '.lzs']; })); }
  function cellKey(c, m) { return c + '/' + m; }
  function curCells(C, x) {   /* the map with this person's edits on top */
    var ed = S.st.cells[cellKey(C.name || S.area, x.name)] || {}, pl = x.m.pl.map(function (p) { return p.slice(); });
    if (potsOn() && S.potsReady) FF4POTS.mapEdits(C.name, x.name).forEach(function (q) { pl[q[0]][q[1]] = q[2] ? (pl[q[0]][q[1]] & 0xFC00) | q[2] : 0; });
    Object.keys(ed).forEach(function (k) { var a = k.split(','); pl[+a[0]][+a[1]] = ed[k]; });
    return { w: x.m.w, h: x.m.h, pl: pl };
  }
  /* v0.9.40 wall types (movement code at 0xDFA6C, see FORMATS.md). A map's walls file holds one byte per square for level 1, then the
     same again for level 2 when the map has one. The player is stopped by 1, 7, 0x50 and chests (0x20-0x3F); standing on a 2 moves him
     to level 2, on a 3 back to level 1; 4, 5, 0x10, 0x11, 0x12 are open squares the game treats specially. */
  var WALLT = [[0, 'Open', ''], [1, 'Wall', 'rgba(230,40,40,.45)'], [2, 'Stairs to level 2', 'rgba(40,200,90,.6)'], [3, 'Stairs back to level 1', 'rgba(20,150,160,.6)'],
    [5, 'Bridge', 'rgba(255,150,30,.55)'], [4, 'Waterfall', 'rgba(170,90,255,.55)'], [0x10, 'Shallow water', 'rgba(60,140,255,.45)'], [0x11, 'Tall grass', 'rgba(150,220,60,.5)'], [0x12, 'Gate or steps', 'rgba(255,230,80,.5)']];
  function wallIsBlock(v) { return v === 1 || v === 7 || v === 0x50; }
  function wallName(v) { var t = WALLT.filter(function (q) { return q[0] === v; })[0]; return t ? t[1].toLowerCase() : wallIsBlock(v) ? 'wall' : v >= 0x20 && v < 0x40 ? 'chest or hidden item' : (v & 0xC0) === 0x40 ? 'exit or door' : 'special ' + v; }
  function wallColor(v) { var t = WALLT.filter(function (q) { return q[0] === v; })[0]; return t ? t[2] : wallIsBlock(v) ? 'rgba(230,40,40,.45)' : ''; }
  function wallLayers(C, x) { var e = C.ents.filter(function (q) { return q.name.toLowerCase() === x.name.toLowerCase().replace(/\.cn2$/, '_hit.cns'); })[0], N = x.m.w * x.m.h; return e && N && e.size % N === 0 ? e.size / N : e ? 1 : 0; }
  /* the old Walls tool only flipped the lowest bit, which turned a bridge (5) into a waterfall square (4) and tall grass (0x11) into water
     (0x10). Both were open before and after, so those edits are simply taken back. */
  function wallRepair(C, x, key) { var eh = S.st.hit[key]; if (!eh) return; var e = C.ents.filter(function (q) { return q.name.toLowerCase() === x.name.toLowerCase().replace(/\.cn2$/, '_hit.cns'); })[0]; if (!e) return;
    Object.keys(eh).forEach(function (i) { var o = C.d[e.off + +i]; if ((o === 5 && eh[i] === 4) || (o === 0x11 && eh[i] === 0x10)) delete eh[i]; }); }
  function hitOf(C, x) {
    wallRepair(C, x, cellKey(S.area, x.name));
    var e = C.ents.filter(function (q) { return q.name.toLowerCase() === x.name.toLowerCase().replace(/\.cn2$/, '_hit.cns'); })[0];
    if (!e) return null; var base = FF4.hitLayer(C.d, e.off, e.size, x.m.w, x.m.h); if (!base) return null;
    var out = Array.prototype.slice.call(base), ed = S.st.hit[cellKey(S.area, x.name)] || {};
    Object.keys(ed).forEach(function (i) { out[+i] = ed[i]; });
    return out;
  }
  /* tile sheets: the game's own table (map list field -> area set), read from the program once it is loaded (Nov 9: Mist village,
     Cid's trial town, the Falcon decks and ~80 other maps were drawn with the first sheet set of their place before this) */
  function famFor(C, x) { var nr = newRoomOf(x.name), nm = nr ? nr.tpl : x.name, pick = NAMES.pick[cellKey(S.area, nm)] || (S.w && S.w.tileset ? S.w.tileset(nm, C.name || S.area) : null); return FF4.sheetFor(C.ents, nm, pick); }
  var PLACE_GROUPS = [['world', 'World maps'], ['town', 'Towns and villages'], ['castle', 'Castles'], ['cave', 'Caves and dungeons'], ['tower', 'Towers'], ['ship', 'Airships'], ['moon', 'The Moon'], ['ruins', 'Lunar Ruins'], ['other', 'Other']];
  var AREA_GROUP = {
    town: 'baron_town mist_village kaipo agart_village mysidia1 mysidia2 mysidia3 mythril_village tomra_village troia_town kokkols_forge',
    castle: 'baron_castle1 baron_castle2 damcyan fabul1 fabul2 troia_castle1 troia_castle2 eblan_castle dwarven1 dwarven2 new_developer_room',
    cave: 'mist_cave antlion_cave cave_ordeals mount_ordeals mount_hobs cave_eblan sylphs lodestone sealed_cave feymarch passage_eidolons ancient_waterway under_waterway chocobo etc1 new_entrance',
    tower: 'zot tower_babil1 tower_babil2 giant_babil giant_babil2',
    ship: 'falcon falcon2 falcon3 redwing redwing2 enter_plz bga_op',
    moon: 'crystal_palace lunar_tunnel lunar_subterrane1 lunar_subterrane1_2 lunar_subterrane2 lunar_subterrane3 lunar_subterrane4 lunar_subterrane5 lair_father etc2' };
  var AREA_GROUP_OF = {}; Object.keys(AREA_GROUP).forEach(function (g) { AREA_GROUP[g].split(' ').forEach(function (k) { AREA_GROUP_OF['CN_' + k] = g; }); });
  function areaGroup(c) { if (/^wld_map/.test(c)) return 'world'; if (AREA_GROUP_OF[c]) return AREA_GROUP_OF[c]; return /^Lunar Ruins/.test(areaName(c)) ? 'ruins' : 'other'; }
  function mapsView() {
    var wrap = h('div', { class: 'stack' });
    var list = areas(); if (!S.area || list.indexOf(S.area) < 0) S.area = list.filter(function (c) { return c === 'CN_baron_town'; })[0] || list[0];
     
    S.agroup = null;   /* the group chips gave way to the grouped Place list (workspace layout) */
    if (S.agroup && !list.some(function (c) { return areaGroup(c) === S.agroup; })) S.agroup = null;
    var shown = S.agroup ? list.filter(function (c) { return areaGroup(c) === S.agroup; }) : list;
    if (shown.indexOf(S.area) < 0) S.area = shown[0];
    var asel = h('select', { 'aria-label': 'Place', onchange: function () { S.area = asel.value; S.map = null; render(); } });
    PLACE_GROUPS.forEach(function (g) {
      var mine = shown.filter(function (c) { return areaGroup(c) === g[0]; }).sort(function (p, q) { return areaName(p).localeCompare(areaName(q)); }); if (!mine.length) return;
      var og = S.agroup ? asel : h('optgroup', { label: g[1] });
      mine.forEach(function (c) { var o = h('option', { value: c, text: areaName(c) }); if (c === S.area) o.selected = true; og.appendChild(o); });
      if (og !== asel) asel.appendChild(og);
    });
    var gbar = h('div', { class: 'bar placegroups', role: 'group', 'aria-label': 'Show places of one kind' },
      [[null, 'All']].concat(PLACE_GROUPS).filter(function (g) { return !g[0] || list.some(function (c) { return areaGroup(c) === g[0]; }); }).map(function (g) {
        var n = g[0] ? list.filter(function (c) { return areaGroup(c) === g[0]; }).length : list.length;
        return h('button', { type: 'button', class: 'small' + ((S.agroup || null) === g[0] ? '' : ' ghost'), 'aria-pressed': (S.agroup || null) === g[0] ? 'true' : 'false', onclick: function () { S.agroup = g[0]; S.map = null; render(); } }, g[1] + ' (' + n + ')');
      }));
    var msel = h('select', { class: 'roomsel', 'aria-label': 'Map in this place', onchange: function () { S.map = msel.value; render(); } }), canvasBox = h('div', { class: 'mapbox' });    
    var info = h('p', { class: 'note mapinfo', text: '' });
    var palBox = h('div', { class: 'palbox' });
    /* workspace (layout B): top bar, tool strip | map | palette, status bar */
    var ZL = { 1: '50%', 2: '100%', 3: '150%', 4: '200%' };
    function zoomTo(z) { S.zoom = Math.max(1, Math.min(4, z)); render(); }
    var edbar = h('div', { class: 'edbar' },
      h('span', { class: 'edtitle' }, 'Maps'),
      h('label', { class: 'edsel' }, h('span', { class: 'sr' }, 'Place'), asel), h('span', { class: 'edsep', 'aria-hidden': 'true' }, '›'), h('label', { class: 'edsel' }, h('span', { class: 'sr' }, 'Map'), msel),
      h('div', { class: 'seg', role: 'group', 'aria-label': 'What clicking does' }, [['look', 'Look'], ['paint', 'Paint'], ['walls', 'Walls']].map(function (md) {
        return h('button', { type: 'button', class: S.mode === md[0] ? 'on' : '', 'aria-pressed': S.mode === md[0] ? 'true' : 'false', title: md[0] === 'look' ? 'Look around, click people, chests and doors' : md[0] === 'paint' ? 'Paint tiles, homes and decor' : 'Change where people can walk', onclick: function () { S.mode = md[0]; render(); } }, md[1]); })),
      h('button', { type: 'button', class: 'small evbtn' + (S.evMenu || S.adding ? ' on' : ''), title: 'Add an event: a new person, someone who joins your party, gifts…', 'aria-pressed': S.evMenu ? 'true' : 'false',
        onclick: function () { S.evMenu = !S.evMenu; S.adding = false; S.mode = 'look'; S.npc = null; S.chest = null; S.door = null; render(); } }, '✨ Event'),
      isWorldArea() ? null : h('button', { type: 'button', class: 'small' + (S.newRoomUI ? ' on' : ' ghost'), title: 'Make a new indoor room of any size, starting as a copy of this one', 'aria-pressed': S.newRoomUI ? 'true' : 'false',
        onclick: function () { S.newRoomUI = !S.newRoomUI; render(); } }, '＋ New room'),
      h('span', { class: 'edgrow' }),
      h('button', { type: 'button', class: 'small ghost edic', title: 'Undo (Ctrl+Z)', 'aria-label': 'Undo', onclick: function () { var u = $('#kitUndo'); if (u) u.click(); } }, ico('undo')),
      h('button', { type: 'button', class: 'small ghost edic', title: 'Redo (Ctrl+Y)', 'aria-label': 'Redo', onclick: function () { var r2 = $('#kitRedo'); if (r2) r2.click(); } }, ico('redo')),
      revertButtons());
    var floatBar = h('div', { class: 'mapfloat' },
      h('div', { class: 'seg', role: 'group', 'aria-label': 'Zoom' },
        h('button', { type: 'button', title: 'Smaller', 'aria-label': 'Smaller', disabled: S.zoom <= 1 ? true : null, onclick: function () { zoomTo(S.zoom - 1); } }, '−'),
        h('span', { class: 'segval' }, ZL[S.zoom] || '100%'),
        h('button', { type: 'button', title: 'Bigger', 'aria-label': 'Bigger', disabled: S.zoom >= 4 ? true : null, onclick: function () { zoomTo(S.zoom + 1); } }, '+')),
      mapToggles());
    var status = h('div', { class: 'edstatus' }, h('span', { class: 'note maphover', 'aria-live': 'off' }), toolHint(), info);
    wrap.appendChild(h('section', { class: 'card mapws' + (S.mode === 'look' ? ' nostrip' : '') }, h('h3', { class: 'sr' }, 'Maps'), edbar, S.newRoomUI && !isWorldArea() ? newRoomPanel() : null,
      h('div', { class: 'ws' }, toolStrip(), h('div', { class: 'wsmap' }, canvasBox, floatBar), palBox), status));
    container(S.area).then(function (C) {
      if (!C.maps.length) { canvasBox.textContent = 'No maps in this place.'; return; }
      if (S.wantMap) { var wm = C.maps.filter(function (x) { return x.name.toLowerCase() === S.wantMap.toLowerCase(); })[0]; S.wantMap = null; if (wm && S.map !== wm.name) { S.map = wm.name; render(); return; } }
      if (!S.map || !C.maps.some(function (x) { return x.name === S.map; })) S.map = C.maps[0].name;
      C.maps.forEach(function (x) { var ed = S.st.cells[cellKey(S.area, x.name)] || S.st.hit[cellKey(S.area, x.name)];
        var o = h('option', { value: x.name, 'data-map': x.name, text: mapName(S.area, x.name) + (ed ? ' ✎ (changed)' : '') }); if (x.name === S.map) o.selected = true; msel.appendChild(o); });
      if (C.maps.length < 2) msel.disabled = true;
      drawCurrent(C, canvasBox, info, palBox);
    }).catch(function (e) { canvasBox.textContent = 'Couldn’t open this place: ' + e.message; });
    return wrap;
  }
  


  var TOOLS = [['pencil', 'Pencil (P)'], ['rect', 'Rectangle (R)'], ['fill', 'Fill (F)'], ['pick', 'Pick tile (I)'], ['copy', 'Copy area (C)'], ['paste', 'Paste (V)'], ['lift', 'Pick up a piece (L)'], ['erase', 'Erase decor (E)'], ['move', 'Move area (M)']];
  var SEEDS = { townroom_baron_02: [[9, 3, 11, 4, 1, [16, 0, 79, 63]]], townroom_baron_01: [[5, 3, 10, 6, 1, [0, 13, 191, 127]]], townroom_baron_04: [[2, 2, 2, 3, 1, [0, 0, 31, 42]], [11, 2, 11, 3]] };   /* map: boxes [x0, y0, x1, y1, only the biggest part, pixel crop inside the box] of wall things to list as single things */
  /* v0.9.58: is a decor picture one whole piece? rgba W x H drawn at (ox, oy) inside a w x h grid of sq-pixel squares.
     No: bits that don't touch the main piece (> 3%), see-through holes inside it (> 4%), or a square of its box left (almost) empty. */
  function solidPic(rgba, W, H, ox, oy, sq, w, h) {
    var N = W * H, n = 0, p; for (p = 0; p < N; p++) if (rgba[p * 4 + 3]) n++; if (n < 60) return false;
    var cl = new Int32Array(N), nc = 0, big = 0;
    for (var s = 0; s < N; s++) { if (cl[s] || !rgba[s * 4 + 3]) continue; nc++; var c = 0, q = [s]; cl[s] = nc;
      while (q.length) { var v = q.pop(), x = v % W, y = (v / W) | 0; c++;
        for (var dy = -1; dy <= 1; dy++) for (var dx = -1; dx <= 1; dx++) { var X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= W || Y >= H) continue; var u = Y * W + X; if (cl[u] || !rgba[u * 4 + 3]) continue; cl[u] = nc; q.push(u); } }
      if (c > big) big = c; }
    if (big < n * 0.97) return false;
    var out = new Uint8Array(N), st = [], holes = 0;
    for (var e = 0; e < W; e++) st.push(e, (H - 1) * W + e); for (var e2 = 0; e2 < H; e2++) st.push(e2 * W, e2 * W + W - 1);
    while (st.length) { var t = st.pop(); if (out[t] || rgba[t * 4 + 3]) continue; out[t] = 1; var tx = t % W, ty = (t / W) | 0; if (tx > 0) st.push(t - 1); if (tx < W - 1) st.push(t + 1); if (ty > 0) st.push(t - W); if (ty < H - 1) st.push(t + W); }
    for (p = 0; p < N; p++) if (!rgba[p * 4 + 3] && !out[p]) holes++; if (holes > n * 0.04) return false;
    if (w * h > 1) { var cnt = new Array(w * h).fill(0);
      for (p = 0; p < N; p++) if (rgba[p * 4 + 3]) { var gx = Math.floor((p % W + ox) / sq), gy = Math.floor(((p / W) | 0) + oy) / sq | 0; if (gx >= 0 && gy >= 0 && gx < w && gy < h) cnt[gy * w + gx]++; }
      /* a nearly empty square is a gap when its row and its column both hold a well-filled square (a tip on an end row is fine) */
      var full = function (k) { return cnt[k] >= sq * sq * 0.3; };
      for (var gy2 = 0; gy2 < h; gy2++) for (var gx2 = 0; gx2 < w; gx2++) { if (cnt[gy2 * w + gx2] >= sq * sq * 0.08) continue; var rowF = false, colF = false;
        for (var i2 = 0; i2 < w; i2++) if (full(gy2 * w + i2)) rowF = true; for (var j2 = 0; j2 < h; j2++) if (full(j2 * w + gx2)) colF = true;
        if (rowF && colF) return false; } }
    return true;
  }
  var DEFHIDE = { f2usy6: 1, '14cu5cs': 1, ffrwqq: 1 };   /* list entries that are no single thing (by picture signature) */
  var PAINTONLY = { pick: 1, copy: 1, paste: 1, move: 1, lift: 1, erase: 1 };
  


  var WORLD_OBJS = { wld_map00: 1, wld_map00s: 1, wld_map01: 1, wld_map02: 1 };
  function drawWorldObjs(C, cvs, CS) {
    var L = wPics();
    if (!L) return;
    var g = cvs.getContext('2d'), k = CS / 32, tmp = {};
    g.imageSmoothingEnabled = false;
    L.forEach(function (r) {
      var sh = sheet(C, r[0] + '.tm2'); if (!sh) return;
      if (!tmp[r[0]]) { var c = document.createElement('canvas'); c.width = sh.w; c.height = sh.h; c.getContext('2d').putImageData(new ImageData(sh.rgba, sh.w, sh.h), 0, 0); tmp[r[0]] = c; }
      var w = r[5] - r[3], hh = r[6] - r[4];
      g.drawImage(tmp[r[0]], r[3], r[4], w, hh, Math.round(r[1] * k), Math.round((r[2] + 32 - hh) * k), Math.round(w * k), Math.round(hh * k));
    });
  }
  function isWorldArea() { return /^wld_map/.test(S.area || ''); }
  


  function worldNo() { return /^wld_map0[0-9]/.test(S.area || '') ? (+S.area.charAt(8) || 0) : -1; }
  var PIC_GROUP = { wld_map00: 0, wld_map00s: 2, wld_map01: 3, wld_map02: 4 };
  function wPics() {
    if (!S.w || !S.w.worldPics || PIC_GROUP[S.area] === undefined) return null;
    var wo = S.st.wobj || {};
    return S.w.worldPics().filter(function (p) { return p.group === PIC_GROUP[S.area]; }).map(function (p) { var o = wo[p.off] || [p.x, p.y]; return [p.sheet, o[0], o[1], p.sx0, p.sy0, p.sx1, p.sy1]; });
  }
  function wEnts() {   /* current ways in on this world map */
    var wn = worldNo(); if (wn < 0 || !S.w || !S.w.entrances) return [];
    var we = S.st.went || {};
    return S.w.entrances().filter(function (e) { return e.world === wn; }).map(function (e) { var o = we[e.off]; return o ? Object.assign({}, e, { x: o[0], y: o[1] }) : e; });
  }
  function entAt(cx, cy) { var L = wEnts(); for (var k = 0; k < L.length; k++) { var e = L[k]; if (cx >= e.x && cx < e.x + e.w && cy >= e.y && cy < e.y + e.h && e.list < 3) return e; } return null; }
  function moveWorldPlaces(sel, dx, dy) {
    var wn = worldNo(), out = { ents: [], pics: 0, exits: 0 }; if (wn < 0 || !S.w || !S.w.entrances) return out;
    var inS = function (X, Y) { return X >= sel.x && X < sel.x + sel.w && Y >= sel.y && Y < sel.y + sel.h; };
    var cl = function (v) { return Math.max(1, Math.min(255, v)); };
    S.st.went = S.st.went || {}; S.st.wobj = S.st.wobj || {}; S.st.wlab = S.st.wlab || {};
    var all = wEnts(), moved = all.filter(function (e) { return inS(e.x, e.y); }), stay = all.filter(function (e) { return !inS(e.x, e.y); });
    var near = function (L, X, Y) { return L.some(function (e) { return X >= e.x - 1 && X <= e.x + e.w && Y >= e.y - 1 && Y <= e.y + e.h; }); };
    moved.forEach(function (e) {
      var nx = cl(e.x + dx), ny = cl(e.y + dy), o = S.w.entrances().filter(function (q) { return q.off === e.off; })[0];
      if (nx === o.x && ny === o.y) delete S.st.went[e.off]; else S.st.went[e.off] = [nx, ny];
      if (e.list < 3 && out.ents.indexOf(e.map) < 0) out.ents.push(e.map);
    });
    /* the way back out: a world exit inside the area, or right next to a way in that moved (and not next to one that stayed) */
    var exitFrom = {};
    S.w.worldExits().forEach(function (x) {
      if (x.world !== wn) return;
      var cur = S.st.door[x.id] || { target: x.target, x: x.x, y: x.y };
      if (cur.target !== x.target) return;
      if (!(inS(cur.x, cur.y) || (near(moved, cur.x, cur.y) && !near(stay, cur.x, cur.y)))) return;
      exitFrom[cur.x + ',' + cur.y] = 1;
      var n = { target: x.target, x: cl(cur.x + dx), y: cl(cur.y + dy) };
      if (n.x === x.x && n.y === x.y) delete S.st.door[x.id]; else S.st.door[x.id] = n;
      out.exits++;
    });
    /* story warps that put you on the same square as a moved exit (leaving Baron Castle at the start of the game) or inside the area */
    S.st.wwarp = S.st.wwarp || {};
    if (S.w.worldWarps) S.w.worldWarps().forEach(function (wp) {
      var c = S.st.wwarp[wp.id] || [wp.x, wp.y];
      /* the airship parks a few squares from its castle: take it along when it's within 3 of a moved way in and not of one that stayed */
      var dist = function (L) { var b = 99; L.forEach(function (e) { var ddx = Math.max(e.x - c[0], 0, c[0] - (e.x + e.w - 1)), ddy = Math.max(e.y - c[1], 0, c[1] - (e.y + e.h - 1)); b = Math.min(b, Math.max(ddx, ddy)); }); return b; };
      if (!exitFrom[c[0] + ',' + c[1]] && !inS(c[0], c[1]) && !(wp.ship && dist(moved) <= 3 && dist(moved) < dist(stay))) return;
      var n = [cl(c[0] + dx), cl(c[1] + dy)]; if (n[0] === wp.x && n[1] === wp.y) delete S.st.wwarp[wp.id]; else S.st.wwarp[wp.id] = n;
    });
    /* castle and tower pictures whose middle is in the area (every group of this world, so each story version follows) */
    S.w.worldPics().forEach(function (p) {
      if (p.world !== wn) return;
      var c = S.st.wobj[p.off] || [p.x, p.y], hh = p.sy1 - p.sy0, mx = Math.floor((c[0] + (p.sx1 - p.sx0) / 2) / 32), my = Math.floor((c[1] + 32 - hh / 2) / 32);
      if (!inS(mx, my)) return;
      var n = [c[0] + 32 * dx, c[1] + 32 * dy];
      if (n[0] === p.x && n[1] === p.y) delete S.st.wobj[p.off]; else S.st.wobj[p.off] = n;
      if (p.group === PIC_GROUP[S.area]) out.pics++;
    });
    if (wn === 0) S.w.worldLabels().forEach(function (l) {
      var c = S.st.wlab[l.off] || [l.x, l.y]; if (!inS(c[0], c[1])) return;
      var n = [cl(c[0] + dx), cl(c[1] + dy)]; if (n[0] === l.x && n[1] === l.y) delete S.st.wlab[l.off]; else S.st.wlab[l.off] = n;
    });
    return out;
  }
  /* world map terrain kinds = the tileset's flag00.bin (one byte per tile, 3 sets of 256). Names from the tiles in each group
     (checked by eye on Overworld, Underworld and Moon tile sheets, Nov 9 2026) */
  var TERRAIN = {
    earth: { 0: 'Grass', 1: 'Forest', 2: 'Desert', 3: 'Ponds and shore', 4: 'Foothills', 5: 'Towns and castles', 6: 'Caves', 7: 'Mountains', 8: 'Rivers and lakes', 10: 'Reefs', 11: 'Woods and bridges', 12: 'Sea and waterfalls' },
    under: { 0: 'Ground', 5: 'Towns and castles', 6: 'Caves', 7: 'Mountains', 11: 'Rocky ground', 12: 'Lava', 14: 'Dark rock' },
    luna: { 0: 'Ground', 6: 'Caves', 7: 'Mountains', 11: 'Craters', 12: 'Cliffs', 14: 'Blue rock', 15: 'Stairs' } };
  function terrainName(mapName, f) { var w = /^wm_(earth|under|luna)/i.exec(mapName || ''), t = w ? TERRAIN[w[1].toLowerCase()] : null; return t && t[f] ? t[f] : 'Kind ' + f; }
  function savePng() { var cv0 = document.querySelector('.mapcv'); if (!cv0) return; var cv = cv0, ob = document.querySelector('.mapobj');
    if (ob) { cv = document.createElement('canvas'); cv.width = cv0.width; cv.height = cv0.height; var g = cv.getContext('2d'); g.drawImage(cv0, 0, 0); g.drawImage(ob, 0, 0); }
    cv.toBlob(function (b) { var a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = (areaName(S.area) + ' - ' + mapName(S.area, S.map || '')).replace(/[^\w .()-]+/g, '') + '.png'; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000); }); }
  document.addEventListener('keydown', function (e) {
    if (wzNow() !== 'maps' || S.mode === 'look' || e.ctrlKey || e.metaKey || e.altKey) return;
    var t = e.target, tag = t && t.tagName; if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (t && t.isContentEditable)) return;
    var k = e.key.toLowerCase(), tool = { p: 'pencil', b: 'pencil', r: 'rect', f: 'fill', i: 'pick', c: 'copy', v: 'paste', m: 'move', l: 'lift', e: 'erase' }[k];
    if (tool && (S.mode === 'paint' || !PAINTONLY[tool])) { if (tool === 'paste' && !S.clip) return; e.preventDefault(); S.tool = tool; render(); return; }
    if (S.mode === 'paint' && (k === '1' || k === '2' || k === '3')) { e.preventDefault(); S.bsize = +k; render(); }
    if (k === 'escape' && S.moveSel) { e.preventDefault(); S.moveSel = null; render(); }
  });
  function toolPrep() {
    S.tool = S.tool || 'pencil';
    if (potsOn() && !S.potsReady && !S.potsLoading) { S.potsLoading = true; FF4POTS.outline(S.g).then(function () { S.potsReady = true; Object.keys(CACHE).forEach(function (k) { CACHE[k].sheets = {}; }); render(); }); }
    if (S.mode !== 'paint' && PAINTONLY[S.tool]) S.tool = 'pencil';
    if (S.tool === 'paste' && !S.clip) S.tool = 'pencil';
  }
  /* the tool strip beside the map: one button per tool (key in the hint), brush sizes under the pencil */
  function toolStrip() {
    toolPrep();
    if (S.mode === 'look') return h('div', { class: 'vtools', hidden: true });
    var WORDS = { pencil: 'Pencil', rect: 'Box', fill: 'Fill', pick: 'Pick tile', copy: 'Copy', paste: 'Paste', lift: 'Pick up', erase: 'Erase', move: 'Move area' };    
    var KEYS = { pencil: 'P', rect: 'R', fill: 'F', pick: 'I', copy: 'C', paste: 'V', lift: 'L', erase: 'E', move: 'M' };
    return h('div', { class: 'vtools', role: 'toolbar', 'aria-orientation': 'vertical', 'aria-label': 'Drawing tools' },
      TOOLS.filter(function (t) { return S.mode === 'paint' || !PAINTONLY[t[0]]; }).map(function (t) {
        var off = t[0] === 'paste' && !S.clip;
        return h('button', { type: 'button', class: 'vt' + (S.tool === t[0] ? ' on' : ''), 'aria-pressed': S.tool === t[0] ? 'true' : 'false', 'aria-label': t[1], disabled: off ? true : null,
          title: off ? 'Paste (V): copy an area first' : t[1], onclick: function () { S.tool = t[0]; S.moveSel = null; render(); } }, ico(t[0]), h('span', { class: 'vl' }, WORDS[t[0]]), h('span', { class: 'vk' }, KEYS[t[0]]));
      }),
      S.mode === 'paint' && S.tool === 'pencil' ? [h('span', { class: 'vsep' })].concat([1, 2, 3].map(function (n) {
        return h('button', { type: 'button', class: 'vt vb' + ((S.bsize || 1) === n ? ' on' : ''), 'aria-pressed': (S.bsize || 1) === n ? 'true' : 'false', title: 'Brush ' + n + ' × ' + n + ' squares (key ' + n + ')', onclick: function () { S.bsize = n; render(); } }, n + '×' + n); })) : null);
  }
  /* what the picked tool needs from you, shown in the status bar */
  function toolHint() {
    if (S.mode === 'paint' && S.tool === 'paste' && S.clip && S.clip.src && S.clip.src.kind === 'decor')
      return h('span', { class: 'note edhint' }, (S.free !== false) ? 'Free placement: the piece follows the mouse; click to set it down anywhere, even half a square against a wall. ' : 'Click where its top-left corner goes. ',
        h('button', { type: 'button', class: 'small' + ((S.free !== false) ? '' : ' ghost'), 'aria-pressed': (S.free !== false) ? 'true' : 'false', title: 'Place pieces by the pixel instead of by the square', onclick: function () { S.free = S.free === false; render(); } }, (S.free !== false) ? 'Free placement: on' : 'Free placement: off'));
    if (S.mode === 'paint' && S.tool === 'move') return h('span', { class: 'note edhint' }, S.moveSel ? 'Click where the top-left corner goes.' : (isWorldArea() ? 'Drag over the area to move. Towns, castles and caves go with it: the picture, the way in, and the spot you come back out on.' : 'Drag over the area to move (both layers, walls, doors, chests and people go with it).'),
      S.moveSel ? h('button', { type: 'button', class: 'small ghost', onclick: function () { S.moveSel = null; render(); } }, 'Cancel (Esc)') : null);
    return null;
  }
  /* switches that sit on the map: grid, people, every story version, save a picture */
  function mapToggles() {
    var ppl = h('input', { type: 'checkbox', 'aria-label': 'Show people' }); ppl.checked = S.people !== false; ppl.addEventListener('change', function () { S.people = ppl.checked; render(); });
    var grid = h('input', { type: 'checkbox', 'aria-label': 'Show grid' }); grid.checked = !!S.grid; grid.addEventListener('change', function () { S.grid = grid.checked; render(); });
    var allv = null;
    if (S.mode === 'paint' && isWorldArea()) { allv = h('input', { type: 'checkbox', 'aria-label': 'Paint every story version' }); allv.checked = S.allVers !== false; allv.addEventListener('change', function () { S.allVers = allv.checked; render(); }); }
    return [allv ? h('label', { class: 'chk', title: 'The world map has a copy for each part of the story. With this on, a square is painted on every copy where it looks the same as here, so story changes (like a new crater) stay.' }, allv, ' Every story version') : null,
      h('label', { class: 'chk' }, grid, ' Grid'), h('label', { class: 'chk' }, ppl, ' People'), h('button', { type: 'button', class: 'small ghost', title: 'Save this map as a picture', onclick: savePng }, 'Save picture')];
  }
  /* back to the game's own map: this map, or every map in this place (click twice to be sure) */
  function newRoomPanel() {
    var cur = S.map ? newRoomOf(S.map) : null, C = CACHE[S.area], x = C && S.map ? C.maps.filter(function (q) { return q.name === S.map; })[0] : null, left = 3 - newRooms().length;
    var box = h('section', { class: 'npctalk', 'aria-label': 'New room' });
    var close = h('button', { type: 'button', class: 'ghost small', onclick: function () { S.newRoomUI = false; render(); } }, 'Close');
    var how = 'To walk into it: open the map with the door you want, click that door in Look mode, choose “Change where it leads”, pick this room under ' + areaName(S.area) + ' and type the square to arrive on (hover a square here to read its number).';
    if (cur) {
      var nm = h('input', { type: 'text', value: cur.name, maxlength: 30, 'aria-label': 'Room name', style: 'width:14em' });
      nm.addEventListener('change', function () { cur.name = nm.value.trim() || cur.name; save(); render(); });
      var sure = false, del = h('button', { type: 'button', class: 'ghost small danger' }, 'Delete this room');
      del.addEventListener('click', function () { if (!sure) { sure = true; del.textContent = 'Click again to delete it and everything painted in it'; return; } newRoomDrop(cur); S.map = null; save(); render(); top('Deleted the new room.'); });
      box.appendChild(h('div', { class: 'npchead' }, h('div', null, h('h4', null, '★ New room'), h('p', { class: 'note', text: cur.w + ' by ' + cur.h + ' squares, started as a copy of ' + mapName(cur.area, cur.tpl) + '. Its doors lead where that room’s doors lead until you change them.' })), close));
      box.appendChild(h('div', { class: 'bar' }, h('span', null, 'Name '), nm, del));
      box.appendChild(h('p', { class: 'note', text: how }));
      box.appendChild(h('p', { class: 'note', text: 'Paint, Walls and Decor work here. For people, chests and hidden items press Event. Needs “Final Fantasy IV only” on to save. Not yet seen in the game.' }));
      return box;
    }
    var w0 = x ? x.m.w : 16, h0 = x ? x.m.h : 12;
    var ni = h('input', { type: 'text', value: 'New room ' + (4 - left), maxlength: 30, 'aria-label': 'Room name', style: 'width:14em' });
    var wi = h('input', { type: 'number', min: 6, max: 64, value: w0, 'aria-label': 'Width in squares', style: 'width:5em' }), hi = h('input', { type: 'number', min: 6, max: 64, value: h0, 'aria-label': 'Height in squares', style: 'width:5em' });
    var go = h('button', { type: 'button', class: 'small', disabled: left > 0 && x ? null : true, onclick: function () {
      var W = Math.max(6, Math.min(64, +wi.value || w0)), H = Math.max(6, Math.min(64, +hi.value || h0)), r = newRoomMake(S.area, S.map, W, H, ni.value.trim());
      if (!r) { top('All 3 new rooms are in use. Delete one first.', true); return; }
      S.wantMap = NEWSLOTS[r.slot][1]; S.map = null; save(); render(); top('Made “' + r.name + '”. It is in the map list of ' + areaName(S.area) + ', marked with a star.'); } }, 'Create room');
    box.appendChild(h('div', { class: 'npchead' }, h('div', null, h('h4', null, '＋ New room'), h('p', { class: 'note', text: (x ? 'Starts as a copy of ' + mapName(S.area, S.map) + ' (' + w0 + ' by ' + h0 + '), with its tiles, walls and doors. Make it smaller and it is cut; make it bigger and the extra squares are empty and blocked, ready to paint. ' : '') + (left > 0 ? left + ' of 3 new rooms left.' : 'All 3 new rooms are in use. Open one and delete it to make another.') })), close));
    box.appendChild(h('div', { class: 'bar' }, h('span', null, 'Name '), ni, h('span', null, ' Width '), wi, h('span', null, ' Height '), hi, go));
    box.appendChild(h('p', { class: 'note', text: 'The game has 3 spare map numbers that Final Fantasy IV never uses, so 3 new rooms fit. Needs “Final Fantasy IV only” on to save. Not yet seen in the game.' }));
    return box;
  }
  function revertButtons() {
    var key = cellKey(S.area, S.map), mine = !!(S.st.cells[key] || S.st.hit[key]);
    var place = Object.keys(S.st.cells).concat(Object.keys(S.st.hit)).filter(function (k) { return k.split('/')[0] === S.area; });
    var uniq = place.filter(function (k, i) { return place.indexOf(k) === i; });
    function twoClick(label, sure, done) {
      var b = h('button', { type: 'button', class: 'small ghost danger' }, label), t = null;
      b.addEventListener('click', function () {
        if (!t) { b.textContent = sure; t = setTimeout(function () { b.textContent = label; t = null; }, 4000); return; }
        clearTimeout(t); done();
      });
      return b;
    }
    return [mine ? twoClick('Return this map to the original', 'Click again to undo every change on this map', function () { delete S.st.cells[key]; delete S.st.hit[key]; if (S.st.newchest) delete S.st.newchest[String(S.map).toLowerCase()]; if (S.st.newdoor) delete S.st.newdoor[String(S.map).toLowerCase()]; syncChestHits(); save(); render(); top('This map is back to the way it is in the game.'); }) : null,
      uniq.length > 1 || (uniq.length === 1 && !mine) ? twoClick('Return every map in this place (' + uniq.length + ')', 'Click again to undo every map change in ' + areaName(S.area), function () { uniq.forEach(function (k) { delete S.st.cells[k]; delete S.st.hit[k]; if (S.st.newchest) delete S.st.newchest[k.split('/').slice(1).join('/').toLowerCase()]; if (S.st.newdoor) delete S.st.newdoor[k.split('/').slice(1).join('/').toLowerCase()]; }); syncChestHits(); save(); render(); top('Every map in ' + areaName(S.area) + ' is back to the way it is in the game.'); }) : null];
  }
  /* ---------- People and treasure on the maps ----------
     Read live from your ISO: the game's program file (people lists, treasure chests) and its event scripts (what people say).
     Pictures (fChara_###.tm2, mo_takarabako_#.tm2) and words come from your copy too. Nothing from the game is stored in this page. */
  var SPR = {}, CHARS = null;
  function worldReady() {
    if (S.w || !S.g) return !!S.w;
    if (!S.wLoading) { S.wLoading = FF4W.load(S.g).then(function (w) { S.w = w; S.wErr = null; render(); }, function (e) { S.wErr = e.message; render(); }); }
    return false;
  }
  function mapIds(mapFile) { return S.w ? (S.w.byName[mapFile.toLowerCase()] || []) : []; }
  var NEWBASE = function () { return S.g.text.raw.length; };
  function nextLine() { var n = NEWBASE(), ks = Object.keys(S.st.text).map(Number).filter(function (k) { return k >= n; }); return ks.length ? Math.max.apply(null, ks) + 1 : n; }
  function newLine(t) { var i = nextLine(); S.st.text[i] = t; return i; }
  function itemName(id) { if (id === 0xffff) return 'Gil'; var r = S.g.text.raw[3483 + id]; return r || S.st.text[3483 + id] !== undefined ? pretty(lineText(3483 + id)).replace(/\{90\}/g, '-') : 'Item ' + id; }
  var ITEMS = null;
  /* every item the game knows (also the bonus gear and any new gear made here), by the name it has now */
  function itemList() { ITEMS = []; var seen = {}, mk = S.st.make || {}; FF4ITEMS.ids().forEach(function (i) { if (FF4ITEMS.isSpare(i) && !mk[i]) return; var n = itemName(i); if (!n || n === 'None' || /^Item /.test(n) || seen[n]) return; seen[n] = 1; ITEMS.push([i, n]); }); ITEMS.sort(function (a, b) { return a[1] < b[1] ? -1 : 1; }); return ITEMS; }
  /* what a shop sells. All the shop lists share one block of the game, so a shop can sell more when others sell less. */
  function shopEditor(k) {
    var box = h('div', { class: 'shopedit' });
    if (!S.w) return box;
    var sh = S.w.shops()[k]; if (!sh) return box;
    S.st.shop = S.st.shop || {};
    var most = Math.max.apply(null, S.w.shops().map(function (x) { return x.items.length; })), cur = (S.st.shop[k] || sh.items).slice(), info = S.w.shopEdits(S.st.shop), free = info.free;
    function put(list) { if (JSON.stringify(list) === JSON.stringify(sh.items)) delete S.st.shop[k]; else S.st.shop[k] = list; save(); render(); }
    box.appendChild(h('b', { text: 'What they sell' }));
    cur.forEach(function (it, j) {
      box.appendChild(h('div', { class: 'bar' }, itemSelect(it, function (v) { var l = cur.slice(); l[j] = v; put(l); }, false, null, true),
        h('button', { type: 'button', class: 'ghost small', title: 'Stop selling this', 'aria-label': 'Stop selling this', onclick: function () { var l = cur.slice(); l.splice(j, 1); put(l); } }, '✕')));
    });
    var full = free <= 0 || cur.length >= most;
    box.appendChild(h('div', { class: 'bar' }, h('button', { type: 'button', class: 'small', disabled: full ? true : null, onclick: function () { var l = cur.slice(); l.push(cur[cur.length - 1] || 206); put(l); } }, '+ Sell one more thing'),
      S.st.shop[k] ? h('button', { type: 'button', class: 'ghost small', onclick: function () { put(sh.items); } }, 'Put it back') : null,
      h('small', { class: 'note', text: cur.length >= most ? 'That’s as many as the biggest shop in the game sells.' : free > 0 ? 'Room for ' + free + ' more across all shops.' : 'Swap in anything by picking it from a list. The game packs every shop’s list together, so to sell one more thing here, take something out of another shop first.' })));
    if (info.err) box.appendChild(h('p', { class: 'note bad', text: info.err }));
    return box;
  }
  function itemSelect(cur, onPick, withGil, none, forShop) {
    var sel = h('select', { 'aria-label': 'Item' });
    if (none) sel.appendChild(h('option', { value: '0' }, none));
    if (withGil) sel.appendChild(h('option', { value: '65535' }, 'Gil'));
    itemList().forEach(function (it) { if (forShop && it[0] === 255) return; sel.appendChild(h('option', { value: String(it[0]) }, it[1])); });
    sel.value = String(cur); sel.addEventListener('change', function () { onPick(+sel.value); });
    return sel;
  }
  /* the people on a map, with your edits applied */
  function peopleOn(mapFile) {
    if (!S.w) return [];
    var key = mapFile.toLowerCase(), base = (S.pcache = S.pcache || {})[key] || (S.pcache[key] = S.w.people(mapFile)), out = [];
    base.forEach(function (p) {
      var e = S.st.ppl[p.id] || {}, q = Object.assign({}, p, e, { orig: p });
      q.talk = p.lines.map(function (l) { return [l.flag, l.msg, l.svc]; });
      out.push(q);
    });
    (S.st.add[key] || []).forEach(function (a, i) { out.push(Object.assign({ id: 'new:' + key + ':' + i, isNew: true, src: 'new', talk: [] }, a)); });
    out.forEach(function (p, k) { p.k = k; });
    return out;
  }
  function charContainers() {
    if (CHARS) return CHARS;
    CHARS = Object.keys(S.g.table).filter(function (k) { return /^data\/CN_.*_char\.lzs$/i.test(k); }).map(function (k) { return k.replace(/^data\//, '').replace(/\.lzs$/i, ''); });
    return CHARS;
  }
  function spriteSheet(p) {
    var key = S.area + '/' + p.spr;
    if (SPR[key] !== undefined) return Promise.resolve(SPR[key]);
    var want = 'fchara_' + ('00' + p.spr).slice(-3) + '.tm2', order = [S.area + '_char', 'FPC'].concat(charContainers());
    function look(i) {
      if (i >= order.length) return Promise.resolve(null);
      return container(order[i]).then(function (C) { var e = C.ents.filter(function (q) { return q.name.toLowerCase() === want; })[0]; return e ? FF4.pic(C.d, e.off, e.size) : look(i + 1); }, function () { return look(i + 1); });
    }
    return look(0).then(function (sh) { return SPR[key] = sh; });
  }
  /* sprites you can pick for this place: the ones in its own character file, plus the party */
  function spriteChoices() {
    var k = S.area + '_char'; S.sprChoices = S.sprChoices || {};
    if (S.sprChoices[k]) return Promise.resolve(S.sprChoices[k]);
    return Promise.all([container(k).catch(function () { return { ents: [] }; }), container('FPC').catch(function () { return { ents: [] }; })]).then(function (r) {
      var lists = r.map(function (C) { var ids = []; C.ents.forEach(function (e) { var m = /^fchara_(\d{3})\.tm2$/i.exec(e.name); if (m && ids.indexOf(+m[1]) < 0) ids.push(+m[1]); }); return ids.sort(function (a, b) { return a - b; }); });
      /* this place's own townsfolk first, then the party */
      return S.sprChoices[k] = lists[0].concat(lists[1].filter(function (i) { return lists[0].indexOf(i) < 0; }));
    });
  }
  /* one standing frame: rows are facing down, up, left (right = left flipped); 32x32 each */
  function frameOf(sh, face) {
    var fw = Math.min(32, sh.w), fh = Math.min(32, sh.h), row = sh.h >= 96 ? [0, 1, 2, 2][face] || 0 : 0, flip = face === 3 && sh.h >= 96;
    var out = new Uint8ClampedArray(fw * fh * 4);
    for (var y = 0; y < fh; y++) for (var x = 0; x < fw; x++) {
      var sx = flip ? fw - 1 - x : x, s = ((row * fh + y) * sh.w + sx) * 4, d = (y * fw + x) * 4;
      out[d] = sh.rgba[s]; out[d + 1] = sh.rgba[s + 1]; out[d + 2] = sh.rgba[s + 2]; out[d + 3] = sh.rgba[s + 3];
    }
    return new ImageData(out, fw, fh);
  }
  function portrait(p, scale) {
    var cv = h('canvas', { class: 'npcpic', width: 32, height: 32, style: 'width:' + 32 * scale + 'px;height:' + 32 * scale + 'px' });
    spriteSheet(p).then(function (sh) { if (sh) cv.getContext('2d').putImageData(frameOf(sh, p.face === 3 ? 3 : 0), 0, 0); });
    return cv;
  }
  var CHEST = null;
  function chestPic() {
    if (CHEST) return CHEST;
    return CHEST = container('FPC').then(function (C) { var e = C.ents.filter(function (q) { return q.name.toLowerCase() === 'mo_takarabako_1.tm2'; })[0]; return e ? FF4.pic(C.d, e.off, e.size) : null; }).catch(function () { return null; });
  }
  function drawWorld(people, chests, cv, doors, cs) {
    var ctx = cv.getContext('2d'), CS = cs || FF4.CELL;
    function sel(x, y) { ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 3; ctx.strokeRect(x * CS + 1.5, y * CS + 1.5, CS - 3, CS - 3); }
    (doors || []).forEach(function (d) {
      var big = d.target !== -3, cx = d.cx * CS + 16, cy = d.cy * CS + 16, e = S.st.door[d.id];
      ctx.fillStyle = e ? 'rgba(255,170,40,.85)' : big ? 'rgba(40,140,255,.85)' : 'rgba(40,140,255,.35)';
      if (big) { ctx.beginPath(); ctx.arc(cx, cy, 8, 0, 7); ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillRect(cx - 2, cy - 5, 4, 10); }
      else ctx.fillRect(d.cx * CS + 12, d.cy * CS + 12, 8, 8);
      if (S.door === d.id) sel(d.cx, d.cy);
    });
    if (S.flash) { sel(S.flash[0], S.flash[1]); }
    chestPic().then(function (sh) {
      chests.forEach(function (t) {
        if (t.kind && sh) { var f = new ImageData(32, 32), s = sh.rgba; for (var y = 0; y < 32; y++) for (var x = 0; x < 32; x++) for (var c = 0; c < 4; c++) f.data[(y * 32 + x) * 4 + c] = s[(y * sh.w + x) * 4 + c];
          var tc = document.createElement('canvas'); tc.width = 32; tc.height = 32; tc.getContext('2d').putImageData(f, 0, 0); ctx.drawImage(tc, t.x * CS, t.y * CS); }
        else { ctx.fillStyle = 'rgba(255,215,64,.9)'; ctx.beginPath(); var cx = t.x * CS + 16, cy = t.y * CS + 16; ctx.moveTo(cx, cy - 9); ctx.lineTo(cx + 7, cy); ctx.lineTo(cx, cy + 9); ctx.lineTo(cx - 7, cy); ctx.closePath(); ctx.fill(); ctx.strokeStyle = 'rgba(0,0,0,.6)'; ctx.lineWidth = 1.5; ctx.stroke(); }
        if (S.chest === t.id) sel(t.x, t.y);
      });
    });
    people.forEach(function (p) { if (p.gone) return; spriteSheet(p).then(function (sh) {
      if (!sh) return; var f = frameOf(sh, p.face), t = document.createElement('canvas'); t.width = f.width; t.height = f.height; t.getContext('2d').putImageData(f, 0, 0);
      ctx.drawImage(t, p.x * CS + (CS - f.width) / 2, p.y * CS + CS - f.height);
      if (S.npc === p.id) sel(p.x, p.y);
    }); });
  }
  var WHEN = ['At the start', 'Later in the story', 'Later still', 'Near the end', 'At the very end'];
  function setPerson(p, ch, quiet) {
    if (p.isNew) { var L = S.st.add[p.id.split(':')[1]]; Object.assign(L[+p.id.split(':')[2]], ch); }
    else {
      var e = S.st.ppl[p.id] = Object.assign(S.st.ppl[p.id] || {}, ch), o = p.orig;
      Object.keys(e).forEach(function (k) { if (k !== 'gift' && o[k] === e[k]) delete e[k]; });
      if (e.gift && !e.gift.item && !e.gift.say && !e.gift.role) delete e.gift;
      if (!Object.keys(e).length) delete S.st.ppl[p.id];
    }
    if (!quiet) { save(); render(); }
  }
  /* story points a quest can wait for: the story switch the game turns on in that scene (found in event.lzs, Nov 9 2026) */
  var QUEST_GATES = [[0, 'Any time'], [126, 'Mist burns and you meet Rydia'], [251, 'Damcyan falls (Edward joins)'], [400, 'Arriving at Fabul'],
    [408, 'Kain takes Fabul’s Crystal'], [451, 'The Mysidia Elder sends you to Mt. Ordeals'], [549, 'Cecil becomes a Paladin'],
    [102, 'Meeting Yang in Baron (the Baron Key)'], [61, 'Cagnazzo defeated, Baron taken back'], [852, 'The Earth Crystal is recovered (Troia)'],
    [954, 'The Earth Crystal is handed to Golbez (Tower of Zot)'], [1150, 'Golbez takes the Dwarves’ Crystal'], [1053, 'Yang’s sacrifice (Tower of Babil)'],
    [1001, 'Edge fights Rubicante'], [2200, 'The Lunar Whale rises (Mysidia)'], [1450, 'Meeting FuSoYa on the moon'], [1113, 'The Giant of Babil is stopped']];
  function questList() { S.st.quest = S.st.quest || {}; return Object.keys(S.st.quest).map(function (k) { return [k, S.st.quest[k]]; }); }
  function questUsers(qid) {
    var out = [];
    Object.keys(S.st.ppl).forEach(function (id) { var g = S.st.ppl[id].gift; if (g && g.quest === qid) out.push(g.role); });
    Object.keys(S.st.add).forEach(function (k) { S.st.add[k].forEach(function (a) { if (a.gift && a.gift.quest === qid) out.push(a.gift.role); }); });
    return out;
  }
  


  var EV_HEROES = [[0, 'Cecil (Dark Knight)'], [1, 'Kain'], [2, 'Rosa'], [3, 'Rydia (young)'], [4, 'Cid'], [5, 'Tellah'], [6, 'Edward'], [7, 'Yang'], [8, 'Palom'], [9, 'Porom'], [10, 'Edge'], [11, 'FuSoYa'], [14, 'Golbez']];
  var EV_STEPS = [['say', '💬 Say something'], ['give', '🎁 Give an item'], ['take', '📦 Take an item'], ['join', '➕ Join your party'], ['leave', '➖ Leave your party'], ['heal', '✚ Heal everyone']];
  function evHero(id) { var e = EV_HEROES.filter(function (x) { return x[0] === id; })[0]; return e ? e[1].replace(/ \(.*\)$/, '') : 'Hero ' + id; }
  function evNewStep(k) {
    if (k === 'say') return { k: k, line: newLine('…') };
    if (k === 'give' || k === 'take') { var pot = itemList().filter(function (e) { return e[1] === 'Potion'; })[0]; return { k: k, item: pot ? pot[0] : 1 }; }
    if (k === 'join' || k === 'leave') return { k: k, hero: 7 };
    return { k: k };
  }
  /* ready-made starts for the Event button */
  var FIRE_SPR = 96;
  var EV_KINDS = [['talk', '💬', 'A person who talks', 'Someone new on the map with a line to say.'],
    ['join', '➕', 'A hero joins your party', 'The hero stands on the map. Talk to them and they join with the fanfare, then fade away. If your party is full they stay.'],
    ['give', '🎁', 'Someone gives you items', 'Hands over one or more items, the first time you talk.'],
    ['custom', '✨', 'Build your own event', 'Pick the steps yourself: lines, items, party changes, healing.'],
    ['fire', '🔥', 'A burning fire', 'The flame the game puts in fireplaces. Put it on the square of a fireplace opening. It only burns; nobody talks to it.'],
    ['chest', '🧰', 'A new treasure chest', 'Put a chest on an empty square and pick what’s inside.'],
    ['hidden', '✨', 'A hidden item', 'Nothing shows on the map. Put it on a pot, barrel, shelf or any other square; the player finds it by checking that square.'],
    ['door', '🚪', 'A door', 'Click the square the player steps on, then pick the map and square it leads to. Paint the door picture yourself with Paint or Decor.']];
  function evTemplate(k) {
    if (k === 'talk') return { say: newLine('Hello there!') };
    var g = { role: 'event', once: true, steps: [] };
    if (k === 'join') { g.steps = [{ k: 'say', line: newLine('Let me come with you!') }, { k: 'join', hero: 7 }]; g.hide = true; g.full = newLine('Your party is full. Come back for me when there’s room!'); g.after = newLine('Let’s go!'); }
    else if (k === 'give') { g.steps = [{ k: 'say', line: newLine('Here, take these!') }, evNewStep('give')]; g.after = newLine('Good luck out there!'); }
    else { g.steps = [{ k: 'say', line: newLine('Hello there!') }]; g.once = false; g.after = newLine('Good luck!'); }
    return { say: newLine('Hello there!'), gift: g };
  }
  function eventEditor(p, g, put) {
    var box = h('div', { class: 'evbox' }), steps = (g.steps || []).slice();
    function setSteps(n) { put({ steps: n }); }
    function heroSel(cur, on) { var sel = h('select', { 'aria-label': 'Hero' }); EV_HEROES.forEach(function (e) { var o = h('option', { value: String(e[0]) }, e[1]); if (e[0] === cur) o.selected = true; sel.appendChild(o); }); sel.addEventListener('change', function () { on(+sel.value); }); return sel; }
    var ol = h('ol', { class: 'evsteps' });
    steps.forEach(function (st, k) {
      function upd(ch) { var n = steps.slice(); n[k] = Object.assign({}, st, ch); setSteps(n); }
      var lbl = (EV_STEPS.filter(function (e) { return e[0] === st.k; })[0] || [0, st.k])[1], body = null;
      if (st.k === 'say') body = lineCard(st.line);
      else if (st.k === 'give' || st.k === 'take') body = itemSelect(st.item || 0, function (v) { upd({ item: v }); }, false);
      else if (st.k === 'join' || st.k === 'leave') body = heroSel(st.hero, function (v) { if (st.k === 'join' && p.isNew && p.spr === st.hero) setPerson(p, { spr: v }, true); upd({ hero: v }); });
      else body = h('span', { class: 'note', text: 'Everyone’s HP and MP are filled up.' });
      var tools = h('span', { class: 'evtools' },
        h('button', { type: 'button', class: 'ghost small', title: 'Move up', 'aria-label': 'Move step up', disabled: k ? null : true, onclick: function () { var n = steps.slice(); n.splice(k - 1, 0, n.splice(k, 1)[0]); setSteps(n); } }, '↑'),
        h('button', { type: 'button', class: 'ghost small', title: 'Move down', 'aria-label': 'Move step down', disabled: k < steps.length - 1 ? null : true, onclick: function () { var n = steps.slice(); n.splice(k + 1, 0, n.splice(k, 1)[0]); setSteps(n); } }, '↓'),
        h('button', { type: 'button', class: 'ghost small danger', title: 'Remove step', 'aria-label': 'Remove step', onclick: function () { var n = steps.slice(); n.splice(k, 1); setSteps(n); } }, '×'));
      ol.appendChild(h('li', { class: 'evstep' }, h('div', { class: 'evhead' }, h('b', null, lbl), tools), body));
    });
    box.appendChild(ol);
    var add = h('select', { 'aria-label': 'Add a step' }); add.appendChild(h('option', { value: '' }, '＋ Add a step…'));
    EV_STEPS.forEach(function (e) { add.appendChild(h('option', { value: e[0] }, e[1])); });
    add.addEventListener('change', function () { if (add.value) setSteps(steps.concat([evNewStep(add.value)])); });
    box.appendChild(h('div', { class: 'bar' }, add));
    var once = h('input', { type: 'checkbox' }); once.checked = !!g.once; once.addEventListener('change', function () { put({ once: once.checked, after: g.after || newLine('Good luck!') }); });
    box.appendChild(h('label', { class: 'note chk' }, once, ' Only the first time you talk to them'));
    if (g.once && p.isNew) { var hide = h('input', { type: 'checkbox' }); hide.checked = !!g.hide; hide.addEventListener('change', function () { put({ hide: hide.checked }); });
      box.appendChild(h('label', { class: 'note chk' }, hide, ' Then they fade away and leave this map')); }
    if (g.once && !g.hide) { box.appendChild(h('p', { class: 'note', text: 'What they say after that:' })); box.appendChild(lineCard(g.after)); }
    if (steps.some(function (st) { return st.k === 'join'; })) {
      box.appendChild(h('p', { class: 'note', text: 'Your party holds 5. If it’s full, they say this and stay, and you can come back for them (nothing after the join step happens):' }));
      if (!g.full) g.full = newLine('Your party is full. Come back for me when there’s room!');
      box.appendChild(lineCard(g.full));
      if (p.isNew && !g.hide && g.once) box.appendChild(h('p', { class: 'note', text: 'Tip: tick “Then they leave this map” so the hero isn’t standing there after joining.' }));
    }
    return box;
  }
  function giftEditor(p) {
    var g = (p.isNew ? p.gift : (S.st.ppl[p.id] || {}).gift) || {}, box = h('div', { class: 'giftbox' }), role = g.role || (g.item ? 'give' : 'none');
    function put(ch) {
      var n = Object.assign({}, g, ch);
      if (!n.role && n.item && !n.say) n.say = newLine('Here, take this!');
      if (!n.role && n.item && n.once && !n.after) n.after = newLine('Good luck out there!');
      setPerson(p, { gift: n });
    }
    function newQuest() {
      var ql = questList(), k = 1; while (S.st.quest['q' + k]) k++;
      S.st.quest['q' + k] = { name: 'Quest ' + k, item: 0 }; return 'q' + k;
    }
    function setRole(r) {
      if (r === 'event') { var t = evTemplate('custom'); return setPerson(p, { gift: t.gift }); }
      if (r === 'none') return setPerson(p, { gift: p.isNew ? undefined : { item: 0 } });
      if (r === 'give') { var pot = itemList().filter(function (e) { return e[1] === 'Potion'; })[0]; return setPerson(p, { gift: { item: pot ? pot[0] : 1, say: newLine('Here, take this!') } }); }
      var ql = questList(), qid = g.quest || (ql.length ? ql[ql.length - 1][0] : newQuest()), n = { role: r, quest: qid };
      if (r === 'start') { n.say = newLine('Could you do me a favor?\nPlease take this to my friend.'); n.wait = newLine('Please hurry, my friend is waiting!'); n.thanks = newLine('Thank you so much for your help!'); }
      else { n.say = newLine('Oh, you brought it! Thank you! Please take this.'); n.wait = newLine('I’m waiting for a delivery…'); n.after = newLine('Thanks again for your help!'); n.item = 0; }
      setPerson(p, { gift: n });
    }
    box.appendChild(h('h5', { class: 'npcwhen', text: '🎁 What they do' }));
    var rs = h('select', { 'aria-label': 'What they do' });
    [['none', 'Just talk'], ['give', 'Give an item'], ['event', 'Run an event (pick the steps)'], ['start', 'Start a quest (hand over an item to deliver)'], ['end', 'Finish a quest (take the item, give a reward)']].forEach(function (o) { var op = h('option', { value: o[0] }, o[1]); if (o[0] === role) op.selected = true; rs.appendChild(op); });
    rs.addEventListener('change', function () { setRole(rs.value); });
    box.appendChild(h('div', { class: 'bar' }, rs));
    if (role === 'give') {
      box.appendChild(h('div', { class: 'bar' }, itemSelect(g.item || 0, function (v) { put({ item: v }); }, false, 'Nothing'),
        g.item ? h('label', { class: 'note' }, (function () { var c = h('input', { type: 'checkbox' }); c.checked = !!g.once; c.addEventListener('change', function () { put({ once: c.checked }); }); return c; })(), ' Only the first time you talk') : null));
      if (g.item) {
        box.appendChild(h('p', { class: 'note', text: 'What they say as they hand it over:' })); box.appendChild(lineCard(g.say));
        if (g.once) { box.appendChild(h('p', { class: 'note', text: 'What they say after that:' })); box.appendChild(lineCard(g.after)); }
      }
    }
    if (g.role === 'event') box.appendChild(eventEditor(p, g, put));
    if (g.role && g.role !== 'event') {
      questList(); var q = S.st.quest[g.quest] || {}, qs = h('select', { 'aria-label': 'Quest' });
      questList().forEach(function (e) { var op = h('option', { value: e[0] }, e[1].name); if (e[0] === g.quest) op.selected = true; qs.appendChild(op); });
      qs.appendChild(h('option', { value: '+' }, '+ New quest'));
      qs.addEventListener('change', function () { put({ quest: qs.value === '+' ? newQuest() : qs.value }); });
      var nm = h('input', { type: 'text', 'aria-label': 'Quest name', value: q.name || '', maxlength: 40 });
      nm.addEventListener('change', function () { q.name = nm.value.trim() || q.name; save(); render(); });
      box.appendChild(h('div', { class: 'bar' }, h('span', { class: 'note' }, 'Quest '), qs, nm));
      box.appendChild(h('div', { class: 'bar' }, h('span', { class: 'note' }, 'Item to deliver '), itemSelect(q.item || 0, function (v) { q.item = v; save(); render(); }, false, 'Pick an item')));
      var gs = h('select', { 'aria-label': 'Quest opens after' });
      QUEST_GATES.forEach(function (e) { var op = h('option', { value: String(e[0]) }, e[1]); if (e[0] === (q.gate || 0)) op.selected = true; gs.appendChild(op); });
      gs.addEventListener('change', function () {
        q.gate = +gs.value;
        if (q.gate) {   /* every giver of this quest gets a line for before it opens */
          var gifts = []; Object.keys(S.st.ppl).forEach(function (id) { gifts.push(S.st.ppl[id].gift); }); Object.keys(S.st.add).forEach(function (k) { S.st.add[k].forEach(function (a) { gifts.push(a.gift); }); });
          gifts.forEach(function (x) { if (x && x.role === 'start' && x.quest === g.quest && !x.early) x.early = newLine('Hello there, traveler.'); });
        }
        save(); render();
      });
      box.appendChild(h('div', { class: 'bar' }, h('span', { class: 'note' }, 'Opens after '), gs));
      var users = questUsers(g.quest), other = g.role === 'start' ? 'end' : 'start';
      if (users.indexOf(other) < 0) box.appendChild(h('p', { class: 'note warn', text: g.role === 'start' ? 'Now pick someone (on any map) and set them to “Finish a quest” with this quest, so the item has somewhere to go.' : 'Now pick someone (on any map) and set them to “Start a quest” with this quest, so the player can get the item.' }));
      if (g.role === 'start') {
        if (q.gate && g.early) {
          box.appendChild(h('p', { class: 'note', text: 'Before the quest opens:' })); box.appendChild(lineCard(g.early));
        }
        box.appendChild(h('p', { class: 'note', text: 'What they say as they hand it over:' })); box.appendChild(lineCard(g.say));
        box.appendChild(h('p', { class: 'note', text: 'If you talk to them again before it’s delivered:' })); box.appendChild(lineCard(g.wait));
        box.appendChild(h('p', { class: 'note', text: 'After it’s delivered:' })); box.appendChild(lineCard(g.thanks));
      } else {
        box.appendChild(h('div', { class: 'bar' }, h('span', { class: 'note' }, 'Reward '), itemSelect(g.item || 0, function (v) { put({ item: v }); }, false, 'No reward')));
        box.appendChild(h('p', { class: 'note', text: 'Before the player has the item:' })); box.appendChild(lineCard(g.wait));
        box.appendChild(h('p', { class: 'note', text: 'When the player brings it (the item is taken, then the reward is given):' })); box.appendChild(lineCard(g.say));
        box.appendChild(h('p', { class: 'note', text: 'After that:' })); box.appendChild(lineCard(g.after));
      }
    }
    return box;
  }
  function editTools(p, list) {
    var box = h('div', { class: 'npcedit' }), faceOk = p.src !== 'eb';
    var bar = h('div', { class: 'bar' },
      h('button', { type: 'button', class: 'small' + (S.moving === p.id ? '' : ' ghost'), onclick: function () { S.moving = S.moving === p.id ? null : p.id; render(); } }, S.moving === p.id ? 'Now click a square…' : '✥ Move'),
      faceOk ? h('span', { class: 'note' }, 'Facing ', [['↓', 0], ['↑', 1], ['←', 2], ['→', 3]].map(function (f) { return h('button', { type: 'button', class: 'small' + (p.face === f[1] ? '' : ' ghost'), 'aria-label': 'Face ' + ['down', 'up', 'left', 'right'][f[1]], onclick: function () { setPerson(p, { face: f[1] }); } }, f[0]); })) : null,
      p.isNew ? h('button', { type: 'button', class: 'ghost small danger', onclick: function () { var k = p.id.split(':'); S.st.add[k[1]].splice(+k[2], 1); if (!S.st.add[k[1]].length) delete S.st.add[k[1]]; S.npc = null; save(); render(); } }, 'Delete')
        : h('button', { type: 'button', class: 'ghost small' + (p.gone ? '' : ' danger'), onclick: function () { setPerson(p, { gone: !p.gone }); } }, p.gone ? 'Bring them back' : 'Remove from map'));
    box.appendChild(bar);
    var looks = h('div', { class: 'sprgrid', role: 'list', 'aria-label': 'How they look' });
    box.appendChild(h('details', null, h('summary', null, 'Change how they look'), looks));
    spriteChoices().then(function (ids) { ids.forEach(function (id) { var q = { spr: id, face: 0 }; looks.appendChild(h('button', { type: 'button', role: 'listitem', class: 'sprpick' + (p.spr === id ? ' cur' : ''), title: 'Look ' + id, onclick: function () { setPerson(p, { spr: id }); } }, portrait(q, 1))); }); });
    return box;
  }
  function talkPanel(list, p) {
    var box = h('section', { class: 'npctalk' });
    var head = h('div', { class: 'npchead' }, portrait(p, 2), h('div', null, h('h4', null, p.isNew ? 'New person' : 'Person ' + (p.k + 1) + ' of ' + list.length),
      h('p', { class: 'note', text: (p.gone ? 'Removed from this map. ' : '') + 'Standing on square ' + p.x + ', ' + p.y + '.' + (p.talk.length > 1 ? ' What they say changes as the story goes on.' : '') })),
      h('button', { type: 'button', class: 'ghost small', onclick: function () { S.npc = null; S.moving = null; render(); } }, 'Close'));
    if (p.fx === 'fire' && p.isNew) {   /* a fire only burns: it can be moved or taken away */
      box.appendChild(h('div', { class: 'npchead' }, portrait(p, 2), h('div', null, h('h4', null, '🔥 Fire'), h('p', { class: 'note', text: 'Burning on square ' + p.x + ', ' + p.y + '. In the game the flame flickers. Put it on the square of a fireplace opening. It goes in the room’s own list of things, like the fire in Rosa’s house.' + (optOn('ff4only') ? '' : ' Needs “Final Fantasy IV only” on to save.') })),
        h('button', { type: 'button', class: 'ghost small', onclick: function () { S.npc = null; S.moving = null; render(); } }, 'Close')));
      box.appendChild(h('div', { class: 'bar' },
        h('button', { type: 'button', class: 'small' + (S.moving === p.id ? '' : ' ghost'), onclick: function () { S.moving = S.moving === p.id ? null : p.id; render(); } }, S.moving === p.id ? 'Now click a square…' : '✥ Move'),
        h('button', { type: 'button', class: 'ghost small danger', onclick: function () { var k = p.id.split(':'); S.st.add[k[1]].splice(+k[2], 1); if (!S.st.add[k[1]].length) delete S.st.add[k[1]]; S.npc = null; save(); render(); } }, 'Delete')));
      return box; }
    box.appendChild(head);
    box.appendChild(editTools(p, list));
    if (p.isNew) {
      if (!p.gift || !(p.gift.item || p.gift.role)) { box.appendChild(h('p', { class: 'note', text: 'What they say:' })); box.appendChild(lineCard(p.say)); }
    } else {
      if (!p.talk.length) box.appendChild(h('p', { class: 'note', text: 'This person doesn’t chat. They’re part of a story scene.' }));
      p.talk.forEach(function (v, k) {
        if (p.talk.length > 1) box.appendChild(h('h5', { class: 'npcwhen', text: WHEN[Math.min(k, WHEN.length - 1)] }));
        if (v[2] && v[2][0] === 'inn') box.appendChild(h('p', { class: 'npcsvc', text: '🛏 Runs the inn: a night’s rest costs ' + v[2][1] + ' gil.' }));
        if (v[2] && v[2][0] === 'shop') { box.appendChild(h('p', { class: 'npcsvc', text: '🛒 Runs the ' + (['weapon shop', 'armor shop', 'item shop'][SHOPK[v[2][1]]] || 'shop') + '.' })); box.appendChild(shopEditor(v[2][1])); }
        v[1].forEach(function (id) { if (S.g.text.raw[id]) box.appendChild(lineCard(id)); });
      });
    }
    if ((p.isNew || (p.talk.length && !p.talk.some(function (v) { return v[2]; }) && p.src))) box.appendChild(giftEditor(p));
    return box;
  }
  


  function chestBase(mk) { var mids = mapIds(mk); for (var q = 0; q < mids.length; q++) { var t = S.w.treasures(mids[q]); if (t.length) return t.length; } return 0; }
  /* where every map's new chests go: {maps: {mk: {gr, base, host}}, groups: {gr: {old, mks:[...], total}}, err}. A map with its own
     chest list (group 1-250) adds to it; a map with none (group 0, shared by 362 maps) is pointed at another map's list (host) and
     its chests are added there: walk cells 0x20+N only reach their own entries, so sharing a list is safe. The game reads walk
     cells 0x20-0x3E, so a list holds at most 31. */
  /* chest numbers a new chest can take: the ones the game never uses, plus those of game chests removed from their map (v0.9.32) */
  function chestIdPool(w) { w = w || S.w; var ids = w.freeChestIds().slice(), D = S.st.delchest || {};
    Object.keys(D).forEach(function (k) { var d = D[k]; if (ids.indexOf(d.cid) < 0 && w.chestIdAlone(d.cid, d.map)) ids.push(d.cid); }); return ids; }
  function chestPlan(w) {
    w = w || S.w; var NC = S.st.newchest || {}, maps = {}, groups = {}, keys = Object.keys(NC).filter(function (k) { return NC[k] && NC[k].length; }).sort();
    function grp(gr) { if (!groups[gr]) { var G = w.groupAt(gr); groups[gr] = { old: G.ptr > 0x200000 && G.ptr < 0x300000 && G.count < 40 ? G.count : 0, mks: [], total: 0 }; groups[gr].total = groups[gr].old; } return groups[gr]; }
    var homeless = [];
    keys.forEach(function (mk) { var mids = w.byName[mk] || []; if (!mids.length) return; var gr = w.rec(mids[0]).group;
      if (gr > 0 && gr < 251) { var G = grp(gr); maps[mk] = { gr: gr, base: G.total }; G.mks.push(mk); G.total += NC[mk].length; } else homeless.push(mk); });
    homeless.forEach(function (mk) {
      var n = NC[mk].length, host = 0;
      Object.keys(groups).forEach(function (g) { if (!host && groups[g].total + n <= 31) host = +g; });
      if (!host) { var best = 0; for (var g = 1; g < 251; g++) { if (groups[g]) continue; var G = w.groupAt(g); if (G.ptr > 0x200000 && G.ptr < 0x300000 && G.count > 0 && G.count + n <= 31 && (!best || G.count < w.groupAt(best).count)) best = g; } host = best; }
      if (!host) return; var H = grp(host); maps[mk] = { gr: host, base: H.total, host: true }; H.mks.push(mk); H.total += n; });
    var used = 0; Object.keys(groups).forEach(function (g) { used += groups[g].total; });
    var R = w.chestRoom(), nNew = 0; keys.forEach(function (k) { nNew += NC[k].length; });
    var err = '';
    if (Object.keys(groups).some(function (g) { return groups[g].total > 31; })) err = 'A chest list can hold 31 chests.';
    else if (12 * used > R.end - R.va) err = 'There is no more room for chest lists (' + Math.floor((R.end - R.va) / 12) + ' chests in all, counting the old chests of rooms that get new ones).';
    else if (nNew > chestIdPool(w).length) err = 'The game has room for ' + chestIdPool(w).length + ' new chests in all (chest numbers it never uses, plus one for each game chest you remove).';
    else if (homeless.some(function (k) { return !maps[k]; })) err = 'No chest list has room left for this map.';
    return { maps: maps, groups: groups, err: err, nNew: nNew };
  }
  function syncChestHits() {   /* walk cells for every new chest, from the plan (a change in one map can move another's numbers) */
    var P = chestPlan(), NC = S.st.newchest || {};
    Object.keys(NC).forEach(function (mk) { var L = NC[mk] || [], m = P.maps[mk]; if (!L.length || !m) return;
      L.forEach(function (n, k) { var key = cellKey(n.area, n.file), ed = S.st.hit[key] = S.st.hit[key] || {}; ed[n.i] = 0x20 + m.base + k; }); });
    return P;
  }
  function newChestAt(C, x, i, hid) {
    var mk = x.name.toLowerCase(), L = S.st.newchest[mk] = S.st.newchest[mk] || [], hit = hitOf(C, x);
    if (!hit) return 'This map has no walk data, so it can’t take a chest.';
    if (hit[i] >= 0x10) return 'That square already does something (a door, a chest or a trigger). Pick a plain square.';
    if (peopleOn(x.name).some(function (p) { return p.x === i % x.m.w && p.y === Math.floor(i / x.m.w); })) return 'Someone is standing there. Pick an empty square.';
    var pot = itemList().filter(function (e) { return e[1] === 'Potion'; })[0];
    L.push({ x: i % x.m.w, y: Math.floor(i / x.m.w), i: i, was: hit[i], item: pot ? pot[0] : 1, gil: 0, area: S.area, file: x.name, hidden: hid ? 1 : 0 });
    var P = chestPlan(); if (P.err || !P.maps[mk]) { L.pop(); if (!L.length) delete S.st.newchest[mk]; return P.err || 'No chest list has room left for this map.'; }
    syncChestHits(); return '';
  }
  /* new doors (v0.9.44): S.st.newdoor[map file] = [{x, y, i, was, target, tx, ty, dir}]. A door square is wall byte 0x40 + N, N = the
     entry's place in the map's exit list; new entries go after the game's own (the longest list among the map's story versions). */
  function doorBase(mk) {
    var NR = newRoomOf(mk); if (NR) { var tm = (S.w.byName[NR.tpl.toLowerCase()] || [])[0]; return tm === undefined ? 0 : S.w.exits(tm).length; }
    var n = 0; (S.w.byName[mk] || []).forEach(function (m) { if (m < 628) n = Math.max(n, S.w.exits(m).length); }); return n;
  }
  function syncDoorHits() {
    var ND = S.st.newdoor || {};
    Object.keys(ND).forEach(function (mk) { var base = doorBase(mk); (ND[mk] || []).forEach(function (n, k) { var key = cellKey(n.area, n.file), ed = S.st.hit[key] = S.st.hit[key] || {}; ed[n.i] = 0x40 + base + k; }); });
  }
  function newDoorAt(C, x, i) {
    var mk = x.name.toLowerCase(), hit = hitOf(C, x), NR = newRoomOf(mk);
    if (!hit || /^wld_/i.test(x.name)) return 'This map can’t take a new door.';
    if (!NR && !(S.w.byName[mk] || []).some(function (m) { return m < 628; })) return 'This map is not part of Final Fantasy IV, so it can’t take a new door.';
    if (hit[i] >= 0x10) return 'That square already does something (a door, a chest or a trigger). Pick a plain square.';
    S.st.newdoor = S.st.newdoor || {}; var L = S.st.newdoor[mk] = S.st.newdoor[mk] || [];
    if (doorBase(mk) + L.length >= 16) { if (!L.length) delete S.st.newdoor[mk]; return 'A map can have 16 doors and exits. This one is full.'; }
    var ex = NR ? S.w.exits((S.w.byName[NR.tpl.toLowerCase()] || [])[0]) : S.w.exits((S.w.byName[mk] || [])[0]), e0 = ex.filter(function (e) { return e.target >= 0; })[0];
    L.push({ x: i % x.m.w, y: Math.floor(i / x.m.w), i: i, was: hit[i], target: e0 ? e0.target : 27, tx: e0 ? e0.x : 20, ty: e0 ? e0.y : 28, dir: e0 ? e0.dir : 0, area: S.area, file: x.name });
    syncDoorHits(); return '';
  }
  function newDoorDrop(mk, k) {
    var L = (S.st.newdoor || {})[mk]; if (!L || !L[k]) return; var n = L[k], key = cellKey(n.area, n.file), ed = S.st.hit[key] = S.st.hit[key] || {};
    if (n.was === undefined || n.was === null) delete ed[n.i]; else ed[n.i] = n.was;
    L.splice(k, 1); if (!L.length) delete S.st.newdoor[mk]; if (!Object.keys(ed).length) delete S.st.hit[key]; syncDoorHits();
  }
  function newDoorsOf(mk) { var base = doorBase(mk); return ((S.st.newdoor || {})[mk] || []).map(function (n, k) { return { n: base + k, target: n.target, x: n.tx, y: n.ty, dir: n.dir, cx: n.x, cy: n.y, id: 'nd:' + mk + ':' + k, first: true, isNew: true, k: k, mk: mk }; }); }
  function chestPanel(t) {
    if (t.isNew) {
      var mk = t.id.split(':')[1], L = S.st.newchest[mk], n = L[t.k], nb = h('section', { class: 'npctalk' });
      function putN(ch) { Object.assign(n, ch); save(); render(); }
      var gi2 = h('input', { type: 'number', min: 1, max: 99999, value: n.gil || 100, 'aria-label': 'Gil', style: 'width:7em' });
      gi2.addEventListener('change', function () { putN({ gil: Math.max(1, Math.min(99999, +gi2.value || 1)) }); });
      nb.appendChild(h('div', { class: 'npchead' }, h('div', null, h('h4', null, n.hidden ? '✨ New hidden item' : '🧰 New treasure chest'), h('p', { class: 'note', text: 'Square ' + n.x + ', ' + n.y + '. ' + (n.hidden ? 'Nothing shows in the game; the player faces this square and checks it. It is found once. ' : 'It opens once, like the game’s own chests. ') + (optOn('ff4only') ? '' : 'Needs “Final Fantasy IV only” on to save. ') + 'Room for ' + Math.max(0, chestIdPool().length - chestPlan().nNew) + ' more new chests in the game.' })),
        h('button', { type: 'button', class: 'ghost small', onclick: function () { S.chest = null; render(); } }, 'Close')));
      nb.appendChild(h('div', { class: 'bar' }, h('span', null, 'Inside: '), itemSelect(n.item, function (v) { putN({ item: v, gil: v === 0xffff ? (n.gil || 100) : 0 }); }, true), n.item === 0xffff ? gi2 : null,
        h('button', { type: 'button', class: 'ghost small danger', onclick: function () {
          var key = cellKey(n.area, n.file), ed = S.st.hit[key] || {}; L.forEach(function (q) { if (q.was === undefined || q.was === null) delete ed[q.i]; else ed[q.i] = q.was; });
          L.splice(t.k, 1); S.st.hit[key] = ed; if (!L.length) delete S.st.newchest[mk]; syncChestHits(); S.chest = null; save(); render(); } }, 'Delete'),
        h('button', { type: 'button', class: 'small' + (S.movingChest === t.id ? '' : ' ghost'), onclick: function () { S.movingChest = S.movingChest === t.id ? null : t.id; render(); } }, S.movingChest === t.id ? 'Now click a square…' : '✥ Move')));
      return nb;
    }
    var e = S.st.chest[t.id], item = e ? e.item : t.item, gil = e ? e.gil : t.gil, box = h('section', { class: 'npctalk' });
    function put(ch) { var n = Object.assign({ item: item, gil: gil }, ch); if (n.item === t.item && (n.item !== 0xffff || n.gil === t.gil)) delete S.st.chest[t.id]; else S.st.chest[t.id] = n; save(); render(); }
    box.appendChild(h('div', { class: 'npchead' }, h('div', null, h('h4', null, t.kind ? '🧰 Treasure chest' : '✨ Hidden item'),
      h('p', { class: 'note', text: 'Square ' + t.x + ', ' + t.y + '. ' + (e ? 'Was: ' + (t.item === 0xffff ? t.gil + ' gil' : itemName(t.item)) + '.' : '') })),
      h('button', { type: 'button', class: 'ghost small', onclick: function () { S.chest = null; render(); } }, 'Close')));
    var gi = h('input', { type: 'number', min: 1, max: 99999, value: gil || 100, 'aria-label': 'Gil', style: 'width:7em' });
    gi.addEventListener('change', function () { put({ gil: Math.max(1, Math.min(99999, +gi.value || 1)) }); });
    box.appendChild(h('div', { class: 'bar' }, h('span', null, 'Inside: '), itemSelect(item, function (v) { put({ item: v, gil: v === 0xffff ? (gil || 100) : 0 }); }, true), item === 0xffff ? gi : null,
      e ? h('button', { type: 'button', class: 'ghost small', onclick: function () { delete S.st.chest[t.id]; save(); render(); } }, 'Put it back') : null));
    /* move it to another square, or take it off the map (v0.9.32): the chest is only its walk square, so both are changes to the walk data */
    var cid = FF4W.u16(S.w.elf, t.off), alone = S.w.chestIdAlone(cid, S.map);
    box.appendChild(h('div', { class: 'bar' },
      h('button', { type: 'button', class: 'small' + (S.movingChest === t.id ? '' : ' ghost'), onclick: function () { S.movingChest = S.movingChest === t.id ? null : t.id; render(); } }, S.movingChest === t.id ? 'Now click a square…' : '✥ Move'),
      h('button', { type: 'button', class: 'ghost small danger', onclick: function () {
        var key = cellKey(S.area, S.map), ed = S.st.hit[key] = S.st.hit[key] || {}; S.st.delchest = S.st.delchest || {};
        S.st.delchest[t.id] = { key: key, i: t.i, v: t.hv, to: t.kind ? 0 : 1, cid: cid, map: S.map, x: t.x, y: t.y, kind: t.kind, item: item, gil: gil };
        ed[t.i] = t.kind ? 0 : 1; S.chest = null; S.movingChest = null; save(); render();
        top('Removed from this map.' + (alone ? ' Its chest number is free for a new chest now.' : ' (Its number is shared with another map or a story scene, so it can’t be reused.)')); } }, 'Remove from map'),
      h('span', { class: 'note', text: alone ? 'Removing it frees one chest number for a new chest.' : 'Its number is shared with another map or a story scene, so removing it does not free a number.' })));
    return box;
  }
  var MAPAT = null;
  function whereIs(file) {
    var nr1 = newRoomOf(file); if (nr1) return nr1.area;
    if (!MAPAT) { MAPAT = {}; Object.keys(mapIndex()).forEach(function (c) { FF4_MAPINDEX[c].forEach(function (f) { MAPAT[f] = c; }); }); }
    return MAPAT[String(file).toLowerCase()];
  }
  function placeLabel(mid) {
    if (mid === -3) return 'the world map'; if (mid < 0) return 'nowhere';
    var f = S.w.mapFile(mid), c = whereIs(f); return c ? areaName(c) + ' — ' + mapName(c, f) : f;
  }
  function goToMap(mid, x, y) {
    var f = S.w.mapFile(mid), c = whereIs(f); if (!c) return;
    S.area = c; S.map = null; S.wantMap = f; S.flash = [x, y]; S.npc = null; S.chest = null; S.door = null; render();
  }
  function doorPanel(d) {
    var e = S.st.door[d.id] || {}, tgt = e.target !== undefined ? e.target : d.target, tx = e.x !== undefined ? e.x : d.x, ty = e.y !== undefined ? e.y : d.y, box = h('section', { class: 'npctalk' });
    function put(ch) { var n = Object.assign({ target: tgt, x: tx, y: ty }, ch); if (d.isNew) { var q = S.st.newdoor[d.mk][d.k]; q.target = n.target; q.tx = n.x; q.ty = n.y; if (ch.dir !== undefined) q.dir = ch.dir; if (ch.style !== undefined) { if (ch.style) q.style = ch.style; else delete q.style; } save(); render(); return; } if (n.target === d.target && n.x === d.x && n.y === d.y) delete S.st.door[d.id]; else S.st.door[d.id] = n; save(); render(); }
    box.appendChild(h('div', { class: 'npchead' }, h('div', null, h('h4', null, tgt === -3 ? '🌍 Way out to the world map' : d.isNew ? '🚪 New door' : '🚪 Door'),
      h('p', { class: 'note', text: 'Leads to ' + placeLabel(tgt) + (tgt >= 0 ? ', arriving on square ' + tx + ', ' + ty + '.' : '.') + (S.st.door[d.id] ? ' Was: ' + placeLabel(d.target) + '.' : '') })),
      h('button', { type: 'button', class: 'ghost small', onclick: function () { S.door = null; render(); } }, 'Close')));
    if (tgt >= 0) box.appendChild(h('div', { class: 'bar' }, h('button', { type: 'button', class: 'small', onclick: function () { goToMap(tgt, tx, ty); } }, 'Go there →')));
    if (tgt >= 0) {
      var sel = h('select', { 'aria-label': 'Leads to' }), area = whereIs(S.w.mapFile(tgt)) || S.area, seen = {};
      var opts = [];
      for (var m = 0; m < 1216; m++) { var f = S.w.mapFile(m), c = whereIs(f); if (!c || NOT_FF4[c] || seen[f.toLowerCase()]) continue; seen[f.toLowerCase()] = 1; opts.push([m, c, f]); }
      opts.sort(function (a, b) { var A = areaName(a[1]) + mapName(a[1], a[2]), B = areaName(b[1]) + mapName(b[1], b[2]); return A < B ? -1 : 1; });
      var groups = {}; opts.forEach(function (o) { var g = areaName(o[1]); if (!groups[g]) { groups[g] = h('optgroup', { label: g }); sel.appendChild(groups[g]); } groups[g].appendChild(h('option', { value: String(o[0]) }, mapName(o[1], o[2]))); });
      if (!opts.some(function (o) { return o[0] === tgt; })) sel.insertBefore(h('option', { value: String(tgt) }, placeLabel(tgt)), sel.firstChild);
      sel.value = String(tgt); sel.addEventListener('change', function () { put({ target: +sel.value }); });
      function num(v, lab, key) { var i = h('input', { type: 'number', min: 0, max: 255, value: v, 'aria-label': lab, style: 'width:4.5em' }); i.addEventListener('change', function () { var ch = {}; ch[key] = Math.max(0, Math.min(255, +i.value || 0)); put(ch); }); return i; }
      if (d.isNew) {
        var fs = h('select', { 'aria-label': 'Arrive facing' }, h('option', { value: '0' }, 'down'), h('option', { value: '1' }, 'up')); fs.value = String(d.dir === 1 ? 1 : 0); fs.addEventListener('change', function () { put({ dir: +fs.value }); });
        var sureD = false, delD = h('button', { type: 'button', class: 'ghost small danger' }, 'Delete this door');
        delD.addEventListener('click', function () { if (!sureD) { sureD = true; delD.textContent = 'Click again to delete'; return; } newDoorDrop(d.mk, d.k); S.door = null; save(); render(); });
        var q0 = S.st.newdoor[d.mk][d.k], ss = h('select', { 'aria-label': 'Sound' }, h('option', { value: '' }, 'Plain, no sound'), h('option', { value: 'house' }, 'House door sound'), h('option', { value: 'out' }, 'Leaving a room sound')); ss.value = q0.style || ''; ss.addEventListener('change', function () { put({ style: ss.value }); });
        box.appendChild(h('div', { class: 'bar' }, h('span', null, 'Arrive facing '), fs, h('span', null, ' Sound '), ss, delD));
        if (q0.style === 'house') box.appendChild(h('p', { class: 'note', text: 'The house door sound comes with the game’s door-opening effect. On a square that isn’t one of the game’s own doors it can flicker; pick Plain if it does.' }));
        box.appendChild(h('p', { class: 'note', text: 'The player leaves when he steps on this square. Needs “Final Fantasy IV only” on to save. Not yet seen in the game.' }));
      }
      box.appendChild(h('details', d.isNew ? { open: 'open' } : null, h('summary', null, 'Change where it leads'), h('div', { class: 'bar' }, h('span', null, 'To '), sel), h('div', { class: 'bar' }, h('span', null, 'Arrive on square '), num(tx, 'Arrive x', 'x'), num(ty, 'Arrive y', 'y'),
        S.st.door[d.id] ? h('button', { type: 'button', class: 'ghost small', onclick: function () { delete S.st.door[d.id]; save(); render(); } }, 'Put it back') : null)));
    }
    return box;
  }
  function removedChests() {   /* game chests taken off this map: bring one back while its square is still empty */
    var key = cellKey(S.area, S.map), D = S.st.delchest || {}, ks = Object.keys(D).filter(function (k) { return D[k].key === key; }); if (!ks.length) return null;
    return h('div', { class: 'bar' }, h('span', { class: 'note', text: 'Removed here:' }), ks.map(function (k) { var d = D[k];
      return h('button', { type: 'button', class: 'ghost small', title: 'Bring it back to square ' + d.x + ', ' + d.y, onclick: function () {
        var ed = S.st.hit[key] = S.st.hit[key] || {}; if (ed[d.i] !== d.to) { top('That square is used by something else now. Clear it first.', true); return; }
        ed[d.i] = d.v; delete D[k]; save(); render(); } }, '↩ ' + (d.kind ? 'Chest' : 'Hidden item') + ': ' + (d.item === 0xffff ? d.gil + ' gil' : itemName(d.item))); }));
  }
  function peopleList(list) {
    return h('div', { class: 'npclist', role: 'list', 'aria-label': 'People on this map' }, list.map(function (p) {
      var tag = p.isNew ? '✚' : p.gone ? '✖' : p.talk.some(function (v) { return v[2] && v[2][0] === 'inn'; }) ? '🛏' : p.talk.some(function (v) { return v[2]; }) ? '🛒' : p.talk.length ? '💬' : '';
      return h('button', { type: 'button', role: 'listitem', class: 'npcchip' + (S.npc === p.id ? ' cur' : '') + (p.gone ? ' gone' : ''), title: 'Square ' + p.x + ', ' + p.y,
        onclick: function () { S.npc = S.npc === p.id ? null : p.id; S.chest = null; S.mode = 'look'; render(); } }, portrait(p, 1), h('span', null, tag));
    }));
  }
  function drawCurrent(C, box, info, palBox) {
    var x = C.maps.filter(function (q) { return q.name === S.map; })[0]; if (!x) return;
    var fam = famFor(C, x), banks = fam ? fam.banks.map(function (n) { return sheet(C, n); }) : [];
    if (!banks[0]) { box.replaceChildren(h('p', { class: 'note', text: plain() ? 'This map uses a special layout the Creator can’t draw yet.' : 'No tileset found for ' + x.name })); return; }
    var CS = x.m.w * x.m.h > 20000 ? (S.zoom >= 3 ? 16 : 8) : FF4.CELL, cells = curCells(C, x), pic = FF4.drawMap(cells, banks, CS), z = S.zoom / 2;
    var cv = h('canvas', { class: 'mapcv', width: pic.w, height: pic.h, style: 'width:' + pic.w * z + 'px;height:' + pic.h * z + 'px' });
    var ctx = cv.getContext('2d'); ctx.putImageData(new ImageData(pic.rgba, pic.w, pic.h), 0, 0);
    var ready = worldReady(), mkey = x.name.toLowerCase();
    var people = S.people === false || !ready ? [] : peopleOn(x.name), pcv = h('canvas', { class: 'mapnpc', width: pic.w, height: pic.h, style: cv.getAttribute('style') + (S.mode === 'look' ? '' : ';opacity:.45') });
    var hent0 = C.ents.filter(function (q) { return q.name.toLowerCase() === mkey.replace(/\.cn2$/, '_hit.cns'); })[0];
    /* the walk data with this person's edits (a moved area takes its chests and doors along) */
    var hb = null; if (hent0) { hb = C.d.slice(hent0.off, hent0.off + hent0.size); var hed = S.st.hit[cellKey(S.area, x.name)] || {}; Object.keys(hed).forEach(function (k) { hb[+k] = hed[k]; }); }
    var chests = S.people === false || !ready ? [] : S.w.chests(x.name, hb, x.m.w, x.m.h).map(function (t) { var e = S.st.chest[t.id]; return e ? Object.assign({}, t, { item: e.item, gil: e.gil }) : t; });
    chests.forEach(function (t) { t.i = t.y * x.m.w + t.x; t.hv = hb ? hb[t.i] : 0; });
    if (ready && S.people !== false) ((S.st.newchest || {})[mkey] || []).forEach(function (n, k) { chests.push({ id: 'nc:' + mkey + ':' + k, x: n.x, y: n.y, item: n.item, gil: n.gil, kind: n.hidden ? 0 : 1, isNew: true, k: k }); });
    if (S.npcMap !== S.area + '/' + x.name) { S.npc = null; S.chest = null; S.door = null; S.moving = null; S.movingChest = null; S.adding = false; S.npcMap = S.area + '/' + x.name; }
    var NR = newRoomOf(x.name), doors = S.people === false || !ready ? [] : (NR ? newRoomDoors(NR, hb, x.m.w, x.m.h) : S.w.doors(x.name, hb, x.m.w, x.m.h)).concat(newDoorsOf(x.name.toLowerCase()));
    drawWorld(people, chests, pcv, S.mode === 'look' ? doors : [], CS);
    var ocv = WORLD_OBJS[S.area] ? h('canvas', { class: 'mapobj', width: pic.w, height: pic.h, style: cv.getAttribute('style') + (S.mode === 'paint' ? ';opacity:.55' : '') }) : null;
    if (ocv) drawWorldObjs(C, ocv, CS);
    function doorAt(i) { var cx = i % x.m.w, cy = Math.floor(i / x.m.w); return doors.filter(function (d) { return d.cx === cx && d.cy === cy; })[0]; }
    function personAt(i) { var cx = i % x.m.w, cy = Math.floor(i / x.m.w); return people.filter(function (p) { return p.x === cx && p.y === cy; })[0]; }
    function chestAt(i) { var cx = i % x.m.w, cy = Math.floor(i / x.m.w); return chests.filter(function (t) { return t.x === cx && t.y === cy; })[0]; }
    var hit = hitOf(C, x), L = S.layer || 0;
    var NW = x.m.w * x.m.h, hent0 = C.ents.filter(function (q) { return q.name.toLowerCase() === x.name.toLowerCase().replace(/\.cn2$/, '_hit.cns'); })[0], WLV = S.mode === 'walls' && S.wallLv && hit && wallLayers(C, x) >= 2 ? 1 : 0, key0 = cellKey(S.area, x.name);
    function wv(i) { if (!WLV) return hit[i]; var eh = S.st.hit[key0] || {}; return eh[NW + i] !== undefined ? eh[NW + i] : C.d[hent0.off + NW + i]; }
    function wset(i, v) { var j = WLV ? NW + i : i, o0 = C.d[hent0.off + j], eh = S.st.hit[key0] = S.st.hit[key0] || {}; if (v === o0) delete eh[j]; else eh[j] = v; if (!WLV) hit[i] = v; }
    function wallPaint(i, px, py) { var v = wv(i), col = wallColor(v);
      if (col) { ctx.fillStyle = col; ctx.fillRect(px, py, CS, CS); }
      if (v >= 2 && v < 0x20 && CS >= 24) { ctx.fillStyle = 'rgba(0,0,0,.75)'; ctx.font = 'bold 11px sans-serif'; ctx.textBaseline = 'top'; ctx.fillText(v === 2 ? '▲2' : v === 3 ? '▼1' : v.toString(16).toUpperCase(), px + 3, py + 3); }
      if (v >= 0x20 && v < 0x40) { ctx.fillStyle = 'rgba(255,215,64,.8)'; ctx.fillRect(px + 10, py + 10, 12, 12); }
      if ((v & 0xC0) === 0x40) { ctx.fillStyle = 'rgba(40,160,255,.7)'; ctx.fillRect(px + 10, py + 10, 12, 12); } }
    if (S.mode === 'walls' && hit) { for (var i = 0; i < NW; i++) wallPaint(i, (i % x.m.w) * CS, Math.floor(i / x.m.w) * CS); }
    if (S.mode === 'walls' && !hit) info.textContent = 'This map has no walls data the Creator can edit yet.';
    /* tools like the Dragon Warrior tool: Pencil (press and drag), Rectangle, Fill, Pick tile (or right-click).
       While you paint only the touched squares are redrawn; letting go saves the stroke as one change (one Undo). */
    var key = cellKey(S.area, x.name), stroke = null, hent = C.ents.filter(function (q) { return q.name.toLowerCase() === x.name.toLowerCase().replace(/\.cn2$/, '_hit.cns'); })[0];
    var ov = h('canvas', { class: 'mapov', width: pic.w, height: pic.h, style: cv.getAttribute('style') }), octx = ov.getContext('2d');
    var hover = document.querySelector('.maphover'), tool = S.mode === 'walls' && PAINTONLY[S.tool] ? 'pencil' : (S.tool || 'pencil');
    /* world maps keep one copy per part of the story (Overworld, A, B ...): same size, same place file */
    var isW = isWorldArea(), vers = isW ? C.maps.filter(function (q) { return q !== x && q.m.w === x.m.w && q.m.h === x.m.h; }) : [];
    var wflag = null; if (isW && fam) { var fe = C.ents.filter(function (q) { return q.name.toLowerCase() === fam.fam + '_flag00.bin'; })[0]; if (fe && fe.size >= 768) wflag = C.d.subarray(fe.off, fe.off + 768); }
    function kindOf(v) { return wflag && v ? terrainName(x.name, wflag[v & 0x3FF]) : ''; }
    /* smart edges (auto-tiling, v0.9.2): learned once per world file from the game's own maps, see autotile.js */
    var AM = null;
    if (isW && wflag && S.mode === 'paint' && typeof FF4AUTO !== 'undefined' && FF4AUTO.worldOf(x.name)) {
      var ack = S.area + '/' + (fam ? fam.fam : '') + '/' + x.m.w; S.autoc = S.autoc || {};
      if (S.autoc[ack] === undefined) {
        try { var M0 = FF4AUTO.learn({ world: FF4AUTO.worldOf(x.name), banks: banks, flags: wflag, maps: [x].concat(vers).map(function (q) { return q.m.pl[0]; }), w: x.m.w, h: x.m.h });
          S.autoc[ack] = M0 && FF4AUTO.agreement(M0, x.m.pl[0], x.m.w, x.m.h) >= 0.9 ? M0 : null; } catch (e) { S.autoc[ack] = null; }
      }
      AM = S.autoc[ack];
      if (window.__dbg) window.__AM = { AM: AM, banks: banks, fl: wflag, pl: x.m.pl[0], w: x.m.w, h: x.m.h };
    }
    var smart = !!(AM && S.mat !== null && S.mat !== undefined && AM.pure[S.mat] !== null);
    function setCell(Lr, i, pic) {   /* change the picture of one square, keep its flag bits; also on the other story versions where that square looks the same */
      var ed = S.st.cells[key] = S.st.cells[key] || {}, k = Lr + ',' + i, orig = x.m.pl[Lr][i], was = ed[k] !== undefined ? ed[k] : orig, nv = (orig & ~0x3FF) | pic;
      if (isW && S.allVers !== false) vers.forEach(function (q) {
        var qk = cellKey(S.area, q.name), qe = S.st.cells[qk] || {}, qo = q.m.pl[Lr][i], qc = qe[k] !== undefined ? qe[k] : qo;
        if ((qc & 0x3FF) !== (was & 0x3FF)) return;
        var qn = (qo & ~0x3FF) | pic; S.st.cells[qk] = qe; if (qn === qo) delete qe[k]; else qe[k] = qn;
      });
      if (nv === orig) delete ed[k]; else ed[k] = nv;
      cells.pl[Lr][i] = nv; PSC = null; PHL = {};
    }
    if (S.mode !== 'look') ov.style.touchAction = 'none';
    function cellAt(ev) { var r = ov.getBoundingClientRect(), cx = Math.floor((ev.clientX - r.left) / r.width * x.m.w), cy = Math.floor((ev.clientY - r.top) / r.height * x.m.h); return cx < 0 || cy < 0 || cx >= x.m.w || cy >= x.m.h ? -1 : cy * x.m.w + cx; }
    /* see-through preview of what a click will paint: the brush tile (pencil, rectangle) or the copied patch (paste) */
    var GH = {};
    function ghostTile(v) { if (GH[v]) return GH[v]; var one = FF4.drawMap({ w: 1, h: 1, pl: [[v], [0], [0]] }, banks, CS), c = document.createElement('canvas'); c.width = c.height = CS; c.getContext('2d').putImageData(new ImageData(one.rgba, CS, CS), 0, 0); return (GH[v] = c); }
    function ghost(x0, y0, w, hh, val) { octx.globalAlpha = 0.8; for (var j = 0; j < hh; j++) for (var i = 0; i < w; i++) { var v = val(i, j); if (v && x0 + i < x.m.w && y0 + j < x.m.h) octx.drawImage(ghostTile(v), (x0 + i) * CS, (y0 + j) * CS); } octx.globalAlpha = 1; }
    function overlay(rect, hi, mclip) {
      octx.clearRect(0, 0, ov.width, ov.height);
      var gt = S.mode === 'paint' ? (stroke ? stroke.tool : tool) : null, ghosted = false;
      if (gt && rect && (gt === 'rect' || gt === 'pencil') && S.brush !== null) { ghost(Math.min(rect[0], rect[2]), Math.min(rect[1], rect[3]), Math.abs(rect[2] - rect[0]) + 1, Math.abs(rect[3] - rect[1]) + 1, function () { return S.brush; }); ghosted = true; }
      else if ((gt === 'paste' && rect && S.clip) || (gt === 'move' && rect && mclip)) { var gc = mclip || S.clip; [0, 1].forEach(function (ly) { ghost(rect[0], rect[1], gc.w, gc.h, function (i, j) { return gc.pl[ly][j * gc.w + i]; }); }); ghosted = true; }
      else if (gt === 'pencil' && !rect && hi >= 0 && S.brush !== null) ghost(hi % x.m.w, Math.floor(hi / x.m.w), 1, 1, function () { return S.brush; });
      if (S.grid) { octx.strokeStyle = 'rgba(255,255,255,.22)'; octx.lineWidth = 1; octx.beginPath(); for (var gx = 0; gx <= x.m.w; gx++) { octx.moveTo(gx * CS + .5, 0); octx.lineTo(gx * CS + .5, pic.h); } for (var gy = 0; gy <= x.m.h; gy++) { octx.moveTo(0, gy * CS + .5); octx.lineTo(pic.w, gy * CS + .5); } octx.stroke(); }
      if (rect) { var r0 = Math.min(rect[0], rect[2]), c0 = Math.min(rect[1], rect[3]); octx.fillStyle = ghosted ? 'rgba(0,0,0,0)' : 'rgba(255,210,63,.25)'; octx.strokeStyle = '#ffd23f'; octx.lineWidth = CS < 16 ? 2 : 3; octx.fillRect(r0 * CS, c0 * CS, (Math.abs(rect[2] - rect[0]) + 1) * CS, (Math.abs(rect[3] - rect[1]) + 1) * CS); octx.strokeRect(r0 * CS + 1.5, c0 * CS + 1.5, (Math.abs(rect[2] - rect[0]) + 1) * CS - 3, (Math.abs(rect[3] - rect[1]) + 1) * CS - 3); }
      else if (hi >= 0 && S.mode !== 'look') { octx.strokeStyle = '#ffd23f'; octx.lineWidth = 2; octx.strokeRect((hi % x.m.w) * CS + 1, Math.floor(hi / x.m.w) * CS + 1, CS - 2, CS - 2); }
    }
    function drawCell(i) {
      var one = FF4.drawMap({ w: 1, h: 1, pl: [[cells.pl[0][i]], [cells.pl[1][i]], [0]] }, banks, CS), px = (i % x.m.w) * CS, py = Math.floor(i / x.m.w) * CS;
      ctx.putImageData(new ImageData(one.rgba, CS, CS), px, py);
      if (S.mode === 'walls' && hit) wallPaint(i, px, py);
    }
    function apply(i) {
      if (i < 0 || stroke.done[i]) return; stroke.done[i] = 1;
      if (S.mode === 'paint') {
        if (stroke.paste) { var cl = S.clip, sx = i % x.m.w, sy = Math.floor(i / x.m.w), r = stroke.paste;
          for (var ly = 0; ly < 2; ly++) { var cv0 = cl.pl[ly][(sy - r[1]) * cl.w + (sx - r[0])]; if (cv0 !== undefined && cv0 !== null) setCell(ly, i, cv0 & 0x3FF); }
          /* the walls come along: a pasted house is solid, its floor open (only the blocked bit; doors and chests stay where they are) */
          if (cl.hit && hit && hent) { var hv0 = cl.hit[(sy - r[1]) * cl.w + (sx - r[0])], dcl = cl.src && cl.src.kind === 'decor'; if (hv0 !== undefined && hv0 !== null && (hit[i] & 0xE0) === 0) { if (hv0 & 1) setHit(i, 1); else if (!dcl) setHit(i, hit[i] & ~1); } } }   /* decor only adds walls: an open bit of a chair never opens the wall it is set against */    
        else if (stroke.smart) { stroke.pend.push(i); return; }
        else setCell(L, i, S.brush);
      } else {
        var cw = wv(i);   /* doors, exits and chests keep their square; a type from the list is painted as is, else the first square decided block or open */
        if (cw < 0x20) { if (stroke.wt !== null && stroke.wt !== undefined) wset(i, stroke.wt); else if (stroke.block) wset(i, 1); else if (wallIsBlock(cw)) wset(i, 0); }
      }
      drawCell(i);
    }
    function valAt(i) { return S.mode === 'paint' ? cells.pl[L][i] & 0x3FF : wv(i); }
    function flood(i) {   /* every touching square that looks the same as the one clicked */
      var want = valAt(i), q = [i], seen = {}; seen[i] = 1;
      while (q.length) { var c = q.pop(); apply(c); var cx = c % x.m.w, cy = Math.floor(c / x.m.w);
        [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) { var nx = cx + d[0], ny = cy + d[1], n = ny * x.m.w + nx; if (nx < 0 || ny < 0 || nx >= x.m.w || ny >= x.m.h || seen[n] || valAt(n) !== want) return; seen[n] = 1; q.push(n); }); }
    }
    function describe(i) {
      return 'Square ' + (i % x.m.w) + ', ' + Math.floor(i / x.m.w) + ': ' + (hit ? (S.mode === 'walls' ? (WLV ? 'level 2, ' : '') + wallName(wv(i)) : ((wallIsBlock(hit[i]) ? 'blocked' : 'open') + ((hit[i] & 0xC0) === 0x40 ? ', exit or door' : ''))) : 'no walls data') +
        (plain() ? '' : ' · bottom ' + (cells.pl[0][i] & 0x3FF) + ', top ' + (cells.pl[1][i] & 0x3FF) + ', walls byte ' + (hit ? hit[i] : '-'));
    }
    function pickAt(i) { var v = cells.pl[L][i] & 0x3FF; if (!v) { info.textContent = 'That square is empty on this layer.'; return; } S.brush = v; S.bank = v >> 8; S.mat = null; S.tool = 'pencil'; render(); }
    ov.addEventListener('contextmenu', function (ev) { if (S.mode === 'paint') { ev.preventDefault(); var i = cellAt(ev); if (i >= 0) pickAt(i); } });
    ov.addEventListener('pointerdown', function (ev) {
      if (ev.button !== 0) return;
      var i = cellAt(ev); if (i < 0) return;
      if (S.mode === 'look') {
        var cx = i % x.m.w, cy = Math.floor(i / x.m.w);
        if (S.movingChest) { var mc = chests.filter(function (t) { return t.id === S.movingChest; })[0]; S.movingChest = null; if (!mc) { render(); return; }
          var why9 = !hit || !hent ? 'This map has no walk data.' : hit[i] >= 0x10 ? 'That square already does something (a door, a chest or a trigger). Pick a plain square.' : people.some(function (p) { return p.x === cx && p.y === cy; }) ? 'Someone is standing there. Pick an empty square.' : '';
          if (why9) { top(why9, true); render(); return; }
          if (mc.isNew) { var nn = S.st.newchest[mkey][mc.k], ed9 = S.st.hit[key] = S.st.hit[key] || {}; if (nn.was === undefined || nn.was === null) delete ed9[nn.i]; else ed9[nn.i] = nn.was;
            nn.x = cx; nn.y = cy; nn.i = i; nn.was = hit[i]; syncChestHits(); }
          else { var o9 = C.d[hent.off + mc.i]; setHit(mc.i, o9 >= 0x20 && o9 < 0x40 ? (mc.kind ? 0 : 1) : o9); setHit(i, mc.hv); }   /* the square it leaves: open for a chest, still solid for a pot with something in it */
          save(); render(); top('Moved it to square ' + cx + ', ' + cy + '.'); return; }
        if (S.moving) { var mv = people.filter(function (p) { return p.id === S.moving; })[0]; S.moving = null; if (mv) setPerson(mv, { x: cx, y: cy }); return; }
        if (S.adding) {
          if (S.adding === 'door') { S.adding = false; S.evMenu = false; var whyD = newDoorAt(C, x, i); if (whyD) top(whyD, true); else { S.door = 'nd:' + mkey + ':' + (S.st.newdoor[mkey].length - 1); S.npc = null; S.chest = null; save(); render(); } return; }
          if (S.adding === 'chest' || S.adding === 'hidden') { var kind0 = S.adding; S.adding = false; S.evMenu = false; var why0 = newChestAt(C, x, i, kind0 === 'hidden'); if (why0) top(why0, true); else { S.chest = 'nc:' + mkey + ':' + (S.st.newchest[mkey].length - 1); S.npc = null; save(); render(); } return; }
          var L = S.st.add[mkey] = S.st.add[mkey] || [];
          var kind = typeof S.adding === 'string' ? S.adding : 'talk'; S.adding = false; S.evMenu = false;
          



          

          if (kind === 'fire') { spriteChoices().then(function (ids) { if (ids.indexOf(FIRE_SPR) < 0 && !window.__dbgFire) { top('This place has no fire picture in its files, so a fire can’t burn here. Baron, Kaipo, Troia and Kokkol’s forge have one.', true); render(); return; }
            L.push({ spr: FIRE_SPR, x: cx, y: cy, face: 0, fx: 'fire' }); S.npc = 'new:' + mkey + ':' + (L.length - 1); save(); render(); }); return; }
          spriteChoices().then(function (ids) { L.push(Object.assign({ spr: kind === 'join' ? 7 : ids[0] || 1, x: cx, y: cy, face: 0 }, evTemplate(kind))); S.npc = 'new:' + mkey + ':' + (L.length - 1); save(); render(); });
          return;
        }
        var who = personAt(i), tr = chestAt(i), dr = doorAt(i); S.flash = null;
        if (who) { S.npc = who.id; S.chest = null; S.door = null; render(); return; }
        if (tr) { S.chest = tr.id; S.npc = null; S.door = null; render(); return; }
        if (dr) { S.door = dr.id; S.npc = null; S.chest = null; render(); return; }
        info.textContent = describe(i); return;
      }
      if (S.mode === 'walls' && !hit) { info.textContent = describe(i); return; }
      if (S.mode === 'paint' && tool === 'pick') { pickAt(i); return; }
      if (S.mode === 'paint' && tool === 'erase') { ev.preventDefault(); var Ge = groupAt(ev); if (Ge && liftGroup(Ge)) { save(); render(); top('Erased it. Undo brings it back.'); return; } eraseClick(i, pieceAt(ev)); return; }
      if (S.mode === 'paint' && tool === 'lift') { ev.preventDefault(); try { ov.setPointerCapture(ev.pointerId); } catch (e) {} stroke = { done: {}, start: i, end: i, tool: 'lift', pid: pieceAt(ev), grp: groupAt(ev) }; overlay([i % x.m.w, Math.floor(i / x.m.w), i % x.m.w, Math.floor(i / x.m.w)]); return; }
      if (S.mode === 'paint' && tool === 'paste' && freeClip()) { var fp = freeXY(ev); freePlace(fp[0], fp[1]); return; }
      if (S.mode === 'paint' && tool === 'paste') {
        if (!S.clip) return; stroke = { done: {}, tool: 'paste', paste: [i % x.m.w, Math.floor(i / x.m.w)] };
        for (var py = 0; py < S.clip.h; py++) for (var px = 0; px < S.clip.w; px++) { var qx = stroke.paste[0] + px, qy = stroke.paste[1] + py; if (qx < x.m.w && qy < x.m.h) apply(qy * x.m.w + qx); }
        finish(); return;
      }
      if (S.mode === 'paint' && tool === 'move' && S.moveSel && S.moveSel.key === key) { moveArea(S.moveSel, i % x.m.w, Math.floor(i / x.m.w)); return; }
      if (S.mode === 'paint' && tool === 'move') { ev.preventDefault(); try { ov.setPointerCapture(ev.pointerId); } catch (e) {} stroke = { done: {}, start: i, end: i, tool: 'move' }; overlay([i % x.m.w, Math.floor(i / x.m.w), i % x.m.w, Math.floor(i / x.m.w)]); return; }
      if (S.mode === 'paint' && tool === 'copy') { ev.preventDefault(); try { ov.setPointerCapture(ev.pointerId); } catch (e) {} stroke = { done: {}, start: i, end: i, tool: 'copy' }; overlay([i % x.m.w, Math.floor(i / x.m.w), i % x.m.w, Math.floor(i / x.m.w)]); return; }
      if (S.mode === 'paint' && S.brush === null) { info.textContent = 'Pick a tile below first (or right-click a square on the map to copy its tile).'; return; }
      ev.preventDefault(); try { ov.setPointerCapture(ev.pointerId); } catch (e) {}
      stroke = { done: {}, block: S.mode === 'walls' ? (wallIsBlock(wv(i)) ? 0 : 1) : 0, wt: S.mode === 'walls' && S.wallType !== undefined ? S.wallType : null, start: i, tool: tool, smart: S.mode === 'paint' && smart, pend: [] };   /* walls: the first square decides block or open */
      if (stroke.smart) stroke.pics = Array.prototype.map.call(cells.pl[0], function (v) { return v & 0x3FF; });
      if (tool === 'fill') { flood(i); smartFlush(); finish(); return; }
      if (tool === 'rect') { stroke.end = i; overlay([i % x.m.w, Math.floor(i / x.m.w), i % x.m.w, Math.floor(i / x.m.w)]); return; }
      brushAt(i);
    });
    function brushAt(i) {   /* the pencil paints an n x n block, with the pointer at its top-left */
      var n = S.mode === 'paint' && stroke.tool === 'pencil' ? (S.bsize || 1) : 1, cx = i % x.m.w, cy = Math.floor(i / x.m.w);
      for (var by = 0; by < n; by++) for (var bx = 0; bx < n; bx++) if (cx + bx < x.m.w && cy + by < x.m.h) apply((cy + by) * x.m.w + cx + bx);
      smartFlush();
    }
    function setHit(i, hv) { var o0 = C.d[hent.off + i], eh = S.st.hit[key] = S.st.hit[key] || {}; if (hv === o0) delete eh[i]; else eh[i] = hv; hit[i] = hv; }
    



    function moveArea(sel, tx, ty) {
      var Wm = x.m.w, Hm = x.m.h, dx = tx - sel.x, dy = ty - sel.y; if (!dx && !dy) { S.moveSel = null; render(); return; }
      var snap = [], cnt = {}, best = null, bn = 0, fillHit = 0, i, j;
      for (j = 0; j < sel.h; j++) for (i = 0; i < sel.w; i++) { var si = (sel.y + j) * Wm + sel.x + i; snap.push([cells.pl[0][si] & 0x3FF, cells.pl[1][si] & 0x3FF, hit ? hit[si] : null]); }
      for (j = sel.y - 1; j <= sel.y + sel.h; j++) for (i = sel.x - 1; i <= sel.x + sel.w; i++) {
        if (i < 0 || j < 0 || i >= Wm || j >= Hm || (i >= sel.x && i < sel.x + sel.w && j >= sel.y && j < sel.y + sel.h)) continue;
        var ri = j * Wm + i, v = cells.pl[0][ri] & 0x3FF; if (!v || (cells.pl[1][ri] & 0x3FF)) continue; var wk = hit ? (hit[ri] & 1) === 0 : true;   /* ground you can walk on wins over walls */
        if (wflag && wflag[v] !== 0) continue;   /* world maps: fill with plain grass / ground, never sea or mountains */
        cnt[v] = (cnt[v] || 0) + (wk ? 10 : 1); if (cnt[v] > bn) { bn = cnt[v]; best = v; fillHit = hit ? hit[ri] & 1 : 0; } }
      


      var SPK = { 5: 1, 6: 1, 15: 1 }, spec = [];
      if (wflag && isWorldArea()) for (var k2 = 0; k2 < snap.length; k2++) if (SPK[wflag[snap[k2][0]]]) spec.push(k2);
      if (spec.length) {
        var oldI = [], newI = [], put = [];
        spec.forEach(function (k3) { var ox = sel.x + k3 % sel.w, oy = sel.y + Math.floor(k3 / sel.w), nx = ox + dx, ny = oy + dy; oldI.push(oy * Wm + ox); if (nx >= 0 && ny >= 0 && nx < Wm && ny < Hm) { newI.push(ny * Wm + nx); put.push([ny * Wm + nx, snap[k3][0]]); } });
        


        if (AM && AM.AH) {
          var pics = Array.prototype.map.call(cells.pl[0], function (v) { return v & 0x3FF; }), isNew = {};
          var f1 = FF4AUTO.fill(AM, pics, Wm, Hm, oldI); Object.keys(f1).forEach(function (q) { setCell(0, +q, f1[q]); });
          put.forEach(function (q) { pics[q[0]] = q[1]; isNew[q[0]] = 1; });
          var ringI = {}; newI.forEach(function (q) { var qx = q % Wm, qy = Math.floor(q / Wm);
            for (var b = -2; b <= 2; b++) for (var a = -2; a <= 2; a++) { var X = qx + a, Y = qy + b, r = Y * Wm + X; if (X < 0 || Y < 0 || X >= Wm || Y >= Hm || isNew[r]) continue;
              var cr = AM.C[pics[r]]; if (cr && !cr.some(function (c) { return 'slv'.indexOf(AM.mats[c]) >= 0; })) ringI[r] = 1; } });
          var f2 = FF4AUTO.fill(AM, pics, Wm, Hm, Object.keys(ringI).map(Number)); Object.keys(f2).forEach(function (q) { setCell(0, +q, f2[q]); });
        } else if (best !== null) oldI.forEach(function (q) { setCell(0, q, best); });
        put.forEach(function (q) { setCell(0, q[0], q[1]); });
        var wq = moveWorldPlaces(sel, dx, dy);
        S.moveSel = null;
        [S.st.cells, S.st.hit].forEach(function (m) { if (m[key] && !Object.keys(m[key]).length) delete m[key]; });
        save(); render();
        top('Moved ' + (wq.ents.length ? 'the way in to ' + wq.ents.map(placeLabel).join(', ') + ', its picture and the spot you come back out on' : 'the town and castle squares') + '; the land around both spots was blended. Undo (Ctrl+Z) puts it back.');
        return;
      }
      for (j = 0; j < sel.h; j++) for (i = 0; i < sel.w; i++) { var fi = (sel.y + j) * Wm + sel.x + i; if (best !== null) setCell(0, fi, best); setCell(1, fi, 0); if (hit && hent) setHit(fi, fillHit); }
      for (j = 0; j < sel.h; j++) for (i = 0; i < sel.w; i++) { var X = tx + i, Y = ty + j; if (X >= Wm || Y >= Hm) continue; var ti = Y * Wm + X, q = snap[j * sel.w + i];
        setCell(0, ti, q[0]); setCell(1, ti, q[1]); if (hit && hent && q[2] !== null) setHit(ti, q[2]); }
      var moved = 0; (ready ? peopleOn(x.name) : []).forEach(function (p) { if (p.x >= sel.x && p.x < sel.x + sel.w && p.y >= sel.y && p.y < sel.y + sel.h) { setPerson(p, { x: Math.min(Wm - 1, p.x + dx), y: Math.min(Hm - 1, p.y + dy) }, true); moved++; } });
      if (isWorldArea() && AM) {    
        var pics = cells.pl[0].map(function (v) { return v & 0x3FF; }), hl = {}, ring = function (x0, y0, w0, h0, inner) {
          for (var yy = y0 - 1; yy <= y0 + h0; yy++) for (var xx = x0 - 1; xx <= x0 + w0; xx++) { if (xx < 0 || yy < 0 || xx >= Wm || yy >= Hm) continue;
            var inside = xx >= x0 && xx < x0 + w0 && yy >= y0 && yy < y0 + h0, edge = inside && (xx === x0 || yy === y0 || xx === x0 + w0 - 1 || yy === y0 + h0 - 1);
            if (!inside || edge || inner) hl[yy * Wm + xx] = 1; } };
        ring(sel.x, sel.y, sel.w, sel.h, true); ring(tx, ty, sel.w, sel.h, false);
        var hc = FF4AUTO.paint(AM, pics, Wm, Hm, Object.keys(hl).map(Number), -1);
        Object.keys(hc).forEach(function (j) { setCell(0, +j, hc[j]); });
      }
      var wp = isWorldArea() ? moveWorldPlaces(sel, dx, dy) : { ents: [] };
      S.moveSel = null;
      [S.st.cells, S.st.hit].forEach(function (m) { if (m[key] && !Object.keys(m[key]).length) delete m[key]; });
      save(); render();
      top('Moved ' + sel.w + ' × ' + sel.h + ' squares' + (moved ? ' and ' + moved + (moved === 1 ? ' person' : ' people') : '') + (wp.ents.length ? ', with the way in to ' + wp.ents.map(placeLabel).join(', ') + ' and the spot you come back out on' : '') + '. Undo (Ctrl+Z) puts it back.');
    }
    


    

    var PSC = null, PHL = {};
    function famStat() { C.pstat = C.pstat || {}; var fk = fam ? fam.fam : ''; if (C.pstat[fk]) return C.pstat[fk];
      var freq = {}, open = {};
      C.maps.forEach(function (q) { var f2 = famFor(C, q); if (!f2 || f2.fam !== fk) return;
        var he = C.ents.filter(function (e2) { return e2.name.toLowerCase() === q.name.toLowerCase().replace(/\.cn2$/, '_hit.cns'); })[0], hl = he ? FF4.hitLayer(C.d, he.off, he.size, q.m.w, q.m.h) : null;
        for (var n = 0; n < q.m.w * q.m.h; n++) { var v = q.m.pl[0][n] & 0x3FF; freq[v] = (freq[v] || 0) + 1; if (hl && !((hl[n] & 1) === 1 && (hl[n] & 0xF0) !== 0x10) && !(q.m.pl[1][n] & 0x3FF)) open[v] = 1; } });
      return (C.pstat[fk] = { freq: freq, open: open }); }
    function tilePx(sh, t) { if (!sh) return null; var per = sh.w / 32, o = new Uint8Array(4096), r0 = Math.floor(t / per) * 32; if (r0 + 32 > sh.h) return null;
      for (var y = 0; y < 32; y++) { var s0 = ((r0 + y) * sh.w + (t % per) * 32) * 4; o.set(sh.rgba.subarray(s0, s0 + 128), y * 128); } return o; }
    function scanOf(m, hl, sheetOf) { var PXc = {}, st = famStat(), low = function (v) { return v & 0x3FF; };
      return FF4PIECES.scan({ w: m.w, h: m.h, L0: Array.prototype.map.call(m.pl[0], low), L1: Array.prototype.map.call(m.pl[1], low),
        px: function (v) { return PXc[v] !== undefined ? PXc[v] : (PXc[v] = tilePx(sheetOf(v >> 8), v & 255)); }, freq: st.freq, open: st.open,
        blocked: function (n) { return hl ? (hl[n] & 1) === 1 && (hl[n] & 0xF0) !== 0x10 : true; }, door: function (n) { return hl ? (hl[n] & 0xC0) === 0x40 : false; }, placed: function () { return false; } }); }
    function pieceScan() { if (PSC) return PSC; if (isWorldArea() || !fam || typeof FF4PIECES === 'undefined' || x.m.w * x.m.h > 6000) return null;
      try { PSC = scanOf(cells, hit, function (b) { return banks[b]; }); } catch (e) { PSC = null; } return PSC; }
    /* a thing Pick up can take by itself: up to 4 x 4 squares, and no whole-square parts (beds, bookcases and counters go the old way) */
    function okPiece(Sc, id) { var c = Sc.comps[id]; if (!c) return false; if (c.ok !== undefined) return c.ok;
      if (c.n < 40 || (c.x1 >> 5) - (c.x0 >> 5) > 3 || (c.y1 >> 5) - (c.y0 >> 5) > 3) return (c.ok = false);
      var PW = Sc.w * 32, per = {}; for (var Y = c.y0; Y <= c.y1; Y++) for (var X = c.x0; X <= c.x1; X++) if (Sc.lab[Y * PW + X] === id && (Sc.F[Y * PW + X] & 1)) { var sq = (Y >> 5) * Sc.w + (X >> 5);
        if (Sc.kind[sq] !== 'part' || Sc.bg[sq] < 0) return (c.ok = false);
        if ((per[sq] = (per[sq] || 0) + 1) > 860) return (c.ok = false); }   /* a square redrawn nearly all over is another wall or floor tile, not a thing standing on one */
      var al = (c.x0 % 32 <= 1 ? 1 : 0) + (c.x1 % 32 >= 30 ? 1 : 0) + (c.y0 % 32 <= 1 ? 1 : 0) + (c.y1 % 32 >= 30 ? 1 : 0);
      if (al >= 3 && c.n >= (c.x1 - c.x0 + 1) * (c.y1 - c.y0 + 1) * 0.85) return (c.ok = false);   /* a filled block that sits right on the grid is a piece of wall */
      return (c.ok = true); }
    function pieceAt(ev) { var Sc = pieceScan(); if (!Sc) return 0; var r = ov.getBoundingClientRect(), PW = Sc.w * 32, PH = Sc.h * 32, px = Math.floor((ev.clientX - r.left) / r.width * PW), py = Math.floor((ev.clientY - r.top) / r.height * PH), best = 0, bd = 99;
      for (var dy = -4; dy <= 4; dy++) for (var dx = -4; dx <= 4; dx++) { var X = px + dx, Y = py + dy; if (X < 0 || Y < 0 || X >= PW || Y >= PH) continue; var id = Sc.lab[Y * PW + X], d = Math.abs(dx) + Math.abs(dy); if (id && d < bd && okPiece(Sc, id)) { bd = d; best = id; } }
      return best; }
    function pieceGlow(id) { var Sc = PSC, c = Sc.comps[id], PW = Sc.w * 32, w = c.x1 - c.x0 + 1, hh = c.y1 - c.y0 + 1;
      if (!PHL[id]) { var cv2 = document.createElement('canvas'); cv2.width = w; cv2.height = hh; var im = new ImageData(w, hh);
        for (var y = 0; y < hh; y++) for (var xx = 0; xx < w; xx++) { var p = (c.y0 + y) * PW + c.x0 + xx; if (Sc.lab[p] !== id) continue; var o = (y * w + xx) * 4;
          var edge = xx === 0 || y === 0 || xx === w - 1 || y === hh - 1 || Sc.lab[p - 1] !== id || Sc.lab[p + 1] !== id || Sc.lab[p - PW] !== id || Sc.lab[p + PW] !== id;
          im.data[o] = 255; im.data[o + 1] = 210; im.data[o + 2] = 63; im.data[o + 3] = edge ? 255 : 95; }
        cv2.getContext('2d').putImageData(im, 0, 0); PHL[id] = cv2; }
      overlay(null, -1); octx.save(); octx.imageSmoothingEnabled = false; octx.drawImage(PHL[id], c.x0 / 32 * CS, c.y0 / 32 * CS, w / 32 * CS, hh / 32 * CS); octx.restore(); }
    function liftPiece(id) {
      var Sc = PSC, c = Sc && Sc.comps[id]; if (!c) return false;
      var T = FF4PIECES.take(Sc, function (p) { return Sc.lab[p] === id; }, c.x0, c.y0, c.x1, c.y1); if (!T) return false;
      var Wm = x.m.w, PW = Wm * 32, P0 = cells.pl[0], P1 = cells.pl[1], parts = [], hv = [], nul = [], st = famStat(), miss = 0, edits = [];
      for (var k0 = 0; k0 < T.w * T.h; k0++) { parts.push([]); hv.push(0); nul.push(null); }
      Object.keys(T.sq).forEach(function (n) { n = +n; var s = T.sq[n], k = (Math.floor(n / Wm) - T.y0) * T.w + (n % Wm - T.x0), a = parts[k], v0 = P0[n] & 0x3FF, v1 = P1[n] & 0x3FF, top1 = v1 ? partsOf(C, fam, v1) : [];
        if (s.m0) a.push({ ls: fam.banks[v0 >> 8], lt: v0 & 255, solid: 1, mk: FF4PIECES.hex(s.m0) });
        if (s.m1) { if (s.c1 === s.t1) top1.forEach(function (p) { a.push(p); });
          else a.push(top1.length === 1 && top1[0].ls && !top1[0].dx && !top1[0].dy && !top1[0].mk ? Object.assign({}, top1[0], { mk: FF4PIECES.hex(s.m1) }) : { cs: top1, mk: FF4PIECES.hex(s.m1) }); }
        hv[k] = hit && (hit[n] & 1) && (hit[n] & 0xF0) === 0 ? 1 : 0;
        edits.push([n, s, v0, v1, top1]); });
      /* take it off the map: the plain tile it was drawn on comes back; anything else drawn in the same square stays, on the top layer */
      edits.forEach(function (e) { var n = e[0], s = e[1], v0 = e[2], v1 = e[3], top1 = e[4], rest = [], q, bgT = Sc.bg[n], X = (n % Wm) * 32, Y = Math.floor(n / Wm) * 32;
        if (s.m1 && s.c1 < s.t1) { var inv = new Uint8Array(1024); for (q = 0; q < 1024; q++) inv[q] = s.m1[q] ? 0 : 1; rest.push({ cs: top1, mk: FF4PIECES.hex(inv) }); }
        else if (!s.m1 && v1) rest = top1.slice();
        if (s.m0 && bgT >= 0) {
          if (s.c0 < s.t0) { var rem = new Uint8Array(1024); for (q = 0; q < 1024; q++) rem[q] = (Sc.F[(Y + (q >> 5)) * PW + X + (q & 31)] & 1) && !s.m0[q] ? 1 : 0; rest.unshift({ ls: fam.banks[v0 >> 8], lt: v0 & 255, solid: 1, mk: FF4PIECES.hex(rem) }); }
          setCell(0, n, bgT); }
        if (s.m1 || (s.m0 && s.c0 < s.t0)) { if (!rest.length) setCell(1, n, 0); else { var v = compSlot(C, fam, rest); if (v === null) { miss++; if (s.m1) setCell(1, n, 0); } else { setCell(1, n, v); delete C.sheets[fam.banks[v >> 8]]; C.look = {}; } } }
        /* nothing left standing there and the ground is one people walk on: the square opens up */
        if (hit && hent && (hit[n] & 1) && (hit[n] & 0xF0) === 0 && !rest.length && st.open[s.m0 && bgT >= 0 ? bgT : v0]) setHit(n, hit[n] & ~1); });
      parts = parts.map(function (a) { return FF4POTS.prune(function (nm, t) { return tileRgba(C, nm, t); }, a); });
      var cx = (c.x0 + c.x1 + 1) / 2 - T.x0 * 32, cy = (c.y0 + c.y1 + 1) / 2 - T.y0 * 32;
      var o = { w: T.w, h: T.h, pl: [nul.slice(), nul.slice()], parts: parts, hit: hv, kind: 'decor', name: 'Picked up', lifted: 1, cx: cx, cy: cy };
      S.clip = { w: T.w, h: T.h, pl: [nul.slice(), nul.slice()], parts: parts, hit: hv.slice(), cx: cx, cy: cy, fam: fam.fam, from: 'object', src: o };
      S.tool = 'paste'; S.moveSel = null; PSC = null; PHL = {}; save(); render();
      top('Picked it up. Move the mouse and click to set it down anywhere.' + (miss ? ' (This place has no blank tile left for ' + miss + ' square' + (miss === 1 ? '' : 's') + ' of what stood beside it.)' : ''));
      return true;
    }
    /* M (v0.9.31) = { w, h, pl, hit, sc } looks at another map (or this one) without changing anything and returns the piece:
       { g, x0, y0, w, h, parts, hit }. Used for the glow under the mouse and for the Single things list. */
    var topMsg0 = top;
    /* bigger things (a bed, a bookcase, a stack of crates): found square by square the old way, shown and kept by the pixel */
    function bigOK(r, Sc, P1) { return !!r && r.w <= 7 && r.h <= 6 && r.g.some(function (n) { return Sc.kind[n] === 'full' || Sc.kind[n] === 'part' || (P1[n] & 0x3FF); }); }
    function bigAt(i) { var Sc = pieceScan(); if (!Sc || i < 0 || !hit) return null; Sc.big = Sc.big || {}; if (Sc.big[i] !== undefined) return Sc.big[i];
      var r = null; try { r = liftAt(i, null, { w: x.m.w, h: x.m.h, pl: cells.pl, hit: hit, sc: Sc }) || null; } catch (e) { r = null; }
      if (!bigOK(r, Sc, cells.pl[1])) r = null; Sc.big[i] = r; return r; }
    function bigGlow(r) {
      if (!r._glow) { var c = document.createElement('canvas'); c.width = r.w * 32; c.height = r.h * 32; var im = new ImageData(c.width, c.height);
        r.parts.forEach(function (pp, k) { if (!pp.length) return; var pic = FF4POTS.compose(function (nm, t) { return tileRgba(C, nm, t); }, pp), X0 = (k % r.w) * 32, Y0 = Math.floor(k / r.w) * 32;
          for (var q = 0; q < 1024; q++) if (pic[q][3]) { var o = ((Y0 + (q >> 5)) * c.width + X0 + (q & 31)) * 4; im.data[o] = 255; im.data[o + 1] = 210; im.data[o + 2] = 63; im.data[o + 3] = 105; } });
        c.getContext('2d').putImageData(im, 0, 0); r._glow = c; }
      overlay(null, -1); octx.save(); octx.imageSmoothingEnabled = false; octx.drawImage(r._glow, r.x0 * CS, r.y0 * CS, r.w * CS, r.h * CS);
      octx.strokeStyle = '#ffd23f'; octx.lineWidth = 2; octx.strokeRect(r.x0 * CS + 1, r.y0 * CS + 1, r.w * CS - 2, r.h * CS - 2); octx.restore(); }
    /* a piece that was set down is one thing (v0.9.32): the squares each placement touched are remembered (S.st.placed[map]), and a
       click on one of them takes them all, top layer only. placedAt(i): those squares, or null. */
    function slotSet() { var o = {}; ((S.st.cuts || {})[C.name] || []).forEach(function (c) { var b = fam ? fam.banks.indexOf(c.ss) : -1; if (b >= 0) o[b * 256 + c.st] = 1; }); return o; }
    function placedAt(i) { var L = (S.st.placed || {})[key]; if (!L || i < 0) return null; var SS = slotSet();
      for (var k = L.length - 1; k >= 0; k--) if (L[k].indexOf && L[k].indexOf(i) >= 0) { var sq = L[k].filter(function (n) { return SS[cells.pl[1][n] & 0x3FF]; }); if (sq.indexOf(i) >= 0 && sq.length > 1) return sq; }
      return null; }
    function setBox(sq) { var x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1; sq.forEach(function (n) { var X = n % x.m.w, Y = Math.floor(n / x.m.w); x0 = Math.min(x0, X); y0 = Math.min(y0, Y); x1 = Math.max(x1, X); y1 = Math.max(y1, Y); }); return [x0, y0, x1, y1]; }
    /* the finder's own thing wins when it is most of what was set down there (a stool); a bed or bookcase goes by its squares */
    function placedWins(sq, pid) { if (!pid || !PSC) return true; var tot = 0, PW = PSC.w * 32; sq.forEach(function (n) { var X = (n % x.m.w) * 32, Y = Math.floor(n / x.m.w) * 32; for (var q = 0; q < 1024; q++) if (PSC.F[(Y + (q >> 5)) * PW + X + (q & 31)] & 2) tot++; }); return PSC.comps[pid].n < tot * 0.6; }
    function liftAt(i, box, M, only) { return liftCore(i, box, M ? M.hit : hit, M, only); }
    function liftCore(i, box, hit, M, only) {
      var top = M ? function () {} : topMsg0;
      if (!M && isWorldArea()) { top('Pick up works in towns and rooms. On a world map use Move area (M).'); return; }
      var Wm = M ? M.w : x.m.w, Hm = M ? M.h : x.m.h, N = Wm * Hm, P0 = M ? M.pl[0] : cells.pl[0], P1 = M ? M.pl[1] : cells.pl[1], cnt = {}, q;
      var SCN = M ? M.sc : pieceScan();
      /* squares that hold a single thing of their own, drawn on plain wall or floor (a clock above a nightstand): never swept up with a neighbour */
      if (SCN && !SCN.okSq) { SCN.okSq = {}; var PWs = SCN.w * 32; for (var pz = 0; pz < SCN.lab.length; pz++) { var idz = SCN.lab[pz]; if (idz && (SCN.F[pz] & 1) && okPiece(SCN, idz)) SCN.okSq[(Math.floor(pz / PWs) >> 5) * SCN.w + ((pz % PWs) >> 5)] = 1; } }
      var ownThing = function (n) { return !!(SCN && SCN.okSq[n] && SCN.bg[n] >= 0 && (cnt[SCN.bg[n]] || 0) >= Math.max(6, N * 0.03)); };
      /* two of the same thing end to end (beds in a row down the wall) are two things: a square that starts the same run of squares again,
         2 to 4 squares further down, starts a new piece */
      var sg = function (X, Y) { if (Y < 0 || Y >= Hm) return -1; var n = Y * Wm + X, v1 = P1[n] & 0x3FF; return v1 ? 4096 + v1 : P0[n] & 0x3FF; };
      var newRun = function (X, Y) { for (var p = 2; p <= 4; p++) if (sg(X, Y) === sg(X, Y - p) && sg(X, Y + 1) === sg(X, Y + 1 - p) && sg(X, Y) !== sg(X, Y + 1) && sg(X, Y) >= 0) return true; return false; };
      for (q = 0; q < N; q++) cnt[P0[q] & 0x3FF] = (cnt[P0[q] & 0x3FF] || 0) + 1;
      var common = function (v) { return (cnt[v] || 0) >= Math.max(6, N * 0.03); };
      var isDoor = function (n) { return hit ? (hit[n] & 0xC0) === 0x40 : false; };
      var body = function (n) { return !common(P0[n] & 0x3FF) && (!hit || (hit[n] & 1) === 1) && !isDoor(n); };
      var rare = function (n) { return n >= 0 && n < N && !common(P0[n] & 0x3FF) && !isDoor(n); };
      var cand = function (n) { return ((P1[n] & 0x3FF) !== 0 || body(n) || (rare(n) && body(n + Wm))) && !isDoor(n); };   /* the top of a tall piece, never the rug under it */
      if (!box && SCN) { var cand0 = cand; cand = function (n) { return cand0(n) || (n >= 0 && n < N && SCN.kind[n] === 'part' && !isDoor(n)); }; }   /* the front of a counter is walked past, not blocked, and still part of it */
      if (box) {   /* inside the box: every square with something drawn on it (more than a few pixels apart from the plain tile around) */
        var inBox = function (n) { var X = n % Wm, Y = Math.floor(n / Wm); return X >= box[0] && X <= box[2] && Y >= box[1] && Y <= box[3]; };
        cand = function (n) { if (!inBox(n) || isDoor(n)) return false; if (only) return only.indexOf(n) >= 0 && !!(P1[n] & 0x3FF); if (P1[n] & 0x3FF) return true; return !common(P0[n] & 0x3FF); };
        rare = function (n) { return !only && n >= 0 && n < N && inBox(n) && !common(P0[n] & 0x3FF) && !isDoor(n); };
        body = function (n) { return rare(n); };
      }
      if (!cand(i) && !box) { top('Nothing to pick up on that square. Click right on a pot, table, bed, crate or other piece, or drag a box around it.'); return; }
      


      var floorsRoom = []; Object.keys(cnt).forEach(function (v) { v = +v; if (v && common(v)) floorsRoom.push(v); }); floorsRoom.sort(function (p, q2) { return cnt[q2] - cnt[p]; }); floorsRoom = floorsRoom.slice(0, 32);
      var floorsAll = function (n) { var nx0 = n % Wm, ny0 = Math.floor(n / Wm), out = [];
        for (var r = 1; r <= 3 && out.length < 6; r++) for (var dy = -r; dy <= r; dy++) for (var dx = -r; dx <= r; dx++) { if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue; var X = nx0 + dx, Y = ny0 + dy, m2 = Y * Wm + X;
          if (X < 0 || Y < 0 || X >= Wm || Y >= Hm) continue; var v = P0[m2] & 0x3FF; if (v && common(v) && !(P1[m2] & 0x3FF) && out.indexOf(v) < 0) out.push(v); }
        return out.length ? out : null; };
      /* a top-layer tile as it is drawn now: a piece set down earlier lives in a spare tile the game's own sheet shows blank */
      var topPx = function (v) { if (M) return tileRgba(C, fam.banks[v >> 8], v & 255); var t = tilePx(banks[v >> 8], v & 255); if (!t) return null; var o = []; for (var q = 0; q < 1024; q++) o.push([t[q * 4], t[q * 4 + 1], t[q * 4 + 2], t[q * 4 + 3]]); return o; };
      var MK = M && !box ? (M.kMK = M.kMK || {}) : {}, maskOf = function (n) { if (MK[n]) return MK[n]; var m = new Uint8Array(1024), v1 = P1[n] & 0x3FF, v0 = P0[n] & 0x3FF;
        if (v1) { var a1 = topPx(v1); if (a1) for (var q = 0; q < 1024; q++) if (a1[q][3] > 0) m[q] = 1; }
        if (rare(n) && v0) { var fl0 = (floorsAll(n) || []).concat(floorsRoom.filter(function (v) { return (floorsAll(n) || []).indexOf(v) < 0; })); if (!fl0.length) fl0 = null; var f0 = fl0 ? floorFor(C, fam, v0, fl0) : null; if (f0 === null && fl0) f0 = fl0[0];
          var b0 = tileRgb(rawSheet(C, fam.banks[v0 >> 8]), v0 & 255); if (f0 !== null) { var fp0 = tileRgb(rawSheet(C, fam.banks[f0 >> 8]), f0 & 255), mm = FF4POTS.cutMask(b0, fp0); for (q = 0; q < 1024; q++) if (mm[q]) {
             
            var r0 = b0[q][0] / Math.max(1, fp0[q][0]), r1 = b0[q][1] / Math.max(1, fp0[q][1]), r2 = b0[q][2] / Math.max(1, fp0[q][2]), lo = Math.min(r0, r1, r2), hi = Math.max(r0, r1, r2);
            if (!(hi <= 0.95 && lo >= 0.45 && hi - lo <= 0.1 && Math.abs(b0[q][0] - fp0[q][0]) + Math.abs(b0[q][1] - fp0[q][1]) + Math.abs(b0[q][2] - fp0[q][2]) <= 110)) m[q] = 1; } } else for (q = 0; q < 1024; q++) m[q] = 1; }
        return (MK[n] = m); };
      var PX = M && !box ? (M.kPX = M.kPX || {}) : {}, pixOf = function (n) { if (PX[n]) return PX[n]; var v1 = P1[n] & 0x3FF, v0 = P0[n] & 0x3FF, b0 = v0 ? tileRgb(rawSheet(C, fam.banks[v0 >> 8]), v0 & 255) : null, a1 = v1 ? topPx(v1) : null, o = [];
        for (var q = 0; q < 1024; q++) o.push(a1 && a1[q][3] > 0 ? a1[q] : b0 ? b0[q] : [0, 0, 0]); return (PX[n] = o); };
      var touch = function (a, b, d) { var ma = maskOf(a), mb = maskOf(b), n = 0, sim = 0, ca = pixOf(a), cb = pixOf(b);
        /* one pixel in from the edge: the cut-out's clean-up trims the outermost row */
        for (var k = 0; k < 32; k++) { var pa = d[0] ? (d[0] > 0 ? k * 32 + 30 : k * 32 + 1) : (d[1] > 0 ? 960 + k : 32 + k), pb = d[0] ? (d[0] > 0 ? k * 32 + 1 : k * 32 + 30) : (d[1] > 0 ? 32 + k : 960 + k); if (ma[pa] && mb[pb]) { n++; var ea = d[0] ? (d[0] > 0 ? k * 32 + 31 : k * 32) : (d[1] > 0 ? 992 + k : k), eb = d[0] ? (d[0] > 0 ? k * 32 : k * 32 + 31) : (d[1] > 0 ? k : 992 + k);
          if (Math.abs(ca[ea][0] - cb[eb][0]) + Math.abs(ca[ea][1] - cb[eb][1]) + Math.abs(ca[ea][2] - cb[eb][2]) <= 120) sim++; } }
        if (window.__dbg) console.log('touch', a % Wm, Math.floor(a / Wm), '->', b % Wm, Math.floor(b / Wm), n, 'sim', sim, 'masks', ma.reduce(function (s2, z) { return s2 + z; }, 0), mb.reduce(function (s2, z) { return s2 + z; }, 0));
        return n >= 20 && sim >= n * 0.5; };   /* and the colours carry on across the edge: a wall pillar or a jar set against a bookcase does not */   /* most of the shared edge drawn on both sides: one thing, not a thing beside a window */
      var wasCut = false, cx = i % Wm, cy = Math.floor(i / Wm), seen = {}, st = [i], g = [], gx0 = cx, gx1 = cx, gy0 = cy, gy1 = cy; seen[i] = 1;   /* a piece is at most 7 x 6 squares */
      if (box) { st = []; g = []; for (var by = box[1]; by <= box[3]; by++) for (var bx = box[0]; bx <= box[2]; bx++) { var bn = by * Wm + bx; seen[bn] = 1; if (cand(bn)) g.push(bn); } if (!g.length) { top('Nothing drawn in that box to pick up.'); return; } }
      while (st.length) { var u = st.pop(), ux = u % Wm, uy = Math.floor(u / Wm); g.push(u);
        [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) { var nx = ux + d[0], ny = uy + d[1], n = ny * Wm + nx; if (nx < 0 || ny < 0 || nx >= Wm || ny >= Hm || seen[n]) return; if (d[1] && newRun(ux, Math.max(uy, ny))) return; if (!box && SCN && SCN.kind[n] === '' && !(P1[n] & 0x3FF)) return;
          if (Math.max(gx1, nx) - Math.min(gx0, nx) > 6 || Math.max(gy1, ny) - Math.min(gy0, ny) > 5) { if (cand(n) && touch(u, n, d)) wasCut = true; return; }   /* too big: the piece is cut off here */   /* nor a square the finder sees as plain wall or floor */ if (window.__dbg && !cand(n)) console.log('notcand', nx, ny, P0[n] & 0x3FF, cnt[P0[n] & 0x3FF], hit ? hit[n] : '-', P1[n] & 0x3FF); if (cand(n) && touch(u, n, d)) { seen[n] = 1; st.push(n); gx0 = Math.min(gx0, nx); gx1 = Math.max(gx1, nx); gy0 = Math.min(gy0, ny); gy1 = Math.max(gy1, ny); } }); }
      var x0 = Wm, y0 = Hm, x1 = 0, y1 = 0; g.forEach(function (n) { var gx = n % Wm, gy = Math.floor(n / Wm); x0 = Math.min(x0, gx); y0 = Math.min(y0, gy); x1 = Math.max(x1, gx); y1 = Math.max(y1, gy); });
      var w = x1 - x0 + 1, hh = y1 - y0 + 1, p0 = new Array(w * hh).fill(null), p1 = new Array(w * hh).fill(null), fl = new Array(w * hh).fill(null), hv = new Array(w * hh).fill(null);
      /* the floor around: plain tiles you can walk on next to the piece, nearest first */
      var floors = function (n) { var nx0 = n % Wm, ny0 = Math.floor(n / Wm), out = [];
        for (var r = 1; r <= 3 && out.length < 4; r++) for (var dy = -r; dy <= r; dy++) for (var dx = -r; dx <= r; dx++) { if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue; var X = nx0 + dx, Y = ny0 + dy, m2 = Y * Wm + X;
          if (X < 0 || Y < 0 || X >= Wm || Y >= Hm || seen[m2]) continue; var v = P0[m2] & 0x3FF; if (v && !(P1[m2] & 0x3FF) && (wallOK ? common(v) : (!hit || !(hit[m2] & 1))) && !cand(m2) && out.indexOf(v) < 0) out.push(v); }
        return out.length ? out : null; };
      

      var wallOK = false, floorsTop = floors;
      floors = function (n) { var X = n % Wm, Y = Math.floor(n / Wm), open = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(function (d) { var a = X + d[0], b = Y + d[1], m2 = b * Wm + a; return a >= 0 && b >= 0 && a < Wm && b < Hm && !seen[m2] && hit && !(hit[m2] & 1) && !(P1[m2] & 0x3FF); });
        wallOK = !open; var r = floorsTop(n); if (!r && !wallOK) { wallOK = true; r = floorsTop(n); } wallOK = false; return r; };
      

      var VP = {}, VPo = {}; for (var vq = Wm; vq < N; vq++) { VP[(P0[vq - Wm] & 0x3FF) * 1024 + (P0[vq] & 0x3FF)] = 1; if (!(P1[vq] & 0x3FF)) VPo[(P0[vq - Wm] & 0x3FF) * 1024 + (P0[vq] & 0x3FF)] = 1; }   /* VPo: pairs seen with nothing drawn on top */
      /* the tile the room itself would put here: one that sits next to each neighbour the same way somewhere else in the room (nothing drawn
         on top), most used first. Neighbours that are pieces (a jar, a pillar top) don't count, open ground and the room's own walls do. */
      var HPo = {}; for (var hq = 0; hq < N; hq++) if (hq % Wm && !(P1[hq] & 0x3FF) && !(P1[hq - 1] & 0x3FF)) HPo[(P0[hq - 1] & 0x3FF) * 1024 + (P0[hq] & 0x3FF)] = 1;
      var VPc = {}; for (var vq2 = Wm; vq2 < N; vq2++) if (!(P1[vq2] & 0x3FF) && !(P1[vq2 - Wm] & 0x3FF)) VPc[(P0[vq2 - Wm] & 0x3FF) * 1024 + (P0[vq2] & 0x3FF)] = 1;
      var tilesByUse = Object.keys(cnt).map(Number).filter(function (v) { return v; }).sort(function (p, q2) { return cnt[q2] - cnt[p]; });
      var AVG = {}, avgOf = function (v) { if (AVG[v]) return AVG[v]; var t2 = tileRgb(rawSheet(C, fam.banks[v >> 8]), v & 255), s3 = [0, 0, 0]; if (t2) for (var z = 0; z < 1024; z++) { s3[0] += t2[z][0] / 1024; s3[1] += t2[z][1] / 1024; s3[2] += t2[z][2] / 1024; } return (AVG[v] = s3); };
      function ctxFill(n, test) { var X = n % Wm, Y = Math.floor(n / Wm), cons = [];
        [[-1, 0], [1, 0], [0, -1], [0, 1]].forEach(function (d) { var a = X + d[0], b = Y + d[1], m2 = b * Wm + a; if (a < 0 || b < 0 || a >= Wm || b >= Hm || seen[m2] || (P1[m2] & 0x3FF) || isDoor(m2)) return;
          var v = P0[m2] & 0x3FF, op = hit && !(hit[m2] & 1); if (!v || !(common(v) || op)) return; cons.push([d, v, op]); });
        var fits = function (c, cs) { return cs.every(function (k) { var d = k[0], v = k[1]; return d[0] ? (d[0] < 0 ? HPo[v * 1024 + c] : HPo[c * 1024 + v]) : (d[1] < 0 ? VPc[v * 1024 + c] : VPc[c * 1024 + v]); }); };
        if (test !== undefined) return cons.length ? fits(test, cons) : null;   /* does the tile already there sit right with its neighbours? */
        var pick = function (ok, cs) { for (var t = 0; t < tilesByUse.length; t++) { var c = tilesByUse[t]; if (ok(c) && fits(c, cs)) return c; } return null; };
        var isOpen = function (c) { return !inPiece[c] && (!!openTile[c] || (!!openAny[c] && !blockedAny[c])); }, plain = function (c) { return !inPiece[c] && (common(c) || !!openTile[c]); };   /* never another piece (a bed, a bookcase) */
        var r = null, opens = cons.filter(function (k) { return k[2]; });
        if (opens.length || !cons.length) {   /* a repeating floor (the inn rug): the same tile two or four squares away, if it fits */
          [[2, 0], [-2, 0], [0, 2], [0, -2], [4, 0], [-4, 0], [0, 4], [0, -4], [2, 2], [-2, 2], [2, -2], [-2, -2]].some(function (d) { var a = X + d[0], b = Y + d[1], m2 = b * Wm + a;
            if (a < 0 || b < 0 || a >= Wm || b >= Hm || seen[m2] || (P1[m2] & 0x3FF) || !hit || (hit[m2] & 1)) return false; var c = P0[m2] & 0x3FF; if (isOpen(c) && fits(c, cons)) { r = c; return true; } return false; });
          if (r !== null || !cons.length) return r;
          /* every tile that fits, the one whose colour is nearest the open ground beside it (rug next to rug, not a stone panel) */
          var want = [0, 0, 0]; opens.forEach(function (k) { var av = avgOf(k[1]); for (var z = 0; z < 3; z++) want[z] += av[z] / opens.length; });
          var bd = 1e9; tilesByUse.forEach(function (c) { if (!isOpen(c) || !fits(c, cons)) return; var av = avgOf(c), dd = Math.abs(av[0] - want[0]) + Math.abs(av[1] - want[1]) + Math.abs(av[2] - want[2]); if (dd < bd) { bd = dd; r = c; } });
          if (r === null) { var best = -1;   /* nothing fits every side: the open tile that fits the most sides (open ground counts double), most used first */
            tilesByUse.forEach(function (c) { if (!isOpen(c)) return; var sc = 0, so = 0; cons.forEach(function (k) { if (fits(c, [k])) { sc += k[2] ? 2 : 1; if (k[2]) so++; } }); if (so && sc > best) { best = sc; r = c; } }); } }   /* open ground beside it: mend with open ground (the rug, not the outer wall) */
        if (r === null) r = pick(plain, cons);
        return r; }
      function rowFloors(n) { var X = n % Wm, Y = Math.floor(n / Wm), out = [];
        var Ya = -1, Yb = -1, t; for (t = Y - 1; t >= 0 && t >= Y - 8; t--) if (!seen[t * Wm + X]) { Ya = t; break; } for (t = Y + 1; t < Hm && t <= Y + 8; t++) if (!seen[t * Wm + X]) { Yb = t; break; }
        /* the same band: above (or below) the neighbour is the same tile as above (or below) this square, so a room's wall is never mended
           with the outer wall next to it */
        var up = Y > 0 && !seen[(Y - 1) * Wm + X] ? P0[(Y - 1) * Wm + X] & 0x3FF : -1, dn = Y < Hm - 1 && !seen[(Y + 1) * Wm + X] ? P0[(Y + 1) * Wm + X] & 0x3FF : -1;
        var band = function (a) { var v = P0[Y * Wm + a] & 0x3FF;
          if (up >= 0 || dn >= 0) return (up < 0 || VP[up * 1024 + v]) && (dn < 0 || VP[v * 1024 + dn]);   /* the room has this tile right under that one somewhere */
          if (Ya < 0 && Yb < 0) return true; return (Ya >= 0 && (P0[Ya * Wm + a] & 0x3FF) === (P0[Ya * Wm + X] & 0x3FF)) || (Yb >= 0 && (P0[Yb * Wm + a] & 0x3FF) === (P0[Yb * Wm + X] & 0x3FF)); };
        [-1, 1].forEach(function (s) { for (var k = 1; k <= 8; k++) { var a = X + s * k, m2 = Y * Wm + a; if (a < 0 || a >= Wm) return; if (seen[m2]) continue;
          var v = P0[m2] & 0x3FF; if (v && !(P1[m2] & 0x3FF) && !isDoor(m2) && !cand(m2) && (common(v) || (hit && !(hit[m2] & 1))) && band(a)) { if (out.indexOf(v) < 0) out.push(v); return; } } });
        return out.length ? out : null; }
      g.forEach(function (n) { var k = (Math.floor(n / Wm) - y0) * w + (n % Wm - x0); if (P1[n] & 0x3FF) p1[k] = P1[n] & 0x3FF; if (body(n) || rare(n)) { p0[k] = P0[n] & 0x3FF; fl[k] = floors(n); } hv[k] = hit && (hit[n] & 1) && (hit[n] & 0xE0) === 0 ? 1 : 0; });
      var RCH = (SCN || {}).reach;   /* a wall square is often not marked blocked, it is just out of reach: that is not ground people walk on */
      var openTile = {}; if (hit) for (var q = 0; q < Wm * Hm; q++) if (!(hit[q] & 1) && !(P1[q] & 0x3FF) && !seen[q] && (!RCH || RCH[q])) openTile[P0[q] & 0x3FF] = (openTile[P0[q] & 0x3FF] || 0) + 1;
      var openAny = {}; Object.keys(openTile).forEach(function (t) { openAny[t] = 1; });
      var blockedAny = {}; if (hit) for (q = 0; q < N; q++) if (hit[q] & 1) blockedAny[P0[q] & 0x3FF] = 1;
      var inPiece = {}; p0.forEach(function (v) { if (v !== null && !common(v)) inPiece[v] = 1; });   /* never mend a hole with a bit of the thing just lifted */
      Object.keys(openTile).forEach(function (t) { if (openTile[t] < 3) delete openTile[t]; });
      var o = { w: w, h: hh, pl: [p0, p1], fl: fl, hit: hv, kind: 'decor', name: 'Picked up', n: g.length };
      /* v0.9.30: the piece is kept by the pixel (what differs from the tile that goes back in its place), so it sets down anywhere without
         its old floor and without using a blank tile per square until it is placed */
      var Sc0 = SCN, topP = {}, PRT = [], mendT = {}, nulA = [], plainSq = {};   /* plainSq: the finder sees only wall or floor on the ground layer there (a headboard's wall) */
      if (Sc0) g.forEach(function (n) { if ((Sc0.kind[n] === '' || (Sc0.kind[n] === 'full' && !(n >= Wm && seen[n - Wm] && g.indexOf(n - Wm) >= 0))) && (P1[n] & 0x3FF)) plainSq[(Math.floor(n / Wm) - y0) * w + (n % Wm - x0)] = 1; });   /* ...or the finder only guessed: under the head of a bed the ground layer is the wall or the rug */
      var sqOf = {}; g.forEach(function (n) { sqOf[(Math.floor(n / Wm) - y0) * w + (n % Wm - x0)] = n; });
      for (var kk = 0; kk < w * hh; kk++) { PRT.push([]); nulA.push(null); }
      g.forEach(function (n) { var k = (Math.floor(n / Wm) - y0) * w + (n % Wm - x0); if (P1[n] & 0x3FF) topP[k] = partsOf(C, fam, P1[n]); });
      /* what goes back where it stood: the floor, and the square opens up. Worked out first, done after (nothing is changed for M) */
      var acts = [];
      g.forEach(function (n) { var k = (Math.floor(n / Wm) - y0) * w + (n % Wm - x0), A = { n: n, l1: !!(P1[n] & 0x3FF), set: null, hv: null }; acts.push(A);
        if (p0[k] !== null && !plainSq[k]) { var f = ctxFill(n); if (window.__dbg) console.log('touch mend', n % Wm, Math.floor(n / Wm), 'ctx', f, 'fl', JSON.stringify(fl[k]));
          var nX = n % Wm, nY = Math.floor(n / Wm), upN = n - Wm;
          /* nothing fits and the square above is wall (blocked, or out of reach): the tile the room most often puts under that one */
          if (f === null && RCH && hit && nY > 0 && !seen[upN] && ((hit[upN] & 1) || !RCH[upN])) { var upV = P0[upN] & 0x3FF, bu = 0; Object.keys(cnt).forEach(function (t) { t = +t; if (t && VP[upV * 1024 + t] && !inPiece[t] && !openTile[t] && cnt[t] > bu) { bu = cnt[t]; f = t; } }); }
          if (f === null && RCH) {   /* nothing in the room fits (a rug whose pattern never repeats): the nearest ground people walk on */
            for (var rr = 1; rr <= 4 && f === null; rr++) [[-rr, 0], [rr, 0], [0, -rr], [0, rr], [-rr, -rr], [rr, -rr], [-rr, rr], [rr, rr]].some(function (d) { var a2 = nX + d[0], b2 = nY + d[1], m3 = b2 * Wm + a2;
              if (a2 < 0 || b2 < 0 || a2 >= Wm || b2 >= Hm || seen[m3] || !RCH[m3] || (hit[m3] & 1) || (P1[m3] & 0x3FF)) return false; var v3 = P0[m3] & 0x3FF; if (inPiece[v3]) return false; f = v3; return true; }); }
          if (f === null && fl[k]) { var flo = fl[k].filter(function (v) { return openTile[v] && !inPiece[v] && !blockedAny[v]; }); if (flo.length) { f = floorFor(C, fam, p0[k], flo); if (f === null) f = flo[0]; } }   /* only ground people walk on everywhere (no stone panel from the wall) */
          if (f === null) { f = fl[k] ? floorFor(C, fam, p0[k], fl[k]) : null; if (f === null && fl[k]) f = fl[k][0]; } if (Sc0 && Sc0.kind[n] === 'part' && Sc0.bg[n] >= 0 && common(Sc0.bg[n])) f = Sc0.bg[n];   /* the finder knows the plain tile it was drawn on */
          mendT[k] = f; if (f !== null) { A.set = f; if (hit && (hit[n] & 0xE0) === 0) A.hv = openTile[f] || !common(f) ? hit[n] & ~1 : hit[n] | 1; } }   /* mended wall stays a wall */
        else { var cur = P0[n] & 0x3FF, upT = n >= Wm && !seen[n - Wm] ? P0[n - Wm] & 0x3FF : -1;
          /* the ground hidden under a top-layer piece can be a stand-in (cobble in the wall row behind a bookcase): if that tile never sits under
             the one above it anywhere else in the room, mend it from the same row instead */
          if (!only && !plainSq[k] && ((upT >= 0 && !VPo[upT * 1024 + cur]) || (!common(cur) && !openTile[cur]) || ctxFill(n, cur) === false)) { var cf2 = ctxFill(n), rf = cf2 !== null ? [cf2] : rowFloors(n); if (rf) { A.set = rf[0]; if (hit && (hit[n] & 0xE0) === 0 && common(rf[0]) && !openTile[rf[0]]) A.hv = hit[n] | 1; } }
          else if (hv[k] && hit && (hit[n] & 0xE0) === 0 && openTile[cur]) A.hv = hit[n] & ~1; } });   /* the ground left behind is one people walk on elsewhere: open it */
      /* the room's plain tiles: common ones, and any the finder sees as bare wall or floor with nothing on top */
      var plainT = [], plainSeen = {}; tilesByUse.forEach(function (tv) { if (common(tv) && !plainSeen[tv]) { plainSeen[tv] = 1; plainT.push(tv); } });
      if (Sc0) for (var qp = 0; qp < N; qp++) { var tvp = P0[qp] & 0x3FF; if (tvp && !plainSeen[tvp] && Sc0.kind[qp] === '' && !(P1[qp] & 0x3FF) && !seen[qp]) { plainSeen[tvp] = 1; plainT.push(tvp); } }
      var near = function (A, B, d) { return Math.abs(A[d * 4] - B[d * 4]) + Math.abs(A[d * 4 + 1] - B[d * 4 + 1]) + Math.abs(A[d * 4 + 2] - B[d * 4 + 2]) <= 12; };
      var tpxC = {}, tpx = function (tv) { if (tpxC[tv] === undefined) tpxC[tv] = tilePx(rawSheet(C, fam.banks[tv >> 8]), tv & 255); return tpxC[tv]; };
      var badC = {}, candBad = function (tv) { if (badC[tv] !== undefined) return badC[tv]; var tC = tpx(tv), sq = 0, on = 0; if (!tC) return (badC[tv] = true);
        for (var k9 = 0; k9 < w * hh; k9++) { if (p0[k9] === null || plainSq[k9]) continue; sq++; var a9 = tpx(p0[k9]), b9 = mendT[k9] !== null && mendT[k9] !== undefined ? tpx(mendT[k9]) : null, n9 = 0; if (!a9) continue;
          n9 = HOST.near(a9, tC, b9); if (n9 >= 40) on++; }
        return (badC[tv] = on > Math.max(2, sq / 3)); };
      for (kk = 0; kk < w * hh; kk++) {
        if (p0[kk] !== null && !plainSq[kk]) { var bT = p0[kk], fT = mendT[kk], part = { ls: fam.banks[bT >> 8], lt: bT & 255, solid: 1 };
          if (fT !== null && fT !== undefined && fT !== bT && typeof FF4PIECES !== 'undefined') { var tA = tilePx(rawSheet(C, fam.banks[bT >> 8]), bT & 255), tB = tilePx(rawSheet(C, fam.banks[fT >> 8]), fT & 255);
            if (tA && tB) { var dm = new Uint8Array(1024), dc = 0; for (var dq = 0; dq < 1024; dq++) dm[dq] = Math.abs(tA[dq * 4] - tB[dq * 4]) + Math.abs(tA[dq * 4 + 1] - tB[dq * 4 + 1]) + Math.abs(tA[dq * 4 + 2] - tB[dq * 4 + 2]) > 12 ? 1 : 0;
              var nS = sqOf[kk]; if (Sc0 && nS !== undefined && Sc0.kind[nS] === 'part' && Sc0.bg[nS] === fT) { var PWq = Sc0.w * 32, Xq = (nS % Wm) * 32, Yq = Math.floor(nS / Wm) * 32; for (dq = 0; dq < 1024; dq++) dm[dq] = Sc0.F[(Yq + (dq >> 5)) * PWq + Xq + (dq & 31)] & 1; }
              /* v0.9.47: a square can sit on two backgrounds (the end of a counter: floor below, wall above). Take out whatever else matches
                 one of the room's own plain tiles at the same spot, when it is a real patch (40+ pixels) and not the whole square */
              var bgRm = 0; plainT.forEach(function (tv) { if (tv === fT || tv === bT || inPiece[tv]) return; var tC = tpx(tv); if (!tC) return;
                if (candBad(tv)) return;   /* it looks like the thing itself (matches on many of its squares): not a background */
                var d2, hitN = 0, keepN = 0; hitN = HOST.near(tA, tC, null, dm); keepN = HOST.near(tA, tA, null, dm) - hitN;
                if (hitN < 40 || keepN < 40) return;
                for (d2 = 0; d2 < 1024; d2++) if (dm[d2] && near(tA, tC, d2)) dm[d2] = 0;
                bgRm++; });
              if (!(Sc0 && nS !== undefined && Sc0.kind[nS] === 'part' && Sc0.bg[nS] === fT) || bgRm) FF4PIECES.clean(dm, 12, 1025);
              for (dq = 0; dq < 1024; dq++) dc += dm[dq]; if (dc >= 12 && dc < 1024) part.mk = FF4PIECES.hex(dm); } }
          PRT[kk].push(part); }
        if (topP[kk]) PRT[kk] = PRT[kk].concat(topP[kk]); PRT[kk] = FF4POTS.prune(function (nm, t) { return tileRgba(C, nm, t); }, PRT[kk]); }
      if (M) return { g: g, x0: x0, y0: y0, w: w, h: hh, parts: PRT, hit: hv, cut: wasCut };
      if (only && S.st.placed && S.st.placed[key]) { S.st.placed[key] = S.st.placed[key].filter(function (L) { return gsq(L).indexOf(i) < 0; }); if (!S.st.placed[key].length) delete S.st.placed[key]; }
      acts.forEach(function (A) { if (A.l1) setCell(1, A.n, 0); if (A.set !== null) setCell(0, A.n, A.set); if (A.hv !== null && hent) setHit(A.n, A.hv); });
      var o2 = { w: w, h: hh, pl: [nulA.slice(), nulA.slice()], parts: PRT, hit: hv, kind: 'decor', name: 'Picked up', lifted: 1 };
      S.clip = { w: w, h: hh, pl: [nulA.slice(), nulA.slice()], parts: PRT, hit: hv.slice(), fam: fam ? fam.fam : '', from: 'object', src: o2 };
      S.tool = 'paste'; S.moveSel = null; PSC = null; PHL = {};
      save(); render();
      top('Picked up a ' + w + ' × ' + hh + ' piece. Move the mouse and click to set it down anywhere.');
    }
    

    function freeClip() { return S.clip && S.clip.src && S.clip.src.kind === 'decor' && (S.free !== false || !!S.clip.parts); }
    function clipParts(cl) { if (cl.parts) return cl.parts; var out = []; for (var k = 0; k < cl.w * cl.h; k++) { var a = [], v0 = cl.pl[0][k];
        if (v0 !== null && v0 !== undefined) a.push({ ls: fam.banks[(v0 & 0x3FF) >> 8], lt: v0 & 255, solid: 1 });
        out.push(a.concat(partsOf(C, fam, cl.pl[1][k] || 0))); } return out; }
    function freeXY(ev) { var r = ov.getBoundingClientRect(), cl = S.clip, g = S.free === false ? 32 : 2, ox = cl.cx !== undefined ? cl.cx : cl.w * 16, oy = cl.cy !== undefined ? cl.cy : cl.h * 16;   /* the thing's middle under the mouse; by the square when free placement is off */
      return [Math.round(((ev.clientX - r.left) / r.width * x.m.w * 32 - ox) / g) * g, Math.round(((ev.clientY - r.top) / r.height * x.m.h * 32 - oy) / g) * g]; }
    function freePic(cl) {   /* the piece alone as a canvas, 32 px a square */
      if (cl._cv) return cl._cv; var cp = clipParts(cl), c = document.createElement('canvas'); c.width = cl.w * 32; c.height = cl.h * 32; var g = c.getContext('2d');
      cp.forEach(function (pp, k) { if (!pp.length) return; var pic = FF4POTS.compose(function (nm, t) { return tileRgba(C, nm, t); }, pp), im = new ImageData(32, 32);
        for (var q = 0; q < 1024; q++) { im.data[q * 4] = pic[q][0]; im.data[q * 4 + 1] = pic[q][1]; im.data[q * 4 + 2] = pic[q][2]; im.data[q * 4 + 3] = pic[q][3]; }
        g.putImageData(im, (k % cl.w) * 32, Math.floor(k / cl.w) * 32); });
      return (cl._cv = c); }
    function freeGhost(ev) { var p = freeXY(ev), c = freePic(S.clip); overlay(null, -1); octx.save(); octx.globalAlpha = 0.85; octx.imageSmoothingEnabled = false;
      octx.drawImage(c, p[0] / 32 * CS, p[1] / 32 * CS, S.clip.w * CS, S.clip.h * CS); octx.restore(); }
    


    function eraseSet(i) { var SS = slotSet(), PL = (S.st.placed || {})[key] || [], U = (S.st.under || {})[key] || {}, sq = {}, n = 0, grew = true, opn = famStat().open; sq[i] = 1;
      while (grew) { grew = false; PL.forEach(function (L0) { var L = gsq(L0); if (L.some(function (m) { return sq[m]; }) && L.some(function (m) { return !sq[m] && SS[cells.pl[1][m] & 0x3FF]; })) { L.forEach(function (m) { if (SS[cells.pl[1][m] & 0x3FF] && !sq[m]) { sq[m] = 1; grew = true; } }); } }); if (Object.keys(sq).length > 60) break; }
      Object.keys(sq).forEach(function (m) { m = +m; var cur = cells.pl[1][m] & 0x3FF; if (!SS[cur]) return; var u = U[m], nv, nh = null;
        if (u) { nv = u[0]; nh = u[1]; }
        else { var e0 = (S.st.cells[key] || {})['0,' + m] !== undefined; nv = e0 ? 0 : x.m.pl[1][m] & 0x3FF;
          if (hit && hent) nh = e0 ? ((hit[m] & 1) && (hit[m] & 0xF0) === 0 && opn[cells.pl[0][m] & 0x3FF] ? hit[m] & ~1 : hit[m]) : C.d[hent.off + m]; }
        setCell(1, m, nv); if (hit && hent && nh !== null && nh !== undefined && (hit[m] & 0xE0) === 0 && (nh & 0xE0) === 0) setHit(m, nh); delete U[m]; n++; });
      if (n && S.st.placed && S.st.placed[key]) { S.st.placed[key] = S.st.placed[key].filter(function (L) { return !gsq(L).some(function (m) { return sq[m]; }); }); if (!S.st.placed[key].length) delete S.st.placed[key]; }
      return n; }
    function eraseClick(i, pid) { if (i < 0) return;
      var n = eraseSet(i);
      if (n) { C.look = {}; PSC = null; PHL = {}; save(); render(); top('Erased what was set down there (' + n + ' square' + (n === 1 ? '' : 's') + '). Undo brings it back.'); return; }
      if (S.clip && S.clip.src && S.clip.src.lifted) S.clip = null;
      var ok = false; try { ok = !!(pid && PSC && liftPiece(pid)); if (!ok) { liftAt(i); ok = !!(S.clip && S.clip.src && S.clip.src.lifted); } } catch (e) { ok = false; }
      if (ok || (S.clip && S.clip.src && S.clip.src.lifted)) { S.clip = null; S.tool = 'erase'; save(); render(); top('Erased it. Undo brings it back.'); }
      else { if (S.tool !== 'erase') { S.tool = 'erase'; render(); } top('Nothing to erase on that square.'); } }
    


    function gsq(G) { return Array.isArray(G) ? G : G.sq; }
    var GPIC = (S.gpic = S.gpic || new Map());
    function grpPic(G) { var c = GPIC.get(G); if (c) return c; var cl = G.clip, cv = document.createElement('canvas'); cv.width = cl.w * 32; cv.height = cl.h * 32; var g = cv.getContext('2d');
      cl.parts.forEach(function (pp, k) { if (!pp || !pp.length) return; var pic = FF4POTS.compose(function (nm, t) { return tileRgba(C, nm, t); }, pp), im = new ImageData(32, 32);
        for (var q = 0; q < 1024; q++) { im.data[q * 4] = pic[q][0]; im.data[q * 4 + 1] = pic[q][1]; im.data[q * 4 + 2] = pic[q][2]; im.data[q * 4 + 3] = pic[q][3]; }
        g.putImageData(im, (k % cl.w) * 32, Math.floor(k / cl.w) * 32); });
      c = { cv: cv, a: g.getImageData(0, 0, cv.width, cv.height).data, glow: null }; GPIC.set(G, c); return c; }
    function groupAt(ev) {   /* the set-down piece under the mouse, the one on top first */
      var PL = (S.st.placed || {})[key]; if (!PL || !PL.length) return null;
      var r = ov.getBoundingClientRect(), mx = Math.floor((ev.clientX - r.left) / r.width * x.m.w * 32), my = Math.floor((ev.clientY - r.top) / r.height * x.m.h * 32);
      for (var n = PL.length - 1; n >= 0; n--) { var G = PL[n]; if (Array.isArray(G) || !G.clip) continue; var W = G.clip.w * 32, H = G.clip.h * 32, lx = mx - G.px, ly = my - G.py; if (lx < -2 || ly < -2 || lx >= W + 2 || ly >= H + 2) continue;
        var P = grpPic(G); for (var d = 0; d < 9; d++) { var X = lx + [0, -2, 2, 0, 0, -2, 2, -2, 2][d], Y = ly + [0, 0, 0, -2, 2, -2, -2, 2, 2][d]; if (X >= 0 && Y >= 0 && X < W && Y < H && P.a[(Y * W + X) * 4 + 3]) return G; } }
      return null; }
    function groupGlow(G) { var P = grpPic(G); if (!P.glow) { var c2 = document.createElement('canvas'); c2.width = P.cv.width; c2.height = P.cv.height; var g2 = c2.getContext('2d'); g2.drawImage(P.cv, 0, 0); g2.globalCompositeOperation = 'source-atop'; g2.fillStyle = 'rgba(255,210,63,.5)'; g2.fillRect(0, 0, c2.width, c2.height); P.glow = c2; }
      overlay(null, -1); octx.save(); octx.imageSmoothingEnabled = false; octx.drawImage(P.glow, G.px / 32 * CS, G.py / 32 * CS, G.clip.w * CS, G.clip.h * CS); octx.restore(); }
    function leafKey(p) { var o = {}; Object.keys(p).sort().forEach(function (k) { if ((k === 'dx' || k === 'dy') && !p[k]) return; o[k] = p[k]; }); return JSON.stringify(o); }
    /* take a set-down piece off the map: its parts leave each square, what else is drawn there stays. Returns how many squares changed. */
    function liftGroup(G) {
      var cl = G.clip, cp = cl.parts, Wm = x.m.w, Hm = x.m.h, PX = G.px, PY = G.py, n = 0, U = (S.st.under || {})[key] || {}, PL = (S.st.placed || {})[key] || [];
      var px = function (nm, t) { return tileRgba(C, nm, t); };
      for (var ty = Math.floor(PY / 32); ty <= Math.floor((PY + cl.h * 32 - 1) / 32); ty++) for (var tx = Math.floor(PX / 32); tx <= Math.floor((PX + cl.w * 32 - 1) / 32); tx++) {
        if (tx < 0 || ty < 0 || tx >= Wm || ty >= Hm) continue; var ti = ty * Wm + tx, add = [];
        for (var k = 0; k < cl.w * cl.h; k++) { if (!cp[k] || !cp[k].length) continue; var ox = PX + (k % cl.w) * 32 - tx * 32, oy = PY + Math.floor(k / cl.w) * 32 - ty * 32; if (Math.abs(ox) >= 32 || Math.abs(oy) >= 32) continue;
          cp[k].forEach(function (p) { add.push(Object.assign({}, p, { dx: (p.dx || 0) + ox, dy: (p.dy || 0) + oy })); }); }
        if (!add.length) continue;
        var cur = FF4POTS.flat(partsOf(C, fam, cells.pl[1][ti])), keys = cur.map(leafKey), took = 0;
        FF4POTS.flat(add).forEach(function (a) { var at = keys.lastIndexOf(leafKey(a)); if (at >= 0) { keys.splice(at, 1); cur.splice(at, 1); took++; } });
        if (!took) continue;
        var others = PL.some(function (L) { return L !== G && gsq(L).indexOf(ti) >= 0; }), u = U[ti], nv = null;
        if (!cur.length) nv = 0;
        else if (u && !others) nv = u[0];   /* nothing else was set down here: the square is the game's again */
        else if (cur.length === 1 && cur[0].ls && !cur[0].mk && !cur[0].dx && !cur[0].dy && !cur[0].solid && fam.banks.indexOf(cur[0].ls) >= 0 && !((S.st.cuts || {})[C.name] || []).some(function (q) { return q.ss === cur[0].ls && q.st === cur[0].lt; })) nv = fam.banks.indexOf(cur[0].ls) * 256 + cur[0].lt;
        else { nv = compSlot(C, fam, cur); if (nv === null) continue; delete C.sheets[fam.banks[nv >> 8]]; }
        setCell(1, ti, nv); n++;
        if (!others) { if (u && hit && hent && (hit[ti] & 0xE0) === 0 && (u[1] & 0xE0) === 0) setHit(ti, u[1]); delete U[ti]; }
      }
      if (S.st.placed && S.st.placed[key]) { S.st.placed[key] = S.st.placed[key].filter(function (L) { return L !== G; }); if (!S.st.placed[key].length) delete S.st.placed[key]; }
      C.look = {}; PSC = null; PHL = {}; return n; }
    function pickGroup(G) {
      var cl = G.clip, n = liftGroup(G); if (!n) return false;
      var nul = cl.parts.map(function () { return null; }), o = { w: cl.w, h: cl.h, pl: [nul, nul.slice()], parts: cl.parts, hit: cl.hit || nul.map(function () { return 0; }), kind: 'decor', name: 'Picked up', lifted: 1, cx: cl.cx, cy: cl.cy };
      S.clip = { w: cl.w, h: cl.h, pl: [nul.slice(), nul.slice()], parts: cl.parts, hit: o.hit.slice(), cx: cl.cx, cy: cl.cy, fam: fam.fam, from: 'object', src: o };
      S.tool = 'paste'; S.moveSel = null; save(); render(); top('Picked it up. Move the mouse and click to set it down anywhere.'); return true; }
    function freePlace(PX, PY) {
       
      var LP = S.lastPlace; if (LP && LP.key === key && LP.src === (S.clip.src || S.clip) && Math.abs(LP.x - PX) < 8 && Math.abs(LP.y - PY) < 8 && (LP.sq || []).some(function (m) { return slotSet()[cells.pl[1][m] & 0x3FF]; })) { top('That one is already set down right here. Move the mouse to set down another.'); return; }
      S.lastPlace = { key: key, src: S.clip.src || S.clip, x: PX, y: PY };
      var cl = S.clip, cp = clipParts(cl), Wm = x.m.w, Hm = x.m.h, miss = 0, n = 0, touched = [], SS0 = slotSet(), UN = ((S.st.under = S.st.under || {})[key] = S.st.under[key] || {});
      for (var ty = Math.floor(PY / 32); ty <= Math.floor((PY + cl.h * 32 - 1) / 32); ty++) for (var tx = Math.floor(PX / 32); tx <= Math.floor((PX + cl.w * 32 - 1) / 32); tx++) {
        if (tx < 0 || ty < 0 || tx >= Wm || ty >= Hm) continue; var ti = ty * Wm + tx, parts = partsOf(C, fam, cells.pl[1][ti]), added = false, cover = 0;
        for (var k = 0; k < cl.w * cl.h; k++) { if (!cp[k].length) continue; var ox = PX + (k % cl.w) * 32 - tx * 32, oy = PY + Math.floor(k / cl.w) * 32 - ty * 32; if (Math.abs(ox) >= 32 || Math.abs(oy) >= 32) continue;
          cp[k].forEach(function (p) { parts.push(Object.assign({}, p, { dx: (p.dx || 0) + ox, dy: (p.dy || 0) + oy })); }); added = true;
          if (cl.hit && cl.hit[k] & 1) cover += (32 - Math.abs(ox)) * (32 - Math.abs(oy)); }
        if (!added) continue;
        var v = compSlot(C, fam, parts); if (v === null) { miss++; continue; }
        var c1 = cells.pl[1][ti] & 0x3FF; if (!SS0[c1]) UN[ti] = [c1, hit ? hit[ti] : 0];
        setCell(1, ti, v); n++; touched.push(ti); delete C.sheets[fam.banks[v >> 8]]; C.look = {};
        if (cover >= 512 && hit && hent && (hit[ti] & 0xE0) === 0) setHit(ti, 1);
      }
      if (S.lastPlace) S.lastPlace.sq = touched;
      if (touched.length > 0) { S.st.placed = S.st.placed || {}; var PL = S.st.placed[key] = S.st.placed[key] || []; PL.push({ sq: touched, px: PX, py: PY, clip: { w: cl.w, h: cl.h, parts: cp, hit: cl.hit ? cl.hit.slice() : null, cx: cl.cx, cy: cl.cy } }); if (PL.length > 250) PL.shift(); }
      if (cl.src && cl.src.lifted && !miss) { S.clip = null; S.tool = 'lift'; }   /* a picked-up thing is set down once; Pick up is ready for the next one */
      save(); render();
      top(miss ? 'Placed, but ' + miss + ' square' + (miss === 1 ? ' was' : 's were') + ' left out: this place has no blank tile left.' : 'Placed it freely (' + n + ' square' + (n === 1 ? '' : 's') + ' touched).');
    }
    function smartFlush() {   /* paint the material on the squares just touched; the edges around them follow */
      if (!stroke || !stroke.smart || !stroke.pend.length) return;
      var ch = FF4AUTO.paint(AM, stroke.pics, x.m.w, x.m.h, stroke.pend, S.mat); stroke.pend = [];
      Object.keys(ch).forEach(function (j) { j = +j; setCell(0, j, ch[j]); drawCell(j); });
    }
    ov.addEventListener('pointermove', function (ev) {
      var i = cellAt(ev);
      var who = i >= 0 && S.mode === 'look' ? personAt(i) : null, tr = i >= 0 && S.mode === 'look' && !who ? chestAt(i) : null, dr = i >= 0 && S.mode === 'look' && !who && !tr ? doorAt(i) : null;
      if (hover) hover.textContent = i >= 0 ? 'Square ' + (i % x.m.w) + ', ' + Math.floor(i / x.m.w) + (wflag ? ' · ' + kindOf(cells.pl[0][i]) : '') + (S.moving ? ': click to move them here' : S.adding ? ': click to put the new person here' : who ? ': someone’s here, click to see what they say' : tr ? ': ' + (tr.kind ? 'a chest' : 'a hidden item') + ' with ' + (tr.item === 0xffff ? tr.gil + ' gil' : itemName(tr.item)) : dr ? ': leads to ' + placeLabel((S.st.door[dr.id] || dr).target) : (isWorldArea() && entAt(i % x.m.w, Math.floor(i / x.m.w)) ? ': way in to ' + placeLabel(entAt(i % x.m.w, Math.floor(i / x.m.w)).map) : '')) : '';
      ov.style.cursor = who || tr || dr || S.moving || S.adding ? 'pointer' : '';
      if (!stroke && S.mode === 'paint' && tool === 'move' && S.moveSel && S.moveSel.key === key && i >= 0) { var ms = S.moveSel; overlay([i % x.m.w, Math.floor(i / x.m.w), Math.min(x.m.w - 1, i % x.m.w + ms.w - 1), Math.min(x.m.h - 1, Math.floor(i / x.m.w) + ms.h - 1)], -1, ms.clip); return; }
      if (!stroke && S.mode === 'paint' && tool === 'paste' && freeClip()) { freeGhost(ev); return; }
      if (!stroke && S.mode === 'paint' && (tool === 'lift' || tool === 'erase')) { var G0 = groupAt(ev); if (G0) { groupGlow(G0); ov.style.cursor = tool === 'erase' ? 'pointer' : 'grab'; return; }
        var pid0 = pieceAt(ev), psq0 = placedAt(i); if (psq0 && placedWins(psq0, pid0)) { var Scp = pieceScan(); if (Scp) { Scp.pl = Scp.pl || {}; var rp = Scp.pl[i]; if (rp === undefined) { try { rp = liftAt(i, setBox(psq0), { w: x.m.w, h: x.m.h, pl: cells.pl, hit: hit, sc: Scp }, psq0) || null; } catch (e) { rp = null; } psq0.forEach(function (n) { Scp.pl[n] = rp; }); } if (rp) { bigGlow(rp); ov.style.cursor = tool === 'erase' ? 'pointer' : 'grab'; return; } } }
        if (pid0) { pieceGlow(pid0); ov.style.cursor = tool === 'erase' ? 'pointer' : 'grab'; return; } var big0 = bigAt(i); if (big0) { bigGlow(big0); ov.style.cursor = tool === 'erase' ? 'pointer' : 'grab'; return; } }
      if (!stroke) { if (S.mode === 'paint' && tool === 'paste' && S.clip && i >= 0) overlay([i % x.m.w, Math.floor(i / x.m.w), Math.min(x.m.w - 1, i % x.m.w + S.clip.w - 1), Math.min(x.m.h - 1, Math.floor(i / x.m.w) + S.clip.h - 1)]); else if (S.mode === 'paint' && tool === 'pencil' && (S.bsize || 1) > 1 && i >= 0) overlay([i % x.m.w, Math.floor(i / x.m.w), Math.min(x.m.w - 1, i % x.m.w + S.bsize - 1), Math.min(x.m.h - 1, Math.floor(i / x.m.w) + S.bsize - 1)]); else overlay(null, i); return; }
      if (stroke.tool === 'rect' || stroke.tool === 'copy' || stroke.tool === 'move' || stroke.tool === 'lift') { if (i >= 0) { stroke.end = i; overlay([stroke.start % x.m.w, Math.floor(stroke.start / x.m.w), i % x.m.w, Math.floor(i / x.m.w)]); } return; }
      brushAt(i);
    });
    ov.addEventListener('pointerleave', function () { if (!stroke) overlay(null, -1); });
    function finish() {
      if (!stroke) return; var st0 = stroke;
      if (st0.tool === 'lift') { stroke = null;   /* a click picks the piece by itself; a box says exactly which squares it covers */
        if (st0.start === st0.end && st0.grp && pickGroup(st0.grp)) return;
        if (st0.start === st0.end) { var psq = placedAt(st0.start); if (psq && placedWins(psq, st0.pid)) liftAt(st0.start, setBox(psq), undefined, psq); else if (!(st0.pid && PSC && liftPiece(st0.pid))) liftAt(st0.start); } else liftAt(st0.start, [Math.min(st0.start % x.m.w, st0.end % x.m.w), Math.min(Math.floor(st0.start / x.m.w), Math.floor(st0.end / x.m.w)), Math.max(st0.start % x.m.w, st0.end % x.m.w), Math.max(Math.floor(st0.start / x.m.w), Math.floor(st0.end / x.m.w))]);
        return; }
      if (st0.tool === 'copy' || st0.tool === 'move') {
        var ax = Math.min(st0.start % x.m.w, st0.end % x.m.w), ay = Math.min(Math.floor(st0.start / x.m.w), Math.floor(st0.end / x.m.w)), bx = Math.max(st0.start % x.m.w, st0.end % x.m.w), by = Math.max(Math.floor(st0.start / x.m.w), Math.floor(st0.end / x.m.w));
        var clip = { w: bx - ax + 1, h: by - ay + 1, pl: [[], []], hit: hit ? [] : null, fam: fam ? fam.fam : '', from: mapName(S.area, x.name) };
        for (var cy2 = ay; cy2 <= by; cy2++) for (var cx2 = ax; cx2 <= bx; cx2++) { var ci = cy2 * x.m.w + cx2; clip.pl[0].push(cells.pl[0][ci] & 0x3FF); clip.pl[1].push(cells.pl[1][ci] & 0x3FF); if (hit) clip.hit.push(hit[ci] & 1); }
        if (st0.tool === 'move') { S.moveSel = { key: key, x: ax, y: ay, w: clip.w, h: clip.h, clip: clip }; stroke = null; render(); top('Picked ' + clip.w + ' × ' + clip.h + ' squares. Now click where its top-left corner should go.'); return; }
        S.clip = clip; S.tool = 'paste'; stroke = null; render(); top('Copied ' + clip.w + ' × ' + clip.h + ' squares. Click where the top-left corner goes (Paste is on).'); return;
      }
      if (st0.tool === 'rect' && st0.end !== undefined) {
        var x0 = st0.start % x.m.w, y0 = Math.floor(st0.start / x.m.w), x1 = st0.end % x.m.w, y1 = Math.floor(st0.end / x.m.w);
        for (var yy = Math.min(y0, y1); yy <= Math.max(y0, y1); yy++) for (var xx = Math.min(x0, x1); xx <= Math.max(x0, x1); xx++) apply(yy * x.m.w + xx);
        smartFlush();
      }
      stroke = null;
      [S.st.cells, S.st.hit].forEach(function (m) { [key].concat(vers.map(function (q) { return cellKey(S.area, q.name); })).forEach(function (kk) { if (m[kk] && !Object.keys(m[kk]).length) delete m[kk]; }); });
      save(); render();
    }
    ov.addEventListener('pointerup', finish); ov.addEventListener('pointercancel', finish);
    overlay(null, -1);
    box.replaceChildren(h('div', { class: 'mapstack' }, cv, ocv, pcv, ov));
    /* keep where you were scrolled on big maps */
    var sk = S.area + '/' + S.map + '/' + S.zoom;
    if (S.scroll && S.scroll.k === sk) { box.scrollLeft = S.scroll.x; box.scrollTop = S.scroll.y; }
    box.onscroll = function () { S.scroll = { k: sk, x: box.scrollLeft, y: box.scrollTop }; };
    if (S.mode === 'paint') {
      var PC = FF4.CELL, bank = S.bank || 0, sh = banks[bank] || banks[0], per = sh.w / PC, rows = sh.h / PC;
      var pc = h('canvas', { class: 'palcv', width: sh.w, height: sh.h, style: 'width:' + sh.w * 0.75 + 'px' });
      var pctx = pc.getContext('2d'); pctx.putImageData(new ImageData(sh.rgba, sh.w, sh.h), 0, 0);
      if (S.brush !== null && (S.brush >> 8) === bank) { var bt = S.brush & 255; pctx.strokeStyle = '#ffd23f'; pctx.lineWidth = 3; pctx.strokeRect((bt % per) * PC + 1, Math.floor(bt / per) * PC + 1, PC - 2, PC - 2); }
      pc.addEventListener('click', function (ev) { var r = pc.getBoundingClientRect(), tx = Math.floor((ev.clientX - r.left) / r.width * per), ty = Math.floor((ev.clientY - r.top) / r.height * rows); S.brush = bank * 256 + ty * per + tx; S.mat = null; render(); });
      /* quick palettes: the tiles this map already uses (most used first) and, on world maps, the terrain kinds */
      function strip(list, title, opts) {
        var per2 = Math.min(list.length, 10), rows2 = Math.ceil(list.length / per2), P2 = 34, sc = h('canvas', { class: 'tilestrip', width: per2 * P2, height: rows2 * P2, title: title || null }), sx = sc.getContext('2d');
        list.forEach(function (v, k) {
          var one = FF4.drawMap({ w: 1, h: 1, pl: [[v], [0], [0]] }, banks, PC), ox = (k % per2) * P2 + 1, oy = Math.floor(k / per2) * P2 + 1;
          sx.putImageData(new ImageData(one.rgba, PC, PC), ox, oy);
          if (v === S.brush) { sx.strokeStyle = '#ffd23f'; sx.lineWidth = 3; sx.strokeRect(ox - 0.5, oy - 0.5, PC + 1, PC + 1); }
        });
        sc.addEventListener('click', function (ev) { var r = sc.getBoundingClientRect(), k = Math.floor((ev.clientY - r.top) / r.height * rows2) * per2 + Math.floor((ev.clientX - r.left) / r.width * per2); if (list[k] !== undefined) { S.brush = list[k]; S.bank = list[k] >> 8; if (!opts || !opts.keepMat) S.mat = null; if (PAINTONLY[S.tool]) S.tool = 'pencil'; render(); } });
        return sc;
      }
      var cnt = {}; [x].concat(isW ? vers : []).forEach(function (q) { var src = q === x ? cells.pl[L] : q.m.pl[L]; for (var ci = 0; ci < src.length; ci++) { var cv1 = src[ci] & 0x3FF; if (cv1) cnt[cv1] = (cnt[cv1] || 0) + 1; } });
      var used = Object.keys(cnt).map(Number).sort(function (a, b) { return cnt[b] - cnt[a]; });
      


      C.sig = C.sig || {};
      function sig(v) {
        var sk = (fam ? fam.fam : '') + ':' + v; if (C.sig[sk] !== undefined) return C.sig[sk];
        var sh = banks[v >> 8]; if (!sh) return (C.sig[sk] = 'x' + v);
        var per3 = sh.w / PC, t = v & 255, ox = (t % per3) * PC, oy = Math.floor(t / per3) * PC, a = 2166136261 >>> 0, b2 = 0;
        for (var yy = 0; yy < PC; yy++) for (var xx = 0; xx < PC * 4; xx++) { var by = sh.rgba[(oy + yy) * sh.w * 4 + ox * 4 + xx]; a = Math.imul(a ^ by, 16777619) >>> 0; b2 = (b2 * 31 + by) >>> 0; }
        return (C.sig[sk] = a.toString(36) + '.' + b2.toString(36));
      }
      /* coarse look: 4x4 blocks of average colour. Two tiles whose blocks are all within LOOKALIKE of each other look the same at a glance
         (the same grass or sand with a few pixels moved) */
      C.look = C.look || {};
      function look(v) {
        var sk = (fam ? fam.fam : '') + ':' + v; if (C.look[sk]) return C.look[sk];
        var sh = banks[v >> 8], out = []; if (!sh) return (C.look[sk] = out);
        var per3 = sh.w / PC, t = v & 255, ox = (t % per3) * PC, oy = Math.floor(t / per3) * PC, B = PC / 4;
        for (var by = 0; by < 4; by++) for (var bx = 0; bx < 4; bx++) { var r = 0, g = 0, b3 = 0, al = 0;
          for (var yy = 0; yy < B; yy++) for (var xx = 0; xx < B; xx++) { var o = ((oy + by * B + yy) * sh.w + ox + bx * B + xx) * 4; r += sh.rgba[o]; g += sh.rgba[o + 1]; b3 += sh.rgba[o + 2]; al += sh.rgba[o + 3]; }
          out.push(r / B / B, g / B / B, b3 / B / B, al / B / B); }
        return (C.look[sk] = out);
      }
      var LOOKALIKE = 20;
      function same(a, b) { var A = look(a), B2 = look(b); if (!A.length || !B2.length) return false; for (var q = 0; q < A.length; q++) if (Math.abs(A[q] - B2[q]) > LOOKALIKE) return false; return true; }
      function uniq(list) { var seen = {}, kept = []; return list.filter(function (v) { var k = sig(v) + (wflag ? '/' + wflag[v] : ''); if (seen[k]) return false; seen[k] = 1;
        if (kept.some(function (u) { return (!wflag || wflag[u] === wflag[v]) && same(u, v); })) return false; kept.push(v); return true; }); }
      var nDup = used.length; used = uniq(used); nDup -= used.length;
      var Q = { homes: [], decor: [], tiles: [], terrain: [] }, quick = Q.terrain;
      if (wflag) {
        var groups = {}; used.forEach(function (v) { var f = wflag[v]; (groups[f] = groups[f] || []).push(v); });
        if (AM) {
          var mats = AM.names.map(function (n, m) { return m; }).filter(function (m) { return AM.pure[m] !== null; });
          quick.push(h('h4', null, 'Smart edges'));
          quick.push(h('div', { class: 'matrow' }, mats.map(function (m) {
            var one = FF4.drawMap({ w: 1, h: 1, pl: [[AM.pure[m]], [0], [0]] }, banks, PC), c = h('canvas', { width: PC, height: PC });
            c.getContext('2d').putImageData(new ImageData(one.rgba, PC, PC), 0, 0);
            return h('button', { type: 'button', class: 'matbtn' + (S.mat === m ? ' on' : ''), title: 'Paint ' + AM.names[m].toLowerCase() + ' with matching edges', onclick: function () { S.mat = m; S.brush = AM.pure[m]; S.bank = S.brush >> 8; if (PAINTONLY[S.tool] || S.tool === 'pick') S.tool = 'pencil'; render(); } }, c, h('span', { text: AM.names[m] }));
          })));
          quick.push(h('p', { class: 'note', text: 'Pick a terrain here and paint: the shores, sand edges, forest edges and the soft rim of light grass are drawn for you from the game’s own edge tiles. Pencil, Rectangle and Fill all work. Picking a single tile below turns smart edges off.' }));
        } else if (isW && FF4AUTO.worldOf(x.name) === 'luna') quick.push(h('p', { class: 'note', text: 'Smart edges are not offered on the Moon: its tiles don’t join up cleanly enough to place edges automatically. Paint single tiles instead.' }));
        quick.push(h('h4', null, 'Terrain'));
        quick.push(h('div', { class: 'terrgrid' }, Object.keys(groups).map(Number).sort(function (a, b) { return a - b; }).map(function (f) {
          return h('div', { class: 'terrgrp' }, h('b', { text: terrainName(x.name, f) + ' (' + groups[f].length + ')' }), strip(groups[f].slice(0, 54), terrainName(x.name, f)));
        })));
        quick.push(h('p', { class: 'note', text: 'Each world tile has its own kind, so painting a mountain tile makes a real mountain, forest makes forest, and so on. Groups are named from how their tiles look.' }));
        if (nDup) quick.push(h('p', { class: 'note', text: nDup + ' tiles that look the same as another one are left out (the most used copy stays), so each picture shows once.' }));
      } else {
        /* rooms and towns: Buildings and Decor are whole objects (both layers and the walls together), then single tiles */
        var famK = fam ? fam.fam : '';
        C.objs = C.objs || {};
        if (!C.objs[famK]) C.objs[famK] = FF4OBJ.find(C.maps.filter(function (q) { var f2 = famFor(C, q); return f2 && f2.fam === famK; }).map(function (q) {
          var he = C.ents.filter(function (e2) { return e2.name.toLowerCase() === q.name.toLowerCase().replace(/\.cn2$/, '_hit.cns'); })[0];
          return { w: q.m.w, h: q.m.h, pl: q.m.pl, name: q.name, hit: he ? FF4.hitLayer(C.d, he.off, he.size, q.m.w, q.m.h) : null };
        }), { fam: famK, alpha: function (v) {   /* which pixels of a tile are drawn: splits a top-layer piece into the separate things on it */
          var sh = banks[v >> 8]; if (!sh) return null; var per = sh.w / 32, t = v & 255, a = new Uint8Array(1024);
          for (var y = 0; y < 32; y++) for (var x = 0; x < 32; x++) a[y * 32 + x] = sh.rgba[((Math.floor(t / per) * 32 + y) * sh.w + (t % per) * 32 + x) * 4 + 3] >= 128 ? 1 : 0;
          return a; } });
        var mine = ((S.st.objs || {})[famK] || []);
        function isoImg(o) {   /* the object drawn at 16px per square; decor alone, with no floor or wall behind it */
          if (o._iso) return o._iso;
          var dec = o.kind === 'decor', one = FF4.drawMap({ w: o.w, h: o.h, pl: [o.pl[0].map(function (v, k) { return dec && o.pl[1][k] ? 0 : v || 0; }), o.pl[1].map(function (v) { return v || 0; }), new Array(o.w * o.h).fill(0)] }, banks, 16);
           
          if (o.kind === 'decor' && o.fl) for (var k = 0; k < o.w * o.h; k++) {
            var bv = o.pl[0][k], fv0 = o.fl[k], tx = k % o.w, ty = Math.floor(k / o.w);
            var clear = function () { for (var yy = 0; yy < 16; yy++) for (var xx = 0; xx < 16; xx++) one.rgba[((ty * 16 + yy) * o.w * 16 + tx * 16 + xx) * 4 + 3] = 0; };
            if (!bv) { if (!o.pl[1][k]) clear(); continue; }
            if (o.pl[1][k] || fv0 === null || fv0 === undefined) continue;
            var fv = floorFor(C, fam, bv, fv0); if (fv === null) continue;
            var BS = rawSheet(C, fam.banks[bv >> 8]), FS = rawSheet(C, fam.banks[fv >> 8]); if (!BS || !FS) continue;
            var mk = FF4POTS.cutMask(tileRgb(BS, bv & 255), tileRgb(FS, fv & 255));
            for (var yy = 0; yy < 16; yy++) for (var xx = 0; xx < 16; xx++) if (!mk[(yy * 2) * 32 + xx * 2] && !mk[(yy * 2 + 1) * 32 + xx * 2 + 1]) one.rgba[((ty * 16 + yy) * o.w * 16 + tx * 16 + xx) * 4 + 3] = 0;
          }
          return (o._iso = one);
        }
         
        function sameIso(A, B) { if (A.w !== B.w || A.h !== B.h) return false; var a = isoImg(A).rgba, b = isoImg(B).rgba, both = 0, one = 0, dd = 0;
          for (var q = 0; q < a.length; q += 4) { var x1 = a[q + 3] > 0, x2 = b[q + 3] > 0; if (x1 && x2) { both++; dd += Math.abs(a[q] - b[q]) + Math.abs(a[q + 1] - b[q + 1]) + Math.abs(a[q + 2] - b[q + 2]); } else if (x1 || x2) one++; }
          return both > 0 && one / (both + one) < 0.25 && dd / both < 45; }
        function thumb(o, del) {
          var one = isoImg(o);
          var c = h('canvas', { width: o.w * 16, height: o.h * 16, style: 'width:' + Math.min(o.w * 16, 128) + 'px' }); c.getContext('2d').putImageData(new ImageData(one.rgba, o.w * 16, o.h * 16), 0, 0);
          var on = S.clip && S.clip.src === o;
          return h('div', { class: 'objcell' }, h('button', { type: 'button', class: 'objbtn' + (on ? ' on' : ''), title: (o.name || (o.w + ' × ' + o.h + ' squares')) + ': click, then click the map to place it', onclick: function () {
            S.clip = { w: o.w, h: o.h, pl: [o.pl[0].slice(), o.pl[1].slice()], hit: o.hit ? o.hit.slice() : null, fam: famK, from: 'object', src: o }; S.tool = 'paste'; S.moveSel = null;
            var miss = asObject(C, fam, S.clip, o); if (miss) top('This place has no blank tile left for a see-through copy, so ' + miss + (miss === 1 ? ' square' : ' squares') + ' of it will paint with its old floor.'); save(); render(); } }, c),
            del ? h('button', { type: 'button', class: 'small ghost objdel', title: 'Remove from My objects', onclick: function () { mine.splice(mine.indexOf(o), 1); if (!mine.length) delete S.st.objs[famK]; save(); render(); } }, '×') : null);
        }
        function objHit(o) { if (o.hit) return o; var f = C.maps.filter(function (q) { return q.name === o.from; })[0]; if (!f) return o;
          var he = C.ents.filter(function (e2) { return e2.name.toLowerCase() === f.name.toLowerCase().replace(/\.cn2$/, '_hit.cns'); })[0], hl = he ? FF4.hitLayer(C.d, he.off, he.size, f.m.w, f.m.h) : null; if (!hl) return o;
          o.hit = []; for (var yy = 0; yy < o.h; yy++) for (var xx = 0; xx < o.w; xx++) { var ii = (o.at[1] + yy) * f.m.w + o.at[0] + xx; o.hit.push(o.pl[0][yy * o.w + xx] === null && o.pl[1][yy * o.w + xx] === null ? null : hl[ii] & 1); } return o; }
        var O = C.objs[famK];
         
        if (!O.shrunkOut && typeof FF4POTS !== 'undefined' && FF4POTS.shrunk) { var SK = FF4POTS.shrunk(S.area);
          O.decor = O.decor.filter(function (o) { return !o.pl[0].concat(o.pl[1]).some(function (v) { if (!v) return false; var sn = fam.banks[v >> 8]; return sn && SK[sn] && SK[sn][v & 255]; }); }); O.shrunkOut = 1;
           
          var pseen = {}; FF4POTS.pieces(S.area).forEach(function (pc) { var b1 = fam.banks.indexOf(pc.sheet), b2 = fam.banks.indexOf(pc.fsheet); if (b1 < 0 || b2 < 0 || pseen[pc.sheet + pc.tile]) return; pseen[pc.sheet + pc.tile] = 1;
            var BS = rawSheet(C, pc.sheet), FS = rawSheet(C, pc.fsheet); if (BS && FS) {   /* the same pot drawn on different floors is one pot */
              var br = tileRgb(BS, pc.tile), mk = FF4POTS.cutMask(br, tileRgb(FS, pc.ftile)), sg = [];
              for (var cy = 0; cy < 8; cy++) for (var cx = 0; cx < 8; cx++) { var a4 = [0, 0, 0, 0]; for (var yy = 0; yy < 4; yy++) for (var xx = 0; xx < 4; xx++) { var q = (cy * 4 + yy) * 32 + cx * 4 + xx; if (mk[q]) { a4[0] += br[q][0]; a4[1] += br[q][1]; a4[2] += br[q][2]; a4[3] += 255; } } sg.push(a4[0] / 16, a4[1] / 16, a4[2] / 16, a4[3] / 16); }
              pseen.L = pseen.L || []; if (pseen.L.some(function (o2) { for (var z = 0; z < sg.length; z++) if (Math.abs(o2[z] - sg[z]) > 40) return false; return true; })) return; pseen.L.push(sg); }
            O.decor.unshift({ w: 1, h: 1, pl: [[b1 * 256 + pc.tile], [null]], fl: [b2 * 256 + pc.ftile], hit: [1], kind: 'decor', name: pc.what, uses: 99, n: 1 }); }); }
        if (window.__dbg) { window.__OD = O; window.__ISO = isoImg; }
        if (!O.isoDedup) { var keepD = []; O.decor.forEach(function (o) { if (!keepD.some(function (k2) { return sameIso(k2, o); })) keepD.push(o); }); O.decor = keepD; O.isoDedup = 1; }
        /* single things, found by the pixel in every room of this place (pieces.js): stools, tables, pots, clocks, signs */
        C.things = C.things || {}; var TPK = {};
        if (!C.things[famK] && typeof FF4PIECES !== 'undefined' && fam) { var TH = [], tt0 = Date.now();
          var thingImg = function (o) { if (o._img) return o._img; var im = new Uint8ClampedArray(o.bw * o.bh * 4);
            o.parts.forEach(function (pp, k) { if (!pp.length) return; var pic = FF4POTS.compose(function (nm, t) { return tileRgba(C, nm, t); }, pp), X0 = (k % o.w) * 32 - o.ox, Y0 = Math.floor(k / o.w) * 32 - o.oy;
              for (var q = 0; q < 1024; q++) { if (!pic[q][3]) continue; var X = X0 + (q & 31), Y = Y0 + (q >> 5); if (X < 0 || Y < 0 || X >= o.bw || Y >= o.bh) continue; var d = (Y * o.bw + X) * 4; im[d] = pic[q][0]; im[d + 1] = pic[q][1]; im[d + 2] = pic[q][2]; im[d + 3] = 255; } });
            return (o._img = im); };
          var sameThing = function (A, B) { if (Math.abs(A.bw - B.bw) > 2 || Math.abs(A.bh - B.bh) > 2) return false; var a = thingImg(A), b = thingImg(B), w = Math.min(A.bw, B.bw), hh = Math.min(A.bh, B.bh), both = 0, one = 0, dd = 0;
            for (var y = 0; y < hh; y++) for (var xx = 0; xx < w; xx++) { var p = (y * A.bw + xx) * 4, q = (y * B.bw + xx) * 4, x1 = a[p + 3] > 0, x2 = b[q + 3] > 0; if (x1 && x2) { both++; dd += Math.abs(a[p] - b[q]) + Math.abs(a[p + 1] - b[q + 1]) + Math.abs(a[p + 2] - b[q + 2]); } else if (x1 || x2) one++; }
            return both > 0 && one / (both + one) < 0.25 && dd / both < 25; };    
          var fst = famStat(), COMMON = Object.keys(fst.freq).map(Number).filter(function (v) { return v; }).sort(function (a, b) { return fst.freq[b] - fst.freq[a]; }).slice(0, 14), COMMONV = COMMON.slice(); COMMON = COMMON.map(function (v) { return tilePx(rawSheet(C, fam.banks[v >> 8]), v & 255); });
          C.maps.forEach(function (q) { var f2 = famFor(C, q); if (!f2 || f2.fam !== famK || q.m.w * q.m.h > 6000 || Date.now() - tt0 > 5000) return;
            var he = C.ents.filter(function (e2) { return e2.name.toLowerCase() === q.name.toLowerCase().replace(/\.cn2$/, '_hit.cns'); })[0], hl = he ? FF4.hitLayer(C.d, he.off, he.size, q.m.w, q.m.h) : null, Sc;
            try { Sc = scanOf(q.m, hl, function (b) { return rawSheet(C, fam.banks[b]); }); } catch (e) { return; }
            Sc.comps.forEach(function (c, id) { if (!c || c.n < 90 || !okPiece(Sc, id)) return;
              /* a piece of wall drawn a little differently is not a thing: most of its ground-layer pixels are the very pixels of a tile the place is full of */
              var wl = 0, wn = 0, per = {}; for (var wy = c.y0; wy <= c.y1; wy++) for (var wx = c.x0; wx <= c.x1; wx++) { var wp = wy * q.m.w * 32 + wx; if (Sc.lab[wp] !== id) continue;
                var ps = (wy >> 5) * q.m.w + (wx >> 5), pe = per[ps] = per[ps] || { n: 0, wn: 0, wl: 0, x0: 1e9, x1: -1, y0: 1e9, y1: -1 }; pe.n++; if (wx < pe.x0) pe.x0 = wx; if (wx > pe.x1) pe.x1 = wx; if (wy < pe.y0) pe.y0 = wy; if (wy > pe.y1) pe.y1 = wy;
                var gnd = Sc.F[wp] & 1; if (gnd) wn++; pe.wn++;
                var wsq = (wy >> 5) * q.m.w + (wx >> 5), wv = q.m.pl[gnd ? 0 : 1][wsq] & 0x3FF, wt = TPK[wv] !== undefined ? TPK[wv] : (TPK[wv] = tilePx(rawSheet(C, fam.banks[wv >> 8]), wv & 255)), wo = ((wy & 31) * 32 + (wx & 31)) * 4; if (!wt) continue;
                for (var wc = 0; wc < COMMON.length; wc++) { var ct = COMMON[wc]; if (COMMONV[wc] === wv) continue;   /* a stool tile the place is full of is still a stool */
                  if (ct && Math.abs(ct[wo] - wt[wo]) + Math.abs(ct[wo + 1] - wt[wo + 1]) + Math.abs(ct[wo + 2] - wt[wo + 2]) <= 12) { if (gnd) wl++; pe.wl++; break; } } }
              if (wn >= 40 && wl >= wn * 0.5) return;
              

              var dropS = {}, nDrop = 0, nMax = 0, cc = { x0: 1e9, x1: -1, y0: 1e9, y1: -1, n: 0 };
              Object.keys(per).forEach(function (k) { nMax = Math.max(nMax, per[k].n); });
              Object.keys(per).forEach(function (k) { var e = per[k]; if ((e.wn >= 40 && e.wl >= e.wn * 0.6) || (e.n < 260 && e.n < nMax * 0.25 && e.n < (e.x1 - e.x0 + 1) * (e.y1 - e.y0 + 1) * 0.3)) { dropS[k] = 1; nDrop++; } else { cc.n += e.n; cc.x0 = Math.min(cc.x0, e.x0); cc.x1 = Math.max(cc.x1, e.x1); cc.y0 = Math.min(cc.y0, e.y0); cc.y1 = Math.max(cc.y1, e.y1); } });
              if (nDrop) { if (cc.n < 90) return; c = { x0: cc.x0, x1: cc.x1, y0: cc.y0, y1: cc.y1, n: cc.n }; }
              var mine = function (p) { return Sc.lab[p] === id && !(nDrop && dropS[Math.floor(Math.floor(p / (q.m.w * 32)) / 32) * q.m.w + ((p % (q.m.w * 32)) >> 5)]); };
              var bw0 = c.x1 - c.x0 + 1, bh0 = c.y1 - c.y0 + 1; if (Math.min(bw0, bh0) < 10 || bw0 > 96 || bh0 > 96 || c.n < bw0 * bh0 * 0.4) return;   /* no thin ledges, no loose clumps of several things */
              var T = FF4PIECES.take(Sc, mine, c.x0, c.y0, c.x1, c.y1); if (!T) return;
              var parts = [], hv = [], nul = []; for (var k0 = 0; k0 < T.w * T.h; k0++) { parts.push([]); hv.push(0); nul.push(null); }
              Object.keys(T.sq).forEach(function (n) { n = +n; var s = T.sq[n], k = (Math.floor(n / q.m.w) - T.y0) * T.w + (n % q.m.w - T.x0), v0 = q.m.pl[0][n] & 0x3FF, v1 = q.m.pl[1][n] & 0x3FF;
                if (s.m0) parts[k].push({ ls: fam.banks[v0 >> 8], lt: v0 & 255, solid: 1, mk: FF4PIECES.hex(s.m0) });
                if (s.m1) parts[k].push(s.c1 === s.t1 ? { ls: fam.banks[v1 >> 8], lt: v1 & 255 } : { ls: fam.banks[v1 >> 8], lt: v1 & 255, mk: FF4PIECES.hex(s.m1) });
                hv[k] = hl && (hl[n] & 1) && (hl[n] & 0xF0) === 0 ? 1 : 0; });
              var o = { w: T.w, h: T.h, pl: [nul, nul.slice()], parts: parts, hit: hv, kind: 'decor', thing: 1, name: 'A single thing', uses: 1, n: c.n, bw: c.x1 - c.x0 + 1, bh: c.y1 - c.y0 + 1, ox: c.x0 - T.x0 * 32, oy: c.y0 - T.y0 * 32,
                cx: (c.x0 + c.x1 + 1) / 2 - T.x0 * 32, cy: (c.y0 + c.y1 + 1) / 2 - T.y0 * 32 };
              var same = TH.filter(function (t) { return sameThing(t, o); })[0]; if (same) same.uses++; else TH.push(o); });
            /* ...and the bigger things of the room: beds, bookcases, crates (the same finder Pick up uses for them) */
            if (!hl) return; var cov = {}, Mq = { w: q.m.w, h: q.m.h, pl: q.m.pl, hit: hl, sc: Sc };
            for (var bn = 0; bn < q.m.w * q.m.h; bn++) { if (cov[bn] || !(Sc.kind[bn] === 'full' || (q.m.pl[1][bn] & 0x3FF)) || Date.now() - tt0 > 8000) continue;
              var r = null; try { r = liftAt(bn, null, Mq); } catch (e) { r = null; } if (!r) continue; r.g.forEach(function (m) { cov[m] = 1; });
              if (r.cut || !bigOK(r, Sc, q.m.pl[1]) || r.g.length < 2 || !r.g.some(function (m) { return Sc.kind[m] === 'full'; })) continue;
              var FW = r.w * 32, FH = r.h * 32, full = new Uint8ClampedArray(FW * FH * 4), bx0 = FW, by0 = FH, bx1 = -1, by1 = -1, cn = 0;
              r.parts.forEach(function (pp, k) { if (!pp.length) return; var pic = FF4POTS.compose(function (nm, t) { return tileRgba(C, nm, t); }, pp), X0 = (k % r.w) * 32, Y0 = Math.floor(k / r.w) * 32;
                for (var z = 0; z < 1024; z++) { if (!pic[z][3]) continue; var X = X0 + (z & 31), Y = Y0 + (z >> 5), d = (Y * FW + X) * 4; full[d] = pic[z][0]; full[d + 1] = pic[z][1]; full[d + 2] = pic[z][2]; full[d + 3] = 255; cn++; if (X < bx0) bx0 = X; if (X > bx1) bx1 = X; if (Y < by0) by0 = Y; if (Y > by1) by1 = Y; } });
              if (bx1 < 0 || cn < 300) continue; var bw2 = bx1 - bx0 + 1, bh2 = by1 - by0 + 1, crop = new Uint8ClampedArray(bw2 * bh2 * 4);
              for (var yy2 = 0; yy2 < bh2; yy2++) crop.set(full.subarray(((by0 + yy2) * FW + bx0) * 4, ((by0 + yy2) * FW + bx0 + bw2) * 4), yy2 * bw2 * 4);
              var nulB = r.parts.map(function () { return null; });
              var ob = { w: r.w, h: r.h, pl: [nulB, nulB.slice()], parts: r.parts, hit: r.hit.map(function (v) { return v ? 1 : 0; }), kind: 'decor', thing: 1, big: 1, name: 'A single thing', uses: 1, n: cn, bw: bw2, bh: bh2, ox: bx0, oy: by0, cx: (bx0 + bx1 + 1) / 2, cy: (by0 + by1 + 1) / 2, _img: crop };
              ob.dbg = { map: q.name, x0: r.x0, y0: r.y0, hv: r.g.map(function (m) { return [m % q.m.w - r.x0, Math.floor(m / q.m.w) - r.y0, hl[m]]; }) }; var sameB = TH.filter(function (t) { return sameThing(t, ob); })[0]; if (sameB) sameB.uses++; else TH.push(ob); }
            

            (SEEDS[q.name.toLowerCase().replace(/\.cn2$/, '')] || []).forEach(function (bx) {
              var r2 = null; try { r2 = liftAt(bx[1] * q.m.w + bx[0], bx.slice(0, 4), Mq); } catch (e) { r2 = null; } if (!r2 || !r2.parts) return;
              var W2 = r2.w * 32, H2 = r2.h * 32, im2 = new Uint8ClampedArray(W2 * H2 * 4), wallT = [], seenT = {};
              var addT = function (v) { v &= 0x3FF; if (seenT[v]) return; seenT[v] = 1; var t = tilePx(rawSheet(C, fam.banks[v >> 8]), v & 255); if (t) wallT.push(t); };
              COMMON.forEach(function (t) { if (t) wallT.push(t); });
              for (var sy = r2.y0 - 1; sy <= r2.y0 + r2.h; sy++) for (var sx = r2.x0 - 1; sx <= r2.x0 + r2.w; sx++) { if (sx < 0 || sy < 0 || sx >= q.m.w || sy >= q.m.h) continue; var sn = sy * q.m.w + sx, inBox = sx >= r2.x0 && sx < r2.x0 + r2.w && sy >= r2.y0 && sy < r2.y0 + r2.h;
                if (!inBox && !Sc.kind[sn] && !(q.m.pl[1][sn] & 0x3FF)) addT(q.m.pl[0][sn]); if (Sc.bg[sn] >= 0) addT(Sc.bg[sn]); }
              r2.parts.forEach(function (pp, k) { if (!pp.length) return; var pic = FF4POTS.compose(function (nm, t) { return tileRgba(C, nm, t); }, pp), X0 = (k % r2.w) * 32, Y0 = Math.floor(k / r2.w) * 32;
                for (var z = 0; z < 1024; z++) { if (!pic[z][3]) continue; var d = ((Y0 + (z >> 5)) * W2 + X0 + (z & 31)) * 4; im2[d] = pic[z][0]; im2[d + 1] = pic[z][1]; im2[d + 2] = pic[z][2]; im2[d + 3] = 255; } });
              var wallish = new Uint8Array(W2 * H2), gone = new Uint8Array(W2 * H2), stack = [];
              for (var p2 = 0; p2 < W2 * H2; p2++) { if (!im2[p2 * 4 + 3]) { wallish[p2] = 1; continue; } var o2 = (((Math.floor(p2 / W2)) & 31) * 32 + ((p2 % W2) & 31)) * 4;
                for (var wt2 = 0; wt2 < wallT.length; wt2++) { var t2 = wallT[wt2]; if (Math.abs(t2[o2] - im2[p2 * 4]) + Math.abs(t2[o2 + 1] - im2[p2 * 4 + 1]) + Math.abs(t2[o2 + 2] - im2[p2 * 4 + 2]) <= 14) { wallish[p2] = 1; break; } } }
              for (var e2 = 0; e2 < W2; e2++) { stack.push(e2, (H2 - 1) * W2 + e2); } for (var e3 = 0; e3 < H2; e3++) { stack.push(e3 * W2, e3 * W2 + W2 - 1); }
              while (stack.length) { var c2 = stack.pop(); if (gone[c2] || !wallish[c2]) continue; gone[c2] = 1; var cx2 = c2 % W2, cy2 = Math.floor(c2 / W2); if (cx2 > 0) stack.push(c2 - 1); if (cx2 < W2 - 1) stack.push(c2 + 1); if (cy2 > 0) stack.push(c2 - W2); if (cy2 < H2 - 1) stack.push(c2 + W2); }
              if (bx[5]) for (var k5 = 0; k5 < W2 * H2; k5++) { var X5 = k5 % W2, Y5 = Math.floor(k5 / W2); if (X5 < bx[5][0] || Y5 < bx[5][1] || X5 > bx[5][2] || Y5 > bx[5][3]) gone[k5] = 1; }
              var cl2 = new Int32Array(W2 * H2), sizes = [0], nc = 0;
              for (var s2 = 0; s2 < W2 * H2; s2++) { if (cl2[s2] || gone[s2] || !im2[s2 * 4 + 3]) continue; nc++; var cnt = 0, st2 = [s2]; cl2[s2] = nc;
                while (st2.length) { var c3 = st2.pop(), X3 = c3 % W2, Y3 = Math.floor(c3 / W2); cnt++;
                  for (var dd = 0; dd < 8; dd++) { var X4 = X3 + [-1, 1, 0, 0, -1, 1, -1, 1][dd], Y4 = Y3 + [0, 0, -1, 1, -1, -1, 1, 1][dd]; if (X4 < 0 || Y4 < 0 || X4 >= W2 || Y4 >= H2) continue; var c4 = Y4 * W2 + X4; if (cl2[c4] || gone[c4] || !im2[c4 * 4 + 3]) continue; cl2[c4] = nc; st2.push(c4); } }
                sizes.push(cnt); }
              var bigC = Math.max.apply(null, sizes); for (var s3 = 0; s3 < W2 * H2; s3++) if (cl2[s3] && (sizes[cl2[s3]] < 60 || (bx[4] && sizes[cl2[s3]] < bigC))) gone[s3] = 1;
              var bx0 = W2, by0 = H2, bx1 = -1, by1 = -1, cn = 0, np = r2.parts.map(function (pp, k) { if (!pp.length) return []; var mk = new Uint8Array(1024), any = 0, X0 = (k % r2.w) * 32, Y0 = Math.floor(k / r2.w) * 32;
                for (var z = 0; z < 1024; z++) { var X = X0 + (z & 31), Y = Y0 + (z >> 5), pz = Y * W2 + X; if (im2[pz * 4 + 3] && !gone[pz]) { mk[z] = 1; any++; cn++; if (X < bx0) bx0 = X; if (X > bx1) bx1 = X; if (Y < by0) by0 = Y; if (Y > by1) by1 = Y; } else im2[pz * 4 + 3] = 0; }
                return any ? FF4POTS.prune(function (nm, t) { return tileRgba(C, nm, t); }, FF4POTS.flat([{ cs: pp, mk: FF4PIECES.hex(mk) }])) : []; });
              if (bx1 < 0 || cn < 200) return; var bw3 = bx1 - bx0 + 1, bh3 = by1 - by0 + 1, crop3 = new Uint8ClampedArray(bw3 * bh3 * 4);
              for (var y3 = 0; y3 < bh3; y3++) crop3.set(im2.subarray(((by0 + y3) * W2 + bx0) * 4, ((by0 + y3) * W2 + bx0 + bw3) * 4), y3 * bw3 * 4);
              for (var z3 = 0; z3 < bw3 * bh3; z3++) if (!crop3[z3 * 4 + 3]) { crop3[z3 * 4] = crop3[z3 * 4 + 1] = crop3[z3 * 4 + 2] = 0; }
              var nul3 = np.map(function () { return null; });
              TH.push({ w: r2.w, h: r2.h, pl: [nul3, nul3.slice()], parts: np, hit: r2.hit.map(function (v, k) { return v && np[k].length ? 1 : 0; }), kind: 'decor', thing: 1, big: 1, seed: 1, name: 'A single thing', uses: 1, n: cn, bw: bw3, bh: bh3, ox: bx0, oy: by0, cx: (bx0 + bx1 + 1) / 2, cy: (by0 + by1 + 1) / 2, _img: crop3 }); }); });
          /* an entry that holds another whole entry (a bed and a half, a clock with a desk) is a clump, not a thing: only the single one stays */
          var holds = function (B, A) { var a = thingImg(A), b = thingImg(B);
            for (var j = 0; j <= B.h - A.h; j++) for (var i2 = 0; i2 <= B.w - A.w; i2++) { var tot = 0, hitN = 0;
              for (var py = 0; py < A.bh; py += 2) for (var px = 0; px < A.bw; px += 2) { var pa = (py * A.bw + px) * 4; if (!a[pa + 3]) continue; tot++;
                var bx = A.ox + px + 32 * i2 - B.ox, by = A.oy + py + 32 * j - B.oy; if (bx < 0 || by < 0 || bx >= B.bw || by >= B.bh) continue; var pb = (by * B.bw + bx) * 4;
                if (b[pb + 3] && Math.abs(a[pa] - b[pb]) + Math.abs(a[pa + 1] - b[pb + 1]) + Math.abs(a[pa + 2] - b[pb + 2]) <= 45) hitN++; }
              if (tot >= 40 && hitN >= tot * 0.85) return true; }
            return false; };
          TH = TH.filter(function (B) { return B.seed || !TH.some(function (A) { return A !== B && A.n >= 150 && A.n <= B.n * 0.8 && A.w <= B.w && A.h <= B.h && holds(B, A); }); });
           
          TH = TH.filter(function (B) { return B.seed || solidPic(thingImg(B), B.bw, B.bh, B.ox, B.oy, 32, B.w, B.h); });
          TH.sort(function (a, b) { return (a.big || 0) - (b.big || 0) || b.uses - a.uses || b.n - a.n; }); TH.forEach(function (o) { var im = thingImg(o), hsh = 2166136261 ^ (o.bw * 131 + o.bh); for (var z = 0; z < im.length; z += 3) hsh = Math.imul(hsh ^ im[z], 16777619); o.sig = (hsh >>> 0).toString(36); });
          TH.img = thingImg; C.things[famK] = TH;  if (window.__dbg) window.__TH = TH; }
        var THALL = C.things[famK] || [], HID = S.st.hideThing || {}, THINGS = THALL.filter(function (o) { return !HID[o.sig] && !(DEFHIDE[o.sig] && HID['+' + o.sig] === undefined); }), nHid = THALL.length - THINGS.length; THINGS.img = THALL.img; if (window.__dbg) window.__THNOW = THALL;
        function thingThumb(o) { var im = THINGS.img(o), c = h('canvas', { width: o.bw, height: o.bh, style: 'width:' + Math.min(o.bw, 96) + 'px' }); c.getContext('2d').putImageData(new ImageData(im, o.bw, o.bh), 0, 0);
          var on = S.clip && S.clip.src === o;
          return h('div', { class: 'objcell' }, h('button', { type: 'button', class: 'objbtn' + (on ? ' on' : ''), title: 'Click, then click the map to set it down anywhere', onclick: function () {
            S.clip = { w: o.w, h: o.h, pl: [o.pl[0].slice(), o.pl[1].slice()], parts: o.parts, hit: o.hit.slice(), cx: o.cx, cy: o.cy, fam: famK, from: 'object', src: o }; S.tool = 'paste'; S.moveSel = null; render(); } }, c),
            h('button', { type: 'button', class: 'objx', title: 'Take this one off the list', 'aria-label': 'Take this one off the list', onclick: function (ev) { ev.stopPropagation(); (S.st.hideThing = S.st.hideThing || {})[o.sig] = 1; if (S.clip && S.clip.src === o) { S.clip = null; S.tool = 'pencil'; } save(); render(); } }, '×')); }
        /* resize the picked object: repeat its middle columns/rows (a house grows with its own wall and roof pieces) */
        var rs = null;
        if (S.clip && S.clip.src && S.clip.fam === famK && !S.clip.parts) {
          var base = S.clip.src.src || S.clip.src;
          function sz(dw, dh) { var nw = Math.max(1, S.clip.w + dw), nh = Math.max(1, S.clip.h + dh), r2 = FF4OBJ.resize(base, nw, nh); if (base.hit) { var hh2 = FF4OBJ.resize({ w: base.w, h: base.h, pl: [base.hit, base.hit] }, nw, nh); r2.hit = hh2.pl[0]; }
            S.clip = { w: nw, h: nh, pl: r2.pl, hit: r2.hit || null, fam: famK, from: 'object', src: S.clip.src }; render(); }
          rs = h('div', { class: 'bar objsize' }, h('span', { class: 'note', text: 'Size ' + S.clip.w + ' × ' + S.clip.h + ':' }),
            h('button', { type: 'button', class: 'small ghost', onclick: function () { sz(-1, 0); } }, 'Narrower'), h('button', { type: 'button', class: 'small ghost', onclick: function () { sz(1, 0); } }, 'Wider'),
            h('button', { type: 'button', class: 'small ghost', onclick: function () { sz(0, -1); } }, 'Shorter'), h('button', { type: 'button', class: 'small ghost', onclick: function () { sz(0, 1); } }, 'Taller'),
            h('button', { type: 'button', class: 'small ghost', onclick: function () { sz(base.w - S.clip.w, base.h - S.clip.h); } }, 'Original size'));
        }
        var pickedHome = S.clip && S.clip.src && O.build.indexOf(S.clip.src.src || S.clip.src) >= 0;
        Q.homes.push(pickedHome ? rs : null,
          O.build.length ? h('div', { class: 'objgrid' }, O.build.slice(0, 40).map(function (o) { return thumb(objHit(o)); })) : h('p', { class: 'note', text: 'No whole homes in this place’s maps.' }),
          h('p', { class: 'note', text: 'Whole houses from this place (roof, walls, windows and door). Pick one, then click where its top-left corner goes. A picked home can be made wider or taller: it repeats its own middle wall and roof pieces.' }));
         
        

        if (!O.solidD) O.solidD = O.decor.filter(function (o) { if (o.w * o.h < 2) return false; var im = isoImg(o); return solidPic(im.rgba, im.w, im.h, 0, 0, 16, o.w, o.h); });
        var OLDD = O.solidD.filter(function (o) { var sg = 'd' + o.w + 'x' + o.h + ':' + o.pl[0].concat(o.pl[1]).join(','); o.sig = o.sig || sg; return !HID[o.sig]; });
        function oldThumb(o) { var cell = thumb(objHit(o)); cell.appendChild(h('button', { type: 'button', class: 'objx', title: 'Take this one off the list', 'aria-label': 'Take this one off the list', onclick: function (ev) { ev.stopPropagation(); (S.st.hideThing = S.st.hideThing || {})[o.sig] = 1; save(); render(); } }, '×')); return cell; }
        var nThAll = THINGS.length + OLDD.length, whole = function (o) { return decKept(C.name, famK, o.sig); }, TH1 = THINGS.filter(whole), OLD1 = OLDD.filter(whole), nWhole = TH1.length + OLD1.length, nBits = nThAll - nWhole;
        var TSHOW = S.decAll ? THINGS : TH1, OSHOW = S.decAll ? OLDD : OLD1;
        Q.decor.push(TSHOW.length || OSHOW.length ? h('div', { class: 'objgrid' }, TSHOW.slice(0, 140).map(thingThumb).concat(OSHOW.map(oldThumb))) : h('p', { class: 'note', text: nBits ? 'No whole things to set down in rooms of this style. There are only bits of wall, rock or grass.' : 'No single things found in this place’s maps.' }),
          nBits ? h('p', { class: 'note decmore' }, h('button', { type: 'button', class: 'small ghost', 'aria-pressed': S.decAll ? 'true' : 'false', onclick: function () { S.decAll = !S.decAll; render(); } }, S.decAll ? 'Show only whole things' : 'Show every piece (' + nBits + ' more)'), ' ', S.decAll ? 'You are seeing every piece, bits and copies too.' : 'The rest are bits of wall, rock and grass, and copies of what you see here.') : null,
          Object.keys(HID).length ? h('p', { class: 'note' }, 'You took some off this list. ', h('button', { type: 'button', class: 'small ghost', onclick: function () { delete S.st.hideThing; save(); render(); } }, 'Show them all again')) : null,
          h('p', { class: 'note', text: 'Each one by itself, with nothing of the room around it: stools, tables, pots, clocks, signs, beds, bookcases, crates, counters. Pick one, then click the map to set it down anywhere. To move one that is already on the map, use Pick up. To take one off the map, use Erase (E). The small × on an entry takes it off this list.' }));
        if (used.length) Q.tiles.push(nDup ? h('p', { class: 'note', text: 'The tiles this map uses, most used first. ' + nDup + ' look-alike copies left out.' }) : null, h('div', { class: 'palscroll' }, strip(used.slice(0, 180))));
      }
      /* the full sheet: darken tiles that are an exact copy of one shown earlier (this set or an earlier set) */
      var seenAll = {}, nCopy = 0;
      for (var bk = 0; bk <= bank; bk++) { if (!banks[bk]) continue; var nT = (banks[bk].w / PC) * (banks[bk].h / PC);
        for (var tt = 0; tt < nT && tt < 256; tt++) { var sgn = sig(bk * 256 + tt);
          if (seenAll[sgn]) { if (bk === bank && bk * 256 + tt !== S.brush) { pctx.fillStyle = 'rgba(10,12,40,.78)'; pctx.fillRect((tt % per) * PC, Math.floor(tt / per) * PC, PC, PC); nCopy++; } }
          else seenAll[sgn] = 1; } }
      var cur = S.brush !== null ? h('div', { class: 'bar curtile' }, h('span', { class: 'note', text: 'Painting with:' }), strip([S.brush], null, { keepMat: 1 }), h('span', { class: 'note', text: smart ? AM.names[S.mat] + ' with smart edges' : 'Set ' + ((S.brush >> 8) + 1) + ', tile ' + (S.brush & 255) + (wflag ? ' · ' + kindOf(S.brush) : '') })) : null;
      var PT = wflag ? [['terrain', 'Terrain'], ['all', 'Every tile']] : [['homes', 'Homes'], ['decor', 'Decor'], ['tiles', 'Tiles'], ['all', 'Every tile']];
      if (!PT.some(function (t) { return t[0] === S.ptab; })) S.ptab = PT[0][0];
      var ptabs = h('div', { class: 'ptabs', role: 'tablist' }, PT.map(function (t) { return h('button', { type: 'button', role: 'tab', class: 'ptab' + (S.ptab === t[0] ? ' on' : ''), 'aria-selected': S.ptab === t[0] ? 'true' : 'false', onclick: function () { S.ptab = t[0]; render(); } }, t[1]); }));
      var allBox = h('div', { class: 'pall' },
        h('div', { class: 'bar' }, h('span', { class: 'note', text: 'Tiles:' }), ['Set 1', 'Set 2', 'Set 3'].map(function (l, k) { return banks[k] ? h('button', { type: 'button', class: 'small' + (bank === k ? '' : ' ghost'), onclick: function () { S.bank = k; render(); } }, l) : null; }),
          h('span', { class: 'note', text: 'Paint on:' }), [['Bottom layer', 0], ['Top layer', 1]].map(function (o) { return h('button', { type: 'button', class: 'small' + (L === o[1] ? '' : ' ghost'), onclick: function () { S.layer = o[1]; render(); } }, o[0]); })),
        h('div', { class: 'palscroll' }, pc),
        nCopy ? h('p', { class: 'note', text: nCopy + ' darkened tiles are exact copies of a tile shown earlier. They still work, you just don’t need them.' }) : '',
        h('p', { class: 'note', text: (isW ? 'World maps only use the bottom layer. ' : 'Floors and walls are on the bottom layer; things that sit on top (tables, torches, roof edges) are on the top layer. ') + 'Right-click a square to pick up its tile. Copy area (C) then Paste (V) copies a whole patch, both layers. Paint a square with its original tile to put it back, or use Undo (Ctrl+Z) to take back a whole stroke.' + (AM ? ' Smart edges (Terrain tab) draw the edge tiles for you.' : '') }));
      palBox.replaceChildren(ptabs, h('div', { class: 'pbody' }, S.ptab === 'all' ? allBox : h('div', null, Q[S.ptab])), cur || '');
    } else if (S.mode === 'walls') {
      var wl2 = wallLayers(C, x) >= 2, wt = S.wallType === undefined ? null : S.wallType;
      var wbtn = function (val, label, col) { return h('button', { type: 'button', class: 'small' + (wt === val ? '' : ' ghost'), 'aria-pressed': wt === val ? 'true' : 'false', onclick: function () { S.wallType = val; render(); } },
        col ? h('span', { 'aria-hidden': 'true', style: 'display:inline-block;width:12px;height:12px;margin-right:6px;vertical-align:-1px;border:1px solid rgba(0,0,0,.5);background:' + col }) : null, label); };
      palBox.replaceChildren(
        wl2 ? h('div', { class: 'bar' }, h('span', null, 'Level: '), [0, 1].map(function (lv) { return h('button', { type: 'button', class: 'small' + ((S.wallLv ? 1 : 0) === lv ? '' : ' ghost'), 'aria-pressed': (S.wallLv ? 1 : 0) === lv ? 'true' : 'false', onclick: function () { S.wallLv = lv; render(); } }, 'Level ' + (lv + 1)); })) : '',
        h('div', { class: 'bar', role: 'group', 'aria-label': 'Wall type to paint' }, [wbtn(null, 'Block / open')].concat(WALLT.map(function (q) { return wbtn(q[0], q[1], q[2] || 'transparent'); }))),
        h('p', { class: 'note', text: 'Block / open: click or drag, the first square you touch decides which. Or pick a type and paint it. Doors, exits (blue) and chests (yellow) keep their squares.' }),
        h('p', { class: 'note', text: (wl2 ? 'This map has two levels, each with its own walls. A “Stairs to level 2” square moves the player to level 2 and “Stairs back to level 1” brings him back; that is why water or a ledge stops you from one side and not from the stairs. ' : 'This map has one level. ') + 'Bridge, Waterfall, Shallow water, Tall grass and Gate or steps are open squares, named after where the game uses them.' }));
    }
    else {
      var cur = people.filter(function (p) { return p.id === S.npc; })[0], ct = chests.filter(function (t) { return t.id === S.chest; })[0];
      /* adding people: proven in game (TEST18/19) */
      var canAdd = ready && (!!newRoomOf(x.name) || mapIds(x.name).some(function (m) { return S.w.objList(m).main >= 0; }));
      var addBtn = canAdd ? h('button', { type: 'button', class: 'small' + (S.adding ? '' : ' ghost'), onclick: function () { S.adding = S.adding ? false : 'talk'; S.evMenu = false; S.moving = null; render(); } }, S.adding ? 'Now click a square…' : '＋ Add a person') : null;
      var evCard = null;
      if (S.evMenu || S.adding) {
        evCard = h('section', { class: 'npctalk evmenu' }, h('div', { class: 'npchead' }, h('div', null, h('h4', null, '✨ Add an event'),
          h('p', { class: 'note', text: !canAdd && !S.adding ? 'This map can take chests, hidden items and doors. It can’t take new people yet (it has no map script to add them to).' : S.adding === 'chest' || S.adding === 'hidden' || S.adding === 'door' ? 'Now click an empty square on the map to place it.' : S.adding ? 'Now click an empty square on the map to place them. Then set what they say and do.' : 'Pick what happens. You place a person on the map, and the event runs when the player talks to them.' })),
          h('button', { type: 'button', class: 'ghost small', onclick: function () { S.evMenu = false; S.adding = false; render(); } }, S.adding ? 'Cancel' : 'Close')),
          h('div', { class: 'evkinds' }, EV_KINDS.filter(function (e) { return canAdd || e[0] === 'chest' || e[0] === 'hidden' || e[0] === 'door'; }).map(function (e) {
            return h('button', { type: 'button', class: 'evkind' + (S.adding === e[0] ? ' on' : ''), 'aria-pressed': S.adding === e[0] ? 'true' : 'false', onclick: function () { S.adding = e[0]; S.evMenu = true; S.moving = null; render(); } },
              h('span', { class: 'evi', 'aria-hidden': 'true', text: e[1] }), h('b', null, e[2]), h('span', { class: 'note', text: e[3] }));
          })));
      }
      if (S.people === false) palBox.replaceChildren();
      else if (!ready) palBox.replaceChildren(h('p', { class: 'note', text: S.wErr ? 'Couldn’t read the people and chests: ' + S.wErr : 'Finding the people and treasure chests…' }));
      else palBox.replaceChildren.apply(palBox, [evCard, h('div', null,
        h('h4', null, (people.length === 1 ? '1 person' : people.length + ' people') + (chests.length ? ' · ' + chests.length + (chests.length === 1 ? ' treasure' : ' treasures') : '') + ' on this map'),
        h('p', { class: 'note', text: people.length || chests.length ? 'Click someone (or a chest) on the map to see and change it.' + (people.length ? '' : ' Nobody stands here at the start; people in story scenes appear later.') : 'Nobody stands here at the start; people in story scenes appear later.' }),
        peopleList(people), addBtn, removedChests()),
        cur ? talkPanel(people, cur) : null, ct ? chestPanel(ct) : null, (function () { var dd = doors.filter(function (d) { return d.id === S.door; })[0]; return dd ? doorPanel(dd) : null; })()].filter(Boolean));
    }
  }

  /* ---------- Text ---------- */
  function pretty(t) {   /* {name:02} -> [Cecil], {page} -> new box */
    return t.replace(/\{speaker:[0-9a-f]{2}\}/g, '').replace(/\{name:([0-9a-f]{2})\}/g, function (m, id) { return '[' + charName(parseInt(id, 16)) + ']'; }).replace(/\{:\}/g, ':').replace(/\{page\}/g, ' ▸ ');
  }
  function rawLine(i) { return S.g.text.raw[i] || new Uint8Array([0]); }
  function lineText(i) { return S.st.text[i] !== undefined ? S.st.text[i] : FF4.textDecode(rawLine(i)); }
  


  var XV = { sel: 'place', area: 'CN_baron_town', room: null, scene: null, names: 'heroes', q: '' };
  function scriptLines(si) {
    var out = []; if (!(si >= 0 && si < S.w.scr.n)) return out; var s = S.w.scr.get(si), q = 0, st = 0;
    while (q < s.length - 1 && st++ < 20000) { var o = FF4W.u16(s, q); if (o >= 0x200 && o !== 0xffff) break; if ((o === 0x0d || o === 0x0e || o === 0x10) && out.indexOf(FF4W.u16(s, q + 2)) < 0) out.push(FF4W.u16(s, q + 2)); q += o === 0xffff ? 2 : FF4W.oplen(o); }
    return out;
  }
  function textIndex() {
    if (S.txIdx && S.txIdx.w === S.w) return S.txIdx;
    var X = S.txIdx = { w: S.w, where: {}, rooms: {}, owned: {} };
    areas().forEach(function (c) {
      if (/^wld_map/.test(c)) return;
      (mapIndex()[c] || []).forEach(function (f) {
        var mids = mapIds(f); if (!mids.length) return;
        var scenes = [], ppl = [];
        mids.forEach(function (mid) { var m = S.w.objList(mid).main; if (m >= 0 && !X.owned[m]) { X.owned[m] = 1; scriptLines(m).forEach(function (l) { if (scenes.indexOf(l) < 0) scenes.push(l); }); } });
        var pp = []; try { pp = S.w.people(f); } catch (e) { pp = []; }
        pp.forEach(function (pe) { var any = pe.lines.some(function (t) { return t.msg.length; }); if (any) ppl.push(pe); if (pe.scr >= 0) X.owned[pe.scr] = 1; });
        var talkIds = {}; ppl.forEach(function (pe) { pe.lines.forEach(function (t) { t.msg.forEach(function (l) { talkIds[l] = 1; }); }); });
        scenes = scenes.filter(function (l) { return !talkIds[l]; });
        if (!scenes.length && !ppl.length) return;
        (X.rooms[c] = X.rooms[c] || []).push({ file: f, scenes: scenes, ppl: ppl });
        scenes.forEach(function (l) { X.where[l] = X.where[l] || [c, f, 'When you walk in']; });
        ppl.forEach(function (pe, k) { pe.lines.forEach(function (t) { t.msg.forEach(function (l) { X.where[l] = X.where[l] || [c, f, 'Person ' + (k + 1)]; }); }); });
      });
    });
    /* story scenes: scripts with several lines that no room or person owns */
    X.scenes = [];
    for (var si = 0; si < S.w.scr.n; si++) { if (X.owned[si]) continue; var L = scriptLines(si).filter(function (l) { return S.g.text.raw[l] && S.g.text.raw[l].length > 2; }); var talky = L.filter(function (l) { return /\{:\}|\{speaker/.test(lineText(l)); }); if (L.length >= 3 && talky.length >= 2) X.scenes.push({ si: si, lines: L, first: talky[0] }); }
    return X;
  }
  function sceneTitle(sc) {
    var t = pretty(lineText(sc.first || sc.lines[0])).split(' ▸ ')[0].replace(/\{[^}]*\}/g, '').replace(/\s+/g, ' ').trim();
    return (t.length > 70 ? t.slice(0, 68) + '…' : t) || 'Scene';
  }
  function textView() {
    var wrap = h('div', { class: 'stack' });
    wrap.appendChild(h('section', { class: 'card' }, h('h3', null, 'Text and dialogue'),
      h('p', { class: 'note', text: 'Every line of the English script, read from your copy. Pick a place to see what its people say, open the story scenes, rename things, or search. Change a line and the game says your version. Names in [brackets] change with the hero’s name, so keep them as they are.' })));
    if (!worldReady()) { wrap.appendChild(h('p', { class: 'note', text: S.wErr ? 'Couldn’t read the event scripts: ' + S.wErr : 'Opening the event scripts…' })); return wrap; }
    var X = textIndex(), nch = Object.keys(S.st.text).length;
    /* left: what to pick */
    function pick(sel, label, cnt, extra) {
      return h('button', { type: 'button', class: 'txpick' + (XV.sel === sel && (!extra || extra()) ? ' on' : ''), onclick: function () { XV.sel = sel; render(); } }, h('span', null, label), cnt !== undefined ? h('small', { text: String(cnt) }) : null);
    }
    var srch = h('input', { type: 'search', placeholder: 'Search every line…', 'aria-label': 'Search text', value: XV.q });
    srch.addEventListener('keydown', function (e) { if (e.key === 'Enter') { XV.q = srch.value; XV.sel = 'search'; render(); } });
    var places = h('div', { class: 'txplaces' });
    PLACE_GROUPS.forEach(function (g) {
      var mine = Object.keys(X.rooms).filter(function (c) { return areaGroup(c) === g[0]; }).sort(function (p, q) { return areaName(p).localeCompare(areaName(q)); }); if (!mine.length) return;
      var open = XV.sel === 'place' && mine.indexOf(XV.area) >= 0;
      places.appendChild(h('details', { class: 'txgrp', open: open ? true : null }, h('summary', null, g[1] + ' (' + mine.length + ')'),
        h('div', { class: 'txlist' }, mine.map(function (c) { return h('button', { type: 'button', class: 'txpick sub' + (XV.sel === 'place' && XV.area === c ? ' on' : ''), onclick: function () { XV.sel = 'place'; XV.area = c; XV.room = null; render(); } }, areaName(c)); }))));
    });
    var NAMEK = [['heroes', 'Heroes'], ['items', 'Items and gear'], ['spells', 'Spells'], ['abilities', 'Abilities'], ['monsters', 'Monsters']];
    var side = h('section', { class: 'card txside' },
      h('div', { class: 'bar' }, srch),
      h('h4', null, 'Story'), pick('story', '📖 Story scenes', X.scenes.length),
      h('h4', null, 'Places'), places,
      h('h4', null, 'Names'), h('div', { class: 'txlist' }, NAMEK.map(function (n) { return h('button', { type: 'button', class: 'txpick sub' + (XV.sel === 'names' && XV.names === n[0] ? ' on' : ''), onclick: function () { XV.sel = 'names'; XV.names = n[0]; render(); } }, n[1]); })),
      h('h4', null, 'Yours'), pick('changes', '✎ Lines you changed', nch));
    /* right: the lines */
    var main = h('section', { class: 'card txmain' });
    if (XV.sel === 'place') {
      if (!X.rooms[XV.area]) XV.area = Object.keys(X.rooms).filter(function (c) { return c === 'CN_baron_town'; })[0] || Object.keys(X.rooms)[0];
      var R = X.rooms[XV.area] || [], cur = R.filter(function (r) { return r.file === XV.room; })[0] || R[0];
      var rs = h('select', { 'aria-label': 'Room', onchange: function () { XV.room = rs.value; render(); } });
      R.forEach(function (r) { var n = r.scenes.length + r.ppl.length; var o = h('option', { value: r.file, text: mapName(XV.area, r.file) + ' · ' + (r.ppl.length ? r.ppl.length + (r.ppl.length === 1 ? ' person' : ' people') : '') + (r.ppl.length && r.scenes.length ? ', ' : '') + (r.scenes.length ? r.scenes.length + (r.scenes.length === 1 ? ' scene line' : ' scene lines') : '') }); if (cur && r.file === cur.file) o.selected = true; rs.appendChild(o); });
      main.appendChild(h('div', { class: 'txhead' }, h('h3', null, areaName(XV.area)), rs,
        h('button', { type: 'button', class: 'ghost small', onclick: function () { S.area = XV.area; S.map = cur ? cur.file : null; S.wantMap = cur ? cur.file : null; S.mode = 'look'; go('maps'); } }, 'Open on the map')));
      if (cur) {
        if (cur.scenes.length) { main.appendChild(h('h4', null, '🎬 When you walk in (story scenes in this room)')); cur.scenes.forEach(function (l) { main.appendChild(lineCard(l)); }); }
        cur.ppl.forEach(function (pe, k) {
          var box = h('div', { class: 'txperson' }, h('div', { class: 'txphead' }, portrait(pe, 1), h('b', null, 'Person ' + (k + 1)), h('span', { class: 'note', text: 'square ' + pe.x + ', ' + pe.y })));
          pe.lines.forEach(function (t, j) {
            if (!t.msg.length) return;
            if (pe.lines.length > 1) box.appendChild(h('h5', { class: 'npcwhen', text: WHEN[Math.min(j, WHEN.length - 1)] }));
            t.msg.forEach(function (l) { if (S.g.text.raw[l]) box.appendChild(lineCard(l)); });
          });
          main.appendChild(box);
        });
      }
    } else if (XV.sel === 'story') {
      var sc = X.scenes.filter(function (x) { return x.si === XV.scene; })[0] || X.scenes[0], ix = X.scenes.indexOf(sc);
      var ss = h('select', { 'aria-label': 'Scene', onchange: function () { XV.scene = +ss.value; render(); } });
      X.scenes.forEach(function (x, k) { var o = h('option', { value: String(x.si), text: (k + 1) + '. ' + sceneTitle(x) }); if (x === sc) o.selected = true; ss.appendChild(o); });
      main.appendChild(h('div', { class: 'txhead' }, h('h3', null, 'Story scenes'), ss,
        h('button', { type: 'button', class: 'ghost small', disabled: ix > 0 ? null : true, onclick: function () { XV.scene = X.scenes[ix - 1].si; render(); } }, '‹ Previous'),
        h('button', { type: 'button', class: 'ghost small', disabled: ix < X.scenes.length - 1 ? null : true, onclick: function () { XV.scene = X.scenes[ix + 1].si; render(); } }, 'Next ›')));
      main.appendChild(h('p', { class: 'note', text: 'Cutscenes, battle talk and events that play when you step somewhere. They’re listed in the order the game stores them, named by their first line. Scene ' + (ix + 1) + ' of ' + X.scenes.length + ', ' + (sc ? sc.lines.length : 0) + ' lines.' }));
      if (sc) sc.lines.forEach(function (l) { main.appendChild(lineCard(l)); });
    } else if (XV.sel === 'names') {
      var rows = [];
      if (XV.names === 'heroes') for (var k = 1; k < 16; k++) { var n0 = pretty(lineText(358 + k)); if (n0 && rows.every(function (r) { return r[1] !== n0; })) rows.push([358 + k, n0]); }
      if (XV.names === 'items') itemList().forEach(function (it) { rows.push([FF4ITEMS.ITEMNAME + it[0], shownName(FF4ITEMS.ITEMNAME + it[0])]); });
      if (XV.names === 'spells') for (var sp = 1; sp < 172; sp++) { var n1 = shownName(FF4ITEMS.SPELLNAME + sp); if (n1 && !/^Monster \d|^Dummy$|^Object \d/.test(n1)) rows.push([FF4ITEMS.SPELLNAME + sp, n1]); }
      if (XV.names === 'abilities') FF4CMDS.forEach(function (ab) { var n2 = shownName(FF4ITEMS.ABNAME + ab); if (n2) rows.push([FF4ITEMS.ABNAME + ab, n2]); });
      if (XV.names === 'monsters') for (var mo = 0; mo < 300; mo++) { var n3 = pretty(lineText(4013 + mo)).replace(/\{90\}/g, '-'); if (n3 && !/^Not Used/.test(n3)) rows.push([4013 + mo, n3]); }
      main.appendChild(h('div', { class: 'txhead' }, h('h3', null, (NAMEK.filter(function (n) { return n[0] === XV.names; })[0] || [0, 'Names'])[1]), h('span', { class: 'note', text: rows.length + ' names. Type a new name and press Enter.' })));
      main.appendChild(h('div', { class: 'txnames' }, rows.map(function (r) {
        var inp = h('input', { type: 'text', value: pretty(lineText(r[0])).replace(/\{90\}/g, '-'), maxlength: 24, 'aria-label': 'Name for ' + r[1] }), msg = h('span', { class: 'note bad' });
        inp.addEventListener('change', function () { var e = setName(r[0], inp.value.trim()); msg.textContent = e; if (!e) render(); });
        var ch = S.st.text[r[0]] !== undefined;
        return h('label', { class: 'txname' + (ch ? ' chg' : '') }, h('span', { class: 'note', text: ch ? 'was ' + pretty(FF4.textDecode(rawLine(r[0]))) : '' }), inp, msg);
      })));
    } else {
      var needle = XV.sel === 'search' ? XV.q.toLowerCase().trim() : '', raw = S.g.text.raw, out = [];
      for (var i = 0; i < raw.length && out.length < 80; i++) {
        if (!raw[i] || raw[i].length < 2) continue;
        if (needle ? pretty(lineText(i)).toLowerCase().indexOf(needle) >= 0 : S.st.text[i] !== undefined) out.push(i);
      }
      main.appendChild(h('div', { class: 'txhead' }, h('h3', null, needle ? 'Lines with “' + XV.q + '”' : 'Lines you changed'), h('span', { class: 'note', text: out.length >= 80 ? 'Showing the first 80. Add a word to narrow it down.' : out.length + (out.length === 1 ? ' line' : ' lines') })));
      if (!out.length) main.appendChild(h('p', { class: 'note', text: needle ? 'Nothing found. Try fewer words.' : 'You haven’t changed any lines yet. Pick a place or a story scene on the left.' }));
      out.forEach(function (l) {
        var wh = X.where[l];
        if (wh) main.appendChild(h('button', { type: 'button', class: 'txwhere', onclick: function () { XV.sel = 'place'; XV.area = wh[0]; XV.room = wh[1]; render(); } }, '📍 ' + areaName(wh[0]) + ' › ' + mapName(wh[0], wh[1]) + ' › ' + wh[2]));
        main.appendChild(lineCard(l));
      });
    }
    wrap.appendChild(h('div', { class: 'twocol txws' }, side, main));
    return wrap;
  }
  function lineCard(i) {
    var isNew = i >= S.g.text.raw.length, orig = isNew ? null : FF4.textDecode(S.g.text.raw[i]), cur = lineText(i), changed = !isNew && S.st.text[i] !== undefined;
    var ta = h('textarea', { rows: 3, 'aria-label': 'Line ' + i, spellcheck: 'true' }); ta.value = editable(cur);
    var msg = h('p', { class: 'note' });
    ta.addEventListener('change', function () {
      var raw = unedit(ta.value, cur), enc = FF4.textEncode(raw);
      if (enc.bad) { msg.className = 'note bad'; msg.textContent = 'The game can’t show these letters: ' + enc.bad + '. Use plain letters, numbers and . , ! ? \''; return; }
      if (raw === orig && !isNew) delete S.st.text[i]; else S.st.text[i] = raw;
      save(); render();
    });
    return h('div', { class: 'textline' + (changed ? ' chg' : '') }, h('div', { class: 'textmeta' }, h('b', null, plain() ? '' : '#' + i + ' '), changed ? h('span', { class: 'chip', text: 'Changed' }) : null,
      changed ? h('button', { type: 'button', class: 'ghost small', onclick: function () { delete S.st.text[i]; save(); render(); } }, 'Put it back') : null), ta, msg,
      changed ? h('p', { class: 'note', text: 'Was: ' + pretty(orig) }) : null);
  }
  /* what people type: [Cecil] for name codes, a new line per text box, ":" after the speaker */
  function editable(t) { return t.replace(/\{speaker:[0-9a-f]{2}\}/g, '').replace(/\{name:([0-9a-f]{2})\}/g, function (m, id) { return '[' + charName(parseInt(id, 16)) + ']'; }).replace(/\{:\}/g, ':').replace(/\{page\}/g, '\n§\n'); }
  function unedit(v, cur) {
    var ids = {}; (cur.match(/\{name:([0-9a-f]{2})\}/g) || []).forEach(function (m) { var id = m.slice(6, 8); ids[charName(parseInt(id, 16))] = id; });
    for (var k = 1; k < 16; k++) { var n = charName(k); if (!ids[n] && n.indexOf('Hero') < 0) ids[n] = (k < 16 ? '0' : '') + k.toString(16); }
    var speakers = cur.match(/\{speaker:[0-9a-f]{2}\}/g) || [], si = 0, t = v.replace(/\r/g, '').replace(/\n?§\n?/g, '{page}');
    t = t.replace(/\[([^\]]+)\]/g, function (m, n) { return ids[n] ? '{name:' + ids[n] + '}' : m; });
    /* keep the speaker codes where they were: before each "{name:xx}:" at the start of a box */
    t = t.split('{page}').map(function (box) { return box.replace(/^(\{name:([0-9a-f]{2})\}):/, function (m, nm, id) { return '{speaker:' + id + '}' + nm + '{:}'; }).replace(/^([A-Za-z' ]{2,20}):/, function (m, w) { return w + '{:}'; }); }).join('{page}');
    return t;
  }

  /* ---------- weapons, armor, items, spells and abilities ---------- */
  /* Names are lines of the game's English text (shared with Interlude and The After Years, which use the same lines).
     Numbers are tables in the program file (items.js). Pictures: the game's own item icons and party portraits. */
  var IV = { kind: 'weapons', sel: {}, q: '' };
  function ivLoad() {
    if (S.iv && S.iv.g === S.g) return S.iv.p;
    var st = S.iv = { g: S.g, ready: false, err: null };
    st.p = Promise.all([FF4W.openEboot(S.g), FF4.file(S.g, 'data/menu/menu_common.lzs'), FF4.file(S.g, 'data/menu/menu_common_4.lzs')]).then(function (r) {
      st.D = new FF4ITEMS.Data(r[0].elf);
      function sheet(c, name) { var e = FF4.entries(c).filter(function (x) { return x.name === name; })[0]; return e ? FF4.pic(c, e.off, e.size) : null; }
      function url(p, x, y, w, hh) {
        var cv = document.createElement('canvas'); cv.width = w; cv.height = hh; var id = new ImageData(w, hh);
        for (var yy = 0; yy < hh; yy++) for (var xx = 0; xx < w; xx++) { var s = ((y + yy) * p.w + x + xx) * 4, t = (yy * w + xx) * 4; for (var k = 0; k < 4; k++) id.data[t + k] = p.rgba[s + k]; }
        cv.getContext('2d').putImageData(id, 0, 0); return cv.toDataURL();
      }
      var ic = sheet(r[1], 'itemicon.tm2'); st.icons = [];
      if (ic) for (var i = 0; i < 28; i++) st.icons.push(url(ic, (i % 7) * 14, Math.floor(i / 7) * 14, 12, 12));
      st.faces = {};
      for (var fi = 0; fi < 18; fi++) { var n = ('0' + fi).slice(-2), f = sheet(r[2], 'face_4_' + n + '.tm2'); if (f) st.faces[fi] = url(f, 0, 0, f.w, f.h); }
      st.ready = true; render();
    }, function (e) { st.err = e.message || String(e); render(); });
    return st.p;
  }
  

  var FF4CMDS = [0, 1, 2, 3, 4, 5, 6, 9, 10, 12, 13, 14, 15, 19, 20, 21, 22, 23, 24, 25, 26, 56, 57, 58, 59];
  function ff4Cmds(cur) {
    var L = FF4CMDS.slice(); if (cur !== undefined && cur < FF4ITEMS.NAB && L.indexOf(cur) < 0) L.push(cur);
    return L.map(function (a) { return [a, (shownName(nameLine('abilities', a)) || ('Command ' + a)) + (FF4CMDS.indexOf(a) < 0 ? ' (not FF4)' : '')]; });
  }
  function nameLine(kind, id) { return kind === 'spells' ? FF4ITEMS.SPELLNAME + id : kind === 'abilities' ? FF4ITEMS.ABNAME + id : FF4ITEMS.ITEMNAME + id; }
  function shownName(line) { return pretty(lineText(line)).replace(/\{90\}/g, '-'); }
  function setName(line, v) {
    var raw = String(v).replace(/-/g, '{90}'), orig = FF4.textDecode(rawLine(line)), enc = FF4.textEncode(raw);
    if (enc.bad) return 'The game can’t show these letters: ' + enc.bad;
    if (raw === orig) delete S.st.text[line]; else S.st.text[line] = raw;
    save(); return '';
  }
  /* current values = the game's, with this page's changes on top */
  function curItem(id) {
    var D = S.iv.D, o = D.item(id), q = D.equip(id), c = (S.st.item || {})[id] || {};
    var v = { id: id, price: c.price !== undefined ? c.price : o.price, cat: o.cat, type: o.type };
    if (q) { ['power', 'acc', 'mdef', 'meva', 'who'].forEach(function (k) { v[k] = c[k] !== undefined ? c[k] : q[k]; }); v.stats = c.stats || q.stats; v.eq = q; }
    var f = D.fx(id); if (q && f) { ['elem', 'st', 'race', 'flags'].forEach(function (k) { v[k] = c[k] !== undefined ? c[k] : f[k]; }); v.fx = f; }
    v.orig = o; return v;
  }
  function setItem(id, k, val) {
    var D = S.iv.D, o = D.item(id), q = D.equip(id) || {}, fx = D.fx(id) || {}, base = k === 'price' ? o.price : k in fx ? fx[k] : q[k];
    S.st.item = S.st.item || {}; var c = S.st.item[id] = S.st.item[id] || {};
    if (JSON.stringify(val) === JSON.stringify(base)) delete c[k]; else c[k] = val;
    if (!Object.keys(c).length) delete S.st.item[id];
    save();
  }
  function curSpell(s) { var o = S.iv.D.spell(s), c = (S.st.spell || {})[s] || {}, v = { id: s, orig: o }; Object.keys(o).forEach(function (k) { v[k] = c[k] !== undefined ? c[k] : o[k]; }); return v; }
  function setSpell(s, k, val) {
    var o = S.iv.D.spell(s); S.st.spell = S.st.spell || {}; var c = S.st.spell[s] = S.st.spell[s] || {};
    if (val === o[k]) delete c[k]; else c[k] = val;
    if (!Object.keys(c).length) delete S.st.spell[s];
    save();
  }
  function ivList(kind) {
    var D = S.iv.D, out = [];
    if (kind === 'spells') { for (var s = 1; s < 172; s++) { var n = shownName(nameLine('spells', s)); if (!n || /^Monster \d|^Dummy$|^Object \d/.test(n)) continue; out.push(s); } return out; }
    if (kind === 'abilities') { for (var a = 0; a < FF4ITEMS.NAB; a++) if (shownName(nameLine('abilities', a))) out.push(a); return out; }
    D.make = S.st.make || {};
    FF4ITEMS.ids().forEach(function (id) {
      if (FF4ITEMS.isSpare(id) && !D.make[id]) return;
      var n = shownName(nameLine('items', id)); if (!n || n === 'None' && !D.make[id]) return;
      var cat = D.cat(id), eq = !!D.equip(id) && FF4ITEMS.CAT[cat];
      var k = eq ? (cat >= 19 ? 'armor' : 'weapons') : 'items';
      if (k === kind) out.push(id);
    });
    return out;
  }
  /* split each list by type (the game's own categories; spells by the game's own order: 1-24 white, 25-48 black, 49-63 summons) */
  var SPELLGROUPS = [['white', 'White Magic', 1, 24, 22], ['black', 'Black Magic', 25, 48, 23], ['summon', 'Summons', 49, 63, 24], ['special', 'Twincast, Ninjutsu & more', 64, 75, 0], ['enemy', 'Summon & Enemy Attacks', 76, 171, 0]];
  var PLURAL = { 1: 'Claws', 2: 'Rods', 3: 'Staves', 4: 'Dark Swords', 5: 'Swords', 6: 'Holy Swords', 7: 'Spears', 8: 'Knives', 9: 'Katanas', 10: 'Shuriken', 11: 'Boomerangs', 13: 'Axes', 14: 'Hammers', 15: 'Harps', 16: 'Bows', 17: 'Arrows', 18: 'Whips', 19: 'Shields', 20: 'Helmets', 21: 'Armor', 22: 'Gloves & Rings' };
  function ivTypeOf(kind, id) {
    if (kind === 'spells') { for (var g = 0; g < SPELLGROUPS.length; g++) if (id >= SPELLGROUPS[g][2] && id <= SPELLGROUPS[g][3]) return SPELLGROUPS[g][0]; return 'enemy'; }
    if (kind === 'abilities') return 'all';
    if (kind === 'items') return S.iv.D.item(id).type & 128 ? 'key' : 'use';
    return String(S.iv.D.cat(id));
  }
  function ivTypes(kind, all) {
    if (kind === 'spells') return SPELLGROUPS.map(function (g) { return [g[0], g[1], g[4]]; });
    if (kind === 'abilities') return [];
    if (kind === 'items') return [['use', 'Usable Items', 25], ['key', 'Key Items', 26]];
    var seen = {}; all.forEach(function (id) { seen[ivTypeOf(kind, id)] = 1; });
    return Object.keys(seen).sort(function (a, b) { return a - b; }).map(function (c) { return [c, PLURAL[c] || FF4ITEMS.CAT[c], FF4ITEMS.ICON[c] || 0]; });
  }
  function ivIcon(kind, id) {
    var st = S.iv, i;
    if (kind === 'abilities') i = 0;
    else if (kind === 'spells') { i = 0; SPELLGROUPS.forEach(function (g) { if (id >= g[2] && id <= g[3]) i = g[4]; }); }
    else { var cat = st.D.cat(id); st.D.make = S.st.make || {}; i = st.D.equip(id) && FF4ITEMS.ICON[cat] ? FF4ITEMS.ICON[cat] : 25; }
    return i && st.icons[i] ? h('img', { class: 'ivicon', src: st.icons[i], alt: '' }) : h('span', { class: 'ivicon none' });
  }
  function ivChanged(kind, id) {
    if (S.st.text[nameLine(kind, id)] !== undefined || (S.st.make || {})[id]) return true;
    if (kind === 'abilities') return S.st.text[FF4ITEMS.ABDESC + id] !== undefined;
    if (kind === 'spells') return !!(S.st.spell || {})[id];
    return !!(S.st.item || {})[id];
  }
  function itemsView() {
    ivLoad();
    var st = S.iv, wrap = h('div', { class: 'stack' });
    var kinds = [['weapons', 'Weapons'], ['armor', 'Armor'], ['items', 'Items'], ['spells', 'Spells and attacks'], ['abilities', 'Abilities']];
    var head = h('section', { class: 'card' }, h('h3', null, 'Weapons, items and magic'),
      h('p', { class: 'note', text: 'Every weapon, piece of armor, item, spell and ability in the game, read from your copy. Rename anything, change prices and power, pick who can use each piece of gear, or make brand-new gear with “+ New weapon” and “+ New armor”. What each shop sells is set on the Maps tab: click the shopkeeper.' }),
      h('div', { class: 'maptabs', role: 'tablist' }, kinds.map(function (k) {
        return h('button', { type: 'button', class: 'maptab' + (IV.kind === k[0] ? '' : ' ghost'), role: 'tab', 'aria-selected': IV.kind === k[0] ? 'true' : 'false', onclick: function () { IV.kind = k[0]; IV.q = ''; render(); } }, k[1]);
      })));
    wrap.appendChild(head);
    if (IV.kind === 'items') {
      wrap.appendChild(featLink('One Heal item for every ailment, like the 1991 Super Nintendo game, is ' + (optOn('ff2heal') ? 'on' : 'off') + '. The switch is on the PLAY side.', 'phelp'));
    }
    if (st.err) { wrap.appendChild(h('p', { class: 'note bad', text: 'Could not read the item tables: ' + st.err })); return wrap; }
    if (!st.ready) { wrap.appendChild(h('p', { class: 'note', text: 'Opening the item tables…' })); return wrap; }
    var all = ivList(IV.kind), types = ivTypes(IV.kind, all);
    IV.type = IV.type || {};
    var ty = IV.type[IV.kind]; if (types.length && !types.some(function (t) { return t[0] === ty; })) ty = IV.type[IV.kind] = types[0][0];
    if (types.length) wrap.appendChild(h('div', { class: 'ivtypes', role: 'tablist', 'aria-label': 'Type' }, types.map(function (t) {
      var n = all.filter(function (id) { return ivTypeOf(IV.kind, id) === t[0]; }).length;
      return h('button', { type: 'button', class: 'ivtype' + (t[0] === ty ? ' on' : ''), role: 'tab', 'aria-selected': t[0] === ty ? 'true' : 'false', onclick: function () { IV.type[IV.kind] = t[0]; IV.q = ''; render(); } },
        t[2] && st.icons[t[2]] ? h('img', { src: st.icons[t[2]], alt: '' }) : null, h('span', { text: t[1] }), h('small', { text: String(n) }));
    })));
    var list = types.length ? all.filter(function (id) { return ivTypeOf(IV.kind, id) === ty; }) : all, sel = IV.sel[IV.kind];
    if (sel === undefined || list.indexOf(sel) < 0) sel = IV.sel[IV.kind] = list[0];
    var q = h('input', { type: 'search', placeholder: 'Find by name (searches every type)', 'aria-label': 'Find by name', value: IV.q });
    var box = h('div', { class: 'ivcards', role: 'listbox', 'aria-label': 'Pick one to edit' });
    function fill() {
      var needle = IV.q.toLowerCase(), src = needle ? all : list;
      box.replaceChildren.apply(box, src.filter(function (id) { return !needle || shownName(nameLine(IV.kind, id)).toLowerCase().indexOf(needle) >= 0; }).map(function (id) {
        return h('button', { type: 'button', class: 'ivcard' + (id === sel ? ' on' : '') + (ivChanged(IV.kind, id) ? ' chg' : ''), role: 'option', 'aria-selected': id === sel ? 'true' : 'false',
          onclick: function () { IV.sel[IV.kind] = id; if (types.length) IV.type[IV.kind] = ivTypeOf(IV.kind, id); IV.q = ''; render(); } },
          ivIcon(IV.kind, id), h('span', { class: 'ivcn', text: shownName(nameLine(IV.kind, id)) }), h('small', { text: ivSummary(IV.kind, id) }));
      }));
    }
    q.addEventListener('input', function () { IV.q = q.value; fill(); });
    fill();
    wrap.appendChild(h('div', { class: 'ivgrid' }, h('section', { class: 'card ivside' }, IV.kind === 'weapons' || IV.kind === 'armor' ? ivMaker(IV.kind, list, sel) : null, q, box), ivEditor(IV.kind, sel)));
    wrap.appendChild(h('p', { class: 'note credit' }, 'Status effect meanings from ', h('a', { href: 'https://github.com/aexoden/ff4-documentation/blob/master/data-structures.rst', target: '_blank', rel: 'noopener' }, 'aexoden’s FF4 documentation'),
      '. Armor stat order checked against ', h('a', { href: 'https://almarsguides.com/retro/walkthroughs/GBA/games/FinalFantasyIVAdvance/misc/lists/armor/', target: '_blank', rel: 'noopener' }, 'Almar’s Guides'),
      ', who-uses-what against ', h('a', { href: 'https://strategywiki.org/wiki/Final_Fantasy_IV/Weapons', target: '_blank', rel: 'noopener' }, 'StrategyWiki'), '.'));
    return wrap;
  }
  /* make a new weapon or piece of armor in one of the game's empty gear slots. Weapons and armor share the slots: 70 and 96 always,
     plus 325-494 with "Final Fantasy IV only" on. Bows and arrows only fit 70 and 96 (the game finds them by number). */
  function gearSlots() {
    var mk = S.st.make || {}, all = FF4ITEMS.slots(optOn('ff4only')).filter(function (i) { return !mk[i] && !(i === INTRO_SLOT && optOn('cecilIntro')); });
    return { all: all, small: all.filter(function (i) { return !FF4ITEMS.isExtra(i); }), extra: all.filter(FF4ITEMS.isExtra) };
  }
  function roomText(kind, n) { return n === 0 ? 'No room left for new gear' : 'You can add ' + n + ' more ' + (kind === 'armor' ? (n === 1 ? 'piece of armor' : 'pieces of armor') : (n === 1 ? 'weapon' : 'weapons')); }
  function ivMaker(kind, list, sel) {
    var mk = S.st.make = S.st.make || {}, fs = gearSlots(), free = fs.all;
    var word = kind === 'armor' ? 'armor' : 'weapon', box = h('details', { class: 'ivmake', open: IV.making ? true : null });
    box.appendChild(h('summary', null, h('b', { text: '+ New ' + word }), h('small', { class: 'ivroom', text: roomText(kind, free.length) })));
    box.addEventListener('toggle', function () { IV.making = box.open; });
    var shared = 'Weapons and armor share the same room' + (optOn('ff4only') ? ' (' + (FF4ITEMS.slots(true).length) + ' new pieces in all with Final Fantasy IV only on).' : ' (2 new pieces in all). Turn on “Final Fantasy IV only” (PLAY side, Features) for room for 170 more.');
    if (!free.length) { box.appendChild(h('p', { class: 'note', text: 'Every slot for new gear is in use. Remove one (open it and press “Remove this new gear”) to make another. ' + shared })); return box; }
    var pool = list.filter(function (i) { return !mk[i]; }), from = h('select', { 'aria-label': 'Start from' });
    pool.forEach(function (i) { from.appendChild(h('option', { value: String(i) }, shownName(nameLine('items', i)))); });
    if (pool.indexOf(sel) >= 0) from.value = String(sel);
    var nm = h('input', { type: 'text', maxlength: 24, placeholder: 'Name, like Moonblade', 'aria-label': 'Name' }), msg = h('small', { class: 'bad' });
    var room = h('p', { class: 'note' });
    function fit() { var c = S.iv.D.cat(+from.value); return FF4ITEMS.NOEXTRA[c] ? fs.small : fs.extra.concat(fs.small); }
    function showRoom() { var c = S.iv.D.cat(+from.value), n = fit().length;
      room.textContent = FF4ITEMS.NOEXTRA[c] ? 'Bows and arrows can only use the game’s own 2 empty slots: ' + (n ? 'room for ' + n + ' more.' : 'both are in use.') + ' ' + shared : shared; }
    from.addEventListener('change', showRoom); showRoom();
    box.appendChild(h('p', { class: 'note', text: 'It starts as a copy of the one you pick (same swing, look and special effects), then you set its own name, numbers and who can use it. Put it in a shop or a chest to find it in the game.' }));
    box.appendChild(room);
    box.appendChild(h('label', { class: 'ivname' }, h('span', { text: 'Start from' }), from));
    box.appendChild(h('label', { class: 'ivname' }, h('span', { text: 'Name' }), nm, msg));
    box.appendChild(h('button', { type: 'button', onclick: function () {
      var n = nm.value.trim(); if (!n) { msg.textContent = 'Give it a name first.'; return; }
      var ok = fit(); if (!ok.length) { msg.textContent = 'No slot left that fits this one.'; return; }
      var slot = ok[0], e = setName(nameLine('items', slot), n); if (e) { msg.textContent = e; return; }
      mk[slot] = +from.value; IV.sel[kind] = slot; IV.making = false; save(); render();
    } }, 'Make it'));
    return box;
  }
  function ivSummary(kind, id) {
    if (kind === 'spells') { var s = curSpell(id); return s.mp + ' MP'; }
    if (kind === 'abilities') return '';
    var v = curItem(id);
    if (v.eq) return (kind === 'armor' ? 'Def ' : 'Atk ') + v.power;
    return v.price ? v.price + ' gil' : '';
  }
  function numField(label, val, min, max, set, help) {
    var inp = h('input', { type: 'number', min: min, max: max, step: 1, value: val, 'aria-label': label });
    inp.addEventListener('change', function () { var n = Math.round(+inp.value); if (!isFinite(n)) n = val; n = Math.max(min, Math.min(max, n)); inp.value = n; set(n); render(); });
    return h('label', { class: 'ivnum' }, h('span', { text: label }), inp, help ? h('small', { text: help }) : null);
  }
  function nameField(line, label) {
    var inp = h('input', { type: 'text', maxlength: 24, value: shownName(line), 'aria-label': label }), msg = h('small', { class: 'bad' });
    inp.addEventListener('change', function () { var e = setName(line, inp.value.trim()); if (e) { msg.textContent = e; return; } render(); });
    var orig = pretty(FF4.textDecode(rawLine(line))).replace(/\{90\}/g, '-');
    return h('label', { class: 'ivname' }, h('span', { text: label }), inp, msg, S.st.text[line] !== undefined && orig !== 'None' ? h('small', { text: 'Was: ' + orig }) : null);
  }
  function ivEditor(kind, id) {
    var card = h('section', { class: 'card ivedit' });
    if (id === undefined) return card;
    var line = nameLine(kind, id), changed = ivChanged(kind, id);
    card.appendChild(h('div', { class: 'ivtitle' }, ivIcon(kind, id), h('h3', { text: shownName(line) }), changed ? h('span', { class: 'chip', text: 'Changed' }) : null,
      changed ? h('button', { type: 'button', class: 'ghost small', onclick: function () {
        delete S.st.text[line]; if (kind === 'abilities') delete S.st.text[FF4ITEMS.ABDESC + id];
        if (kind === 'spells') delete (S.st.spell || {})[id]; else if (kind !== 'abilities') delete (S.st.item || {})[id];
        if (S.st.make && S.st.make[id]) { delete S.st.make[id]; IV.sel[kind] = undefined; }
        save(); render(); } }, S.st.make && S.st.make[id] ? 'Remove this new gear' : 'Put it back') : null));
    card.appendChild(nameField(line, 'Name'));
    if (kind === 'abilities') {
      var dl = FF4ITEMS.ABDESC + id, ta = h('textarea', { rows: 2, 'aria-label': 'What it says in the menu' }); ta.value = editable(lineText(dl));
      ta.addEventListener('change', function () { var raw = unedit(ta.value, lineText(dl)), enc = FF4.textEncode(raw); if (enc.bad) return; if (raw === FF4.textDecode(rawLine(dl))) delete S.st.text[dl]; else S.st.text[dl] = raw; save(); render(); });
      card.appendChild(h('label', { class: 'ivname' }, h('span', { text: 'Help text' }), ta));
      card.appendChild(h('p', { class: 'note', text: 'Abilities are the commands in battle (Jump, Pray, Steal…). Rename them here; the change shows everywhere the game uses that word.' }));
      return card;
    }
    if (kind === 'spells') {
      var s = curSpell(id), set = function (k) { return function (n) { setSpell(id, k, n); }; };
      card.appendChild(h('div', { class: 'ivnums' },
        numField('MP cost', s.mp, 0, 255, set('mp')), numField('Power', s.power, 0, 255, set('power'), 'How strong it is'), numField('Hit %', s.hit, 0, 255, set('hit'))));
      var el = h('div', { class: 'ivchecks' }, h('b', { text: 'Element' }));
      FF4ITEMS.ELEM.forEach(function (e) { el.appendChild(ivCheck(e[1], !!(s.elem & e[0]), function (on) { setSpell(id, 'elem', on ? s.elem | e[0] : s.elem & ~e[0]); })); });
      card.appendChild(el);
      var stt = h('div', { class: 'ivchecks' }, h('b', { text: 'Status it causes (or cures, for healing spells)' }));
      FF4ITEMS.ST1.forEach(function (n, b) { stt.appendChild(ivCheck(n, !!(s.st1 >> b & 1), function (on) { setSpell(id, 'st1', on ? s.st1 | 1 << b : s.st1 & ~(1 << b)); })); });
      FF4ITEMS.ST2.forEach(function (n, b) { if (n) stt.appendChild(ivCheck(n, !!(s.st2 >> b & 1), function (on) { setSpell(id, 'st2', on ? s.st2 | 1 << b : s.st2 & ~(1 << b)); })); });
      card.appendChild(stt);
      return card;
    }
    var v = curItem(id), setI = function (k) { return function (n) { setItem(id, k, n); }; };
    var nums = h('div', { class: 'ivnums' }, numField('Price (gil)', v.price, 0, 9999999, setI('price'), 'What shops charge'));
    if (v.eq) {
      var arm = kind === 'armor';
      nums.appendChild(numField(arm ? 'Defense' : 'Attack', v.power, 0, 255, setI('power')));
      nums.appendChild(numField(arm ? 'Evasion %' : 'Accuracy %', v.acc, 0, 255, setI('acc')));
      if (arm) { nums.appendChild(numField('Magic defense', v.mdef, 0, 255, setI('mdef'))); nums.appendChild(numField('Magic evasion %', v.meva, 0, 255, setI('meva'))); }
      FF4ITEMS.STATS.forEach(function (n, k) { nums.appendChild(numField(n + ' +/-', v.stats[k], -128, 127, function (x) { var a = v.stats.slice(); a[k] = x; setItem(id, 'stats', a); })); });
    }
    card.appendChild(nums);
    if (v.eq) {
      var who = h('div', { class: 'ivwho' }, h('b', { text: 'Who can use it' }));
      FF4ITEMS.WHO.forEach(function (w) {
        var bits = w[0], on = bits.every(function (b) { return v.who >>> b & 1; }), face = S.iv.faces[w[1]];
        who.appendChild(h('button', { type: 'button', class: 'ivface' + (on ? ' on' : ''), 'aria-pressed': on ? 'true' : 'false', title: w[2],
          onclick: function () { var m = v.who; bits.forEach(function (b) { m = on ? (m & ~(1 << b)) >>> 0 : (m | (1 << b)) >>> 0; }); setItem(id, 'who', m); render(); } },
          face ? h('img', { src: face, alt: '' }) : null, h('span', { text: w[2] })));
      });
      card.appendChild(who);
      if ((S.st.make || {})[id]) card.appendChild(h('p', { class: 'note', text: 'New gear, made from ' + shownName(nameLine('items', S.st.make[id])) + '. Put it in a shop or a chest (Maps tab) so you can get it.' }));
      if (v.fx) card.appendChild(ivEffects(id, v, arm));
      card.appendChild(h('p', { class: 'note', text: FF4ITEMS.CAT[v.cat] + '.' }));
    } else {
      var gl = FF4ITEMS.GAMEHELP[id], dsc = gl ? pretty(lineText(gl)).replace(/\n/g, ' ') : FF4ITEMS.DESC[id];
      if (dsc) card.appendChild(h('div', { class: 'ivwhat' }, h('b', { text: 'What it does' }), h('p', { text: dsc }), h('small', { class: 'note', text: gl ? 'The game\u2019s own help text.' : 'Written for this tool from the story and item data.' })));
      card.appendChild(h('p', { class: 'note', text: v.type & 128 ? 'A key item: you can rename it and set its price.' : 'You can rename it and set its price. Sell price is half.' }));
    }
    return card;
  }
  /* element, status, race and flag checkboxes for a weapon or a piece of armor (items.js FXELEM / RACE / FLAGS) */
  function ivEffects(id, v, arm) {
    var box = h('div', { class: 'stack' });
    function bits(title, list, k, help) {
      var row = h('div', { class: 'ivchecks' }, h('b', { text: title }));
      list.forEach(function (e) { var m = e[0]; row.appendChild(ivCheck(e[1], (v[k] & m) === m, function (on) { setItem(id, k, on ? v[k] | m : v[k] & ~m); })); });
      if (help) row.appendChild(h('small', { class: 'note', text: help }));
      box.appendChild(row);
    }
    var el = FF4ITEMS.FXELEM.slice(); if (arm) el.push([128, 'Fully immune (no damage) instead of half']);
    bits(arm ? 'Resists these elements' : 'Attack element', el, 'elem', arm ? 'Fire and ice are opposites, and so are holy and dark: resisting one makes you weak to the other.' : 'Hits with this element (Drain heals the wielder by the damage done).');
    var stl = FF4ITEMS.ST1.map(function (n, b) { return [1 << b, n]; });
    FF4ITEMS.ST2.forEach(function (n, b) { if (n) stl.push([256 << b, n]); });
    stl.push([0x300, 'Slow stone']);
    bits(arm ? 'Protects from' : 'Can cause on hit', stl, 'st');
    bits(arm ? 'Takes less damage from' : 'Extra damage against', FF4ITEMS.RACE, 'race');
    bits('Other', FF4ITEMS.FLAGS.filter(function (f) { return !arm || !f[2]; }), 'flags');
    return box;
  }
  function ivCheck(label, on, set) {
    var c = h('input', { type: 'checkbox' }); c.checked = on;
    c.addEventListener('change', function () { set(c.checked); render(); });
    return h('label', { class: 'ivchk' }, c, h('span', { text: label }));
  }

  /* ---------- Heroes: starting stats, battle commands, level-up growth, spells learned (heroes.js) ---------- */
  var HV = { game: 'ff4', sub: 'start', sel: 0, job: 0, grow: 0, glv: 0, open: {} };
  /* tables shown on Level-up growth: the FF4 heroes plus Golbez's new one (13-15 are the later copies, hidden) */
  var GROW_SHOWN = [0, 1, 5, 2, 10, 3, 4, 6, 7, 8, 11, 12, 9, 16];
  function heroSt() { S.st.hero = S.st.hero || {}; ['start', 'cmd', 'grow', 'learn'].forEach(function (k) { S.st.hero[k] = S.st.hero[k] || {}; }); return S.st.hero; }
  function heroClean() { var hs = heroSt(); Object.keys(hs.grow).forEach(function (t) { if (!Object.keys(hs.grow[t]).length) delete hs.grow[t]; }); }
  function heroFace(n) { var f = S.iv && S.iv.faces && n >= 0 ? S.iv.faces[n] : null; return f ? h('img', { class: 'hrface', src: f, alt: '' }) : h('span', { class: 'hrface none' }); }
  function heroStart(k) { var o = FF4HEROES.start(S.iv.D.e, k, !!heroSt().golbez, !!heroSt().lv1), c = heroSt().start[k] || {}, v = {}; Object.keys(o).forEach(function (f) { v[f] = c[f] !== undefined ? c[f] : o[f]; }); v.orig = o; return v; }
  function setHeroStart(k, f, val) {
    var o = FF4HEROES.start(S.iv.D.e, k, !!heroSt().golbez, !!heroSt().lv1), hs = heroSt(), c = hs.start[k] = hs.start[k] || {};
    if (JSON.stringify(val) === JSON.stringify(o[f])) delete c[f]; else c[f] = val;
    if (!Object.keys(c).length) delete hs.start[k]; save();
  }
  function itemOptions(sel, val, filter) {
    sel.appendChild(h('option', { value: '0' }, '(nothing)'));
    FF4ITEMS.ids().forEach(function (i) { if (FF4ITEMS.isExtra(i) && !(S.st.make || {})[i]) return; if (filter && !filter(i)) return; var n = shownName(nameLine('items', i)); if (n && n !== 'None') sel.appendChild(h('option', { value: String(i) }, n)); });
    sel.value = String(val);
  }
  /* the level-up editor used for both games: one level in plain words on top, every level at a glance below (click a row).
     o: { name, face(), rows [{lv, exp, st[5], hp[2], mp[2], learn?[2]}], ed {lv: changes}, save(), reset(), note, spells? } */
  function growPanel(wrap, o) {
    var ed0 = o.ed() || {}, rows = o.rows;   /* o.ed() gives the live edit map (made on first write by o.edw()) */
    var cur = function (r) { var c = ed0[r.lv] || {}; return { lv: r.lv, exp: c.exp !== undefined ? c.exp : r.exp, st: c.st || r.st, hp: c.hp || r.hp, mp: c.mp || r.mp, learn: c.learn || r.learn }; };
    var C = rows.map(cur), byLv = {}; C.forEach(function (r, i) { byLv[r.lv] = i; });
    var gain = function (i, j) { return i ? C[i].st[j] - C[i - 1].st[j] : 0; };
    function setG(lv, f, val) {
      ed0 = o.edw(); var orig = rows[byLv[lv]][f], c = ed0[lv] = ed0[lv] || {};
      if (JSON.stringify(val) === JSON.stringify(orig)) delete c[f]; else c[f] = val;
      if (!Object.keys(c).length) delete ed0[lv];
    }
    var sel = HV.glv && byLv[HV.glv] !== undefined ? byLv[HV.glv] : Math.min(1, C.length - 1), R = C[sel];
    var ed = h('section', { class: 'card ivedit' });
    ed.appendChild(h('div', { class: 'ivtitle' }, o.face(), h('h3', { text: o.name + ': level ' + R.lv }), ed0[R.lv] ? h('span', { class: 'chip', text: 'Changed' }) : null));
    ed.appendChild(h('div', { class: 'hrnav' },
      h('button', { type: 'button', class: 'ghost small', disabled: sel <= 0 ? true : null, onclick: function () { HV.glv = C[sel - 1].lv; render(); } }, '← Level ' + (sel > 0 ? C[sel - 1].lv : '')),
      h('button', { type: 'button', class: 'ghost small', disabled: sel >= C.length - 1 ? true : null, onclick: function () { HV.glv = C[sel + 1].lv; render(); } }, 'Level ' + (sel < C.length - 1 ? C[sel + 1].lv : '') + ' →')));
    if (sel === 0) ed.appendChild(h('p', { class: 'note', text: 'Level ' + R.lv + ' is the first level in this list, so nothing is gained here. Pick a later level to change what a level-up gives.' }));
    else {
      var gs = h('div', { class: 'ivnums' });
      FF4HEROES.STATS.forEach(function (n, j) {
        gs.appendChild(numField(n + ' +', gain(sel, j), -9, 20, function (x) {
          var d = x - gain(sel, j); if (!d) return;
          for (var i = sel; i < C.length; i++) { var a = C[i].st.slice(); a[j] = Math.max(1, Math.min(99, a[j] + d)); setG(C[i].lv, 'st', a); C[i].st = a; }
          o.save();
        }, 'Now ' + R.st[j]));
      });
      ed.appendChild(h('div', { class: 'hrgain' }, h('b', { text: 'Stats gained at this level-up' }), h('p', { class: 'note', text: 'Changing a gain moves every later level by the same amount.' }), gs));
      var hp = h('div', { class: 'ivnums' });
      [['hp', 'HP'], ['mp', 'MP']].forEach(function (q) {
        var v = R[q[0]];
        hp.appendChild(numField(q[1] + ' gained, lowest', v[0], 0, 255, function (x) { setG(R.lv, q[0], [x, Math.max(x, v[1])]); o.save(); }));
        hp.appendChild(numField(q[1] + ' gained, highest', v[1], 0, 255, function (x) { setG(R.lv, q[0], [Math.min(x, v[0]), x]); o.save(); }));
      });
      ed.appendChild(h('div', { class: 'hrgain' }, h('b', { text: 'HP and MP gained at this level-up' }), h('p', { class: 'note', text: 'The game picks a random number between the lowest and the highest.' }), hp));
    }
    if (o.spells && R.learn) {
      var ls = h('div', { class: 'ivnums' });
      [0, 1].forEach(function (j) {
        var s = h('select', { 'aria-label': 'Spell learned ' + (j + 1) }); s.appendChild(h('option', { value: '0' }, '(nothing)'));
        o.spells.forEach(function (y) { s.appendChild(h('option', { value: String(y[0]) }, y[1])); });
        if (R.learn[j] && !o.spells.some(function (y) { return y[0] === R.learn[j]; })) s.appendChild(h('option', { value: String(R.learn[j]) }, 'Spell ' + R.learn[j]));
        s.value = String(R.learn[j]);
        s.addEventListener('change', function () { var a = R.learn.slice(); a[j] = +s.value; setG(R.lv, 'learn', a); o.save(); });
        ls.appendChild(h('label', { class: 'ivnum' }, h('span', { text: j ? 'And' : 'Learns' }), s));
      });
      ed.appendChild(h('div', { class: 'hrgain' }, h('b', { text: 'Spells learned at this level' }), ls));
    }
    ed.appendChild(h('div', { class: 'hrgain hrexp' }, h('b', { text: 'Experience' }), h('div', { class: 'ivnums' },
      numField('Total EXP needed', R.exp, 0, 9999999, function (x) { setG(R.lv, 'exp', x); o.save(); }, 'How much EXP in all the hero needs to reach this level.'))));
    if (ed0[R.lv]) ed.appendChild(h('button', { type: 'button', class: 'ghost small', onclick: function () { delete o.edw()[R.lv]; o.save(); } }, 'Put level ' + R.lv + ' back'));
    wrap.appendChild(ed);
    var card2 = h('section', { class: 'card' }, h('h3', null, 'All levels'),
      h('p', { class: 'note', text: 'Each row is one level-up: what the hero gains on reaching that level. Click a row to change it. ' + (o.note || '') }));
    var tbl = h('table', { class: 'hrgrow' }), head = h('tr');
    ['Level', 'EXP needed', 'HP gained', 'MP gained'].concat(FF4HEROES.STATS, o.spells ? ['Learns'] : []).forEach(function (x) { head.appendChild(h('th', { text: x })); });
    tbl.appendChild(h('thead', null, head)); var tb = h('tbody');
    var rng = function (a) { return a[0] === a[1] ? String(a[0]) : a[0] + '–' + a[1]; };
    var spn = function (id) { var f = (o.spells || []).filter(function (y) { return y[0] === id; })[0]; return f ? f[1] : 'Spell ' + id; };
    C.forEach(function (r, i) {
      var tr = h('tr', { class: (i === sel ? 'on ' : '') + (ed0[r.lv] ? 'chg' : ''), tabindex: '0', onclick: function () { HV.glv = r.lv; render(); } },
        h('td', { text: String(r.lv) }), h('td', { text: r.exp.toLocaleString('en-US') }), h('td', { text: i ? rng(r.hp) : '—' }), h('td', { text: i ? rng(r.mp) : '—' }));
      tr.addEventListener('keydown', function (ev) { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); HV.glv = r.lv; render(); } });
      r.st.forEach(function (v, j) { var d = gain(i, j); tr.appendChild(h('td', null, h('span', { class: 'hrval', text: String(v) }), d ? h('span', { class: 'hrup' + (d < 0 ? ' dn' : ''), text: (d > 0 ? ' +' : ' ') + d }) : null)); });
      if (o.spells) tr.appendChild(h('td', { text: (r.learn || []).filter(Boolean).map(spn).join(', ') }));
      tb.appendChild(tr);
    });
    tbl.appendChild(tb); card2.appendChild(h('div', { class: 'hrscroll' }, tbl));
    if (Object.keys(ed0).length) card2.appendChild(h('button', { type: 'button', class: 'ghost small', onclick: o.reset }, 'Put this whole table back'));
    wrap.appendChild(card2);
  }
  /* ---------- The After Years heroes (tay.js): the chapter packs are read when this page first opens ---------- */
  var TV = { sub: 'start', k: 12, ch: 0 };
  function taySt() { S.st.tay = S.st.tay || {}; S.st.tay.grow = S.st.tay.grow || {}; S.st.tay.start = S.st.tay.start || {}; return S.st.tay; }
  function tayClean() { var t = taySt(); Object.keys(t.grow).forEach(function (k) { if (!Object.keys(t.grow[k]).length) delete t.grow[k]; }); Object.keys(t.start).forEach(function (c) { Object.keys(t.start[c]).forEach(function (k) { if (!Object.keys(t.start[c][k]).length) delete t.start[c][k]; }); if (!Object.keys(t.start[c]).length) delete t.start[c]; }); }
  function tayLoad() {
    if (S.tay) return S.tay.p; var st = S.tay = { ready: false, packs: [], faces: {} };
    st.p = Promise.all(FF4TAY.PATHS.map(function (p) { return FF4.file(S.g, p); }).concat([FF4.file(S.g, 'data/menu/menu_common_ta.lzs')])).then(function (r) {
      st.packs = r.slice(0, FF4TAY.PATHS.length).map(function (c) { return new FF4TAY.Pack(c); });
      if (!st.packs.every(function (P) { return P.ok; })) throw new Error('a chapter’s hero data is not where it was expected');
      var mc = r[r.length - 1];
      FF4.entries(mc).forEach(function (x) { var m = /^face_ta_(\d\d)\.tm2$/.exec(x.name); if (!m) return; var pic = FF4.pic(mc, x.off, x.size); if (!pic) return;
        var cv = document.createElement('canvas'); cv.width = pic.w; cv.height = pic.h; var id = new ImageData(pic.w, pic.h); id.data.set(pic.rgba.subarray(0, pic.w * pic.h * 4)); cv.getContext('2d').putImageData(id, 0, 0); st.faces[+m[1]] = cv.toDataURL(); });
      st.ready = true; render();
    }).catch(function (e) { st.err = e.message || String(e); render(); });
    return st.p;
  }
  /* an After Years hero joins as FF4 record 16 (heroes.js tayHero/heroEdits; TEST44 Ceodore and TEST46 Leonora) */
  function tayTxt(n) { return S.g && S.g.text && S.g.text.raw[n] ? FF4.textDecode(S.g.text.raw[n]) : ''; }
  function tayHeroNow(e, hs) {
    if (!hs.tay || !S.tay || !S.tay.ready) return null;
    return FF4HEROES.tayHero(e, S.tay.packs, hs.tay.k, hs.tay.lv || 0, tayTxt);
  }
  function tayJoinCard(e, hs) {
    tayLoad(); var st = S.tay, card = h('section', { class: 'card' });
    var head = h('div', { class: 'cardhead' }, hs.tay && st.ready ? tayFace(hs.tay.k) : heroFace(12), h('h3', { text: 'An After Years hero joins (needs “Final Fantasy IV only”)' }));
    card.appendChild(head);
    card.appendChild(h('p', { class: 'note', text: 'Pick one hero from The After Years to join Cecil right after the opening Red Wings scene (with Golbez, if he joins too). They come with their own picture, battle sprite, name, class, level-up table and spells from The After Years, and the commands Final Fantasy IV also has. Pieces of gear that only The After Years has are swapped for the starting gear of the Final Fantasy IV hero whose gear they use.' }));
    if (st.err) { card.appendChild(h('p', { class: 'note bad', text: 'Could not read The After Years heroes: ' + st.err })); return card; }
    if (!st.ready) { card.appendChild(h('p', { class: 'note', text: 'Opening The After Years chapters…' })); return card; }
    var sel = h('select', { 'aria-label': 'After Years hero' }); sel.appendChild(h('option', { value: '' }, 'Nobody (as in the original)'));
    FF4TAY.NEW.concat(FF4TAY.GUEST).forEach(function (k) { if (k === 30) return; var r = st.packs[0].recs[k]; sel.appendChild(h('option', { value: String(k) }, tayName(k) + (r ? ' · ' + (tayTxt(FF4TAY.JOBLINE + r.job) || '') : ''))); });
    sel.value = hs.tay ? String(hs.tay.k) : '';
    sel.addEventListener('change', function () { if (sel.value === '') delete hs.tay; else hs.tay = { k: +sel.value, lv: 0 }; save(); render(); });
    var row = h('div', { class: 'bar' }, h('label', { class: 'fl' }, h('span', { text: 'Hero' }), sel));
    card.appendChild(row);
    if (!hs.tay) return card;
    var hero; try { hero = tayHeroNow(e, hs); } catch (x) { card.appendChild(h('p', { class: 'note bad', text: x.message })); return card; }
    var li = h('input', { type: 'number', min: hero.minLv, max: 99, value: hero.lv, 'aria-label': 'Start level' });
    li.addEventListener('change', function () { var n = Math.max(hero.minLv, Math.min(99, Math.round(+li.value) || hero.minLv)); hs.tay.lv = n === hero.minLv ? 0 : n; save(); render(); });
    row.appendChild(h('label', { class: 'fl' }, h('span', { text: 'Start level (lowest ' + hero.minLv + ')' }), li));
    var cm = hero.cmds.filter(function (c) { return c !== 0xFFFF; }).map(function (c) { return shownName(nameLine('abilities', c)) || ('#' + c); });
    var gear = hero.gear.filter(Boolean).map(function (i) { return shownName(nameLine('items', i)); }).filter(Boolean);
    var tg = FF4HEROES.TAYGEAR[hero.k];
    card.appendChild(h('ul', { class: 'gtips' },
      h('li', { text: tayName(hero.k) + ', ' + (hero.className || 'no class') + ', level ' + hero.lv + ': ' + hero.startHp + ' HP, ' + hero.startMp + ' MP.' + (hero.minLv > hero.lv0 ? ' (In The After Years they start at ' + hero.lv0 + '; the free room in the game holds levels ' + hero.minLv + '–99.)' : '') }),
      h('li', { text: 'Battle: ' + cm.join(', ') + '.' + (hero.sets.length ? ' Magic: ' + hero.sets.map(function (t) { return FF4HEROES.SETS[t]; }).join(' and ') + '.' : '') }),
      h('li', { text: 'Gear: ' + (gear.join(', ') || 'none') + '. Can wear what ' + FF4HEROES.JOB[tg !== undefined ? tg : 12] + ' wears.' })));
    return card;
  }
  function tayFace(k) { var P = S.tay.packs[0], f = P && P.recs[k] ? S.tay.faces[k] : null; return f ? h('img', { class: 'hrface', src: f, alt: '' }) : h('span', { class: 'hrface none' }); }
  function tayName(k) { return shownName(FF4TAY.NAMELINE + k) || ('Hero ' + k); }
  function tayView(wrap) {
    tayLoad(); var st = S.tay;
    if (st.err) { wrap.appendChild(h('p', { class: 'note bad', text: 'Could not read The After Years heroes: ' + st.err })); return wrap; }
    if (!st.ready) { wrap.appendChild(h('p', { class: 'note', text: 'Opening The After Years chapters…' })); return wrap; }
    var ts = taySt(), subs = [['start', 'Starting party'], ['grow', 'Level-up growth and spells']];
    wrap.appendChild(h('div', { class: 'maptabs', role: 'tablist' }, subs.map(function (s) {
      return h('button', { type: 'button', class: 'maptab' + (TV.sub === s[0] ? '' : ' ghost'), role: 'tab', 'aria-selected': TV.sub === s[0] ? 'true' : 'false', onclick: function () { TV.sub = s[0]; render(); } }, s[1]);
    })));
    var box = h('div', { class: 'ivcards', role: 'listbox', 'aria-label': 'Pick a hero' });
    [['New heroes', FF4TAY.NEW], ['Guests', FF4TAY.GUEST]].forEach(function (grp) {
      box.appendChild(h('small', { class: 'hrgroup', text: grp[0] }));
      grp[1].forEach(function (k) {
        var chg = ts.grow[k] || Object.keys(ts.start).some(function (c) { return ts.start[c][k]; }), job = st.packs[0].recs[k].job;
        box.appendChild(h('button', { type: 'button', class: 'ivcard' + (k === TV.k ? ' on' : '') + (chg ? ' chg' : ''), role: 'option', 'aria-selected': k === TV.k ? 'true' : 'false', onclick: function () { TV.k = k; HV.glv = 0; render(); } },
          tayFace(k), h('span', { class: 'ivcn', text: tayName(k) }), h('small', { text: shownName(FF4TAY.JOBLINE + job) || '' })));
      });
    });
    var k = TV.k;
    if (TV.sub === 'grow') {
      wrap.appendChild(box);
      var P0 = st.packs[0], rows = P0.rows(k), low = 99;
      st.packs.forEach(function (P) { var r = P.recs[k]; if (r && r.hp && r.lv < low) low = r.lv; });
      if (low === 99) low = 1;
      rows = rows.filter(function (r) { return r.lv >= low; });
      var sp = []; for (var s = 1; s < 247; s++) { var sn = shownName(nameLine('spells', s)); if (sn && sn !== 'None') sp.push([s, sn]); }
      growPanel(wrap, { name: tayName(k), face: function () { return tayFace(k); }, rows: rows, spells: sp,
        ed: function () { return ts.grow[k]; }, edw: function () { return (ts.grow[k] = ts.grow[k] || {}); },
        save: function () { tayClean(); save(); render(); }, reset: function () { delete ts.grow[k]; save(); render(); },
        note: 'The list starts at the lowest level ' + tayName(k) + ' joins at in any chapter. A change here goes into every chapter (Yang’s, Porom’s and Edward’s Tales keep their own numbers for the levels you leave alone).' });
      return wrap;
    }
    /* starting party: chapter picker, then the hero's record in that chapter */
    var chs = h('div', { class: 'ivtypes', role: 'tablist', 'aria-label': 'Chapter' });
    FF4TAY.CH.forEach(function (c, ci) {
      var on = st.packs[ci].recs.some(function (r) { return r.hp && (FF4TAY.NEW.indexOf(r.k) >= 0 || FF4TAY.GUEST.indexOf(r.k) >= 0); });
      chs.appendChild(h('button', { type: 'button', class: 'ivtype' + (ci === TV.ch ? ' on' : ''), role: 'tab', 'aria-selected': ci === TV.ch ? 'true' : 'false', onclick: function () { TV.ch = ci; render(); } },
        h('span', { text: c[1] }), ts.start[ci] ? h('small', { text: 'changed' }) : null));
    });
    wrap.appendChild(h('section', { class: 'card' }, h('p', { class: 'note', text: 'Each chapter of The After Years starts with its own party. Pick a chapter, then a hero, to see the level, HP, MP, gear and battle commands they start that chapter with. Stats come from the level-up table at that level.' }), chs));
    wrap.appendChild(box);
    var P = st.packs[TV.ch], r = P.recs[k], cs = ts.start[TV.ch] || {}, c = cs[k] || {};
    var v = { lv: c.lv !== undefined ? c.lv : r.lv, hp: c.hp !== undefined ? c.hp : r.hp, mp: c.mp !== undefined ? c.mp : r.mp, eq: c.eq || r.eq, cmd: c.cmd || r.cmd };
    function setS(f, val) { var cw = (ts.start[TV.ch] = ts.start[TV.ch] || {}), cc = cw[k] = cw[k] || {}; if (JSON.stringify(val) === JSON.stringify(r[f])) delete cc[f]; else cc[f] = val; tayClean(); save(); render(); }
    var ed = h('section', { class: 'card ivedit' });
    ed.appendChild(h('div', { class: 'ivtitle' }, tayFace(k), h('h3', { text: tayName(k) + ' in ' + FF4TAY.CH[TV.ch][1] }), cs[k] ? h('span', { class: 'chip', text: 'Changed' }) : null,
      cs[k] ? h('button', { type: 'button', class: 'ghost small', onclick: function () { delete (ts.start[TV.ch] || {})[k]; tayClean(); save(); render(); } }, 'Put it back') : null));
    if (!r.hp) ed.appendChild(h('p', { class: 'note', text: tayName(k) + ' is not in the party when this chapter starts (they join later through the story, or not at all). The numbers below are only used if the story adds them from this record.' }));
    var stv = P.row(k, Math.max(1, Math.min(99, v.lv))).st;
    ed.appendChild(h('div', { class: 'ivnums' }, numField('Level', v.lv, 1, 99, function (x) { setS('lv', x); }), numField('HP', v.hp, 0, 9999, function (x) { setS('hp', x); }), numField('MP', v.mp, 0, 999, function (x) { setS('mp', x); })));
    ed.appendChild(h('p', { class: 'note', text: 'Stats at level ' + v.lv + ': ' + FF4HEROES.STATS.map(function (n, j) { return n + ' ' + stv[j]; }).join(', ') + '. Change them on Level-up growth.' }));
    var gear = h('div', { class: 'ivnums' });
    ['Right hand', 'Left hand', 'Head', 'Body', 'Arms'].forEach(function (lab, j) {
      var sel = h('select', { 'aria-label': lab }); itemOptions(sel, v.eq[j], null);
      if (String(sel.value) !== String(v.eq[j])) { sel.appendChild(h('option', { value: String(v.eq[j]) }, shownName(nameLine('items', v.eq[j])) || ('Item ' + v.eq[j]))); sel.value = String(v.eq[j]); }
      sel.addEventListener('change', function () { var a = v.eq.slice(); a[j] = +sel.value; setS('eq', a); });
      gear.appendChild(h('label', { class: 'ivnum' }, h('span', { text: lab }), sel));
    });
    ed.appendChild(h('div', { class: 'hrgain' }, h('b', { text: 'Starts with' }), gear));
    var abil = []; for (var a = 0; a < FF4ITEMS.NAB; a++) { var an = shownName(nameLine('abilities', a)); if (an) abil.push([a, an]); }
    var cm = h('div', { class: 'ivnums' });
    v.cmd.forEach(function (cv, j) {
      var sel = h('select', { 'aria-label': 'Command ' + (j + 2) }); sel.appendChild(h('option', { value: '255' }, '(none)'));
      ff4Cmds(cv).forEach(function (x) { sel.appendChild(h('option', { value: String(x[0]) }, x[1])); });
      sel.value = String(cv);
      sel.addEventListener('change', function () { var a2 = v.cmd.slice(); a2[j] = +sel.value; setS('cmd', a2); });
      cm.appendChild(h('label', { class: 'ivnum' }, h('span', { text: 'Command ' + (j + 2) }), sel));
    });
    ed.appendChild(h('div', { class: 'hrgain' }, h('b', { text: 'Battle commands' }), h('p', { class: 'note', text: 'Attack is always first; these are the others, in menu order.' }), cm));
    wrap.appendChild(ed);
    return wrap;
  }
   
  var MV = { sel: 0, q: '', sort: 'type' }, MONPIC = {};
  function monLoad() {
    if (S.mon) return S.mon;
    /* the battle scripts and battle list are read through the game's program, which loads with the maps (worldReady) */
    if (!worldReady()) return S.wErr ? { err: S.wErr } : { ready: false };
    S.mon = { ready: false };
    FF4.file(S.g, 'data/tadat/tadat.lzs').then(function (t) {
      var e = FF4.entries(t).filter(function (x) { return x.name === 'monster.dat'; })[0];
      if (!e) throw new Error('monster.dat was not found');
      var all = FF4MON.fight(S.w.elf, FF4MON.parse(t.subarray(e.off, e.off + e.size))), u = FF4MON.used(S.w);   /* v0.15.0: the numbers FF4 really fights with */
      S.mon.list = all.filter(function (m) { return u.count[m.id]; });
      S.mon.battles = u.battles; S.mon.bonus = u.bonus; S.mon.ready = true; render();
    }).catch(function (x) { S.mon.err = x.message || String(x); render(); });
    return S.mon;
  }
  function monName(id) { return pretty(lineText(4013 + id)).replace(/\{90\}/g, '-'); }
  function monPic(id, size) {
    var box = h('span', { class: 'monpic', style: 'width:' + size + 'px;height:' + size + 'px' });
    function put(u) { if (u) box.appendChild(h('img', { src: u, alt: '' })); }
    if (MONPIC[id] !== undefined) { put(MONPIC[id]); return box; }
    monPicP(id).then(put);
    return box;
  }
  /* the monster's menu picture; also its outline (MONSHAPE), so recolored copies (Goblin and its look-alikes) can be grouped */
  var MONSHAPE = {}, MONPICP = {};
  function monPicP(id) {
    if (MONPICP[id]) return MONPICP[id];
    var f = 'data/menu/monster/ms_' + ('00' + id).slice(-3) + '.lzs';
    if (!S.g.table[f]) { MONPIC[id] = null; return (MONPICP[id] = Promise.resolve(null)); }
    return (MONPICP[id] = FF4.file(S.g, f).then(function (d) {
      var e = FF4.entries(d)[0], p = e && FF4.pic(d, e.off, e.size);
      if (!p) { MONPIC[id] = null; return null; }
      var cv = document.createElement('canvas'); cv.width = p.w; cv.height = p.h; var im = new ImageData(p.w, p.h); im.data.set(p.rgba.subarray(0, p.w * p.h * 4)); cv.getContext('2d').putImageData(im, 0, 0);
      var a = 2166136261 >>> 0, n = 0; for (var i = 3; i < p.w * p.h * 4; i += 4) { var on = p.rgba[i] >= 128 ? 1 : 0; n += on; a = Math.imul(a ^ on, 16777619) >>> 0; }
      MONSHAPE[id] = p.w + 'x' + p.h + ':' + n + ':' + a.toString(36);
      MONPIC[id] = cv.toDataURL(); return MONPIC[id];
    }).catch(function () { MONPIC[id] = null; return null; }));
  }
  function monstersView() {
    var st = monLoad(), wrap = h('div', { class: 'stack' });
    wrap.appendChild(h('section', { class: 'card' }, h('h3', null, 'Monsters'),
      h('p', { class: 'note', text: 'Every monster you can meet in Final Fantasy IV, read from your copy: its picture, level, HP, attack and defense, weaknesses, the statuses that can’t touch it, the items it drops, and what it does in battle, with how often it uses each move.' })));
    if (st.err) { wrap.appendChild(h('p', { class: 'note bad', text: 'Could not read the monster tables: ' + st.err })); return wrap; }
    if (!st.ready) { wrap.appendChild(h('p', { class: 'note', text: 'Opening the monster tables…' })); return wrap; }
    var q = h('input', { type: 'search', placeholder: 'Find a monster…', 'aria-label': 'Find a monster', value: MV.q });
    q.addEventListener('input', function () { MV.q = q.value; var c = $('#monCards'); if (c) { c.replaceWith(cards()); } });
    var so = h('select', { 'aria-label': 'Sort by' });
    [['type', 'Type (look-alikes together)'], ['id', 'Game order'], ['name', 'Name'], ['lv', 'Level'], ['hp', 'HP']].forEach(function (o) { var op = h('option', { value: o[0] }, 'Sort: ' + o[1]); if (MV.sort === o[0]) op.selected = true; so.appendChild(op); });
    so.addEventListener('change', function () { MV.sort = so.value; render(); });
    function card(m) {
      return h('button', { type: 'button', class: 'ivcard' + (m.id === MV.sel ? ' on' : ''), role: 'option', 'aria-selected': m.id === MV.sel ? 'true' : 'false', onclick: function () { MV.sel = m.id; render(); } },
        monPic(m.id, 48), h('span', { class: 'ivcn', text: monName(m.id) }), h('small', { text: 'Lv ' + m.lv + ' · ' + m.hp + ' HP' }));
    }
    


    function groups(L) {
      var by = {}; L.forEach(function (m) { var k = MONSHAPE[m.id] || ('id' + m.id); (by[k] = by[k] || []).push(m); });
      var fam = [], race = {};
      st.list.forEach(function () {});
      Object.keys(by).forEach(function (k) {
        var g = by[k].sort(function (a, b) { return a.lv - b.lv || a.id - b.id; });
        var whole = st.list.filter(function (m) { return MONSHAPE[m.id] === k; });
        if (whole.length > 1) fam.push([monName(whole.slice().sort(function (a, b) { return a.lv - b.lv || a.id - b.id; })[0].id) + ' and look-alikes', g]);
        else { var r = g[0].race[0] || 'One of a kind'; (race[r] = race[r] || []).push(g[0]); }
      });
      fam.sort(function (a, b) { return a[1][0].lv - b[1][0].lv || a[1][0].id - b[1][0].id; });
      var out = fam;
      FF4MON.RACE.concat(['One of a kind']).forEach(function (r) { if (race[r]) out.push([r === 'One of a kind' ? r : r + (/s$/.test(r) ? '' : 's') + ' (one of a kind)', race[r].sort(function (a, b) { return a.lv - b.lv || a.id - b.id; })]); });
      return out;
    }
    function cards() {
      var t = MV.q.trim().toLowerCase(), L = st.list.filter(function (m) { return !t || monName(m.id).toLowerCase().indexOf(t) >= 0; });
      var box = h('div', { id: 'monCards', class: 'ivcards moncards', role: 'listbox', 'aria-label': 'Pick a monster' });
      if (MV.sort === 'type') {
        var missing = st.list.filter(function (m) { return MONPIC[m.id] === undefined; });
        if (missing.length) {
          if (!MV.loading) { MV.loading = true; Promise.all(missing.map(function (m) { return monPicP(m.id); })).then(function () { MV.loading = false; if (wzNow() === 'monsters') render(); }); }
          box.appendChild(h('p', { class: 'note mongrphead', text: 'Matching up look-alikes from the monster pictures…' }));
          return box;
        }
        groups(L).forEach(function (g) { box.appendChild(h('div', { class: 'mongrphead', role: 'presentation' }, h('b', { text: g[0] }), h('small', { text: String(g[1].length) }))); g[1].forEach(function (m) { box.appendChild(card(m)); }); });
        return box;
      }
      L = L.slice().sort(function (a, b) { return MV.sort === 'name' ? monName(a.id).localeCompare(monName(b.id)) : MV.sort === 'id' ? a.id - b.id : b[MV.sort] - a[MV.sort]; });
      L.forEach(function (m) { box.appendChild(card(m)); });
      return box;
    }
     
    var cc = cards(), side = h('section', { class: 'card monpick' }, h('div', { class: 'bar' }, q, so), h('p', { class: 'note', text: st.list.length + ' monsters' }), cc);
    wrap.appendChild(h('div', { class: 'twocol' }, side, monDetail(st.list.filter(function (m) { return m.id === MV.sel; })[0] || st.list[0])));
    setTimeout(function () { var c = $('#monCards'); if (c) { c.scrollTop = MV.top || 0; c.addEventListener('scroll', function () { MV.top = c.scrollTop; }); } }, 0);
    return wrap;
  }
  function monDetail(m) {
    var box = h('section', { class: 'card ivedit mondetail' });
    function row(k, v) { return h('tr', null, h('th', { scope: 'row', text: k }), h('td', { text: v })); }
    function list(a) { return a.length ? a.join(', ') : 'None'; }
    box.appendChild(h('div', { class: 'monhead' }, monPic(m.id, 128), h('div', null, h('h3', { text: monName(m.id) }),
      h('p', { class: 'note', text: (m.race.length ? m.race.join(' / ') + ' · ' : '') + 'Level ' + m.lv + ' · in ' + ((S.mon.battles[m.id] || []).length) + ' battle' + ((S.mon.battles[m.id] || []).length === 1 ? '' : 's') + (S.mon.bonus[m.id] ? ' · only in the bonus dungeons (Lunar Ruins, Cave of Trials)' : '') }))));
    box.appendChild(h('h4', { text: 'Stats' }));
    box.appendChild(h('table', { class: 'hrgrow monstats' }, h('tbody', null,
      row('HP', String(m.hp)), row('EXP', String(m.exp)), row('Gil', String(m.gil)),
      row('Attack', m.atk + (m.hits > 1 ? ' × ' + m.hits + ' hits' : '') + ' (' + m.hit + '% to hit)'), row('Defense', String(m.def)), row('Magic defense', String(m.mdef)),
      row('Magic power', String(m.mag)), row('Speed', m.spd.join(' to ')))));
    box.appendChild(h('h4', { text: 'Elements and status' }));
    box.appendChild(h('table', { class: 'hrgrow monstats' }, h('tbody', null,
      row('Weak to', list(m.weak)), row('Takes half from', list(m.resist)), row('Immune to', list(m.immune)), row('Absorbs', list(m.absorb)), row('Can’t be given', list(m.noStatus)))));
    /* Edge's Steal takes the monster's common drop (FF4 Free Enterprise wiki, Edge: Sneak "adds the target's most common drop") */
    box.appendChild(h('h4', { text: 'Steal' }));
    box.appendChild(h('p', { class: 'note', text: m.drops[0] ? 'Edge can steal: ' + itemName(m.drops[0]) + ' (his Steal takes the monster’s common item, and works more often the higher his level is over the monster’s).' : 'Nothing to steal.' }));
    box.appendChild(h('h4', { text: 'Drops' }));
    if (!m.drop || m.drops.every(function (d) { return !d; })) box.appendChild(h('p', { class: 'note', text: 'Drops nothing.' }));
    else box.appendChild(h('table', { class: 'hrgrow monstats' }, h('tbody', null, row('Drop chance', m.drop + '%'),
      row('Common', itemName(m.drops[0])), row('Uncommon', itemName(m.drops[1])), row('Rare', itemName(m.drops[2])), row('Very rare', itemName(m.drops[3])))));
    box.appendChild(h('h4', { text: 'In battle' }));
    var a = null; try { a = FF4MON.ai(S.w, m.id, function (v) { return pretty(lineText(5063 + v)); }); } catch (x) { a = null; }
    if (!a) box.appendChild(h('p', { class: 'note', text: 'Its battle script could not be read.' }));
    else {
      if (a.turns) {
        box.appendChild(h('p', { class: 'note', text: 'It takes its turns in this order, then starts over:' }));
        box.appendChild(h('ol', { class: 'monturns' }, a.turns.map(function (t) { return h('li', { text: t.length ? t.join(' + ') : 'Something else (a special move or waiting)' }); })));
        box.appendChild(h('table', { class: 'hrgrow monstats' }, h('thead', null, h('tr', null, h('th', { text: 'Move' }), h('th', { text: '% of its turns' }))),
          h('tbody', null, FF4MON.shares(a.turns).map(function (x) { return h('tr', null, h('td', { text: x[0] }), h('td', { text: x[1] + '%' })); }))));
      } else box.appendChild(h('p', { class: 'note', text: a.every.length ? 'Every turn: ' + a.every.join(', then ') + '.' : 'It doesn’t attack on its own.' }));
      if (a.counter.length) box.appendChild(h('p', { class: 'note', text: 'When you hit it, it can strike back with: ' + a.counter.join(', ') + '.' }));
      if (a.cond) box.appendChild(h('p', { class: 'note', text: 'Some of its moves only happen at certain times in the fight (for example at low HP, or when only it is left).' }));
    }
    var kids = Array.prototype.slice.call(box.children, 1), cA = h('div', { class: 'moncol' }), cB = h('div', { class: 'moncol' });
    kids.forEach(function (k, i) { (i < 4 ? cA : cB).appendChild(k); });
    box.appendChild(h('div', { class: 'mongrid' }, cA, cB));
    return box;
  }
  function heroesView() {
    ivLoad();
    var st = S.iv, wrap = h('div', { class: 'stack' });
    var subs = [['start', 'Starting stats'], ['cmd', 'Battle commands'], ['grow', 'Level-up growth'], ['learn', 'Spells learned']];
     
    wrap.appendChild(h('section', { class: 'card' }, h('h3', null, 'Heroes'),
      h('p', { class: 'note', text: 'Every hero in Final Fantasy IV, read from your copy: the level, HP, MP, stats and gear each one starts with, the commands they get in battle, how they grow each level, and the spells they learn. Golbez is here too: the game keeps a full hero for him (level 50) that is never used.' }),
      h('div', { class: 'maptabs', role: 'tablist' }, subs.map(function (s) {
        return h('button', { type: 'button', class: 'maptab' + (HV.sub === s[0] ? '' : ' ghost'), role: 'tab', 'aria-selected': HV.sub === s[0] ? 'true' : 'false', onclick: function () { HV.sub = s[0]; render(); } }, s[1]);
      }))));
    if (st.err) { wrap.appendChild(h('p', { class: 'note bad', text: 'Could not read the hero tables: ' + st.err })); return wrap; }
    if (!st.ready) { wrap.appendChild(h('p', { class: 'note', text: 'Opening the hero tables…' })); return wrap; }
    var e = st.D.e, hs = heroSt();
    if (HV.sub === 'start') {
      var box = h('div', { class: 'ivcards', role: 'listbox', 'aria-label': 'Pick a hero' });
      wrap.appendChild(featLink('Level 1 start is ' + (hs.lv1 ? 'on' : 'off') + ' and Golbez is ' + (hs.golbez ? 'on' : 'off') + '. Those switches, and “Final Fantasy IV only”, are on the PLAY side.', 'phelp'));
      [['Final Fantasy IV', 0, 14]].forEach(function (grp) {
        box.appendChild(h('small', { class: 'hrgroup', text: grp[0] }));
        for (var k = grp[1]; k <= grp[2]; k++) (function (k) {
          var v = heroStart(k);
          box.appendChild(h('button', { type: 'button', class: 'ivcard' + (k === HV.sel ? ' on' : '') + (hs.start[k] ? ' chg' : ''), role: 'option', 'aria-selected': k === HV.sel ? 'true' : 'false', onclick: function () { HV.sel = k; render(); } },
            heroFace(FF4HEROES.FACE[k]), h('span', { class: 'ivcn', text: FF4HEROES.LABEL[k] }), h('small', { text: k === 13 ? 'same as child' : 'Lv ' + v.lv })));
        })(k);
      });
      var k = HV.sel, v = heroStart(k), set = function (f) { return function (n) { setHeroStart(k, f, n); }; };
      var ed = h('section', { class: 'card ivedit' });
      ed.appendChild(h('div', { class: 'ivtitle' }, heroFace(FF4HEROES.FACE[k]), h('h3', { text: FF4HEROES.LABEL[k] }), hs.start[k] ? h('span', { class: 'chip', text: 'Changed' }) : null,
        hs.start[k] ? h('button', { type: 'button', class: 'ghost small', onclick: function () { delete hs.start[k]; save(); render(); } }, 'Put it back') : null));
      if (k === 13) {
        ed.appendChild(h('p', { class: 'note', text: 'Grown-up Rydia is the same hero as child Rydia. When she comes back, the game keeps the level, HP, MP, stats, EXP and gear she had as a child, so there are no starting numbers of her own to change (the game never reads this entry). Her battle commands, level-up growth and spells are on the other pages, listed as Rydia (grown).' }));
        wrap.appendChild(h('div', { class: 'ivgrid' }, h('section', { class: 'card ivside' }, box), ed));
        return wrap;
      }
      var nums = h('div', { class: 'ivnums' }, numField('Level', v.lv, 1, 99, set('lv')), numField('HP', v.hp, 1, 9999, set('hp')), numField('MP', v.mp, 0, 999, set('mp')),
        numField('EXP', v.exp, 0, 9999999, set('exp')));
      FF4HEROES.STATS.forEach(function (n, j) { nums.appendChild(numField(n, v.st[j], 1, 99, function (x) { var a = v.st.slice(); a[j] = x; setHeroStart(k, 'st', a); })); });
      ed.appendChild(nums);
      var gear = h('div', { class: 'ivnums' });
      [['rh', 'Right hand'], ['lh', 'Left hand'], ['head', 'Head'], ['body', 'Body'], ['arms', 'Arms']].forEach(function (g) {
        var s = h('select', { 'aria-label': g[1] }), arm = g[0] === 'head' || g[0] === 'body' || g[0] === 'arms';
        itemOptions(s, v[g[0]], function (i) { var c = st.D.cat(i), q = st.D.equip(i); if (!q) return false; return arm ? c >= 20 : c >= 1 && c <= 19; });
        s.addEventListener('change', function () { setHeroStart(k, g[0], +s.value); if ((g[0] === 'rh' || g[0] === 'lh') && +s.value && !v[g[0] + 'q']) setHeroStart(k, g[0] + 'q', 1); render(); });
        gear.appendChild(h('label', { class: 'ivnum' }, h('span', { text: g[1] }), s));
        if (g[0] === 'rh' || g[0] === 'lh') gear.appendChild(numField('How many (arrows)', v[g[0] + 'q'], 0, 99, set(g[0] + 'q')));
      });
      ed.appendChild(h('b', { text: 'Starts with' })); ed.appendChild(gear);
      ed.appendChild(h('p', { class: 'note', text: 'If you change the level, set EXP to match, or the hero may level up several times after the first fight.' }));
      ed.appendChild(h('p', { class: 'note', text: k <= 14 ? 'Used when a new game starts' + (k === 14 ? ' (Golbez is set up but never joins in the normal game).' : '.') : 'Another copy of this hero. The game sets these up for Interlude; which ones the main game uses later is not confirmed yet.' }));
      wrap.appendChild(h('div', { class: 'ivgrid' }, h('section', { class: 'card ivside' }, box), ed));
      return wrap;
    }
    if (HV.sub === 'cmd') {
      var card = h('section', { class: 'card' }, h('p', { class: 'note', text: 'What each hero can choose in battle, in menu order. Each hero has up to 5. The game copies these when a new game starts.' }));
      var abil = []; for (var a = 0; a < FF4ITEMS.NAB; a++) { var an = shownName(nameLine('abilities', a)); if (an) abil.push([a, an]); }
      for (var j = 0; j <= 14; j++) (function (j) {
        var orig = j === 14 && hs.golbez ? [0, 3, 1, 0xFFFF, 0xFFFF] : FF4HEROES.cmds(e, j), cur = hs.cmd[j] || orig, row = h('div', { class: 'hrrow' + (hs.cmd[j] ? ' chg' : '') }, heroFace(FF4HEROES.JOBFACE[j]), h('b', { class: 'hrname', text: FF4HEROES.JOB[j] }));
        cur.forEach(function (c, i) {
          var s = h('select', { 'aria-label': FF4HEROES.JOB[j] + ' command ' + (i + 1) });
          s.appendChild(h('option', { value: '65535' }, '(none)'));
          ff4Cmds(c).forEach(function (x) { s.appendChild(h('option', { value: String(x[0]) }, x[1])); });
          s.value = String(c);
          s.addEventListener('change', function () { var n = cur.slice(); n[i] = +s.value; if (JSON.stringify(n) === JSON.stringify(orig)) delete hs.cmd[j]; else hs.cmd[j] = n; save(); render(); });
          row.appendChild(s);
        });
        card.appendChild(row);
      })(j);
      wrap.appendChild(card); return wrap;
    }
    if (HV.sub === 'grow') {
      var pick = h('div', { class: 'ivtypes', role: 'tablist', 'aria-label': 'Hero' });
      GROW_SHOWN.forEach(function (t) {
        var g = FF4HEROES.GROW[t];
        pick.appendChild(h('button', { type: 'button', class: 'ivtype' + (t === HV.grow ? ' on' : ''), role: 'tab', 'aria-selected': t === HV.grow ? 'true' : 'false', onclick: function () { HV.grow = t; HV.glv = 0; render(); } },
          heroFace(FF4HEROES.GFACE[t]), h('span', { text: t === FF4HEROES.GOLBEZ.t ? 'Golbez' : g[2] }), hs.grow[t] ? h('small', { text: 'changed' }) : null));
      });
      wrap.appendChild(pick);
      var t = HV.grow, gz = t === FF4HEROES.GOLBEZ.t;
      if (gz && !hs.golbez) {
        wrap.appendChild(h('section', { class: 'card' }, h('h3', null, 'Golbez'),
          h('p', { class: 'note', text: 'In the original game Golbez has no level-up table of his own (his slot points at Rydia’s), because he never joins. Turn on “Final Fantasy IV only” and then “Golbez can be played” on the PLAY side, under Features, to give him his own table and edit it here.' })));
        return wrap;
      }
      var rows = FF4HEROES.growth(e, t, !!hs.lv1);
      if (gz) { var glv0 = heroStart(14).lv; rows = rows.filter(function (r) { return r.lv >= glv0; }); if (!rows.length) rows = FF4HEROES.growth(e, t).slice(-1); }   /* Golbez starts at 50: lower rows never come up */
      growPanel(wrap, { name: gz ? 'Golbez' : FF4HEROES.GROW[t][2], face: function () { return heroFace(FF4HEROES.GFACE[t]); }, rows: rows,
        ed: function () { return hs.grow[t]; }, edw: function () { return (hs.grow[t] = hs.grow[t] || {}); },
        save: function () { heroClean(); save(); render(); }, reset: function () { delete hs.grow[t]; save(); render(); },
        note: 'From level 71 on the game gives small random bonuses instead, so the list stops at 70.' + (gz ? ' Golbez’s table is Paladin Cecil’s, except that where Cecil gains only Intellect Golbez gains Spirit, and the other way round.' : '') });
      return wrap;
    }
    /* spells learned */
    var sp = []; for (var s = 1; s < 172; s++) { var sn = shownName(nameLine('spells', s)); if (sn) sp.push([s, sn]); }
    var card3 = h('section', { class: 'card' }, h('p', { class: 'note', text: 'The level each hero learns each spell. You can change the level and the spell; the number of spells in each list stays the same (the lists sit back to back in the game).' }));
    FF4HEROES.learn(e).forEach(function (L) {
      var key = L.job + '_' + L.set, sec = h('details', { class: 'hrlearn', open: HV.open[key] ? true : null }, h('summary', null, heroFace(FF4HEROES.JOBFACE[L.job]), h('b', { text: FF4HEROES.JOB[L.job] }), h('span', { text: ' · ' + FF4HEROES.SETS[L.set] + ' · ' + L.list.reduce(function (n, x) { return n + x.sp.length; }, 0) + ' spells' })));
      sec.addEventListener('toggle', function () { HV.open[key] = sec.open; });
      L.list.forEach(function (ent) {
        var lv = hs.learn[ent.lvOff] !== undefined ? hs.learn[ent.lvOff] : ent.lv, row = h('div', { class: 'hrrow' });
        var li = h('input', { type: 'number', min: 1, max: 99, value: lv, 'aria-label': 'Level' });
        li.addEventListener('change', function () { var n = Math.max(1, Math.min(99, Math.round(+li.value) || 1)); if (n === ent.lv) delete hs.learn[ent.lvOff]; else hs.learn[ent.lvOff] = n; save(); render(); });
        row.appendChild(h('label', { class: 'ivnum' }, h('span', { text: 'Level' }), li));
        ent.sp.forEach(function (x) {
          var s = h('select', { 'aria-label': 'Spell' }); sp.forEach(function (y) { s.appendChild(h('option', { value: String(y[0]) }, y[1])); });
          s.value = String(hs.learn[x.off] !== undefined ? hs.learn[x.off] : x.id);
          s.addEventListener('change', function () { var n = +s.value; if (n === x.id) delete hs.learn[x.off]; else hs.learn[x.off] = n; save(); render(); });
          row.appendChild(s);
        });
        sec.appendChild(row);
      });
      card3.appendChild(sec);
    });
    wrap.appendChild(card3); return wrap;
  }

  /* ---------- building the changed game ---------- */
  /* ---------- people, chests and new events -> the program file and the event scripts ----------
     Chests and the program's people lists are changed in place. New people are added by a jump at the start of the map's
     script to new code at the end of it (placement commands 0x65, then the original first command, then a jump back),
     so no existing script code moves. Gifts: 0x0E line, 0x1A give item, 0x78 item jingle, 0x0E "Received …", 0x2F story flag. */
  function TRYOUT() { return !!(KIT && KIT.editing && KIT.editing()); }
  function H(v) { return [v & 255, (v >> 8) & 255]; }
  function worldEdits() {
    var w = S.w, prog = [], inPlace = [], app = {}, len = {}, errs = [], usedFlags = {}, flagPool = null, extra = {}, nl = nextLine();
    Object.keys(S.st.wwarp || {}).forEach(function (id) { var a = id.split(':'); inPlace.push({ script: +a[0], pos: +a[1], bytes: new Uint8Array(S.st.wwarp[id]) }); });
    function tmpLine(t) { extra[nl] = t; return nl++; }
    function scrLen(si) { if (len[si] === undefined) len[si] = w.scr.get(si).length; return len[si]; }
    function append(si, bytes) { var at = scrLen(si); app[si] = (app[si] || []).concat(bytes); len[si] += bytes.length; return at; }
    function freeFlag() {
      if (!flagPool) {
        flagPool = []; for (var f = 2620; f >= 2560; f--) flagPool.push(f);
        for (var si = 0; si < w.scr.n; si++) { var s = w.scr.get(si), q = 0, st = 0; while (q < s.length - 1 && st++ < 20000) { var o = FF4W.u16(s, q); if (o >= 0x200 && o !== 0xffff) break; if (o === 0x2f || o === 0x30) usedFlags[FF4W.u16(s, q + 2)] = 1; if (o === 0x31 || o === 0x35) usedFlags[FF4W.u16(s, q + 3)] = 1; q += FF4W.oplen(o); } }
        flagPool = flagPool.filter(function (f) { return !usedFlags[f]; });
      }
      return flagPool.shift();
    }
    /* what a person does when you talk to them: say a line, maybe give an item (once) */
    /* side quests: two free flags each. got = the quest item was handed out, done = it was delivered */
    var qFlags = {};
    function questFlags(qid) { if (!qFlags[qid]) qFlags[qid] = { got: freeFlag(), done: freeFlag() }; return qFlags[qid]; }
    function questCode(si, g) {
      var q = (S.st.quest || {})[g.quest], f = q && questFlags(g.quest);
      if (!q || !q.item || !f.got || !f.done) { errs.push(!q ? 'A quest person points at a quest that was deleted.' : !q.item ? 'Quest “' + q.name + '” has no item to deliver yet.' : 'There are no spare story flags left for more quests.'); return [0x10, 0].concat(H(g.say || 0), [0xff, 0xff]); }
      var at = scrLen(si), b, j = [], heads = [];
      /* 0x31 cond flag target FFFF: cond 1 jumps when the flag is on, cond 0 when it is off (program 0x1B7D90) */
      function br(cond, flag) { var k = heads.length; heads.push([0x31, 0, cond].concat(H(flag), [0, 0, 0xff, 0xff])); return k; }
      function tail(line) { return [0x10, 0].concat(H(line), [0xff, 0xff]); }
      var parts = [];
      if (g.role === 'start') {
        var recv = tmpLine('{f3}{f5}0Received ' + itemName(q.item) + '.');
        j.push([br(1, f.done), g.thanks], [br(1, f.got), g.wait]);
        if (q.gate && g.early) j.push([br(0, q.gate), g.early]);
        b = [0x0e, 0].concat(H(g.say), [0x1a, 0], H(q.item), [0x78, 0, 0x37, 0], [0x0e, 0], H(recv), [0x2f, 0], H(f.got), [0xff, 0xff]);
      } else {
        var gave = tmpLine('{f3}{f5}0Handed over ' + itemName(q.item) + '.');
        j.push([br(1, f.done), g.after], [br(0, f.got), g.wait]);
        b = [0x0e, 0].concat(H(g.say), [0x1b, 0], H(q.item), [0x0e, 0], H(gave));
        if (g.item) b = b.concat([0x1a, 0], H(g.item), [0x78, 0, 0x37, 0], [0x0e, 0], H(tmpLine('{f3}{f5}0Received ' + itemName(g.item) + '.')));
        b = b.concat([0x2f, 0], H(f.done), [0xff, 0xff]);
      }
      var p = at + 9 * heads.length + b.length;
      j.forEach(function (x) { var hd = heads[x[0]]; hd[5] = p & 255; hd[6] = p >> 8; var t = tail(x[1]); parts.push(t); p += t.length; });
      var out = []; heads.forEach(function (hd) { out = out.concat(hd); }); out = out.concat(b); parts.forEach(function (t) { out = out.concat(t); });
      return out;
    }
    /* the music a map's main script starts on entry (its first 0x76 xx); 443 of 504 main scripts have one. 0 = none found */
    function musicOf(si) { if (!(si >= 0 && si < w.scr.n)) return 0; var s = w.scr.get(si), q = 0, st = 0; while (q < s.length - 1 && st++ < 4000) { var o = FF4W.u16(s, q); if (o >= 0x200 && o !== 0xffff) break; if (o === 0x76) return s[q + 2]; q += FF4W.oplen(o); } return 0; }
    function eventCode(si, g, spr, mus) {
      var at = scrLen(si), flag = g.once ? (g._flag || freeFlag()) : 0, head = [], b = [], fulls = [];
      if (g.once && !flag) { errs.push('There are no spare story flags left for more one-time events.'); flag = 0; }
      if (flag) head = [0x31, 0, 1].concat(H(flag), [0, 0, 0xff, 0xff]);
      var base = at + head.length;
      (g.steps || []).forEach(function (st) {
        if (st.k === 'say' && st.line) b = b.concat([0x0e, 0], H(st.line));
        else if (st.k === 'give' && st.item) b = b.concat([0x1a, 0], H(st.item), [0x78, 0, 0x37, 0], [0x0e, 0], H(tmpLine('{f3}{f5}0Received ' + itemName(st.item) + '.')));
        else if (st.k === 'take' && st.item) b = b.concat([0x1b, 0], H(st.item), [0x0e, 0], H(tmpLine('{f3}{f5}0Handed over ' + itemName(st.item) + '.')));
        else if (st.k === 'join') {   /* 97: already with you -> skip; 72 join; 98: still not with you (party full) -> the "full" line, and stop */
          /* the game's own join message: 7A, 08 window, 0C line, 76 CA = the join fanfare, 37 wait 400, 0A close, 09 (Edward, Edge, Tellah, FuSoYa ...) */
          var j = [0x72, 0, st.hero, 0x98, 0, st.hero, 0, 0, 0x7a, 0, 0x08, 0, 0x0c, 0].concat(H(tmpLine('{f3}{f5}0' + evHero(st.hero) + ' has joined the party.')), [0x76, 0, 0xca, 0, 0x37, 0, 0x90, 1, 0x0a, 0, 0x09, 0], mus ? [0x76, 0, mus, 0] : []), skip = base + b.length + 5 + j.length;
          fulls.push(b.length + 5 + 6); b = b.concat([0x97, 0, st.hero], H(skip), j); }
        else if (st.k === 'leave') b = b.concat([0x73, 0, st.hero, 0x0e, 0], H(tmpLine('{f3}{f5}0' + evHero(st.hero) + ' left the party.')));
        else if (st.k === 'heal') { EV_HEROES.forEach(function (e) { b.push(0x8b, 0, e[0]); }); b = b.concat([0x0e, 0], H(tmpLine('{f3}{f5}0Everyone is fully healed.'))); }
      });
      if (!b.length) b = [0x0e, 0].concat(H(tmpLine('…')));
      /* "then they leave this map": fade the person out right away (EF actor frames rgb/alpha 0, F2 wait, 60 hide), as the game does (script 163) */
      if (g.hide && spr > 0) b = b.concat([0xef, 0], H(spr), [0x1e, 0, 0, 0], [0xf2, 0], H(spr), [0x60, 0], H(spr), [1, 0]);
      if (flag) b = b.concat([0x2f, 0], H(flag));
      b.push(0xff, 0xff);
      if (flag) { var aft = base + b.length; head[5] = aft & 255; head[6] = aft >> 8; b = b.concat([0x10, 0], H(g.after || tmpLine('…')), [0xff, 0xff]); }
      if (fulls.length) { var fp = base + b.length; fulls.forEach(function (ix) { b[ix] = fp & 255; b[ix + 1] = fp >> 8; }); b = b.concat([0x10, 0], H(g.full || tmpLine('Your party is full.')), [0xff, 0xff]); }
      return head.concat(b);
    }
    function handler(si, say, gift, spr, mus) {
      var b = [];
      if (gift && gift.role === 'event') return append(si, eventCode(si, gift, spr, mus || musicOf(si)));
      if (gift && gift.role) return append(si, questCode(si, gift));
      if (gift && gift.item) {
        var flag = gift.once ? freeFlag() : 0, recv = tmpLine('{f3}{f5}0Received ' + itemName(gift.item) + '.');
        var head = [];
        if (flag) head = [0x31, 0].concat([1], H(flag), H(0), [0xff, 0xff]);
        var body = [0x0e, 0].concat(H(gift.say), [0x1a, 0], H(gift.item), [0x78, 0, 0x37, 0], [0x0e, 0], H(recv), flag ? [0x2f, 0].concat(H(flag)) : [], [0xff, 0xff]);
        var at = scrLen(si), after = at + head.length + body.length;
        if (flag) { head[5] = after & 255; head[6] = after >> 8; }
        b = head.concat(body, flag ? [0x10, 0].concat(H(gift.after), [0xff, 0xff]) : []);
      } else b = [0x10, 0].concat(H(say), [0xff, 0xff]);
      return append(si, b);
    }
    /* chests */
    Object.keys(S.st.chest).forEach(function (id) {
      var off = +id.split(':')[1], e = S.st.chest[id], b = new Uint8Array(6);
      FF4W.p16(b, 0, e.item); FF4W.p32(b, 2, e.item === 0xffff ? e.gil : 0); prog.push({ off: off + 2, bytes: b });
    });
    /* new chests (chestPlan): each list that gets chests (old entries + new ones) moves into the free room (World.chestRoom) and its
       group points there; a map with no list of its own gets its records pointed at its host list */
    var NC = S.st.newchest || {}, plan = chestPlan(w), croom = w.chestRoom(), cva = croom.va, cids = chestIdPool(w), allKinds = {};
    if (plan.nNew && !optOn('ff4only')) errs.push('New treasure chests are kept in the room freed by “Final Fantasy IV only”. Turn that option on, or remove the new chests.');
    if (plan.nNew && plan.err) errs.push('New chests: ' + plan.err);
    function chestKind(mk) {
      var mids = w.byName[mk] || [], kind = 0; mids.forEach(function (mid) { w.treasures(mid).forEach(function (t) { if (t.kind) kind = t.kind; }); });
      if (!kind) { var ak = {}; (mapIndex()[NC[mk][0].area] || []).forEach(function (f) { (w.byName[f] || []).forEach(function (mid) { w.treasures(mid).forEach(function (t) { if (t.kind) ak[t.kind] = (ak[t.kind] || 0) + 1; }); }); });
        kind = +Object.keys(ak).sort(function (a, b) { return ak[b] - ak[a]; })[0] || 0; }   /* the chest look this place's own chests use */
      if (!kind) { if (!allKinds.n) { allKinds.n = {}; for (var gr = 1; gr < 251; gr++) { var G = w.groupAt(gr); if (!(G.ptr > 0x200000 && G.ptr < 0x300000 && G.count > 0 && G.count < 40)) continue; for (var k2 = 0; k2 < G.count; k2++) { var kd = FF4W.u32(w.elf, w.v(G.ptr) + 12 * k2 + 8); if (kd) allKinds.n[kd] = (allKinds.n[kd] || 0) + 1; } } }
        kind = +Object.keys(allKinds.n).sort(function (a, b) { return allKinds.n[b] - allKinds.n[a]; })[0] || 0x100; }
      return kind;
    }
    if (plan.nNew && !plan.err) Object.keys(plan.groups).map(Number).sort(function (a, b) { return a - b; }).forEach(function (gr) {
      var Gp = plan.groups[gr], G = w.groupAt(gr), buf = new Uint8Array(12 * Gp.total);
      for (var k = 0; k < Gp.old; k++) { var off = w.v(G.ptr) + 12 * k, b = w.elf.slice(off, off + 12), e = S.st.chest['tr:' + off]; if (e) { FF4W.p16(b, 2, e.item); FF4W.p32(b, 4, e.item === 0xffff ? e.gil : 0); } buf.set(b, 12 * k); }
      Gp.mks.forEach(function (mk) {
        var m = plan.maps[mk], kind = chestKind(mk);
        NC[mk].forEach(function (n, k) { var id = cids.shift(), b = new Uint8Array(12); FF4W.p16(b, 0, id); FF4W.p16(b, 2, n.item); FF4W.p32(b, 4, n.item === 0xffff ? n.gil : 0); FF4W.p32(b, 8, n.hidden ? 0 : kind); buf.set(b, 12 * (m.base + k)); });
        if (m.host) (w.byName[mk] || []).forEach(function (mid) { var g4 = new Uint8Array(4); FF4W.p32(g4, 0, gr); prog.push({ off: w.recAt(mid) + 8, bytes: g4 }); });
        else (w.byName[mk] || []).forEach(function (mid) { if (w.rec(mid).group !== gr) errs.push('New chests: ' + mk + ' uses different chest lists in different story versions; that isn’t handled yet.'); });
      });
      prog.push({ off: w.v(cva), bytes: buf });
      var pc = new Uint8Array(8); FF4W.p32(pc, 0, cva); FF4W.p32(pc, 4, Gp.total); prog.push({ off: G.tab, bytes: pc });
      cva += 12 * Gp.total;
    });
    /* new rooms: the spare map's list entry takes the copied room's place and tile sheets, its record takes that room's kind fields and
       an exit list of its own, written at the top end of the same free room the new chest lists use */
    var nxEnd = croom.end;
    

    function doorRec(n, ex) { var b = new Uint8Array(28);
      if (n.style === 'house') { FF4W.p32(b, 20, 0x5c); FF4W.p32(b, 24, 1); } else if (n.style === 'out') { FF4W.p32(b, 20, 0x4a); FF4W.p32(b, 24, 2); }
      FF4W.p32(b, 0, n.target >>> 0); FF4W.p32(b, 4, n.tx); FF4W.p32(b, 8, n.ty); FF4W.p32(b, 12, n.dir ? 1 : 0); return b; }
    newRooms().forEach(function (r) {
      var mid = NEWSLOTS[r.slot][0], tm = (w.byName[r.tpl.toLowerCase()] || [])[0];
      if (tm === undefined) { errs.push('New room “' + r.name + '”: the room it copies is not in the game’s map list.'); return; }
      if (!optOn('ff4only')) { errs.push('New rooms keep their exits in the room freed by “Final Fantasy IV only”. Turn that option on, or delete the new rooms.'); return; }
      var ex = w.exits(tm), ndr = (S.st.newdoor || {})[NEWSLOTS[r.slot][1]] || [], buf = new Uint8Array(28 * (ex.length + ndr.length + 1));
      ex.forEach(function (e, k) { buf.set(w.elf.subarray(e.off, e.off + 28), 28 * k); var d9 = S.st.door['nx:' + r.slot + ':' + e.n];
        if (d9) { FF4W.p32(buf, 28 * k, d9.target >>> 0); FF4W.p32(buf, 28 * k + 4, d9.x); FF4W.p32(buf, 28 * k + 8, d9.y); } });
      ndr.forEach(function (n, k) { buf.set(doorRec(n, ex), 28 * (ex.length + k)); });
      FF4W.p32(buf, 28 * (ex.length + ndr.length), 0xFFFFFFFC);
      nxEnd = (nxEnd - buf.length) & ~3; if (nxEnd < cva) { errs.push('New rooms: no room left for the exits of “' + r.name + '” (too many new chests).'); return; }
      prog.push({ off: w.v(nxEnd), bytes: buf });
      var fb = new Uint8Array(4); FF4W.p32(fb, 0, FF4W.u32(w.elf, w.v(0x2BBB2C + 12 * tm + 4))); prog.push({ off: w.v(0x2BBB2C + 12 * mid + 4), bytes: fb });
      var ro = w.recAt(mid), rt = w.recAt(tm), a8 = new Uint8Array(8), b8 = new Uint8Array(8);
      FF4W.p32(a8, 0, FF4W.u32(w.elf, rt)); FF4W.p32(a8, 4, nxEnd); prog.push({ off: ro, bytes: a8 });
      b8.set(w.elf.subarray(rt + 16, rt + 24)); prog.push({ off: ro + 16, bytes: b8 });
      /* its own people list and map script */
      var np = NEWPPL[r.slot], lo = w.v(0x2D8308 + 8 * np[0]), lp = FF4W.u32(w.elf, lo);
      if (!(lp > 0x200000 && lp < 0x300000 && FF4W.u32(w.elf, lo + 4) === 1 && FF4W.u16(w.elf, w.v(lp) + 12) === np[1] + 1 && w.scr.get(np[1]).length >= 10)) { errs.push('New room “' + r.name + '”: the spare people list isn’t where it is in the original game, so this copy can’t take new rooms.'); return; }
      var ix4 = new Uint8Array(4); FF4W.p32(ix4, 0, np[0]); prog.push({ off: ro + 12, bytes: ix4 });
      r._mus = musicOf(w.objList(tm).main) || 0x9a;
      if (!((S.st.add || {})[NEWSLOTS[r.slot][1]] || []).length) inPlace.push({ script: np[1], pos: 0, bytes: new Uint8Array([0x5c, 0, 0x76, 0].concat(H(r._mus), [0xa5, 0, 0xff, 0xff])) });
    });
    /* new doors on the game's own maps: each exit list that gets doors moves into the free room with the new entries after it */
    var NDs = S.st.newdoor || {}, movedEx = {};
    Object.keys(NDs).sort().forEach(function (mk) {
      var L = NDs[mk] || []; if (!L.length || newRoomOf(mk)) return;
      if (!optOn('ff4only')) { errs.push('New doors are kept in the room freed by “Final Fantasy IV only”. Turn that option on, or delete the new doors.'); return; }
      var base = doorBase(mk);
      (w.byName[mk] || []).forEach(function (mid) {
        if (mid >= 628) return; var ex = w.exits(mid), exl = w.rec(mid).exl, mkey2 = mk + '@' + exl, va = movedEx[mkey2];
        if (!va) {
          var buf = new Uint8Array(28 * (base + L.length + 1));
          ex.forEach(function (e, k) { buf.set(w.elf.subarray(e.off, e.off + 28), 28 * k); var d9 = S.st.door['ex:' + e.off]; if (d9) { FF4W.p32(buf, 28 * k, d9.target >>> 0); FF4W.p32(buf, 28 * k + 4, d9.x); FF4W.p32(buf, 28 * k + 8, d9.y); } });
          for (var k2 = ex.length; k2 < base; k2++) buf.set(doorRec(L[0], ex), 28 * k2);
          L.forEach(function (n, k) { buf.set(doorRec(n, ex), 28 * (base + k)); });
          FF4W.p32(buf, 28 * (base + L.length), 0xFFFFFFFC);
          nxEnd = (nxEnd - buf.length) & ~3; if (nxEnd < cva) { errs.push('New doors: no room left for the exits of ' + mk + '. Delete a new door or a few new chests.'); return; }
          prog.push({ off: w.v(nxEnd), bytes: buf }); va = movedEx[mkey2] = nxEnd;
        }
        var p4 = new Uint8Array(4); FF4W.p32(p4, 0, va); prog.push({ off: w.recAt(mid) + 4, bytes: p4 });
      });
    });
    /* world map ways in, castle pictures, map-screen names */
    Object.keys(S.st.went || {}).forEach(function (off) { prog.push({ off: +off, bytes: new Uint8Array(S.st.went[off]) }); });
    Object.keys(S.st.wobj || {}).forEach(function (off) { var b = new Uint8Array(8); FF4W.p32(b, 0, S.st.wobj[off][0]); FF4W.p32(b, 4, S.st.wobj[off][1]); prog.push({ off: +off + 4, bytes: b }); });
    Object.keys(S.st.wlab || {}).forEach(function (off) { var b = new Uint8Array(4); FF4W.p16(b, 0, S.st.wlab[off][0]); FF4W.p16(b, 2, S.st.wlab[off][1]); prog.push({ off: +off + 4, bytes: b }); });
    /* doors */
    Object.keys(S.st.door).forEach(function (id) {
      if (id.indexOf('nx:') === 0) return;   /* a new room's exits are written with its exit list (below) */
      var off = +id.split(':')[1], e = S.st.door[id], b = new Uint8Array(12);
      FF4W.p32(b, 0, e.target >>> 0); FF4W.p32(b, 4, e.x); FF4W.p32(b, 8, e.y); prog.push({ off: off, bytes: b });
    });
    /* people edits */
    var gone = {};
    Object.keys(S.st.ppl).forEach(function (id) {
      var e = S.st.ppl[id], a = id.split(':');
      if (a[0] === 'eb') {
        var off = +a[1], b = w.elf.slice(off, off + 16);
        if (e.spr !== undefined) FF4W.p16(b, 2, e.spr);
        if (e.x !== undefined) b[4] = e.x; if (e.y !== undefined) b[5] = e.y;
        if (e.gift && (e.gift.item || e.gift.role)) { var scr = FF4W.u16(b, 14) - 1; FF4W.p16(b, 12, handler(scr, e.gift.say, e.gift)); }
        prog.push({ off: off, bytes: b });
        if (e.gone) gone[off] = 1;
      } else if (a[0] === 'sc') {
        var si = +a[1], pos = +a[2], s = w.scr.get(si), c = s.slice(pos, pos + 19);
        if (e.gone) { inPlace.push({ script: si, pos: pos, bytes: new Uint8Array([0x1e, 0].concat(H(pos + 19), [0xff, 0xff])) }); return; }
        if (e.spr !== undefined) FF4W.p16(c, 3, e.spr);
        if (e.x !== undefined) c[5] = e.x; if (e.y !== undefined) c[6] = e.y;
        if (e.face !== undefined) c[7] = (c[7] & 0x80) | [4, 0, 6, 2][e.face];
        if (e.gift && (e.gift.item || e.gift.role)) { var ts = FF4W.u16(c, 13) - 1, t = handler(ts, e.gift.say, e.gift); FF4W.p16(c, 11, t); FF4W.p16(c, 15, t); }
        inPlace.push({ script: si, pos: pos, bytes: c });
      }
    });
    /* removing people from the program's lists: move them to the end and shorten the list */
    if (Object.keys(gone).length) {
      for (var mid = 0; mid < 1216; mid++) {
        var L = w.objList(mid); if (!L.list.length || !L.list.some(function (o) { return gone[o.off]; })) continue;
        var keep = L.list.filter(function (o, k) { return k === 0 || !gone[o.off]; }), out = keep.concat(L.list.filter(function (o, k) { return k > 0 && gone[o.off]; }));
        var buf = new Uint8Array(16 * out.length), base = L.list[0].off;
        out.forEach(function (o, k) {
          var cur = w.elf.slice(o.off, o.off + 16); prog.forEach(function (pe) { if (pe.off === o.off) cur.set(pe.bytes); });
          buf.set(cur, 16 * k);
        });
        prog = prog.filter(function (pe) { return !(pe.off >= base && pe.off < base + buf.length); });
        prog.push({ off: base, bytes: buf });
        var cnt = new Uint8Array(4); FF4W.p32(cnt, 0, keep.length); prog.push({ off: L.tab + 4, bytes: cnt });
      }
    }
    




    var fireTabs = {};
    Object.keys(S.st.add).forEach(function (mk) {
      var fires = (S.st.add[mk] || []).filter(function (a) { return a.fx === 'fire'; }); if (!fires.length) return;
      if (!optOn('ff4only')) { errs.push('Fires are kept in the room freed by “Final Fantasy IV only”. Turn that option on, or take the fires out.'); return; }
      var NRf = newRoomOf(mk), tabs = [];
      if (NRf) tabs.push(w.v(0x2D8308 + 8 * NEWPPL[NRf.slot][0]));
      else (w.byName[mk] || []).forEach(function (mid) { if (mid >= 628) return; var L = w.objList(mid); if (L.tab && tabs.indexOf(L.tab) < 0) tabs.push(L.tab); });
      if (!tabs.length) { errs.push('Fires can’t be added to this map yet: ' + mk); return; }
      tabs.forEach(function (tab) {
        if (fireTabs[tab]) return; fireTabs[tab] = 1;
        var ptr = FF4W.u32(w.elf, tab), cnt = FF4W.u32(w.elf, tab + 4);
        prog.forEach(function (pe) { if (pe.off === tab + 4 && pe.bytes.length === 4) cnt = FF4W.u32(pe.bytes, 0); });
        var base = w.v(ptr), buf = new Uint8Array(16 * (cnt + fires.length));
        buf.set(w.elf.subarray(base, base + 16 * cnt), 0);
        prog.forEach(function (pe) { for (var j = 0; j < pe.bytes.length; j++) { var at = pe.off + j - base; if (at >= 0 && at < 16 * cnt) buf[at] = pe.bytes[j]; } });
        fires.forEach(function (a, k) { buf.set([8, 0, FIRE_SPR & 255, FIRE_SPR >> 8, a.x, a.y, 0x80, 0, 0, 0, 0, 0, 0x10, 0, 0, 0], 16 * (cnt + k)); });
        nxEnd = (nxEnd - buf.length) & ~15; if (nxEnd < cva) { errs.push('Fires: no room left for the people list of ' + mk + '. Delete a new door or a few new chests.'); return; }
        prog = prog.filter(function (pe) { return !(pe.off >= tab && pe.off < tab + 8); });
        prog.push({ off: w.v(nxEnd), bytes: buf });
        var pc = new Uint8Array(8); FF4W.p32(pc, 0, nxEnd); FF4W.p32(pc, 4, cnt + fires.length); prog.push({ off: tab, bytes: pc });
      });
    });
    /* code to run first in a script (game options): { script: [bytes] }. Merged into the new-people jump when both touch one script. */
    var pre = {};
    if (S.st.opts && S.st.opts.baronOpen) {
      /* Baron town's two locked shop doors (script 572: door objects at 4,20 and 15,17) are only placed while story switches
         104 and 103 are off; the Baron Key turns them on. Turning them on first thing opens both shops from the start. */
      var bt = w.objList(27), bm = bt && bt.main;
      if (bm >= 0) pre[bm] = (pre[bm] || []).concat([0x2f, 0, 0x67, 0, 0x2f, 0, 0x68, 0]);
      else errs.push('Baron town’s main script wasn’t found, so the shops can’t be opened.');
    }
    



    Object.keys(S.st.add).forEach(function (mk) {
      var fires = (S.st.add[mk] || []).filter(function (a) { return a.fx === 'fire'; }); if (!fires.length || !optOn('ff4only')) return;
      var NRf = newRoomOf(mk), mid = (w.byName[mk] || []).filter(function (m) { return m < 628 && w.objList(m).main >= 0; })[0];
      var main = NRf ? NEWPPL[NRf.slot][1] : (mid === undefined ? -1 : w.objList(mid).main);
      if (main < 0) { errs.push('The flame of a fire can’t be started in this map yet: ' + mk); return; }
      var s = w.scr.get(main), p = 0, slot = 0;
      while (!NRf && p < s.length - 1) { var op = FF4W.u16(s, p); if (op === 0xffff) { p += 2; continue; } if (op >= 0x200) break; if (op === 0x107) slot = Math.max(slot, s[p + 7]); p += FF4W.oplen(op); }
      fires.forEach(function (a) { slot++; if (slot > 15) { errs.push('Too many fires in ' + mk + '.'); return; } pre[main] = (pre[main] || []).concat([0x07, 0x01, 0x32, a.x, a.y, 0x0a, 0x14, slot]); });    
    });
    if (S.st.opts && S.st.opts.cecilIntro) {
      /* Alternate Cecil intro: the two auto-played Red Wings fights are run by tiny battle scripts in script.bin (found Nov 7 2026).
         730 (vs the Floating Eyes) = DE 00 C0 00 00 (use item Red Fang), A6 00, FFFF; 731 (vs the Zu) = DE 00 C2 00 00 (Blue Fang).
         0xDF xx tt = use the ability at index xx of the table at program 0x2E2058 (index 1 = ability 5, Darkness); 0xC0 = Attack.
         Both monsters are intro-only copies with 1 HP, so Darkness and a plain Attack finish the fights. */
      [[730, [0xde, 0, 0xc0, 0, 0, 0xa6, 0, 0xff, 0xff], [0xdf, 0, 1, 0, 0xa6, 0, 0xff, 0xff, 0xff]],
       [731, [0xde, 0, 0xc2, 0, 0, 0xa6, 0, 0xff, 0xff], [0xc0, 0, 0xa6, 0, 0xff, 0xff, 0xff, 0xff, 0xff]]].forEach(function (e) {
        var sc = w.scr.get(e[0]), same = sc && sc.length >= e[1].length && e[1].every(function (v, i) { return sc[i] === v; });
        if (same) inPlace.push({ script: e[0], pos: 0, bytes: new Uint8Array(e[2]) });
        else errs.push('The intro battle script ' + e[0] + ' isn’t the original, so the alternate Cecil intro was skipped.');
      });
      /* +100 Strength for the two fights. No script command sets a stat, so it is done the game's own way, with gear:
         0x8C (set equipment: character, then right hand, left hand, head, body, arms as u16) swaps Cecil's Dark Shield for the
         hidden copy in gear slot 96 (Dark Shield + 100 Strength) at the start of scripts 490 (the deck scene before fight 1) and 491 (before fight 2), and
         puts the real Dark Shield back at the start of script 492 (the scene right after fight 2). 0x8C recalculates his stats. */
      var gear = function (lh) { return [0x8c, 0, 0, 22, 0].concat(H(lh), H(110), H(130), H(157)); };
      pre[490] = (pre[490] || []).concat(gear(INTRO_SLOT));
      pre[491] = (pre[491] || []).concat(gear(INTRO_SLOT));   /* again before fight 2, in case 490 was entered part way in */
      pre[492] = (pre[492] || []).concat(gear(98));
    }
    /* playable Golbez: 72 00 0E (add hero record 14) at the start of script 492, the scene right after the opening fights (TEST36) */
    if ((S.st.hero || {}).golbez && (S.st.hero || {}).golbezJoin) pre[492] = (pre[492] || []).concat(FF4HEROES.GOLBEZ.join);    
    function cutAt(s) { var cut = 0; while (cut < 6) { var op = FF4W.u16(s, cut), L = FF4W.oplen(op); cut += L; if (op === 0xffff) break; } return cut; }
    /* new people */
    Object.keys(S.st.add).forEach(function (mk) {
      var adds = S.st.add[mk].filter(function (a) { return a.fx !== 'fire'; }); if (!adds.length) return;   /* fires go in the people list (v0.9.55) */
      var NRp = newRoomOf(mk), mid = (w.byName[mk] || []).filter(function (m) { return w.objList(m).main >= 0; })[0];
      if (mid === undefined && !NRp) { errs.push('New people can’t be added to this map yet: ' + mk); return; }
      var main = NRp ? NEWPPL[NRp.slot][1] : w.objList(mid).main, s = w.scr.get(main), cut = 0, musN = NRp ? (NRp._mus || 0x9a) : 0;
      /* jump with 0x1E (target, FFFF): the game's own forward jump. 0x1F did not work for this (TEST13/16/17); 0x1E did (TEST18). */
      while (cut < 6) { var op = FF4W.u16(s, cut), L = FF4W.oplen(op); cut += L; if (op === 0xffff) break; }
      var first = NRp ? [0x5c, 0, 0x76, 0].concat(H(musN), [0xa5, 0]) : Array.from(s.slice(0, cut)), block = [], start = scrLen(main), talks = [];
      var hides = adds.map(function (a) { var g = a.gift; if (g && g.role === 'event' && g.once && g.hide) { g._flag = freeFlag(); return g._flag ? 9 : 0; } if (g) delete g._flag; return 0; });
      adds.forEach(function (a, k) { block = block.concat(new Array(19 + hides[k]).fill(0)); });
      block = block.concat(pre[main] || [], first, NRp ? [] : [0x1e, 0].concat(H(cut)), [0xff, 0xff]); delete pre[main];
      append(main, block);
      adds.forEach(function (a, k) {
        var t = a.fx === 'fire' ? 0 : handler(main, a.say, a.gift, a.spr, musN || musicOf(main)), c = a.fx === 'fire' ? [0x65, 0, 8].concat(H(FIRE_SPR), [a.x, a.y, 4, 0, 0, 0, 0x10, 0, 0, 0, 0x10, 0, 0, 0]) : [0x65, 0, 2].concat(H(a.spr), [a.x, a.y, [4, 0, 6, 2][a.face || 0], 0, 0, 0], H(t), H(main + 1), H(t), H(main + 1));
        var pos = start; for (var q2 = 0; q2 < k; q2++) pos += 19 + hides[q2];
        if (hides[k]) { var past = pos + 9 + 19; c = [0x31, 0, 1].concat(H(a.gift._flag), H(past), [0xff, 0xff], c); }   /* leaves the map once the event ran */
        for (var j = 0; j < c.length; j++) app[main][pos - w.scr.get(main).length + j] = c[j];
      });
      inPlace.push({ script: main, pos: 0, bytes: new Uint8Array([0x1e, 0].concat(H(start), [0xff, 0xff])) });
    });
    Object.keys(pre).forEach(function (k) {
      var si = +k, s = w.scr.get(si), cut = cutAt(s), start = append(si, pre[k].concat(Array.from(s.slice(0, cut)), [0x1e, 0], H(cut), [0xff, 0xff]));
      inPlace.push({ script: si, pos: 0, bytes: new Uint8Array([0x1e, 0].concat(H(start), [0xff, 0xff])) });
    });
    var appended = {}; Object.keys(app).forEach(function (k) { appended[k] = new Uint8Array(app[k]); });
    return { prog: prog, inPlace: inPlace, appended: appended, errs: errs, extra: extra };
  }
  function skippedNote() { return ''; }
  /* With the randomizer on, the build runs on a rolled copy of the settings (randomizer.js) and the real ones come straight back. The parts
     that run later only read what the randomizer never rolls, or the copy (B). Off = exactly the build as before. */
  function buildChanges() {
    if (!rzOn()) return buildNow(S.st);
    var c = rzCtx(); if (!c) return Promise.resolve({ changes: {}, errs: ['The randomizer is still reading your game. Try again in a moment.'], prog: [] });
    if (S.st.newchest && Object.keys(S.st.newchest).length) syncChestHits();
    if (S.st.newdoor && Object.keys(S.st.newdoor).length) syncDoorHits();
    var real = S.st, B = FF4RZ.roll(c, real);
    S.st = B; try { return buildNow(B); } finally { S.st = real; }
  }
  function buildNow(B) {
    if (S.w && S.st.newchest && Object.keys(S.st.newchest).length) syncChestHits();
    if (S.w && S.st.newdoor && Object.keys(S.st.newdoor).length) syncDoorHits();
    var changes = {}, errs = [], jobs = [], gplans = {};
    if (S.g && S.g.table && S.g.table[FF4TITLE.FILE]) jobs.push(titleChanges().then(function (fn) { if (fn) changes[FF4TITLE.FILE] = fn; }).catch(function (e) { errs.push('Start screen: ' + ((e && e.message) || e)); }));
    var conts = {}; Object.keys(S.st.cells).concat(Object.keys(S.st.hit)).forEach(function (k) { conts[k.split('/')[0]] = 1; }); newRooms().forEach(function (r) { conts[r.area] = 1; });
    var glowStat = { done: 0, skip: 0 }; if (glowLevel()) { if (!S.w) errs.push('The chests are still loading. Open the Maps tab for a moment, then save again.'); else glowConts().forEach(function (c) { conts[c] = 1; }); }
    Object.keys(conts).forEach(function (c) {
      jobs.push(container(c).then(function (C) {
        var d = C.d.slice(), GP = null;
        try { GP = groundPlan(c, C); gplans[c] = GP; if (window.__dbg) console.log('BR ground ' + c + ' squares ' + Object.keys(GP.over).map(function (k) { return k + ':' + Object.keys(GP.over[k]).length / 2; }).join(' ') + ' tiles ' + GP.cuts.length + ' left ' + GP.left); } catch (eG) { GP = null; S.planErr = c + ': ' + (eG && eG.message); if (window.__dbg) console.log('BR ground ERR ' + S.planErr); }
        C.maps.forEach(function (x) {
          var key = cellKey(c, x.name), ed = S.st.cells[key]; wallRepair(C, x, key); var eh = S.st.hit[key];
          if (ed && GP && GP.over[key]) ed = Object.assign({}, ed, GP.over[key]);
          if (ed) Object.keys(ed).forEach(function (k) { var a = k.split(','), L = +a[0], i = +a[1], o = x.e.off + 4 + (L * x.m.w * x.m.h + i) * 2, v = ed[k]; d[o] = v & 255; d[o + 1] = v >> 8; });
          if (eh) { var he = C.ents.filter(function (q) { return q.name.toLowerCase() === x.name.toLowerCase().replace(/\.cn2$/, '_hit.cns'); })[0]; if (he) Object.keys(eh).forEach(function (i) { d[he.off + +i] = eh[i]; }); }
        });
        if (glowLevel() && S.w) { try { var GL = glowPlan(c, C, d, GP); glowStat.done += GL.done; glowStat.skip += GL.skip; if (GL.cuts.length) { GP = GP || { over: {}, cuts: [], left: 0 }; gplans[c] = GP; GP.cuts = GP.cuts.concat(GL.cuts); } if (window.__dbg) console.log('BR glow ' + c + ' squares ' + GL.done + ' skipped ' + GL.skip + ' tiles ' + GL.cuts.length); } catch (eL) { errs.push('Glow: ' + ((eL && eL.message) || eL)); } }
        changes['data/' + c + '.lzs'] = d;
      }));
    });
    var we = null;
    if (Object.keys(S.st.chest).length || Object.keys(S.st.newchest || {}).length || Object.keys(S.st.ppl).length || Object.keys(S.st.add).length || Object.keys(S.st.door).length || newRooms().length || Object.keys(S.st.newdoor || {}).length || Object.keys(S.st.wwarp || {}).length || optOn('baronOpen') || optOn('cecilIntro') || (S.st.hero || {}).golbez || (S.st.hero || {}).tay) {
      if (!S.w) { errs.push('The people and chests are still loading. Open the Maps tab for a moment, then save again.'); }
      else {
        we = worldEdits(); errs = errs.concat(we.errs);
        if (Object.keys(we.appended).length || we.inPlace.length) jobs.push(FF4W.eventFile(S.g, we.inPlace, we.appended).then(function (d) { changes['data/event.lzs'] = d; }));
      }
    }
    var ig = introGear(), mkAll = Object.assign({}, S.st.make || {}), itAll = Object.assign({}, S.st.item || {});
    if (optOn('cecilIntro')) {
      if ((S.st.make || {})[INTRO_SLOT]) errs.push('The alternate Cecil intro needs new-gear slot ' + INTRO_SLOT + ', but your own new armor is using it. Remove that piece or turn the intro off.');
      else if (!ig) errs.push('The game data is still loading. Open the Maps tab for a moment, then save again.');
      else { Object.assign(mkAll, ig.make); Object.assign(itAll, ig.item); }
    }
    var elfNow = S.iv && S.iv.D ? S.iv.D.e : (S.w ? S.w.elf : null), ff4p = [];
    if ((S.st.hero || {}).golbez && !elfNow) errs.push('The game program is still loading. Open the Heroes tab for a moment, then save again.');
    if ((S.st.hero || {}).lv1 && !elfNow) errs.push('The game program is still loading. Open the Heroes tab for a moment, then save again.');
    if ((S.st.hero || {}).lv1 && !optOn('ff4only')) errs.push('“Everyone starts at level 1” keeps the new level-up tables in the room freed by “Final Fantasy IV only”. Turn that option on, or turn level 1 starts off.');
    if ((S.st.hero || {}).golbez && !optOn('ff4only')) errs.push('“Golbez can be played” keeps his level-up table in the room freed by “Final Fantasy IV only”. Turn that option on, or turn Golbez off.');
    var tayHeroObj = null;
    var extraMade = Object.keys(mkAll).filter(function (k) { return FF4ITEMS.isExtra(+k); });
    if (extraMade.length && !optOn('ff4only')) errs.push(extraMade.length + ' of your new gear ' + (extraMade.length === 1 ? 'uses' : 'use') + ' the extra room from “Final Fantasy IV only”. Turn that option back on, or remove ' + (extraMade.length === 1 ? 'it.' : 'them.'));
    if (optOn('ff4only')) {
      if (!elfNow) errs.push('The game program is still loading. Open the Weapons tab for a moment, then save again.');
      else { var fo = FF4ITEMS.ff4OnlyEdits(elfNow); if (fo.err) errs.push(fo.err); else ff4p = fo.edits; }
    }
    var tdc = FF4ITEMS.tadatChange({ make: mkAll, item: itAll }, elfNow);
    if (tdc && S.g.table[FF4ITEMS.TADAT]) changes[FF4ITEMS.TADAT] = tdc;   /* new gear's battle look (weapon picture, swing, sound) */
    var shopProg = [], healProg = [], heal = optOn('ff2heal');
    if (Object.keys(S.st.shop || {}).length || heal) {
      if (!S.w) errs.push('The shops are still loading. Open the Maps tab for a moment, then save again.');
      else {
        var shopCh = Object.assign({}, S.st.shop || {});
        if (heal) S.w.shops().forEach(function (sh, k) { var base = shopCh[k] || sh.items, nl = FF4ITEMS.ff2HealShop(base); if (shopCh[k] || nl.join() !== base.join()) shopCh[k] = nl; });
        var se = S.w.shopEdits(shopCh); if (se.err) errs.push(se.err); else shopProg = se.edits;
      }
    }
    if (heal && S.w && elfNow) {
      /* every chest holding a single-status cure gives Heal instead (chests you changed yourself keep your choice) */
      S.w.allTreasures().forEach(function (t) { var n = FF4ITEMS.ff2HealItem(t.item); if (n !== t.item && !S.st.chest['tr:' + t.off]) healProg.push({ off: t.off + 2, bytes: new Uint8Array([n & 255, n >> 8]) }); });
      healProg = FF4ITEMS.ff2HealProg(elfNow).concat(healProg);
    } else if (heal && !elfNow) errs.push('The game program is still loading. Open the Items tab for a moment, then save again.');
    var allText = Object.assign({}, S.st.text, we ? we.extra : {}), tk;
    if (optOn('cecilIntro') && !(S.st.make || {})[INTRO_SLOT]) allText[FF4ITEMS.ITEMNAME + INTRO_SLOT] = 'Dark Shield';
    tk = Object.keys(allText);
    if (tk.length) {
      var ed = {}; tk.forEach(function (i) { var e = FF4.textEncode(allText[i]); if (e.bad) errs.push('Line ' + i + ' has letters the game can’t show: ' + e.bad); else ed[i] = e.bytes; });
      changes['data/message/message_en.lzs'] = FF4.textApply(heal ? FF4ITEMS.ff2HealText(S.g.textDec) : S.g.textDec, ed);
    } else if (heal) changes['data/message/message_en.lzs'] = FF4ITEMS.ff2HealText(S.g.textDec);
    /* Golbez joins: his class "Dark Lunarian" goes into a copy of the class list written over unused After Years lines (heroes.js) */
    if ((S.st.hero || {}).golbez || tayHeroObj) {
      var gm = changes['data/message/message_en.lzs']; gm = gm && gm !== S.g.textDec ? gm : S.g.textDec.slice(), cn = {};
      if ((S.st.hero || {}).golbez) cn[14] = FF4HEROES.CLASSNAME; if (tayHeroObj) cn[16] = tayHeroObj.className || 'None';
      try { changes['data/message/message_en.lzs'] = FF4HEROES.classText(gm, cn); } catch (x) { errs.push('Class names: ' + x.message); }
    }
    return Promise.all(jobs).then(function () {
      if (potsOn()) return FF4POTS.outline(S.g).then(function () {
        FF4POTS.places().forEach(function (c) {
          var path = 'data/' + c + '.lzs', mine = changes[path];
          if (!S.g.table[path]) return;
          var fn = function (od) { var d = mine ? mine : od.slice(); FF4POTS.apply(c, d); return d; }; if (!mine) fn.optional = true; changes[path] = fn;
        });
      });
    }).then(function () {
      /* decor cut-outs, after the smaller pots (a pot's cut-out is the small pot); only the ones a map still uses */
      Object.keys(Object.assign({}, S.st.cuts || {}, gplans)).forEach(function (c) {
        var path = 'data/' + c + '.lzs'; if (!S.g.table[path]) return; if (!(S.st.cuts || {})[c] && !(gplans[c] && gplans[c].cuts.length)) return;
        var allC = (S.st.cuts || {})[c] || [];
        var vals = {}; Object.keys(S.st.cells).forEach(function (k) { if (k.split('/')[0] !== c) return; var ed = S.st.cells[k]; Object.keys(ed).forEach(function (q) { if (q.charAt(0) === '1') vals[ed[q] & 0x3FF] = 1; }); });
        var live = gplans[c] ? gplans[c].cuts : allC.filter(function (x) { return vals[x.v]; }); if (!live.length && !(allC.length && (newRooms().some(function (r) { return r.area === c; }) || Object.keys(S.st.cells).some(function (k) { return k.split('/')[0] === c; })))) return;
        var prev = changes[path];
        changes[path] = function (od) { var d = typeof prev === 'function' ? prev(od) : prev ? prev : od.slice(), bad = [];
          cutBatches(c, d, live).forEach(function (b) { bad = bad.concat(FF4POTS.cut(d, b)); });
          if (bad.length) errs.push('Decor: ' + bad.length + ' see-through copies could not be written.'); return d; };
      });
    }).then(function () { return { changes: changes, errs: errs, prog: healProg.concat(we ? we.prog : [], shopProg, ff4p, FF4MON.fightEdits(B.rzMon), FF4ITEMS.edits({ item: itAll, spell: B.spell || {}, make: mkAll }), FF4HEROES.edits(Object.assign({}, B.hero, { tayHero: tayHeroObj }), elfNow)) }; });
  }
  






  function cutBatches(c, d, live) {
    var all = (S.st.cuts || {})[c] || [], bySlot = {}, key = function (s, t) { return String(s).toLowerCase() + ':' + t; };
    all.forEach(function (q) { bySlot[key(q.ss, q.st)] = q; });
    live.forEach(function (q) { bySlot[key(q.ss, q.st)] = q; });   /* the save's own version of a tile wins */
    var want = live.slice(), ents = FF4.entries(d);
    try {
      ents.forEach(function (e) {
        if (!/\.cn2$/i.test(e.name)) return;
        var nr = newRoomOf(e.name), nm = nr ? nr.tpl : e.name, pick = NAMES.pick[cellKey(c, nm)] || (S.w && S.w.tileset ? S.w.tileset(nm, c) : null), fam = FF4.sheetFor(ents, nm, pick); if (!fam) return;
        var m = FF4.mapCells(d, e.off, e.size); if (!m) return;
        [0, 1].forEach(function (pl) { var P = m.pl[pl]; for (var i = 0; i < P.length; i++) { var v = P[i] & 0x3FF; if (!v || !fam.banks[v >> 8]) continue; var q = bySlot[key(fam.banks[v >> 8], v & 255)]; if (q && want.indexOf(q) < 0) want.push(q); } });
      });
    } catch (eS) { if (window.__dbg) console.log('BR cut scan ' + eS.message); }
    function refs(q) { var out = []; (function walk(ps) { ps.forEach(function (p) { if (p.cs) walk(p.cs); else { if (p.bs) { out.push(key(p.bs, p.bt)); out.push(key(p.fs, p.ft)); } if (p.ls) out.push(key(p.ls, p.lt)); } }); })(q.parts || [q]); return out; }
    var order = [], state = new Map();
    (function visit(list) { list.forEach(function (q) { if (state.get(q)) return; state.set(q, 1); var mine = key(q.ss, q.st), deps = [];
      refs(q).forEach(function (r) { var dq = bySlot[r]; if (dq && dq !== q && r !== mine && deps.indexOf(dq) < 0) deps.push(dq); });
      visit(deps); order.push(q); }); })(want);
    var steps = [], cur = [], slots = {};
    order.forEach(function (q) { if (refs(q).some(function (r) { return slots[r]; })) { steps.push(cur); cur = []; slots = {}; } cur.push(q); slots[key(q.ss, q.st)] = 1; });
    if (cur.length) steps.push(cur);
    if (window.__dbg) console.log('BR cuts ' + c + ' plan ' + live.length + ' written ' + order.length + ' steps ' + steps.length);
    return steps;
  }
  function fileBase(def) { var v = String((S.st && S.st.fname) || '').replace(/\.(iso|bps|zip|json)$/i, '').replace(/[\\/:*?"<>|]+/g, '').replace(/\s+/g, ' ').trim(); return v || def; }
  function saveFiles(fname, files, okText, raw, say) {
    say = say || top;
    if (!window.claude || !window.claude.use) {
      var f = files[0], u = URL.createObjectURL(f.data instanceof Blob ? f.data : new Blob([f.data])), a = h('a', { href: u, download: f.name });
      document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 60000);
      say('Saved ' + f.name + '.', false); return;
    }
    var data = raw ? (files[0].data instanceof Blob ? files[0].data : new Blob([files[0].data])) : new Blob([makeZip(files)]);
    window.claude.use('downloads').then(function (d) {
      if (!d) { say('File saving is not available in this view. Open the page from your claude.ai artifacts.', true); return; }
      return d.save({ filename: fname, data: data }).then(function () { say(okText, false); });
    }).catch(function (e) { say(e && e.code === 'declined' ? 'Save canceled.' : 'Could not save: ' + ((e && e.message) || 'unknown error'), true); });
  }
  function doSave(kind, say, bar) {
    if (!S.g) { say('Load your game first.', true); return; }
    if (!changeCount()) { say('Nothing yet. The patch would be empty.', true); return; }
    if (S.busy) return; S.busy = true; say('Building your changes…');
    Promise.all([ivLoad(), worldReady() ? null : S.wLoading, rzOn() ? rzReady() : null]).then(buildChanges).then(function (r) {
      if (r.errs.length) throw new Error('Fix this first: ' + r.errs[0] + (/Final Fantasy IV only/.test(r.errs[0]) ? ' It is on the PLAY side, under Features.' : ''));
      return FF4.buildReplacements(S.g, r.changes).then(function (reps) {
        return FF4W.programEdits(S.g, r.prog).then(function (pr) { if (pr) { reps.push(pr); reps.sort(function (a, b) { return a.at - b.at; }); } return reps; });
      });
    }).then(function (reps) {
      var base = fileBase('ff4-complete-collection-creator');
      if (kind === 'iso') {
        romWarn();
        var blob = FF4.buildIsoBlob(S.g, reps), nm = fileBase('') ? base + '.iso' : 'Final Fantasy IV CC (' + TOOL + ').iso';
        if (!window.claude || !window.claude.use) { saveFiles(nm, [{ name: nm, data: blob }], 'Saved ' + nm + '. Open it in PPSSPP to play.' + skippedNote(), true, say); return; }
        /* claude.ai only lets a page save certain file types, and .iso isn't one, so the ISO goes inside a .zip (stored, same size) */
        var zn = nm.replace(/\.iso$/, '') + '.zip';
        say('Packing your ISO into a .zip…');
        return blobZip(nm, blob, function (f) { if (bar) bar.style.width = Math.round(f * 100) + '%'; }).then(function (z) {
          saveFiles(zn, [{ name: zn, data: z }], 'Saved ' + zn + '. Unzip it to get ' + nm + ', then open that in PPSSPP to play.' + skippedNote(), true, say);
        });
      }
      say('Making the patch… (checking your whole game file, this takes a few seconds)');
      return FF4.buildBps(S.g, reps, TOOL, function (f) { if (bar) bar.style.width = Math.round(f * 100) + '%'; }).then(function (b) {
        saveFiles(base + '-bps.zip', [{ name: base + '.bps', data: b.bytes }], 'Saved ' + base + '-bps.zip. Unzip it to get the patch. That .bps file is the one to share.' + skippedNote(), false, say);
      });
    }).catch(function (e) { say(e.message, true); }).then(function () { S.busy = false; });
  }
  function romWarn() {
    var w = $('#romWarn'); if (!w) return; w.hidden = false; w.textContent = '';
    w.appendChild(h('b', null, 'Please don’t share this game file. ')); w.appendChild(document.createTextNode('Don’t upload the ISO to any website or send it to friends. To share your game, use '));
    w.appendChild(h('b', null, 'Save BPS patch (to share)')); w.appendChild(document.createTextNode(' instead. Use BPS, not IPS.'));
  }
  /* your own edits as [what, details], for the Presets card (the switches are listed there already) */
  function editItems() {
    var by = {}, order = []; changeItems(true).forEach(function (t) { var i = t.indexOf(': '), k = i > 0 ? t.slice(0, i) : t; if (!by[k]) { by[k] = []; order.push(k); } by[k].push(i > 0 ? t.slice(i + 2) : t); });
    return order.map(function (k) { var L = by[k]; return [k + (L.length > 1 ? ' (' + L.length + ')' : ''), L.slice(0, 5).join(' · ') + (L.length > 5 ? ' · and ' + (L.length - 5) + ' more' : '')]; });
  }
  function changeItems(editsOnly) {
    var out = [];
    Object.keys(S.st.text).forEach(function (i) { out.push('Text: “' + pretty(S.st.text[i]).slice(0, 70) + '”'); });
    Object.keys(S.st.cells).forEach(function (k) { var a = k.split('/'); out.push('Map: ' + areaName(a[0]) + ', ' + mapName(a[0], a[1]) + ' (' + Object.keys(S.st.cells[k]).length + ' tiles)'); });
    Object.keys(S.st.hit).forEach(function (k) { var a = k.split('/'); out.push('Walls: ' + areaName(a[0]) + ', ' + mapName(a[0], a[1]) + ' (' + Object.keys(S.st.hit[k]).length + ' squares)'); });
    var nc = Object.keys(S.st.chest).length, np = Object.keys(S.st.ppl).length, na = 0; Object.keys(S.st.add).forEach(function (k) { na += S.st.add[k].length; });
    if (nc) out.push('Treasure: ' + nc + (nc === 1 ? ' chest' : ' chests') + ' changed');
    if (np) out.push('People: ' + np + ' changed');
    if (na) { var where = []; Object.keys(S.st.add).forEach(function (k) { S.st.add[k].forEach(function (a) { if (where.length < 12) where.push((a.fx === 'fire' ? 'fire' : 'person') + ' in ' + k.replace(/\.cn2$/i, '') + ' on square ' + a.x + ', ' + a.y); }); });
      out.push('New people: ' + na + ' (' + where.join('; ') + (na > where.length ? '; …' : '') + ')'); }
    var nd = Object.keys(S.st.door).length; if (nd) out.push('Doors: ' + nd + ' changed');
    var ntp = titleMine().length; if (ntp) out.push('Start screen: ' + ntp + (ntp === 1 ? ' picture' : ' pictures') + ' changed');
    var nnd = 0; Object.keys(S.st.newdoor || {}).forEach(function (k) { nnd += S.st.newdoor[k].length; }); if (nnd) out.push('New doors: ' + nnd);
    newRooms().forEach(function (r) { out.push('New room: ' + r.name + ' (' + r.w + ' by ' + r.h + ', ' + areaName(r.area) + ')'); });
    /* numbers and names made on the editor pages (v0.15.0: these were missing from the list) */
    function some(ids, name) { var n = ids.length, s = S.g ? ids.slice(0, 6).map(name).join(', ') : ''; return n + ' changed' + (s ? ' (' + s + (n > 6 ? ', …' : '') + ')' : ''); }
    var mk = Object.keys(S.st.make || {}), its = Object.keys(S.st.item || {}).filter(function (i) { return !(S.st.make || {})[i]; }), sps = Object.keys(S.st.spell || {}), shs = Object.keys(S.st.shop || {}), hs = S.st.hero || {}, H = FF4HEROES;
    if (mk.length) out.push('New gear: ' + mk.length + (S.g ? ' (' + mk.slice(0, 6).map(function (i) { return itemName(+i); }).join(', ') + (mk.length > 6 ? ', …' : '') + ')' : ''));
    if (its.length) out.push('Weapons, armor and items: ' + some(its, function (i) { return itemName(+i); }));
    if (sps.length) out.push('Magic: ' + some(sps, function (s) { return shownName(nameLine('spells', +s)); }));
    if (shs.length) out.push('Shops: ' + shs.length + (shs.length === 1 ? ' shop sells' : ' shops sell') + ' something else');
    var hk = Object.keys(hs.start || {}), hc = Object.keys(hs.cmd || {}), hg = Object.keys(hs.grow || {}).filter(function (t) { return Object.keys(hs.grow[t]).length; });
    if (hk.length) out.push('Heroes at the start: ' + some(hk, function (k) { return H.LABEL[k]; }));
    if (hc.length) out.push('Battle commands: ' + some(hc, function (j) { return H.JOB[j]; }));
    if (hg.length) out.push('Level-ups: ' + some(hg, function (t) { return H.GROW[t][2]; }));
    if (Object.keys(hs.learn || {}).length) out.push('Spells learned: ' + Object.keys(hs.learn).length + ' changed');
    var nnc = 0; Object.keys(S.st.newchest || {}).forEach(function (k) { nnc += S.st.newchest[k].length; }); if (nnc) out.push('New treasure: ' + nnc);
    if (optOn('baronOpen')) out.push('Baron’s weapon and armor shops open from the start');
    if (optOn('cecilIntro')) out.push('Alternate Cecil intro: Darkness, then a plain Attack');
    if (editsOnly) return out;
    if (rzOn()) out.push('Randomizer: on, ' + rzLvlName(S.st.rz.lvl) + ', seed ' + (S.st.rz.seed || 'FINALFANTASY') + ' (share code ' + rzCode(S.st.rz) + ')');
    out.push('Smaller pots (2/3 size) everywhere');
    if ((S.st.hero || {}).lv1) out.push('Everyone starts at level 1: the 11 heroes who join at a higher level join at level 1 with new level-up rows up to their old level');
    if ((S.st.hero || {}).golbez) out.push((S.st.hero.golbezJoin ? 'Golbez joins the party after the opening at level 1' : 'Golbez is ready to be played (level 1; he joins only where one of your events adds him)') + ', with Black Magic and his own level-up table');
    if (S.planErr) out.push('Note for Claude: decor tiles were prepared the old way because of an error (' + S.planErr + ')');
    if (optOn('ff2heal')) out.push('Final Fantasy 2 US Recover Items: one Heal item (100 gil, cures all status) instead of Eye Drops, Antidote, Gold Needle and the other single cures');
    if (glowLevel()) out.push('Faint glow on hidden items (' + (glowLevel() === 2 ? 'a little easier to see' : 'very faint') + ')');
    if (optOn('ff4only')) out.push('Final Fantasy IV only: the start menu offers only FF4, Gallery, BGM change and Data Install, with room for 170 more new pieces of gear');
    return out;
  }
  function saveView() {
    if (S.g) warmUp();
    var msg = h('p', { class: 'note', 'aria-live': 'polite', 'data-keep': 'savemsg' }), barIn = h('span', { style: 'width:0%', 'data-keep': 'savebar' }), say = function (t, bad) { var m = document.querySelector('[data-keep="savemsg"]') || msg; m.className = 'note' + (bad ? ' bad' : ' ok'); m.textContent = t; };
    var items = changeItems();
    var imp = h('input', { type: 'file', accept: '.json', hidden: true });
    imp.addEventListener('change', function () { var f = imp.files[0]; if (!f) return; f.text().then(function (t) { try { var o = JSON.parse(t); if (!o || o.v !== 1) throw 0; S.st = mergeState(o); try { tidyCuts(); } catch (e) {} save(); render(); top('Settings imported.'); } catch (e) { say('That file is not a ' + TOOL + ' settings file.', true); } }); });
    return h('div', { class: 'stack' },
      h('section', { class: 'card' }, h('span', { class: 'wizbell', text: 'FINAL BELL 🔔' }), h('h3', null, 'Save and share'),
        h('h4', null, 'Play it'),
        h('p', { class: 'note', text: 'A PSP game is too big to run inside this page, so you play it in PPSSPP, a free PSP emulator.' }),
        h('ol', { class: 'playsteps' }, h('li', null, 'Press “Save my game to play”.'), h('li', null, 'If it arrives as a .zip, unzip it to get the .iso file.'), h('li', null, 'Open the .iso in ', h('a', { href: 'https://www.ppsspp.org/', target: '_blank', rel: 'noopener' }, 'PPSSPP'), '.')),
        h('div', { class: 'bar' }, h('button', { type: 'button', id: 'saveIso', class: 'playgo', onclick: function () { doSave('iso', say, barIn); } }, '▶ Save my game to play'),
          h('button', { type: 'button', class: 'ghost', onclick: function () { doSave('bps', say, barIn); } }, 'Save BPS patch (to share)')),
        h('div', { class: 'wizbar' }, barIn), msg,
        h('h4', null, 'What you changed'), items.length ? h('ul', null, items.map(function (t) { return h('li', null, t); })) : h('p', { class: 'note', text: 'Nothing yet, so there is nothing to save. Your game is still the original.' }), patchWhy()),
      h('section', { class: 'card warnbox' }, h('h3', null, 'For your personal use only'), h('p', { class: 'note', text: 'The new ISO is just for you to play. Please don’t share it or upload it anywhere: share the small BPS patch instead.' })),
      shareGuide(),
      h('section', { class: 'card' }, h('h3', null, 'Your settings'), h('p', { class: 'note', text: 'Your edits are kept in this browser between visits. Save them as a file to move them to another computer or keep versions, or keep them here as one of your presets (they show up on Presets, on the PLAY side).' }), S.g ? pvSaveBox(pvState().cur, 'Save as a preset') : null,
        h('div', { class: 'bar' }, h('button', { class: 'ghost', onclick: function () { var j = new TextEncoder().encode(JSON.stringify(S.st, null, 1)); saveFiles(fileBase('ff4-complete-collection-creator') + '-settings.json', [{ name: 'settings.json', data: j }], 'Saved your settings.', true, say); } }, 'Export settings'),
          h('button', { class: 'ghost', onclick: function () { imp.click(); } }, 'Import settings'), imp)));
  }
  function patchWhy() { return h('details', { class: 'fold' }, h('summary', null, 'Why a BPS patch and not IPS?'), h('p', { class: 'note', text: 'A BPS patch holds only your changes, and says “take this part from your own copy” for everything else, so it never carries the game itself. For this 880 MB disc a patch is usually 16 to 20 MB; most of that is the smaller clay pots, which go into every game. IPS can’t do that and can’t handle files this big.' })); }
  function shareGuide() {
    return h('section', { class: 'card' }, h('h3', null, 'How to share your creation'), h('ol', null,
      h('li', null, 'Save the BPS patch.'), h('li', null, 'Share only the patch, never the ISO.'),
      h('li', null, 'Say which game it goes on: ' + GAMEN + ' (US, ULUS10560), an unchanged ISO.'),
      h('li', null, 'Show people how to play it: they open ', h('a', { href: 'https://www.marcrobledo.com/RomPatcher.js/', target: '_blank', rel: 'noopener' }, 'Rom Patcher JS'), ' or ', h('a', { href: 'https://www.romhacking.net/utilities/1040/', target: '_blank', rel: 'noopener' }, 'Floating IPS'), ', pick their own ISO and your patch, and play the result in PPSSPP.'),
      h('li', null, 'Give a shout-out to ' + TOOL + ' so others can make their own.')));
  }

  /* ---------- Home, features, about ---------- */
  var FEATS = [
    ['Maps', 'Original game', 'The rooms were set in stone. Literally.', 'With this tool', 'Repaint any floor in any town, castle or dungeon, and paint the world maps with grass, forest, mountains and sea, drawn from your own copy of the game.', 'maps'],
    ['Walls', 'Original game', 'Cecil walks where Square tells him to.', 'With this tool', 'Block a doorway or open a secret path: click a square to change where people can walk.', 'maps'],
    ['Smaller pots', 'Original game', 'The clay pots are huge, nearly as tall as Cecil.', 'With this tool', 'Every pot in the game is 2/3 size, in its own colors, still standing in the same spot.', 'maps'],
    ['Treasure chests', 'Original game', 'The inn chest always has the same old Tent.', 'With this tool', 'See every chest and hidden item on the map and pick what’s inside: any item, or a pile of gil.', 'maps'],
    ['New people and events', 'Original game', 'Nobody new ever moves to Baron.', 'With this tool', 'Add a brand-new person anywhere, give them their own words, and have them hand over an item (once, if you like). Move, restyle or remove anyone.', 'maps'],
    ['Doors and the world map', 'Original game', 'Every door goes where it always did.', 'With this tool', 'Click a door to jump to where it leads, or send it somewhere new. The Overworld, Underworld and Moon are here too.', 'maps'],
    ['People on the maps', 'Original game', 'You had to walk up to everyone to find out what they say.', 'With this tool', 'See every townsperson and guard standing on the map. Click one to read what they say at each point in the story, and change it right there.', 'maps'],
    ['Weapons, items and magic', 'Original game', 'Excalibur is always 160 attack and only Cecil can hold it.', 'With this tool', 'Rename any weapon, armor, item, spell or battle command. Set prices, attack, defense, MP cost and power, and pick who can equip each piece of gear, shown with the party’s own portraits. Make brand-new weapons or armor and choose what every shop sells.', 'items'],
    ['Text and dialogue', 'Original game', 'The soldier always says the same thing.', 'With this tool', 'Rewrite any of the 25,000+ lines in the game. Hero names update by themselves.', 'text'],
    ['Small patches', 'Original game', 'Sharing a PSP hack meant shipping a huge file.', 'With this tool', 'Your patch holds only what changed: usually 16 to 20 MB, not the 880 MB game.', 'savetab']];
  /* Testing / Debug (admin only): shortcuts for play-testing a build. They still go into the saved game like any other change. */
  function testingView() {
    var bo = h('input', { type: 'checkbox' }); bo.checked = optOn('baronOpen'); bo.addEventListener('change', function () { setOpt('baronOpen', bo.checked); });
    var ci = h('input', { type: 'checkbox' }); ci.checked = optOn('cecilIntro'); ci.addEventListener('change', function () { setOpt('cecilIntro', ci.checked); });
    var fo = h('input', { type: 'checkbox' }); fo.checked = optOn('ff4only'); fo.addEventListener('change', function () { setOpt('ff4only', fo.checked); });
    return h('div', { class: 'stack' }, h('section', { class: 'card' }, h('h3', null, 'Testing / Debug'),
      h('p', { class: 'note', text: 'Shortcuts for play-testing. Only you see this tab. Anything switched ON here is saved into the game like any other change, so switch it OFF before making a build to share.' }),
      h('div', { class: 'opthead' }, h('b', { class: 'optl' }, 'Baron shops open from the start'), swOnOff(optOn('baronOpen'), function (v) { setOpt('baronOpen', v); }, 'Baron shops open from the start')),
      h('p', { class: 'note', text: 'In the original game the weapon and armor shops in Baron town stay locked until Yang hands you the Baron Key. With this on, both doors are already open the first time you walk into town.' }),
      h('div', { class: 'opthead' }, h('b', { class: 'optl' }, 'Final Fantasy IV only (more room for new gear)'), swOnOff(optOn('ff4only'), function (v) { setOpt('ff4only', v); }, 'Final Fantasy IV only')),
      h('p', { class: 'note', text: 'Interlude and The After Years are taken off the start menu; Final Fantasy IV, Gallery Mode, BGM change and Data Install stay. That frees the 170 item numbers The After Years used, so the Weapons and Armor tabs can make up to 172 new pieces of gear instead of 2. New bows and arrows still only fit the original 2 slots.' }),
      h('div', { class: 'opthead' }, h('b', { class: 'optl' }, 'Alternate Cecil intro'), swOnOff(optOn('cecilIntro'), function (v) { setOpt('cecilIntro', v); }, 'Alternate Cecil intro')),
      h('p', { class: 'note', text: 'The two automatic Red Wings fights at the very start. In the original, Cecil throws a Red Fang at the Floating Eyes and a Blue Fang at the Zu. With this on, the Dark Knight uses Darkness in the first fight and cuts the Zu down with a plain Attack in the second, with 100 extra Strength for both fights (back to normal right after). This uses the second new-gear slot.' })));
  }
  var PLAY_FEATS = [['Presets', 'One click sets all the switches: Quality of Life, a level 1 start, Golbez in your party, or everything. Save your own mixes too.', 'phelp'],
    ['Randomizer', 'Roll the treasure, shops, prices, gear, magic, heroes and monsters from a seed, and send friends the code.', 'rnd'],
    ['Faint glow on hidden items', 'A soft light on every square that hides an item, so you can spot them if you look closely.', 'phelp'],
    ['Final Fantasy 2 US Recover Items', 'One Heal item cures every status ailment except KO, like the 1991 Super Nintendo game.', 'phelp'],
    ['Final Fantasy IV only', 'Takes Interlude and The After Years off the start menu, which frees room for more changes.', 'phelp'],
    ['Everyone starts at level 1', 'Every hero joins at level 1 and grows from there.', 'phelp'],
    ['Golbez can be played', 'Bring Golbez into your party as a hero.', 'phelp']];
  function featsView() {
    return h('div', { class: 'stack' }, h('section', { class: 'card' }, h('h3', null, 'New Features / Enhancements'), h('h4', null, 'MAJOR Updates'),
      h('div', { class: 'featgrid' }, FEATS.map(function (f) { return h('div', { class: 'featcard' }, h('b', null, f[0]), h('p', { class: 'note' }, h('b', null, f[1] + ': '), f[2]), h('p', null, h('b', null, f[3] + ': '), f[4]),
        h('button', { type: 'button', class: 'small', onclick: function () { go(f[5]); } }, 'Set it up →')); })), h('h4', null, 'Switch on and play'),
      h('div', { class: 'featgrid' }, PLAY_FEATS.map(function (f) { return h('div', { class: 'featcard' }, h('b', null, f[0]), h('p', null, f[1]), h('button', { type: 'button', class: 'small', onclick: function () { go(f[2]); } }, 'Set it up →')); }))));
  }
  function glowCard() {
    var lv = glowLevel(), row = !lv ? null : h('div', { class: 'bar' }, [[1, 'Very faint'], [2, 'A little easier to see']].map(function (o) {
      return h('button', { type: 'button', class: 'small' + (lv === o[0] ? '' : ' ghost'), 'aria-pressed': lv === o[0] ? 'true' : 'false', onclick: function () { S.st.opts = S.st.opts || {}; if (o[0]) S.st.opts.glow = o[0]; else delete S.st.opts.glow; save(); render(); } }, o[1]); }));
    return h('section', { class: 'card optcard' + (lv ? ' on' : ''), 'data-opt': 'glow' }, h('div', { class: 'opthead' }, h('h3', { style: 'flex:1 1 240px;margin:0' }, 'Faint glow on hidden items'), swOnOff(!!lv, function (v) { S.st.opts = S.st.opts || {}; if (v) S.st.opts.glow = S.glowLast || 1; else { S.glowLast = lv || 1; delete S.st.opts.glow; } save(); render(); }, 'Faint glow on hidden items')),
      h('p', { class: 'note', text: 'A soft light in the middle of every square that hides an item (in a pot, a corner, a wall), so players can spot them if they look closely. It covers the game’s own hidden items and the ones you add with Event. The glow is part of the floor, so it stays after the item is picked up. Hidden items in water are left alone (that water moves). Added to the game when you save.' }), row);
  }
  function aboutView() {
    return h('div', { class: 'stack' },
      h('p', null, 'This is a fan-made tool for education and entertainment only. It is not affiliated with or endorsed by Square Enix. No game files are included: you load your own copy, and it never leaves your browser.'),
      h('p', null, 'It was built with the help of AI. I see AI as a way for fans to understand and celebrate the games they love, not to replace the people who made them. Use it at your own risk and keep a clean copy of your game.'),
      h('h4', null, 'Credits and thanks'),
      h('ul', null, h('li', null, 'Final Fantasy IV: The Complete Collection: Square Enix, 2011.'),
        h('li', null, 'Archive and compression layout: ', h('a', { href: 'https://github.com/marco-calautti/FF4Tools', target: '_blank', rel: 'noopener' }, 'FF4Tools by Marco Calautti'), '.'),
        h('li', null, 'Tested in ', h('a', { href: 'https://www.ppsspp.org/', target: '_blank', rel: 'noopener' }, 'PPSSPP'), '.'),
        h('li', null, 'Patch apps: Rom Patcher JS (Marc Robledo) and Floating IPS (Alcaro). The BPS format: Near (byuu).'),
        h('li', null, 'Fonts: Google Fonts.')),
      h('p', { class: 'note', text: 'If I used your work and missed you here, tell me and I’ll add you.' }));
  }

  

  var HOME_SELF = 'ff4-complete-collection-creator', HOME_GAME = "Final Fantasy IV", HOME_LS = 'ff4cc_cando_tab', HOME_LIVE = null;
  var HOME_GAMES0 = [{ name: 'Dragon Warrior Workshop', sys: 'NES', desc: 'Make your own Dragon Warrior: monsters, items, shops, maps, spells and dialog.', url: 'https://romtoolkit.com/releases/dragon-warrior-workshop/' },
    { name: 'Punch-Out ROM Hack Creator', sys: 'NES', desc: 'Change the boxers, play with a friend, shuffle everything with a Randomizer.', url: 'https://romtoolkit.com/releases/punch-out-builder/' },
    { name: 'Paperboy ROM Hack Creator', sys: 'NES', desc: '2 players at the same time, a new Carnage Mode, a jump button and more.', url: 'https://romtoolkit.com/releases/paperboy-rom-hack-creator/' },
    { name: 'Baseball Stars ROM Hacking', sys: 'NES', desc: 'Edit every team and player, lineups, uniforms and colors, plus a randomizer.', url: 'https://romtoolkit.com/releases/baseball-stars-rom-hacking/' },
    { name: 'Maniac Mansion ROM Hack Creator', sys: 'NES', desc: 'Make your own Maniac Mansion: the kids, the rooms, the words and more.', url: 'https://romtoolkit.com/releases/maniac-mansion-rom-hacking/' },
    { name: 'FF4 Creator Studio', sys: 'SNES', desc: 'Make your own Final Fantasy IV: characters, monsters, maps, story and more.', url: 'https://romtoolkit.com/releases/ff4-creator-studio/' },
    { name: 'Final Fight ROM Hack Creator', sys: 'SNES', desc: 'Play as Guy, 2 players at once, continue where you fell, a randomizer and more.', url: 'https://romtoolkit.com/releases/final-fight-rom-hack-creator/' },
    { name: 'Arcana (SNES) Rom Hacking Tool', sys: 'SNES', desc: 'Make your own Arcana: monsters, equipment, spells, shops, maps and story.', url: 'https://romtoolkit.com/releases/arcana-snes-rom-hacking-tool/' }];
  (function () {   /* the NES / SNES lists fill themselves from the website's tool list, minus this tool */
    try {
      if (!window.fetch) return;
      fetch('https://files.romtoolkit.com/data/catalog.json', { cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (c) {
        if (!c || !Array.isArray(c.releases)) return;
        var known = {}; HOME_GAMES0.forEach(function (g) { if (g.url) known[g.url] = g; });
        var l = c.releases.filter(function (r) { return r && r.slug && !r.hidden && /web tool/i.test(r.type || '') && r.slug !== HOME_SELF; }).map(function (r) {
          var url = 'https://romtoolkit.com/releases/' + r.slug + '/', k = known[url];
          return { name: r.title || (k && k.name) || r.slug, sys: String(r.platform || (k && k.sys) || '').toUpperCase(), desc: (k && k.desc) || r.summary || '', url: url };
        });
        if (!l.length) return; HOME_LIVE = l; if (S.tab === 'home') render();
      }).catch(function () {});
    } catch (e) {}
  })();
  function homeToolList() {
    var g = KIT.cfgGet('games', null); if (Array.isArray(g)) return g;
    var live = HOME_LIVE || (typeof LIVE_GAMES !== 'undefined' && LIVE_GAMES) || null, base = (typeof GAMES0 !== 'undefined' && GAMES0) || HOME_GAMES0;
    return JSON.parse(JSON.stringify((live || base).filter(function (t) { return t && t.url !== 'https://romtoolkit.com/releases/' + HOME_SELF + '/'; })));
  }
  function homeEditRows(key, list, fields, addLabel) {   /* admin only: edit a small list right on Home */
    function store() { KIT.cfgSet(key, list); render(); }
    return h('div', { class: 'homeedit', 'data-kit-ui': '' }, list.map(function (r, i) {
      return h('div', { class: 'homeeditrow' }, fields.map(function (f) {
        var x = h('input', { type: 'text', placeholder: f[1], 'aria-label': f[1] }); x.value = r[f[0]] || '';
        x.addEventListener('change', function () { r[f[0]] = x.value.trim(); store(); }); return x;
      }), h('button', { type: 'button', class: 'ghost small danger', onclick: function () { list.splice(i, 1); store(); } }, 'Remove'));
    }), h('button', { type: 'button', class: 'small', onclick: function () { var o = {}; fields.forEach(function (f) { o[f[0]] = ''; }); list.push(o); store(); } }, addLabel));
  }
  function homeMoreTools() {   /* More tools tab: NES | SNES side by side */
    var ed = KIT.editing && KIT.editing(), games = homeToolList(), gl = games.filter(function (g) { return g && g.name; });
    function tile(g) {
      var u = /^https?:\/\//.test(g.url || '') ? g.url : '';
      return h(u ? 'a' : 'div', { class: 'homegame', href: u || null, target: u ? '_blank' : null, rel: u ? 'noopener' : null },
        h('b', null, g.name), h('span', { class: 'note', text: g.desc || '' }), h('span', { class: 'homego', text: u ? 'Open it →' : 'Coming soon' }));
    }
    function col(title, list, extra) {
      return h('div', { class: 'homecol' }, h('h3', null, title), h('p', { class: 'note', text: 'Each link opens the newest version on RomToolKit.com.' }),
        list.length ? h('div', { class: 'homegames' }, list.map(tile)) : h('p', { class: 'note', text: 'More on the way!' }), extra || null);
    }
    var isSnes = function (g) { return /snes|super/i.test(g.sys || ''); };
    return h('div', { class: 'homecols two' },
      col('More of my NES tools', gl.filter(function (g) { return !isSnes(g); }), ed ? homeEditRows('games', games, [['name', 'Tool name'], ['sys', 'System (NES, SNES…)'], ['url', 'Link (https://…)'], ['desc', 'One line about it']], 'Add a tool') : null),
      col('More of my SNES tools', gl.filter(isSnes)));
  }
  function homeYouTube() {   /* every video about this game, full width; admin adds them right here */
    var ed = KIT.editing && KIT.editing(), yt = KIT.cfgGet('youtube', '') || 'https://www.youtube.com/@romtoolkit', vlist = KIT.cfgGet('vids', null) || [];
    var vids = vlist.filter(function (m) { return m && /^https?:\/\/[^ ]*youtu/.test(m.url || ''); }).concat(KIT.shownList('media').filter(function (m) { return /youtu/.test(m.url); }));
    return h('section', { class: 'card homecol homewide' }, h('h3', null, 'Watch on YouTube'),
      h('p', { class: 'note', text: vids.length ? 'Videos about ' + HOME_GAME + ' and this tool.' : 'Videos made with this tool are on the way. Subscribe so you don’t miss them!' }),
      vids.length ? h('div', { class: 'kitmediagrid' }, vids.map(KIT.mediaTile)) : null,
      ed ? homeEditRows('vids', vlist, [['name', 'Video title'], ['url', 'YouTube link (https://…)']], 'Add a video') : null,
      h('div', { class: 'bar' }, /^https?:\/\//.test(yt) ? h('a', { class: 'btnlink', href: yt, target: '_blank', rel: 'noopener' }, '▶ RomToolKit on YouTube') : null,
        KIT.tabShown('media') ? h('button', { type: 'button', class: 'ghost small', onclick: function () { go('media'); } }, 'All videos →') : null),
      ed ? h('label', { class: 'fl', 'data-kit-ui': '' }, h('span', null, 'YouTube channel link'), (function () { var x = h('input', { type: 'text', placeholder: 'https://www.youtube.com/@…' }); x.value = yt; x.addEventListener('change', function () { KIT.cfgSet('youtube', x.value.trim()); render(); }); return x; })()) : null);
  }
  function homeSupport() {   /* big pictures, no Sites I love */
    var sup = KIT.shownList('support');
    function row(r) { return h('li', null, h('a', { href: r.url, target: '_blank', rel: 'noopener' + (/amazon|ebay/i.test(r.url) ? ' sponsored' : '') }, r.img ? h('img', { src: r.img, alt: '', class: 'homelogo' }) : null, h('b', null, r.name))); }
    return h('section', { class: 'card homecol homewide homesup' }, h('h3', null, 'Support'),
      sup.length ? [h('p', { class: 'note', text: 'Totally optional, always appreciated. Some are affiliate links: they cost you nothing extra.' }), h('ul', { class: 'homelinks' }, sup.map(row))] : null,
      KIT.tabShown('support') ? h('div', { class: 'bar' }, h('button', { type: 'button', class: 'ghost small', onclick: function () { go('support'); } }, 'More about these →')) : null);
  }
  /* "What can I do with it?" is built from the New Features list, so new features land on it by themselves; the admin can
     reword or hide a line and add lines (cfg.x.cando = { ov: { name: text }, hide: { name: 1 }, extra: [text] }) */
  function homeFeatNames() { try { return (FEATS.map(function (f) { return f[0]; })).filter(function (n, i, a) { return n && a.indexOf(n) === i; }); } catch (e) { return []; } }
  function homeTabs() {
    var ed = KIT.editing && KIT.editing(), C = KIT.cfgGet('cando', null) || {};
    C = { ov: C.ov || {}, hide: C.hide || {}, extra: Array.isArray(C.extra) ? C.extra.slice() : [] };
    function store() { KIT.cfgSet('cando', C); render(); }
    var feats = homeFeatNames();
    var cur = 'cando'; try { var lt = localStorage.getItem(HOME_LS); if (lt === 'msg' || lt === 'news' || lt === 'tools') cur = lt; } catch (e) {}
    function pick(t) { try { localStorage.setItem(HOME_LS, t); } catch (e) {} render(); }
    var list;
    if (!ed) {
      var items = feats.filter(function (n) { return !C.hide[n]; }).map(function (n) { return C.ov[n] || n; }).concat(C.extra.filter(Boolean));
      list = items.length ? h('ul', { class: 'cando' }, items.map(function (t) { return h('li', null, t); })) : h('p', { class: 'note', text: 'The list fills in as new features arrive.' });
    } else {
      list = h('div', { class: 'candoedit', 'data-kit-ui': '' },
        h('p', { class: 'note', text: 'Admin: every new feature is added here by itself. Reword a line, hide it, or add your own lines below.' }),
        h('ul', { class: 'cando' }, feats.map(function (n) {
          var x = h('input', { type: 'text', 'aria-label': 'Line for ' + n, placeholder: n }); x.value = C.ov[n] || '';
          x.addEventListener('change', function () { var v = x.value.trim(); if (v && v !== n) C.ov[n] = v; else delete C.ov[n]; store(); });
          return h('li', { class: C.hide[n] ? 'off' : null }, x, h('button', { type: 'button', class: 'ghost small', onclick: function () { if (C.hide[n]) delete C.hide[n]; else C.hide[n] = 1; store(); } }, C.hide[n] ? 'Show' : 'Hide'));
        }).concat(C.extra.map(function (t, i) {
          var x = h('input', { type: 'text', 'aria-label': 'Extra line', placeholder: 'Your own line' }); x.value = t || '';
          x.addEventListener('change', function () { C.extra[i] = x.value.trim(); store(); });
          return h('li', null, x, h('button', { type: 'button', class: 'ghost small danger', onclick: function () { C.extra.splice(i, 1); store(); } }, 'Remove'));
        }))),
        h('div', { class: 'bar' }, h('button', { type: 'button', class: 'small', onclick: function () { C.extra.push(''); store(); } }, 'Add a line')));
    }
    var tabs = [['cando', 'What can I do with it?'], ['news', 'Latest News'], ['tools', 'More tools'], ['msg', 'A message from Nick']];
    function step(d) { var i = 0; tabs.forEach(function (t, k) { if (t[0] === cur) i = k; }); return tabs[(i + d + tabs.length) % tabs.length][0]; }
    return h('section', { class: 'card homesec hometabs' },
      h('div', { class: 'htabs', role: 'tablist', 'aria-label': 'About this tool' }, tabs.map(function (t) {
        return h('button', { type: 'button', class: 'htab', role: 'tab', id: 'htab-' + t[0], 'aria-selected': cur === t[0] ? 'true' : 'false', 'aria-controls': 'hpanel-' + t[0], tabindex: cur === t[0] ? null : '-1', onclick: function () { pick(t[0]); },
          onkeydown: function (e) { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); var nx = step(e.key === 'ArrowRight' ? 1 : -1); pick(nx); setTimeout(function () { var b = document.getElementById('htab-' + nx); if (b) b.focus(); }, 0); } } }, t[1]);
      })),
      h('div', { class: 'tabpanel' + (ed ? ' ed' : ''), role: 'tabpanel', id: 'hpanel-' + cur, 'aria-labelledby': 'htab-' + cur },
        cur === 'cando' ? list : cur === 'news' ? h('div', { class: 'stack' }, KIT.newsView()) : cur === 'tools' ? homeMoreTools() : KIT.aboutView({ noSupport: true })));
  }
  function homePage() {
    var hero = h('section', { class: 'card homehero' },
      h('div', { class: 'herotext' }, h('span', { class: 'wizbell', text: 'THE MOON IS CALLING' }), h('h2', null, 'Make Final Fantasy IV your own'),
        h('p', { class: 'wizlead', text: 'Repaint the maps, move the walls, rewrite what everyone says, then share a patch. No experience needed.' }),
        h('p', { class: 'note', text: 'Make your own version of Final Fantasy IV: The Complete Collection (PSP): change the maps, the walls and what everyone says, then save it to play.' }),
        h('div', { class: 'bar' }, S.g ? null : h('button', { type: 'button', class: 'wiznext', onclick: function () { $('#romfile').click(); } }, 'Load your game →'),
          h('button', { type: 'button', class: 'ghost', onclick: function () { go('feats'); } }, 'See every new feature'))),
      h('div', { class: 'herostats' }, [['950+', 'maps to explore'], ['25,000+', 'lines of text'], ['20 MB', 'or less to share, not 880 MB']].map(function (s) { return h('div', { class: 'herostat' }, h('b', null, s[0]), h('span', null, s[1])); })),
      S.g ? h('p', { class: 'pickline', text: 'Pick PLAY or CREATE above.' }) : null);
    return h('div', { class: 'stack home' }, hero, homeTabs(), homeYouTube(), homeSupport(),
      h('section', { class: 'card homesec' }, h('h3', null, 'Disclaimer and credits'), h('div', { class: 'homebody' }, aboutView())));
  }
  function adminOverview() { return null; }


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
  var KSIGN = ('P' + '0.16.1' + '        ').slice(0, 8), _ap = FF4POTS.apply, _en = FF4TITLE.encode;
  function sign(words, list) { return hexOf(HOST.hash(1, HOST.utf8(words + ' ' + list.map(function (b) { return hexOf(HOST.hash(1, b)); }).join(' ')))); }
  FF4POTS.apply = function (c, d) { if (!KEPT.on) return _ap(c, d); var K = kept(), k = sign('pots ' + c, [d]); if (K[k] && HOST.patch(d, K[k])) return 1; var was = d.slice(), n = _ap(c, d); K[k] = HOST.diff(was, d); KEPT.neu = true; return n; };
  FF4TITLE.encode = function (od, e, rgba) { if (!KEPT.on) return _en(od, e, rgba); var K = kept(), k = sign('picture', [od.subarray(e.off, e.off + e.size), new Uint8Array(rgba.buffer, rgba.byteOffset, rgba.byteLength)]); if (K[k]) return K[k].slice(); var r = _en(od, e, rgba); if (r && r.length) { K[k] = r.slice(); KEPT.neu = true; } return r; };
  return { S: S, version: '0.16.1', open: openGame, build: buildReps, fresh: fresh, mergeState: mergeState, tidy: tidyCuts, dropPlaces: dropPlaces, norm: pvNorm, view: viewFor, warm: warmUp,
    areas: areas, mapIndex: mapIndex, worldPics: function () { return wPics(); }, changeItems: changeItems, changeCount: changeCount, fileBase: fileBase, optOn: optOn, setOpt: setOpt, glow: glowLevel, hero: heroSt, face: heroFace, place: placeOf, heroName: charName,
    rows: pvRows, presets: pvSuggested, match: pvMatch, needsRoom: pvNeedsRoom, tool: TOOL,
    rz: { now: rz, on: rzOn, levels: RZ_LVLS, lvlName: rzLvlName, parts: rzParts, suggested: rzSuggested, match: rzMatch, seed: rzNewSeed, clean: rzCleanSeed, code: rzCode, read: rzParse, ready: rzReady, ctx: rzCtx, rolled: rzRolled, mine: rzCustom, keep: rzStoreCustom, PARTS: FF4RZ.PARTS } };
})(WEB, WEB.document, WEB.localStorage, { play: function () {} }, {}, undefined, WEB.performance, WEB.URL, WEB.Blob, WEB.Image, WEB.FileReader, WEB.setTimeout, WEB.clearTimeout, WEB.setInterval, WEB.clearInterval, WEB.ImageData, WEB.console, 1200, 768);
