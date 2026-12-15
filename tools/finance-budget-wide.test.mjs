/* Dev-only test (forma-v181): the Budget table sizes its numeric columns to their content, so 7, 8 and 10 digit
   COP amounts never overlap. Checks markup and CSS in English and Spanish. Run: node tools/finance-budget-wide.test.mjs */
import assert from 'node:assert/strict';
import fs from 'node:fs';
const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const js = html.split('<script>').pop().split('</script>')[0];
const css = html.slice(html.indexOf('<style'), html.indexOf('</style>'));

// CSS contract
const rule = re => { const m = css.match(re); assert.ok(m, 'missing ' + re); return m[0] };
assert.ok(/overflow-x:auto/.test(rule(/\.fbw\{[^}]*\}/)), 'wrapper scrolls horizontally');
assert.ok(!/grid-template-columns/.test(rule(/\.fbr\{[^}]*\}/)) && !/grid-template-columns/.test(rule(/\.fbr>\*\{[^}]*\}/)), 'no fixed tracks');
const cell = rule(/\.fbr>\*\{[^}]*\}/);
assert.ok(/white-space:nowrap/.test(cell) && /text-align:right/.test(cell) && /padding:4px 0 4px 8px/.test(cell) && /tabular-nums/.test(cell) && /lining-nums/.test(cell), 'numeric cells nowrap, right, padded, tabular');
const nm = rule(/\.fbr>\.fbn\{[^}]*\}/);
assert.ok(/width:100%/.test(nm) && /min-width:96px/.test(nm) && /white-space:normal/.test(nm), 'name cell takes the rest, min 96px');
assert.ok(/\.fbr \.fbn\{[^}]*overflow-wrap:normal[^}]*word-break:normal/.test(css), 'names wrap at spaces only');
assert.ok(!/text-overflow:ellipsis/.test(cell + rule(/\.fbc\{[^}]*\}/)), 'no ellipsis on money');
assert.ok(/\.fbh>\*\{[^}]*font-size:12px[^}]*color:var\(--mut\)/.test(css), '12px muted header');

// Markup contract: run the real builders
const grab = n => { const i = js.indexOf('function ' + n + '('); assert.ok(i >= 0, n); let d = 0, j = js.indexOf('{', i); for (let k = j; k < js.length; k++) { if (js[k] == '{') d++; else if (js[k] == '}' && !--d) return js.slice(i, k + 1) } };
for (const lang of ['en', 'es']) {
  const fmt = (v) => new Intl.NumberFormat(lang == 'es' ? 'es-CO' : 'en-US').format(v);
  const ctx = { finBX: null, finBE: null, ic: () => '<svg></svg>', esc: x => String(x), finBare: v => fmt(Math.round(v / 100)), finBFmt: v => String(v), finGoalBar: () => '', finGoalPanel: () => '', fmtMoney: v => String(v), finBudgetSpent: () => 0, finBudgetAvg3: () => 0, today: () => '2026-12-16', S: { fin: {} }, finBM: '2026-12' };
  const fn = new Function(...Object.keys(ctx), grab('finBRow') + grab('finBGHead') + 'return {finBRow,finBGHead}')(...Object.values(ctx));
  for (const digits of [7, 8, 10]) {
    const big = Number('9'.repeat(digits)) * 100;
    const row = fn.finBRow(1, 'Arriendo de la casa', { budgeted: big, activity: -big, balance: -big }, 'COP', true, 'fbk', null);
    const grp = fn.finBGHead({ id: 1, name: 'Vivienda', collapsed: false }, big, big, -big, 'COP');
    for (const h of [row, grp]) {
      assert.ok(h.startsWith('<tr class="fbr'), digits + ' row is a table row');
      assert.equal((h.match(/<td class="fbc">/g) || []).length, 3, digits + ' three numeric cells');
      assert.ok(h.includes(fmt(Number('9'.repeat(digits)))), digits + ' value rendered in full ' + lang);
      assert.ok(!/<div|<span class="fbc"/.test(h.replace(/<svg><\/svg>/g, '')), 'no grid divs left');
    }
    assert.ok(row.includes('data-a="finbedit"') && row.includes('data-a="finbsee"') && row.includes('data-a="finbx"'), 'handlers kept');
  }
}
// The view wraps header and rows in one scrolling table
assert.ok(/<div class="fbw"><table class="fbt"><thead><tr class="fbr fbh">[\s\S]*<\/thead><tbody>\$\{rows\}<\/tbody><\/table><\/div>/.test(js), 'wrapper, table, header and body');
console.log('ok - finance budget wide amounts');
