/* Dev-only test: the Gym screen uses ic(name) line icons, no emoji, one flat strength chart with an exercise selector.
   Run: node tools/gym-icons.test.mjs */
import assert from 'node:assert/strict';
import fs from 'node:fs';
const src = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const EMOJI = /[\u2190-\u21ff\u2300-\u23ff\u24b6-\u24ff\u25a0-\u25ff\u2600-\u27bf\u2b00-\u2bff\ufe0f\u{1F000}-\u{1FFFF}]|\\u\{1F[0-9A-Fa-f]{3}\}|\\u(?:2705|26a0|2b1c)/iu;
const ALLOWED = /[\u2713]|\\u2713/g; /* the check mark is the only plain glyph left */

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
function line(name) { /* one-line const arrow helpers */
  const i = src.indexOf('\nconst ' + name + '=');
  assert.ok(i >= 0, 'const not found: ' + name);
  return src.slice(i + 1, src.indexOf('\n', i + 1));
}
const parts = {
  gsetup: fn('gsetup'), myoLogBox: fn('myoLogBox'), gprCard: fn('gprCard'), gchart1: fn('gchart1'), gcharts: fn('gcharts'),
  gsvg: fn('gsvg'), galhtml: fn('galhtml'), gvolCard: fn('gvolCard'), grecCard: fn('grecCard'), gMuscleSummary: fn('gMuscleSummary'),
  gequipCard: fn('gequipCard'), gaddSearch: fn('gaddSearch'), gcalcView: fn('gcalcView'), gcalView: fn('gcalView'), gwcal: fn('gwcal'),
  gviewImpl: fn('gviewImpl'), rtDraw: fn('rtDraw'),
  gpcBtn: line('gpcBtn'), gprBadge: line('gprBadge'), gPRTxt: line('gPRTxt'),
};

for (const [n, code] of Object.entries(parts)) {
  const m = code.replace(ALLOWED, '').match(EMOJI);
  assert.equal(m, null, n + ' still contains an emoji: ' + (m && m[0]));
  assert.ok(!code.includes('<linearGradient'), n + ' has a gradient');
  assert.ok(!/font-weight:\s*700/.test(code), n + ' has font-weight:700');
  assert.ok(!/[\u25cf\u25cb]/.test(code), n + ' has a bullet or circle state glyph');
  assert.ok(!code.includes('\u2192'), n + ' has an arrow glyph');
}
/* static #rt close button: the glyph fallback is gone, the icon comes from data-icx */
assert.ok(/data-a="rtx" aria-label="Stop timer" data-icx="x"><\/button>/.test(src), 'rest timer close has no glyph fallback');

