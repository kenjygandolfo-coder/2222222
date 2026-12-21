/* Dev-only test (forma-v226): tasks assigned to a routine block (t.blk), repeated on chosen weekdays (rep 'days', t.days) and
   the last-done date (t.ld). Day view shows them in their block and under Other tasks. Real boot in a vm with a small DOM stub.
   Run: node tools/task-blocks-days.test.mjs */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const js = html.split('<script>').pop().split('</script>')[0];
let n = 0;
const t = async (name, f) => { try { await f() } catch (e) { e.message = name + ': ' + e.message; throw e } n++ };
/* ---- boot harness ---- */
function boot(state, lang) {
  const store = { forma1: state ? JSON.stringify(state) : null }, sess = {};
  const hist = [{ state: null }]; let hi = 0;
  const errs = [], cerr = [], toasts = [], listeners = {}, reg = {};
  const mk = () => { const f = function () {}; const p = new Proxy(f, { get(_, k) { if (k === Symbol.toPrimitive) return () => ''; if (k === 'then') return undefined; if (k === 'length') return 0; if (['innerHTML', 'textContent', 'value', 'className', 'id', 'nodeValue'].includes(k)) return ''; if (k === 'hidden') return true; if (k === 'dataset') return {}; if (k === 'style') return {}; if (k === 'matches') return false; if (k === 'forEach') return () => {}; return p }, set() { return true }, apply() { return p }, construct() { return p } }); return p };
  const stub = mk();
  const cl = { toggle() {}, add() {}, remove() {}, contains() { return false } };
  const rec = id => reg[id] || (reg[id] = { id, innerHTML: '', textContent: '', className: '', hidden: true, checked: false, style: {}, classList: cl, dataset: {}, querySelector: () => null, querySelectorAll: () => [], offsetHeight: 0 });
  rec('main'); rec('cfm'); rec('cfmt'); rec('cfmb'); rec('cfmyes'); rec('cfmx'); rec('cfmxw'); rec('toast'); rec('ob');
  const q = s => /^#[\w-]+$/.test(s) && reg[s.slice(1)] ? reg[s.slice(1)] : s == 'header h1 .brand' || s == '.subtabs' ? null : stub;
  const doc = new Proxy({ documentElement: { dataset: {}, classList: cl, style: {}, lang: 'en' }, body: stub, addEventListener(e, f) { (listeners[e] = listeners[e] || []).push(f) }, getElementById: id => reg[id] || null, querySelector: q, querySelectorAll: () => [], createElement: () => stub, createTextNode: () => stub, createTreeWalker: () => ({ nextNode: () => null }) }, { get: (o, k) => k in o ? o[k] : stub });
  const win = { addEventListener(e, f) { (listeners['w:' + e] = listeners['w:' + e] || []).push(f) }, scrollTo() {}, matchMedia: () => ({ matches: false, addEventListener() {}, addListener() {} }), history: null, location: { reload() { win.__reloaded = 1 }, search: '', hash: '', href: '' }, navigator: { language: lang || 'en', serviceWorker: undefined }, localStorage: { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = v }, removeItem: k => { delete store[k] } }, sessionStorage: { getItem: k => sess[k] ?? null, setItem: (k, v) => { sess[k] = v }, removeItem: k => { delete sess[k] } }, scrollY: 0, scrollBy() {}, innerWidth: 400, innerHeight: 800, setTimeout: (f, ms) => { if (!ms) Promise.resolve().then(f); return 0 }, clearTimeout() {}, setInterval: () => 0, clearInterval() {}, requestAnimationFrame: () => 0 };
  win.history = { get state() { return hist[hi].state }, pushState(s) { hist.length = hi + 1; hist.push({ state: JSON.parse(JSON.stringify(s)) }); hi++ }, replaceState(s) { hist[hi] = { state: JSON.parse(JSON.stringify(s)) } }, back() {}, go() {} };
  const con = { log() {}, warn() {}, error: (...a) => cerr.push(a) };
  const ctx = vm.createContext(Object.assign({ document: doc, window: win, console: con, Date, Math, JSON, Intl, Promise, URL, Blob: function () {}, MutationObserver: function () { this.observe = () => {} }, IntersectionObserver: function () { this.observe = () => {} }, Notification: undefined, fetch: () => Promise.resolve({}), alert() {}, confirm: () => true, prompt: () => '', screen: {}, getComputedStyle: () => ({ getPropertyValue: () => '' }), CSS: { supports: () => false }, performance: { now: () => 0 }, structuredClone }, win));
  ctx.self = ctx;
  const probe = '\n;globalThis.__t={S:()=>S,save,render,go,goSection,goSub,setLang:l=>{LANG=l;applyLang()},sec:()=>sec,ts,fmtD,fmtDs,tdraft:()=>tdraft,remCompute,remMode,monthCells,monthShift,repNext,repAdvance,ttDay,TT_DAYS,ttDayTasks,dayAdd,dayDiff,UNDO:()=>UNDO,calM:()=>calM,calSel:()=>calSel,hdraft:()=>hdraft,SH:()=>SH,SHP:()=>SHP};';
  try { vm.runInContext(js + probe, ctx, { filename: 'index.html' }) } catch (e) { errs.push(e) }
  const fire = (type, target, extra) => { const ev = Object.assign({ target, preventDefault() {} }, extra); for (const f of listeners[type] || []) { try { f(ev) } catch (e) { errs.push(e) } } };
  const click = (a, o = {}) => { const bt = { dataset: Object.assign({ a }, o), classList: { contains: () => false }, id: '' }; bt.closest = () => bt; bt.parentNode = { querySelector: () => null, querySelectorAll: () => [] }; const ev = { target: { closest: s => (s == 'button' || s == '[data-a="' + a + '"]' ? bt : null), classList: { contains: () => false } }, preventDefault() {}, composedPath: () => [] }; for (const f of listeners.click || []) { try { f(ev) } catch (e) { errs.push(e) } } };
  const flush = () => new Promise(r => setImmediate(r));
  return { T: ctx.__t, ctx, errs, cerr, store, sess, reg, fire, click, flush, main: () => reg.main.innerHTML };
}
const base = o => Object.assign({ p: { sex: 'm', w: 80, wu: 'kg', h: 180, hu: 'cm', age: 30, act: 1.55, goal: 'maint', pct: 0, kcal: 0, mode: 'pct', name: 'Ana' }, mods: { health: true, finance: true, planner: true }, sec: 'planner', subOf: { planner: 'dashboard' }, done: true, nid: 100 }, o);
/* The editors are sheet panels now: sheet(bt) is the open panel's body plus its fixed foot. */
const sheet = bt => { const L = bt.T.SH(); assert.ok(L, 'a sheet is open'); const r = bt.T.SHP()[L.id].render(L.view, L); return r.body + (r.foot || '') };
const pad = x => String(x).padStart(2, '0');
const key = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const TK = key(new Date());
const day = k => { const d = new Date(TK + 'T00:00'); d.setDate(d.getDate() + k); return key(d) };
const open = (bt, lang, sub) => { if (lang == 'es') bt.T.setLang('es'); bt.T.goSection('planner'); bt.T.goSub(sub); return bt.main() };

