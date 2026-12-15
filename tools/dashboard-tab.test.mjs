/* Dev-only test (forma-v188): the first Health tab is named Dashboard (es Panel). The tab strip, Profile row and page title,
   page intro and the texts that point at the tab use the new name; the date-related Today strings are unchanged.
   Real boot of the page script in a vm with a small DOM stub. Run: node tools/dashboard-tab.test.mjs */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const js = html.split('<script>').pop().split('</script>')[0];
const css = html.slice(html.indexOf('<style'), html.indexOf('</style>'));
let n = 0;
const t = (name, f) => { try { f() } catch (e) { e.message = name + ': ' + e.message; throw e } n++ };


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
const base = o => Object.assign({ p: { sex: 'm', w: 80, wu: 'kg', h: 180, hu: 'cm', age: 30, act: 1.55, goal: 'maint', pct: 0, kcal: 0, mode: 'pct', name: 'Ana' }, mods: { health: true, finance: true, planner: true }, sec: 'health', subOf: { health: 'today' }, done: true, nid: 100 }, o);
const tabs = h => [...h.matchAll(/<button class="stb[^"]*" role="tab" data-sub="(\w+)"[^>]*>([^<]*)<\/button>/g)].map(m => m[1] + ':' + m[2]);
for (const lang of ['en', 'es']) {
  const es = lang == 'es';
  t('Health tab strip (' + lang + ')', () => {
    const bt = boot(base({}), lang); if (es) bt.T.setLang('es');
    bt.T.goSection('health'); bt.T.goSub('today');
    const T = es ? x => bt.T.ts(x) : x => x, got = tabs(bt.main()).map(x => { const [k, l] = x.split(':'); return k + ':' + T(l) });
    assert.deepEqual(got, es ? ['today:Panel', 'tracking:Seguimiento', 'gym:Gimnasio', 'stats:Estadísticas'] : ['today:Dashboard', 'tracking:Tracking', 'gym:Gym', 'stats:Stats']);
    assert.deepEqual(bt.errs, []);
  });
  t('date card keeps Today / Hoy and the meals line (' + lang + ')', () => {
    const bt = boot(base({}), lang); if (es) bt.T.setLang('es');
    bt.T.goSection('health'); bt.T.goSub('today');
    const m = bt.main(), T = es ? x => bt.T.ts(x) : x => x;
    assert.ok(m.includes('<h2 style="margin:0">Today</h2>'), 'date title');
    assert.equal(T('Today'), es ? 'Hoy' : 'Today');
    assert.ok(m.includes("Today's meals"), 'meals row');
    assert.equal(T('Not today'), es ? 'Hoy no' : 'Not today');
  });
  t('Profile row, title, intro and error boundary use the new name (' + lang + ')', () => {
    const bt = boot(base({ sec: 'profile' }), lang); if (es) bt.T.setLang('es');
    bt.T.goSection('profile');
    const T = es ? x => bt.T.ts(x) : x => x;
    assert.ok(bt.main().includes('Customize dashboard') && !bt.main().includes('Customize Today'));
    assert.equal(T('Customize dashboard'), es ? 'Personalizar panel' : 'Customize dashboard');
    assert.equal(T('Choose which cards appear on your dashboard.'), es ? 'Elige qué tarjetas aparecen en tu panel.' : 'Choose which cards appear on your dashboard.');
    assert.deepEqual(bt.errs, []);
  });
}
t('source strings: renamed tab texts and es entries', () => {
  for (const s of ["['today','Dashboard']", "'Customize dashboard'", 'cards appear on your dashboard.', 'Back to dashboard', 'on the Dashboard tab', 'water card on the dashboard.', 'the dashboard card is already', 'The dashboard card is using',
    '"Customize dashboard": "Personalizar panel"', 'Elige qué tarjetas aparecen en tu panel.', 'Volver al panel', 'en la pestaña Panel', 'En la pestaña Panel', 'tarjeta de agua en el panel.', 'la tarjeta del panel ya usa', 'La tarjeta del panel usa', '"Dashboard":"Panel"']) assert.ok(js.includes(s), s);
  for (const s of ["['today','Today']", "'Customize Today'", 'Today page', 'Today tab', 'Back to Today', 'Volver a Hoy', 'pestaña Hoy', 'Personalizar Hoy', 'página de Hoy']) assert.ok(!js.includes(s), 'old: ' + s);
});
t('date-related strings are unchanged', () => {
  for (const s of ["d==today()?'Today':d", "Today's meals", "Today's workout", 'Pending today', '"Today":"Hoy"', '"Not today":"Hoy no"', 'Due today', "lbl=p.d==today()?'Today':'This day'", "\"Today's workout\":\"Hoy te toca\""]) assert.ok(js.includes(s), s);
});
console.log('dashboard tab ok (' + n + ')');
