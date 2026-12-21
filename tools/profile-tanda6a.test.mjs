/* Dev-only test for the Profile fixes (tanda 6a, forma-v178): A25 A27 A30 A38 A39/A64 A54 P9 P13.
   Real boot of the page script in a vm with a small DOM stub (no browser needed). Run: node tools/profile-tanda6a.test.mjs */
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
  const probe = '\n;globalThis.__t={V,pfSet:v=>{pfSub=v},supBody,remSwitches,tvSwitches,SUP_ICONS,supSave,supList,S:()=>S,save,render,go,goSection,goSub,setLang:l=>{LANG=l;applyLang()},ts,D,R,finView,finTxView,finTxList,finBudgetView,finRepView,finForecastView,finScView,finRlView,finRow,finRepVs,finRepRows,finBare,fmtMoney,finMenuSet:v=>{finMenu=v},finReordSet:v=>{finReord=v},finFOSet:v=>{finFO=v},finBMSet:m=>{finBM=m},finTxFSet:o=>{Object.assign(finTxF,o)},finRPSet:o=>{Object.assign(finRP,o)},finFCSet:o=>{Object.assign(finFC,o)},get main(){return document.getElementById("main").innerHTML}};'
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


const st = o => Object.assign({ p: { sex: 'm', w: 80, wu: 'kg', h: 180, hu: 'cm', age: 30, act: 1.55, goal: 'cut', pct: 0, kcal: 0, mode: 'pct', name: '' }, mods: { health: true, finance: true, planner: true }, sec: 'profile', done: true }, o);
const pf = (sub, lang, o) => { const b = boot(st(o), lang); if (lang) b.T.setLang(lang); b.T.pfSet(sub); const h = b.T.V.plan(); assert.deepEqual(b.errs, []); return { b, h } };
const rule = (re, name) => { const m = css.match(re); assert.ok(m, 'css rule ' + name); return m[0] };
const lum = h => { const c = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(v => v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4)); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2] };
const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05) };

