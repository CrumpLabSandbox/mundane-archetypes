// catalog.js — every option the Studio offers, for its dropdowns and for Claude's prompt.
import * as F from './figure.js';
import { PROPS } from './props.js';
import { ANIMALS } from './animals.js';
import { LOCATIONS, LOCATION, BASES } from './sets/index.js';
import VOCAB from '../dev/vocab.json' with { type: 'json' };

const label = id => String(id).replace(/[-_]/g, ' ').replace(/^\w/, ch => ch.toUpperCase());
const opts = ids => ids.map(id => ({ id, label: label(id) }));

export const POSES = opts(['stand', 'walk', 'run', 'sit', 'sitfloor', 'kneel', 'crouch', 'bend', 'lean', 'reach', 'lie']);
export const ARMS = opts(['down', 'fwd', 'out', 'up', 'wave', 'point', 'phone', 'mouth', 'crossed', 'pockets', 'hold', 'hug', 'hip', 'lap', 'push', 'back', 'low', 'hang']);
export const EXPRESSIONS = opts(['neutral', 'smile', 'grin', 'laugh', 'talk', 'shout', 'surprised', 'worried', 'tired', 'sad', 'frown', 'angry']);
export const FACING = [{ id: 1, label: 'Right' }, { id: -1, label: 'Left' }, { id: 0, label: 'Toward us' }, { id: 2, label: 'Away' }];
export const SHOTS = opts(['wide', 'medium', 'close', 'extreme-close', 'over-shoulder']);
export const ANGLES = opts(['eye', 'low', 'high']);
export const BALLOONS = opts(['speech', 'thought', 'whisper', 'shout', 'caption', 'sfx']);
export const WEATHER = opts(['clear', 'rain', 'snow', 'heat', 'gray']);
export const CROWD = [{ id: 0, label: 'Empty' }, { id: 1, label: 'A few' }, { id: 2, label: 'Busy' }, { id: 3, label: 'Packed' }];
export const SLOTS = opts(['left', 'center', 'right', 'back-left', 'back-center', 'back-right']);
export const LAYOUTS = [
  { id: 'splash', label: 'Splash (1)', n: 1 }, { id: 'two-tier', label: 'Two tiers (2)', n: 2 }, { id: 'three-tier', label: 'Three tiers (3)', n: 3 },
  { id: 'l-shape', label: 'L-shape (3)', n: 3 }, { id: 'strip-3', label: 'Strip of 3', n: 3 }, { id: 'grid-4', label: 'Grid 2x2 (4)', n: 4 },
  { id: 'banner-2', label: 'Banner over two (3)', n: 3 }, { id: 'two-banner', label: 'Two over a banner (3)', n: 3 },
  { id: 'big-bottom', label: 'Short top, tall bottom (2)', n: 2 }, { id: 'banner-3', label: 'Banner over three (4)', n: 4 },
  { id: 'five', label: 'Five (2+1+2)', n: 5 }, { id: 'six', label: 'Six (3x2)', n: 6 },
];

// Look fields from figure.js (v2). Falls back to a minimal set while figure.js is v1.
export const LOOK = F.LOOK_OPTIONS || {
  age: { label: 'Age', type: 'enum', options: opts(['baby', 'child', 'teen', 'adult', 'elder']) },
  skin: { label: 'Skin', type: 'color', presets: [] },
  hair: { label: 'Hair', type: 'enum', options: opts(['short', 'long', 'bob', 'bun', 'pony', 'afro', 'braids', 'curly', 'locs', 'buzz', 'bald']) },
};

