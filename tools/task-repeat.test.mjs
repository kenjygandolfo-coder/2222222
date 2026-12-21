/* Dev-only test (forma-v220): repeating tasks in Planner > Tasks. Optional t.rep ('daily', 'weekly', 'monthly') and t.rd (day of month for monthly).
   Checking one off from any view moves its due date forward, clears its subtasks, shifts its reminder and shows a Next: toast with Undo.
   Real boot of the page script in a vm with a small DOM stub, en and es. Run: node tools/task-repeat.test.mjs */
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
  const probe = '\n;globalThis.__t={S:()=>S,save,render,go,goSection,goSub,setLang:l=>{LANG=l;applyLang()},sec:()=>sec,ts,fmtD,fmtDs,tdraft:()=>tdraft,remCompute,remMode,monthCells,monthShift,repNext,dayAdd,dayDiff,UNDO:()=>UNDO,calM:()=>calM,calSel:()=>calSel,hdraft:()=>hdraft,SH:()=>SH,SHP:()=>SHP};';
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

await t('repNext: daily, weekly and monthly, late and early, with end of month clipping', () => {
  const T = boot(base({})).T;
  assert.equal(T.repNext(day(-10), 'daily', 0, TK), day(1), 'late daily jumps past today');
  assert.equal(T.repNext(day(-1), 'daily', 0, TK), day(1));
  assert.equal(T.repNext(day(3), 'daily', 0, TK), day(4), 'early daily adds one day to due');
  assert.equal(T.repNext(TK, 'daily', 0, TK), day(1));
  assert.equal(T.repNext(day(-10), 'weekly', 0, TK), day(4), 'late weekly keeps its weekday');
  assert.equal(T.repNext(day(-7), 'weekly', 0, TK), day(7));
  assert.equal(T.repNext(day(3), 'weekly', 0, TK), day(10), 'early weekly adds seven days');
  assert.equal(T.repNext('2027-01-31', 'monthly', 31, '2027-01-31'), '2027-02-28', '31 Jan goes to 28 Feb');
  assert.equal(T.repNext('2027-02-28', 'monthly', 31, '2027-02-28'), '2027-03-31', 'and back to 31 Mar');
  assert.equal(T.repNext('2028-01-31', 'monthly', 31, '2028-01-31'), '2028-02-29', 'leap year');
  assert.equal(T.repNext('2027-12-15', 'monthly', 15, '2027-12-15'), '2028-01-15', 'year change');
  assert.equal(T.repNext('2027-01-31', 'monthly', 31, '2027-05-01'), '2027-05-31', 'late monthly skips to a future month');
  assert.equal(T.repNext('2027-02-28', 'monthly', 0, '2027-01-01'), '2027-03-28', 'no rd falls back to the due day');
  assert.equal(T.dayAdd('2027-03-31', 1), '2027-04-01'); assert.equal(T.dayDiff('2027-03-27', '2027-03-29'), 2);
});

