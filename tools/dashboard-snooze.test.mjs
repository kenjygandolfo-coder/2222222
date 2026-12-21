/* Dev-only test (forma-v221): Snooze buttons (Today, Tomorrow) on the Planner Dashboard "Pending today" card.
   Run: node tools/dashboard-snooze.test.mjs */
import { assert, boot, base, noErr } from './sheet-harness.mjs';
const pad = x => String(x).padStart(2, '0');
const key = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const TK = key(new Date());
const day = k => { const d = new Date(TK + 'T00:00'); d.setDate(d.getDate() + k); return key(d) };
const task = o => Object.assign({ id: 1, title: 'Pay rent', desc: '', prio: 'med', due: TK, remind: '', done: false, subtasks: [], created: 1 }, o);
const mk = (tasks, lang) => { const b = boot(base({ sec: 'planner', subOf: { planner: 'dashboard' }, tasks }), lang); b.T.goSection('planner'); b.T.ev('goSub("dashboard")'); b.flush(); noErr(b); return b };
const get = (b, id) => b.T.S().tasks.find(x => x.id == id);
const ringN = m => (m.match(/<div class="ring"[^>]*>.*?<\/svg><b[^>]*>(.*?)<\/b>/s) || [])[1] || '';
const snz = (m, id, v) => m.includes(`data-a="tsnz" data-id="${id}" data-v="${v}"`);
let n = 0;
const t = (name, f) => { try { f() } catch (e) { e.message = name + ': ' + e.message; throw e } n++; console.log('ok - ' + name) };

