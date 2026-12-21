/* Dev-only test for the portion screen (forma-v162). The REAL index.html script boots in a vm with a small DOM (roots keep their innerHTML, ids inside them resolve,
   pointer / key / change events reach the real listeners), then: Today > Log meal (#logroot) > tap a food > portion screen. No browser needed.
   Run: node tools/portion.test.mjs */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const js = html.split('<script>').pop().split('</script>')[0];
const css = html.slice(html.indexOf('<style'), html.indexOf('</style>'));
let n = 0;
const t = (name, f) => { try { f() } catch (e) { e.message = name + ': ' + e.message; throw e } n++; console.log('ok - ' + name) };

const ymd = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const addDays = (k) => { const d = new Date(); d.setDate(d.getDate() + k); return ymd(d) };
const TD = addDays(0), YD = addDays(-3), FUT = addDays(2);

function boot(state, lang, o = {}) {
  const store = { forma1: JSON.stringify(state) };
  const hist = [{ state: null }];
  let hi = 0;
  const errs = [], toasts = [], confirms = [];
  const listeners = {};
  let focused = '';
  const mkStub = () => { const f = function () {}; const p = new Proxy(f, { get(_, k) { if (k === Symbol.toPrimitive) return () => ''; if (k === 'then') return undefined; if (k === 'length') return 0; if (['innerHTML', 'textContent', 'value', 'className', 'id', 'nodeValue'].includes(k)) return ''; if (k === 'hidden') return true; if (k === 'dataset') return {}; if (k === 'style') return {}; if (k === 'matches') return false; if (k === 'forEach') return () => {}; return p }, set() { return true }, apply() { return p }, construct() { return p } }); return p };
  const stub = mkStub();
  const cl = { toggle() {}, add() {}, remove() {}, contains() { return false } };
  /* roots: keep innerHTML; ids inside resolve to element objects that live until the root is rewritten */
  const roots = {}, cache = {}, dyn = {};
  const rootEl = id => roots[id] || (roots[id] = {
    id, _h: '', classList: cl, style: {}, dataset: {}, offsetHeight: 0, scrollTop: 0,
    get innerHTML() { return this._h }, set innerHTML(v) { for (const m of this._h.matchAll(/ id="([^"]+)"/g)) { delete cache[m[1]]; delete dyn[m[1]] } this._h = String(v) },
    querySelector(sel) { return q(sel, this) }, querySelectorAll(sel) { return qa(sel, this) }, contains() { return false },
  });
  const ROOTS = ['main', 'nav', 'toast', 'portroot', 'logroot', 'restroot', 'glgroot', 'lgmroot', 'skproot', 'napsroot', 'finroot'];
  ROOTS.forEach(rootEl);
  const allHtml = () => ROOTS.map(r => roots[r]._h).join('') + Object.values(dyn).join('');
  const attrOf = (h, id, a) => { const m = new RegExp('<[a-z]+[^>]* id="' + id + '"[^>]*>').exec(h); if (!m) return null; const x = new RegExp(' ' + a + '="([^"]*)"').exec(m[0]); return x ? x[1] : null };
  const mkEl = (id) => {
    const h = allHtml(); if (!new RegExp(' id="' + id + '"').test(h)) return null;
    if (cache[id]) return cache[id];
    const attrs = {}; let value = attrOf(h, id, 'value') ?? '';
    if (id == 'ml') value = 'Breakfast';
    if (id == 'pml') value = (/<option selected>([^<]*)<\/option>/.exec(roots.portroot._h) || [])[1] || 'Breakfast';
    const el = cache[id] = {
      id, dataset: {}, attrs, _h: '', textContent: '', value, hidden: false, style: { width: '', props: {}, setProperty(k, v) { this.props[k] = v } }, classes: new Set(),
      classList: { toggle: (c, on) => { on === undefined ? (el.classes.has(c) ? el.classes.delete(c) : el.classes.add(c)) : on ? el.classes.add(c) : el.classes.delete(c) }, add: c => el.classes.add(c), remove: c => el.classes.delete(c), contains: c => el.classes.has(c) },
      setAttribute(k, v) { attrs[k] = String(v) }, getAttribute(k) { return attrs[k] ?? attrOf(allHtml(), id, k) }, hasAttribute(k) { return k in attrs },
      focus() { focused = id }, select() {}, scrollIntoView() {}, setPointerCapture(pid) { el.captured = pid },
      get innerHTML() { return this._h }, set innerHTML(v) { for (const m of this._h.matchAll(/ id="([^"]+)"/g)) delete cache[m[1]]; this._h = String(v); this._cols = null; dyn[id] = this._h },
      querySelector() { return null },
      querySelectorAll(sel) { if (sel != '.pdc') return []; const k = (this._h.match(/class="pdc"/g) || []).length; if (!this._cols || this._cols.length != k) this._cols = Array.from({ length: k }, () => ({ style: {} })); return this._cols },
      closest(s) { return s == '#porr' && id == 'porr' ? el : null },
    };
    if (id == 'pml') {
      /* the CSS rule select{display:none} hides every native select: only a .dd widget built by dd() makes it usable. Model that: a select is "visible" only when dd() has put a widget after it. */
      const names = [...(/<select id="pml"[^>]*>([\s\S]*?)<\/select>/.exec(roots.portroot._h) || [, ''])[1].matchAll(/<option[^>]*>([^<]*)<\/option>/g)].map(x => ({ text: x[1], value: x[1] }));
      el.options = names; el.widget = null;
      Object.defineProperty(el, 'selectedIndex', { get() { return Math.max(0, names.findIndex(o => o.value == el.value)) }, set(i) { el.value = names[i].value } });
      Object.defineProperty(el, 'nextElementSibling', { get() { return el.widget } });
      el.after = w => { el.widget = w };
      el.dispatchEvent = ev => { for (const f of listeners[ev.type] || []) { try { f(Object.assign({ target: el }, ev)) } catch (e) { errs.push(e) } } };
    }
    if (id == 'porkc') { Object.defineProperty(el, '_h', { value: roots.portroot._h.match(/<span class="pkc"[^>]*>([\s\S]*?)<\/span><span class="pku">/)[1], writable: true }) }
    return el;
  };
  const q = (sel, scope) => {
    let m;
    if ((m = /^#([\w]+)$/.exec(sel))) return roots[m[1]] || mkEl(m[1]) || (/^(por|pm|pml|qty|ml|fq|fl|fw|ft|fc2|ql|dq|logt)/.test(m[1]) ? null : stub);
    if (sel == '.mdl:not([hidden])' || sel == '.dd.open' || sel == '.dd.open,.dp.open') return null;
    if (sel == '.glgm' && scope) return scope._h.includes('glgm') ? { closest: () => null, querySelector: () => stub, scrollTop: 0, classList: cl, focus() {} } : null;
    if ((m = /^#(\w+) \.glgm$/.exec(sel))) return roots[m[1]] && roots[m[1]]._h.includes('glgm') ? { closest: () => null, querySelector: () => null } : null;
    if ((m = /^#(\w+) \[data-a=(\w+)\]$/.exec(sel))) { const h = roots[m[1]] && roots[m[1]]._h + Object.values(dyn).join(''); return h && h.includes('data-a="' + m[2] + '"') ? { focus() { focused = m[2] }, click() { click(m[2]) } } : null }
    if (sel == '#portroot .porb') return (roots.portroot._h + Object.values(dyn).join('')).includes('class="porb"') ? { focus() { focused = 'porb' } } : null;
    if (/^#logroot \.fo\[data-i="\d+"\]$/.test(sel)) return (roots.logroot._h + Object.values(dyn).join('')).includes('data-i="' + /\d+/.exec(sel)[0] + '"') ? { focus() { focused = 'fo' } } : null;
    if (sel == '#logroot .fo.on') return (roots.logroot._h + Object.values(dyn).join('')).includes('class="fo on"') ? { focus() { focused = 'fo' } } : null;
    if (/glgm/.test(sel)) { const hit = sel.split(',').some(s => { const r = /^#(\w+) \.glgm$/.exec(s.trim()); return r && roots[r[1]] && roots[r[1]]._h.includes('glgm') }); return hit ? { closest: () => null, querySelector: s2 => { for (const m2 of s2.matchAll(/data-a="(\w+)"/g)) if (allHtml().includes('data-a="' + m2[1] + '"')) return { click() { click(m2[1]) } }; return null } } : null }
    return stub;
  };
  const qa = (sel) => { if (sel == 'select') { const e = mkEl('pml'); return e ? [e] : [] }  if (/glgm/.test(sel)) { const k = sel.split(',').filter(s => { const r = /^#(\w+) \.glgm$/.exec(s.trim()); return r && roots[r[1]] && roots[r[1]]._h.includes('glgm') }).length; return Array.from({ length: k }, () => ({})) } return [] };
  /* minimal div for dd(): innerHTML builds the .ddb button and the .ddl list (items parsed from the markup), like the real widget */
  const mkDiv = () => {
    const cls = new Set(), btn = { disabled: false, attrs: {}, onclick: null, firstChild: { textContent: '' }, setAttribute(k, v) { this.attrs[k] = String(v) } };
    const items = []; const list = { onclick: null, querySelectorAll: () => items };
    const w = { classList: { toggle: (c, on) => { on === undefined ? (cls.has(c) ? cls.delete(c) : cls.add(c)) : on ? cls.add(c) : cls.delete(c) }, add: c => cls.add(c), remove: c => cls.delete(c), contains: c => cls.has(c) }, cls, className: '', firstChild: btn, lastChild: list, items, btn, list,
      set innerHTML(v) { this._h = v; btn.firstChild.textContent = (/<span>([^<]*)<\/span>/.exec(v) || [, ''])[1]; items.length = 0; for (const m of v.matchAll(/<div class="ddo ([^"]*)" data-i="(\d+)">([^<]*)<\/div>/g)) { const it = { dataset: { i: m[2] }, textContent: m[3], on: !!m[1].trim(), classList: { toggle: (c, on) => { it.on = on } }, closest: s2 => s2 == '.ddo' ? it : null }; items.push(it) } }, get innerHTML() { return this._h } };
    return new Proxy(w, { get: (o, k) => k in o ? o[k] : stub, set: (o, k, v) => { if (k == 'className') for (const c of String(v).split(' ')) if (c) cls.add(c); o[k] = v; return true } });
  };
  const doc = new Proxy({
    documentElement: { dataset: {}, classList: cl, style: {}, lang: 'en' }, body: stub, hidden: false,
    addEventListener(e, f) { (listeners[e] = listeners[e] || []).push(f) },
    getElementById: id => roots[id] || mkEl(id) || (/^(por|pm|pml|qty|ml|fq|fl|fw|ft|fc2|ql|dq|logt)/.test(id) ? null : stub),
    querySelector: s => q(s), querySelectorAll: s => qa(s),
    createElement: () => mkDiv(), createTextNode: () => stub, createTreeWalker: () => ({ nextNode: () => null }),
    get activeElement() { return null },
  }, { get: (o, k) => k in o ? o[k] : stub });
  const win = {
    addEventListener(e, f) { (listeners['w:' + e] = listeners['w:' + e] || []).push(f) },
    scrollTo() {}, matchMedia: () => ({ matches: !!o.reduce, addEventListener() {}, addListener() {} }),
    history: null, location: { reload() {}, search: '', hash: '', href: '' }, navigator: { language: lang || 'en', serviceWorker: undefined },
    localStorage: { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = v }, removeItem: k => { delete store[k] } },
    scrollY: 0, scrollBy() {}, innerWidth: 400, innerHeight: 800, setTimeout: () => 0, clearTimeout() {}, setInterval: () => 0, clearInterval() {},
    requestAnimationFrame: o.raf || (() => 0), cancelAnimationFrame() {},
  };
  win.history = {
    get state() { return hist[hi].state },
    pushState(s) { hist.length = hi + 1; hist.push({ state: JSON.parse(JSON.stringify(s)) }); hi++ },
    replaceState(s) { hist[hi] = { state: JSON.parse(JSON.stringify(s)) } },
    back() { if (hi > 0) { hi--; for (const f of listeners['w:popstate'] || []) f({ state: hist[hi].state }) } },
    go(k) { hi = Math.max(0, hi + k); for (const f of listeners['w:popstate'] || []) f({ state: hist[hi].state }) },
  };
  const hour = o.hour ?? 8, PDate = class extends Date { constructor(...a) { if (a.length) super(...a); else { super(); this.setHours(hour, 30, 0, 0) } } };
  const ctx = vm.createContext(Object.assign({ document: doc, window: win, console, Date: PDate, Math, JSON, Intl, Promise, URL, Blob: function () {}, MutationObserver: function () { this.observe = () => {} }, IntersectionObserver: function () { this.observe = () => {} }, Event: class { constructor(type, o) { this.type = type; Object.assign(this, o) } }, Notification: undefined, fetch: () => Promise.resolve({}), alert() {}, confirm: m => { confirms.push(m); return o.confirm !== false }, prompt: () => '', screen: {}, getComputedStyle: () => ({ getPropertyValue: () => '' }), CSS: { supports: () => false }, performance: { now: () => 0 }, structuredClone }, win));
  ctx.self = ctx;
  const probe = '\n;globalThis.__t={portUL,S:()=>S,save,render,go,goSection,tot,calc,dayGoal,ts,D,R,setLang:l=>{LANG=l;applyLang()},get por(){return por},set fsel(v){fsel=v},get fsel(){return fsel},get hd(){return hd},get logo(){return logo},get day(){return day},set day(v){day=v},portNext,portSnap,portParse,qtyBigOk,portLast,portCalc,portBase,portDigits,portHtml,portHtmlLive:()=>roots.portroot._h,esc,toastText:()=>document.getElementById("toast")&&0}';
  try { vm.runInContext(js + probe, ctx, { filename: 'index.html' }) } catch (e) { errs.push(e) }
  const click = (a, extra = {}) => {
    const b = { dataset: Object.assign({ a }, extra), closest: () => b, parentNode: { querySelector: () => null, querySelectorAll: () => [] } };
    const ev = { target: { closest: s => (s == 'button' || s == '[data-a="' + a + '"]' ? b : null), classList: { contains: () => false } }, preventDefault() {}, composedPath: () => [] };
    for (const f of listeners.click || []) { try { f(ev) } catch (e) { errs.push(e) } }
  };
  const fire = (type, target, extra) => { const ev = Object.assign({ target, preventDefault() {}, stopPropagation() {} }, extra); for (const f of listeners[type] || []) { try { f(ev) } catch (e) { errs.push(e) } } };
  const T = ctx.__t;
  const toastEl = () => cache.toast;
  const b = {
    T, errs, click, fire, roots, cache, win, confirms, listeners, ctx,
    focused: () => focused, hist: () => ({ hi, len: hist.length }), back: () => win.history.back(),
    el: id => roots[id] || mkEl(id),
    portHtml: () => roots.portroot._h, logHtml: () => roots.logroot._h,
    get por() { return T.por }, S: () => T.S(),
    ruler: () => mkEl('porr'),
    drag: (dx, o2 = {}) => { const r = mkEl('porr'), pid = o2.pid ?? 1, t0 = o2.t0 ?? 1000; fire('pointerdown', r, { pointerId: pid, clientX: 200, timeStamp: t0 }); const steps = o2.steps || 4; for (let i = 1; i <= steps; i++) fire('pointermove', r, { pointerId: pid, clientX: 200 + dx * i / steps, timeStamp: t0 + i * (o2.dt ?? 16) }); fire('pointerup', r, { pointerId: pid, clientX: 200 + dx, timeStamp: t0 + steps * (o2.dt ?? 16) + 1 }) },
    key: (key, id = 'porr') => fire('keydown', { id }, { key }),
    ddWidget: () => { const e = mkEl('pml'); return e && e.widget },
    ddPick: i => { const e = mkEl('pml'), w = e.widget; w.list.onclick({ target: w.items[i], stopPropagation() {} }) },
    open: (id) => { b.click('logo'); b.click('pick', { i: String(id) }) },
    digits: () => { const h = roots.portroot._h, m = /id="porkc"[^>]*>([\s\S]*?)<\/span><span class="pku"/.exec(h); return null },
  };
  return b;
}

const FOODS = [
  { id: 1, name: 'Chicken breast (raw)', cat: 'Protein', b: 'g', k: 120, p: 23, c: 0, f: 2.6 },
  { id: 2, name: 'White rice (cooked)', cat: 'Carbs', b: 'g', k: 130, p: 2.7, c: 28, f: .3 },
  { id: 3, name: 'Whole egg', cat: 'Protein', b: 'u', k: 72, p: 6.3, c: .4, f: 4.8 },
  { id: 4, name: 'Oats (dry)', cat: 'Carbs', b: 'g', k: 389, p: 16.9, c: 66, f: 6.9 },
];
const base = (extra = {}) => Object.assign({ p: { sex: 'm', w: 80, wu: 'kg', h: 180, hu: 'cm', age: 30, act: 1.55, goal: 'maint', pct: 0, kcal: 0, mode: 'pct', name: 'Ana' }, mods: { health: true, finance: true, planner: true }, sec: 'health', subOf: { health: 'today' }, done: true, foods: FOODS, rec: [], log: {} }, extra);
const opened = (extra, lang, id = 1, o) => { const b = boot(base(extra), lang, o); b.T.goSection('health'); b.open(id); return b };
const dgOf = b => b.T.dayGoal(b.T.day);
const kcalText = b => { const el = b.el('porkc'), h = [...el.innerHTML.matchAll(/translateY\((-?\d+)em\)/g)].map(m => String(-m[1] || 0)); const cols = el._cols && el._cols.length == h.length ? el._cols : null; return h.map((d, i) => cols && cols[i].style.transform ? /(\d+)em/.exec(cols[i].style.transform)[1] : d).join('') };

/* ---------------------------------------------------------------- (a) opening */
t('(a) real boot has no errors; Log meal opens #logroot, tapping a food opens the portion dialog with meal, date and name', () => {
  const b = boot(base(), 'en');
  assert.deepEqual(b.errs, []);
  b.T.goSection('health');
  b.click('logo');
  assert.equal(b.T.logo, true);
  assert.ok(!b.logHtml().includes('id="qty"') && !b.logHtml().includes('data-a="add"'), 'Pick has no amount or Add to day');
  assert.equal(b.T.hd, 1);
  assert.equal(b.portHtml(), '');
  b.click('pick', { i: '1' });
  assert.deepEqual(b.errs, []);
  const h = b.portHtml();
  for (const s of ['role="dialog"', 'aria-modal="true"', 'aria-labelledby="port"', 'id="port"', 'Chicken breast (raw)', '<option selected>Breakfast</option>', '<option>Lunch</option>', '<option>Dinner</option>', '<option>Snack</option>', '<span>Today</span>', 'data-a="portx"', 'aria-label="Back"', 'role="slider"', 'aria-label="Amount in grams"', 'data-a="portm"', 'data-a="portp"', 'data-a="porte"', 'data-a="portreg"', 'Log breakfast', 'id="porkc"', '120 kcal per 100 g'])
    assert.ok(h.includes(s), 'missing ' + s);
  assert.ok(h.includes(new Date().toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })), 'readable date');
  assert.equal(b.T.hd, 2, 'second history entry');
  assert.equal(b.por.q, 100);
  assert.equal(b.T.S().log[TD], undefined, 'nothing saved by opening');
  assert.equal(b.el('qty'), null, 'Pick has no #qty to keep in sync');
});

t('(a) a unit food opens in units with the unit labels; double tap on the food opens one screen', () => {
  const b = boot(base(), 'en'); b.T.goSection('health'); b.click('logo');
  b.click('pick', { i: '3' }); const first = b.por; b.click('pick', { i: '3' }); b.click('pick', { i: '1' });
  assert.equal(b.por, first, 'same screen, no second open');
  assert.equal(b.T.hd, 2, 'one history entry only');
  const h = b.portHtml();
  assert.ok(h.includes('aria-label="Amount in units"') && h.includes('72 kcal per unit') && h.includes('1 unit<') && !h.includes('1 units') && h.includes('Whole egg'));
  assert.equal(b.por.q, 1);
  assert.deepEqual(b.errs, []);
});

t('(a) singular and plural units en and es (forma-v167): 1 unit / 2 units, 1 unidad / 2 unidades, grams unchanged', () => {
  for (const [lang, one, many, frac] of [['en', '1 unit', '2 units', '1.5 units'], ['es', '1 unidad', '2 unidades', '1,5 unidades']]) {
    const b = boot(base(), lang); b.T.goSection('health'); b.click('logo'); b.click('pick', { i: '3' }); b.click('pick', { i: '1' });
    assert.ok(b.portHtml().includes('1 unit<') && !b.portHtml().includes('1 units'), 'source html is singular for 1');
    const ts = lang == 'es' ? b.T.ts : x => x, f = b.por.f;
    assert.equal(ts(b.T.portUL(f, 1)), one, lang + ' singular');
    assert.equal(ts(b.T.portUL(f, 2)), many, lang + ' plural');
    assert.equal(ts(b.T.portUL(f, 1.5)), frac, lang + ' 1.5 is plural');
    assert.equal(ts(b.T.portUL(f, 0)), lang == 'en' ? '0 units' : '0 unidades', lang + ' zero is plural');
    assert.equal(b.T.portUL({ b: 'g' }, 1), '1 g', 'grams unchanged');
    assert.equal(ts('11 units'), lang == 'en' ? '11 units' : '11 unidades', lang + ' 11 stays plural');
  }
});

t('(a) the date in the header is the day being edited and a past day shows no Today prefix', () => {
  const b = boot(base(), 'en'); b.T.goSection('health'); b.T.day = YD; b.click('logo'); b.click('pick', { i: '1' });
  assert.ok(!b.portHtml().includes('<span>Today</span>'));
  const d = new Date(YD + 'T00:00');
  assert.ok(b.portHtml().includes(d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })));
});

/* ---------------------------------------------------------------- (b) initial value and pure helpers */
t('(b) starts at the last quantity used for that food (most recent day, last entry), ignores future days and other foods', () => {
  const st = { log: { [YD]: [{ i: 1, q: 150, m: 'Lunch' }, { i: 1, q: 175, m: 'Dinner' }, { i: 2, q: 300, m: 'Lunch' }], [addDays(-10)]: [{ i: 1, q: 90, m: 'Lunch' }], [FUT]: [{ i: 1, q: 999, m: 'Lunch' }] } };
  const b = opened(st, 'en', 1);
  assert.equal(b.por.q, 175);
  assert.ok(b.portHtml().includes('aria-valuenow="175"'));
  assert.equal(opened(st, 'en', 2).por.q, 300);
  assert.equal(opened(st, 'en', 4).por.q, 100, 'never used: default 100 g');
  assert.equal(opened(st, 'en', 3).por.q, 1, 'never used: default 1 unit');
});

t('(b) a stored quantity outside the limits or not a number falls back to the default', () => {
  const st = { log: { [YD]: [{ i: 1, q: 9000, m: 'Lunch' }, { i: 3, q: 80, m: 'Lunch' }] } };
  assert.equal(opened(st, 'en', 1).por.q, 100);
  assert.equal(opened(st, 'en', 3).por.q, 1);
  const b = boot(base(), 'en'); const f = FOODS[0];
  assert.equal(b.T.portLast(1, { [YD]: [{ i: 1, q: 0 }, { i: 1, q: -5 }, { i: 1, q: NaN }] }, f, TD), 100);
});

t('(b) step helpers: 5 g and 0.5 units, snapping, never 0, never above the limits', () => {
  const b = boot(base(), 'en'), g = FOODS[0], u = FOODS[2], T = b.T;
  assert.equal(T.portNext(g, 100, 1), 105); assert.equal(T.portNext(g, 100, -1), 95);
  assert.equal(T.portNext(g, 137, 1), 140); assert.equal(T.portNext(g, 137, -1), 135);
  assert.equal(T.portNext(g, 5, -1), 5, 'no 0 g'); assert.equal(T.portNext(g, 5000, 1), 5000); assert.equal(T.portNext(g, 100, 1, 10), 150); assert.equal(T.portNext(g, 20, -1, 10), 5);
  assert.equal(T.portNext(u, 1, 1), 1.5); assert.equal(T.portNext(u, 1, -1), .5); assert.equal(T.portNext(u, .5, -1), .5, 'no 0 units'); assert.equal(T.portNext(u, 50, 1), 50); assert.equal(T.portNext(u, 1.25, 1), 1.5); assert.equal(T.portNext(u, 1.25, -1), 1);
  assert.equal(T.portNext(g, 6000, -1), 5000, 'above the limit comes back to it');
  assert.equal(T.portSnap(g, 102), 100); assert.equal(T.portSnap(g, 103), 105); assert.equal(T.portSnap(g, -40), 5); assert.equal(T.portSnap(g, 99999), 5000); assert.equal(T.portSnap(u, 1.3), 1.5); assert.equal(T.portSnap(u, NaN), .5);
});

t('(b) portParse accepts a plain positive number with a dot or a comma and rejects everything else', () => {
  const { T } = boot(base(), 'en');
  for (const [raw, v] of [['150', 150], ['137.5', 137.5], ['137,5', 137.5], [' 80 ', 80], ['.5', .5], ['2.', 2], ['1.234', 1.23]]) assert.equal(T.portParse(raw), v, raw);
  for (const raw of ['', '   ', '0', '0.0', '-5', '+5', 'abc', '1e3', '12 g', '1,2,3', 'NaN', 'Infinity', '--1', '10000000']) assert.equal(T.portParse(raw), null, JSON.stringify(raw));
});

/* ---------------------------------------------------------------- (c) ruler, buttons, keyboard */
t('(c) dragging the ruler left raises the amount in 5 g steps, right lowers it; the screen follows live', () => {
  const b = opened({}, 'en', 1);
  b.drag(-60);
  assert.equal(b.por.q, 125, '60 px = 5 steps x 5 g');
  assert.ok(b.ruler().attrs['aria-valuenow'] == '125' && b.ruler().attrs['aria-valuetext'] == '125 g');
  assert.equal(kcalText(b), '150', '125 g x 1.2 kcal');
  assert.equal(b.el('porbv').textContent, '125 g');
  b.drag(30);
  assert.equal(b.por.q, 115, 'a new drag starts from the current value: 30 px right = 2.5 steps down, 112.5 snaps to 115');
});

t('(c) drag snaps to the step and never goes below one step or above the limit', () => {
  const b = opened({}, 'en', 1);
  b.drag(5000); assert.equal(b.por.q, 5, 'far right: minimum 5 g, never 0');
  b.drag(-100000); assert.equal(b.por.q, 5000, 'far left: 5000 g');
  const bu = opened({}, 'en', 3);
  bu.drag(-24); assert.equal(bu.por.q, 2, '24 px = 2 steps x 0.5 unit');
  bu.drag(-12); assert.equal(bu.por.q, 2.5);
  bu.drag(-100000); assert.equal(bu.por.q, 50, 'limit 50 units');
  bu.drag(100000); assert.equal(bu.por.q, .5);
  assert.deepEqual(b.errs.concat(bu.errs), []);
});

t('(c) drag from a quantity that is not on the grid snaps to the grid', () => {
  const b = opened({ log: { [YD]: [{ i: 1, q: 137, m: 'Lunch' }] } }, 'en', 1);
  assert.equal(b.por.q, 137);
  b.drag(-12); assert.equal(b.por.q, 140, '137 + 5 g = 142 snaps to 140');
});

t('(c) dragging captures the pointer, ignores other pointers and a cancelled drag keeps the live value', () => {
  const b = opened({}, 'en', 1), r = b.ruler();
  b.fire('pointerdown', r, { pointerId: 7, clientX: 200, timeStamp: 1 });
  assert.equal(r.captured, 7);
  b.fire('pointermove', r, { pointerId: 9, clientX: 100, timeStamp: 2 });
  assert.equal(b.por.q, 100, 'other pointer ignored');
  b.fire('pointermove', r, { pointerId: 7, clientX: 176, timeStamp: 3 });
  assert.equal(b.por.q, 110);
  b.fire('pointercancel', r, { pointerId: 7, clientX: 176, timeStamp: 4 });
  assert.equal(b.por.drag, null);
  b.fire('pointermove', r, { pointerId: 7, clientX: 0, timeStamp: 5 });
  assert.equal(b.por.q, 110, 'moves after the end do nothing');
});

t('(c) the ruler tick offset follows the value (--pr = steps modulo 10)', () => {
  const b = opened({}, 'en', 1);
  assert.equal(b.ruler().style.props['--pr'], '0.000');
  b.click('portp'); assert.equal(b.ruler().style.props['--pr'], '1.000');
  b.drag(-12 * 9); assert.equal(b.ruler().style.props['--pr'], '0.000', '30 steps');
});

t('(c) - and + buttons step by 5 g or 0.5 unit and stop at the limits', () => {
  const b = opened({}, 'en', 1);
  b.click('portp'); b.click('portp'); assert.equal(b.por.q, 110);
  b.click('portm'); assert.equal(b.por.q, 105);
  for (let i = 0; i < 40; i++) b.click('portm'); assert.equal(b.por.q, 5, 'never 0 or negative');
  const u = opened({}, 'en', 3);
  u.click('portp'); assert.equal(u.por.q, 1.5); u.click('portm'); u.click('portm'); assert.equal(u.por.q, .5); u.click('portm'); assert.equal(u.por.q, .5);
  assert.ok(u.portHtml().includes('aria-label="Decrease amount"') && u.portHtml().includes('aria-label="Increase amount"'));
});

t('(c) keyboard on the slider: arrows, PageUp/PageDown by 10 steps, Home, End; aria-live gets the final value', () => {
  const b = opened({}, 'en', 1);
  b.key('ArrowRight'); assert.equal(b.por.q, 105); b.key('ArrowUp'); assert.equal(b.por.q, 110);
  b.key('ArrowLeft'); b.key('ArrowDown'); assert.equal(b.por.q, 100);
  b.key('PageUp'); assert.equal(b.por.q, 150); b.key('PageDown'); b.key('PageDown'); assert.equal(b.por.q, 50);
  b.key('Home'); assert.equal(b.por.q, 5); b.key('End'); assert.equal(b.por.q, 5000);
  b.key('Tab'); assert.equal(b.por.q, 5000);
  assert.equal(b.el('porlv').textContent, '6000 kcal', 'live region has the last value');
  assert.ok(/id="porr" role="slider" tabindex="0"/.test(b.portHtml()), 'focusable slider');
});

t('(c) live region is not touched while dragging, only at the end', () => {
  const b = opened({}, 'en', 1);
  const r = b.ruler(); b.fire('pointerdown', r, { pointerId: 1, clientX: 200, timeStamp: 1 });
  b.fire('pointermove', r, { pointerId: 1, clientX: 140, timeStamp: 2 });
  assert.equal(b.el('porlv').textContent, '120 kcal', 'unchanged mid drag');
  b.fire('pointerup', r, { pointerId: 1, clientX: 140, timeStamp: 3 });
  assert.equal(b.el('porlv').textContent, '150 kcal');
});

t('(c) inertia: a fast flick keeps moving after release; reduced motion has none', () => {
  const frames = []; const raf = f => { frames.push(f); return frames.length };
  const b = opened({}, 'en', 1, { raf });
  b.drag(-200, { steps: 4, dt: 4 });
  const q0 = b.por.q; assert.ok(frames.length > 0, 'flick scheduled');
  let ts = 0; for (let i = 0; i < 600 && frames.length; i++) { ts += 16; frames.shift()(ts) }
  assert.ok(b.por.q > q0, 'moved on after release: ' + q0 + ' -> ' + b.por.q);
  assert.equal(b.por.q % 5, 0);
  const f2 = []; const r = opened({}, 'en', 1, { raf: f => f2.push(f), reduce: true });
  r.drag(-200, { steps: 4, dt: 4 }); assert.equal(f2.length, 0, 'no animation frames under reduced motion');
  const s = opened({}, 'en', 1, { raf }); frames.length = 0; s.drag(-20, { steps: 4, dt: 100 }); assert.equal(frames.length, 0, 'slow drag does not fling');
});

/* ---------------------------------------------------------------- (d) exact number */
t('(d) tapping the bubble opens a decimal input with the value; Enter confirms the exact number without snapping', () => {
  const b = opened({}, 'en', 1);
  b.click('porte');
  const h = b.el('porbw').innerHTML;
  assert.ok(/<input id="porin" inputmode="decimal"[^>]*value="100"/.test(h) && h.includes('aria-describedby="porer"'), h);
  assert.equal(b.focused(), 'porin');
  b.el('porin').value = '137';
  b.key('Enter', 'porin');
  assert.equal(b.por.q, 137); assert.equal(b.por.ed, null);
  assert.ok(b.el('porbw').innerHTML.includes('data-a="porte"') && b.el('porbw').innerHTML.includes('137 g'));
  assert.equal(kcalText(b), '164', '137 x 1.2 = 164.4');
  assert.equal(b.focused(), 'porb', 'focus goes back to the bubble');
  assert.equal(b.el('qty'), null);
});

t('(d) invalid values show an alert error and keep the old amount; the input stays open', () => {
  const b = opened({}, 'en', 1);
  for (const bad of ['0', '-5', 'abc', '', '1e3', '0,0']) {
    b.click('porte'); b.el('porin').value = bad; b.key('Enter', 'porin');
    assert.equal(b.por.q, 100, bad); assert.notEqual(b.por.ed, null, 'still editing ' + bad);
    assert.equal(b.el('porer').textContent, 'Enter an amount greater than 0');
    assert.equal(b.el('porin').attrs['aria-invalid'], 'true');
    b.key('Escape'); // first Escape cancels the edit only
    assert.equal(b.por.ed, null); assert.ok(b.por, 'screen still open');
  }
  assert.ok(/<p class="note err" id="porer" role="alert">/.test(b.portHtml()));
  assert.deepEqual(b.errs, []);
});

t('(d) Escape in the input cancels the edit without closing; a second Escape closes the screen', () => {
  const b = opened({}, 'en', 1);
  b.click('porte'); b.el('porin').value = '250'; b.key('Escape', 'porin');
  assert.equal(b.por.q, 100); assert.ok(b.por && b.por.ed === null);
  assert.ok(b.logHtml().includes('glgm'), 'log sheet untouched');
  b.key('Escape', 'porr'); assert.equal(b.por, null);
});

t('(d) leaving the field (blur) confirms a valid number; - and + confirm it first', () => {
  const b = opened({}, 'en', 1);
  b.click('porte'); b.el('porin').value = '83'; b.fire('focusout', { id: 'porin' }, {});
  assert.equal(b.por.q, 83);
  b.click('porte'); b.el('porin').value = '90'; b.click('portp');
  assert.equal(b.por.q, 95, '90 confirmed, then +5');
  b.click('porte'); b.el('porin').value = 'xx'; b.click('portp');
  assert.equal(b.por.q, 95, 'invalid stays, + does nothing'); assert.notEqual(b.por.ed, null);
});

t('(d) comma decimals work in Spanish and units accept halves and quarters; the field shows the Spanish decimal', () => {
  const b = opened({ lang: 'es' }, 'es', 3);
  b.click('porte'); b.el('porin').value = '2,5'; b.key('Enter', 'porin');
  assert.equal(b.por.q, 2.5);
  b.click('porte'); assert.ok(/value="2,5"/.test(b.el('porbw').innerHTML));
  b.el('porin').value = '1.25'; b.key('Enter', 'porin'); assert.equal(b.por.q, 1.25);
});

t('(d) the maximum amount is logged without a confirm (the confirm of qtyBigOk only triggers above it, as in Add to day)', () => {
  const b = opened({}, 'en', 1, { confirm: false });
  b.click('porte'); b.el('porin').value = '5000'; b.key('Enter', 'porin');
  b.click('portreg');
  assert.deepEqual(b.confirms, []);
  assert.equal(b.S().log[TD][0].q, 5000);
  assert.equal(b.T.qtyBigOk(FOODS[0], 5001), false, 'Add to day limit unchanged');
});

/* ---------------------------------------------------------------- (e) macros and Today bar */
t('(e) kcal and macros equal the tot() math for the portion, grams per 100 g or per unit', () => {
  const b = opened({}, 'en', 1);
  b.click('porte'); b.el('porin').value = '250'; b.key('Enter', 'porin');
  const f = FOODS[0], m = 2.5, dg = dgOf(b);
  assert.equal(kcalText(b), String(Math.round(f.k * m)));
  assert.equal(b.el('pmgp').textContent, (Math.round(f.p * m * 10) / 10) + ' g');
  assert.equal(b.el('pmgc').textContent, '0 g'); assert.equal(b.el('pmgf').textContent, (Math.round(f.f * m * 10) / 10) + ' g');
  assert.equal(b.el('pmpp').textContent, Math.round(f.p * m / dg.p * 100) + '% of daily goal');
  assert.equal(b.el('pmbp').style.width, Math.min(100, f.p * m / dg.p * 100) + '%');
  const u = opened({}, 'en', 3); u.click('portp'); u.click('portp');
  assert.equal(kcalText(u), String(Math.round(72 * 2))); assert.equal(u.el('pmgp').textContent, '12.6 g');
  assert.equal(u.el('pmgc').textContent, '0.8 g');
});

t('(e) the portion preview matches what logging really adds to tot(day)', () => {
  const b = opened({ log: { [TD]: [{ i: 2, q: 200, m: 'Lunch' }] } }, 'en', 4);
  b.click('porte'); b.el('porin').value = '55'; b.key('Enter', 'porin');
  const before = b.T.tot(TD), c = b.T.portCalc(FOODS[3], 55);
  b.click('portreg');
  const after = b.T.tot(TD);
  for (const k of ['k', 'p', 'c', 'f']) assert.ok(Math.abs(after[k] - before[k] - c[k]) < 1e-9, k);
  assert.equal(kcalText(b), String(Math.round(389 * .55)));
});

t('(e) Today bar: eaten (strong) and the portion (soft), text "Today: X of Y kcal" with the budget Today shows', () => {
  const b = opened({ log: { [TD]: [{ i: 2, q: 300, m: 'Lunch' }] } }, 'en', 1);
  const dg = dgOf(b), y = Math.round(dg.k), eaten = 130 * 3, port = 120;
  assert.equal(b.el('portt').textContent, 'Today: ' + eaten + ' of ' + y.toLocaleString('en-US') + ' kcal');
  assert.equal(b.el('portbe').style.width, eaten / y * 100 + '%');
  assert.equal(b.el('portbs').style.width, port / y * 100 + '%');
  assert.equal(b.el('porwn').innerHTML, '', 'no warning under the goal');
  assert.ok(!b.el('portb').classes.has('pov'));
  b.click('portp'); assert.equal(b.el('portbs').style.width, 126 / y * 100 + '%', 'soft segment follows the amount');
});

t('(e) the budget is the one Today shows: dayGoal(day).k, also when the weekly plan changes it', () => {
  const st = { auto: 1 };
  const b = opened(st, 'en', 1);
  assert.equal(b.por.dg.k, b.T.dayGoal(TD).k);
  assert.ok(b.el('portt').textContent.includes(Math.round(b.T.dayGoal(TD).k).toLocaleString('en-US')));
});

t('(e) over-goal warning appears only when eaten + portion exceeds the goal and names the excess', () => {
  const b = opened({}, 'en', 4), y = Math.round(dgOf(b).k);
  b.click('porte'); b.el('porin').value = String(Math.round(y / 3.89) - 5); b.key('Enter', 'porin');
  assert.equal(b.el('porwn').innerHTML, '', 'just under the goal: no warning');
  const q = Math.floor(y / 3.89) + 40; b.click('porte'); b.el('porin').value = String(q); b.key('Enter', 'porin');
  const over = Math.round(389 * q / 100 - y);
  assert.ok(over > 0);
  assert.ok(b.el('porwn').innerHTML.includes('This puts you ' + over.toLocaleString('en-US') + ' kcal over your goal'), b.el('porwn').innerHTML);
  assert.ok(b.el('porwn').innerHTML.includes('class="sxt"') && b.el('porwn').innerHTML.includes('class="ic'), 'icon + text, not colour alone');
  assert.ok(b.el('portb').classes.has('pov')); assert.ok(b.el('portbe').style.width && Number(b.el('portbe').style.width.slice(0, -1)) + Number(b.el('portbs').style.width.slice(0, -1)) <= 100.0000001);
  assert.ok(/id="porwn" role="status"/.test(b.portHtml()));
  b.click('portm'); b.click('portm'); b.click('portm'); b.click('portm'); b.click('portm'); b.click('portm'); b.click('portm'); b.click('portm');
  b.click('portm'); b.click('portm'); b.click('portm'); b.click('portm'); b.click('portm'); b.click('portm'); b.click('portm'); b.click('portm');
  b.click('portm'); b.click('portm'); b.click('portm'); b.click('portm'); b.click('portm'); b.click('portm'); b.click('portm'); b.click('portm');
  assert.equal(b.el('porwn').innerHTML, '', 'warning goes away when the portion fits again');
});

t('(e) already over the goal before the portion: warning counts the whole excess, bar is full', () => {
  const b = opened({ log: { [TD]: [{ i: 4, q: 2000, m: 'Lunch' }] } }, 'en', 1);
  const y = Math.round(dgOf(b).k), eaten = 389 * 20;
  assert.ok(eaten > y);
  assert.ok(b.el('porwn').innerHTML.includes('This puts you ' + Math.round(eaten + 120 - y).toLocaleString('en-US') + ' kcal over your goal'));
  assert.equal(b.el('portbe').style.width, '100%'); assert.equal(b.el('portbs').style.width, '0%');
});

t('(e) a closed day ("did not count") is reopened by logging: base is the logged meals and a note says so', () => {
  const b = boot(base({ skip: { [TD]: { est: 1, k: 3000, p: 100, c: 300, f: 80 } }, log: { [TD]: [{ i: 2, q: 100, m: 'Lunch' }] } }), 'en'); b.T.goSection('health'); b.open(1);
  assert.ok(b.el('porcl').innerHTML.includes('This day is closed. Logging reopens it.'));
  assert.ok(b.el('portt').textContent.startsWith('Today: 130 of '), b.el('portt').textContent);
  const t0 = b.T.tot(TD).k; assert.equal(t0, 3000, 'Today still shows the estimate before logging');
  b.click('portreg');
  assert.equal(b.S().skip[TD], undefined, 'day open again like Add to day'); assert.equal(b.T.tot(TD).k, 130 + 120);
  assert.equal(b.el('porcl').innerHTML, '');
  b.click('portu');
  assert.deepEqual(b.S().skip[TD], { est: 1, k: 3000, p: 100, c: 300, f: 80 }, 'undo brings the closed day back'); assert.equal(b.S().log[TD].length, 1);
  assert.ok(b.el('porcl').innerHTML.includes('closed'));
});

t('(e) a day with no goal shows only the eaten number and no bar', () => {
  const b = opened({}, 'en', 1); b.por.dg = { k: 0, p: 0, c: 0, f: 0 }; b.click('portp');
  assert.ok(/^Today: \d+ kcal$/.test(b.el('portt').textContent)); assert.equal(b.el('portb').hidden, true);
  assert.equal(b.el('pmpp').textContent, 'No daily goal'); assert.equal(b.el('porwn').innerHTML, '');
});

/* ---------------------------------------------------------------- (f) register, double tap, undo */
t('(f) Log adds exactly one entry {i,q,m} like Add to day, updates recents, toasts and shows Logged + Undo', () => {
  const b = opened({}, 'en', 1);
  b.click('portp'); b.click('portp');
  b.fire('change', { id: 'pml', value: 'Lunch' }, {});
  assert.ok(b.el('poract').innerHTML.includes('Log lunch'));
  b.click('portreg');
  const log = b.S().log[TD];
  assert.equal(log.length, 1); assert.deepEqual(JSON.parse(JSON.stringify(log[0])), { i: 1, q: 110, m: 'Lunch' });
  assert.deepEqual(JSON.parse(JSON.stringify(b.S().rec)), [1]);
  assert.equal(b.el('toast').textContent, 'Meal added');
  const a = b.el('poract').innerHTML;
  assert.ok(a.includes('pordn') && a.includes('Logged') && a.includes('class="ic') && a.includes('data-a="portu"') && a.includes('Undo') && a.includes('disabled'), a);
  assert.ok(!a.includes('data-a="portreg"'));
  assert.equal(b.focused(), 'portu', 'focus moves to Undo');
  assert.equal(b.el('portbs').style.width, '0%', 'soft segment merged into the strong one');
  assert.deepEqual(b.errs, []);
});

t('(f) Today bar fills to the new total after logging and the soft part disappears', () => {
  const b = opened({ log: { [TD]: [{ i: 2, q: 300, m: 'Lunch' }] } }, 'en', 1), y = Math.round(dgOf(b).k);
  b.click('portreg');
  assert.equal(b.el('portt').textContent, 'Today: ' + (390 + 120) + ' of ' + y.toLocaleString('en-US') + ' kcal');
  assert.equal(b.el('portbe').style.width, (510 / y * 100) + '%'); assert.equal(b.el('portbs').style.width, '0%');
});

t('(f) no double logging: repeated taps, Enter and clicks while Logged add nothing; the ruler and buttons are locked', () => {
  const b = opened({}, 'en', 1);
  b.click('portreg'); b.click('portreg'); b.click('portreg'); b.key('Enter', 'porr'); b.fire('keydown', { id: 'portreg' }, { key: 'Enter' });
  assert.equal(b.S().log[TD].length, 1);
  b.click('portp'); b.click('portm'); b.key('ArrowRight'); b.drag(-120); b.click('porte');
  assert.equal(b.por.q, 100, 'amount locked after logging'); assert.equal(b.por.ed, null);
  assert.equal(b.S().log[TD].length, 1); assert.equal(b.S().log[TD][0].q, 100);
  assert.equal(b.ruler().attrs['aria-disabled'], 'true');
  b.fire('change', { id: 'pml', value: 'Dinner' }, {}); assert.equal(b.S().log[TD][0].m, 'Breakfast', 'changing the meal later never edits the entry');
});

t('(f) Undo removes exactly that entry (by identity), keeps other entries and recents, and re-enables the screen', () => {
  const b = opened({ log: { [TD]: [{ i: 2, q: 100, m: 'Lunch' }, { i: 1, q: 100, m: 'Lunch' }] }, rec: [2] }, 'en', 1);
  const before = JSON.stringify(b.S().log);
  b.click('portp'); b.click('portreg');
  const log = b.S().log[TD]; assert.equal(log.length, 3);
  log.push({ i: 4, q: 10, m: 'Snack' }); // another entry added after, e.g. from the sheet behind
  b.click('portu');
  assert.equal(JSON.stringify(b.S().log[TD]), JSON.stringify([{ i: 2, q: 100, m: 'Lunch' }, { i: 1, q: 100, m: 'Lunch' }, { i: 4, q: 10, m: 'Snack' }]), 'only the portion entry is gone, the identical-looking one stays');
  assert.deepEqual(JSON.parse(JSON.stringify(b.S().rec)), [2], 'recents back');
  assert.equal(b.por.logged, null); assert.ok(b.el('poract').innerHTML.includes('data-a="portreg"'));
  assert.equal(b.el('toast').textContent, 'Meal removed');
  assert.equal(b.focused(), 'portreg');
  b.click('portp'); assert.equal(b.por.q, 110, 'editable again');
  b.click('portreg'); assert.equal(b.S().log[TD].length, 4, 'can log again after undo');
  b.click('portu'); b.click('portu'); assert.equal(b.S().log[TD].length, 3, 'double Undo removes nothing else');
  void before;
});

t('(f) Undo removes only the logged entry and keeps pl on the others', () => {
  const b = opened({ log: { [TD]: [{ i: 2, q: 100, m: 'Lunch', pl: 0 }] } }, 'en', 1);
  b.click('portreg'); assert.equal(b.S().log[TD][1].pl, undefined, 'manual entry has no pl'); b.click('portu');
  assert.deepEqual(JSON.parse(JSON.stringify(b.S().log[TD])), [{ i: 2, q: 100, m: 'Lunch', pl: 0 }]);
});

t('(f) closing after logging keeps the entry and returns to the Log meal sheet', () => {
  const b = opened({}, 'en', 1);
  b.click('portreg'); b.click('portx');
  assert.equal(b.por, null); assert.equal(b.portHtml(), ''); assert.equal(b.S().log[TD].length, 1);
  assert.ok(b.logHtml().includes('glgm') && b.T.logo === true, 'sheet still open');
});

t('(f) Pick has no Add to day path: no #qty, #ml, #ql or add button, and the add action is gone', () => {
  const b = boot(base(), 'en'); b.T.goSection('health'); b.click('logo');
  const h = b.logHtml();
  assert.ok(!/id="(qty|ml|ql)"/.test(h) && !h.includes('data-a="add"'));
  b.click('pick', { i: '1' }); b.click('portx');
  assert.equal(b.T.fsel, null, 'closing restores the panel selection');
  b.click('add'); assert.equal(b.S().log[TD], undefined); assert.deepEqual(b.errs, []);
});

/* ---------------------------------------------------------------- (g) closing without saving */
t('(g) Back button closes the screen without saving and leaves the Log meal sheet open', () => {
  const b = opened({}, 'en', 1);
  b.click('portp'); b.click('portx');
  assert.equal(b.por, null); assert.equal(b.S().log[TD], undefined); assert.equal(b.S().rec.length, 0);
  assert.equal(b.T.logo, true); assert.ok(b.logHtml().includes('id="fq"'));
});

t('(g) Escape closes without saving (and only the portion screen, not the sheet under it)', () => {
  const b = opened({}, 'en', 1);
  b.click('portp'); b.key('Escape', 'porr');
  assert.equal(b.por, null); assert.equal(b.S().log[TD], undefined); assert.equal(b.T.logo, true);
});

t('(g) system Back (popstate) closes the portion screen first, then the sheet on the next Back', () => {
  const b = opened({}, 'en', 1);
  assert.equal(b.T.hd, 2);
  b.back();
  assert.equal(b.por, null); assert.equal(b.T.logo, true, 'sheet stays'); assert.equal(b.T.hd, 1); assert.equal(b.S().log[TD], undefined);
  assert.deepEqual(b.errs, []);
  b.back(); assert.equal(b.T.hd, 0); assert.equal(b.T.logo, false, 'second Back closes the sheet');
});

t('(g) reopening after closing starts fresh and a pending edit is dropped', () => {
  const b = opened({}, 'en', 1);
  b.click('porte'); b.el('porin').value = '250'; b.click('portx');
  const h0 = b.T.hd; /* the browser trims the stale entry through histSync (MutationObserver), which this fake DOM does not run */
  b.click('pick', { i: '1' }); assert.equal(b.por.q, 100); assert.equal(b.por.ed, null); assert.equal(b.S().log[TD], undefined);
  assert.equal(b.T.hd, h0 + 1, 'one new history entry');
});

t('(g) the page cannot be reached under the screen: lists of overlays know #portroot', () => {
  for (const name of ['lockSync', 'histOpen']) { const m = new RegExp('function ' + name + '\\(\\)\\{[^\\n]*').exec(js); assert.ok(m && m[0].includes('#portroot .glgm'), name); }
  const rq = /function rqprompt\(\)\{[^\n]*/.exec(js)[0]; assert.ok(rq.includes('#portroot .glgm'), 'rqprompt does not pop reminders over it');
  assert.ok(html.indexOf('<div id="logroot"></div><div id="portroot"></div>') > 0, 'portroot after logroot: paints on top');
  assert.ok(js.includes("if(nd<hd){hd=nd;if(por){portClose();return}"), 'popstate closes the portion screen first');
  assert.ok(js.includes("if(e.key=='Escape'&&por){e.preventDefault();portEsc();return}"), 'Escape handler');
  assert.ok(js.includes("if(a&&a.startsWith('port'))return portClick(a);"), 'click routing');
});

/* ---------------------------------------------------------------- (h) CSS and reduced motion */
t('(h) CSS: full screen on --bg with tokens, 44/48px targets, rolling digits, reduced motion, no new !important, no dead extras', () => {
  const rule = sel => { const m = css.match(new RegExp('(?:^|[}\\n])\\s*' + sel.replace(/[.#\[\]()*+?^$|]/g, '\\$&') + '\\{([^}]*)\\}')); assert.ok(m, 'rule ' + sel); return m[1] };
  assert.ok(/background:var\(--bg\)/.test(rule('.por')) && /overflow:hidden/.test(rule('.por')));
  assert.ok(/height:44px/.test(rule('.porx')) && /width:44px/.test(rule('.porx')));
  assert.ok(/min-height:48px/.test(rule('.porpm')) && /width:48px/.test(rule('.porpm')));
  assert.ok(/min-height:44px/.test(rule('.porb')) && /background:var\(--pri\)/.test(rule('.porb')) && /color:var\(--onpri\)/.test(rule('.porb')));
  assert.ok(/\.poract \.btn\{min-height:48px\}/.test(css), 'Log button is at least 48px');
  assert.ok(/touch-action:pan-y/.test(rule('.porr')), 'vertical scroll stays, horizontal drag is ours');
  assert.ok(/font:italic 600 80px\/1 'Cormorant Garamond'/.test(rule('.pkc')) && /tabular-nums/.test(rule('.pkc')));
  assert.ok(/transition:transform var\(--d3\) var\(--ease\)/.test(rule('.pdc')));
  assert.ok(/background:var\(--done-bg\)/.test(rule('.pordn')) && /var\(--done-line\)/.test(rule('.pordn')));
  const rm = css.slice(css.lastIndexOf('@media(prefers-reduced-motion:reduce)'));
  assert.ok(/\.pdc\{transition:none\}/.test(rm), 'rolling digits are static under reduced motion');
  assert.ok(css.lastIndexOf('/* ===== Portion screen') < css.lastIndexOf('v12: reduced motion'), 'reduced-motion block stays last');
  const mine = css.slice(css.indexOf('/* ===== Portion screen'), css.lastIndexOf('/* ===== v12: reduced motion'));
  assert.ok(!/!important/.test(mine), 'no !important'); assert.ok(!/#[0-9a-fA-F]{3,8}\b/.test(mine.replace(/\/\*[\s\S]*?\*\//g, '')), 'tokens only, no raw hex (the dark theme follows the tokens)');
  assert.ok(!/(?:margin|padding|gap)(?:-top|-right|-bottom)?:[^;}]*(?<![\d.-])(?:1|2|3|5|6|7|9|10|11|13|14|15)px/.test(mine.replace(/calc\([^)]*\)/g, '')), 'spacing on the 4px scale (the two margin-left rules only centre a 2px needle and a 12px notch)');
  assert.ok(/prefers-reduced-motion|matchMedia\('\(prefers-reduced-motion:reduce\)'\)/.test(js), 'JS also checks it for the inertia');
});

t('(h) reduced motion: no flick even for a fast drag (covered above) and the ruler still follows the finger exactly', () => {
  const b = opened({}, 'en', 1, { reduce: true, raf: () => 1 });
  b.drag(-60, { steps: 2, dt: 2 }); assert.equal(b.por.q, 125);
});

/* ---------------------------------------------------------------- (i) rolling digits */
t('(i) kcal digits: one column per digit translateY(-d em) with 0-9 inside; column count changes rebuild, same count only moves', () => {
  const b = opened({}, 'en', 1);
  assert.equal(kcalText(b), '120');
  const cols = b.el('porkc')._cols; assert.equal(cols.length, 3);
  const h = b.T.portDigits(1234);
  assert.equal((h.match(/class="pdg"/g) || []).length, 4); assert.ok(h.includes('translateY(-1em)') && h.includes('translateY(-4em)'));
  assert.equal((h.match(/<b>/g) || []).length, 40, 'ten numerals per column');
  b.click('portp');
  assert.strictEqual(b.el('porkc')._cols, cols, 'same column objects reused, only transforms change (so the CSS transition animates)');
  assert.equal(kcalText(b), '126');
  b.click('porte'); b.el('porin').value = '9'; b.key('Enter', 'porin');
  assert.equal(kcalText(b), '11', '9 g = 10.8 kcal: columns drop to 2'); assert.equal((b.el('porkc').innerHTML.match(/class="pdg"/g) || []).length, 2);
  assert.equal(b.T.portDigits(0).includes('translateY(0em)') || b.T.portDigits(0).includes('translateY(-0em)'), true);
  assert.ok(/id="porkc" aria-hidden="true"/.test(b.portHtml()) && /id="porlv" aria-live="polite"/.test(b.portHtml()), 'digits hidden from AT, one polite live value');
});

/* ---------------------------------------------------------------- (j) i18n and boot in both languages */
const EN_STRINGS = ['Edit amount', 'Amount in grams', 'Amount in units', 'Decrease amount', 'Increase amount', 'No daily goal', 'Logged', 'Meal removed', 'This day', 'This day is closed. Logging reopens it.', 'Back', 'Meal', 'Amount', 'Protein', 'Carbs', 'Fat', 'Undo', 'Today', 'Enter an amount greater than 0', 'Meal added', 'Breakfast', 'Lunch', 'Dinner', 'Snack', 'kcal'];
t('(j) every English string of the screen has a Spanish translation', () => {
  const { T } = boot(base(), 'en');
  const es = { 'Edit amount': 'Editar cantidad', 'Logged': 'Registrado', 'Meal removed': 'Comida quitada', 'This day': 'Este día', 'Back': 'Atrás', 'Meal': 'Comida', 'Amount': 'Cantidad', 'Protein': 'Proteína', 'Carbs': 'Carbos', 'Fat': 'Grasa', 'Undo': 'Deshacer', 'Today': 'Hoy', 'Breakfast': 'Desayuno', 'Lunch': 'Almuerzo', 'Dinner': 'Cena', 'Snack': 'Merienda', 'No daily goal': 'Sin meta diaria', 'Decrease amount': 'Reducir cantidad', 'Increase amount': 'Aumentar cantidad', 'Amount in grams': 'Cantidad en gramos', 'Amount in units': 'Cantidad en unidades', 'Meal added': 'Comida añadida', 'kcal': 'kcal' };
  for (const s of EN_STRINGS) { if (s == 'kcal') continue; const v = T.ts(s); if (es[s]) assert.equal(v, es[s], s); else assert.notEqual(v, s, 'untranslated: ' + s); }
  for (const [en, esp] of [['Log breakfast', 'Registrar desayuno'], ['Log lunch', 'Registrar almuerzo'], ['Log dinner', 'Registrar cena'], ['Log snack', 'Registrar merienda'],
    ['120 kcal per 100 g', '120 kcal por 100 g'], ['72 kcal per unit', '72 kcal por unidad'], ['8% of daily goal', '8 % de la meta diaria'],
    ['Today: 1,200 of 2,500 kcal', 'Hoy: 1.200 de 2.500 kcal'], ['This day: 90 of 2,500 kcal', 'Este día: 90 de 2.500 kcal'], ['Today: 90 kcal', 'Hoy: 90 kcal'],
    ['This puts you 1,250 kcal over your goal', 'Con esto te pasas 1.250 kcal de tu meta'], ['2,5 units', '2,5 unidades'], ['120 g', '120 g']]) assert.equal(T.ts(en), esp, en);
  assert.ok(!/!/.test(T.ts('This puts you 5 kcal over your goal')), 'no exclamation marks');
});

t('(j) the whole flow in Spanish: strings are Spanish at the source of every text, numbers use the Spanish decimal', () => {
  const b = opened({ lang: 'es', log: { [YD]: [{ i: 3, q: 1.5, m: 'Lunch' }] } }, 'es', 3);
  assert.deepEqual(b.errs, []);
  assert.equal(b.por.q, 1.5);
  assert.ok(b.el('porbv').textContent == '1,5 units', 'bubble uses the Spanish decimal before the observer translates "units"');
  const T = b.T;
  assert.equal(T.ts(b.el('porbv').textContent), '1,5 unidades');
  assert.equal(T.ts(b.portHtml().match(/Log \w+/)[0]), 'Registrar desayuno');
  assert.equal(T.ts(b.el('portt').textContent).startsWith('Hoy: '), true);
  assert.equal(T.ts(b.el('pmpp').textContent), b.el('pmpp').textContent.replace(/^(\d+)% of daily goal$/, '$1 % de la meta diaria'));
  b.click('portreg'); b.click('portu'); b.click('portx');
  assert.deepEqual(b.errs, []);
});

t('(j) English and Spanish: full tour of both a gram food and a unit food has no errors and no leftover state', () => {
  for (const lang of ['en', 'es']) for (const id of [1, 3]) {
    const b = opened({ lang }, lang, id);
    b.drag(-48); b.click('portp'); b.click('portm'); b.key('PageUp'); b.click('porte'); b.el('porin').value = '77'; b.key('Enter', 'porin'); b.click('porte'); b.el('porin').value = '0'; b.key('Enter', 'porin'); b.key('Escape');
    b.click('portreg'); b.click('portreg'); b.click('portu'); b.click('portreg'); b.click('portx');
    assert.deepEqual(b.errs, [], lang + ' ' + id);
    assert.equal(b.por, null); assert.equal(b.S().log[TD].length, 1);
  }
});

t('(j) other overlays keep working: opening and closing Logged meals / Add to day after the screen was used', () => {
  const b = opened({}, 'en', 1);
  b.click('portreg'); b.click('portx'); b.click('logx');
  assert.equal(b.T.logo, false);
  b.click('logo'); b.click('pick', { i: '2' }); assert.equal(b.por.q, 100); assert.equal(b.por.f.id, 2);
  assert.deepEqual(b.errs, []);
});


/* ---------------------------------------------------------------- (v162 follow-up) panel state, meal select, limits */
const openedWith = (id = 1, o) => { const b = boot(base(), 'en', o); b.T.goSection('health'); b.click('logo'); b.click('pick', { i: String(id) }); return b };

t('(i) closing with Back / Escape without logging restores the panel selection and does not touch any #qty, #ml or #ql', () => {
  for (const close of [b => b.click('portx'), b => b.key('Escape', 'porr')]) {
    const b = openedWith();
    assert.equal(b.T.fsel, 1);
    b.click('portp'); b.click('portp'); b.drag(-60);
    close(b);
    assert.equal(b.por, null); assert.equal(b.T.fsel, null);
    for (const id of ['qty', 'ml', 'ql']) assert.equal(b.el(id), null, id);
    assert.equal(b.S().log[TD], undefined);
    assert.deepEqual(b.errs, []);
  }
});

t('(i) logging and closing works with no #qty, #ml or #ql in Pick', () => {
  const b = openedWith();
  b.click('portp'); b.click('portreg'); assert.equal(b.S().log[TD].length, 1);
  b.click('portx');
  assert.equal(b.por, null); assert.equal(b.S().log[TD].length, 1); assert.deepEqual(b.errs, []);
});

const mealAt = (h, ch) => { const b = openedWith(1, { hour: h }); if (ch) b.fire('change', { id: 'pml', value: ch }, {}); b.click('portreg'); return [b.S().log[TD][0].m, b.portHtml()] };
t('(l) the portion meal follows the device hour: 4-10 Breakfast, 11-15 Lunch, 18-22 Dinner, the rest Snack', () => {
  const want = h => h >= 4 && h <= 10 ? 'Breakfast' : h >= 11 && h <= 15 ? 'Lunch' : h >= 18 && h <= 22 ? 'Dinner' : 'Snack';
  for (let h = 0; h < 24; h++) {
    const b = openedWith(1, { hour: h }), w = want(h);
    assert.equal(b.por.m, w, 'hour ' + h);
    assert.ok(b.portHtml().includes('<option selected>' + w + '</option>'), 'selected option at ' + h);
  }
  const edge = (h, m) => { const b = openedWith(1, { hour: h }); return b.por.m };
  assert.equal(edge(10), 'Breakfast'); assert.equal(edge(11), 'Lunch'); assert.equal(edge(15), 'Lunch'); assert.equal(edge(16), 'Snack'); assert.equal(edge(17), 'Snack'); assert.equal(edge(18), 'Dinner'); assert.equal(edge(22), 'Dinner'); assert.equal(edge(23), 'Snack'); assert.equal(edge(3), 'Snack'); assert.equal(edge(4), 'Breakfast');
});

t('(l) the meal can be changed in the portion screen and is the one logged', () => {
  const [m] = mealAt(8, 'Dinner'); assert.equal(m, 'Dinner');
  const [m2] = mealAt(20, 'Breakfast'); assert.equal(m2, 'Breakfast');
  const [m3] = mealAt(13); assert.equal(m3, 'Lunch');
});

t('(j) after Log the meal select is disabled and changing it does not touch the entry; Undo enables it again', () => {
  const b = opened({}, 'en', 1);
  b.fire('change', { id: 'pml', value: 'Lunch' }, {});
  b.click('portreg');
  const sl = b.el('pml');
  assert.equal(sl.disabled, true); assert.equal(sl.attrs['aria-disabled'], 'true');
  b.fire('change', { id: 'pml', value: 'Dinner' }, {});
  assert.equal(b.S().log[TD][0].m, 'Lunch'); assert.equal(b.por.m, 'Lunch');
  b.click('portu');
  assert.equal(b.el('pml').disabled, false); assert.equal(b.el('pml').attrs['aria-disabled'], 'false');
});

t('(k) a typed value above the absolute maximum is rejected with an error; the maximum itself is accepted', () => {
  const b = opened({}, 'en', 1);
  for (const v of ['5001', '1000000', '99999']) {
    b.click('porte'); b.el('porin').value = v; b.key('Enter', 'porin');
    assert.equal(b.por.q, 100, v); assert.notEqual(b.por.ed, null);
    assert.equal(b.el('porer').textContent, 'Enter an amount up to 5000 g');
    b.key('Escape');
  }
  b.click('porte'); b.el('porin').value = '5000'; b.key('Enter', 'porin');
  assert.equal(b.por.q, 5000);
  const u = opened({}, 'en', 3);
  u.click('porte'); u.el('porin').value = '51'; u.key('Enter', 'porin');
  assert.equal(u.el('porer').textContent, 'Enter an amount up to 50 units');
});

t('(k) aria-valuenow never exceeds aria-valuemax and a drag after a large exact value does not jump', () => {
  const b = opened({}, 'en', 1);
  b.click('porte'); b.el('porin').value = '4321.5'; b.key('Enter', 'porin');
  const r = b.el('porr');
  assert.equal(r.attrs['aria-valuenow'], '4321.5');
  assert.ok(+r.attrs['aria-valuenow'] <= +/aria-valuemax="(\d+)"/.exec(b.portHtml())[1]);
  b.drag(-12, { steps: 1 });
  assert.ok(Math.abs(b.por.q - 4321.5) <= 10, String(b.por.q));
  assert.ok(+b.el('porr').attrs['aria-valuenow'] <= 5000);
});

t('(k) Spanish error for the maximum', () => {
  const b = opened({}, 'es', 1);
  b.click('porte'); b.el('porin').value = '9000'; b.key('Enter', 'porin');
  assert.equal(b.T.ts(b.el('porer').textContent), 'Escribe una cantidad de hasta 5000 g');
  assert.equal(b.T.ts('Enter an amount up to 50 units'), 'Escribe una cantidad de hasta 50 unidades');
});

/* ---------------------------------------------------------------- dd widget for #pml (forma-v192) */
/* select{display:none} hides the native #pml; only dd() makes the meal selector usable. Opening through the real pick action must build the widget. */
t('(dd) opening the portion screen through the real pick handler builds a .dd widget for #pml', () => {
  const b = opened({ rec: [3] }, 'en', 3), w = b.ddWidget();
  assert.ok(w, 'no .dd widget was built after #pml'); assert.ok(w.cls.has('dd')); assert.equal(w.items.length, 4);
  assert.equal(w.btn.firstChild.textContent, 'Breakfast'); assert.equal(b.errs.length, 0);
  assert.equal(b.el('pml').dataset.dd, 1);
});
t('(dd) picking another meal in the widget changes por.m, the Log button label and the logged meal', () => {
  const b = opened({}, 'en', 3);
  b.ddPick(2);
  assert.equal(b.por.m, 'Dinner'); assert.equal(b.ddWidget().btn.firstChild.textContent, 'Dinner');
  assert.ok(/Log dinner/i.test(b.el('poract').innerHTML), b.el('poract').innerHTML);
  b.click('portreg'); assert.equal(b.S().log[TD][0].m, 'Dinner'); assert.equal(b.errs.length, 0);
});
t('(dd) the widget is disabled once the entry is logged and enabled again after undo', () => {
  const b = opened({}, 'en', 3), w = b.ddWidget();
  assert.equal(w.btn.disabled, false); assert.equal(w.cls.has('dis'), false);
  b.click('portreg'); assert.equal(w.btn.disabled, true); assert.equal(w.cls.has('dis'), true); assert.equal(w.btn.attrs['aria-disabled'], 'true'); assert.equal(b.el('pml').disabled, true);
  b.ddPick(1); assert.equal(b.S().log[TD][0].m, 'Breakfast', 'a logged entry keeps its meal');
  b.click('portu'); assert.equal(w.btn.disabled, false); assert.equal(w.cls.has('dis'), false);
});
t('(dd) reopening builds a fresh widget for the new #pml, and the other entry (Foods library style pv) also gets one', () => {
  const b = opened({}, 'en', 3); b.click('portx'); assert.equal(b.ddWidget(), null);
  b.open(1); assert.ok(b.ddWidget()); b.ddPick(1); assert.equal(b.por.m, 'Lunch');
});
t('(dd) source guard: portMount calls dd() after drawing the markup and before portPaint', () => {
  const m = /function portMount\(\)\{[^\n]*\}/.exec(js)[0];
  assert.ok(m.indexOf('r.innerHTML=portHtml()') < m.indexOf('dd()') && m.indexOf('dd()') < m.indexOf('portPaint(true)'), m);
  const r = /function mppRender\(\)\{[^\n]*\}/.exec(js)[0]; assert.ok(r.includes('dd()'), r);
});

console.log('portion ok, ' + n + ' tests');
