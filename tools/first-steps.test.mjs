/* Dev-only test (forma-v154): the "Getting started / Primeros pasos" card.
   Pulls the REAL pure functions and the card template out of index.html and runs them with small stubs.
   Covers: step selection for the 7 module combinations, pinning, data-based completion, users with data,
   hide/reopen, the 3/3 message, where the card is rendered, row handlers, texts, and S.fs validation on import.
   Run: node tools/first-steps.test.mjs */
import assert from 'node:assert/strict';
import fs from 'node:fs';
const src = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const js = src.split('<script>').pop().split('</script>')[0];
let n = 0;
const t = (name, f) => { f(); n++; console.log('ok - ' + name); };

function fn(name) {
  const i = js.indexOf('\nfunction ' + name + '(');
  assert.ok(i >= 0, 'function not found: ' + name);
  let d = 0;
  for (let k = js.indexOf('{', i); k < js.length; k++) {
    if (js[k] === '{') d++;
    else if (js[k] === '}' && --d === 0) return js.slice(i + 1, k + 1);
  }
  throw new Error('unbalanced: ' + name);
}
const line = re => { const m = js.match(re); assert.ok(m, 'line not found: ' + re); return m[0]; };

/* ---- harness: real fs* functions + module helpers; I/O stubbed and recorded ---- */
function make(S, o = {}) {
  const calls = [], toasts = [];
  const env = {
    S, LANG: o.lang || 'en', day: '', subOf: {},
    today: () => '2026-12-20', save: () => calls.push('save'), toast: m => toasts.push(m),
    render: () => calls.push('render'), ic: (nm, c) => `<i data-ic="${nm}"${c ? ' class="' + c + '"' : ''}></i>`,
    go: k => calls.push('go:' + k), goSection: k => calls.push('goSection:' + k), goSub: k => calls.push('goSub:' + k),
    click0: a => calls.push('click0:' + a),
  };
  const body = [
    line(/const MODS=.*/), line(/const FS_STEPS=.*/), line(/const FS_KEYS=.*/),
    ...['modOn', 'modsActive', 'modsFirst', 'fsPick', 'fsHasData', 'fsDone', 'fsValid', 'fsMigrate', 'fsInit', 'fsVis', 'fsTick', 'fsCard', 'fsHome', 'fsGo', 'fsHide', 'fsReopen', 'fsProfile'].map(fn),
    line(/const FS_ROW=.*/), 'let fsHold=false,fsOpen=false;',
    'return {fsPick,fsHasData,fsDone,fsValid,fsMigrate,fsInit,fsVis,fsTick,fsCard,fsHome,fsGo,fsHide,fsReopen,fsProfile,FS_KEYS,FS_STEPS,FS_MOD,MODS,hold:()=>fsHold,setHold:v=>{fsHold=v}}',
  ].join('\n');
  const F = new Function(...Object.keys(env), body)(...Object.values(env));
  Object.assign(F, { calls, toasts, env });
  return F;
}
const fresh = (extra = {}) => Object.assign({ done: 1, p: { sex: 'm' }, log: {}, wt: {}, ms: {}, wa: {}, stp: {}, gym: { yrs: .5 }, tasks: [], habits: [], notes: [], fin: { accounts: [], tx: [], budget: {} } }, extra);

t('(a) fsPick: all 7 module combinations, max 3, documented fill rule', () => {
  const F = make(fresh());
  const exp = {
    health: ['meal', 'weight', 'routine'], finance: ['account', 'expense', 'budget'], planner: ['task', 'habit', 'note'],
    'health,finance': ['meal', 'account', 'weight'], 'health,planner': ['meal', 'task', 'weight'], 'finance,planner': ['account', 'task', 'expense'],
    'health,finance,planner': ['meal', 'account', 'task'],
  };
  for (const [k, v] of Object.entries(exp)) {
    const act = k.split(',');
    assert.deepEqual(F.fsPick(act), v, k + ' (array)');
    const obj = Object.fromEntries(F.MODS.map(m => [m, act.includes(m)]));
    assert.deepEqual(F.fsPick(obj), v, k + ' (S.mods object)');
    assert.ok(F.fsPick(act).length <= 3);
  }
  assert.deepEqual(F.fsPick(undefined), ['meal', 'account', 'task'], 'no S.mods means all on');
  assert.ok(/fsPick rule:/.test(js), 'rule is documented in a code comment');
});

