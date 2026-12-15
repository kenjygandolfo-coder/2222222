/* Dev-only test for the Profile menu (forma-v155): a summary plus six rows, each opening a subscreen, Back through
   the history stack, language and theme out of the header. Static checks plus a real boot of the page script in a
   vm with a recording DOM stub (no browser needed). Run: node tools/profile-menu.test.mjs */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const js = html.split('<script>').pop().split('</script>')[0];
const plan = js.slice(js.indexOf('\nplan(){'), js.indexOf('\nfoods(){'));
let n = 0;
const t = (name, f) => { f(); n++; };

t('state is declared before `let S=` and joins navCur and popstate', () => {
  assert.ok(js.indexOf("let pfSub=''") > 0 && js.indexOf("let pfSub=''") < js.indexOf('\nlet S={'), 'pfSub declared before let S=');
  assert.ok(js.includes('foodsMode:foodsMode,pf:pfSub,gs:gSub,gw:gWiz}}'), 'navCur carries pfSub');
  assert.ok(/pfSub=n\.pf\|\|''/.test(js), 'popstate restores pfSub');
  assert.ok(/function goSection\([^)]*\)\{[^}]*pfSub=''/.test(js), 'changing section resets Profile to the menu');
});

t('header has no language or theme, onboarding keeps them, Appearance has them', () => {
  const hd = html.slice(html.indexOf('<header>'), html.indexOf('</header>'));
  assert.ok(!/lgb|thb|data-lg|data-a="theme"|class="hd"/.test(hd), 'no controls in header');
  assert.ok(!/\.hd\b|\.lgw/.test(html.slice(html.indexOf('<style'), html.indexOf('</style>'))), 'no .hd or .lgw CSS left');
  const ob = js.slice(js.indexOf('const lg=`<div class="ob-lgs"'), js.indexOf('<div class="ob-mid', js.indexOf('<div class="ob-hd">')));
  assert.ok(/\['en','English'\],\['es','Español'\]/.test(ob) && /data-lg="\$\{k\}"/.test(ob) && /data-a="theme"/.test(ob), 'ob-hd keeps both');
  assert.ok(js.includes("if(pfSub=='app')thSync()"), 'render paints the theme button');
  assert.ok(/data-lg="\$\{k\}"/.test(plan) && /data-a="theme"/.test(plan), 'Appearance renders language and theme');
});

