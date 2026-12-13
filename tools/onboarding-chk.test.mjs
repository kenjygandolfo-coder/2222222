/* Dev-only test of onboarding chk() messages. Run: node tools/onboarding-chk.test.mjs */
import assert from 'node:assert/strict';
import fs from 'node:fs';
const src = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const i = src.indexOf('\nfunction chk(');
let d = 0, end = -1;
for (let k = src.indexOf('{', i); k < src.length; k++) {
  if (src[k] === '{') d++;
  else if (src[k] === '}' && --d === 0) { end = k + 1; break; }
}
const code = src.slice(i + 1, end);
const run = (LANG, oi, p) => new Function('LANG', 'oi', 'S', 'calc', code + ';return chk()')(LANG, oi, { p }, () => ({ cm: 0, kg: 0 }));
assert.equal(run('en', 1, {}), 'Pick your sex');
assert.equal(run('es', 1, {}), 'Elige tu sexo');
assert.equal(run('en', 5, {}), 'Pick how active you are');
assert.equal(run('es', 5, {}), 'Elige tu nivel de actividad');
assert.equal(run('en', 6, {}), 'Pick your goal');
assert.equal(run('es', 6, {}), 'Elige tu objetivo');
assert.equal(run('en', 3, {}), 'Choose centimeters or inches');
assert.equal(run('en', 1, { sex: 'm' }), '');
console.log('ok');
