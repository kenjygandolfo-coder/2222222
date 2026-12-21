/* Dev-only test (forma-v205): semantic status tokens (--st-*, --sc-1..5) are defined with identical values in the three theme blocks
   (:root, @media(prefers-color-scheme:dark) :root:not([data-theme="light"]), :root[data-theme="dark"]), the legacy --ok/--warn/--err
   names stay as aliases, and the supplement circles / bars / mood buttons consume the tokens (never --line for a failed day).
   Run: node tools/status-tokens-winning-css.test.mjs */
import assert from 'node:assert/strict';
import fs from 'node:fs';
const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const css = html.slice(html.indexOf('<style') + 7, html.indexOf('</style>'));
let n = 0;
const t = (name, f) => { try { f() } catch (e) { e.message = name + ': ' + e.message; throw e } n++; console.log('ok - ' + name); };
const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/* body of the block that starts with `head` (balanced braces; the @media head returns the inner rule text) */
function block(head) {
  const i = css.indexOf(head); assert.ok(i >= 0, 'block not found: ' + head);
  let d = 0, j = css.indexOf('{', i);
  for (let k = j; k < css.length; k++) { if (css[k] === '{') d++; else if (css[k] === '}' && --d === 0) return css.slice(j + 1, k); }
  throw new Error('unbalanced ' + head);
}
const light = block(':root{--info:#748796;'), mq = block('@media(prefers-color-scheme:dark){:root:not([data-theme="light"]){--info-fg'), dark = block(':root[data-theme="dark"]{--info-fg');
const decl = (body, name) => { const m = new RegExp('(?:^|[;{])' + esc(name) + ':([^;}]*)').exec(body); return m && m[1]; };
const STATES = ['bad', 'ok', 'warn', 'pend', 'none'];
const NAMES = [...STATES.flatMap(s => ['--st-' + s, '--st-' + s + '-fg', '--st-' + s + '-bg']), ...[1, 2, 3, 4, 5].map(i => '--sc-' + i)];
t('every token is defined in the light, auto-dark and forced-dark blocks', () => {
  for (const nm of NAMES) for (const [lbl, b] of [['light', light], ['auto-dark', mq], ['dark', dark]]) assert.ok(decl(b, nm), nm + ' missing in ' + lbl);
});
t('auto-dark and forced-dark blocks carry identical token values', () => {
  for (const nm of NAMES) assert.equal(decl(mq, nm), decl(dark, nm), nm);
});
t('dark values differ from light for filled colours and the scale', () => {
  for (const nm of ['--st-ok', '--st-warn', '--st-bad', '--st-pend', '--sc-1', '--sc-5']) assert.notEqual(decl(light, nm), decl(dark, nm), nm);
});
t('-bg tokens are a 16% tint of their fill over --card', () => {
  for (const s of STATES) for (const b of [light, mq, dark]) assert.equal(decl(b, `--st-${s}-bg`), `color-mix(in srgb,var(--st-${s}) 16%,var(--card))`);
});
t('legacy names are aliases of the new tokens (not removed, not hardcoded)', () => {
  const al = { '--ok': '--st-ok', '--warn': '--st-warn', '--err': '--st-bad', '--ok-fg': '--st-ok-fg', '--warn-fg': '--st-warn-fg', '--err-fg': '--st-bad-fg' };
  for (const [k, v] of Object.entries(al)) assert.equal(decl(light, k), `var(${v})`, k);
});
const rule = sel => { const m = new RegExp('(?:^|[}\\n])' + esc(sel) + '\\{([^}]*)\\}', 'm').exec(css); assert.ok(m, 'rule not found: ' + sel); return m[1]; };
const pieces = css.split('}').map(r => r.trim()); // "selector{decls"
const rulesFor = re => pieces.filter(r => re.test(r.split('{')[0]));
t('failed day (i.miss) uses --st-bad and never --line', () => {
  const rs = rulesFor(/(^|[\s,.])i\.miss\b/); assert.ok(rs.length >= 1);
  for (const r of rs) { assert.ok(!/--line\b/.test(r), 'miss rule uses --line: ' + r); }
  assert.ok(rs.some(r => /var\(--st-bad\)/.test(r)));
});
t('taken is --st-ok, pending is a dashed --st-pend ring', () => {
  assert.ok(rulesFor(/\.sdb i\.on\b/).some(r => /background:var\(--st-ok\)/.test(r)));
  assert.ok(rulesFor(/\.sdb i\.pend\b/).some(r => /dashed var\(--st-pend\)/.test(r)));
});
t('.sdb touch target is at least 44px', () => { assert.ok(/\.sdb\{[^}]*min-height:44px/.test(css)); });
t('.hb i / .hst use the tokens; .hb i.bad has its own shape', () => {
  assert.equal(rule('.hb i.ok'), 'background:var(--st-ok)'); assert.equal(rule('.hb i.mid'), 'background:var(--st-warn)'); assert.equal(rule('.hb i.bad'), 'background:var(--st-bad)');
  assert.match(rule('.hb i.bad::after'), /repeating-linear-gradient\(135deg/);
  assert.match(rule('.hst.ok'), /--st-ok-bg.*--st-ok-fg/); assert.match(rule('.hst.w'), /--st-warn-bg.*--st-warn-fg/);
});
t('sleep under 6 h gets the bad class, 6-7 and over 9 stay mid, 7-9 ok', () => {
  const m = /const slCls=(v=>[^;]+);/.exec(html); assert.ok(m); const f = eval(m[1]);
  assert.deepEqual([5.9, 3, 6, 6.9, 7, 9, 9.5].map(f), ['bad', 'bad', 'mid', 'mid', 'ok', 'ok', 'mid']);
});
t('goal-done / --done-bg use the --st-ok tint (same 16% mix as --st-ok-bg, re-resolved per .card)', () => {
  assert.match(css, /:root,\.card\{--done-bg:color-mix\(in srgb,var\(--st-ok\) 16%,var\(--card\)\);--done-line:color-mix\(in srgb,var\(--st-ok\) 40%,transparent\)\}/);
});
t('mood and stress buttons take --mc from --sc-N (mood 5 green, stress 5 red) instead of --acc / --warn-fg', () => {
  for (let i = 1; i <= 5; i++) assert.ok(css.includes(`.mdr .btn.mdb.mv${i}{--mc:var(--sc-${i})}`));
  assert.match(rule('.mdr .btn.mdb.on'), /var\(--mc,var\(--acc\)\)/);
  assert.ok(!/\.mds\.on\.hi\{[^}]*--warn-fg/.test(css));
  assert.ok(html.includes('class="btn mdb mv${lv}${m==lv'), 'mood level maps to mv<level>');
  assert.ok(html.includes('class="btn mdb mds mv${6-n}'), 'stress is inverted');
});
console.log(`${n} tests passed`);
