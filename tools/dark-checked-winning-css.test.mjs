/* Dev-only test (forma-v186): the CSS that WINS for every checked-state control in the dark theme.
   Parses the stylesheet with tools/css-cascade-report.mjs, matches real selectors (classes, attributes, :not(), :checked, :root, + and descendant)
   against a small element model, resolves specificity, !important and source order, expands the `background` shorthand, and asserts the result.
   Dark can be switched on two ways: :root[data-theme="dark"], and the OS scheme (prefers-color-scheme:dark with no data-theme="light"). Both are covered.
   Defect it guards: the dark `.card input` reset (background shorthand, higher specificity) wiped the checked fill, so a checked box looked hollow.
   Run: node tools/dark-checked-winning-css.test.mjs */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { parseCss } from './css-cascade-report.mjs';
const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const css = html.slice(html.indexOf('<style') + 7, html.indexOf('</style>'));
const { rules } = parseCss(css);
let n = 0;
const t = (name, f) => { try { f() } catch (e) { e.message = name + ': ' + e.message; throw e } n++; console.log('ok - ' + name); };

/* ---- selector engine ---- */
function splitTop(s, re) { const out = []; let d = 0, cur = ''; for (const ch of s) { if (ch === '(' || ch === '[') d++; if (ch === ')' || ch === ']') d--; if (d === 0 && re.test(ch)) { if (cur) out.push(cur); cur = ''; if (ch !== ' ') out.push(ch); } else cur += ch; } if (cur) out.push(cur); return out; }
function complex(sel) { // -> [{c: compound, comb: combinator-before}]
  const parts = splitTop(sel.trim().replace(/\s*([>+~])\s*/g, '$1'), /[ >+~]/), out = []; let comb = ' ';
  for (const p of parts) { if (/^[>+~]$/.test(p)) comb = p; else { out.push({ c: p, comb }); comb = ' '; } } return out;
}
function compound(c) { // -> {tag, cls[], attrs[[k,v|null]], nots[compound], pseudo[]}
  const o = { tag: null, cls: [], attrs: [], nots: [], pseudo: [] }; let i = 0;
  const tm = /^[a-z][a-z0-9]*/i.exec(c); if (tm) { o.tag = tm[0]; i = tm[0].length; }
  while (i < c.length) {
    const r = c.slice(i); let m;
    if ((m = /^\.([\w-]+)/.exec(r))) { o.cls.push(m[1]); i += m[0].length; }
    else if ((m = /^\[([\w-]+)(?:=("?)([^\]"]*)\2)?\]/.exec(r))) { o.attrs.push([m[1], m[3] === undefined ? null : m[3]]); i += m[0].length; }
    else if ((m = /^:not\(/.exec(r))) { let d = 1, j = m[0].length; while (d) { if (r[j] === '(') d++; if (r[j] === ')') d--; j++; } o.nots.push(compound(r.slice(m[0].length, j - 1))); i += j; }
    else if ((m = /^:([\w-]+)/.exec(r))) { o.pseudo.push(m[1]); i += m[0].length; }
    else throw new Error('cannot parse compound ' + c);
  } return o;
}
const specC = o => [0, o.cls.length + o.attrs.length + o.pseudo.filter(p => p !== 'root').length + (o.pseudo.includes('root') ? 1 : 0) + o.nots.reduce((a, x) => a + specC(x)[1], 0), o.tag ? 1 : 0];
function spec(sel) { return complex(sel).reduce((a, p) => { const s = specC(compound(p.c)); return [0, a[1] + s[1], a[2] + s[2]] }, [0, 0, 0]); }
const cmp = (a, b) => (a[1] - b[1]) || (a[2] - b[2]);
function matchC(o, el) {
  if (o.tag && o.tag !== el.tag) return false;
  if (!o.cls.every(k => (el.cls || []).includes(k))) return false;
  for (const [k, v] of o.attrs) { const has = el.attrs && k in el.attrs; if (!has) return false; if (v !== null && String(el.attrs[k]) !== v) return false; }
  for (const p of o.pseudo) { if (p === 'root') { if (!el.root) return false } else if (!(el.states || []).includes(p)) return false; }
  return o.nots.every(x => !matchC(x, el));
}
/* el: {tag, cls, attrs, states, root, parent, prev} */
function matches(sel, el) {
  const cs = complex(sel).map(p => ({ o: compound(p.c), comb: p.comb }));
  const go = (k, e) => {
    if (!matchC(cs[k].o, e)) return false; if (k === 0) return true;
    const comb = cs[k].comb;
    if (comb === '+') return !!e.prev && go(k - 1, e.prev);
    if (comb === '>') return !!e.parent && go(k - 1, e.parent);
    for (let a = e.parent; a; a = a.parent) if (go(k - 1, a)) return true; return false;
  };
  return go(cs.length - 1, el);
}
const build = (chain) => { let p = null; return chain.map(e => { const el = { ...e, parent: p }; p = el; return el }); };
/* mode: 'attr' (data-theme=dark), 'os' (OS dark, no data-theme), 'light' (explicit light), 'osLight' (no data-theme, OS light) */
const MODES = { attr: { th: 'dark', os: false }, 'attr+os': { th: 'dark', os: true }, os: { th: null, os: true }, osLight: { th: null, os: false }, light: { th: 'light', os: true } };
const root = m => ({ tag: 'html', root: true, cls: [], attrs: MODES[m].th ? { 'data-theme': MODES[m].th } : {} });
const ctxOk = (ctx, m) => ctx === '' || (ctx === '@media(prefers-color-scheme:dark)|' && MODES[m].os);
const SH = ['background-color', 'background-image', 'background-repeat', 'background-position', 'background-size'];
function winners(target, m) {
  const w = {};
  const put = (prop, v, imp, sp, id) => { const c = w[prop]; if (!c || (imp && !c.imp) || (imp === c.imp && (cmp(sp, c.sp) > 0 || (cmp(sp, c.sp) === 0 && id >= c.id)))) w[prop] = { v, imp, sp, id }; };
  for (const r of rules) {
    if (!ctxOk(r.ctx, m)) continue;
    for (const s of r.sels) {
      let hit = false; try { hit = !/::/.test(s) && matches(s, target) } catch { hit = false }
      if (!hit) continue;
      const sp = spec(s);
      for (const d of r.decls) {
        if (d.prop === 'background') { put('background-color', d.value, d.important, sp, r.id); put('background-image', 'none', d.important, sp, r.id); put('background-repeat', 'repeat', d.important, sp, r.id); put('background-position', '0 0', d.important, sp, r.id); put('background-size', 'auto', d.important, sp, r.id); if (/no-repeat/.test(d.value)) put('background-repeat', 'no-repeat', d.important, sp, r.id); if (/center\/14px/.test(d.value)) { put('background-position', 'center', d.important, sp, r.id); put('background-size', '14px', d.important, sp, r.id); } }
        else put(d.prop, d.value, d.important, sp, r.id);
      }
    }
  }
  return w;
}
const E = (tag, cls = [], attrs = {}, states = []) => ({ tag, cls, attrs, states });
const pageChain = (m, mid, input) => build([root(m), E('body'), E('div', ['pl']), E('div', ['card']), ...mid, input]).slice();
const last = a => a[a.length - 1];

