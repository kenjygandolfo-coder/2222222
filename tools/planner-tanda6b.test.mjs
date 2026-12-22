/* Dev-only test for the Planner UI fixes (tanda 6b, forma-v183): empty-state buttons, title rows, quiet Delete with a 6 second Undo toast,
   habit week strip and streak label, mood grid, month grid calendar, task form (due row, reminder select, pinned footer), habit icon picker,
   bookmark and note layouts. Real boot of the page script in a vm with a small DOM stub; renders in en and es. Run: node tools/planner-tanda6b.test.mjs */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const js = html.split('<script>').pop().split('</script>')[0];
const css = html.slice(html.indexOf('<style'), html.indexOf('</style>'));
let n = 0;
const t = (name, f) => { try { f() } catch (e) { e.message = name + ': ' + e.message; throw e } n++ };
const ta = async (name, f) => { try { await f() } catch (e) { e.message = name + ': ' + e.message; throw e } n++ };

/* ---- boot harness ---- */
function boot(state, lang) {
  const store = { forma1: state ? JSON.stringify(state) : null }, sess = {};
  const hist = [{ state: null }]; let hi = 0;
  const errs = [], cerr = [], toasts = [], listeners = {}, reg = {};
  const mk = () => { const f = function () {}; const p = new Proxy(f, { get(_, k) { if (k === Symbol.toPrimitive) return () => ''; if (k === 'then') return undefined; if (k === 'length') return 0; if (['innerHTML', 'textContent', 'value', 'className', 'id', 'nodeValue'].includes(k)) return ''; if (k === 'hidden') return true; if (k === 'dataset') return {}; if (k === 'style') return {}; if (k === 'matches') return false; if (k === 'forEach') return () => {}; return p }, set() { return true }, apply() { return p }, construct() { return p } }); return p };
  const stub = mk();
  const cl = { toggle() {}, add() {}, remove() {}, contains() { return false } };
  const rec = id => reg[id] || (reg[id] = { id, innerHTML: '', textContent: '', className: '', hidden: true, checked: false, style: {}, classList: cl, dataset: {}, querySelector: () => null, querySelectorAll: () => [], offsetHeight: 0 });
  rec('main'); rec('cfm'); rec('cfmt'); rec('cfmb'); rec('cfmyes'); rec('cfmx'); rec('cfmxw'); rec('toast'); rec('ob');
  const q = s => /^#[\w-]+$/.test(s) && reg[s.slice(1)] ? reg[s.slice(1)] : s == 'header h1 .brand' || s == '.subtabs' ? null : stub;
  const doc = new Proxy({ documentElement: { dataset: {}, classList: cl, style: {}, lang: 'en' }, body: stub, addEventListener(e, f) { (listeners[e] = listeners[e] || []).push(f) }, getElementById: id => reg[id] || null, querySelector: q, querySelectorAll: () => [], createElement: () => stub, createTextNode: () => stub, createTreeWalker: () => ({ nextNode: () => null }) }, { get: (o, k) => k in o ? o[k] : stub });
  const win = { addEventListener(e, f) { (listeners['w:' + e] = listeners['w:' + e] || []).push(f) }, scrollTo() {}, matchMedia: () => ({ matches: false, addEventListener() {}, addListener() {} }), history: null, location: { reload() { win.__reloaded = 1 }, search: '', hash: '', href: '' }, navigator: { language: lang || 'en', serviceWorker: undefined }, localStorage: { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = v }, removeItem: k => { delete store[k] } }, sessionStorage: { getItem: k => sess[k] ?? null, setItem: (k, v) => { sess[k] = v }, removeItem: k => { delete sess[k] } }, scrollY: 0, scrollBy() {}, innerWidth: 400, innerHeight: 800, setTimeout: (f, ms) => { if (!ms) Promise.resolve().then(f); return 0 }, clearTimeout() {}, setInterval: () => 0, clearInterval() {}, requestAnimationFrame: () => 0 };
  win.history = { get state() { return hist[hi].state }, pushState(s) { hist.length = hi + 1; hist.push({ state: JSON.parse(JSON.stringify(s)) }); hi++ }, replaceState(s) { hist[hi] = { state: JSON.parse(JSON.stringify(s)) } }, back() {}, go() {} };
  const con = { log() {}, warn() {}, error: (...a) => cerr.push(a) };
  const ctx = vm.createContext(Object.assign({ document: doc, window: win, console: con, Date, Math, JSON, Intl, Promise, URL, Blob: function () {}, MutationObserver: function () { this.observe = () => {} }, IntersectionObserver: function () { this.observe = () => {} }, Notification: undefined, fetch: () => Promise.resolve({}), alert() {}, confirm: () => true, prompt: () => '', screen: {}, getComputedStyle: () => ({ getPropertyValue: () => '' }), CSS: { supports: () => false }, performance: { now: () => 0 }, structuredClone }, win));
  ctx.self = ctx;
  const probe = '\n;globalThis.__t={S:()=>S,save,render,go,goSection,goSub,setLang:l=>{LANG=l;applyLang()},sec:()=>sec,ts,fmtD,fmtDs,tdraft:()=>tdraft,remCompute,remMode,monthCells,monthShift,UNDO:()=>UNDO,calM:()=>calM,calSel:()=>calSel,hdraft:()=>hdraft,SH:()=>SH,SHP:()=>SHP};';
  try { vm.runInContext(js + probe, ctx, { filename: 'index.html' }) } catch (e) { errs.push(e) }
  const fire = (type, target, extra) => { const ev = Object.assign({ target, preventDefault() {} }, extra); for (const f of listeners[type] || []) { try { f(ev) } catch (e) { errs.push(e) } } };
  const click = (a, o = {}) => { const bt = { dataset: Object.assign({ a }, o), classList: { contains: () => false }, id: '' }; bt.closest = () => bt; bt.parentNode = { querySelector: () => null, querySelectorAll: () => [] }; const ev = { target: { closest: s => (s == 'button' || s == '[data-a="' + a + '"]' ? bt : null), classList: { contains: () => false } }, preventDefault() {}, composedPath: () => [] }; for (const f of listeners.click || []) { try { f(ev) } catch (e) { errs.push(e) } } };
  const flush = () => new Promise(r => setImmediate(r));
  return { T: ctx.__t, ctx, errs, cerr, store, sess, reg, fire, click, flush, main: () => reg.main.innerHTML };
}
const base = o => Object.assign({ p: { sex: 'm', w: 80, wu: 'kg', h: 180, hu: 'cm', age: 30, act: 1.55, goal: 'maint', pct: 0, kcal: 0, mode: 'pct', name: 'Ana' }, mods: { health: true, finance: true, planner: true }, sec: 'planner', subOf: { planner: 'dashboard' }, done: true, nid: 100 }, o);
/* The editors are sheet panels now: sheet(bt) is the open panel's body plus its fixed foot. */
const sheet = bt => { const L = bt.T.SH(); assert.ok(L, 'a sheet is open'); const r = bt.T.SHP()[L.id].render(L.view, L); return r.body + (r.foot || '') };
const pad = x => String(x).padStart(2, '0');
const key = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const TK = key(new Date());
const day = k => { const d = new Date(TK + 'T00:00'); d.setDate(d.getDate() + k); return key(d) };
const open = (bt, lang, sub) => { if (lang == 'es') bt.T.setLang('es'); bt.T.goSection('planner'); bt.T.goSub(sub); return bt.main() };
const full = () => base({
  tasks: [{ id: 1, title: 'Pay rent', desc: '', prio: 'high', due: day(1), remind: day(0) + 'T09:00', done: false, created: 1, subtasks: [{ t: 'Call', done: true }, { t: 'Send', done: false }] }],
  notes: [{ id: 2, title: 'Idea', body: 'text', created: 1, updated: 1 }],
  habits: [{ id: 3, name: 'Run', icon: 'flame', created: 1, log: { [TK]: true, [day(-1)]: true, [day(-2)]: true } }, { id: 4, name: 'Read', icon: '\u{1F4DA}', created: 2, log: {} }],
  bookmarks: [{ id: 5, url: 'https://a.example/x', title: 'A', desc: '', tag: '', created: 1, updated: 1 }],
  events: [{ id: 6, title: 'Dentist', date: TK, time: '10:00', desc: '' }, { id: 7, title: 'Trip', date: day(40), time: '', desc: '' }],
  journal: { [TK]: { mood: 4, text: 'fine', updated: 1 } },
  wt: { [day(-3)]: 80 }, ms: { [day(-3)]: { waist: 80 } },
});

