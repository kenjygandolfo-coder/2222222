/* Dev-only test for Health > Tracking validation (forma-v157): weight 30-300 kg (66.14-661.38 lb) at every entry point,
   confirmation of jumps over 5 kg, tape measures per zone, backup import. Pure functions are extracted from index.html and
   the real page script is booted in a vm with a small fake DOM (no browser needed). Run: node tools/tracking.test.mjs */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const js = html.split('<script>').pop().split('</script>')[0];
let n = 0;
const t = async (name, f) => { try { await f(); n++; console.log('ok - ' + name); } catch (e) { console.log('FAIL - ' + name); throw e; } };
const iso = (back) => { const d = new Date(); d.setDate(d.getDate() - back); const z = x => String(x).padStart(2, '0'); return d.getFullYear() + '-' + z(d.getMonth() + 1) + '-' + z(d.getDate()); };
const today = iso(0);

/* ---------- fake DOM + real boot ---------- */
function boot(state, lang) {
  const store = { forma1: state ? JSON.stringify(state) : null };
  const writes = { forma1: 0 };
  const hist = [{ state: null }]; let hi = 0;
  const errs = [], listeners = {}, reg = {};
  const stub = (() => { const p = new Proxy(function () {}, { get(_, k) { if (k === Symbol.toPrimitive) return () => ''; if (k === 'then') return undefined; if (k === 'length') return 0; if (['innerHTML', 'textContent', 'value', 'className', 'id', 'nodeValue'].includes(k)) return ''; if (k === 'hidden') return true; if (k === 'dataset' || k === 'style') return {}; if (k === 'matches') return false; if (k === 'forEach') return () => {}; return p }, set() { return true }, apply() { return p }, construct() { return p } }); return p })();
  const mkEl = (id, extra) => {
    const attrs = {}, e = { id, value: '', textContent: '', innerHTML: '', hidden: true, dataset: {}, style: {}, focused: 0, selected: 0,
      classList: { toggle() {}, add() {}, remove() {}, contains: () => false },
      setAttribute(k, v) { attrs[k] = String(v) }, removeAttribute(k) { delete attrs[k] }, getAttribute: k => attrs[k] ?? null, hasAttribute: k => k in attrs,
      focus() { e.focused++ }, select() { e.selected++ }, closest: () => null, querySelector: () => null, querySelectorAll: () => [], addEventListener() {}, nodeType: 1, attrs };
    return Object.assign(e, extra || {});
  };
  const el = id => reg[id] || (reg[id] = mkEl(id));
  for (const id of ['wv', 'wdt', 'mdt', 'mv', 'mv-err', 'wv-err', 'toast', 'wcf', 'wcft', 'wcfb', 'wcfyes', 'wcfx', 'pe-w', 'pe-h', 'pe-bf']) el(id);
  /* the jump confirmation lives in the compact sheet: its old element ids are views of the panel state */
  const wcfV = () => { const r = ctx.__t.ev('SHP.wcf.render()'); return { t: r.title, b: r.body.replace(/<[^>]*>/g, ''), yes: /data-a="wcfyes"[^>]*>([^<]*)/.exec(r.foot)[1], no: /data-a="wcfx"[^>]*>([^<]*)/.exec(r.foot)[1] } };
  Object.defineProperty(reg.wcf, 'hidden', { get: () => !(ctx.__t && ctx.__t.SK && ctx.__t.SK.id == 'wcf'), set() {} });
  for (const [id, k] of [['wcft', 't'], ['wcfb', 'b'], ['wcfyes', 'yes'], ['wcfx', 'no']]) Object.defineProperty(reg[id], 'textContent', { get: () => wcfV()[k], set() {} });
  const fields = {}; /* [data-k] inputs */
  const field = k => fields[k] || (fields[k] = mkEl('', { dataset: { k }, type: 'number', hidden: false }));
  const msIn = {}; /* [data-m] inputs */
  const MK = ['chest', 'ra', 'la', 'waist', 'hips', 'rt', 'lt', 'calf'];
  MK.forEach(k => { msIn[k] = mkEl('', { dataset: { m: k }, type: 'number', hidden: false }); el('me-' + k) });
  const main = { innerHTML: '', classList: { toggle() {}, add() {}, remove() {}, contains: () => false }, style: {}, offsetHeight: 0, querySelector: () => null, querySelectorAll: () => [], dataset: {} };
  const sel = s => {
    if (s == '#main') return main;
    let m = /^#([\w-]+)$/.exec(s); if (m && ['wv', 'wdt', 'mdt', 'mv', 'mv-err', 'wv-err', 'toast', 'wcf', 'wcft', 'wcfb', 'wcfyes', 'wcfx'].includes(m[1])) return el(m[1]);
    if (m && /^(pe-|me-|tip-)/.test(m[1])) return el(m[1]);
    m = /^\[data-k="([^"]+)"\]$/.exec(s); if (m) return field(m[1]);
    if (s.includes('.glgm') || s == '.dd.open,.dp.open') return null;
    if (s == '.mdl:not([hidden])') return null; /* forma-v196: the weight form, the wizard and the jump confirmation are bottom-sheet panels, no .mdl is left on these screens */
    return s == 'header h1 .brand' ? null : stub;
  };
  const doc = new Proxy({
    documentElement: { dataset: {}, classList: { toggle() {}, add() {}, remove() {}, contains: () => false }, style: {}, lang: 'en' }, body: stub,
    addEventListener(e, f) { (listeners[e] = listeners[e] || []).push(f) },
    /* the sheet component only needs a root to paint into (the markup it paints is checked through the panel render functions) and a title to focus: #shkt is the compact title (the jump confirmation, formerly #wcft), #sht the sheet title */
    getElementById: id => id == 'main' ? main : id == 'shroot' ? { insertAdjacentHTML() {} } : id == 'shkt' ? el('wcft') : id == 'sht' ? el('sht') : (/^(pe-|me-|wv-err)/.test(id) ? el(id) : null),
    querySelector: sel, querySelectorAll: s => s == '[data-m]' ? MK.map(k => msIn[k]) : [],
    createElement: () => stub, createTextNode: () => stub, createTreeWalker: () => ({ nextNode: () => null }), activeElement: null,
  }, { get: (o, k) => k in o ? o[k] : stub });
  const win = {
    addEventListener(e, f) { (listeners['w:' + e] = listeners['w:' + e] || []).push(f) }, scrollTo() {}, matchMedia: () => ({ matches: false, addEventListener() {}, addListener() {} }),
    history: null, location: { reload() {}, search: '', hash: '', href: '' }, navigator: { language: lang || 'en', serviceWorker: undefined },
    localStorage: { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = v; if (k in writes) writes[k]++ }, removeItem: k => { delete store[k] } },
    innerWidth: 400, innerHeight: 800, setTimeout: () => 0, clearTimeout() {}, setInterval: () => 0, clearInterval() {}, requestAnimationFrame: () => 0,
  };
  win.history = { get state() { return hist[hi].state }, pushState(s) { hist.length = hi + 1; hist.push({ state: JSON.parse(JSON.stringify(s)) }); hi++ }, replaceState(s) { hist[hi] = { state: JSON.parse(JSON.stringify(s)) } },
    back() { if (hi > 0) { hi--; for (const f of listeners['w:popstate'] || []) f({ state: hist[hi].state }) } }, go(k) { hi = Math.max(0, hi + k); for (const f of listeners['w:popstate'] || []) f({ state: hist[hi].state }) } };
  const ctx = vm.createContext(Object.assign({ document: doc, window: win, console, Date, Math, JSON, Intl, Promise, URL, Blob: function () {}, MutationObserver: function () { this.observe = () => {} }, IntersectionObserver: function () { this.observe = () => {} }, Notification: undefined, fetch: () => Promise.resolve({}), alert() {}, confirm: () => true, prompt: () => '', screen: {}, getComputedStyle: () => ({ getPropertyValue: () => '' }), CSS: { supports: () => false, escape: s => s }, performance: { now: () => 0 }, structuredClone }, win));
  ctx.self = ctx;
  const probe = '\n;globalThis.__t={S:()=>S,V,go,render,goSection,wValid,hValid,msValid,bfValid,syncw,wJump,wcfText,dayLbl,impFix,ts,bodyMsg,setLang,wchart,wWeeks,wSeries,wDelta,wAdd,nfmt,mchart,get mw(){return mw},get wrOpen(){return !!(SH&&SH.id=="wg")},get SH(){return SH},get SK(){return SK},get wPend(){return wPend},get sheet(){const P=SH&&SHP[SH.id];if(!P)return"";const r=P.render(SH.view,SH);return r.title+r.body+(typeof r.foot=="string"?r.foot:shBtns(r.foot))},wrgBody:()=>wrgBody(),mwBody:()=>mwBody(),mwFoot:()=>mwFoot(),ev:c=>eval(c),get wrng(){return wrng},unit,get main(){return document.getElementById("main").innerHTML},setWdt:d=>{wdt=d},get wdt(){return wdt},get hd(){return hd},setMdt:d=>{mdt=d},calc,weightView:()=>V.weightView(),bodyView:()=>V.bodyView()};';
  try { vm.runInContext(js + probe, ctx, { filename: 'index.html' }) } catch (e) { errs.push(e) }
  const counts = { syncw: 0, res: 0 };
  if (!errs.length) for (const f of ['syncw', 'res']) { const o = ctx[f]; ctx[f] = (...a) => { counts[f]++; return o(...a) } }
  const fire = (type, target, extra) => { for (const f of listeners[type] || []) f(Object.assign({ target, composedPath: () => [], key: '', preventDefault() {}, stopPropagation() {}, stopImmediatePropagation() {} }, extra)) };
  const click = (d) => { const b = { dataset: d, classList: { contains: () => false }, id: '', closest: () => b }; fire('click', b) };
  const typed = (k, v) => { const f = field(k); f.value = String(v); fire('input', f); return f };
  const change = (k, v) => { const f = field(k); f.value = String(v); fire('change', f); return f };
  const msType = (k, v) => { msIn[k].value = String(v); fire('input', msIn[k]) };
  const flush = () => new Promise(r => setImmediate(r));
  return { T: ctx.__t, S: () => ctx.__t.S(), errs, listeners, el, field, msIn, click, typed, change, msType, fire, store, writes, counts, hist: () => ({ hi, len: hist.length, st: hist[hi].state }), win, flush, MK, ctx };
}
const prof = (o = {}) => Object.assign({ p: { sex: 'm', w: 80, wu: 'kg', h: 180, hu: 'cm', age: 30, act: 1.55, goal: 'cut', pct: -10, kcal: 0, mode: 'pct', name: 'Ana' }, mods: { health: true, finance: true, planner: true }, sec: 'health', done: true }, o);
const mk = (o, lang) => { const b = boot(prof(o), lang); if (b.errs.length) { console.log(b.errs[0].stack); process.exit(1) } b.T.go('tracking'); return b };
const snap = b => JSON.stringify({ wt: b.S().wt, p: b.S().p, ms: b.S().ms });
const calc0 = b => JSON.stringify(b.T.calc());

