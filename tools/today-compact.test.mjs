/* Dev-only test (forma-v151): the compact Today screen. Pulls the REAL today() and its helpers out of index.html and renders them with stubs.
   Order: date > getting started card > pending > compact summary > Log meal button > tiles > Today's meals row > Finish day row. The meal form lives in the #logroot bottom sheet.
   Run: node tools/today-compact.test.mjs */
import assert from 'node:assert/strict';
import fs from 'node:fs';
const src = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const css = src.slice(src.indexOf('<style>'), src.indexOf('</style>'));
const html = src.slice(src.indexOf('</style>'));
let n = 0;
const t = (name, f) => { f(); n++; console.log('ok - ' + name); };

function fn(name) {
  const i = src.indexOf('\nfunction ' + name + '(');
  assert.ok(i >= 0, 'function not found: ' + name);
  let d = 0;
  for (let k = src.indexOf('{', i); k < src.length; k++) {
    if (src[k] === '{') d++;
    else if (src[k] === '}' && --d === 0) return src.slice(i + 1, k + 1);
  }
  throw new Error('unbalanced: ' + name);
}
const line = re => { const m = src.match(re); assert.ok(m, 'line not found: ' + re); return m[0]; };
const t0 = src.indexOf('\ntoday(){const vis=');
const todaySrc = src.slice(t0 + 1, src.indexOf('\nplan(){', t0)).replace(/,\s*$/, '');
const logHtmlSrc = fn('logHtml');
const logMountSrc = fn('logMount');

