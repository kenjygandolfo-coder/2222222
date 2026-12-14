/* Dev-only test (forma-v147): cascade guard. Fails if a dead CSS declaration is reintroduced into index.html <style>.
   Run: node tools/css-cascade.test.mjs   (logic lives in tools/css-cascade-report.mjs) */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { parseCss, analyze, prune, verify, finalMap, splitHtml, darkPairs, splitSelectors, summarize } from './css-cascade-report.mjs';
let n = 0;
const t = (name, fn) => { fn(); n++; console.log('ok - ' + name); };
const dead = css => analyze(parseCss(css)).dead.map(f => f.rule.sels.join(',') + '{' + f.decl.prop + '}');

/* ---- parser / definition unit cases ---- */
t('exact property, same selector, later rule: dead', () => assert.deepEqual(dead('.a{color:red;top:1px}.a{color:blue}'), ['.a{color}']));
t('shorthand later does not make a longhand dead, longhand later does not kill shorthand', () => {
  assert.deepEqual(dead('.a{margin-top:1px}.a{margin:0}'), []);
  assert.deepEqual(dead('.a{margin:0}.a{margin-top:1px}'), []);
});
t('different context (@media) does not count for the base context, and vice versa', () => {
  assert.deepEqual(dead('.a{color:red}@media(max-width:600px){.a{color:blue}}'), []);
  assert.deepEqual(dead('@media(max-width:600px){.a{color:red}}.a{color:blue}'), []);
  assert.deepEqual(dead('@media(max-width:600px){.a{color:red}.a{color:blue}}'), ['.a{color}']);
});
t('selector lists need full coverage; a,b then a does not kill the grouped declaration', () => {
  assert.deepEqual(dead('.a,.b{color:red}.a{color:blue}'), []);
  assert.deepEqual(dead('.a,.b{color:red}.a{color:blue}.b{color:green}'), ['.a,.b{color}']);
  assert.deepEqual(splitSelectors('.a:is(.b,.c), .d[x="a,b"]'), ['.a:is(.b,.c)', '.d[x="a,b"]']);
});
t('!important: only an important winner kills an important declaration', () => {
  assert.deepEqual(dead('.a{margin:0!important}.a{margin:1px}'), []);
  assert.deepEqual(dead('.a{margin:0}.a{margin:1px!important}'), ['.a{margin}']);
  assert.deepEqual(dead('.a{margin:0!important}.a{margin:1px !important}'), ['.a{margin}']);
});
t('fallbacks inside the SAME rule are never dead', () => {
  assert.deepEqual(dead('.a{display:-webkit-box;display:flex}'), []);
  assert.deepEqual(dead('.a{background:#fff;background:linear-gradient(red,blue)}'), []);
});
t('winner with clamp()/min()/max() defers the earlier declaration', () => {
  const a = analyze(parseCss('.a{width:50%}.a{width:clamp(1px,2vw,3px)}'));
  assert.equal(a.dead.length, 0); assert.equal(a.deferred.length, 1);
  assert.deepEqual(dead('.a{width:50%}.a{width:60%}.a{width:min(1px,2px)}'), ['.a{width}']);
});
t('strings, url() with ; and {} and comments do not confuse the parser', () => {
  const css = '/* .x{a:b} */.a{content:"};{";background:url(data:image/svg+xml;utf8,<svg xmlns=\'x\'>{;}</svg>)}.a{content:"x"}.b{color:red;/* c;d */color:blue}';
  const p = parseCss(css);
  assert.deepEqual(p.rules.map(r => r.sels[0]), ['.a', '.a', '.b']);
  assert.equal(p.rules[0].decls.length, 2);
  assert.deepEqual(dead(css), ['.a{content}']);
});
t('declarations without a final semicolon, @keyframes/@font-face are opaque', () => {
  const css = '@font-face{font-family:x;src:url(a.woff)}@keyframes k{from{opacity:0}to{opacity:1}}.a{color:red}.a{color:blue}';
  const p = parseCss(css);
  assert.equal(p.rules.length, 2);
  assert.equal(prune(css).css, '@font-face{font-family:x;src:url(a.woff)}@keyframes k{from{opacity:0}to{opacity:1}}.a{color:blue}');
});
t('prune removes whole dead rules and empty @media, keeps partially live rules', () => {
  assert.equal(prune('.a{color:red}\n.a{color:blue}\n').css, '.a{color:blue}\n');
  assert.equal(prune('.a{color:red;top:0}.a{color:blue}').css, '.a{top:0}.a{color:blue}');
  assert.equal(prune('@media(x){.a{color:red}}\n@media(x){.a{color:blue}}\n').css, '@media(x){.a{color:blue}}\n');
});
t('verify detects a changed final map and a rising !important count', () => {
  const b = '.a{color:red}.b{top:0}';
  assert.equal(verify(b, '.a{color:blue}.b{top:0}').ok, false);
  assert.equal(verify(b, '.a{color:red}').ok, false);
  assert.equal(verify('.a{color:red}', '.a{color:red!important}').ok, false);
  assert.equal(verify('.a{color:red}.a{color:blue}', '.a{color:blue}').ok, true);
});
t('final map honours order and importance', () => {
  const m = finalMap(parseCss('.a{color:red!important}.a{color:blue}.b{top:1px}.b{top:2px}'));
  assert.deepEqual([...m.values()].map(v => v.value + (v.important ? '!' : '')), ['red!', '2px']);
});

/* ---- guards on the real index.html ---- */
const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const { css } = splitHtml(html);
t('index.html: zero dead declarations (strict definition); deferred list is the documented short one', () => {
  const a = analyze(parseCss(css));
  assert.equal(a.dead.length, 0, 'dead declarations reintroduced: ' + a.dead.slice(0, 5).map(f => f.rule.sels.join(',') + ' ' + f.decl.prop + ' (L' + f.decl.line + ')').join('; ') + ' ... run: node tools/css-cascade-report.mjs --prune');
  const kinds = a.deferred.reduce((o, f) => (o[f.cls] = (o[f.cls] || 0) + 1, o), {});
  assert.ok((kinds.clamp || 0) <= 8 && (kinds.dark || 0) <= 4, 'deferred (clamp/min/max or dark theme) grew: ' + JSON.stringify(kinds));
});
t('index.html: braces balanced and parse is complete', () => {
  let d = 0; for (const ch of css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'/g, '').replace(/url\([^)]*\)/g, '')) { if (ch === '{') d++; else if (ch === '}') d--; assert.ok(d >= 0); }
  assert.equal(d, 0);
  assert.ok(summarize(css).rules > 1000);
});
t('index.html: dark theme pairs identical', () => {
  const d = darkPairs(css); assert.ok(d.pairs >= 29, 'pairs ' + d.pairs); assert.deepEqual(d.bad, []);
});
t('index.html: pruning is idempotent', () => {
  const r = prune(css); assert.equal(r.css, css); assert.equal(r.removedDecls, 0);
});
console.log(n + ' passed');
