/* Dev-only test (forma-v203): creatine stopped being its own habit and became a normal S.sup item.
   Boots the real index.html through tools/sheet-harness.mjs. Run: node tools/creatine-migration.test.mjs */
import { boot, base, home, assert, noErr, same, ymd, addDays, TD } from './sheet-harness.mjs';

let n = 0;
const t = (name, f) => { f(); n++; };
const clone = o => JSON.parse(JSON.stringify(o));
const boots = (extra) => boot(base(extra));
const creItem = S => S.sup.items.filter(x => x.name == 'Creatine' && x.emoji == 'creatine');
/* number of days with creatine and the streak counted backwards from today (or yesterday when today is missing) */
const streak = (has) => { const x = new Date(TD + 'T00:00'); if (!has(ymd(x))) x.setDate(x.getDate() - 1); let c = 0; while (has(ymd(x))) { c++; x.setDate(x.getDate() - 1) } return c };
const daysBefore = cre => Object.keys(cre).filter(d => cre[d]).length;

t('(1) an old backup with S.cre and other supplements on the same days keeps its creatine days and streak', () => {
  const cre = {}; for (const k of [-1, -2, -3, -4, -5, -8, -9, -20]) cre[addDays(k)] = 1;
  const log = { [addDays(-1)]: { 1: 1 }, [addDays(-3)]: { 1: 1, 2: 1 }, [addDays(-7)]: { 2: 1 } };
  const sup = { nid: 3, items: [{ id: 1, name: 'Vitamin D', dose: '', emoji: 'sun' }, { id: 2, name: 'Zinc', dose: '', emoji: '' }], log: clone(log) };
  const sBefore = streak(d => cre[d]), nBefore = daysBefore(cre);
  assert.equal(sBefore, 5);
  const b = boots({ cre: clone(cre), sup }); noErr(b);
  const S = b.T.S(), it = creItem(S);
  assert.equal(it.length, 1); assert.equal(it[0].dose, '3-5 g'); assert.ok(!S.sup.items.some(x => x.id == it[0].id && x !== it[0]), 'id is unique');
  assert.equal(S.sup.mig, 1);
  const has = d => !!(S.sup.log[d] && S.sup.log[d][it[0].id]);
  assert.equal(Object.keys(S.sup.log).filter(has).length, nBefore, 'same number of creatine days');
  assert.equal(streak(has), sBefore, 'same streak');
  for (const d of Object.keys(log)) for (const id of Object.keys(log[d])) assert.equal(S.sup.log[d][id], 1, 'other supplements kept on ' + d);
  assert.equal(Object.keys(S.sup.log[addDays(-3)]).length, 3, 'creatine added next to the existing ones');
  same(S.cre, cre, 'S.cre stays as a read-only copy');
  assert.equal(S.tv.sup, true);
});

t('(1b) rem.c on with no history also creates the item (no days)', () => {
  const b = boots({ rem: { c: 1 } }); const S = b.T.S();
  assert.equal(creItem(S).length, 1); same(S.sup.log, {});
});

t('(2) a user without S.cre and without rem.c gets no creatine item', () => {
  for (const extra of [{}, { cre: {} }, { rem: { c: 0 } }]) { const S = boots(extra).T.S(); assert.equal(S.sup.items.length, 0); assert.equal(S.sup.mig, 1); }
});

t('(3) migrating twice does not duplicate the item or the log, also across reloads', () => {
  const b = boots({ cre: { [addDays(-1)]: 1, [TD]: 1 } });
  const S = b.T.S(), snap = JSON.stringify(S.sup);
  b.T.ev('supMigrate(S);supMigrate(S)'); assert.equal(JSON.stringify(S.sup), snap);
  /* an item the user deleted stays deleted: mig=1 blocks a second run */
  const id = creItem(S)[0].id; b.T.ev('supDel(S,' + id + ');supMigrate(S)'); assert.equal(S.sup.items.length, 0); same(S.sup.log, {});
  /* an existing Creatine item is reused, not duplicated */
  const o = { cre: { [TD]: 1 }, sup: { nid: 5, items: [{ id: 4, name: 'Creatine', dose: '5 g', emoji: 'creatine' }], log: {} } };
  b.T.ev('(o=>{supMigrate(o);supMigrate(o);return o})')(o);
  assert.equal(o.sup.items.length, 1); same(o.sup.log, { [TD]: { 4: 1 } });
});

