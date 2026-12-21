/* Dev-only test (forma-v196, bottom sheet group 2 part B): Logged meals, Skip calories, Naps, the supplement editor and the Night sleep / Supplements views of the old #sov drawer
   as panels of the bottom sheet component (#shroot). The REAL index.html script boots in a vm with a real element tree under #shroot (tools/sheet-harness.mjs).
   Run: node tools/sheet-group2b.test.mjs */
import { assert, home, SUPS, same, noErr, oneEntry, closedClean, html, js, cssText, TD, YD } from './sheet-harness.mjs';
let n = 0;
const t = (name, f) => { try { f() } catch (e) { e.message = name + ': ' + e.message; throw e } n++; console.log('ok - ' + name) };
const FOODS = [{ id: 1, name: 'Rice', b: 'g', k: 130, p: 2.7, c: 28, f: .3 }, { id: 2, name: 'Egg', b: 'u', k: 78, p: 6, c: .6, f: 5 }];
const meals = () => ({ foods: JSON.parse(JSON.stringify(FOODS)), log: { [TD]: [{ i: 1, q: 200, m: 'Lunch', pl: 1 }, { i: 2, q: 2, m: 'Breakfast' }] } });
const backdrop = b => { b.dom.dispatchClick(b.dom.qs('.shb')[0]); b.flush() };
const undoN = b => b.T.ev('UNDO.length');

