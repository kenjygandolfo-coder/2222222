/* Tests the REAL undo-history functions sliced out of index.html (see fin-extract.mjs style). */
import assert from 'node:assert/strict';
import fs from 'node:fs';
const src = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
function fn(name) {
  const i = src.indexOf('\nfunction ' + name + '(');
  if (i < 0) throw new Error('function not found: ' + name);
  let d = 0, j = src.indexOf('{', i);
  for (let k = j; k < src.length; k++) {
    if (src[k] === '{') d++;
    else if (src[k] === '}' && --d === 0) return src.slice(i + 1, k + 1);
  }
  throw new Error('unbalanced: ' + name);
}
const N = ['undoSnap', 'undoApply', 'undoChanged', 'undoPushTo', 'undoTrim', 'undoRestoreTo', 'undoTokIdx'];
const U = new Function(N.map(fn).join('\n') + '\nreturn{' + N.join(',') + '}')();

// snapshot / restore of a deleted day entry, absent keys and nested paths
const S = { foods: [{ id: 1 }], log: { d1: [{ i: 1, q: 5 }], d2: [{ i: 2, q: 1 }] }, gym: { wl: { a: { d: 'x' } }, adis: 'a' } };
const s1 = U.undoSnap(S, ['log/d1', 'ate/d1', 'gym/wl/a', 'gym/adis', 'gym/dl']);
assert.equal(s1['ate/d1'], null, 'absent path snapshots as null');
assert.equal(s1['gym/dl'], null);
delete S.log.d1; delete S.gym.wl.a; delete S.gym.adis; S.ate = { d1: { 0: 1 } };
assert.equal(U.undoChanged(S, s1), true, 'change detected');
U.undoApply(S, s1);
assert.deepEqual(S.log.d1, [{ i: 1, q: 5 }]);
assert.deepEqual(S.gym.wl.a, { d: 'x' });
assert.equal(S.gym.adis, 'a');
assert.equal(S.ate.d1, undefined, 'path absent before is removed again');
assert.deepEqual(S.log.d2, [{ i: 2, q: 1 }], 'other days untouched');
assert.equal(U.undoChanged(S, s1), false, 'no change after restore');

// restoring creates missing parents
const T = {};
U.undoApply(T, { 'gym/wl/k': JSON.stringify({ d: 1 }) });
assert.deepEqual(T, { gym: { wl: { k: { d: 1 } } } });
const T2 = {};
U.undoApply(T2, { 'gym/wl/k': null });
assert.deepEqual(T2, {}, 'null on missing parents is a no-op');

// bound: keeps the newest 30
let L = [];
for (let i = 0; i < 45; i++) L = U.undoPushTo(L, { l: 'e' + i, s: {} }, 30);
assert.equal(L.length, 30);
assert.equal(L[0].l, 'e15');
assert.equal(L[29].l, 'e44');
assert.equal(U.undoPushTo(undefined, { l: 'x' }, 30).length, 1);

// size trim drops oldest, keeps at least one
const big = [{ l: 'a', s: { k: 'x'.repeat(100) } }, { l: 'b', s: { k: 'x'.repeat(100) } }, { l: 'c', s: { k: 'x'.repeat(100) } }];
assert.deepEqual(U.undoTrim(big, 200).map(e => e.l), ['c']);
assert.deepEqual(U.undoTrim(big, 100000).map(e => e.l), ['a', 'b', 'c']);
assert.equal(U.undoTrim(big, 1).length, 1);

// restoreTo undoes newest first down to index n
const R = { tasks: [1, 2, 3] };
let H = [];
H = U.undoPushTo(H, { l: 'one', s: U.undoSnap(R, ['tasks']) }, 30); R.tasks = [1, 2];
H = U.undoPushTo(H, { l: 'two', s: U.undoSnap(R, ['tasks']) }, 30); R.tasks = [1];
let r = U.undoRestoreTo(R, H, 1);
assert.deepEqual(R.tasks, [1, 2], 'only the newest entry undone');
assert.deepEqual(r.done.map(e => e.l), ['two']);
assert.equal(r.list.length, 1);
r = U.undoRestoreTo(R, r.list, 0);
assert.deepEqual(R.tasks, [1, 2, 3], 'older entry restored after the newer one');
assert.equal(r.list.length, 0);
assert.equal(U.undoRestoreTo(R, [], 0).done.length, 0);

// undo tokens: each delete owns its history entry id; Undo restores exactly that entry or does nothing
{
  const D = { tasks: [1, 2, 3] };
  let h = [];
  h = U.undoPushTo(h, { id: 'a1', l: 'first', s: U.undoSnap(D, ['tasks']) }, 30); D.tasks = [1, 2];
  assert.equal(U.undoTokIdx(h, 'a1'), 0, 'the newest entry is restorable with its own token');
  h = U.undoPushTo(h, { id: 'a2', l: 'second', s: U.undoSnap(D, ['tasks']) }, 30); D.tasks = [1];
  assert.equal(U.undoTokIdx(h, 'a1'), -1, 'two quick deletes: the first token is stale after the second');
  assert.equal(U.undoTokIdx(h, 'a2'), 1, 'the second token still works');
  const r2 = U.undoRestoreTo(D, h, U.undoTokIdx(h, 'a2'));
  assert.deepEqual(D.tasks, [1, 2], 'token restore puts the item back at its position, only that one');
  assert.deepEqual(r2.done.map(e => e.l), ['second']);
  assert.equal(U.undoTokIdx(r2.list, 'a2'), -1, 'a used token is gone');
  assert.equal(U.undoTokIdx([], 'a1'), -1);
  assert.equal(U.undoTokIdx(h, ''), -1, 'no token, no restore');
  assert.equal(U.undoTokIdx(h, undefined), -1);
}

// wiring: handlers and hooks are present in the app
for (const a of ["case'del'", "case'delf'", "case'mpdel'", 'undoBegin(a,b)', "a=='udone'", "a=='udx'", 'SHP.ud=', 'id="udb"', 'data-tok=', 'undoTokIdx(UNDO,b.dataset.tok)']) assert.ok(src.includes(a), 'missing ' + a);
console.log('undo-history ok');