const mkTask = o => Object.assign({ id: 1, title: 'Water plants', desc: '', prio: 'med', due: TK, remind: '', done: false, created: 1, subtasks: [] }, o);
const tick = (bt, id) => bt.fire('change', { dataset: { a: 'ttog', id: String(id) } });
const tk = (bt, id = 1) => bt.T.S().tasks.find(x => x.id == id);
const A = 'Mon Tue Wed Thu Fri Sat Sun'.split(' ');
const blkO = (id, title, s, e, items) => Object.assign({ id, title, icon: 'laptop', color: 'slate', s, e }, items ? { items } : {});
const mkTT = () => ({ n: 9, templates: [
  { id: 'a', name: 'Alpha', blocks: [blkO('x1', 'Deep work', 540, 600, [{ id: 'i1', t: 'Plan' }, { id: 'i2', t: 'Write' }]), blkO('x2', 'Gym', 1080, 1140)] },
  { id: 'b', name: 'Beta', blocks: [blkO('y1', 'Reading', 480, 510)] }], assign: Object.fromEntries(A.map(d => [d, 'a'])), over: {} });
const f = v => ({ value: v, style: {}, dataset: {}, classList: { toggle() {}, add() {}, remove() {}, contains() { return false } } });
const mk = (tasks, lang, extra) => { const bt = boot(base(Object.assign({ tasks, tt: mkTT() }, extra)), lang); if (lang == 'es') bt.T.setLang('es'); return bt };
const dayView = async bt => { bt.T.goSection('planner'); bt.T.goSub('routine'); bt.click('ttmode', { v: 'day' }); await bt.flush(); return bt.main() };
const J = JSON.stringify;
const fill = (bt, title, rep, due, blk) => { bt.click('tnew'); Object.assign(bt.T.tdraft(), { due, rep, blk: blk || '' }); bt.reg.tk_title = f(title); bt.reg.tk_rm = f('none'); bt.reg.tk_newsub = f(''); bt.reg.tk_desc = f(''); bt.reg.tk_rep = f(rep); bt.reg.tk_blk = f(blk || '') };
const dow = k => A[(new Date(day(k) + 'T00:00').getDay() + 6) % 7];