/* ================================ Logged meals ================================ */
t('(a) Logged meals: the Today row opens a normal sheet with the same list; one history entry; Close is the X', () => {
  const b = home(meals()); const hi0 = b.hist(); b.click('lgmo'); b.flush();
  assert.equal(b.T.SH.id, 'lgm'); const h = b.sheet();
  assert.ok(h.includes('data-ov="sheet"') && h.includes('Logged meals') && h.includes('data-a="shx"') && !h.includes('data-a="shback"'));
  assert.ok(h.includes('Rice') && h.includes('Egg') && h.includes('data-a="lgma"') && h.includes('data-a="lgme"') && !h.includes('data-a="del"') && h.includes('2</span><span class="mut">items'));
  assert.ok(!h.includes('data-a="lgmx"'), 'the old Close button is gone'); oneEntry(b, hi0);
  b.click('shx'); b.flush(); assert.equal(b.T.SH, null); closedClean(b, hi0); noErr(b);
});
t('(a) Logged meals: Edit swaps the content for the amount editor inside the same sheet with Back; Save updates, returns to the list, no extra history entry', () => {
  const b = home(meals()); const hi0 = b.hist(); b.click('lgmo'); b.flush(); b.click('lgme', { i: '0' }); b.flush();
  assert.equal(b.T.SH.id, 'lgm'); assert.equal(b.T.SH.view, 'e'); const h = b.sheet();
  assert.ok(h.includes('id="lgq"') && h.includes('Amount (grams)') && h.includes('data-a="shback"') && h.includes('data-a="lgms"') && h.includes('data-a="lgmc"') && !h.includes('data-a="lgme"'), 'editor view');
  oneEntry(b, hi0); b.set('lgq', '250'); b.click('lgms', { i: '0' }); b.flush();
  assert.equal(b.T.S().log[TD][0].q, 250); assert.equal(b.T.SH.view, 'l'); assert.ok(b.sheet().includes('250 g') && b.sheet().includes('data-a="lgme"')); oneEntry(b, hi0); noErr(b);
});
t('(a) Logged meals: Back and Cancel return to the list without saving; a bad amount keeps the editor with the toast', () => {
  const b = home(meals()); b.click('lgmo'); b.flush(); b.click('lgme', { i: '0' }); b.flush(); b.set('lgq', '999'); b.click('shback'); b.flush();
  assert.equal(b.T.SH.view, 'l'); assert.equal(b.T.S().log[TD][0].q, 200); assert.equal(b.T.ev('lgEd'), null);
  b.click('lgme', { i: '1' }); b.flush(); assert.ok(b.sheet().includes('Amount (units)')); b.click('lgmc'); b.flush(); assert.equal(b.T.SH.view, 'l');
  b.click('lgme', { i: '0' }); b.flush(); b.set('lgq', '0'); b.click('lgms', { i: '0' }); b.flush(); assert.equal(b.T.SH.view, 'e', 'still editing'); assert.equal(b.T.S().log[TD][0].q, 200); noErr(b);
});
t('(a) Logged meals: dirty rules in the editor (typed amount): backdrop and swipe bounce; X, Escape and the history Back close the sheet', () => {
  let b = home(meals()); b.click('lgmo'); b.flush(); backdrop(b); assert.equal(b.T.SH, null, 'list has nothing typed: the backdrop closes it');
  b = home(meals()); b.click('lgmo'); b.flush(); b.click('lgme', { i: '0' }); b.flush(); backdrop(b); assert.equal(b.T.SH, null, 'untouched editor: the backdrop closes it');
  for (const how of ['bd', 'swipe']) { const c = home(meals()); c.click('lgmo'); c.flush(); c.click('lgme', { i: '0' }); c.flush(); c.set('lgq', '300'); if (how == 'bd') backdrop(c); else assert.equal(c.T.ev("shTryClose('m','swipe')"), false); assert.ok(c.T.SH && c.T.SH.view == 'e', how + ' bounces'); }
  for (const how of ['x', 'esc', 'back']) { const c = home(meals()); const hi0 = c.hist(); c.click('lgmo'); c.flush(); c.click('lgme', { i: '0' }); c.flush(); c.set('lgq', '300');
    if (how == 'x') c.click('shx'); else if (how == 'esc') c.esc(); else c.back(); c.flush(); assert.equal(c.T.SH, null, how); assert.equal(c.T.S().log[TD][0].q, 200, how + ': nothing saved'); assert.equal(c.T.ev('lgEd'), null); closedClean(c, hi0); noErr(c); }
});
t('(a) Logged meals: Ate it and Remove still work from the sheet; Remove keeps its undo entry (del)', () => {
  const b = home(meals()); b.click('lgmo'); b.flush(); b.click('lgma', { i: '0' }); b.flush(); assert.equal(b.T.S().log[TD][0].pl, 0); assert.ok(b.sheet().includes('aria-pressed="true"'));
  const u0 = undoN(b); b.click('del', { i: '0' }); b.flush(); assert.equal(b.T.S().log[TD].length, 1); assert.ok(b.T.SH && b.T.SH.id == 'lgm', 'sheet stays open'); assert.ok(!b.sheet().includes('Rice'));
  assert.equal(undoN(b), u0 + 1, 'a delete from the sheet is an undo entry'); noErr(b);
});
t('(a) Logged meals: an undo that removes the edited entry drops back to the list; the sheet closes when the page leaves Today', () => {
  const b = home(meals()); b.click('lgmo'); b.flush(); b.click('lgme', { i: '0' }); b.flush(); b.T.S().log[TD].length = 0; b.T.render(); b.flush();
  assert.equal(b.T.SH.view, 'l'); assert.ok(b.sheet().includes('Nothing logged yet')); b.T.go('tracking'); b.flush(); assert.equal(b.T.SH, null, 'today panel closes on another page'); noErr(b);
});
t('(a) Logged meals and Skip calories: Enter in the field presses Save (the old shortcut now targets the sheet)', () => {
  assert.ok(js.includes("document.querySelector('#shm [data-a=lgms]')") && js.includes("document.querySelector('#shm [data-a=skps]')"));
});

