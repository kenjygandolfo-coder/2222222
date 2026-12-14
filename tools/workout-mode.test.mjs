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
  const probe = '\n;globalThis.__t={wmBuild,wmSeq,wmEstSec,wmActive,wmOpen,wmItem,get wmUi(){return wmUi},wmHtml,gPlan,gSnapDay,gday,save,gdl,galert,gLogRir,S:()=>S,goSection,go,render,navCur,get gSub(){return gSub},get glg(){return glg},get hd(){return hd},setLang:l=>{LANG=l;applyLang()},get LANG(){return LANG},ts,D,DK,R,gMuscleCard,gMuscleWeek,gview,gHomeToday,gHomeHtml,gsetup,gequipCard,gwcal,gprCard,grecCard,gcharts,galhtml,glgHtmlGet:()=>glgHtml,get glgX(){return glgX},get gdr(){return gdr},gDraftGet,get glgKey(){return glgKey},get main(){return document.getElementById("main").innerHTML},get gout(){return document.querySelector("#gout").innerHTML},hist:()=>history,get wm(){return document.getElementById("wmroot").innerHTML}};';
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
  assert.ok(b.T.wm.includes('Exercise 1 of ' + w.q.length) && b.T.wm.includes('Leave workout'));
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

console.log('workout-mode ok (' + n + ' tests)');
