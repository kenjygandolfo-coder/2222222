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
assert.ok(src.includes('hab(day,lk==\'sleep\')') && src.includes('supCard(day,lk==\'sup\')'));
console.log('today-last ok');
