/* Dev-only test: "Reset all data" opens a dedicated confirmation dialog (#rsdl) instead of erasing on a double tap.
   Static checks on index.html plus a run of the real rs* functions against a tiny DOM stub.
   Run: node tools/reset-confirm.test.mjs */
import assert from 'node:assert/strict';
import fs from 'node:fs';
const src = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const js = src.split('<script>').pop().split('</script>')[0];

/* 1. handler: reset opens the dialog, never erases or toasts "tap again" */
const h = js.match(/else if\(a=='reset'\)\{[^}]*\}/);
assert.ok(h, "handler for a=='reset' found");
assert.ok(/rsOpen\(\)/.test(h[0]) && !/removeItem|reload/.test(h[0]), 'reset handler only opens the dialog');
assert.ok(!/Tap again to erase/.test(src), 'double-tap toast and its dictionary key are gone');
assert.ok(!/\barm=0,fopen/.test(js) && !/if\(!arm\)/.test(js), 'double-tap arm flag removed');
assert.ok(/data-a="reset"/.test(src), 'Reset button still on the Backup card');

/* 2. erase logic lives only in rsErase (and keeps exactly the old removals) */
const fnBody = n => {
  const i = js.indexOf('function ' + n + '(');
  assert.ok(i >= 0, 'function ' + n);
  let d = 0;
  for (let k = js.indexOf('{', i); k < js.length; k++) {
    if (js[k] === '{') d++;
    else if (js[k] === '}' && --d === 0) return js.slice(i, k + 1);
  }
};
const erase = fnBody('rsErase');
assert.ok(/localStorage\.removeItem\(K\);localStorage\.removeItem\(UNDO_KEY\)/.test(erase) && /location\.reload\(\)/.test(erase), 'rsErase removes K and UNDO_KEY then reloads');
assert.ok(/if\(!rsOk\(\)\)return/.test(erase), 'rsErase refuses without the typed word');
assert.ok(/else if\(a=='rsgo'\)\{rsErase\(\);return\}/.test(js), 'only the rsgo button calls rsErase');
assert.equal(js.split('{rsErase();').length - 1, 1, 'rsErase is called from a single place');
assert.ok(!/location\.reload\(\)/.test(h[0]), 'no reload from the reset handler');

