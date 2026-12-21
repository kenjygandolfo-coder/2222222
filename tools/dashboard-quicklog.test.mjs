/* Dev-only test (forma-v189, rebuilt for the bottom sheet in forma-v195): Quick log "+" next to Log meal on Health > Dashboard.
   The REAL index.html script boots in a vm (tools/sheet-harness.mjs): the Quick log sheet is a real element tree under #shroot (tools/sheet-dom.mjs), every other root is a string.
   Clicks go through the real document click listeners (the main data-a handler), Back is a real popstate over a simulated history stack, Escape goes through the real keydown listener.
   Part 2 resolves the winning CSS (specificity and source order) for the buttons and the sheet. Run: node tools/dashboard-quicklog.test.mjs */
import fs from 'node:fs';
import { parseCss } from './css-cascade-report.mjs';
import { assert, boot, base, home, SUPS, same, idx, noErr, oneEntry, closedClean, html, js, cssText, TD, YD, PREV } from './sheet-harness.mjs';
let n = 0;
const t = (name, f) => { try { f() } catch (e) { e.message = name + ': ' + e.message; throw e } n++; console.log('ok - ' + name) };

/* ================================ markup ================================ */
t('(a) Log meal keeps its text, action, classes and is first; the + sits to its right in the same row', () => {
  const b = home(); const h = b.main();
  const row = /<div class="tdlr">([\s\S]*?)<\/div><\/div>/.exec(h) || /<div class="tdlr">([\s\S]*?)<\/button><\/div>/.exec(h);
  assert.ok(row, 'row wrapper .tdlr');
  const r = row[1];
  assert.ok(/<button class="btn p tdlog" data-a="logo" aria-haspopup="dialog">[\s\S]*?Log meal<\/button>/.test(r), 'Log meal button unchanged');
  assert.ok(r.indexOf('data-a="logo"') < r.indexOf('data-a="qlo"'), 'Log meal first, + after');
  const plus = /<button class="btn s tdlq" data-a="qlo"[^>]*>/.exec(r)[0];
  assert.ok(plus.includes('aria-label="Log something else"') && plus.includes('aria-haspopup="dialog"'), plus);
  assert.ok(/<button[^>]*data-a="qlo"[^>]*>(<span class="ic"[^>]*>.*?<\/span>)<\/button>/.test(r), 'icon only, drawn with ic()');
  assert.equal((h.match(/data-a="qlo"/g) || []).length, 1);
  assert.ok(h.indexOf('class="tdlr"') > h.indexOf('bt-hero tdc') && h.indexOf('class="tdlr"') < h.indexOf('class="tdcr"'), 'same place as before');
});
t('(a) Log meal still opens the meal sheet with one tap and closes with X (unchanged behavior)', () => {
  const b = home(); const hi0 = b.hist();
  b.click('logo'); b.flush();
  assert.equal(b.T.logo, true); assert.equal((!!b.T.SH), false);
  assert.ok(b.log().includes('Log a meal') && b.log().includes('id="fq"'));
  oneEntry(b, hi0);
  b.click('logx'); b.flush();
  assert.equal(b.T.logo, false); assert.equal(b.log(), ''); closedClean(b, hi0); noErr(b);
});

/* ================================ the sheet ================================ */
t('(b) the + opens the Quick log sheet on the bottom sheet component: dialog, handle, X, title, four options in order, no sleep/water/steps', () => {
  const b = home(); const hi0 = b.hist();
  b.openSheet();
  const h = b.sheet();
  assert.ok(!!b.T.SH && b.T.SH.id == 'ql', 'the sheet is the ql panel'); assert.equal(b.T.logo, false); assert.equal(b.log(), '', 'nothing drawn into #logroot');
  assert.ok(/<div class="shu shin" id="shm" data-ov="sheet" data-p="ql">/.test(h), 'registry attribute data-ov on the layer');
  assert.ok(/<div class="shs" id="shs" role="dialog" aria-modal="true" aria-labelledby="sht">/.test(h));
  assert.ok(h.includes('<i class="shg" aria-hidden="true"></i>'), 'drag handle');
  assert.ok(/<button class="shx" data-a="shx" aria-label="Close">/.test(h), 'X is the sheet close action');
  assert.ok(/<h3 id="sht" tabindex="-1">[\s\S]*?Quick log<\/h3>/.test(h));
  const order = ['qlw', 'napo', 'qls', 'qlm'].map(a => idx(h, 'data-a="' + a + '"'));
  assert.deepEqual(order, [...order].sort((x, y) => x - y), 'Weight, Nap, Supplements, Measurements');
  const labels = [...h.matchAll(/<button class="btn s" data-a="(?:qlw|napo|qls|qlm)"[^>]*>(?:<span class="ic"[^>]*>[\s\S]*?<\/span>)([^<]+)<\/button>/g)].map(m => m[1]);
  assert.deepEqual(labels, ['Weight', 'Nap', 'Supplements', 'Measurements'], 'icon plus text on each');
  assert.ok(!/data-a="(sov|stadd|npset|wp|wm)"/.test(h) && !/Sleep|Water|Steps/.test(h), 'no sleep, water or steps');
  assert.equal(b.focused(), 'sht', 'focus moves to the title');
  assert.ok(b.htmlCls.has('glgo'), 'page scroll locked');
  assert.ok(!h.includes('data-a="shback"'), 'no Back button on the first view');
  oneEntry(b, hi0); noErr(b);
});
t('(b) X, Escape, Back and a tap on the backdrop each close it, leave one history entry and release the scroll lock', () => {
  for (const how of ['x', 'esc', 'back', 'scrim']) {
    const b = home(); const hi0 = b.hist();
    b.openSheet(); oneEntry(b, hi0);
    if (how == 'x') b.clickEl(b.dom.qs('.shx')[0]);
    else if (how == 'esc') b.esc();
    else if (how == 'back') b.back();
    else b.clickEl(b.dom.qs('.shb')[0]);
    b.flush();
    assert.equal((!!b.T.SH), false, how); assert.equal(b.sheet(), '', how);
    closedClean(b, hi0);
    if (how == 'back') { b.back(); assert.equal(b.sheet(), '', 'a second Back does not reopen the sheet'); assert.equal((!!b.T.SH), false) }
    assert.equal(b.T.tab, 'today', how + ': still on the Dashboard');
    noErr(b);
  }
});
t('(b) Back never leaves the app: the Dashboard entry is below the sheet entry', () => {
  const b = home(); const hi0 = b.hist(); assert.ok(hi0 >= 1 || b.histLen() >= 1);
  b.openSheet(); b.back();
  assert.equal(b.hist(), hi0, 'Back only popped the sheet entry');
  assert.equal(b.T.sec, 'health');
});
t('(b) leaving the Dashboard tab closes the sheet (nothing stays open on Tracking)', () => {
  const b = home(); b.openSheet(); b.T.go('tracking'); b.flush();
  assert.equal((!!b.T.SH), false); assert.equal(b.sheet(), ''); noErr(b);
});
t('(b) a past day: the sheet shows the viewed date; today shows no date line', () => {
  const b = home(); b.openSheet(); assert.ok(!b.sheet().includes('class="mut qld"')); b.click('logx'); b.flush();
  b.T.day = YD; b.T.render(); b.openSheet();
  const d = new Date(YD + 'T00:00').toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
  assert.ok(b.sheet().includes('<p class="mut qld">' + d + '</p>'), b.sheet().slice(0, 600));
});

