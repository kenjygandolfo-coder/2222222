/* Dev-only test: Import / Restore locks every write of the stored state until the page reloads, other tabs reload on a storage event, and the
   confirmation shows the date and time of the copy (forma-v236). Boots the real index.html script in the sheet-harness vm.
   Run: node tools/import-restore-lock.test.mjs */
import assert from 'node:assert/strict';
import { boot, base, html, js } from './sheet-harness.mjs';

const tests = [];
const t = (name, f) => tests.push([name, f]);
const DAY = '2026-03-05';
const KEY = 'forma1';

/* what the imported copy holds: one task and one meal on a specific day */
const copyState = () => base({
  nid: 5, tasks: [{ id: 4, title: 'Imported task', desc: '', prio: 'med', due: '', done: false, created: 1 }],
  foods: [{ id: 7, name: 'Rice', k: 130, p: 3, c: 28, f: 0 }],
  log: { [DAY]: [{ i: 7, q: 1 }] },
});
const oldState = () => base({ nid: 2, tasks: [{ id: 1, title: 'Old task', desc: '', prio: 'med', due: '', done: false, created: 1 }], foods: [], log: {} });
const copyJson = (extra = {}) => JSON.stringify(Object.assign(copyState(), extra));

/* one page; reloads are counted instead of performed */
function page(state, lang = 'en') {
  const b = boot(state, lang);
  const reloads = { n: 0 };
  b.ctx.location.reload = () => { reloads.n++ };
  const ls = () => JSON.parse(b.ctx.localStorage.getItem(KEY));
  const confirm = () => { b.click('cfmyes'); b.flush() };
  const text = () => ({ t: b.el('cfmt').textContent, b: b.el('cfmb').textContent });
  const ask = (json, when, drv) => { const q = b.T.ev('impParse(' + JSON.stringify(json) + ')'); assert.ok(q, 'copy parses'); b.T.ev('impConfirm(' + ['(' + JSON.stringify(q.o) + ')', JSON.stringify(q.c), q.dropped, JSON.stringify(when ?? ''), 'undefined', drv ? 1 : 0].join(',') + ')'); };
  const fireStorage = ev => { for (const f of b.listeners['w:storage'] || []) f(ev) };
  const hide = () => { for (const f of b.listeners['w:pagehide'] || []) f({}); b.ctx.document.hidden = true; for (const f of b.listeners.visibilitychange || []) f({}); b.ctx.document.hidden = false };
  return { b, reloads, ls, confirm, text, ask, fireStorage, hide };
}

t('Import with an open workout: pagehide and visibilitychange cannot overwrite the copy', () => {
  const p = page(oldState());
  p.b.T.ev("glg=0;glgDirty=true;glgD='" + DAY + "'");
  p.ask(copyJson());
  p.confirm();
  assert.equal(p.reloads.n, 1, 'reloads after writing the copy');
  p.hide();
  p.b.T.ev('save()');
  const s = p.ls();
  assert.deepEqual(s.tasks.map(x => x.title), ['Imported task']);
  assert.deepEqual(s.log[DAY], [{ i: 7, q: 1 }]);
  assert.equal(s.foods[0].name, 'Rice');
  assert.equal(s.gym && s.gym.draft, undefined, 'no workout draft from the old state');
  assert.deepEqual(p.b.errs, []);
});

t('Import with an open workout: the lock is also taken before the write, so no draft lands between', () => {
  const p = page(oldState());
  p.b.T.ev("glg=0;glgDirty=true");
  const seen = [];
  const set = p.b.ctx.localStorage.setItem;
  p.b.ctx.localStorage.setItem = (k, v) => { if (k == KEY) seen.push(p.b.T.ev('saveLock')); set(k, v) };
  p.ask(copyJson());
  p.confirm();
  assert.equal(seen[seen.length - 1], true, 'saveLock is already set when the copy is written');
});

