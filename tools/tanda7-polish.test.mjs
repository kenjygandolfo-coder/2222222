/* Dev-only test (forma-v185, tanda 7 FEAT-003): polish items from the tanda 6 review.
   Part 1 resolves the CSS that WINS (!important, specificity, source order, active media) for: hover rules only under
   @media(hover:hover) and no :focus background on tab buttons after a tap; the Stats calories chart height (mobile and 1280px);
   the shared .btn 8px icon gap; the gym calendar legend dots (planned hollow ring, done filled olive); the measurements wizard
   info button (44px); the onboarding "Building your plan" pending rows (--mut, hollow ring).
   Part 2 boots the real page script in a vm with a small DOM stub and renders the changed screens in English and Spanish:
   habit streak chip, Stats (empty week with history, Keep logging line), measurements wizard flow (date on step 1 only, Done from
   step 2 saves what was entered), theme button name, Getting started expanded state persisted across a reload, projection chart.
   Run: node tools/tanda7-polish.test.mjs */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { parseCss } from './css-cascade-report.mjs';
const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const css = html.slice(html.indexOf('<style') + 7, html.indexOf('</style>'));
const js = html.split('<script>').pop().split('</script>')[0];
const { rules } = parseCss(css);
rules.forEach((r, i) => { r.order = i });
let n = 0;
const t = (name, f) => { try { f() } catch (e) { e.message = name + ': ' + e.message; throw e } n++; console.log('ok - ' + name); };

/* ================= Part 1: winning CSS ================= */
/* media: min-width / max-width evaluated against w; (hover:hover) is active only when opt.hover (a mouse); anything else is off */
function ctxOn(ctx, w, opt) {
  if (!ctx) return true;
  return ctx.split('|').filter(Boolean).every(c => {
    const m = /^@media\(([^)]*)\)$/.exec(c);
    if (!m) return false;
    if (m[1] === 'hover:hover') return !!opt.hover;
    const min = /^min-width:(\d+)px$/.exec(m[1]), max = /^max-width:(\d+)px$/.exec(m[1]);
    if (min) return w >= +min[1];
    if (max) return w <= +max[1];
    return false;
  });
}
function splitSel(sel) {
  const out = []; let cur = '', d = 0;
  for (const ch of sel.trim()) {
    if ('(['.includes(ch)) d++; if (')]'.includes(ch)) d--;
    if (!d && (/\s/.test(ch) || ch === '>' || ch === '+' || ch === '~')) { if (cur) out.push(cur); cur = ''; } else cur += ch;
  }
  if (cur) out.push(cur); return out;
}
function parseCompound(c) {
  const o = { tag: null, id: null, cls: [], attrs: [], nots: [], pseudo: [], root: false };
  let s = c;
  const m0 = /^[a-z][a-z0-9]*/i.exec(s); if (m0) { o.tag = m0[0].toLowerCase(); s = s.slice(m0[0].length); }
  while (s) {
    let m;
    if ((m = /^#([\w-]+)/.exec(s))) o.id = m[1];
    else if ((m = /^\.([\w-]+)/.exec(s))) o.cls.push(m[1]);
    else if ((m = /^\[([\w-]+)(?:=("?)([^\]"]*)\2)?\]/.exec(s))) o.attrs.push([m[1], m[3]]);
    else if ((m = /^:not\(((?:[^()]|\([^)]*\))*)\)/.exec(s))) o.nots.push(parseCompound(m[1]));
    else if ((m = /^:root/.exec(s))) o.root = true;
    else if ((m = /^::?([\w-]+)(\([^)]*\))?/.exec(s))) o.pseudo.push(m[1]);
    else if ((m = /^\*/.exec(s))) { }
    else return null;
    s = s.slice(m[0].length);
  }
  return o;
}
/* element state flags a pseudo-class can match */
const FLAGS = { 'first-child': 'first', hover: 'hover', focus: 'focus', 'focus-visible': 'fv', 'last-of-type': 'last' };
function matchC(o, el) {
  if (!o) return false;
  if (o.root && el.tag !== 'html') return false;
  if (o.tag && o.tag !== el.tag) return false;
  if (o.id && o.id !== el.id) return false;
  if (!o.cls.every(k => (el.cls || []).includes(k))) return false;
  if (!o.attrs.every(([k, v]) => v === undefined ? k in (el.attrs || {}) : (el.attrs || {})[k] === v)) return false;
  if (o.nots.some(x => matchC(x, el))) return false;
  for (const p of o.pseudo) { if (!(FLAGS[p] && el[FLAGS[p]])) return false; }
  return true;
}
function matches(sel, chain) {
  const cs = splitSel(sel).map(parseCompound);
  if (!matchC(cs[cs.length - 1], chain[chain.length - 1])) return false;
  let i = chain.length - 2;
  for (let k = cs.length - 2; k >= 0; k--) { while (i >= 0 && !matchC(cs[k], chain[i])) i--; if (i < 0) return false; i--; }
  return true;
}
const spec = sel => { let a = 0, b = 0, c = 0; for (const x of splitSel(sel)) { const o = parseCompound(x); if (!o) continue;
  const add = q => { if (q.id) a++; b += q.cls.length + q.attrs.length + q.pseudo.length + (q.root ? 1 : 0); if (q.tag) c++; q.nots.forEach(add) }; add(o) } return a * 10000 + b * 100 + c; };
