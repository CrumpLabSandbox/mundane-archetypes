// figure.js — people and animals (dev/STUDIO.md §1, §2, §4).
// A standing adult is 100 units tall with feet at (0,0). Every look goes through normalize(),
// which maps v1 fields (people.js, scenes) onto look v2 and fills defaults.
import { INK, P, SKIN, HAIRC, circle, ellipse, path, rect, line, poly, capsule, scaled, text, mix, hash, rng } from './ink.js';
import { prop, PROPS } from './props.js';

// The animals registry is loaded defensively: other illustrators edit js/animals/*.js live,
// and a broken animal file must not take every person down with it.
let ANIMALS = {};
try { ({ ANIMALS } = await import('./animals.js')); } catch (e) { console.warn('figure.js: animals.js did not load; using the v1 animals', e); }

// ---- vocabulary -----------------------------------------------------------
export const AGES = ['baby', 'toddler', 'child', 'preteen', 'teen', 'young', 'adult', 'middle', 'elder', 'old'];
export const BUILDS = ['slight', 'slim', 'average', 'athletic', 'broad', 'heavy', 'round', 'lanky'];
export const HEIGHTS = ['short', 'average', 'tall'];
export const HAIRS = ['short', 'crop', 'buzz', 'fade', 'bald', 'receding', 'comb-over', 'side-part', 'slick-back', 'pompadour',
  'undercut', 'mohawk', 'high-top', 'mullet', 'bowl', 'pixie', 'bob', 'wavy', 'shag', 'shoulder',
  'long', 'waist-length', 'curly', 'afro', 'puff', 'twists', 'locs', 'dreadlocks-up', 'braids', 'cornrows',
  'bantu-knots', 'french-braid', 'bun', 'top-knot', 'space-buns', 'pony', 'high-pony', 'pigtails', 'half-up', 'headband-hair'];
export const HEADWEAR = ['none', 'cap', 'cap-back', 'beanie', 'bucket', 'fedora', 'hat', 'hardhat', 'hijab', 'turban', 'kufi',
  'kippah', 'wrap', 'durag', 'beret', 'hood', 'helmet', 'bandana', 'sunhat', 'chef', 'visor'];
export const FACIAL = ['none', 'stubble', 'mustache', 'goatee', 'beard', 'long-beard', 'chinstrap', 'sideburns'];
export const EYEWEAR = ['none', 'round', 'square', 'cat-eye', 'sunglasses', 'reading'];
export const TOPS = ['tee', 'longsleeve', 'tank', 'polo', 'buttonup', 'blouse', 'sweater', 'turtleneck', 'hoodie', 'sweatshirt',
  'jersey', 'blazer', 'tunic', 'kurta', 'dress', 'uniform'];
export const PATTERNS = ['solid', 'stripes', 'check', 'dots', 'floral', 'camo', 'colorblock'];
export const BOTTOMS = ['pants', 'jeans', 'shorts', 'skirt', 'long-skirt', 'sweatpants', 'leggings', 'overalls', 'cargo'];
export const OUTERS = ['none', 'coat', 'puffer', 'trench', 'raincoat', 'peacoat', 'denim-jacket', 'leather-jacket', 'band-jacket', 'cardigan',
  'fleece', 'parka', 'hi-vis', 'apron', 'lab-coat', 'robe'];
export const SHOES = ['sneakers', 'high-tops', 'boots', 'work-boots', 'heels', 'flats', 'sandals', 'loafers', 'slippers', 'rain-boots', 'barefoot', 'running'];
export const ACCESSORIES = ['earrings', 'hoops', 'necklace', 'chain', 'watch', 'scarf', 'tie', 'bowtie', 'crossbody', 'tote',
  'backpack', 'headphones', 'earbuds', 'mask', 'lanyard', 'bracelets', 'gloves', 'nose-ring', 'tattoos', 'pin', 'sling'];
export const EXPRESSIONS = ['neutral', 'smile', 'grin', 'frown', 'sad', 'angry', 'surprised', 'tired', 'laugh', 'talk', 'shout', 'worried'];
export const POSES = ['stand', 'walk', 'sit', 'bend', 'lean', 'crouch', 'run', 'kneel', 'sitfloor', 'lie', 'reach'];
export const ARMS = ['down', 'back', 'low', 'fwd', 'out', 'up', 'mouth', 'lap', 'push', 'hip', 'hang',
  'wave', 'point', 'phone', 'crossed', 'pockets', 'hold', 'hug'];

// 12 skin tones, light to deep (the six v1 SKIN tones are among them).
export const SKIN12 = ['#f7e0cc', '#f3d3b8', '#ecc5a3', '#e6b790', '#d9a67b', '#cf9a6c', '#bd875a', '#b07a4f', '#8a5a3a', '#734a30', '#5e3d28', '#47301f'];
// 14 hair colours (the seven v1 HAIRC colours are among them).
export const HAIR14 = ['#1f1a17', '#3b2a20', '#6b4a2e', '#8a3a24', '#b5462e', '#a8763e', '#d9b56a', '#ece0bd', '#8d8a85', '#c9c2b8', '#efece6', '#3f6fa8', '#d98aa6', '#7a4f9a'];
const HAIR_NAMES = ['Black', 'Dark brown', 'Brown', 'Auburn', 'Ginger', 'Light brown', 'Blond', 'Platinum', 'Gray', 'Silver', 'White', 'Blue', 'Pink', 'Purple'];
const GARMENT = [
  ['#fbf7ea', 'White'], ['#f1e6c8', 'Cream'], ['#e2cfa5', 'Sand'], ['#c9b48a', 'Khaki'], ['#b9b3a6', 'Gray'], ['#5d6b78', 'Slate'],
  ['#4a443e', 'Charcoal'], ['#22262e', 'Black'], ['#2d3c58', 'Navy'], ['#3b4a63', 'Uniform blue'], ['#4a6a96', 'Denim'], ['#4b77a8', 'Blue'],
  ['#a9cbd6', 'Sky'], ['#7fb0a8', 'Sea green'], ['#3f7f7a', 'Teal'], ['#5c8a5a', 'Green'], ['#8a8b4f', 'Olive'], ['#a9b89a', 'Sage'],
  ['#ecc94b', 'Yellow'], ['#d9a441', 'Mustard'], ['#e08a3c', 'Orange'], ['#c8713f', 'Rust'], ['#b5533c', 'Brick'], ['#c2412f', 'Red'],
  ['#d39a92', 'Rose'], ['#e8c3b5', 'Pink'], ['#6d4a63', 'Plum'], ['#6b5a48', 'Brown'], ['#d7e04b', 'Hi-vis lime'], ['#f08a3a', 'Hi-vis orange'],
];

const AGE = { baby: 0.4, toddler: 0.5, child: 0.62, preteen: 0.76, teen: 0.9, young: 1, adult: 1, middle: 1, elder: 0.95, old: 0.92 };
const HEAD_R = { baby: 11, toddler: 11, child: 10.5, preteen: 9.6 };
const HEIGHT = { short: 0.93, average: 1, tall: 1.07 };
// sh: shoulder width, hip: waist/hip width, belly: forward bulge, limb: limb thickness, H: extra height
const BUILD = {
  slight: { sh: 0.84, hip: 0.88, belly: 0, limb: 0.8, H: 0.98 },
  slim: { sh: 0.92, hip: 0.93, belly: 0, limb: 0.9, H: 1 },
  average: { sh: 1, hip: 1, belly: 0, limb: 1, H: 1 },
  athletic: { sh: 1.15, hip: 0.97, belly: 0, limb: 1.14, H: 1 },
  broad: { sh: 1.26, hip: 1.12, belly: 0.5, limb: 1.2, H: 1.01 },
  heavy: { sh: 1.16, hip: 1.2, belly: 1.3, limb: 1.28, H: 1 },
  round: { sh: 1.04, hip: 1.14, belly: 2, limb: 1.12, H: 0.97 },
  lanky: { sh: 0.9, hip: 0.9, belly: 0, limb: 0.82, H: 1.07 },
};
const V1_HEAD = ['cap', 'beanie', 'hijab', 'wrap', 'hat', 'kufi', 'kippah', 'hood'];
const OUTER_C = { coat: '#6b5a48', puffer: P.navy, trench: '#c9b48a', raincoat: P.yellow, peacoat: P.navy, 'denim-jacket': '#4a6a96',
  'leather-jacket': '#2b2724', 'band-jacket': '#c4a57a', cardigan: P.sage, fleece: P.teal, parka: P.olive, 'hi-vis': '#d7e04b', apron: P.white, 'lab-coat': P.white, robe: P.rose };
const HEAD_C = { hardhat: P.yellow, chef: P.white, helmet: P.blue, sunhat: P.sand };

// ---- small helpers --------------------------------------------------------
const D2R = Math.PI / 180;
const f2 = n => Math.round(n * 100) / 100;
const pt = p => `${f2(p[0])} ${f2(p[1])}`;
const add = (a, b) => [a[0] + b[0], a[1] + b[1]];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
const mul = (a, k) => [a[0] * k, a[1] * k];
const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const dist = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
const unit = (a, b) => { const d = dist(a, b) || 1e-6; return [(b[0] - a[0]) / d, (b[1] - a[1]) / d]; };
const onArc = (cx, cy, r, a, ry = r) => [cx + r * Math.cos(a * D2R), cy + ry * Math.sin(a * D2R)];
const arcPts = (cx, cy, r, a0, a1, n = 6, ry = r) => Array.from({ length: n + 1 }, (_, i) => onArc(cx, cy, r, a0 + (a1 - a0) * i / n, ry));
const polyD = pts => 'M' + pts.map(pt).join('L');
// circle segment from angle a0 to a1 (degrees, y down, increasing = clockwise on screen), closed by its chord
function seg(cx, cy, r, a0, a1, fill, o = {}) {
  const p0 = onArc(cx, cy, r, a0), p1 = onArc(cx, cy, r, a1);
  return path(`M${pt(p0)}A${f2(r)} ${f2(r)} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${pt(p1)}Z`, fill, o);
}
// a stadium (closed capsule outline) from a to b, total width w: used for clip paths
function stadium(a, b, w) {
  const r = w / 2, u = unit(a, b), n = [-u[1] * r, u[0] * r], R = f2(r);
  return `M${pt(add(a, n))}L${pt(add(b, n))}A${R} ${R} 0 0 0 ${pt(sub(b, n))}L${pt(sub(a, n))}A${R} ${R} 0 0 0 ${pt(add(a, n))}Z`;
}
const stadia = (pts, w) => pts.slice(1).map((p, i) => stadium(pts[i], p, w));
// the part of a polyline from its start to fraction t of its length
function along(pts, t) {
  const segs = pts.slice(1).map((p, i) => dist(pts[i], p)), tot = segs.reduce((a, b) => a + b, 0);
  let want = tot * Math.max(0, Math.min(1, t));
  const out = [pts[0]];
  for (let i = 0; i < segs.length; i++) {
    if (want <= segs[i]) { out.push(lerp(pts[i], pts[i + 1], segs[i] ? want / segs[i] : 0)); return out; }
    want -= segs[i]; out.push(pts[i + 1]);
  }
  return out;
}
const tail = (pts, t) => along([...pts].reverse(), t).reverse(); // the last fraction t of a polyline
const at = (pts, t) => along(pts, t).at(-1);
const bbox = (pts, pad = 2) => {
  const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
  return [Math.min(...xs) - pad, Math.min(...ys) - pad, Math.max(...xs) + pad, Math.max(...ys) + pad];
};
const HEX = /^#[0-9a-f]{6}$/i;
function hex6(c, def) {
  if (typeof c !== 'string') return def;
  if (HEX.test(c)) return c.toLowerCase();
  const m = /^#([0-9a-f])([0-9a-f])([0-9a-f])$/i.exec(c);
  return m ? ('#' + m[1] + m[1] + m[2] + m[2] + m[3] + m[3]).toLowerCase() : def;
}
const lum = c => { const v = [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)); return (0.299 * v[0] + 0.587 * v[1] + 0.114 * v[2]) / 255; };
const contrast = c => (lum(c) > 0.55 ? mix(c, INK, 0.42) : mix(c, '#ffffff', 0.55));
const shadeOf = (c, t = 0.18) => mix(c, INK, t);
const GOLD = '#d9b44a', SILVER = '#c9cfd2', METAL = '#9aa5ab';

// While a silhouette (every colour the same) is drawn, every fixed colour becomes that colour.
let MONO = null;
const kc = c => MONO || c;
let PID = 0;

// ---- normalize ------------------------------------------------------------
const pickIn = (v, list, def) => (list.includes(v) ? v : def);
export function normalize(look = {}) {
  const L = look || {};
  const out = { ...L };
  for (const k of ['beard', 'glasses', 'skirt', 'coat', 'vest', 'apron', 'backpack', 'headphones']) delete out[k];
  out.g = pickIn(L.g, ['f', 'm', 'x'], 'x');
  out.age = pickIn(L.age, AGES, 'adult');
  out.build = pickIn(L.build, BUILDS, 'average');
  out.height = pickIn(L.height, HEIGHTS, 'average');
  out.skin = typeof L.skin === 'number' ? SKIN12[Math.max(0, Math.min(11, L.skin | 0))] : hex6(L.skin, SKIN12[5]);
  out.hairC = hex6(L.hairC, HAIR14[0]);
  out.top = hex6(L.top, P.slate);
  out.bot = hex6(L.bot, P.navy);
  out.cloth = hex6(L.cloth, P.navy);
  out.shoe = hex6(L.shoe, P.dark);
  // hair and headwear (v1 kept hats in `hair`, coloured by `cloth`; a hood took the top colour)
  let hair = L.hair, headwear = pickIn(L.headwear, HEADWEAR, 'none'), headC = hex6(L.headC, null);
  if (V1_HEAD.includes(hair)) {
    headwear = hair;
    headC = hair === 'hood' ? out.top : out.cloth;
    hair = hair === 'kufi' || hair === 'kippah' ? 'buzz' : 'short';
  }
  out.hair = pickIn(hair, HAIRS, 'short');
  out.headwear = headwear;
  out.headC = headC || HEAD_C[headwear] || (headwear === 'hood' ? out.top : out.cloth);
  const set = (v, list) => (v && v !== 'none' && list.includes(v) ? v : null);
  out.facial = L.beard === false ? 'none' : set(L.facial, FACIAL) || (L.beard ? 'beard' : 'none');
  out.temples = ['gray', 'white'].includes(L.temples) ? L.temples : 'none';
  out.facialC = L.facialC || null;
  out.eyewear = L.glasses === false ? 'none' : set(L.eyewear, EYEWEAR) || (L.glasses ? 'round' : 'none');
  out.topKind = pickIn(L.topKind, TOPS, L.skirt ? 'tunic' : 'longsleeve');
  out.pattern = pickIn(L.pattern, PATTERNS, 'solid');
  out.botKind = pickIn(L.botKind, BOTTOMS, 'pants');
  let outer = pickIn(L.outer, OUTERS, null), outerC = hex6(L.outerC, null);
  if (!outer) {
    outer = L.vest ? 'hi-vis' : L.apron ? 'apron' : L.coat ? 'coat' : 'none';
    if (!outerC) outerC = L.vest ? P.yellow : L.apron ? P.white : L.coat ? out.top : null;
  }
  if ((L.vest === false && outer === 'hi-vis') || (L.apron === false && outer === 'apron')) outer = 'none';
  out.outer = outer;
  out.outerC = outerC || OUTER_C[outer] || P.navy;
  out.shoeKind = pickIn(L.shoeKind, SHOES, out.shoe === out.skin ? 'barefoot' : 'sneakers');
  const acc = new Set((Array.isArray(L.acc) ? L.acc : typeof L.acc === 'string' ? L.acc.split(/[ ,+]+/) : []).filter(a => ACCESSORIES.includes(a)));
  for (const k of ['backpack', 'headphones']) { if (L[k] === true) acc.add(k); if (L[k] === false) acc.delete(k); }
  out.acc = ACCESSORIES.filter(a => acc.has(a));
  // silhouettes: scenes paint a figure in one colour by setting every colour field the same
  if ([out.top, out.bot, out.hairC, out.shoe, out.cloth].every(c => c === out.skin)) {
    out.mono = out.skin;
    out.headC = out.outerC = out.skin;
    out.pattern = 'solid';
    out.eyewear = 'none';
    out.acc = out.acc.filter(a => ['backpack', 'tote', 'crossbody', 'scarf', 'headphones'].includes(a));
  } else delete out.mono;
  return out;
}

// ---- options for the Studio and for Claude's prompt -------------------------
const cap1 = s => s.charAt(0).toUpperCase() + s.slice(1);
const opt = (ids, names = {}) => ids.map(id => ({ id, label: names[id] || cap1(id.replace(/-/g, ' ')) }));
const garment = GARMENT.map(([id, label]) => ({ id, label }));
export const LOOK_OPTIONS = {
  age: { label: 'Age', type: 'enum', options: opt(AGES, { preteen: 'Preteen (10–12)', young: 'Young adult', adult: 'Adult', middle: 'Middle-aged', elder: 'Elder', old: 'Very old' }) },
  build: { label: 'Build', type: 'enum', options: opt(BUILDS) },
  height: { label: 'Height', type: 'enum', options: opt(HEIGHTS) },
  skin: { label: 'Skin', type: 'color', presets: SKIN12.map((id, i) => ({ id, label: `Tone ${i + 1}` })) },
  hair: { label: 'Hair', type: 'enum', options: opt(HAIRS, { 'high-top': 'High-top fade', 'dreadlocks-up': 'Locs tied up', 'headband-hair': 'Hair with headband', 'half-up': 'Half up', 'comb-over': 'Comb-over', bob: 'Bob', pony: 'Ponytail', 'high-pony': 'High ponytail', locs: 'Locs', short: 'Short', long: 'Long' }) },
  hairC: { label: 'Hair colour', type: 'color', presets: HAIR14.map((id, i) => ({ id, label: HAIR_NAMES[i] })) },
  headwear: { label: 'Headwear', type: 'enum', options: opt(HEADWEAR, { cap: 'Baseball cap', 'cap-back': 'Cap, backwards', hat: 'Wide-brim hat', hardhat: 'Hard hat', wrap: 'Head wrap', durag: 'Durag', hood: 'Hood up', helmet: 'Bike helmet', sunhat: 'Sun hat', chef: 'Chef’s toque' }) },
  headC: { label: 'Headwear colour', type: 'color', presets: garment },
  temples: { label: 'Temples', type: 'enum', options: [{ id: 'none', label: 'Same as hair' }, { id: 'gray', label: 'Graying' }, { id: 'white', label: 'White' }] },
  facial: { label: 'Facial hair', type: 'enum', options: opt(FACIAL, { 'long-beard': 'Long beard' }) },
  facialC: { label: 'Facial hair colour', type: 'color', presets: [] },
  eyewear: { label: 'Eyewear', type: 'enum', options: opt(EYEWEAR, { round: 'Round glasses', square: 'Square glasses', 'cat-eye': 'Cat-eye glasses', reading: 'Reading glasses' }) },
  topKind: { label: 'Top', type: 'enum', options: opt(TOPS, { tee: 'T-shirt', longsleeve: 'Long-sleeve tee', tank: 'Tank top', polo: 'Polo shirt', buttonup: 'Button-up shirt', jersey: 'Sports jersey', dress: 'Dress' }) },
  top: { label: 'Top colour', type: 'color', presets: garment },
  pattern: { label: 'Pattern', type: 'enum', options: opt(PATTERNS, { colorblock: 'Colour block' }) },
  botKind: { label: 'Bottoms', type: 'enum', options: opt(BOTTOMS, { 'long-skirt': 'Long skirt', cargo: 'Cargo pants' }) },
  bot: { label: 'Bottoms colour', type: 'color', presets: garment },
  outer: { label: 'Outerwear', type: 'enum', options: opt(OUTERS, { puffer: 'Puffer jacket', trench: 'Trench coat', peacoat: 'Peacoat', 'hi-vis': 'Hi-vis vest', 'lab-coat': 'Lab coat', robe: 'Bathrobe', 'band-jacket': 'Leather jacket, band collar' }) },
  outerC: { label: 'Outerwear colour', type: 'color', presets: garment },
  shoeKind: { label: 'Shoes', type: 'enum', options: opt(SHOES, { 'work-boots': 'Work boots', 'rain-boots': 'Rain boots', 'high-tops': 'High-tops', running: 'Running shoes (thick soles)' }) },
  shoe: { label: 'Shoe colour', type: 'color', presets: garment },
  acc: { label: 'Accessories', type: 'multi', options: opt(ACCESSORIES, { bowtie: 'Bow tie', crossbody: 'Crossbody bag', tote: 'Tote bag', 'nose-ring': 'Nose ring', pin: 'Pin badge', chain: 'Gold chain', sling: 'Sling satchel' }) },
  cloth: { label: 'Accent colour', type: 'color', presets: garment },
  g: { label: 'Random looks lean', type: 'enum', options: [{ id: 'f', label: 'Feminine' }, { id: 'm', label: 'Masculine' }, { id: 'x', label: 'Either' }] },
};
export const EXPRESSION_OPTIONS = opt(EXPRESSIONS);
export const POSE_OPTIONS = opt(POSES, { sitfloor: 'Sit on the floor', lie: 'Lie down', reach: 'Reach up' });
export const ARM_OPTIONS = opt(ARMS, { fwd: 'Forward', low: 'Low forward', up: 'Up', mouth: 'To mouth', lap: 'In lap', push: 'Pushing', hip: 'On hip', hang: 'Hanging', phone: 'Phone to ear', crossed: 'Arms crossed', pockets: 'Hands in pockets', hold: 'Holding with both hands' });

