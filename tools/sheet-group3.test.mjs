/* Dev-only test (forma-v198, bottom sheet group 3, part A): every Finance panel that finMount renders (account, transaction and transfer with the split editor, reconcile,
   Import CSV, scheduled payment, debt wizard, debt detail, rule editor, categories and groups) is a panel of the bottom sheet (#shroot). The REAL index.html script boots in a vm
   with a real element tree under #shroot (tools/sheet-harness.mjs); the tests click real buttons, type values through input/change events, press Escape, go Back through popstate,
   resize the visual viewport and read the winning CSS. Run: node tools/sheet-group3.test.mjs */
import { assert, boot, base, noErr, html, js, cssText } from './sheet-harness.mjs';
import { parseCss } from './css-cascade-report.mjs';
let n = 0;
const t = (name, f) => { try { f() } catch (e) { e.message = name + ': ' + e.message; throw e } n++; console.log('ok - ' + name) };

const FIN = (o = {}) => Object.assign({
  cur: 'COP',
  accounts: [
    { id: 1, name: 'Bancolombia', type: 'checking', start: 1000000, startDate: '2026-01-01', onBudget: true, order: 0 },
    { id: 2, name: 'Nu', type: 'savings', start: 500000, startDate: '2026-01-01', onBudget: true, order: 1 },
    { id: 3, name: 'Visa', type: 'credit', start: 0, limit: 5000000, startDate: '2026-01-01', onBudget: true, order: 2 },
  ],
  tx: [
    { id: 1, date: '2026-12-02', acct: 1, cat: null, amt: 3000000, payee: 'Salary' },
    { id: 2, date: '2026-12-03', acct: 1, cat: null, amt: -15754, payee: 'Cafe' },
    { id: 3, date: '2026-11-04', acct: 1, cat: null, amt: -80000, payee: 'Market' },
  ],
}, o);
const fin = (o, lang) => { const b = boot(base({ fin: FIN(o), sec: 'finance', subOf: { finance: 'accounts' } }), lang); b.T.goSection('finance'); b.flush(); noErr(b); return b };
const ev = (b, c) => b.T.ev(c);
const sh = b => b.dom.byId('shm');
const q1 = (b, sel) => b.dom.qs('#shm ' + sel)[0] || null;
const press = (b, a, sel = '') => { const e = q1(b, '[data-a="' + a + '"]' + sel); assert.ok(e, 'button ' + a + ' is in the sheet'); b.clickEl(e) };
const ty = (b, id, v) => { b.set(id, v); b.fire('input', b.el(id)); b.flush() };
const chg = (b, id, v) => { b.set(id, v); b.fire('change', b.el(id)); b.flush() };
const backdrop = b => { b.dom.dispatchClick(b.dom.qs('.shb')[0]); b.flush() };
const fresh = b => { b.flush(); assert.equal(ev(b, 'finPk()'), ''); assert.equal(b.T.SH, null, 'sheet closed'); assert.equal(ev(b, 'finDelArm'), 0); assert.equal(ev(b, '[finEd,finTx,finMg,finSc,finRl,finRc,finIm,finDb,finDd].every(x=>x===null)'), true, 'every Finance state is cleared'); };
const sid = b => b.T.SH && b.T.SH.id;
const open = (b, a, x) => { const h0 = b.hist(); b.click(a, x); b.flush(); assert.equal(b.hist(), h0 + 1, a + ': one history entry'); noErr(b); return h0 };
const closeBy = (b, how) => { if (how == 'x') press(b, 'shx'); else if (how == 'esc') b.esc(); else if (how == 'back') b.back(); else if (how == 'cancel') press(b, 'finx'); b.flush() };
const CATS = b => ev(b, 'JSON.stringify(S.fin.cats.map(c=>c.name))');
const PANELS = [['finadd', 'fnAcc', 'New account'], ['txadd', 'fnTx', 'New transaction'], ['xfadd', 'fnTx', 'New transfer'], ['imopen', 'fnIm', 'Import CSV'], ['scadd', 'fnSc', 'Scheduled payment'], ['dbadd', 'fnDb', 'Add debt'], ['rladd', 'fnRl', 'New rule'], ['fincats', 'fnMg', 'Categories']];

/* ================================ all panels live on the sheet ================================ */
for (const [a, id, title] of PANELS) {
  t('(a) ' + a + ' opens ' + id + ' on the bottom sheet: no .glgm, one history entry, title, sticky footer outside the scrolling body; X, Escape, history Back and Cancel close and clear every Finance state', () => {
    for (const how of ['x', 'esc', 'back', 'cancel']) {
      if (how == 'cancel' && !['finadd', 'txadd', 'xfadd', 'imopen', 'scadd', 'dbadd', 'rladd'].includes(a)) continue;
      const b = fin(); const h0 = open(b, a); assert.equal(sid(b), id); const h = b.sheet();
      assert.ok(h.includes('data-ov="sheet"') && h.includes('>' + title + '</h3>') && h.includes('data-a="shx"'), a + ' title and X');
      assert.ok(!h.includes('glgm') && !h.includes('class="gx"') && !h.includes('fpin'), 'no old overlay markup');
      const f = q1(b, '#shf'), c = q1(b, '#shc'); assert.ok(f && c && !c.contains(f) && f.children.length >= 1, 'the footer is a sibling of the scrolling body, with buttons');
      assert.equal(b.dom.qs('#finroot').length, 0); assert.ok(b.htmlCls.has('glgo'), 'scroll lock'); assert.equal(b.T.hd, 1);
      closeBy(b, how); assert.equal(b.hist(), h0, a + '/' + how + ': history back where it was'); fresh(b); assert.ok(!b.htmlCls.has('glgo')); noErr(b);
    }
  });
}
t('(a) the old overlay is gone: no #finroot root, and the old lists no longer name it', () => {
  assert.ok(!html.includes('id="finroot"') && !js.includes('#finroot'), 'nothing names #finroot any more');
  assert.ok(!/finMount[^\n]*glgm/.test(js.slice(js.indexOf('function finMount('), js.indexOf('function finMount(') + 1500)));
});
t('(a) Reconcile and the debt detail open from their real actions and close the same four ways', () => {
  for (const how of ['x', 'esc', 'back']) {
    let b = fin(); const h0 = open(b, 'rcopen', { id: '1' }); assert.equal(sid(b), 'fnRc'); assert.ok(b.sheet().includes('>Reconcile</h3>') && q1(b, '#shf [data-a="finx"]')); closeBy(b, how); assert.equal(b.hist(), h0); fresh(b);
    b = fin(); debt(b); const g0 = open(b, 'ddopen', { id: '4' }); assert.equal(sid(b), 'fnDd'); assert.ok(b.sheet().includes('>Car loan</h3>')); closeBy(b, how); assert.equal(b.hist(), g0); fresh(b); noErr(b);
  }
});
/* a debt through the real wizard (3 steps), used by the detail tests */
function debt(b, name = 'Car loan', o = {}) {
  b.click('dbadd'); b.flush(); ty(b, 'db_name', name); ty(b, 'db_orig', o.orig || '1000000'); press(b, 'dbnext');
  press(b, 'dbmeth', '[data-v="none"]'); ty(b, 'db_term', o.term || '10'); ty(b, 'db_inst', o.inst || '100000'); press(b, 'dbnext'); press(b, 'dbsave'); b.flush();
  assert.equal(ev(b, 'S.fin.accounts.filter(a=>a.debt).length'), 1, 'debt saved'); assert.equal(b.T.SH, null);
}

