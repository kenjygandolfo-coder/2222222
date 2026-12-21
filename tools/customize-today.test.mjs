/* Dev-only test of Customize Today (card visibility) and the Supplements panel helpers. Pulls the REAL functions out of index.html.
   Run: node tools/customize-today.test.mjs */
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
const names = ['modOn', 'todayVis', 'todayVisSet', 'supMigrate', 'supSummary', 'supToggle', 'supSave', 'supDel', 'remCfg', 'remMin', 'remRows'];
const tvk = src.match(/const TV_KEYS=[^;]+;/)[0];
const api = new Function(tvk + names.map(fn).join('\n') + '\nreturn{' + names.join(',') + '}')();
const { todayVis, todayVisSet, supMigrate, supSummary, supToggle, supSave, supDel, remRows } = api;

// defaults: old data without S.tv
for (const k of ['water', 'steps', 'sleep']) assert.equal(todayVis({}, k), true, k);
assert.equal(todayVis({}, 'sup'), false);
assert.equal(todayVis(null, 'water'), true);
assert.equal(todayVis({ tv: 'bad' }, 'steps'), true);
const s = { tv: {} };
todayVisSet(s, 'water', false);
assert.equal(todayVis(s, 'water'), false);
assert.equal(todayVis(s, 'steps'), true);
todayVisSet(s, 'sup', true);
assert.equal(todayVis(s, 'sup'), true);
todayVisSet(s, 'bogus', true);
assert.equal('bogus' in s.tv, false);

// migration
const o = { sup: { items: [{ id: 3, name: 'D3' }, { id: 4, name: '  ' }, null], log: [] } };
supMigrate(o);
assert.deepEqual(o.tv, { sup: true }, 'has supplements and no explicit choice: the card is shown');
assert.equal(o.sup.items.length, 1);
assert.deepEqual(o.sup.log, {});
assert.equal(o.sup.nid, 4);
const e = supMigrate({});
assert.deepEqual(e.sup.items, []);
assert.equal(e.sup.nid, 1);

// add / edit / toggle / summary / delete
const t = supMigrate({});
const a = supSave(t, 'new', ' Vitamin D ', '2000 IU', '');
const b = supSave(t, null, 'Omega 3', '', '🐟');
assert.equal(supSave(t, 'new', '   '), null);
assert.deepEqual([a.id, b.id], [1, 2]);
assert.deepEqual(supSummary(t, '2026-12-14'), { n: 0, m: 2, all: false });
assert.equal(supToggle(t, '2026-12-14', 1), true);
assert.deepEqual(supSummary(t, '2026-12-14'), { n: 1, m: 2, all: false });
assert.equal(supToggle(t, '2026-12-14', 2), true);
assert.equal(supSummary(t, '2026-12-14').all, true);
assert.equal(supSummary(t, '2026-12-13').n, 0);
assert.equal(supToggle(t, '2026-12-14', 2), false);
assert.equal(supToggle(t, '2026-12-14', 99), false);
supSave(t, 1, 'Vit D3', '1000 IU', '');
assert.equal(t.sup.items[0].name, 'Vit D3');
assert.equal(t.sup.items.length, 2);
assert.equal(supDel(t, 1), true);
assert.equal(supDel(t, 1), false);
assert.deepEqual(supSummary(t, '2026-12-14'), { n: 0, m: 1, all: false });
assert.equal(t.sup.log['2026-12-14'], undefined);
assert.equal(supSave(t, 'new', 'Zinc').id, 3);
assert.equal(supSummary({ sup: { items: [] } }, 'x').all, false);

// hidden cards produce no pending rows; data stays
const base = { rem: { s: 0, c: 1, st: 1, w: 0, m: 0, p: 0 }, firstDay: '2020-01-01', sup: { mig: 1, nid: 2, items: [{ id: 1, name: 'Zinc', dose: '', emoji: '' }], log: {} }, stp: { '2026-12-14': 100 } };
const ctx = { steps: 100, stepMin: 8000 };
const keys = x => remRows(x, '2026-12-14', 12 * 60, ctx).map(r => r.k).sort().join(',');
assert.equal(keys(base), 'c,st');
assert.equal(keys({ ...base, tv: { sup: false } }), 'c,st', 'the supplements row does not depend on the card being visible');
assert.equal(keys({ ...base, sup: { ...base.sup, log: { '2026-12-14': { 1: 1 } } } }), 'st', 'all taken: no supplements row');
assert.equal(keys({ ...base, sup: { mig: 1, nid: 1, items: [], log: {} } }), 'st', 'no supplements: no row');
assert.equal(remRows(base, '2026-12-14', 12 * 60, ctx).find(r => r.k == 'c').lb, 'Supplements');
assert.equal(keys({ ...base, tv: { steps: false } }), 'c');
const hid = { ...base, sup: { ...base.sup, log: { '2026-12-14': { 1: 1 } } }, tv: { steps: false, sleep: false } };
assert.equal(keys(hid), '');
assert.equal(hid.stp['2026-12-14'], 100);
const early = remRows({ ...base, tv: { sleep: false } }, '2026-12-14', 8 * 60, ctx).map(r => r.k);
assert.equal(early.includes('s'), false);
assert.equal(remRows({ ...base, rem: { ...base.rem, s: 1 } }, '2026-12-14', 8 * 60, ctx).some(r => r.k == 's'), true);
console.log('PASS customize-today');
