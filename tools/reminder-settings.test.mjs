/* Dev-only test of reminder settings helpers and the backup notice. Run: node tools/reminder-settings.test.mjs */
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
const { remCfg, remSet, remTime, bkNotice, remTypes, remMigrate } = new Function(
  ['remCfg', 'remSet', 'remTime', 'bkdue', 'bkNotice', 'remTypes', 'remMigrate'].map(fn).join('\n') +
  '\nreturn{remCfg,remSet,remTime,bkNotice,remTypes,remMigrate}')();

assert.deepEqual(remTypes().map(x => x[0]), ['w', 's', 'c', 'st', 'm', 'p', 'b']);
/* new users: creatine and steps off */
assert.equal(remCfg({}).c, 0); assert.equal(remCfg({}).st, 0);
/* toggling on clears asked/skips, off keeps them */
const s = { rem: { c: 0, asked: { c: true, w: true }, skips: { c: { n: 3 }, w: { n: 1 } } } };
remSet(s, 'c', true);
assert.equal(s.rem.c, 1); assert.equal(s.rem.asked.c, undefined); assert.equal(s.rem.skips.c, undefined);
assert.equal(s.rem.asked.w, true);
remSet(s, 'c', false); assert.equal(s.rem.c, 0);
/* works when S.rem is missing */
const e = {}; remSet(e, 'st', true); assert.equal(e.rem.st, 1);
/* time inputs */
remTime(s, 'morningEnd', '10:30'); assert.equal(remCfg(s).morningEnd, '10:30');
remTime(s, 'morningEnd', 'bad'); assert.equal(remCfg(s).morningEnd, '10:30');
/* backup notice, default 14 days */
const T = '2026-11-20', ago = n => { const d = new Date(2026, 10, 20, 12); d.setDate(d.getDate() - n); return d.toISOString() };
const b = o => ({ rem: {}, bkFirst: '2026-01-01', ...o });
assert.equal(bkNotice(b({ bkLast: ago(13) }), T, 14, true), false);
assert.equal(bkNotice(b({ bkLast: ago(14) }), T, 14, true), true);
assert.equal(bkNotice(b({ bkLast: ago(14), bkSnooze: T }), T, 14, true), false);
assert.equal(bkNotice(b({ bkLast: ago(14) }), T, 0, true), false);
assert.equal(bkNotice(b({ bkLast: ago(14) }), T, 14, false), false);
assert.equal(bkNotice(b({ bkLast: ago(14), rem: { b: 0 } }), T, 14, true), false);
/* never exported: after migration sets bkFirst, the notice fires on day 3 and not before */
const mg = remMigrate({ done: 1 }, '2026-11-17');
assert.equal(bkNotice(mg, '2026-11-19', 14, true), false);
assert.equal(bkNotice(mg, '2026-11-20', 14, true), true);
console.log('reminder-settings ok');
