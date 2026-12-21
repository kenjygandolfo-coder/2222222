/* Dev-only test (forma-v227): Planner > Habits fields desc, diff and reset, points (habitPts), the period counter (habitCount),
   the sheet, the card, the Score header, normState, backup and ES.
   Run: node tools/habit-fields.test.mjs */
import { assert, boot, base, noErr, addDays, TD } from './sheet-harness.mjs';
let n = 0;
const t = (name, f) => { try { f() } catch (e) { e.message = name + ': ' + e.message; throw e } n++; console.log('ok - ' + name) };
const hab = (o) => Object.assign({ id: 1, name: 'Run', icon: '', created: 1, log: {} }, o);
const mk = (habits, lang) => { const b = boot(base({ sec: 'planner', subOf: { planner: 'habits' }, habits }), lang); b.T.goSection('planner'); b.T.ev('goSub("habits")'); b.flush(); noErr(b); return b };
const L = (o) => Object.fromEntries(o.map(k => [k, true]));
const J = JSON.stringify;
const b0 = mk([]);
const P = (h) => b0.T.ev(`habitPts(${J(h)})`);
const C = (h, hoy) => b0.T.ev(`habitCount(${J(h)},${J(hoy)})`);
t('habitPts: days times the points of the difficulty; absent or invalid means easy', () => {
  const log = L(['2026-03-01', '2026-03-02', '2026-03-03']);
  assert.equal(P({ log, diff: 'trivial' }), 3);
  assert.equal(P({ log, diff: 'easy' }), 6);
  assert.equal(P({ log, diff: 'medium' }), 9);
  assert.equal(P({ log, diff: 'hard' }), 12);
  assert.equal(P({ log }), 6);
  assert.equal(P({ log, diff: 'nope' }), 6);
  assert.equal(P({ log: {}, diff: 'hard' }), 0);
  assert.equal(P({ log: { '2026-03-01': false, '2026-03-02': true }, diff: 'hard' }), 4, 'false entries do not count');
});
t('habitCount daily: only today', () => {
  const log = L(['2026-03-03', '2026-03-04']);
  assert.equal(C({ log }, '2026-03-04'), 1);
  assert.equal(C({ log, reset: 'daily' }, '2026-03-05'), 0);
});
t('habitCount weekly: Monday to Sunday; a Sunday counts in the week before the next Monday', () => {
  const log = L(['2026-03-01', '2026-03-02', '2026-03-04', '2026-03-08', '2026-03-09']);
  assert.equal(C({ log, reset: 'weekly' }, '2026-03-04'), 3, 'Mon 02, Wed 04, Sun 08');
  assert.equal(C({ log, reset: 'weekly' }, '2026-03-08'), 3, 'Sunday still in the same week');
  assert.equal(C({ log, reset: 'weekly' }, '2026-03-09'), 1, 'next Monday starts over');
  assert.equal(C({ log, reset: 'weekly' }, '2026-03-01'), 1, 'Sunday 03-01 ends the week before');
});
t('habitCount monthly: calendar month, first day of the month and across months', () => {
  const log = L(['2026-02-28', '2026-03-01', '2026-03-15', '2026-03-31', '2026-04-01']);
  assert.equal(C({ log, reset: 'monthly' }, '2026-03-01'), 3);
  assert.equal(C({ log, reset: 'monthly' }, '2026-03-20'), 3);
  assert.equal(C({ log, reset: 'monthly' }, '2026-04-01'), 1);
  assert.equal(C({ log, reset: 'monthly' }, '2026-02-10'), 1);
});
t('old habit reads as easy and daily', () => {
  assert.equal(b0.T.ev(`habitDiff(${J(hab())})+habitReset(${J(hab())})`), 'easydaily');
});
t('sheet: order, 4 difficulty buttons with aria-pressed, loads and saves the three fields, detects changes', () => {
  const b = mk([hab({ desc: 'Easy pace', diff: 'hard', reset: 'monthly' })]); b.click('hedit', { id: '1' }); b.flush();
  const s = b.sheet();
  const at = k => s.indexOf(k);
  assert.ok(at('id="hk_name"') < at('id="hk_desc"') && at('id="hk_desc"') < at('hk-df') && at('hk-df') < at('id="hk_icon"') && at('id="hk_icon"') < at('id="hk_reset"') && at('id="hk_reset"') < at('id="hk_freq"'), 'order');
  assert.ok(s.includes('Easy pace') && s.includes('rows="2"'));
  for (const v of ['trivial', 'easy', 'medium', 'hard']) assert.ok(s.includes(`data-a="hdiff" data-v="${v}" aria-pressed="${v == 'hard'}"`), v);
  assert.ok(s.includes('<option value="monthly" selected>Monthly</option>'));
  assert.ok(!s.includes('class="seg seg2'), 'distinct class pair');
  assert.equal(b.T.ev('plDirty("phb")'), false);
  b.click('hdiff', { v: 'trivial' }); b.flush();
  assert.equal(b.T.ev('plDirty("phb")'), true, 'difficulty change is dirty');
  b.click('hdiff', { v: 'hard' }); b.flush();
  assert.equal(b.T.ev('plDirty("phb")'), false);
  b.set('hk_desc', ' Slow '); assert.equal(b.T.ev('plDirty("phb")'), true, 'desc change is dirty');
  b.set('hk_reset', 'weekly'); b.click('hdiff', { v: 'medium' }); b.flush();
  b.click('hsave'); b.flush();
  const h = b.T.S().habits[0];
  assert.equal(h.desc, 'Slow'); assert.equal(h.diff, 'medium'); assert.equal(h.reset, 'weekly');
});
t('sheet: new habit with defaults stores none of the fields; clearing removes them', () => {
  const b = mk([]); b.click('hnew'); b.flush(); b.set('hk_name', 'Read'); b.click('hsave'); b.flush();
  const h = b.T.S().habits[0];
  assert.ok(!('desc' in h) && !('diff' in h) && !('reset' in h));
  b.click('hnew'); b.flush(); b.set('hk_name', 'Swim'); b.set('hk_desc', 'x'.repeat(250)); b.click('hdiff', { v: 'hard' }); b.set('hk_reset', 'weekly'); b.click('hsave'); b.flush();
  const g = b.T.S().habits[1];
  assert.equal(g.desc.length, 200); assert.equal(g.diff, 'hard'); assert.equal(g.reset, 'weekly');
  b.click('hedit', { id: String(g.id) }); b.flush(); b.set('hk_desc', ''); b.click('hdiff', { v: 'easy' }); b.set('hk_reset', 'daily'); b.click('hsave'); b.flush();
  const k = b.T.S().habits[1];
  assert.ok(!('desc' in k) && !('diff' in k) && !('reset' in k));
});
t('normState: trims desc to 200, drops invalid diff and reset, adds nothing to old habits', () => {
  const b = mk([hab({ id: 1, desc: '  ' + 'a'.repeat(300) + ' ', diff: 'hard', reset: 'weekly' }), hab({ id: 2, desc: '   ', diff: 'epic', reset: 'yearly' }), hab({ id: 3, desc: 5, diff: 3, reset: null }), hab({ id: 4 })]);
  const h = b.T.S().habits;
  assert.equal(h[0].desc.length, 200); assert.equal(h[0].diff, 'hard'); assert.equal(h[0].reset, 'weekly');
  for (const i of [1, 2, 3]) assert.ok(!('desc' in h[i]) && !('diff' in h[i]) && !('reset' in h[i]), 'dropped ' + i);
  assert.deepEqual(Object.keys(h[3]).sort(), ['created', 'icon', 'id', 'log', 'name']);
});
t('card: counter text, desc line, points chip; weekly goal keeps its chip and hides the weekly counter', () => {
  const lg = L([TD, addDays(-1)]);
  let m = mk([hab({ log: lg, desc: 'Morning run', diff: 'hard' })]).main();
  assert.ok(m.includes('Today: 1') && m.includes('+8 pts') && m.includes('Morning run'), m.slice(0, 0));
  m = mk([hab({ log: lg, reset: 'monthly', freq: 2 })]).main();
  assert.ok(/This month: \d/.test(m) && m.includes('this week'), 'goal chip stays, month counter shows');
  m = mk([hab({ log: lg, reset: 'weekly', freq: 2 })]).main();
  assert.ok(m.includes('this week') && !m.includes('This week:'), 'no weekly counter when the goal chip is there');
  m = mk([hab({ log: lg, reset: 'weekly' })]).main();
  assert.ok(m.includes('This week:'));
  m = mk([hab()]).main();
  assert.ok(m.includes('Today: 0') && m.includes('+0 pts') && !m.includes('pl-dsc'));
});
t('Score header: sum of all habits, hidden without habits or points', () => {
  let m = mk([hab({ log: L([TD]), diff: 'hard' }), hab({ id: 2, log: L([TD, addDays(-1)]) })]).main();
  assert.ok(m.includes('Score 8'), 'sum');
  assert.ok(!mk([]).main().includes('Score'));
  assert.ok(!mk([hab()]).main().includes('Score'));
});
t('ES: sheet, card and Score', () => {
  const b = mk([hab({ log: L([TD]), diff: 'medium', reset: 'monthly', desc: 'Hola' })], 'es');
  const m = b.main();
  assert.ok(m.includes('Este mes: 1') && m.includes('+3 pts') && m.includes('Puntaje 3'), m.slice(0, 0));
  b.click('hedit', { id: '1' }); b.flush(); const s = b.sheet();
  for (const k of ['Descripción', 'Dificultad', 'Trivial', 'Fácil', 'Media', 'Difícil', 'El contador se reinicia', 'Cada día', 'Cada semana', 'Cada mes']) assert.ok(s.includes(k), k);
  const e = mk([hab({ log: L([TD]) }), hab({ id: 2, reset: 'weekly' })], 'es').main();
  assert.ok(e.includes('Hoy: 1') && e.includes('Esta semana: 0'));
  for (const [a, c] of [['Today: 2', 'Hoy: 2'], ['This week: 3', 'Esta semana: 3'], ['This month: 12', 'Este mes: 12']]) assert.equal(b.T.ev(`ts(${J(a)})`), c);
});
t('backup round trip keeps the fields', () => {
  const b = mk([hab({ desc: 'd', diff: 'trivial', reset: 'weekly' })]);
  const o = JSON.parse(b.T.ev('JSON.stringify(S)')).habits[0];
  assert.equal(o.desc, 'd'); assert.equal(o.diff, 'trivial'); assert.equal(o.reset, 'weekly');
});
console.log(`habit-fields: ${n} passed`);
