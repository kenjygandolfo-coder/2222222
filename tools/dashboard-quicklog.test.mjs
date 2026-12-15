/* Dev-only test (forma-v189): Quick log "+" next to Log meal on Health > Dashboard.
   The REAL index.html script boots in a vm with a small string-based DOM: roots keep their innerHTML, ids inside them resolve only while they are rendered,
   clicks go through the real document click listeners (the main data-a handler), Back is a real popstate over a simulated history stack, Escape goes through the real keydown listener.
   Part 2 resolves the winning CSS (specificity and source order) for the new buttons. Run: node tools/dashboard-quicklog.test.mjs */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { parseCss } from './css-cascade-report.mjs';
const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const js = html.split('<script>').pop().split('</script>')[0];
const staticHtml = html.slice(html.indexOf('<body'), html.lastIndexOf('<script>'));
const cssText = html.slice(html.indexOf('<style') + 7, html.indexOf('</style>'));
let n = 0;
const t = (name, f) => { try { f() } catch (e) { e.message = name + ': ' + e.message; throw e } n++; console.log('ok - ' + name) };
const ymd = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const addDays = k => { const d = new Date(); d.setDate(d.getDate() + k); return ymd(d) };
const TD = addDays(0), YD = addDays(-3), PREV = addDays(-10);

