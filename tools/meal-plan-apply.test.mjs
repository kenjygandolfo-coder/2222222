/* Tests the REAL mpApplyTo / mpWeek / mpPush sliced out of index.html. */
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
}
const MEALS = ['Breakfast', 'Lunch', 'Dinner', 'Snack'], MPD = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const pad = n => String(n).padStart(2, '0');
const fmt = x => x.getFullYear() + '-' + pad(x.getMonth() + 1) + '-' + pad(x.getDate());
let S, T = '2026-01-07'; // Wednesday
const today = () => T;
const { mpPush, mpApplyTo, mpWeek } = new Function('S', 'MEALS', 'MPD', 'fmt', 'today',
  fn('mpPush') + fn('mpApplyTo') + fn('mpWeek') + 'return{mpPush,mpApplyTo,mpWeek}')(
  new Proxy({}, { get: (_, k) => S[k], set: (_, k, v) => (S[k] = v, true), has: (_, k) => k in S }), MEALS, MPD, fmt, today);
// S is passed as a proxy so reassigning the test state works
const fresh = () => (S = { foods: [{ id: 1, name: 'Rice' }, { id: 2, name: 'Egg' }, { id: 3, name: 'Gone', del: 1 }], log: {}, rec: [], skip: {}, wfin: {},
  mplan: [{ i: 1, q: 150, m: 'Lunch' }, { i: 2, q: 2 }, { i: 3, q: 1 }, { i: 9, q: 1 }] });

assert.deepEqual(mpWeek(), ['2026-01-05', '2026-01-06', '2026-01-07', '2026-01-08', '2026-01-09', '2026-01-10', '2026-01-11'], 'Mon..Sun');
T = '2026-01-11'; assert.equal(mpWeek()[0], '2026-01-05', 'Sunday belongs to the week that started Monday'); T = '2026-01-07';

fresh();
let r = mpApplyTo(['2026-01-07'], true);
assert.deepEqual([r.added, r.had, r.missing, r.ok], [1, 0, 2, 2]);
assert.deepEqual(S.log['2026-01-07'], [{ i: 1, q: 150, m: 'Lunch', pl: 1 }, { i: 2, q: 2, m: 'Breakfast', pl: 1 }]);
assert.deepEqual(S.rec, [2, 1]);

fresh();
r = mpApplyTo(['2026-01-08', '2026-01-09'], false);
assert.equal(r.added, 2); assert.equal(S.log['2026-01-08'].length, 2); assert.equal(S.log['2026-01-09'].length, 2);

fresh(); S.log['2026-01-08'] = [{ i: 2, q: 1, m: 'Snack' }];
r = mpApplyTo(['2026-01-08', '2026-01-09'], false);
assert.deepEqual([r.added, r.had], [1, 1], 'day with entries skipped');
assert.equal(S.log['2026-01-08'].length, 1);

fresh(); S.log['2026-01-07'] = [{ i: 2, q: 1, m: 'Snack' }];
r = mpApplyTo(['2026-01-07'], true);
assert.equal(S.log['2026-01-07'].length, 3, 'force adds on top of existing entries');

fresh(); S.skip['2026-01-09'] = 1; S.wfin['2026-01-09'] = 'x';
r = mpApplyTo(['2026-01-09'], false);
assert.equal(r.reopened, 1); assert.equal(S.skip['2026-01-09'], undefined); assert.equal(S.wfin['2026-01-09'], undefined);

fresh(); S.mplan = [{ i: 3, q: 1 }];
r = mpApplyTo(['2026-01-07'], true);
assert.equal(r.ok, 0); assert.equal(r.added, 0); assert.equal(S.log['2026-01-07'], undefined, 'nothing logged without valid foods');

fresh(); S.mplan = [];
assert.equal(mpApplyTo(['2026-01-07'], true).ok, 0);
console.log('meal-plan-apply ok');

// mppRead: amounts edited in the popup draft (never the saved plan)
const { mppRead } = new Function(fn('mppRead') + 'return{mppRead}')();
{
  const saved = [{ i: 1, q: 150 }, { i: 2, q: 2 }], draft = JSON.parse(JSON.stringify(saved));
  assert.equal(mppRead(draft, ['200', '3']), 0);
  assert.deepEqual(draft.map(e => e.q), [200, 3]);
  assert.deepEqual(saved.map(e => e.q), [150, 2], 'saved plan untouched until Apply (Cancel discards the draft)');
  assert.equal(mppRead(draft, ['0', '']), 1, '0 and empty are invalid');
  assert.deepEqual(draft.map(e => e.q), [200, 3], 'invalid amounts keep the previous value');
}
console.log('meal-plan-apply popup draft tests passed');
