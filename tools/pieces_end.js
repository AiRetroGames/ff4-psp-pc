  /* ---------- the same finder done by the PC program itself (src/pieces.cpp); tests/pieces.js checks that every value is the same ---------- */
  function scanFast(R) {
    var i, N = R.w * R.h, at = new Int32Array(1024).fill(-1), fr = new Int32Array(1024), op = new Uint8Array(1024), pics = [], bl = new Uint8Array(N), dr = new Uint8Array(N), KIND = ['', 'part', 'full'];
    if (!R.freq || !R.open || R.dbg || R.edbg) return scan(R);
    function want(v) { if (v && at[v] < 0) { var p = R.px(v); if (p) { at[v] = pics.length; pics.push(p); } } }
    Object.keys(R.freq).forEach(function (v) { fr[v] = R.freq[v]; want(+v); }); Object.keys(R.open).forEach(function (v) { op[v] = R.open[v] ? 1 : 0; });
    for (i = 0; i < N; i++) { want(R.L0[i]); want(R.L1[i]); bl[i] = R.blocked(i) ? 1 : 0; dr[i] = R.door(i) ? 1 : 0; }
    var all = new Uint8Array(pics.length * 4096 + 1); pics.forEach(function (p, k) { all.set(p, k * 4096); });
    var o = H.scan(R.w, R.h, Uint16Array.from(R.L0), Uint16Array.from(R.L1), at, fr, all, op, bl, dr); if (!o) return scan(R);
    var w4 = function (b) { return new Int32Array(b.buffer, b.byteOffset, b.length >> 2); }, c5 = w4(o[5]), comps = [null];
    for (i = 1; i * 5 < c5.length; i++) comps.push({ id: i, n: c5[i * 5], x0: c5[i * 5 + 1], y0: c5[i * 5 + 2], x1: c5[i * 5 + 3], y1: c5[i * 5 + 4] });
    return { w: R.w, h: R.h, F: o[0], lab: w4(o[3]), comps: comps, kind: Array.prototype.map.call(o[1], function (k) { return KIND[k]; }), bg: w4(o[4]), reach: o[2] };
  }
