/* Dev-only test (tanda 2, A1 + A8): cards are light (--card) in light theme, burgundy is not a card background,
   and the dark theme draws backgrounds and cards from the neutral ramp. Run: node tools/card-surfaces.test.mjs */
import assert from 'node:assert/strict';
import fs from 'node:fs';
const rd = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');
let n = 0;
const t = (name, fn) => { fn(); n++; console.log('ok - ' + name); };
const strip = s => s.replace(/\/\*[\s\S]*?\*\//g, '');
const BURG = /#5C1A22|#3D1219|#2F181B|#240F12|var\(--pri(?:-l|-hov|-dk)?\)|hsl\(35[0-9] /i;
const CARD_SEL = /(^|[\s,>+~])(\.card|\.tile|\.tdg|\.pl|\.pf|\.fin[a-z0-9-]*card|\.gcard)(?![a-z0-9_-])/i;

for (const f of ['index.html', 'gymapp.html']) {
  const css = strip(rd(f)).replace(/^[\s\S]*?<style>/, '').replace(/<\/style>[\s\S]*$/, '');
  const blocks = [];
  const walk = (text, media) => {
    let i = 0;
    while (i < text.length) {
      const o = text.indexOf('{', i); if (o < 0) break;
      let d = 1, k = o + 1; while (k < text.length && d) { if (text[k] === '{') d++; else if (text[k] === '}') d--; k++; }
      const sel = text.slice(i, o).trim(), body = text.slice(o + 1, k - 1);
      if (sel.startsWith('@media')) walk(body, sel); else if (!sel.startsWith('@')) blocks.push({ sel, body, media });
      i = k;
    }
  };
  walk(css, '');

  t(f + ': no card or tile rule paints a burgundy or maroon background', () => {
    for (const b of blocks) {
      if (!CARD_SEL.test(b.sel) || /\.(hero|phero|bt-hero|rt)\b/.test(b.sel) && !/:not\(\.(hero|phero|bt-hero)\)/.test(b.sel)) continue;
      if (/\.btn|\.tab|\.chip|\.opt|\.seg|\.stb|\.ddo|\.fo\b|\.dpc|\.lgb|\.hc\b|\.l3|::before|::after|\bi\b/.test(b.sel)) continue;
      for (const m of b.body.matchAll(/(?:^|;)\s*(background(?:-color)?|--card)\s*:\s*([^;]+)/g)) {
        assert.ok(!BURG.test(m[2]), f + ': "' + b.sel.slice(0, 80) + '" sets ' + m[1] + ':' + m[2]);
      }
    }
  });

  t(f + ': .card does not redefine --card, --ink or --mut locally', () => {
    for (const b of blocks) {
      if (!/(^|[\s,])\.card(:not\([^)]*\))*\s*$/.test(b.sel.split(',').pop().trim())) continue;
      assert.ok(!/(^|;)\s*--(card|ink|mut|line|line-ui|pri|onpri|bg)\s*:/.test(b.body), f + ': local token remap on ' + b.sel.slice(0, 80));
    }
  });

  t(f + ': dark theme surfaces come from the neutral ramp', () => {
    const rootDark = blocks.filter(b => b.sel === ':root[data-theme="dark"]' && /--card:/.test(b.body));
    assert.ok(rootDark.length >= 1, 'dark root block');
    for (const b of rootDark) {
      assert.ok(!/--bgd\s*:|--cardd\s*:/.test(b.body), 'dark block must not redefine --bgd/--cardd');
      assert.ok(/--bg:var\(--bgd\)/.test(b.body) && /--card:var\(--cardd\)/.test(b.body), 'dark --bg/--card use --bgd/--cardd');
      assert.ok(/--ink:var\(--onpd\)/.test(b.body), 'dark ink is --onpd');
      assert.ok(!/hsl\(35[0-9] |#BF4A5B|#8F9BB5|#DCD5B8|#D2CBBC/i.test(b.body.replace(/--pri-(hov|dk):[^;]+;?/g, '')), 'dark block has no maroon, pink-red or blue-grey values (burgundy hover tokens excepted)');
    }
    const root = blocks.find(b => b.sel === ':root');
    assert.ok(/--bgd:var\(--n1\)/.test(root.body) && /--cardd:var\(--n2\)/.test(root.body) && /--lined:var\(--n3\)/.test(root.body), ':root maps --bgd/--cardd/--lined to --n1/--n2/--n3');
    for (const b of blocks) {
      if (!/data-theme="dark"|not\(\[data-theme="light"\]\)/.test(b.sel + b.media)) continue;
      if (!CARD_SEL.test(b.sel)) continue;
      for (const m of b.body.matchAll(/(?:^|;)\s*(background(?:-color)?)\s*:\s*([^;]+)/g)) assert.ok(!/#5C1A22|#2F181B|#240F12|#3D1219/i.test(m[2]), f + ': dark card background ' + m[2]);
    }
  });

  t(f + ': no cream 2px selection ring', () => {
    assert.ok(!/--sel-ring|--sel-bg|0 0 0 2px var\(--onpri\)/.test(css));
  });
}

t('index.html: selected toggle ring is 1.5px in --acc', () => {
  const css = rd('index.html');
  assert.ok(/\.seg \.btn\.on,\.seg \.btn\.on:focus-visible\{box-shadow:0 0 0 1\.5px var\(--acc\)\}@media\(hover:hover\)\{\.seg \.btn\.on:hover\{box-shadow:0 0 0 1\.5px var\(--acc\)\}\}/.test(css));
  assert.ok(/\.opt\.on\{[^}]*0 0 0 1\.5px var\(--acc\)/.test(css));
});

t('index.html: secondary buttons are outlined hairline, not filled', () => {
  const css = rd('index.html');
  assert.ok(/\.btn,\.btn\.s,\.btn\.a\{background:transparent;color:var\(--olv-t\);border:1px solid var\(--line-ui\)/.test(css));
});
console.log(n + ' passed');
