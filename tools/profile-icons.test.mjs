/* Dev-only test: Profile uses ic(name) line icons, no emoji, no 700 weights, no inline styles in plan(),
   Backup card, On/Off switch state, install chip above the nav, Study cleanup.
   Run: node tools/profile-icons.test.mjs */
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
const p0 = src.indexOf('\nplan(){');
assert.ok(p0 > 0, 'plan() found');
const plan = src.slice(p0, src.indexOf('\nfoods(){', p0));
const chipFrom = src.indexOf("window.addEventListener('beforeinstallprompt'");
assert.ok(chipFrom > 0, 'install chip found');
const chip = src.slice(chipFrom, src.indexOf("window.addEventListener('appinstalled'", chipFrom));
const parts = { plan, remSwitches: fn('remSwitches'), tvSwitches: fn('tvSwitches'), bkBanner: fn('bkBanner'), remTypes: fn('remTypes'), chip };

for (const [n, code] of Object.entries(parts)) {
  const m = code.match(EMOJI);
  assert.equal(m, null, n + ' still contains an emoji or glyph: ' + (m && m[0]));
  assert.ok(!/font-weight:\s*700/.test(code), n + ' has font-weight:700');
  for (const g of ['\\u{1F9E9}', '⬇', '⬆', '🧬', '📲', '⚖', '😴', '💊', '👟', '📏', '💳', '💾', '↶']) assert.ok(!code.includes(g), n + ' contains ' + g);
}

