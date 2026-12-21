/* Dev-only test for data robustness (tanda 6b, forma-v183): normState coerces malformed saved state, every section renders from it
   without the error boundary firing, Repair data / Back to dashboard work, and importing a backup asks first and then summarises.
   Real boot of the page script in a vm with a small DOM stub. Run: node tools/normalize.test.mjs */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const js = html.split('<script>').pop().split('</script>')[0];
let n = 0;
const t = (name, f) => { try { f() } catch (e) { e.message = name + ': ' + e.message; throw e } n++ };
const ta = async (name, f) => { try { await f() } catch (e) { e.message = name + ': ' + e.message; throw e } n++ };

/* ---- pure block, loaded verbatim ---- */
const a = js.indexOf('/* NORM-PURE-START */'), b = js.indexOf('/* NORM-PURE-END */');
assert.ok(a > 0 && b > a, 'NORM-PURE markers');
const P = new Function(js.slice(a, b) + '\nreturn{normState,impCounts,impList,impSummary}')();
const NOW = 1700000000000;
const bad = () => ({
  nid: 'x',
  habits: [{ id: 1, name: 'Run' }, { id: 2, name: 'Read', log: [1, 2], created: 'yesterday', icon: { a: 1 } }, { id: 3, log: { '2026-01-01': true } }, null, 5, 'str', { name: 'no id' }, { id: 4, name: 'Swim', log: { '2026-01-01': true, junk: true, '2026-01-02': 0 }, created: 1e308 }],
  tasks: [{ id: 1, title: 'A' }, { id: '2', title: 'B', subtasks: 'nope', done: 'true', prio: 'urgent', due: 'soon', remind: 5 }, { id: 3, title: 'C', subtasks: [null, 'plain', { t: 'ok', done: 1 }, { done: true }] }, { id: 4 }, { title: 'no id' }, [], { id: 1, title: 'dup id' }],
  notes: [{ id: 10, title: 'N' }, { id: 11, body: 'only body' }, { id: 12 }, { id: 13, title: 7, body: null }],
  events: [{ id: 20, title: 'E', date: '2026-02-03' }, { id: 21, title: 'bad date', date: 'tomorrow' }, { id: 22, title: 'T', date: '2026-02-04', time: '25:99', desc: 4 }],
  bookmarks: [{ id: 30, url: 'https://a.example' }, { id: 31, url: 'javascript:alert(1)' }, { id: 32 }, { id: 33, url: 'http://b.example', title: null, tag: 5 }],
  journal: { '2026-01-01': { mood: 9, text: 5 }, '2026-01-02': 'text only', '2026-01-03': null, '2026-01-04': { mood: 'x', text: '' }, nodate: { mood: 3 } },
  wt: { '2026-01-01': 80, '2026-01-02': 'abc', '2026-01-03': null, '2026-01-04': { a: 1 }, '2026-01-05': 1e300 },
  ms: { '2026-01-01': { waist: 80, hips: 'x', chest: null }, '2026-01-02': 'bad', '2026-01-03': {} },
  log: { '2026-01-01': [{ i: 1, q: 100 }, null, { i: 2, q: 'x' }, { i: 3, q: 1e300 }], '2026-01-02': 'bad' },
  foods: [{ id: 1, name: 'Egg', k: 'x', p: -4, c: 1e300 }, { id: 2 }, null],
  cats: ['A', 5, '', null],
});
t('normState coerces every collection to the expected shape', () => {
  const s = bad(), r = P.normState(s, NOW);
  assert.ok(r.dropped > 10, 'dropped count ' + r.dropped);
  for (const h of s.habits) { assert.equal(typeof h.name, 'string'); assert.equal(Object.getPrototypeOf(h.log), Object.prototype); assert.ok(!Array.isArray(h.log)); assert.equal(typeof h.icon, 'string'); assert.ok(Number.isFinite(h.created)) }
  assert.deepEqual(s.habits.map(h => h.name), ['Run', 'Read', 'Swim']);
  assert.deepEqual(s.habits[0].log, {}); assert.deepEqual(s.habits[1].log, {}); assert.deepEqual(s.habits[2].log, { '2026-01-01': true });
  assert.equal(s.habits[0].created, NOW, 'missing created falls back to now'); assert.equal(s.habits[2].created, NOW, 'huge created falls back');
  assert.deepEqual(s.tasks.map(x => x.title), ['A', 'B', 'C', 'dup id']);
  for (const x of s.tasks) { assert.equal(typeof x.done, 'boolean'); assert.ok(Array.isArray(x.subtasks)); assert.ok(['low', 'med', 'high'].includes(x.prio)); assert.equal(typeof x.due, 'string'); assert.equal(typeof x.remind, 'string'); for (const u of x.subtasks) { assert.equal(typeof u.t, 'string'); assert.equal(typeof u.done, 'boolean') } }
  assert.equal(s.tasks[1].done, true); assert.equal(s.tasks[1].prio, 'med'); assert.equal(s.tasks[1].due, ''); assert.equal(s.tasks[1].id, 2);
  assert.deepEqual(s.tasks[2].subtasks, [{ t: 'plain', done: false }, { t: 'ok', done: true }]);
  assert.equal(new Set(s.tasks.map(x => x.id)).size, s.tasks.length, 'ids are unique');
  assert.deepEqual(s.notes.map(x => x.id), [10, 11, 13]); for (const x of s.notes) { assert.equal(typeof x.title, 'string'); assert.equal(typeof x.body, 'string') }
  assert.deepEqual(s.events.map(x => x.title), ['E', 'T']); assert.equal(s.events[1].time, ''); assert.equal(s.events[1].desc, '4');
  assert.deepEqual(s.bookmarks.map(x => x.id), [30, 33]); assert.equal(s.bookmarks[1].title, ''); assert.equal(s.bookmarks[1].tag, '5');
  assert.deepEqual(Object.keys(s.journal).sort(), ['2026-01-01', '2026-01-02']); assert.equal(s.journal['2026-01-01'].mood, 5); assert.equal(s.journal['2026-01-01'].text, '5'); assert.equal(s.journal['2026-01-02'].text, 'text only');
  assert.deepEqual(Object.keys(s.wt).sort(), ['2026-01-01', '2026-01-02']); assert.equal(s.wt['2026-01-02'], 'abc', 'text weights stay as typed');
  assert.deepEqual(s.ms, { '2026-01-01': { waist: 80, hips: 'x' } });
  assert.deepEqual(s.log['2026-01-01'].map(e => e.i), [1]); assert.equal(s.log['2026-01-02'], undefined);
  assert.ok(Object.values(s.log).flat().every(e => Number.isFinite(e.q) && e.q <= 1e7));
  assert.deepEqual(s.foods.map(f => f.id), [1]); assert.equal(s.foods[0].k, 0); assert.equal(s.foods[0].p, 0); assert.ok(s.foods[0].c <= 1e6);
  assert.deepEqual(s.cats, ['A']);
  assert.ok(Number.isFinite(s.nid) && s.nid > 33, 'nid moves past every id');
  assert.ok(JSON.stringify(s).length < 5000);
});
t('normState is idempotent and leaves a valid state untouched', () => {
  const s = bad(); P.normState(s, NOW); const once = JSON.stringify(s); const r = P.normState(s, NOW + 5);
  assert.equal(JSON.stringify(s), once); assert.equal(r.dropped, 0);
  const ok = { tasks: [{ id: 1, title: 'x', desc: '', prio: 'high', due: '2026-03-01', remind: '', done: false, subtasks: [{ t: 'a', done: true }], created: 5 }], habits: [{ id: 2, name: 'h', icon: 'flame', created: 6, log: { '2026-03-01': true } }] };
  const copy = JSON.parse(JSON.stringify(ok)); const q = P.normState(ok, NOW);
  assert.equal(q.dropped, 0); assert.deepEqual(ok.tasks, copy.tasks); assert.deepEqual(ok.habits, copy.habits);
});
t('normState survives null, arrays and wrong types for the whole state', () => {
  for (const v of [null, undefined, 5, 'x', [], true]) assert.deepEqual(P.normState(v), { dropped: 0 });
  const s = { tasks: 5, notes: {}, habits: 'x', events: null, bookmarks: 0, journal: [], wt: 'x', ms: [], log: 5, foods: {}, cats: 'x', nid: -5 };
  P.normState(s, NOW);
  for (const k of ['tasks', 'notes', 'habits', 'events', 'bookmarks', 'foods', 'cats']) assert.deepEqual(s[k], [], k);
  for (const k of ['journal', 'wt', 'ms', 'log']) assert.deepEqual(s[k], {}, k);
});
t('impCounts and impSummary', () => {
  const c = P.impCounts({ log: { a: [1, 2], b: [3] }, tasks: [1, 2, 3], habits: [1, 2], notes: [], wt: { x: 1 } });
  assert.deepEqual(c, { meals: 3, tasks: 3, notes: 0, habits: 2, bookmarks: 0, events: 0, journal: 0, weights: 1, measurements: 0 });
  assert.equal(P.impSummary({ ...c, meals: 24 }, 1, false), 'Imported: 24 meals, 3 tasks, 2 habits, 1 weight. Skipped 1 invalid item.');
  assert.equal(P.impSummary({ ...c, meals: 1, tasks: 1 }, 2, false), 'Imported: 1 meal, 1 task, 2 habits, 1 weight. Skipped 2 invalid items.');
  assert.equal(P.impSummary({ ...c, meals: 24 }, 0, true), 'Importado: 24 comidas, 3 tareas, 2 hábitos, 1 peso.');
  assert.equal(P.impSummary({ ...c, meals: 24 }, 1, true), 'Importado: 24 comidas, 3 tareas, 2 hábitos, 1 peso. Se omitió 1 elemento no válido.');
  assert.deepEqual(P.impCounts(null), { meals: 0, tasks: 0, notes: 0, habits: 0, bookmarks: 0, events: 0, journal: 0, weights: 0, measurements: 0 });
});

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
  const win = { addEventListener(e, f) { (listeners['w:' + e] = listeners['w:' + e] || []).push(f) }, scrollTo() {}, matchMedia: () => ({ matches: false, addEventListener() {}, addListener() {} }), history: null, location: { reload() { win.__reloaded = 1 }, search: '', hash: '', href: '' }, navigator: { language: lang || 'en', serviceWorker: undefined }, localStorage: { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = v }, removeItem: k => { delete store[k] } }, sessionStorage: { getItem: k => sess[k] ?? null, setItem: (k, v) => { sess[k] = v }, removeItem: k => { delete sess[k] } }, scrollY: 0, scrollBy() {}, innerWidth: 400, innerHeight: 800, setTimeout: () => 0, clearTimeout() {}, setInterval: () => 0, clearInterval() {}, requestAnimationFrame: () => 0 };
  win.history = { get state() { return hist[hi].state }, pushState(s) { hist.length = hi + 1; hist.push({ state: JSON.parse(JSON.stringify(s)) }); hi++ }, replaceState(s) { hist[hi] = { state: JSON.parse(JSON.stringify(s)) } }, back() {}, go() {} };
  const con = { log() {}, warn() {}, error: (...a) => cerr.push(a) };
  const ctx = vm.createContext(Object.assign({ document: doc, window: win, console: con, Date, Math, JSON, Intl, Promise, URL, Blob: function () {}, MutationObserver: function () { this.observe = () => {} }, IntersectionObserver: function () { this.observe = () => {} }, Notification: undefined, fetch: () => Promise.resolve({}), alert() {}, confirm: () => true, prompt: () => '', screen: {}, getComputedStyle: () => ({ getPropertyValue: () => '' }), CSS: { supports: () => false }, performance: { now: () => 0 }, structuredClone }, win));
  ctx.self = ctx;
  const probe = '\n;globalThis.__t={S:()=>S,save,render,go,goSection,goSub,setLang:l=>{LANG=l;applyLang()},normDeep,repairData,impNote,subOf,sec:()=>sec};';
  try { vm.runInContext(js + probe, ctx, { filename: 'index.html' }) } catch (e) { errs.push(e) }
  const fire = (type, target, extra) => { const ev = Object.assign({ target, preventDefault() {} }, extra); for (const f of listeners[type] || []) { try { f(ev) } catch (e) { errs.push(e) } } };
  const click = (a, o = {}) => { const bt = { dataset: Object.assign({ a }, o), classList: { contains: () => false }, id: '' }; bt.closest = () => bt; bt.parentNode = { querySelector: () => null, querySelectorAll: () => [] }; const ev = { target: { closest: s => (s == 'button' || s == '[data-a="' + a + '"]' ? bt : null), classList: { contains: () => false } }, preventDefault() {}, composedPath: () => [] }; for (const f of listeners.click || []) { try { f(ev) } catch (e) { errs.push(e) } } };
  const flush = () => new Promise(r => setImmediate(r));
  return { T: ctx.__t, ctx, errs, cerr, store, sess, reg, fire, click, flush, main: () => reg.main.innerHTML };
}
const base = o => Object.assign({ p: { sex: 'm', w: 80, wu: 'kg', h: 180, hu: 'cm', age: 30, act: 1.55, goal: 'maint', pct: 0, kcal: 0, mode: 'pct', name: 'Ana' }, mods: { health: true, finance: true, planner: true }, sec: 'planner', subOf: { planner: 'dashboard' }, done: true }, o);

