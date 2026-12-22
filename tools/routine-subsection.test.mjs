/* Dev-only test (forma-v226): Planner > Routine shows the daily routine timeline, Planner > Journal does not.
   Run: node tools/routine-subsection.test.mjs */
import { assert, boot, base, noErr } from './sheet-harness.mjs';
const DATA = () => ({ tt: { n: 3, templates: [{ id: 't1', name: 'Weekday', blocks: [{ id: 'x1', title: 'Gym', icon: 'dumbbell', color: '#5C1A22', s: 480, e: 540 }] }], assign: {} } });
const mk = (sub, lang) => { const b = boot(base(Object.assign({ sec: 'planner', subOf: { planner: sub } }, DATA())), lang); b.T.goSection('planner'); b.T.ev('goSub(' + JSON.stringify(sub) + ')'); b.flush(); noErr(b); return b };
let n = 0;
const t = (name, f) => { try { f() } catch (e) { e.message = name + ': ' + e.message; throw e } n++; console.log('ok - ' + name) };

t('Routine shows the timeline with no Show/Hide button; Journal has none of it', () => {
  const r = mk('routine').main();
  assert.ok(r.includes('class="card tt"') && r.includes('id="ttw"') && r.includes('data-a="ttedit"') && r.includes('data-a="ttnow"') && r.includes('data-a="ttadd"'), 'timeline, edit, Now, add');
  assert.ok(!r.includes('data-a="ttopen"'), 'no Show/Hide');
  const j = mk('journal').main();
  assert.ok(j.includes('Journal') && !j.includes('class="card tt"') && !j.includes('id="ttw"') && !j.includes('data-a="ttedit"'), 'Journal has no timeline');
});
t('Routine has no tab of its own: it sits under Calendar, with the Calendar | Routine control', () => {
  const m = mk('routine').main();
  const ks = [...m.matchAll(/data-sub="(\w+)"/g)].map(x => x[1]);
  assert.deepEqual(ks, ['calendar', 'dashboard', 'tasks', 'habits', 'notes', 'calendar', 'routine']);
  assert.ok(/class="stb on" role="tab" data-sub="calendar"/.test(m), 'Routine marks the Calendar tab');
});
t('Spanish tab label is Rutina', () => {
  const b = mk('routine'); assert.equal(b.T.ev('D["Routine"]'), 'Rutina');
});
t('The block editor works in Routine; undo restores a deleted block', () => {
  const b = mk('routine');
  b.T.ev('ttSel="t1"');
  assert.equal(b.T.S().tt.templates[0].blocks.length, 1);
  b.click('ttedit', { id: 'x1' }); b.flush();
  assert.equal(b.T.SH && b.T.SH.id, 'ptb', 'editor opens as sheet panel');
  b.click('ttbdel'); b.flush();
  assert.equal(b.T.S().tt.templates[0].blocks.length, 0, 'block deleted');
  b.T.ev('undoDo(0)'); b.flush();
  assert.equal(b.T.S().tt.templates[0].blocks.length, 1, 'undo restored');
});
console.log('routine-subsection ok (' + n + ')');