function expand(prop, val) {
  if (prop !== 'padding' && prop !== 'margin') return [[prop, val]];
  const parts = val.match(/(?:calc\([^)]*(?:\([^)]*\))?[^)]*\)|[^\s]+)/g) || [val];
  const [a, b = a, c = a, d = b] = parts;
  return [[prop + '-top', a], [prop + '-right', b], [prop + '-bottom', c], [prop + '-left', d]];
}
function winner(chain, w = 390, opt = {}) {
  const res = {};
  for (const r of rules) {
    if (!ctxOn(r.ctx, w, opt)) continue;
    for (const s of r.sels) {
      if (!matches(s, chain)) continue;
      const sp = spec(s);
      for (const d of r.decls) for (const [p, v] of expand(d.prop, d.value)) {
        const cand = { v, sp, o: r.order, imp: !!d.important, sel: s };
        const cur = res[p];
        if (!cur || (cand.imp && !cur.imp) || (cand.imp === cur.imp && (cand.sp > cur.sp || (cand.sp === cur.sp && cand.o >= cur.o)))) res[p] = cand;
      }
    }
  }
  return res;
}
const V = (w, p) => (w[p] || {}).v;
const el = (tag, cls = [], attrs = {}, extra = {}) => Object.assign({ tag, cls, attrs }, extra);
const HTML = theme => el('html', [], theme ? { 'data-theme': theme } : {});
const BODY = el('body');

t('every :hover rule sits inside @media(hover:hover), so a touch tap never leaves a sticky hover paint', () => {
  const bad = rules.filter(r => r.sels && r.sels.some(s => s.includes(':hover')) && !r.ctx.split('|').includes('@media(hover:hover)'));
  assert.deepEqual(bad.map(r => r.prelude.slice(0, 80) + ' (line ' + r.line + ')'), []);
  assert.ok(rules.some(r => r.ctx.includes('@media(hover:hover)')), 'hover rules still exist under the media query');
});
t('no rule keyed on :focus (not :focus-visible) paints a background on a button', () => {
  const bad = rules.filter(r => r.sels && r.sels.some(s => /:focus(?!-)/.test(s) && /(button|\.tab|\.stb|\.btn)/.test(s)) && r.decls.some(d => /^background/.test(d.prop)));
  assert.deepEqual(bad.map(r => r.prelude), []);
});
for (const theme of [null, 'dark']) {
  const navTab = st => [HTML(theme), BODY, el('nav', [], {}, { id: 'nav' }), el('button', ['tab'], { 'data-sec': 'health' }, st)];
  const stb = st => [HTML(theme), BODY, el('main', [], {}, { id: 'main' }), el('div', ['subtabs']), el('button', ['stb'], {}, st)];
  for (const [nm, mk] of [['nav tab', navTab], ['section sub-tab', stb]]) {
    t(nm + ' (' + (theme || 'light') + '): after a pointer tap (:focus, no hover media) the background is the resting one', () => {
      const rest = winner(mk({}), 390), tapped = winner(mk({ focus: true, hover: true }), 390, { hover: false });
      assert.equal(V(tapped, 'background'), V(rest, 'background'));
      assert.equal(V(tapped, 'background-color'), V(rest, 'background-color'));
      assert.equal(V(tapped, 'box-shadow'), V(rest, 'box-shadow'));
    });
  }
  t('sub-tab (' + (theme || 'light') + '): with a mouse the hover tint still applies', () => {
    const h = winner(stb({ hover: true }), 1280, { hover: true });
    assert.match(V(h, 'background'), /color-mix\(in srgb,var\(--olv-t\) 10%,var\(--card\)\)/);
  });
}