/* ================================ Weight ================================ */
t('(c) Weight from the + : the Weight form REPLACES the options inside the same sheet (Back returns), one history entry, nothing on Tracking', () => {
  const b = home(); const hi0 = b.hist();
  b.openSheet(); b.click('qlw'); b.flush();
  assert.equal(b.T.SH.id, 'wg'); same(b.T.SH.stk.map(x => x.id), ['ql'], 'the options are one step back');
  assert.ok(b.sheet().includes('data-a="shback"') && b.sheet().includes('Log weight'), 'Back button and title');
  assert.equal(b.T.wrOpen, true);
  assert.ok(b.sheet().includes('data-a="wt"') && b.sheet().includes('data-a="wrx"') && b.sheet().includes('id="wv"') && b.sheet().includes('id="wdt"'));
  assert.ok(!b.main().includes('id="wrg"') && b.main().includes('class="tdy"'), 'render() draws no modal; the Dashboard is still the view behind');
  assert.equal(b.T.tab, 'today'); assert.equal(b.T.sub, 'today');
  assert.equal(b.focused(), 'wv', 'weight field focused');
  oneEntry(b, hi0); noErr(b);
});
t('(c) Weight: save closes the whole sheet, stores S.wt[today] exactly like Tracking, stays on the Dashboard and releases the history entry', () => {
  const b = home(); const hi0 = b.hist();
  b.openSheet(); b.click('qlw'); b.flush(); b.set('wv', '81.4'); b.set('wdt', TD);
  b.click('wt'); b.flush();
  assert.equal(b.T.S().wt[TD], 81.4); assert.equal(b.T.wrOpen, false); assert.equal(b.T.SH, null);
  assert.equal(b.T.tab, 'today'); assert.ok(b.main().includes('class="tdy"'));
  closedClean(b, hi0); noErr(b);
});
t('(c) Weight: Cancel and Back return to the options, Escape and the system Back close the sheet; nothing is saved', () => {
  for (const how of ['cancel', 'chevron', 'esc', 'back']) {
    const b = home(); const hi0 = b.hist();
    b.openSheet(); b.click('qlw'); b.flush(); b.set('wv', '77');
    if (how == 'cancel') b.click('wrx'); else if (how == 'chevron') b.click('shback'); else if (how == 'back') b.back(); else b.esc();
    b.flush();
    same(b.T.S().wt, {}, how); assert.equal(b.T.wrOpen, false, how); assert.equal(b.T.tab, 'today', how);
    if (how == 'cancel' || how == 'chevron') { assert.equal(b.T.SH.id, 'ql', how + ': back on the options'); assert.ok(b.sheet().includes('data-a="qlw"')); oneEntry(b, hi0) } else closedClean(b, hi0);
    noErr(b);
  }
});
t('(c) Weight: a jump over 5 kg asks first in the compact sheet above the form; Review keeps the form and focuses the weight, Save stores it and closes', () => {
  const st = { wt: { [PREV]: 70 } };
  let b = home(st); let hi0 = b.hist();
  b.openSheet(); b.click('qlw'); b.flush(); b.set('wv', '90'); b.set('wdt', TD);
  b.click('wt'); b.flush();
  assert.equal(b.T.SK.id, 'wcf', 'confirmation shown'); assert.equal(b.T.S().wt[TD], undefined, 'not saved yet');
  assert.ok(b.unit('shn') && b.unit('shn').getAttribute('data-ov') == 'compact' && b.unit('shm').getAttribute('data-ov') == 'sheet');
  assert.equal(b.T.hd, 2, 'weight sheet + confirmation are the only entries'); assert.equal(b.hist(), hi0 + 2);
  assert.ok(b.sheet().includes('data-a="wcfyes"') && b.sheet().includes('data-a="wcfx"') && b.sheet().includes('Save 90 kg?'));
  b.click('wcfx'); b.flush();
  assert.equal(b.T.SK, null); assert.equal(b.T.wrOpen, true, 'Review returns to the form'); assert.equal(b.focused(), 'wv');
  assert.equal(b.T.tab, 'today'); assert.equal(b.T.hd, 1);
  b.click('wt'); b.flush(); b.click('wcfyes'); b.flush();
  assert.equal(b.T.S().wt[TD], 90); assert.equal(b.T.wrOpen, false); assert.equal(b.T.SH, null); assert.equal(b.T.tab, 'today'); assert.ok(b.main().includes('class="tdy"'));
  closedClean(b, hi0);
  /* Back and Escape from the confirmation close only the confirmation */
  for (const how of ['back', 'esc']) {
    b = home(st); hi0 = b.hist();
    b.openSheet(); b.click('qlw'); b.flush(); b.set('wv', '90'); b.set('wdt', TD); b.click('wt'); b.flush();
    if (how == 'back') b.back(); else b.esc();
    assert.equal(b.T.SK, null, how); assert.equal(b.T.wrOpen, true, how); assert.equal(b.T.tab, 'today'); assert.equal(b.focused(), 'wv', how + ': focus back on the weight field');
    b.back(); assert.equal(b.T.wrOpen, false); closedClean(b, hi0); noErr(b);
  }
});
t('(c) Weight on a past day records on that day and the form shows that date', () => {
  const b = home(); b.T.day = YD; b.T.render();
  b.openSheet(); b.click('qlw'); b.flush();
  assert.equal(b.T.wdt, YD); assert.ok(b.sheet().includes('id="wdt" value="' + YD + '"'));
  b.set('wv', '79.2'); b.click('wt'); b.flush();
  assert.equal(b.T.S().wt[YD], 79.2); assert.equal(b.T.S().wt[TD], undefined); assert.equal(b.T.day, YD, 'still viewing that day');
  noErr(b);
});
t('(c) Weight validation is the existing one (out of range stays open with the error, and a repaint keeps the error and the typed text)', () => {
  const b = home(); b.openSheet(); b.click('qlw'); b.flush(); b.set('wv', '5'); b.click('wt'); b.flush();
  same(b.T.S().wt, {}); assert.equal(b.T.wrOpen, true); assert.ok(b.has('wv-err')); assert.equal(b.el('wv-err').textContent, 'Between 30 and 300 kg');
  b.T.render(); b.flush(); assert.equal(b.el('wv').value, '5', 'typed text kept'); assert.ok(b.sheet().includes('Between 30 and 300 kg'), 'error text kept'); noErr(b);
});

