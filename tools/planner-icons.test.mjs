/* Dev-only test: Planner 6a (tasks, notes, bookmarks, dashboard, calendar) uses ic(name) line icons, no emoji/glyph escapes,
   no 700 weights, no gradients, and render() wraps the planner in .pl.
   Run: node tools/planner-icons.test.mjs */
import assert from 'node:assert/strict';
import fs from 'node:fs';
const src = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const EMOJI = /[\u2190-\u21ff\u2300-\u23ff\u24b6-\u24ff\u25a0-\u25ff\u2600-\u27bf\u2b00-\u2bff\ufe0f\u{1F000}-\u{1FFFF}]|\\u\{1F[0-9A-Fa-f]{3}\}|\\u(?:2705|26a0|2b1c)/iu;

const names = ['tasks', 'notes', 'bookmarks', 'dashboard', 'calendar'];
const parts = {};
for (const n of names) {
  const i = src.indexOf('\n' + n + '(){');
  assert.ok(i >= 0, 'method not found: ' + n);
  const next = names.concat(['habits', 'journal']).map(m => src.indexOf('\n' + m + '(){', i + 1)).filter(k => k > 0);
  const end = next.length ? Math.min(...next) : src.indexOf('\nconst E=(n,s,r', i);
  parts[n] = src.slice(i, n == 'calendar' ? src.indexOf('\nconst E=(n,s,r', i) : end);
  assert.ok(parts[n].length > 100, n + ' slice too short');
}
/* 6b: habits, journal, routine and the mood chart are checked with the same rules */
const cut = (a, b) => { const i = src.indexOf(a); assert.ok(i >= 0, 'not found: ' + a); const j = src.indexOf(b, i + 1); assert.ok(j > i, 'end not found: ' + b); return src.slice(i, j); };
parts.habits = cut('\nhabits(){', '\njournal(){');
parts.journal = cut('\njournal(){', '\nbookmarks(){');
parts.ttView = cut('function ttView(){', '/* Hand-written vanilla-JS Markdown');
/* the Planner editors are sheet panels now: the task panel is part of the tasks checks, the rest sit in the ttView slice */
parts.tasks += cut('SHP.ptk=', 'SHP.pnt=');
/* the Planner list renderers moved out of the view methods into plNotesList / plBmList */
parts.notes += cut('function plNotesList()', 'function plBmList()');
parts.bookmarks += cut('function plBmList()', '\nfunction ');
parts.habits += cut('SHP.phb=', 'SHP.pbm=');
parts.moodChart = cut('function moodChart(journal)', 'const wkStart=');
for (const [n, code] of Object.entries(parts)) {
  const c = code;
  const m = c.match(EMOJI) || c.match(/[\u22ee\u2715\u2713\u2705]/);
  assert.equal(m, null, n + ' still contains an emoji or glyph: ' + (m && m[0]));
  assert.ok(!/\\u(2715|D83D|DCC5|23F0|2713|22EE|2705|2615)/i.test(code), n + ' has a glyph escape');
  assert.ok(!/font-weight:\s*700/.test(code), n + ' has font-weight:700');
  assert.ok(!code.includes('<linearGradient'), n + ' has a gradient');
}
const icn = src.slice(src.indexOf('const ICN={'), src.indexOf('function ic(n,c)'));
const have = new Set([...icn.matchAll(/^'?([\w-]+)'?:'/gm)].map(x => x[1]));
for (const [n, code] of Object.entries(parts)) {
  for (const m of code.matchAll(/\bic\(([^)]*)\)/g)) for (const q of m[1].matchAll(/'([\w-]+)'/g)) if (q[1] != 'ib' && q[1] != 'ok') assert.ok(have.has(q[1]), n + ': missing icon ' + q[1]);
}
for (const k of ['plan', 'bell', 'check', 'x']) assert.ok(parts.tasks.includes("ic('" + k + "'"), 'tasks uses the ' + k + ' icon');
assert.ok(!parts.tasks.includes("ic('circle-check'"), 'a done task or subtask shows its checkbox only (tanda 6b)');
for (const n of ['tasks', 'notes', 'bookmarks', 'calendar']) assert.ok(!parts[n].includes("ic('pencil'"), n + ' cards have no Edit button, so no pencil icon');
assert.ok(parts.tasks.includes('data-a="tsubdel"') && parts.tasks.includes('aria-label="Remove subtask"'), 'subtask remove keeps data-a and aria-label');
assert.ok(parts.tasks.includes('data-a="ttog"') && parts.tasks.includes('data-a="tstog"'), 'checkboxes keep data-a');
assert.ok(parts.tasks.includes('class="dot pl-') && parts.dashboard.includes('class="dot pl-'), 'priority is a dot');
assert.ok(!/<h3[^>]*>(Tasks|Notes|Bookmarks|Events)<\/h3><button/.test(parts.tasks + parts.notes + parts.bookmarks + parts.calendar), 'actions card has no duplicate title');
assert.ok(!/class="chip"[^>]*style="[^"]*font-weight/.test(parts.tasks + parts.dashboard), 'no inline pchip weight');

/* render() wraps the planner in .pl, only the planner */
const pl = src.split('\n').find(l => l.startsWith("else if(sec=='planner'){"));
assert.ok(pl && pl.includes(`'<div class="pl">'+subRow`) && pl.includes(`+'</div>'}`), 'render() wraps planner in .pl');
assert.ok(!/else if\(sec=='(finance|study)'\)\{[^\n]*class="pl"/.test(src), 'only planner uses .pl wrapper');

/* CSS: .pl b, divider token with identical dark pair rules */
assert.ok(src.includes('.pl b{font-weight:600}'), '.pl b rule');
assert.ok(src.includes('.pl{--div:color-mix(in srgb,var(--ink) 10%,transparent)}'), '.pl --div light');
const d14 = '{--div:color-mix(in srgb,var(--ink) 14%,transparent)}';
assert.ok(src.includes(':root:not([data-theme="light"]) .pl' + d14) && src.includes(':root[data-theme="dark"] .pl' + d14), 'dark --div pair rules');
assert.ok(src.includes('.pl .li{border-bottom-color:var(--div)}'), '.pl .li divider');

/* ---- 6b: habits, journal mood, mood chart, daily routine ---- */
for (const k of ['flame', 'frown', 'annoyed', 'meh', 'smile', 'laugh', 'laptop', 'book-open', 'person-standing', 'shower-head', 'bus', 'gamepad-2', 'users', 'coffee', 'shopping-cart', 'house', 'grip'])
  assert.ok(have.has(k), 'ICN has ' + k);
const newIcons = ['flame', 'frown', 'annoyed', 'meh', 'smile', 'laugh', 'laptop', 'book-open', 'person-standing', 'shower-head', 'bus', 'gamepad-2', 'users', 'coffee', 'shopping-cart', 'house'];
for (const k of newIcons) {
  const line = icn.split('\n').find(l => l.startsWith(k + ":'") || l.startsWith("'" + k + "':'"));
  assert.ok(line, 'one line for icon ' + k);
  const body = line.slice(line.indexOf(":'") + 2).replace(/',?$/, '');
  assert.ok(body.length > 20 && !/[<][^>]*$/.test(body) && /^(<(path|circle|line|rect)\b[^<>]*\/>)+$/.test(body), 'well-formed svg fragment for ' + k);
}
assert.ok(parts.habits.includes("ic('flame')") && parts.habits.includes("ic('circle-check')"), 'habits use flame and circle-check');
assert.ok(parts.dashboard.includes("ic('circle-check')"), 'dashboard habit default is an icon');
assert.ok(!parts.habits.includes('Emoji (optional)') && parts.habits.includes('data-a="hicon"') && parts.habits.includes('id="hk_icon"'), 'habit icon picker replaces the emoji field (tanda 6b)');
assert.ok(parts.habits.includes('data-a="htog"') && parts.habits.includes('data-a="hday"') && parts.habits.includes('aria-pressed='), 'habit controls keep data-a and state');
const MO = src.match(/const MOODS=\[(.*)\];/)[1];
const moodIcons = [...MO.matchAll(/\[\d,'[A-Za-z]+','([\w-]+)'\]/g)].map(x => x[1]);
assert.deepEqual(moodIcons, ['frown', 'annoyed', 'meh', 'smile', 'laugh'], 'MOODS use icon names');
moodIcons.forEach(k => assert.ok(have.has(k), 'mood icon exists ' + k));
assert.ok(parts.journal.includes('ic(em)') && parts.journal.includes('ic(mt[2])') && parts.journal.includes('ic(avgMeta[2])'), 'journal renders mood icons');
assert.ok(parts.journal.includes('aria-pressed=') && parts.journal.includes('aria-label="${lbl}"'), 'mood buttons keep aria');
assert.ok(parts.dashboard.includes('ic(mt[2])'), 'dashboard mood icon');
assert.ok(parts.journal.includes("No entries yet</p>") && !/No entries yet\.<\/p>/.test(parts.journal), 'journal empty copy has no period');
assert.ok(src.includes('"No entries yet":"'), 'D has the new journal empty copy');
/* moodChart */
assert.ok(parts.moodChart.includes('class="gl"') && parts.moodChart.includes('class="ax"'), 'moodChart grid and axis classes');
assert.ok(!parts.moodChart.includes('mgf') && !/linearGradient/.test(parts.moodChart), 'moodChart has no gradient');
assert.ok(parts.moodChart.includes('fill-opacity:.12') && parts.moodChart.includes('stroke-dasharray') && parts.moodChart.includes('avg ${av}') && parts.moodChart.includes('aria-label="Mood over the last 30 days"'), 'moodChart area, dashed average and label');
assert.ok(parts.moodChart.includes('[1,3,5]') && parts.moodChart.includes('viewBox="0 0 300 104"'), 'moodChart grid levels and viewBox');
assert.ok(src.includes("[/^avg (.+)$/,'prom. $1']"), 'avg label has an es rule');
/* routine: icons, grip, muted palette */
const pure = cut('/* TT-PURE-START */', '/* TT-PURE-END */');
const helpers = cut('const TT_ICL={', 'let ttSel=null');
const icnStub = n => '<ic:' + n + '>';
const mk = new Function('ic', 'esc', pure + '\n' + helpers + '\nreturn{TT_ICONS,TT_PAL,TT_TOK,TT_ICL,ttShow,ttIcon,ttInk}');
const T = mk(icnStub, v => String(v).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])));
for (const n of T.TT_ICONS) {
  assert.ok(have.has(n), 'TT_ICONS id is a real line icon: ' + n);
  assert.equal(T.ttIcon(n), icnStub(n));
  assert.ok(T.TT_ICL[n], 'icon name label for ' + n);
}
assert.equal(T.ttIcon('\u{1F41D}'), '\u{1F41D}', 'unknown legacy text is shown as stored');
assert.equal(T.ttIcon('<b>'), '&lt;b&gt;', 'fallback is escaped');
assert.equal(T.ttIcon(undefined), '');
const lin = c => { c /= 255; return c <= .03928 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4; };
const L = h => .2126 * lin(parseInt(h.slice(1, 3), 16)) + .7152 * lin(parseInt(h.slice(3, 5), 16)) + .0722 * lin(parseInt(h.slice(5, 7), 16));
const ratio = (a, b) => { const x = L(a), y = L(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
for (const [, tok] of T.TT_PAL) {
  const sh = T.ttShow(tok);
  assert.ok(T.TT_TOK[tok] && /^#[0-9A-F]{6}$/i.test(sh), 'palette token ' + tok + ' has a hex');
  const ink = T.ttInk(sh);
  assert.ok(ratio(sh, ink == '#fff' ? '#ffffff' : ink) >= 4.5, 'ink contrast >= 4.5 on ' + sh);
}
assert.equal(T.ttShow('#123456'), '#123456', 'unknown colour falls back');
assert.ok(parts.ttView.includes("ic('grip')") && parts.ttView.includes('ttIcon(b.icon)') && parts.ttView.includes('ttShow(b.color)') && parts.ttView.includes('ttShow(p[1])'), 'ttView uses grip, ttIcon and ttShow');
assert.ok(parts.ttView.includes('Math.max(ttPx(b.e-b.s),24)'), 'min block height 24');
assert.ok(parts.ttView.includes('class="ttt"') && parts.ttView.includes('class="ttx"') && parts.ttView.includes('data-v="${i}"') && parts.ttView.includes('data-v="${p[1]}"'), 'ttView keeps .ttt in .ttx and stored data-v values');
assert.ok(/\.ttb\{[^}]*border-radius:8px/.test(src) && !src.includes('.ttb.sel{'), '.ttb 8px radius, no selection outline (the editor is a sheet)');
assert.ok(src.includes('border-top:2px solid var(--err-fg)') && !/#E53935/i.test(src), 'now line uses the err token');
assert.ok(!/\.ttx small\{[^}]*opacity/.test(src), '.ttx small has no opacity');
/* checkbox + habit grid CSS, light and dark tick pair */
assert.ok(src.includes('.pl input[type=checkbox]:not([data-a=hday]){-webkit-appearance:none;appearance:none;'), 'own checkbox scoped to .pl');
assert.ok(src.includes('.pl .hb i.ok{background:var(--olv-t)}'), 'habit grid uses the olive token');
const tickRules = src.split('\n').filter(l => /\.pl input\[type=checkbox\]:not\(\[data-a=hday\]\):checked\{/.test(l));
assert.equal(tickRules.length, 3, 'light tick plus the two dark pair rules');
assert.equal(tickRules[1].match(/background-image:url\(.*\)\}/)[0], tickRules[2].match(/background-image:url\(.*\)\}/)[0], 'dark pair rules identical');
console.log('planner-icons ok');
