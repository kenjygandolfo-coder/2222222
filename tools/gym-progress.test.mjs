/* Dev-only test for Gym > Progress and records (forma-v159): delivery 1 one muscle criterion, delivery 2 summary, tabs, Strength select, Records.
   Real boot of the page script in a vm with a small DOM stub (no browser needed). Run: node tools/gym-progress.test.mjs
   (d) gMuscleWeek is the single source: coherent numbers, ordering, "Ver todos", no second card with other numbers.
   (f) recovery on the Gym home only with data, (g) 1RM and Log max inside the exercise log. (a) empty state, (b) summary line and tabs, (c) Strength select with Best and Last, (e) Records recent and All, (h) Spanish and short visible text. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const js = html.split('<script>').pop().split('</script>')[0];
let n = 0;
const t = (name, f) => { try { f(); n++; console.log('ok  ' + name) } catch (e) { e.message = name + ': ' + e.message; throw e } };

function boot(state, lang) {
  const ins = {};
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
    querySelector: s => s == '#gout' ? (main.innerHTML.includes('id="gout"') ? gout : null) : s == '#main' ? main : s == 'header h1 .brand' ? null : s[0] == '#' && s.slice(1) in ins ? { value: ins[s.slice(1)] } : stub,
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
  const probe = '\n;globalThis.__t={gPlan,gSnapDay,gday,save,gdl,galert,gLogRir,S:()=>S,goSection,go,render,navCur,get gSub(){return gSub},get glg(){return glg},get hd(){return hd},setLang:l=>{LANG=l;applyLang()},get LANG(){return LANG},ts,D,DK,R,gMuscleCard,gMuscleWeek,gvPlanItems,gvSort,gvDay,today,GVUP,GVLO,GLOSS,gview,gHomeToday,gHomeHtml,gcalcPanel,oneRM,get gcr(){return gcr},gsetup,gequipCard,gwcal,gprCard,grecCard,gcharts,gchView,gpts,gchartList,galhtml,get gchSel(){return gchSel},get gpTab(){return gpTab},glgHtmlGet:()=>glgHtml,get glgX(){return glgX},get gdr(){return gdr},gDraftGet,get glgKey(){return glgKey},get main(){return document.getElementById("main").innerHTML},get gout(){return document.querySelector("#gout").innerHTML},hist:()=>history};';
  try { vm.runInContext(js + probe, ctx, { filename: 'index.html' }) } catch (e) { errs.push(e) }
  try { ctx.__t.go('gym') } catch (e) { errs.push(e) }
  const click = (a, o = {}) => {
    const b = { dataset: Object.assign({ a }, o), closest: () => null };
    b.closest = () => b;
    const ev = { target: { closest: s => (s == 'button' ? b : null), classList: { contains: () => false } }, preventDefault() {}, composedPath: () => [] };
    for (const f of listeners.click || []) { try { f(ev) } catch (e) { errs.push(e) } }
  };
  return { T: ctx.__t, errs, ins, click, win, listeners, hist: () => ({ hi, len: hist.length, st: hist[hi].state }), back: () => win.history.back() };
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
  const rt = js.slice(js.indexOf('function gRtL1('), js.indexOf('function gMvFocus('));
  assert.ok(!rt.includes('gMuscleCard') && !js.slice(js.indexOf('function gequipCard('), js.indexOf('let gaddOpen=')).includes('gMuscleCard'), 'My routine has no weekly sets card (it lives in Progress > Muscles)');
  assert.ok(!/MBAND\[/.test(js.replace(/const gvBand=[^\n]*/, '')), 'MBAND is read only by gvBand');
});

t('routine screen and progress screen show the same numbers', () => {
  const b = boot(base(logged(ROUT(), ['Barbell bench press'], 12)));
  const card = b.T.gMuscleCard(), eq = b.T.gequipCard(0, 0);
  assert.ok(!eq.includes(card) && !/Weekly sets by muscle/.test(eq), 'routine screen does not repeat the card');
});