// ---- random looks -----------------------------------------------------------
const TOP_C = [P.brick, P.mustard, P.teal, P.slate, P.navy, P.plum, P.rose, P.sage, P.olive, P.cream, P.rust, P.blue, P.gray, P.white,
  P.green, P.red, P.sky, P.sea, P.pink, '#22262e', P.yellow, P.orange, '#6b5a48', P.sand];
const BOT_C = [P.navy, P.dark, P.slate, '#3b4a63', P.olive, '#6b5a48', P.gray, '#22262e', '#c9b48a', P.sand];
const DENIM = ['#4a6a96', '#3b5578', '#6d8bb3', '#2f3f5c', '#22262e'];
const CLOTH = [P.plum, P.teal, P.mustard, P.rose, P.navy, P.cream, P.brick, P.sage, P.red, P.blue, P.olive, P.dark];
const OUTER_PAL = {
  coat: ['#6b5a48', P.navy, P.dark, '#22262e', P.brick, P.olive, P.gray, P.plum, '#c9b48a'],
  puffer: [P.navy, '#22262e', P.red, P.olive, P.mustard, P.teal, P.plum, P.cream], trench: ['#c9b48a', P.sand, '#6b5a48', P.dark],
  raincoat: [P.yellow, P.red, P.navy, P.teal, P.olive], peacoat: [P.navy, '#22262e', P.dark, P.brick], 'denim-jacket': DENIM.slice(0, 3),
  'leather-jacket': ['#2b2724', '#22262e', '#6b4a2e'], 'band-jacket': ['#c4a57a', '#6b4a2e', '#2b2724', '#8a6a48'], cardigan: [P.sage, P.cream, P.gray, P.mustard, P.plum, P.rust, P.navy, P.rose],
  fleece: [P.teal, P.gray, P.navy, P.olive, P.plum, P.rust], parka: [P.olive, '#22262e', P.navy, '#c9b48a'],
};
const SHOE_PAL = {
  sneakers: [P.white, P.white, P.dark, '#22262e', P.gray, P.red, P.blue, P.cream], 'high-tops': [P.white, '#22262e', P.red, P.navy, P.mustard],
  boots: ['#4a3628', P.dark, '#22262e', '#7a5234'], 'work-boots': ['#a9774d', '#c08a52', '#7a5234'], heels: ['#22262e', P.red, P.brick, P.sand, P.plum],
  flats: ['#22262e', P.dark, P.rose, P.sand, P.navy], sandals: ['#6b4a2e', P.dark, P.sand], loafers: ['#4a3628', '#22262e', '#7a5234'],
  'rain-boots': [P.yellow, P.red, P.olive, P.navy], running: ['#9aa0a6', P.white, '#22262e', P.blue, '#4a5560'], slippers: [P.cream, P.rose, P.gray, P.sky], barefoot: [P.dark],
};
const wpick = (r, w) => {
  let t = 0;
  for (const k in w) t += w[k];
  let x = r() * t;
  for (const k in w) { x -= w[k]; if (x < 0) return k; }
  return Object.keys(w)[0];
};
const KIDS = ['baby', 'toddler', 'child', 'preteen'];

// 'f-elder', 'm', 'child', 'x-teen', 'f-old' -> { g, age }
export function parseWho(code = '') {
  const o = {};
  for (const p of String(code).split('-')) {
    if (['f', 'm', 'x'].includes(p)) o.g = p;
    else if (AGE[p]) o.age = p;
  }
  return o;
}

// makeLook(r, { g, age, ...any look field to fix }, wear). age 'any' picks an age too.
export function makeLook(r, { g = r.pick(['f', 'm']), age = 'adult', ...fix } = {}, wear) {
  if (age === 'any') age = wpick(r, { baby: 0.3, toddler: 0.5, child: 1, preteen: 0.8, teen: 1, young: 2, adult: 3, middle: 2, elder: 1.2, old: 0.6 });
  if (!AGES.includes(age)) age = 'adult';
  const kid = KIDS.includes(age), small = age === 'baby' || age === 'toddler', grown = !kid && age !== 'teen';
  const older = age === 'elder' || age === 'old', mid = age === 'middle';
  const F = g === 'f' || (g !== 'm' && r.chance(0.5));
  const si = r.int(0, 11), deep = si >= 7;
  let hairC;
  if (older) hairC = r.pick([HAIR14[8], HAIR14[9], HAIR14[10], HAIR14[9], HAIR14[0], HAIR14[2]]);
  else if (mid && r.chance(0.3)) hairC = r.pick([HAIR14[8], HAIR14[9]]);
  else if (!kid && r.chance(0.06)) hairC = r.pick([HAIR14[11], HAIR14[12], HAIR14[13], HAIR14[7]]);
  else if (deep || (si >= 5 && r.chance(0.7))) hairC = r.pick([HAIR14[0], HAIR14[0], HAIR14[1]]);
  else hairC = r.pick([HAIR14[0], HAIR14[1], HAIR14[2], HAIR14[2], HAIR14[3], HAIR14[4], HAIR14[5], HAIR14[6]]);
  const d = (a, b = 0) => (deep ? a : b);
  const hair = wpick(r, small ? { short: 2, curly: 1.5, bald: age === 'baby' ? 2 : 0, puff: 1, pigtails: age === 'toddler' && F ? 1 : 0, bowl: 0.8, afro: d(1) }
    : kid ? (F ? { pigtails: 1.2, pony: 1.5, braids: 1.2, puff: d(1.2, 0.3), 'bantu-knots': d(0.8), 'space-buns': 0.7, bob: 1, long: 1.2, curly: 1, 'headband-hair': 0.6, cornrows: d(0.6), 'french-braid': 0.5, afro: d(0.6, 0.1) }
      : { short: 2, crop: 1.4, fade: d(1.5, 0.6), bowl: 0.6, curly: 1, afro: d(1, 0.1), cornrows: d(0.6), buzz: 0.8, 'side-part': 0.5, twists: d(0.5) })
    : older ? (F ? { bun: 2, bob: 1.6, curly: 1.6, short: 1.5, crop: 0.8, wavy: 0.8, pixie: 0.6, long: 0.4, afro: d(0.7), shoulder: 0.5 }
      : { short: 2, bald: 1.6, receding: 1.6, 'comb-over': 0.5, crop: 1, buzz: 0.8, 'side-part': 0.7, curly: 0.5, 'slick-back': 0.4 })
    : F ? { long: 2, bob: 1.2, bun: 1.4, pony: 1.4, curly: 1.2, shoulder: 1.2, wavy: 1, shag: 0.6, pixie: 0.6, 'waist-length': 0.4, 'high-pony': 0.7,
        'top-knot': 0.6, 'half-up': 0.7, 'headband-hair': 0.4, 'french-braid': 0.4, 'side-part': 0.3, crop: 0.3, braids: d(1.6, 0.2), locs: d(1, 0.1),
        afro: d(1, 0.1), puff: d(0.8), twists: d(0.8), 'bantu-knots': d(0.3), 'space-buns': age === 'teen' || age === 'young' ? 0.4 : 0, 'dreadlocks-up': d(0.4) }
      : { short: 2.4, crop: 1.4, buzz: 1.2, fade: d(1.8, 0.8), 'side-part': 1, 'slick-back': 0.5, pompadour: 0.4, undercut: 0.6, curly: 0.8, wavy: 0.4,
        afro: d(0.9, 0.1), locs: d(1, 0.1), twists: d(0.8), cornrows: d(0.7), 'high-top': d(0.25), 'dreadlocks-up': d(0.3), bald: mid ? 0.8 : 0.3,
        receding: mid ? 0.8 : 0.1, 'top-knot': 0.3, shoulder: 0.25, long: 0.2, mullet: 0.15, mohawk: 0.08 });
  let headwear = 'none';
  if (!small && r.chance(kid ? 0.15 : 0.22)) headwear = wpick(r, kid ? { cap: 2, beanie: 1.5, bucket: 1, 'cap-back': 0.5, hijab: F && age === 'preteen' ? 0.5 : 0 }
    : { cap: 2.4, 'cap-back': 0.5, beanie: 1.8, bucket: 0.5, hijab: F ? 1.6 : 0, wrap: F ? d(0.8, 0.2) : 0, kufi: F ? 0 : 0.6, kippah: F ? 0 : 0.5,
      turban: F ? 0 : 0.4, durag: !F && !older ? d(0.5) : 0, beret: 0.3, fedora: older || mid ? 0.4 : 0.15, hat: older ? 0.4 : 0, bandana: 0.2, sunhat: F ? 0.15 : 0, visor: 0.1 });
  let facial = 'none';
  if (!F && (grown || age === 'teen') && r.chance(0.5)) facial = wpick(r, age === 'teen' ? { stubble: 1, mustache: 0.4 }
    : { stubble: 1.4, mustache: 0.8, goatee: 0.8, beard: 1.6, 'long-beard': older || headwear === 'turban' ? 1 : 0.15, chinstrap: 0.3, sideburns: 0.2 });
  const eyewear = !small && r.chance(older ? 0.55 : kid ? 0.08 : 0.17)
    ? wpick(r, older ? { round: 1, square: 1, reading: 1.4, 'cat-eye': F ? 0.4 : 0 } : { round: 1, square: 1.2, 'cat-eye': F ? 0.6 : 0, sunglasses: kid ? 0 : 0.5 }) : 'none';
  const build = wpick(r, kid ? { slight: 1, slim: 1.5, average: 2, round: 0.6, lanky: age === 'preteen' ? 0.5 : 0 }
    : { slight: 0.6, slim: 1.6, average: 3, athletic: 1.1, broad: F ? 0.2 : 1, heavy: older || mid ? 1.3 : 0.8, round: older || mid ? 1 : 0.4, lanky: age === 'teen' || age === 'young' ? 0.9 : 0.4 });
  const topKind = wpick(r, small ? { tee: 2, longsleeve: 2, sweatshirt: 1, hoodie: 0.6, dress: F ? 0.6 : 0 }
    : kid ? { tee: 3, longsleeve: 1.5, hoodie: 1.5, sweatshirt: 1.2, jersey: 0.6, polo: 0.5, dress: F ? 0.7 : 0, sweater: 0.6, tank: 0.3, buttonup: 0.3 }
    : { tee: 3, longsleeve: 1.8, hoodie: older ? 0.3 : 1.4, sweatshirt: 1, buttonup: older || mid ? 1.8 : 1.1, polo: 0.8, sweater: older ? 1.6 : 0.9,
      turtleneck: 0.45, tank: older ? 0.1 : 0.5, blouse: F ? 1.2 : 0, dress: F ? 1 : 0, jersey: older ? 0 : 0.35, blazer: grown ? 0.5 : 0, tunic: F ? 0.45 : 0.1, kurta: 0.3 });
  const has = (...k) => k.includes(topKind);
  const pattern = r.chance(has('buttonup') ? 0.45 : has('blouse', 'dress') ? 0.4 : 0.2)
    ? wpick(r, { stripes: 2, check: has('buttonup') ? 3 : 0.6, dots: F ? 1 : 0.3, floral: F && has('blouse', 'dress', 'tee', 'buttonup') ? 1.6 : 0.2,
      camo: has('tee', 'hoodie', 'tank', 'jersey') ? 0.5 : 0, colorblock: has('tee', 'hoodie', 'sweatshirt', 'jersey', 'longsleeve') ? 0.9 : 0 }) : 'solid';
  let botKind = wpick(r, small ? { pants: 2, leggings: F ? 1 : 0, overalls: 1, shorts: 0.6, sweatpants: 1 }
    : kid ? { jeans: 2, pants: 1.2, sweatpants: 1.2, shorts: 0.8, leggings: F ? 1 : 0, skirt: F ? 0.8 : 0, overalls: 0.3, cargo: 0.4 }
    : { jeans: 3, pants: 2.6, cargo: 0.5, sweatpants: older ? 0.3 : 0.8, shorts: 0.45, leggings: F ? 0.7 : 0, skirt: F ? 0.9 : 0, 'long-skirt': F ? 0.6 : 0, overalls: 0.12 });
  if (has('kurta', 'tunic')) botKind = r.pick(['pants', 'pants', 'leggings', 'jeans']);
  const outer = r.chance(kid ? 0.3 : 0.42) ? wpick(r, { coat: 1.5, puffer: 1.4, trench: grown ? 0.5 : 0, raincoat: 0.4, peacoat: grown ? 0.6 : 0.1,
    'denim-jacket': older ? 0.1 : 0.7, 'leather-jacket': older ? 0.1 : 0.5, cardigan: older ? 1.5 : 0.6, fleece: 0.6, parka: 0.6 }) : 'none';
  const shoeKind = wpick(r, small ? { sneakers: 3, boots: 0.6, 'rain-boots': 0.3, sandals: 0.3 }
    : kid ? { sneakers: 4, 'high-tops': 1, boots: 0.5, 'rain-boots': 0.15, sandals: 0.3, flats: F ? 0.4 : 0 }
    : { sneakers: 3.4, 'high-tops': older ? 0 : 0.8, boots: 1.1, 'work-boots': 0.5, heels: F ? (has('dress', 'blouse') || botKind === 'skirt' ? 1.2 : 0.2) : 0,
      flats: F ? 1 : 0.1, sandals: 0.35, loafers: grown ? 0.7 : 0.1, 'rain-boots': 0.08 });
  const top = r.pick(TOP_C), cloth = r.pick(CLOTH);
  const bot = botKind === 'jeans' || (botKind === 'overalls' && r.chance(0.7)) ? r.pick(DENIM)
    : r.pick(['skirt', 'long-skirt', 'leggings', 'shorts', 'sweatpants'].includes(botKind) ? [...BOT_C, P.plum, P.rust, P.teal, P.mustard, P.rose] : BOT_C);
  const acc = [];
  const maybe = (k, p) => { if (r.chance(p)) acc.push(k); };
  if (!small) {
    maybe('earrings', F ? 0.3 : 0.06);
    if (!acc.includes('earrings')) maybe('hoops', F ? 0.14 : 0.02);
    maybe('necklace', F ? 0.16 : 0.03); maybe('chain', F ? 0.03 : 0.08); maybe('watch', grown ? 0.28 : 0.08);
    maybe('scarf', outer !== 'none' ? 0.22 : 0.03);
    if (has('buttonup', 'blazer') && grown) maybe(r.chance(0.12) ? 'bowtie' : 'tie', 0.32);
    maybe('crossbody', grown || age === 'teen' ? 0.12 : 0); maybe('tote', F && grown ? 0.1 : 0.02);
    maybe('backpack', kid ? 0.5 : age === 'teen' ? 0.45 : 0.1);
    maybe('headphones', age === 'teen' || age === 'young' ? 0.12 : 0.04);
    if (!acc.includes('headphones')) maybe('earbuds', kid ? 0 : 0.1);
    maybe('mask', 0.025); maybe('lanyard', grown ? 0.05 : 0); maybe('bracelets', F ? 0.12 : 0.04);
    maybe('nose-ring', kid ? 0 : F ? 0.07 : 0.02); maybe('tattoos', grown && !older ? 0.1 : 0); maybe('pin', 0.025);
    maybe('gloves', outer !== 'none' ? 0.08 : 0);
  }
  const L = {
    g, age, build, height: wpick(r, { short: 1, average: 2, tall: 1 }), skin: SKIN12[si], hair, hairC, headwear,
    headC: headwear === 'hood' ? top : r.pick(CLOTH), facial, eyewear, topKind, top, pattern, botKind, bot,
    outer, shoeKind, shoe: r.pick(SHOE_PAL[shoeKind]), acc: ACCESSORIES.filter(a => acc.includes(a)), cloth,
  };
  if (outer !== 'none') L.outerC = r.pick(OUTER_PAL[outer]);
  for (const k in fix) if (fix[k] !== undefined) L[k] = fix[k];
  return applyWear(L, wear);
}

// wear: scrubs | vest | apron | whites | suit | coat | uniform | hoodie | pajamas | robe | backpack | headphones  (joined with +)
export function applyWear(L, wear) {
  const acc = k => { L.acc = [...new Set([...(Array.isArray(L.acc) ? L.acc : []), k])]; };
  for (const w of String(wear || '').split('+')) switch (w) {
    case 'scrubs': Object.assign(L, { topKind: 'tee', top: P.sea, bot: P.sea, botKind: 'pants', pattern: 'solid' }); delete L.skirt; break;
    case 'vest': Object.assign(L, { outer: 'hi-vis', outerC: P.yellow }); delete L.vest; break;
    case 'apron': Object.assign(L, { outer: 'apron', outerC: P.white }); delete L.apron; break;
    case 'whites': Object.assign(L, { topKind: 'buttonup', top: P.white, bot: '#3b3f4a', botKind: 'pants', pattern: 'solid', outer: 'apron', outerC: P.white }); delete L.skirt; break;
    case 'suit':
      Object.assign(L, { topKind: 'blazer', top: P.navy, bot: P.navy, botKind: 'pants', pattern: 'solid' }); delete L.skirt;
      if (L.g === 'm' && !(L.acc || []).includes('bowtie')) acc('tie');
      break;
    case 'coat': {
      const pal = OUTER_PAL.coat, keep = L.outer === 'coat' && L.outerC;
      Object.assign(L, { outer: 'coat', outerC: keep || (L.coat ? hex6(L.top, P.navy) : pal[hash(String(L.top)) % pal.length]) }); delete L.coat; break;
    }
    case 'uniform': Object.assign(L, { topKind: 'uniform', top: '#3b4a63', bot: '#2b3345', botKind: 'pants', pattern: 'solid' }); delete L.skirt; break;
    case 'hoodie': Object.assign(L, { topKind: 'hoodie', hair: V1_HEAD.includes(L.hair) ? 'short' : L.hair, headwear: 'hood', headC: hex6(L.top, P.gray) }); break;
    case 'pajamas':
      Object.assign(L, { topKind: 'longsleeve', top: P.sky, bot: P.sky, botKind: 'pants', pattern: 'stripes', shoeKind: 'barefoot', outer: 'none' });
      delete L.skirt; delete L.coat; delete L.vest; delete L.apron; break;
    case 'robe': Object.assign(L, { outer: 'robe', outerC: P.rose, shoeKind: 'slippers', shoe: P.cream }); delete L.coat; break;
    case 'backpack': acc('backpack'); break;
    case 'headphones': acc('headphones'); break;
  }
  return L;
}

// ---- head -------------------------------------------------------------------
const COVER_ALL = ['hijab', 'wrap', 'hood'];  // cloth is the head's outline; no hair shows
const BARE_UNDER = ['turban', 'durag'];       // hair hidden, skull drawn bare under the cloth
const OPEN_TOP = ['none', 'visor', 'kippah']; // headwear that leaves buns and top-knots showing
const BARE = ['bald', 'buzz', 'fade', 'cornrows', 'bantu-knots', 'mohawk', 'undercut', 'receding', 'comb-over', 'high-top'];
const MASS = { short: 0.9, long: 0.9, bob: 0.9, bun: 0.9, pony: 0.9, afro: 4.5, braids: 0.9, curly: 2.4, locs: 0.9, twists: 1.8, puff: 0.4,
  pigtails: 0.7, 'space-buns': 0.7, 'top-knot': 0.6, 'high-pony': 0.7, 'side-part': 1.1, 'slick-back': 0.5, pompadour: 0.9, mullet: 1, bowl: 1.5,
  crop: 0.5, wavy: 1.7, shag: 1.9, pixie: 0.7, shoulder: 1, 'waist-length': 0.9, 'dreadlocks-up': 0.8, 'french-braid': 0.6, 'half-up': 0.9, 'headband-hair': 1 };
const MOUTH = '#7a3a2e';

// view: 'side' (facing right) | 'front' | 'back'. Exported so scenes can draw a head alone
// (on a pillow, in a mirror). Wrap in scaled() to size it. expression is optional.
export function head(look, hx, hy, view = 'side', expression) {
  const L = normalize(look), prev = MONO;
  MONO = L.mono || null;
  try { return drawHead(L, hx, hy, view, EXPRESSIONS.includes(expression) ? expression : 'neutral'); } finally { MONO = prev; }
}

