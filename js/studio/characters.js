// characters.js — the Characters tab: the visitor's characters, the book's people as
// templates, a form built from catalog.LOOK, and a live turnaround preview.
import * as F from '../figure.js';
import { LOOK, EXPRESSIONS } from '../catalog.js';
import { P, SKIN, HAIRC, rng, mix, rect, line, text } from '../ink.js';
import { S, BOOK, uid, clone, saveCharacters } from './store.js';
import { h, btn, field, select, schedule, status, download, pickFile, slug, ask, esc } from './ui.js';
import { sanitizeCharacter, hex } from './validate.js';
import { describeCharacter } from './claude.js';
import { postToLibrary } from './library.js';

let root, draft = null, dirty = false, previewExpr = 'neutral';
let els = {};

const norm = L => { try { return F.normalize ? F.normalize(clone(L)) : L; } catch { return L; } };
const lookOptions = () => LOOK;

export function blankCharacter() {
  const r = rng(Date.now());
  return { id: uid('c_'), name: 'New character', age: 30, pronouns: '', hood: '', role: '', bio: '', look: F.makeLook(r, {}), v: 2 };
}

// ---- drawings -------------------------------------------------------------------
export function turnaround(L, expression = 'neutral') {
  const W = 560, H = 250, y = 236, s = 1.85;
  const views = [['Front', { face: 0 }], ['Side', { face: 1 }], ['Back', { face: 2 }], ['Walking', { face: 1, pose: 'walk' }]];
  let o = rect(0, 0, W, H, '#f4ecd8', { sw: 0 }) + rect(0, y, W, H - y, mix(P.sand, '#f4ecd8', 0.4), { sw: 0 }) + line(0, y, W, y, { sw: 1.4, op: 0.5 });
  views.forEach(([label, v], i) => {
    const x = 70 + i * 140;
    try { o += F.person(L, { x, y, s, expression, ...v }); } catch (e) { console.error(e); }
    o += text(x, 18, label, { size: 13, op: 0.6 });
  });
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Turnaround: front, side, back, walking">${o}</svg>`;
}
export function portrait(L, name = '', expression = 'neutral') {
  const r = rng('por' + name), h0 = 230;
  const bg = r.pick([P.sky, P.sand, P.sage, P.pink, P.cream, P.sea, mix(P.mustard, P.cream, 0.5)]);
  const small = ['baby', 'toddler', 'child', 'preteen'].includes(L.age);
  let fig = '';
  try { fig = F.person(L, { x: 100, y: h0 + (small ? 70 : 95), s: small ? 2.9 : 2.25, face: 0, expression }); } catch (e) { console.error(e); }
  return `<svg viewBox="0 0 200 ${h0}" role="img" aria-label="Portrait"><rect width="200" height="${h0}" fill="${bg}"/>`
    + rect(0, h0 * 0.58, 200, h0, mix(bg, P.white, 0.25), { sw: 0 }) + line(0, h0 * 0.58, 200, h0 * 0.58, { op: 0.4 }) + fig + `</svg>`;
}

// ---- list -----------------------------------------------------------------------
function card(c, o = {}) {
  const el = h('button.chcard', { type: 'button', class: draft && draft.id === c.id ? 'on' : null, title: o.title, on: { click: o.onClick } },
    h('span.mini', { html: portrait(c.look, c.name) }), h('span.nm', h('b', c.name), h('i', [c.role, c.hood].filter(Boolean).join(' · '))));
  return el;
}

function renderList() {
  const mine = S.characters.length ? S.characters.map(c => card(c, { onClick: () => openCharacter(c) }))
    : [h('p.hint', 'None yet. Start a new one, or use one of the book\'s people as a starting point.')];
  els.list.replaceChildren(
    h('div.listhead', h('h3', 'My characters'), btn('+ New', () => { if (confirmDiscard()) openCharacter(blankCharacter(), true); }, { cls: 'small' })),
    h('div.chlist', mine),
    h('details.book', { open: !S.characters.length },
      h('summary', h('h3', 'From the book'), h('span.hint', '24 people, read-only')),
      h('div.chlist', BOOK.map(c => card(c, { title: 'Use as starting point', onClick: () => useTemplate(c) })))),
  );
}

