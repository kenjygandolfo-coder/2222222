/* Dev-only test for the cut calorie target (standard 1%/week cap and aggressive minicut).
   Extracts the REAL cutTarget() and calc() from index.html. Run: node tools/cut-target.test.mjs */
import assert from 'node:assert/strict';
import fs from 'node:fs';
const src = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
function fn(name) {
  const i = src.indexOf('\nfunction ' + name + '(');
  if (i < 0) throw new Error('function not found: ' + name);
  let d = 0;
  for (let k = src.indexOf('{', i); k < src.length; k++) {
    if (src[k] === '{') d++;
    else if (src[k] === '}' && --d === 0) return src.slice(i + 1, k + 1);
  }
}
const r1 = v => Math.round(v * 10) / 10;
const mk = new Function('r1', fn('cutTarget') + fn('calc') + 'return {cutTarget,calc,set:o=>{S=o}};');
let S;
const api = new Function('r1', 'let S;' + fn('cutTarget') + fn('calc') + 'return {cutTarget,calc,set:o=>{S=o}};')(r1);

// standard: 70 kg, TDEE 2609. Cap = 770 kcal, so target 1839 (not 1680)
let t = api.cutTarget(70, 70, 2609, 'm', false);
assert.equal(t.target, 1839);
assert.ok(2609 - t.target <= 70 * 0.01 * 7700 / 7 + 1);
// low TDEE: the 24 kcal reference is higher than the cap bound, never above TDEE
t = api.cutTarget(70, 70, 1700, 'f', false);
assert.equal(t.target, 1700 - 770 > 1680 ? 930 : 1680);
assert.ok(t.target <= 1700);
// minicut: maintenance - 1000
t = api.cutTarget(70, 70, 2609, 'm', true);
assert.equal(t.target, 1609);
assert.ok(2609 - t.target >= 1000);
// safety floor
t = api.cutTarget(55, 55, 2000, 'f', true);
assert.equal(t.target, 1200); assert.ok(t.floored);
t = api.cutTarget(70, 70, 2200, 'm', true);
assert.equal(t.target, 1500);
// calc: protein 2.5 g/kg and fat min 50 g in minicut, 2 g/kg standard
const p = { sex: 'm', w: 70, wu: 'kg', h: 175, hu: 'cm', age: 30, act: 1.55, goal: 'cut', bf: '' };
api.set({ p: { ...p } });
let c = api.calc();
assert.equal(c.P, 140); assert.equal(c.mini, false);
api.set({ p: { ...p, mini: 1 } });
c = api.calc();
assert.equal(c.P, 175); assert.equal(c.mini, true);
assert.ok(c.tdee - c.target >= 1000 || c.target === c.mfl);
assert.ok(c.F >= 50);
// manual negative adjustment cannot push a minicut below the floor
api.set({ p: { ...p, mini: 1, adj: -5000 } });
c = api.calc();
assert.ok(c.target >= c.mfl, 'floor holds with manual adj');
// mini flag ignored when goal is not cut
api.set({ p: { ...p, mini: 1, goal: 'maint' } });
c = api.calc();
assert.equal(c.mini, false); assert.equal(c.P, 112);
console.log('cut-target ok');