for (const lang of ['en', 'es']) {
  const L = (en, es) => lang == 'es' ? es : en;
  t('dashboard empty state: Add task, the + menu for habit, event and note, no View all (' + lang + ')', () => {
    const bt = boot(base({}), lang); const m = open(bt, lang, 'dashboard');
    assert.ok(m.includes('data-a="dadd" data-v="task"') && m.includes('data-a="pdq"'), 'Add task and the + button');
    assert.ok(!m.includes('data-sub="calendar">View all') && !m.includes('Upcoming ('), 'no Upcoming row when empty');
    bt.click('dadd', { v: 'task' }); assert.equal(bt.T.sec(), 'planner'); assert.ok(sheet(bt).includes('id="tk_title"'), 'opens the new task sheet');
    for (const [v, id] of [['habit', 'hk_name'], ['event', 'ev_title'], ['note', 'nk_title']]) {
      bt.T.goSub('dashboard'); bt.click('pdq'); assert.ok(bt.main().includes('data-a="dadd" data-v="' + v + '"'), 'menu has ' + v);
      bt.click('dadd', { v }); assert.ok(sheet(bt).includes('id="' + id + '"'), v + ' sheet');
    }
    assert.deepEqual(bt.errs, []);
  });
  t('dashboard with content has Open calendar and the Mood tile, and no Upcoming, View all or Habits and Next event tiles (' + lang + ')', () => {
    const bt = boot(full(), lang); const m = open(bt, lang, 'dashboard');
    assert.ok(m.includes('data-a="calopen"') && !m.includes('data-sub="calendar">View all') && !m.includes('Upcoming ('), 'Open calendar, no Upcoming');
    assert.ok(m.includes('class="tdh" data-sub="journal"') && !m.includes('class="tdh" data-sub="habits"') && !m.includes('class="tdh" data-sub="calendar"'), 'only the Mood tile');
    assert.ok(m.includes('data-a="dadd" data-v="task"') && !m.includes('data-v="habit"') && !m.includes('data-v="event"'), 'only Add task until the menu opens');
    assert.deepEqual(bt.errs, []);
  });
  t('every tab starts with a title row and a labelled icon button (' + lang + ')', () => {
    const bt = boot(full(), lang);
    for (const [sub, a, lbl] of [['tasks', 'tnew', 'New task'], ['notes', 'nnew', 'New note'], ['habits', 'hnew', 'New habit'], ['bookmarks', 'bmnew', 'New bookmark'], ['calendar', 'evnew', 'New event']]) {
      const m = open(bt, lang, sub);
      assert.ok(m.includes('<div class="pl-title"><h2>'), sub + ' title row');
      assert.ok(m.includes('class="btn p ibtn pl-add" data-a="' + a + '" aria-label="' + lbl + '"'), sub + ' icon button');
      assert.ok(!m.includes('<div class="card"><div class="pl-hd pl-end">'), sub + ' no full-width button card');
    }
    assert.ok(/\.pl \.pl-add\{[^}]*width:44px[^}]*height:44px/.test(css), '44px icon button');
  });
  t('cards have no Edit or Delete buttons; only the Journal editor keeps its quiet danger Delete (' + lang + ')', () => {
    const bt = boot(full(), lang);
    for (const [sub, a, e] of [['tasks', 'tdel', 'tedit'], ['notes', 'ndel', 'nedit'], ['habits', 'hdel', 'hedit'], ['bookmarks', 'bmdel', 'bmedit'], ['calendar', 'evdel', 'evedit']]) {
      const m = open(bt, lang, sub);
      assert.ok(!m.includes('data-a="' + a + '"') && !m.includes('pl-del'), sub + ' no Delete on the card');
      assert.ok(!/class="btn[^"]*"[^>]*data-a="[a-z]*edit"/.test(m), sub + ' no Edit button on the card');
      assert.ok(m.includes('<button type="button" class="pl-open" data-a="' + e + '" data-id="'), sub + ' title is a button');
    }
    const mj = open(bt, lang, 'journal'); assert.ok(mj.includes('class="btn t pl-del" data-a="jdel" data-d="' + TK + '"'), 'journal editor keeps its Delete');
    assert.ok(/\.pl \.btn\.pl-del\{[^}]*color:var\(--err-fg\)/.test(css), 'danger colour');
    assert.ok(!/class="btn s t" data-a="(tdel|ndel|hdel|bmdel|evdel)"/.test(js), 'no loud delete left');
  });
  t('mood buttons: five column grid, 64px tall, 12px label, selected ring (' + lang + ')', () => {
    const bt = boot(full(), lang); const m = open(bt, lang, 'journal');
    assert.equal((m.match(/class="btn pl-mf/g) || []).length, 5);
    assert.ok(m.includes('Awful') && m.includes('Great')); if (lang == 'es') assert.equal(bt.T.ts('Awful'), 'Muy mal');
    assert.ok(/\.pl \.seg\.pl-mfs\{[^}]*grid-template-columns:repeat\(5,minmax\(0,1fr\)\)/.test(css));
    assert.ok(/\.pl \.seg\.pl-mfs \.btn\.pl-mf\{[^}]*min-height:64px/.test(css) && /\.pl-mfl\{[^}]*font-size:12px/.test(css));
    assert.ok(/\.pl-mf\.on[^{]*\{[^}]*box-shadow:0 0 0 1\.5px var\(--acc\)/.test(css), 'ring');
  });
  t('habits: week strip, streak label, Mark done button, icon (' + lang + ')', () => {
    const bt = boot(full(), lang); const m = open(bt, lang, 'habits');
    assert.equal((m.match(/class="pl-day/g) || []).length, 14, 'seven day controls per habit');
    assert.ok(m.includes('<span class="pl-dw">') && m.includes('<span class="pl-dn">') && m.includes('aria-pressed="true"') && m.includes('aria-pressed="false"'));
    assert.ok(m.includes(L('3-day streak', 'Racha de 3 días')), 'streak label');
    assert.ok(m.includes('class="btn s pl-mark on" data-a="htog" data-id="3" aria-pressed="true"') && m.includes('class="btn p pl-mark" data-a="htog" data-id="4" aria-pressed="false"'), 'Mark done is a state button');
    assert.ok(!/type="checkbox"[^>]*data-a="(htog|hday)"/.test(m), 'no bare checkbox');
    assert.ok(/\.pl \.pl-day\{[^}]*min-height:44px/.test(css) && /\.pl-day\.cur \.pl-dc\{[^}]*box-shadow/.test(css) && /\.pl-day\.on \.pl-dc\{[^}]*background:var\(--olv-t\)/.test(css));
    assert.ok(m.includes('class="ic"') && m.includes('📚'), 'legacy emoji kept as text, line icon for the others');
    const before = JSON.stringify(bt.T.S().habits[1].log); bt.click('htog', { id: '4' }); assert.ok(bt.T.S().habits[1].log[TK], 'mark done'); bt.click('htog', { id: '4' }); assert.equal(JSON.stringify(bt.T.S().habits[1].log), before);
    bt.click('hday', { id: '4', d: day(-2) }); assert.ok(bt.T.S().habits[1].log[day(-2)]);
    assert.deepEqual(bt.errs, []);
  });
  t('habit form uses the icon picker and keeps a legacy emoji (' + lang + ')', () => {
    const bt = boot(full(), lang); open(bt, lang, 'habits');
    bt.click('hedit', { id: '4' }); let m = sheet(bt);
    assert.ok(!m.includes('Emoji') && (m.match(/data-a="hicon"/g) || []).length == 14);
    assert.ok(m.includes('id="hk_icon" value="📚"') && m.includes('Saved icon'), 'legacy kept');
    bt.reg.hk_icon = { get value() { return bt.T.hdraft().icon } }; bt.reg.hk_name = { get value() { return bt.T.hdraft().name } };
    bt.click('hicon', { v: 'heart' }); assert.equal(bt.T.hdraft().icon, 'heart'); m = sheet(bt);
    assert.ok(m.includes('supib on'), 'selected'); assert.ok(!m.includes('Saved icon'), 'legacy hint gone once replaced');
    bt.click('hicon', { v: 'heart' }); assert.equal(bt.T.hdraft().icon, '', 'tap again clears');
  });
  t('tasks: one control per subtask, form has due row with Clear, reminder select, pinned footer (' + lang + ')', () => {
    const bt = boot(full(), lang); let m = open(bt, lang, 'tasks');
    assert.ok(!m.includes('circle-check') && m.includes('class="tsub"'), 'one control per subtask');
    assert.ok(/\.pl \.tsub\{[^}]*min-height:44px/.test(css));
    assert.ok(!/\d{4}-\d\d-\d\dT\d\d:\d\d/.test(m.replace(/value="[^"]*"/g, '')), 'no raw ISO reminder text');
    bt.click('tedit', { id: '1' }); m = sheet(bt);
    assert.ok(/<div class="pl-duer"><div class="dp" data-fut="1">[\s\S]*?data-a="tdueclr">Clear<\/button><\/div>/.test(m), 'Clear sits inside the due row');
    assert.ok(!m.includes('datetime-local'), 'no raw browser datetime control');
    const sel = m.match(/<select id="tk_rm"[\s\S]*?<\/select>/)[0];
    assert.deepEqual([...sel.matchAll(/value="(\w+)"/g)].map(x => x[1]), ['none', 'due', '1h', '1d', 'custom']);
    assert.ok(m.indexOf('data-a="tsave"') > m.indexOf('id="tk_newsub"') && m.includes('<button class="btn p" data-a="tsave">') && m.includes('<button class="btn s" data-a="tcancel">'), 'Save primary and Cancel secondary in the fixed foot');
    assert.ok(m.includes('<button class="btn shd" data-a="tdel" data-id="1">'), 'Delete is the danger button of the foot');
    assert.ok(/\.shf\{[^}]*flex:none/.test(css), 'the sheet foot is fixed');
    bt.click('tcancel'); bt.T.goSub('tasks'); bt.click('tnew'); m = sheet(bt); assert.ok(m.includes('No due date') && !m.includes('data-a="tdueclr"'));
    assert.ok(/<option value="due" disabled>/.test(m), 'relative reminders need a due date');
    assert.deepEqual(bt.errs, []);
  });
  t('future due dates and event dates can be picked (' + lang + ')', () => {
    assert.ok(js.includes("${d>mx&&!dp.dataset.fut?'disabled':''}"));
    const bt = boot(full(), lang); open(bt, lang, 'tasks'); bt.click('tnew'); assert.ok(sheet(bt).includes('data-fut="1"'));
    open(bt, lang, 'calendar'); bt.click('evnew'); assert.ok(sheet(bt).includes('data-fut="1"'));
  });
  t('calendar: month grid with dots, today ring, day selection, month buttons (' + lang + ')', () => {
    const bt = boot(full(), lang); let m = open(bt, lang, 'calendar');
    assert.equal([...m.matchAll(/data-a="calday"/g)].length, 7, 'starts on the week strip');
    bt.click('calmode'); m = bt.main();
    const cells = [...m.matchAll(/class="pl-cald[^"]*" data-a="calday" data-d="([\d-]+)"/g)].map(x => x[1]);
    assert.equal(cells.length, new Date(+TK.slice(0, 4), +TK.slice(5, 7), 0).getDate(), 'one button per day');
    assert.ok(/pl-cald[^"]* tod/.test(m), 'today ring');
    assert.ok(new RegExp('data-d="' + TK + '"[^>]*>\\d+<i aria-hidden="true">').test(m), 'dot on a day with an event');
    if (lang == 'es') for (const k of ['Previous month', 'Next month', 'No events this day', 'Upcoming']) assert.notEqual(bt.T.ts(k), k, 'es: ' + k);
    assert.ok(m.includes('aria-label="Previous month"') && m.includes('data-a="calnext"') && /\.pl-calh \.ibtn\{[^}]*height:44px/.test(css));
    assert.ok(m.includes('Dentist'), 'selected day events shown');
    assert.ok(m.indexOf('<span>Upcoming (') > m.indexOf('pl-calg') && !/data-more="calup" open/.test(m), 'Upcoming list follows the grid, folded');
    const mn = (lang == 'es' ? ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'] : ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'])[+TK.slice(5, 7) - 1];
    assert.ok(m.includes('<b>' + mn + ' ' + TK.slice(0, 4) + '</b>'), 'month title');
    bt.click('calnext'); assert.equal(bt.T.calM(), bt.T.monthShift(TK.slice(0, 7), 1)); bt.click('calprev'); bt.click('calprev'); assert.equal(bt.T.calM(), bt.T.monthShift(TK.slice(0, 7), -1));
    bt.click('calday', { d: day(40) }); m = bt.main(); assert.equal(bt.T.calSel(), day(40)); assert.ok(m.includes('Trip')); assert.equal(bt.T.calM(), day(40).slice(0, 7));
    bt.click('evnew'); assert.ok(sheet(bt).includes('id="ev_title"'), 'creating events still works');
    assert.ok(sheet(bt).includes('value="' + day(40) + '"'), 'new event starts on the selected day');
    assert.deepEqual(bt.errs, []);
  });
  t('calendar: pending dated tasks get a ring marker and a checkbox row, done tasks do not, events are not repeated in Upcoming (' + lang + ')', () => {
    const st = full(), d9 = day(9), d10 = day(10);
    st.tasks = [{ id: 71, title: 'Pay rent', desc: '', prio: 'med', due: d9, done: false, created: 1, subtasks: [] }, { id: 72, title: 'Old chore', desc: '', prio: 'med', due: d9, done: true, created: 2, subtasks: [] }, { id: 73, title: 'Only task', desc: '', prio: 'med', due: d10, done: false, created: 3, subtasks: [] }];
    st.events = (st.events || []).concat([{ id: 81, title: 'Gala', date: d9, time: '', desc: '' }, { id: 82, title: 'Later gala', date: day(11), time: '', desc: '' }]);
    const bt = boot(st, lang); let m = open(bt, lang, 'calendar'); bt.click('calday', { d: d9 }); m = bt.main();
    const cell = d => m.match(new RegExp('<button[^>]*data-d="' + d + '"[^>]*>.*?</button>'))[0];
    assert.ok(cell(d9).includes('<i class="pt" aria-hidden="true"></i>') && /aria-label="[^"]*(1 task due|1 tarea pendiente)/.test(cell(d9)), 'ring marker and text alternative on the day');
    assert.ok(cell(d9).includes('<i aria-hidden="true"></i>'), 'event dot stays separate');
    const sec = m.slice(m.indexOf('pl-calg'), m.indexOf('<span>Upcoming (')), up = m.slice(m.indexOf('<span>Upcoming ('));
    assert.ok(sec.indexOf('Gala') > 0 && sec.indexOf('Pay rent') > sec.indexOf('Gala'), 'events first, then tasks');
    assert.ok(sec.includes('data-a="ttog" data-id="71"') && sec.includes('data-a="tedit" data-id="71"'), 'checkbox and title button');
    assert.ok(/data-id="72"[^>]* checked/.test(sec) && cell(d9).includes('aria-label') && !/2 tasks due|2 tareas/.test(cell(d9)), 'done task is listed checked in the day panel and not counted on the strip');
    assert.ok(!up.includes('>Gala<') && up.includes('Later gala'), 'selected day event not repeated in Upcoming');
    assert.ok(!sec.includes('No events this day'));
    assert.ok(!/data-more="calup" open/.test(m), 'Upcoming stays folded');
    bt.click('calday', { d: d10 }); m = bt.main(); assert.ok(m.includes('Only task') && m.includes('data-a="ttog" data-id="73"'), 'task-only day lists the task');
    bt.click('calday', { d: day(5) }); m = bt.main(); assert.ok(m.includes('No events this day'), 'empty day keeps the empty text');
    if (lang == 'es') assert.notEqual(bt.T.ts('No other upcoming events'), 'No other upcoming events');
    bt.click('calday', { d: d9 }); bt.T.S().tasks[0].done = true; bt.T.save(); bt.T.render(); m = bt.main(); assert.ok(!cell(d9).includes('class="pt"'), 'marker gone when the task is done');
    assert.deepEqual(bt.errs, []);
  });
  t('bookmarks: Open is a plain button beside the title button, URL is muted text; notes editor has a pinned footer (' + lang + ')', () => {
    const bt = boot(full(), lang); let m = open(bt, lang, 'bookmarks');
    assert.ok(m.includes('<span class="mut pl-ot pl-url">https://a.example/x</span>') && !/<a [^>]*>https:\/\/a\.example/.test(m), 'URL is not a link');
    assert.ok(/<a class="btn s" href="https:\/\/a\.example\/x"[^>]*>/.test(m) && !m.includes('text-decoration:underline'), 'Open is a plain button');
    assert.ok(m.indexOf('data-a="bmedit"') < m.indexOf('href="https://a.example/x" target') && !m.includes('data-a="bmdel"'), 'Open stays outside the title button, Delete is gone');
    assert.ok(/<button type="button" class="pl-open"[^>]*>(?:(?!<\/button>)[\s\S])*https:\/\/a\.example\/x(?:(?!<\/button>)[\s\S])*<\/button>/.test(m) && !/<button[^>]*pl-open[^>]*>(?:(?!<\/button>)[\s\S])*<(a|button|input) /.test(m), 'title button holds the text and nests no control');
    bt.click('bmedit', { id: '5' }); m = sheet(bt); assert.ok(m.includes('data-a="bmsave"') && m.includes('data-a="bmdel" data-id="5"'));
    bt.click('bmcancel'); open(bt, lang, 'notes'); bt.click('nedit', { id: '2' }); m = sheet(bt);
    assert.ok(m.includes('<button class="btn p" data-a="nsave">') && m.includes('<button class="btn s" data-a="ncancel">'), 'Save primary, Cancel secondary');
    assert.ok(m.includes('<button class="btn shd" data-a="ndel" data-id="2">'), 'Delete is the danger button of the foot');
    assert.deepEqual(bt.errs, []);
  });
}

t('reminder helpers', () => {
  const T = boot(base({})).T;
  assert.equal(T.remCompute('none', '2026-03-10'), ''); assert.equal(T.remCompute('due', ''), '');
  assert.equal(T.remCompute('due', '2026-03-10'), '2026-03-10T09:00'); assert.equal(T.remCompute('1h', '2026-03-10'), '2026-03-10T08:00'); assert.equal(T.remCompute('1d', '2026-03-01'), '2026-02-28T09:00');
  assert.equal(T.remCompute('custom', '', '2026-04-02', '18:30'), '2026-04-02T18:30'); assert.equal(T.remCompute('custom', '', ''), '');
  assert.equal(T.remMode('2026-03-10', ''), 'none'); assert.equal(T.remMode('2026-03-10', '2026-03-09T09:00'), '1d'); assert.equal(T.remMode('2026-03-10', '2026-03-10T09:00'), 'due'); assert.equal(T.remMode('2026-03-10', '2026-01-01T07:15'), 'custom');
});
t('saving a task stores the chosen reminder; clearing the due date drops a relative reminder', () => {
  const bt = boot(base({})); bt.T.goSection('planner'); bt.T.goSub('tasks'); bt.click('tnew');
  const f = v => ({ value: v, style: {}, dataset: {}, classList: { toggle() {}, add() {}, remove() {}, contains() { return false } } });
  bt.reg.tk_title = f('Pay'); bt.reg.tk_rm = f('1d'); bt.reg.tk_newsub = f(''); bt.reg.tk_desc = f('');
  Object.assign(bt.T.tdraft(), { due: '2026-05-10', rmode: '1d' }); bt.click('tsave');
  const tk = bt.T.S().tasks[0]; assert.equal(tk.title, 'Pay'); assert.equal(tk.remind, '2026-05-09T09:00'); assert.equal(tk.due, '2026-05-10');
  bt.click('tedit', { id: String(tk.id) }); assert.equal(bt.T.tdraft().rmode, '1d'); bt.click('tdueclr'); assert.equal(bt.T.tdraft().rmode, 'none');
  assert.deepEqual(bt.errs, []);
});

await ta('Delete shows a toast with Undo for 6 seconds and Undo restores the item at its place', async () => {
  assert.ok(js.includes("t.className='on act';clearTimeout(toast.t);toast.t=setTimeout(()=>t.className='',6000)"), 'six seconds');
  assert.ok(/#toast\.act\{pointer-events:auto/.test(css), 'the Undo button can be tapped');
  const cases = [['tdel', { id: '1' }, S => S.tasks, 'planner', 'tasks'], ['ndel', { id: '2' }, S => S.notes, 'planner', 'notes'], ['hdel', { id: '3' }, S => S.habits, 'planner', 'habits'], ['bmdel', { id: '5' }, S => S.bookmarks, 'planner', 'bookmarks'], ['evdel', { id: '6' }, S => S.events, 'planner', 'calendar'], ['jdel', { d: TK }, S => Object.keys(S.journal), 'planner', 'journal'], ['wdel', { d: day(-3) }, S => Object.keys(S.wt), 'health', 'tracking'], ['mdel', { d: day(-3) }, S => Object.keys(S.ms), 'health', 'tracking']];
  for (const lang of ['en', 'es']) for (const [a, o, get, sec, sub] of cases) {
    const bt = boot(full(), lang); if (lang == 'es') bt.T.setLang('es'); bt.T.goSection(sec); bt.T.goSub(sub);
    const before = JSON.stringify(get(bt.T.S())); const len = get(bt.T.S()).length;
    bt.click(a, o); await bt.flush();
    assert.ok(get(bt.T.S()).length < len, a + ' removed');
    assert.equal(bt.reg.toast.className, 'on act', a + ' toast has an action');
    assert.ok(bt.reg.toast.innerHTML.includes('data-a="tundo"') && bt.reg.toast.innerHTML.includes(lang == 'es' ? 'Deshacer' : 'Undo'), a + ' Undo button');
    assert.ok(bt.T.UNDO().length >= 1, a + ' kept in Undo history');
    bt.click('tundo', { tok: (/data-tok="([^"]+)"/.exec(bt.reg.toast.innerHTML) || [])[1] }); assert.equal(JSON.stringify(get(bt.T.S())), before, a + ' restored in place');
    assert.deepEqual(bt.errs, [], a);
  }
});
console.log('planner tanda 6b ok (' + n + ')');

for (const lang of ['en', 'es']) {
  t('tapping a card title opens its edit sheet (' + lang + ')', () => {
    for (const [sub, e, id, sid, fld] of [['tasks', 'tedit', '1', 'ptk', 'id="tk_title"'], ['notes', 'nedit', '2', 'pnt', 'id="nk_title"'], ['habits', 'hedit', '4', 'phb', 'id="hk_name"'], ['bookmarks', 'bmedit', '5', 'pbm', 'id="bm_url"'], ['calendar', 'evedit', '6', 'pev', 'id="ev_title"']]) {
      const bt = boot(full(), lang), m = open(bt, lang, sub);
      const mm = new RegExp('<button type="button" class="pl-open" data-a="' + e + '" data-id="(\\d+)"').exec(m);
      assert.ok(mm && mm[1] == id, sub + ' card button carries data-a and data-id');
      bt.click(mm[0].match(/data-a="([^"]+)"/)[1], { id: mm[1] });
      assert.equal(bt.T.SH().id, sid, sub + ' sheet'); assert.ok(sheet(bt).includes(fld), sub + ' edit form');
      assert.deepEqual(bt.errs, []);
    }
  });
  t('fmtDs: Today, Yesterday, Tomorrow, same year short, other year like fmtD (' + lang + ')', () => {
    const bt = boot(base({}), lang); if (lang == 'es') bt.T.setLang('es');
    const f = bt.T.fmtDs, es = lang == 'es';
    assert.equal(f(TK), es ? 'Hoy' : 'Today'); assert.equal(f(day(-1)), es ? 'Ayer' : 'Yesterday'); assert.equal(f(day(1)), es ? 'Mañana' : 'Tomorrow');
    const yr = TK.slice(0, 4), far = [yr + '-01-10', yr + '-06-15', yr + '-11-20'].find(k => Math.abs(new Date(k + 'T00:00') - new Date(TK + 'T00:00')) > 2 * 864e5);
    const exp = new Date(far + 'T00:00').toLocaleDateString(es ? 'es' : 'en-US', { weekday: 'short', month: 'short', day: 'numeric' });
    assert.equal(f(far), exp); assert.ok(!f(far).includes(yr), 'no year this year');
    if (!es) assert.ok(/^(Mon|Tue|Wed|Thu|Fri|Sat|Sun), [A-Z][a-z]{2} \d{1,2}$/.test(f(far)), 'Sat, Dec 19 shape: ' + f(far));
    const other = (+yr + 1) + '-03-05'; assert.equal(f(other), bt.T.fmtD(other)); assert.ok(f(other).includes(String(+yr + 1)));
    assert.equal(bt.T.fmtD(far), new Date(far + 'T00:00').toLocaleDateString(es ? 'es' : 'en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' }), 'fmtD unchanged');
  });
  t('lists and dashboard show short dates (' + lang + ')', () => {
    const bt = boot(full(), lang); const L = (en, es) => lang == 'es' ? es : en;
    let m = open(bt, lang, 'tasks'); assert.ok(m.includes(L('Tomorrow', 'Mañana')), 'task due tomorrow');
    m = open(bt, lang, 'calendar'); assert.ok(m.includes(L('Today', 'Hoy') + ' · 10:00'), 'event today');
    m = open(bt, lang, 'dashboard'); assert.ok(m.includes(L('Today', 'Hoy') + ' · 10:00'), 'dashboard event');
    bt.T.S().tasks[0].due = day(-1); bt.T.save(); m = open(bt, lang, 'dashboard'); assert.ok(m.includes(L('Yesterday', 'Ayer')), 'dashboard overdue task');
  });
}

for (const lang of ['en', 'es']) {
  await ta('journal history cards have no Edit or Delete; tapping one loads its day into the editor; editor Delete offers Undo (' + lang + ')', async () => {
    const old = day(-5), es = lang == 'es', st = full(); st.journal[old] = { mood: 2, text: 'x'.repeat(200) + ' old entry', updated: 1 };
    const bt = boot(st, lang), m = open(bt, lang, 'journal');
    const cards = [...m.matchAll(/<div class="card"><button type="button" class="pl-open" data-a="jedit" data-d="([\d-]+)" aria-label="([^"]*)">(.*?)<\/button><\/div>/g)];
    assert.equal(cards.length, 2, 'both history entries are cards with one open button');
    for (const c of cards) { assert.ok(!/data-a="jdel"|>Edit<|>Delete<|Editar<|Eliminar<|Borrar</.test(c[0]), 'no Edit or Delete in card'); assert.ok(!/<button/.test(c[3]), 'no nested button'); assert.ok(c[0].includes('chip mood-v'), 'mood chip stays'); assert.ok(c[2].startsWith('Edit entry of ' + bt.T.fmtD(c[1])), 'aria-label names the date') }
    assert.ok(!m.includes('pl-act'), 'no action row in the Journal view');
    const oc = cards.find(c => c[1] == old); assert.ok(oc[0].includes('x'.repeat(120) + '…') && !oc[0].includes('x'.repeat(121)), 'preview cut at 120');
    bt.click('jedit', { d: old }); const m2 = bt.main();
    assert.ok(m2.includes('data-a="jdel" data-d="' + old + '"'), 'editor now holds the old day with its Delete');
    assert.ok(m2.includes('old entry'), 'its text is in the editor');
    bt.click('jdel', { d: old }); assert.ok(!(old in bt.T.S().journal), 'deleted'); await bt.flush(); assert.equal(bt.reg.toast.className, 'on act');
    assert.ok(bt.reg.toast.innerHTML.includes('data-a="tundo"') && bt.reg.toast.innerHTML.includes(es ? 'Deshacer' : 'Undo'));
    bt.click('tundo', { tok: (/data-tok="([^"]+)"/.exec(bt.reg.toast.innerHTML) || [])[1] }); assert.ok(old in bt.T.S().journal, 'Undo restores');
    if (es) assert.ok(bt.T.ts('Edit entry of ' + bt.T.fmtD(old)).startsWith('Editar entrada del '), 'ES aria-label');
    assert.deepEqual(bt.errs, []);
  });
}
console.log('planner-tanda6b extras ok');
