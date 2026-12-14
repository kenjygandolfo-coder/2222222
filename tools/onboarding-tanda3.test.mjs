/* Dev-only test of onboarding tanda 3 (forma-v171): step counter, disabled Continue, header and footer, welcome, units, summary,
   dialog and inert, reduced motion, copy. Runs the real obr() against a fake DOM. Run: node tools/onboarding-tanda3.test.mjs */
import assert from 'node:assert/strict';
import fs from 'node:fs';
const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const src = html.split('<script>').pop().split('</script>')[0];
const css = html.slice(html.indexOf('<style'), html.indexOf('</style>'));
const fn = (name) => {
  const a = src.indexOf('function ' + name + '(');
  assert.ok(a >= 0, 'function ' + name + ' exists');
  let d = 0, k = src.indexOf('{', a);
  for (; k < src.length; k++) { if (src[k] === '{') d++; else if (src[k] === '}' && --d === 0) break; }
  return src.slice(a, k + 1);
};
const line = (start) => { const a = src.indexOf('\n' + start); assert.ok(a >= 0, start); return src.slice(a + 1, src.indexOf('\n', a + 1)); };
const mods = ['modOn', 'modsRemOk', 'remCfg', 'remTypes', 'obSeq', 'obStep', 'obUnit', 'obAnim', 'obDays', 'obMods', 'obRemN', 'obRows', 'obStats', 'obProj', 'obProjTx', 'obChart', 'fmtNum', 'bodyBad', 'ageBad', 'chk', 'bodyStep', 'bodyMsg', 'obSq', 'obStop', 'obRun', 'obSkip', 'obSum', 'obr', 'obLock'].map(fn).join('\n');
const body0 = src.slice(src.indexOf('const BODY='), src.indexOf('function bodyBad'));
const ob = (n) => { const a = css.indexOf(n); assert.ok(a >= 0, 'css ' + n); return css.slice(a, css.indexOf('}', a) + 1); };

/* ---- harness: real obr() against a fake #obc ---- */
const KEYS = ['health', 'finance', 'planner'];
const subsets = []; for (let n = 1; n < 8; n++) { const m = {}; KEYS.forEach((k, i) => { m[k] = !!(n & (1 << i)); }); subsets.push(m); }
function mk(L, S, o = {}) {
  const out = { v: '' }, el = { get innerHTML() { return out.v }, set innerHTML(v) { out.v = v }, hidden: false, classList: { add() {} } };
  const f = new Function('LANG', 'S', 'oi0', 'obPh0', 'red', '$', 'esc', 'ic', 'hlp', 'hlpn', 'inp', 'whlInit', 'thSync', 'calc', 'rtRed', 'obFocus', 'ACT', 'GL', 'meter', 'MI', 'whOpen', 'document',
    'const NFC={};' + line('const OB_BUILD_MS=') + '\n' + body0 + '\n' + mods + '\nlet obq=null,obPh=obPh0,obN=0,obTm=null,oi=oi0,obLast=-1;return{go:(n,ph)=>{oi=n;if(ph!=null)obPh=ph;obr()},stop:()=>obStop(),get oi(){return oi},chk:()=>chk(),lock:obLock}')(
    L, S, 11, 0, !!o.red, () => el, x => String(x), (n, c) => `<svg data-i="${n}"${c ? ' class="' + c + '"' : ''}/>`, (k) => `<button class="hlp" data-k="${k}"></button>`, () => '', (l, k, t, v, x = '') => `<label class="f">${l}<input data-k="${k}" type="${t}" value="${v}" ${x}></label>`,
    () => {}, () => {}, () => ({ kg: 60, target: 1900, tdee: 2300, P: 120, F: 60, C: 200 }), () => !!o.red, () => {},
    new Function(line('const ACT=') + ';return ACT')(), new Function(line('const GL=') + ';return GL')(), new Function(line('const meter=') + ';return meter')(),
    () => '<button class="ftog" id="mib" data-a="minfo"></button>', { h: 0, w: 0 }, o.doc || { body: { children: [] } });
  return { f, out };
}
const full = (extra = {}) => ({ mods: { health: true, finance: true, planner: true }, p: Object.assign({ name: 'Ana', sex: 'f', age: 30, hu: 'cm', h: 165, wu: 'kg', w: 60, act: 1.55, goal: 'cut' }, extra), curSet: 1, fin: { cur: 'USD' } });
const empty = (m) => ({ mods: m, p: { name: '', sex: '', age: '', hu: '', h: '', wu: '', w: '', act: 0, goal: '' }, fin: { cur: 'COP' } });