/* ================================ dirty rules ================================ */
t('(b) backdrop and swipe bounce when typed data is unsaved (account, transaction, schedule, rule, debt), and close a clean panel; X, Escape and Back still close', () => {
  for (const [a, id, f, v] of [['finadd', 'fin_name', 'fin_name', 'Savings'], ['txadd', 'fnTx', 'fin_tam', '500'], ['scadd', 'fnSc', 'sc_name', 'Rent'], ['rladd', 'fnRl', 'rl_cv0', 'Exito'], ['dbadd', 'fnDb', 'db_name', 'Loan']]) {
    let b = fin(); open(b, a); backdrop(b); assert.equal(b.T.SH, null, a + ': a clean panel closes on the backdrop'); fresh(b);
    for (const how of ['bd', 'swipe']) { b = fin(); open(b, a); ty(b, f, v); if (how == 'bd') backdrop(b); else assert.equal(ev(b, "shTryClose('m','swipe')"), false); assert.ok(b.T.SH, a + ' ' + how + ' bounces'); assert.equal(b.el(f).value, v, 'typed value kept'); }
    for (const how of ['x', 'esc', 'back']) { b = fin(); const h0 = open(b, a); ty(b, f, v); closeBy(b, how); assert.equal(b.T.SH, null, a + ' ' + how); assert.equal(b.hist(), h0); fresh(b); }
  }
});
t('(b) a typed value that moved into the draft (a redraw happened) still counts as unsaved; the import wizard is dirty once a file is loaded; the detail and the category list only count typed fields', () => {
  let b = fin(); open(b, 'txadd'); ty(b, 'fin_tam', '700'); press(b, 'splstart'); assert.equal(ev(b, 'finTx.amt'), '700'); backdrop(b); assert.ok(b.T.SH, 'draft differs from the opening state');
  b = fin(); open(b, 'imopen'); backdrop(b); assert.equal(b.T.SH, null);
  b = fin(); open(b, 'imopen'); ev(b, "finImLoad(1,'Date,Description,Amount\\n2026-12-01,Cafe,-1000\\n','a.csv')"); b.flush(); backdrop(b); assert.ok(b.T.SH, 'a loaded file bounces');
  b = fin(); debt(b); open(b, 'ddopen', { id: '4' }); backdrop(b); assert.equal(b.T.SH, null, 'detail with nothing typed closes on the backdrop');
  b = fin(); open(b, 'fincats'); backdrop(b); assert.equal(b.T.SH, null, 'the category list closes on the backdrop');
  b = fin(); open(b, 'fincats'); press(b, 'fgadd', '[data-ty="grp"]'); b.flush(); assert.equal(b.T.SH.view, 'e'); backdrop(b); assert.equal(b.T.SH, null, 'an untouched edit form closes'); b = fin(); open(b, 'fincats'); press(b, 'fgadd', '[data-ty="grp"]'); b.flush(); ty(b, 'fin_mgn', 'Fun'); backdrop(b); assert.ok(b.T.SH, 'a typed name bounces');
});

