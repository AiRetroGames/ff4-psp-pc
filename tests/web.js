// what the web tool makes: node web.js <out folder> <state name or file.json> ...   (the page in Chrome, hidden; the disc is only read)
const T = (process.env.FF4_GAME || '.') + '/', { chromium } = require(T + '_workdata/short1220/pw/node_modules/playwright'), http = require('http'), fs = require('fs'), path = require('path');
const ISO = T + 'Final Fantasy IV - The Complete Collection (USA) (En,Ja,Fr).iso', page = path.join(__dirname, '../tooldata/live.html'), ST = require('./states.js'), out = process.argv[2];
const srv = http.createServer((q, r) => { r.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); r.end(fs.readFileSync(page)); }).listen(0);
(async () => {
  const b = await chromium.launch({ channel: 'chrome', args: ['--disable-accelerated-2d-canvas'] }), names = process.argv.slice(3);
  const one = async n => {
    const st = ST[n] || JSON.parse(fs.readFileSync(n)), name = path.basename(n, '.json'), c = await b.newContext(), p = await c.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.addInitScript(j => { try { indexedDB.open = () => { throw 0; }; localStorage.setItem('ff4cc_side', 'create'); localStorage.setItem('ff4cc_state_v1', j); localStorage.setItem('rtk_sp_ff4psp_create', j); } catch (e) {} }, JSON.stringify(st));
    await p.goto('http://localhost:' + srv.address().port + '/');
    await p.evaluate(w => { window.__want = w; window.__out = null; const obr = FF4.buildReplacements; FF4.buildReplacements = (g, c) => { const s = {}; Object.keys(c).sort().forEach(k => s[k] = c[k]); return obr(g, s); };
      const hx = async by => [...new Uint8Array(await crypto.subtle.digest('SHA-256', by))].slice(0, 8).map(x => x.toString(16).padStart(2, '0')).join('');
      const obps = FF4.buildBps; FF4.buildBps = async (g, reps, m, f) => { const L = []; for (const r of reps) L.push([r.path || '', r.at, r.bytes.length, await hx(r.bytes)].join(':')); const q = await obps(g, reps, m, f); if (window.__want) window.__raw = reps.filter(r => r.path === 'data/title.lzs' || /PAC1/.test(r.path || '')).map(r => [r.path, r.at, Array.from(r.bytes.length > 2e6 ? r.bytes : r.bytes)].slice(0, 3)).map(x => [x[0], x[1], btoa(Array.from(x[2], v => String.fromCharCode(v)).join(''))]); window.__out = { reps: L, size: reps.size || 0, bps: q.bytes.length + ':' + await hx(q.bytes) }; return { bytes: new Uint8Array(4) }; }; }, !!process.env.RAW);
    await p.setInputFiles('#romfile', ISO); await p.waitForFunction(() => document.querySelector('#romChip').textContent === 'Game recognized', null, { timeout: 60000 }); await p.waitForTimeout(1500);
    const t = Date.now(); await p.evaluate(() => document.querySelector('#dlBps').click());
    await p.waitForFunction(() => window.__out || /bad/.test(document.querySelector('#topMsg').className), null, { timeout: 200000 }).catch(() => {});
    const r = await p.evaluate(() => [window.__out, document.querySelector('#topMsg').textContent]); fs.writeFileSync(path.join(out, 'web-' + name + '.json'), JSON.stringify(r[0] || { msg: r[1] }));
    if (process.env.RAW) for (const x of await p.evaluate(() => window.__raw || [])) fs.writeFileSync(path.join(out, 'raw-web-' + name + '-' + x[1] + '.bin'), Buffer.from(x[2], 'base64')); console.log(name, r[0] ? r[0].reps.length + ' parts, patch ' + r[0].bps : 'NO BUILD ' + r[1], ((Date.now() - t) / 1000).toFixed(1) + 's', errs.join(' | ')); await c.close(); };
  while (names.length) await Promise.all(names.splice(0, 3).map(one));
  await b.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
