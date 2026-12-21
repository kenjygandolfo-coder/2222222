/* Dev-only test (forma-v199, bottom sheet group 4): the six Planner editors (Task, Note, Habit, Bookmark, Event, Routine block) are panels of the bottom sheet (SHP.ptk, pnt, phb, pbm, pev, ptb).
   The REAL index.html script boots in a vm with a real element tree under #shroot (tools/sheet-harness.mjs). Run: node tools/sheet-group4.test.mjs */
import { assert, boot, base, noErr, js, cssText, TD } from './sheet-harness.mjs';
import { parseCss } from './css-cascade-report.mjs';
let n = 0;
const t = (name, f) => { try { f() } catch (e) { e.message = name + ': ' + e.message; throw e } n++; console.log('ok - ' + name) };

const DATA = () => ({
  tasks: [{ id: 1, title: 'Pay rent', desc: '', prio: 'high', due: TD, remind: '', done: false, created: 1, subtasks: [{ t: 'Call', done: false }] }],
  notes: [{ id: 2, title: 'Idea', body: 'text', created: 1, updated: 1 }],
  habits: [{ id: 3, name: 'Run', icon: 'flame', created: 1, log: {} }],
  bookmarks: [{ id: 5, url: 'https://a.example/x', title: 'A', desc: '', tag: '', created: 1, updated: 1 }],
  events: [{ id: 6, title: 'Dentist', date: TD, time: '10:00', desc: '' }],
  tt: { n: 3, templates: [{ id: 't1', name: 'Weekday', blocks: [{ id: 'x1', title: 'Gym', icon: 'dumbbell', color: '#5C1A22', s: 480, e: 540 }] }], assign: {} },
});
const SUBS = { ptk: 'tasks', pnt: 'notes', phb: 'habits', pbm: 'bookmarks', pev: 'calendar', ptb: 'routine' };
const mk = (sub, lang) => { const b = boot(base(Object.assign({ sec: 'planner', subOf: { planner: sub } }, DATA())), lang); b.T.goSection('planner'); b.T.ev('goSub(' + JSON.stringify(sub) + ')'); b.flush(); noErr(b); return b };
const q1 = (b, sel) => b.dom.qs('#shm ' + sel)[0] || null;
const press = (b, a, sel = '') => { const e = q1(b, '[data-a="' + a + '"]' + sel); assert.ok(e, 'button ' + a + ' is in the sheet'); b.clickEl(e) };
const ty = (b, id, v) => { b.set(id, v); b.fire('input', b.el(id)); b.flush() };
const backdrop = b => { b.dom.dispatchClick(b.dom.qs('.shb')[0]); b.flush() };
const sid = b => b.T.SH && b.T.SH.id;
const S = b => b.T.S();
/* [panel, open action, open data, edit action, edit data, save action, delete action, save-toast field] */
const CASES = [
  ['ptk', 'tnew', {}, 'tedit', { id: '1' }, 'tsave', 'tdel', 'tk_title', 'New task', 'Edit task'],
  ['pnt', 'nnew', {}, 'nedit', { id: '2' }, 'nsave', 'ndel', 'nk_title', 'New note', 'Edit note'],
  ['phb', 'hnew', {}, 'hedit', { id: '3' }, 'hsave', 'hdel', 'hk_name', 'New habit', 'Edit habit'],
  ['pbm', 'bmnew', {}, 'bmedit', { id: '5' }, 'bmsave', 'bmdel', 'bm_url', 'New bookmark', 'Edit bookmark'],
  ['pev', 'evnew', {}, 'evedit', { id: '6' }, 'evsave', 'evdel', 'ev_title', 'New event', 'Edit event'],
  ['ptb', 'ttadd', {}, 'ttedit', { id: 'x1' }, 'ttsave', 'ttbdel', 'tt_title', 'New block', 'Edit block'],
];
const open = (b, a, x) => { const h0 = b.hist(); b.click(a, x); b.flush(); assert.equal(b.hist(), h0 + 1, a + ': one history entry'); noErr(b); return h0 };

