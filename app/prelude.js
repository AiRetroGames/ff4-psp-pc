/* what the FF4 PSP Creator's code expects from a browser, made from what the program has */
var self = globalThis;
function atob(s) { var u = H.atob(s), o = ''; for (var i = 0; i < u.length; i += 8192) o += String.fromCharCode.apply(null, u.subarray(i, i + 8192)); return o; }
function btoa(s) { var u = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return H.btoa(u); }
function TextEncoder() {} TextEncoder.prototype.encode = function (s) { return H.utf8(s); };
function TextDecoder() {} TextDecoder.prototype.decode = function (b) { return H.fromUtf8(b instanceof ArrayBuffer ? new Uint8Array(b) : b); };
/* the disc's program file is locked: SHA and AES as a browser has them */
var crypto = (function () {
  function u8(b) { return b instanceof ArrayBuffer ? new Uint8Array(b) : b; }
  function ab(u) { return u.buffer.slice(u.byteOffset, u.byteOffset + u.byteLength); }
  return { subtle: {
    digest: function (n, b) { return Promise.resolve(ab(H.hash(n === 'SHA-1' ? 1 : 256, u8(b)))); }, importKey: function (f, k) { return Promise.resolve(u8(k).slice()); },
    encrypt: function (a, k, d) { d = u8(d); var p = 16 - d.length % 16, x = new Uint8Array(d.length + p); x.set(d); x.fill(p, d.length); return Promise.resolve(ab(H.aes(true, k, u8(a.iv), x))); },
    decrypt: function (a, k, d) { var x = H.aes(false, k, u8(a.iv), u8(d)), p = x ? x[x.length - 1] : 0; if (!p || p > 16) return Promise.reject(new Error('locked')); return Promise.resolve(ab(x.subarray(0, x.length - p))); } } };
})();

Math.pow = function (a, b) { return H.pow(+a, +b); }; Math.exp = function (a) { return H.exp(+a); }; Math.log = function (a) { return H.ln(+a); };

var HOST = H;   /* the tool has an H of its own */
