/* Dev-only: the Night sleep overlay (sleepDetail) must let the user log hours, not only stress.
   Run: node tools/sleep-detail.test.mjs */
import fs from 'fs';
import assert from 'assert';
const src = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const m = src.match(/function sleepDetail\(d\)\{[\s\S]*?\n(?=function napDetail)/);
assert(m, 'sleepDetail found');
const f = m[0];
assert(/<input id="slvo"[^>]*type="number"[^>]*min="0"[^>]*max="24"[^>]*step="0.25"/.test(f), 'hours input');
assert(f.includes('data-a="slset"'), 'save button');
assert(f.includes('data-a="napo"') && f.includes('aria-haspopup="dialog"'), 'nap button');
assert(!f.includes('Stress today') && !f.includes('data-a="slst"'), 'stress moved to the Mood & stress sheet');
assert(f.includes('habitPanel(') && f.includes('data-a="mdo"'), 'template plus link');
const h = src.match(/else if\(a=='slset'\)\{[^\n]*/)[0];
assert(h.includes("v('slvo')") && h.includes("v('slv')"), 'slset reads the sheet input');
assert(h.includes("$('#slvo')?v('slvo'):v('slv')"), 'the sheet input is used only when the Night sleep sheet is drawn');
const ids = [...src.matchAll(/id="slvo"/g)].length;
assert.equal(ids, 1, 'sheet id unique');
console.log('PASS sleep-detail');
