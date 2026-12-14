// Every element styled with the `font:` shorthand and Cormorant Garamond must end up with
// font-variant-numeric containing lining-nums, because the shorthand resets font-variant-*
// (and font-feature-settings) so the global html/body rule never reaches it.
// A rule passes if it sets lining-nums after its own shorthand, or if a LATER rule in the same
// stylesheet lists the same selector and sets lining-nums (the cascade then makes it win).
// Inline style="font:..." attributes must carry the declaration themselves.
import fs from 'fs';
import assert from 'node:assert/strict';
const root = new URL('../', import.meta.url);
const LN = /font-variant-numeric:\s*lining-nums\s+tabular-nums/;
const bad = []; let checked = 0;
for (const f of ['index.html', 'gymapp.html']) {
  const src = fs.readFileSync(new URL(f, root), 'utf8');
  const css = src.split('<style>')[1].split('</style>')[0].replace(/\/\*[\s\S]*?\*\//g, '');
  const rules = [...css.matchAll(/([^{}@]+)\{([^{}]*)\}/g)].map(m => ({
    sels: m[1].split(',').map(s => s.trim()), body: m[2], end: m.index + m[0].length }));
  rules.forEach((r, i) => {
    const sh = r.body.match(/(?:^|;)\s*font:[^;]*Cormorant Garamond[^;]*/);
    if (!sh) return;
    checked++;
    if (LN.test(r.body.slice(r.body.indexOf(sh[0]) + sh[0].length))) return;
    const later = rules.slice(i + 1).some(o => LN.test(o.body) && r.sels.some(s => o.sels.includes(s)));
    if (!later) bad.push(f + ': ' + r.sels.join(',') + ' {' + sh[0].trim() + '}');
  });
  for (const m of src.matchAll(/style="([^"]*)"/g)) {
    const sh = m[1].match(/(?:^|;)\s*font:[^;]*Cormorant Garamond[^;]*/);
    if (!sh) continue;
    checked++;
    if (!LN.test(m[1].slice(m[1].indexOf(sh[0]) + sh[0].length))) bad.push(f + ' inline: ' + sh[0].trim());
  }
  assert.match(src, /html\{font-feature-settings:"lnum" 1,"tnum" 1\}/, f + ' keeps the global lnum rule');
}
assert.ok(checked >= 30, 'found Cormorant font shorthands: ' + checked);
assert.deepEqual(bad, [], 'Cormorant font: shorthand without lining-nums:\n' + bad.join('\n'));
console.log('lining-figures ok (' + checked + ' declarations)');
