/* Dev-only test (forma-v232): Planner > Calendar opens first, with a Monday-Sunday week strip, markers (event dot, task ring, own-routine diamond),
   the selected day's events and routine panel, and Upcoming/Past folded. Dates are fixed except "today". Run: node tools/calendar-week-strip.test.mjs */
import { assert, boot, base, noErr, cssText } from './sheet-harness.mjs';
const A = 'Mon Tue Wed Thu Fri Sat Sun'.split(' ');
const blk = (id, title) => ({ id, title, icon: 'laptop', color: 'slate', s: 0, e: 1 });
const tt = (over, assign) => ({ n: 9, templates: [{ id: 'a', name: 'Alpha', blocks: [blk('x1', 'Alpha work')] }, { id: 'b', name: 'Beta', blocks: [blk('y1', 'Beta work')] }], assign: assign || Object.fromEntries(A.map(d => [d, 'a'])), over: over || {} });
const mk = (o, lang, sub = 'calendar') => { const b = boot(base(Object.assign({ sec: 'planner', subOf: { planner: sub }, tt: tt() }, o)), lang); b.T.goSection('planner'); b.flush(); noErr(b); return b };
const days = m => [...m.matchAll(/data-a="calday" data-d="([\d-]+)"/g)].map(x => x[1]);
const cell = (m, d) => m.match(new RegExp('<button[^>]*data-d="' + d + '"[^>]*>.*?</button>'))[0];
let n = 0;
const t = (name, f) => { try { f() } catch (e) { e.message = name + ': ' + e.message; throw e } n++; console.log('ok - ' + name) };

