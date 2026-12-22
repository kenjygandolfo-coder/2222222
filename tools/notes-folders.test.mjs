/* Dev-only test (forma-v233): Planner Notes folders (S.nfold, note.fold). Normalization, create/rename/delete, one level,
   navigation, note sheet folder select, search with path, backup round trip, old backup, ES. Run: node tools/notes-folders.test.mjs */
import fs from 'node:fs';
import { assert, boot, base, noErr } from './sheet-harness.mjs';
const SRC = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
let n = 0;
const t = (name, f) => { try { f() } catch (e) { e.message = name + ': ' + e.message; throw e } n++; console.log('ok - ' + name) };
const J = JSON.stringify;
const note = (id, title, o) => Object.assign({ id, title, body: 'body ' + title, created: 1000 + id, updated: 1000 + id }, o);
const mk = (st, lang) => { const b = boot(base(Object.assign({ sec: 'planner', subOf: { planner: 'notes' } }, st)), lang); b.T.goSection('planner'); b.T.ev('goSub("notes")'); b.flush(); noErr(b); return b };
const norm = st => boot(base(st), 'en').T.S();
const FOLD = [{ id: 20, name: 'Work' }, { id: 21, name: 'Ideas', parent: 20 }, { id: 22, name: 'Home' }];
const NOTES = [note(1, 'Loose'), note(2, 'InWork', { fold: 20 }), note(3, 'InIdeas', { fold: 21 }), note(4, 'InHome', { fold: 22 })];
const rich = lang => mk({ nid: 30, nfold: J(FOLD) && JSON.parse(J(FOLD)), notes: JSON.parse(J(NOTES)) }, lang);
const open = (b, id) => { b.click('nfopen', { id: String(id) }); b.flush() };
const save = (b, name) => { b.set('nf_name', name); b.click('nfsave'); b.flush() };
const has = (h, s) => h.includes(s), titles = h => [...h.matchAll(/<b class="pl-t">([^<]*)<\/b>/g)].map(m => m[1]);

