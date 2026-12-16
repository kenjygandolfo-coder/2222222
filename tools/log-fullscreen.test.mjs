/* Dev-only test for the full-screen Log a meal panel (forma-v164). #logroot fills the visible viewport, the header and the search stay pinned,
   the panel height follows window.visualViewport (on-screen keyboard) and focusing an input keeps it visible.
   Run: node tools/log-fullscreen.test.mjs */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const js = html.split('<script>').pop().split('</script>')[0];
const css = html.slice(html.indexOf('<style'), html.indexOf('</style>'));
let n = 0;
const t = (name, f) => { try { f() } catch (e) { e.message = name + ': ' + e.message; throw e } n++; console.log('ok - ' + name) };
const fn = name => { const i = js.indexOf('function ' + name + '('); assert.ok(i >= 0, name); let d = 0; for (let k = js.indexOf('{', i); k < js.length; k++) { if (js[k] == '{') d++; else if (js[k] == '}' && --d == 0) return js.slice(i, k + 1) } };
const rule = sel => { const i = css.indexOf('\n' + sel + '{'); assert.ok(i >= 0, 'css rule ' + sel); return css.slice(i, css.indexOf('}', i)) };

t('(a) the panel is full screen: visible-viewport height, no 90dvh, no rounded top', () => {
  const m = rule('.glgm.tdsh'), c = rule('.tdsh .glgc');
  assert.ok(/height:var\(--vvh,100dvh\)/.test(m) && /inset:var\(--vvt,0px\) 0 auto/.test(m), 'follows --vvh/--vvt, 100dvh fallback');
  assert.ok(/height:100%/.test(c) && /width:100%/.test(c) && /border-radius:0/.test(c) && /overflow-y:auto/.test(c) && /env\(safe-area-inset-bottom/.test(c), 'panel fills it and scrolls inside');
  assert.ok(!/90dvh|90vh|16px 16px 0 0|align-items:flex-end/.test(m + c), 'old bottom sheet geometry is gone');
  assert.ok(/env\(safe-area-inset-top/.test(rule('.tdsh h3')), 'header clears the notch');
  assert.ok(/min-height:44px/.test(rule('.tdsh .gx')) && /position:sticky/.test(rule('.tdsh h3')), 'close >= 44px, header pinned');
});

t('(b) the search is pinned under the header and the list is not capped at 192px in this panel', () => {
  assert.ok(/position:sticky/.test(rule('.tdsh .lfq')) && /top:calc\(44px/.test(rule('.tdsh .lfq')) && /background:var\(--card\)/.test(rule('.tdsh .lfq')));
  assert.ok(/<label class="f lfq lfs">.*<input id="fq" type="search" placeholder="Search foods"/.test(fn('logHtml')), 'search label carries .lfq');
  assert.ok(/max-height:none/.test(rule('.tdsh .fl')), 'list uses the available height');
  assert.ok(/\.fl\{max-height:192px\}/.test(css), 'other lists keep their cap');
  assert.equal((html.match(/class="[^"]*\btdsh\b/g) || []).length, 1, 'only #logroot (Log a meal) uses .tdsh; Quick log moved to the bottom sheet component in forma-v195');
  assert.ok(!/function qlHtml|function qlMount/.test(html) && html.includes('SHP.ql={'), 'Quick log is the SHP.ql panel of the bottom sheet, no longer drawn into #logroot');
});

const run = (vv) => {
  const style = { props: {}, setProperty(k, v) { this.props[k] = v } };
  const win = vv === undefined ? {} : { visualViewport: vv };
  const ctx = vm.createContext({ window: win, document: { documentElement: { style } } });
  vm.runInContext(fn('vvSync') + fn('vvBind') + ';this.vvSync=vvSync;this.vvBind=vvBind', ctx);
  return { ctx, style };
};
t('(c) visualViewport resize updates --vvh / --vvt, and nothing breaks without it', () => {
  const L = {}, vv = { height: 800, offsetTop: 0, addEventListener(e, f) { L[e] = f } };
  const { ctx, style } = run(vv);
  ctx.vvBind(); ctx.vvBind(); ctx.vvSync();
  assert.equal(style.props['--vvh'], '800px');
  assert.ok(L.resize && L.scroll, 'listens to resize and scroll');
  vv.height = 400; vv.offsetTop = 12; L.resize();
  assert.equal(style.props['--vvh'], '400px'); assert.equal(style.props['--vvt'], '12px');
  const none = run(undefined); none.ctx.vvBind(); none.ctx.vvSync(); assert.equal(Object.keys(none.style.props).length, 0);
  assert.ok(fn('logMount').includes('vvBind();vvSync()'), 'bound when the panel opens');
});

t('(d) focusing #fq pins the search under the header and scrolls the field into view', () => {
  const m = /document\.addEventListener\('focusin',[^\n]*getElementById\('logroot'\)[^\n]*\n/.exec(js); assert.ok(m, 'focusin listener');
  let handler; const calls = [];
  const card = { scrollTop: 0 }, label = { offsetTop: 150 }, h3 = { offsetHeight: 44 };
  const inp = { id: 'fq', closest: s => s == '#logroot' ? {} : s == '.glgc' ? card : s == 'label' ? label : null, scrollIntoView: o => calls.push(o) };
  const ctx = vm.createContext({ document: { addEventListener: (e, f) => { if (e == 'focusin') handler = f }, getElementById: id => id == 'logroot' ? {} : id == 'logt' ? h3 : null } });
  vm.runInContext(m[0], ctx);
  handler({ target: inp });
  assert.equal(card.scrollTop, 106, 'search scrolled to just under the header');
  assert.equal(JSON.stringify(calls), '[{"block":"nearest"}]');
  calls.length = 0; handler({ target: { id: 'qty', closest: s => s == '#logroot' ? {} : s == '.glgc' ? card : null, scrollIntoView: o => calls.push(o) } });
  assert.equal(calls.length, 1, 'other inputs scroll into view too');
  calls.length = 0; handler({ target: { id: 'x', closest: () => null, scrollIntoView: o => calls.push(o) } });
  assert.equal(calls.length, 0, 'inputs outside the panel are ignored');
});

t('(e) ids, handlers and closing are intact', () => {
  const h = fn('logHtml');
  for (const id of ['logt', 'fq', 'fl', 'ft', 'fw', 'qty', 'ml', 'dq']) assert.ok(h.includes('id="' + id + '"'), id);
  for (const a of ['logx', 'mpload', 'lm', 'ftog', 'est', 'lsave']) assert.ok(h.includes('data-a="' + a + '"'), a);
  assert.ok(!h.includes('data-a="add"'), 'Pick has no Add to day');
  assert.ok(js.includes("else if(a=='logx')logo=false;"));
  for (const f of ['lockSync', 'histOpen']) assert.ok(fn(f).includes('#logroot .glgm'), f);
  assert.ok(js.includes("[data-a=logx]") && js.includes('#logroot [data-a=logx]'), 'Back / Escape click the X');
  assert.ok(/html\.glgo #mpp\{z-index:var\(--z-rt\)\}/.test(css) && /--z-rt:210;/.test(css), 'plan popup above the panel (z-index scale token --z-rt = 210)');
});
console.log('PASS: ' + n + ' log-fullscreen checks.');
