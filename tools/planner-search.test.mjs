/* Dev-only test for the Planner list search (Notes, Bookmarks) and the folded Completed list in Tasks (forma-v224).
   Real boot of the page script in a vm with a small DOM stub; en and es. Run: node tools/planner-search.test.mjs */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const js = html.split('<script>').pop().split('</script>')[0];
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
  const probe = '\n;globalThis.__t={plq,moreOpen,S:()=>S,save,render,go,goSection,goSub,setLang:l=>{LANG=l;applyLang()},sec:()=>sec,ts,fmtD,fmtDs,tdraft:()=>tdraft,remCompute,remMode,monthCells,monthShift,UNDO:()=>UNDO,calM:()=>calM,calSel:()=>calSel,hdraft:()=>hdraft,SH:()=>SH,SHP:()=>SHP};';
  try { vm.runInContext(js + probe, ctx, { filename: 'index.html' }) } catch (e) { errs.push(e) }
  const fire = (type, target, extra) => { const ev = Object.assign({ target, preventDefault() {} }, extra); for (const f of listeners[type] || []) { try { f(ev) } catch (e) { errs.push(e) } } };
  const click = (a, o = {}) => { const bt = { dataset: Object.assign({ a }, o), classList: { contains: () => false }, id: '' }; bt.closest = () => bt; bt.parentNode = { querySelector: () => null, querySelectorAll: () => [] }; const ev = { target: { closest: s => (s == 'button' || s == '[data-a="' + a + '"]' ? bt : null), classList: { contains: () => false } }, preventDefault() {}, composedPath: () => [] }; for (const f of listeners.click || []) { try { f(ev) } catch (e) { errs.push(e) } } };
  const flush = () => new Promise(r => setImmediate(r));
  return { T: ctx.__t, ctx, errs, cerr, store, sess, reg, fire, click, flush, main: () => reg.main.innerHTML };
}
const base = o => Object.assign({ p: { sex: 'm', w: 80, wu: 'kg', h: 180, hu: 'cm', age: 30, act: 1.55, goal: 'maint', pct: 0, kcal: 0, mode: 'pct', name: 'Ana' }, mods: { health: true, finance: true, planner: true }, sec: 'planner', subOf: { planner: 'dashboard' }, done: true, nid: 100 }, o);
const mkNotes = k => [['Cafe con leche', 'Receta de desayuno'], ['Trip plan', 'Visit the old town'], ['Ideas', 'something else'], ['Groceries', 'Pan y Café'], ['Work', 'Quarterly review']].slice(0, k).map(([title, body], i) => ({ id: i + 1, title, body, created: i, updated: 100 - i }));
const mkBm = k => [['Alpha', 'https://alpha.example/a', 'search engine', 'tools'], ['Beta', 'https://beta.example/b', 'news site', 'reading'], ['Gamma', 'https://gamma.example/c', 'maps', 'travel'], ['Delta', 'https://delta.example/d', 'docs', 'work']].slice(0, k).map(([title, url, desc, tag], i) => ({ id: i + 1, title, url, desc, tag, created: i, updated: 100 - i }));
const view = (bt, sub) => { bt.T.goSection('planner'); bt.T.goSub(sub); return bt.main() };
const type = (bt, id, v, host) => { bt.reg[host] = bt.reg[host] || { innerHTML: '', style: {}, classList: { toggle() {}, add() {}, remove() {}, contains() { return false } }, dataset: {}, querySelectorAll: () => [], querySelector: () => null }; bt.fire('input', { id, value: v, dataset: {}, closest: () => null, classList: { contains: () => false } }); return bt.reg[host].innerHTML };