/* ================================ redraw keeps values, scroll, focus and caret ================================ */
t('(c) a full redraw (finMount(true,true)) keeps typed values, native date inputs, the checkbox, scrollTop, focus and caret on the account form', () => {
  const b = fin(); open(b, 'finedit', { id: '3' }); assert.equal(sid(b), 'fnAcc');
  ty(b, 'fin_name', 'Visa gold'); b.set('fin_date', '2026-03-05'); b.set('fin_notes', 'note a'); const on = b.el('fin_on'); on.checked = false;
  q1(b, '#shc').scrollTop = 140; const inp = b.el('fin_lim'); inp.focus(); b.set('fin_lim', '1234567'); inp.selectionStart = 2; inp.selectionEnd = 4;
  ev(b, 'finMount(true,true)'); b.flush();
  assert.equal(b.el('fin_name').value, 'Visa gold'); assert.equal(b.el('fin_date').value, '2026-03-05'); assert.equal(b.el('fin_notes').value, 'note a'); assert.equal(b.el('fin_on').checked, false);
  assert.equal(b.el('fin_lim').value, '1234567'); assert.equal(q1(b, '#shc').scrollTop, 140); assert.equal(b.dom.active, b.el('fin_lim'), 'focus stays'); assert.equal([b.el('fin_lim').selectionStart, b.el('fin_lim').selectionEnd].join(), '2,4', 'caret stays'); noErr(b);
});
t('(c) the delete arm redraws the account form without losing typed values; the type select stays in step with the credit fields', () => {
  const b = fin(); open(b, 'finedit', { id: '1' }); ty(b, 'fin_name', 'Bancolombia 2'); chg(b, 'fin_type', 'credit'); ty(b, 'fin_lim', '900000');
  press(b, 'findel'); assert.equal(ev(b, 'finDelArm'), 1); assert.ok(b.sheet().includes('Tap again to delete'));
  assert.equal(b.el('fin_name').value, 'Bancolombia 2'); assert.equal(b.el('fin_type').value, 'credit'); assert.equal(b.el('fin_lim').value, '900000');
  assert.ok(!/id="fin_cc" hidden/.test(b.sheet()) && /id="fin_sb" hidden/.test(b.sheet()), 'the credit block is the visible one after the redraw'); noErr(b);
});
t('(c) transaction: type toggle, split rows and category editor keep the typed amount, date, notes, split amounts, scroll, focus and caret', () => {
  const b = fin(); open(b, 'txadd'); ty(b, 'fin_tp', 'Gym'); ty(b, 'fin_tam', '600'); b.set('fin_td', '2026-12-09'); ty(b, 'fin_tn', 'monthly');
  press(b, 'txkind', '[data-v="in"]'); assert.equal(ev(b, 'finTx.kind'), 'in'); assert.equal(b.el('fin_tam').value, '600'); assert.equal(b.el('fin_td').value, '2026-12-09'); assert.equal(b.el('fin_tn').value, 'monthly');
  press(b, 'splstart'); assert.ok(b.el('fin_sa0') && b.el('fin_sa1')); ty(b, 'fin_sa1', '250'); q1(b, '#shc').scrollTop = 99; const e = b.el('fin_sn1'); e.focus(); b.set('fin_sn1', 'abcdef'); e.selectionStart = 1; e.selectionEnd = 3;
  press(b, 'spladd'); assert.ok(b.el('fin_sa2')); assert.equal(b.el('fin_sa1').value, '250'); assert.equal(b.el('fin_tam').value, '600'); assert.equal(b.el('fin_sn1').value, 'abcdef'); assert.equal(q1(b, '#shc').scrollTop, 99);
  const sn = b.el('fin_sn1'); sn.focus(); sn.selectionStart = 1; sn.selectionEnd = 3; ev(b, 'finMount(true,true)'); b.flush(); assert.equal(b.dom.active, b.el('fin_sn1'), 'focus stays on the note field'); assert.equal([b.el('fin_sn1').selectionStart, b.el('fin_sn1').selectionEnd].join(), '1,3', 'caret stays'); noErr(b);
  ty(b, 'fin_sa0', '350'); ty(b, 'fin_sa2', '0'); assert.equal(q1(b, '#fin_rem').textContent, ev(b, 'finAmtStr(0)'), 'remaining to assign updates live: 600 - 350 - 250'); assert.equal(b.el('fin_sa0').value, '350'); assert.equal(b.el('fin_sa1').value, '250');
});
t('(c) schedule: frequency and mode toggles redraw with the typed name, amount and native start date kept', () => {
  const b = fin(); open(b, 'scadd'); ty(b, 'sc_name', 'Rent'); ty(b, 'sc_amt', '800'); b.set('sc_start', '2026-12-15'); chg(b, 'sc_freq', 'week');
  assert.ok(b.sheet().includes('Repeat on')); assert.equal(b.el('sc_name').value, 'Rent'); assert.equal(b.el('sc_amt').value, '800'); assert.equal(b.el('sc_start').value, '2026-12-15');
  press(b, 'scmode', '[data-v="remind"]'); assert.equal(ev(b, 'finSc.mode'), 'remind'); assert.equal(b.el('sc_name').value, 'Rent'); assert.equal(b.el('sc_start').value, '2026-12-15'); noErr(b);
});
t('(c) rule: adding a condition and an action, and the AND/OR switch, keep the typed values of the other rows', () => {
  const b = fin(); open(b, 'rladd'); ty(b, 'rl_cv0', 'Exito'); press(b, 'rlcadd'); assert.ok(b.el('rl_cv1')); assert.equal(b.el('rl_cv0').value, 'Exito'); ty(b, 'rl_cv1', 'Cafe');
  press(b, 'rlop', '[data-v="or"]'); assert.equal(ev(b, 'finRl.op'), 'or'); assert.equal(b.el('rl_cv0').value, 'Exito'); assert.equal(b.el('rl_cv1').value, 'Cafe');
  press(b, 'rlaadd'); assert.ok(b.el('rl_av1')); assert.equal(b.el('rl_cv1').value, 'Cafe'); chg(b, 'rl_cf1', 'amount'); assert.ok(b.el('rl_cv1') && b.sheet().includes('Direction')); assert.equal(b.el('rl_cv0').value, 'Exito'); noErr(b);
});
t('(c) reconcile: the statement balance and the native date survive toggling a transaction cleared', () => {
  const b = fin(); open(b, 'rcopen', { id: '1' }); ty(b, 'rc_bal', '1234'); b.set('rc_date', '2026-12-05'); const dot = q1(b, '[data-a="rcst"]'); assert.ok(dot); b.clickEl(dot);
  assert.equal(b.el('rc_bal').value, '1234'); assert.equal(b.el('rc_date').value, '2026-12-05'); assert.equal(ev(b, 'finRc.bal'), '1234'); noErr(b);
});

/* ================================ nested panels: Back instead of stacking ================================ */
t('(d) transaction -> "Create schedule from this transaction": the content is replaced with a Back button (one history entry); Back returns to the transaction with its typed values', () => {
  const b = fin(); const h0 = open(b, 'txedit', { id: '2' }); assert.equal(sid(b), 'fnTx'); assert.ok(!b.sheet().includes('data-a="shback"'));
  ty(b, 'fin_tp', 'Cafe Central'); ty(b, 'fin_tam', '16000'); b.set('fin_td', '2026-12-04'); ty(b, 'fin_tn', 'with milk');
  press(b, 'sctx'); assert.equal(sid(b), 'fnSc'); assert.equal(b.T.SH.stk.length, 1); assert.ok(b.sheet().includes('data-a="shback"') && b.sheet().includes('>Scheduled payment</h3>')); assert.equal(b.hist(), h0 + 1, 'still one history entry'); assert.equal(ev(b, 'finTx'), null);
  assert.equal(b.el('sc_name').value, 'Cafe Central', 'the schedule form starts from the transaction'); assert.equal(b.dom.qs('#shm').length, 1, 'one sheet, not two');
  press(b, 'shback'); assert.equal(sid(b), 'fnTx'); assert.equal(ev(b, 'finSc'), null); assert.equal(b.T.SH.stk.length, 0); assert.equal(b.hist(), h0 + 1);
  assert.equal(b.el('fin_tp').value, 'Cafe Central'); assert.equal(b.el('fin_tam').value, '16000'); assert.equal(b.el('fin_td').value, '2026-12-04'); assert.equal(b.el('fin_tn').value, 'with milk');
  assert.equal(ev(b, 'finTx.id'), 2, 'the draft is the same transaction'); backdrop(b); assert.ok(b.T.SH, 'the restored draft is still dirty'); press(b, 'shx'); assert.equal(b.hist(), h0); fresh(b); assert.equal(ev(b, 'S.fin.tx.find(x=>x.id==2).payee'), 'Cafe', 'nothing was saved'); noErr(b);
});
t('(d) transaction -> schedule: the history Back closes both at once (the stack is dropped), and saving the schedule closes the sheet', () => {
  let b = fin(); const h0 = open(b, 'txedit', { id: '2' }); press(b, 'sctx'); b.back(); assert.equal(b.T.SH, null); assert.equal(b.hist(), h0); fresh(b);
  b = fin(); open(b, 'txedit', { id: '2' }); press(b, 'sctx'); ty(b, 'sc_name', 'Coffee plan'); press(b, 'scsave'); b.flush(); assert.equal(b.T.SH, null); fresh(b); assert.equal(ev(b, 'S.fin.sched.length'), 1); assert.equal(ev(b, 'S.fin.sched[0].name'), 'Coffee plan'); noErr(b);
});
t('(d) debt detail -> Edit opens the wizard with Back to the detail; the pay panel typed there is still open and filled after Back', () => {
  const b = fin(); debt(b); const h0 = open(b, 'ddpay', { id: '4' }); assert.equal(sid(b), 'fnDd'); assert.equal(ev(b, "finDd.panel"), 'pay'); ty(b, 'dd_amt', '55000'); b.set('dd_date', '2026-12-10');
  press(b, 'ddedit'); assert.equal(sid(b), 'fnDb'); assert.equal(b.T.SH.stk.length, 1); assert.ok(b.sheet().includes('>Edit debt</h3>') && b.sheet().includes('data-a="shback"')); assert.equal(b.hist(), h0 + 1); ty(b, 'db_name', 'Car loan 2');
  press(b, 'shback'); assert.equal(sid(b), 'fnDd'); assert.equal(ev(b, 'finDb'), null); assert.equal(ev(b, "finDd.panel"), 'pay'); assert.equal(b.el('dd_amt').value, '55000'); assert.equal(b.el('dd_date').value, '2026-12-10');
  assert.equal(ev(b, 'S.fin.accounts.find(a=>a.id==4).name'), 'Car loan', 'the edit was discarded'); assert.equal(b.hist(), h0 + 1); press(b, 'shx'); assert.equal(b.hist(), h0); fresh(b); noErr(b);
});
t('(d) debt detail -> Edit -> Save debt saves, closes everything, and leaves one history entry less', () => {
  const b = fin(); debt(b); const h0 = open(b, 'ddopen', { id: '4' }); press(b, 'ddedit'); ty(b, 'db_name', 'Car loan B'); press(b, 'dbnext'); press(b, 'dbnext'); press(b, 'dbsave'); b.flush();
  assert.equal(b.T.SH, null); assert.equal(b.hist(), h0); fresh(b); assert.equal(ev(b, 'S.fin.accounts.find(a=>a.id==4).name'), 'Car loan B'); noErr(b);
});
t('(d) an account that is a debt opens the wizard, a schedule of a debt opens the wizard: no stack, Back is absent', () => {
  const b = fin(); debt(b); open(b, 'finedit', { id: '4' }); assert.equal(sid(b), 'fnDb'); assert.ok(!b.sheet().includes('data-a="shback"') && b.T.SH.stk.length == 0); press(b, 'shx'); fresh(b);
  const sc = ev(b, 'S.fin.sched.find(s=>s.debt!=null)'); if (sc) { open(b, 'scedit', { id: String(sc.id) }); assert.equal(sid(b), 'fnDb'); press(b, 'shx'); fresh(b) } noErr(b);
});

