/* Dev-only test (forma-v149): copy that works on a phone, and long text behind "Learn more".
   (a) no desktop-only wording in visible strings, (b) Stats legend says "Tap a day", (c) the more() helper and
   its uses in Profile and Stats, (d) no long visible .mut/.cap paragraph in those views, (e) open state survives
   a re-render. Run: node tools/mobile-copy.test.mjs */
import assert from 'node:assert/strict';
import fs from 'node:fs';
const src = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
let n = 0;
const t = (name, fn) => { fn(); n++; console.log('ok - ' + name); };

const fn = name => {
  const i = src.indexOf('\nfunction ' + name + '(');
  assert.ok(i >= 0, 'function not found: ' + name);
  let d = 0;
  for (let k = src.indexOf('{', i); k < src.length; k++) {
    if (src[k] === '{') d++;
    else if (src[k] === '}' && --d === 0) return src.slice(i + 1, k + 1);
  }
  throw new Error('unbalanced: ' + name);
};
const between = (a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i + 1); assert.ok(i >= 0 && j > i, a + ' block found'); return src.slice(i, j); };
const plan = between('\nplan(){', '\nfoods(){');
const weekSec = between('\nweekSec(){', '\nstats(){');
const rs = fn('rs'), mpAuto = fn('mpAutoUi');
const dxm = src.slice(src.indexOf('const DXM={'), src.indexOf('for(const k in DXM)D[k]=DXM[k]') + 30);
const DXM = new Function(dxm.slice(0, dxm.indexOf(';for(const k in DXM)')) + ';return DXM')();

/* Remove every more(...) call (balanced parentheses, string aware) and every <details> block. */
function stripMore(code) {
  let out = '', i = 0;
  while (i < code.length) {
    const k = code.indexOf('more(', i);
    if (k < 0 || /[\w$]/.test(code[k - 1] || '')) { if (k < 0) { out += code.slice(i); break; } out += code.slice(i, k + 5); i = k + 5; continue; }
    out += code.slice(i, k);
    let d = 0, q = '', j = k + 4;
    for (; j < code.length; j++) {
      const c = code[j];
      if (q) { if (c === '\\') j++; else if (c === q) q = ''; continue; }
      if (c === "'" || c === '"' || c === '`') q = c;
      else if (c === '(') d++;
      else if (c === ')' && --d === 0) break;
    }
    i = j + 1;
  }
  return out.replace(/<details[\s\S]*?<\/details>/g, '');
}

