/* Dev-only test (forma-v226): the Planner bar shows 5 tabs; Journal and Bookmarks belong to Notes, Routine to Calendar.
   Run: node tools/planner-5-tabs.test.mjs */
import { assert, boot, base, noErr } from './sheet-harness.mjs';
const mk = (sub, lang) => { const b = boot(base({ sec: 'planner', subOf: { planner: sub } }), lang); b.T.goSection('planner'); b.flush(); noErr(b); return b };
let n = 0;
const t = (name, f) => { try { f() } catch (e) { e.message = name + ': ' + e.message; throw e } n++; console.log('ok - ' + name) };
const bar = m => (/<div class="subtabs"[\s\S]*?<\/div>/.exec(m) || [''])[0];
const tabs = m => [...bar(m).matchAll(/class="stb (on)?"[^>]*data-sub="(\w+)"/g)].map(x => [x[2], !!x[1]]);
const segs = m => [...m.matchAll(/<div class="seg seg2"[^>]*>([\s\S]*?)<\/div>/g)].map(x => [...x[1].matchAll(/class="btn (on)?" data-sub="(\w+)" aria-pressed="(\w+)"/g)].map(y => [y[2], !!y[1], y[3]]));
const tap = (b, sub, stb) => { const el = { dataset: { sub }, classList: { contains: c => stb && c == 'stb' }, closest: () => el, parentNode: {} }; for (const f of b.listeners.click || []) f({ target: { closest: () => el, classList: { contains: () => false } }, preventDefault() {}, composedPath: () => [] }); b.flush(); noErr(b) };
const sub = b => b.T.ev('subOf.planner');

t('the bar has 5 tabs in order', () => {
  assert.deepEqual(tabs(mk('dashboard').main()).map(x => x[0]), ['calendar', 'dashboard', 'tasks', 'habits', 'notes']);
});
t('each stored subOf key opens its view with the right tab selected', () => {
  const want = { dashboard: 'dashboard', tasks: 'tasks', notes: 'notes', habits: 'habits', routine: 'calendar', journal: 'notes', bookmarks: 'notes', calendar: 'calendar' };
  for (const k in want) { const m = mk(k).main(); assert.deepEqual(tabs(m).filter(x => x[1]).map(x => x[0]), [want[k]], k); assert.ok(/aria-selected="true"/.test(bar(m)), k) }
  assert.ok(mk('routine').main().includes('id="ttw"'), 'old routine value still shows the timeline');
  assert.ok(mk('journal').main().includes('id="jk_text"'), 'old journal value shows the editor');
});
t('Notes, Bookmarks and Journal show the Notes | Bookmarks | Journal control', () => {
  for (const k of ['notes', 'bookmarks', 'journal']) {
    const s = segs(mk(k).main());
    assert.equal(s.length, 1, k);
    assert.deepEqual(s[0].map(x => x[0]), ['notes', 'bookmarks', 'journal']);
    assert.deepEqual(s[0].filter(x => x[1]).map(x => x[0]), [k]);
    assert.deepEqual(s[0].filter(x => x[1]).map(x => x[2]), ['true']);
  }
});
t('Calendar and Routine show Calendar | Routine, once, with one + button on Calendar', () => {
  const c = mk('calendar').main(), r = mk('routine').main();
  assert.deepEqual(segs(c), [[['calendar', true, 'true'], ['routine', false, 'false']]]);
  assert.deepEqual(segs(r), [[['calendar', false, 'false'], ['routine', true, 'true']]]);
  assert.equal((c.match(/data-a="evnew"/g) || []).length, 1);
  assert.ok(c.indexOf('<h2>Calendar</h2>') < c.indexOf('class="seg seg2"'));
});
t('the segmented controls navigate; the group tab returns to the last child used', () => {
  const b = mk('notes');
  tap(b, 'journal'); assert.equal(sub(b), 'journal');
  tap(b, 'dashboard', true); assert.equal(sub(b), 'dashboard');
  tap(b, 'notes', true); assert.equal(sub(b), 'journal', 'Notes tab reopens Journal');
  tap(b, 'bookmarks'); assert.equal(sub(b), 'bookmarks');
  tap(b, 'notes'); assert.equal(sub(b), 'notes', 'segment Notes goes to notes, not the last child');
  tap(b, 'calendar', true); assert.equal(sub(b), 'calendar', 'no Calendar child used yet');
  tap(b, 'routine'); tap(b, 'tasks', true); tap(b, 'calendar', true); assert.equal(sub(b), 'routine');
  assert.ok(!JSON.stringify(b.T.S()).includes('PLLAST'), 'last child is not persisted');
});
t('existing shortcuts still reach their view', () => {
  const b = mk('dashboard');
  tap(b, 'routine'); assert.equal(sub(b), 'routine');
  tap(b, 'journal'); assert.equal(sub(b), 'journal');
  b.T.ev("goSub('bookmarks')"); b.flush(); assert.equal(sub(b), 'bookmarks');
});
t('Spanish labels', () => {
  const b = mk('calendar', 'es');
  assert.equal(b.T.ev('D["Calendar"]'), 'Calendario');
  assert.equal(b.T.ev('D["Routine"]'), 'Rutina');
  assert.equal(b.T.ev('D["Notes sections"]'), 'Secciones de notas');
  assert.equal(b.T.ev('D["Calendar view"]'), 'Vista del calendario');
});
console.log('planner-5-tabs ok (' + n + ')');
