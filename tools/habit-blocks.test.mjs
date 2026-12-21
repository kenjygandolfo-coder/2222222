/* Dev-only test (forma-v228): habits linked to routine blocks (h.blks). Normalization, sheet chips grouped by template,
   save drops orphan ids, Day view rows and progress, Other habits, the In: line on the card, Now tile, ES.
   Run: node tools/habit-blocks.test.mjs */
import { assert, boot, base, noErr, addDays, TD } from './sheet-harness.mjs';
let n = 0;
const t = (name, f) => { try { f() } catch (e) { e.message = name + ': ' + e.message; throw e } n++; console.log('ok - ' + name) };
const A = 'Mon Tue Wed Thu Fri Sat Sun'.split(' ');
const blk = (id, title, s, e, items) => Object.assign({ id, title, icon: 'laptop', color: 'slate', s, e }, items ? { items } : {});
const TT = () => ({ n: 9, templates: [
  { id: 'a', name: 'Alpha', blocks: [blk('x1', 'Morning', 420, 480, [{ id: 'i1', t: 'Stretch' }, { id: 'i2', t: 'Coffee' }]), blk('x2', 'Gym', 1080, 1140)] },
  { id: 'b', name: 'Beta', blocks: [blk('y1', 'Reading', 600, 630)] }],
  assign: Object.fromEntries(A.map(d => [d, 'a'])), over: {} });
const hab = o => Object.assign({ id: 1, name: 'Run', icon: '', created: 1, log: {} }, o);
const mk = (habits, lang, extra) => { const b = boot(base(Object.assign({ sec: 'planner', subOf: { planner: 'habits' }, habits, tt: TT() }, extra || {})), lang); b.T.goSection('planner'); b.T.ev('goSub("habits")'); b.flush(); noErr(b); return b };
const day = (b, k) => { b.T.ev('goSub("routine")'); b.click('ttmode', { v: 'day' }); b.flush(); for (let i = 0; i < Math.abs(k); i++) { b.click(k > 0 ? 'ttdnext' : 'ttdprev'); b.flush() } return b.main() };
const card = (m, title) => { const i = m.indexOf('<b>' + title + '</b>'); assert.ok(i > 0, title); const j = m.indexOf('<div class="card', i); return m.slice(i, j < 0 ? m.length : j) };
const norm = habits => { const b = boot(base({ habits }), 'en'); return b.T.S().habits };