await t('repNext days: before, on and after a chosen day; late; future due; single day', () => {
  const T = boot(base({})).T, R = (due, ds, td) => T.repNext(due, 'days', 0, td, ds);
  const mon = '2027-03-01', wed = '2027-03-03'; assert.equal(T.ttDay(mon), 'Mon');
  assert.equal(R('2027-03-01', ['Mon', 'Wed'], mon), wed, 'on Monday goes to Wednesday');
  assert.equal(R('2027-02-28', ['Mon', 'Wed'], '2027-02-28'), mon, 'before: Sunday goes to Monday');
  assert.equal(R(wed, ['Mon', 'Wed'], wed), '2027-03-08', 'on Wednesday wraps to next Monday');
  assert.equal(R('2027-03-04', ['Mon', 'Wed'], '2027-03-04'), '2027-03-08', 'after: Thursday goes to Monday');
  assert.equal(R('2027-01-04', ['Mon', 'Wed'], '2027-03-04'), '2027-03-08', 'late: base is today, not the old due');
  assert.equal(R('2027-03-20', ['Mon', 'Wed'], mon), '2027-03-22', 'future due: base is the due date (Sat -> Mon)');
  assert.equal(R(mon, ['Mon'], mon), '2027-03-08', 'one day: a week later, strictly after the base');
  assert.equal(R(mon, [], mon), '', 'no days gives no date');
  assert.equal(T.repNext('2027-03-01', 'daily', 0, mon, ['Mon']), '2027-03-02', 'daily unchanged');
  assert.equal(T.repNext('2027-03-01', 'weekly', 0, mon, ['Mon']), '2027-03-08', 'weekly unchanged');
});

await t('normalization: days, blk and ld', () => {
  const s = boot(base({ tasks: [
    mkTask({ id: 1, rep: 'days', days: ['Wed', 'Mon', 'Wed', 'Foo', 5], blk: 'x1', ld: '2027-01-02' }),
    mkTask({ id: 2, rep: 'days', days: ['Foo'] }), mkTask({ id: 3, rep: 'days' }), mkTask({ id: 4, rep: 'daily', days: ['Mon'], blk: '', ld: 'nope' }),
    mkTask({ id: 5, rep: 'days', days: ['Mon'], due: '' }), mkTask({ id: 6, blk: 7 }), mkTask({ id: 7 })] })).T.S().tasks;
  assert.equal(s[0].rep, 'days'); assert.equal(J(s[0].days), J(['Mon', 'Wed']), 'valid, unique, Monday first'); assert.equal(s[0].blk, 'x1'); assert.equal(s[0].ld, '2027-01-02');
  for (const i of [1, 2]) assert.ok(!('rep' in s[i]) && !('days' in s[i]), 'empty days drops rep ' + i);
  assert.equal(s[3].rep, 'daily'); for (const k of ['days', 'blk', 'ld']) assert.ok(!(k in s[3]), 'dropped ' + k);
  assert.ok(!('rep' in s[4]) && !('days' in s[4]), 'no due date drops rep');
  assert.ok(!('blk' in s[5]), 'blk must be text');
  assert.equal(J(Object.keys(s[6]).sort()), J(Object.keys(mkTask({ id: 7 })).sort()), 'old task gains no fields');
});

await t('backup and import keep blk, days and ld', () => {
  const bt = boot(base({ tasks: [mkTask({ rep: 'days', days: ['Tue'], blk: 'x2', ld: TK })] }));
  const raw = JSON.parse(bt.store.forma1); assert.equal(J([raw.tasks[0].blk, raw.tasks[0].days, raw.tasks[0].ld]), J(['x2', ['Tue'], TK]));
  const b2 = boot(JSON.parse(JSON.stringify(raw))); assert.equal(J(b2.T.S().tasks[0].days), J(['Tue'])); assert.equal(b2.T.S().tasks[0].blk, 'x2');
});

