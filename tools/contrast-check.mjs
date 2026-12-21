// tools/contrast-check.mjs
// DEV-ONLY accessibility gate. NOT part of the Forma PWA shell: it is never
// cached by sw.js and never shipped to the browser. Run with plain Node (no deps):
//
//   node tools/contrast-check.mjs
//
// It holds the hexes for each accent theme (--pri, --onpri, --data-1) plus the
// surface colours (--card, --bg) for light AND dark, implements the WCAG 2.2
// relative-luminance + contrast-ratio math, and asserts, per theme per scheme:
//   - on-button text  : --onpri vs --pri    >= 4.5:1  (WCAG 1.4.3 normal text)
//   - data fill        : --data-1 vs --card  >= 3:1    (WCAG 1.4.11 non-text)
//   - data fill        : --data-1 vs --bg    >= 3:1    (WCAG 1.4.11 non-text)
// It prints a PASS/FAIL table with ratios and exits non-zero on any failure so
// it can be used as a gate. KEEP THESE HEXES IN SYNC WITH THE CSS in index.html.

// --- WCAG 2.2 colour maths (sRGB) ---
function toLin(c) {
  const s = c / 255;
  return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
}
function lum(hex) {
  const h = hex.replace('#', '');
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  return 0.2126 * toLin(r) + 0.7152 * toLin(g) + 0.0722 * toLin(b);
}
function ratio(a, b) {
  const la = lum(a), lb = lum(b);
  const hi = Math.max(la, lb), lo = Math.min(la, lb);
  return (hi + 0.05) / (lo + 0.05);
}

// --- Accent palette (burgundy is the permanent identity; the olive/cream swatch
// accents were removed). Surfaces come from the base :root / dark blocks: ---
const SURF = {
  light: { card: '#FBF7EE', bg: '#ECE5D6' },
  // FEAT-002: the dark theme is now a deep WINE field, not warm charcoal.
  // card = --cardd hsl(353 32% 14%) = dark card (--n2) ; bg = --bgd hsl(353 40% 10%) = #240F12.
  dark:  { card: hslHex(64, 7, 11), bg: hslHex(64, 8, 8) },  // --n2 / --n1 neutral ramp
};

// burgundy is the ONLY (and permanent) identity (no CSS override): these are
// today's values.
const THEMES = {
  burgundy: {
    light: { pri: '#5C1A22', onpri: '#F8F2E7', data1: '#5C1A22' },
    dark:  { pri: '#A8404F', onpri: '#F3EAD9', data1: '#F3EAD9' },
  },
};

const DARK_INK = '#F3EAD9', DARK_MUT = hslHex(64, 8, 68), DARK_LINE = hslHex(64, 6, 52);
const mixHex = (a, b, pct) => { const A = [1, 3, 5].map(i => parseInt(a.slice(i, i + 2), 16)), B = [1, 3, 5].map(i => parseInt(b.slice(i, i + 2), 16)); return '#' + A.map((v, i) => Math.round(v * pct + B[i] * (1 - pct)).toString(16).padStart(2, '0')).join(''); };
const R = (n) => Math.round(n * 100) / 100;
const AA_TEXT = 4.5;   // 1.4.3 normal text
const AA_NON = 3.0;    // 1.4.11 non-text / graphics

let failed = false;
const rows = [];
for (const [name, t] of Object.entries(THEMES)) {
  for (const scheme of ['light', 'dark']) {
    const p = t[scheme];
    const s = SURF[scheme];
    const onBtn = ratio(p.onpri, p.pri);
    const dCard = ratio(p.data1, s.card);
    const dBg = ratio(p.data1, s.bg);
    const ok = onBtn >= AA_TEXT && dCard >= AA_NON && dBg >= AA_NON;
    if (!ok) failed = true;
    rows.push({
      theme: name,
      scheme,
      'on-btn(>=4.5)': R(onBtn),
      'fill/card(>=3)': R(dCard),
      'fill/bg(>=3)': R(dBg),
      result: ok ? 'PASS' : 'FAIL',
    });
  }
}

console.log('Forma accent-theme contrast gate (WCAG 2.2)\n');
console.table(rows);

// --- Macro-ladder non-text check (1.4.11): --data-2 (carbs) / --data-3 (fat)
// each >= 3:1 against --card in light AND dark. Light hexes come from :root,
// dark hexes from the two identical dark blocks in index.html. ---
const MACRO = {
  light: { 'data-2': '#7A8FB5', 'data-3': '#6F7340' },
  dark:  { 'data-2': '#9A9BA3', 'data-3': '#7E815F' },
};
const macroRows = [];
for (const scheme of ['light', 'dark']) {
  const card = SURF[scheme].card;
  for (const [token, hex] of Object.entries(MACRO[scheme])) {
    const r = ratio(hex, card);
    const ok = r >= AA_NON;
    if (!ok) failed = true;
    macroRows.push({ token, scheme, hex, 'vs card(>=3)': R(r), result: ok ? 'PASS' : 'FAIL' });
  }
}
console.log('\nMacro data tokens vs --card (WCAG 2.2 1.4.11)\n');
console.table(macroRows);