t('normalization: strings only, de-duplicated, max 8, orphans kept, absent stays absent', () => {
  const h = norm([hab({ id: 1, blks: ['x1', 'x1', '', 7, null, 'gone', 'x2'] }), hab({ id: 2 }), hab({ id: 3, blks: [] }), hab({ id: 4, blks: 'x1' }),
    hab({ id: 5, blks: ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j'] })]);
  assert.equal(JSON.stringify(h[0].blks), '["x1","gone","x2"]');
  assert.ok(!('blks' in h[1]) && !('blks' in h[2]) && !('blks' in h[3]));
  assert.equal(h[4].blks.length, 8);
});
t('sheet: chips grouped by template with "title · HH:MM", aria-pressed, dirty tracking, omitted without blocks', () => {
  const b = mk([hab({ blks: ['x2'] })]); b.click('hedit', { id: '1' }); b.flush();
  const s = b.sheet();
  assert.ok(s.indexOf('id="hk_freq"') < s.indexOf('Routine blocks'), 'below the weekly goal');
  assert.ok(s.indexOf('Alpha') < s.indexOf('Morning · 07:00') && s.indexOf('Gym · 18:00') < s.indexOf('Beta') && s.indexOf('Beta') < s.indexOf('Reading · 10:00'), 'grouped');
  assert.ok(s.includes('data-a="hblk" data-v="x2" aria-pressed="true"') && s.includes('data-a="hblk" data-v="x1" aria-pressed="false"'));
  assert.equal(b.T.ev('plDirty("phb")'), false);
  b.click('hblk', { v: 'x1' }); b.flush();
  assert.equal(b.T.ev('plDirty("phb")'), true); assert.ok(b.sheet().includes('data-v="x1" aria-pressed="true"'));
  b.click('hblk', { v: 'x1' }); b.flush(); assert.equal(b.T.ev('plDirty("phb")'), false);
  const e = mk([hab()], 'en', { tt: { n: 1, templates: [{ id: 'a', name: 'A', blocks: [] }], assign: Object.fromEntries(A.map(d => [d, 'a'])), over: {} } });
  e.click('hedit', { id: '1' }); e.flush(); assert.ok(!e.sheet().includes('Routine blocks'));
});
t('save keeps linked ids, drops orphans, removes the field when empty', () => {
  const b = mk([hab({ blks: ['gone', 'x1'] })]); b.click('hedit', { id: '1' }); b.flush();
  b.click('hblk', { v: 'y1' }); b.flush(); b.click('hsave'); b.flush();
  assert.equal(JSON.stringify(b.T.S().habits[0].blks), '["x1","y1"]');
  b.click('hedit', { id: '1' }); b.flush(); b.click('hblk', { v: 'x1' }); b.click('hblk', { v: 'y1' }); b.click('hsave'); b.flush();
  assert.ok(!('blks' in b.T.S().habits[0]));
  const c = mk([hab({ blks: ['gone'] })]); c.click('hedit', { id: '1' }); c.flush(); c.click('hsave'); c.flush();
  assert.ok(!('blks' in c.T.S().habits[0]), 'only orphans: dropped on save');
});
t('new habit saved with blocks', () => {
  const b = mk([]); b.click('hnew'); b.flush(); b.set('hk_name', 'Read'); b.click('hblk', { v: 'y1' }); b.flush(); b.click('hsave'); b.flush();
  assert.equal(JSON.stringify(b.T.S().habits[0].blks), '["y1"]');
});
t('Day: habit shows inside its block (not in Other habits), counts in progress, toggles the shown date', () => {
  const b = mk([hab({ blks: ['x1', 'x2'] }), hab({ id: 2, name: 'Floss', log: { [TD]: true }, blks: ['x1'] })]);
  let m = day(b, 0);
  const mo = card(m, 'Morning'), gy = card(m, 'Gym');
  assert.ok(mo.includes('data-a="hday" data-id="1" data-d="' + TD + '"') && mo.includes('data-a="hedit" data-id="1"') && mo.includes('Run'));
  assert.ok(/data-id="2" data-d="[^"]+" checked/.test(mo) && !/data-id="1" data-d="[^"]+" checked/.test(mo));
  assert.ok(mo.includes('1/4') && gy.includes('0/1'), 'items 2 + habits 2 = 4, done 1');
  assert.ok(gy.includes('Run') && !m.includes('Other habits'));
  b.fire('change', { dataset: { a: 'hday', id: '1', d: TD } }); b.flush();
  assert.ok(b.T.S().habits[0].log[TD]); assert.ok(day(b, 0).includes('2/4'));
  b.fire('change', { dataset: { a: 'hday', id: '1', d: TD } }); b.flush(); assert.ok(!b.T.S().habits[0].log[TD]);
});
t('Day: marking on another date writes that date', () => {
  const b = mk([hab({ blks: ['x2'] })]); day(b, 1);
  const d1 = addDays(1); assert.ok(b.main().includes('data-d="' + d1 + '"'));
  b.fire('change', { dataset: { a: 'hday', id: '1', d: d1 } }); b.flush();
  const l = b.T.S().habits[0].log; assert.ok(l[d1] && !l[TD]);
});
t('Day: Other habits for unlinked, orphan and not-in-this-date routine; weekly chip', () => {
  const tt = TT(); tt.assign.Sun = 'b'; tt.assign.Mon = 'b'; tt.assign.Tue = 'b'; tt.assign.Wed = 'b'; tt.assign.Thu = 'b'; tt.assign.Fri = 'b'; tt.assign.Sat = 'b';
  const b = mk([hab({ name: 'Plain' }), hab({ id: 2, name: 'Orph', blks: ['gone'] }), hab({ id: 3, name: 'Alpha only', blks: ['x1'], freq: 3 }), hab({ id: 4, name: 'In beta', blks: ['y1'] })], 'en', { tt });
  const m = day(b, 0), oh = card(m, 'Other habits');
  assert.ok(oh.includes('Plain') && oh.includes('Orph') && oh.includes('Alpha only') && oh.includes('0/3 this week') && !oh.includes('In beta'));
  assert.ok(card(m, 'Reading').includes('In beta'));
  const e = mk([hab({ name: 'Solo' })], 'en', { tt: { n: 1, templates: [], assign: {}, over: {} } });
  assert.ok(card(day(e, 0), 'Other habits').includes('Solo'), 'no routine for the date');
});
t('Habits card: In: line with unique titles, max 2 and +n; hidden without links', () => {
  const tt = TT(); tt.templates[1].blocks.push(blk('y2', 'Gym', 700, 710), blk('y3', 'Walk', 800, 810));
  const b = mk([hab({ blks: ['x1', 'gone', 'x2', 'y2', 'y3'] }), hab({ id: 2, name: 'Bare' })], 'en', { tt });
  const m = b.main(); assert.ok(m.includes('In: Morning, Gym +1'), m.match(/pl-inb[^<]*/)?.[0]);
  assert.equal((m.match(/pl-inb/g) || []).length, 1);
});
t('Now tile counts the habits of the current block (also without checklist items)', () => {
  const tt = TT();
  tt.templates[0].blocks = [blk('n1', 'Focus', 0, 1440, [{ id: 'i1', t: 'A' }]), blk('n2', 'Free', 0, 1)];
  const b = mk([hab({ blks: ['n1'], log: { [TD]: true } }), hab({ id: 2, blks: ['n1'] })], 'en', { subOf: { planner: 'dashboard' }, tt });
  b.T.ev('goSub("dashboard")'); b.flush(); assert.ok(b.main().includes('aria-label="1 of 3">1/3'), 'items 0/1 + habits 1/2');
});
t('ES strings', () => {
  const b = mk([hab({ blks: ['x1'] })], 'es');
  assert.equal(b.T.ts('Other habits'), 'Otros hábitos');
  assert.ok(b.main().includes('En: Morning'));
  b.click('hedit', { id: '1' }); b.flush(); assert.ok(b.sheet().includes('Bloques de la rutina'));
});
console.log('habit-blocks ok (' + n + ')');