for (const [id, an, ad, ae, ed, sa, da, fld, tNew, tEdit] of CASES) {
  t(id + ': New opens the sheet (title, fixed X, fixed foot Save/Cancel, no Delete), no inline editor; X, Escape, Back and Cancel close it', () => {
    for (const how of ['x', 'esc', 'back', 'cancel']) {
      const b = mk(SUBS[id]); const h0 = open(b, an, ad); assert.equal(sid(b), id);
      const h = b.sheet(); assert.ok(h.includes('data-ov="sheet"') && h.includes('>' + tNew + '</h3>') && h.includes('data-a="shx"'));
      const f = q1(b, '#shf'), c = q1(b, '#shc'); assert.ok(f && c && !c.contains(f), 'the foot is a sibling of the scrolling body');
      assert.ok(f.innerHTML.includes('data-a="' + sa + '"') && f.innerHTML.includes('data-a="' + sa.replace(/save$/, 'cancel') + '"') && !f.innerHTML.includes('data-a="' + da + '"'), 'Save and Cancel, no Delete when creating');
      assert.ok(!b.main().includes('id="' + fld + '"') && !b.main().includes('class="card pl-ed"') && !b.main().includes('id="tted"'), 'no inline editor in #main');
      assert.ok(b.htmlCls.has('glgo'), 'scroll lock'); assert.equal(b.T.hd, 1);
      if (how == 'x') press(b, 'shx'); else if (how == 'esc') b.esc(); else if (how == 'back') b.back(); else press(b, sa.replace(/save$/, 'cancel'));
      b.flush(); assert.equal(b.T.SH, null); assert.equal(b.hist(), h0); assert.ok(!b.htmlCls.has('glgo')); noErr(b);
    }
  });
  t(id + ': Edit opens with the stored values, a Delete in the foot, and clean backdrop closes while typed data bounces it (X and Escape still close)', () => {
    let b = mk(SUBS[id]); open(b, ae, ed); assert.equal(sid(b), id); assert.ok(b.sheet().includes('>' + tEdit + '</h3>'));
    assert.ok(q1(b, '#shf').innerHTML.includes('data-a="' + da + '"') && q1(b, '#shf').innerHTML.includes('data-id="' + ed.id + '"'), 'Delete with its id in the foot');
    backdrop(b); assert.equal(b.T.SH, null, 'clean: backdrop closes');
    b = mk(SUBS[id]); open(b, ae, ed); ty(b, fld, b.el(fld).value + 'x'); assert.ok(b.T.ev('shDirty("m")')); backdrop(b); assert.equal(sid(b), id, 'dirty: backdrop bounces');
    b.esc(); assert.equal(b.T.SH, null, 'Escape closes even with typed data'); noErr(b);
  });
}
t('structural changes count as dirty (priority, subtask, icon, colour, time shift, note body) and undoing them to the baseline is clean', () => {
  let b = mk('tasks'); open(b, 'tedit', { id: '1' }); assert.equal(b.T.ev('shDirty("m")'), false); press(b, 'tprio', '[data-v="low"]'); assert.equal(b.T.ev('shDirty("m")'), true); press(b, 'tprio', '[data-v="high"]'); assert.equal(b.T.ev('shDirty("m")'), false);
  press(b, 'tsubdel', '[data-i="0"]'); assert.equal(b.T.ev('shDirty("m")'), true); backdrop(b); assert.equal(sid(b), 'ptk');
  b = mk('habits'); open(b, 'hedit', { id: '3' }); press(b, 'hicon', '[data-v="heart"]'); assert.equal(b.T.ev('shDirty("m")'), true);
  b = mk('routine'); open(b, 'ttedit', { id: 'x1' }); assert.equal(b.T.ev('shDirty("m")'), false); press(b, 'ttdn'); assert.equal(b.T.ev('shDirty("m")'), true);
  b = mk('notes'); open(b, 'nedit', { id: '2' }); press(b, 'nmode', '[data-v="preview"]'); assert.equal(b.T.ev('shDirty("m")'), false, 'Preview is not data'); noErr(b);
});
t('a redraw keeps typed values and the focus (priority click, subtask add, Preview round trip)', () => {
  const b = mk('tasks'); open(b, 'tnew'); ty(b, 'tk_title', 'Buy milk'); ty(b, 'tk_desc', 'two litres'); press(b, 'tprio', '[data-v="low"]');
  assert.equal(b.el('tk_title').value, 'Buy milk'); assert.equal(b.el('tk_desc').value, 'two litres'); assert.ok(q1(b, '[data-a="tprio"][data-v="low"]').className.includes('on'));
  ty(b, 'tk_newsub', 'one'); press(b, 'tsubadd'); assert.equal(b.el('tk_sub0').value, 'one'); assert.equal(b.el('tk_newsub').value, ''); assert.equal(b.el('tk_title').value, 'Buy milk'); noErr(b);
  const c = mk('notes'); open(c, 'nnew'); ty(c, 'nk_title', 'T'); ty(c, 'nk_body', '# Hi'); press(c, 'nmode', '[data-v="preview"]'); assert.ok(c.sheet().includes('<h') && !c.has('nk_body')); press(c, 'nmode', '[data-v="edit"]'); assert.equal(c.el('nk_body').value, '# Hi'); assert.equal(c.el('nk_title').value, 'T'); noErr(c);
});
t('validations unchanged and the sheet stays open with the values intact', () => {
  let b = mk('tasks'); open(b, 'tnew'); press(b, 'tsave'); assert.equal(sid(b), 'ptk'); assert.equal(S(b).tasks.length, 1);
  ty(b, 'tk_title', 'x'); press(b, 'tsave'); assert.equal(b.T.SH, null); assert.equal(S(b).tasks.length, 2);
  b = mk('habits'); open(b, 'hnew'); press(b, 'hsave'); assert.equal(sid(b), 'phb'); assert.equal(S(b).habits.length, 1);
  b = mk('bookmarks'); open(b, 'bmnew'); ty(b, 'bm_url', 'javascript:alert(1)'); press(b, 'bmsave'); assert.equal(sid(b), 'pbm'); assert.equal(b.el('bm_url').value, 'javascript:alert(1)'); assert.equal(S(b).bookmarks.length, 1);
  ty(b, 'bm_url', 'example.com'); press(b, 'bmsave'); assert.equal(b.T.SH, null); assert.equal(S(b).bookmarks[1].url, 'https://example.com/'); assert.equal(S(b).bookmarks[1].title, 'example.com');
  b = mk('calendar'); open(b, 'evnew'); press(b, 'evsave'); assert.equal(sid(b), 'pev'); ty(b, 'ev_title', 'Party'); press(b, 'evsave'); assert.equal(b.T.SH, null); assert.equal(S(b).events.length, 2);
  b = mk('routine'); open(b, 'ttedit', { id: 'x1' }); ty(b, 'tt_title', ''); press(b, 'ttsave'); assert.equal(sid(b), 'ptb'); ty(b, 'tt_title', 'Run'); ty(b, 'tt_e', '07:00'); press(b, 'ttsave'); assert.equal(sid(b), 'ptb', 'End must be after start'); assert.equal(S(b).tt.templates[0].blocks[0].title, 'Gym');
  ty(b, 'tt_e', '09:30'); press(b, 'ttsave'); assert.equal(b.T.SH, null); assert.equal(S(b).tt.templates[0].blocks[0].title, 'Run');
  b = mk('notes'); open(b, 'nnew'); press(b, 'nsave'); assert.equal(b.T.SH, null, 'a note needs no title'); assert.equal(S(b).notes.length, 2); noErr(b);
});
t('Delete from the sheet closes it, shows the Undo toast and Undo restores the item (tdel, ndel, hdel, bmdel, evdel, ttbdel)', async () => {
  const KEY = { ptk: S => S.tasks.length, pnt: S => S.notes.length, phb: S => S.habits.length, pbm: S => S.bookmarks.length, pev: S => S.events.length, ptb: S => S.tt.templates[0].blocks.length };
  for (const [id, , , ae, ed, , da] of CASES) {
    const b = mk(SUBS[id]); open(b, ae, ed); const before = KEY[id](S(b)); press(b, da); b.flush();
    assert.equal(b.T.SH, null, da + ': sheet closed'); assert.equal(KEY[id](S(b)), before - 1, da + ': removed'); assert.ok(b.T.ev('UNDO_TT') && b.T.ev('UNDO_TT') == b.T.ev('UNDO_TOK'), da + ': Undo toast (toastUndo ran with the undo token)');
    await new Promise(r => setImmediate(r)); b.flush(); assert.equal(b.T.ev('UNDO.length'), 1, da + ': undo entry'); assert.equal(b.T.ev('UNDO[0].id'), b.T.ev('UNDO_TT')); assert.equal(b.T.ev('UNDO[0].l'), { tdel: 'Deleted task', ndel: 'Deleted note', hdel: 'Deleted habit', bmdel: 'Deleted bookmark', evdel: 'Deleted event', ttbdel: 'Deleted block' }[da]);
    b.T.ev('undoDo(0)'); b.flush(); assert.equal(KEY[id](S(b)), before, da + ': Undo restores'); noErr(b);
  }
});
t('the Delete button never closes by backdrop and list deletes (no sheet) still work', () => {
  const b = mk('tasks'); open(b, 'tedit', { id: '1' }); backdrop(b); assert.equal(S(b).tasks.length, 1);
  b.click('shx'); b.flush(); b.click('tdel', { id: '1' }); b.flush(); assert.equal(S(b).tasks.length, 0); noErr(b);
});
t('opening another panel replaces the content with Back; a sub-tab change closes the sheet; the list stays visible under the sheet', () => {
  const b = mk('tasks'); open(b, 'tedit', { id: '1' }); assert.ok(b.main().includes('data-a="tedit"'), 'the list is not hidden'); b.T.ev('undoOpen()'); b.flush(); assert.equal(sid(b), 'ud'); assert.ok(b.sheet().includes('data-a="shback"')); assert.equal(b.T.hd, 1); press(b, 'shback'); assert.equal(sid(b), 'ptk');
  b.T.ev('goSub("notes")'); b.flush(); assert.equal(b.T.SH, null, 'sub-tab change closes it'); noErr(b);
});
t('the Dashboard Add buttons go to the sub-tab and open the sheet', () => {
  for (const [v, sub, id] of [['task', 'tasks', 'ptk'], ['habit', 'habits', 'phb'], ['event', 'calendar', 'pev']]) {
    const b = boot(base({ sec: 'planner', subOf: { planner: 'dashboard' } })); b.T.goSection('planner'); b.T.ev('goSub("dashboard")'); b.flush(); b.click('dadd', { v }); b.flush();
    assert.equal(sid(b), id); assert.equal(b.T.ev('subOf.planner'), sub); assert.equal(b.T.hd, 1); noErr(b);
  }
});
t('code: old inline editor markup, plFoot/plDel and the old pinned-foot CSS are gone; panels keep the field ids and the fixed foot is the sheet foot', () => {
  for (const x of ['plFoot', 'plDel', 'pl-ed', 'pl-foot', 'pl-dz', 'id="tted"', 'tedit!=null', 'nedit!=null', 'hedit!=null', 'bmedit!=null', 'evedit!=null', 'ttEd!=null']) assert.ok(!js.includes(x) && !cssText.includes(x), x + ' is gone');
  for (const x of ['tk_title', 'tk_desc', 'tk_due', 'tk_rm', 'tk_rd', 'tk_rt', 'tk_newsub', 'tk_sub', 'nk_title', 'nk_body', 'hk_name', 'hk_icon', 'bm_url', 'bm_title', 'bm_desc', 'bm_tag', 'ev_title', 'ev_date', 'ev_time', 'ev_desc', 'tt_title', 'tt_s', 'tt_e']) assert.ok(js.includes('id="' + x) || js.includes("dpk('" + x + "'"), x);
  assert.ok(/case'ttbdel':return\['Deleted block',\['tt'\]\]/.test(js), 'ttbdel has an undo entry');
  assert.ok(js.indexOf('undoBegin(a,b)') < js.indexOf("if(a=='shx')"), 'undoBegin still runs first');
});

