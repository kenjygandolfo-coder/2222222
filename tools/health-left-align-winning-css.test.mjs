/* Dev-only test (forma-v187): Health single-column screens at min-width 1024px are capped at 720px and LEFT aligned to the wide container,
   so the section tab strip (Today, Tracking, Gym, Stats) sits at the same x on all four tabs. Finance, Planner and Profile stay centred.
   Resolves the CSS that WINS (specificity, source order, media) like desktop-layout-winning-css.test.mjs.
   Run: node tools/health-left-align-winning-css.test.mjs */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { parseCss } from './css-cascade-report.mjs';
const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const css = html.slice(html.indexOf('<style') + 7, html.indexOf('</style>'));
const js = html.split('<script>').pop().split('</script>')[0];
const { rules } = parseCss(css);
rules.forEach((r, i) => { r.order = i });
let n = 0;
const t = (name, f) => { try { f() } catch (e) { e.message = name + ': ' + e.message; throw e } n++; console.log('ok - ' + name); };

function ctxOn(ctx, w) {
  if (!ctx) return true;
  return ctx.split('|').filter(Boolean).every(c => {
    const m = /^@media\(([^)]*)\)$/.exec(c); if (!m) return false;
    const min = /^min-width:(\d+)px$/.exec(m[1]), max = /^max-width:(\d+)px$/.exec(m[1]);
    if (min) return w >= +min[1]; if (max) return w <= +max[1]; return false;
  });
}
function splitSel(sel) {
  const out = []; let cur = '', d = 0;
  for (const ch of sel.trim()) {
    if ('([' .includes(ch)) d++; if (')]'.includes(ch)) d--;
    if (!d && (/\s/.test(ch) || ch === '>' || ch === '+' || ch === '~')) { if (cur) out.push(cur); cur = ''; } else cur += ch;
  }
  if (cur) out.push(cur); return out;
}
function parseCompound(c) {
  const o = { tag: null, id: null, cls: [], attrs: [], nots: [], pseudo: [], root: false };
  let s = c; const m0 = /^[a-z][a-z0-9]*/i.exec(s); if (m0) { o.tag = m0[0].toLowerCase(); s = s.slice(m0[0].length); }
  while (s) {
    let m;
    if ((m = /^#([\w-]+)/.exec(s))) o.id = m[1];
    else if ((m = /^\.([\w-]+)/.exec(s))) o.cls.push(m[1]);
    else if ((m = /^\[([\w-]+)(?:=("?)([^\]"]*)\2)?\]/.exec(s))) o.attrs.push([m[1], m[3]]);
    else if ((m = /^:not\(((?:[^()]|\([^)]*\))*)\)/.exec(s))) o.nots.push(parseCompound(m[1]));
    else if ((m = /^:root/.exec(s))) o.root = true;
    else if ((m = /^::?([\w-]+)(\([^)]*\))?/.exec(s))) o.pseudo.push(m[1]);
    else if ((m = /^\*/.exec(s))) { }
    else return null;
    s = s.slice(m[0].length);
  }
  return o;
}
function matchC(o, el) {
  if (!o) return false;
  if (o.root && el.tag !== 'html') return false;
  if (o.tag && o.tag !== el.tag) return false;
  if (o.id && o.id !== el.id) return false;
  if (!o.cls.every(k => (el.cls || []).includes(k))) return false;
  if (!o.attrs.every(([k, v]) => v === undefined ? k in (el.attrs || {}) : (el.attrs || {})[k] === v)) return false;
  if (o.nots.some(x => matchC(x, el))) return false;
  return o.pseudo.length === 0;
}
function matches(sel, chain) {
  const cs = splitSel(sel).map(parseCompound);
  if (!matchC(cs[cs.length - 1], chain[chain.length - 1])) return false;
  let i = chain.length - 2;
  for (let k = cs.length - 2; k >= 0; k--) { while (i >= 0 && !matchC(cs[k], chain[i])) i--; if (i < 0) return false; i--; }
  return true;
}
const spec = sel => { let a = 0, b = 0, c = 0; for (const x of splitSel(sel)) { const o = parseCompound(x); if (!o) continue;
  const add = q => { if (q.id) a++; b += q.cls.length + q.attrs.length + q.pseudo.length + (q.root ? 1 : 0); if (q.tag) c++; q.nots.forEach(add) }; add(o) } return a * 10000 + b * 100 + c; };
function expand(prop, val) {
  if (prop !== 'padding' && prop !== 'margin') return [[prop, val]];
  const parts = val.match(/(?:calc\([^)]*(?:\([^)]*\))?[^)]*\)|[^\s]+)/g) || [val];
  const [a, b = a, c = a, d = b] = parts;
  return [[prop + '-top', a], [prop + '-right', b], [prop + '-bottom', c], [prop + '-left', d]];
}
function winner(chain, w) {
  const res = {};
  for (const r of rules) {
    if (!ctxOn(r.ctx, w)) continue;
    for (const s of r.sels) {
      if (!matches(s, chain)) continue;
      const sp = spec(s);
      for (const d of r.decls) for (const [p, v] of expand(d.prop, d.value)) {
        const cand = { v, sp, o: r.order, imp: !!d.important, sel: s }, cur = res[p];
        if (!cur || (cand.imp && !cur.imp) || (cand.imp === cur.imp && (cand.sp > cur.sp || (cand.sp === cur.sp && cand.o >= cur.o)))) res[p] = cand;
      }
    }
  }
  return res;
}
const el = (tag, cls = [], attrs = {}, extra = {}) => Object.assign({ tag, cls, attrs }, extra);
const HTML = el('html'), BODY = el('body');
const MAIN = (lay, sec) => { const a = {}; if (lay) a['data-lay'] = lay; if (sec) a['data-sec'] = sec; return el('main', [], a, { id: 'main' }) };
const D = 1280;