t('Import write fails: save is unlocked again and the error toast shows', () => {
  const p = page(oldState());
  const set = p.b.ctx.localStorage.setItem;
  p.b.ctx.localStorage.setItem = (k, v) => { if (k == KEY) throw new Error('quota'); set(k, v) };
  p.ask(copyJson());
  p.confirm();
  assert.equal(p.reloads.n, 0, 'no reload');
  assert.equal(p.b.T.ev('saveLock'), false, 'unlocked');
  assert.match(p.b.toast().textContent, /Could not import the backup/);
  p.b.ctx.localStorage.setItem = set;
  p.b.T.ev("S.tasks.push({id:9,title:'Later',desc:'',prio:'med',due:'',done:false,created:2});save()");
  assert.ok(p.ls().tasks.some(x => x.title == 'Later'), 'save works again');
});

t('Reset all data locks save before removing the state', () => {
  const p = page(oldState());
  const rm = p.b.ctx.localStorage.removeItem;
  const seen = [];
  p.b.ctx.localStorage.removeItem = k => { if (k == KEY) seen.push(p.b.T.ev('saveLock')); rm(k) };
  p.b.T.ev('rsOk=()=>true;rsErase()');
  assert.deepEqual(seen, [true]);
  p.b.T.ev('save()');
  assert.equal(p.b.ctx.localStorage.getItem(KEY), null, 'nothing re-created');
});

/* two pages over one storage object; a write by one page raises a storage event in the other */
function world() {
  const shared = {};
  const pages = [];
  const w = { shared, pages, reloaded: [], spawns: 0 };
  w.spawn = (state, lang) => {
    const p = page(state, lang);
    const start = p.b.ctx.localStorage.getItem(KEY);
    const ls = p.b.ctx.localStorage;
    ls.getItem = k => shared[k] ?? null;
    ls.removeItem = k => { const old = shared[k]; delete shared[k]; if (old !== undefined) w.notify(p, { key: k, newValue: null }) };
    ls.setItem = (k, v) => { const old = shared[k]; shared[k] = String(v); if (old !== String(v)) w.notify(p, { key: k, newValue: String(v) }) };
    p.b.ctx.location.reload = () => { p.reloads.n++; p.gone = true; w.reloaded.push(p) };
    const old = shared[KEY];
    shared[KEY] = start;
    if (old !== start) w.notify(p, { key: KEY, newValue: start });
    pages.push(p); w.spawns++;
    return p;
  };
  w.notify = (from, ev) => { for (const o of pages) if (o !== from && !o.gone) o.fireStorage(ev) };
  /* a page that called reload no longer gets events; the reload replaces the page with a fresh one that reads the shared state (and may write at startup) */
  w.pump = () => {
    let n = 0;
    while (w.reloaded.length) {
      if (++n > 20) throw new Error('reload loop');
      const p = w.reloaded.shift();
      pages.splice(pages.indexOf(p), 1);
      w.spawn(JSON.parse(shared[KEY]));
    }
  };
  return w;
}

t('Two pages: B imports, A is locked, keeps B data and reloads once; repeated events do nothing', () => {
  const w = world();
  const A = w.spawn(oldState()), B = w.spawn(oldState());
  w.reloaded.length = 0;
  B.ask(copyJson());
  B.confirm();
  const imported = w.shared[KEY];
  assert.equal(A.reloads.n, 1, 'A reloaded once');
  assert.equal(A.b.T.ev('saveLock'), true, 'A is locked');
  A.hide();
  A.b.T.ev("S.tasks.push({id:9,title:'Stale',desc:'',prio:'med',due:'',done:false,created:2});save()");
  assert.equal(w.shared[KEY], imported, 'A cannot overwrite the copy');
  A.fireStorage({ key: KEY, newValue: imported });
  A.fireStorage({ key: KEY, newValue: 'again' });
  assert.equal(A.reloads.n, 1, 'still one reload');
  const s = JSON.parse(w.shared[KEY]);
  assert.deepEqual(s.tasks.map(x => x.title), ['Imported task']);
  assert.deepEqual(s.log[DAY], [{ i: 7, q: 1 }]);
});

