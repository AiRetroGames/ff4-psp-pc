/* The cover on the start pages: the player's own cover.png or cover.jpg, else the title picture out of their own game file in a box, else a drawing of our own.
   Nothing of the game is kept: it is drawn new each time. */
var COV = { shape: 1.375 };
function covSet(cv) { COV.shape = cv.height / cv.width; H.tex('cover', cv.width, cv.height, cv._d, true); }
function covNew(w, h) { var cv = WEB.document.createElement('canvas'); cv.width = w; cv.height = h; return cv; }
function covPaper(c) { for (var y = 0; y < 660; y++) { var k = Math.max(0, (y - 330) / 330); c.fillStyle = 'rgb(' + Math.round(255 - 85 * k) + ',' + Math.round(255 - 85 * k) + ',' + Math.round(255 - 39 * k) + ')'; c.fillRect(0, y, 480, 1); } }
function covBox(c) {   /* the box: its back at the left, a band with the name below, a thin edge */
  c.fillStyle = '#23265c'; c.fillRect(0, 596, 480, 64); c.fillStyle = '#7b5bb0'; c.fillRect(0, 592, 480, 4); c.fillStyle = '#ffffff'; c.font = 'bold 27px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('The Complete Collection', 247, 628);
  c.fillStyle = '#23265c'; c.fillRect(0, 0, 14, 660); c.fillStyle = '#4b4f9c'; c.fillRect(14, 0, 2, 660); c.strokeStyle = '#15173a'; c.lineWidth = 2; c.strokeRect(1, 1, 478, 658);
}
function covOwn(name) {
  var b = H.read(name), p = b && H.picture(b); if (!p) return false; var a = covNew(p.w, p.h); a.getContext('2d').putImageData({ data: p.data, width: p.w, height: p.h }, 0, 0);
  var w = Math.min(480, p.w), h = Math.max(1, Math.round(w * p.h / p.w)), cv = covNew(w, h); cv.getContext('2d').drawImage(a, 0, 0, w, h); covSet(cv); return true;
}
function poly(c, col, P) { c.fillStyle = col; c.beginPath(); P.forEach(function (p, i) { if (i) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); }); c.closePath(); c.fill(); }
function coverStart() {
  COV.own = covOwn('cover.png') || covOwn('cover.jpg'); if (COV.own) return; var cv = covNew(480, 660), c = cv.getContext('2d'); covPaper(c);
  poly(c, '#5a63c4', [[247, 190], [172, 300], [247, 330]]); poly(c, '#8f86dc', [[247, 190], [322, 300], [247, 330]]); poly(c, '#3c3f94', [[172, 300], [247, 330], [247, 540]]); poly(c, '#7b5bb0', [[322, 300], [247, 330], [247, 540]]); poly(c, '#c9c6f4', [[247, 190], [222, 300], [247, 330]]);
  c.fillStyle = '#1a1a20'; c.font = 'bold 44px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('Final Fantasy IV', 247, 100); c.fillStyle = '#23265c'; c.fillRect(60, 136, 374, 4); covBox(c); covSet(cv);
}
/* pictures out of the player's disc file: the title for the cover, the portraits for the strip */
function artLoad() {
  function sheet(d) { var o = {}; FF4.entries(d).forEach(function (e) { o[e.name.toLowerCase()] = e; }); return function (n) { var e = o[n], p = e && FF4.pic(d, e.off, e.size); if (!p) return null; var cv = covNew(p.w, p.h); cv.getContext('2d').putImageData({ data: p.rgba, width: p.w, height: p.h }, 0, 0); return cv; }; }
  FF4.file(S.g, 'data/menu/menu_common_4.lzs').then(function (d) { var get = sheet(d); for (var i = 0; i < 18; i++) { var f = get('face_4_' + ('0' + i).slice(-2) + '.tm2'); if (f) H.racePic('f' + i, f.width, f.height, f._d); } }).catch(function (e) { H.log('portraits: ' + e.message); });
  if (!COV.own) FF4.file(S.g, FF4TITLE.FILE).then(function (d) {
    var get = sheet(d), back = get('titleffiv_bg.tm2'), logo = get('titleffiv_rogo_en.tm2'); if (!back || !logo) return; var cv = covNew(480, 660), c = cv.getContext('2d');
    c.fillStyle = '#ffffff'; c.fillRect(0, 0, 480, 660); c.drawImage(back, 200, 0, 280, 272, 14, 158, 466, 453); c.drawImage(logo, 46, 20, 388, 148, 26, 26, 442, 169); covBox(c); covSet(cv); }).catch(function (e) { H.log('cover: ' + e.message); });
}
function coverWidth() { return ui.avail()[0] < 700 ? 150 : 250; }
function coverView(w) { ui.image('cover', w, w * Math.min(1.6, COV.shape)); }
function bigName(cw) { ui.big('Final Fantasy IV', cw < 200 ? 32 : 46); ui.big('The Complete Collection', cw < 200 ? 18 : 24, '#b9b4f0'); ui.space(10); }
