/* setups the web tool and the PC program both build (tests/web.js, tests/same.js) */
var STATES = (function () { var all = {}; ['chests', 'shops', 'prices', 'gear', 'mp', 'magic', 'heroes', 'mons', 'loot', 'who'].forEach(function (k) { all[k] = true; });
  return {
  text: { v: 1, text: { 2704: 'Hello from the test.' } },
  allopts: { v: 1, opts: { ff4only: true, baronOpen: true, cecilIntro: true, ff2heal: true, glow: 2 }, hero: { lv1: true, golbez: true, golbezJoin: true } },
  glow: { v: 1, opts: { glow: 1 } }, heal: { v: 1, opts: { ff2heal: true } }, lv1: { v: 1, opts: { ff4only: true }, hero: { lv1: true } },
  edits: { v: 1, text: { 2704: 'Hello.', 3500: 'Test Blade' }, item: { 1: { price: 77 } }, spell: { 1: { mp: 9 } }, hero: { start: { 0: { lv: 12, hp: 500 } }, cmd: {}, grow: {}, learn: {} }, opts: { ff4only: true } },
  mild: { v: 1, rz: { on: true, lvl: '1', o: { chests: true, shops: true }, seed: 'K4QZ8A' } },
  wild: { v: 1, rz: { on: true, lvl: '3', o: all, seed: 'TESTSEED1' } },
  chaosall: { v: 1, opts: { ff4only: true, ff2heal: true, glow: 1 }, hero: { lv1: true, golbez: true, golbezJoin: true }, rz: { on: true, lvl: '4', o: all, seed: 'CHAOS42' } }
  }; })();
if (typeof module !== 'undefined') module.exports = STATES;
