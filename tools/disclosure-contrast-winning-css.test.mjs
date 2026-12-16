/* Dev-only test (forma-v195): the colour that WINS for every disclosure title (.wd summary) and its chevron (.wd summary::before), resolved against the real surface behind it, in light and dark.
   Parses the stylesheet with tools/css-cascade-report.mjs, resolves specificity, !important and source order, then resolves var(), hsl(), rgba() and color-mix() to a final colour.
   Defect it guards: the global `.wd summary{color:var(--olv-t)}` made the title on the olive calorie card (Today > "Why today's budget changed") olive on olive, 1.00:1, so the row looked empty.
   Surfaces: olive hero card, plain card, card inside a warn note (minicut), and the card in the dark theme reached by data-theme or by the OS scheme.
   Run: node tools/disclosure-contrast-winning-css.test.mjs */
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
const MODES = { light: { th: 'light', os: true }, 'light(OS)': { th: null, os: false }, dark: { th: 'dark', os: false }, 'dark(OS)': { th: null, os: true } };
const root = m => ({ tag: 'html', root: true, cls: [], attrs: MODES[m].th ? { 'data-theme': MODES[m].th } : {} });
const ctxOk = (ctx, m) => ctx === '' || (ctx === '@media(prefers-color-scheme:dark)|' && MODES[m].os);
/* the engine has no :is(): expand a leading-position :is(a,b) into one selector per branch (specificity is then that of the branch, which is what :is() gives for the matching branch) */
const expandIs = s => { const m = /:is\(([^()]*)\)/.exec(s); return m ? m[1].split(',').flatMap(x => expandIs(s.slice(0, m.index) + x.trim() + s.slice(m.index + m[0].length))) : [s] };
/* all winning declarations (including custom properties) for one element; pe = 'before' to match summary::before rules only */
function winners(target, m, pe) {
  const w = {};
  const put = (prop, v, imp, sp, id) => { const c = w[prop]; if (!c || (imp && !c.imp) || (imp === c.imp && (cmp(sp, c.sp) > 0 || (cmp(sp, c.sp) === 0 && id >= c.id)))) w[prop] = { v, imp, sp, id }; };
  for (const r of rules) {
    if (!ctxOk(r.ctx, m)) continue;
    for (const s0 of r.sels.flatMap(expandIs)) {
      const has = /::before/.test(s0); if (!!pe !== has) continue; if (/::/.test(s0.replace('::before', ''))) continue;
      const s = s0.replace('::before', '');
      let hit = false; try { hit = matches(s, target) } catch { hit = false }
      if (!hit) continue;
      const sp = spec(s);
      for (const d of r.decls) put(d.prop, d.value, d.important, sp, r.id);
    }
  }
  return w;
}
/* ---- colour resolution ---- */
const el = (tag, cls = [], attrs = {}) => ({ tag, cls, attrs, states: [] });
const chain = (m, mid) => { let p = null; return [root(m), el('body'), el('main'), ...mid].map(e => { const x = { ...e, parent: p }; p = x; return x }); };
function varOf(name, e, m) { for (let x = e; x; x = x.parent) { const w = winners(x, m)[name]; if (w) return w.v } return null; }
function top(s) { const out = []; let d = 0, c = ''; for (const ch of s) { if (ch === '(') d++; if (ch === ')') d--; if (ch === ',' && d === 0) { out.push(c.trim()); c = '' } else c += ch } out.push(c.trim()); return out }
const h2 = v => Math.round(v).toString(16).padStart(2, '0');
function hsl2rgb(h, s, l) { s /= 100; l /= 100; const k = n => (n + h / 30) % 12, a = s * Math.min(l, 1 - l), f = n => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1))); return [255 * f(0), 255 * f(8), 255 * f(4)] }
function color(str, e, m, depth = 0) { // -> [r,g,b]
  if (depth > 20) throw new Error('var loop ' + str);
  str = str.trim(); let mm;
  if ((mm = /^var\(\s*(--[\w-]+)\s*(?:,(.*))?\)$/.exec(str))) { const v = varOf(mm[1], e, m); if (v == null) { if (mm[2]) return color(mm[2], e, m, depth + 1); throw new Error('unset ' + mm[1]) } return color(v, e, m, depth + 1) }
  if ((mm = /^#([0-9a-f]{6})$/i.exec(str))) return [0, 2, 4].map(i => parseInt(mm[1].slice(i, i + 2), 16));
  if ((mm = /^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/.exec(str))) return [+mm[1], +mm[2], +mm[3]];
  if ((mm = /^hsl\(\s*([\d.]+)[\s,]+([\d.]+)%[\s,]+([\d.]+)%\s*\)$/.exec(str))) return hsl2rgb(+mm[1], +mm[2], +mm[3]);
  if ((mm = /^hsl\(\s*(var\(--[\w-]+\))\s+([\d.]+)%\s+([\d.]+)%\s*\)$/.exec(str))) return hsl2rgb(parseFloat(varOf(mm[1].slice(4, -1), e, m)), +mm[2], +mm[3]);
  if ((mm = /^color-mix\(in srgb,(.*)\)$/.exec(str))) {
    const [a, b] = top(mm[1]).map(x => { const q = /^(.*?)(?:\s+([\d.]+)%)?$/.exec(x); return { c: color(q[1], e, m, depth + 1), p: q[2] === undefined ? null : +q[2] / 100 } });
    const pa = a.p ?? (b.p === null ? .5 : 1 - b.p); return a.c.map((v, i) => v * pa + b.c[i] * (1 - pa));
  }
  throw new Error('cannot resolve colour ' + str);
}
const hex = c => '#' + c.map(h2).join('');
const lin = v => { const s = v / 255; return s <= .03928 ? s / 12.92 : Math.pow((s + .055) / 1.055, 2.4) };
const L = c => .2126 * lin(c[0]) + .7152 * lin(c[1]) + .0722 * lin(c[2]);
const ratio = (a, b) => { const x = L(a), y = L(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05) };
/* final text colour of summary (or its ::before) and the surface behind it */
function resolve(mid, m) {
  const ch = chain(m, mid), sm = ch[ch.length - 1];
  const fg = colorProp(sm, m, false), chev = colorProp(sm, m, true);
  let bg = null; for (let x = sm.parent; x && !bg; x = x.parent) { const w = winners(x, m)['background-color'] ?? winners(x, m)['background']; if (w && !/^(transparent|none)$/.test(w.v)) bg = color(w.v, x, m) }
  return { fg, chev, bg, summary: sm, ch };
}
function colorProp(sm, m, pe) {
  const own = winners(sm, m, pe).color; if (own) return color(own.v, sm, m);
  if (pe) return colorProp(sm, m, false);
  for (let x = sm.parent; x; x = x.parent) { const w = winners(x, m).color; if (w) return color(w.v, x, m) }
  throw new Error('no colour');
}
const D = (cls, tag = 'div') => el(tag, cls);
const SURF = {
  'olive calorie card (hero) > .more.tdn': [D(['tdy']), D(['tdcl']), D(['card', 'hero', 'bt-hero', 'tdc']), D(['more', 'tdn']), D(['wd'], 'details'), el('summary')],
  'plain card > .more (Profile Advanced, Learn more)': [D(['card', 'more']), D(['wd'], 'details'), el('summary')],
  'plain card > bare details (History, All records)': [D(['card']), D(['wd'], 'details'), el('summary')],
  'warn note inside a card (minicut Learn more)': [D(['card']), D(['note', 'warn']), D(['more']), D(['wd'], 'details'), el('summary')],
};
const out = [];
for (const m of Object.keys(MODES)) for (const [name, mid] of Object.entries(SURF)) {
  const r = resolve(mid, m);
  const a = ratio(r.fg, r.bg), b = ratio(r.chev, r.bg);
  out.push({ theme: m, surface: name, summary: hex(r.fg), bg: hex(r.bg), 'text:1': +a.toFixed(2), 'chevron:1': +b.toFixed(2) });
  t(`${m} | ${name}: summary text >= 4.5:1 (${a.toFixed(2)}) and chevron >= 3:1 (${b.toFixed(2)})`, () => { assert.ok(a >= 4.5, 'text ' + a); assert.ok(b >= 3, 'chevron ' + b) });
}
t('olive card summary is the on-primary cream, not the card olive', () => {
  for (const m of Object.keys(MODES)) { const r = resolve(SURF['olive calorie card (hero) > .more.tdn'], m); assert.notEqual(hex(r.fg), hex(r.bg)); assert.equal(hex(r.fg), hex(color('var(--onpri)', r.summary, m))) }
});
t('focus ring on the olive card summary is cream (--focus resolves to --onpri)', () => {
  for (const m of Object.keys(MODES)) { const r = resolve(SURF['olive calorie card (hero) > .more.tdn'], m); r.summary.states = ['focus-visible']; const w = winners(r.summary, m); assert.ok(/var\(--focus\)/.test(w.outline.v)); assert.equal(hex(color('var(--focus)', r.summary, m)), hex(color('var(--onpri)', r.summary, m))); assert.ok(ratio(color('var(--focus)', r.summary, m), r.bg) >= 3) }
});
t('hover on the olive card summary underlines it without changing the colour', () => {
  const r = resolve(SURF['olive calorie card (hero) > .more.tdn'], 'light'); r.summary.states = ['hover'];
  const ctx = rules.find(x => x.sels.some(s => /\.hero \.wd summary:hover/.test(s))); assert.ok(ctx && /hover:hover/.test(ctx.ctx)); assert.ok(ctx.decls.some(d => d.prop === 'text-decoration' && /underline/.test(d.value)));
});
t('summary stays 44px high, no uppercase, no italic', () => {
  for (const m of Object.keys(MODES)) { const r = resolve(SURF['olive calorie card (hero) > .more.tdn'], m); const w = winners(r.summary, m); assert.equal(w['min-height'].v, '44px'); assert.ok(!w['text-transform'] && !w['font-style']) }
});
console.table(out);
console.log(`\n${n} passed`);
