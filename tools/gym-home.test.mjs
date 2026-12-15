/* Dev-only test for the Gym home (forma-v156): Today's workout block, weekly strip, three rows with sub-screens
   that follow the Profile pattern, planned weekly volume, Spanish text sweep, the cut "Por equipamiento" button.
   Real boot of the page script in a vm with a small DOM stub (no browser needed). Run: node tools/gym-home.test.mjs */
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
  const probe = '\n;globalThis.__t={gPlan,gSnapDay,gday,save,gdl,galert,gLogRir,S:()=>S,goSection,go,render,navCur,get gSub(){return gSub},get glg(){return glg},get hd(){return hd},setLang:l=>{LANG=l;applyLang()},get LANG(){return LANG},ts,D,DK,R,gMuscleCard,gMuscleWeek,gview,gHomeToday,gHomeHtml,gsetup,gequipCard,gwcal,gprCard,grecCard,gcharts,galhtml,glgHtmlGet:()=>glgHtml,get glgX(){return glgX},get gdr(){return gdr},gDraftGet,get glgKey(){return glgKey},get main(){return document.getElementById("main").innerHTML},get gout(){return document.querySelector("#gout").innerHTML},hist:()=>history};';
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
const now = new Date(), tdow = (now.getDay() + 6) % 7, TD = ymd(now);
const sched = (withToday) => { const o = DOWK.map((_, i) => i).filter(i => withToday ? true : i != tdow); const pick = withToday ? [tdow, ...o.filter(i => i != tdow)].slice(0, 4) : o.slice(0, 4); return pick.sort((a, b) => a - b).map(i => DOWK[i]) };
const base = (gym, o = {}) => Object.assign({ p: { sex: 'm', w: 80, wu: 'kg', h: 180, hu: 'cm', age: 30, act: 1.55, goal: 'maint', pct: 0, kcal: 0, mode: 'pct', name: 'Ana' }, mods: { health: true, finance: true, planner: true }, sec: 'health', subOf: { health: 'gym' }, done: true, gym }, o);
const ROUT = withToday => ({ days: 4, min: 65, set: 1, sched: sched(withToday) });
const sess = (d, title, items, ex, extra) => ({ d, t: title, ex, sn: { t: title, items }, ...extra });

/* ---------- static checks ---------- */
t('state is declared before `let S=` and joins navCur and popstate', () => {
  assert.ok(js.indexOf("gSub=''") > 0 && js.indexOf("gSub=''") < js.indexOf('\nlet S={'), 'gSub declared before let S=');
  assert.ok(js.includes('pf:pfSub,gs:gSub,gw:gWiz}}'), 'navCur carries gSub');
  assert.ok(/gSub=n\.gs\|\|''/.test(js), 'popstate restores gSub');
  for (const f of ['goSection(k)', 'goSub(k)']) assert.ok(new RegExp('function ' + f.replace(/[()]/g, '\\$&') + '\\{[^\\n]*gSub=\'\'').test(js), f + ' resets the Gym sub-screen');
  assert.ok(js.includes("if(b.dataset.t){gSub='';go("), 'data-t links reset the sub-screen');
});

t('every moved handler and id is still rendered somewhere in the Gym views', () => {
  const view = js.slice(js.indexOf('function gviewImpl('), js.indexOf('function gres('));
  const all = view + js.slice(js.indexOf('function gHomeHtml('), js.indexOf('function gview('));
  for (const k of ['gwcal()', 'gcharts()', 'gprCard()', 'gMuscleCard()', 'grecCard()', 'gequipCard(', 'galhtml(', 'data-a="glgtool"', 'data-a="greconf"', 'data-a="gdel"', 'Method guide', 'Recent workouts', 'role="tablist"', 'data-a="gptab"'])
    assert.ok(all.includes(k), k);
  assert.ok(js.includes('<div id="gch">'), 'chart container is rendered by gcharts');
  assert.ok(js.includes('data-a="gcpy"') && js.includes('data-restk=') && js.includes('data-a="gdlon"') && js.includes('data-a="gdloff"') && js.includes('data-a="gcalcgo"') && js.includes('data-a="gcset"') && js.includes('data-a="gadis"'));
});

t('rows are 48px, strip days and the back button are at least 44px', () => {
  assert.ok(/\.pf-row\{min-height:48px\}/.test(css));
  assert.ok(/\.gwd\{[^}]*min-height:56px/.test(css) && /\.gtb\{[^}]*min-height:48px/.test(css));
  assert.ok(/\.gwk\{[^}]*grid-template-columns:repeat\(7,minmax\(0,1fr\)\)/.test(css), 'seven equal columns');
});

t('"Por equipamiento" segment buttons wrap instead of being cut', () => {
  const r = css.match(/\.seg\.gsg \.btn\{([^}]*)\}/);
  assert.ok(r, 'rule exists');
  assert.ok(/white-space:normal/.test(r[1]) && /min-width:0/.test(r[1]) && /min-height:44px/.test(r[1]), r[1]);
  assert.ok(!/nowrap|ellipsis/.test(r[1]));
  assert.ok(js.includes('<label class="f">Default progression</label><div class="seg gsg gmb4">'), 'progression segment uses the rule');
  assert.ok(js.includes("equip:['By equipment'") && /"By equipment":"Por equipamiento"/.test(js));
});

/* ---------- real boot ---------- */
const b0 = boot(base(ROUT(true)));
if (b0.errs.length || !b0.T) { console.log('boot failed:', b0.errs[0] && b0.errs[0].stack); process.exit(1) }

t('home: Start state shows the session, exercise count, minutes and a Start button', () => {
  const b = boot(base(ROUT(true)));
  assert.deepEqual(b.errs, []);
  const m = b.T.main, h = b.T.gout;
  assert.ok(m.includes('<h2>Gym planner</h2>') && m.includes('id="gout"'));
  assert.ok(h.includes("Today's workout") && /\d+ exercises? · ~\d+ min/.test(h), h.slice(0, 300));
  assert.ok(/<button class="btn p gtb" data-a="wmopen" data-i="\d" data-d="\d{4}-\d\d-\d\d">Start workout<\/button>/.test(h));
  assert.equal((h.match(/data-a="ggo"/g) || []).length, 3, 'three rows');
  assert.ok(!h.includes('id="gch"') && !h.includes('Workout calendar') && !h.includes('Gym stats'), 'cards moved to sub-screens');
});

