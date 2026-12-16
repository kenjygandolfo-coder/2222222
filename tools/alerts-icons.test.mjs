/* Dev-only test: alerts and reminders (toast, notifications, dialogs, header brand) have no emoji or glyphs,
   no em dashes, no trailing period on one-sentence toasts, and the toast/dialog a11y attributes.
   Run: node tools/alerts-icons.test.mjs */
import assert from 'node:assert/strict';
import fs from 'node:fs';
const src = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const EMOJI = /[\p{Extended_Pictographic}\u2190-\u21ff\u2300-\u23ff\u24b6-\u24ff\u25a0-\u25ff\u2600-\u27bf\u2b00-\u2bff\ufe0f\u{1F000}-\u{1FFFF}]|\\u\{[0-9A-Fa-f]{4,6}\}/u;

/* 1. every literal passed to toast( */
const calls = [];
for (let i = src.indexOf('toast('); i >= 0; i = src.indexOf('toast(', i + 1)) {
  if (/[\w.$]/.test(src[i - 1] || '')) continue;
  let d = 0, k = i + 5, q = null;
  for (; k < src.length; k++) {
    const c = src[k];
    if (q) { if (c === '\\') k++; else if (c === q) q = null; continue; }
    if (c === "'" || c === '"' || c === '`') q = c;
    else if (c === '(') d++;
    else if (c === ')' && --d === 0) break;
  }
  calls.push(src.slice(i, k + 1));
}
assert.ok(calls.length > 100, 'found toast( calls: ' + calls.length);
let lits = 0;
for (const c of calls) {
  for (const m of c.matchAll(/'((?:[^'\\\n]|\\.)*)'|"((?:[^"\\\n]|\\.)*)"|`((?:[^`\\]|\\.)*)`/g)) {
    const t = m[1] ?? m[2] ?? m[3];
    lits++;
    assert.equal(t.match(EMOJI), null, 'toast has emoji or glyph: ' + c);
    assert.ok(!t.includes('\u2014'), 'toast has an em dash: ' + c);
  }
}
assert.ok(lits > 100, 'toast literals checked');
for (const t of ['Add a bank account first', 'Add an account first', 'Add two accounts first', 'Edit the rule to fix it first', 'Enter a valid amount', 'Set a payment due day first']) {
  assert.ok(calls.some(c => c.includes("'" + t + "'")), 'toast without trailing period exists: ' + t);
  assert.ok(!calls.some(c => c.includes(t + ".'")), 'toast ends in a period: ' + t);
}
for (const t of ['Daily steps goal reached', 'Daily water goal reached']) assert.ok(calls.some(c => c.includes("'" + t + "'")), 'toast: ' + t);
assert.ok(src.includes("'You already picked '+n+' days. Remove one first'"), 'gym days toast without em dash');

/* 2. notifications */
const notes = [...src.matchAll(/new Notification\(([^;]*?)\)\}catch/g)].map(m => m[1]);
assert.equal(notes.length, 2, 'two Notification calls');
for (const n of notes) assert.equal(n.match(EMOJI), null, 'Notification body has emoji: ' + n);
for (const t of ['Time for a glass of water', 'Hora de un vaso de agua', 'Time for your monthly measurements', 'Hora de tus medidas del mes']) assert.ok(src.includes("'" + t + "'"), 'missing text ' + t);

/* 3. static dialogs */
const block = id => {
  const i = src.indexOf('<div class="mdl" id="' + id + '"');
  assert.ok(i >= 0, id + ' found');
  const n = src.indexOf('<div class="mdl"', i + 10), e = src.indexOf('\n', i);
  return src.slice(i, Math.min(n > 0 ? n : e, e));
};
for (const id of ['cfm', 'cpy', 'rsdl']) {
  const b = block(id).replaceAll('data-icx="x">\u2715</button>', '');
  assert.equal(b.match(EMOJI), null, '#' + id + ' has emoji or glyph');
  for (const g of ['\u21b6', '\u{1F317}', '\u2014']) assert.ok(!b.includes(g), '#' + id + ' contains ' + g);
}
/* forma-v196 (bottom sheet group 2): #wdl, #mdl, #wcf and #udl are no longer .mdl dialogs; they are SHP panels (compact weigh-in, monthly measurements, weight jump; normal Undo history) with an icon in the title */
for (const id of ['wdl', 'mdl', 'wcf', 'udl']) assert.ok(!src.includes('<div class="mdl" id="' + id + '"'), '#' + id + ' is now a sheet panel');
{ const pn = k => { const a = src.indexOf('SHP.' + k + '='); return src.slice(a, src.indexOf('\n', a)) };
  for (const [k, ic, t] of [['wdl', 'scale', 'Daily weigh-in'], ['mdl', 'ruler', 'Monthly measurements'], ['wcf', 'alert', ''], ['ud', 'undo', 'Undo history'], ['wg', 'scale', 'Log weight'], ['mw', 'ruler', '']]) { const l = pn(k); assert.ok(l.includes("icon:'" + ic + "'") && l.includes(t), 'SHP.' + k + ' icon ' + ic); assert.equal(l.match(EMOJI), null, 'SHP.' + k + ' has no emoji'); } }

