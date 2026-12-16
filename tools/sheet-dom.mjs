/* Dev-only helper (forma-v195): a small real DOM tree for the bottom sheet tests. The older harnesses keep every root as a string; the bottom sheet needs real
   elements (ids that exist only while rendered, focus, classList, dataset, closest, querySelector, fixed-position styles, scrollTop, events that bubble), so this
   module parses the HTML the real index.html code writes into #shroot, serialises it back, and dispatches clicks through onclick handlers (the dd widget) and then
   the document listeners, like a browser. It models only what the sheet code and dd() touch. It does NOT lay anything out: rectangles are set by the test. */
const VOID = new Set(['input', 'br', 'hr', 'img', 'meta', 'link']);
const camel = k => k.replace(/-([a-z])/g, (_, c) => c.toUpperCase());
const dash = k => k.replace(/[A-Z]/g, c => '-' + c.toLowerCase());

export function createDom(hooks = {}) {
  const note = () => hooks.mutate && hooks.mutate();
  let active = null;
  const docListeners = hooks.docListeners || {};

  class Node_ { constructor() { this.parentNode = null; this.children = [] } get firstChild() { return this.children[0] || null } get lastChild() { return this.children[this.children.length - 1] || null }
    get nextSibling() { const p = this.parentNode; if (!p) return null; return p.children[p.children.indexOf(this) + 1] || null } }
  class Text extends Node_ { constructor(t) { super(); this.nodeType = 3; this.data = t } get textContent() { return dec(this.data) } }
  const dec = s => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');

  class El extends Node_ {
    constructor(tag) {
      super(); this.nodeType = 1; this.tagName = tag.toUpperCase(); this._tag = tag.toLowerCase(); this.attrs = []; this._v = undefined; this._ck = undefined; this.onclick = null;
      this.scrollTop = 0; this.scrollHeight = 0; this.offsetHeight = 0; this.offsetWidth = 0; this._rect = { top: 0, left: 0, width: 0, height: 0, right: 0, bottom: 0 };
      this.selectionStart = 0; this.selectionEnd = 0; this.disabled = false; this._sel = undefined; this.scrolled = [];
      const st = {}; Object.defineProperty(st, 'setProperty', { value: (k, v) => { st[k] = String(v) }, enumerable: false }); Object.defineProperty(st, 'getPropertyValue', { value: k => st[k] || '', enumerable: false }); this.style = st;
      const self = this;
      this.classList = { add: (...c) => { const s = self._cls(); c.forEach(x => s.add(x)); self._setCls(s) }, remove: (...c) => { const s = self._cls(); c.forEach(x => s.delete(x)); self._setCls(s) },
        toggle: (c, on) => { const s = self._cls(), want = on === undefined ? !s.has(c) : !!on; want ? s.add(c) : s.delete(c); self._setCls(s); return want }, contains: c => self._cls().has(c) };
      this.dataset = new Proxy({}, { get: (_, k) => { const v = self.getAttribute('data-' + dash(String(k))); return v === null ? undefined : v }, set: (_, k, v) => { self.setAttribute('data-' + dash(String(k)), v); return true }, has: (_, k) => self.hasAttribute('data-' + dash(String(k))) });
    }
    _cls() { return new Set((this.getAttribute('class') || '').split(/\s+/).filter(Boolean)) }
    _setCls(s) { const o = this.getAttribute('class'), n = [...s].join(' '); if (o !== n) { this.setAttribute('class', n) } }
    get id() { return this.getAttribute('id') || '' } set id(v) { this.setAttribute('id', v) }
    get className() { return this.getAttribute('class') || '' } set className(v) { this.setAttribute('class', v) }
    getAttribute(k) { const a = this.attrs.find(x => x[0] === k); return a ? a[1] : null }
    hasAttribute(k) { return this.attrs.some(x => x[0] === k) }
    setAttribute(k, v) { const a = this.attrs.find(x => x[0] === k); v = String(v); if (a) { if (a[1] === v) return; a[1] = v } else this.attrs.push([k, v]); if (k === 'class' || k === 'hidden' || k === 'data-ov') note() }
    removeAttribute(k) { const i = this.attrs.findIndex(x => x[0] === k); if (i >= 0) { this.attrs.splice(i, 1); if (k === 'hidden' || k === 'class' || k === 'data-ov') note() } }
    get hidden() { return this.hasAttribute('hidden') } set hidden(v) { v ? this.setAttribute('hidden', '') : this.removeAttribute('hidden') }
    get type() { return (this.getAttribute('type') || (this._tag === 'input' ? 'text' : '')).toLowerCase() }
    get isConnected() { let n = this; while (n.parentNode) n = n.parentNode; return n === root || n === docNode }
    get options() { return this._tag === 'select' ? qs(this, 'option') : undefined } /* options inside an <optgroup> count (the finance category pickers use them) */
    get value() {
      if (this._v !== undefined) return this._v;
      if (this._tag === 'select') { const o = this.options, s = this._sel !== undefined ? o[this._sel] : (o.find(x => x.hasAttribute('selected')) || o[0]); return s ? (s.getAttribute('value') ?? s.textContent) : '' }
      if (this._tag === 'textarea') return this.textContent;
      if (this._tag === 'option') return this.getAttribute('value') ?? this.textContent;
      return this.getAttribute('value') || '' }
    set value(v) { if (this._tag === 'select') { this._sel = this.options.findIndex(o => (o.getAttribute('value') ?? o.textContent) === String(v)); return } this._v = String(v) }
    get selectedIndex() { if (this._tag !== 'select') return -1; if (this._sel !== undefined) return this._sel; const i = this.options.findIndex(x => x.hasAttribute('selected')); return i >= 0 ? i : (this.options.length ? 0 : -1) }
    set selectedIndex(i) { this._sel = i }
    get checked() { return this._ck !== undefined ? this._ck : this.hasAttribute('checked') } set checked(v) { this._ck = !!v }
    get defaultSelected() { return this.hasAttribute('selected') }
    get innerHTML() { return this.children.map(ser).join('') }
    set innerHTML(h) { this.children.forEach(c => { c.parentNode = null }); this.children = []; parseInto(this, String(h)); note() }
    get textContent() { return this.children.map(c => c.nodeType === 3 ? c.textContent : c.textContent).join('') }
    set textContent(t) { this.children.forEach(c => { c.parentNode = null }); this.children = [new Text(String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;'))]; this.children[0].parentNode = this; note() }
    insertAdjacentHTML(pos, h) { if (pos !== 'beforeend') throw new Error('insertAdjacentHTML: only beforeend'); parseInto(this, String(h)); note() }
    appendChild(n) { if (n.parentNode) n.remove(); n.parentNode = this; this.children.push(n); note(); return n }
    remove() { const p = this.parentNode; if (!p) return; p.children.splice(p.children.indexOf(this), 1); this.parentNode = null; if (active && (active === this || this.contains(active))) active = null; note() }
    after(n) { const p = this.parentNode; if (n.parentNode) n.remove(); n.parentNode = p; p.children.splice(p.children.indexOf(this) + 1, 0, n); note() }
    contains(x) { for (let n = x; n; n = n.parentNode) if (n === this) return true; return false }
    closest(sel) { for (let n = this; n && n.nodeType === 1; n = n.parentNode) if (matches(n, sel)) return n; return null }
    matches(sel) { return matches(this, sel) }
    querySelector(sel) { return qs(this, sel)[0] || null }
    querySelectorAll(sel) { return qs(this, sel) }
    getBoundingClientRect() { const r = this._rect; return { top: r.top, left: r.left, width: r.width, height: r.height, right: r.left + r.width, bottom: r.top + r.height } }
    focus() { if (this.disabled || this.closest('[hidden]')) return; const was = active; active = this; if (was !== this) fire('focusin', this) }
    blur() { if (active === this) active = null }
    setSelectionRange(a, b) { this.selectionStart = a; this.selectionEnd = b }
    select() {} scrollIntoView(o) { this.scrolled.push(o || {}) } setPointerCapture() {}
    get offsetParent() { return this.closest('[hidden]') ? null : {} }
    click() { dispatchClick(this) }
  }
  const root = new El('div'); root.setAttribute('id', 'shroot');
  const docNode = new El('body'); docNode.appendChild(root);
  const ser = n => { if (n.nodeType === 3) return n.data; const a = n.attrs.map(([k, v]) => v === '' && /^(hidden|disabled|checked|selected)$/.test(k) ? ' ' + k : ` ${k}="${v}"`).join(''); return VOID.has(n._tag) ? `<${n._tag}${a}>` : `<${n._tag}${a}>${n.children.map(ser).join('')}</${n._tag}>` };
  function parseInto(parent, h) {
    const re = /<!--[\s\S]*?-->|<\/([a-zA-Z0-9]+)\s*>|<([a-zA-Z][a-zA-Z0-9]*)((?:\s+[^\s=>\/]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+))?)*)\s*(\/?)>|([^<]+|<)/g; let m; const st = [parent];
    while ((m = re.exec(h))) {
      const top = st[st.length - 1];
      if (m[1]) { const t = m[1].toLowerCase(); for (let i = st.length - 1; i > 0; i--) if (st[i]._tag === t) { st.length = i; break } continue }
      if (m[2]) { const e = new El(m[2]); const ar = /([^\s=>\/]+)(?:\s*=\s*("([^"]*)"|'([^']*)'|([^\s>]+)))?/g; let a; while ((a = ar.exec(m[3] || ''))) e.attrs.push([a[1], a[3] ?? a[4] ?? a[5] ?? '']); e.parentNode = top; top.children.push(e); if (!VOID.has(e._tag) && !m[4]) st.push(e); continue }
      if (m[5] !== undefined || m[0][0] !== '<') { const t = new Text(m[5] ?? m[0]); t.parentNode = top; top.children.push(t) }
    }
  }
  /* selectors: comma lists, descendant and child combinators, tag, #id, .class, [attr], [attr=v], :not([attr]) and :not(.class) */
  function compound(sel) {
    const out = { tag: null, id: null, cls: [], attrs: [], nots: [] }, r = /([a-zA-Z][\w-]*|\*)|#([\w-]+)|\.([\w-]+)|\[([\w-]+)(?:=(?:"([^"]*)"|'([^']*)'|([^\]]*)))?\]|:not\(([^)]*)\)/y; let m;
    while (r.lastIndex < sel.length) { m = r.exec(sel); if (!m) throw new Error('selector not supported: ' + sel);
      if (m[1]) out.tag = m[1].toLowerCase(); else if (m[2]) out.id = m[2]; else if (m[3]) out.cls.push(m[3]); else if (m[4]) out.attrs.push([m[4], m[5] ?? m[6] ?? m[7] ?? null]); else if (m[8] !== undefined) out.nots.push(compound(m[8])) }
    return out }
  const cm = (e, c) => (!c.tag || c.tag === '*' || e._tag === c.tag) && (!c.id || e.id === c.id) && c.cls.every(k => e._cls().has(k)) && c.attrs.every(([k, v]) => v === null ? e.hasAttribute(k) : e.getAttribute(k) === v) && !c.nots.some(n => cm(e, n));
  const parseSel = sel => sel.split(',').map(s => s.trim()).filter(Boolean).map(s => { const toks = s.replace(/\s*>\s*/g, ' > ').split(/\s+/); const chain = []; let direct = false; for (const t of toks) { if (t === '>') { direct = true; continue } chain.push({ c: compound(t), direct }); direct = false } return chain });
  function matchChain(e, chain, i) { if (!cm(e, chain[i].c)) return false; if (i === 0) return true; let p = e.parentNode; if (chain[i].direct) return !!p && p.nodeType === 1 && matchChain(p, chain, i - 1); while (p && p.nodeType === 1) { if (matchChain(p, chain, i - 1)) return true; p = p.parentNode } return false }
  function matches(e, sel) { return parseSel(sel).some(ch => matchChain(e, ch, ch.length - 1)) }
  function qs(scope, sel) { const chains = parseSel(sel), out = []; const walk = n => { for (const c of n.children) if (c.nodeType === 1) { if (chains.some(ch => matchChain(c, ch, ch.length - 1))) out.push(c); walk(c) } }; walk(scope); return out }
  function path(t) { const p = []; for (let n = t; n; n = n.parentNode) p.push(n); return p }
  function fire(type, target, extra = {}) { const ev = Object.assign({ type, target, preventDefault() { this.defaultPrevented = true }, stopPropagation() { this._stop = true }, stopImmediatePropagation() { this._halt = true } }, extra); for (const f of docListeners[type] || []) { if (ev._halt) break; try { f(ev) } catch (e) { (hooks.errs || []).push(e) } } return ev }
  /* a click: onclick handlers on the way up (dd widget), then the document listeners (unless stopped) */
  function dispatchClick(target, extra = {}) {
    const ev = { type: 'click', target, preventDefault() {}, stopPropagation() { this._stop = true }, composedPath: () => path(target) };
    Object.assign(ev, extra);
    for (const n of path(target)) { if (n.onclick) { try { n.onclick(ev) } catch (e) { (hooks.errs || []).push(e) } } if (ev._stop) return ev }
    for (const f of docListeners.click || []) { try { f(ev) } catch (e) { (hooks.errs || []).push(e) } }
    return ev }
  const create = tag => new El(tag);
  return { root, body: docNode, El, create, qs: (sel, scope) => qs(scope || docNode, sel), byId: id => qs(docNode, '#' + id)[0] || null, matches, fire, dispatchClick,
    get active() { return active }, set active(v) { active = v }, blur() { active = null }, ser, parse: (e, h) => parseInto(e, h) };
}
