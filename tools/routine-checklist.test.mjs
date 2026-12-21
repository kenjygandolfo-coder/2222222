/* Dev-only test (forma-v225): Planner > Routine block checklists (items), progress per date (S.ttl) and the Plan | Day view.
   Times are built from the real clock. Run: node tools/routine-checklist.test.mjs */
import fs from 'node:fs';
import { assert, boot, base, noErr } from './sheet-harness.mjs';
const src = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const m0 = src.match(/\/\* TT-PURE-START \*\/([\s\S]*?)\/\* TT-PURE-END \*\//);
const T = new Function(m0[1] + 'return{ttBlk,ttItems,ttProg,ttMark,ttlNorm,ttNorm,ttDefault}')();
const pad = x => String(x).padStart(2, '0');
const key = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const TK = key(new Date());
const dayOf = k => { const d = new Date(TK + 'T00:00'); d.setDate(d.getDate() + k); return key(d) };
const A = 'Mon Tue Wed Thu Fri Sat Sun'.split(' ');
const nowMin = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes() };
const I = (...ts) => ts.map((t, i) => ({ id: 'i' + (i + 1), t }));
const BL = () => { const m = nowMin(); return [
  { id: 'x1', title: 'Deep work', icon: 'laptop', color: 'slate', s: Math.max(0, m - 30), e: Math.min(1440, m + 30), items: I('Plan', 'Write', 'Review', 'Ship') },
  { id: 'x2', title: 'Walk', icon: 'steps', color: 'moss', s: 0, e: 5 }] };
const tt = (blocks, assign) => ({ n: 9, templates: [{ id: 't1', name: 'Day', blocks }], assign: assign || Object.fromEntries(A.map(d => [d, 't1'])) });
const mk = (sub, extra, lang) => { const b = boot(base(Object.assign({ sec: 'planner', subOf: { planner: sub }, tt: tt(BL()) }, extra || {})), lang); b.T.goSection('planner'); b.T.ev('goSub(' + JSON.stringify(sub) + ')'); b.flush(); noErr(b); return b };
const day = (extra, lang) => { const b = mk('routine', extra, lang); b.click('ttmode', { v: 'day' }); b.flush(); noErr(b); return b };
const box = (b, d, bk, i) => b.fire('change', { dataset: { a: 'ttit', d, b: bk, i } });
const q1 = (b, sel) => b.dom.qs('#shm ' + sel)[0] || null;
const press = (b, a, sel = '') => { const e = q1(b, '[data-a="' + a + '"]' + sel); assert.ok(e, 'button ' + a + ' is in the sheet'); b.clickEl(e) };
const ty = (b, id, v) => { b.set(id, v); b.fire('input', b.el(id)); b.flush() };
const dq = (a, e, m) => assert.equal(JSON.stringify(a), JSON.stringify(e), m);
let n = 0;
const t = (name, f) => { try { f() } catch (e) { e.message = name + ': ' + e.message; throw e } n++; console.log('ok - ' + name) };

