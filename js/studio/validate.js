// validate.js — turn untrusted JSON (from Claude, or an imported file) into safe Studio data.
// Every enum value is snapped to a real catalogue id with catalog.snap(); unknown names are
// dropped or replaced, never passed to the drawing engine as they came.
import * as C from '../catalog.js';
import { PROPS } from '../props.js';
import { ANIMALS } from '../animals.js';
import { P } from '../ink.js';
import { slotsOf } from '../stage.js';
import { uid } from './store.js';

const { snap, ids } = C;
const str = (v, max = 200) => (typeof v === 'string' || typeof v === 'number' ? String(v).replace(/\s+/g, ' ').trim().slice(0, max) : '');
const int = (v, lo, hi, d) => { const n = Math.round(Number(v)); return Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : d; };
const SYN = { happy: 'smile', smiling: 'smile', glad: 'smile', mad: 'angry', annoyed: 'frown', scared: 'worried', anxious: 'worried', nervous: 'worried', shocked: 'surprised', crying: 'sad', yelling: 'shout', yell: 'shout', scream: 'shout', shouting: 'shout', talking: 'talk', laughing: 'laugh', sleepy: 'tired', exhausted: 'tired', none: '', no: '', null: '', default: '' };
// snap, then retry without an -ing/-s ending, then a synonym
function pick(v, list) {
  if (v == null || v === '') return null;
  const s = String(v).toLowerCase().trim();
  if (s in SYN) return SYN[s] && list.includes(SYN[s]) ? SYN[s] : SYN[s] === '' ? null : snap(s, list, null);
  return snap(s, list, null) || snap(s.replace(/(ing|s)$/, ''), list, null) || snap(s.replace(/ing$/, 'e'), list, null);
}
// Locations: match by shared words in the id, name and neighbourhood, so "bay ridge fifth ave" finds fifth-avenue-bay-ridge.
const words = s => String(s).toLowerCase().replace(/\bave\b/g, 'avenue').replace(/\bst\b/g, 'street').split(/[^a-z0-9]+/).filter(w => w.length > 1);
function pickLocation(v) {
  if (v == null || v === '') return null;
  const all = locationIds(), s = String(v).toLowerCase().trim();
  if (all.includes(s)) return s;
  const want = words(s);
  let best = null, bs = 0;
  for (const l of C.LOCATIONS) {
    const have = new Set(words(`${l.id} ${l.name} ${l.hood} ${l.borough}`));
    const score = want.filter(w => have.has(w)).length / Math.max(want.length, 1);
    if (score > bs) { bs = score; best = l.id; }
  }
  return bs >= 0.5 ? best : snap(s, all, null);
}

export const propIds = () => Object.keys(PROPS).filter(k => k !== '_unknown');
export const animalIds = () => [...new Set([...Object.keys(ANIMALS), 'dog', 'cat', 'pigeon', 'rat'])];
export const locationIds = () => C.LOCATIONS.map(l => l.id);
export const sceneIds = () => Object.keys(C.SCENE_KINDS || {});

