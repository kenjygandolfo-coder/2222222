/* Dev-only test (forma-v225): Planner Dashboard redesign (Pending today, ring, Habits, Next event, Now, Mood, Upcoming).
   Hours are computed from the current clock. Run: node tools/dashboard-now.test.mjs */
import { assert, boot, base, noErr } from './sheet-harness.mjs';
const nowMin = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes() };
const hhmm = m => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
const A = 'Mon Tue Wed Thu Fri Sat Sun'.split(' ');
const pad = x => String(x).padStart(2, '0');
const key = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const TK = key(new Date());
const day = k => { const d = new Date(TK + 'T00:00'); d.setDate(d.getDate() + k); return key(d) };
const TASKS = () => [{ id: 1, title: 'Pay rent', desc: '', prio: 'high', due: TK, remind: '', done: false, subtasks: [], created: 1 }, { id: 2, title: 'Call Ana', desc: '', prio: 'low', due: day(-2), remind: '', done: false, subtasks: [], created: 2 }];
const tt = blocks => ({ n: 3, templates: [{ id: 't1', name: 'Day', blocks }], assign: Object.fromEntries(A.map(d => [d, 't1'])) });
const mk = (blocks, lang, extra) => { const b = boot(base(Object.assign({ sec: 'planner', subOf: { planner: 'dashboard' }, tasks: TASKS(), tt: tt(blocks) }, extra || {})), lang); b.T.goSection('planner'); b.T.ev('goSub("dashboard")'); b.flush(); noErr(b); return b };
let n = 0;
const t = (name, f) => { try { f() } catch (e) { e.message = name + ': ' + e.message; throw e } n++; console.log('ok - ' + name) };
const around = () => { const m = nowMin(); return { id: 'x1', title: 'Deep work', icon: 'laptop', color: 'slate', s: Math.max(0, m - 30), e: Math.min(1440, m + 30) } };
const away = () => { const m = nowMin(); return m < 720 ? { id: 'x2', title: 'Later', icon: 'laptop', color: 'slate', s: m + 60, e: m + 120 } : { id: 'x2', title: 'Earlier', icon: 'laptop', color: 'slate', s: Math.max(0, m - 180), e: m - 60 } };

