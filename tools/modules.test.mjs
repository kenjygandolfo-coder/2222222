/* Dev-only test of the modules feature (forma-v150): S.mods, migration, onboarding steps, nav and reminder gating.
   Run: node tools/modules.test.mjs */
import assert from 'node:assert/strict';
import fs from 'node:fs';
const src = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
function fn(name) {
  const i = src.indexOf('\nfunction ' + name + '(');
  assert.ok(i >= 0, 'function not found: ' + name);
  let d = 0;
  for (let k = src.indexOf('{', i); k < src.length; k++) {
    if (src[k] === '{') d++;
    else if (src[k] === '}' && --d === 0) return src.slice(i + 1, k + 1);
  }
  throw new Error('unbalanced: ' + name);
}
const EMOJI = /[\u2190-\u21ff\u2300-\u23ff\u24b6-\u24ff\u25a0-\u25ff\u2600-\u27bf\u2b00-\u2bff\ufe0f\u{1F000}-\u{1FFFF}]/iu;
const pure = ['modOn', 'modsActive', 'modsFirst', 'modsSecOk', 'modsToggle', 'modsHasData', 'modsMigrate', 'obSeq', 'healthMissing', 'modsNeed', 'modsRemOk'];
const M = new Function(src.match(/const MODS=\[[^\]]*\];/)[0] + pure.map(fn).join('\n') + '\nreturn{' + pure.join(',') + '}')();
const all = { health: true, finance: true, planner: true };

/* (a) modOn and migration */
assert.equal(M.modOn('health', {}), true, 'no S.mods means everything on');
assert.equal(M.modOn('finance', { mods: { finance: false } }), false);
assert.equal(M.modOn('health', { mods: { finance: false } }), true);
const old = M.modsMigrate({ done: 1, p: { sex: 'm' } });
assert.deepEqual(old.mods, all, 'existing user keeps all modules on');
assert.equal(old.curSet, 1, 'existing user needs no currency question');
assert.deepEqual(old.p, { sex: 'm' }, 'profile untouched');
assert.equal(M.modsMigrate({}).mods, undefined, 'new user has no S.mods, so onboarding runs');
assert.deepEqual(M.modsMigrate({ done: 1, mods: { health: false, finance: false, planner: false } }).mods, all, 'at least one stays active');
assert.deepEqual(M.modsMigrate({ done: 1, mods: { health: 'no', finance: false } }).mods, { health: true, finance: false, planner: true }, 'non-booleans are ignored');
assert.deepEqual(M.modsMigrate({ mods: { health: false, finance: false, planner: false } }).mods, { health: false, finance: false, planner: false }, 'onboarding in progress keeps its choice');

/* (i) import without S.mods keeps everything on when there is data */
assert.deepEqual(M.modsMigrate({ log: { '2026-01-01': [1] } }).mods, all);
assert.deepEqual(M.modsMigrate({ fin: { tx: [{}] } }).mods, all);
assert.deepEqual(M.modsMigrate({ tasks: [{}] }).mods, all);
assert.equal(M.modsMigrate({ log: {} }).mods, undefined);
assert.ok(/localStorage\.setItem\(K,JSON\.stringify\(fsMigrate\(modsMigrate\(o\)\)\)\)/.test(src), 'import validates S.mods');
assert.ok(/supMigrate\(S\);modsMigrate\(S\);fsMigrate\(S\);/.test(src), 'load migrates S.mods');

/* (b) the last active module cannot be turned off, off keeps the rest */
let r = M.modsToggle(all, 'finance');
assert.ok(r.ok && r.on === false && r.mods.finance === false && r.mods.health && r.mods.planner);
r = M.modsToggle({ health: false, finance: false, planner: true }, 'planner');
assert.ok(!r.ok && r.last && r.mods.planner === true);
r = M.modsToggle({ health: false, finance: false, planner: true }, 'health');
assert.ok(r.ok && r.on === true);
assert.ok(!M.modsToggle(all, 'study').ok, 'Study is not a module');

