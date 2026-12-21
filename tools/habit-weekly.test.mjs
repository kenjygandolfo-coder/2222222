/* Dev-only test (forma-v220): weekly habits (h.freq) and the month grid on Planner > Habits.
   Pure helpers habitWeek / habitWeekStreak, the frequency chip, the dashboard count and "Mark next", the Month disclosure, normState, EN and ES.
   Run: node tools/habit-weekly.test.mjs */
import { assert, boot, base, noErr, addDays, TD } from './sheet-harness.mjs';
let n = 0;
const t = (name, f) => { try { f() } catch (e) { e.message = name + ': ' + e.message; throw e } n++; console.log('ok - ' + name) };
const hab = (o) => Object.assign({ id: 1, name: 'Run', icon: '', created: 1, log: {} }, o);
const mk = (habits, sub, lang) => { const b = boot(base({ sec: 'planner', subOf: { planner: sub || 'habits' }, habits }), lang); b.T.goSection('planner'); b.T.ev(`goSub(${JSON.stringify(sub || 'habits')})`); b.flush(); noErr(b); return b };
const W = (b, log, f, hoy) => JSON.parse(b.T.ev(`JSON.stringify(habitWeek(${JSON.stringify(log)},${f},${JSON.stringify(hoy)}))`));
const WS = (b, log, f, hoy) => b.T.ev(`habitWeekStreak(${JSON.stringify(log)},${f},${JSON.stringify(hoy)})`);
const L = (o) => Object.fromEntries(o.map(k => [k, true]));
const b0 = mk([]);
/* 2026-03-02 is a Monday, 2026-03-08 the Sunday after it */
t('habitWeek: the week starts on Monday and a Sunday counts in the week before the next Monday', () => {
  const log = L(['2026-03-01', '2026-03-02', '2026-03-04']);
  assert.deepEqual(W(b0, log, 3, '2026-03-04'), { done: 2, target: 3, met: false }, 'Mon and Wed only; Sunday 03-01 belongs to the earlier week');
  assert.deepEqual(W(b0, log, 3, '2026-03-01'), { done: 1, target: 3, met: false }, 'Sunday is the last day of its week');
  assert.deepEqual(W(b0, L(['2026-03-02', '2026-03-03']), 2, '2026-03-08'), { done: 2, target: 2, met: true });
  assert.deepEqual(W(b0, L(['2026-03-09']), 1, '2026-03-08'), { done: 0, target: 1, met: false }, 'the following Monday is another week');
  assert.equal(W(b0, {}, 3, '2026-03-04').done, 0);
  assert.equal(W(b0, { '2026-03-02': false }, 1, '2026-03-04').done, 0, 'false entries do not count');
});
t('habitWeek: month and year borders and a daily or invalid frequency', () => {
  assert.equal(W(b0, L(['2025-12-29', '2026-01-01']), 2, '2026-01-02').done, 2, 'a week across New Year');
  assert.equal(W(b0, L(['2026-03-02']), 0, '2026-03-04').met, false, 'daily has no weekly target');
  assert.equal(W(b0, L(['2026-03-02']), 9, '2026-03-04').target, 0);
});
t('habitWeekStreak: consecutive met weeks; an unmet current week does not break the run; the met current week counts', () => {
  const prev = L(['2026-02-23', '2026-02-24', '2026-02-16', '2026-02-17']);
  assert.equal(WS(b0, prev, 2, '2026-03-04'), 2, 'current week has 0 of 2 and the two weeks before are met');
  assert.equal(WS(b0, Object.assign({ '2026-03-02': true }, prev), 2, '2026-03-04'), 2, 'current week 1 of 2 yet');
  assert.equal(WS(b0, Object.assign(L(['2026-03-02', '2026-03-03']), prev), 2, '2026-03-04'), 3, 'current week met adds one');
  assert.equal(WS(b0, L(['2026-02-23', '2026-02-24']), 2, '2026-03-04'), 1);
  assert.equal(WS(b0, L(['2026-02-16', '2026-02-17']), 2, '2026-03-04'), 0, 'a skipped week in between ends the run');
  assert.equal(WS(b0, {}, 2, '2026-03-04'), 0);
  assert.equal(WS(b0, prev, 0, '2026-03-04'), 0, 'daily habit has no week streak');
});
t('chip: weekly habit shows done/target and a week streak; no day streak chip', () => {
  const m = mk([hab({ freq: 1, log: { [TD]: true, [addDays(-7)]: true } })]).main();
  assert.ok(m.includes('1/1 this week'), 'chip');
  assert.ok(/1\/1 this week · \d+-week streak/.test(m), 'streak part: ' + (m.match(/pl-streak[^<]*<[^>]*>[^<]*/) || [''])[0]);
  assert.ok(!m.includes('day streak') && !m.includes('No streak yet'));
});
t('chip: unmet weekly habit with no streak is only done/target', () => {
  const m = mk([hab({ freq: 3, log: {} })]).main();
  assert.ok(m.includes('0/3 this week') && !m.includes('-week streak'));
});
t('chip in Spanish', () => {
  const m = mk([hab({ freq: 3, log: { [TD]: true } })], 'habits', 'es').main();
  assert.ok(m.includes('1/3 esta semana'), 'es chip');
  const m2 = mk([hab({ freq: 1, log: { [TD]: true } })], 'habits', 'es').main();
  assert.ok(/1\/1 esta semana · racha de \d+ semana/.test(m2));
});
t('daily habit (no freq) keeps the day streak chip and has no weekly text', () => {
  const m = mk([hab({ log: { [TD]: true, [addDays(-1)]: true } })]).main();
  assert.ok(m.includes('2-day streak') && !m.includes('this week'));
  assert.ok(m.includes('Mark done') || m.includes('Done today'));
});
t('Mark done and the 7-day strip still toggle for a weekly habit', () => {
  const b = mk([hab({ freq: 2 })]); b.click('htog', { id: '1' }); assert.ok(b.T.S().habits[0].log[TD]);
  b.click('hday', { id: '1', d: addDays(-2) }); assert.ok(b.T.S().habits[0].log[addDays(-2)]);
  b.click('htog', { id: '1' }); assert.ok(!b.T.S().habits[0].log[TD]);
});
t('dashboard: a weekly habit that met its goal counts as done and Mark next skips it', () => {
  const mon = b0.T.ev('habitMon(today())');
  /* two days of this week up to today; target 1 so it is met by one of them */
  const a = hab({ id: 1, name: 'Weekly', freq: 1, created: 1, log: { [TD]: true } });
  const c = hab({ id: 2, name: 'Daily', created: 2, log: {} });
  let m = mk([a, c], 'dashboard').main();
  assert.ok(m.includes('<b>1</b><span class="mut">/2</span>'), 'one of two done');
  assert.ok(m.includes('data-a="htog" data-id="2"'), 'Mark next points at the daily one');
  /* met earlier in the week and not marked today */
  const prevDay = addDays(-1) >= mon ? addDays(-1) : null;
  if (prevDay) {
    m = mk([hab({ id: 1, name: 'Weekly', freq: 1, created: 1, log: { [prevDay]: true } }), c], 'dashboard').main();
    assert.ok(m.includes('<b>1</b><span class="mut">/2</span>'), 'met without today still counts');
    assert.ok(m.includes('data-a="htog" data-id="2"') && !m.includes('data-a="htog" data-id="1"'), 'Mark next skips the met one');
  }
  m = mk([hab({ id: 1, freq: 3, created: 1, log: { [TD]: true } }), c], 'dashboard').main();
  assert.ok(m.includes('<b>1</b><span class="mut">/2</span>'));
});
t('dashboard: a weekly habit below its goal still counts as pending and a daily habit is unchanged', () => {
  const m = mk([hab({ id: 1, freq: 3, created: 1, log: {} }), hab({ id: 2, created: 2, log: { [TD]: true } })], 'dashboard').main();
  assert.ok(m.includes('<b>1</b><span class="mut">/2</span>') && m.includes('data-a="htog" data-id="1"'));
  const m2 = mk([hab({ id: 2, created: 2, log: { [TD]: true } })], 'dashboard').main();
  assert.ok(m2.includes('All done for today') && !m2.includes('Mark next'));
});
t('month: closed by default, buttons for every day of the month with aria, future disabled, today marked', () => {
  const b = mk([hab({ log: { [TD]: true } })]); const m = b.main();
  assert.ok(m.includes('data-more="hm:1"') && !/data-more="hm:1" open/.test(m) && m.includes('<summary>Month</summary>'));
  const dim = new Date(+TD.slice(0, 4), +TD.slice(5, 7), 0).getDate();
  const cells = m.match(/<button type="button" class="pl-md[^>]*>/g) || [];
  assert.equal(cells.length, dim, 'one button per day');
  const todayCell = cells.find(c => c.includes(`data-d="${TD}"`));
  assert.ok(todayCell.includes(' cur') && todayCell.includes('aria-pressed="true"') && /aria-label="[^"]+, done"/.test(todayCell) && !todayCell.includes('disabled'));
  const fut = cells.filter(c => c.slice(c.indexOf('data-d="') + 8, c.indexOf('data-d="') + 18) > TD);
  assert.equal(fut.length, dim - +TD.slice(8), 'future days'); assert.ok(fut.every(c => c.includes('disabled')));
  assert.ok(m.includes('<span aria-hidden="true">') && m.includes('role="group" aria-label="Current month"'));
});
t('month: remembers open state in moreOpen', () => {
  const b = mk([hab()]); b.T.ev('moreOpen["hm:1"]=true;render()'); b.flush();
  assert.ok(/data-more="hm:1" open/.test(b.main()));
});
t('month: tapping a day toggles it on and off and leaves other data alone', () => {
  const d1 = TD.slice(0, 8) + '01', b = mk([hab({ log: { [TD]: true } })]);
  b.click('hday', { id: '1', d: d1 }); assert.deepEqual(Object.keys(b.T.S().habits[0].log).sort(), [d1, TD].sort().filter((v, i, a) => a.indexOf(v) == i));
  b.click('hday', { id: '1', d: d1 }); assert.deepEqual(Object.keys(b.T.S().habits[0].log), d1 == TD ? [] : [TD]);
});
t('month: Spanish labels', () => {
  const m = mk([hab({ log: { [TD]: true } })], 'habits', 'es').main();
  assert.ok(m.includes('<summary>Mes</summary>') && m.includes('aria-label="Mes actual"') && /, hecho"/.test(m));
});
t('sheet: Repeat select has Every day plus 1 to 6 per week, loads the saved value, saves it and clears it', () => {
  const b = mk([hab({ freq: 3 })]); b.click('hedit', { id: '1' }); b.flush();
  const s = b.sheet();
  assert.ok(s.includes('id="hk_freq"') && s.includes('Every day') && s.includes('1× per week') && s.includes('6× per week'));
  assert.ok(s.includes('<option value="3" selected>3× per week</option>'));
  b.set('hk_freq', '5'); b.click('hsave'); b.flush(); assert.equal(b.T.S().habits[0].freq, 5);
  b.click('hedit', { id: '1' }); b.flush(); b.set('hk_freq', '0'); b.click('hsave'); b.flush();
  assert.ok(!('freq' in b.T.S().habits[0]), 'every day removes the field');
});
t('sheet: new habit with a frequency stores it; without one stores no field', () => {
  const b = mk([]); b.click('hnew'); b.flush(); b.set('hk_name', 'Swim'); b.set('hk_freq', '2'); b.click('hsave'); b.flush();
  assert.equal(b.T.S().habits[0].freq, 2);
  b.click('hnew'); b.flush(); b.set('hk_name', 'Read'); b.click('hsave'); b.flush();
  assert.ok(!('freq' in b.T.S().habits[1]));
});
t('sheet in Spanish', () => {
  const b = mk([hab({ freq: 1 })], 'habits', 'es'); b.click('hedit', { id: '1' }); b.flush(); const s = b.sheet();
  assert.ok(s.includes('Frecuencia') && s.includes('Todos los días') && s.includes('1 vez por semana') && s.includes('2 veces por semana'));
});
t('normState keeps valid freq, drops invalid, never adds it to daily habits; old habits load as daily', () => {
  const b = mk([hab({ id: 1, freq: 4 }), hab({ id: 2, freq: 7 }), hab({ id: 3, freq: 'x' }), hab({ id: 4, freq: 0 }), hab({ id: 5, freq: 2.5 }), hab({ id: 6 })]);
  const h = b.T.S().habits;
  assert.equal(h[0].freq, 4);
  for (const i of [1, 2, 3, 4, 5]) assert.ok(!('freq' in h[i]), 'dropped ' + i);
  const m = b.main();
  assert.ok(m.includes('0/4 this week'));
  assert.equal((m.match(/-day streak|No streak yet/g) || []).length, 5, 'the other five are daily');
});
t('backup round trip keeps freq', () => {
  const b = mk([hab({ freq: 6, log: { [TD]: true } })]);
  const out = JSON.parse(b.T.ev('JSON.stringify(S)'));
  assert.equal(out.habits[0].freq, 6);
});
console.log(`habit-weekly: ${n} passed`);
