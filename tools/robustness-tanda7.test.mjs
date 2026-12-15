/* Dev-only test (forma-v185, tanda 7 FEAT-004): per-delete Undo tokens through the real click handler, the one-time
   "n invalid items were removed" toast on load (en and es, not repeated), and the error boundary covering section mount and
   event handlers (card with Repair data and Back to dashboard, en and es). Real boot of the page script in a vm with a small DOM stub.
   Run: node tools/robustness-tanda7.test.mjs */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const js = html.split('<script>').pop().split('</script>')[0];
const css = html.slice(html.indexOf('<style'), html.indexOf('</style>'));
let n = 0;
const t = (name, f) => { try { f() } catch (e) { e.message = name + ': ' + e.message; throw e } n++ };
const ta = async (name, f) => { try { await f() } catch (e) { e.message = name + ': ' + e.message; throw e } n++ };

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
  const probe = '\n;globalThis.__t={UNDO:()=>UNDO,S:()=>S,save,render,go,goSection,goSub,setLang:l=>{LANG=l;applyLang()},sec:()=>sec,ts,tdraft:()=>tdraft,remCompute,remMode,monthCells,monthShift,UNDO:()=>UNDO,calM:()=>calM,calSel:()=>calSel,hdraft:()=>hdraft};';
  try { vm.runInContext(js + probe, ctx, { filename: 'index.html' }) } catch (e) { errs.push(e) }
  const fire = (type, target, extra) => { const ev = Object.assign({ target, preventDefault() {} }, extra); for (const f of listeners[type] || []) { try { f(ev) } catch (e) { errs.push(e) } } };
  const click = (a, o = {}) => { const bt = { dataset: Object.assign({ a }, o), classList: { contains: () => false }, id: '' }; bt.closest = () => bt; bt.parentNode = { querySelector: () => null, querySelectorAll: () => [] }; const ev = { target: { closest: s => (s == 'button' || s == '[data-a="' + a + '"]' ? bt : null), classList: { contains: () => false } }, preventDefault() {}, composedPath: () => [] }; for (const f of listeners.click || []) { try { f(ev) } catch (e) { errs.push(e) } } };
  const flush = () => new Promise(r => setImmediate(r));
  return { T: ctx.__t, ctx, errs, cerr, store, sess, reg, fire, click, flush, main: () => reg.main.innerHTML };
}
const base = o => Object.assign({ p: { sex: 'm', w: 80, wu: 'kg', h: 180, hu: 'cm', age: 30, act: 1.55, goal: 'maint', pct: 0, kcal: 0, mode: 'pct', name: 'Ana' }, mods: { health: true, finance: true, planner: true }, sec: 'planner', subOf: { planner: 'dashboard' }, done: true, nid: 100 }, o);
const tokOf = bt => (/data-tok="([^"]+)"/.exec(bt.reg.toast.innerHTML) || [])[1];
const tasks3 = () => [{ id: 1, title: 'A' }, { id: 2, title: 'B' }, { id: 3, title: 'C' }];
for (const lang of ['en', 'es']) {
  await ta('undo token: two quick deletes then Undo restores only the latest, in place (' + lang + ')', async () => {
    const bt = boot(base({ tasks: tasks3() }), lang); if (lang == 'es') bt.T.setLang('es'); bt.T.goSection('planner'); bt.T.goSub('tasks');
    bt.click('tdel', { id: '1' }); const t1 = tokOf(bt);
    bt.click('tdel', { id: '3' }); const t2 = tokOf(bt);
    assert.ok(t1 && t2 && t1 != t2, 'each delete has its own token');
    await bt.flush();
    assert.equal(JSON.stringify(bt.T.S().tasks.map(x => x.id)), '[2]');
    assert.equal(bt.T.UNDO().length, 2);
    bt.click('tundo', { tok: t2 });
    assert.equal(JSON.stringify(bt.T.S().tasks.map(x => x.id)), '[2,3]', 'only the second delete is undone');
    assert.equal(bt.T.UNDO().length, 1);
    bt.click('tundo', { tok: t2 });
    assert.equal(JSON.stringify(bt.T.S().tasks.map(x => x.id)), '[2,3]', 'a used token does nothing');
    assert.equal(bt.errs.length, 0);
  });
  await ta('undo token: a stale toast Undo does nothing once a newer undoable action happened (' + lang + ')', async () => {
    const bt = boot(base({ tasks: tasks3(), notes: [{ id: 9, title: 'N', body: '' }] }), lang); if (lang == 'es') bt.T.setLang('es'); bt.T.goSection('planner'); bt.T.goSub('tasks');
    bt.click('tdel', { id: '1' }); const t1 = tokOf(bt); await bt.flush();
    assert.equal(bt.reg.toast.className, 'on act');
    bt.click('ndel', { id: '9' }); await bt.flush();
    bt.click('tundo', { tok: t1 });
    assert.equal(JSON.stringify(bt.T.S().tasks.map(x => x.id)), '[2,3]', 'the first delete was not restored by the stale Undo');
    assert.equal(bt.T.S().notes.length, 0, 'the newer delete is untouched');
    assert.equal(bt.T.UNDO().length, 2, 'history untouched');
    assert.ok(!/\bact\b/.test(bt.reg.toast.className), 'toast gone');
    bt.click('tundo', {}); assert.equal(bt.T.UNDO().length, 2, 'no token, no restore');
    assert.equal(bt.errs.length, 0);
  });
  t('invalid items toast once on load (' + lang + ')', () => {
    const st = base({ lang, tasks: [{ id: 1, title: 'ok' }, { id: 2 }, null, 5], notes: [{ id: 3 }], habits: [] });
    const bt = boot(st); assert.equal(bt.errs.length, 0);
    const want = lang == 'es' ? 'Se quitaron 4 elementos no válidos' : '4 invalid items were removed';
    assert.equal(bt.reg.toast.textContent, want);
    assert.equal(bt.T.S().invn, 4, 'counter kept in state');
    const saved = JSON.parse(bt.store.forma1); assert.equal(saved.invn, 4); assert.equal(JSON.stringify(saved.tasks.map(x => x.id)), '[1]', 'cleaned state saved');
    const again = boot(saved); assert.equal(again.reg.toast.textContent, '', 'not repeated on the next load'); assert.equal(again.T.S().invn, 4);
    const clean = boot(base({ lang, tasks: [{ id: 1, title: 'ok' }] })); assert.equal(clean.reg.toast.textContent, ''); assert.equal(clean.T.S().invn, undefined);
  });
  t('invalid items toast singular (' + lang + ')', () => {
    const bt = boot(base({ lang, tasks: [{ id: 1, title: 'ok' }, { id: 2 }] }));
    assert.equal(bt.reg.toast.textContent, lang == 'es' ? 'Se quitó 1 elemento no válido' : '1 invalid item was removed');
  });
  t('error boundary: a section mount error shows the repair card (' + lang + ')', () => {
    const bt = boot(base({ lang, sec: 'health', subOf: { health: 'today' } })); bt.T.go('today'); assert.ok(!bt.main().includes('data-a="repair"'));
    bt.ctx.logMount = () => { throw new Error('mount boom') };
    bt.T.render();
    const m = bt.main();
    assert.ok(m.includes(lang == 'es' ? 'No se pudo mostrar esta sección' : 'This section could not be shown'));
    assert.ok(m.includes('data-a="repair"') && m.includes('data-a="repairhome"'));
    assert.ok(m.includes(lang == 'es' ? 'Reparar datos' : 'Repair data') && m.includes(lang == 'es' ? 'Volver al panel' : 'Back to dashboard'));
    assert.ok(bt.cerr.some(a => String(a[0]).includes('mount failed')), 'still logged');
    delete bt.ctx.logMount;
    bt.click('repair'); assert.ok(!bt.main().includes('data-a="repair"'), 'Repair data re-renders the section');
    assert.equal(bt.errs.length, 0);
  });
  t('error boundary: an event handler error shows the repair card (' + lang + ')', () => {
    const bt = boot(base({ lang, tasks: tasks3() })); bt.T.goSection('planner'); bt.T.goSub('tasks'); assert.ok(!bt.main().includes('data-a="repair"'));
    const go0 = bt.ctx.go; bt.ctx.go = () => { throw new Error('handler boom') };
    bt.click('repairhome');
    const m = bt.main();
    assert.ok(m.includes(lang == 'es' ? 'No se pudo mostrar esta sección' : 'This section could not be shown') && m.includes('data-a="repair"') && m.includes('data-a="repairhome"'));
    assert.ok(m.includes('data-sub="tasks"'), 'section tabs stay');
    assert.equal(bt.errs.length, 0, 'the error did not escape the listener');
    bt.ctx.go = go0; bt.click('repairhome'); assert.ok(!bt.main().includes('data-a="repair"'), 'Back to dashboard leaves the card');
  });
}
t('no card while the onboarding overlay is open', () => {
  const bt = boot(base({})); bt.reg.ob.hidden = false; bt.reg.main.innerHTML = 'x';
  bt.ctx.go = () => { throw new Error('boom') }; bt.click('repairhome');
  assert.equal(bt.reg.main.innerHTML, 'x'); assert.equal(bt.cerr.length, 1);
});
console.log('robustness tanda 7 ok (' + n + ')');