// --- A1: LIGHT cards are --card #FBF7EE with --ink/--mut text, --line-ui hairline and olive/burgundy accents ---
const CARD_L = SURF.light.card;
const lightCardRows = [];
function cardRow(label, fg, bg, min) {
  const r = ratio(fg, bg);
  const ok = r >= min;
  if (!ok) failed = true;
  lightCardRows.push({ element: label, fg, bg, [`vs(>=${min})`]: R(r), result: ok ? 'PASS' : 'FAIL' });
}
cardRow('ink on card',            '#2B2C1A', CARD_L, AA_TEXT);
cardRow('mut on card',            hslHex(63, 26, 26), CARD_L, AA_TEXT);
cardRow('olv-t on card (secondary button text)', '#4B4D2C', CARD_L, AA_TEXT);
cardRow('line-ui on card (button/field outline)', '#8F8567', CARD_L, AA_NON);
cardRow('btn.p text on burgundy', '#F8F2E7', '#5C1A22', AA_TEXT);
cardRow('ok-fg on card',          '#26703F', CARD_L, AA_TEXT);
cardRow('err-fg on card',         '#A82B22', CARD_L, AA_TEXT);
cardRow('warn-fg on card',        '#775828', CARD_L, AA_TEXT);
cardRow('info-fg on card',        '#4F5D69', CARD_L, AA_TEXT);
cardRow('selected opt: ink on 6% ink tint',  '#2B2C1A', mixHex('#2B2C1A', CARD_L, 0.06), AA_TEXT);
cardRow('selected opt: mut on 6% ink tint',  hslHex(63, 26, 26), mixHex('#2B2C1A', CARD_L, 0.06), AA_TEXT);
cardRow('selected ring --acc on card (1.5px)', '#4B4D2C', CARD_L, AA_NON);
console.log('\nLight card surface (#FBF7EE) text, outline and ring pairs (WCAG 2.2)\n');
console.table(lightCardRows);


// --- FEAT-002: DARK wine surface tokens vs the dark card (--n2) card ---
// KEEP THESE HEXES IN SYNC WITH THE TWO DARK BLOCKS in index.html / gymapp.html.
const DARK_CARD = SURF.dark.card;   // dark card (--n2)
const darkWineRows = [];
function darkRow(label, fg, min) {
  const r = ratio(fg, DARK_CARD);
  const ok = r >= min;
  if (!ok) failed = true;
  darkWineRows.push({ element: label, fg, card: DARK_CARD, [`vs(>=${min})`]: R(r), result: ok ? 'PASS' : 'FAIL' });
}
darkRow('ink (onpd, >=10)', DARK_INK, 10);  // actual shipped dark --ink
darkRow('mut',        DARK_MUT, AA_TEXT);  // hsl(64 8% 68%)
darkRow('line-ui',    DARK_LINE, AA_NON);   // hsl(64 6% 52%)
darkRow('data-1',     '#F3EAD9', AA_NON);
darkRow('data-2',     '#9A9BA3', AA_NON);
darkRow('data-3',     '#7E815F', AA_NON);
darkRow('pri-d accent (small mark)', '#A8404F', 2.5);
// dark .btn.p is a CREAM fill with WINE text, so measure wine text vs the cream
// fill (#F3EAD9), NOT vs the card. Pushed through wineRow-style inline check.
{
  const r = ratio('#5C1A22', '#F3EAD9');
  const ok = r >= AA_TEXT;
  if (!ok) failed = true;
  darkWineRows.push({ element: 'btn.p text', fg: '#5C1A22', card: '#F3EAD9', 'vs(>=4.5)': R(r), result: ok ? 'PASS' : 'FAIL' });
}
// enforce the 17% dark-card luminosity ceiling: a lighter card pushes --data-1
// (#BF4A5B) below the 3:1 non-text gate (at ~20% L it is ~2.88:1).
const cardL = lum(DARK_CARD);
const CEIL = 0.17;
const ceilOk = cardL <= CEIL;
if (!ceilOk) failed = true;
darkWineRows.push({
  element: 'card L<=17%',
  fg: DARK_CARD,
  card: DARK_CARD,
  'vs(>=3)': R(cardL * 100),
  result: ceilOk ? 'PASS' : 'FAIL',
});
console.log('\nDark wine surface tokens vs dark card (--n2) card (WCAG 2.2; card luminosity ceiling 17%)\n');
console.table(darkWineRows);

// --- A5: Today calorie ring on the olive hero: arc (--onpri) and track (onpri 24% over olive) vs olive ---
const ringRows = [];
function ringRow(label, fg, bg, min) {
  const r = ratio(fg, bg);
  const ok = r >= min;
  if (!ok) failed = true;
  ringRows.push({ element: label, fg, bg, [`vs(>=${min})`]: R(r), result: ok ? 'PASS' : 'FAIL' });
}
const OLV_L = '#4B4D2C';
ringRow('ring arc (onpri) vs olive hero, light', '#F8F2E7', OLV_L, AA_NON);
ringRow('ring arc (onpri) vs olive hero, dark',  '#F3EAD9', hslHex(64, 18, 20), AA_NON);
// the track is decorative (the arc and the figure carry the value): it only has to read as a quieter step than the arc
ringRow('ring track (24% onpri) vs olive hero, light', mixHex('#F8F2E7', OLV_L, 0.24), OLV_L, 1.2);
ringRow('ring track (24% onpri) vs olive hero, dark',  mixHex('#F3EAD9', hslHex(64, 18, 20), 0.24), hslHex(64, 18, 20), 1.2);
console.log('\nCalorie ring arc and track vs olive hero (WCAG 2.2 1.4.11)\n');
console.table(ringRows);

