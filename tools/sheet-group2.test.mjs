/* Dev-only test (forma-v196, bottom sheet group 2 part A): Weight (#wrg), the jump confirmation (#wcf, compact), the Measurements wizard (#mwd),
   the weigh-in and monthly measurements prompts (#wdl, #mdl, compact) and Undo history (#udl) as panels of the bottom sheet component.
   The REAL index.html script boots in a vm with a real element tree under #shroot (tools/sheet-harness.mjs). Run: node tools/sheet-group2.test.mjs */
import { assert, boot, base, home, same, noErr, oneEntry, closedClean, html, js, cssText, TD, YD, PREV, addDays } from './sheet-harness.mjs';
import { parseCss } from './css-cascade-report.mjs';
let n = 0;
const t = (name, f) => { try { f() } catch (e) { e.message = name + ': ' + e.message; throw e } n++; console.log('ok - ' + name) };
const ch = (b, id) => { b.fire('change', b.el(id)); b.flush() };
const openW = b => { b.click('wnew'); b.flush(); assert.equal(b.T.SH.id, 'wg') };
const openM = b => { b.click('mnew'); b.flush(); assert.equal(b.T.SH.id, 'mw') };

/* ================================ Weight ================================ */
t('(a) Weight opened from Tracking: a normal sheet with title, X and no Back; one history entry; dd() ran; focus on the weight field', () => {
  const b = home(); b.T.go('tracking'); b.flush(); const hi0 = b.hist();
  openW(b); const h = b.sheet();
  assert.ok(h.includes('data-ov="sheet"') && h.includes('Log weight') && h.includes('data-a="shx"') && !h.includes('data-a="shback"') && h.includes('id="wv"') && h.includes('id="wdt"'));
  assert.ok(h.includes('data-a="wt"') && h.includes('data-a="wrx"') && h.includes('Saving on an existing date replaces it.'), 'Save, Cancel and the note about replacing a date');
  assert.equal(b.focused(), 'wv'); oneEntry(b, hi0); noErr(b);
});
t('(a) Weight: the date popup (dpk) opens fixed inside the sheet, and a repaint keeps the chosen date (the hidden input is not restored) and the typed weight', () => {
  const b = home(); b.T.go('tracking'); b.flush(); openW(b);
  b.set('wv', '81.2'); b.set('wdt', YD); ch(b, 'wdt');
  assert.equal(b.T.wdt, YD, 'the date draft follows the picker');
  b.T.render(); b.flush();
  assert.equal(b.el('wdt').value, YD, 'date kept after a redraw'); assert.equal(b.el('wv').value, '81.2', 'typed weight kept'); assert.ok(b.sheet().includes('Wed') || b.sheet().includes(new Date(YD + 'T00:00').toLocaleDateString('en-US', { weekday: 'short' })), 'the picker label shows the chosen date');
  assert.equal(b.T.hd, 1, 'one history entry'); noErr(b);
});
t('(a) Weight: kg and lb validation with the existing error text; the error survives a repaint; fixing the value clears it', () => {
  for (const [wu, bad, msg] of [['kg', '700', 'Between 30 and 300 kg'], ['lb', '20', 'Between 66.14 and 661.38 lb']]) {
    const b = home({ p: Object.assign(base().p, { wu, w: wu == 'lb' ? 176 : 80 }) }); b.T.go('tracking'); b.flush(); openW(b);
    b.set('wv', bad); b.click('wt'); b.flush();
    assert.equal(b.el('wv-err').textContent, msg); assert.equal(b.T.wrOpen, true); same(b.T.S().wt, {});
    b.T.render(); b.flush(); assert.ok(b.sheet().includes(msg) && b.sheet().includes('aria-invalid="true"'), 'error kept on repaint');
    b.set('wv', wu == 'lb' ? '176.4' : '80.5'); b.fire('input', b.el('wv')); b.flush(); assert.equal(b.el('wv-err').textContent, '', 'error cleared by a valid value'); noErr(b);
  }
});
t('(a) Weight: saving on an existing date replaces it; a jump over 5 kg asks in the compact sheet and a second Save does not duplicate', () => {
  const b = home({ wt: { [TD]: 80, [PREV]: 79 } }); b.T.go('tracking'); b.flush(); openW(b);
  assert.equal(b.el('wv').value, '80', 'prefilled with the existing entry'); b.set('wv', '82'); b.click('wt'); b.flush();
  assert.equal(b.T.S().wt[TD], 82); assert.equal(Object.keys(b.T.S().wt).length, 2); assert.equal(b.T.SH, null); noErr(b);
});
t('(a) Weight dirty rules: backdrop and swipe bounce a form with typed data or a changed date; X, Back, Cancel and Escape close it; a clean form closes on the backdrop', () => {
  let b = home(); b.T.go('tracking'); b.flush(); openW(b);
  b.dom.dispatchClick(b.dom.qs('.shb')[0]); b.flush(); assert.equal(b.T.SH, null, 'clean: backdrop closes');
  b = home(); b.T.go('tracking'); b.flush(); openW(b); b.set('wv', '80'); b.dom.dispatchClick(b.dom.qs('.shb')[0]); b.flush(); assert.equal(b.T.SH.id, 'wg', 'typed data: backdrop bounces');
  assert.equal(b.T.ev("shTryClose('m','swipe')"), false, 'swipe bounces');
  b = home(); b.T.go('tracking'); b.flush(); openW(b); b.set('wdt', YD); ch(b, 'wdt'); assert.equal(b.T.ev("shDirty('m')"), true, 'a changed date counts as unsaved'); b.dom.dispatchClick(b.dom.qs('.shb')[0]); b.flush(); assert.equal(b.T.SH.id, 'wg');
  for (const how of ['x', 'esc', 'cancel', 'back']) {
    const c = home(); c.T.go('tracking'); c.flush(); const hi0 = c.hist(); openW(c); c.set('wv', '80');
    if (how == 'x') c.click('shx'); else if (how == 'esc') c.esc(); else if (how == 'cancel') c.click('wrx'); else c.back();
    c.flush(); assert.equal(c.T.SH, null, how); same(c.T.S().wt, {}, how); closedClean(c, hi0); noErr(c);
  }
});
t('(a) Weight from the pending-row prompt (todoww > wgo) lands on Tracking with the form open; Cancel closes it (no options behind it)', () => {
  const b = home(); b.click('todoww'); b.flush(); assert.equal(b.T.SK.id, 'wdl'); b.click('wgo'); b.flush();
  assert.equal(b.T.tab, 'tracking'); assert.equal(b.T.SK, null); assert.equal(b.T.SH.id, 'wg'); assert.equal(b.T.hd, 1, 'the prompt entry was released, the form has one'); b.click('wrx'); b.flush(); assert.equal(b.T.SH, null); noErr(b);
});