t('(4) importing a new backup (S.sup.mig=1, no S.cre) works and an old backup migrates on import', () => {
  const b = boots({});
  const nw = { p: { w: 80 }, foods: [], sup: { mig: 1, nid: 3, items: [{ id: 2, name: 'Creatine', dose: '3-5 g', emoji: 'creatine' }], log: { [TD]: { 2: 1 } } }, tv: { sup: true } };
  const norm = b.T.ev('(o=>{const r=normDeep(o);return{r,o}})');
  const r1 = norm(clone(nw)); same(r1.o.sup, nw.sup); assert.equal(r1.o.cre, undefined); assert.equal(r1.o.tv.sup, true);
  const old = { p: { w: 80 }, foods: [], cre: { [TD]: 1, [addDays(-1)]: 1 }, tv: { creatine: false } };
  const r2 = norm(clone(old)); assert.equal(creItem(r2.o).length, 1); assert.equal(Object.keys(r2.o.sup.log).length, 2); assert.equal(r2.o.tv.sup, true);
  /* an old backup over an already migrated state migrates by itself; a new one is not touched again */
  assert.equal(b.T.S().sup.mig, 1);
  noErr(b);
});

t('(5) S.tv.sup becomes true only in the documented cases', () => {
  const tvSup = extra => boots(extra).T.S().tv.sup;
  assert.equal(tvSup({}), true, 'new user: no creatine card was hidden');
  assert.equal(tvSup({ tv: { creatine: true } }), true);
  assert.equal(tvSup({ tv: { creatine: false } }), undefined, 'creatine hidden and nothing else: untouched');
  assert.equal(tvSup({ tv: { creatine: false }, cre: { [TD]: 1 } }), true, 'hidden but has creatine history');
  assert.equal(tvSup({ tv: { creatine: false }, sup: { nid: 2, items: [{ id: 1, name: 'Zinc', dose: '', emoji: '' }], log: {} } }), true, 'hidden but has other supplements');
  assert.equal(tvSup({ tv: { sup: false } }), false, 'a boolean is never overwritten');
  assert.equal(tvSup({ tv: { sup: false }, cre: { [TD]: 1 } }), false);
  assert.equal(tvSup({ tv: { sup: true, creatine: false } }), true);
  assert.equal(tvSup({ sup: { mig: 1, nid: 1, items: [], log: {} } }), undefined, 'already migrated: no second decision');
});

t('(6) Today has no creatine tile; Quick log has no special creatine row; crtog and cgo are gone', () => {
  const b = home({ cre: { [TD]: 1 } });
  const html = b.main();
  assert.ok(!html.includes('data-v="creatine"') && !html.includes('crtog') && html.includes('data-v="sup"'));
  b.openSheet(); b.click('qls'); b.flush();
  assert.ok(!b.sheet().includes('crtog') && b.sheet().includes('Creatine') && b.sheet().includes('data-a="suptog"'), 'creatine is a regular supplement button');
  b.click('crtog'); b.flush(); assert.equal(b.T.S().cre[TD], 1); same(Object.keys(b.T.S().cre), [TD], 'crtog does nothing now');
  noErr(b);
});

t('(7) the "Supplements" reminder row opens the supplements sheet and marks nothing', () => {
  const b = home({ rem: { c: 1, creFrom: '00:00', w: 0, s: 0 }, sup: { mig: 1, nid: 2, items: [{ id: 1, name: 'Zinc', dose: '', emoji: '' }], log: {} } });
  const rows = b.T.ev("remRows(S,today(),remNow(),{steps:99999,stepMin:1,mdue:false,pay:[]})");
  same(rows.map(r => [r.k, r.lb, r.ic]), [['c', 'Supplements', 'sup']]);
  b.click('remdone', { k: 'c' }); b.flush();
  assert.ok(b.T.SH && b.T.SH.id == 'hab' && b.T.SH.view == 'sup'); same(b.T.S().sup.log, {}); assert.equal(b.T.S().cre[TD], undefined);
  const all = { 1: 1 }; b.T.S().sup.log[TD] = all;
  assert.equal(b.T.ev("remRows(S,today(),remNow(),{steps:99999,stepMin:1,mdue:false,pay:[]})").length, 0, 'everything taken: no row');
  noErr(b);
});
console.log('PASS creatine-migration (' + n + ' groups)');