/* ================================ Skip calories ================================ */
const skipOpen = (b, d = TD) => { b.click('wkskip', { d }); b.flush() };
t('(b) Skip calories: a normal sheet with the same content; the target is prefilled; Save and Cancel in the footer; one history entry', () => {
  const b = home(meals()); const hi0 = b.hist(); skipOpen(b); assert.equal(b.T.SH.id, 'skp'); const h = b.sheet();
  assert.ok(h.includes('How many calories do you think you ate?') && h.includes('id="skpk"') && h.includes('data-a="skpc"') && h.includes('Already logged') && h.includes('data-a="skps"') && h.includes('data-a="skpx"') && h.includes('The day closes with this number'));
  assert.equal(b.el('skpk').value, String(Math.round(b.T.ev('dayGoal(day).k')))); oneEntry(b, hi0); assert.equal(b.focused(), 'sht'); noErr(b);
});
t('(b) Skip calories: chips set the draft, typed text survives a repaint, Save closes the day with the estimate and the sheet', () => {
  const b = home(meals()); const hi0 = b.hist(); skipOpen(b); const g = Math.round(b.T.ev('dayGoal(day).k'));
  b.click('skpc', { v: String(g + 300) }); b.flush(); assert.equal(b.el('skpk').value, String(g + 300));
  b.set('skpk', '2345'); b.fire('input', b.el('skpk')); b.T.render(); b.flush(); assert.equal(b.el('skpk').value, '2345', 'draft kept on a repaint');
  b.click('skps'); b.flush(); assert.equal(b.T.S().skip[TD].k, 2345); assert.equal(b.T.SH, null); closedClean(b, hi0); assert.equal(b.T.ev('skp'), null); noErr(b);
});
t('(b) Skip calories: a value out of range keeps the sheet and says so; Cancel closes without saving', () => {
  const b = home(meals()); skipOpen(b); b.set('skpk', '0'); b.fire('input', b.el('skpk')); b.click('skps'); b.flush(); assert.ok(b.T.SH && b.T.SH.id == 'skp'); assert.equal(b.T.S().skip, undefined);
  b.click('skpx'); b.flush(); assert.equal(b.T.SH, null); assert.equal(b.T.S().skip, undefined); noErr(b);
});
t('(b) Skip calories dirty rules: a changed estimate bounces the backdrop and the swipe; X, Escape and Back close; an untouched form closes on the backdrop', () => {
  let b = home(meals()); skipOpen(b); backdrop(b); assert.equal(b.T.SH, null, 'untouched: backdrop closes');
  b = home(meals()); skipOpen(b); b.set('skpk', '1500'); b.fire('input', b.el('skpk')); backdrop(b); assert.equal(b.T.SH.id, 'skp', 'typed: backdrop bounces'); assert.equal(b.T.ev("shTryClose('m','swipe')"), false);
  for (const how of ['x', 'esc', 'back']) { const c = home(meals()); const hi0 = c.hist(); skipOpen(c); c.set('skpk', '1500'); c.fire('input', c.el('skpk'));
    if (how == 'x') c.click('shx'); else if (how == 'esc') c.esc(); else c.back(); c.flush(); assert.equal(c.T.SH, null, how); assert.equal(c.T.ev('skp'), null); closedClean(c, hi0); }
});

/* ================================ Naps ================================ */
t('(c) Naps: the sheet shows the same content; saving stays on the sheet, Remove clears it; Back returns to the Night sleep view', () => {
  const b = home(); b.click('sov', { v: 'sleep' }); b.flush(); const hi0 = b.hist(); assert.equal(b.T.SH.view, 'sleep');
  b.click('napo'); b.flush(); assert.equal(b.T.SH.id, 'nap'); same(b.T.SH.stk.map(x => x.id + ':' + x.view), ['hab:sleep']);
  assert.ok(b.sheet().includes('Naps') && b.sheet().includes('id="npv"') && b.sheet().includes('How naps fit in') && b.sheet().includes('data-a="shback"')); assert.equal(b.T.hd, 1);
  b.set('npv', '0.75'); b.click('npset'); b.flush(); assert.equal(b.T.S().nap[TD], .75); assert.ok(b.sheet().includes('data-a="npdel"'));
  b.click('npdel'); b.flush(); assert.equal(b.T.S().nap[TD], undefined);
  b.click('shback'); b.flush(); assert.equal(b.T.SH.id, 'hab'); assert.equal(b.T.SH.view, 'sleep'); assert.ok(b.sheet().includes('id="slvo"')); assert.equal(b.T.hd, 1); noErr(b);
});
t('(c) Naps dirty rules: typed hours bounce the backdrop and swipe; X, Escape and Back close', () => {
  let b = home(); b.openSheet(); b.click('napo'); b.flush(); b.set('npv', '1'); backdrop(b); assert.equal(b.T.SH.id, 'nap'); assert.equal(b.T.ev("shTryClose('m','swipe')"), false);
  for (const how of ['x', 'esc', 'back']) { const c = home(); const hi0 = c.hist(); c.openSheet(); c.click('napo'); c.flush(); c.set('npv', '1');
    if (how == 'x') c.click('shx'); else if (how == 'esc') c.esc(); else c.back(); c.flush(); assert.equal(c.T.SH, null, how); closedClean(c, hi0); }
});