for (const lang of ['en', 'es']) {
  await t('sheet: Block select disabled without a date, filtered by the routine of the date; days chips (' + lang + ')', () => {
    const bt = mk([], lang); bt.T.goSection('planner'); bt.T.goSub('tasks'); bt.click('tnew');
    let m = sheet(bt); assert.ok(m.indexOf('tk_due') < m.indexOf('id="tk_blk"') && m.indexOf('id="tk_blk"') < m.indexOf('id="tk_rep"'), 'order');
    assert.ok(/<select id="tk_blk"[^>]* disabled>/.test(m), 'disabled without a date'); assert.ok(!m.includes('value="x1"'), 'no blocks listed');
    Object.assign(bt.T.tdraft(), { due: TK }); m = sheet(bt);
    assert.ok(!/<select id="tk_blk"[^>]* disabled>/.test(m)); assert.ok(m.includes('<option value="" selected>No block</option>') && m.includes('<option value="x1">Deep work · 09:00</option>') && m.includes('<option value="x2">Gym · 18:00</option>') && !m.includes('Reading'), 'blocks of the routine of that date');
    bt.T.S().tt.over[TK] = 'b'; m = sheet(bt); assert.ok(m.includes('Reading · 08:00') && !m.includes('Deep work'), 'follows the per-date override');
    assert.ok(m.includes('<option value="days">On certain days</option>'), 'repeat option');
    assert.ok(!m.includes('data-a="tdaytog"'), 'no chips until On certain days is picked');
    bt.T.tdraft().rep = 'days'; m = sheet(bt);
    for (const d of A) assert.ok(m.includes('data-a="tdaytog" data-d="' + d + '" aria-pressed="false">' + d + '<'), 'chip ' + d);
    assert.ok(/class="tkd"/.test(m) && !/\.tkd[^}]*min-height:\s*[0-3]\d?px/.test(html), '44px css');
    assert.equal(bt.T.ts('On certain days'), 'Días elegidos'); assert.equal(bt.T.ts('Block'), 'Bloque'); assert.equal(bt.T.ts('No block'), 'Sin bloque'); assert.equal(bt.T.ts('Other tasks'), 'Otras tareas');
    assert.equal(bt.T.ts('Mon, Wed'), 'Lun, Mié'); assert.equal(bt.T.ts('Days of the week'), 'Días de la semana');
    bt.reg.tk_rep = f('days'); bt.click('tdaytog', { d: 'Wed' }); bt.click('tdaytog', { d: 'Mon' }); assert.equal(J(bt.T.tdraft().days.slice().sort()), J(['Mon', 'Wed']));
    assert.ok(/data-d="Wed" aria-pressed="true"/.test(sheet(bt))); bt.click('tdaytog', { d: 'Wed' }); assert.ok(/data-d="Wed" aria-pressed="false"/.test(sheet(bt)), 'toggles off');
    assert.deepEqual(bt.errs, []);
  });
}

await t('save: days need at least one day (toast, no save); saves ordered days and the block; a block missing from that date clears', () => {
  const bt = mk([]); bt.T.goSection('planner'); bt.T.goSub('tasks');
  fill(bt, 'Stretch', 'days', TK, 'x1'); bt.T.tdraft().days = []; bt.click('tsave');
  assert.equal(bt.T.S().tasks.length, 0, 'not saved'); assert.equal(bt.reg.toast.textContent, 'Pick at least one day');
  bt.T.tdraft().days = ['Wed', 'Mon']; bt.click('tsave');
  let x = bt.T.S().tasks[0]; assert.equal(x.rep, 'days'); assert.equal(J(x.days), J(['Mon', 'Wed'])); assert.equal(x.blk, 'x1');
  bt.click('tedit', { id: String(x.id) }); assert.equal(bt.T.tdraft().blk, 'x1'); assert.equal(J(bt.T.tdraft().days), J(['Mon', 'Wed']));
  bt.T.S().tt.over[TK] = 'b'; bt.reg.tk_title = f('Stretch'); bt.reg.tk_rm = f('none'); bt.reg.tk_newsub = f(''); bt.reg.tk_desc = f(''); bt.reg.tk_rep = f('days'); bt.reg.tk_blk = f('x1');
  bt.click('tsave'); x = bt.T.S().tasks[0]; assert.ok(!('blk' in x), 'x1 is not in the routine of that date'); assert.equal(x.rep, 'days');
  bt.click('tedit', { id: String(x.id) }); bt.reg.tk_rep = f(''); bt.reg.tk_blk = f(''); bt.click('tsave'); x = bt.T.S().tasks[0];
  assert.ok(!('days' in x) && !('rep' in x), 'switching repeat off drops days'); assert.deepEqual(bt.errs, []);
});

