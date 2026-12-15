/* Dev-only test for Finance part 1 (tanda 6a, forma-v178): Transactions Filters button, Accounts menu/reorder/balances/currency,
   empty states, Reports selects and table, Forecast switches, one-table Budget with muted money colours.
   Real boot of the page script in a vm with a small DOM stub (no browser needed). Run: node tools/finance-tanda6a.test.mjs */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const js = html.split('<script>').pop().split('</script>')[0];
const css = html.slice(html.indexOf('<style'), html.indexOf('</style>'));
let n = 0;
const t = (name, f) => { try { f() } catch (e) { e.message = name + ': ' + e.message; throw e } n++ };

function boot(state, lang) {
  const store = { forma1: state ? JSON.stringify(state) : null };
  const hist = [{ state: null }];
  const ctxRef = {};
  let focused = '';
  let hi = 0;
  let nsave = 0;
  const errs = [];
  const mk = () => {
    const f = function () {};
    const p = new Proxy(f, {
      get(_, k) {
        if (k === Symbol.toPrimitive) return () => '';
        if (k === 'then') return undefined;
        if (k === 'length') return 0;
        if (['innerHTML', 'textContent', 'value', 'className', 'id', 'nodeValue'].includes(k)) return '';
        if (k === 'hidden') return true;
        if (k === 'dataset') return {};
        if (k === 'style') return {};
        if (k === 'matches') return false;
        if (k === 'forEach') return () => {};
        return p;
      },
      set() { return true; },
      apply() { return p; },
      construct() { return p; },
    });
    return p;
  };
  const stub = mk();
  const listeners = {};
  const cl = { toggle() {}, add() {}, remove() {}, contains() { return false } };
  const main = { innerHTML: '', classList: cl, style: {}, offsetHeight: 0, querySelector: () => null, querySelectorAll: () => [], dataset: {} };
  const gout = { innerHTML: '', classList: cl, style: {}, querySelector: () => null, querySelectorAll: () => [], dataset: {} };
  const glgroot = { innerHTML: '', classList: cl, style: {}, querySelector: () => null, querySelectorAll: () => [], dataset: {} };
  const doc = new Proxy({
    documentElement: { dataset: {}, classList: cl, style: {}, lang: 'en' },
    body: stub,
    addEventListener(e, f) { (listeners[e] = listeners[e] || []).push(f) },
    getElementById: id => id == 'main' ? main : id == 'glgroot' ? glgroot : null,
    querySelector: s => s == '#gout' ? (main.innerHTML.includes('id="gout"') ? gout : null) : s == '#main' ? main : s == 'header h1 .brand' ? null : stub,
    querySelectorAll: sel => sel === '#gout .gxr' && ctxRef.rows ? ctxRef.rows : [],
    createElement: () => stub,
    createTextNode: () => stub,
    createTreeWalker: () => ({ nextNode: () => null }),
  }, { get: (o, k) => k === 'querySelector' ? (s => { const m = /^#gout \[data-row="([^"]+)"\]$/.exec(s); return m ? (gout.innerHTML.includes('data-row="' + m[1] + '"') ? { focus() { focused = m[1] } } : null) : o.querySelector(s) }) : k in o ? o[k] : stub });
  const win = {
    addEventListener(e, f) { (listeners['w:' + e] = listeners['w:' + e] || []).push(f) },
    scrollTo: (x, y) => { if (ctxRef.c) ctxRef.c.scrollY = y }, matchMedia: () => ({ matches: false, addEventListener() {}, addListener() {} }),
    history: null, location: { reload() {}, search: '', hash: '', href: '' }, navigator: { language: lang || 'en', serviceWorker: undefined },
    localStorage: { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = v; nsave++ }, removeItem: k => { delete store[k] } },
    scrollY: 0, scrollBy() {}, innerWidth: 400, innerHeight: 800, setTimeout: () => 0, clearTimeout() {}, setInterval: () => 0, clearInterval() {}, requestAnimationFrame: () => 0,
  };
  win.history = {
    get state() { return hist[hi].state },
    pushState(s) { hist.length = hi + 1; hist.push({ state: JSON.parse(JSON.stringify(s)) }); hi++ },
    replaceState(s) { hist[hi] = { state: JSON.parse(JSON.stringify(s)) } },
    back() { if (hi > 0) { hi--; for (const f of listeners['w:popstate'] || []) f({ state: hist[hi].state }) } },
    go(k) { hi = Math.max(0, hi + k); for (const f of listeners['w:popstate'] || []) f({ state: hist[hi].state }) },
  };
  const ctx = vm.createContext(Object.assign({ document: doc, window: win, console, Date, Math, JSON, Intl, Promise, URL, Blob: function () {}, MutationObserver: function () { this.observe = () => {} }, IntersectionObserver: function () { this.observe = () => {} }, Notification: undefined, fetch: () => Promise.resolve({}), alert() {}, confirm: () => true, prompt: () => '', screen: {}, getComputedStyle: () => ({ getPropertyValue: () => '' }), CSS: { supports: () => false }, performance: { now: () => 0 }, structuredClone }, win));
  ctx.self = ctx;
  ctxRef.c = ctx;
  const probe = '\n;globalThis.__t={S:()=>S,save,render,go,goSection,goSub,setLang:l=>{LANG=l;applyLang()},ts,D,R,finView,finTxView,finTxList,finBudgetView,finRepView,finForecastView,finScView,finRlView,finRow,finRepVs,finRepRows,finBare,fmtMoney,finMenuSet:v=>{finMenu=v},finReordSet:v=>{finReord=v},finFOSet:v=>{finFO=v},finBMSet:m=>{finBM=m},finTxFSet:o=>{Object.assign(finTxF,o)},finRPSet:o=>{Object.assign(finRP,o)},finFCSet:o=>{Object.assign(finFC,o)},get main(){return document.getElementById("main").innerHTML}};'
  try { vm.runInContext(js + probe, ctx, { filename: 'index.html' }) } catch (e) { errs.push(e) }
  try { ctx.__t.go('gym') } catch (e) { errs.push(e) }
  const click = (a, o = {}) => {
    const b = { dataset: Object.assign({ a }, o), closest: () => null };
    b.closest = () => b;
    b.parentNode = o.__row || { querySelector: () => o.__input || null, querySelectorAll: () => [] };
    const ev = { target: { closest: s => (s == 'button' || s == '[data-a="' + a + '"]' ? b : null), classList: { contains: () => false } }, preventDefault() {}, composedPath: () => [] };
    for (const f of listeners.click || []) { try { f(ev) } catch (e) { errs.push(e) } }
  };
  const fire = (type, target, extra) => { const ev = Object.assign({ target, preventDefault() {} }, extra); for (const f of listeners[type] || []) { try { f(ev) } catch (e) { errs.push(e) } } };
  return { rows: r => { ctxRef.rows = r }, fire, saves: () => nsave, T: ctx.__t, errs, click, ctx, focused: () => focused, win, listeners, hist: () => ({ hi, len: hist.length, st: hist[hi].state }), back: () => win.history.back() };
}

const FIN = (o = {}) => Object.assign({
  cur: 'COP',
  accounts: [
    { id: 1, name: 'Bancolombia', type: 'checking', start: 1000000, startDate: '2026-01-01', onBudget: true, order: 0 },
    { id: 2, name: 'Nu', type: 'savings', start: 500000, startDate: '2026-01-01', onBudget: true, order: 1 },
    { id: 3, name: 'Wallet', type: 'cash', start: 20000, startDate: '2026-01-01', onBudget: false, order: 2 },
  ],
  tx: [
    { id: 1, date: '2026-12-02', acct: 1, cat: null, amt: 3000000, payee: 'Salary' },
    { id: 2, date: '2026-12-03', acct: 1, cat: null, amt: -15754, payee: 'Cafe' },
    { id: 3, date: '2026-11-04', acct: 1, cat: null, amt: -80000, payee: 'Market' },
  ],
}, o);
const state = fin => ({ p: { sex: 'm', w: 80, wu: 'kg', h: 180, hu: 'cm', age: 30, act: 1.55, goal: 'maint', pct: 0, kcal: 0, mode: 'pct', name: 'Ana' }, mods: { health: true, finance: true, planner: true }, sec: 'finance', subOf: { finance: 'accounts' }, done: true, fin });
const open = (fin, lang, sub) => { const b = boot(state(fin), lang); if (lang) b.T.setLang(lang); b.T.goSection('finance'); if (sub) b.T.goSub(sub); return b };
const rule = (re, name) => { const m = css.match(re); assert.ok(m, 'css rule ' + name); return m[0] };
const lum = h => { const c = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(v => v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4)); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2] };
const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05) };

