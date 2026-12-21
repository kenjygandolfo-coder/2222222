/* Dev-only test (forma-v225): Planner > Routine overrides (S.tt.over), day shortcuts, "Only on a date", the list and the Day select.
   Dates are built from the real clock. Run: node tools/routine-overrides.test.mjs */
import fs from 'node:fs';
import { assert, boot, base, noErr } from './sheet-harness.mjs';
const src = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const m0 = src.match(/\/\* TT-PURE-START \*\/([\s\S]*?)\/\* TT-PURE-END \*\//);
const T = new Function(m0[1] + 'return{ttFor,ttAssign,ttDelTpl,ttNorm,ttOver,ttDays,TT_DAYS}')();
const pad = x => String(x).padStart(2, '0');
const key = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const TK = key(new Date());
const dayOf = k => { const d = new Date(TK + 'T00:00'); d.setDate(d.getDate() + k); return key(d) };
const A = 'Mon Tue Wed Thu Fri Sat Sun'.split(' ');
const nowMin = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes() };
const blk = (id, title, s, e) => ({ id, title, icon: 'laptop', color: 'slate', s, e });
const mkTT = (over, extra) => Object.assign({ n: 9, templates: [{ id: 'a', name: 'Alpha', blocks: [blk('x1', 'Alpha work', 0, 1)] }, { id: 'b', name: 'Beta', blocks: [blk('y1', 'Beta work', 0, 1)] }], assign: Object.fromEntries(A.map(d => [d, 'a'])), over }, extra);
const mk = (over, lang, sub = 'routine') => { const b = boot(base({ sec: 'planner', subOf: { planner: sub }, tt: mkTT(over) }), lang); b.T.goSection('planner'); b.T.ev('goSub(' + JSON.stringify(sub) + ')'); b.flush(); noErr(b); return b };
const dq = (a, e, m) => assert.equal(JSON.stringify(a), JSON.stringify(e), m);
const pick = (b, id) => { b.click('ttpick', { id }); b.flush() };
const setDate = (b, v) => { b.set('tt_od', v); b.fire('change', b.el('tt_od')); b.flush() };
const sel = (b, v) => { b.set('tt_dsel', v); b.fire('change', b.el('tt_dsel')); b.flush() };
let n = 0;
const t = (name, f) => { try { f() } catch (e) { e.message = name + ': ' + e.message; throw e } n++; console.log('ok - ' + name) };

