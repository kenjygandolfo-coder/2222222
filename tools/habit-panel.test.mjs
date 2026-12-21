/* Dev-only test (forma-v209): habitPanel, the one template behind the Water and Steps sheets.
   Covers add, remove, the floor at 0, passing the goal, a previous day, folded sections that keep their state across taps on + and reset on close,
   the empty chart line, and EN / ES without undefined or NaN. Run: node tools/habit-panel.test.mjs */
import { assert, home, noErr, cssText, js } from './sheet-harness.mjs';
let n = 0;
const t = (name, f) => { try { f() } catch (e) { e.message = name + ': ' + e.message; throw e } n++; console.log('ok - ' + name) };
const $ = (b, sel) => b.dom.qs(sel)[0] || null;
const open = (b, v) => { b.click('sov', { v }); b.flush() };
const big = b => (b.sheet().match(/<b class="wqn"[^>]*>([^<]*)<\/b>/) || [])[1];
const det = (b, k) => $(b, '[data-more="wh:' + k + '"]');
const toggle = (b, el, on) => { el.open = on; b.fire('toggle', el); b.flush() };
const reopen = (b, v) => { b.T.ev("shClose('x')"); b.flush(); open(b, v) };

t('template: one function drives both panels, and + / - are 48 px with a visible focus and a label', () => {
  assert.ok(js.includes('function habitPanel(d,o)'));
  assert.ok(/function waterDetail\(d\)\{[^]*?return habitPanel\(/.test(js) && /function stepsDetail\(d\)\{[^]*?return habitPanel\(/.test(js));
  assert.ok(/\.wq \.wqb\{[^}]*width:48px[^}]*height:48px/.test(cssText) && /\.wq \.wqb:focus-visible\{outline/.test(cssText));
  for (const v of ['water', 'steps']) { const b = home(); open(b, v); const s = b.sheet(); assert.equal((s.match(/class="btn (p )?wqb"/g) || []).length, 2); assert.equal((s.match(/class="btn (p )?wqb"[^>]*aria-label="[^"]+"/g) || []).length, 2); assert.ok(/<div class="wqc" aria-live="polite"/.test(s)); noErr(b) }
});
t('water: add, remove, never below 0, past the goal', () => {
  const b = home(); const S = b.T.S(), d = b.T.day, gl = Math.max(1, b.T.ev('Math.round(wgoal(day).goal/wgs())'));
  S.wa[d] = 5; b.T.go('today'); open(b, 'water'); assert.equal(big(b), `5 of ${gl} glasses`);
  b.click('wp'); b.flush(); assert.equal(S.wa[d], 6); b.click('wm'); b.flush(); b.click('wm'); b.flush(); assert.equal(S.wa[d], 4);
  S.wa[d] = 0; b.T.go('today'); open(b, 'water'); b.click('wm'); b.flush(); assert.equal(S.wa[d], 0); assert.equal(big(b), `0 of ${gl} glasses`);
  S.wa[d] = gl; b.T.go('today'); open(b, 'water'); b.click('wp'); b.flush(); assert.equal(big(b), `${gl + 1} of ${gl} glasses`); assert.ok(b.sheet().includes('width:100%')); noErr(b);
});
t('steps: + and - move 1,000, floor at 0, ceiling at 100,000, chips and exact total still work', () => {
  const b = home(); const S = b.T.S(), d = b.T.day; delete (S.stp || {})[d]; open(b, 'steps');
  assert.ok(/^0 of 8,000 steps$/.test(big(b)), big(b));
  b.click('stadd', { v: '1000' }); b.flush(); assert.equal(S.stp[d], 1000); assert.equal(big(b), '1,000 of 8,000 steps');
  b.click('stadd', { v: '-1000' }); b.flush(); assert.ok(!S.stp[d], 'back to 0'); b.click('stadd', { v: '-1000' }); b.flush(); assert.ok(!S.stp[d], 'never below 0'); assert.equal(big(b), '0 of 8,000 steps');
  for (let i = 0; i < 3; i++) { b.click('stadd', { v: '5000' }); b.flush() } assert.equal(S.stp[d], 15000); assert.ok(b.sheet().includes('Above target'), 'past the goal');
  S.stp[d] = 99500; b.click('stadd', { v: '1000' }); b.flush(); assert.equal(S.stp[d], 100000);
  assert.ok(b.sheet().includes('data-a="stadd" data-v="-1000" aria-label="Remove 1,000 steps"') && b.sheet().includes('aria-label="Add 1,000 steps"'));
  assert.ok(['1000', '2000', '5000'].every(v => b.sheet().includes(`data-a="stadd" data-v="${v}"`)));
  b.dom.byId('stv').value = '9500'; b.click('stset'); b.flush(); assert.equal(S.stp[d], 9500); noErr(b);
});
t('previous day: both panels show the long date and write to that day only', () => {
  const b = home(); const S = b.T.S(), today = b.T.day; b.click('dback'); b.flush(); const prev = b.T.day; assert.notEqual(prev, today);
  open(b, 'water'); assert.ok(b.sheet().includes('class="mut qld"')); b.click('wp'); b.flush(); assert.equal(S.wa[prev], 1); assert.ok(!S.wa[today]);
  reopen(b, 'steps'); assert.ok(b.sheet().includes('class="mut qld"')); b.click('stadd', { v: '2000' }); b.flush(); assert.equal(S.stp[prev], 2000); assert.ok(!(S.stp || {})[today]); noErr(b);
  const c = home(); open(c, 'steps'); assert.ok(!c.sheet().includes('qld'), 'no date line for today');
});
t('sections: one folded "How it works" in the same place, extras after it, state survives + and resets on close', () => {
  for (const v of ['water', 'steps']) {
    const b = home(); open(b, v); const s = b.sheet(); assert.equal((s.match(/<summary>How it works<\/summary>/g) || []).length, 1, v);
    assert.ok(s.indexOf('Last 7 days') < s.indexOf('How it works') && s.indexOf('How it works') < s.indexOf(v == 'water' ? 'Reminders' : 'Enter exact total'), v + ' order');
    assert.ok(!det(b, 'how').open); const add = v == 'water' ? () => b.click('wp') : () => b.click('stadd', { v: '1000' });
    toggle(b, det(b, 'how'), true); add(); b.flush(); assert.ok(/data-more="wh:how" open/.test(b.sheet()), v + ' how stays open');
    const x = det(b, v == 'water' ? 'rem' : 'exact'); toggle(b, x, true); add(); b.flush(); assert.ok(new RegExp('data-more="wh:' + (v == 'water' ? 'rem' : 'exact') + '" open').test(b.sheet()));
    toggle(b, det(b, 'how'), false); add(); b.flush(); assert.ok(!/data-more="wh:how" open/.test(b.sheet()), 'closing is remembered');
    toggle(b, det(b, 'how'), true); reopen(b, v); assert.ok(!/data-more="wh:(how|rem|exact)" open/.test(b.sheet()), v + ' reset on close'); noErr(b);
  }
});
t('chart: empty state is one line, with data it draws 7 bars, the goal line and the average with its unit', () => {
  const b = home(); const S = b.T.S(); S.wa = {}; S.stp = {};
  for (const v of ['water', 'steps']) { reopen(b, v); const s = b.sheet(); assert.ok(s.includes('<p class="mut hem">No data yet</p>'), v); assert.ok(!s.includes('class="hb') && !s.includes('class="hav"')); }
  const d = b.T.day; S.wa[d] = 4; S.stp[d] = 9000; reopen(b, 'water');
  let s = b.sheet(); assert.equal((s.match(/<i class="(ok|mid)?" style="height/g) || []).length, 7); assert.ok(s.includes('class="hgl"') && /class="hav"[^]*glasses/.test(s) && !s.includes('No data yet'));
  reopen(b, 'steps'); s = b.sheet(); assert.ok(s.includes('class="hgl"') && /class="hav"><span class="mut">Avg<\/span><b>9,000<\/b><span class="mut">steps<\/span>/.test(s)); noErr(b);
});
t('EN and ES render without undefined or NaN and the new strings are translated', () => {
  for (const lang of ['en', 'es']) for (const v of ['water', 'steps']) for (const data of [0, 1]) {
    const b = home({}, lang); const S = b.T.S(), d = b.T.day; if (data) { (S.wa ??= {})[d] = 3; (S.stp ??= {})[d] = 4000 } open(b, v); b.click(v == 'water' ? 'wp' : 'stadd', { v: '1000' }); b.flush();
    const m = b.sheet().replace(/<div class="dd">[\s\S]*?<\/div><\/div>/g, '').match(/.{60}(undefined|NaN).{40}/); assert.ok(!m, lang + v + ': ' + (m && m[0]));
    noErr(b);
  }
  const b = home({}, 'es'), T = b.T.ts;
  for (const [k, v] of [['How it works', 'Cómo funciona'], ['No data yet', 'Aún sin datos'], ['Enter exact total', 'Ingresar total exacto'], ['6,000 of 8,000 steps', '6,000 de 8,000 pasos'], ['Add 1,000 steps', 'Sumar 1,000 pasos'], ['Remove 1,000 steps', 'Restar 1,000 pasos'], ['Steps updated', 'Pasos actualizados'], ['steps', 'pasos']]) assert.equal(T(k), v, k);
});

const sbig = b => (b.sheet().match(/<b class="wqn"[^>]*>([^<]*)<\/b>/) || [])[1];
t('sleep: uses the template, + and - move 15 min, floor 0, ceiling 24, saved on tap', () => {
  assert.ok(/function sleepDetail\(d\)\{[^]*?return habitPanel\(/.test(js) && /function moodDetail\(d\)\{[^]*?return habitPanel\(/.test(js));
  const b = home(); const S = b.T.S(), d = b.T.day; delete (S.slp || {})[d]; open(b, 'sleep');
  assert.equal(sbig(b), '0 of 7 h'); assert.equal((b.sheet().match(/class="btn (p )?wqb"[^>]*aria-label="[^"]+"/g) || []).length, 2);
  b.click('sladd', { v: '0.25' }); b.flush(); assert.equal(S.slp[d], 0.25); assert.equal(sbig(b), '0.25 of 7 h');
  b.click('sladd', { v: '-0.25' }); b.flush(); assert.ok(!S.slp[d]); b.click('sladd', { v: '-0.25' }); b.flush(); assert.ok(!S.slp[d], 'never below 0');
  for (let i = 0; i < 30; i++) b.click('sladd', { v: '0.25' }); b.flush(); assert.equal(S.slp[d], 7.5); S.slp[d] = 23.9; b.click('sladd', { v: '0.25' }); b.flush(); assert.equal(S.slp[d], 24); b.click('sladd', { v: '0.25' }); b.flush(); assert.equal(S.slp[d], 24);
  assert.ok(b.sheet().includes('aria-label="Remove 15 min of sleep"') && b.sheet().includes('aria-label="Add 15 min of sleep"')); noErr(b);
});
t('sleep: exact hours and Naps are folded, slset still saves, Add nap opens, Stress today is gone, link opens Mood & stress', () => {
  const b = home(); const S = b.T.S(), d = b.T.day; S.slp = {}; open(b, 'sleep'); let s = b.sheet();
  assert.ok(!s.includes('Stress today') && !s.includes('data-a="slst"'), 'no stress block in Sleep');
  assert.ok(/<summary>Enter exact hours<\/summary>[^]*id="slvo"[^]*data-a="slset"/.test(s) && /<summary>Naps<\/summary>[^]*data-a="napo"/.test(s));
  assert.ok(s.indexOf('How it works') < s.indexOf('Enter exact hours') && s.indexOf('Enter exact hours') < s.indexOf('Naps'));
  assert.ok(s.includes('Sleep cycles run about 1 h 30 min') && s.includes('Sleep and stress set how much training volume'));
  b.dom.byId('slvo').value = '6.5'; b.click('slset'); b.flush(); assert.equal(S.slp[d], 6.5); assert.equal(sbig(b), '6.5 of 7 h');
  b.click('napo'); b.flush(); assert.equal(b.T.SH.id, 'nap');
  reopen(b, 'sleep'); b.click('mdo'); b.flush(); assert.equal(b.T.SH.id, 'mood'); assert.ok(b.sheet().includes('class="mdr big"')); noErr(b);
});
t('sleep: chart has the 7 h goal line, average in hours, empty state; state resets on close', () => {
  const b = home(); const S = b.T.S(), d = b.T.day; S.slp = {}; open(b, 'sleep'); assert.ok(b.sheet().includes('<p class="mut hem">No data yet</p>'));
  S.slp[d] = 8; reopen(b, 'sleep'); const s = b.sheet(); assert.ok(s.includes('class="hgl"') && /class="hav"><span class="mut">Avg<\/span><b>8<\/b><span class="mut">h<\/span><span class="mut hgs">Goal<\/span><b>7<\/b>/.test(s));
  assert.ok(b.sheet().includes('class="hst ok"')); toggle(b, det(b, 'nap'), true); b.click('sladd', { v: '0.25' }); b.flush(); assert.ok(/data-more="wh:nap" open/.test(b.sheet()));
  reopen(b, 'sleep'); assert.ok(!/data-more="wh:(how|nap|exact)" open/.test(b.sheet())); noErr(b);
});
t('mood: control stays, two charts with average and empty state, How it works, journal only with Planner', () => {
  const b = home(); const S = b.T.S(), d = b.T.day; S.journal = {}; S.str = {}; b.click('mdo'); b.flush(); let s = b.sheet();
  assert.equal(b.T.SH.id, 'mood'); assert.ok(s.includes('class="mdr big"') && !s.includes('class="wq"') && !s.includes('class="hgl"'));
  assert.equal((s.match(/<p class="mut hem">No data yet<\/p>/g) || []).length, 2); assert.ok(/<summary>How it works<\/summary>[^]*Low mood and high stress lower your Recovery/.test(s) && !s.includes('Why it matters'));
  b.click('mood', { v: '4' }); b.click('slst', { v: '2' }); b.flush(); s = b.sheet();
  assert.equal(S.journal[d].mood, 4); assert.equal(S.str[d], 2);
  assert.ok(/Mood, last 7 days<\/h4>[^]*class="hav"><span class="mut">Avg<\/span><b>4<\/b><span class="mut">\/ 5<\/span><\/div>/.test(s) && /Stress, last 7 days<\/h4>[^]*<b>2<\/b>/.test(s) && !s.includes('Goal'));
  assert.equal((s.match(/class="hb"/g) || []).length, 2);
  assert.ok(/<summary>Journal<\/summary>[^]*data-a="mdj"/.test(s)); S.mods = { planner: false }; b.T.ev("shClose('x')"); b.flush(); b.click('mdo'); b.flush(); assert.ok(!b.sheet().includes('data-a="mdj"') && !b.sheet().includes('Write in journal'), 'no journal without Planner'); noErr(b);
});
t('mood: an unsaved journal draft survives a mood tap (no jload), a clean draft is reloaded', () => {
  const b = home(); const S = b.T.S(), d = b.T.day; S.journal = { [d]: { mood: 2, text: 'saved' } };
  b.T.ev(`jdate='${d}';jdraft={mood:2,text:'typing now'}`); b.T.ev(`moodSet('${d}',5)`);
  assert.equal(b.T.ev('jdraft.text'), 'typing now'); assert.equal(b.T.ev('jdraft.mood'), 5); assert.equal(S.journal[d].text, 'saved'); assert.equal(S.journal[d].mood, 5);
  b.T.ev(`jdraft={mood:5,text:'saved'}`); b.T.ev(`moodSet('${d}',3)`); assert.equal(b.T.ev('jdraft.mood'), 3); assert.equal(b.T.ev('jdraft.text'), 'saved');
});
t('sleep and mood: EN and ES render without undefined or NaN, new strings translated', () => {
  for (const lang of ['en', 'es']) for (const data of [0, 1]) for (const v of ['sleep', 'mood']) {
    const b = home({}, lang); const S = b.T.S(), d = b.T.day; if (data) { (S.slp ??= {})[d] = 7.25; (S.str ??= {})[d] = 3; (S.journal ??= {})[d] = { mood: 4, text: '' } }
    if (v == 'sleep') { open(b, 'sleep'); b.click('sladd', { v: '0.25' }) } else b.click('mdo'); b.flush();
    const m = b.sheet().replace(/<div class="dd">[\s\S]*?<\/div><\/div>/g, '').match(/.{60}(undefined|NaN).{40}/); assert.ok(!m, lang + v + ': ' + (m && m[0])); noErr(b);
  }
  const T = home({}, 'es').T.ts;
  for (const [k, v] of [['7.5 of 7 h', '7.5 de 7 h'], ['Add 15 min of sleep', 'Sumar 15 min de sueño'], ['Remove 15 min of sleep', 'Restar 15 min de sueño'], ['Enter exact hours', 'Ingresar horas exactas'], ['Log mood & stress', 'Registrar ánimo y estrés'], ['Naps', 'Siestas'], ['Sleep added', 'Sueño agregado']]) assert.equal(T(k), v, k);
});
console.log('PASS: ' + n + ' habit-panel checks.');
