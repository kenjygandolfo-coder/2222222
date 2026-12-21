/* Dev-only test of the "Pending today" card logic. Pulls the REAL functions out of index.html.
   Run: node tools/pending-card.test.mjs */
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
const S = { bkEvery: undefined };
const { remCfg, remMigrate, remRows, remSkipNote, bkEvery } = new Function('S',
  ['modOn', 'todayVis', 'supMigrate', 'supSummary', 'remCfg', 'remMin', 'remMigrate', 'remRows', 'remSkipNote', 'bkEvery'].map(fn).join('\n') +
  '\nreturn{remCfg,remMigrate,remRows,remSkipNote,bkEvery}')(S);

const T = '2026-11-20', Y = '2026-11-19', hm = (h, m = 0) => h * 60 + m;
const keys = r => r.map(x => x.k);
const base = { done: 1, rem: { w: 1, s: 1, c: 0, st: 0, m: 1, p: 1 }, firstDay: '2026-01-01' };
const ctx = { steps: 0, stepMin: 8000, mdue: false, pay: [] };

/* morning window */
assert.deepEqual(keys(remRows(base, T, hm(8), ctx)), ['w', 's']);
/* weigh-in and sleep stay pending all day until done */
assert.deepEqual(keys(remRows(base, T, hm(11), ctx)), ['w', 's']);
assert.deepEqual(keys(remRows({ ...base, rem: { ...base.rem, c: 1 } }, T, hm(15), ctx)), ['w', 's', 'c']);
assert.deepEqual(keys(remRows({ ...base, wt: { [T]: 70 } }, T, hm(8), ctx)), ['s']);
assert.deepEqual(keys(remRows({ ...base, slp: { [T]: 7 } }, T, hm(8), ctx)), ['w']);
assert.deepEqual(keys(remRows({ ...base, rem: { ...base.rem, morningEnd: '13:00' } }, T, hm(12), ctx)), ['w', 's']);

/* creatine off by default, on only from creFrom */
assert.equal(remCfg({}).c, 0);
assert.equal(remCfg({}).st, 0);
assert.deepEqual(keys(remRows({ ...base, rem: { c: 1, w: 0, s: 0 } }, T, hm(7), ctx)), []);
assert.deepEqual(keys(remRows({ ...base, rem: { c: 1, w: 0, s: 0 } }, T, hm(8, 30), ctx)), ['c']);
assert.deepEqual(keys(remRows({ ...base, rem: { c: 1, w: 0, s: 0 }, cre: { [T]: 1 } }, T, hm(15), ctx)), []);
assert.deepEqual(keys(remRows({ ...base, rem: { c: 1, w: 0, s: 0, creFrom: '20:00' } }, T, hm(15), ctx)), []);

/* steps off by default, on shows until goal */
assert.deepEqual(keys(remRows({ ...base, rem: { w: 0, s: 0 } }, T, hm(15), ctx)), []);
assert.deepEqual(keys(remRows({ ...base, rem: { st: 1, w: 0, s: 0 } }, T, hm(15), ctx)), ['st']);
assert.deepEqual(keys(remRows({ ...base, rem: { st: 1, w: 0, s: 0 } }, T, hm(15), { ...ctx, steps: 8000 })), []);

/* measurements: never the first day */
const mc = { ...ctx, mdue: true };
assert.deepEqual(keys(remRows({ ...base, rem: { ...base.rem, w: 0, s: 0 } }, T, hm(15), mc)), ['m']);
assert.deepEqual(keys(remRows({ ...base, rem: { ...base.rem, w: 0, s: 0 }, firstDay: T }, T, hm(15), mc)), []);
assert.deepEqual(keys(remRows({ ...base, rem: { ...base.rem, w: 0, s: 0 }, firstDay: Y }, T, hm(15), mc)), ['m']);

/* payments carry date and amount */
const pc = { ...ctx, pay: [{ id: 3, date: '2026-11-22', name: 'Visa', dlb: 'Sun, 22 Nov', amt: '$120.00' }] };
const pr = remRows({ ...base, rem: { ...base.rem, w: 0, s: 0 } }, T, hm(15), pc);
assert.equal(pr.length, 1);
assert.equal(pr[0].g, 'p');
assert.ok(pr[0].detail.includes('Sun, 22 Nov') && pr[0].detail.includes('$120.00'));
assert.deepEqual(keys(remRows({ ...base, rem: { ...base.rem, p: 0, w: 0, s: 0 } }, T, hm(15), pc)), []);