// --- unslop base pass: global focus ring, muted text, flat olive hero, active subtab ---
function hslHex(h, s, l) {
  s /= 100; l /= 100;
  const k = (n) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return '#' + [f(0), f(8), f(4)].map((v) => Math.round(v * 255).toString(16).padStart(2, '0')).join('');
}
const baseRows = [];
function baseRow(label, fg, bg, min) {
  const r = ratio(fg, bg);
  const ok = r >= min;
  if (!ok) failed = true;
  baseRows.push({ element: label, fg, bg, [`vs(>=${min})`]: R(r), result: ok ? 'PASS' : 'FAIL' });
}
const MUT_LIGHT = hslHex(63, 26, 26);   // --mut light: hsl(63 26% 26%)
// --olv-t is the global :focus-visible outline (2px, 1.4.11 needs >=3:1) and the h1/h2 colour
baseRow('olv-t on bg light',   '#4B4D2C', SURF.light.bg,   AA_TEXT);
baseRow('olv-t on card light', '#4B4D2C', SURF.light.card, AA_TEXT);
baseRow('olv-t on bg dark',    '#A6A684', SURF.dark.bg,    AA_TEXT);
baseRow('olv-t on card dark',  '#A6A684', SURF.dark.card,  AA_TEXT);
baseRow('mut on card light',   MUT_LIGHT, SURF.light.card, AA_TEXT);
baseRow('mut on bg light',     MUT_LIGHT, SURF.light.bg,   AA_TEXT);
// .hero/.phero/.rt are now a flat --olv-s (light #4B4D2C) with cream text
baseRow('cream on olive hero light', '#F3EAD9', '#4B4D2C', AA_TEXT);
baseRow('cream on olive hero dark',  '#F3EAD9', hslHex(64, 18, 20), AA_TEXT);
// active .stb: light = --onpri on --pri; dark = wine text on cream fill
baseRow('stb.on light',        '#F8F2E7', '#5C1A22', AA_TEXT);
baseRow('stb.on dark',         '#5C1A22', '#F3EAD9', AA_TEXT);
// unslop Alimentos pass: "ate it" rows, active ate button, unsaved-changes and over-limit text
baseRow('li.ate ink on 14% olv-t tint, light', '#2B2C1A', mixHex('#4B4D2C', SURF.light.card, 0.14), AA_TEXT);
baseRow('li.ate mut on 14% olv-t tint, light', MUT_LIGHT, mixHex('#4B4D2C', SURF.light.card, 0.14), AA_TEXT);
baseRow('li.ate ink on 14% olv-t tint, dark',  DARK_INK, mixHex('#A6A684', SURF.dark.card, 0.14), AA_TEXT);
baseRow('li.ate mut on 14% olv-t tint, dark',  DARK_MUT, mixHex('#A6A684', SURF.dark.card, 0.14), AA_TEXT);
// forma-v146 unified done state (--done-bg 14% / --done-line 40% of --olv-t over --card; .glx.done, .li.ate, .card.goal-done):
// ink and muted text >= 4.5, the olive check >= 3 on every surface; the 40% 1px line is decorative (the fill and the check carry the state), floor 1.5 (light card, dark card, wine card).
for (const [nm, olv, card, ink, mut] of [['light', '#4B4D2C', SURF.light.card, '#2B2C1A', MUT_LIGHT], ['dark', '#A6A684', SURF.dark.card, DARK_INK, DARK_MUT]]) {
  const dbg = mixHex(olv, card, 0.14), line = mixHex(olv, dbg, 0.40);
  baseRow(`done-bg ink (${nm})`, ink, dbg, AA_TEXT);
  baseRow(`done-bg muted (${nm})`, mut, dbg, AA_TEXT);
  baseRow(`done check olive on done-bg (${nm})`, olv, dbg, AA_NON);
  baseRow(`done-line on done-bg, decorative (${nm})`, line, dbg, 1.5);
}
// forma-v161 full-screen rest timer (.rtm paints on --bg): mut labels (DESCANSO, SIGUE) and ink time >= 4.5, the olive arc and the ink end dot >= 3, the up-next card text on --card
baseRow('rest label mut on bg dark',      DARK_MUT, SURF.dark.bg, AA_TEXT);
baseRow('rest time ink on bg light',      '#2B2C1A', SURF.light.bg, AA_TEXT);
baseRow('rest time ink on bg dark',       DARK_INK, SURF.dark.bg, AA_TEXT);
baseRow('rest arc olv-t on bg light',     '#4B4D2C', SURF.light.bg, AA_NON);
baseRow('rest arc olv-t on bg dark',      '#A6A684', SURF.dark.bg, AA_NON);
baseRow('rest end dot ink on bg dark',    DARK_INK, SURF.dark.bg, AA_NON);
baseRow('rest up next mut on card light', MUT_LIGHT, SURF.light.card, AA_TEXT);
baseRow('rest up next mut on card dark',  DARK_MUT, SURF.dark.card, AA_TEXT);
baseRow('ate-on card text on olv-t fill, light', SURF.light.card, '#4B4D2C', AA_TEXT);
baseRow('ate-on card text on olv-t fill, dark',  SURF.dark.card, '#A6A684', AA_TEXT);
baseRow('cap.dirty warn-fg on card light', '#775828', SURF.light.card, AA_TEXT);
baseRow('cap.dirty warn-fg on card dark',  '#CEA666', SURF.dark.card, AA_TEXT);
// Planner 6b: own checkbox in .pl. Border is --line-ui over --card, the checked fill is --olv-t
// with a tick in the card colour (light: wine card remaps olv-t to cream, tick #5C1A22).
baseRow('pl checkbox border on card dark',  DARK_LINE, SURF.dark.card, AA_NON);
baseRow('pl checkbox tick on olv-t fill, dark',      SURF.dark.card, '#A6A684', AA_TEXT);
baseRow('pl checked fill on card dark',     '#A6A684', SURF.dark.card, AA_NON);
// routine "now" line uses --err-fg with --card text
baseRow('now label on card dark',  SURF.dark.card, '#EB8C7E', AA_TEXT);
// unslop Perfil: Backup-due dot (.ndot, var(--err) #B3261E) with a 1.5px cream ring. The dot sits on the wine active tab
// (light), the cream card nav (light) and the olive nav / cream active tab (dark), so the ring is the contrast anchor.
const ERR = '#B3261E', RING = '#F3EAD9', DARK_NAV = hslHex(64, 18, 20);
baseRow('ndot vs its cream ring',            ERR,  RING, AA_NON);
baseRow('ndot ring vs dark olive nav',       RING, DARK_NAV, AA_NON);
baseRow('ndot vs light nav card (no ring)',  ERR,  SURF.light.card, AA_NON);
// Perfil Backup card actions on the wine card: Undo uses --mut, Reset uses --warn-fg (#CBA362 inside .card)
baseRow('pf-reset warn-fg on card dark',     '#CEA666', SURF.dark.card, AA_TEXT);
// Reset-all-data dialog (#rsdl): the Erase everything button (.rs-go) uses --warn-fg for text and border on the same card surfaces
baseRow('rs-go warn-fg on card dark',        '#CEA666', SURF.dark.card, AA_TEXT);
// unslop Onboarding (forma-v144): .ob .opt.on = 8% --pri over --card, ink title, mut description, olive check,
// --pri border over --bg, olive progress fill over the --line track. Light --pri #5C1A22, dark --pri #A8404F.
const OB = {
  light: { pri: '#5C1A22', ink: '#2B2C1A', mut: hslHex(63, 26, 26), olv: '#4B4D2C', line: '#D6CDB6' },
  dark:  { pri: '#A8404F', ink: DARK_INK, mut: DARK_MUT, olv: '#A6A684', line: hslHex(64, 6, 15) },
};
for (const sch of ['light', 'dark']) {
  const o = OB[sch], tint = mixHex(o.pri, SURF[sch].card, 0.08);
  baseRow(`ob opt.on title ink on tint (${sch})`,   o.ink, tint, AA_TEXT);
  baseRow(`ob opt.on description mut on tint (${sch})`, o.mut, tint, AA_TEXT);
  baseRow(`ob opt.on check olive on tint (${sch})`, o.olv, tint, AA_NON);
  baseRow(`ob opt.on border vs page bg (${sch})`,   o.pri, SURF[sch].bg, AA_NON);
  baseRow(`ob progress fill vs track (${sch})`,     o.olv, o.line, AA_NON);
  // tanda 7 (forma-v185): Building your plan rows. Pending rows are fully opaque --mut label and value on --card; the hollow --mut ring is a non-text cue.
  baseRow(`ob pending row label and value mut on card (${sch})`, o.mut, SURF[sch].card, AA_TEXT);
  baseRow(`ob pending row hollow ring mut on card (${sch})`, o.mut, SURF[sch].card, AA_NON);
  baseRow(`ob done row ink on card (${sch})`, o.ink, SURF[sch].card, AA_TEXT);
}
// forma-v162 portion screen (.por paints on --bg, tokens only): big kcal number (ink) and labels (mut) >= 4.5, the ruler needle (olv-t), ticks (mut) and the bubble fill (--pri) >= 3,
// macro and Today bars sit on --card with the track drawn as a 1px --line-ui outline: fills (data-1/2/3, warn-fg) and the outline >= 3 against --card, card text >= 4.5, the over-goal text on its warn tint >= 4.5.
// The soft preview segment is data-1 at 50% over --card: decorative (the kcal text and the over-goal note carry the same information), floor 1.5 as for the done line.
{
  const PL = { light: { ink: '#2B2C1A', mut: MUT_LIGHT, olv: '#4B4D2C', lineUi: '#8F8567', pri: '#5C1A22', d1: '#5C1A22', d2: '#7A8FB5', d3: '#6F7340', warn: '#775828' },
               dark:  { ink: DARK_INK, mut: DARK_MUT, olv: '#A6A684', lineUi: DARK_LINE, pri: '#A8404F', d1: '#F3EAD9', d2: '#9A9BA3', d3: '#7E815F', warn: '#CEA666' } };
  for (const sch of ['light', 'dark']) {
    const o = PL[sch], bg = SURF[sch].bg, card = SURF[sch].card, warnTint = mixHex(sch === 'light' ? '#A66F10' : '#E0B45A', card, 0.12);
    baseRow(`portion kcal number ink on bg (${sch})`, o.ink, bg, AA_TEXT);
    baseRow(`portion labels mut on bg (${sch})`, o.mut, bg, AA_TEXT);
    baseRow(`portion needle olv-t on bg (${sch})`, o.olv, bg, AA_NON);
    baseRow(`portion ticks mut on bg (${sch})`, o.mut, bg, AA_NON);
    baseRow(`portion bubble fill pri on bg (${sch})`, o.pri, bg, AA_NON);
    baseRow(`portion card ink on card (${sch})`, o.ink, card, AA_TEXT);
    baseRow(`portion card mut on card (${sch})`, o.mut, card, AA_TEXT);
    baseRow(`portion bar outline line-ui on card (${sch})`, o.lineUi, card, AA_NON);
    baseRow(`portion protein bar data-1 on card (${sch})`, o.d1, card, AA_NON);
    baseRow(`portion carbs bar data-2 on card (${sch})`, o.d2, card, AA_NON);
    baseRow(`portion fat bar data-3 on card (${sch})`, o.d3, card, AA_NON);
    baseRow(`portion over-goal bar warn-fg on card (${sch})`, o.warn, card, AA_NON);
    baseRow(`portion over-goal text warn-fg on tint (${sch})`, o.warn, warnTint, AA_TEXT);
    baseRow(`portion soft segment data-1 50% on card, decorative (${sch})`, mixHex(o.d1, card, 0.5), card, 1.5);
  }
}
console.log('\nUnslop base pass: focus ring, muted text, olive hero, active subtab (WCAG 2.2)\n');
// tanda 6a (forma-v178) A38: goal pill text on its olive-tinted fill, and the Fat macro segment against its neighbour (carbs) and the card
baseRow('goal pill text (onpri) on olive-tinted pill light', '#F8F2E7', mixHex('#F8F2E7', '#4B4D2C', 0.12), AA_TEXT);
baseRow('goal pill text (onpri) on olive-tinted pill dark',  '#F3EAD9', mixHex('#F3EAD9', hslHex(64, 18, 20), 0.12), AA_TEXT);
baseRow('fat segment vs carbs segment light', '#3A3C1E', '#7A8FB5', AA_NON);
baseRow('fat segment vs card light',          '#3A3C1E', SURF.light.card, AA_NON);
baseRow('fat segment vs carbs segment dark',  '#787B5A', '#D9DAE0', AA_NON);
baseRow('fat segment vs card dark',           '#787B5A', SURF.dark.card, AA_NON);
// P14 (forma-v183): placeholder text (input/textarea ::placeholder = --mut, opacity 1) vs every field background, light and dark
{
  const fieldBgs = {
    light: { 'bg field (base input)': SURF.light.bg, 'card field (65% bg over card)': mixHex(SURF.light.bg, SURF.light.card, 0.65), 'card': SURF.light.card },
    dark:  { 'bg field (base input)': SURF.dark.bg,  'card field (65% bg over card)': mixHex(SURF.dark.bg, SURF.dark.card, 0.65),  'card': SURF.dark.card },
  };
  const phMut = { light: hslHex(63, 26, 26), dark: DARK_MUT };
  for (const sch of ['light', 'dark']) for (const [k, bg] of Object.entries(fieldBgs[sch])) baseRow(`placeholder (mut) on ${k} (${sch})`, phMut[sch], bg, AA_TEXT);
}
console.table(baseRows);