t('over wins over assign and the weekday rule returns when it is removed; no over behaves as before', () => {
  const tt = mkTT({ '2026-11-09': 'b' });
  assert.equal(T.ttFor(tt, '2026-11-09').id, 'b');
  assert.equal(T.ttFor(tt, '2026-11-16').id, 'a');
  T.ttOver(tt, '2026-11-09', null);
  assert.equal(T.ttFor(tt, '2026-11-09').id, 'a');
  assert.equal(T.ttFor(mkTT(undefined), '2026-11-09').id, 'a', 'missing over');
  const o = mkTT({ '2026-11-09': 'gone' });
  assert.equal(T.ttFor(o, '2026-11-09').id, 'a', 'unknown template falls back');
  T.ttOver(tt, '2026-11-10', 'nope'); assert.ok(!('2026-11-10' in tt.over), 'unknown template is not written');
});
t('ttNorm keeps valid over, drops bad dates and unknown templates, adds {} to old data', () => {
  const r = T.ttNorm(JSON.parse(JSON.stringify(mkTT({ '2026-11-09': 'b', '2026-13-01': 'a', '2026-02-30': 'a', 'x': 'a', '2026-11-10': 'zzz', '2026-11-11': 5 }))));
  dq(r.over, { '2026-11-09': 'b' });
  dq(T.ttNorm(mkTT(undefined)).over, {}); dq(T.ttNorm(mkTT([1, 2])).over, {}); dq(T.ttNorm(mkTT('s')).over, {});
  dq(T.ttNorm(JSON.parse(JSON.stringify(r))), r, 'idempotent');
  dq(T.ttNorm(null).over === undefined ? {} : T.ttNorm(null).over, {}, 'default has no entries');
});
t('deleting a template clears the over entries that pointed at it', () => {
  const tt = mkTT({ '2026-11-09': 'b', '2026-11-10': 'a' });
  assert.equal(T.ttDelTpl(tt, 'b'), true);
  dq(tt.over, { '2026-11-10': 'a' });
});
t('ttDays: all, Mon-Fri and Sat-Sun', () => {
  const tt = mkTT({});
  T.ttDays(tt, 'wk', 'b'); dq(A.map(d => tt.assign[d]), ['b', 'b', 'b', 'b', 'b', 'a', 'a']);
  T.ttDays(tt, 'we', 'b'); dq(A.map(d => tt.assign[d]), ['b', 'b', 'b', 'b', 'b', 'b', 'b']);
  T.ttDays(tt, 'all', 'a'); dq(A.map(d => tt.assign[d]), A.map(() => 'a'));
});
t('Plan: three shortcuts assign the shown routine in one tap', () => {
  const b = mk({});
  const r = b.main();
  assert.ok(r.includes('data-a="ttdays" data-v="all">All days<') && r.includes('data-v="wk">Mon–Fri<') && r.includes('data-v="we">Sat–Sun<'), 'buttons');
  pick(b, 'b'); b.click('ttdays', { v: 'wk' }); b.flush(); noErr(b);
  dq(A.map(d => b.T.S().tt.assign[d]), ['b', 'b', 'b', 'b', 'b', 'a', 'a']);
  b.click('ttdays', { v: 'we' }); b.flush(); dq(A.map(d => b.T.S().tt.assign[d]), A.map(() => 'b'));
  pick(b, 'a'); b.click('ttdays', { v: 'all' }); b.flush(); dq(A.map(d => b.T.S().tt.assign[d]), A.map(() => 'a'));
  assert.ok(r.includes('data-a="ttday" data-d="Mon"') && r.includes('id="tt_name"'), 'existing controls kept');
});
t('Only on a date: Apply writes over for the shown routine; past dates are rejected; the list shows it', () => {
  const b = mk({});
  assert.ok(b.main().includes('Only on a date') && b.main().includes('id="tt_od"') && b.main().includes('data-a="ttover">Apply<'));
  assert.ok(!b.main().includes('Dates with their own routine'), 'no list when empty');
  pick(b, 'b');
  setDate(b, dayOf(-1)); b.click('ttover'); b.flush(); noErr(b);
  dq(b.T.S().tt.over, {}, 'past rejected');
  setDate(b, dayOf(3)); b.click('ttover'); b.flush(); noErr(b);
  dq(b.T.S().tt.over, { [dayOf(3)]: 'b' });
  const r = b.main();
  assert.ok(r.includes('Dates with their own routine') && r.includes('>Beta<') && new RegExp('data-a="ttovdel" data-d="' + dayOf(3) + '"').test(r), 'list');
  assert.ok(/class="btn s t" style="flex:none;min-height:44px" data-a="ttovdel"/.test(r), '44px remove');
});
t('Only on a date: today is accepted', () => {
  const b = mk({}); pick(b, 'b'); b.click('ttover'); b.flush();
  dq(b.T.S().tt.over, { [TK]: 'b' });
});
t('List: only dates from today on, sorted; remove clears one and hides the section', () => {
  const b = mk({ [dayOf(-2)]: 'b', [dayOf(5)]: 'b', [TK]: 'b' });
  const r = b.main();
  assert.ok(!r.includes('data-d="' + dayOf(-2) + '"') && r.indexOf('data-d="' + TK + '"') < r.indexOf('data-d="' + dayOf(5) + '"'), 'past hidden, order');
  b.click('ttovdel', { d: dayOf(5) }); b.flush(); b.click('ttovdel', { d: TK }); b.flush(); noErr(b);
  dq(b.T.S().tt.over, { [dayOf(-2)]: 'b' });
  assert.ok(!b.main().includes('Dates with their own routine'), 'hidden when empty');
});
t('Day: select changes the routine of that date only; mark and Back to default', () => {
  const b = mk({}); b.click('ttmode', { v: 'day' }); b.flush(); noErr(b);
  let r = b.main();
  assert.ok(r.includes('id="tt_dsel"') && /<option value="a" selected>Alpha/.test(r) && !r.includes('This date only') && !r.includes('Back to default'), 'plain');
  sel(b, 'b'); noErr(b);
  dq(b.T.S().tt.over, { [TK]: 'b' });
  r = b.main();
  assert.ok(/<option value="b" selected>Beta/.test(r) && r.includes('This date only') && r.includes('data-a="ttovdel" data-d="' + TK + '"') && r.includes('Beta work') && !r.includes('Alpha work'), 'override shown');
  b.click('ttdnext'); b.flush(); r = b.main();
  assert.ok(/<option value="a" selected>/.test(r) && !r.includes('This date only'), 'next day untouched');
  b.click('ttdprev'); b.flush();
  b.click('ttovdel', { d: TK }); b.flush(); noErr(b);
  dq(b.T.S().tt.over, {});
  assert.ok(b.main().includes('Alpha work') && !b.main().includes('Back to default'), 'back to default');
  sel(b, 'b'); sel(b, 'a'); dq(b.T.S().tt.over, {}, 'choosing the default again leaves no override');
});
t('Dashboard Now follows over for today', () => {
  const m = nowMin(), s = Math.max(0, m - 10), e = Math.min(1440, m + 20);
  const tt = { n: 9, templates: [{ id: 'a', name: 'Alpha', blocks: [blk('x1', 'Alpha work', s, e)] }, { id: 'b', name: 'Beta', blocks: [blk('y1', 'Beta work', s, e)] }], assign: Object.fromEntries(A.map(d => [d, 'a'])), over: { [TK]: 'b' } };
  const b = boot(base({ sec: 'planner', subOf: { planner: 'dashboard' }, tt }), 'en'); b.T.goSection('planner'); b.T.ev('goSub("dashboard")'); b.flush(); noErr(b);
  const r = b.main();
  assert.ok(r.includes('Beta work') && !r.includes('Alpha work'), 'Now uses the override');
  dq(b.T.S().tt.over, { [TK]: 'b' });
});
t('load, import and backup keep over; old data gets {}', () => {
  const b = mk({ [dayOf(2)]: 'b', bad: 'a' });
  dq(b.T.S().tt.over, { [dayOf(2)]: 'b' }, 'normalized on load');
  const bk = JSON.parse(JSON.stringify(b.T.S())); dq(bk.tt.over, { [dayOf(2)]: 'b' }, 'backup');
  bk.tt.over['2026-99-99'] = 'a'; bk.tt.over[dayOf(4)] = 'zzz'; b.ctx.__x = bk; b.T.ev('normDeep(__x)');
  dq(JSON.parse(JSON.stringify(b.ctx.__x.tt.over)), { [dayOf(2)]: 'b' }, 'import');
  const old = mk(undefined); dq(old.T.S().tt.over, {}, 'old data');
});
t('Spanish: shortcuts, Only on a date, list and Day texts', () => {
  const b = mk({ [dayOf(2)]: 'b' }, 'es');
  for (const [k, v] of [['All days', 'Todos'], ['Mon–Fri', 'Lun–Vie'], ['Sat–Sun', 'Sáb–Dom'], ['Only on a date', 'Solo en una fecha'], ['Apply', 'Aplicar'], ['Dates with their own routine', 'Fechas con su propia rutina'], ['Routine for this date', 'Rutina para esta fecha'], ['This date only', 'Solo esta fecha'], ['Back to default', 'Volver a la predeterminada'], ['Pick today or a later date', 'Elige hoy o una fecha posterior']]) assert.equal(b.T.ts(k), v, k);
});
console.log('routine-overrides ok (' + n + ')');
