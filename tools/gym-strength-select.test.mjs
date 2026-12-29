/* Dev-only test: selecting a point on Gym > Progress > Strength (forma-v234). Real boot of the page script in a vm with a DOM stub. Run: node tools/gym-strength-select.test.mjs */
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
  const probe = '\n;globalThis.__t={gPlan,gSnapDay,gday,save,gdl,galert,gLogRir,S:()=>S,goSection,go,render,navCur,get gSub(){return gSub},get glg(){return glg},get hd(){return hd},setLang:l=>{LANG=l;applyLang()},get LANG(){return LANG},ts,D,DK,R,gMuscleCard,gMuscleWeek,gvPlanItems,gvSort,gvDay,today,GVUP,GVLO,GLOSS,gview,gHomeToday,gHomeHtml,gcalcPanel,oneRM,get gcr(){return gcr},gsetup,gequipCard,gwcal,gprCard,grecCard,gcharts,gchView,gpts,gchartList,galhtml,get gchSel(){return gchSel},get gpTab(){return gpTab},glgHtmlGet:()=>glgHtml,get glgX(){return glgX},get gdr(){return gdr},gDraftGet,get glgKey(){return glgKey},get gchPt(){return gchPt},get main(){return document.getElementById("main").innerHTML},get gout(){return document.querySelector("#gout").innerHTML},hist:()=>history};';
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
const dAgo = k => { const d = new Date(now); d.setDate(d.getDate() - k); return ymd(d) };
const prog = (g, lang) => { const b = boot(base(g), lang); if (lang) b.T.setLang(lang); b.click('ggo', { k: 'prog' }); return b };

const BP = 'Flat bench press (barbell or machine)';
/* three sessions; the last two share the same day (keys #2 and #3), with different weights */
const sess = g => {
  g.wl = {
    [dAgo(14) + '#1']: { d: dAgo(14), t: 'Upper A', ex: { [BP]: [[50, 8, 2]], 'Lat pulldown': [[40, 10, 2]] }, sn: { t: 'Upper A', items: [] } },
    [dAgo(7) + '#2']: { d: dAgo(7), t: 'Upper A', ex: { [BP]: [[60, 8, 2]] }, sn: { t: 'Upper A', items: [] } },
    [dAgo(7) + '#3']: { d: dAgo(7), t: 'Upper B', ex: { [BP]: [[70, 5, 2]] }, sn: { t: 'Upper B', items: [] } },
  };
  return g;
};
const strips = h => [...h.matchAll(/<button type="button" class="gcp" data-a="gcpt" data-k="([^"]+)" aria-pressed="(\w+)" aria-label="([^"]*)" style="([^"]*)"><\/button>/g)].map(m => ({ k: m[1], on: m[2] == 'true', label: m[3], style: m[4] }));
const detail = h => (/<div class="gcd".*?<\/div><\/div>/.exec(h) || [''])[0];
const sel = (b, k) => { b.ins.gpsel = BP; b.click('gcpt', { k }) };

t('gpts: each point carries the key of its session', () => {
  const b = prog(sess(ROUT()));
  assert.equal(b.T.gpts(BP).map(x => x.k).join(), [dAgo(14) + '#1', dAgo(7) + '#2', dAgo(7) + '#3'].join());
});

t('no selection: one full-height strip per point, none pressed, no detail row', () => {
  const b = prog(sess(ROUT()));
  b.ins.gpsel = BP;
  const h = b.T.gchView(BP), s = strips(h);
  assert.equal(s.length, 3);
  assert.ok(s.every(x => !x.on));
  assert.ok(!h.includes('class="gcd"') && !h.includes('r="8"'));
  assert.ok(s.every(x => /top:7\.50%;height:75\.00%/.test(x.style)), 'strip covers the plot area height');
  const w = s.map(x => +/width:([\d.]+)%/.exec(x.style)[1]), l = s.map(x => +/left:([\d.]+)%/.exec(x.style)[1]);
  assert.ok(Math.abs(l[1] - (l[0] + w[0])) < 0.05 && Math.abs(l[2] - (l[1] + w[1])) < 0.05, 'strips are contiguous');
  assert.ok(l[0] >= 0 && l[2] + w[2] <= 100.01);
});

