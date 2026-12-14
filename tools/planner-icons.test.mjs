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
  assert.ok(parts[n].length > 300, n + ' slice too short');
}
/* the dashboard keeps the MOODS emoji and the habits default (6b), so check it without those */
for (const [n, code] of Object.entries(parts)) {
  const c = n == 'dashboard' ? code.replace("'✅'", "''") : code;
  const m = c.match(EMOJI);
  assert.equal(m, null, n + ' still contains an emoji or glyph: ' + (m && m[0]));
  assert.ok(!/\\u(2715|D83D|DCC5|23F0|2713)/i.test(code), n + ' has a glyph escape');
  assert.ok(!/font-weight:\s*700/.test(code), n + ' has font-weight:700');
  assert.ok(!code.includes('<linearGradient'), n + ' has a gradient');
}
const icn = src.slice(src.indexOf('const ICN={'), src.indexOf('function ic(n,c)'));
const have = new Set([...icn.matchAll(/^'?([\w-]+)'?:'/gm)].map(x => x[1]));
for (const [n, code] of Object.entries(parts)) {
  for (const m of code.matchAll(/\bic\(([^)]*)\)/g)) for (const q of m[1].matchAll(/'([\w-]+)'/g)) if (q[1] != 'ib' && q[1] != 'ok') assert.ok(have.has(q[1]), n + ': missing icon ' + q[1]);
}
for (const k of ['plan', 'bell', 'check', 'x', 'circle-check', 'pencil']) assert.ok(parts.tasks.includes("ic('" + k + "'"), 'tasks uses the ' + k + ' icon');
for (const n of ['notes', 'bookmarks', 'calendar']) assert.ok(parts[n].includes("ic('pencil'"), n + ' Edit uses the pencil icon');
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
console.log('planner-icons ok');