/* ================================ steps inside one sheet ================================ */
t('(e) debt wizard: Next and Back change the step inside the same sheet (one history entry, no stack); typed values, the native due date and the switch survive every step; the header arrow goes back a step', () => {
  const b = fin(); const h0 = open(b, 'dbadd'); const unit = sh(b);
  ty(b, 'db_name', 'Bike'); ty(b, 'db_who', 'Ana'); ty(b, 'db_orig', '2000000'); ty(b, 'db_bal', '1500000'); assert.equal(b.T.SH.view, 's0'); assert.ok(b.sheet().includes('Step 1 of 3') && !b.sheet().includes('data-a="shback"'));
  press(b, 'dbnext'); assert.equal(b.T.SH.view, 's1'); assert.equal(sh(b), unit, 'same sheet element'); assert.equal(b.hist(), h0 + 1); assert.equal(b.T.SH.stk.length, 0); assert.ok(b.sheet().includes('Step 2 of 3') && b.sheet().includes('data-a="shback"'), 'the header arrow appears from step 2');
  press(b, 'dbmeth', '[data-v="none"]'); ty(b, 'db_term', '12'); ty(b, 'db_inst', '125000'); press(b, 'dbnext'); assert.equal(b.T.SH.view, 's2'); assert.ok(b.sheet().includes('Step 3 of 3') && b.sheet().includes('data-a="dbsave"') && !b.sheet().includes('data-a="dbnext"'));
  b.set('db_due', '2027-01-20'); ty(b, 'db_pday', '20'); const sw = b.el('db_sch'); sw.checked = false; ev(b, 'finMount(true,true)'); b.flush(); assert.equal(b.el('db_due').value, '2027-01-20'); assert.equal(b.el('db_sch').checked, false, 'the switch survives a redraw');
  press(b, 'shback'); assert.equal(b.T.SH.view, 's1'); assert.equal(b.el('db_term').value, '12'); assert.equal(b.el('db_inst').value, '125000'); press(b, 'dbback'); assert.equal(b.T.SH.view, 's0'); assert.equal(b.el('db_name').value, 'Bike'); assert.equal(b.el('db_who').value, 'Ana'); assert.equal(b.el('db_orig').value, '2000000'); assert.equal(b.el('db_bal').value, '1500000');
  press(b, 'dbnext'); press(b, 'dbnext'); assert.equal(b.el('db_due').value, '2027-01-20', 'the date typed on step 3 is still there'); assert.equal(b.hist(), h0 + 1); press(b, 'dbsave'); b.flush(); assert.equal(b.T.SH, null); assert.equal(b.hist(), h0); fresh(b);
  assert.equal(ev(b, 'S.fin.accounts.some(a=>a.name=="Bike"&&a.debt)'), true); noErr(b);
});
t('(e) debt wizard: a validation error on a later step jumps back to the step with the bad field and keeps the typed values', () => {
  const b = fin(); open(b, 'dbadd'); ty(b, 'db_orig', '1000'); press(b, 'dbnext'); press(b, 'dbnext'); press(b, 'dbsave'); assert.equal(sid(b), 'fnDb'); assert.equal(b.T.SH.view, 's0', 'the name is missing: step 1'); assert.ok(b.sheet().includes('role="alert"')); assert.equal(b.el('db_orig').value, '1000'); noErr(b);
});
const CSV = 'Date,Description,Amount\n2026-12-01,Cafe,-1500\n2026-12-02,Salary,2000000\n2026-12-03,Gym,-90000\n';
t('(e) Import CSV: file -> map -> review inside one sheet (one history entry, no stack); Back from review returns to the map with the mapping; Import closes and lands on Transactions', () => {
  const b = fin(); const h0 = open(b, 'imopen'); const unit = sh(b); assert.equal(b.T.SH.view, 'pick'); assert.ok(b.sheet().includes('data-a="imfile"') && b.sheet().includes('id="im_acct"'));
  ev(b, 'finImAcct=1'); ev(b, `finImLoad(1,${JSON.stringify(CSV)},'bank.csv')`); b.flush(); assert.equal(b.T.SH.view, 'map'); assert.equal(sh(b), unit); assert.equal(b.hist(), h0 + 1); assert.ok(b.sheet().includes('id="im_date"') && b.sheet().includes('bank.csv'));
  chg(b, 'im_fmt', 'ymd'); assert.equal(ev(b, 'finIm.fmt'), 'ymd'); press(b, 'imrev'); assert.equal(b.T.SH.view, 'review'); assert.equal(sh(b), unit); assert.equal(b.hist(), h0 + 1); assert.equal(b.T.SH.stk.length, 0); assert.ok(b.sheet().includes('data-a="imgo"') && b.sheet().includes('data-a="shback"'));
  press(b, 'shback'); assert.equal(b.T.SH.view, 'map'); assert.equal(b.el('im_fmt').value, 'ymd', 'the chosen format is still selected'); press(b, 'imrev'); press(b, 'imback'); assert.equal(b.T.SH.view, 'map'); press(b, 'imrev');
  const before = ev(b, 'S.fin.tx.length'); press(b, 'imgo'); b.flush(); assert.equal(b.T.SH, null); assert.equal(b.hist(), h0); fresh(b); assert.equal(ev(b, 'S.fin.tx.length'), before + 3); assert.equal(ev(b, 'finTxF.acct'), 1); noErr(b);
});
t('(e) Import CSV: the mapping selects, the header checkbox and the date format survive a redraw; typing nothing else is lost when the mode switches', () => {
  const b = fin(); open(b, 'imopen'); ev(b, `finImLoad(1,${JSON.stringify(CSV)},'bank.csv')`); b.flush(); chg(b, 'im_payee', '1'); chg(b, 'im_fmt', 'dmy'); press(b, 'immode', '[data-v="dc"]');
  assert.equal(ev(b, "finIm.mode"), 'dc'); assert.equal(b.el('im_payee').value, '1'); assert.equal(b.el('im_fmt').value, 'dmy'); const h = b.el('im_hdr'); h.checked = false; b.fire('change', h); b.flush(); assert.equal(ev(b, 'finIm.hdr'), false); assert.equal(b.el('im_hdr').checked, false); noErr(b);
});