function drawHead(L, hx, hy, view, ex) {
  const R = HEAD_R[L.age] || 8.5, side = view === 'side', back = view === 'back';
  const h = L.hair, hc = kc(L.hairC), hw = L.headwear, hcol = kc(L.headC);
  const coverAll = COVER_ALL.includes(hw), bareUnder = BARE_UNDER.includes(hw), showHair = !coverAll && !bareUnder;
  const topFree = OPEN_TOP.includes(hw);
  const faceE = () => ellipse(hx + (side ? 2.3 : 0), hy + (side ? 1.5 : 2), side ? R - 2.3 : R - 2, R - 1.9, L.skin);
  const H = { L, hx, hy, R, side, back, view, hc, topFree };
  let o = '';
  if (showHair) o += hairBehind(H, h);
  if (hw === 'hijab') o += path(`M${hx - R - 2} ${hy}Q${hx - R - 4} ${hy + 16} ${hx - 9} ${hy + 21}L${hx + 9} ${hy + 21}Q${hx + R + 3} ${hy + 12} ${hx + R + 1} ${hy}Z`, hcol);
  if (hw === 'hood') o += path(`M${hx - R - 2} ${hy - 2}Q${hx - R - 3} ${hy + 12} ${hx - 6} ${hy + 14}L${hx + 6} ${hy + 14}Q${hx + R + 2} ${hy + 8} ${hx + R + 1} ${hy}Z`, hcol);
  if (hw === 'durag' && !(view === 'front')) {
    const tl = k => capsule([[hx + k * 2, hy + (side ? 1 : 2)], [hx + k * 3 - (side ? R : 0), hy + 7], [hx + k * 2.5 - (side ? R - 1 : 0), hy + 13]], 2.4, hcol);
    o += side ? capsule([[hx - R + 0.5, hy + 1], [hx - R - 2.5, hy + 6], [hx - R - 1.5, hy + 12]], 2.6, hcol) : tl(-1) + tl(1);
  }
  if (coverAll) {
    const big = { wrap: R + 2.2, hijab: R + 1.6, hood: R + 2 }[hw];
    o += back ? circle(hx, hy, big, hcol) : circle(hx - (side ? 1.2 : 0), hy - 1.2, big, hcol) + faceE();
  } else if (BARE.includes(h) || bareUnder) {
    o += circle(hx, hy, R, L.skin);
    if (showHair) o += hairBare(H, h);
  } else {
    const big = R + (MASS[h] ?? 0.9);
    o += back ? circle(hx, hy, big, hc) : circle(hx - (side ? 1.2 : 0), hy - 1.2, big, hc) + faceE();
  }
  if (showHair) o += hairOver(H, h);
  // graying at the temples: a patch just above and in front of the ear
  if (showHair && L.temples !== 'none' && !BARE.includes(h) && !back) {
    const tc = kc(L.temples === 'white' ? '#ecebe6' : '#a8a49c');
    o += side ? ellipse(hx - 3.9, hy - 1, 1.9, 2.9, tc, { sw: 0, op: 0.9 })
      : ellipse(hx - R + 1.6, hy - 1, 1.5, 2.7, tc, { sw: 0, op: 0.9 }) + ellipse(hx + R - 1.6, hy - 1, 1.5, 2.7, tc, { sw: 0, op: 0.9 });
  }
  o += hat(H, hw, hcol);
  if (!back) o += features(L, hx, hy, side, ex);
  o += ears(L, H, coverAll);
  return o;
}

// hair that hangs behind the head (and the parts of an updo the skull overlaps)
function hairBehind({ L, hx, hy, R, side, back, view, hc, topFree }, h) {
  let o = '';
  const mass = (len, edge) => {
    const x0 = side ? hx - R - 2.4 : hx - R - 1.6, x1 = side ? hx + 1.5 : hx + R + 1.6, yb = hy + len, n = side ? 3 : 5, st = (x1 - x0) / n;
    let d = `M${f2(x1)} ${f2(hy - 2)}L${f2(x0)} ${f2(hy - 2)}L${f2(x0)} ${f2(yb - 1)}`;
    for (let i = 0; i < n; i++) {
      const a = x0 + i * st;
      d += edge === 'wave' ? `Q${f2(a + st / 2)} ${f2(yb + 2.4)} ${f2(a + st)} ${f2(yb - 0.5)}` : `L${f2(a + st / 2)} ${f2(yb + 2.6)}L${f2(a + st)} ${f2(yb - 0.8)}`;
    }
    return path(d + 'Z', hc);
  };
  switch (h) {
    case 'long': case 'locs': case 'braids':
      o += rect(side ? hx - R - 2 : hx - R - 1, hy - 2, side ? R + 3 : 2 * R + 2, R + 12, hc, { rx: 4 }); break;
    case 'bob': o += rect(side ? hx - R - 2 : hx - R - 1.5, hy - 3, side ? R + 5 : 2 * R + 3, R + 5, hc, { rx: 4 }); break;
    case 'shoulder': case 'headband-hair': case 'half-up':
      o += rect(side ? hx - R - 2.2 : hx - R - 1.4, hy - 2, side ? R + 3.4 : 2 * R + 2.8, R + (h === 'half-up' ? 11 : 8), hc, { rx: 3.5 }); break;
    case 'wavy': o += mass(R + 8, 'wave'); break;
    case 'shag': o += mass(R + 6, 'zig'); break;
    case 'waist-length':
      if (side) o += path(`M${hx + 1} ${hy - 2}L${hx - R - 2.5} ${hy - 2}L${hx - R - 3} ${hy + R + 34}Q${hx - R} ${hy + R + 36} ${hx - R + 2.5} ${hy + R + 34}L${hx - R + 3.5} ${hy + R + 2}L${hx + 1} ${hy + R}Z`, hc);
      else if (back) o += rect(hx - R + 0.5, hy - 2, 2 * R - 1, R + 36, hc, { rx: 4 });
      else o += rect(hx - R - 1.5, hy - 2, 2 * R + 3, R + 5, hc, { rx: 4 }) + rect(hx - R - 1.5, hy, 4.6, R + 34, hc, { rx: 2.3 }) + rect(hx + R - 3.1, hy, 4.6, R + 34, hc, { rx: 2.3 });
      break;
    case 'mullet':
      o += side ? rect(hx - R - 1.8, hy - 1, 6.5, R + 7, hc, { rx: 2.5 }) : back ? rect(hx - 5.5, hy, 11, R + 7, hc, { rx: 3 })
        : rect(hx - R + 0.2, hy + 1, 3.2, R + 2, hc, { rx: 1.5 }) + rect(hx + R - 3.4, hy + 1, 3.2, R + 2, hc, { rx: 1.5 });
      break;
    case 'pony': if (side) o += capsule([[hx - R + 1, hy - 3], [hx - R - 4, hy + 3], [hx - R - 3, hy + 11]], 3.2, hc); break;
    case 'high-pony': if (side) o += capsule([[hx - R + 2.5, hy - R + 1.5], [hx - R - 3, hy - R + 0.5], [hx - R - 5.5, hy + 4], [hx - R - 4, hy + 10]], 3.4, hc); break;
    case 'pigtails': {
      const pig = k => capsule([[hx + k * (R - 1), hy - 2], [hx + k * (R + 3.5), hy + 1.5], [hx + k * (R + 3), hy + 9]], 3.4, hc);
      o += side ? capsule([[hx - R + 1, hy - 1.5], [hx - R - 3.5, hy + 2], [hx - R - 3, hy + 9]], 3.4, hc) : pig(-1) + pig(1);
      break;
    }
    case 'puff': if (topFree) o += circle(side ? hx - 3.5 : hx, hy - R - (side ? 2.2 : 3.2), 6, hc); break;
    case 'dreadlocks-up': if (topFree) o += ellipse(side ? hx - 2 : hx, hy - R - 2.6, 6.4, 4.6, hc); break;
    case 'twists': {
      const [a0, a1] = side ? [150, 330] : back ? [165, 375] : [190, 350];
      for (const p of arcPts(hx - (side ? 1.2 : 0), hy - 1.2, R + 2.4, a0, a1, side ? 7 : 8)) o += circle(f2(p[0]), f2(p[1]), 1.9, hc, { sw: 1.2 });
      break;
    }
  }
  return o;
}

// hair drawn over a bare skull (shaved, short-cropped, cornrowed or balding heads)
function hairBare({ L, hx, hy, R, side, back, hc, topFree }, h) {
  const tint = op => (back ? path(`M${hx - R} ${hy}A${R} ${R} 0 0 1 ${hx + R} ${hy}Z`, hc, { sw: 0, op })
    : path(`M${hx - R} ${hy - 1}A${R} ${R} 0 0 1 ${hx + R * (side ? 0.8 : 1)} ${hy - (side ? 4 : 1)}Z`, hc, { sw: 0, op }));
  const cx = hx - (side ? 0.6 : 0), cap = (r, a = back ? [180, 360] : side ? [160, 320] : [192, 348], o = {}) => seg(cx, hy, r, a[0], a[1], hc, o);
  const rowC = mix(L.hairC, L.skin, 0.5);
  let o = '';
  switch (h) {
    case 'buzz': return tint(0.6);
    case 'bald': return path(`M${hx - 3.5} ${hy - R + 2.2}Q${hx - 1} ${hy - R + 0.8} ${hx + 1.5} ${hy - R + 1.6}`, 'none', { stroke: kc('#ffffff'), sw: 0.9, op: 0.45 });
    case 'fade': return tint(0.5) + cap(R + 1, back ? [190, 350] : side ? [178, 312] : [206, 334]);
    case 'high-top': return tint(0.5) + rect(hx - R + 1.2 - (side ? 0.6 : 0), hy - R - 7, 2 * R - 2.4, R + 1.5, hc, { rx: 1.6 });
    case 'mohawk': return tint(0.35) + (side ? capsule(arcPts(cx, hy, R + 1.4, 315, 175, 5), 4.8, hc) : rect(hx - 2.3, hy - R - 5.5, 4.6, 8.5, hc, { rx: 1.6 }));
    case 'cornrows':
      o += cap(R + 0.4);
      if (side) for (let j = 1; j <= 3; j++) {
        const ry = (R + 0.4) * (1 - j * 0.24), p0 = onArc(cx, hy, R + 0.4, 168, ry), p1 = onArc(cx, hy, R + 0.4, 318, ry);
        o += path(`M${pt(p0)}A${f2(R + 0.4)} ${f2(ry)} 0 0 1 ${pt(p1)}`, 'none', { stroke: kc(rowC), sw: 0.7 });
      } else for (let i = -2; i <= 2; i++) o += path(`M${hx + i * 2.6} ${back ? hy + R * 0.2 : hy - 3.6}Q${hx + i * 2.4} ${hy - R + 1} ${hx + i * 1.5} ${hy - R - 0.2}`, 'none', { stroke: kc(rowC), sw: 0.7 });
      return o;
    case 'bantu-knots':
      o += cap(R + 0.3);
      for (const a of side ? [168, 204, 240, 276, 312] : back ? [195, 232, 270, 308, 345] : [205, 238, 270, 302, 335]) {
        const p = onArc(cx, hy, R + 0.4, a);
        o += circle(f2(p[0]), f2(p[1]), 2.3, hc, { sw: 1 });
      }
      return o;
    case 'undercut':
      o += tint(0.45);
      if (back) return o + cap(R + 0.8, [195, 345]);
      return o + (side
        ? path(`M${hx - R + 1.5} ${hy - R * 0.55}Q${hx - 2} ${hy - R - 3.2} ${hx + R - 1} ${hy - R + 0.5}Q${hx + R + 2.5} ${hy - 3} ${hx + R - 1.5} ${hy - 2.5}Q${hx + 2} ${hy - R + 1.5} ${hx - R + 1.5} ${hy - R * 0.55}Z`, hc)
        : path(`M${hx - R + 0.8} ${hy - 3.5}Q${hx - R} ${hy - R - 3} ${hx + 1} ${hy - R - 2.4}Q${hx + R + 2} ${hy - R - 1} ${hx + R + 0.5} ${hy - 2}Q${hx + 3} ${hy - 5.5} ${hx - R + 0.8} ${hy - 3.5}Z`, hc));
    case 'receding': case 'comb-over':
      if (side) o += seg(cx, hy, R + 0.5, 95, 212, hc);
      else if (back) o += seg(hx, hy, R + 0.5, -25, 205, hc);
      else for (const k of [-1, 1]) o += path(`M${hx + k * (R - 0.6)} ${hy - 3.5}Q${hx + k * (R + 0.9)} ${hy + 0.5} ${hx + k * (R - 0.4)} ${hy + 3.8}L${hx + k * (R - 2)} ${hy + 3}Q${hx + k * (R - 1.4)} ${hy} ${hx + k * (R - 2.2)} ${hy - 3}Z`, hc, { sw: 1 });
      if (h === 'comb-over') for (let i = 0; i < 3; i++) o += side
        ? path(`M${hx - R + 1.5} ${hy - 3 - i * 1.4}Q${hx} ${hy - R - 0.6 + i * 0.5} ${hx + R - 2} ${hy - 5 + i * 0.6}`, 'none', { stroke: hc, sw: 0.9 })
        : path(`M${hx - R + 1} ${hy - 3 - i * 1.5}Q${hx} ${hy - R - 0.8 + i * 0.5} ${hx + R - 1.5} ${hy - 4.5 + i * 0.5}`, 'none', { stroke: hc, sw: 0.9 });
      return o;
  }
  return o;
}

// buns, braids, fringes and partings over the hair mass
function hairOver({ L, hx, hy, R, side, back, hc, topFree }, h) {
  let o = '';
  const front = !side && !back;
  const light = kc(mix(L.hairC, '#ffffff', 0.35));
  switch (h) {
    case 'locs': case 'braids':
      for (let i = -1; i <= 1; i++) o += line(hx + (side ? -R + 2 + i * 2.2 : i * 6), hy + R - 1, hx + (side ? -R + 2 + i * 2.2 : i * 6), hy + R + 9, { sw: 0.8, op: 0.5, stroke: side || back ? kc(P.cream) : hc });
      break;
    case 'pony': if (back) o += capsule([[hx, hy - 2], [hx, hy + 12]], 3.2, hc); break;
    case 'bun':
      if (topFree) o += circle(side ? hx - R + 1.5 : hx, hy - R - 2, 3.8, hc);
      else if (!front) o += circle(side ? hx - R - 0.5 : hx, hy + 3, 3.4, hc);
      break;
    case 'top-knot': if (topFree) o += circle(side ? hx - 0.8 : hx, hy - R - 2.4, 3.1, hc); break;
    case 'space-buns':
      if (topFree) o += side ? circle(hx - 4.2, hy - R - 0.2, 3.4, hc) + circle(hx + 0.6, hy - R - 1.2, 3.4, hc)
        : circle(hx - R + 2.4, hy - R + 0.4, 3.5, hc) + circle(hx + R - 2.4, hy - R + 0.4, 3.5, hc);
      break;
    case 'high-pony':
      if (back) o += capsule([[hx, hy - R + 1], [hx + 0.5, hy - R - 1.5], [hx + 1, hy + 9]], 3.4, hc);
      else if (front && topFree) o += ellipse(hx, hy - R - 1.2, 2.6, 2, hc);
      if (side) o += circle(hx - R + 2.4, hy - R + 1.6, 1.3, kc(L.cloth), { sw: 0.8 });
      break;
    case 'half-up': if (topFree) o += circle(side ? hx - R + 2 : hx, hy - R + (side ? 0.2 : -1), 2.5, hc); break;
    case 'headband-hair':
      if (topFree) o += capsule(side ? arcPts(hx - 0.8, hy, R + 0.6, 165, 300, 7) : back ? arcPts(hx, hy, R + 0.6, 180, 360, 8) : arcPts(hx, hy - 0.6, R + 0.6, 196, 344, 8), 2.1, kc(L.cloth));
      break;
    case 'french-braid': {
      const [a, b] = side ? [[hx - R + 0.8, hy - R * 0.35], [hx - R - 0.4, hy + R + 8]] : back ? [[hx, hy - R + 1], [hx, hy + R + 9]] : [null, null];
      if (a) for (let i = 0; i <= 6; i++) { const p = lerp(a, b, i / 6); o += ellipse(f2(p[0]), f2(p[1]), 2.3, 1.6, hc, { sw: 1 }); }
      break;
    }
    case 'dreadlocks-up': if (topFree) for (let i = -1; i <= 1; i++) o += line(hx + i * 2.4 - (side ? 2 : 0), hy - R - 5.5, hx + i * 2.8 - (side ? 2 : 0), hy - R + 0.5, { sw: 0.7, op: 0.5, stroke: kc(P.cream) }); break;
    case 'bowl':
      if (front) o += path(`M${hx - R + 0.4} ${hy - 1.4}L${hx + R - 0.4} ${hy - 1.4}L${hx + R - 0.2} ${hy - 5}Q${hx} ${hy - 8.5} ${hx - R + 0.2} ${hy - 5}Z`, hc, { sw: 0 }) + line(hx - R + 1.2, hy - 1.4, hx + R - 1.2, hy - 1.4, { sw: 1 });
      if (side) o += path(`M${hx + R + 0.2} ${hy - 1.4}L${hx - 0.5} ${hy - 1.4}L${hx - 0.5} ${hy - 6}L${hx + R - 1} ${hy - 6.5}Z`, hc, { sw: 0 }) + line(hx - 0.5, hy - 1.4, hx + R + 0.1, hy - 1.4, { sw: 1 });
      break;
    case 'crop': case 'shag': {
      if (back) break;
      const pts = side ? [[hx + 1, hy - 6], [hx + R + 0.3, hy - 5.6], [hx + R - 0.6, hy - 2.8], [hx + 5.5, hy - 4.2], [hx + 4, hy - 2.6], [hx + 2.5, hy - 4.3], [hx + 1, hy - 3]]
        : [[hx - 5.4, hy - 6], [hx + 5.4, hy - 6], [hx + 5, hy - 3.4], [hx + 3.4, hy - 2.2], [hx + 2, hy - 3.6], [hx + 0.4, hy - 2.1], [hx - 1.2, hy - 3.6], [hx - 2.8, hy - 2.2], [hx - 4.4, hy - 3.6]];
      o += poly(pts.map(p => [f2(p[0]), f2(p[1] + (h === 'shag' ? 1 : 0))]), hc, { sw: 0 });
      break;
    }
    case 'pixie':
      if (front) o += path(`M${hx - R + 0.6} ${hy - 4}Q${hx - 1} ${hy - 1.8} ${hx + 3.8} ${hy - 2.6}Q${hx + 1} ${hy - 5.8} ${hx - R + 0.6} ${hy - 6.4}Z`, hc, { sw: 0 });
      if (side) o += path(`M${hx + 1} ${hy - 6}Q${hx + 6} ${hy - 5.5} ${hx + R - 0.2} ${hy - 2.4}Q${hx + 5} ${hy - 3.8} ${hx + 1} ${hy - 3.4}Z`, hc, { sw: 0 });
      break;
    case 'side-part':
      if (front) o += path(`M${hx - 2.5} ${hy - R + 0.2}Q${hx + 4} ${hy - 6.5} ${hx + R - 0.6} ${hy - 1.6}L${hx + R + 0.4} ${hy - 5}Q${hx + 3} ${hy - R - 1.4} ${hx - 2.5} ${hy - R + 0.2}Z`, hc, { sw: 0 })
        + line(hx - 2.5, hy - R - 0.8, hx - 3.1, hy - R + 2.4, { stroke: light, sw: 0.8 });
      if (side) o += path(`M${hx - 1} ${hy - R + 0.5}Q${hx + 5} ${hy - R - 1} ${hx + R + 0.8} ${hy - 3.2}Q${hx + 5} ${hy - 4.6} ${hx + 1} ${hy - 4}Z`, hc, { sw: 0 });
      break;
    case 'slick-back':
      for (let i = -1; i <= 1; i++) o += side
        ? path(`M${hx + 5 - i * 0.5} ${hy - 5.6 + i * 1.6}Q${hx} ${hy - R - 1 + i * 1.8} ${hx - R + 1} ${hy - 3 + i * 1.6}`, 'none', { stroke: light, sw: 0.7 })
        : back ? '' : path(`M${hx + i * 2.5} ${hy - 4.4}Q${hx + i * 2.8} ${hy - R} ${hx + i * 2} ${hy - R - 1.2}`, 'none', { stroke: light, sw: 0.7 });
      break;
    case 'pompadour':
      if (!topFree || back) break;
      o += side ? ellipse(hx + 3.2, hy - R + 0.6, 6.4, 3.4, hc, { tf: `rotate(-18 ${hx + 3.2} ${hy - R + 0.6})` }) : ellipse(hx, hy - R - 0.6, 6.2, 3.6, hc);
      break;
  }
  return o;
}

