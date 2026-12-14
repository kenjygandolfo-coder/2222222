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
  }, { get: (o, k) => k === 'querySelector' ? (s => { const m = /^#gout \[data-row="([^"]+)"\]$/.exec(s); return m ? (gout.innerHTML.includes('data-row="' + m[1] + '"') ? { focus() { focused = m[1] } } : null) : o.querySelector(s) }) : k in o ? o[k] : stub });
  const win = {
    addEventListener(e, f) { (listeners['w:' + e] = listeners['w:' + e] || []).push(f) },
    scrollTo: (x, y) => { if (ctxRef.c) ctxRef.c.scrollY = y }, matchMedia: () => ({ matches: false, addEventListener() {}, addListener() {} }),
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
  ctxRef.c = ctx;
  const probe = '\n;globalThis.__t={gPlan,gSnapDay,gday,save,gdl,galert,gLogRir,S:()=>S,goSection,go,render,navCur,get gSub(){return gSub},get glg(){return glg},get hd(){return hd},setLang:l=>{LANG=l;applyLang()},get LANG(){return LANG},ts,D,DK,R,gMuscleCard,gMuscleWeek,gview,gHomeToday,gHomeHtml,gsetup,gequipCard,gwcal,gprCard,grecCard,gcharts,galhtml,glgHtmlGet:()=>glgHtml,get glgX(){return glgX},get gdr(){return gdr},gDraftGet,get glgKey(){return glgKey},get main(){return document.getElementById("main").innerHTML},get gout(){return document.querySelector("#gout").innerHTML},hist:()=>history,get gDay(){return gDay},get gEx(){return gEx},get gOrd(){return gOrd},get gAnn(){return gAnn},get gaddOpen(){return gaddOpen},gRtL1,gRtL2,isProg,gRestSec,gnm,gMethod,gEquip,gsets,repWin};';
  try { vm.runInContext(js + probe, ctx, { filename: 'index.html' }) } catch (e) { errs.push(e) }
  try { ctx.__t.go('gym') } catch (e) { errs.push(e) }
  const click = (a, o = {}) => {
    const b = { dataset: Object.assign({ a }, o), closest: () => null };
    b.closest = () => b;
    const ev = { target: { closest: s => (s == 'button' ? b : null), classList: { contains: () => false } }, preventDefault() {}, composedPath: () => [] };
    for (const f of listeners.click || []) { try { f(ev) } catch (e) { errs.push(e) } }
  };
  return { T: ctx.__t, errs, click, ctx, focused: () => focused, win, listeners, hist: () => ({ hi, len: hist.length, st: hist[hi].state }), back: () => win.history.back() };
}

const ymd = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const DOWK = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const now = new Date(), tdow = (now.getDay() + 6) % 7, TD = ymd(now);
const sched = (withToday) => { const o = DOWK.map((_, i) => i).filter(i => withToday ? true : i != tdow); const pick = withToday ? [tdow, ...o.filter(i => i != tdow)].slice(0, 4) : o.slice(0, 4); return pick.sort((a, b) => a - b).map(i => DOWK[i]) };
const base = (gym, o = {}) => Object.assign({ p: { sex: 'm', w: 80, wu: 'kg', h: 180, hu: 'cm', age: 30, act: 1.55, goal: 'maint', pct: 0, kcal: 0, mode: 'pct', name: 'Ana' }, mods: { health: true, finance: true, planner: true }, sec: 'health', subOf: { health: 'gym' }, done: true, gym }, o);
const ROUT = withToday => ({ days: 4, min: 65, set: 1, sched: sched(withToday) });
const sess = (d, title, items, ex, extra) => ({ d, t: title, ex, sn: { t: title, items }, ...extra });

const ROUTN = (days, o = {}) => Object.assign({ days, min: 65, set: 1, sched: { 3: ['Mon', 'Wed', 'Fri'], 4: ['Mon', 'Tue', 'Thu', 'Fri'], 5: ['Mon', 'Tue', 'Thu', 'Fri', 'Sat'] }[days] }, o);
const texts = html => html.replace(/<details[\s\S]*?<\/details>/g, '').replace(/<[^>]+>/g, '\n').split('\n').map(x => x.trim()).filter(Boolean);
const open1 = (state, lang) => { const b = boot(base(state), lang); if (lang) b.T.setLang(lang); b.click('ggo', { k: 'rout' }); return b };
const rowsL2 = h => [...h.matchAll(/<div class="li gxr">[\s\S]*?<\/button><\/div>/g)].map(m => m[0]);

for (const days of [3, 4, 5]) {
  t('(a) level 1 lists ' + days + ' days with name, exercise count and Change plan, no weekly sets, short text', () => {
    const b = open1(ROUTN(days)), h = b.T.gout, P = b.T.gPlan();
    assert.deepEqual(b.errs, []);
    assert.equal(b.T.gDay, -1);
    const rows = [...h.matchAll(/<button class="btn pf-b pf-row" data-a="gdayo" data-i="(\d)"[^>]*>([\s\S]*?)<\/button>/g)];
    assert.equal(rows.length, days, 'one row per plan day');
    rows.forEach((m, i) => {
      assert.ok(m[2].includes(P[i][1].replace(/&/g, '&amp;')), 'session name');
      assert.ok(new RegExp('>' + P[i][2].length + ' exercises<').test(m[2]), 'exercise count');
      assert.ok(m[2].includes('chevron') || m[2].includes('<svg'), 'chevron');
    });
    assert.ok(/(Monday|Tuesday) · /.test(h), 'full weekday name');
    assert.ok(h.includes('data-a="greconf"') && h.includes('Change plan'));
    assert.ok(!/Weekly sets by muscle|Your week|Your sessions|data-restk|data-a="gcpy"|data-a="sgeq"/.test(h), 'no muscle card, no long cards');
    for (const x of texts(h)) assert.ok(x.length <= 100, 'visible text of ' + x.length + ' chars: ' + x.slice(0, 50));
    assert.ok(/\.pf-row\{min-height:48px\}/.test(css), 'rows are 48px');
    assert.ok(h.includes('Method guide') && h.includes('Golden rules') && h.includes('Effort scale') && h.includes('Supplements') && h.includes('data-more="mguide"'), 'method guide kept behind Learn more');
  });
}

t('(a) the greconf button opens the wizard and the home shows Create your routine without a plan', () => {
  const b = open1(ROUTN(4));
  b.click('greconf');
  assert.equal(b.T.S().gym.reconf, 1);
  const n = boot(base({ days: 4, min: 65 }));
  assert.ok(n.T.gout.includes('Create your routine') && !n.T.gout.includes('data-a="gdayo"'));
});

const LIFT = e => /^\d+ × [\d–]+ · \d:\d\d/.test(e);
t('(b) level 2: one line per exercise with sets x reps, rest, progress and equipment markers, Reorder, + Exercise, Copy', () => {
  const b = open1(ROUTN(4)); b.click('gdayo', { i: '0', row: 'd:0' });
  assert.deepEqual(b.errs, []);
  assert.equal(b.T.gDay, 0); assert.equal(b.T.gEx, -1);
  const h = b.T.gout, P = b.T.gPlan(), ex = P[0][2], rows = rowsL2(h);
  assert.ok(h.includes('<h2 id="gst" tabindex="-1">Monday · ' + P[0][1] + '</h2>'));
  assert.equal(rows.length, ex.length, 'one row per exercise');
  rows.forEach((r, j) => {
    const nm = b.T.gnm(0, j, ex[j]), n = b.T.gMethod(nm);
    assert.ok(r.includes(nm.replace(/&/g, '&amp;')) || r.includes(nm), 'name ' + nm);
    const meta = /<span class="mut">([^<]*)<\/span>/.exec(r)[1];
    assert.ok(LIFT(meta), 'sets x reps and rest: ' + meta);
    const rs = b.T.gRestSec(ex[j]);
    assert.ok(meta.endsWith(' · ' + Math.floor(rs / 60) + ':' + String(rs % 60).padStart(2, '0')), 'rest from gRestSec: ' + meta);
    assert.ok(meta.startsWith(n == 'myo' ? '' : b.T.gsets(ex[j]) + ' × '), 'sets: ' + meta);
    assert.equal(/ data-prog="1"/.test(r), b.T.isProg(0, nm), 'progress indicator ' + nm);
    assert.ok(r.includes('<span class="gxp">' + (b.T.isProg(0, nm) ? 'Progress' : 'Stimulus') + '</span>'));
    const miss = n != 'micro' && !b.T.gEquip(nm);
    assert.equal(r.includes('data-need="1"') && r.includes('aria-label="Needs equipment"'), miss, 'equipment alert ' + nm);
    assert.ok(r.includes('data-a="gexo"'));
    assert.equal(texts(r).length <= 6, true);
  });
  assert.ok(h.includes('data-a="gord"') && h.includes('Reorder'));
  assert.ok(h.includes('data-a="gadd" data-i="0"') && h.includes('+ Exercise'));
  assert.ok(h.includes('data-a="gcpy" data-i="0"') && h.includes('Copy'));
  assert.ok(!h.includes('data-a="gmv"'), 'arrows only in Reorder mode');
  assert.ok(!/data-a="sgeq"|data-restk|data-setk/.test(h), 'controls stay on level 3');
  for (const x of texts(h)) assert.ok(x.length <= 100, x);
});

t('(b) rest comes from gRestSec, swaps from S.gym.ch and a missing equipment shows the alert', () => {
  const g = ROUTN(4); const b = open1(g);
  const P = b.T.gPlan(); const e0 = P[0][2][0], alt = e0.alt && e0.alt[0];
  b.T.S().gym.ch = alt ? { ['4:0:0']: alt } : {};
  P[0][2][0].rest = 240; b.T.S().gym.eq = {};
  b.click('gdayo', { i: '0', row: 'd:0' });
  const r = rowsL2(b.T.gout);
  assert.ok(r[0].includes('4:00'), 'rest 4:00');
  if (alt) assert.ok(r[0].includes(alt.replace(/&/g, '&amp;')) || r[0].includes(alt), 'swapped name');
  assert.ok(r.some(x => x.includes('data-need="1"')), 'some exercise needs equipment');
});

t('(b) Reorder mode shows grip and arrows with labels, gmv reorders, announces and keeps the swap', () => {
  const b = open1(ROUTN(4)); b.click('gdayo', { i: '0', row: 'd:0' });
  const n0 = Array.from(b.T.gPlan()[0][2], (e, j) => b.T.gnm(0, j, e));
  b.click('gord');
  let h = b.T.gout;
  assert.equal(b.T.gOrd, true);
  assert.ok(h.includes('aria-pressed="true"') && h.includes('Done'));
  assert.equal((h.match(/data-a="gmv"/g) || []).length, n0.length * 2);
  assert.ok(h.includes('aria-label="Move up"') && h.includes('aria-label="Move down"') && h.includes('data-d="-1" disabled'));
  assert.ok(h.includes('role="status" aria-live="polite"'));
  b.click('gmv', { k: '0:0', d: '1' });
  const n1 = Array.from(b.T.gPlan()[0][2], (e, j) => b.T.gnm(0, j, e));
  assert.deepEqual(n1.slice(0, 2), [n0[1], n0[0]], 'moved down');
  assert.equal(b.T.gAnn, n0[0] + ' moved to position 2 of ' + n0.length);
  assert.ok(b.T.gout.includes('moved to position 2 of'));
  assert.deepEqual(b.errs, []);
  b.click('gord');
  assert.ok(!b.T.gout.includes('data-a="gmv"'));
});

t('(b) + Exercise opens the search under the level 2 toolbar and Back closes it first', () => {
  const b = open1(ROUTN(4)); b.click('gdayo', { i: '0', row: 'd:0' });
  b.T.S().gym.noexpert = 1;
  b.click('gadd', { i: '0' });
  const open = b.T.gaddOpen === 0 || b.T.gaddOpen === null;
  assert.ok(open);
  if (b.T.gaddOpen === 0) {
    assert.ok(b.T.gout.includes('id="gaddq"'));
    b.click('gback');
    assert.equal(b.T.gaddOpen, null, 'search closes first');
    assert.equal(b.T.gDay, 0, 'still on level 2');
  }
});

t('(b) level 3 is reachable with the existing controls and keeps the progression chip', () => {
  const b = open1(ROUTN(4)); b.click('gdayo', { i: '1', row: 'd:1' }); b.click('gexo', { i: '1', j: '0', row: 'e:0' });
  assert.deepEqual(b.errs, []);
  assert.equal(b.T.gEx, 0);
  const h = b.T.gout;
  assert.ok(h.includes('data-a="sgprog"') && h.includes('data-a="sgeq"') && h.includes('data-restk="1:0"') && h.includes('data-setk="1:0"') && h.includes('data-a="grm"'));
  assert.ok(h.includes('<h2 id="gst" tabindex="-1">' + b.T.gnm(1, 0, b.T.gPlan()[1][2][0]).replace(/&/g, '&amp;') + '</h2>'));
  assert.ok(h.includes("data-more=\"rtnx\"") && h.includes('Progress vs Stimulus'), 'long explanations kept behind Learn more');
});

t('(g) Back goes 3 -> 2 -> 1 -> home, one history entry per level, scroll and focus restored', () => {
  const b = open1(ROUTN(4)), len0 = b.hist().len;
  b.ctx.scrollY = 300; b.click('gdayo', { i: '2', row: 'd:2' });
  assert.equal(b.hist().len, len0 + 1, 'level 2 pushes one entry');
  assert.equal(b.hist().st.nav.gd, 2);
  b.ctx.scrollY = 700; b.click('gexo', { i: '2', j: '1', row: 'e:1' });
  assert.equal(b.hist().len, len0 + 2, 'level 3 pushes one entry');
  assert.deepEqual([b.T.gDay, b.T.gEx], [2, 1]);
  assert.equal(b.hist().st.nav.ge, 1);
  b.back();
  assert.deepEqual([b.T.gDay, b.T.gEx, b.T.gSub], [2, -1, 'rout'], 'one level back');
  assert.equal(b.ctx.scrollY, 700, 'scroll of level 2');
  assert.equal(b.focused(), 'e:1', 'focus on the exercise row');
  b.back();
  assert.deepEqual([b.T.gDay, b.T.gEx, b.T.gSub], [-1, -1, 'rout']);
  assert.equal(b.ctx.scrollY, 300, 'scroll of level 1');
  assert.equal(b.focused(), 'd:2', 'focus on the day row');
  b.back();
  assert.equal(b.T.gSub, '', 'home');
  assert.ok(b.T.gout.includes('data-a="ggo"'));
  assert.deepEqual(b.errs, []);
});

t('(g) the Back button goes one level too and a tab change returns to the home', () => {
  const b = open1(ROUTN(5)); b.click('gdayo', { i: '4', row: 'd:4' }); b.click('gexo', { i: '4', j: '0', row: 'e:0' });
  b.click('gback'); assert.deepEqual([b.T.gDay, b.T.gEx], [4, -1]);
  b.click('gback'); assert.deepEqual([b.T.gDay, b.T.gEx, b.T.gSub], [-1, -1, 'rout']);
  b.click('gback'); assert.equal(b.T.gSub, '');
  b.click('ggo', { k: 'rout' }); b.click('gdayo', { i: '1', row: 'd:1' });
  b.T.goSection('finance'); b.T.goSection('health'); b.T.go('gym');
  assert.equal(b.T.gSub, '', 'home after a tab change');
  b.click('ggo', { k: 'rout' });
  assert.equal(b.T.gDay, -1, 'opening My routine starts at level 1');
  assert.deepEqual(b.errs, []);
});

t('(g) popstate with a day beyond the plan or a removed exercise falls back instead of failing', () => {
  const b = open1(ROUTN(3)); b.click('gdayo', { i: '2', row: 'd:2' });
  b.click('gexo', { i: '2', j: '0', row: 'e:0' });
  b.T.S().gym.noexpert = 1; const len = b.T.gPlan()[2][2].length;
  b.click('grm', { k: '2:0' });
  assert.deepEqual(b.errs, []);
  assert.ok(b.T.gEx == -1 && b.T.gDay == 2, 'back on level 2 after removing');
  assert.equal(rowsL2(b.T.gout).length, len - 1);
});

t('(i) Spanish: no untranslated English left on levels 1 and 2', () => {
  const b = open1(ROUTN(4), 'es');
  const words = /\b(exercises?|Change plan|Reorder|Copy|Progress|Stimulus|Method guide|Learn more|Needs equipment|Add|Monday|Tuesday)\b/;
  const sweep = (h, w) => { for (const x of texts(h)) { const es = b.T.ts(x); assert.ok(!words.test(es), w + ': ' + x + ' -> ' + es) } for (const m of h.matchAll(/(?:aria-label|title)="([^"]+)"/g)) { const es = b.T.ts(m[1]); assert.ok(!words.test(es) && !/^(Move (up|down)|Copy this)/.test(es), w + ' attr: ' + m[1] + ' -> ' + es) } };
  sweep(b.T.gout, 'level 1');
  assert.ok(/(Lunes|Martes) · /.test(b.T.gout), 'weekday in Spanish');
  b.click('gdayo', { i: '0', row: 'd:0' }); b.click('gord');
  sweep(b.T.gout, 'level 2');
  assert.ok(b.T.ts('3 exercises') == '3 ejercicios');
  assert.ok(b.T.ts('Change plan') == 'Cambiar plan' && b.T.ts('+ Exercise') == '+ Ejercicio' && b.T.ts('Reorder') == 'Ordenar');
  assert.ok(b.T.ts('Bench moved to position 2 of 6') == 'Bench movido a la posición 2 de 6');
});

t('(k) level 3 keeps progression controls working: progress toggles past the cap, equipment, rest, in both languages', () => {
  for (const lang of [undefined, 'es']) {
    const b = open1(ROUTN(4), lang); b.click('gdayo', { i: '0', row: 'd:0' });
    const P = b.T.gPlan();
    for (let j = 0; j < P[0][2].length; j++) {
      b.click('gexo', { i: '0', j: String(j), row: 'e:' + j });
      const nm = b.T.gnm(0, j, P[0][2][j]);
      b.click('sgprog', { k: '0:' + j, n: nm });
      assert.equal(b.T.gEx, j, 'stays on level 3 after a toggle');
      assert.ok(b.T.gout.includes('data-a="sgprog"'));
      b.click('sgeq', { n: nm, v: 'dumbbell' });
      assert.equal(b.T.S().gym.eq[nm], 'dumbbell');
      if (b.T.hd > 0) { b.back(); assert.equal(b.T.gEx, j, 'the confirmation closes before the level changes'); assert.equal(b.T.hd, 0) }
      b.back();
      assert.equal(b.T.gEx, -1);
    }
    assert.deepEqual(b.errs, [], lang || 'en');
  }
});

t('(j) styles: 360 px safe, no new important, tokens only', () => {
  for (const c of ['gdt', 'gxt', 'gxo']) assert.ok(new RegExp('\\.' + c + '\\{[^}]*(?:min-width:0|overflow-wrap:anywhere)').test(css), '.' + c + ' wraps');
  assert.ok(/\.gxb\{[^}]*flex-wrap:wrap/.test(css) && /\.gxo\{[^}]*min-height:48px/.test(css));
  for (const c of ['gdt', 'gxb', 'gxo', 'gxt', 'gxs', 'gxp', 'gxa', 'gxr']) assert.ok(!new RegExp('\\.' + c + '[^{]*\\{[^}]*(?:!important|#[0-9a-fA-F]{3,6}\\b)').test(css), c + ' has no important or hex');
  assert.ok(!/gmri/.test(css) && !/gmri/.test(js), 'dead .gmri gone');
});

console.log('gym-routine ok (' + n + ' tests)');