for (const lang of ['en', 'es']) {
  const es = lang == 'es';
  t('P9 (' + lang + '): header says Your profile without a name, the name with one; rows are one list', () => {
    const { b, h } = pf('', lang);
    assert.ok(h.includes('Your profile</h3>') && !h.includes('>You</h3>'));
    assert.ok(h.includes('class="seg pf-sw pf-menu"') && (h.match(/pf-row/g) || []).length >= 6);
    assert.ok(h.includes('data-a="pfgo" data-k="data"'));
    assert.ok(/<span class="pf-st">[^]*?<svg/.test(h), 'chevron sits in the right-hand slot');
    if (es) assert.equal(b.T.ts('Your profile'), 'Tu perfil');
    const named = pf('', lang, { p: { sex: 'm', w: 80, wu: 'kg', h: 180, hu: 'cm', age: 30, act: 1.55, goal: 'cut', name: 'Ana' } }).h;
    assert.ok(named.includes('Ana</h3>') && !named.includes('Your profile'));
    const r = rule(/:root \.card \.pf-menu \.btn\.pf-row\{[^}]*\}/, 'menu row');
    assert.ok(/min-height:52px/.test(r) && /border:0/.test(r) && /border-bottom:1px solid var\(--line\)/.test(r) && /border-radius:0/.test(r) && /background:transparent/.test(r));
    assert.ok(/pf-menu \.btn\.pf-row:last-child\{border-bottom:0\}/.test(css));
  });

  t('A25 (' + lang + '): Reminders has no inert Morning until control and no duplicate card title', () => {
    const { b, h } = pf('rem', lang);
    assert.ok(!h.includes('Morning until') && !h.includes('remme'), 'inert control gone');
    assert.ok(h.includes('id="remcf"') && h.includes('Supplements from'), 'supplements reminder time is kept');
    assert.ok(!/<h3>[^]*Reminders<\/h3>/.test(h) && h.includes('id="pft"'), 'page title only');
    assert.ok(!js.includes("e.target.id=='remme'"), 'handler removed');
    if (es) assert.equal(b.T.ts('Creatine from'), 'Creatina desde');
  });

  t('A27/A30 (' + lang + '): Backup buttons share width 12px apart, Reset in its own quiet section, never backed up prompt', () => {
    const { b, h } = pf('bk', lang);
    assert.ok(!/<h3>[^<]*(<[^>]*>)*[^<]*Backup<\/h3>/.test(h), 'no Backup card title');
    assert.ok(h.includes('class="pf-act pf-bkb"') && h.indexOf('data-a="exp"') > 0 && h.includes('id="imp"'));
    const g = rule(/\.pf-act\.pf-bkb\{[^}]*\}/, 'grid');
    assert.ok(/grid-template-columns:1fr;/.test(g) && /gap:12px/.test(g));
    assert.ok(/<button class="btn p" data-a="exp">/.test(h) && h.includes('id="bkpr"'), 'primary Export backup when never backed up');
    const i = h.indexOf('class="card pf-danger"'), j = h.indexOf('data-a="reset"');
    assert.ok(i > h.indexOf('id="bkpl"') && j > i, 'reset sits in a separate card after the backup card');
    assert.ok(!/<h3[^>]*>[^<]*Reset all data/.test(h));
    assert.ok(/data-a="udo">[^]*Undo history<\/button>/.test(h), 'visible Undo label');
    assert.ok(/id="rsdl"/.test(html) && js.includes("a=='reset'){rsOpen()") && html.includes('Erase all data?'), 'confirmation dialog exists');
    const done = pf('bk', lang, { bkLast: new Date().toISOString() }).h;
    assert.ok(/<button class="btn s" data-a="exp">/.test(done) && !done.includes('id="bkpr"'), 'secondary once backed up');
    if (es) { assert.equal(b.T.ts('Undo history'), 'Historial de deshacer'); assert.ok(b.T.ts('You have never backed up. Export a backup to keep a copy of your data.').startsWith('Nunca')) }
  });

  t('A30 (' + lang + '): Appearance has no duplicate card title', () => {
    const { h } = pf('app', lang);
    assert.ok(!/<h3>/.test(h) && h.includes('data-lg="en"') && h.includes('data-a="theme"'));
  });

  t('A38 (' + lang + '): activity labels have no multipliers, the how block keeps the factor', () => {
    const { b, h } = pf('data', lang);
    assert.ok(!/Sedentary \(|\(×1\./.test(h) && /<option value="1.2" [^>]*>Sedentary<\/option>/.test(h));
    assert.ok(/<option value="1\.9" [^>]*>Extra active<\/option>/.test(h));
    assert.ok(js.includes('× Activity ${p.act}') && /<summary>How is it calculated\?/.test(js));
    if (es) for (const k of ['Sedentary', 'Lightly active', 'Moderately active', 'Very active', 'Extra active']) assert.notEqual(b.T.ts(k), k);
  });

  t('A39/A64 (' + lang + '): Customize dashboard puts Learn more below the list; + Add supplement opens the dialog here and turns the panel on', () => {
    const { b, h } = pf('cust', lang, { tv: { sup: false } });
    assert.ok(!/<h3>/.test(h));
    assert.ok(h.indexOf('data-a="tvtog"') < h.indexOf('data-a="supgo"') && h.indexOf('data-a="supgo"') < h.indexOf('<summary>Learn more'), 'order: list, add, learn more');
    assert.ok(/data-k="sup" aria-pressed="false"/.test(h));
    b.T.pfSet('cust');
    b.click('supgo');
    assert.deepEqual(b.errs, []);
    assert.equal(b.T.S().tv.sup, true, 'panel on');
    assert.ok(/data-k="sup" aria-pressed="true"/.test(b.T.V.plan()), 'visible state change in the list');
    assert.ok(js.includes("SHP.sup={dirty:supDirty,away:l=>l!='today'&&!(l=='plan'&&pfSub=='cust')"), 'the supplement sheet stays open on the Profile Customize page and closes on other pages');
    assert.ok(!/supgo'\)\{[^}]*goSection/.test(js) && !/a=='supgo'\)\{[^}]*goSection/.test(js), 'no navigation to Today');
    if (es) assert.equal(b.T.ts('Supplements panel on'), 'Panel de suplementos activado');
  });

  t('A39/A64 (' + lang + '): supplement icon is a picker of app line icons', () => {
    const b = boot(st({ tv: {} }), lang); if (lang) b.T.setLang(lang);
    const h = b.T.supBody('new');
    assert.ok(!/id="supe"[^>]*maxlength/.test(h) && /type="hidden" id="supe"/.test(h));
    const ks = [...h.matchAll(/data-a="supic" data-v="([\w-]+)"/g)].map(m => m[1]);
    assert.deepEqual(ks, [...b.T.SUP_ICONS]);
    assert.ok(ks.length >= 12 && ks.every(k => new RegExp("\\n" + k + ":|'" + k + "':|\\b" + k + ":").test(js.slice(js.indexOf('const ICN={'), js.indexOf('function ic('))) ), 'all from the ICN set');
    assert.ok(/class="btn s ibtn supib"[^>]*aria-pressed="false"[^>]*aria-label="Capsule"/.test(h));
    assert.ok(!/[\u{1F300}-\u{1FAFF}\u2600-\u27BF]/u.test(h), 'no emoji');
    const it = b.T.supSave(b.T.S(), 'new', 'Vitamin D', '', 'flame');
    assert.equal(it.emoji, 'flame');
    assert.equal(b.T.supSave(b.T.S(), 'new', 'Zinc', '', '💊').emoji, '');
    const lg = b.T.S().sup.items; lg.push({ id: 99, name: 'Old pill', dose: '', emoji: '💊' });
    assert.ok(b.T.supList('2026-12-15').includes('💊'), 'legacy emoji still renders');
    assert.ok(/id="supe" value="💊"/.test(b.T.supBody(99)), 'editor keeps the legacy value');
    assert.equal(b.T.supSave(b.T.S(), 99, 'Old pill', '5mg', '💊').emoji, '💊', 'edit save keeps legacy emoji');
    assert.equal(b.T.supSave(b.T.S(), 99, 'Old pill', '5mg', 'flame').emoji, 'flame', 'explicit pick replaces it');
    assert.equal(b.T.supSave(b.T.S(), 99, 'Old pill', '5mg', '').emoji, '', 'explicit clear removes it');
    assert.ok(b.T.supBody(it.id).includes('supib on'), 'saved icon shows as selected');
    assert.ok(b.T.supList(js.length ? '2026-12-15' : '').includes('class="ic"') );
    if (es) assert.equal(b.T.ts('Capsule'), 'Cápsula');
  });
}

t('A54: the Modules flow ends on Done / Listo', () => {
  assert.ok(js.includes("last&&obq?es?'Listo':'Done'"));
});

t('A38: goal pill uses --onpri on olive and the Fat segment is a separate ramp step', () => {
  assert.ok(/\.phero \.gt\{background:color-mix\(in srgb,var\(--onpri\) 12%,var\(--olv-s\)\);color:var\(--onpri\)\}/.test(css));
  const l = { c: '#7A8FB5', f: '#3A3C1E', card: '#FBF7EE' }, d = { c: '#D9DAE0', f: '#787B5A', card: '#1E1E1A' };
  for (const k of [l, d]) assert.ok(ratio(k.f, k.c) >= 3 && ratio(k.f, k.card) >= 3);
  assert.ok(css.includes(':root{--mac-c:#7A8FB5;--mac-f:#3A3C1E}') && css.includes('--mac-c:#D9DAE0;--mac-f:#787B5A'));
  assert.ok(/\.bar\.f i,\.pbar i\.f,\.mac3 \.f span::before\{background:var\(--mac-f\)\}/.test(css) && /\.bar\.c i,\.pbar i\.c,\.mac3 \.c span::before\{background:var\(--mac-c\)\}/.test(css));
});

t('P13: textareas get a 2px --acc focus ring and no free resize', () => {
  assert.ok(/textarea:focus,textarea:focus-visible\{outline:2px solid var\(--acc\);outline-offset:1px\}/.test(css));
  assert.ok(/(^|\})textarea\{resize:none\}#nk_body\{resize:vertical\}/m.test(css.slice(css.indexOf('forma-v178 Profile'))));
});

t('version is forma-v178 everywhere', () => {
  const sw = fs.readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
  const gym = fs.readFileSync(new URL('../gymapp.html', import.meta.url), 'utf8');
  assert.ok(sw.includes("CACHE = 'forma-v210'") && html.includes("BUILD_VER='forma-v210'") && gym.includes("BUILD_VER='forma-v210'"));
});

console.log('profile-tanda6a: ' + n + ' checks passed');