function hat({ hx, hy, R, side, back, view }, hw, c) {
  const front = view === 'front', dk = kc(shadeOf(c, 0.4));
  const dome = (r, ry = r, dy = 2) => path(`M${f2(hx - r)} ${f2(hy - dy)}A${f2(r)} ${f2(ry)} 0 0 1 ${f2(hx + r)} ${f2(hy - dy)}Z`, c);
  switch (hw) {
    case 'cap': case 'cap-back': {
      const fwd = hw === 'cap';
      let o = dome(R + 1) + circle(hx, hy - R - 1, 0.9, c, { sw: 0.8 });
      if (side) o += rect(fwd ? hx + R - 1 : hx - R - 7, hy - 4.2, 8, 2.4, c, { rx: 1 });
      else if (front === fwd) o += rect(hx - 6, hy - 3.6, 12, 2.2, c, { rx: 1 });
      else if (front) o += rect(hx - 2.6, hy - 4.4, 5.2, 1.9, dk, { rx: 0.8, sw: 0.8 });
      return o;
    }
    case 'beanie': return path(`M${hx - R - 1} ${hy - 2.5}A${R + 1} ${R + 2} 0 0 1 ${hx + R + 1} ${hy - 2.5}Z`, c) + line(hx - R - 1, hy - 4.5, hx + R + 1, hy - 4.5, { sw: 1, op: 0.6 });
    case 'bucket':
      return path(`M${hx - R + 0.2} ${hy - 4.4}Q${hx - R + 0.6} ${hy - R - 4} ${hx} ${hy - R - 4}Q${hx + R - 0.6} ${hy - R - 4} ${hx + R - 0.2} ${hy - 4.4}Z`, c)
        + path(`M${hx - R - 4.5} ${hy - 0.5}L${hx - R - 0.5} ${hy - 4.6}L${hx + R + 0.5} ${hy - 4.6}L${hx + R + 4.5} ${hy - 0.5}Q${hx} ${hy - 2} ${hx - R - 4.5} ${hy - 0.5}Z`, c);
    case 'fedora':
      return path(`M${hx - R + 1.6} ${hy - R + 3.2}L${hx - R + 2.6} ${hy - R - 4.6}Q${hx} ${hy - R - 2.6} ${hx + R - 2.6} ${hy - R - 4.6}L${hx + R - 1.6} ${hy - R + 3.2}Z`, c)
        + rect(hx - R + 1.8, hy - R + 0.6, 2 * R - 3.6, 2.2, dk, { sw: 0.8 }) + ellipse(hx + (side ? 1 : 0), hy - R + 3.4, R + 5.5, 2.1, c);
    case 'hat': return path(`M${hx - R + 1} ${hy - R + 2}A${R - 1} ${R + 1} 0 0 1 ${hx + R - 1} ${hy - R + 2}Z`, c) + ellipse(hx, hy - R + 2.5, R + 6, 2.6, c);
    case 'hardhat':
      return path(`M${hx - R - 1.6} ${hy - 2.6}A${R + 1.6} ${R + 2} 0 0 1 ${hx + R + 1.6} ${hy - 2.6}Z`, c)
        + (side ? path(`M${hx - R + 1} ${hy - R - 1}Q${hx} ${hy - R - 4.4} ${hx + R - 1} ${hy - R + 0.5}`, 'none', { sw: 1, op: 0.5 }) : line(hx, hy - R - 3.4, hx, hy - 3, { sw: 1.1, op: 0.5 }))
        + (side ? path(`M${hx - R - 2.5} ${hy - 2.2}L${hx + R + 5} ${hy - 2.2}L${hx + R + 4} ${hy - 4.4}L${hx - R - 2} ${hy - 4.4}Z`, c) : rect(hx - R - 3, hy - 4.2, 2 * R + 6, 2.2, c, { rx: 1.1 }));
    case 'kufi': return rect(hx - R + 1.5, hy - R - 1.4, 2 * R - 3, 5.5, c, { rx: 2.2 }) + line(hx - R + 2, hy - R + 2.2, hx + R - 2, hy - R + 2.2, { sw: 0.6, op: 0.5 });
    case 'kippah': return ellipse(hx - (side ? 2.5 : 0), hy - R + 0.6, 5, 2, c);
    case 'wrap': return circle(side ? hx - 2 : hx, hy - R - 2.5, 3.6, c) + (back ? '' : path(`M${hx - R - 1} ${hy - 3}Q${hx} ${hy - R - 1} ${hx + R + 1} ${hy - 5}`, 'none', { sw: 0.8, op: 0.45 }));
    case 'turban':
      return side
        ? path(`M${hx - R - 1.8} ${hy + 1.5}Q${hx - R - 2.8} ${hy - R - 4.5} ${hx + 0.5} ${hy - R - 4.2}Q${hx + R + 2.2} ${hy - R - 3.4} ${hx + R + 1} ${hy - 3.6}Q${hx + 2} ${hy - 4.8} ${hx - R + 1} ${hy + 1}Z`, c)
          + path(`M${hx - R - 1} ${hy - 1}Q${hx - 1} ${hy - R - 2} ${hx + R} ${hy - R + 1.5}`, 'none', { sw: 0.8, op: 0.5 })
        : path(`M${hx - R - 1.4} ${hy + 0.5}Q${hx - R - 2.6} ${hy - R - 5} ${hx} ${hy - R - 4.6}Q${hx + R + 2.6} ${hy - R - 5} ${hx + R + 1.4} ${hy + 0.5}Q${hx} ${hy - 4.5} ${hx - R - 1.4} ${hy + 0.5}Z`, c)
          + path(`M${hx - R - 0.6} ${hy - 1.2}Q${hx - 1} ${hy - R - 2.4} ${hx + R + 0.4} ${hy - R + 1}`, 'none', { sw: 0.8, op: 0.5 })
          + (back ? '' : path(`M${hx + R + 0.6} ${hy - 1.2}Q${hx + 1} ${hy - R - 1.4} ${hx - R} ${hy - R + 2}`, 'none', { sw: 0.8, op: 0.5 }));
    case 'durag':
      return seg(hx - (side ? 0.6 : 0), hy, R + 0.6, side ? 150 : back ? 160 : 192, side ? 325 : back ? 380 : 348, c)
        + (front ? line(hx - R + 1, hy - 3.6, hx + R - 1, hy - 3.6, { sw: 0.8, op: 0.5 }) : '') + line(hx - (side ? 1 : 0), hy - R - 0.4, hx - (side ? 1 : 0), hy - 4, { sw: 0.7, op: 0.4 });
    case 'beret':
      return side ? ellipse(hx - 0.8, hy - R + 0.6, R + 2.8, 3.4, c, { tf: `rotate(9 ${hx} ${hy - R})` })
        : ellipse(hx + 1.2, hy - R + 0.2, R + 2.4, 3.6, c, { tf: `rotate(-8 ${hx} ${hy - R})` }) + rect(hx + 0.6, hy - R - 4.4, 1.4, 1.6, c, { sw: 0.8 });
    case 'helmet':
      return (side
        ? path(`M${hx - R - 2} ${hy - 0.5}Q${hx - R - 2} ${hy - R - 4} ${hx + 1} ${hy - R - 4}Q${hx + R + 3.5} ${hy - R - 3} ${hx + R + 3} ${hy - 3.5}L${hx + R - 1} ${hy - 2.4}Q${hx} ${hy - 3.5} ${hx - R - 2} ${hy - 0.5}Z`, c)
          + [-4, 0, 4].map(i => line(hx + i - 1, hy - R - 2.6, hx + i + 1.4, hy - R - 1.6, { sw: 1.1, stroke: dk })).join('') + line(hx + 0.5, hy - 1.5, hx + 3, hy + 8, { sw: 0.7 })
        : path(`M${hx - R - 1.8} ${hy - 1.5}Q${hx - R - 2} ${hy - R - 4.5} ${hx} ${hy - R - 4.5}Q${hx + R + 2} ${hy - R - 4.5} ${hx + R + 1.8} ${hy - 1.5}Q${hx} ${hy - 4} ${hx - R - 1.8} ${hy - 1.5}Z`, c)
          + [-3.5, 0, 3.5].map(i => line(hx + i, hy - R - 3, hx + i, hy - R, { sw: 1.1, stroke: dk })).join('')
          + (back ? '' : line(hx - R + 0.4, hy - 1, hx - 1.5, hy + 8.3, { sw: 0.7 }) + line(hx + R - 0.4, hy - 1, hx + 1.5, hy + 8.3, { sw: 0.7 })));
    case 'bandana': {
      let o = path(`M${hx - R - 0.8} ${hy - 2.6}A${R + 0.8} ${R + 1.2} 0 0 1 ${hx + R + 0.8} ${hy - 2.6}Z`, c);
      if (!MONO) for (const [a, b] of [[-4, -5], [0, -7.5], [4, -5], [-1.5, -4]]) o += circle(hx + a, hy + b, 0.5, '#fbf7ea', { sw: 0 });
      if (side) o += poly([[hx - R, hy - 4], [hx - R - 4.5, hy - 1], [hx - R - 3.4, hy + 2]], c, { sw: 1 });
      if (back) o += poly([[hx, hy - 3], [hx - 2.5, hy + 3], [hx + 2.5, hy + 3]], c, { sw: 1 });
      return o;
    }
    case 'sunhat':
      return dome(R - 0.4, R + 1.4, R - 2.4) + rect(hx - R + 0.6, hy - R + 0.6, 2 * R - 1.2, 2, kc(P.brick), { sw: 0.7 }) + ellipse(hx + (side ? 1 : 0), hy - R + 3.6, R + 9.5, 3, c);
    case 'chef':
      return circle(hx - 3.8, hy - R - 8.5, 4.2, c) + circle(hx + 3.8, hy - R - 8.5, 4.2, c) + circle(hx, hy - R - 10, 4.6, c)
        + rect(hx - R + 1, hy - R - 8, 2 * R - 2, 9.5, c) + line(hx - R + 1.5, hy - R - 0.5, hx + R - 1.5, hy - R - 0.5, { sw: 0.7, op: 0.5 });
    case 'visor':
      return side ? capsule(arcPts(hx - 0.6, hy, R + 0.4, 175, 335, 6), 2.2, c) + rect(hx + R - 1, hy - 4.2, 8, 2.4, c, { rx: 1 })
        : back ? capsule(arcPts(hx, hy, R + 0.4, 182, 358, 8), 2.2, c)
        : rect(hx - R - 0.4, hy - 5.6, 2 * R + 0.8, 2.6, c, { rx: 1.3 }) + rect(hx - 6, hy - 3.6, 12, 2.2, c, { rx: 1 });
  }
  return '';
}

// eyes, brows, mouth, facial hair, glasses, mask
function features(L, hx, hy, side, ex) {
  const hc = kc(L.facialC || L.hairC), f = L.facial, masked = L.acc.includes('mask');
  const beardy = f === 'beard' || f === 'long-beard';
  let o = '';
  // facial hair
  if (f === 'stubble') o += side
    ? path(`M${hx - 0.5} ${hy + 3}Q${hx + 1} ${hy + 9.5} ${hx + 6} ${hy + 8.6}Q${hx + 8.5} ${hy + 7.4} ${hx + 8.2} ${hy + 3.4}Q${hx + 5.5} ${hy + 4.6} ${hx - 0.5} ${hy + 3}Z`, hc, { sw: 0, op: 0.3 })
    : path(`M${hx - 6} ${hy + 2.4}Q${hx - 5} ${hy + 9.6} ${hx} ${hy + 9.4}Q${hx + 5} ${hy + 9.6} ${hx + 6} ${hy + 2.4}Q${hx + 3} ${hy + 4} ${hx + 2} ${hy + 3.5}Q${hx} ${hy + 3} ${hx - 2} ${hy + 3.5}Q${hx - 3} ${hy + 4} ${hx - 6} ${hy + 2.4}Z`, hc, { sw: 0, op: 0.3 });
  if (f === 'beard') o += side
    ? path(`M${hx - 1} ${hy + 5}Q${hx + 3} ${hy + 11} ${hx + 8} ${hy + 4.5}Q${hx + 4} ${hy + 7} ${hx - 1} ${hy + 5}Z`, hc, { sw: 1 })
    : path(`M${hx - 5.5} ${hy + 4}Q${hx} ${hy + 12} ${hx + 5.5} ${hy + 4}Q${hx} ${hy + 7.5} ${hx - 5.5} ${hy + 4}Z`, hc, { sw: 1 });
  if (f === 'long-beard') o += side
    ? path(`M${hx - 1} ${hy + 5}Q${hx + 0.5} ${hy + 15} ${hx + 4.5} ${hy + 16.5}Q${hx + 8.5} ${hy + 11} ${hx + 8.2} ${hy + 4.5}Q${hx + 4} ${hy + 7} ${hx - 1} ${hy + 5}Z`, hc, { sw: 1 })
    : path(`M${hx - 5.6} ${hy + 3.8}Q${hx - 5} ${hy + 15} ${hx} ${hy + 17}Q${hx + 5} ${hy + 15} ${hx + 5.6} ${hy + 3.8}Q${hx} ${hy + 7.5} ${hx - 5.6} ${hy + 3.8}Z`, hc, { sw: 1 });
  if (f === 'chinstrap') o += side
    ? path(`M${hx + 0.2} ${hy + 1}Q${hx + 1.2} ${hy + 8.6} ${hx + 6.5} ${hy + 8.4}`, 'none', { stroke: hc, sw: 1.6 })
    : path(`M${hx - 6.3} ${hy}Q${hx - 5.6} ${hy + 8.8} ${hx} ${hy + 9}Q${hx + 5.6} ${hy + 8.8} ${hx + 6.3} ${hy}`, 'none', { stroke: hc, sw: 1.6 });
  if (f === 'sideburns') o += side ? rect(hx - 0.4, hy - 2.5, 1.8, 6, hc, { sw: 0 }) : rect(hx - 6.6, hy - 2.5, 1.6, 6, hc, { sw: 0 }) + rect(hx + 5, hy - 2.5, 1.6, 6, hc, { sw: 0 });
  if (f === 'goatee') o += side
    ? path(`M${hx + 4.2} ${hy + 7}Q${hx + 5.2} ${hy + 10} ${hx + 7.4} ${hy + 8}L${hx + 7.2} ${hy + 6.6}Q${hx + 5.6} ${hy + 7.4} ${hx + 4.2} ${hy + 7}Z`, hc, { sw: 0.8 })
    : path(`M${hx - 1.8} ${hy + 6.3}Q${hx} ${hy + 10.6} ${hx + 1.8} ${hy + 6.3}Q${hx} ${hy + 7.2} ${hx - 1.8} ${hy + 6.3}Z`, hc, { sw: 0.8 });
  if (f === 'mustache' || f === 'goatee' || f === 'long-beard') o += side
    ? path(`M${hx + 5.4} ${hy + 4}Q${hx + 6.8} ${hy + 2.8} ${hx + 8.4} ${hy + 3.6}L${hx + 8.2} ${hy + 4.4}Q${hx + 6.6} ${hy + 4.1} ${hx + 5.4} ${hy + 4}Z`, hc, { sw: 0.8 })
    : path(`M${hx - 2.8} ${hy + 4.3}Q${hx - 1.5} ${hy + 2.7} ${hx} ${hy + 3.4}Q${hx + 1.5} ${hy + 2.7} ${hx + 2.8} ${hy + 4.3}Q${hx} ${hy + 4} ${hx - 2.8} ${hy + 4.3}Z`, hc, { sw: 0.8 });
  // eyes and brows
  const eyes = side ? [[hx + 5.3, hy + 0.4, 1]] : [[hx - 2.7, hy + 1.2, 1], [hx + 2.7, hy + 1.2, -1]];
  for (const [x, y, k] of eyes) {
    if (ex === 'laugh') o += path(`M${f2(x - 1.2)} ${f2(y + 0.4)}Q${f2(x)} ${f2(y - 1.1)} ${f2(x + 1.2)} ${f2(y + 0.4)}`, 'none', { sw: 0.9 });
    else if (ex === 'tired') o += circle(f2(x), f2(y + 0.3), 0.8, INK, { sw: 0 }) + line(f2(x - 1.3), f2(y - 0.3), f2(x + 1.3), f2(y - 0.3), { sw: 0.9 });
    else if (ex === 'surprised' || ex === 'shout') o += circle(f2(x), f2(y), 1.35, kc('#fbf7ea'), { sw: 0.7 }) + circle(f2(x), f2(y), 0.65, INK, { sw: 0 });
    else o += circle(f2(x), f2(y), 0.95, INK, { sw: 0 });
    const brow = { angry: [-0.6, 0.8], shout: [-0.6, 0.8], sad: [0.4, -0.9], worried: [0.4, -0.9], surprised: [-1.2, -1.2], tired: [0.4, 0.4] }[ex];
    if (brow) o += line(f2(x - k * 1.5), f2(y - 2.6 + brow[0]), f2(x + k * 1.3), f2(y - 2.6 + brow[1]), { sw: 0.9 });
  }
  // mouth
  if (!masked) {
    const X = side ? hx : hx, Y = hy;
    const m = side ? {
      smile: () => path(`M${X + 5.2} ${Y + 4.7}Q${X + 6.6} ${Y + 5.9} ${X + 7.9} ${Y + 4.5}`, 'none', { sw: 0.9 }),
      grin: () => path(`M${X + 5} ${Y + 4.3}Q${X + 6.8} ${Y + 7.2} ${X + 8.1} ${Y + 4.1}Z`, kc('#fbf7ea'), { sw: 0.9 }),
      frown: () => path(`M${X + 5.3} ${Y + 5.8}Q${X + 6.6} ${Y + 4.7} ${X + 7.9} ${Y + 5.5}`, 'none', { sw: 0.9 }),
      angry: () => path(`M${X + 5.4} ${Y + 5.4}Q${X + 6.6} ${Y + 4.8} ${X + 7.9} ${Y + 5.3}`, 'none', { sw: 0.9 }),
      surprised: () => ellipse(X + 7.1, Y + 5.4, 0.8, 1.2, kc(MOUTH), { sw: 0.8 }),
      tired: () => line(X + 5.6, Y + 5.4, X + 7.8, Y + 5.3, { sw: 0.9 }),
      laugh: () => path(`M${X + 5} ${Y + 4.1}Q${X + 6.8} ${Y + 8.4} ${X + 8.3} ${Y + 4.1}Z`, kc(MOUTH), { sw: 0.9 }),
      talk: () => ellipse(X + 7.3, Y + 5.2, 1, 0.75, kc(MOUTH), { sw: 0.8 }),
      shout: () => ellipse(X + 7.2, Y + 5.7, 1.5, 1.8, kc(MOUTH), { sw: 0.9 }),
      worried: () => path(`M${X + 5.2} ${Y + 5.4}Q${X + 5.9} ${Y + 4.8} ${X + 6.5} ${Y + 5.4}Q${X + 7.1} ${Y + 6} ${X + 7.8} ${Y + 5.3}`, 'none', { sw: 0.9 }),
    } : {
      neutral: () => (beardy ? '' : line(X - 1.5, Y + 5, X + 1.5, Y + 5, { sw: 0.9 })),
      smile: () => path(`M${X - 2} ${Y + 4.4}Q${X} ${Y + 6.4} ${X + 2} ${Y + 4.4}`, 'none', { sw: 0.9 }),
      grin: () => path(`M${X - 2.6} ${Y + 4.1}Q${X} ${Y + 7.9} ${X + 2.6} ${Y + 4.1}Z`, kc('#fbf7ea'), { sw: 0.9 }),
      frown: () => path(`M${X - 1.8} ${Y + 5.8}Q${X} ${Y + 4.2} ${X + 1.8} ${Y + 5.8}`, 'none', { sw: 0.9 }),
      sad: () => path(`M${X - 1.5} ${Y + 5.7}Q${X} ${Y + 4.6} ${X + 1.5} ${Y + 5.7}`, 'none', { sw: 0.9 }),
      angry: () => path(`M${X - 2} ${Y + 5.4}Q${X} ${Y + 4.5} ${X + 2} ${Y + 5.4}`, 'none', { sw: 0.9 }),
      surprised: () => ellipse(X, Y + 5.4, 1.1, 1.4, kc(MOUTH), { sw: 0.8 }),
      tired: () => line(X - 1.3, Y + 5.2, X + 1.5, Y + 5, { sw: 0.9 }),
      laugh: () => path(`M${X - 2.7} ${Y + 4}Q${X} ${Y + 8.8} ${X + 2.7} ${Y + 4}Z`, kc(MOUTH), { sw: 0.9 }),
      talk: () => ellipse(X, Y + 5.2, 1.5, 0.9, kc(MOUTH), { sw: 0.8 }),
      shout: () => ellipse(X, Y + 5.6, 2.3, 2, kc(MOUTH), { sw: 0.9 }),
      worried: () => path(`M${X - 2} ${Y + 5.3}Q${X - 1} ${Y + 4.5} ${X} ${Y + 5.3}Q${X + 1} ${Y + 6.1} ${X + 2} ${Y + 5.3}`, 'none', { sw: 0.9 }),
    };
    if (side && ex === 'sad') o += m.frown();
    else if (m[ex]) o += m[ex]();
  }
  // eyewear
  const ew = L.eyewear;
  if (ew !== 'none') {
    const gl = { sw: 0.9 }, dark = kc('#2b2a2e');
    const lens = (x, y, k) => {
      switch (ew) {
        case 'square': return rect(f2(x - 2.5), f2(y - 1.8), 5, 3.6, 'none', { sw: 0.9, rx: 0.6 });
        case 'cat-eye': return path(`M${f2(x - k * 2.7)} ${f2(y - 2.1)}Q${f2(x)} ${f2(y - 1.4)} ${f2(x + k * 2.2)} ${f2(y - 1.1)}Q${f2(x + k * 2.1)} ${f2(y + 1.9)} ${f2(x)} ${f2(y + 1.9)}Q${f2(x - k * 2.3)} ${f2(y + 1.8)} ${f2(x - k * 2.7)} ${f2(y - 2.1)}Z`, 'none', gl);
        case 'sunglasses': return rect(f2(x - 2.6), f2(y - 1.6), 5.2, 3.4, dark, { sw: 0.9, rx: 1.2 });
        case 'reading': return path(`M${f2(x - 2.3)} ${f2(y + 0.6)}L${f2(x + 2.3)} ${f2(y + 0.6)}Q${f2(x + 2.2)} ${f2(y + 3.2)} ${f2(x)} ${f2(y + 3.2)}Q${f2(x - 2.2)} ${f2(y + 3.2)} ${f2(x - 2.3)} ${f2(y + 0.6)}Z`, 'none', gl);
        default: return circle(f2(x), f2(y), 2.3, 'none', gl);
      }
    };
    if (side) o += lens(hx + 5.2, hy + 0.4, -1) + line(hx + 3, hy + 0.2, hx - 3, hy - 0.5, gl);
    else o += lens(hx - 2.8, hy + 1.2, 1) + lens(hx + 2.8, hy + 1.2, -1) + (ew === 'round' ? '' : line(hx - 0.4, hy + 0.8, hx + 0.4, hy + 0.8, gl));
  }
  if (masked) o += side
    ? path(`M${hx + 0.6} ${hy + 2.8}L${hx + 8.7} ${hy + 2.4}Q${hx + 9.6} ${hy + 6.2} ${hx + 7.4} ${hy + 8.6}L${hx + 1.6} ${hy + 8}Z`, kc('#d4e4ea'), { sw: 1 }) + line(hx + 0.6, hy + 3, hx - 0.8, hy + 1.2, { sw: 0.6 })
    : rect(hx - 5.6, hy + 2.6, 11.2, 6.2, kc('#d4e4ea'), { rx: 2.6, sw: 1 }) + line(hx - 4, hy + 4.6, hx + 4, hy + 4.6, { sw: 0.5, op: 0.5 }) + line(hx - 4, hy + 6.6, hx + 4, hy + 6.6, { sw: 0.5, op: 0.5 });
  if (L.acc.includes('nose-ring')) o += side ? circle(hx + 8.3, hy + 3.2, 0.6, 'none', { stroke: kc(GOLD), sw: 0.6 }) : circle(hx + 1.1, hy + 3.5, 0.55, 'none', { stroke: kc(GOLD), sw: 0.6 });
  return o;
}

