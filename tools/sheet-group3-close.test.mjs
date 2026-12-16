/* Dev-only test (forma-v198, closing bottom sheet group 3): (1) the deferred scheduled-payment reminder (srPend / srFlush / srBlocked) waits about 600 ms after the last sheet closed,
   never opens over another sheet, a focused field, #ob, #rsdl, an old .glgm root or an open .mdl, and is retried instead of lost; (2) the debt detail (fnDd) and the category editor (fnMg)
   bounce on backdrop / swipe when something was typed, comparing the real draft with the baseline, also after a redraw. The REAL index.html script boots in a vm (tools/sheet-harness.mjs).
   Run: node tools/sheet-group3-close.test.mjs */
import { assert, boot, base, noErr, js, TD, addDays } from './sheet-harness.mjs';
let n = 0;
const t = (name, f) => { try { f() } catch (e) { e.message = name + ': ' + e.message; throw e } n++; console.log('ok - ' + name) };
const ev = (b, c) => b.T.ev(c);
const sid = b => b.T.SH && b.T.SH.id;
const q1 = (b, sel) => b.dom.qs('#shm ' + sel)[0] || null;
const press = (b, a, sel = '') => { const e = q1(b, '[data-a="' + a + '"]' + sel); assert.ok(e, 'button ' + a + ' is in the sheet'); b.clickEl(e) };
const ty = (b, id, v) => { b.set(id, v); b.fire('input', b.el(id)); b.flush() };
const backdrop = b => { b.dom.dispatchClick(b.dom.qs('.shb')[0]); b.flush() };
const dom = k => +addDays(k).slice(8);

/* ================================ reminder gating ================================ */
const SC = { id: 1, name: 'Power', acct: 1, payee: 'Utility', cat: null, amt: -80000, amtOp: 'is', notes: '', start: addDays(-1), rule: { freq: 'month', n: 1, dom: dom(-1) }, end: { type: 'never' }, mode: 'remind', auto: false, remindDays: 0, skipWeekend: 'none', skipped: [], paused: false, last: addDays(-40) };
const FIN = () => ({ cur: 'COP', accounts: [
  { id: 1, name: 'Bank', type: 'checking', start: 1000000, startDate: '2026-01-01', onBudget: true, order: 0 },
  { id: 2, name: 'Nu', type: 'savings', start: 500000, startDate: '2026-01-01', onBudget: true, order: 1 }], tx: [], nid: 10, sched: [JSON.parse(JSON.stringify(SC))] });
const app = () => { const b = boot(base({ fin: FIN(), sec: 'finance', subOf: { finance: 'schedules' }, rem: { srShown: TD } })); b.T.goSection('finance'); b.flush(); noErr(b); return b };
const request = b => ev(b, 'srShow(S.fin.sched[0],finSchedPending(S.fin.sched[0]))');
const pend = b => ev(b, 'srPend!=null');
/* the harness has no clock: pending timers carry their delay, and a test runs exactly the ones it names */
const live = (b, ms) => b.timers.filter(x => x && x.ms === ms);
const runDelay = (b, ms) => { const ts = live(b, ms); assert.ok(ts.length >= 1, 'a ' + ms + ' ms timer is pending'); for (const x of ts) { b.timers[b.timers.indexOf(x)] = null; x.f() } };

t('(a) the reminder waits about 600 ms after the last sheet closed: not before, then it opens and srPend is released', () => {
  const b = app(); b.click('finadd'); b.flush(); b.click('scpost', { id: '1' }); b.flush(); assert.equal(sid(b), 'fnAcc'); assert.ok(pend(b));
  ev(b, "shClose('x','m')");
  assert.equal(b.T.SH, null, 'closed'); assert.ok(pend(b), 'still pending right after the close'); assert.equal(live(b, 600).length, 1, 'exactly one 600 ms timer');
  assert.ok(!b.dom.byId('shm') || b.dom.byId('shm').getAttribute('data-ov') == null, 'no reminder yet');
  runDelay(b, 600); assert.equal(sid(b), 'sr'); assert.ok(!pend(b)); noErr(b);
});
t('(a) the source schedules srFlush with 600 ms and srShow uses the same gate', () => {
  assert.ok(/function srFlush\(\)\{clearTimeout\(srTm\);srTm=setTimeout\(srTick,600\)\}/.test(js));
  assert.ok(/function srShow\([^)]*\)\{[^]*?if\(srBlocked\(\)\)\{srPend=/.test(js));
  assert.ok(/srPend&&!SH&&!SK&&!shNest&&why!='nav'\)srFlush\(\)/.test(js), 'shClose still releases it only for the last sheet');
});

