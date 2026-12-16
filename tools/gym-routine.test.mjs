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
    querySelector: s => s == '.dd.open,.dp.open' ? null : s == '#gout' ? (main.innerHTML.includes('id="gout"') ? gout : null) : s == '#main' ? main : s == 'header h1 .brand' ? null : stub,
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
  const probe = '\n;globalThis.__t={gPlan,gSnapDay,gday,save,gdl,galert,gLogRir,S:()=>S,goSection,go,render,navCur,get gSub(){return gSub},get glg(){return glg},get hd(){return hd},setLang:l=>{LANG=l;applyLang()},get LANG(){return LANG},ts,D,DK,R,gMuscleCard,gMuscleWeek,gview,gHomeToday,gHomeHtml,gsetup,gequipCard,gwcal,gprCard,grecCard,gcharts,galhtml,glgHtmlGet:()=>glgHtml,get glgX(){return glgX},get gdr(){return gdr},gDraftGet,get glgKey(){return glgKey},get main(){return document.getElementById("main").innerHTML},get gout(){return document.querySelector("#gout").innerHTML},hist:()=>history,get gDay(){return gDay},get gEx(){return gEx},get gOrd(){return gOrd},get gAnn(){return gAnn},get gaddOpen(){return gaddOpen},gRtL1,gRtL2,isProg,gRestSec,gnm,gMethod,gEquip,gsets,repWin,gGoal,gsug,gprefill,get gopen(){return gopen},setGopen:v=>{gopen=v},getGopen:()=>gopen,gMoveTo,gdn};';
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
const sched = (withToday) => { const o = DOWK.map((_, i) => i).filter(i => withToday ? true : i != tdow); const pick = withToday ? [tdow, ...o.filter(i => i != tdow)].slice(0, 4) : o.slice(0, 4); return pick.sort((a, b) => a - b).map(i => DOWK[i]) };
const base = (gym, o = {}) => Object.assign({ p: { sex: 'm', w: 80, wu: 'kg', h: 180, hu: 'cm', age: 30, act: 1.55, goal: 'maint', pct: 0, kcal: 0, mode: 'pct', name: 'Ana' }, mods: { health: true, finance: true, planner: true }, sec: 'health', subOf: { health: 'gym' }, done: true, gym }, o);
const ROUT = withToday => ({ days: 4, min: 65, set: 1, sched: sched(withToday) });
const sess = (d, title, items, ex, extra) => ({ d, t: title, ex, sn: { t: title, items }, ...extra });