/* ---- runtime harness: real today(), hab(), wcard(), supCard(), tdt(), meter(), todayVis(), todayLast(); everything else stubbed ---- */
function render(S, o = {}) {
  const env = {
    S, day: '2026-12-20', LOC: 'en-US', moreOpen: o.moreOpen || {},
    STEP_MIN: 8000, STEP_MAX: 10000,
    n0: v => Math.round(v).toLocaleString('en-US'), r1: v => Math.round(v * 10) / 10,
    ic: (nm, c) => `<i data-ic="${nm}"${c ? ' class="' + c + '"' : ''}></i>`,
    today: () => '2026-12-20', fmt: x => x.toISOString().slice(0, 10), l7: () => [],
    dayGoal: () => ({ k: 2000, p: 150, c: 200, f: 60, on: !!o.adj, adj: o.adj || 0, rem: 3, carry: o.carry || 0, left: 0, cap: false }),
    esc: x => String(x), dgWhy: () => (o.adj || o.carry ? ['Today\'s budget is 2,000 kcal.'] : []),
    tot: d => ({ k: 800, p: 40, c: 90, f: 20 }),
    galmini: () => '', fsCard: () => '<div class="card fs"></div>', todoPendCard: () => '<div class="card pend"></div>',
    finOn: () => !!o.closed, wkfin: () => '<div class="bt-wk" data-fin="1"></div>',
    wgoal: () => ({ goal: 2000 }), wgs: () => 250, dashModals: () => '',
  };
  const names = ['habd', 'tdt', 'hab', 'wcard', 'supCard', 'supMigrate', 'supSummary', 'todayVis', 'todayLast', 'moodOf', 'moodRows', 'moodCard'];
  const body = [line(/const meter=.*/), line(/const TV_KEYS=.*/), line(/const MOODS=.*/), line(/const moodMeta=.*/), ...names.map(fn), 'const V={' + todaySrc + '};', 'return V.today()'].join('\n');
  return new Function(...Object.keys(env), body)(...Object.values(env));
}
const base = () => ({ p: { goal: 'cut' }, log: { '2026-12-20': [{ i: 1, q: 100 }, { i: 2, q: 1 }, { i: 3, q: 1 }] }, wa: {}, stp: {}, slp: {}, cre: {}, sup: { items: [], log: {} } });
const pos = (h, s) => { const i = h.indexOf(s); assert.ok(i >= 0, 'missing in Today: ' + s); return i; };
const tilesOf = h => (h.match(/<div class="card (?:tlast )?tdt[^"]*"/g) || []);

t('(a) block order: date, getting started, pending, compact summary, Log meal button, tiles, meals row, finish row', () => {
  const h = render(base());
  const o = ['class="dbg"', 'class="card fs"', 'class="card pend"', 'class="card hero bt-hero tdc"', 'data-a="logo"', 'class="tdg"', 'data-a="lgmo"', 'data-more="tdfin"'].map(s => pos(h, s));
  assert.deepEqual(o, [...o].sort((a, b) => a - b), 'order');
  assert.ok(pos(h, 'class="ring"') < pos(h, 'class="tdmac"'), 'ring left, macros right');
  assert.ok(h.includes("meter('Protein'") || (h.includes('Protein') && h.includes('Carbs') && h.includes('Fat')), 'three macros');
  assert.ok(h.includes('Budget') && h.includes('Eaten') && h.includes('kcal left'), 'budget, eaten, kcal left kept');
  assert.ok(/<button class="btn p tdlog" data-a="logo" aria-haspopup="dialog"><i data-ic="plus"[^>]*><\/i>Log meal<\/button>/.test(h), 'Log meal button with plus icon');
  assert.ok(!h.includes('id="qty"') && !h.includes('id="fl"') && !h.includes('bt-log'), 'meal form is not inline any more');
});

t('(b) Log meal opens #logroot: handler and every overlay list know the new root', () => {
  assert.ok(src.includes("else if(a=='logo'){logo=true;fsel=null}") && src.includes("else if(a=='logx')logo=false;"), 'open/close handlers');
  assert.ok(html.includes('<div id="logroot"></div>'), 'root div');
  for (const [nm, code] of [['lockSync', fn('lockSync')], ['histOpen', fn('histOpen')]]) assert.ok(code.includes('#logroot .glgm'), nm);
  const pop = src.slice(src.indexOf("window.addEventListener('popstate'"), src.indexOf("new MutationObserver(function(){if(hd>0)histSync()"));
  assert.ok(pop.includes('#logroot .glgm') && pop.includes('[data-a="logx"]'), 'popstate (Back) clicks the sheet X');
  assert.ok(fn('rqprompt').includes('#logroot .glgm'), 'rqprompt blocked list');
  const esc = line(/document\.addEventListener\('keydown',e=>\{if\(e\.key=='Enter'&&e\.target&&e\.target\.id=='skpk'\).*/);
  assert.ok(esc.includes('#logroot [data-a=logx]'), 'Escape closes the sheet');
  assert.ok(logMountSrc.includes('histPush()') && logMountSrc.includes('lockSync()'), 'logMount: histPush and lockSync on open');
  assert.ok(/logMount\(legacy=='today'\);finMount/.test(src) && !/lgmMount|skpMount|napMount/.test(src), 'render() mounts the sheet only on Today, before flist()');
});

t('(c) the sheet holds the whole meal form', () => {
  for (const s of ['id="qty"', 'id="ml"', 'id="fq"', 'id="fl"', 'id="fw"', 'id="ft"', 'id="fc2"', 'id="dq"', 'data-a="lm"', 'data-v="${v}"', "['pick','search','Pick'],['desc','text','Describe'],['new','pencil','Create']", 'Add to day', 'data-a="mpload"', 'data-t="foods"', 'data-a="est"', 'data-a="lsave"', "ffm(nf,'l')"]) assert.ok(logHtmlSrc.includes(s), 'sheet misses ' + s);
  assert.ok(logHtmlSrc.includes('role="dialog" aria-modal="true" aria-labelledby="logt"') && logHtmlSrc.includes('id="logt"'), 'dialog semantics');
  assert.ok(logHtmlSrc.includes('data-a="logx"') && /<button class="gx" data-a="logx" aria-label="Close">/.test(logHtmlSrc), 'X button with aria-label');
  assert.ok(!logHtmlSrc.includes('data-a="lgmo"'), 'Logged meals moved to the meals row');
  /* typed state survives a repaint: amount, search, meal, describe text and focus are carried over */
  assert.ok(/for\(const id of\['qty','fq','ml'\]\)/.test(logMountSrc) && logMountSrc.includes('dqv=q.value') && logMountSrc.includes('rd()') && logMountSrc.includes('scrollTop'), 'logMount keeps state');
  assert.ok(src.includes('function flist(){const l=$(\'#fl\');if(!l)return;'), 'flist still guards a missing list');
});

t('(d) tiles follow todayVis and todayLast with no gaps', () => {
  const keys = ['water', 'steps', 'sleep', 'creatine', 'sup'];
  const mk = vis => { const S = base(); S.tv = { mood: false }; keys.forEach(k => { S.tv[k] = vis.includes(k); }); S.sup.items = [{ id: 1, name: 'D3' }]; return S; };
  for (const vis of [keys, keys.slice(0, 4), ['water', 'steps', 'sleep'], ['steps', 'creatine'], ['sleep'], ['water', 'creatine', 'sup'], []]) {
    const h = render(mk(vis)), tl = tilesOf(h);
    assert.equal(tl.length, vis.length, 'tile count for ' + vis);
    assert.equal(h.includes('class="tdg"'), vis.length > 0, 'grid only when something is visible');
    assert.equal(tl.filter(x => x.includes('tlast')).length, vis.length % 2 ? 1 : 0, 'odd count: exactly one wide tile');
    if (vis.length % 2) assert.ok(tl[tl.length - 1].includes('tlast'), 'the wide tile is the last');
    keys.forEach(k => assert.equal(h.includes(`data-v="${k}"`), vis.includes(k), k + ' visibility'));
  }
  const S = mk(keys); assert.deepEqual([...render(S).matchAll(/class="tdh" data-a="sov" data-v="(\w+)"/g)].map(m => m[1]), ['water', 'steps', 'sleep', 'creatine', 'sup'], 'Customize Today order');
  assert.ok(/\.tdg\{[^}]*grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/.test(css) && /\.tdg \.tlast\{grid-column:1\/-1\}/.test(css), 'two columns, wide last tile');
});

t('(d2) one-tap actions, separate from the tap that opens the detail', () => {
  const S = base(), h = render(S);
  assert.ok(h.includes('data-a="wp">+1 glass</button>') && h.includes('data-a="wm" aria-label="Remove one glass"'), 'water +1 and minus');
  assert.ok(h.includes('data-a="stadd" data-v="1000">+1,000</button>'), 'steps +1,000');
  assert.ok(h.includes('data-a="crtog"') && h.includes('Mark as taken'), 'creatine one tap');
  assert.ok(/data-a="sov" data-v="sleep" aria-haspopup="dialog">Log sleep<\/button>/.test(h), 'sleep opens the detail (no invented quick value)');
  for (const x of h.split(/<div class="card (?:tlast )?tdt/).slice(1)) {
    const head = x.slice(0, x.indexOf('</button>') + 9), q = x.slice(x.indexOf('<div class="tdq">'));
    assert.ok(!/data-a="(wp|wm|stadd|crtog)"/.test(head), 'quick buttons are not inside the head button');
    assert.ok(q.includes('data-a='), 'every tile has an action');
  }
  /* the extra step amounts moved into the steps detail */
  const sd = fn('stepsDetail');
  assert.ok(['1000', '2000', '5000'].every(v => sd.includes(v)) && sd.includes('data-a="stadd"'), 'steps detail has +1,000 +2,000 +5,000');
  const sl = fn('sleepDetail'); assert.ok(sl.includes('data-a="slset"') && sl.includes('data-a="napo"'), 'sleep detail keeps hours and nap');
});

t('(e) action buttons are at least 44 x 44', () => {
  const rule = sel => { const i = css.indexOf('\n' + sel + '{'); assert.ok(i >= 0, 'css rule ' + sel); return css.slice(i, css.indexOf('}', i)); };
  assert.ok(/min-height:44px/.test(rule('.tdh')), '.tdh');
  assert.ok(/min-width:44px/.test(rule('.tdq .btn')) && /min-height:44px/.test(rule('.tdq .btn')), '.tdq .btn');
  assert.ok(/width:44px/.test(rule('.tdq .tdm')), '.tdq .tdm minus is 44 wide (min-height comes from .tdq .btn)');
  assert.ok(/min-height:48px/.test(rule('.tdlog')) && /min-height:48px/.test(rule('.tdrow')) && /min-height:48px/.test(rule('.tdfin summary')), 'log button and both rows');
  const gx = rule('.tdsh .gx'); assert.ok(/min-width:44px/.test(gx) && /min-height:44px/.test(gx) && /width:44px/.test(gx) && /height:44px/.test(gx), 'sheet X');
  assert.ok(/min-height:(calc\()?44px/.test(rule('.tdsh h3')), 'sheet title row (44px plus the notch inset since v164)');
  /* no clipping at 360 px: long words wrap */
  assert.ok(/overflow-wrap:anywhere/.test(rule('.tdq .btn')) && /min-width:0/.test(rule('.tdh')) && /minmax\(0,1fr\)/.test(rule('.tdg')), 'wrap, not cut');
  assert.ok(!/text-overflow:ellipsis/.test(css.slice(css.indexOf('/* ===== v151'))), 'no ellipsis in the compact Today CSS');
});

t('(f) meals row shows the day count and opens the logged meals modal', () => {
  const h = render(base());
  assert.ok(/<button class="card tdrow" data-a="lgmo" aria-haspopup="dialog"><span>Today's meals \(3\)<\/span>/.test(h), 'count of S.log[day]');
  const S = base(); S.log['2026-12-20'] = [];
  assert.ok(render(S).includes("Today's meals (0)"), 'live zero');
  assert.ok(todaySrc.includes('nm=(S.log[d]||[]).length') && fn('lgmBody').includes("(S.log[d]||[]).length"), 'same count as the logged meals sheet');
  assert.ok(src.includes("else if(a=='lgmo'){lgEd=null;shOpen('lgm',{opener:b});return}") && fn('lgmBody').includes('data-a="lgme"') && fn('lgmBody').includes('data-a="del"'), 'sheet content unchanged: edit and remove');
});

t('(g) Finish day row expands and reuses wkfin with the same conditions', () => {
  let h = render(base());
  assert.ok(/<details class="card wd tdfin" data-more="tdfin"><summary><span>Finish day<\/span><\/summary><div class="bt-wk" data-fin="1">/.test(h), 'closed disclosure with wkfin inside');
  assert.ok(render(base(), { moreOpen: { tdfin: true } }).includes('data-more="tdfin" open'), 'open state is kept across renders (moreOpen)');
  assert.ok(render(base(), { closed: true }).includes('<span class="hst">Closed</span>'), 'closed day state in the row');
  const w = fn('wkfin');
  assert.ok(w.includes('data-a="wkfin"') && w.includes('data-a="wkskip"') && w.includes('if(S.auto)') && w.includes('data-a="wkopen"') && w.includes('skipNote(sk)'), 'wkfin conditions kept (finish, did not count, auto, reopen, estimate note)');
  assert.ok(w.includes('I did not count calories') && w.includes('Finish day'), 'both labels');
  assert.ok(/data-more="tdfin"\$\{moreOpen\.tdfin\?' open':''\}><summary><span>Finish day<\/span>\$\{finOn\(d\)/.test(todaySrc), 'state from moreOpen, closed chip from finOn(d)');
  assert.ok(src.includes('wkfin(d)') && src.includes("else if(a=='wkskip')") && src.includes('skp={d:ad'), 'skip popup flow unchanged');
});

t('(h) no emoji and every new string has a Spanish translation', () => {
  const EMOJI = /[\u2190-\u21ff\u2300-\u23ff\u25a0-\u25ff\u2600-\u27bf\u2b00-\u2bff\ufe0f\u{1F000}-\u{1FFFF}]/u;
  for (const [nm, code] of [['today', todaySrc], ['logHtml', logHtmlSrc], ['hab', fn('hab')], ['tdt', fn('tdt')], ['wcard', fn('wcard')], ['supCard', fn('supCard')]]) assert.equal(code.match(EMOJI), null, nm + ' has an emoji');
  const a = src.indexOf('\nconst D={\n') + 1, b = src.indexOf('\n', src.indexOf('function ts(s)'));
  const ts = new Function(src.slice(a, b) + '\nreturn ts')();
  const es = { 'Log meal': 'Registrar comida', 'Log a meal': 'Registrar comida', "Today's meals (3)": 'Comidas de hoy (3)', "Why today's budget changed": 'Por qué cambió el presupuesto de hoy', 'Finish day': 'Terminar el día',
    'I did not count calories': 'No conté calorías', 'of 8 glasses': 'de 8 vasos', 'of 8,000': 'de 8,000', 'of 7\u20139 h': 'de 7\u20139 h', 'day streak': 'días seguidos', 'Add one glass': 'Añadir un vaso',
    'Remove one glass': 'Quitar un vaso', '+1 glass': '+1 vaso', 'Add': 'Añadir', 'Mark as taken': 'Marcar como tomada', 'Log sleep': 'Registrar sueño', 'Meals this day (2)': 'Comidas del día (2)' };
  for (const [k, v] of Object.entries(es)) assert.equal(ts(k), v, k);
  for (const k of ['Budget', 'Eaten', 'Closed', 'Open', 'Edit', 'Add to day', 'My foods', 'Close', 'Steps', 'Water', 'Night sleep', 'Creatine', 'Supplements']) assert.notEqual(ts(k), k, 'untranslated ' + k);
});

t('(i) the v151 CSS uses variables only (no raw colour), so light and dark follow the card rules', () => {
  const v = css.slice(css.indexOf('/* ===== v151'));
  assert.ok(v.length > 500, 'v151 block present');
  assert.equal(v.match(/#[0-9a-fA-F]{3,8}\b|rgba?\(|hsla?\(|oklch\(/g), null, 'raw colours in the v151 block');
  assert.ok(!/transition:\s*all/.test(v) && !/!important/.test(v), 'no transition:all, no !important');
  assert.ok(/\.tdsh\.tdin \.glgc\{animation:tdfade var\(--d3\) var\(--ease\) backwards\}/.test(v) && /\.tdsh \.glgc\{[^}]*animation:none/.test(v), 'entry animation only on first open');
  /* forma-v164: the sheet is now a full-screen panel (see tools/log-fullscreen.test.mjs); the safe-area and inner scroll are kept */
  assert.ok(/\.tdsh \.glgc\{[^}]*env\(safe-area-inset-bottom/.test(v) && /overflow-y:auto/.test(v) && /height:100%/.test(v), 'full-screen panel geometry');
  assert.ok(/\.glgm\.tdsh\{[^}]*height:var\(--vvh,100dvh\)/.test(v), 'fills the visible viewport');
  assert.ok(/html\.glgo #mpp\{z-index:var\(--z-rt\)\}/.test(css) && /--z-rt:210;/.test(css), 'Meal plan popup stays above the sheet (z-index scale token --z-rt = 210)');
  const dead = ['bento', 'bt-log', 'bt-L', 'bt-R', 'bt-pair', 'tile2', 'hmac', 'wrow'];
  for (const c of dead) assert.ok(!new RegExp('\\.' + c + '(?![\\w-])').test(css), 'dead selector .' + c + ' left in the CSS');
});

t('(j) the panel closes with the X and Back (full screen: no outside to tap, the scrim handler stays harmless)', () => {
  const scrim = line(/document\.addEventListener\('click',e=>\{if\(e\.target\.classList&&e\.target\.classList\.contains\('glgm'\)\).*/);
  assert.ok(scrim.includes('[data-a=logx]'), 'scrim tap clicks the X');
  assert.ok(/data-a="logx"/.test(logHtmlSrc), 'X exists');
  assert.ok(/logMount\(on\)|function logMount\(on\)/.test(src) && logMountSrc.includes('if(!on)logo=false'), 'leaving Today closes it');
  const pop = src.slice(src.indexOf("window.addEventListener('popstate'"), src.indexOf("new MutationObserver(function(){if(hd>0)histSync()"));
  assert.ok(pop.includes("glgm.closest('#logroot')&&document.querySelector('#mpp:not([hidden])')"), 'Back closes the Meal plan popup before the sheet');
  assert.ok(/\.glgm\.tdsh\{[^}]*padding:0/.test(css), 'no padding: the panel reaches the screen edges');
});

console.log('PASS: ' + n + ' compact Today checks.');