const toastTxt = b => { const e = b.toast(); return e ? String(e.textContent || e._h || '') : '' };
const rect = (el, r) => { el._rect = Object.assign({ top: 0, left: 0, width: 0, height: 0 }, r) };
const CHG = (b, id, v) => { b.set(id, v); b.fire('change', b.el(id)); b.flush() };
/* [panel, open action, open data, edit action, edit data, save action, field to change, new value, check after save, toast] */
const SAVES = [
  ['ptk', 'tnew', {}, 'tedit', { id: '1' }, 'tsave', 'tk_title', 'Buy milk', S => S.tasks[S.tasks.length - 1].title, 'Task saved'],
  ['pnt', 'nnew', {}, 'nedit', { id: '2' }, 'nsave', 'nk_title', 'Plan', S => S.notes[S.notes.length - 1].title, 'Note saved'],
  ['phb', 'hnew', {}, 'hedit', { id: '3' }, 'hsave', 'hk_name', 'Read', S => S.habits[S.habits.length - 1].name, 'Habit saved'],
  ['pbm', 'bmnew', {}, 'bmedit', { id: '5' }, 'bmsave', 'bm_title', 'Docs', S => S.bookmarks[S.bookmarks.length - 1].title, 'Bookmark saved'],
  ['pev', 'evnew', {}, 'evedit', { id: '6' }, 'evsave', 'ev_title', 'Party', S => S.events[S.events.length - 1].title, 'Event saved'],
  ['ptb', 'ttadd', {}, 'ttedit', { id: 'x1' }, 'ttsave', 'tt_title', 'Run', S => S.tt.templates[0].blocks.map(x => x.title).join(), 'Block saved'],
];
t('save new and save an edit: the sheet closes, the list redraws underneath, the toast shows, scroll lock and history are released (all six)', () => {
  for (const [id, an, ad, ae, ed, sa, fld, v, got, tst] of SAVES) {
    let b = mk(SUBS[id]); const h0 = open(b, an, ad); if (id == 'pbm') ty(b, 'bm_url', 'https://new.example/'); ty(b, fld, v); if (id == 'ptb') ty(b, 'tt_title', v);
    press(b, sa); b.flush(); assert.equal(b.T.SH, null, sa + ': closed'); assert.equal(b.hist(), h0); assert.ok(!b.htmlCls.has('glgo')); assert.ok(toastTxt(b).includes(tst), sa + ': toast ' + toastTxt(b));
    assert.ok(String(got(S(b))).includes(v), sa + ': new item stored'); assert.equal(b.dom.qs('#shm').length, 0);
    b = mk(SUBS[id]); open(b, ae, ed); ty(b, fld, v + '2'); press(b, sa); b.flush(); assert.equal(b.T.SH, null); assert.ok(String(got(S(b))).includes(v + '2'), sa + ': edit stored'); assert.equal(b.hist(), h0); assert.ok(toastTxt(b).includes(tst)); noErr(b);
  }
  const b = mk('tasks'); assert.ok(!b.main().includes('Buy milk')); open(b, 'tnew'); ty(b, 'tk_title', 'Buy milk'); press(b, 'tsave'); b.flush(); assert.ok(b.main().includes('Buy milk'), 'the list redraws with the new task');
});
t('revert guard: every editor is a real sheet (data-ov="sheet" in #shroot), never markup in #main', () => {
  for (const [id, an, ad] of SAVES) { const b = mk(SUBS[id]); open(b, an, ad); assert.ok(b.dom.qs('#shroot [data-ov="sheet"]').length === 1, id); assert.ok(b.dom.byId('sht') && b.dom.byId('sht').textContent.length > 3, 'title in #sht'); assert.equal(b.dom.qs('#main #sht').length, 0) }
});
t('select{display:none} is modelled: the task reminder select gets its dd widget on open and after every redraw, and choosing Custom shows the date and time', () => {
  assert.ok(/(^|[}\n])select\{display:none\}/.test(cssText), 'global rule hides every select');
  const b = mk('tasks'); open(b, 'tnew');
  const dd = () => { const sel = b.el('tk_rm'); assert.ok(sel, 'tk_rm in the sheet'); assert.equal(sel.dataset.dd, '1', 'tk_rm has its dd widget'); const w = b.dom.qs('#shm .dd'); assert.ok(w.length >= 1 && w[0].querySelector('.ddb'), 'a visible .dd button replaces the hidden select') };
  dd(); ty(b, 'tk_title', 'T'); press(b, 'tprio', '[data-v="low"]'); dd(); ty(b, 'tk_newsub', 's'); press(b, 'tsubadd'); dd();
  CHG(b, 'tk_due', TD); dd(); const opts = b.el('tk_rm').options.map(o => o.getAttribute('value') ?? o.textContent); assert.ok(opts.includes('custom'), 'Custom option');
  CHG(b, 'tk_rm', 'custom'); dd(); assert.ok(b.el('tk_rt'), 'time input after Custom'); assert.equal(b.el('tk_rm').value, 'custom'); assert.equal(b.el('tk_title').value, 'T');
  press(b, 'tdueclr'); dd(); assert.equal(b.el('tk_rm').value, 'custom'); noErr(b);
  const c = mk('tasks'); open(c, 'tedit', { id: '1' }); assert.equal(c.el('tk_rm').dataset.dd, '1', 'also when editing');
});
const { rules } = parseCss(cssText); rules.forEach((r, i) => { r.order = i });
function ctxOn(ctx, w) { if (!ctx) return true; return ctx.split('|').filter(Boolean).every(c => { const m = /^@media\(([^)]*)\)$/.exec(c); if (!m) return false; const mn = /^min-width:(\d+)px$/.exec(m[1]), mx = /^max-width:(\d+)px$/.exec(m[1]); return mn ? w >= +mn[1] : mx ? w <= +mx[1] : false }) }
function splitSel(sel) { const out = []; let cur = '', d = 0; for (const ch of sel.trim()) { if ('(['.includes(ch)) d++; if (')]'.includes(ch)) d--; if (!d && (/\s/.test(ch) || ch === '>' || ch === '+' || ch === '~')) { if (cur) out.push(cur); cur = '' } else cur += ch } if (cur) out.push(cur); return out }
function pc(c) { const o = { tag: null, id: null, cls: [], attrs: [], nots: [], root: false, pseudo: false }; let s = c; const m0 = /^[a-z][a-z0-9]*/i.exec(s); if (m0) { o.tag = m0[0].toLowerCase(); s = s.slice(m0[0].length) } while (s) { let m; if ((m = /^#([\w-]+)/.exec(s))) o.id = m[1]; else if ((m = /^\.([\w-]+)/.exec(s))) o.cls.push(m[1]); else if ((m = /^\[([\w-]+)(?:(\^?)=("?)([^\]"]*)\3)?\]/.exec(s))) o.attrs.push([m[1], m[4], m[2]]); else if ((m = /^:not\(((?:[^()]|\([^)]*\))*)\)/.exec(s))) o.nots.push(pc(m[1])); else if ((m = /^:root/.exec(s))) o.root = true; else if ((m = /^::?([\w-]+)(\([^)]*\))?/.exec(s))) o.pseudo = true; else if ((m = /^\*/.exec(s))) { } else return null; s = s.slice(m[0].length) } return o }
function mc(o, el) { if (!o || o.pseudo) return false; if (o.root && el.tag !== 'html') return false; if (o.tag && o.tag !== el.tag) return false; if (o.id && o.id !== el.id) return false; if (!o.cls.every(k => (el.cls || []).includes(k))) return false; if (!o.attrs.every(([k, v, op]) => v === undefined ? k in (el.attrs || {}) : op ? String((el.attrs || {})[k] ?? '').startsWith(v) : (el.attrs || {})[k] === v)) return false; if (o.nots.some(x => mc(x, el))) return false; return true }
function mt(sel, chain) { const cs = splitSel(sel).map(pc); if (!mc(cs[cs.length - 1], chain[chain.length - 1])) return false; let i = chain.length - 2; for (let k = cs.length - 2; k >= 0; k--) { while (i >= 0 && !mc(cs[k], chain[i])) i--; if (i < 0) return false; i-- } return true }
const spec = sel => { let a = 0, b = 0, c = 0; for (const x of splitSel(sel)) { const o = pc(x); if (!o) continue; const add = q => { if (q.id) a++; b += q.cls.length + q.attrs.length + (q.root ? 1 : 0); if (q.tag) c++; q.nots.forEach(add) }; add(o) } return a * 10000 + b * 100 + c };
function win(chain, w) { const res = {}; for (const r of rules) { if (!ctxOn(r.ctx, w)) continue; for (const s of r.sels) { if (!mt(s, chain)) continue; const sp = spec(s); for (const d of r.decls) { const c = { v: d.value, sp, o: r.order, imp: !!d.important }, cur = res[d.prop]; if (!cur || (c.imp && !cur.imp) || (c.imp === cur.imp && (c.sp > cur.sp || (c.sp === cur.sp && c.o >= cur.o)))) res[d.prop] = c } } } return res }
const E = (tag, cls = [], attrs = {}, id) => ({ tag, cls, attrs, id });
t('winning CSS: the sheet is max 480px wide and 85% tall; the title row and the foot are fixed (flex:none) outside the scrolling .shc; select is hidden; the note textarea fits', () => {
  for (const id of ['ptk', 'pnt', 'phb', 'pbm', 'pev', 'ptb']) for (const w of [390, 1280]) {
    const P = [E('html'), E('body'), E('div', [], {}, 'shroot'), E('div', ['shu'], { 'data-p': id }, 'shm'), E('div', ['shl']), E('div', ['shs'])];
    const s = win(P, w), c = win([...P, E('div', ['shc'])], w), h = win([...P, E('div', ['shh'])], w), f = win([...P, E('div', ['shf'])], w), sel = win([...P, E('div', ['shc']), E('label', ['f']), E('select', [], {}, 'tk_rm')], w);
    assert.equal(s['max-width'].v, '480px', id); assert.equal(s['max-height'].v, '85%', id); assert.equal(s.overflow.v, 'hidden'); assert.equal(s['flex-direction'].v, 'column');
    assert.equal(c['overflow-y'].v, 'auto', 'body scrolls'); assert.equal(c['min-height'].v, '0'); assert.equal(h.flex.v, 'none', 'title row fixed'); assert.equal(f.flex.v, 'none', 'foot fixed'); assert.equal(sel.display.v, 'none', 'select hidden, dd shows');
  }
  const b = mk('notes'); open(b, 'nnew'); assert.ok(/rows="9"/.test(b.el('nk_body').outerHTML || b.sheet()), 'note body is 9 rows'); noErr(b);
});
t('swipe down: a clean editor closes, a dirty one springs back (all six); the foot is outside the scrolled body', () => {
  for (const [id, an, ad, ae, ed, , , fld] of CASES.map(c => c)) {
    for (const dirty of [false, true]) {
      const b = mk(SUBS[id]); const h0 = open(b, ae, ed); if (dirty) ty(b, fld, b.el(fld).value + 'z');
      const s = b.dom.byId('shs'), h = b.dom.qs('#shm .shh')[0]; rect(s, { height: 400, width: 400 });
      b.ptr('pointerdown', h, 100, 0); b.ptr('pointermove', h, 300, 50); b.ptr('pointerup', h, 300, 60); b.flush();
      if (dirty) { assert.equal(sid(b), id, id + ': dirty swipe bounces'); assert.equal(b.el(fld).value.slice(-1), 'z'); } else { assert.equal(b.T.SH, null, id + ': clean swipe closes'); assert.equal(b.hist(), h0); assert.ok(!b.htmlCls.has('glgo')); }
      noErr(b);
    }
  }
});
t('Escape closes only the top layer: an open dd menu first, then the sheet; with typed data the sheet still closes', () => {
  const b = mk('tasks'); open(b, 'tnew'); ty(b, 'tk_title', 'typed'); const w = b.dom.qs('#shm .dd')[0], btn = w.querySelector('.ddb'); btn._rect = { top: 300, left: 20, width: 300, height: 44, right: 320, bottom: 344 }; b.clickEl(btn); b.flush(); assert.ok(w.classList.contains('open'));
  b.esc(); assert.ok(!w.classList.contains('open'), 'menu closed first'); assert.equal(sid(b), 'ptk', 'sheet stays'); b.esc(); assert.equal(b.T.SH, null); assert.ok(!b.htmlCls.has('glgo')); noErr(b);
  const c = mk('tasks'); open(c, 'tedit', { id: '1' }); c.T.ev('undoOpen()'); c.flush(); assert.equal(sid(c), 'ud'); c.esc(); assert.equal(c.T.SH, null, 'one Escape closes the whole single sheet'); noErr(c);
});
t('a redraw keeps value, focus and caret in every editor (tprio, tsubadd, tdueclr, hicon, tticon, ttcol, ttup, nmode round trip)', () => {
  const keep = (b, fld, act, sel) => { const e = b.el(fld); e.focus(); b.set(fld, 'abcdef'); e.selectionStart = 2; e.selectionEnd = 4; press(b, act, sel); const f = b.el(fld); assert.equal(f.value, 'abcdef', act + ': value'); assert.equal(b.dom.active, f, act + ': focus'); assert.equal([f.selectionStart, f.selectionEnd].join(), '2,4', act + ': caret') };
  let b = mk('tasks'); open(b, 'tnew'); keep(b, 'tk_title', 'tprio', '[data-v="low"]'); ty(b, 'tk_newsub', 'a'); keep(b, 'tk_desc', 'tsubadd'); keep(b, 'tk_desc', 'tprio', '[data-v="high"]');
  b = mk('tasks'); open(b, 'tnew'); CHG(b, 'tk_due', TD); keep(b, 'tk_title', 'tdueclr');
  b = mk('habits'); open(b, 'hnew'); keep(b, 'hk_name', 'hicon', '[data-v="heart"]'); assert.equal(b.el('hk_icon').value, 'heart');
  b = mk('routine'); open(b, 'ttedit', { id: 'x1' }); const ic = q1(b, '[data-a="tticon"]:not(.on)'), cl = q1(b, '[data-a="ttcol"]:not(.on)'); keep(b, 'tt_title', 'tticon', '[data-v="' + ic.dataset.v + '"]'); keep(b, 'tt_title', 'ttcol', '[data-v="' + cl.dataset.v + '"]'); keep(b, 'tt_title', 'ttup'); keep(b, 'tt_title', 'ttdn');
  b = mk('notes'); open(b, 'nedit', { id: '2' }); ty(b, 'nk_title', 'abc'); press(b, 'nmode', '[data-v="preview"]'); press(b, 'nmode', '[data-v="edit"]'); assert.equal(b.el('nk_title').value, 'abc'); noErr(b);
});
t('prefers-reduced-motion: every editor closes at once (X and Save) and a dirty backdrop does not add the bounce class', () => {
  for (const [id, an, ad, ae, ed, sa, , fld] of CASES) {
    const b = (() => { const x = boot(base(Object.assign({ sec: 'planner', subOf: { planner: SUBS[id] } }, DATA())), undefined, { reduced: true }); x.T.goSection('planner'); x.T.ev('goSub(' + JSON.stringify(SUBS[id]) + ')'); x.flush(); return x })();
    open(b, ae, ed); ty(b, fld, b.el(fld).value + 'q'); backdrop(b); assert.equal(sid(b), id); assert.ok(!b.dom.byId('shs').classList.contains('shbn'), 'no bounce'); press(b, 'shx'); assert.equal(b.dom.byId('shm'), null, id + ': removed at once'); noErr(b);
  }
  const rm = cssText.slice(cssText.lastIndexOf('@media(prefers-reduced-motion:reduce)')); assert.ok(/\.shs\.shbn\{animation:none!important\}/.test(rm));
});
t('a failed validation keeps the sheet open with the typed values (task, habit, bookmark, event)', () => {
  let b = mk('tasks'); open(b, 'tnew'); ty(b, 'tk_desc', 'details'); press(b, 'tsave'); assert.equal(sid(b), 'ptk'); assert.equal(b.el('tk_desc').value, 'details'); assert.equal(S(b).tasks.length, 1);
  b = mk('habits'); open(b, 'hnew'); ty(b, 'hk_name', '   '); press(b, 'hsave'); assert.equal(sid(b), 'phb'); assert.equal(b.el('hk_name').value, '   '); assert.equal(S(b).habits.length, 1);
  b = mk('bookmarks'); open(b, 'bmnew'); ty(b, 'bm_url', 'javascript:x'); ty(b, 'bm_title', 'Keep'); ty(b, 'bm_desc', 'note'); press(b, 'bmsave'); assert.equal(sid(b), 'pbm'); assert.equal(b.el('bm_url').value, 'javascript:x'); assert.equal(b.el('bm_title').value, 'Keep'); assert.equal(b.el('bm_desc').value, 'note'); assert.equal(S(b).bookmarks.length, 1);
  b = mk('calendar'); open(b, 'evnew'); ty(b, 'ev_desc', 'bring x-rays'); press(b, 'evsave'); assert.equal(sid(b), 'pev'); assert.equal(b.el('ev_desc').value, 'bring x-rays'); assert.equal(S(b).events.length, 1); noErr(b);
});
t('undo history over an open editor: Back restores the typed values and closing from the history clears the edit state', () => {
  const FLD = { ptk: ['tk_title', 'tedit'], pnt: ['nk_title', 'nedit'], phb: ['hk_name', 'hedit'], pbm: ['bm_url', 'bmedit'], pev: ['ev_title', 'evedit'], ptb: ['tt_title', 'ttEd'] };
  for (const [id, , , ae, ed] of CASES) {
    const [f, v] = FLD[id];
    let b = mk(SUBS[id]); open(b, ae, ed); ty(b, f, 'typed-' + id); b.T.ev('undoOpen()'); b.flush(); assert.equal(sid(b), 'ud'); press(b, 'shback'); assert.equal(sid(b), id); assert.equal(b.el(f).value, 'typed-' + id, id + ': typed text survives Back'); assert.notEqual(b.T.ev(v), null, id + ': still editing'); assert.ok(b.T.ev('udEd') == null, id + ': marker cleared on Back');
    b = mk(SUBS[id]); open(b, ae, ed); ty(b, f, 'typed-' + id); b.T.ev('undoOpen()'); b.flush(); assert.notEqual(b.T.ev(v), null); press(b, 'shx'); assert.equal(b.T.SH, null); assert.equal(b.T.ev(v), null, id + ': ' + v + ' cleared after closing from the history'); noErr(b);
  }
});
console.log('sheet-group4 ok (' + n + ')');
