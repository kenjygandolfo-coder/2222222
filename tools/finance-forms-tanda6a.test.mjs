/* Dev-only test for Finance part 2 (tanda 6a, forma-v178): account, transaction, scheduled payment, rule, debt and CSV import forms, 44px modal close buttons.
   Real boot of the page script in a vm with a small DOM stub; forms are rendered with the HTML builders in en and es. Run: node tools/finance-forms-tanda6a.test.mjs */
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
  const probe = '\n;globalThis.__t={finHtml,finTxHtml,finScHtml,finRlHtml,finDbHtml,finImHtml,finImNote,finImPrev,finOpen,finTxOpen,finScOpen,finRlOpen,finDbOpen,finImLoad,finCatType,finCatFit,finDbStep,gv:k=>({ed:finEd,tx:finTx,sc:finSc,rl:finRl,db:finDb,im:finIm})[k],sv:(k,v)=>{if(k=="ed")finEd=v;else if(k=="tx")finTx=v;else if(k=="sc")finSc=v;else if(k=="rl")finRl=v;else if(k=="db")finDb=v;else finIm=v},S:()=>S,save,render,go,goSection,goSub,setLang:l=>{LANG=l;applyLang()},ts,D,R,finView,finTxView,finTxList,finBudgetView,finRepView,finForecastView,finScView,finRlView,finRow,finRepVs,finRepRows,finBare,fmtMoney,finMenuSet:v=>{finMenu=v},finReordSet:v=>{finReord=v},finFOSet:v=>{finFO=v},finBMSet:m=>{finBM=m},finTxFSet:o=>{Object.assign(finTxF,o)},finRPSet:o=>{Object.assign(finRP,o)},finFCSet:o=>{Object.assign(finFC,o)},get main(){return document.getElementById("main").innerHTML}};'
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
/* the finance panel builders return {icon,title,body,foot} for the bottom sheet (group 3); the footer is a list of buttons or ready markup */
const H = r => typeof r == 'string' ? r : r.body + (Array.isArray(r.foot) ? r.foot.map(x => '<button class="btn ' + (x.cls || 's') + '" data-a="' + x.a + '">' + x.label + '</button>').join('') : r.foot || '');
const rule = (re, name) => { const m = css.match(re); assert.ok(m, 'css rule ' + name); return m[0] };
const lum = h => { const c = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(v => v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4)); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2] };
const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05) };

const CSV = 'Fecha,Descripcion,Monto\n14/12/2026,Cafe,-15.754\n13/12/2026,Market,-80.000\n12/12/2026,Salary,3.000.000\n11/12/2026,Gym,-90.000\n10/12/2026,Bus,-3.000\n09/12/2026,Book,-40.000\n08/12/2026,Rent,-900.000\n';
const selOf = (h, id) => { const i = h.indexOf('id="' + id + '"'); return h.slice(i, h.indexOf('</select>', i)) };
const inOrder = (h, ids) => { let at = -1; for (const id of ids) { const i = h.indexOf(id); assert.ok(i > at, id + ' out of order'); at = i } };

t('modal close buttons are 44px', () => {
  const r = rule(/\.glgm \.gx\{[^}]*\}/, 'modal close');
  assert.ok(/width:44px;height:44px;min-width:44px;min-height:44px/.test(r));
  assert.ok(/\.shx\{[^}]*width:44px;height:44px/.test(css) || /\.shx[^{]*\{[^}]*min-width:44px/.test(css), 'sheet close (the old side panel is gone)');
  assert.ok(/\.rtmx\{[^}]*width:44px;height:44px/.test(css));
});

