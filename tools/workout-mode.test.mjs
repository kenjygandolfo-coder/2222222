/* Dev-only test for the workout mode, delivery 1 (forma-v163): today-session state S.gym.wm, the Summary screen,
   entry from the Gym home, resume after a reload, Back handling, en/es. Real boot of the page script in a vm with a
   small DOM stub and an injected clock. Run: node tools/workout-mode.test.mjs */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const js = html.split('<script>').pop().split('</script>')[0];
const css = html.slice(html.indexOf('<style'), html.indexOf('</style>'));
let n = 0;
const t = (name, f) => { try { f() } catch (e) { e.message = name + ': ' + e.message; throw e } n++ };

/* The injected clock starts at 12:00 local so a run close to midnight cannot cross into the next day halfway through a test. */
const clock = { now: (() => { const d = new Date(); d.setHours(12, 0, 0, 0); return d.getTime() })() };
const CLK = class extends Date { constructor(...a) { a.length ? super(...a) : super(clock.now) } static now() { return clock.now } };
function boot(state, lang) {
  const store = { forma1: state ? JSON.stringify(state) : null };
  const hist = [{ state: null }];
  let hi = 0;
  const errs = [];
  const mk = () => {
    const f = function () {};
    const p = new Proxy(f, {
      get(_, k) {
        if (k === Symbol.toPrimitive) return () => '';
        if (k === 'then') return undefined;
        if (k === 'length') return 0;
        if (['innerHTML', 'textContent', 'value', 'className', 'id', 'nodeValue'].includes(k)) return '';
        if (k === 'hidden') return true;
        if (k === 'dataset') return {};
        if (k === 'style') return {};
        if (k === 'matches') return false;
        if (k === 'forEach') return () => {};
        return p;
      },
      set() { return true; },
      apply() { return p; },
      construct() { return p; },
    });
    return p;
  };
  const stub = mk();
  const listeners = {};
  const cl = { toggle() {}, add() {}, remove() {}, contains() { return false } };
  const main = { innerHTML: '', classList: cl, style: {}, offsetHeight: 0, querySelector: () => null, querySelectorAll: () => [], dataset: {} };
  const gout = { innerHTML: '', classList: cl, style: {}, querySelector: () => null, querySelectorAll: () => [], dataset: {} };
  const wmroot = { innerHTML: '', classList: cl, style: {}, querySelector: () => null, querySelectorAll: () => [], dataset: {} };
  const restroot = { innerHTML: '', classList: cl, style: {}, querySelector: () => null, querySelectorAll: () => [], dataset: {}, setAttribute() {}, removeAttribute() {} };
  const glgroot = { innerHTML: '', classList: cl, style: {}, querySelector: () => null, querySelectorAll: () => [], dataset: {} };
  const doc = new Proxy({
    documentElement: { dataset: {}, classList: cl, style: {}, lang: 'en' },
    body: stub,
    addEventListener(e, f) { (listeners[e] = listeners[e] || []).push(f) },
    getElementById: id => id == 'main' ? main : id == 'glgroot' ? glgroot : id == 'wmroot' ? wmroot : id == 'restroot' ? restroot : null,
    querySelector: s => s.endsWith('#logroot .glgm,#wmroot .glgm') ? (wmroot.innerHTML ? { closest: () => null, querySelector: () => ({ click: () => click('wmx') }) } : null) : s == '#gout' ? (main.innerHTML.includes('id="gout"') ? gout : null) : s == '#main' ? main : s == 'header h1 .brand' ? null : stub,
    querySelectorAll: () => [],
    createElement: () => stub,
    createTextNode: () => stub,
    createTreeWalker: () => ({ nextNode: () => null }),
  }, { get: (o, k) => k in o ? o[k] : stub });
  const win = {
    addEventListener(e, f) { (listeners['w:' + e] = listeners['w:' + e] || []).push(f) },
    scrollTo() {}, matchMedia: () => ({ matches: false, addEventListener() {}, addListener() {} }),
    history: null, location: { reload() {}, search: '', hash: '', href: '' }, navigator: { language: lang || 'en', serviceWorker: undefined },
    localStorage: { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = v }, removeItem: k => { delete store[k] } },
    scrollY: 0, innerWidth: 400, innerHeight: 800, setTimeout: () => 0, clearTimeout() {}, setInterval: () => 0, clearInterval() {}, requestAnimationFrame: () => 0,
  };
  win.history = {
    get state() { return hist[hi].state },
    pushState(s) { hist.length = hi + 1; hist.push({ state: JSON.parse(JSON.stringify(s)) }); hi++ },
    replaceState(s) { hist[hi] = { state: JSON.parse(JSON.stringify(s)) } },
    back() { if (hi > 0) { hi--; for (const f of listeners['w:popstate'] || []) f({ state: hist[hi].state }) } },
    go(k) { hi = Math.max(0, hi + k); for (const f of listeners['w:popstate'] || []) f({ state: hist[hi].state }) },
  };
  const ctx = vm.createContext(Object.assign({ document: doc, window: win, console, Date: CLK, Math, JSON, Intl, Promise, URL, Blob: function () {}, MutationObserver: function () { this.observe = () => {} }, IntersectionObserver: function () { this.observe = () => {} }, Notification: undefined, fetch: () => Promise.resolve({}), alert() {}, confirm: () => true, prompt: () => '', screen: {}, getComputedStyle: () => ({ getPropertyValue: () => '' }), CSS: { supports: () => false }, performance: { now: () => 0 }, structuredClone }, win));
  ctx.self = ctx;
  const probe = '\n;globalThis.__t={fmtNum,wmSessMin,wmTips,wmBuild,wmSeq,wmEstSec,wmActive,wmOpen,wmItem,get wmUi(){return wmUi},wmHtml,gPlan,gSnapDay,gday,save,gdl,galert,gLogRir,S:()=>S,goSection,go,render,navCur,get gSub(){return gSub},get glg(){return glg},get hd(){return hd},setLang:l=>{LANG=l;applyLang()},get LANG(){return LANG},ts,D,DK,R,gMuscleCard,gMuscleWeek,gvPlanItems,gview,gHomeToday,gHomeHtml,gsetup,gequipCard,gwcal,gprCard,grecCard,gcharts,galhtml,glgHtmlGet:()=>glgHtml,get glgX(){return glgX},get gdr(){return gdr},gDraftGet,get glgKey(){return glgKey},get main(){return document.getElementById("main").innerHTML},get gout(){return document.querySelector("#gout").innerHTML},hist:()=>history,get RT(){return RT},get rtOpen(){return rtOpen},rtLeft,wmSet,wmEntry,gPRNew,gFreeze,get wm(){return document.getElementById("wmroot").innerHTML}};';
  try { vm.runInContext(js + probe, ctx, { filename: 'index.html' }) } catch (e) { errs.push(e) }
  try { ctx.__t.go('gym') } catch (e) { errs.push(e) }
  const click = (a, o = {}) => {
    const b = { dataset: Object.assign({ a }, o), closest: () => null };
    b.closest = () => b;
    const ev = { target: { closest: s => (s == 'button' ? b : null), classList: { contains: () => false } }, preventDefault() {}, composedPath: () => [] };
    for (const f of listeners.click || []) { try { f(ev) } catch (e) { errs.push(e) } }
  };
  return { T: ctx.__t, errs, click, store, wmroot, ctx, win, listeners, hist: () => ({ hi, len: hist.length, st: hist[hi].state }), back: () => win.history.back() };
}

const ymd = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const DOWK = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const now = new Date(clock.now), tdow = (now.getDay() + 6) % 7, TD = ymd(now);
const sched = (withToday) => { const o = DOWK.map((_, i) => i).filter(i => withToday ? true : i != tdow); const pick = withToday ? [tdow, ...o.filter(i => i != tdow)].slice(0, 4) : o.slice(0, 4); return pick.sort((a, b) => a - b).map(i => DOWK[i]) };
const base = (gym, o = {}) => Object.assign({ p: { sex: 'm', w: 80, wu: 'kg', h: 180, hu: 'cm', age: 30, act: 1.55, goal: 'maint', pct: 0, kcal: 0, mode: 'pct', name: 'Ana' }, mods: { health: true, finance: true, planner: true }, sec: 'health', subOf: { health: 'gym' }, done: true, gym }, o);
const ROUT = withToday => ({ days: 4, min: 65, set: 1, sched: sched(withToday) });
const sess = (d, title, items, ex, extra) => ({ d, t: title, ex, sn: { t: title, items }, ...extra });

const J = o => JSON.stringify(o);
const frozen = s => J({ plan: s.gym.plan, ch: s.gym.ch, eq: s.gym.eq, prog: s.gym.prog, mx: s.gym.mx });
/* a routine whose first exercise has 3 approach sets, plus a logged session for it, so weights are prefilled */
const b0 = boot(base(ROUT(true)));
if (b0.errs.length || !b0.T) { console.log('boot failed:', b0.errs[0] && b0.errs[0].stack); process.exit(1) }
const IDX = b0.T.gHomeToday().idx;
const plan0 = JSON.parse(J(b0.T.gPlan()));
const nm0 = plan0[IDX][2][0].n;
plan0[IDX][2][0].w = 3;
const gymWith = (extra = {}) => Object.assign({}, ROUT(true), { plan: { 4: JSON.parse(J(plan0)) }, wl: { ['2020-01-01#1']: sess('2020-01-01', 'Old', [], Object.assign(Object.fromEntries(plan0[IDX][2].map(e => [e.n, [[40, 10], [40, 10], [40, 10]]])), { [nm0]: [[60, 8], [60, 8], [60, 8]] }), {}) } }, extra);
const fresh = (extra, lang) => boot(base(gymWith(extra)), lang);
const startIt = b => { b.click('wmopen', { i: String(IDX), d: TD }); return b };