/* Health single-column direct children of main: strip, h2, quiet segmented control, cards, #gout (Gym sub-screens), foods */
const kids = [['tab strip', el('div', ['subtabs'])], ['heading', el('h2')], ['card', el('div', ['card'])],
  ['gym output', el('div', [], {}, { id: 'gout' })], ['section', el('section')]];

for (const [name, c] of kids) t('Health single column (' + name + ') at 1280: max-width 720px, margin-left 0 and no auto margins', () => {
  const w = winner([HTML, BODY, MAIN(null, 'health'), c], D);
  assert.equal(w['max-width'].v, '720px'); assert.equal(w['margin-left'].v, '0'); assert.notEqual(w['margin-right'].v, 'auto');
});
t('quiet segmented control (.seg2) is shrink-wrapped (fit-content) with margin-left 0 at the same left edge', () => {
  const w = winner([HTML, BODY, MAIN(null, 'health'), el('div', ['seg', 'seg2'])], D);
  assert.equal(w.width.v, 'fit-content'); assert.equal(w['margin-left'].v, '0');
});
for (const w0 of [1024, 1100, 1920]) t('Health single column at ' + w0 + ': same left-aligned 720px cap', () => {
  const w = winner([HTML, BODY, MAIN(null, 'health'), el('div', ['subtabs'])], w0);
  assert.equal(w['max-width'].v, '720px'); assert.equal(w['margin-left'].v, '0');
});
t('tab strip has identical margins and padding on all four Health tabs (Today, Tracking, Gym home, Stats) and Gym sub-screens', () => {
  const lays = [['today', 'today'], [null, 'tracking'], ['gym', 'gym home'], ['stats', 'stats'], [null, 'gym calendar/progress/routine']];
  const get = lay => { const w = winner([HTML, BODY, MAIN(lay, 'health'), el('div', ['subtabs'])], D);
    return ['margin-left', 'margin-right', 'margin-top', 'margin-bottom', 'padding-left', 'padding-right'].map(p => p + ':' + (w[p] ? w[p].v : '-')).join(';') };
  const ref = get('today');
  for (const [lay, nm] of lays) assert.equal(get(lay), ref, nm);
  assert.ok(ref.includes('margin-left:0') && ref.includes('padding-left:0'), ref);
});
t('the wide containers (today, gym, stats) do not cap or offset the strip, so its left edge is the main content edge on every tab', () => {
  for (const lay of ['today', 'gym', 'stats']) {
    const w = winner([HTML, BODY, MAIN(lay, 'health'), el('div', ['subtabs'])], D);
    assert.equal((w['max-width'] || {}).v, undefined, lay); assert.equal(w['margin-left'].v, '0', lay);
  }
});
t('main has the same padding and margin on every Health tab at 1280', () => {
  const g = lay => { const w = winner([HTML, BODY, MAIN(lay, 'health')], D); return [w['max-width'].v, w['margin-left'].v, w['margin-right'].v, w['padding-left'].v, w['padding-right'].v].join('|') };
  assert.equal(g(null), g('today')); assert.equal(g('gym'), g('today')); assert.equal(g('stats'), g('today'));
});
t('Finance, Planner and Profile are untouched: still centred 720px columns', () => {
  for (const c of [el('div', ['pl']), el('div', ['fin']), el('h2'), el('div', ['card'])]) {
    const w = winner([HTML, BODY, MAIN(null, null), c], D);
    assert.equal(w['max-width'].v, '720px'); assert.equal(w['margin-left'].v, 'auto'); assert.equal(w['margin-right'].v, 'auto');
  }
});
t('below 1024px (1000, 768, 390) Health keeps the old rules: no cap, no margin override', () => {
  for (const w0 of [1000, 768, 390]) {
    const w = winner([HTML, BODY, MAIN(null, 'health'), el('div', ['card'])], w0);
    assert.equal((w['max-width'] || {}).v, undefined); assert.notEqual((w['margin-left'] || {}).v, '0', 'no 0 override from the desktop block');
    const s = winner([HTML, BODY, MAIN(null, 'health'), el('div', ['subtabs'])], w0);
    assert.equal((s['max-width'] || {}).v, undefined);
  }
});
t('the new rule lives inside @media(min-width:1024px)', () => {
  const r = rules.filter(x => x.sels.some(s => s.includes('[data-sec="health"]')));
  assert.ok(r.length >= 1 && r.every(x => x.ctx === '@media(min-width:1024px)|'));
});
t('render() sets main[data-sec=health] for the Health section and clears it for every other section', () => {
  assert.ok(js.includes("if(sec=='health')m.dataset.sec='health';else delete m.dataset.sec;"));
});
console.log('\n' + n + ' checks passed');