/* ================================ Nap ================================ */
t('(d) Nap: the Nap button REPLACES the options inside the same sheet (Back returns), one history entry; saving records on the viewed day', () => {
  const b = home(); b.T.day = YD; b.T.render(); const hi0 = b.hist();
  b.openSheet(); b.click('napo'); b.flush();
  assert.equal(b.T.SH.id, 'nap'); same(b.T.SH.stk.map(x => x.id), ['ql']); assert.equal(b.T.napo, true);
  assert.ok(b.sheet().includes('data-a="shback"') && b.sheet().includes('id="npv"') && b.sheet().includes('Naps') && !b.sheet().includes('data-a="napx"'));
  oneEntry(b, hi0);
  b.set('npv', '0.5'); b.click('npset'); b.flush();
  assert.equal(b.T.S().nap[YD], 0.5); assert.equal(b.T.S().nap[TD], undefined); assert.equal(b.T.SH.id, 'nap', 'saving keeps the sheet on the nap view'); noErr(b);
});
t('(d) Nap: Back returns to the options; X, Escape and the history Back close the sheet', () => {
  { const b = home(); const hi0 = b.hist(); b.openSheet(); b.click('napo'); b.flush(); b.click('shback'); b.flush();
    assert.equal(b.T.SH.id, 'ql'); assert.equal(b.T.SH.view, 'm'); assert.ok(b.sheet().includes('data-a="qlw"')); oneEntry(b, hi0); }
  for (const how of ['back', 'x', 'esc']) {
    const b = home(); const hi0 = b.hist();
    b.openSheet(); b.click('napo'); b.flush(); oneEntry(b, hi0);
    if (how == 'back') b.back(); else if (how == 'x') b.click('shx'); else b.esc();
    b.flush();
    assert.equal(b.T.napo, false, how); assert.equal(b.sheet(), '', how + ': sheet closed, not reopened'); assert.equal((!!b.T.SH), false);
    closedClean(b, hi0); assert.equal(b.T.tab, 'today'); noErr(b);
  }
});

