/* Dev-only test (forma-v198, bottom sheet group 3, part B): the scheduled payment reminder (old #srdl .mdl) is a panel of the bottom sheet (SHP.sr). The REAL index.html script boots in a vm
   (tools/sheet-harness.mjs); the tests drive rqprompt, the Today remdone button, the Schedules scpost button, the reminder buttons, Escape, popstate Back and the typed fields.
   Run: node tools/sheet-group3b.test.mjs */
import { assert, boot, base, noErr, html, js, staticHtml, TD, addDays } from './sheet-harness.mjs';
let n = 0;
const t = (name, f) => { try { f() } catch (e) { e.message = name + ': ' + e.message; throw e } n++; console.log('ok - ' + name) };

const dom = k => +addDays(k).slice(8), day = k => addDays(k);
const SC = (o = {}) => Object.assign({ id: 1, name: 'Power', acct: 1, payee: 'Utility', cat: null, amt: -80000, amtOp: 'is', notes: '', start: day(-1), rule: { freq: 'month', n: 1, dom: dom(-1) }, end: { type: 'never' }, mode: 'remind', auto: false, remindDays: 0, skipWeekend: 'none', skipped: [], paused: false }, o);
const FIN = sched => ({ cur: 'COP', accounts: [
  { id: 1, name: 'Bank', type: 'checking', start: 1000000, startDate: '2026-01-01', onBudget: true, order: 0 },
  { id: 2, name: 'Nu', type: 'savings', start: 500000, startDate: '2026-01-01', onBudget: true, order: 1 },
  { id: 3, name: 'Visa', type: 'credit', start: 0, limit: 5000000, startDate: '2026-01-01', onBudget: true, order: 2 }], tx: [], nid: 10, sched });
const app = (sched, extra) => { const b = boot(base(Object.assign({ fin: FIN(sched), sec: 'finance', subOf: { finance: 'schedules' }, rem: { srShown: TD } }, extra || {}))); b.T.goSection('finance'); b.flush(); noErr(b); return b };
const ev = (b, c) => b.T.ev(c);
const sid = b => b.T.SH && b.T.SH.id;
const q1 = (b, sel) => b.dom.qs('#shm ' + sel)[0] || null;
const press = (b, a) => { const e = q1(b, '[data-a="' + a + '"]'); assert.ok(e, 'button ' + a + ' is in the sheet'); b.clickEl(e); b.flush() };
const ty = (b, id, v) => { b.set(id, v); b.fire('input', b.el(id)); b.flush() };
/* the daily gate (S.rem.srShown) starts closed so boot does not open it on its own; prompt() lifts it like a new day */
const prompt = b => { ev(b, 'S.rem=S.rem||{};S.rem.srShown=null;rqprompt()'); b.flush(); noErr(b) };
/* a debt through the real wizard, then its schedule is made due in the past */
function debtApp(extra) {
  const b = app([], extra); b.click('dbadd'); b.flush(); ty(b, 'db_name', 'Car loan'); ty(b, 'db_orig', '1000000'); press(b, 'dbnext');
  b.clickEl(q1(b, '[data-a="dbmeth"][data-v="none"]')); b.flush(); ty(b, 'db_term', '10'); ty(b, 'db_inst', '100000'); press(b, 'dbnext'); press(b, 'dbsave'); b.flush();
  assert.equal(ev(b, 'S.fin.sched.filter(s=>s.debt!=null).length'), 1); ev(b, "S.fin.sched[0].start='"+day(-5)+"';S.fin.sched[0].rule.dom="+dom(-5)+";S.rem={}"); b.flush(); return b;
}
const XF = SC({ id: 2, name: 'Pay Visa', kind: 'xfer', acct: 1, to: 3, amt: -50000, payee: '' });
const closed = (b, h0) => { b.flush(); assert.equal(b.T.SH, null); assert.equal(b.T.SK, null); assert.equal(b.hist(), h0); assert.ok(!b.htmlCls.has('glgo')); assert.equal(ev(b, 'srcur'), null) };

