/* Dev-only helper (forma-v195): boots the REAL index.html script in a vm, like dashboard-quicklog.test.mjs did, and adds a real element tree for #shroot (tools/sheet-dom.mjs)
   so the bottom sheet is exercised through its real handlers: clicks (bubbling through the dd widget onclick and the document listeners), popstate over a simulated history,
   Escape/Tab keydown, pointer events with a fake clock (timeStamp), visualViewport resize, prefers-reduced-motion, and the global rules the browser applies (select{display:none}
   is modelled by tests through selectHidden()). Every other root is still a string, as in the older harnesses. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { parseCss } from './css-cascade-report.mjs';
export const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
export const js = html.split('<script>').pop().split('</script>')[0];
export const staticHtml = html.slice(html.indexOf('<body'), html.lastIndexOf('<script>'));
export const cssText = html.slice(html.indexOf('<style') + 7, html.indexOf('</style>'));
export const ymd = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const addDays = k => { const d = new Date(); d.setDate(d.getDate() + k); return ymd(d) };
export const TD = addDays(0), YD = addDays(-3), PREV = addDays(-10);

import { createDom } from './sheet-dom.mjs';
export { assert };
export function boot(state, lang, opts = {}) {
  const store = { forma1: JSON.stringify(state) };
  const hist = [{ state: null }]; let hi = 0;
  const errs = [], toasts = [], listeners = {}, roots = {}, els = {}, timers = [], htmlCls = new Set(), moCbs = [];
  const mo = () => moCbs.forEach(cb => { try { cb([]) } catch (e) { errs.push(e) } });
  let focused = '', active = null;
  const mkStub = () => { const f = function () {}; const p = new Proxy(f, { get(_, k) { if (k === Symbol.toPrimitive) return () => ''; if (k === 'then') return undefined; if (k === 'length') return 0; if (['innerHTML', 'textContent', 'value', 'className', 'id', 'nodeValue'].includes(k)) return ''; if (k === 'hidden') return true; if (k === 'dataset') return {}; if (k === 'style') return {}; if (k === 'matches') return false; if (k === 'forEach') return () => {}; return p }, set() { return true }, apply() { return p }, construct() { return p } }); return p };
  let tid = 0;
  const stub = mkStub();
  const vvL = {}, vv = { height: 800, offsetTop: 0, width: 400, addEventListener(t, f) { (vvL[t] = vvL[t] || []).push(f) } };
  const styleVars = {}, state2 = { reduced: !!opts.reduced }, scrolls = [];
  const dom = createDom({ mutate: () => mo(), docListeners: listeners, errs });
  const SHSEL = /\.sh[a-z]*\b|\[data-ov\]|\.dd\.open|\.dp\.open|#sh[a-z]*\b|\.dd\b|\.dp\b/;
  const domQ = sel => { try { return dom.qs(sel) } catch (e) { return null } };
  const cl = { toggle() {}, add() {}, remove() {}, contains() { return false } };
  const ROOTS = ['main', 'nav', 'restroot', 'glgroot', 'finroot', 'logroot', 'portroot', 'wmroot'];
  const btnObj = (a, id) => ({ dataset: { a, id }, focus() { focused = a + (id != null ? ':' + id : ''); active = this; dom.active = null }, click() { click(a, id != null ? { id } : {}) }, _root: true });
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
    const dEl = dom.byId(id); if (dEl) return dEl;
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
      focus() { focused = id; dom.active = null }, select() {}, scrollIntoView() {}, getBoundingClientRect: () => ({ top: 640 }), closest: () => null, querySelector: () => null, querySelectorAll: () => [], addEventListener() {} };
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
    { const r = domQ(sel); if (r && r.length) return r[0]; if (r && sel.split(',').every(p => SHSEL.test(p))) return null }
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
    if (parts.every(p => /^#\w+ \.glgm$|^\.mdl:not\(\[hidden\]\)$|^#\w+ \[data-a=\w+\]$|^#\w+:not\(\[hidden\]\)$|^\[data-ov\]$/.test(p))) return null;
    return stub;
  };
  const qa = sel => { const dr = domQ(sel) || []; if (sel.split(',').every(p => SHSEL.test(p))) return dr; let k = 0; for (const p of sel.split(',').map(s => s.trim())) { let m; if ((m = /^#(\w+) \.glgm$/.exec(p))) { if (roots[m[1]] && roots[m[1]]._h.includes('class="glgm')) k++ } else if (p == '.mdl:not([hidden])') k += modals().length } return (sel.includes('glgm') || sel.includes('.mdl') ? Array.from({ length: k }, () => ({})) : []).concat(dr) };
  const docEl = { dataset: {}, style: { setProperty(k, v) { styleVars[k] = String(v) } }, lang: 'en', classList: { toggle: (c, on) => { on ? htmlCls.add(c) : htmlCls.delete(c) }, add: c => htmlCls.add(c), remove: c => htmlCls.delete(c), contains: c => htmlCls.has(c) } };
  const doc = new Proxy({
    documentElement: docEl, body: stub, hidden: false,
    addEventListener(e, f) { (listeners[e] = listeners[e] || []).push(f) },
    getElementById: id => idEl(id), querySelector: s => q(s), querySelectorAll: s => qa(s),
    createElement: t => t == 'div' ? dom.create('div') : stub, createTextNode: () => stub, createTreeWalker: () => ({ nextNode: () => null }),
    get activeElement() { return dom.active || active },
  }, { get: (o, k) => k in o ? o[k] : stub });
  const win = {
    addEventListener(e, f) { (listeners['w:' + e] = listeners['w:' + e] || []).push(f) },
    scrollTo(...a) { scrolls.push(a) }, visualViewport: vv, matchMedia: q => ({ matches: /reduce/.test(q) && state2.reduced, addEventListener() {}, addListener() {} }),
    location: { reload() {}, search: '', hash: '', href: '' }, navigator: { language: lang || 'en', serviceWorker: undefined },
    localStorage: { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = v }, removeItem: k => { delete store[k] } },
    scrollY: 0, scrollBy() {}, innerWidth: 400, innerHeight: 800,
    setTimeout: (f, ms) => { timers.push({ f, ms, id: ++tid }); return tid }, clearTimeout: i => { const k = timers.findIndex(x => x && x.id == i); if (k >= 0) timers[k] = null }, setInterval: () => 0, clearInterval() {},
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
  const probe = '\n;globalThis.__t={S:()=>S,go,goSection,render,ts,todayVis,get hd(){return hd},get qlo(){return qlo},get qls(){return qls},get logo(){return logo},get napo(){return !!(SH&&SH.id=="nap")},get supo(){return SH&&SH.id=="sup"?(SH.view=="new"?"new":+SH.view):null},get wrOpen(){return !!(SH&&SH.id=="wg")},get mw(){return mw},get day(){return day},set day(v){day=v},get tab(){return tab},get sec(){return sec},get sub(){return subOf.health},get wdt(){return wdt},set trk(v){trk=v},get trk(){return trk},get SH(){return SH},get SK(){return SK},ev:c=>eval(c)}';
  try { vm.runInContext(js + probe, ctx, { filename: 'index.html' }) } catch (e) { errs.push(e) }
  const click = (a, extra = {}) => {
    const b = { dataset: Object.assign({ a }, extra), closest: () => b, classList: { contains: () => false }, parentNode: { querySelector: () => null, querySelectorAll: () => [] } };
    const ev = { target: { closest: s => (s == 'button' || s == '[data-a="' + a + '"]' ? b : null), classList: { contains: () => false } }, preventDefault() {}, composedPath: () => [] };
    for (const f of listeners.click || []) { try { f(ev) } catch (e) { errs.push(e) } }
  };
  const fire = (type, target, extra = {}) => { const ev = Object.assign({ target, preventDefault() { this.defaultPrevented = true }, stopPropagation() {}, stopImmediatePropagation() { this._halt = true } }, extra); for (const f of listeners[type] || []) { if (ev._halt) break; try { f(ev) } catch (e) { errs.push(e) } } return ev };
  /* run every pending timer (histSync, focus calls, ...) until none is left */
  const flush = () => { for (let i = 0; i < 20; i++) { const ts = timers.splice(0).filter(Boolean); if (!ts.length) break; for (const x of ts) { try { x.f() } catch (e) { errs.push(e) } } } };
  const T = ctx.__t;
  const b = {
    T, errs, click, fire, flush, timers, roots, listeners, htmlCls, ctx,
    dom, vv, vvL, styleVars, state2, scrolls,
    focused: () => dom.active ? (dom.active.id || (dom.active.dataset.a || '') + (dom.active.dataset.id != null ? ':' + dom.active.dataset.id : '')) : focused, main: () => roots.main._h, log: () => roots.logroot._h,
    hist: () => hi, histLen: () => hist.length, back: () => { win.history.back(); flush() },
    set: (id, v) => { const e = idEl(id); assert.ok(e, '#' + id + ' is not rendered'); e.value = v },
    has: id => !!idEl(id), el: idEl,
    toast: () => idEl('toast'),
    esc: () => { fire('keydown', { id: '' }, { key: 'Escape' }); flush() },
    clickSettle: (a, x) => { click(a, x); flush() },
    openSheet: () => { click('qlo'); flush() },
    sheet: () => dom.root.innerHTML, unit: id => dom.byId(id), clickEl: el => { const r = dom.dispatchClick(el); flush(); return r },
    key: (key, extra = {}) => { const t = dom.active || { id: '', closest: () => null }; const ev = fire('keydown', t, Object.assign({ key }, extra)); flush(); return ev },
    vvResize: (h, top = 0, w) => { vv.height = h; vv.offsetTop = top; if (w) vv.width = w; for (const f of vvL.resize || []) f({}); flush() },
    ptr: (type, el, y, ts, extra = {}) => { fire(type, el, Object.assign({ clientY: y, timeStamp: ts, pointerId: 1, button: 0 }, extra)); flush() },
  };
  return b;
}