const DARK_MODES = ['attr', 'attr+os', 'os'];
const CHECKBOXES = {
  'task checkbox': [E('div', ['li']), E('label'), E('input', [], { type: 'checkbox', 'data-a': 'ttog' }, ['checked'])],
  'subtask checkbox': [E('div', ['tsubs']), E('label', ['tsub']), E('input', [], { type: 'checkbox', 'data-a': 'tstog' }, ['checked'])],
};
const CHECK_URL = /^url\("data:image\/svg\+xml,[^"]*path d='m5 12 5 5L20 7'/;
for (const [name, mid] of Object.entries(CHECKBOXES)) {
  for (const m of DARK_MODES) {
    t(`${name} checked, dark via ${m}: cream fill, cream border, dark tick, 14px centred`, () => {
      const w = winners(last(build([root(m), E('body'), E('div', ['pl']), E('div', ['card']), ...mid])), m);
      assert.equal(w['background-color'].v, 'var(--onpd)', 'fill ' + JSON.stringify(w['background-color']));
      assert.equal(w['border-color'].v, 'var(--onpd)');
      assert.match(w['background-image'].v, CHECK_URL, 'tick image wins ' + w['background-image'].v.slice(0, 40));
      assert.ok(/%232F181B/.test(w['background-image'].v), 'tick uses the dark surface colour');
      assert.equal(w['background-repeat'].v, 'no-repeat'); assert.equal(w['background-position'].v, 'center'); assert.equal(w['background-size'].v, '14px');
    });
    t(`${name} unchecked, dark via ${m}: 18px box with the --line-ui outline, no fill image`, () => {
      const un = mid.map(e => e.tag === 'input' ? { ...e, states: [] } : e);
      const w = winners(last(build([root(m), E('body'), E('div', ['pl']), E('div', ['card']), ...un])), m);
      assert.equal(w['border'] && w['border'].v, '1.5px solid var(--line-ui)');
      assert.equal(w.width.v, '18px'); assert.equal(w.height.v, '18px');
      assert.equal(w['background-image'].v, 'none');
    });
  }
  t(`${name} checked in light keeps the olive fill`, () => {
    for (const m of ['light', 'osLight']) {
      const w = winners(last(build([root(m), E('body'), E('div', ['pl']), E('div', ['card']), ...mid])), m);
      assert.equal(w['background-color'].v, 'var(--olv-t)'); assert.equal(w['border-color'].v, 'var(--olv-t)');
      assert.ok(/%235C1A22/.test(w['background-image'].v), 'light tick is wine');
    }
  });
}
t('checkbox outside a .card but inside .pl (modal, form) also gets the cream fill in dark', () => {
  for (const m of DARK_MODES) {
    const w = winners(last(build([root(m), E('body'), E('div', ['pl']), E('label'), E('input', [], { type: 'checkbox' }, ['checked'])])), m);
    assert.equal(w['background-color'].v, 'var(--onpd)');
  }
});
t('native checkboxes (Today habit toggle, forms, dialogs) use the cream accent in dark', () => {
  for (const m of DARK_MODES) {
    const w = winners(last(build([root(m), E('body'), E('div', ['card']), E('label', ['li']), E('input', [], { type: 'checkbox', 'data-a': 'htog' })])), m);
    assert.equal(w['accent-color'].v, 'var(--onpd)', m);
    assert.equal(w['appearance'].v, 'checkbox', 'stays native');
  }
  const l = winners(last(build([root('light'), E('body'), E('div', ['card']), E('input', [], { type: 'checkbox' })])), 'light');
  assert.equal(l['accent-color'].v, 'var(--pri)');
});
t('switch tracks: checked track is --acc-d in dark (both ways), --olv-s in light', () => {
  for (const m of DARK_MODES) {
    const swr = last(build([root(m), E('body'), E('div', ['card']), E('label', ['swr']), E('span', ['swt'])]));
    swr.prev = { ...E('input', ['swi'], { type: 'checkbox' }, ['checked']), parent: swr.parent };
    assert.equal(winners(swr, m)['background-color'].v, 'var(--acc-d)', 'swr ' + m);
    const mp = last(build([root(m), E('body'), E('div', ['card']), E('button', ['btn', 's', 'mpsw'], { 'aria-checked': 'true' }), E('span', ['swt'])]));
    assert.equal(winners(mp, m)['background-color'].v, 'var(--acc-d)', 'mpsw ' + m);
    const off = last(build([root(m), E('body'), E('div', ['card']), E('button', ['btn', 's', 'mpsw'], { 'aria-checked': 'false' }), E('span', ['swt'])]));
    assert.equal(winners(off, m)['background-color'].v, 'var(--line-ui)', 'off ' + m);
  }
  const swr = last(build([root('light'), E('body'), E('div', ['card']), E('label', ['swr']), E('span', ['swt'])]));
  swr.prev = { ...E('input', ['swi'], { type: 'checkbox' }, ['checked']), parent: swr.parent };
  assert.equal(winners(swr, 'light')['background-color'].v, 'var(--olv-s)');
});
t('habit day dot (.pl-day.on .pl-dc) keeps the olive fill with a card-colour tick in dark', () => {
  for (const m of DARK_MODES) {
    const dc = last(build([root(m), E('body'), E('div', ['pl']), E('div', ['card']), E('button', ['pl-day', 'on']), E('span', ['pl-dc'])]));
    const w = winners(dc, m); assert.equal(w['background-color'].v, 'var(--olv-t)'); assert.equal(w.color.v, 'var(--card)');
  }
});