/* 4. toast a11y + css */
assert.ok(/<div id="toast" role="status" aria-live="polite" aria-atomic="true">/.test(src), '#toast live region');
const tcss = src.split('\n').filter(l => /^#toast\{/.test(l) || /(^|[,}])#toast\{/.test(l)).join('\n');
assert.ok(/#toast\{[^}]*max-width:calc\(100vw - 32px\)/.test(tcss), '#toast max-width');
assert.ok(/#toast\{[^}]*width:max-content/.test(tcss), '#toast width max-content');
assert.ok(/#toast\{[^}]*border-radius:12px/.test(tcss) && !/#toast\{[^}]*border-radius:999px/.test(tcss), '#toast radius 12');
/* forma-v195 (bottom sheet group 1): one z-index scale in :root (--z-*); the toast takes the top value, above sheets, compact confirmations, .glgm overlays and .mdl modals */
assert.ok(/#toast\{[^}]*z-index:var\(--z-toast\)/.test(tcss), '#toast above dialogs');
assert.ok(!/html\.glgo #toast\{z-index:(?!var\(--z-toast\))[^}]+\}/.test(src), 'glgo toast z-index never below the toast token');
{ const sc = Object.fromEntries([...src.slice(0, src.indexOf('</style>')).matchAll(/--z-([\w-]+):(\d+)/g)].map(m => [m[1], +m[2]]));
  assert.ok(sc.toast > Math.max(...Object.entries(sc).filter(([k]) => k != 'toast').map(([, v]) => v)), 'toast is the top of the z-index scale'); }
assert.ok(!/#toast\{[^}]*font-weight:\s*700/.test(src), '#toast weight 700');
assert.ok(!/#toast::before/.test(src), 'no #toast::before');
assert.ok(!/#toast\{[^}]*padding:[^;}]*24/.test(src), '#toast padding 24');

/* 5. dialogs a11y */
for (const id of ['cfm', 'cpy', 'sdl', 'cdl', 'wadl', 'bkdl', 'rsdl']) {
  const b = block(id);
  const open = b.slice(0, b.indexOf('>') + 1);
  assert.ok(/role="dialog"/.test(open) && /aria-modal="true"/.test(open), '#' + id + ' role=dialog aria-modal');
  const m = open.match(/aria-labelledby="([\w-]+)"/);
  assert.ok(m, '#' + id + ' aria-labelledby');
  assert.ok(new RegExp('<h3[^>]*id="' + m[1] + '"').test(b), '#' + id + ' label target exists: ' + m[1]);
}

/* the steps prompt (old #stdl) is now the compact variant of the bottom sheet: its dialog markup comes from shUnit and keeps role, aria-modal and a label target */
assert.ok(!/id="stdl"/.test(src), 'old #stdl markup is gone');
{ const u = src.slice(src.indexOf('function shUnit('), src.indexOf('function shUnit(') + 700);
  assert.ok(/role="dialog" aria-modal="true" aria-labelledby="\$\{p\}t"/.test(u) && /<h3 id="\$\{p\}t" tabindex="-1">/.test(src.slice(src.indexOf('function shHead('), src.indexOf('function shHead(') + 400)), 'sheet dialogs: role, aria-modal, label target'); }

/* 6. header brand */
assert.ok(/<header><h1><button class="brand" type="button"[^>]*>Forma<\/button><\/h1>/.test(src), 'h1 contains the brand button');
assert.ok(/aria-keyshortcuts="Shift\+Enter"/.test(src), 'brand shortcut hint');
const iife = src.slice(src.indexOf("document.querySelector('header h1 .brand')") - 20, src.indexOf('/* Undo history'));
assert.ok(iife.includes("document.querySelector('header h1 .brand')"), 'IIFE targets .brand');
for (const t of ['undoOpen()', 'buildInfo()', '700', 'pointerdown', 'contextmenu', "e.key=='Enter'", 'e.shiftKey']) assert.ok(iife.includes(t), 'IIFE keeps ' + t);
assert.ok(/header h1 \.brand\{[^}]*font:inherit/.test(src), 'brand css');

/* 7. dictionary */
const dI = src.indexOf('"Water":"Agua"');
assert.ok(dI > 0, 'dictionary found');
const dict = src.slice(src.indexOf('const D=', 0), src.indexOf('const DK='));
for (const g of ['\u{1F389}', '\u{1F4A7}', '\u{1F4CF}', '\u21b6']) assert.ok(!dict.includes(g), 'D contains ' + g);
for (const k of ['Daily steps goal reached', 'Daily water goal reached', 'Undo history', 'Add an account first', 'Enter a valid amount']) assert.ok(dict.includes('"' + k + '":"'), 'D key ' + k);

/* 9. theme button has no static glyph */
assert.ok(!/<header>[\s\S]*?<\/header>/.test(src) || !/<header>[\s\S]*?<\/header>/.exec(src)[0].includes('thb'), 'the header no longer carries the theme button (forma-v155)');
assert.ok(/class="btn s thb" data-a="theme" aria-label="Toggle light or dark"><\/button><\/div><\/section>/.test(src), 'Appearance theme button is empty until thSync');
assert.ok(!src.includes('\u{1F317}'), 'no moon glyph');
console.log('PASS alerts-icons');