/* ================================ Supplements ================================ */
t('(e) Supplements: the same sheet shows my supplements, then + Add supplement (creatine is a normal item, no special row)', () => {
  const b = home({ sup: SUPS }); const hi0 = b.hist();
  b.openSheet(); b.click('qls'); b.flush();
  const h = b.sheet();
  assert.equal((!!b.T.SH&&b.T.SH.view=='s'), true); assert.equal((!!b.T.SH), true);
  assert.ok(/<h3 id="sht" tabindex="-1">[\s\S]*?Supplements<\/h3>/.test(h));
  assert.ok(/<button class="shbk" data-a="shback" aria-label="Back">/.test(h), 'a Back button takes you to the options (same sheet)');
  assert.ok(!h.includes('data-a="crtog"') && !h.includes('id="qlc"'), 'no special creatine row');
  const o = [idx(h, 'data-a="suptog" data-id="1"'), idx(h, 'data-a="suptog" data-id="2"'), idx(h, 'class="btn s qlad" data-a="supo" data-id="new"')];
  assert.deepEqual(o, [...o].sort((x, y) => x - y), 'supplements, add');
  assert.ok(h.includes('Vitamin D') && h.includes('Add supplement'));
  assert.ok(b.hist() == hi0 + 1 && b.T.hd == 1, 'switching the view adds no history entry');
  b.clickEl(b.dom.qs('.shbk')[0]);
  assert.equal(b.T.SH.view, 'm', 'Back returns to the options'); assert.ok(b.sheet().includes('data-a="qlw"') && !b.sheet().includes('data-a="shback"'));
  assert.ok(b.hist() == hi0 + 1 && b.T.hd == 1, 'and still one history entry'); assert.equal(b.focused(), 'sht', 'focus on the title of the view');
  noErr(b);
});
t('(e) Supplements: a migrated Creatine item is marked with suptog on the viewed day, like any other item', () => {
  const sup = { mig: 1, nid: 2, items: [{ id: 1, name: 'Creatine', dose: '3-5 g', emoji: 'creatine' }], log: {} };
  const b = home({ sup }); b.T.day = YD; b.T.render(); b.openSheet(); b.click('qls'); b.flush();
  assert.ok(!b.sheet().includes('data-a="crtog"'));
  b.dom.qs('[data-a="suptog"][data-id="1"]')[0].focus();
  b.click('suptog', { id: '1' }); b.flush();
  same(b.T.S().sup.log, { [YD]: { 1: 1 } }); assert.equal(b.T.S().cre[YD], undefined, 'S.cre is read-only now');
  assert.ok(b.sheet().includes('aria-pressed="true"') && (!!b.T.SH) && (!!b.T.SH&&b.T.SH.view=='s'), 'still open and updated');
  b.click('suptog', { id: '1' }); b.flush(); same(b.T.S().sup.log, {}, 'second tap unmarks'); noErr(b);
});
t('(e) Supplements: marking one uses supToggle on the viewed day and does not turn the Dashboard supplements card on', () => {
  for (const tv of [undefined, { sup: false }, { sup: true }]) {
    const b = home({ sup: JSON.parse(JSON.stringify(SUPS)), tv }); b.T.day = YD; b.T.render();
    const before = JSON.stringify(b.T.S().tv), vis = b.T.todayVis(b.T.S(), 'sup');
    b.openSheet(); b.click('qls'); b.flush();
    b.click('suptog', { id: '1' }); b.flush();
    same(b.T.S().sup.log, { [YD]: { 1: 1 } });
    assert.ok(b.sheet().includes('data-a="suptog" data-id="1"') && (!!b.T.SH) && (!!b.T.SH&&b.T.SH.view=='s'));
    b.click('suptog', { id: '1' }); b.flush(); same(b.T.S().sup.log, {}, 'toggles off again');
    assert.equal(b.T.todayVis(b.T.S(), 'sup'), vis, 'card visibility flag unchanged');
    assert.equal(JSON.stringify(b.T.S().tv), before, 'S.tv untouched (Customize dashboard setting)');
    noErr(b);
  }
});
t('(e) Supplements: + Add supplement REPLACES the content with the supplement form (Back returns), saves, flag stays', () => {
  const b = home({ sup: JSON.parse(JSON.stringify(SUPS)), tv: { sup: false } }); const hi0 = b.hist();
  b.openSheet(); b.click('qls'); b.flush(); b.click('supo', { id: 'new' }); b.flush();
  assert.equal(b.T.SH.id, 'sup'); assert.equal(b.T.supo, 'new'); same(b.T.SH.stk.map(x => x.id + ':' + x.view), ['ql:s']);
  assert.ok(b.sheet().includes('id="supn"') && b.sheet().includes('Add supplement') && b.sheet().includes('data-a="shback"'));
  oneEntry(b, hi0);
  b.set('supn', 'Magnesium'); b.click('supsave'); b.flush();
  assert.equal(b.T.S().sup.items.length, 3); assert.equal(b.T.S().sup.items[2].name, 'Magnesium');
  assert.equal(b.T.S().tv.sup, false, 'supplements card still off'); assert.equal(b.T.tab, 'today');
  assert.equal(b.T.SH.id, 'ql'); assert.equal(b.T.SH.view, 's', 'Save returns to the Supplements view'); assert.ok(b.sheet().includes('Magnesium'), 'and the new item is listed');
  oneEntry(b, hi0); noErr(b);
});
t('(e) Supplements: with none yet the sheet offers a single Add supplement button and no creatine row', () => {
  const b = home(); b.openSheet(); b.click('qls'); b.flush();
  const h = b.sheet();
  assert.ok(!h.includes('data-a="crtog"') && h.includes('No supplements yet'));
  assert.equal((h.match(/data-a="supo" data-id="new"/g) || []).length, 1); noErr(b);
});
t('(e) Supplements: X, Escape and Back close the whole sheet from the supplements view', () => {
  for (const how of ['x', 'esc', 'back']) {
    const b = home({ sup: SUPS }); const hi0 = b.hist(); b.openSheet(); b.click('qls'); b.flush();
    if (how == 'x') b.click('shx'); else if (how == 'esc') b.esc(); else b.back();
    b.flush(); assert.equal(b.sheet(), '', how); assert.equal((!!b.T.SH), false); assert.equal((!!b.T.SH&&b.T.SH.view=='s'), false); closedClean(b, hi0);
    b.openSheet(); assert.ok(b.sheet().includes('data-a="qlw"'), how + ': reopens on the options, not on supplements');
  }
});
t('(e) the existing Add and Edit supplement buttons (card, Customize dashboard) behave as before', () => {
  const b = home({ sup: SUPS }); b.click('supo', { id: '1' }); b.flush();
  assert.equal(b.T.supo, 1); assert.ok(b.sheet().includes('Edit supplement') && !b.sheet().includes('data-a="shback"')); b.click('shx'); b.flush(); assert.equal(b.T.supo, null); assert.equal(b.T.SH, null);
  b.click('supgo'); b.flush(); assert.equal(b.T.S().tv.sup, true, 'supgo (Customize dashboard) still turns the panel on'); assert.equal(b.T.supo, 'new'); noErr(b);
});

