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
  // card = --cardd hsl(353 32% 14%) = #2F181B ; bg = --bgd hsl(353 40% 10%) = #240F12.
  dark:  { card: '#2F181B', bg: '#240F12' },
};

// burgundy is the ONLY (and permanent) identity (no CSS override): these are
// today's values.
const THEMES = {
  burgundy: {
    light: { pri: '#5C1A22', onpri: '#F8F2E7', data1: '#5C1A22' },
    dark:  { pri: '#A8404F', onpri: '#F3EAD9', data1: '#BF4A5B' },
  },
};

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
  dark:  { 'data-2': '#8F9BB5', 'data-3': '#DCD5B8' },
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

// --- FEAT-002: LIGHT .wine card locals (cream-on-wine) vs the wine surface ---
// The .card.wine selector in index.html / gymapp.html redefines local tokens on a
// #5C1A22 surface. KEEP THESE HEXES IN SYNC WITH THE .card.wine CSS block.
const WINE_LIGHT = '#5C1A22';
const wineLightRows = [];
function wineRow(label, fg, bg, min) {
  const r = ratio(fg, bg);
  const ok = r >= min;
  if (!ok) failed = true;
  wineLightRows.push({ element: label, fg, bg, [`vs(>=${min})`]: R(r), result: ok ? 'PASS' : 'FAIL' });
}
wineRow('ink',        '#F3EAD9', WINE_LIGHT, AA_TEXT);
wineRow('mut',        '#E3D6C2', WINE_LIGHT, AA_TEXT);
wineRow('border',     '#B88A92', WINE_LIGHT, AA_NON);
wineRow('data-1',     '#F3EAD9', WINE_LIGHT, AA_NON);
wineRow('data-2',     '#A8AE78', WINE_LIGHT, AA_NON);
// olv-t is the olive accent that .big KPI numbers, .hst chip text, .crd .cur span
// and the Water gauge number/arc-start all paint themselves with. The .card.wine
// block repoints it to cream #F3EAD9 so these focal elements stay legible on wine.
wineRow('olv-t',      '#F3EAD9', WINE_LIGHT, AA_TEXT);
// .hst status chip: .card.wine also repoints --card to wine #5C1A22, so the chip
// tint background is color-mix(olv-t 16%, card) = #743B3F; its cream text must clear
// 4.5:1 against that actual painted background.
wineRow('hst chip',   '#F3EAD9', '#743B3F', AA_TEXT);
// .note.info heading: the local wine --card re-tints the note background to
// color-mix(in srgb, var(--info) 12%, #5C1A22) = #5F2730 (--info is #748796). The
// .card.wine block repoints --info-fg to cream #F3EAD9 so the Weekly plan spill
// ("Could not fit this week") heading clears 4.5:1 on that wine-tinted ground.
wineRow('info-fg',    '#F3EAD9', '#5F2730', AA_TEXT);
wineRow('ok-fg',      '#72CC8D', WINE_LIGHT, AA_TEXT);
wineRow('err-fg',     '#EB8C7E', WINE_LIGHT, AA_TEXT);
wineRow('warn-fg',    '#CBA362', WINE_LIGHT, AA_TEXT);
// inverted primary button: wine text on cream fill
wineRow('btn.p text', '#5C1A22', '#F3EAD9', AA_TEXT);
// FEAT-002 review fix: the Trends stat tiles (.tile) now take the same wine surface in
// LIGHT mode. Their number (.tile b), label (.tile span), the ::before accent bar and
// the tile border all paint directly on the #5C1A22 tile surface, so validate each pair.
wineRow('tile num',   '#F3EAD9', WINE_LIGHT, AA_TEXT);  // .tile b cream number
wineRow('tile label', '#E3D6C2', WINE_LIGHT, AA_TEXT);  // .tile span cream-muted label
// (the .tile::before accent stripe was removed in the unslop base pass)
wineRow('tile border','#B88A92', WINE_LIGHT, AA_NON);   // .tile border
console.log('\nLight .wine card locals vs #5C1A22 surface (WCAG 2.2)\n');
console.table(wineLightRows);

