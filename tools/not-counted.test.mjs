/* Dev-only test for "I did not count calories" (estimate popup). Pulls the REAL functions out of
   index.html. Run: `node tools/not-counted.test.mjs`; non-zero exit on failure. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
const src = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
function fn(name) {
  const i = src.indexOf('\nfunction ' + name + '(');
  if (i < 0) throw new Error('function not found: ' + name);
  let d = 0;
  for (let k = src.indexOf('{', i); k < src.length; k++) {
    if (src[k] === '{') d++;
    else if (src[k] === '}' && --d === 0) return src.slice(i + 1, k + 1);
  }
  throw new Error('unbalanced: ' + name);
}
function line(re) { const m = src.match(re); if (!m) throw new Error('not found: ' + re); return m[0]; }
const code = [fn('tot'), fn('skipEst'), fn('skipNote'), line(/^const skipShow=.*$/m), line(/^const finOn=.*$/m),
  'const n0=v=>Math.round(v).toLocaleString("en-US");'].join('\n');
const mk = new Function('S', code + '\nreturn{tot,skipEst,skipNote,skipShow,finOn}');
const goal = { k: 2000, p: 150, c: 200, f: 55 }; // 600+800+495 = 1895 ~ fine
const S = { log: {}, foods: [{ id: 1, b: 'u', k: 500, p: 30, c: 50, f: 10 }], skip: {}, wfin: {} };
const h = mk(S);

// estimate -> stored skip with derived macros (carbs take the difference)
let e = h.skipEst(goal, 2400);
assert.deepEqual(e, { k: 2400, p: 150, c: Math.round((2400 - 600 - 495) / 4), f: 55, est: 1 });
assert.equal(h.skipEst(goal, '2,400'), null);
assert.equal(h.skipEst(goal, 0), null);
assert.equal(h.skipEst(goal, 'abc'), null);
assert.equal(h.skipEst(goal, 99999), null);
// very low estimate: scale all macros so none goes negative
e = h.skipEst(goal, 800);
assert.ok(e.c >= 0 && e.p < 150 && e.k === 800 && e.est === 1);

// day total uses the estimate, with or without logged meals
S.skip['2026-01-05'] = h.skipEst(goal, 2400);
assert.equal(h.tot('2026-01-05').k, 2400);
S.log['2026-01-05'] = [{ i: 1, q: 2 }];
assert.equal(h.tot('2026-01-05').k, 2400, 'estimate is the whole total, meals do not add');
// old-format skip (no est): target when nothing logged, real meals when logged
S.skip['2026-01-06'] = { k: 2000, p: 150, c: 200, f: 55 };
assert.equal(h.tot('2026-01-06').k, 2000);
S.log['2026-01-06'] = [{ i: 1, q: 2 }];
assert.equal(h.tot('2026-01-06').k, 1000);
// reopen clears -> back to logged meals
delete S.skip['2026-01-05'];
assert.equal(h.tot('2026-01-05').k, 1000);

// note text
assert.equal(h.skipNote(h.skipEst(goal, 2400)), 'Not counted \u00b7 estimated 2,400 kcal');
assert.equal(h.skipNote({ k: 1, p: 1, c: 1, f: 1 }), 'Calories not counted, closed at target');
assert.equal(h.skipNote(undefined), '');

// visibility: open day shows the button, closed day does not
assert.equal(h.skipShow('2026-02-01'), true);
S.wfin['2026-02-01'] = { k: 1 };
assert.equal(h.skipShow('2026-02-01'), false);

// source wiring: the button is under Finish day and in auto mode, and the weekly balance reads tot()
assert.match(src, /if\(S\.auto\)return`<div class="bt-wk">\$\{skb\}<\/div>`/);
assert.match(src, /if\(\(S\.log\[x\]\|\|\[\]\)\.length\|\|\(S\.skip\|\|\{\}\)\[x\]\)addDay\(u,tot\(x\),base\)/);
console.log('not-counted: ok');