/* 3. dialog markup */
const i0 = src.indexOf('<div class="mdl" id="rsdl"');
assert.ok(i0 > 0, '#rsdl exists');
const dlg = src.slice(i0, src.indexOf('\n', i0));
const open = dlg.slice(0, dlg.indexOf('>') + 1);
assert.ok(/role="dialog"/.test(open) && /aria-modal="true"/.test(open) && /aria-labelledby="rsdt"/.test(open) && /hidden/.test(open), '#rsdl dialog a11y, hidden by default');
assert.ok(/<h3[^>]*id="rsdt"[^>]*>Erase all data\?<\/h3>/.test(dlg), 'title');
assert.ok(/id="rsdb"[^>]*>This deletes everything on this device: meals, workouts, finances, tasks and settings\. It can\u2019t be undone\./.test(dlg), 'body says what is lost and that it cannot be undone');
assert.ok(/data-a="rsbk"[^>]*>Back up first</.test(dlg), 'Back up first button');
assert.ok(/data-a="rssh"[^>]*hidden[^>]*>Share backup</.test(dlg) || /hidden[^>]*data-a="rssh"|data-a="rssh"[^>]*>Share backup</.test(dlg), 'Share backup button');
assert.ok(/id="rsdll"/.test(dlg), 'last backup line');
assert.ok(/<button class="btn rs-go" data-a="rsgo" id="rsgo" disabled>Erase everything<\/button>/.test(dlg), 'Erase button starts disabled');
assert.ok(/<input id="rsdi"[^>]*aria-describedby="rsdh"/.test(dlg) && /id="rsdh">Type ERASE to confirm</.test(dlg), 'typed-word field described by its prompt');
assert.ok(/data-a="rsx">Cancel</.test(dlg), 'Cancel button (data-a ends in x so popstate/Back closes it)');
assert.ok(!/cfmx|Don.t ask again/i.test(dlg), 'no Don\u2019t ask again in the reset flow');
assert.ok(!/[\u2014\u2013]|!/.test(dlg.replace(/<[^>]*>/g, '')), 'no em dash or exclamation in dialog text');
assert.ok(!/[\u{1F000}-\u{1FFFF}\u2600-\u27bf]/u.test(dlg), 'no emoji');
assert.ok(/\.btn\.rs-go\{color:var\(--warn-fg\)/.test(src), 'destructive style uses --warn-fg');

/* 4. wiring: Back, Escape, scroll lock, no other prompt on top, backup refresh */
assert.ok(/#rsdl:not\(\[hidden\]\)/.test(fnBody('lockSync')), 'lockSync knows #rsdl');
assert.ok(/!\$\('#rsdl'\)\.hidden/.test(fnBody('rqprompt')), 'rqprompt blocked while #rsdl is open');
assert.ok(/if\(e\.key!='Escape'\)return;if\(e\.shEsc&&e\.shEsc!='mdl'\)return;if\(!\$\('#rsdl'\)\.hidden\)\{rsClose\(\)\}/.test(js), 'Escape closes without erasing');
assert.ok(/function rsOpen\(\)\{[^]*histPush\(\)/.test(js.slice(js.indexOf('function rsOpen('), js.indexOf('function rsOpen(') + 400)), 'rsOpen pushes a history entry');
assert.ok(/else if\(a=='rsbk'\)\{bkExport\(\);rsPaint\(\);return\}/.test(js), 'Back up first calls bkExport and keeps the dialog open');
assert.ok(/else if\(a=='rssh'\)\{bkShare\(\)/.test(js), 'Share backup calls bkShare');
assert.ok(/rsdll'\)\.textContent=bkLastTxt\(\)/.test(fnBody('rsPaint')), 'rsPaint shows bkLastTxt');
assert.ok(/rsdnv'\)\.hidden=!\(bkHas\(\)&&!S\.bkLast\)/.test(fnBody('rsPaint')), 'never-backed-up note only when data exists and no backup');
assert.ok(/rsPaint\(\)/.test(fnBody('bkMark')), 'bkMark refreshes the dialog line (also after Share)');
assert.ok(/e\.key=='Enter'&&e\.target\.id=='rsdi'\)e\.preventDefault\(\)/.test(js), 'Enter in the field never submits');

/* 5. Spanish */
for (const k of ['Erase all data?', 'Back up first', 'Share backup', 'Type ERASE to confirm', 'Erase everything', 'You have never backed up'])
  assert.ok(new RegExp('const DXR=\\{[^]*"' + k.replace(/[?]/g, '\\?') + '":"[^"]+"').test(js), 'es translation for ' + k);
assert.ok(/"Esto borra todo lo guardado en este dispositivo: comidas, entrenamientos, finanzas, tareas y ajustes\. No se puede deshacer\."/.test(js), 'es body');
assert.ok(/"Type ERASE to confirm":"Escribe BORRAR para confirmar"/.test(js) && /"Erase everything":"Borrar todo"/.test(js) && /"Erase all data\?":"¿Borrar todos los datos\?"/.test(js), 'es strings');
assert.ok(/LANG=='es'\?'BORRAR':'ERASE'/.test(fnBody('rsWord')), 'typed word follows the language');

/* 6. behaviour with a DOM stub */
const els = {};
const mk = (id, o = {}) => (els[id] = Object.assign({ id, hidden: true, value: '', textContent: '', disabled: false, focus() { this.focused = true } }, o));
['rsdl', 'rsdi', 'rsdll', 'rsdnv', 'rssh', 'rsgo', 'rsdt', 'rsdh'].forEach(i => mk(i));
let removed = [], reloads = 0, hist = 0, exports = 0, canShare = false, has = true;
const ctx = {
  $: s => els[s.slice(1)], LANG: 'en', S: { bkLast: '' }, K: 'forma', UNDO_KEY: 'forma_undo',
  bkLastTxt: () => ctx.S.bkLast ? 'Last backup: today' : 'Never backed up', bkHas: () => has, bkCanShare: () => canShare,
  bkExport() { exports++; ctx.S.bkLast = new Date().toISOString() }, histPush() { hist++ }, lockSync() {}, tr() {}, xrMark() {},
  localStorage: { removeItem: k => removed.push(k) }, location: { reload: () => reloads++ }
};
const code = ['rsWord', 'rsOk', 'rsPaint', 'rsOpen', 'rsClose', 'rsErase'].map(fnBody).join('\n');
const run = new Function(...Object.keys(ctx), code + '\nreturn{rsOpen,rsClose,rsErase,rsPaint,rsOk}');
const api = run(...Object.values(ctx));

api.rsErase();
assert.deepEqual(removed, [], 'nothing erased while the dialog was never opened');
api.rsOpen();
assert.equal(els.rsdl.hidden, false, 'dialog opens'); assert.equal(hist, 1, 'history entry pushed'); assert.equal(els.rsdt.focused, true, 'focus moves into the dialog');
assert.equal(els.rsgo.disabled, true, 'erase disabled without the word');
assert.equal(els.rsdll.textContent, 'Never backed up'); assert.equal(els.rsdnv.hidden, false, 'never-backed-up note shown'); assert.equal(els.rssh.hidden, true, 'no Share without Web Share');
api.rsErase(); assert.deepEqual(removed, [], 'empty field does not erase'); assert.equal(reloads, 0);
els.rsdi.value = 'erase now'; api.rsPaint(); assert.equal(els.rsgo.disabled, true); api.rsErase(); assert.deepEqual(removed, [], 'wrong word does not erase');
ctx.bkExport(); api.rsPaint();
assert.equal(els.rsdll.textContent, 'Last backup: today', 'backup line refreshes'); assert.equal(els.rsdnv.hidden, true, 'note hidden after backup'); assert.equal(els.rsdl.hidden, false, 'dialog stays open after backup'); assert.equal(removed.length, 0);
api.rsClose(); assert.equal(els.rsdl.hidden, true); assert.equal(els.rsdi.value, '', 'cancel clears the field'); api.rsErase(); assert.deepEqual(removed, [], 'cancel erases nothing');
api.rsOpen(); els.rsdi.value = ' erase '; api.rsPaint(); assert.equal(els.rsgo.disabled, false, 'word matches ignoring case and spaces');
api.rsErase(); assert.deepEqual(removed, ['forma', 'forma_undo']); assert.equal(reloads, 1, 'typed word erases and reloads');
ctx.LANG = 'es'; removed = [];
const api2 = new Function(...Object.keys(ctx), code + '\nreturn{rsOpen,rsErase,rsPaint}')(...Object.values(ctx));
api2.rsOpen(); els.rsdi.value = 'erase'; api2.rsPaint(); assert.equal(els.rsgo.disabled, true, 'ERASE does not unlock the Spanish dialog');
els.rsdi.value = 'borrar'; api2.rsPaint(); assert.equal(els.rsgo.disabled, false, 'BORRAR unlocks it in Spanish');
console.log('reset-confirm: ok');