/* SVG text is at least 11px and uses the shared classes */
for (const m of parts.gsvg.matchAll(/font-size="(\d+(?:\.\d+)?)"/g)) assert.ok(+m[1] >= 11, 'gsvg text below 11px');
assert.ok(parts.gsvg.includes('class="ax"') && parts.gsvg.includes('class="gl"'), 'gsvg uses .ax and .gl');
assert.ok(parts.gsvg.includes('viewBox="0 0 ${W} ${Ht}"') && /W=288,Ht=160,L=40,R=12,T=12,B=28/.test(parts.gsvg), 'gsvg geometry');
assert.ok(!parts.gsvg.includes('<polygon') && !parts.gsvg.includes('<defs'), 'gsvg has no area fill');
assert.ok(/r="\$\{i==pr\?5:3\}"/.test(parts.gsvg) && parts.gsvg.includes("'var(--olv-t)'"), 'PR dot is r=5 in --olv-t');
assert.ok(parts.gsvg.includes(' to ${x.v} kg') && !parts.gsvg.includes('\u2192'), 'tooltip says "to"');
assert.ok(/\.ax,\.axv\{font:500 11px Montserrat/.test(src), '.ax/.axv are 500 11px');

/* ICN: every icon referenced by ic('...') exists, and the 8 new gym icons are there */
const icn = src.slice(src.indexOf('const ICN={'), src.indexOf('function ic(n,c)'));
const have = new Set([...icn.matchAll(/^'?([\w-]+)'?:'/gm)].map(x => x[1]));
for (const [n, code] of Object.entries(parts)) {
  for (const m of code.matchAll(/\bic\(([^)]*)\)/g)) {
    for (const q of m[1].matchAll(/'([\w-]+)'/g)) if (q[1] != 'ib') assert.ok(have.has(q[1]), n + ': missing icon ' + q[1]);
  }
}
for (const k of ['dumbbell', 'trophy', 'battery', 'chart', 'copy', 'timer', 'grip', 'chevron-up']) assert.ok(have.has(k), 'missing icon ' + k);
for (const [n, k] of [['gsetup', 'dumbbell'], ['gprCard', 'trophy'], ['gprBadge', 'trophy'], ['gcharts', 'trend'], ['gvolCard', 'trend'], ['grecCard', 'battery'], ['gMuscleSummary', 'chart'],
  ['gequipCard', 'list'], ['gequipCard', 'copy'], ['gequipCard', 'grip'], ['gequipCard', 'chevron-up'], ['gequipCard', 'chevron-down'], ['gviewImpl', 'timer'], ['gviewImpl', 'pencil'],
  ['gviewImpl', 'plan'], ['gviewImpl', 'calc'], ['gviewImpl', 'info'], ['gcalView', 'chevron-left'], ['gcalcView', 'chevron-left'], ['galhtml', 'battery'], ['galhtml', 'alert'], ['gpcBtn', 'calc'], ['myoLogBox', 'dumbbell']]) {
  const code = parts[n] == null ? '' : (parts[n].includes("ic('" + k + "'") ? parts[n] : '');
  assert.ok(code, n + ' uses the ' + k + ' icon');
}
assert.ok(!parts.gPRTxt.includes('ic('), 'PR text (toast) has no svg');
assert.ok(parts.gPRTxt.includes("'New PR: '"), 'PR text starts with New PR');
assert.ok(parts.galhtml.includes("' to '"), 'galhtml joins values with "to"');
assert.ok(parts.gequipCard.includes('aria-label="Move up"') && parts.gequipCard.includes('aria-label="Move down"') && parts.gequipCard.includes('data-a="gmv"'), 'reorder buttons keep aria-label and data-a');

/* charts: one main chart with an exercise selector, view-state only */
assert.ok(parts.gcharts.includes('data-a="gchs"') && parts.gcharts.includes('gchSel') && parts.gcharts.includes('class="chips'), 'exercise selector chips');
assert.ok(parts.gcharts.includes('gchart1(sel)') && !/\.map\(\(?x,i\)?=>gchart1/.test(parts.gcharts), 'one chart, not one per exercise');
assert.ok(parts.gcharts.includes('data-a="gstim"'), 'stimulus lifts stay behind the toggle');
assert.ok(!parts.gchart1.includes('gcc') && !parts.gchart1.includes('class="card'), 'main chart is not a nested card');
const gchs = src.split('\n').find(l => l.startsWith("if(a=='gchs')"));
assert.ok(gchs && !/histPush|navPush|go\(/.test(gchs), 'gchs handler does not push history');
assert.ok(/let gstimOpen=false,gchSel=null;/.test(src), 'gchSel is view state');

/* weekly volume bars are all one colour, the state lives in the pill */
assert.ok(!parts.gvolCard.includes('${fc}') && parts.gvolCard.includes('<span class="hst ${s.cls}">'), 'bars have no state class, the pill carries it');
assert.ok(!/\.gvr \.bar i\.[wr]\{/.test(src), 'no amber or red bar fills');
const hstr = src.split('\n').find(l => l.startsWith('.hst.r{'));
assert.ok(hstr && !hstr.includes('box-shadow'), '.hst.r uses a border instead of an inset shadow');

/* the muscle summary heading is still found by gSummaryRefresh */
assert.ok(/weekly sets per muscle/i.test(parts.gMuscleSummary.replace(/<[^>]+>|\$\{[^}]*\}/g, '')), 'summary heading text is intact');

/* dictionary: emoji keys of the strings this block touched are gone */
const D0 = src.indexOf('const D={');
assert.ok(D0 > 0);
const dict = src.slice(D0, src.indexOf('function ts(', D0));
for (const k of ['📈 Strength progress', '🏋 How do you train?', '🧮 1RM calculator', '🏋 Log maxes', '🔧 Your sessions', '📋 Copy', '📊 Weekly sets per muscle', '📒 Recent workouts', '📘 Method guide', '🏆 Records',
  '📈 Weekly volume', '🔋 Recovery', '✎ Muscle', '● Progress', '○ Stimulus', '● Approach sets on', '○ Add approach sets', '‹ Back to plan', '⏱ Myo 0:20', '🔄 Deload week', '⚠ Possible recovery issue', '👀 Strength is stalling']) {
  assert.ok(!dict.includes('"' + k + '"'), 'orphan key ' + k);
}
for (const k of ['Strength progress', 'Records', 'Weekly sets per muscle', 'Recent workouts', 'Method guide', 'Your sessions', 'Back to plan', 'Deload week', 'Possible recovery issue', 'Strength is stalling', 'Log maxes', '1RM calculator', 'Muscle', 'Approach sets on', 'Add approach sets']) {
  assert.ok(new RegExp('"' + k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '"\\s*:\\s*"').test(dict), 'missing translation key ' + k);
}
for (const re of ['^🏆 New PR', '^📅 Workout calendar', '^🧮 Plate calculator', '^⏱ Rest', '^📝 Log workout']) assert.ok(!dict.includes(re), 'emoji regex left: ' + re);
for (const re of ['^New PR: (.+)$', '^Workout calendar$', '^Plate calculator$', '^Log workout: (.+)$']) assert.ok(dict.includes(re), 'missing regex ' + re);
console.log('gym-icons ok');