t('help: hlp(sets) explains effective sets and the range', () => {
  const b = boot(base(ROUT())), s = b.T.GLOSS.sets.join(' ');
  assert.ok(/Hard sets/.test(s) && /4 reps of failure/.test(s) && /10-18/.test(s) && /8-16/.test(s), s);
  assert.ok(b.T.gMuscleCard().includes('data-a="hlp"'));
});


/* ---- delivery 2: Progress and records screen ---- */
const dAgo = k => { const d = new Date(now); d.setDate(d.getDate() - k); return ymd(d) };
/* six weekly sessions with rising bench weight (a PR each time) and a flat pulldown */
const hist6 = g => { g.wl = {}; for (let w = 5; w >= 0; w--) g.wl[dAgo(w * 7) + '#' + w] = { d: dAgo(w * 7), t: 'Upper A', ex: { 'Flat bench press (barbell or machine)': [[50 + 5 * (5 - w), 8, 2], [50 + 5 * (5 - w), 7, 2]], 'Lat pulldown': [[40, 10, 2]] }, sn: { t: 'Upper A', items: [] } }; return g };
const prog = (g, lang) => { const b = boot(base(g), lang); if (lang) b.T.setLang(lang); b.click('ggo', { k: 'prog' }); return b };
const plain = h => h.replace(/<p class="note info hlpn"[^>]*>.*?<\/p>/g, '').replace(/<svg.*?<\/svg>/g, '').replace(/<option[^>]*>/g, '').replace(/<[^>]+>/g, '\n').split('\n').map(x => x.trim()).filter(Boolean);
const tabsOf = h => [...h.matchAll(/<button[^>]*role="tab"[^>]*>/g)].map(m => m[0]);

t('(a) no sessions at all: only the empty state, no tabs, no cards', () => {
  const b = prog(ROUT()), h = b.T.gout;
  assert.deepEqual(b.errs, []);
  assert.equal(b.T.gSub, 'prog');
  assert.ok(h.includes('No workouts yet') && h.includes('Log your first session and your progress shows up here.'));
  assert.ok(/<button class="btn p gtb" data-a="wmopen" data-i="\d" data-d="[\d-]+">Start<\/button>/.test(h), 'Start opens the same workout as the home button');
  for (const k of ['role="tablist"', 'role="tab"', 'id="gch"', 'id="gpsel"', 'Weekly sets per muscle', 'Recovery', 'data-a="gcalc"', 'data-a="gcal"', 'data-a="gptab"', 'this month']) assert.ok(!h.includes(k), 'empty state hides ' + k);
  assert.ok(/class="card gem"/.test(h) && h.includes('data-a="gback"'));
  const es = prog(ROUT(), 'es');
  assert.deepEqual(es.errs, []);
  assert.ok(es.T.gout.includes('>Empezar<'), 'Spanish button label');
  assert.equal(es.T.ts('No workouts yet'), 'Aún no hay entrenamientos');
  assert.equal(es.T.ts('Log your first session and your progress shows up here.'), 'Registra tu primera sesión y tu progreso aparecerá aquí.');
  const nr = prog({ yrs: .5, days: 4, min: 65 });
  assert.deepEqual(nr.errs, []);
  assert.ok(nr.T.gout.includes('data-a="greconf">Create your routine</button>') && !nr.T.gout.includes('role="tablist"'), 'no routine: Create your routine');
});

t('(a) the empty-state button starts the workout (draft resumes, log opens)', () => {
  const b = prog(ROUT());
  b.click('glog', { i: '0', d: TD });
  assert.deepEqual(b.errs, []);
  assert.ok(b.T.glg != null, 'a workout log opened from the empty state button');
});