// --- forma-v186: dark checked states (checkbox fill and tick, switch track and thumb) vs the dark card ---
{
  const rowsC = [];
  const c = (label, fg, bg, min) => { const r = ratio(fg, bg); const ok = r >= min; if (!ok) failed = true; rowsC.push({ element: label, fg, bg, [`vs(>=${min})`]: R(r), result: ok ? 'PASS' : 'FAIL' }); };
  const K = SURF.dark.card;
  c('checkbox unchecked outline (--line-ui) vs card', DARK_LINE, K, AA_NON);
  c('checkbox checked fill (--onpd) vs card', DARK_INK, K, AA_NON);
  c('checkbox checked tick (#2F181B) vs fill (--onpd)', '#2F181B', DARK_INK, AA_NON);
  c('native checkbox accent (--onpd) vs card', DARK_INK, K, AA_NON);
  c('switch off track (--line-ui) vs card', DARK_LINE, K, AA_NON);
  c('switch on track (--acc-d) vs card', '#7E815F', K, AA_NON);
  c('switch on thumb (card) vs track (--acc-d)', K, '#7E815F', AA_NON);
  console.log('\nDark checked-state controls (WCAG 2.2 1.4.11)\n');
  console.table(rowsC);
}

// --- forma-v195: disclosure title (.wd summary) and its chevron on the surface behind it ---
{
  const rowsW = [];
  const w = (label, fg, bg, min) => { const r = ratio(fg, bg); const ok = r >= min; if (!ok) failed = true; rowsW.push({ element: label, fg, bg, [`vs(>=${min})`]: R(r), result: ok ? 'PASS' : 'FAIL' }); };
  const OLV_L = '#4B4D2C', OLV_D = hslHex(64, 18, 20), ONP_L = '#F8F2E7', ONP_D = '#F3EAD9', OLT_D = '#A6A684';
  w('olive calorie card: summary + chevron (--onpri) vs olive (light)', ONP_L, OLV_L, AA_TEXT);
  w('olive calorie card: summary + chevron (--onpri) vs olive (dark)', ONP_D, OLV_D, AA_TEXT);
  w('olive calorie card: focus ring (--onpri) vs olive (light)', ONP_L, OLV_L, AA_NON);
  w('olive calorie card: focus ring (--onpri) vs olive (dark)', ONP_D, OLV_D, AA_NON);
  w('plain card: summary + chevron (--olv-t) vs card (light)', OLV_L, SURF.light.card, AA_TEXT);
  w('plain card: summary + chevron (--olv-t) vs card (dark)', OLT_D, SURF.dark.card, AA_TEXT);
  w('warn note: summary + chevron (--olv-t) vs 12% warn over card (light)', OLV_L, mixHex('#A66F10', SURF.light.card, 0.12), AA_TEXT);
  w('warn note: summary + chevron (--olv-t) vs 12% warn over card (dark)', OLT_D, mixHex('#E0B45A', SURF.dark.card, 0.12), AA_TEXT);
  console.log('\nDisclosure titles (.wd summary), WCAG 1.4.3 / 1.4.11\n');
  console.table(rowsW);
}