const CPD = lay => [HTML(), BODY, el('main', [], lay ? { 'data-lay': lay } : {}, { id: 'main' }), el('div', ['stx']), el('div', ['card', 'cpd']), el('svg', ['wbs'])];
t('Calories per day chart on mobile (390px): full width block, at least 180px tall (min-height 220px)', () => {
  const w = winner(CPD('stats'), 390);
  assert.equal(V(w, 'display'), 'block'); assert.equal(V(w, 'width'), '100%'); assert.equal(V(w, 'min-height'), '220px'); assert.equal(V(w, 'height'), 'auto');
  assert.ok(parseInt(V(w, 'min-height')) >= 180);
});
t('Calories per day chart on desktop (1280px): 240px tall, so the full-width card does not grow with the viewport', () => {
  const w = winner(CPD('stats'), 1280);
  assert.equal(V(w, 'height'), '240px'); assert.equal(V(w, 'min-height'), '0');
  const card = winner(CPD('stats').slice(0, 5), 1280); assert.equal(V(card, 'grid-column'), '1/-1', 'the chart card spans both columns');
});
t('chart grid, labels and today bar: muted gridlines, 12px muted labels, today bar uses the data accent', () => {
  const svg = CPD('stats');
  assert.match(V(winner([...svg, el('line', ['gl'])]), 'stroke'), /color-mix\(in srgb,var\(--ink\) 6%,transparent\)/);
  const ax = winner([...svg, el('text', ['ax'])]); assert.equal(V(ax, 'fill'), 'var(--mut)'); assert.match(V(ax, 'font'), /\b12px\b/);
  const axv = winner([...svg, el('text', ['axv'])]); assert.equal(V(axv, 'fill'), 'var(--mut)');
  const wb = js.slice(js.indexOf('function wbars('), js.indexOf('\n', js.indexOf('function wbars(')));
  assert.ok(wb.includes(`class="\${t?'wbt':'wbo'}"`) && wb.includes(`fill="var(--data-1)"`), 'today bar is the accent bar');
});

for (const [nm, chain] of [
  ['plain .btn', [HTML(), BODY, el('button', ['btn'])]],
  ['Undo last set (.btn.t.wmun)', [HTML(), BODY, el('div', ['rt']), el('button', ['btn', 't', 'wmun'])]],
  ['secondary .btn.s', [HTML(), BODY, el('div', ['card']), el('button', ['btn', 's'])]],
  ['primary .btn.p', [HTML(), BODY, el('div', ['card']), el('button', ['btn', 'p'])]],
]) t(nm + ': inline flex row, centred, 8px gap between icon and label', () => {
  const w = winner(chain, 390);
  assert.equal(V(w, 'display'), 'inline-flex'); assert.equal(V(w, 'align-items'), 'center'); assert.equal(V(w, 'gap'), '8px');
  assert.equal(V(w, 'justify-content'), 'center');
});
t('icons inside a .btn carry no own margin (the 8px gap is the only spacing)', () => {
  for (const ic of [['ic'], ['ic', 'ib']]) assert.equal(V(winner([HTML(), BODY, el('button', ['btn']), el('span', ic)]), 'margin-right'), '0', ic.join('.'));
  assert.equal(V(winner([HTML(), BODY, el('div', ['pl']), el('div', ['card']), el('button', ['btn', 's', 'pl-mark']), el('span', ['ic'])]), 'margin-right'), '0', 'planner Mark done');
});
t('Sound when rest ends: the bell and its label sit 8px apart inside the first span', () => {
  const w = winner([HTML(), BODY, el('button', ['btn', 's', 'mpsw', 'rtmsn']), el('span', [], {}, { first: true })]);
  assert.equal(V(w, 'display'), 'inline-flex'); assert.equal(V(w, 'gap'), '8px'); assert.equal(V(w, 'align-items'), 'center');
});
t('hidden .btn stays hidden and left-aligned rows stay left-aligned', () => {
  assert.equal(V(winner([HTML(), BODY, el('button', ['btn'], { hidden: '' })]), 'display'), 'none');
  assert.equal(V(winner([HTML(), BODY, el('button', ['btn', 'pf-b', 'pf-row'])]), 'justify-content'), 'flex-start');
  assert.equal(V(winner([HTML(), BODY, el('div', ['suprow']), el('button', ['btn'], {}, { first: true })]), 'justify-content'), 'flex-start');
});

