/* Dev-only test (forma-v196, bottom sheet group 1): the reusable bottom sheet component (#shroot), its registry (data-ov), the z-index scale, Quick log, the Water / Steps /
   Creatine views that moved out of the old #sov drawer (Sleep and Supplements followed in group 2, which removed the drawer), and the compact steps prompt (the old #stdl).
   The REAL index.html script runs in a vm (tools/sheet-harness.mjs). The sheet is a real element tree (tools/sheet-dom.mjs): clicks bubble through the dd widget and the
   document listeners, Back is a real popstate, Escape and Tab are real keydown events, drags are pointer events with a fake clock (timeStamp), the keyboard is a
   visualViewport resize, and prefers-reduced-motion is a switch. The global rule that hid every <select> (select{display:none}) is modelled: a select without its dd widget
   would be invisible, so the tests require the widget right after mount and right after every redraw.
   Part 2 resolves the CSS that WINS (specificity and source order, min-width media) for the sheet pieces on a 390 px phone and a 1280 px desktop.
   What this cannot show: real layout, touch gestures on a device, iOS focus and scroll behaviour, the real keyboard. Those are listed in the task findings.
   Run: node tools/bottom-sheet.test.mjs */
import fs from 'node:fs';
import { parseCss } from './css-cascade-report.mjs';
import { assert, boot, base, home, same, noErr, oneEntry, closedClean, html, js, staticHtml, cssText, TD } from './sheet-harness.mjs';
let n = 0;
const t = (name, f) => { try { f() } catch (e) { e.message = name + ': ' + e.message; throw e } n++; console.log('ok - ' + name) };
const $ = (b, sel) => b.dom.qs(sel)[0] || null;
const $$ = (b, sel) => b.dom.qs(sel);
const fn = name => { const i = js.indexOf('function ' + name + '('); assert.ok(i >= 0, name); return js.slice(i, js.indexOf('\nfunction ', i + 10)) };
const homeR = (extra, lang) => { const b = boot(base(extra), lang, { reduced: true }); b.T.goSection('health'); b.T.go('today'); b.flush(); assert.deepEqual(b.errs, [], 'boot errors'); return b };
const openWater = b => { b.click('sov', { v: 'water' }); b.flush() }, openSteps = b => { b.click('sov', { v: 'steps' }); b.flush() };
const backdrop = b => $(b, '.shb');
const rect = (el, r) => { el._rect = Object.assign({ top: 0, left: 0, width: 0, height: 0 }, r) };

