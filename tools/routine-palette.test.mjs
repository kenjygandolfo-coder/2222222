/* Dev-only test (forma-v183, A29): Daily routine blocks store SVG icon ids and palette token ids,
   saved routines with emoji icons and stock hex colours migrate without losing times or names.
   Run: node tools/routine-palette.test.mjs */
import fs from 'fs';
import assert from 'assert';
const src = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const m = src.match(/\/\* TT-PURE-START \*\/([\s\S]*?)\/\* TT-PURE-END \*\//);
assert(m, 'pure block not found');
const T = new Function(m[1] + 'return{ttDefault,ttNorm,ttBlk,TT_PAL,TT_TOK,TT_ICONS,TT_STOCK,TT_EMO,ttInk}')();
const HEX = /^#[0-9a-f]{6}$/i;
const lin = c => { c /= 255; return c <= .03928 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4; };
const L = h => .2126 * lin(parseInt(h.slice(1, 3), 16)) + .7152 * lin(parseInt(h.slice(3, 5), 16)) + .0722 * lin(parseInt(h.slice(5, 7), 16));
const ratio = (a, b) => { const x = L(a), y = L(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };

/* defaults: only icon ids and tokens, no emoji, no stock hex */
const d = T.ttDefault();
for (const t of d.templates) for (const b of t.blocks) {
  assert.ok(T.TT_ICONS.includes(b.icon), 'default icon is an id: ' + b.icon);
  assert.ok(T.TT_TOK[b.color], 'default colour is a token: ' + b.color);
}
assert.ok(!/[#\u{1F300}-\u{1FAFF}\u23F0\u2615]/u.test(JSON.stringify(d)), 'no hex or emoji in default data');

/* palette: tokens, readable ink on each */
assert.equal(T.TT_PAL.length, 8);
for (const [, tok] of T.TT_PAL) {
  const hex = T.TT_TOK[tok];
  assert.ok(HEX.test(hex), tok);
  const ink = T.ttInk(hex);
  assert.ok(ratio(hex, ink == '#fff' ? '#ffffff' : ink) >= 4.5, 'ink contrast on ' + tok);
}

/* before fixture (v182 saved routine) */
const before = {
  n: 120,
  templates: [{ id: 'wd', name: 'Mi semana', blocks: [
    { id: 'a1', title: 'Dormir', icon: '\u{1F634}', color: '#6366F1', s: 0, e: 420 },
    { id: 'a2', title: 'Desayuno', icon: '\u{1F373}', color: '#F59E0B', s: 420, e: 480 },
    { id: 'a3', title: 'Trabajo', icon: '\u{1F4BB}', color: '#3B82F6', s: 540, e: 780 },
    { id: 'a4', title: 'Gym', icon: '\u{1F3CB}\uFE0F', color: '#EF4444', s: 1080, e: 1140 },
    { id: 'a5', title: 'Cafe', icon: '\u2615', color: '#10b981', s: 1200, e: 1230 },
    { id: 'a6', title: 'Estudio', icon: '\u{1F4DA}', color: '#8B5CF6', s: 1230, e: 1290 },
    { id: 'a7', title: 'Otro', icon: '\u{1F41D}', color: '#14B8A6', s: 1290, e: 1320 },
    { id: 'a8', title: 'Custom', icon: '', color: '#3A86F0', s: 1320, e: 1380 },
    { id: 'a9', title: 'Bad', icon: null, color: 'red', s: 1380, e: 1440 }] }],
  assign: { Mon: 'wd', Tue: 'wd', Wed: 'wd', Thu: 'wd', Fri: 'wd', Sat: 'wd', Sun: 'wd' },
};
const after = T.ttNorm(JSON.parse(JSON.stringify(before)));
const exp = [
  ['Dormir', 'bed', 'dusk'], ['Desayuno', 'food', 'sand'], ['Trabajo', 'laptop', 'slate'], ['Gym', 'dumbbell', 'wine'],
  ['Cafe', 'coffee', 'moss'], ['Estudio', 'book-open', 'plum'], ['Otro', 'timer', 'olive'], ['Custom', 'timer', 'slate'], ['Bad', 'timer', 'olive'],
];
const bl = after.templates[0].blocks;
assert.equal(bl.length, before.templates[0].blocks.length, 'no block lost');
exp.forEach(([title, icon, color], i) => {
  assert.equal(bl[i].title, title, 'name kept');
  assert.equal(bl[i].icon, icon, title + ' icon');
  assert.equal(bl[i].color, color, title + ' colour');
  assert.equal(bl[i].s, before.templates[0].blocks[i].s, title + ' start kept');
  assert.equal(bl[i].e, before.templates[0].blocks[i].e, title + ' end kept');
});
assert.equal(after.templates[0].name, 'Mi semana');
assert.equal(after.n, 120);

/* idempotent: migrating twice changes nothing */
assert.deepEqual(T.ttNorm(JSON.parse(JSON.stringify(after))), after);
/* every emoji of the old picker has a mapping to a picker icon */
for (const k of Object.keys(T.TT_EMO)) assert.ok(T.TT_ICONS.includes(T.TT_EMO[k]), k);
/* every stock hex of the old palette maps to a palette token */
for (const k of Object.keys(T.TT_STOCK)) assert.ok(T.TT_PAL.some(p => p[1] == T.TT_STOCK[k]), k);

/* P14: placeholder rule exists */
assert.ok(/input::placeholder,textarea::placeholder\{color:var\(--mut\);opacity:1\}/.test(src), 'placeholder colour rule');
console.log('routine-palette ok');
