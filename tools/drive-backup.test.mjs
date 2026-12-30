/* Dev-only test: Save to / Restore from Google Drive (forma-v236). Boots the real index.html script in the sheet-harness vm.
   No network: window.google (GIS token client) and fetch (an in-memory Drive appDataFolder) are fakes defined here.
   Run: node tools/drive-backup.test.mjs */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { boot, base, html, js } from './sheet-harness.mjs';

let n = 0;
const tests = [];
const t = (name, f) => tests.push([name, f]);
const tick = async () => { for (let i = 0; i < 30; i++) await new Promise(r => setImmediate(r)) };
const SCOPE = 'https://www.googleapis.com/auth/drive.appdata';

/* a page on Profile > Backup with fake Google and a fake Drive */
function page(opts = {}) {
  const lang = opts.lang || 'en';
  const st = base(Object.assign({ done: true, wt: { '2026-01-01': 80 }, bkFirst: '2026-01-01' }, opts.state || {}));
  const b = boot(st, lang);
  if (lang == 'es') b.T.ev("setLang('es')");
  const drive = { files: [], calls: [], fail: [], seq: 0, clock: opts.clock || '2026-12-30T10:00:00.000Z' };
  const gis = { inits: [], requests: 0, mode: 'ok', cfgs: [], token: 0 };
  const win = b.ctx.window;
  b.ctx.navigator.onLine = opts.online !== false;
  const installGoogle = () => {
    win.google = { accounts: { oauth2: {
      hasGrantedAllScopes: () => true,
      initTokenClient(cfg) {
        gis.inits.push(cfg);
        return { requestAccessToken() {
          gis.requests++;
          Promise.resolve().then(() => {
            if (gis.mode == 'ok') cfg.callback({ access_token: 'tok' + (++gis.token), expires_in: 3600, scope: cfg.scope });
            else if (gis.mode == 'denied') cfg.callback({ error: 'access_denied' });
            else cfg.error_callback({ type: gis.mode });
          });
        } };
      },
    } } };
  };
  if (!opts.noGoogle) installGoogle();
  b.ctx.fetch = async (url, init = {}) => {
    const rec = { url: String(url), method: init.method || 'GET', auth: init.headers && init.headers.Authorization, body: init.body };
    drive.calls.push(rec);
    const nextFail = drive.fail.shift();
    if (nextFail == 'net') throw new TypeError('Failed to fetch');
    if (nextFail) return { ok: false, status: nextFail, json: async () => ({}), text: async () => '' };
    if (rec.auth != 'Bearer tok' + gis.token && rec.auth != 'Bearer ' + drive.okTok && !/^Bearer tok/.test(rec.auth || '')) return { ok: false, status: 401, json: async () => ({}), text: async () => '' };
    const mk = o => ({ ok: true, status: 200, json: async () => o, text: async () => typeof o == 'string' ? o : JSON.stringify(o) });
    const u = new URL(rec.url);
    if (rec.method == 'GET' && u.pathname == '/drive/v3/files' && !u.searchParams.get('alt')) {
      assert.equal(u.searchParams.get('spaces'), 'appDataFolder');
      return mk({ files: drive.files.slice().sort((a, c) => c.modifiedTime.localeCompare(a.modifiedTime)).map(f => ({ id: f.id, modifiedTime: f.modifiedTime })) });
    }
    if (rec.method == 'GET' && u.searchParams.get('alt') == 'media') { const f = drive.files.find(x => u.pathname.endsWith('/' + x.id)); return f ? mk(f.body) : { ok: false, status: 404, json: async () => ({}), text: async () => '' }; }
    if (rec.method == 'POST' && u.pathname == '/upload/drive/v3/files') {
      const parts = rec.body.split(/--forma\d+/);
      const meta = JSON.parse(parts[1].split('\r\n\r\n')[1]);
      assert.deepEqual(meta, { name: 'forma-backup.json', parents: ['appDataFolder'] });
      const body = parts[2].split('\r\n\r\n')[1].replace(/\r\n$/, '');
      const f = { id: 'f' + (++drive.seq), name: meta.name, body, modifiedTime: drive.clock }; drive.files.push(f); return mk({ id: f.id, modifiedTime: f.modifiedTime });
    }
    if (rec.method == 'PATCH') { const f = drive.files.find(x => u.pathname.endsWith('/' + x.id)); assert.ok(f); f.body = rec.body; f.modifiedTime = drive.clock; return mk({ id: f.id, modifiedTime: f.modifiedTime }); }
    return { ok: false, status: 404, json: async () => ({}), text: async () => '' };
  };
  const reloads = { n: 0 }; b.ctx.location.reload = () => { reloads.n++ };
  const lsGet = k => b.ctx.localStorage.getItem(k);
  const S = () => b.T.ev('S');
  const view = () => { b.T.goSection('health'); b.T.go('plan'); b.T.ev("pfSub='bk'"); b.T.render(); b.flush(); return b.main(); };
  const status = () => b.T.ev("document.getElementById('dvst').textContent");
  const toast = () => b.T.ev("document.getElementById('toast').textContent");
  const say = () => b.el('toast').textContent;
  const press = async a => { b.click(a); await tick(); b.flush(); await tick(); };
  const confirmText = () => ({ t: b.el('cfmt').textContent, b: b.el('cfmb').textContent, open: !b.el('cfm').hidden, yes: b.el('cfmyes').textContent });
  return { b, drive, gis, win, reloads, lsGet, S, view, status, say, press, confirmText, st, installGoogle };
}
const cloudBackup = (extra = {}) => JSON.stringify(Object.assign({ p: { sex: 'm', w: 70, wu: 'kg', h: 170, hu: 'cm', age: 40, act: 1.55, goal: 'maint', pct: 0, kcal: 0, mode: 'pct', name: 'Cloud' }, foods: [], done: true, wt: { '2026-02-01': 70, '2026-02-02': 71 } }, extra));

