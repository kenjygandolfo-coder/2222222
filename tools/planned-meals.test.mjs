/* Dev-only test (forma-v207): planned meals. A log entry may carry pl (absent = manual, 1 = planned, 0 = from a plan and eaten) and S.ate is gone.
   The REAL index.html script boots in a vm (tools/sheet-harness.mjs); nothing is mirrored.
   Run: node tools/planned-meals.test.mjs */
import { readFileSync } from 'node:fs';
import { assert, home, noErr, TD, YD, addDays } from './sheet-harness.mjs';
let n = 0;
const t = (name, f) => { try { f() } catch (e) { e.message = name + ': ' + e.message; throw e } n++; console.log('ok - ' + name) };
const FOODS = [{ id: 1, name: 'Rice', b: 'g', k: 130, p: 2.7, c: 28, f: .3 }, { id: 2, name: 'Egg', b: 'u', k: 78, p: 6, c: .6, f: 5 }];
const foods = () => JSON.parse(JSON.stringify(FOODS));
const J = x => JSON.parse(JSON.stringify(x));
const H = (extra = {}) => home(Object.assign({ foods: foods() }, extra));
const ev = (b, code, obj) => { if (obj !== undefined) b.ctx.__x = obj; return b.T.ev(code) };
const FUT = addDays(3), PAST = addDays(-3);

t('pl does not change tot, mpSig or the day figures', () => {
  const a = H({ log: { [TD]: [{ i: 1, q: 200, m: 'Lunch' }, { i: 2, q: 2, m: 'Breakfast' }] } });
  const b = H({ log: { [TD]: [{ i: 1, q: 200, m: 'Lunch', pl: 1 }, { i: 2, q: 2, m: 'Breakfast', pl: 0 }] } });
  assert.deepEqual(J(ev(a, `tot('${TD}')`)), J(ev(b, `tot('${TD}')`)));
  assert.ok(ev(b, `tot('${TD}')`).k > 0);
  assert.equal(ev(a, `mpSig(S.log['${TD}'])`), ev(b, `mpSig(S.log['${TD}'])`));
  assert.ok(!ev(b, `mpSig(S.log['${TD}'])`).includes('"pl"'));
  noErr(a); noErr(b);
});

t('manual entries (logAdd, the path behind Pick/Describe/Create and the portion screen) never carry pl; portion.test.mjs (f) checks the Log button itself', () => {
  const b = H();
  b.T.ev(`logAdd(1,150,'Lunch')`);
  assert.equal(b.T.S().log[TD].length, 1);
  assert.ok(!('pl' in b.T.S().log[TD][0]));
  noErr(b);
});

t('manual plan (mpApplyTo) and automatic plan (mpAutoRun) create pl:1', () => {
  const b = H({ mplan: [{ i: 1, q: 100, m: 'Lunch' }, { i: 2, q: 2, m: 'Breakfast' }] });
  const r = b.T.ev(`mpApplyTo(['${FUT}'])`);
  assert.equal(r.added, 1);
  assert.deepEqual(J(b.T.S().log[FUT].map(e => e.pl)), [1, 1]);
  const c = H({ mplan: [{ i: 1, q: 100, m: 'Lunch' }], mplanDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] });
  c.T.ev('mpAutoRun(true)');
  const days = Object.keys(c.T.S().log);
  assert.ok(days.length > 1, 'auto plan filled several days');
  for (const d of days) assert.ok(c.T.S().log[d].every(e => e.pl === 1), d);
  /* a changed plan replaces the untouched auto entries and they are planned again */
  c.T.S().mplan = [{ i: 1, q: 150, m: 'Lunch' }];
  c.T.ev('mpAutoRun(true)');
  for (const d of Object.keys(c.T.S().log)) assert.ok(c.T.S().log[d].every(e => e.pl === 1 && e.q === 150), d);
  assert.equal(c.T.ev('S.ate'), undefined);
  noErr(b); noErr(c);
});

t('lgma toggles 1 <-> 0, manual rows have no circle, the counter follows pl', () => {
  const b = H({ log: { [TD]: [{ i: 1, q: 200, m: 'Lunch', pl: 1 }, { i: 2, q: 2, m: 'Breakfast' }] } });
  b.click('lgmo'); b.flush();
  let h = b.sheet();
  assert.equal((h.match(/data-a="lgma"/g) || []).length, 1, 'only the planned row has the circle');
  assert.ok(h.includes('1 of 2 eaten'));
  b.click('lgma', { i: '0' }); b.flush();
  assert.equal(b.T.S().log[TD][0].pl, 0);
  h = b.sheet(); assert.ok(h.includes('aria-pressed="true"') && h.includes('mpeat') && h.includes('2 of 2 eaten'));
  b.click('lgma', { i: '0' }); b.flush();
  assert.equal(b.T.S().log[TD][0].pl, 1);
  b.click('lgma', { i: '1' }); b.flush();
  assert.ok(!('pl' in b.T.S().log[TD][1]), 'manual entry is not toggled');
  noErr(b);
});

