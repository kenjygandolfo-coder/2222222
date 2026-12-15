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
  const inputs = opts.inputs || {}, nodes = {};
  const doc = {
    hidden: false, body: { classList: { toggle() {}, add() {}, remove() {} } },
    activeElement: null, contains: () => false, listeners: {},
    addEventListener(e, f) { (this.listeners[e] = this.listeners[e] || []).push(f) },
    querySelector: sel => (sel.includes('glgn') || sel.includes('glgfin')) ? (nodes[sel] = nodes[sel] || { clicks: 0, click() { this.clicks++ }, focus() { calls.focus.push(sel) }, scrollIntoView() {} }) : null,
    getElementById: id => (id.startsWith('lw') || id.startsWith('lr')) ? (inputs[id] !== undefined ? { value: String(inputs[id]), focus() { calls.focus.push(id) }, scrollIntoView() {} } : null) : (id == 'restroot' || id == 'rtct' ? el(id) : els[id] || ((id == 'rtt' || id == 'rtmr' || id == 'rtma' || id == 'rtmdt' || id == 'rtml' || id == 'rtms' || id == 'rtmu' || id == 'rtmgo' || id == 'rtlv' || id == 'rtsn') && els.restroot && els.restroot.innerHTML ? el(id) : null)),
  };
  const calls = { hist: 0, lock: 0, save: 0, beep: 0, vib: [], focus: [], ac: { made: 0, resumed: 0, osc: 0 }, raf: 0 };
  const AC = class { constructor() { calls.ac.made++; this.currentTime = 0; this.destination = {} } resume() { calls.ac.resumed++ } createOscillator() { calls.ac.osc++; return { frequency: {}, connect() {}, start() {}, stop() {} } } createGain() { return { gain: {}, connect() {} } } };
  const S = { gym: { unit: 'kg', wl: {}, rest: opts.rest, rsnd: opts.snd ? 1 : undefined } };
  const Dt = class extends Date { static now() { return clock.now } };
  const ctx = vm.createContext({
    Date: Dt, Math, JSON, Number, document: doc, window: { addEventListener() {}, AudioContext: opts.audio === false ? undefined : AC },
    $: s => el(s.slice(1)), S, save: () => { calls.save++ }, esc: x => String(x).replace(/&/g, '&amp;').replace(/</g, '&lt;'),
    ic: n => '<i>' + n + '</i>', GUNIT: () => 'kg', gPlan: () => [[0, 'Upper A']], gsets: e => e.s, gLogRir: e => [1, 1, 1, 0], gLastSets: () => opts.last === undefined ? [[40, 9], [40, 9], [40, 8], [40, 8]] : opts.last,
    gcur: () => [{ j: 0, n: 'Bench press', e: { s: 4 } }, { j: 1, n: 'Row', e: { s: 3 } }], glg: 0, glgD: '2026-12-18', today: () => '2026-12-18',
    histPush: () => { calls.hist++ }, lockSync: () => { calls.lock++ }, matchMedia: () => ({ matches: !!opts.reduce }),
    setInterval: () => 1, clearInterval() {}, setTimeout: () => 1, requestAnimationFrame: () => { calls.raf++; return 7 }, navigator: opts.novib ? {} : { vibrate: p => { calls.vib.push(p) } },
  });
  vm.runInContext(fmtLine + '\n' + block + '\n;globalThis.__r={rtStart,rtAdj,rtSkip,rtStop,rtView,rtDraw,rtCtx,rtLeft,rtGo,ringDot,rtResume,rtSnd,rtBeep,rtSndOn,rtHtml,get RT(){return RT},get open(){return rtOpen}}', ctx);
  return { r: ctx.__r, clock, els, el, doc, calls, S, ctx, nodes };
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
  assert.equal(m.el('rtms').textContent, 'Set 2 of 4'); assert.equal(m.el('rtmgo').textContent, 'Start set 2');
  assert.ok(m.el('rtmr').cls.has('done'));
  assert.equal(m.calls.vib.length, 1, 'vibrates once'); assert.equal(JSON.stringify(m.calls.vib[0]), '[200,100,200]'); m.r.rtDraw(); assert.equal(m.calls.vib.length, 1);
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
  assert.ok(/\.rtmt\{[^}]*font-variant-numeric:lining-nums tabular-nums/.test(css), 'tabular time');
  assert.ok(!/\.rt (\.rb|\.rtl|\.rtt|\.rp)/.test(css), 'old .rt CSS removed');
  assert.ok(!/rtmk[^{}]*\{[^}]*!important/.test(css));
});

