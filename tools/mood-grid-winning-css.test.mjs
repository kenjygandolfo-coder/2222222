/* Dev-only test (forma-v184): the CSS that WINS for the journal mood buttons (button.btn.pl-mf inside .pl > .card > .seg.pl-mfs).
   Parses the stylesheet with tools/css-cascade-report.mjs, collects every base-context rule whose selector can match the button,
   resolves winners by !important, specificity and source order, and asserts the computed layout. Also covers the textarea hairline.
   Run: node tools/mood-grid-winning-css.test.mjs */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { parseCss } from './css-cascade-report.mjs';
const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const css = html.slice(html.indexOf('<style') + 7, html.indexOf('</style>'));
const { rules } = parseCss(css);
let n = 0;
const t = (name, f) => { try { f() } catch (e) { e.message = name + ': ' + e.message; throw e } n++; console.log('ok - ' + name); };

/* element model: [ancestor chain..., target] as {tag, classes, states} */
const BTN = { tag: 'button', cls: ['btn', 'pl-mf'] }, BTN_ON = { tag: 'button', cls: ['btn', 'pl-mf', 'on'] };
const CHAIN = [{ tag: 'div', cls: ['pl'] }, { tag: 'div', cls: ['card'] }, { tag: 'div', cls: ['seg', 'pl-mfs'] }];
const compounds = sel => sel.split(/\s*[>+~]\s*|\s+/).filter(Boolean);
function matchCompound(c, el) {
  if (/:(not|is|where|has|hover|focus|focus-visible|active|disabled|checked|first|last|nth|before|after)|\[|::/.test(c)) return false;
  const m = /^([a-z][a-z0-9]*)?((?:\.[\w-]+)*)$/i.exec(c); if (!m) return false;
  if (m[1] && m[1] !== el.tag) return false;
  return m[2].split('.').filter(Boolean).every(k => el.cls.includes(k));
}
let EXTRA = [];
function matches(sel, target) {
  if (sel.includes(':root')) return false;
  const cs = compounds(sel), els = [...CHAIN, ...EXTRA, target];
  if (!matchCompound(cs[cs.length - 1], target)) return false;
  let i = els.length - 2; // greedy ancestor match, any combinator treated as descendant (sufficient for this fixed chain)
  for (let k = cs.length - 2; k >= 0; k--) { while (i >= 0 && !matchCompound(cs[k], els[i])) i--; if (i < 0) return false; i--; }
  return true;
}
const spec = sel => (sel.match(/\.[\w-]+/g) || []).length * 10 + ((sel.match(/(^|[\s>+~])[a-z][a-z0-9]*/gi) || []).length);
function winners(target) {
  const w = {};
  rules.filter(r => r.ctx === '').forEach(r => r.sels.filter(s => matches(s, target)).forEach(s => {
    r.decls.forEach(d => {
      const key = d.prop, cand = { v: d.value, imp: d.important, sp: spec(s), id: r.id, sel: s };
      const c = w[key];
      if (!c || (cand.imp && !c.imp) || (cand.imp == c.imp && (cand.sp > c.sp || (cand.sp == c.sp && cand.id >= c.id)))) w[key] = cand;
    });
  }));
  return w;
}
const parentWins = (() => { const w = {}; rules.filter(r => r.ctx === '').forEach(r => r.sels.forEach(s => {
  const cs = compounds(s); const last = cs[cs.length - 1];
  if (!matchCompound(last, CHAIN[2]) || !matches(s.replace(/$/, ''), CHAIN[2]) && cs.length > 1 && !(() => { try { return cs.slice(0, -1).every(c => CHAIN.some(e => matchCompound(c, e))) } catch { return false } })()) return;
  r.decls.forEach(d => { const c = w[d.prop], cand = { v: d.value, sp: spec(s), id: r.id }; if (!c || cand.sp > c.sp || (cand.sp == c.sp && cand.id >= c.id)) w[d.prop] = cand; });
})); return w })();

t('parent .seg.pl-mfs wins as a five column grid with 8px gap', () => {
  assert.equal(parentWins.display.v, 'grid');
  assert.equal(parentWins['grid-template-columns'].v, 'repeat(5,minmax(0,1fr))');
  assert.equal(parentWins.gap.v, '8px');
});
for (const [name, el] of [['rest', BTN], ['selected', BTN_ON]]) {
  const w = winners(el);
  t('mood button (' + name + ') winning layout: column flex, centred, 4px gap, 64px min height, 12px radius', () => {
    assert.equal(w.display.v, 'flex'); assert.equal(w['flex-direction'].v, 'column');
    assert.equal(w['align-items'].v, 'center'); assert.equal(w['justify-content'].v, 'center'); assert.equal(w.gap.v, '4px');
    assert.equal(w['min-height'].v, '64px'); assert.equal(w['border-radius'].v, '12px');
    assert.ok(parseFloat(w['min-height'].v) >= 44);
  });
  t('mood button (' + name + ') never ends up a pill and never breaks inside a word', () => {
    assert.ok(!/999px|9999px|50%|pill/.test(w['border-radius'].v), w['border-radius'].v);
    assert.equal(w['white-space'].v, 'nowrap');
    for (const r of rules) for (const s of r.sels) if (matches(s, el)) for (const d of r.decls) {
      if (d.prop === 'border-radius') assert.ok(!/999px/.test(d.value) || r.id < w['border-radius'].id || spec(s) < w['border-radius'].sp, 'later 999px rule ' + s);
      assert.ok(!(d.prop === 'word-break' && /break-all|anywhere|break-word/.test(d.value)), 'word-break ' + s);
    }
  });
}
t('label span: 12px, nowrap, normal word and overflow wrapping', () => {
  EXTRA = [BTN]; const w = winners({ tag: 'span', cls: ['pl-mfl'] }); EXTRA = [];
  assert.equal(w['font-size'].v, '12px'); assert.equal(w['white-space'].v, 'nowrap');
  assert.equal(w['word-break'].v, 'normal'); assert.equal(w['overflow-wrap'].v, 'normal');
});
t('selected state: 1.5px accent ring plus a tint; rest state has a hairline border', () => {
  const on = winners(BTN_ON), off = winners(BTN);
  assert.ok(/0 0 0 1\.5px var\(--acc\)/.test(on['box-shadow'].v)); assert.ok(/color-mix\(.*var\(--acc\)/.test(on.background.v));
  assert.ok(/^1px solid var\(--line\)$/.test(off.border.v), off.border.v);
});
t('labels fit a 64px cell at 12px (Spanish included)', () => {
  const widest = Math.max(...['Awful', 'Bad', 'Okay', 'Good', 'Great', 'Muy mal', 'Mal', 'Normal', 'Bien', 'Muy bien'].map(s => s.length)) * 12 * 0.62;
  assert.ok(widest <= 64, 'estimated ' + widest);
});
t('textarea: hairline at rest, 2px accent outline on focus', () => {
  const w = winners({ tag: 'textarea', cls: [] });
  assert.ok(/^1px solid var\(--line\)$/.test(w.border.v), w.border.v);
  assert.ok(/^2px solid var\(--acc\)/.test(winnersFocus().outline.value));
});
function winnersFocus() { const w = {}; rules.filter(r => r.ctx === '').forEach(r => r.sels.forEach(s => { if (/^textarea:focus(-visible)?$/.test(s)) r.decls.forEach(d => { w[d.prop] = d }) })); return w }
console.log(n + ' passed');