export const base = (extra = {}) => Object.assign({ p: { sex: 'm', w: 80, wu: 'kg', h: 180, hu: 'cm', age: 30, act: 1.55, goal: 'maint', pct: 0, kcal: 0, mode: 'pct', name: 'Ana' }, mods: { health: true, finance: true, planner: true }, sec: 'health', subOf: { health: 'today' }, done: true, foods: [], rec: [], log: {}, wt: {}, ms: {}, cre: {}, nap: {} }, extra);
export const home = (extra, lang) => { const b = boot(base(extra), lang); b.T.goSection('health'); b.T.go('today'); b.flush(); assert.deepEqual(b.errs, [], 'boot errors'); return b };
export const SUPS = { items: [{ id: 1, name: 'Vitamin D', dose: '2000 IU', emoji: 'sun' }, { id: 2, name: 'Zinc', dose: '', emoji: '' }], nid: 3, log: {} };
export const same = (a, b, m) => assert.equal(JSON.stringify(a), JSON.stringify(b), m);
export const idx = (h, s) => { const i = h.indexOf(s); assert.ok(i >= 0, 'missing ' + s); return i };
export const noErr = b => assert.deepEqual(b.errs, [], 'errors: ' + b.errs.map(e => e.message));
/* the state a real user would see: one popup, one history entry */
export const oneEntry = (b, hi0) => { b.flush(); assert.equal(b.hist(), hi0 + 1, 'exactly one history entry above the Dashboard'); assert.equal(b.T.hd, 1, 'hd is 1'); };
export const closedClean = (b, hi0) => { b.flush(); assert.equal(b.hist(), hi0, 'history back at the Dashboard entry'); assert.equal(b.T.hd, 0); assert.ok(!b.htmlCls.has('glgo'), 'scroll lock released') };
