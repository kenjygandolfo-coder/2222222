#!/usr/bin/env node
/* Dev-only tool (forma-v147): cascade report, dead-declaration pruner and equivalence verifier for the <style> block of index.html.
   Self-contained (node only). Usage:
     node tools/css-cascade-report.mjs               report (counts, KB, dead list by rule and line)
     node tools/css-cascade-report.mjs --prune       write the pruned <style> into index.html (only the <style> content changes) and print the diff summary
     node tools/css-cascade-report.mjs --verify      prune in memory and prove equivalence (final map identical for ALL keys, order, bytes outside <style>, ...)
     node tools/css-cascade-report.mjs --check       exit 1 if any dead declaration remains (used by css-cascade.test.mjs)
     add a file path as last argument to work on another html file.

   DEFINITION (strict). A declaration is DEAD when, for EVERY individual selector of its rule (selector lists are split on top-level commas,
   whitespace-normalised), a LATER rule in the SAME at-rule context (same chain of @media/@supports) contains the EXACT same property with
   importance not lower (a !important declaration is only killed by another !important). Same-rule repeats are never dead: they are fallbacks
   (display:-webkit-box;display:flex  /  background:#fff;background:linear-gradient(...)).
   A rule is dead as a whole only when all its declarations are dead; then the rule is removed, otherwise only the dead declarations are.

   NOT considered a safe equivalence (never pruned, never merged by this tool):
     - different selectors that hit the same element (.a.b vs .b.a, #x .y vs .y, a,b vs a): keys are exact normalised strings.
       `a,b{x}` followed by `a{x}` is dead only for `a`, so it is NOT removed (no coverage for `b`).
     - rules in another context (@media, @supports, prefers-color-scheme, html.glgo, body.rtv, :root[data-theme] are distinct selectors/contexts).
     - shorthand vs longhand: `margin:0` later does override an earlier `margin-top`, and `margin-top` later does NOT override an earlier `margin`
       entirely. Only the identical property name counts; partially overridden properties are left alone.
     - values with var(), calc(), color-mix(), vendor prefixes (-webkit-*) are compared only by property name, never by value.
     - a dead declaration whose only later covering declarations use clamp()/min()/max() is DEFERRED (old parsers drop the winner and would fall
       back to the "dead" value). Listed in the report, kept.
     - declarations inside dark-theme blocks (@media(prefers-color-scheme:dark) or selectors with [data-theme=...]) are DEFERRED: the 29/30 pairs must stay byte identical.
     - rules with nested rules inside the body, @keyframes, @font-face and other non-nesting at-rules are opaque: kept as they are. */
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