t('ttBlk keeps items, drops empty ones, caps at 20, trims to 60 and makes ids unique strings; old blocks get no items field', () => {
  const base1 = { id: 'a', title: 'X', icon: 'laptop', color: 'slate', s: 60, e: 120 };
  assert.ok(!('items' in T.ttBlk(base1)), 'old block: no items field');
  assert.ok(!('items' in T.ttBlk({ ...base1, items: [{ id: 1, t: '  ' }, null, { id: 2 }, 'x'] })), 'only empty items: no field');
  const b = T.ttBlk({ ...base1, items: [{ id: 5, t: ' one ' }, { id: 5, t: 'two' }, { id: '', t: 'three' }, { id: '_', t: 'four' }, { id: 6, t: '' }, { id: 7, t: 'z'.repeat(90) }] });
  dq(b.items.map(x => x.t), ['one', 'two', 'three', 'four', 'z'.repeat(60)]);
  assert.ok(b.items.every(x => typeof x.id == 'string' && x.id && x.id != '_') && new Set(b.items.map(x => x.id)).size == 5, 'unique string ids: ' + JSON.stringify(b.items));
  const many = T.ttBlk({ ...base1, items: Array.from({ length: 30 }, (_, i) => ({ id: 'k' + i, t: 'item ' + i })) });
  assert.equal(many.items.length, 20);
  assert.equal(many.items[19].t, 'item 19');
  dq(T.ttNorm(JSON.parse(JSON.stringify(T.ttNorm({ templates: [{ id: 't', blocks: [{ ...base1, items: I('a', 'b') }] }] })))).templates[0].blocks[0].items, I('a', 'b'), 'survives ttNorm twice');
});
t('ttProg counts done items, uses the single switch "_" for a block without items, ignores removed items', () => {
  const blk = { id: 'b', items: I('a', 'b', 'c') }, ttl = { '2026-01-05': { b: { i1: true, i3: true, gone: true }, c: { _: true } } };
  dq(T.ttProg(ttl, '2026-01-05', blk), { done: 2, total: 3 });
  dq(T.ttProg(ttl, '2026-01-06', blk), { done: 0, total: 3 });
  dq(T.ttProg(ttl, '2026-01-05', { id: 'c' }), { done: 1, total: 1 });
  dq(T.ttProg({}, '2026-01-05', { id: 'c', items: [] }), { done: 0, total: 1 });
  dq(T.ttProg(undefined, '2026-01-05', blk), { done: 0, total: 3 });
});
t('ttlNorm keeps valid dates and true marks only; ttMark prunes empty containers', () => {
  const r = T.ttlNorm({ '2026-01-05': { b: { i1: true, i2: false, i3: 'true', _: true }, e: {}, z: [1] }, 'bad': { b: { i1: true } }, '2026-01-06': 5, '2026-01-07': { b: { i1: false } } });
  dq(r, { '2026-01-05': { b: { i1: true, _: true } } });
  dq(T.ttlNorm(null), {}); dq(T.ttlNorm([]), {});
  const o = { d: {} }; T.ttMark(o, '2026-01-05', 'b', 'i1', true); T.ttMark(o, '2026-01-05', 'b', 'i1', false);
  dq(o, { d: {} }, 'cleared mark leaves no empty containers');
});
t('Routine opens in Plan with a Plan | Day control under the title; Plan is the unchanged timeline', () => {
  const r = mk('routine').main();
  assert.ok(/aria-label="Routine view"/.test(r) && r.includes('data-a="ttmode" data-v="plan" aria-pressed="true"') && r.includes('data-a="ttmode" data-v="day" aria-pressed="false"'), 'segmented control');
  assert.ok(r.includes('id="ttw"') && r.includes('data-a="ttadd"') && !r.includes('data-a="ttit"'), 'timeline, no checkboxes');
});
t('Day: one card per block in time order with progress, checkboxes with aria-label, current block marked only for today', () => {
  const b = day(), r = b.main();
  assert.ok(!r.includes('id="ttw"'), 'no timeline in Day');
  assert.ok(r.indexOf('>Walk<') < r.indexOf('>Deep work<'), 'ordered by time');
  assert.ok(/<span class="rdv-p"[^>]*>0\/4<\/span>/.test(r), 'progress 0/4');
  assert.equal((r.match(/data-a="ttit"/g) || []).length, 5, '4 items + 1 switch');
  for (const x of ['Plan', 'Write', 'Review', 'Ship']) assert.ok(new RegExp(`data-a="ttit" data-d="${TK}" data-b="x1" data-i="i\\d"[^>]*aria-label="${x}"`).test(r), 'item ' + x);
  assert.ok(new RegExp(`data-b="x2" data-i="_"[^>]*aria-label="Walk"`).test(r), 'block without items has one labelled switch');
  assert.ok(r.includes('data-a="ttedit" data-id="x1" data-tp="t1"'), 'title opens the editor');
  assert.equal((r.match(/aria-current="time"/g) || []).length, 1, 'current block marked once');
  assert.ok(!/<(button|a)\b[^>]*>(?:(?!<\/button>).)*<input/.test(r), 'no checkbox inside a button');
  b.click('ttdnext'); b.flush();
  assert.ok(!b.main().includes('aria-current="time"'), 'not today: nothing marked');
});
t('Ticking an item saves S.ttl at once and updates progress; unticking clears it', () => {
  const b = day();
  box(b, TK, 'x1', 'i2'); b.flush(); noErr(b);
  dq(b.T.S().ttl, { [TK]: { x1: { i2: true } } });
  assert.ok(/<span class="rdv-p"[^>]*>1\/4<\/span>/.test(b.main()) && /data-i="i2"[^>]*checked/.test(b.main()), '1/4 and checked');
  box(b, TK, 'x1', 'i4'); b.flush();
  assert.ok(/>2\/4</.test(b.main()), '2/4');
  box(b, TK, 'x1', 'i2'); box(b, TK, 'x1', 'i4'); b.flush();
  dq(b.T.S().ttl, {}, 'cleared');
});
t('A block without items uses one switch (itemId "_") that counts as 1/1', () => {
  const b = day(); box(b, TK, 'x2', '_'); b.flush(); noErr(b);
  dq(b.T.S().ttl, { [TK]: { x2: { _: true } } });
  assert.ok(/data-b="x2" data-i="_"[^>]*checked/.test(b.main()), 'checked');
  dq(b.T.ev('ttProg(S.ttl,"' + TK + '",S.tt.templates[0].blocks.find(x=>x.id=="x2"))'), { done: 1, total: 1 });
});
t('Marks are per date; navigating days changes the viewed date and not S', () => {
  const b = day({ ttl: { [dayOf(-1)]: { x1: { i1: true, i2: true } } } });
  assert.ok(/>0\/4</.test(b.main()), 'today starts empty');
  const s0 = JSON.stringify(b.T.S());
  b.click('ttdprev'); b.flush(); noErr(b);
  assert.ok(/>2\/4</.test(b.main()), 'yesterday shows its marks');
  assert.ok(!b.main().includes('aria-current="time"') && b.main().includes('data-a="ttdtoday"'), 'no current block, Today button');
  b.click('ttdtoday'); b.flush();
  assert.ok(/>0\/4</.test(b.main()), 'back to today');
  assert.equal(JSON.stringify(b.T.S()), s0, 'navigation does not touch S');
});
t('A date with no routine says so and links to Plan', () => {
  const b = day({ tt: { n: 9, templates: [{ id: 't1', name: 'Day', blocks: BL() }], assign: {} } });
  b.T.ev('S.tt.assign={}'); b.T.ev('render()'); b.flush();
  const r = b.main();
  assert.ok(r.includes('No routine for this day') && r.includes('data-a="ttmode" data-v="plan"') && r.includes('Go to Plan'), 'message and link');
  b.click('ttmode', { v: 'plan' }); b.flush(); assert.ok(b.main().includes('id="ttw"'), 'link leads to Plan');
});
t('Tapping the title opens the block editor, which lists the checklist; removed items keep their old marks', () => {
  const b = day({ ttl: { [TK]: { x1: { i2: true } } } });
  b.click('ttedit', { id: 'x1', tp: 't1' }); b.flush();
  assert.equal(b.T.SH && b.T.SH.id, 'ptb');
  const h = b.sheet();
  assert.ok(h.includes('Checklist') && h.includes('>Write<') && (h.match(/data-a="ttitdel"/g) || []).length == 4 && h.includes('id="tt_newitem"'), 'list and field');
  assert.ok(!/data-a="(ttitup|ttitdn)"/.test(h), 'no reorder');
  press(b, 'ttitdel', '[data-i="i2"]'); noErr(b);
  press(b, 'ttsave'); noErr(b);
  const blk = b.T.S().tt.templates[0].blocks.find(x => x.id == 'x1');
  dq(blk.items.map(x => x.t), ['Plan', 'Review', 'Ship']);
  dq(b.T.S().ttl, { [TK]: { x1: { i2: true } } }, 'old mark kept');
  assert.ok(/>0\/3</.test(b.main()), 'removed item no longer counted');
});
t('Editor: add an item with the button and with Enter, dirty state follows, Save writes items, an empty list removes the field', () => {
  const b = mk('routine');
  b.click('ttedit', { id: 'x2' }); b.flush();
  assert.equal(b.T.ev('plDirty("ptb")'), false, 'clean on open');
  ty(b, 'tt_newitem', 'Stretch'); assert.equal(b.T.ev('plDirty("ptb")'), true, 'typed text is unsaved');
  press(b, 'ttitadd'); noErr(b);
  assert.ok(b.sheet().includes('>Stretch<') && b.el('tt_newitem').value === '', 'added and field cleared');
  ty(b, 'tt_newitem', 'Hydrate'); b.dom.active = b.el('tt_newitem'); b.key('Enter'); noErr(b);
  assert.ok(b.sheet().includes('>Hydrate<'), 'Enter adds');
  press(b, 'ttsave'); noErr(b);
  const x2 = () => b.T.S().tt.templates[0].blocks.find(x => x.id == 'x2');
  dq(x2().items.map(x => x.t), ['Stretch', 'Hydrate']);
  b.click('ttedit', { id: 'x2' }); b.flush();
  for (const i of x2().items.map(x => x.id)) press(b, 'ttitdel', '[data-i="' + i + '"]');
  press(b, 'ttsave'); noErr(b);
  assert.ok(!('items' in x2()), 'no empty items field');
  b.click('ttedit', { id: 'x2' }); b.flush(); ty(b, 'tt_newitem', 'Typed not added'); press(b, 'ttsave');
  dq(x2().items.map(x => x.t), ['Typed not added'], 'pending text is kept on Save');
});
t('Editor: the 20-item limit hides the field', () => {
  const b = mk('routine', { tt: tt([{ id: 'x1', title: 'Big', icon: 'laptop', color: 'slate', s: 60, e: 120, items: Array.from({ length: 20 }, (_, i) => ({ id: 'k' + i, t: 'n' + i })) }]) });
  b.click('ttedit', { id: 'x1' }); b.flush();
  assert.ok(!b.sheet().includes('id="tt_newitem"') && b.sheet().includes('Up to 20 items'));
});
t('Dashboard Now tile shows 2/4 for a block with items and opens Routine in Day', () => {
  const b = mk('dashboard', { ttl: { [TK]: { x1: { i1: true, i3: true } } } });
  const r = b.main();
  assert.ok(/data-sub="routine" data-tm="day"[^>]*>[\s\S]*Deep work<\/span><span class="mut pd-s">until [\s\S]*?<span class="mut pd-s"[^>]*>2\/4<\/span>/.test(r), 'tile has 2/4');
  const nb = mk('dashboard', { tt: tt([{ id: 'x1', title: 'Deep work', icon: 'laptop', color: 'slate', s: Math.max(0, nowMin() - 30), e: Math.min(1440, nowMin() + 30) }]) }).main();
  assert.ok(nb.includes('Deep work') && !/>\d\/\d</.test(nb.slice(nb.indexOf('Deep work'), nb.indexOf('Deep work') + 200)), 'no progress without items');
  const c = b.listeners.click, tile = { dataset: { sub: 'routine', tm: 'day' }, classList: { contains: () => false }, closest: () => tile, parentNode: { querySelector: () => null } };
  for (const f of c) f({ target: { closest: s => (s == '[data-sub]' || s == 'button' ? tile : null), classList: { contains: () => false } }, preventDefault() {}, composedPath: () => [] });
  b.flush(); noErr(b);
  assert.ok(b.main().includes('data-a="ttit"') && !b.main().includes('id="ttw"'), 'Routine opened in Day');
});
t('Backup, import and repair keep S.ttl; an old state without it gets an empty one', () => {
  const ttl = { [TK]: { x1: { i1: true } } };
  const b = mk('routine', { ttl });
  dq(b.T.S().ttl, ttl, 'loaded');
  const bk = JSON.parse(JSON.stringify(b.T.S()));
  dq(bk.ttl, ttl, 'backup has ttl');
  bk.ttl['bad'] = { x: { y: true } }; bk.ttl[TK].x1.i9 = 'yes';
  b.ctx.__x = bk; b.T.ev('normDeep(__x)');
  dq(JSON.parse(JSON.stringify(b.ctx.__x.ttl)), ttl, 'import normalizes and keeps the valid marks');
  const old = mk('routine', {}); dq(old.T.S().ttl, {}, 'old data: empty');
  const o2 = { tt: tt(BL()) }; b.ctx.__y = o2; b.T.ev('normDeep(__y)'); dq(JSON.parse(JSON.stringify(b.ctx.__y.ttl)), {});
});
t('Spanish: Plan | Día, Lista, empty-state and button texts', () => {
  const b = day({}, 'es');
  for (const [k, v] of [['Day', 'Día'], ['Checklist', 'Lista'], ['Add item', 'Añadir ítem'], ['Remove item', 'Quitar ítem'], ['No routine for this day', 'No hay rutina para este día'], ['Go to Plan', 'Ir a Plan'], ['Previous day', 'Día anterior'], ['Next day', 'Día siguiente'], ['New item', 'Nuevo ítem']]) assert.equal(b.T.ts(k), v, k);
  assert.equal(b.T.ts('2 of 4'), '2 de 4');
});
console.log('routine-checklist ok (' + n + ')');
