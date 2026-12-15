/* Tanda 4 part 1: Pending today rows, collapsed Getting started, Stats screen, segmented sub-levels, SVG arrows.
   Run: node tools/tanda4-ui.test.mjs */
import assert from 'node:assert/strict';
import fs from 'node:fs';
const src = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const css = src.slice(src.indexOf('<style'), src.indexOf('</style>'));
let n = 0;
const t = (name, f) => { f(); n++; console.log('ok - ' + name); };
const fnSrc = name => {
  const i = src.indexOf('\nfunction ' + name + '(');
  assert.ok(i >= 0, 'function ' + name);
  let d = 0;
  for (let k = src.indexOf('{', i); k < src.length; k++) {
    if (src[k] === '{') d++; else if (src[k] === '}' && --d === 0) return src.slice(i + 1, k + 1);
  }
};
const line = re => src.match(re)[0];

t('A3 pending rows: wrapping label, 44px filled Done, quiet 44px Not today', () => {
  const card = fnSrc('todoPendCard');
  assert.ok(card.includes('class="li pend-row"><span class="pend-lb">'));
  assert.ok(card.includes('class="btn s p" data-a="remdone"') && card.includes('class="btn s t" data-a="remno"'));
  assert.ok(/\.pend-lb\{[^}]*white-space:normal[^}]*line-height:20px/.test(css) && !/\.pend-row>\.pend-lb\{[^}]*ellipsis/.test(css) && /\.card\.pend \.pend-row\{min-height:56px/.test(css));
  assert.ok(/\.card\.pend \.pend-btns \.btn\{[^}]*min-height:44px/.test(css));
  assert.ok(/\.card\.pend \.pend-btns \.btn\.t\{[^}]*border:0;[^}]*background:transparent/.test(css));
  assert.ok(/"Not today":"Hoy no"/.test(src));
});

t('A3 Getting started: collapsed by default, expands on tap, 44px dismiss', () => {
  assert.ok(/let fsHold=false,fsOpen=false;/.test(src));
  const f = fnSrc('fsCard');
  assert.ok(f.includes('data-a="fsxp"') && f.includes('aria-expanded="${op}"') && f.includes('id="fsb" class="fs-b"${op?\'\':\' hidden\'}'));
  assert.ok(f.includes('class="fs-n mut">${ok}/${v.length}') && f.includes("ic(op?'chevron-up':'chevron-down','ib')"));
  assert.ok(/\.fs-hd\{min-height:56px\}/.test(css) && /\.fs\.shut\{padding:0 16px\}/.test(css));
  assert.ok(/\.fs-x\{[^}]*width:44px;height:44px/.test(css));
  assert.ok(src.includes("if(a=='fsxp'){fsOpen=S.fsx=!fsOpen;save();render();return}"));
  assert.ok(src.includes('"Expand getting started":"Expandir primeros pasos"'));
});