const rowOf = (h, i) => { const k = h.indexOf('class="li lgr', h.indexOf('data-i="' + i + '"') - 80); return h.slice(k, h.indexOf('</button></div>', k)) };

t('circle markup: aria-pressed and label follow pl, "Planned" label only when planned, no old buttons, 44 px in CSS', () => {
  const b = H({ log: { [TD]: [{ i: 1, q: 200, m: 'Lunch', pl: 1 }, { i: 2, q: 2, m: 'Lunch', pl: 0 }, { i: 1, q: 50, m: 'Snack' }] } });
  b.click('lgmo'); b.flush();
  const h = b.sheet();
  const rows = h.split('class="li lgr').slice(1);
  assert.equal(rows.length, 3);
  const [r0, r1, r2] = rows;
  assert.ok(r0.includes('aria-pressed="false"') && r0.includes('aria-label="Mark as eaten"') && r0.includes('>Planned<') && !r0.includes('<svg'.repeat(2)));
  assert.ok(r1.includes('aria-pressed="true"') && r1.includes('aria-label="Mark as planned"') && !r1.includes('>Planned<') && r1.includes('<svg'));
  assert.ok(!r2.includes('data-a="lgma"') && !r2.includes('aria-pressed') && !r2.includes('>Planned<'), 'manual row: no circle, no mark');
  assert.ok(!/Ate it|>Edit<|>Remove</.test(h), 'old row buttons are gone');
  assert.ok((h.match(/class="lgro" data-a="lgme"/g) || []).length === 3, 'every row has a focusable button that opens the editor');
  const src = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.ok(/\.lgck\{[^}]*width:44px;height:44px;[^}]*border-radius:50%/.test(src) && /\.lgck\{[^}]*dashed var\(--st-pend\)/.test(src) && /\.lgck\[aria-pressed="true"\]\{[^}]*var\(--st-ok\)/.test(src));
  noErr(b);
});

t('Mark all eaten: only with pl:1 entries, one undoable action with its own label', () => {
  const b = H({ log: { [TD]: [{ i: 1, q: 100, m: 'Lunch', pl: 1 }, { i: 2, q: 1, m: 'Lunch', pl: 1 }, { i: 1, q: 50, m: 'Snack' }, { i: 2, q: 1, m: 'Snack', pl: 0 }] } });
  b.click('lgmo'); b.flush();
  assert.ok(b.sheet().includes('2 of 4 eaten') && b.sheet().includes('data-a="lgmall"'));
  const u0 = b.T.ev('UNDO.length');
  b.click('lgmall'); b.flush(); b.timers.length && b.flush();
  assert.deepEqual(J(b.T.S().log[TD].map(e => e.pl)), [0, 0, null, 0]);
  assert.ok(b.sheet().includes('4 of 4 eaten') && !b.sheet().includes('data-a="lgmall"'));
  assert.ok(b.T.ev('UNDO.length') <= u0 + 1);
  assert.equal(b.T.ev('undoSpec("lgmall",{dataset:{}})[0]'), 'Marked all meals eaten');
  b.T.ev('undoDo(UNDO.length-1)'); b.flush();
  assert.deepEqual(J(b.T.S().log[TD].map(e => e.pl)), [1, 1, null, 0]);
  const m = H({ log: { [TD]: [{ i: 1, q: 100, m: 'Lunch' }] } });
  m.click('lgmo'); m.flush();
  assert.ok(!m.sheet().includes('lgmall') && !m.sheet().includes('eaten'));
  noErr(b); noErr(m);
});

