/* Dev-only test of the 390x844 audit fixes (forma-v173): fixed layers, lining figures, Today spacing, type scale,
   primary button shadow, Logged button gap. Static checks on index.html and gymapp.html. */
import fs from 'node:fs';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
const dir = fileURLToPath(new URL('..', import.meta.url));
const src = fs.readFileSync(dir + 'index.html', 'utf8');
const gym = fs.readFileSync(dir + 'gymapp.html', 'utf8');
const css = src.slice(src.indexOf('<style'), src.indexOf('</style>'));
let n = 0;
const t = (name, fn) => { fn(); n++; console.log('ok - ' + name); };

t('C1: the install pill is not a fixed layer; Profile has an install row that reuses the prompt event, en and es', () => {
  assert.ok(!src.includes('instChip'), 'no floating chip');
  const i = src.indexOf("window.addEventListener('beforeinstallprompt'");
  const h = src.slice(i, src.indexOf("window.addEventListener('appinstalled'", i));
  assert.ok(!/position:fixed|createElement/.test(h), 'handler creates no fixed element');
  assert.ok(h.includes('window.__instEv=e') && h.includes('preventDefault'));
  assert.ok(/\.prompt\(\)/.test(src.slice(i, i + 900)), 'click calls the saved prompt');
  const p = src.indexOf('\nplan(){'), plan = src.slice(p, src.indexOf('\nfoods(){', p));
  assert.ok(plan.includes('id="instRow"') && plan.includes('data-a="inst"') && plan.includes("ic('smartphone')"));
  assert.ok(plan.includes('window.__instEv?') && plan.includes('Install app') && plan.includes('Instalar app'), 'only when installable, en and es');
});

t('C1: scrolling content clears the nav (and the Rest pill while it shows); toast sits 16px above the nav', () => {
  const m = [...css.matchAll(/main\{padding:8px (?:24|16)px calc\((\d+)px \+ env\(safe-area-inset-bottom,0px\)\)\}/g)];
  assert.ok(m.length >= 2 && m.every(x => +x[1] >= 96), 'main padding-bottom >= 96px + safe area');
  const r = css.match(/body\.rtv main\{padding-bottom:calc\((\d+)px \+ env\(safe-area-inset-bottom,0px\)\)\}/);
  assert.ok(r && +r[1] >= 97 + 44 + 16, 'more padding while the Rest pill shows');
  const nav = css.match(/nav\{left:50%[^}]*bottom:calc\((\d+)px \+ env[^}]*height:(\d+)px/), tb = css.match(/#toast\{position:fixed;left:50%;bottom:calc\((\d+)px \+ env/);
  assert.ok(nav && tb && +tb[1] - (+nav[1] + +nav[2]) === 16, 'toast is 16px above the nav top');
  const rt = css.match(/\.rt\{position:fixed;left:16px;bottom:calc\((\d+)px/);
  assert.ok(rt && +rt[1] >= +nav[1] + +nav[2], 'Rest pill sits above the nav');
  const rv = css.match(/body\.rtv #toast\{bottom:calc\((\d+)px/);
  assert.ok(rv && +rv[1] >= +rt[1] + 44 + 16, 'toast clears the Rest pill');
});

t('A2: lining and tabular figures on every figure, also where the font shorthand resets them', () => {
  for (const [nm, h] of [['index', src], ['gymapp', gym]]) {
    assert.ok(/body\{font-variant-numeric:lining-nums tabular-nums\}/.test(h), nm + ' body variant');
    assert.ok(/html\{font-feature-settings:"lnum" 1,"tnum" 1\}/.test(h), nm + ' html features survive the font shorthand');
  }
  assert.ok(!/font-feature-settings:[^;}]*"onum"|font-variant-numeric:[^;}]*oldstyle/.test(css), 'no old-style numerals');
});

t('A4: Today tiles have a single 12px gap (cards inside .tdg carry no margin)', () => {
  assert.ok(/\.tdg\{display:grid;[^}]*gap:12px\}/.test(css) && /\.tdg>\.card\{margin:0\}/.test(css));
  assert.ok(/\.tdy\{display:flex;flex-direction:column;gap:12px/.test(css));
});

t('A16: UI font sizes are on the 12/14/16/20/28/40 scale plus documented display sizes, none below 12px', () => {
  const ok = new Set([12, 14, 16, 20, 28, 32, 40, 48, 64, 80]); /* 32 Today calorie ring figure, 48 onboarding + onboarding, 64 rest timer, 80 portion amount and Projection */
  const px = [];
  for (const m of src.matchAll(/(?<![\w-])font(?:-size)?:([^;{}"'`]*)/g)) {
    const v = m[0].startsWith('font-size') ? m[1] : (m[1].match(/(?:^|\s)(\d+(?:\.\d+)?)px/) || [])[0];
    if (!v) continue;
    const f = v.match(/(\d+(?:\.\d+)?)px/);
    if (f) px.push(+f[1]);
  }
  assert.ok(px.length > 100);
  assert.ok(px.every(x => x >= 12), 'nothing below 12px: ' + [...new Set(px.filter(x => x < 12))]);
  const bad = [...new Set(px.filter(x => !ok.has(x)))];
  assert.deepEqual(bad, [], 'sizes off the scale: ' + bad);
  assert.ok(!/font-size="(?:[0-9]|1[01])"/.test(src), 'no tiny svg text');
  const rem = [...src.matchAll(/(?<![\w-])font(?:-size)?:[^;{}"'`]*?(\d*\.?\d+)rem/g)].map(x => +x[1] * 16);
  assert.ok(rem.every(x => ok.has(x)), 'rem sizes on the scale: ' + [...new Set(rem.filter(x => !ok.has(x)))]);
});

t('P2: primary buttons use the neutral shadow, no burgundy shadow remains', () => {
  assert.ok(/--shv:0 2px 6px rgba\(42,42,28,\.14\)/.test(css));
  assert.ok(/\.btn\.p\{border-color:transparent;box-shadow:var\(--shv\)\}/.test(css));
  assert.ok(!/rgb\(92 26 34/.test(css) && !/rgba\(92,\s*26,\s*34/.test(css), 'no colored shadows');
});

t('P6: the Logged button has an 8px gap between icon and label', () => {
  assert.ok(/\.poract \.btn\{display:inline-flex;align-items:center;justify-content:center;gap:8px\}/.test(css));
});

t('version: forma-v173 in sw.js, index.html and gymapp.html', () => {
  const sw = fs.readFileSync(dir + 'sw.js', 'utf8');
  assert.ok(sw.includes("const CACHE = 'forma-v173'") && src.includes("BUILD_VER='forma-v173'") && gym.includes("BUILD_VER='forma-v173'"));
});
console.log(n + ' passed');