t('normalization: orphans, depth, names, ids; no empty field added', () => {
  const s = norm({ nid: 5, notes: [note(1, 'a', { fold: 3 }), note(2, 'b', { fold: 77 }), note(3, 'c', { fold: 'x' })], nfold: [
    { id: 3, name: '  Root  ' }, { id: 4, name: 'Sub', parent: 3 }, { id: 5, name: 'Deep', parent: 4 }, { id: 6, name: 'Lost', parent: 99 },
    { id: 7, name: '   ' }, { id: 3, name: 'Dup' }, { id: 8, name: 'x'.repeat(60) }, { id: 9, name: 'Self', parent: 9 }, 'bad', null] });
  assert.equal(J(s.nfold.map(f => [f.id, f.name.length > 10 ? f.name.length : f.name, f.parent || 0])), J([[3, 'Root', 0], [4, 'Sub', 3], [5, 'Deep', 0], [6, 'Lost', 0], [8, 40, 0], [9, 'Self', 0]]));
  assert.equal(s.notes[0].fold, 3); assert.ok(!('fold' in s.notes[1]) && !('fold' in s.notes[2]));
  assert.ok(s.nid > 9, 'nid beyond folder ids');
  const e = norm({ notes: [note(1, 'a', { fold: 2 })], nfold: [] }); assert.ok(!('nfold' in e) && !('fold' in e.notes[0]));
  assert.ok(!('nfold' in norm({ notes: [note(1, 'a')] })));
});
t('old backup without folders imports unchanged and renders in the root', () => {
  const o = note(1, 'Old'), s = norm({ notes: [o] });
  assert.equal(J(s.notes[0]), J(o)); assert.ok(!('nfold' in s));
  const b = mk({ notes: [o] }); assert.ok(has(b.main(), 'Old')); assert.ok(has(b.main(), 'data-a="nfnew"')); assert.ok(!has(b.main(), 'data-a="nfback"'));
});
t('root view: folders with counts, then notes without folder', () => {
  const b = rich(), h = b.main();
  assert.equal(J(titles(h)), J(['Home', 'Work', 'Loose']));
  assert.ok(has(h, '1 note</span>') && has(h, '2 notes · 1 folder</span>'));
  assert.ok(!has(h, 'InWork') && !has(h, 'InIdeas'));
});
t('navigation: open folder, subfolders and notes, Back, one level only', () => {
  const b = rich(); open(b, 20); let h = b.main();
  assert.equal(J(titles(h)), J(['Ideas', 'InWork'])); assert.ok(has(h, 'data-a="nfback"') && has(h, 'data-a="nfnew"') && has(h, 'data-a="nfren"') && has(h, 'data-a="nfdelask"'));
  open(b, 21); h = b.main();
  assert.equal(J(titles(h)), J(['InIdeas'])); assert.ok(!has(h, 'data-a="nfnew"'), 'no new folder inside a subfolder'); assert.ok(has(h, 'Work / Ideas</h3>'));
  b.click('nfback'); b.flush(); assert.ok(has(b.main(), '>Work</h3>'));
  b.click('nfback'); b.flush(); assert.ok(!has(b.main(), 'data-a="nfback"') && has(b.main(), 'Loose'));
  noErr(b);
});
t('open folder resets on section change (plqReset) and when the folder is gone', () => {
  const b = rich(); open(b, 22); b.T.ev('goSub("tasks")'); b.T.ev('goSub("notes")'); b.flush();
  assert.ok(!has(b.main(), 'data-a="nfback"'));
  open(b, 22); b.T.S().nfold = b.T.S().nfold.filter(f => f.id != 22); b.T.render(); b.flush(); assert.ok(!has(b.main(), 'data-a="nfback"')); noErr(b);
});
t('create a folder (trimmed, 40 max, empty refused) and a subfolder inside a folder', () => {
  const b = mk({ notes: [] }); b.click('nfnew'); b.flush();
  assert.ok(has(b.sheet(), 'id="nf_name"') && has(b.sheet(), 'maxlength="40"'));
  save(b, '   '); assert.ok(!b.T.S().nfold, 'empty refused'); assert.ok(has(b.sheet(), 'id="nf_name"'), 'sheet stays open');
  save(b, '  Work  ' + 'x'.repeat(50)); const f = b.T.S().nfold[0];
  assert.equal(f.name.length, 40); assert.ok(f.name.startsWith('Work  x') && !('parent' in f)); assert.ok(!has(b.sheet(), 'nf_name'), 'sheet closed');
  open(b, f.id); b.click('nfnew'); b.flush(); save(b, 'Sub');
  const s = b.T.S().nfold; assert.equal(s.length, 2); assert.equal(s[1].parent, f.id); assert.ok(s[1].id != f.id);
  open(b, s[1].id); assert.ok(!has(b.main(), 'data-a="nfnew"'), 'one level only'); noErr(b);
});
t('rename a folder', () => {
  const b = rich(); open(b, 21); b.click('nfren'); b.flush(); assert.ok(has(b.sheet(), 'value="Ideas"'));
  save(b, ' Plans '); assert.equal(b.T.S().nfold.find(f => f.id == 21).name, 'Plans'); assert.ok(has(b.main(), 'Work / Plans</h3>'));
  b.click('nfren'); b.flush(); b.set('nf_name', ''); b.click('nfsave'); b.flush(); assert.equal(b.T.S().nfold.find(f => f.id == 21).name, 'Plans'); noErr(b);
});
t('delete a root folder: asks first, notes go to the root, subfolders become root folders, nothing lost', () => {
  const b = rich(); open(b, 20); b.click('nfdelask'); b.flush();
  assert.ok(has(b.sheet(), 'data-a="nfdel"') && has(b.sheet(), 'No notes are deleted')); assert.equal(b.T.S().nfold.length, 3, 'nothing deleted before confirming');
  b.click('nfcancel'); b.flush(); assert.equal(b.T.S().nfold.length, 3);
  b.click('nfdelask'); b.flush(); b.click('nfdel'); b.flush();
  const s = b.T.S(); assert.equal(s.notes.length, 4);
  assert.ok(!('fold' in s.notes.find(x => x.id == 2)), 'its note moved to the root');
  assert.equal(s.notes.find(x => x.id == 3).fold, 21, 'the note of the subfolder stays there');
  assert.equal(J(s.nfold.map(f => [f.id, f.parent || 0])), J([[21, 0], [22, 0]]));
  assert.ok(!has(b.main(), 'data-a="nfback"'), 'back to the root view'); assert.equal(J(titles(b.main())), J(['Home', 'Ideas', 'InWork', 'Loose']));
  noErr(b);
});
t('delete a subfolder: its notes go up to the parent folder', () => {
  const b = rich(); open(b, 20); open(b, 21); b.click('nfdelask'); b.flush(); b.click('nfdel'); b.flush();
  const s = b.T.S(); assert.equal(s.notes.length, 4); assert.equal(s.notes.find(x => x.id == 3).fold, 20);
  assert.equal(J(s.nfold.map(f => f.id)), J([20, 22])); assert.ok(has(b.main(), '>Work</h3>'), 'now in the parent folder'); assert.ok(has(b.main(), 'InIdeas') && has(b.main(), 'InWork'));
  const c = rich(); open(c, 22); c.click('nfdelask'); c.flush(); c.click('nfdel'); c.flush(); assert.equal(c.T.S().nfold.length, 2); assert.ok(!('fold' in c.T.S().notes.find(x => x.id == 4)));
  const d = mk({ notes: [note(1, 'a', { fold: 5 })], nfold: [{ id: 5, name: 'Only' }], nid: 10 }); open(d, 5); d.click('nfdelask'); d.flush(); d.click('nfdel'); d.flush();
  assert.ok(!('nfold' in d.T.S()), 'no empty array left'); noErr(d);
});
t('delete folder is undoable', () => {
  const b = rich(); open(b, 20); b.click('nfdelask'); b.flush(); b.click('nfdel'); b.flush();
  assert.ok(has(b.toast().innerHTML || '', 'data-a="tundo"')); b.click('tundo', { tok: b.T.ev('UNDO_TOK') }); b.flush();
  const s = b.T.S(); assert.equal(s.nfold.length, 3); assert.equal(s.notes.find(x => x.id == 2).fold, 20); assert.equal(s.nfold.find(f => f.id == 21).parent, 20); noErr(b);
});
t('note sheet: folder select with "Parent / Child", new note takes the open folder, change and clear', () => {
  const b = rich(); open(b, 21); b.click('nnew'); b.flush();
  let sh = b.sheet(); assert.ok(has(sh, '<select id="nk_fold"') && has(sh, '>No folder</option>') && has(sh, '>Work / Ideas</option>') && has(sh, '<option value="21" selected>'));
  assert.ok(sh.indexOf('>Home</option>') < sh.indexOf('>Work</option>') && sh.indexOf('>Work</option>') < sh.indexOf('>Work / Ideas</option>'));
  b.set('nk_title', 'Fresh'); b.click('nsave'); b.flush();
  const nn = b.T.S().notes.find(x => x.title == 'Fresh'); assert.equal(nn.fold, 21); assert.deepEqual(Object.keys(nn).sort(), ['body', 'created', 'fold', 'id', 'title', 'updated']);
  b.click('nedit', { id: String(nn.id) }); b.flush(); assert.ok(has(b.sheet(), '<option value="21" selected>'));
  b.set('nk_fold', '22'); b.click('nsave'); b.flush(); assert.equal(b.T.S().notes.find(x => x.id == nn.id).fold, 22);
  b.click('nedit', { id: String(nn.id) }); b.flush(); b.set('nk_fold', ''); b.click('nsave'); b.flush(); assert.ok(!('fold' in b.T.S().notes.find(x => x.id == nn.id)));
  const r = rich(); r.click('nnew'); r.flush(); r.set('nk_title', 'Top'); r.click('nsave'); r.flush(); assert.ok(!('fold' in r.T.S().notes.find(x => x.title == 'Top')), 'root note has no fold');
  const e = mk({ notes: [note(1, 'a')] }); e.click('nedit', { id: '1' }); e.flush(); assert.ok(!has(e.sheet(), 'nk_fold'), 'no select while no folders exist');
  noErr(b);
});
t('note sheet dirty tracking includes the folder; title and body saved unchanged', () => {
  const b = rich(); b.click('nedit', { id: '2' }); b.flush(); assert.equal(b.T.ev('plDirty("pnt")'), false);
  b.set('nk_fold', '22'); assert.equal(b.T.ev('plDirty("pnt")'), true); b.click('nsave'); b.flush();
  const x = b.T.S().notes.find(q => q.id == 2); assert.equal(x.title, 'InWork'); assert.equal(x.body, 'body InWork'); assert.equal(x.fold, 22);
});
t('search spans all folders and shows the path; 4 notes keep the field visible', () => {
  const b = rich(); assert.ok(has(b.main(), 'id="nsq"')); open(b, 22);
  b.T.ev("plq.nsq='in'"); assert.equal(b.T.ev('plNotesList()').includes('data-a="nfopen"'), false);
  const l = b.T.ev('plNotesList()'); assert.equal(J(titles(l).sort()), J(['InHome', 'InIdeas', 'InWork']));
  assert.ok(has(l, '>Work / Ideas</span>') && has(l, '>Work</span>') && has(l, '>Home</span>'));
  b.T.ev("plq.nsq='loose'"); assert.ok(!has(b.T.ev('plNotesList()'), 'nf-path'), 'root note has no path');
  b.T.ev("plq.nsq='zzz'"); assert.ok(has(b.T.ev('plNotesList()'), 'No matches'));
  const f = mk({ notes: NOTES.slice(0, 3).map(x => ({ ...x })), nfold: [{ id: 20, name: 'Work' }], nid: 30 }); assert.ok(!has(f.main(), 'id="nsq"'), 'under 4 notes: no field');
});
t('backup round trip keeps folders and note folders', () => {
  const a = rich(); a.click('nnew'); a.flush(); a.set('nk_title', 'New'); a.click('nsave'); a.flush();
  const out = JSON.parse(J(a.T.S())), b = boot(out, 'en'); b.T.goSection('planner'); b.T.ev('goSub("notes")'); b.flush(); noErr(b);
  assert.equal(J(b.T.S().nfold), J(a.T.S().nfold)); assert.equal(J(b.T.S().notes.map(x => [x.id, x.fold])), J(a.T.S().notes.map(x => [x.id, x.fold])));
  open(b, 21); assert.ok(has(b.main(), 'InIdeas'));
  const c = JSON.parse(J(out)); c.nfold.push({ id: 23, name: 'X', parent: 21 }); c.notes[0].fold = 777;
  const s = boot(c, 'en').T.S(); assert.ok(!s.nfold.some(f => f.id == 23) || !s.nfold.find(f => f.id == 23).parent); assert.ok(!('fold' in s.notes[0]));
});
t('ES: texts through the dictionary', () => {
  const b = rich('es'), ts = b.T.ts;
  for (const [a, e] of [['New folder', 'Nueva carpeta'], ['Rename', 'Renombrar'], ['Delete folder', 'Eliminar carpeta'], ['Back', 'Atrás'], ['No folder', 'Sin carpeta'], ['Folder', 'Carpeta'], ['Folder name', 'Nombre de la carpeta'], ['Rename folder', 'Renombrar carpeta'], ['This folder is empty', 'Esta carpeta está vacía'], ['Folder saved', 'Carpeta guardada'], ['Folder deleted', 'Carpeta eliminada'], ['Deleted folder', 'Carpeta eliminada'], ['Enter a folder name', 'Escribe un nombre para la carpeta'], ['Notes and subfolders move up one level. No notes are deleted.', 'Las notas y subcarpetas suben un nivel. No se borra ninguna nota.']])
    assert.equal(ts(a), e);
  assert.ok(has(b.main(), '2 notas · 1 carpeta</span>') && has(b.main(), '1 nota</span>'));
  assert.ok(!/[—]/.test(b.T.ev('plNotesList()')));
});
t('structure: controls at least 44px, no nested interactive elements', () => {
  const html = (b => { open(b, 20); return b.main() })(rich());
  assert.ok(/\.nf-b\{[^}]*min-height:44px/.test(SRC));
  const cards = html.split('<div class="card').slice(1); for (const c of cards) assert.equal((c.match(/<button/g) || []).length <= 1, true);
  assert.ok(!/<button[^>]*>(?:(?!<\/button>).)*<(?:button|a|select|input)\b/.test(html), 'no interactive inside a button');
});
console.log(`notes-folders: ${n} tests passed`);
