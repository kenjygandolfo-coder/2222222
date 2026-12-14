/* Dev-only test (forma-v158): going past 4 Progress lifts asks "Are you sure?" instead of blocking, and the stalling alert
   only looks at Progress lifts (Stimulus lifts are ignored). Real boot in a vm with a small DOM stub. Run: node tools/gym-prog-alert.test.mjs */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const js = html.split('<script>').pop().split('</script>')[0];
let n = 0;
const t = (name, f) => { try { f() } catch (e) { e.message = name + ': ' + e.message; throw e } n++ };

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
  const EL = {};
  for (const k of ['#cfm', '#cfmt', '#cfmb', '#cfmyes', '#cfmx', '#cfmxw', '#toast', '#cfm [data-a="cfmno"]']) EL[k] = { textContent: '', hidden: true, checked: false, className: '', style: {}, classList: { toggle() {}, add() {}, remove() {}, contains() { return false } } };
  const listeners = {};
  const cl = { toggle() {}, add() {}, remove() {}, contains() { return false } };
  const main = { innerHTML: '', classList: cl, style: {}, offsetHeight: 0, querySelector: () => null, querySelectorAll: () => [], dataset: {} };
  const gout = { innerHTML: '', classList: cl, style: {}, querySelector: () => null, querySelectorAll: () => [], dataset: {} };
  const glgroot = { innerHTML: '', classList: cl, style: {}, querySelector: () => null, querySelectorAll: () => [], dataset: {} };
  const doc = new Proxy({
    documentElement: { dataset: {}, classList: cl, style: {}, lang: 'en' },
    body: stub,
    addEventListener(e, f) { (listeners[e] = listeners[e] || []).push(f) },
    getElementById: id => id == 'main' ? main : id == 'glgroot' ? glgroot : null,
    querySelector: s => EL[s] ? EL[s] : s == '#gout' ? (main.innerHTML.includes('id="gout"') ? gout : null) : s == '#main' ? main : s == 'header h1 .brand' ? null : stub,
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
  const ctx = vm.createContext(Object.assign({ document: doc, window: win, console, Date, Math, JSON, Intl, Promise, URL, Blob: function () {}, MutationObserver: function () { this.observe = () => {} }, IntersectionObserver: function () { this.observe = () => {} }, Notification: undefined, fetch: () => Promise.resolve({}), alert() {}, confirm: () => true, prompt: () => '', screen: {}, getComputedStyle: () => ({ getPropertyValue: () => '' }), CSS: { supports: () => false }, performance: { now: () => 0 }, structuredClone }, win));
  ctx.self = ctx;
  const probe = '\n;globalThis.__t={gPlan,gSnapDay,gday,save,gdl,galert,gProgNames,confirmProgMax,gLogRir,S:()=>S,goSection,go,render,navCur,get gSub(){return gSub},get glg(){return glg},get hd(){return hd},setLang:l=>{LANG=l;applyLang()},get LANG(){return LANG},ts,D,DK,R,gMuscleCard,gMuscleWeek,gview,gHomeToday,gHomeHtml,gsetup,gequipCard,gwcal,gprCard,grecCard,gcharts,galhtml,glgHtmlGet:()=>glgHtml,get glgX(){return glgX},get gdr(){return gdr},gDraftGet,get glgKey(){return glgKey},get main(){return document.getElementById("main").innerHTML},get gout(){return document.querySelector("#gout").innerHTML},hist:()=>history};';
  try { vm.runInContext(js + probe, ctx, { filename: 'index.html' }) } catch (e) { errs.push(e) }
  try { ctx.__t.go('gym') } catch (e) { errs.push(e) }
  const click = (a, o = {}) => {
    const b = { dataset: Object.assign({ a }, o), closest: () => null };
    b.closest = () => b;
    const ev = { target: { closest: s => (s == 'button' ? b : null), classList: { contains: () => false } }, preventDefault() {}, composedPath: () => [] };
    for (const f of listeners.click || []) { try { f(ev) } catch (e) { errs.push(e) } }
  };
  return { EL, T: ctx.__t, errs, click, win, listeners, hist: () => ({ hi, len: hist.length, st: hist[hi].state }), back: () => win.history.back() };
}

const ymd = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const daysAgo = k => { const d = new Date(); d.setDate(d.getDate() - k); return ymd(d) };
const base = gym => ({ p: { sex: 'm', w: 80, wu: 'kg', h: 180, hu: 'cm', age: 30, act: 1.55, goal: 'maint', pct: 0, kcal: 0, mode: 'pct', name: 'Ana' }, mods: { health: true, finance: true, planner: true }, sec: 'health', subOf: { health: 'gym' }, gym: Object.assign({ days: 4, min: 65, set: 1, sched: ['Mon', 'Tue', 'Thu', 'Fri'] }, gym) });
/* A flat history for one exercise: first value is the best, then equal-ish values (stalled: since>=3). Sets are [kg,reps,rir]. */
const hist = (name, kg) => ({ [name]: [[kg, 5, 2], [kg, 5, 2]] });
const wl = (names, kgs) => { const w = {}; kgs.forEach((kg, i) => { const d = daysAgo(kgs.length - i); w[d] = { d, ex: Object.assign({}, ...names.map(nm => hist(nm, kg))) } }); return w };
const STALL = [100, 90, 90, 90, 90];
const nm = (b, i, j) => b.T.gPlan()[i][2][j].n;

const b0 = boot(base({}));
if (b0.errs.length || !b0.T) { console.log('boot failed:', b0.errs[0] && b0.errs[0].stack); process.exit(1) }
const plan0 = b0.T.gPlan();
const names0 = plan0[0][2].map(e => e.n);
assert.ok(names0.length >= 5, 'session 0 has at least 5 lifts');

const clickProg = (b, i, j) => b.click('sgprog', { k: i + ':' + j, n: nm(b, i, j) });
const fiveProg = () => { const b = boot(base({})); const i = 0; b.T.S().gym.prog = { [i]: b.T.gPlan()[i][2].slice(0, 4).map(e => e.n) }; return b };

t('(a) adding a 5th non-micro Progress lift opens the confirmation and does not add it yet', () => {
  const b = fiveProg(), before = b.T.S().gym.prog[0].slice(), n5 = nm(b, 0, 4);
  clickProg(b, 0, 4);
  assert.deepEqual(b.errs, []);
  assert.equal(b.EL['#cfm'].hidden, false, 'dialog open');
  assert.equal(b.EL['#cfmt'].textContent, 'Are you sure you want more than 4?');
  assert.ok(/slow recovery/.test(b.EL['#cfmb'].textContent));
  assert.equal(b.EL['#cfmyes'].textContent, 'Yes, add');
  assert.equal(b.EL['#cfm [data-a="cfmno"]'].textContent, 'Cancel');
  assert.equal(b.EL['#cfmxw'].style.display, 'none', 'no Don\'t ask again box');
  assert.equal(JSON.stringify(b.T.S().gym.prog[0]), JSON.stringify(before), 'unchanged until confirmed');
  assert.ok(!b.T.S().gym.prog[0].includes(n5));
});

t('(a) "Yes, add" adds it and saves; the lift then reads as Progress', () => {
  const b = fiveProg(), n5 = nm(b, 0, 4);
  clickProg(b, 0, 4); b.click('cfmyes');
  assert.deepEqual(b.errs, []);
  assert.equal(b.EL['#cfm'].hidden, true);
  assert.equal(b.T.S().gym.prog[0].length, 5);
  assert.ok(b.T.S().gym.prog[0].includes(n5));
  assert.ok(JSON.parse(b.win.localStorage.getItem('forma1')).gym.prog[0].includes(n5), 'persisted');
  assert.ok(b.T.gProgNames().has(n5));
  assert.equal(b.T.S().gym.noexpert, undefined, 'does not touch the expert-edit flag');
});

t('(a) "Cancel" leaves everything unchanged', () => {
  const b = fiveProg(), before = JSON.stringify(b.T.S().gym.prog);
  clickProg(b, 0, 4); b.click('cfmno');
  assert.equal(b.EL['#cfm'].hidden, true);
  assert.equal(JSON.stringify(b.T.S().gym.prog), before);
  assert.equal(b.T.S().gym.noexpert, undefined);
});

t('(a) the confirm buttons go back to their default labels for the other dialogs', () => {
  const b = fiveProg(); clickProg(b, 0, 4); b.click('cfmno');
  b.T.S().gym.noexpert = 0;
  b.click('gadd', { i: '0' });
  assert.equal(b.EL['#cfmyes'].textContent, 'Yes, I’m sure');
  assert.equal(b.EL['#cfm [data-a="cfmno"]'].textContent, 'No');
});

t('(a) under the limit toggles with no dialog; removing works; micro lifts stay exempt', () => {
  const b = boot(base({})); // defaults: 2 progress
  clickProg(b, 0, 2);
  assert.equal(b.EL['#cfm'].hidden, true);
  assert.equal(b.T.S().gym.prog[0].length, 3);
  clickProg(b, 0, 2);
  assert.equal(b.T.S().gym.prog[0].length, 2);
  const c = fiveProg(), n5 = nm(c, 0, 4);
  Object.assign(c.T.S().gym, { hasmicro: 1, mx: { [n5]: 'micro' } });
  clickProg(c, 0, 4);
  assert.equal(c.EL['#cfm'].hidden, true, 'micro lift is not asked');
  assert.ok(c.T.S().gym.prog[0].includes(n5));
  assert.equal(c.T.S().gym.prog[0].length, 5);
});

t('(a) a 5th lift is shown as Progress with the same chip as the others', () => {
  const b = fiveProg(); clickProg(b, 0, 4); b.click('cfmyes');
  assert.ok(b.T.S().gym.prog[0].length === 5);
  assert.ok(js.includes(`'Progress':'Stimulus'`) || js.includes(`isProg(i,n)?'Progress':'Stimulus'`));
  assert.ok(!js.includes("toast('Max '+PROG_MAX"), 'old blocking toast removed');
  assert.ok(js.includes('const PROG_DEF=2, PROG_MAX=4;'));
});

/* ---------- (b) alert ---------- */
const alertFor = (gym, names, kgs) => { const b = boot(base(Object.assign({ wl: wl(names, kgs) }, gym))); assert.deepEqual(b.errs, []); return { b, A: b.T.galert() } };
const progN = (b, i) => b.T.gPlan()[i][2].slice(0, 2).map(e => e.n), stimN = (b, i) => b.T.gPlan()[i][2].slice(2).map(e => e.n);

t('(b) a stalled Stimulus lift raises no alert', () => {
  const x = boot(base({})); const s = stimN(x, 0)[0];
  const { A } = alertFor({}, [s], STALL);
  assert.equal(A, null);
});

t('(b) a stalled Progress lift raises the alert and only Progress lifts are listed', () => {
  const x = boot(base({})); const p = progN(x, 0)[0], s = stimN(x, 0)[0];
  const { A } = alertFor({}, [p, s], STALL);
  assert.ok(A);
  assert.equal(JSON.stringify(A.it.map(i => i.n)), JSON.stringify([p]));
});

t('(b) a dropping Stimulus lift (dec) is ignored too; a dropping Progress lift is reported', () => {
  const x = boot(base({})); const p = progN(x, 0)[0], s = stimN(x, 0)[0];
  const DROP = [100, 95, 90, 85];
  assert.equal(alertFor({}, [s], DROP).A, null);
  const { A } = alertFor({}, [p], DROP);
  assert.ok(A && A.it[0].t == 'dec' && A.lv == 'high');
});

t('(b) uses the current plan: Progress in one day and Stimulus in another', () => {
  const x = boot(base({})); const a = x.T.gPlan()[0][2].map(e => e.n), c = x.T.gPlan()[1][2].map(e => e.n);
  const only1 = c.find(q => !a.includes(q));
  assert.ok(only1, 'a lift unique to session 1');
  const j = c.indexOf(only1);
  /* user override: that lift is Progress in session 1 */
  const g = { prog: { 1: [only1] } };
  assert.ok(alertFor(g, [only1], STALL).A, 'Progress in its day: alert');
  /* and Stimulus (override without it) in its day: no alert */
  const g2 = { prog: { 1: c.filter(q => q != only1).slice(0, 2) } };
  assert.equal(alertFor(g2, [only1], STALL).A, null, 'Stimulus: no alert');
  /* Progress in one day, Stimulus in another: still counts */
  const shared = a.find(q => c.includes(q));
  if (shared) {
    const g3 = { prog: { 0: [shared], 1: c.filter(q => q != shared).slice(0, 2) } };
    assert.ok(alertFor(g3, [shared], STALL).A, 'Progress in any day counts');
  }
  assert.ok(j >= 0);
});

t('(b) the Today mini alert and the Gym alert follow the same filter', () => {
  const x = boot(base({})); const s = stimN(x, 0)[0], p = progN(x, 0)[0];
  const bs = boot(base({ wl: wl([s], STALL) })), bp = boot(base({ wl: wl([p], STALL) }));
  assert.equal(bs.T.galhtml(1), ''); assert.ok(bp.T.galhtml(1).includes('Strength is stalling'));
});

/* ---------- (c) texts ---------- */
t('(c) texts exist in Spanish, with no emoji, em dash or exclamation', () => {
  const es = {
    'Are you sure you want more than 4?': '¿Seguro que quieres más de 4?',
    'Progressing on more than 4 lifts per session tends to slow recovery. You can do it, but watch your fatigue.': 'Progresar en más de 4 ejercicios por sesión suele frenar la recuperación. Puedes hacerlo, pero vigila la fatiga.',
    'Yes, add': 'Sí, añadir', 'Cancel': 'Cancelar',
  };
  const b = boot(base({}), 'es');
  for (const [en, e] of Object.entries(es)) {
    assert.equal(b.T.D[en], e, en);
    assert.ok(js.includes(en), 'english key is in the source: ' + en);
    assert.ok(!/[\u{1F300}-\u{1FAFF}\u2600-\u27BF—!]/u.test(en + e), en);
  }
  assert.ok(!js.includes('Max 4 progress lifts per session'), 'dead translation removed');
});

console.log('gym-prog-alert: ' + n + ' tests passed');