// --- forma-v195 (bottom sheet group 1): the sheet surface is --elev (= --card in light, --n3 in dark) over a scrim of rgba(20,15,12,.5) on the page background ---
// KEEP IN SYNC WITH the .shs / .shx / .shf / .shg / .btn.shd rules in index.html (bottom sheet component) and the dark blocks (--elevd).
{
  const rowsS = [];
  const s = (label, fg, bg, min) => { const r = ratio(fg, bg); const ok = r >= min; if (!ok) failed = true; rowsS.push({ element: label, fg, bg, [`vs(>=${min})`]: R(r), result: ok ? 'PASS' : 'FAIL' }); };
  const SCRIM = '#140F0C';   // rgb(20 15 12) at 50%
  const SH = { light: SURF.light.card, dark: hslHex(64, 6, 15) };         // --elev
  const PG = { light: SURF.light.bg, dark: SURF.dark.bg };                // page behind the scrim (--bg)
  const INK = { light: '#2B2C1A', dark: DARK_INK }, MUT = { light: hslHex(63, 26, 26), dark: DARK_MUT };
  const LINE_UI = { light: '#8F8567', dark: DARK_LINE }, OLV_T = { light: '#4B4D2C', dark: '#A6A684' }, WARN = { light: '#775828', dark: '#CEA666' };
  for (const sch of ['light', 'dark']) {
    const K = SH[sch], dim = mixHex(SCRIM, PG[sch], 0.5);
    s(`sheet title and body (--ink) on the sheet (${sch})`, INK[sch], K, AA_TEXT);
    s(`sheet muted text (--mut) on the sheet (${sch})`, MUT[sch], K, AA_TEXT);
    s(`drag handle (--line-ui) on the sheet (${sch})`, LINE_UI[sch], K, AA_NON);
    // the light edge is carried by the surface step below (the hairline is decorative there); in dark the hairline is what separates the sheet from the dimmed page
    if (sch === 'dark') s(`sheet hairline edge (--line-ui) on the dimmed page (${sch})`, LINE_UI[sch], dim, AA_NON);
    s(`sheet vs the dimmed page behind the backdrop, surface step (${sch})`, K, dim, sch === 'light' ? AA_NON : 1.2);
    s(`close and back button glyph (--ink) on its --bg fill (${sch})`, INK[sch], PG[sch], AA_TEXT);
    s(`close and back button fill (--bg) on the sheet, surface step (${sch})`, PG[sch], K, 1.1);
    s(`secondary footer button text (--olv-t) on the sheet (${sch})`, OLV_T[sch], K, AA_TEXT);
    s(`danger button text and border (--warn-fg) on the sheet (${sch})`, WARN[sch], K, AA_TEXT);
  }
  s('primary footer button: text (--onpri) on burgundy (light)', '#F8F2E7', '#5C1A22', AA_TEXT);
  s('primary footer button: wine text on cream fill (dark)', '#5C1A22', '#F3EAD9', AA_TEXT);
  s('primary footer button (cream fill) on the dark sheet, boundary', '#F3EAD9', SH.dark, AA_NON);
  s('primary footer button (burgundy fill) on the light sheet, boundary', '#5C1A22', SH.light, AA_NON);
  console.log('\nBottom sheet surfaces: title, body, handle, backdrop, close button, footer and danger buttons (WCAG 2.2)\n');
  console.table(rowsS);
}

