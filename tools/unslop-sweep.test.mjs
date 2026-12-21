/* Dev-only test (forma-v146): global unslop invariants that the per-block *-icons tests do not cover.
   Reads index.html, gymapp.html (version only) and sw.js. Run: node tools/unslop-sweep.test.mjs
   Documented exceptions (kept on purpose): Study "Coming soon" label, and width/height/grid-template-rows/padding
   transitions on layout (calm, short). Stored-data emoji (TT_ICONS, routine templates, '⏰') are the ALLOWED list below. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
const rd = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const src = rd('index.html'), gym = rd('gymapp.html'), sw = rd('sw.js');
let n = 0;
const t = (name, fn) => { fn(); n++; console.log('ok - ' + name); };

/* same-length comment stripper: /* *​/, <!-- --> and line // comments (not inside URLs) */
const blank = m => m.replace(/[^\n]/g, ' ');
const strip = s => s.replace(/\/\*[\s\S]*?\*\//g, blank).replace(/<!--[\s\S]*?-->/g, blank)
  .replace(/(^|[\s;{}),])\/\/[^\n]*/g, (m, a) => a + blank(m.slice(a.length)));
const code = strip(src);
const css = code.slice(code.indexOf('<style>') + 7, code.indexOf('</style>'));
const lineOf = (s, i) => s.slice(0, i).split('\n').length;

/* (a) emoji: only the stored-data allowlist, on the known lines */
t('(a) no emoji outside the documented allowlist', () => {
  const ALLOWED = [...'🍴🏋💻😴🍳📚🚶🧘🚿🚌🎮👥☕🛒🏠⏰'];
  const where = /TT_EMO/; /* only the legacy emoji migration map (escaped keys) may name emoji; stored data and the picker use SVG icon ids */
  const re = /\p{Extended_Pictographic}|\\u\{1F[0-9A-Fa-f]{3,4}\}|\\u(?:2705|26a0|2b1c|2b06|23f0|2615)/giu;
  const lines = code.split('\n');
  lines.forEach((l, i) => {
    for (const m of l.matchAll(re)) {
      const ch = /^\\u/.test(m[0]) ? String.fromCodePoint(parseInt(m[0].replace(/\\u\{?|\}/g, ''), 16)) : m[0];
      assert.ok(ALLOWED.includes(ch.replace(/\ufe0f/g, '')), 'emoji ' + m[0] + ' at line ' + (i + 1));
      assert.ok(where.test(l), 'allowed emoji ' + m[0] + ' outside its data line ' + (i + 1));
    }
  });
});