function ears(L, { hx, hy, R, side }, covered) {
  const a = L.acc;
  let o = '';
  const pts = side ? [[hx - 0.3, hy + 4.4]] : [[hx - R + 0.9, hy + 4.4], [hx + R - 0.9, hy + 4.4]];
  if (!covered) for (const [x, y] of pts) {
    if (a.includes('earrings')) o += circle(f2(x), f2(y), 0.85, kc(GOLD), { sw: 0.6 });
    if (a.includes('hoops')) o += circle(f2(x), f2(y + 1.4), 1.5, 'none', { stroke: kc(GOLD), sw: 0.7 });
    if (a.includes('earbuds')) o += circle(f2(x), f2(y - 2.6), 1, kc(P.white), { sw: 0.7 });
  }
  if (a.includes('headphones')) {
    o += path(`M${hx - (side ? 1 : R + 1)} ${hy}A${R + 1.5} ${R + 2.5} 0 0 1 ${hx + (side ? -1 : R + 1)} ${hy}`, 'none', { sw: 1.8 });
    o += side ? rect(hx - 3.5, hy - 2.5, 5, 6.5, kc(P.dark), { rx: 2 }) : rect(hx - R - 2.5, hy - 2.5, 3.5, 6.5, kc(P.dark), { rx: 1.5 }) + rect(hx + R - 1, hy - 2.5, 3.5, 6.5, kc(P.dark), { rx: 1.5 });
  }
  return o;
}

// ---- body: shared ----------------------------------------------------------
const POSE = {
  stand: { hip: [0, -48], sh: [0, -77], hd: [1.5, -90], lf: [[1, -25], [2, -3]], lb: [[-2, -25], [-3, -3]], arm: 'down', arm2: 'down' },
  walk: { hip: [0, -48], sh: [1, -77], hd: [3, -90], lf: [[7, -27], [11, -3]], lb: [[-4, -25], [-12, -5]], arm: 'back', arm2: 'low' },
  sit: { hip: [0, -32], sh: [-2, -61], hd: [0, -74], lf: [[17, -32], [18, -3]], lb: [[15, -31], [15, -3]], arm: 'lap', arm2: 'lap' },
  bend: { hip: [0, -48], sh: [15, -68], hd: [26, -74], lf: [[1, -25], [2, -3]], lb: [[-2, -25], [-3, -3]], arm: 'hang', arm2: 'hang' },
  lean: { hip: [0, -48], sh: [-4, -76], hd: [-2.5, -89], lf: [[5, -25], [9, -3]], lb: [[1, -25], [2, -3]], arm: 'down', arm2: 'down' },
  crouch: { hip: [-2, -22], sh: [4, -49], hd: [8, -61], lf: [[13, -27], [8, -3]], lb: [[9, -22], [2, -3]], arm: 'low', arm2: 'low' },
  run: { hip: [1, -47], sh: [5, -75], hd: [8.5, -87.5], lf: [[14, -34], [9, -15]], lb: [[-4, -25], [-14, -5]], arm: 'pumpb', arm2: 'pumpf' },
  kneel: { hip: [0, -30], sh: [2, -59], hd: [4, -72], lf: [[13, -30], [13, -3]], lb: [[1, -4], [-19, -3]], arm: 'low', arm2: 'low' },
  sitfloor: { hip: [0, -7], sh: [-1, -36], hd: [1, -49], lf: [[14, -13], [26, -3]], lb: [[13, -10], [25, -3]], arm: 'lap', arm2: 'lap' },
  lie: { hip: [0, -48], sh: [0, -77], hd: [1.5, -90], lf: [[1, -25], [1, -3]], lb: [[-1, -25], [-1, -3]], arm: 'down', arm2: 'down' },
  reach: { hip: [1, -49], sh: [3, -78], hd: [5, -91], lf: [[2, -26], [3, -5]], lb: [[-1, -26], [-1, -5]], arm: 'reach', arm2: 'down' },
};
const STANDING = ['stand', 'walk', 'lean', 'reach', 'run', 'lie'];
// elbow and hand offsets from the shoulder (side view)
const ARM = {
  down: [[1, 15], [3, 30]], back: [[-4, 14], [-7, 28]], low: [[5, 15], [11, 27]], fwd: [[5, 13], [15, 8]],
  out: [[9, 7], [20, 5]], up: [[6, -8], [9, -23]], mouth: [[8, 11], [9, -5]], lap: [[5, 14], [14, 22]],
  push: [[6, 15], [16, 19]], hip: [[-6, 13], [1, 23]], hang: [[1, 14], [2, 28]],
  wave: [[9, 4], [12, -11]], point: [[8, 5], [21, 2]], phone: [[6, 9], [1.5, -9.5]], crossed: [[5, 14], [-1, 10]],
  pockets: [[-1.5, 14], [1, 25]], hold: [[5, 15], [13, 16]], hug: [[10, 8], [15, 13]], reach: [[7, -9], [14, -22]],
  pumpf: [[7, 11], [14, 3]], pumpb: [[-6, 12], [-11, 4]],
};
// front view: elbow and hand offsets from the shoulder, for the arm on the +x side (mirrored for -x)
const FARM = {
  down: [[1.5, 14], [1, 28]], up: [[4, -13], [4, -26]], fwd: [[1, 13], [-7, 16]], mouth: [[2, 9], [-6, -3]], hip: [[6, 13], [-1, 23]],
  wave: [[8, -5], [9, -21]], point: [[7, 3], [15, 5]], phone: [[3.5, 9], [-1.5, -13]], crossed: [[1.5, 13], [-15, 11]],
  pockets: [[1.5, 14], [-1, 25]], hold: [[1, 13], [-6, 19]], hug: [[4, 11], [-12, 13]],
};
FARM.lap = FARM.out = FARM.push = FARM.fwd;
FARM.reach = FARM.up;
const FRONT_DY = { stand: 0, walk: 0, lean: 0, reach: 0, run: 1, bend: 9, sit: 16, crouch: 24, kneel: 18, sitfloor: 40 };
const SLEEVE = { tank: 0, tee: 0.3, polo: 0.32, jersey: 0.34, dress: 0.2 };
const TOP_EXT = { tunic: 16, kurta: 22, blazer: 3 };
const OUTER_EXT = { coat: 13, trench: 19, 'lab-coat': 19, robe: 22, parka: 12, raincoat: 8, peacoat: 6, cardigan: 4, puffer: 1, fleece: 0, 'denim-jacket': -1, 'leather-jacket': -1, 'band-jacket': -1 };
const SLEEVED = Object.keys(OUTER_EXT);

function geom(L, pose) {
  const g = POSE[pose] || POSE.stand;
  if (L.age === 'old' && (pose === 'stand' || pose === 'walk')) return { ...g, sh: add(g.sh, [2, 1]), hd: add(g.hd, [4.5, 2.5]) };
  return g;
}
const accent = L => (L.cloth !== L.top ? kc(L.cloth) : kc(contrast(L.top)));
const clipTo = (ds, inner) => {
  const id = 'fc' + (++PID).toString(36);
  return `<clipPath id="${id}">${[].concat(ds).map(d => `<path d="${d}"/>`).join('')}</clipPath><g clip-path="url(#${id})">${inner}</g>`;
};
// pattern motifs inside the box, clipped to the garment
function overlay(L, ds, bb) {
  if (MONO || L.pattern === 'solid') return '';
  const [x0, y0, x1, y1] = bb, W = x1 - x0, H = y1 - y0, base = L.top, c1 = contrast(base), ac = accent(L);
  let s = '';
  switch (L.pattern) {
    case 'stripes': for (let y = y0 + 0.8; y < y1; y += 3.6) s += rect(f2(x0), f2(y), f2(W), 1.5, c1, { sw: 0 }); break;
    case 'check':
      for (let x = x0; x < x1; x += 4.2) s += rect(f2(x), f2(y0), 1.8, f2(H), c1, { sw: 0, op: 0.45 });
      for (let y = y0; y < y1; y += 4.2) s += rect(f2(x0), f2(y), f2(W), 1.8, c1, { sw: 0, op: 0.45 });
      break;
    case 'dots': { let row = 0; for (let y = y0 + 1; y < y1; y += 2.8, row++) for (let x = x0 + (row % 2) * 1.4; x < x1; x += 2.8) s += circle(f2(x), f2(y), 0.6, c1, { sw: 0 }); break; }
    case 'floral': {
      let row = 0;
      const mid = base === P.mustard ? P.white : P.mustard;
      for (let y = y0 + 2; y < y1; y += 4.6, row++) for (let x = x0 + (row % 2) * 2.3; x < x1; x += 4.6)
        s += [[0.95, 0], [-0.95, 0], [0, 0.95], [0, -0.95]].map(([a, b]) => circle(f2(x + a), f2(y + b), 0.8, ac, { sw: 0 })).join('') + circle(f2(x), f2(y), 0.45, mid, { sw: 0 });
      break;
    }
    case 'camo': {
      const r = rng(hash(base)), cols = [mix(base, P.olive, 0.55), mix(base, INK, 0.4), mix(base, P.sand, 0.45)];
      for (let i = 0, n = Math.ceil(W * H / 16); i < n; i++) {
        const x = f2(x0 + r() * W), y = f2(y0 + r() * H);
        s += ellipse(x, y, f2(r.range(1.6, 2.8)), f2(r.range(1, 1.6)), cols[i % 3], { sw: 0, tf: `rotate(${r.int(-40, 40)} ${x} ${y})` });
      }
      break;
    }
    case 'colorblock': s = rect(f2(x0), f2(y0 + H * 0.55), f2(W), f2(H), ac, { sw: 0 }); break;
  }
  return s ? clipTo(ds, s) : '';
}
function sleeveOf(L) {
  if (SLEEVED.includes(L.outer)) {
    const k = L.outer;
    return { c: kc(L.outerC), f: 1, w: k === 'puffer' ? 1.4 : 1.12, cuff: k === 'cardigan' || k === 'fleece' ? kc(shadeOf(L.outerC, 0.15)) : null, bands: k === 'puffer', top: false };
  }
  const k = L.topKind;
  return {
    c: L.pattern === 'colorblock' && !MONO ? accent(L) : kc(L.top), f: SLEEVE[k] ?? 1, w: 1, top: true,
    cuff: ['sweater', 'sweatshirt', 'hoodie'].includes(k) ? kc(shadeOf(L.top, 0.15)) : k === 'blazer' ? kc(P.white) : null,
    stripe: k === 'jersey' ? accent(L) : null,
  };
}
function drawArm(G, pts, name, near) {
  const { L, B } = G, aw = 5 * B.limb, sl = sleeveOf(L), acc = L.acc;
  const hand = pts[2], handC = acc.includes('gloves') ? kc(shadeOf(L.cloth, 0.25)) : L.skin;
  let s = '';
  if (sl.f >= 1) s += capsule(pts, aw * sl.w, sl.c);
  else {
    s += capsule(pts, aw * 0.88, L.skin);
    if (acc.includes('tattoos')) {
      const a = lerp(pts[1], pts[2], 0.25), b = lerp(pts[1], pts[2], 0.7), d = unit(a, b), nn = [-d[1] * 0.9, d[0] * 0.9];
      const zz = [0, 1, 2, 3, 4].map(i => add(lerp(a, b, i / 4), mul(nn, i % 2 ? 1 : -1)));
      s += path(polyD(zz), 'none', { stroke: kc(mix(L.skin, P.navy, 0.6)), sw: 0.7 });
    }
    if (sl.f > 0) s += capsule(along(pts, sl.f), aw * sl.w + 0.9, sl.c);
  }
  if (sl.top && sl.f > 0 && L.pattern !== 'colorblock') {
    const sp = sl.f >= 1 ? pts : along(pts, sl.f);
    s += overlay(L, stadia(sp, aw * sl.w + (sl.f >= 1 ? 0 : 0.9)), bbox(sp, aw));
  }
  const across = (t, hw, o) => { const p = at(pts, t), d = unit(at(pts, t - 0.03), at(pts, t + 0.03)); return line(f2(p[0] - d[1] * hw), f2(p[1] + d[0] * hw), f2(p[0] + d[1] * hw), f2(p[1] - d[0] * hw), o); };
  if (sl.stripe && sl.f > 0) s += across(sl.f * 0.8, aw * sl.w / 2 + 0.2, { stroke: sl.stripe, sw: 1.4 });
  if (sl.cuff && sl.f >= 1) s += capsule([at(pts, 0.84), at(pts, 0.93)], aw * sl.w + 0.3, sl.cuff);
  if (sl.bands) for (const t of [0.3, 0.55, 0.78]) s += across(t, aw * sl.w / 2 + 0.4, { sw: 0.8, op: 0.55 });
  if (acc.includes('watch') && near) s += capsule([at(pts, 0.86), at(pts, 0.9)], aw + 0.9, kc('#3a3633')) + circle(...at(pts, 0.88).map(f2), 1, kc(SILVER), { sw: 0.6 });
  if (acc.includes('bracelets') && !near) for (const t of [0.85, 0.9]) s += capsule([at(pts, t), at(pts, t + 0.015)], aw + 0.7, kc(GOLD));
  if (name !== 'pockets') s += circle(f2(hand[0]), f2(hand[1]), 2.6, handC, { sw: 1.2 });
  if (name === 'point') s += capsule([hand, add(hand, mul(unit(pts[1], pts[2]), 3.6))], 1.5, handC);
  if (name === 'wave') for (const k of [1, 2]) s += path(`M${f2(hand[0] + 2 + k * 1.6)} ${f2(hand[1] - 3 - k)}Q${f2(hand[0] + 3.4 + k * 2)} ${f2(hand[1])} ${f2(hand[0] + 2 + k * 1.6)} ${f2(hand[1] + 3 + k)}`, 'none', { sw: 0.8, op: 0.6 });
  return s;
}
const phoneAt = p => rect(f2(p[0] - 1.2), f2(p[1] - 3.4), 2.4, 5.6, kc('#2b2a2e'), { rx: 0.6, sw: 0.9 });
function held(name, p, o = {}) {
  const d = PROPS[name];
  if (d && d.ground) return prop(name, p[0] + d.w / 2 - 1, 0, 1);
  return prop(name, p[0], p[1], 1, { anchor: 'grip', ...o });
}

// a torso outline in a frame F(t, s): t runs down the body, s forward (side view) or right (front view)
function edgeFn(len, w, wB, b) {
  const t0 = Math.min(w, 6), P0 = [t0, w], C1 = [len * 0.4, w + b * 0.8], C2 = [len * 0.82, wB + b], P3 = [len - 2.5, wB];
  const at3 = u => [0, 1].map(i => (1 - u) ** 3 * P0[i] + 3 * (1 - u) ** 2 * u * C1[i] + 3 * (1 - u) * u * u * C2[i] + u ** 3 * P3[i]);
  const tab = Array.from({ length: 21 }, (_, i) => at3(i / 20));
  return t => {
    if (t <= tab[0][0]) return w;
    for (let i = 1; i < tab.length; i++) if (t <= tab[i][0]) { const [a, b2] = [tab[i - 1], tab[i]]; return a[1] + (b2[1] - a[1]) * (t - a[0]) / ((b2[0] - a[0]) || 1); }
    return wB;
  };
}
function torsoD(F, len, w, wB, b, sym = false) {
  const rr = Math.min(w, 6), Q = (t, s) => pt(F(t, s));
  let d = `M${Q(rr, -w)}Q${Q(0, -w)} ${Q(0, -w + rr)}L${Q(0, w - rr)}Q${Q(0, w)} ${Q(rr, w)}`
    + `C${Q(len * 0.4, w + b * 0.8)} ${Q(len * 0.82, wB + b)} ${Q(len - 2.5, wB)}Q${Q(len, wB)} ${Q(len, wB - 2.5)}L${Q(len, -wB + 2.5)}Q${Q(len, -wB)} ${Q(len - 2.5, -wB)}`;
  d += sym ? `C${Q(len * 0.82, -wB - b)} ${Q(len * 0.4, -w - b * 0.8)} ${Q(rr, -w)}Z` : 'Z';
  return d;
}
// front-view frame: t down from the top of the shoulders, s to the right
const frontFrame = y0 => (t, s) => [s, y0 + t];
// a band across a garment (belt, rib, stripe) clipped to its outline
const band = (G, d, t0, t1, fill, o = {}) => clipTo(d, poly([G.F(t0, -40), G.F(t0, 40), G.F(t1, 40), G.F(t1, -40)].map(p => p.map(f2)), fill, { sw: o.sw ?? 0.8, op: o.op }));
const crossLine = (G, d, t, o = {}) => clipTo(d, line(...G.F(t, -40).map(f2), ...G.F(t, 40).map(f2), { sw: 0.8, op: 0.5, ...o }));
const dotAt = (p, r, c, o = {}) => circle(f2(p[0]), f2(p[1]), r, c, { sw: 0.6, ...o });
const lineAt = (a, b, o = {}) => line(f2(a[0]), f2(a[1]), f2(b[0]), f2(b[1]), o);
// a strip along the front edge (side view) between s = E(t) - a and E(t) + b
const edgeStrip = (G, E, t0, t1, a, b2, fill, o = {}) => {
  const ts = Array.from({ length: 9 }, (_, i) => t0 + (t1 - t0) * i / 8);
  return poly([...ts.map(t => G.F(t, E(t) - a)), ...ts.reverse().map(t => G.F(t, E(t) + b2))].map(p => p.map(f2)), fill, { sw: 0.9, ...o });
};

// ---- the side view (facing right) -------------------------------------------------
function sideFig(L, o, pose, ex, B) {
  const ps = geom(L, pose), { hip, sh, hd } = ps;
  const n1 = o.arm || (o.carry && ps.arm === 'back' ? 'down' : ps.arm), n2 = o.arm2 || ps.arm2;
  const a1 = ARM[n1] || ARM.down, a2 = ARM[n2] || ARM.down;
  const armPts = a => [add(sh, [0, 2]), add(sh, a[0]), add(sh, a[1])];
  const u = unit(sh, hip), nv = [u[1], -u[0]], T0 = sub(sh, mul(u, 3));
  const F = (t, s) => [T0[0] + u[0] * t + nv[0] * s, T0[1] + u[1] * t + nv[1] * s];
  const len = dist(sh, hip) + 8, hw = 7.8 * B.sh, hwB = 7.8 * B.hip, belly = 3.4 * B.belly;
  const G = { L, B, F, len, hw, hwB, belly, standing: STANDING.includes(pose), hip, sh, hd, ps, pose };
  G.E = edgeFn(len, hw, hwB, belly);
  let s = drawArm(G, armPts(a2), n2, false);
  if (L.acc.includes('backpack')) { const b = F(4, -hw); s += rect(f2(b[0] - 8.5), f2(b[1]), 9, 23, kc(L.cloth), { rx: 3 }); }
  s += legSide(G, [add(hip, [-1, 0]), ...ps.lb]) + legSide(G, [hip, ...ps.lf]);
  s += lowerSide(G) + topSide(G) + outerSide(G) + accSide(G);
  s += drawHead(L, hd[0], hd[1], 'side', ex);
  if (L.acc.includes('scarf')) s += capsule([F(-1.5, -hw + 2.5), F(-0.6, 1.5), F(0, G.E(0) + 0.8)], 4.4, kc(L.cloth)) + capsule([F(0.5, G.E(0.5) - 0.6), F(11, G.E(11) + 0.4)], 3.6, kc(L.cloth));
  const front = armPts(a1);
  if (o.carry) s += held(o.carry, front[2]);
  else if (n1 === 'phone') s += phoneAt(front[2]);
  s += drawArm(G, front, n1, true);
  return s;
}

