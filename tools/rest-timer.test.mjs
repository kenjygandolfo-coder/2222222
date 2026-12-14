/* Dev-only test for the full-screen rest timer (forma-v161). The rest timer block of index.html runs in a vm with a
   tiny DOM and a controllable clock. Run: node tools/rest-timer.test.mjs */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const js = html.split('<script>').pop().split('</script>')[0];
const css = html.slice(html.indexOf('<style'), html.indexOf('</style>'));
let n = 0;
const t = (name, f) => { try { f() } catch (e) { e.message = name + ': ' + e.message; throw e } n++; console.log('ok - ' + name) };

const a0 = js.indexOf('let RT=null'), a1 = js.indexOf('(function(){const r=S.gym&&S.gym.rest;');
assert.ok(a0 > 0 && a1 > a0, 'rest timer block found');
const fmtLine = js.slice(js.indexOf('const fmtT='), js.indexOf('\n', js.indexOf('const fmtT=')));
const block = js.slice(a0, js.indexOf('\n', a1));

function make(opts = {}) {
  const clock = { now: 1700000000000 };
  const els = {};
  const el = id => els[id] || (els[id] = { id, hidden: false, textContent: '', innerHTML: '', dataset: {}, attrs: {}, cls: new Set(), focus() {}, setAttribute(k, v) { this.attrs[k] = v }, classList: { toggle: (c, on) => { on ? els[id].cls.add(c) : els[id].cls.delete(c) }, add: c => els[id].cls.add(c), remove: c => els[id].cls.delete(c) }, querySelector: () => null });
  const inputs = opts.inputs || {};
  const doc = {
    hidden: false, body: { classList: { toggle() {}, add() {}, remove() {} } },
    activeElement: null, contains: () => false, listeners: {},
    addEventListener(e, f) { (this.listeners[e] = this.listeners[e] || []).push(f) },
    getElementById: id => (id.startsWith('lw') || id.startsWith('lr')) ? (inputs[id] !== undefined ? { value: String(inputs[id]) } : null) : (id == 'restroot' || id == 'rtct' ? el(id) : els[id] || ((id == 'rtt' || id == 'rtmr' || id == 'rtma' || id == 'rtmdt' || id == 'rtml' || id == 'rtmu' || id == 'rtmgo' || id == 'rtlv') && els.restroot && els.restroot.innerHTML ? el(id) : null)),
  };
  const calls = { hist: 0, lock: 0, save: 0, beep: 0, vib: [] };
  const S = { gym: { unit: 'kg', wl: {}, rest: opts.rest } };
  const Dt = class extends Date { static now() { return clock.now } };
  const ctx = vm.createContext({
    Date: Dt, Math, JSON, Number, document: doc, window: { addEventListener() {} },
    $: s => el(s.slice(1)), S, save: () => { calls.save++ }, esc: x => String(x).replace(/&/g, '&amp;').replace(/</g, '&lt;'),
    ic: n => '<i>' + n + '</i>', GUNIT: () => 'kg', gPlan: () => [[0, 'Upper A']], gsets: e => e.s, gLogRir: e => [1, 1, 1, 0], gLastSets: () => opts.last === undefined ? [[40, 9], [40, 9], [40, 8], [40, 8]] : opts.last,
    gcur: () => [{ j: 0, n: 'Bench press', e: { s: 4 } }, { j: 1, n: 'Row', e: { s: 3 } }], glg: 0, glgD: '2026-12-18', today: () => '2026-12-18',
    histPush: () => { calls.hist++ }, lockSync: () => { calls.lock++ }, matchMedia: () => ({ matches: !!opts.reduce }),
    setInterval: () => 1, clearInterval() {}, setTimeout: () => 1, requestAnimationFrame: () => 7, navigator: { vibrate: p => { calls.vib.push(p) } },
  });
  vm.runInContext(fmtLine + '\n' + block + '\n;globalThis.__r={rtStart,rtAdj,rtStop,rtView,rtDraw,rtCtx,rtLeft,rtGo,ringDot,rtResume,get RT(){return RT},get open(){return rtOpen}}', ctx);
  return { r: ctx.__r, clock, els, el, doc, calls, S, ctx };
}
const it = { j: 0, n: 'Bench press', e: { s: 4 } };