// --- forma-v196 (bottom sheet group 2): Weight form, Measurements wizard, Undo history and the compact prompts add these pairs on the sheet surface ---
// KEEP IN SYNC WITH .note.err (--err-fg on 12% --err over --card), the invalid field outline (--err), #shm .mwb .mwpb (--olv-t bar on --line), #shm .mwb .btn.t.mwq (--mut), .udl-t (--mut, 12px).
{
  const rowsG = [];
  const g = (label, fg, bg, min) => { const r = ratio(fg, bg); const ok = r >= min; if (!ok) failed = true; rowsG.push({ element: label, fg, bg, [`vs(>=${min})`]: R(r), result: ok ? 'PASS' : 'FAIL' }); };
  const SH = { light: SURF.light.card, dark: hslHex(64, 6, 15) };         // --elev
  const MUT = { light: hslHex(63, 26, 26), dark: DARK_MUT }, ERRFG = { light: '#A82B22', dark: '#EB8C7E' }, OLV_T = { light: '#4B4D2C', dark: '#A6A684' };
  const LINE = { light: OB.light.line, dark: OB.dark.line };
  for (const sch of ['light', 'dark']) {
    const K = SH[sch], tint = mixHex(sch === 'light' ? ERR : '#EB8C7E', SURF[sch].card, 0.12);
    g(`field error text (--err-fg) on the 12% --err note over the card (${sch})`, ERRFG[sch], tint, AA_TEXT);
    g(`field error text (--err-fg) on the sheet (${sch})`, ERRFG[sch], K, AA_TEXT);
    g(`invalid field outline (--err) on the sheet (${sch})`, sch === 'light' ? ERR : '#EB8C7E', K, AA_NON);
    g(`wizard Cancel and step counter (--mut) on the sheet (${sch})`, MUT[sch], K, AA_TEXT);
    g(`Undo history time (--mut, 12px) on the sheet (${sch})`, MUT[sch], K, AA_TEXT);
    g(`wizard progress bar (--olv-t) on its --line track (${sch})`, OLV_T[sch], LINE[sch], 1.5);
    g(`tip text and hint (--mut) on the sheet (${sch})`, MUT[sch], K, AA_TEXT);
    g(`compact prompt secondary action (--olv-t) on the compact sheet (${sch})`, OLV_T[sch], K, AA_TEXT);
  }
  console.log('\nBottom sheet group 2: Weight form errors, wizard, Undo history and compact prompts (WCAG 2.2)\n');
  console.table(rowsG);
}