/* ================================ registry, root, scale (code contracts) ================================ */
t('(a) one root in the DOM and one registry attribute: lockSync, histOpen, popstate, rqprompt and the Escape/Tab handlers all read OVN', () => {
  assert.equal((html.match(/id="shroot"/g) || []).length, 1, 'a single #shroot');
  assert.ok(staticHtml.indexOf('id="shroot"') > staticHtml.indexOf('id="wmroot"'), 'after the other roots');
  assert.ok(js.includes("var OVN='[data-ov]'"));
  assert.equal((js.match(/data-ov="/g) || []).length, 1, 'data-ov is written in one place (shUnit)');
  for (const f of ['lockSync', 'histOpen', 'rqprompt']) assert.ok(/OVN/.test(fn(f)), f + ' reads the registry');
  assert.ok(/if\(shPop\(\)\)return;/.test(js.slice(js.indexOf("window.addEventListener('popstate'"), js.indexOf("window.addEventListener('popstate'") + 600)), 'popstate hands Back to the sheet first');
  assert.ok(js.indexOf("document.addEventListener('keydown',function(e){if(e.key=='Tab')") < js.indexOf('const closeDD='), 'the sheet Escape handler runs before the dd handler, so an open dd menu closes first');
  assert.ok(!/function qlHtml|function qlMount|qlSeen|\bqlo\b=|\bqls\b=/.test(js.replace(/data-a="qlo"|'qlo'/g, '')), 'no Quick log state left outside the sheet');
});
t('(a) the old overlays are still on their hand-written lists (kept working, removed in group 6)', () => {
  /* forma-v196 (group 2): #wrg, #mwd, #wcf, #wdl, #mdl and #udl left both lists (they are sheets); #rsdl, #sdl... and every other old dialog are still there */
  assert.ok(fn('lockSync').includes('#logroot .glgm') && fn('lockSync').includes('#rsdl:not([hidden])'), 'lockSync'); assert.ok(fn('histOpen').includes('#logroot .glgm') && fn('histOpen').includes('.mdl:not([hidden])'), 'histOpen');
  for (const id of ['wrg', 'mwd', 'wcf', 'wdl', 'udl']) assert.ok(!fn('lockSync').includes('#' + id + ':not'), id + ' is not on the lockSync list any more');
  assert.ok(js.includes("[data-a=logx]") && js.includes('#wmroot [data-a=wmx]'), 'Escape list of the roots');
});
t('(b) z-index scale: one list of tokens in :root, strictly increasing in the documented order, every overlay layer takes its value from it', () => {
  const sc = Object.fromEntries([...cssText.matchAll(/--z-([\w-]+):(\d+)/g)].map(m => [m[1], +m[2]]));
  const order = ['glgm', 'rt', 'por', 'rtm', 'rtm-top', 'sheet-bd', 'sheet', 'mdl', 'compact-bd', 'compact', 'toast'];
  assert.deepEqual(Object.keys(sc), order);
  for (let i = 1; i < order.length; i++) assert.ok(sc[order[i]] > sc[order[i - 1]], order[i] + ' above ' + order[i - 1]);
  const uses = [...cssText.matchAll(/z-index:var\(--z-([\w-]+)\)/g)].map(m => m[1]);
  for (const k of order) assert.ok(uses.includes(k), 'token --z-' + k + ' is used');
  /* the old literal layers are gone: no overlay selector keeps a number */
  for (const sel of ['.glgm{', '.mdl{', '.rtm{', '#restroot .rtm{', '.por{', '#toast{', '#rlsug{']) { const i = cssText.indexOf(sel); assert.ok(i >= 0, sel); const body = cssText.slice(i, cssText.indexOf('}', i)); assert.ok(!/z-index:\d/.test(body), sel + ' still has a literal z-index'); }
  assert.ok(sc.mdl > sc.glgm && sc.mdl > sc['rtm-top'], '.mdl (so #cfm, #wcf, #udl) is above every .glgm overlay and the rest timer: the #cfm-behind-Log-workout bug (it was 70 against 200)');
  assert.ok(sc.compact > sc.sheet && sc.compact > sc.mdl && sc.compact > sc['rtm-top'], 'a compact confirmation is above every sheet, .glgm overlay and .mdl modal');
  assert.ok(sc.toast > sc.compact, 'the toast is above everything');
  assert.ok(/<div class="mdl" id="cfm"/.test(staticHtml), '#cfm is a .mdl');
});

/* ================================ open, replace, Back, history ================================ */
t('(c) one sheet at a time: opening another panel replaces the content, shows Back, still ONE history entry; Back button returns, system Back closes it all', () => {
  const b = home(); const hi0 = b.hist();
  b.openSheet(); oneEntry(b, hi0);
  b.T.ev("shOpen('hab',{view:'water'})"); b.flush();
  assert.equal($$(b, '[data-ov]').length, 1, 'still one layer'); assert.equal(b.T.SH.id, 'hab'); assert.equal(b.T.SH.stk.length, 1);
  assert.ok(b.sheet().includes('data-a="wp"') && !b.sheet().includes('data-a="qlw"'), 'content replaced');
  assert.ok($(b, '.shbk'), 'Back button'); oneEntry(b, hi0);
  b.clickEl($(b, '.shbk')); assert.equal(b.T.SH.id, 'ql'); assert.ok(b.sheet().includes('data-a="qlw"') && !$(b, '.shbk')); oneEntry(b, hi0);
  b.T.ev("shOpen('hab',{view:'steps'})"); b.back();
  assert.equal(b.T.SH, null); assert.equal(b.sheet(), ''); closedClean(b, hi0); assert.equal(b.T.sec, 'health', 'Back never leaves the app'); noErr(b);
});
t('(c) the scroll lock follows the sheet: on while open or replaced, off after every kind of close', () => {
  for (const how of ['x', 'esc', 'back', 'backdrop']) {
    const b = home(); b.openSheet(); assert.ok(b.htmlCls.has('glgo'));
    b.T.ev("shOpen('hab',{view:'water'})"); assert.ok(b.htmlCls.has('glgo'), 'still locked after a replace');
    if (how == 'x') b.click('shx'); else if (how == 'esc') b.esc(); else if (how == 'back') b.back(); else b.clickEl(backdrop(b));
    b.flush(); assert.ok(!b.htmlCls.has('glgo'), how); assert.equal(b.T.hd, 0, how);
  }
});
t('(c) reminders wait while a sheet is open (rqprompt is blocked by the registry)', () => {
  const b = home(); b.openSheet();
  assert.ok(b.T.ev("!!document.querySelector(OVN)")); noErr(b);
  assert.ok(/!!document\.querySelector\(OVN\)/.test(fn('rqprompt')));
});

/* ================================ dirty form, destructive, compact on top ================================ */
t('(d) typed, unsaved data: backdrop tap and swipe do NOT close, the sheet bounces; Escape, X, Cancel-style close and system Back do', () => {
  const b = home(); const hi0 = b.hist(); openSteps(b);
  assert.equal(b.T.SH.id, 'hab'); const stv = b.dom.byId('stv'); assert.ok(stv);
  assert.equal(b.T.ev('shDirty("m")'), false, 'a pristine form is not dirty');
  stv.value = '4321'; assert.equal(b.T.ev('shDirty("m")'), true);
  b.dom.dispatchClick(backdrop(b)); assert.ok(b.T.SH, 'backdrop tap'); assert.ok($(b, '#shs').classList.contains('shbn'), 'bounce'); b.flush(); assert.ok(!$(b, '#shs').classList.contains('shbn'), 'bounce class is removed afterwards');
  rect($(b, '#shs'), { height: 400, width: 400 }); b.ptr('pointerdown', $(b, '.shg'), 100, 0); b.ptr('pointermove', $(b, '.shg'), 300, 100); b.ptr('pointerup', $(b, '.shg'), 300, 120);
  assert.ok(b.T.SH, 'a long swipe is refused too'); assert.equal($(b, '#shs').style.transform, '', 'and the sheet springs back');
  oneEntry(b, hi0);
  b.click('shx'); b.flush(); assert.equal(b.T.SH, null, 'X closes'); closedClean(b, hi0);
  openSteps(b); b.dom.byId('stv').value = '9'; b.esc(); assert.equal(b.T.SH, null, 'Escape with typed data closes exactly like the X'); closedClean(b, hi0);
  openSteps(b); b.dom.byId('stv').value = '9'; b.back(); assert.equal(b.T.SH, null, 'system Back closes'); noErr(b);
});
t('(d) saved data is not dirty: after Save the same sheet closes on a backdrop tap', () => {
  const b = home(); openSteps(b); b.dom.byId('stv').value = '5000'; b.click('stset'); b.flush();
  assert.equal(b.T.S().stp[TD], 5000); assert.equal(b.T.ev('shDirty("m")'), false);
  b.clickEl(backdrop(b)); b.flush(); assert.equal(b.T.SH, null); noErr(b);
});
t('(d) dirty-check API: a panel supplies a function; the default is not dirty', () => {
  const b = home(); b.openSheet(); assert.equal(b.T.ev('shDirty("m")'), false, 'Quick log has no form');
  b.T.ev("SHP.t1={dirty:()=>window.__d,render:()=>({title:'T',body:'<input id=\"tin\">'})};shOpen('t1')"); b.flush();
  b.T.ev('window.__d=true'); b.clickEl(backdrop(b)); assert.equal(b.T.SH && b.T.SH.id, 't1', 'a dirty panel refuses the backdrop');
  b.T.ev('window.__d=false'); b.clickEl(backdrop(b)); b.flush(); assert.equal(b.T.SH, null); noErr(b);
});
const DEL = "SHP.tdel={compact:true,destructive:true,render:()=>({title:'Delete it?',body:'<p>This cannot be undone.</p>',foot:[{a:'tdelyes',label:'Delete',danger:true},{a:'shx',label:'Cancel',cls:'t'},{a:'x3',label:'Three'},{a:'x4',label:'Four'}]})};";
t('(d) compact confirmation on top of a sheet: its own layer, 2 history entries, up to 3 buttons, destructive style, the backdrop never closes it, Escape and Back close only it', () => {
  const b = home(); const hi0 = b.hist(); b.openSheet(); b.T.ev(DEL + "shOpen('tdel')"); b.flush();
  assert.ok(b.T.SH && b.T.SK); assert.equal($$(b, '[data-ov]').length, 2); assert.equal(b.T.hd, 2); assert.equal(b.hist(), hi0 + 2);
  assert.equal($$(b, '#shkf .btn').length, 3, 'at most 3 buttons');
  assert.ok($(b, '#shkf .btn.shd') && $(b, '#shkf .btn.shd').getAttribute('data-a') == 'tdelyes', 'destructive action uses the danger style');
  assert.ok(!$(b, '#shn .shg'), 'no drag handle on the compact variant'); assert.ok($(b, '#shn #shkt'), 'its own title id');
  assert.equal(b.focused(), 'shkt', 'focus goes to the compact title');
  for (const k of ['sheet', 'compact']) assert.ok($(b, '[data-ov="' + k + '"]'));
  const bds = $$(b, '.shb'); assert.equal(bds.length, 2);
  b.dom.dispatchClick(bds[1]); assert.ok(b.T.SK, 'a destructive confirmation never closes on the backdrop'); assert.ok($(b, '#shks').classList.contains('shbn')); b.flush();
  const ptr = $(b, '#shn .shh'); b.ptr('pointerdown', ptr, 10, 0); b.ptr('pointermove', ptr, 300, 50); b.ptr('pointerup', ptr, 300, 60); assert.ok(b.T.SK, 'no swipe on the compact variant');
  b.esc(); assert.equal(b.T.SK, null, 'Escape closes the confirmation'); assert.ok(b.T.SH, 'and leaves the sheet'); assert.equal(b.T.hd, 1);
  b.T.ev("shOpen('tdel')"); b.flush(); b.back(); assert.equal(b.T.SK, null); assert.ok(b.T.SH, 'Back closes the confirmation first'); b.back(); assert.equal(b.T.SH, null); closedClean(b, hi0); noErr(b);
});
t('(d) compact confirmation alone (no sheet) also locks scroll, pushes one entry and closes with X', () => {
  const b = home(); const hi0 = b.hist(); b.T.ev(DEL + "shOpen('tdel')"); b.flush(); assert.ok(b.htmlCls.has('glgo')); oneEntry(b, hi0);
  b.click('shx'); b.flush(); assert.equal(b.T.SK, null); closedClean(b, hi0); noErr(b);
});

/* ================================ swipe down from the handle or the header ================================ */
t('(e) swipe: less than 25% and slow springs back; more than 25% closes; a fast flick closes; a drag that starts on the X button does nothing', () => {
  const b = home(); const hi0 = b.hist(); b.openSheet(); const s = () => $(b, '#shs'), h = () => $(b, '#shh');
  rect(s(), { height: 400, width: 400 });
  b.ptr('pointerdown', $(b, '.shg'), 100, 0); b.ptr('pointermove', $(b, '.shg'), 160, 100);
  assert.equal(s().style.transform, 'translateY(60px)', 'follows the finger'); assert.equal(s().style.transition, 'none');
  b.fire('pointerup', $(b, '.shg'), { clientY: 160, timeStamp: 400, pointerId: 1, button: 0 });
  assert.ok(b.T.SH, '60 of 400 px is 15%: stays'); assert.equal(s().style.transform, '', 'springs back'); assert.ok(/transform/.test(s().style.transition), 'with a transition'); b.flush(); assert.equal(s().style.transition, '', 'transition cleared afterwards');
  b.ptr('pointerdown', h(), 100, 1000); b.ptr('pointermove', h(), 150, 1100); b.ptr('pointerup', h(), 150, 1300);
  assert.ok(b.T.SH, '50 px in 300 ms is slow'); 
  b.ptr('pointerdown', $(b, '.shx'), 100, 2000); b.ptr('pointermove', $(b, '.shx'), 380, 2100); b.ptr('pointerup', $(b, '.shx'), 380, 2200);
  assert.ok(b.T.SH && s().style.transform === '', 'the X button is not a drag handle');
  b.ptr('pointerdown', h(), 100, 3000); b.ptr('pointermove', h(), 230, 3100); b.ptr('pointerup', h(), 230, 3200);
  assert.equal(b.T.SH, null, '130 of 400 px is 32%: closes'); closedClean(b, hi0);
  b.openSheet(); rect(s(), { height: 400, width: 400 });
  b.ptr('pointerdown', h(), 100, 5000); b.ptr('pointermove', h(), 150, 5030); b.ptr('pointerup', h(), 150, 5040);
  assert.equal(b.T.SH, null, '50 px in 40 ms is a flick: closes'); closedClean(b, hi0); noErr(b);
});
t('(e) pointercancel springs back; the backdrop dims with the drag; a second sheet starts clean', () => {
  const b = home(); b.openSheet(); const s = $(b, '#shs'); rect(s, { height: 400, width: 400 });
  b.ptr('pointerdown', $(b, '#shh'), 100, 0); b.ptr('pointermove', $(b, '#shh'), 300, 50);
  assert.equal(backdrop(b).style.opacity, '0.5', 'backdrop at half'); b.ptr('pointercancel', $(b, '#shh'), 300, 60);
  assert.ok(b.T.SH && s.style.transform === '' && backdrop(b).style.opacity === ''); noErr(b);
});

/* ================================ keyboard and visual viewport ================================ */
t('(f) keyboard: visualViewport resize updates --vvh and --vvt (the sheet frame follows), the focused field is scrolled into view, and open menus are re-placed', () => {
  const b = home(); openSteps(b);
  assert.ok(b.vvL.resize && b.vvL.resize.length >= 2 && b.vvL.scroll, 'listens to resize and scroll (vvSync and the sheet fit)');
  const stv = b.dom.byId('stv'); stv.focus(); assert.ok(stv.scrolled.length >= 1, 'focusing a field scrolls it into view'); const before = stv.scrolled.length;
  b.vvResize(380, 24);
  assert.equal(b.styleVars['--vvh'], '380px'); assert.equal(b.styleVars['--vvt'], '24px');
  assert.ok(stv.scrolled.length > before, 'the field is scrolled again when the keyboard opens'); same(stv.scrolled[stv.scrolled.length - 1], { block: 'nearest' });
  b.vvResize(800, 0); assert.equal(b.styleVars['--vvh'], '800px'); noErr(b);
});

/* ================================ dd() and the popups ================================ */
t('(g) hidden <select>s get their dd widget at mount AND after every redraw (select{display:none} is a global rule)', () => {
  assert.ok(/(^|\n)select\{display:none\}/.test(cssText), 'the global rule exists');
  const b = home(); openWater(b);
  const check = when => { const sel = $$(b, 'select'); assert.ok(sel.length >= 1, when + ': the water view has the Climate select'); for (const s of sel) { assert.equal(s.dataset.dd, '1', when + ': dd() ran'); const w = s.nextSibling; assert.ok(w && w.classList.contains('dd') && w.querySelector('.ddb') && w.querySelector('.ddl'), when + ': the widget follows the select') } };
  check('mount'); b.T.render(); check('after render()'); b.click('wry'); b.flush(); check('after a handler redraw'); b.T.ev("shGo('hab','steps');shGo('hab','water')"); check('after a view change'); noErr(b);
});
t('(g) a dd menu inside the sheet is drawn fixed, below the field when there is room and above it when the keyboard leaves none; never outside the visible area', () => {
  const b = home(); openWater(b);
  const w = $(b, '.shs .dd'), ddb = w.querySelector('.ddb'), ddl = w.querySelector('.ddl'); ddl.scrollHeight = 130;
  rect(ddb, { top: 300, left: 20, width: 200, height: 44 }); b.clickEl(ddb);
  assert.ok(w.classList.contains('open')); assert.equal(ddl.style.top, '350px'); assert.equal(ddl.style.left, '20px'); assert.ok(parseFloat(ddl.style.minWidth) >= 200);
  b.clickEl(ddb); assert.ok(!w.classList.contains('open'));
  b.vvResize(400, 0); rect(ddb, { top: 300, left: 20, width: 200, height: 44 }); b.clickEl(ddb);
  const top = parseFloat(ddl.style.top); assert.ok(top + 130 <= 300, 'keyboard open: the menu flips above the field (' + ddl.style.top + ')'); assert.ok(top >= 8);
  b.vvResize(800, 0); b.clickEl(ddb); rect(ddb, { top: 700, left: 20, width: 200, height: 44 }); b.clickEl(ddb);
  assert.ok(parseFloat(ddl.style.top) + 130 <= 700 + 1, 'near the bottom edge the menu opens upward'); noErr(b);
});
t('(g) the date popup (dpk) gets the same placement over the sheet', () => {
  const b = home(); b.openSheet();
  b.T.ev("SHP.t2={render:()=>({title:'Date',body:dpk('t2d','2026-01-05')})};shOpen('t2')"); b.flush();
  const dp = $(b, '.shs .dp'), btn = dp.querySelector('.ddb'), pl = dp.querySelector('.dpl'); pl.scrollHeight = 300;
  rect(btn, { top: 200, left: 20, width: 300, height: 44 }); dp.classList.add('open'); b.flush();
  assert.equal(pl.style.top, '250px'); assert.equal(pl.style.left, '20px'); assert.ok(parseFloat(pl.style.width) <= 364);
  rect(btn, { top: 200, left: 90, width: 300, height: 44 }); dp.classList.remove('open'); dp.classList.add('open'); b.flush(); assert.equal(pl.style.left, '28px', 'clamped so the 364 px popup stays inside a 400 px screen');
  b.esc(); assert.ok(!dp.classList.contains('open'), 'Escape closes the popup first'); assert.ok(b.T.SH, 'and the sheet stays'); noErr(b);
});
t('(g) Escape with a dd menu open closes only the menu; a tap on the backdrop with a menu open also only closes the menu', () => {
  const b = home(); openWater(b); const w = $(b, '.shs .dd'), ddb = w.querySelector('.ddb'); rect(ddb, { top: 300, width: 200, height: 44 });
  b.clickEl(ddb); assert.ok(w.classList.contains('open')); b.esc(); assert.ok(!w.classList.contains('open')); assert.ok(b.T.SH);
  b.clickEl(ddb); b.clickEl(backdrop(b)); assert.ok(b.T.SH, 'first tap closes the menu only'); assert.ok(!w.classList.contains('open'));
  b.esc(); b.flush(); assert.equal(b.T.SH, null, 'then Escape closes the sheet'); noErr(b);
});

/* ================================ focus ================================ */
t('(h) focus: title on open, Tab and Shift+Tab wrap inside the sheet, focus pulled back from outside, returned to the opener on close', () => {
  const b = home(); b.dom.parse(b.dom.body, '<button id="opw" data-a="sov" data-v="water">Water</button><button id="outside">x</button>');
  b.clickEl(b.dom.byId('opw')); assert.equal(b.focused(), 'sht', 'title focused');
  const f = [...$$(b, '#shs button,#shs input,#shs textarea,#shs a[href]')].filter(x => !x.closest('[hidden]'));
  const first = f[0], last = f[f.length - 1];
  last.focus(); const ev = b.key('Tab'); assert.ok(ev.defaultPrevented); assert.equal(b.dom.active, first, 'Tab on the last element goes to the first');
  const ev2 = b.key('Tab', { shiftKey: true }); assert.ok(ev2.defaultPrevented); assert.equal(b.dom.active, last, 'Shift+Tab on the first goes to the last');
  $(b, '#sht').focus(); b.key('Tab', { shiftKey: true }); assert.equal(b.dom.active, last, 'Shift+Tab from the title also wraps');
  b.dom.byId('outside').focus(); assert.equal(b.focused(), 'sht', 'focus moved outside the sheet comes back');
  b.click('shx'); b.flush(); assert.equal(b.focused(), 'opw', 'closing returns focus to the button that opened it'); noErr(b);
});
t('(h) with a compact confirmation on top the focus trap and the guard use the compact layer; closing it returns focus into the sheet', () => {
  const b = home(); b.openSheet(); b.T.ev(DEL + "shOpen('tdel')"); b.flush();
  const f = $$(b, '#shks button'); f[f.length - 1].focus(); b.key('Tab'); assert.equal(b.dom.active, f[0]);
  $(b, '#sht').focus(); assert.equal(b.focused(), 'shkt', 'the sheet below cannot take focus'); noErr(b);
});
t('(h) a close that hands over to another surface (Weight, Nap, Measurements) does not steal focus back to the opener', () => {
  const b = home(); b.dom.parse(b.dom.body, '<button id="opq" data-a="qlo">+</button>'); b.clickEl(b.dom.byId('opq')); assert.ok(b.T.SH);
  b.click('qlw'); b.flush(); assert.equal(b.focused(), 'wv'); noErr(b);
});

/* ================================ reduced motion ================================ */
t('(i) prefers-reduced-motion: no exit wait (the layer is gone at once) and no bounce class; the CSS removes the entry and exit animations', () => {
  const b = homeR(); b.openSheet(); b.click('shx'); assert.equal($(b, '#shm'), null, 'removed immediately, no timer needed'); b.flush();
  const c = homeR(); openSteps(c); c.dom.byId('stv').value = '7'; c.clickEl(backdrop(c)); assert.ok(c.T.SH); assert.ok(!$(c, '#shs').classList.contains('shbn'), 'no bounce animation');
  const rm = cssText.slice(cssText.lastIndexOf('@media(prefers-reduced-motion:reduce)'));
  assert.ok(/\.shin \.shs,\.shin \.shb,\.shout \.shs,\.shout \.shb,\.shs\.shbn\{animation:none!important\}/.test(rm), 'reduced-motion block turns the sheet animations off');
  noErr(b); noErr(c);
});
t('(i) with motion allowed the layer stays for the exit animation and is removed afterwards; no exit animation leaves the registry set', () => {
  const b = home(); b.openSheet(); b.click('shx');
  const u = $(b, '#shm'); assert.ok(u && u.classList.contains('shout') && !u.hasAttribute('data-ov'), 'leaving: animating, but already out of the registry (no scroll lock, no history)');
  assert.ok(!b.htmlCls.has('glgo')); b.flush(); assert.equal($(b, '#shm'), null);
  b.openSheet(); assert.ok($(b, '#shm') && $(b, '#shm').hasAttribute('data-ov'), 'reopening while the old copy was leaving gives a fresh layer'); noErr(b);
});

/* ================================ redraw keeps what you typed ================================ */
t('(j) a redraw keeps typed values, scroll position, focus and caret; a change in the stored data wins over a stale typed value; a view change starts at the top', () => {
  const b = home(); openSteps(b);
  const stv = b.dom.byId('stv'); stv.value = '12345'; stv.focus(); stv.setSelectionRange(2, 4); $(b, '#shc').scrollTop = 77;
  b.T.render();
  const s2 = b.dom.byId('stv'); assert.ok(s2 !== stv, 'the field was really re-created'); assert.equal(s2.value, '12345', 'typed value kept'); assert.equal(b.dom.active, s2, 'focus kept'); assert.equal(s2.selectionStart, 2); assert.equal(s2.selectionEnd, 4);
  assert.equal($(b, '#shc').scrollTop, 77, 'scroll kept');
  b.click('stadd', { v: '1000' }); b.flush(); assert.equal(b.T.S().stp[TD], 1000);
  assert.equal(b.dom.byId('stv').value, '1000', 'the data changed, so the new total shows instead of the stale typed value');
  b.T.ev("shGo('hab','water')"); assert.equal($(b, '#shc').scrollTop, 0, 'new view starts at the top'); assert.equal(b.focused(), 'sht'); noErr(b);
});
t('(j) focus on a button is kept by its data-a and data-id after a redraw (Supplements view)', () => {
  const b = home({ sup: { items: [{ id: 1, name: 'Vitamin D', dose: '', emoji: '' }], nid: 2, log: {} } }); b.openSheet(); b.click('qls'); b.flush();
  $(b, '[data-a="suptog"][data-id="1"]').focus(); b.click('suptog', { id: '1' }); b.flush();
  assert.equal(b.dom.active.dataset.a, 'suptog'); assert.equal(b.dom.active.dataset.id, '1'); noErr(b);
});

/* ================================ Water, Steps, Creatine moved from #sov; Sleep and Supplements followed in group 2 ================================ */
t('(k) tile buttons open Water, Steps and Creatine in the sheet with the same content as before; the #sov drawer is not used for them', () => {
  for (const [v, probe, title] of [['water', 'data-a="wp"', 'Water'], ['steps', 'id="stv"', 'Steps'], ['creatine', 'Day streak', 'Creatine']]) {
    const b = home(); const hi0 = b.hist(); b.click('sov', { v }); b.flush();
    assert.ok(b.T.SH && b.T.SH.id == 'hab' && b.T.SH.view == v, v); assert.ok(b.sheet().includes(probe), v + ' content'); assert.ok(new RegExp('<h3 id="sht"[^>]*>[\\s\\S]*?' + title + '</h3>').test(b.sheet()));
    oneEntry(b, hi0);
    const body = $(b, '#shc').innerHTML.replace(/<div class="dd">[\s\S]*?<\/div><\/div>/g, '');
    const want = b.T.ev('({water:waterDetail,steps:stepsDetail,creatine:creDetail})["' + v + '"](day)');
    assert.equal(body.replace(/<select[^>]*data-dd[^>]*>/g, '<select>').replace(/\s+/g, ' ').length > 0, true);
    for (const piece of want.match(/<h4>[^<]+<\/h4>/g) || []) assert.ok(body.includes(piece), v + ' keeps ' + piece);
    noErr(b);
  }
  assert.ok(js.includes("const SHV={water:['Water',waterDetail,'water'],steps:['Steps',stepsDetail,'steps'],creatine:['Creatine',creDetail,'creatine'],sleep:['Night sleep',sleepDetail,'sleep'],sup:['Supplements',supList,'sup']}"), 'same render functions');
});
t('(k) Water: climate select (with its dd widget), +/- buttons, reminders block; a tap on + saves and redraws inside the sheet', () => {
  const b = home(); openWater(b);
  for (const k of ['How your goal is calculated', 'Reminders', 'id="gsz"', 'id="wcl"', 'data-a="wry"']) assert.ok(b.sheet().includes(k), k);
  assert.ok(!b.sheet().includes('id="wgl"'), 'the glasses field is gone');
  const w0 = b.T.S().wa[b.T.day] || 0; b.click('wp'); b.flush();
  assert.equal(b.T.S().wa[b.T.day], w0 + 1); assert.ok(b.T.SH, 'sheet stays open'); assert.ok(b.sheet().includes(`${w0 + 1} of `), 'count redrawn');
  b.click('wry'); b.flush(); assert.ok(b.T.SH && b.sheet().includes('When do you usually sleep?'), 'reminder setup shows inside the sheet'); noErr(b);
});

/* ================================ Water panel: count, +/- buttons, progress, folded sections ================================ */
const wd = (b, d) => b.T.ev('waterDetail(' + JSON.stringify(d || b.T.day) + ')');
const wcount = b => (b.sheet().match(/<b class="wqn"[^>]*>([^<]*)<\/b>/) || [])[1];
const wdet = (b, k) => $(b, '[data-more="wh:' + k + '"]');
const toggle = (b, el, on) => { el.open = on; b.fire('toggle', el); b.flush() };
t('(k2) Water panel: big count with ml, aria-live, 48 px +/- buttons with labels, progress bar, and + / - save in the sheet', () => {
  const b = home(); openWater(b); const S = b.T.S(), d = b.T.day, gl = Math.max(1, b.T.ev('Math.round(wgoal(day).goal/wgs())')), gs = b.T.ev('wgs()');
  S.wa[d] = 5; b.T.go('today'); openWater(b); b.flush();
  assert.equal(wcount(b), `5 of ${gl} glasses`); assert.ok(b.sheet().includes(`${b.T.ev('n0(5*wgs())')} ml`), 'ml line');
  assert.ok(/<div class="wqc" aria-live="polite"/.test(b.sheet()), 'live region');
  assert.ok(b.sheet().includes('data-a="wm" aria-label="Remove one glass"') && b.sheet().includes('aria-label="Add one glass"'), 'labels');
  assert.ok(/\.wq \.wqb\{[^}]*width:48px[^}]*height:48px/.test(cssText) && /\.wq \.wqb:focus-visible\{outline/.test(cssText), '48 px and visible focus');
  assert.ok(b.sheet().includes('class="bar wqp"') && b.sheet().includes(`width:${Math.min(100, 5 * gs / b.T.ev('wgoal(day).goal') * 100)}%`), 'progress');
  b.click('wp'); b.flush(); assert.equal(S.wa[d], 6); assert.equal(wcount(b), `6 of ${gl} glasses`);
  b.click('wm'); b.flush(); b.click('wm'); b.flush(); assert.equal(S.wa[d], 4); assert.equal(wcount(b), `4 of ${gl} glasses`);
  S.wa[d] = 0; b.T.go('today'); openWater(b); b.click('wm'); b.flush(); assert.equal(S.wa[d], 0, 'never below 0'); assert.equal(wcount(b), `0 of ${gl} glasses`);
  S.wa[d] = gl; b.T.go('today'); openWater(b); b.click('wp'); b.flush(); assert.equal(S.wa[d], gl + 1); assert.ok(b.sheet().includes('width:100%'), 'bar capped at 100%'); assert.equal(wcount(b), `${gl + 1} of ${gl} glasses`);
  noErr(b);
});
t('(k2) Water panel: without weight the bar gives way to the short add-weight line; the next-reminder line only shows today with a reminder pending', () => {
  const b = home(); openWater(b); const S = b.T.S(), d = b.T.day;
  assert.ok(!b.sheet().includes('class="wqx"') && !b.sheet().includes('wqx'), 'no reminders: no next line');
  S.wr = { on: true, wake: '07:00', bed: '23:00' }; S.wa[d] = 1; assert.ok(wd(b, d).includes('class="mut wqx"') && wd(b, d).includes('next at'), 'today with reminder');
  S.wa[d] = 99; assert.ok(!wd(b, d).includes('wqx'), 'no upcoming reminder');
  S.wa[d] = 1; const prev = b.T.ev('fmt(new Date(new Date(day+"T00:00").getTime()-86400000))'); assert.ok(!wd(b, prev).includes('wqx'), 'past day: no next line');
  assert.ok(wd(b, prev).includes('class="mut qld"') && !wd(b, d).includes('qld'), 'date shown only for another day');
  assert.ok(wd(b, d).includes('class="bar wqp"') && !wd(b, d).includes('wqm'));
  b.T.ev('(()=>{const c=calc;calc=()=>Object.assign({},c(),{kg:0})})()'); assert.ok(wd(b, d).includes('Add your weight in Settings') && !wd(b, d).includes('class="bar wqp"'), 'no weight');
});
t('(k2) Water panel: the +/- buttons log on the day shown (previous day) and leave today alone', () => {
  const b = home(); const S = b.T.S(); const today = b.T.day; b.click('dback'); b.flush(); const prev = b.T.day; assert.notEqual(prev, today);
  openWater(b); const t0 = S.wa[today] || 0; b.click('wp'); b.flush(); b.click('wp'); b.flush();
  assert.equal(S.wa[prev], 2); assert.equal(S.wa[today] || 0, t0); assert.ok(b.sheet().includes('class="mut qld"'), 'date line'); noErr(b);
});
t('(k2) Water panel: both sections start folded, stay open through taps on + (and glass size / climate changes), reset when the sheet closes', () => {
  const b = home(); openWater(b); assert.ok(wdet(b, 'how') && wdet(b, 'rem')); assert.ok(!wdet(b, 'how').open && !wdet(b, 'rem').open);
  assert.ok(!/data-more="wh:how" open|data-more="wh:rem" open/.test(b.sheet()), 'folded markup');
  toggle(b, wdet(b, 'how'), true); b.click('wp'); b.flush(); assert.ok(/data-more="wh:how" open/.test(b.sheet()), 'how stays open after +'); assert.ok(!/data-more="wh:rem" open/.test(b.sheet()));
  const c = b.dom.byId('wcl'); c.value = '1'; b.fire('change', c); b.flush(); assert.ok(/data-more="wh:how" open/.test(b.sheet()), 'still open after climate change');
  const g = b.dom.byId('gsz'); g.value = '300'; b.fire('change', g); b.flush(); assert.ok(/data-more="wh:how" open/.test(b.sheet()), 'still open after glass size change');
  toggle(b, wdet(b, 'how'), false); b.click('wp'); b.flush(); assert.ok(!/data-more="wh:how" open/.test(b.sheet()), 'closing is remembered too');
  toggle(b, wdet(b, 'rem'), true); b.T.ev("shClose('x')"); b.flush(); assert.equal(b.T.SH, null);
  openWater(b); assert.ok(!/data-more="wh:(how|rem)" open/.test(b.sheet()), 'a new sheet starts folded'); noErr(b);
});
t('(k2) Water panel: Reminders summary says On with the times, or Off, and opens by itself while the schedule is pending', () => {
  const b = home(); const S = b.T.S(); openWater(b);
  assert.ok(/<summary><span>Reminders<\/span> <span class="mut">Off<\/span>/.test(b.sheet()), 'Off'); assert.ok(!/data-more="wh:rem" open/.test(b.sheet()));
  b.click('wry'); b.flush(); assert.ok(S.wr.on && !S.wr.wake); assert.ok(/data-more="wh:rem" open/.test(b.sheet()), 'pending: opens by itself'); assert.ok(b.sheet().includes('When do you usually sleep?'));
  S.wr = { on: true, wake: '07:00', bed: '23:00' }; b.T.go('today'); b.T.ev("shClose('x')"); b.flush(); openWater(b);
  assert.ok(b.sheet().includes('On · 07:00 to 23:00') && !/data-more="wh:rem" open/.test(b.sheet()), 'On with times, folded');
  S.wr = { on: true, wake: '07:00', bed: '23:00', edit: 1 }; assert.ok(/data-more="wh:rem" open/.test(wd(b)), 'edit opens it');
  noErr(b);
});
t('(k2) Water panel: EN and ES render without undefined or NaN, and the new strings are translated', () => {
  for (const lang of ['en', 'es']) {
    const b = home({}, lang); openWater(b); b.T.S().wr = { on: true, wake: '07:00', bed: '23:00' }; b.click('wp'); b.flush();
    const txt = b.sheet().replace(/<[^>]+>/g, ' '); { const m = b.sheet().replace(/<div class="dd">[\s\S]*?<\/div><\/div>/g, '').match(/.{60}(undefined|NaN).{40}/); /* the harness leaves the dd label of a select undefined (also on main) */ assert.ok(!m, lang + ' no undefined/NaN: ' + (m && m[0])) }
    const T = b.T.ts; if (lang == 'es') { for (const [k, v] of [['5 of 9 glasses', '5 de 9 vasos'], ['On · 07:00 to 23:00', 'Activo · 07:00 a 23:00'], ['Off', 'Desactivado'], ['Set times', 'Define horarios'], ['How your goal is calculated', 'Cómo se calcula tu meta'], ['Reminders', 'Recordatorios']]) assert.equal(T(k), v, k); }
    else assert.ok(/\d+ of \d+ glasses/.test(txt) && txt.includes('On · 07:00 to 23:00'));
    noErr(b);
  }
});
t('(k) Steps: quick add and Save keep working from the sheet (same handlers, same stored data)', () => {
  const b = home(); openSteps(b); b.click('stadd', { v: '2000' }); b.flush();
  assert.equal(b.T.S().stp[TD], 2000); assert.ok(b.T.SH); assert.equal(b.dom.byId('stv').value, '2000');
  b.dom.byId('stv').value = '9500'; b.click('stset'); b.flush(); assert.equal(b.T.S().stp[TD], 9500); assert.ok(b.T.SH); noErr(b);
});
t('(k) Creatine: the sheet shows the streak and the week; the card button (crtog) is separate and still toggles', () => {
  const b = home(); b.click('sov', { v: 'creatine' }); b.flush(); assert.ok(b.sheet().includes('This week') && b.sheet().includes('How to take it'));
  b.click('crtog'); b.flush(); assert.equal(b.T.S().cre[TD], 1); assert.ok(b.T.SH, 'sheet redraws, stays open'); assert.ok(/Day streak<\/span>/.test(b.sheet())); noErr(b);
});
t('(k) Sleep and Supplements open in the same sheet component (views of SHP.hab); the old side drawer is gone', () => {
  const b = home({ sup: { items: [{ id: 1, name: 'Zinc', dose: '', emoji: '' }], nid: 2, log: {} } });
  const hi0 = b.hist(); b.click('sov', { v: 'sleep' }); b.flush(); assert.ok(b.T.SH && b.T.SH.id == 'hab' && b.T.SH.view == 'sleep'); assert.ok(b.sheet().includes('id="slvo"')); oneEntry(b, hi0);
  b.click('sov', { v: 'sup' }); b.flush(); assert.equal(b.T.SH.view, 'sup'); assert.ok(b.sheet().includes('Zinc')); oneEntry(b, hi0);
  b.back(); assert.equal(b.T.SH, null); closedClean(b, hi0);
  assert.ok(!/id="sov"|function sovr|function sov\(|const SOVS|sovO/.test(html + js), 'no #sov markup or code left'); noErr(b);
});
t('(k) the nap, supplement-edit and weight actions inside the sheet keep their data-a names; undo names are unchanged', () => {
  for (const a of ['qlw', 'napo', 'qls', 'qlm', 'crtog', 'suptog', 'supo']) assert.ok(js.includes('data-a="' + a + '"') || js.includes("a=='" + a + "'"), a);
  const spec = fn('undoSpec'); for (const a of ['tdel', 'ndel', 'hdel', 'bmdel', 'evdel', 'gdelm', 'supdel', 'ttdel']) assert.ok(new RegExp("case'" + a + "'").test(spec), 'undoSpec still has ' + a);
});

/* ================================ steps prompt: compact variant ================================ */
t('(l) todost opens the steps prompt as a compact confirmation: title, text, quick adds +1,000 +2,000 +5,000, Not counting; no handle; no old #stdl', () => {
  const b = home(); const hi0 = b.hist(); assert.ok(!/id="stdl"/.test(staticHtml));
  b.click('todost'); b.flush();
  assert.ok(b.T.SK && b.T.SK.id == 'std' && !b.T.SH); assert.ok($(b, '#shn[data-ov="compact"]')); assert.ok(!$(b, '.shg')); oneEntry(b, hi0);
  const q = $$(b, '#shkc [data-a="stq"]'); same(q.map(x => x.textContent.replace(/\s+/g, '')), ['+1,000', '+2,000', '+5,000']);
  assert.ok(q[0].classList.contains('p') && !q[1].classList.contains('p'), 'one primary');
  assert.equal($$(b, '#shkf .btn').length, 1); assert.equal($(b, '#shkf .btn').getAttribute('data-a'), 'stskip'); assert.ok($(b, '#shkf').textContent.includes('Not counting steps today'));
  assert.ok($(b, '#stpv').textContent.trim() == '0 / 8,000' && $(b, '#shkc').textContent.includes('steps'));
  assert.ok($(b, '#shkt').textContent.includes('Steps')); assert.equal(b.focused(), 'shkt'); noErr(b);
});
t('(l) quick add updates the figure in place and keeps the prompt; reaching the goal closes it with the toast; Not counting stores the dismissal', () => {
  const b = home(); const hi0 = b.hist(); b.click('todost'); b.flush();
  b.click('stq', { v: '1000' }); b.flush(); assert.equal(b.T.S().stp[TD], 1000); assert.ok(b.T.SK); assert.equal($(b, '#stpv').textContent.trim(), '1,000 / 8,000');
  b.click('stq', { v: '5000' }); b.flush(); assert.equal(b.T.S().stp[TD], 6000); assert.equal($(b, '#stpv').textContent.trim(), '6,000 / 8,000');
  b.click('stq', { v: '2000' }); b.flush(); assert.equal(b.T.S().stp[TD], 8000); assert.equal(b.T.SK, null, 'goal reached closes it'); assert.equal(b.toast().textContent, 'Daily steps goal reached'); closedClean(b, hi0);
  const c = home(); c.click('todost'); c.flush(); c.click('stskip'); c.flush(); assert.equal(c.T.S().stpdis, TD); assert.equal(c.T.SK, null); assert.equal(c.T.ev('stlater'), false, 'Not counting is not a postpone'); noErr(c);
});
t('(l) X, backdrop, Escape and Back each dismiss it like the old #stdl (postpone the reminder), one history entry, scroll lock released', () => {
  for (const how of ['x', 'backdrop', 'esc', 'back']) {
    const b = home(); const hi0 = b.hist(); b.click('todost'); b.flush(); oneEntry(b, hi0);
    if (how == 'x') b.click('shx'); else if (how == 'backdrop') b.clickEl(backdrop(b)); else if (how == 'esc') b.esc(); else b.back();
    b.flush(); assert.equal(b.T.SK, null, how); assert.equal(b.T.ev('stlater'), true, how + ': postponed'); assert.ok(b.T.ev('stlast') > 0); closedClean(b, hi0); noErr(b);
  }
});
t('(l) the steps prompt works in Spanish with the existing translations', () => {
  const b = home({}, 'es'); const ts = b.T.ts; assert.deepEqual(['Steps', 'Not counting steps today', 'Back', 'Close', 'Quick log', 'Water', 'Creatine'].map(ts), ['Pasos', 'Hoy no cuento pasos', 'Atrás', 'Cerrar', 'Registro rápido', 'Agua', 'Creatina']);
});

/* ================================ CSS that wins (390 px phone, 1280 px desktop) ================================ */
const { rules } = parseCss(cssText); rules.forEach((r, i) => { r.order = i });
function ctxOn(ctx, w) { if (!ctx) return true; return ctx.split('|').filter(Boolean).every(c => { const m = /^@media\(([^)]*)\)$/.exec(c); if (!m) return false; const mn = /^min-width:(\d+)px$/.exec(m[1]), mx = /^max-width:(\d+)px$/.exec(m[1]); return mn ? w >= +mn[1] : mx ? w <= +mx[1] : false }) }
function splitSel(sel) { const out = []; let cur = '', d = 0; for (const ch of sel.trim()) { if ('(['.includes(ch)) d++; if (')]'.includes(ch)) d--; if (!d && (/\s/.test(ch) || ch === '>' || ch === '+' || ch === '~')) { if (cur) out.push(cur); cur = '' } else cur += ch } if (cur) out.push(cur); return out }
function pc(c) { const o = { tag: null, id: null, cls: [], attrs: [], nots: [], root: false, pseudo: false }; let s = c; const m0 = /^[a-z][a-z0-9]*/i.exec(s); if (m0) { o.tag = m0[0].toLowerCase(); s = s.slice(m0[0].length) } while (s) { let m; if ((m = /^#([\w-]+)/.exec(s))) o.id = m[1]; else if ((m = /^\.([\w-]+)/.exec(s))) o.cls.push(m[1]); else if ((m = /^\[([\w-]+)(?:=("?)([^\]"]*)\2)?\]/.exec(s))) o.attrs.push([m[1], m[3]]); else if ((m = /^:not\(((?:[^()]|\([^)]*\))*)\)/.exec(s))) o.nots.push(pc(m[1])); else if ((m = /^:root/.exec(s))) o.root = true; else if ((m = /^::?([\w-]+)(\([^)]*\))?/.exec(s))) o.pseudo = true; else if ((m = /^\*/.exec(s))) { } else return null; s = s.slice(m[0].length) } return o }
function mc(o, el) { if (!o || o.pseudo) return false; if (o.root && el.tag !== 'html') return false; if (o.tag && o.tag !== el.tag) return false; if (o.id && o.id !== el.id) return false; if (!o.cls.every(k => (el.cls || []).includes(k))) return false; if (!o.attrs.every(([k, v]) => v === undefined ? k in (el.attrs || {}) : (el.attrs || {})[k] === v)) return false; if (o.nots.some(x => mc(x, el))) return false; return true }
function mt(sel, chain) { const cs = splitSel(sel).map(pc); if (!mc(cs[cs.length - 1], chain[chain.length - 1])) return false; let i = chain.length - 2; for (let k = cs.length - 2; k >= 0; k--) { while (i >= 0 && !mc(cs[k], chain[i])) i--; if (i < 0) return false; i-- } return true }
const spec = sel => { let a = 0, b = 0, c = 0; for (const x of splitSel(sel)) { const o = pc(x); if (!o) continue; const add = q => { if (q.id) a++; b += q.cls.length + q.attrs.length + (q.root ? 1 : 0); if (q.tag) c++; q.nots.forEach(add) }; add(o) } return a * 10000 + b * 100 + c };
function win(chain, w, imp) { const res = {}; for (const r of rules) { if (!ctxOn(r.ctx, w)) continue; for (const s of r.sels) { if (!mt(s, chain)) continue; const sp = spec(s); for (const d of r.decls) { const c = { v: d.value, sp, o: r.order, imp: !!d.important, sel: s }, cur = res[d.prop]; if (!cur || (c.imp && !cur.imp) || (c.imp === cur.imp && (c.sp > cur.sp || (c.sp === cur.sp && c.o >= cur.o)))) res[d.prop] = c } } } return res }
const E = (tag, cls = [], attrs = {}, id) => ({ tag, cls, attrs, id });
const HTML = (th) => E('html', [], th ? { 'data-theme': th } : {}), BODY = E('body');
const SHL = [HTML(), BODY, E('div', [], {}, 'shroot'), E('div', ['shu']), E('div', ['shl'])], SHS = [...SHL, E('div', ['shs'])];
const px = v => parseFloat(v);
t('(m) winning CSS: the sheet is at most 85% of the visible height, max 480 px wide, rounded top corners on a phone, bottom-anchored; centred and fully rounded on a 1024 px or wider screen', () => {
  for (const w of [390, 768]) { const l = win(SHL, w), s = win(SHS, w);
    assert.equal(l.position.v, 'fixed'); assert.equal(l['align-items'].v, 'flex-end', w); assert.equal(l['justify-content'].v, 'center'); assert.equal(l['pointer-events'].v, 'none');
    assert.equal(s['max-height'].v, '85%'); assert.equal(s['max-width'].v, '480px'); assert.equal(s.width.v, '100%'); assert.equal(s['border-radius'].v, '20px 20px 0 0', w);
    assert.equal(s.display.v, 'flex'); assert.equal(s['flex-direction'].v, 'column'); assert.equal(s.overflow.v, 'hidden'); assert.equal(s.background.v, 'var(--elev)'); assert.equal(s.color.v, 'var(--ink)'); assert.equal(s['pointer-events'].v, 'auto'); }
  for (const w of [1024, 1280, 1920]) { const l = win(SHL, w), s = win(SHS, w); assert.equal(l['align-items'].v, 'center', w); assert.equal(s['border-radius'].v, '20px', w); assert.equal(s['max-width'].v, '480px'); }
  /* the sheet cannot overlap the 240px rail: it is centred in the viewport, so its left edge is (w - 480) / 2 */
  for (const w of [1024, 1280]) assert.ok((w - 480) / 2 >= 240, 'left edge ' + (w - 480) / 2 + ' clears the rail at ' + w);
  assert.ok(win([HTML(), BODY, E('header')], 1280).width.v == '240px');
  const sheetZ = +/--z-sheet:(\d+)/.exec(cssText)[1], rt = +/--z-rt:(\d+)/.exec(cssText)[1], toast = +/--z-toast:(\d+)/.exec(cssText)[1];
  assert.ok(sheetZ > rt && sheetZ > 41 && sheetZ > 45, 'above the rail (41), the nav (40) and the Rest pill (45, 210 while an overlay is open)'); assert.ok(toast > sheetZ, 'the toast stays readable over the sheet');
});
t('(m) winning CSS: content scrolls inside, title and X stay fixed on top, actions stay fixed at the bottom, handle area is draggable only in the full sheet', () => {
  const s = (c, w = 390) => win([...SHS, ...c], w);
  const c = s([E('div', ['shc'])]); assert.equal(c['overflow-y'].v, 'auto'); assert.equal(c['min-height'].v, '0'); assert.equal(c.flex.v, '1 1 auto'); assert.equal(c['overscroll-behavior'].v, 'contain');
  const h = s([E('div', ['shh'], {}, 'shh')]); assert.equal(h.flex.v, 'none'); assert.equal(h['touch-action'].v, 'none', 'the handle and header take the vertical drag');
  const f = s([E('div', ['shf'])]); assert.equal(f.flex.v, 'none'); assert.ok(/1px solid var\(--line\)/.test(f['border-top'].v)); assert.equal(f.display.v, 'flex'); assert.ok(/env\(safe-area-inset-bottom/.test(f.padding.v));
  const fl = win([HTML(), BODY, E('div', ['shf'])], 390), fd = win([HTML('dark'), BODY, E('div', ['shf'])], 390); assert.ok(!fl['border-top-color'], 'light keeps the --line hairline'); assert.equal(fd['border-top-color'].v, 'var(--n4)'); assert.equal(fd['border-top'].v, '1px solid var(--line)'); assert.notEqual(/--elevd:var\((--n\d)\)/.exec(cssText)[1], '--n4', 'dark hairline token differs from the dark sheet background (--elevd)');
  const fb = s([E('div', ['shf']), E('button', ['btn', 's'])]); assert.equal(fb.flex.v, '1 1 0'); assert.ok(px(fb['min-height'].v) >= 44);
  const g = s([E('div', ['shh']), E('i', ['shg'])]); assert.equal(g.display.v, 'block'); assert.equal(g.width.v, '40px'); assert.equal(g.height.v, '4px');
  for (const k of ['shx', 'shbk']) { const x = s([E('div', ['shh']), E('div', ['shr']), E('button', [k])]); assert.ok(px(x.width.v) >= 44 && px(x.height.v) >= 44 && px(x['min-width'].v) >= 44 && px(x['min-height'].v) >= 44, k + ' is at least 44x44'); assert.ok(/--ink/.test(x.color.v) && /--bg/.test(x.background.v)); }
  const comp = win([HTML(), BODY, E('div', [], {}, 'shroot'), E('div', ['shu', 'shk']), E('div', ['shl']), E('div', ['shs', 'cmp'])], 390); assert.equal(comp['max-height'].v, '85%');
  const ch = win([HTML(), BODY, E('div', ['shu', 'shk']), E('div', ['shl']), E('div', ['shs', 'cmp']), E('div', ['shh'])], 390); assert.equal(ch['touch-action'].v, 'auto', 'compact: no drag');
  const cf = win([HTML(), BODY, E('div', ['shu', 'shk']), E('div', ['shl']), E('div', ['shs', 'cmp']), E('div', ['shf'])], 390); assert.equal(cf['flex-direction'].v, 'column');
  const cz = win([HTML(), BODY, E('div', ['shu', 'shk']), E('div', ['shb'])], 390), mz = win([HTML(), BODY, E('div', ['shu']), E('div', ['shb'])], 390);
  assert.equal(cz['z-index'].v, 'var(--z-compact-bd)'); assert.equal(mz['z-index'].v, 'var(--z-sheet-bd)'); assert.equal(win([HTML(), BODY, E('div', ['shu', 'shk']), E('div', ['shl'])], 390)['z-index'].v, 'var(--z-compact)');
  assert.equal(mz['touch-action'].v, 'none'); assert.equal(mz.position.v, 'fixed'); assert.equal(mz.inset.v, '0');
});
t('(m) winning CSS: dd menus and the date popup inside the sheet are position:fixed (not clipped by the scrolling body); outside the sheet they keep position:absolute', () => {
  for (const [cls, k] of [['ddl', 'dd'], ['dpl', 'dp']]) {
    const inSheet = win([...SHS, E('div', ['shc']), E('div', [k]), E('div', [cls])], 390), outside = win([HTML(), BODY, E('main'), E('div', ['card']), E('div', [k]), E('div', [cls])], 390);
    assert.equal(inSheet.position.v, 'fixed', cls); assert.equal(outside.position.v, 'absolute', cls); assert.ok(inSheet['z-index'].v == '1');
  }
  assert.ok(win(SHS, 390).overflow.v == 'hidden' && !win(SHS, 390).transform && !win(SHS, 390).filter && !win(SHS, 390)['will-change'], 'the sheet has no resting transform, so fixed children are positioned against the viewport');
  assert.ok(/(^|\n)select\{display:none\}/.test(cssText) && win([...SHS, E('div', ['shc']), E('select')], 390).display.v === 'none', 'a select inside the sheet is hidden by the global rule: the dd widget is mandatory');
});
t('(m) winning CSS: danger button uses the warning text and border tokens (the current danger style), on a transparent fill, in light and dark', () => {
  for (const th of [undefined, 'dark']) { const d = win([HTML(th), BODY, E('div', ['shu', 'shk']), E('div', ['shl']), E('div', ['shs']), E('div', ['shf']), E('button', ['btn', 'shd'])], 390); assert.equal(d.color.v, 'var(--warn-fg)'); assert.equal(d['border-color'].v, 'var(--warn-fg)'); assert.equal(d.background.v, 'transparent') }
});
t('(m) the sheet CSS uses tokens only: no literal colours except the scrim, no text under 12px, nothing with !important outside the reduced-motion block, 4px grid values', () => {
  const a = cssText.indexOf('/* ===== Bottom sheet component'), b = cssText.indexOf('/* ===== v151'); const blk = cssText.slice(a, b);
  assert.ok(blk.length > 1500);
  assert.ok(!/#[0-9a-fA-F]{3,8}\b|hsl\(/.test(blk), 'no hex or hsl'); const rg = blk.match(/rgba?\([^)]*\)/g) || []; same(rg, ['rgba(20,15,12,.5)'], 'only the scrim colour, same as .glgm and .mdl');
  assert.ok(!/!important/.test(blk)); for (const m of blk.matchAll(/font-size:(\d+)px/g)) assert.ok(+m[1] >= 12);
  for (const m of blk.matchAll(/(?:padding|margin|gap|width|height|min-height|min-width|max-width):(\d+)px/g)) assert.ok(+m[1] % 4 === 0 || +m[1] === 1 || +m[1] === 2, m[0]);
  assert.ok(!/Cormorant|font:/.test(blk.replace(/font:inherit/g, '')), 'no display figures, so no lining-nums needed');
});
t('(m) no emoji, no em dash, no exclamation mark in the new sheet code or panels', () => {
  const a = js.indexOf('/* ===== Bottom sheet component'), b = js.indexOf('/* Log a meal bottom sheet'), blk = js.slice(a, b);
  assert.ok(blk.length > 6000); assert.ok(!/[\u{1F300}-\u{1FAFF}\u2600-\u27BF\u2014]/u.test(blk), 'emoji or em dash'); assert.ok(!/(Steps|Quick log|Water|Back|Close)!/.test(blk));
  const sp = js.slice(js.indexOf('SHP.hab='), js.indexOf('let wdt=today(),mdt=today();')), st = js.slice(js.indexOf('SHP.std='), js.indexOf('SHP.std=') + 900); assert.ok(!/[\u{1F300}-\u{1FAFF}\u2014]/u.test(sp + st));
});

/* ================================ what this change did NOT touch ================================ */
t('(n) the four orphan modals are still in the markup and nothing opens them; gymapp.html and the version are untouched', () => {
  for (const id of ['bkdl', 'cdl', 'sdl', 'wadl']) assert.ok(new RegExp('<div class="mdl" id="' + id + '"').test(staticHtml), '#' + id + ' kept (removed in group 6)');
  assert.equal((js.match(/bkShowDlg\(/g) || []).length, 1, 'bkShowDlg is defined and never called');
  for (const id of ['cdl', 'sdl', 'wadl']) assert.ok(!new RegExp("\\$\\('#" + id + "'\\)\\.hidden\\s*=\\s*false|getElementById\\('" + id + "'\\)\\.hidden\\s*=\\s*false|\\b(d|dp)\\.hidden=false[^;]*" + id).test(js), '#' + id + ' is never shown');
  const gym = fs.readFileSync(new URL('../gymapp.html', import.meta.url), 'utf8'); assert.ok(!gym.includes('shroot') && !gym.includes('--z-sheet') && gym.includes('id="stdl"'), 'gymapp.html is the frozen old copy');
  const sw = fs.readFileSync(new URL('../sw.js', import.meta.url), 'utf8'); assert.ok(sw.includes("const CACHE = 'forma-v200'") && html.includes("BUILD_VER='forma-v200'"));
});
/* ================================ one Escape, top layer only ================================ */
t('(m) Escape: a sheet over each old overlay closes first, then the old overlay on the second press', () => {
  { const b = home(); b.click('logo'); b.flush(); assert.equal(b.T.logo, true); openWater(b); assert.ok(b.T.SH);
    b.esc(); assert.equal(b.T.SH, null, 'sheet over the Log meal overlay: first Escape closes the sheet'); assert.equal(b.T.logo, true, 'and leaves the overlay');
    b.esc(); assert.equal(b.T.logo, false, 'second Escape closes the overlay'); noErr(b); }
  { const b = home(); b.click('sov', { v: 'sleep' }); b.flush(); assert.ok(b.T.SH); b.esc(); assert.equal(b.T.SH, null, 'Escape closes the Sleep sheet'); noErr(b); }
});
t('(m) Escape: an old dialog over a sheet (#rsdl, still a .mdl, raised above sheets by --z-mdl) closes first, then the sheet', () => {
  const b = home(); openSteps(b); b.dom.byId('stv').value = '77'; const m = b.el('rsdl'); assert.ok(m, '#rsdl is in the page'); m.hidden = false;
  b.esc(); assert.equal(m.hidden, true, 'first Escape closes the dialog'); assert.ok(b.T.SH, 'the sheet stays, typed data kept'); assert.equal(b.dom.byId('stv').value, '77');
  b.esc(); assert.equal(b.T.SH, null, 'second Escape closes the sheet, like the X'); noErr(b);
});
t('(m) Escape: compact #shn first, then an open dd menu, then the sheet', () => {
  const b = home(); openWater(b); const w = $(b, '.shs .dd'), ddb = w.querySelector('.ddb'); rect(ddb, { top: 300, width: 200, height: 44 });
  b.clickEl(ddb); assert.ok(w.classList.contains('open')); b.T.ev(DEL + "shOpen('tdel')"); b.flush(); assert.ok(b.T.SK && b.T.SH);
  b.esc(); assert.equal(b.T.SK, null, 'compact first'); assert.ok(w.classList.contains('open') && b.T.SH, 'menu and sheet stay');
  b.esc(); assert.ok(!w.classList.contains('open') && b.T.SH, 'then the menu'); b.esc(); assert.equal(b.T.SH, null, 'then the sheet'); noErr(b);
});
t('(m) Escape on a destructive compact confirmation closes it like its cancel, the backdrop still never does', () => {
  const b = home(); b.T.ev(DEL + "shOpen('tdel')"); b.flush(); b.dom.dispatchClick($$(b, '.shb')[0]); assert.ok(b.T.SK, 'backdrop refused'); b.flush();
  b.esc(); assert.equal(b.T.SK, null); noErr(b);
});
t('(m) a single Escape arbitration: the old handlers run only for their own group', () => {
  assert.ok(/function escTop\(\)/.test(js)); assert.equal((js.match(/e\.shEsc/g) || []).length >= 6, true);
  for (const g of ["'glgm'", "'mdl'"]) assert.ok(js.includes("e.shEsc!=" + g), g);
});
console.log('PASS: ' + n + ' bottom-sheet checks.');