const CAL = [HTML(), BODY, el('div', ['card']), el('div', ['dpg']), el('button', ['gcd', 'pl'])];
const LEG = [HTML(), BODY, el('div', ['card']), el('p', ['gcl']), el('span')];
for (const [nm, chain] of [['calendar cell', CAL], ['legend', LEG]]) {
  t(nm + ': planned is a hollow olive ring, done is a filled olive dot, both 8px', () => {
    const pl = winner([...chain, el('i', ['gcdot', 'pl'])]), dn = winner([...chain, el('i', ['gcdot', 'dn'])]);
    assert.equal(V(pl, 'background'), 'transparent'); assert.equal(V(pl, 'box-shadow'), 'inset 0 0 0 1.5px var(--olv-t)');
    assert.equal(V(pl, 'width'), '8px'); assert.equal(V(pl, 'height'), '8px'); assert.equal(V(pl, 'border-radius'), '50%');
    assert.equal(V(dn, 'background'), 'var(--olv-t)'); assert.equal(V(dn, 'width'), '8px');
    assert.ok(!V(dn, 'box-shadow'), 'done has no ring');
  });
}
t('gym calendar markup: cells and legend use the same gcdot pl / dn classes', () => {
  const g = js.slice(js.indexOf('function gwcal('), js.indexOf('\n', js.indexOf('function gwcal(')));
  assert.ok(g.includes(`<i class="gcdot \${w?'dn':'pl'}"></i>`) && g.includes('<i class="gcdot pl"></i>Planned') && g.includes('<i class="gcdot dn"></i>Done'));
});

/* forma-v196: the wizard is a bottom-sheet panel; its body is .mwb inside #shm */
const MWD = [HTML(), BODY, el('div', ['shu'], {}, { id: 'shm' }), el('div', ['mwb']), el('label', ['f']), el('span', ['ac', 'sb'])];
t('measurements wizard: info button is a 44px square target', () => {
  const w = winner([...MWD, el('button', ['btn', 's', 'mi', 'nf'])]);
  for (const p of ['width', 'height', 'min-width', 'min-height']) assert.equal(V(w, p), '44px', p);
});
t('measurements wizard: progress bar is thin and olive, Cancel is a quiet text button, hint is one line', () => {
  const C = MWD.slice(0, 4);
  const pb = winner([...C, el('div', ['mwpb'])]); assert.equal(V(pb, 'height'), '4px');
  assert.equal(V(winner([...C, el('div', ['mwpb']), el('i')]), 'background'), 'var(--olv-t)');
  const q = winner([...C, el('div', ['row', 'nw', 'mwft']), el('button', ['btn', 't', 'mwq'])]);
  assert.equal(V(q, 'border'), '0'); assert.equal(V(q, 'background'), 'transparent'); assert.equal(V(q, 'color'), 'var(--mut)'); assert.equal(V(q, 'min-height'), '44px');
  const h = winner([...C, el('p', ['mut', 'mwh'])]); assert.equal(V(h, 'white-space'), 'nowrap'); assert.equal(V(h, 'text-overflow'), 'ellipsis');
  const sk = winner([HTML(), BODY, el('div', ['shu'], {}, { id: 'shm' }), el('div', ['shl']), el('div', ['shs']), el('div', ['shf']), el('button', ['btn', 's'])]);
  assert.equal(V(sk, 'flex'), '1 1 0', 'Skip area is a sheet footer button (full width share, 44px floor)'); assert.ok(parseInt(V(sk, 'min-height')) >= 44);
});

const OBR = on => [HTML(), BODY, el('div', ['ob']), el('ul', ['ob-rows']), el('li', ['ob-rw'].concat(on ? ['on'] : []))];
t('Building your plan: pending rows are fully opaque in --mut with a hollow --mut ring; done rows turn --ink with the check', () => {
  const p = winner(OBR(false)), d = winner(OBR(true));
  assert.equal(V(p, 'color'), 'var(--mut)'); assert.ok(!V(p, 'opacity') || V(p, 'opacity') === '1', 'no dimming opacity');
  assert.equal(V(d, 'color'), 'var(--ink)');
  const val = winner([...OBR(false), el('b')]); assert.ok(!V(val, 'color'), 'value inherits --mut from the row');
  const tk = winner([...OBR(false), el('span', ['ob-tk'])]); assert.equal(V(tk, 'box-shadow'), 'inset 0 0 0 1.5px var(--mut)'); assert.equal(V(tk, 'border-radius'), '50%');
  assert.equal(V(winner([...OBR(false), el('span', ['ob-tk']), el('span', ['ic'])]), 'opacity'), '0');
  assert.equal(V(winner([...OBR(true), el('span', ['ob-tk'])]), 'box-shadow'), 'none');
  assert.equal(V(winner([...OBR(true), el('span', ['ob-tk']), el('span', ['ic'])]), 'opacity'), '1');
});