/* The last set of the last exercise of the session. */
const lastCtx = { set: 3, total: 3, j: 1, n: 'Row', sess: 'Upper A', day: '2026-12-18', u: 'kg' };

t('(c) +15 s moves endAt, never negative; Skip rest jumps to the final state without beep or vibration', () => {
  const m = make({ inputs: { lw0_1: 42.5, lr0_1: 8 } });
  m.r.rtStart('Bench press', 90, true, null, m.r.rtCtx(it));
  const e0 = m.r.RT.end;
  m.r.rtAdj(15); assert.equal(m.r.RT.end, e0 + 15000); assert.equal(m.r.rtLeft(), 105);
  m.r.rtAdj(-15); assert.equal(m.r.RT.end, e0);
  m.clock.now += 80000; m.r.rtAdj(-30); assert.ok(m.r.rtLeft() >= 1, 'a negative adjustment never ends the rest below zero'); assert.ok(m.r.rtLeft() <= 10);
  m.r.rtSkip();
  assert.equal(m.r.rtLeft(), 0); assert.equal(m.el('rtt').textContent, 'GO'); assert.ok(m.el('rtmr').cls.has('done'));
  assert.equal(m.calls.vib.length, 0, 'skipping is silent'); assert.equal(m.r.RT.fin, 1);
  assert.equal(m.S.gym.rest.end, m.r.RT.end, 'persisted');
  const k = m.el('restroot').innerHTML; assert.ok(k.includes('data-a="rtk">Skip rest'), 'Skip rest uses rtk');
  assert.ok(js.includes("if(a=='rtk'){rtSkip();return}"));
  assert.equal(m.el('rtms').textContent, 'Set 2 of 4'); assert.equal(m.el('rtmu').textContent, 'Bench press · 42.5 kg × 8 reps');
  assert.equal(m.el('rtmgo').dataset.a, 'rtgo');
});

t('(d) final state: Start set N focuses that set input without touching values; the timer stops', () => {
  const m = make({ inputs: { lw0_1: 42.5, lr0_1: 8 } });
  m.r.rtStart('Bench press', 30, true, null, m.r.rtCtx(it));
  m.r.rtSkip(); assert.equal(m.el('rtmgo').textContent, 'Start set 2');
  m.r.rtGo();
  assert.ok(!m.r.RT && !m.r.open); assert.equal(m.calls.focus.at(-1), 'lw0_1');
  assert.equal(m.S.gym.rest.act, 0); assert.equal(m.S.gym.rest.ctx.set, 1, 'set count survives');
  assert.equal(m.nodes['#glgroot [data-a=glgn]'], undefined, 'no exercise change');
});

t('(d) last set of an exercise: Next exercise = the v156 Next button, then focuses the first input', () => {
  const m = make({ rest: { ctx: { n: 'Bench press', sess: 'Upper A', day: '2026-12-18', set: 3 }, t: 1700000000000 }, inputs: { lw1_0: 60 } });
  m.r.rtStart('Bench press', 30, true, null, m.r.rtCtx(it)); m.r.rtSkip();
  assert.equal(m.el('rtms').textContent, 'Set 4 of 4'); assert.equal(m.el('rtmu').textContent, 'Row');
  assert.equal(m.el('rtmgo').textContent, 'Next exercise');
  m.r.rtGo();
  assert.equal(m.nodes['#glgroot [data-a=glgn]'].clicks, 1); assert.equal(m.calls.focus.at(-1), 'lw1_0');
  assert.ok(js.includes("data-a=\"glgn\">Next<"), 'v156 Next button exists');
});