/* ================================ validation and saving are unchanged ================================ */
t('(f) account: credit card days outside 1 to 31 are refused with the same messages and the typed values stay; a valid card saves and closes', () => {
  const b = fin(); const h0 = open(b, 'finadd'); ty(b, 'fin_name', 'Mastercard'); chg(b, 'fin_type', 'credit'); ty(b, 'fin_lim', '3000000'); ty(b, 'fin_used', '100000'); ty(b, 'fin_pay', '15'); ty(b, 'fin_cut', '32'); press(b, 'finsave');
  assert.equal(sid(b), 'fnAcc'); assert.ok(b.sheet().includes('Statement closing day must be 1 to 31.')); assert.equal(b.el('fin_cut').value, '32'); assert.equal(b.el('fin_name').value, 'Mastercard'); assert.equal(b.el('fin_lim').value, '3000000'); assert.equal(b.dom.active, b.el('fin_cut'), 'focus goes to the bad field');
  ty(b, 'fin_pay', '0'); ty(b, 'fin_cut', '5'); press(b, 'finsave'); assert.ok(b.sheet().includes('Payment due day must be 1 to 31.')); assert.equal(b.dom.active, b.el('fin_pay'));
  ty(b, 'fin_pay', '15'); ty(b, 'fin_lim', 'abc'); press(b, 'finsave'); assert.ok(b.sheet().includes('Enter a valid credit limit.')); ty(b, 'fin_lim', '3000000'); ty(b, 'fin_name', ''); press(b, 'finsave'); assert.ok(b.sheet().includes('Enter an account name.'));
  ty(b, 'fin_name', 'Mastercard'); press(b, 'finsave'); b.flush(); assert.equal(b.T.SH, null); assert.equal(b.hist(), h0); const a = ev(b, 'S.fin.accounts.find(x=>x.name=="Mastercard")'); assert.ok(a && a.type == 'credit' && a.limit == 300000000 && a.payDay == 15 && a.cutDay == 5); fresh(b); noErr(b);
});
t('(f) account: the starting balance is validated and saved as before; the regular account saves with its date and the On budget switch', () => {
  const b = fin(); open(b, 'finadd'); ty(b, 'fin_name', 'Piggy'); ty(b, 'fin_start', 'x1'); press(b, 'finsave'); assert.ok(b.sheet().includes('Enter a valid amount.')); ty(b, 'fin_start', '250000'); b.set('fin_date', '2026-02-02'); b.el('fin_on').checked = false; press(b, 'finsave'); b.flush();
  const a = ev(b, 'S.fin.accounts.find(x=>x.name=="Piggy")'); assert.ok(a && a.start == 25000000 && a.startDate == '2026-02-02' && a.onBudget === false); noErr(b);
});
t('(f) transfer: the same account on both sides is refused, an amount of zero too; a valid transfer saves two linked transactions', () => {
  const b = fin(); const h0 = open(b, 'xfadd'); assert.ok(b.el('fin_xf') && b.el('fin_xt')); ev(b, 'finTx.to=finTx.from'); ev(b, 'finMount(true,true)'); b.flush(); ty(b, 'fin_tam', '1000'); press(b, 'txsave'); assert.ok(b.sheet().includes('Cannot be the same account.') && sid(b) == 'fnTx');
  chg(b, 'fin_xt', '2'); chg(b, 'fin_xf', '1'); ty(b, 'fin_tam', '0'); press(b, 'txsave'); assert.ok(b.sheet().includes('Amount cannot be zero.')); ty(b, 'fin_tam', '75000'); const n0 = ev(b, 'S.fin.tx.length'); press(b, 'txsave'); b.flush();
  assert.equal(b.T.SH, null); assert.equal(b.hist(), h0); assert.equal(ev(b, 'S.fin.tx.length'), n0 + 2); const L = ev(b, 'S.fin.tx.slice(-2).map(x=>x.amt).sort((a,c)=>a-c)'); assert.equal(L[0], -7500000); assert.equal(L[1], 7500000); noErr(b);
});
t('(f) transaction: an expense saves with its payee and amount; a split must be fully assigned (remainder message), then saves its lines', () => {
  const b = fin(); open(b, 'txadd'); ty(b, 'fin_tp', 'Market'); ty(b, 'fin_tam', '100'); press(b, 'splstart'); ty(b, 'fin_sa0', '60'); ty(b, 'fin_sa1', '30'); press(b, 'txsave'); assert.ok(b.sheet().includes('Remaining to assign must be 0.')); assert.equal(b.el('fin_sa0').value, '60'); assert.equal(b.el('fin_sa1').value, '30'); assert.equal(sid(b), 'fnTx');
  press(b, 'splrest', '[data-i="1"]'); assert.equal(b.el('fin_sa1').value, ev(b, 'finAmtStr(4000)')); assert.equal(b.el('fin_sa0').value, '60'); const n0 = ev(b, 'S.fin.tx.length'); press(b, 'txsave'); b.flush(); assert.equal(b.T.SH, null);
  const x = ev(b, 'S.fin.tx[S.fin.tx.length-1]'); assert.equal(ev(b, 'S.fin.tx.length'), n0 + 1); assert.equal(x.payee, 'Market'); assert.equal(x.subs.length, 2); noErr(b);
  const c = fin(); open(c, 'txadd'); ty(c, 'fin_tp', 'Tea'); ty(c, 'fin_tam', '2500'); b.set; press(c, 'txsave'); c.flush(); assert.equal(c.T.SH, null); assert.equal(ev(c, 'S.fin.tx[S.fin.tx.length-1].amt'), -250000); noErr(c);
});
t('(f) schedule and rule: validation messages and saves are unchanged', () => {
  let b = fin(); open(b, 'scadd'); press(b, 'scsave'); assert.ok(b.sheet().includes('Enter a name.')); ty(b, 'sc_name', 'Rent'); ty(b, 'sc_amt', '0'); press(b, 'scsave'); assert.ok(b.sheet().includes('Amount cannot be zero.')); ty(b, 'sc_amt', '800000'); press(b, 'scsave'); b.flush(); assert.equal(b.T.SH, null); assert.equal(ev(b, 'S.fin.sched.length'), 1); fresh(b);
  b = fin(); open(b, 'rladd'); press(b, 'rlsave'); assert.ok(b.sheet().includes('Fill in every condition.')); ty(b, 'rl_cv0', 'Exito'); chg(b, 'rl_av0', ev(b, 'String(S.fin.cats[0].id)')); press(b, 'rlsave'); b.flush(); assert.equal(b.T.SH, null); assert.equal(ev(b, 'S.fin.rules.length'), 1); fresh(b); noErr(b);
});
t('(f) reconcile: the statement balance is required; adjusting and finishing work from the sheet; Finish closes it', () => {
  const b = fin(); open(b, 'rcopen', { id: '1' }); ty(b, 'rc_bal', ''); assert.ok(b.sheet().includes('Enter the statement balance and a valid date.')); ty(b, 'rc_bal', '5000000'); assert.ok(q1(b, '[data-a="rcadj"]'), 'a difference offers the adjustment'); press(b, 'rcadj'); assert.equal(sid(b), 'fnRc', 'the adjustment keeps the panel open'); assert.equal(b.el('rc_bal').value, '5000000'); assert.ok(q1(b, '[data-a="rcfin"]:not([disabled])') || q1(b, '[data-a="rcfin"]'));
  press(b, 'rcfin'); b.flush(); assert.equal(b.T.SH, null); fresh(b); noErr(b);
});