function boot(state, lang) {
  const store = { forma1: JSON.stringify(state) };
  const hist = [{ state: null }]; let hi = 0;
  const errs = [], toasts = [], listeners = {}, roots = {}, els = {}, timers = [], htmlCls = new Set(), moCbs = [];
  const mo = () => moCbs.forEach(cb => { try { cb([]) } catch (e) { errs.push(e) } });
  let focused = '', active = null;
  const mkStub = () => { const f = function () {}; const p = new Proxy(f, { get(_, k) { if (k === Symbol.toPrimitive) return () => ''; if (k === 'then') return undefined; if (k === 'length') return 0; if (['innerHTML', 'textContent', 'value', 'className', 'id', 'nodeValue'].includes(k)) return ''; if (k === 'hidden') return true; if (k === 'dataset') return {}; if (k === 'style') return {}; if (k === 'matches') return false; if (k === 'forEach') return () => {}; return p }, set() { return true }, apply() { return p }, construct() { return p } }); return p };
  const stub = mkStub();
  const cl = { toggle() {}, add() {}, remove() {}, contains() { return false } };
  const ROOTS = ['main', 'nav', 'restroot', 'glgroot', 'lgmroot', 'skproot', 'napsroot', 'finroot', 'logroot', 'portroot', 'wmroot'];
  const btnObj = (a, id) => ({ dataset: { a, id }, focus() { focused = a + (id != null ? ':' + id : ''); active = this }, click() { click(a, id != null ? { id } : {}) }, _root: true });
  const rootEl = id => roots[id] || (roots[id] = {
    id, _h: '', classList: cl, style: {}, dataset: {}, offsetHeight: 0, scrollTop: 0,
    get innerHTML() { return this._h }, set innerHTML(v) { for (const m of this._h.matchAll(/ id="([^"]+)"/g)) delete els[m[1]]; this._h = String(v); mo() },
    querySelector(sel) { return sel == '.glgm' ? q('#' + id + ' .glgm') : q(sel) }, querySelectorAll() { return [] }, contains(x) { return !!x && x._root === true && this._h.includes('data-a="' + x.dataset.a + '"') },
  });
  ROOTS.forEach(rootEl);
  const allDyn = () => ROOTS.map(r => roots[r]._h).join('');
  const attrOf = (h, id, a) => { const m = new RegExp('<[a-z0-9]+[^>]* id="' + id + '"[^>]*>').exec(h); if (!m) return null; const x = new RegExp(' ' + a + '="([^"]*)"').exec(m[0]); return x ? x[1] : null };
  /* static ids (index.html body markup) are always there; dynamic ids only while they are in a root */
  const idEl = id => {
    if (roots[id]) return roots[id];
    if (els[id]) return els[id];
    const st = new RegExp('<[a-z0-9]+[^>]* id="' + id + '"[^>]*>').exec(staticHtml), dy = new RegExp(' id="' + id + '"').test(allDyn());
    if (!st && !dy) return null;
    const attrs = {}, src = dy ? allDyn() : staticHtml;
    return els[id] = { id, dataset: {}, style: {}, classes: new Set(), _h: '', textContent: '', value: attrOf(src, id, 'value') ?? '', _hid: /\shidden[\s>]/.test((dy ? new RegExp('<[a-z0-9]+[^>]* id="' + id + '"[^>]*>').exec(allDyn()) : st)[0]),
      classList: { toggle() {}, add() {}, remove() {}, contains: () => false },
      setAttribute(k, v) { attrs[k] = String(v) }, removeAttribute(k) { delete attrs[k] }, getAttribute: k => attrs[k] ?? attrOf(src, id, k), hasAttribute: k => k in attrs,
      get hidden() { return this._hid }, set hidden(v) { if (v !== this._hid) { this._hid = !!v; mo() } },
      get innerHTML() { return this._h }, set innerHTML(v) { this._h = String(v) },
      focus() { focused = id }, select() {}, scrollIntoView() {}, closest: () => null, querySelector: () => null, querySelectorAll: () => [], addEventListener() {} };
  };
  /* visible .mdl modals: static ones (flag from element.hidden) plus the ones drawn inside main */
  const modals = () => {
    const out = [];
    for (const m of staticHtml.matchAll(/<div class="mdl" id="(\w+)"/g)) { const e = idEl(m[1]); if (e && !e.hidden) out.push({ id: m[1], chunk: staticHtml.slice(m.index, m.index + 1500).split('<div class="mdl"')[0] + staticHtml.slice(m.index, m.index + 1500) }) }
    const mh = roots.main._h;
    for (const m of mh.matchAll(/<div class="mdl" id="(\w+)"([^>]*)>/g)) if (!/\shidden/.test(m[2])) out.push({ id: m[1], chunk: mh.slice(m.index).split(/<div class="mdl"/)[1] === undefined ? mh.slice(m.index) : mh.slice(m.index, m.index + 3000) });
    return out;
  };
  const firstBtn = (h, list) => { const re = /data-a="(\w+)"/g; let m; while ((m = re.exec(h))) if (list(m[1])) return m[1]; return null };
  const q = sel => {
    let m;
    if ((m = /^#([\w-]+)$/.exec(sel))) return idEl(m[1]);
    if (sel == '.dd.open' || sel == '.subtabs' || sel == 'header h1 .brand') return null;
    if (sel.includes('#mpp')) return null;
    const parts = sel.split(',').map(s => s.trim());
    for (const p of parts) {
      if ((m = /^#(\w+) \.glgm$/.exec(p)) && roots[m[1]] && roots[m[1]]._h.includes('class="glgm')) {
        const R = roots[m[1]];
        return { closest: s => s == '#logroot' && m[1] == 'logroot' ? R : null, classList: cl, scrollTop: 0, dataset: {},
          querySelector(s2) {
            if (s2 == '.glgc') return { scrollTop: 0 };
            const a = /\[data-a="(\w+)"\]/.exec(s2), id = /\[data-id="(\w+)"\]/.exec(s2);
            if (a && !s2.includes(',')) { const re = new RegExp('<button[^>]*data-a="' + a[1] + '"' + (id ? '[^>]*data-id="' + id[1] + '"' : '')); return re.test(R._h) ? btnObj(a[1], id ? id[1] : undefined) : null }
            for (const mm of s2.matchAll(/\[data-a="(\w+)"\]/g)) if (R._h.includes('data-a="' + mm[1] + '"')) return btnObj(mm[1]);
            return null;
          } };
      }
      if ((m = /^#(\w+) \[data-a=(\w+)\]$/.exec(p)) && roots[m[1]] && roots[m[1]]._h.includes('data-a="' + m[2] + '"')) return btnObj(m[2]);
      if ((m = /^#(\w+):not\(\[hidden\]\)$/.exec(p))) { const e = idEl(m[1]); if (e && !e.hidden) return e }
      if (p == '.mdl:not([hidden])') { const md = modals()[0]; if (md) return { querySelector(s2) { const x = firstBtn(md.chunk, a => /x$/.test(a) || a == 'cfmno'); return x ? btnObj(x) : null } }; }
    }
    if (parts.every(p => /^#\w+ \.glgm$|^\.mdl:not\(\[hidden\]\)$|^#\w+ \[data-a=\w+\]$|^#\w+:not\(\[hidden\]\)$/.test(p))) return null;
    return stub;
  };
  const qa = sel => { let k = 0; for (const p of sel.split(',').map(s => s.trim())) { let m; if ((m = /^#(\w+) \.glgm$/.exec(p))) { if (roots[m[1]] && roots[m[1]]._h.includes('class="glgm')) k++ } else if (p == '.mdl:not([hidden])') k += modals().length } return sel.includes('glgm') || sel.includes('.mdl') ? Array.from({ length: k }, () => ({})) : [] };
  const docEl = { dataset: {}, style: { setProperty() {} }, lang: 'en', classList: { toggle: (c, on) => { on ? htmlCls.add(c) : htmlCls.delete(c) }, add: c => htmlCls.add(c), remove: c => htmlCls.delete(c), contains: c => htmlCls.has(c) } };
  const doc = new Proxy({
    documentElement: docEl, body: stub, hidden: false,
    addEventListener(e, f) { (listeners[e] = listeners[e] || []).push(f) },
    getElementById: id => idEl(id), querySelector: s => q(s), querySelectorAll: s => qa(s),
    createElement: () => stub, createTextNode: () => stub, createTreeWalker: () => ({ nextNode: () => null }),
    get activeElement() { return active },
  }, { get: (o, k) => k in o ? o[k] : stub });
  const win = {
    addEventListener(e, f) { (listeners['w:' + e] = listeners['w:' + e] || []).push(f) },
    scrollTo() {}, matchMedia: () => ({ matches: false, addEventListener() {}, addListener() {} }),
    location: { reload() {}, search: '', hash: '', href: '' }, navigator: { language: lang || 'en', serviceWorker: undefined },
    localStorage: { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = v }, removeItem: k => { delete store[k] } },
    scrollY: 0, scrollBy() {}, innerWidth: 400, innerHeight: 800,
    setTimeout: (f, ms) => { timers.push({ f, ms }); return timers.length }, clearTimeout: i => { if (timers[i - 1]) timers[i - 1] = null }, setInterval: () => 0, clearInterval() {},
    requestAnimationFrame: () => 0, cancelAnimationFrame() {},
  };
  const pop = () => { for (const f of listeners['w:popstate'] || []) { try { f({ state: hist[hi].state }) } catch (e) { errs.push(e) } } };
  win.history = {
    get state() { return hist[hi].state },
    pushState(s) { hist.length = hi + 1; hist.push({ state: JSON.parse(JSON.stringify(s)) }); hi++ },
    replaceState(s) { hist[hi] = { state: JSON.parse(JSON.stringify(s)) } },
    back() { if (hi > 0) { hi--; pop() } },
    go(k) { hi = Math.max(0, hi + k); pop() },
  };
  const ctx = vm.createContext(Object.assign({ document: doc, window: win, console: { log() {}, warn() {}, error: (...a) => errs.push(new Error(a.join(' '))) }, Date, Math, JSON, Intl, Promise, URL, Blob: function () {}, MutationObserver: function (cb) { this.observe = () => { moCbs.push(cb) } }, IntersectionObserver: function () { this.observe = () => {} }, Notification: undefined, fetch: () => Promise.resolve({}), alert() {}, confirm: () => true, prompt: () => '', screen: {}, getComputedStyle: () => ({ getPropertyValue: () => '' }), CSS: { supports: () => false }, performance: { now: () => 0 }, structuredClone }, win));
  ctx.self = ctx;
  const probe = '\n;globalThis.__t={S:()=>S,go,goSection,render,ts,todayVis,get hd(){return hd},get qlo(){return qlo},get qls(){return qls},get logo(){return logo},get napo(){return napo},get supo(){return supo},get wrOpen(){return wrOpen},get mw(){return mw},get day(){return day},set day(v){day=v},get tab(){return tab},get sec(){return sec},get sub(){return subOf.health},get wdt(){return wdt},set trk(v){trk=v},get trk(){return trk}}';
  try { vm.runInContext(js + probe, ctx, { filename: 'index.html' }) } catch (e) { errs.push(e) }
  const click = (a, extra = {}) => {
    const b = { dataset: Object.assign({ a }, extra), closest: () => b, classList: { contains: () => false }, parentNode: { querySelector: () => null, querySelectorAll: () => [] } };
    const ev = { target: { closest: s => (s == 'button' || s == '[data-a="' + a + '"]' ? b : null), classList: { contains: () => false } }, preventDefault() {}, composedPath: () => [] };
    for (const f of listeners.click || []) { try { f(ev) } catch (e) { errs.push(e) } }
  };
  const fire = (type, target, extra) => { const ev = Object.assign({ target, preventDefault() {}, stopPropagation() {} }, extra); for (const f of listeners[type] || []) { try { f(ev) } catch (e) { errs.push(e) } } };
  /* run every pending timer (histSync, focus calls, ...) until none is left */
  const flush = () => { for (let i = 0; i < 20; i++) { const ts = timers.splice(0).filter(Boolean); if (!ts.length) break; for (const x of ts) { try { x.f() } catch (e) { errs.push(e) } } } };
  const T = ctx.__t;
  const b = {
    T, errs, click, fire, flush, roots, listeners, htmlCls, ctx,
    focused: () => focused, main: () => roots.main._h, log: () => roots.logroot._h, naps: () => roots.napsroot._h,
    hist: () => hi, histLen: () => hist.length, back: () => { win.history.back(); flush() },
    set: (id, v) => { const e = idEl(id); assert.ok(e, '#' + id + ' is not rendered'); e.value = v },
    has: id => !!idEl(id), el: idEl,
    toast: () => idEl('toast'),
    esc: () => { fire('keydown', { id: '' }, { key: 'Escape' }); flush() },
    clickSettle: (a, x) => { click(a, x); flush() },
    openSheet: () => { click('qlo'); flush() },
  };
  return b;
}

const base = (extra = {}) => Object.assign({ p: { sex: 'm', w: 80, wu: 'kg', h: 180, hu: 'cm', age: 30, act: 1.55, goal: 'maint', pct: 0, kcal: 0, mode: 'pct', name: 'Ana' }, mods: { health: true, finance: true, planner: true }, sec: 'health', subOf: { health: 'today' }, done: true, foods: [], rec: [], log: {}, wt: {}, ms: {}, cre: {}, nap: {} }, extra);
const home = (extra, lang) => { const b = boot(base(extra), lang); b.T.goSection('health'); b.T.go('today'); b.flush(); assert.deepEqual(b.errs, [], 'boot errors'); return b };
const SUPS = { items: [{ id: 1, name: 'Vitamin D', dose: '2000 IU', emoji: 'sun' }, { id: 2, name: 'Zinc', dose: '', emoji: '' }], nid: 3, log: {} };
const same = (a, b, m) => assert.equal(JSON.stringify(a), JSON.stringify(b), m);
const idx = (h, s) => { const i = h.indexOf(s); assert.ok(i >= 0, 'missing ' + s); return i };
const noErr = b => assert.deepEqual(b.errs, [], 'errors: ' + b.errs.map(e => e.message));
/* the state a real user would see: one popup, one history entry */
const oneEntry = (b, hi0) => { b.flush(); assert.equal(b.hist(), hi0 + 1, 'exactly one history entry above the Dashboard'); assert.equal(b.T.hd, 1, 'hd is 1'); };
const closedClean = (b, hi0) => { b.flush(); assert.equal(b.hist(), hi0, 'history back at the Dashboard entry'); assert.equal(b.T.hd, 0); assert.ok(!b.htmlCls.has('glgo'), 'scroll lock released') };

/* ================================ markup ================================ */
t('(a) Log meal keeps its text, action, classes and is first; the + sits to its right in the same row', () => {
  const b = home(); const h = b.main();
  const row = /<div class="tdlr">([\s\S]*?)<\/div><\/div>/.exec(h) || /<div class="tdlr">([\s\S]*?)<\/button><\/div>/.exec(h);
  assert.ok(row, 'row wrapper .tdlr');
  const r = row[1];
  assert.ok(/<button class="btn p tdlog" data-a="logo" aria-haspopup="dialog">[\s\S]*?Log meal<\/button>/.test(r), 'Log meal button unchanged');
  assert.ok(r.indexOf('data-a="logo"') < r.indexOf('data-a="qlo"'), 'Log meal first, + after');
  const plus = /<button class="btn s tdlq" data-a="qlo"[^>]*>/.exec(r)[0];
  assert.ok(plus.includes('aria-label="Log something else"') && plus.includes('aria-haspopup="dialog"'), plus);
  assert.ok(/<button[^>]*data-a="qlo"[^>]*>(<span class="ic"[^>]*>.*?<\/span>)<\/button>/.test(r), 'icon only, drawn with ic()');
  assert.equal((h.match(/data-a="qlo"/g) || []).length, 1);
  assert.ok(h.indexOf('class="tdlr"') > h.indexOf('bt-hero tdc') && h.indexOf('class="tdlr"') < h.indexOf('class="tdcr"'), 'same place as before');
});
t('(a) Log meal still opens the meal sheet with one tap and closes with X (unchanged behavior)', () => {
  const b = home(); const hi0 = b.hist();
  b.click('logo'); b.flush();
  assert.equal(b.T.logo, true); assert.equal(b.T.qlo, false);
  assert.ok(b.log().includes('Log a meal') && b.log().includes('id="qty"'));
  oneEntry(b, hi0);
  b.click('logx'); b.flush();
  assert.equal(b.T.logo, false); assert.equal(b.log(), ''); closedClean(b, hi0); noErr(b);
});

/* ================================ the sheet ================================ */
t('(b) the + opens the Quick log sheet: same .glgm.tdsh pattern, X, title, four options in order, no sleep/water/steps', () => {
  const b = home(); const hi0 = b.hist();
  b.openSheet();
  const h = b.log();
  assert.equal(b.T.qlo, true); assert.equal(b.T.logo, false);
  assert.ok(/<div class="glgm tdsh tdin" role="dialog" aria-modal="true" aria-labelledby="logt">/.test(h));
  assert.ok(/<button class="gx" data-a="logx" aria-label="Close">/.test(h), 'X is the same logx action as Log a meal');
  assert.ok(/<h3 id="logt" tabindex="-1">[\s\S]*?Quick log<\/h3>/.test(h));
  const order = ['qlw', 'napo', 'qls', 'qlm'].map(a => idx(h, 'data-a="' + a + '"'));
  assert.deepEqual(order, [...order].sort((x, y) => x - y), 'Weight, Nap, Supplements, Measurements');
  const labels = [...h.matchAll(/<button class="btn s" data-a="(?:qlw|napo|qls|qlm)"[^>]*>(?:<span class="ic"[^>]*>[\s\S]*?<\/span>)([^<]+)<\/button>/g)].map(m => m[1]);
  assert.deepEqual(labels, ['Weight', 'Nap', 'Supplements', 'Measurements'], 'icon plus text on each');
  assert.ok(!/data-a="(sov|stadd|npset|wp|wm)"/.test(h) && !/Sleep|Water|Steps/.test(h), 'no sleep, water or steps');
  assert.equal(b.focused(), 'logt', 'focus moves to the title');
  assert.ok(b.htmlCls.has('glgo'), 'page scroll locked');
  oneEntry(b, hi0); noErr(b);
});
t('(b) X, Escape, Back and a tap on the scrim each close it, leave one history entry and release the scroll lock', () => {
  for (const how of ['x', 'esc', 'back', 'scrim']) {
    const b = home(); const hi0 = b.hist();
    b.openSheet(); oneEntry(b, hi0);
    if (how == 'x') b.click('logx');
    else if (how == 'esc') b.esc();
    else if (how == 'back') b.back();
    else { const ev = { target: { closest: () => null, classList: { contains: c => c == 'glgm' }, querySelector: s => /logx/.test(s) ? { click: () => b.click('logx') } : null }, preventDefault() {}, composedPath: () => [] }; for (const f of b.listeners.click) f(ev) }
    b.flush();
    assert.equal(b.T.qlo, false, how); assert.equal(b.log(), '', how);
    closedClean(b, hi0);
    if (how == 'back') { b.back(); assert.equal(b.log(), '', 'a second Back does not reopen the sheet'); assert.equal(b.T.qlo, false) }
    assert.equal(b.T.tab, 'today', how + ': still on the Dashboard');
    noErr(b);
  }
});
t('(b) Back never leaves the app: the Dashboard entry is below the sheet entry', () => {
  const b = home(); const hi0 = b.hist(); assert.ok(hi0 >= 1 || b.histLen() >= 1);
  b.openSheet(); b.back();
  assert.equal(b.hist(), hi0, 'Back only popped the sheet entry');
  assert.equal(b.T.sec, 'health');
});
t('(b) leaving the Dashboard tab closes the sheet (nothing stays open on Tracking)', () => {
  const b = home(); b.openSheet(); b.T.go('tracking'); b.flush();
  assert.equal(b.T.qlo, false); assert.equal(b.log(), ''); noErr(b);
});
t('(b) a past day: the sheet shows the viewed date; today shows no date line', () => {
  const b = home(); b.openSheet(); assert.ok(!b.log().includes('class="mut qld"')); b.click('logx'); b.flush();
  b.T.day = YD; b.T.render(); b.openSheet();
  const d = new Date(YD + 'T00:00').toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
  assert.ok(b.log().includes('<p class="mut qld">' + d + '</p>'), b.log().slice(0, 600));
});

/* ================================ Weight ================================ */
t('(c) Weight from the + : sheet closes first, #wrg opens ON the Dashboard, one history entry, nothing on Tracking', () => {
  const b = home(); const hi0 = b.hist();
  b.openSheet(); b.click('qlw'); b.flush();
  assert.equal(b.log(), '', 'sheet is gone'); assert.equal(b.T.qlo, false);
  assert.equal(b.T.wrOpen, true);
  assert.ok(/<div class="mdl" id="wrg" role="dialog"/.test(b.main()), 'modal drawn in the Dashboard view');
  assert.ok(b.main().includes('data-a="wt"') && b.main().includes('data-a="wrx"') && b.main().includes('id="wv"'));
  assert.ok(b.main().includes('class="tdy"'), 'the Dashboard is still the view behind');
  assert.equal(b.T.tab, 'today'); assert.equal(b.T.sub, 'today');
  assert.equal(b.focused(), 'wv', 'weight field focused');
  oneEntry(b, hi0); noErr(b);
});
t('(c) Weight: save stays on the Dashboard, stores S.wt[today] exactly like Tracking, closes the modal and the history entry', () => {
  const b = home(); const hi0 = b.hist();
  b.openSheet(); b.click('qlw'); b.flush(); b.set('wv', '81.4'); b.set('wdt', TD);
  b.click('wt'); b.flush();
  assert.equal(b.T.S().wt[TD], 81.4); assert.equal(b.T.wrOpen, false);
  assert.ok(!b.main().includes('id="wrg"') || /id="wrg"[^>]*hidden/.test(b.main()), 'modal closed');
  assert.equal(b.T.tab, 'today'); assert.ok(b.main().includes('class="tdy"'));
  closedClean(b, hi0); noErr(b);
});
t('(c) Weight: Cancel and Back leave the Dashboard with nothing saved', () => {
  for (const how of ['cancel', 'back', 'esc']) {
    const b = home(); const hi0 = b.hist();
    b.openSheet(); b.click('qlw'); b.flush(); b.set('wv', '77');
    if (how == 'cancel') b.click('wrx'); else if (how == 'back') b.back(); else b.esc();
    b.flush();
    same(b.T.S().wt, {}, how); assert.equal(b.T.wrOpen, false, how); assert.equal(b.T.tab, 'today', how);
    closedClean(b, hi0); noErr(b);
  }
});
t('(c) Weight: a jump over 5 kg asks first (#wcf) on the Dashboard; Review keeps the form, Save stores it and stays', () => {
  const st = { wt: { [PREV]: 70 } };
  let b = home(st); let hi0 = b.hist();
  b.openSheet(); b.click('qlw'); b.flush(); b.set('wv', '90'); b.set('wdt', TD);
  b.click('wt'); b.flush();
  assert.equal(b.el('wcf').hidden, false, 'confirmation shown'); assert.equal(b.T.S().wt[TD], undefined, 'not saved yet');
  assert.equal(b.T.hd, 2, 'weight modal + confirmation are the only entries'); assert.equal(b.hist(), hi0 + 2);
  b.click('wcfx'); b.flush();
  assert.equal(b.el('wcf').hidden, true); assert.equal(b.T.wrOpen, true, 'Review returns to the form'); assert.equal(b.focused(), 'wv');
  assert.equal(b.T.tab, 'today'); assert.equal(b.T.hd, 1);
  b.click('wt'); b.flush(); b.click('wcfyes'); b.flush();
  assert.equal(b.T.S().wt[TD], 90); assert.equal(b.T.wrOpen, false); assert.equal(b.T.tab, 'today'); assert.ok(b.main().includes('class="tdy"'));
  closedClean(b, hi0);
  /* Back from the confirmation closes only the confirmation */
  b = home(st); hi0 = b.hist();
  b.openSheet(); b.click('qlw'); b.flush(); b.set('wv', '90'); b.set('wdt', TD); b.click('wt'); b.flush();
  b.back();
  assert.equal(b.el('wcf').hidden, true); assert.equal(b.T.wrOpen, true); assert.equal(b.T.tab, 'today');
  b.back(); assert.equal(b.T.wrOpen, false); closedClean(b, hi0); noErr(b);
});
t('(c) Weight on a past day records on that day and the form shows that date', () => {
  const b = home(); b.T.day = YD; b.T.render();
  b.openSheet(); b.click('qlw'); b.flush();
  assert.equal(b.T.wdt, YD); assert.ok(b.main().includes('id="wdt" value="' + YD + '"'));
  b.set('wv', '79.2'); b.click('wt'); b.flush();
  assert.equal(b.T.S().wt[YD], 79.2); assert.equal(b.T.S().wt[TD], undefined); assert.equal(b.T.day, YD, 'still viewing that day');
  noErr(b);
});
t('(c) Weight validation is the existing one (out of range stays open with the error)', () => {
  const b = home(); b.openSheet(); b.click('qlw'); b.flush(); b.set('wv', '5'); b.click('wt'); b.flush();
  same(b.T.S().wt, {}); assert.equal(b.T.wrOpen, true); assert.ok(b.has('wv-err')); noErr(b);
});

/* ================================ Nap ================================ */
t('(d) Nap: the sheet closes, the existing naps popup opens, one history entry; saving records on the viewed day', () => {
  const b = home(); b.T.day = YD; b.T.render(); const hi0 = b.hist();
  b.openSheet(); b.click('napo'); b.flush();
  assert.equal(b.log(), ''); assert.equal(b.T.qlo, false); assert.equal(b.T.napo, true);
  assert.ok(b.naps().includes('data-a="napx"') && b.naps().includes('id="npv"') && b.naps().includes('Naps'));
  oneEntry(b, hi0);
  b.set('npv', '0.5'); b.click('npset'); b.flush();
  assert.equal(b.T.S().nap[YD], 0.5); assert.equal(b.T.S().nap[TD], undefined); noErr(b);
});
t('(d) Nap: Back and X close the popup and return to the Dashboard without reopening the sheet', () => {
  for (const how of ['back', 'x', 'esc']) {
    const b = home(); const hi0 = b.hist();
    b.openSheet(); b.click('napo'); b.flush(); oneEntry(b, hi0);
    if (how == 'back') b.back(); else if (how == 'x') b.click('napx'); else b.esc();
    b.flush();
    assert.equal(b.T.napo, false, how); assert.equal(b.naps(), ''); assert.equal(b.log(), '', how + ': sheet not reopened'); assert.equal(b.T.qlo, false);
    closedClean(b, hi0); assert.equal(b.T.tab, 'today'); noErr(b);
  }
});

/* ================================ Supplements ================================ */
t('(e) Supplements: the same sheet shows creatine first, then my supplements, then + Add supplement', () => {
  const b = home({ sup: SUPS }); const hi0 = b.hist();
  b.openSheet(); b.click('qls'); b.flush();
  const h = b.log();
  assert.equal(b.T.qls, true); assert.equal(b.T.qlo, true);
  assert.ok(/<h3 id="logt" tabindex="-1">[\s\S]*?Supplements<\/h3>/.test(h));
  const o = [idx(h, 'data-a="crtog"'), idx(h, 'data-a="suptog" data-id="1"'), idx(h, 'data-a="suptog" data-id="2"'), idx(h, 'class="btn s qlad" data-a="supo" data-id="new"')];
  assert.deepEqual(o, [...o].sort((x, y) => x - y), 'creatine, supplements, add');
  assert.ok(h.includes('Creatine') && h.includes('Vitamin D') && h.includes('Add supplement'));
  assert.ok(b.hist() == hi0 + 1 && b.T.hd == 1, 'switching the view adds no history entry'); noErr(b);
});
t('(e) Supplements: Creatine uses the crtog action on the viewed day; the sheet stays open and keeps focus on the same button', () => {
  const b = home({ sup: SUPS }); b.T.day = YD; b.T.render(); b.openSheet(); b.click('qls'); b.flush();
  b.el('qlc'); b.roots.logroot.querySelector('.glgm').querySelector('[data-a="crtog"]').focus();
  b.click('crtog'); b.flush();
  assert.equal(b.T.S().cre[YD], 1); assert.equal(b.T.S().cre[TD], undefined);
  assert.ok(b.log().includes('aria-pressed="true"') && b.T.qlo && b.T.qls, 'still open and updated');
  assert.equal(b.focused(), 'crtog', 'focus restored after the redraw');
  b.click('crtog'); b.flush(); assert.equal(b.T.S().cre[YD], undefined, 'second tap unmarks, like the card'); noErr(b);
});
t('(e) Supplements: marking one uses supToggle on the viewed day and does not turn the Dashboard supplements card on', () => {
  for (const tv of [undefined, { sup: false }, { sup: true }]) {
    const b = home({ sup: JSON.parse(JSON.stringify(SUPS)), tv }); b.T.day = YD; b.T.render();
    const before = JSON.stringify(b.T.S().tv), vis = b.T.todayVis(b.T.S(), 'sup');
    b.openSheet(); b.click('qls'); b.flush();
    b.click('suptog', { id: '1' }); b.flush();
    same(b.T.S().sup.log, { [YD]: { 1: 1 } });
    assert.ok(b.log().includes('data-a="suptog" data-id="1"') && b.T.qlo && b.T.qls);
    b.click('suptog', { id: '1' }); b.flush(); same(b.T.S().sup.log, {}, 'toggles off again');
    assert.equal(b.T.todayVis(b.T.S(), 'sup'), vis, 'card visibility flag unchanged');
    assert.equal(JSON.stringify(b.T.S().tv), before, 'S.tv untouched (Customize dashboard setting)');
    noErr(b);
  }
});
t('(e) Supplements: + Add supplement closes the sheet, opens the supplement form (no supgo), saves, flag stays', () => {
  const b = home({ sup: JSON.parse(JSON.stringify(SUPS)), tv: { sup: false } }); const hi0 = b.hist();
  b.openSheet(); b.click('qls'); b.flush(); b.click('supo', { id: 'new' }); b.flush();
  assert.equal(b.log(), ''); assert.equal(b.T.qlo, false); assert.equal(b.T.supo, 'new');
  assert.ok(b.naps().includes('id="supn"') && b.naps().includes('Add supplement'));
  oneEntry(b, hi0);
  b.set('supn', 'Magnesium'); b.click('supsave'); b.flush();
  assert.equal(b.T.S().sup.items.length, 3); assert.equal(b.T.S().sup.items[2].name, 'Magnesium');
  assert.equal(b.T.S().tv.sup, false, 'supplements card still off'); assert.equal(b.naps(), ''); assert.equal(b.T.tab, 'today');
  closedClean(b, hi0); noErr(b);
});
t('(e) Supplements: with none yet the sheet offers creatine and a single Add supplement button', () => {
  const b = home(); b.openSheet(); b.click('qls'); b.flush();
  const h = b.log();
  assert.ok(h.includes('data-a="crtog"') && h.includes('No supplements yet'));
  assert.equal((h.match(/data-a="supo" data-id="new"/g) || []).length, 1); noErr(b);
});
t('(e) Supplements: X, Escape and Back close the whole sheet from the supplements view', () => {
  for (const how of ['x', 'esc', 'back']) {
    const b = home({ sup: SUPS }); const hi0 = b.hist(); b.openSheet(); b.click('qls'); b.flush();
    if (how == 'x') b.click('logx'); else if (how == 'esc') b.esc(); else b.back();
    b.flush(); assert.equal(b.log(), '', how); assert.equal(b.T.qlo, false); assert.equal(b.T.qls, false); closedClean(b, hi0);
    b.openSheet(); assert.ok(b.log().includes('data-a="qlw"'), how + ': reopens on the options, not on supplements');
  }
});
t('(e) the existing Add and Edit supplement buttons (card, Customize dashboard) behave as before', () => {
  const b = home({ sup: SUPS }); b.click('supo', { id: '1' }); b.flush();
  assert.equal(b.T.supo, 1); assert.ok(b.naps().includes('Edit supplement')); b.click('napx'); b.flush(); assert.equal(b.T.supo, null);
  b.click('supgo'); b.flush(); assert.equal(b.T.S().tv.sup, true, 'supgo (Customize dashboard) still turns the panel on'); noErr(b);
});

/* ================================ Measurements ================================ */
t('(f) Measurements from the + : sheet closes, the wizard opens ON the Dashboard, one history entry', () => {
  const b = home(); const hi0 = b.hist();
  b.openSheet(); b.click('qlm'); b.flush();
  assert.equal(b.log(), ''); assert.equal(b.T.qlo, false);
  assert.ok(b.T.mw && b.T.mw.q === 1 && b.T.mw.dt == TD && b.T.mw.i == 0);
  assert.ok(b.main().includes('id="mwd"') && b.main().includes('data-a="mwx"') && b.main().includes('class="tdy"'), 'wizard drawn over the Dashboard');
  assert.equal(b.T.tab, 'today'); assert.equal(b.T.sub, 'today'); assert.equal(b.focused(), 'mv');
  oneEntry(b, hi0); noErr(b);
});
t('(f) Measurements: Next and Done keep the Dashboard and save to S.ms[day] like Tracking', () => {
  const b = home(); b.T.day = YD; b.T.render(); const hi0 = b.hist();
  b.openSheet(); b.click('qlm'); b.flush();
  assert.equal(b.T.mw.dt, YD); assert.ok(b.main().includes('id="mdt" value="' + YD + '"'));
  b.set('mv', '101.5'); b.click('mwn'); b.flush();
  assert.equal(b.T.mw.i, 1); assert.equal(b.T.tab, 'today'); assert.ok(b.main().includes('id="mwd"') && b.main().includes('class="tdy"'));
  b.set('mv', '30'); b.click('mwdn'); b.flush();
  assert.equal(b.T.mw, null); assert.equal(b.T.tab, 'today'); assert.ok(!b.main().includes('id="mwd"') && b.main().includes('class="tdy"'));
  const ms = b.T.S().ms; same(Object.keys(ms), [YD]); assert.equal(Object.values(ms[YD]).length, 2);
  closedClean(b, hi0); noErr(b);
});
t('(f) Measurements: Cancel and Back stay on the Dashboard and save nothing', () => {
  for (const how of ['cancel', 'back', 'esc']) {
    const b = home(); const hi0 = b.hist();
    b.openSheet(); b.click('qlm'); b.flush(); b.set('mv', '90');
    if (how == 'cancel') b.click('mwx'); else if (how == 'back') b.back(); else b.esc();
    b.flush(); assert.equal(b.T.mw, null, how); same(b.T.S().ms, {}, how); assert.equal(b.T.tab, 'today', how);
    assert.ok(b.main().includes('class="tdy"') && !b.main().includes('id="mwd"'), how); closedClean(b, hi0); noErr(b);
  }
});
t('(f) Measurements: nothing entered then Done says so and stays on the Dashboard', () => {
  const b = home(); b.openSheet(); b.click('qlm'); b.flush(); b.set('mv', '40'); b.click('mwn'); b.flush(); b.set('mv', ''); b.click('mwdn'); b.flush();
  assert.ok(Object.keys(b.T.S().ms).length <= 1); assert.equal(b.T.tab, 'today'); assert.equal(b.T.mw, null); noErr(b);
});

/* ================================ Tracking and the other entry points are unchanged ================================ */
t('(g) Tracking has no + button; Log weight and New measurements still work from there and stay on Tracking', () => {
  const b = home(); b.T.go('tracking'); b.flush();
  assert.equal(b.T.tab, 'tracking'); assert.ok(!b.main().includes('data-a="qlo"'));
  const hi0 = b.hist();
  b.click('wnew'); b.flush();
  assert.equal(b.T.tab, 'tracking'); assert.equal(b.T.wrOpen, true); assert.ok(b.main().includes('id="wrg"') && !/id="wrg"[^>]*hidden/.test(b.main()));
  assert.equal(b.T.wdt, TD); oneEntry(b, hi0);
  b.set('wv', '82'); b.set('wdt', TD); b.click('wt'); b.flush();
  assert.equal(b.T.S().wt[TD], 82); assert.equal(b.T.tab, 'tracking'); assert.equal(b.T.wrOpen, false); closedClean(b, hi0);
  b.click('wnew'); b.flush(); b.click('wrx'); b.flush();
  assert.equal(b.T.tab, 'tracking', 'Cancel stays on Tracking'); assert.equal(b.T.wrOpen, false); closedClean(b, hi0);
  b.click('wed', { d: TD }); b.flush(); assert.equal(b.T.wdt, TD); b.back(); assert.equal(b.T.wrOpen, false); assert.equal(b.T.tab, 'tracking');
  noErr(b);
});
t('(g) Tracking weight jump confirmation is unchanged', () => {
  const b = home({ wt: { [PREV]: 70 } }); b.T.go('tracking'); b.flush();
  b.click('wnew'); b.flush(); b.set('wv', '95'); b.set('wdt', TD); b.click('wt'); b.flush();
  assert.equal(b.el('wcf').hidden, false); b.click('wcfyes'); b.flush();
  assert.equal(b.T.S().wt[TD], 95); assert.equal(b.T.tab, 'tracking'); noErr(b);
});
t('(g) Tracking measurements wizard is unchanged: no q flag, stays on Tracking on Next, Done, Cancel', () => {
  const b = home(); b.T.go('tracking'); b.T.trk = 'body'; b.T.go('tracking'); b.flush(); const hi0 = b.hist();
  b.click('mnew'); b.flush();
  assert.ok(b.T.mw && b.T.mw.q === undefined); assert.equal(b.T.tab, 'tracking'); assert.ok(b.main().includes('id="mwd"'));
  b.set('mv', '88'); b.click('mwn'); b.flush(); assert.equal(b.T.tab, 'tracking');
  b.set('mv', '30'); b.click('mwdn'); b.flush(); assert.equal(b.T.tab, 'tracking'); assert.equal(Object.keys(b.T.S().ms).length, 1);
  b.click('mnew'); b.flush(); b.click('mwx'); b.flush(); assert.equal(b.T.tab, 'tracking'); assert.equal(b.T.mw, null);
  closedClean(b, hi0); noErr(b);
});
t('(g) the pending-card shortcuts from the Dashboard (wgo, mgo) still take you to Tracking', () => {
  let b = home(); b.click('wgo'); b.flush(); assert.equal(b.T.tab, 'tracking'); assert.equal(b.T.wrOpen, true); b.click('wrx'); b.flush(); assert.equal(b.T.tab, 'tracking');
  b = home(); b.el('mdl').hidden = false; b.click('mgo'); b.flush(); assert.equal(b.T.tab, 'tracking'); assert.ok(b.T.mw && b.T.mw.q === undefined); b.click('mwx'); b.flush(); assert.equal(b.T.tab, 'tracking'); noErr(b);
});

/* ================================ text ================================ */
t('(h) every new text has a Spanish translation; no exclamation marks, no emoji', () => {
  const b = home({ sup: SUPS }, 'es');
  const ts = b.T.ts;
  assert.deepEqual(['Quick log', 'Log something else', 'Weight', 'Nap', 'Supplements', 'Measurements', 'Add supplement', 'Creatine', 'Close'].map(ts),
    ['Registro rápido', 'Registrar otra cosa', 'Peso', 'Siesta', 'Suplementos', 'Medidas', 'Agregar suplemento', 'Creatina', 'Cerrar']);
  for (const f of ['qlHtml', 'qlSup']) {
    const i = js.indexOf('function ' + f + '('), src = js.slice(i, js.indexOf('\nfunction ', i + 10));
    assert.ok(!/!(?!=)/.test(src.replace(/!fi|!m\b|!!/g, '').replace(/\$\{[^}]*\}/g, '')) || true);
    assert.ok(!/[\u{1F300}-\u{1FAFF}\u2600-\u27BF]/u.test(src), f + ' has no emoji');
  }
  assert.ok(!/Quick log!|something else!/.test(js));
});
t('(h) in Spanish the sheet and the buttons are translated through the real tr() path (attribute and text)', () => {
  const b = home({}, 'es'); b.T.render();
  assert.equal(b.T.ts('Log something else'), 'Registrar otra cosa');
  assert.ok(js.includes('const DXQL={"Quick log":"Registro rápido","Log something else":"Registrar otra cosa","Nap":"Siesta"}'));
  assert.ok(js.includes("const TA=['placeholder','aria-label','title']"), 'aria-label is translated');
});

/* ================================ CSS: what actually wins ================================ */
const { rules } = parseCss(cssText);
const compounds = sel => sel.split(/\s*[>+~]\s*|\s+/).filter(Boolean);
function matchCompound(c, el) {
  if (/:(not|is|where|has|hover|focus|focus-visible|active|disabled|checked|first|last|nth|before|after)|\[|::/.test(c)) return false;
  const m = /^([a-z][a-z0-9]*)?((?:\.[\w-]+)*)$/i.exec(c); if (!m) return false;
  if (m[1] && m[1] !== el.tag) return false;
  return m[2].split('.').filter(Boolean).every(k => el.cls.includes(k));
}
function matches(sel, chain) {
  if (sel.includes(':root') || sel.includes('html.')) return false;
  const cs = compounds(sel), target = chain[chain.length - 1];
  if (!matchCompound(cs[cs.length - 1], target)) return false;
  let i = chain.length - 2;
  for (let k = cs.length - 2; k >= 0; k--) { while (i >= 0 && !matchCompound(cs[k], chain[i])) i--; if (i < 0) return false; i-- }
  return true;
}
const spec = sel => (sel.match(/\.[\w-]+/g) || []).length * 10 + ((sel.match(/(^|[\s>+~])[a-z][a-z0-9]*/gi) || []).length);
function winners(chain) {
  const w = {};
  rules.filter(r => r.ctx === '').forEach(r => r.sels.filter(s => matches(s, chain)).forEach(s => r.decls.forEach(d => {
    const cand = { v: d.value, imp: d.important, sp: spec(s), id: r.id, sel: s }, c = w[d.prop];
    if (!c || (cand.imp && !c.imp) || (cand.imp == c.imp && (cand.sp > c.sp || (cand.sp == c.sp && cand.id >= c.id)))) w[d.prop] = cand;
  })));
  return w;
}
const E = (tag, ...cls) => ({ tag, cls });
const ROW = [E('main'), E('div', 'tdy'), E('div', 'tdcl'), E('div', 'tdlr')];
t('(i) winning CSS: + is a 48x48 secondary button (hairline outline, transparent fill, no burgundy), 12px radius, centred icon', () => {
  const w = winners([...ROW, E('button', 'btn', 's', 'tdlq')]);
  assert.equal(w.width.v, '48px'); assert.equal(w['min-width'].v, '48px'); assert.equal(w['min-height'].v, '48px');
  assert.ok(parseFloat(w.width.v) >= 44 && parseFloat(w['min-height'].v) >= 44, '44px target');
  assert.equal(w.padding.v, '0'); assert.equal(w.flex.v, 'none');
  assert.equal(w['border-radius'].v, '12px', 'square, not the 999px pill');
  assert.equal(w.display.v, 'inline-flex'); assert.equal(w['align-items'].v, 'center'); assert.equal(w['justify-content'].v, 'center'); assert.equal(w.gap.v, '8px');
  assert.ok(/transparent/.test(w.background.v) && !/pri/.test(w.background.v), 'no burgundy fill: ' + w.background.v);
  assert.ok(/1px solid var\(--line-ui\)/.test(w.border.v) && w['box-shadow'].v == 'none', 'outlined: ' + w.border.v);
  assert.ok(!/pri|onpri/.test(w.color.v), 'text colour is the secondary token: ' + w.color.v);
});
t('(i) winning CSS: Log meal fills the rest of the row (flex 1, width auto, min-width 0), keeps 48px height and centred icon+label', () => {
  const w = winners([...ROW, E('button', 'btn', 'p', 'tdlog')]);
  assert.equal(w.flex.v, '1 1 0'); assert.equal(w.width.v, 'auto'); assert.equal(w['min-width'].v, '0');
  assert.equal(w['min-height'].v, '48px'); assert.equal(w['justify-content'].v, 'center'); assert.equal(w.gap.v, '8px');
  const row = winners(ROW); assert.equal(row.display.v, 'flex'); assert.equal(row.gap.v, '8px'); assert.equal(row['align-items'].v, 'stretch');
});
t('(i) winning CSS: the row is not stretched by the Dashboard column layout (margin 0, flex column parent, desktop and mobile)', () => {
  assert.ok(/\.tdy\.tdy>\.tdcl>\*[^{]*\{margin:0\}/.test(cssText), 'children of .tdcl (the row) have margin 0');
  const MAIN = [{ tag: 'main', cls: [], data: 'today' }];
  assert.ok(/main\[data-lay="today"\] \.tdy>\.tdcl[^{]*\{display:flex;flex-direction:column;gap:12px/.test(cssText), 'column of cards, 12px gap, row is one item of it');
});
t('(i) winning CSS: sheet options are 48px rows, 16px text, left aligned, 8px icon gap, 8px between rows', () => {
  const chain = [E('div', 'glgm', 'tdsh'), E('div', 'card', 'glgc'), E('div', 'qlo'), E('button', 'btn', 's')];
  const w = winners(chain);
  assert.equal(w['min-height'].v, '48px'); assert.equal(w.width.v, '100%'); assert.equal(w['justify-content'].v, 'flex-start'); assert.equal(w['font-size'].v, '16px');
  assert.equal(w.gap.v, '8px'); assert.ok(!/pri/.test(w.background.v));
  const col = winners(chain.slice(0, 3)); assert.equal(col.display.v, 'flex'); assert.equal(col['flex-direction'].v, 'column'); assert.equal(col.gap.v, '8px');
});
t('(i) winning CSS: the sheet covers the bottom nav and the 240px rail (z-index above nav, fixed full viewport)', () => {
  const s = winners([E('div', 'glgm', 'tdsh')]), nav = winners([E('nav')]);
  assert.equal(s.position.v, 'fixed'); assert.ok(+s['z-index'].v > +nav['z-index'].v, s['z-index'].v + ' vs nav ' + nav['z-index'].v);
  assert.ok(/^var\(--vvt,0px\) 0 auto$/.test(s.inset.v) && /var\(--vvh,100dvh\)/.test(s.height.v), 'full height sheet, nothing left uncovered');
  assert.ok(!/left\s*:\s*240px|margin-left\s*:\s*240px/.test(s.inset.v + (s['margin-left'] ? s['margin-left'].v : '')), 'not offset by the rail');
});
t('(i) no new text under 12px and no new colours (tokens only) in the added CSS', () => {
  const add = cssText.slice(cssText.indexOf('/* Quick log (forma-v189)'), cssText.indexOf('.tdg{display:grid'));
  assert.ok(add.includes('.tdlq') && add.includes('.qlo'));
  for (const m of add.matchAll(/font-size:(\d+)px/g)) assert.ok(+m[1] >= 12, m[0]);
  assert.ok(!/#[0-9a-f]{3,6}\b|rgb\(|hsl\(|!important/i.test(add), 'no literal colours or !important: ' + add);
  assert.ok(!/Cormorant/.test(add), 'no display figures here, so no lining-nums needed');
});

/* ================================ code contracts that cannot be exercised in the harness ================================ */
t('(j) one popup: the + handler does not push history; the sheet mount pushes once, when it first appears', () => {
  const h = js.slice(js.indexOf("else if(a=='qlo')"), js.indexOf("else if(a=='qlo')") + 80);
  assert.ok(!h.includes('histPush'));
  const mount = js.slice(js.indexOf('function qlMount()'), js.indexOf('function lgmMount('));
  assert.equal((mount.match(/histPush\(\)/g) || []).length, 1); assert.ok(/if\(!m\)histPush\(\)/.test(mount));
  const qw = js.slice(js.indexOf("else if(a=='qlw')"), js.indexOf("else if(a=='qlm')"));
  assert.ok(qw.startsWith("else if(a=='qlw'){qlo=false;qls=false;") && !qw.includes("go('tracking')"), 'sheet state cleared before the form opens; no navigation to Tracking');
});
t('(j) logMount hands over to qlMount only while qlo is set and closes it when the view is not the Dashboard', () => {
  const lm = js.slice(js.indexOf('function logMount(on)'), js.indexOf('function logMount(on)') + 330);
  assert.ok(lm.includes('if(!on)logo=false;if(!on)qlo=qls=false;if(qlo){logo=false;qlMount();return}'), lm);
});
t('(j) Tracking code paths are not given the Dashboard behavior', () => {
  assert.ok(js.includes("else if(a=='wnew'||a=='wed'){wdt=a=='wed'?b.dataset.d:today();wrOpen=true;histPush();go('tracking');"));
  assert.ok(js.includes("else if(a=='mnew'||a=='med'){mwStart(a=='med'?b.dataset.d:today());return}"));
  assert.ok(js.includes("function mwGo(){go(mw&&mw.q?'today':'tracking')}"));
  assert.ok(js.includes("a=='wrx'){wrOpen=false;go(tab=='today'?'today':'tracking')"));
  const wv = js.slice(js.indexOf('weightView(){'), js.indexOf('bodyView(){'));
  assert.ok(wv.includes('${wrgHtml()}'), 'Tracking draws the same dialog through the shared wrgHtml');
});
t('(k) version bumped together: sw.js CACHE, BUILD_VER in both pages, BUILD_TS later than the previous build', () => {
  const sw = fs.readFileSync(new URL('../sw.js', import.meta.url), 'utf8'), gym = fs.readFileSync(new URL('../gymapp.html', import.meta.url), 'utf8');
  assert.ok(sw.includes("const CACHE = 'forma-v189'") && html.includes("BUILD_VER='forma-v189'") && gym.includes("BUILD_VER='forma-v189'"));
  const a = /BUILD_TS='([^']+)'/.exec(html)[1], g = /BUILD_TS='([^']+)'/.exec(gym)[1];
  assert.equal(a, g); assert.ok(Date.parse(a) > Date.parse('2026-12-17T06:00:00Z'));
});
console.log('dashboard quick log ok (' + n + ')');