t('(d) last set of the last exercise: Finish goes to the end of the log, saves nothing', () => {
  const m = make();
  m.r.rtStart('Row', 30, false, null, lastCtx); m.r.rtSkip();
  assert.equal(m.el('rtms').textContent, 'Set 3 of 3'); assert.equal(m.el('rtmu').textContent, 'Row');
  assert.equal(m.el('rtmgo').textContent, 'Finish'); assert.equal(m.el('rtmgo').dataset.a, 'rtgo');
  const saves = m.calls.save; m.r.rtGo();
  assert.equal(m.calls.focus.at(-1), '#glgroot [data-a=glgfin]'); assert.equal(m.nodes['#glgroot [data-a=glgfin]'].clicks, 0, 'not clicked');
  assert.ok(!/glgfin/.test(block) || !/glgfin'\)\.click|glgfin.*\.click\(/.test(block), 'no auto finish');
  assert.ok(m.calls.save - saves <= 1, 'only the rest state is saved');
});

t('(d) the halo is static under reduced motion and scoped to the done ring', () => {
  const m = make({ reduce: true });
  m.r.rtStart('Bench press', 30, true, null, m.r.rtCtx(it)); m.r.rtSkip();
  assert.ok(m.el('rtmr').cls.has('done'));
  assert.ok(/\.rtmr\.done svg\{filter:drop-shadow\(0 0 16px color-mix\(in srgb,var\(--olv-t\) 40%,transparent\)\)\}/.test(css), 'soft halo');
  assert.equal((css.match(/drop-shadow/g) || []).length, 1, 'one halo only');
  assert.ok(!/@keyframes rtm|animation:[^;}]*rtm/.test(css), 'the halo does not animate');
  assert.ok(/prefers-reduced-motion:reduce\)\{[^]*transition-duration:1ms!important/.test(css), 'global reduced motion rule covers the halo fade');
});

t('(h) en/es strings, no emojis, brand exceptions scoped', () => {
  for (const k of ['"Up next":"Sigue"', '"Skip rest":"Saltar descanso"', '"Next exercise":"Siguiente ejercicio"', '"Finish":"Terminar"', "[/^GO$/,'¡VAMOS!']", "[/^Rest$/,'Descanso']", "[/^Set (\\d+) of (\\d+)$/,'Serie $1 de $2']", "[/^Start set (\\d+)$/,'Empezar serie $1']", '"until your next set":"para tu siguiente serie"'])
    assert.ok(js.includes(k), 'es string ' + k);
  const seg = block + css.slice(css.indexOf('.rtm{'), css.indexOf('.rtmv{'));
  assert.ok(!/\p{Extended_Pictographic}/u.test(seg + js.slice(js.indexOf("const DXT2"), js.indexOf('\n', js.indexOf("const DXT2")))), 'no emojis');
  /* forma-v177: the rest and workout labels are sentence case with normal tracking; no uppercase exception is left in the sweep. */
  const up = [...css.matchAll(/([^{}]*)\{([^}]*text-transform:uppercase[^}]*)\}/g)].filter(x => /rtm|wm/.test(x[1])).map(x => x[1].trim());
  assert.deepEqual(up, [], 'no uppercase in the rest or workout classes');
  for (const c of ['.rtmk', '.rtml']) assert.ok(!new RegExp('\\' + c + '\\{[^}]*letter-spacing').test(css), c + ' normal tracking');
  const sweep = fs.readFileSync(new URL('./unslop-sweep.test.mjs', import.meta.url), 'utf8');
  assert.ok(sweep.includes('new Set([])'), 'sweep allowlist is empty');
  assert.ok(!/rtm[a-z]*[^{}]*\{[^}]*!important/.test(css), 'no !important');
  assert.ok(!/\.rtml\{[^}]*font-weight:(7|8|9)00/.test(css));
});