/* ================================ deleting: two taps inside the panel, same effect as before ================================ */
t('(g) delete account / transaction / schedule / rule / debt: the first tap arms (the label changes, the panel stays), the second deletes and closes the sheet', () => {
  let b = fin(); const h0 = open(b, 'finedit', { id: '2' }); press(b, 'findel'); assert.equal(ev(b, 'finDelArm'), 1); assert.equal(sid(b), 'fnAcc'); assert.ok(b.sheet().includes('Tap again to delete')); press(b, 'findel'); b.flush(); assert.equal(b.T.SH, null); assert.equal(b.hist(), h0); assert.equal(ev(b, 'S.fin.accounts.some(a=>a.id==2)'), false); fresh(b);
  b = fin(); open(b, 'txedit', { id: '2' }); press(b, 'txdel'); assert.equal(sid(b), 'fnTx'); press(b, 'txdel'); b.flush(); assert.equal(ev(b, 'S.fin.tx.some(t=>t.id==2)'), false); assert.equal(b.T.SH, null); fresh(b);
  b = fin(); open(b, 'rladd'); ty(b, 'rl_cv0', 'x'); chg(b, 'rl_av0', ev(b, 'String(S.fin.cats[0].id)')); press(b, 'rlsave'); b.flush(); open(b, 'rledit', { id: String(ev(b, 'S.fin.rules[0].id')) }); press(b, 'rldel'); assert.equal(ev(b, 'finDelArm'), 1); press(b, 'rldel'); b.flush(); assert.equal(ev(b, 'S.fin.rules.length'), 0); assert.equal(b.T.SH, null); fresh(b);
  b = fin(); open(b, 'txedit', { id: '2' }); press(b, 'sctx'); ty(b, 'sc_name', 'p'); press(b, 'scsave'); b.flush(); open(b, 'scedit', { id: '1' }); press(b, 'scdel'); assert.equal(sid(b), 'fnSc'); press(b, 'scdel'); b.flush(); assert.equal(ev(b, 'S.fin.sched.length'), 0); assert.equal(b.T.SH, null); fresh(b);
  b = fin(); debt(b); open(b, 'ddopen', { id: '4' }); press(b, 'dddel'); assert.equal(sid(b), 'fnDd'); press(b, 'dddel'); b.flush(); assert.equal(ev(b, 'S.fin.accounts.some(a=>a.debt)'), false); assert.equal(b.T.SH, null); fresh(b); noErr(b);
});
t('(g) the delete arm resets when something else is touched (rule: Save and apply asks twice with finDelArm=2; adding a condition resets it)', () => {
  const b = fin(); open(b, 'rladd'); ty(b, 'rl_cv0', 'Cafe'); chg(b, 'rl_av0', ev(b, 'String(S.fin.cats[0].id)')); press(b, 'rlsaveapply'); assert.equal(ev(b, 'finDelArm'), 2); assert.ok(b.sheet().includes('Tap again to apply to')); assert.equal(b.el('rl_cv0').value, 'Cafe');
  press(b, 'rlcadd'); assert.equal(ev(b, 'finDelArm'), 0); assert.ok(b.sheet().includes('Save and apply to existing')); press(b, 'rlsaveapply'); assert.equal(ev(b, 'finDelArm'), 0, 'the new empty condition is incomplete: the error shows instead'); noErr(b);
  const c = fin(); open(c, 'rladd'); ty(c, 'rl_cv0', 'Cafe'); chg(c, 'rl_av0', ev(c, 'String(S.fin.cats[0].id)')); press(c, 'rlsaveapply'); press(c, 'rlsaveapply'); c.flush(); assert.equal(c.T.SH, null); assert.equal(ev(c, 'S.fin.rules.length'), 1); noErr(c);
});
t('(g) close and delete of an account, and the debt detail close and reopen, still go through the real click handler (undo recording runs first; Finance has no undoSpec entries, as before)', () => {
  assert.ok(!/case'(findel|finclose|txdel|scdel|rldel|dddel|ddclose|fgdok)'/.test(js.slice(js.indexOf('function undoSpec('), js.indexOf('function undoBegin('))), 'no finance name was added to or dropped from undoSpec');
  const b = fin(); open(b, 'finedit', { id: '2' }); press(b, 'finclose'); b.flush(); assert.equal(b.T.SH, null); assert.equal(ev(b, 'S.fin.accounts.find(a=>a.id==2).closed'), true); fresh(b); noErr(b);
});

