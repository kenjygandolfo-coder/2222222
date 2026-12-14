/* Dev-only regression test for the start-up crash fixed in forma-v152.
   v150 declared `const MODS` at ~L1511 but the load-time `modsMigrate(S)` call (right after S is read from
   localStorage, ~L1075) used it first. For anyone whose saved state already had S.mods, that is a temporal-dead-zone
   ReferenceError: the script stopped, `let sec` was never initialised and the app stayed blank. Fresh and
   pre-v150 states skipped the MODS path, so nothing caught it.
   This test is static (no DOM in plain node): it takes the load-time statements that run between `let S=` and
   `const save=`, follows the functions they call, and fails if any reach a top-level const/let declared later.
   Run: node tools/boot-smoke.test.mjs */
import assert from 'node:assert/strict';
import fs from 'node:fs';
const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const src = html.split('<script>').pop().split('</script>')[0];

function fnBody(name) {
  const i = src.indexOf('\nfunction ' + name + '(');
  if (i < 0) return null;
  let d = 0;
  for (let k = src.indexOf('{', i); k < src.length; k++) {
    if (src[k] === '{') d++;
    else if (src[k] === '}' && --d === 0) return src.slice(i, k + 1);
  }
  return null;
}
const a = src.indexOf('\nlet S={');
const b = src.indexOf('\nconst save=');
assert.ok(a > 0 && b > a, 'load-time block not found');
const block = src.slice(a, b);

/* top-level const/let declared after the load-time block (line-start declarations only) */
const later = new Map();
for (const m of src.slice(b).matchAll(/^(?:const|let)\s+([A-Za-z_$][\w$]*)/gm)) later.set(m[1], true);
/* names declared before the block are fine */
for (const m of src.slice(0, a).matchAll(/^(?:const|let)\s+([A-Za-z_$][\w$]*)/gm)) later.delete(m[1]);

const seen = new Set(), bad = [];
function scan(text, via) {
  for (const id of new Set(text.match(/(?<![.\w$])[A-Za-z_$][\w$]*(?![\w$]|\s*:)/g) || [])) {
    const local = new RegExp('(?:\\b(?:const|let|var)\\s+|[(,\\[{]\\s*)' + id.replace(/\$/g, '\\$') + '\\s*[=,)\\]}]|\\b(?:const|let|var)\\s*[\\[{][^=]*\\b' + id.replace(/\$/g, '\\$') + '\\b').test(text) && !/^[A-Z_]+$/.test(id);
    if (later.has(id) && !local) bad.push(id + ' (via ' + via + ')');
    if (!seen.has(id)) {
      seen.add(id);
      const f = fnBody(id);
      if (f) scan(f, id);
    }
  }
}
/* only look at statements that actually run at load: drop the object literal default state */
scan(block.slice(block.indexOf('\ntry{')), 'load-time block');

assert.deepEqual([...new Set(bad)], [], 'load-time code reaches a const/let declared later (TDZ crash on start-up): ' + bad.join(', '));
assert.ok(src.indexOf('const MODS=') < a + block.indexOf('modsMigrate(S)'), 'MODS must be declared before modsMigrate(S) runs');
console.log('boot-smoke ok');