/* (c) bottom bar: active modules plus Profile, Study never */
const secKeys = [...src.slice(src.indexOf('const SECTIONS=['), src.indexOf('const SECMAP')).matchAll(/^\['(\w+)',/gm)].map(x => x[1]);
assert.deepEqual(secKeys, ['health', 'finance', 'study', 'planner', 'profile']);
const vis = s => secKeys.filter(k => M.modsSecOk(k, s));
assert.deepEqual(vis({}), ['health', 'finance', 'planner', 'profile'], 'three modules: Study is out');
assert.deepEqual(vis({ mods: { health: true, finance: false, planner: true } }), ['health', 'planner', 'profile']);
assert.deepEqual(vis({ mods: { health: false, finance: true, planner: false } }), ['finance', 'profile']);
assert.ok(/function navBar\(\)\{\$\('#nav'\)\.innerHTML=SECTIONS\.filter\(x=>modsSecOk\(x\[0\],S\)\)/.test(src), 'navBar filters by module');
assert.ok(fn('render').includes('if(!modsSecOk(sec,S)){sec=modsFirst(S)'), 'render never shows an off section');
assert.ok(fn('goSection').includes('!modsSecOk(k,S))k=modsFirst(S)'), 'goSection redirects to the first active module');
assert.ok(src.includes('sec=modsSecOk(n.sec,S)?n.sec:modsFirst(S)'), 'popstate does not restore an off section');
assert.ok(fn('go').includes("&&!modOn('health'))return goSection(modsFirst(S))"), 'Health links redirect when Health is off');

/* (d) startup opens the first active module */
assert.equal(M.modsFirst({ mods: { health: false, finance: true, planner: true } }), 'finance');
assert.equal(M.modsFirst({ mods: { health: false, finance: false, planner: true } }), 'planner');
assert.equal(M.modsFirst({}), 'health');
assert.ok(src.includes('goSection(modsFirst(S));if(!S.done)') && !src.includes("goSection('health');if(!S.done)"), 'startup is not forced to Health');
assert.ok(src.includes("if(modOn('finance'))finSchedRun(true)"), 'no auto-posting at launch when Finance is off');

/* (e) pending rows and reminder switches */
const rr = new Function('S', ['modOn', 'todayVis', 'remCfg', 'remMin', 'remRows', 'modsRemOk', 'remTypes', 'remSwitches'].map(fn).join('\n') + '\nconst ic=()=>"";const LANG="en";return{remRows,remSwitches}');
const S0 = { done: 1, rem: { m: 1, st: 1, c: 1 }, firstDay: '2000-01-01', tv: { steps: true, creatine: true } };
const ctx = { steps: 0, stepMin: 8000, mdue: true, pay: [{ id: 1, date: '2026-12-01', name: 'Rent', dlb: 'x', amt: '1' }] };
const keys = (s) => rr(s).remRows(s, '2026-12-01', 600, ctx).map(x => x.k);
assert.deepEqual(keys(S0), ['w', 's', 'c', 'st', 'm', 'p1_2026-12-01'], 'everything on: unchanged rows');
const noH = { ...S0, mods: { health: false, finance: true, planner: true } };
assert.deepEqual(keys(noH), ['p1_2026-12-01'], 'Health off: no weight, sleep, creatine, steps or measurements rows');
const noF = { ...S0, mods: { health: true, finance: false, planner: true } };
assert.deepEqual(keys(noF), ['w', 's', 'c', 'st', 'm'], 'Finance off: no payment rows');
assert.deepEqual(keys({ ...S0, mods: { health: false, finance: false, planner: true } }), []);
const sw = s => rr(s).remSwitches();
assert.ok(['"w"', '"s"', '"p"', '"b"'].every(k => sw(S0).includes('data-k=' + k)));
assert.ok(!sw(noH).includes('data-k="w"') && !sw(noH).includes('data-k="m"') && sw(noH).includes('data-k="p"') && sw(noH).includes('data-k="b"') && !sw(noH).includes('id="remme"'), 'Health off hides health switches, keeps payments and backup');
assert.ok(!sw(noF).includes('data-k="p"') && sw(noF).includes('data-k="w"') && sw(noF).includes('data-k="b"'), 'Finance off hides payments');
assert.ok(fn('remTypes').includes("['p','card','Scheduled payments'],['b','save','Backup']"), 'remTypes unchanged');
assert.ok(fn('todoPendCard').includes('modsRemOk(S,S._remAsk.k)'), 'skip-ask row follows the module too');

/* (f) timers and popups */
assert.ok(fn('wtick').includes("if(!modOn('health')||"), 'water ticks only with Health');
assert.ok(fn('mprompt').includes("if(!modOn('health')||"), 'monthly measurements prompt only with Health');
assert.ok(fn('rqprompt').includes("!modOn('finance')"), 'payment popup (#srdl) only with Finance');
const due = new Function('S', ['modOn', 'wdue', 'sdue', 'cdue', 'stdue', 'wadue', 'srdue'].map(fn).join('\n') + '\nreturn{wdue,sdue,cdue,stdue,wadue,srdue}')({});
const D = { done: 1 }, DH = { done: 1, mods: { health: false, finance: true, planner: true } }, DF = { done: 1, mods: { health: true, finance: false, planner: true } };
assert.ok(due.wdue(D, 't', false, false) && due.sdue(D, 't', false, false) && due.cdue(D, 't', false, false) && due.stdue(D, 't', false, false, 0, 1, null, 0, 0) && due.wadue(D, 't', false, false, 0, 1, null, 0, 0) && due.srdue(D, false, 1, false, null, 0, 0));
assert.ok(!due.wdue(DH, 't', false, false) && !due.sdue(DH, 't', false, false) && !due.cdue(DH, 't', false, false) && !due.stdue(DH, 't', false, false, 0, 1, null, 0, 0) && !due.wadue(DH, 't', false, false, 0, 1, null, 0, 0) && due.srdue(DH, false, 1, false, null, 0, 0));
assert.ok(!due.srdue(DF, false, 1, false, null, 0, 0) && due.wdue(DF, 't', false, false));
assert.ok(fn('render').includes("if(modOn('health'))mpAutoRun()"), 'meal-plan autorun only with Health');

/* (g) dynamic onboarding steps */
assert.deepEqual(M.obSeq({ finance: true }), [11, 9, 10, 7], 'Finance only: welcome, modules, currency, plan');
assert.deepEqual(M.obSeq({ health: true }), [11, 9, 1, 2, 3, 4, 5, 6, 7], 'Health: six body steps and the plan');
assert.deepEqual(M.obSeq({ planner: true }), [11, 9, 7], 'Planner only: no questions');
assert.deepEqual(M.obSeq({ health: true, finance: true, planner: true }), [11, 9, 1, 2, 3, 4, 5, 6, 10, 7]);
assert.deepEqual(M.obSeq(), [11, 9, 7]);
const chk = new Function('LANG', 'oi', 'S', 'calc', fn('chk') + ';return chk()');
const ck = (L, oi, S) => chk(L, oi, S, () => ({ cm: 0, kg: 0 }));
assert.equal(ck('en', 9, { p: {}, mods: { health: false } }), 'Pick at least one module');
assert.equal(ck('es', 9, { p: {}, mods: { health: false } }), 'Elige al menos un módulo');
assert.equal(ck('en', 9, { p: {}, mods: { finance: true } }), '');
assert.equal(ck('en', 10, { p: {} }), 'Pick your currency');
assert.equal(ck('es', 10, { p: {}, curSet: 1 }), '');
assert.equal(ck('en', 11, { p: {} }), '');
assert.equal(ck('en', 7, { p: {} }), '');
const obr = fn('obr');
for (const t of ['Impulsa tu vida, desde hoy', 'Move your life forward, starting today', '¿Qué quieres mejorar?', 'Elige uno o varios. Puedes cambiarlo cuando quieras.', 'comidas, peso, sueño y gimnasio', 'cuentas, gastos y presupuesto', 'tareas, hábitos y notas', 'Estudios', 'pronto', 'aria-pressed="${!!mo[k]}"', 'class="opt soon" aria-disabled="true"', 'autocomplete="given-name"'])
  assert.ok(obr.includes(t), 'obr() has ' + t);
assert.ok(src.includes("if(oi==sq[sq.length-1])return obEnd()"), 'last step ends onboarding');

/* (j) enabling Health or Finance later asks only what is missing */
assert.deepEqual(M.modsNeed({ p: {} }, 'health'), [1, 2, 3, 4, 5, 6], 'only the questions, no plan screen');
assert.deepEqual(M.modsNeed({ p: { sex: 'm', age: 30, hu: 'cm', h: 175, wu: 'kg', w: 70, act: 1.2, goal: 'cut' } }, 'health'), [], 'complete profile: no flow');
assert.deepEqual(M.modsNeed({ p: { sex: 'm', age: 30, hu: 'cm', h: 175, wu: 'kg', w: '', act: 1.2 } }, 'health'), [4, 6]);
assert.deepEqual(M.modsNeed({ p: {} }, 'finance'), [10]);
assert.deepEqual(M.modsNeed({ p: {}, curSet: 1 }, 'finance'), []);
assert.deepEqual(M.modsNeed({ p: {} }, 'planner'), []);
const tog = fn('modTog');
assert.ok(tog.includes('if(obFix(k))return;'), 'turning a module on runs the complete flow first');
assert.ok(fn('obFix').includes('modsNeed(S,k)'));

/* (h) texts */
for (const n of ['obr', 'modTog', 'modSwitches', 'obEnd', 'obFix']) {
  const f = fn(n);
  assert.equal(f.match(EMOJI), null, n + '() has an emoji');
  assert.ok(!f.includes('\u2014'), n + '() has an em dash');
}
assert.ok(!/(toast|textContent=)\([^)]*!['"`]/.test(tog), 'no exclamation in toasts');
for (const t of ['Tus datos se guardan. Puedes volver a activarlo cuando quieras.', 'Your data is kept. You can turn it back on whenever you want.', 'Siempre queda al menos un módulo activo', 'Keep at least one module on'])
  assert.ok(tog.includes(t), 'modTog has ' + t);
assert.ok(fn('modSwitches').includes('aria-pressed="${on}"') && fn('modSwitches').includes("aria-disabled=\"true\"") && fn('modSwitches').includes("es?'Activado':'On'") && fn('modSwitches').includes("'Desactivado':'Off'"), 'switches follow the On/Off pattern with aria');
assert.ok(src.includes('"My modules":"Mis módulos"'), 'My modules is translated');
const icn = src.slice(src.indexOf('const ICN={'), src.indexOf('function ic(n,c)'));
for (const k of ['heart', 'wallet', 'checks', 'grip']) assert.ok(new RegExp("^'?" + k + "'?:'<(path|circle|rect)[^\\n]*/>',?$", 'm').test(icn), 'ICN ' + k + ' is a one-line svg fragment');
assert.ok(src.includes("<h3>${ic('grip')}My modules</h3>"), 'My modules card in Profile');
/* Profile hides the Health cards when Health is off */
const plan = src.slice(src.indexOf('\nplan(){'), src.indexOf('\nfoods(){'));
assert.ok(plan.includes("const hon=modOn('health')") && plan.includes("hon&&['data','cust'].includes(pfSub)") && plan.includes("hon?'<p class=\"cap\">Water reminders") && plan.includes("['data','user','My data and goal',hon]") && plan.includes("['cust','sliders-horizontal','Customize Today',hon]"), 'Profile gates the data subscreen, Customize Today and their rows behind Health');
console.log('ok modules');

/* review fixes: currency flag and complete-Health reminder switches */
const planner = M.modsMigrate({ done: 1, mods: { health: false, finance: false, planner: true } });
assert.equal(planner.curSet, undefined, 'reload keeps the currency unset for a Planner-only user');
assert.deepEqual(M.modsNeed({ ...planner, mods: { ...planner.mods, finance: true } }, 'finance'), [10], 'enabling Finance later asks for the currency');
assert.deepEqual(M.modsNeed({ curSet: 1 }, 'finance'), [], 'currency already chosen: no question');
assert.ok(/function remSwitches\(h\)/.test(src), 'remSwitches keeps the complete-Health flag (the onboarding plan screen no longer shows switches, forma-v166)');
assert.ok(sw(noH).includes('data-k="w"') === false && rr(noH).remSwitches(true).includes('data-k="w"') && rr(noH).remSwitches(true).includes('id="remme"') && !rr(noF).remSwitches(true).includes('data-k="p"'), 'complete-Health flow shows Health switches while S.mods.health is still off');
/* (obq) cancel and finish */
const oe = fn('obEnd'), oc = fn('obCancel');
assert.ok(!/S\.mods/.test(oc), 'cancel leaves S.mods untouched');
assert.ok(/if\(obq\)\{const k=obq\.k;S\.mods=Object\.assign\(/.test(oe), 'finish enables only the flow module');