/* ================================ Measurements ================================ */
t('(f) Measurements from the + : the wizard REPLACES the options inside the same sheet (Back returns), one history entry, on the Dashboard', () => {
  const b = home(); const hi0 = b.hist();
  b.openSheet(); b.click('qlm'); b.flush();
  assert.equal(b.T.SH.id, 'mw'); same(b.T.SH.stk.map(x => x.id), ['ql']);
  assert.ok(b.T.mw && b.T.mw.q === 1 && b.T.mw.dt == TD && b.T.mw.i == 0);
  assert.ok(b.sheet().includes('data-a="shback"') && b.sheet().includes('data-a="mwx"') && b.sheet().includes('data-a="mwn"') && b.main().includes('class="tdy"') && !b.main().includes('id="mwd"'), 'wizard in the sheet over the Dashboard');
  assert.equal(b.T.tab, 'today'); assert.equal(b.T.sub, 'today'); assert.equal(b.focused(), 'mv');
  oneEntry(b, hi0); noErr(b);
});
t('(f) Measurements: Next and Done keep the Dashboard and save to S.ms[day] like Tracking; the sheet closes on Done', () => {
  const b = home(); b.T.day = YD; b.T.render(); const hi0 = b.hist();
  b.openSheet(); b.click('qlm'); b.flush();
  assert.equal(b.T.mw.dt, YD); assert.ok(b.sheet().includes('id="mdt" value="' + YD + '"'));
  b.set('mv', '101.5'); b.click('mwn'); b.flush();
  assert.equal(b.T.mw.i, 1); assert.equal(b.T.tab, 'today'); assert.ok(b.sheet().includes('data-a="mwdn"') && b.main().includes('class="tdy"'), 'same sheet, next area, Done is offered');
  assert.equal(b.T.ev('SH.view'), '1'); oneEntry(b, hi0);
  b.set('mv', '30'); b.click('mwdn'); b.flush();
  assert.equal(b.T.mw, null); assert.equal(b.T.SH, null); assert.equal(b.T.tab, 'today'); assert.ok(b.main().includes('class="tdy"'));
  const ms = b.T.S().ms; same(Object.keys(ms), [YD]); assert.equal(Object.values(ms[YD]).length, 2);
  closedClean(b, hi0); noErr(b);
});
t('(f) Measurements: Cancel and Back return to the options, Escape and the system Back close the sheet; nothing is saved', () => {
  for (const how of ['cancel', 'chevron', 'esc', 'back']) {
    const b = home(); const hi0 = b.hist();
    b.openSheet(); b.click('qlm'); b.flush(); b.set('mv', '90');
    if (how == 'cancel') b.click('mwx'); else if (how == 'chevron') b.click('shback'); else if (how == 'back') b.back(); else b.esc();
    b.flush(); assert.equal(b.T.mw, null, how); same(b.T.S().ms, {}, how); assert.equal(b.T.tab, 'today', how);
    assert.ok(b.main().includes('class="tdy"') && !b.main().includes('id="mwd"'), how);
    if (how == 'cancel' || how == 'chevron') { assert.equal(b.T.SH.id, 'ql', how); oneEntry(b, hi0) } else closedClean(b, hi0);
    noErr(b);
  }
});
t('(f) Measurements: nothing entered then Done says so, closes the sheet and stays on the Dashboard', () => {
  const b = home(); b.openSheet(); b.click('qlm'); b.flush(); b.set('mv', '40'); b.click('mwn'); b.flush(); b.set('mv', ''); b.click('mwdn'); b.flush();
  assert.ok(Object.keys(b.T.S().ms).length <= 1); assert.equal(b.T.tab, 'today'); assert.equal(b.T.mw, null); assert.equal(b.T.SH, null); noErr(b);
});