/* (b) gradients */
t('(b) no linearGradient in JS, no hue-to-hue linear-gradient in CSS', () => {
  assert.ok(!/linearGradient/.test(code), 'SVG linearGradient');
  const rest = css.replace(/repeating-linear-gradient\([^)]*\)/g, '').replace(/linear-gradient\(to right,var\(--ink\) calc\(100% - 28px\),transparent\)/g, '').replace(/linear-gradient\(var\(--bg\) 70%,transparent\)/g, '').replace(/linear-gradient\(to right,transparent 0,#000 calc\(var\(--fl\)\*28px\),#000 calc\(100% - var\(--fr\)\*28px\),transparent 100%\)/g, '');
  assert.ok(!/linear-gradient/.test(rest), 'linear-gradient other than the .subtabs fade: ' + (rest.match(/[^{}]*linear-gradient[^{}]*/) || [''])[0].slice(0, 120));
  assert.equal((css.match(/repeating-linear-gradient/g) || []).length, 2, 'only the 7-day bar textures (.hb i.mid dashes and the forma-v205 .hb i.bad hatch)');
  assert.equal((css.match(/(?<!repeating-)radial-gradient/g) || []).length, 1, 'only the .wnt dot texture');
  assert.ok(/\.wnt\{[^}]*radial-gradient/.test(css), 'radial-gradient lives in .wnt');
  assert.ok(/\.hb i\.mid::after\{background:repeating-linear-gradient/.test(css), 'repeating gradient lives in .hb i.mid::after');
  assert.equal((css.match(/\.subtabs\{[^}]*background:linear-gradient\(var\(--bg\) 70%,transparent\)/g) || []).length, 3, '.subtabs fade: the base rule and its two dark-theme pair rules');
});

/* (c) weights and uppercase */
t('(c) no 700 weights and no tracked uppercase', () => {
  assert.ok(!/font-weight:\s*(700|800|900|bold)\b/.test(code), 'font-weight 700+');
  assert.ok(!/font:\s*(?:[a-z-]+\s+)*(700|800|900|bold)\b/i.test(code), 'font shorthand 700+');
  /* Documented exception (forma-v161): the full-screen rest timer labels (DESCANSO, SIGUE, SERIE) are tracked uppercase by explicit design request, only these two classes, at .08em. The same component also has a soft low-opacity halo (.rtmr.done svg drop-shadow, one rule) and the Spanish '¡VAMOS!' exclamation; neither is checked globally here, tools/rest-timer.test.mjs pins both to this component. */
  const RT_UP = new Set([]);
  for (const m of css.matchAll(/([^{}]*)\{([^}]*)\}/g)) {
    if (RT_UP.has(m[1].trim())) { assert.ok(/letter-spacing:\.08em/.test(m[2]), 'rest label tracking is .08em: ' + m[1].trim()); continue; }
    if (/text-transform:\s*uppercase/.test(m[2])) assert.ok(!/letter-spacing:\s*(?!0(?:px|em|rem)?\b|normal)/.test(m[2]), 'uppercase + letter-spacing: ' + m[1].trim());
  }
});

/* (d) transitions */
t('(d) no transition:all and no transition without a property', () => {
  assert.ok(!/transition:\s*all\b/.test(code), 'transition:all');
  assert.ok(!/transition:\s*[\d.]+m?s\b/.test(code), 'bare transition duration');
});

/* (e) em dash */
t('(e) no em dash in UI strings, title or meta (comments excluded)', () => {
  assert.ok(!/\u2014|\\u2014|\\u\{2014\}|&mdash;/.test(code), 'em dash at line ' + lineOf(code, code.search(/\u2014|\\u2014|&mdash;/)));
  assert.ok(!/\u2014|\\u2014/.test(strip(sw)), 'em dash in sw.js strings');
  assert.ok(/<title>Forma: [^<]*<\/title>/.test(code), 'title starts with Forma');
  assert.ok(/<meta name="description" content="Forma: [^"]*">/.test(code), 'description starts with Forma');
});

/* (f) close glyph */
t('(f) the close cross is only the data-icx placeholder', () => {
  const rest = code.replace(/data-icx="[^"]*">\u2715/g, '');
  assert.ok(!/\u2715|\\u2715/.test(rest), 'cross glyph at line ' + lineOf(rest, rest.search(/\u2715|\\u2715/)));
  assert.ok(/data-a="shx" aria-label="Close">\$\{ic\('x','ib'\)\}/.test(code), 'sheet close (naps, logged meals, supplements and every other sheet) uses ic()');
});

/* (g) dark theme pairs */
function rules(text) { /* top-level blocks: [selector, body] */
  const out = []; let i = 0;
  while (i < text.length) {
    const o = text.indexOf('{', i); if (o < 0) break;
    let d = 1, k = o + 1; while (k < text.length && d) { if (text[k] === '{') d++; else if (text[k] === '}') d--; k++; }
    out.push([text.slice(i, o).trim(), text.slice(o + 1, k - 1)]); i = k;
  }
  return out;
}
const norm = b => b.replace(/color-scheme:\s*dark;?/g, '').replace(/\s+/g, ' ').replace(/;\s*$/, '').trim();
t('(g) dark theme: media block rules equal their :root[data-theme="dark"] pair', () => {
  const top = rules(css), MQ = '@media(prefers-color-scheme:dark)', A = ':root:not([data-theme="light"])', B = ':root[data-theme="dark"]';
  const stand = new Map();
  for (const [s, b] of top) if (s.includes(B)) { (stand.get(s) || stand.set(s, []).get(s)).push(norm(b)); }
  let pairs = 0;
  for (const [s, b] of top) {
    if (!s.replace(/\s/g, '').startsWith(MQ)) continue;
    for (const [s2, b2] of rules(b)) {
      if (!s2.includes(A)) continue;
      const key = s2.split(A).join(B), want = norm(b2), have = stand.get(key);
      assert.ok(have, 'no :root[data-theme="dark"] pair for ' + s2.slice(0, 80));
      assert.ok(have.includes(want), 'dark pair differs for ' + s2.slice(0, 80));
      pairs++;
    }
  }
  assert.ok(pairs >= 24, 'dark pairs checked: ' + pairs);
});

/* (h) !important ceiling */
t('(h) !important in CSS stays under the ceiling', () => {
  const c = (css.match(/!important/g) || []).length, CEIL = 62;
  assert.ok(c <= CEIL, '!important count ' + c + ' > ' + CEIL);
  assert.ok(!/\.gvpl\{[^}]*!important/.test(css), '.gvpl needs no !important (.bar.tg .tk.gvpl)');
});

/* (i) versions */
t('(i) BUILD_VER of index.html and gymapp.html equals the sw.js CACHE', () => {
  const v = s => (s.match(/BUILD_VER='([^']+)'/) || [])[1], c = (sw.match(/const CACHE\s*=\s*'([^']+)'/) || [])[1];
  assert.ok(c && /^forma-v\d+$/.test(c), 'CACHE');
  assert.equal(v(src), c); assert.equal(v(gym), c);
  assert.ok(/BUILD_TS='\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ'/.test(src) && /BUILD_TS='\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ'/.test(gym), 'BUILD_TS');
});

/* (j) ICN */
t('(j) ICN has one line per icon and every literal ic(...) exists', () => {
  const a = src.indexOf('const ICN={'), b = src.indexOf('function ic(n,c)');
  assert.ok(a > 0 && b > a, 'ICN block');
  const all = src.slice(a + 'const ICN={'.length, b).split('\n').map(s => s.trim());
  const end = all.findIndex(l => /'\};$/.test(l));
  assert.ok(end > 20, 'ICN object end');
  const body = all.slice(0, end + 1).map(l => l.replace(/\};$/, '')).filter(Boolean);
  const names = new Set();
  for (const l of body) {
    const m = /^(?:(\w+)|'([\w-]+)'):'.*'(?:,)?$/.exec(l);
    assert.ok(m, 'ICN line is not one icon: ' + l.slice(0, 60));
    names.add(m[1] || m[2]);
  }
  assert.equal(names.size, body.length, 'duplicate icon names');
  for (const m of code.matchAll(/\bic\('([\w-]+)'/g)) assert.ok(names.has(m[1]), 'ic(' + m[1] + ') is not in ICN (line ' + lineOf(code, m.index) + ')');
});

/* (k) icon-only buttons need an accessible name */
t('(k) icon-only buttons have aria-label', () => {
  let seen = 0;
  for (const m of code.matchAll(/<button\b([^>]*)>\s*(\$\{ic\([^)]*\)\}|<svg\b[\s\S]*?<\/svg>)\s*<\/button>/g)) {
    seen++;
    assert.ok(/aria-label=/.test(m[1]), 'icon-only button without aria-label, line ' + lineOf(code, m.index) + ': ' + m[0].slice(0, 100));
  }
  assert.ok(seen >= 10, 'icon-only buttons found: ' + seen);
});

/* (l) unified done state */
t('(l) --done-bg / --done-line are defined and used by .glx.done, .li.mpeat and .card.goal-done', () => {
  assert.ok(/:root,\.card\{--done-bg:color-mix\(in srgb,var\(--st-ok\) 16%,var\(--card\)\);--done-line:color-mix\(in srgb,var\(--st-ok\) 40%,transparent\)\}/.test(css), 'tokens on :root,.card (re-resolved inside remapped wine cards)');
  for (const sel of ['.glx.done', '.li.mpeat', '.card.goal-done']) {
    const m0 = new RegExp('(?:^|[}\\n])' + sel.replace(/\./g, '\\.') + '\\{').exec(css); assert.ok(m0, sel + ' rule');
    const i = m0.index + 1;
    const body = css.slice(i, css.indexOf('}', i));
    assert.ok(/background:var\(--done-bg\)/.test(body) && /border:1px solid var\(--done-line\)/.test(body) && /box-shadow:none/.test(body), sel + ' uses the shared look');
    assert.ok(!/inset 8px/.test(body), sel + ' has no stripe');
  }
  assert.ok(!/inset 8px 0 0/.test(css), 'no inset stripe left');
  assert.ok(/\.goal-done h3::after\{content:none\}/.test(css), 'tanda 4: the Done today glyph is gone, the h3 carries an inline SVG icon');
  assert.ok(!/--edge\b/.test(code), '--edge token removed');
  assert.ok(/\.wd summary::before\{content:"";/.test(css) && !/[▸▾]/.test(code), 'CSS chevron on .wd summary');
  assert.ok(!/id="wgr"|url\(#wgr\)/.test(code) && /id="wpa"[^>]*stroke="var\(--olv-t\)"/.test(code), 'water gauge is a solid olive stroke');
  assert.ok(/\.ddl\{[^}]*border-radius:12px/.test(css), '.ddl radius 12');
});

/* (m) weights */
t('(m) b,strong are 600 and Montserrat 700 is not loaded', () => {
  assert.ok(/\nb,strong\{font-weight:600\}\n/.test(css), 'b,strong{font-weight:600}');
  const f = (src.match(/fonts\.googleapis\.com\/css2\?[^"]*/) || [''])[0];
  assert.ok(/Montserrat:wght@400;500;600&/.test(f) && !/wght@[^&]*700/.test(f), 'fonts URL: ' + f);
});

console.log('PASS: ' + n + ' unslop sweep invariants hold.');
