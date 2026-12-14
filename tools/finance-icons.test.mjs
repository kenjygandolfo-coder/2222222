/* Dev-only test: Finanzas 5a (accounts, transactions, reconcile, rules, category manager) use ic(name) line icons, no emoji or glyph escapes, no hex, no 700 weights.
   Run: node tools/finance-icons.test.mjs */
import assert from 'node:assert/strict';
import fs from 'node:fs';
const src = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const EMOJI = /[\u2190-\u21ff\u2300-\u23ff\u24b6-\u24ff\u25a0-\u25ff\u2600-\u27bf\u2b00-\u2bff\ufe0f\u{1F000}-\u{1FFFF}]|\\u\{1F[0-9A-Fa-f]{3}\}|\\u(?:2715|21c4|25b8|25be|2039|203a|2699|25a0|2191|2193|25cb|25cf|2705|26a0|2b1c)|\\ud[89ab][0-9a-f]{2}|\\ud[c-f][0-9a-f]{2}/iu;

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
const names = ['finRow', 'finGroup', 'finView', 'finCardBox', 'finDebtRow', 'finDebtsCard', 'finDot', 'finTxRow', 'finTxList', 'finTxView', 'finRcDot', 'finRcHtml',
  'finRlRow', 'finRlView', 'finRlSuggest', 'finRlHtml', 'finMgList', 'finMgEd', 'finMgHtml', 'finHtml', 'finTxHtml', 'finImHtml', 'finScHtml', 'finDbHtml', 'finDdHtml', 'srHtmlX', 'srHtmlD', 'srHtml', 'srErr'];
const parts = Object.fromEntries(names.map(n => [n, fn(n)]));
const strict = ['finRow', 'finGroup', 'finView', 'finCardBox', 'finDebtRow', 'finDebtsCard', 'finDot', 'finTxRow', 'finTxList', 'finRcDot', 'finRcHtml', 'finRlRow', 'finRlSuggest', 'finMgList', 'finMgHtml'];

