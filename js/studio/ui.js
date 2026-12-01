// ui.js — small DOM helpers for the Studio (no framework).

export const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// h('div.cls#id', { attrs, on: { click } }, ...children)
export function h(sel, attrs, ...kids) {
  const [, tag = 'div', rest = ''] = sel.match(/^([a-z0-9-]*)(.*)$/i);
  const el = document.createElement(tag || 'div');
  for (const m of rest.matchAll(/([.#])([\w-]+)/g)) m[1] === '.' ? el.classList.add(m[2]) : (el.id = m[2]);
  if (attrs && (typeof attrs !== 'object' || attrs instanceof Node || Array.isArray(attrs))) { kids.unshift(attrs); attrs = null; }
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k === 'on') for (const [ev, fn] of Object.entries(v)) el.addEventListener(ev, fn);
    else if (k === 'html') el.innerHTML = v;
    else if (k === 'class') el.classList.add(...String(v).split(/\s+/).filter(Boolean));
    else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
    else if (k in el && typeof v !== 'string') el[k] = v;
    else if (k === 'value' || k === 'checked') el[k] = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const k of kids.flat(Infinity)) if (k != null && k !== false) el.append(k instanceof Node ? k : String(k));
  return el;
}

export const btn = (label, onClick, o = {}) => h('button', { type: 'button', class: o.cls, title: o.title, disabled: o.disabled, on: { click: onClick } }, label);

// A labelled control.
export const field = (label, control, o = {}) => h(`label.fld${o.cls ? '.' + o.cls : ''}`, h('span', label), control);

// options: [{id,label}] or { group: [{id,label}] }. Values compare as strings.
export function fillSelect(sel, options, value, o = {}) {
  sel.textContent = '';
  if (o.none) sel.append(h('option', { value: '' }, o.none));
  const add = (parent, list) => { for (const x of list) parent.append(h('option', { value: String(x.id) }, x.label ?? String(x.id))); };
  if (Array.isArray(options)) add(sel, options);
  else for (const [g, list] of Object.entries(options)) { if (!list.length) continue; const og = h('optgroup', { label: groupLabel(g) }); add(og, list); sel.append(og); }
  sel.value = value == null ? '' : String(value);
  if (sel.value !== String(value ?? '') && value != null && value !== '') {
    // keep an unknown current value visible rather than silently changing it
    sel.prepend(h('option', { value: String(value) }, `${value} (unknown)`)); sel.value = String(value);
  }
  return sel;
}
export const groupLabel = g => String(g).replace(/[-_]/g, ' ').replace(/^\w/, c => c.toUpperCase());

export function select(options, value, onChange, o = {}) {
  const sel = h('select', { 'aria-label': o.label });
  fillSelect(sel, options, value, o);
  sel.addEventListener('change', () => onChange(sel.value));
  return sel;
}

// A select with a filter box above it, for long grouped lists (locations, props).
export function searchSelect(options, value, onChange, o = {}) {
  const box = h('div.ssel');
  const q = h('input', { type: 'search', placeholder: o.placeholder || 'Search…', 'aria-label': (o.label || '') + ' search' });
  const sel = h('select', { 'aria-label': o.label });
  const flat = Array.isArray(options) ? { '': options } : options;
  const fill = () => {
    const term = q.value.trim().toLowerCase();
    const groups = {};
    let n = 0;
    for (const [g, list] of Object.entries(flat)) {
      const hits = term ? list.filter(x => (x.label + ' ' + x.id + ' ' + g).toLowerCase().includes(term)) : list;
      if (hits.length) { groups[g] = hits; n += hits.length; }
    }
    const cur = sel.value || value;
    if (Array.isArray(options)) fillSelect(sel, groups[''] || [], cur, o); else fillSelect(sel, groups, cur, o);
    q.classList.toggle('miss', term && !n);
  };
  q.addEventListener('input', fill);
  q.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); const first = sel.querySelector('option[value]:not([value=""])'); if (first) { sel.value = first.value; onChange(sel.value); } } });
  sel.addEventListener('change', () => { value = sel.value; onChange(sel.value); });
  fill();
  box.append(q, sel);
  return box;
}

// requestAnimationFrame debouncing, keyed.
const queued = new Map();
export function schedule(key, fn) {
  if (queued.has(key)) { queued.set(key, fn); return; }
  queued.set(key, fn);
  // the next frame, or 60 ms if frames are not coming (throttled or headless)
  let done = false;
  const run = () => { if (done) return; done = true; const f = queued.get(key); queued.delete(key); f(); };
  requestAnimationFrame(run);
  setTimeout(run, 60);
}

let toastTimer = 0;
export function status(msg, kind = '') {
  const el = document.getElementById('st-status');
  if (!el) return;
  el.textContent = msg; el.className = 'st-status ' + kind;
  clearTimeout(toastTimer);
  if (msg && kind !== 'busy') toastTimer = setTimeout(() => { el.textContent = ''; el.className = 'st-status'; }, kind === 'err' ? 12000 : 4000);
}

export function download(name, data, type = 'application/json') {
  const blob = data instanceof Blob ? data : new Blob([data], { type });
  const a = h('a', { href: URL.createObjectURL(blob), download: name });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}

export function pickFile(accept = '.json,application/json') {
  return new Promise(res => {
    const inp = h('input', { type: 'file', accept, style: { display: 'none' } });
    inp.addEventListener('change', async () => { const f = inp.files[0]; inp.remove(); res(f ? await f.text() : null); });
    document.body.append(inp); inp.click();
  });
}

export const slug = s => String(s || 'untitled').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 50) || 'untitled';

// A modal <dialog>. Returns { dlg, close }.
export function modal(title, body, actions = []) {
  const dlg = h('dialog.st-dlg');
  const close = () => { dlg.close(); dlg.remove(); };
  dlg.append(h('header', h('h2', title), btn('Close', close, { cls: 'x', title: 'Close' })), body, actions.length ? h('footer', actions) : '');
  dlg.addEventListener('cancel', e => { e.preventDefault(); close(); });
  document.body.append(dlg);
  dlg.showModal();
  return { dlg, close };
}

// Ask for a paragraph (the "Describe to Claude" box).
export function ask(title, hint, placeholder, run) {
  const ta = h('textarea', { rows: 6, placeholder });
  const err = h('p.err');
  const go = btn('Ask Claude', async () => {
    const text = ta.value.trim();
    if (!text) { ta.focus(); return; }
    go.disabled = true; go.textContent = 'Drawing…'; err.textContent = '';
    try { await run(text); close(); } catch (e) { err.textContent = e.message || String(e); } finally { go.disabled = false; go.textContent = 'Ask Claude'; }
  }, { cls: 'primary' });
  const { close } = modal(title, h('div', h('p.hint', hint), ta, err), [go]);
  setTimeout(() => ta.focus(), 30);
}