/* (C2) counter: none on welcome and plan, bar only on modules, "Step n of N" with a final N and a bar that never shrinks, for all 7 subsets */
for (const L of ['en', 'es']) for (const m of subsets) {
  const { f, out } = mk(L, full()); f.go(11); f.stop();
  const sq = new Function('LANG', 'S', 'obSeq', fn('obSeq') + ';return obSeq')(L, { mods: m }, null)(m), N = sq.filter(k => k != 11 && k != 9 && k != 7).length;
  let prev = -1, steps = 0;
  const mkS = mk(L, Object.assign(full(), { mods: m }));
  for (const n of sq) {
    mkS.f.go(n, n == 7 ? 1 : 0); mkS.f.stop();
    const v = mkS.out.v, w = v.match(/<div class="pg"[^>]*><i style="width:(\d+)%/) || v.match(/<i style="width:(\d+)%/);
    if (n == 11 || n == 7) { assert.ok(!/class="pg"|class="cap ob-st"|ob-pr|Step \d|Paso \d/.test(v), `no counter on screen ${n}`); continue }
    assert.ok(w, 'bar on ' + n);
    if (n == 9) { assert.ok(!/ of |\bde \d/.test(v.match(/<div class="ob-pr">.*?<\/div>/)[0]), 'modules: bar without of N'); assert.ok(!/Step \d|Paso \d/.test(v)); }
    else { steps++; assert.ok(v.includes(L == 'es' ? `Paso ${steps} de ${N}` : `Step ${steps} of ${N}`), `${L} step ${steps} of ${N} in ${JSON.stringify(m)}`); }
    assert.ok(+w[1] >= prev, `bar never shrinks (${prev} -> ${w[1]}) ${JSON.stringify(m)}`); prev = +w[1];
  }
  assert.equal(steps, N);
}