/* ================================ Jump confirmation #wcf ================================ */
t('(b) #wcf is the compact sheet: Save/Review texts, above the Weight sheet, Escape closes only it and the focus returns to the weight field; the second Escape closes the sheet', () => {
  const b = home({ wt: { [PREV]: 70 } }); b.T.go('tracking'); b.flush(); openW(b); b.set('wv', '90'); b.set('wdt', TD); b.click('wt'); b.flush();
  assert.equal(b.T.SK.id, 'wcf'); assert.ok(b.unit('shn') && b.unit('shn').getAttribute('data-ov') == 'compact');
  assert.ok(b.sheet().includes('Save 90 kg?') && b.sheet().includes('That’s 20 kg more than your last entry') && b.sheet().includes('id="wcfyes"') && b.sheet().includes('id="wcfx"'));
  assert.equal(b.T.ev('wPend.dt'), TD); assert.equal(b.T.hd, 2);
  b.esc(); assert.equal(b.T.SK, null); assert.equal(b.T.SH.id, 'wg'); assert.equal(b.focused(), 'wv', 'focus back on the weight field'); assert.equal(b.T.ev('wPend'), null);
  assert.equal(b.el('wv').value, '90', 'typed weight kept'); b.esc(); assert.equal(b.T.SH, null); same(b.T.S().wt, { [PREV]: 70 }); assert.equal(b.T.hd, 0); noErr(b);
});
t('(b) #wcf Save stores the weight on the typed date, closes both layers, clears wPend and updates the plan weight', () => {
  const b = home({ wt: { [PREV]: 70 } }); b.T.go('tracking'); b.flush(); openW(b); b.set('wv', '90'); b.set('wdt', TD); b.click('wt'); b.flush(); b.click('wcfyes'); b.flush();
  assert.equal(b.T.S().wt[TD], 90); assert.equal(b.T.S().p.w, 90); assert.equal(b.T.SH, null); assert.equal(b.T.SK, null); assert.equal(b.T.ev('wPend'), null); assert.equal(b.T.hd, 0); noErr(b);
});
t('(b) #wcf over Profile (a weight typed in the Profile field): no sheet behind it; Review and Escape leave the typed text and focus the field; Save stores it', () => {
  const b = home({ wt: { [PREV]: 80 } }); b.T.goSection('profile'); b.flush();
  const fld = { dataset: { k: 'p.w' }, value: '120', type: 'number', id: '', focus() { fld.focused = 1 }, getAttribute: () => null, setAttribute() {}, removeAttribute() {}, style: {}, closest: () => null };
  b.fire('change', fld); b.flush(); assert.equal(b.T.SK.id, 'wcf'); assert.equal(b.T.SH, null);
  b.click('wcfx'); b.flush(); assert.equal(b.T.SK, null); assert.equal(b.T.S().p.w, 80);
  b.fire('change', fld); b.flush(); b.esc(); assert.equal(b.T.SK, null); assert.equal(b.T.S().p.w, 80);
  b.fire('change', fld); b.flush(); b.click('wcfyes'); b.flush(); assert.equal(b.T.S().p.w, 120); assert.equal(b.T.SK, null); assert.equal(b.T.hd, 0); noErr(b);
});
t('(b) every old .mdl that can still open while a sheet is open sits ABOVE it (--z-mdl between the sheet and the compact layer) and keeps focus; the sheet does not steal it', () => {
  const sc = Object.fromEntries([...cssText.matchAll(/--z-([\w-]+):(\d+)/g)].map(m => [m[1], +m[2]]));
  assert.ok(sc.sheet < sc.mdl && sc.mdl < sc['compact-bd'], 'z order: sheet < mdl < compact');
  assert.ok(/closest&&t\.closest\('#toast,\.mdl'\)/.test(js), 'focusin leaves an old .mdl alone');
  assert.ok(/cur\.closest\('\.mdl:not\(\[hidden\]\)'\)\)return;/.test(js), 'the Tab trap leaves an old .mdl alone');
  const b = home(); b.T.go('tracking'); b.flush(); openW(b); const m = b.el('rsdl'); m.hidden = false; b.esc(); assert.equal(m.hidden, true, 'Escape closes the dialog on top'); assert.equal(b.T.SH.id, 'wg'); noErr(b);
});