t('(b) one-line summary and three tabs (tablist, aria-selected, 44px, Strength first)', () => {
  const b = prog(hist6(ROUT())), h = b.T.gout;
  assert.deepEqual(b.errs, []);
  const line = plain(h).find(x => /sessions? · \d+ this month · last: /.test(x));
  assert.ok(line && /^6 sessions · [1-6] this month · last: /.test(line), line);
  assert.ok(h.includes('role="tablist"') && h.includes('aria-label="Progress and records"'));
  const tb = tabsOf(h);
  assert.equal(tb.length, 3);
  assert.deepEqual(tb.map(x => /data-k="(\w+)"/.exec(x)[1]), ['str', 'mus', 'rec']);
  assert.deepEqual(tb.map(x => /aria-selected="(\w+)"/.exec(x)[1]), ['true', 'false', 'false']);
  assert.deepEqual([...h.matchAll(/role="tab"[^>]*>([^<]+)</g)].map(m => m[1]), ['Strength', 'Muscles', 'Records']);
  assert.ok(/role="tabpanel" aria-labelledby="gpt-str"/.test(h) && /id="gpt-str"[^>]*aria-controls="gpp"/.test(h));
  assert.ok(/\.seg\.seg2\.seg2 \.btn\.btn::after\{[^}]*top:-8px;bottom:-8px/.test(html) && /\.seg\.seg2\.seg2 \.btn\.btn\{[^}]*min-height:28px/.test(html), 'tabs are a 28px segment inside a 44px hit area (28 + 2 x 8)');
  assert.ok(!h.includes('Gym stats') && !h.includes('class="gst"') && !html.includes('.gst{'), 'old stat tiles are gone');
  const one = prog((() => { const g = ROUT(); g.wl = { [TD + '#1']: { d: TD, t: 'U', ex: { 'Flat bench press (barbell or machine)': [[60, 8, 2]] }, sn: { t: 'U', items: [] } } }; return g })());
  assert.ok(plain(one.T.gout).some(x => /^1 session · 1 this month · last: /.test(x)), 'singular');
});

t('(b) tabs switch the panel, add no history entry, keep the tab on re-render, Back returns to Gym home', () => {
  const b = prog(hist6(ROUT()));
  const h0 = b.hist();
  b.click('gptab', { k: 'mus' });
  assert.deepEqual(b.errs, []);
  assert.equal(b.T.gpTab, 'mus');
  let h = b.T.gout;
  assert.ok(h.includes('Weekly sets per muscle') && !h.includes('id="gch"') && !h.includes('Recent records'));
  assert.deepEqual(tabsOf(h).map(x => /aria-selected="(\w+)"/.exec(x)[1]), ['false', 'true', 'false']);
  b.click('gptab', { k: 'rec' });
  h = b.T.gout;
  assert.ok(h.includes('Recent records') && !h.includes('Weekly sets per muscle') && !h.includes('id="gpsel"'));
  assert.deepEqual(b.hist(), h0, 'no history entry per tab');
  b.T.gview();
  assert.deepEqual(tabsOf(b.T.gout).map(x => /aria-selected="(\w+)"/.exec(x)[1]), ['false', 'false', 'true'], 'tab kept on re-render');
  b.click('gptab', { k: 'bogus' });
  assert.equal(b.T.gpTab, 'str', 'unknown tab falls back to Strength');
  b.click('gptab', { k: 'mus' });
  b.back();
  assert.equal(b.T.gSub, '', 'Back returns to Gym home');
  assert.ok(b.T.gout.includes('data-a="ggo"') && !b.T.gout.includes('role="tablist"'));
  b.click('ggo', { k: 'prog' });
  assert.ok(b.T.gout.includes('id="gpsel"'), 'entering Progress again opens Strength');
});

