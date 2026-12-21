/* Dev-only test: Planner > Routine puts the timeline first, Routine settings (closed) after it, and scrolls once to the current time on entry.
   Run: node tools/routine-timeline-first.test.mjs */
import { assert, boot, base, noErr } from './sheet-harness.mjs';
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const DATA = (two, today = true) => {
  const templates = [{ id: 't1', name: 'Weekday', blocks: [{ id: 'x1', title: 'Gym', icon: 'dumbbell', color: '#5C1A22', s: 480, e: 540 }] }];
  if (two) templates.push({ id: 't2', name: 'Weekend', blocks: [] });
  const assign = {}; DAYS.forEach(d => { assign[d] = today ? 't1' : 't2' });
  return { tt: { n: 3, templates, assign } };
};
const mk = (o = {}) => { const b = boot(base(Object.assign({ sec: 'planner', subOf: { planner: 'calendar' } }, DATA(o.two, o.today))), o.lang); b.T.goSection('planner'); b.flush(); return b };
const enter = b => { b.T.ev('goSub("routine")'); b.flush(); noErr(b) };
let n = 0;
const t = (name, f) => { try { f() } catch (e) { e.message = name + ': ' + e.message; throw e } n++; console.log('ok - ' + name) };

t('order: help line, chips, Add/Now, timeline, then Routine settings', () => {
  const b = mk({ two: true }); enter(b); const m = b.main();
  const at = s => { const i = m.indexOf(s); assert.ok(i >= 0, 'missing ' + s); return i };
  const o = [at('Plan an ideal day'), at('class="chips"'), at('data-a="ttadd"'), at('data-a="ttnow"'), at('id="ttw"'), at('data-more="ttset"'), at('id="tt_name"'), at('data-a="ttday"'), at('data-a="ttdel"')];
  assert.deepEqual(o, [...o].sort((x, y) => x - y), 'order');
});
t('settings is closed by default and its state lives in moreOpen', () => {
  const b = mk(); enter(b);
  assert.ok(/<details class="wd" data-more="ttset">/.test(b.main()), 'closed');
  b.T.ev('moreOpen.ttset=true'); b.T.ev('render()'); b.flush();
  assert.ok(/<details class="wd" data-more="ttset" open>/.test(b.main()), 'open survives a render');
  b.T.ev('ttSel="t1"'); b.T.ev('render()'); b.flush();
  assert.ok(/data-more="ttset" open/.test(b.main()), 'still open');
});
t('Delete routine only with more than one routine, inside settings', () => {
  const one = mk(); enter(one); assert.ok(!one.main().includes('data-a="ttdel"'), 'one routine: none');
  const two = mk({ two: true }); enter(two); const m = two.main();
  assert.ok(m.indexOf('data-a="ttdel"') > m.indexOf('data-more="ttset"'), 'two: inside settings');
});
t('entering Routine scrolls once to #ttn minus 200px, no animation', () => {
  const b = mk(); b.scrolls.length = 0; enter(b);
  const s = b.scrolls.filter(a => a[0] && typeof a[0] == 'object');
  assert.equal(s.length, 1, 'one scroll');
  assert.deepEqual([s[0][0].top, s[0][0].left, s[0][0].behavior], [440, 0, 'instant']);
});
t('reduced motion: behavior auto', () => {
  const b = boot(base(Object.assign({ sec: 'planner', subOf: { planner: 'calendar' } }, DATA())), 'en', { reduced: true }); b.T.goSection('planner'); b.flush(); b.scrolls.length = 0; enter(b);
  assert.equal(b.scrolls.find(a => typeof a[0] == 'object')[0].behavior, 'auto');
});
t('a later render (drag, save, edit, rename) does not scroll again', () => {
  const b = mk(); enter(b); b.scrolls.length = 0;
  b.T.ev('render()'); b.T.ev('save();render()'); b.click('ttday', { d: 'Mon' }); b.flush();
  assert.equal(b.scrolls.length, 0, 'no scroll');
});
t('no scroll when the shown routine is not today\'s, or for other sub-sections', () => {
  const b = mk({ two: true }); b.T.ev('ttSel="t2"'); b.scrolls.length = 0; enter(b);
  assert.equal(b.scrolls.filter(a => typeof a[0] == 'object').length, 0, 'other routine');
  const c = mk(); c.scrolls.length = 0; c.T.ev('goSub("journal")'); c.flush();
  assert.equal(c.scrolls.length, 0, 'journal');
});
t('entering again scrolls again (flag re-armed on entry)', () => {
  const b = mk(); enter(b); b.T.ev('goSub("calendar")'); b.flush(); b.scrolls.length = 0; enter(b);
  assert.equal(b.scrolls.filter(a => typeof a[0] == 'object').length, 1);
});
t('Spanish: Ajustes de la rutina and the moved fields', () => {
  const b = mk({ lang: 'es' }); enter(b);
  assert.equal(b.T.ev('D["Routine settings"]'), 'Ajustes de la rutina');
  assert.equal(b.T.ev('D["Routine name"]'), 'Nombre de la rutina');
  assert.equal(b.T.ev('D["Use on these days"]'), 'Usar en estos días');
  assert.ok(b.main().includes('Routine settings') || b.main().includes('Ajustes de la rutina'), 'summary present');
});
console.log('routine-timeline-first ok (' + n + ')');