for (const lang of ['en', 'es']) {
  const L = (en, es) => lang == 'es' ? es : en;
  await t('weekly task from Tasks: moves on, subtasks reset, reminder shifts, Undo restores (' + lang + ')', async () => {
    const task = mkTask({ due: day(-2), rep: 'weekly', remind: day(-3) + 'T09:00', subtasks: [{ t: 'a', done: true }, { t: 'b', done: true }] });
    const bt = boot(base({ tasks: [task, mkTask({ id: 2, title: 'Plain', due: day(5) })] }), lang); open(bt, lang, 'tasks');
    tick(bt, 1); await bt.flush();
    const x = tk(bt); assert.equal(x.done, false); assert.equal(x.due, day(5)); assert.equal(x.remind, day(4) + 'T09:00', 'one day before, like before');
    assert.deepEqual(x.subtasks.map(s => s.done), [false, false]);
    const toast = bt.reg.toast.innerHTML;
    assert.ok(toast.includes(L('Next: ', 'Siguiente: ')) && toast.includes(L('Undo', 'Deshacer')) && !toast.includes('—'), toast);
    const tok = toast.match(/data-tok="([^"]+)"/)[1]; assert.ok(tok, 'undo token');
    bt.click('tundo', { tok }); await bt.flush();
    const y = tk(bt); assert.equal(y.due, day(-2)); assert.equal(y.remind, day(-3) + 'T09:00'); assert.deepEqual(y.subtasks.map(s => s.done), [true, true]); assert.equal(y.done, false);
    assert.deepEqual(bt.errs, []);
  });
  await t('daily early and custom reminder keeps its offset (' + lang + ')', async () => {
    const bt = boot(base({ tasks: [mkTask({ due: day(2), rep: 'daily', remind: day(0) + 'T18:30' })] }), lang); open(bt, lang, 'dashboard');
    tick(bt, 1); await bt.flush();
    const x = tk(bt); assert.equal(x.due, day(3)); assert.equal(x.remind, day(1) + 'T18:30', 'custom reminder moves by the same days, same time');
    assert.deepEqual(bt.errs, []);
  });
  await t('monthly task keeps the saved day of month (' + lang + ')', async () => {
    const bt = boot(base({ tasks: [mkTask({ due: '2999-01-31', rep: 'monthly', rd: 31 })] }), lang); open(bt, lang, 'tasks');
    tick(bt, 1); assert.equal(tk(bt).due, '2999-02-28'); tick(bt, 1); assert.equal(tk(bt).due, '2999-03-31');
    assert.deepEqual(bt.errs, []);
  });
  await t('a task without rep still becomes done and no Next toast shows (' + lang + ')', async () => {
    const bt = boot(base({ tasks: [mkTask(), mkTask({ id: 3, title: 'Odd', due: '', rep: 'daily' })] }), lang); open(bt, lang, 'tasks');
    bt.reg.toast.innerHTML = '';
    tick(bt, 1); assert.equal(tk(bt).done, true); assert.equal(tk(bt).due, TK); assert.ok(!bt.reg.toast.innerHTML.includes(L('Next', 'Siguiente')));
    tick(bt, 3); assert.equal(tk(bt, 3).done, true, 'a repeat without a date is ignored');
    assert.deepEqual(bt.errs, []);
  });
  await t('the card shows a repeat chip next to the date (' + lang + ')', () => {
    const bt = boot(base({ tasks: [mkTask({ rep: 'daily' }), mkTask({ id: 2, title: 'W', rep: 'weekly' }), mkTask({ id: 3, title: 'M', rep: 'monthly', rd: 5 }), mkTask({ id: 4, title: 'No rep' })] }), lang);
    const m = open(bt, lang, 'tasks');
    for (const [k, en, es] of [['daily', 'Daily', 'Diario'], ['weekly', 'Weekly', 'Semanal'], ['monthly', 'Monthly', 'Mensual']]) {
      assert.ok(m.includes('</span>' + en + '</span>'), k + ' chip text'); assert.equal(bt.T.ts(en), es, 'es dictionary has ' + en);
    }
    assert.equal(bt.T.ts('Repeat'), 'Repetir'); assert.equal(bt.T.ts('Does not repeat'), 'No se repite');
    assert.equal((m.match(/m17 2 4 4-4 4/g) || []).length, 3, 'repeat icon on the three repeated cards only');
    assert.deepEqual(bt.errs, []);
  });
  await t('the sheet has Repeat after the due date, disabled without a date; save, edit and clear (' + lang + ')', () => {
    const bt = boot(base({}), lang); bt.T.goSection('planner'); bt.T.goSub('tasks'); bt.click('tnew');
    let m = sheet(bt); assert.ok(m.indexOf('tk_due') < m.indexOf('id="tk_rep"') && m.indexOf('id="tk_rep"') < m.indexOf('id="tk_rm"'), 'order');
    assert.ok(/<select id="tk_rep"[^>]* disabled>/.test(m), 'disabled without a date'); assert.ok(m.includes('>Repeat<select'));
    const f = v => ({ value: v, style: {}, dataset: {}, classList: { toggle() {}, add() {}, remove() {}, contains() { return false } } });
    Object.assign(bt.T.tdraft(), { due: '2027-01-31', rep: 'monthly' }); m = sheet(bt);
    assert.ok(!/<select id="tk_rep"[^>]* disabled>/.test(m) && m.includes('<option value="monthly" selected>'), 'enabled with a date');
    bt.reg.tk_title = f('Rent'); bt.reg.tk_rm = f('none'); bt.reg.tk_newsub = f(''); bt.reg.tk_desc = f(''); bt.reg.tk_rep = f('monthly'); bt.click('tsave');
    let x = tk(bt, bt.T.S().tasks[0].id); assert.equal(x.rep, 'monthly'); assert.equal(x.rd, 31);
    bt.click('tedit', { id: String(x.id) }); assert.equal(bt.T.tdraft().rep, 'monthly');
    bt.click('tdueclr'); assert.equal(bt.T.tdraft().rep, '');
    bt.reg.tk_rep = f('monthly'); bt.click('tsave'); x = tk(bt, x.id); assert.equal(x.due, ''); assert.ok(!('rep' in x) && !('rd' in x), 'no date, no repeat');
    bt.click('tnew'); Object.assign(bt.T.tdraft(), { due: '2027-01-10' }); bt.reg.tk_rep = f(''); bt.reg.tk_title = f('Plain'); bt.click('tsave');
    const p = bt.T.S().tasks[1]; assert.ok(!('rep' in p) && !('rd' in p), 'plain task has no new fields');
    assert.deepEqual(bt.errs, []);
  });
}

await t('state with rep and rd survives load; bad values and old tasks load', () => {
  const bt = boot(base({ tasks: [mkTask({ id: 1, rep: 'monthly', rd: 31, due: '2027-01-31' }), mkTask({ id: 2, rep: 'yearly', rd: 3 }), mkTask({ id: 3, rep: 'daily', due: '' }), mkTask({ id: 4, rep: 'monthly', rd: 99 }), mkTask({ id: 5 })] }));
  const s = bt.T.S().tasks; assert.equal(s[0].rep, 'monthly'); assert.equal(s[0].rd, 31);
  for (const i of [1, 2]) assert.ok(!('rep' in s[i]) && !('rd' in s[i]), 'invalid dropped ' + i);
  assert.equal(s[3].rep, 'monthly'); assert.ok(!('rd' in s[3]));
  assert.ok(!('rep' in s[4]) && !('rd' in s[4]), 'old task unchanged'); assert.deepEqual(bt.errs, []);
});
console.log('task-repeat ok (' + n + ')');