t('(c) Strength: select of exercises with data (progress lifts first), chart, Best and Last in the gym unit', () => {
  const g = hist6(ROUT()), b = prog(g), h = b.T.gout;
  assert.deepEqual(b.errs, []);
  assert.ok(!h.includes('data-a="gchs"') && !h.includes('class="chips') && !h.includes('Stimulus lifts'), 'button list is gone');
  assert.ok(/<label class="f gm08"><span>Progress by exercise<\/span><select id="gpsel">/.test(h));
  const opts = [...h.matchAll(/<option value="([^"]*)"( selected)?>/g)].map(m => [m[1], !!m[2]]);
  const withData = b.T.gchartList(); const names = [...withData.pr, ...withData.st].map(x => x.n).filter(n => b.T.gpts(n).length);
  assert.deepEqual(opts.map(o => o[0]), names, 'only exercises with data, progress lifts first');
  assert.deepEqual(opts.map(o => o[0]).sort(), ['Flat bench press (barbell or machine)', 'Lat pulldown']);
  assert.equal(opts[0][0], 'Flat bench press (barbell or machine)', 'progress lift before the other');
  const pr = withData.pr.map(x => x.n);
  const prData = pr.filter(n => names.includes(n));
  if (prData.length) assert.ok(prData.includes(opts[0][0]), 'first option is a progress lift'); else console.log('note: no progress lift with data', pr.join());
  assert.equal(opts.filter(o => o[1]).length, 1);
  const sel = opts.find(o => o[1])[0];
  assert.ok(h.includes('<div id="gch">') && h.includes('<svg class="gsv'), 'chart');
  assert.equal(sel, opts[0][0], 'default is the first with data');
  const chart = b.T.gchView('Flat bench press (barbell or machine)');
  assert.ok(/Best: 75 kg × 8 \(est\. 1RM \d+(\.\d)? kg\)/.test(chart), 'best: ' + plain(chart).join('|'));
  assert.ok(new RegExp('Last: 75 kg × 8, ').test(chart) && chart.includes(b.T.gMuscleCard && '') , 'last');
  assert.ok(/Last: 75 kg × 8, [A-Za-z]{3}/.test(chart) || /Last: 75 kg × 8, \d/.test(chart), 'readable date');
  const lb = ROUT(); lb.unit = 'lb';
  const c2 = boot(base(hist6(lb))).T.gchView('Flat bench press (barbell or machine)');
  assert.ok(/Best: 75 lb × 8 \(est\. 1RM [\d.]+ lb\)/.test(c2) && /Last: 75 lb/.test(c2) && !/ kg/.test(c2.replace(/<svg.*?<\/svg>/g, '')), 'unit lb');
});

t('(c) choosing an exercise sets gchSel (view state), shows its chart and pushes no history', () => {
  const b = prog(hist6(ROUT()));
  const h0 = b.hist();
  const other = ['Flat bench press (barbell or machine)', 'Lat pulldown'].find(n => !b.T.gcharts().includes('value="' + n + '" selected'));
  for (const f of b.listeners.change || []) f({ target: { id: 'gpsel', value: other } });
  assert.deepEqual(b.errs, []);
  assert.equal(b.T.gchSel, other);
  assert.ok(b.T.gcharts().includes('value="' + other + '" selected'));
  assert.ok(b.T.gchView(other).includes('<b>' + other + '</b>'));
  b.T.gview();
  assert.ok(b.T.gout.includes('value="' + other + '" selected'), 'choice kept on re-render');
  assert.deepEqual(b.hist(), h0);
});

t('(c) an exercise with one session shows the chart point and the hint, none with data shows a hint', () => {
  const g = ROUT(); g.wl = { [TD + '#1']: { d: TD, t: 'U', ex: { 'Flat bench press (barbell or machine)': [[60, 8, 2]] }, sn: { t: 'U', items: [] } } };
  const b = prog(g);
  assert.ok(b.T.gout.includes('Log one more session to see the trend.') && /Best: 60 kg × 8/.test(b.T.gout));
  const g2 = ROUT(); g2.wl = { [TD + '#1']: { d: TD, t: 'U', ex: { 'Flat bench press (barbell or machine)': [[0, 0, 2]] }, sn: { t: 'U', items: [] } } };
  const b2 = prog(g2);
  assert.deepEqual(b2.errs, []);
  assert.ok(b2.T.gout.includes('Log a lift with weight to see its chart.') && !b2.T.gout.includes('id="gpsel"'));
});