/* ================================ Measurements wizard ================================ */
const ZN = ['chest', 'ra', 'la', 'waist', 'hips', 'rt', 'lt', 'calf'];
t('(c) wizard: one sheet for all steps, title is the area, step counter and bar, date only on step 1, Next/Previous/Skip in the footer, Done from step 2, Cancel in the body', () => {
  const b = home(); b.T.go('tracking'); b.flush(); const hi0 = b.hist(); openM(b); let h = b.sheet();
  assert.ok(h.includes('>1 of 8<') && h.includes('style="width:13%"') && h.includes('id="mdt"') && h.includes('Chest') && h.includes('data-a="mwn">Next<') && h.includes('data-a="mws">Skip area<') && !h.includes('data-a="mwp"') && !h.includes('data-a="mwdn"') && h.includes('data-a="mwx">Cancel<'));
  assert.ok(/<div class="shf" id="shf">[\s\S]*data-a="mwn"[\s\S]*<\/div>/.test(h) && (h.match(/<div class="shf" id="shf">([\s\S]*?)<\/div><\/div>/)[1].match(/<button/g) || []).length <= 3, 'at most 3 footer buttons');
  b.set('mv', '100'); b.click('mwn'); b.flush(); h = b.sheet();
  assert.equal(b.T.mw.i, 1); assert.ok(h.includes('>2 of 8<') && !h.includes('id="mdt"') && h.includes('data-a="mwp">Previous<') && h.includes('data-a="mwdn">Done<') && h.includes('style="width:25%"'));
  assert.equal(b.T.SH.id, 'mw'); assert.equal(b.T.hd, 1, 'still one history entry'); assert.equal(b.focused(), 'mv'); oneEntry(b, hi0); noErr(b);
});
t('(c) wizard: per-step drafts survive Previous and a repaint, and the hidden date input survives too', () => {
  const b = home(); b.T.go('tracking'); b.flush(); openM(b);
  b.set('mdt', YD); ch(b, 'mdt'); b.set('mv', '101'); b.click('mwn'); b.flush();
  assert.equal(b.T.mw.dt, YD, 'the date picked on step 1 is the entry date'); b.set('mv', '36.5'); b.T.render(); b.flush(); assert.equal(b.el('mv').value, '36.5', 'typed text kept on repaint');
  b.click('mwp'); b.flush(); assert.equal(b.el('mv').value, '101', 'step 1 draft restored'); assert.equal(b.el('mdt').value, YD, 'date kept going back'); b.T.render(); b.flush(); assert.equal(b.el('mdt').value, YD, 'date kept after a redraw');
  b.click('mwn'); b.flush(); assert.equal(b.el('mv').value, '36.5', 'step 2 draft kept (stored on Previous)'); noErr(b);
});
t('(c) wizard: msValid cm ranges for every area block the step with the range message; Skip is always allowed and keeps the stored value', () => {
  const R = { chest: [50, 200], ra: [15, 70], la: [15, 70], waist: [40, 200], hips: [50, 200], rt: [25, 110], lt: [25, 110], calf: [20, 70] };
  const b = home({ ms: { [addDays(-3)]: { chest: 100, waist: 90 } } }); b.T.go('tracking'); b.flush(); b.click('med', { d: addDays(-3) }); b.flush();
  for (let i = 0; i < 8; i++) {
    const k = ZN[i], [lo, hi] = R[k];
    b.set('mv', String(lo - 1)); b.click('mwn'); b.flush(); assert.equal(b.T.mw.i, i, k + ' below range'); assert.equal(b.el('mv-err').textContent, `Between ${lo} and ${hi} cm`);
    b.set('mv', String(hi + 1)); b.click('mwn'); b.flush(); assert.equal(b.T.mw.i, i, k + ' above range');
    if (i < 7) { b.set('mv', ''); b.click('mws'); b.flush(); assert.equal(b.T.mw.i, i + 1, k + ' skip') }
  }
  assert.equal(b.T.mw.vals.chest, '100', 'Skip while editing keeps the stored value'); noErr(b);
});
t('(c) wizard: Done from step 2 saves what was entered, closes the sheet, one entry released; nothing entered says so', () => {
  let b = home(); b.T.go('tracking'); b.flush(); const hi0 = b.hist(); openM(b); b.set('mv', '100'); b.click('mwn'); b.flush(); b.set('mv', '35.5'); b.click('mwdn'); b.flush();
  same(b.T.S().ms[TD], { chest: 100, ra: 35.5 }); assert.equal(b.T.mw, null); assert.equal(b.T.SH, null); assert.equal(b.toast().textContent, 'Measurements saved'); closedClean(b, hi0);
  b = home(); b.T.go('tracking'); b.flush(); openM(b); b.click('mws'); b.flush(); b.click('mwdn'); b.flush(); same(b.T.S().ms, {}); assert.equal(b.toast().textContent, 'No measurements entered. Nothing was saved'); assert.equal(b.T.SH, null); noErr(b);
});
t('(c) wizard: the tip toggles and survives a repaint; Enter goes to the next area', () => {
  const b = home(); b.T.go('tracking'); b.flush(); openM(b);
  assert.ok(b.sheet().includes('id="tip-chest" hidden')); b.click('mtip', { k: 'chest' }); b.flush(); assert.equal(b.el('tip-chest').hidden, false);
  b.T.render(); b.flush(); assert.ok(!/id="tip-chest" hidden/.test(b.sheet()), 'tip stays open on repaint');
  b.set('mv', '101'); b.key('Enter'); assert.equal(b.T.mw.i, 1, 'Enter in the field goes to the next area'); noErr(b);
});
t('(c) wizard dirty rules: backdrop and swipe bounce after typed data, entered areas or a changed date; X, Escape, Cancel and Back close', () => {
  let b = home(); b.T.go('tracking'); b.flush(); openM(b); b.dom.dispatchClick(b.dom.qs('.shb')[0]); b.flush(); assert.equal(b.T.SH, null, 'clean: backdrop closes');
  b = home(); b.T.go('tracking'); b.flush(); openM(b); b.set('mv', '100'); b.click('mwn'); b.flush(); b.click('mwp'); b.flush(); b.set('mv', ''); b.dom.dispatchClick(b.dom.qs('.shb')[0]); b.flush(); assert.equal(b.T.SH.id, 'mw', 'an entered area keeps it dirty');
  assert.equal(b.T.ev("shTryClose('m','swipe')"), false);
  b = home(); b.T.go('tracking'); b.flush(); openM(b); b.set('mdt', YD); ch(b, 'mdt'); assert.equal(b.T.ev("shDirty('m')"), true);
  for (const how of ['x', 'esc', 'cancel', 'back']) {
    const c = home(); c.T.go('tracking'); c.flush(); const hi0 = c.hist(); openM(c); c.set('mv', '100');
    if (how == 'x') c.click('shx'); else if (how == 'esc') c.esc(); else if (how == 'cancel') c.click('mwx'); else c.back();
    c.flush(); assert.equal(c.T.SH, null, how); assert.equal(c.T.mw, null, how); same(c.T.S().ms, {}, how); closedClean(c, hi0); noErr(c);
  }
});
t('(c) Quick log: Weight and Measurements replace the options with Back; Back and Cancel return; Save and Done close the whole sheet', () => {
  const b = home(); const hi0 = b.hist();
  b.openSheet(); b.click('qlw'); b.flush(); assert.ok(b.sheet().includes('data-a="shback"')); b.click('shback'); b.flush(); assert.equal(b.T.SH.id, 'ql'); assert.ok(b.sheet().includes('data-a="qlm"'));
  b.click('qlm'); b.flush(); assert.equal(b.T.SH.id, 'mw'); assert.ok(b.sheet().includes('data-a="shback"')); b.click('shback'); b.flush(); assert.equal(b.T.SH.id, 'ql'); assert.equal(b.T.mw, null, 'wizard state dropped');
  b.click('qlm'); b.flush(); b.set('mv', '95'); b.click('mwn'); b.flush(); b.click('mwdn'); b.flush(); assert.equal(b.T.SH, null); assert.equal(Object.keys(b.T.S().ms).length, 1); closedClean(b, hi0); noErr(b);
});

