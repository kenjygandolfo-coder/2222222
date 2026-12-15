/* Dev-only test (forma-v185, tanda 7 A9): desktop layout at min-width 1024px.
   Resolves the CSS that WINS (!important, specificity, source order) for the rail, main, toast, Rest pill, Today, Stats, Gym home and
   sub-tab strips at 1280px, and checks that below 1024px (1000, 768, 390) the old bottom bar and single column rules still win.
   Also renders the nav (navBar) in a fake DOM in English and Spanish and checks the markup contracts the CSS relies on.
   Selector model: tag, #id, .class, [attr=val], :root, :not(simple), :first-child; any other pseudo never matches; combinators are
   treated as ancestor/descendant against the chain given to winner().
   Run: node tools/desktop-layout-winning-css.test.mjs */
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

/* ---- media conditions: only min-width / max-width are evaluated; colour scheme, motion and anything else count as not active ---- */
function ctxOn(ctx, w) {
  if (!ctx) return true;
  return ctx.split('|').filter(Boolean).every(c => {
    const m = /^@media\(([^)]*)\)$/.exec(c);
    if (!m) return false;
    const min = /^min-width:(\d+)px$/.exec(m[1]), max = /^max-width:(\d+)px$/.exec(m[1]);
    if (min) return w >= +min[1];
    if (max) return w <= +max[1];
    return false;
  });
}
/* ---- selector matching ---- */
function splitSel(sel) { /* -> compounds, ignoring combinator type */
  const out = []; let cur = '', d = 0;
  for (const ch of sel.trim()) {
    if ('([' .includes(ch)) d++; if (')]'.includes(ch)) d--;
    if (!d && (/\s/.test(ch) || ch === '>' || ch === '+' || ch === '~')) { if (cur) out.push(cur); cur = ''; } else cur += ch;
  }
  if (cur) out.push(cur); return out;
}
function parseCompound(c) {
  const o = { tag: null, id: null, cls: [], attrs: [], nots: [], pseudo: [], root: false };
  let s = c;
  const m0 = /^[a-z][a-z0-9]*/i.exec(s); if (m0) { o.tag = m0[0].toLowerCase(); s = s.slice(m0[0].length); }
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
const FLAGS = { 'first-child': 'first' };
function matchC(o, el) {
  if (!o) return false;
  if (o.root && el.tag !== 'html') return false;
  if (o.tag && o.tag !== el.tag) return false;
  if (o.id && o.id !== el.id) return false;
  if (!o.cls.every(k => (el.cls || []).includes(k))) return false;
  if (!o.attrs.every(([k, v]) => v === undefined ? k in (el.attrs || {}) : (el.attrs || {})[k] === v)) return false;
  if (o.nots.some(x => matchC(x, el))) return false;
  for (const p of o.pseudo) { if (!(FLAGS[p] && el[FLAGS[p]])) return false; }
  return true;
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
const SIDES = ['top', 'right', 'bottom', 'left'];
function expand(prop, val) { /* padding / margin shorthand -> sides (calc() with spaces is kept whole) */
  if (prop !== 'padding' && prop !== 'margin') return [[prop, val]];
  const parts = val.match(/(?:calc\([^)]*(?:\([^)]*\))?[^)]*\)|[^\s]+)/g) || [val];
  const [a, b = a, c = a, d = b] = parts;
  return [[prop + '-top', a], [prop + '-right', b], [prop + '-bottom', c], [prop + '-left', d]];
}
/* chain: ancestors..., target. Returns { prop: {v, sel, order} } */
function winner(chain, w) {
  const res = {};
  for (const r of rules) {
    if (!ctxOn(r.ctx, w)) continue;
    for (const s of r.sels) {
      if (!matches(s, chain)) continue;
      const sp = spec(s);
      for (const d of r.decls) for (const [p, v] of expand(d.prop, d.value)) {
        const cand = { v, sp, o: r.order, imp: !!d.important, sel: s };
        const cur = res[p];
        if (!cur || (cand.imp && !cur.imp) || (cand.imp === cur.imp && (cand.sp > cur.sp || (cand.sp === cur.sp && cand.o >= cur.o)))) res[p] = cand;
      }
    }
  }
  return res;
}
const el = (tag, cls = [], attrs = {}, extra = {}) => Object.assign({ tag, cls, attrs }, extra);
const HTML = (theme) => el('html', [], theme ? { 'data-theme': theme } : {});
const BODY = el('body'), BODYRT = el('body', ['rtv']);
const MAIN = lay => el('main', [], lay ? { 'data-lay': lay } : {}, { id: 'main' });
const D = 1280, M = [1000, 768, 390];