/* ================= Part 2: fake-DOM renders ================= */
function boot(state, lang, store0) {
  const store = store0 || { forma1: state ? JSON.stringify(state) : null }, sess = {};
  const hist = [{ state: null }]; let hi = 0;
  const errs = [], cerr = [], listeners = {}, reg = {};
  const mk = () => { const f = function () {}; const p = new Proxy(f, { get(_, k) { if (k === Symbol.toPrimitive) return () => ''; if (k === 'then') return undefined; if (k === 'length') return 0; if (['innerHTML', 'textContent', 'value', 'className', 'id', 'nodeValue'].includes(k)) return ''; if (k === 'hidden') return true; if (k === 'dataset') return {}; if (k === 'style') return {}; if (k === 'matches') return false; if (k === 'forEach') return () => {}; return p }, set() { return true }, apply() { return p }, construct() { return p } }); return p };
  const stub = mk();
  const cl = { toggle() {}, add() {}, remove() {}, contains() { return false } };
  const rec = id => reg[id] || (reg[id] = { id, value: '', innerHTML: '', textContent: '', className: '', hidden: true, checked: false, style: {}, classList: cl, dataset: {}, attrs: {}, setAttribute(k, v) { this.attrs[k] = String(v) }, removeAttribute(k) { delete this.attrs[k] }, getAttribute(k) { return this.attrs[k] ?? null }, focus() {}, select() {}, closest: () => null, querySelector: () => null, querySelectorAll: () => [], offsetHeight: 0 });
  ['main', 'cfm', 'cfmt', 'cfmb', 'cfmyes', 'cfmx', 'cfmxw', 'toast', 'ob', 'sc', 'mv', 'mdt', 'mv-err'].forEach(rec);
  const q = s => /^#[\w-]+$/.test(s) && reg[s.slice(1)] ? reg[s.slice(1)] : s == 'header h1 .brand' || s == '.subtabs' ? null : stub;
  const doc = new Proxy({ documentElement: { dataset: {}, classList: cl, style: {}, lang: 'en' }, body: stub, addEventListener(e, f) { (listeners[e] = listeners[e] || []).push(f) }, getElementById: id => reg[id] || null, querySelector: q, querySelectorAll: () => [], createElement: () => stub, createTextNode: () => stub, createTreeWalker: () => ({ nextNode: () => null }) }, { get: (o, k) => k in o ? o[k] : stub });
  const win = { addEventListener(e, f) { (listeners['w:' + e] = listeners['w:' + e] || []).push(f) }, scrollTo() {}, matchMedia: () => ({ matches: false, addEventListener() {}, addListener() {} }), history: null, location: { reload() {}, search: '', hash: '', href: '' }, navigator: { language: lang || 'en', serviceWorker: undefined }, localStorage: { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = v }, removeItem: k => { delete store[k] } }, sessionStorage: { getItem: k => sess[k] ?? null, setItem: (k, v) => { sess[k] = v }, removeItem: k => { delete sess[k] } }, scrollY: 0, scrollBy() {}, innerWidth: 400, innerHeight: 800, setTimeout: (f, ms) => { if (!ms) Promise.resolve().then(f); return 0 }, clearTimeout() {}, setInterval: () => 0, clearInterval() {}, requestAnimationFrame: () => 0 };
  win.history = { get state() { return hist[hi].state }, pushState(s) { hist.length = hi + 1; hist.push({ state: JSON.parse(JSON.stringify(s)) }); hi++ }, replaceState(s) { hist[hi] = { state: JSON.parse(JSON.stringify(s)) } }, back() {}, go() {} };
  const con = { log() {}, warn() {}, error: (...a) => cerr.push(a) };
  const ctx = vm.createContext(Object.assign({ document: doc, window: win, console: con, Date, Math, JSON, Intl, Promise, URL, Blob: function () {}, MutationObserver: function () { this.observe = () => {} }, IntersectionObserver: function () { this.observe = () => {} }, Notification: undefined, fetch: () => Promise.resolve({}), alert() {}, confirm: () => true, prompt: () => '', screen: {}, getComputedStyle: () => ({ getPropertyValue: () => '' }), CSS: { supports: () => false }, performance: { now: () => 0 }, structuredClone }, win));
  ctx.self = ctx;
  const probe = '\n;globalThis.__t={S:()=>S,render,go,goSection,goSub,setLang:l=>{LANG=l;applyLang()},ts,get mw(){return mw},get SH(){return SH},get sheet(){const P=SH&&SHP[SH.id];if(!P)return"";const r=P.render(SH.view,SH);return r.title+r.body+(typeof r.foot=="string"?r.foot:shBtns(r.foot))},thLbl,thSync,streakLabel,habitStreaks,normState,obProj,obChart,get fsOpen(){return fsOpen}};';
  try { vm.runInContext(js + probe, ctx, { filename: 'index.html' }) } catch (e) { errs.push(e) }
  const click = (a, o = {}) => { const bt = { dataset: Object.assign({ a }, o), classList: { contains: () => false }, id: '' }; bt.closest = () => bt; bt.parentNode = { querySelector: () => null, querySelectorAll: () => [] }; const ev = { target: { closest: s => (s == 'button' || s == '[data-a="' + a + '"]' ? bt : null), classList: { contains: () => false } }, preventDefault() {}, composedPath: () => [] }; for (const f of listeners.click || []) { try { f(ev) } catch (e) { errs.push(e) } } };
  return { T: ctx.__t, errs, cerr, store, reg, click, main: () => reg.main.innerHTML };
}
const pad = x => String(x).padStart(2, '0');
const key = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const TK = key(new Date());
const day = k => { const d = new Date(TK + 'T00:00'); d.setDate(d.getDate() + k); return key(d) };
const base = o => Object.assign({ p: { sex: 'm', w: 80, wu: 'kg', h: 180, hu: 'cm', age: 30, act: 1.55, goal: 'cut', pct: -10, kcal: 0, mode: 'pct', name: 'Ana' }, mods: { health: true, finance: true, planner: true }, sec: 'health', done: true, nid: 100, fs: { skip: true } }, o);
const ok = b => { assert.equal(b.errs.length, 0, b.errs[0] && b.errs[0].stack); assert.equal(b.cerr.length, 0, b.cerr[0] && String(b.cerr[0][1] && b.cerr[0][1].stack || b.cerr[0])); };
const FOOD = { id: 1, name: 'Rice', cat: '', b: 'g', k: 130, p: 3, c: 28, f: 0.3 };