t('(b) pinning: steps are picked once and survive S.mods changes; a step of a module turned off is hidden, not replaced', () => {
  const S = fresh({ mods: { health: true, finance: true, planner: true } });
  const F = make(S);
  const h = F.fsCard('health');
  assert.ok(h.includes('class="card fs shut"'), 'card shown for a new user');
  assert.deepEqual(S.fs, { steps: ['meal', 'account', 'task'], dismissed: false, done: false, seen: '2026-12-20' });
  S.mods = { health: true, finance: false, planner: true };
  assert.deepEqual(S.fs.steps, ['meal', 'account', 'task'], 'unchanged after turning Finance off');
  assert.deepEqual(F.fsVis(S), ['meal', 'task'], 'account hidden, not replaced');
  const h2 = F.fsCard('health');
  assert.ok(h2.includes('0/2') && !h2.includes('data-v="account"') && !h2.includes('data-v="weight"'), 'two rows, counter /2: ' + h2);
  S.mods = { health: true, finance: true, planner: true };
  assert.deepEqual(F.fsVis(S), ['meal', 'account', 'task'], 'turning it back on restores the same step');
  S.mods = { health: false, finance: true, planner: false };
  assert.deepEqual(F.fsPick(S.mods), ['account', 'expense', 'budget']);
  assert.deepEqual(S.fs.steps, ['meal', 'account', 'task'], 'never re-picked');
});

t('(c) fsDone: driven by saved data only, one key at a time', () => {
  const F = make(fresh());
  const base = fresh();
  for (const k of F.FS_KEYS) assert.equal(F.fsDone(k, base), false, k + ' not done on empty data');
  const yes = {
    meal: { log: { '2026-12-20': [{ i: 1 }] } }, weight: { wt: { '2026-12-20': 80 } }, routine: { gym: { set: 1 } },
    account: { fin: { accounts: [{ id: 1, closed: false }], tx: [], budget: {} } },
    expense: { fin: { accounts: [{ id: 1 }], tx: [{ id: 1, acct: 1, amt: -500 }], budget: {} } },
    budget: { fin: { accounts: [], tx: [], budget: { '2026-12': { 3: 20000 } } } },
    task: { tasks: [{ id: 1 }] }, habit: { habits: [{ id: 1 }] }, note: { notes: [{ id: 1 }] },
  };
  for (const [k, d] of Object.entries(yes)) {
    assert.equal(F.fsDone(k, fresh(d)), true, k + ' done with data');
    for (const o of F.FS_KEYS) if (o != k && !(k == 'expense' && o == 'account')) assert.equal(F.fsDone(o, fresh(d)), false, o + ' unaffected by ' + k);
  }
  assert.equal(F.fsDone('meal', fresh({ log: { '2026-12-20': [] } })), false, 'an emptied day is not a meal');
  assert.equal(F.fsDone('account', fresh({ fin: { accounts: [{ id: 1, closed: true }], tx: [] } })), false, 'closed accounts do not count');
  assert.equal(F.fsDone('expense', fresh({ fin: { accounts: [{ id: 1 }], tx: [{ id: 1, amt: 900 }] } })), false, 'income is not an expense');
  assert.equal(F.fsDone('expense', fresh({ fin: { accounts: [{ id: 1 }, { id: 2 }], tx: [{ id: 1, amt: -5, xfer: 2 }, { id: 2, amt: 5, xfer: 1 }] } })), false, 'a transfer is not an expense');
  assert.equal(F.fsDone('budget', fresh({ fin: { budget: { '2026-12': { 3: 0 } } } })), false, 'zero budget is not a budget');
  /* not click-based: no fsDone body reads a click, and clicking a row changes no completion */
  const S = fresh({ mods: { health: true, finance: true, planner: true } });
  const G = make(S);
  G.fsCard('health');
  const before = JSON.stringify(S);
  G.fsGo('task');
  assert.equal(JSON.stringify(S), before, 'opening an action does not mark it done');
  assert.ok(!/fsDone[\s\S]{0,40}click/.test(fn('fsDone')) && !fn('fsDone').includes('S.fs'), 'fsDone reads data, not S.fs');
});

