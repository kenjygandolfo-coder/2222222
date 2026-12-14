/* Dev-only test (forma-v148): plain-language glossary and the "?" help button.
   GLOSS (en title + text, es in the DXG dictionary), hlp()/hlpn() markup, the `help` icon, and that the main
   labels no longer show bare jargon. Run: node tools/glossary.test.mjs */
import assert from 'node:assert/strict';
import fs from 'node:fs';
const src = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
let n = 0;
const t = (name, fn) => { fn(); n++; console.log('ok - ' + name); };

function fn(name) {
  const i = src.indexOf('\nfunction ' + name + '(');
  assert.ok(i >= 0, 'function not found: ' + name);
  let d = 0;
  for (let k = src.indexOf('{', i); k < src.length; k++) {
    if (src[k] === '{') d++;
    else if (src[k] === '}' && --d === 0) return src.slice(i + 1, k + 1);
  }
  throw new Error('unbalanced: ' + name);
}
const g0 = src.indexOf('const GLOSS={'), g1 = src.indexOf('\n', src.indexOf('const hlpn='));
assert.ok(g0 > 0 && g1 > g0, 'GLOSS block found');
const block = src.slice(g0, g1);
const icn = src.slice(src.indexOf('const ICN={'), src.indexOf('function ic(n,c)'));
const dxg = src.slice(src.indexOf('const DXG={'), src.indexOf('\n', src.indexOf('const DXG={')));
const DXG = new Function(dxg.slice(0, dxg.indexOf(';for(const k in DXG)')) + ';return DXG')();
assert.ok(dxg.includes('for(const k in DXG)D[k]=DXG[k]'), 'DXG merged into D');
assert.ok(src.indexOf('const DXG=') < src.indexOf('const DK=Object.keys(D)'), 'DXG merged before DK is computed');
const api = new Function('ic', block + ';return{GLOSS,hlp,hlpn,hlpId}')((n) => `<i data-ic="${n}"></i>`);
const { GLOSS, hlp, hlpn } = api;
const stripFn = name => fn(name);

t('GLOSS has the required keys with en title and text', () => {
  for (const k of ['rir', '1rm', 'myo', 'bmr', 'tdee', 'hb', 'rpe', 'sets']) {
    assert.ok(GLOSS[k], 'GLOSS.' + k);
    const [title, text] = GLOSS[k];
    assert.ok(title.length > 3 && text.length > 20, k + ' has title and explanation');
    assert.ok(!/[!—]/.test(title + text), k + ' has no exclamation mark or em dash');
    assert.ok(!/\p{Extended_Pictographic}/u.test(title + text), k + ' has no emoji');
  }
});

t('every GLOSS string has a Spanish translation in D', () => {
  for (const [k, [title, text]] of Object.entries(GLOSS)) {
    for (const s of [title, text]) {
      assert.ok(DXG[s], 'missing es for ' + k + ': ' + s);
      assert.notEqual(DXG[s], s, 'es equals en for ' + k);
    }
  }
  assert.ok(/\^What does \(\.\+\) mean/.test(src), 'aria-label regex translation exists');
});

t('the help icon is a one-line svg fragment in ICN', () => {
  assert.ok(/^help:'<(path|circle)[^\n]*\/>',?$/m.test(icn), 'ICN.help');
});

t('hlp() renders an accessible button and hlpn() the note it controls', () => {
  for (const k of Object.keys(GLOSS)) {
    const b = hlp(k, 'x'), note = hlpn(k, 'x');
    assert.ok(b.startsWith('<button type="button" class="hlp"'), k + ' button');
    assert.ok(b.includes('data-ic="help"'), k + ' uses the help icon');
    assert.ok(b.includes(`aria-label="What does ${GLOSS[k][0]} mean?"`), k + ' aria-label');
    assert.ok(b.includes('aria-expanded="false"'), k + ' aria-expanded');
    const id = /aria-controls="([^"]+)"/.exec(b)[1];
    assert.ok(note.includes(`id="${id}"`) && /\shidden>/.test(note), k + ' note exists, hidden, same id');
    assert.ok(note.includes(GLOSS[k][1]), k + ' note carries the explanation');
  }
  assert.notEqual(hlp('rir', 'a'), hlp('rir', 'b'), 'ctx gives distinct ids');
});