/* ================= desktop (1280px) ================= */
for (const theme of [null, 'light', 'dark']) {
  const nav = winner([HTML(theme), BODY, el('nav', [], {}, { id: 'nav' })], D);
  t('rail ' + (theme || 'default') + ': fixed left column 240px wide, full height, flat, card surface', () => {
    assert.equal(nav.position.v, 'fixed'); assert.equal(nav.width.v, '240px'); assert.equal(nav['max-width'].v, '240px');
    assert.equal(nav.left.v, '0'); assert.equal(nav.top.v, '0'); assert.equal(nav.bottom.v, '0'); assert.equal(nav.height.v, 'auto');
    assert.equal(nav.transform.v, 'none'); assert.equal(nav['flex-direction'].v, 'column'); assert.equal(nav.display.v, 'flex');
    assert.equal(nav['border-radius'].v, '0'); assert.equal(nav.background.v, 'var(--card)'); assert.equal(nav['border-right'].v, '1px solid var(--line)');
    assert.equal(nav['box-shadow'].v, 'none');
  });
}
const NAVC = [HTML(), BODY, el('nav', [], {}, { id: 'nav' })];
const tab = (on, sec = 'health', theme = null) => winner([HTML(theme), BODY, el('nav', [], {}, { id: 'nav' }), el('button', ['tab'].concat(on ? ['on'] : []), { 'data-sec': sec })], D);
for (const theme of [null, 'dark']) t('rail item (' + (theme || 'light') + '): row, 8px icon gap, 44px target, pill', () => {
  const x = tab(false, 'health', theme);
  assert.equal(x['flex-direction'].v, 'row'); assert.equal(x.gap.v, '8px'); assert.equal(x['min-height'].v, '44px'); assert.equal(x['justify-content'].v, 'flex-start');
  assert.equal(x['border-radius'].v, '999px'); assert.equal(x['padding-top'].v, '8px'); assert.equal(x['padding-left'].v, '16px');
});
t('active rail item keeps the burgundy pill (light) and the dark cream pill', () => {
  assert.equal(tab(true).background.v, 'var(--pri)');
  assert.equal(tab(true, 'health', 'dark').background.v, '#F3EAD9');
});
t('label is 14px on the type scale and Profile is pushed to the bottom', () => {
  const tl = winner([HTML(), BODY, el('nav', [], {}, { id: 'nav' }), el('button', ['tab'], { 'data-sec': 'health' }), el('span', ['tl'])], D);
  assert.equal(tl['font-size'].v, '14px');
  assert.equal(tab(false, 'profile')['margin-top'].v, 'auto');
  assert.notEqual((tab(false, 'health')['margin-top'] || {}).v, 'auto');
});
t('wordmark: the header (with the Forma brand button) is pinned top-left over the rail', () => {
  const hd = winner([HTML(), BODY, el('header')], D);
  assert.equal(hd.position.v, 'fixed'); assert.equal(hd.left.v, '0'); assert.equal(hd.top.v, '0'); assert.equal(hd.width.v, '240px');
  assert.ok(+hd['z-index'].v > 40, 'header sits above the rail (z-index 40)');
});
t('body leaves 240px for the rail', () => assert.equal(winner([HTML(), BODY], D)['padding-left'].v, '240px'));
for (const lay of [null, 'today', 'stats', 'gym']) t('main (' + (lay || 'other') + '): max 1200px centred, 32px side padding, no space reserved for a bottom bar', () => {
  const m = winner([HTML(), BODY, MAIN(lay)], D);
  assert.equal(m['max-width'].v, '1200px'); assert.equal(m['margin-left'].v, 'auto'); assert.equal(m['margin-right'].v, 'auto');
  assert.equal(m['padding-left'].v, '32px'); assert.equal(m['padding-right'].v, '32px'); assert.equal(m['padding-bottom'].v, '32px');
  const mw = winner([HTML(), BODY, el('main', ['wide'], lay ? { 'data-lay': lay } : {}, { id: 'main' })], D);
  assert.equal(mw['max-width'].v, '1200px', 'main.wide (Stats) is capped at 1200 too');
});
t('main with the rest timer view open still has no 160px bottom reserve', () => assert.equal(winner([HTML(), BODYRT, MAIN('today')], D)['padding-bottom'].v, '32px'));
t('toast and Rest pill sit right of the rail, bottom aligned to 24px; a visible Rest pill lifts the toast', () => {
  const to = winner([HTML(), BODY, el('div', [], {}, { id: 'toast' })], D), tr = winner([HTML(), BODYRT, el('div', [], {}, { id: 'toast' })], D);
  assert.equal(to.left.v, 'calc(50% + 120px)'); assert.equal(to.bottom.v, '24px'); assert.equal(tr.bottom.v, '80px');
  const rt = winner([HTML(), BODY, el('button', ['rt'], {}, { id: 'rt' })], D);
  assert.equal(rt.left.v, '256px'); assert.equal(rt.bottom.v, '24px');
  const rs = winner([HTML(), BODY, el('div', [], {}, { id: 'rlsug' })], D);
  assert.equal(rs.left.v, '252px');
});
t('sub-tab strips: no fade mask when the pills fit, the fade stays when they scroll', () => {
  assert.equal(winner([HTML(), BODY, MAIN(null), el('div', ['subtabs'])], D)['mask-image'].v, 'none');
  assert.equal(winner([HTML(), BODY, MAIN(null), el('div', ['subtabs', 'fr'])], D)['mask-image'].v.startsWith('linear-gradient'), true);
  assert.equal(winner([HTML(), BODY, MAIN(null), el('div', ['subtabs', 'fl', 'fr'])], D)['mask-image'].v.startsWith('linear-gradient'), true);
});
t('every other screen: direct children capped at 720px and centred; Today, Stats and Gym home are not capped', () => {
  for (const c of [el('div', ['pl']), el('div', ['fin']), el('section'), el('h2'), el('div', ['subtabs'])]) {
    const w = winner([HTML(), BODY, MAIN(null), c], D);
    assert.equal(w['max-width'].v, '720px', c.cls.join('.') || c.tag); assert.equal(w['margin-left'].v, 'auto'); assert.equal(w['margin-right'].v, 'auto');
  }
  for (const lay of ['today', 'stats', 'gym']) for (const c of [el('div', ['tdy']), el('div', ['stx']), el('div', ['subtabs'])]) {
    const w = winner([HTML(), BODY, MAIN(lay), c], D);
    assert.notEqual((w['max-width'] || {}).v, '720px', lay + ' ' + c.cls.join('.'));
  }
});
t('Today: two columns, header across, left stack (pending, calorie card, Log meal), right stack (tiles 2-col, meals, Finish day) with 12px gaps', () => {
  const tdy = winner([HTML(), BODY, MAIN('today'), el('div', ['tdy'])], D);
  assert.equal(tdy.display.v, 'grid'); assert.equal(tdy['grid-template-columns'].v, 'repeat(2,minmax(0,1fr))'); assert.equal(tdy.gap.v, '12px');
  assert.equal(winner([HTML(), BODY, MAIN('today'), el('div', ['tdy']), el('div', ['dbg'])], D)['grid-column'].v, '1/-1');
  for (const k of ['tdcl', 'tdcr']) {
    const c = winner([HTML(), BODY, MAIN('today'), el('div', ['tdy']), el('div', [k])], D);
    assert.equal(c.display.v, 'flex'); assert.equal(c['flex-direction'].v, 'column'); assert.equal(c.gap.v, '12px');
    const card = winner([HTML(), BODY, MAIN('today'), el('div', ['tdy']), el('div', [k]), el('div', ['card'])], D);
    assert.equal(card['margin-bottom'].v, '0', k + ' cards add no margin on top of the gap');
  }
  const g = winner([HTML(), BODY, MAIN('today'), el('div', ['tdy']), el('div', ['tdcr']), el('div', ['tdg'])], D);
  assert.equal(g.display.v, 'grid'); assert.equal(g['grid-template-columns'].v, 'repeat(2,minmax(0,1fr))'); assert.equal(g.gap.v, '12px');
});
t('Stats: full width diary and main chart first, then secondary cards in 2 columns', () => {
  const stx = winner([HTML(), BODY, MAIN('stats'), el('div', ['stx'])], D);
  assert.equal(stx.display.v, 'grid'); assert.equal(stx['grid-template-columns'].v, 'repeat(2,minmax(0,1fr))'); assert.equal(stx.gap.v, '12px');
  const ch = (...c) => winner([HTML(), BODY, MAIN('stats'), el('div', ['stx']), ...c], D);
  assert.equal(ch(el('div', ['card', 'wkdy']))['grid-column'].v, '1/-1');
  assert.equal(ch(el('div', ['card', 'cpd']))['grid-column'].v, '1/-1');
  assert.equal(ch(el('div', ['card', 'wkdy']))['margin-bottom'].v, '0');
  const ord = (c) => +(ch(c).order || { v: 0 }).v;
  assert.ok(ord(el('h3', ['sxt', 'mb8'], {}, { first: true })) < ord(el('div', ['row', 'nw', 'mb16'])), 'title before week nav');
  assert.ok(ord(el('div', ['row', 'nw', 'mb16'])) < ord(el('div', ['card', 'wkdy'])), 'week nav before diary');
  assert.ok(ord(el('div', ['card', 'wkdy'])) < ord(el('div', ['card', 'cpd'])), 'diary before main chart');
  assert.ok(ord(el('div', ['card', 'cpd'])) < 0, 'main chart before every unordered item');
  const g2 = ch(el('div', ['g2']));
  assert.equal(g2.display.v, 'contents');
  const sec = winner([HTML(), BODY, MAIN('stats'), el('div', ['stx']), el('div', ['g2']), el('div', ['card'])], D);
  assert.equal(sec['grid-column'].v, 'auto'); assert.equal(sec['margin-bottom'].v, '0');
  assert.ok(+(sec.order || { v: 0 }).v >= 0, 'secondary cards stay after the main chart');
  assert.equal(ord(el('div', ['card', 'wkcu'])), 0);
});
t('Gym home: two columns, today card and week strip left, links right', () => {
  const gh = winner([HTML(), BODY, MAIN('gym'), el('div', [], {}, { id: 'gout' }), el('div', ['gh'])], D);
  assert.equal(gh.display.v, 'grid'); assert.equal(gh['grid-template-columns'].v, 'repeat(2,minmax(0,1fr))'); assert.equal(gh.gap.v, '12px');
  for (const k of ['ghl', 'ghr']) {
    const c = winner([HTML(), BODY, MAIN('gym'), el('div', [], {}, { id: 'gout' }), el('div', ['gh']), el('div', [k])], D);
    assert.equal(c.display.v, 'flex'); assert.equal(c['flex-direction'].v, 'column'); assert.equal(c.gap.v, '12px');
    assert.equal(winner([HTML(), BODY, MAIN('gym'), el('div', [], {}, { id: 'gout' }), el('div', ['gh']), el('div', [k]), el('div', ['card', 'gmb16'])], D)['margin-bottom'].v, '0');
  }
});
t('Gym screens that are not the home (calendar, routine) stay a 720px column', () => {
  assert.equal(winner([HTML(), BODY, MAIN(null), el('div', [], {}, { id: 'gout' })], D)['max-width'].v, '720px');
});

