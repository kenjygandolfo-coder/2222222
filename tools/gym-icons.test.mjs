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
assert.ok(dict.includes('^([\\d.]+) to ([\\d.]+) kg$'), 'ES regex for the "A to B kg" range in galhtml');
for (const re of ['^New PR: (.+)$', '^Workout calendar$', '^Plate calculator$', '^Log workout: (.+)$']) assert.ok(dict.includes(re), 'missing regex ' + re);
/* pass 3-5: figures, data entry, calendar and lists */
const css = rule => { const l = src.split('\n').find(x => x.includes(rule)); assert.ok(l, 'css rule not found: ' + rule); return l.slice(l.indexOf(rule)); };
const gstCss = css('.gst{display:grid');
assert.ok(/\.gst>div\{[^}]*border-radius:12px;padding:16px;text-align:left/.test(gstCss), '.gst tiles: 12px radius, 16px padding, left aligned');
assert.ok(/\.gst b\{[^}]*Cormorant Garamond[^}]*600 28px|\.gst b\{[^}]*font:600 28px[^}]*Cormorant Garamond/.test(gstCss) && /\.gst b\{[^}]*color:var\(--olv-t\)/.test(gstCss), '.gst b is serif 600 28px in --olv-t');
assert.ok(gstCss.includes('@media(min-width:480px){.gst{grid-template-columns:repeat(4,minmax(0,1fr))}.gst>.gstw{grid-column:span 2}'), 'Volume tile spans 2 columns from 480px');
assert.ok(parts.gviewImpl.includes('class="gstw"') && parts.gviewImpl.includes('Volume (${GUNIT()})') && parts.gviewImpl.includes('gprD(lw)'), 'stat tiles use GUNIT and gprD');
assert.ok(parts.gviewImpl.includes('${gprD(w.d)} \u00b7') && /volume \$\{Math\.round\(v\)[^}]*\} \$\{GUNIT\(\)\}/.test(parts.gviewImpl), 'recent workouts: short date and unit label');
assert.ok(!/style="font-size:15px"/.test(parts.gchart1) && parts.gchart1.includes('class="mut gun"') && !/ kg</.test(parts.gchart1), 'gchart1 unit uses a class and GUNIT');
for (const n of ['gchart1', 'gviewImpl']) assert.ok(!/ kg<\/|\(kg\)/.test(parts[n]), n + ' hardcodes kg in the markup');
/* entry fields: classes, no inline padding, decimal/numeric keyboards, ids untouched */
for (const id of ['lw', 'ww']) assert.ok(new RegExp('id="' + id + '\\$\\{j\\}_\\$\\{k\\}" class="gin" type="number" step="0.25" inputmode="decimal"').test(parts.gviewImpl), id + ' weight input');
for (const id of ['lr', 'wr']) assert.ok(new RegExp('id="' + id + '\\$\\{j\\}_\\$\\{k\\}" class="gin" type="number" inputmode="numeric"').test(parts.gviewImpl), id + ' reps input');
assert.ok(!/style="padding:8px/.test(parts.gviewImpl) && parts.gviewImpl.includes('class="gset w"') && parts.gviewImpl.includes('class="gset"') && parts.gviewImpl.includes('class="mut gsl"'), 'set cells use classes');
assert.ok(/input\[style\*="padding"\],input\.gin\{min-height:44px\}/.test(src) && /input\[style\*="padding"\],input\.gin\{min-height:40px\}/.test(src), '.gin keeps the touch target');
assert.ok(/\.gset\{min-width:70px\}\.gset\.w\{min-width:64px\}/.test(src), '.gset widths');
assert.ok(parts.gviewImpl.includes('<span class="skpill ok">${ic(\'check\',\'ib\')} Saved</span>') && /"Saved":"/.test(src), 'Saved badge in markup and in the dictionary');
assert.ok(!src.includes("content:' \u2713 Saved'") && !src.includes("content:' ✓ Saved'"), 'no CSS-generated Saved badge');
const glx = css('.glx{border-radius');
assert.ok(glx.includes('.glx{border-radius:12px') && /\.glx\.done\{background:color-mix\(in srgb,var\(--olv-t\) 14%,var\(--card\)\);border:1px solid color-mix\(in srgb,var\(--olv-t\) 40%,transparent\);box-shadow:none;padding:12px 16px\}/.test(glx), '.glx and .glx.done');
assert.ok(!/font:700|font-weight:700/.test(glx), 'no 700 in the Gym log CSS block');
assert.ok(/\.skpill\{[^}]*font:500 11px/.test(glx) && /\.glx\.done \.mt\{font-weight:600\}/.test(glx), 'skpill 500, done title 600');
assert.ok(/\.glgm \.gx\{[^}]*box-shadow:none;border:1px solid color-mix\(in srgb,var\(--ink\) 8%,transparent\)/.test(src), 'modal close has a hairline, no shadow');
assert.ok(/\.rt\{[^}]*border-radius:16px/.test(src) && /\.rt \.rb\{[^}]*border-radius:12px/.test(src), 'rest timer radii 16 and 12');
assert.ok(/\.chip:disabled\{opacity:\.4\}/.test(src) && !/disabled style=/.test(parts.gequipCard), 'locked INC chips use .chip:disabled, no double style');
/* calendar and lists */
assert.ok(/\.gcd\{[^}]*border-radius:8px/.test(src) && /\.gcd\.sel\{outline:2px solid var\(--olv-t\);outline-offset:-2px\}/.test(src), '.gcd radius 8 and 2px inset selection');
assert.ok(/\.dpw\{font:500 11px/.test(src), '.dpw weight 500');
assert.ok(/\.gvx\{[^}]*border-top:1px solid/.test(src) && !/\.gvx\{[^}]*dashed/.test(src), '.gvx solid hairline');
assert.ok(!/\.gtag\.p/.test(src), 'dead .gtag.p rules are gone');
assert.ok(/\.gprb\{[^}]*padding:8px 12px/.test(src) && /\.gvp\{[^}]*padding:4px 8px/.test(src), 'off-scale paddings moved to the 4/8/12/16 scale');
assert.ok(!/padding:10px/.test(parts.gMuscleSummary + parts.gvolCard), 'no 10px paddings in the volume and muscle cards');
assert.ok((parts.gequipCard.match(/style="/g) || []).length <= 12, 'gequipCard inline styles reduced (was ~40)');
/* Gym CSS rules carry no 700 weights */
for (const m of src.matchAll(/(\.(?:gst|gset|gin|gsl|gcd|gvx|gprb|gvp|glx|skpill|gcm|gvw|gvr)\b[^{]*)\{([^}]*)\}/g)) assert.ok(!/font(?:-weight)?:[^;]*\b700\b/.test(m[2]), 'gym rule with 700: ' + m[1]);
console.log('gym-icons ok');

/* i18n: gym dictionary keys carry no emoji, and the retired orphan entries are gone */
for (const k of ['Auto-start rest', 'Heavy 3:30', 'Isolation 2:00', 'Equipment & progression per lift', 'Main structure: Upper / Lower, 4 days a week', 'On target']) {
  assert.ok(!new RegExp('"[^"\\w]+ ?' + k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '":').test(src), 'orphan emoji key left: ' + k);
}
assert.ok(!/"[^"]*\u{1F3CB}[^"]*":"/u.test(src), 'no emoji gym keys in the dictionary');
/* no em dash in the copy of the gym setup and equipment cards */
for (const n of ['gsetup', 'gequipCard']) {
  const c = parts[n].split('\n').filter(l => !/^\s*\/\*|^\s*\*|^\s*\/\//.test(l)).join('\n');
  assert.ok(!c.includes('\u2014'), n + ' has an em dash in its copy');
}