// --- forma-v196 (bottom sheet group 2, part B): Logged meals, Skip calories, Naps, the supplement editor and the Night sleep / Supplements views draw their old popup content on the sheet surface ---
// KEEP IN SYNC WITH #shm .li/.mut (--ink, --mut), li.ate (14% --olv-t tint), .sov-s>h4 (--olv-t), button.chip (--ink on --line in the dark sheet, --line in the light one), .supib.on (--onpri on --pri, covered by the accent pairs above).
{
  const rowsP = [];
  const g = (label, fg, bg, min) => { const r = ratio(fg, bg); const ok = r >= min; if (!ok) failed = true; rowsP.push({ element: label, fg, bg, [`vs(>=${min})`]: R(r), result: ok ? 'PASS' : 'FAIL' }); };
  const SH = { light: SURF.light.card, dark: hslHex(64, 6, 15) };         // --elev
  const INK = { light: '#2B2C1A', dark: DARK_INK }, MUT = { light: hslHex(63, 26, 26), dark: DARK_MUT }, OLV_T = { light: '#4B4D2C', dark: '#A6A684' };
  const LINE = { light: OB.light.line, dark: OB.dark.line };
  for (const sch of ['light', 'dark']) {
    const K = SH[sch];
    g(`logged meal name and amount (--ink) on the sheet (${sch})`, INK[sch], K, AA_TEXT);
    g(`logged meal macros and counts (--mut) on the sheet (${sch})`, MUT[sch], K, AA_TEXT);
    g(`"Ate it" row (--ink) on the 14% --olv-t tint over the sheet (${sch})`, INK[sch], mixHex(OLV_T[sch], K, 0.14), AA_TEXT);
    g(`section heading Last 7 days / Log sleep (--olv-t) on the sheet (${sch})`, OLV_T[sch], K, AA_TEXT);
    g(`calorie target chip (--ink) on its --line fill (${sch})`, INK[sch], LINE[sch], AA_TEXT);
    g(`skip calories caption (--mut) on the sheet (${sch})`, MUT[sch], K, AA_TEXT);
    g(`supplement name and dose (--ink) on the sheet (${sch})`, INK[sch], K, AA_TEXT);
    g(`supplement icon button outline (--olv-t) on the sheet (${sch})`, OLV_T[sch], K, AA_NON);
  }
  console.log('\nBottom sheet group 2 part B: Logged meals, Skip calories, Naps, supplement editor, Night sleep (WCAG 2.2)\n');
  console.table(rowsP);
}

