/* Dev-only test (forma-v233): Planner Dashboard redesign (Pending today, week strip, day panel, View month, Mood; no hero ring or meters).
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

t('Pending today lists overdue and due-today tasks with a ttog checkbox; ticking one updates the count', () => {
  const b = mk([]);
  let m = b.main();
  assert.ok(m.includes('Pending today · 2'), 'header with count');
  for (const id of [1, 2]) assert.ok(new RegExp(`<input type="checkbox" data-a="ttog" data-id="${id}"[^>]*aria-label="Toggle task complete"`).test(m), 'checkbox ' + id);
  assert.ok(m.includes('<span>Overdue</span> ·'), 'overdue says so in words');
  assert.ok(!/<label[^>]*>(?:(?!<\/label>).)*<(button|a)\b/.test(m.slice(m.indexOf('pl-trow'), m.indexOf('pl-trow') + 300)), 'no nested interactive element');
  assert.ok(!m.includes('class="ring"') && !m.includes('bt-hero') && !m.includes('class="mtr'), 'no hero');
  b.fire('change', { dataset: { a: 'ttog', id: '1' } }); b.flush(); noErr(b);
  assert.equal(b.T.S().tasks.find(x => x.id == 1).done, true, 'task marked done');
  m = b.main();
  assert.ok(!m.includes('data-a="ttog" data-id="1"') && m.includes('data-a="ttog" data-id="2"'), 'redrawn without the done task');
  assert.ok(m.includes('Pending today · 1'), 'count updated');
});
t('No pending tasks: the Pending today card is not drawn', () => {
  const b = mk([], 'en', { tasks: [{ id: 1, title: 'Done one', desc: '', prio: 'low', due: TK, remind: '', done: true, subtasks: [], created: 1 }] });
  const m = b.main();
  assert.ok(!m.includes('Pending today') && !m.includes('data-a="ttog"'), 'no pending card');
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
t('View month opens the Calendar month view on the chosen day', () => {
  const b = mk([]); assert.ok(b.main().includes('data-a="calopen"') && b.main().includes('View month') && !b.main().includes('Open calendar'));
  b.T.ev('calSel="2000-01-03";calWk=true'); b.click('calopen'); b.flush(); noErr(b);
  assert.equal(b.T.ev('subOf.planner'), 'calendar'); assert.equal(b.T.ev('calSel'), TK); assert.equal(b.T.ev('calM'), TK.slice(0, 7)); assert.equal(b.T.ev('calWk'), false);
  assert.ok(b.main().includes('pl-cal') && b.main().includes('data-a="calprev" aria-label="Previous month"'), 'month view shown');
  const c = mk([]); c.click('pdday', { d: day(1) }); c.flush(); c.click('calopen'); c.flush(); noErr(c);
  assert.equal(c.T.ev('calSel'), day(1)); assert.equal(c.T.ev('calM'), day(1).slice(0, 7)); assert.equal(c.T.ev('calWk'), false);
});
t('order: date, Pending today, Add task, week strip, day panel, Mood; no hero; default subsection is Dashboard', () => {
  const m = mk([around()]).main(), at = x => m.indexOf(x);
  const o = [at('class="dbg"'), at('Pending today'), at('data-a="dadd" data-v="task"'), at('class="card pl-cal"'), at("Today's schedule"), at('data-sub="journal"')];
  assert.ok(o.every((x, i) => x >= 0 && (!i || x > o[i - 1])), JSON.stringify(o));
  assert.ok(m.includes('data-a="pdday"') && !m.includes('data-a="calday"') && !m.includes('data-a="calmode"'), 'dashboard actions, no month toggle');
  const d = boot(base({ sec: 'planner' })); d.T.goSection('planner'); d.flush(); noErr(d);
  assert.equal(d.T.ev('plSub()'), 'dashboard'); assert.equal(d.T.ev('failSub()'), 'dashboard');
  const u = boot(base({ sec: 'planner', subOf: { planner: 'zzz' } })); u.T.goSection('planner'); u.flush();
  assert.equal(u.T.ev('plSub()'), 'dashboard', 'unknown stored value falls to Dashboard');
});
t('strip: tapping another day shows its events and tasks without leaving the dashboard; today has no duplicated tasks', () => {
  const D = day(2), ev = [{ id: 7, title: 'Dentist', date: D, time: '09:30', desc: '' }, { id: 8, title: 'Gym', date: TK, time: '07:00', desc: '' }];
  const T = [{ id: 1, title: 'Pay rent', desc: '', prio: 'high', due: TK, remind: '', done: false, subtasks: [], created: 1 }, { id: 9, title: 'Book visa', desc: '', prio: 'low', due: D, remind: '', done: false, subtasks: [], created: 9 }];
  const b = mk([around()], 'en', { events: ev, tasks: T });
  let m = b.main().replace(/aria-label="[^"]*"/g, '');
  assert.equal(m.split('Pay rent').length - 1, 1, 'today task once'); assert.ok(m.includes('Gym') && !m.includes('Dentist') && !m.includes('Book visa'));
  b.click('pdday', { d: D }); b.flush(); noErr(b);
  assert.equal(b.T.ev('subOf.planner'), 'dashboard'); assert.equal(b.T.ev('dbSel'), D);
  m = b.main();
  assert.ok(m.includes('Dentist') && m.includes('Book visa') && !m.includes("Today's schedule"), 'events and task of that day, date title');
  assert.ok(m.includes('Pay rent') && m.includes('Pending today'), 'pending card stays');
  assert.ok(m.includes('<h3 style="margin:16px 0 8px">' + b.T.ev('fmtD(' + JSON.stringify(D) + ')') + '</h3>'), 'date title');
  b.click('pdday', { d: TK }); b.flush();
  assert.ok(b.main().includes("Today's schedule") && !b.main().includes('Book visa'));
});
t('strip: arrows move 7 days, independent of calSel; entering the dashboard resets to today', () => {
  const b = mk([]); b.T.ev('calSel="2000-01-03"');
  b.click('pdnext'); b.flush(); assert.equal(b.T.ev('dbSel'), day(7)); assert.equal(b.T.ev('calSel'), '2000-01-03');
  b.click('pdprev'); b.click('pdprev'); b.flush(); assert.equal(b.T.ev('dbSel'), day(-7));
  b.click('calday', { d: '2000-01-04' }); b.flush(); assert.equal(b.T.ev('dbSel'), day(-7), 'calendar taps leave the strip alone');
  b.T.ev('goSub("tasks")'); b.T.ev('goSub("dashboard")'); b.flush(); assert.equal(b.T.ev('dbSel'), null, 'reset on entry');
  b.T.ev('dbSel="2000-01-03"'); b.T.goSection('health'); b.T.goSection('planner'); b.flush(); assert.equal(b.T.ev('dbSel'), null, 'reset on section entry');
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
  const pairs = [['Today', 'Hoy'], ['Pending today · 2', 'Pendientes de hoy · 2'], ['Add task', 'Agregar tarea'], ['View month', 'Ver mes'], ['Log mood', 'Registrar ánimo'], ['Events', 'Eventos'], ['Habits', 'Hábitos'], ['Tasks', 'Tareas'], ['Overdue', 'Vencidas'], ['tasks left', 'tareas por hacer'], ['task left', 'tarea por hacer'], ['3 tasks left', '3 tareas por hacer'], ['All clear', 'Todo al día'], ['Add habit, event or note', 'Agregar hábito, evento o nota'], ['Add habit', 'Agregar hábito'], ['Add event', 'Agregar evento'], ['Add note', 'Agregar nota'], ['Mood', 'Estado de ánimo']];
  for (const [en, es] of pairs) assert.equal(b.T.ev('ts(' + JSON.stringify(en) + ')'), es, en);
  for (const x of ['Pending today', 'View month', 'Log mood', 'aria-label="Add habit, event or note"']) assert.ok(m.includes(x), 'markup carries the source string ' + x);
});
console.log('dashboard-now ok (' + n + ')');
