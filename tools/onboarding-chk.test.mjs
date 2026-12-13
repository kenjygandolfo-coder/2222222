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
assert.equal(run('en', 2, { age: 500 }), 'Between 12 and 100 years');
assert.equal(run('es', 2, { age: 500 }), 'Entre 12 y 100 años');
assert.equal(run('es', 2, { age: '' }), 'Entre 12 y 100 años');
assert.equal(run('en', 2, { age: 30 }), '');
console.log('ok');
/* Height/weight must be confirmed: unset values block Continue, no default is assumed. */
assert.equal(run('en', 3, { hu: 'cm', h: '' }), 'Scroll the wheel to set your height');
assert.equal(run('es', 3, { hu: 'cm', h: null }), 'Desplaza la rueda para elegir tu estatura');
assert.equal(run('en', 4, { wu: 'kg', w: '' }), 'Scroll the wheel to set your weight');
assert.equal(run('es', 4, { wu: 'lb', w: null }), 'Desplaza la rueda para elegir tu peso');
const w = src.slice(src.indexOf('function whl(key'), src.indexOf('function whlInit'));
const html = new Function('LANG', 'r1', 'WHL', w + ';return whl')('en', x => Math.round(x * 10) / 10, { h: { cm: [120, 230, 1, 170] } })('h', 'cm', '');
assert.ok(!html.includes('class="on"') && !html.includes('aria-selected="true"') && html.includes('Confirm 170 cm'));
assert.ok(new Function('LANG', 'r1', 'WHL', w + ';return whl')('en', x => x, { h: { cm: [120, 230, 1, 170] } })('h', 'cm', 175).includes('aria-selected="true"'));
console.log('ok wheel');