/* ================= below 1024px: the old rules still win ================= */
for (const w of M) {
  const nav = winner(NAVC, w);
  t(w + 'px: floating bottom bar, not a rail', () => {
    assert.equal(nav.position.v, 'fixed'); assert.equal(nav.left.v, '50%'); assert.equal(nav.transform.v, 'translateX(-50%)');
    assert.equal(nav.width.v, 'min(480px,calc(100% - 32px))'); assert.equal(nav.height.v, '54px'); assert.equal(nav['border-radius'].v, '27px');
    assert.equal(nav.bottom.v, 'calc(25px + env(safe-area-inset-bottom,0px))'); assert.ok(!nav.top && !nav['flex-direction'], 'no top or column direction');
    assert.ok(nav.background.v.startsWith('color-mix'), 'translucent bar surface');
  });
  t(w + 'px: bottom bar tabs keep icon over label', () => {
    const x = winner([HTML(), BODY, el('nav', [], {}, { id: 'nav' }), el('button', ['tab'], { 'data-sec': 'profile' })], w);
    assert.equal(x['flex-direction'].v, 'column'); assert.equal(x.gap.v, '2px'); assert.ok(!x['margin-top']);
  });
  t(w + 'px: header, body and main unchanged (bottom padding clears the bar)', () => {
    assert.equal(winner([HTML(), BODY, el('header')], w).position, undefined);
    assert.equal((winner([HTML(), BODY], w)['padding-left'] || {}).v, undefined);
    const m = winner([HTML(), BODY, MAIN('today')], w);
    assert.equal(m['max-width'].v, '1120px'); assert.ok(/^calc\(96px/.test(m['padding-bottom'].v), m['padding-bottom'].v);
    assert.equal(winner([HTML(), BODYRT, MAIN('today')], w)['padding-bottom'].v, 'calc(160px + env(safe-area-inset-bottom,0px))');
    assert.equal((winner([HTML(), BODY, MAIN(null), el('div', ['pl'])], w)['max-width'] || {}).v, undefined);
  });
  t(w + 'px: toast, Rest pill and reminder suggestion keep the bottom bar offsets', () => {
    const to = winner([HTML(), BODY, el('div', [], {}, { id: 'toast' })], w);
    assert.equal(to.left.v, '50%'); assert.equal(to.bottom.v, 'calc(95px + env(safe-area-inset-bottom,0px))');
    assert.equal(winner([HTML(), BODYRT, el('div', [], {}, { id: 'toast' })], w).bottom.v, 'calc(157px + env(safe-area-inset-bottom,0px))');
    const rt = winner([HTML(), BODY, el('button', ['rt'], {}, { id: 'rt' })], w);
    assert.equal(rt.left.v, '16px'); assert.equal(rt.bottom.v, 'calc(97px + env(safe-area-inset-bottom,0px))');
    assert.equal(winner([HTML(), BODY, el('div', [], {}, { id: 'rlsug' })], w).left.v, '12px');
  });
  t(w + 'px: Today is the old flex column, wrappers and Gym wrappers add no box, tiles stay 2 columns', () => {
    const tdy = winner([HTML(), BODY, MAIN('today'), el('div', ['tdy'])], w);
    assert.equal(tdy.display.v, 'flex'); assert.equal(tdy['flex-direction'].v, 'column'); assert.equal(tdy.gap.v, '12px');
    for (const k of ['tdcl', 'tdcr']) {
      const c = winner([HTML(), BODY, MAIN('today'), el('div', ['tdy']), el('div', [k])], w);
      assert.equal(c.display.v, 'contents'); assert.ok(!c['flex-direction']);
      assert.equal(winner([HTML(), BODY, MAIN('today'), el('div', ['tdy']), el('div', [k]), el('div', ['card'])], w)['margin-top'].v, '0', 'cards keep margin 0 as direct .tdy children did');
    }
    assert.equal(winner([HTML(), BODY, MAIN('today'), el('div', ['tdy']), el('div', ['dbg'])], w)['grid-column'], undefined);
    const g = winner([HTML(), BODY, MAIN('today'), el('div', ['tdy']), el('div', ['tdcr']), el('div', ['tdg'])], w);
    assert.equal(g['grid-template-columns'].v, 'repeat(2,minmax(0,1fr))'); assert.equal(g.gap.v, '12px');
    for (const k of ['gh', 'ghl', 'ghr']) assert.equal(winner([HTML(), BODY, MAIN('gym'), el('div', [], {}, { id: 'gout' }), el('div', [k])], w).display.v, 'contents');
  });
  t(w + 'px: Stats keeps the old block flow and the sub-tab fade mask', () => {
    const stx = winner([HTML(), BODY, MAIN('stats'), el('div', ['stx'])], w);
    assert.ok(!stx.display && !stx['grid-template-columns']);
    assert.equal(winner([HTML(), BODY, MAIN('stats'), el('div', ['stx']), el('div', ['g2'])], w).display.v, 'grid');
    assert.ok(!winner([HTML(), BODY, MAIN('stats'), el('div', ['stx']), el('div', ['card', 'cpd'])], w).order);
    assert.ok(winner([HTML(), BODY, MAIN(null), el('div', ['subtabs'])], w)['mask-image'].v.startsWith('linear-gradient'));
  });
}
t('768px: the existing two column tile grid still wins', () => {
  const g = winner([HTML(), BODY, MAIN('today'), el('div', ['tdy']), el('div', ['tdcr']), el('div', ['tdg'])], 768);
  assert.equal(g.display.v, 'grid'); assert.equal(g['grid-template-columns'].v, 'repeat(2,minmax(0,1fr))');
});
t('every rule added for the rail lives inside @media(min-width:1024px), after the marker comment', () => {
  const a = css.indexOf('forma-v185 tanda 7 A9'); assert.ok(a > 0);
  const tail = parseCss(css.slice(css.lastIndexOf('/*', a))).rules;
  assert.ok(tail.length > 20, 'found the block');
  assert.ok(tail.every(r => r.ctx === '@media(min-width:1024px)|'), 'all in the desktop media query');
});

/* ================= fake DOM: nav render in English and Spanish ================= */
function fnSrc(name) { const i = js.indexOf('function ' + name + '('); let d = 0; for (let k = js.indexOf('{', i); k < js.length; k++) { if (js[k] === '{') d++; else if (js[k] === '}' && --d === 0) return js.slice(i, k + 1); } }
const sections = js.slice(js.indexOf('const SECTIONS=['), js.indexOf('const SECMAP='));
const dict = {}; for (const k of ['Health', 'Finance', 'Planner', 'Profile']) { const m = new RegExp('"' + k + '":"([^"]*)"').exec(js); assert.ok(m, 'es dictionary has ' + k); dict[k] = m[1]; }
function renderNav(active, es) {
  const nav = { innerHTML: '' };
  const f = new Function('$', 'S', 'ICO', 'modsSecOk', 'bkNotice', 'today', 'bkEvery', 'bkHas', 'sec', sections + fnSrc('navBar') + ';navBar();return nav;'.replace('return nav', 'return 0'));
  f(() => nav, {}, new Proxy({}, { get: () => '<svg></svg>' }), k => k !== 'study', () => false, () => '2026-01-01', () => 7, () => false, active);
  const tabs = [...nav.innerHTML.matchAll(/<button class="tab ([^"]*)" data-sec="(\w+)"( aria-current="page")?>.*?<span class="tl">([^<]*)<\/span><\/button>/g)];
  return tabs.map(m => ({ on: m[1].includes('on'), sec: m[2], cur: !!m[3], label: es ? (dict[m[4]] || m[4]) : m[4] }));
}
for (const [lang, labels] of [['en', ['Health', 'Finance', 'Planner', 'Profile']], ['es', ['Salud', 'Finanzas', 'Planner', 'Perfil']]]) {
  t('nav render (' + lang + '): four buttons in order with the same labels, aria-current on the active one only', () => {
    for (const active of ['health', 'finance', 'planner', 'profile']) {
      const r = renderNav(active, lang === 'es');
      assert.deepEqual(r.map(x => x.label), labels); assert.deepEqual(r.map(x => x.sec), ['health', 'finance', 'planner', 'profile']);
      assert.deepEqual(r.filter(x => x.cur).map(x => x.sec), [active]); assert.deepEqual(r.filter(x => x.on).map(x => x.sec), [active]);
    }
  });
}
t('nav items are real <button> elements (focusable, Enter and Space work) and Profile is last in the markup', () => {
  const src = fnSrc('navBar'); assert.ok(src.includes('<button class="tab ') && !/tabindex="-1"/.test(src));
  assert.ok(/\.tab:focus-visible|:focus-visible/.test(css), 'a focus-visible style exists');
});

/* ================= markup contracts the CSS relies on ================= */
t('Today markup: .tdcl holds pending, calorie card and Log meal; .tdcr holds tiles, meals and Finish day', () => {
  const a = js.indexOf('today(){'), b = js.indexOf('plan(){', a), s = js.slice(a, b);
  const l = s.indexOf('<div class="tdcl">'), r = s.indexOf('<div class="tdcr">');
  assert.ok(s.indexOf('class="dbg"') < l && l < s.indexOf('todoPendCard(d)') && s.indexOf('todoPendCard(d)') < s.indexOf('bt-hero tdc') && s.indexOf('bt-hero tdc') < s.indexOf('tdlog') && s.indexOf('tdlog') < r);
  assert.ok(r < s.indexOf('class="tdg"') && s.indexOf('class="tdg"') < s.indexOf('data-a="lgmo"') && s.indexOf('data-a="lgmo"') < s.indexOf('tdfin'));
  assert.ok(s.trimEnd().endsWith('</details></div></div>${dashModals()}`},'), 'tdcr and tdy are closed');
  assert.equal((s.match(/<div class="tdcl">/g) || []).length, 1);
});
t('Stats markup: diary, main chart and catch-up cards carry the classes the CSS targets', () => {
  assert.ok(js.includes('<div class="card wkdy"><h3 class="tc dtl">My weekly diary')); assert.ok(js.includes('<div class="card cpd"><h3>Calories per day'));
  assert.ok(js.includes('<div class="card wkcu"><h3>Catch-up plan'));
});
t('Gym home markup: .gh > .ghl (alerts, today card, week strip) + .ghr (recovery, links)', () => {
  const a = js.indexOf('function gHomeHtml'), b = js.indexOf('/* Leaving the wizard', a), s = js.slice(a, b);
  const i = s.indexOf('return`<div class="gh"><div class="ghl">'); assert.ok(i > 0);
  const r = s.slice(i);
  assert.ok(r.indexOf('galhtml(1)') < r.indexOf('class="gwk"') && r.indexOf('class="gwk"') < r.indexOf('<div class="ghr">') && r.indexOf('<div class="ghr">') < r.indexOf('grecCard()') && r.indexOf('grecCard()') < r.indexOf('data-a="ggo"'));
  assert.ok(r.trimEnd().endsWith('</div></div></div></div>`}'));
});
t('render() and the gym view set main[data-lay] (today, stats, gym) and clear it elsewhere', () => {
  assert.ok(js.includes("if(fail||(legacy!='today'&&legacy!='stats'))delete m.dataset.lay;else m.dataset.lay=legacy;"));
  assert.ok(js.includes("mm.dataset.lay='gym'") && js.includes("delete mm.dataset.lay"));
});
console.log('\n' + n + ' checks passed');