/* Not today hides a row for that day only */
const hid = { ...base, _tod: { [T]: { w: true } } };
assert.deepEqual(keys(remRows(hid, T, hm(8), ctx)), ['s']);
assert.deepEqual(keys(remRows({ ...hid, _tod: { [Y]: { w: true } } }, T, hm(8), ctx)), ['w', 's']);
assert.deepEqual(keys(remRows({ ...base, rem: { ...base.rem, w: 0, s: 0 }, _tod: { [T]: { [pr[0].k]: true } } }, T, hm(15), pc)), []);

/* migration */
const fresh = remMigrate({}, T);
assert.equal(remCfg(fresh).c, 0);
assert.equal(remCfg(fresh).st, 0);
assert.equal(fresh.firstDay, T);
const old = remMigrate({ done: 1, cre: { [Y]: 1 }, stp: { [Y]: 5000 }, ms: { [Y]: {} } }, T);
assert.equal(remCfg(old).c, 1);
assert.equal(remCfg(old).st, 1);
assert.equal(remCfg(old).w, 1);
assert.notEqual(old.firstDay, T);
const old2 = remMigrate({ done: 1, cre: {}, stp: {} }, T);
assert.equal(remCfg(old2).c, 0);
assert.equal(remCfg(old2).st, 0);
const kept = remMigrate({ rem: { c: 0, w: 0 }, firstDay: '2026-02-02' }, T);
assert.equal(remCfg(kept).w, 0);
assert.equal(kept.firstDay, '2026-02-02');
/* bkFirst is initialised once so the backup notice works for users who never exported */
assert.equal(fresh.bkFirst, T);
assert.equal(kept.bkFirst, T);
assert.equal(remMigrate({ bkFirst: '2026-03-03' }, T).bkFirst, '2026-03-03');
/* finishing onboarding restarts firstDay so measurement rows skip the real first day */
/* The last onboarding step calls obEnd(), which is what restarts firstDay (forma-v150 replaced the old `if(oi==7)` anchor: the last step now depends on the chosen modules). */
const srcI = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
assert.ok(/function obEnd\(\)\{[^]*?S\.done=1;S\.firstDay=today\(\);/.test(srcI) && srcI.includes('if(oi==sq[sq.length-1])return obEnd()'));

/* consecutive Not today: ask once at the third, never again; Done resets */
const days = ['2026-11-18', '2026-11-19', '2026-11-20'];
let rem = { askAfter: 3, skips: {}, asked: {} };
const step = (d) => { const n = remSkipNote(rem, 'c', d); rem.skips.c = { n: n.n, last: n.last }; if (n.ask) rem.asked.c = true; return n; };
assert.equal(step(days[0]).ask, false);
assert.equal(step(days[1]).ask, false);
const third = step(days[2]);
assert.equal(third.n, 3);
assert.equal(third.ask, true);
assert.equal(step('2026-11-21').ask, false);
assert.equal(step('2026-11-22').ask, false);
/* a gap resets */
rem = { askAfter: 3, skips: {}, asked: {} };
step('2026-11-10'); step('2026-11-11');
assert.equal(step('2026-11-13').n, 1);
/* tapping twice on the same day does not count twice */
rem = { askAfter: 3, skips: {}, asked: {} };
step('2026-11-10'); assert.equal(step('2026-11-10').n, 1);
/* Done resets */
rem = { askAfter: 3, skips: {}, asked: {} };
step(days[0]); step(days[1]);
rem.skips.c = { n: 0, last: '' };
assert.equal(step(days[2]).n, 1);

/* backup default is 14 days, saved values are kept */
S.bkEvery = undefined; assert.equal(bkEvery(), 14);
S.bkEvery = null; assert.equal(bkEvery(), 14);
S.bkEvery = 7; assert.equal(bkEvery(), 7);
S.bkEvery = 30; assert.equal(bkEvery(), 30);
S.bkEvery = 0; assert.equal(bkEvery(), 0);

console.log('PASS pending-card');