function useTemplate(c) {
  if (!confirmDiscard()) return;
  const copy = clone(c); delete copy.book; copy.id = uid('c_'); copy.from = c.id;
  openCharacter(copy, true);
  status(`Started from ${c.name}. Change anything, then Save.`);
}

const confirmDiscard = () => !dirty || confirm('Discard unsaved changes to this character?');

export function openCharacter(c, isNew = false) {
  draft = clone(c);
  dirty = isNew;
  renderList();
  renderForm();
  renderPreview();
}

// ---- form -------------------------------------------------------------------------
const changed = () => { dirty = true; els.save.classList.add('dirty'); schedule('char-preview', renderPreview); };

function metaFields() {
  const inp = (k, o = {}) => {
    const el = h(o.tag || 'input', { type: o.type || 'text', value: draft[k] ?? '', placeholder: o.ph || '', rows: o.rows, maxlength: o.max });
    if (o.tag === 'textarea') el.value = draft[k] ?? '';
    el.addEventListener('input', () => { draft[k] = o.type === 'number' ? (el.value === '' ? '' : +el.value) : el.value; changed(); if (k === 'name') els.title.textContent = draft.name || 'Unnamed'; });
    return el;
  };
  return h('div.meta',
    field('Name', inp('name', { max: 80 }), { cls: 'wide' }),
    field('Age', inp('age', { type: 'number', ph: 'years' })),
    field('Pronouns', inp('pronouns', { ph: 'she/her', max: 30 })),
    field('Neighbourhood', inp('hood', { ph: 'Sunset Park', max: 60 })),
    field('Role', inp('role', { ph: 'Home health aide', max: 80 }), { cls: 'wide' }),
    field('Bio', inp('bio', { tag: 'textarea', rows: 3, ph: 'Two or three plain sentences.' }), { cls: 'full' }),
  );
}

function presetsFor(k, f) {
  if (f.presets?.length) return f.presets;
  if (k === 'skin') return SKIN;
  if (k === 'hairC') return HAIRC;
  return Object.values(P).slice(0, 18);
}

function colorControl(k, f, value) {
  const cur = hex(value) || '#888888';
  const inp = h('input', { type: 'color', value: cur, 'aria-label': f.label });
  const sw = h('div.swatches');
  const mark = v => sw.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.c === v));
  for (const pr of presetsFor(k, f)) {
    // presets are hex strings or { id: hex, label } objects
    const c = typeof pr === 'string' ? pr : pr.id, name = typeof pr === 'string' ? pr : `${pr.label} ${pr.id}`;
    sw.append(h('button', { type: 'button', 'data-c': c, title: name, style: { background: c }, on: { click: () => { draft.look[k] = c; inp.value = c; mark(c); changed(); } } }));
  }
  inp.addEventListener('input', () => { draft.look[k] = inp.value; mark(inp.value); changed(); });
  mark(cur);
  return h('div.colorpick', sw, inp);
}