t('(i) ringDot: 12 o clock at 0, clockwise quarter turns, clamped', () => {
  const { r } = make();
  const near = (p, x, y) => { assert.ok(Math.abs(p.x - x) < 1e-9 && Math.abs(p.y - y) < 1e-9, JSON.stringify(p) + ' vs ' + x + ',' + y) };
  near(r.ringDot(0, 130, 150, 150), 150, 20);
  near(r.ringDot(0.25, 130, 150, 150), 280, 150);
  near(r.ringDot(0.5, 130, 150, 150), 150, 280);
  near(r.ringDot(0.75, 130, 150, 150), 20, 150);
  near(r.ringDot(1, 130, 150, 150), 150, 20);
  near(r.ringDot(-3, 130, 150, 150), 150, 20);
  near(r.ringDot(9, 130, 150, 150), 150, 20);
  near(r.ringDot(NaN, 130, 150, 150), 150, 20);
});

t('(a) starting rest opens the full-screen dialog with the series context', () => {
  const m = make({ inputs: { lw0_0: 40, lr0_0: 8, lw0_1: 42.5, lr0_1: 8 } });
  const c = m.r.rtCtx(it);
  assert.equal(c.set, 1); assert.equal(c.total, 4); assert.equal(c.sess, 'Upper A');
  m.r.rtStart('Bench press', 90, true, null, c);
  const h = m.el('restroot').innerHTML;
  assert.ok(m.r.open, 'overlay open');
  for (const s of ['role="dialog"', 'aria-modal="true"', 'aria-labelledby="rtmn"', 'Upper A', 'Set 1/4', 'Bench press', '40 kg × 8 reps · RIR 1', 'role="timer"', 'id="rtmdt"', 'id="rtma"', '>Rest<', 'until your next set', 'Up next', 'Set 2 · 42.5 kg × 8 reps', 'Last time: 9 reps', '+15 s', 'Skip rest', 'data-a="rtc" aria-label="Close"', 'aria-live="polite"'])
    assert.ok(h.includes(s), 'missing ' + s);
  assert.equal(m.calls.hist, 1, 'one history entry');
  assert.ok(m.calls.lock >= 1, 'lockSync');
  assert.equal(m.el('rtt').textContent, '1:30');
  assert.equal(m.S.gym.rest.act, 1); assert.equal(m.S.gym.rest.ctx.set, 1);
});

t('(a) the third tap on the same exercise is Set 3/4; no last-time data hides that text', () => {
  const m = make({ last: null });
  let c = m.r.rtCtx(it); m.r.rtStart('Bench press', 90, true, null, c); m.r.rtStop();
  c = m.r.rtCtx(it); m.r.rtStart('Bench press', 90, true, null, c); m.r.rtStop();
  c = m.r.rtCtx(it); assert.equal(c.set, 3);
  m.r.rtStart('Bench press', 90, true, null, c);
  const h = m.el('restroot').innerHTML;
  assert.ok(h.includes('Set 3/4') && h.includes('Set 4') && !h.includes('Last time'), 'no Last time without data');
});

t('(a) last set offers the next exercise when the timer ends', () => {
  const m = make({ rest: { ctx: { n: 'Bench press', sess: 'Upper A', day: '2026-12-18', set: 3 }, t: 1700000000000 } });
  const c = m.r.rtCtx(it);
  assert.equal(c.set, 4); assert.equal(JSON.stringify(c.nx), JSON.stringify({ j: 1, n: 'Row' }));
  m.r.rtStart('Bench press', 60, true, null, c);
  assert.ok(m.el('restroot').innerHTML.includes('Row'), 'next exercise in the up next card');
  m.clock.now += 61000; m.r.rtDraw();
  assert.equal(m.el('rtmgo').textContent, 'Next exercise'); assert.equal(m.el('rtmgo').dataset.a, 'rtgo');
  assert.equal(m.el('rtt').textContent, 'GO');
});

t('(b) remaining time comes from endAt: hidden for 60 s, visible again shows the real value', () => {
  const m = make();
  m.r.rtStart('Bench press', 90, true, null, m.r.rtCtx(it));
  m.doc.hidden = true; m.clock.now += 60000; /* no timers run while hidden */
  assert.equal(m.el('rtt').textContent, '1:30', 'stale while hidden');
  m.doc.hidden = false; for (const f of m.doc.listeners.visibilitychange) f();
  assert.equal(m.el('rtt').textContent, '0:30');
  assert.equal(m.r.rtLeft(), 30);
  assert.equal(m.el('rtma').attrs['stroke-dasharray'].split(' ')[0] > 0, true);
});