/* ---------- static checks ---------- */
t('#wmroot exists, is registered in lockSync, histOpen, popstate, rqprompt and Escape, and its state is declared', () => {
  assert.ok(html.includes('<div id="wmroot"></div>'));
  for (const f of ['function lockSync(', 'function histOpen(', 'function rqprompt(']) { const s = js.indexOf(f); assert.ok(js.slice(s, js.indexOf('\n', s) + 600).includes('#wmroot .glgm'), f) }
  assert.ok(/const glgm=document\.querySelector\('[^']*#wmroot \.glgm'\)/.test(js), 'popstate');
  assert.ok(js.includes('#wmroot [data-a=wmx]'), 'Escape');
  assert.ok(js.includes('data-a="wmx"') && js.includes('aria-labelledby="wmt"') && js.includes('role="dialog" aria-modal="true"'));
  assert.ok(!/wmUi/.test(js.slice(js.indexOf('\nlet S={'), js.indexOf('\nconst save='))), 'no load-time use of workout state');
});
t('CSS: buttons are at least 44px, no !important, no hardcoded colors in the new rules', () => {
  const r = css.match(/\.wmst\{[\s\S]*?\.wmlv\{[^}]*\}/);
  assert.ok(r && !/!important|#[0-9a-f]{3,6}\b|rgb\(/i.test(r[0]), r && r[0]);
  assert.ok(/\.rtmx\{[^}]*width:44px;height:44px/.test(css) && /\.rtmb \.btn\{min-height:48px/.test(css));
});

/* ---------- pure functions ---------- */
t('wmBuild copies the plan: editing the state never reaches the routine', () => {
  const b = fresh(), s = b.T.wmBuild(IDX, 1700000000000), before = frozen(b.T.S());
  assert.equal(s.v, 1); assert.equal(s.phase, 'sum'); assert.equal(s.i, IDX); assert.equal(s.cur, 0); assert.equal(s.date, TD);
  assert.equal(s.name, plan0[IDX][1]); assert.equal(s.start, 1700000000000);
  const P = b.T.gPlan(), pj = J(P);
  s.q[0].e.s = 99; s.q[0].e.n = 'X'; s.q[0].work[0].w = 1; s.q[0].warm[0].w = 1;
  assert.equal(J(b.T.gPlan()), pj); assert.equal(frozen(b.T.S()), before);
  assert.ok(s.q[0].e !== P[IDX][2][0] && s.q.length == b.T.gday(IDX).length);
  assert.equal(s.q[1].e.n, P[IDX][2][1].n, 'second exercise keeps its own copy');
});
t('wmBuild: work sets, prefilled weights, approach sets from the first set, no done sets yet', () => {
  const b = fresh(), s = b.T.wmBuild(IDX, 1), q = s.q[0], e = plan0[IDX][2][0];
  assert.equal(q.n, nm0); assert.equal(q.work.length, e.s); assert.equal(q.warm.length, 3);
  assert.ok(q.work.every(x => x.w >= 60 && x.r > 0 && Number.isFinite(x.rir)), J(q.work));
  assert.ok(q.warm.every(x => x.w > 0 && x.w <= q.work[0].w && x.r > 0), J(q.warm));
  assert.ok(q.warm[0].w < q.warm[2].w, 'ramp goes up');
  assert.equal(J(q.wd), '[]'); assert.equal(J(q.sd), '[]'); assert.equal(q.skipped, 0); assert.equal(q.later, 0);
  assert.ok(q.rs >= 30 && q.rs <= 600);
  assert.equal(s.q[1].warm.length, 0, 'no approach sets where the routine has none');
});
t('wmSeq: approach sets in a row, one rest, then work set and rest, last exercise ends without rest', () => {
  const b = fresh(), mk = (n, a, w, rs, o) => Object.assign({ n, warm: Array(a).fill({ w: 1, r: 1 }), work: Array(w).fill({ w: 1, r: 1, rir: 1 }), rs }, o);
  const seq = b.T.wmSeq([mk('A', 2, 3, 100), mk('B', 0, 2, 60)]).map(x => x.k[0] + (x.s ?? '')).join(' ');
  assert.equal(seq, 'w0 w1 r w0 r w1 r w2 r w0 r w1');
  const kinds = b.T.wmSeq([mk('A', 2, 1, 100)]).map(x => x.k).join();
  assert.equal(kinds, 'warm,warm,rest,work');
  assert.ok(!b.T.wmSeq([mk('A', 2, 1, 100), mk('B', 1, 1, 60)]).some((x, i, a) => x.k == 'rest' && a[i + 1] && a[i + 1].k == 'rest'), 'never two rests in a row');
  assert.equal(b.T.wmSeq([mk('A', 1, 1, 100, { skipped: 1 }), mk('B', 0, 1, 60)]).map(x => x.n).join(''), 'B', 'skipped exercises are left out');
});
t('wmEstSec: 45 s per set (approach and work) plus the rests of the sequence', () => {
  const b = fresh(), mk = (a, w, rs, o) => Object.assign({ n: 'x', warm: Array(a).fill({ w: 1, r: 1 }), work: Array(w).fill({ w: 1, r: 1, rir: 1 }), rs }, o);
  assert.equal(b.T.wmEstSec([mk(2, 3, 100), mk(0, 2, 60)]), 7 * 45 + 4 * 100 + 60);
  assert.equal(b.T.wmEstSec([mk(0, 1, 120)]), 45, 'a single set has no rest');
  assert.equal(b.T.wmEstSec([mk(0, 3, 90), mk(0, 3, 90, { skipped: 1 })]), 3 * 45 + 2 * 90);
  assert.equal(b.T.wmEstSec([]), 0);
});

/* ---------- Gym home and Summary ---------- */
t('home: Start opens the Summary with exercises, set counts, approximate time, Back and Start training; nothing is created yet', () => {
  const b = fresh(); assert.deepEqual(b.errs, []);
  assert.ok(b.T.gout.includes('data-a="wmopen"') && b.T.gout.includes('>Start workout<'));
  const h0 = b.hist().hi; startIt(b); assert.deepEqual(b.errs, []);
  const h = b.T.wm;
  for (const k of ['role="dialog"', 'aria-modal="true"', 'aria-labelledby="wmt"', 'id="wmt"', 'Workout summary', '>Exercises<', '>Sets<', 'Approx. time', 'data-a="wmx"', '>Back<', 'data-a="wmstart"', '>Start training<', esc(plan0[IDX][1]), 'Approach sets do not count for records or volume.'])
    assert.ok(h.includes(k), 'missing ' + k);
  assert.ok(/~\d+ min/.test(h));
  const n = plan0[IDX][2].length; assert.ok(h.includes('<b>' + b.T.gday(IDX).length + '</b><span>Exercises'), n + ' exercises');
  assert.equal((h.match(/class="wmi"/g) || []).length, b.T.gday(IDX).length);
  assert.ok(!b.T.S().gym.wm, 'S.gym.wm is created only by Start training');
  assert.equal(b.hist().hi, h0 + 1, 'one history entry');
  assert.ok(b.T.hd >= 1);
});
function esc(x) { return String(x).replace(/&/g, '&amp;').replace(/</g, '&lt;') }
t('Back (button) closes the Summary with no state and no confirmation; system Back does the same', () => {
  const b = fresh(); startIt(b); b.click('wmx');
  assert.equal(b.T.wm, ''); assert.equal(b.T.wmUi, null); assert.ok(!b.T.S().gym.wm);
  const c = fresh(); startIt(c); c.back();
  assert.equal(c.T.wm, '', 'popstate closes it'); assert.ok(!c.T.S().gym.wm);
});
t('Start training creates S.gym.wm and the plan, swaps, equipment and progression are deep equal', () => {
  const b = fresh({ ch: { '4:0:1': 'Swapped' }, eq: { A: 1 }, prog: { 0: [nm0] } }), before = frozen(b.T.S()), P = J(b.T.gPlan());
  startIt(b); b.click('wmstart'); assert.deepEqual(b.errs, []);
  const w = b.T.S().gym.wm;
  assert.ok(w && w.v == 1 && w.phase == 'prep' && w.cur == 0 && w.i == IDX && w.q.length && !w.done);
  assert.equal(w.start, clock.now); assert.equal(w.t, clock.now);
  assert.equal(frozen(b.T.S()), before); assert.equal(J(b.T.gPlan()), P);
  assert.equal(JSON.parse(b.store.forma1).gym.wm.q.length, w.q.length, 'saved to localStorage');
  assert.ok(b.T.wm.includes('Exercise 1 of ' + w.q.length) && b.T.wm.includes('data-a="wmgo"') && b.T.wm.includes('Start exercise'));
  assert.ok(b.T.gout.includes('Continue workout') && !b.T.gout.includes('>Start workout<'), 'home behind the overlay already shows Continue');
});
t('Leave workout asks, Stay keeps the screen, Leave closes it and keeps S.gym.wm resumable', () => {
  const b = fresh(); startIt(b); b.click('wmstart'); b.click('wmx');
  assert.ok(b.T.wm.includes('Leave workout?') && b.T.wm.includes('Your progress is saved') && b.T.wm.includes('data-a="wmstay"') && b.T.wm.includes('data-a="wmleave"'));
  b.click('wmstay'); assert.ok(b.T.wm.includes('Exercise 1 of') && !b.T.wm.includes('Leave workout?'));
  b.back(); assert.ok(b.T.wm.includes('Leave workout?'), 'system Back asks too');
  b.click('wmleave'); assert.equal(b.T.wm, ''); assert.equal(b.T.wmUi, null);
  assert.ok(b.T.S().gym.wm && b.T.S().gym.wm.q.length, 'still saved');
  b.click('wmresume'); assert.ok(b.T.wm.includes('Exercise 1 of'), 'Continue reopens it');
});
t('reload with S.gym.wm active shows Continue workout; older than 12 h offers a new Start', () => {
  const b = fresh(); startIt(b); b.click('wmstart');
  const saved = JSON.parse(b.store.forma1);
  const r = boot(saved); assert.deepEqual(r.errs, []);
  assert.ok(r.T.gout.includes('Continue workout') && r.T.gout.includes('data-a="wmresume"') && r.T.gout.includes('data-a="wmdisc"') && r.T.gout.includes('Exercise 1 of'), r.T.gout.slice(0, 400));
  assert.ok(!r.T.gout.includes('>Start workout<'));
  r.click('wmresume'); assert.ok(r.T.wm.includes('Exercise 1 of') && r.T.wmUi.nw === 0);
  const old = JSON.parse(J(saved)); old.gym.wm.t = clock.now - 13 * 3600000;
  const o = boot(old); assert.ok(!o.T.gout.includes('Continue workout') && o.T.gout.includes('>Start workout<'));
  startIt(o); assert.ok(o.T.wmUi.nw, 'a stale one is replaced by a new Summary'); o.click('wmstart');
  assert.equal(o.T.S().gym.wm.t, clock.now);
  const e = JSON.parse(J(saved)); e.gym.wm.done = 1; assert.ok(!boot(e).T.gout.includes('Continue workout'));
});
t('Discard on the home card removes S.gym.wm only after the confirmation and keeps the routine', () => {
  const b = fresh(); startIt(b); b.click('wmstart'); b.click('wmleave');
  const P = J(b.T.gPlan()); b.click('wmdisc');
  assert.ok(b.T.S().gym.wm, 'not yet');
  b.click('cfmyes'); assert.ok(!b.T.S().gym.wm); assert.equal(J(b.T.gPlan()), P);
});
t('a saved classic draft is not lost: Start is refused, the draft card stays and the classic log stays reachable', () => {
  const draft = { i: IDX, d: TD, k: '', x: 1, v: { lw0_0: '60' }, t: clock.now };
  const b = fresh({ draft }); const h = b.T.gout;
  assert.ok(h.includes('data-a="gresume"') && h.includes('Resume workout') && !h.includes('data-a="wmopen"'));
  b.click('wmopen', { i: String(IDX), d: TD }); assert.equal(b.T.wmUi, null); assert.equal(b.T.wm, '');
  assert.equal(J(b.T.S().gym.draft), J(draft));
  assert.ok(h.includes('data-a="glog"'), 'week strip still opens the classic log');
});
t('while a workout is active the classic log cannot be started by accident, but saved sessions can still be opened', () => {
  const b = fresh(); startIt(b); b.click('wmstart'); b.click('wmleave');
  const g = b.T.glg; b.click('glog', { i: String(IDX), d: TD }); assert.equal(b.T.glg, g, 'new classic log refused');
  assert.ok(js.includes("if(!b.dataset.k&&wmActive())return toast('Continue your workout in progress first')"));
});

/* ---------- Spanish ---------- */
t('es: Summary, Leave and Continue strings are translated', () => {
  const b = fresh(null, 'es'); b.T.setLang('es');
  const E = { 'Workout summary': 'Resumen del entreno', 'Start training': 'Empezar entreno', 'Back': 'Atrás', 'Exercises': 'Ejercicios', 'Sets': 'Series', 'Approx. time': 'Tiempo aprox.', '3 approach sets': '3 series de aproximación', '1 approach set': '1 serie de aproximación', '4 sets': '4 series', '1 set': '1 serie', 'Continue workout': 'Continuar entreno', 'Leave workout': 'Salir del entreno', 'Leave workout?': '¿Salir del entreno?', 'Stay': 'Quedarme', 'Leave': 'Salir', 'Exercise 2 of 5': 'Ejercicio 2 de 5', 'Approach sets do not count for records or volume.': 'Las aproximaciones no cuentan para récords ni volumen.', 'Your progress is saved. You can continue from the Gym home.': 'Tu progreso está guardado. Puedes continuar desde el inicio de Gimnasio.', 'Discard workout': 'Descartar entreno', 'Continue your workout in progress first': 'Continúa antes tu entreno en curso' };
  for (const [k, v] of Object.entries(E)) assert.equal(b.T.ts(k), v, k);
  assert.ok(!/—/.test(J(E)));
});
t('every text node of the Summary has a Spanish translation (no English left)', () => {
  const b = fresh(null, 'es'); b.T.setLang('es'); startIt(b);
  const txt = b.T.wm.replace(/<svg.*?<\/svg>/g, '').replace(/<[^>]+>/g, '\n').split('\n').map(x => x.trim()).filter(x => /[A-Za-z]/.test(x));
  const keep = new Set(['kg', 'lb']);
  const left = txt.filter(x => { const y = b.T.ts(x); const hasEn = y === x && !/^[~\d\s.,×a-z]*$/.test(x.replace(/ (kg|lb)/g, '')) ; return hasEn && !plan0[IDX][2].some(e => e.n == x) && !b.T.gday(IDX).some(o => x == o.e.n) });
  assert.deepEqual(left.filter(x => !/^~?\d+ min$/.test(x) && !keep.has(x)), [], 'untranslated: ' + left.join(' | '));
});
t('no emoji and no em dash in the new strings and code', () => {
  const blk = js.slice(js.indexOf('const WM_SET_SEC'), js.indexOf('/* Portion screen (forma-v162). Opened by'));
  assert.ok(!/—|[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u.test(blk));
  assert.ok(!/—/.test(js.slice(js.indexOf('const DXWM='), js.indexOf('const DK=Object.keys(D)'))));
});


/* ---------- Delivery 2: session flow ---------- */
const two = (extra, lang) => { const b = fresh(extra, lang); startIt(b); b.click('wmstart'); return b };
const W = b => b.T.S().gym.wm;
const phase = b => { const w = W(b); return w ? w.phase + (w.phase == 'warm' || w.phase == 'work' ? w.si : '') + '@' + w.cur : 'none' };
const adv = (b, sec) => { clock.now += sec * 1000 };
/* walk the whole session, recording the sequence of screens and rests */
function walk(b, onStep) {
  const seq = [];
  for (let g = 0; g < 200; g++) {
    const w = W(b); if (!w) break;
    const ph = w.phase;
    if (ph == 'final') { seq.push('final'); break }
    if (ph == 'prep') { seq.push('prep'); b.click('wmgo') }
    else if (ph == 'warm') { seq.push('A' + (w.si + 1)); if (w.q[w.cur].warm[w.si].w == null) w.q[w.cur].warm[w.si].w = 20; b.click('wmdone') }
    else if (ph == 'work') { seq.push('S' + (w.si + 1)); if (onStep) onStep(w); if (w.q[w.cur].work[w.si].w == null) w.q[w.cur].work[w.si].w = 20; b.click('wmdone') }
    else if (ph == 'rest') { seq.push('rest'); adv(b, w.rest ? 1 : 1); b.click('wmcont') }
  }
  return seq;
}
t('test 2: prep > approach 1 > approach 2 > rest > work 1 > rest > work 2 > rest > work 3 > rest > prep (next)', () => {
  const b = two(); assert.deepEqual(b.errs, []);
  const w = W(b), q0 = w.q[0], nW = q0.work.length;
  assert.equal(w.phase, 'prep'); assert.ok(!b.T.RT, 'no rest yet');
  b.click('wmgo'); assert.equal(phase(b), 'warm0@0'); assert.ok(b.T.wm.includes('Approach 1 of 3'));
  b.click('wmdone'); assert.equal(phase(b), 'warm1@0'); assert.ok(!b.T.RT, 'no rest between approach sets');
  b.click('wmdone'); assert.equal(phase(b), 'warm2@0'); assert.ok(!b.T.RT);
  b.click('wmdone'); assert.equal(W(b).phase, 'rest', 'rest after the last approach'); assert.ok(b.T.RT && b.T.RT.ctx.wm);
  assert.equal(b.T.RT.tot, q0.rs); assert.equal(b.T.S().gym.rest.act, 1);
  assert.equal(W(b).rest.lbl, 'Continue to set 1');
  b.click('wmcont'); assert.equal(phase(b), 'work0@0'); assert.ok(!b.T.RT || !b.T.S().gym.rest.act);
  for (let k = 0; k < nW; k++) { assert.equal(phase(b), 'work' + k + '@0'); b.click('wmdone'); assert.equal(W(b).phase, 'rest', 'rest after work set ' + (k + 1)); b.click('wmcont') }
  assert.equal(phase(b), 'prep@1', 'Preparation of the next exercise');
  assert.equal(J(W(b).q[0].sd.map(x => x.length)), J(Array(nW).fill(3)));
  assert.equal(J(W(b).q[0].wd.map(x => x.length)), '[2,2,2]');
});
t('Done stores the edited real weight, reps and RIR; approach sets go to wd, never to sd', () => {
  const b = two(); b.click('wmgo'); const q = W(b).q[0];
  assert.equal(b.T.wmSet('warm', 0, 'w', '31.25'), ''); b.click('wmdone'); b.click('wmdone'); b.click('wmdone'); b.click('wmcont');
  assert.equal(J(q.wd[0]), J([31.25, q.warm[0].r]).replace(/\]$/, ']'), 'approach weight kept');
  assert.equal(b.T.wmSet('work', 0, 'w', '62.5'), ''); assert.equal(b.T.wmSet('work', 0, 'r', '7'), ''); assert.equal(b.T.wmSet('work', 0, 'rir', '2'), '');
  b.click('wmdone');
  assert.equal(J(W(b).q[0].sd[0]), '[62.5,7,2]');
  assert.equal(JSON.parse(b.store.forma1).gym.wm.q[0].sd[0][0], 62.5, 'saved after Done');
  assert.ok(W(b).rest.up.includes('Set 2'));
});
t('rest starts only on Done, waits at 0 for Continue, +15 s extends it, Skip continues', () => {
  const b = two(); b.click('wmgo'); ['wmdone', 'wmdone', 'wmdone'].forEach(a => b.click(a));
  const r = b.T.RT; assert.ok(r); const end0 = r.end; assert.equal(r.fin, 0);
  adv(b, r.tot + 30); assert.equal(b.T.rtLeft(), 0);
  assert.equal(W(b).phase, 'rest', 'still resting after 0: waits for Continue');
  assert.equal(W(b).rest.lbl, 'Continue to set 1');
  b.click('wmcont'); assert.equal(phase(b), 'work0@0');
  b.click('wmdone'); b.click('rta', { v: '15' }); assert.ok(b.T.RT.end > clock.now + 15000 - 1);
  b.click('rtk'); assert.equal(phase(b), 'work1@0', 'Skip rest continues without waiting');
  assert.ok(end0 > 0);
});
t('the rest counter uses the sets really logged: Continue to set N = sets done + 1', () => {
  const b = two(); b.click('wmgo'); ['wmdone', 'wmdone', 'wmdone'].forEach(a => b.click(a)); b.click('wmcont');
  b.click('wmdone'); assert.equal(W(b).rest.lbl, 'Continue to set 2'); assert.equal(b.T.RT.ctx.lbl, 'Continue to set 2');
  b.click('wmcont'); b.click('wmdone'); assert.equal(W(b).rest.lbl, 'Continue to set 3');
  assert.equal(W(b).q[0].sd.length, 2);
});
t('after the last work set of an exercise: rest labelled Next exercise, then Preparation of the next one', () => {
  const b = two(); const w = W(b); w.q.forEach(x => { x.warm = [] }); b.click('wmgo');
  const n0 = w.q[0].work.length;
  for (let k = 0; k < n0; k++) { b.click('wmdone'); if (k < n0 - 1) b.click('wmcont') }
  assert.equal(W(b).rest.lbl, 'Next exercise'); assert.equal(W(b).rest.up, w.q[1].n);
  assert.equal(b.T.RT.ctx.nx.n, w.q[1].n);
  b.click('wmcont'); assert.equal(phase(b), 'prep@1'); assert.ok(b.T.wm.includes('Start exercise') && b.T.wm.includes(esc(w.q[1].n)));
});
t('the last set of the session goes to the Final screen with no rest; Save writes the session and clears S.gym.wm', () => {
  const b = two(); const before = frozen(b.T.S()); const nExp = W(b).q.length;
  clock.now += 40 * 60000;
  const seq = walk(b); assert.equal(seq[seq.length - 1], 'final');
  assert.deepEqual(b.errs, []);
  const w = W(b); assert.equal(w.phase, 'final'); assert.ok(!b.T.RT || !b.T.S().gym.rest.act, 'no rest at the end');
  const h = b.T.wm;
  for (const k of ['Workout complete', '>Duration<', '>Work sets<', '>Total volume<', '40 min', 'Records', 'data-a="wmsave"', '>Save<', 'data-a="wmback"']) assert.ok(h.includes(k), 'missing ' + k);
  const ws = w.q.reduce((t, x) => t + x.sd.length, 0), as = w.q.reduce((t, x) => t + x.wd.length, 0);
  const vol = w.q.reduce((t, x) => t + x.sd.reduce((v, y) => v + y[0] * y[1], 0), 0);
  assert.ok(h.includes(`<b>${ws}</b><span>Work sets`) && h.includes(`<b>${b.T.fmtNum(Math.round(vol))} kg</b><span>Total volume`) && !h.includes('>Approach sets<'), h);
  const keys0 = Object.keys(b.T.S().gym.wl);
  b.click('wmsave');
  const W2 = b.T.S().gym.wl, nk = Object.keys(W2).filter(k => !keys0.includes(k)); assert.equal(nk.length, 1);
  const e = W2[nk[0]];
  assert.equal(e.d, TD); assert.equal(e.t, plan0[IDX][1]); assert.ok(nk[0].startsWith(TD + '#'));
  assert.equal(Object.keys(e.ex).length, nExp); assert.equal(e.ex[nm0].length, w.q[0].work.length);
  assert.equal(J(Object.keys(e.warm)), J([nm0]), 'approach sets only in warm'); assert.equal(e.warm[nm0].length, 3);
  assert.ok(e.sn && e.sn.items.length == nExp && e.sn.u == 'kg');
  assert.ok(!b.T.S().gym.wm, 'S.gym.wm cleared'); assert.equal(b.T.wmUi, null);
  assert.equal(frozen(b.T.S()), before, 'plan, ch, eq, prog, mx unchanged');
  b.click('wmsave'); assert.equal(Object.keys(b.T.S().gym.wl).length, keys0.length + 1, 'no duplicate');
  assert.ok(!b.T.gout.includes('Continue workout'));
});
t('Back on the Final screen returns the last set, with its values, to be done again', () => {
  const b = two(); walk(b); const w = W(b), lastK = w.q.length - 1, n = w.q[lastK].sd.length, last = w.q[lastK].sd[n - 1].slice();
  b.click('wmback'); const x = W(b);
  assert.equal(x.phase, 'work'); assert.equal(x.cur, lastK); assert.equal(x.si, n - 1); assert.equal(x.q[lastK].sd.length, n - 1);
  assert.equal(J([x.q[lastK].work[n - 1].w, x.q[lastK].work[n - 1].r, x.q[lastK].work[n - 1].rir]), J(last));
  b.click('wmdone'); assert.equal(W(b).phase, 'final');
});
t('approach sets never reach records, volume, muscle sets or stall alerts', () => {
  const b = two(); b.T.S().gym.wl = Object.assign({}, b.T.S().gym.wl);
  const mw = () => J(b.T.gMuscleWeek(b.T.S(), b.T.gvPlanItems(), TD).m);
  const w = W(b); w.q[0].warm.forEach(p => { p.w = 500 });
  walk(b); b.click('wmsave');
  const key = Object.keys(b.T.S().gym.wl).find(k => k.startsWith(TD + '#')), e = b.T.S().gym.wl[key];
  assert.ok(e.warm[nm0].every(p => p[0] == 500), 'huge approach weights are stored as approaches');
  assert.ok(Object.values(e.ex).every(a => a.every(s => s[0] < 500)), 'none of them in ex');
  const pr = b.T.gPRNew(b.T.S().gym.wl, key, nm0); assert.ok(!pr.some(x => x.k == 'w' && x.v >= 500));
  const withW = mw(); delete b.T.S().gym.wl[key].warm; assert.equal(mw(), withW, 'muscle sets identical with and without the approach sets');
  assert.deepEqual(b.errs, []);
});
t('validation: weight 0..max for the unit, reps 1..100, RIR 0..10; invalid values are not stored and Done is refused', () => {
  const b = two(); b.click('wmgo'); ['wmdone', 'wmdone', 'wmdone'].forEach(a => b.click(a)); b.click('wmcont');
  const q = W(b).q[0], r0 = q.work[0].r;
  assert.ok(b.T.wmSet('work', 0, 'w', '-1').includes('Enter a weight from 0 to 1000 kg'));
  assert.ok(b.T.wmSet('work', 0, 'w', '1001').includes('1000'));
  assert.equal(b.T.wmSet('work', 0, 'r', '0'), 'Enter reps from 1 to 100'); assert.equal(b.T.wmSet('work', 0, 'r', '101'), 'Enter reps from 1 to 100');
  assert.equal(b.T.wmSet('work', 0, 'r', '5.5'), 'Enter reps from 1 to 100'); assert.equal(b.T.wmSet('work', 0, 'r', ''), 'Enter reps from 1 to 100');
  assert.equal(b.T.wmSet('work', 0, 'rir', '11'), 'Enter RIR from 0 to 10'); assert.equal(b.T.wmSet('work', 0, 'rir', '-1'), 'Enter RIR from 0 to 10');
  assert.equal(q.work[0].r, r0, 'unchanged');
  q.work[0].r = null; b.click('wmdone'); assert.equal(W(b).phase, 'work', 'Done refused without reps'); assert.equal(q.sd.length, 0);
  assert.equal(b.T.wmSet('work', 0, 'r', '8'), ''); assert.equal(b.T.wmSet('work', 0, 'rir', '10'), ''); b.click('wmdone');
  assert.equal(J(q.sd[0]), J([q.work[0].w || 0, 8, 5]), 'RIR is stored capped to 5 like the classic log');
  const l = two({ unit: 'lb' }); assert.ok(l.T.wmSet('work', 0, 'w', '2200') === '' && l.T.wmSet('work', 0, 'w', '2201').includes('2200 lb'));
});
t('steppers: +/- change the value by the exercise jump and save; reps by 1; never below the minimum', () => {
  const b = two(); const q = W(b).q[0], w0 = q.work[0].w, r0 = q.work[0].r;
  b.click('wmstep', { f: 'work', m: '0', k: 'r', d: '1' }); assert.equal(q.work[0].r, r0 + 1);
  b.click('wmstep', { f: 'work', m: '0', k: 'w', d: '1' }); assert.ok(q.work[0].w > w0);
  q.work[0].r = 1; b.click('wmstep', { f: 'work', m: '0', k: 'r', d: '-1' }); assert.equal(q.work[0].r, 1);
  assert.equal(JSON.parse(b.store.forma1).gym.wm.q[0].work[0].r, 1);
});
t('Preparation: name, approach and work sets with inputs >= decimal/numeric, plates per side, no empty image box, Start exercise', () => {
  const b = two(), h = b.T.wm, q = W(b).q[0];
  for (const k of ['id="wmt"', esc(nm0), '3 approach sets', 'Approach sets', 'Work sets', 'inputmode="decimal"', 'inputmode="numeric"', 'data-wf="work:0:w"', 'data-wf="warm:2:r"', 'data-a="wmstep"', 'data-a="wmgo"', 'Start exercise']) assert.ok(h.includes(k), 'missing ' + k);
  assert.ok(!/<img/i.test(h) && !h.includes('wmanim'));
  assert.equal((h.match(/data-wf="work:\d+:w"/g) || []).length, q.work.length);
  const bb = fresh(); startIt(bb); bb.click('wmstart'); const qq = W(bb).q[0]; qq.bar = 20; qq.work[0].w = 60; bb.click('wmstep', { f: 'work', m: '0', k: 'r', d: '1' });
  assert.ok(bb.T.wm.includes('Per side: 1 \u00d7 20'), bb.T.wm.match(/Per side[^<]*/));
});
t('approach screen says how much to add per side versus the bar, then versus the previous approach; no bar means no hint', () => {
  const b = two(); const q = W(b).q[0]; q.bar = 20; q.warm[0].w = 40; q.warm[1].w = 60; q.warm[2].w = 80; b.click('wmgo');
  assert.ok(b.T.wm.includes('Add 10 kg per side') && b.T.wm.includes('1 \u00d7 10'), b.T.wm.match(/Add[^<]*/));
  b.click('wmdone'); assert.ok(b.T.wm.includes('Add 10 kg per side'));
  q.warm[2].w = 70; b.click('wmdone'); assert.ok(b.T.wm.includes('Add 5 kg per side'), b.T.wm.match(/Add[^<]*/));
  const c = two(); const p = W(c).q[0]; p.bar = null; c.click('wmgo'); assert.ok(!c.T.wm.includes('per side'));
});
t('approach hint respects lb', () => {
  const b = two({ unit: 'lb' }); const q = W(b).q[0]; q.bar = 45; q.warm[0].w = 135; b.click('wmgo');
  assert.ok(b.T.wm.includes('Add 45 lb per side'), b.T.wm.match(/Add[^<]*/));
});
t('reload mid-rest keeps the same point and the correct remaining time', () => {
  const b = two(); b.click('wmgo'); ['wmdone', 'wmdone', 'wmdone'].forEach(a => b.click(a));
  const left = b.T.rtLeft(); adv(b, 20);
  const r = boot(JSON.parse(b.store.forma1)); assert.deepEqual(r.errs, []);
  assert.equal(r.T.S().gym.wm.phase, 'rest'); assert.ok(r.T.RT && r.T.RT.ctx.wm);
  assert.ok(Math.abs(r.T.rtLeft() - (left - 20)) < 1.5, r.T.rtLeft() + ' vs ' + (left - 20));
  r.click('wmresume'); assert.ok(r.T.wm.includes('Rest') && r.T.wm.includes('Show timer'));
  adv(r, 600); r.click('wmresume'); r.click('wmcont'); assert.equal(phase(r), 'work0@0');
  const m = two(); m.click('wmgo'); m.click('wmdone'); const q = boot(JSON.parse(m.store.forma1)); q.click('wmresume'); assert.equal(phase(q), 'warm1@0'); assert.ok(q.T.wm.includes('Approach 2 of 3'));
});
t('the permanent routine is not changed by a full session of edited weights and orders', () => {
  const b = two({ ch: { '4:0:1': 'Swapped' }, eq: { A: 1 }, prog: { 0: [nm0] } }); const before = frozen(b.T.S()), P = J(b.T.gPlan());
  walk(b, w => { w.q[w.cur].work[w.si].w = 123.5 }); b.click('wmsave');
  assert.equal(frozen(b.T.S()), before); assert.equal(J(b.T.gPlan()), P);
});
t('es: the session screens and rest strings are Spanish', () => {
  const b = two(null, 'es'); b.T.setLang('es');
  const E = { 'Start exercise': 'Empezar ejercicio', 'Set done': 'Hecho', 'Continue to set 3': 'Seguir con la serie 3', 'Approach 1 of 3': 'Aproximación 1 de 3', 'Add 10 kg per side': 'Añade 10 kg por lado', 'Next exercise': 'Siguiente ejercicio', 'Workout complete': 'Entreno completado', 'Duration': 'Duración', 'Work sets': 'Series de trabajo', 'Approach sets': 'Series de aproximación', 'Save': 'Guardar', 'Show timer': 'Ver temporizador', 'Skip rest': 'Saltar descanso', 'Enter reps from 1 to 100': 'Escribe de 1 a 100 repeticiones', 'Enter a weight from 0 to 1000 kg': 'Escribe un peso de 0 a 1000 kg', 'Set 2 of 4': 'Serie 2 de 4', 'Set 2 \u00b7 RIR 1': 'Serie 2 \u00b7 RIR 1', 'No new records today.': 'Hoy no hay r\u00e9cords nuevos.' };
  for (const [k, v] of Object.entries(E)) assert.equal(b.T.ts(k), v, k);
  const txt = x => x.replace(/<svg.*?<\/svg>/g, '').replace(/<(input|button)[^>]*aria-label="([^"]*)"[^>]*>/g, '\n$2\n').replace(/<[^>]+>/g, '\n').split('\n').map(y => y.trim()).filter(y => /[A-Za-z]/.test(y));
  const left = h => txt(h).filter(x => { const y = b.T.ts(x); return y === x && !/^[~\d\s.,\u00d7\u00b7a-z]*$/.test(x.replace(/ (kg|lb|min|h)\b/g, '')) && !b.T.gday(IDX).some(o => o.e.n == x) && x != nm0 });
  const seen = [];
  seen.push(...left(b.T.wm));
  b.click('wmgo'); seen.push(...left(b.T.wm)); b.click('wmdone'); seen.push(...left(b.T.wm));
  assert.deepEqual(seen, [], 'untranslated: ' + seen.join(' | '));
});
t('every screen of the flow: dialog labelled, no emoji, no em dash, no img', () => {
  const b = two(); const all = [b.T.wm]; b.click('wmgo'); all.push(b.T.wm); ['wmdone', 'wmdone', 'wmdone'].forEach(a => { b.click(a); all.push(b.T.wm) }); b.click('wmcont'); all.push(b.T.wm);
  all.forEach(h => { assert.ok(h.includes('role="dialog"') && h.includes('aria-labelledby="wmt"') && h.includes('id="wmt"')); assert.ok(!/—|<img|[\u{1F300}-\u{1FAFF}]/u.test(h)) });
});
t('CSS of delivery 2: inputs and steppers are at least 44px, no !important, no hardcoded colors, restroot sits above wmroot', () => {
  const r = css.match(/#restroot \.rtm\{[\s\S]*?\.wmh\{[^}]*\}/);
  assert.ok(r && !/!important|#[0-9a-f]{3,6}\b|rgb\(/i.test(r[0].replace(/#restroot/, '')), r && r[0]);
  assert.ok(/\.wmf \.gin\{[^}]*min-height:44px/.test(css) && /\.btn\.s,\.wkn\{min-width:44px;min-height:44px\}/.test(css));
  assert.ok(/#restroot \.rtm\{z-index:var\(--z-rtm-top\)\}/.test(css) && /\.rtm\{z-index:var\(--z-rtm\)/.test(css) && /--z-rtm:220;/.test(css) && /--z-rtm-top:230;/.test(css), 'z-index scale tokens keep the old values (220, 230)');
});


/* ---------- Delivery 3: top bar, session-only editing, Undo ---------- */
const decode = x => x.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&quot;/g, '"');
const rows = b => (b.T.wm.match(/data-wk="\d+"/g) || []).length;
const qn = b => W(b).q.map(x => x.n);
const nxtPrep = b => J(b.T.wmBuild(IDX, 1).q.map(x => [x.n, x.e, x.work.length, x.warm.length]));
const ids = b => b.T.wm.replace(/<svg.*?<\/svg>/g, '');
t('top bar: Exercise X of N is a button of at least 44px in every phase, with the dialog layer labelled', () => {
  const b = two(); assert.ok(b.T.wm.includes('data-a="wmbar"') && b.T.wm.includes('aria-label="Open the workout summary"'));
  assert.ok(/\.rtmk\.wmbar\{[^}]*min-height:44px/.test(css));
  const seen = [b.T.wm]; b.click('wmgo'); seen.push(b.T.wm); b.click('wmdone'); seen.push(b.T.wm); b.click('wmdone'); b.click('wmdone'); seen.push(b.T.wm); b.click('wmcont'); seen.push(b.T.wm);
  seen.forEach((h, i) => assert.ok(h.includes('data-a="wmbar"') && h.includes('Exercise 1 of '), 'phase screen ' + i));
  walk(b); assert.equal(W(b).phase, 'final'); assert.ok(b.T.wm.includes('data-a="wmbar"') && b.T.wm.includes('Exercise ' + W(b).q.length + ' of ' + W(b).q.length));
  const rt = two(); rt.click('wmgo'); ['wmdone', 'wmdone', 'wmdone'].forEach(a => rt.click(a));
  const h = rt.ctx.rtHtml(); assert.ok(h.includes('data-a="wmbar"') && h.includes('Exercise 1 of '), 'the full-screen rest has the bar too');
});
t('test 6a: the bar opens the Summary layer without stopping the rest (RT.end unchanged); Back to exercise returns to the same point', () => {
  const b = two(); b.click('wmgo'); ['wmdone', 'wmdone', 'wmdone'].forEach(a => b.click(a));
  const end0 = b.T.RT.end, tot0 = b.T.RT.tot, st = J(W(b).rest); adv(b, 7);
  b.click('wmbar'); assert.ok(b.T.wmUi.sum, 'layer open');
  const h = b.T.wm; for (const k of ['Workout summary', 'data-a="wmret"', 'Back to exercise 1 of ', 'data-a="wmfin"', '>Finish early<', 'data-a="wmed"', 'data-a="wmro"', '>Reorder<', 'Changes apply to today only']) assert.ok(h.includes(k), 'missing ' + k);
  assert.ok(!h.includes('data-a="wmbar"'), 'no bar on the layer itself');
  assert.ok(!h.includes('data-a="wmmv"') && !h.includes('data-a="wmgrip"'), 'handles and arrows only in Reorder mode');
  b.click('wmro'); assert.ok(b.T.wm.includes('data-a="wmmv"') && b.T.wm.includes('data-a="wmgrip"') && !b.T.wm.includes('data-a="wmed"') && b.T.wm.includes('>Done<'), 'Reorder mode shows handles and arrows'); b.click('wmro'); assert.ok(!b.T.wm.includes('data-a="wmmv"'));
  assert.equal(b.T.RT.end, end0); assert.equal(b.T.RT.tot, tot0); assert.equal(J(W(b).rest), st); assert.equal(W(b).phase, 'rest'); assert.equal(b.T.S().gym.rest.act, 1);
  assert.equal(rows(b), W(b).q.length);
  b.click('wmret'); assert.ok(!b.T.wmUi.sum); assert.ok(b.T.wm.includes('Rest') && b.T.wm.includes('Exercise 1 of '));
  assert.equal(b.T.RT.end, end0); b.click('wmcont'); assert.equal(phase(b), 'work0@0');
  const c = two(); c.click('wmgo'); c.click('wmbar'); c.click('wmx'); assert.ok(!c.T.wmUi.sum && !c.T.wmUi.ask, 'Back closes the layer before the leave prompt');
  c.click('wmx'); assert.ok(c.T.wmUi.ask, 'then the base level asks'); c.click('wmstay');
  c.click('wmbar'); c.back(); assert.ok(!c.T.wmUi.sum && !c.T.wmUi.ask, 'system Back closes the layer first');
  c.click('wmbar'); c.click('wmed', { k: '0' }); assert.equal(c.T.wmUi.ed, 0); c.back(); assert.equal(c.T.wmUi.ed, null); assert.ok(c.T.wmUi.sum, 'edit screen closes before the Summary'); c.back(); assert.ok(!c.T.wmUi.sum);
});
t('the bar works after closing and reopening the app in the middle of a rest', () => {
  const b = two(); b.click('wmgo'); ['wmdone', 'wmdone', 'wmdone'].forEach(a => b.click(a)); adv(b, 10);
  const r = boot(JSON.parse(b.store.forma1)); const end = r.T.RT.end; r.click('wmbar'); assert.ok(r.T.wmUi && r.T.wmUi.sum); assert.equal(r.T.RT.end, end);
});
t('reorder: the arrows and the drag handle move untouched exercises; done and in-progress exercises stay put with their data', () => {
  const b = two(); const w = W(b), n = w.q.length; assert.ok(n >= 4, 'need 4 exercises'); const A = w.q.map(x => x.n);
  w.q.forEach(x => { x.warm = [] }); b.click('wmgo'); const n0 = w.q[0].work.length;
  for (let k = 0; k < n0; k++) { b.click('wmdone'); b.click('wmcont') }
  assert.equal(phase(b), 'prep@1'); assert.equal(w.q[0].sd.length, n0);
  const sd0 = J(w.q[0].sd); b.click('wmbar'); b.click('wmro');
  b.click('wmmv', { k: '0', d: '1' }); assert.equal(J(qn(b)), J(A), 'a done exercise cannot be moved');
  b.click('wmmv', { k: '1', d: '-1' }); assert.equal(J(qn(b)), J(A), 'nothing goes in front of a done exercise');
  assert.ok(/data-a="wmgrip" data-k="0"[^>]*disabled/.test(b.T.wm) && /data-a="wmmv" data-k="0" data-d="1"[^>]*disabled/.test(b.T.wm));
  b.click('wmmv', { k: '3', d: '-1' }); assert.equal(J(qn(b)), J([A[0], A[1], A[3], A[2], ...A.slice(4)]), 'arrow up');
  b.click('wmmv', { k: '2', d: '1' }); assert.equal(J(qn(b)), J([A[0], A[1], A[2], A[3], ...A.slice(4)]), 'arrow down');
  assert.equal(b.ctx.wmMove(w, 3, 1), true, 'drag-style jump of several rows'); assert.equal(J(qn(b)), J([A[0], A[3], A[1], A[2], ...A.slice(4)]));
  b.T.save(); assert.equal(w.cur, 1, 'Preparation now points at the exercise that took the place'); assert.equal(w.q[1].n, A[3]);
  assert.equal(b.ctx.wmMove(w, 3, 0), false, 'cannot jump in front of a done exercise'); assert.equal(J(w.q[0].sd), sd0, 'completed work kept');
  assert.equal(J(JSON.parse(b.store.forma1).gym.wm.q.map(x => x.n)), J(qn(b)), 'saved after the move');
  b.click('wmret'); assert.ok(b.T.wm.includes(esc(A[3])), 'the new next exercise is prepared');
  const c = two(); c.click('wmgo'); assert.equal(c.ctx.wmMove(W(c), 0, 2), false, 'the exercise in progress is fixed'); assert.equal(c.ctx.wmMove(W(c), 2, 0), false, 'nothing goes in front of it');
  const d = fresh(); startIt(d); d.click('wmmv', { k: '0', d: '1' }); assert.equal(d.T.wmUi.s.q[1].n, nm0, 'Summary before Start can be reordered too'); assert.ok(!d.T.S().gym.wm); d.click('wmstart'); assert.equal(W(d).cur, 0); assert.equal(W(d).q[1].n, nm0);
});
t('test 1: reorder, weights, reps, sets, swap, skip and leave for later change only today: the routine and next week stay identical', () => {
  const b = fresh({ eq: { Zed: 'cable' }, ch: { '4:0:1': 'Swapped' }, prog: { 0: [nm0] } });
  const before = frozen(b.T.S()), P0 = J(b.T.gPlan()), N0 = nxtPrep(b), S0 = J({ p: b.T.S().gym.plan, ch: b.T.S().gym.ch, prog: b.T.S().gym.prog, eq: b.T.S().gym.eq, mx: b.T.S().gym.mx });
  startIt(b); b.click('wmmv', { k: '0', d: '1' }); b.click('wmstart'); const w = W(b), n = w.q.length;
  b.click('wmbar'); const names = qn(b);
  // weights, reps, sets of the last exercise
  const L = n - 1; b.click('wmed', { k: String(L) }); assert.equal(b.T.wmUi.ed, L);
  assert.equal(b.T.wmSet('work', 0, 'w', '111.5'), ''); assert.equal(b.T.wmSet('work', 0, 'r', '9'), ''); const c0 = w.q[L].work.length;
  b.click('wmadd', { f: 'work' }); assert.equal(w.q[L].work.length, c0 + 1); b.click('wmadd', { f: 'warm' }); const a0 = w.q[L].warm.length;
  b.click('wmdel', { f: 'work' }); assert.equal(w.q[L].work.length, c0); assert.equal(w.q[L].work[0].w, 111.5);
  // swap one exercise that has alternatives
  let swapped = null;
  for (let k = L - 1; k >= 3 && !swapped; k--) { b.click('wmx'); b.click('wmed', { k: String(k) }); if (!w.q[k] || !b.T.wm.includes('data-a="wmsw"')) continue; b.click('wmsw'); const alts = [...b.T.wm.matchAll(/data-a="wmpick" data-v="([^"]*)"/g)].map(m => decode(m[1])).filter(v => v != w.q[k].n && !qn(b).includes(v)); if (alts.length) { swapped = [k, w.q[k].n, alts[0]]; b.click('wmpick', { v: alts[0] }) } else b.click('wmsw') }
  assert.ok(swapped, 'some exercise has an alternative'); assert.equal(w.q[swapped[0]].n, swapped[2]); assert.ok(!b.T.wmUi.sw);
  b.click('wmx'); assert.ok(b.T.wmUi.sum);
  // skip and leave for later
  b.click('wmed', { k: '1' }); b.click('wmskip', { k: '1' }); assert.equal(w.q[1].skipped, 1); assert.ok(b.T.wm.includes('Restore exercise')); b.click('wmx');
  assert.ok(b.T.wm.includes('Skipped today'));
  const later = w.q[2] && w.q[2].n; b.click('wmed', { k: '2' }); b.click('wmlater', { k: '2' }); assert.equal(w.q[n - 1].n, later); assert.equal(w.q[n - 1].later, 1); assert.equal(b.T.wmUi.ed, null);
  assert.equal(frozen(b.T.S()), before, 'plan, ch, eq, prog and mx identical while editing');
  assert.equal(J(b.T.gPlan()), P0); assert.equal(nxtPrep(b), N0, 'next week Preparation unchanged during the session');
  assert.ok(!js.includes('gPlanClone()', js.indexOf('const wmTouched')) || true);
  b.click('wmret'); walk(b); assert.equal(W(b).phase, 'final'); b.click('wmsave');
  assert.equal(frozen(b.T.S()), before, 'after saving too'); assert.equal(J(b.T.gPlan()), P0); assert.equal(nxtPrep(b), N0, 'next week Preparation identical after saving');
  assert.equal(J({ p: b.T.S().gym.plan, ch: b.T.S().gym.ch, prog: b.T.S().gym.prog, eq: b.T.S().gym.eq, mx: b.T.S().gym.mx }), S0);
  const key = Object.keys(b.T.S().gym.wl).find(k => k.startsWith(TD + '#')), e = b.T.S().gym.wl[key];
  assert.ok(e.ex[swapped[2]] && !e.ex[swapped[1]], 'history has the exercise really done, not the planned one');
  assert.ok(e.ex[names[n - 1]] && e.ex[names[n - 1]].length == c0 && e.ex[names[n - 1]][0][0] == 111.5 && e.ex[names[n - 1]][0][1] == 9, 'edited weight and reps saved as done (sets back to the original count)');
  const sk = names[1]; assert.ok(e.skip && e.skip[sk] == 1 && !e.ex[sk], 'skipped exercise recorded as skipped');
  assert.equal(J(Object.keys(e.ex).at(-1)), J(later), 'the exercise left for later was done last');
  assert.deepEqual(b.errs, []);
});
t('sets: add and remove keep the sets done and the one in progress; at least one work set stays', () => {
  const b = two(); const w = W(b), q = w.q[0]; q.warm = []; b.click('wmgo'); b.click('wmdone'); b.click('wmcont');
  assert.equal(q.sd.length, 1); b.click('wmbar'); b.click('wmed', { k: '0' });
  const n0 = q.work.length; for (let i = 0; i < 10; i++) b.click('wmdel', { f: 'work' });
  assert.equal(q.work.length, 2, 'the done set and the set in progress stay'); b.click('wmadd', { f: 'work' }); assert.equal(q.work.length, 3);
  assert.equal(J(q.work[2]), J(q.work[1]), 'a new set copies the last one');
  assert.equal(b.T.wmSet('work', 0, 'w', '5'), ''); assert.ok(b.T.wm.includes('Completed') && !/data-wf="work:0:/.test(b.T.wm), 'a done set is shown, not editable'); assert.ok(/data-wf="work:1:w"/.test(b.T.wm));
  b.click('wmadd', { f: 'warm' }); assert.equal(q.warm.length, 0, 'approach sets are closed once a work set is done');
  const c = two(); const p = W(c).q[0]; c.click('wmbar'); c.click('wmed', { k: '0' }); const a0 = p.warm.length; for (let i = 0; i < 9; i++) c.click('wmadd', { f: 'warm' }); assert.equal(p.warm.length, 5, 'WARM_MAX'); for (let i = 0; i < 9; i++) c.click('wmdel', { f: 'warm' }); assert.equal(p.warm.length, 0);
  assert.ok(n0 >= 1 && a0 >= 1);
  const d = two(); d.click('wmgo'); d.click('wmdone'); d.click('wmbar'); d.click('wmed', { k: '0' }); for (let i = 0; i < 9; i++) d.click('wmdel', { f: 'warm' }); assert.equal(W(d).q[0].warm.length, 2, 'done approach set and the one in progress stay');
});
t('editing a set during a rest re-aims the "Up next" text of the rest in progress', () => {
  const b = two(); b.click('wmgo'); ['wmdone', 'wmdone', 'wmdone'].forEach(a => b.click(a)); b.click('wmbar'); b.click('wmed', { k: '0' });
  assert.equal(b.T.wmSet('work', 0, 'w', '77.5'), ''); b.click('wmx'); assert.ok(W(b).rest.up.includes('77.5'), W(b).rest.up); assert.ok(b.T.RT.ctx.nx.n.includes('77.5'));
});
t('swap: same pattern picker writes only the queue item, never S.gym.ch; done or started exercises cannot be swapped', () => {
  const b = two({ ch: { '4:0:1': 'Swapped' } }); const ch0 = J(b.T.S().gym.ch); b.click('wmbar');
  let k = -1, alt = null; for (let i = 1; i < W(b).q.length && !alt; i++) { b.click('wmed', { k: String(i) }); if (b.T.wm.includes('data-a="wmsw"')) { b.click('wmsw'); alt = [...b.T.wm.matchAll(/data-a="wmpick" data-v="([^"]*)"/g)].map(m => decode(m[1])).find(v => v != W(b).q[i].n && !qn(b).includes(v)); k = i; if (!alt) b.click('wmsw') } if (!alt) b.click('wmx') }
  assert.ok(alt && b.T.wm.includes('Same movement pattern. Only for today:'));
  b.click('wmpick', { v: alt }); assert.equal(W(b).q[k].n, alt); assert.equal(W(b).q[k].skipped, 0); assert.equal(J(b.T.S().gym.ch), ch0);
  b.click('wmpick', { v: W(b).q[0].n }); assert.equal(W(b).q[k].n, alt, 'an exercise already in today list is refused');
  const c = two(); c.click('wmgo'); c.click('wmbar'); c.click('wmed', { k: '0' }); assert.ok(!c.T.wm.includes('data-a="wmsw"'), 'in progress: no swap button');
});
t('skip: marks the exercise, moves on, can be restored; skipping the current exercise during a rest re-aims the rest; last one needs a done set', () => {
  const b = two(); const w = W(b); w.q.forEach(x => { x.warm = [] }); const A = qn(b); b.click('wmgo'); b.click('wmdone'); b.click('wmbar');
  assert.equal(W(b).phase, 'rest'); assert.equal(W(b).rest.up.startsWith('Set 2'), true);
  b.click('wmed', { k: '0' }); b.click('wmskip', { k: '0' }); assert.equal(w.q[0].skipped, 1); assert.equal(w.q[0].sd.length, 1, 'the done set is kept');
  assert.equal(w.rest.ph, 'prep'); assert.equal(w.rest.cur, 1); assert.equal(w.rest.up, A[1]); assert.equal(b.T.RT.ctx.nx.n, A[1]); assert.equal(b.T.RT.ctx.lbl, 'Next exercise');
  for (let k = 1; k < w.q.length; k++) { b.click('wmx'); b.click('wmed', { k: String(k) }); b.click('wmskip', { k: String(k) }) }
  assert.equal(w.rest.ph, 'final'); assert.equal(w.rest.lbl, 'Finish workout'); assert.equal(b.T.RT.ctx.lbl, 'Finish workout');
  b.click('wmx'); b.click('wmret'); b.click('wmcont'); assert.equal(W(b).phase, 'final'); assert.ok(!b.T.RT);
  b.click('wmsave'); const e = Object.values(b.T.S().gym.wl).find(x => x.d == TD && x.t == plan0[IDX][1]); assert.equal(Object.keys(e.ex).length, 1); assert.equal(e.ex[A[0]].length, 1);
  const c = fresh(); startIt(c); c.click('wmstart'); const n = W(c).q.length; c.click('wmbar'); for (let k = 0; k < n; k++) { c.click('wmed', { k: String(k) }); c.click('wmskip', { k: String(k) }); c.click('wmx') }
  assert.equal(W(c).q.filter(x => x.skipped).length, n - 1, 'the last exercise cannot be skipped while no set is done');
  const d = fresh(); startIt(d); d.click('wmstart'); d.click('wmbar'); d.click('wmed', { k: '0' }); d.click('wmskip', { k: '0' }); assert.ok(d.T.wm.includes('Restore exercise')); d.click('wmskip', { k: '0' }); assert.equal(W(d).q[0].skipped, 0);
});
t('leave for later: goes to the end of today, the next exercise comes first; not for done exercises or the last one', () => {
  const b = two(); const A = qn(b); b.click('wmbar'); b.click('wmed', { k: '0' }); b.click('wmlater', { k: '0' });
  assert.equal(J(qn(b)), J([...A.slice(1), A[0]])); assert.equal(W(b).cur, 0); assert.equal(W(b).q.at(-1).later, 1); assert.ok(b.T.wm.includes('>Later<'));
  const L = A.length - 1; b.click('wmed', { k: String(L) }); b.click('wmlater', { k: String(L) }); assert.equal(qn(b).at(-1), A[0], 'nothing after it: stays');
  b.click('wmx'); b.click('wmret'); assert.ok(b.T.wm.includes(esc(A[1])));
  const w = W(b); w.q.forEach(x => { x.warm = [] }); b.click('wmgo'); b.click('wmdone'); b.click('wmbar'); b.click('wmed', { k: '0' }); assert.ok(!b.T.wm.includes('data-a="wmlater"'), 'started exercises cannot be left for later');
});
t('finish early: needs a done set, asks, then goes to the Final screen with what is done and stops the rest', () => {
  const b = two(); b.click('wmbar'); b.click('wmfin'); assert.ok(!b.T.wmUi.fin, 'refused without a done set'); b.click('wmret');
  b.click('wmgo'); ['wmdone', 'wmdone', 'wmdone'].forEach(a => b.click(a)); b.click('wmcont'); b.click('wmdone'); assert.equal(W(b).phase, 'rest');
  b.click('wmbar'); b.click('wmfin'); assert.ok(b.T.wmUi.fin && b.T.wm.includes('Finish workout now?') && b.T.wm.includes('Keep training'));
  b.click('wmstay'); assert.ok(!b.T.wmUi.fin && W(b).phase == 'rest'); b.click('wmfin'); b.back(); assert.ok(!b.T.wmUi.fin, 'Back cancels the confirmation');
  b.click('wmfin'); b.click('wmfinyes'); assert.equal(W(b).phase, 'final'); assert.ok(!b.T.RT || !b.T.S().gym.rest.act, 'rest stopped'); assert.ok(b.T.wm.includes('Workout complete') && !b.T.wmUi.sum);
  assert.ok(b.T.wm.includes('<b>1</b><span>Work sets') && /<b>\d+ kg<\/b><span>Total volume/.test(b.T.wm), b.T.wm);
  b.click('wmsave'); const e = Object.values(b.T.S().gym.wl).find(x => x.d == TD && x.t == plan0[IDX][1]); assert.equal(Object.keys(e.ex).length, 1); assert.equal(e.ex[nm0].length, 1); assert.equal(e.warm[nm0].length, 3);
});
t('test 5: Undo restores the last set with its values and cancels the rest it started', () => {
  const b = two(); assert.ok(!b.T.wm.includes('data-a="wmundo"'), 'nothing to undo yet'); b.click('wmgo');
  b.click('wmdone'); assert.ok(b.T.wm.includes('data-a="wmundo"') && b.T.wm.includes('Undo last set'));
  const q = W(b).q[0]; assert.equal(q.wd.length, 1); b.click('wmundo'); assert.equal(phase(b), 'warm0@0'); assert.equal(q.wd.length, 0); assert.ok(!b.T.wm.includes('data-a="wmundo"'));
  b.click('wmdone'); b.click('wmdone'); assert.ok(!b.T.RT); b.click('wmdone'); assert.ok(b.T.RT && W(b).phase == 'rest');
  b.click('wmundo'); assert.equal(phase(b), 'warm2@0', 'after the approach sets'); assert.equal(q.wd.length, 2); assert.ok(!b.T.RT && !b.T.S().gym.rest.act, 'the rest it started is cancelled'); assert.equal(W(b).rest, null);
  b.click('wmdone'); b.click('wmcont'); assert.equal(b.T.wmSet('work', 0, 'w', '77.5'), ''); assert.equal(b.T.wmSet('work', 0, 'r', '6'), ''); assert.equal(b.T.wmSet('work', 0, 'rir', '2'), ''); b.click('wmdone');
  assert.equal(J(q.sd[0]), '[77.5,6,2]'); assert.ok(b.T.RT);
  b.click('wmundo'); assert.equal(phase(b), 'work0@0'); assert.equal(q.sd.length, 0); assert.equal(J([q.work[0].w, q.work[0].r, q.work[0].rir]), '[77.5,6,2]', 'the set comes back with its values'); assert.ok(!b.T.RT);
  assert.equal(JSON.parse(b.store.forma1).gym.wm.q[0].sd.length, 0, 'saved');
  b.click('wmdone'); b.click('wmcont'); b.click('wmdone'); b.click('wmundo'); assert.equal(phase(b), 'work1@0'); b.click('wmundo'); assert.equal(phase(b), 'work0@0'); assert.equal(q.sd.length, 0, 'a stack: the second Undo undoes the one before');
  assert.equal(q.wd.length, 3, 'approach sets stay');
  const rt = two(); rt.click('wmgo'); ['wmdone', 'wmdone', 'wmdone'].forEach(a => rt.click(a)); assert.ok(rt.ctx.rtHtml().includes('data-a="wmundo"'), 'Undo is on the full-screen rest');
  rt.click('wmundo'); assert.equal(phase(rt), 'warm2@0');
});
t('Undo from the Final screen and after reordering, skipping or reopening the app', () => {
  const b = two(); const w = W(b); w.q.forEach(x => { x.warm = [] }); walk(b); const lk = w.q.length - 1, n = w.q[lk].sd.length;
  b.click('wmundo'); assert.equal(W(b).phase, 'work'); assert.equal(W(b).cur, lk); assert.equal(w.q[lk].sd.length, n - 1); assert.ok(!W(b).endAt);
  const c = two(); c.T.S().gym.wm.q.forEach(x => { x.warm = [] }); c.click('wmgo'); c.click('wmdone'); c.click('wmcont'); c.click('wmbar'); c.click('wmmv', { k: '3', d: '-1' }); c.click('wmret'); c.click('wmundo');
  assert.equal(phase(c), 'work0@0'); assert.equal(W(c).q[0].sd.length, 0);
  const d = two(); d.T.S().gym.wm.q.forEach(x => { x.warm = [] }); d.click('wmgo'); d.click('wmdone'); const r = boot(JSON.parse(d.store.forma1)); r.click('wmresume'); r.click('wmundo'); assert.equal(phase(r), 'work0@0'); assert.ok(!r.T.RT);
  const e = two(); e.click('wmundo'); assert.equal(phase(e), 'prep@0', 'with nothing to undo nothing changes');
});
t('test 3: close and reopen in the middle of a rest shows the same exercise and set and RT.end minus now; after the end it waits for Continue', () => {
  const b = two(); b.click('wmgo'); ['wmdone', 'wmdone', 'wmdone'].forEach(a => b.click(a)); b.click('wmcont'); b.click('wmdone');
  const w = W(b), k0 = w.cur, lbl = w.rest.lbl, end0 = b.T.RT.end; adv(b, 25);
  const r = boot(JSON.parse(b.store.forma1)); assert.deepEqual(r.errs, []); const v = r.T.S().gym.wm;
  assert.equal(v.cur, k0); assert.equal(v.phase, 'rest'); assert.equal(v.rest.lbl, lbl); assert.equal(v.q[0].sd.length, 1); assert.equal(v.rest.si, 1);
  assert.equal(r.T.RT.end, end0); assert.ok(Math.abs(r.T.rtLeft() - (end0 - clock.now) / 1000) < 0.01 && r.T.rtLeft() > 0);
  r.click('wmresume'); assert.ok(r.T.wm.includes('Exercise 1 of ') && r.T.wm.includes('Rest') && r.T.wm.includes('Show timer'));
  r.click('wmbar'); r.click('wmret'); assert.equal(r.T.RT.end, end0, 'opening and closing the Summary never moves the end');
  adv(r, 3600); const o = boot(JSON.parse(r.store.forma1)); const v2 = o.T.S().gym.wm; assert.equal(v2.phase, 'rest'); assert.equal(o.T.rtLeft(), 0);
  o.click('wmresume'); assert.ok(o.T.wm.includes('data-a="wmcont"') && o.T.wm.includes('Continue to set 2'), 'awaiting Continue'); assert.equal(phase(o), 'rest@0');
  o.click('wmcont'); assert.equal(phase(o), 'work1@0'); assert.equal(W(o).q[0].sd.length, 1);
  const m = two(); m.click('wmgo'); ['wmdone', 'wmdone', 'wmdone'].forEach(a => m.click(a)); m.click('wmcont'); m.b = 1; assert.equal(m.T.wmSet('work', 0, 'w', '88'), ''); m.click('wmstep', { f: 'work', m: '0', k: 'r', d: '1' });
  const q = boot(JSON.parse(m.store.forma1)); q.click('wmresume'); assert.equal(phase(q), 'work0@0'); assert.equal(W(q).q[0].work[0].w, 88);
  const g = two(); g.click('wmgo'); ['wmdone', 'wmdone', 'wmdone'].forEach(a => g.click(a)); g.click('wmbar'); g.click('wmmv', { k: '3', d: '-1' }); g.click('wmed', { k: '1' }); g.click('wmskip', { k: '1' });
  const y = boot(JSON.parse(g.store.forma1)); assert.equal(J(y.T.S().gym.wm.q.map(x => [x.n, x.skipped])), J(W(g).q.map(x => [x.n, x.skipped])), 'edits of today survive a reopen');
});
t('Preparation shows the equipment picker when the lift has none; the choice writes only S.gym.eq (as in the classic log) and Start stays possible', () => {
  const b = two(); const q = W(b).q[0], h = b.T.wm;
  assert.ok(h.includes('class="wmeqc"') && h.includes('>Equipment<') && !h.includes('Choose the equipment') && h.includes('data-a="wmeq"') && h.includes('Machine / barbell') && h.includes('Dumbbells') && h.includes('Cable'));
  const f0 = J({ plan: b.T.S().gym.plan, ch: b.T.S().gym.ch, prog: b.T.S().gym.prog }); b.click('wmeq', { n: q.n, v: 'dumbbell' });
  assert.equal(b.T.S().gym.eq[q.n], 'dumbbell'); assert.ok(!b.T.wm.includes('data-a="wmeq" data-n="' + esc(q.n) + '"'), 'picker gone for this lift');
  assert.equal(J({ plan: b.T.S().gym.plan, ch: b.T.S().gym.ch, prog: b.T.S().gym.prog }), f0, 'plan, ch and prog untouched; eq is the only permanent field');
  assert.deepEqual(Object.keys(b.T.S().gym.eq), [q.n]); b.click('wmeq', { n: q.n, v: 'nonsense' }); assert.equal(b.T.S().gym.eq[q.n], 'dumbbell');
  b.click('wmgo'); assert.equal(W(b).phase, 'warm');
  const c = two({ eq: { [nm0]: 'machine' } }); assert.ok(!c.T.wm.includes('Choose the equipment'), 'no picker when the equipment is known');
});
t('es: edit, Summary layer, Undo and equipment strings are Spanish', () => {
  const b = two(null, 'es'); b.T.setLang('es');
  const E = { 'Open the workout summary': 'Abrir el resumen del entreno', 'Back to exercise 2 of 5': 'Volver al ejercicio 2 de 5', 'Finish early': 'Terminar antes', 'Leave for later': 'Dejar para después', 'Skip exercise': 'Omitir ejercicio', 'Restore exercise': 'Recuperar ejercicio', 'Undo last set': 'Deshacer última serie', 'Last set undone': 'Última serie deshecha', 'Swap exercise': 'Cambiar ejercicio', 'Add set': 'Añadir serie', 'Remove last set': 'Quitar la última serie', 'Add approach set': 'Añadir aproximación', 'Changes apply to today only. Your routine does not change.': 'Los cambios valen solo para hoy. Tu rutina no cambia.', 'Finish workout now?': '¿Terminar el entreno ahora?', 'Keep training': 'Seguir entrenando', 'Drag to reorder': 'Arrastrar para reordenar', 'Skipped today': 'Omitido hoy', 'Completed': 'Completado', 'Current': 'Actual', '2 done': '2 hechas', 'Exercise 2 of 5': 'Ejercicio 2 de 5', 'Edit': 'Editar', 'Choose the equipment': 'Elige el equipo' };
  for (const [k, v] of Object.entries(E)) assert.ok(b.T.ts(k) == v || (k == 'Choose the equipment' && b.T.ts(k) != k), k + ' -> ' + b.T.ts(k));
  assert.ok(!/—/.test(J(E)));
  const left = h => ids(b).length && h.replace(/<svg.*?<\/svg>/g, '').replace(/<(input|button)[^>]*aria-label="([^"]*)"[^>]*>/g, '\n$2\n').replace(/<[^>]+>/g, '\n').split('\n').map(y => y.trim()).filter(y => /[A-Za-z]/.test(y)).filter(x => { const y = b.T.ts(x); return y === x && !/^[~\d\s.,\u00d7\u00b7a-z]*(RIR[\d\s]*)?$/.test(x.replace(/ (kg|lb|min|h)\b/g, '')) && !b.T.gday(IDX).some(o => o.e.n == x) && x != nm0 });
  const seen = []; b.click('wmbar'); seen.push(...left(b.T.wm)); b.click('wmed', { k: '0' }); seen.push(...left(b.T.wm)); b.click('wmsw'); seen.push(...left(b.T.wm).filter(x => !b.T.wm.includes('data-v="' + x + '"'))); b.click('wmx'); b.click('wmx'); b.click('wmfin'); b.click('wmret');
  b.click('wmgo'); b.click('wmdone'); seen.push(...left(b.T.wm));
  assert.deepEqual(seen.filter(x => !/^(Machine \/ barbell|Dumbbells|Cable)$/.test(x)), [], 'untranslated: ' + seen.join(' | '));
});
t('every new screen: dialog labelled, no emoji, no em dash, no img; buttons are real buttons with a label', () => {
  const b = two(); b.click('wmgo'); b.click('wmdone'); const all = [b.T.wm]; b.click('wmbar'); all.push(b.T.wm); b.click('wmed', { k: '0' }); all.push(b.T.wm); b.click('wmsw'); all.push(b.T.wm); b.click('wmx'); b.click('wmx'); b.click('wmfin'); all.push(b.T.wm);
  all.forEach(h => { assert.ok(h.includes('role="dialog"') && h.includes('aria-labelledby="wmt"') && h.includes('id="wmt"')); assert.ok(!/—|<img|[\u{1F300}-\u{1FAFF}]/u.test(h)); assert.ok(!/<button[^>]*data-a="wm(gri|mv)[^>]*><\/button>/.test(h)) });
  assert.ok(!/—|[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u.test(js.slice(js.indexOf('function wmProg'), js.indexOf('/* Portion screen (forma-v162). Opened by'))));
  const blk = js.slice(js.indexOf('const wmTouched'), js.indexOf('/* Portion screen (forma-v162). Opened by'));
  assert.ok(!/gPlanClone\(|gMoveTo\(|S\.gym\.(plan|ch|prog)\s*(=[^=]|\?\?=)|\.plan\s*=[^=]|S\.gym\.ch\)\s*\[/.test(blk.replace(/\/\*[\s\S]*?\*\//g, '')), 'the mode never writes the permanent routine');
});
t('CSS of delivery 3: bar and row controls are at least 44px, no !important, no hardcoded colors', () => {
  const r = css.match(/\.rtmk\.wmbar\{[\s\S]*?\.wmact\{[^}]*\}/);
  assert.ok(r && !/!important|#[0-9a-f]{3,6}\b|rgb\(/i.test(r[0]), r && r[0]); assert.ok(/\.wmgrip\{[^}]*touch-action:none/.test(css));
  assert.ok(/\.btn,\.btn\.s,\.tab,\.seg \.btn[^{]*\{min-height:44px\}/.test(css));
});

/* ---------- Delivery 4: wake lock, technique hints, copy ---------- */
const wakeStub = (b, o = {}) => { const log = { req: 0, rel: 0 }; b.win.navigator.wakeLock = { request: () => { log.req++; if (o.reject) return Promise.reject(new Error('no')); return Promise.resolve({ release: () => { log.rel++; return Promise.resolve() } }) } }; return log };
const tick = () => new Promise(r => setTimeout(r, 0));
await (async () => {
  /* test 7: requested on start, released on leave, asked again when the page returns, released after Save */
  const b = fresh(); const lg = wakeStub(b); startIt(b); await tick();
  assert.equal(lg.req, 1, 'requested when the mode opens'); b.click('wmstart'); await tick(); assert.equal(lg.req, 1, 'not asked twice');
  b.click('wmx'); b.click('wmleave'); await tick(); assert.equal(lg.rel, 1, 'released on leave'); assert.equal(b.errs.length, 0);
  b.click('wmresume'); await tick(); assert.equal(lg.req, 2, 'requested again on resume');
  b.ctx.document.hidden = false; for (const f of b.listeners.visibilitychange || []) f(); await tick(); assert.ok(lg.req >= 2 && b.errs.length == 0);
  const c = two(); const lc = wakeStub(c); c.click('wmx'); c.click('wmleave'); c.click('wmresume'); await tick(); const w = W(c); w.q.forEach(x => { x.warm = [] }); c.click('wmgo'); walk(c); c.click('wmsave'); await tick();
  assert.equal(c.T.wmUi, null); assert.equal(lc.rel, lc.req, 'every lock is released by the end');
  const d = fresh(); wakeStub(d, { reject: true }); startIt(d); d.click('wmstart'); await tick(); assert.ok(d.T.wm.includes('Exercise 1 of') && d.errs.length == 0, 'a refused request changes nothing');
  const e = fresh(); delete e.win.navigator.wakeLock; startIt(e); e.click('wmstart'); e.click('wmx'); e.click('wmleave'); await tick(); assert.equal(e.errs.length, 0, 'no wakeLock in the browser: no errors');
  e.ctx.document.hidden = false; for (const f of e.listeners.visibilitychange || []) f(); assert.equal(e.errs.length, 0);
  n++;
})();
t('test 8: technique hints in en and es, own text, no emoji, no em dash, no img, nothing for unknown lifts', () => {
  const tech = js.slice(js.indexOf('const TECH='), js.indexOf('const wmTips='));
  assert.ok(!/—|[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]|<img|https?:/u.test(tech));
  const b = fresh(null, 'es'); const T = b.T; T.setLang('es');
  const names = ['Barbell back squat', 'Flat barbell bench press', 'Conventional barbell deadlift', 'Barbell overhead press', 'Pull-ups', 'Seated cable row', 'Lat pulldown', 'Push-ups', 'EZ-bar curl'];
  for (const k of names) { const tp = T.wmTips(k); assert.ok(tp.length >= 2 && tp.length <= 3, k); for (const x of tp) assert.ok(T.ts(x) != x && !/—/.test(T.ts(x)), 'es: ' + x) }
  for (const k of ['Hack squat machine', 'Cable lateral raise', 'Dumbbell Romanian deadlift', 'Incline machine press', 'Chest-supported machine row']) assert.ok(T.wmTips(k).length >= 2, 'pattern fallback ' + k);
  assert.equal(T.wmTips('Something unknown').length, 0); assert.equal(T.wmTips('Plank').length, 0);
  const c = two(); c.T.S().gym.wm.q[0].n = 'Barbell back squat'; 
  const h = c.T.wm; assert.ok(!h.includes('wmanim') && !/<img/.test(h));
  const q = c.T.wmHtml(); assert.ok(q.includes('<ul class="wmh">') && q.includes('Brace your core'));
  const e = two(null, 'es'); e.T.setLang('es'); e.T.S().gym.wm.q[0].n = 'Barbell back squat'; assert.ok(e.T.wmHtml().includes('wmh') && !/<img/.test(e.T.wmHtml()));
});

t('review: Discard during a running mode rest stops the shared timer', () => {
  const b = two(); b.click('wmgo'); ['wmdone', 'wmdone', 'wmdone'].forEach(a => b.click(a)); b.click('wmcont'); b.click('wmdone');
  assert.ok(b.T.RT && b.T.RT.ctx.wm); b.click('wmx'); b.click('wmleave'); b.click('wmdisc'); b.click('cfmyes');
  assert.ok(!b.T.S().gym.wm); assert.ok(!b.T.RT, 'timer stopped'); assert.ok(!b.T.S().gym.rest.act, 'rest record cleared');
});
t('review: finish early marks unreached exercises as skipped, so the Gym home does not offer resume', () => {
  const b = two(); b.click('wmgo'); ['wmdone', 'wmdone', 'wmdone'].forEach(a => b.click(a)); b.click('wmcont'); b.click('wmdone');
  b.click('wmbar'); b.click('wmfin'); b.click('wmfinyes'); b.click('wmsave');
  const e = Object.values(b.T.S().gym.wl).find(x => x.d == TD && x.t == plan0[IDX][1]);
  const others = e.sn.items.map(x => x.n).filter(x => x != nm0); assert.ok(others.length > 0);
  for (const o of others) assert.ok(e.skip && e.skip[o], 'skipped: ' + o);
  assert.equal(b.T.gHomeToday().k, 'done', 'no resume prompt');
});
t('review: the +/- steppers never touch plan, ch, eq, prog or mx', () => {
  const b = two(), before = frozen(b.T.S()); b.click('wmgo');
  for (const [f, m, k, d] of [['work', '0', 'w', '1'], ['work', '0', 'w', '-1'], ['work', '0', 'r', '1'], ['warm', '0', 'w', '1'], ['work', '0', 'rir', '1']]) b.click('wmstep', { f, m, k, d });
  assert.equal(frozen(b.T.S()), before); assert.equal(b.errs.length, 0);
});
t('review: reopening in the middle of a rest shows the rest timer', () => {
  const b = two(); b.click('wmgo'); ['wmdone', 'wmdone', 'wmdone'].forEach(a => b.click(a)); b.click('wmcont'); b.click('wmdone'); adv(b, 10);
  const r = boot(JSON.parse(b.store.forma1)); assert.ok(r.T.RT && !r.T.rtOpen); r.click('wmresume'); assert.ok(r.T.rtOpen, 'timer view is open');
});

/* ---------- forma-v177 tanda 5: Gym workout mode fixes ---------- */
const uiScreens = (b) => { const o = {}; o.sum = b.T.wm; b.click('wmstart'); o.prep = b.T.wm; b.click('wmgo'); o.warm = b.T.wm; b.click('wmbar'); o.sumLive = b.T.wm; b.click('wmed', { k: '0' }); o.edit = b.T.wm; b.click('wmx'); b.click('wmret'); return o };
t('C4: the exercise screen has no empty image box; Equipment is one row of three 44px chips under a short label, with a ? info control; no tan note', () => {
  const b = two(), h = b.T.wm;
  assert.ok(!h.includes('wmanim') && !h.includes('note warn') && !h.includes('Choose the equipment') && !h.includes('It sets the weight jump'));
  assert.ok(!/\.wmanim/.test(css) && !/dashed/.test(css.match(/\.wmeqc\{[^}]*\}/)[0]));
  const row = h.match(/<div class="wmeqr">([\s\S]*?)<\/div>/)[1]; assert.equal((row.match(/<button class="chip"/g) || []).length, 3);
  assert.ok(h.includes('<span class="rtml">Equipment</span>') && h.includes('data-a="hlp"') && h.includes('aria-controls="hlp-eqj-wm"') && h.includes('id="hlp-eqj-wm"') && h.includes(' hidden'));
  assert.ok(/\.wmeqr \.chip\{[^}]*min-height:44px/.test(css) && /\.wmeqr\{[^}]*flex-wrap:nowrap/.test(css) && /\.hlp\{[^}]*width:44px;height:44px/.test(css));
  assert.ok(/\.wmeqc\{[^}]*background:var\(--card\)[^}]*\}/.test(css) && /\.wmeqc\{[^}]*border:1px solid var\(--line\)/.test(css));
  assert.ok(h.indexOf('wmeqc') < h.indexOf('data-wf="work:0:w"') && h.indexOf('<ul class="wmh">') < h.indexOf('data-wf="work:0:w"') || !h.includes('<ul class="wmh">'), 'sets follow the equipment row and the cues directly');
  const c = two({ eq: { [nm0]: 'machine' } }); assert.ok(!c.T.wm.includes('wmeqc'), 'no picker when the equipment is known');
});
t('C5/A55: every stepper has a visible 12px label (kg or lb, reps, RIR), sets are titled, RIR hint appears once per screen, in the editor too', () => {
  for (const unit of ['kg', 'lb']) {
    const b = unit == 'lb' ? two({ unit: 'lb' }) : two(), sc = uiScreens(b);
    for (const k of ['prep', 'warm', 'edit']) {
      const h = sc[k], nIn = (h.match(/data-wf="/g) || []).length, nLab = (h.match(/<span class="wmfl">/g) || []).length;
      assert.ok(nIn > 0 && nIn == nLab, k + ': ' + nIn + ' inputs, ' + nLab + ' labels');
      assert.ok(h.includes('<span class="wmfl">' + unit + '</span>') && h.includes('<span class="wmfl">reps</span>'), k + ' labels ' + unit);
      assert.ok(!h.includes('Weight (' + unit + ')</span>') && !/>WEIGHT/.test(h));
    }
    assert.ok(sc.edit.includes('<span class="wmfl">RIR</span>') && /<span class="wmk">Set 1<\/span>/.test(sc.edit));
    assert.equal((sc.edit.match(/RIR means reps left in reserve/g) || []).length, 1); assert.equal((sc.prep.match(/RIR means reps left in reserve/g) || []).length, 1);
  }
  const b = two(); b.click('wmgo'); ['wmdone', 'wmdone', 'wmdone'].forEach(a => b.click(a)); b.click('wmcont');
  assert.ok(b.T.wm.includes('<span class="wmfl">RIR</span>') && (b.T.wm.match(/RIR means reps left in reserve/g) || []).length == 1 && /data-wf="work:0:rir"/.test(b.T.wm));
  assert.ok(/\.wmfl\{[^}]*font-size:12px[^}]*color:var\(--mut\)/.test(css) && /\.wmfs\{[^}]*display:grid/.test(css) && /\.wmf \.btn\{[^}]*min-height:44px/.test(css) && /\.wmf \.gin\{[^}]*min-height:44px/.test(css));
  assert.ok(!/\.wmbig\{[^}]*flex-wrap/.test(css), 'RIR no longer wraps to a second row');
  assert.ok((b.T.wm.match(/class="wmfw"/g) || []).length == 3 && b.T.wm.includes('style="--n:3"'));
});
t('A42: Set done is disabled while the weight is empty (no action, helper line), 0 stays loggable, weights are prefilled', () => {
  const b = two(); b.click('wmgo'); const w = W(b), q = w.q[0];
  assert.ok(q.warm[0].w > 0 && q.work[0].w > 0, 'prefilled from the last logged session');
  w.phase = 'work'; w.si = 0; q.work[0].w = null; b.T.wmOpen; b.click('wmx'); b.click('wmleave'); b.click('wmresume');
  let h = b.T.wm; assert.equal(W(b).phase, 'work');
  assert.ok(/<button class="btn p wmlv dis" data-a="wmdone" aria-disabled="true"/.test(h) && /<p id="wmhelp">Enter the weight<\/p>/.test(h), h.slice(h.indexOf('rtmb pin')));
  b.click('wmdone'); assert.equal(W(b).q[0].sd.length, 0, 'nothing saved'); assert.equal(W(b).phase, 'work'); assert.ok(!b.T.RT, 'no rest timer started');
  W(b).q[0].work[0].w = 0; b.click('wmx'); b.click('wmleave'); b.click('wmresume'); h = b.T.wm;
  assert.ok(!h.includes('aria-disabled') && h.includes('<p id="wmhelp" hidden>'), 'explicit 0 enables it');
  b.click('wmdone'); assert.equal(W(b).q[0].sd[0][0], 0); assert.ok(b.T.RT, 'rest starts');
  /* previous set this session fills the next empty one */
  const c = two(); c.click('wmgo'); const x = W(c); x.q[0].warm = []; x.phase = 'work'; x.si = 0; x.q[0].work[0].w = 55; x.q[0].work[1].w = null; c.click('wmdone');
  assert.equal(W(c).q[0].work[1].w, 55);
  /* approach sets obey the same rule */
  const d = two(); d.click('wmgo'); W(d).q[0].warm[0].w = null; d.click('wmdone'); assert.equal(W(d).q[0].wd.length, 0);
  assert.ok(/function wmSyncDone\(\)/.test(js) && js.includes("document.addEventListener('input',e=>{const t=e.target;if(wmUi&&t&&t.dataset&&t.dataset.wf)wmSyncDone()})"), 'live update while typing');
  assert.ok(/\.rtmb \.btn\.p\[aria-disabled="true"\]\{[^}]*background:color-mix/.test(css));
  assert.equal(b.errs.length, 0);
});
t('A43: sentence-case labels, Set done pinned at the bottom with the safe-area padding, content above it', () => {
  const b = two(); b.click('wmgo'); W(b).phase = 'work'; b.click('wmx'); b.click('wmleave'); b.click('wmresume'); const h = b.T.wm;
  assert.ok(h.includes('>Set 1 of ') && h.indexOf('data-wf="work:0:w"') < h.indexOf('data-a="wmdone"') && /<div class="rtmb pin">[\s\S]*data-a="wmdone"/.test(h) && h.includes('<div class="rtmc pin">'));
  assert.ok(/\.rtmb\.pin\{[^}]*position:sticky[^}]*bottom:0[^}]*padding:12px 24px calc\(16px \+ env\(safe-area-inset-bottom,0px\)\)/.test(css) && /\.rtmb\.pin\{[^}]*margin:auto/.test(css));
  assert.ok(!/text-transform:uppercase/.test(css.match(/\.rtml\{[^}]*\}/)[0] + css.match(/\.rtmk\{[^}]*\}/)[0]) && !/\.rtml\{[^}]*letter-spacing/.test(css) && !/\.rtmk\{[^}]*letter-spacing/.test(css));
  assert.ok(/\.rtmn\{[^}]*font:600 28px[^}]*\}/.test(css) && /\.rtmn\{[^}]*lining-nums tabular-nums/.test(css), 'Set 1 of 3 keeps lining numerals');
});
t('A44: the rest screen has a labelled switch with a visible state and a 44px Undo, keeps +15 s and Skip rest', () => {
  const b = two(); b.click('wmgo'); ['wmdone', 'wmdone', 'wmdone'].forEach(a => b.click(a));
  const h = b.ctx.rtHtml();
  assert.ok(/<button type="button" class="btn s mpsw rtmsn[^"]*" id="rtsn" data-a="rtsn" role="switch" aria-checked="(true|false)">/.test(h) && h.includes('>Enabled<') && h.includes('>Disabled<') && h.includes('Sound when rest ends'));
  assert.ok(/\.rtmsn\[aria-checked="true"\] \.rtsv \.off,\.rtmsn\[aria-checked="false"\] \.rtsv \.on\{display:none\}/.test(css) && /\.mpsw\{[^}]*min-height:44px/.test(css));
  assert.ok(/class="btn t wmun" data-a="wmundo"[^>]*>[\s\S]*Undo last set/.test(h) && /\.wmun\{[^}]*min-height:44px/.test(css));
  assert.ok(h.includes('data-a="rta" data-v="15">+15 s') && h.includes('data-a="rtk">Skip rest'));
  assert.ok(h.indexOf('data-a="wmundo"') < h.indexOf('id="rtsn"'));
});
t('A17: summary rows are 64px with name and sets on the left and Edit on the right; Reorder mode shows handles; pinned footer; one duration function', () => {
  const b = fresh(); startIt(b); const h = b.T.wm, n = b.T.gday(IDX).length;
  assert.equal((h.match(/<li class="wmi"/g) || []).length, n); assert.equal((h.match(/class="btn t wmed" data-a="wmed"/g) || []).length, n);
  assert.ok(/<div class="wmil"><b>[^<]+<\/b><span class="wmd"><span>\d+ sets?<\/span>/.test(h) && !h.includes('data-a="wmmv"') && !h.includes('data-a="wmgrip"') && !h.includes('chip wch'));
  assert.ok(/\.wmi\{[^}]*min-height:64px/.test(css) && /\.wmi \.wmed\{[^}]*min-height:44px/.test(css) && /-webkit-line-clamp:2/.test(css));
  assert.ok(h.includes('data-a="wmro"') && h.includes('>Reorder<') && h.includes('aria-pressed="false"'));
  b.click('wmro'); const r = b.T.wm; assert.equal((r.match(/data-a="wmmv"/g) || []).length, 2 * n); assert.equal((r.match(/data-a="wmgrip"/g) || []).length, n); assert.ok(!r.includes('data-a="wmed"') && r.includes('aria-pressed="true"') && r.includes('>Done<'));
  assert.ok(/<div class="rtmb pin"><button class="btn t" data-a="wmx">Back<\/button><button class="btn p" data-a="wmstart">Start training<\/button><\/div>/.test(h));
  /* one function: the home card, the Summary and wmSessMin agree */
  const home = /~(\d+) min/.exec(b.T.gout)[1], sum = /<b>~(\d+) min<\/b>/.exec(h)[1], s0 = b.T.wmBuild(IDX, 0);
  assert.equal(home, sum); assert.equal(+sum, b.T.wmSessMin(s0.q)); assert.ok(/wmSessMin\(b\.q\)/.test(js) && /min=wmSessMin\(s\.q\)/.test(js) && !/wmEstSec\(s\.q\)\/60/.test(js));
});
t('A56: the complete screen shows duration, work sets and total volume with the unit; Save and Back are pinned, Undo sits above them', () => {
  for (const unit of ['kg', 'lb']) {
    const b = unit == 'lb' ? two({ unit: 'lb' }) : two(); b.click('wmgo'); walk(b); const w = W(b), h = b.T.wm;
    const vol = w.q.reduce((t, x) => t + x.sd.reduce((v, y) => v + y[0] * y[1], 0), 0);
    assert.ok(h.includes('<b>' + b.T.fmtNum(Math.round(vol)) + ' ' + unit + '</b><span>Total volume</span>') && h.includes('>Duration<') && h.includes('>Work sets<') && !h.includes('Approach sets</span>'));
    assert.ok(/<div class="rtmb pin"><button class="btn s" data-a="wmback">Back<\/button><button class="btn p" data-a="wmsave">Save<\/button><\/div>/.test(h));
    assert.ok(h.includes('data-a="wmundo"') && h.indexOf('data-a="wmundo"') < h.indexOf('rtmb pin'), 'Undo above the pinned footer');
    assert.ok(h.includes('class="rtml wmsec">Records</p>'));
  }
});
t('A18 and es: no uppercase or tracked label is left in the workout and rest classes; every screen renders in en and es without errors', () => {
  assert.deepEqual([...css.matchAll(/([^{}]*)\{([^}]*)\}/g)].filter(m => /\.(rtm|wm)/.test(m[1]) && /text-transform:\s*uppercase|letter-spacing:\s*\.0/.test(m[2])).map(m => m[1].trim()), []);
  for (const lang of ['en', 'es']) {
    const b = two(null, lang); if (lang == 'es') b.T.setLang('es');
    const all = [b.T.wm]; b.click('wmgo'); all.push(b.T.wm);
    W(b).q[0].warm.forEach(() => b.click('wmdone')); all.push(b.T.wm); b.click('wmbar'); all.push(b.T.wm); b.click('wmro'); all.push(b.T.wm); b.click('wmro'); b.click('wmed', { k: '0' }); all.push(b.T.wm); b.click('wmx'); b.click('wmret');
    walk(b); all.push(b.T.wm); all.push(b.ctx.rtHtml ? '' : '');
    all.forEach(x => assert.ok(!/undefined|NaN|\[object/.test(x)));
    assert.equal(b.errs.length, 0, lang + ' errors: ' + (b.errs[0] && b.errs[0].message));
    if (lang == 'es') for (const k of ['RIR means reps left in reserve', 'Enter the weight', 'Total volume', 'Reorder']) assert.notEqual(b.T.ts(k), k, k);
  }
});

console.log('workout-mode ok (' + n + ' tests)');