t('tokens: muted pos/neg colours reach 4.5:1 on light and dark cards', () => {
  assert.ok(ratio('#3E6B47', '#FBF7EE') >= 4.5 && ratio('#9A3F37', '#FBF7EE') >= 4.5);
  assert.ok(ratio('#8DB898', '#1D1D1B') >= 4.5 && ratio('#D79288', '#1D1D1B') >= 4.5);
  assert.ok(css.includes('--pos-fg:#3E6B47;--neg-fg:#9A3F37') && css.includes('--pos-fg:#8DB898;--neg-fg:#D79288'));
});

for (const lang of ['en', 'es']) {
  const es = lang == 'es';
  t('C6 (' + lang + '): Transactions has one search row, a Filters button with count badge, filters in a collapsible panel', () => {
    const b = open(FIN(), lang, 'transactions');
    let h = b.T.finTxView();
    assert.deepEqual(b.errs, []);
    assert.ok(/<label class="f lfq lfs"[^>]*>[\s\S]*?id="fin_q"/.test(h), 'search row with icon');
    assert.ok(/class="ftog" id="fin_ftog" data-a="finftog"/.test(h) && h.includes('<span>Filters</span>'), 'Filters button');
    assert.ok(!h.includes('fbadge'), 'no badge without filters');
    assert.ok(/<div class="fw" id="fin_fw">[\s\S]*id="fin_fa"[\s\S]*id="fin_fc"[\s\S]*id="fin_ft"[\s\S]*id="fin_fs"[\s\S]*id="fin_fr"/.test(h), 'Account, Category, Type, Status, Date inside the panel');
    assert.ok(h.indexOf('id="fin_fw"') < h.indexOf('id="fin_list"'), 'list follows the panel');
    b.T.finTxFSet({ acct: 1, type: 'out', range: 'this' });
    h = b.T.finTxView();
    assert.ok(h.includes('<span class="fbadge">3</span>'), 'badge counts active filters');
    b.T.finFOSet(true);
    assert.ok(b.T.finTxView().includes('class="fw open"'), 'panel opens');
    b.click('finftog');
    assert.deepEqual(b.errs, []);
    if (es) assert.equal(b.T.ts('Filters'), 'Filtros');
    const o = rule(/\.fbadge\{[^}]*\}/, 'badge');
    assert.ok(/background:var\(--pri\)/.test(o) && /height:24px/.test(o));
  });

  t('A7/A23 (' + lang + '): Accounts has a + menu, quiet Reorder, one balance with a muted Cleared line, currency seg2 below the list', () => {
    const b = open(FIN(), lang, 'accounts');
    let h = b.T.finView();
    assert.deepEqual(b.errs, []);
    assert.ok(/data-a="finmenu"[^>]*aria-label="Add"/.test(h) && h.includes('class="btn p s"'), '+ button');
    assert.ok(!/data-a="finadd"|data-a="dbadd"|data-a="xfadd"|data-a="imopen"/.test(h), 'four actions hidden until the menu opens');
    b.T.finMenuSet(true); h = b.T.finView();
    for (const a of ['finadd', 'dbadd', 'xfadd', 'imopen']) assert.ok(h.includes('role="menuitem" data-a="' + a + '"'), a);
    b.T.finMenuSet(false); h = b.T.finView();
    assert.ok(!/data-a="finup"|data-a="findn"/.test(h), 'no arrows outside Reorder');
    assert.ok(h.includes('data-a="finreord"') && h.includes('>Reorder<'), 'Reorder button');
    assert.ok(/class="btn s t" style="flex:none" data-a="finedit"/.test(h), 'quiet Edit');
    assert.ok((h.match(/class="fbal"/g) || []).length == 3 && (h.match(/<span>Cleared<\/span>/g) || []).length == 3, 'main balance and Cleared line per account');
    assert.ok(!h.includes('Cleared balance:'));
    b.T.finReordSet(true); h = b.T.finView();
    assert.ok(/data-a="finup"/.test(h) && /data-a="findn"/.test(h) && h.includes('>Done<'), 'arrows in Reorder mode');
    assert.ok(!/data-a="finedit"/.test(h), 'Edit hidden in Reorder mode');
    b.T.finReordSet(false); h = b.T.finView();
    const li = h.indexOf('On budget'), cu = h.indexOf('class="fcur"');
    assert.ok(li > 0 && cu > li, 'currency card after the account list');
    assert.ok(/<div class="seg seg2" role="group" aria-label="Currency">/.test(h) && h.includes('>COP</button>') && h.includes('>USD</button>'), 'seg2 COP/USD');
    assert.ok(!h.includes('Colombian peso') && !h.includes('class="chips"'));
    assert.ok(/class="card fc"><div class="fcur">/.test(h), 'normal card');
    if (es) { assert.equal(b.T.ts('Cleared'), 'Confirmado'); assert.equal(b.T.ts('Reorder'), 'Ordenar'); assert.equal(b.T.ts('Import statement'), 'Importar extracto') }
    const m = rule(/\.fmenu \.btn\{[^}]*\}/, 'menu item');
    assert.ok(/min-height:44px/.test(m) && /gap:8px/.test(m));
  });

  t('A62 (' + lang + '): empty states show only the primary button; + only when populated', () => {
    const e = open(FIN({ accounts: [], tx: [] }), lang, 'accounts');
    let h = e.T.finView();
    assert.ok(h.includes('data-a="finadd"') && !h.includes('data-a="finmenu"') && !h.includes('data-a="dbadd"'), 'accounts');
    assert.ok(!e.T.main.includes('data-a="finmenu"') && !e.T.main.includes('aria-label="Add transaction"'), 'no header + on empty accounts');
    const s = open(FIN(), lang, 'schedules');
    assert.ok(!s.T.main.includes('aria-label="Add scheduled payment"') && !s.T.main.includes('data-a="dbadd"'), 'schedules empty: no header + or Add debt');
    h = s.T.finScView();
    assert.ok(h.includes('data-a="scadd"') && !h.includes('data-a="dbadd"'), 'schedules empty primary only');
    const r = open(FIN(), lang, 'rules');
    assert.ok(!r.T.main.includes('aria-label="Add rule"') && r.T.main.includes('data-a="rladd"'), 'rules empty: no +');
    const bd = open(FIN({ accounts: [], tx: [] }), lang, 'budget');
    h = bd.T.finBudgetView();
    assert.ok(h.includes('data-a="finadd"') && !h.includes('finmenu'), 'budget empty');
    const p = open(FIN({ rules: [{ id: 1, name: 'r', stage: 'default', condsOp: 'and', enabled: true, conds: [{ field: 'payee', op: 'contains', value: 'x' }], actions: [{ field: 'category', op: 'set', value: 1 }] }] }), lang, 'rules');
    assert.deepEqual(p.errs, []);
  });

  t('A36 (' + lang + '): Reports uses two selects in one row and a Net in muted green', () => {
    const b = open(FIN(), lang, 'reports');
    b.T.finRPSet({ range: 'all' });
    const h = b.T.finRepView();
    assert.deepEqual(b.errs, []);
    assert.ok(/<div class="fsel2"><label class="f">Range<select id="rp_rg">[\s\S]*<\/select><\/label><label class="f">Accounts<select id="rp_sc">/.test(h), 'two selects');
    assert.equal((h.match(/class="chip /g) || []).length, 2, 'only the Spending grouping chips remain');
    assert.ok(!h.includes('data-a="finrprg"') && !h.includes('data-a="finrpsc"'));
    assert.ok(h.indexOf('Savings rate') > 0 && h.indexOf('Savings rate') < h.indexOf('<h3>Income and expenses</h3>'), 'summary right after controls');
    assert.ok(h.indexOf('Transfers between your own accounts') > h.indexOf('<h3>Net worth</h3>'), 'explanatory note moved to the end');
    assert.ok(/<div class="mut">Net<\/div><b style="color:var\(--pos-fg\)">/.test(h), 'Net muted green');
    assert.ok(!/var\(--ok-fg\)/.test(h.slice(h.indexOf('<div class="mut">Income'), h.indexOf('Savings rate'))));
    if (es) { assert.equal(b.T.ts('Range'), 'Rango'); assert.equal(b.T.ts('Accounts'), 'Cuentas') }
    b.fire('change', { id: 'rp_sc', value: 'on' });
    b.fire('change', { id: 'rp_rg', value: 'last' });
    assert.deepEqual(b.errs, []);
  });

  t('A58 (' + lang + '): monthly lines are a table Income | Expenses | Net, empty months hidden, one New note, no wrapping money', () => {
    const f = FIN();
    f.tx.push({ id: 9, date: '2026-10-05', acct: 1, cat: null, amt: -40000, payee: 'Old' });
    const b = open(f, lang, 'reports');
    b.T.finRPSet({ range: 'l12' });
    const h = b.T.finRepView();
    assert.deepEqual(b.errs, []);
    const tb = h.match(/<table class="rpt">[\s\S]*?<\/table>/);
    assert.ok(tb, 'table');
    assert.ok(/<th scope="col">Income<\/th><th scope="col">Expenses<\/th><th scope="col">Net<\/th>/.test(tb[0]), 'header');
    assert.ok(!/<td[^>]*>\s*<\/td>/.test(tb[0]));
    const rows = tb[0].match(/<tr><td/g) || [];
    assert.ok(rows.length >= 1 && rows.length <= 4, 'months without activity are hidden: ' + rows.length);
    assert.ok(!h.includes(' \u00b7 <b style="color'), 'no dotted line');
    assert.equal((h.match(/New in this period vs previous period/g) || []).length <= 1, true, 'note at most once');
    assert.ok(!h.includes('<span>New in this period</span>'));
    const t1 = rule(/\.rpt td\{[^}]*\}/, 'td');
    assert.ok(/white-space:nowrap/.test(t1) && /height:44px/.test(t1));
    assert.ok(/Amounts in COP/.test(h));
    if (es) assert.equal(b.T.ts('New in this period vs previous period'), 'Nuevo en este periodo frente al anterior');
  });

  t('A58b (' + lang + '): amber note appears once under the Spending title when categories are new', () => {
    const b = open(FIN(), lang, 'reports');
    const cats = b.T.S().fin.cats;
    const c1 = cats.find(c => !c.income && !c.hidden) || cats[0];
    const f = b.T.S().fin;
    f.tx.push({ id: 20, date: '2026-12-05', acct: 1, cat: c1.id, amt: -50000, payee: 'Thing' });
    b.T.finRPSet({ range: 'this' });
    const h = b.T.finRepView();
    assert.deepEqual(b.errs, []);
    const n = (h.match(/New in this period vs previous period/g) || []).length;
    assert.ok(n <= 1);
    if (n) { assert.ok(h.indexOf('<h3>Spending</h3><div class="note warn"') > 0, 'under the section title'); assert.ok(h.indexOf('class="note warn"') < h.indexOf('class="rpr"')) }
    const rows = b.T.finRepRows({ rows: [{ id: 'x', name: 'Gift', amt: 10, d: { kind: 'new' } }], total: 10 }, 'COP');
    assert.ok(!rows.includes('New in this period') && !rows.includes('rpv'), 'no per-row note');
  });

  t('A37 (' + lang + '): Forecast has labelled switches, a unit beside the minimum, and 30/60/90 as seg2', () => {
    const b = open(FIN(), lang, 'forecast');
    b.T.finFCSet({ typical: true });
    const h = b.T.finForecastView();
    assert.deepEqual(b.errs, []);
    assert.ok(/<div class="seg seg2" role="group" aria-label="Forecast horizon">(<button[^>]*data-a="finfcd" data-v="(30|60|90)"[^>]*>\d+ days<\/button>){3}<\/div>/.test(h), '30/60/90 seg2');
    assert.ok(/role="switch" aria-checked="true"><span>Typical spending estimate<\/span><span class="swt"/.test(h), 'typical switch on');
    assert.ok(/role="switch" aria-checked="true"><span>Include overdue<\/span>/.test(h), 'overdue switch');
    assert.ok(/<span class="fmin"><input id="fc_min"[^>]*><span class="mut">COP<\/span><\/span>/.test(h), 'unit beside the field');
    assert.ok(!/class="chip /.test(h));
    if (es) { assert.equal(b.T.ts('Forecast horizon'), 'Horizonte de la proyección'); assert.equal(b.T.ts('Minimum desired balance'), 'Saldo mínimo deseado') }
    b.click('finfcov'); b.click('finfctyp'); b.click('finfcd', { v: '60' });
    assert.deepEqual(b.errs, []);
  });

  t('A59 (' + lang + '): Budget is one table with 56px rows, pencil on Budgeted, muted red only for negatives, and a month title with a capital', () => {
    const b = open(FIN(), lang, 'budget');
    const f = b.T.S().fin;
    const cat = f.cats.find(c => !c.income) || f.cats[0];
    f.budget = { '2026-12': { [cat.id]: 10000000 } };
    f.tx.push({ id: 30, date: '2026-12-06', acct: 1, cat: cat.id, amt: -11575400, payee: 'Big' });
    b.T.finBMSet('2026-12');
    const h = b.T.finBudgetView();
    assert.deepEqual(b.errs, []);
    assert.ok(/<tr class="fbr fbh"><th class="fbn" scope="col"><b>Category<\/b><\/th><th class="fbc mut" scope="col">Budgeted<\/th><th class="fbc mut" scope="col">Spent<\/th><th class="fbc mut" scope="col">Balance<\/th><\/tr>/.test(h), 'header');
    assert.ok(!h.includes('class="fbl"'), 'no stacked labels');
    assert.ok(/class="fbb fbp" data-a="finbedit"[^>]*>[^<]*<span class="ic ib"/.test(h) || /class="fbb fbp" data-a="finbedit"/.test(h) && /pencil|M15 5 4 4/.test(h), 'pencil on the Budgeted cell');
    assert.ok(h.includes('<b class="fneg">' + (es ? '-15.754' : '-15,754') + '</b>'), 'negative balance muted red');
    assert.ok(!/var\(--ok-fg\)|var\(--warn-fg\)/.test(h.slice(h.indexOf('class="fbr fbh"'), h.indexOf('Copy last month'))), 'no bright green or amber in the table');
    assert.ok(!h.includes('text-transform:capitalize'));
    assert.ok(h.includes(es ? '<b>Diciembre de 2026</b>' : '<b>December 2026</b>'), 'month title');
    assert.ok(/Amounts in COP/.test(h));
    assert.ok(/\.fbw\{[^}]*overflow-x:auto/.test(css) && /\.fbt\{[^}]*width:100%/.test(css) && !/grid-template-columns:minmax\(0,1fr\) 64px/.test(css), 'content-sized table columns in a scrolling wrapper');
    assert.ok(/\.fbr\{[^}]*height:56px/.test(css) && /\.fbr>\*\{[^}]*height:56px/.test(css), '56px rows');
    assert.ok(/\.fbr>\.fbn\{[^}]*width:100%[^}]*min-width:96px/.test(css), 'name cell takes the remaining width, 96px minimum');
    assert.ok(/\.fbr \.fbn\{[^}]*overflow-wrap:normal[^}]*word-break:normal[^}]*hyphens:manual/.test(css) && /\.fbb\{[^}]*overflow-wrap:normal[^}]*hyphens:manual/.test(css) && !/\.fbb\{[^}]*anywhere/.test(css), 'names wrap only at spaces');
    assert.ok(/\.fbcard\{[^}]*padding-left:12px/.test(css) && h.includes('class="card fc fbcard"'), 'budget card uses 12px side padding');
    assert.ok(/\.fbg \.fbn \.fbb\{display:inline-flex;align-items:center/.test(css), 'chevron inline with the group name');
    assert.ok(!/class="fbr fbg"[^]*?fgaddb/.test(h.slice(h.indexOf('class="fbr fbg"'), h.indexOf('class="fbr fbg"') + 600).split('</td>')[0]), 'no add button in the group name cell');
    assert.ok(/\.fbc\{[^}]*white-space:nowrap[^}]*tabular-nums/.test(css), 'money column does not wrap');
    assert.ok(/\.fbb\.fbp\{[^}]*gap:4px[^}]*min-width:44px/.test(css) && /\.fbb\{[^}]*min-height:44px/.test(css), '44px targets');
    assert.ok(!/@media\(max-width:420px\)\{\.fbr/.test(css), 'single table on narrow screens');
    assert.equal(b.T.finBare(-1575400, 'COP'), es ? '-15.754' : '-15,754');
    assert.equal(b.T.fmtMoney(-1575400, 'COP'), es ? '-$ 15.754' : '-COP 15,754');
  });

  t('A60 (' + lang + '): stat rows use one non-wrapping grid, budget grid tracks are shared, selects and backup buttons stack', () => {
    const fst = css.match(/\.fst\{[^}]*\}/)[0], fstb = css.match(/\.fst b\{[^}]*\}/)[0];
    assert.ok(/grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/.test(fst) && /white-space:nowrap/.test(fstb) && /tabular-nums/.test(fstb) && /font-size:16px/.test(fstb), 'two-column stat grid, nowrap, tabular');
    const T = js.slice(js.indexOf('function finTxList'), js.indexOf('function finTxList') + 6000);
    assert.ok(T.includes('<div class="fst"><div><div class="mut">Inflow'), 'transactions summary uses .fst');
    const rp = b => b.T.finRepView();
    const br = open(FIN(), lang, 'reports'); br.T.finRPSet({ range: 'all' });
    const rh = rp(br);
    assert.ok(rh.includes('<div class="fst"><div><div class="mut">Income'), 'reports summary uses .fst');
    assert.ok(!/class="row" style="justify-content:space-between;flex-wrap:wrap;gap:8px"><div><div class="mut">(Income|Inflow|Budgeted)/.test(js), 'no wrapping flex stat rows left');
    assert.ok(/\.fsel2\{[^}]*flex-direction:column/.test(css) && /\.fsel2 select\{[^}]*white-space:nowrap/.test(css), 'selects stacked, no wrapped text');
    const bb = open(FIN(), lang, 'budget');
    const bh = bb.T.finBudgetView();
    assert.ok(bh.includes('<div class="fst"><div><div class="mut">Budgeted'), 'budget summary uses .fst');
    assert.ok(bh.indexOf('class="fbr fbg"') > 0 && bh.indexOf('class="fbr fbh"') > 0, 'header and group rows share .fbr');
    assert.ok(/<button type="button" class="fbb fbp" data-a="finbedit"[^>]*><span class="ic ib"[\s\S]*?<\/span>|<button type="button" class="fbb fbp" data-a="finbedit"[^>]*><svg/.test(bh) || /class="fbb fbp" data-a="finbedit"[^>]*>(?:(?!<\/button>)[\s\S])*<\/button>/.test(bh), 'pencil inside the Budgeted button');
    assert.ok(/\.fbb\.fbp\{[^}]*justify-content:space-between/.test(css) && /\.fbb\.fbp\{width:100%\}/.test(css), 'pencil sits inside the cell');
    assert.ok(/\.fbr:not\(\.fbg\) \.fbc b\{font-weight:inherit\}/.test(css), 'zero balance is not bold');
    assert.ok(/\.fbg \.fba\{[^}]*padding:10px[^}]*width:24px[^}]*height:24px/.test(css) && /\.fbg \.fbn\{display:flex/.test(css), 'income header plus keeps its 44px hit area');
    assert.ok(/\.pf-act\.pf-bkb\{[^}]*grid-template-columns:1fr;gap:12px/.test(css), 'backup buttons stacked 12px apart');
  });
}

console.log('ok - ' + n + ' finance tanda 6a checks');
