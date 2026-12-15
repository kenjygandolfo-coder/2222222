/* Log a meal, Pick: the food list #fl is hidden while the search is empty and the filter is All.
   Run: node tools/log-pick-hidden.test.mjs */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const src = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const js = src.split('<script>').pop().split('</script>')[0];
const css = src.slice(src.indexOf('<style'), src.indexOf('</style>'));
let n = 0;
const t = (name, f) => { try { f() } catch (e) { e.message = name + ': ' + e.message; throw e } n++; console.log('ok - ' + name) };
const fnSrc = name => {
  const i = js.indexOf('function ' + name + '(');
  assert.ok(i >= 0, 'function ' + name);
  let d = 0;
  for (let k = js.indexOf('{', i); k < js.length; k++) { if (js[k] === '{') d++; else if (js[k] === '}' && --d === 0) return js.slice(i, k + 1) }
};
const mk = (o = {}) => {
  const els = {};
  const el = id => els[id] || (els[id] = { id, value: '', innerHTML: '', hidden: false, classList: { toggle() {} } });
  const ctx = vm.createContext({
    $: s => el(s.slice(1)), fopen: false, fcat: 'All', fsel: null, NOFM: '<p>No foods match</p>',
    S: { rec: [2], cats: ['Protein', 'Carbs'], foods: [{ id: 1, name: 'Chicken', cat: 'Protein', b: 'g', k: 120 }, { id: 2, name: 'Rice', cat: 'Carbs', b: 'g', k: 130 }, { id: 3, name: 'Old', cat: 'Carbs', b: 'g', k: 1, del: true }] },
    esc: x => String(x), fmtNum: x => String(x), ...o,
  });
  vm.runInContext(fnSrc('flist') + ';this.flist=flist;', ctx);
  return { ctx, el, run: (q, cat, sel) => { el('fq').value = q; ctx.fcat = cat; ctx.fsel = sel ?? null; ctx.flist(); return el('fl') } };
};

t('empty search and All: #fl is hidden, empty, with no "no results" message', () => {
  const l = mk().run('', 'All');
  assert.equal(l.hidden, true); assert.equal(l.innerHTML, '');
});
t('typing shows the matches; no match still shows the existing message', () => {
  const m = mk(); let l = m.run('chi', 'All');
  assert.equal(l.hidden, false); assert.ok(l.innerHTML.includes('Chicken') && !l.innerHTML.includes('Rice'));
  l = m.run('zzz', 'All'); assert.equal(l.hidden, false); assert.ok(l.innerHTML.includes('No foods match'));
});
t('a filter other than All (Recent, a category) shows its list, also with an empty search', () => {
  const m = mk(); let l = m.run('', 'Recent');
  assert.equal(l.hidden, false); assert.ok(l.innerHTML.includes('Rice') && !l.innerHTML.includes('Chicken'));
  l = m.run('', 'Protein'); assert.equal(l.hidden, false); assert.ok(l.innerHTML.includes('Chicken') && !l.innerHTML.includes('Rice'));
});
t('clearing the search or going back to All hides the list again', () => {
  const m = mk(); m.run('chi', 'All'); assert.equal(m.run('', 'All').hidden, true);
  m.run('', 'Protein'); const l = m.run('', 'All'); assert.equal(l.hidden, true); assert.equal(l.innerHTML, '');
});
t('the selected food stays selected (fsel kept, row marked on when shown)', () => {
  const m = mk(); m.run('', 'All', 1); assert.equal(m.ctx.fsel, 1);
  const l = m.run('chi', 'All', 1); assert.ok(/class="fo on" data-a="pick" data-i="1"/.test(l.innerHTML)); assert.equal(m.ctx.fsel, 1);
});
t('CSS: no author rule gives #fl / .fl a display value that would beat the hidden attribute', () => {
  const rules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].filter(r => /display\s*:/.test(r[2]) && r[1].split(',').some(s => /(^|[\s>+~])(#fl\b|\.fl\b)(?![\w-])/.test(s.trim()) && !/\.(subtabs|ob)\b/.test(s) && !/\[hidden\]/.test(s)));
  assert.deepEqual(rules.map(r => r[1].trim()), []);
});
t('markup: #fl is still in the Pick block and the Foods library does not use flist', () => {
  assert.ok(/<div class="fl" id="fl"><\/div>/.test(src));
  assert.ok(!fnSrc('foodsLib').includes('flist'));
});
console.log(n + ' passed');