/* (C3) Continue is aria-disabled until the screen is valid, on every question screen; no red frame or inline error before typing */
const disabled = (v) => /<button class="btn p" data-a="onx" aria-disabled="true">/.test(v);
for (const L of ['en', 'es']) {
  const e = mk(L, empty({ health: true, finance: true, planner: true })), g = mk(L, full());
  for (const n of [9, 1, 2, 3, 4, 5, 6, 10]) {
    if (n == 9) e.f.go(9); else e.f.go(n);
    const S0 = n == 9 ? Object.assign(empty({}), {}) : null;
    assert.ok(n == 9 ? true : disabled(e.out.v), `${L} screen ${n} empty: Continue disabled`);
    g.f.go(n); assert.ok(!disabled(g.out.v), `${L} screen ${n} valid: Continue enabled`);
    assert.ok(!/class="err"|id="oerr"|--err\)/.test(e.out.v), 'no red error frame');
  }
  const none = mk(L, empty({})); none.f.go(9); assert.ok(disabled(none.out.v), 'modules: disabled with none chosen');
  const some = mk(L, empty({ planner: true })); some.f.go(9); assert.ok(!disabled(some.out.v));
  for (const bad of [{ age: 5 }, { age: 101 }]) { const b = mk(L, full(bad)); b.f.go(2); assert.ok(disabled(b.out.v) && /id="ageerr" role="alert">[^<]+</.test(b.out.v)); }
  const bh = mk(L, full({ h: 20 })); bh.f.go(3); assert.ok(disabled(bh.out.v) && /id="whl-h-err" role="alert">Between|Entre/.test(bh.out.v));
  const ok = mk(L, full()); ok.f.go(2); assert.ok(/id="ageerr" role="alert"><\/p>/.test(ok.out.v), 'no error text for a valid age');
  const w1 = mk(L, empty({ health: true })); w1.f.go(7, 0); assert.ok(!disabled(w1.out.v), 'plan screen is never disabled');
}
assert.ok(/if\(a=='onx'\)\{if\(chk\(\)\)return;/.test(src), 'a disabled Continue does nothing');
const gate = ob('.ob .ob-nav .btn.p[aria-disabled="true"]');
assert.ok(gate.includes('background:var(--line)') && gate.includes('color:var(--mut)'), 'disabled look: --line fill, muted text');
assert.ok(!/ageLive|bodyLive/.test('') && !fn('ageLive').includes('outline') && !fn('bodyLive').includes('outline') && fn('bodyLive').includes('obGate()'), 'no red outline on typing; Continue refreshes');
assert.ok(/\.ob \.note\.err\[role\]\{min-height:20px;margin:8px 0 0/.test(css), 'one reserved, muted error line that does not shift layout');
assert.ok(/\.ob \.note\.err\{color:var\(--mut\)/.test(css), 'error text is muted');
{ const d = mk('en', full()); d.f.go(3); assert.ok(/aria-disabled/.test(d.out.v) === false); }
assert.ok(fn('obGate').includes("aria-disabled"), 'obGate toggles aria-disabled');

/* (A10) header and footer */
assert.ok(/\.ob-hd\{[^}]*height:56px/.test(css), 'one fixed header height');
assert.ok(/\.ob-nav\{[^}]*min-height:72px/.test(css) && /\.ob-nav\{[^}]*padding:12px 0 calc\(16px \+ env\(safe-area-inset-bottom,0px\)\)/.test(css), 'footer: fixed height, safe-area padding');
assert.ok(/\.obc\{[^}]*display:flex;flex-direction:column/.test(css) && /\.ob-mid\{[^}]*overflow-y:auto/.test(css) && /\.ob-nav\{flex:none/.test(css) && /\.ob-hd\{flex:none/.test(css), 'header and footer pinned, content scrolls');
assert.ok(!/\.ob\{[^}]*align-items:center/.test(css), 'no vertical centering');
assert.ok(/\.ob-lg\.on\{[^}]*text-decoration:underline;text-decoration-thickness:1px/.test(css), 'selected language: ink with hairline underline');
for (const L of ['en', 'es']) {
  const h = [], n = [];
  for (const m of subsets) { const d = mk(L, Object.assign(full(), { mods: m })); for (const s of new Function('LANG', 'S', fn('obSeq') + ';return obSeq(S)')(L, m)) { d.f.go(s, s == 7 ? 1 : 0); d.f.stop(); const v = d.out.v;
    assert.equal(v.split('<div class="ob-hd">').length - 1, 1, 'one header');
    assert.ok(/data-lg="en"[^>]*>English<\/button><span aria-hidden="true">·<\/span><button[^>]*data-lg="es"[^>]*>Español<\/button>/.test(v) && v.includes('data-a="theme"'), 'English · Español and theme button');
    assert.ok(!/class="btn[^"]*lgb/.test(v), 'language is text links, not buttons');
    assert.equal(v.split('<div class="ob-nav">').length - 1, s == 11 ? 0 : 1, 'one footer, none on welcome');
    h.push(v.slice(v.indexOf('<div class="ob-hd">'), v.indexOf('<div class="ob-mid')).replace('<span class="ob-wm">Forma</span>', '<span></span>').replace(/ on"| class="ob-lg on"/g, '"').replace(/aria-pressed="(true|false)"/g, '')); } }
  assert.equal(new Set(h.map(x => x.replace(/class="ob-lg( on)?"/g, '').replace(/ on/g, ''))).size, 1, 'header markup identical on every screen');
}

/* (A11) welcome */
for (const L of ['en', 'es']) {
  const d = mk(L, empty({ health: true })); d.f.go(11); const v = d.out.v;
  assert.ok(v.includes('<span class="ob-wm">Forma</span>') && v.includes('id="onm"') && /data-a="onx">(Start|Empezar)</.test(v), 'wordmark, name field and Start');
  assert.ok(!/placeholder/.test(v.slice(v.indexOf('id="onm"'), v.indexOf('>', v.indexOf('id="onm"')))), 'no name placeholder');
  assert.ok(!/e\.g\. Diego|p\. ej\. Diego/.test(v) && /(Your name \(optional\)|Tu nombre \(opcional\))/.test(v), 'label stays');
  assert.ok(/<div class="ob-pv" aria-hidden="true"><div class="card hero bt-hero tdc"><div class="tdr"><div class="ring">/.test(v) && v.includes('class="tdmac"') && v.includes('stroke-dashoffset'), 'decorative Today calorie card preview with ring and macros');
  assert.ok(v.indexOf('data-a="onx"') < v.indexOf('class="ob-pv"'), 'preview below the Start button');
  const pvh = v.slice(v.indexOf('class="ob-pv"'));
  assert.ok(/class="btn p tdlog"/.test(pvh) && pvh.indexOf('hero bt-hero') < pvh.indexOf('tdlog'), 'Log meal bar follows the olive card');
  assert.equal((pvh.match(/class="card tdt"/g) || []).length, 2, 'two Water and Steps tiles');
  assert.ok(pvh.indexOf('tdlog') < pvh.indexOf('class="tdg"'), 'tiles follow the Log meal bar');
  assert.ok(L == 'es' ? /Registrar comida/.test(pvh) && /Agua/.test(pvh) && /Pasos/.test(pvh) && /5\.200/.test(pvh) : /Log meal/.test(pvh) && /3<\/b><span class="mut">of 9 glasses/.test(pvh) && /5,200/.test(pvh), 'localized tile numbers');
  assert.ok(!/<button[^>]*data-a/.test(pvh), 'preview has no live actions');
  assert.ok(!/NaN|undefined/.test(v));
}
for (const n of ['.obc h1', '.ob-wc h1', '.ob-brand', '.ob-sub', '.ob-wm', '.ob-pv']) assert.ok(!/italic/.test(ob(n)), n + ' is upright');
assert.ok(/\.obc h1\{font:500 28px\/1\.15 'Cormorant Garamond'[^}]*font-style:normal/.test(css), 'question titles: Cormorant upright');
assert.ok(/\.ob-wc h1\{font-size:32px/.test(css), 'welcome headline 32px');
assert.ok(/\.ob-brand\{[^}]*font:400 16px\/24px Montserrat[^}]*color:var\(--mut\)/.test(css), 'subtitle Montserrat 400 16/24 muted');
assert.ok(!/gradient|blur\(|box-shadow:0 0 \d+px/i.test(ob('.ob-pv') + ob('.ob-wm') + ob('.ob-cel')), 'no gradients or glows');
{
  const pv = css.match(/(?<!>)\.ob-pv\{[^}]*\}/)[0], fl = css.match(/\.ob-wc>\.ob-pv\{[^}]*\}/);
  assert.ok(/overflow:hidden/.test(pv) && !/(^|[;{])(min-|max-)?height:\s*\d/.test(pv) && !/margin-top:auto/.test(pv), 'preview box: overflow hidden, no fixed pixel height');
  assert.ok(fl && /flex:1 1 0/.test(fl[0]) && /min-height:0/.test(fl[0]), 'preview fills the remaining height under Start');
  assert.ok(!/\.ob-pv \.(card|hero)\{[^}]*min-height/.test(css), 'olive card has no fixed min-height, it is as tall as its content');
  assert.ok(/\.ob-pv\{display:flex;flex-direction:column;gap:12px\}/.test(css), 'preview rows use the 12px Today gap');
  const pc = css.match(/\.ob-pv \.hero\{[^}]*\}/)[0];
  assert.ok(/align-content:(start|flex-start)/.test(pc) && !/align-content:center|justify-content:center/.test(pc), 'preview card content is top-aligned, not centered');
  assert.ok(/padding:(20|21|22|23|24)px/.test(pc), 'preview card keeps normal 20-24px top padding');
  assert.ok(/@media\(max-height:\d+px\)\{\.ob-pv\{display:none\}\}/.test(css), 'hidden on short screens');
  assert.ok(/\.ob-wc:has\(input:focus\) \.ob-pv\{display:none\}/.test(css), "hidden while the name input is focused (keyboard)");
  assert.ok(/\.ob-mid\.ob-wc\{[^}]*padding-bottom:0/.test(css) && /\.obc\{[^}]*height:100%/.test(css) && /\.ob\{position:fixed;inset:0/.test(css), 'area reaches the bottom edge');
}
assert.ok(!/class="ob-brand"[^>]*>[^<]*<em|<i>/.test(fn('obr')), 'no italic markup');

/* (A12) modules and goal */
for (const L of ['en', 'es']) {
  const d = mk(L, full()); d.f.go(9); assert.ok(!/Studies|Estudios|coming soon|pronto|opt soon/.test(d.out.v), 'no Studies card');
  assert.equal((d.out.v.match(/class="opt /g) || []).length, 3, 'three modules');
  d.f.go(6); const v = d.out.v, last = v.lastIndexOf('data-a="ogl"');
  assert.equal((v.match(/data-a="ogl"/g) || []).length, 3);
  assert.ok(v.indexOf('id="mib"') > last, 'accordion below the three goal cards');
}
assert.ok(!/\.opt\.soon/.test(css.slice(css.indexOf('.ob .opt{'), css.indexOf('.ob .opt{') + 3000)), 'no .soon style in onboarding');

/* (A13) units */
for (const L of ['en', 'es']) {
  const S = empty({ health: true }), d = mk(L, S);
  d.f.go(3); assert.equal(S.p.hu, 'cm'); assert.ok(/id="whl-h"/.test(d.out.v), 'field shown at once');
  assert.ok(d.out.v.indexOf('class="seg ob-un"') < d.out.v.indexOf('id="whl-h"'), 'unit control above the field');
  d.f.go(4); assert.equal(S.p.wu, 'kg'); assert.ok(/id="whl-w"/.test(d.out.v));
  const S2 = empty({ health: true }); S2.p.hu = 'in'; S2.p.wu = 'lb'; const e = mk(L, S2); e.f.go(3); e.f.go(4); assert.equal(S2.p.hu, 'in'); assert.equal(S2.p.wu, 'lb', 'existing choice kept');
  assert.ok(/<summary class="ob-wh"><span>(Use the wheel|Usar la rueda)<\/span><svg data-i="chevron-down"/.test(d.out.v), 'wheel row with the line chevron from the icon set');
}
assert.ok(/\.ob \.ob-wh\{display:flex;align-items:center;[^}]*min-height:44px/.test(css), 'wheel row 44px, label centered');
assert.ok(/ob-un\{[^}]*border:1px solid var\(--line\)/.test(css), 'quiet segmented control');
assert.ok(new Function('p', fn('obUnit') + ';return[obUnit("h","es",p),obUnit("w","es",p),obUnit("h","en",p),obUnit("w","en",p)]')({}).join() == 'cm,kg,cm,kg');

/* (A14) summary */
for (const [L, t] of [['en', 'Your plan is ready'], ['es', 'Tu plan está listo']]) {
  const d = mk(L, full()); d.f.go(7, 1); d.f.stop(); const v = d.out.v;
  assert.ok(v.includes(`<h1 id="oh1" tabindex="-1">${t}</h1>`) && !t.includes('!'), t);
  assert.ok(v.includes('class="ob-cel"') && !/<i style="--a/.test(v) && !/class="pg"|class="cap ob-st"/.test(v), 'celebration is a single circle, no counter');
  assert.ok(/data-a="onx">(Start|Empezar)</.test(v) && v.indexOf('<div class="ob-nav">') > v.indexOf('ob-stats'), 'Start in the pinned footer');
  const b = mk(L, full()); b.f.go(7, 0); b.f.stop(); assert.ok(!/!/.test(b.out.v.match(/<h1[^>]*>.*?<\/h1>/)[0]), 'no exclamation while building');
}
assert.ok(!/All set|¡Listo/.test(fn('obr')), 'old title gone');
assert.ok(/\.ob-cel\{[^}]*width:56px;height:56px[^}]*background:var\(--pri\);color:var\(--onpri\)[^}]*animation:obpop 320ms/.test(css), '56px burgundy circle with on-primary check, short scale-in');
assert.ok(/@keyframes obpop\{from\{opacity:0;transform:scale\(\.8\)\}to\{opacity:1;transform:scale\(1\)\}\}/.test(css), 'opacity and transform only');

/* (A15) dialog, inert, focus */
assert.ok(/<div class="ob" id="ob" hidden role="dialog" aria-modal="true" aria-labelledby="oh1">/.test(html), '#ob is a labelled modal dialog');
{
  const mkEl = (id, ah) => { const a = {}; if (ah != null) a['aria-hidden'] = ah; return { id, tagName: 'DIV', dataset: {}, inert: false, getAttribute: k => (k in a ? a[k] : null), setAttribute: (k, v) => { a[k] = String(v) }, removeAttribute: k => { delete a[k] }, hasAttribute: k => k in a, a }; };
  const obEl = mkEl('ob'), nav = mkEl('nav'), main = mkEl('main', 'false'), toast = mkEl('toast'), scr = Object.assign(mkEl('s'), { tagName: 'SCRIPT' });
  const doc = { body: { children: [nav, main, toast, obEl, scr] } };
  const lock = new Function('$', 'document', 'let obLast=5;' + fn('obLock') + ';return obLock')(() => obEl, doc);
  lock(true);
  assert.ok(nav.inert && 'inert' in nav.a && nav.a['aria-hidden'] == 'true' && main.inert && main.a['aria-hidden'] == 'true', 'app root inert and aria-hidden while open');
  assert.ok(!obEl.inert && !('aria-hidden' in obEl.a) && !('inert' in scr.a) && !('inert' in toast.a), '#ob, scripts and the toast stay live');
  lock(true); lock(false);
  assert.ok(!nav.inert && !('inert' in nav.a) && !('aria-hidden' in nav.a), 'restored');
  assert.equal(main.a['aria-hidden'], 'false', 'own aria-hidden restored');
}
{ const e = fn('obEnd'), c = fn('obCancel'); assert.ok(e.indexOf('obLock(false)') > 0 && e.split('obLock(false)').length == 3 && c.includes('obLock(false)'), 'closing restores on every exit'); assert.ok(fn('obr').includes('obLock(true)')); }
assert.ok(fn('obFocus').includes("$('#oh1')") && src.includes("oi=sq[sq.indexOf(oi)+1];obr();return obFocus()}") && src.includes("el.textContent='';obr();return obFocus()}") && src.includes("if(!S.done){$('#ob').hidden=false;obr();obFocus()}") && fn('obFix').includes('obFocus()') && fn('obRun').includes('obFocus()'), 'focus moves to the heading on every screen change and on open');

/* reduced motion, animation budget, screens */
assert.ok(/@media\(prefers-reduced-motion:reduce\)\{\.ob-cel,\.ob-ln\{animation:none!important\}\.ob-pv\{animation-name:obfade!important;transform:none\}/.test(css), 'reduced motion: no celebration, welcome preview fades only');
{
  const ms = [...css.matchAll(/(\.ob[^{}]*)\{[^}]*?animation:[^;}]*?(\d*\.?\d+)(ms|s)\b/g)].map(m => (m[3] == 's' ? +m[2] * 1000 : +m[2]));
  assert.ok(ms.length >= 3 && ms.every(x => x <= 2000), 'every onboarding animation lasts at most 2 s: ' + ms);
  assert.ok(!/animation:[^;}]*infinite/.test(css.slice(css.indexOf('.ob-cel{'), css.indexOf('.ob-cel{') + 400)));
  const run = new Function('const OB_BUILD_MS=1800;' + fn('obAnim') + ';return obAnim')(); assert.ok(run(false) <= 2000 && run(true) === 0);
}
for (const m of subsets) assert.ok(new Function(fn('obSeq') + ';return obSeq')()(m).length <= 10);
assert.ok(/\.ob-cel|ob-pv/.test(css));

/* (P3 P10 P11) copy and cards */
{
  const en = mk('en', full()), es = mk('es', full());
  en.f.go(9); assert.ok(en.out.v.includes('Choose one or more. You can change it later.')); es.f.go(9); assert.ok(es.out.v.includes('Elige uno o más. Puedes cambiarlo después.'));
  en.f.go(1); assert.ok(en.out.v.includes('For your calorie estimate') && en.out.v.includes('We use a standard formula') && (en.out.v.match(/data-a="osx"/g) || []).length == 2 && en.out.v.includes('class="hlp"') && !en.out.v.includes('Sex assigned'));
  es.f.go(1); assert.ok(es.out.v.includes('Para estimar tus calorías') && es.out.v.includes('Usamos una fórmula estándar'));
}
assert.ok(/\.hlp\{[^}]*width:44px;height:44px/.test(css), '? button 44x44');
assert.ok(/\.ob \.opt \.opt-ck\{[^}]*top:18px[^}]*width:20px;height:20px;border-radius:50%[^}]*background:var\(--pri\);color:var\(--onpri\)/.test(css), 'selected check: 20px burgundy circle on the title line');
assert.ok(/\.ob \.opt\.on\{border-color:var\(--pri\);border-width:1\.5px;box-shadow:none/.test(css), 'selected card border 1.5px');

/* every screen, both languages, every phase: no undefined or NaN, no em dash, no exclamation in headings */
for (const L of ['en', 'es']) for (const m of subsets) for (const ph of [0, 1]) for (const red of [false, true]) {
  const d = mk(L, Object.assign(full(), { mods: m }), { red });
  for (const n of [11, 9, 1, 2, 3, 4, 5, 6, 10, 7]) { d.f.go(n, ph); d.f.stop(); assert.ok(!/undefined|NaN|\u2014/.test(d.out.v), `${L} ${n}: ${d.out.v.slice(0, 120)}`); assert.ok(!/!/.test(d.out.v.match(/<h1[^>]*>.*?<\/h1>/)[0])); }
}
/* forma-v172: the welcome preview hides only while the name input has focus, never because the heading (#oh1) holds programmatic focus */
{
  const hide = css.match(/[^{}]*\.ob-pv\s*\{display:none\}/g).map((x) => x.replace(/^.*\*\//, '').trim());
  const rules = hide.filter((x) => x.startsWith('.ob-wc'));
  assert.ok(rules.length >= 1, 'a hide rule for .ob-wc .ob-pv exists');
  for (const r of rules) { assert.ok(!/:focus-within/.test(r) || /input/.test(r), 'hide rule must not use bare :focus-within: ' + r); }
  assert.ok(rules.some((r) => /:has\(input:focus\)/.test(r)), ':has(input:focus) rule');
  assert.ok(rules.some((r) => /\.ob-wc\.kb /.test(r)), '.kb fallback rule');
  const kb = new Function('document', fn('obKb') + ';return obKb');
  const mkw = () => { const s = new Set(); return { s, classList: { toggle: (c, on) => (on ? s.add(c) : s.delete(c)) } }; };
  const w = mkw(), inp = { id: 'onm', closest: () => w }, h1 = { id: 'oh1', closest: () => w };
  const f = kb({});
  f({ type: 'focusin', target: h1 }); assert.ok(!w.s.has('kb'), 'focusing the heading does not hide the preview');
  f({ type: 'focusin', target: inp }); assert.ok(w.s.has('kb'), 'focusing the name input hides it');
  f({ type: 'focusout', target: inp }); assert.ok(!w.s.has('kb'), 'blur shows it again');
}
console.log('onboarding-tanda3: OK');
process.exit(0);