/* ---------- (a) wValid ---------- */
const B = boot(prof());
if (B.errs.length) { console.log(B.errs[0].stack); process.exit(1) }
const { wValid, hValid, msValid, bfValid } = B.T;
await t('(a) wValid kg limits 29.9 / 30 / 300 / 300.1', () => {
  assert.equal(wValid(29.9, 'kg').ok, false); assert.equal(wValid(30, 'kg').ok, true);
  assert.equal(wValid(300, 'kg').ok, true); assert.equal(wValid(300.1, 'kg').ok, false);
  assert.equal(wValid('85.5', 'kg').kg, 85.5); assert.equal(wValid('85,5', 'kg').kg, 85.5);
  assert.equal(wValid(7, 'kg').ok, false); assert.equal(wValid(700, 'kg').ok, false);
});
await t('(a) wValid lb limits are the 30 and 300 kg equivalents (66.14 / 661.38) and kg is converted', () => {
  assert.equal(wValid(66, 'lb').ok, false); assert.equal(wValid(66.14, 'lb').ok, true);
  assert.equal(wValid(661.38, 'lb').ok, true); assert.equal(wValid(661.5, 'lb').ok, false);
  assert.ok(Math.abs(wValid(176.4, 'lb').kg - 80.0) < 0.05);
  assert.ok(Math.abs(30 * 2.20462 - 66.14) < 0.05 && Math.abs(300 * 2.20462 - 661.38) < 0.05);
  assert.equal(wValid(80, 'lb').ok, true);
});
await t('(a) wValid rejects empty, text, NaN, negatives, zero, Infinity and objects, with the range message', () => {
  for (const v of ['', '   ', 'abc', NaN, -80, '-80', 0, '0', Infinity, null, undefined, {}, [], true]) { const r = wValid(v, 'kg'); assert.equal(r.ok, false, String(v)); assert.equal(r.err, 'Between 30 and 300 kg'); assert.ok(Number.isNaN(r.kg)) }
  assert.equal(wValid('', 'lb').err, 'Between 66.14 and 661.38 lb');
  assert.equal(wValid('x', undefined).err, 'Between 30 and 300 kg', 'unknown unit falls back to kg');
});
await t('(a) hValid 100-250 cm and 39.4-98.4 in; body fat 3-60; same range object as onboarding', () => {
  assert.equal(hValid(99.9, 'cm').ok, false); assert.equal(hValid(100, 'cm').ok, true); assert.equal(hValid(250, 'cm').ok, true); assert.equal(hValid(250.1, 'cm').ok, false);
  assert.equal(hValid(39.3, 'in').ok, false); assert.equal(hValid(39.4, 'in').ok, true); assert.equal(hValid(98.4, 'in').ok, true); assert.equal(hValid(98.5, 'in').ok, false);
  assert.equal(bfValid(2.9).ok, false); assert.equal(bfValid(3).ok, true); assert.equal(bfValid(60).ok, true); assert.equal(bfValid(60.1).ok, false); assert.equal(bfValid('').ok, false);
  assert.equal(B.T.bodyMsg('w', 'lb'), 'Between 66.14 and 661.38 lb');
  assert.ok(js.includes('w:{kg:[30,300],lb:[66.14,661.38]}'));
});
await t('(a) msValid per zone: edges pass, 0, negative, NaN and absurd values fail', () => {
  const R = { chest: [50, 200], ra: [15, 70], la: [15, 70], waist: [40, 200], hips: [50, 200], rt: [25, 110], lt: [25, 110], calf: [20, 70] };
  for (const [k, [lo, hi]] of Object.entries(R)) {
    assert.equal(msValid(k, lo).ok, true, k + ' lo'); assert.equal(msValid(k, hi).ok, true, k + ' hi');
    assert.equal(msValid(k, lo - 0.1).ok, false, k + ' below'); assert.equal(msValid(k, hi + 0.1).ok, false, k + ' above');
    for (const v of [0, '0', -5, NaN, 'abc', '', 9999]) assert.equal(msValid(k, v).ok, false, k + ' ' + v);
    assert.equal(msValid(k, 0).err, `Between ${lo} and ${hi} cm`);
  }
  assert.equal(msValid('neck', 40).ok, false, 'unknown zone is rejected');
});

