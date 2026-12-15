/* Log a meal, Pick: with an empty search and the filter All, #fl shows the Recent title and the S.rec foods (or a hint).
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
  const el = id => els[id] || (els[id] = { id, value: '', innerHTML: '', hidden: id == 'flt', classList: { toggle() {} } });
  const ctx = vm.createContext({
    $: s => el(s.slice(1)), fopen: false, fcat: 'All', fsel: null, NOFM: '<p>No foods match</p>',
    S: { rec: [2], cats: ['Protein', 'Carbs'], foods: [{ id: 1, name: 'Chicken', cat: 'Protein', b: 'g', k: 120 }, { id: 2, name: 'Rice', cat: 'Carbs', b: 'g', k: 130 }, { id: 3, name: 'Old', cat: 'Carbs', b: 'g', k: 1, del: true }] },
    esc: x => String(x), fmtNum: x => String(x), ...o,
  });
  vm.runInContext(fnSrc('flist') + ';this.flist=flist;', ctx);
  return { ctx, el, run: (q, cat, sel) => { el('fq').value = q; ctx.fcat = cat; ctx.fsel = sel ?? null; ctx.flist(); return el('fl') } };
};

const names = l => [...l.innerHTML.matchAll(/<span>([^<]*)<\/span>/g)].map(m => m[1]);
const many = n => Array.from({ length: n }, (_, i) => ({ id: 10 + i, name: 'Food ' + (10 + i), cat: 'Carbs', b: 'g', k: 100 }));
t('empty search and All: the Recent title and the S.rec foods are shown, #fl is not hidden', () => {
  const m = mk(), l = m.run('', 'All');
  assert.equal(l.hidden, false); assert.deepEqual(names(l), ['Rice']);
  assert.equal(m.el('flt').hidden, false);
  assert.ok(!l.innerHTML.includes('Chicken'));
});
t('recents: newest first, at most 8, deleted and missing ids skipped', () => {
  const foods = [...many(10), { id: 99, name: 'Gone', cat: 'Carbs', b: 'g', k: 1, del: true }];
  const m = mk({ S: { rec: [99, 5000, 19, 18, 17, 16, 15, 14, 13, 12, 11, 10], cats: ['Carbs'], foods } });
  assert.deepEqual(names(m.run('', 'All')), ['Food 19', 'Food 18', 'Food 17', 'Food 16', 'Food 15', 'Food 14', 'Food 13', 'Food 12']);
});
t('no recents: muted "Search a food to get started", no title', () => {
  const m = mk({ S: { rec: [], cats: ['Protein'], foods: [{ id: 1, name: 'Chicken', cat: 'Protein', b: 'g', k: 120 }] } }), l = m.run('', 'All');
  assert.equal(l.hidden, false); assert.equal(m.el('flt').hidden, true);
  assert.ok(/<p class="mut"[^>]*>Search a food to get started<\/p>/.test(l.innerHTML)); assert.ok(!l.innerHTML.includes('Chicken'));
  const m2 = mk({ S: { rec: [3, 77], cats: [], foods: [{ id: 3, name: 'Old', cat: 'Carbs', b: 'g', k: 1, del: true }] } });
  assert.ok(m2.run('', 'All').innerHTML.includes('Search a food to get started'), 'only deleted or missing recents counts as none');
});
t('typing searches all foods, not only recents; clearing brings the recents back', () => {
  const m = mk(); let l = m.run('chi', 'All');
  assert.equal(l.hidden, false); assert.deepEqual(names(l), ['Chicken']); assert.equal(m.el('flt').hidden, true);
  l = m.run('zzz', 'All'); assert.ok(l.innerHTML.includes('No foods match'));
  l = m.run('', 'All'); assert.deepEqual(names(l), ['Rice']); assert.equal(m.el('flt').hidden, false);
});
t('a category filter shows its list with an empty search and hides the Recent title; deleted foods never show', () => {
  const m = mk(); let l = m.run('', 'Protein');
  assert.deepEqual(names(l), ['Chicken']); assert.equal(m.el('flt').hidden, true);
  l = m.run('', 'Carbs'); assert.deepEqual(names(l), ['Rice']);
});
t('there is no Recent chip in Filters and no Recent filter branch', () => {
  const m = mk(); m.run('', 'All');
  assert.ok(!m.el('fc2').innerHTML.includes('Recent'));
  assert.ok(m.el('fc2').innerHTML.includes('data-v="All"') && m.el('fc2').innerHTML.includes('data-v="Protein"') && m.el('fc2').innerHTML.includes('data-v="Carbs"'));
  assert.ok(!fnSrc('flist').includes("'Recent'"));
});
t('the selected food stays selected (fsel kept, row marked on when shown)', () => {
  const m = mk(); m.run('', 'All', 2);
  assert.ok(/class="fo on" data-a="pick" data-i="2"/.test(m.el('fl').innerHTML)); assert.equal(m.ctx.fsel, 2);
  const l = m.run('chi', 'All', 1); assert.ok(/class="fo on" data-a="pick" data-i="1"/.test(l.innerHTML)); assert.equal(m.ctx.fsel, 1);
});
t('markup: the Recent title sits above #fl, hidden by default, in the small card title style', () => {
  assert.ok(/<h4 class="flt" id="flt" hidden>Recent<\/h4><div class="fl" id="fl"><\/div>/.test(src));
  const r = [...css.matchAll(/\.flt\{([^}]*)\}/g)].map(x => x[1]).join(';');
  assert.ok(/font:600 1rem\/1\.2/.test(r) && /color:var\(--olv-t\)/.test(r), r);
  assert.ok(!/\.flt\{[^}]*display/.test(css), 'nothing overrides the hidden attribute');
});
t('Spanish: the new empty text is translated and Recent keeps its translation', () => {
  assert.ok(src.includes('"Search a food to get started":"Busca un alimento para empezar"'));
  assert.ok(src.includes('"Recent":"Recientes"'));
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
