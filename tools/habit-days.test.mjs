/* Dev-only test (forma-v232): habit suggested weekdays (h.days). Normalization, sheet chips, save, Day panel order and labels,
   the card line, old backups, ES. Run: node tools/habit-days.test.mjs */
import { assert, boot, base, noErr, addDays, TD } from './sheet-harness.mjs';
let n = 0;
const t = (name, f) => { try { f() } catch (e) { e.message = name + ': ' + e.message; throw e } n++; console.log('ok - ' + name) };
const J = JSON.stringify;
const A = 'Mon Tue Wed Thu Fri Sat Sun'.split(' ');
const hab = o => Object.assign({ id: 1, name: 'Run', icon: '', created: 1, log: {} }, o);
const mk = (habits, lang) => { const b = boot(base({ sec: 'planner', subOf: { planner: 'habits' }, habits }), lang); b.T.goSection('planner'); b.T.ev('goSub("habits")'); b.flush(); noErr(b); return b };
const norm = habits => boot(base({ habits }), 'en').T.S().habits;
const dow = ds => A[(new Date(ds + 'T00:00').getDay() + 6) % 7];
const day = (b, k) => { b.T.ev('goSub("routine")'); b.click('ttmode', { v: 'day' }); b.flush(); for (let i = 0; i < Math.abs(k); i++) { b.click(k > 0 ? 'ttdnext' : 'ttdprev'); b.flush() } return b.main() };
const chg = (b, id) => b.fire('change', { id, dataset: {}, value: '' });
const order = (m, names) => names.map(x => m.indexOf('>' + x + '<'));
const inc = (a, k) => a.includes(k);