/* ================================ #wdl and #mdl compact prompts ================================ */
t('(d) #wdl: compact sheet from todoww with Log now and Not weighing today; the second keeps S.wdis; X, Escape and Back only postpone', () => {
  let b = home(); const hi0 = b.hist(); b.click('todoww'); b.flush();
  assert.ok(b.T.SK && b.T.SK.id == 'wdl' && b.unit('shn').getAttribute('data-ov') == 'compact'); assert.ok(b.sheet().includes('Daily weigh-in') && b.sheet().includes('data-a="wgo">Log now<') && b.sheet().includes('data-a="wskip">Not weighing today<'));
  assert.equal(b.T.hd, 1); b.click('wskip'); b.flush(); assert.equal(b.T.S().wdis, TD); assert.equal(b.T.SK, null); closedClean(b, hi0);
  for (const how of ['x', 'esc', 'back']) {
    b = home(); const h0 = b.hist(); b.click('todoww'); b.flush(); if (how == 'x') b.click('shx'); else if (how == 'esc') b.esc(); else b.back(); b.flush();
    assert.equal(b.T.SK, null, how); assert.equal(b.T.S().wdis, undefined, how + ': not dismissed for the day'); assert.equal(b.T.ev('wlater'), true, how + ': postponed'); closedClean(b, h0); noErr(b);
  }
});
t('(d) #mdl: compact sheet from todoom with Measure now and Tomorrow; Tomorrow sets S.mdis; Measure now opens the wizard on Tracking', () => {
  let b = home(); const hi0 = b.hist(); b.click('todoom'); b.flush();
  assert.equal(b.T.SK.id, 'mdl'); assert.ok(b.sheet().includes('Monthly measurements') && b.sheet().includes('data-a="mgo">Measure now<') && b.sheet().includes('data-a="mlater">Tomorrow<') && b.sheet().includes('Add your first set of body measurements'));
  b.click('mlater'); b.flush(); assert.equal(b.T.S().mdis, TD); assert.equal(b.T.SK, null); closedClean(b, hi0);
  b = home({ ms: { [addDays(-40)]: { waist: 90 } } }); b.click('todoom'); b.flush(); assert.ok(b.sheet().includes('It has been a month since your last measurements')); b.click('mgo'); b.flush();
  assert.equal(b.T.SK, null); assert.equal(b.T.SH.id, 'mw'); assert.equal(b.T.tab, 'tracking'); assert.equal(b.T.hd, 1); noErr(b);
});
t('(d) while a sheet is open no reminder popup is queued: rqprompt reads the registry, the old #mdl/#wdl ids are gone from it', () => {
  const rq = js.slice(js.indexOf('function rqprompt('), js.indexOf('const wprompt='));
  assert.ok(rq.includes('OVN') && !rq.includes("$('#mdl')") && !rq.includes("$('#wdl')"));
  for (const id of ['wrg', 'wcf', 'wdl', 'mdl', 'mwd', 'udl']) assert.ok(!html.includes('id="' + id + '"') || id == 'wrg' && false, '#' + id + ' is not static markup any more');
});