export const propsByCat = () => {
  const out = {};
  for (const [id, d] of Object.entries(PROPS)) if (id !== '_unknown') (out[d.cat || 'core'] ||= []).push({ id, label: d.label || label(id) });
  for (const k in out) out[k].sort((a, b) => a.label.localeCompare(b.label));
  return out;
};
export const animalsByFamily = () => {
  const out = {};
  for (const [id, d] of Object.entries(ANIMALS)) (out[d.family || 'other'] ||= []).push({ id, label: d.label || label(id) });
  for (const k of ['dog', 'cat', 'pigeon', 'rat']) if (!ANIMALS[k]) (out.classic ||= []).push({ id: k, label: label(k) });
  return out;
};
export const locationsByGroup = () => {
  const out = {};
  for (const l of LOCATIONS) (out[l.group] ||= []).push({ id: l.id, label: `${l.name} · ${l.hood}${l.borough && l.borough !== 'Brooklyn' ? ', ' + l.borough : ''}` });
  return out;
};
// The book's 40 drawn scenes, usable as panel backgrounds too ("classic" scenes).
export const SCENE_KINDS = VOCAB.scenes;
export const SCREENS = VOCAB.screens;

export { LOCATIONS, LOCATION, BASES };

// ---- snapping: turn a near-miss name from Claude (or a typo) into a real id ----
function dist(a, b) {
  if (a === b) return 0;
  const m = a.length, n = b.length, d = Array.from({ length: m + 1 }, (_, i) => [i]);
  for (let j = 1; j <= n; j++) d[0][j] = j;
  for (let i = 1; i <= m; i++) for (let j = 1; j <= n; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[m][n];
}
const norm = s => String(s ?? '').toLowerCase().trim().replace(/[\s_]+/g, '-');
export function snap(value, ids, fallback = ids[0]) {
  if (value == null || value === '') return fallback;
  const v = norm(value);
  if (ids.includes(v)) return v;
  const hit = ids.find(id => id.includes(v) || v.includes(id));
  if (hit) return hit;
  let best = fallback, bd = Infinity;
  for (const id of ids) { const dd = dist(v, id); if (dd < bd) { bd = dd; best = id; } }
  return bd <= Math.max(2, v.length * 0.4) ? best : fallback;
}
export const ids = list => list.map(o => o.id);

// ---- the catalogue as compact text for Claude's system prompt ----
export function catalogText() {
  const lines = [];
  lines.push('## Character look fields (look v2)');
  for (const [k, f] of Object.entries(LOOK)) {
    if (f.type === 'color') lines.push(`- ${k} (${f.label}): hex colour${f.presets?.length ? `; presets ${f.presets.map(x => typeof x === 'string' ? x : `${x.id} (${x.label})`).join(', ')}` : ''}`);
    else lines.push(`- ${k} (${f.label})${f.type === 'multi' ? ' [array]' : ''}: ${f.options.map(o => o.id).join(' | ')}`);
  }
  lines.push('', '## Poses', ids(POSES).join(' | '), '## Arms', ids(ARMS).join(' | '), '## Expressions', ids(EXPRESSIONS).join(' | '));
  lines.push('## Camera shots', ids(SHOTS).join(' | '), '## Camera angles', ids(ANGLES).join(' | '), '## Balloon types', ids(BALLOONS).join(' | '), '## Weather', ids(WEATHER).join(' | '));
  lines.push('', '## Locations (id: name, neighbourhood)');
  for (const l of LOCATIONS) lines.push(`- ${l.id}: ${l.name}, ${l.hood}${l.borough !== 'Brooklyn' ? ', ' + l.borough : ''}${l.tags?.length ? ` [${l.tags.join(', ')}]` : ''}`);
  lines.push('', '## Classic scenes (use "scene" and optional "kind" instead of "location")');
  for (const [s, k] of Object.entries(SCENE_KINDS)) lines.push(`- ${s}${k.length ? ': ' + k.join(' | ') : ''}`);
  lines.push('', '## Props (hand-held or placed objects), by category');
  for (const [cat, list] of Object.entries(propsByCat())) lines.push(`- ${cat}: ${list.map(p => p.id).join(', ')}`);
  lines.push('', '## Animals, by family');
  for (const [fam, list] of Object.entries(animalsByFamily())) lines.push(`- ${fam}: ${list.map(p => p.id).join(', ')}`);
  return lines.join('\n');
}
