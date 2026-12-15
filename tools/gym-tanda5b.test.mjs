/* Dev-only test for Gym > My routine in levels (forma-v160): level 1 lists the plan days, level 2 the exercises of a day,
   level 3 one exercise. Back goes exactly one level and keeps scroll and focus. Real boot of the page script in a vm with a
   small DOM stub (no browser needed). Run: node tools/gym-routine.test.mjs */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const js = html.split('<script>').pop().split('</script>')[0];
const css = html.slice(html.indexOf('<style'), html.indexOf('</style>'));
let n = 0;
const t = (name, f) => { try { f() } catch (e) { e.message = name + ': ' + e.message; throw e } n++ };

function boot(state, lang) {
  const store = { forma1: state ? JSON.stringify(state) : null };
  const hist = [{ state: null }];
  const ctxRef = {};
  let focused = '';
  let hi = 0;
  let nsave = 0;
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
    querySelectorAll: sel => sel === '#gout .gxr' && ctxRef.rows ? ctxRef.rows : [],
    createElement: () => stub,
    createTextNode: () => stub,
    createTreeWalker: () => ({ nextNode: () => null }),
  }, { get: (o, k) => k === 'querySelector' ? (s => { const m = /^#gout \[data-row="([^"]+)"\]$/.exec(s); return m ? (gout.innerHTML.includes('data-row="' + m[1] + '"') ? { focus() { focused = m[1] } } : null) : o.querySelector(s) }) : k in o ? o[k] : stub });
  const win = {
    addEventListener(e, f) { (listeners['w:' + e] = listeners['w:' + e] || []).push(f) },
    scrollTo: (x, y) => { if (ctxRef.c) ctxRef.c.scrollY = y }, matchMedia: () => ({ matches: false, addEventListener() {}, addListener() {} }),
    history: null, location: { reload() {}, search: '', hash: '', href: '' }, navigator: { language: lang || 'en', serviceWorker: undefined },
    localStorage: { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = v; nsave++ }, removeItem: k => { delete store[k] } },
    scrollY: 0, scrollBy() {}, innerWidth: 400, innerHeight: 800, setTimeout: () => 0, clearTimeout() {}, setInterval: () => 0, clearInterval() {}, requestAnimationFrame: () => 0,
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
  ctxRef.c = ctx;
  const probe = '\n;globalThis.__t={gPlan,gSnapDay,gday,save,gdl,galert,gLogRir,S:()=>S,goSection,go,render,navCur,get gSub(){return gSub},get glg(){return glg},get hd(){return hd},setLang:l=>{LANG=l;applyLang()},get LANG(){return LANG},ts,D,DK,R,gMuscleCard,gMuscleWeek,gview,gHomeToday,gHomeHtml,gsetup,gequipCard,gwcal,gprCard,grecCard,gcharts,galhtml,glgHtmlGet:()=>glgHtml,get glgX(){return glgX},get gdr(){return gdr},gDraftGet,get glgKey(){return glgKey},get main(){return document.getElementById("main").innerHTML},get gout(){return document.querySelector("#gout").innerHTML},hist:()=>history,get gDay(){return gDay},get gEx(){return gEx},get gOrd(){return gOrd},get gAnn(){return gAnn},get gaddOpen(){return gaddOpen},gRtL1,gRtL2,gwcal:gwcal,isProg,gRestSec,gnm,gMethod,gEquip,gsets,repWin,gGoal,gsug,gprefill,get gopen(){return gopen},setGopen:v=>{gopen=v},getGopen:()=>gopen,gMoveTo,gdn};';
  try { vm.runInContext(js + probe, ctx, { filename: 'index.html' }) } catch (e) { errs.push(e) }
  try { ctx.__t.go('gym') } catch (e) { errs.push(e) }
  const click = (a, o = {}) => {
    const b = { dataset: Object.assign({ a }, o), closest: () => null };
    b.closest = () => b;
    b.parentNode = o.__row || { querySelector: () => o.__input || null, querySelectorAll: () => [] };
    const ev = { target: { closest: s => (s == 'button' || s == '[data-a="' + a + '"]' ? b : null), classList: { contains: () => false } }, preventDefault() {}, composedPath: () => [] };
    for (const f of listeners.click || []) { try { f(ev) } catch (e) { errs.push(e) } }
  };
  const fire = (type, target, extra) => { const ev = Object.assign({ target, preventDefault() {} }, extra); for (const f of listeners[type] || []) { try { f(ev) } catch (e) { errs.push(e) } } };
  return { rows: r => { ctxRef.rows = r }, fire, saves: () => nsave, T: ctx.__t, errs, click, ctx, focused: () => focused, win, listeners, hist: () => ({ hi, len: hist.length, st: hist[hi].state }), back: () => win.history.back() };
}

const ymd = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const DOWK = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const now = new Date(), tdow = (now.getDay() + 6) % 7, TD = ymd(now);
const base = (gym, o = {}) => Object.assign({ p: { sex: 'm', w: 80, wu: 'kg', h: 180, hu: 'cm', age: 30, act: 1.55, goal: 'maint', pct: 0, kcal: 0, mode: 'pct', name: 'Ana' }, mods: { health: true, finance: true, planner: true }, sec: 'health', subOf: { health: 'gym' }, done: true, gym }, o);
const ROUTN = (days, o = {}) => Object.assign({ days, min: 65, set: 1, sched: { 3: ['Mon', 'Wed', 'Fri'], 4: ['Mon', 'Tue', 'Thu', 'Fri'], 5: ['Mon', 'Tue', 'Thu', 'Fri', 'Sat'] }[days] }, o);
const dAgo = k => { const d = new Date(now); d.setDate(d.getDate() - k); return ymd(d) };
const hist6 = g => { g.wl = {}; for (let w = 5; w >= 0; w--) g.wl[dAgo(w * 7) + '#' + w] = { d: dAgo(w * 7), t: 'Upper A', ex: { 'Flat bench press (barbell or machine)': [[50 + 5 * (5 - w), 8, 2], [50 + 5 * (5 - w), 7, 2]], 'Lat pulldown': [[40, 10, 2]] }, sn: { t: 'Upper A', items: [] } }; return g };
const withSleep = (g, hrs, days) => { const o = base(g); o.slp = {}; for (let i = 0; i < days; i++) o.slp[dAgo(i)] = hrs; return o };
const rule = (re, name) => { const m = css.match(re); assert.ok(m, 'css rule ' + name); return m[0] };
const open = (state, lang, sub) => { const b = boot(base(state), lang); if (lang) b.T.setLang(lang); if (sub) b.click('ggo', { k: sub }); return b };

for (const lang of ['en', 'es']) {
  const es = lang == 'es';
  t('A19 (' + lang + '): wizard has no second page title, plain description, hairline unselected chips', () => {
    for (const [d, en, esx] of [[3, 'Full body: every muscle three times a week', 'Cuerpo completo: cada músculo tres veces por semana'], [4, 'Upper / Lower: each muscle twice a week', 'Torso / Pierna: cada músculo dos veces por semana'], [5, 'PHAT: 2 strength days and 3 muscle-building days', 'PHAT: 2 días de fuerza y 3 de hipertrofia']]) {
      const b = open({ days: d, min: 65 }, lang);
      const h = b.T.gsetup(true);
      assert.deepEqual(b.errs, []);
      assert.ok(!/<h2/.test(h) && !h.includes('Set up your plan'), 'no second page title');
      assert.ok(h.includes('How do you train?'), 'card title kept');
      assert.ok(h.includes(en) && !h.includes('system\u2019s main structure') && !h.includes('hits per muscle'));
      if (es) assert.equal(b.T.D[en], esx);
      assert.ok(h.includes('class="card gwiz"'));
    }
    const b = open({ days: 4, min: 65 }, lang);
    assert.ok(b.T.main.includes('<h2>Gym planner</h2>'), 'page title stays (before translation)');
    const u = rule(/\.gwiz \.chips>button\.chip:not\(\.on\)\{[^}]*\}/, 'unselected chip');
    assert.ok(/background:transparent/.test(u) && /border:1px solid var\(--line-ui\)/.test(u));
    assert.ok(!/\.gwiz[^{]*\.chip\.on\{/.test(css), 'selected style untouched');
  });

  t('A40 (' + lang + '): calendar has dots, two-letter codes, today ring, legend, no dashed borders', () => {
    const g = ROUTN(4, { sched: DOWK.slice() });
    g.wl = {}; g.wl[dAgo(2) + '#a'] = { d: dAgo(2), t: 'Upper 1', ex: { 'Lat pulldown': [[40, 10, 2]] }, sn: { t: 'Upper 1', items: [] } };
    const b = open(g, lang); const h = b.T.gwcal();
    assert.deepEqual(b.errs, []);
    assert.ok(h.includes('class="gcdot pl"') && h.includes('class="gcdot dn"') && /<em>[A-Z0-9]{2}<\/em>/.test(h), 'dots and two-letter codes');
    assert.ok(!/<em>[^<]{3,}<\/em>/.test(h), 'no long labels');
    assert.ok(h.includes(es ? '<em>T1</em>' : '<em>U1</em>') && h.includes(es ? '<em>P1</em>' : '<em>L1</em>'), 'split codes');
    assert.ok(/class="gcd [^"]*tod/.test(h), 'today cell');
    assert.ok(h.includes('class="gcl"') && h.includes('Planned</span>') && h.includes('Done</span>'), 'legend');
    if (es) { assert.equal(b.T.D['Planned'], 'Planeado'); assert.equal(b.T.D['Done'], 'Listo') }
    const gcd = css.match(/\.gcd[^{]*\{[^}]*\}/g).join('');
    assert.ok(!/dashed/.test(gcd), 'no dashed borders on calendar cells');
    assert.ok(/\.gcd\.tod\{box-shadow:inset 0 0 0 2px/.test(css), 'today ring');
    assert.ok(/\.gcd em\{[^}]*font-size:12px[^}]*white-space:nowrap/.test(css), '12px one-line code');
    assert.ok(/\.gcdot\{[^}]*width:6px;height:6px;border-radius:50%/.test(css));
  });

  t('A41 (' + lang + '): My routine rows 12px radius, 16px padding, 64px with chevron; Learn more is a 44px row', () => {
    const b = open(ROUTN(4), lang, 'rout'); const h = b.T.gout;
    assert.deepEqual(b.errs, []);
    assert.equal((h.match(/class="btn pf-b pf-row" data-a="gdayo"/g) || []).length, 4);
    assert.ok((h.match(/chevron/g) || []).length >= 4 || (h.match(/<svg/g) || []).length >= 4, 'chevrons');
    const r = rule(/#gout \.pf-row\{[^}]*\}/, 'row');
    assert.ok(/min-height:64px/.test(r) && /border-radius:12px/.test(r) && /padding:0 16px/.test(r) && !/999px/.test(r));
    assert.ok(h.includes('class="more') && h.includes('data-more="mguide"'));
    assert.ok(/\.more \.wd summary\{[^}]*min-height:44px/.test(css) && /\.more summary\{[^}]*min-height:44px/.test(css));
  });

  t('A57 (' + lang + '): Recovery OK pill is one line, palette tone, ? stays 44px', () => {
    const g = ROUTN(4); g.wl = {}; for (let w = 5; w >= 0; w--) g.wl[dAgo(w * 7) + '#' + w] = { d: dAgo(w * 7), t: 'Upper A', ex: { 'Lat pulldown': [[40, 10, 2]] }, sn: { t: 'Upper A', items: [] } };
    const o = withSleep(g, 8, 4); const b2 = boot(o, lang); if (lang) b2.T.setLang(lang); b2.T.go('gym');
    const c = b2.T.grecCard();
    assert.deepEqual(b2.errs, []);
    assert.ok(c.includes('>Recovery OK<') && /class="hst"/.test(c) && !/hst ok|hst w/.test(c), 'neutral palette pill');
    const p = rule(/\.grec \.hst,\.grec \.hst\.ok,\.grec \.hst\.w\{[^}]*\}/, 'pill');
    assert.ok(/white-space:nowrap/.test(p) && /color:var\(--ink\)/.test(p) && /color-mix\(in srgb,var\(--olv-t\) 14%,var\(--card\)\)/.test(p) && !/--ok/.test(p));
    assert.ok(/\.hlp\{[^}]*width:44px;height:44px/.test(css) && c.includes('data-a="hlp"'), '? button 44px');
  });
}
console.log('gym-tanda5b ok (' + n + ')');