// ---- colours ----------------------------------------------------------------
let cx;
export function hex(v) {
  if (typeof v !== 'string') return null;
  let s = v.trim();
  if (/^#?[0-9a-f]{6}$/i.test(s)) return ('#' + s.replace('#', '')).toLowerCase();
  if (/^#?[0-9a-f]{3}$/i.test(s)) return '#' + s.replace('#', '').split('').map(c => c + c).join('').toLowerCase();
  const key = s.toLowerCase().replace(/[\s_-]+/g, '');
  const pal = Object.entries(P).find(([k]) => k.toLowerCase() === key);
  if (pal) return pal[1];
  try { // any CSS colour name the browser knows
    cx ||= document.createElement('canvas').getContext('2d');
    cx.fillStyle = '#010203'; cx.fillStyle = s;
    const out = cx.fillStyle;
    return out === '#010203' ? null : /^#[0-9a-f]{6}$/i.test(out) ? out : null;
  } catch { return null; }
}

// ---- looks and characters -----------------------------------------------------
export function sanitizeLook(raw) {
  const out = {};
  if (!raw || typeof raw !== 'object') return out;
  for (const [k, f] of Object.entries(C.LOOK)) {
    const v = raw[k];
    if (v == null || v === '') continue;
    if (f.type === 'enum') { const s = pick(v, ids(f.options)); if (s) out[k] = s; }
    else if (f.type === 'color') { const c = hex(v); if (c) out[k] = c; }
    else if (f.type === 'multi') { if (Array.isArray(v)) out[k] = [...new Set(v.map(x => pick(x, ids(f.options))).filter(Boolean))]; }
    else if (f.type === 'number') { const n = Number(v); if (Number.isFinite(n)) out[k] = n; }
    else if (f.type === 'bool' || f.type === 'boolean') out[k] = !!v;
  }
  return out;
}

// For imported files: keep fields the catalogue knows (snapped) plus v1 fields the engine reads.
const V1 = { g: ['f', 'm', 'x'], top: 'c', bot: 'c', cloth: 'c', shoe: 'c', skin: 'c', hairC: 'c', beard: 'b', glasses: 'b', skirt: 'b', vest: 'b', apron: 'b', coat: 'b', backpack: 'b', headphones: 'b' };
export function sanitizeImportedLook(raw) {
  const out = sanitizeLook(raw);
  if (!raw || typeof raw !== 'object') return out;
  for (const [k, t] of Object.entries(V1)) {
    if (k in out || raw[k] == null) continue;
    if (Array.isArray(t)) { if (t.includes(raw[k])) out[k] = raw[k]; }
    else if (t === 'c') { const c = hex(raw[k]); if (c) out[k] = c; }
    else out[k] = !!raw[k];
  }
  if (!('hair' in out) && typeof raw.hair === 'string' && /^[a-z-]{2,20}$/.test(raw.hair)) out.hair = raw.hair; // v1 hats in hair
  if (!('age' in out) && typeof raw.age === 'string' && /^[a-z]{3,10}$/.test(raw.age)) out.age = raw.age;
  // keep the file's key order, so a story survives export → import byte for byte
  return Object.fromEntries([...Object.keys(raw).filter(k => k in out), ...Object.keys(out).filter(k => !(k in raw))].map(k => [k, out[k]]));
}

export function sanitizeCharacter(raw, o = {}) {
  raw = raw && typeof raw === 'object' ? raw : {};
  const age = int(raw.age, 0, 110, '');
  return {
    id: o.keepId && typeof raw.id === 'string' && /^[\w-]{1,40}$/.test(raw.id) ? raw.id : uid('c_'),
    name: str(raw.name, 80) || 'New character', age, pronouns: str(raw.pronouns, 30), hood: str(raw.hood, 60),
    role: str(raw.role, 80), bio: str(raw.bio, 1200),
    look: (o.imported ? sanitizeImportedLook : sanitizeLook)(raw.look), v: 2,
  };
}

// ---- panels -------------------------------------------------------------------
const FACES = { right: 1, left: -1, front: 0, toward: 0, viewer: 0, away: 2, back: 2 };
function face(v) {
  if (typeof v === 'string' && v.toLowerCase() in FACES) return FACES[v.toLowerCase()];
  const n = Number(v);
  return [1, -1, 0, 2].includes(n) ? n : undefined;
}
function time(v) {
  const m = String(v ?? '').match(/(\d{1,2})[:.h](\d{2})/);
  if (!m) return null;
  return `${String(Math.min(23, +m[1])).padStart(2, '0')}:${String(Math.min(59, +m[2])).padStart(2, '0')}`;
}
const EXTRA = /^extra:([a-z]+(-[a-z]+)*)?$/;

// chars: { id: character } — the characters this panel may use (matched by id or by name).
export function resolveWho(who, chars) {
  if (who && typeof who === 'object') return { look: sanitizeImportedLook(who.look || who) };
  const w = str(who, 80);
  if (!w) return 'extra:adult';
  if (chars[w]) return w;
  if (EXTRA.test(w.toLowerCase())) return w.toLowerCase();
  const lw = w.toLowerCase();
  for (const c of Object.values(chars)) {
    const n = (c.name || '').toLowerCase();
    if (n && (n === lw || n.split(' ')[0] === lw || lw.includes(n))) return c.id;
  }
  const near = snap(lw, Object.keys(chars), null);
  return near || 'extra:adult';
}

export function sanitizePanel(raw, chars = {}, prev = {}) {
  raw = raw && typeof raw === 'object' ? raw : {};
  const p = { id: typeof raw.id === 'string' && /^[\w-]{1,40}$/.test(raw.id) ? raw.id : uid('p') };
  const loc = pickLocation(raw.location);
  const scene = !loc && raw.scene ? pick(raw.scene, sceneIds()) : null;
  if (loc) p.location = loc;
  else if (scene) { p.scene = scene; const kinds = C.SCENE_KINDS[scene] || []; const k = kinds.length && pick(raw.kind, kinds); if (k) p.kind = k; }
  else if (prev.location || prev.scene) Object.assign(p, prev.location ? { location: prev.location } : { scene: prev.scene, kind: prev.kind });
  else p.location = locationIds()[0];
  p.t = time(raw.t) || prev.t || '12:00';
  p.wx = pick(raw.wx, ids(C.WEATHER)) || 'clear';
  p.seed = Number.isFinite(+raw.seed) && raw.seed !== '' && raw.seed != null ? Math.abs(Math.round(+raw.seed)) % 1e9 : prev.seed ?? Math.floor(Math.random() * 1e6);
  p.crowd = int(raw.crowd, 0, 3, 0);
  const slots = p.location ? slotsOf(p.location) : [];
  const slot = v => (slots.length && v ? pick(v, slots) : null);
  const props = propIds(), animals = animalIds();
  p.cast = (Array.isArray(raw.cast) ? raw.cast : []).slice(0, 10).map(m => {
    m = m && typeof m === 'object' ? m : {};
    const o = { who: resolveWho(m.who, chars) };
    const s = slot(m.slot); if (s) o.slot = s;
    const pose = pick(m.pose, ids(C.POSES)); if (pose) o.pose = pose;
    const a = pick(m.arm, ids(C.ARMS)); if (a) o.arm = a;
    const a2 = pick(m.arm2, ids(C.ARMS)); if (a2) o.arm2 = a2;
    const f = face(m.face); if (f !== undefined) o.face = f;
    const pr = pick(m.prop, props); if (pr) o.prop = pr;
    const ex = pick(m.expression, ids(C.EXPRESSIONS)); if (ex) o.expression = ex;
    return o;
  });
  const n = p.cast.length;
  const cam = raw.camera && typeof raw.camera === 'object' ? raw.camera : {};
  p.camera = { shot: pick(cam.shot, ids(C.SHOTS)) || 'wide', focus: int(cam.focus, 0, Math.max(0, n - 1), 0), angle: pick(cam.angle, ids(C.ANGLES)) || 'eye' };
  p.animals = (Array.isArray(raw.animals) ? raw.animals : []).slice(0, 6).map(a => {
    const kind = pick(a?.kind, animals); if (!kind) return null;
    const o = { kind }; const s = slot(a.slot); if (s) o.slot = s; return o;
  }).filter(Boolean);
  p.set = (Array.isArray(raw.set) ? raw.set : []).slice(0, 8).map(d => {
    const pr = pick(d?.prop, props); if (!pr) return null;
    const o = { prop: pr }; const s = slot(d.slot); if (s) o.slot = s; return o;
  }).filter(Boolean);
  p.balloons = (Array.isArray(raw.balloons) ? raw.balloons : []).slice(0, 8).map(b => {
    const type = pick(b?.type, ids(C.BALLOONS)) || 'speech', text = str(b?.text, 220);
    if (!text) return null;
    const o = { type, text };
    if (type !== 'caption' && type !== 'sfx') o.who = int(b.who, 0, Math.max(0, n - 1), 0);
    return o;
  }).filter(Boolean);
  p.caption = str(raw.caption, 220);
  const ORDER = ['id', 'location', 'scene', 'kind', 't', 'wx', 'seed', 'crowd', 'camera', 'cast', 'animals', 'set', 'balloons', 'caption'];
  return Object.fromEntries(ORDER.filter(k => p[k] !== undefined).map(k => [k, p[k]]));
}

export function sanitizePage(raw, chars) {
  raw = raw && typeof raw === 'object' ? raw : {};
  const panels = (Array.isArray(raw.panels) ? raw.panels : []).slice(0, 6).map(x => sanitizePanel(x, chars));
  let layout = pick(raw.layout, ids(C.LAYOUTS));
  const fits = l => (C.LAYOUTS.find(x => x.id === l)?.n || 0) === panels.length;
  if (!layout || !fits(layout)) layout = C.LAYOUTS.find(l => l.n === panels.length)?.id || 'six';
  return { layout, panels };
}

// An imported story file.
export function sanitizeStory(raw) {
  if (!raw || typeof raw !== 'object' || !Array.isArray(raw.pages)) throw new Error('Not a story file: it has no "pages" list.');
  const characters = (Array.isArray(raw.characters) ? raw.characters : []).slice(0, 60).map(c => sanitizeCharacter(c, { keepId: true, imported: true }));
  const chars = Object.fromEntries(characters.map(c => [c.id, c]));
  const pages = raw.pages.slice(0, 60).map(pg => {
    const panels = (Array.isArray(pg?.panels) ? pg.panels : []).slice(0, 6).map(x => sanitizePanel(x, { ...bookChars(), ...chars }, { location: locationIds()[0] }));
    const layout = pick(pg?.layout, ids(C.LAYOUTS)) || C.LAYOUTS.find(l => l.n >= panels.length)?.id || 'six';
    return { layout, panels };
  });
  return { id: uid('s'), v: 2, title: str(raw.title, 120) || 'Imported story', author: str(raw.author, 80), characters, pages, updated: Date.now() };
}
let BOOKCH = null;
export const setBookChars = m => { BOOKCH = m; };
const bookChars = () => BOOKCH || {};

// ---- JSON Schemas for structured outputs ------------------------------------------
// Kept small: strings, integers, arrays, nested objects. The option lists live in the
// cached system prompt (catalogText), not in enums here.
const S = { type: 'string' }, I = { type: 'integer' };
const obj = props => ({ type: 'object', properties: props, required: Object.keys(props), additionalProperties: false });
const arr = items => ({ type: 'array', items });

export function lookSchema() {
  const props = {};
  for (const [k, f] of Object.entries(C.LOOK)) props[k] = f.type === 'multi' ? arr(S) : f.type === 'number' ? { type: 'number' } : f.type === 'bool' || f.type === 'boolean' ? { type: 'boolean' } : S;
  return obj(props);
}
export const characterSchema = () => obj({ name: S, age: I, pronouns: S, hood: S, role: S, bio: S, look: lookSchema() });
export const panelSchema = () => obj({
  location: S, scene: S, kind: S, t: S, wx: S, crowd: I,
  camera: obj({ shot: S, focus: I, angle: S }),
  cast: arr(obj({ who: S, slot: S, pose: S, arm: S, arm2: S, face: I, prop: S, expression: S })),
  animals: arr(obj({ kind: S, slot: S })),
  set: arr(obj({ prop: S, slot: S })),
  balloons: arr(obj({ type: S, who: I, text: S })),
  caption: S,
});
export const pageSchema = () => obj({ layout: S, panels: arr(panelSchema()) });