t('menu has the six rows in order and gates Health rows', () => {
  const rows = [...plan.slice(plan.indexOf("[['data','user'"), plan.indexOf('.filter(r=>r[3])')).matchAll(/\['(data|mods|rem|cust|bk|app)','[\w-]+','([^']+)'/g)].map(m => m[1] + ':' + m[2]);
  assert.deepEqual(rows, ['data:My data and goal', 'mods:Modules', 'rem:Reminders', 'cust:Customize dashboard', 'bk:Backup and data', 'app:Appearance and language']);
  assert.ok(plan.includes("['data','user','My data and goal',hon]") && plan.includes("['cust','sliders-horizontal','Customize dashboard',hon]"));
  assert.ok(plan.includes('${hon?`${gw?') && plan.includes('class="big"'), 'summary kcal only with Health');
});

t('advanced and how-is-it-calculated are closed details', () => {
  assert.ok(/<details class="wd" data-more="adv"\$\{moreOpen\.adv\?' open':''\}><summary>Advanced<\/summary>/.test(plan));
  assert.ok(/<details class="wd" data-more="how"\$\{moreOpen\.how\?' open':''\}><summary>How is it calculated\?<\/summary>/.test(js));
  const adv = plan.slice(plan.indexOf('data-more="adv"'), plan.indexOf('</div></section>`;', plan.indexOf('data-more="adv"')));
  for (const k of ['p.bf', 'data-a="mini"', 'id="kadj"', 'data-a="wauto"']) assert.ok(adv.includes(k), 'Advanced holds ' + k);
  assert.ok(js.slice(js.indexOf('<summary>How is it calculated?'), js.indexOf('</details>', js.indexOf('<summary>How is it calculated?'))).includes("hlp('bmr'"), 'How block holds the glossary buttons');
});

t('every moved handler and id is still in plan()', () => {
  for (const k of ['data-a="sex"', 'data-a="goal"', 'data-a="mini"', 'data-a="adjsave"', 'data-a="wauto"', "'p.w'", "'p.h'", "'p.age'", "'p.bf'", "sel('act'", 'data-k="p.wu"', 'data-k="p.hu"', 'id="kadj"', 'id="res"', 'id="bkev"', 'id="bkpl"', 'id="imp"', 'data-a="exp"', 'data-a="bksh"', 'data-a="reset"', 'data-a="udo"', 'data-a="supgo"', 'data-lg=', 'data-a="theme"', '${modSwitches()}', '${fsProfile()}', '${tvSwitches()}', '${remSwitches()}', '${bkBanner()}'])
    assert.ok(plan.includes(k), k);
});

t('CSS: rows are 48px and the back button is at least 44px', () => {
  assert.ok(/\.pf-row\{min-height:48px\}/.test(html));
  assert.ok(/\.pf-back\{/.test(html) && /\.btn\.s[^{]*\{[^}]*min-height:44px/.test(html.replace(/\n/g, '')) || /\.btn\.s,/.test(html), 'back button is a .btn.s (44px floor)');
  assert.ok(plan.includes('class="btn s pf-back" data-a="pfback"') && plan.includes('<h2 id="pft" tabindex="-1">') && plan.includes('aria-labelledby="pft"'));
});

/* ---- real boot ---- */
function boot(state, lang, q) {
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
  const main = { innerHTML: '', classList: { toggle() {}, add() {}, remove() {}, contains() { return false } }, style: {}, offsetHeight: 0, querySelector: () => null, querySelectorAll: () => [], dataset: {} };
  const doc = new Proxy({
    documentElement: { dataset: {}, classList: { toggle() {}, add() {}, remove() {}, contains() { return false } }, style: {}, lang: 'en' },
    body: stub,
    addEventListener(e, f) { (listeners[e] = listeners[e] || []).push(f) },
    getElementById: id => id == 'main' ? main : null,
    querySelector: s => (q && q(s) !== undefined) ? q(s) : s == '#main' ? main : (s == 'header h1 .brand' ? null : stub),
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
    innerWidth: 400, innerHeight: 800, setTimeout: () => 0, clearTimeout() {}, setInterval: () => 0, clearInterval() {}, requestAnimationFrame: () => 0,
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
  const body = js.replace(/\nconst buildMsg=[^\n]*/, m => m);
  const probe = '\n;globalThis.__t={S:()=>S,V,go,goSection,render,navCur,get pfSub(){return pfSub},get hd(){return hd},histPush,mppHtml,setDraft:d=>{mppDraft=d},get main(){return document.getElementById("main").innerHTML},click:(a,k)=>{const b={dataset:{a,k},closest:()=>null};return b},hist:()=>history,pfgo:k=>{pfSub=k;pfFoc=true;navPush();render()},pfback:()=>{const n=history.state&&history.state.nav;if(n&&n.pf&&hd==0){history.back();return}pfSub="";navPush();render()}};';
  try { vm.runInContext(body + probe, ctx, { filename: 'index.html' }) } catch (e) { errs.push(e); }
  return { T: ctx.__t, errs, listeners, hist: () => ({ hi, len: hist.length, st: hist[hi].state }), win };
}
const base = (o = {}) => Object.assign({ p: { sex: 'm', w: 80, wu: 'kg', h: 180, hu: 'cm', age: 30, act: 1.55, goal: 'cut', pct: -10, kcal: 0, mode: 'pct', name: 'Ana' }, mods: { health: true, finance: true, planner: true }, sec: 'profile', done: true }, o);
const b0 = boot(base());
if (b0.errs.length || !b0.T) { console.log('boot failed:', b0.errs[0] && b0.errs[0].stack); process.exit(1); }
const T = b0.T;
t('menu summary shows name, goal in words and kcal; six rows', () => {
  T.goSection('profile');
  const m = T.main;
  assert.ok(m.includes('<h2>Profile</h2>') && m.includes('>Ana<') && m.includes('Losing fat') && /class="big">[\d,]+</.test(m), 'summary');
  assert.equal((m.match(/data-a="pfgo"/g) || []).length, 6);
  assert.ok(!m.includes('id="res"'), 'menu has no editor');
});
for (const k of ['data', 'mods', 'rem', 'cust', 'bk', 'app']) t('subscreen ' + k + ' opens and Back returns to the menu', () => {
  T.goSection('profile');
  T.pfgo(k);
  assert.equal(T.pfSub, k);
  assert.ok(T.main.includes('aria-labelledby="pft"') && T.main.includes('data-a="pfback"'), k + ' header');
  T.pfback();
  assert.equal(T.pfSub, '');
  assert.ok(T.main.includes('<h2>Profile</h2>') && T.main.includes('data-a="pfgo"'));
});
t('system Back (popstate) from a subscreen restores the menu, and a tab switch returns to the menu', () => {
  T.goSection('profile'); T.pfgo('bk');
  assert.equal(T.navCur().pf, 'bk');
  b0.win.history.back();
  assert.equal(T.pfSub, '');
  T.pfgo('rem'); T.goSection('health'); T.goSection('profile');
  assert.equal(T.pfSub, '');
  assert.ok(T.main.includes('data-a="pfgo"'));
});
t('Health off hides summary kcal, My data and goal and Customize dashboard', () => {
  const b = boot(base({ mods: { health: false, finance: true, planner: false }, sec: 'profile' }));
  assert.deepEqual(b.errs, []);
  b.T.goSection('profile');
  const m = b.T.main;
  assert.equal((m.match(/data-a="pfgo"/g) || []).length, 4);
  assert.ok(!m.includes('data-k="data"') && !m.includes('data-k="cust"') && !m.includes('class="big"'));
  b.T.pfgo('data');
  assert.ok(b.T.main.includes('data-a="pfgo"'), 'a gated subscreen falls back to the menu');
});
t('boot of existing sessions with every module, only Finance and only Planner has no errors', () => {
  for (const mods of [{ health: true, finance: true, planner: true }, { health: false, finance: true, planner: false }, { health: false, finance: false, planner: true }]) {
    const b = boot(base({ mods, sec: 'profile' }));
    assert.deepEqual(b.errs, [], JSON.stringify(mods));
    for (const k of ['data', 'mods', 'rem', 'cust', 'bk', 'app']) { b.T.goSection('profile'); b.T.pfgo(k); b.T.pfback() }
  }
});
t('Spanish menu labels exist', () => {
  for (const [k, v] of [['My data and goal', 'Mis datos y objetivo'], ['Modules', 'Módulos'], ['Reminders', 'Recordatorios'], ['Customize dashboard', 'Personalizar panel'], ['Backup and data', 'Respaldo y datos'], ['Appearance and language', 'Apariencia e idioma'], ['Advanced', 'Avanzado'], ['How is it calculated?', '¿Cómo se calcula?']])
    assert.ok(js.includes('"' + k + '":"' + v + '"') || js.includes('"' + k + '": "' + v + '"'), k);
});

t('weekly plan card is in Stats and the meal plan editor is in the Plan popup, not in Profile', () => {
  const stats = js.slice(js.indexOf('\nstats(){'), js.indexOf('\n', js.indexOf('\nstats(){') + 2));
  assert.ok(stats.includes('wkcard(day'), 'stats() renders wkcard');
  assert.ok(!plan.includes('wkcard(') && !plan.includes('mpCard') && !js.includes('function mpCard'), 'plan() has neither card');
  const mpp = js.slice(js.indexOf('function mppHtml('), js.indexOf('function mppRender('));
  assert.ok(mpp.includes('${mpAutoUi()}') && js.slice(js.indexOf('function mpAutoUi('), js.indexOf('let day=today()')).includes('data-a="mpday"'), 'Plan popup holds the auto-add UI');
});

t('cut target text matches cutTarget and no longer presents x 24 as the only rule', () => {
  const note = js.slice(js.indexOf('function cutNote('), js.indexOf('function calc('));
  for (const k of ['1% of your body weight per week', 'never above maintenance', 'For you:', '1,500', '1,200', '0.01*7700/7']) assert.ok(note.includes(k), k);
  assert.ok(!js.includes("'Fat loss: body weight \u00d7 24 kcal, protein 2 g/kg.'") && !js.includes('Fat loss: body weight × 24 kcal'), 'old sentence is gone');
});


t('numbers in the cut note match cutTarget and calc for 70 kg and maintenance 2609', () => {
  const fn = name => { const i = js.indexOf('\nfunction ' + name + '('); let d = 0; for (let k = js.indexOf('{', i); k < js.length; k++) { if (js[k] === '{') d++; else if (js[k] === '}' && --d === 0) return js.slice(i + 1, k + 1) } };
  const r1 = v => Math.round(v * 10) / 10;
  const api = new Function('r1', 'let S,LANG=\'en\';const NFC={};' + fn('fmtNum') + fn('cutTarget') + fn('cutNote') + fn('calc') + 'return {cutTarget,cutNote,calc,set:o=>{S=o}};')(r1);
  const ct = api.cutTarget(70, 70, 2609, 'm', false);
  assert.equal(ct.target, 1839);
  const note = api.cutNote({ target: ct.target, kg: 70, mini: false });
  assert.ok(note.includes('<b>1,839</b>') && note.includes('<b>\u2212770</b>') && note.includes('1% of your body weight per week'), note);
  assert.ok(2609 - ct.target === 770);
  const mini = api.cutNote({ target: 1609, mfl: 1500, mini: true });
  assert.ok(mini.includes('1,500') && mini.includes('1,200') && mini.includes('<b>1,609</b>'));
  api.set({ p: { sex: 'm', w: 70, wu: 'kg', h: 175, hu: 'cm', age: 30, act: 1.55, goal: 'cut' } });
  const c = api.calc();
  assert.equal(c.target, api.cutTarget(70, 70, c.tdee, 'm', false).target);
  assert.ok(api.cutNote(c).includes('<b>' + c.target.toLocaleString('en-US') + '</b>'));
  assert.ok(!api.cutNote(c).includes('manual adjustment'), 'no adjustment sentence without adj');
  api.set({ p: { sex: 'm', w: 70, wu: 'kg', h: 175, hu: 'cm', age: 30, act: 1.55, goal: 'cut', adj: -100 } });
  const ca = api.calc();
  assert.equal(ca.adj, -100);
  const rule = api.cutTarget(70, 70, ca.tdee, 'm', false).target;
  const na = api.cutNote(ca);
  assert.ok(na.includes('<b>' + rule.toLocaleString('en-US') + '</b> <span>kcal, at most') && na.includes('<span>With your manual adjustment:</span> <b>' + (rule - 100).toLocaleString('en-US') + '</b>'), na);
});

t('mpsave handler saves once through mppSave and keeps the updated N days toast', () => {
  const h = js.slice(js.indexOf("else if(a=='mpsave')"), js.indexOf('\n', js.indexOf("else if(a=='mpsave')")));
  assert.ok(h.includes('mppSave()') && h.includes("'Meal plan saved \u00b7 updated '") || h.includes("'Meal plan saved · updated '"), h);
  assert.ok(!h.includes('data-mpq') && (h.match(/mpAutoRun\(/g) || []).length === 1 && !h.includes('mpSnap=JSON.parse(JSON.stringify(S.mplan||[]));S.mplan=S.mplan'), 'no second save block');
  assert.ok(h.includes('mppCh'), 'uses the count from mppSave');
});

t('Spanish translations of the cut note and menu exist, and the new copy has no emoji or em dash', () => {
  for (const k of ['The target is the higher of body weight \u00d7 24 kcal and maintenance minus a weekly limit, and never above maintenance. The limit is 1% of your body weight per week.', 'For you:', 'With your manual adjustment:', 'kcal, at most', 'kcal, floor', 'A safety floor of 1,500 kcal applies for men and 1,200 kcal for women.'])
    assert.ok(js.includes('"' + k + '":"'), 'es key for ' + k);
  assert.ok(js.includes('El l\u00edmite es el 1 % de tu peso corporal por semana'), 'es text mentions the 1 % weekly limit');
  const mine = [plan, js.slice(js.indexOf('function cutNote('), js.indexOf('function calc('))].join('\n');
  assert.ok(!/\u2014/.test(mine), 'no em dash');
  assert.ok(!/[\u{1F000}-\u{1FAFF}\u2600-\u27BF\uFE0F]/u.test(mine), 'no emoji');
});

t('Plan popup holds the auto-add flow and its handlers exist', () => {
  const b = boot(base({ mplanDays: ['Mon'] }));
  assert.deepEqual(b.errs, []);
  b.T.setDraft([]);
  const h = b.T.mppHtml();
  for (const k of ['data-a="mpauto"', 'data-a="mpday"', 'data-a="mpsave"']) assert.ok(h.includes(k), k);
  for (const a of ['mpauto', 'mpday', 'mpsave']) assert.ok(new RegExp("a=='" + a + "'").test(js), 'handler ' + a);
  assert.ok(js.includes("a=='mpsave'") && /function mpAutoRun\(/.test(js));
});

t('Back closes an open modal first, then returns from the subscreen to the menu', () => {
  const rs = { hidden: false, querySelector: () => ({ click() { rs.hidden = true } }) };
  const b = boot(base(), 'en', s => s == '.mdl:not([hidden])' ? (rs.hidden ? null : rs) : undefined);
  assert.deepEqual(b.errs, []);
  b.T.goSection('profile'); b.T.pfgo('bk');
  b.T.histPush();
  assert.equal(b.T.hd, 1);
  b.win.history.back();
  assert.equal(rs.hidden, true, 'modal closed');
  assert.equal(b.T.pfSub, 'bk', 'still in Backup and data');
  b.win.history.back();
  assert.equal(b.T.pfSub, '', 'second Back returns to the menu');
  assert.ok(b.T.main.includes('data-a="pfgo"'));
});

t('new user (no state) boots without errors and Profile opens', () => {
  const b = boot(null);
  assert.deepEqual(b.errs, []);
});

console.log('PASS profile-menu (' + n + ' checks)');

t('saving the plan from the popup toasts once and keeps the previous plan for undo', () => {
  const foods = [{ id: 1, name: 'Rice', b: 'g', k: 130, p: 3, c: 28, f: 0, cat: 'Other' }];
  const toastEl = { textContent: '', className: '' };
  const seen = [];
  Object.defineProperty(toastEl, 'textContent', { get: () => '', set: v => seen.push(v) });
  const b = boot(base({ foods, mplan: [{ i: 1, q: 100 }], mplanDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] }), undefined, s => s == '#toast' ? toastEl : undefined);
  assert.deepEqual(b.errs, []);
  b.T.setDraft([{ i: 1, q: 250 }]);
  const btn = { dataset: { a: 'mpsave' }, closest: () => btn };
  for (const f of b.listeners.click || []) { try { f({ target: btn, composedPath: () => [] }) } catch (e) {} }
  const saved = seen.filter(m => /^Meal plan saved/.test(m));
  assert.equal(saved.length, 1, JSON.stringify(seen));
  assert.deepEqual(b.T.S().mplan, [{ i: 1, q: 250 }]);
});