const SECS = [['planner', ['dashboard', 'tasks', 'notes', 'habits', 'routine', 'journal', 'bookmarks', 'calendar']], ['finance', ['accounts', 'transactions', 'budget', 'schedules', 'rules', 'reports', 'forecast']], ['health', ['today', 'tracking', 'stats']], ['profile', []]];
for (const lang of ['en', 'es']) {
  t('malformed saved state: every section renders without the error card (' + lang + ')', () => {
    const st = base(bad());
    st.fin = { accounts: [null, { id: 1 }], tx: 'x', cur: 5 };
    st.sup = { items: [null, 5], log: [] }; st.tt = { templates: [null] };
    const bt = boot(st, lang);
    assert.deepEqual(bt.errs, []);
    if (lang == 'es') bt.T.setLang('es');
    for (const [sec, subs] of SECS) for (const sub of subs.length ? subs : ['']) {
      bt.T.goSection(sec); if (sub) bt.T.goSub(sub);
      assert.ok(!bt.main().includes('data-a="repair"'), sec + '/' + sub + ' showed the error card');
      assert.ok(bt.main().length > 50, sec + '/' + sub + ' rendered');
    }
    assert.deepEqual(bt.errs, []); assert.deepEqual(bt.cerr, []);
  });
}
t('habit without log in saved state no longer blocks the Planner', () => {
  const bt = boot(base({ habits: [{ id: 1, name: 'Run' }], tasks: [{ id: 2, title: 'No subtasks' }], notes: [{ id: 3, title: 'No body' }] }));
  bt.T.goSection('planner'); for (const s of ['dashboard', 'habits', 'tasks', 'notes']) { bt.T.goSub(s); assert.ok(!bt.main().includes('data-a="repair"'), s) }
  assert.ok(bt.main().includes('No body'));
  bt.T.goSub('habits'); assert.ok(bt.main().includes('Run'));
  assert.deepEqual(bt.cerr, []);
});
for (const lang of ['en', 'es']) {
  t('error boundary: a throwing section shows the card, Repair data fixes it, Back to dashboard leaves (' + lang + ')', () => {
    const bt = boot(base({ habits: [{ id: 1, name: 'Run', log: {}, created: 1 }] }), lang);
    if (lang == 'es') bt.T.setLang('es');
    bt.T.goSection('planner'); bt.T.goSub('habits');
    assert.ok(!bt.main().includes('data-a="repair"'));
    delete bt.T.S().habits[0].log;
    bt.T.render();
    const m = bt.main();
    assert.ok(m.includes('data-a="repair"') && m.includes('data-a="repairhome"'), 'error card with both buttons');
    assert.ok(m.includes(lang == 'es' ? 'No se pudo mostrar esta sección' : 'This section could not be shown'));
    assert.ok(m.includes(lang == 'es' ? 'Reparar datos' : 'Repair data') && m.includes(lang == 'es' ? 'Volver al panel' : 'Back to dashboard'));
    assert.ok(m.includes('data-sub="dashboard"'), 'planner tabs stay available');
    assert.ok(bt.cerr.length >= 1, 'console.error called');
    assert.ok(bt.reg.main.innerHTML.includes('role="alert"'));
    bt.click('repair');
    assert.ok(!bt.main().includes('data-a="repair"'), 'repaired and re-rendered');
    assert.equal(JSON.stringify(bt.T.S().habits[0].log), '{}');
    assert.deepEqual(bt.errs, []);
    delete bt.T.S().habits[0].log; bt.T.render(); assert.ok(bt.main().includes('data-a="repairhome"'));
    bt.click('repairhome');
    assert.equal(bt.T.sec(), 'health'); assert.ok(!bt.main().includes('data-a="repairhome"'));
  });
}
await ta('import asks for confirmation with counts, then replaces data and leaves a summary', async () => {
  const bt = boot(base({ tasks: [{ id: 1, title: 'Old task', created: 1 }] }));
  const backup = base({ foods: [{ id: 1, name: 'Egg', b: 'u', k: 72, p: 6, c: 0, f: 5 }], log: { '2026-01-01': [{ i: 1, q: 2 }, { i: 1, q: 1 }] }, tasks: [{ id: 1, title: 'A' }, { id: 2, title: 'B' }, { id: 3 }], habits: [{ id: 4, name: 'H' }], nid: 10 });
  const before = bt.store.forma1;
  bt.fire('change', { id: 'imp', value: 'x', files: [{ text: () => Promise.resolve(JSON.stringify(backup)) }] }); await bt.flush(); await bt.flush();
  assert.equal(bt.store.forma1, before, 'nothing replaced before confirming');
  assert.equal(bt.reg.cfm.hidden, false, 'dialog is open');
  assert.equal(bt.reg.cfmt.textContent, 'Replace your data with this backup?');
  const body = bt.reg.cfmb.textContent;
  assert.ok(body.includes('Your current data will be erased on this device.'), body);
  assert.ok(body.includes('2 meals, 2 tasks, 1 habit'), body); assert.ok(body.includes('1 invalid item will be skipped.'), body);
  assert.equal(bt.reg.cfmyes.textContent, 'Replace');
  bt.click('cfmyes');
  const out = JSON.parse(bt.store.forma1);
  assert.deepEqual(out.tasks.map(x => x.title), ['A', 'B']); assert.ok(Array.isArray(out.habits) && out.habits[0].log && typeof out.habits[0].log == 'object');
  assert.equal(bt.sess.formaImp, 'Imported: 2 meals, 2 tasks, 1 habit. Skipped 1 invalid item.');
  assert.ok(bt.ctx.window.__reloaded, 'page reloads');
  bt.T.impNote(); assert.equal(bt.reg.toast.textContent, 'Imported: 2 meals, 2 tasks, 1 habit. Skipped 1 invalid item.'); assert.equal(bt.sess.formaImp, undefined, 'shown once');
  assert.deepEqual(bt.errs, []);
});
await ta('import in Spanish, cancelling keeps the data, a non-backup file is rejected', async () => {
  const bt = boot(base({ tasks: [{ id: 1, title: 'Old', created: 1 }] }), 'es'); bt.T.setLang('es');
  const before = bt.store.forma1;
  bt.fire('change', { id: 'imp', value: 'x', files: [{ text: () => Promise.resolve(JSON.stringify(base({ foods: [], tasks: [{ id: 2, title: 'N' }] }))) }] }); await bt.flush(); await bt.flush();
  assert.equal(bt.reg.cfmt.textContent, '¿Reemplazar tus datos con esta copia?');
  assert.ok(bt.reg.cfmb.textContent.includes('Tus datos actuales se borrarán en este dispositivo.') && bt.reg.cfmb.textContent.includes('1 tarea'));
  assert.equal(bt.reg.cfmyes.textContent, 'Reemplazar');
  assert.equal(bt.store.forma1, before);
  const b2 = boot(base({}));
  b2.fire('change', { id: 'imp', value: 'x', files: [{ text: () => Promise.resolve('{"hello":1}') }] }); await b2.flush(); await b2.flush();
  assert.equal(b2.reg.toast.textContent, 'That file is not a Forma backup'); assert.equal(b2.reg.cfm.hidden, true);
  const b3 = boot(base({}));
  b3.fire('change', { id: 'imp', value: 'x', files: [{ text: () => Promise.resolve('not json') }] }); await b3.flush(); await b3.flush();
  assert.equal(b3.reg.toast.textContent, 'That file is not a Forma backup');
});
t('es dictionary has the new boundary strings and the load path normalizes before use', () => {
  assert.ok(js.includes('normState(S);'), 'load-time normalize');
  assert.ok(js.indexOf('normState(S);') > js.indexOf('if(!Array.isArray(S.events))S.events=[];'));
});
console.log('normalize ok (' + n + ')');