t('(f) sound is off by default: no AudioContext at rest start, no beep at 0, vibration still fires', () => {
  const m = make();
  m.r.rtStart('Bench press', 30, true, null, m.r.rtCtx(it));
  assert.equal(m.calls.ac.made, 0, 'no context unless the user enabled sound');
  m.clock.now += 31000; m.r.rtDraw();
  assert.equal(m.calls.ac.osc, 0, 'silent'); assert.equal(JSON.stringify(m.calls.vib), '[[200,100,200]]');
});

t('(f) switch on: context created and resumed in the tap, three beeps at 0, persisted in S.gym.rsnd', () => {
  const m = make();
  m.r.rtStart('Bench press', 30, true, null, m.r.rtCtx(it));
  m.r.rtSnd(); assert.equal(m.S.gym.rsnd, 1); assert.equal(m.calls.ac.made, 1); assert.ok(m.calls.ac.resumed >= 1);
  m.clock.now += 31000; m.r.rtDraw(); assert.equal(m.calls.ac.osc, 3); m.r.rtDraw(); assert.equal(m.calls.ac.osc, 3, 'once per rest');
  const m2 = make({ snd: true }); m2.r.rtStart('Bench press', 30, true, null, m2.r.rtCtx(it));
  assert.equal(m2.calls.ac.made, 1, 'created in the start tap when enabled'); assert.ok(m2.calls.ac.resumed >= 1);
  assert.ok(m2.el('restroot').innerHTML.includes('aria-checked="true"'), 'switch shows on');
  m2.r.rtSnd(); assert.equal(m2.S.gym.rsnd, 0); assert.equal(m2.el('rtsn').attrs['aria-checked'], 'false');
  const sk = make({ snd: true }); sk.r.rtStart('Bench press', 30, true, null, sk.r.rtCtx(it)); sk.r.rtSkip(); assert.equal(sk.calls.ac.osc, 0, 'skip is silent');
});

t('(f) unsupported browsers: no AudioContext and no navigator.vibrate raise nothing', () => {
  const m = make({ audio: false, novib: true, snd: true });
  m.r.rtStart('Bench press', 30, true, null, m.r.rtCtx(it)); m.r.rtSnd(); m.r.rtSnd();
  m.clock.now += 31000; m.r.rtDraw(); assert.equal(m.r.RT.fin, 1); assert.equal(m.calls.vib.length, 0);
  const m2 = make({ snd: true }); m2.ctx.window.AudioContext = function () { throw new Error('blocked') };
  m2.r.rtStart('Bench press', 30, true, null, m2.r.rtCtx(it)); m2.clock.now += 31000; m2.r.rtDraw(); assert.equal(m2.r.RT.fin, 1);
  const m3 = make(); m3.ctx.navigator.vibrate = () => { throw new Error('denied') };
  m3.r.rtStart('Bench press', 30, true, null, m3.r.rtCtx(it)); m3.clock.now += 31000; m3.r.rtDraw(); assert.equal(m3.r.RT.fin, 1);
});

