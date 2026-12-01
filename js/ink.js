// ink.js — drawing primitives for the Canon.
// Every scene draws into a 400 x 300 box and returns an SVG string.
// Style: flat colour, one ink line weight, no gradients.

export const INK = '#27231f';
export const PAPER = '#f4ecd8';

// Spot colours. Scenes should draw from these rather than inventing new ones.
export const P = {
  brick: '#b5533c', rust: '#c8713f', red: '#c2412f', orange: '#e08a3c',
  mustard: '#d9a441', yellow: '#ecc94b', sand: '#e2cfa5', cream: '#f1e6c8',
  white: '#fbf7ea', olive: '#8a8b4f', sage: '#a9b89a', green: '#5c8a5a',
  teal: '#3f7f7a', sea: '#7fb0a8', sky: '#a9cbd6', blue: '#4b77a8',
  slate: '#5d6b78', navy: '#2d3c58', plum: '#6d4a63', rose: '#d39a92',
  pink: '#e8c3b5', gray: '#b9b3a6', steel: '#9aa5ab', concrete: '#cfc8b8',
  dark: '#4a443e', wood: '#a9774d', woodDark: '#7a5234', glow: '#ffe9a0',
};
export const SKIN = ['#f3d3b8', '#e6b790', '#cf9a6c', '#b07a4f', '#8a5a3a', '#5e3d28'];
export const HAIRC = ['#1f1a17', '#3b2a20', '#6b4a2e', '#a8763e', '#c9c2b8', '#8d8a85', '#b5462e'];

// ---- stroke scale -------------------------------------------------------
// Inside scaled() the ink weight is divided by the scale so lines stay even.
let SW = 1;
export const sw = (n = 1.6) => +(n * SW).toFixed(3);

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const A = o => Object.entries(o).map(([k, v]) => (v == null || v === false ? '' : ` ${k}="${v}"`)).join('');
export const el = (n, a, inner) => (inner == null ? `<${n}${A(a)}/>` : `<${n}${A(a)}>${inner}</${n}>`);
const st = (fill, w = 1.6, o = {}) => ({
  fill, stroke: w ? o.stroke || INK : 'none', 'stroke-width': w ? sw(w) : null,
  'stroke-linejoin': 'round', 'stroke-linecap': 'round', opacity: o.op,
  'stroke-dasharray': o.dash, transform: o.tf,
});

// o: { sw: stroke width (0 = none), rx, op: opacity, stroke, dash, tf }
export const rect = (x, y, w, h, fill = P.white, o = {}) => el('rect', { x, y, width: w, height: h, rx: o.rx, ...st(fill, o.sw, o) });
export const circle = (cx, cy, r, fill = P.white, o = {}) => el('circle', { cx, cy, r, ...st(fill, o.sw, o) });
export const ellipse = (cx, cy, rx, ry, fill = P.white, o = {}) => el('ellipse', { cx, cy, rx, ry, ...st(fill, o.sw, o) });
export const path = (d, fill = 'none', o = {}) => el('path', { d, ...st(fill, o.sw, o) });
export const poly = (pts, fill = P.white, o = {}) => el('polygon', { points: pts.map(p => p.join(',')).join(' '), ...st(fill, o.sw, o) });
export const line = (x1, y1, x2, y2, o = {}) => el('line', {
  x1, y1, x2, y2, stroke: o.stroke || INK, 'stroke-width': sw(o.sw ?? 1.6),
  'stroke-linecap': 'round', 'stroke-dasharray': o.dash, opacity: o.op,
});
// o: { size, fill, anchor: start|middle|end, weight, rot, ls, font }
export const text = (x, y, s, o = {}) => el('text', {
  x, y, 'font-size': o.size || 10, fill: o.fill || INK, 'text-anchor': o.anchor || 'middle',
  'font-family': o.font || "'Patrick Hand SC','Patrick Hand',sans-serif", 'font-weight': o.weight,
  'letter-spacing': o.ls, transform: o.rot ? `rotate(${o.rot} ${x} ${y})` : null, opacity: o.op,
}, esc(s));
export const g = (inner, o = {}) => el('g', { transform: o.tf, opacity: o.op, style: o.style }, Array.isArray(inner) ? inner.join('') : inner);

// Draw fn() at (x,y), scaled by s, with ink weight compensated. flip mirrors horizontally.
export function scaled(x, y, s, fn, flip = false) {
  const prev = SW;
  SW = prev / Math.abs(s);
  try {
    return `<g transform="translate(${+x.toFixed(2)} ${+y.toFixed(2)}) scale(${flip ? -s : s} ${s})">${fn()}</g>`;
  } finally { SW = prev; }
}

// A thick rounded polyline with an ink outline: limbs, pipes, handles, straps.
export function capsule(pts, w, fill, o = {}) {
  const d = 'M' + pts.map(p => p.join(' ')).join('L');
  const base = { d, fill: 'none', 'stroke-linecap': o.cap || 'round', 'stroke-linejoin': 'round' };
  return el('path', { ...base, stroke: INK, 'stroke-width': w + sw(3.2) }) + el('path', { ...base, stroke: fill, 'stroke-width': w });
}