t('Calendar is the last tab; Dashboard is the default and an unknown stored value also opens it; a stored calendar opens Calendar', () => {
  for (const sp of [undefined, 'xyz']) {
    const d = mk({ subOf: sp ? { planner: sp } : {} });
    assert.equal(d.T.ev('failSub()'), 'dashboard'); assert.ok(/class="stb on" role="tab" data-sub="dashboard"/.test(d.main()), String(sp));
  }
  for (const sp of ['calendar']) {
    const b = mk({ subOf: sp ? { planner: sp } : {} }); const m = b.main();
    assert.deepEqual([...m.matchAll(/class="stb (on)?"[^>]*data-sub="(\w+)"/g)].map(x => x[2]), ['dashboard', 'tasks', 'habits', 'notes', 'calendar']);
    assert.ok(/class="stb on" role="tab" data-sub="calendar"/.test(m) && m.includes('class="pl-calg"'), String(sp));
    assert.equal(b.T.ev('failSub()'), 'calendar');
  }
});
t('starts on a week strip of seven days, Monday first, with today inside and the month toggle', () => {
  const b = mk({}); const m = b.main(), d = days(m);
  assert.equal(d.length, 7);
  assert.equal(new Date(d[0] + 'T00:00').getDay(), 1, 'Monday');
  assert.equal(new Date(d[6] + 'T00:00').getDay(), 0, 'Sunday');
  assert.ok(d.includes(b.T.ev('today()')) && /pl-cald[^"]* tod/.test(m));
  assert.ok(m.includes('aria-label="Previous week"') && m.includes('data-a="calmode">Month view<'));
  b.click('calmode'); const m2 = b.main();
  assert.ok(days(m2).length >= 28 && m2.includes('aria-label="Previous month"') && m2.includes('data-a="calmode">Week view<'));
  b.click('calmode'); assert.equal(days(b.main()).length, 7, 'back to the week');
  noErr(b);
});
t('the week arrows move 7 days across months; the month arrows still move months', () => {
  const b = mk({}); b.click('calday', { d: '2026-01-28' });
  assert.deepEqual(days(b.main()), ['2026-01-26', '2026-01-27', '2026-01-28', '2026-01-29', '2026-01-30', '2026-01-31', '2026-02-01']);
  b.click('calnext'); assert.equal(b.T.ev('calSel'), '2026-02-04'); assert.equal(b.T.ev('calM'), '2026-02');
  assert.equal(days(b.main())[0], '2026-02-02');
  b.click('calprev'); b.click('calprev'); assert.equal(b.T.ev('calSel'), '2026-01-21'); assert.equal(days(b.main())[0], '2026-01-19');
  b.click('calmode'); b.click('calnext'); assert.equal(b.T.ev('calM'), '2026-02'); assert.equal(b.T.ev('calSel'), '2026-01-21', 'month arrows leave the selected day');
  noErr(b);
});
t('own routine gets a diamond marker, in the label too, and a stale id gets none (en and es)', () => {
  for (const lang of ['en', 'es']) {
    const b = mk({ tt: tt({ '2026-01-27': 'b', '2026-01-28': 'gone' }), events: [{ id: 1, title: 'Dentist', date: '2026-01-27', time: '', desc: '' }], tasks: [{ id: 2, title: 'Rent', desc: '', prio: 'med', due: '2026-01-27', done: false, created: 1, subtasks: [] }] }, lang);
    b.click('calday', { d: '2026-01-27' }); const m = b.main(), c = cell(m, '2026-01-27');
    assert.ok(c.includes('<i class="rr" aria-hidden="true"></i>') && c.includes('<i aria-hidden="true"></i>') && c.includes('<i class="pt" aria-hidden="true"></i>'), 'dot, ring and diamond');
    assert.ok(c.includes(lang == 'es' ? ', rutina propia' : ', own routine') && /aria-label="[^"]*(1 event|1 evento)[^"]*(1 task due|1 tarea pendiente)[^"]*(own routine|rutina propia)/.test(c));
    assert.ok(!cell(m, '2026-01-28').includes('class="rr"') && !cell(m, '2026-01-26').includes('class="rr"'));
    b.click('calmode'); assert.ok(cell(b.main(), '2026-01-27').includes('class="rr"'), 'also in the month grid');
  }
  assert.ok(/\.pl-cald i\.rr\{[^}]*rotate\(45deg\)/.test(cssText) && /i\.pt\{[^}]*box-shadow:inset/.test(cssText), 'shapes differ: dot, ring, diamond');
});
t('a future day shows its events and the routine panel, with the date picker of that day and no day arrows', () => {
  const d = '2026-03-12', b = mk({ events: [{ id: 1, title: 'Trip', date: d, time: '', desc: '' }], tasks: [{ id: 2, title: 'Pack', desc: '', prio: 'med', due: d, done: false, created: 1, subtasks: [] }] });
  b.click('calday', { d }); const m = b.main();
  assert.ok(m.includes('Trip') && m.includes('data-a="evedit" data-id="1"'), 'event row is editable');
  assert.ok(m.includes('Alpha work') && m.includes('data-a="ttit" data-d="' + d + '"'), 'blocks with checklist for that date');
  assert.ok(m.includes('Pack') && m.includes('data-a="ttog" data-id="2"'), 'dated task');
  assert.ok(m.includes('id="tt_dsel" data-d="' + d + '"') && !m.includes('ttdprev') && !m.includes('ttdnext') && !m.includes('data-a="ttmode"'));
  assert.ok(m.indexOf('Trip') < m.indexOf('Alpha work'));
  b.fire('change', { id: 'tt_dsel', value: 'b', dataset: { d } }); b.flush();
  assert.equal(b.T.S().tt.over[d], 'b', 'the select writes the override for the selected day'); assert.ok(b.main().includes('Beta work') && b.main().includes('This date only'));
  noErr(b);
});
t('a day without routine keeps events, other tasks and habits; Go to Plan opens Routine in Plan mode', () => {
  const d = '2026-03-12', b = mk({ events: [{ id: 1, title: 'Trip', date: d, time: '', desc: '' }], tasks: [{ id: 2, title: 'Pack', desc: '', prio: 'med', due: d, done: false, created: 1, subtasks: [] }], habits: [{ id: 3, name: 'Run', icon: 'flame', created: 1, log: {} }] });
  b.T.ev('S.tt.assign={}'); b.click('calday', { d }); const m = b.main();
  assert.ok(m.includes('No routine for this day') && m.includes('Trip') && m.includes('Other tasks') && m.includes('Pack') && m.includes('Other habits') && m.includes('Run'));
  assert.ok(m.includes('data-a="calplan"'));
  b.T.ev("ttMode='day'"); b.click('calplan'); const r = b.main();
  assert.equal(b.T.ev('subOf.planner'), 'routine'); assert.equal(b.T.ev('ttMode'), 'plan'); assert.ok(r.includes('id="ttw"') && !r.includes('calplan'));
  noErr(b);
});
t('Routine keeps its last mode when opened from the Calendar | Routine control', () => {
  const b = mk({}); b.T.ev("ttMode='day'"); b.click('calday', { d: '2026-03-12' }); b.T.ev("goSub('routine')"); b.flush();
  assert.ok(b.main().includes('ttdprev'), 'Day mode kept');
});
t('Upcoming and Past are folded and closed by default, after the day panel', () => {
  const b = mk({ events: [{ id: 1, title: 'Old', date: '2020-01-01', time: '', desc: '' }, { id: 2, title: 'Later', date: '2099-01-01', time: '', desc: '' }] }); const m = b.main();
  for (const k of ['calup', 'calpast']) assert.ok(new RegExp('<details class="card wd tdfin" data-more="' + k + '">').test(m), k + ' closed');
  assert.ok(m.indexOf('data-more="calup"') > m.indexOf('Alpha work') && m.indexOf('data-more="calpast"') > m.indexOf('data-more="calup"'));
  assert.ok(m.includes('<span>Upcoming (1)</span>') && m.includes('<span>Past (1)</span>'));
  b.T.ev("moreOpen.calup=true"); b.T.render(); assert.ok(/data-more="calup" open>/.test(b.main()), 'open state is remembered');
  const e = mk({ events: [] }); assert.ok(!e.main().includes('data-more="calup"') && !e.main().includes('data-more="calpast"'));
});
t('Spanish: new strings translate', () => {
  const b = mk({}, 'es');
  for (const k of ['Previous week', 'Next week', 'Month view', 'Week view', 'Calendar', 'Routine']) assert.notEqual(b.T.ts(k), k, k);
  assert.equal(b.T.ts('Upcoming (3)'), 'Próximos (3)');
});
console.log('calendar-week-strip ok (' + n + ')');