t('(d) users with data never see it; a new user after onboarding does; old sessions are migrated', () => {
  const F = make(fresh());
  for (const d of [{ log: { a: [1] } }, { wt: { a: 80 } }, { ms: { a: {} } }, { wa: { a: 1 } }, { stp: { a: 1 } }, { fin: { tx: [{ amt: -1 }] } }, { fin: { accounts: [{ id: 1 }] } }, { tasks: [{ id: 1 }] }, { habits: [{ id: 1 }] }, { notes: [{ id: 1 }] }, { gym: { wl: { a: {} } } }, { gym: { set: 1 } }]) {
    const S = fresh(d);
    assert.equal(F.fsHasData(S), true, JSON.stringify(d));
    const G = make(S);
    assert.equal(G.fsCard('health'), '', 'no card for ' + JSON.stringify(d));
    assert.deepEqual(S.fs, { skip: true });
  }
  assert.equal(F.fsHasData(fresh()), false);
  assert.equal(F.fsHasData({}), false, 'safe on a bare state');
  const N = fresh();
  assert.ok(make(N).fsCard('health').includes('Getting started'), 'new user sees it');
  assert.deepEqual(N.fs.steps, ['meal', 'account', 'task'], 'pinned for all three modules');
  /* load-time migration: old session with data and no S.fs is skipped, an empty one is not pinned until shown */
  assert.deepEqual(F.fsMigrate(fresh({ log: { a: [1] } })).fs, { skip: true });
  assert.equal(F.fsMigrate(fresh()).fs, undefined);
  /* onboarding not finished: nothing is shown or pinned */
  const O = fresh({ done: 0 });
  assert.equal(make(O).fsCard('health'), '');
  assert.equal(O.fs, undefined);
  /* data created after the decision does not flip a pinned card to skip */
  const P = fresh();
  const H = make(P);
  H.fsCard('health');
  P.log = { a: [{ i: 1 }] };
  assert.ok(H.fsCard('health').includes('1/3'), 'pinned card keeps showing, now 1/3');
});

t('(e) X hides for good; Profile reopens (also for users with data) and goes to the initial screen', () => {
  const S = fresh();
  const F = make(S);
  assert.ok(F.fsCard('health'));
  F.fsHide();
  assert.equal(S.fs.dismissed, true);
  assert.equal(F.fsCard('health'), '', 'hidden');
  assert.ok(F.calls.includes('render'));
  F.fsReopen();
  assert.equal(S.fs.dismissed, false);
  assert.ok(F.fsCard('health').includes('Getting started'), 'visible again');
  assert.ok(F.calls.includes('go:today'), 'goes to Today when Health is the first module');
  /* user with data: skip -> reopen pins steps and shows */
  const D = fresh({ log: { a: [{ i: 1 }] }, tasks: [{ id: 1 }] });
  const G = make(D);
  assert.equal(G.fsCard('health'), '');
  G.fsReopen();
  assert.deepEqual(D.fs.steps, ['meal', 'account', 'task']);
  assert.ok(G.fsCard('health').includes('2/3'), 'reopened with data: counts what exists');
  assert.equal(G.hold(), false);
  /* first module when Health is off */
  const E = fresh({ mods: { health: false, finance: true, planner: true } });
  const H = make(E);
  H.fsReopen();
  assert.ok(H.calls.includes('goSection:finance') && E.fs.steps.join() == 'account,task,expense', H.calls.join() + E.fs.steps);
  /* Profile control: enabled, or Completed/Completado and disabled */
  assert.ok(/data-a="fsop"[^>]*>Show getting started</.test(F.fsProfile()));
  const C = fresh({ fs: { steps: ['meal'], dismissed: false, done: true, seen: '' } });
  assert.ok(/data-a="fsop" disabled>Completed</.test(make(C).fsProfile()));
  assert.ok(/data-a="fsop" disabled>Completado</.test(make(C, { lang: 'es' }).fsProfile()));
});