function lookControl(k, f, N) {
  const value = draft.look[k] ?? N[k];
  if (f.type === 'color') return field(f.label || k, colorControl(k, f, value), { cls: 'full' });
  if (f.type === 'multi') {
    const set = new Set(Array.isArray(value) ? value : []);
    return h('fieldset.multi', h('legend', f.label || k), h('div.checks', f.options.map(o => {
      const cb = h('input', { type: 'checkbox', checked: set.has(o.id) });
      cb.addEventListener('change', () => { const a = new Set(draft.look[k] || [...set]); cb.checked ? a.add(o.id) : a.delete(o.id); draft.look[k] = f.options.map(x => x.id).filter(x => a.has(x)); changed(); });
      return h('label.chk', cb, o.label);
    })));
  }
  if (f.type === 'number') {
    const el = h('input', { type: 'number', value: value ?? '' });
    el.addEventListener('input', () => { draft.look[k] = +el.value; changed(); });
    return field(f.label || k, el);
  }
  if (f.type === 'bool' || f.type === 'boolean') {
    const cb = h('input', { type: 'checkbox', checked: !!value });
    cb.addEventListener('change', () => { draft.look[k] = cb.checked; changed(); });
    return h('label.chk.fld', cb, f.label || k);
  }
  return field(f.label || k, select(f.options || [], value ?? '', v => { draft.look[k] = v; changed(); }, { label: f.label }));
}

// Look fields the catalogue doesn't describe (v1 colours and flags) stay editable too.
function otherFields() {
  const known = lookOptions();
  const keys = Object.keys(draft.look).filter(k => !(k in known) && k !== 'g');
  if (!keys.length) return '';
  return h('details.other', h('summary', 'Other look fields'), h('div.lookgrid', keys.map(k => {
    const v = draft.look[k];
    if (typeof v === 'boolean') { const cb = h('input', { type: 'checkbox', checked: v }); cb.addEventListener('change', () => { draft.look[k] = cb.checked; changed(); }); return h('label.chk.fld', cb, k); }
    if (typeof v === 'string' && hex(v) && v.startsWith('#')) return field(k, colorControl(k, { label: k }, v), { cls: 'full' });
    if (typeof v === 'string') { const el = h('input', { value: v }); el.addEventListener('input', () => { draft.look[k] = el.value; changed(); }); return field(k, el); }
    return '';
  })));
}

function renderForm() {
  const N = norm(draft.look);
  const fields = Object.entries(lookOptions()).map(([k, f]) => lookControl(k, f, N));
  const lib = S.settings.library ? btn('Save to shared library', async () => {
    try { await postToLibrary('character', exportable(draft)); status('Sent to the shared library.', 'ok'); } catch (e) { status(e.message, 'err'); }
  }) : '';
  const saved = S.characters.some(c => c.id === draft.id);
  els.save = btn('Save', save, { cls: 'primary' + (dirty ? ' dirty' : '') });
  els.title = h('h2', draft.name || 'Unnamed');
  els.form.replaceChildren(
    h('div.formhead', els.title, h('span.hint', saved ? 'Saved in this browser' : 'Not saved yet')),
    h('div.toolbar',
      els.save,
      btn('Randomize look', randomize, { title: 'A new random look (keeps name and age group)' }),
      btn('Describe to Claude…', describe, { cls: 'claude' }),
      btn('Duplicate', duplicate, { disabled: !saved }),
      btn('Delete', remove, { disabled: !saved, cls: 'danger' }),
      btn('Download JSON', () => download(`${slug(draft.name)}.character.json`, JSON.stringify(exportable(draft), null, 2))),
      btn('Import JSON', importJSON),
      lib),
    metaFields(),
    h('h3.sub', 'Look'),
    h('div.lookgrid', fields),
    otherFields(),
  );
}

function renderPreview() {
  if (!draft) return;
  els.turn.innerHTML = turnaround(draft.look, previewExpr);
  els.por.innerHTML = portrait(draft.look, draft.name, previewExpr);
}

// ---- actions ----------------------------------------------------------------------
const exportable = c => ({ id: c.id, name: c.name, age: c.age, pronouns: c.pronouns, hood: c.hood, role: c.role, bio: c.bio, look: c.look, v: 2 });

function save() {
  const c = exportable(draft);
  const i = S.characters.findIndex(x => x.id === c.id);
  if (i >= 0) S.characters[i] = c; else S.characters.unshift(c);
  if (!saveCharacters()) { status('Could not save: this browser\'s storage is full or blocked.', 'err'); return; }
  dirty = false;
  status(`Saved ${c.name}.`, 'ok');
  renderList(); renderForm();
  document.dispatchEvent(new CustomEvent('studio:characters'));
}