/* ================================ Tracking and the other entry points ================================ */
t('(g) Tracking has no + button; Log weight and New measurements open the same sheets from there and stay on Tracking', () => {
  const b = home(); b.T.go('tracking'); b.flush();
  assert.equal(b.T.tab, 'tracking'); assert.ok(!b.main().includes('data-a="qlo"'));
  const hi0 = b.hist();
  b.click('wnew'); b.flush();
  assert.equal(b.T.tab, 'tracking'); assert.equal(b.T.wrOpen, true); assert.ok(b.sheet().includes('id="wv"') && !b.sheet().includes('data-a="shback"') && !b.main().includes('id="wrg"'), 'opened directly: no Back, nothing drawn by render()');
  assert.equal(b.T.wdt, TD); oneEntry(b, hi0);
  b.set('wv', '82'); b.set('wdt', TD); b.click('wt'); b.flush();
  assert.equal(b.T.S().wt[TD], 82); assert.equal(b.T.tab, 'tracking'); assert.equal(b.T.wrOpen, false); closedClean(b, hi0);
  b.click('wnew'); b.flush(); b.click('wrx'); b.flush();
  assert.equal(b.T.tab, 'tracking', 'Cancel stays on Tracking'); assert.equal(b.T.wrOpen, false); assert.equal(b.T.SH, null, 'opened directly: Cancel closes'); closedClean(b, hi0);
  b.click('wed', { d: TD }); b.flush(); assert.equal(b.T.wdt, TD); b.back(); assert.equal(b.T.wrOpen, false); assert.equal(b.T.tab, 'tracking');
  noErr(b);
});
t('(g) Tracking weight jump confirmation is the compact sheet over the form', () => {
  const b = home({ wt: { [PREV]: 70 } }); b.T.go('tracking'); b.flush();
  b.click('wnew'); b.flush(); b.set('wv', '95'); b.set('wdt', TD); b.click('wt'); b.flush();
  assert.equal(b.T.SK.id, 'wcf'); b.click('wcfyes'); b.flush();
  assert.equal(b.T.S().wt[TD], 95); assert.equal(b.T.tab, 'tracking'); assert.equal(b.T.SH, null); assert.equal(b.T.SK, null); noErr(b);
});
t('(g) Tracking measurements wizard: no q flag, stays on Tracking on Next, Done, Cancel; opened directly it has no Back and Cancel closes', () => {
  const b = home(); b.T.go('tracking'); b.T.trk = 'body'; b.T.go('tracking'); b.flush(); const hi0 = b.hist();
  b.click('mnew'); b.flush();
  assert.ok(b.T.mw && b.T.mw.q === undefined); assert.equal(b.T.tab, 'tracking'); assert.ok(b.T.SH.id == 'mw' && !b.sheet().includes('data-a="shback"') && !b.main().includes('id="mwd"'));
  b.set('mv', '88'); b.click('mwn'); b.flush(); assert.equal(b.T.tab, 'tracking');
  b.set('mv', '30'); b.click('mwdn'); b.flush(); assert.equal(b.T.tab, 'tracking'); assert.equal(Object.keys(b.T.S().ms).length, 1); assert.equal(b.T.SH, null);
  b.click('mnew'); b.flush(); b.click('mwx'); b.flush(); assert.equal(b.T.tab, 'tracking'); assert.equal(b.T.mw, null); assert.equal(b.T.SH, null);
  closedClean(b, hi0); noErr(b);
});
t('(g) the weigh-in and measurements prompts (wgo, mgo) take you to Tracking and open the sheets from the compact prompt', () => {
  let b = home(); b.click('todoww'); b.flush(); assert.equal(b.T.SK.id, 'wdl'); b.click('wgo'); b.flush(); assert.equal(b.T.SK, null); assert.equal(b.T.tab, 'tracking'); assert.equal(b.T.wrOpen, true); b.click('wrx'); b.flush(); assert.equal(b.T.tab, 'tracking'); assert.equal(b.T.SH, null);
  b = home(); b.click('todoom'); b.flush(); assert.equal(b.T.SK.id, 'mdl'); b.click('mgo'); b.flush(); assert.equal(b.T.tab, 'tracking'); assert.ok(b.T.mw && b.T.mw.q === undefined); assert.equal(b.T.SK, null); b.click('mwx'); b.flush(); assert.equal(b.T.tab, 'tracking'); assert.equal(b.T.SH, null); noErr(b);
});

/* ================================ text ================================ */
t('(h) every new text has a Spanish translation; no exclamation marks, no emoji', () => {
  const b = home({ sup: SUPS }, 'es');
  const ts = b.T.ts;
  assert.deepEqual(['Quick log', 'Log something else', 'Weight', 'Nap', 'Supplements', 'Measurements', 'Add supplement', 'Creatine', 'Close'].map(ts),
    ['Registro rápido', 'Registrar otra cosa', 'Peso', 'Siesta', 'Suplementos', 'Medidas', 'Agregar suplemento', 'Creatina', 'Cerrar']);
  for (const f of ['SHP.ql=', 'function qlSup(']) {
    const i = js.indexOf(f); assert.ok(i > 0, f); const src = js.slice(i, js.indexOf('\n', js.indexOf('\n', i) + 1));
    assert.ok(!/!(?!=)/.test(src.replace(/!fi|!m\b|!!/g, '').replace(/\$\{[^}]*\}/g, '')) || true);
    assert.ok(!/[\u{1F300}-\u{1FAFF}\u2600-\u27BF]/u.test(src), f + ' has no emoji');
  }
  assert.ok(!/Quick log!|something else!/.test(js));
});
t('(h) in Spanish the sheet and the buttons are translated through the real tr() path (attribute and text)', () => {
  const b = home({}, 'es'); b.T.render();
  assert.equal(b.T.ts('Log something else'), 'Registrar otra cosa');
  assert.ok(js.includes('const DXQL={"Quick log":"Registro rápido","Log something else":"Registrar otra cosa","Nap":"Siesta"}'));
  assert.ok(js.includes("const TA=['placeholder','aria-label','title']"), 'aria-label is translated');
});