t('editor: row opens it, chips change the meal, amount is kept, Save writes q and m, Cancel does not, Remove deletes with undo', () => {
  const mk = () => H({ log: { [TD]: [{ i: 1, q: 200, m: 'Lunch', pl: 1 }, { i: 2, q: 2, m: 'Breakfast' }] } });
  const b = mk();
  b.click('lgmo'); b.flush(); b.click('lgme', { i: '0' }); b.flush();
  let h = b.sheet();
  assert.ok(h.includes('id="lgq"') && ['Breakfast', 'Lunch', 'Dinner', 'Snack'].every(M => h.includes('data-v="' + M + '"')));
  assert.ok(h.includes('data-v="Lunch" aria-pressed="true"') && h.includes('data-a="lgms"') && h.includes('data-a="lgmc"') && h.includes('data-a="del"'));
  b.set('lgq', '250'); b.click('lgmt', { v: 'Dinner' }); b.flush();
  h = b.sheet();
  assert.ok(h.includes('data-v="Dinner" aria-pressed="true"') && h.includes('value="250"'), 'chip keeps the typed amount');
  assert.equal(b.T.S().log[TD][0].m, 'Lunch', 'nothing saved before Save');
  b.click('lgms', { i: '0' }); b.flush();
  assert.deepEqual(J([b.T.S().log[TD][0].q, b.T.S().log[TD][0].m, b.T.S().log[TD][0].pl]), [250, 'Dinner', 1]);
  /* invalid amount keeps validation */
  b.click('lgme', { i: '0' }); b.flush(); b.set('lgq', '0'); b.click('lgms', { i: '0' }); b.flush();
  assert.equal(b.T.S().log[TD][0].q, 250);
  /* Cancel */
  b.click('lgmt', { v: 'Snack' }); b.flush(); b.click('lgmc'); b.flush();
  assert.equal(b.T.S().log[TD][0].m, 'Dinner');
  /* Remove from the editor */
  b.click('lgme', { i: '1' }); b.flush(); b.click('del', { i: '1' }); b.flush();
  assert.equal(b.T.S().log[TD].length, 1);
  b.T.ev('undoDo(UNDO.length-1)'); b.flush();
  assert.equal(b.T.S().log[TD].length, 2);
  noErr(b);
});

t('dashboard row: (E/N eaten) with planned or plan-eaten entries, (N) otherwise', () => {
  const a = H({ log: { [TD]: [{ i: 1, q: 100, m: 'Lunch', pl: 1 }, { i: 2, q: 1, m: 'Lunch', pl: 0 }, { i: 1, q: 50, m: 'Snack' }] } });
  assert.ok(a.main().includes("<span>Today's meals (2/3 eaten)</span>"), 'E counts entries without pl:1');
  const c = H({ log: { [TD]: [{ i: 1, q: 100, m: 'Lunch' }, { i: 2, q: 1, m: 'Lunch' }] } });
  assert.ok(c.main().includes("<span>Today's meals (2)</span>"));
  for (const [en, es] of [["Today's meals (2/3 eaten)", 'Comidas de hoy (2/3 comidas)'], ['Meals this day (1/4 eaten)', 'Comidas del día (1/4 comidas)'], ['2 of 4 eaten', '2 de 4 comidas'], ['Mark all eaten', 'Marcar todas como comidas']]) assert.equal(ev(a, 'ts(' + JSON.stringify(en) + ')'), es);
  noErr(a); noErr(c);
});

t('a day without any pl shows no eaten counter', () => {
  const b = H({ log: { [TD]: [{ i: 1, q: 200, m: 'Lunch' }] } });
  b.click('lgmo'); b.flush();
  assert.ok(!b.sheet().includes('eaten') && !b.sheet().includes('data-a="lgma"'));
});

t('removing an entry keeps the state of the others, and undo restores pl', () => {
  const b = H({ log: { [TD]: [{ i: 1, q: 100, m: 'Lunch', pl: 0 }, { i: 2, q: 1, m: 'Lunch', pl: 1 }, { i: 1, q: 50, m: 'Snack', pl: 0 }] } });
  b.click('lgmo'); b.flush();
  b.click('del', { i: '0' }); b.flush();
  assert.deepEqual(J(b.T.S().log[TD].map(e => [e.q, e.pl])), [[1, 1], [50, 0]]);
  b.T.ev('undoDo(UNDO.length-1)'); b.flush();
  assert.deepEqual(J(b.T.S().log[TD].map(e => [e.q, e.pl])), [[100, 0], [1, 1], [50, 0]]);
  noErr(b);
});

const mig = (b, st) => { const o = J(st); b.ctx.__x = o; b.T.ev('ateMigrate(__x)'); return o };
const sig = list => JSON.stringify(list.map(e => ({ i: e.i, q: e.q, m: e.m })));

t('migration a: days before today carry no pl', () => {
  const b = H();
  const o = mig(b, { log: { [PAST]: [{ i: 1, q: 100, m: 'Lunch' }, { i: 2, q: 1, m: 'Lunch' }] }, ate: { [PAST]: { 0: 1 } } });
  assert.ok(o.log[PAST].every(e => !('pl' in e)));
  assert.ok(!('ate' in o));
});