t('source: client id const, exact scope, no secret, nothing at startup, no static script', () => {
  assert.ok(js.includes("DRIVE_CID='763412515769-c393qu8ddl5ru7a3il8nl3t0mgn2kvbe.apps.googleusercontent.com'"));
  assert.ok(js.includes("DV_SCOPE='https://www.googleapis.com/auth/drive.appdata'"));
  assert.ok(!/client_secret|GOCSPX|AIza/.test(html), 'no secret or API key');
  assert.ok(!/<script[^>]*accounts\.google\.com/.test(html), 'no static GIS tag');
  assert.ok(!/Content-Security-Policy/i.test(html));
  const p = page({ noGoogle: true });
  assert.equal(p.drive.calls.length, 0, 'no fetch at startup');
  assert.equal(p.b.T.ev("typeof window.google"), 'undefined', 'GIS not loaded at startup');
});

t('buttons: both rendered with labels, status region, 44px css rule reused, EN and ES labels', () => {
  const p = page();
  const h = p.view();
  assert.ok(h.includes('data-a="dvsave"') && h.includes('Save to Google Drive') && h.includes('data-a="dvrest"') && h.includes('Restore from Google Drive'));
  assert.ok(h.includes('id="dvst" role="status" aria-live="polite"'));
  assert.ok(h.includes('data-a="exp"') && h.includes('id="imp"'), 'file export/import untouched');
  assert.ok(/\.pf-bkb \.btn\{[^}]*min-height:44px/.test(html));
  assert.ok(h.includes('Last Drive copy: not checked yet'));
  const e = page({ lang: 'es' });
  assert.equal(e.b.T.ts('Save to Google Drive'), 'Guardar en Google Drive');
  assert.equal(e.b.T.ts('Restore from Google Drive'), 'Restaurar desde Google Drive');
  assert.ok(e.view().includes('Última copia en Drive: sin consultar'));
});

t('script is injected only on tap and fails with a clear message when it does not load', async () => {
  const p = page({ noGoogle: true });
  p.view();
  const made = [];
  p.b.ctx.document.createElement = tag => { const s = tag == 'script' ? { tag } : {}; made.push(s); return s; };
  p.b.ctx.document.head = { appendChild: s => { s.onerror && s.onerror(new Error('x')) } };
  await p.press('dvsave');
  assert.equal(made.length, 1);
  assert.equal(made[0].src, 'https://accounts.google.com/gsi/client');
  assert.equal(p.drive.calls.length, 0);
  assert.match(p.say(), /Could not load Google sign-in/);
  assert.match(p.status(), /Could not load Google sign-in/);
  assert.equal(p.S().p.name, 'Ana');
  // a load that works: onload with window.google defined
  p.b.ctx.document.head = { appendChild: s => { p.installGoogle(); s.onload() } };
  await p.press('dvsave');
  assert.equal(p.drive.files.length, 1);
});

