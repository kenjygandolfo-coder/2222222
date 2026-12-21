/* Dev-only test (forma-v204): Supplements card and sheet rebuild. Run: node tools/supplements-sheet.test.mjs */
import { home, assert, noErr, same, TD, addDays } from './sheet-harness.mjs';

let n = 0;
const t = (name, f) => { f(); n++; };
const mig = { mig: 1 };
const sup = (items, log = {}) => ({ mig: 1, nid: items.length + 1, items, log });
const CRE = { id: 1, name: 'Creatine', dose: '3-5 g', emoji: 'creatine' }, ZN = { id: 2, name: 'Zinc', dose: '', emoji: '' };
const openSheet = b => { b.click('sov', { v: 'sup' }); b.flush(); };
const circ = (b, id, d) => b.click('supcd', { id: id + ':' + d });

t('(1) empty state: two buttons, no bar; quick creatine adds the item once, undo removes it', () => {
  const b = home({ tv: { sup: true }, sup: sup([]) });
  const h = b.main();
  assert.ok(h.includes('data-a="supqc">Add creatine (3-5 g)</button>') && h.includes('data-a="supo" data-id="new"'), 'two buttons');
  assert.ok(!h.includes('class="bar"') || !/data-v="sup"[\s\S]{0,200}class="bar"/.test(h));
  b.click('supqc'); b.flush();
  const it = b.T.S().sup.items; assert.equal(it.length, 1);
  same([it[0].name, it[0].dose, it[0].emoji], ['Creatine', '3-5 g', 'creatine']);
  b.click('supqc'); b.flush(); assert.equal(b.T.S().sup.items.length, 1, 'a second tap adds nothing');
  assert.equal(b.T.ev("undoSpec('supqc',{dataset:{}})[0]"), 'Added creatine');
  b.T.ev('undoDo(0)'); assert.equal(b.T.S().sup.items.length, 0, 'undo');
  noErr(b);
});

t('(2) card with items: N of M taken, bar and a button that opens the sheet', () => {
  const b = home({ tv: { sup: true }, sup: sup([CRE, ZN], { [TD]: { 1: 1 } }) });
  const h = b.main();
  assert.ok(h.includes('<b>1</b><span class="mut">of 2 taken</span>') && h.includes('width:50%') && h.includes('data-a="sov" data-v="sup"'));
  assert.ok(!h.includes('data-a="supqc"'));
  noErr(b);
});

t('(3) mark and unmark a past day with a circle; aria-pressed and aria-label follow', () => {
  const d = addDays(-2), wd = new Date(d + 'T00:00').toLocaleDateString('en-US', { weekday: 'long' });
  const b = home({ tv: { sup: true }, sup: sup([CRE]) }); openSheet(b);
  assert.ok(b.sheet().includes(`aria-pressed="false" aria-label="Creatine, ${wd}, not taken"`));
  circ(b, 1, d); b.flush();
  assert.equal(b.T.S().sup.log[d][1], 1);
  assert.ok(b.sheet().includes(`aria-pressed="true" aria-label="Creatine, ${wd}, taken"`), 'repainted taken');
  circ(b, 1, d); b.flush(); same(b.T.S().sup.log, {}, 'unmarked and empty day removed');
  circ(b, 1, '2020-01-01'); circ(b, 1, 'x:y'); same(b.T.S().sup.log, {}, 'dates outside the 7 shown are ignored');
  assert.equal(b.T.ev("undoSpec('supcd',{dataset:{}})[0]"), 'Changed supplement day');
  noErr(b);
});

t('(4) states: taken has a check, missed past day a ring with an icon, today pending is dashed', () => {
  const b = home({ tv: { sup: true }, sup: sup([CRE], { [addDays(-1)]: { 1: 1 } }) }); openSheet(b);
  const h = b.sheet();
  assert.ok(new RegExp('<i class="on"><span class="ic[^>]*>').test(h), 'check on taken');
  assert.ok(/<i class="miss"><span class="ic/.test(h), 'missed icon');
  assert.ok(/<i class="pend"><\/i>/.test(h), 'today pending');
  noErr(b);
});

t('(5) streak counts back from today, or from yesterday while today is still open', () => {
  const log = {}; for (const k of [-1, -2, -3, -5]) log[addDays(k)] = { 1: 1 };
  const b = home({ tv: { sup: true }, sup: sup([CRE], log) }); openSheet(b);
  assert.ok(b.sheet().includes('3-day streak'), 'today open: from yesterday');
  b.click('suptog', { id: '1' }); b.flush();
  assert.ok(b.sheet().includes('4-day streak'), 'today marked: 4');
  assert.equal(b.T.ev('supStreak(S,1,today())'), 4);
  noErr(b);
});

t('(6) Mark all taken shows only when something is missing, marks the viewed day in one undoable step', () => {
  const b = home({ tv: { sup: true }, sup: sup([CRE, ZN], { [TD]: { 1: 1 } }) }); openSheet(b);
  assert.ok(b.sheet().includes('data-a="supall"'));
  b.click('supall'); b.flush();
  same(b.T.S().sup.log[TD], { 1: 1, 2: 1 });
  assert.ok(!b.sheet().includes('data-a="supall"'), 'button gone when all taken');
  assert.equal(b.T.ev("undoSpec('supall',{dataset:{}})[0]"), 'Marked all supplements taken');
  noErr(b);
});

t('(7) Spanish labels and Quick log inherit the list', () => {
  const b = home({ tv: { sup: true }, sup: sup([CRE]) }, 'es'); b.T.ev("LANG='es';LOC='es'");
  openSheet(b);
  assert.ok(/aria-label="Creatine, [^"]+, no tomado"/.test(b.sheet()));
  const b2 = home({ tv: { sup: true }, sup: sup([CRE, ZN]) }); b2.openSheet(); b2.click('qls'); b2.flush();
  assert.ok(b2.sheet().includes('data-a="supcd"') && b2.sheet().includes('data-a="supall"') && b2.sheet().includes('qlad'));
  noErr(b); noErr(b2);
});

console.log('PASS supplements-sheet (' + n + ' groups)');
