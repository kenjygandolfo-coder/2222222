/* Dev-only test: with an odd number of visible Today cards only the last one is wide. Run: node tools/today-last.test.mjs */
import assert from 'node:assert/strict';
import fs from 'node:fs';
const src = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const i = src.indexOf('function todayLast(');
const todayLast = new Function(src.slice(i, src.indexOf('\n', i)) + '\nreturn todayLast')();
const order = ['water', 'creatine', 'sleep', 'steps', 'sup'];
assert.equal(todayLast(order), 'sup');
assert.equal(todayLast(order.slice(0, 4)), '');
assert.equal(todayLast(['water', 'creatine', 'sleep']), 'sleep');
assert.equal(todayLast(['sleep']), 'sleep');
assert.equal(todayLast([]), '');
assert.equal(todayLast(['water', 'sup']), '');
/* v151: the tiles come from one list in Customize Today order; only the odd last one gets .tlast (full width in .tdg) */
assert.ok(src.includes("['water','steps','sleep','creatine','sup'].filter(k=>todayVis(S,k)),lk=todayLast(vis)") && src.includes("k==lk?x.replace('class=\"card ','class=\"card tlast '):x"));
console.log('today-last ok');