/* each blocker: [name, set, unset] */
const BLK = [
  ['another sheet', b => { b.T.ev("shOpen('fnAcc',{view:'v'})"); }, b => { ev(b, "shClose('x','m')") }, true],
  ['a focused input', b => { b.dom.active = { tagName: 'INPUT', id: 'zz', dataset: {}, closest: () => null } }, b => { b.dom.active = null }],
  ['a focused textarea', b => { b.dom.active = { tagName: 'TEXTAREA', id: 'zz', dataset: {}, closest: () => null } }, b => { b.dom.active = null }],
  ['a focused select', b => { b.dom.active = { tagName: 'SELECT', id: 'zz', dataset: {}, closest: () => null } }, b => { b.dom.active = null }],
  ['a focused contenteditable', b => { b.dom.active = { tagName: 'DIV', isContentEditable: true, id: 'zz', dataset: {}, closest: () => null } }, b => { b.dom.active = null }],
  ['the onboarding #ob', b => { b.el('ob').hidden = false }, b => { b.el('ob').hidden = true }],
  ['the restore dialog #rsdl', b => { b.el('rsdl').hidden = false }, b => { b.el('rsdl').hidden = true }],
  ['the confirm dialog #cfm (.mdl)', b => { b.el('cfm').hidden = false }, b => { b.el('cfm').hidden = true }],
  ...['restroot', 'glgroot', 'logroot', 'portroot', 'wmroot'].map(r => ['the old root #' + r, b => { b.roots[r]._h = '<div class="glgm"><button data-a="rtc">x</button></div>' }, b => { b.roots[r]._h = '' }]),
];
for (const [name, on, off] of BLK) {
  t('(b) blocked by ' + name + ': request is queued, nothing opens, it is retried (not lost) and opens once the blocker is gone', () => {
    const b = app(); on(b); b.flush(); noErr(b);
    request(b); assert.ok(pend(b), 'queued in srPend'); assert.equal(live(b, 600).length, 1, 'a retry is scheduled');
    for (let i = 0; i < 3; i++) { runDelay(b, 600); assert.ok(pend(b), 'kept after retry ' + i); assert.equal(live(b, 600).length, 1, 'rescheduled after retry ' + i); assert.notEqual(sid(b), 'sr', 'no reminder sheet while blocked'); }
    if (name == 'another sheet') assert.equal(sid(b), 'fnAcc'); else assert.equal(b.T.SH, null);
    off(b); b.timers.length = 0 || 0;
    ev(b, 'srFlush()'); runDelay(b, 600); b.flush(); assert.equal(sid(b), 'sr', 'opens after the blocker is gone'); assert.ok(!pend(b)); noErr(b);
  });
}
t('(c) FAILS if the reminder opens above #rsdl or #ob: #shm stays absent while either is visible, and is present once they are hidden', () => {
  for (const id of ['rsdl', 'ob']) {
    const b = app(); b.el(id).hidden = false; b.flush();
    request(b); runDelay(b, 600);
    assert.equal(b.dom.byId('shm'), null, '#shm must not exist above #' + id); assert.equal(b.T.SH, null, 'no sheet state above #' + id); assert.ok(pend(b), 'still pending');
    b.el(id).hidden = true; runDelay(b, 600); b.flush();
    assert.ok(b.dom.byId('shm'), '#shm exists after #' + id + ' is hidden'); assert.equal(sid(b), 'sr'); noErr(b);
  }
});
t('(d) a blocked request whose payment was handled meanwhile is dropped by the retry (no ghost reminder)', () => {
  const b = app(); b.el('ob').hidden = false; request(b); assert.ok(pend(b));
  ev(b, 'finSchedSkip(S.fin,S.fin.sched[0],srPend.date)'); b.el('ob').hidden = true; runDelay(b, 600); b.flush(); assert.equal(b.T.SH, null); assert.ok(!pend(b)); noErr(b);
});

/* ================================ debt detail and category editor bounce ================================ */
const FF = () => ({ cur: 'COP', accounts: [
  { id: 1, name: 'Bancolombia', type: 'checking', start: 1000000, startDate: '2026-01-01', onBudget: true, order: 0 },
  { id: 2, name: 'Nu', type: 'savings', start: 500000, startDate: '2026-01-01', onBudget: true, order: 1 }], tx: [] });
const fin = () => { const b = boot(base({ fin: FF(), sec: 'finance', subOf: { finance: 'accounts' } })); b.T.goSection('finance'); b.flush(); noErr(b); return b };
function debt(b) {
  b.click('dbadd'); b.flush(); ty(b, 'db_name', 'Car loan'); ty(b, 'db_orig', '1000000'); press(b, 'dbnext');
  press(b, 'dbmeth', '[data-v="none"]'); ty(b, 'db_term', '10'); ty(b, 'db_inst', '100000'); press(b, 'dbnext'); press(b, 'dbsave'); b.flush();
  assert.equal(ev(b, 'S.fin.accounts.filter(a=>a.debt).length'), 1);
  return ev(b, 'S.fin.accounts.find(a=>a.debt).id');
}
const tries = (b, k) => { for (const how of ['bd', 'swipe']) { assert.equal(ev(b, `shTryClose('m','${how}')`), k, how); b.flush() } };