t('(a) the static #srdl markup and every reference to it are gone, and so is #finroot', () => {
  assert.ok(!html.includes('srdl') && !html.includes('finroot'), 'no #srdl or #finroot anywhere in index.html');
  assert.ok(!staticHtml.includes('id="srdl"'));
  assert.ok(/SHP\.sr=\{/.test(js) && js.includes('function srFlush('));
  const rq = js.slice(js.indexOf('function rqprompt('), js.indexOf('const wprompt='));
  assert.ok(/SH&&SH\.id=='sr'/.test(rq) && /document\.querySelector\(OVN\)/.test(rq), 'rqprompt asks the sheet, and still refuses while any layer is open');
});
t('(b) transaction variant: rqprompt opens it as a sheet with title, "k of n", the same ids, footer buttons (max 3), one history entry; dd() runs for the pay-from select', () => {
  const b = app([SC()]); const h0 = b.hist(); prompt(b);
  assert.equal(sid(b), 'sr'); assert.equal(b.hist(), h0 + 1); const h = b.sheet();
  assert.ok(h.includes('data-ov="sheet"') && h.includes('>Power</h3>') && h.includes('<span>1 of 1</span>') && h.includes('Has this transaction been processed?'));
  for (const id of ['sr_amt', 'sr_acct', 'sr_fa', 'sr_fc', 'sr_err']) assert.ok(h.includes('id="' + id + '"'), id);
  const f = q1(b, '#shf'); assert.ok(f && f.children.length == 3, 'Yes, Not yet, Skip in the footer');
  for (const a of ['sryes', 'srlater', 'srskip']) assert.ok(f.innerHTML.includes('data-a="' + a + '"'), a);
  assert.ok(!h.includes('class="gx"') && !h.includes('fstk') && !h.includes('class="mdl"'), 'no old dialog markup');
  assert.ok(h.includes('class="dd'), 'the pay-from select went through dd()'); assert.equal(ev(b, 'S.rem.srShown'), ev(b, 'today()')); assert.ok(b.htmlCls.has('glgo'));
});
t('(b) transfer / card variant and debt variant open as sheets too (Yes, Already paid, Not yet in the footer, Skip in the body)', () => {
  let b = app([XF]); prompt(b); assert.equal(sid(b), 'sr'); let h = b.sheet();
  assert.ok(h.includes('>Pay Visa</h3>') && h.includes('Has this payment been processed?') && h.includes('Expected amount'), 'transfer text');
  assert.equal(q1(b, '#shf').children.length, 3); for (const a of ['sryes', 'srpaid', 'srlater']) assert.ok(q1(b, '#shf').innerHTML.includes('data-a="' + a + '"'), a); assert.ok(q1(b, '#shc').innerHTML.includes('data-a="srskip"'), 'Skip is in the body');
  b = debtApp(); prompt(b); assert.equal(sid(b), 'sr'); h = b.sheet();
  assert.ok(h.includes('>Pay Car loan</h3>') && h.includes('Remaining balance') && h.includes('Has this been paid?') && h.includes('id="sr_xm"') && h.includes('id="sr_acct"') && h.includes('Days late'), 'debt text');
  for (const a of ['sryes', 'srpaid', 'srlater']) assert.ok(q1(b, '#shf').innerHTML.includes('data-a="' + a + '"'), a); assert.ok(q1(b, '#shc').innerHTML.includes('data-a="srskip"')); noErr(b);
});
t('(c) Yes records the transaction (amount, account, going-forward checks); bad amounts show the same errors and keep the sheet', () => {
  const b = app([SC()]); const h0 = b.hist(); prompt(b);
  ty(b, 'sr_amt', 'abc'); press(b, 'sryes'); assert.ok(b.sheet().includes('Enter a valid amount.') && b.sheet().includes('role="alert"')); assert.equal(sid(b), 'sr'); assert.equal(ev(b, 'S.fin.tx.length'), 0);
  ty(b, 'sr_amt', '0'); press(b, 'sryes'); assert.ok(b.sheet().includes('Amount cannot be zero.'));
  b.set('sr_acct', ''); ty(b, 'sr_amt', '90000'); press(b, 'sryes'); assert.ok(b.sheet().includes('Choose an account.')); assert.equal(ev(b, 'S.fin.tx.length'), 0);
  b.set('sr_acct', '2'); b.el('sr_fa').checked = true; press(b, 'sryes');
  closed(b, h0); assert.equal(ev(b, 'S.fin.tx.length'), 1); assert.equal(ev(b, 'S.fin.tx[0].amt'), -9000000); assert.equal(ev(b, 'S.fin.tx[0].acct'), 2); assert.equal(ev(b, 'S.fin.tx[0].sched'), 1);
  assert.equal(ev(b, 'S.fin.sched[0].amt'), -9000000, 'use this amount going forward'); assert.ok(/posted/.test(b.toast().textContent)); noErr(b);
});
t('(c) Yes on the debt variant records the payment; a bad amount shows the error; Already paid and Skip close and mark the occurrence', () => {
  let b = debtApp(); const h0 = b.hist(); prompt(b); const tx0 = ev(b, 'S.fin.tx.length');
  ty(b, 'sr_amt', 'x'); press(b, 'sryes'); assert.ok(b.sheet().includes('Enter a valid amount.')); assert.equal(sid(b), 'sr'); assert.equal(ev(b, 'S.fin.tx.length'), tx0);
  ty(b, 'sr_amt', '100000'); press(b, 'sryes'); closed(b, h0); assert.ok(ev(b, 'S.fin.tx.length') > tx0, 'a payment was recorded'); assert.ok(/Payment recorded/.test(b.toast().textContent));
  b = app([XF]); prompt(b); press(b, 'srpaid'); closed(b, 1); assert.ok(/Marked as paid/.test(b.toast().textContent)); assert.equal(ev(b, 'finSchedRemind(S.fin,today()).length'), 0);
  b = app([SC()]); prompt(b); press(b, 'srskip'); assert.equal(b.T.SH, null); assert.ok(/skipped/.test(b.toast().textContent)); assert.equal(ev(b, 'finSchedRemind(S.fin,today()).length'), 0); noErr(b);
});
t('(d) "k of n": two reminders show 1 of 2 and 2 of 2 in the same sheet, and the queue is the same as before (the daily prompt shows the first)', () => {
  const b = app([SC(), SC({ id: 2, name: 'Water', start: day(-2), rule: { freq: 'month', n: 1, dom: dom(-2) } })]); const h0 = b.hist(); prompt(b);
  const n = ev(b, 'finSchedRemind(S.fin,today()).length'); assert.equal(n, 2, 'both schedules are due once'); assert.ok(b.sheet().includes('>Water</h3>') && b.sheet().includes('<span>1 of ' + n + '</span>'), 'the older one is first');
  const second = ev(b, 'JSON.stringify(finSchedRemind(S.fin,today())[1].s.name)'); ev(b, 'srShow(finSchedRemind(S.fin,today())[1].s,finSchedRemind(S.fin,today())[1].date)'); b.flush();
  assert.equal(b.dom.qs('#shm').length, 1, 'same sheet'); assert.equal(b.hist(), h0 + 1, 'no new history entry'); assert.equal(JSON.parse(second), 'Power'); assert.ok(b.sheet().includes('<span>2 of ' + n + '</span>') && b.sheet().includes('>Power</h3>'));
  press(b, 'srskip'); closed(b, h0); assert.equal(ev(b, 'finSchedRemind(S.fin,today()).length'), n - 1); noErr(b);
});
t('(e) Not yet, the X, Escape and history Back close the reminder like the old dialog: srlater, srlast, no second prompt until WAGAP', () => {
  for (const how of ['later', 'x', 'esc', 'back']) {
    const b = app([SC()]); const h0 = b.hist(); prompt(b); assert.equal(sid(b), 'sr'); assert.equal(ev(b, 'srlater'), false);
    if (how == 'later') press(b, 'srlater'); else if (how == 'x') press(b, 'shx'); else if (how == 'esc') b.esc(); else b.back(); b.flush();
    closed(b, h0); assert.equal(ev(b, 'srlater'), true, how); assert.ok(ev(b, 'srlast') > 0); assert.equal(ev(b, 'finSchedRemind(S.fin,today()).length') > 0, true, 'nothing was recorded');
    ev(b, 'S.rem.srShown=null'); prompt(b); assert.equal(b.T.SH, null, 'srlater holds the prompt back');
    ev(b, 'srlast=Date.now()-WAGAP-1'); prompt(b); assert.equal(sid(b), 'sr', 'after WAGAP it comes back'); noErr(b);
  }
});
t('(e) Escape closes it with typed data (like the X); the backdrop bounces while an amount is typed and closes a clean reminder', () => {
  let b = app([SC()]); const h0 = b.hist(); prompt(b); ty(b, 'sr_amt', '12345'); b.dom.dispatchClick(b.dom.qs('.shb')[0]); b.flush(); assert.equal(sid(b), 'sr', 'bounced'); assert.equal(ev(b, 'srlater'), false);
  b.esc(); b.flush(); closed(b, h0); assert.equal(ev(b, 'srlater'), true);
  b = app([SC()]); prompt(b); b.dom.dispatchClick(b.dom.qs('.shb')[0]); b.flush(); assert.equal(b.T.SH, null); assert.equal(ev(b, 'srlater'), true); noErr(b);
});
t('(f) typed amount, account and checkbox survive a repaint of the open reminder', () => {
  const b = app([SC()]); prompt(b); ty(b, 'sr_amt', '4321'); b.set('sr_acct', '2'); b.el('sr_fc').checked = true; ev(b, 'shRedraw()'); b.flush();
  assert.equal(b.el('sr_amt').value, '4321'); assert.equal(b.el('sr_acct').value, '2'); assert.equal(b.el('sr_fc').checked, true); noErr(b);
});
t('(g) rqprompt never opens over a sheet: with a sheet open it does nothing, and the reminder is not marked as shown', () => {
  const b = app([SC()]); b.click('finadd'); b.flush(); assert.equal(sid(b), 'fnAcc'); ty(b, 'fin_name', 'Typed'); prompt(b); assert.equal(sid(b), 'fnAcc'); assert.equal(b.el('fin_name').value, 'Typed'); assert.ok(!ev(b, 'S.rem&&S.rem.srShown'));
  b.esc(); b.flush(); prompt(b); assert.equal(sid(b), 'sr', 'the next prompt (after the sheet closed) opens it'); noErr(b);
});
t('(g) Schedules "post now" (scpost) while a sheet the user is typing in is open: the form keeps its text, the reminder waits and opens when that sheet closes', () => {
  for (const how of ['x', 'esc', 'back']) {
    const b = app([SC()]); b.click('finadd'); b.flush(); ty(b, 'fin_name', 'Typed'); const h0 = b.hist();
    b.click('scpost', { id: '1' }); b.flush(); noErr(b);
    assert.equal(sid(b), 'fnAcc', 'the open sheet is not replaced'); assert.equal(b.el('fin_name').value, 'Typed'); assert.equal(b.hist(), h0); assert.equal(b.dom.qs('#shm').length, 1); assert.equal(ev(b, 'JSON.stringify(srPend)'), '{"id":1,"date":"' + ev(b, 'finSchedPending(S.fin.sched[0])') + '"}');
    if (how == 'x') press(b, 'shx'); else if (how == 'esc') b.esc(); else b.back(); b.flush(); noErr(b);
    assert.equal(sid(b), 'sr', how + ': the reminder appears after the sheet closed'); assert.equal(ev(b, 'srPend'), null); assert.equal(b.hist(), h0, 'one entry (the old one was released)'); assert.ok(b.sheet().includes('>Power</h3>'));
    press(b, 'srlater'); assert.equal(b.T.SH, null);
  }
});
t('(g) a pending reminder is dropped when it was handled meanwhile, and survives a sheet that is only replaced (nav)', () => {
  let b = app([SC()]); b.click('finadd'); b.flush(); b.click('scpost', { id: '1' }); b.flush(); ev(b, 'finSchedSkip(S.fin,S.fin.sched[0],srPend.date)'); b.esc(); b.flush(); assert.equal(b.T.SH, null, 'nothing to remind'); assert.equal(ev(b, 'srPend'), null);
  b = app([SC()]); b.click('finadd'); b.flush(); b.click('scpost', { id: '1' }); b.flush(); ev(b, "shClose('nav','m')"); assert.ok(ev(b, 'srPend') != null, 'a replace (nav) does not release it at once'); assert.equal(b.T.SH, null); b.flush(); assert.equal(sid(b), 'sr', 'the retry timer (not the close) opens it once nothing blocks'); assert.equal(ev(b, 'srPend'), null); noErr(b);
});
t('(g) Today remdone for a payment and the forecast row (finfcev) open the reminder sheet when no sheet is open, and wait when one is', () => {
  const b = app([SC()]); const sc = ev(b, 'finSchedPending(S.fin.sched[0])'); b.click('finfcev', { id: '1', d: sc }); b.flush(); noErr(b); assert.equal(sid(b), 'sr'); press(b, 'srlater');
  b.click('finadd'); b.flush(); b.click('finfcev', { id: '1', d: sc }); b.flush(); assert.equal(sid(b), 'fnAcc'); assert.ok(ev(b, 'srPend') != null); b.esc(); b.flush(); assert.equal(sid(b), 'sr'); noErr(b);
  assert.ok(js.includes("if(g=='p'){const sc=S.fin&&S.fin.sched.find(x=>x.id==row.id);if(sc)srShow(sc,row.date);return}"), 'remdone still goes through srShow, which defers');
});
t('(h) opening the reminder is not blocked by a closed sheet that is still fading out, and rqprompt closes a reminder that is no longer valid', () => {
  const b = app([SC()]); b.click('finadd'); b.flush(); b.esc(); prompt(b); assert.equal(sid(b), 'sr');
  ev(b, 'S.fin.sched[0].paused=true'); prompt(b); assert.equal(b.T.SH, null); assert.equal(ev(b, 'srcur'), null); noErr(b);
});
console.log(n + ' tests passed');