t('Two pages: after every reload both pages settle (no ping-pong)', () => {
  const w = world();
  const A = w.spawn(oldState()), B = w.spawn(oldState());
  w.reloaded.length = 0;
  B.ask(copyJson());
  B.confirm();
  const spawnsBefore = w.spawns;
  w.pump();
  assert.ok(w.spawns - spawnsBefore <= 2, 'at most one reload per page, got ' + (w.spawns - spawnsBefore));
  assert.equal(w.reloaded.length, 0);
  const s = JSON.parse(w.shared[KEY]);
  assert.deepEqual(s.tasks.map(x => x.title), ['Imported task']);
  assert.deepEqual(s.log[DAY], [{ i: 7, q: 1 }]);
});

t('An ordinary save in another page (different value) locks and reloads this page once', () => {
  const w = world();
  const A = w.spawn(oldState()), B = w.spawn(oldState());
  w.reloaded.length = 0;
  B.b.T.ev("S.tasks.push({id:9,title:'Edit',desc:'',prio:'med',due:'',done:false,created:2});save()");
  assert.equal(A.reloads.n, 1, 'reloaded');
  assert.equal(A.b.T.ev('saveLock'), true, 'locked');
  assert.equal(B.reloads.n, 0, 'the writer does not reload');
});

t('Open workout in the receiving tab: locked and toast, no reload, draft cannot overwrite the newer copy', () => {
  const w = world();
  const A = w.spawn(oldState()), B = w.spawn(oldState());
  w.reloaded.length = 0;
  A.b.T.ev("glg=0;glgDirty=true");
  B.ask(copyJson());
  B.confirm();
  assert.equal(A.reloads.n, 0, 'the open workout is not discarded by a reload');
  assert.equal(A.b.T.ev('saveLock'), true, 'but the tab cannot overwrite the copy');
  assert.match(A.b.toast().textContent, /another tab/);
  const imported = w.shared[KEY];
  A.hide();
  assert.equal(w.shared[KEY], imported);
});

t('Import event inside the 5 s breaker window: the tab is still locked', () => {
  const p = page(oldState());
  const ss = { v: String(Date.now()), getItem() { return this.v }, setItem(k, v) { this.v = v } };
  Object.defineProperty(p.b.ctx, 'sessionStorage', { value: ss, configurable: true });
  p.fireStorage({ key: KEY, newValue: '{"x":1}' });
  assert.equal(p.reloads.n, 0, 'breaker holds the reload');
  assert.equal(p.b.T.ev('saveLock'), true, 'but save is locked');
});

t('A save dropped by a cross-tab lock shows the another-tab toast once; the import lock stays quiet', () => {
  const p = page(oldState());
  const ss = { v: String(Date.now()), getItem() { return this.v }, setItem(k, v) { this.v = v } };
  Object.defineProperty(p.b.ctx, 'sessionStorage', { value: ss, configurable: true });
  p.fireStorage({ key: KEY, newValue: '{"x":1}' });
  p.b.toast().textContent = '';
  p.b.T.ev('save()');
  assert.match(p.b.toast().textContent, /Data changed in another tab/);
  p.b.toast().textContent = '';
  p.b.T.ev('save()');
  assert.equal(p.b.toast().textContent, '', 'throttled to once');
  const e = page(oldState(), 'es');
  e.b.T.ev("setLang('es');glg=0;glgDirty=true");
  e.fireStorage({ key: KEY, newValue: '{"x":1}' });
  e.b.toast().textContent = '';
  e.b.T.ev('save()');
  assert.match(e.b.toast().textContent, /Los datos cambiaron en otra pestaña/, 'dirty workout: warned again when its save is dropped');
  const q = page(oldState());
  q.b.T.ev('saveLock=true');
  q.b.toast().textContent = '';
  q.b.T.ev('save()');
  assert.equal(q.b.toast().textContent, '', 'import/reset lock: no toast');
});

t('sessionStorage unavailable: still locks and reloads once', () => {
  const p = page(oldState());
  Object.defineProperty(p.b.ctx, 'sessionStorage', { get() { throw new Error('denied') }, configurable: true });
  p.fireStorage({ key: KEY, newValue: '1' });
  p.fireStorage({ key: KEY, newValue: '2' });
  assert.equal(p.reloads.n, 1);
  assert.equal(p.b.T.ev('saveLock'), true);
});