t('save: creates forma-backup.json, then overwrites the same file; same content as Export; reminder updated', async () => {
  const p = page({ state: { bkLast: '2026-01-02T00:00:00.000Z' } });
  p.view();
  await p.press('dvsave');
  assert.equal(p.gis.inits.length, 1);
  assert.equal(p.gis.inits[0].client_id, '763412515769-c393qu8ddl5ru7a3il8nl3t0mgn2kvbe.apps.googleusercontent.com');
  assert.equal(p.gis.inits[0].scope, SCOPE);
  assert.equal(p.gis.inits[0].prompt, '');
  assert.equal(typeof p.gis.inits[0].error_callback, 'function');
  assert.equal(p.drive.files.length, 1);
  const f = p.drive.files[0];
  assert.equal(f.name, 'forma-backup.json');
  const saved = JSON.parse(f.body);
  assert.equal(saved.p.name, 'Ana');
  assert.equal(saved.bkLast, p.S().bkLast, 'file carries the reminder date like Export');
  assert.ok(Date.now() - new Date(p.S().bkLast) < 60000, 'S.bkLast updated');
  assert.equal(JSON.parse(p.lsGet('forma1')).bkLast, p.S().bkLast, 'persisted');
  assert.ok(p.drive.calls.every(c => /^Bearer tok/.test(c.auth)));
  assert.equal(p.drive.calls[0].method, 'GET');
  assert.ok(p.drive.calls[0].url.includes("q=name%3D'forma-backup.json'") && p.drive.calls[0].url.includes('spaces=appDataFolder'));
  assert.ok(p.drive.calls.some(c => c.method == 'POST' && c.url.startsWith('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart')));
  assert.match(p.say(), /Saved to Google Drive/);
  assert.match(p.status(), /Saved to Google Drive/);
  // second save: PATCH on the same id, token reused (no second popup)
  p.drive.clock = '2026-12-30T11:00:00.000Z';
  p.b.T.ev("S.p.name='Ana2'");
  await p.press('dvsave');
  assert.equal(p.drive.files.length, 1);
  assert.equal(p.gis.requests, 1, 'cached token reused');
  const patch = p.drive.calls.filter(c => c.method == 'PATCH');
  assert.equal(patch.length, 1);
  assert.ok(patch[0].url.startsWith('https://www.googleapis.com/upload/drive/v3/files/f1?uploadType=media'));
  assert.equal(JSON.parse(p.drive.files[0].body).p.name, 'Ana2');
  assert.equal(p.confirmText().open, false, 'no prompt: this device saved the last copy');
  // last copy date appears next to the buttons
  assert.match(p.view(), /Last Drive copy: (Dec 30, 2026|[A-Z][a-z]{2} \d+, 2026)/);
});

t('token is only in memory: not in localStorage, nor in S, nor in the saved file', async () => {
  const p = page();
  p.view();
  await p.press('dvsave');
  const all = Object.keys(JSON.parse(JSON.stringify(p.b.ctx.localStorage))).length; void all;
  for (const k of ['forma1', 'formaDrive']) assert.ok(!/tok\d/.test(p.lsGet(k) || ''), k + ' has no token');
  assert.ok(!/tok\d/.test(p.drive.files[0].body));
  assert.ok(!/tok\d/.test(JSON.stringify(p.S())));
  const d = JSON.parse(p.lsGet('formaDrive'));
  assert.deepEqual(Object.keys(d).sort(), ['cloud', 'sync']);
});

t('save asks first when the Drive copy is newer than what this device last saved or restored', async () => {
  const p = page();
  p.view();
  p.drive.files.push({ id: 'x1', name: 'forma-backup.json', body: cloudBackup(), modifiedTime: '2026-12-29T09:00:00.000Z' });
  await p.press('dvsave');
  const c = p.confirmText();
  assert.ok(c.open, 'confirmation shown');
  assert.match(c.b, /newer than what this device last saved or restored/);
  assert.equal(p.drive.calls.filter(x => x.method != 'GET').length, 0, 'nothing written yet');
  assert.equal(p.drive.files[0].body, cloudBackup());
  p.b.click('cfmno'); await tick();
  assert.equal(p.drive.files[0].body, cloudBackup(), 'cancel keeps the cloud copy');
  assert.equal(p.S().bkLast, undefined, 'reminder untouched on cancel');
  // accept
  await p.press('dvsave');
  p.b.click('cfmyes'); await tick(); p.b.flush(); await tick();
  assert.equal(JSON.parse(p.drive.files[0].body).p.name, 'Ana');
  assert.ok(p.S().bkLast);
  // sync marker now equals the cloud time: a second save does not ask
  await p.press('dvsave');
  assert.equal(p.confirmText().open, false);
});