t('click handler toggles hidden and aria-expanded (second tap closes)', () => {
  assert.ok(/if\(a=='hlp'\)\{const t=document\.getElementById\(b\.getAttribute\('aria-controls'\)\);if\(t\)\{const o=t\.hidden;t\.hidden=!o;b\.setAttribute\('aria-expanded',String\(o\)\)\}return\}/.test(src));
});

t('onboarding step 1 has no bare Harris-Benedict and offers help', () => {
  const ob = fn('obr');
  assert.ok(!/Harris-Benedict/.test(ob), 'no Harris-Benedict in obr()');
  assert.ok(/standard formula/.test(ob) && /resting calories/.test(GLOSS.hb[1]) && ob.includes("hlp('hb','ob')") && ob.includes("hlpn('hb','ob')"));
  assert.ok(/Harris-Benedict/.test(GLOSS.hb[1]), 'the technical name lives in the help text');
});

t('res() uses plain labels with help, not bare BMR/TDEE', () => {
  const r = fn('res');
  assert.ok(r.includes('Resting calories') && r.includes('Total daily burn'));
  assert.ok(!/\(BMR\)|\(TDEE\)|Resting burn/.test(r), 'no bare jargon in res()');
  for (const k of ['bmr', 'tdee']) assert.ok(r.includes(`hlp('${k}','res')`) && r.includes(`hlpn('${k}','res')`), k);
  assert.ok(DXG['Resting calories (BMR)'] && /Calorías en reposo/.test(DXG['Resting calories (BMR)']));
  assert.ok(!/\bTMB\b|\bGET\b/.test(src.slice(src.indexOf('"Resting calories":'), src.indexOf('"Resting calories":') + 400)), 'es labels do not lead with TMB/GET');
});

t('hlp is used on the Gym screens and the calculators', () => {
  const need = { gequipCard: ["hlp('rir','g3')", "hlp('myo','g3')", "hlp('eqj','g3')", "hlp('warm','g3')", "hlp('prog','g3')", "hlp('meth','g3')", "hlp('rest','g3')"], gMuscleCard: ["hlp('sets','vol')"], gcalcPanel: ["hlp('1rm','calc')"], gcalPanel: ["hlp('rir','cal')"], grecCard: ["hlp('recov','home')"] };
  for (const [f, ks] of Object.entries(need)) { const c = stripFn(f); for (const k of ks) assert.ok(c.includes(k), f + ' calls ' + k); }
  assert.ok(/hlp\('rir','wd'\)/.test(src) && /hlp\('rpe','wd'\)/.test(src), 'Effort scale details has RIR and RPE help');
  assert.ok(/hlp\('rir','lg'\)/.test(src), 'log workout modal has RIR help');
});

t('main labels lead with plain language', () => {
  assert.ok(src.includes('Reps in reserve (RIR) per set'));
  assert.ok(src.includes('Effort scale: reps in reserve (RIR) and RPE'));
  assert.ok(src.includes('Activation sets (Myo-reps) to save time'));
  assert.ok(!src.includes('Effort scale (RIR / RPE)') && !src.includes('Myo-reps (to save time)'));
  assert.ok(!src.includes("formula='Maintenance (TDEE)'"));
});

t('notes are inline (no modal) and styled for 44px touch', () => {
  assert.ok(/\.hlp\{[^}]*width:44px;height:44px/.test(src), '.hlp 44px target');
  assert.ok(/class="note info hlpn"/.test(src));
});

console.log('\n' + n + ' glossary checks passed');