t('(a) no desktop-only wording in visible strings (HTML, templates, dictionaries)', () => {
  const code = src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
  /* Allowlist: CSS :hover rules and .onclick/.click() calls are code, not copy. */
  const bad = [
    [/(?<![:.(\w-])hover(?![\w-])/gi, 'Hover'],
    [/pasa el cursor/gi, 'pasa el cursor'],
    [/cursor(?!\s*[:=])/gi, 'cursor'],
    [/\bon the (left|right)\b/gi, 'on the left/right'],
    [/a (la|tu) (izquierda|derecha)/gi, 'a la izquierda/derecha'],
    [/haz clic|\bclick (on|here|the|to)\b/gi, 'click'],
    [/\bmouse\b|\bratón\b/gi, 'mouse'],
    [/≡ handles|\bkeyboard shortcut/gi, 'handle/keyboard wording'],
  ];
  for (const [re, name] of bad) {
    const m = code.match(re);
    assert.ok(!m, 'desktop-only wording found (' + name + '): ' + (m && m[0]));
  }
  assert.ok(!/Add your first meal on the left/i.test(code) && !/primera comida a la izquierda/i.test(code), 'no "first meal on the left"');
});

t('(a) the Logged meals empty state keeps a short, location-free line', () => {
  assert.ok(src.includes(`'<p class="mut">Nothing logged yet</p>'`), 'Nothing logged yet stays without a position hint');
});

t('(a) the gym reorder hint matches the real UI (up/down arrows)', () => {
  assert.ok(src.includes('reorder with the arrows, or remove / add lifts'), 'English hint');
  assert.ok(/gmvb[^`]*data-d="-1"/.test(src), 'rows really have arrow buttons');
  assert.ok(src.includes('reorder with the arrows, or remove / add lifts. A lift with no equipment can also be set inside the log.":"') , 'Spanish key matches the English source');
});

t('(b) Stats legend says Tap a day, in both languages', () => {
  assert.ok(rs.includes("more('legend','Tap a day to see what was missed.'"), 'legend visible line');
  assert.ok(!/Hover or tap/.test(src), 'old sentence is gone');
  assert.equal(DXM['Tap a day to see what was missed.'], 'Toca un día para ver qué faltó.');
  assert.ok(!Object.values(DXM).some(v => /cursor/i.test(v)), 'no Spanish cursor wording');
});

t('(c) more() helper renders a closed <details> with a Learn more summary', () => {
  const doc = { listeners: [], addEventListener(e, f, c) { this.listeners.push([e, f, c]); } };
  const api = new Function('document', between('const moreOpen={}', 'function mpAutoUi(){') + ';return{more,moreOpen}')(doc);
  const h = api.more('k1', 'Visible line', '<p class="cap">Rest</p>', 'cap', 'w');
  assert.ok(h.includes('<p class="cap">Visible line</p>') && h.includes('<summary>Learn more</summary>') && h.includes('<p class="cap">Rest</p>'), 'line, summary and detail');
  assert.ok(/<details class="wd" data-more="k1">/.test(h) && !/\sopen[\s>]/.test(h.replace('<details class="wd" data-more="k1">', '')), 'closed by default');
  assert.ok(h.startsWith('<div class="more w">'), 'wrapper class');
  assert.equal(DXM['Learn more'], 'Saber más');
  /* (e) open state survives a re-render */
  const tog = doc.listeners.find(l => l[0] === 'toggle');
  assert.ok(tog && tog[2] === true, 'toggle listener in capture phase (toggle does not bubble)');
  tog[1]({ target: { dataset: { more: 'k1' }, open: true } });
  assert.ok(/<details class="wd" data-more="k1" open>/.test(api.more('k1', 'a', 'b')), 're-render keeps it open');
  assert.ok(!/ open>/.test(api.more('k2', 'a', 'b')), 'other blocks stay closed');
  tog[1]({ target: { dataset: { more: 'k1' }, open: false } });
  assert.ok(!/ open>/.test(api.more('k1', 'a', 'b')), 'closing is remembered too');
  tog[1]({ target: { dataset: {}, open: true } });
});

t('(c) Profile and Stats use it for the long texts', () => {
  for (const k of ['goal', 'bf', 'kadj', 'wadj', 'cust']) assert.ok(plan.includes("more('" + k + "'") || (k == 'cust' && plan.includes('data-more="cust"')), 'plan() uses more() for ' + k);
  assert.ok(plan.includes('data-more="minicut"') && plan.includes('<div class="note warn"><b>${ic(\'alert\')}Not for everyone.</b>'), 'minicut warning keeps its first line visible');
  assert.ok(plan.includes('Your body fat is ${+p.bf}%, below that limit.') && plan.indexOf('Your body fat is') < plan.indexOf('<details class="wd" data-more="minicut"'), 'body fat warning stays visible, outside the details');
  assert.ok(mpAuto.includes("more('mpauto'"), 'meal plan weekday text uses more()');
  assert.ok(rs.includes("more('legend'"), 'Stats legend uses more()');
  assert.ok(src.includes('.more summary{display:flex;align-items:center;min-height:44px'), 'summary is a 44px touch target');
  assert.ok(/\.wd summary::before\{content:""/.test(src), 'chevron comes from the shared .wd summary');
});

t('(c) every new line and detail has a Spanish translation', () => {
  const keys = ['Choose the weekdays your meal plan is added to the day automatically.', 'Keeps the weekly total fixed by spreading extra or missing calories over the days left.',
    'Adds or removes calories from your plan, applied to carbs only.', 'Choose which cards appear on your Today page.', 'At 22%+ body fat the plan uses a calculation weight based on your height.',
    'Fat loss: lose at most 1% of your body weight per week, protein 2 g/kg.', 'Aggressive minicut: maintenance minus 1,000 kcal, protein 2.5 g/kg.', 'Clean bulk: maintenance + 300 kcal, protein 1.6 g/kg.'];
  for (const k of keys) { assert.ok(DXM[k], 'DXM has ' + k); assert.ok(plan.includes(k) || mpAuto.includes(k), 'source has ' + k); }
  for (const k of Object.keys(DXM)) assert.ok(!/[—]/.test(DXM[k]) && !/!/.test(DXM[k]), 'no em dash or exclamation in ' + k);
  assert.ok(dxm.length && src.indexOf('const DXM=') < src.indexOf('const DK=Object.keys(D)'), 'DXM merged before DK is computed');
  /* the long Weekly adjustment paragraphs keep their existing translations as detail text */
  for (const k of ['Keeps the weekly total fixed instead of the daily one.', 'On Finish day you stay in control', 'Safety limits keep a badly skewed week']) assert.ok(src.split(k).length >= 3, k + ' is in source and dictionary');
});

t('(d) no long visible .mut/.cap paragraph in Profile and Stats (text inside Learn more is exempt)', () => {
  for (const [name, code] of [['plan()', plan], ['rs()', rs], ['weekSec()', weekSec], ['mpAutoUi()', mpAuto]]) {
    const vis = stripMore(code);
    const re = /<p class="(?:mut|cap)[^"]*"[^>]*>([^<]*(?:<(?:b|span)[^>]*>[^<]*<\/(?:b|span)>[^<]*)*)<\/p>/g;
    let m;
    while ((m = re.exec(vis))) {
      const txt = m[1].replace(/<[^>]+>/g, '').replace(/\$\{[^}]*\}/g, '');
      assert.ok(txt.length <= 120, name + ' has a visible paragraph of ' + txt.length + ' chars: ' + txt.slice(0, 60));
    }
  }
  /* and the checker itself bites: the old legend paragraph would fail it */
  const old = '<p class="mut m0 mt8">' + 'x'.repeat(130) + '</p>';
  assert.ok(/<p class="mut/.test(old) && old.replace(/<[^>]+>/g, '').length > 120, 'sanity');
});

t('(d) Progress and records subscreen: no long visible paragraph, explanations behind ? (hlp)', () => {
  const view = between('\ncProg=()=>', '\ncRec=()=>'), parts = [['cProg', view], ['gprCard', fn('gprCard')], ['gcharts', fn('gcharts')], ['gchart1', fn('gchart1')], ['gchBL', fn('gchBL')], ['gMuscleCard', fn('gMuscleCard')]];
  for (const [name, code] of parts) {
    const vis = stripMore(code);
    const re = /<p class="(?:mut|cap)[^"]*"[^>]*>([^<]*(?:<(?:b|span)[^>]*>[^<]*<\/(?:b|span)>[^<]*)*)<\/p>/g;
    let m;
    while ((m = re.exec(vis))) {
      const txt = m[1].replace(/<[^>]+>/g, '').replace(/\$\{[^}]*\}/g, '');
      assert.ok(txt.length <= 100, name + ' has a visible paragraph of ' + txt.length + ' chars: ' + txt.slice(0, 60));
    }
  }
  assert.ok(fn('gprCard').includes("hlp('prs'") && fn('gchart1').includes("hlp('e1'"), 'Records and the chart explain themselves behind ?');
  assert.ok(!fn('gprCard').includes('Warm-ups, skipped exercises') && !fn('gcharts').includes('adjusted for the reps you had left'), 'long notes are not inline');
  assert.ok(/prs:\['Records','Warm-ups, skipped/.test(src) && /e1:\['Estimated 1RM','Estimated 1RM per session/.test(src), 'GLOSS entries');
  assert.ok(!/<p class="(?:mut|cap)[^"]*"[^>]*>[^<]{101,}<\/p>/.test(view), 'sanity: the checker input is the subscreen');
  const old = '<p class="mut gm160">' + 'x'.repeat(110) + '</p>';
  assert.ok(old.replace(/<[^>]+>/g, '').length > 100, 'sanity');
});

t('(d) My routine levels: no long visible paragraph, explanations behind ? (hlp)', () => {
  for (const [name, code] of [['gRtL1', fn('gRtL1')], ['gRtL2', fn('gRtL2')], ['gequipCard', fn('gequipCard')]]) {
    const vis = stripMore(code);
    const re = /<p class="(?:mut|cap)[^"]*"[^>]*>([^<]*(?:<(?:b|span)[^>]*>[^<]*<\/(?:b|span)>[^<]*)*)<\/p>/g;
    let m;
    while ((m = re.exec(vis))) {
      const txt = m[1].replace(/<[^>]+>/g, '').replace(/\$\{[^}]*\}/g, '');
      assert.ok(txt.length <= 100, name + ' has a visible paragraph of ' + txt.length + ' chars: ' + txt.slice(0, 60));
    }
  }
  assert.ok(fn('gequipCard').includes("hlp('prog'") && fn('gequipCard').includes("hlp('meth'"), 'level 3 explains itself behind ?');
});

t('(d) Progress and records subscreen: touch targets and no desktop wording', () => {
  assert.ok(/\.seg\.seg2\.seg2 \.btn\.btn::after\{[^}]*top:-8px;bottom:-8px/.test(src), 'sub-level tabs keep a 44px hit area');
  assert.ok(between('\ncProg=()=>', '\ncRec=()=>').includes('role="tablist"'), 'tablist');
});

console.log('mobile-copy ok (' + n + ')');