/* ================================ Night sleep and Supplements (old #sov) ================================ */
t('(d) Night sleep: a view of the habit sheet with the same content (hours, Add nap, stress, week, why it matters); Save, stress and Enter keep working', () => {
  const b = home(); const hi0 = b.hist(); b.click('sov', { v: 'sleep' }); b.flush(); const h = b.sheet();
  assert.ok(b.T.SH.id == 'hab' && h.includes('Night sleep') && h.includes('id="slvo"') && h.includes('data-a="napo"') && h.includes('Stress today') && h.includes('Last 7 days') && h.includes('Why it matters') && h.includes('data-a="slst"')); oneEntry(b, hi0);
  b.set('slvo', '7.5'); b.click('slset'); b.flush(); assert.equal(b.T.S().slp[TD], 7.5); assert.ok(b.T.SH, 'stays open');
  b.click('slst', { v: '2' }); b.flush(); assert.equal(b.T.S().str[TD], 2); noErr(b);
  b.click('shx'); b.flush(); closedClean(b, hi0);
});
t('(d) Night sleep: hours typed and not saved bounce the backdrop (dirty form); X closes', () => {
  const b = home(); b.click('sov', { v: 'sleep' }); b.flush(); b.set('slvo', '6'); backdrop(b); assert.equal(b.T.SH.id, 'hab'); b.click('shx'); b.flush(); assert.equal(b.T.SH, null);
});
t('(d) Supplements view: toggling a supplement redraws inside the sheet; Edit and Add replace the content with the editor and Back returns', () => {
  const b = home({ sup: JSON.parse(JSON.stringify(SUPS)) }); const hi0 = b.hist(); b.click('sov', { v: 'sup' }); b.flush(); assert.equal(b.T.SH.view, 'sup');
  b.click('suptog', { id: '1' }); b.flush(); assert.equal(b.T.S().sup.log[TD][1], 1); assert.equal(b.T.SH.view, 'sup');
  b.click('supo', { id: '1' }); b.flush(); assert.equal(b.T.SH.id, 'sup'); assert.equal(b.T.SH.view, '1'); same(b.T.SH.stk.map(x => x.id + ':' + x.view), ['hab:sup']);
  assert.ok(b.sheet().includes('Edit supplement') && b.el('supn').value == 'Vitamin D' && b.el('supd').value == '2000 IU' && b.sheet().includes('data-a="supdel"') && b.sheet().includes('data-a="shback"')); oneEntry(b, hi0);
  b.click('shback'); b.flush(); assert.equal(b.T.SH.id, 'hab'); assert.equal(b.T.SH.view, 'sup'); assert.equal(b.T.ev('supE'), null);
  b.click('supo', { id: 'new' }); b.flush(); assert.ok(b.sheet().includes('Add supplement') && !b.sheet().includes('data-a="supdel"')); oneEntry(b, hi0); noErr(b);
});
t('(d) Supplement editor: Save returns to the list with the change; the icon pick survives a repaint (hidden input not restored) and is saved', () => {
  const b = home({ sup: JSON.parse(JSON.stringify(SUPS)) }); b.click('sov', { v: 'sup' }); b.flush(); b.click('supo', { id: '2' }); b.flush();
  b.set('supn', 'Zinc 25'); b.click('supic', { v: 'flame' }); b.flush(); assert.equal(b.T.ev('supE'), 'flame');
  b.T.render(); b.flush(); assert.equal(b.el('supn').value, 'Zinc 25', 'typed name kept'); assert.equal(b.el('supe').value, 'flame', 'icon draft kept'); assert.ok(/supib on"[^>]*data-a="supic" data-v="flame"|data-v="flame"[^>]*aria-pressed="true"/.test(b.sheet()) || b.sheet().includes('supib on'), 'picked icon shown selected');
  b.click('supsave'); b.flush(); const it = b.T.S().sup.items[1]; assert.equal(it.name, 'Zinc 25'); assert.equal(it.emoji, 'flame');
  assert.equal(b.T.SH.id, 'hab'); assert.equal(b.T.SH.view, 'sup'); assert.ok(b.sheet().includes('Zinc 25')); assert.equal(b.T.ev('supE'), null); assert.equal(b.T.hd, 1); noErr(b);
});
t('(d) Supplement editor: an empty name stays on the editor with the toast; Delete returns to the list and is an undo entry (supdel)', () => {
  const b = home({ sup: JSON.parse(JSON.stringify(SUPS)) }); b.click('sov', { v: 'sup' }); b.flush(); b.click('supo', { id: 'new' }); b.flush(); b.click('supsave'); b.flush(); assert.equal(b.T.SH.id, 'sup'); assert.equal(b.T.S().sup.items.length, 2);
  b.click('shback'); b.flush(); b.click('supo', { id: '2' }); b.flush(); const u0 = undoN(b); b.click('supdel'); b.flush();
  assert.equal(b.T.S().sup.items.length, 1); assert.equal(b.T.SH.id, 'hab'); assert.equal(b.T.SH.view, 'sup'); assert.ok(!b.sheet().includes('Zinc')); assert.equal(undoN(b), u0 + 1, 'undo entry'); noErr(b);
});
t('(d) Supplement editor dirty rules: a typed name or a picked icon bounces the backdrop and swipe; X, Escape and Back close the whole sheet or step back', () => {
  let b = home({ sup: JSON.parse(JSON.stringify(SUPS)) }); b.click('supo', { id: '1' }); b.flush(); assert.equal(b.T.SH.stk.length, 0, 'opened on its own: no Back'); assert.ok(!b.sheet().includes('data-a="shback"'));
  backdrop(b); assert.equal(b.T.SH, null, 'untouched: the backdrop closes');
  b = home({ sup: JSON.parse(JSON.stringify(SUPS)) }); b.click('supo', { id: '1' }); b.flush(); b.click('supic', { v: 'moon' }); b.flush(); backdrop(b); assert.equal(b.T.SH.id, 'sup', 'icon changed: bounce'); assert.equal(b.T.ev("shTryClose('m','swipe')"), false);
  b = home({ sup: JSON.parse(JSON.stringify(SUPS)) }); b.click('supo', { id: '1' }); b.flush(); b.set('supn', 'X'); backdrop(b); assert.equal(b.T.SH.id, 'sup', 'name typed: bounce');
  for (const how of ['x', 'esc', 'back']) { const c = home({ sup: JSON.parse(JSON.stringify(SUPS)) }); const hi0 = c.hist(); c.click('supo', { id: '1' }); c.flush(); c.set('supn', 'X');
    if (how == 'x') c.click('shx'); else if (how == 'esc') c.esc(); else c.back(); c.flush(); assert.equal(c.T.SH, null, how); assert.equal(c.T.S().sup.items[0].name, 'Vitamin D'); assert.equal(c.T.ev('supE'), null); closedClean(c, hi0); noErr(c); }
});
t('(d) Supplement editor from Quick log: Add supplement replaces the Supplements view and Back goes back there; the card Add and Customize dashboard (supgo) open it on its own', () => {
  const b = home({ sup: JSON.parse(JSON.stringify(SUPS)) }); b.openSheet(); b.click('qls'); b.flush(); b.click('supo', { id: '2' }); b.flush(); same(b.T.SH.stk.map(x => x.id + ':' + x.view), ['ql:s']);
  b.click('shback'); b.flush(); assert.equal(b.T.SH.id, 'ql'); assert.equal(b.T.SH.view, 's'); b.click('shx'); b.flush();
  const c = home({ tv: { sup: false } }); c.click('supo', { id: 'new' }); c.flush(); assert.equal(c.T.SH.id, 'sup'); assert.equal(c.T.SH.stk.length, 0); c.click('shx'); c.flush();
  c.click('supgo'); c.flush(); assert.equal(c.T.S().tv.sup, true); assert.equal(c.T.SH.id, 'sup'); assert.equal(c.T.SH.view, 'new'); noErr(c);
});
t('(d) Supplement editor on Profile > Customize dashboard stays open there and closes on any other page', () => {
  const b = home({ sup: JSON.parse(JSON.stringify(SUPS)) }); b.T.ev("pfSub='cust'"); b.T.goSection('profile'); b.T.ev("pfSub='cust'"); b.T.render(); b.flush();
  b.click('supgo'); b.flush(); assert.equal(b.T.SH.id, 'sup'); b.T.render(); b.flush(); assert.equal(b.T.SH.id, 'sup', 'a repaint on the Customize page keeps it');
  b.T.goSection('health'); b.T.go('tracking'); b.flush(); assert.equal(b.T.SH, null, 'closes when the page changes'); noErr(b);
});

/* ================================ markup, registry, #sov removal ================================ */
t('(e) one component: the registry has the new panels; dd() runs on mount (the Climate-style select is not needed here, shPaint calls dd)', () => {
  for (const k of ['skp', 'lgm', 'nap', 'sup']) assert.ok(js.includes('SHP.' + k + '='), 'SHP.' + k);
  const paint = js.slice(js.indexOf('function shPaint('), js.indexOf('function shOpen(')); assert.ok((paint.match(/dd\(\)/g) || []).length >= 2, 'dd() on mount and on redraw');
});
t('(e) #sov is gone: no markup, code, CSS or z token; its content classes (.sov-s) live on in the sheet views', () => {
  for (const k of ['id="sov"', 'sovO', 'sovr', 'function sov(', 'SOVS', "a=='sclose'", 'data-a="sclose"', 'body.sov-open', 'z-sov', '.sov-p', '.sov-b']) assert.ok(!(html + js).includes(k) && !cssText.includes(k), k);
  for (const id of ['lgmroot', 'skproot', 'napsroot']) assert.ok(!html.includes('id="' + id + '"') && !js.includes(id), id + ' is gone');
  for (const f of ['function lgmMount(', 'function skpMount(', 'function napMount(', 'function supHtml(', 'function lgmHtml(', 'function skpHtml(', 'function napHtml(']) assert.ok(!js.includes(f), f);
});
t('(e) undo names are untouched and the delete buttons keep their data-a', () => {
  const spec = js.slice(js.indexOf('function undoSpec('), js.indexOf('function undoSpec(') + 6000);
  for (const a of ['tdel', 'ndel', 'hdel', 'bmdel', 'evdel', 'supdel', 'ttdel', 'gdelm']) assert.ok(spec.includes("case'" + a + "'"), a);
  assert.ok(js.indexOf('undoBegin(a,b);') < js.indexOf("if(a=='shx')"), 'undoBegin stays first in the click handler');
  for (const a of ['supdel', 'supsave', 'supic', 'lgme', 'lgms', 'lgmc', 'lgma', 'npset', 'npdel', 'skps', 'skpx', 'skpc']) assert.ok(js.includes("a=='" + a + "'") || js.includes('data-a="' + a + '"'), a);
});
t('(e) the sheet scroll area has no nested list scroll for the meals list', () => {
  assert.ok(/#shm \.scr\{[^}]*max-height:none/.test(cssText));
});
console.log('PASS: ' + n + ' sheet-group2b checks.');
