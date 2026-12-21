/* Dev-only test (forma-v214): Planner Dashboard task checkboxes and the "Now" routine line.
   Hours are computed from the current clock. Run: node tools/dashboard-now.test.mjs */
import { assert, boot, base, noErr } from './sheet-harness.mjs';
const nowMin = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes() };
const hhmm = m => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
const A = 'Mon Tue Wed Thu Fri Sat Sun'.split(' ');
const TASKS = () => [{ id: 1, title: 'Pay rent', desc: '', prio: 'high', due: '', remind: '', done: false, subtasks: [], created: 1 }, { id: 2, title: 'Call Ana', desc: '', prio: 'low', due: '', remind: '', done: false, subtasks: [], created: 2 }];
const tt = blocks => ({ n: 3, templates: [{ id: 't1', name: 'Day', blocks }], assign: Object.fromEntries(A.map(d => [d, 't1'])) });
const mk = (blocks, lang) => { const b = boot(base({ sec: 'planner', subOf: { planner: 'dashboard' }, tasks: TASKS(), tt: tt(blocks) }), lang); b.T.goSection('planner'); b.T.ev('goSub("dashboard")'); b.flush(); noErr(b); return b };
let n = 0;
const t = (name, f) => { try { f() } catch (e) { e.message = name + ': ' + e.message; throw e } n++; console.log('ok - ' + name) };
const around = () => { const m = nowMin(); return { id: 'x1', title: 'Deep work', icon: 'laptop', color: 'slate', s: Math.max(0, m - 30), e: Math.min(1440, m + 30) } };
const away = () => { const m = nowMin(); return m < 720 ? { id: 'x2', title: 'Later', icon: 'laptop', color: 'slate', s: m + 60, e: m + 120 } : { id: 'x2', title: 'Earlier', icon: 'laptop', color: 'slate', s: Math.max(0, m - 180), e: m - 60 } };

t('each dashboard task has an accessible ttog checkbox; ticking it removes it from the card', () => {
  const b = mk([]);
  let m = b.main();
  for (const id of [1, 2]) assert.ok(new RegExp(`<input type="checkbox" data-a="ttog" data-id="${id}"[^>]*aria-label="Toggle task complete"`).test(m), 'checkbox ' + id);
  assert.ok(!/<label[^>]*>(?:(?!<\/label>).)*<(button|a)\b/.test(m.slice(m.indexOf('pl-trow'), m.indexOf('pl-trow') + 300)), 'no nested interactive element');
  b.fire('change', { dataset: { a: 'ttog', id: '1' } }); b.flush(); noErr(b);
  assert.equal(b.T.S().tasks.find(x => x.id == 1).done, true, 'task marked done');
  m = b.main();
  assert.ok(!m.includes('data-id="1"') && m.includes('data-id="2"'), 'card redrawn without the done task');
  assert.ok(m.includes('1 <span>Pending tasks</span>'), 'count updated');
});
t('Now line shows the current block with its end time and opens the routine subsection', () => {
  const blk = around(), b = mk([blk]), m = b.main();
  assert.ok(m.includes('<button type="button" class="pl-now" data-sub="routine"><span>Now:</span> <b>Deep work</b><span>, until ' + hhmm(blk.e) + '</span></button>'), 'line');
  assert.ok(m.indexOf('pl-now') < m.indexOf('<span>Pending tasks</span>'), 'above Tasks');
  b.T.ev('goSub("routine")'); b.flush();
  assert.ok(b.main().includes('id="ttw"'), 'routine timeline shown');
});
t('Now line is absent without a current block or without blocks', () => {
  assert.ok(!mk([away()]).main().includes('pl-now'), 'block elsewhere in the day');
  assert.ok(!mk([]).main().includes('pl-now'), 'empty routine');
});
t('Spanish text', () => {
  const blk = around(), b = mk([blk], 'es');
  assert.equal(b.T.ev('ts("Now:")'), 'Ahora:');
  assert.equal(b.T.ev('ts(", until 18:30")'), ', hasta 18:30');
});
console.log('dashboard-now ok (' + n + ')');