// --- FEAT-002: DARK wine surface tokens vs the #2F181B card ---
// KEEP THESE HEXES IN SYNC WITH THE TWO DARK BLOCKS in index.html / gymapp.html.
const DARK_CARD = SURF.dark.card;   // #2F181B
const darkWineRows = [];
function darkRow(label, fg, min) {
  const r = ratio(fg, DARK_CARD);
  const ok = r >= min;
  if (!ok) failed = true;
  darkWineRows.push({ element: label, fg, card: DARK_CARD, [`vs(>=${min})`]: R(r), result: ok ? 'PASS' : 'FAIL' });
}
darkRow('ink',        '#D2CBBC', AA_TEXT);  // actual shipped dark --ink
darkRow('mut',        '#B7A4A6', AA_TEXT);  // hsl(353 12% 68%)
darkRow('line-ui',    '#91787B', AA_NON);   // hsl(353 10% 52%)
darkRow('data-1',     '#BF4A5B', AA_NON);   // 3.43:1 at 14% L; FAILS if card lightened past ~17%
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
console.log('\nDark wine surface tokens vs #2F181B card (WCAG 2.2; card luminosity ceiling 17%)\n');
console.table(darkWineRows);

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
baseRow('cream text on wine card', '#F3EAD9', WINE_LIGHT, AA_TEXT);
// .hero/.phero/.rt are now a flat --olv-s (light #4B4D2C) with cream text
baseRow('cream on olive hero light', '#F3EAD9', '#4B4D2C', AA_TEXT);
baseRow('cream on olive hero dark',  '#F3EAD9', hslHex(64, 18, 20), AA_TEXT);
// active .stb: light = --onpri on --pri; dark = wine text on cream fill
baseRow('stb.on light',        '#F8F2E7', '#5C1A22', AA_TEXT);
baseRow('stb.on dark',         '#5C1A22', '#F3EAD9', AA_TEXT);
// unslop Alimentos pass: "ate it" rows, active ate button, unsaved-changes and over-limit text
const mixHex = (a, b, pct) => { const A = [1, 3, 5].map(i => parseInt(a.slice(i, i + 2), 16)), B = [1, 3, 5].map(i => parseInt(b.slice(i, i + 2), 16)); return '#' + A.map((v, i) => Math.round(v * pct + B[i] * (1 - pct)).toString(16).padStart(2, '0')).join(''); };
baseRow('li.ate ink on 14% olv-t tint, light', '#2B2C1A', mixHex('#4B4D2C', SURF.light.card, 0.14), AA_TEXT);
baseRow('li.ate mut on 14% olv-t tint, light', MUT_LIGHT, mixHex('#4B4D2C', SURF.light.card, 0.14), AA_TEXT);
baseRow('li.ate ink on 14% olv-t tint, dark',  '#D2CBBC', mixHex('#A6A684', SURF.dark.card, 0.14), AA_TEXT);
baseRow('li.ate mut on 14% olv-t tint, dark',  '#B7A4A6', mixHex('#A6A684', SURF.dark.card, 0.14), AA_TEXT);
baseRow('li.ate cream on 14% tint, wine card', '#F3EAD9', mixHex('#F3EAD9', WINE_LIGHT, 0.14), AA_TEXT);
// forma-v146 unified done state (--done-bg 14% / --done-line 40% of --olv-t over --card; .glx.done, .li.ate, .card.goal-done):
// ink and muted text >= 4.5, the olive check >= 3 on every surface; the 40% 1px line is decorative (the fill and the check carry the state), floor 1.5 (light card, dark card, wine card).
for (const [nm, olv, card, ink, mut] of [['light', '#4B4D2C', SURF.light.card, '#2B2C1A', MUT_LIGHT], ['dark', '#A6A684', SURF.dark.card, '#D2CBBC', '#B7A4A6'], ['wine card', '#F3EAD9', WINE_LIGHT, '#F3EAD9', '#E3D6C2']]) {
  const dbg = mixHex(olv, card, 0.14), line = mixHex(olv, dbg, 0.40);
  baseRow(`done-bg ink (${nm})`, ink, dbg, AA_TEXT);
  baseRow(`done-bg muted (${nm})`, mut, dbg, AA_TEXT);
  baseRow(`done check olive on done-bg (${nm})`, olv, dbg, AA_NON);
  baseRow(`done-line on done-bg, decorative (${nm})`, line, dbg, 1.5);
}
// forma-v161 full-screen rest timer (.rtm paints on --bg): mut labels (DESCANSO, SIGUE) and ink time >= 4.5, the olive arc and the ink end dot >= 3, the up-next card text on --card
baseRow('rest label mut on bg dark',      '#B7A4A6', SURF.dark.bg, AA_TEXT);
baseRow('rest time ink on bg light',      '#2B2C1A', SURF.light.bg, AA_TEXT);
baseRow('rest time ink on bg dark',       '#D2CBBC', SURF.dark.bg, AA_TEXT);
baseRow('rest arc olv-t on bg light',     '#4B4D2C', SURF.light.bg, AA_NON);
baseRow('rest arc olv-t on bg dark',      '#A6A684', SURF.dark.bg, AA_NON);
baseRow('rest end dot ink on bg dark',    '#D2CBBC', SURF.dark.bg, AA_NON);
baseRow('rest up next mut on card light', MUT_LIGHT, SURF.light.card, AA_TEXT);
baseRow('rest up next mut on card dark',  '#B7A4A6', SURF.dark.card, AA_TEXT);
baseRow('ate-on card text on olv-t fill, light', SURF.light.card, '#4B4D2C', AA_TEXT);
baseRow('ate-on card text on olv-t fill, dark',  SURF.dark.card, '#A6A684', AA_TEXT);
baseRow('ate-on wine text on cream fill, wine card', WINE_LIGHT, '#F3EAD9', AA_TEXT);
baseRow('cap.dirty warn-fg on card light', '#775828', SURF.light.card, AA_TEXT);
baseRow('cap.dirty warn-fg on card dark',  '#CBA362', SURF.dark.card, AA_TEXT);
// Planner 6b: own checkbox in .pl. Border is --line-ui over --card, the checked fill is --olv-t
// with a tick in the card colour (light: wine card remaps olv-t to cream, tick #5C1A22).
baseRow('pl checkbox border on wine card',  '#B88A92', WINE_LIGHT, AA_NON);
baseRow('pl checkbox border on card dark',  '#91787B', SURF.dark.card, AA_NON);
baseRow('pl checkbox tick on cream fill, wine card', WINE_LIGHT, '#F3EAD9', AA_TEXT);
baseRow('pl checkbox tick on olv-t fill, dark',      SURF.dark.card, '#A6A684', AA_TEXT);
baseRow('pl checked fill on wine card',     '#F3EAD9', WINE_LIGHT, AA_NON);
baseRow('pl checked fill on card dark',     '#A6A684', SURF.dark.card, AA_NON);
// routine "now" line uses --err-fg with --card text
baseRow('now label on wine card',  WINE_LIGHT, '#EB8C7E', AA_TEXT);
baseRow('now label on card dark',  SURF.dark.card, '#EB8C7E', AA_TEXT);
// unslop Perfil: Backup-due dot (.ndot, var(--err) #D9483A) with a 1.5px cream ring. The dot sits on the wine active tab
// (light), the cream card nav (light) and the olive nav / cream active tab (dark), so the ring is the contrast anchor.
const ERR = '#D9483A', RING = '#F3EAD9', DARK_NAV = hslHex(64, 18, 20);
baseRow('ndot vs its cream ring',            ERR,  RING, AA_NON);
baseRow('ndot ring vs wine active tab',      RING, '#5C1A22', AA_NON);
baseRow('ndot ring vs dark olive nav',       RING, DARK_NAV, AA_NON);
baseRow('ndot vs light nav card (no ring)',  ERR,  SURF.light.card, AA_NON);
// Perfil Backup card actions on the wine card: Undo uses --mut, Reset uses --warn-fg (#CBA362 inside .card)
baseRow('pf-undo mut on wine card',          '#E3D6C2', WINE_LIGHT, AA_TEXT);
baseRow('pf-reset warn-fg on wine card',     '#CBA362', WINE_LIGHT, AA_TEXT);
baseRow('pf-reset warn-fg on card dark',     '#CBA362', SURF.dark.card, AA_TEXT);
// Reset-all-data dialog (#rsdl): the Erase everything button (.rs-go) uses --warn-fg for text and border on the same card surfaces
baseRow('rs-go warn-fg on wine card',        '#CBA362', WINE_LIGHT, AA_TEXT);
baseRow('rs-go warn-fg on card dark',        '#CBA362', SURF.dark.card, AA_TEXT);
// unslop Onboarding (forma-v144): .ob .opt.on = 8% --pri over --card, ink title, mut description, olive check,
// --pri border over --bg, olive progress fill over the --line track. Light --pri #5C1A22, dark --pri #A8404F.
const OB = {
  light: { pri: '#5C1A22', ink: '#2B2C1A', mut: hslHex(63, 26, 26), olv: '#4B4D2C', line: '#D6CDB6' },
  dark:  { pri: '#A8404F', ink: '#D2CBBC', mut: hslHex(353, 12, 68), olv: '#A6A684', line: hslHex(64, 6, 15) },
};
for (const sch of ['light', 'dark']) {
  const o = OB[sch], tint = mixHex(o.pri, SURF[sch].card, 0.08);
  baseRow(`ob opt.on title ink on tint (${sch})`,   o.ink, tint, AA_TEXT);
  baseRow(`ob opt.on description mut on tint (${sch})`, o.mut, tint, AA_TEXT);
  baseRow(`ob opt.on check olive on tint (${sch})`, o.olv, tint, AA_NON);
  baseRow(`ob opt.on border vs page bg (${sch})`,   o.pri, SURF[sch].bg, AA_NON);
  baseRow(`ob progress fill vs track (${sch})`,     o.olv, o.line, AA_NON);
}
// forma-v162 portion screen (.por paints on --bg, tokens only): big kcal number (ink) and labels (mut) >= 4.5, the ruler needle (olv-t), ticks (mut) and the bubble fill (--pri) >= 3,
// macro and Today bars sit on --card with the track drawn as a 1px --line-ui outline: fills (data-1/2/3, warn-fg) and the outline >= 3 against --card, card text >= 4.5, the over-goal text on its warn tint >= 4.5.
// The soft preview segment is data-1 at 50% over --card: decorative (the kcal text and the over-goal note carry the same information), floor 1.5 as for the done line.
{
  const PL = { light: { ink: '#2B2C1A', mut: MUT_LIGHT, olv: '#4B4D2C', lineUi: '#8F8567', pri: '#5C1A22', d1: '#5C1A22', d2: '#7A8FB5', d3: '#6F7340', warn: '#775828' },
               dark:  { ink: '#D2CBBC', mut: '#B7A4A6', olv: '#A6A684', lineUi: '#91787B', pri: '#A8404F', d1: '#BF4A5B', d2: '#8F9BB5', d3: '#DCD5B8', warn: '#CBA362' } };
  for (const sch of ['light', 'dark']) {
    const o = PL[sch], bg = SURF[sch].bg, card = SURF[sch].card, warnTint = mixHex('#CBA363', card, 0.12);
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
console.table(baseRows);

if (failed) {
  console.error('\nFAIL: one or more contrast checks did not meet the thresholds.');
  process.exit(1);
}
console.log('\nAll accent themes + light/dark wine surfaces PASS.');