t('A storage event carrying what this page wrote is ignored', () => {
  const p = page(oldState());
  p.b.T.ev('save()');
  const mine = p.b.ctx.localStorage.getItem(KEY);
  p.fireStorage({ key: KEY, newValue: mine });
  p.fireStorage({ key: 'other', newValue: 'x' });
  assert.equal(p.reloads.n, 0);
  assert.equal(p.b.T.ev('saveLock'), false);
});

t('State key with a different value or a clear locks and reloads once; other keys are ignored', () => {
  const p = page(oldState());
  p.fireStorage({ key: 'other', newValue: 'x' });
  assert.equal(p.reloads.n, 0);
  p.fireStorage({ key: KEY, newValue: '{"x":1}' });
  p.fireStorage({ key: KEY, newValue: null });
  assert.equal(p.reloads.n, 1);
  assert.equal(p.b.T.ev('saveLock'), true);
  const q = page(oldState());
  q.fireStorage({ key: null, newValue: null });
  assert.equal(q.reloads.n, 1, 'clear() from another tab reloads');
});

t('Confirmation shows date and time: file import (backup bkLast) and Drive copy', () => {
  const when = '2026-12-29T15:42:00.000Z';
  const fmtEn = new Date(when).toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' });
  const fmtEs = new Date(when).toLocaleString('es', { dateStyle: 'medium', timeStyle: 'short' });
  const p = page(oldState());
  p.ask(copyJson(), when);
  assert.ok(p.text().b.startsWith('Backup from ' + fmtEn + '. '), p.text().b);
  assert.match(p.text().b, /\d:\d\d/, 'has a time');
  p.ask(copyJson(), when, true);
  assert.ok(p.text().b.startsWith('Google Drive copy from ' + fmtEn + '. '), p.text().b);
  const e = page(oldState(), 'es');
  e.b.T.ev("setLang('es')");
  e.ask(copyJson(), when);
  assert.ok(e.text().b.startsWith('Copia del ' + fmtEs + '. '), e.text().b);
  e.ask(copyJson(), when, true);
  assert.ok(e.text().b.startsWith('Copia de Google Drive del ' + fmtEs + '. '), e.text().b);
  p.ask(copyJson(), '');
  assert.ok(p.text().b.startsWith('Your current data'), 'no date: no prefix');
});

t('File import passes the backup bkLast, else the file lastModified', async () => {
  const when = '2026-11-02T08:05:00.000Z';
  for (const [bk, lm, want] of [[when, 1700000000000, when], [undefined, 1700000000000, 1700000000000]]) {
    const p = page(oldState());
    const json = copyJson(bk ? { bkLast: bk } : {});
    const el = { id: 'imp', value: 'x', files: [{ lastModified: lm, text: () => Promise.resolve(json) }] };
    for (const f of p.b.listeners.change || []) f({ target: el });
    await new Promise(r => setImmediate(r));
    p.b.flush();
    assert.ok(p.text().b.startsWith('Backup from ' + new Date(want).toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' })), p.text().b);
  }
});

t('Source: only save() and the guarded paths write the state key', () => {
  const writes = js.match(/localStorage\.(setItem|removeItem)\(K\b/g) || [];
  assert.equal(writes.length, 3, 'save, impConfirm, rsErase');
  assert.ok(js.indexOf('let saveLock') < js.indexOf('const save=()=>'), 'lock declared before save');
  assert.ok(html.includes('saveLock=true;localStorage.setItem') || /saveLock=true;try\{localStorage\.setItem\(K,s\)/.test(js));
});

let fails = 0;
for (const [name, f] of tests) {
  try { await f(); console.log('ok   ' + name) } catch (e) { fails++; console.log('FAIL ' + name + '\n     ' + String(e.message).split('\n')[0]) }
}
if (fails) { console.log(fails + ' failed'); process.exit(1) }
console.log('all ' + tests.length + ' passed');
