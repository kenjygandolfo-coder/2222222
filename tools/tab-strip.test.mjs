/* Dev-only test for the .subtabs strips (tanda 6b, forma-v183): the active tab is scrolled into the middle after every render,
   edge fades show only on the side that has more tabs, and reduced motion skips the smooth scroll.
   Loads the real subtabsEdges / subtabsFit from index.html. Run: node tools/tab-strip.test.mjs */
import assert from 'node:assert/strict';
import fs from 'node:fs';
const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const js = html.split('<script>').pop().split('</script>')[0];
const css = html.slice(html.indexOf('<style'), html.indexOf('</style>'));
let n = 0;
const t = (name, f) => { try { f() } catch (e) { e.message = name + ': ' + e.message; throw e } n++ };
function fn(name) {
  const i = js.indexOf('\nfunction ' + name + '(');
  assert.ok(i >= 0, 'function not found: ' + name);
  let d = 0;
  for (let k = js.indexOf('{', i); k < js.length; k++) { if (js[k] === '{') d++; else if (js[k] === '}' && --d === 0) return js.slice(i + 1, k + 1) }
  throw new Error('unbalanced ' + name);
}
const U = new Function(fn('subtabsEdges') + '\n' + fn('subtabsFit') + '\nreturn{subtabsEdges,subtabsFit}')();

/* a fake strip: 7 tabs of 100px in a 300px viewport */
function strip(active, o = {}) {
  const cls = new Set(), L = {};
  const tabs = Array.from({ length: o.count || 7 }, (_, i) => ({ offsetLeft: i * (o.w || 100), offsetWidth: o.w || 100, on: i == active }));
  const el = {
    clientWidth: o.cw || 300, scrollWidth: (o.count || 7) * (o.w || 100), scrollLeft: o.left || 0, calls: [],
    classList: { toggle: (c, v) => v ? cls.add(c) : cls.delete(c), has: c => cls.has(c) },
    querySelector: s => s == '.stb.on' ? tabs.find(x => x.on) || null : null,
    addEventListener: (e, f) => { L[e] = f },
    scrollTo(a) { el.calls.push(a); el.scrollLeft = a.left },
    fire: () => L.scroll && L.scroll(),
  };
  return el;
}
const root = els => ({ querySelectorAll: s => s == '.subtabs' ? els : [] });

t('the last tab ends up centered, clamped to the scroll range', () => {
  const el = strip(6); U.subtabsFit(root([el]), true, null);
  assert.equal(el.scrollLeft, 400, 'max scroll = 700 - 300');
  const e2 = strip(4); U.subtabsFit(root([e2]), true, null);
  assert.equal(e2.scrollLeft, 400 + 50 - 150, 'tab 4 center (450) at viewport center (150)');
});
t('the first tab stays at zero and a tab in the middle is centered', () => {
  const a = strip(0); U.subtabsFit(root([a]), true, null); assert.equal(a.scrollLeft, 0);
  const b = strip(3); U.subtabsFit(root([b]), true, null); assert.equal(b.scrollLeft, 200);
});
t('fades: only the side that has more tabs', () => {
  const a = strip(0); U.subtabsFit(root([a]), true, null);
  assert.ok(!a.classList.has('fl') && a.classList.has('fr'), 'at the start: right fade only');
  const b = strip(3); U.subtabsFit(root([b]), true, null);
  assert.ok(b.classList.has('fl') && b.classList.has('fr'), 'middle: both');
  const c = strip(6); U.subtabsFit(root([c]), true, null);
  assert.ok(c.classList.has('fl') && !c.classList.has('fr'), 'at the end: left fade only');
  const d = strip(1, { count: 3 }); U.subtabsFit(root([d]), true, null);
  assert.ok(!d.classList.has('fl') && !d.classList.has('fr'), 'everything fits: no fade');
});
t('manual scrolling updates the fades', () => {
  const el = strip(0); U.subtabsFit(root([el]), true, null);
  el.scrollLeft = 150; el.fire(); assert.ok(el.classList.has('fl') && el.classList.has('fr'));
  el.scrollLeft = 400; el.fire(); assert.ok(el.classList.has('fl') && !el.classList.has('fr'));
  el.scrollLeft = 0; el.fire(); assert.ok(!el.classList.has('fl') && el.classList.has('fr'));
});
t('re-rendering keeps the old scroll position, then glides to the active tab unless motion is reduced', () => {
  const a = strip(5); U.subtabsFit(root([a]), false, 20);
  assert.deepEqual(a.calls, [{ left: 400, behavior: 'smooth' }]);
  const b = strip(5); U.subtabsFit(root([b]), true, 20);
  assert.equal(b.calls.length, 0, 'no animation when reduced motion'); assert.equal(b.scrollLeft, 400);
});
t('every strip on the page is handled and the scroll listener is added once', () => {
  const a = strip(6), b = strip(0); let adds = 0; const add = a.addEventListener; a.addEventListener = (...x) => { adds++; add(...x) };
  U.subtabsFit(root([a, b]), true, null); U.subtabsFit(root([a, b]), true, null);
  assert.equal(a.scrollLeft, 400); assert.equal(b.scrollLeft, 0); assert.equal(adds, 1);
});
t('a strip without an active tab is left alone', () => {
  const el = strip(-1, { left: 120 }); U.subtabsFit(root([el]), true, null); assert.equal(el.scrollLeft, 120);
});
t('render() fits the strips after every render, wraps the section in the error boundary and the CSS fades use classes', () => {
  const r = js.slice(js.indexOf('function render(){'), js.indexOf('history.replaceState({modal:0'));
  assert.ok(r.includes('subtabsFit(document,subtabsReduce(),spl)'), 'fit call');
  assert.ok(r.includes('try{if(sec==\'profile\')') && r.includes('}catch(err){fail=1;'), 'error boundary');
  assert.ok(/\.subtabs\{--fl:0;--fr:0;-webkit-mask-image:linear-gradient\(to right,transparent 0,#000 calc\(var\(--fl\)\*28px\),#000 calc\(100% - var\(--fr\)\*28px\),transparent 100%\);mask-image:/.test(css), 'mask rule');
  assert.ok(css.includes('.subtabs.fl{--fl:1}') && css.includes('.subtabs.fr{--fr:1}'));
  assert.equal((js.match(/class="subtabs"/g) || []).length, 1, 'one strip builder, so every strip goes through subRow');
  assert.ok(js.includes("matchMedia('(prefers-reduced-motion: reduce)')"));
});
console.log('tab-strip ok (' + n + ')');