function randomize() {
  const ageField = LOOK.age;
  const age = ageField && ageField.options?.some(o => o.id === draft.look.age) ? draft.look.age : undefined;
  const r = rng(Math.floor(Math.random() * 1e9));
  try { draft.look = F.makeLook(r, age ? { age } : {}); } catch { draft.look = F.makeLook(r, {}); }
  dirty = true;
  renderForm(); renderPreview();
}

function duplicate() {
  if (!confirmDiscard()) return;
  const c = clone(draft); c.id = uid('c_'); c.name = `${c.name} (copy)`;
  openCharacter(c, true);
}

function remove() {
  if (!confirm(`Delete ${draft.name}? Stories that use this character keep their own copy.`)) return;
  S.characters = S.characters.filter(c => c.id !== draft.id);
  saveCharacters();
  status(`Deleted ${draft.name}.`);
  dirty = false;
  openCharacter(S.characters[0] || blankCharacter(), !S.characters.length);
  document.dispatchEvent(new CustomEvent('studio:characters'));
}

async function importJSON() {
  const txt = await pickFile();
  if (!txt) return;
  try {
    const raw = JSON.parse(txt);
    const list = Array.isArray(raw) ? raw : Array.isArray(raw.characters) ? raw.characters : [raw];
    const added = list.slice(0, 100).map(x => sanitizeCharacter(x, { imported: true, keepId: !S.characters.some(c => c.id === x?.id) }));
    S.characters.unshift(...added);
    saveCharacters();
    status(`Imported ${added.length} character${added.length === 1 ? '' : 's'}.`, 'ok');
    dirty = false;
    openCharacter(added[0]);
    document.dispatchEvent(new CustomEvent('studio:characters'));
  } catch (e) { status('That file is not a character JSON: ' + e.message, 'err'); }
}

function describe() {
  ask('Describe a character to Claude', 'Who are they? Age, work, neighbourhood, what they wear, anything that makes them them. Claude fills in the whole form; nothing is saved until you press Save.',
    'e.g. A retired bus driver from Canarsie in his seventies, tall, gray stubble, always in a windbreaker and orthopedic sneakers, carries a folded Daily News.',
    async txt => {
      try {
        const raw = await describeCharacter(txt, draft);
        const c = sanitizeCharacter(raw);
        draft = { ...c, id: draft.id };
        dirty = true;
        renderForm(); renderPreview();
        status(`Claude drew ${draft.name}. Press Save to keep them.`, 'ok');
      } catch (e) { if (e.dry) return; throw e; }
    });
}

// Apply a character JSON (as Claude would return it) to the form — used by the test hooks.
export function applyCharacterJSON(raw) {
  const c = sanitizeCharacter(raw);
  draft = { ...c, id: draft?.id || c.id };
  dirty = true;
  renderForm(); renderPreview();
  return draft;
}
export const currentCharacter = () => draft;
export const saveCurrent = save;

// ---- mount ------------------------------------------------------------------------
export function mountCharacters(el) {
  root = el;
  els.list = h('aside.chside');
  els.form = h('div.chform');
  els.turn = h('div.turn');
  els.por = h('div.por');
  const expr = select(EXPRESSIONS, previewExpr, v => { previewExpr = v; renderPreview(); }, { label: 'Preview expression' });
  root.replaceChildren(h('div.chars', els.list, els.form,
    h('div.chprev', h('div.sticky', h('div.frame', els.turn), h('div.porwrap', h('div.frame.porframe', els.por), h('div.prevopts', field('Expression (preview only)', expr), h('p.hint', 'Front, side, back and walking, and a waist-up portrait. Every change redraws.')))))));
  openCharacter(S.characters[0] || blankCharacter(), !S.characters.length);
}