/* ================================ categories and groups ================================ */
t('(h) categories: list -> Edit inside the same sheet with a Back arrow; Save returns to the list; direct add from the budget closes after saving; deleting works in the sheet', () => {
  const b = fin(); const h0 = open(b, 'fincats'); const unit = sh(b); assert.equal(b.T.SH.view, 'l'); assert.ok(!b.sheet().includes('data-a="shback"') && q1(b, '#shf [data-a="finx"]'));
  press(b, 'fgedit', '[data-ty="cat"]'); assert.equal(b.T.SH.view, 'e'); assert.equal(sh(b), unit); assert.equal(b.hist(), h0 + 1); assert.ok(b.sheet().includes('data-a="shback"') && q1(b, '#shf [data-a="fgsave"]') && q1(b, '#shf [data-a="fgback"]'));
  press(b, 'shback'); assert.equal(b.T.SH.view, 'l'); assert.equal(ev(b, 'finMg.ed'), null); press(b, 'fgadd', '[data-ty="cat"]'); ty(b, 'fin_mgn', 'Pets'); press(b, 'fgsave'); b.flush(); assert.equal(b.T.SH.view, 'l'); assert.ok(CATS(b).includes('Pets')); assert.equal(b.hist(), h0 + 1);
  press(b, 'fgadd', '[data-ty="grp"]'); ty(b, 'fin_mgn', 'Fun'); press(b, 'fgsave'); assert.equal(ev(b, 'S.fin.groups.some(g=>g.name=="Fun")'), true);
  const id = ev(b, 'S.fin.cats.find(c=>c.name=="Pets").id'); press(b, 'fgedit', '[data-ty="cat"][data-id="' + id + '"]'); press(b, 'fgdel'); assert.ok(q1(b, '[data-a="fgdok"]')); press(b, 'fgdok'); b.flush(); assert.equal(b.T.SH.view, 'l'); assert.ok(!CATS(b).includes('Pets')); press(b, 'finx'); assert.equal(b.T.SH, null); fresh(b);
  const c = fin(); const g0 = open(c, 'fincats'); ev(c, "finMgNew('cat',ev0=S.fin.groups.find(g=>!g.income).id,true)"); ev(c, 'finMount(true,true)'); c.flush(); assert.equal(c.T.SH.view, 'e'); assert.ok(!c.sheet().includes('data-a="shback"'), 'opened directly: no Back arrow'); ty(c, 'fin_mgn', 'Gifts'); press(c, 'fgsave'); c.flush(); assert.equal(c.T.SH, null, 'direct add closes the sheet'); assert.equal(c.hist(), g0); assert.ok(CATS(c).includes('Gifts')); fresh(c); noErr(c);
});
t('(h) no Finance button carries data-t next to data-a: the global click handler treats data-t as a tab link and would navigate away (the Add, Edit and Move buttons of the category manager used to do that)', () => {
  const b = fin(); open(b, 'fincats'); const h = b.sheet(); assert.ok(h.includes('data-a="fgedit"') && h.includes('data-a="fgadd"') && h.includes('data-a="fgup"'));
  assert.ok(!/data-a="fg[a-z]*"[^>]*\sdata-t=/.test(h), 'the type travels as data-ty'); assert.equal(ev(b, 'sec'), 'finance'); press(b, 'fgedit', '[data-ty="grp"]'); assert.equal(ev(b, 'sec'), 'finance', 'still on Finance'); assert.equal(b.T.SH.view, 'e'); noErr(b);
});
t('(h) categories: opened from a group header on Budget (fgaddb) goes straight to the new category form and Cancel closes the sheet', () => {
  const b = fin(); const gid = ev(b, 'S.fin.groups.find(g=>!g.income).id'); const h0 = open(b, 'fgaddb', { g: String(gid) }); assert.equal(sid(b), 'fnMg'); assert.equal(b.T.SH.view, 'e'); assert.equal(b.el('fin_mgg').value, String(gid)); press(b, 'fgback'); assert.equal(b.T.SH, null); assert.equal(b.hist(), h0); fresh(b); noErr(b);
});