t('A20 Stats: empty week, verdict gating, Finish day removal, 12px gaps', () => {
  const stats = line(/\nstats\(\)\{[^\n]*/);
  assert.ok(stats.includes('wkcard(day,1)') && stats.includes('class="stx"'));
  assert.ok(stats.includes("const e=wkd(wk0).L.length==0") && stats.includes("${e?'':wkcard(day,1)}"));
  const w = src.slice(src.indexOf('\nweekSec(){'), src.indexOf('\nstats(){'));
  assert.ok(w.includes('Log a meal to see your week') && w.includes('data-a="stlog"') && w.includes("${n?'':`<div class=\"card wkempty\">"));
  assert.ok(w.includes('${n>=3?`<div class="card ${w.ok?\'hero\':\'\'}"><h3>Weekly goal reached?') && w.includes('Keep logging: ${n} of 3 days'));
  assert.ok(!/class="card wkpend">[^]*?(Yes|>No<)/.test(w.slice(w.indexOf('wkpend'), w.indexOf('wkpend') + 200)), 'no verdict below 3 days');
  assert.ok(!w.includes('data-a="wkfin"'), 'no Finish day button in weekSec');
  const wc = fnSrc('wkcard');
  assert.ok(wc.includes("finish=nofin?'':"));
  assert.ok(/\.stx>\.card,\.stx>\.g2,\.stx>\.sxt\{margin-top:0;margin-bottom:12px\}/.test(css) && /\.stx \.g2\{gap:12px\}/.test(css));
  assert.ok(/Sigue registrando: \$1 de 3 días/.test(src));
  assert.ok(src.includes('"Log a meal to see your week":"Registra una comida para ver tu semana"'));
});

t('A20 Stats: diary snap strip never clips mid-word, calories chart largest with one accent', () => {
  assert.ok(/\.wkw\{[^}]*scroll-snap-type:x mandatory/.test(css));
  assert.ok(/\.wkg\{[^}]*grid-auto-columns:calc\(\(100% - 16px\)\/2\.3\)/.test(css));
  assert.ok(/\.wkc\{[^}]*scroll-snap-align:start/.test(css));
  assert.ok(/\.wkd \.mut,\.wkd \.e span\{white-space:normal;overflow-wrap:break-word/.test(css));
  const b = fnSrc('wbars');
  assert.ok(b.includes('x.d==td&&x.l') && b.includes('fill="var(--data-1)"') && b.includes('class="${t?\'wbt\':\'wbo\'}"'));
  assert.ok(/\.cpd \.wbs\{[^}]*min-height:220px\}/.test(css));
  const w = src.slice(src.indexOf('\nweekSec(){'), src.indexOf('\nstats(){'));
  assert.ok(w.indexOf('class="card cpd"') < w.indexOf('<h3>Macro split</h3>'), 'chart first, sections keep order');
});

t('A21 section tabs stay burgundy pills; only the sub-level segmented control is quiet; arrows are SVG', () => {
  assert.ok(src.includes('<h2>Tracking</h2><div class="seg seg2">'));
  const sel = /:root \.seg\.seg2\.seg2 \.btn\.btn\.on\{([^}]*)\}/.exec(css);
  assert.ok(sel && /color:var\(--ink\)/.test(sel[1]) && !/--pri|onpri/.test(sel[1]) && /var\(--line\)/.test(sel[1]));
  assert.ok(/:root \.seg\.seg2\{(?=[^}]*background:var\(--card\))(?=[^}]*border:1px solid var\(--line\))/.test(css));
  assert.ok(!/\.subtabs\.subtabs/.test(css), 'section tab strips no longer restyled as a segmented control');
  const on = /\n\.subtabs \.stb\.on\{([^}]*)\}/.exec(css);
  assert.ok(on && /background:var\(--pri\)/.test(on[1]) && /color:var\(--onpri\)/.test(on[1]), 'active section tab uses the primary fill');
  const stb = /\n\.subtabs \.stb\{([^}]*)\}/.exec(css)[1];
  assert.ok(/min-height:44px/.test(stb) && /border-radius:999px/.test(stb) && /border:0/.test(stb) && /background:transparent/.test(stb), 'quiet inactive pill, 44px, no border');
  assert.ok(/\.subtabs \.stb\.on\{background:#F3EAD9;color:#5C1A22/.test(css), 'dark theme: cream pill with dark text');
  const seg = /:root \.seg\.seg2\.seg2 \.btn\.btn\{([^}]*)\}/.exec(css)[1];
  assert.ok(/min-height:28px/.test(seg) && !/--pri/.test(seg), 'sub-level segments are small (34px visual) and not primary');
  assert.ok(/\.btn\.btn::after\{[^}]*top:-8px;bottom:-8px/.test(css), '44px hit area');
  assert.ok(src.includes('<div class="seg seg2" role="tablist" aria-label="Progress and records">'), 'Gym Progress uses the quiet segmented control');
  assert.ok(!/class="subtabs"[^`]*Progress and records/.test(src));
  assert.ok(/<div class="seg seg2">\$\{\[\['1m','1 month'\]/.test(src) && src.includes('<button class="btn ${wrng==k?\'on\':\'\'}" data-a="wrng"'), 'range chips use the quiet segmented style');
  assert.ok(/\.wkw\{[^}]*mask-image:linear-gradient\(to right,var\(--ink\) calc\(100% - 28px\),transparent\)/.test(css), 'diary strip fades at the right edge');
  const wv = src.slice(src.indexOf('weightView(){'), src.indexOf('bodyView(){'));
  assert.ok(!/\\u25B2|\\u25BC/.test(wv) && wv.includes("ic('arrow-up','ib')") && wv.includes("ic('arrow-down','ib')"));
  assert.ok(src.includes("'arrow-down':'<path") && src.includes("'arrow-up':'<path"));
  assert.ok(src.includes(".goal-done h3::after{content:none}") && src.includes("<h3>${ic('circle-check')}Done today</h3>"));
});

t('fake-DOM render of fsCard (collapsed and expanded, en and es) and todoPendCard', () => {
  for (const lang of ['en', 'es']) for (const open of [false, true]) {
    const S = { done: 1, mods: { health: true, finance: false, planner: false }, fs: { steps: ['meal', 'weight', 'routine'], dismissed: false, done: false, seen: '2026-01-01' }, log: {}, wt: {}, gym: {} };
    const env = { S, LANG: lang, fsOpen: open, modOn: () => true, modsFirst: () => 'health', today: () => '2026-01-02', save() {}, fsInit: () => false, fsVis: () => ['meal', 'weight', 'routine'], fsDone: () => false, ic: (n) => `<i data-i="${n}"></i>`, FS_ROW: { meal: ['meal', 'Log your first meal'], weight: ['scale', 'Log your weight'], routine: ['dumbbell', 'Set up your workout routine'] } };
    const html = new Function(...Object.keys(env), fnSrc('fsCard') + '\nreturn fsCard("health")')(...Object.values(env));
    assert.ok(html.includes('0/3') && html.includes('class="card fs ' + (open ? 'open' : 'shut') + '"'), lang + ' ' + open);
    assert.ok(html.includes(open ? 'data-i="chevron-up"' : 'data-i="chevron-down"'));
    assert.ok(html.includes(lang == 'es' ? (open ? 'Contraer primeros pasos' : 'Expandir primeros pasos') : (open ? 'Collapse getting started' : 'Expand getting started')));
    assert.equal(html.includes(' hidden>') || html.includes(' hidden '), !open);
  }
  const env = { S: { _remAsk: null }, LANG: 'es', today: () => 'T', remRows: () => [{ k: 'w', ic: 'scale', lb: 'Daily weigh-in' }, { k: 'p', ic: 'bank', lb: 'Scheduled payments', detail: 'Rent' }], remNow: () => 480, stinfo: () => ({ n: 0 }), STEP_MIN: 8000, mdue: () => false, remPayCtx: () => [], REM_LB: {}, modsRemOk: () => true, ic: n => `<i data-i="${n}"></i>`, esc: x => x };
  const html = new Function(...Object.keys(env), fnSrc('todoPendCard') + '\nreturn todoPendCard("T")')(...Object.values(env));
  assert.ok(html.includes('>Hecho</button>') && html.includes('data-a="remno"') && (html.match(/class="li pend-row"/g) || []).length == 2);
});
console.log(n + ' passed');
