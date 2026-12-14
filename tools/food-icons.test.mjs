/* Dev-only test: Foods, meal plan and supplements use ic(name) line icons, no emoji, no 700 weights, calm motion.
   Run: node tools/food-icons.test.mjs */
import assert from 'node:assert/strict';
import fs from 'node:fs';
const src = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const EMOJI = /[\u2190-\u21ff\u2300-\u23ff\u24b6-\u24ff\u25a0-\u25ff\u2600-\u27bf\u2b00-\u2bff\ufe0f\u{1F000}-\u{1FFFF}]|\\u\{1F[0-9A-Fa-f]{3}\}|\\u(?:2705|26a0|2b1c)/iu;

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
function line(startsWith) {
  const l = src.split('\n').find(x => x.startsWith(startsWith));
  assert.ok(l, 'line not found: ' + startsWith);
  return l;
}
const parts = {
  lgmHtml: fn('lgmHtml'), skpHtml: fn('skpHtml'), supCard: fn('supCard'), supList: fn('supList'), supHtml: fn('supHtml'),
  mpCard: fn('mpCard'), mppHtml: fn('mppHtml'), mpAutoUi: fn('mpAutoUi'), res: fn('res'),
  meter: line('const meter='), ffm: line('const ffm='), flist: fn('flist'),
};
/* foods() and the Perfil plan card are object methods, grab their lines */
const foodsLine = src.slice(src.indexOf('\nfoods(){'), src.indexOf('\n', src.indexOf('\n<div class="card"><h3>${ic(\'list\')}Your library') + 1));
assert.ok(foodsLine.length > 200, 'foods() found');
parts.foods = foodsLine;
const planFrom = src.indexOf("<h3>${ic('target')}Goal</h3>");
assert.ok(planFrom > 0, 'Goal card has no emoji heading');
parts.planCard = src.slice(planFrom, src.indexOf('${wkcard(day)}', planFrom)); /* Goal card, #res and the Advanced block (minicut) of the My data and goal subscreen */

for (const [n, code] of Object.entries(parts)) {
  const m = code.match(EMOJI);
  assert.equal(m, null, n + ' still contains an emoji or glyph: ' + (m && m[0]));
  assert.ok(!/font-weight:\s*700/.test(code), n + ' has font-weight:700');
  assert.ok(!code.includes('\\u2715') && !code.includes('\\u25B2') && !code.includes('\\u203a') && !code.includes('\\u2039'), n + ' has a glyph icon escape');
}
/* the check mark in "Ate it" is an icon now, not a glyph */
assert.ok(!/\\u2713|\u2713/.test(parts.lgmHtml), 'lgmHtml has no check glyph');
assert.ok(/ateOn\(d,i,e\)\?ic\('check','ib'\):''\}Ate it/.test(parts.lgmHtml) && parts.lgmHtml.includes('aria-pressed="${ateOn(d,i,e)}"') && parts.lgmHtml.includes('data-a="lgma"'), 'Ate it keeps aria-pressed and data-a');