t('(f) source: the switch is wired, bell icon registered, es string present, not on by default', () => {
  assert.ok(js.includes("if(a=='rtsn'){rtSnd();return}") && /bell:'<path/.test(js), 'handler and bell icon');
  assert.ok(js.includes('"Sound when rest ends":"Sonido al terminar el descanso"'));
  assert.ok(!/rsnd\s*[:=]\s*1/.test(js.replace(/S\.gym\.rsnd=rtSndOn\(\)\?0:1/, '')), 'default stays off');
});

t('(g) reduced motion: no animation frame loop, one repaint per second, static end state, no entry transition', () => {
  const m = make({ reduce: true });
  m.r.rtStart('Bench press', 30, true, null, m.r.rtCtx(it));
  assert.equal(m.calls.raf, 0, 'no rAF arc'); m.clock.now += 1000; m.r.rtResume(); assert.equal(m.calls.raf, 0);
  const d0 = m.el('rtma').attrs['stroke-dasharray']; m.clock.now += 200; m.r.rtDraw(); assert.equal(m.el('rtma').attrs['stroke-dasharray'], d0, 'same second, same arc');
  m.clock.now += 40000; m.r.rtDraw(); assert.equal(m.el('rtt').textContent, 'GO'); assert.ok(m.el('rtmr').cls.has('done')); assert.equal(m.el('rtma').attrs['stroke-dasharray'].split(' ')[0], '0');
  assert.equal(m.calls.raf, 0);
  const n = make(); n.r.rtStart('Bench press', 30, true, null, n.r.rtCtx(it)); assert.equal(n.calls.raf, 1, 'motion allowed: smooth arc uses rAF');
  assert.ok(/prefers-reduced-motion:reduce\)\{[^]*animation-duration:1ms!important[^]*transition-duration:1ms!important/.test(css), 'entry animation and transitions neutralised');
});

t('(e) Back (popstate) and X close the view without losing the log, draft or timer; the chip reopens', () => {
  const m = make({ inputs: { lw0_0: 40, lr0_0: 8 } });
  m.S.gym.draft = { i: 0, v: { a: 1 } }; m.S.gym.wl = { k: { d: '2026-12-18' } };
  m.r.rtStart('Bench press', 90, true, null, m.r.rtCtx(it));
  assert.ok(m.r.open);
  m.r.rtView(false);
  assert.ok(!m.r.open && m.r.RT, 'closed, still running'); assert.equal(JSON.stringify(m.S.gym.draft), '{"i":0,"v":{"a":1}}'); assert.ok(m.S.gym.wl.k, 'log kept');
  assert.equal(m.el('rt').hidden, false, 'chip shown'); m.r.rtView(true); assert.ok(m.r.open, 'chip reopens');
  assert.ok(js.includes("[data-a=\"rtc\"],[data-a=\"gcancel\"]") && js.includes("a=='rtc'"), 'Back clicks the X of #restroot first, before the log');
  assert.ok(!/function rtView[^\n]*(delete S\.gym\.draft|glg=null)/.test(block), 'closing never touches the log');
});

/* Real boot: the whole script of index.html runs in a vm with a permissive fake DOM, a fake clock and click/popstate/visibilitychange events dispatched to the real listeners. */
function boot(lang) {
  const clock = { now: Date.UTC(2026, 11, 18, 10, 0, 0), perf: 1000 }, errs = [], vib = [], ac = { osc: 0 };
  const els = {}, lsd = {};
  const mk = id => {
    const st = { id, hidden: false, dataset: {}, style: {}, attrs: {}, innerHTML: '', textContent: '', value: '', className: '', nodeType: 1, childNodes: [], parentNode: null, tagName: 'DIV',
      classList: { add() {}, remove() {}, toggle() {}, contains: () => false }, setAttribute(k, v) { st.attrs[k] = v }, getAttribute: k => st.attrs[k] ?? null, hasAttribute: () => false, removeAttribute() {},
      addEventListener() {}, removeEventListener() {}, appendChild: x => x, append() {}, remove() {}, focus() {}, blur() {}, click() {}, scrollIntoView() {}, closest: () => null, matches: () => false, contains: () => false,
      querySelector: () => null, querySelectorAll: () => [], getBoundingClientRect: () => ({ top: 0, left: 0, width: 0, height: 0, bottom: 0, right: 0 }), insertAdjacentHTML() {}, cloneNode: () => mk('c'), getContext: () => null };
    return st;
  };
  const getEl = id => els[id] || (els[id] = mk(id));
  const listeners = {}, wl = {};
  const on = (o, e, f) => { (o[e] = o[e] || []).push(f) };
  let hist = 0;
  const doc = { hidden: false, body: mk('body'), documentElement: mk('html'), head: mk('head'), activeElement: null, readyState: 'complete', cookie: '', title: '',
    addEventListener: (e, f) => on(listeners, e, f), removeEventListener() {}, getElementById: getEl, createElement: t => mk(t), createElementNS: () => mk('ns'), createTextNode: () => mk('t'), contains: () => false, querySelectorAll: () => [],
    querySelector(sel) {
      if (sel.startsWith('#restroot .glgm') && els.restroot && els.restroot.innerHTML) return Object.assign(mk('glgm'), { closest: () => null, querySelector: () => Object.assign(mk('x'), { click: () => press('rtc') }) });
      return sel.startsWith('#') && !/[ .\[:]/.test(sel) ? getEl(sel.slice(1)) : mk(sel);
    } };
  const sb = { document: doc, console, Intl, Math, JSON, Number, String, Array, Object, Promise, URL, Map, Set, Symbol, RegExp, Error, parseInt, parseFloat, isNaN, structuredClone, Blob: class {}, FileReader: class {}, Image: class {}, Notification: undefined,
    Date: class extends Date { static now() { return clock.now } }, performance: { now: () => clock.perf },
    setTimeout: () => 1, clearTimeout() {}, setInterval: () => 1, clearInterval() {}, requestAnimationFrame: () => 1, cancelAnimationFrame() {},
    localStorage: { getItem: k => k in lsd ? lsd[k] : null, setItem: (k, v) => { lsd[k] = String(v) }, removeItem: k => { delete lsd[k] }, clear() {} },
    matchMedia: () => ({ matches: false, addEventListener() {}, addListener() {} }), innerWidth: 390, innerHeight: 800, scrollTo() {}, getComputedStyle: () => ({ getPropertyValue: () => '' }),
    history: { pushState() { hist++ }, replaceState() {}, back() {}, state: null, length: 1 }, location: { href: 'http://x/', hash: '', search: '', pathname: '/', origin: 'http://x', reload() {} },
    fetch: () => Promise.reject(new Error('offline')), alert() {}, confirm: () => true, prompt: () => null, CSS: { supports: () => false },
    IntersectionObserver: class { observe() {} }, ResizeObserver: class { observe() {} }, MutationObserver: class { observe() {} },
    AudioContext: class { constructor() { this.currentTime = 0; this.destination = {} } resume() {} createOscillator() { ac.osc++; return { frequency: {}, connect() {}, start() {}, stop() {} } } createGain() { return { gain: {}, connect() {} } } },
    navigator: { language: lang, languages: [lang], userAgent: 'node', vibrate: p => { vib.push(JSON.stringify(p)); return true } },
    addEventListener: (e, f) => on(wl, e, f), removeEventListener() {} };
  sb.window = sb; sb.self = sb; sb.globalThis = sb;
  const cx = vm.createContext(sb), ev = c => vm.runInContext(c, cx);
  try { vm.runInContext(js, cx, { filename: 'index.html.js' }) } catch (e) { errs.push('boot: ' + e.stack.split('\n').slice(0, 3).join(' | ')) }
  const fire = (target, type, e) => { for (const f of (target[type] || [])) { try { f(e) } catch (x) { errs.push(type + ': ' + x.stack.split('\n').slice(0, 3).join(' | ')) } } };
  const press = (a, d = {}) => { const b = Object.assign(mk('b'), { dataset: Object.assign({ a }, d) }); b.closest = s => (s.includes('data-a') || s == 'button') ? b : null; fire(listeners, 'click', { target: b, composedPath: () => [], preventDefault() {}, stopPropagation() {} }) };
  const tick = ms => { clock.now += ms; clock.perf += ms; ev('rtDraw()') };
  return { ev, press, tick, errs, vib, ac, clock, doc, listeners, wl, fire, els, get hist() { return hist } };
}
for (const lang of ['en', 'es']) t('(boot ' + lang + ') real index.html: open log, rest, hide/show, +15 s, skip, 0, last set, Back and X, no errors', () => {
  const b = boot(lang);
  assert.deepEqual(b.errs, [], 'boot clean');
  b.ev("LANG='" + lang + "'; S.gym=S.gym||{}; S.gym.unit='kg'; glg=0; glgD=today();");
  b.press('glog', { i: '0', d: b.ev('today()') });
  assert.deepEqual(b.errs, []); assert.equal(b.ev('glg'), 0, 'log open');
  const j = b.ev('gcur()[0].j'), total = b.ev('gsets(gcur()[0].e)');
  b.press('rts', { j: String(j) });
  assert.ok(b.ev('rtOpen') && b.ev('RT.ctx.set') === 1 && b.ev('RT.ctx.total') === total, 'rest open on set 1');
  assert.ok(b.els.restroot.innerHTML.includes('rtsn'), 'sound switch rendered');
  b.tick(10000); assert.equal(b.ev('rtLeft()') > 0, true);
  b.doc.hidden = true; b.fire(b.listeners, 'visibilitychange', {}); b.clock.now += 20000; b.doc.hidden = false; b.fire(b.listeners, 'visibilitychange', {});
  const left = b.ev('rtLeft()'); b.press('rta', { v: '15' }); assert.equal(Math.round(b.ev('rtLeft()') - left), 15);
  b.press('rtsn'); assert.equal(b.ev('S.gym.rsnd'), 1);
  b.press('rtk'); assert.equal(b.ev('rtLeft()'), 0); assert.equal(b.vib.length, 0, 'skip is silent'); assert.equal(b.ac.osc, 0);
  assert.equal(b.els.rtt.textContent, 'GO'); assert.equal(b.els.rtms.textContent, 'Set 2 of ' + total);
  if (lang == 'es') { const ts = x => b.ev('ts(' + JSON.stringify(x) + ')'); assert.equal(ts('GO'), '¡VAMOS!'); assert.equal(ts('Set 2 of ' + total), 'Serie 2 de ' + total); assert.equal(ts('Start set 2'), 'Empezar serie 2'); assert.equal(ts('Skip rest'), 'Saltar descanso'); assert.equal(ts('Sound when rest ends'), 'Sonido al terminar el descanso'); assert.equal(ts('until your next set'), 'para tu siguiente serie') }
  b.press('rtgo'); assert.ok(!b.ev('RT'), 'timer ended by Start set'); assert.ok(!b.ev('rtOpen'));
  /* second rest: reach 0 for real, with sound on and vibration, then Back */
  b.press('rts', { j: String(j) }); assert.equal(b.ev('RT.ctx.set'), 2);
  b.tick(5000); b.clock.now += b.ev('RT.tot') * 1000; b.tick(0);
  assert.equal(b.vib.join(), '[200,100,200]', 'vibrated once at 0'); assert.equal(b.ac.osc, 3, 'sound on: three beeps');
  b.tick(1000); assert.equal(b.vib.length, 1);
  b.fire(b.wl, 'popstate', { state: { modal: 0 } }); assert.ok(!b.ev('rtOpen'), 'Back closed the timer view'); assert.ok(b.ev('RT'), 'rest kept'); assert.equal(b.ev('glg'), 0, 'log still open');
  b.ev('rtView(true)'); assert.ok(b.ev('rtOpen')); b.press('rtc'); assert.ok(!b.ev('rtOpen')); assert.equal(b.ev('glg'), 0);
  /* last set of the exercise: rest 3..total, Next exercise offered */
  for (let k = 3; k <= total; k++) { b.ev('rtStop()'); b.press('rts', { j: String(j) }); b.press('rtk') }
  assert.equal(b.ev('RT.ctx.set'), total); assert.ok(['Next exercise', 'Finish'].includes(b.els.rtmgo.textContent), b.els.rtmgo.textContent);
  assert.deepEqual(b.errs, [], 'no errors during the flow');
});

console.log('PASS rest-timer (' + n + ' checks)');
