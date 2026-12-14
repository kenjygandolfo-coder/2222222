/* Dev-only test for Gym > Progress, muscle volume (forma-v159, delivery 1): one criterion for done / planned / in range.
   Real boot of the page script in a vm with a small DOM stub (no browser needed). Run: node tools/gym-progress.test.mjs
   (d) gMuscleWeek is the single source: coherent numbers, ordering, "Ver todos", no second card with other numbers. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const js = html.split('<script>').pop().split('</script>')[0];
let n = 0;
const t = (name, f) => { try { f(); n++; console.log('ok  ' + name) } catch (e) { e.message = name + ': ' + e.message; throw e } };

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
  const glgroot = { innerHTML: '', classList: cl, style: {}, querySelector: () => null, querySelectorAll: () => [], dataset: {} };
  const doc = new Proxy({
    documentElement: { dataset: {}, classList: cl, style: {}, lang: 'en' },
    body: stub,
    addEventListener(e, f) { (listeners[e] = listeners[e] || []).push(f) },
    getElementById: id => id == 'main' ? main : id == 'glgroot' ? glgroot : null,
    querySelector: s => s == '#gout' ? (main.innerHTML.includes('id="gout"') ? gout : null) : s == '#main' ? main : s == 'header h1 .brand' ? null : stub,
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
  const probe = '\n;globalThis.__t={gPlan,gSnapDay,gday,save,gdl,galert,gLogRir,S:()=>S,goSection,go,render,navCur,get gSub(){return gSub},get glg(){return glg},get hd(){return hd},setLang:l=>{LANG=l;applyLang()},get LANG(){return LANG},ts,D,DK,R,gMuscleCard,gMuscleWeek,gvPlanItems,gvSort,gvDay,today,GVUP,GVLO,GLOSS,gview,gHomeToday,gHomeHtml,gsetup,gequipCard,gwcal,gprCard,grecCard,gcharts,galhtml,glgHtmlGet:()=>glgHtml,get glgX(){return glgX},get gdr(){return gdr},gDraftGet,get glgKey(){return glgKey},get main(){return document.getElementById("main").innerHTML},get gout(){return document.querySelector("#gout").innerHTML},hist:()=>history};';
  try { vm.runInContext(js + probe, ctx, { filename: 'index.html' }) } catch (e) { errs.push(e) }
  try { ctx.__t.go('gym') } catch (e) { errs.push(e) }
  const click = (a, o = {}) => {
    const b = { dataset: Object.assign({ a }, o), closest: () => null };
    b.closest = () => b;
    const ev = { target: { closest: s => (s == 'button' ? b : null), classList: { contains: () => false } }, preventDefault() {}, composedPath: () => [] };
    for (const f of listeners.click || []) { try { f(ev) } catch (e) { errs.push(e) } }
  };
  return { T: ctx.__t, errs, click, win, listeners, hist: () => ({ hi, len: hist.length, st: hist[hi].state }), back: () => win.history.back() };
}

const ymd = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const DOWK = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const now = new Date(), TD = ymd(now);
const base = gym => ({ p: { sex: 'm', w: 80, wu: 'kg', h: 180, hu: 'cm', age: 30, act: 1.55, goal: 'maint', pct: 0, kcal: 0, mode: 'pct', name: 'Ana' }, mods: { health: true, finance: true, planner: true }, sec: 'health', subOf: { health: '' }, gym });
const ROUT = () => ({ days: 4, min: 65, set: 1, sched: DOWK.slice(0, 4) });
/* a logged session this ISO week: `sets` hard sets (RIR 1) for each named lift */
const logged = (g, lifts, sets) => { g.wl = { [TD + '#1']: { d: TD, t: 'Upper A', ex: Object.fromEntries(lifts.map(l => [l, Array.from({ length: sets }, () => [60, 8, 1])])), sn: { t: 'Upper A', items: [] } } }; return g };
const week = b => b.T.gMuscleWeek(b.T.S(), b.T.gvPlanItems(), TD);
/* rows of the card as {name: [done, planned, pill text]} */
const cardRows = h => { const o = {}; for (const m of h.matchAll(/<b>([^<]+)<\/b><span class="mut gvn">([\d.]+) \/ ([\d.]+)<\/span>.*?<span class="hst [^"]*">([^<]+)<\/span>/g)) o[m[1]] = [+m[2], +m[3], m[4]]; return o };

t('gMuscleWeek: nothing logged -> done 0, planned from the routine, neutral state', () => {
  const b = boot(base(ROUT())), W = week(b);
  assert.deepEqual(b.errs, []);
  assert.ok(W.cur);
  for (const g of [...b.T.GVUP, ...b.T.GVLO]) {
    const x = W.m[g];
    assert.deepEqual(Object.keys(x).filter(k => ['done', 'planned', 'lo', 'hi', 'state'].includes(k)).sort(), ['done', 'hi', 'lo', 'planned', 'state'], g);
    assert.equal(x.done, 0);
    assert.ok(x.state == 'plan' || x.state == 'none', g + ' ' + x.state);
    assert.equal(x.state == 'plan', x.planned > 0, g);
  }
  assert.ok(W.m.chest.planned > 0);
});

t('gMuscleWeek: range comes from MBAND (large 10-18, small 8-16) and state from done', () => {
  const g = logged(ROUT(), ['Barbell bench press'], 12), b = boot(base(g)), W = week(b);
  assert.deepEqual([W.m.chest.lo, W.m.chest.hi], [10, 18]);
  assert.deepEqual([W.m.biceps.lo, W.m.biceps.hi], [8, 16]);
  assert.equal(W.m.chest.done, 12);
  assert.equal(W.m.chest.state, 'ok');
  assert.equal(W.m.triceps.done, 6, 'compound credits secondary muscles half');
  assert.equal(W.m.triceps.state, 'low');
  const g2 = logged(ROUT(), ['Barbell bench press'], 4), W2 = week(boot(base(g2)));
  assert.equal(W2.m.chest.state, 'low');
  const g3 = logged(ROUT(), ['Barbell bench press'], 19), W3 = week(boot(base(g3)));
  assert.equal(W3.m.chest.state, 'high');
});

t('gMuscleWeek: sets far from failure (RIR 5+) are not done', () => {
  const g = ROUT(); g.wl = { [TD + '#1']: { d: TD, t: 'U', ex: { 'Barbell bench press': [[60, 8, 1], [60, 8, 5], [60, 8, 6]] }, sn: { t: 'U', items: [] } } };
  assert.equal(week(boot(base(g))).m.chest.done, 1);
});

t('card: every row shows exactly the done / planned and state of gMuscleWeek', () => {
  const b = boot(base(logged(ROUT(), ['Barbell bench press', 'Lat pulldown'], 12))), W = week(b);
  const rows = cardRows(b.T.gMuscleCard().replace(/<details[^>]*>/, '').replace(/<\/details>/, ''));
  const names = Object.keys(rows);
  assert.ok(names.length >= 5, names.join());
  for (const g of Object.keys(W.m)) {
    const x = W.m[g]; if (!(x.done > 0 || x.planned > 0)) continue;
    const lbl = { back: 'Back', 'side delts': 'Lateral delts' }[g] || g[0].toUpperCase() + g.slice(1);
    const r = rows[lbl]; assert.ok(r, 'row for ' + g);
    const r1 = v => Math.round(v * 10) / 10;
    assert.equal(r[0], r1(x.done), g + ' done'); assert.equal(r[1], r1(x.planned), g + ' planned');
    const txt = { low: 'Below range', ok: 'In range', high: 'Above range', cover: 'Covered indirectly', none: 'No sets' }[x.state] || 'Planned: ' + r1(x.planned);
    assert.equal(r[2], txt, g);
  }
});

t('ordering: below range first (largest gap to the minimum first), then in range, then above', () => {
  const b = boot(base(ROUT()));
  const m = (done, lo, hi, state) => ({ done, planned: 12, lo, hi, state });
  const W = { m: { chest: m(12, 10, 18, 'ok'), back: m(1, 10, 18, 'low'), quads: m(25, 10, 18, 'high'), biceps: m(6, 8, 16, 'low'), triceps: m(9, 8, 16, 'ok'), glutes: m(19, 10, 18, 'high'), calves: m(0, 8, 16, 'plan') } };
  const o = b.T.gvSort(W);
  assert.equal(o.join(), 'back,calves,biceps,triceps,chest,quads,glutes');
  const st = o.map(g => W.m[g].state);
  const rk = { plan: 0, low: 0, ok: 1, high: 2 };
  assert.ok(st.every((s, i) => i == 0 || rk[st[i - 1]] <= rk[s]), st.join());
});

t('card: shows the muscles below range first and the rest behind "See all" / "Ver todos"', () => {
  const b = boot(base(logged(ROUT(), ['Barbell bench press', 'Lat pulldown'], 12)), 'es'); b.T.setLang('es');
  const W = week(b), h = b.T.gMuscleCard();
  const low = Object.keys(W.m).filter(g => W.m[g].state == 'low' || W.m[g].state == 'plan').length;
  const all = Object.keys(W.m).filter(g => W.m[g].done > 0 || W.m[g].planned > 0).length;
  assert.ok(low > 0 && low < all, low + '/' + all);
  const i = h.indexOf('<details class="wd" data-more="gmall"');
  assert.ok(i > 0, 'See all details present');
  assert.equal((h.slice(0, i).match(/class="gvr"/g) || []).length, low, 'only below-range rows before See all');
  assert.equal((h.slice(i).match(/class="gvr"/g) || []).length, all - low, 'the rest inside');
  assert.ok(/<summary>See all \(\d+\)<\/summary>/.test(h));
  assert.equal(b.T.ts('See all (9)'), 'Ver todos (9)');
  assert.equal(b.T.ts('Below range'), 'Por debajo del rango');
  assert.equal(b.T.ts('In range'), 'En rango');
  assert.equal(b.T.ts('Above range'), 'Por encima del rango');
  assert.equal(b.T.ts('Planned: 12'), 'Planeado: 12');
  assert.equal(b.T.ts('Effective sets done / planned.'), 'Series efectivas hechas / planeadas.');
});

t('card: with nothing below range it shows the first 5', () => {
  const g = ROUT(); g.wl = { [TD + '#1']: { d: TD, t: 'U', ex: { 'Barbell bench press': Array.from({ length: 12 }, () => [60, 8, 1]), 'Lat pulldown': Array.from({ length: 12 }, () => [60, 8, 1]), 'Barbell back squat': Array.from({ length: 12 }, () => [60, 8, 1]), 'Romanian deadlift': Array.from({ length: 12 }, () => [60, 8, 1]), 'Barbell curl': Array.from({ length: 12 }, () => [60, 8, 1]), 'Triceps pushdown': Array.from({ length: 12 }, () => [60, 8, 1]), 'Lateral raise': Array.from({ length: 12 }, () => [60, 8, 1]) }, sn: { t: 'U', items: [] } } };
  const b = boot(base(g)), W = week(b), h = b.T.gMuscleCard();
  const low = Object.keys(W.m).filter(k => W.m[k].state == 'low' || W.m[k].state == 'plan').length;
  const cnt = Object.keys(W.m).filter(k => W.m[k].done > 0 || W.m[k].planned > 0).length;
  const i = h.indexOf('data-more="gmall"');
  const shown = (h.slice(0, i > 0 ? i : h.length).match(/class="gvr"/g) || []).length;
  assert.equal(shown, low || Math.min(5, cnt));
});

t('single source: no gvolCard / gMuscleSummary / gMuscleState, views and refresh read gMuscleWeek', () => {
  for (const k of ['gvolCard', 'gMuscleSummary', 'gMuscleState', 'gvWeekState', 'GV.band', 'GV.red']) assert.ok(!js.includes(k), k + ' is gone');
  assert.ok(js.includes('gMuscleWeek(S,gvPlanItems()'), 'card reads gMuscleWeek');
  const refresh = js.slice(js.indexOf('function gSummaryRefresh()'), js.indexOf('/* Myo-reps load override'));
  assert.ok(refresh.includes('gMuscleCard()'), 'refresh re-renders the one card');
  const view = js.slice(js.indexOf('function gviewImpl('), js.indexOf('function gres('));
  assert.equal((view.match(/gMuscleCard\(\)/g) || []).length, 1, 'progress screen has one muscle card');
  const eq = js.slice(js.indexOf('function gequipCard()'), js.indexOf('function gequipCard()') + 600);
  assert.ok(eq.includes('gMuscleCard()'));
  assert.ok(!/MBAND\[/.test(js.replace(/const gvBand=[^\n]*/, '')), 'MBAND is read only by gvBand');
});

t('routine screen and progress screen show the same numbers', () => {
  const b = boot(base(logged(ROUT(), ['Barbell bench press'], 12)));
  const card = b.T.gMuscleCard(), eq = b.T.gequipCard();
  assert.ok(eq.includes(card), 'routine screen embeds the same card');
});

t('help: hlp(sets) explains effective sets and the range', () => {
  const b = boot(base(ROUT())), s = b.T.GLOSS.sets.join(' ');
  assert.ok(/Hard sets/.test(s) && /4 reps of failure/.test(s) && /10-18/.test(s) && /8-16/.test(s), s);
  assert.ok(b.T.gMuscleCard().includes('data-a="hlp"'));
});

console.log('\n' + n + ' tests passed');