/* icons exist in ICN */
const icn = src.slice(src.indexOf('const ICN={'), src.indexOf('function ic(n,c)'));
const have = new Set([...icn.matchAll(/^'?([\w-]+)'?:'/gm)].map(x => x[1]));
for (const k of ['plus', 'x', 'check', 'alert', 'pencil', 'food', 'list', 'plan', 'chevron-left']) assert.ok(have.has(k), 'ICN missing ' + k);
for (const [n, code] of Object.entries(parts)) {
  for (const m of code.matchAll(/\bic\(([^)]*)\)/g)) for (const q of m[1].matchAll(/'([\w-]+)'/g)) if (q[1] != 'ib' && q[1] != 'ok') assert.ok(have.has(q[1]), n + ': missing icon ' + q[1]);
}
for (const [n, k] of [['lgmHtml', 'x'], ['skpHtml', 'x'], ['supHtml', 'x'], ['supCard', 'plus'], ['mpCard', 'plan'], ['res', 'alert'], ['planCard', 'alert'], ['foods', 'pencil'], ['foods', 'food'], ['foods', 'list'], ['foods', 'chevron-left']]) {
  assert.ok(parts[n].includes("ic('" + k + "'"), n + ' uses the ' + k + ' icon');
}
assert.ok((parts.supCard.match(/ic\('plus'/g) || []).length == 1, 'the supplement add button uses the plus icon (compact tile, v151)');
assert.ok(parts.foods.includes('data-t="today"'), 'back button keeps data-t');

/* minicut and not-for-everyone notes are warning notes */
assert.ok(parts.res.includes('<p class="note warn"') && parts.planCard.includes('<div class="note warn"'), 'minicut notes are .note.warn (the Profile one keeps its first line visible and moves the rest to Learn more since forma-v149)');

/* meter: over state is text colour plus the cap, no triangle */
assert.ok(parts.meter.includes("ov?' ov':''") && !parts.meter.includes('25B2'), 'meter marks over with a class, no triangle');

/* copy */
for (const [n, bad] of [['lgmHtml', 'Add your first meal on the left'], ['flist', 'Use Describe or Create above'], ['ffm', 'Or new category'], ['ffm', '>Kcal<'], ['foods', 'Search by name']]) assert.ok(!parts[n].includes(bad), n + ' still has: ' + bad);
assert.ok(!src.includes('placeholder="Search by name"'), 'search placeholder is gone');
for (const l of ['Calories (kcal)', 'Protein (g)', 'Carbs (g)', 'Fat (g)', 'New category']) assert.ok(parts.ffm.includes('>' + l + '<'), 'ffm label ' + l);
for (const id of ['n', 'b', 'c', 'nc', 'k', 'p', 'ch', 'f']) assert.ok(parts.ffm.includes('id="${x}' + id + '"'), 'ffm keeps id ' + id);

/* inline styles became classes */
for (const n of ['lgmHtml', 'skpHtml']) assert.ok(!parts[n].includes('style="min-height:44px"') && !/style="min-height:44px"/.test(parts[n]), n + ' has inline min-height:44px');
assert.ok(parts.lgmHtml.includes('id="lgq" class="fh44"') && parts.skpHtml.includes('id="skpk" class="fh44"'), 'qty inputs use .fh44');
for (const n of ['mpCard', 'mppHtml']) assert.ok(parts[n].includes('class="mq84"') && !parts[n].includes('width:84px'), n + ' amount input uses .mq84');
assert.ok(/\.mq84\{width:84px;flex:none\}/.test(src) && /\.fh44\{min-height:44px\}/.test(src), '.mq84 and .fh44 rules exist');
assert.ok(parts.mpAutoUi.includes('class="cap dirty" id="mpdirty"') && !/id="mpdirty"[^>]*font-weight/.test(parts.mpAutoUi), '#mpdirty uses .cap.dirty');
assert.ok(parts.res.includes("as.classList.toggle('dirty',d)") && !parts.res.includes('fontWeight'), '#adjs toggles .dirty');
assert.ok(/\.cap\.dirty\{font-weight:500;color:var\(--warn-fg\)\}/.test(src), '.cap.dirty rule');

/* CSS */
const css = rule => { const l = src.split('\n').find(x => x.includes(rule)); assert.ok(l, 'css rule not found: ' + rule); return l.slice(l.indexOf(rule)); };
const fo = css('.fo{display:flex');
assert.ok(!/\.fo\{[^}]*transition:[^}]*padding/.test(fo) && /\.fo\{[^}]*border-radius:8px/.test(fo), '.fo: radius 8, no padding transition');
assert.ok(!/\.fo:hover\{[^}]*padding-left/.test(src), '.fo:hover has no padding-left');
assert.ok(/\.ftog\{[^}]*border-radius:12px/.test(src) && !/\.ftog:hover\{[^}]*box-shadow/.test(src), '.ftog radius 12, no hover shadow');
assert.ok(/\.ftog::after\{[^}]*right:16px;top:50%;width:8px;height:8px/.test(src), '.ftog arrow is 8px at right 16px');
assert.ok(/\.fl\{overflow:auto;border-radius:12px/.test(src) && /\.fl\{max-height:192px\}/.test(src), '.fl radius 12 (forma-v147: 190px loser pruned, 192px wins)');
const mac = css('.mac3>div{border-radius:12px;background:color-mix'); /* forma-v147: the earlier .mac3>div{background:var(--bg)} loser was pruned */
assert.ok(!/transition/.test(mac.split('\n')[0]) && !/\.mac3>div:hover\{box-shadow:var\(--sh\)\}/.test(src), '.mac3 tiles have no hover shadow or transition');
assert.ok(/\.mac3 b\{display:block;font:600 26px/.test(src), '.mac3 b is 600');
assert.ok(/\.phero\{border-radius:12px;position:relative/.test(src) && /\.hero,\.phero\{padding:20px\}/.test(src) && !/\.phero\{[^}]*24\.0px/.test(src), '.phero radius 12, padding 20px (forma-v147: the padding:24px 24px loser was pruned)');
assert.ok(!/\.phero\{[^}]*border-radius:16px/.test(src), 'no .phero radius 16 left');
assert.ok(/\.pbar\{gap:2px;height:12px;padding:0;border-radius:6px;border:0;/.test(src) && /\.pbar i\{border-radius:6px;box-shadow:none\}/.test(src), '.pbar is a flat 12px bar with 2px gaps');
assert.ok(/\.chips>button\.chip\{border-radius:10px\}/.test(src), '.chips>button.chip radius 10');
const ate = css('.li.ate{');
assert.ok(/\.li\.ate\{background:var\(--done-bg\);border:1px solid var\(--done-line\)[^}]*padding:8px 12px/.test(ate), '.li.ate: 14% tint, 1px border, padding 8px 12px');
assert.ok(!src.includes('.li.ate .lgn::after'), 'no CSS-generated check on .lgn');
assert.ok(/\.li \.btn\.ate-on\{[^}]*font-weight:600\}/.test(src), '.ate-on is 600');
assert.ok(/\.glgc \.li,#mpc \.li,#mpp \.li\{padding:12px 0\}/.test(src), 'modal and plan lists use 12px rows');
assert.ok(/\.mtr \.ov\{color:var\(--warn-fg\)/.test(src), 'over meter text uses --warn-fg');

/* dictionary */
const D0 = src.indexOf('const D={');
const dict = src.slice(D0, src.indexOf('function ts(', D0));
for (const k of ['Edit food', 'New food', 'Your library', 'Meal plan', 'Not for everyone.', 'Aggressive minicut.', 'Nothing logged yet', 'No foods match', 'Calories (kcal)', 'Protein (g)', 'Carbs (g)', 'Fat (g)', 'Ate it', 'Goal']) {
  assert.ok(new RegExp('"' + k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '"\\s*:\\s*"').test(dict), 'missing translation key ' + k);
}
for (const k of ['✏ Edit food', '🥑 New food', '📚 Your library', '📋 Meal plan', '🎯 Goal', '🥑 Foods', '⚠ Not for everyone.', '⚠ Aggressive minicut.', '\\u2713 Ate it', '‹ Today', 'Search by name', 'Or new category', 'Protein g', 'Carbs g', 'Fat g', 'Nothing logged yet. Add your first meal on the left.', 'No foods match. Use Describe or Create above.']) {
  assert.ok(!dict.includes('"' + k + '"'), 'orphan key ' + k);
}
/* ts() replaces by substring: no new short key may sit inside a longer untranslated source string */
for (const k of ['Fat (g)', 'Protein (g)', 'Carbs (g)', 'Nothing logged yet', 'No foods match']) {
  const hits = src.split(k).length - 1 - (dict.split(k).length - 1);
  assert.equal(hits, 1, 'key "' + k + '" appears outside the dictionary exactly once');
}
console.log('food-icons ok');
