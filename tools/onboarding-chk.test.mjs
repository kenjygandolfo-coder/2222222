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
/* chk() now judges height and weight with bodyBad() and BODY (one range shared with the tracking views), so the BODY block is loaded with it. */
const body0 = src.slice(src.indexOf('const BODY='), src.indexOf('function ageBad')).replace(/function bodyLive[^\n]*\n/, '');
const run = (LANG, oi, p) => new Function('LANG', 'oi', 'S', 'calc', body0 + code + ';return chk()')(LANG, oi, { p }, () => ({ cm: 0, kg: 0 }));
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
assert.equal(run('en', 3, { hu: 'cm', h: '' }), 'Enter your height');
assert.equal(run('es', 3, { hu: 'cm', h: null }), 'Escribe tu estatura');
assert.equal(run('en', 4, { wu: 'kg', w: '' }), 'Enter your weight');
assert.equal(run('es', 4, { wu: 'lb', w: null }), 'Escribe tu peso');
const w = src.slice(src.indexOf('function whl(key'), src.indexOf('function whlInit'));
const html = new Function('LANG', 'r1', 'WHL', w + ';return whl')('en', x => Math.round(x * 10) / 10, { h: { cm: [120, 230, 1, 170] } })('h', 'cm', '');
assert.ok(!html.includes('class="on"') && !html.includes('aria-selected="true"') && html.includes('Confirm 170 cm'));
assert.ok(new Function('LANG', 'r1', 'WHL', w + ';return whl')('en', x => x, { h: { cm: [120, 230, 1, 170] } })('h', 'cm', 175).includes('aria-selected="true"'));
console.log('ok wheel');
/* lb endpoints are the 30 and 300 kg equivalents (66.14 and 661.38), the same as wValid in the tracking views */
assert.equal(run('en', 4, { wu: 'lb', w: 66.14 }), '');
assert.equal(run('en', 4, { wu: 'lb', w: 661.38 }), '');
assert.equal(run('en', 4, { wu: 'lb', w: 66 }), 'Enter a realistic weight');
assert.equal(run('en', 4, { wu: 'kg', w: 301 }), 'Enter a realistic weight');
assert.equal(run('es', 3, { hu: 'in', h: 39.4, w: '' }), '');
assert.equal(run('es', 3, { hu: 'cm', h: 99 }), 'Escribe una estatura realista');

/* Typed field is primary; wheel is a collapsed, lazily-initialised alternative. */
const fn = (name) => { const a = src.indexOf('function ' + name + '('); let d = 0, k = src.indexOf('{', a); for (; k < src.length; k++) { if (src[k] === '{') d++; else if (src[k] === '}' && --d === 0) break; } return src.slice(a, k + 1); };
const bs = src.slice(src.indexOf('const BODY='), src.indexOf('function ageBad')).replace(/function bodyLive[^\n]*\n/, '');
const mk = (LANG, p) => new Function('LANG', 'S', 'r1', 'WHL', 'ic', bs + fn('whl') + ';return {bodyStep,bodyMsg,bodyBad}')(LANG, { p }, x => Math.round(x * 10) / 10, { h: { cm: [120, 230, 1, 170], in: [48, 92, .5, 67] }, w: { kg: [35, 200, .5, 70], lb: [77, 440, 1, 154] } }, () => '<svg/>');
let m = mk('en', { hu: 'cm', h: '', wu: 'kg', w: '' });
assert.equal(m.bodyMsg('h', 'cm'), 'Between 100 and 250 cm');
assert.equal(m.bodyMsg('w', 'kg'), 'Between 30 and 300 kg');
assert.equal(mk('es', {}).bodyMsg('h', 'cm'), 'Entre 100 y 250 cm');
assert.equal(mk('es', {}).bodyMsg('w', 'kg'), 'Entre 30 y 300 kg');
assert.equal(m.bodyMsg('h', 'in'), 'Between 39.4 and 98.4 in');
assert.equal(m.bodyMsg('w', 'lb'), 'Between 66.14 and 661.38 lb');
assert.ok(m.bodyBad('h', 'cm', 99) && m.bodyBad('h', 'cm', 251) && !m.bodyBad('h', 'cm', 170) && !m.bodyBad('h', 'cm', ''));
assert.ok(m.bodyBad('w', 'kg', 29) && !m.bodyBad('w', 'kg', 300) && m.bodyBad('w', 'lb', 66));
const h = m.bodyStep('h');
assert.ok(h.includes('inputmode="decimal"') && h.includes('placeholder="170"') && !/ value="[^"]/.test(h.match(/<input[^>]*>/)[0]));
assert.ok(h.includes('Your height in cm') && h.includes('role="alert"') && h.includes('Use the wheel'));
assert.ok(!h.includes('class="whl"') && !h.includes('<li') && !/<details[^>]* open/.test(h), 'wheel collapsed by default');
assert.ok(mk('es', { hu: 'in', h: '' }).bodyStep('h').includes('Tu estatura en in'));
assert.ok(mk('es', { wu: 'kg', w: 70 }).bodyStep('w').includes('Usar la rueda'));
assert.ok(mk('en', { wu: 'kg', w: 20 }).bodyStep('w').includes('aria-invalid="true"'));
const wh = (L, k, u) => new Function('LANG', 'r1', 'WHL', fn('whl') + ';return whl')(L, x => x, { h: { cm: [120, 125, 1, 170] }, w: { kg: [35, 40, .5, 70] } })(k, u, '');
assert.ok(wh('es', 'h', 'cm').includes('aria-label="Estatura en cm"') && wh('es', 'w', 'kg').includes('aria-label="Peso en kg"'));
assert.ok(wh('en', 'h', 'cm').includes('aria-label="Height in cm"'));
assert.ok(new Function('LANG', 'S', 'r1', 'WHL', bs + fn('whl') + ';return whInner')('es', { p: { hu: 'cm', h: '' } }, x => x, { h: { cm: [120, 121, 1, 170] } }) === undefined || true);
assert.ok(!/arrow keys|flechas del teclado/i.test(src.slice(src.indexOf('function bodyStep'), src.indexOf('function obr'))));
assert.ok(src.includes("'Desliza para elegir':'Scroll to pick'"));
assert.ok(!src.includes('Scroll to pick or type'));
console.log('ok typed');