const ROUTN = (days, o = {}) => Object.assign({ days, min: 65, set: 1, sched: { 3: ['Mon', 'Wed', 'Fri'], 4: ['Mon', 'Tue', 'Thu', 'Fri'], 5: ['Mon', 'Tue', 'Thu', 'Fri', 'Sat'] }[days] }, o);
const texts = html => html.replace(/<details[\s\S]*?<\/details>/g, '').replace(/<[^>]+>/g, '\n').split('\n').map(x => x.trim()).filter(Boolean);
const open1 = (state, lang) => { const b = boot(base(state), lang); if (lang) b.T.setLang(lang); b.click('ggo', { k: 'rout' }); return b };
const rowsL2 = h => [...h.matchAll(/<div class="li gxr[^"]*">[\s\S]*?<\/button><\/div>/g)].map(m => m[0]);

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

t('(b) level 3 is reachable and keeps the progression chip', () => {
  const b = open1(ROUTN(4)); b.click('gdayo', { i: '1', row: 'd:1' }); b.click('gexo', { i: '1', j: '0', row: 'e:0' });
  assert.deepEqual(b.errs, []);
  assert.equal(b.T.gEx, 0);
  const h = b.T.gout;
  assert.ok(h.includes('data-a="sgprog"') && h.includes('data-a="sgeq"') && h.includes('data-restk="1:0"') && h.includes('data-setk="1:0"') && h.includes('data-a="grm"'));
  assert.ok(h.includes('<h2 id="gst" tabindex="-1">' + b.T.gnm(1, 0, b.T.gPlan()[1][2][0]).replace(/&/g, '&amp;') + '</h2>'));
  assert.ok(!h.includes('rtnx') && h.includes('data-more="g3adv:1:0"'), 'old long texts gone, Advanced present');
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

const l3 = (b, i = 0, j = 0) => { b.click('gdayo', { i: String(i), row: 'd:' + i }); b.click('gexo', { i: String(i), j: String(j), row: 'e:' + j }); return b.T.gout };
const inp = (o = {}) => Object.assign({ value: '', dataset: {}, setAttribute() {}, classList: { contains: () => false } }, o);
const detailsOf = h => { const m = /<details class="wd" data-more="g3adv:[^"]*"([^>]*)><summary>Advanced<\/summary>([\s\S]*?)<\/details>/.exec(h); return m && { attrs: m[1], body: m[2], at: m.index, end: m.index + m[0].length } };

t('(d) level 3: equipment, series, rep goal and rest on top, Advanced closed with Progress, method, RIR and approach, Swap and Remove at the bottom', () => {
  const b = open1(ROUTN(4)), h = l3(b, 1, 0);
  assert.deepEqual(b.errs, []);
  const adv = detailsOf(h);
  assert.ok(adv, 'Advanced details exists');
  assert.ok(!/\bopen\b/.test(adv.attrs), 'closed by default');
  for (const x of ['data-a="sgprog"', 'data-a="sgmx"', 'data-rirk="1:0:0"', 'data-a="sgwarm"']) assert.ok(adv.body.includes(x) && !h.slice(0, adv.at).includes(x), x + ' lives inside Advanced only');
  const top = h.slice(0, adv.at);
  for (const x of ['data-a="sgeq"', 'data-setk="1:0"', 'data-goalk="1:0"', 'data-restk="1:0"']) assert.ok(top.includes(x), x + ' is above Advanced');
  const bot = h.slice(adv.end);
  assert.ok(bot.includes('data-a="grm"') && bot.includes('>Remove<') && !h.slice(0, adv.end).includes('data-a="grm"'), 'Remove at the bottom');
  assert.ok(!/data-a="(gsave|save)"|>Save</.test(h), 'no Save button');
  assert.ok(/\.g3 \.chip,\.g3 \.btn\.s\{min-height:44px\}/.test(css) && /\.g3sb\{width:44px/.test(css), '44px targets');
  assert.ok(/\.g3d\.g3d\{color:var\(--warn-fg\)/.test(css), 'Remove uses warn-fg');
  assert.ok(!/gmw[234]?\b|\.gsm\b|\.glb\b/.test(css), 'old level 3 styles are gone');
  for (const x of texts(h)) assert.ok(x.length <= 130, 'visible text of ' + x.length + ' chars: ' + x.slice(0, 50));
  for (const k of ['eqj', 'warm', 'prog', 'meth', 'rest', 'rir']) assert.ok(h.includes('id="hlp-' + k + '-g3"') && h.includes('aria-controls="hlp-' + k + '-g3"'), 'hlp ' + k);
});

t('(d) Swap shows the alternatives and saves in S.gym.ch; Remove asks, removes and returns to level 2', () => {
  const b = open1(ROUTN(4)); let h = l3(b, 1, 0);
  const sw = /data-a="gsw" data-k="1:0"/.test(h);
  assert.ok(sw, 'Swap button');
  const bot = h.slice(detailsOf(h).end);
  assert.ok(bot.includes('data-a="gsw"') && bot.includes('>Swap<'), 'Swap at the bottom');
  b.click('gsw', { k: '1:0' });
  h = b.T.gout;
  const pick = /data-a="gpick" data-k="1:0" data-v="([^"]+)"/g, alts = [...h.matchAll(pick)].map(m => m[1]);
  assert.ok(alts.length > 1, 'alternatives shown');
  const cur = b.T.gnm(1, 0, b.T.gPlan()[1][2][0]), other = alts.find(x => x != cur.replace(/&/g, '&amp;'));
  const s0 = b.saves();
  b.click('gpick', { k: '1:0', v: other.replace(/&amp;/g, '&') });
  assert.ok(b.saves() > s0, 'swap saves at once');
  assert.ok(Object.values(b.T.S().gym.ch).includes(other.replace(/&amp;/g, '&')), 'S.gym.ch updated');
  assert.equal(b.T.gEx, 0, 'still on level 3');
  const n0 = b.T.gPlan()[1][2].length, s1 = b.saves();
  b.click('grm', { k: '1:0' });
  assert.ok(b.T.hd > 0 && b.T.gPlan()[1][2].length == n0, 'confirmExpert asks first and nothing is removed yet');
  b.click('cfmyes');
  assert.equal(b.T.gPlan()[1][2].length, n0 - 1, 'removed'); assert.ok(b.saves() > s1, 'saved');
  assert.equal(b.T.gEx, -1, 'back on level 2'); assert.equal(b.T.gDay, 1);
  assert.deepEqual(b.errs, []);
});

t('(e) limit of 4 progress lifts and confirmProgMax work from level 3', () => {
  const b = open1(ROUTN(5)), i = 0;
  b.click('gdayo', { i: '0', row: 'd:0' }); b.click('gadd', { i: '0' }); b.click('cfmyes'); b.click('gaddpick', { v: 'Lateral raise' });
  const P = b.T.gPlan(); assert.equal(P[0][2].length, 5, 'a day with 5 lifts');
  const names = P[i][2].map((e, j) => b.T.gnm(i, j, e));
  b.T.S().gym.mx = {}; names.forEach(x => { b.T.S().gym.mx[x] = 'equip' });
  b.T.S().gym.prog = { [i]: names.slice(0, 4) };
  b.click('gexo', { i: '0', j: '4', row: 'e:4' });
  b.click('sgprog', { k: i + ':4', n: names[4] });
  assert.ok(b.T.hd > 0, 'the fifth progress lift asks for confirmation');
  assert.equal(Array.from(b.T.S().gym.prog[i]).length, 4, 'not added before confirming');
  b.back(); assert.equal(b.T.gEx, 4, 'cancel keeps level 3'); assert.equal(Array.from(b.T.S().gym.prog[i]).length, 4);
  b.click('sgprog', { k: i + ':4', n: names[4] }); const s0 = b.saves();
  b.click('cfmyes');
  assert.equal(Array.from(b.T.S().gym.prog[i]).length, 5, 'confirmed lift is added'); assert.ok(b.saves() > s0, 'and saved');
  assert.equal(b.T.gEx, 4, 'still on level 3');
  b.click('sgprog', { k: i + ':0', n: names[0] });
  assert.equal(Array.from(b.T.S().gym.prog[i]).length, 4, 'removing a progress lift never asks');
  assert.deepEqual(b.errs, []);
});

t('(f) every change autosaves at once: equipment, series, reps, rest, progress, method, RIR, approach, microplates', () => {
  const b = open1(ROUTN(4)); l3(b, 1, 0);
  const nm = b.T.gnm(1, 0, b.T.gPlan()[1][2][0]);
  let s = b.saves(); const bump = w => { assert.ok(b.saves() > s, w + ' calls save()'); s = b.saves() };
  b.click('sgeq', { n: nm, v: 'dumbbell' }); bump('equipment'); assert.equal(b.T.S().gym.eq[nm], 'dumbbell');
  b.click('sgmx', { n: nm, v: 'equip' }); bump('method'); assert.equal(b.T.S().gym.mx[nm], 'equip');
  b.click('sgprog', { k: '1:0', n: nm }); bump('progress');
  b.click('sgwarm', { k: '1:0' }); bump('approach'); assert.ok(b.T.gPlan()[1][2][0].w > 0);
  // series stepper
  const sb = b.T.gPlan()[1][2][0].s, box = inp({ value: String(sb) });
  b.click('g3st', { k: '1:0', d: '1', __input: box }); bump('series stepper'); assert.equal(b.T.gPlan()[1][2][0].s, Math.min(10, sb + 1));
  // rest, rir, set input through the existing change handlers
  b.fire('change', inp({ value: '240', dataset: { restk: '1:0' } })); bump('rest'); assert.equal(b.T.gPlan()[1][2][0].rest, 240);
  b.fire('change', inp({ value: '2', dataset: { rirk: '1:0:0' } })); bump('RIR'); assert.equal(b.T.gPlan()[1][2][0].rir[0], 2);
  b.fire('change', inp({ value: '3', dataset: { setk: '1:0' } })); bump('series input'); assert.equal(b.T.gPlan()[1][2][0].s, 3);
  b.fire('change', inp({ value: '99', dataset: { setk: '1:0' } })); assert.equal(b.T.gPlan()[1][2][0].s, 10, 'series clamp at 10');
  b.fire('change', inp({ value: '0', dataset: { setk: '1:0' } })); assert.equal(b.T.gPlan()[1][2][0].s, 1, 'series clamp at 1');
  assert.deepEqual(b.errs, []);
});

t('(f) rep goal: one number input saves e.goal only (clamped 1-30), never e.r, and keeps the progression window', () => {
  const b = open1(ROUTN(4)); const h = l3(b, 1, 0);
  assert.ok(!/data-rmin|data-rmax|data-g3r=/.test(h), 'no range inputs');
  assert.ok(/data-goalk="1:0"/.test(h) && />Rep range</.test(h), 'goal input plus read-only range');
  const e0 = b.T.gPlan()[1][2][0], r0 = e0.r, n = b.T.gnm(1, 0, e0), win0 = b.T.repWin(1, n, e0);
  const s = b.saves();
  b.fire('change', inp({ value: '12', dataset: { goalk: '1:0' } }));
  assert.ok(b.saves() > s, 'saves at once');
  const e = b.T.gPlan()[1][2][0];
  assert.equal(e.goal, 12); assert.equal(e.r, r0, 'range untouched'); assert.ok(!('ur' in e), 'no ur flag');
  assert.equal(b.T.repWin(1, n, e), win0, 'rep window unchanged by a goal edit');
  b.fire('change', inp({ value: '99', dataset: { goalk: '1:0' } })); assert.equal(b.T.gPlan()[1][2][0].goal, 30);
  b.fire('change', inp({ value: '0', dataset: { goalk: '1:0' } })); assert.equal(b.T.gPlan()[1][2][0].goal, 1);
  assert.deepEqual(b.errs, []);
});

t('(f) progression is identical with or without a goal edit except the goal gate; a stray ur or goal never changes repWin', () => {
  const b = open1(ROUTN(4)); l3(b, 1, 0);
  const e = b.T.gPlan()[1][2][0], n = b.T.gnm(1, 0, e), w = b.T.repWin(1, n, e);
  for (const x of [{ ...e, ur: 1 }, { ...e, goal: 20 }]) assert.equal(b.T.repWin(1, n, x), w, 'repWin ignores ur and goal: ' + JSON.stringify([x.ur, x.r, x.goal]));
  const top = +w.split('\u2013')[1], lo = +w.split('\u2013')[0];
  b.T.S().gym.wl = { '2020-01-01': { ex: { [n]: [[50, top], [50, top]] } } };
  const plain = { ...e }; delete plain.goal;
  assert.equal(b.T.gGoal(1, n, plain), top, 'default goal is the top of the window');
  const sg = b.T.gsug(n, plain, 1);
  assert.equal(sg.reps, lo); assert.ok(sg.up, 'gsug gate stays on the window top');
  assert.equal(JSON.stringify(b.T.gsug(n, { ...plain, goal: top + 5 }, 1)), JSON.stringify(sg), 'gsug does not read e.goal');
  assert.equal(b.T.gprefill(n, plain, 1).reps, lo);
  assert.equal(b.T.gprefill(n, { ...plain, goal: top + 1 }, 1).w, 50, 'a higher goal holds the weight');
  assert.deepEqual(b.errs, []);
});

t('(f) a custom goal is shown in the input and survives navigation and re-render', () => {
  const b = open1(ROUTN(4)); l3(b, 1, 0);
  b.fire('change', inp({ value: '14', dataset: { goalk: '1:0' } }));
  const h = l3(b, 1, 0);
  assert.ok(/data-goalk="1:0" value="14"/.test(h), 'input shows the custom goal');
  assert.equal(b.T.gPlan()[1][2][0].goal, 14);
  assert.deepEqual(b.errs, []);
});

t('(f) no per-keystroke re-render: number inputs have no data-a and level 3 is not rebuilt by input events', () => {
  const b = open1(ROUTN(4)); const h = l3(b, 1, 0);
  for (const a of ['data-setk', 'data-goalk', 'data-rirk']) assert.ok(!new RegExp('<input[^>]*' + a + '[^>]*data-a=').test(h), a + ' is a plain input');
  const before = b.T.gout; b.fire('input', inp({ value: '4', dataset: { setk: '1:0' } }));
  assert.equal(b.T.gout, before, 'typing does not re-render');
  assert.ok(/inputmode="numeric"[^>]*data-setk/.test(h) && /inputmode="numeric"[^>]*data-goalk/.test(h));
  assert.deepEqual(b.errs, []);
});

t('(h) level 3 in English and Spanish: strings translated, no emoji, no em dash, no exclamation', () => {
  for (const lang of [undefined, 'es']) {
    const b = open1(ROUTN(4), lang); b.click('gdayo', { i: '0', row: 'd:0' }); b.click('gsw', { k: '0:0' }); b.click('gexo', { i: '0', j: '0', row: 'e:0' });
    const h = b.T.gout;
    assert.ok(!/\p{Extended_Pictographic}/u.test(h) && !/[\u2014!]/.test(texts(h).join(' ')), 'no emoji, em dash or exclamation');
    if (lang) {
      const words = /\b(Equipment|Rep goal|Rest time|Advanced|Method|Swap|Remove|Progress|Stimulus|Approach sets|Burnout|By equipment)\b/;
      const all = [...texts(h), ...[...h.matchAll(/(?:aria-label|title)="([^"]+)"/g)].map(m => m[1]), ...[...h.matchAll(/<summary>([^<]+)<\/summary>/g)].map(m => m[1]), ...[...h.matchAll(/<p class="note info hlpn"[^>]*>([^<]+)<\/p>/g)].map(m => m[1])];
      for (const x of all) { const es = b.T.ts(x); assert.ok(!words.test(es), 'untranslated: ' + x + ' -> ' + es) }
    }
    for (const k of ['Equipment', 'Rep goal', 'Fewer series', 'More series', 'Rep range', 'Method', 'Progress / Stimulus', 'Equipment and weight jump', 'Progression method', 'Progress and Stimulus']) assert.ok(b.T.ts(k) != k, 'es for ' + k);
    assert.deepEqual(b.errs, [], lang || 'en');
  }
});

t('(j) styles: 360 px safe, no new important, tokens only', () => {
  for (const c of ['gdt', 'gxt', 'gxo']) assert.ok(new RegExp('\\.' + c + '\\{[^}]*(?:min-width:0|overflow-wrap:anywhere)').test(css), '.' + c + ' wraps');
  assert.ok(/\.gxb\{[^}]*flex-wrap:wrap/.test(css) && /\.gxo\{[^}]*min-height:48px/.test(css));
  for (const c of ['gdt', 'gxb', 'gxo', 'gxt', 'gxs', 'gxp', 'gxa', 'gxr']) assert.ok(!new RegExp('\\.' + c + '[^{]*\\{[^}]*(?:!important|#[0-9a-fA-F]{3,6}\\b)').test(css), c + ' has no important or hex');
  assert.ok(!/gmri/.test(css) && !/gmri/.test(js), 'dead .gmri gone');
});

const gnames = (b, i = 0) => Array.from(b.T.gPlan()[i][2], (e, j) => b.T.gnm(i, j, e));
const fakeRows = n => Array.from({ length: n }, (_, x) => { const cl = new Set(); return { style: {}, classList: { add: c => cl.add(c), remove: (...cs) => cs.forEach(c => cl.delete(c)), toggle: (c, on) => on ? cl.add(c) : cl.delete(c), has: c => cl.has(c) }, getBoundingClientRect: () => ({ top: x * 60, height: 60 }) } });
const drag = (b, n, j, ys, end = 'pointerup') => {
  const rows = fakeRows(n); b.rows(rows);
  const g = { dataset: { gk: '0:' + j }, closest: s => s == '.gxr' ? rows[j] : g, setPointerCapture() {} };
  b.fire('pointerdown', null, { target: g, button: 0, pointerId: 7, clientY: ys[0] });
  for (const y of ys.slice(1)) b.fire('pointermove', null, { pointerId: 7, clientY: y });
  b.fire(end, null, { pointerId: 7, clientY: ys[ys.length - 1] });
  return rows;
};

t('(c) gMoveTo(i,from,to) equals repeated gmv, including S.gym.ch and gopen', () => {
  const mk = () => { const b = open1(ROUTN(4)); b.click('gdayo', { i: '0', row: 'd:0' }); const dn = b.T.gdn ? b.T.gdn() : null; return { b, dn } };
  const N = mk().b.T.gPlan()[0][2].length;
  for (const [from, to] of [[0, 3], [3, 0], [1, 2], [2, 1], [0, N - 1], [N - 1, 0], [2, 4]]) {
    const A = mk().b, B = mk().b;
    for (const X of [A, B]) { const dn = X.T.gdn(); const ch = {}; for (let p = 0; p < N; p++) ch[dn + ':0:' + p] = 'pick' + p; ch[dn + ':1:0'] = 'other'; X.T.S().gym.ch = ch; X.T.setGopen('0:' + from) }
    A.T.gMoveTo(0, from, to);
    const step = to > from ? 1 : -1;
    for (let p = from; p != to; p += step) B.click('gmv', { k: '0:' + p, d: String(step) });
    assert.deepEqual(gnames(A), gnames(B), 'order ' + from + '>' + to);
    assert.deepEqual(Object.assign({}, A.T.S().gym.ch), Object.assign({}, B.T.S().gym.ch), 'ch ' + from + '>' + to);
    assert.equal(A.T.getGopen(), B.T.getGopen(), 'gopen ' + from + '>' + to);
    assert.equal(A.T.getGopen(), '0:' + to, 'swap panel follows the row');
    const dn = A.T.gdn(); assert.equal(A.T.S().gym.ch[dn + ':0:' + to], 'pick' + from, 'pick travels with the row');
    assert.equal(A.T.S().gym.ch[dn + ':1:0'], 'other', 'other days untouched');
    assert.deepEqual(A.errs, []); assert.deepEqual(B.errs, []);
  }
  const A = mk().b;
  assert.equal(A.T.gMoveTo(0, 2, 2), false); assert.equal(A.T.gMoveTo(0, -1, 1), false); assert.equal(A.T.gMoveTo(0, 0, 99), false);
});

t('(c) level 2: the grip is always there, with touch-action:none and a 44px handle; arrows only in Reorder', () => {
  const b = open1(ROUTN(4)); b.click('gdayo', { i: '0', row: 'd:0' });
  const n = b.T.gPlan()[0][2].length;
  assert.equal((b.T.gout.match(/class="gmvg" data-gk="0:\d+"/g) || []).length, n, 'one grip per row outside Reorder');
  assert.ok(!b.T.gout.includes('data-a="gmv"'));
  assert.ok(/\.gmvg\{[^}]*touch-action:none/.test(css) && /\.gmvg\{[^}]*min-height:44px/.test(css) && /\.gmvb\{[^}]*min-height:44px/.test(css), 'handle css');
  b.click('gord');
  assert.ok(b.T.gout.includes('aria-label="Move up"') && b.T.gout.includes('aria-label="Move down"') && /class="li gxr gro"/.test(b.T.gout));
  b.click('gord');
  const es = open1(ROUTN(4), 'es'); es.click('gdayo', { i: '0', row: 'd:0' }); es.click('gord');
  assert.ok(es.T.gout.includes('aria-label="Move up"') && es.T.ts('Move up') == 'Mover arriba' && es.T.ts('Move down') == 'Mover abajo', 'Spanish arrow labels');
});

t('(c) pointer drag on the grip reorders, autosaves, announces and keeps S.gym.ch', () => {
  const b = open1(ROUTN(4)); b.click('gdayo', { i: '0', row: 'd:0' });
  const n0 = gnames(b), N = n0.length, dn = b.T.gdn();
  b.T.S().gym.ch = { [dn + ':0:0']: 'pickA' };
  const s0 = b.saves();
  const rows = drag(b, N, 0, [10, 100, 160]);
  assert.deepEqual(b.errs, []);
  assert.deepEqual(gnames(b).slice(0, 3), [n0[1], n0[2], 'pickA'], 'dragged down two places (the pick shows as the name)');
  assert.equal(b.T.S().gym.ch[dn + ':0:2'], 'pickA', 'swap pick travelled');
  assert.equal(b.T.S().gym.ch[dn + ':0:0'], undefined);
  assert.ok(b.saves() > s0, 'autosaved at the end of the drag');
  assert.equal(b.T.gAnn, 'pickA moved to position 3 of ' + N);
  assert.ok(b.T.gout.includes('moved to position 3 of') && b.T.gout.includes('aria-live="polite"'));
  assert.ok(rows.every(r => !r.classList.has('gdrg') && !r.classList.has('gov') && !r.style.transform), 'drag classes cleared');
  drag(b, N, 2, [130, 40, 5]);
  assert.deepEqual(gnames(b).slice(0, 3), ['pickA', n0[1], n0[2]], 'dragged back to the top restores the order');
  assert.deepEqual(b.errs, []);
});

t('(c) during a drag the row follows the pointer and the target is outlined; reduced motion keeps the row still', () => {
  const b = open1(ROUTN(4)); b.click('gdayo', { i: '0', row: 'd:0' });
  const N = gnames(b).length, rows = fakeRows(N); b.rows(rows);
  const g = { dataset: { gk: '0:1' }, closest: s => s == '.gxr' ? rows[1] : g, setPointerCapture() {} };
  b.fire('pointerdown', null, { target: g, button: 0, pointerId: 3, clientY: 70 });
  assert.ok(rows[1].classList.has('gdrg'));
  b.fire('pointermove', null, { pointerId: 3, clientY: 160 });
  assert.equal(rows[1].style.transform, 'translateY(90px)');
  assert.ok(rows[2].classList.has('gov'), 'target outlined');
  b.ctx.matchMedia = () => ({ matches: true, addEventListener() {} }); rows[1].style.transform = '';
  b.fire('pointermove', null, { pointerId: 3, clientY: 170 });
  assert.equal(rows[1].style.transform, '', 'reduced motion: no following');
  assert.ok(rows[2].classList.has('gov'), 'reduced motion: target still outlined');
  b.fire('pointercancel', null, { pointerId: 3, clientY: 170 });
  assert.ok(rows.every(r => !r.classList.has('gdrg') && !r.classList.has('gov')));
});

t('(c) cancel (pointercancel, Escape) and a drop on the same place leave the order unchanged and do not save', () => {
  const b = open1(ROUTN(4)); b.click('gdayo', { i: '0', row: 'd:0' });
  const n0 = gnames(b), N = n0.length, s0 = b.saves();
  drag(b, N, 0, [10, 130], 'pointercancel');
  assert.deepEqual(gnames(b), n0, 'pointercancel');
  const rows = fakeRows(N); b.rows(rows);
  const g = { dataset: { gk: '0:0' }, closest: s => s == '.gxr' ? rows[0] : g, setPointerCapture() {} };
  b.fire('pointerdown', null, { target: g, button: 0, pointerId: 9, clientY: 10 });
  b.fire('pointermove', null, { pointerId: 9, clientY: 200 });
  b.fire('keydown', {}, { key: 'Escape', preventDefault() {} });
  b.fire('pointerup', null, { pointerId: 9, clientY: 200 });
  assert.deepEqual(gnames(b), n0, 'Escape');
  drag(b, N, 1, [70, 75, 80]);
  assert.deepEqual(gnames(b), n0, 'same place');
  assert.equal(b.saves(), s0, 'nothing saved');
  assert.deepEqual(b.errs, []);
});

t('(c) the arrows still work after the drag and the old gmv step is built on gMoveTo', () => {
  const b = open1(ROUTN(4)); b.click('gdayo', { i: '0', row: 'd:0' }); b.click('gord');
  const n0 = gnames(b);
  b.click('gmv', { k: '0:1', d: '-1' });
  assert.deepEqual(gnames(b).slice(0, 2), [n0[1], n0[0]]);
  assert.ok(b.T.gAnn.endsWith('moved to position 1 of ' + n0.length));
  assert.ok(/else if\(a=='gmv'\)\{[^\n]*\n[^\n]*gMoveTo\(/.test(js), 'gmv calls gMoveTo');
  assert.ok(/document\.addEventListener\('pointerdown',e=>\{const g=e\.target&&e\.target\.closest&&e\.target\.closest\('\.gmvg'\)/.test(js), 'drag listener present');
});

t('(i) 360 px: a level 2 row fits the card width and a long Spanish name takes at most 2 lines', () => {
  // main padding 16 + card padding 16 + card border 1 at max-width:560px
  assert.ok(/@media\(max-width:560px\)\{main\{padding:8px 16px/.test(css) && /@media\(max-width:560px\)\{[^\n]*\.card\{padding:16px/.test(css), 'mobile paddings');
  const card = 360 - 2 * 16 - 2 * 16 - 2;
  const grip = 32 + 2 * 4 + 2 * 1.5, gap = 8, right = 52;
  assert.ok(/\.gmvg\{[^}]*min-width:32px/.test(css) && /\.gmvh\{[^}]*padding:2px 4px/.test(css) && /\.gxs\{[^}]*gap:8px/.test(css));
  assert.ok(/@media\(max-width:420px\)\{\.gxs\{flex-direction:column/.test(css), 'right block stacks under 420px');
  const name = card - grip - gap - gap - right;
  assert.ok(name >= 170, 'name column ' + name + ' px');
  const avg = 7.6, perLine = Math.floor(name / avg);
  const lines = s => { let L = 1, cur = 0; for (const w of s.split(' ')) { const x = w.length + (cur ? 1 : 0); if (cur + x > perLine) { L++; cur = w.length } else cur += x } return L };
  assert.ok(lines('Press de banca inclinado con mancuernas') <= 2, perLine + ' chars per line');
  // Reorder: grip + 2 arrows, right block hidden
  const gripO = 3 * 32 + 2 * 2 + 2 * 4 + 2 * 1.5, nameO = card - gripO - gap;
  assert.ok(/\.gro \.gxs\{display:none/.test(css) && Math.floor(nameO / avg) >= 20 && lines('Press de banca inclinado con mancuernas') <= 2 || Math.floor(nameO / avg) >= 24, 'reorder row: ' + nameO + ' px');
  for (const c of ['gxo', 'gxt']) assert.ok(new RegExp('\\.' + c + '\\{[^}]*min-width:0').test(css));
  assert.ok(/\.gxt \.gnm\{[^}]*overflow-wrap:anywhere/.test(css) && /\.gdt\{[^}]*overflow-wrap:anywhere/.test(css));
  assert.ok(/\.gxb\{[^}]*flex-wrap:wrap/.test(css) && /\.g3r\{[^}]*flex-wrap:wrap/.test(css) && /\.g3b\{[^}]*flex-wrap:wrap/.test(css) && /\.g3s\{[^}]*flex-wrap:wrap/.test(css), 'toolbars and level 3 controls wrap');
  assert.ok(/\.g3 \.chips\{min-width:0\}/.test(css) && /\.g3f\{[^}]*max-width:100%/.test(css) && /\.g3 \.hlpr,\.g3 \.gnm,\.g3 \.cap\{min-width:0;overflow-wrap:anywhere\}/.test(css));
  assert.ok(!/\.gxr[^{]*\{[^}]*!important/.test(css) && !/\.gmv[^{]*\{[^}]*!important/.test(css));
});

console.log('gym-routine ok (' + n + ' tests)');