/* no emoji, glyph escapes, hex colours or 700 weights in the 5a surfaces */
for (const n of strict) {
  const code = parts[n], m = code.match(EMOJI);
  assert.equal(m, null, n + ' still contains an emoji or glyph: ' + (m && m[0]));
  assert.ok(!/#[0-9a-fA-F]{3,8}\b/.test(code), n + ' has a hex colour');
  assert.ok(!/font-weight:\s*700/.test(code), n + ' has font-weight:700');
}
/* every close button is an icon, in all finance dialogs */
for (const n of ['finHtml', 'finTxHtml', 'finRcHtml', 'finImHtml', 'finScHtml', 'finDbHtml', 'finDdHtml', 'finRlHtml', 'finMgHtml', 'srHtmlX', 'srHtmlD', 'srHtml']) {
  const code = n == 'finRlHtml' ? parts[n] : parts[n];
  assert.ok(!code.includes('\\u2715') && !code.includes('\u2715'), n + ' has a glyph close');
}
for (const n of ['finHtml', 'finTxHtml', 'finRcHtml', 'finImHtml', 'finScHtml', 'finDbHtml', 'finDdHtml', 'finMgHtml', 'srHtmlX', 'srHtmlD', 'srHtml']) {
  assert.ok(/class="gx" data-a="(finx|srx)" aria-label="Close"[^>]*>\$\{ic\('x','ib'\)\}<\/button>/.test(parts[n]), n + ' close uses ic(x)');
}
assert.ok(parts.finRlHtml.includes("ic('x','ib')") || /finx|gx/.test(parts.finRlHtml), 'finRlHtml has a close');

/* icons exist in ICN */
const icn = src.slice(src.indexOf('const ICN={'), src.indexOf('function ic(n,c)'));
const have = new Set([...icn.matchAll(/^'?([\w-]+)'?:'/gm)].map(x => x[1]));
for (const k of ['lock', 'circle-check', 'circle', 'swap', 'chevron-up', 'chevron-down', 'plus', 'list', 'bank', 'handshake', 'card', 'alert', 'x']) assert.ok(have.has(k), 'ICN missing ' + k);
assert.ok(/^lock:'<rect[^\n]*<path d="M7 11V7a5 5 0 0 1 10 0v4"\/>',$/m.test(icn), 'lock icon is one line');
assert.ok(/^'circle-check':'<circle[^\n]*<path d="m9 12 2 2 4-4"\/>',$/m.test(icn), 'circle-check icon is one line');
for (const [n, code] of Object.entries(parts)) {
  for (const m of code.matchAll(/\b(?:ic|dicS)\(([^)]*)\)/g)) for (const q of m[1].matchAll(/'([\w-]+)'/g)) if (q[1] != 'ib' && q[1] != 'ok') assert.ok(have.has(q[1]), n + ': missing icon ' + q[1]);
}
const uses = [['finRow', 'chevron-up'], ['finRow', 'chevron-down'], ['finTxRow', 'swap'], ['finRcHtml', 'swap'], ['finDot', 'lock'], ['finDot', 'circle-check'], ['finDot', 'circle'], ['finRcDot', 'circle-check'], ['finRcDot', 'circle'],
  ['finRlRow', 'chevron-up'], ['finRlRow', 'chevron-down'], ['finMgList', 'chevron-up'], ['finMgList', 'chevron-down'], ['finMgList', 'plus'], ['finDebtRow', 'bank'], ['finDebtRow', 'handshake'], ['finDdHtml', 'bank'], ['finDdHtml', 'handshake']];
for (const [n, k] of uses) assert.ok(parts[n].includes("'" + k + "'"), n + ' uses the ' + k + ' icon');
assert.ok((parts.finMgList.match(/ic\('plus'\)/g) || []).length == 2, 'both manager add buttons use the plus icon');
assert.ok(/data-a="fincats">\$\{ic\('list'\)\}Categories<\/button>/.test(src), 'Categories button uses the list icon');

/* data-a and aria-label kept */
for (const [n, a] of [['finDot', 'txst'], ['finRcDot', 'rcst']]) assert.ok(parts[n].includes('data-a="' + a + '"') && parts[n].includes('aria-label='), n + ' keeps data-a and aria-label');
for (const a of ['finup', 'findn']) assert.ok(parts.finRow.includes('data-a="' + a + '"'), 'finRow keeps ' + a);
assert.ok(parts.finRow.includes('aria-label="Move up"') && parts.finRow.includes('aria-label="Move down"'), 'finRow chevrons keep aria-labels');
assert.ok(parts.finRlRow.includes("'Move up'") && parts.finRlRow.includes("'Move down'"), 'finRlRow chevrons keep aria-labels');
assert.ok(parts.finMgList.includes('aria-label="Move up"') && parts.finMgList.includes('aria-label="Move down"'), 'finMgList chevrons keep aria-labels');

/* card box uses theme tokens, overflow is not bold */
for (const t of ['--ok-fg', '--warn-fg', '--err-fg']) assert.ok(parts.finCardBox.includes('var(' + t + ')'), 'finCardBox uses ' + t);
/* inflow is neutral */
assert.ok(!/Inflow[\s\S]{0,60}color:var\(--ok-fg\)/.test(parts.finTxList), 'Inflow header is not green');

/* errors: every role="alert" in the 5a dialogs is a .note err or warn with an alert icon */
for (const n of ['finHtml', 'finTxHtml', 'finRcHtml', 'finImHtml', 'finScHtml', 'finDbHtml', 'finDdHtml', 'finRlHtml', 'finMgList', 'finMgEd', 'srErr']) {
  for (const m of parts[n].matchAll(/<div class="([^"]*)" role="alert"/g)) assert.ok(/^note (err|warn)$/.test(m[1]), n + ' alert is not note err/warn: ' + m[1]);
  assert.ok(!/class="note" role="alert"/.test(parts[n]), n + ' has a plain note alert');
}
for (const n of ['finHtml', 'finTxHtml', 'finRcHtml', 'finImHtml', 'finScHtml', 'finDbHtml', 'finDdHtml', 'finRlHtml', 'finMgList', 'finMgEd']) {
  for (const m of parts[n].matchAll(/role="alert"[^>]*>(<span class="sxt">)?(\$\{ic\('alert'\)\})?/g)) assert.ok(m[1] && m[2], n + ' alert note lacks the alert icon');
}
assert.ok(/\.note>\.sxt \.ic\{color:currentColor\}/.test(src), 'alert icon takes the note colour');

/* rlsaveapply text is rewritten by finRlLive: no icon inside */
{
  const i = parts.finRlHtml.indexOf('data-a="rlsaveapply"'); assert.ok(i >= 0, 'rlsaveapply exists');
  const b = parts.finRlHtml.slice(i, parts.finRlHtml.indexOf('</button>', i));
  assert.ok(!b.includes('ic('), 'rlsaveapply has no ic()');
}
assert.ok(parts.finRlRow.includes('data-a="rltog"') && /class="chip /.test(parts.finRlRow), 'rltog stays a chip');

/* wrapper, tokens and classes */
assert.ok(src.includes("body=subRow(info.subs,sub)+'<div class=\"fin\">'+") && src.includes("finView())+'</div>'}"), 'finance body is wrapped in .fin');
assert.ok(/\.fin b,#finroot b\{font-weight:600\}/.test(src), '.fin b is 600');
assert.ok(/\.fin,#finroot\{--div:color-mix\(in srgb,var\(--ink\) 10%,transparent\)\}/.test(src), '--div token (light)');
assert.equal((src.match(/--div:color-mix\(in srgb,var\(--ink\) 14%,transparent\)/g) || []).length, 2, '--div dark pair is identical in both selectors');
assert.ok(/:is\(\.fin,#finroot\) :is\(\.li,\.fbr,\.fbg,\.fbx\)\{border-bottom-color:var\(--div\)\}/.test(src), 'row dividers use --div');
assert.ok(/#finroot input\[inputmode=decimal\]\{font-variant-numeric:tabular-nums\}/.test(src), 'amount inputs use tabular figures');
assert.ok(/\.fc\{margin-bottom:12px\}/.test(src) && /\.fdot\{flex:none;width:40px;height:44px;/.test(src), '.fc and .fdot rules');
assert.ok(/\.fbb\{[^}]*padding:8px 0;[^}]*min-height:32px/.test(src), '.fbb pads 8px and keeps min-height 32px');
for (const n of ['finRow', 'finDebtRow', 'finRlRow', 'finRlSuggest', 'finMgList']) assert.ok(!parts[n].includes('gap:6px'), n + ' still has gap:6px');
for (const n of ['finGroup', 'finView', 'finTxList', 'finTxView', 'finDebtsCard', 'finRlView']) assert.ok(!parts[n].includes('class="card" style="margin-bottom:12px"'), n + ' uses .fc');

/* copy */
const D0 = src.indexOf('const D={');
const dict = src.slice(D0, src.indexOf('function ts(', D0));
for (const k of ['⚙ Categories', '+ Add group', '+ Add category']) assert.ok(!dict.includes('"' + k + '"'), 'orphan key ' + k);
for (const k of ['Categories', 'Add group', 'Add category']) assert.ok(new RegExp('"' + k + '"\\s*:\\s*"').test(dict), 'missing key ' + k);
assert.ok(src.includes("[/^Transfer: (.*)$/,'Transferencia: $1']"), 'transfer regex has no glyph');
console.log('finance-icons ok');
