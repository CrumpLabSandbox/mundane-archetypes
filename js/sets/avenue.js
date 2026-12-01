// sets/avenue.js — a busy commercial avenue in central Brooklyn, the heart of a South Asian
// (Pakistani and Bangladeshi) neighbourhood: one- and two-storey brick taxpayers with flats above,
// a dense run of narrow storefronts (halal grills, groceries with produce and rice sacks out front,
// a sweets shop, money transfer and travel, phones, a pharmacy), new glassy mid-rises going up
// between them, a painted bus lane, double-parked vans, trash bags at the corners.
// Contract: dev/STUDIO.md §5; conventions: js/sets/reference.js. Draws no cast.
//
// Every building is drawn once on local axes (x 0..w along the facade, y 0 = sidewalk, up negative;
// a person is 100 tall at scale 1) and then placed: square-on (storefronts), small across the road
// (across), or warped in vertical strips onto a receding wall (down-the-avenue).
// Decorative "script" bands are abstract squiggles, not letters of any real script.
import { INK, P, rect, circle, ellipse, path, poly, line, text, shade, mix, sky, precip, pool, capsule, scaled } from '../ink.js';
import { prop, PROPS } from '../props.js';
import { person, makeLook, animal } from '../figure.js';

// ---- shared helpers -----------------------------------------------------------
const after = c => c.dark || c.dim;
const has = n => !!PROPS[n];
const GLASS = '#c9dbe0', WARM = '#f3e2a0', ROAD = '#66635e', BUSRED = '#b65a44', NEON = '#ff7a5c';
const fit = (s, w, max) => Math.max(3, Math.min(max, w / (String(s).length * 0.6 + 0.6)));
const ABRIL = "'Abril Fatface',Georgia,serif", HELV = 'Helvetica,Arial,sans-serif', HAND = "'Patrick Hand','Comic Sans MS',sans-serif";
// Something lit drawn in place (so people in front cover it) and cut out of the night tint.
const shine = (c, svg) => { c.hole(svg.replace(/fill="[^"]*"/g, 'fill="#000"').replace(/stroke="[^"]*"/g, 'stroke="#000"')); return svg; };
const mat = m => `<g transform="matrix(${m.map(v => +v.toFixed(4)).join(' ')})">`;
const tf = (inner, t) => `<g transform="${t}">${inner}</g>`;

// Level of detail: the screen scale of the building being drawn. Text too small to read becomes a bar.
let LOD = 1, AVID = 0;
function T(x, y, s, size, fill = INK, o = {}) {
  if (size * LOD >= 3.6) return text(x, y, s, { size, fill, ...o });
  if (size * LOD < 1.4) return '';
  const w = String(s).length * size * 0.52, a = o.anchor || 'middle';
  const x0 = a === 'middle' ? x - w / 2 : a === 'end' ? x - w : x;
  return rect(x0, y - size * 0.6, w, size * 0.42, fill, { sw: 0, op: 0.75 });
}
const lbl = (x, y, s, w, max, fill, o = {}) => T(x, y, s, fit(s, w, max), fill, { ls: 0.3, ...o });

// A decorative band of lettering-like strokes: loops, hooks and dots that suggest a script without
// spelling anything in any real one. style 'flow' (sweeping baseline) or 'hang' (strokes from a top bar).
function squiggle(r, x, y, w, h, col, style = 'flow') {
  let d = '', dots = '', cx = x;
  const sw = Math.max(0.45, h * 0.15);
  if (style === 'hang') {
    d = `M${x} ${y - h * 0.45}H${x + w}`;
    while (cx < x + w - h * 0.6) {
      const st = h * r.range(0.7, 1.25), k = r.int(0, 2), tx = cx + st * 0.4, ty = y - h * 0.45;
      if (k === 0) d += `M${tx} ${ty}v${h * 0.55}q${st * 0.35} ${h * 0.4} ${st * 0.5} -${h * 0.1}`;
      else if (k === 1) d += `M${tx} ${ty}q${-st * 0.45} ${h * 0.45} ${st * 0.1} ${h * 0.75}q${st * 0.4} ${-h * 0.15} ${st * 0.1} ${-h * 0.45}`;
      else d += `M${tx} ${ty}v${h * 0.9}`;
      cx += st;
    }
  } else {
    d = `M${x} ${y}`;
    while (cx < x + w - h * 0.8) {
      const st = h * r.range(0.6, 1.4), k = r.int(0, 3);
      if (k === 0) d += `q${st / 2} ${-h * 0.85} ${st} 0`;
      else if (k === 1) d += `c${st * 0.6} 0 ${st * 0.6} ${-h * 0.9} ${st * 0.15} ${-h * 0.7}c${-st * 0.25} ${h * 0.2} ${st * 0.3} ${h * 0.7} ${st * 0.85} ${h * 0.7}`;
      else if (k === 2) d += `q${st / 2} ${h * 0.55} ${st} 0`;
      else d += `l${st * 0.45} 0l${st * 0.1} ${-h * 0.95}m0 ${h * 0.95}l${st * 0.45} 0`;
      cx += st;
      if (r.chance(0.45)) dots += circle(cx - st * 0.5, y + (r.chance(0.5) ? h * 0.4 : -h * 1.05), sw * 0.75, col, { sw: 0 });
    }
  }
  return path(d, 'none', { stroke: col, sw }) + dots;
}

// A shallow awning seen square-on, with stripes and a scalloped valance.
function awning(x, y, w, h, col, col2) {
  let s = poly([[x + 2, y], [x + w - 2, y], [x + w + 3, y + h], [x - 3, y + h]], col, { sw: 1.2 });
  if (col2) for (let i = x + 5; i < x + w - 4; i += 12) s += poly([[i, y], [i + 6, y], [i + 6.4, y + h], [i + 0.4, y + h]], col2, { sw: 0 });
  s += poly([[x + 2, y], [x + w - 2, y], [x + w + 3, y + h], [x - 3, y + h]], 'none', { sw: 1.2 }) + rect(x - 3, y + h, w + 6, 4, col, { sw: 1 });
  for (let i = x - 3; i < x + w + 2; i += 7) s += path(`M${i} ${y + h + 4}q3.5 4 7 0`, col2 || col, { sw: 0.8 });
  return s;
}
// String lights along a polyline; bulbs glow after dark.
function lights(c, pts, step = 7, cols = [P.glow]) {
  let s = '', bulbs = '';
  for (let i = 0; i < pts.length - 1; i++) {
    const [x1, y1] = pts[i], [x2, y2] = pts[i + 1], mx = (x1 + x2) / 2, my = (y1 + y2) / 2 + (Math.abs(x2 - x1) > Math.abs(y2 - y1) ? 3 : 0);
    s += path(`M${x1} ${y1}Q${mx} ${my} ${x2} ${y2}`, 'none', { sw: 0.6 });
    const n = Math.max(2, Math.round(Math.hypot(x2 - x1, y2 - y1) / step));
    for (let k = 0; k < n; k++) {
      const t = k / n, bx = (1 - t) * (1 - t) * x1 + 2 * (1 - t) * t * mx + t * t * x2, by = (1 - t) * (1 - t) * y1 + 2 * (1 - t) * t * my + t * t * y2;
      bulbs += circle(bx, by + 1.2, 1.3, after(c) ? cols[(i + k) % cols.length] : P.white, { sw: 0.4 });
    }
  }
  if (after(c)) { s += shine(c, bulbs); c.glow(bulbs.replace(/r="1.3"/g, 'r="2.6"').replace(/stroke="[^"]*"/g, 'stroke="none"')); return s; }
  return s + bulbs;
}
// A wisp of steam or smoke rising from (x,y).
const steam = (x, y, h, op = 0.75) => path(`M${x} ${y}q${-h * 0.22} ${-h * 0.25} 0 ${-h * 0.5}t0 ${-h * 0.5}`, 'none', { stroke: '#f6f3ea', sw: Math.max(1, h * 0.09), op });
const crate = (x, y, w, h, col = P.wood) => rect(x, y, w, h, col, { sw: 0.9, rx: 0.8 }) + line(x, y + h * 0.5, x + w, y + h * 0.5, { sw: 0.5, op: 0.5 });
const pile = (r, x, y, w, rad, cols, rows = 2) => {
  let s = '';
  for (let j = 0; j < rows; j++) for (let i = 0; i < Math.floor(w / (rad * 1.8)); i++) s += circle(x + rad + i * rad * 1.8 + (j % 2) * rad * 0.9, y - j * rad * 1.3, rad, r.pick(cols), { sw: 0.5 });
  return s;
};
const plate = (x, y, w, h, bg, food) => rect(x, y, w, h, bg, { sw: 0.7 }) + ellipse(x + w / 2, y + h * 0.6, w * 0.38, h * 0.26, P.white, { sw: 0.5 }) + food;
// A photo tile of a dish for a menu board.
function foodTile(r, x, y, w, h, k) {
  const cx = x + w / 2, cy = y + h * 0.56;
  const foods = [
    () => ellipse(cx - w * 0.08, cy, w * 0.22, h * 0.16, '#f2d27a', { sw: 0.4 }) + rect(cx - w * 0.05, cy - h * 0.12, w * 0.36, h * 0.12, '#8a4a2a', { sw: 0.4, rx: 1 }), // biryani + kebab
    () => ellipse(cx, cy, w * 0.26, h * 0.17, '#c8643a', { sw: 0.4 }) + circle(cx - w * 0.08, cy - h * 0.03, w * 0.06, '#e8a050', { sw: 0 }) + circle(cx + w * 0.1, cy, w * 0.05, '#7a3a1e', { sw: 0 }), // karahi
    () => path(`M${cx - w * 0.3} ${cy + h * 0.1}q${w * 0.3} ${-h * 0.5} ${w * 0.6} 0z`, '#e8c88a', { sw: 0.4 }) + circle(cx, cy - h * 0.05, w * 0.03, '#8a5a2a', { sw: 0 }), // naan
    () => [0, 1, 2].map(i => rect(cx - w * 0.3, cy - h * 0.14 + i * h * 0.1, w * 0.6, h * 0.07, '#7a3a1e', { sw: 0.3, rx: 1 })).join(''), // seekh kebabs
    () => ellipse(cx, cy, w * 0.22, h * 0.15, '#d08a3a', { sw: 0.4 }) + ellipse(cx + w * 0.12, cy + h * 0.04, w * 0.08, h * 0.06, '#f6e7c8', { sw: 0.3 }), // tikka
  ];
  return plate(x, y, w, h, r.pick(['#3a2a22', '#2e3430', '#5a2a22']), foods[k % foods.length]());
}

// ---- the shops: window contents and what stands out front --------------------------
const SHOPS = {
  grill: { sign: '#25603f', ink: P.white, band: P.red, bandInk: P.yellow, awn: [P.red, null], font: ABRIL,
    names: ['KEBAB HOUSE', 'HALAL GRILL', 'TANDOORI GRILL & KEBAB', 'KARAHI & KEBAB HOUSE', 'CHARCOAL GRILL'] },
  grocery: { sign: P.yellow, ink: '#1f5a3a', band: '#25603f', bandInk: P.yellow, awn: ['#25603f', P.white],
    names: ['FRESH GROCERY & HALAL MEAT', 'SPICE BAZAAR GROCERY', 'NEW FARM FRESH & HALAL MEAT', 'GREEN FIELDS SUPERMARKET'] },
  sweets: { sign: '#b8406a', ink: P.white, band: P.yellow, bandInk: '#b8406a', awn: [P.orange, P.yellow], font: ABRIL,
    names: ['SWEETS & SNACKS', 'SWEET HOUSE', 'MITHAI & SNACKS', 'ROYAL SWEETS'] },
  travel: { sign: P.navy, ink: P.white, band: P.yellow, bandInk: P.navy, awn: null, font: HELV,
    names: ['MONEY TRANSFER · TRAVEL', 'TRAVEL & CARGO', 'AIR TICKETS · MONEY TRANSFER'] },
  phone: { sign: '#20242c', ink: P.yellow, band: P.teal, bandInk: P.white, awn: null, font: HELV,
    names: ['CELL PHONE & REPAIR', 'WIRELESS & MORE', 'PHONE ZONE', 'MOBILE WORLD'] },
  pharmacy: { sign: P.white, ink: P.teal, band: P.teal, bandInk: P.white, awn: [P.teal, null], font: HELV,
    names: ['FAMILY PHARMACY', 'PHARMACY', 'AVENUE CHEMISTS'] },
  deli: { sign: P.red, ink: P.white, band: P.white, bandInk: P.red, awn: [P.red, P.white],
    names: ['DELI GROCERY', 'CORNER DELI', 'DELI & GRILL'] },
  'torta-shop': { sign: '#2fa39a', ink: P.yellow, band: '#e8508a', bandInk: P.white, awn: [P.yellow, '#e8508a'], font: ABRIL,
    names: ['TORTAS', 'TORTAS & CEMITAS', 'LA ESQUINA TORTAS'] },
  'for-rent': { sign: P.red, ink: P.white, band: P.white, bandInk: P.red, awn: null, names: ['DELI GROCERY', 'GROCERY & DELI'] },
  abandoned: { sign: P.green, ink: P.white, band: P.white, bandInk: P.green, awn: null, names: ['MODERN CLEANERS', 'FAMILY SHOES', 'HARDWARE & PAINT'] },
  'new-building': { names: ['RETAIL FOR LEASE'] },
  house: { names: [''] },
};
export const SHOP_KINDS = Object.keys(SHOPS);
const WALLS = [P.brick, mix(P.brick, P.rust, 0.5), mix(P.brick, P.dark, 0.25), mix(P.sand, P.brick, 0.35), mix(P.brick, P.plum, 0.25), '#c9b48a', '#d8cdb4', '#b9b3a6', '#e2d6bc'];

// Window contents and out-front goods per kind. ctx: { w, wx, wy, ww, wh, dx, dw, lit, b }
function grillWin(c, x) {
  const r = c.r, { wx, wy, ww, wh } = x;
  let s = '';
  // menu board of dish photos across the top of the glass
  const n = Math.max(3, Math.floor(ww / 13)), tw = (ww - 4) / n;
  s += rect(wx + 1, wy + 1, ww - 2, 15, '#1d1b19', { sw: 0.6 });
  for (let i = 0; i < n; i++) s += foodTile(r, wx + 2 + i * tw, wy + 2, tw - 1.2, 9, r.int(0, 4)) + T(wx + 2 + i * tw + tw / 2, wy + 14.6, r.pick(['$9.99', '$12', '$7.99', '$14', '$10']), 3.4, P.yellow);
  // the chicken rotisserie: three spits turning in front of the red elements
  const rx = wx + 3, ry = wy + 20, rw = Math.min(30, ww * 0.42), rh = wh - 26;
  s += rect(rx, ry, rw, rh, P.steel, { sw: 0.9 }) + rect(rx + 2, ry + 2, rw - 4, rh - 4, '#e0703a', { sw: 0.6 });
  for (let k = 0; k < 4; k++) s += line(rx + 3, ry + 5 + k * (rh - 8) / 3, rx + rw - 3, ry + 5 + k * (rh - 8) / 3, { stroke: '#ffd27a', sw: 0.8 });
  for (let j = 0; j < 3; j++) {
    const sy = ry + 7 + j * (rh - 10) / 3;
    s += line(rx + 1, sy, rx + rw - 1, sy, { sw: 0.7, stroke: P.dark });
    for (let i = 0; i < 3; i++) { const cx = rx + 6 + i * (rw - 10) / 2.2; s += ellipse(cx, sy + 1.5, 3.6, 3, r.pick(['#b8642e', '#c8783a', '#a8562a']), { sw: 0.5 }) + ellipse(cx - 2.6, sy + 3.6, 1.2, 1.6, '#a8562a', { sw: 0.4 }); }
  }
  // the charcoal grill and its hood, seekh kebabs on skewers
  const gx = rx + rw + 4, gw = wx + ww - gx - 2;
  if (gw > 12) {
    s += poly([[gx, wy + 18], [gx + gw, wy + 18], [gx + gw - 3, wy + 26], [gx + 3, wy + 26]], P.steel, { sw: 0.8 }) + rect(gx + 1, wy + wh - 18, gw - 2, 6, P.dark, { sw: 0.8 });
    for (let i = 0; i < Math.floor(gw / 3.2); i++) s += circle(gx + 2.5 + i * 3.2, wy + wh - 17, 1.1, r.pick(['#ff7a3a', '#ffb14a', '#e0402a']), { sw: 0 });
    for (let i = 0; i < 4; i++) s += line(gx + 2, wy + wh - 21 - i * 0.6, gx + gw - 2, wy + wh - 21 - i * 0.6, { sw: 0.4 }) + rect(gx + 4 + i * 2, wy + wh - 22.5 - i * 0.6, gw - 12, 2, '#7a3a1e', { sw: 0.3, rx: 1 });
    for (let i = 0; i < 3; i++) s += steam(gx + 4 + i * gw / 3, wy + wh - 24, 14, 0.6);
    s += rect(gx + 1, wy + wh - 12, gw - 2, 10, P.white, { sw: 0.6 }) + T(gx + gw / 2, wy + wh - 5, 'HALAL', 4.4, '#25603f');
  }
  return s;
}
function grillOut(c, x) {
  // a sandwich board with the lunch special
  const bx = x.b.doorLeft ? x.w - 18 : 4;
  return poly([[bx, 10], [bx + 3, -22], [bx + 15, -22], [bx + 18, 10]], '#2e3430', { sw: 0.9 }) + foodTile(c.r, bx + 4, -19, 10, 7, 0)
    + T(bx + 9, -6, 'LUNCH', 3.6, P.yellow) + T(bx + 9, -1, '$8.99', 3.6, P.white);
}
function groceryWin(c, x) {
  const r = c.r, { wx, wy, ww, wh } = x;
  let s = '';
  // shelves of tins, jars and packets, bags of snacks hung across the top
  for (let j = 0; j < 3; j++) {
    const sy = wy + 14 + j * (wh - 16) / 3;
    s += rect(wx + 1, sy + 8, ww - 2, 1.6, P.wood, { sw: 0.4 });
    for (let i = 0; i < Math.floor((ww - 4) / 5); i++) s += rect(wx + 2 + i * 5, sy + 8 - r.range(4, 7.5), 4, 8, r.pick([P.red, P.yellow, P.green, P.orange, P.white, P.blue, '#e8508a']), { sw: 0.4 });
  }
  for (let i = 0; i < Math.floor((ww - 4) / 7); i++) s += line(wx + 4 + i * 7, wy + 1, wx + 4 + i * 7, wy + 4, { sw: 0.4 }) + rect(wx + 1.5 + i * 7, wy + 4, 5, 7, r.pick([P.orange, P.red, P.yellow, P.green, '#e8508a']), { sw: 0.4, rx: 0.6 });
  if (x.b.pantry) {
    // a hand-lettered paper sign taped to the glass
    const px = wx + ww * 0.5 - 15, py = wy + wh * 0.42;
    s += rect(px, py, 30, 17, '#fbf6e4', { sw: 0.6, tf: `rotate(-3 ${px + 15} ${py + 8})` });
    s += T(px + 15, py + 7, 'FOOD PANTRY', 5, P.blue, { font: HAND, rot: -3 }) + T(px + 15, py + 13.5, 'TUESDAYS', 5.4, P.red, { font: HAND, rot: -3 });
    s += rect(px - 1, py - 1, 5, 2.4, '#e8e2c4', { sw: 0, op: 0.9 }) + rect(px + 26, py - 2, 5, 2.4, '#e8e2c4', { sw: 0, op: 0.9 });
  } else s += rect(wx + ww - 22, wy + wh - 16, 18, 10, P.white, { sw: 0.5 }) + T(wx + ww - 13, wy + wh - 9, 'EBT', 5, P.blue);
  return s;
}
const PRODUCE = [
  ['ONIONS', ['#8a4a5a', '#9a5a62', '#7a3a4a'], 2.6], ['TOMATOES', [P.red, '#d4503a'], 2.6], ['POTATOES', ['#c8a46a', '#b8945a'], 2.6],
  ['CHILIES', ['#3f8a3a', '#2f7a2a'], 1.3], ['OKRA', ['#6a9a4a', '#5a8a3a'], 1.5], ['EGGPLANT', ['#5a2a4a', '#6d3a5a'], 2.8],
  ['MANGOES', ['#f2b23a', '#e88a2a', '#d8c03a'], 2.9], ['LIMES', ['#7ab84a', '#6aa83a'], 1.8], ['GINGER', ['#d8b07a', '#c8a06a'], 2], ['BITTER GOURD', ['#4a8a3a'], 1.9],
];
function produceStand(c, x0, w, o = {}) {
  const r = c.r;
  let s = '';
  // two tiers of crates under the awning, the lower on the sidewalk, the upper tilted toward the street
  const n = Math.max(2, Math.floor(w / 14)), cw = w / n;
  const picks = Array.from({ length: n * 2 }, () => r.pick(PRODUCE));
  s += rect(x0, -14, w, 24, P.woodDark, { sw: 0.9 }) + shade(x0, -14, w, 24, 'vlines', 0.4);
  for (let i = 0; i < n; i++) {
    const [name, cols, rad] = picks[i], cx = x0 + i * cw;
    s += crate(cx + 0.5, 0, cw - 1, 9) + pile(r, cx + 1, 0, cw - 2, rad, cols, 2);
    const [n2, c2, r2] = picks[n + i];
    s += poly([[cx + 0.5, -16], [cx + cw - 0.5, -16], [cx + cw - 0.5, -24], [cx + 0.5, -28]], P.wood, { sw: 0.8 }) + pile(r, cx + 1, -18, cw - 2, r2 * 0.9, c2, 2);
    if (o.prices !== false && i % 2 === 0) s += rect(cx + 2, -14, 11, 6, P.white, { sw: 0.4 }) + T(cx + 7.5, -9.6, r.pick(['99¢ LB', '3 LB $2', '$1.49', '2/$3', '$1 LB']), 3.6, P.red);
  }
  // a bunch of bananas hanging from the awning frame
  if (o.bananas !== false) s += line(x0 + w * 0.7, -40, x0 + w * 0.7, -34, { sw: 0.6 }) + [0, 1, 2, 3].map(i => path(`M${x0 + w * 0.7} -34q${-6 + i * 4} 6 ${-4 + i * 3} 12`, 'none', { stroke: '#e8c83a', sw: 2.2 })).join('');
  return s;
}
function riceSacks(c, x0, n = 4) {
  const r = c.r;
  let s = '';
  for (let i = 0; i < n; i++) {
    const row = i < 2 ? 0 : 1, x = x0 + (i % 2) * 13 + row * 6, y = -row * 9;
    const band = r.pick([P.red, '#25603f', P.blue, P.orange]);
    s += rect(x, y - 9, 12, 9.5, r.pick(['#f4eedc', '#efe6c8', '#e8dcc0']), { sw: 0.7, rx: 2.4 }) + rect(x, y - 6, 12, 2.6, band, { sw: 0 }) + squiggle(r, x + 2, y - 2, 8, 1.6, band);
    if (row === 1) s += T(x + 6, y - 7, 'BASMATI', 2.4, band);
  }
  return s;
}
function sweetsWin(c, x) {
  const r = c.r, { wx, wy, ww, wh } = x;
  let s = rect(wx + 1, wy + 1, ww - 2, wh - 2, '#f7e6d8', { sw: 0, op: 0.55 });
  // a tiered glass case of trays
  for (let j = 0; j < 3; j++) {
    const sy = wy + 12 + j * (wh - 14) / 3;
    s += rect(wx + 2, sy + 9, ww - 4, 1.6, P.steel, { sw: 0.4 });
    const nt = Math.max(2, Math.floor((ww - 4) / 13));
    for (let i = 0; i < nt; i++) {
      const tx = wx + 3 + i * (ww - 6) / nt, tw = (ww - 6) / nt - 1.5, kind = (i + j * 2 + r.int(0, 3)) % 5;
      s += rect(tx, sy + 7, tw, 2, '#d8d2c4', { sw: 0.4 });
      if (kind === 0) for (let k = 0; k < 3; k++) s += circle(tx + 2.5 + k * (tw - 4) / 2, sy + 5.6, 1.9, '#6a2e1a', { sw: 0.4 }); // gulab jamun
      else if (kind === 1) for (let k = 0; k < 2; k++) s += path(`M${tx + 3 + k * 5} ${sy + 5}c2 -3 5 -1 3 1c-2 2 -4 0 -2 -1`, 'none', { stroke: '#f08a1a', sw: 1.2 }); // jalebi
      else if (kind === 2) for (let k = 0; k < 3; k++) s += rect(tx + 1 + k * (tw - 2) / 3, sy + 3.6, (tw - 2) / 3 - 0.6, 3.4, r.pick(['#f6e7c8', '#e8c3b5', '#c8e0b8', '#fbf7ea']), { sw: 0.4 }); // barfi
      else if (kind === 3) s += circle(tx + tw / 2 - 2, sy + 5.4, 1.9, P.yellow, { sw: 0.4 }) + circle(tx + tw / 2 + 2, sy + 5.4, 1.9, P.yellow, { sw: 0.4 }) + circle(tx + tw / 2, sy + 2.4, 1.9, '#f2b23a', { sw: 0.4 }); // laddoo
      else s += rect(tx + 1, sy + 3, tw - 2, 4, '#e8d8a0', { sw: 0.4 }) + shade(tx + 1, sy + 3, tw - 2, 4, 'dots', 0.6); // halwa
    }
  }
  s += rect(wx + 2, wy + 2, ww - 4, 8, '#b8406a', { sw: 0.4 }) + T(wx + ww / 2, wy + 8, 'FRESH DAILY · CATERING', 4.2, P.white);
  return s;
}
function travelWin(c, x) {
  const r = c.r, { wx, wy, ww, wh } = x;
  let s = '';
  // a poster: plane over a globe, dashed route
  const pw = Math.min(26, ww * 0.48);
  s += rect(wx + 2, wy + 3, pw, 30, '#4b8ac8', { sw: 0.6 }) + circle(wx + 2 + pw / 2, wy + 24, 9, '#7fb0a8', { sw: 0.5 }) + path(`M${wx + 6} ${wy + 20}q${pw * 0.4} -16 ${pw - 8} -8`, 'none', { stroke: P.white, sw: 0.6, dash: '1.4 1.4' });
  s += path(`M${wx + pw - 6} ${wy + 9}l-6 2l-2 -2l-1 1l2 2l-3 2l1 1l4 -1l2 3l1 -1l-1 -3l5 -2z`, P.white, { sw: 0.4 }) + T(wx + 2 + pw / 2, wy + 39, 'AIR TICKETS', 4, P.navy);
  // the rates board: coloured chips and numbers
  const bx = wx + pw + 5, bw = ww - pw - 7;
  if (bw > 10) {
    s += rect(bx, wy + 3, bw, 30, '#1d2230', { sw: 0.6 }) + T(bx + bw / 2, wy + 8.5, 'TODAY RATE', 3.8, P.yellow);
    for (let i = 0; i < 4; i++) {
      const [a, b] = r.pick([[P.green, P.white], [P.red, P.green], [P.blue, P.yellow], [P.orange, P.white], [P.red, P.white]]);
      s += rect(bx + 2, wy + 11 + i * 5.4, 4, 1.8, a, { sw: 0 }) + rect(bx + 2, wy + 12.8 + i * 5.4, 4, 1.8, b, { sw: 0 }) + T(bx + bw - 2, wy + 14.6 + i * 5.4, `${r.int(100, 290)}.${r.int(10, 99)}`, 3.8, '#ff9a4a', { anchor: 'end', font: HELV });
    }
  }
  s += rect(wx + 2, wy + 38, ww - 4, 9, P.yellow, { sw: 0.5 }) + T(wx + ww / 2, wy + 44.6, 'SEND MONEY · CARGO · VISA', 4.2, P.navy);
  s += squiggle(r, wx + 4, wy + 52, ww - 8, 3, P.navy, 'hang');
  return s;
}
function phoneWin(c, x) {
  const r = c.r, { wx, wy, ww, wh } = x;
  let s = '';
  // the accessory wall: cases on a pegboard
  s += rect(wx + 1, wy + 1, ww - 2, wh - 2, '#e8e4da', { sw: 0, op: 0.4 });
  for (let j = 0; j < 4; j++) for (let i = 0; i < Math.floor((ww - 4) / 5.4); i++) s += rect(wx + 2 + i * 5.4, wy + 18 + j * 8, 4.2, 6.6, r.pick(['#e8508a', P.teal, P.yellow, P.navy, P.white, '#a8d8e8', P.dark, P.orange]), { sw: 0.4, rx: 0.8 });
  // a big phone poster
  const px = wx + ww * 0.5 - 9;
  s += rect(px - 2, wy + 2, 22, 16, P.white, { sw: 0.5 }) + rect(px + 5, wy + 3.5, 8, 13, '#20242c', { sw: 0.5, rx: 1.4 }) + rect(px + 6, wy + 5, 6, 9.6, r.pick(['#4b8ac8', '#e8508a', '#7ab84a']), { sw: 0 });
  s += T(px + 9, wy + 50, 'UNLOCK · REPAIR', 4.4, P.red, { font: HELV });
  s += rect(wx + 2, wy + wh - 10, ww - 4, 8, P.yellow, { sw: 0.5 }) + T(wx + ww / 2, wy + wh - 4, 'PREPAID · INTL CALLS', 4.2, INK, { font: HELV });
  // the neon OPEN sign
  const ox = wx + 4, oy = wy + 4, neon = rect(ox, oy, 14, 7, 'none', { sw: 0.9, stroke: NEON, rx: 2 }) + T(ox + 7, oy + 5.6, 'OPEN', 4.6, NEON, { font: HELV });
  s += x.lit ? shine(c, neon) : neon;
  return s;
}
function pharmacyWin(c, x) {
  const r = c.r, { wx, wy, ww, wh } = x;
  let s = '';
  for (let j = 0; j < 3; j++) {
    const sy = wy + 20 + j * (wh - 22) / 3;
    s += rect(wx + 1, sy + 8, ww - 2, 1.4, P.white, { sw: 0.4 });
    for (let i = 0; i < Math.floor((ww - 4) / 4.6); i++) s += rect(wx + 2 + i * 4.6, sy + 2.4, 3.8, 5.6, r.pick([P.white, P.sky, '#e8c3b5', P.white, '#d8e8c8', P.blue]), { sw: 0.4 });
  }
  s += rect(wx + 3, wy + 3, 26, 15, P.white, { sw: 0.5 }) + T(wx + 16, wy + 9.6, 'FLU SHOTS', 4.4, P.red, { font: HELV }) + T(wx + 16, wy + 15, 'WALK IN', 3.8, P.teal);
  if (ww > 40) s += rect(wx + 32, wy + 3, ww - 35, 15, '#d8ece6', { sw: 0.5 }) + T(wx + 32 + (ww - 35) / 2, wy + 9.4, 'URDU · BANGLA', 3.8, P.teal) + T(wx + 32 + (ww - 35) / 2, wy + 15, 'SPOKEN', 3.8, P.teal);
  return s;
}
function deliWin(c, x) {
  const r = c.r, { wx, wy, ww, wh } = x;
  let s = '';
  for (let i = 0; i < Math.floor((ww - 4) / 6); i++) s += rect(wx + 2 + i * 6, wy + 2, 5, 8, r.pick([P.yellow, P.red, P.blue, P.orange, P.green]), { sw: 0.4, rx: 0.6 });
  for (let j = 0; j < 2; j++) for (let i = 0; i < Math.floor((ww - 4) / 5); i++) s += rect(wx + 2 + i * 5, wy + 30 + j * 10, 4, 7, r.pick([P.white, P.red, P.green, P.yellow, P.blue]), { sw: 0.4 });
  s += rect(wx + 3, wy + 13, 16, 12, P.white, { sw: 0.5 }) + T(wx + 11, wy + 21.6, 'ATM', 5.6, P.blue, { font: HELV });
  s += rect(wx + 22, wy + 13, Math.max(10, ww - 26), 12, P.yellow, { sw: 0.5 }) + T(wx + 22 + Math.max(10, ww - 26) / 2, wy + 18.4, 'HOT FOOD', 4, P.red) + T(wx + 22 + Math.max(10, ww - 26) / 2, wy + 23.4, 'COLD DRINKS', 3.6, INK);
  if (r.chance(0.5)) s += animal('cat', wx + ww - 10, wy + wh - 2, 0.28, r.pick([P.dark, P.orange, P.white]), true);
  return s;
}
function tortaWin(c, x) {
  const r = c.r, { wx, wy, ww, wh } = x;
  let s = rect(wx + 1, wy + 1, ww - 2, wh - 2, '#fbe9b8', { sw: 0, op: 0.5 });
  // the hand-painted menu on the back wall
  const mw = Math.min(ww - 6, 46), mx = wx + (ww - mw) / 2;
  s += rect(mx, wy + 10, mw, 26, '#fbf3d8', { sw: 0.7 }) + T(mx + mw / 2, wy + 16, 'TORTAS · CEMITAS', 4.4, '#c2412f', { font: HAND });
  [['MILANESA', '$11'], ['CEMITA POBLANA', '$12'], ['JAMÓN Y QUESO', '$9'], ['AGUAS FRESCAS', '$4']].forEach(([a, b], i) => {
    s += T(mx + 3, wy + 21.4 + i * 4, a, 3.6, '#2f6b6a', { anchor: 'start', font: HAND }) + T(mx + mw - 3, wy + 21.4 + i * 4, b, 3.6, '#c2412f', { anchor: 'end', font: HAND });
  });
  // the counter and its stools
  s += rect(wx + 1, wy + wh - 15, ww - 2, 3, P.wood, { sw: 0.6 }) + rect(wx + 1, wy + wh - 12, ww - 2, 12, '#e8508a', { sw: 0.5 }) + shade(wx + 1, wy + wh - 12, ww - 2, 12, 'tile', 0.5);
  for (let i = 0; i < Math.floor((ww - 6) / 12); i++) { const sx = wx + 6 + i * 12; s += line(sx, wy + wh - 9, sx, wy + wh - 1, { sw: 0.8 }) + ellipse(sx, wy + wh - 9.5, 4, 1.4, P.red, { sw: 0.6 }); }
  // papel picado bunting across the top of the glass
  const cols = ['#e8508a', P.yellow, '#2fa39a', P.orange, '#7a5ab8', P.green];
  s += path(`M${wx + 1} ${wy + 3}Q${wx + ww / 2} ${wy + 6} ${wx + ww - 1} ${wy + 3}`, 'none', { sw: 0.4 });
  for (let i = 0; i < Math.floor((ww - 4) / 6); i++) {
    const fx = wx + 3 + i * 6, fy = wy + 3 + Math.sin((i / Math.max(1, (ww - 4) / 6)) * Math.PI) * 2.6;
    s += path(`M${fx} ${fy}h5v5l-1 1l-1 -1l-1 1l-1 -1l-1 1z`, cols[i % cols.length], { sw: 0.3 }) + circle(fx + 2.5, fy + 2.4, 0.7, '#fbf3d8', { sw: 0 });
  }
  return s;
}

// The ground floor of an old building: gate housing, sign band, script band, awning, window, door.
function storefront(c, b) {
  const r = c.r, w = b.w, K = SHOPS[b.kind] || SHOPS.deli;
  const closed = b.kind === 'for-rent' || b.kind === 'abandoned';
  const late = c.t === 'late';
  const lit = after(c) && !closed && !(late && !['grill', 'deli'].includes(b.kind));
  let s = rect(0, -106, w, 106, b.pier, { sw: 1.3 });
  if (b.pierPat) s += shade(0, -106, w, 106, b.pierPat, 0.3);
  const name = b.name;
  const signCol = closed ? mix(K.sign, '#efe9da', b.kind === 'abandoned' ? 0.72 : 0.5) : K.sign;
  // gate housing over the sign
  s += rect(2, -108, w - 4, 5, closed ? mix(P.steel, P.rust, 0.4) : P.steel, { sw: 0.9 });
  // the sign band; lit signs are cut out of the night tint
  let sign = rect(2, -103, w - 4, 20, signCol, { sw: 1.2 });
  if (closed) {
    // sun-bleached; the letters half gone
    const keep = b.kind === 'abandoned' ? 0.55 : 0.8;
    const chars = [...name].map(ch => (ch === ' ' || r.chance(keep) ? ch : ' ')).join('');
    sign += lbl(w / 2, -88, name, w - 12, 13, mix(K.ink === P.white ? P.white : K.ink, signCol, 0.55), { op: 0.35 }) + lbl(w / 2, -88, chars, w - 12, 13, mix(K.ink, signCol, 0.25));
    if (b.kind === 'abandoned') for (let i = 0; i < 6; i++) sign += ellipse(r.range(6, w - 6), r.range(-100, -86), r.range(2, 6), r.range(1, 2.4), mix(signCol, P.white, 0.5), { sw: 0, op: 0.8 });
  } else {
    if (b.kind === 'pharmacy') sign += rect(4, -101, 16, 16, P.green, { sw: 0.6 }) + rect(10, -99, 4, 12, P.white, { sw: 0 }) + rect(6, -95, 12, 4, P.white, { sw: 0 });
    const tx = b.kind === 'pharmacy' ? w / 2 + 9 : w / 2;
    sign += lbl(tx, -88, name, b.kind === 'pharmacy' ? w - 30 : w - 10, 13.5, K.ink, { font: K.font, weight: K.font === HELV ? 700 : null });
  }
  s += lit ? shine(c, sign) : sign;
  // the decorative script band (in English-only shops a stripe or a phone line)
  if (!['pharmacy', 'torta-shop', 'abandoned', 'for-rent'].includes(b.kind)) s += rect(2, -83, w - 4, 7, K.band, { sw: 1 }) + squiggle(r, 6, -78.6, w - 12, 4.6, K.bandInk, b.script);
  else if (b.kind === 'torta-shop') s += rect(2, -83, w - 4, 7, K.band, { sw: 1 }) + T(w / 2, -77.6, '· TORTAS · CEMITAS · JUGOS ·', 4.6, K.bandInk, { font: HAND });
  else if (b.kind === 'pharmacy') s += rect(2, -83, w - 4, 7, K.band, { sw: 1 }) + T(w / 2, -77.8, 'PRESCRIPTIONS · VITAMINS', 4.6, K.bandInk, { font: HELV });
  else s += rect(2, -83, w - 4, 7, mix(b.pier, P.cream, 0.3), { sw: 1 });
  // awning (or the bare frame of a lost one)
  let wy = -70;
  if (K.awn && !closed) { s += awning(5, -76, w - 10, 9, K.awn[0], K.awn[1]); wy = -61; if (c.wx === 'snow') s += rect(2, -77, w - 4, 3, P.white, { sw: 0.6, rx: 1.5 }); }
  else if (closed) { s += line(5, -76, w - 5, -76, { sw: 1 }) + line(2, -67, w - 2, -67, { sw: 1 }) + line(10, -76, 6, -67, { sw: 0.8 }) + line(w - 10, -76, w - 6, -67, { sw: 0.8 }); if (b.kind === 'abandoned') s += path(`M${w * 0.3} -67l3 6l2 -5l3 7l2 -8`, mix(P.green, P.gray, 0.6), { sw: 0.6 }); }
  // the window and the door
  const dw = Math.min(20, w * 0.25), doorLeft = b.doorLeft;
  const dx = doorLeft ? 4 : w - 4 - dw, wx = doorLeft ? dx + dw + 4 : 4, ww = w - dw - 12, wh = -10 - wy;
  b.door = dx + dw / 2;
  s += rect(wx, wy, ww, wh, lit ? WARM : GLASS, { sw: 1.2 });
  if (lit) c.hole(rect(wx, wy, ww, wh, '#000', { sw: 0 }));
  const X = { w, wx, wy, ww, wh, dx, dw, lit, b };
  const tiny = LOD < 0.22;
  if (tiny && !closed) s += rect(wx + 2, wy + wh * 0.35, ww - 4, wh * 0.5, mix(K.sign, P.white, 0.3), { sw: 0, op: 0.8 });
  else if (!closed) s += ({ grill: grillWin, grocery: groceryWin, sweets: sweetsWin, travel: travelWin, phone: phoneWin, pharmacy: pharmacyWin, deli: deliWin, 'torta-shop': tortaWin }[b.kind] || deliWin)(c, X);
  if (!lit && !closed) s += line(wx + ww * 0.15, wy + 2, wx + ww * 0.45, wy + wh - 2, { stroke: P.white, sw: 0.7, op: 0.45 }) + line(wx + ww * 0.25, wy + 2, wx + ww * 0.55, wy + wh - 2, { stroke: P.white, sw: 0.5, op: 0.3 });
  s += rect(wx, wy, ww, wh, 'none', { sw: 1.2 }) + rect(wx - 1, -10, ww + 2, 10, mix(b.pier, INK, 0.2), { sw: 1 }) + shade(wx - 1, -10, ww + 2, 10, 'tile', 0.5);
  // the door: glass with a push bar, stickers
  s += rect(dx, wy - 2, dw, -wy + 2, mix(K.sign || P.dark, INK, 0.45), { sw: 1.2 }) + rect(dx + 2.5, wy + 2, dw - 5, (-wy) * 0.62, lit ? WARM : '#b4ccd4', { sw: 0.8 }) + line(dx + 3, wy + (-wy) * 0.7, dx + dw - 3, wy + (-wy) * 0.7, { sw: 1.2, stroke: P.steel });
  if (!closed) s += circle(dx + dw / 2, wy + 10, 2.6, r.pick([P.green, P.blue, P.red]), { sw: 0.4 }) + rect(dx + 4, wy + 16, dw - 8, 3, P.white, { sw: 0.3 });
  if (lit) c.hole(rect(dx + 2.5, wy + 2, dw - 5, (-wy) * 0.62, '#000', { sw: 0 }));
  // the roll-down gate: down over a closed shop, half down over the abandoned one, pulled at night
  const gated = closed || (late && !lit);
  if (gated) {
    const gcol = b.kind === 'abandoned' ? mix(P.steel, P.rust, 0.55) : mix(P.steel, P.rust, b.kind === 'for-rent' ? 0.25 : 0.05);
    if (b.kind === 'abandoned') {
      // whitewashed or papered-over glass; the gate stuck half down over the door
      const paper = b.papered ?? r.chance(0.5);
      s += rect(wx, wy, ww, wh, paper ? '#d9c8a0' : '#efece2', { sw: 1.1 });
      if (paper) for (let i = 0; i < 5; i++) s += rect(wx + r.range(0, ww - 14), wy + r.range(0, wh - 14), r.range(10, 18), r.range(10, 16), r.pick(['#d0bf98', '#e2d6b8', '#cbb48a']), { sw: 0.4, op: 0.9 });
      else for (let i = 0; i < 7; i++) s += path(`M${wx + r.range(2, ww - 12)} ${wy + r.range(4, wh - 4)}q6 -8 12 0`, 'none', { stroke: '#ffffff', sw: 2.2, op: 0.8 });
      s += rect(dx, wy - 2, dw, (-wy) * 0.55, gcol, { sw: 1 }) + shade(dx, wy - 2, dw, (-wy) * 0.55, 'hlines', 0.8);
      for (let i = 0; i < 5; i++) s += rect(r.range(2, w - 8), r.range(-60, -14), r.range(4, 7), r.range(3, 5), r.pick(['#e8d8a0', '#d8c8c0', '#c8d8d8', '#e8c8b8']), { sw: 0.3, op: 0.8 }); // old stickers
      for (let i = 0; i < 8; i++) s += poly([[r.range(0, w), r.range(-104, -12)], [r.range(0, w), r.range(-104, -12)], [r.range(0, w), r.range(-104, -12)]].map(([px, py], k, a) => k ? [a[0][0] + r.range(-5, 5), a[0][1] + r.range(-4, 4)] : [px, py]), mix(b.pier, P.cream, 0.6), { sw: 0.3, op: 0.85 }); // peeling paint
      for (let i = 0; i < 6; i++) { const gx = r.range(2, w - 2); s += path(`M${gx} 0l-1.6 -5M${gx} 0l0.4 -6.6M${gx} 0l2 -4.4`, 'none', { stroke: '#6a8a3a', sw: 0.7 }); } // weeds at the threshold
      s += T(w / 2, -16, 'POST NO BILLS', 4.2, mix(b.pier, INK, 0.5), { op: 0.6 });
    } else {
      s += rect(wx, wy, ww, wh + 10, gcol, { sw: 1.1 }) + shade(wx, wy, ww, wh + 10, 'hlines', 0.8) + rect(dx, wy - 2, dw, -wy + 2, gcol, { sw: 1.1 }) + shade(dx, wy - 2, dw, -wy + 2, 'hlines', 0.8);
      if (b.kind === 'for-rent' || r.chance(0.6)) for (let i = 0; i < 3; i++) { // tags: abstract scribbles
        const gx = r.range(wx + 4, wx + ww - 12), gy = r.range(wy + 10, -14);
        s += path(`M${gx} ${gy}c4 -8 8 6 12 -3s-6 -5 -2 4c3 6 7 -9 10 -2`, 'none', { stroke: r.pick([INK, P.blue, '#c2412f', '#6d4a63']), sw: 1.1, op: 0.85 });
      }
    }
  }
  if (b.kind === 'for-rent') {
    // the big red-and-white banner
    const bw = Math.min(w - 8, 72), bx = (w - bw) / 2, by = -64;
    s += rect(bx, by, bw, 30, P.white, { sw: 1 }) + rect(bx + 2, by + 2, bw - 4, 26, 'none', { sw: 1.6, stroke: P.red });
    s += lbl(w / 2, by + 13, 'STORE FOR RENT', bw - 8, 9.5, P.red, { font: HELV, weight: 700 }) + lbl(w / 2, by + 23.5, 'XXX-XXX-XXXX', bw - 18, 8, INK, { font: HELV, weight: 700 });
    for (const [kx, ky] of [[bx + 1, by + 1], [bx + bw - 1, by + 1], [bx + 1, by + 29], [bx + bw - 1, by + 29]]) s += circle(kx, ky, 1, P.steel, { sw: 0.4 });
    s += rect(wx + 2, -26, 9, 12, '#f1e6c8', { sw: 0.3, tf: `rotate(4 ${wx + 6} -20)` }) + rect(wx + ww - 12, -30, 9, 12, '#e8c3b5', { sw: 0.3 }); // torn flyers
  }
  // out front: produce and rice sacks, the grill's sandwich board
  if (tiny) return s;
  if (b.kind === 'grocery' && b.goods !== false) {
    const sx = doorLeft ? dx + dw + 2 : 3, sw2 = ww + 2;
    s += produceStand(c, sx, sw2 - 22) + riceSacks(c, sx + sw2 - 21, 4);
  }
  if (b.kind === 'grill') s += grillOut(c, X);
  if (b.kind === 'sweets' || (b.kind === 'grill' && b.lights) || (b.kind === 'torta-shop')) s += lights(c, [[1, -104], [w / 2, -104], [w - 1, -104]], 6, b.kind === 'torta-shop' ? ['#ff8aa8', P.glow, '#9af0e0'] : [P.glow, '#ff9a8a', '#a8f0a0']);
  if (b.kind === 'sweets' || b.lights) s += lights(c, [[wx + 1, wy + 1], [wx + 1, wy + wh - 1]], 6, [P.glow, '#ff9a8a']) + lights(c, [[wx + ww - 1, wy + 1], [wx + ww - 1, wy + wh - 1]], 6, [P.glow, '#a8f0a0']);
  if (lit) pool(c, wx + ww / 2, 8, ww * 0.7, 6, P.glow, 0.25);
  return s;
}

// A window in an upper storey; after dark it may be lit.
function upWin(c, x, y, w, h, o = {}) {
  const r = c.r, on = (c.dark && r.chance(0.55)) || (c.dim && r.chance(0.2));
  let s = rect(x - 2, y - 3, w + 4, 3, o.lintel || P.cream, { sw: 0.7 }) + rect(x - 1.5, y + h, w + 3, 2.4, o.lintel || P.cream, { sw: 0.7 });
  s += rect(x, y, w, h, on ? P.glow : '#3d4656', { sw: 1 });
  if (on) c.hole(rect(x, y, w, h, '#000', { sw: 0 }));
  else if (r.chance(0.6)) s += rect(x + 1, y + 1, w - 2, h * r.range(0.25, 0.5), r.pick([P.cream, P.rose, P.white, '#d8e0c8', P.sky]), { sw: 0 }); // blinds or a curtain
  s += line(x, y + h * 0.5, x + w, y + h * 0.5, { sw: 0.6 });
  if (o.ac) s += rect(x + w * 0.15, y + h * 0.5, w * 0.7, h * 0.3, '#e4e1d8', { sw: 0.7 }) + shade(x + w * 0.15, y + h * 0.5, w * 0.7, h * 0.3, 'vlines', 0.5);
  if (o.plant && !c.dark) s += rect(x + 2, y + h - 4, w - 4, 3, P.woodDark, { sw: 0.4 }) + circle(x + 5, y + h - 5, 2, P.green, { sw: 0.4 }) + circle(x + w - 5, y + h - 5, 2, '#e8508a', { sw: 0.4 });
  return s;
}

// An old building: storefront plus 0–2 storeys of flats, cornice or parapet, a grill's exhaust duct.
function oldBuilding(c, b) {
  const r = c.r, w = b.w, U = 46;
  let s = '', top;
  if (b.storeys > 0) {
    top = -106 - b.storeys * U - 6;
    const siding = b.upper === 'siding';
    s += rect(0, top, w, -106 - top, b.wall, { sw: 1.3 }) + shade(0, top, w, -106 - top, siding ? 'hlines' : b.wallPat || 'brick', siding ? 0.45 : 0.32);
    const n = w > 96 ? 3 : w > 56 ? 2 : 1, ww = 15, gap = w / n;
    for (let f = 0; f < b.storeys; f++) for (let i = 0; i < n; i++) {
      const x = gap * i + (gap - ww) / 2, y = -106 - (f + 1) * U + 10;
      s += upWin(c, x, y, ww, 26, { ac: r.chance(0.22), plant: r.chance(0.12), lintel: siding ? P.white : r.pick([P.cream, '#d8d0bc', P.sand]) });
    }
    // cornice: pressed tin with brackets, or a plain coping
    if (b.cornice) {
      s += rect(-2, top - 2, w + 4, 7, b.cornice, { sw: 1.1 }) + rect(-3, top - 5, w + 6, 4, mix(b.cornice, INK, 0.15), { sw: 1 });
      for (let x = 4; x < w; x += 10) s += rect(x, top + 5, 3, 4, b.cornice, { sw: 0.6 });
    } else s += rect(-1, top - 3, w + 2, 4, mix(b.wall, P.gray, 0.5), { sw: 1 });
    if (r.chance(0.35)) { const dx = r.range(8, w - 14); s += line(dx - 3, top + 22, dx + 2, top + 26, { sw: 0.8 }) + path(`M${dx - 6} ${top + 13}q-3 8 3 13q5 -6 -3 -13z`, '#e8e6e0', { sw: 0.7 }) + line(dx - 2, top + 19, dx + 5, top + 16, { sw: 0.6 }) + circle(dx + 5.5, top + 16, 1, P.dark, { sw: 0 }); } // a satellite dish
  } else {
    top = -122;
    s += rect(0, top, w, 16, b.pier, { sw: 1.2 }) + rect(-1, top - 3, w + 2, 4, mix(b.pier, P.gray, 0.4), { sw: 1 });
    if (b.kind !== 'abandoned') s += rect(w * 0.2, top + 3, w * 0.6, 9, mix(b.pier, INK, 0.1), { sw: 0.6, op: 0.5 });
  }
  if (c.wx === 'snow') s += rect(-1, top - 5, w + 2, 3, P.white, { sw: 0.5, rx: 1.5 });
  s += storefront(c, b);
  // the grill's stainless exhaust duct up the side, smoking
  if (b.kind === 'grill') {
    const ex = b.doorLeft ? w - 6 : 6, ey = top - 12;
    s += capsule([[ex, -106], [ex, ey]], 4, '#c8ccd0') + rect(ex - 4, ey - 4, 8, 4, '#c8ccd0', { sw: 0.8 });
    s += steam(ex - 1, ey - 5, 22, 0.7) + steam(ex + 3, ey - 9, 16, 0.5);
  }
  return { s, top };
}

// A new glassy mid-rise: panelled, balconies, a lit lobby, an empty retail space for lease.
function newBuilding(c, b) {
  const r = c.r, w = b.w, floors = b.floors || 6, FH = 44, top = -110 - floors * FH;
  const pal = b.panels || r.pick([['#d9d6cf', '#8f9496', '#b8714f'], ['#e8e4da', '#5d6670', '#9aa5ab'], ['#cfc8b8', '#3f464e', '#c8a46a'], ['#e4e1d8', '#b8714f', '#7f8a90']]);
  let s = rect(0, top, w, -top, pal[0], { sw: 1.4 });
  const cols = Math.max(2, Math.round(w / 26)), cw = w / cols;
  for (let f = 0; f < floors; f++) {
    const y = -110 - (f + 1) * FH;
    s += rect(0, y + FH - 6, w, 6, pal[1], { sw: 0.6 });
    for (let i = 0; i < cols; i++) {
      const x = i * cw, on = (c.dark && r.chance(0.5)) || (c.dim && r.chance(0.2));
      if ((i + f) % 3 === 2) { s += rect(x + 2, y + 2, cw - 4, FH - 10, pal[2], { sw: 0.7 }) + shade(x + 2, y + 2, cw - 4, FH - 10, 'vlines', 0.3); continue; }
      const gl = rect(x + 2, y + 2, cw - 4, FH - 10, on ? P.glow : '#8fb0c0', { sw: 0.8 });
      s += gl + line(x + cw / 2, y + 2, x + cw / 2, y + FH - 8, { sw: 0.5 });
      if (on) c.hole(rect(x + 2, y + 2, cw - 4, FH - 10, '#000', { sw: 0 }));
      else s += line(x + 4, y + FH - 12, x + cw * 0.45, y + 4, { stroke: P.white, sw: 0.6, op: 0.5 });
      if ((i + f) % 2 === 0) s += rect(x + 1, y + FH - 20, cw - 2, 12, '#cfe3ea', { sw: 0.6, op: 0.45 }) + line(x + 1, y + FH - 20, x + cw - 1, y + FH - 20, { sw: 0.9 }); // glass balcony
    }
  }
  // parapet and a set-back mechanical penthouse
  s += rect(-1, top - 4, w + 2, 5, pal[1], { sw: 1 }) + rect(w * 0.3, top - 18, w * 0.45, 14, pal[1], { sw: 1 }) + shade(w * 0.3, top - 18, w * 0.45, 14, 'vlines', 0.4);
  if (c.wx === 'snow') s += rect(-1, top - 6, w + 2, 3, P.white, { sw: 0.5 });
  // the ground floor: dark frame, tall glass, a lobby door and an empty storefront for lease
  s += rect(0, -110, w, 110, '#3a3d42', { sw: 1.3 });
  const lobbyW = Math.min(30, w * 0.3), gx = 4, gw = w - lobbyW - 12;
  s += rect(gx, -100, gw, 98, '#b8ccd4', { sw: 1.1 }) + line(gx + gw / 2, -100, gx + gw / 2, -2, { sw: 0.8 });
  s += line(gx + 4, -96, gx + gw * 0.4, -6, { stroke: P.white, sw: 0.8, op: 0.5 }) + line(gx + gw * 0.55, -96, gx + gw * 0.9, -30, { stroke: P.white, sw: 0.6, op: 0.4 });
  const bw = Math.min(gw - 8, 60), bx = gx + (gw - bw) / 2;
  s += rect(bx, -78, bw, 24, P.white, { sw: 0.8 }) + lbl(bx + bw / 2, -69, 'RETAIL FOR LEASE', bw - 6, 8, P.navy, { font: HELV, weight: 700 }) + lbl(bx + bw / 2, -59, 'XXX-XXX-XXXX', bw - 14, 7, P.red, { font: HELV, weight: 700 });
  const lx = w - lobbyW - 4, lit = after(c);
  s += rect(lx, -100, lobbyW, 98, lit ? WARM : '#9fb8c4', { sw: 1.1 }) + rect(lx + lobbyW * 0.2, -60, lobbyW * 0.6, 58, mix('#3a3d42', P.white, 0.2), { sw: 0.8 }) + rect(lx + lobbyW * 0.25, -56, lobbyW * 0.5, 54, lit ? WARM : '#c8dce4', { sw: 0.6 });
  if (lit) { c.hole(rect(lx, -100, lobbyW, 40, '#000', { sw: 0 })); pool(c, lx + lobbyW / 2, 6, lobbyW, 5, P.glow, 0.3); }
  s += T(lx + lobbyW / 2, -88, String(b.number || r.int(11, 98) * 10), 7, P.white, { font: HELV });
  b.door = lx + lobbyW / 2;
  return { s, top };
}

// A two-storey frame or brick house between the storefronts: stoop, door, bay or flat front, gable.
function house(c, b) {
  const r = c.r, w = b.w, frame = b.style !== 'brick';
  const col = b.wall;
  let s = '';
  const top = frame ? -150 : -142;
  // front yard: a low fence and a strip of garden
  if (frame) {
    s += poly([[-2, -128], [w / 2, -160], [w + 2, -128]], mix(col, INK, 0.35), { sw: 1.3 }) + poly([[4, -129], [w / 2, -154], [w - 4, -129]], col, { sw: 1 }) + shade(4, -154, w - 8, 25, 'hlines', 0.4);
    s += rect(w / 2 - 6, -146, 12, 10, '#3d4656', { sw: 0.8 }) + line(w / 2, -146, w / 2, -136, { sw: 0.5 });
    if (c.wx === 'snow') s += path(`M-2 -128L${w / 2} -160L${w + 2} -128`, 'none', { stroke: P.white, sw: 2.6 });
  }
  s += rect(0, frame ? -128 : top, w, frame ? 128 : -top, col, { sw: 1.3 }) + shade(0, frame ? -128 : top, w, frame ? 128 : -top, frame ? 'hlines' : 'brick', frame ? 0.45 : 0.32);
  if (!frame) s += rect(-2, top - 4, w + 2 + 2, 7, P.cream, { sw: 1.1 }) + Array.from({ length: Math.floor(w / 10) }, (_, i) => rect(4 + i * 10, top + 3, 3, 4, P.cream, { sw: 0.5 })).join('');
  // the stoop and the door on one side, windows on the other
  const doorLeft = b.doorLeft, dw = 16, dx = doorLeft ? 8 : w - 8 - dw;
  const trim = frame ? P.white : P.cream;
  s += rect(dx - 2, -70, dw + 4, 52, trim, { sw: 0.9 }) + rect(dx, -68, dw, 50, b.doorCol || r.pick(['#6d4a63', P.navy, '#7a5234', '#2f6b4a', P.red]), { sw: 1 }) + rect(dx + 3, -64, dw - 6, 18, '#b4ccd4', { sw: 0.6 }) + circle(dx + dw - 4, -42, 1, P.mustard, { sw: 0.4 });
  if (r.chance(0.6)) s += poly([[dx - 5, -74], [dx + dw + 5, -74], [dx + dw + 7, -68], [dx - 7, -68]], r.pick([P.green, P.white, '#c8ccd0']), { sw: 0.8 }) + shade(dx - 5, -74, dw + 10, 6, 'vlines', 0.5);
  for (let i = 0; i < 4; i++) s += rect(dx - 4 - i * (doorLeft ? 0 : 0), -18 + i * 4.5, dw + 8, 4.5, mix(P.concrete, P.gray, 0.3), { sw: 0.7 });
  s += line(dx - 4, -38, dx - 4, 0, { sw: 1 }) + line(dx + dw + 4, -38, dx + dw + 4, 0, { sw: 1 }) + line(dx - 4, -38, dx - 8, -2, { sw: 0.8 }) + line(dx + dw + 4, -38, dx + dw + 8, -2, { sw: 0.8 });
  const wx0 = doorLeft ? dx + dw + 8 : 6, wxs = (doorLeft ? w - 6 : dx - 8) - wx0;
  const nw = wxs > 40 ? 2 : 1;
  for (let i = 0; i < nw; i++) {
    const x = wx0 + i * (wxs / nw) + (wxs / nw - 15) / 2;
    s += upWin(c, x, -66, 15, 30, { lintel: trim, plant: r.chance(0.2) });
    s += upWin(c, x, -116, 15, 28, { lintel: trim, ac: r.chance(0.25) });
  }
  s += upWin(c, dx + 1, -116, dw - 2, 28, { lintel: trim });
  // a low iron fence, bins, a few mums
  s += rect(0, -6, w, 2, INK, { sw: 0 });
  for (let x = 2; x < w; x += 4) if (x < dx - 6 || x > dx + dw + 6) s += line(x, -14, x, 0, { sw: 0.7 });
  s += line(0, -14, dx - 6, -14, { sw: 1 }) + line(dx + dw + 6, -14, w, -14, { sw: 1 });
  if (!c.dark && c.wx !== 'snow') for (let i = 0; i < 3; i++) s += circle(r.range(4, w - 4), -4, 2.4, r.pick([P.orange, P.mustard, '#b8406a', P.yellow]), { sw: 0.4 });
  if (b.bins !== false) { const bx = doorLeft ? w - 16 : 3; s += rect(bx, -18, 12, 18, P.dark, { sw: 0.9, rx: 1 }) + rect(bx - 1, -20, 14, 3, P.dark, { sw: 0.8 }) + rect(bx + 4, -14, 4, 3, P.blue, { sw: 0 }); }
  if (c.wx === 'snow') s += rect(-1, -16, w + 2, 3, P.white, { sw: 0.4 });
  b.door = dx + dw / 2;
  return { s, top: frame ? -160 : top - 4 };
}

function building(c, b) {
  if (b.kind === 'new-building') return newBuilding(c, b);
  if (b.kind === 'house') return house(c, b);
  return oldBuilding(c, b);
}

// A building's spec: size, storeys, colours, door side, name.
function spec(c, kind, name, w, o = {}) {
  const r = c.r;
  if (!SHOPS[kind]) kind = 'deli';
  const K = SHOPS[kind];
  const wall = r.pick(WALLS);
  const b = {
    kind, w, name: String(name || r.pick(K.names)).toUpperCase(), script: r.chance(0.5) ? 'flow' : 'hang',
    storeys: { grill: [0, 1, 1, 2], phone: [0, 1, 1], pharmacy: [0, 1, 2], 'for-rent': [1, 2], abandoned: [1, 2], 'torta-shop': [1, 2] }[kind] ? r.pick({ grill: [0, 1, 1, 2], phone: [0, 1, 1], pharmacy: [0, 1, 2], 'for-rent': [1, 2], abandoned: [1, 2], 'torta-shop': [1, 2] }[kind]) : r.pick([1, 1, 2, 0]),
    wall, upper: r.chance(0.3) ? 'siding' : 'brick',
    pier: r.pick([mix(wall, P.cream, 0.35), P.cream, mix(P.concrete, P.white, 0.2), '#d8cdb4', mix(wall, INK, 0.1)]),
    cornice: r.chance(0.55) ? r.pick([P.cream, '#c8ccd0', mix(P.green, P.gray, 0.5), '#a9a294']) : null,
    doorLeft: r.chance(0.5), lights: r.chance(0.3), style: r.chance(0.65) ? 'frame' : 'brick',
    ...o,
  };
  if (b.upper === 'siding') b.wall = r.pick(['#d8cdb4', '#c8ccd0', '#e2d6bc', '#c9b48a', '#b8c4c8']);
  if (kind === 'house') b.wall = b.style === 'frame' ? r.pick(['#c8d0d4', '#e2d6bc', '#c8d0b8', '#e0c8b8', '#d8d0e0', '#f1e6c8']) : r.pick([P.brick, mix(P.brick, P.rust, 0.4), mix(P.brick, P.dark, 0.2)]);
  return b;
}

// ---- placing buildings ------------------------------------------------------------------
// A sub-context whose lit/glow/hole layers are moved by the same transform as the building.
function sub(c, open, close = '</g>') {
  const o = Object.create(c);
  o.hole = s => c.hole(open + s + close);
  o.lit = s => c.lit(open + s + close);
  o.glow = s => c.glow(open + s + close);
  return o;
}
// Square-on at (x0, y0), uniform scale k.
function placeFlat(c, b, x0, y0, k) {
  LOD = k;
  const t = `translate(${x0.toFixed(2)} ${y0.toFixed(2)}) scale(${k})`;
  const cc = sub(c, `<g transform="${t}">`);
  let res;
  const svg = scaled(x0, y0, k, () => { res = building(cc, b); return res.s; });
  LOD = 1;
  return { svg, top: y0 + res.top * k, door: x0 + b.door * k };
}
// Onto a receding wall: map(u, y) gives the true screen point; drawn in vertical strips, each an
// affine approximation (exact along its centre column) clipped to the strip.
function placeWall(c, b, map) {
  const w = b.w, holes = [], lits = [], glows = [];
  const cc = Object.create(c);
  cc.hole = s => { holes.push(s); return ''; }; cc.lit = s => { lits.push(s); return ''; }; cc.glow = s => { glows.push(s); return ''; };
  const [ax] = map(0, 0), [bx] = map(w, 0);
  const sMid = (map(w / 2, 0)[1] - map(w / 2, -100)[1]) / 100;
  LOD = sMid;
  const res = building(cc, b);
  LOD = 1;
  const n = Math.max(1, Math.min(48, Math.ceil(Math.abs(bx - ax) / 3.5)));
  const id = `avw${++AVID}`;
  const H = -res.top + 30;
  let out = '';
  // an underlay in the wall colour fills any hairline gaps between strips
  const q = [map(0, 0), map(w, 0), map(w, res.top + 4), map(0, res.top + 4)];
  out += poly(q.map(p => [+p[0].toFixed(2), +p[1].toFixed(2)]), b.kind === 'new-building' ? '#8f9496' : b.wall, { sw: 0 });
  // the building is defined once and each strip <use>s it
  out += `<defs><g id="${id}">${res.s}</g>${holes.length ? `<g id="${id}h">${holes.join('')}</g>` : ''}${lits.length ? `<g id="${id}l">${lits.join('')}</g>` : ''}${glows.length ? `<g id="${id}g">${glows.join('')}</g>` : ''}</defs>`;
  const use = k => `<use href="#${id}${k}"/>`;
  const ym = -40;
  for (let i = 0; i < n; i++) {
    const u0 = (w * i) / n, u1 = (w * (i + 1)) / n, uc = (u0 + u1) / 2;
    const p = map(uc, ym), pu = map(uc + 0.5, ym), pm = map(uc - 0.5, ym), py = map(uc, ym + 0.5), pn = map(uc, ym - 0.5);
    const a = pu[0] - pm[0], bb = pu[1] - pm[1], cc2 = py[0] - pn[0], d = py[1] - pn[1];
    const m = [a, bb, cc2, d, p[0] - a * uc - cc2 * ym, p[1] - bb * uc - d * ym];
    const clipR = rect(u0 - (i ? 0.25 : 0), -H, u1 - u0 + (i < n - 1 ? 0.5 : 0) + (i ? 0.25 : 0), H + 40, '#fff', { sw: 0 });
    out += mat(m) + c.clip(clipR, use('')) + '</g>';
    if (holes.length) c.hole(mat(m) + c.clip(clipR, use('h')) + '</g>');
    if (lits.length) c.lit(mat(m) + c.clip(clipR, use('l')) + '</g>');
    if (glows.length) c.glow(mat(m) + c.clip(clipR, use('g')) + '</g>');
  }
  return { svg: out, door: b.door, top: res.top };
}
function widths(list, total) {
  const wt = k => (k === 'new-building' ? 1.6 : k === 'house' ? 1.3 : 1);
  const sum = list.reduce((a, k) => a + wt(k), 0);
  return list.map(k => (total * wt(k)) / sum);
}

// ---- street furniture -----------------------------------------------------------------
// A cobra-head lamp rooted at (x,y), scale s (local height 250), arm toward dir.
function lamp(c, x, y, s, dir = -1) {
  const h = 250 * s, hx = x + dir * 34 * s;
  let out = capsule([[x, y], [x, y - h]], Math.max(1.2, 5 * s), P.slate) + path(`M${x} ${y - h + 2}Q${x + dir * 6 * s} ${y - h - 14 * s} ${hx} ${y - h - 12 * s}`, 'none', { sw: Math.max(1, 3.4 * s), stroke: P.slate })
    + rect(hx - 12 * s, y - h - 17 * s, 24 * s, 8 * s, P.slate, { sw: 1, rx: 2 * s });
  if (after(c)) { out += shine(c, rect(hx - 9 * s, y - h - 10 * s, 18 * s, 3.4 * s, P.glow, { sw: 0 })); pool(c, hx, y + 2, 110 * s, 18 * s, P.glow, 0.22); pool(c, hx, y - h - 6 * s, 22 * s, 14 * s, P.glow, 0.4); }
  return out;
}
// A traffic signal head; state 'red' | 'yellow' | 'green'.
function signal(c, x, y, s = 1, state = 'green') {
  let out = rect(x - 7 * s, y, 14 * s, 38 * s, P.yellow, { rx: 2 * s, sw: 1.1 });
  [['red', P.red], ['yellow', P.mustard], ['green', P.green]].forEach(([k, col], i) => {
    const on = k === state, d = circle(x, y + (7 + i * 12) * s, 4 * s, on ? col : mix(col, P.dark, 0.7), { sw: 0.8 });
    if (on && after(c)) { c.lit(d); pool(c, x, y + (7 + i * 12) * s, 12 * s, 12 * s, col, 0.4); } else out += d;
  });
  return out;
}
// The corner pole: signal, pedestrian head, a blank street-name blade. Local height ~260 at s 1.
function cornerPole(c, x, y, s = 1) {
  let out = capsule([[x, y], [x, y - 262 * s]], Math.max(1.4, 5 * s), mix(P.slate, P.dark, 0.3)) + rect(x - 6 * s, y - 14 * s, 12 * s, 14 * s, mix(P.slate, P.dark, 0.3), { sw: 1 });
  out += rect(x - 52 * s, y - 252 * s, 50 * s, 12 * s, P.green, { sw: 1, rx: 1.5 * s }) + rect(x - 50 * s, y - 250 * s, 46 * s, 8 * s, 'none', { stroke: P.white, sw: 0.6 }); // blank blade
  out += rect(x + 2 * s, y - 246 * s, 3 * s, 12 * s, P.green, { sw: 0.8 }); // the other blade, edge-on
  out += signal(c, x + 14 * s, y - 232 * s, s, 'green') + line(x, y - 226 * s, x + 7 * s, y - 226 * s, { sw: 1.4 });
  const ped = rect(x - 22 * s, y - 158 * s, 18 * s, 20 * s, INK, { rx: 2 * s, sw: 0.9 }) + path(`M${x - 16 * s} ${y - 144 * s}v-7q0 -4 ${3 * s} -4t${3 * s} 4v7q-${3 * s} ${3 * s} -${6 * s} 0Z`, P.orange, { sw: 0 });
  out += after(c) ? (c.lit(ped), '') : ped;
  out += rect(x - 6 * s, y - 104 * s, 12 * s, 14 * s, P.steel, { sw: 0.9, rx: 2 * s }) + circle(x, y - 97 * s, 3 * s, P.dark, { sw: 0.6 }); // the push button
  return out;
}
// A city bus from the side, nose right (flip: nose left). Local: 420 long, 196 tall, wheels on y 0.
function busSide(c, x, y, s, route = 'B96', o = {}) {
  const words = [];
  const body = scaled(x, y, s, () => {
    const glass = after(c) ? WARM : '#a9c3cc', r = c.r;
    let t = ellipse(0, 0, 200, 6, INK, { sw: 0, op: 0.22 });
    t += path('M-210 -24L-210 -178Q-210 -190 -198 -190L176 -190Q196 -190 202 -176L210 -128L212 -24Z', P.white, { sw: 1.6 });
    t += rect(-150, -198, 120, 9, '#e4e1d8', { sw: 1.1, rx: 3 }) + rect(-206, -62, 416, 12, P.blue, { sw: 0 }) + rect(-206, -50, 416, 4, '#2d5a9a', { sw: 0 }) + rect(-210, -40, 422, 16, '#e8e6e0', { sw: 1.1 });
    // side windows, with riders
    for (let x0 = -196; x0 < 120; x0 += 46) {
      const win = rect(x0, -168, 40, 56, glass, { sw: 1.2, rx: 2 });
      t += win;
      if (r.chance(0.65)) { const hx = x0 + r.range(10, 30); t += ellipse(hx, -112, 11, 9, r.pick([P.slate, P.dark, P.red, P.navy, '#6d4a63']), { sw: 0.8 }) + circle(hx, -128, 7, r.pick(['#8a5a3a', '#cf9a6c', '#5e3d28', '#e6b790']), { sw: 0.8 }); }
      t += line(x0 + 3, -164, x0 + 14, -116, { stroke: P.white, sw: 1, op: 0.5 });
    }
    if (o.doors) for (const dx of [-10, 132]) t += rect(dx, -168, 30, 140, glass, { sw: 1.2 }) + line(dx + 15, -168, dx + 15, -28, { sw: 1 });
    // the windshield and front, the route sign, mirror, bike rack
    t += path('M168 -176L196 -176L206 -132L206 -88L168 -88Z', glass, { sw: 1.3 }) + rect(150, -186, 52, 14, '#1d1b19', { sw: 1 });
    words.push([176, -175.4, route, { size: 11, fill: '#ffb03a', font: HELV, weight: 700 }]);
    t += line(206, -150, 222, -146, { sw: 2 }) + rect(218, -158, 6, 16, P.dark, { sw: 0.8, rx: 1 });
    t += path('M212 -60L232 -60L232 -32L212 -32', 'none', { sw: 2.2, stroke: P.dark });
    t += rect(204, -54, 8, 6, P.white, { sw: 0.8, rx: 1.5 }) + rect(-212, -60, 5, 14, P.red, { sw: 0.8 });
    // an ad panel: a generic public-health notice
    t += rect(-150, -104, 200, 38, '#f1e6c8', { sw: 1 }) + rect(-146, -100, 50, 30, '#4b8ac8', { sw: 0.6 }) + circle(-121, -85, 9, P.white, { sw: 0.6 }) + path('M-121 -79l-6 -6q-3 -4 1 -6q3 -1 5 2q2 -3 5 -2q4 2 1 6z', P.red, { sw: 0.6 });
    words.push([-20, -87, 'GET YOUR FLU SHOT', { size: 11, fill: P.navy, font: HELV, weight: 700 }], [-20, -74, 'IT\'S FREE · ASK YOUR PHARMACIST', { size: 7, fill: INK, font: HELV }]);
    for (const wx of [-128, 132]) t += path(`M${wx - 30} -24Q${wx} -62 ${wx + 30} -24Z`, '#3a3d44', { sw: 1.1 }) + circle(wx, -22, 22, '#2b2a28', { sw: 1.3 }) + circle(wx, -22, 10, P.gray, { sw: 1 }) + circle(wx, -22, 3, P.dark, { sw: 0 });
    return t;
  }, o.flip);
  // lettering is never mirrored: the ad panel reads the same from either side
  return body + scaled(x, y, s, () => words.map(([wx, wy, str, st]) => text(o.flip ? -wx : wx, wy, str, st)).join(''));
}
// Vehicles seen from behind (or the front, o.front) for the down-the-avenue view; x centre, y ground.
function rearView(c, kind, x, y, s, col, o = {}) {
  const r = c.r;
  return scaled(x, y, s, () => {
    let t = ellipse(0, 0, kind === 'bus' ? 80 : 60, 5, INK, { sw: 0, op: 0.22 });
    const lights = (lx, ly, rr, colr) => { const d = rect(lx - rr, ly - rr * 0.6, rr * 2, rr * 1.2, colr, { sw: 0.8, rx: 1 }); if (after(c)) { c.lit(d); pool(c, x + lx * s, y + ly * s, 14 * s, 8 * s, colr, 0.45); return ''; } return d; };
    if (kind === 'bus') {
      t += rect(-76, -196, 152, 184, P.white, { sw: 1.5, rx: 8 }) + rect(-76, -62, 152, 12, P.blue, { sw: 0 }) + rect(-64, -180, 128, 54, o.front ? '#a9c3cc' : '#3d4656', { sw: 1.2, rx: 4 });
      t += rect(-40, -194, 80, 13, '#1d1b19', { sw: 1 }) + text(0, -184, o.route || 'B96', { size: 10, fill: '#ffb03a', font: HELV, weight: 700 });
      t += rect(-60, -118, 120, 40, '#f1e6c8', { sw: 1 }) + text(0, -100, 'GET YOUR FLU SHOT', { size: 9, fill: P.navy, font: HELV, weight: 700 }) + text(0, -88, 'IT\'S FREE', { size: 7, fill: INK, font: HELV });
      t += lights(-64, -40, 7, P.red) + lights(64, -40, 7, P.red) + rect(-78, -24, 156, 12, '#c8ccd0', { sw: 1.1 }) + rect(-70, -12, 22, 12, '#2b2a28', { sw: 0 }) + rect(48, -12, 22, 12, '#2b2a28', { sw: 0 });
    } else if (kind === 'van') {
      t += rect(-64, -170, 128, 150, col, { sw: 1.5, rx: 3 }) + shade(-60, -160, 120, 130, 'hlines', 0.4) + line(0, -166, 0, -24, { sw: 1 }) + rect(-60, -26, 120, 8, mix(col, INK, 0.3), { sw: 0.8 });
      if (o.name) t += text(0, -140, o.name, { size: 10, fill: mix(col, INK, 0.75), font: HELV, weight: 700 });
      const haz = rect(-62, -60, 10, 8, P.orange, { sw: 0.8, rx: 1 }) + rect(52, -60, 10, 8, P.orange, { sw: 0.8, rx: 1 });
      t += after(c) || o.hazard ? (c.lit ? '' : '') + haz : haz;
      t += rect(-58, -18, 18, 18, '#2b2a28', { sw: 0 }) + rect(40, -18, 18, 18, '#2b2a28', { sw: 0 }) + rect(-14, -38, 28, 10, P.white, { sw: 0.8 });
    } else {
      t += path('M-54 -18L-56 -50Q-54 -58 -46 -60L-38 -84Q-34 -90 -26 -90L26 -90Q34 -90 38 -84L46 -60Q54 -58 56 -50L54 -18Z', col, { sw: 1.4 });
      t += poly([[-32, -84], [32, -84], [40, -62], [-40, -62]], o.front ? '#a9c3cc' : '#3d4656', { sw: 1.1 });
      t += o.front ? lights(-42, -44, 6, '#fff6c8') + lights(42, -44, 6, '#fff6c8') : lights(-44, -46, 6, P.red) + lights(44, -46, 6, P.red);
      if (o.taxi) t += rect(-12, -98, 24, 8, P.white, { sw: 0.8 });
      t += rect(-12, -34, 24, 9, P.white, { sw: 0.7 }) + rect(-56, -26, 112, 8, mix(col, INK, 0.3), { sw: 0.9, rx: 2 }) + rect(-50, -18, 16, 18, '#2b2a28', { sw: 0 }) + rect(34, -18, 16, 18, '#2b2a28', { sw: 0 });
    }
    return t;
  });
}
// A car or van from the side, nose right (flip: nose left); ~220 long at s 1, wheels on (x,y).
function carSide(c, x, y, s, col, o = {}) {
  const kind = o.kind || 'sedan';
  let out = scaled(x, y, s, () => {
    const glass = after(c) ? mix(P.navy, P.slate, 0.4) : '#a9c3cc';
    let t = ellipse(0, 0, 108, 4, INK, { sw: 0, op: 0.2 });
    if (kind === 'van') {
      t += rect(-110, -112, 150, 98, col, { sw: 1.4, rx: 3 }) + path('M40 -14L40 -88L76 -88Q84 -88 90 -78L106 -52Q110 -48 110 -38L110 -14Z', mix(col, P.white, 0.15), { sw: 1.4 });
      t += poly([[46, -82], [76, -82], [96, -54], [46, -54]], glass, { sw: 1.2 });
      if (o.name) t += text(-36, -64, o.name, { size: fit(o.name, 140, 15), fill: mix(col, INK, 0.7), font: HELV, weight: 700 }) + squiggle(c.r, -96, -46, 120, 6, mix(col, INK, 0.6));
      const haz = rect(104, -50, 6, 6, P.orange, { sw: 0.8, rx: 1 }) + rect(-112, -54, 5, 8, P.orange, { sw: 0.8, rx: 1 });
      t += haz;
    } else {
      t += path('M-110 -14L-110 -36Q-109 -44 -100 -46L-80 -48L-58 -70Q-55 -73 -48 -73L20 -73Q27 -73 32 -69L58 -48L100 -42Q110 -40 110 -30L110 -14Z', col, { sw: 1.4 });
      t += poly([[-74, -48], [-55, -66], [-18, -66], [-18, -48]], glass, { sw: 1.2 }) + poly([[-12, -48], [-12, -66], [18, -66], [25, -63], [48, -48]], glass, { sw: 1.2 });
      t += line(-15, -48, -15, -18, { sw: 0.9, op: 0.6 }) + line(-110, -30, 110, -30, { sw: 0.7, op: 0.3 });
    }
    t += rect(102, -40, 8, 6, P.white, { rx: 2, sw: 0.9 }) + rect(-111, -42, 5, 8, P.red, { rx: 1.5, sw: 0.9 });
    for (const wx of [-68, 70]) t += circle(wx, -15, 15, '#2b2a28', { sw: 1.3 }) + circle(wx, -15, 7, P.gray, { sw: 1 });
    return t;
  }, o.flip);
  if (o.hazard && after(c)) { const hx = o.flip ? x + 108 * s : x - 108 * s; c.lit(circle(hx, y - 50 * s, 3 * s, P.orange, { sw: 0.5 })); pool(c, hx, y - 50 * s, 12 * s, 8 * s, P.orange, 0.5); }
  if (after(c)) { const dir = o.flip ? -1 : 1; c.lit(circle(x + dir * 106 * s, y - 37 * s, 3 * s, '#fff8d2', { sw: 0.5 })); pool(c, x + dir * 150 * s, y - 2, 46 * s, 6 * s); }
  return out;
}
// Trash at the curb: piles of black and clear bags.
function trashPile(c, x, y, s, big = false) {
  const r = c.r;
  let out = '';
  if (has('trash-pile')) out += prop('trash-pile', x, y, s, { flip: r.chance(0.5) });
  else out += scaled(x, y, s, () => [-18, 0, 18].map(dx => ellipse(dx, -12, 13, 13, P.dark, { sw: 1 })).join(''));
  if (big) {
    const bag = n => (has(n) ? prop(n, 0, 0, 1) : '');
    out += (has('trashbag') ? prop('trashbag', x - 36 * s, y + 2, s * 1.3) : '') + (has('recycling-bag') ? prop('recycling-bag', x + 38 * s, y + 1, s * 1.2) : '') + bag('');
  }
  return out;
}
// Comic smell lines drifting from (x,y) toward dir, length len; drawn as double-stroked ribbons with curls.
function aromaLines(x, y, len, dir = 1, s = 1, r) {
  let out = '';
  for (let k = 0; k < 3; k++) {
    const y0 = y + (k - 1) * 13 * s, amp = 6 * s, n = 5;
    let d = `M${x} ${y0}`;
    for (let i = 1; i <= n; i++) {
      const xi = x + dir * (len * i) / n, yi = y0 - (i * 7 + k * 3) * s * 0.9;
      d += `Q${(x + dir * (len * (i - 0.5)) / n).toFixed(1)} ${(yi + (i % 2 ? -amp : amp)).toFixed(1)} ${xi.toFixed(1)} ${yi.toFixed(1)}`;
    }
    const ex = x + dir * len, ey = y0 - (n * 7 + k * 3) * s * 0.9;
    d += `q${dir * 6 * s} ${-6 * s} ${dir * 2 * s} ${-9 * s}q${-dir * 4 * s} -1 ${-dir * 2 * s} ${3 * s}`;
    out += path(d, 'none', { stroke: INK, sw: 3 * s, op: 0.8 }) + path(d, 'none', { stroke: '#fbf1d8', sw: 1.6 * s });
    if (r) out += path(`M${ex + dir * 10 * s} ${ey + 6 * s}q${dir * 3 * s} ${-3 * s} ${dir * 6 * s} 0t${dir * 6 * s} 0`, 'none', { stroke: INK, sw: 1.2 * s, op: 0.7 });
  }
  return out;
}

// The waiting line: single file, every age, carts and empty bags, a few on folding stools, some talking.
// spots: [{ x, y, s, face }], nearest the door first. Returns { far, near } split at yCut (near goes in front).
function queueLine(c, spots) {
  const r = c.r;
  const figs = spots.map((sp, i) => {
    const age = r.pick(['elder', 'old', 'middle', 'middle', 'adult', 'adult', 'young', 'teen', 'elder', 'adult', 'child']);
    const g = r.pick(['f', 'f', 'm']);
    const fix = { g, age };
    const roll = r();
    if (g === 'f' && roll < 0.42) Object.assign(fix, { headwear: 'hijab', headC: r.pick([P.navy, P.plum, P.white, P.dark, '#2f6b4a', P.rose, P.sand]) });
    if (g === 'f' && roll > 0.42 && roll < 0.62) Object.assign(fix, { topKind: 'tunic', botKind: 'pants', headwear: r.chance(0.6) ? 'wrap' : 'none' });
    if (g === 'm' && roll < 0.35) Object.assign(fix, { topKind: 'kurta', botKind: 'pants', top: r.pick([P.white, P.cream, P.sky, P.gray, P.sand]), headwear: r.chance(0.5) ? 'kufi' : 'none' });
    if (age === 'elder' || age === 'old') fix.outer = r.pick(['cardigan', 'coat', 'none', 'puffer']);
    let look;
    try { look = makeLook(r, fix); } catch { look = c.extra(); }
    const kid = age === 'child';
    const stool = !kid && (age === 'elder' || age === 'old' ? r.chance(0.4) : r.chance(0.08));
    const carry = kid ? null : r.pick(['cart', 'cart', 'reusable-bag', 'tote', 'plastic-bag', null, 'reusable-bag', 'cart']);
    const talk = i > 0 && r.chance(0.28);
    return { sp, look, stool, carry, talk };
  });
  const draw = ({ sp, look, stool, carry, talk }) => {
    const { x, y, s } = sp;
    let out = '';
    const face = talk ? -sp.face : sp.face;
    try {
      if (stool) {
        out += line(x - 8 * s, y, x + 7 * s, y - 30 * s, { sw: 1.4 * Math.min(1, s), stroke: P.steel }) + line(x + 8 * s, y, x - 7 * s, y - 30 * s, { sw: 1.4 * Math.min(1, s), stroke: P.steel }) + rect(x - 10 * s, y - 33 * s, 20 * s, 3.4 * s, r.pick([P.navy, P.red, P.green, P.dark]), { sw: 0.8 });
        if (carry === 'cart' && has('cart')) out += prop('cart', x + face * 20 * s, y, s);
        out += person(look, { x, y, s, pose: 'sit', face, arm: r.pick(['lap', 'crossed', 'lap']), expression: talk ? 'talk' : r.pick(['neutral', 'tired', 'neutral']) });
      } else {
        out += person(look, { x, y, s, pose: 'stand', face, carry: carry || undefined, arm: talk ? r.pick(['out', 'hip', 'crossed']) : carry ? undefined : r.pick(['crossed', 'pockets', 'phone', 'down', 'back']), expression: talk ? r.pick(['talk', 'laugh', 'smile']) : r.pick(['neutral', 'tired', 'neutral', 'worried']) });
      }
    } catch (e) { out += ''; }
    return out;
  };
  // painted far to near
  return figs.slice().sort((a, b) => a.sp.y - b.sp.y).map(draw).join('');
}

// Fall leaves, rain puddles, snow on a sidewalk band.
function groundWx(c, x0, y0, x1, y1, n = 26) {
  const r = c.r, sn = c.opts.season || (c.wx === 'snow' ? 'winter' : 'fall');
  let s = '';
  if (sn === 'fall' && c.wx !== 'snow') for (let i = 0; i < n; i++) { const lx = r.range(x0, x1), ly = r.range(y0, y1); s += ellipse(lx, ly, 2.2, 1.2, r.pick([P.orange, P.mustard, P.rust, P.yellow, '#a8562a']), { sw: 0.4, tf: `rotate(${r.int(-60, 60)} ${lx.toFixed(1)} ${ly.toFixed(1)})` }); }
  if (c.wx === 'rain') for (let i = 0; i < 6; i++) s += ellipse(r.range(x0 + 10, x1 - 10), r.range(y0 + 4, y1 - 2), r.range(10, 24), 2, '#c9d4d8', { sw: 0, op: 0.75 });
  if (c.wx === 'snow') s += rect(x0, y1 - 6, x1 - x0, 7, '#f4f6f6', { sw: 0, rx: 3 }) + rect(x0, y0, x1 - x0, 3, '#f4f6f6', { sw: 0 });
  for (let i = 0; i < n / 3; i++) s += circle(r.range(x0, x1), r.range(y0, y1), r.range(0.6, 1.2), '#8f8a80', { sw: 0, op: 0.5 }); // old gum
  return s;
}

// The shop list, signs and indices.
function plan(c) {
  const o = c.opts, r = c.r;
  let shops = Array.isArray(o.shops) && o.shops.length ? o.shops.slice(0, 7) : ['grocery', 'grill', 'sweets', 'travel', 'phone'];
  const signs = o.signs || [];
  const corner = !!o.corner;
  const qn = Math.max(0, Math.min(30, o.queue | 0));
  const qAt = o.queueAt ?? (corner ? shops.length - 1 : Math.max(0, shops.indexOf('grocery')));
  const aroma = o.aroma ?? -1;
  return { shops, signs, corner, qn, qAt, aroma };
}

// ---- the three views ----------------------------------------------------------------
function viewStorefronts(c) {
  const o = c.opts, r = c.r, { shops, signs, corner, qn, qAt, aroma } = plan(c);
  const quiet = o.traffic === 'quiet';
  const Y0 = 228, CX = 322, end = corner ? CX : 412, bus = o.bus || 'none';
  let back = sky(c, 0, 0, 400, 150), front = '';
  // behind the low buildings: a new mid-rise going up, and treetops turning
  const towers = quiet ? r.int(0, 1) : r.int(1, 2);
  for (let i = 0; i < towers; i++) {
    const tx = r.range(20, 300), tw = r.range(60, 90), ttop = r.range(10, 40), col = r.pick(['#c8ccd0', '#d9d6cf', '#b8c4c8']);
    back += rect(tx, ttop, tw, 160, col, { sw: 1.1 });
    for (let y = ttop + 6; y < 150; y += 14) for (let x = tx + 4; x < tx + tw - 8; x += 12) { const on = c.dark && r.chance(0.4); back += rect(x, y, 9, 9, on ? P.glow : mix(col, P.slate, 0.5), { sw: 0 }); if (on) c.hole(rect(x, y, 9, 9, '#000', { sw: 0 })); }
    if (r.chance(0.5) && !c.dark && !quiet) back += line(tx + tw * 0.7, ttop, tx + tw * 0.7, ttop - 40, { sw: 1.6, stroke: P.mustard }) + line(tx + tw * 0.7 - 50, ttop - 38, tx + tw * 0.7 + 22, ttop - 38, { sw: 1.4, stroke: P.mustard }); // a tower crane
  }
  const sn = o.season || (c.wx === 'snow' ? 'winter' : 'fall');
  if (sn !== 'winter') for (let i = 0; i < 5; i++) back += circle(r.range(0, 400), r.range(108, 128), r.range(10, 18), sn === 'fall' ? r.pick([P.orange, P.mustard, P.rust, mix(P.green, P.mustard, 0.5)]) : P.green, { sw: 1.1 });
  // the corner gap: the cross street running away from us toward VP
  const VP = [382, 150], toVP = ([x, y], t) => [x + (VP[0] - x) * t, y + (VP[1] - y) * t];
  const CB = [CX + 18, 284]; // where the cross street's curb meets the avenue's
  if (corner) {
    back += rect(CX, 140, 92, 160, mix(P.concrete, P.white, 0.2), { sw: 0 });
    // far side of the cross street: a building face receding, a street tree
    back += poly([[420, Y0], toVP([420, Y0], 0.8), toVP([420, 70], 0.8), [420, 70]], mix(P.brick, P.sand, 0.4), { sw: 1 }) + shade(380, 70, 40, 160, 'brick', 0.25);
    for (const t of [0.1, 0.3, 0.48]) { const a = toVP([420, 112], t), b2 = toVP([420, 112], t + 0.08); back += poly([a, b2, [b2[0], b2[1] + 24 * (1 - t - 0.08)], [a[0], a[1] + 24 * (1 - t)]], '#3d4656', { sw: 0.7 }); }
    // the cross street's roadway and near sidewalk
    back += poly([CB, [470, 284], toVP([470, 284], 0.96), toVP(CB, 0.96)], ROAD, { sw: 0 });
    back += poly([[CX, Y0], toVP([CX, Y0], 0.96), toVP(CB, 0.96), CB], mix(P.concrete, P.white, 0.2), { sw: 0 }) + line(...CB, ...toVP(CB, 0.96), { sw: 1 });
    for (const t of [0.25, 0.5, 0.7]) { const a = toVP([CX, Y0], t), b2 = toVP(CB, t); back += line(a[0], a[1], b2[0], b2[1], { sw: 0.6, op: 0.4 }); }
    const tb = toVP([CB[0] - 4, CB[1] - 4], 0.5);
    if (sn !== 'winter') back += capsule([tb, [tb[0], tb[1] - 46]], 2.4, P.woodDark) + circle(tb[0] - 5, tb[1] - 52, 14, sn === 'fall' ? P.orange : P.green, { sw: 1 }) + circle(tb[0] + 8, tb[1] - 46, 11, sn === 'fall' ? P.mustard : P.green, { sw: 1 });
    // the corner building's side wall along the cross street
    back += poly([[CX, Y0], toVP([CX, Y0], 0.5), toVP([CX, 96], 0.5), [CX, 96]], mix(P.brick, P.dark, 0.15), { sw: 1.1 }) + shade(CX, 96, 40, 130, 'brick', 0.3);
    for (const t of [0.1, 0.28]) { const a = toVP([CX, 116], t), b2 = toVP([CX, 116], t + 0.1); back += poly([a, b2, [b2[0], b2[1] + 26 * (1 - t - 0.1)], [a[0], a[1] + 26 * (1 - t)]], '#3d4656', { sw: 0.6 }); }
    // rowhouses further up the block
    const rb = [toVP([CX, Y0], 0.5), toVP([CX, Y0], 0.85), toVP([CX, 120], 0.85), toVP([CX, 120], 0.5)];
    back += poly(rb, mix(P.sand, P.brick, 0.3), { sw: 0.9 });
  }
  // the row of buildings
  const ws = widths(shops, end + 12);
  let x = -12;
  const doors = [];
  shops.forEach((k, i) => {
    const b = spec(c, k, signs[i], ws[i], { pantry: k === 'grocery' && (o.pantry ?? (qn > 0 && i === qAt)), ...(qn > 0 && i === qAt ? { doorLeft: i < shops.length - 1 } : {}) });
    const p = placeFlat(c, b, x, Y0, 1);
    back += p.svg; doors.push(p.door);
    if (i > 0) back += line(x, Y0 - 100, x, Y0, { sw: 1.6 });
    x += ws[i];
  });
  // sidewalk, curb, the road (a sliver of painted bus lane on the avenue)
  const sx1 = corner ? CB[0] : 404;
  back += poly([[-2, Y0], [corner ? CX : 404, Y0], [sx1, 282], [-2, 282]], mix(P.concrete, P.white, 0.25), { sw: 0 }) + line(-2, Y0, corner ? CX : 402, Y0, { sw: 1.3 });
  for (let sx = 30; sx < (corner ? CX : 410); sx += 58) back += line(sx, Y0, sx - 14, 282, { sw: 0.8, op: 0.4 });
  const cd = shops.findIndex((k, i) => !['grocery', 'house', 'new-building', 'torta-shop'].includes(k) && i !== qAt);
  if (cd >= 0 && !quiet) { const cx = doors[cd] + 18; back += rect(cx - 16, 238, 15, 18, '#8f9496', { sw: 1 }) + rect(cx, 238, 15, 18, '#8f9496', { sw: 1 }) + shade(cx - 16, 238, 31, 18, 'cross', 0.6); }
  back += groundWx(c, 0, Y0 + 4, corner ? CX : 400, 280);
  back += rect(-2, 282, sx1 + 2, 5, P.gray, { sw: 1.2 });
  if (quiet) back += rect(-2, 287, 404, 13, ROAD, { sw: 0 }) + shade(-2, 287, 404, 13, 'dots', 0.3);
  else back += rect(-2, 287, 404, 13, BUSRED, { sw: 0 }) + shade(-2, 287, 404, 13, 'dots', 0.3) + line(-2, 298, 404, 298, { stroke: P.white, sw: 1.6 });
  if (corner) {
    // the curb ramp with its yellow tactile pad, the crosswalk across the cross street
    back += poly([[CX + 2, 266], [CB[0] - 2, 266], [CB[0] + 4, 287], [CX - 4, 287]], mix(P.concrete, P.white, 0.1), { sw: 0.9 }) + rect(CX + 2, 276, CB[0] - CX - 4, 8, P.yellow, { sw: 0.8 }) + shade(CX + 2, 276, CB[0] - CX - 4, 8, 'dots', 0.7);
    back += poly([[CB[0] - 4, 236], [412, 236], [412, 300], [CB[0] + 4, 300]], ROAD, { sw: 0 }) + shade(CB[0], 236, 412 - CB[0], 64, 'dots', 0.25);
    for (let y = 242; y < 298; y += 10) back += rect(CB[0] + 8, y, 404 - CB[0], 5, P.white, { sw: 0, op: 0.9 });
  }
  // the streetlamp and, when asked, the bus stop
  back += lamp(c, 22, 286, 0.95, 1);
  if (bus === 'stop' && has('bus-stop-pole')) back += prop('bus-stop-pole', 286, 284, 0.95);
  // the waiting line: from the door along the shop fronts, then around the corner and up the cross street
  if (qn > 0) {
    const spots = [];
    const d0 = doors[qAt] ?? 200;
    // from the last shop the line runs back down the block; otherwise toward the corner and around it
    const left = qAt >= shops.length - 1 || (!corner && d0 > 260);
    let qx = d0 + (left ? -14 : 14), j = 0;
    for (let i = 0; i < qn; i++) {
      if (left) { if (qx < -14) break; spots.push({ x: qx, y: 232 + (i % 2) * 1.5, s: 1.02, face: 1 }); qx -= 29; continue; }
      if (qx < (corner ? CX + 2 : 420)) { spots.push({ x: qx, y: 232 + (i % 2) * 1.5, s: 1.02, face: -1 }); qx += 29; continue; }
      if (!corner) break;
      j++;
      const t = 1 - 1 / (1 + 0.16 * j), p = toVP([CX + 7, 238], t);
      spots.push({ x: p[0], y: p[1], s: 1.02 * (1 - t), face: 0 });
    }
    back += queueLine(c, spots);
    // the pantry's hand-lettered board at the head of the line
    if (shops[qAt] === 'grocery' && o.pantry !== false) {
      const bx = d0 + (left ? 18 : -18), by = 252;
      back += poly([[bx - 15, by], [bx - 12, by - 34], [bx + 12, by - 34], [bx + 15, by]], P.woodDark, { sw: 1 }) + rect(bx - 11, by - 32, 22, 26, '#fbf6e4', { sw: 0.8 });
      back += text(bx, by - 24, 'FOOD', { size: 6.4, fill: P.blue, font: HAND }) + text(bx, by - 17.5, 'PANTRY', { size: 6.4, fill: P.blue, font: HAND }) + text(bx, by - 10.5, 'TUESDAY', { size: 5.6, fill: P.red, font: HAND });
    }
  }
  // the mailbox on the sidewalk by the curb
  const mbx = corner ? 300 : 330;
  if (o.mailbox) back += has('mailbox') ? prop('mailbox', mbx, 268, 1.28) : rect(mbx - 16, 180, 32, 88, P.navy, { sw: 1.3, rx: 8 });
  // front layer: trash at the curb and corner, the corner pole, buses, the smell of the grill
  const tr = Math.max(0, Math.min(3, o.trash | 0));
  if (tr >= 1) front += trashPile(c, corner ? 296 : 360, 292, 1.15, tr >= 3);
  if (tr >= 2) front += trashPile(c, 50, 294, 1.1);
  if (tr >= 3) front += trashPile(c, 160, 298, 0.9) + (has('trashbag') ? prop('trashbag', 206, 298, 1.4) : '');
  if (corner) front += cornerPole(c, CX + 20, 297, 1.02) + (has('corner-trash-basket') && !(qn > 0) ? prop('corner-trash-basket', CX - 8, 298, 0.9) : '');
  if (aroma >= 0 && doors[aroma] != null) { const dir = doors[aroma] > 240 ? -1 : 1; front += aromaLines(doors[aroma] + dir * 6, Y0 - 62, 110, dir, 0.85, r); }
  if (bus === 'passing') {
    front += busSide(c, -14, 316, 1.16, o.route || 'B96', { flip: true });
    for (let i = 0; i < 6; i++) front += line(236 + r.range(0, 8), 120 + i * 30, 290 + r.range(0, 30), 120 + i * 30, { sw: 1.6, op: 0.7 });
  } else if (bus === 'stop') front += busSide(c, 300 + 220, 318, 1.1, o.route || 'B96', { flip: true });
  front += precip(c);
  // slots
  const pass = bus === 'passing', stop = bus === 'stop';
  const dq = doors[o.door ?? (aroma >= 0 ? aroma : qn > 0 ? qAt : Math.max(0, shops.findIndex(k => k !== 'house' && k !== 'new-building')))] ?? 160;
  const slots = pass ? {
    left: { x: 262, y: 274, s: 1.8 }, center: { x: 306, y: 278, s: 1.85 }, right: { x: 350, y: 274, s: 1.8 },
    'back-left': { x: 270, y: 242, s: 1.42 }, 'back-center': { x: 318, y: 244, s: 1.42 }, 'back-right': { x: 370, y: 242, s: 1.42 },
  } : {
    left: { x: 110, y: 274, s: 1.8 }, center: { x: 200, y: 278, s: 1.85 }, right: { x: stop ? 262 : 290, y: 274, s: 1.8 },
    'back-left': { x: 80, y: 242, s: 1.42 }, 'back-center': { x: 200, y: 244, s: 1.42 }, 'back-right': { x: stop ? 268 : 312, y: 242, s: 1.42 },
  };
  slots['at-door'] = { x: Math.max(14, Math.min(386, dq)), y: 236, s: 1.36, face: 0 };
  slots['at-corner'] = corner ? { x: CX + 6, y: 272, s: 1.76, face: -1 } : { x: 376, y: 272, s: 1.78, face: -1 };
  if (o.mailbox) slots['at-mailbox'] = { x: mbx - 26, y: 274, s: 1.8, face: 1 };
  slots.curb = { x: pass ? 300 : 240, y: 282, s: 1.86 };
  const crowd = (pass ? [{ x: 260, y: 236, s: 1.32 }, { x: 384, y: 238, s: 1.34 }, { x: 290, y: 252, s: 1.55 }, { x: 386, y: 266, s: 1.72 }]
    : [{ x: 30, y: 236, s: 1.32 }, { x: 250, y: 236, s: 1.32 }, { x: 140, y: 238, s: 1.34 }, { x: 360, y: 240, s: 1.36 }, { x: 60, y: 256, s: 1.58 }, { x: 330, y: 258, s: 1.6 }, { x: 160, y: 260, s: 1.62 }, { x: 240, y: 262, s: 1.66 }, { x: 18, y: 286, s: 1.92 }, { x: 384, y: 290, s: 1.95 }]);
  return { back, front, slots, crowd };
}

function viewAcross(c) {
  const o = c.opts, r = c.r, { shops, signs, corner, qn, qAt, aroma } = plan(c);
  const Yf = 172, k = 0.6, end = corner ? 330 : 412, bus = o.bus || 'none';
  let back = sky(c, 0, 0, 400, 112), front = '';
  // the far side's row
  const ws = widths(shops, (end + 12) / k);
  let x = -12;
  const doors = [];
  shops.forEach((kind, i) => {
    const b = spec(c, kind, signs[i], ws[i], { pantry: kind === 'grocery' && (o.pantry ?? (qn > 0 && i === qAt)), ...(qn > 0 && i === qAt ? { doorLeft: true } : {}) });
    const p = placeFlat(c, b, x, Yf, k);
    back += p.svg; doors.push(p.door);
    x += ws[i] * k;
  });
  const VP = [366, 120], toVP = ([px, py], t) => [px + (VP[0] - px) * t, py + (VP[1] - py) * t];
  if (corner) {
    back += rect(330, 60, 82, Yf - 60, mix(c.T.sky[1], P.concrete, 0.5), { sw: 0 });
    back += poly([[412, Yf], toVP([412, Yf], 0.6), toVP([412, 70], 0.6), [412, 70]], mix(P.brick, P.sand, 0.45), { sw: 1 }) + shade(380, 70, 32, 100, 'brick', 0.25);
    back += poly([[330, Yf], toVP([330, Yf], 0.5), toVP([330, 90], 0.5), [330, 90]], mix(P.brick, P.dark, 0.15), { sw: 1 }) + shade(330, 90, 20, 82, 'brick', 0.3);
    back += poly([[340, Yf + 8], [410, Yf + 8], toVP([410, Yf + 8], 0.8), toVP([340, Yf + 8], 0.8)], ROAD, { sw: 0 });
  }
  // far sidewalk and curb, the avenue with its bus lanes, the near curb and sidewalk
  back += rect(-2, Yf, 404, 9, mix(P.concrete, P.white, 0.2), { sw: 0 }) + line(-2, Yf, 402, Yf, { sw: 1 }) + rect(-2, Yf + 9, 404, 3, P.gray, { sw: 0.9 });
  if (corner) back += rect(332, Yf - 1, 80, 13, ROAD, { sw: 0 });
  back += rect(-2, 184, 404, 66, ROAD, { sw: 0 }) + shade(-2, 184, 404, 66, 'dots', 0.3);
  back += rect(-2, 184, 404, 13, BUSRED, { sw: 0 }) + rect(-2, 232, 404, 18, BUSRED, { sw: 0 });
  back += line(-2, 197, 402, 197, { stroke: P.white, sw: 1.2 }) + line(-2, 232, 402, 232, { stroke: P.white, sw: 1.4 });
  back += line(-2, 213, 402, 213, { stroke: P.yellow, sw: 1.2 }) + line(-2, 215.5, 402, 215.5, { stroke: P.yellow, sw: 1.2 });
  for (let lx = 10; lx < 400; lx += 46) back += rect(lx, 222.5, 20, 1.6, P.white, { sw: 0 });
  back += text(120, 246, 'BUS ONLY', { size: 13, fill: P.white, ls: 2, font: HELV, weight: 700, op: 0.85 });
  if (corner) {
    // the crosswalk across the avenue, bars running toward the far corner
    for (let i = 0; i < 6; i++) { const bx = 344 + i * 11; back += poly([[bx, 250], [bx + 6, 250], toVP([bx + 6, 250], 0.5), toVP([bx, 250], 0.5)], P.white, { sw: 0, op: 0.85 }); }
    back += cornerPole(c, 336, Yf + 4, 0.42);
  }
  // traffic: a van double-parked on the far side, cars, the bus
  if (o.traffic !== 'quiet') {
    back += carSide(c, r.range(60, 160), 196, 0.5, r.pick([P.white, '#e8e4da', P.yellow]), { kind: 'van', flip: true, name: r.pick(['FRESH PRODUCE', 'HALAL MEAT', 'WHOLESALE', 'MOVING']), hazard: true });
    back += carSide(c, r.range(240, 300), 212, 0.52, r.pick(['#3a3d44', P.slate, P.white, P.navy]), { flip: true });
    if (bus !== 'passing') back += carSide(c, r.range(60, 340), 230, 0.6, r.pick([P.gray, P.brick, P.teal, P.yellow]), { kind: r.chance(0.4) ? 'van' : 'sedan', name: 'DELIVERY' });
  }
  if (bus === 'stop') back += busSide(c, 210, 197, 0.55, o.route || 'B96', { flip: true });
  // ambient people on the far sidewalk
  if (o.ambient !== false && qn === 0) for (let i = 0; i < 4; i++) {
    const ax = r.range(10, corner ? 320 : 390);
    if (bus === 'stop' && ax > 100 && ax < 330) continue;
    back += person(c.extra(), { x: ax, y: Yf + 6, s: 0.5, face: r.pick([1, -1, 0]), pose: r.pick(['stand', 'walk']) });
  }
  if (qn > 0) {
    const spots = [];
    let qx = (doors[qAt] ?? 200) + 10;
    for (let i = 0; i < qn; i++) {
      if (qx < (corner ? 334 : 410)) { spots.push({ x: qx, y: Yf + 6, s: 0.54, face: -1 }); qx += 13; continue; }
      if (!corner) break;
      const j = spots.filter(p => p.y < Yf + 5).length + 1, t = 1 - 1 / (1 + 0.15 * j), p = toVP([338, Yf + 6], t);
      spots.push({ x: p[0], y: p[1], s: 0.54 * (1 - t), face: 0 });
    }
    back += queueLine(c, spots);
  }
  if (aroma >= 0 && doors[aroma] != null) back += aromaLines(doors[aroma] + 3, Yf - 34, 70, 1, 0.55, r);
  if (bus === 'passing') {
    back += busSide(c, 190, 254, 0.94, o.route || 'B96', { doors: true });
  }
  // near curb and sidewalk
  back += rect(-2, 250, 404, 5, P.gray, { sw: 1.2 }) + rect(-2, 255, 404, 45, mix(P.concrete, P.white, 0.25), { sw: 0 }) + line(-2, 255, 402, 255, { sw: 1 });
  for (let sx = 40; sx < 410; sx += 70) back += line(sx, 255, sx - 4, 300, { sw: 0.8, op: 0.35 });
  back += groundWx(c, 0, 258, 400, 298, 18);
  if (corner) back += poly([[346, 255], [396, 255], [402, 270], [340, 270]], mix(P.concrete, P.white, 0.1), { sw: 0.9 }) + rect(352, 256, 38, 7, P.yellow, { sw: 0.8 }) + shade(352, 256, 38, 7, 'dots', 0.7);
  back += lamp(c, 22, 262, 0.95, 1);
  if (o.mailbox) back += has('mailbox') ? prop('mailbox', 316, 262, 1.4) : '';
  if (bus === 'stop' && has('bus-stop-pole')) back += prop('bus-stop-pole', 150, Yf + 8, 0.5);
  // a street tree at the near curb: its canopy frames the top of the panel
  const sn = o.season || (c.wx === 'snow' ? 'winter' : 'fall');
  back += rect(360, 258, 34, 6, '#6b5a48', { sw: 1 }) + capsule([[377, 262], [379, 150], [374, 60]], 6, mix(P.woodDark, P.gray, 0.3));
  if (sn !== 'winter') front += circle(352, 24, 34, P.orange, { sw: 1.4 }) + circle(392, 40, 30, P.mustard, { sw: 1.4 }) + circle(380, 0, 30, mix(P.orange, P.rust, 0.5), { sw: 1.4 }) + shade(330, -10, 80, 80, 'dots', 0.2);
  else front += line(377, 62, 340, 10, { sw: 2 }) + line(377, 62, 400, 8, { sw: 2 });
  const tr = Math.max(0, Math.min(3, o.trash | 0));
  if (tr >= 1) front += trashPile(c, 300, 266, 1.0, tr >= 3);
  if (tr >= 2) front += trashPile(c, 60, 268, 1.0);
  if (tr >= 3) back += trashPile(c, 40, Yf + 10, 0.5) + trashPile(c, 300, Yf + 10, 0.5);
  front += precip(c);
  const dq = doors[o.door ?? (aroma >= 0 ? aroma : qn > 0 ? qAt : 0)] ?? 200;
  const slots = {
    left: { x: 110, y: 284, s: 1.76 }, center: { x: 200, y: 288, s: 1.82 }, right: { x: 290, y: 284, s: 1.76 },
    'back-left': { x: 74, y: 262, s: 1.42 }, 'back-center': { x: 186, y: 263, s: 1.42 }, 'back-right': { x: 262, y: 262, s: 1.42 },
    'across-street': { x: 200, y: Yf + 6, s: 0.55 }, 'at-door': { x: dq, y: Yf + 5, s: 0.55, face: 0 },
    'at-corner': corner ? { x: 368, y: 278, s: 1.72, face: -1 } : { x: 360, y: 280, s: 1.74 },
    curb: { x: 230, y: 256, s: 1.42 },
  };
  if (o.mailbox) slots['at-mailbox'] = { x: 290, y: 270, s: 1.6, face: 1 };
  const crowd = [{ x: 60, y: Yf + 6, s: 0.52 }, { x: 250, y: Yf + 6, s: 0.52 }, { x: 150, y: Yf + 6, s: 0.52 }, { x: 30, y: 262, s: 1.42 }, { x: 330, y: 264, s: 1.44 }, { x: 150, y: 270, s: 1.55 }, { x: 240, y: 274, s: 1.62 }, { x: 40, y: 290, s: 1.86 }, { x: 340, y: 294, s: 1.9 }];
  return { back, front, slots, crowd };
}

function viewDown(c) {
  const o = c.opts, r = c.r, { shops, signs, corner, qn, qAt, aroma } = plan(c);
  const vx = 210, vy = 126, E = 90, F = 300, bus = o.bus || 'none';
  const XR = 170, XRc = -120, XLc = -620, XL = -800;
  const gp = (X, s) => [vx + X * s, vy + E * s];
  const S = Z => F / Z;
  let back = sky(c, 0, 0, 400, vy + 4, { skyline: false }), front = '';
  // distant buildings at the end of the avenue
  for (let i = 0; i < 9; i++) { const bx = vx - 60 + i * 14 + r.range(-4, 4), bh = r.range(8, 30); back += rect(bx, vy - bh, 13, bh + 2, mix(c.T.sky[1], P.slate, r.range(0.3, 0.55)), { sw: 0.6 }); }
  // the ground: road (with bus lanes) and both sidewalks, all running to the vanishing point
  const sNear = 2.4, gq = (X1, X2, col, s1 = sNear, s2 = 0.004) => poly([gp(X1, s1), gp(X2, s1), gp(X2, s2), gp(X1, s2)].map(p => p.map(v => +v.toFixed(2))), col, { sw: 0 });
  back += gq(XL - 400, XR + 600, mix(P.concrete, P.white, 0.2));
  back += gq(XLc, XRc, ROAD) + gq(XRc - 150, XRc, BUSRED) + gq(XLc, XLc + 150, BUSRED);
  back += c.clip(poly([gp(XLc, sNear), gp(XRc, sNear), [vx, vy]], '#fff', { sw: 0 }), shade(0, vy, 400, 180, 'dots', 0.3));
  const lineAt = (X, col, sw, dash) => line(...gp(X, sNear), vx + X * 0.004, vy, { stroke: col, sw, dash });
  back += lineAt(XRc - 150, P.white, 1.2) + lineAt(XLc + 150, P.white, 0.8) + lineAt(-366, P.yellow, 1) + lineAt(-376, P.yellow, 1);
  for (let Z = 260; Z < 4000; Z *= 1.32) { const a = gp(-250, S(Z)), b = gp(-250, S(Z * 1.12)); back += line(a[0], a[1], b[0], b[1], { stroke: P.white, sw: 1.4 * S(Z) + 0.3 }); const a2 = gp(-500, S(Z)), b2 = gp(-500, S(Z * 1.12)); back += line(a2[0], a2[1], b2[0], b2[1], { stroke: P.white, sw: 1.2 * S(Z) + 0.3 }); }
  back += line(...gp(XRc, sNear), vx + XRc * 0.004, vy, { sw: 1.2 }) + line(...gp(XLc, sNear), vx + XLc * 0.004, vy, { sw: 0.9 });
  // painted BUS ONLY in the lane ahead, foreshortened
  { const s1 = S(390); const p = gp(-200, s1); back += `<g transform="translate(${p[0].toFixed(1)} ${p[1].toFixed(1)}) scale(${(s1 * 0.95).toFixed(3)} ${(s1 * 0.42).toFixed(3)})">${text(0, 0, 'BUS ONLY', { size: 26, fill: P.white, font: HELV, weight: 700, op: 0.85 })}</g>`; }
  // sidewalk joints running away from us and across
  for (const X of [-40, 40, 120]) back += line(...gp(X, sNear), vx + X * 0.004, vy, { sw: 0.7, op: 0.3 });
  for (let Zj = 170; Zj < 2400; Zj *= 1.18) { const s1 = S(Zj); back += line(...gp(XRc, s1), ...gp(XR, s1), { sw: 0.6, op: 0.3 }); }
  back += groundWx(c, 230, 220, 400, 298, 20);
  // the right-hand row, nearest first; then filler buildings to the horizon
  const wallMap = (X, Zn, Zf, w, flip) => (u, y) => { const Z = flip ? Zn + (Zf - Zn) * (u / w) : Zf - (Zf - Zn) * (u / w), s = F / Z; return [vx + X * s, vy + (E + y) * s]; };
  const DK = 2.3;
  const FILL = ['grocery', 'grill', 'phone', 'travel', 'sweets', 'pharmacy', 'deli', 'new-building', 'grill', 'grocery'];
  const right = [];
  let Z = 240, gapZ = null;
  shops.forEach((k, i) => { const w = k === 'new-building' ? 130 : k === 'house' ? 105 : 84; right.push({ k, w, Zn: Z, Zf: Z + w * DK, name: signs[i], i }); Z += w * DK; });
  if (corner) { gapZ = Z; Z += 520; }
  while (Z < 4200) { const k = r.pick(FILL), w = k === 'new-building' ? 130 : 84; right.push({ k, w, Zn: Z, Zf: Z + w * DK * 1.5, filler: true }); Z += w * DK * 1.5; }
  const left = [];
  Z = 900;
  while (Z < 4200) { const k = r.pick(FILL), w = k === 'new-building' ? 130 : 84; left.push({ k, w, Zn: Z, Zf: Z + w * DK * 1.3 }); Z += w * DK * 1.3; }
  if (corner) for (const b of left) if (b.Zf > gapZ && b.Zn < gapZ + 520) b.skip = true;
  // far side of the avenue (left), far to near
  for (const L of left.slice().reverse()) {
    if (L.skip) continue;
    const b = spec(c, L.k, null, L.w, { doorLeft: r.chance(0.5) });
    back += placeWall(c, b, wallMap(XL, L.Zn, L.Zf, L.w, true)).svg;
  }
  if (corner) {
    // the cross street: the next block's side wall facing us across it, crosswalks
    const s1 = S(gapZ + 520), s0 = S(gapZ);
    for (const [X0, X1] of [[XR, XR + 900], [XL - 900, XL]]) { const a = [vx + X0 * s1, vy + E * s1], b2 = [vx + X1 * s1, vy + (E - 180) * s1]; back += rect(Math.min(a[0], b2[0]), b2[1], Math.abs(b2[0] - a[0]), a[1] - b2[1], mix(P.brick, P.sand, 0.3), { sw: 1 }) + shade(Math.min(a[0], b2[0]), b2[1], Math.abs(b2[0] - a[0]), a[1] - b2[1], 'brick', 0.3); }
    back += poly([gp(XRc, s0), gp(XR + 900, s0), gp(XR + 900, s1), gp(XRc, s1)], ROAD, { sw: 0 }) + poly([gp(XL - 900, s0), gp(XLc, s0), gp(XLc, s1), gp(XL - 900, s1)], ROAD, { sw: 0 });
    for (let i = 0; i < 6; i++) { const X = -90 + i * 42; back += poly([gp(X, S(gapZ + 40)), gp(X + 20, S(gapZ + 40)), gp(X + 20, S(gapZ + 480)), gp(X, S(gapZ + 480))], P.white, { sw: 0, op: 0.85 }); }
    for (let i = 0; i < 5; i++) { const z0 = gapZ + 60 + i * 50; back += poly([gp(XLc, S(z0)), gp(XRc, S(z0)), gp(XRc, S(z0 + 24)), gp(XLc, S(z0 + 24))], P.white, { sw: 0, op: 0.8 }); }
    const pp = gp(XRc + 20, s0);
    back += cornerPole(c, pp[0], pp[1], s0);
  }
  // vehicles in the lanes, far to near
  if (o.traffic !== 'quiet') {
    back += rearView(c, 'car', ...gp(-560, 0.2), 0.2, r.pick([P.white, P.slate, P.brick]), { front: true });
    back += rearView(c, 'car', ...gp(-310, 0.27), 0.27, r.pick([P.navy, P.gray, P.teal]));
    back += rearView(c, 'car', ...gp(-430, 0.42), 0.42, r.pick([P.yellow, P.white, '#3a3d44']), { front: true });
    back += rearView(c, 'van', ...gp(-190, 0.46), 0.46, r.pick([P.white, '#e8e4da']), { name: r.pick(['FRESH PRODUCE', 'HALAL MEAT', 'WHOLESALE']), hazard: true });
  }
  if (bus === 'stop') back += rearView(c, 'bus', ...gp(-195, 0.6), 0.6, P.white, { route: o.route || 'B96' });
  if (bus === 'passing') back += rearView(c, 'bus', ...gp(-200, 1.02), 1.02, P.white, { route: o.route || 'B96' });
  // streetlamps down the right curb
  for (let Zl = 2600; Zl > 480; Zl /= 1.7) { const sL = S(Zl), p = gp(XRc + 14, sL); back += lamp(c, p[0], p[1], sL, -1); }
  // the right-hand row, far to near
  const placed = [];
  for (const R of right.slice().reverse()) {
    const b = spec(c, R.k, R.name, R.w, { ...(R.filler ? {} : { pantry: R.k === 'grocery' && (o.pantry ?? (qn > 0 && R.i === qAt)) }), ...(qn > 0 && R.i === qAt ? { doorLeft: false } : {}) });
    const map = wallMap(XR, R.Zn, R.Zf, R.w, false);
    const p = placeWall(c, b, map);
    back += p.svg;
    placed[R.i ?? -1] = { R, door: p.door, map };
  }
  const doorAt = i => { const P0 = placed[i]; if (!P0) return null; const Zd = P0.R.Zf - (P0.R.Zf - P0.R.Zn) * (P0.door / P0.R.w); return { Z: Zd, s: S(Zd) }; };
  // trash and mailbox along the curb
  const tr = Math.max(0, Math.min(3, o.trash | 0));
  const curbProps = [];
  if (tr >= 1) curbProps.push([S(gapZ ? gapZ - 60 : 900), XRc + 50, 'trash']);
  if (tr >= 2) curbProps.push([S(520), XRc + 46, 'trash']);
  if (tr >= 3) curbProps.push([S(1500), XRc + 46, 'trash'], [S(1300), XLc - 50, 'trash']);
  if (o.mailbox) curbProps.push([1.22, XRc + 60, 'mailbox']);
  for (const [sP, X, what] of curbProps.sort((a, b) => a[0] - b[0])) {
    const p = gp(X, sP);
    back += what === 'trash' ? trashPile(c, p[0], p[1], sP * 1.1, tr >= 3) : has('mailbox') ? prop('mailbox', p[0], p[1], sP) : '';
  }
  // the waiting line along the facades, from the door down the block
  if (qn > 0) {
    const d = doorAt(qAt) || { Z: 1200, s: S(1200) };
    const spots = [];
    for (let i = 0; i < qn; i++) {
      const Zq = d.Z + 40 + i * 70;
      if (Zq > (gapZ ? gapZ - 20 : 4500)) break;
      const sq = S(Zq), p = gp(XR - 26, sq);
      spots.push({ x: p[0], y: p[1], s: sq, face: i % 4 === 3 ? -1 : 0 });
    }
    back += queueLine(c, spots);
  }
  if (aroma >= 0) { const d = doorAt(aroma); if (d) { const p = gp(XR - 6, d.s); front += aromaLines(p[0], p[1] - 60 * d.s, 140 * d.s + 30, -1, Math.max(0.4, d.s), r); } }
  // a near street tree's canopy at the top right; precipitation
  const sn = o.season || (c.wx === 'snow' ? 'winter' : 'fall');
  { const p = gp(XRc + 24, 2.3); back += rect(p[0] - 22, p[1] - 4, 44, 7, '#6b5a48', { sw: 1 }) + capsule([[p[0], p[1]], [p[0] + 2, p[1] - 200], [p[0] - 4, -10]], 7, mix(P.woodDark, P.gray, 0.3)); if (sn !== 'winter') front += circle(p[0] - 30, 4, 36, P.orange, { sw: 1.4 }) + circle(p[0] + 20, 20, 30, P.mustard, { sw: 1.4 }) + circle(p[0] - 70, -10, 30, mix(P.orange, P.rust, 0.4), { sw: 1.4 }) + shade(p[0] - 100, -20, 160, 70, 'dots', 0.2); }
  front += precip(c);
  const da = doorAt(o.door ?? (aroma >= 0 ? aroma : qn > 0 ? qAt : 1)) || { s: 0.7 };
  const dp = gp(XR - 22, da.s);
  const slots = {
    left: { x: 118, y: 288, s: 1.8 }, center: { x: 210, y: 292, s: 1.85 }, right: { x: 300, y: 286, s: 1.8 },
    'back-left': { x: 124, y: 250, s: 1.38 }, 'back-center': { x: 200, y: 248, s: 1.36 }, 'back-right': { x: 272, y: 246, s: 1.34 },
    'at-door': { x: dp[0], y: dp[1], s: da.s, face: 1 },
    'across-street': { x: 58, y: vy + E * 0.2, s: 0.2 },
    curb: { x: 70, y: 276, s: 1.66, face: 1 },
  };
  if (corner) { const p = gp(XRc + 40, S(gapZ - 20)); slots['at-corner'] = { x: p[0], y: p[1], s: S(gapZ - 20), face: 1 }; } else slots['at-corner'] = { x: 250, y: 226, s: 1.1, face: 1 };
  if (o.mailbox) { const p = gp(XRc + 100, 1.22); slots['at-mailbox'] = { x: p[0] + 6, y: p[1] + 2, s: 1.24, face: -1 }; }
  const crowd = [[0.42, 80], [0.5, -40], [0.62, 120], [0.75, -60], [0.9, 60], [1.08, -80], [1.2, 120], [1.5, -60], [1.62, 100], [1.95, 92]].map(([s, X]) => ({ x: vx + X * s, y: vy + E * s, s }));
  return { back, front, slots, crowd };
}

// ---- bases ------------------------------------------------------------------------------
export const bases = {
  // opts:
  //   view: 'storefronts' (square-on row, default) | 'across' (looking across the avenue) | 'down-the-avenue' (one-point perspective)
  //   shops: kinds left to right (down view: near to far): grill grocery sweets travel phone pharmacy deli for-rent
  //          new-building abandoned torta-shop house. signs: sign text per shop.
  //   aroma: index of a grill whose smell drifts out the door (-1 none). door: index for the 'at-door' slot.
  //   bus: 'none' | 'passing' | 'stop'; route ('B96'). trash: 0–3. mailbox: bool. corner: bool (right edge a street corner).
  //   queue: 0–30 people lined up outside shop queueAt (default the corner shop); pantry: the paper sign on a grocery.
  //   traffic: 'quiet' hides cars. season: fall (default) | summer | winter. ambient: false hides far-side people.
  'commercial-avenue': {
    label: 'Commercial avenue with storefronts',
    draw(c) {
      const v = c.opts.view;
      return v === 'across' ? viewAcross(c) : v === 'down-the-avenue' ? viewDown(c) : viewStorefronts(c);
    },
  },
};

export const locations = [
  { id: 'avenue-halal-grills', name: 'Halal grills and groceries on the avenue', hood: 'Brooklyn', borough: 'Brooklyn', base: 'commercial-avenue',
    opts: { view: 'storefronts', shops: ['grocery', 'grill', 'sweets', 'travel', 'phone'], signs: ['FRESH GROCERY & HALAL MEAT', 'KEBAB HOUSE', 'SWEETS & SNACKS', 'MONEY TRANSFER · TRAVEL', 'CELL PHONE & REPAIR'], aroma: 1, trash: 1 }, tags: ['street', 'shops'] },
  { id: 'avenue-grill-across', name: 'The grill across the avenue', hood: 'Brooklyn', borough: 'Brooklyn', base: 'commercial-avenue',
    opts: { view: 'across', shops: ['pharmacy', 'grill', 'grocery', 'sweets'], signs: ['FAMILY PHARMACY', 'HALAL GRILL', 'NEW FARM FRESH & HALAL MEAT', 'ROYAL SWEETS'], aroma: 1 }, tags: ['street', 'shops'] },
  { id: 'avenue-new-buildings', name: 'New apartment buildings on the avenue', hood: 'Brooklyn', borough: 'Brooklyn', base: 'commercial-avenue',
    opts: { view: 'down-the-avenue', shops: ['phone', 'new-building', 'grill', 'grocery', 'new-building', 'travel'], signs: ['MOBILE WORLD', '', 'CHARCOAL GRILL', 'SPICE BAZAAR GROCERY', '', 'TRAVEL & CARGO'], trash: 1 }, tags: ['street', 'shops'] },
  { id: 'avenue-corner-for-rent', name: 'Corner store for rent', hood: 'Brooklyn', borough: 'Brooklyn', base: 'commercial-avenue',
    opts: { view: 'storefronts', shops: ['phone', 'grill', 'pharmacy', 'for-rent'], signs: ['WIRELESS & MORE', 'TANDOORI GRILL & KEBAB', 'PHARMACY', 'DELI GROCERY'], corner: true, trash: 3 }, tags: ['street', 'shops'] },
  { id: 'avenue-bus-mailbox', name: 'Bus stopped at the corner by the mailbox', hood: 'Brooklyn', borough: 'Brooklyn', base: 'commercial-avenue',
    opts: { view: 'storefronts', shops: ['travel', 'sweets', 'grocery', 'deli'], bus: 'passing', mailbox: true, corner: true, trash: 1 }, tags: ['street', 'shops'] },
  { id: 'avenue-tuesday-line', name: 'Tuesday line at the corner grocery', hood: 'Brooklyn', borough: 'Brooklyn', base: 'commercial-avenue',
    opts: { view: 'storefronts', shops: ['phone', 'travel', 'grocery'], signs: ['CELL PHONE & REPAIR', 'MONEY TRANSFER · TRAVEL', 'FRESH GROCERY & HALAL MEAT'], corner: true, queue: 22, pantry: true }, tags: ['street', 'shops'] },
  { id: 'quiet-street-closed-storefront', name: 'Long-closed storefront on a quiet street', hood: 'Brooklyn', borough: 'Brooklyn', base: 'commercial-avenue',
    opts: { view: 'storefronts', shops: ['house', 'abandoned', 'house'], traffic: 'quiet' }, tags: ['street', 'shops'] },
  { id: 'quiet-street-torta-shop', name: 'The sandwich shop, years ago', hood: 'Brooklyn', borough: 'Brooklyn', base: 'commercial-avenue',
    opts: { view: 'storefronts', shops: ['house', 'torta-shop', 'house'], signs: ['', 'TORTAS', ''], traffic: 'quiet' }, tags: ['street', 'shops'] },
];
