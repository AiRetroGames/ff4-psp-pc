  /* ---------- from here on: the same work done by the PC program itself, because it is slow in a script (src/fast.cpp). Functions of the same name above are replaced by these; tests/same.js checks that every byte is the same ---------- */
  function lzssDecode(src) { return H.unpack(src); }
  function lzssResync(orig, od, nd) { return H.repack(orig, od, nd); }
  function crcUpd(c, b) { return H.crc(c, b); }
  function tim2(c, o) { return H.tim2(c, o); }
  function drawMap(m, banks, cs) { cs = cs || CELL; return { w: m.w * cs, h: m.h * cs, rgba: H.map(m.w, m.h, cs, Uint16Array.from(m.pl[0]), Uint16Array.from(m.pl[1]), [0, 1, 2, 3].map(function (i) { return banks[i] || null; })) }; }