t('save with an older Drive copy than the last sync does not ask', async () => {
  const p = page();
  p.view();
  p.win.localStorage.setItem('formaDrive', JSON.stringify({ sync: '2026-12-30T00:00:00.000Z', cloud: '2026-12-30T00:00:00.000Z' }));
  p.drive.files.push({ id: 'x1', name: 'forma-backup.json', body: cloudBackup(), modifiedTime: '2026-12-30T00:00:00.000Z' });
  await p.press('dvsave');
  assert.equal(p.confirmText().open, false);
  assert.equal(JSON.parse(p.drive.files[0].body).p.name, 'Ana');
});

t('Reset all data removes the formaDrive marker, so a later save with a cloud copy asks first', async () => {
  const p = page();
  p.view();
  p.win.localStorage.setItem('formaDrive', JSON.stringify({ sync: '2026-12-30T00:00:00.000Z', cloud: '2026-12-30T00:00:00.000Z' }));
  p.b.T.ev('rsOk=()=>true');
  p.b.T.ev('rsErase()');
  assert.equal(p.lsGet('formaDrive'), null, 'marker removed');
  assert.equal(p.reloads.n, 1);
  p.drive.files.push({ id: 'x1', name: 'forma-backup.json', body: cloudBackup(), modifiedTime: '2026-12-29T09:00:00.000Z' });
  await p.press('dvsave');
  assert.ok(p.confirmText().open, 'asks before overwriting the cloud copy');
  assert.equal(p.drive.files[0].body, cloudBackup(), 'cloud copy untouched');
});

t('restore: shows the copy date, asks to replace, then goes through the import path and replaces local data', async () => {
  const p = page();
  p.view();
  const old = { p: { sex: 'm', w: 70, wu: 'kg', h: 170, hu: 'cm', age: 40, act: 1.55, goal: 'maint', pct: 0, kcal: 0, mode: 'pct', name: 'Cloud' }, foods: [], done: true, wt: { '2026-02-01': 70, '2026-02-02': 71 } };
  p.drive.files.push({ id: 'x1', name: 'forma-backup.json', body: JSON.stringify(old), modifiedTime: '2026-12-29T09:00:00.000Z' });
  const before = p.lsGet('forma1');
  await p.press('dvrest');
  const c = p.confirmText();
  assert.ok(c.open);
  assert.match(c.t, /Replace your data with this backup\?/);
  assert.match(c.b, /Google Drive copy from Dec 29, 2026/);
  assert.match(c.b, /Your current data will be erased on this device/);
  assert.match(c.b, /2 weights/);
  assert.equal(p.lsGet('forma1'), before, 'nothing replaced before confirming');
  assert.equal(p.reloads.n, 0);
  p.b.click('cfmyes'); await tick();
  const now = JSON.parse(p.lsGet('forma1'));
  assert.equal(now.p.name, 'Cloud');
  assert.deepEqual(Object.keys(now.wt), ['2026-02-01', '2026-02-02']);
  assert.ok(now.mods && typeof now.mods == 'object', 'modsMigrate ran (old backup had no mods)');
  assert.equal(p.reloads.n, 1);
  assert.equal(JSON.parse(p.lsGet('formaDrive')).sync, '2026-12-29T09:00:00.000Z');
});

t('restore: cancelling the confirmation leaves local data and sync marker untouched', async () => {
  const p = page();
  p.view();
  p.drive.files.push({ id: 'x1', name: 'forma-backup.json', body: cloudBackup(), modifiedTime: '2026-12-29T09:00:00.000Z' });
  const before = p.lsGet('forma1');
  await p.press('dvrest');
  p.b.click('cfmno'); await tick();
  assert.equal(p.lsGet('forma1'), before);
  assert.equal(p.reloads.n, 0);
  assert.ok(!(JSON.parse(p.lsGet('formaDrive') || '{}').sync));
});

t('restore: a file in Drive that is not a Forma backup is rejected with local data untouched', async () => {
  const p = page();
  p.view();
  p.drive.files.push({ id: 'x1', name: 'forma-backup.json', body: '{"hello":1}', modifiedTime: '2026-12-29T09:00:00.000Z' });
  const before = p.lsGet('forma1');
  await p.press('dvrest');
  assert.equal(p.confirmText().open, false);
  assert.match(p.say(), /not a Forma backup\. Your data was not changed/);
  assert.equal(p.lsGet('forma1'), before);
  p.drive.files[0].body = 'not json';
  await p.press('dvrest');
  assert.match(p.say(), /not a Forma backup/);
});