t('(e) debt detail: untouched closes by backdrop; typed amount bounces backdrop and swipe; still dirty after shRedraw; back to the original is clean', () => {
  const b = fin(), id = debt(b);
  b.click('ddopen', { id: String(id) }); b.flush(); assert.equal(sid(b), 'fnDd'); assert.equal(ev(b, 'shDirty("m")'), false); backdrop(b); assert.equal(b.T.SH, null, 'clean detail closes');
  b.click('ddextra', { id: String(id) }); b.flush();
  b.click('ddopen', { id: String(id) }); b.flush(); press(b, 'ddextra'); assert.equal(ev(b, 'finDd.panel'), 'extra'); assert.equal(ev(b, 'shDirty("m")'), false, 'a freshly opened panel is clean');
  ty(b, 'dd_amt', '250000'); assert.equal(ev(b, 'shDirty("m")'), true); tries(b, false); assert.equal(sid(b), 'fnDd', 'sheet stayed');
  ev(b, 'shRedraw()'); b.flush(); assert.equal(b.el('dd_amt').value, '250000'); assert.equal(ev(b, 'shDirty("m")'), true, 'still dirty after a redraw'); tries(b, false); assert.equal(sid(b), 'fnDd');
  ev(b, 'shRedraw()'); ev(b, 'shRedraw()'); b.flush(); assert.equal(ev(b, 'shDirty("m")'), true, 'and after more redraws');
  ty(b, 'dd_amt', ''); assert.equal(ev(b, 'shDirty("m")'), false, 'reverted to the original'); backdrop(b); assert.equal(b.T.SH, null); noErr(b);
});
t('(e) debt detail: a changed date or pay-from account counts, Escape and the X still close with typed data, the pay panel prefill is not dirty', () => {
  const b = fin(), id = debt(b);
  b.click('ddpay', { id: String(id) }); b.flush(); assert.equal(ev(b, 'shDirty("m")'), false, 'prefilled amount is the baseline');
  b.set('dd_date', '2026-12-10'); b.fire('change', b.el('dd_date')); b.flush(); assert.equal(ev(b, 'shDirty("m")'), true); ev(b, 'shRedraw()'); b.flush(); assert.equal(ev(b, 'shDirty("m")'), true); tries(b, false);
  b.esc(); b.flush(); assert.equal(b.T.SH, null, 'Escape closes like the X'); noErr(b);
});
t('(f) category editor: typed name bounces backdrop and swipe, stays dirty after a redraw, a clean editor and the list close, reverting is clean', () => {
  const b = fin(); b.click('fincats'); b.flush(); assert.equal(sid(b), 'fnMg'); assert.equal(ev(b, 'shDirty("m")'), false, 'list is clean');
  press(b, 'fgadd', '[data-ty="cat"]'); b.flush(); assert.equal(b.T.SH.view, 'e'); assert.equal(ev(b, 'shDirty("m")'), false, 'new editor untouched');
  ty(b, 'fin_mgn', 'Pets'); assert.equal(ev(b, 'shDirty("m")'), true); tries(b, false); assert.equal(sid(b), 'fnMg');
  ev(b, 'shRedraw()'); b.flush(); assert.equal(b.el('fin_mgn').value, 'Pets'); assert.equal(ev(b, 'shDirty("m")'), true, 'dirty after a redraw'); tries(b, false); assert.equal(sid(b), 'fnMg');
  ty(b, 'fin_mgn', ''); assert.equal(ev(b, 'shDirty("m")'), false, 'reverted'); backdrop(b); assert.equal(b.T.SH, null); noErr(b);
});
t('(f) category editor: editing an existing category is clean until the name changes; a changed group counts; changing back is clean', () => {
  const b = fin(); b.click('fincats'); b.flush(); press(b, 'fgedit', '[data-ty="cat"]'); assert.equal(b.T.SH.view, 'e'); assert.equal(ev(b, 'shDirty("m")'), false);
  const nm = b.el('fin_mgn').value; ty(b, 'fin_mgn', nm + 'x'); assert.equal(ev(b, 'shDirty("m")'), true); ev(b, 'shRedraw()'); b.flush(); assert.equal(ev(b, 'shDirty("m")'), true); tries(b, false);
  ty(b, 'fin_mgn', nm); assert.equal(ev(b, 'shDirty("m")'), false); backdrop(b); assert.equal(b.T.SH, null); noErr(b);
});

console.log(n + ' tests passed');