/* ---------- low-level scanning ---------- */
/* returns index just after the construct starting at i if it is a comment/string, else i */
function skipLit(s, i) {
  const c = s[i];
  if (c === '/' && s[i + 1] === '*') { const e = s.indexOf('*/', i + 2); return e < 0 ? s.length : e + 2; }
  if (c === '"' || c === "'") {
    let k = i + 1;
    while (k < s.length && s[k] !== c) { if (s[k] === '\\') k++; k++; }
    return k + 1;
  }
  return i;
}
/* find first top-level char in `stops` from i (outside comments, strings, (), []); returns -1 if none. Stops at `end`. */
function findTop(s, i, end, stops) {
  let par = 0, br = 0;
  while (i < end) {
    const j = skipLit(s, i);
    if (j !== i) { i = j; continue; }
    const c = s[i];
    if (c === '\\') { i += 2; continue; }
    if (c === '(') par++; else if (c === ')') par = Math.max(0, par - 1);
    else if (c === '[') br++; else if (c === ']') br = Math.max(0, br - 1);
    else if (!par && !br && stops.includes(c)) return i;
    i++;
  }
  return -1;
}
/* matching close brace for the '{' at index o; returns index of '}' or -1 */
function matchBrace(s, o, end) {
  let d = 0, i = o;
  while (i < end) {
    const j = skipLit(s, i);
    if (j !== i) { i = j; continue; }
    const c = s[i];
    if (c === '\\') { i += 2; continue; }
    if (c === '(') { /* skip parenthesised content (url(data:...;{}) etc.) */
      let p = 1; i++;
      while (i < end && p) { const k = skipLit(s, i); if (k !== i) { i = k; continue; } if (s[i] === '\\') { i += 2; continue; } if (s[i] === '(') p++; else if (s[i] === ')') p--; i++; }
      continue;
    }
    if (c === '{') d++;
    else if (c === '}') { d--; if (!d) return i; }
    i++;
  }
  return -1;
}
const WS = /\s/;
function skipWsComments(s, i, end) {
  for (;;) {
    while (i < end && WS.test(s[i])) i++;
    if (s[i] === '/' && s[i + 1] === '*') { i = skipLit(s, i); continue; }
    return i;
  }
}
const stripComments = s => { let out = '', i = 0; while (i < s.length) { const j = skipLit(s, i); if (j !== i && (s[i] === '/')) { i = j; continue; } if (j !== i) { out += s.slice(i, j); i = j; continue; } out += s[i++]; } return out; };
export const normSel = s => stripComments(s).replace(/\s+/g, ' ').trim();
export function splitSelectors(sel) {
  const out = []; let i = 0, last = 0;
  for (;;) { const k = findTop(sel, i, sel.length, ','); if (k < 0) break; out.push(sel.slice(last, k)); last = i = k + 1; }
  out.push(sel.slice(last));
  return out.map(normSel).filter(Boolean);
}

/* ---------- parser ---------- */
/* Returns {items, rules, lineAt}. Items: {kind:'rule'|'group'|'leaf', ...}; rules is the flat list (document order) of analysable style rules. */
export function parseCss(css) {
  const rules = [];
  const lineStarts = [0]; for (let i = 0; i < css.length; i++) if (css[i] === '\n') lineStarts.push(i + 1);
  const lineAt = off => { let lo = 0, hi = lineStarts.length - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (lineStarts[m] <= off) lo = m; else hi = m - 1; } return lo + 1; };
  function block(start, end, ctx) {
    const items = []; let p = start;
    for (;;) {
      p = skipWsComments(css, p, end);
      if (p >= end) break;
      const o = findTop(css, p, end, '{;}');
      if (o < 0 || css[o] === '}') { items.push({ kind: 'leaf', start: p, end, raw: css.slice(p, end) }); break; }
      if (css[o] === ';') { items.push({ kind: 'leaf', start: p, end: o + 1, raw: css.slice(p, o + 1) }); p = o + 1; continue; }
      const close = matchBrace(css, o, end);
      if (close < 0) throw new Error('unbalanced braces near line ' + lineAt(p));
      const prelude = normSel(css.slice(p, o));
      const item = { start: p, end: close + 1, prelude, line: lineAt(p) };
      if (prelude[0] === '@') {
        if (/^@(media|supports|layer|container)\b/i.test(prelude)) {
          item.kind = 'group'; item.items = block(o + 1, close, ctx + prelude.replace(/\s+/g, '') + '|');
        } else { item.kind = 'leaf'; item.raw = css.slice(p, close + 1); }
      } else {
        const body = [o + 1, close];
        if (findTop(css, o + 1, close, '{') >= 0) { item.kind = 'leaf'; item.raw = css.slice(p, close + 1); item.nested = true; }
        else {
          item.kind = 'rule'; item.ctx = ctx; item.sels = splitSelectors(prelude); item.decls = parseDecls(o + 1, close);
          item.bodyStart = body[0]; item.bodyEnd = body[1]; item.id = rules.length; rules.push(item);
        }
      }
      items.push(item); p = close + 1;
    }
    return items;
  }
  function parseDecls(a, b) {
    const decls = []; let p = a;
    for (;;) {
      p = skipWsComments(css, p, b);
      /* a lone comment run before the first declaration is not part of the declaration; keep the start of real text */
      if (p >= b) break;
      let e = findTop(css, p, b, ';'); const semi = e >= 0; if (e < 0) e = b;
      const text = css.slice(p, e), colon = findTop(text, 0, text.length, ':');
      if (colon > 0) {
        let value = normSel(text.slice(colon + 1)); const m = /\s*!\s*important\s*$/i.exec(value);
        if (m) value = value.slice(0, m.index);
        decls.push({ prop: normSel(text.slice(0, colon)).toLowerCase(), value, important: !!m, start: p, end: semi ? e + 1 : e, line: lineAt(p) });
      }
      p = semi ? e + 1 : b;
    }
    return decls;
  }
  const items = block(0, css.length, '');
  return { items, rules, lineAt };
}

