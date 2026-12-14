/* Dev-only test of A5: the Today calorie ring figure is big, the arc is light on olive and the track is quieter. */
import fs from 'node:fs';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
const src = fs.readFileSync(fileURLToPath(new URL('..', import.meta.url)) + 'index.html', 'utf8');
let n = 0;
const t = (name, fn) => { fn(); n++; console.log('ok - ' + name); };
const rule = (sel) => { const m = [...src.matchAll(new RegExp('(?:^|\\})\\s*' + sel.replace(/[.]/g, '\\.') + '\\{([^}]*)\\}', 'gm'))]; assert.ok(m.length, sel); return m[m.length - 1][1]; };

t('figure is >=32px, lining and tabular, label is 12px', () => {
  const b = rule('.tdc .ring b');
  const px = +/(\d+)px/.exec(/font:[^;]*/.exec(b)[0])[1];
  assert.ok(px >= 32, 'figure ' + px);
  assert.ok(b.indexOf('font-variant-numeric:lining-nums tabular-nums') > b.indexOf('font:'), 'variant after shorthand');
  assert.match(src, /\.ring b span\{font-size:12px!important/);
});
t('figure fits the ring: "1,824" at 32px is under the inner diameter', () => {
  const w = +/width:(\d+)px/.exec(rule('.tdc .ring'))[1];
  const inner = (2 * 52 - 10) / 120 * w;         // viewBox 120, r 52, stroke 10
  const text = 5 * 0.55 * 32;                     // generous 0.55em per glyph
  assert.ok(w >= 128 && text < inner, `${text} < ${inner}`);
});
t('arc is the light on-primary colour, track is a different quieter step', () => {
  const arc = /stroke:([^;}]*)/.exec(rule('.tdc .rga'))[1], track = /stroke:([^;}]*)/.exec(rule('.tdc .rgt'))[1];
  assert.equal(arc, 'var(--onpri)');
  assert.notEqual(arc, track);
  assert.ok(/color-mix/.test(track));
  assert.ok(!/data-1/.test(src.slice(src.indexOf('class="rgt"'), src.indexOf('class="rgt"') + 500)), 'no burgundy data-1 arc');
});
console.log(n + ' passed');