const ringN = m => (m.match(/<div class="ring"[^>]*>.*?<\/svg><b[^>]*>(.*?)<\/b>/s) || [])[1] || '';
const off = m => +m.match(/class="rga"[^>]*stroke-dashoffset="([\d.]+)"/)[1];
t('Pending today lists overdue and due-today tasks with a ttog checkbox; ticking one updates the ring and the meters', () => {
  const b = mk([]);
  let m = b.main();
  assert.ok(m.includes('Pending today · 2'), 'header with count');
  for (const id of [1, 2]) assert.ok(new RegExp(`<input type="checkbox" data-a="ttog" data-id="${id}"[^>]*aria-label="Toggle task complete"`).test(m), 'checkbox ' + id);
  assert.ok(m.includes('<span>Overdue</span> ·'), 'overdue says so in words');
  assert.ok(!/<label[^>]*>(?:(?!<\/label>).)*<(button|a)\b/.test(m.slice(m.indexOf('pl-trow'), m.indexOf('pl-trow') + 300)), 'no nested interactive element');
  assert.ok(ringN(m).startsWith('2<') && ringN(m).includes('tasks left'), 'ring shows 2 left');
  assert.equal(off(m).toFixed(1), (326.7).toFixed(1), 'arc empty with nothing done');
  b.fire('change', { dataset: { a: 'ttog', id: '1' } }); b.flush(); noErr(b);
  assert.equal(b.T.S().tasks.find(x => x.id == 1).done, true, 'task marked done');
  m = b.main();
  assert.ok(!m.includes('data-a="ttog" data-id="1"') && m.includes('data-a="ttog" data-id="2"'), 'redrawn without the done task');
  assert.ok(m.includes('Pending today · 1') && ringN(m).startsWith('1<') && ringN(m).includes('task left'), 'count and ring updated');
  assert.equal(off(m).toFixed(1), (326.7 * 0.5).toFixed(1), 'arc at one of two');
  assert.ok(/<span>Tasks<\/span><span class="mut nf">1 \/ 2 /.test(m), 'Tasks meter 1 / 2');
});
t('All clear with no pending tasks; the Pending today card is not drawn', () => {
  const b = mk([], 'en', { tasks: [{ id: 1, title: 'Done one', desc: '', prio: 'low', due: TK, remind: '', done: true, subtasks: [], created: 1 }] });
  const m = b.main();
  assert.ok(!m.includes('Pending today') && !m.includes('data-a="ttog"'), 'no pending card');
  assert.ok(m.includes('<b class="pd-ok">All clear</b>'), 'All clear in the ring');
  assert.equal(off(m), 0, 'full arc');
  assert.ok(/<span>Tasks<\/span><span class="mut nf">1 \/ 1 /.test(m), 'Tasks meter 1 / 1');
  assert.ok(mk([], 'en', { tasks: [] }).main().includes('All clear'), 'no tasks at all');
});
t('header: Today and the long date, no day arrows; Add task and the + menu reuse dadd', () => {
  const b = mk([]), m = b.main();
  assert.ok(m.includes('<div class="dbg"><div><h2 style="margin:0">Today</h2>') && !m.includes('data-a="dback"') && !m.includes('data-a="dnext"'));
  assert.ok(m.includes('data-a="dadd" data-v="task"') && m.includes('class="btn s tdlq" data-a="pdq"') && !m.includes('id="pdmenu"'), 'menu closed');
  b.click('pdq'); b.flush(); noErr(b);
  const o = b.main();
  for (const v of ['habit', 'event', 'note']) assert.ok(o.includes('data-a="dadd" data-v="' + v + '"'), 'menu ' + v);
  b.click('dadd', { v: 'note' }); b.flush(); noErr(b);
  assert.equal(b.T.ev('subOf.planner'), 'notes'); assert.equal(b.T.SH.id, 'pnt', 'new note sheet');
});
t('Habits tile: x/y, Mark next marks the first habit not done', () => {
  const H = [{ id: 1, name: 'Run', icon: '', created: 1, log: { [TK]: true } }, { id: 2, name: 'Read', icon: '', created: 2, log: {} }, { id: 3, name: 'Stretch', icon: '', created: 3, log: {} }];
  const b = mk([], 'en', { habits: H }); let m = b.main();
  assert.ok(m.includes('<b>1</b><span class="mut">/3</span>') && m.includes(' Read</span>') && m.includes('data-a="htog" data-id="2">Mark next'), 'next is Read');
  b.click('htog', { id: '2' }); b.flush(); noErr(b);
  assert.equal(!!b.T.S().habits[1].log[TK], true);
  m = b.main(); assert.ok(m.includes('data-a="htog" data-id="3">Mark next') && m.includes('<b>2</b><span class="mut">/3</span>'), 'moves on to Stretch');
  b.click('htog', { id: '3' }); b.flush();
  m = b.main(); assert.ok(!m.includes('Mark next') && m.includes('All done for today') && m.includes('goal-done'), 'all done');
  assert.ok(/<span>Habits<\/span><span class="mut nf">3 \/ 3 /.test(m), 'Habits meter');
});
t('Next event tile shows the next upcoming event, or No upcoming events', () => {
  const nowS = hhmm(nowMin());
  const later = nowMin() < 1380 ? hhmm(nowMin() + 30) : '', ev = [{ id: 1, title: 'Gone', date: TK, time: '00:00', desc: '' }, { id: 2, title: 'Dentist', date: day(2), time: '09:30', desc: '' }];
  if (later) ev.unshift({ id: 3, title: 'Soon', date: TK, time: later, desc: '' });
  const m = mk([], 'en', { events: ev }).main();
  const card = m.slice(m.indexOf('Next event'), m.indexOf('Next event') + 400);
  assert.ok(card.includes(later ? '>Soon<' : '>Dentist<'), 'next event is the first one still ahead: ' + card);
  assert.ok(!card.includes('Gone'), 'a passed event today is skipped');
  assert.ok(m.includes('Upcoming (3)') && m.includes('data-sub="calendar">View all'), 'upcoming row');
  const e = mk([], 'en', { events: [] }).main();
  assert.ok(e.includes('No upcoming events') && !e.includes('Upcoming (') && !e.includes('View all'), 'no events');
});
t('Now tile shows the current block and its end, and opens the routine subsection', () => {
  const blk = around(), b = mk([blk]), m = b.main();
  assert.ok(m.includes('<button type="button" class="tdh" data-sub="routine" data-tm="day"><span class="tdl">') && m.includes('<span class="pd-t">Deep work</span><span class="mut pd-s">until ' + hhmm(blk.e) + '</span>'), 'tile');
  b.T.ev('goSub("routine")'); b.flush();
  assert.ok(b.main().includes('id="ttw"'), 'routine timeline shown');
});
t('Now tile is absent without a current block or without blocks', () => {
  assert.ok(!mk([away()]).main().includes('class="tdh" data-sub="routine"'), 'block elsewhere in the day');
  assert.ok(!mk([]).main().includes('class="tdh" data-sub="routine"'), 'empty routine');
});
t('tiles pair up in two columns and an odd last tile is .tlast', () => {
  const three = mk([]).main(), four = mk([around()]).main();
  assert.equal((three.match(/class="card tlast tdt/g) || []).length, 1, 'three tiles: the last (Mood) is wide');
  assert.ok(/class="card tlast tdt"><button type="button" class="tdh" data-sub="journal"/.test(three), 'Mood is the wide one');
  assert.equal((four.match(/class="card tlast/g) || []).length, 0, 'four tiles: none');
});
t('Mood tile: logged mood or Log mood, opens Journal', () => {
  let m = mk([]).main();
  assert.ok(m.includes('data-sub="journal"') && m.includes('Log mood'));
  m = mk([], 'en', { journal: { [TK]: { mood: 4, text: '', updated: 1 } } }).main();
  assert.ok(m.includes('data-sub="journal"') && !m.includes('Log mood'), 'shows the logged mood');
});
t('Spanish text: every new string of the dashboard has a translation', () => {
  const blk = around(), b = mk([blk], 'es', { habits: [{ id: 1, name: 'Run', icon: '', created: 1, log: {} }], events: [{ id: 1, title: 'Cena', date: day(1), time: '20:00', desc: '' }] }), m = b.main();
  assert.equal(b.T.ev('LANG'), 'es');
  const pairs = [['Today', 'Hoy'], ['Pending today · 2', 'Pendientes de hoy · 2'], ['Add task', 'Agregar tarea'], ['Mark next', 'Marcar siguiente'], ['Next event', 'Próximo evento'], ['Now', 'Ahora'], ['until 18:30', 'hasta 18:30'], ['Upcoming (3)', 'Próximos (3)'], ['View all', 'Ver todo'], ['Log mood', 'Registrar ánimo'], ['Events', 'Eventos'], ['Habits', 'Hábitos'], ['Tasks', 'Tareas'], ['Overdue', 'Vencidas'], ['tasks left', 'tareas por hacer'], ['task left', 'tarea por hacer'], ['3 tasks left', '3 tareas por hacer'], ['All clear', 'Todo al día'], ['Add habit, event or note', 'Agregar hábito, evento o nota'], ['Add habit', 'Agregar hábito'], ['Add event', 'Agregar evento'], ['Add note', 'Agregar nota'], ['No upcoming events', 'Sin eventos próximos'], ['No habits yet', 'Aún no hay hábitos'], ['All done for today', 'Todo hecho por hoy'], ['Mood', 'Estado de ánimo']];
  for (const [en, es] of pairs) assert.equal(b.T.ev('ts(' + JSON.stringify(en) + ')'), es, en);
  for (const x of ['Pending today', 'Next event', 'Mark next', 'Log mood', 'aria-label="Add habit, event or note"', 'Upcoming (1)']) assert.ok(m.includes(x), 'markup carries the source string ' + x);
});
console.log('dashboard-now ok (' + n + ')');