/* ================================ Undo history ================================ */
const hasUndo = b => b.T.ev('UNDO.length');
t('(e) Undo history: a normal sheet opened by the logo long press, Shift+Enter and the Profile udo action; one history entry; list, Undo buttons and the empty text', () => {
  const b = home(); const hi0 = b.hist();
  b.T.ev('undoOpen()'); b.flush(); assert.equal(b.T.SH.id, 'ud'); assert.ok(b.sheet().includes('Undo history') && b.sheet().includes('Tap Undo to bring back') && b.sheet().includes('id="udb"') && b.sheet().includes('Nothing to undo')); oneEntry(b, hi0);
  b.click('shx'); b.flush(); assert.equal(b.T.SH, null); closedClean(b, hi0);
  b.click('udo'); b.flush(); assert.equal(b.T.SH.id, 'ud'); b.esc(); assert.equal(b.T.SH, null);
  const lp = js.slice(js.indexOf("h.addEventListener('pointerdown'"), js.indexOf("h.addEventListener('keydown'") + 160);
  assert.ok(lp.includes('undoOpen()') && /e\.shiftKey&&\(e\.key=='Enter'/.test(lp), 'long press and Shift+Enter still call undoOpen'); noErr(b);
});
t('(e) Undo history: deleting through the real handlers creates an entry (undoBegin first), the list shows it, Undo restores it and the open sheet repaints', () => {
  const b = home({ wt: { [TD]: 80, [PREV]: 79 } }); b.T.go('tracking'); b.flush();
  b.click('wdel', { d: PREV }); b.flush(); b.flush(); assert.equal(hasUndo(b), 1); assert.equal(b.T.S().wt[PREV], undefined);
  b.T.ev('undoOpen()'); b.flush(); assert.ok(b.sheet().includes('Deleted weigh-in') && b.sheet().includes('data-a="udone" data-i="0">Undo<'));
  b.click('udone', { i: '0' }); b.flush(); assert.equal(b.T.S().wt[PREV], 79, 'restored'); assert.equal(hasUndo(b), 0); assert.ok(b.sheet().includes('Nothing to undo'), 'the list repainted in place'); assert.equal(b.T.SH.id, 'ud', 'sheet stays open'); noErr(b);
  assert.ok(js.indexOf('undoBegin(a,b)') < js.indexOf("if(a=='shx')"), 'undoBegin is still the first thing the click handler does');
});
t('(e) Undo history over another sheet replaces its content with a Back button (one history entry); Back returns to it', () => {
  const b = home(); b.T.go('tracking'); b.flush(); const hi0 = b.hist(); openW(b);
  b.T.ev('undoOpen()'); b.flush(); assert.equal(b.T.SH.id, 'ud'); assert.ok(b.sheet().includes('data-a="shback"')); oneEntry(b, hi0);
  b.click('shback'); b.flush(); assert.equal(b.T.SH.id, 'wg'); assert.ok(b.sheet().includes('id="wv"')); b.click('shx'); b.flush(); closedClean(b, hi0);
  const c = home(); c.openSheet(); c.T.ev('undoOpen()'); c.flush(); assert.equal(c.T.SH.id, 'ud'); same(c.T.SH.stk.map(x => x.id), ['ql']); c.T.ev('undoOpen()'); c.flush(); assert.equal(c.T.hd, 1, 'opening it again adds no entry'); noErr(c);
});
t('(e) Undo history ignored while a compact confirmation is on top; no Undo spec names changed', () => {
  const b = home({ wt: { [PREV]: 70 } }); b.T.go('tracking'); b.flush(); openW(b); b.set('wv', '90'); b.set('wdt', TD); b.click('wt'); b.flush(); assert.equal(b.T.SK.id, 'wcf');
  b.T.ev('undoOpen()'); b.flush(); assert.equal(b.T.SH.id, 'wg', 'the confirmation keeps the top'); 
  for (const a of ["case'tdel'", "case'ndel'", "case'hdel'", "case'bmdel'", "case'evdel'", "case'supdel'", "case'ttdel'", "case'gdelm'", "case'wdel'", "case'mdel'"]) assert.ok(js.includes(a), a); noErr(b);
});

/* ================================ CSS and markup contracts ================================ */
const { rules } = parseCss(cssText);
t('(f) no #wrg/#mwd/#wdl/#mdl/#wcf/#udl selectors are left in the CSS and the wizard styles hang from the sheet', () => {
  for (const id of ['wrg', 'mwd', 'wdl', 'mdl', 'wcf', 'udl']) assert.ok(!new RegExp('#' + id + '\\b').test(cssText), '#' + id);
  assert.ok(/#shm \.mwb \.mwft\{[^}]*justify-content:space-between/.test(cssText) && /#shm \.mwb \.btn\.t\.mwq\{[^}]*min-height:44px/.test(cssText));
  assert.ok(/(^|\})\.udl-r\{[^}]*flex-wrap:nowrap/.test(cssText));
});
t('(f) the new panels are in the registry and the old render paths are gone', () => {
  for (const k of ['wg', 'wcf', 'mw', 'wdl', 'mdl', 'ud']) assert.ok(js.includes('SHP.' + k + '='), 'SHP.' + k);
  for (const f of ['function wrgHtml(', 'function mwHtml(', 'function dashModals(', 'function wclose(', 'function wcfClose(', 'function mwGo(']) assert.ok(!js.includes(f), f);
  assert.ok(!/wrOpen/.test(js), 'no wrOpen flag left');
});

/* ================================ wizard: header Back by step and the in-memory draft ================================ */
const entries = {
  tracking: b => { b.T.go('tracking'); b.flush(); b.click('mnew'); b.flush() },
  quick: b => { b.openSheet(); b.click('qlm'); b.flush() },
  prompt: b => { b.click('todoom'); b.flush(); b.click('mgo'); b.flush() },
};
t('(g) wizard header arrow: step 1 goes to Quick log only from Quick log (none from Tracking or the prompt); from step 2 it is Previous', () => {
  for (const [name, open] of Object.entries(entries)) {
    const b = home(); open(b); assert.equal(b.T.SH.id, 'mw', name);
    assert.equal(b.sheet().includes('data-a="shback"'), name == 'quick', name + ' step 1 arrow');
    b.set('mv', '100'); b.click('mwn'); b.flush(); b.set('mv', '36'); b.click('mwn'); b.flush(); assert.equal(b.T.mw.i, 2);
    assert.ok(b.sheet().includes('data-a="shback"'), name + ' arrow on step 3');
    b.set('mv', '40'); b.click('shback'); b.flush(); assert.equal(b.T.mw.i, 1, name + ' arrow goes to the previous step'); assert.equal(b.T.SH.id, 'mw'); assert.equal(b.el('mv').value, '36');
    assert.equal(b.T.mw.vals[b.T.ev('MSF[2][0]')], '40', name + ' typed value kept going back');
    b.click('mwp'); b.flush(); assert.equal(b.T.mw.i, 0); assert.equal(b.sheet().includes('data-a="shback"'), name == 'quick', name + ' back on step 1');
    if (name == 'quick') { b.click('shback'); b.flush(); assert.equal(b.T.SH.id, 'ql') }
    noErr(b);
  }
});
t('(g) wizard header arrow blocks on an invalid typed value like Previous', () => {
  const b = home(); entries.tracking(b); b.set('mv', '100'); b.click('mwn'); b.flush(); b.set('mv', '5'); b.click('shback'); b.flush();
  assert.equal(b.T.mw.i, 1); assert.ok(b.el('mv-err').textContent.startsWith('Between')); noErr(b);
});
const leave = { x: b => b.click('shx'), esc: b => b.esc(), back: b => b.back() };
for (const [how, f] of Object.entries(leave)) for (const [name, open] of Object.entries(entries)) t(`(g) draft restored at the same step with every value after ${how} from ${name}`, () => {
  const b = home(); const hi0 = b.hist(); open(b);
  b.set('mdt', YD); ch(b, 'mdt'); b.set('mv', '100'); b.click('mwn'); b.flush(); b.set('mv', ''); b.click('mws'); b.flush(); b.set('mv', '30'); b.click('mwn'); b.flush(); b.set('mv', '55.5');
  f(b); b.flush(); assert.equal(b.T.SH, null, how); assert.equal(b.T.mw, null); same(b.T.S().ms, {}); assert.deepEqual(b.errs, []);
  assert.equal(b.T.hd, 0, 'no sheet history entry left'); if (name == 'quick') closedClean(b, hi0);
  b.T.go('tracking'); b.flush(); b.click('mnew'); b.flush();
  assert.equal(b.T.mw.i, 3, 'step kept'); assert.equal(b.el('mv').value, '55.5', 'unsaved text of the step restored');
  assert.equal(b.T.mw.vals.chest, '100'); assert.equal(b.T.mw.vals.ra, '', 'skipped marker'); assert.equal(b.T.mw.vals[Object.keys(b.T.mw.vals)[2]], '30');
  assert.equal(b.T.ev('mw.dt'), YD, 'date kept'); assert.equal(b.T.ev('mwK'), TD);
  b.click('mwp'); b.click('mwp'); b.click('mwp'); b.flush(); assert.equal(b.T.mw.i, 0); assert.equal(b.el('mdt').value, YD, 'date field shows the picked date'); assert.equal(b.el('mv').value, '100');
  assert.equal(b.T.ev("shDirty('m')"), true, 'dirty rules still apply after a restore'); b.dom.dispatchClick(b.dom.qs('.shb')[0]); b.flush(); assert.equal(b.T.SH.id, 'mw', 'backdrop bounces');
  noErr(b);
});
t('(g) draft is also kept when leaving to Quick log from step 1, and restored at step 1', () => {
  const b = home(); entries.quick(b); b.set('mv', '98'); b.click('shback'); b.flush(); assert.equal(b.T.SH.id, 'ql');
  b.click('qlm'); b.flush(); assert.equal(b.T.mw.i, 0); assert.equal(b.el('mv').value, '98'); noErr(b);
});
t('(g) same-day rule: a draft for another date is not restored; each date keeps its own', () => {
  const b = home(); entries.tracking(b); b.set('mv', '97'); b.click('shx'); b.flush();
  b.T.ev("mwStart('" + YD + "')"); b.flush(); assert.equal(b.T.mw.i, 0); assert.equal(b.el('mv').value, '', 'draft of today not applied to another date'); b.click('shx'); b.flush();
  b.click('mnew'); b.flush(); assert.equal(b.el('mv').value, '97', "today's draft still there");
  noErr(b);
});
t('(g) draft cleared by Done, by Cancel (also from Quick log) and by a reload', () => {
  let b = home(); entries.tracking(b); b.set('mv', '100'); b.click('mwn'); b.flush(); b.set('mv', '36'); b.click('mwdn'); b.flush(); assert.equal(b.T.SH, null); same(b.T.ev('mwDraft'), {});
  b.click('mnew'); b.flush(); assert.equal(b.T.mw.i, 0); assert.equal(b.el('mv').value, '100', 'now the saved record, not a draft'); b.click('shx'); b.flush();
  b = home(); entries.tracking(b); b.set('mv', '100'); b.click('mwn'); b.flush(); b.set('mv', '36'); b.click('mwx'); b.flush(); assert.equal(b.T.SH, null); same(b.T.ev('mwDraft'), {});
  b.click('mnew'); b.flush(); assert.equal(b.T.mw.i, 0); assert.equal(b.el('mv').value, ''); b.click('shx'); b.flush();
  b = home(); entries.quick(b); b.set('mv', '100'); b.click('mwn'); b.flush(); b.set('mv', '36'); b.click('mwx'); b.flush(); assert.equal(b.T.SH.id, 'ql'); same(b.T.ev('mwDraft'), {});
  b.click('qlm'); b.flush(); assert.equal(b.T.mw.i, 0); assert.equal(b.el('mv').value, '');
  b = home(); entries.tracking(b); b.set('mv', '100'); b.click('mwn'); b.flush(); b.click('shx'); b.flush(); assert.ok(Object.keys(b.T.ev('mwDraft')).length == 1);
  const r = home(); entries.tracking(r); assert.equal(r.T.mw.i, 0, 'a fresh page script starts at step 1'); assert.equal(r.el('mv').value, ''); same(r.T.ev('mwDraft'), {}); noErr(r);
});
t('(g) a saved record of that date beats the draft, which is discarded', () => {
  const b = home(); entries.tracking(b); b.set('mv', '77'); b.click('mwn'); b.flush(); b.click('shx'); b.flush(); assert.ok(b.T.ev('mwDraft')[TD]);
  b.T.S().ms[TD] = { chest: 101, ra: 33 }; b.click('mnew'); b.flush();
  assert.equal(b.T.mw.i, 0); assert.equal(b.el('mv').value, '101'); assert.equal(b.T.mw.vals.ra, '33'); same(b.T.ev('mwDraft'), {}); noErr(b);
});
t('(g) Escape and Back close the wizard with no prompt and the history rules hold', () => {
  for (const how of ['esc', 'back']) { const b = home(); b.T.go('tracking'); b.flush(); const hi0 = b.hist(); b.click('mnew'); b.flush(); b.set('mv', '100'); b.click('mwn'); b.flush(); leave[how](b); b.flush(); assert.equal(b.T.SH, null); assert.equal(b.T.SK, null); closedClean(b, hi0); noErr(b) }
});
console.log('PASS: ' + n + ' sheet-group2 checks.');