for (const lang of ['en', 'es']) {
  const L = (en, es) => lang == 'es' ? es : en;
  /* the stub node has no text nodes, so the real tr() pass is checked through ts() */
  const NM = h => h.includes('No matches') && (lang != 'es' || boot(base({}), 'es').T.ts('No matches') == 'Sin resultados');
  t('search field shows with 4 notes, not with 3 (' + lang + ')', () => {
    let bt = boot(base({ notes: mkNotes(3) }), lang); if (lang == 'es') bt.T.setLang('es');
    let m = view(bt, 'notes'); assert.ok(!m.includes('id="nsq"'), '3 notes: no field');
    bt = boot(base({ notes: mkNotes(4) }), lang); if (lang == 'es') bt.T.setLang('es');
    m = view(bt, 'notes'); assert.ok(m.includes('id="nsq"') && m.includes('type="search"') && m.includes('id="nsl"'), '4 notes: field and list container');
    assert.ok(m.includes('aria-label="Search notes"') && m.includes('placeholder="Search"'));
    assert.ok(m.indexOf('id="nsq"') > m.indexOf('<h2>') && m.indexOf('id="nsq"') < m.indexOf('id="nsl"'));
    assert.deepEqual(bt.errs, []);
  });
  t('bookmarks field appears with 4, not with 3 (' + lang + ')', () => {
    let bt = boot(base({ bookmarks: mkBm(3) }), lang); assert.ok(!view(bt, 'bookmarks').includes('id="bsq"'));
    bt = boot(base({ bookmarks: mkBm(4) }), lang); const m = view(bt, 'bookmarks'); assert.ok(m.includes('id="bsq"') && m.includes('id="bsl"'));
    assert.deepEqual(bt.errs, []);
  });
  t('notes: accent-blind, case-blind, multi-word AND, only the list container is repainted (' + lang + ')', () => {
    const bt = boot(base({ notes: mkNotes(5) }), lang); if (lang == 'es') bt.T.setLang('es'); const before = view(bt, 'notes');
    let h = type(bt, 'nsq', 'CAFE', 'nsl');
    assert.ok(h.includes('Cafe con leche') && h.includes('Groceries') && !h.includes('Trip plan'), 'cafe matches title and accented body');
    h = type(bt, 'nsq', 'caf\u00e9 pan', 'nsl'); assert.ok(h.includes('Groceries') && !h.includes('Cafe con leche'), 'AND of two words');
    h = type(bt, 'nsq', 'old town', 'nsl'); assert.ok(h.includes('Trip plan') && !h.includes('Ideas'));
    h = type(bt, 'nsq', 'cafe nothing', 'nsl'); assert.ok(NM(h) && !h.includes('class="card"'));
    assert.equal(bt.main(), before, 'the view was not repainted');
    h = type(bt, 'nsq', '   ', 'nsl'); assert.ok(h.indexOf('Cafe con leche') < h.indexOf('Trip plan') && h.indexOf('Trip plan') < h.indexOf('Ideas'), 'order kept (updated desc)');
    assert.deepEqual(bt.errs, []);
  });
  t('bookmarks match title, url, description and tag (' + lang + ')', () => {
    const bt = boot(base({ bookmarks: mkBm(4) }), lang); if (lang == 'es') bt.T.setLang('es'); view(bt, 'bookmarks');
    for (const [q, yes, no] of [['beta', 'Beta', 'Alpha'], ['gamma.example', 'Gamma', 'Beta'], ['MAPS', 'Gamma', 'Delta'], ['work', 'Delta', 'Alpha'], ['docs work', 'Delta', 'Gamma']]) {
      const h = type(bt, 'bsq', q, 'bsl'); assert.ok(h.includes('>' + yes + '<') && !h.includes('>' + no + '<'), q);
    }
    assert.ok(NM(type(bt, 'bsq', 'zzz', 'bsl')));
    assert.deepEqual(bt.errs, []);
  });
  t('search text lives in memory only and is cleared on subsection change (' + lang + ')', () => {
    const bt = boot(base({ notes: mkNotes(5), bookmarks: mkBm(4) }), lang); view(bt, 'notes');
    type(bt, 'nsq', 'trip', 'nsl'); assert.equal(bt.T.plq.nsq, 'trip');
    assert.ok(!JSON.stringify(bt.T.S()).includes('trip') && !JSON.stringify(bt.store).includes('"nsq"'), 'not in S or storage');
    bt.T.goSub('bookmarks'); assert.equal(bt.T.plq.nsq, ''); type(bt, 'bsq', 'beta', 'bsl'); assert.equal(bt.T.plq.bsq, 'beta');
    bt.T.goSub('notes'); assert.equal(bt.T.plq.bsq, '');
    const m = bt.main(); assert.ok(m.includes('id="nsq"') && !m.includes('value="trip"') && m.includes('Ideas'));
    type(bt, 'nsq', 'trip', 'nsl'); bt.T.goSection('health'); assert.equal(bt.T.plq.nsq, '');
  });
  t('Completed is a closed details with the count and keeps its state on repaint (' + lang + ')', () => {
    const tk = [1, 2, 3].map(i => ({ id: i, title: 'T' + i, desc: '', prio: 'low', due: '', done: i > 1, created: i, subtasks: [] }));
    const bt = boot(base({ tasks: tk }), lang); if (lang == 'es') bt.T.setLang('es'); let m = view(bt, 'tasks');
    assert.ok(m.includes('<details class="wd" data-more="tkdone">') && !/data-more="tkdone" open/.test(m), 'closed by default');
    assert.ok(m.includes('<summary>' + L('Completed (2)', 'Completadas (2)') + '</summary>') || m.includes('Completed (2)'), 'count in the title');
    if (lang == 'es') { assert.equal(bt.T.ts('Completed (2)'), 'Completadas (2)') }
    bt.T.moreOpen.tkdone = true; bt.T.render(); m = bt.main(); assert.ok(/data-more="tkdone" open/.test(m), 'open state persists across repaint');
    assert.deepEqual(bt.errs, []);
  });
  t('no completed tasks: today\'s empty text, no details (' + lang + ')', () => {
    const bt = boot(base({ tasks: [{ id: 1, title: 'A', desc: '', prio: 'low', due: '', done: false, created: 1, subtasks: [] }] }), lang); const m = view(bt, 'tasks');
    assert.ok(!m.includes('data-more="tkdone"') && m.includes('>Completed</h3>') && m.includes('No tasks yet'));
  });
}
console.log('planner-search ok (' + n + ')');