// ---- patterns -----------------------------------------------------------
// fill a shape with pat('hatch') etc., or lay shade() over an area.
export const pat = name => `url(#p-${name})`;
export const shade = (x, y, w, h, name = 'hatch', op = 0.5) => el('rect', { x, y, width: w, height: h, fill: pat(name), opacity: op });
const pt = (id, w, h, inner) => `<pattern id="p-${id}" width="${w}" height="${h}" patternUnits="userSpaceOnUse">${inner}</pattern>`;
const pl = (d, w = 0.7, op = 0.55) => `<path d="${d}" stroke="${INK}" stroke-width="${w}" fill="none" opacity="${op}"/>`;
export const DEFS = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
${pt('hatch', 6, 6, pl('M-1 7L7 -1M-1 1L1 -1M5 7L7 5'))}
${pt('cross', 6, 6, pl('M-1 7L7 -1M-1 -1L7 7', 0.6, 0.45))}
${pt('dots', 5, 5, `<circle cx="2.5" cy="2.5" r="0.9" fill="${INK}" opacity="0.5"/>`)}
${pt('brick', 20, 10, pl('M0 0H20M0 5H20M5 0V5M15 5V10', 0.6, 0.4))}
${pt('tile', 12, 12, pl('M0 0H12M0 0V12', 0.6, 0.4))}
${pt('smalltile', 6, 6, pl('M0 0H6M0 0V6', 0.5, 0.35))}
${pt('planks', 40, 8, pl('M0 0H40M10 0V8', 0.6, 0.4))}
${pt('vlines', 5, 5, pl('M0 0V5', 0.6, 0.4))}
${pt('hlines', 5, 5, pl('M0 0H5', 0.6, 0.4))}
${pt('checker', 16, 16, `<rect width="8" height="8" fill="${INK}" opacity="0.25"/><rect x="8" y="8" width="8" height="8" fill="${INK}" opacity="0.25"/>`)}
</defs></svg>`;

// ---- colour -------------------------------------------------------------
// accepts #rgb and #rrggbb
const h2 = h => {
  if (h.length === 4) h = '#' + [...h.slice(1)].map(ch => ch + ch).join('');
  return [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
};
export function mix(a, b, t = 0.5) {
  const x = h2(a), y = h2(b);
  return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('');
}

// ---- random -------------------------------------------------------------
export function hash(s) {
  let h = 2166136261;
  for (const ch of String(s)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
export function rng(seed) {
  let a = typeof seed === 'number' ? seed : hash(seed);
  const r = () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  r.int = (lo, hi) => lo + Math.floor(r() * (hi - lo + 1));
  r.range = (lo, hi) => lo + r() * (hi - lo);
  r.pick = arr => arr[Math.floor(r() * arr.length)];
  r.chance = p => r() < p;
  return r;
}

// ---- time of day --------------------------------------------------------
export function timeKey(t = '12:00') {
  const [h, m] = t.split(':').map(Number), x = h + (m || 0) / 60;
  if (x < 5) return 'late';
  if (x < 7) return 'dawn';
  if (x < 11) return 'morning';
  if (x < 15) return 'midday';
  if (x < 17.5) return 'afternoon';
  if (x < 20) return 'dusk';
  return 'night';
}
// sky: [top, bottom]; tint: multiply colour laid over the finished scene.
export const TIMES = {
  late: { sky: ['#141b33', '#27325a'], tint: '#6f7db6', orb: 'moon' },
  dawn: { sky: ['#b9c6dc', '#f3cfb4'], tint: '#f4e3d6', orb: 'lowsun' },
  morning: { sky: ['#bcd9e6', '#e6eedc'], tint: null, orb: 'sun' },
  midday: { sky: ['#a9cfe3', '#d6e8ea'], tint: null, orb: null },
  afternoon: { sky: ['#b7d3dc', '#efe2c0'], tint: '#fbf0d4', orb: 'sun' },
  dusk: { sky: ['#6f7fae', '#f0a878'], tint: '#f0c4a4', orb: 'lowsun' },
  night: { sky: ['#232f52', '#3f4d78'], tint: '#8794c6', orb: 'moon' },
};

// Sky inside the box (x,y,w,h): three flat bands, sun or moon, clouds, and
// (unless o.skyline === false) a row of rooftops along the bottom edge.
// Honours c.wx. Lit windows after dark are drawn in place and cut out of the night tint via c.hole(). o.orb === false hides sun/moon.
export function sky(c, x, y, w, h, o = {}) {
  const r = rng(c.r.int(1, 1e9));
  let [top, bot] = c.T.sky;
  const wet = c.wx === 'rain' || c.wx === 'gray', snow = c.wx === 'snow';
  if (wet) { top = mix(top, '#8f989e', 0.75); bot = mix(bot, '#c3c8c6', 0.75); }
  if (snow) { top = mix(top, '#c9cfd3', 0.7); bot = mix(bot, '#e6e8e4', 0.7); }
  if (c.wx === 'heat' && !c.dark) { top = mix(top, '#f3e2a8', 0.3); bot = mix(bot, '#f6e6b4', 0.5); }
  let s = rect(x, y, w, h, top, { sw: 0 });
  s += rect(x, y + h * 0.4, w, h * 0.6, mix(top, bot, 0.5), { sw: 0 });
  s += rect(x, y + h * 0.7, w, h * 0.3, bot, { sw: 0 });
  const orb = c.T.orb;
  if (o.orb !== false && !wet && !snow && orb) {
    const ox = x + w * r.range(0.62, 0.85), oy = orb === 'lowsun' ? y + h * 0.62 : y + h * r.range(0.16, 0.3), rr = Math.min(w, h) * 0.09 + 3;
    if (orb === 'moon') {
      s += circle(ox, oy, rr * 0.8, '#f3efd9', { sw: 1 }) + circle(ox + rr * 0.35, oy - rr * 0.2, rr * 0.7, top, { sw: 0 });
      for (let i = 0; i < 7; i++) s += circle(x + r.range(4, w - 4), y + r.range(3, h * 0.5), 0.8, '#f3efd9', { sw: 0 });
    } else s += circle(ox, oy, orb === 'lowsun' ? rr * 1.3 : rr, orb === 'lowsun' ? '#f6c98a' : '#fbf1c4', { sw: 1 });
  }
  const nc = wet || snow ? 4 : r.int(0, 2);
  for (let i = 0; i < nc; i++) {
    const cw = r.range(w * 0.18, w * 0.4), cx = x + r.range(0, w - cw), cy = y + r.range(h * 0.08, h * 0.45);
    s += rect(cx, cy, cw, Math.min(9, h * 0.08), wet ? '#b3bbbf' : c.dark ? mix(top, '#ffffff', 0.18) : '#fbf7ea', { sw: 0, rx: 4.5, op: 0.9 });
  }
  if (o.skyline !== false) {
    let bx = x - 4;
    const base = mix(bot, P.slate, c.dark ? 0.75 : 0.45);
    while (bx < x + w) {
      const bw = r.range(16, 38), bh = r.range(h * 0.12, h * 0.42), by = y + h - bh;
      const col = mix(base, r.pick([P.brick, P.sand, P.slate]), 0.25);
      s += rect(bx, by, bw, bh + 2, col, { sw: 1.2 });
      if (bh > h * 0.3 && r.chance(0.35)) {
        const tx = bx + bw * 0.3;
        s += line(tx, by, tx, by - 5, { sw: 1 }) + line(tx + 8, by, tx + 8, by - 5, { sw: 1 }) + rect(tx - 1, by - 13, 10, 8, mix(col, P.wood, 0.5), { sw: 1 }) + poly([[tx - 2, by - 13], [tx + 4, by - 17], [tx + 10, by - 13]], mix(col, P.dark, 0.4), { sw: 1 });
      }
      for (let wy = by + 4; wy < y + h - 4; wy += 7) for (let wx = bx + 3; wx < bx + bw - 4; wx += 6) {
        const on = r.chance(c.dark ? 0.45 : 0.12);
        // A lit window is drawn in place (so people in front cover it) and cut out of the night tint.
        if (c.dark && on) { s += rect(wx, wy, 3, 4, P.glow, { sw: 0 }); if (wx >= x && wx + 3 <= x + w) c.hole(rect(wx, wy, 3, 4, '#000', { sw: 0 })); }
        else s += rect(wx, wy, 3, 4, mix(col, INK, 0.3), { sw: 0 });
      }
      bx += bw;
    }
  }
  return c.clip(rect(x, y, w, h, '#fff', { sw: 0 }), s);
}

// Rain or snow over the box, for outdoor scenes. Returns '' in clear weather.
export function precip(c, x = 0, y = 0, w = 400, h = 300) {
  const r = rng(c.r.int(1, 1e9));
  let s = '';
  if (c.wx === 'rain') for (let i = 0; i < 46; i++) {
    const px = x + r.range(0, w), py = y + r.range(0, h), l = r.range(8, 16);
    s += line(px, py, px - l * 0.3, py + l, { stroke: '#eef3f5', sw: 1.1, op: 0.75 });
  }
  if (c.wx === 'snow') for (let i = 0; i < 60; i++) s += circle(x + r.range(0, w), y + r.range(0, h), r.range(1, 2.2), '#ffffff', { sw: 0, op: 0.9 });
  return s;
}

// A soft pool of light for the after-dark layer (lamp, screen, streetlight).
export const pool = (c, cx, cy, rx, ry, color = P.glow, op = 0.35) => c.glow(ellipse(cx, cy, rx, ry, color, { sw: 0, op }));