// --- forma-v198 (bottom sheet group 3): the Finance panels (account, transaction, schedule, debt, rule, categories, import) draw their old modal content on the sheet surface ---
// KEEP IN SYNC WITH the finance text tokens used inside #shm[data-p^="fn"]: --ok-fg (inflow amounts, "Remaining to assign" when 0), --warn-fg (remaining amount, reconcile difference, warnings, danger buttons),
// --err-fg (.note.err), --mut (.cap, .mut helper text), the 1px --div row dividers (decorative) and the switch track (--line-ui off, accent on).
{
  const rowsF = [];
  const f = (label, fg, bg, min) => { const r = ratio(fg, bg); const ok = r >= min; if (!ok) failed = true; rowsF.push({ element: label, fg, bg, [`vs(>=${min})`]: R(r), result: ok ? 'PASS' : 'FAIL' }); };
  const SH = { light: SURF.light.card, dark: hslHex(64, 6, 15) };         // --elev
  const MUT = { light: hslHex(63, 26, 26), dark: DARK_MUT }, INK = { light: '#2B2C1A', dark: DARK_INK };
  const OKFG = { light: '#26703F', dark: '#72CC8D' }, WARNFG = { light: '#775828', dark: '#CEA666' }, ERRFG = { light: '#A82B22', dark: '#EB8C7E' }, LINE_UI = { light: '#8F8567', dark: DARK_LINE };
  for (const sch of ['light', 'dark']) {
    const K = SH[sch];
    f(`inflow amount and Remaining 0 (--ok-fg) on the sheet (${sch})`, OKFG[sch], K, AA_TEXT);
    f(`remaining amount, reconcile difference, warnings (--warn-fg) on the sheet (${sch})`, WARNFG[sch], K, AA_TEXT);
    f(`warning note text (--warn-fg) on the 12% --warn note over the sheet (${sch})`, WARNFG[sch], mixHex(sch === 'light' ? '#A66F10' : '#E0B45A', K, 0.12), AA_TEXT);
    f(`error note text (--err-fg) on the 12% --err note over the sheet (${sch})`, ERRFG[sch], mixHex(sch === 'light' ? ERR : '#EB8C7E', K, 0.12), AA_TEXT);
    f(`account, transaction and rule form labels and amount inputs (--ink) on the sheet (${sch})`, INK[sch], K, AA_TEXT);
    f(`field captions .cap and .mut (--mut) on the sheet (${sch})`, MUT[sch], K, AA_TEXT);
    f(`switch track off (--line-ui) on the sheet, boundary (${sch})`, LINE_UI[sch], K, AA_NON);
  }
  console.log('\nBottom sheet group 3: Finance panels on the sheet surface (WCAG 2.2)\n');
  console.table(rowsF);
}

// --- forma-v205: semantic status tokens (--st-*, --sc-1..5). KEEP IN SYNC with the three theme blocks in index.html.
// Fill/border (graphic) >= 3:1 against card, bg and the sheet (--elev: light = card, dark = --n3 15%); text (--st-X-fg)
// >= 4.5:1 against its own 16% tint over card and over the sheet. --st-none (--line, absence of data, always paired with a
// visible label) is exempt from 3:1; its label (--mut) is checked as text.
{
  const rowsS = [];
  const ST = {
    light: { ok: ['#2C7A44', '#26703F'], warn: ['#A66F10', '#775828'], bad: ['#B3261E', '#A82B22'], pend: ['#8A8062', MUT_LIGHT] },
    dark:  { ok: ['#72CC8D', '#72CC8D'], warn: ['#E0B45A', '#CEA666'], bad: ['#EB8C7E', '#EB8C7E'], pend: ['#9A9A8A', DARK_MUT] },
  };
  const SC = { light: ['#B3261E', '#A66F10', '#8A8062', '#6A8A2E', '#2C7A44'], dark: ['#EB8C7E', '#E0B45A', '#9A9A8A', '#B5D68A', '#72CC8D'] };
  const g = (label, fg, bg, min) => { const r = ratio(fg, bg); const ok = r >= min; if (!ok) failed = true; rowsS.push({ element: label, fg, bg, [`vs(>=${min})`]: R(r), result: ok ? 'PASS' : 'FAIL' }); };
  for (const sch of ['light', 'dark']) {
    const surf = { card: SURF[sch].card, bg: SURF[sch].bg, sheet: sch === 'light' ? SURF.light.card : hslHex(64, 6, 15) };
    for (const [k, [fill, fg]] of Object.entries(ST[sch])) {
      for (const [sn, sv] of Object.entries(surf)) g(`--st-${k} on ${sn} (${sch})`, fill, sv, AA_NON);
      for (const sn of ['card', 'sheet']) g(`--st-${k}-fg on its 16% tint over ${sn} (${sch})`, fg, mixHex(fill, surf[sn], 0.16), AA_TEXT);
    }
    SC[sch].forEach((hx, i) => { for (const [sn, sv] of Object.entries(surf)) g(`--sc-${i + 1} on ${sn} (${sch})`, hx, sv, AA_NON); });
    g(`--st-none label (--mut) on card (${sch})`, sch === 'light' ? MUT_LIGHT : DARK_MUT, surf.card, AA_TEXT);
  }
  console.log('\nforma-v205 status tokens (--st-*, --sc-1..5)\n');
  console.table(rowsS);
}

if (failed) {
  console.error('\nFAIL: one or more contrast checks did not meet the thresholds.');
  process.exit(1);
}
console.log('\nAll accent themes + light card and dark neutral-ramp surfaces PASS.');
