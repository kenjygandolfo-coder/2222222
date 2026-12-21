/* Dev-only test: the Today screen and the components it renders/opens use ic(name) line icons, no emoji.
   Run: node tools/today-icons.test.mjs */
import assert from 'node:assert/strict';
import fs from 'node:fs';
const src = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const EMOJI = /[\u2190-\u21ff\u2300-\u23ff\u25a0-\u25ff\u2600-\u27bf\u2b00-\u2bff\ufe0f\u{1F000}-\u{1FFFF}]|\\u\{1F[0-9A-Fa-f]{3}\}|\\u(?:2705|26a0|2b1c)/iu;
const ALLOWED = /[\u2713]|\\u2713/g; /* the check mark is the only plain glyph left; close, chevrons, undo and theme use ic() */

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
const names = ['habd', 'tdt', 'hab', 'logHtml', 'remRows', 'todoPendCard', 'wkfin', 'supCard', 'supList', 'supBody', 'napBody', 'lgmBody', 'lgmEdit', 'skpBody',
  'galmini', 'wnext', 'wgauge', 'wcard', 'wremind', 'waterDetail', 'tvSwitches'];
const parts = { 'V.today': todayView };
for (const n of names) parts[n] = fn(n);
for (const [n, code] of Object.entries(parts)) {
  const m = code.replace(ALLOWED, '').match(EMOJI);
  assert.equal(m, null, n + ' still contains an emoji: ' + (m && m[0]));
}

/* ICN: every icon name referenced by ic('...') or listed in rows exists */
const icn = src.slice(src.indexOf('const ICN={'), src.indexOf('function ic(n,c)'));
const have = new Set([...icn.matchAll(/^'?([\w-]+)'?:'/gm)].map(x => x[1]));
for (const code of Object.values(parts)) for (const m of code.matchAll(/\bic\('(\w+)'/g)) assert.ok(have.has(m[1]), 'missing icon ' + m[1]);
for (const m of parts.remRows.matchAll(/ic:'(\w+)'/g)) assert.ok(have.has(m[1]), 'missing row icon ' + m[1]);
for (const m of parts.tvSwitches.matchAll(/\['\w+','(\w+)','/g)) assert.ok(have.has(m[1]), 'missing switch icon ' + m[1]);
assert.ok(src.includes("function ic(n,c){return`<span class=\"ic"), 'ic helper');
assert.ok(/stroke-width="1\.5"/.test(src.slice(src.indexOf('function ic(n,c)'), src.indexOf('function ic(n,c)') + 400)));

/* Supplements and Creatine use different icons; Pending today differs from Plan */
const svg = k => (icn.match(new RegExp('^' + k + ":'(.*)',?$", 'm')) || [])[1];
assert.notEqual(svg('sup'), svg('creatine'));
assert.notEqual(svg('pending'), svg('plan'));
/* v151: tiles are built by tdt(key, icon, ...), so the icon names sit in the tdt() calls */
assert.ok(parts.supCard.includes("tdt('sup','sup'") && parts.hab.includes("tdt('steps','steps'") && !parts.hab.includes("tdt('creatine'") && parts.tdt.includes('${ic(ico)}'));
assert.ok(parts.todoPendCard.includes("ic('pending')") && parts.logHtml.includes("ic('search','ib')") && todayView.includes("ic('plus'"));
/* system glyphs are line icons: no bare close/chevron/undo/theme glyph inside buttons */
for (const g of ['\u2715', '\u2039', '\u203a', '\u21b6']) assert.ok(!new RegExp('<button[^>]*>' + g + '</button>').test(src.replace(/<button[^>]*data-icx[^>]*>[^<]*<\/button>/g, '')), 'bare glyph button ' + g);
for (const k of ['x', 'chevron-left', 'chevron-right', 'chevron-down', 'undo', 'sun', 'moon']) assert.ok(have.has(k), 'missing system icon ' + k);
assert.ok(!src.includes('content:"\u2726"'), 'toast has no sparkle');
/* single title with counter */
assert.ok(parts.todoPendCard.includes("'Pending today · '+rows.length"));
console.log('today-icons ok');