function legSide(G, pts) {
  const { L, B } = G, bk = L.topKind === 'dress' ? 'bare' : L.botKind;
  const bare = ['bare', 'shorts', 'skirt', 'long-skirt'].includes(bk), bc = kc(L.bot);
  const W = 6.5 * B.limb * ({ cargo: 1.1, sweatpants: 1.12, leggings: 0.84, overalls: 1.04, jeans: 0.98 }[bk] || 1);
  let s = capsule(pts, bare ? 5.8 * B.limb : W, bare ? L.skin : bc);
  if (bk === 'shorts') s += capsule(along(pts, 0.36), 6.5 * B.limb + 0.8, bc);
  if (bk === 'jeans') s += path(polyD(along(pts, 0.9)), 'none', { stroke: kc(P.mustard), sw: 0.5, op: 0.8 }) + capsule(tail(pts, 0.07), W + 0.5, kc(mix(L.bot, '#ffffff', 0.25)));
  if (bk === 'sweatpants') s += capsule(tail(pts, 0.07), W - 0.3, kc(shadeOf(L.bot, 0.2)));
  if (bk === 'cargo') {
    const c = at(pts, 0.3), d = unit(pts[0], pts[1]), nn = [-d[1], d[0]];
    const q = (a, b) => add(c, add(mul(d, a), mul(nn, b)));
    s += poly([q(-2.6, -2.1), q(2.6, -2.1), q(2.6, 2.1), q(-2.6, 2.1)].map(p => p.map(f2)), kc(shadeOf(L.bot, 0.1)), { sw: 0.8 });
  }
  return s + shoeSide(L, pts, bare ? 5.8 * B.limb : W);
}
function shoeSide(L, pts, W) {
  const [x, y] = pts.at(-1), c = kc(L.shoe), sole = kc(P.white), e = (dx, dy, rx, ry, col = c) => ellipse(f2(x + dx), f2(y + dy), rx, ry, col, { sw: 1.2 });
  const shaft = (t, w) => capsule(tail(pts, t), w, c);
  switch (L.shoeKind) {
    case 'barefoot': return e(2, 1.8, 4.2, 1.9, L.skin);
    case 'sandals': return e(2, 1.6, 4.3, 1.9, L.skin) + rect(f2(x - 2.4), f2(y + 2.6), 9, 1.3, c, { rx: 0.6, sw: 0.9 }) + line(f2(x + 0.4), f2(y - 0.2), f2(x + 3.4), f2(y + 2.6), { stroke: c, sw: 1.3 }) + line(f2(x + 3.4), f2(y + 0.4), f2(x + 5.4), f2(y + 2.6), { stroke: c, sw: 1.1 });
    case 'heels': return path(`M${f2(x - 2.8)} ${f2(y - 0.6)}Q${f2(x + 2.5)} ${f2(y - 0.8)} ${f2(x + 7)} ${f2(y + 3.3)}L${f2(x + 1.6)} ${f2(y + 3.3)}Q${f2(x - 0.6)} ${f2(y + 1.6)} ${f2(x - 1.8)} ${f2(y + 1.6)}Z`, c, { sw: 1.1 }) + rect(f2(x - 2.8), f2(y + 0.8), 1.3, 2.9, c, { sw: 0.9 });
    case 'flats': return e(2.3, 2.2, 4.7, 1.8);
    case 'loafers': return e(2.2, 1.9, 4.8, 2.1) + line(f2(x + 2.4), f2(y + 0.3), f2(x + 4.6), f2(y + 0.9), { sw: 0.8 }) + rect(f2(x - 2.6), f2(y + 2.6), 2.6, 1.3, kc(shadeOf(L.shoe, 0.4)), { sw: 0.6 });
    case 'slippers': return e(2.2, 1.5, 5.3, 2.8) + path(`M${f2(x - 1.5)} ${f2(y + 0.3)}Q${f2(x + 2)} ${f2(y - 1.2)} ${f2(x + 5.5)} ${f2(y + 0.8)}`, 'none', { sw: 0.7, op: 0.5 });
    case 'high-tops': return shaft(0.16, W + 0.8) + e(2, 1.6, 4.8, 2.4) + line(f2(x - 2.2), f2(y + 3), f2(x + 6.2), f2(y + 3), { stroke: sole, sw: 1 }) + e(5.2, 1.6, 1.6, 1.3, sole);
    case 'boots': return shaft(0.42, W + 1) + e(2.2, 1.7, 4.9, 2.4) + rect(f2(x - 2.7), f2(y + 2.6), 2.6, 1.4, kc(shadeOf(L.shoe, 0.45)), { sw: 0.6 });
    case 'work-boots': return shaft(0.22, W + 1.6) + e(2.4, 1.5, 5.5, 2.9) + rect(f2(x - 3.1), f2(y + 3), 11, 1.3, kc(shadeOf(L.shoe, 0.5)), { sw: 0.6, rx: 0.5 })
      + circle(f2(x + 0.8), f2(y - 1.2), 0.45, INK, { sw: 0 }) + circle(f2(x + 1.4), f2(y - 3.2), 0.45, INK, { sw: 0 });
    case 'rain-boots': { const a = at(pts, 0.62), b = at(pts, 0.92); return shaft(0.5, W + 2) + e(2.2, 1.7, 5, 2.5) + line(f2(a[0] + 1.6), f2(a[1]), f2(b[0] + 1.6), f2(b[1]), { stroke: kc('#ffffff'), sw: 0.8, op: 0.45 }); }
    // thick rocker-soled running shoes
    case 'running': return path(`M${f2(x - 3)} ${f2(y + 2.2)}L${f2(x + 6.8)} ${f2(y + 2.2)}Q${f2(x + 8)} ${f2(y + 3.6)} ${f2(x + 6.4)} ${f2(y + 4.6)}L${f2(x - 2.6)} ${f2(y + 4.6)}Q${f2(x - 4)} ${f2(y + 3.4)} ${f2(x - 3)} ${f2(y + 2.2)}Z`, kc('#eceae4'), { sw: 1 })
      + e(1.8, 0.8, 4.6, 2.2) + line(f2(x + 0.5), f2(y - 0.6), f2(x + 3.2), f2(y + 0.4), { stroke: kc(shadeOf(L.shoe, 0.35)), sw: 0.6 });
    default: return e(2, 1.6, 4.6, 2.3) + (L.shoe !== P.white && !MONO ? line(f2(x - 1.8), f2(y + 2.9), f2(x + 5.8), f2(y + 2.9), { stroke: sole, sw: 0.8 }) : '');
  }
}
// skirts, dress skirts, and long hems over the thighs of a seated figure
function lowerSide(G) {
  const { L, ps, hip, B, standing } = G;
  let s = '';
  const dress = L.topKind === 'dress', kind = dress ? 'skirt' : ['skirt', 'long-skirt'].includes(L.botKind) ? L.botKind : null;
  if (kind) {
    const long = kind === 'long-skirt', col = dress ? (L.pattern === 'colorblock' && !MONO ? accent(L) : kc(L.top)) : kc(L.bot);
    if (standing) {
      const W0 = add(hip, [0, -4]), hem = long ? add(lerp(ps.lf[1], ps.lb[1], 0.5), [0, -4]) : add(lerp(ps.lf[0], ps.lb[0], 0.5), [0, 2]);
      const spread = Math.abs(long ? ps.lf[1][0] - ps.lb[1][0] : ps.lf[0][0] - ps.lb[0][0]) / 2;
      const hwT = 8 * B.hip, hwH = Math.max(long ? 12.5 : 10.5, spread + 6) * Math.max(1, B.hip);
      const d = `M${pt([W0[0] - hwT, W0[1]])}L${pt([W0[0] + hwT, W0[1]])}L${pt([hem[0] + hwH, hem[1]])}Q${pt([hem[0], hem[1] + 2])} ${pt([hem[0] - hwH, hem[1]])}Z`;
      s += path(d, col);
      if (dress) s += overlay(L, [d], [W0[0] - hwH - 2, W0[1], W0[0] + hwH + 2, hem[1] + 2]) + (L.pattern !== 'solid' && !MONO ? path(d, 'none') : '');
    } else {
      const pts = long ? [add(hip, [-2, -3]), ps.lf[0], lerp(ps.lf[0], ps.lf[1], 0.82)] : [add(hip, [-2, -3]), lerp(hip, ps.lf[0], 1.1)];
      const w = 13.5 * B.hip;
      s += capsule(pts, w, col);
      if (dress) s += overlay(L, stadia(pts, w), bbox(pts, w));
    }
  }
  if (!standing) {
    const flap = (ext, col) => (ext >= 8 ? capsule([add(hip, [-2, 0]), lerp(hip, ps.lf[0], Math.min(1.05, ext / 24))], 13 * B.hip + 1, col) : '');
    s += flap(TOP_EXT[L.topKind] || 0, kc(L.top)) + flap(L.outer === 'apron' ? 10 : OUTER_EXT[L.outer] || 0, kc(L.outerC));
  }
  return s;
}
function topSide(G) {
  const { L, F, len, hw, hwB, belly, standing, E } = G, k = L.topKind, col = kc(L.top);
  const ext = standing ? TOP_EXT[k] || 0 : 0, flare = k === 'tunic' || k === 'kurta' ? 1.6 : k === 'blouse' ? 0.6 : 0;
  const tl = len + ext, d = torsoD(F, tl, hw, hwB + flare + ext * 0.05, belly);
  let s = path(d, col);
  if (L.pattern !== 'solid' && !MONO) s += overlay(L, [d], bbox([F(-1, -hw - 4), F(tl + 1, hw + belly + 4), F(-1, hw + belly + 4), F(tl + 1, -hw - 4)], 0)) + path(d, 'none');
  const ac = accent(L), lt = kc(mix(L.top, '#ffffff', 0.5));
  const crew = (o = {}) => path(`M${pt(F(1, 1))}Q${pt(F(4.2, 3.2))} ${pt(F(1.6, hw - 1.4))}`, 'none', { sw: 0.9, op: 0.6, ...o });
  const buttons = (t0, t1, step = 5, r = 0.45) => { let b = ''; for (let t = t0; t < t1; t += step) b += dotAt(F(t, E(t) - 1.7), r, INK, { sw: 0, op: 0.75 }); return b; };
  const collar = (c = col) => poly([F(-0.2, 0), F(4, 2.6), F(0.8, 4.4)].map(p => p.map(f2)), c, { sw: 0.9 });
  switch (k) {
    case 'tee': case 'longsleeve': s += crew(); break;
    case 'jersey': s += crew({ stroke: ac, sw: 1.4, op: 1 }) + text(...F(len * 0.42, 0.6).map(f2), String(2 + hash(L.top + L.cloth) % 97), { size: 6.5, fill: ac, weight: 700 }); break;
    case 'sweatshirt': s += crew() + crossLine(G, d, tl - 3) + poly([F(7, E(7) - 6.5), F(7, E(7) - 1.8), F(11.5, E(11.5) - 1.8), F(11.5, E(11.5) - 6.5)].map(p => p.map(f2)), ac, { sw: 0.7 }); break;
    case 'sweater': s += crew() + crossLine(G, d, tl - 3) + path(`M${pt(F(5, hw * 0.3))}Q${pt(F(8, hw * 0.3 + 1.2))} ${pt(F(11, hw * 0.3))}Q${pt(F(14, hw * 0.3 - 1.2))} ${pt(F(17, hw * 0.3))}`, 'none', { sw: 0.7, op: 0.35 }); break;
    case 'tank': s += path(`M${pt(F(0.6, -0.5))}Q${pt(F(6.5, 2))} ${pt(F(1.2, E(1.2) - 0.6))}Z`, L.skin, { sw: 1 }); break;
    case 'dress': s += path(`M${pt(F(0.6, 0))}Q${pt(F(5, 2))} ${pt(F(1.2, E(1.2) - 0.8))}Z`, L.skin, { sw: 1 }); break;
    case 'polo': s += poly([F(0.2, -0.5), F(3.6, 2), F(1, 3.8)].map(p => p.map(f2)), kc(shadeOf(L.top, 0.12)), { sw: 0.9 }) + dotAt(F(5.5, E(5.5) - 1.8), 0.5, lt) + dotAt(F(8.5, E(8.5) - 1.8), 0.5, lt); break;
    case 'buttonup': s += collar() + buttons(6, tl - 3); break;
    case 'uniform':
      s += collar() + buttons(6, len - 8) + dotAt(F(7, E(7) - 4.4), 1.6, kc(P.mustard), { sw: 0.8 })
        + poly([F(0.6, -3), F(0.6, 1.5), F(2.4, 1.5), F(2.4, -3)].map(p => p.map(f2)), kc(shadeOf(L.top, 0.3)), { sw: 0.7 })
        + band(G, d, len - 7.5, len - 5, kc('#2b2724')) + dotAt(F(len - 6.25, E(len - 6.25) - 1), 0.9, kc(SILVER));
      break;
    case 'blouse': s += ellipse(...F(2, 2.4).map(f2), 3, 1.8, kc(P.white), { sw: 0.8 }) + buttons(7, tl - 4, 6, 0.4); break;
    case 'turtleneck': s += capsule([F(0.6, 1.2), F(-3.6, 1.5)], 6.2, col) + lineAt(F(-1.6, -1.6), F(-1.6, 4.2), { sw: 0.6, op: 0.5 }); break;
    case 'hoodie':
      s += ellipse(...F(1.5, -hw + 2.4).map(f2), 4.6, 3.8, col, { sw: 1.2 }) + path(`M${pt(F(0, -hw + 1))}Q${pt(F(3.5, -hw + 2))} ${pt(F(2.2, -hw + 5.5))}`, 'none', { sw: 0.7, op: 0.5 })
        + lineAt(F(1.6, E(1.6) - 2.2), F(8, E(8) - 1.6), { stroke: kc(P.white), sw: 0.7 }) + lineAt(F(tl - 12, E(tl - 12) - 0.2), F(tl - 5, E(tl - 5) - 4.5), { sw: 0.8, op: 0.6 });
      break;
    case 'blazer':
      s += poly([F(0.4, hw - 4.6), F(11, E(11) - 0.3), F(0.4, hw)].map(p => p.map(f2)), kc(P.white), { sw: 0.8 })
        + path(`M${pt(F(0.4, hw - 4.8))}L${pt(F(5, E(5) - 2.8))}L${pt(F(11, E(11) - 0.4))}`, 'none', { sw: 1 })
        + dotAt(F(14, E(14) - 1.8), 0.6, INK, { sw: 0 }) + dotAt(F(19, E(19) - 1.8), 0.6, INK, { sw: 0 }) + lineAt(F(tl - 8, E(tl - 8) - 6), F(tl - 8, E(tl - 8) - 1.5), { sw: 0.8 });
      break;
    case 'tunic': s += lineAt(F(1, E(1) - 1.5), F(7, E(7) - 1.2), { sw: 0.8 }) + band(G, d, tl - 3, tl - 1.4, ac, { sw: 0 }); break;
    case 'kurta': s += capsule([F(0.3, 0.6), F(-1.8, 0.9)], 5.2, kc(shadeOf(L.top, 0.1))) + [4, 7, 10].map(t => dotAt(F(t, E(t) - 1.6), 0.45, lt)).join('') + lineAt(F(tl - 7, E(tl - 7) - 0.2), F(tl, E(tl))); break;
  }
  if (L.botKind === 'overalls' && k !== 'dress') {
    const bc = kc(L.bot);
    s += clipTo(d, edgeStrip(G, E, 8, len, 6, 1, bc)) + capsule([F(8.5, E(8.5) - 4.5), F(0.5, 0), F(3, -hw + 1)], 1.8, bc) + dotAt(F(9.5, E(9.5) - 2.5), 0.7, kc(GOLD));
  }
  return s;
}
function outerSide(G) {
  const { L, F, len, hw, hwB, belly, standing, E: E0 } = G, k = L.outer;
  if (k === 'none') return '';
  const c = kc(L.outerC);
  if (k === 'apron') {
    const t1 = standing ? len + 13 : len - 1, Ea = t => (t > len - 3 ? E0(len - 3) : E0(t));
    return edgeStrip(G, Ea, 4, t1, 6, 0.8, c, { sw: 1.1 }) + lineAt(F(4, Ea(4) - 5), F(-0.5, -1), { sw: 1 })
      + lineAt(F(len - 7, Ea(len - 7) - 5), F(len - 7, -hwB), { sw: 1.1 }) + lineAt(F(len + 2, Ea(len) - 4.5), F(len + 2, Ea(len)), { sw: 0.7, op: 0.6 });
  }
  if (k === 'hi-vis') {
    const d = torsoD(F, len - 1, hw + 0.7, hwB + 0.7, belly), ref = kc('#e3e6e4');
    return path(d, c) + band(G, d, len * 0.46, len * 0.46 + 2.3, ref, { sw: 0.6 }) + band(G, d, len * 0.72, len * 0.72 + 2.3, ref, { sw: 0.6 })
      + clipTo(d, poly([F(-1, -1.2), F(-1, 1.1), F(len * 0.46, 1.1), F(len * 0.46, -1.2)].map(p => p.map(f2)), ref, { sw: 0.6 }));
  }
  const ext = standing ? OUTER_EXT[k] : 0, puff = k === 'puffer';
  const w = hw + (puff ? 2.2 : 1), wB = hwB + (puff ? 2 : 1) + Math.max(0, ext) * 0.07, tl = len + ext + (puff ? 1 : 0);
  const d = torsoD(F, tl, w, wB, belly), E = edgeFn(tl, w, wB, belly);
  let s = '';
  if (k === 'parka') for (const p of arcPts(G.hd[0] - 1, G.hd[1] + 1.5, 10, 95, 205, 6)) s += circle(f2(p[0]), f2(p[1]), 2.5, kc('#d8d0c0'), { sw: 1 });
  s += path(d, c);
  const lapel = (to = 9) => path(`M${pt(F(0.6, w - 5))}L${pt(F(to, E(to) - 0.4))}`, 'none', { sw: 1 });
  const btns = (ts, off, r = 0.7) => ts.filter(t => t < tl - 3).map(t => dotAt(F(t, E(t) - off), r, kc(shadeOf(L.outerC, 0.45)))).join('');
  const hood = () => ellipse(...F(1.5, -w + 2.4).map(f2), 4.8, 3.8, c, { sw: 1.2 }) + path(`M${pt(F(0, -w + 1))}Q${pt(F(3.5, -w + 2))} ${pt(F(2.2, -w + 5.5))}`, 'none', { sw: 0.7, op: 0.5 });
  const strip = (fill, a = 2.6) => clipTo(d, edgeStrip(G, E, 0.5, tl, a, 2, fill));
  switch (k) {
    case 'coat': s += lapel() + btns([12, 18, 24, 30], 2) + lineAt(F(len - 2, E(len - 2) - 6.5), F(len - 2, E(len - 2) - 2), { sw: 0.8 }); break;
    case 'puffer':
      for (let t = 6; t < tl - 1; t += 5.5) s += crossLine(G, d, t, { op: 0.55 });
      s += capsule([F(0.8, 0.5), F(-2.4, 1)], 6.4, c) + path(polyD([1, tl * 0.5, tl - 1].map(t => F(t, E(t) - 1))), 'none', { sw: 0.7, op: 0.5 });
      break;
    case 'trench':
      s += path(`M${pt(F(0.4, w - 6))}L${pt(F(10, E(10) - 0.4))}`, 'none', { sw: 1 }) + btns([11, 16], 1.8) + btns([11, 16], 4.6)
        + band(G, d, len - 7, len - 4.4, kc(shadeOf(L.outerC, 0.12))) + rect(...F(len - 7.2, E(len - 7) - 3).map(f2), 2.4, 3, kc(SILVER), { sw: 0.6 });
      break;
    case 'raincoat': s += hood() + btns([8, 14, 20, 26], 1.6, 0.55) + lineAt(F(len - 1, E(len - 1) - 7), F(len - 1, E(len - 1) - 2), { sw: 0.9 }); break;
    case 'peacoat': s += poly([F(-0.6, -1), F(5.5, 3), F(0.8, w)].map(p => p.map(f2)), kc(shadeOf(L.outerC, 0.08)), { sw: 0.9 }) + btns([9, 15, 21], 1.8, 0.9) + btns([9, 15, 21], 5, 0.9); break;
    case 'denim-jacket':
      s += poly([F(6, E(6) - 6.5), F(6, E(6) - 1.5), F(8.8, E(8.8) - 1.8), F(8.8, E(8.8) - 6.2)].map(p => p.map(f2)), c, { sw: 0.8 })
        + path(polyD([2, tl * 0.5, tl - 3].map(t => F(t, E(t) - 4))), 'none', { sw: 0.6, op: 0.4 }) + band(G, d, tl - 3, tl + 1, c) + btns([5, 11, 17, 23], 1.5, 0.55);
      break;
    case 'leather-jacket':
      s += path(`M${pt(F(0.4, w - 6))}L${pt(F(7, E(7) - 1))}`, 'none', { sw: 1 }) + path(polyD([1, tl * 0.5, tl - 1].map(t => F(t, E(t) - 1.6))), 'none', { stroke: kc(SILVER), sw: 0.7 }) + band(G, d, tl - 3, tl + 1, c);
      break;
    case 'band-jacket':
      // a short stand collar, the zip, and the blazer showing at the neck
      s += poly([F(0.2, w - 1.2), F(5, E(5) - 0.6), F(0.2, w - 4.2)].map(p => p.map(f2)), kc(L.top), { sw: 0.8 })
        + path(polyD([1, tl * 0.5, tl - 1].map(t => F(t, E(t) - 1.4))), 'none', { stroke: kc(SILVER), sw: 0.7 })
        + capsule([F(-1.2, -w + 3), F(-1.6, w - 2.6)], 2.6, c) + band(G, d, tl - 3, tl + 1, c);
      break;
    case 'cardigan': s += strip(kc(L.top)) + btns([6, 11, 16, 21, 26], 3.2, 0.55) + crossLine(G, d, tl - 2.5); break;
    case 'fleece': s += capsule([F(0.8, 0.5), F(-2.6, 1)], 6, c) + path(polyD([0, tl * 0.5, tl - 1].map(t => F(t, E(t) - 1))), 'none', { stroke: kc(SILVER), sw: 0.6 }); break;
    case 'parka': s += path(polyD([0, tl * 0.5, tl - 1].map(t => F(t, E(t) - 1))), 'none', { sw: 0.7, op: 0.5 }) + [len - 4, tl - 7].map(t => lineAt(F(t, E(t) - 6.5), F(t, E(t) - 2), { sw: 0.9 })).join(''); break;
    case 'lab-coat': s += strip(kc(L.top), 2.2) + lapel(8) + rect(...F(6, E(6) - 6).map(f2), 3.6, 3, c, { sw: 0.7 }) + lineAt(F(5, E(5) - 4.8), F(7.5, E(7.5) - 4.8), { stroke: kc(P.blue), sw: 0.9 }); break;
    case 'robe':
      s += poly([F(0.2, w - 6), F(12, E(12) - 0.3), F(0.2, w)].map(p => p.map(f2)), kc(L.top), { sw: 0.9 })
        + band(G, d, len - 5, len - 2.6, kc(shadeOf(L.outerC, 0.2))) + capsule([F(len - 3.6, E(len - 3.6) - 0.5), F(len + 5, E(len) + 0.2)], 1.6, kc(shadeOf(L.outerC, 0.2)));
      break;
  }
  return s;
}
function accSide(G) {
  const { L, F, len, hw, E } = G, a = L.acc, cl = kc(L.cloth);
  let s = '';
  if (a.includes('tie')) s += poly([F(1, E(1) - 1.6), F(1, E(1) + 0.4), F(16, E(16) + 0.6), F(17.5, E(17.5) - 0.6), F(16, E(16) - 1.6)].map(p => p.map(f2)), cl, { sw: 0.8 });
  if (a.includes('bowtie')) s += ellipse(...F(1.6, E(1.6) - 0.2).map(f2), 1.3, 1.9, cl, { sw: 0.8 });
  if (a.includes('necklace')) s += path(`M${pt(F(0.5, 0))}Q${pt(F(4.6, 2))} ${pt(F(2.4, E(2.4) - 1.2))}`, 'none', { stroke: kc(GOLD), sw: 0.6 }) + dotAt(F(2.6, E(2.6) - 1.1), 0.6, kc(GOLD), { sw: 0 });
  if (a.includes('chain')) s += path(`M${pt(F(0.3, -0.5))}Q${pt(F(6, 2))} ${pt(F(3, E(3) - 1))}`, 'none', { stroke: kc(GOLD), sw: 1.3 });
  if (a.includes('lanyard')) s += lineAt(F(0.4, -0.5), F(11, E(11) - 1.4), { stroke: cl, sw: 0.8 }) + rect(...F(11, E(11) - 3).map(f2), 2.6, 3.6, kc(P.white), { sw: 0.8, rx: 0.4 });
  if (a.includes('pin')) s += dotAt(F(8, E(8) - 3), 0.9, kc(P.red));
  if (a.includes('backpack')) s += capsule([F(0.5, -2), F(1.5, 2.4), F(12, 2.8)], 1.6, kc(shadeOf(L.cloth, 0.2)));
  if (a.includes('crossbody')) { const b = F(len - 1, E(len - 1) + 1.5); s += lineAt(F(0.5, -2), b, { stroke: kc(shadeOf(L.cloth, 0.25)), sw: 1.3 }) + rect(f2(b[0] - 2.5), f2(b[1] - 2), 5, 5, cl, { rx: 1, sw: 1 }); }
  if (a.includes('sling')) {
    // a sling satchel: strap from the far shoulder across the chest, the bag riding high on the back
    const neon = kc('#c6f23a'), pink = kc('#ff4fa3'), body = cl;
    s += lineAt(F(0.2, E(0.2) - 1), F(len - 4, -hw + 1), { stroke: kc(shadeOf(L.cloth, 0.3)), sw: 1.6 });
    const b0 = F(2, -hw - 5.5), b1 = F(15, -hw - 5);
    s += capsule([b0, b1], 8.5, body) + lineAt(F(3, -hw - 8.2), F(14, -hw - 7.8), { stroke: neon, sw: 1 })
      + lineAt(F(6, -hw - 2.6), F(12, -hw - 2.4), { stroke: kc(shadeOf(L.cloth, 0.45)), sw: 0.6 }) + dotAt(F(4.5, -hw - 8), 0.9, pink, { sw: 0.5 });
  }
  if (a.includes('tote')) { const b = F(len + 2, -1); s += lineAt(F(0.5, 1), [b[0] + 2, b[1] - 9], { stroke: kc(shadeOf(L.cloth, 0.25)), sw: 1 }) + rect(f2(b[0] - 2), f2(b[1] - 9), 8, 9, cl, { rx: 1, sw: 1.1 }); }
  return s;
}