/* icons exist in ICN */
const icn = src.slice(src.indexOf('const ICN={'), src.indexOf('function ic(n,c)'));
const have = new Set([...icn.matchAll(/^'?([\w-]+)'?:'/gm)].map(x => x[1]));
for (const k of ['user', 'sliders-horizontal', 'download', 'upload', 'smartphone', 'target', 'bell', 'save', 'undo', 'check']) assert.ok(have.has(k), 'ICN missing ' + k);
for (const k of ['user', 'sliders-horizontal', 'download', 'upload', 'smartphone', 'target']) assert.ok(new RegExp("^'?" + k + "'?:'<(path|circle|rect)[^\\n]*/>',?$", 'm').test(icn), 'ICN ' + k + ' is a one-line svg fragment');
for (const [n, code] of Object.entries(parts)) {
  for (const m of code.matchAll(/\bic\(([^)]*)\)/g)) for (const q of m[1].matchAll(/'([\w-]+)'/g)) if (q[1] != 'ib') assert.ok(have.has(q[1]), n + ': missing icon ' + q[1]);
}
for (const k of ['user', 'target', 'download', 'upload', 'undo']) assert.ok(plan.includes("ic('" + k + "'"), 'plan uses the ' + k + ' icon');
for (const k of ['sliders-horizontal', 'bell', 'save', 'sun']) assert.ok(plan.includes("'" + k + "'"), 'the menu row uses the ' + k + ' icon');
assert.ok(plan.includes("ic('smartphone')") && plan.includes('data-a="inst"'), 'install row in Profile uses the smartphone icon');

/* remTypes: keys in order, tuple form, valid ICN names */
const types = new Function(parts.remTypes + '\nreturn remTypes()')();
assert.deepEqual(types.map(x => x[0]), ['w', 's', 'c', 'st', 'm', 'p', 'b']);
for (const [, ico] of types) assert.ok(have.has(ico), 'remTypes icon is an ICN name: ' + ico);

/* remSwitches: map param no longer shadows ic(); state is text on the right, aria-pressed kept */
assert.ok(!/\(\[k,ic,l\]\)/.test(parts.remSwitches), 'remSwitches does not shadow ic()');
for (const n of ['remSwitches', 'tvSwitches']) {
  const c = parts[n];
  assert.ok(c.includes('aria-pressed=') && c.includes('data-a=') && c.includes('data-k='), n + ' keeps aria-pressed, data-a, data-k');
  assert.ok(c.includes('class="pf-st"') && /'On'/.test(c) && /'Off'/.test(c) && c.includes("ic('check')"), n + ' shows On/Off with a check');
  assert.ok(!c.includes('Shown') && !c.includes('Hidden') && !c.includes('Activated"') && !/style=/.test(c), n + ' no old state text or inline style');
}

/* plan(): no inline styles, h2 Profile, own Backup card with its controls */
assert.ok(!/style=/.test(plan), 'plan() has no inline style attribute');
assert.ok(plan.includes('<h2>Profile</h2>') && !src.includes('<h2>Plan settings</h2>'), 'h2 is Profile');
/* forma-v178 (A30): the Backup card has no title of its own, the page title says it; Reset sits in its own section */
assert.ok(!plan.includes("<h3>${ic('save')}Backup</h3>"), 'no duplicate Backup card title');
const bk = plan.slice(plan.indexOf("if(sub=='bk')"), plan.indexOf("return`${top}<div class=\"card\"><label class=\"f\">Language"));
for (const k of ['data-a="exp"', 'id="imp"', 'id="bkev"', 'data-a="bksh"', 'id="bkpl"', 'data-a="reset"', 'data-a="udo"', 'bkCanShare()']) assert.ok(bk.includes(k), 'Backup card has ' + k);
assert.ok(plan.indexOf("'rem','bell'") < plan.indexOf("if(sub=='bk')"), 'Backup after Reminders');
assert.ok(!/opacity:\s*\.4/.test(plan), 'Undo history has no opacity .4');
assert.ok(/pf-undo\{color:var\(--mut\);min-height:44px/.test(src) && /pf-reset\{color:var\(--warn-fg\)/.test(src), 'Undo/Reset styles');
assert.ok(parts.plan.includes("'cap',\"pf-bf\")") && src.includes('<div class="more${wrap?') && /\.pf-bf,\.pf-gp\{margin:0 0 16px\}/.test(src), 'body fat note is a .cap line (more() wrapper pf-bf) with 16px margin');
/* Onboarding keeps its own heading and its switches */
assert.ok(!src.includes("<h4>${ic('bell')}Reminders</h4>"), 'forma-v166: onboarding has no reminders screen, they live in Settings');

/* forma-v167: the install pill is no longer a fixed layer, it is a Profile row */
assert.ok(!/position:fixed/.test(chip) && !chip.includes('createElement') && !chip.includes('instChip'), 'no fixed install pill');
assert.ok(plan.includes('window.__instEv') && plan.includes('Instalar app') && plan.includes('Install app'), 'Profile install row is conditional and en/es');
assert.ok(chip.includes('window.__instEv=e') && chip.includes('preventDefault'), 'beforeinstallprompt keeps the event for the row');

/* backup-due dot: accessible text on the tab, not an aria-label on the empty <i> */
assert.ok(!/<i class="ndot"[^>]*aria-label/.test(src) && src.includes('<span class="sr">Backup due</span>'), 'ndot has hidden text');
assert.ok(/\.tab \.ndot\{[^}]*background:var\(--err\)/.test(src), 'ndot uses --err');

/* Study provisional screen */
const soon = src.match(/const SOON=\{[^}]*\}/)[0];
assert.ok(!/finance|planner/.test(soon) && /study/.test(soon), 'SOON only keeps study');
assert.ok(/\.cs \.csi\{width:48px;height:48px/.test(src) && /\.cs \.csi svg\{[^}]*stroke-width:1\.5/.test(src), 'csi is 48px, stroke 1.5');

/* i18n */
for (const k of ['Your data', 'Reminders', 'Backup', 'Export backup', 'Import backup', 'Profile']) assert.ok(new RegExp('"' + k + '":"').test(src), 'D key ' + k);
assert.ok(!/"[^"]*(🧬 Your data|Export backup|Import backup)":/.test(src.replace(/"(Export|Import) backup":/g, '')) && !/"[^"]*(🧬|⬇|⬆)[^"]*(Your data|Export backup|Import backup)":/.test(src), 'no orphan emoji D keys');
console.log('profile-icons ok');
