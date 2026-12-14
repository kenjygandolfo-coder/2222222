/* Dev-only test of the onboarding rework (forma-v166): welcome, one question per screen, plan build, summary, 3-month estimate.
   Takes the real functions from index.html. Run: node tools/onboarding-flow.test.mjs */
import assert from 'node:assert/strict';
import fs from 'node:fs';
const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const src = html.split('<script>').pop().split('</script>')[0];
const fn = (name) => {
  const a = src.indexOf('function ' + name + '(');
  assert.ok(a >= 0, 'function ' + name + ' exists');
  let d = 0, k = src.indexOf('{', a);
  for (; k < src.length; k++) { if (src[k] === '{') d++; else if (src[k] === '}' && --d === 0) break; }
  return src.slice(a, k + 1);
};
const line = (start) => { const a = src.indexOf('\n' + start); assert.ok(a >= 0, start); return src.slice(a + 1, src.indexOf('\n', a + 1)); };
const mods = ['modOn', 'modsRemOk', 'remCfg', 'remTypes', 'obSeq', 'obStep', 'obUnit', 'obAnim', 'obDays', 'obMods', 'obRemN', 'obRows', 'obStats', 'obProj', 'obProjTx', 'obChart', 'fmtNum'].map(fn).join('\n');
const make = (LANG, S) => new Function('LANG', 'S', 'const NFC={};' + line('const OB_BUILD_MS=') + '\n' + mods + '\nreturn{obSeq,obAnim,obDays,obRows,obStats,obProj,obProjTx,obChart,OB_BUILD_MS}')(LANG, S);
const O = make('en', { mods: {}, p: {} });

/* (a) at most 10 screens for every non-empty module subset, exact order with everything on, welcome first, plan last */
const keys = ['health', 'finance', 'planner'];
for (let n = 1; n < 8; n++) {
  const m = {}; keys.forEach((k, i) => { m[k] = !!(n & (1 << i)); });
  const sq = O.obSeq(m);
  assert.ok(sq.length <= 10, 'at most 10 screens: ' + JSON.stringify(m));
  assert.equal(sq[0], 11, 'welcome first');
  assert.equal(sq[1], 9, 'modules second');
  assert.equal(sq[sq.length - 1], 7, 'plan last');
  assert.equal(new Set(sq).size, sq.length, 'no repeated screen');
  assert.equal(sq.includes(10), !!m.finance, 'currency only with Finance');
  assert.equal(sq.includes(1), !!m.health, 'body questions only with Health');
}
assert.deepEqual(O.obSeq({ health: true, finance: true, planner: true }), [11, 9, 1, 2, 3, 4, 5, 6, 10, 7]);
assert.deepEqual(O.obSeq({ planner: true }), [11, 9, 7]);
assert.ok(O.obSeq().length <= 10);