// ---- the front and back views --------------------------------------------
function frontLegs(pose, B) {
  const h = B.hip, x = 4.6 * h;
  switch (pose) {
    case 'sit': return [-1, 1].map(k => ({ pts: [[k * 5 * h, -32], [k * 6.5 * h, -28], [k * 6.5 * h, -3]] }));
    case 'crouch': return [-1, 1].map(k => ({ pts: [[k * 5 * h, -26], [k * 11 * h, -17], [k * 6.5 * h, -3]] }));
    case 'kneel': return [{ pts: [[-5 * h, -30], [-5.5 * h, -5]], shoe: false }, { pts: [[5 * h, -30], [6.5 * h, -27], [6.5 * h, -3]] }];
    case 'sitfloor': return [-1, 1].map(k => ({ pts: [[k * 5 * h, -9], [k * 14 * h, -7], [-k * 3, -3]] }));
    case 'run': return [{ pts: [[-x, -46], [-5 * h, -3]] }, { pts: [[x, -46], [6 * h, -30], [5.5 * h, -15]] }];
    case 'walk': return [-1, 1].map(k => ({ pts: [[k * x, -46], [k * 6 * h, -3]] }));
    default: return [-1, 1].map(k => ({ pts: [[k * x, -46], [k * 4.8 * h, -3]] }));
  }
}
function frontFig(L, o, isBack, pose, ex, B) {
  const dy = FRONT_DY[pose] ?? 0, yT = -80 + dy, yB = pose === 'bend' ? -45 : -45 + dy;
  const hw = 9.5 * B.sh, hwB = 9.5 * B.hip, belly = 2.6 * B.belly, Ax = hw + 1.5;
  const G = { L, B, yT, yB, hw, hwB, belly, pose, isBack, F: frontFrame(yT), straight: STANDING.includes(pose) || pose === 'bend' };
  let s = '';
  for (const lg of frontLegs(pose, B)) s += legFront(G, lg);
  s += lowerFront(G);
  const defArm = { reach: ['up', 'down'], sitfloor: ['lap', 'lap'], kneel: ['down', 'down'] }[pose];
  const m1 = o.arm || (defArm && defArm[0]), m2 = o.arm2 || (defArm && defArm[1]);
  const armOf = (m, k) => {
    const [e, h] = FARM[m] || FARM.down, S = [k * Ax, -75 + dy];
    return [S, [S[0] + k * e[0], S[1] + e[1]], [S[0] + k * h[0], S[1] + h[1]]];
  };
  const arms = [armOf(m2, -1), armOf(m1, 1)], names = [m2, m1];
  const HIDE = ['fwd', 'lap', 'hold', 'hug', 'crossed', 'push', 'mouth', 'out'];
  const behind = names.map(m => isBack && HIDE.includes(m));
  const drawA = i => drawArm(G, arms[i], names[i], i === 1);
  for (const i of [0, 1]) if (behind[i]) s += drawA(i);
  s += topFront(G) + outerFront(G) + accFront(G);
  if (L.acc.includes('backpack')) s += isBack ? rect(-8, -78 + dy, 16, 23, kc(L.cloth), { rx: 4 }) : line(-6, -79 + dy, -6, -62 + dy, { sw: 2.2, stroke: kc(L.cloth) }) + line(6, -79 + dy, 6, -62 + dy, { sw: 2.2, stroke: kc(L.cloth) });
  s += drawHead(L, 0, -90 + dy, isBack ? 'back' : 'front', ex);
  if (L.acc.includes('scarf')) s += capsule([[-6.5, yT - 0.8], [6.5, yT - 0.8]], 4.6, kc(L.cloth)) + (isBack ? '' : capsule([[4, yT], [5, yT + 15]], 4, kc(L.cloth)));
  if (o.carry) s += held(o.carry, arms[1][2]);
  else if (m1 === 'phone') s += phoneAt(arms[1][2]);
  for (const i of [0, 1]) if (!behind[i]) s += drawA(i);
  return s;
}
function legFront(G, { pts, shoe = true }) {
  const { L, B } = G, bk = L.topKind === 'dress' ? 'bare' : L.botKind, bc = kc(L.bot);
  const bare = ['bare', 'shorts', 'skirt', 'long-skirt'].includes(bk);
  const W = 7 * B.limb * ({ cargo: 1.1, sweatpants: 1.12, leggings: 0.82, overalls: 1.04 }[bk] || 1), Wl = bare ? 6 * B.limb : W;
  let s = capsule(pts, Wl, bare ? L.skin : bc);
  const k = Math.sign(pts[0][0]) || 1;
  if (bk === 'shorts') s += capsule(along(pts, 0.3), 7 * B.limb + 0.8, bc);
  if (bk === 'jeans') s += path(polyD(along(pts, 0.9).map(p => [p[0] + k * W * 0.28, p[1]])), 'none', { stroke: kc(P.mustard), sw: 0.5, op: 0.8 }) + capsule(tail(pts, 0.07), W + 0.5, kc(mix(L.bot, '#ffffff', 0.25)));
  if (bk === 'sweatpants') s += capsule(tail(pts, 0.07), W - 0.3, kc(shadeOf(L.bot, 0.2)));
  if (bk === 'cargo') { const c = at(pts, 0.3); s += rect(f2(c[0] + k * 1.2 - 2), f2(c[1] - 2.4), 4, 4.8, kc(shadeOf(L.bot, 0.1)), { sw: 0.8 }); }
  return s + (shoe ? shoeFront(L, pts, Wl) : '');
}
function shoeFront(L, pts, W) {
  const [x, y] = pts.at(-1), c = kc(L.shoe), e = (rx, ry, col = c, dy = 1.6) => ellipse(f2(x), f2(y + dy), rx, ry, col, { sw: 1.2 });
  const shaft = (t, w) => capsule(tail(pts, t), w, c), sole = kc(P.white);
  switch (L.shoeKind) {
    case 'barefoot': return e(3.2, 2.2, L.skin, 1.7);
    case 'sandals': return e(3.2, 2.2, L.skin, 1.7) + line(f2(x - 2.6), f2(y + 1), f2(x + 2.6), f2(y + 1), { stroke: c, sw: 1.3 }) + rect(f2(x - 3.4), f2(y + 3), 6.8, 1, c, { sw: 0.7 });
    case 'heels': return e(2.7, 2.1) + ellipse(f2(x), f2(y + 0.6), 1.8, 1.2, L.skin, { sw: 0.8 });
    case 'flats': return e(3.4, 2, c, 2);
    case 'loafers': return e(3.6, 2.4) + line(f2(x - 2), f2(y + 1.2), f2(x + 2), f2(y + 1.2), { sw: 0.7 });
    case 'slippers': return e(4.4, 3);
    case 'high-tops': return shaft(0.18, W + 0.8) + e(3.8, 2.7) + line(f2(x - 3.2), f2(y + 3.4), f2(x + 3.2), f2(y + 3.4), { stroke: sole, sw: 0.9 });
    case 'boots': return shaft(0.42, W + 1) + e(3.9, 2.7);
    case 'work-boots': return shaft(0.24, W + 1.6) + e(4.5, 3) + rect(f2(x - 4.3), f2(y + 3.4), 8.6, 1.2, kc(shadeOf(L.shoe, 0.5)), { sw: 0.6, rx: 0.4 });
    case 'rain-boots': return shaft(0.5, W + 2) + e(4.2, 2.8);
    case 'running': return rect(f2(x - 3.9), f2(y + 2.2), 7.8, 2.6, kc('#eceae4'), { rx: 1.2, sw: 1 }) + e(3.4, 2.3, c, 1.2);
    default: return e(3.6, 2.6) + (L.shoe !== P.white && !MONO ? line(f2(x - 2.8), f2(y + 3.2), f2(x + 2.8), f2(y + 3.2), { stroke: sole, sw: 0.8 }) : '');
  }
}
function lowerFront(G) {
  const { L, B, pose, straight } = G;
  const dress = L.topKind === 'dress', kind = dress ? 'skirt' : ['skirt', 'long-skirt'].includes(L.botKind) ? L.botKind : null;
  if (!kind) return '';
  const long = kind === 'long-skirt', col = dress ? (L.pattern === 'colorblock' && !MONO ? accent(L) : kc(L.top)) : kc(L.bot);
  let d, bb;
  if (straight) {
    const hwT = 9 * B.hip, hem = long ? -6 : -26, hwH = (long ? 13 : 11.5) * B.hip + (pose === 'walk' || pose === 'run' ? 1.5 : 0);
    d = `M${f2(-hwT)} -52L${f2(hwT)} -52L${f2(hwH)} ${hem}Q0 ${hem + 1.6} ${f2(-hwH)} ${hem}Z`;
    bb = [-hwH - 2, -53, hwH + 2, hem + 2];
  } else {
    let [y0, y1, w] = { sit: [-37, -24, 11], crouch: [-31, -15, 13], kneel: [-34, -22, 11], sitfloor: [-13, -3, 15] }[pose] || [-37, -24, 11];
    if (long) y1 = pose === 'sitfloor' ? -1 : Math.min(-5, y1 + 16);
    w *= B.hip;
    d = `M${f2(-w + 2)} ${y0}L${f2(w - 2)} ${y0}L${f2(w)} ${y1}Q0 ${y1 + 1.6} ${f2(-w)} ${y1}Z`;
    bb = [-w - 2, y0 - 1, w + 2, y1 + 2];
  }
  return path(d, col) + (dress && L.pattern !== 'solid' && !MONO ? overlay(L, [d], bb) + path(d, 'none') : '');
}
const frontCollar = (yT, c, big = 1) => [-1, 1].map(q => poly([[f2(q * 4.6 * big), yT - 0.4], [q * 0.4, yT + 0.8], [f2(q * 2.6 * big), f2(yT + 4.6 * big)]], c, { sw: 0.9 })).join('');
function topFront(G) {
  const { L, yT, yB, hw, hwB, belly, isBack, straight } = G, k = L.topKind, col = kc(L.top);
  const ext = straight ? TOP_EXT[k] || 0 : 0, flare = k === 'tunic' || k === 'kurta' ? 1.8 : k === 'blouse' ? 0.6 : 0;
  const yb = yB + ext, d = torsoD(G.F, yb - yT, hw, hwB + flare + ext * 0.06, belly, true);
  const ac = accent(L), lt = kc(mix(L.top, '#ffffff', 0.5));
  let s = '';
  if (k === 'hoodie' && !isBack) s += path(`M-7.5 ${yT + 1.5}Q-7 ${yT - 3.5} 0 ${yT - 3.2}Q7 ${yT - 3.5} 7.5 ${yT + 1.5}Q0 ${yT + 5} -7.5 ${yT + 1.5}Z`, col);
  s += path(d, col);
  if (L.pattern !== 'solid' && !MONO) s += overlay(L, [d], [-hw - belly - 2, yT - 1, hw + belly + 2, yb + 1]) + path(d, 'none');
  const crew = (o = {}) => path(`M-3.6 ${yT + 0.4}Q0 ${yT + 4} 3.6 ${yT + 0.4}`, 'none', { sw: 0.9, op: 0.6, ...o });
  const hem = () => clipTo(d, line(-20, yb - 3, 20, yb - 3, { sw: 0.8, op: 0.5 }));
  const buttons = (y0, y1, step = 5, r = 0.5) => { let b = ''; for (let y = y0; y < y1; y += step) b += circle(0, f2(y), r, INK, { sw: 0, op: 0.75 }); return b; };
  const collar = (c = col, big = 1) => frontCollar(yT, c, big);
  if (isBack) {
    if (k === 'hoodie') s += path(`M-6 ${yT + 0.5}Q-6.5 ${yT + 12} 0 ${yT + 13}Q6.5 ${yT + 12} 6 ${yT + 0.5}Z`, col) + path(`M-3.5 ${yT + 1}Q0 ${yT + 9} 3.5 ${yT + 1}`, 'none', { sw: 0.7, op: 0.5 });
    if (k === 'jersey') s += text(0, yT + 21, String(2 + hash(L.top + L.cloth) % 97), { size: 12, fill: ac, weight: 700 });
    if (k === 'turtleneck') s += rect(-3.8, yT - 4.6, 7.6, 6, col, { rx: 2 });
    if (k === 'uniform') s += clipTo(d, rect(-20, yB - 5, 40, 2.6, kc('#2b2724'), { sw: 0.8 }));
  } else switch (k) {
    case 'tee': case 'longsleeve': s += crew(); break;
    case 'jersey': s += path(`M-3.6 ${yT}L0 ${yT + 4.5}L3.6 ${yT}`, 'none', { stroke: ac, sw: 1.4 }) + text(0, yT + 19, String(2 + hash(L.top + L.cloth) % 97), { size: 9.5, fill: ac, weight: 700 }); break;
    case 'sweatshirt': s += crew() + hem() + rect(-3.6, yT + 8, 7.2, 5, ac, { rx: 1, sw: 0.8 }); break;
    case 'sweater': s += crew() + path(`M-3.6 ${yT + 1.6}Q0 ${yT + 5.2} 3.6 ${yT + 1.6}`, 'none', { sw: 0.6, op: 0.4 }) + hem()
      + [-4, 4].map(x => path(`M${x} ${yT + 7}Q${x + 1.2} ${yT + 10} ${x} ${yT + 13}Q${x - 1.2} ${yT + 16} ${x} ${yT + 19}Q${x + 1.2} ${yT + 22} ${x} ${yT + 25}`, 'none', { sw: 0.6, op: 0.35 })).join(''); break;
    case 'tank': s += path(`M-5 ${yT}Q0 ${yT + 8} 5 ${yT}Z`, L.skin, { sw: 1.1 }); break;
    case 'dress': s += path(`M-4 ${yT}Q0 ${yT + 5.5} 4 ${yT}Z`, L.skin, { sw: 1 }); break;
    case 'polo': s += collar(kc(shadeOf(L.top, 0.12)), 0.85) + line(0, yT + 1, 0, yT + 8, { sw: 0.7 }) + circle(0, yT + 4, 0.5, lt, { sw: 0.5 }) + circle(0, yT + 7, 0.5, lt, { sw: 0.5 }); break;
    case 'buttonup': s += collar() + line(0, yT + 1, 0, yb - 1, { sw: 0.6, op: 0.5 }) + buttons(yT + 5, yb - 2); break;
    case 'uniform':
      s += collar() + line(0, yT + 1, 0, yB - 5, { sw: 0.6, op: 0.5 }) + buttons(yT + 5, yB - 6) + circle(-4.6, yT + 8, 1.7, kc(P.mustard), { sw: 0.8 })
        + [-1, 1].map(q => rect(q < 0 ? -hw + 0.6 : hw - 5.1, yT + 0.4, 4.5, 1.8, kc(shadeOf(L.top, 0.3)), { sw: 0.7 })).join('')
        + clipTo(d, rect(-20, yB - 5, 40, 2.6, kc('#2b2724'), { sw: 0.8 })) + rect(-1.3, yB - 5.2, 2.6, 3, kc(SILVER), { sw: 0.6 });
      break;
    case 'blouse': s += [-1, 1].map(q => ellipse(q * 2.5, yT + 1.4, 2.7, 1.8, kc(P.white), { sw: 0.8 })).join('') + buttons(yT + 6, yb - 3, 6, 0.4); break;
    case 'turtleneck': s += rect(-3.8, yT - 4.6, 7.6, 6, col, { rx: 2 }) + line(-3.6, yT - 1.6, 3.6, yT - 1.6, { sw: 0.6, op: 0.5 }); break;
    case 'hoodie':
      s += line(-2, yT + 2.5, -2.4, yT + 11, { stroke: kc(P.white), sw: 0.8 }) + line(2, yT + 2.5, 2.4, yT + 11, { stroke: kc(P.white), sw: 0.8 })
        + path(`M-6.5 ${yb - 4}L-5 ${yb - 11}L5 ${yb - 11}L6.5 ${yb - 4}`, 'none', { sw: 0.9, op: 0.7 });
      break;
    case 'blazer':
      s += poly([[-4.4, yT], [0, yT + 12], [4.4, yT]], kc(P.white), { sw: 0.8 }) + [-1, 1].map(q => poly([[q * 4.4, yT], [q * 1, yT + 11], [q * 5.8, yT + 6.5]], col, { sw: 0.9 })).join('')
        + circle(0, yT + 15, 0.7, INK, { sw: 0 }) + circle(0, yT + 20, 0.7, INK, { sw: 0 }) + line(-7, yb - 7, -3.5, yb - 7, { sw: 0.8 }) + line(3.5, yb - 7, 7, yb - 7, { sw: 0.8 });
      break;
    case 'tunic': s += line(0, yT + 0.5, 0, yT + 6, { sw: 0.8 }) + clipTo(d, rect(-25, yb - 3, 50, 1.6, ac, { sw: 0 })); break;
    case 'kurta':
      s += rect(-3.4, yT - 2.4, 6.8, 3, kc(shadeOf(L.top, 0.1)), { rx: 1.2, sw: 0.9 }) + line(0, yT + 0.6, 0, yT + 12, { sw: 0.7 }) + [4, 7.5, 11].map(t => circle(0, yT + t, 0.45, lt, { sw: 0.5 })).join('')
        + [-1, 1].map(q => line(f2(q * (hwB + 1.8)), yb - 7, f2(q * (hwB + 1.8)), yb, { sw: 0.8 })).join('');
      break;
  }
  if (L.botKind === 'overalls' && k !== 'dress') {
    const bc = kc(L.bot), w = 6.5 * G.B.hip;
    s += isBack ? [-1, 1].map(q => line(q * 6, yT + 1, -q * 4, yB - 6, { stroke: bc, sw: 2 })).join('')
      : clipTo(d, rect(f2(-w), yT + 7, f2(2 * w), yB - yT, bc, { sw: 0.9 })) + [-1, 1].map(q => line(f2(q * (w - 1.2)), yT + 7.5, q * 5.5, yT + 0.5, { stroke: bc, sw: 2 }) + circle(f2(q * (w - 1.6)), yT + 8.6, 0.7, kc(GOLD), { sw: 0.5 })).join('');
  }
  return s;
}
function outerFront(G) {
  const { L, B, yT, yB, hw, hwB, belly, isBack, straight } = G, k = L.outer;
  if (k === 'none') return '';
  const c = kc(L.outerC), top = kc(L.top), dk = kc(shadeOf(L.outerC, 0.45));
  if (k === 'apron') {
    if (isBack) return [-1, 1].map(q => line(q * 6, yT + 1, -q * 5, yB - 9, { sw: 1.1 })).join('') + line(-hwB, yB - 9, hwB, yB - 9, { sw: 1.1 });
    const ab = straight ? yB + 14 : yB - 1, w = 7 * B.hip;
    return rect(f2(-w), yT + 6, f2(2 * w), ab - yT - 6, c, { rx: 1, sw: 1.2 }) + line(-5, yT + 6, -3.5, yT - 1, { sw: 1 }) + line(5, yT + 6, 3.5, yT - 1, { sw: 1 })
      + line(f2(-hwB - 0.5), yB - 9, f2(-w), yB - 9, { sw: 1.1 }) + line(f2(hwB + 0.5), yB - 9, f2(w), yB - 9, { sw: 1.1 }) + rect(-4, yB - 4, 8, 5, c, { sw: 0.8 });
  }
  if (k === 'hi-vis') {
    const d = torsoD(G.F, yB - 1 - yT, hw + 0.7, hwB + 0.7, belly, true), ref = kc('#e3e6e4');
    const st = clipTo(d, rect(-25, yT + 14, 50, 2.3, ref, { sw: 0.6 }) + rect(-25, yT + 22, 50, 2.3, ref, { sw: 0.6 })
      + (isBack ? poly([[-6, yT], [-3.6, yT], [6, yT + 14], [3.6, yT + 14]], ref, { sw: 0.6 }) + poly([[6, yT], [3.6, yT], [-6, yT + 14], [-3.6, yT + 14]], ref, { sw: 0.6 })
        : rect(-6, yT, 2.3, 14, ref, { sw: 0.6 }) + rect(3.7, yT, 2.3, 14, ref, { sw: 0.6 })));
    return path(d, c) + st + (isBack ? '' : line(0, yT + 1, 0, yB - 1, { sw: 0.8 }));
  }
  const ext = straight ? OUTER_EXT[k] : 0, puff = k === 'puffer';
  const w = hw + (puff ? 2.2 : 1), wB = hwB + (puff ? 2 : 1) + Math.max(0, ext) * 0.08, y0 = yT - (puff ? 0.6 : 0), y1 = yB + ext + (puff ? 1 : 0);
  const d = torsoD(frontFrame(y0), y1 - y0, w, wB, belly, true);
  let s = '';
  if (k === 'parka') for (const p of arcPts(0, yT - 3, 8.5, 190, 350, 6)) s += circle(f2(p[0]), f2(p[1]), 2.5, kc('#d8d0c0'), { sw: 1 });
  if ((k === 'raincoat') && !isBack) s += path(`M-7.5 ${yT + 1.5}Q-7 ${yT - 3.5} 0 ${yT - 3.2}Q7 ${yT - 3.5} 7.5 ${yT + 1.5}Q0 ${yT + 5} -7.5 ${yT + 1.5}Z`, c);
  s += path(d, c);
  const quilt = () => { let q = ''; for (let y = y0 + 6; y < y1 - 1; y += 5.5) q += line(-25, f2(y), 25, f2(y), { sw: 0.8, op: 0.55 }); return clipTo(d, q); };
  const beltY = yB - 5;
  if (isBack) {
    if (puff) s += quilt();
    if (k === 'trench' || k === 'robe') s += clipTo(d, rect(-25, beltY, 50, 2.6, kc(shadeOf(L.outerC, 0.15)), { sw: 0.8 }));
    if (k === 'raincoat' || k === 'parka') s += path(`M-6 ${yT + 0.5}Q-6.5 ${yT + 12} 0 ${yT + 13}Q6.5 ${yT + 12} 6 ${yT + 0.5}Z`, c) + path(`M-3.5 ${yT + 1}Q0 ${yT + 9} 3.5 ${yT + 1}`, 'none', { sw: 0.7, op: 0.5 });
    return s;
  }
  const V = (depth = 12, wd = 4.6, fill = top) => poly([[-wd, yT], [0, yT + depth], [wd, yT]], fill, { sw: 0.8 });
  const lapels = (depth = 11.5, wd = 4.6, out = 6.4) => [-1, 1].map(q => poly([[q * wd, yT], [q * 0.8, yT + depth], [q * out, yT + 7]], c, { sw: 0.9 })).join('');
  const btns = (xs, ys, r = 0.8) => xs.map(x => ys.filter(y => y < y1 - 2).map(y => circle(x, f2(y), r, dk, { sw: 0.6 })).join('')).join('');
  const strip = (wd = 2.8) => rect(-wd, yT, 2 * wd, f2(y1 - yT), top, { sw: 0.8 });
  switch (k) {
    case 'coat': s += V() + lapels() + btns([0], [yT + 15, yT + 21, yT + 27, yT + 33]) + line(-7.5, yB + 1, -4, yB + 1, { sw: 0.8 }) + line(4, yB + 1, 7.5, yB + 1, { sw: 0.8 }); break;
    case 'puffer': s += quilt() + line(0, y0, 0, y1, { sw: 0.8, op: 0.6 }) + rect(-4.4, yT - 3, 8.8, 4.4, c, { rx: 2 }); break;
    case 'trench':
      s += V(11, 4.8) + lapels(11, 4.8, 7.2) + btns([-2.6, 2.6], [yT + 14, yT + 19]) + clipTo(d, rect(-25, beltY, 50, 2.6, kc(shadeOf(L.outerC, 0.12)), { sw: 0.8 }))
        + rect(-1.4, beltY - 0.3, 2.8, 3.2, kc(SILVER), { sw: 0.6 }) + [-1, 1].map(q => rect(q < 0 ? -w + 0.5 : w - 4.5, yT + 0.4, 4, 1.6, c, { sw: 0.6 })).join('');
      break;
    case 'raincoat': s += btns([0], [yT + 6, yT + 12, yT + 18, yT + 24, yT + 30], 0.6) + line(-8, yB - 2, -3.5, yB - 2, { sw: 0.9 }) + line(3.5, yB - 2, 8, yB - 2, { sw: 0.9 }); break;
    case 'peacoat': s += V(9, 3.4) + [-1, 1].map(q => poly([[q * 7.5, yT - 1], [q * 1, yT + 6], [q * 5.5, yT + 9.5]], kc(shadeOf(L.outerC, 0.08)), { sw: 0.9 })).join('') + btns([-2.8, 2.8], [yT + 13, yT + 19, yT + 25], 1); break;
    case 'denim-jacket':
      s += frontCollar(yT, c) + line(0, yT + 1, 0, y1, { sw: 0.6, op: 0.6 }) + btns([0], [yT + 6, yT + 12, yT + 18, yT + 24], 0.55)
        + [-1, 1].map(q => rect(q < 0 ? -7.2 : 2.8, yT + 7, 4.4, 2.6, c, { sw: 0.8 }) + line(q * 5, yT + 11, q * 5, y1 - 3, { sw: 0.6, op: 0.4 })).join('')
        + clipTo(d, rect(-25, y1 - 3, 50, 4, c, { sw: 0.8 }));
      break;
    case 'leather-jacket':
      s += line(-1.5, yT + 0.5, 2.5, y1 - 1, { stroke: kc(SILVER), sw: 0.8 }) + poly([[-6.5, yT - 0.5], [-1.5, yT + 8], [-7.5, yT + 10]], c, { sw: 0.9 })
        + poly([[7, yT - 0.5], [3, yT + 5], [8, yT + 8]], c, { sw: 0.9 }) + clipTo(d, rect(-25, y1 - 3, 50, 4, c, { sw: 0.8 }));
      break;
    case 'band-jacket':
      s += poly([[-3.6, yT - 0.5], [0, yT + 7.5], [3.6, yT - 0.5]], kc(L.top), { sw: 0.9 }) + line(-1, yT + 0.5, 1.5, y1 - 1, { stroke: kc(SILVER), sw: 0.8 })
        + rect(-5.4, yT - 3.2, 10.8, 3.4, c, { rx: 1.4, sw: 0.9 }) + clipTo(d, rect(-25, y1 - 3, 50, 4, c, { sw: 0.8 }));
      break;
    case 'cardigan': s += strip() + btns([-3.6], [yT + 6, yT + 11, yT + 16, yT + 21, yT + 26, yT + 31], 0.55) + clipTo(d, line(-25, y1 - 2.5, 25, y1 - 2.5, { sw: 0.8, op: 0.5 })); break;
    case 'fleece': s += rect(-4.2, yT - 3, 8.4, 4.4, c, { rx: 2 }) + line(0, yT - 2.5, 0, y1, { stroke: kc(SILVER), sw: 0.7 }) + rect(3, yT + 7, 3.6, 2.6, kc(shadeOf(L.outerC, 0.2)), { sw: 0.6 }); break;
    case 'parka': s += line(0, yT, 0, y1, { sw: 0.8, op: 0.6 }) + [-1, 1].map(q => rect(q < 0 ? -8.5 : 3, yB - 2, 5.5, 3, c, { sw: 0.8 })).join(''); break;
    case 'lab-coat': s += strip(2.4) + lapels(10, 2.4, 6) + rect(-7.6, yT + 9, 4.4, 4, c, { sw: 0.8 }) + line(-6.4, yT + 7.4, -6.4, yT + 11, { stroke: kc(P.blue), sw: 0.9 }) + line(-7.5, yB + 3, -3.5, yB + 3, { sw: 0.8 }) + line(3.5, yB + 3, 7.5, yB + 3, { sw: 0.8 }); break;
    case 'robe':
      s += V(14, 5.5) + clipTo(d, rect(-25, beltY - 1, 50, 2.6, kc(shadeOf(L.outerC, 0.2)), { sw: 0.8 }))
        + capsule([[2.5, beltY + 0.5], [4.5, beltY + 10]], 1.6, kc(shadeOf(L.outerC, 0.2))) + capsule([[1.5, beltY + 0.5], [0.5, beltY + 9]], 1.6, kc(shadeOf(L.outerC, 0.2)));
      break;
  }
  return s;
}
function accFront(G) {
  const { L, yT, yB, hw, hwB, isBack } = G, a = L.acc, cl = kc(L.cloth), strap = kc(shadeOf(L.cloth, 0.25));
  let s = '';
  if (!isBack) {
    if (a.includes('necklace')) s += path(`M-3.8 ${yT + 0.2}Q0 ${yT + 6} 3.8 ${yT + 0.2}`, 'none', { stroke: kc(GOLD), sw: 0.6 }) + circle(0, yT + 3.2, 0.7, kc(GOLD), { sw: 0 });
    if (a.includes('chain')) s += path(`M-4.2 ${yT + 0.2}Q0 ${yT + 7.5} 4.2 ${yT + 0.2}`, 'none', { stroke: kc(GOLD), sw: 1.3 });
    if (a.includes('tie')) s += poly([[-1.3, yT + 0.4], [1.3, yT + 0.4], [0.9, yT + 2.8], [-0.9, yT + 2.8]], cl, { sw: 0.8 }) + poly([[-0.9, yT + 2.8], [0.9, yT + 2.8], [1.8, yT + 19], [0, yT + 21], [-1.8, yT + 19]], cl, { sw: 0.8 });
    if (a.includes('bowtie')) s += poly([[-3.2, yT - 1.2], [0, yT + 0.6], [-3.2, yT + 2.4]], cl, { sw: 0.8 }) + poly([[3.2, yT - 1.2], [0, yT + 0.6], [3.2, yT + 2.4]], cl, { sw: 0.8 }) + circle(0, yT + 0.6, 0.9, cl, { sw: 0.7 });
    if (a.includes('lanyard')) s += path(`M-3.5 ${yT}L0 ${yT + 13}L3.5 ${yT}`, 'none', { stroke: cl, sw: 0.8 }) + rect(-1.8, yT + 13, 3.6, 4.8, kc(P.white), { sw: 0.8, rx: 0.4 }) + rect(-1, yT + 14, 2, 1.6, kc(P.sky), { sw: 0 });
    if (a.includes('pin')) s += circle(-5, yT + 8, 1, kc(P.red), { sw: 0.6 });
  }
  const q = isBack ? -1 : 1;
  if (a.includes('crossbody')) s += line(f2(-q * (hw - 1.5)), yT + 1, f2(q * (hwB - 1)), yB - 6, { stroke: strap, sw: 1.4 }) + rect(f2(q * (hwB - 1) - 3.5), yB - 9, 7, 6, cl, { rx: 1.2, sw: 1 });
  if (a.includes('sling')) {
    const neon = kc('#c6f23a'), pink = kc('#ff4fa3');
    if (isBack) s += poly([[hw - 1, yT + 2], [hw + 1.5, yT + 6], [-hw + 2, yB - 3], [-hw - 1, yB - 8]], cl, { sw: 1.1 })
      + line(hw - 1, yT + 5.5, -hw + 0.5, yB - 6, { stroke: neon, sw: 1 }) + circle(hw - 2.5, yT + 6, 1, pink, { sw: 0.5 });
    else s += line(f2(hw - 1.5), yT + 0.5, f2(-hwB + 1), yB - 3, { stroke: kc(shadeOf(L.cloth, 0.3)), sw: 1.8 })
      + rect(f2(hw - 3.4), yT + 6, 2.2, 3.4, neon, { rx: 0.6, sw: 0.6 }) + path(`M${f2(-hwB - 0.5)} ${yB - 10}q-3.2 3 -1 8`, 'none', { stroke: cl, sw: 3.2 });
  }
  if (a.includes('tote')) s += line(f2(-q * (hw - 2)), yT + 0.5, f2(-q * (hw + 1.5)), yB - 10, { stroke: strap, sw: 1 }) + rect(f2(-q * (hw + 1.5) - 4.2), yB - 10, 8.5, 10, cl, { rx: 1, sw: 1.1 });
  return s;
}