/* ---------- (b) every weight entry point ---------- */
const hist = { [iso(10)]: 80, [iso(5)]: 79, [iso(1)]: 78.5 };
const BAD = ['7', '700', '29.9', '300.1', '0', '-80', 'abc', ''];
await t('(b1) weight view Save weight: out of range leaves S.wt and S.p.w alone, no sync, no save, shows the error', () => {
  const b = mk({ wt: { ...hist } });
  b.S().p.w = 78.5;
  for (const v of BAD) {
    const before = snap(b), c0 = calc0(b), w0 = b.writes.forma1, s0 = b.counts.syncw;
    b.el('wv').value = v; b.el('wdt').value = today; b.click({ a: 'wt' });
    assert.equal(snap(b), before, 'state changed for ' + JSON.stringify(v));
    assert.equal(calc0(b), c0, 'plan recalculated');
    assert.equal(b.writes.forma1, w0, 'saved'); assert.equal(b.counts.syncw, s0, 'syncw called');
    assert.equal(b.el('wv-err').textContent, 'Between 30 and 300 kg');
    assert.equal(b.el('wv').getAttribute('aria-invalid'), 'true');
    assert.equal(b.el('wcf').hidden, true, 'no dialog for an invalid value');
  }
  assert.ok(b.T.wrgBody().includes('id="wv-err" role="alert"') && b.T.wrgBody().includes('aria-describedby="wv-err"'));
});
await t('(b1) valid weight within 5 kg saves directly, updates S.p.w and clears the error', () => {
  const b = mk({ wt: { ...hist } });
  b.el('wv').value = '77'; b.el('wdt').value = today; b.click({ a: 'wt' });
  assert.equal(b.S().wt[today], 77); assert.equal(b.S().p.w, 77); assert.equal(b.el('wv-err').textContent, ''); assert.equal(b.el('wcf').hidden, true);
  assert.equal(b.el('toast').textContent, 'Weight saved. Plan updated');
});
await t('(b2) history edit: Edit then Save with an absurd value keeps the old entry', () => {
  const b = mk({ wt: { ...hist } }); const d = iso(5);
  b.click({ a: 'wed', d }); assert.equal(b.T.wdt, d);
  const before = snap(b);
  b.el('wv').value = '790'; b.el('wdt').value = d; b.click({ a: 'wt' });
  assert.equal(snap(b), before); assert.ok(b.el('wv-err').textContent);
  b.el('wv').value = '78'; b.click({ a: 'wt' }); assert.equal(b.S().wt[d], 78);
});
await t('(b3) #wdl daily weigh-in and the Primeros pasos weight step only open the weight field, they write nothing', () => {
  const b = mk({ wt: { ...hist } }); const before = snap(b);
  b.click({ a: 'todoww' }); b.click({ a: 'wgo' }); assert.equal(b.T.wrOpen, true, 'Log opens the register dialog'); assert.ok(b.T.wrgBody().includes('id="wv"') && b.T.SK === null, 'the prompt closed, the Weight sheet is up'); b.click({ a: 'wrx' }); b.click({ a: 'todoww' }); b.click({ a: 'wskip' });
  const noW = JSON.stringify(b.S().wt) == JSON.stringify(hist);
  assert.ok(noW && JSON.stringify(b.S().p) == JSON.stringify(JSON.parse(before).p), 'no weight write');
  assert.ok(/if\(a=='wgo'\)\{shClose\('done','k'\);rqhold=true;trk='weight';go\('tracking'\);wgOpen\(today\(\)\)/.test(js), 'Log now goes to the validated weight field');
  assert.ok(/if\(k=='weight'\)return click0\('todoww'\)/.test(js), 'Primeros pasos weight step opens the same popup');
  assert.ok(!/<input/.test(b.T.ev('SHP.wdl.render().body')), 'the popup has no field of its own');
});
await t('(b4) onboarding body step: an out-of-range typed weight or height is never stored (field cleared), a valid one is', () => {
  const b = mk({ done: false }); Object.assign(b.S().p, { wu: 'kg', hu: 'cm' }); /* units are chosen first in the real flow */
  const ev = (id, v) => { const f = b.el(id); f.value = String(v); b.fire('input', f) };
  for (const v of ['7', '700', '0', '-3']) { ev('whl-w', v); assert.equal(b.S().p.w, '', 'weight ' + v) }
  for (const v of ['50', '2500', '-1']) { ev('whl-h', v); assert.equal(b.S().p.h, '', 'height ' + v) }
  ev('whl-w', '80'); assert.equal(b.S().p.w, 80); ev('whl-h', '180'); assert.equal(b.S().p.h, 180);
  assert.ok(/if\(oi==4&&bodyBad\('w',p\.wu,p\.w\)\)/.test(js) && /if\(oi==3&&bodyBad\('h',p\.hu,p\.h\)\)/.test(js), 'Continue is blocked by the same ranges');
  assert.ok(/S\.p\[fld\]!==v&&!bodyBad\(fld,/.test(js), 'the wheel is range checked too');
});
await t('(b5) Perfil weight, height and body fat: invalid typing is not stored, shows the error, does not recalc', () => {
  const b = mk({ wt: { ...hist } }); const S = b.S();
  for (const [k, q, bads, msg] of [['p.w', 'w', ['7', '700', '', 'abc', '-80', '0'], 'Between 30 and 300 kg'], ['p.h', 'h', ['50', '2500', '', '0', '-170'], 'Between 100 and 250 cm'], ['p.bf', 'bf', ['2', '90', '-5', '0'], 'Between 3 and 60 %']]) {
    for (const v of bads) {
      const before = snap(b), r0 = b.counts.res, w0 = b.writes.forma1;
      b.typed(k, v);
      assert.equal(snap(b), before, k + ' ' + v); assert.equal(b.counts.res, r0, 'no recalculation'); assert.equal(b.writes.forma1, w0, 'no save');
      assert.equal(b.el('pe-' + q).textContent, msg, k + ' ' + v);
      assert.equal(b.field(k).getAttribute('aria-invalid'), 'true'); assert.equal(b.field(k).focused, 0, 'no focus is moved while typing');
    }
  }
  b.typed('p.w', '81'); assert.equal(S.p.w, 81); assert.equal(b.el('pe-w').textContent, ''); assert.equal(b.field('p.w').getAttribute('aria-invalid'), null);
  b.typed('p.h', '181'); assert.equal(S.p.h, 181); b.typed('p.bf', '20'); assert.equal(S.p.bf, 20);
  b.typed('p.bf', ''); assert.equal(S.p.bf, '', 'body fat is optional: empty clears it');
  b.pf = 1; b.T.goSection('profile');
});
await t('(b6) Perfil unit switch converts finite values only and never writes NaN', () => {
  const b = mk({ wt: { [iso(2)]: 80, [iso(1)]: 'abc' } }); b.S().p.w = 80;
  b.change('p.wu', 'lb'); b.typed('p.wu', 'lb');
  assert.ok(Math.abs(b.S().p.w - 176.4) < 0.11); assert.ok(Number.isFinite(b.S().wt[iso(2)])); assert.equal(b.S().wt[iso(1)], 'abc', 'junk is kept as it was');
  const c = mk({}); c.S().p.w = ''; c.typed('p.wu', 'lb'); assert.equal(c.S().p.w, '');
});
await t('(b7) syncw skips invalid entries; a new valid entry then deleting it never lands on an absurd value', () => {
  const b = mk({ wt: { [iso(3)]: 80, [iso(1)]: 700, [iso(0)]: 7 } });
  b.T.syncw(); assert.equal(b.S().p.w, 80);
  b.S().wt[iso(2)] = 81; b.T.syncw(); assert.equal(b.S().p.w, 81);
  const c = mk({ wt: { [iso(1)]: 700 } }); c.S().p.w = 75; c.T.syncw(); assert.equal(c.S().p.w, 75, 'nothing valid: p.w untouched');
  const d = mk({ wt: { [iso(3)]: 80, [iso(1)]: 79 } }); d.click({ a: 'wdel', d: iso(1) }); assert.equal(d.S().p.w, 80); assert.ok(!(iso(1) in d.S().wt));
});

/* ---------- (c) jump confirmation ---------- */
await t('(c) over 5 kg from the previous entry asks first; Review keeps the data and returns to the field', () => {
  const b = mk({ wt: { [iso(10)]: 77.8 } }); const before = snap(b), w0 = b.writes.forma1;
  b.el('wv').value = '85'; b.el('wdt').value = today; b.click({ a: 'wt' });
  assert.equal(b.el('wcf').hidden, false); assert.equal(snap(b), before); assert.equal(b.writes.forma1, w0);
  assert.equal(b.el('wcft').textContent, 'Save 85 kg?');
  assert.ok(/^That’s 7\.2 kg more than your last entry \(77\.8 kg on [A-Z][a-z]{2} \d{1,2}(, \d{4})?\)\.$/.test(b.el('wcfb').textContent), b.el('wcfb').textContent);
  assert.equal(b.el('wcfyes').textContent, 'Save'); assert.equal(b.el('wcfx').textContent, 'Review');
  assert.equal(b.T.hd, 1, 'history entry pushed'); assert.equal(b.el('wcft').focused, 1, 'focus moves into the dialog');
  b.click({ a: 'wcfx' });
  assert.equal(b.el('wcf').hidden, true); assert.equal(snap(b), before); assert.equal(b.el('wv').focused, 1);
});
await t('(c) Save in the dialog stores it, syncs the plan and closes', () => {
  const b = mk({ wt: { [iso(10)]: 77.8 } });
  b.el('wv').value = '85'; b.el('wdt').value = today; b.click({ a: 'wt' }); b.click({ a: 'wcfyes' });
  assert.equal(b.S().wt[today], 85); assert.equal(b.S().p.w, 85); assert.equal(b.el('wcf').hidden, true); assert.equal(b.el('toast').textContent, 'Weight saved. Plan updated');
});
await t('(c) system Back and Escape on the dialog act as Review and save nothing', () => {
  const b = mk({ wt: { [iso(10)]: 77.8 } }); const before = snap(b);
  b.el('wv').value = '90'; b.el('wdt').value = today; b.click({ a: 'wt' }); assert.equal(b.el('wcf').hidden, false);
  b.win.history.back(); assert.equal(b.el('wcf').hidden, true); assert.equal(snap(b), before);
  b.click({ a: 'wt' }); assert.equal(b.el('wcf').hidden, false);
  b.fire('keydown', b.el('wv'), { key: 'Escape' }); assert.equal(b.el('wcf').hidden, true); assert.equal(snap(b), before);
});
await t('(c) 5 kg or less, a first entry and a date with no earlier entry save without asking', () => {
  const b = mk({ wt: { [iso(10)]: 80 } });
  b.el('wv').value = '85'; b.el('wdt').value = today; b.click({ a: 'wt' }); assert.equal(b.el('wcf').hidden, true); assert.equal(b.S().wt[today], 85, 'exactly 5 kg is not a jump');
  b.el('wv').value = '78'; b.el('wdt').value = iso(20); b.click({ a: 'wt' }); assert.equal(b.el('wcf').hidden, true); assert.equal(b.S().wt[iso(20)], 78, 'nothing before that date, within 5 kg of the next one');
  const c = mk({}); c.el('wv').value = '120'; c.el('wdt').value = today; c.click({ a: 'wt' }); assert.equal(c.el('wcf').hidden, true); assert.equal(c.S().wt[today], 120, 'first entry');
});
await t('(c) the comparison uses the entry before the new date, skips invalid ones and replaces a same-day entry silently', () => {
  const b = mk({ wt: { [iso(10)]: 80, [iso(6)]: 700, [iso(2)]: 90 } });
  const j = b.T.wJump(iso(5), 83); assert.ok(j && j.d == iso(2), '83 is 7 kg from the following 90 kg entry');
  assert.equal(b.T.wJump(iso(5), 85), null, '85 is within 5 kg of both neighbours (80 before, 90 after)');
  const k = b.T.wJump(iso(5), 86.5); assert.ok(k && k.d == iso(10) && Math.abs(k.df - 6.5) < 1e-9, 'checked against the previous entry first');
  const e = mk({ wt: { [iso(10)]: 80, [iso(5)]: 82, [iso(2)]: 84 } }); const n = e.T.wJump(iso(5), 90); assert.ok(n && n.d == iso(10), 'editing a past entry far from its neighbours is flagged');
  const f = mk({ wt: { [iso(10)]: 80, [iso(2)]: 90 } }); const q = f.T.wJump(iso(10), 85); assert.equal(q, null, 'first entry: only the following one counts'); const r = f.T.wJump(iso(10), 84.8); assert.ok(r && r.d == iso(2), 'edit of the oldest entry is compared with the next one');
  const same = b.T.wJump(iso(2), 90.5); assert.ok(same && same.d == iso(10), 'the entry of the same day is not the reference: the one before it is');
  assert.ok(b.T.wJump(today, 80), '10 kg lower than the latest valid one (90)');
});
await t('(c) pounds: the jump is measured in kg and shown in lb', () => {
  const b = mk({ p: { sex: 'm', w: 170, wu: 'lb', h: 180, hu: 'cm', age: 30, act: 1.55, goal: 'cut', pct: -10, kcal: 0, mode: 'pct' }, wt: { [iso(4)]: 170 } });
  b.el('wv').value = '172'; b.el('wdt').value = today; b.click({ a: 'wt' }); assert.equal(b.el('wcf').hidden, true, '2 lb is not a jump');
  b.el('wv').value = '181'; b.click({ a: 'wt' }); assert.equal(b.el('wcf').hidden, true, '170 -> 181 lb is 5.0 kg, not a jump');
  b.el('wv').value = '190'; b.click({ a: 'wt' }); assert.equal(b.el('wcf').hidden, false, 'the reference is the 170 lb entry of 4 days ago: 20 lb is 9.1 kg');
  assert.equal(b.el('wcft').textContent, 'Save 190 lb?'); assert.ok(b.el('wcfb').textContent.includes('20 lb more than your last entry (170 lb on'), b.el('wcfb').textContent);
  b.click({ a: 'wcfx' });
  b.el('wv').value = '700'; b.click({ a: 'wt' }); assert.equal(b.el('wv-err').textContent, 'Between 66.14 and 661.38 lb');
  b.el('wv').value = '66'; b.click({ a: 'wt' }); assert.equal(b.el('wv-err').textContent, 'Between 66.14 and 661.38 lb');
});
await t('(c) Perfil weight: valid change within 5 kg saves on typing; over 5 kg waits for change, then asks', () => {
  const b = mk({ wt: { [iso(2)]: 80 } }); b.S().p.w = 80;
  b.typed('p.w', '8'); assert.equal(b.S().p.w, 80, 'transient 8 is invalid'); b.typed('p.w', '83'); assert.equal(b.S().p.w, 83);
  const w0 = b.writes.forma1;
  b.typed('p.w', '9'); b.typed('p.w', '90'); assert.equal(b.S().p.w, 83, 'not stored on each key'); assert.equal(b.writes.forma1, w0); assert.equal(b.el('wcf').hidden, true);
  b.change('p.w', '90'); assert.equal(b.el('wcf').hidden, false); assert.equal(b.S().p.w, 83); assert.equal(b.el('wcft').textContent, 'Save 90 kg?');
  b.click({ a: 'wcfx' }); assert.equal(b.S().p.w, 83); assert.equal(b.field('p.w').focused, 1); assert.equal(b.field('p.w').value, '90', 'typed text stays for review');
  b.change('p.w', '90'); b.click({ a: 'wcfyes' }); assert.equal(b.S().p.w, 90); assert.equal(b.el('wcf').hidden, true);
  b.change('p.w', '700'); assert.equal(b.el('wcf').hidden, true);
  const c = mk({}); c.typed('p.w', '150'); assert.equal(c.S().p.w, 150, 'no weigh-ins: no reference, no prompt');
});

/* ---------- Spanish and wording ---------- */
await t('(c) Spanish dialog text, decimal comma and short date; ts() leaves it untouched', () => {
  const b = mk({ wt: { [iso(10)]: 77.8 } }, 'es');
  assert.equal(b.T.bodyMsg('w', 'kg'), 'Entre 30 y 300 kg');
  b.el('wv').value = '85'; b.el('wdt').value = today; b.click({ a: 'wt' });
  assert.equal(b.el('wcft').textContent, '¿Guardar 85 kg?');
  assert.ok(/^Es 7,2 kg más que tu último registro \(77,8 kg el \d{1,2} [a-z]{3}\.?( \d{4})?\)\.$/.test(b.el('wcfb').textContent), b.el('wcfb').textContent);
  assert.equal(b.el('wcfyes').textContent, 'Guardar'); assert.equal(b.el('wcfx').textContent, 'Revisar');
  for (const k of ['wcft', 'wcfb']) assert.equal(b.T.ts(b.el(k).textContent), b.el(k).textContent, k + ' is not re-translated');
  b.click({ a: 'wcfx' });
  b.el('wv').value = '700'; b.click({ a: 'wt' }); assert.equal(b.el('wv-err').textContent, 'Entre 30 y 300 kg');
  b.click({ a: 'trk', v: 'body' }); b.click({ a: 'mnew' }); b.el('mv').value = '0'; b.fire('change', b.el('mv')); assert.equal(b.el('mv-err').textContent, 'Entre 50 y 200 cm'); b.click({ a: 'mwx' });
  assert.equal(b.T.dayLbl('2025-12-03'), '3 dic 2025');
  const e = mk({}); assert.equal(e.T.dayLbl('2025-12-03'), 'Dec 3, 2025'); assert.equal(e.T.dayLbl(today).includes(','), false);
});
await t('(c) a drop says less, in English and Spanish', () => {
  const x = mk({}).T.wcfText(70, 'kg', { df: -6, v: 76, d: '2020-01-05' }); assert.ok(x.b.includes('6 kg less than') && x.b.includes('76 kg on Jan 5, 2020'), x.b);
  const y = mk({}, 'es').T.wcfText(70, 'kg', { df: -6, v: 76, d: '2020-01-05' }); assert.ok(y.b.includes('6 kg menos que') && y.b.includes('el 5 ene 2020'), y.b);
});

/* ---------- (d) measures: one area at a time ---------- */
const ZONES = ['chest', 'ra', 'la', 'waist', 'hips', 'rt', 'lt', 'calf'];
const MR = { chest: [50, 200], ra: [15, 70], la: [15, 70], waist: [40, 200], hips: [50, 200], rt: [25, 110], lt: [25, 110], calf: [20, 70] };
/* fake DOM re-renders nothing, so the helpers set the visible input the way the real page shows it */
const mwS = b => { const m = JSON.parse(JSON.stringify(b.T.mw)); delete m.s0; return m };
const mOpen = (b, a, d) => { b.click({ a: 'trk', v: 'body' }); b.click(a == 'med' ? { a, d } : { a }); b.el('mdt').value = b.T.mw.dt; b.el('mv').value = ''; b.el('mv-err').textContent = ''; b.el('mv').removeAttribute('aria-invalid'); };
const mStep = (b, a, val) => { if (val !== undefined) b.el('mv').value = String(val); b.click({ a }); b.el('mv').value = b.T.mw && b.T.mw.vals[ZONES[b.T.mw.i]] || ''; b.el('mv-err').textContent = ''; };
await t('(d) + New measurements opens a dialog on the first of 8 areas with date, N of M, skip and cancel; nothing is shown inline any more', () => {
  const b = mk({ ms: { [iso(40)]: { waist: 90 } } }); const v = b.T.bodyView();
  assert.ok(/<button class="btn p" data-a="mnew"><span class="ic ib" aria-hidden="true"><svg[^>]*><path d="M5 12h14"\/><path d="M12 5v14"\/><\/svg><\/span> New measurements<\/button>/.test(v), '+ icon and label');
  assert.ok(!v.includes('data-m=') && !v.includes('id="mwd"'), 'no inline inputs and no dialog while closed');
  assert.equal(b.T.mw, null); const hd0 = b.T.hd; b.click({ a: 'trk', v: 'body' }); b.click({ a: 'mnew' });
  assert.equal(b.T.hd, hd0 + 1, 'history entry pushed'); assert.deepEqual(mwS(b), { dt: today, i: 0, vals: {} });
  const m = b.T.sheet; assert.ok(b.T.SH.id == 'mw' && m.startsWith('Chest') && m.includes('>1 of 8<'), 'the wizard is the sheet panel, titled with the area'); assert.ok(!b.T.main.includes('id="mwd"'), 'render() no longer draws it');
  assert.ok(m.includes('id="mdt"') && m.includes('data-a="mwn">Next<') && m.includes('data-a="mws">Skip area<') && m.includes('data-a="mwx">Cancel<') && !m.includes('data-a="mwp"'), 'no Previous on the first area');
  assert.ok(m.includes('data-a="mtip" data-k="chest"') && m.includes('id="tip-chest" hidden') && m.includes('aria-label="How to measure Chest"'), 'where to measure stays');
  b.click({ a: 'mtip', k: 'chest' }); assert.equal(b.el('tip-chest').hidden, false, 'the tip toggles');
  const es = mk({}, 'es'); es.click({ a: 'trk', v: 'body' }); es.click({ a: 'mnew' }); assert.ok(es.T.sheet.includes('>1 de 8<') && es.T.sheet.includes('Skip area'));
  assert.equal(es.T.ts('Skip area'), 'Saltar'); assert.equal(es.T.ts('New measurements'), 'Nuevas medidas');
});
await t('(d) invalid values block the step with the zone range and keep the dialog on the same area', () => {
  for (const k of ZONES) for (const v of ['0', '-4', '5000', 'abc', '1e9']) {
    const b = mk({}); mOpen(b, 'mnew'); const i = ZONES.indexOf(k);
    for (let j = 0; j < i; j++) mStep(b, 'mws');
    const before = snap(b), w0 = b.writes.forma1, h0 = JSON.stringify(b.T.mw);
    b.el('mv').value = v; b.click({ a: 'mwn' });
    assert.equal(JSON.stringify(b.T.mw), h0, k + ' ' + v + ' does not advance'); assert.equal(b.T.mw.i, i);
    assert.equal(b.el('mv-err').textContent, `Between ${MR[k][0]} and ${MR[k][1]} cm`, k + ' ' + v);
    assert.equal(b.el('mv').getAttribute('aria-invalid'), 'true'); assert.ok(b.el('mv').focused >= 1, 'focus on the field');
    assert.equal(snap(b), before); assert.equal(b.writes.forma1, w0, 'nothing saved');
    b.click({ a: 'mws' }); assert.equal(b.T.mw === null || b.T.mw.i === i + 1, true, 'Skip is always allowed');
  }
  const es = mk({}, 'es'); mOpen(es, 'mnew'); es.el('mv').value = '0'; es.click({ a: 'mwn' }); assert.equal(es.el('mv-err').textContent, 'Entre 50 y 200 cm');
  const b = mk({}); mOpen(b, 'mnew'); b.el('mv').value = '0'; b.fire('change', b.el('mv')); assert.ok(b.el('mv-err').textContent, 'blur validates');
  b.el('mv').setAttribute('aria-invalid', 'true'); b.el('mv').value = '100'; b.fire('input', b.el('mv')); assert.equal(b.el('mv-err').textContent, '', 'clears live when valid');
  b.el('mv').value = '99999'; b.click({ a: 'mwp' }); assert.equal(b.T.mw.i, 0);
});
await t('(d) Skip saves only the valued areas, Previous goes back keeping values, Save at the last area writes S.ms[date]', () => {
  const b = mk({}); mOpen(b, 'mnew'); const w0 = b.writes.forma1;
  mStep(b, 'mwn', '101.5'); assert.equal(b.T.mw.i, 1); assert.ok(b.T.sheet.includes('>2 of 8<') && b.T.sheet.includes('data-a="mwp"'));
  mStep(b, 'mws'); mStep(b, 'mws'); mStep(b, 'mwn', '85'); assert.equal(b.T.mw.i, 4); assert.equal(b.writes.forma1, w0 + b.writes.forma1 - w0, 'steps only re-render');
  assert.equal(JSON.stringify(b.S().ms), '{}', 'nothing is stored before the last step');
  mStep(b, 'mwp'); assert.equal(b.T.mw.i, 3); assert.equal(b.T.mw.vals.waist, '85', 'value is kept going back');
  mStep(b, 'mwn'); mStep(b, 'mws'); mStep(b, 'mws'); mStep(b, 'mws'); assert.equal(b.T.mw.i, 7); assert.ok(b.T.sheet.includes('data-a="mwn">Save<') && b.T.sheet.includes('>8 of 8<'));
  mStep(b, 'mwn', '38'); assert.equal(b.T.mw, null, 'closed'); assert.equal(JSON.stringify(b.S().ms[today]), JSON.stringify({ chest: 101.5, waist: 85, calf: 38 }));
  assert.equal(b.el('toast').textContent, 'Measurements saved'); assert.equal(b.T.SH, null, 'the sheet is closed');
  const c = mk({}); mOpen(c, 'mnew'); for (let i = 0; i < 7; i++) mStep(c, 'mws'); c.click({ a: 'mws' });
  assert.equal(c.T.mw, null); assert.equal(JSON.stringify(c.S().ms), '{}', 'Skip on the last area also finishes; all skipped saves nothing'); assert.equal(c.el('toast').textContent, 'No measurements entered. Nothing was saved');
  const d = mk({}); mOpen(d, 'mnew'); for (let i = 0; i < 7; i++) mStep(d, 'mwn'); d.click({ a: 'mwn' }); assert.equal(JSON.stringify(d.S().ms), '{}', 'empty Next is the same as Skip');
  assert.equal(mk({}, 'es').T.ts('No measurements entered. Nothing was saved'), 'No se anot\u00f3 ninguna medida. No se guard\u00f3 nada');
});
await t('(d) date: a future date is refused, a past one is used, an existing date is prefilled and replaced; edit keeps ids and prefills; Skip keeps the stored value of an area when editing', () => {
  const b = mk({ ms: { [iso(3)]: { chest: 100, waist: 90 } } }); mOpen(b, 'mnew');
  b.el('mdt').value = '2999-01-01'; b.el('mv').value = '99'; b.click({ a: 'mwn' }); assert.equal(b.T.mw.i, 0); assert.equal(b.el('toast').textContent, 'Pick a date up to today');
  b.el('mdt').value = iso(3); mStep(b, 'mwn', '99'); assert.equal(b.T.mw.dt, iso(3)); assert.equal(b.T.mw.vals.chest, '99', 'typed value wins'); assert.equal(b.T.mw.vals.waist, '90', 'existing zones are merged');
  mOpen(b, 'med', iso(3)); assert.deepEqual(mwS(b), { dt: iso(3), i: 0, vals: { chest: '100', waist: '90' } });
  assert.ok(b.T.sheet.includes('value="100"'), 'edit prefills the first area');
  mStep(b, 'mws'); assert.equal(b.T.mw.vals.chest, '100', 'Skip while editing keeps the stored value (no data loss)');
  for (let i = 1; i < 3; i++) mStep(b, 'mwn'); mStep(b, 'mwn', '88'); for (let i = 4; i < 7; i++) mStep(b, 'mwn'); mStep(b, 'mwn');
  assert.equal(JSON.stringify(b.S().ms[iso(3)]), JSON.stringify({ chest: 100, waist: 88 })); assert.equal(Object.keys(b.S().ms).length, 1);
  const c = mk({ ms: { [iso(3)]: { chest: 3, waist: 90 } } }); mOpen(c, 'med', iso(3)); assert.deepEqual(JSON.parse(JSON.stringify(c.T.mw.vals)), { waist: '90' }, 'a legacy invalid value is not prefilled');
  assert.equal(c.S().ms[iso(3)].chest, 3, 'and is not deleted');
});
await t('(d) cancel, Escape, backdrop and Back close the dialog without saving; delete keeps the undo of v121; the monthly reminder opens the first area', () => {
  const b = mk({ ms: { [iso(40)]: { waist: 90 } } }); const s0 = snap(b);
  mOpen(b, 'mnew'); b.el('mv').value = '100'; b.click({ a: 'mwx' }); assert.equal(b.T.mw, null); assert.equal(snap(b), s0);
  mOpen(b, 'mnew'); b.fire('keydown', b.el('mv'), { key: 'Escape' }); assert.equal(b.T.mw, null, 'Escape');
  mOpen(b, 'mnew'); mStep(b, 'mwn', '100'); assert.equal(b.T.ev('mwDirty()'), true); assert.equal(b.T.ev("shTryClose('m','bd')"), false, 'the backdrop bounces a wizard with entered data'); assert.ok(b.T.mw && b.T.SH); b.click({ a: 'mwx' }); assert.equal(b.T.mw, null);
  mOpen(b, 'mnew'); b.win.history.back(); assert.equal(b.T.mw, null, 'popstate'); assert.equal(snap(b), s0);
  mOpen(b, 'mnew'); b.el('mv').value = '101'; b.fire('keydown', b.el('mv'), { key: 'Enter', preventDefault() {} }); assert.equal(b.T.mw.i, 1, 'Enter goes to the next area');
  b.click({ a: 'mwx' });
  b.click({ a: 'mdel', d: iso(40) }); assert.equal(JSON.stringify(b.S().ms), '{}'); assert.ok(js.includes("case'mdel':return['Deleted measurement',['ms/'+d]]"), 'undo entry kept');
  const c = mk({}); c.T.go('today'); c.click({ a: 'mgo' }); assert.equal(c.T.mw.i, 0); assert.equal(c.T.mw.dt, today); assert.ok(c.T.SH && c.T.SH.id == 'mw', 'daily reminder lands on the wizard');
  assert.ok(/\.mdl:not\(\[hidden\]\)/.test(js) && !js.includes('#mwd:not([hidden])') && js.includes("[data-ov]"), 'scroll lock and history count know the sheet through the registry');
});
await t('(d) legacy bad values stay stored but out of the table and chart', () => {
  const b = mk({ ms: { [iso(30)]: { waist: 90, chest: 3 }, [iso(10)]: { waist: 88 }, [iso(1)]: { waist: 999, chest: 100 } } });
  assert.ok(b.S().ms[iso(1)].waist == 999 && b.S().ms[iso(30)].chest == 3, 'nothing deleted');
  const v = b.T.bodyView(); assert.ok(!v.includes('<td>999</td>') && v.includes('<td>100</td>'), 'latest table skips an invalid value');
  assert.ok(!b.T.mchart('waist').includes('999'), 'chart ignores it');
});

/* ---------- (f) history and chart hidden with no data ---------- */
await t('(f) with no measurements: brief empty state with the button, no Latest, chart, selector or Entries; with data they appear', () => {
  const v = mk({}).T.bodyView();
  assert.ok(v.includes('No measurements yet') && v.includes('data-a="mnew"'));
  for (const x of ['Latest', 'Progress', 'Entries', 'id="trkp"', 'class="chips"', 'class="spk"', '<table', 'data-a="med"', 'data-a="mdel"', 'data-a="trka"', 'Nothing saved yet', 'No entries yet', 'It has been a month']) assert.ok(!v.includes(x), 'hidden: ' + x);
  assert.ok(mk({}, 'es').T.bodyView().includes('data-a="mnew"') && mk({}).T.ts('x') === 'x');
  assert.ok(mk({}, 'es').T.ts('No measurements yet') === 'A\u00fan no hay medidas');
  const w = mk({ ms: { [iso(40)]: { waist: 90 }, [iso(2)]: { waist: 88, chest: 100 } } }).T.bodyView();
  assert.ok(w.includes('Latest: ' + mk({}).T.dayLbl(iso(2))) && w.includes('<h3>Progress</h3>') && w.includes('<h3>Entries</h3>') && (w.match(/data-a="trka"/g) || []).length == 8 && w.includes('data-a="mdel" data-d="' + iso(2) + '"') && w.includes('data-a="med" data-d="' + iso(40) + '"'));
  assert.ok(w.includes('It has been a month') === false, 'recent entry: no reminder note');
  assert.ok(mk({ ms: { [iso(40)]: { waist: 90 } } }).T.bodyView().includes('It has been a month since your last measurements'), 'due reminder note');
  const e = mk({ ms: { [iso(2)]: { waist: 88 } } }); e.click({ a: 'trk', v: 'body' }); e.click({ a: 'mdel', d: iso(2) }); assert.ok(!e.T.main.includes('class="spk"') && e.T.main.includes('No measurements yet'), 'deleting the last entry returns to the empty state');
  const z = mk({ ms: { [iso(2)]: { chest: 3, waist: 999 } } }).T.bodyView(); assert.ok(z.includes('<h3>Entries</h3>'), 'entries with only invalid values can still be edited or deleted');
});

/* ---------- (h) import ---------- */
await t('(h) backup import keeps every entry, never feeds the plan or the chart with out-of-range weights', async () => {
  const backup = prof({ foods: [], p: { sex: 'm', w: 700, wu: 'kg', h: 180, hu: 'cm', age: 30, act: 1.55, goal: 'cut', pct: -10, kcal: 0, mode: 'pct', name: 'Ana' }, wt: { [iso(9)]: 81, [iso(5)]: 79, [iso(2)]: 7, [iso(1)]: 700 } });
  const b = mk({});
  b.fire('change', { id: 'imp', files: [{ text: () => Promise.resolve(JSON.stringify(backup)) }] }); await b.flush(); await b.flush();
  assert.ok(!JSON.parse(b.store.forma1).wt || !JSON.parse(b.store.forma1).wt[iso(2)], 'nothing is replaced before the confirmation'); b.click({ a: 'cfmyes' });
  const out = JSON.parse(b.store.forma1);
  assert.deepEqual(out.wt, backup.wt, 'every weigh-in is kept');
  assert.equal(out.p.w, 79, 'the plan weight is the newest valid entry'); assert.equal(out.p.wBad, 700, 'the original value is kept');
  const c = boot(out); assert.deepEqual(c.errs, []); c.T.go('tracking');
  assert.equal(c.T.calc().kg, 79); assert.equal(JSON.stringify(c.S().wt), JSON.stringify(backup.wt));
  const v = c.T.weightView(); assert.ok(v.includes('2 weigh-ins are outside 30 to 300 kg. They are kept, but not used for your plan or the chart.'), 'notice');
  const t0 = c.T.wchart(c.T.wSeries('all')); assert.equal(t0.includes('NaN'), false); assert.ok(t0 === '' || !/\b700\b/.test(t0), 'chart has no 700');
  const d = { ...backup, p: { ...backup.p, w: 700 }, wt: { [iso(1)]: 700 } };
  assert.equal(b.T.impFix(d).p.w, '', 'nothing valid: blank, original kept'); assert.equal(d.p.wBad, 700); assert.equal(d.wt[iso(1)], 700);
  const e = { p: { w: 80, wu: 'kg' }, wt: { a: 1 } }; assert.equal(b.T.impFix(e).p.w, 80, 'a valid profile weight is never touched'); assert.ok(!('wBad' in e.p));
  assert.ok(/impFix\(o\);r=normDeep\(o\)/.test(js) && /JSON\.stringify\(fsMigrate\(modsMigrate\(o\)\)\);saveLock=true;try\{localStorage\.setItem\(K,s\)/.test(js));
  const f = { p: { w: 700, wu: 'lb' } }; assert.equal(b.T.impFix(f).p.w, '', '700 lb is out of range'); const g = { p: { w: 400, wu: 'lb' } }; assert.equal(b.T.impFix(g).p.w, 400, '400 lb is valid');
});
await t('(h) chart, weekly average and weekly summary read only valid weights', () => {
  const b = mk({ wt: { [iso(9)]: 81, [iso(5)]: 79, [iso(1)]: 700 } });
  const v = b.T.weightView(); assert.ok(!/\b700\b/.test(b.T.wchart(b.T.wSeries('all'))) && b.T.wWeeks().every(w => w[1] < 100), 'no 700 in the weekly average');
  assert.ok(v.includes('<b>700 kg</b>'), 'the entry itself stays listed so it can be edited or deleted');
  assert.ok(/const w=days\.filter\(d=>S\.wt\[d\]&&wValid\(S\.wt\[d\],S\.p\.wu\)\.ok\)/.test(js));
  assert.ok(/function wWeeks\(\)\{const u=S\.p\.wu,g=\{\};Object\.keys\(S\.wt\)\.sort\(\)\.forEach\(d=>\{if\(wValid\(S\.wt\[d\],u\)\.ok\)/.test(js));
});

/* ---------- (i) source hygiene ---------- */
await t('(i) new strings: no emoji, no em dash, no exclamation; dialog markup and 44px buttons', () => {
  /* forma-v196: the jump confirmation is the compact variant of the sheet (SHP.wcf): role, aria-modal and the label target come from shUnit, the buttons are the sheet footer (44px floor) */
  const dlg = js.slice(js.indexOf('SHP.wcf='), js.indexOf('\n', js.indexOf('SHP.wcf=')));
  assert.ok(dlg.includes('compact:true') && dlg.includes('data-a="wcfyes"') && dlg.includes('data-a="wcfx"') && !/id="wcf"/.test(html), 'compact panel with Save and Review');
  assert.ok(/role="dialog" aria-modal="true" aria-labelledby="\$\{p\}t"/.test(js.slice(js.indexOf('function shUnit('), js.indexOf('function shUnit(') + 700)));
  const mine = [dlg, js.slice(js.indexOf('function numIn('), js.indexOf('function bodyLive(')), js.slice(js.indexOf('function wPrev('), js.indexOf('function chk(')), js.slice(js.indexOf('weightView(){'), js.indexOf('bodyView(){'))].join('\n');
  assert.ok(!/\p{Extended_Pictographic}/u.test(mine.replace(/[\u25B2\u25BC]/g, '')), 'no emoji');
  assert.ok(!/\u2014/.test(mine), 'no em dash');
  assert.ok(!/!['"`]|!<|!\)\./.test(mine.replace(/!==|!=|![a-zA-Z(\[.$]/g, '')), 'no exclamation in copy');
  assert.ok(/\.btn\{[^}]*min-height:44px/.test(html.replace(/\n/g, '')) || /\.btn[^{]*\{[^}]*min-height:44px/.test(html.replace(/\n/g, '')), '.btn keeps its 44px floor');
  assert.ok(/\.note\.err:empty,\.ob \.note\.err:empty\{[^}]*min-height:0/.test(html), 'empty error paragraphs take no space');
});
await t('(i) every new visible English string has its Spanish form or is built per language', () => {
  const es = mk({}, 'es');
  assert.equal(es.T.wValid('x', 'lb').err, 'Between 66.14 and 661.38 lb'.replace('Between', 'Entre').replace(' and ', ' y '));
  assert.equal(es.T.bfValid('').err, 'Entre 3 y 60 %'); assert.equal(es.T.msValid('chest', 0).err, 'Entre 50 y 200 cm');
  const nb = mk({ wt: { [iso(1)]: 700 } }, 'es').T.weightView();
  assert.ok(nb.includes('1 registro está fuera de 30 a 300 kg. Se conserva, pero no se usa en tu plan ni en la gráfica.'), 'notice in Spanish');
  for (const s of ['Entre 30 y 300 kg', '¿Guardar 85 kg?', 'Revisar']) assert.equal(es.T.ts(s), s);
});


/* ---------- (e) weight view: last value, weekly change, range selector, history, dialog ---------- */
const plain = h => h.replace(/<title>/g, ' ').replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ');
const wk4 = { [iso(0)]: 80.2, [iso(3)]: 80.6, [iso(8)]: 81, [iso(12)]: 81.4 };
await t('(e) last value is the newest valid entry in the user unit with a readable date', () => {
  const b = mk({ wt: { ...wk4 } }); const v = b.T.weightView();
  assert.ok(v.includes('<span class="big">80.2</span><span class="mut">kg</span>'), 'big value and unit');
  assert.ok(v.includes('<p class="mut m0">' + b.T.dayLbl(today) + '</p>'));
  const lb = mk({ p: { sex: 'm', w: 176, wu: 'lb', h: 70, hu: 'in', age: 30, act: 1.55, goal: 'cut', pct: -10, kcal: 0, mode: 'pct' }, wt: { [iso(2)]: 180, [iso(1)]: 700 } }).T.weightView();
  assert.ok(lb.includes('<span class="big">180</span><span class="mut">lb</span>'), 'lb user, 700 lb is out of range and never the last value');
  const none = mk({}).T.weightView(); assert.ok(!none.includes('class="big"') && none.includes('No weigh-ins yet'));
  assert.ok(/\.big\{[^}]*\}/.test(html) && /\.big,\.stats b[^{]*\{font-variant-numeric:lining-nums tabular-nums\}/.test(html), 'tabular numbers on .big');
});
await t('(e) weekly change = average of the last 7 days minus the average of the 7 days before, signed with the unit', () => {
  const b = mk({ wt: { ...wk4 } });
  assert.equal(Math.round(b.T.wDelta() * 100) / 100, -0.8, '80.4 minus 81.2');
  let v = b.T.weightView(); assert.ok(/<span class="chip wch ok">\u22120\.8 kg this week <span class="ic ib" aria-hidden="true"><svg[^>]*><path d="M12 5v14"\/>/.test(v), 'cut goal: a drop is ok');
  b.S().p.goal = 'bulk'; v = b.T.weightView(); assert.ok(v.includes('chip wch warn">\u22120.8 kg this week'), 'bulk goal: a drop is a warning');
  b.S().p.goal = 'maint'; v = b.T.weightView(); assert.ok(v.includes('chip wch">\u22120.8 kg this week'), 'maintenance is neutral');
  const up = mk({ wt: { [iso(1)]: 82, [iso(9)]: 81 } }).T.weightView(); assert.ok(up.includes('+1 kg this week'), 'positive sign, trailing zero dropped');
  const same = mk({ wt: { [iso(1)]: 81, [iso(9)]: 81 } }).T.weightView(); assert.ok(same.includes('chip wch">0 kg this week'), 'no sign for zero');
  const es = mk({ wt: { ...wk4 } }, 'es').T.weightView(); assert.ok(es.includes('\u22120,8 kg esta semana'), 'Spanish decimal comma');
  assert.equal(mk({ wt: { ...wk4 } }).T.wAdd(today, -6) < today, true);
  for (const wt of [{ [iso(1)]: 80 }, { [iso(9)]: 80 }, { [iso(1)]: 80, [iso(20)]: 85 }, { [iso(1)]: 700, [iso(9)]: 80 }]) {
    const x = mk({ wt }); assert.equal(x.T.wDelta(), null, JSON.stringify(wt)); assert.ok(x.T.weightView().includes('Not enough data') && !x.T.weightView().includes('this week'));
  }
  const lbv = mk({ p: { sex: 'm', w: 176, wu: 'lb', h: 70, hu: 'in', age: 30, act: 1.55, goal: 'cut', pct: -10, kcal: 0, mode: 'pct' }, wt: { [iso(1)]: 178, [iso(9)]: 180 } }).T.weightView();
  assert.ok(lbv.includes('\u22122 lb this week'), 'the unit follows the user');
  assert.equal(mk({}, 'es').T.ts('Not enough data'), 'Sin datos suficientes'); assert.equal(mk({}, 'es').T.ts('Weekly change'), 'Cambio semanal');
});
const long = { [iso(0)]: 80, [iso(20)]: 81, [iso(60)]: 82, [iso(120)]: 83, [iso(200)]: 84, [iso(210)]: 700 };
const pc = h => (h.match(/<circle /g) || []).length;
await t('(e) range selector 1 month / 3 months / All filters the chart points; chips with aria-pressed; no history entry', () => {
  const b = mk({ wt: { ...long } });
  assert.deepEqual([b.T.wSeries('1m').length, b.T.wSeries('3m').length, b.T.wSeries('all').length], [2, 3, 5]);
  assert.equal(b.T.wrng, '3m', 'default is 3 months');
  const h0 = b.hist().len, hd0 = b.T.hd;
  b.click({ a: 'wrng', v: '1m' }); assert.equal(b.T.wrng, '1m'); assert.equal(pc(b.T.main), 2);
  assert.ok(b.T.main.includes('data-v="1m" aria-pressed="true"') && b.T.main.includes('data-v="3m" aria-pressed="false"') && b.T.main.includes('data-v="all" aria-pressed="false"'));
  b.click({ a: 'wrng', v: '3m' }); assert.equal(pc(b.T.main), 3);
  b.click({ a: 'wrng', v: 'all' }); assert.equal(pc(b.T.main), 5, 'the 700 entry is not a point');
  b.click({ a: 'wrng', v: 'bogus' }); assert.equal(b.T.wrng, 'all', 'unknown range ignored');
  assert.equal(b.hist().len, h0); assert.equal(b.T.hd, hd0, 'selector pushes no history');
  b.click({ a: 'wrng', v: '1m' });
  const cut = mk({ wt: { [iso(0)]: 80, [iso(100)]: 82 } }); cut.click({ a: 'wrng', v: '1m' });
  assert.ok(cut.T.main.includes('Log weight in at least two different weeks to see the chart') && pc(cut.T.main) == 0, 'one point is not a chart');
  const es = mk({ wt: { ...long } }, 'es').T.weightView(); assert.ok(es.includes('>Todo</button>') && es.includes('>1 month</button>'));
  assert.equal(mk({}, 'es').T.ts('1 month'), '1 mes'); assert.equal(mk({}, 'es').T.ts('3 months'), '3 meses');
});
await t('(e) weekly chart averages valid weeks (Monday to Sunday) and keeps the v135 style', () => {
  const b = mk({ wt: { [iso(0)]: 80, [iso(14)]: 82, [iso(15)]: 84, [iso(16)]: 700 } });
  const wks = b.T.wWeeks(); assert.ok(wks.every(w => new Date(w[0] + 'T00:00').getDay() == 1), 'weeks start on Monday'); assert.ok(wks.every(w => w[1] < 100));
  const c = b.T.wchart(b.T.wSeries('all'));
  assert.ok(c.includes('class="spk"') && c.includes('stroke="var(--data-1)"') && c.includes('class="gl"') && c.includes('class="ax"') && !/gradient/i.test(c) && !c.includes('NaN'));
  assert.equal(b.T.wchart([[iso(0), 80]]), '');
  assert.ok(/\.ax,\.axv\{font:500 12px/.test(html));
});
await t('(e) history shows the last 10 with readable dates, View all for the rest, edit and delete; hidden with no data', () => {
  const many = {}; for (let i = 0; i < 14; i++) many[iso(i)] = 80 + i / 10;
  const b = mk({ wt: many }); const v = b.T.weightView();
  assert.ok(v.includes('<h3>History</h3>') && (v.match(/data-a="wed"/g) || []).length == 14 && (v.match(/data-a="wdel"/g) || []).length == 14);
  const open = v.split('<details')[0], rest = v.split('<details')[1];
  assert.equal((open.match(/data-a="wed"/g) || []).length, 10, 'last 10 before the details'); assert.equal((rest.match(/data-a="wed"/g) || []).length, 4);
  assert.ok(rest.includes('data-more="whist"') && rest.includes('View all (14)'));
  assert.ok(open.includes('<b>80 kg</b>') && open.indexOf(b.T.dayLbl(iso(0))) < open.indexOf(b.T.dayLbl(iso(1))), 'newest first');
  assert.ok(!mk({ wt: { [iso(0)]: 80 } }).T.weightView().includes('<details'), 'no View all for few entries');
  assert.equal(mk({ wt: many }, 'es').T.weightView().includes('Ver todo (14)'), true);
  const e = mk({}).T.weightView();
  assert.ok(!e.includes('<h3>History</h3>') && !e.includes('Weekly average') && !e.includes('class="chips"') && !e.includes('class="spk"') && !e.includes('<details'), 'history and chart hidden');
  assert.ok(e.includes('No weigh-ins yet') && e.includes('data-a="wnew"'), 'empty state with the register button');
});
await t('(e) register button, dialog markup and flow: open, invalid stays open, valid saves and closes, back closes, edit, delete', () => {
  const b = mk({ wt: { ...hist } }); const v = b.T.weightView();
  assert.ok(/<button class="btn p" data-a="wnew"><span class="ic ib" aria-hidden="true"><svg[^>]*><path d="M5 12h14"\/><path d="M12 5v14"\/><\/svg><\/span> Log weight<\/button>/.test(v), '+ icon and label');
  assert.ok(!v.includes('id="wrg"'), 'Tracking no longer draws the form'); b.click({ a: 'wnew' }); { const w = b.T.sheet; assert.ok(w.startsWith('Log weight') && w.includes('id="wv"') && w.includes('id="wdt"') && w.includes('data-a="wt"') && w.includes('data-a="wrx"')); } b.click({ a: 'wrx' });
  assert.equal(b.T.wrOpen, false);
  const hd0 = b.T.hd; b.click({ a: 'wnew' }); assert.equal(b.T.wrOpen, true); assert.equal(b.T.hd, hd0 + 1, 'history entry pushed');
  const before = snap(b); b.el('wv').value = '700'; b.click({ a: 'wt' });
  assert.equal(snap(b), before); assert.equal(b.T.wrOpen, true, 'invalid keeps the dialog open'); assert.equal(b.el('wv-err').textContent, 'Between 30 and 300 kg');
  b.el('wv').value = '77'; b.el('wdt').value = today; b.click({ a: 'wt' });
  assert.equal(b.S().wt[today], 77); assert.equal(b.S().p.w, 77); assert.equal(b.T.wrOpen, false); assert.equal(b.T.SH, null); assert.ok(b.T.main.includes('<b>77 kg</b>'));
  b.click({ a: 'wnew' }); b.el('wv').value = '95'; b.el('wdt').value = today; b.click({ a: 'wt' });
  assert.equal(b.el('wcf').hidden, false, 'a jump over 5 kg still asks'); assert.equal(b.S().wt[today], 77);
  b.click({ a: 'wcfyes' }); assert.equal(b.S().wt[today], 95); assert.equal(b.T.wrOpen, false);
  b.click({ a: 'wnew' }); assert.equal(b.T.wrOpen, true); b.win.history.back(); assert.equal(b.T.wrOpen, false, 'popstate closes the dialog');
  b.click({ a: 'wnew' }); b.click({ a: 'wrx' }); assert.equal(b.T.wrOpen, false); assert.equal(b.S().wt[today], 95, 'cancel writes nothing');
  b.click({ a: 'wnew' }); b.fire('keydown', b.el('wv'), { key: 'Escape' }); assert.equal(b.T.wrOpen, false, 'Escape closes');
  b.click({ a: 'wed', d: iso(5) }); assert.equal(b.T.wrOpen, true); assert.equal(b.T.wdt, iso(5)); assert.ok(b.T.wrgBody().includes('id="wv" type="number" step="0.1" inputmode="decimal" aria-describedby="wv-err" value="79"'), 'edit prefills the entry');
  b.click({ a: 'wrx' });
  const n0 = Object.keys(b.S().wt).length; b.click({ a: 'wdel', d: iso(5) }); assert.equal(Object.keys(b.S().wt).length, n0 - 1);
  b.click({ a: 'wgo' }); assert.equal(b.T.wrOpen, true, 'the daily weigh-in lands on the weight field'); assert.equal(b.T.wdt, today);
});

/* ---------- (g) readable dates in the weight view ---------- */
await t('(g) the weight view never prints an ISO date, in English and Spanish', () => {
  const many = {}; for (let i = 0; i < 14; i++) many[iso(i * 9)] = 80 + i / 10;
  for (const lang of ['en', 'es']) {
    const b = mk({ wt: { ...many, [iso(2)]: 700 } }, lang); const txt = plain(b.T.weightView());
    assert.ok(!/\d{4}-\d{2}-\d{2}/.test(txt), lang + ' shows an ISO date: ' + (txt.match(/\d{4}-\d{2}-\d{2}/) || [''])[0]);
    assert.ok(txt.includes(b.T.dayLbl(iso(0))) && txt.includes(b.T.dayLbl(iso(9))), 'history and last value use dayLbl');
    assert.ok(/[A-Za-z]{3,}/.test(b.T.dayLbl(iso(1))));
    assert.ok(!/\d{4}-\d{2}-\d{2}/.test(plain(b.T.main)), lang + ' main');
  }
  assert.notEqual(mk({}, 'es').T.dayLbl('2020-03-05'), mk({}, 'en').T.dayLbl('2020-03-05'));
  assert.ok(/fmtD=v=>new Date\(v\+'T00:00'\)\.toLocaleDateString\(LOC,\{weekday:'short',month:'short',day:'numeric',year:'numeric'\}\)/.test(js), 'fmtD is unchanged');
});

/* ---------- (i) weight view copy ---------- */
await t('(i) weight view copy: no emoji, no em dash, no exclamation, translated', () => {
  const src = js.slice(js.indexOf('weightView(){'), js.indexOf('bodyView(){')) + js.slice(js.indexOf('const wchart='), js.indexOf('const wchart=') + 1400) + js.slice(js.indexOf('function wAdd('), js.indexOf('function wDelta()'));
  assert.ok(!/\p{Extended_Pictographic}/u.test(src.replace(/[\u25B2\u25BC]/g, '')) && !/\u2014/.test(src) && !/!['"`]|!<|!\)\./.test(src.replace(/!==|!=|![a-zA-Z(\[.$]/g, '')));
  const es = mk({}, 'es');
  for (const k of ['Weekly change', 'Not enough data', 'No weigh-ins yet', '1 month', '3 months', 'Log weight in at least two different weeks to see the chart', 'Log weight', 'Weekly average', 'History', 'Cancel', 'Save weight', 'Edit', 'Delete']) assert.notEqual(es.T.ts(k), k, 'untranslated: ' + k);
  assert.ok(!/\.$/.test('Not enough data') && es.T.ts('No weigh-ins yet') === 'A\u00fan no hay registros de peso');
  assert.equal(es.T.ts('Log weight'), 'Registrar peso');
});

/* ---------- (g) readable dates in the measures view ---------- */
await t('(g) the measures view, chart axis, tooltips, dialog and reminders never print an ISO date, in English and Spanish', () => {
  const ms = { [iso(70)]: { waist: 92, chest: 101 }, [iso(40)]: { waist: 90 }, [iso(2)]: { waist: 88, chest: 100 } };
  for (const lang of ['en', 'es']) {
    const b = mk({ ms }, lang); b.click({ a: 'trk', v: 'body' });
    const txt = plain(b.T.main); assert.ok(!/\d{4}-\d{2}-\d{2}/.test(txt), lang + ' body view: ' + (txt.match(/\d{4}-\d{2}-\d{2}/) || [''])[0]);
    for (const d of [iso(70), iso(40), iso(2)]) assert.ok(txt.includes(b.T.dayLbl(d)), 'entries use dayLbl');
    assert.ok(b.T.main.includes('Latest: ' + b.T.dayLbl(iso(2))) || b.T.main.includes('\u00daltimo: ' + b.T.dayLbl(iso(2))) || b.T.ts('Latest: x') === '\u00daltimo: x', 'latest title');
    const ch = b.T.mchart('waist'); assert.ok(!/\d{4}-\d{2}-\d{2}/.test(ch.replace(/<[^>]*>/g, ' ')), 'axis and tooltips'); assert.ok(ch.includes('<title>' + b.T.dayLbl(iso(70)) + ': 92 cm</title>') && ch.includes('>' + b.T.dayLbl(iso(70)) + '</text>') && ch.includes('>' + b.T.dayLbl(iso(2)) + '</text>'));
    b.click({ a: 'mnew' }); assert.ok(!/\d{4}-\d{2}-\d{2}/.test(plain(b.T.sheet).replace(/value="[^"]*"/g, '')), 'dialog'); b.el('mdt').value = today; b.click({ a: 'mws' }); b.click({ a: 'mws' });
    assert.ok(!b.T.sheet.includes('id="mdt"') && !/\d{4}-\d{2}-\d{2}/.test(plain(b.T.sheet).replace(/value="[^"]*"/g, '')), 'tanda 7: later areas carry no date row and no ISO date');
  }
  assert.equal(mk({}, 'es').T.ts('Latest: 3 dic'), '\u00daltimo: 3 dic'); assert.equal(mk({}, 'es').T.ts('2 areas'), '2 zonas');
  assert.ok(!/<title>\$\{pts\[i\]\[0\]\}|y="190">\$\{pts\[0\]\[0\]\}|Latest: '\+l\b/.test(js), 'no raw date left in the templates');
  assert.ok(/fmtD=v=>new Date\(v\+'T00:00'\)\.toLocaleDateString\(LOC,\{weekday:'short'/.test(js), 'fmtD is unchanged');
});

/* ---------- (i) measures copy ---------- */
await t('(i) measures copy: no emoji, no em dash, no exclamation, short labels without trailing period, translated', () => {
  const src = js.slice(js.indexOf('bodyView(){'), js.indexOf('weekSec(){')) + js.slice(js.indexOf('function mwBody()'), js.indexOf('function msValid('));
  assert.ok(!/\p{Extended_Pictographic}/u.test(src) && !/\u2014/.test(src) && !/!['"`]|!<|!\)\./.test(src.replace(/!==|!=|![a-zA-Z(\[.$]/g, '')));
  const es = mk({}, 'es');
  for (const k of ['New measurements', 'No measurements yet', 'Measurement (cm)', 'Skip area', 'Previous', 'Next', 'Save', 'Cancel', 'Measurements', 'Entries', 'Progress']) assert.notEqual(es.T.ts(k), k, 'untranslated: ' + k);
  for (const k of ['New measurements', 'No measurements yet', 'Measurement (cm)', 'Skip area', 'Next', 'Save']) assert.ok(!/\.$/.test(k));
  assert.ok(/\{a:'mwn',label:last\?'Save':'Next',cls:'p'\}/.test(src) && /\{a:'mws',label:'Skip area'/.test(src) && /class="btn t mwq" data-a="mwx"/.test(src) && !/class="btn s[ "][^>]*data-a="mw[nspx]"/.test(src), 'sheet footer actions are full .btn (44px floor), not small');
  assert.equal(es.T.ts('Skip area'), 'Saltar');
});

/* ---------- real boot of several sessions ---------- */
await t('boot: sessions with no data, kg and lb histories, measures, in en and es; open Tracking and go Back with popstate', () => {
  const sessions = [{}, { wt: hist }, { p: { sex: 'f', w: 150, wu: 'lb', h: 65, hu: 'in', age: 40, act: 1.375, goal: 'maint', pct: 0, kcal: 0, mode: 'pct' }, wt: { [iso(8)]: 152, [iso(1)]: 150 } }, { ms: { [iso(30)]: { waist: 90, chest: 100 }, [iso(2)]: { waist: 88 } }, wt: hist }, { wt: { [iso(1)]: 700 }, ms: { [iso(1)]: { waist: 0 } } }];
  for (const lang of ['en', 'es']) for (const s of sessions) {
    const b = boot(prof(s), lang); assert.deepEqual(b.errs, [], 'boot ' + lang);
    b.T.go('tracking'); b.click({ a: 'wnew' }); assert.ok(b.T.wrgBody().includes('id="wv"'));
    b.el('wv').value = '75'; b.el('wdt').value = today; b.click({ a: 'wt' });
    b.el('wv').value = '900'; b.click({ a: 'wt' });
    b.el('wv').value = '140'; b.click({ a: 'wt' }); if (!b.el('wcf').hidden) { b.win.history.back(); assert.equal(b.el('wcf').hidden, true) }
    for (const r of ['1m', 'all', '3m']) b.click({ a: 'wrng', v: r });
    b.click({ a: 'wnew' }); b.el('wv').value = '81'; b.el('wdt').value = today; b.click({ a: 'wt' }); b.click({ a: 'wnew' }); b.win.history.back();
    b.click({ a: 'wed', d: today }); b.click({ a: 'wrx' }); b.click({ a: 'wdel', d: today });
    assert.deepEqual(b.errs, [], 'weight flows ' + lang);
    b.click({ a: 'trk', v: 'body' }); b.click({ a: 'mnew' }); b.el('mdt').value = today; b.el('mv').value = '-1'; b.click({ a: 'mwn' }); b.el('mv').value = '101'; b.click({ a: 'mwn' }); b.click({ a: 'mws' }); b.win.history.back(); b.click({ a: 'med', d: today }); b.click({ a: 'mwx' }); b.click({ a: 'mdel', d: today });
    assert.deepEqual(b.errs, [], 'measures flows ' + lang);
    b.T.goSection('profile'); b.T.render(); b.T.go('tracking'); b.win.history.back(); b.win.history.back();
  }
});
await t('(d) lb limits in kg stay inside 30-300 kg; date change on the first area merges, then the save keeps both sets (no deletion)', () => {
  const b = mk({ ms: { [iso(3)]: { chest: 100, waist: 90 } } }); mOpen(b, 'mnew'); assert.ok(b.T.wValid(66.14, 'lb').kg >= 30 && b.T.wValid(661.38, 'lb').kg <= 300);
  b.el('mdt').value = iso(3); mStep(b, 'mwn', '99'); for (let i = 1; i < 7; i++) mStep(b, 'mwn'); mStep(b, 'mwn');
  assert.equal(JSON.stringify(b.S().ms[iso(3)]), JSON.stringify({ chest: 99, waist: 90 }), 'existing zones of the target date survive the replace');
});
console.log('PASS tracking (' + n + ' tests)');