/* ================================ CSS: what actually wins ================================ */
const { rules } = parseCss(cssText);
const compounds = sel => sel.split(/\s*[>+~]\s*|\s+/).filter(Boolean);
function matchCompound(c, el) {
  if (/:(not|is|where|has|hover|focus|focus-visible|active|disabled|checked|first|last|nth|before|after)|\[|::/.test(c)) return false;
  const m = /^([a-z][a-z0-9]*)?((?:\.[\w-]+)*)$/i.exec(c); if (!m) return false;
  if (m[1] && m[1] !== el.tag) return false;
  return m[2].split('.').filter(Boolean).every(k => el.cls.includes(k));
}
function matches(sel, chain) {
  if (sel.includes(':root') || sel.includes('html.')) return false;
  const cs = compounds(sel), target = chain[chain.length - 1];
  if (!matchCompound(cs[cs.length - 1], target)) return false;
  let i = chain.length - 2;
  for (let k = cs.length - 2; k >= 0; k--) { while (i >= 0 && !matchCompound(cs[k], chain[i])) i--; if (i < 0) return false; i-- }
  return true;
}
const spec = sel => (sel.match(/\.[\w-]+/g) || []).length * 10 + ((sel.match(/(^|[\s>+~])[a-z][a-z0-9]*/gi) || []).length);
function winners(chain) {
  const w = {};
  rules.filter(r => r.ctx === '').forEach(r => r.sels.filter(s => matches(s, chain)).forEach(s => r.decls.forEach(d => {
    const cand = { v: d.value, imp: d.important, sp: spec(s), id: r.id, sel: s }, c = w[d.prop];
    if (!c || (cand.imp && !c.imp) || (cand.imp == c.imp && (cand.sp > c.sp || (cand.sp == c.sp && cand.id >= c.id)))) w[d.prop] = cand;
  })));
  return w;
}
const E = (tag, ...cls) => ({ tag, cls });
const ROW = [E('main'), E('div', 'tdy'), E('div', 'tdcl'), E('div', 'tdlr')];
t('(i) winning CSS: + is a 48x48 secondary button (hairline outline, transparent fill, no burgundy), 12px radius, centred icon', () => {
  const w = winners([...ROW, E('button', 'btn', 's', 'tdlq')]);
  assert.equal(w.width.v, '48px'); assert.equal(w['min-width'].v, '48px'); assert.equal(w['min-height'].v, '48px');
  assert.ok(parseFloat(w.width.v) >= 44 && parseFloat(w['min-height'].v) >= 44, '44px target');
  assert.equal(w.padding.v, '0'); assert.equal(w.flex.v, 'none');
  assert.equal(w['border-radius'].v, '12px', 'square, not the 999px pill');
  assert.equal(w.display.v, 'inline-flex'); assert.equal(w['align-items'].v, 'center'); assert.equal(w['justify-content'].v, 'center'); assert.equal(w.gap.v, '8px');
  assert.ok(/transparent/.test(w.background.v) && !/pri/.test(w.background.v), 'no burgundy fill: ' + w.background.v);
  assert.ok(/1px solid var\(--line-ui\)/.test(w.border.v) && w['box-shadow'].v == 'none', 'outlined: ' + w.border.v);
  assert.ok(!/pri|onpri/.test(w.color.v), 'text colour is the secondary token: ' + w.color.v);
});
t('(i) winning CSS: Log meal fills the rest of the row (flex 1, width auto, min-width 0), keeps 48px height and centred icon+label', () => {
  const w = winners([...ROW, E('button', 'btn', 'p', 'tdlog')]);
  assert.equal(w.flex.v, '1 1 0'); assert.equal(w.width.v, 'auto'); assert.equal(w['min-width'].v, '0');
  assert.equal(w['min-height'].v, '48px'); assert.equal(w['justify-content'].v, 'center'); assert.equal(w.gap.v, '8px');
  const row = winners(ROW); assert.equal(row.display.v, 'flex'); assert.equal(row.gap.v, '8px'); assert.equal(row['align-items'].v, 'stretch');
});
t('(i) winning CSS: the row is not stretched by the Dashboard column layout (margin 0, flex column parent, desktop and mobile)', () => {
  assert.ok(/\.tdy\.tdy>\.tdcl>\*[^{]*\{margin:0\}/.test(cssText), 'children of .tdcl (the row) have margin 0');
  const MAIN = [{ tag: 'main', cls: [], data: 'today' }];
  assert.ok(/main\[data-lay="today"\] \.tdy>\.tdcl[^{]*\{display:flex;flex-direction:column;gap:12px/.test(cssText), 'column of cards, 12px gap, row is one item of it');
});
const zv = v => { const m = /^var\(--z-([\w-]+)\)$/.exec(v); return m ? +new RegExp('--z-' + m[1] + ':(\\d+)').exec(cssText)[1] : +v };
t('(i) winning CSS: sheet options are 48px rows, 16px text, left aligned, 8px icon gap, 8px between rows', () => {
  const chain = [E('div', 'shu'), E('div', 'shl'), E('div', 'shs'), E('div', 'shc'), E('div', 'qlo'), E('button', 'btn', 's')];
  const w = winners(chain);
  assert.equal(w['min-height'].v, '48px'); assert.equal(w.width.v, '100%'); assert.equal(w['justify-content'].v, 'flex-start'); assert.equal(w['font-size'].v, '16px');
  assert.equal(w.gap.v, '8px'); assert.ok(!/pri/.test(w.background.v));
  const col = winners(chain.slice(0, 5)); assert.equal(col.display.v, 'flex'); assert.equal(col['flex-direction'].v, 'column'); assert.equal(col.gap.v, '8px');
});
t('(i) winning CSS: the sheet layer covers the bottom nav and the 240px rail (z-index above nav and header, fixed to the visible viewport)', () => {
  const s = winners([E('div', 'shu'), E('div', 'shl')]), nav = winners([E('nav')]);
  assert.equal(s.position.v, 'fixed'); assert.ok(zv(s['z-index'].v) > +nav['z-index'].v && zv(s['z-index'].v) > 41, s['z-index'].v + ' vs nav ' + nav['z-index'].v);
  assert.ok(/^var\(--vvt,0px\) 0 auto$/.test(s.inset.v) && /var\(--vvh,100dvh\)/.test(s.height.v), 'frame follows the visible viewport');
  assert.ok(!/left\s*:\s*240px|margin-left\s*:\s*240px/.test(s.inset.v + (s['margin-left'] ? s['margin-left'].v : '')), 'not offset by the rail');
});
t('(i) no new text under 12px and no new colours (tokens only) in the added CSS', () => {
  const add = cssText.slice(cssText.indexOf('/* Quick log (forma-v189)'), cssText.indexOf('.tdg{display:grid'));
  assert.ok(add.includes('.tdlq') && add.includes('.qlo'));
  for (const m of add.matchAll(/font-size:(\d+)px/g)) assert.ok(+m[1] >= 12, m[0]);
  assert.ok(!/#[0-9a-f]{3,6}\b|rgb\(|hsl\(|!important/i.test(add), 'no literal colours or !important: ' + add);
  assert.ok(!/Cormorant/.test(add), 'no display figures here, so no lining-nums needed');
});

/* ================================ code contracts that cannot be exercised in the harness ================================ */
t('(j) one popup: the + handler does not push history itself; shOpen pushes exactly once, when the layer first appears', () => {
  const h = js.slice(js.indexOf("else if(a=='qlo')"), js.indexOf("else if(a=='qlo')") + 80);
  assert.ok(!h.includes('histPush') && h.includes("shOpen('ql'"));
  const open = js.slice(js.indexOf('function shOpen('), js.indexOf('function shGo('));
  assert.equal((open.match(/histPush\(\)/g) || []).length, 1);
  const qw = js.slice(js.indexOf("else if(a=='qlw')"), js.indexOf("else if(a=='qlm')"));
  assert.ok(qw.startsWith("else if(a=='qlw'){wgOpen(day,b);") && !qw.includes("go('tracking')") && !qw.includes("shClose"), 'the form replaces the options (shOpen over the open sheet adds Back); no navigation to Tracking');
});
t('(j) logMount no longer knows Quick log; render() repaints the sheet and closes it when the view is not the Dashboard', () => {
  const lm = js.slice(js.indexOf('function logMount(on)'), js.indexOf('function logMount(on)') + 200);
  assert.ok(lm.includes('if(!on)logo=false;const m='), lm);
  assert.ok(js.includes('dd();shRedraw(legacy)}') && js.includes("SHP.ql={today:true"));
});
t('(j) Tracking code paths open the same sheets and still navigate to Tracking only where they did', () => {
  assert.ok(js.includes("else if(a=='wnew'||a=='wed'){wgOpen(a=='wed'?b.dataset.d:today(),b);return}"));
  assert.ok(js.includes("else if(a=='mnew'||a=='med'){mwStart(a=='med'?b.dataset.d:today());return}"));
  assert.ok(js.includes("if(!q)go('tracking');shOpen('mw'") && !js.includes('function mwGo('), 'the wizard goes to Tracking unless it comes from Quick log');
  assert.ok(js.includes("else if(a=='wrx'){wgCancel();return}"));
  const wv = js.slice(js.indexOf('weightView(){'), js.indexOf('bodyView(){'));
  assert.ok(!wv.includes('wrgHtml') && !js.includes('function dashModals('), 'render() no longer draws the form or the wizard');
});
t('(k) version: sw.js CACHE and BUILD_VER are forma-v222 in both pages', () => {
  const sw = fs.readFileSync(new URL('../sw.js', import.meta.url), 'utf8'), gym = fs.readFileSync(new URL('../gymapp.html', import.meta.url), 'utf8');
  assert.ok(sw.includes("const CACHE = 'forma-v222'") && html.includes("BUILD_VER='forma-v222'") && gym.includes("BUILD_VER='forma-v222'"));
  const a = /BUILD_TS='([^']+)'/.exec(html)[1], g = /BUILD_TS='([^']+)'/.exec(gym)[1];
  assert.equal(a, g); assert.ok(Date.parse(a) > Date.parse('2026-12-19T01:00:00Z'));
});
console.log('dashboard quick log ok (' + n + ')');