/* ================================ keyboard, long forms and the winning CSS ================================ */
t('(i) keyboard: a visual viewport resize follows --vvh/--vvt, the footer stays visible, and focusing an amount, a select button or a date input scrolls it into view', () => {
  const b = fin(); open(b, 'txadd'); b.vvResize(380, 40); assert.equal(b.styleVars['--vvh'], '380px'); assert.equal(b.styleVars['--vvt'], '40px'); assert.ok(q1(b, '#shf [data-a="txsave"]'));
  for (const id of ['fin_tam', 'fin_td', 'fin_tn']) { const e = b.el(id); e.scrolled.length = 0; e.focus(); b.flush(); assert.ok(e.scrolled.length >= 1, id + ' is scrolled into view when focused'); }
  b.vvResize(800, 0); assert.equal(b.styleVars['--vvh'], '800px'); const f = b.dom.qs('#shm .dd .ddb')[0]; assert.ok(f, 'selects are dd widgets in the sheet'); noErr(b);
});
t('(i) a dd menu opened inside a finance panel is drawn fixed over the sheet and the keyboard height moves it', () => {
  const b = fin(); open(b, 'txadd'); const w = b.dom.qs('#shm .dd')[0], btn = w.querySelector('.ddb'); btn._rect = { top: 300, left: 20, width: 300, height: 44, right: 320, bottom: 344 }; b.clickEl(btn); b.flush(); assert.ok(w.classList.contains('open'), 'menu open'); const m = w.querySelector('.ddl'); assert.ok(m.style.top !== undefined && m.style.maxHeight, 'placed by shPlace');
  b.vvResize(420, 0); assert.ok(parseFloat(m.style.top) + 0 >= 0); b.esc(); assert.ok(!w.classList.contains('open'), 'Escape closes the menu first'); assert.ok(b.T.SH, 'and the sheet stays'); b.esc(); assert.equal(b.T.SH, null); noErr(b);
});
const { rules } = parseCss(cssText); rules.forEach((r, i) => { r.order = i });
function ctxOn(ctx, w) { if (!ctx) return true; return ctx.split('|').filter(Boolean).every(c => { const m = /^@media\(([^)]*)\)$/.exec(c); if (!m) return false; const mn = /^min-width:(\d+)px$/.exec(m[1]), mx = /^max-width:(\d+)px$/.exec(m[1]); return mn ? w >= +mn[1] : mx ? w <= +mx[1] : false }) }
function splitSel(sel) { const out = []; let cur = '', d = 0; for (const ch of sel.trim()) { if ('(['.includes(ch)) d++; if (')]'.includes(ch)) d--; if (!d && (/\s/.test(ch) || ch === '>' || ch === '+' || ch === '~')) { if (cur) out.push(cur); cur = '' } else cur += ch } if (cur) out.push(cur); return out }
function pc(c) { const o = { tag: null, id: null, cls: [], attrs: [], nots: [], root: false, pseudo: false }; let s = c; const m0 = /^[a-z][a-z0-9]*/i.exec(s); if (m0) { o.tag = m0[0].toLowerCase(); s = s.slice(m0[0].length) } while (s) { let m; if ((m = /^#([\w-]+)/.exec(s))) o.id = m[1]; else if ((m = /^\.([\w-]+)/.exec(s))) o.cls.push(m[1]); else if ((m = /^\[([\w-]+)(?:(\^?)=("?)([^\]"]*)\3)?\]/.exec(s))) o.attrs.push([m[1], m[4], m[2]]); /* group 3: also the prefix form [data-p^="fn"] */ else if ((m = /^:not\(((?:[^()]|\([^)]*\))*)\)/.exec(s))) o.nots.push(pc(m[1])); else if ((m = /^:root/.exec(s))) o.root = true; else if ((m = /^::?([\w-]+)(\([^)]*\))?/.exec(s))) o.pseudo = true; else if ((m = /^\*/.exec(s))) { } else return null; s = s.slice(m[0].length) } return o }
function mc(o, el) { if (!o || o.pseudo) return false; if (o.root && el.tag !== 'html') return false; if (o.tag && o.tag !== el.tag) return false; if (o.id && o.id !== el.id) return false; if (!o.cls.every(k => (el.cls || []).includes(k))) return false; if (!o.attrs.every(([k, v, op]) => v === undefined ? k in (el.attrs || {}) : op ? String((el.attrs || {})[k] ?? '').startsWith(v) : (el.attrs || {})[k] === v)) return false; if (o.nots.some(x => mc(x, el))) return false; return true }
function mt(sel, chain) { const cs = splitSel(sel).map(pc); if (!mc(cs[cs.length - 1], chain[chain.length - 1])) return false; let i = chain.length - 2; for (let k = cs.length - 2; k >= 0; k--) { while (i >= 0 && !mc(cs[k], chain[i])) i--; if (i < 0) return false; i-- } return true }
const spec = sel => { let a = 0, b = 0, c = 0; for (const x of splitSel(sel)) { const o = pc(x); if (!o) continue; const add = q => { if (q.id) a++; b += q.cls.length + q.attrs.length + (q.root ? 1 : 0); if (q.tag) c++; q.nots.forEach(add) }; add(o) } return a * 10000 + b * 100 + c };
function win(chain, w, imp) { const res = {}; for (const r of rules) { if (!ctxOn(r.ctx, w)) continue; for (const s of r.sels) { if (!mt(s, chain)) continue; const sp = spec(s); for (const d of r.decls) { const c = { v: d.value, sp, o: r.order, imp: !!d.important, sel: s }, cur = res[d.prop]; if (!cur || (c.imp && !cur.imp) || (c.imp === cur.imp && (c.sp > cur.sp || (c.sp === cur.sp && c.o >= cur.o)))) res[d.prop] = c } } } return res }
const E = (tag, cls = [], attrs = {}, id) => ({ tag, cls, attrs, id });
const HTML = (th) => E('html', [], th ? { 'data-theme': th } : {}), BODY = E('body');
const SHL = [HTML(), BODY, E('div', [], {}, 'shroot'), E('div', ['shu']), E('div', ['shl'])], SHS = [...SHL, E('div', ['shs'])];
const px = v => parseFloat(v);
const SHS3 = th => [HTML(th), BODY, E('div', [], {}, 'shroot'), E('div', ['shu'], { 'data-p': 'fnTx' }, 'shm'), E('div', ['shl']), E('div', ['shs'])];
t('(j) winning CSS: a long finance form grows to 85% and scrolls inside; title row and Save footer stay fixed (flex:none outside .shc); no page overlay rules apply to them', () => {
  for (const w of [390, 1280]) {
    const s = win(SHS3(), w), c = win([...SHS3(), E('div', ['shc'])], w), h = win([...SHS3(), E('div', ['shh'], {}, 'shh')], w), f = win([...SHS3(), E('div', ['shf'])], w), fb = win([...SHS3(), E('div', ['shf']), E('button', ['btn', 'p'])], w);
    assert.equal(s['max-height'].v, '85%', w); assert.equal(s.overflow.v, 'hidden'); assert.equal(s['flex-direction'].v, 'column'); assert.equal(c['overflow-y'].v, 'auto'); assert.equal(c['min-height'].v, '0'); assert.equal(c.flex.v, '1 1 auto');
    assert.equal(h.flex.v, 'none', 'title row is fixed'); assert.equal(f.flex.v, 'none', 'footer is fixed'); assert.equal(f.display.v, 'flex'); assert.equal(fb.flex.v, '1 1 0'); assert.ok(parseFloat(fb['min-height'].v) >= 44);
  }
  assert.equal(win([HTML(), BODY, E('div', [], {}, 'shroot'), E('div', ['shu'], { 'data-p': 'fnTx' }, 'shm'), E('div', ['shl']), E('div', ['shs']), E('div', ['shc']), E('label', ['f'], { hidden: '' })], 390).display.v, 'none', 'a hidden .f in the sheet stays hidden (the credit block)');
});
t('(j) winning CSS: finance content on the sheet keeps its tokens: --div dividers, 600 bold, tabular amounts, currentColor icons, 12px list padding', () => {
  const P = [HTML(), BODY, E('div', [], {}, 'shroot'), E('div', ['shu'], { 'data-p': 'fnAcc' }, 'shm'), E('div', ['shl']), E('div', ['shs']), E('div', ['shc'])];
  const SM = P.slice(0, 4); assert.ok(/color-mix\(in srgb,var\(--ink\) 10%/.test(win(SM, 390)['--div'].v), '--div token defined on the sheet unit (children inherit it)'); assert.equal(win([...P, E('b')], 390)['font-weight'].v, '600');
  assert.equal(win([...P, E('input', [], { inputmode: 'decimal' })], 390)['font-variant-numeric'].v, 'tabular-nums'); assert.equal(win([...P, E('div', ['li'])], 390).padding.v, '12px 0'); assert.ok(cssText.includes(':is(.fin,#shm[data-p^="fn"]) :is(.li,.fbr,.fbg,.fbx){border-bottom-color:var(--div)}') && cssText.includes(':is(.fin,#shm[data-p^="fn"]) .btn .ic{color:currentColor}'), ':is() rules (the cascade helper does not model :is) name the sheet');
  assert.equal(win([...P.slice(0, 3), E('div', ['shu'], { 'data-p': 'ql' }, 'shm')], 390)['--div'], undefined, 'other sheets are untouched');
  for (const th of ['dark']) assert.ok(/14%/.test(win([HTML(th), ...SM.slice(1)], 390)['--div'].v), 'dark divider is stronger');
});
console.log(n + ' tests passed');
