/* Dev-only test (forma-v193): "Why today's budget changed" in the calorie card. Real boot of the page script in a vm with a small DOM stub and a fixed
   clock; the real V.today renders the sentences from real state (weekly adjustment on, Finish day, carry, cap, left, Monday) in en and es.
   Run: node tools/budget-why.test.mjs */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const js = html.split('<script>').pop().split('</script>')[0];
let n = 0;
const t = (name, f) => { try { f() } catch (e) { e.message = name + ': ' + e.message; throw e } n++; console.log('ok - ' + name) };
let NOW = '2026-12-16';
class FD extends Date { constructor(...a) { if (a.length) super(...a); else super(NOW + 'T10:00:00') } static now() { return new Date(NOW + 'T10:00:00').getTime() } }

/* ---- boot harness (as in dashboard-tab.test.mjs, with a fixed clock) ---- */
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
  const ctx = vm.createContext(Object.assign({ document: doc, window: win, console: con, Date: FD, Math, JSON, Intl, Promise, URL, Blob: function () {}, MutationObserver: function () { this.observe = () => {} }, IntersectionObserver: function () { this.observe = () => {} }, Notification: undefined, fetch: () => Promise.resolve({}), alert() {}, confirm: () => true, prompt: () => '', screen: {}, getComputedStyle: () => ({ getPropertyValue: () => '' }), CSS: { supports: () => false }, performance: { now: () => 0 }, structuredClone }, win));
  ctx.self = ctx;
  const probe = '\n;globalThis.__t={calc,dayGoal,wkClose,tot,UNDO:()=>UNDO,S:()=>S,save,render,go,goSection,goSub,setLang:l=>{LANG=l;applyLang()},sec:()=>sec,ts,tdraft:()=>tdraft,remCompute,remMode,monthCells,monthShift,UNDO:()=>UNDO,calM:()=>calM,calSel:()=>calSel,hdraft:()=>hdraft};';
  try { vm.runInContext(js + probe, ctx, { filename: 'index.html' }) } catch (e) { errs.push(e) }
  const fire = (type, target, extra) => { const ev = Object.assign({ target, preventDefault() {} }, extra); for (const f of listeners[type] || []) { try { f(ev) } catch (e) { errs.push(e) } } };
  const click = (a, o = {}) => { const bt = { dataset: Object.assign({ a }, o), classList: { contains: () => false }, id: '' }; bt.closest = () => bt; bt.parentNode = { querySelector: () => null, querySelectorAll: () => [] }; const ev = { target: { closest: s => (s == 'button' || s == '[data-a="' + a + '"]' ? bt : null), classList: { contains: () => false } }, preventDefault() {}, composedPath: () => [] }; for (const f of listeners.click || []) { try { f(ev) } catch (e) { errs.push(e) } } };
  const flush = () => new Promise(r => setImmediate(r));
  return { T: ctx.__t, ctx, errs, cerr, store, sess, reg, fire, click, flush, main: () => reg.main.innerHTML };
}

const base0 = o => Object.assign({ p: { sex: 'm', w: 80, wu: 'kg', h: 180, hu: 'cm', age: 30, act: 1.55, goal: 'maint', pct: 0, kcal: 0, mode: 'pct', name: 'Ana' }, mods: { health: true, finance: true, planner: true }, sec: 'health', subOf: { health: 'today' }, done: true, nid: 100, foods: [{ id: 1, name: 'Unit', cat: 'Carbs', b: 'u', k: 1, p: 0, c: 0, f: 0 }], log: {} }, o);
const MON = '2026-12-14', TUE = '2026-12-15', WED = '2026-12-16';
/* build a state where each listed day has base+delta kcal (one unit food of 1 kcal) and render the dashboard on `now` */
function scene({ now, deltas = {}, auto = true, carry = 0, lang = 'en', fin = null, skip = null }) {
  NOW = now;
  const bt = boot(base0({ auto }), 'en'); const S = bt.T.S(), tg = Math.round(bt.T.calc().target);
  for (const [d, v] of Object.entries(deltas)) S.log[d] = [{ i: 1, q: tg + v }];
  if (carry) S.carry = { ws: MON, k: carry };
  if (skip) { S.skip = {}; for (const d of skip) S.skip[d] = { k: tg + 500, p: 0, c: 0, f: 0 } }
  if (lang == 'es') bt.T.setLang('es');
  if (fin) { const e = bt.T.wkClose(fin); S.wfin = { [fin]: { ws: e.ws, k: e.k, p: e.p, c: e.c, f: e.f, cap: e.cap, left: e.left, rem: e.rem, force: 0 } } }
  bt.T.goSection('health'); bt.T.goSub('today');
  const m = bt.main(), mm = /<details class="wd" data-more="tdn"[^>]*><summary>([^<]*)<\/summary>([\s\S]*?)<\/details>/.exec(m);
  return { bt, tg, S, m, summary: mm && mm[1], paras: mm ? [...mm[2].matchAll(/<p class="mut">([^<]*)<\/p>/g)].map(x => x[1]) : null, dg: bt.T.dayGoal(now), errs: bt.errs };
}
const en = x => Math.round(x).toLocaleString('en-US'), esn = x => Math.round(x).toLocaleString('es-CO');

