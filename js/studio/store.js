// store.js — the Studio's state, saved in this browser's localStorage only.
import PEOPLE from '../../data/people.js';

const KEY = { settings: 'ma.studio.settings', chars: 'ma.studio.characters', stories: 'ma.studio.stories', current: 'ma.studio.current' };
const read = (k, d) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } };
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { console.warn('save failed', k, e); return false; } };

export const uid = (p = 'x') => `${p}${Date.now().toString(36).slice(-5)}${Math.random().toString(36).slice(2, 6)}`;
export const clone = o => JSON.parse(JSON.stringify(o));

export const MODELS = [
  { id: 'claude-opus-5-5', label: 'Claude Opus 5.5 (best)' },
  { id: 'claude-sonnet-5-5', label: 'Claude Sonnet 5.5 (balanced)' },
  { id: 'claude-haiku-5-5', label: 'Claude Haiku 5.5 (fastest)' },
];
const DEFAULT_SETTINGS = { apiKey: '', proxy: '', model: 'claude-opus-5-5', library: '', dryRun: false };

// The 24 people of the book, as read-only character templates.
export const BOOK = Object.entries(PEOPLE).map(([id, p]) => ({
  id, name: p.name, age: p.age, pronouns: '', hood: p.hood, role: p.role, bio: p.bio, look: { ...p.look }, v: 2, book: true,
}));
export const BOOK_IDS = new Set(BOOK.map(c => c.id));

export const S = {
  settings: { ...DEFAULT_SETTINGS, ...read(KEY.settings, {}) },
  characters: read(KEY.chars, []),
  stories: read(KEY.stories, []),
  storyId: read(KEY.current, null),
  sel: { page: 0, panel: 0 },
};

export const saveSettings = () => write(KEY.settings, S.settings);
export const saveCharacters = () => write(KEY.chars, S.characters);

let pending = 0;
// Autosave: stories are written at most every 400 ms.
export function saveStories(now = false) {
  clearTimeout(pending);
  const go = () => { write(KEY.stories, S.stories); write(KEY.current, S.storyId); };
  if (now) go(); else pending = setTimeout(go, 400);
}
addEventListener('beforeunload', () => saveStories(true));

export function newPanel(o = {}) {
  return { id: uid('p'), location: firstLocation(), t: '08:30', wx: 'clear', seed: Math.floor(Math.random() * 1e6), crowd: 1, camera: { shot: 'wide', focus: 0, angle: 'eye' }, cast: [], animals: [], set: [], balloons: [], caption: '', ...o };
}
let FIRST_LOC = null;
export const setFirstLocation = id => { FIRST_LOC = id; };
const firstLocation = () => FIRST_LOC;

export function newStory(o = {}) {
  return { id: uid('s'), v: 2, title: 'Untitled story', author: '', characters: [], pages: [{ layout: 'three-tier', panels: [newPanel()] }], updated: Date.now(), ...o };
}

export function story() {
  let s = S.stories.find(x => x.id === S.storyId);
  if (!s) {
    s = S.stories[0];
    if (!s) { s = newStory(); S.stories.push(s); }
    S.storyId = s.id;
    saveStories();
  }
  if (!s.pages?.length) s.pages = [{ layout: 'splash', panels: [newPanel()] }];
  if (!s.characters) s.characters = [];
  return s;
}

// The panel the Panel tab is editing (always exists).
export function selected() {
  const s = story();
  const pi = Math.max(0, Math.min(s.pages.length - 1, S.sel.page));
  const page = s.pages[pi];
  if (!page.panels.length) page.panels.push(newPanel());
  const ni = Math.max(0, Math.min(page.panels.length - 1, S.sel.panel));
  S.sel = { page: pi, panel: ni };
  return { story: s, page, panel: page.panels[ni], pi, ni };
}

export function touch() { const s = story(); s.updated = Date.now(); saveStories(); }

// Every character a panel can reference: the book, the story's embedded copies, then the
// visitor's library (the live version wins, so edits show up everywhere).
export function charMap(s = story()) {
  const m = {};
  for (const c of BOOK) m[c.id] = c;
  for (const c of s.characters || []) m[c.id] = c;
  for (const c of S.characters) m[c.id] = c;
  return m;
}
export const findChar = (id, s) => charMap(s)[id];

// Copy a character into the story so an exported story is self-contained.
export function embed(s, id) {
  const c = findChar(id, s);
  if (!c) return;
  const copy = clone(c); delete copy.book;
  const i = s.characters.findIndex(x => x.id === id);
  if (i >= 0) s.characters[i] = copy; else s.characters.push(copy);
}
// Refresh embedded copies (and add any that are referenced but missing).
export function embedAll(s) {
  const used = new Set();
  for (const p of s.pages) for (const pn of p.panels) for (const m of pn.cast || []) if (typeof m.who === 'string' && !m.who.startsWith('extra:')) used.add(m.who);
  for (const c of s.characters) used.add(c.id);
  for (const id of used) embed(s, id);
}