t('(e) Records: recent records with readable dates and "All (n)" behind a details', () => {
  const b = prog(hist6(ROUT())); b.click('gptab', { k: 'rec' });
  const h = b.T.gout;
  assert.deepEqual(b.errs, []);
  assert.ok(/<h3><span class="ic[^>]*>.*?<\/span>Recent records /.test(h) && h.includes('data-a="hlp"'), 'heading with ?');
  const i = h.indexOf('<details class="wd" data-more="grall"');
  assert.ok(i > 0 && /<summary>All \(2\)<\/summary>/.test(h), 'All (n) details');
  const recent = (h.slice(0, i).match(/<div class="it">/g) || []).length;
  assert.ok(recent >= 1 && recent <= 5, 'recent: ' + recent);
  assert.ok(/<div class="it"><b>[^<]+<\/b> · <span class="mut">([A-Za-z]{3,}\.? \d{1,2}|\d{1,2} [A-Za-z]{3,})/.test(h.slice(0, i)), 'readable date next to the name');
  assert.ok(h.slice(i).includes('class="grx"') && h.slice(i).includes('Best estimated 1RM'));
  assert.ok(!/class="grx"/.test(h.slice(0, i)), 'full detail only inside All');
  assert.ok(!plain(h).join(' ').includes('Warm-ups, skipped exercises') && h.includes('hlp-prs-pr'), 'long note is behind the ?');
  assert.ok(b.T.GLOSS.prs[1].includes('Warm-ups, skipped exercises'));
});

t('(e) Records with no counted data: one message and Start, no All, no cards', () => {
  const g = ROUT(); g.wl = { [dAgo(10) + '#1']: { d: dAgo(10), t: 'U', ex: { 'Flat bench press (barbell or machine)': [[0, 0, 2]] }, sn: { t: 'U', items: [] } } };
  const b = prog(g); b.click('gptab', { k: 'rec' });
  const h = b.T.gout;
  assert.deepEqual(b.errs, []);
  assert.deepEqual(plain(b.T.gprCard()).filter(x => !/^Start$/.test(x)), ['No records yet']);
  assert.ok(/data-a="wmopen" data-i="\d" data-d="[\d-]+">Start<\/button>/.test(h) && !h.includes('All (') && !h.includes('Recent records'));
  const nr = boot(base({ yrs: .5, days: 4, min: 65, wl: g.wl }));
  assert.ok(nr.T.gprCard().includes('data-a="greconf">Create your routine'), 'no routine: Create your routine');
});

t('(h) Spanish: tabs, select label, empty states, summary, Best/Last, All, rename of the exercise progress label', () => {
  const b = boot(base(ROUT()), 'es'); b.T.setLang('es');
  const T = x => b.T.ts(x);
  assert.equal(T('Strength'), 'Fuerza'); assert.equal(T('Muscles'), 'Músculos'); assert.equal(T('Records'), 'Récords');
  assert.equal(T('Progress by exercise'), 'Progreso por ejercicio');
  assert.equal(T('No sessions yet for this exercise.'), 'Aún no hay sesiones de este ejercicio.');
  assert.equal(T('No records yet'), 'Aún no hay récords');
  assert.equal(T('Recent records'), 'Récords recientes');
  assert.equal(T('All (7)'), 'Todos (7)');
  assert.equal(T('12 sessions · 3 this month · last: 3 Dec'), '12 sesiones · 3 este mes · último: 3 Dec');
  assert.equal(T('1 session · 1 this month · last: 3 Dec'), '1 sesión · 1 este mes · último: 3 Dec');
  assert.equal(T('Best: 75 kg × 8 (est. 1RM 95 kg)'), 'Mejor: 75 kg × 8 (1RM est. 95 kg)');
  assert.equal(T('Last: 75 kg × 8, 3 Dec'), 'Último: 75 kg × 8, 3 Dec');
  assert.equal(T('Log a lift with weight to see its chart.'), 'Registra un ejercicio con peso para ver su gráfica.');
  assert.ok(!html.includes('Ejercicio de progresos'), 'the old label is not in the app');
  assert.ok(b.T.GLOSS.e1 && b.T.GLOSS.prs && b.T.D[b.T.GLOSS.e1[1]] && b.T.D[b.T.GLOSS.prs[1]], 'new help entries have es');
});

t('(h) visible blocks in every tab are short, long explanations sit behind ? and no em dash or emoji', () => {
  for (const lang of [undefined, 'es']) for (const tab of ['str', 'mus', 'rec']) {
    const b = prog(hist6(ROUT()), lang); b.click('gptab', { k: tab });
    assert.deepEqual(b.errs, []);
    const h = b.T.gout;
    for (const x of plain(h)) {
      assert.ok(x.length <= 110, tab + ' ' + (lang || 'en') + ': ' + x.length + ' ' + x);
      assert.ok(!/—|\p{Extended_Pictographic}/u.test(x), 'dash or emoji: ' + x);
    }
    assert.ok(h.includes('data-a="hlp"'), tab + ' has a ? help');
  }
});

t('(h) Spanish real boot: every Progress state renders without errors and with Spanish tab names', () => {
  const b = prog(hist6(ROUT()), 'es');
  for (const k of ['mus', 'rec', 'str']) { b.click('gptab', { k }); assert.deepEqual(b.errs, [], k); }
  assert.equal(b.T.ts('Strength'), 'Fuerza');
  b.back();
  assert.equal(b.T.gSub, '');
  assert.deepEqual(b.errs, []);
});

/* ---- delivery 3: recovery on the home, 1RM and Log max inside the exercise ---- */
const dAgoS = k => dAgo(k);
const withSleep = (g, hrs, days) => { const o = base(g); o.slp = {}; for (let i = 0; i < days; i++) o.slp[dAgoS(i)] = hrs; return o };
const home = (o, lang) => { const b = boot(o, lang); if (lang) b.T.setLang(lang); b.T.go('gym'); return b };

t('(f) recovery: nothing on the home or Progress without enough sleep or stress data', () => {
  for (const o of [base(hist6(ROUT())), withSleep(hist6(ROUT()), 5, 1)]) {
    const b = home(o);
    assert.deepEqual(b.errs, []);
    assert.ok(!b.T.gHomeHtml().includes('grec') && !b.T.gHomeHtml().includes('Recovery'), 'no recovery card on the home');
    assert.equal(b.T.grecCard(), '');
  }
});

t('(f) recovery: one compact line with state and ? on the Gym home when there is data, never in Progress', () => {
  for (const [hrs, st] of [[5, 'Watch recovery'], [8, 'Recovery OK']]) {
    const b = home(withSleep(hist6(ROUT()), hrs, 4)), h = b.T.gHomeHtml();
    assert.deepEqual(b.errs, []);
    assert.ok(h.includes('class="card gmb16 grec"') && h.includes('>' + st + '<'), st);
    assert.ok(h.includes('data-a="hlp"') && h.includes('id="hlp-recov-home"') && /id="hlp-recov-home" hidden/.test(h), 'explanation behind ?');
    const card = b.T.grecCard();
    assert.ok(!/<p class="(mut|cap)/.test(card.replace(/<div class="note info hlpn".*$/s, '')), 'only the line is visible');
    assert.ok(h.indexOf('grec') < h.indexOf('data-a="ggo"'), 'above the three rows');
    b.click('ggo', { k: 'prog' });
    for (const k of ['str', 'mus', 'rec']) { b.click('gptab', { k }); const o = b.T.gout; assert.ok(!o.includes('Recovery') && !o.includes('grec') && !o.includes('gdlon'), 'Progress ' + k + ' has no recovery'); }
  }
});

t('(f) recovery: Spanish line and real boot without errors', () => {
  const b = home(withSleep(hist6(ROUT()), 5, 4), 'es');
  assert.deepEqual(b.errs, []);
  assert.ok(b.T.gHomeHtml().includes('Watch recovery'));
  assert.equal(b.T.ts('Watch recovery'), b.T.D['Watch recovery']);
  assert.equal(b.T.ts('Recovery'), 'Recuperación');
  assert.ok(b.T.GLOSS.recov && b.T.D[b.T.GLOSS.recov[1]], 'recov help has a Spanish text');
});

/* the log only shows set inputs once the lift has equipment: give every planned lift of day 0 one */
const withEq = o => { const h = openLogRaw(o).T.glgHtmlGet(); o.gym.eq = {}; for (const m of h.matchAll(/data-a="sgeq" data-n="([^"]*)"/g)) o.gym.eq[m[1].replace(/&amp;/g, '&')] = 'machine'; return o };
const openLogRaw = o => { const b = boot(JSON.parse(JSON.stringify(o))); b.click('glog', { i: '0', d: TD }); return b };
const openLog = (g, lang) => { const o = withEq(base(g)); const b = boot(o, lang); if (lang) b.T.setLang(lang); b.click('glog', { i: '0', d: TD }); return b };
const firstEx = h => { const m = /data-a="glgtool" data-k="rm" data-j="(\d+)" data-n="([^"]*)"/.exec(h); return { j: m[1], n: m[2].replace(/&amp;/g, '&') } };

t('(g) the exercise log has 1RM and Log max actions, panels closed by default, one open at a time', () => {
  const b = openLog(hist6(ROUT()));
  assert.deepEqual(b.errs, []);
  let h = b.T.glgHtmlGet();
  assert.ok(b.T.glg != null && h.includes('data-a="glgtool" data-k="rm"') && h.includes('data-a="glgtool" data-k="mx"'));
  assert.ok(!h.includes('id="rmw"') && !h.includes('data-a="gcset"') && h.includes('aria-expanded="false"'));
  const { j, n } = firstEx(h);
  b.click('glgtool', { k: 'rm', j, n });
  h = b.T.glgHtmlGet();
  assert.ok(h.includes('id="rmw"') && h.includes('id="rmr"') && h.includes('data-a="gcalcgo"') && h.includes("Epley") && h.includes('id="hlp-1rm-calc"') && !h.includes('data-a="gcset"'));
  b.click('glgtool', { k: 'mx', j, n });
  h = b.T.glgHtmlGet();
  assert.ok(h.includes('data-a="gcset"') && h.includes('id="cw' + j + '"') && !h.includes('id="rmw"'), 'Log max replaces the 1RM panel');
  b.click('glgtool', { k: 'mx', j, n });
  assert.ok(!b.T.glgHtmlGet().includes('data-a="gcset"'), 'toggles closed');
  assert.deepEqual(b.errs, []);
});

t('(g) 1RM panel starts from the last set, Epley result, percentage table and copy text', () => {
  const g = hist6(ROUT()), nm = /data-a="sgeq" data-n="([^"]*)"/.exec(openLogRaw(base(g)).T.glgHtmlGet())[1].replace(/&amp;/g, '&');
  const b = openLog(g), { j, n } = firstEx(b.T.glgHtmlGet());
  assert.equal(n, nm);
  b.click('glgtool', { k: 'rm', j, n });
  let h = b.T.glgHtmlGet();
  const last = [...h.matchAll(new RegExp('<input id="lw' + j + '_\\d+"[^>]*>', 'g'))].map(m => /value="([\d.]+)"/.exec(m[0])).filter(Boolean).map(m => [0, 0, m[1]]).pop();
  assert.ok(last, 'the exercise has a prefilled set');
  assert.equal(last[2], '75');
  assert.ok(new RegExp('id="rmw"[^>]*value="75"').test(h) && /id="rmr"[^>]*value="7"/.test(h), 'weight and reps come from the last set');
  b.ins.rmw = '80'; b.ins.rmr = '5';
  b.click('gcalcgo');
  assert.deepEqual(b.errs, []);
  h = b.T.glgHtmlGet();
  const r = b.T.oneRM(80, 5);
  assert.ok(Math.abs(r.oneRM - 80 * (1 + 5 / 30)) < .6, 'Epley: ' + r.oneRM);
  assert.ok(h.includes('Estimated 1RM') && h.includes('<div class="pbig"') && h.includes('>' + r.oneRM + '<small>'), 'result');
  assert.ok(h.includes('<td>100%</td>') && h.includes('<td>50%</td>') && h.includes('1 rep max'), 'full 100% to 50% table');
  const cp = /data-a="gcalccopy" data-t="([^"]*)"/.exec(h);
  assert.ok(cp && cp[1].includes('1RM ≈ ' + r.oneRM + ' kg') && cp[1].includes('80 × 5') && cp[1].includes('Epley'), 'copy text');
  b.ins.rmw = '0'; b.click('gcalcgo');
  assert.ok(b.T.glgHtmlGet().includes('id="rmw"'), 'invalid input keeps the panel');
});