t('restore with no copy in Drive', async () => {
  const p = page();
  p.view();
  const before = p.lsGet('forma1');
  await p.press('dvrest');
  assert.equal(p.say(), 'No copy found in Google Drive');
  assert.equal(p.status(), 'No copy found in Google Drive');
  assert.equal(p.confirmText().open, false);
  assert.equal(p.lsGet('forma1'), before);
});

t('Google window closed, blocked or consent denied: clear message, nothing written', async () => {
  for (const [mode, re] of [['popup_closed', /cancelled or not allowed/], ['popup_failed_to_open', /blocked/], ['denied', /cancelled or not allowed/]]) {
    const p = page();
    p.view();
    p.gis.mode = mode;
    const before = p.lsGet('forma1');
    await p.press('dvsave');
    assert.match(p.say(), re, mode);
    assert.equal(p.drive.calls.length, 0);
    assert.equal(p.lsGet('forma1'), before);
    assert.equal(p.S().bkLast, undefined);
    await p.press('dvrest');
    assert.match(p.say(), re, mode);
    assert.equal(p.reloads.n, 0);
    // the buttons are usable again
    assert.equal(p.b.T.ev("dvBusy"), false);
  }
});

t('401: token cleared and sign-in retried once; a second 401 stops', async () => {
  const p = page();
  p.view();
  p.drive.okTok = 'never';
  p.drive.fail = [401];
  await p.press('dvsave');
  assert.equal(p.gis.requests, 2, 'one retry of the sign-in');
  assert.equal(p.drive.files.length, 1);
  assert.match(p.say(), /Saved to Google Drive/);
  const q = page();
  q.view();
  q.drive.fail = [401, 401];
  const before = q.lsGet('forma1');
  await q.press('dvsave');
  assert.equal(q.gis.requests, 2, 'only one retry');
  assert.equal(q.drive.files.length, 0);
  assert.match(q.say(), /Google sign-in was cancelled or not allowed|Google Drive returned an error/);
  assert.equal(q.lsGet('forma1'), before);
});

t('500 and 403 and 404 show an error with the code and keep data', async () => {
  for (const code of [500, 503, 403, 404]) {
    const p = page();
    p.view();
    p.drive.fail = [code];
    const before = p.lsGet('forma1');
    await p.press('dvsave');
    assert.match(p.say(), new RegExp('Google Drive returned an error \\(' + code + '\\)'));
    assert.equal(p.lsGet('forma1'), before);
    assert.equal(p.S().bkLast, undefined, 'reminder not touched after a failed save');
    assert.equal(p.drive.files.length, 0);
  }
  const p = page();
  p.view();
  p.drive.files.push({ id: 'x1', name: 'forma-backup.json', body: cloudBackup(), modifiedTime: '2026-12-29T09:00:00.000Z' });
  p.drive.fail = [200 && 500];
  await p.press('dvrest');
  assert.match(p.say(), /error \(500\)/);
  assert.equal(p.confirmText().open, false);
});

t('a failed write after a good lookup keeps S.bkLast and the sync marker', async () => {
  const p = page();
  p.view();
  p.drive.fail = [undefined];
  // first call (find) succeeds, then the write fails with 500
  const orig = p.b.ctx.fetch; let k = 0;
  p.b.ctx.fetch = async (u, i) => { if (++k == 2) return { ok: false, status: 500, json: async () => ({}), text: async () => '' }; return orig(u, i) };
  p.drive.fail = [];
  await p.press('dvsave');
  assert.match(p.say(), /error \(500\)/);
  assert.equal(p.S().bkLast, undefined);
  assert.ok(!JSON.parse(p.lsGet('formaDrive') || '{}').sync);
});

t('offline: navigator.onLine false and a fetch TypeError both say so', async () => {
  const p = page({ online: false });
  p.view();
  const before = p.lsGet('forma1');
  await p.press('dvsave');
  assert.match(p.say(), /You are offline/);
  assert.equal(p.gis.requests, 0);
  assert.equal(p.lsGet('forma1'), before);
  await p.press('dvrest');
  assert.match(p.say(), /You are offline/);
  const q = page();
  q.view();
  q.drive.fail = ['net'];
  await q.press('dvrest');
  assert.match(q.say(), /You are offline/);
  assert.equal(q.reloads.n, 0);
});

