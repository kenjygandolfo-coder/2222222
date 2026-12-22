/* Dev-only test (forma-v226): Planner Dashboard redesign (Pending today, ring, today events, day panel, Open calendar, Mood).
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
t('Habits meter counts done habits; the Habits tile and Mark next are gone', () => {
  const H = [{ id: 1, name: 'Run', icon: '', created: 1, log: { [TK]: true } }, { id: 2, name: 'Read', icon: '', created: 2, log: {} }, { id: 3, name: 'Stretch', icon: '', created: 3, log: {} }];
  const b = mk([], 'en', { habits: H }); let m = b.main();
  assert.ok(/<span>Habits<\/span><span class="mut nf">1 \/ 3 /.test(m), 'Habits meter 1 / 3');
  assert.ok(!m.includes('Mark next') && !m.includes('class="tdh" data-sub="habits"') && !m.includes('goal-done'), 'no Habits tile');
  b.T.S().habits[1].log[TK] = true; b.T.S().habits[2].log[TK] = true; b.T.ev('render()'); b.flush();
  assert.ok(/<span>Habits<\/span><span class="mut nf">3 \/ 3 /.test(b.main()), 'Habits meter 3 / 3');
});
t('Next event, Now and Upcoming are gone; today events show as Calendar rows', () => {
  const ev = [{ id: 1, title: 'Gym', date: TK, time: '07:00', desc: '' }, { id: 2, title: 'Dentist', date: day(2), time: '09:30', desc: '' }];
  const m = mk([around()], 'en', { events: ev }).main();
  assert.ok(!m.includes('Next event') && !m.includes('Upcoming') && !m.includes('View all') && !m.includes('data-more="pdup"'), 'removed');
  assert.ok(!m.includes('data-sub="routine" data-tm="day"'), 'no Now tile');
  assert.ok(m.includes('data-a="evedit" data-id="1"') && !m.includes('data-id="2"><b'), 'only today events');
});
t('without blocks: today panel says so, no selector, no Go to Plan; with a routine: blocks, no selector', () => {
  let m = mk([]).main();
  assert.ok(m.includes('No blocks for this day') && !m.includes('id="tt_dsel"') && !m.includes('Go to Plan'), 'empty routine');
  const blk = around(); m = mk([blk]).main();
  assert.ok(m.includes('class="card rdv rdv-now"') && m.includes('Deep work') && !m.includes('id="tt_dsel"'), 'block shown');
});
t('no task title appears twice: Pending today only, none in the day panel', () => {
  const T = [{ id: 1, title: 'Pay rent', desc: '', prio: 'high', due: TK, remind: '', done: false, subtasks: [], created: 1 }, { id: 2, title: 'Call Ana', desc: '', prio: 'low', due: day(-2), remind: '', done: false, subtasks: [], created: 2 }, { id: 3, title: 'File taxes', desc: '', prio: 'low', due: TK, blk: 'x1', remind: '', done: false, subtasks: [], created: 3 }];
  for (const blocks of [[], [around()]]) {
    const m = mk(blocks, 'en', { tasks: T }).main().replace(/aria-label="[^"]*"/g, '');
    for (const x of ['Pay rent', 'Call Ana', 'File taxes']) assert.equal(m.split(x).length - 1, 1, x + ' once');
    assert.ok(!m.includes('data-a="ttask"') && !m.includes('Other tasks'), 'panel has no task rows');
  }
});
t('Open calendar selects today in week mode and opens the Calendar subsection', () => {
  const b = mk([]); assert.ok(b.main().includes('data-a="calopen"') && b.main().includes('Open calendar'));
  b.T.ev('calSel="2000-01-03";calWk=false'); b.click('calopen'); b.flush(); noErr(b);
  assert.equal(b.T.ev('subOf.planner'), 'calendar'); assert.equal(b.T.ev('calSel'), TK); assert.equal(b.T.ev('calWk'), true);
  assert.ok(b.main().includes('pl-cal'), 'calendar shown');
});
t('single tile (Mood) is wide', () => {
  const m = mk([around()]).main();
  assert.equal((m.match(/class="card tdt/g) || []).length + (m.match(/class="card tlast tdt/g) || []).length, 1, 'one tile');
  assert.ok(/class="card tlast tdt"><button type="button" class="tdh" data-sub="journal"/.test(m), 'Mood is .tlast');
});
t('Mood tile: logged mood or Log mood, opens Journal', () => {
  let m = mk([]).main();
  assert.ok(m.includes('data-sub="journal"') && m.includes('Log mood'));
  m = mk([], 'en', { journal: { [TK]: { mood: 4, text: '', updated: 1 } } }).main();
  assert.ok(m.includes('data-sub="journal"') && !m.includes('Log mood'), 'shows the logged mood');
});
t('Spanish text: every string of the dashboard has a translation', () => {
  const b = mk([around()], 'es', { events: [{ id: 1, title: 'Cena', date: TK, time: '20:00', desc: '' }] }), m = b.main();
  assert.equal(b.T.ev('LANG'), 'es');
  const pairs = [['Today', 'Hoy'], ['Pending today · 2', 'Pendientes de hoy · 2'], ['Add task', 'Agregar tarea'], ['Open calendar', 'Abrir calendario'], ['Log mood', 'Registrar ánimo'], ['Events', 'Eventos'], ['Habits', 'Hábitos'], ['Tasks', 'Tareas'], ['Overdue', 'Vencidas'], ['tasks left', 'tareas por hacer'], ['task left', 'tarea por hacer'], ['3 tasks left', '3 tareas por hacer'], ['All clear', 'Todo al día'], ['Add habit, event or note', 'Agregar hábito, evento o nota'], ['Add habit', 'Agregar hábito'], ['Add event', 'Agregar evento'], ['Add note', 'Agregar nota'], ['Mood', 'Estado de ánimo']];
  for (const [en, es] of pairs) assert.equal(b.T.ev('ts(' + JSON.stringify(en) + ')'), es, en);
  for (const x of ['Pending today', 'Open calendar', 'Log mood', 'aria-label="Add habit, event or note"']) assert.ok(m.includes(x), 'markup carries the source string ' + x);
});
console.log('dashboard-now ok (' + n + ')');