t('overdue row has Today and Tomorrow; due-today row has only Tomorrow; buttons sit outside the label', () => {
  const m = mk([task({ id: 1, due: TK }), task({ id: 2, title: 'Call Ana', due: day(-2) })]).main();
  assert.ok(snz(m, 2, 0) && snz(m, 2, 1), 'overdue: both');
  assert.ok(snz(m, 1, 1) && !snz(m, 1, 0), 'today: only Tomorrow');
  assert.ok(m.includes('aria-label="Move Call Ana to today"') && m.includes('aria-label="Move Pay rent to tomorrow"'), 'aria-label carries the title');
  assert.ok(m.includes('>Today</button>') && m.includes('>Tomorrow</button>'));
  const rows = m.split('<div class="pl-tw">').slice(1);
  assert.equal(rows.length, 2);
  for (const r of rows) {
    const lab = r.slice(0, r.indexOf('</label>'));
    assert.ok(!/<(button|a)\b/.test(lab), 'no interactive element inside the label');
    assert.ok(r.indexOf('</label>') < r.indexOf('data-a="tsnz"'), 'buttons come after the label');
  }
});
t('overdue to Today: due is today, reminder shifts by the same days and keeps the time, row now has only Tomorrow', () => {
  const b = mk([task({ id: 2, due: day(-3), remind: day(-4) + 'T18:30' })]);
  b.click('tsnz', { id: '2', v: '0' }); b.flush(); noErr(b);
  const x = get(b, 2);
  assert.equal(x.due, TK); assert.equal(x.remind, day(-1) + 'T18:30'); assert.equal(x.done, false);
  const m = b.main();
  assert.ok(snz(m, 2, 1) && !snz(m, 2, 0) && !m.includes('Overdue'), 'row regrouped to due today');
  assert.ok(b.toast().innerHTML.includes('Moved to Today') && b.toast().innerHTML.includes('Undo'));
});
t('overdue to Tomorrow: the row leaves the card and the ring and Tasks meter update', () => {
  const b = mk([task({ id: 1, due: TK }), task({ id: 2, title: 'Call Ana', due: day(-2) })]);
  let m = b.main(); assert.ok(m.includes('Pending today · 2') && ringN(m).startsWith('2<'));
  b.click('tsnz', { id: '2', v: '1' }); b.flush(); noErr(b);
  assert.equal(get(b, 2).due, day(1));
  m = b.main();
  assert.ok(m.includes('Pending today · 1') && ringN(m).startsWith('1<') && ringN(m).includes('task left'), 'ring');
  assert.ok(!m.includes('data-id="2"'), 'row gone');
  assert.ok(b.toast().innerHTML.includes('Moved to Tomorrow'));
  b.click('tsnz', { id: '1', v: '1' }); b.flush();
  m = b.main(); assert.ok(!m.includes('Pending today') && m.includes('All clear'), 'last one moved: all clear');
});
t('due today to Tomorrow moves a reminder by one day; no remind stays empty; rep and rd untouched', () => {
  const b = mk([task({ id: 1, remind: TK + 'T08:00', rep: 'monthly', rd: 3 }), task({ id: 2, title: 'Plain' })]);
  b.click('tsnz', { id: '1', v: '1' }); b.click('tsnz', { id: '2', v: '1' }); b.flush(); noErr(b);
  const x = get(b, 1), y = get(b, 2);
  assert.equal(x.due, day(1)); assert.equal(x.remind, day(1) + 'T08:00'); assert.equal(x.rep, 'monthly'); assert.equal(x.rd, 3);
  assert.equal(y.due, day(1)); assert.equal(y.remind, '', 'no reminder is created');
});
t('Undo restores due and remind', () => {
  const b = mk([task({ id: 2, due: day(-3), remind: day(-4) + 'T18:30' })]);
  b.click('tsnz', { id: '2', v: '1' }); b.flush();
  const tok = b.toast().innerHTML.match(/data-tok="([^"]+)"/)[1];
  assert.equal(get(b, 2).due, day(1));
  b.click('tundo', { tok }); b.flush(); noErr(b);
  const x = get(b, 2); assert.equal(x.due, day(-3)); assert.equal(x.remind, day(-4) + 'T18:30');
  assert.ok(snz(b.main(), 2, 0), 'row is back with Today');
});
t('tapping a snooze button does not toggle the task or open the editor', () => {
  const b = mk([task({ id: 2, due: day(-1) })]);
  b.click('tsnz', { id: '2', v: '0' }); b.flush(); noErr(b);
  assert.equal(get(b, 2).done, false); assert.equal(b.T.ev('tedit'), null); assert.ok(!b.T.SH, 'no sheet');
});
t('month and year boundaries use calendar dates', () => {
  const b = mk([task({ id: 2, due: '2000-12-31', remind: '2000-12-30T07:05' })]);
  b.click('tsnz', { id: '2', v: '1' }); b.flush(); noErr(b);
  const x = get(b, 2), s = (a, c) => Math.round((Date.UTC(+c.slice(0, 4), +c.slice(5, 7) - 1, +c.slice(8, 10)) - Date.UTC(+a.slice(0, 4), +a.slice(5, 7) - 1, +a.slice(8, 10))) / 864e5);
  assert.equal(x.due, day(1)); assert.equal(s(x.remind.slice(0, 10), x.due), 1, 'remind stays one day before due'); assert.ok(x.remind.endsWith('T07:05'));
  assert.equal(b.T.ev('dayAdd("2026-12-31",1)'), '2027-01-01'); assert.equal(b.T.ev('dayAdd("2028-02-28",1)'), '2028-02-29');
});
t('Spanish: Hoy, Mañana, aria-label, toast Movida a hoy / mañana', () => {
  const b = mk([task({ id: 2, title: 'Llamar', due: day(-2) })], 'es');
  assert.equal(b.T.ts('Tomorrow'), 'Mañana'); assert.equal(b.T.ts('Today'), 'Hoy');
  assert.equal(b.T.ts('Move Llamar to tomorrow'), 'Mover Llamar a mañana'); assert.equal(b.T.ts('Move Llamar to today'), 'Mover Llamar a hoy');
  b.click('tsnz', { id: '2', v: '0' }); b.flush(); noErr(b);
  let h = b.toast().innerHTML; assert.ok(h.includes('Movida a hoy') && h.includes('Deshacer') && !h.includes('—'), h);
  b.click('tsnz', { id: '2', v: '1' }); b.flush();
  h = b.toast().innerHTML; assert.ok(h.includes('Movida a mañana'), h);
  assert.ok(!/Moved to/.test(h));
});
console.log(n + ' passed');
