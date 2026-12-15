/* Dev-only test (forma-v182): the Budget uses two-line rows (name and Balance, then Budgeted and Spent), so 7, 8 and 10 digit
   COP amounts never overlap. Checks markup and CSS in English and Spanish. Run: node tools/finance-budget-wide.test.mjs */
import assert from 'node:assert/strict';
import fs from 'node:fs';
const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const js = html.split('<script>').pop().split('</script>')[0];
const css = html.slice(html.indexOf('<style'), html.indexOf('</style>'));

// CSS contract: two-line rows, no table, no horizontal scroll, no fixed numeric tracks
const rule = re => { const m = css.match(re); assert.ok(m, 'missing ' + re); return m[0] };
const bud = css.slice(css.indexOf('.fbr{display:block'), css.indexOf('.fbe{padding'));
assert.ok(!/\.fbt\b|\.fbw\b|<table class="fbt"/.test(css), 'no budget table or scroll wrapper CSS');
assert.ok(!/overflow-x:(auto|scroll)/.test(bud), 'no horizontal scrolling in the list');
assert.ok(!/grid-template-columns|table-layout/.test(bud), 'no fixed numeric tracks');
assert.ok(/\.fbr\{[^}]*min-height:56px/.test(css), '56px minimum row');
const bal = rule(/\.fbbal\{[^}]*\}/);
assert.ok(/white-space:nowrap/.test(bal) && /font-size:16px/.test(bal) && /tabular-nums/.test(bal) && /lining-nums/.test(bal) && /text-align:right/.test(bal), 'balance nowrap, 16px, tabular');
assert.ok(!/text-overflow:ellipsis/.test(bud), 'no ellipsis on money');
assert.ok(/\.fb1>\.fbn\{[^}]*overflow-wrap:normal[^}]*word-break:normal/.test(css), 'names wrap at spaces only');
assert.ok(/\.fb2\{[^}]*flex-wrap:wrap[^}]*font-size:12px[^}]*color:var\(--mut\)/.test(css), '12px muted second line that wraps at the separator');
assert.ok(/\.fb2 \.fbs\{[^}]*white-space:nowrap/.test(css), 'each amount stays whole');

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
    const nb = String(fmt(Number('9'.repeat(digits))));
    const strip = h => h.replace(/<svg><\/svg>/g, '');
    assert.ok(!/<table|<tr|<td|<th/.test(row + grp), 'no table markup');
    for (const h of [row, grp]) {
      assert.ok(h.startsWith('<div class="fbr'), digits + ' row is a block row');
      assert.ok(h.includes('class="fbbal fneg">' + fmt(-Number('9'.repeat(digits))) + '</b>'), digits + ' negative Balance in the nowrap cell on line 1 ' + lang);
      const l1 = h.slice(h.indexOf('<div class="fb1">'), h.indexOf('<div class="fb2">')), l2 = h.slice(h.indexOf('<div class="fb2">'));
      assert.ok(l1.includes('class="fbbal') && !l1.includes('Budgeted') && !l1.includes('Spent'), 'line 1 has name and Balance only');
      assert.ok(/<span>Budgeted<\/span>/.test(l2) && /<span>Spent<\/span>/.test(l2) && l2.includes('\u00b7'), 'line 2 labels and separator');
      assert.equal(l2.split(nb).length - 1, 2, digits + ' Budgeted and Spent rendered in full on line 2 ' + lang);
    }
    assert.ok(/data-a="finbedit" data-id="1" aria-label="Edit budget"><svg><\/svg>/.test(row), 'edit control with pencil next to Budgeted');
    assert.ok(row.includes('data-a="finbsee"') && row.includes('data-a="finbx"') && grp.includes('data-a="fingtog"'), 'handlers kept');
  }
}
// The view has no table, wrapper or header row
const view = js.slice(js.indexOf('function finBudgetView'), js.indexOf('function finBudgetView') + 9000);
assert.ok(!/<table class="fbt"|class="fbw"|fbr fbh/.test(js), 'table, wrapper and header row removed');
assert.ok(view.includes('<div>${rows}</div>'), 'rows rendered directly');
console.log('ok - finance budget wide amounts');