t('selecting a point: pressed strip, ring, date, weight x reps, 1RM and Open workout with its key', () => {
  const b = prog(sess(ROUT())), k = dAgo(7) + '#2';
  sel(b, k);
  assert.deepEqual(b.errs, []);
  assert.equal(JSON.stringify(b.T.gchPt), JSON.stringify({ n: BP, k }));
  const h = b.T.gchView(BP), s = strips(h);
  assert.deepEqual(s.map(x => x.on), [false, true, false]);
  assert.ok(h.includes('r="8"'));
  const d = detail(h);
  assert.ok(d.includes('60 kg × 8'), d);
  assert.ok(d.includes('Estimated 1RM') && d.includes(' 76 kg') || /Estimated 1RM<\/span> [\d.]+ kg/.test(d), d);
  assert.ok(d.includes('data-a="glog" data-k="' + k + '"') && d.includes('Open workout'), d);
  assert.ok(/aria-label="[^"]*60 kg × 8, est\. 1RM [\d.]+ kg"/.test(h), 'aria-label has date and value');
});

t('tapping another point moves the selection', () => {
  const b = prog(sess(ROUT()));
  sel(b, dAgo(14) + '#1'); sel(b, dAgo(7) + '#3');
  const h = b.T.gchView(BP);
  assert.deepEqual(strips(h).map(x => x.on), [false, false, true]);
  assert.ok(detail(h).includes('70 kg × 5'));
});

t('open workout opens the session by key, also with two sessions on the same day', () => {
  for (const k of [dAgo(7) + '#2', dAgo(7) + '#3']) {
    const b = prog(sess(ROUT()));
    sel(b, k);
    b.click('glog', { k });
    assert.deepEqual(b.errs, []);
    assert.equal(b.T.glgKey, k);
    assert.equal(b.T.S().gym.wl[b.T.glgKey].t, k.endsWith('#2') ? 'Upper A' : 'Upper B');
  }
});

t('back from the session shows Strength with the same exercise', () => {
  const b = prog(sess(ROUT())), k = dAgo(7) + '#3';
  sel(b, k);
  b.click('glog', { k });
  assert.equal(b.T.glg != null, true, 'the session is open over Progress');
  b.click('gcancel');
  assert.equal(b.T.glg, null);
  assert.equal(b.T.gSub, 'prog');
  assert.equal(b.T.gpTab, 'str');
  b.T.gview();
  assert.ok(b.T.gout.includes('id="gpsel"'));
  assert.ok(b.T.gout.includes('value="' + BP + '" selected'), 'same exercise');
  assert.ok(b.T.gchView(BP).includes('<b>' + BP + '</b>'));
});

t('changing the exercise clears the selection', () => {
  const b = prog(sess(ROUT()));
  sel(b, dAgo(7) + '#2');
  for (const f of b.listeners.change || []) f({ target: { id: 'gpsel', value: 'Lat pulldown' } });
  assert.equal(b.T.gchPt, null);
  b.ins.gpsel = 'Lat pulldown';
  assert.ok(!b.T.gchView('Lat pulldown').includes('class="gcd"'));
  assert.ok(!b.T.gchView(BP).includes('class="gcd"'), 'coming back to the first exercise shows no stale selection');
});

t('unit lb: circle titles, detail and labels use lb, never kg', () => {
  const g = sess(ROUT()); g.unit = 'lb';
  const b = prog(g), k = dAgo(7) + '#2';
  sel(b, k);
  const h = b.T.gchView(BP);
  assert.ok(!/ kg/.test(h), 'no kg anywhere in the chart view');
  assert.ok(/<title>[^<]*60 lb × 8[^<]* lb<\/title>/.test(h));
  assert.ok(detail(h).includes('60 lb × 8') && /Estimated 1RM<\/span> [\d.]+ lb/.test(detail(h)));
});

t('Spanish: Abrir entrenamiento, 1RM estimado and aria-label', () => {
  const b = prog(sess(ROUT()), 'es'), k = dAgo(7) + '#2';
  sel(b, k);
  const h = b.T.gchView(BP), d = detail(h);
  assert.equal(b.T.ts('Open workout'), 'Abrir entrenamiento');
  assert.ok(d.includes('Open workout'));
  assert.equal(b.T.ts('Mar 5, 60 kg × 8, est. 1RM 76 kg'), 'Mar 5, 60 kg × 8, 1RM est. 76 kg');
  assert.equal(b.T.ts('Mar 5, , est. 1RM 76 kg'), 'Mar 5, , 1RM est. 76 kg');
  assert.ok(!/—/.test(b.T.ts('Open workout')));
});

console.log(n + ' tests passed');