/* ---- tokens the rules above lean on ---- */
t('dark tokens: --onpd is the cream, --acc-d the olive accent, --line-ui hsl(64 6% 52%)', () => {
  assert.match(css, /--onpd:#F3EAD9/); assert.match(css, /--acc-d:#7E815F/);
  assert.ok(/:root\[data-theme="dark"\]\{[^}]*--line-ui:hsl\(64 6% 52%\)/.test(css));
});

/* ---- A3 pending rows: the label wraps, the buttons stay 44px and centred ---- */
const ROW = m => [root(m), E('body'), E('div', ['card', 'pend']), E('div', ['li', 'pend-row'])];
t('pending row: min-height 56px, centred, no wrap on the row itself', () => {
  const w = winners(last(build(ROW('light'))), 'light');
  assert.equal(w['min-height'].v, '56px'); assert.equal(w['align-items'].v, 'center'); assert.equal(w.display.v, 'flex'); assert.equal(w['flex-wrap'].v, 'nowrap');
});
t('pending label: wraps at spaces, 20px line, no ellipsis, no clipping, no mid-word break', () => {
  const w = winners(last(build([...ROW('light'), E('span', ['pend-lb'])])), 'light');
  assert.equal(w['white-space'].v, 'normal'); assert.equal(w['line-height'].v, '20px');
  assert.equal(w['text-overflow'].v, 'clip'); assert.equal(w.overflow.v, 'visible');
  assert.equal(w['min-width'].v, '0'); assert.equal(w['flex'].v, '1 1 auto');
  assert.equal(w['overflow-wrap'].v, 'normal'); assert.equal(w['word-break'].v, 'normal');
  for (const r of rules) for (const s of r.sels) if (/pend-lb/.test(s) && matches(s, last(build([...ROW('light'), E('span', ['pend-lb'])])))) for (const d of r.decls)
    assert.ok(!(d.prop === 'text-overflow' && d.value === 'ellipsis'), 'ellipsis rule left: ' + s);
});
t('pending buttons keep 44px, no wrap, and stay vertically centred', () => {
  const btns = last(build([...ROW('light'), E('div', ['pend-btns', 'nx'])]));
  const wb = winners(btns, 'light'); assert.equal(wb.display.v, 'flex'); assert.equal(wb['align-items'].v, 'center'); assert.equal(wb.flex.v, 'none');
  for (const cls of [['btn', 's', 'p'], ['btn', 's', 't']]) {
    const w = winners(last(build([...ROW('light'), E('div', ['pend-btns', 'nx']), E('button', cls)])), 'light');
    assert.equal(w['min-height'].v, '44px'); assert.equal(w['white-space'].v, 'nowrap');
  }
});
t('pending row: Spanish labels (Medidas del mes, Registro de sueño) use the same wrapping label', () => {
  const src = html.slice(html.indexOf('function todoPendCard'));
  assert.ok(/class="li pend-row"><span class="pend-lb">\$\{ic\(x\.ic\)\}\$\{esc\(x\.lb\)\}/.test(src), 'label markup unchanged, text is one wrapping span');
});

console.log(n + ' dark-checked and pending-row winning-CSS checks passed');