t('(g) Log max saves to S.gym.cal like the old screen and a myo lift reads it', () => {
  const b = openLog(hist6(ROUT())), { j, n } = firstEx(b.T.glgHtmlGet());
  b.click('glgtool', { k: 'mx', j, n });
  b.ins['cw' + j] = '100'; b.ins['cr' + j] = '5';
  b.click('gcset', { i: j, n, h: '1' });
  assert.deepEqual(b.errs, []);
  const r = b.T.oneRM(100, 5), c = b.T.S().gym.cal[n];
  assert.ok(c && c.rm == r.oneRM && c.pw == 100 && c.pr == 5 && c.t == TD, JSON.stringify(c));
  assert.ok(b.T.glgHtmlGet().includes('value="100"'), 'the panel shows the saved weight');
  b.ins['cw' + j] = '0'; b.click('gcset', { i: j, n, h: '1' });
  assert.equal(b.T.S().gym.cal[n].pw, 100, 'invalid input does not overwrite');
});

t('(g) the old screens and buttons are gone, nothing from the calculator was lost, Spanish labels', () => {
  for (const k of ["a=='gcalc'", "a=='gcal'", 'gcalcView', 'gcalView', 'cTools', 'calc_open=1', 'cal_open=1']) assert.ok(!js.includes(k), k + ' removed');
  for (const k of ['data-a="gcalcgo"', 'data-a="gcset"', 'data-a="gcalccopy"', 'RMUSE', 'Epley', 'calLine(', 'oneRM(pw,pr)', 'id="rmw"', 'id="rmr"']) assert.ok(js.includes(k), k + ' kept');
  const b = openLog(hist6(ROUT()), 'es'), { j, n } = firstEx(b.T.glgHtmlGet());
  assert.deepEqual(b.errs, []);
  for (const k of ['Log max', 'Copied', 'Could not copy', 'Copy']) assert.ok(b.T.D[k] && b.T.D[k] != k, 'es ' + k);
  b.click('glgtool', { k: 'mx', j, n });
  assert.deepEqual(b.errs, []);
  assert.ok(b.T.glgHtmlGet().includes('data-a="gcset"'));
});