for (const lang of ['en', 'es']) {
  const L = (en, es) => lang == 'es' ? es : en, es = lang == 'es';
  t('habit streak chip (' + lang + '): no streak yet with best, 1-day singular, plural', () => {
    const b = boot(base({ sec: 'planner', subOf: { planner: 'habits' }, habits: [
      { id: 3, name: 'Run', icon: 'flame', created: 1, log: { [day(-5)]: true, [day(-4)]: true, [day(-3)]: true } },
      { id: 4, name: 'Read', icon: 'book', created: 2, log: { [TK]: true } },
      { id: 5, name: 'Walk', icon: 'walk', created: 3, log: { [TK]: true, [day(-1)]: true } }] }), lang); ok(b);
    if (es) b.T.setLang('es'); b.T.goSection('planner'); b.T.goSub('habits'); ok(b);
    const m = b.main();
    assert.ok(m.includes(L('No streak yet · best 3', 'Sin racha · mejor 3')), 'zero current');
    assert.ok(m.includes(L('1-day streak', 'Racha de 1 día')) && !m.includes(L('1-days', '1 días')), 'singular');
    assert.ok(m.includes(L('2-day streak', 'Racha de 2 días')), 'plural');
    assert.equal(b.T.streakLabel({ current: 0, best: 0 }, es), L('No streak yet', 'Sin racha'));
  });
  t('Stats with an empty week but older meals (' + lang + '): empty card, History card and Keep logging line, no 0% card', () => {
    const b = boot(base({ foods: [FOOD], log: { [day(-40)]: [{ i: 1, q: 200, m: 'Lunch' }] } }), lang); ok(b);
    if (es) b.T.setLang('es'); b.T.go('stats'); ok(b);
    const m = b.main();
    assert.ok(m.includes('Log a meal to see your week') && m.includes('<h3 class="sxt mb8">History</h3>') && m.includes('<div id="sc">'), 'History shown');
    const sc = b.reg.sc.innerHTML;
    assert.ok(!sc.includes('class="big pct"'), 'percent card hidden below 3 days');
    assert.match(sc, /<p class="mut m0 mb16 sckeep">Keep logging: [0-2] of 3 days<\/p>/);
    assert.ok(sc.includes('Daily goal heatmap'));
    if (es) assert.equal(b.T.ts('Keep logging: 1 of 3 days'), 'Sigue registrando: 1 de 3 días');
  });
  t('Stats with no meals at all (' + lang + '): no History card', () => {
    const b = boot(base({}), lang); ok(b); if (es) b.T.setLang('es'); b.T.go('stats'); ok(b);
    assert.ok(b.main().includes('Log a meal to see your week') && b.main().includes('<div id="sc" hidden>') && !b.main().includes('>History</h3>'));
  });
  t('Stats with 3 logged days this month (' + lang + '): the percent card is back', () => {
    const lg = {}; for (let i = 0; i < 3; i++) lg[day(-i)] = [{ i: 1, q: 1500, m: 'Lunch' }];
    const b = boot(base({ foods: [FOOD], log: lg }), lang); ok(b); if (es) b.T.setLang('es'); b.T.go('stats'); ok(b);
    const sc = b.reg.sc.innerHTML, logged = (sc.match(/class="hc l[1-3]"/g) || []).length;
    if (logged >= 3) assert.ok(sc.includes('class="big pct"') && !sc.includes('sckeep')); else assert.ok(sc.includes('sckeep'), 'a month boundary split the days');
    assert.ok(b.main().includes('class="card cpd"'));
  });
  t('measurements wizard (' + lang + '): date only on step 1, n of 8 with a bar, hint, Done from step 2 saves what was entered', () => {
    const b = boot(base({}), lang); ok(b); if (es) b.T.setLang('es'); b.T.go('tracking');
    b.click('trk', { v: 'body' }); b.click('mnew'); ok(b);
    let m = b.T.sheet;
    assert.ok(m.includes(L('>1 of 8<', '>1 de 8<')) && m.includes('<div class="mwpb" aria-hidden="true"><i style="width:13%"></i></div>'));
    assert.ok(m.includes('id="mdt"') && m.includes('<p class="mut mwh">Fullest part, under the armpits</p>') && !m.includes('data-a="mwdn"'), 'step 1: date, hint, no Done');
    assert.ok(m.includes('class="btn t mwq" data-a="mwx">Cancel<') && m.includes('class="btn s" data-a="mws">Skip area<'));
    b.reg.mdt.value = TK; b.reg.mv.value = '100'; b.click('mwn'); ok(b);
    m = b.T.sheet; assert.equal(b.T.mw.i, 1);
    assert.ok(m.includes(L('>2 of 8<', '>2 de 8<')) && !m.includes('id="mdt"') && m.includes('data-a="mwdn">Done<') && m.includes('width:25%'), 'step 2: no date row, Done shown');
    b.reg.mv.value = '35.5'; b.click('mwdn'); ok(b);
    assert.equal(b.T.mw, null, 'closed');
    assert.equal(JSON.stringify(b.T.S().ms[TK]), JSON.stringify({ chest: 100, ra: 35.5 }));
    assert.equal(b.reg.toast.textContent, 'Measurements saved');
    if (es) { assert.equal(b.T.ts('Fullest part, under the armpits'), 'Parte más ancha, bajo las axilas'); assert.equal(b.T.ts('Done'), 'Listo'); }
  });
  t('measurements wizard (' + lang + '): Done with an invalid value keeps the dialog open and saves nothing', () => {
    const b = boot(base({}), lang); ok(b); if (es) b.T.setLang('es'); b.T.go('tracking'); b.click('trk', { v: 'body' }); b.click('mnew');
    b.reg.mdt.value = TK; b.click('mws'); b.reg.mv.value = '0'; b.click('mwdn'); ok(b);
    assert.equal(b.T.mw.i, 1); assert.ok(b.reg['mv-err'].textContent.length > 0); assert.equal(JSON.stringify(b.T.S().ms), '{}');
  });
  t('measurements wizard (' + lang + '): the last area shows Save and no Done', () => {
    const b = boot(base({}), lang); ok(b); if (es) b.T.setLang('es'); b.T.go('tracking'); b.click('trk', { v: 'body' }); b.click('mnew');
    b.reg.mdt.value = TK; for (let i = 0; i < 7; i++) b.click('mws');
    assert.equal(b.T.mw.i, 7); assert.ok(b.T.sheet.includes('data-a="mwn">Save<') && !b.T.sheet.includes('data-a="mwdn"') && b.T.sheet.includes('width:100%'));
  });
  t('theme button (' + lang + '): one accessible name that says the action, no aria-pressed', () => {
    const b = boot(base({}), lang); ok(b); if (es) b.T.setLang('es');
    assert.equal(b.T.thLbl(false), L('Switch to dark theme', 'Cambiar a tema oscuro'));
    assert.equal(b.T.thLbl(true), L('Switch to light theme', 'Cambiar a tema claro'));
    const f = js.slice(js.indexOf('function thSync('), js.indexOf('function thToggle('));
    assert.ok(f.includes("b.setAttribute('aria-label',thLbl(d))") && f.includes("b.removeAttribute('aria-pressed')") && !f.includes("setAttribute('aria-pressed'"));
  });
  t('Getting started (' + lang + '): collapsed by default, expanded state saved and kept after a reload', () => {
    const st = base({ fs: { steps: ['meal', 'weight', 'routine'], dismissed: false, done: false, seen: TK } });
    const b = boot(st, lang); ok(b); if (es) b.T.setLang('es'); b.T.go('today'); ok(b);
    assert.ok(b.main().includes('class="card fs shut"') && b.main().includes('aria-expanded="false"'), 'default collapsed');
    b.click('fsxp'); ok(b);
    assert.equal(b.T.S().fsx, true); assert.equal(JSON.parse(b.store.forma1).fsx, true, 'saved');
    assert.ok(b.main().includes('class="card fs open"'));
    const r = boot(null, lang, b.store); ok(r); r.T.go('today');
    assert.equal(r.T.fsOpen, true); assert.ok(r.main().includes('class="card fs open"') && r.main().includes('aria-expanded="true"'), 'survives reload');
    r.click('fsxp'); assert.equal(JSON.parse(r.store.forma1).fsx, false);
    const r2 = boot(null, lang, r.store); r2.T.go('today'); assert.ok(r2.main().includes('class="card fs shut"'), 'collapsed survives reload');
  });
  t('projection chart (' + lang + '): three muted gridlines, labels 8px above the points, start left and end right aligned', () => {
    const b = boot(base({}), lang); ok(b);
    const j = b.T.obProj({ kg: 76, target: 2000, tdee: 2500 }, { wu: 'kg' }), svg = b.T.obChart(j, es);
    assert.equal((svg.match(/<line class="ob-gr"/g) || []).length, 3);
    const c = [...svg.matchAll(/<circle class="ob-dt" cx="(\d+)" cy="([\d.]+)"/g)].map(m => [+m[1], +m[2]]);
    const tx = [...svg.matchAll(/<text class="ob-tx" x="(\d+)" y="([\d.]+)" text-anchor="(\w+)">([^<]+)</g)];
    assert.equal(tx.length, 2);
    assert.equal(+tx[0][1], c[0][0]); assert.ok(Math.abs(+tx[0][2] - (c[0][1] - 8)) < 0.01); assert.equal(tx[0][3], 'start');
    assert.equal(+tx[1][1], c[1][0]); assert.ok(Math.abs(+tx[1][2] - (c[1][1] - 8)) < 0.01); assert.equal(tx[1][3], 'end');
    assert.ok(tx[0][4].startsWith(L('76', '76')) && tx[0][4].endsWith(' kg'));
    assert.equal(V(winner([HTML(), BODY, el('svg', ['ob-ch']), el('line', ['ob-gr'])]), 'stroke'), 'var(--line)', 'gridlines muted');
  });
}
t('normState keeps the Getting started flag as a strict boolean', () => {
  const b = boot(base({}), 'en');
  const s1 = { fsx: 'true' }; b.T.normState(s1); assert.equal(s1.fsx, true);
  const s2 = { fsx: 0 }; b.T.normState(s2); assert.equal(s2.fsx, false);
  const s3 = {}; b.T.normState(s3); assert.ok(!('fsx' in s3), 'not added when absent');
});
t('onboarding rows markup: hollow ring slot and check share the .ob-tk span', () => {
  assert.ok(js.includes('<li class="ob-rw${i<obN?\' on\':\'\'}"><span class="ob-tk" aria-hidden="true">${ic(\'check\')}</span><span class="ob-rk">${k}</span><b>${esc(v)}</b></li>'));
});
console.log(`PASS tanda7-polish (${n} tests)`);