t('a second tap while a request is running is ignored and the buttons are disabled meanwhile', async () => {
  const p = page();
  p.view();
  let release; const gate = new Promise(r => { release = r });
  const orig = p.b.ctx.fetch;
  p.b.ctx.fetch = async (u, i) => { await gate; return orig(u, i) };
  p.b.click('dvsave'); p.b.click('dvsave'); p.b.click('dvrest');
  await tick();
  assert.equal(p.gis.requests, 1, 'one sign-in for three taps');
  assert.equal(p.b.T.ev('dvBusy'), true);
  assert.ok(p.view().includes('disabled aria-busy="true"'), 'redraw keeps buttons disabled');
  release(); await tick(); p.b.flush(); await tick();
  assert.equal(p.drive.files.length, 1);
  assert.equal(p.drive.calls.filter(c => c.method == 'POST').length, 1);
  assert.equal(p.b.T.ev('dvBusy'), false);
});

t('Spanish messages and confirmation', async () => {
  const p = page({ lang: 'es' });
  p.view();
  await p.press('dvrest');
  assert.equal(p.say(), 'No se encontró ninguna copia en Google Drive');
  p.drive.fail = ['net'];
  await p.press('dvsave');
  assert.match(p.say(), /Sin conexión/);
  p.gis.mode = 'popup_failed_to_open';
  p.b.T.ev('dvTok=null');
  await p.press('dvsave');
  assert.match(p.say(), /ventana de Google/);
  p.gis.mode = 'ok';
  p.drive.files.push({ id: 'x1', name: 'forma-backup.json', body: cloudBackup(), modifiedTime: '2026-12-29T09:00:00.000Z' });
  await p.press('dvsave');
  assert.match(p.confirmText().b, /más reciente que la última que este dispositivo guardó o restauró/);
  p.b.click('cfmno');
  await p.press('dvrest');
  assert.match(p.confirmText().b, /Copia de Google Drive del .*2026/);
  assert.ok(!/—/.test(js.slice(js.indexOf('function dvGet'), js.indexOf('function bkExport'))), 'no em dashes');
});

t('Export and file Import are unchanged: same serializer, impParse accepts what Export writes', () => {
  const p = page();
  assert.ok(js.includes('new Blob([JSON.stringify(S)]'), 'Export still serializes S');
  const q = p.b.T.ev("impParse(JSON.stringify(S))");
  assert.ok(q && q.o.p.name == 'Ana');
  assert.equal(p.b.T.ev("impParse('{}')"), null);
});

t('sw.js: Google API and sign-in script requests are not intercepted, fonts still are', () => {
  const src = fs.readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
  let handler; const origin = 'https://kenjygandolfo-coder.github.io';
  const ctx = vm.createContext({ self: { addEventListener: (ev, f) => { if (ev == 'fetch') handler = f }, skipWaiting() {}, clients: { claim() {} } }, location: { origin, href: origin + '/sw.js' }, URL, caches: { open: async () => ({ put() {}, add: async () => {}, addAll: async () => {} }), match: async () => undefined, keys: async () => [], delete: async () => true }, fetch: async () => ({ status: 200, clone() { return this } }), Request: function (u) { this.url = u }, Promise, Response: function () {} });
  vm.runInContext(src, ctx);
  assert.equal(typeof handler, 'function');
  const run = (url, method = 'GET') => { let responded = false; handler({ request: { url, method, mode: 'cors', destination: '' }, respondWith() { responded = true }, waitUntil() {} }); return responded };
  for (const u of ['https://accounts.google.com/gsi/client', 'https://www.googleapis.com/drive/v3/files?spaces=appDataFolder', 'https://www.googleapis.com/upload/drive/v3/files?uploadType=media', 'https://www.googleapis.com/drive/v3/files/x?alt=media'])
    assert.equal(run(u), false, u + ' goes straight to the network');
  assert.equal(run('https://www.googleapis.com/upload/drive/v3/files/x?uploadType=media', 'PATCH'), false);
  assert.equal(run('https://fonts.gstatic.com/s/x.woff2'), true, 'fonts still cached');
  assert.equal(run(origin + '/index.html'), true, 'same origin still handled');
});

let failed = 0;
for (const [name, f] of tests) {
  try { await f(); n++ } catch (e) { failed++; console.log('FAIL ' + name + '\n  ' + (e.stack || e).toString().split('\n').slice(0, 6).join('\n  ')) }
}
if (failed) { console.log(failed + ' failed, ' + n + ' passed'); process.exit(1) }
console.log('drive-backup ok (' + n + ')');
