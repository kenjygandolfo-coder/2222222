/* Tanda 4 part 2: Log meal sheet, Meal plan modal, My foods page. Source checks plus fake-DOM renders in en and es.
   Run: node tools/tanda4-logmeal.test.mjs */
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
const dictOf = () => { const m = /const DXT4B=(\{[^\n]*?\});for/.exec(src); assert.ok(m, 'DXT4B'); return JSON.parse(m[1]) };
const D = dictOf();

/* fake DOM: only the globals the three builders read */
const mk = (o = {}) => {
  const ctx = vm.createContext({
    lm: 'pick', nf: {}, dqv: '', ef: null, fnew: false, fsq: '', fsel: null, day: '2026-01-05', mppSel: [], mppDraft: [], mpOpen: 0, MEALS: ['Breakfast', 'Lunch', 'Dinner', 'Snack'],
    MPD: ['mon', 'tue', 'wed', 'thu', 'fri'], DWK: 'Mon Tue Wed Thu Fri Sat Sun', LANG: 'en',
    S: { cats: ['Other'], mplanDays: [], mplan: [], foods: [{ id: 1, name: 'Oats', cat: 'Other', b: 'g', k: 380, p: 13, c: 60, f: 7 }] },
    ic: (n) => `<i data-ic="${n}"></i>`, esc: x => String(x), today: () => '2026-01-05', fmtNum: x => String(x), mpWeek: () => ['2026-01-05'], mpUnit: () => 'g',
    more: () => '', ...o,
  });
  const parts = ['logHtml', 'foodsLib', 'mppHtml', 'mpAutoUi'].map(fnSrc).join('\n');
  const ffm = /const ffm=[^\n]*;/.exec(js)[0];
  vm.runInContext(`const NOFM='x';${ffm}\n${parts};this.logHtml=logHtml;this.foodsLib=foodsLib;this.mppHtml=mppHtml;this.mpAutoUi=mpAutoUi;`, ctx);
  return ctx;
};
const view = (ctx) => { const i = js.indexOf('foods(){const e=ef&&'); const e = js.indexOf('\n\n', i); vm.runInContext('this.foodsView=function(){return ' + js.slice(i, e).replace(/^foods\(\)\{/, '(function(){').replace(/,\s*$/, '') + ')()}', ctx); return ctx.foodsView() };

t('Log meal: modes are one segmented row, Meal plan and My foods are quiet text links below it', () => {
  const h = mk().logHtml();
  assert.ok(h.includes('class="seg lm-seg"') && ['Pick', 'Describe', 'Create'].every(l => h.includes('</i>' + l + '</button>')));
  assert.ok(h.indexOf('lm-seg') < h.indexOf('lm-links'));
  assert.ok(/<button class="btn t" data-a="mpload"[^>]*>Meal plan<\/button><button class="btn t" data-t="foods"[^>]*>My foods<\/button>/.test(h));
  assert.ok(!h.includes('tdsa'));
  assert.ok(/\.lm-links \.btn\{[^}]*min-height:44px/.test(css));
});

t('Pick: search first with icon and placeholder, no row preselected, no Amount, Meal or Add to day', () => {
  const h = mk().logHtml();
  assert.ok(h.indexOf('id="fq"') < h.indexOf('id="fl"') && h.indexOf('id="fq"') < h.indexOf('id="flt"'));
  assert.ok(/<label class="f lfq lfs"><i data-ic="search"><\/i><input id="fq" type="search" placeholder="Search foods"/.test(h));
  assert.ok(!/id="(qty|ml|ql)"/.test(h) && !h.includes('data-a="add"'));
  assert.ok(/id="qty" type="number" min="0" value="100"/.test(mk({ lm: 'new' }).logHtml()), 'Create keeps Amount');
  assert.ok(/flist\(\)|function flist/.test(js) && /class="fo \$\{f\.id==fsel\?'on':''\}"/.test(js));
  assert.ok(src.includes("else if(a=='logo'){logo=true;fsel=null}"), 'opening the sheet clears the selection');
});

t('Pick markup: Recent title above the list, no Amount, Meal or Add to day; Describe keeps them with the Add to day button', () => {
  const h = mk().logHtml();
  assert.ok(/<h4 class="flt" id="flt" hidden>Recent<\/h4><div class="fl" id="fl">/.test(h));
  assert.ok(!/id="(qty|ml|ql)"/.test(h) && !h.includes('>Meal<') && !/data-a="add"/.test(h));
  const d = mk({ lm: 'desc', nf: { est: 1, name: 'Chicken', k: 200, q: 200, b: 'g' } }).logHtml();
  assert.ok(d.includes('id="qty"') && d.includes('id="ml"') && d.includes('id="ql"') && />Add to day<\/button>/.test(d) && d.includes('data-a="lsave"'));
});

t('Describe: short placeholder, Amount hidden and Add to day disabled until an estimate exists', () => {
  let h = mk({ lm: 'desc' }).logHtml();
  assert.ok(h.includes('placeholder="200 g fried chicken"'));
  assert.ok(/<label class="f" hidden><span id="ql">Amount/.test(h));
  assert.ok(/data-a="lsave" [^>]*disabled>Add to day/.test(h));
  h = mk({ lm: 'desc', nf: { est: 1, name: 'Chicken', k: 200, q: 200, b: 'g' } }).logHtml();
  assert.ok(/<label class="f" ><span id="ql">Amount/.test(h));
  assert.ok(!/data-a="lsave" [^>]*disabled/.test(h) && /data-a="lsave"[^>]*>Add to day/.test(h));
});

t('Create: empty number fields with placeholder 0, one primary Save and add to day, Amount and Meal below', () => {
  const h = mk({ lm: 'new' }).logHtml();
  for (const id of ['lk', 'lp', 'lch', 'lf']) assert.ok(new RegExp('<input id="' + id + '" type="number" inputmode="decimal" placeholder="0" value="">').test(h), id);
  assert.ok(h.includes('placeholder="New category"'));
  assert.ok(h.includes('>Save and add to day</button>') && !h.includes('Save food &amp; use it') && !h.includes('use it'));
  assert.ok(h.indexOf('id="lk"') < h.indexOf('id="qty"') && h.indexOf('id="qty"') < h.indexOf('data-a="lsave"') && h.indexOf('id="ml"') < h.indexOf('data-a="lsave"'));
  assert.equal((h.match(/class="btn p"/g) || []).length, 1, 'only lsave, there is no add button any more');
  assert.ok(!h.includes('data-a="add"'));
});

t('Create: save validates amount first, saves the food, logs it with Meal and resets to Pick', () => {
  const l = js.slice(js.indexOf("if(a=='lsave'){"), js.indexOf('\n', js.indexOf("if(a=='lsave'){")));
  assert.ok(l.indexOf("'Enter an amount greater than 0'") < l.indexOf('sf(o)') && l.includes('qtyBigOk') && l.includes("logAdd(f.id,q,m)") && l.includes("lm='pick'"));
  assert.ok(src.includes("e.target.id=='lb'&&$('#qty')"), 'units change resets the amount');
});

t('Meal plan modal: single column, labelled switch, one primary Save plan', () => {
  const ctx = mk(); ctx.mppDraft = [{ i: 1, q: 100, m: 'Lunch' }];
  const h = ctx.mppHtml();
  assert.ok(h.includes('<div class="mpf"><label class="f">Food<select id="mppf">'));
  assert.ok(/\.mpf\{display:flex;flex-direction:column/.test(css) && /\.mpf \.f,\.mpf select,\.mpf input\{width:100%/.test(css));
  assert.ok(/role="switch" aria-checked="false"[^>]*><span>Auto-add on weekdays<\/span><span class="swt"/.test(h));
  assert.ok(/data-a="mpsave">Save plan</.test(h));
  assert.ok(/class="btn s" style="width:100%;margin-top:8px" data-a="mppt"[^>]*>Apply to today/.test(h));
  assert.equal((h.match(/class="btn p"/g) || []).length, 1, 'one primary');
  assert.ok(/\.mpsw\{[^}]*min-height:44px/.test(css) && /\.mpsw\[aria-checked="true"\] \.swt\{background:var\(--olv-s\)\}/.test(css));
  ctx.mpOpen = 1;
  assert.ok(ctx.mppHtml().includes('aria-checked="true"'));
});

t('My foods: library first with search, + New food opens the form, Back label', () => {
  const ctx = mk();
  let h = view(ctx);
  assert.ok(h.indexOf('Your library') < h.indexOf('id="fsq"') && !h.includes('id="fn"') && !h.includes('Save food'));
  assert.ok(h.includes('data-a="fnew">+ New food</button>') && h.includes('placeholder="Search foods"'));
  assert.ok(/<\/i>Back<\/button>/.test(h) && !h.includes('</i>Today</button>'));
  ctx.fnew = true; h = view(ctx);
  assert.ok(h.includes('id="fn"') && h.includes('placeholder="New category"') && h.indexOf('id="fn"') < h.indexOf('Your library') && !h.includes('data-a="fnew"'));
  ctx.fnew = false; ctx.fsq = 'zzz';
  assert.ok(!ctx.foodsLib().includes('Oats'));
  ctx.fsq = 'oat'; assert.ok(ctx.foodsLib().includes('Oats'));
  for (const a of ['fnew', 'fedit', 'fcancel']) assert.ok(src.includes("a=='" + a + "'"));
});

t('Spanish: every new string has a translation and the Spanish render has no English leftovers from this change', () => {
  const need = ['Meal plan', 'My foods', 'Search foods', '200 g fried chicken', 'Save and add to day', 'New category', 'Save plan', '+ New food'];
  for (const k of need) assert.ok(k in D || src.includes('"' + k + '":"'), 'es key ' + k);
  assert.equal(D['Save and add to day'], 'Guardar y añadir al día');
  assert.equal(D['Search foods'], 'Buscar alimentos');
  assert.ok(/"Back":"Atrás"/.test(src));
  const es = s => s.replace(/>([^<>]+)</g, (m, x) => '>' + (D[x] ?? x) + '<').replace(/(placeholder|aria-label)="([^"]*)"/g, (m, a, x) => a + '="' + (D[x] ?? x) + '"');
  const h = es(mk({ lm: 'new', LANG: 'es' }).logHtml() + mk().mppHtml());
  assert.ok(h.includes('Guardar y añadir al día') && h.includes('Buscar alimentos') && h.includes('>Plan de comidas<') && h.includes('>Mis alimentos<'));
  assert.ok(es(mk({ lm: 'desc' }).logHtml()).includes('placeholder="200 g de pollo frito"'));
});
console.log(n + ' passed');
