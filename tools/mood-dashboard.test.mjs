/* Dev-only test: the unified Mood & stress card (Today and Quick log) and its `mood` action.
   The REAL index.html script boots in a vm (tools/sheet-harness.mjs; only #shroot has a real element tree, so layout is not checked here;
   the CSS is checked in the *-winning-css tests). Run: node tools/mood-dashboard.test.mjs */
import { assert, base, boot, noErr, TD, cssText } from './sheet-harness.mjs';
let n = 0;
const t = (name, f) => { try { f() } catch (e) { e.message = name + ': ' + e.message; throw e } n++; console.log('ok - ' + name) };
const mk = (extra, lang) => { const b = boot(base(extra), lang); b.T.goSection('health'); b.T.go('today'); b.flush(); noErr(b); return b };
const J = b => b.T.S().journal;
const pick = (b, v) => { b.click('mood', { v: String(v) }); b.flush(); noErr(b) };

t('(a) saving a mood on a day with journal text keeps the text and stamps updated', () => {
  const b = mk({ journal: { [TD]: { mood: 2, text: 'Long day at work', updated: 1 } } });
  pick(b, 4);
  assert.equal(J(b)[TD].mood, 4); assert.equal(J(b)[TD].text, 'Long day at work');
  assert.ok(J(b)[TD].updated > 1, 'updated stamped');
});
t('(a2) a day without an entry gets {mood, text:""}', () => {
  const b = mk({}); pick(b, 3);
  assert.equal(J(b)[TD].mood, 3); assert.equal(J(b)[TD].text, '');
});
t('(b) tapping the same mood again with no text removes the entry', () => {
  const b = mk({}); pick(b, 5); assert.ok(J(b)[TD]); pick(b, 5);
  assert.equal(J(b)[TD], undefined);
});
t('(c) tapping the same mood again with text leaves mood 0 and the text untouched', () => {
  const b = mk({ journal: { [TD]: { mood: 4, text: 'Kept', updated: 1 } } }); pick(b, 4);
  assert.equal(J(b)[TD].mood, 0); assert.equal(J(b)[TD].text, 'Kept');
});
t('(d) works with the Planner module off', () => {
  const b = mk({ mods: { health: true, finance: true, planner: false } });
  pick(b, 2); assert.equal(J(b)[TD].mood, 2);
  assert.ok(!b.main().includes('data-a="mdj"'));
  b.click('mdo'); b.flush(); noErr(b);
  assert.equal(b.T.SH && b.T.SH.id, 'mood'); assert.ok(!b.sheet().includes('data-a="mdj"'), 'no Write in journal without Planner');
});
t('(e) undo restores the previous entry (and removes a new one)', () => {
  let b = mk({ journal: { [TD]: { mood: 2, text: 'Kept', updated: 1 } } });
  pick(b, 5); assert.equal(J(b)[TD].mood, 5);
  assert.equal(b.T.ev('UNDO.length'), 1); assert.equal(b.T.ev('UNDO[0].l'), 'Mood');
  b.click('udone', { i: '0' }); b.flush(); noErr(b);
  assert.equal(J(b)[TD].mood, 2); assert.equal(J(b)[TD].text, 'Kept');
  b = mk({}); pick(b, 3); b.click('udone', { i: '0' }); b.flush(); assert.equal(J(b)[TD], undefined);
});
t('the card: two rows, 5 pressed-state buttons each, stress via slst, wide, not logged yet, default visible', () => {
  const b = mk({}), h = b.main();
  assert.ok(h.includes('class="card tdms"') && h.includes('Mood &amp; stress'));
  assert.equal((h.match(/data-a="mood"/g) || []).length, 5); assert.equal((h.match(/data-a="slst"/g) || []).length, 5);
  assert.equal((h.match(/Not logged yet/g) || []).length >= 2, true);
  assert.ok(h.includes('1 calm \u00b7 5 very stressed'));
  assert.ok(/data-a="mood" data-v="1" aria-pressed="false" aria-label="Awful"/.test(h));
  pick(b, 4); b.click('slst', { v: '5' }); b.flush(); noErr(b);
  const h2 = b.main();
  assert.ok(/data-v="4" aria-pressed="true" aria-label="Good"/.test(h2) && /data-a="slst" data-v="5" aria-pressed="true"/.test(h2));
  assert.equal(b.T.S().str[TD], 5);
  assert.ok(h2.includes('class="ic mdk"'), 'selected state has a check mark, not only colour');
});
t('Customize Today: hiding the card removes it and keeps the data', () => {
  const b = mk({ journal: { [TD]: { mood: 4, text: '', updated: 1 } } });
  b.click('tvtog', { k: 'mood' }); b.flush(); noErr(b);
  assert.ok(!b.main().includes('class="card tdms"')); assert.equal(J(b)[TD].mood, 4); assert.equal(b.T.todayVis(b.T.S(), 'mood'), false);
});
t('header opens the sheet with larger rows, two 7-day charts, folded Why it matters, and Write in journal with Planner on', () => {
  const b = mk({}); b.click('mdo'); b.flush(); noErr(b);
  const h = b.sheet();
  assert.equal(b.T.SH.id, 'mood'); assert.ok(h.includes('Mood &amp; stress</h3>') && h.includes('class="mdr big"'));
  assert.equal((h.match(/<p class="mut hem">No data yet<\/p>/g) || []).length, 2, 'two charts, each with the one-line empty state');
  assert.ok(/<details class="wd" data-more="wh:how"><summary>How it works/.test(h) && h.includes('Low mood and high stress lower your Recovery'));
  assert.ok(h.includes('data-a="mdj"'));
  b.click('mood', { v: '3' }); b.flush(); assert.equal(J(b)[TD].mood, 3); assert.equal((b.sheet().match(/class="hb"/g) || []).length, 1, 'Mood chart now has data'); assert.ok(b.sheet().includes('Mood, last 7 days') && b.sheet().includes('Stress, last 7 days')); assert.ok(b.sheet().includes('aria-pressed="true"'), 'sheet repainted in place');
  b.click('mdj'); b.flush(); noErr(b);
  assert.equal(b.T.SH, null, 'sheet closed on navigation'); assert.equal(b.T.ev('sec'), 'planner'); assert.equal(b.T.ev('subOf.planner'), 'journal'); assert.equal(b.T.ev('jdate'), TD);
});
t('Quick log: Mood & stress sits after Nap and before Supplements, opens the two rows in the sheet and saves', () => {
  const b = mk({}); b.click('qlo'); b.flush(); noErr(b);
  const h = b.sheet(), i = k => h.indexOf(k);
  assert.ok(i('data-a="qlw"') < i('data-a="napo"') && i('data-a="napo"') < i('data-a="qlms"') && i('data-a="qlms"') < i('data-a="qls"'));
  b.click('qlms'); b.flush(); noErr(b);
  assert.ok(b.sheet().includes('data-a="mood"') && b.sheet().includes('data-a="slst"'));
  b.click('mood', { v: '5' }); b.flush(); assert.equal(J(b)[TD].mood, 5);
  b.click('slst', { v: '2' }); b.flush(); assert.equal(b.T.S().str[TD], 2);
  b.click('shback'); b.flush(); assert.ok(b.sheet().includes('data-a="qlms"'), 'Back returns to the options');
});
t('mood saved while the Journal editor is on the same day refreshes jdraft; text is never changed', () => {
  const b = mk({ journal: { [TD]: { mood: 0, text: 'draft me', updated: 1 } } });
  b.T.ev('jdate=today();jload(jdate)'); pick(b, 4);
  assert.equal(b.T.ev('jdraft.mood'), 4); assert.equal(b.T.ev('jdraft.text'), 'draft me');
});
t('CSS: 44px minimum targets, wide card, distinct selected colours for mood and high stress', () => {
  assert.ok(/\.tdg>\.tdms\{grid-column:1\/-1\}/.test(cssText));
  assert.ok(/\.mdr \.btn\.mdb\{[^}]*min-height:48px/.test(cssText));
  /* forma-v205: selected colour comes from --sc-1..5 through --mc (mood 5 green; stress inverted so 5 is red), --acc only as fallback */
  assert.ok(/\.mdr \.btn\.mdb\.on\{[^}]*var\(--mc,var\(--acc\)\)/.test(cssText) && [1, 2, 3, 4, 5].every(i => cssText.includes(`.mdr .btn.mdb.mv${i}{--mc:var(--sc-${i})}`)) && !/\.mds\.on\.hi\{[^}]*--warn-fg/.test(cssText));
});
t('Spanish: card, rows and sheet strings are in the dictionary', () => {
  const b = mk({}, 'es');
  for (const k of ['Mood & stress', 'Stress', 'Write in journal', 'Why it matters', 'Log mood & stress', '1 calm \u00b7 5 very stressed']) assert.ok(b.T.ev('D[' + JSON.stringify(k) + ']'), k);
});
t('(mdl) no element of the Mood card or sheet uses class mdl (it is the modal overlay) and no .mdr CSS selector uses .mdl', () => {
  const b = mk({}); const card = b.main(); b.click('mdo'); b.flush(); noErr(b); const sheet = b.sheet();
  for (const h of [card.slice(card.indexOf('class="mdr')), sheet.slice(sheet.indexOf('class="mdr'))]) {
    assert.ok(h.includes('class="mdr'));
    assert.ok(!/class="[^"]*\bmdl\b/.test(h), 'mdl class in Mood markup');
  }
  const sels = [...cssText.matchAll(/([^{}]*\.mdr[^{}]*)\{/g)].map(m => m[1]);
  assert.ok(sels.length > 0); assert.ok(sels.every(x => !/\.mdl\b/.test(x)), 'a .mdr selector uses .mdl');
});
console.log('PASS: ' + n + ' mood dashboard checks');
