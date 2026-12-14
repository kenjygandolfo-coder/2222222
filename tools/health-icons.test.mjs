/* Dev-only test: the Health screens (Tracking and Stats) use ic(name) line icons, no emoji, flat charts.
   Run: node tools/health-icons.test.mjs */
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
function meth(name, end) {
  const i = src.indexOf('\n' + name + '(){');
  assert.ok(i >= 0, 'method not found: ' + name);
  const j = src.indexOf(end, i + 5);
  assert.ok(j > i, 'end not found: ' + name);
  return src.slice(i + 1, j);
}
const parts = {
  'V.tracking': meth('tracking', '\nweightView(){'),
  'V.weightView': meth('weightView', '\n\nbodyView(){'),
  'V.bodyView': meth('bodyView', '\n\nweekSec(){'),
  'V.weekSec': meth('weekSec', '\n\nstats(){'),
  'V.stats': meth('stats', '\n\ngym(){'),
  rs: fn('rs'), mchart: fn('mchart'), wbars: fn('wbars'), wdon: fn('wdon'), wkcard: fn('wkcard'),
  trkp: fn('trkp'), wchart: line('wchart'), cgrid: line('cgrid'), meter: line('meter'), dpk: line('fmtD').slice(0, 2000),
};
const svgs = ['wchart', 'cgrid', 'mchart', 'wbars', 'wdon'];

for (const [n, code] of Object.entries(parts)) {
  const m = code.replace(ALLOWED, '').match(EMOJI);
  assert.equal(m, null, n + ' still contains an emoji: ' + (m && m[0]));
  assert.ok(!code.includes('<linearGradient'), n + ' has a gradient');
  assert.ok(!/font-weight:\s*700/.test(code), n + ' has font-weight:700');
  assert.ok(!/style="[^"]*margin/.test(code), n + ' has an inline margin style');
  assert.ok(!/margin:0 0\b|padding:0 0\b/.test(code), n + ' has a redundant 0 0 shorthand');
}
for (const n of svgs) {
  for (const m of parts[n].matchAll(/font:[^;"'`]*?(\d+(?:\.\d+)?)px/g)) assert.ok(+m[1] >= 11, n + ' has SVG text below 11px: ' + m[0]);
  assert.ok(!/font:[^;"']*\b(600|700)\b/.test(parts[n]), n + ' has SVG font weight above 500');
}
/* the shared SVG text classes are 11px/500 */
assert.ok(/\.ax,\.axv\{font:500 12px Montserrat/.test(src), '.ax/.axv are 500 12px (forma-v167 type scale)');

/* ICN: every icon referenced by ic('...') exists */
const icn = src.slice(src.indexOf('const ICN={'), src.indexOf('function ic(n,c)'));
const have = new Set([...icn.matchAll(/^'?([\w-]+)'?:'/gm)].map(x => x[1]));
for (const [n, code] of Object.entries(parts)) for (const m of code.matchAll(/\bic\(\s*(?:'(\w+)'|q\.ok\?'(\w+)':q\.lv==2\?'(\w+)':'(\w+)'|w\.ch\[k\]\?'(\w+)':'(\w+)')/g)) {
  for (const k of m.slice(1).filter(Boolean)) assert.ok(have.has(k), n + ': missing icon ' + k);
}
for (const k of ['info', 'minus', 'check', 'circle', 'water', 'plan']) assert.ok(have.has(k), 'missing icon ' + k);
assert.ok(parts.dpk.includes("ic('plan'"), 'date picker uses the plan icon');
assert.ok(src.slice(src.indexOf('function mwHtml()'), src.indexOf('function mwStart(')).includes("ic('info'"), 'measurement tip button uses the info icon');
assert.ok(parts['V.weekSec'].includes("ic('minus'") || parts['V.weekSec'].includes("'minus'"), 'missed days use the minus icon');

/* design decisions */
assert.ok(!/IC\[M\]|Breakfast:'/.test(parts['V.weekSec']), 'meal emoji map removed');
assert.ok(parts.wdon.includes('class="pbar"') && !parts.wdon.includes('<circle'), 'macro split is a stacked bar');
assert.ok(parts['V.weightView'].includes('wchart(pts)') && /<div class="card"><h3>Weekly average<\/h3>/.test(parts['V.weightView']), 'weight chart is its own main card');
assert.ok(parts['V.bodyView'].includes('trkp()') && !parts['V.bodyView'].includes('mchart('), 'one progress chart with an area selector');
assert.ok(!parts.trkp.includes('histPush'), 'area selector is view-state only');
const trka = src.split('\n').find(l => l.startsWith("if(a=='trka')"));
assert.ok(trka && !/histPush|navPush|go\(/.test(trka), 'trka handler does not push history');
assert.ok(parts.rs.includes("'Current streak'") && parts.rs.includes("'sig'"), 'current streak tile is the signature');
assert.ok(/\.tiles\{[^}]*grid-auto-flow:dense/.test(src), 'tiles use dense flow');

/* dictionary: emoji keys are gone and the new keys are translated */
const D0 = src.indexOf('const D={');
assert.ok(D0 > 0);
const dict = src.slice(D0, src.indexOf('function ts(', D0));
for (const k of ['Weight', 'Measurements']) assert.ok(!new RegExp('"[^"]*[\\u2190-\\u2bff\\u{1F000}-\\u{1FFFF}]\\ufe0f? ' + k + '"', 'u').test(dict), 'emoji key left for ' + k);
for (const k of ['Log weight', 'Weekly average', 'Entries', 'Totals and averages', 'Weekly goal reached?', 'Calories per day', 'Macro split', 'How each day went', 'Catch-up plan', 'Weekly plan', 'Daily goal heatmap', 'Avg kcal per day', 'Weight change', 'Tap the info button for where to measure.']) {
  assert.ok(dict.includes('"' + k) || dict.includes(k + '":"'), 'missing translation key ' + k);
}
for (const k of ['Log weight', 'Weekly average', 'Entries', 'Totals and averages', 'Weekly goal reached?', 'Calories per day', 'Macro split', 'How each day went', 'Catch-up plan', 'Weekly plan', 'Daily goal heatmap']) {
  assert.ok(dict.includes('"' + k + '":"'), 'no es entry for ' + k);
}
const dwk = [...src.matchAll(/DWK='([^']*)'|DWK=LANG=='es'\?'([^']*)':'([^']*)'/g)];
assert.ok(dwk.length >= 2 && src.includes("'Lun Mar Mié Jue Vie Sáb Dom'") && src.includes("'Mon Tue Wed Thu Fri Sat Sun'"), 'weekday labels use sentence case');
/* no emoji left in the dictionary keys this block removed */
for (const k of ['📊 Calories per day', '🍩 Macro split', '🌟 How each day went', '🧭 Catch-up plan', '🧭 Weekly plan', '🔥 Daily goal heatmap', 'Yes 🎉', 'PROTEIN']) assert.ok(!src.includes('"' + k + '"'), 'orphan key ' + k);
console.log('health-icons ok');