t('(f) 3/3: one "All set" message, S.fs.done, card hidden; no repeat', () => {
  const S = fresh({ mods: { health: true, finance: false, planner: false } });
  const F = make(S);
  assert.ok(F.fsCard('health').includes('0/3'));
  F.fsTick();
  assert.equal(F.toasts.length, 0, 'nothing before completion');
  S.log = { '2026-12-20': [{ i: 1 }] }; S.wt = { '2026-12-20': 80 };
  F.fsTick();
  assert.equal(F.toasts.length, 0, '2/3 is silent');
  S.gym = { set: 1 };
  assert.ok(F.fsCard('health').includes('3/3'), 'card shows 3/3 before the tick');
  F.fsTick();
  assert.deepEqual(F.toasts, ['All set']);
  assert.equal(S.fs.done, true);
  assert.equal(F.fsCard('health'), '', 'hidden once done');
  F.fsTick(); F.fsTick();
  assert.equal(F.toasts.length, 1, 'once');
  assert.ok(!/All set[.!]/.test(js), 'no trailing period or exclamation');
  assert.ok(/function render\(\)\{[^\n]*fsTick\(\);/.test(js), 'render() runs the tick');
});

t('(g) placement: Today (date, then card), Finance accounts and Planner dashboard; only the first active module', () => {
  const S0 = fresh({ mods: { health: true, finance: true, planner: true } });
  const F = make(S0);
  assert.ok(F.fsCard('health'), 'Health first');
  assert.equal(F.fsCard('finance'), '', 'Finance is not first while Health is on');
  assert.equal(F.fsCard('planner'), '');
  const S1 = fresh({ mods: { health: false, finance: true, planner: true } });
  const G = make(S1);
  assert.equal(G.fsCard('health'), '', 'Health off: not on Today');
  assert.ok(G.fsCard('finance').includes('data-v="account"'), 'first active module: Finance');
  assert.equal(G.fsCard('planner'), '');
  const S2 = fresh({ mods: { health: false, finance: false, planner: true } });
  const H = make(S2);
  assert.equal(H.fsCard('finance'), '');
  assert.ok(H.fsCard('planner').includes('data-v="task"'));
  /* template call sites */
  assert.ok(/\$\{d==today\(\)\?fsCard\('health'\):''\}\$\{ga\?/.test(js), 'Today: right after the date block');
  assert.ok(js.indexOf("fsCard('health')") > js.indexOf('class="dbg"') && js.indexOf("fsCard('health')") < js.indexOf('${todoPendCard(d)}'), 'order: date, card, pending');
  assert.ok(js.includes("+(sub=='accounts'?fsCard('finance'):'')+"), 'Finance accounts view');
  assert.ok(js.includes("(sub=='dashboard'?fsCard('planner')+V.dashboard()"), 'Planner dashboard view');
  assert.ok(fn('fsCard').includes('ctx!=modsFirst(s)'), 'respects the first active module');
  assert.ok(fn('fsVis').includes('modOn('), 'respects modOn per step');
  const hp = src.slice(src.indexOf('${modSwitches()}'), src.indexOf('${modSwitches()}') + 60);
  assert.ok(hp.includes('${fsProfile()}'), 'Profile control sits in My modules');
  assert.ok(!/fsCard[^\n]*todayVis/.test(js), 'todayVis does not apply');
});

t('(h) every row has data-a with an existing handler that opens the action directly', () => {
  const S = fresh();
  const F = make(S);
  const h = F.fsCard('health');
  assert.ok(/data-a="fsx"/.test(h));
  for (const a of ['fsgo', 'fsx', 'fsop']) assert.ok(js.includes("if(a=='" + a + "')"), 'handler ' + a);
  const rows = [...make(fresh({ mods: { health: true, finance: true, planner: true } })).fsCard('health').matchAll(/<button class="fs-r[^"]*" data-a="fsgo" data-v="(\w+)"/g)];
  assert.equal(rows.length, 3);
  const exp = {
    meal: ['go:today', 'click0:logo'], weight: ['click0:todoww'], routine: ['go:gym'],
    account: ['goSection:finance', 'goSub:accounts', 'click0:finadd'], expense: ['goSection:finance', 'goSub:transactions', 'click0:txadd'], budget: ['goSection:finance', 'goSub:budget'],
    task: ['goSection:planner', 'goSub:tasks', 'click0:tnew'], habit: ['goSection:planner', 'goSub:habits', 'click0:hnew'], note: ['goSection:planner', 'goSub:notes', 'click0:nnew'],
  };
  for (const [k, want] of Object.entries(exp)) {
    const G = make(fresh());
    G.fsGo(k);
    assert.deepEqual(G.calls, want, k);
    for (const c of want.filter(x => x.startsWith('click0:'))) assert.ok(js.includes("a=='" + c.slice(7) + "'"), 'existing handler for ' + c);
  }
  const off = make(fresh({ mods: { health: true, finance: false, planner: true } }));
  off.fsGo('account');
  assert.deepEqual(off.calls, [], 'a row of a module that is off does nothing');
  /* rows: >= 44px, line icon, chevron when pending, check when done */
  const css = src.slice(src.indexOf('<style>'), src.indexOf('</style>'));
  assert.ok(/\.fs-r\{[^}]*min-height:48px/.test(css) && /\.fs-x\{[^}]*width:44px;height:44px/.test(css), 'tap targets');
  assert.ok(/\.fs-r\.on\{background:var\(--done-bg\);border-color:var\(--done-line\)\}/.test(css), 'done colours');
  const D = fresh({ wt: { '2026-12-20': 80 }, fs: { steps: ['meal', 'weight', 'routine'], dismissed: false, done: false, seen: '' } });
  const dh = make(D).fsCard('health');
  assert.ok(dh.includes('data-ic="check"') && dh.includes('data-ic="chevron-right"'), 'check for done, chevron for pending');
  assert.ok(/ic\(r\[0\],'ib'\)/.test(fn('fsCard')), 'icon in each row');
  const icn = js.slice(js.indexOf('const ICN={'), js.indexOf('function ic(n,c)'));
  const have = new Set([...icn.matchAll(/^'?([\w-]+)'?:'/gm)].map(x => x[1]));
  for (const m of line(/const FS_ROW=.*/).matchAll(/\['([\w-]+)','/g)) assert.ok(have.has(m[1]), 'ICN has ' + m[1]);
});

t('(i) English and Spanish texts, aria, no emoji, no new !important, no inline-only 700 weights', () => {
  const pairs = {
    'Getting started': 'Primeros pasos', 'Log your first meal': 'Registra tu primera comida', 'Log your weight': 'Registra tu peso', 'Set up your workout routine': 'Configura tu rutina',
    'Add an account': 'Añade una cuenta', 'Log an expense': 'Registra un gasto', 'Set a budget': 'Define un presupuesto', 'Add a task': 'Añade una tarea', 'Create a habit': 'Crea un hábito',
    'Write a note': 'Escribe una nota', 'Hide getting started': 'Ocultar primeros pasos', 'Show getting started': 'Mostrar primeros pasos', 'All set': 'Todo listo',
  };
  const dxf = js.slice(js.indexOf('const DXF={'), js.indexOf('for(const k in DXF)'));
  for (const [e, s] of Object.entries(pairs)) assert.ok(dxf.includes(JSON.stringify(e) + ':' + JSON.stringify(s)), 'es text for ' + e);
  const row = line(/const FS_ROW=.*/);
  for (const k of ['Log your first meal', 'Log your weight', 'Set up your workout routine', 'Add an account', 'Log an expense', 'Set a budget', 'Add a task', 'Create a habit', 'Write a note']) assert.ok(row.includes("'" + k + "'"), 'row text ' + k);
  const card = fn('fsCard') + fn('fsProfile');
  assert.ok(card.includes('aria-label="Hide getting started"') && card.includes('Getting started') && card.includes('Show getting started'));
  assert.ok(/role="progressbar"[^>]*aria-valuemin="0"[^>]*aria-valuenow="\$\{ok\}"[^>]*aria-valuemax="\$\{v\.length\}"/.test(card), 'progressbar aria');
  assert.ok(card.includes("${ok}/${v.length}"), 'counter n/m');
  const EMOJI = /[\u2190-\u21ff\u2300-\u23ff\u2600-\u27bf\u2b00-\u2bff\ufe0f\u{1F000}-\u{1FFFF}]/u;
  assert.equal((card + row + dxf).match(EMOJI), null, 'no emoji');
  assert.ok(!/[\u2014]/.test(card + row + dxf), 'no em dash');
  assert.ok(!/(Getting started|All set|Log your|Add a task)[^"']*[.!]['"]/.test(card + row), 'no trailing period or exclamation');
  const css = src.slice(src.indexOf('/* forma-v154 Getting started card */'), src.indexOf('</style>'));
  assert.ok(css.length > 50 && !/!important/.test(css) && !/font-weight:\s*[78]00/.test(css), 'css clean');
  /* every declared class is used */
  for (const c of ['fs-hd', 'fs-n', 'fs-x', 'fs-r', 'fs-t', 'fs-s', 'on']) assert.ok(card.includes(c) || c == 'on', 'class used: ' + c);
});

t('(j) S.fs is validated on import and load, kept in backup, removed by reset', () => {
  const F = make(fresh());
  const ok = { steps: ['meal', 'account'], dismissed: false, done: false, seen: '2026-12-20' };
  assert.equal(F.fsValid(ok), true);
  assert.equal(F.fsValid({ skip: true }), true);
  for (const bad of [null, [], 'x', 3, { skip: false }, { skip: true, x: 1 }, { ...ok, steps: [] }, { ...ok, steps: ['meal', 'meal'] }, { ...ok, steps: ['meal', 'nope'] }, { ...ok, steps: ['meal', 'account', 'task', 'weight'] },
    { ...ok, dismissed: 'no' }, { ...ok, done: 1 }, { ...ok, seen: 5 }, { ...ok, seen: 'yesterday' }, { ...ok, extra: 1 }, { steps: ['meal'], dismissed: false, done: false }]) assert.equal(F.fsValid(bad), false, JSON.stringify(bad));
  assert.deepEqual(F.fsMigrate(fresh({ fs: ok })).fs, ok, 'valid S.fs is respected');
  assert.deepEqual(F.fsMigrate(fresh({ fs: { steps: ['x'] }, tasks: [{ id: 1 }] })).fs, { skip: true }, 'invalid + data behaves as user with data');
  assert.equal(F.fsMigrate(fresh({ fs: 'junk' })).fs, undefined, 'invalid + no data: dropped, re-decided on first display');
  assert.deepEqual(F.fsMigrate(fresh({ log: { a: [1] } })).fs, { skip: true }, 'absent + data: skip');
  assert.ok(/JSON\.stringify\(fsMigrate\(modsMigrate\(o\)\)\);saveLock=true;try\{localStorage\.setItem\(K,s\)/.test(js), 'import runs fsMigrate');
  assert.ok(/modsMigrate\(S\);fsMigrate\(S\);\nconst save=/.test(js), 'load runs fsMigrate before save is defined');
  assert.ok(js.indexOf('const FS_STEPS=') < js.indexOf('\nlet S={'), 'constants declared before S (no TDZ at load)');
  /* export is JSON.stringify(S); reset erases the whole storage key, so S.fs goes with it; undo specs never list fs */
  assert.ok(fn('bkExport').includes('JSON.stringify(S)'), 'backup contains S.fs');
  assert.ok(fn('rsErase').includes('localStorage.removeItem(K)'), 'reset removes it');
  assert.ok(!/'fs\//.test(fn('undoSpec')) && !/'fs'/.test(fn('undoSpec')), 'undo does not apply');
});

console.log('first-steps ok (' + n + ' groups)');