t('(b) never negative, ends once with GO and Set N of M, +15 s starts a new rest', () => {
  const m = make();
  m.r.rtStart('Bench press', 30, true, null, m.r.rtCtx(it));
  m.clock.now += 3600000; m.r.rtResume();
  assert.equal(m.r.rtLeft(), 0);
  assert.equal(m.el('rtt').textContent, 'GO'); assert.equal(m.el('rtml').textContent, '');
  assert.equal(m.el('rtmu').textContent, 'Set 2 of 4'); assert.equal(m.el('rtmgo').textContent, 'Start set 2');
  assert.ok(m.el('rtmr').cls.has('done'));
  assert.equal(m.calls.vib.length, 1, 'vibrates once'); m.r.rtDraw(); assert.equal(m.calls.vib.length, 1);
  m.r.rtAdj(15); assert.equal(m.r.rtLeft(), 15); assert.ok(!m.el('rtmr').cls.has('done'));
  assert.equal(m.el('rtt').textContent, '0:15');
});

t('X closes only the view, the rest keeps running, the chip reopens it, state persists', () => {
  const m = make();
  m.r.rtStart('Bench press', 90, true, null, m.r.rtCtx(it));
  m.r.rtView(false);
  assert.equal(m.el('restroot').innerHTML, ''); assert.ok(m.r.RT, 'timer still running'); assert.ok(!m.r.open);
  assert.equal(m.el('rt').hidden, false, 'chip visible');
  m.clock.now += 20000; m.r.rtDraw(); assert.equal(m.el('rtct').textContent, '1:10');
  m.r.rtView(true); assert.ok(m.r.open); assert.equal(m.calls.hist, 2);
  assert.equal(m.S.gym.rest.end, m.r.RT.end);
  m.r.rtStop(); assert.ok(!m.r.open && !m.r.RT && m.S.gym.rest.act === 0 && m.el('rt').hidden);
});

t('reduced motion repaints the ring once per second only', () => {
  const m = make({ reduce: true });
  m.r.rtStart('Bench press', 90, true, null, m.r.rtCtx(it));
  const d0 = m.el('rtma').attrs['stroke-dasharray'];
  m.clock.now += 300; m.r.rtDraw(); assert.equal(m.el('rtma').attrs['stroke-dasharray'], d0);
  m.clock.now += 2000; m.r.rtDraw(); assert.notEqual(m.el('rtma').attrs['stroke-dasharray'], d0);
});

t('source: restroot wiring (Back, Escape, lock, no prompts) and CSS', () => {
  assert.ok(js.includes("if(a=='rtc'){rtView(false);return}") && js.includes("if(a=='rto'){rtView(true);return}") && js.includes("if(a=='rtgo')"), 'handlers');
  const sel = '#restroot .glgm,#glgroot .glgm';
  assert.ok((js.match(new RegExp(sel.replace(/[.#]/g, '\\$&'), 'g')) || []).length >= 4, 'restroot is listed before glgroot in lockSync, histOpen, popstate, rqprompt');
  assert.ok(js.includes('#restroot [data-a=rtc],#glgroot [data-a=gcancel]'), 'Escape closes the timer first');
  assert.ok(html.indexOf('<div id="restroot"></div>') > 0 && html.indexOf('<div id="restroot"></div>') < html.indexOf('<div id="glgroot"></div>'), 'restroot precedes glgroot in the DOM, so Back closes it first');
  assert.ok(/\.rtmx\{[^}]*width:44px;height:44px/.test(css), 'close target is 44px');
  assert.ok(/\.rtmt\{[^}]*font-variant-numeric:tabular-nums/.test(css), 'tabular time');
  assert.ok(!/\.rt (\.rb|\.rtl|\.rtt|\.rp)/.test(css), 'old .rt CSS removed');
  assert.ok(!/rtmk[^{}]*\{[^}]*!important/.test(css));
});

console.log('PASS rest-timer (' + n + ' checks)');