t('normalization: Mon-first, deduped, only with freq 1..6, never an empty field', () => {
  const h = norm([hab({ id: 1, freq: 3, days: ['Wed', 'Mon', 'Wed', 'Zzz', 7] }), hab({ id: 2, freq: 3, days: [] }), hab({ id: 3, days: ['Mon'] }),
    hab({ id: 4, freq: 7, days: ['Mon'] }), hab({ id: 5, freq: 2, days: 'Mon' }), hab({ id: 6, freq: 2 }), hab({ id: 7, freq: 2, days: ['x'] })]);
  assert.equal(J(h[0].days), '["Mon","Wed"]');
  for (const i of [1, 2, 3, 4, 5, 6]) assert.ok(!('days' in h[i]), 'no days on #' + (i + 1));
});
t('old backup without days imports unchanged', () => {
  const o = hab({ freq: 2, desc: 'd', blks: ['x'] }), h = norm([o]);
  assert.equal(J(h[0]), J(o));
});
t('sheet: chips only for freq 1..6, hidden for daily, redraw on frequency change, dirty tracking', () => {
  const b = mk([hab({ freq: 2, days: ['Wed'] }), hab({ id: 2, name: 'Daily' })]); b.click('hedit', { id: '1' }); b.flush();
  let s = b.sheet();
  assert.ok(s.indexOf('id="hk_freq"') < s.indexOf('id="hk_sd"'));
  for (const k of A) assert.ok(s.includes(`data-a="hdaytog" data-d="${k}" aria-pressed="${k == 'Wed'}"`), k);
  assert.ok(s.includes('Suggested days (optional)'));
  assert.equal(b.T.ev('plDirty("phb")'), false);
  b.click('hdaytog', { d: 'Fri' }); b.flush(); assert.equal(b.T.ev('plDirty("phb")'), true); assert.ok(b.sheet().includes('data-d="Fri" aria-pressed="true"'));
  b.click('hdaytog', { d: 'Fri' }); b.flush(); assert.equal(b.T.ev('plDirty("phb")'), false);
  b.set('hk_freq', '0'); chg(b, 'hk_freq'); b.flush(); assert.ok(!b.sheet().includes('hdaytog'), 'daily hides chips');
  b.set('hk_freq', '4'); chg(b, 'hk_freq'); b.flush(); assert.ok(b.sheet().includes('data-d="Wed" aria-pressed="true"'), 'selection kept in the draft');
  b.click('hsave'); b.flush();
  const d = mk([hab({ id: 2, name: 'Daily' })]); d.click('hedit', { id: '2' }); d.flush(); assert.ok(!d.sheet().includes('hdaytog'));
});
t('save: stores Mon-first days; daily or none drops the field', () => {
  const b = mk([]); b.click('hnew'); b.flush(); b.set('hk_name', 'Read'); b.set('hk_freq', '3'); chg(b, 'hk_freq'); b.flush();
  b.click('hdaytog', { d: 'Wed' }); b.click('hdaytog', { d: 'Mon' }); b.click('hsave'); b.flush();
  assert.equal(J(b.T.S().habits[0].days), '["Mon","Wed"]');
  b.click('hedit', { id: String(b.T.S().habits[0].id) }); b.flush(); assert.ok(b.sheet().includes('data-d="Mon" aria-pressed="true"'));
  b.click('hdaytog', { d: 'Mon' }); b.click('hdaytog', { d: 'Wed' }); b.click('hsave'); b.flush();
  assert.ok(!('days' in b.T.S().habits[0]), 'empty removes the field');
  b.click('hedit', { id: String(b.T.S().habits[0].id) }); b.flush(); b.click('hdaytog', { d: 'Tue' }); b.click('hsave'); b.flush();
  assert.equal(J(b.T.S().habits[0].days), '["Tue"]');
  b.click('hedit', { id: String(b.T.S().habits[0].id) }); b.flush(); b.set('hk_freq', '0'); chg(b, 'hk_freq'); b.flush(); b.click('hsave'); b.flush();
  assert.ok(!('days' in b.T.S().habits[0]) && !('freq' in b.T.S().habits[0]), 'daily drops days');
  const c = mk([]); c.click('hnew'); c.flush(); c.set('hk_name', 'X'); c.click('hsave'); c.flush(); assert.ok(!('days' in c.T.S().habits[0]));
});
t('Day panel today: suggested habit first with "Suggested today", the others stay', () => {
  const b = mk([hab({ id: 1, name: 'Aaa' }), hab({ id: 2, name: 'Bbb', freq: 2, days: [dow(TD)] }), hab({ id: 3, name: 'Ccc', freq: 2, days: [A[(A.indexOf(dow(TD)) + 1) % 7]] }), hab({ id: 4, name: 'Ddd', freq: 1, days: [dow(TD), 'Mon'] })]);
  const m = day(b, 0), o = order(m, ['Bbb', 'Ddd', 'Aaa', 'Ccc']);
  assert.ok(o.every(i => i > 0), 'all visible');
  assert.ok(o[0] < o[1] && o[1] < o[2] && o[2] < o[3], 'suggested first, stable otherwise: ' + o);
  assert.equal((m.match(/Suggested today/g) || []).length, 2);
  assert.ok(!m.includes('>Suggested<'));
});
t('Day panel other date: label "Suggested"', () => {
  const nd = addDays(1), b = mk([hab({ id: 1, name: 'Aaa' }), hab({ id: 2, name: 'Bbb', freq: 2, days: [dow(nd)] })]);
  const m = day(b, 1);
  assert.ok(m.indexOf('>Bbb<') < m.indexOf('>Aaa<'));
  assert.ok(m.includes('>Suggested<') && !m.includes('Suggested today'));
});
t('habits without days: no label and the same order', () => {
  const b = mk([hab({ id: 1, name: 'Aaa', freq: 2 }), hab({ id: 2, name: 'Bbb' })]);
  const m = day(b, 0); assert.ok(m.indexOf('>Aaa<') < m.indexOf('>Bbb<')); assert.ok(!m.includes('Suggested'));
});
t('Day panel inside blocks: suggested first within the block', () => {
  const blk = { id: 'x1', title: 'Morning', icon: 'laptop', color: 'slate', s: 420, e: 480 };
  const tt = { n: 2, templates: [{ id: 'a', name: 'Alpha', blocks: [blk] }], assign: Object.fromEntries(A.map(d => [d, 'a'])), over: {} };
  const b = boot(base({ sec: 'planner', subOf: { planner: 'habits' }, tt, habits: [hab({ id: 1, name: 'Aaa', blks: ['x1'] }), hab({ id: 2, name: 'Bbb', blks: ['x1'], freq: 2, days: [dow(TD)] })] }), 'en');
  b.T.goSection('planner'); b.flush();
  const m = day(b, 0); assert.ok(m.indexOf('>Bbb<') < m.indexOf('>Aaa<') && m.includes('Suggested today'));
});
t('card line EN and ES', () => {
  const h = [hab({ freq: 2, days: ['Wed', 'Mon'] }), hab({ id: 2, name: 'Plain', freq: 2 })];
  const e = mk(h).main(); assert.ok(e.includes('Suggested: Mon, Wed') && (e.match(/Suggested:/g) || []).length == 1);
  const s = mk(h, 'es').main(); assert.ok(s.includes('Sugerido: Lun, Mié'), 'es card');
  assert.ok(!/undefined|NaN/.test(s));
});
t('ES: day panel labels and sheet', () => {
  const nd = addDays(1), b = mk([hab({ id: 2, name: 'Bbb', freq: 2, days: [dow(TD), dow(nd)] })], 'es');
  assert.ok(day(b, 0).includes('Sugerido hoy')); assert.ok(day(b, 1).includes('>Sugerido<'));
  b.click('hedit', { id: '2' }); b.flush(); assert.ok(b.sheet().includes('Días sugeridos'));
  noErr(b);
});
t('task sheet chips unchanged', () => {
  const b = mk([]); const s = b.T.ev('ttDayBtns(["Mon"],"tdaytog","Days of the week")');
  assert.ok(s.startsWith('<div class="tkd" role="group" aria-label="Days of the week"><button type="button" class="btn s on" data-a="tdaytog" data-d="Mon" aria-pressed="true">Mon</button><button type="button" class="btn s" data-a="tdaytog" data-d="Tue" aria-pressed="false">Tue</button>'));
});
console.log(`habit-days: ${n} passed`);