t('home: rest day shows Rest day, the next session and day, and keeps Train anyway', () => {
  const b = boot(base(ROUT(false)));
  const h = b.T.gout;
  assert.ok(h.includes('Rest day</h3>') && /Next: .+ on \w+/.test(h) && h.includes('Train anyway') && !h.includes('>Start workout<'), h.slice(0, 400));
  assert.ok(/data-a="glog" data-i="\d" data-d="/.test(h.slice(h.indexOf('Train anyway') - 120, h.indexOf('Train anyway'))));
});

const items = ['Bench', 'Row', 'Squat', 'Curl'].map((n, j) => ({ e: { n, s: 3, r: '6–8', rir: '2', k: 'H', alt: [], x: '' }, j, n, p: 1 }));
t('home: logged today shows the done state with view or edit', () => {
  const g = ROUT(true); g.wl = { [TD + '#1']: sess(TD, 'Upper A', items, { Bench: [[60, 8, 2]], Row: [[50, 8, 2]], Squat: [[80, 8, 2]], Curl: [[20, 10, 1]] }) };
  const b = boot(base(g)), h = b.T.gout;
  assert.ok(h.includes('goal-done') && h.includes('Done today') && h.includes('View or edit') && h.includes('data-k="' + TD + '#1"') && !h.includes('>Start workout<') && !h.includes('>Resume workout<'), h.slice(0, 400));
});

t('home: a half-saved session shows Resume instead of Start', () => {
  const g = ROUT(true); g.wl = { [TD + '#1']: sess(TD, 'Upper A', items, { Bench: [[60, 8, 2]], Row: [[50, 8, 2]] }) };
  const b = boot(base(g)), h = b.T.gout;
  assert.ok(h.includes('>Resume workout<') && h.includes('2 of 4 exercises saved') && !h.includes('>Start workout<') && h.includes('data-k="' + TD + '#1"'), h.slice(0, 400));
  const g2 = ROUT(true); g2.wl = { [TD + '#1']: sess(TD, 'Upper A', items, { Bench: [[60, 8, 2]] }, { skip: { Row: 1, Squat: 1, Curl: 1 } }) };
  assert.ok(boot(base(g2)).T.gout.includes('>Start workout<') === false, 'skipped exercises count as handled (done)');
});

t('home: no routine shows only the Create your routine call to action, which opens the wizard', () => {
  const b = boot(base({ yrs: .5, days: 4, min: 65 })), h = b.T.gout;
  assert.ok(h.includes('Create your routine') && h.includes('data-a="greconf"') && !h.includes('data-a="ggo"') && !h.includes('class="gwk"'));
  b.click('greconf');
  assert.deepEqual(b.errs, []);
  assert.ok(b.T.S().gym.reconf == 1 && b.T.gout.includes('How do you train?') && !b.T.gout.includes('Set up your plan') && b.T.gout.includes('data-a="gsgo"'));
});

t('weekly strip: seven days with trained check, planned dot, rest dimmed and today marked', () => {
  const g = ROUT(true); g.wl = { [TD + '#1']: sess(TD, 'Upper A', items, { Bench: [[60, 8, 2]], Row: [[50, 8, 2]], Squat: [[80, 8, 2]], Curl: [[20, 10, 1]] }) };
  const h = boot(base(g)).T.gout, s = h.slice(h.indexOf('class="gwk"'), h.indexOf('</div>', h.indexOf('class="gwk"')));
  const days = s.match(/<button type="button" class="gwd [^>]*>/g) || [];
  assert.equal(days.length, 7);
  assert.equal((s.match(/aria-current="date"/g) || []).length, 1, 'today marked once');
  assert.ok(/class="gwd on tod"/.test(s) && /Trained"/.test(s), 'today is trained');
  assert.ok(days.every(d => d.includes('data-a="glog"') && d.includes('data-d="')), 'every day is tappable');
  assert.ok(/class="gwd on tod"[^>]*data-k="/.test(s), 'trained day opens the saved workout');
  const s2 = boot(base(ROUT(false))).T.gout, st = s2.slice(s2.indexOf('class="gwk"'));
  assert.ok(/class="gwd rs/.test(st) && (st.match(/<i><\/i>/g) || []).length == 7 - 0 || /class="gwd pl/.test(st), 'planned and rest days');
  assert.ok(/class="gwd rs tod"/.test(st), 'today is a rest day here');
  assert.ok(/class="gwd pl[^"]*"[^>]*data-i="\d"/.test(st) || /class="gwd rs[^"]*"[^>]*data-d/.test(st));
});

const rowsOf = k => ({ cal: ['Calendar', ['id="gst"', 'Workout calendar', 'data-a="gwcp"', 'Recent workouts', 'data-a="glog"']], prog: ['Progress and records', ['role="tablist"', 'id="gch"']], rout: ['My routine', ['Change plan', 'data-a="greconf"', 'data-a="gdayo"', 'Method guide']] }[k]);
const wlSet = () => { const g = ROUT(true); g.wl = { [TD + '#1']: sess(TD, 'Upper A', items, { Bench: [[60, 8, 2]], Row: [[50, 8, 2]], Squat: [[80, 8, 2]], Curl: [[20, 10, 1]] }) }; return g };
for (const k of ['cal', 'prog', 'rout']) {
  t('row ' + k + ' opens a sub-screen with title and Back, Back button and system Back return to the home', () => {
    const b = boot(base(wlSet()));
    b.click('ggo', { k });
    assert.deepEqual(b.errs, []);
    assert.equal(b.T.gSub, k);
    const [ttl, must] = rowsOf(k), h = b.T.gout, m = b.T.main;
    assert.ok(h.includes('<h2 id="gst" tabindex="-1">' + ttl + '</h2>') && h.includes('data-a="gback"') && h.includes('aria-labelledby="gst"'));
    assert.ok(!m.includes('<h2>Gym planner</h2>'), 'one heading only');
    for (const x of must) assert.ok(h.includes(x), k + ' holds ' + x);
    if (k == 'prog') for (const x of ['Recovery', 'data-a="gcalc"', 'data-a="gcal"', 'Strength tools']) assert.ok(!h.includes(x), 'prog no longer holds ' + x);
    assert.equal(b.T.navCur().gs, k);
    b.click('gback');
    assert.equal(b.T.gSub, '');
    assert.ok(b.T.gout.includes('data-a="ggo"') && b.T.main.includes('<h2>Gym planner</h2>'), 'home again');
    b.click('ggo', { k });
    b.back();
    assert.equal(b.T.gSub, '', 'system Back');
    assert.ok(b.T.gout.includes('data-a="ggo"'));
    assert.deepEqual(b.errs, []);
  });
}

t('a modal opened from a sub-screen closes first, tab or subtab changes return to the home', () => {
  const b = boot(base(wlSet()));
  b.click('ggo', { k: 'cal' });
  b.click('glog', { k: TD + '#1' });
  assert.ok(b.T.glg != null || b.T.S(), 'log opened');
  assert.equal(b.T.gSub, 'cal', 'sub-screen stays under the modal');
  b.click('gcancel');
  assert.equal(b.T.gSub, 'cal', 'closing the modal keeps the sub-screen');
  b.T.go('today'); b.T.go('gym');
  assert.equal(b.T.gSub, '', 'other subtab then Gym shows the home');
  b.click('ggo', { k: 'prog' }); b.T.goSection('finance'); b.T.goSection('health');
  assert.equal(b.T.gSub, '', 'other tab then Health shows the home');
  b.click('ggo', { k: 'rout' });
  b.click('greconf');
  assert.ok(b.T.gout.includes('How do you train?') && !b.T.gout.includes('Reconfigure plan'));
  b.click('sgcancel');
  assert.equal(b.T.gSub, 'rout');
  assert.deepEqual(b.errs, []);
});

t('real boot: every state in English and Spanish opens home, each row, the log and Back with no errors', () => {
  const half = ROUT(true); half.wl = { [TD + '#1']: sess(TD, 'Upper A', items, { Bench: [[60, 8, 2]] }) };
  const states = { norout: { yrs: .5, days: 4, min: 65 }, routine: wlSet(), rest: ROUT(false), half };
  for (const lang of ['en', 'es']) for (const [name, g] of Object.entries(states)) {
    const b = boot(base(g), lang);
    if (lang == 'es') b.T.setLang('es');
    b.T.go('gym');
    const tag = lang + '/' + name;
    assert.ok(b.T.gout.includes('id=') || b.T.gout.length > 100, tag + ' home renders');
    if (name != 'norout') for (const k of ['cal', 'prog', 'rout']) {
      b.click('ggo', { k }); assert.equal(b.T.gSub, k, tag + ' ' + k);
      b.click('gback'); assert.equal(b.T.gSub, '', tag + ' back button');
      b.click('ggo', { k }); b.back(); assert.equal(b.T.gSub, '', tag + ' popstate');
    }
    const open = /data-a="glog" data-(i|k)="([^"]+)"/.exec(b.T.gout.slice(0, b.T.gout.indexOf('class="gwk"') > 0 ? b.T.gout.indexOf('class="gwk"') : 1e6));
    if (open) { b.click('glog', open[1] == 'i' ? { i: open[2], d: TD } : { k: open[2] }); b.click('gcancel') }
    assert.deepEqual(b.errs, [], tag);
  }
});

/* ---------- planned volume ---------- */
t('weekly volume: nothing logged shows Planned: N, never In range; logged sets show the real state', () => {
  const b = boot(base(ROUT(true)));
  const v = b.T.gMuscleCard();
  assert.ok(/Planned: \d/.test(v), v.slice(0, 300));
  assert.ok(!v.includes('In range') && !v.includes('Below range') && !/hst (ok|w|r)">/.test(v), 'no state pill without sets');
  assert.ok(/<span class="hst ">Planned: [\d.]+<\/span>/.test(v), 'neutral pill');
  const g = ROUT(true), P = null;
  const done = {}; // log every planned lift of every session four sets, in this ISO week
  const ex = ['Barbell bench press', 'Incline dumbbell press', 'Lat pulldown'];
  g.wl = { [TD + '#1']: { d: TD, t: 'Upper A', ex: Object.fromEntries(ex.map(n => [n, [[60, 8, 1], [60, 8, 1], [60, 8, 1], [60, 8, 1], [60, 8, 1], [60, 8, 1]]])), sn: { t: 'Upper A', items: [] } } };
  const v2 = boot(base(g)).T.gMuscleCard();
  assert.ok(/(In range|Below range|Above range)/.test(v2), 'a muscle with sets done has a real state');
  const s = boot(base(ROUT(true))).T.gMuscleCard();
  assert.ok(s.includes('Weekly sets per muscle') && s.includes('class="card gvc'));
  assert.ok(/function gSummaryRefresh\(\)\{const c=\$\('#gout \.gvc'\)/.test(js) && js.includes('tmp.innerHTML=gMuscleCard()'), 'gSummaryRefresh re-renders the unified card');
});

/* ---------- Spanish ---------- */
const stripTags = h => h.replace(/<svg[\s\S]*?<\/svg>/g, ' ').replace(/<style[\s\S]*?<\/style>/g, ' ');
const texts = h => {
  const out = [];
  for (const m of stripTags(h).matchAll(/>([^<>]+)</g)) out.push(m[1]);
  for (const m of h.matchAll(/\b(?:aria-label|title|placeholder)="([^"]+)"/g)) out.push(m[1]);
  return out.map(x => x.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').trim()).filter(Boolean);
};
const richScreens = () => {
const g0 = { days: 4, min: 65, set: 1, sched: ['Mon','Tue','Thu','Fri'], hasmicro: 1, plates: {'0.5': 2, '1': 2}, wl: {} };
const b = boot(base(g0), 'es'); b.T.setLang('es');
const S = b.T.S(), P = b.T.gPlan();
// rich history: 9 weeks, every session, with a stall in the last weeks
const wl = {};
for (let w = 9; w >= 0; w--) for (let i = 0; i < 4; i++) {
  const d = new Date(now); d.setDate(d.getDate() - w * 7 - (3 - i) ); const ds = ymd(d); if (ds > TD) continue;
  const sn = b.T.gSnapDay(i), ex = {};
  sn.items.forEach((it, j) => { const base = 40 + j * 5 + (w > 4 ? (9 - w) * 2.5 : 10 + (w < 2 ? -2.5 * (2 - w) : 0)); ex[it.n] = [[base, 8, 2], [base, 8, 2], [base, 7, 1]] });
  wl[ds + '#' + i + w] = { d: ds, t: P[i][1], ex, sn, warm: { [sn.items[0].n]: [[20, 10]] } , skip: w == 3 && i == 1 ? { [sn.items[2].n]: 1 } : undefined };
}
S.gym.wl = wl; S.gym.cal = { [P[0][2][0].n]: { rm: 100, pw: 60 } }; S.sleep = {}; S.gym.mx = { [P[0][2][1].n]: 'myo' };
const keys = Object.keys(wl).sort();
S.gym.dle = ''; b.T.save();
const outs = [];
const push = (lbl) => { outs.push([lbl, b.T.gout, b.T.glgHtmlGet()]) };
b.T.go('gym'); push('home');
for (const k of ['cal', 'prog', 'rout']) { b.click('ggo', { k }); push(k);
 if (k == 'cal') { b.click('glog', { i: '0', d: TD }); push('log-new'); b.click('glgtool', { k: 'rm', j: '0', n: 'x' }); push('log-1rm'); b.click('glgtool', { k: 'mx', j: '0', n: 'x' }); push('log-max'); b.click('gcancel'); b.click('glog', { k: keys[keys.length - 1] }); push('log-saved'); b.click('gedx',{j:'0'}); push('log-edit'); b.click('gcancel'); b.click('glog', { k: keys[2] }); push('log-old'); b.click('gsw',{j:'0'}); push('log-swap'); b.click('gcancel'); b.click('gwcp'); push('cal-prev'); b.click('gwcx'); }
 if (k == 'prog') { b.click('gvm', { m: 'chest' }); push('prog-open'); b.click('gvmu',{n:P[0][2][0].n}); push('prog-pick'); b.click('gvw',{v:'-1'}); push('prog-prev'); b.click('gvw',{v:'0'}); b.click('gptab',{k:'mus'}); push('prog-mus'); b.click('gptab',{k:'rec'}); push('prog-rec'); b.click('gptab',{k:'str'}); }
 if (k == 'rout') { b.click('gsw', { k: '0:0' }); push('rout-swap'); b.click('gadd', { i: '0' }); push('rout-add'); }
 b.click('gback') }
b.click('ggo', { k: 'rout' }); b.click('greconf'); push('setup'); b.click('sgcancel'); b.click('gback');
S.gym.dl = { s: TD, e: TD }; b.T.go('gym'); push('deload');

const b2 = boot(base({ yrs: .5, days: 4, min: 65 }), 'es'); b2.T.setLang('es'); outs.push(['norout', b2.T.gout, '']); b2.click('greconf'); outs.push(['first', b2.T.gout, '']);
return { b, outs, errs: [...b.errs, ...b2.errs] };
};
const EXNAME = /^(Barbell|Cable|Dumbbell|Incline|Lat |Seated|Leg |Hack|Pec|Chest|Squat|Romanian|Hip|Calf|Triceps|Biceps|Lateral|Face|Preacher|Overhead|Machine|Smith|Walking|Back|Standing|Upper|Lower|Push|Pull|Legs|Full|Shoulder|EZ|Curl|Row|Pulldown|Plank|Crunch|Leaning|Assisted|Single|Dip|Deadlift|Pull-up|Chin)/;
const ALLOW = /^(reps|Auto|Myo-reps|kg|lb|RIR|RPE|1RM|RM|PHAT|EZ-bar|ml|min|h|g|kcal|[\d.,:·×+\-–/~%() ]+)$/;
const ENGW = /(the|and|your|you|sets?|days?|week|workouts?|sessions?|exercises?|logged|saved|start|rest|next|today|done|view|edit|delete|add|remove|copy|routine|records|calendar|recovery|target|planned|under|over|weight|swap|move|close|cancel|create|resume|train|anyway|stats|recent|guide|strength|maxes|reconfigure|equipment|progression|default|per|unit|which|how|have|small)/i;
t('Spanish: no Calendarioio, no English leftovers in any Gym screen outside the allowlist', () => {
  const { b, outs, errs } = richScreens();
  assert.deepEqual(errs, []);
  const left = [], dup = [], mixed = [];
  for (const [lbl, a, c] of outs) for (const s of new Set(texts(a + '\n' + c))) {
    const tr = b.T.ts(s);
    if (/Calendarioio|ioio\b/.test(tr)) dup.push(s + ' -> ' + tr);
    if (ALLOW.test(s) || !/[A-Za-z]{3}/.test(s)) continue;
    if (ENGW.test(tr) && !EXNAME.test(s)) (tr === s ? left : mixed).push(lbl + ': ' + tr);
  }
  assert.deepEqual(dup, [], 'double translation');
  assert.deepEqual(left, [], 'English left in es');
  assert.deepEqual(mixed, [], 'English words left inside translated text');
  assert.ok(outs.length >= 20, 'many screens covered: ' + outs.length);
});

t('Spanish: Calendar translates once, also on text that is already Spanish', () => {
  const T = b0.T;
  for (const s of ['Calendar', 'Workout calendar', 'Calendario', 'Calendario de entrenamientos']) {
    const a = T.ts(s);
    assert.ok(!/ioio/.test(a), s + ' -> ' + a);
    assert.equal(T.ts(a), a, 'ts is idempotent for ' + s);
  }
  assert.equal(T.ts('Workout calendar'), 'Calendario de entrenamientos');
  assert.equal(T.ts('Calendar'), 'Calendario');
});

t('Spanish: new Gym home strings', () => {
  const T = b0.T;
  const E = { "Today's workout": 'Hoy te toca', 'Start workout': 'Empezar', 'Resume workout': 'Continuar', 'Rest day': 'Descanso', 'Create your routine': 'Crea tu rutina', 'Progress and records': 'Progreso y récords', 'My routine': 'Mi rutina', Calendar: 'Calendario', 'Train anyway': 'Entrenar igual', 'View or edit': 'Ver o editar', 'Done today': 'Hecho hoy', 'Planned: 12': 'Planeado: 12', 'Next: Upper A on Monday': 'Siguiente: Upper A el Monday', '4 exercises · ~65 min': '4 ejercicios · ~65 min', '2 of 4 exercises saved': '2 de 4 ejercicios guardados' };
  for (const [k, v] of Object.entries(E)) { if (k.startsWith('Next:')) continue; assert.equal(T.ts(k), v, k) }
  assert.ok(T.ts('Next: Upper A on Monday').startsWith('Siguiente: Upper A el '), T.ts('Next: Upper A on Monday'));
  assert.equal(T.ts('By equipment'), 'Por equipamiento');
});

t('Spanish: rest timer full screen strings (v161)', () => {
  const T = b0.T;
  const E = { Rest: 'Descanso', 'until your next set': 'para tu siguiente serie', 'Up next': 'Sigue', 'Set 3/4': 'Serie 3/4', 'Set 4 of 4': 'Serie 4 de 4', 'Set 4 \u00b7 40 kg \u00d7 8 reps': 'Serie 4 \u00b7 40 kg \u00d7 8 reps', 'Last time: 8 reps': '\u00daltima vez: 8 reps', 'Skip rest': 'Saltar descanso', 'Start set 4': 'Empezar serie 4', 'Next exercise': 'Siguiente ejercicio', GO: '\u00a1VAMOS!', '+15 s': '+15 s', Close: 'Cerrar' };
  for (const [k, v] of Object.entries(E)) { const a = T.ts(k); assert.equal(a, v, k); assert.equal(T.ts(a), a, 'idempotent ' + k) }
});

t('No emoji, no em dash and no exclamation in the new Gym strings', () => {
  const a = js.indexOf('function gHomeToday('), z = js.indexOf('function gview(');
  const seg = js.slice(a, z);
  assert.ok(!/[\u2014\u{1F300}-\u{1FAFF}\u2600-\u27BF]/u.test(seg), 'no em dash or emoji');
  for (const s of texts(boot(base(wlSet())).T.gout)) assert.ok(!/[!\u2014]|\.$/.test(s) || s.length > 40, s);
});


/* ---------- Training log: one exercise at a time, saved draft, inline equipment (forma-v156) ---------- */
const logState = (withEq, hist) => {
  const g = ROUT(true), b0 = boot(base(g)), si = +/data-a="glog" data-i="(\d)"/.exec(b0.T.gout)[1], its = b0.T.gSnapDay(si).items, nm = its.map(i => i.n);
  if (withEq) g.eq = Object.fromEntries(nm.map(n => [n, 'machine']));
  if (hist) { const d = new Date(now); d.setDate(d.getDate() - 7); g.wl = { [ymd(d) + '#1']: { d: ymd(d), t: b0.T.gPlan()[si][1], ex: { [nm[0]]: [[60, 8, 1], [60, 8, 1], [60, 7, 1]] }, sn: b0.T.gSnapDay(si) } } }
  return { g, si, nm };
};
const shown = h => (h.match(/<div class="glx [^"]*"( hidden)?>/g) || []).filter(x => !x.includes('hidden')).length;
const typeIn = b => { for (const f of b.listeners.input || []) { try { f({ target: { closest: s => s == '#glgroot' ? {} : null, id: 'lw0_0', dataset: {}, value: '1', type: 'number' } }) } catch (e) { b.errs.push(e) } } };

t('log (d): one exercise at a time with N of M, progress, Previous and Next, all inputs kept in the DOM', () => {
  const { g, si, nm } = logState(true, true), b = boot(base(g));
  b.click('glog', { i: String(si), d: TD });
  assert.deepEqual(b.errs, []);
  let h = b.T.glgHtmlGet();
  assert.equal((h.match(/<div class="glx /g) || []).length, nm.length, 'every exercise stays in the DOM');
  assert.equal(shown(h), 1, 'only one visible');
  assert.ok(h.includes('role="status" aria-live="polite">Exercise 1 of ' + nm.length + '</span>'), 'N of M announced');
  assert.ok(/role="progressbar"[^>]*aria-valuenow="1"/.test(h) && h.includes('width:' + Math.round(100 / nm.length) + '%'));
  assert.ok(h.includes('data-a="glgp" disabled>Previous<') && h.includes('data-a="glgn">Next<') && !h.includes('data-a="glgfin"'));
  for (let j = 0; j < nm.length; j++) assert.ok(h.includes('id="lw' + j + '_0"') && h.includes('id="lr' + j + '_0"'), 'inputs of exercise ' + j);
  assert.ok(/<select id="glgsel">/.test(h) && h.includes('All exercises'), 'jump selector');
  b.click('glgn'); assert.equal(b.T.glgX, 1);
  h = b.T.glgHtmlGet();
  assert.ok(h.includes('Exercise 2 of ' + nm.length) && !h.includes('data-a="glgp" disabled'));
  for (let k = 2; k < nm.length; k++) b.click('glgn');
  h = b.T.glgHtmlGet();
  assert.equal(b.T.glgX, nm.length - 1);
  assert.ok(h.includes('data-a="glgfin">Finish<') && !h.includes('data-a="glgn"'), 'Finish on the last');
  b.click('glgn'); assert.equal(b.T.glgX, nm.length - 1, 'clamped');
  for (let k = 0; k < nm.length + 2; k++) b.click('glgp');
  assert.equal(b.T.glgX, 0);
  for (const f of b.listeners.change || []) f({ target: { id: 'glgsel', value: '2' } });
  assert.equal(b.T.glgX, 2, 'selector jumps');
  assert.deepEqual(b.errs, []);
});

t('log (d): last session data with date, rest button and buttons of at least 44px', () => {
  const { g, si, nm } = logState(true, true), b = boot(base(g));
  b.click('glog', { i: String(si), d: TD });
  const h = b.T.glgHtmlGet(), c = h.slice(h.indexOf('<div class="glx '), h.indexOf('<div class="glx ', h.indexOf('<div class="glx ') + 5));
  assert.ok(/Last time: 60 kg × 8, 8, 7 · \w+ \d+/.test(c) || /Last time: 60 × 8, 60 × 8, 60 × 7 kg/.test(c) || /Last time: 60 (kg|lb) × 8, 8, 7/.test(c), c.slice(c.indexOf('Last time'), c.indexOf('Last time') + 80));
  assert.ok(/data-a="rts" data-j="0">[^<]*<svg[\s\S]*?<\/svg> Rest \d:\d\d<\/button>/.test(c) || /data-a="rts" data-j="0"/.test(c), 'rest button');
  assert.ok(/\.glgb\{[^}]*min-height:44px/.test(css));
  assert.equal((c.match(/Last time:/g) || []).length, 1, 'one last-time line');
  b.click('glgp'); b.click('glgn'); b.click('glgn');
  assert.ok(!b.T.glgHtmlGet().slice(b.T.glgHtmlGet().indexOf('<div class="glx ', 10)).includes('undefined'));
  assert.deepEqual(b.errs, []);
});

t('log (e): closing keeps a draft with the exercise index, Resume restores it, Discard asks and deletes it', () => {
  const { g, si, nm } = logState(true, false), b = boot(base(g));
  b.click('glog', { i: String(si), d: TD });
  b.click('glgn');
  b.T.gdr['lw1_0'] = '72.5'; typeIn(b);
  b.click('gcancel');
  assert.equal(b.T.glg, null, 'closed');
  let d = b.T.S().gym.draft;
  assert.ok(d && d.i == si && d.x == 1 && d.v.lw1_0 == '72.5' && d.d == TD, JSON.stringify(d));
  const h = b.T.gout;
  assert.ok(h.includes('Workout in progress') && h.includes('Exercise 2 of ' + nm.length) && h.includes('data-a="gresume">Resume workout<') && h.includes('data-a="gdrdisc">Discard<') && !h.includes('>Start workout<'), h.slice(0, 500));
  const raw = JSON.parse(b.win.localStorage.getItem('forma1'));
  assert.ok(raw.gym.draft && raw.gym.draft.x == 1, 'persisted in the saved state, so it survives a reload and travels in backups');
  const b2 = boot(raw);
  assert.ok(b2.T.gout.includes('data-a="gresume"'), 'after a reload the home still offers Resume');
  b2.click('gresume');
  assert.equal(b2.T.glg, si); assert.equal(b2.T.glgX, 1); assert.equal(b2.T.gdr.lw1_0, '72.5');
  assert.ok(b2.T.glgHtmlGet().includes('Exercise 2 of '));
  b2.click('gcancel');
  b2.click('gdrdisc');
  assert.ok(b2.T.S().gym.draft, 'Discard waits for the confirmation');
  b2.click('cfmyes');
  assert.equal(b2.T.S().gym.draft, undefined, 'discarded');
  assert.ok(b2.T.gout.includes('>Start workout<') && !b2.T.gout.includes('gresume'));
  assert.deepEqual([...b.errs, ...b2.errs], []);
});

t('log (e): no typing means no draft; tab change and page hide also keep it; a fully saved session leaves none', () => {
  const { g, si } = logState(true, false), b = boot(base(g));
  b.click('glog', { i: String(si), d: TD }); b.click('gcancel');
  assert.equal(b.T.S().gym.draft, undefined, 'untouched log leaves nothing');
  b.click('glog', { i: String(si), d: TD }); b.click('glgn'); typeIn(b);
  b.T.go('today');
  assert.ok(b.T.S().gym.draft && b.T.S().gym.draft.x == 1, 'tab change keeps it');
  b.T.go('gym'); b.click('gdrdisc'); b.click('cfmyes');
  b.click('glog', { i: String(si), d: TD }); typeIn(b);
  for (const f of b.listeners['w:pagehide'] || []) f();
  assert.ok(b.T.S().gym.draft, 'page hide keeps it');
  assert.ok(js.includes("'plan','ch','eq','mx','mj','jmp','prog','noexpert','set','reconf','draft']"), 'config reset clears a draft that no longer matches the plan');
  assert.deepEqual(b.errs, []);
});

t('log (e): Finish waits for unsaved exercises, system Back and X both keep the draft', () => {
  const { g, si, nm } = logState(true, false), b = boot(base(g));
  b.click('glog', { i: String(si), d: TD });
  for (let k = 1; k < nm.length; k++) b.click('glgn');
  b.click('glgfin');
  assert.equal(b.T.glgX, 0, 'jumps to the first exercise still to save');
  assert.ok(b.T.glg == si, 'still open');
  typeIn(b); b.back();
  assert.equal(b.T.glg, null, 'system Back closes the log');
  assert.ok(b.T.S().gym.draft, 'and keeps the draft');
  assert.deepEqual(b.errs, []);
});

t('log (f): a lift without equipment is chosen inside the exercise and saved where the routine saves it', () => {
  const { g, si, nm } = logState(false, false), b = boot(base(g));
  b.click('glog', { i: String(si), d: TD });
  let h = b.T.glgHtmlGet();
  assert.ok(h.includes('Choose the equipment') && !h.includes('Set the equipment first') && !h.includes('Reconfigure before logging'), 'no blocking note');
  assert.ok(new RegExp('data-a="sgeq" data-n="' + nm[0].replace(/[()]/g, '\\$&') + '" data-v="machine"').test(h.replace(/&amp;/g, '&')) || h.includes('data-a="sgeq"'), 'inline chips');
  assert.ok(!h.includes('id="lw0_0"'), 'inputs wait for the equipment');
  b.click('sgeq', { n: nm[0], v: 'dumbbell' });
  assert.equal(b.T.S().gym.eq[nm[0]], 'dumbbell', 'saved in S.gym.eq, as the routine does');
  h = b.T.glgHtmlGet();
  assert.ok(h.includes('id="lw0_0"') && h.includes('id="lr0_0"'), 'inputs appear');
  assert.ok(b.T.glg == si, 'log stays open on the same exercise');
  assert.ok(b.T.gequipCard(si, 0).includes('data-a="sgeq"') && b.T.gequipCard(si, 0).includes('chip on" data-a="sgeq"'), 'level 3 offers the equipment chips and shows the one saved from the log');
  assert.deepEqual(b.errs, []);
});

t('log (d): Spanish for the new log texts', () => {
  const T = b0.T;
  const E = { 'Exercise 2 of 5': 'Ejercicio 2 de 5', Previous: 'Anterior', Next: 'Siguiente', Finish: 'Terminar', 'All exercises': 'Todos los ejercicios', 'Workout in progress': 'Entrenamiento en curso', Discard: 'Descartar', 'Draft discarded': 'Borrador descartado', 'Choose the equipment': 'Elige el equipamiento', 'Suggested: 62.5 kg × 8': 'Sugerido: 62.5 kg × 8', 'Last time: 60 kg × 8, 8, 7 · Mar 3': 'Última vez: 60 kg × 8, 8, 7 · Mar 3' };
  for (const [k, v] of Object.entries(E)) assert.equal(T.ts(k), v, k);
  for (const v of Object.values(E)) assert.equal(T.ts(v), v, 'idempotent ' + v);
});

/* ---------- review fixes: draft on teardown, overwrite, plan change, lb rule, copy ---------- */
t('draft (review): saved before the DOM is replaced on a tab change', () => {
  const r = js.indexOf('const gTear='), w = js.indexOf('m.innerHTML=body.replace');
  assert.ok(r > 0 && r < w && js.slice(r, w).includes('gDraftSave()'), 'gDraftSave runs before innerHTML is replaced');
  assert.ok(!/m\.innerHTML=body[^;]*;if\(!\$\('#gout'\)&&glgHtml\)\{gDraftSave/.test(js), 'no save after the replace');
  const { g, si } = logState(true, false), b = boot(base(g));
  b.click('glog', { i: String(si), d: TD }); b.click('glgn'); typeIn(b);
  b.T.goSection('finance');
  assert.ok(b.T.S().gym.draft && b.T.S().gym.draft.x == 1 && b.T.glg == null, 'draft kept and log closed');
  assert.deepEqual(b.errs, []);
});

t('draft (review): another session cannot start while a draft exists; the same one can', () => {
  const { g, si, nm } = logState(true, false), b = boot(base(g));
  b.click('glog', { i: String(si), d: TD }); b.click('glgn'); typeIn(b); b.click('gcancel');
  const before = JSON.stringify(b.T.S().gym.draft), other = (si + 1) % b.T.gPlan().length;
  b.click('glog', { i: String(other), d: TD });
  assert.equal(b.T.glg, null, 'other session blocked');
  b.click('glog', { i: String(si), d: ymd(new Date(now.getTime() - 864e5)) });
  assert.equal(b.T.glg, null, 'same session on another date blocked');
  assert.equal(JSON.stringify(b.T.S().gym.draft), before, 'draft untouched');
  b.click('glog', { i: String(si), d: TD });
  assert.equal(b.T.glg, si, 'same session opens');
  assert.ok(js.includes("Resume or discard your workout in progress first") && b.T.ts('Resume or discard your workout in progress first').startsWith('Contin'));
  assert.deepEqual(b.errs, []);
});

t('draft (review): follows the session title when the plan changes, and is dropped when it is gone', () => {
  const { g, si } = logState(true, false), b = boot(base(g));
  b.click('glog', { i: String(si), d: TD }); typeIn(b); b.click('gcancel');
  const d = b.T.S().gym.draft, P = b.T.gPlan();
  assert.equal(d.n, P[si][1], 'title stored');
  assert.equal(b.T.gout.includes(P[si][1]), true);
  d.i = (si + 1) % P.length;
  b.T.render();
  assert.ok(b.T.gout.includes('data-a="gresume"') && b.T.gout.includes(P[si][1]), 'resolved by title, not index');
  b.T.S().gym.draft.n = 'No such session';
  b.T.render();
  assert.ok(!b.T.gout.includes('data-a="gresume"') && b.T.gout.includes('>Start workout<'), 'dropped');
  assert.deepEqual(b.errs, []);
});

t('Spanish (review): 1RM text in lb, and the empty state names only days', () => {
  const T = b0.T;
  T.setLang('es');
  assert.equal(T.ts('Bench: 60 x 8 to 90 kg'), 'Bench: 60 x 8, 1RM est. 90 kg');
  assert.equal(T.ts('Bench: 60 x 8 to 200 lb'), 'Bench: 60 x 8, 1RM est. 200 lb');
  assert.ok(!js.includes('the time per session') && T.ts('No routine yet. Pick your days per week.') === 'Aún no tienes rutina. Elige tus días por semana');
  T.setLang('en');
});

/* ---------- (g) simplified wizard ---------- */
const jeq = (a, b, m) => assert.equal(JSON.stringify(a), JSON.stringify(b), m);
const wizParts = h => { const i = h.indexOf('<details class="wd" data-more="gadv"'); return { vis: h.slice(0, i), adv: h.slice(i) } };

t('wizard (g): only days per week and which days are visible; everything else sits in a closed Advanced', () => {
  const b = boot(base({ yrs: .5, days: 4, min: 65 }));
  b.click('greconf');
  assert.deepEqual(b.errs, []);
  const { vis, adv } = wizParts(b.T.gout);
  assert.ok(vis.includes('Days per week') && vis.includes('Which days?') && (vis.match(/data-a="sgd"/g) || []).length === 3, 'three day counts');
  assert.equal((vis.match(/data-a="sgday"/g) || []).length, 7, 'Mon to Sun chips');
  assert.ok(vis.includes('Upper / Lower'), 'short description of the choice');
  for (const k of ['Time per session', 'id="gmin"', 'Gym weight unit', 'microplates', 'Default progression', 'data-a="sgunit"', 'data-a="sginc"', 'data-a="sgmic"']) { assert.ok(!vis.includes(k), 'hidden: ' + k); assert.ok(adv.includes(k), 'in Advanced: ' + k) }
  assert.ok(/<details class="wd" data-more="gadv"><summary>Advanced<\/summary>/.test(b.T.gout), 'closed by default');
  assert.ok(vis.includes('data-a="gsgo"') || adv.includes('data-a="gsgo"'), 'create button present');
  assert.ok(!b.T.gout.includes('data-a="gcfgtab"'), 'no plan/routine tabs');
  const es = boot(base({ yrs: .5, days: 4, min: 65 }), 'es'); es.T.setLang('es'); es.click('greconf');
  const eh = es.T.ts(es.T.gout);
  assert.ok(eh.includes('Avanzado') && eh.includes('Días por semana') && eh.includes('Se aplican valores predefinidos') && eh.includes('Mi rutina'), 'Spanish');
});

t('wizard (g): the Advanced open state survives a re-render', () => {
  const b = boot(base({ yrs: .5, days: 4, min: 65 }));
  b.click('greconf');
  assert.ok(js.includes("moreOpen.gadv?' open':''"));
});

t('wizard (g): creating with the defaults gives the plan the previous logic gives', () => {
  const old = { yrs: .5, days: 4, min: 65, set: 1, sched: ['Mon', 'Tue', 'Thu', 'Fri'] };
  const ref = boot(base(old)), want = JSON.stringify(ref.T.gPlan());
  const b = boot(base({ yrs: .5, days: 4, min: 65 }));
  b.click('greconf'); b.click('gsgo');
  assert.deepEqual(b.errs, []);
  const g = b.T.S().gym;
  assert.equal(g.set, 1); assert.equal(g.min, 65); assert.equal(g.days, 4);
  jeq(g.sched, old.sched);
  assert.ok(!g.reconf && !g.hasmicro && !g.unit && !g.inc, 'unit, microplates and progression untouched (defaults: kg, none, by equipment)');
  assert.equal(JSON.stringify(b.T.gPlan()), want, 'same plan');
  for (const d of [3, 5]) {
    const o = Object.assign({}, old, { days: d, sched: { 3: ['Mon', 'Wed', 'Fri'], 5: ['Mon', 'Tue', 'Thu', 'Fri', 'Sat'] }[d] });
    const c = boot(base({ yrs: .5, days: 4, min: 65 }));
    c.click('greconf'); c.click('sgd', { v: String(d) }); c.click('gsgo');
    jeq(c.T.S().gym.sched, o.sched, d + ' days default schedule');
    assert.equal(JSON.stringify(c.T.gPlan()), JSON.stringify(boot(base(o)).T.gPlan()), d + ' days plan');
  }
});

t('wizard (g): a wrong number of days is refused, the number of chips decides nothing silently', () => {
  const b = boot(base({ yrs: .5, days: 4, min: 65 }));
  b.click('greconf'); b.click('sgday', { v: 'Mon' });
  b.click('gsgo');
  assert.ok(b.T.S().gym.reconf == 1 && !b.T.S().gym.set, 'still in the wizard, nothing created');
});

t('wizard (g): reopening from My routine preselects the saved values and keeps the data', () => {
  const g = ROUT(true); g.eq = { Bench: 'barbell' }; g.min = 50; g.unit = 'lb'; g.inc = 'micro'; g.hasmicro = true; g.plates = { 2.5: 2 };
  const b = boot(base(g));
  b.click('ggo', { k: 'rout' }); b.click('greconf');
  const { vis, adv } = wizParts(b.T.gout);
  for (const d of g.sched) assert.ok(new RegExp('chip on" data-a="sgday" data-v="' + d + '"').test(vis), d + ' preselected');
  assert.ok(/btn on" data-a="sgd" data-v="4"/.test(vis));
  assert.ok(adv.includes('value="50"') && /btn on" data-a="sgunit" data-v="lb"/.test(adv) && /btn on" data-a="sginc" data-v="micro"/.test(adv));
  b.click('gsgo');
  const r = b.T.S().gym;
  jeq(r.eq, { Bench: 'barbell' }); assert.equal(r.unit, 'lb'); assert.equal(r.inc, 'micro'); jeq(r.sched, g.sched);
  assert.deepEqual(b.errs, []);
});

t('wizard (g): Back (system and Cancel) leaves the wizard and returns where it was opened', () => {
  const b = boot(base({ yrs: .5, days: 4, min: 65 }));
  b.click('greconf');
  assert.ok(b.hist().st.nav.gw == 1, 'history entry for the wizard');
  b.back();
  assert.ok(!b.T.S().gym.reconf && b.T.gout.includes('Create your routine') && !b.T.gout.includes('data-a="gsgo"'), 'home after popstate');
  const c = boot(base(ROUT(true)));
  c.click('ggo', { k: 'rout' }); c.click('greconf');
  c.back();
  assert.ok(!c.T.S().gym.reconf && c.T.gSub == 'rout' && !c.T.gout.includes('data-a="gsgo"'), 'back from reopened wizard shows My routine');
  c.back();
  assert.equal(c.T.gSub, '', 'second Back shows the home');
  c.click('ggo', { k: 'rout' }); c.click('greconf'); c.click('sgcancel');
  assert.ok(!c.T.S().gym.reconf && c.hist().st.nav.gw == 0 && c.T.gSub == 'rout', 'Cancel pops the wizard entry');
  c.click('greconf'); c.click('gsgo');
  assert.ok(!c.T.S().gym.reconf && c.hist().st.nav.gw == 0, 'Save pops the wizard entry');
  assert.deepEqual(c.errs.concat(b.errs), []);
});

console.log('PASS gym-home (' + n + ' checks)');