// ---- person ------------------------------------------------------------------
// While RECORD.on, every person() pushes { look, head: [x, y], r, feet: [x, y], h, face, pose, expression }
// in the caller's coordinates: head centre, drawn head radius, feet, drawn height (feet to crown).
export const RECORD = { on: false, list: [] };
const LIE = 'translate(45 -9) rotate(-90)';

// person(look, { x, y, s, pose, arm, arm2, face, carry, expression })
//   x,y   feet position.   s  scale (1 = 100 units tall adult; age, height and build scale it further)
//   pose  stand | walk | sit | bend | lean | crouch | run | kneel | sitfloor | lie | reach
//         (lie: on the back along the ground, head toward -x for face 1; x,y is the middle of the body)
//   arm   near arm: down back low fwd out up mouth lap push hip hang wave point phone crossed pockets hold hug   (arm2 = far arm)
//   face  1 right, -1 left, 0 toward viewer, 2 away from viewer
//   carry prop name held in the near hand (ground props like cart/stroller roll in front)
//   expression  neutral smile grin frown sad angry surprised tired laugh talk shout worried
export function person(look, o = {}) {
  const L = normalize(look), B = BUILD[L.build];
  const pose = POSE[o.pose] ? o.pose : 'stand';
  const ex = EXPRESSIONS.includes(o.expression) ? o.expression : EXPRESSIONS.includes(L.expression) ? L.expression : 'neutral';
  const S = (o.s || 1) * (AGE[L.age] || 1) * HEIGHT[L.height] * B.H;
  const face = o.face ?? 1, x = o.x || 0, y = o.y || 0;
  const front = (face === 0 || face === 2) && pose !== 'lie';
  const prev = MONO;
  MONO = L.mono || null;
  let svg;
  try {
    svg = scaled(x, y, S, () => (pose === 'lie' ? `<g transform="${LIE}">${sideFig(L, o, 'lie', ex, B)}</g>`
      : front ? frontFig(L, o, face === 2, pose, ex, B) : sideFig(L, o, pose, ex, B)), face === -1 && !front);
  } finally { MONO = prev; }
  if (RECORD.on) {
    const R = HEAD_R[L.age] || 8.5, hd = geom(L, pose).hd;
    const hl = pose === 'lie' ? [hd[1] + 45, -hd[0] - 9] : front ? [0, -90 + (FRONT_DY[pose] ?? 0)] : hd;
    const sx = face === -1 && !front ? -1 : 1, crown = pose === 'lie' ? hl[1] - R : hl[1] - R - 1;
    RECORD.list.push({ look, head: [f2(x + sx * hl[0] * S), f2(y + hl[1] * S)], r: f2(R * S), feet: [f2(x), f2(y)], h: f2(-crown * S), face, pose, expression: ex });
  }
  return svg;
}

// A swaddled baby, origin at centre. Carried at a chest or laid in a crib.
export function baby(L, x, y, s = 1) {
  const cl = hex6(L && L.cloth, P.cream), sk = hex6(L && L.skin, SKIN12[4]);
  return scaled(x, y, s, () => rect(-6, -2, 12, 13, cl, { rx: 5 }) + circle(0, -5, 5.2, sk) + path('M-4.5 -7A5 5 0 0 1 4.5 -7', 'none', { sw: 1 }) + circle(-1.6, -4.5, 0.6, INK, { sw: 0 }) + circle(1.6, -4.5, 0.6, INK, { sw: 0 }));
}

// animal(kind, x, y, s, colour, flip) — feet at (x,y), facing right (flip faces left).
// Draws from the ANIMALS registry (js/animals.js) when it has the kind; 'kind:pose' picks a pose.
// The v1 dog, cat, pigeon and rat remain as a fallback.
export function animal(kind, x, y, s = 1, col, flip = false) {
  const [k, pose] = String(kind).split(':'), d = ANIMALS[k];
  if (d && typeof d.draw === 'function') {
    try { return scaled(x, y, s, () => d.draw({ color: hex6(col, undefined), pose }), flip); } catch (e) { console.warn('animal', k, e); }
  }
  col = col || P.wood;
  return scaled(x, y, s, () => {
    if (k === 'dog') return capsule([[-9, -11], [-9, -1]], 3, col) + capsule([[9, -11], [9, -1]], 3, col) + capsule([[-12, -15], [-18, -24]], 2.4, col)
      + rect(-13, -21, 26, 12, col, { rx: 5 }) + capsule([[-6, -11], [-6, -1]], 3, col) + capsule([[12, -11], [12, -1]], 3, col)
      + rect(8, -31, 13, 11, col, { rx: 4 }) + rect(18, -26, 7, 5, col, { rx: 2 }) + poly([[9, -30], [11, -36], [14, -30]], P.dark, { sw: 1 }) + circle(16, -27, 0.9, INK, { sw: 0 }) + circle(25, -24.5, 1.1, INK, { sw: 0 });
    if (k === 'cat') return capsule([[-9, -4], [-15, -6], [-16, -15]], 2.2, col) + rect(-10, -11, 19, 11, col, { rx: 5 })
      + circle(9, -13, 5.6, col) + poly([[5, -17], [6, -22], [9, -18]], col, { sw: 1 }) + poly([[10, -18], [13, -22], [13.5, -16.5]], col, { sw: 1 }) + circle(8, -13.5, 0.7, INK, { sw: 0 }) + circle(11.5, -13.5, 0.7, INK, { sw: 0 });
    if (k === 'rat') return path('M-7 -2Q-14 -1 -17 -5', 'none', { sw: 1 }) + ellipse(0, -3.5, 7.5, 3.5, P.gray) + circle(6.5, -4.5, 2.6, P.gray) + circle(5.5, -7, 1.3, P.pink, { sw: 0.8 });
    return line(-1, -3, -1, 0, { sw: 1 }) + line(2, -3, 2, 0, { sw: 1 }) + ellipse(0, -6, 6.5, 4, P.steel) + circle(6, -10, 2.8, P.slate) + poly([[8.5, -10.5], [11.5, -9.5], [8.5, -8.8]], P.mustard, { sw: 0.8 }) + poly([[-5, -7], [-11, -5], [-5, -4]], P.slate, { sw: 1 });
  }, flip);
}
