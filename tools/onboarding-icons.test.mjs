/* Dev-only test: Onboarding (forma-v144) uses ic(name) line icons, no emoji, a progressbar, aria-pressed on
   choices, semantic error notes and a heading focus helper.
   Run: node tools/onboarding-icons.test.mjs */
import assert from 'node:assert/strict';
import fs from 'node:fs';
const src = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const EMOJI = /[\u2190-\u21ff\u2300-\u23ff\u24b6-\u24ff\u25a0-\u25ff\u2600-\u27bf\u2b00-\u2bff\ufe0f\u{1F000}-\u{1FFFF}]|\\u\{1F[0-9A-Fa-f]{3}\}|\\u(?:2705|26a0|2b1c)/iu;

function fn(name) {
  const i = src.indexOf('\nfunction ' + name + '(');
  assert.ok(i >= 0, 'function not found: ' + name);
  let d = 0;
  for (let k = src.indexOf('{', i); k < src.length; k++) {
    if (src[k] === '{') d++;
    else if (src[k] === '}' && --d === 0) return src.slice(i + 1, k + 1);
  }
  throw new Error('unbalanced: ' + name);
}
const obr = fn('obr'), bodyStep = fn('bodyStep'), ageLive = fn('ageLive');

assert.equal(obr.match(EMOJI), null, 'obr() has an emoji or glyph: ' + (obr.match(EMOJI) || [])[0]);
assert.ok(!obr.includes('🌗') && !obr.includes('\\u{'), 'obr() has no moon glyph or \\u{ escape');
assert.equal(bodyStep.match(EMOJI), null, 'bodyStep() has an emoji');

/* icons exist in ICN, one fragment per line (ICN block format) */
const icn = src.slice(src.indexOf('const ICN={'), src.indexOf('function ic(n,c)'));
for (const k of ['bell', 'check']) {
  assert.ok(new RegExp("^'?" + k + "'?:'<(path|circle|rect)[^\\n]*/>',?$", 'm').test(icn), 'ICN ' + k + ' is a one-line svg fragment');
  assert.ok(obr.includes("ic('" + k + "'"), 'obr() uses the ' + k + ' icon');
}
for (const m of obr.matchAll(/\bic\(([^)]*)\)/g)) for (const q of m[1].matchAll(/'([\w-]+)'/g)) if (!/^opt-ck$/.test(q[1])) assert.ok(new RegExp("^'?" + q[1] + "'?:'", 'm').test(icn), 'obr(): missing icon ' + q[1]);

/* forma-v150: the welcome list of points is gone. Step 0 asks the name, step 8 is the intro (brand line + one sentence), step 9 picks modules. */
assert.ok(obr.includes('class="ob-brand"') && obr.includes('Forma es tu todo en uno para impulsar tu vida.') && obr.includes('Cuida tu salud, ordena tu plata y organiza tus días en un solo lugar.'), 'intro copy in es');
assert.ok(obr.includes('Forma is your all-in-one') && obr.includes('Look after your health'), 'intro copy in en');
assert.ok(obr.includes('autocomplete="given-name"'), '#onm has autocomplete=given-name');

/* progress bar */
assert.ok(/class="pg" role="progressbar" aria-valuemin="1" aria-valuemax="\$\{tot\}" aria-valuenow="\$\{op\+1\}" aria-label="/.test(obr), '.pg is a progressbar with aria-valuenow (total depends on the chosen modules)');
assert.ok(obr.includes('Step ${op+1} of ${tot}') && obr.includes('Paso ${op+1} de ${tot}'), 'step text en + es');

/* pressed state on choices and the olive check */
assert.ok(/class="btn \$\{p\[k\]==v\?'on':''\}"[^`]*aria-pressed="\$\{p\[k\]==v\}"/.test(obr), 'seg buttons have aria-pressed');
assert.ok(/class="opt[^`]*aria-pressed="\$\{p\.act==v\}"/.test(obr), 'activity options have aria-pressed');
assert.ok(/class="opt[^`]*aria-pressed="\$\{p\.goal==v\}"/.test(obr), 'goal options have aria-pressed');
assert.ok(obr.includes("ic('check','opt-ck')"), 'selected option shows the check');

/* groups: sex, units+body (3, 4), activity, goal */
assert.ok(obr.includes("oi>0&&oi!=2&&oi!=7&&oi!=8?` role=\"group\" aria-labelledby=\"oh1\"${[1,5,6,9,10].includes(oi)?' id=\"ogrp\"':''}`:''"), 'choice steps 1,3,4,5,6,9,10 are role=group labelled by the heading; only the choice steps 1,5,6,9,10 carry #ogrp (typed steps 3,4 must not get the sticky .inv outline; the intro 8 has no group)');
assert.ok(obr.includes('<h1 id="oh1" tabindex="-1">'), 'heading is programmatically focusable');

/* reminders heading has the bell, not the emoji, and the orphan dictionary key is gone */
assert.ok(obr.includes("<h4>${ic('bell')}Reminders</h4>"), 'Reminders heading uses the bell icon');
assert.ok(!src.includes('"🔔 Reminders"'), 'no orphan emoji dictionary key');
assert.ok(src.includes('"Reminders":"Recordatorios"'), 'plain Reminders key kept');

/* error messages: semantic note.err, no inline colour */
for (const [n, code] of [['age', obr], ['height/weight', bodyStep]]) {
  assert.ok(/<p class="note err" id="(ageerr|whl-\$\{k\}-err)" role="alert">/.test(code), n + ' error is a note err with role=alert');
  assert.ok(!/style="color/.test(code), n + ' error has no inline colour');
}
assert.ok(ageLive.includes("i.style.outline='2px solid var(--err)'"), 'ageLive logic untouched');

/* header and nav use classes, no inline style left in the shell */
assert.ok(obr.includes('class="ob-hd"') && obr.includes('class="ob-nav"'), 'header and nav classes');
assert.ok(!/<div style="display:flex/.test(obr) && !/class="row" style/.test(obr), 'no inline flex layout left');

/* focus helper is called after obr() on Continue/Back only, never from the selection handlers */
assert.ok(/function obFocus\(\)\{const h=\$\('#oh1'\);if\(h\)h\.focus\(\{preventScroll:true\}\)\}/.test(src), 'obFocus helper');
assert.ok(src.includes("el.textContent='';obr();return obFocus()}"), 'Back focuses the heading');
assert.ok(src.includes("oi=sq[sq.indexOf(oi)+1];obr();return obFocus()}"), 'Continue focuses the heading');
for (const a of ['osx', 'oact', 'ogl']) assert.ok(!new RegExp("a=='" + a + "'\\)\\{[^}]*obFocus").test(src), a + ' does not move focus');

/* CSS: wheel radius, bar, option state */
assert.ok(/\.whl-w\{position:relative;border-radius:16px/.test(src), '.whl-w radius 16');
assert.ok(/\.pg\{height:8px;border-radius:6px;margin-bottom:24px\}\.pg i\{background:var\(--olv-t\)/.test(src), '.pg 8px, radius 6, olive fill');
assert.ok(/\.ob \.opt\.on\{border-color:var\(--pri\);[^}]*background:color-mix\(in srgb,var\(--pri\) 8%,var\(--card\)\)/.test(src), '.ob .opt.on tint + border');
assert.ok(!/\.ob \.opt\.on\{[^}]*!important/.test(src), '.ob .opt.on has no !important');

console.log('onboarding-icons: OK');