t('(i) real boot matrix: states x languages, Progress, every tab, selector, See all, Back, home, and the exercise panels', () => {
  const states = [['no workouts', () => base(ROUT())], ['routine without sessions', () => base({ yrs: .5, days: 4, min: 65 })], ['several weeks with PRs', () => base(hist6(ROUT()))], ['sleep and stress data', () => { const o = withSleep(hist6(ROUT()), 5, 5); o.str = {}; for (let i = 0; i < 4; i++) o.str[dAgo(i)] = 4; return o }]];
  for (const lang of [undefined, 'es']) for (const [nm, mk] of states) {
    const b = boot(mk(), lang);
    if (lang) b.T.setLang(lang);
    b.T.go('gym');
    const at = nm + ' ' + (lang || 'en');
    assert.deepEqual(b.errs, [], at + ' home');
    b.click('ggo', { k: 'prog' });
    for (const k of ['mus', 'rec', 'str']) { b.click('gptab', { k }); assert.deepEqual(b.errs, [], at + ' ' + k); }
    for (const f of b.listeners.change || []) f({ target: { id: 'gpsel', value: 'Lat pulldown' } });
    b.T.gview();
    const h0 = b.hist().hi;
    b.back();
    assert.equal(b.T.gSub, '', at + ' back to home');
    assert.deepEqual(b.errs, [], at + ' back');
    assert.ok(b.hist().hi < h0 || h0 == 0, at + ' history went back');
    if (nm == 'sleep and stress data') assert.ok(b.T.gHomeHtml().includes('grec'), at + ' recovery on home');
    b.click('glog', { i: '0', d: TD });
    assert.deepEqual(b.errs, [], at + ' log');
  }
  const b = openLog(hist6(ROUT()), 'es'), { j, n } = firstEx(b.T.glgHtmlGet());
  b.click('glgtool', { k: 'rm', j, n }); b.ins.rmw = '100'; b.ins.rmr = '3'; b.click('gcalcgo');
  assert.ok(b.T.glgHtmlGet().includes('id="rmw"'));
  b.click('glgtool', { k: 'mx', j, n }); b.ins['cw' + j] = '90'; b.ins['cr' + j] = '6'; b.click('gcset', { i: j, n, h: '1' });
  assert.deepEqual(b.errs, []);
  assert.ok(b.T.S().gym.cal[n]);
});

console.log('\n' + n + ' tests passed');