t('migration b: today and later with a valid mark; marked pl:0, others pl:1; stale marks do not count', () => {
  const b = H();
  const log = () => [{ i: 1, q: 100, m: 'Lunch' }, { i: 2, q: 1, m: 'Lunch' }, { i: 1, q: 50, m: 'Snack' }];
  let o = mig(b, { log: { [TD]: log(), [FUT]: log() }, ate: { [TD]: { 1: 2 }, [FUT]: { 0: 1, 2: 1 } } });
  assert.deepEqual(o.log[TD].map(e => e.pl), [1, 0, 1]);
  assert.deepEqual(o.log[FUT].map(e => e.pl), [0, 1, 0]);
  /* index 0 holds food 1, the mark says food 2: not valid, so rule c applies (no applied plan, no pl) */
  o = mig(b, { log: { [TD]: log() }, ate: { [TD]: { 0: 2 } } });
  assert.ok(o.log[TD].every(e => !('pl' in e)));
});

t('migration c: no valid marks; all pl:1 only when the day still matches mplanApplied sig', () => {
  const b = H();
  const L = [{ i: 1, q: 100, m: 'Lunch' }, { i: 2, q: 2, m: 'Breakfast' }];
  let o = mig(b, { log: { [FUT]: J(L) }, mplanApplied: { [FUT]: { sig: sig(L) } }, ate: { [PAST]: { 0: 1 } } });
  assert.deepEqual(o.log[FUT].map(e => e.pl), [1, 1]);
  o = mig(b, { log: { [FUT]: [...J(L), { i: 1, q: 5, m: 'Snack' }] }, mplanApplied: { [FUT]: { sig: sig(L) } }, ate: {} });
  assert.ok(o.log[FUT].every(e => !('pl' in e)), 'edited day: nothing is planned');
  o = mig(b, { log: { [FUT]: J(L) }, mplanApplied: { [FUT]: 1 }, ate: {} });
  assert.ok(o.log[FUT].every(e => !('pl' in e)), 'applied flag without sig');
  o = mig(b, { log: { [FUT]: J(L) }, ate: {} });
  assert.ok(o.log[FUT].every(e => !('pl' in e)), 'no mplanApplied');
});

t('migration is idempotent and a no-op without S.ate', () => {
  const b = H();
  const st = { log: { [TD]: [{ i: 1, q: 100, m: 'Lunch' }, { i: 2, q: 1, m: 'Lunch' }], [PAST]: [{ i: 1, q: 1, m: 'Lunch' }] }, ate: { [TD]: { 0: 1 } } };
  const o = mig(b, st), first = JSON.stringify(o);
  b.ctx.__x = o; b.T.ev('ateMigrate(__x)');
  assert.equal(JSON.stringify(o), first);
  const fresh = { log: { [TD]: [{ i: 1, q: 100, m: 'Lunch', pl: 1 }] } };
  assert.equal(JSON.stringify(mig(b, fresh)), JSON.stringify(fresh));
});

t('importing an old backup with S.ate migrates it (normDeep); a new backup without S.ate imports as is', () => {
  const b = H();
  const old = { p: { sex: 'm' }, foods: foods(), log: { [TD]: [{ i: 1, q: 100, m: 'Lunch' }, { i: 2, q: 1, m: 'Lunch' }] }, ate: { [TD]: { 1: 2 } } };
  b.ctx.__x = J(old); b.T.ev('impFix(__x);normDeep(__x)');
  assert.deepEqual(J(b.T.ev('__x.log["' + TD + '"]')).map(e => e.pl), [1, 0]);
  assert.equal(b.T.ev('"ate" in __x'), false);
  const nw = { p: { sex: 'm' }, foods: foods(), log: { [TD]: [{ i: 1, q: 100, m: 'Lunch', pl: 0 }, { i: 2, q: 1, m: 'Lunch' }] } };
  b.ctx.__x = J(nw); b.T.ev('impFix(__x);normDeep(__x)');
  assert.deepEqual(J(b.T.ev('__x.log["' + TD + '"]')).map(e => e.pl), [0, undefined]);
  noErr(b);
});

t('booting with a stored S.ate migrates it and saves without it', () => {
  const b = H({ log: { [TD]: [{ i: 1, q: 100, m: 'Lunch' }, { i: 2, q: 1, m: 'Lunch' }] }, ate: { [TD]: { 0: 1 } } });
  assert.deepEqual(J(b.T.S().log[TD]).map(e => e.pl), [0, 1]);
  assert.ok(!('ate' in b.T.S()));
  assert.ok(!b.T.ev('localStorage.getItem("forma1")').includes('"ate"'));
  noErr(b);
});

t('S.ate, ateOn and ateShift are gone from the source', () => {
  const b = H(); const code = String(b.T.ev('[ateMigrate,lgmBody,portUndo,mpAutoRun].map(String).join("")'));
  assert.ok(!/ateOn|ateShift|S\.ate\b/.test(code));
});

console.log(n + ' passed');
