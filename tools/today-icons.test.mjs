/* Dev-only test: the Today screen and the components it renders/opens use ic(name) line icons, no emoji.
   Run: node tools/today-icons.test.mjs */
import assert from 'node:assert/strict';
import fs from 'node:fs';
const src = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const EMOJI = /[\u2190-\u21ff\u2300-\u23ff\u25a0-\u25ff\u2600-\u27bf\u2b00-\u2bff\ufe0f\u{1F000}-\u{1FFFF}]|\\u\{1F[0-9A-Fa-f]{3}\}|\\u(?:2705|26a0|2b1c)/iu;
const ALLOWED = /[\u2713\u2715\u2039\u203a\u22ef]|\\u(?:2713|2715|2039|203a|22ef)/g; /* check, close, chevrons, ellipsis are plain glyphs */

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
const t0 = src.indexOf('\ntoday(){const vis=');
const todayView = src.slice(t0, src.indexOf('\nplan(){', t0));
const names = ['habd', 'hab', 'remRows', 'todoPendCard', 'wkfin', 'supCard', 'supList', 'supHtml', 'napHtml', 'lgmHtml',
  'galmini', 'wnext', 'wgauge', 'wcard', 'wremind', 'waterDetail', 'tvSwitches'];
const parts = { 'V.today': todayView };
for (const n of names) parts[n] = fn(n);
for (const [n, code] of Object.entries(parts)) {
  const m = code.replace(ALLOWED, '').match(EMOJI);
  assert.equal(m, null, n + ' still contains an emoji: ' + (m && m[0]));
}

/* ICN: every icon name referenced by ic('...') or listed in rows exists */
const icn = src.slice(src.indexOf('const ICN={'), src.indexOf('function ic(n,c)'));
const have = new Set([...icn.matchAll(/^(\w+):'/gm)].map(x => x[1]));
for (const code of Object.values(parts)) for (const m of code.matchAll(/\bic\('(\w+)'/g)) assert.ok(have.has(m[1]), 'missing icon ' + m[1]);
for (const m of parts.remRows.matchAll(/ic:'(\w+)'/g)) assert.ok(have.has(m[1]), 'missing row icon ' + m[1]);
for (const m of parts.tvSwitches.matchAll(/\['\w+','(\w+)','/g)) assert.ok(have.has(m[1]), 'missing switch icon ' + m[1]);
assert.ok(src.includes("function ic(n,c){return`<span class=\"ic"), 'ic helper');
assert.ok(/stroke-width="1\.5"/.test(src.slice(src.indexOf('function ic(n,c)'), src.indexOf('function ic(n,c)') + 400)));

/* Supplements and Creatine use different icons; Pending today differs from Plan */
const svg = k => (icn.match(new RegExp('^' + k + ":'(.*)',?$", 'm')) || [])[1];
assert.notEqual(svg('sup'), svg('creatine'));
assert.notEqual(svg('pending'), svg('plan'));
assert.ok(parts.supCard.includes("ic('sup')") && parts.hab.includes("ic('creatine')"));
assert.ok(parts.todoPendCard.includes("ic('pending')") && todayView.includes("ic('plan')"));
/* single title with counter */
assert.ok(parts.todoPendCard.includes("'Pending today · '+rows.length"));
console.log('today-icons ok');