t('over plan on Monday, viewed on Wednesday (auto, en): amount, cause, days and days left', () => {
  const r = scene({ now: WED, deltas: { [MON]: 400 } }); assert.deepEqual(r.errs, []);
  const bud = Math.round(r.tg - 400 / 5), df = r.tg - bud;
  assert.equal(r.dg.k, bud); assert.equal(r.summary, "Why today's budget changed");
  assert.deepEqual(r.paras, [`Today's budget is ${en(bud)} kcal, adjusted by \u2212${df} kcal from your base of ${en(r.tg)}, because you are 400 kcal over plan this week so far (Mon +400). Those 400 kcal are spread across the 5 days left, today included.`]);
});
t('same state in es', () => {
  const r = scene({ now: WED, deltas: { [MON]: 400 }, lang: 'es' }); const bud = Math.round(r.tg - 400 / 5), df = r.tg - bud;
  assert.equal(r.bt.T.ts(r.summary), 'Por qué cambió el presupuesto de hoy');
  assert.deepEqual(r.paras, [`El presupuesto de hoy es ${esn(bud)} kcal, ajustado en \u2212${df} kcal respecto a tu base de ${esn(r.tg)}, porque esta semana llevas 400 kcal de más sobre el plan (lun +400). Esas 400 kcal se reparten entre los 5 días que quedan, hoy incluido.`]);
});
t('deficit on two days (Wed, auto): more than base, minus signs, two days listed, en and es', () => {
  for (const lang of ['en', 'es']) {
    const r = scene({ now: WED, deltas: { [MON]: -300, [TUE]: -300 }, lang }), bud = Math.round(r.tg + 600 / 5), f = lang == 'es' ? esn : en;
    assert.equal(r.dg.k, bud);
    assert.deepEqual(r.paras, [lang == 'es'
      ? `El presupuesto de hoy es ${f(bud)} kcal, ajustado en +120 kcal respecto a tu base de ${f(r.tg)}, porque esta semana llevas 600 kcal de menos sobre el plan (lun \u2212300, mar \u2212300). Esas 600 kcal se reparten entre los 5 días que quedan, hoy incluido.`
      : `Today's budget is ${f(bud)} kcal, adjusted by +120 kcal from your base of ${f(r.tg)}, because you are 600 kcal under plan this week so far (Mon \u2212300, Tue \u2212300). Those 600 kcal are spread across the 5 days left, today included.`]);
  }
});
t('singular: one day left (Sunday), en and es; only days with 25 kcal or more are listed', () => {
  const r = scene({ now: '2026-12-20', deltas: { [MON]: 70, [TUE]: 10 } }), r2 = scene({ now: '2026-12-20', deltas: { [MON]: 70, [TUE]: 10 }, lang: 'es' });
  assert.ok(r.paras[0].includes('(Mon +70)') && !r.paras[0].includes('Tue') && r.paras[0].includes('spread across the 1 day left, today included.'), r.paras[0]);
  assert.ok(r2.paras[0].includes('(lun +70)') && r2.paras[0].includes('entre el día que queda, hoy incluido.'), r2.paras[0]);
});
t('more than four contributing days: no list, sentence still correct', () => {
  const r = scene({ now: '2026-12-20', deltas: { '2026-12-14': 100, '2026-12-15': 100, '2026-12-16': 100, '2026-12-17': 100, '2026-12-18': 100 } });
  assert.ok(r.paras[0].includes('you are 500 kcal over plan this week so far.') && !r.paras[0].includes('(Mon'), r.paras[0]);
});
t('unlogged past days count as on target and are never listed', () => {
  const r = scene({ now: WED, deltas: { [TUE]: 200 } });
  assert.ok(r.paras[0].includes('200 kcal over plan this week so far (Tue +200).') && !r.paras[0].includes('Mon'), r.paras[0]);
});
t('skipped day with an estimate is listed with its estimate', () => {
  const r = scene({ now: WED, skip: [MON] });
  assert.ok(r.paras[0].includes('(Mon +500)'), r.paras[0]);
});
t('Monday with nothing carried: no adjustment, the disclosure is not drawn', () => {
  const r = scene({ now: MON }); assert.equal(r.summary, null); assert.ok(!r.m.includes('data-more="tdn"'));
});
t('Wednesday on target: nothing to explain, no disclosure', () => {
  const r = scene({ now: WED, deltas: { [MON]: 0, [TUE]: 0 } }); assert.equal(r.summary, null);
});
t('carry only (Monday): carry line with sign, en and es', () => {
  for (const [c, en1, es1] of [[70, 'Includes +70 kcal carried over from last week, which you chose to add to this week.', 'Incluye +70 kcal arrastradas de la semana pasada, que elegiste sumar a esta semana.'], [-70, 'Includes \u221270 kcal carried over from last week, which you chose to subtract from this week.', 'Incluye \u221270 kcal arrastradas de la semana pasada, que elegiste restar de esta semana.']]) {
    for (const lang of ['en', 'es']) {
      const r = scene({ now: MON, carry: c, lang }); assert.ok(r.summary, 'shown'); assert.equal(r.paras.length, 2);
      assert.equal(r.paras[1], lang == 'es' ? es1 : en1);
      assert.ok(!r.paras[0].includes('Reason') && !r.paras[0].includes('Motivo'), r.paras[0]);
      assert.ok(r.paras[0].includes(lang == 'es' ? 'Contando el arrastre, se reparten 70 kcal entre los 7 días que quedan, hoy incluido.' : 'Counting the carry-over, 70 kcal are spread across the 7 days left, today included.'), r.paras[0]);
    }
  }
});
t('cap: huge excess is limited, the cap sentence appears and the left line explains the remainder', () => {
  for (const lang of ['en', 'es']) {
    const r = scene({ now: WED, deltas: { [MON]: 4000 }, lang }); assert.equal(r.dg.cap, true); assert.ok(r.dg.left < -25);
    const l = Math.abs(r.dg.left), f = lang == 'es' ? esn : en;
    assert.ok(r.paras[0].endsWith(lang == 'es' ? 'El ajuste se limitó a un rango seguro, así que solo se repartió una parte.' : 'The adjustment was limited to a safe range, so only part of it was spread.'), r.paras[0]);
    assert.equal(r.paras[1], lang == 'es' ? `${f(l)} kcal siguen sin caber: aunque comas el mínimo seguro cada día que queda, terminarías la semana ${f(l)} kcal por encima del plan.` : `${f(l)} kcal still do not fit: even eating the safe minimum on each remaining day you would finish the week ${f(l)} kcal over plan.`);
  }
});
t('left (under plan, safe maximum): "under plan" variant, en and es', () => {
  const r = scene({ now: WED, deltas: { [MON]: -4000 } }), l = en(r.dg.left);
  assert.ok(r.dg.left > 25 && r.dg.cap);
  assert.equal(r.paras[1], `${l} kcal still do not fit: even eating the safe maximum on each remaining day you would finish the week ${l} kcal under plan.`);
  const e = scene({ now: WED, deltas: { [MON]: -4000 }, lang: 'es' });
  assert.equal(e.paras[1], `${esn(e.dg.left)} kcal siguen sin caber: aunque comas el máximo seguro cada día que queda, terminarías la semana ${esn(e.dg.left)} kcal por debajo del plan.`);
});
t('Finish day mode: nothing before a day is finished; after Monday is finished the plan is explained as of that day', () => {
  assert.equal(scene({ now: WED, deltas: { [MON]: 400 }, auto: false }).summary, null);
  for (const lang of ['en', 'es']) {
    const r = scene({ now: WED, deltas: { [MON]: 400 }, auto: false, fin: MON, lang }); assert.equal(r.dg.src, 'man');
    const bud = r.dg.k, df = r.tg - bud, f = lang == 'es' ? esn : en;
    assert.deepEqual(r.paras, [lang == 'es'
      ? `El presupuesto de hoy es ${f(bud)} kcal, ajustado en \u2212${df} kcal respecto a tu base de ${f(r.tg)}, porque al terminar el lunes llevabas 400 kcal de más sobre el plan esta semana (lun +400). Esas 400 kcal se repartieron entre los 6 días siguientes, hoy incluido.`
      : `Today's budget is ${f(bud)} kcal, adjusted by \u2212${df} kcal from your base of ${f(r.tg)}, because when you finished Monday you were 400 kcal over plan this week (Mon +400). Those 400 kcal were spread across the 6 days after that, today included.`]);
  }
});
t('disclosure behaviour kept: closed by default, data-more, inside .more.tdn', () => {
  const r = scene({ now: WED, deltas: { [MON]: 400 } });
  assert.ok(/<details class="wd" data-more="tdn">/.test(r.m) && /<div class="more tdn"><details/.test(r.m));
  assert.ok(html.includes("data-more=\"tdn\"${moreOpen.tdn?' open':''}"));
});
t('the Spanish text is stable under ts() (no English fragment is rewritten), no emoji, no em dash', () => {
  const r = scene({ now: WED, deltas: { [MON]: 4000 }, lang: 'es' });
  for (const p of r.paras) { assert.equal(r.bt.T.ts(p), p, p); assert.ok(!/[\u2014\u{1F000}-\u{1FFFF}]/u.test(p)); }
});
console.log('PASS: ' + n + ' budget-why checks.');