/* ---------- analysis ---------- */
const FN = /\b(clamp|min|max)\(/i;
const isDarkRule = r => /prefers-color-scheme:dark/.test(r.ctx) || r.sels.some(s => /\[data-theme/.test(s));
const FAMILY = new Set(['margin', 'padding', 'border', 'background', 'font', 'flex', 'grid', 'transition', 'animation', 'inset', 'overflow', 'gap', 'outline', 'text-decoration', 'list-style', 'place-items', 'place-content', 'mask', 'columns']);
const family = p => { const f = p.split('-')[0]; return FAMILY.has(f) ? f : null; };
export const keyOf = (ctx, sel, prop) => ctx + '§' + sel + '§' + prop;

/* Final value per key (ctx, selector, property) honouring order and importance. */
export function finalMap(parsed) {
  const m = new Map();
  for (const r of parsed.rules) for (const s of r.sels) for (const d of r.decls) {
    const k = keyOf(r.ctx, s, d.prop), cur = m.get(k);
    if (!cur || d.important || !cur.important) m.set(k, { value: d.value, important: d.important });
  }
  return m;
}

/* classes: 'dead' (prunable), 'clamp' (deferred), 'dark' (deferred) */
export function analyze(parsed) {
  /* index: ctx§sel§prop -> [{rule, decl}] in document order */
  const idx = new Map();
  for (const r of parsed.rules) for (const s of r.sels) for (const d of r.decls) {
    const k = keyOf(r.ctx, s, d.prop); (idx.get(k) || idx.set(k, []).get(k)).push({ r, d });
  }
  const found = [];
  for (const r of parsed.rules) {
    r.decls.forEach(d => {
      let plain = true, anyCover = true;
      for (const s of r.sels) {
        const list = idx.get(keyOf(r.ctx, s, d.prop));
        const later = list.filter(x => x.r.id > r.id && (x.d.important || !d.important));
        if (!later.length) { anyCover = false; break; }
        if (!later.some(x => !FN.test(x.d.value))) plain = false;
      }
      d.cls = !anyCover ? null : isDarkRule(r) ? 'dark' : !plain ? 'clamp' : 'dead';
      if (d.cls) {
        const sameSel = r.sels.some(s => parsed.rules.some(w => w.ctx === r.ctx && w.sels.includes(s) && w.decls.some(x => x.prop !== d.prop && family(x.prop) && family(x.prop) === family(d.prop))));
        found.push({ rule: r, decl: d, cls: d.cls, risk: d.cls !== 'dead' ? d.cls : r.ctx ? 'media' : sameSel ? 'shorthand-family' : 'pure' });
      }
    });
    r.allDead = r.decls.length > 0 && r.decls.every(d => d.cls === 'dead');
  }
  return { found, dead: found.filter(f => f.cls === 'dead'), deferred: found.filter(f => f.cls !== 'dead') };
}

/* ---------- prune ---------- */
/* Returns {css, removedDecls, removedRules}. Only dead (cls==='dead') declarations are removed. */
export function prune(css) {
  const parsed = parseCss(css), an = analyze(parsed);
  const cuts = []; let removedDecls = 0, removedRules = 0;
  const eatTail = (end) => { let e = end; while (e < css.length && (css[e] === ' ' || css[e] === '\t')) e++; if (css[e] === '\r') e++; if (css[e] === '\n') e++; else return end; return e; };
  function walk(items) {
    let all = items.length > 0;
    for (const it of items) {
      if (it.kind === 'rule' && it.allDead) { cuts.push([it.start, eatTail(it.end)]); removedRules++; removedDecls += it.decls.length; }
      else if (it.kind === 'group') { if (!walk(it.items)) all = false; else { /* every child removed: drop the empty group */
        const cutsInside = it.items.length; if (cutsInside) { while (cuts.length && cuts[cuts.length - 1][0] > it.start) cuts.pop(); cuts.push([it.start, eatTail(it.end)]); } else all = false; } }
      else {
        all = false;
        if (it.kind === 'rule') {
          const ds = it.decls;
          ds.forEach((d, i) => {
            if (d.cls !== 'dead') return;
            const next = ds[i + 1]; const stop = next ? next.start : it.bodyEnd;
            /* when the last declaration goes, keep whitespace before '}' as is */
            cuts.push([d.start, next ? stop : d.end]); removedDecls++;
          });
        }
      }
    }
    return all;
  }
  /* group removal bookkeeping is easier recomputed: count rules/decls after the walk */
  walk(parsed.items);
  /* normalise cuts: sort, drop overlaps (outer group cuts replace inner ones) */
  cuts.sort((a, b) => a[0] - b[0] || b[1] - a[1]);
  const merged = []; for (const c of cuts) { const l = merged[merged.length - 1]; if (l && c[0] < l[1]) { if (c[1] > l[1]) l[1] = c[1]; } else merged.push([...c]); }
  let out = '', pos = 0; for (const [a, b] of merged) { out += css.slice(pos, a); pos = b; } out += css.slice(pos);
  /* a removed last declaration may leave `x:1;;`-free text but a dangling ';' before '}' is valid CSS; nothing to fix */
  return { css: out, removedDecls, removedRules, dead: an.dead.length, deferred: an.deferred.length };
}

/* ---------- html helpers ---------- */
export function splitHtml(html) {
  const a = html.indexOf('<style>') + 7, b = html.indexOf('</style>');
  if (a < 7 || b < 0) throw new Error('no <style> block');
  return { pre: html.slice(0, a), css: html.slice(a, b), post: html.slice(b), styleLine: html.slice(0, a).split('\n').length };
}

/* ---------- verification ---------- */
export const countImportant = css => (css.match(/!important/g) || []).length;
export function darkPairs(css) {
  const p = parseCss(css); const A = ':root:not([data-theme="light"])', B = ':root[data-theme="dark"]';
  const norm = r => r.decls.filter(d => !(d.prop === 'color-scheme' && d.value === 'dark')).map(d => d.prop + ':' + d.value + (d.important ? '!' : '')).join(';');
  const stand = new Map();
  for (const r of p.rules) if (!/prefers-color-scheme/.test(r.ctx)) for (const s of r.sels) if (s.includes(B)) (stand.get(s) || stand.set(s, []).get(s)).push(norm(r));
  let pairs = 0, bad = [];
  for (const r of p.rules) if (/prefers-color-scheme:dark/.test(r.ctx)) for (const s of r.sels) if (s.includes(A)) {
    pairs++; const want = norm(r), have = stand.get(s.split(A).join(B)) || [];
    if (!have.includes(want)) bad.push(s);
  }
  return { pairs, bad };
}
const braceBalance = s => { try { parseCss(s); } catch { return false; } let d = 0, i = 0; while (i < s.length) { const j = skipLit(s, i); if (j !== i) { i = j; continue; } if (s[i] === '(') { let p = 1; i++; while (i < s.length && p) { const k = skipLit(s, i); if (k !== i) { i = k; continue; } if (s[i] === '(') p++; else if (s[i] === ')') p--; i++; } continue; } if (s[i] === '{') d++; else if (s[i] === '}') { d--; if (d < 0) return false; } i++; } return d === 0; };
const sig = r => r.ctx + '§' + r.sels.join(',');
const leafSigs = parsed => { const out = []; (function w(items, ctx) { for (const it of items) { if (it.kind === 'leaf') out.push(ctx + it.raw.replace(/\s+/g, ' ')); else if (it.kind === 'group') w(it.items, ctx + it.prelude + '|'); } })(parsed.items, ''); return out; };
const isSubseq = (small, big, eq) => { let i = 0; for (const b of big) if (i < small.length && eq(small[i], b)) i++; return i === small.length; };

/* verifies that `after` is equivalent to `before` (css strings). Returns {ok, checks:[{name, ok, detail}]} */
export function verify(before, after, htmlBefore, htmlAfter) {
  const checks = []; const add = (name, ok, detail = '') => checks.push({ name, ok, detail });
  const pb = parseCss(before), pa = parseCss(after), mb = finalMap(pb), ma = finalMap(pa);
  const diffs = [];
  for (const [k, v] of mb) { const w = ma.get(k); if (!w || w.value !== v.value || w.important !== v.important) diffs.push(k + ' : ' + JSON.stringify(v) + ' -> ' + JSON.stringify(w)); }
  for (const k of ma.keys()) if (!mb.has(k)) diffs.push(k + ' : (new key)');
  add('final map identical for all ' + mb.size + ' keys (ctx, selector, property)', diffs.length === 0, diffs.slice(0, 10).join('\n'));
  const survive = pa.rules.map(r => ({ s: sig(r), d: r.decls.map(d => d.prop + ':' + d.value + d.important) }));
  const orig = pb.rules.map(r => ({ s: sig(r), d: r.decls.map(d => d.prop + ':' + d.value + d.important) }));
  add('surviving rules keep their relative order and declarations are a subsequence', isSubseq(survive, orig, (x, y) => x.s === y.s && isSubseq(x.d, y.d, (p, q) => p === q)));
  add('@keyframes/@font-face/opaque blocks unchanged', JSON.stringify(leafSigs(pb)) === JSON.stringify(leafSigs(pa)));
  add('brace balance (before and after)', braceBalance(before) && braceBalance(after));
  const db = darkPairs(before), da = darkPairs(after);
  add('dark theme pairs still identical (' + da.pairs + ' pairs, before ' + db.pairs + ')', da.bad.length === 0 && da.pairs === db.pairs, da.bad.join('\n'));
  add('!important count does not rise (' + countImportant(before) + ' -> ' + countImportant(after) + ')', countImportant(after) <= countImportant(before));
  if (htmlBefore != null) { const x = splitHtml(htmlBefore), y = splitHtml(htmlAfter); add('bytes outside <style> unchanged', x.pre === y.pre && x.post === y.post); }
  return { ok: checks.every(c => c.ok), checks };
}

/* ---------- reporting ---------- */
export function summarize(css) {
  const p = parseCss(css), an = analyze(p), keys = new Set();
  let decls = 0; for (const r of p.rules) { decls += r.decls.length; for (const s of r.sels) keys.add(r.ctx + '§' + s); }
  const dupKeys = new Map(); for (const r of p.rules) for (const s of r.sels) dupKeys.set(r.ctx + '§' + s, (dupKeys.get(r.ctx + '§' + s) || 0) + 1);
  const bytes = list => list.reduce((a, f) => a + f.decl.end - f.decl.start, 0);
  return {
    bytes: Buffer.byteLength(css), rules: p.rules.length, decls, important: countImportant(css), repeatedKeys: [...dupKeys.values()].filter(n => n > 1).length,
    dead: an.dead.length, deadRules: an.dead.length ? p.rules.filter(r => r.allDead).length : 0, deadBytes: bytes(an.dead), deferred: an.deferred.length, an, parsed: p
  };
}
export function formatReport(css, styleLine = 1, title = 'css-cascade-report') {
  const s = summarize(css), L = [];
  const kb = n => (n / 1024).toFixed(1) + ' KB';
  L.push(`${title}: <style> ${kb(s.bytes)}, ${s.rules} rules, ${s.decls} declarations, ${s.important} !important, ${s.repeatedKeys} repeated (context, selector) keys`);
  L.push(`dead declarations (strict): ${s.dead}  | fully dead rules: ${s.deadRules}  | removable ~${kb(s.deadBytes)} (declaration text only)  | deferred: ${s.deferred}`);
  const byRisk = {}; for (const f of s.an.found) byRisk[f.risk] = (byRisk[f.risk] || 0) + 1;
  L.push('by risk: ' + (Object.entries(byRisk).map(([k, v]) => k + '=' + v).join(', ') || 'none'));
  const line = off => styleLine - 1 + s.parsed.lineAt(off);
  const groups = new Map(); for (const f of s.an.found) (groups.get(f.rule.id) || groups.set(f.rule.id, []).get(f.rule.id)).push(f);
  for (const [, fs_] of groups) {
    const r = fs_[0].rule;
    L.push(`L${line(r.start)} ${r.ctx ? '[' + r.ctx.slice(0, -1) + '] ' : ''}${r.sels.join(', ')}${r.allDead ? '  (WHOLE RULE)' : ''}`);
    for (const f of fs_) L.push(`    L${line(f.decl.start)} ${f.decl.prop}:${f.decl.value}${f.decl.important ? ' !important' : ''}  [${f.risk}${f.cls === 'dead' ? '' : ', DEFERRED'}]`);
  }
  return L.join('\n');
}

/* ---------- CLI ---------- */
const isMain = process.argv[1] && fileURLToPath(import.meta.url) === fs.realpathSync(process.argv[1]);
if (isMain) {
  const args = process.argv.slice(2), mode = args.find(a => a.startsWith('--')) || '--report';
  const file = args.filter(a => !a.startsWith('--')).pop() || fileURLToPath(new URL('../index.html', import.meta.url));
  const html = fs.readFileSync(file, 'utf8'), h = splitHtml(html);
  if (mode === '--report') console.log(formatReport(h.css, h.styleLine));
  else if (mode === '--check') {
    const s = summarize(h.css);
    if (s.dead) { console.log(formatReport(h.css, h.styleLine)); process.exit(1); }
    console.log('css-cascade-report --check: 0 dead declarations (' + s.deferred + ' deferred)');
  } else if (mode === '--prune' || mode === '--verify') {
    const r = prune(h.css), after = html.slice(0, h.pre.length) + r.css + h.post;
    const v = verify(h.css, r.css, html, after);
    console.log('BEFORE\n' + formatReport(h.css, h.styleLine, 'before'));
    console.log('\nAFTER\n' + formatReport(r.css, h.styleLine, 'after').split('\n').slice(0, 3).join('\n'));
    console.log(`\nremoved ${r.removedDecls} declarations (${r.removedRules} whole rules); <style> ${(Buffer.byteLength(h.css) / 1024).toFixed(1)} KB -> ${(Buffer.byteLength(r.css) / 1024).toFixed(1)} KB (-${((Buffer.byteLength(h.css) - Buffer.byteLength(r.css)) / 1024).toFixed(1)} KB)`);
    for (const c of v.checks) console.log((c.ok ? 'PASS ' : 'FAIL ') + c.name + (c.ok || !c.detail ? '' : '\n' + c.detail));
    if (!v.ok) { console.log('VERIFY FAILED: nothing written'); process.exit(1); }
    if (mode === '--prune') { fs.writeFileSync(file, after); console.log('written ' + file); }
    else console.log('verify OK (nothing written)');
  } else { console.error('unknown mode ' + mode); process.exit(2); }
}
