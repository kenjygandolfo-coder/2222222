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

const clock = { now: Date.now() };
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
  const glgroot = { innerHTML: '', classList: cl, style: {}, querySelector: () => null, querySelectorAll: () => [], dataset: {} };
  const doc = new Proxy({
    documentElement: { dataset: {}, classList: cl, style: {}, lang: 'en' },
    body: stub,
    addEventListener(e, f) { (listeners[e] = listeners[e] || []).push(f) },
    getElementById: id => id == 'main' ? main : id == 'glgroot' ? glgroot : id == 'wmroot' ? wmroot : null,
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
  const probe = '\n;globalThis.__t={wmBuild,wmSeq,wmEstSec,wmActive,wmOpen,wmItem,get wmUi(){return wmUi},wmHtml,gPlan,gSnapDay,gday,save,gdl,galert,gLogRir,S:()=>S,goSection,go,render,navCur,get gSub(){return gSub},get glg(){return glg},get hd(){return hd},setLang:l=>{LANG=l;applyLang()},get LANG(){return LANG},ts,D,DK,R,gMuscleCard,gMuscleWeek,gvPlanItems,gview,gHomeToday,gHomeHtml,gsetup,gequipCard,gwcal,gprCard,grecCard,gcharts,galhtml,glgHtmlGet:()=>glgHtml,get glgX(){return glgX},get gdr(){return gdr},gDraftGet,get glgKey(){return glgKey},get main(){return document.getElementById("main").innerHTML},get gout(){return document.querySelector("#gout").innerHTML},hist:()=>history,get RT(){return RT},rtLeft,wmSet,wmEntry,gPRNew,gFreeze,get wm(){return document.getElementById("wmroot").innerHTML}};';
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
const now = new Date(), tdow = (now.getDay() + 6) % 7, TD = ymd(now);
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
const gymWith = (extra = {}) => Object.assign({}, ROUT(true), { plan: { 4: JSON.parse(J(plan0)) }, wl: { ['2020-01-01#1']: sess('2020-01-01', 'Old', [], { [nm0]: [[60, 8], [60, 8], [60, 8]] }, {}) } }, extra);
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
  for (const k of ['role="dialog"', 'aria-modal="true"', 'aria-labelledby="wmt"', 'id="wmt"', 'Workout summary', '>Exercises<', '>Sets<', 'Approx. time', '3 approach sets', 'data-a="wmx"', '>Back<', 'data-a="wmstart"', '>Start training<', esc(plan0[IDX][1]), 'Approach sets do not count for records or volume.'])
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
    else if (ph == 'warm') { seq.push('A' + (w.si + 1)); b.click('wmdone') }
    else if (ph == 'work') { seq.push('S' + (w.si + 1)); if (onStep) onStep(w); b.click('wmdone') }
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
  for (const k of ['Workout complete', '>Duration<', '>Work sets<', '>Approach sets<', '40 min', 'Records', 'data-a="wmsave"', '>Save<', 'data-a="wmback"']) assert.ok(h.includes(k), 'missing ' + k);
  const ws = w.q.reduce((t, x) => t + x.sd.length, 0), as = w.q.reduce((t, x) => t + x.wd.length, 0);
  assert.ok(h.includes(`<b>${ws}</b><span>Work sets`) && h.includes(`<b>${as}</b><span>Approach sets`), h);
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
t('Preparation: name, approach and work sets with inputs >= decimal/numeric, plates per side, animation slot, Start exercise', () => {
  const b = two(), h = b.T.wm, q = W(b).q[0];
  for (const k of ['id="wmt"', esc(nm0), '3 approach sets', 'Approach sets', 'Work sets', 'class="wmanim"', 'inputmode="decimal"', 'inputmode="numeric"', 'data-wf="work:0:w"', 'data-wf="warm:2:r"', 'data-a="wmstep"', 'data-a="wmgo"', 'Start exercise']) assert.ok(h.includes(k), 'missing ' + k);
  assert.ok(!/<img/i.test(h));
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
  assert.ok(/#restroot \.rtm\{z-index:230\}/.test(css) && /\.rtm\{z-index:220/.test(css));
});

console.log('workout-mode ok (' + n + ' tests)');