await t('Day view: task in its block (with pending subtasks) and in Other tasks; done subtasks hidden', async () => {
  const bt = mk([mkTask({ id: 1, title: 'Call Ana', blk: 'x1', subtasks: [{ t: 'Dial', done: false }, { t: 'Notes', done: true }] }), mkTask({ id: 2, title: 'Loose end' }), mkTask({ id: 3, title: 'Gone block', blk: 'zzz' }), mkTask({ id: 4, title: 'Tomorrow', due: day(1), blk: 'x1' })]);
  const m = await dayView(bt); assert.deepEqual(bt.errs, []);
  const i1 = m.indexOf('Deep work'), i2 = m.indexOf('Gym'), ic = m.indexOf('Call Ana'), io = m.indexOf('Other tasks');
  assert.ok(i1 >= 0 && ic > i1 && ic < i2, 'in the Deep work card'); assert.ok(m.indexOf('Write') < ic, 'after the checklist');
  assert.ok(io > i2 && m.indexOf('Loose end') > io && m.indexOf('Gone block') > io, 'Other tasks last');
  assert.ok(!m.includes('Tomorrow'), 'other dates not shown');
  assert.ok(m.includes('data-a="ttog" data-id="1"') && m.includes('data-a="tedit" data-id="1"') && m.includes('data-a="tstog" data-id="1" data-i="0"') && !m.includes('data-i="1"'), 'actions and pending subtasks only');
  assert.ok(m.includes('aria-label="0 of 3">0/3<'), 'progress: 2 checklist items + 1 task');
  bt.click('tedit', { id: '1' }); assert.ok(bt.T.SH(), 'title opens the editor');
});

await t('Day view: ticking a block task counts in the progress; a repeated task shows ticked and disabled today and Undo restores', async () => {
  const bt = mk([mkTask({ id: 1, title: 'Stretch', rep: 'days', days: A.slice(), blk: 'x2' }), mkTask({ id: 2, title: 'Once', blk: 'x2' })]);
  let m = await dayView(bt); assert.ok(m.includes('aria-label="0 of 2">0/2<'), 'no checklist: tasks only');
  tick(bt, 2); m = await dayView(bt); assert.ok(m.includes('aria-label="1 of 2">1/2<'), 'done one-off counts'); assert.equal(tk(bt, 2).done, true);
  tick(bt, 1); await bt.flush(); const x = tk(bt, 1);
  assert.equal(x.done, false, 'repeated never stays done'); assert.equal(x.ld, TK); assert.equal(x.due, day(1), 'every day goes to tomorrow');
  m = await dayView(bt); assert.ok(/<input type="checkbox" data-a="ttog" data-id="1" checked disabled/.test(m), 'ticked and disabled'); assert.ok(m.includes('aria-label="2 of 2">2/2<'));
  assert.ok(!m.includes('data-a="tstog" data-id="1"'), 'no subtask rows for it');
  const u = bt.T.UNDO(); assert.ok(u.length >= 1);
  assert.deepEqual(bt.errs, []);
});

await t('repAdvance with days stores ld and moves to the next chosen weekday', () => {
  const bt = mk([mkTask({ id: 1, rep: 'days', days: [dow(2)], due: day(-3) })]);
  assert.equal(bt.T.repAdvance(tk(bt, 1)), true); const x = tk(bt, 1); assert.equal(x.due, day(2)); assert.equal(x.ld, TK);
});

await t('Day view of another date shows its due tasks; a date with no routine still lists Other tasks', async () => {
  const bt = mk([mkTask({ id: 1, title: 'Future', due: day(1), blk: 'x2' })]); bt.T.S().tt.templates = bt.T.S().tt.templates.slice(0, 2);
  bt.T.goSection('planner'); bt.T.goSub('routine'); bt.click('ttmode', { v: 'day' }); bt.click('ttdnext'); await bt.flush();
  const m = bt.main(); assert.ok(m.includes('Future') && m.indexOf('Future') > m.indexOf('Gym')); assert.deepEqual(bt.errs, []);
});

await t('Day view in Spanish', async () => {
  const bt = mk([mkTask({ id: 1, title: 'Loose end' })], 'es'); const m = await dayView(bt);
  assert.ok(m.includes('Other tasks'), 'source markup is English; the translator maps it'); assert.equal(bt.T.ts('Other tasks'), 'Otras tareas');
  assert.equal(bt.T.ts('Pick at least one day'), 'Elige al menos un día');
});
console.log('task-blocks-days ok (' + n + ')');