for (const lang of ['en', 'es']) {
  const es = lang == 'es';
  const keys = ['Counts toward your budget', 'More options', 'Payment type', 'Transaction type', 'When', 'the payee', 'set the category to', 'Order', 'Who and how much', 'Terms', 'Reminders', 'Back', 'Next', 'Columns needed: date, description, amount', 'First rows as Forma reads them'];

  t('i18n (' + lang + '): new strings are translated', () => {
    const b = open(FIN(), lang, 'accounts');
    if (es) for (const k of keys) assert.notEqual(b.T.ts(k), k, k);
    if (es) assert.equal(b.T.ts('Counts toward your budget'), 'Cuenta en tu presupuesto');
  });

  t('A35 (' + lang + '): account form has formatted placeholders and date, and an On budget switch row', () => {
    const b = open(FIN(), lang, 'accounts');
    b.T.finOpen('new');
    const h = H(b.T.finHtml());
    assert.deepEqual(b.errs, []);
    assert.ok(h.includes('placeholder="' + b.T.finBare(125000000, 'COP') + '"'), 'starting balance placeholder goes through the formatter');
    assert.ok(!h.includes('1.250.000') || es, 'no hard-coded separators in English');
    assert.ok(h.includes(es ? 'p. ej. Ahorros Bancolombia' : 'e.g. Savings account'));
    assert.ok(!h.includes('type="date" value="') || /id="fin_date" type="date" lang="/.test(h), 'date input has a language');
    assert.ok(/<span class="cap fdl" id="fin_dl">[^<]+<\/span>/.test(h) && !/\d{1,2}\/\d{1,2}\/\d{4}/.test(h), 'formatted date line, no native numeric date');
    assert.ok(/<label class="swr"><span class="swl"><b>On budget<\/b><span class="cap">Counts toward your budget<\/span><\/span><input id="fin_on" class="swi" type="checkbox" role="switch" checked>/.test(h), 'switch row');
    assert.ok(/\.swr\{[^}]*min-height:44px/.test(css) && /\.swr \.swt\{[^}]*width:44px/.test(css));
  });

  t('A52 (' + lang + '): transaction form order and category filtered by type', () => {
    const b = open(FIN(), lang, 'transactions');
    b.T.finTxOpen('new');
    let h = H(b.T.finTxHtml());
    assert.deepEqual(b.errs, []);
    inOrder(h, ['aria-label="Transaction type"', 'id="fin_tp"', 'id="fin_tc"', 'id="fin_tam"', 'id="fin_ta"', 'id="fin_td"', 'id="fin_tn"']);
    assert.ok(/data-v="out"[^>]*>Expense<[\s\S]*data-v="in"[^>]*>Income<[\s\S]*data-v="xfer"[^>]*>Transfer</.test(h), 'Expense, Income, Transfer');
    const f = b.T.S().fin, inc = new Set(f.groups.filter(g => g.income).map(g => g.id)), ci = f.cats.find(c => inc.has(c.group)), ce = f.cats.find(c => !inc.has(c.group) && !c.hidden);
    assert.ok(ci && ce);
    assert.ok(selOf(h, 'fin_tc').includes('<option value="' + ce.id + '"') && !selOf(h, 'fin_tc').includes('<option value="' + ci.id + '"'), 'expense shows expense categories only');
    b.click('txkind', { v: 'in' });
        h = H(b.T.finTxHtml());
    assert.ok(selOf(h, 'fin_tc').includes('<option value="' + ci.id + '"') && !selOf(h, 'fin_tc').includes('<option value="' + ce.id + '"'), 'income shows income categories only');
    b.T.gv('tx').cat = ci.id;
    b.click('txkind', { v: 'out' });
    assert.equal(b.T.gv('tx').cat, null, 'switching type clears a category of the other type');
    b.click('txkind', { v: 'xfer' });
    h = H(b.T.finTxHtml());
    assert.equal(b.T.gv('tx').kind, 'xfer');
    assert.ok(h.includes('id="fin_xf"') && h.includes('id="fin_xt"') && !h.includes('id="fin_tp"'), 'transfer form');
    assert.ok(h.indexOf('aria-label="Transaction type"') < h.indexOf('id="fin_xf"'), 'type first');
    assert.deepEqual(b.errs, []);
  });

  t('A60 (' + lang + '): scheduled payment form has one type selector and More options', () => {
    const b = open(FIN(), lang, 'schedules');
    b.T.finScOpen('new');
    let h = H(b.T.finScHtml());
    assert.deepEqual(b.errs, []);
    assert.equal((h.match(/data-a="scsk"/g) || []).length, 4, 'one selector with four types');
    assert.ok(!h.includes('data-a="sckind"') && !h.includes('Expense/Income'));
    assert.equal((h.match(/class="seg seg2 fsg4"/g) || []).length, 1);
    const d = h.indexOf('<details class="wd fmo"'), e = h.indexOf('</details>');
    assert.ok(d > 0 && e > d && h.slice(d, e).includes('More options'));
    const inner = h.slice(d, e);
    for (const id of ['sc_end', 'sc_notes', 'Reminder mode']) assert.ok(inner.includes(id), id + ' inside More options');
    assert.ok(!/<details[^>]*\sopen/.test(h), 'collapsed by default');
    b.click('scsk', { v: 'in' });
    assert.equal(b.T.gv('sc').kind, 'in');
    h = H(b.T.finScHtml());
    const f = b.T.S().fin, ce = f.cats.find(c => !f.groups.find(g => g.id == c.group).income && !c.hidden);
    assert.ok(!selOf(h, 'sc_cat').includes('<option value="' + ce.id + '"') && selOf(h, 'sc_cat').includes('Income'), 'category filtered by type');
    b.click('scsk', { v: 'card' });
    assert.equal(b.T.gv('sc').sk, 'card');
    assert.deepEqual(b.errs, []);
  });

  t('A61 (' + lang + '): rule form reads as a sentence, flat rows, Order select, Remove only with 2+', () => {
    const b = open(FIN(), lang, 'rules');
    b.T.finRlOpen('new');
    let h = H(b.T.finRlHtml());
    assert.deepEqual(b.errs, []);
    assert.ok(h.includes('<span>When</span>') && h.includes('>the payee<') && h.includes('>contains<') && h.includes('>set the category to<'), 'sentence');
    assert.ok(!h.includes('class="card" style="margin:8px 0"'), 'no nested cards');
    assert.ok(!h.includes('>Runs<') && h.includes('>Order<') && h.includes('First: before your other rules') && h.includes('Normal: in list order') && h.includes('Last: after your other rules'));
    assert.ok(!h.includes('Remove condition') && !h.includes('Remove action'), 'single rows have no remove');
    assert.ok(!h.includes('data-a="rlop"'), 'no match toggle with one condition');
    b.click('rlcadd');
    b.click('rlaadd');
    h = H(b.T.finRlHtml());
    assert.equal((h.match(/Remove condition/g) || []).length, 2);
    assert.equal((h.match(/Remove action/g) || []).length, 2);
    assert.ok(h.includes('data-a="rlop"') && h.includes('<span>and</span>'));
    assert.deepEqual(b.errs, []);
  });

  t('A49 (' + lang + '): debt form is three steps with a pinned footer and helper text', () => {
    const b = open(FIN(), lang, 'accounts');
    b.T.finDbOpen('new');
    const seen = [];
    let h = H(b.T.finDbHtml());
    assert.ok(h.includes(es ? 'Paso 1 de 3' : 'Step 1 of 3') && h.includes('<h4 style="margin:0 0 12px">Who and how much</h4>'));
    assert.ok(h.includes('id="db_name"') && h.includes('id="db_orig"') && !h.includes('id="db_rate"') && !h.includes('id="db_due"'));
    assert.ok(/<button class="btn t" data-a="finx">Cancel<\/button><button class="btn p" data-a="dbnext">Next<\/button>$/.test(h) && !h.includes('fpin'), 'the footer lives in the sheet footer (.shf), not in the body');
    seen.push(h);
    b.click('dbnext');
    h = H(b.T.finDbHtml());
    assert.ok(h.includes('<h4 style="margin:0 0 12px">Terms</h4>') && h.includes('id="db_rate"') && h.includes('id="db_term"') && !h.includes('id="db_name"'));
    assert.ok(h.includes('E.A. is what a full year of interest costs'), 'E.A. helper');
    assert.ok(/data-a="dbback">Back<\/button><button class="btn p" data-a="dbnext">Next/.test(h));
    seen.push(h);
    b.click('dbrt', { v: 'nmv' });
    assert.ok(H(b.T.finDbHtml()).includes('N.M.V. is the yearly rate stated per month'), 'N.M.V. helper');
    b.click('dbnext');
    h = H(b.T.finDbHtml());
    assert.ok(h.includes('<h4 style="margin:0 0 12px">Reminders</h4>') && h.includes('id="db_due"') && h.includes('id="db_acct"'));
    assert.ok(/data-a="dbback">Back<\/button><button class="btn p" data-a="dbsave">Save debt<\/button>/.test(h) && !h.includes('data-a="dbnext"'), 'Save only on the last step');
    seen.push(h);
    const ph = seen.flatMap(x => [...x.matchAll(/<input id="(db_[a-z]+)"[^>]*placeholder="([^"]*)"/g)].map(m => [m[1], m[2]]));
    assert.ok(ph.length >= 8, 'placeholders present: ' + ph.length);
    const vals = ph.map(x => x[1]);
    assert.equal(new Set(vals).size, vals.length, 'distinct placeholders: ' + vals.join(' | '));
    b.click('dbback'); b.click('dbback');
    assert.equal(b.T.gv('db').step, 0);
    assert.equal(b.T.finDbStep('db_rate'), 1);
    assert.equal(b.T.finDbStep('db_due'), 2);
    assert.ok(/\.shf\{[^}]*flex:none/.test(css), 'the sheet footer is pinned outside the scrolling body');
    assert.deepEqual(b.errs, []);
  });

  t('A51 (' + lang + '): CSV import shows the columns note and a 5 row parsed preview', () => {
    const b = open(FIN(), lang, 'accounts');
    const note = b.T.finImNote();
    assert.ok(note.includes('Columns needed: date, description, amount') && note.includes('Example row'));
    assert.ok(note.includes('2026-12-14' + (es ? ';Supermercado;-52,30' : ',Supermarket,-52.30')), 'example row through the formatter');
    for (const f of ['YYYY-MM-DD', 'DD/MM/YYYY', 'MM/DD/YYYY', '20261214']) assert.ok(note.includes(f), f);
    b.T.sv('im', { acct: 1, step: 'pick' });
    assert.ok(H(b.T.finImHtml()).includes('Columns needed: date, description, amount'), 'note on the first step');
    b.T.finImLoad(1, CSV, 'x.csv');
    const im = b.T.gv('im');
    assert.equal(im.step, 'map');
    const h = H(b.T.finImHtml()), pv = h.slice(h.indexOf('id="im_pv"'), h.indexOf('id="im_hdr"'));
    assert.ok(h.includes('First rows as Forma reads them'));
    assert.equal((pv.match(/class="li"/g) || []).length, 5, 'first 5 parsed rows');
    assert.ok(pv.includes('Cafe') && !pv.includes('Rent'), 'rows 1 to 5 only');
    assert.ok(h.indexOf('id="im_pv"') < h.indexOf('data-a="imrev"'), 'preview before the confirm button');
    im.m.amt = -1; im.m.out = -1; im.m.in = -1;
    assert.ok(b.T.finImPrev().includes('Choose the date column and an amount column.'));
    assert.deepEqual(b.errs, []);
  });
}

console.log('ok - ' + n + ' finance forms tanda 6a checks');