/* (b) animation budget and reduced motion */
assert.ok(O.OB_BUILD_MS > 0 && O.OB_BUILD_MS <= 2000, 'build is at most 2 s');
assert.equal(O.obAnim(false), O.OB_BUILD_MS);
assert.equal(O.obAnim(true), 0, 'reduced motion: no animation');
const run = fn('obRun'), sk = fn('obSkip'), stop = fn('obStop');
assert.ok(run.includes('obAnim(rtRed())') && /if\(!ms\)\{obPh=1;return\}/.test(run), 'obRun asks for the animation and shows the summary at once when there is none');
assert.ok(run.includes('Math.floor(ms/(n+1))'), 'all ticks fit inside the budget');
assert.ok(stop.includes('clearInterval(obTm)') && sk.includes('clearInterval(obTm)'), 'timers are cleared');
const nx = src.slice(src.indexOf("if(a=='onx')"), src.indexOf("if(a=='pick')"));
assert.ok(nx.includes('if(oi==7&&!obq&&!obPh)return obSkip()'), 'Continue during the build skips to the summary');
assert.ok(fn('obEnd').includes('obStop()') && fn('obCancel').includes('obStop()') && src.includes("if(a=='obk'){obStop();"), 'timers cleared on end, cancel and Back');
assert.ok(/@media\(prefers-reduced-motion:reduce\)\{\.ob-cel,\.ob-ln\{animation:none!important\}\.ob-pv\{animation-name:obfade!important/.test(html), 'CSS disables the celebration and line animations, the welcome preview keeps only a fade');
assert.ok(!/ob(pulse|burst|draw)[^;]*infinite/.test(html), 'new keyframes do not loop');

/* (c) rows and cards come from real state */
const S1 = { mods: { health: true, finance: true, planner: true }, p: { act: 1.55, goal: 'cut', wu: 'kg', w: 80 }, curSet: 1, fin: { cur: 'COP' } };
const c1 = { kg: 80, target: 2150, tdee: 2650, P: 160, F: 80, C: 200 };
const r = make('en', S1).obRows(S1, c1, false);
const flat = JSON.stringify(r);
assert.ok(flat.includes('Health, Finance, Planner') && flat.includes('2,150 kcal') && flat.includes('3\u20135 days a week') && flat.includes('COP') && flat.includes('Reminders'), flat);
const st = make('es', S1).obStats(S1, c1, true);
assert.deepEqual(st.map(x => x[1]), ['Salud, Finanzas, Planner', '2.150', '3\u20135']);
const S2 = { mods: { planner: true }, p: {} };
assert.equal(make('en', S2).obStats(S2, null, false).length, 1, 'planner only: modules card only');
assert.ok(!JSON.stringify(make('en', S2).obRows(S2, null, false)).includes('kcal'), 'no calories without Health');
assert.equal(O.obDays(1.2), '0\u20131');
assert.equal(O.obDays(1.9), '7');
assert.equal(O.obDays(undefined), '');

/* (d) projection = (target - tdee) * 7 / 7700 kg per week over 13 weeks, kg and lb; maintain is flat */
for (const [t, d] of [[2150, 2650], [3000, 2700], [2500, 2500]]) {
  const kg = O.obProj({ kg: 80, target: t, tdee: d }, { wu: 'kg' }), lb = O.obProj({ kg: 80, target: t, tdee: d }, { wu: 'lb' });
  const w = (t - d) * 7 / 7700;
  assert.ok(Math.abs(kg.wk - w) < 1e-9 && Math.abs(kg.d - w * 13) < 1e-9 && Math.abs(kg.end - (80 + w * 13)) < 1e-9, 'kg');
  assert.ok(Math.abs(lb.d - w * 13 * 2.20462) < 1e-9 && Math.abs(lb.start - 80 * 2.20462) < 1e-9 && lb.u == 'lb', 'lb');
  assert.equal(kg.flat, t == d);
}
assert.equal(O.obProj(null, {}), null);
assert.equal(O.obProj({ kg: NaN, target: 2000, tdee: 2000 }, { wu: 'kg' }).start, NaN);
assert.equal(O.obChart(O.obProj({ kg: NaN, target: 2000, tdee: 2000 }, { wu: 'kg' }), false), '', 'no chart without a weight');
assert.ok(O.obChart(O.obProj({ kg: 80, target: 2500, tdee: 2500 }, { wu: 'kg' }), false).includes('<svg'));
for (const [L, es] of [['en', false], ['es', true]]) {
  const o = make(L, {});
  for (const j of [o.obProj({ kg: 80, target: 2150, tdee: 2650 }, { wu: 'kg' }), o.obProj({ kg: 80, target: 2500, tdee: 2500 }, { wu: 'kg' }), o.obProj({ kg: 70, target: 2900, tdee: 2600 }, { wu: 'lb' })]) {
    const t = o.obProjTx(j, es) + o.obChart(j, es);
    assert.ok(!/undefined|NaN/.test(t), t);
    assert.ok(!/\bwill\b|\bpromet|garantiz|guarantee/i.test(t), 'no promises: ' + t);
  }
}

/* (e) copy: welcome and projection label in both languages, nothing out of scope, no em dash */
const obr = fn('obr'), osum = fn('obSum');
assert.ok(obr.includes("'Impulsa tu vida, desde hoy'") && obr.includes('Move your life forward, starting today'), 'welcome title es + en');
assert.ok(obr.includes("es?'Empezar':'Start'"), 'Empezar / Start button');
assert.ok(osum.includes('Estimación, no una promesa. Los resultados varían.') && osum.includes('Estimate, not a promise. Real results vary.'), 'estimate label es + en');
assert.ok(obr.includes("es?'Armando tu plan':'Building your plan'"), 'plan heading');
assert.ok(obr.includes("es?'Tu plan está listo':'Your plan is ready'"), 'summary heading, no exclamation');
const all = [obr, osum, run, fn('obRows'), fn('obStats'), fn('obProjTx'), fn('obChart')].join('\n');
assert.ok(!/e-?mail|correo|password|contraseña|avatar|survey|encuesta|payment|suscrip|subscribe/i.test(all.replace(/(?:Mail|mail)ing/g, '')), 'no email, password, avatar, survey or payment in onboarding');
assert.ok(!all.includes('\u2014'), 'no em dash');
assert.ok(!/gradient|confetti/i.test(html.slice(html.indexOf('.ob-rows{'), html.indexOf('@keyframes obdraw'))), 'no gradients');

/* (f) fake-DOM render of every screen, both languages: no undefined or NaN */
for (const L of ['en', 'es']) for (const mm of [{ health: true, finance: true, planner: true }, { planner: true }, { finance: true }]) for (const ph of [0, 1]) {
  const es = L == 'es', out = { v: '' }, el = { get innerHTML() { return out.v }, set innerHTML(v) { out.v = v }, hidden: false, classList: { add() {} } };
  const S = { mods: mm, p: { name: 'Ana', sex: 'f', age: 30, hu: 'cm', h: 165, wu: 'kg', w: 60, act: 1.55, goal: 'cut' }, curSet: 1, fin: { cur: 'USD' } };
  const f = new Function('LANG', 'S', 'oi0', 'obPh0', '$', 'esc', 'ic', 'hlp', 'hlpn', 'inp', 'bodyStep', 'ageBad', 'MI', 'whlInit', 'thSync', 'calc', 'rtRed', 'obFocus', 'ACT', 'GL', 'obCases', 'chk', 'meter', 'obLock',
    'const NFC={};' + line('const OB_BUILD_MS=') + '\n' + mods + '\n' + [fn('obSq'), fn('obStep'), fn('obUnit'), fn('obStop'), fn('obRun'), fn('obSkip'), fn('obSum'), fn('obr')].join('\n') +
    '\nlet obq=null,obPh=obPh0,obN=0,obTm=null,oi=oi0;return{go:(n)=>{oi=n;obr()},stop:()=>obStop()}')(L, S, 11, ph, () => el, x => String(x), () => '<svg/>', () => '', () => '', () => '<input>', () => '', () => false, () => '', () => {}, () => {},
    () => ({ kg: 60, target: 1900, tdee: 2300, P: 120, F: 60, C: 200 }), () => true, () => {}, JSON.parse(JSON.stringify([[1.2, 'a', 'b'], [1.55, 'c', 'd']])), [['cut', 'Lose', 'x', -10]], null, () => '', () => '<div/>', () => {});
  for (const n of [11, 9, 1, 2, 3, 4, 5, 6, 10, 7]) { f.go(n); assert.ok(!/undefined|NaN/.test(out.v), `${L} screen ${n} phase ${ph}: ${out.v.slice(0, 200)}`); assert.ok(out.v.includes('<h1 id="oh1" tabindex="-1">')); }
  f.stop();
}
console.log('onboarding-flow: OK');
