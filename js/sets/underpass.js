// sets/underpass.js — a railroad embankment through a neighbourhood of large old houses in central Brooklyn:
// a street that dead-ends at the embankment with a narrow pedestrian passage under the tracks, and the little wooden
// station house with the deli across the corner.
// Contract: dev/STUDIO.md §5; conventions: js/sets/reference.js. Every base draws no cast and returns { back, front, slots, crowd }.
import { INK, P, rect, circle, ellipse, path, poly, line, text, shade, mix, sky, precip, pool, capsule, scaled } from '../ink.js';
import { prop, PROPS } from '../props.js';
import { animal, person } from '../figure.js';

// ---- shared helpers -----------------------------------------------------------
const after = c => c.dark || c.dim;
const ambient = c => c.o?.ambient !== false;
const has = n => !!(n && PROPS[n]);
const pr = (n, x, y, s, o) => (has(n) ? prop(n, x, y, s, o) : '');
const rep = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
const f1 = n => +n.toFixed(1);
// location opts over base defaults; a default may be a function of the seeded random
function def(c, d) {
  const o = { ...(c.opts || {}) };
  for (const k of Object.keys(d)) if (o[k] == null) o[k] = typeof d[k] === 'function' ? d[k](c.r) : d[k];
  return o;
}
// Something lit drawn in place (so people in front cover it) and cut out of the night tint.
const shine = (c, svg) => { c.hole(svg.replace(/fill="[^"]*"/g, 'fill="#000"').replace(/stroke="[^"]*"/g, 'stroke="#000"')); return svg; };
const HELV = 'Helvetica,Arial,sans-serif';
const ROAD = '#6a6762', GLASS = '#c9dbe0', WARM = '#f3e2a0', SODIUM = '#ffcf7a';
const LINES = { 1: '#d82233', 2: '#d82233', 3: '#d82233', 4: '#009952', 5: '#009952', 6: '#009952', 7: '#9a38a1', A: '#0062cf', C: '#0062cf', E: '#0062cf',
  B: '#eb6800', D: '#eb6800', F: '#eb6800', M: '#eb6800', G: '#799534', J: '#8e5c33', Z: '#8e5c33', L: '#7c858c', S: '#7c858c', N: '#f6bc26', Q: '#f6bc26', R: '#f6bc26', W: '#f6bc26' };
function bullet(x, y, rr, id) {
  id = String(id);
  const dark = ['N', 'Q', 'R', 'W'].includes(id);
  return circle(x, y, rr, LINES[id] || P.slate, { sw: Math.min(1.2, rr * 0.25) }) + text(x, y + rr * 0.42, id, { size: Math.max(4, rr * 1.25), fill: dark ? INK : '#fff', font: HELV, weight: 700 });
}
const STEEL = { green: mix(P.green, P.dark, 0.45), black: mix(P.dark, INK, 0.45), gray: mix(P.slate, P.gray, 0.35), rust: mix(P.rust, P.dark, 0.45), blue: mix(P.blue, P.dark, 0.45) };
const LEAVES = {
  fall: [P.orange, P.mustard, P.rust, mix(P.orange, P.red, 0.35), mix(P.mustard, P.olive, 0.3), mix(P.mustard, P.cream, 0.3)],
  summer: [P.green, mix(P.green, P.olive, 0.35), mix(P.green, P.sage, 0.4)],
  spring: [mix(P.green, P.sage, 0.5), mix(P.sage, P.yellow, 0.35), mix(P.green, P.yellow, 0.3)],
};
const seasonOf = (c, o) => (c.wx === 'snow' ? 'winter' : LEAVES[o.season] ? o.season : o.season === 'winter' ? 'winter' : 'fall');
const grassOf = season => ({ fall: mix(P.olive, P.mustard, 0.3), summer: mix(P.green, P.sage, 0.3), spring: mix(P.green, P.sage, 0.5), winter: mix(P.olive, P.gray, 0.5) }[season]);
const HOUSES = { // body, trim, accent (Queen Anne paint schemes)
  sage: [mix(P.sage, P.white, 0.15), P.cream, mix(P.plum, P.dark, 0.2)],
  plum: [mix(P.plum, P.rose, 0.35), P.cream, mix(P.green, P.dark, 0.2)],
  butter: [mix(P.mustard, P.cream, 0.55), P.white, mix(P.green, P.dark, 0.3)],
  gray: [mix(P.gray, P.slate, 0.3), P.white, P.red],
  blue: [mix(P.sky, P.slate, 0.35), P.white, P.navy],
  white: [P.white, mix(P.green, P.dark, 0.3), P.brick],
};
const houseCols = k => HOUSES[k] || HOUSES.sage;

// A street tree as { trunk, canopy }: canopy clumps in the season's colours, bare branches in winter.
function tree(c, x, y, h, season, o = {}) {
  const r = c.r, cols = LEAVES[season], k = Math.max(0.5, Math.min(1.3, h / 100));
  let trunk = capsule([[x, y], [x + h * 0.02, y - h * 0.5], [x - h * 0.03, y - h * 0.78]], Math.max(1, h * 0.035), o.bark || mix(P.woodDark, P.gray, 0.35), { sw: k });
  let canopy = '';
  const cy = y - h * 0.86, rad = h * (o.wide || 0.3);
  const branches = rep(4, i => { const a = -Math.PI / 2 + (i - 1.5) * 0.55; return line(x - h * 0.02, y - h * 0.62, x + Math.cos(a) * rad * 1.1, cy + Math.sin(a) * rad * 0.9, { sw: Math.max(0.6, h * 0.014), stroke: mix(P.woodDark, P.gray, 0.3) }); });
  if (!cols) {
    canopy += branches + rep(7, () => { const a = r.range(-2.8, -0.3), l = rad * r.range(0.6, 1.2), bx = x + Math.cos(a) * l * 0.6, by = cy + Math.sin(a) * l * 0.5; return line(bx, by, bx + Math.cos(a) * l * 0.5, by + Math.sin(a) * l * 0.5, { sw: Math.max(0.5, h * 0.008), stroke: mix(P.woodDark, P.gray, 0.3) }); });
    if (c.wx === 'snow') canopy += rep(5, () => ellipse(x + r.range(-rad, rad) * 0.8, cy + r.range(-rad, rad * 0.4) * 0.7, rad * 0.16, rad * 0.05, P.white, { sw: 0 }));
    return { trunk, canopy };
  }
  canopy += branches;
  const n = o.n || 7;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + r.range(-0.3, 0.3), d = rad * r.range(0.35, 0.75);
    canopy += circle(f1(x + Math.cos(a) * d * 1.15), f1(cy + Math.sin(a) * d * 0.7), f1(rad * r.range(0.42, 0.62)), mix(r.pick(cols), o.haze || '#ffffff', o.hazeT || 0), { sw: k * 1.1 });
  }
  canopy += circle(f1(x), f1(cy - rad * 0.1), f1(rad * 0.55), mix(r.pick(cols), o.haze || '#ffffff', o.hazeT || 0), { sw: k * 1.1 });
  if (season === 'fall') canopy += rep(Math.round(h / 12), () => ellipse(f1(x + r.range(-rad, rad)), f1(cy + r.range(-rad * 0.6, rad * 0.7)), Math.max(0.8, h * 0.012), Math.max(0.5, h * 0.007), r.pick([P.red, P.mustard, P.cream, P.rust]), { sw: 0 }));
  canopy += `<circle cx="${f1(x)}" cy="${f1(cy)}" r="${f1(rad * 1.05)}" fill="url(#p-dots)" opacity="0.18"/>`;
  return { trunk, canopy };
}

// Pigeon spikes on a ledge: little fans of wire from x0 to x1 at y.
function spikes(x0, x1, y, h = 4) {
  let d = '';
  for (let x = x0; x < x1; x += h * 0.8) d += `M${f1(x)} ${f1(y)}l${f1(-h * 0.35)} ${f1(-h)}M${f1(x)} ${f1(y)}v${f1(-h * 1.1)}M${f1(x)} ${f1(y)}l${f1(h * 0.35)} ${f1(-h)}`;
  return path(d, 'none', { sw: 0.45, stroke: mix(P.steel, P.white, 0.3) }) + line(x0, y, x1, y, { sw: 0.9, stroke: mix(P.steel, P.white, 0.2) });
}
const PIGEON_COLS = [null, null, '#6f747a', '#9aa2ab', '#7d6a5c', '#5d6470'];
function pigeon(c, x, y, s, perch = true) {
  const r = c.r, white = r.chance(0.12);
  return animal(white ? 'white-pigeon' + (perch ? ':perch' : '') : 'pigeon' + (perch ? ':perch' : ''), x, y, s, white ? null : r.pick(PIGEON_COLS), r.chance(0.5));
}

// A chain-link fence from x0 to x1, top yt, bottom yb; posts every `step`.
function chainFence(c, x0, x1, yt, yb, o = {}) {
  const col = o.col || mix(P.steel, P.gray, 0.3), step = o.step || 34;
  let s = `<rect x="${x0}" y="${yt}" width="${x1 - x0}" height="${yb - yt}" fill="url(#p-cross)" opacity="${o.op ?? 0.95}"/>`;
  s += line(x0, yt, x1, yt, { sw: 1.6, stroke: col }) + line(x0, yb - 1, x1, yb - 1, { sw: 0.8, stroke: col });
  for (let x = x0; x <= x1 + 0.1; x += step) s += line(x, yt - 1, x, yb, { sw: 1.8, stroke: col }) + circle(x, yt - 1, 1.3, col, { sw: 0.6 });
  if (c.wx === 'snow') s += rect(x0, yt - 2.6, x1 - x0, 2, P.white, { sw: 0 });
  return s;
}
// Weeds along a line y from x0 to x1 (tall mugwort, goldenrod, grass), coloured by season.
function weeds(c, x0, x1, y, h = 14, season = 'fall') {
  const r = c.r, cols = season === 'fall' ? [mix(P.olive, P.mustard, 0.4), P.mustard, mix(P.woodDark, P.olive, 0.4), mix(P.olive, P.sage, 0.3)]
    : season === 'winter' ? [mix(P.wood, P.gray, 0.4), mix(P.woodDark, P.gray, 0.5)] : [P.green, mix(P.green, P.olive, 0.5), P.olive];
  let s = '';
  for (let x = x0; x < x1; x += r.range(2, 5)) {
    const hh = h * r.range(0.35, 1.1), lean = r.range(-0.3, 0.3) * hh, col = r.pick(cols);
    s += path(`M${f1(x)} ${f1(y)}q${f1(lean * 0.3)} ${f1(-hh * 0.6)} ${f1(lean)} ${f1(-hh)}`, 'none', { sw: 0.9, stroke: col });
    if (season === 'fall' && r.chance(0.18)) s += ellipse(f1(x + lean), f1(y - hh), 1.6, 2.6, P.mustard, { sw: 0.4 });
  }
  return s;
}
// A train of subway cars seen side-on between top and bot, from x0 to x1.
function trainSide(c, x0, x1, top, bot, id, L = 260) {
  const h = bot - top, lit = after(c), body = mix(P.steel, P.white, 0.45);
  const glass = lit ? P.glow : mix(P.navy, P.slate, 0.35);
  let s = '';
  for (let x = x0; x < x1; x += L + 5) {
    s += rect(f1(x), top, L, h, body, { sw: 1.4, rx: f1(h * 0.1) }) + rect(f1(x), top, L, h * 0.09, mix(P.steel, P.gray, 0.4), { sw: 0, rx: f1(h * 0.1) });
    s += shade(f1(x), f1(top + h * 0.72), L, f1(h * 0.26), 'vlines', 0.45) + line(f1(x), f1(top + h * 0.7), f1(x + L), f1(top + h * 0.7), { sw: 0.7, op: 0.6 });
    for (const f of [0.11, 0.37, 0.63, 0.89]) {
      const dw = h * 0.42, dx = x + L * f - dw / 2;
      s += rect(f1(dx), f1(top + h * 0.12), f1(dw), f1(h * 0.84), mix(P.steel, P.white, 0.3), { sw: 1 }) + line(f1(dx + dw / 2), f1(top + h * 0.12), f1(dx + dw / 2), f1(top + h * 0.96), { sw: 0.8 });
      for (const k of [0, 1]) { const w = rect(f1(dx + 2 + k * dw / 2), f1(top + h * 0.2), f1(dw / 2 - 4), f1(h * 0.32), glass, { sw: 0.8, rx: 1 }); s += lit ? shine(c, w) : w; }
    }
    for (const f of [0.24, 0.5, 0.76]) {
      const ww = L * 0.085;
      for (const k of [-1, 1]) { const wx = x + L * f + k * (ww * 0.55) - ww / 2, w = rect(f1(wx), f1(top + h * 0.2), f1(ww), f1(h * 0.32), glass, { sw: 0.9, rx: 1.5 }); s += lit ? shine(c, w) : w; }
    }
    s += rect(f1(x + L * 0.03), f1(top + h * 0.2), f1(h * 0.34), f1(h * 0.24), INK, { sw: 0.7 }) + bullet(f1(x + L * 0.03 + h * 0.17), f1(top + h * 0.32), f1(h * 0.09), id);
    s += rect(f1(x + L), f1(top + h * 0.15), 5, f1(h * 0.75), INK, { sw: 0 });
  }
  return s;
}
// Light on the ground under a lamp: drawn in place (people cover it) and partly cut out of the night tint.
const floorPool = (c, x, y, rx, ry, col = P.glow, op = 0.3) => shine(c, ellipse(f1(x), f1(y), f1(rx), f1(ry), col, { sw: 0, op }));

// ---- projection (one-point perspective, metres) ----------------------------------
// X right, Y up, Z away from the eye (eye 1.6 m above the ground). Returns [x, y] in scene units.
function cam(vx, vy, f) {
  const p = (X, Y, Z) => [f1(vx + (X * f) / Z), f1(vy - ((Y - 1.6) * f) / Z)];
  p.k = Z => f / Z; p.vx = vx; p.vy = vy;
  p.Q = (pts, fill, o = {}) => poly(pts.map(q => p(...q)), fill, { sw: 1, ...o });
  // feet slot for a person at (X, Z)
  p.slot = (X, Z, extra = {}) => { const [x, y] = p(X, 0, Z); return { x, y, s: +(1.7 * f / Z / 100).toFixed(3), ...extra }; };
  return p;
}
// A projected window on a side wall (plane X): centre zc, half-width hw, from Y y0 to y1.
function sideWin(c, p, X, zc, hw, y0, y1, o = {}) {
  const on = o.lit ?? ((c.dark && c.r.chance(o.pl ?? 0.55)) || (c.dim && c.r.chance(0.2)));
  const pts = [[X, y0, zc - hw], [X, y1, zc - hw], [X, y1, zc + hw], [X, y0, zc + hw]];
  const t = 0.12;
  let s = p.Q([[X, y0 - t, zc - hw - t], [X, y1 + t * 1.5, zc - hw - t], [X, y1 + t * 1.5, zc + hw + t], [X, y0 - t, zc + hw + t]], o.trim || P.white, { sw: 0.9 });
  const g = p.Q(pts, on ? P.glow : o.glass || '#3d4656', { sw: 0.8 });
  s += on && !o.flat ? shine(c, g) : g;
  if (!on && c.r.chance(0.5)) s += p.Q([[X, y1 - (y1 - y0) * 0.3, zc - hw], [X, y1, zc - hw], [X, y1, zc + hw], [X, y1 - (y1 - y0) * 0.3, zc + hw]], c.r.pick([P.cream, P.white, P.rose]), { sw: 0 });
  const [a, b] = [p(X, (y0 + y1) / 2, zc - hw), p(X, (y0 + y1) / 2, zc + hw)];
  s += line(a[0], a[1], b[0], b[1], { sw: 0.7 });
  return s;
}

// ---- 1. rail-underpass -----------------------------------------------------------
// A quiet street comes to a dead end at the railway embankment. Cars stop at a guardrail; only a narrow walkway
// tunnel for people goes under the tracks to the street on the other side.
// Passage (metres): clear height PH to the beam bottoms, soffit PS; 3.6 m wide inside, 14 m long under the embankment.
const PH = 2.5, PS = 2.85;
const clamp01 = v => Math.max(0, Math.min(1, v));
const WALLS = { // tile body, trim band, lower grime
  tile: [mix(P.cream, P.white, 0.25), mix(P.green, P.dark, 0.3)],
  concrete: [mix(P.concrete, P.sand, 0.2), mix(P.concrete, P.dark, 0.35)],
  brick: [mix(P.brick, P.sand, 0.25), mix(P.cream, P.concrete, 0.3)],
};

// The street on the other side, seen through the far end of the passage (exit at Z0): a paved landing, the other
// street's dead end (its guardrail from behind), the road running away between gabled houses and trees. Clipped to box.
function beyond(c, p, Z0, box, season, o) {
  const r = c.r, [bx, by, bw, bh] = box, day = !c.dark, snow = c.wx === 'snow', FAR = 500;
  const walk = snow ? '#f1f3f2' : mix(P.concrete, P.white, 0.4);
  let s = sky(c, bx - 2, by - 2, bw + 4, p.vy - by + 6, { skyline: false, orb: false });
  s += rect(bx - 2, p.vy - 1, bw + 4, by + bh - p.vy + 4, snow ? '#eef1f1' : grassOf(season), { sw: 0 });
  const hk = Object.keys(HOUSES);
  for (let i = 3; i >= 0; i--) for (const sg of [-1, 1]) {
    const za = Z0 + 7 + i * 13, zb = za + 9, zm = (za + zb) / 2, X = sg * (10 + (i % 2) * 1.5);
    const [body, trim, acc] = houseCols(hk[(i * 2 + (sg > 0 ? 1 : 0) + (o.farSeed || 0)) % hk.length]);
    s += p.Q([[X, 0, za], [X, 7, za], [X, 10.5, zm], [X, 7, zb], [X, 0, zb]], body, { sw: 0.8 }) + p.Q([[X, 7, za], [X, 10.5, zm], [X, 7, zb]], 'none', { sw: 1.1, stroke: acc });
    for (const zc of [za + 2.2, zb - 2.2]) s += sideWin(c, p, X, zc, 0.8, 4.2, 5.9, { trim, pl: 0.6, flat: true });
    s += sideWin(c, p, X, zm, 0.6, 1.2, 2.8, { trim, pl: 0.6, flat: true });
  }
  s += p.Q([[-7, 0, Z0], [7, 0, Z0], [7, 0, Z0 + 3], [-7, 0, Z0 + 3]], walk, { sw: 0 });
  s += p.Q([[-4, 0, Z0 + 3], [4, 0, Z0 + 3], [4, 0, FAR], [-4, 0, FAR]], snow ? '#e9ecec' : mix(ROAD, P.white, 0.25), { sw: 0 });
  for (const sg of [-1, 1]) s += p.Q([[sg * 4, 0, Z0 + 3], [sg * 6.5, 0, Z0 + 3], [sg * 6.5, 0, FAR], [sg * 4, 0, FAR]], walk, { sw: 0.5 });
  // the other dead end: its guardrail seen from behind, posts toward us
  for (let X = -3.8; X < 4; X += 1.9) s += p.Q([[X - 0.08, 0, Z0 + 3.1], [X + 0.08, 0, Z0 + 3.1], [X + 0.08, 0.8, Z0 + 3.1], [X - 0.08, 0.8, Z0 + 3.1]], mix(P.steel, P.dark, 0.3), { sw: 0.5 });
  s += p.Q([[-4, 0.5, Z0 + 3.3], [4, 0.5, Z0 + 3.3], [4, 0.82, Z0 + 3.3], [-4, 0.82, Z0 + 3.3]], mix(P.steel, P.white, 0.2), { sw: 0.7 });
  // a parked car down the block
  s += car(c, p, 4, 2.2, Z0 + 12, Z0 + 16.5, r.pick([P.red, P.navy, P.teal, P.white]));
  // street trees, far to near
  const trees = [];
  for (const z of [Z0 + 6, Z0 + 20, Z0 + 36, Z0 + 58]) trees.push([-5.3, z], [5.3, z + 6]);
  trees.sort((a, b) => b[1] - a[1]);
  for (const [X, Z] of trees) { const [tx, ty] = p(X, 0, Z), t = tree(c, tx, ty, 8.5 * p.k(Z), season, { wide: 0.36 }); s += t.trunk + t.canopy; }
  if (c.wx === 'rain') s += rep(5, () => ellipse(f1(r.range(bx, bx + bw)), f1(r.range(p.vy + 3, by + bh)), r.range(2, 6), 0.7, '#dfe7ea', { sw: 0, op: 0.7 }));
  s += precip(c, bx, by, bw, bh);
  // the eye, adjusted to the dark of the passage, sees the far end washed out
  if (day) s += rect(bx - 2, by - 2, bw + 4, bh + 4, '#fffbea', { sw: 0, op: c.dim ? 0.14 : c.wx === 'gray' || c.wx === 'rain' ? 0.2 : 0.34 });
  return c.clip(rect(bx, by, bw, bh, '#fff', { sw: 0 }), s);
}

// A parked car, seen from behind and from the street side: a box from Z za (rear) to zb, between X xa and xb.
function car(c, p, xa, xb, za, zb, col) {
  const x0 = Math.min(xa, xb), x1 = Math.max(xa, xb), xin = Math.abs(x0) < Math.abs(x1) ? x0 : x1, d = xin === x0 ? 1 : -1;
  const dk = mix(col, INK, 0.3), glass = mix(P.navy, P.slate, 0.4), snow = c.wx === 'snow', xm = (x0 + x1) / 2;
  const ca = za + 0.95, cb = zb - 1.15, ra = za + 1.55, rb = zb - 1.75, Q = p.Q;
  let s = Q([[x0 - 0.15, 0, za - 0.1], [x1 + 0.15, 0, za - 0.1], [x1 + 0.15, 0, zb + 0.1], [x0 - 0.15, 0, zb + 0.1]], INK, { sw: 0, op: 0.28 });
  s += Q([[x0, 0.95, za], [x1, 0.95, za], [x1, 0.95, zb], [x0, 0.95, zb]], snow ? P.white : mix(col, P.white, 0.15), { sw: 0.8 });
  s += Q([[xin, 0.3, za], [xin, 0.95, za], [xin, 0.95, zb], [xin, 0.3, zb]], col, { sw: 1 });
  s += Q([[xin, 0.62, za + 0.1], [xin, 0.64, za + 0.1], [xin, 0.64, zb - 0.1], [xin, 0.62, zb - 0.1]], dk, { sw: 0 });
  s += Q([[x0, 0.3, za], [x1, 0.3, za], [x1, 0.95, za], [x0, 0.95, za]], dk, { sw: 1 });
  s += Q([[x0 - 0.04, 0.26, za - 0.06], [x1 + 0.04, 0.26, za - 0.06], [x1 + 0.04, 0.44, za - 0.06], [x0 - 0.04, 0.44, za - 0.06]], mix(P.dark, P.gray, 0.3), { sw: 0.8 });
  for (const X of [x0 + 0.06, x1 - 0.34]) s += Q([[X, 0.68, za - 0.01], [X + 0.28, 0.68, za - 0.01], [X + 0.28, 0.86, za - 0.01], [X, 0.86, za - 0.01]], P.red, { sw: 0.6 });
  s += Q([[xm - 0.17, 0.5, za - 0.07], [xm + 0.17, 0.5, za - 0.07], [xm + 0.17, 0.65, za - 0.07], [xm - 0.17, 0.65, za - 0.07]], mix(P.mustard, P.white, 0.45), { sw: 0.5 });
  s += Q([[x0 + 0.05, 0.95, ca], [x1 - 0.05, 0.95, ca], [x1 - 0.18, 1.42, ra], [x0 + 0.18, 1.42, ra]], glass, { sw: 0.9 });
  s += Q([[xin, 0.95, ca], [xin + d * 0.13, 1.42, ra], [xin + d * 0.13, 1.42, rb], [xin, 0.95, cb]], glass, { sw: 0.9 });
  { const zm = (ca + cb) / 2, [a1, b1] = p(xin, 0.95, zm), [a2, b2] = p(xin + d * 0.13, 1.42, zm - 0.1); s += line(a1, b1, a2, b2, { sw: 1.4, stroke: dk }); }
  s += Q([[x0 + 0.18, 1.42, ra], [x1 - 0.18, 1.42, ra], [x1 - 0.18, 1.42, rb], [x0 + 0.18, 1.42, rb]], snow ? P.white : mix(col, P.white, 0.25), { sw: 0.9 });
  for (const zc of [za + 0.8, zb - 0.85]) {
    const ring = rr => Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * Math.PI * 2; return [xin + d * 0.02, 0.33 + rr * Math.sin(a), zc + rr * Math.cos(a)]; });
    s += Q(ring(0.33), INK, { sw: 0.6 }) + Q(ring(0.16), mix(P.steel, P.gray, 0.3), { sw: 0.5 });
  }
  return s;
}

// Lamplight on the floor, drawn in place (no hole in the night tint, so people standing in it are not lit up wrongly).
const lampPool = (x, y, rx, ry, col = SODIUM) => ellipse(f1(x), f1(y), f1(rx), f1(ry), col, { sw: 0, op: 0.26 }) + ellipse(f1(x), f1(y), f1(rx * 0.55), f1(ry * 0.55), '#fff3c8', { sw: 0, op: 0.22 });
// Text painted or posted on a side wall (plane X), centred at (Y, Z): an affine fit of the wall there. Sizes in metres.
function wallText(p, X, Y, Z, str, size, o = {}) {
  const dir = X > 0 ? -1 : 1, h = 0.25, [x, y] = p(X, Y, Z), [xu, yu] = p(X, Y, Z + dir * h), [xv, yv] = p(X, Y - h, Z), m = v => +(v / h).toFixed(3);
  return `<g transform="matrix(${m(xu - x)} ${m(yu - y)} ${m(xv - x)} ${m(yv - y)} ${x} ${y})">${text(0, 0, str, { ...o, size })}</g>`;
}
// A caged bulkhead lamp on a side wall (plane X) at (Y, Z), or on a front face when X is null (then at screen x).
function cagedLamp(c, x, y, w, on, glowFloor) {
  const h = w * 1.25;
  let s = rect(f1(x - w * 0.62), f1(y - h * 0.62), f1(w * 1.24), f1(h * 1.24), mix(P.steel, P.dark, 0.35), { sw: 0.8, rx: f1(w * 0.3) });
  const lens = ellipse(f1(x), f1(y), f1(w * 0.45), f1(h * 0.45), on ? '#ffe7a6' : mix(P.cream, P.gray, 0.4), { sw: 0.7 });
  s += on ? shine(c, lens) : lens;
  s += line(x - w * 0.5, y, x + w * 0.5, y, { sw: 0.8 }) + line(x, y - h * 0.5, x, y + h * 0.5, { sw: 0.8 }) + ellipse(f1(x), f1(y), f1(w * 0.5), f1(h * 0.5), 'none', { sw: 0.8 });
  if (on) { pool(c, x, y, w * 1.6, h * 1.3, SODIUM, after(c) ? 0.45 : 0.18); if (glowFloor) s = glowFloor + s; }
  return s;
}

// The inside of the passage between walls xl and xr from z0 to z1, in camera p. Used by both views
// (the approach clips it to the mouth). Q: { xl, xr, z0, z1, near (daylight at z0), steel, lamps, lampZ, drain, signs }
function passage(c, p, o, Q) {
  const r = c.r, { xl, xr, z0, z1, steel } = Q, day = !c.dark, season = seasonOf(c, o), snow = c.wx === 'snow';
  const [wallC, trimC] = WALLS[o.walls] || WALLS.tile;
  // daylight falls in at both ends; the middle is dim (at night only the lamps light it)
  const light = Z => (day ? Math.max(Q.near * clamp01(1 - (Z - z0) / 3.4), 0.85 * clamp01(1 - (z1 - Z) / 3.2)) : 0) * (c.dim ? 0.7 : 1);
  const dim = (col, Z, base = 0.6) => mix(mix(col, INK, base), col, light(Z));
  const bx = p(xl, PH, z1), by2 = p(xr, 0, z1);
  let s = beyond(c, p, z1, [bx[0], bx[1], by2[0] - bx[0], by2[1] - bx[1]], season, o);
  const zs = [z0, z0 + 0.7, z0 + 1.6, z0 + 2.7, z0 + 4, (z0 + z1) / 2, z1 - 3.4, z1 - 2, z1 - 0.9, z1].filter((z, i, a) => z >= z0 && z <= z1 && (i === 0 || z > a[i - 1]));
  // soffit, walls (tile up to the trim band, painted concrete above), floor
  s += p.Q([[xl, PS, z0], [xr, PS, z0], [xr, PS, z1], [xl, PS, z1]], mix(P.dark, INK, 0.45), { sw: 0 });
  for (let i = 0; i < zs.length - 1; i++) {
    const za = zs[i], zb = zs[i + 1], zm = (za + zb) / 2;
    for (const X of [xl, xr]) {
      s += p.Q([[X, 0, za], [X, 2.0, za], [X, 2.0, zb], [X, 0, zb]], dim(X < 0 ? wallC : mix(wallC, P.white, 0.12), zm), { sw: 0 });
      s += p.Q([[X, 2.0, za], [X, PS, za], [X, PS, zb], [X, 2.0, zb]], dim(mix(P.concrete, P.gray, 0.3), zm, 0.68), { sw: 0 });
    }
    s += p.Q([[xl, 0, za], [xr, 0, za], [xr, 0, zb], [xl, 0, zb]], snow && zm > z1 - 1 ? '#e8ecec' : dim(mix(P.concrete, P.sand, 0.1), zm, 0.62), { sw: 0 });
  }
  for (const X of [xl, xr]) {
    // tile joints (where they read), the trim band, grime along the foot of the wall
    const kz = p.k(z0);
    if (o.walls !== 'concrete') {
      const step = o.walls === 'brick' ? 0.2 : 0.3;
      for (let Y = step; Y < 2.0; Y += step) { const [x1, y1] = p(X, Y, z0), [x2, y2] = p(X, Y, z1); s += line(x1, y1, x2, y2, { sw: 0.45, op: 0.3 }); }
      for (let Z = z0, j = 0; Z < z1 && p.k(Z) * step > 3.2; Z += step, j++) {
        if (o.walls === 'brick') { for (let Y = 0; Y < 2.0; Y += step * 2) { const z = Z + (j % 2 ? 0 : step / 2), [x, ya] = p(X, Y + step, z), [, yb] = p(X, Y, z); s += line(x, ya, x, yb, { sw: 0.4, op: 0.28 }); } }
        else { const [x, ya] = p(X, 2.0, Z), [, yb] = p(X, 0, Z); s += line(x, ya, x, yb, { sw: 0.45, op: 0.25 }); }
      }
    } else for (let Z = z0 + 1.2; Z < z1; Z += 2.4) { const [x, ya] = p(X, PS, Z), [, yb] = p(X, 0, Z); s += line(x, ya, x, yb, { sw: 0.6, op: 0.35 }); }
    s += p.Q([[X, 1.86, z0], [X, 2.02, z0], [X, 2.02, z1], [X, 1.86, z1]], mix(trimC, INK, 0.25), { sw: 0.5 });
    s += p.Q([[X, 0, z0], [X, 0.32, z0], [X, 0.26, z1], [X, 0, z1]], INK, { sw: 0, op: 0.28 });
    // damp streaks coming down from the deck, white salts
    for (let i = 0; i < 6; i++) {
      const Z = r.range(z0 + 0.3, z1 - 1), w = r.range(0.25, 0.9), Y = r.range(0.5, 1.6);
      s += p.Q([[X, PS, Z], [X, Y, Z + w * 0.3], [X, Y - 0.25, Z + w * 0.5], [X, PS, Z + w]], mix(P.olive, INK, 0.55), { sw: 0, op: 0.32 });
    }
    if (kz > 30) s += rep(3, () => { const Z = r.range(z0 + 0.5, z0 + 5), Y = r.range(0.6, 1.5), pts = [0, 0.2, 0.35, 0.55].map((dz, k) => p(X, Y + (k % 2 ? 0.05 : -0.04), Z + dz)); return path('M' + pts.map(q => q.join(' ')).join('L'), 'none', { sw: 0.8, stroke: P.white, op: 0.45 }); });
    // gutter line along the wall
    { const g = X < 0 ? 0.12 : -0.12, [x1, y1] = p(X + g, 0, z0), [x2, y2] = p(X + g, 0, z1); s += line(x1, y1, x2, y2, { sw: 0.6, op: 0.4 }); }
  }
  // a tag on the left wall, a sticker-bombed patch and a ghost poster on the right
  if (o.tag !== false) {
    const Z = z0 + (z1 - z0) * 0.32, pts = Array.from({ length: 9 }, (_, i) => p(xl, 1.1 + Math.sin(i * 1.7) * 0.32 + (i % 3) * 0.06, Z + i * 0.3));
    s += path('M' + pts.map(q => q.join(' ')).join('L'), 'none', { sw: Math.max(0.8, p.k(Z) * 0.05), stroke: mix(P.red, P.white, 0.1), op: 0.7 });
    s += path('M' + pts.map(([x, y]) => `${x} ${f1(y + p.k(Z) * 0.22)}`).join('L'), 'none', { sw: Math.max(0.6, p.k(Z) * 0.025), stroke: mix(P.blue, P.white, 0.25), op: 0.6 });
    const Z2 = z0 + (z1 - z0) * 0.55;
    s += p.Q([[xr, 1.0, Z2], [xr, 1.6, Z2], [xr, 1.6, Z2 + 0.6], [xr, 1.0, Z2 + 0.6]], mix(P.cream, P.gray, 0.45), { sw: 0.5, op: 0.8 }) + p.Q([[xr, 1.2, Z2 + 0.1], [xr, 1.45, Z2 + 0.1], [xr, 1.45, Z2 + 0.5], [xr, 1.2, Z2 + 0.5]], mix(P.red, P.gray, 0.5), { sw: 0, op: 0.7 });
    s += rep(6, () => { const Z = r.range(z0 + 0.4, z0 + 2.6), Y = r.range(1.0, 1.7); return p.Q([[xr, Y, Z], [xr, Y + 0.08, Z], [xr, Y + 0.08, Z + 0.1], [xr, Y, Z + 0.1]], r.pick([P.yellow, P.white, P.sky, P.pink, P.green]), { sw: 0.3 }); });
  }
  // the deck's floor beams across the ceiling: their faces catch the daylight near the ends
  for (let Z = z1 - 0.45; Z > z0 + 0.05; Z -= 1.4) {
    const k = p.k(Z), face = dim(mix(steel, P.sand, 0.3), Z, 0.62);
    s += p.Q([[xl, PH, Z], [xr, PH, Z], [xr, PH, Z + 0.3], [xl, PH, Z + 0.3]], mix(face, INK, 0.35), { sw: 0.6 });
    const [x1, y1] = p(xl, PS, Z), [x2, y2] = p(xr, PH, Z);
    s += rect(x1, y1, f1(x2 - x1), f1(y2 - y1), face, { sw: 0.9 }) + rect(x1, f1(y2 - k * 0.06), f1(x2 - x1), f1(k * 0.06), mix(face, P.white, 0.12), { sw: 0.5 });
    if (k > 25) for (let x = x1 + 3; x < x2; x += Math.max(3, k * 0.2)) s += circle(f1(x), f1(y2 - k * 0.03), f1(Math.max(0.35, k * 0.012)), INK, { sw: 0 });
    if (r.chance(0.45)) { const x = r.range(x1, x2); s += poly([[x, y2], [x + k * 0.05, y2], [x + k * 0.025, y2 + k * 0.18]], mix(P.rust, P.brick, 0.3), { sw: 0, op: 0.7 }); }
  }
  // floor: joints, the trench drain with its grate, a damp patch under the drip, leaves blown in at both ends
  for (let Z = z0 + 1.5; Z < z1; Z += 2.0) { const [x1, y1] = p(xl, 0, Z), [x2, y2] = p(xr, 0, Z); s += line(x1, y1, x2, y2, { sw: 0.6, op: 0.35 }); }
  if (Q.drain) {
    const Z = Q.drain, k = p.k(Z);
    s += p.Q([[xl + 0.15, 0, Z], [xr - 0.15, 0, Z], [xr - 0.15, 0, Z + 0.28], [xl + 0.15, 0, Z + 0.28]], mix(P.dark, INK, 0.3), { sw: 0.8 });
    for (let X = xl + 0.25; X < xr - 0.15; X += 0.09) { const [x1, y1] = p(X, 0, Z + 0.02), [x2, y2] = p(X, 0, Z + 0.26); if (k * 0.09 > 1.6) s += line(x1, y1, x2, y2, { sw: 0.5, stroke: P.steel }); }
    const wet = c.wx === 'rain' ? 1.6 : 1;
    const [px, py] = p(xl + 0.9, 0, Z - 0.8);
    s += ellipse(px, py, f1(0.8 * k * wet), f1(0.09 * k * wet), mix(P.dark, P.slate, 0.4), { sw: 0, op: 0.55 }) + ellipse(f1(px + 0.2 * k), py, f1(0.3 * k), f1(0.03 * k), 'none', { sw: 0.5, stroke: P.white, op: 0.5 });
    // the drip from the deck above it
    const [dx, dt] = p(xl + 0.9, PS, Z - 0.8);
    for (const t of [0.2, 0.5, 0.78]) s += ellipse(dx, f1(dt + (py - dt) * t), f1(Math.max(0.6, k * 0.012)), f1(Math.max(1, k * 0.02)), mix(P.sky, P.white, 0.4), { sw: 0.4 });
  }
  if (Q.litter) s += rep(Math.round(Q.litter), () => { const Z = r.range(z0 + 0.4, z1 - 1), X = r.range(xl + 0.2, xr - 0.2), [x, y] = p(X, 0, Z), k = p.k(Z); return ellipse(x, y, f1(Math.max(0.5, 0.03 * k)), f1(Math.max(0.3, 0.012 * k)), r.pick([INK, mix(P.gray, INK, 0.5), P.white]), { sw: 0, op: 0.6 }); });
  if (o.leaves) {
    for (const [za, zb, n] of [[z0, z0 + 2.2, 26], [z1 - 2.5, z1, 14]]) for (let i = 0; i < n; i++) {
      const Z = r.range(za, zb), X = r.chance(0.6) ? (r.chance(0.5) ? r.range(xl + 0.05, xl + 0.45) : r.range(xr - 0.45, xr - 0.05)) : r.range(xl, xr), [x, y] = p(X, 0, Z), k = p.k(Z);
      s += ellipse(x, y, f1(Math.max(0.7, 0.06 * k)), f1(Math.max(0.4, 0.028 * k)), r.pick(LEAVES.fall), { sw: k > 40 ? 0.5 : 0, tf: `rotate(${r.int(-40, 40)} ${x} ${y})` });
    }
  }
  // the handrail along the right wall
  {
    const X = xr - 0.09, rail = mix(steel, P.white, 0.2);
    for (let Z = z0 + 0.6; Z < z1; Z += 2.0) { const [x1, y1] = p(X, 0.95, Z), [x2, y2] = p(xr, 0.88, Z); s += line(x1, y1, x2, y2, { sw: Math.max(0.7, p.k(Z) * 0.035), stroke: mix(steel, INK, 0.3) }); }
    s += p.Q([[X, 0.92, z0], [X, 0.99, z0], [X, 0.99, z1 - 0.2], [X, 0.92, z1 - 0.2]], rail, { sw: 0.9 }) + p.Q([[X, 0.9, z0], [X, 0.93, z0], [X, 0.93, z1 - 0.2], [X, 0.9, z1 - 0.2]], mix(rail, INK, 0.35), { sw: 0 });
  }
  // signs posted on the walls
  if (Q.signs) {
    const Z = z0 + 3.2, X = xr - 0.01;
    s += p.Q([[X, 1.32, Z - 0.5], [X, 1.95, Z - 0.5], [X, 1.95, Z + 0.5], [X, 1.32, Z + 0.5]], P.white, { sw: 0.9 });
    s += wallText(p, X, 1.72, Z, 'CYCLISTS', 0.15, { fill: P.red, font: HELV, weight: 700 }) + wallText(p, X, 1.52, Z, 'DISMOUNT', 0.15, { fill: P.red, font: HELV, weight: 700 });
    s += wallText(p, xl + 0.01, 0.7, z0 + 2.6, 'POST NO BILLS', 0.14, { fill: mix(P.white, wallC, 0.3), font: HELV, weight: 700 });
  }
  // caged lamps on the walls, alternating sides; after dark they pool on the floor
  (Q.lampZ || []).forEach((Z, i) => {
    const X = i % 2 ? xr - 0.04 : xl + 0.04, [x, y] = p(X, 2.25, Z), k = p.k(Z), on = Q.lamps;
    const [fx, fy] = p(X * 0.5, 0, Z + 0.3), pl = on && after(c) ? lampPool(fx, fy, 1.0 * k, 0.22 * k) : '';
    s += cagedLamp(c, x, y, Math.max(2.2, 0.17 * k), on, pl);
  });
  // pigeons on the handrail and on the floor near the ends
  const np = Math.max(0, Math.min(4, +o.pigeons || 0));
  for (let i = 0; i < np; i++) {
    const Z = i % 2 ? z1 - 1.2 - i * 0.4 : z0 + 1.4 + i * 0.9, perch = i === 0;
    const [x, y] = perch ? p(xr - 0.09, 0.99, z0 + 4.2) : p(r.range(xl + 0.4, xr - 0.6), 0, Z);
    s += pigeon(c, x, y, p.k(Z) * 0.3 / 40, perch);
  }
  // a train overhead: grit shaken loose from the deck
  if (o.train) s += rep(40, () => { const Z = r.range(z0 + 0.5, z1), [x, y] = p(r.range(xl, xr), r.range(0.3, PH), Z); return circle(x, y, f1(Math.max(0.4, p.k(Z) * 0.01)), P.gray, { sw: 0, op: 0.8 }); });
  return s;
}

// ---- the swarm: riders on stand-up e-scooters and bikes squeezing through toward us ---------------------------
const SHOUTS = ['DING!', 'DING DING', 'RING RING', 'BEEP BEEP', 'ON YOUR LEFT!', 'COMING THROUGH!', 'SORRY!'];
const SCOOT = [P.dark, mix(P.teal, P.dark, 0.2), P.red, mix(P.green, P.dark, 0.3), P.slate, P.orange];
// one rider: feet-on-the-ground point (x, y), person scale s, facing f (0 toward us, ±1 side-on, swerving)
function rider(c, kind, x, y, s, f, vp = [200, 110]) {
  const r = c.r, ex = r.pick(['grin', 'shout', 'laugh', 'talk', 'surprised', 'neutral', 'smile', 'angry']);
  const look = c.extra(kind === 'kick' ? r.pick(['f-child', 'm-child', 'f-preteen', 'm-preteen']) : r.pick(['f-young', 'm-young', 'm-adult', 'f-adult', 'm-teen', 'f-teen']));
  const col = r.pick(SCOOT), lit = after(c);
  let t = '';
  // speed lines trailing back from the silhouette toward the vanishing point
  const zoom = () => [-2.5, -2.1, -1.75, -1.4, -1.05, -0.62].map(a0 => { const a = c.r.chance(0.5) ? a0 : -Math.PI - a0, px = x + Math.cos(a) * 30 * s, py = y - 58 * s + Math.sin(a) * 56 * s, l = c.r.range(0.12, 0.22); return line(f1(px), f1(py), f1(px + (vp[0] - px) * l), f1(py + (vp[1] - py) * l), { sw: Math.max(0.5, 0.9 * s), op: 0.5 }); }).join('');
  if (kind === 'scoot-front' || kind === 'bike-front') {
    const bike = kind === 'bike-front', lift = bike ? 15 : 7;
    t += ellipse(f1(x), f1(y + 1), f1(14 * s), f1(3 * s), INK, { sw: 0, op: 0.25 });
    if (bike) t += ellipse(f1(x), f1(y - 19 * s), f1(2.4 * s), f1(10 * s), 'none', { sw: Math.max(0.8, 2 * s) });
    t += person(look, { x, y: y - lift * s, s, face: 0, pose: 'stand', arm: 'fwd', arm2: 'fwd', expression: ex });
    const hb = y - (lift + 64) * s, wr = bike ? 19.5 : 5.5;
    t += ellipse(f1(x), f1(y - wr * s), f1((bike ? 3.2 : 2.6) * s), f1(wr * s), INK, { sw: 0.6 }) + ellipse(f1(x), f1(y - wr * s), f1((bike ? 1.4 : 1.2) * s), f1(wr * 0.7 * s), mix(P.steel, P.gray, 0.3), { sw: 0 });
    if (bike) t += capsule([[x - 3 * s, y - 20 * s], [x - 2 * s, hb + 4 * s]], Math.max(0.8, 1.6 * s), col) + capsule([[x + 3 * s, y - 20 * s], [x + 2 * s, hb + 4 * s]], Math.max(0.8, 1.6 * s), col);
    else t += capsule([[x, y - 8 * s], [x, hb]], Math.max(1, 2.6 * s), col);
    t += capsule([[x - (bike ? 21 : 17) * s, hb - 2 * s], [x - 6 * s, hb], [x + 6 * s, hb], [x + (bike ? 21 : 17) * s, hb - 2 * s]], Math.max(0.8, 1.8 * s), P.steel);
    for (const sg of [-1, 1]) t += capsule([[x + sg * (bike ? 18 : 14) * s, hb - 1.6 * s], [x + sg * (bike ? 22 : 18) * s, hb - 2.2 * s]], Math.max(1, 3 * s), INK);
    if (bike && r.chance(0.6)) { // a basket, sometimes with a passenger
      if (r.chance(0.65)) t += animal(r.pick(['chihuahua:sit', 'yorkie:sit', 'pomeranian:sit']), x, f1(hb + 11 * s), s * 0.85, null, r.chance(0.5));
      t += rect(f1(x - 10 * s), f1(hb + 4 * s), f1(20 * s), f1(12 * s), mix(P.wood, P.sand, 0.3), { sw: Math.max(0.6, s), rx: f1(2 * s) }) + shade(f1(x - 10 * s), f1(hb + 4 * s), f1(20 * s), f1(12 * s), 'cross', 0.6);
    }
    const lamp = circle(f1(x), f1(hb + 9 * s), f1(Math.max(1, 2.6 * s)), lit ? '#fff4c0' : P.white, { sw: Math.max(0.5, 0.9 * s) });
    t += lit ? shine(c, lamp) : lamp;
    if (lit) t = lampPool(x, y + 2 * s, 22 * s, 5 * s, '#fff4c0') + t;
    t = zoom() + t;
  } else if (kind === 'ped-wall') {
    t += person(look, { x, y, s, face: 0, pose: 'stand', arm: r.pick(['up', 'crossed', 'up']), expression: r.pick(['surprised', 'worried', 'angry']), carry: r.pick(['coffee', null]) });
  } else {
    const flip = f < 0, name = kind === 'scoot-side' ? 'electric-scooter' : kind === 'kick' ? 'kick-scooter' : 'bicycle';
    const ps = kind === 'kick' ? s * 0.8 : s;
    t += ellipse(f1(x), f1(y + 1), f1(40 * s), f1(3 * s), INK, { sw: 0, op: 0.22 });
    t += pr(name, x, y, ps, { flip, color: kind === 'delivery' ? P.dark : col });
    if (kind === 'scoot-side') t += person(look, { x: x - f * 3 * s, y: y - 10 * s, s, face: f, pose: 'stand', arm: 'fwd', arm2: 'fwd', expression: ex });
    else if (kind === 'kick') t += person(look, { x: x - f * 4 * s, y: y - 6 * s, s, face: f, pose: 'stand', arm: 'fwd', arm2: 'fwd', expression: 'grin' });
    else {
      if (kind === 'delivery') t += pr('deliverybag', x - f * 15 * s, y - 56 * s, s * 1.05);
      t += person(look, { x, y: y - 16 * s, s, face: f, pose: 'sit', arm: 'fwd', arm2: 'fwd', expression: ex });
      if (kind === 'delivery') t += scaled(x + f * 0.5 * s, y - 88 * s, s * 1.15, () => pr('helmet', 0, 0, 1), flip);
    }
    t += rep(3, i => line(f1(x - f * (34 + i * 6) * s), f1(y - (18 + i * 14) * s), f1(x - f * (52 + i * 8) * s), f1(y - (18 + i * 14) * s), { sw: Math.max(0.5, 1.1 * s), op: 0.5 }));
  }
  return t;
}
// A little bell or shout in the air beside a rider.
const ding = (c, x, y, s) => { const str = c.r.pick(SHOUTS), size = f1(Math.min(8.5, Math.max(4.5, 5.5 * s))); return text(f1(x), f1(y), str, { size: f1(size), font: HELV, weight: 700, fill: P.red, rot: c.r.range(-12, 12) }) + path(`M${f1(x - size * 2)} ${f1(y - size * 0.4)}l${f1(-size * 0.5)} ${f1(-size * 0.4)}M${f1(x - size * 2)} ${f1(y + size * 0.1)}h${f1(-size * 0.6)}`, 'none', { sw: 0.8, stroke: P.red }); };
// Riders at spots [X, Z, kind?] far to near (camera p). Returns { far, near } split at zSplit (the approach clips the far ones to the mouth).
function swarm(c, p, spots, zSplit = Infinity) {
  const r = c.r, n = spots.length;
  const kinds = spots.map(sp => sp[2] || r.pick(['scoot-front', 'scoot-front', 'scoot-side', 'bike-side', 'bike-front', 'scoot-front']));
  // the nearest is an e-scooter coming straight at us, then a bike; a courier and a kid somewhere in the middle
  const set = (i, k) => { if (i >= 0 && i < n && !spots[i][2]) kinds[i] = k; };
  set(n - 1, 'scoot-front'); set(n - 2, 'bike-front'); set(n - 3, 'delivery'); set(Math.floor(n * 0.45), 'kick'); set(Math.floor(n * 0.25), 'delivery');
  let far = '', near = '';
  spots.forEach(([X, Z], i) => {
    const [x, y] = p(X, 0, Z), s = 1.7 * p.k(Z) / 100, kind = kinds[i];
    const f = kind.endsWith('front') || kind === 'ped-wall' ? 0 : X > 0.2 ? -1 : X < -0.2 ? 1 : r.pick([1, -1]);
    let t = rider(c, kind, x, y, s, f, [p.vx, p.vy]);
    if (s > 0.4 && kind !== 'ped-wall' && r.chance(0.5)) t += ding(c, x + r.pick([-1, 1]) * 16 * s, y - (kind === 'bike-front' ? 128 : 118) * s, s);
    if (Z > zSplit) far += t; else near += t;
  });
  return { far, near };
}

function approach(c, o) {
  const r = c.r, p = cam(200, 126, 250), season = seasonOf(c, o), steel = STEEL[o.steel] || o.steel || STEEL.green, snow = c.wx === 'snow';
  const WZ = 11, X0 = -0.3, X1 = 3.3, GZ = 8.6, WT = 3.9, LEN = 14, lamps = after(c) || o.lamps === 'on';
  const k = p.k(WZ), [, yG] = p(0, 0, WZ), [, yT] = p(0, WT, WZ);
  const xAt = X => p(X, 0, WZ)[0];
  let back = sky(c, 0, 0, 400, yG, { skyline: false });
  // trees on the far side of the embankment
  const cols = LEAVES[season] || [mix(P.woodDark, P.gray, 0.5)];
  for (let x = -20; x < 430; x += r.range(16, 28)) back += circle(f1(x), f1(r.range(26, 52)), f1(r.range(14, 24)), mix(r.pick(cols), c.T.sky[1], 0.35), { sw: 1 });
  // the top of the embankment: ballast and the track; a signal; the train
  const TZ = WZ + 2.8, [, yR] = p(0, WT + 0.45, TZ);
  back += rect(-2, yR, 404, yT - yR + 2, mix(P.gray, P.woodDark, 0.3), { sw: 0 }) + shade(-2, yR, 404, yT - yR, 'dots', 0.5);
  if (o.train) {
    const [, t1] = p(0, 7.6, TZ - 1.5), [, t2] = p(0, WT + 0.6, TZ - 1.5);
    back += trainSide(c, r.range(-320, -60), 430, t1, t2, o.line, f1(18 * p.k(TZ - 1.5)));
  } else {
    const [sx, sy] = p(6.2, WT + 0.4, TZ + 1), sk = p.k(TZ + 1), [, st] = p(6.2, WT + 4.2, TZ + 1);
    back += line(sx, sy, sx, st, { sw: 1.6, stroke: P.dark }) + rect(f1(sx - 0.35 * sk), f1(st - 0.2 * sk), f1(0.7 * sk), f1(1.3 * sk), INK, { sw: 0.8, rx: 2 });
    for (const [i, col] of [[0, '#d23b2c'], [1, mix(P.green, P.dark, 0.4)]]) { const l = circle(sx, f1(st + (0.15 + i * 0.5) * sk), f1(0.17 * sk), col, { sw: 0.5 }); back += after(c) && i === 0 ? shine(c, l) : l; }
    back += line(-2, yR + 1, 402, yR + 1, { sw: 1.4, stroke: P.steel });
  }
  // the fence along the top of the wall, weeds at its foot
  const [, yF] = p(0, WT + 1.8, WZ + 0.2);
  back += chainFence(c, -6, 406, yF, yT, { step: f1(2.5 * k), op: 0.8 }) + weeds(c, -4, 404, yT, 0.6 * k, season);
  // the retaining wall: coursed stone under a coping
  const stone = mix(P.concrete, P.sand, 0.28);
  back += rect(-2, yT, 404, yG - yT, stone, { sw: 1.4 });
  for (let Y = WT - 0.55, row = 0; Y > 0; Y -= 0.55, row++) {
    const [, y] = p(0, Y, WZ);
    back += line(-2, y, 402, y, { sw: 0.6, op: 0.45 });
    for (let x = (row % 2 ? -14 : 0) + r.range(0, 8); x < 410; x += r.range(20, 30)) back += line(f1(x), y, f1(x), f1(y - 0.55 * k), { sw: 0.6, op: 0.45 });
  }
  back += rect(-2, f1(yT - 0.22 * k), 404, f1(0.3 * k), mix(stone, P.white, 0.35), { sw: 1.1 });
  // damp: dark streaks under the coping, salts, moss at the foot
  for (let i = 0; i < 9; i++) { const x = r.range(0, 400), w = r.range(5, 12), l = r.range(14, 40); if (x > xAt(X0 - 1.7) && x < xAt(X1 + 1.7)) continue; back += path(`M${f1(x)} ${f1(yT + 3)}h${f1(w)}q${f1(-w * 0.2)} ${f1(l * 0.7)} ${f1(-w * 0.45)} ${f1(l)}q${f1(-w * 0.3)} ${f1(-l * 0.4)} ${f1(-w * 0.55)} ${f1(-l)}Z`, mix(P.olive, INK, 0.55), { sw: 0, op: 0.36 }); }
  back += rep(14, () => circle(f1(r.range(0, 400)), f1(yG - r.range(1, 5)), r.range(1, 2.4), mix(P.green, P.olive, 0.5), { sw: 0, op: 0.8 }));
  // a tag on the stone
  if (o.tag !== false) { const x0 = xAt(-6.4), y0 = p(0, 1.3, WZ)[1]; back += path(`M${f1(x0)} ${f1(y0)}c6 -14 10 10 16 -4s6 -10 12 2s8 -12 14 0`, 'none', { sw: 2.2, stroke: mix(P.plum, P.white, 0.15), op: 0.75 }) + path(`M${f1(x0 + 2)} ${f1(y0 + 7)}q20 4 40 -2`, 'none', { sw: 1.2, stroke: mix(P.sky, P.white, 0.2), op: 0.7 }); }
  // the concrete headwall around the portal
  const hx0 = X0 - 1.7, hx1 = X1 + 1.7, [ha, hb2] = [p(hx0, WT + 0.1, WZ - 0.05), p(hx1, 0, WZ - 0.05)];
  back += rect(ha[0], ha[1], f1(hb2[0] - ha[0]), f1(hb2[1] - ha[1]), mix(P.concrete, P.white, 0.18), { sw: 1.3 });
  for (let X = hx0 + 0.6; X < hx1; X += 0.6) { const [x] = p(X, 0, WZ); back += line(x, ha[1] + 2, x, hb2[1], { sw: 0.4, op: 0.25 }); }
  back += rect(f1(ha[0] - 2), f1(ha[1] - 0.2 * k), f1(hb2[0] - ha[0] + 4), f1(0.28 * k), mix(P.concrete, P.white, 0.35), { sw: 1.1 });
  back += rep(4, () => { const x = r.range(ha[0] + 4, hb2[0] - 8); return path(`M${f1(x)} ${f1(ha[1] + 6)}v${f1(r.range(12, 30))}`, 'none', { sw: r.range(2, 4), stroke: mix(P.olive, INK, 0.5), op: 0.3 }); });

  // ---- through the mouth: the passage itself, lit dimly, the bright far end, people inside
  const [mx0, my0] = p(X0, PH, WZ), [mx1, my1] = p(X1, 0, WZ);
  const n = Math.max(0, Math.min(14, Math.round(+o.scooters || 0)));
  const spotsA = [[1.8, 22], [1.1, 18.5], [2.2, 15.5], [1.4, 13], [1.8, 11.3], [1.0, GZ + 0.2], [2.0, GZ - 0.2], [0.3, 7], [2.5, 6.2], [1.0, 5.2], [-0.6, 4.5], [1.9, 3.9], [0.2, 3.3], [1.2, 2.9]];
  const sw = n ? swarm(c, p, spotsA.slice(Math.max(0, spotsA.length - n)), WZ) : { far: '', near: '' };
  const inner = passage(c, p, o, { xl: X0, xr: X1, z0: WZ, z1: WZ + LEN, near: 0.75, steel, lamps: lamps || o.lamps !== 'off', lampZ: [WZ + 3, WZ + 7, WZ + 11], drain: WZ + 6, signs: false, litter: 6 });
  const mouthLit = c.dark && (lamps || o.lamps !== 'off');
  if (mouthLit) c.hole(rect(mx0, my0, f1(mx1 - mx0), f1(my1 - my0), '#000', { sw: 0 }));
  back += c.clip(rect(mx0, my0, f1(mx1 - mx0), f1(my1 - my0), '#fff', { sw: 0 }), inner + sw.far + rect(mx0, my0, f1(mx1 - mx0), f1(my1 - my0), mouthLit ? '#3a2c12' : INK, { sw: 0, op: mouthLit ? 0.3 : 0.18 }));
  back += rect(mx0, my0, f1(mx1 - mx0), f1(my1 - my0), 'none', { sw: 1.4 });
  // the girder over the mouth: web, flanges, stiffeners, rivets, rust
  const gx0 = X0 - 0.75, gx1 = X1 + 0.75, GZf = WZ - 0.14;
  const [ga, gb] = [p(gx0, PH + 0.8, GZf), p(gx1, PH, GZf)];
  back += p.Q([[gx0, PH, GZf], [gx1, PH, GZf], [gx1, PH, WZ], [gx0, PH, WZ]], mix(steel, INK, 0.45), { sw: 0.8 });
  back += rect(ga[0], ga[1], f1(gb[0] - ga[0]), f1(gb[1] - ga[1]), steel, { sw: 1.3 }) + rect(ga[0], ga[1], f1(gb[0] - ga[0]), f1(0.1 * k), mix(steel, P.white, 0.15), { sw: 0.8 }) + rect(ga[0], f1(gb[1] - 0.1 * k), f1(gb[0] - ga[0]), f1(0.1 * k), mix(steel, P.white, 0.15), { sw: 0.8 });
  for (let X = gx0 + 0.35; X < gx1 - 0.2; X += 0.6) {
    const [x] = p(X, 0, GZf);
    back += rect(f1(x - 0.05 * k), f1(ga[1] + 0.1 * k), f1(0.1 * k), f1(0.6 * k), mix(steel, P.white, 0.07), { sw: 0.6 }) + rep(3, i => circle(f1(x), f1(ga[1] + (0.2 + i * 0.2) * k), 0.5, INK, { sw: 0 }));
    if (r.chance(0.5)) back += poly([[x + 2, gb[1]], [x + 3.4, gb[1]], [x + 2.8, gb[1] + r.range(4, 10)]], mix(P.rust, P.brick, 0.3), { sw: 0, op: 0.75 });
  }
  for (let x = ga[0] + 2; x < gb[0]; x += 3.4) back += circle(f1(x), f1(ga[1] + 0.05 * k), 0.45, INK, { sw: 0 }) + circle(f1(x), f1(gb[1] - 0.05 * k), 0.45, INK, { sw: 0 });
  if (snow) back += rect(ga[0], f1(ga[1] - 2.2), f1(gb[0] - ga[0]), 2.4, P.white, { sw: 0 }) + rect(-2, f1(yT - 0.22 * k - 2.4), 404, 2.6, P.white, { sw: 0 });
  // the caged lamp beside the mouth, and the signs: no cars; cyclists dismount
  { const [lx, ly] = p(X0 - 1.05, 2.95, WZ - 0.06); back += cagedLamp(c, lx, ly, 0.24 * k, lamps, lamps && after(c) ? lampPool(mx0 + 24, yG + 8, 44, 7) : ''); }
  const sign = (xa, xb, l1, l2, col) => { const [a, b] = [p(xa, 2.38, WZ - 0.06), p(xb, 1.73, WZ - 0.06)], cx = (a[0] + b[0]) / 2; return rect(a[0], a[1], f1(b[0] - a[0]), f1(b[1] - a[1]), P.white, { sw: 1 }) + rect(f1(a[0] + 1.2), f1(a[1] + 1.2), f1(b[0] - a[0] - 2.4), f1(b[1] - a[1] - 2.4), 'none', { sw: 0.6, stroke: col }) + text(f1(cx), f1(a[1] + 0.3 * k), l1, { size: f1(0.19 * k), font: HELV, weight: 700, fill: col }) + text(f1(cx), f1(a[1] + 0.53 * k), l2, { size: f1(0.19 * k), font: HELV, weight: 700, fill: col }); };
  back += sign(X0 - 1.55, X0 - 0.15, 'CYCLISTS', 'DISMOUNT', INK);
  { const [a, b] = [p(X0 - 0.2, 3.85, WZ - 0.06), p(X1 + 0.2, 3.38, WZ - 0.06)]; back += rect(a[0], a[1], f1(b[0] - a[0]), f1(b[1] - a[1]), P.white, { sw: 1 }) + text(f1((a[0] + b[0]) / 2), f1(b[1] - 0.12 * k), 'NO MOTOR VEHICLES', { size: f1(0.24 * k), font: HELV, weight: 700, fill: P.red }); }
  // pigeons on the coping and on the girder (spikes on part of it), and what they leave below
  const gTop = ga[1];
  back += spikes(f1(ga[0] + 2), f1(ga[0] + (gb[0] - ga[0]) * 0.45), gTop, 3.4);
  const np = Math.max(0, Math.min(10, +o.pigeons || 0));
  for (let i = 0; i < np; i++) {
    const onG = i % 3 === 0, x = onG ? r.range(xAt(X1 + 0.3), gb[0] - 3) : r.chance(0.5) ? r.range(10, ha[0] - 6) : r.range(hb2[0] + 6, 390), y = onG ? gTop : f1(yT - 0.22 * k);
    back += pigeon(c, f1(x), y, 0.55) + rep(2, () => circle(f1(x + r.range(-3, 3)), f1(y + r.range(6, 24)), 0.7, P.white, { sw: 0, op: 0.8 }));
  }

  // ---- the ground: apron in front of the wall, the end of the road, the sidewalks
  const walk = snow ? '#f1f3f2' : mix(P.concrete, P.white, 0.3), road = snow ? '#e8ecec' : ROAD;
  back += rect(-2, yG, 404, 302 - yG, snow ? '#eef1f1' : grassOf(season), { sw: 0 });
  back += p.Q([[-7, 0, GZ - 0.3], [7, 0, GZ - 0.3], [7, 0, WZ], [-7, 0, WZ]], snow ? '#eef0ef' : mix(P.concrete, P.sand, 0.18), { sw: 0 });
  for (const X of [-3.6, -0.4, 2.8]) { const [x1, y1] = p(X, 0, GZ - 0.3), [x2, y2] = p(X + 0.2, 0, WZ); back += line(x1, y1, x2, y2, { sw: 0.5, op: 0.3 }); }
  back += weeds(c, -4, xAt(X0) - 2, yG, 0.45 * k, season) + weeds(c, xAt(X1) + 2, 404, yG, 0.45 * k, season);
  back += p.Q([[-4, 0, 1], [4, 0, 1], [4, 0, GZ - 0.3], [-4, 0, GZ - 0.3]], road, { sw: 0 });
  back += c.clip(p.Q([[-4, 0, 1], [4, 0, 1], [4, 0, GZ - 0.3], [-4, 0, GZ - 0.3]], '#fff', { sw: 0 }), shade(0, 130, 400, 180, 'dots', 0.22));
  // tar snakes over the cracks, a manhole, the catch basin at the curb
  if (!snow) for (let i = 0; i < 6; i++) { let X = r.range(-3.4, 3.4), Z = r.range(2.4, GZ - 1); const pts = [p(X, 0, Z)]; for (let j = 0; j < 5; j++) { X += r.range(-0.5, 0.5); Z += r.range(0.2, 0.6); pts.push(p(X, 0, Z)); } back += path('M' + pts.map(q => q.join(' ')).join('L'), 'none', { sw: Math.max(0.6, 0.022 * p.k(Z)), stroke: mix(INK, ROAD, 0.35), op: 0.55 }); }
  back += p.Q([[3.95, 0.01, 6.9], [3.95, 0.14, 6.9], [3.95, 0.14, 7.8], [3.95, 0.01, 7.8]], INK, { sw: 0.6 }) + p.Q([[3.3, 0, 6.9], [3.95, 0, 6.9], [3.95, 0, 7.8], [3.3, 0, 7.8]], mix(P.dark, P.steel, 0.3), { sw: 0.7 });
  { const [x, y] = p(1.7, 0, 6.4), kk = p.k(6.4); back += ellipse(x, y, f1(0.33 * kk), f1(0.06 * kk), mix(P.dark, P.concrete, 0.3), { sw: 0.8 }) + ellipse(x, y, f1(0.24 * kk), f1(0.04 * kk), 'none', { sw: 0.5, stroke: P.steel }); }
  for (const sg of [-1, 1]) {
    back += p.Q([[sg * 4, 0, 1], [sg * 4, 0.15, 1], [sg * 4, 0.15, GZ - 0.3], [sg * 4, 0, GZ - 0.3]], P.gray, { sw: 0.8 });
    back += p.Q([[sg * 4, 0.15, 1], [sg * 6.6, 0.15, 1], [sg * 6.6, 0.15, WZ], [sg * 4, 0.15, WZ]], walk, { sw: 0 });
    for (let Z = 2; Z < WZ; Z += 1.5) { const [x1, y1] = p(sg * 4, 0.15, Z), [x2, y2] = p(sg * 6.6, 0.15, Z); back += line(x1, y1, x2, y2, { sw: 0.7, op: 0.35 }); }
  }
  if (c.wx === 'rain') for (const [X, Z] of [[-1.2, 3.6], [1.8, 5.2], [0.2, 7.4]]) { const [x, y] = p(X, 0, Z), kk = p.k(Z); back += ellipse(x, y, f1(0.9 * kk), f1(0.1 * kk), mix(c.T.sky[1], '#8f989e', 0.5), { sw: 0.5, op: 0.85 }) + line(x - 0.3 * kk, y, x + 0.2 * kk, y, { sw: 0.8, stroke: P.white, op: 0.6 }); }
  if (snow) for (const X of [-1.4, 0.6]) { const [x1, y1] = p(X, 0, 1.5), [x2, y2] = p(X + 0.3, 0, GZ - 0.3); back += line(x1, y1, x2, y2, { sw: 2.4, stroke: mix(P.concrete, P.gray, 0.3), op: 0.45 }); }
  // the right-hand corner house (porch and clapboard) and the hedges along both property lines
  {
    const [body, trim, acc] = houseCols(o.house), HX = 7.6, za = 3.5, zb = 10.6;
    back += p.Q([[HX, 0, za], [HX, 9, za], [HX, 9, zb], [HX, 0, zb]], body, { sw: 1.2 });
    for (let Y = 1.0; Y < 9; Y += 0.32) { const [x1, y1] = p(HX, Y, za), [x2, y2] = p(HX, Y, zb); back += line(x1, y1, x2, y2, { sw: 0.5, op: 0.35 }); }
    for (const zc of [6.2, 8.3, 10.0]) back += sideWin(c, p, HX, zc, 0.42, 4.2, 6.0, { trim, pl: 0.5 });
    back += p.Q([[6.9, 3.0, za], [HX, 3.0, za], [HX, 3.0, zb], [6.9, 3.0, zb]], mix(P.sky, P.white, 0.35), { sw: 0.9 }) + p.Q([[6.75, 3.0, za], [6.75, 3.4, za], [6.75, 3.4, zb], [6.75, 3.0, zb]], acc, { sw: 1 });
    for (const Z of [zb - 0.2, 8.6, 6.6, 4.6]) back += p.Q([[6.9, 0.9, Z], [6.9, 3.0, Z], [6.9, 3.0, Z + 0.18], [6.9, 0.9, Z + 0.18]], trim, { sw: 0.9 });
    back += p.Q([[6.9, 0, za], [6.9, 0.9, za], [6.9, 0.9, zb], [6.9, 0, zb]], mix(trim, P.dark, 0.2), { sw: 1 });
    const hedge = season === 'fall' ? mix(P.green, P.olive, 0.55) : season === 'winter' ? mix(P.woodDark, P.olive, 0.4) : mix(P.green, P.dark, 0.15);
    for (const X of [-6.7, 6.7]) {
      const top = [], bot = [];
      for (let Z = 1.2; Z <= WZ + 0.01; Z += 0.4) { top.push(p(X, 1.0 + r.range(-0.05, 0.06), Z)); bot.push(p(X, 0.15, Z)); }
      const shape = [...bot, ...top.slice().reverse()];
      back += poly(shape, hedge, { sw: 1.1 }) + c.clip(poly(shape, '#fff', { sw: 0 }), shade(0, 100, 420, 220, 'dots', 0.5));
      if (snow) back += poly(top.concat(top.slice().reverse().map(([x, y]) => [x, y + 2.5])), P.white, { sw: 0 });
    }
  }
  // the street tree on the right sidewalk
  const st = tree(c, ...p(5.3, 0.15, 9.8), 7 * p.k(9.8), season, { wide: 0.34, n: 8 });
  back += st.trunk;
  // leaves blown against the curb, the guardrail and the wall
  if (o.leaves) {
    for (let i = 0; i < 110; i++) {
      const band = r.int(0, 3), Z = band === 0 ? r.range(GZ - 0.5, GZ + 0.2) : band === 1 ? r.range(WZ - 0.6, WZ) : r.range(1.5, GZ - 0.4);
      const X = band === 2 ? r.pick([-1, 1]) * r.range(3.4, 3.95) : r.range(-6.6, 6.6), [x, y] = p(X, 0, Z), kk = p.k(Z);
      if (y > 304) continue;
      back += ellipse(x, y, f1(Math.max(0.8, 0.07 * kk)), f1(Math.max(0.5, 0.032 * kk)), r.pick(LEAVES.fall), { sw: kk > 40 ? 0.5 : 0, tf: `rotate(${r.int(-40, 40)} ${x} ${y})` });
    }
  }
  // parked cars along both curbs, nosed up to the dead end
  const nc = Math.max(0, Math.min(2, o.cars ?? 2));
  const carCols = [P.navy, P.red, P.white, P.slate, P.teal, mix(P.green, P.dark, 0.3), P.mustard];
  if (nc > 1) back += car(c, p, 4.0, 2.2, 1.1, 5.1, r.pick(carCols));
  back += pr('fire-hydrant', ...p(4.45, 0.15, 6.4), p.k(6.4) * 0.8 / 45);
  if (nc > 0) back += car(c, p, -3.95, -2.15, 4.4, 8.25, r.pick(carCols));
  // the barrier: guardrail across the road with a gap for people, bollards in the gap, end-of-road markers
  const rail = (xa, xb) => {
    let s = '';
    for (let X = xa + 0.15; X <= xb - 0.1; X += 1.6) s += p.Q([[X - 0.08, 0, GZ + 0.16], [X + 0.08, 0, GZ + 0.16], [X + 0.08, 0.8, GZ + 0.16], [X - 0.08, 0.8, GZ + 0.16]], mix(P.steel, P.dark, 0.25), { sw: 0.8 });
    s += p.Q([[xa, 0.82, GZ], [xb, 0.82, GZ], [xb, 0.82, GZ + 0.1], [xa, 0.82, GZ + 0.1]], mix(P.steel, P.white, 0.45), { sw: 0.6 });
    s += p.Q([[xa, 0.5, GZ], [xb, 0.5, GZ], [xb, 0.82, GZ], [xa, 0.82, GZ]], mix(P.steel, P.white, 0.22), { sw: 1.1 });
    for (const Y of [0.6, 0.72]) { const [x1, y1] = p(xa, Y, GZ), [x2, y2] = p(xb, Y, GZ); s += line(x1, y1, x2, y2, { sw: 0.6, op: 0.45 }); }
    if (snow) s += p.Q([[xa, 0.82, GZ], [xb, 0.82, GZ], [xb, 0.9, GZ], [xa, 0.9, GZ]], P.white, { sw: 0 });
    return s;
  };
  const marker = X => {
    const Zm = GZ - 0.06, pts = [[X - 0.16, 0.6, Zm], [X + 0.16, 0.6, Zm], [X + 0.16, 1.5, Zm], [X - 0.16, 1.5, Zm]];
    const [ax, ay] = p(X - 0.16, 1.5, Zm), [bx, by] = p(X + 0.16, 0.6, Zm), w = bx - ax, h = by - ay;
    let stripes = '';
    for (let i = -4; i < 6; i++) stripes += line(f1(ax + i * w * 0.5), f1(by), f1(ax + i * w * 0.5 + h * 0.55), f1(ay), { sw: w * 0.16, stroke: INK });
    return p.Q([[X - 0.035, 0, Zm + 0.02], [X + 0.035, 0, Zm + 0.02], [X + 0.035, 0.62, Zm + 0.02], [X - 0.035, 0.62, Zm + 0.02]], P.gray, { sw: 0.6 })
      + p.Q(pts, P.yellow, { sw: 0 }) + c.clip(p.Q(pts, '#fff', { sw: 0 }), stripes) + p.Q(pts, 'none', { sw: 1 });
  };
  back += rail(-4.4, X0 - 0.15) + rail(X1 + 0.15, 4.4);
  back += marker(X0 - 0.32) + marker(X1 + 0.32) + marker(-4.1);
  const kG = p.k(GZ);
  for (const X of [X0 + 0.83, X0 + 1.8, X0 + 2.77]) back += pr('bollard', ...p(X, 0, GZ), kG / 44, { color: mix(P.dark, steel, 0.3) });
  // the DEAD END sign on its post in front of the rail
  {
    const X = -2.4, Z = GZ - 0.3, kk = p.k(Z), [x, yb] = p(X, 0, Z), [, yc] = p(X, 2.05, Z), d = 0.54 * kk;
    back += p.Q([[X - 0.04, 0, Z], [X + 0.04, 0, Z], [X + 0.04, 2.05, Z], [X - 0.04, 2.05, Z]], '#8d9399', { sw: 0.7 });
    back += poly([[x, f1(yc - d)], [f1(x + d), yc], [x, f1(yc + d)], [f1(x - d), yc]], P.yellow, { sw: 1.3 }) + poly([[x, f1(yc - d * 0.88)], [f1(x + d * 0.88), yc], [x, f1(yc + d * 0.88)], [f1(x - d * 0.88), yc]], 'none', { sw: 0.7 });
    back += text(x, f1(yc - d * 0.04), 'DEAD', { size: f1(d * 0.36), font: HELV, weight: 700 }) + text(x, f1(yc + d * 0.36), 'END', { size: f1(d * 0.36), font: HELV, weight: 700 });
    if (snow) back += poly([[x, f1(yc - d)], [f1(x + d * 0.4), f1(yc - d * 0.6)], [f1(x - d * 0.4), f1(yc - d * 0.6)]], P.white, { sw: 0 });
  }
  // pigeons pecking on the apron
  if (ambient(c) && o.pigeons > 0) for (const [X, Z] of [[0.1, 9.6], [3.9, 9.9], [-3.2, 10.2]].slice(0, Math.ceil(o.pigeons / 3))) back += pigeon(c, ...p(X, 0, Z), p.k(Z) * 0.3 / 40, false);
  back += sw.near;

  // ---- front: the tree canopy over the right sidewalk, the near tree framing the left edge, weather
  let front = st.canopy;
  const tr = tree(c, 24, 200, 230, season, { wide: 0.36, n: 8 });
  front += capsule([[34, 330], [30, 140], [20, 40]], 15, mix(P.woodDark, P.gray, 0.3), { sw: 1.5 }) + c.clip(capsule([[34, 330], [30, 140], [20, 40]], 15, '#fff', { sw: 0 }), shade(5, 30, 50, 300, 'vlines', 0.35));
  front += tr.canopy;
  if (o.leaves && c.wx !== 'rain' && c.wx !== 'snow') front += rep(5, () => { const x = r.chance(0.5) ? r.range(60, 110) : r.range(300, 390), y = r.range(70, 230); return ellipse(f1(x), f1(y), 2.4, 1.2, r.pick(LEAVES.fall), { sw: 0.5, tf: `rotate(${r.int(-60, 60)} ${f1(x)} ${f1(y)})` }); });
  front += precip(c);

  const S = (X, Z, e) => p.slot(X, Z, e);
  return {
    back, front,
    slots: {
      left: S(-1.1, 3.15), center: S(-0.25, 3.05), right: S(1.15, 3.15),
      'back-left': S(-1.55, 4.9), 'back-center': S(-0.6, 5.3), 'back-right': S(1.9, 4.9),
      'at-dead-end': S(-1.75, GZ - 0.45, { face: 1 }), 'at-mouth': S(1.65, WZ + 0.4, { face: 2 }),
      'in-passage': S(1.6, WZ + 5, { face: 2 }), 'far-end': S(1.45, WZ + LEN + 1.2),
    },
    crowd: [S(1.9, WZ + 8, { face: 0 }), S(1.1, WZ + 2.5, { face: 2 }), S(-3.0, WZ - 1.2, { face: 1 }), S(4.2, WZ - 1.0, { face: -1 }), S(-0.9, 7.0),
      S(3.0, 6.2, { face: 0 }), S(-1.9, 5.6, { face: 2 }), S(2.6, 4.0), S(-2.1, 3.6, { face: 0 })],
  };
}

function inside(c, o) {
  const r = c.r, p = cam(200, 111, 200), steel = STEEL[o.steel] || o.steel || STEEL.green;
  const W = 1.8, Zn = 0.6, E = 13, lamps = after(c) || o.lamps !== 'off';
  const n = Math.max(0, Math.min(14, Math.round(+o.scooters || 0)));
  let back = rect(-2, -2, 404, 304, mix(P.dark, INK, 0.3), { sw: 0 });
  back += passage(c, p, o, { xl: -W, xr: W, z0: Zn, z1: E, near: 0.62, steel, lamps, lampZ: [2.6, 5.4, 8.4, 11.2], drain: 6.6, signs: true, litter: 14 });
  // the swarm: far to near, single file and in pairs, squeezing past the pedestrian on the wall
  let swarmSvg = '';
  if (n) {
    const spots = [];
    const zf = 12.4, zn = 1.7, lanes = [0.6, -0.55, 0.05, -0.95, 0.95, -0.2];
    for (let i = 0; i < n; i++) {
      const t = n === 1 ? 1 : i / (n - 1), Z = zf * Math.pow(zn / zf, Math.pow(t, 1.35));
      const lane = i === n - 1 ? -0.35 : i === n - 2 ? 1.0 : lanes[i % lanes.length] + r.range(-0.15, 0.15);
      spots.push([+lane.toFixed(2), +Z.toFixed(2)]);
    }
    // a pedestrian flattened against the wall, about three metres in
    if (n >= 4) { let i = 0; spots.forEach(([, Z], j) => { if (j < n - 2 && Math.abs(Z - 3.2) < Math.abs(spots[i][1] - 3.2)) i = j; }); spots[i] = [-1.52, spots[i][1], 'ped-wall']; }
    swarmSvg = swarm(c, p, spots).near;
  }
  back += swarmSvg;
  // ---- front: everyone in here stands in shade; only the far end is bright
  const [ax, ay] = p(-W, PH, E), [bx, by] = p(W, 0, E);
  const outside = `M-4 -4H404V304H-4ZM${ax} ${ay}H${bx}V${by}H${ax}Z`;
  // at night the lamps light the passage: it skips the night tint and goes warm and dim instead
  const lampLit = c.dark && lamps;
  if (lampLit) c.hole(path(outside, '#000', { sw: 0 }).replace('<path', '<path fill-rule="evenodd"'));
  let front = path(outside, lampLit ? '#3a2c12' : INK, { sw: 0, op: lampLit ? 0.34 : c.dark ? 0.05 : 0.16 }).replace('<path', '<path fill-rule="evenodd"');
  if (o.train) front += rep(6, i => { const [x1, y1] = p(-1.5 + i * 0.6, PS, 2.2 + i * 0.5); return path(`M${x1} ${f1(y1 + 8)}q4 -2 8 0t8 0`, 'none', { sw: 1, stroke: P.white, op: 0.5 }); });
  const S = (X, Z, e) => p.slot(X, Z, e);
  return {
    back, front,
    slots: {
      left: S(-0.84, 1.9), center: S(0, 1.86), right: S(0.88, 1.9),
      'back-left': S(-0.85, 2.65), 'back-center': S(0.08, 2.75), 'back-right': S(0.95, 2.65),
      'against-wall': S(-1.5, 3.6, { face: 0 }), 'in-passage': S(0.35, 7, { face: 2 }), 'far-end': S(-0.2, E + 1.3),
    },
    crowd: [S(0.6, 12, { face: 0 }), S(-0.5, 10.6, { face: 2 }), S(0.4, 9.2, { face: 0 }), S(-0.6, 7.8, { face: 2 }), S(0.7, 6.4),
      S(-0.5, 5.3, { face: 0 }), S(0.6, 4.4, { face: 2 }), S(-0.7, 3.5), S(0.8, 3.1, { face: 0 })],
  };
}

// ---- 2. station-corner -------------------------------------------------------------
// Flat elevations drawn in local units (u right, v up from the ground at 0, negative) at (x0, y0) and scale s.
function frame(x0, y0, s) {
  const X = u => f1(x0 + u * s), Y = v => f1(y0 + v * s), k = Math.max(0.45, Math.min(1, s * 1.1));
  const st = (o = {}) => ({ ...o, sw: (o.sw ?? 1.2) * k, rx: o.rx ? o.rx * s : undefined });
  return {
    X, Y, s,
    R: (u, v, w, h, fill, o) => rect(X(u), Y(v), f1(w * s), f1(h * s), fill, st(o)),
    PL: (pts, fill, o) => poly(pts.map(([u, v]) => [X(u), Y(v)]), fill, st(o)),
    L: (u1, v1, u2, v2, o = {}) => line(X(u1), Y(v1), X(u2), Y(v2), { ...o, sw: (o.sw ?? 1) * k }),
    C: (u, v, rr, fill, o) => circle(X(u), Y(v), f1(rr * s), fill, st(o)),
    E: (u, v, rx, ry, fill, o) => ellipse(X(u), Y(v), f1(rx * s), f1(ry * s), fill, st(o)),
    T: (u, v, str, o = {}) => text(X(u), Y(v), str, { ...o, size: f1(Math.max(4, (o.size || 10) * s)) }),
    SH: (u, v, w, h, name, op) => shade(X(u), Y(v), f1(w * s), f1(h * s), name, op),
    D: (d, fill, o) => path(d.replace(/(-?[\d.]+),(-?[\d.]+)/g, (m, a, b) => `${X(+a)} ${Y(+b)}`), fill, st(o)),
  };
}
// A window (in a frame) that may be lit after dark.
function fwin(c, F, u, v, w, h, o = {}) {
  const on = o.lit ?? ((c.dark && c.r.chance(o.p ?? 0.55)) || (c.dim && c.r.chance(0.25)));
  let s = F.R(u - 2, v - 2, w + 4, h + 4, o.trim || P.white, { sw: 1 });
  const g = F.R(u, v, w, h, on ? P.glow : o.glass || '#3d4656', { sw: 0.9 });
  s += on ? shine(c, g) : g;
  if (!on && c.r.chance(0.5)) s += F.R(u + 1, v + 1, w - 2, h * 0.3, c.r.pick([P.cream, P.white, P.rose]), { sw: 0 });
  if (o.sash !== false) s += F.L(u, v + h / 2, u + w, v + h / 2, { sw: 1.2, stroke: o.trim || P.white }) + F.L(u + w / 2, v, u + w / 2, v + h, { sw: 0.7 });
  return s;
}
const STATION_COLS = { // body, trim, roof, accent
  butter: [mix(P.mustard, P.cream, 0.5), P.cream, mix(P.green, P.dark, 0.35), mix(P.green, P.dark, 0.2)],
  barn: [mix(P.brick, P.rust, 0.35), P.cream, mix(P.slate, P.dark, 0.4), mix(P.green, P.dark, 0.3)],
  sage: [mix(P.sage, P.cream, 0.25), P.white, mix(P.brick, P.dark, 0.35), mix(P.plum, P.dark, 0.2)],
  cream: [P.cream, mix(P.green, P.dark, 0.3), mix(P.green, P.dark, 0.45), P.brick],
};
// The little wooden station house: clapboard cottage with a cross gable, a cupola on the ridge, a porch across the front.
// Local width 204, ground at v 0, finial at about v -212. Returns { s, door: [u, v] }.
function stationHouse(c, x0, y0, s, o) {
  const F = frame(x0, y0, s), [body, trim, roof, acc] = STATION_COLS[o.palette] || STATION_COLS.butter, lit = after(c), snow = c.wx === 'snow';
  let t = '';
  // cupola (behind the gable): louvred box, bell roof, finial and a little weathervane
  t += F.R(88, -176, 28, 28, body, { sw: 1.2 }) + rep(5, i => F.L(92, -170 + i * 4.4, 112, -170 + i * 4.4, { sw: 0.9 })) + F.R(84, -180, 36, 5, trim, { sw: 1 }) + F.R(84, -150, 36, 4, trim, { sw: 1 });
  t += F.D('M82,-180Q102,-184 102,-204Q102,-184 122,-180Z', roof, { sw: 1.2 }) + F.L(102, -204, 102, -214, { sw: 1.2 }) + F.C(102, -207, 1.6, P.mustard, { sw: 0.8 }) + F.D('M96,-214L108,-214M106,-216L109,-214L106,-212', 'none', { sw: 1 });
  // main roof (side gable), shingled, with cresting along the ridge
  t += F.PL([[-4, -104], [208, -104], [196, -148], [8, -148]], roof, { sw: 1.4 }) + F.SH(0, -146, 204, 40, 'hlines', 0.55);
  for (let u = 12; u < 194; u += 7) t += F.D(`M${u},-148L${u + 2},-153L${u + 4},-148`, 'none', { sw: 0.7 });
  if (snow) t += F.PL([[-4, -104], [208, -104], [205, -112], [-1, -112]], P.white, { sw: 0.8 }) + F.PL([[8, -148], [196, -148], [192, -140], [12, -140]], P.white, { sw: 0 });
  // walls: clapboard
  t += F.R(8, -104, 188, 104, body, { sw: 1.4 }) + F.SH(8, -104, 188, 104, 'hlines', 0.55);
  // the cross gable over the entrance: bargeboards with drops, stickwork, a round window
  t += F.PL([[50, -100], [154, -100], [102, -156]], body, { sw: 1.3 }) + F.SH(52, -150, 100, 50, 'hlines', 0.5);
  t += F.L(102, -152, 102, -100, { sw: 1.1, stroke: trim }) + F.L(66, -100, 102, -132, { sw: 1, stroke: trim }) + F.L(138, -100, 102, -132, { sw: 1, stroke: trim });
  t += F.C(102, -118, 9, trim, { sw: 1.1 }) + F.C(102, -118, 6.5, lit ? P.glow : '#3d4656', { sw: 0.8 }) + F.L(95.5, -118, 108.5, -118, { sw: 0.7 }) + F.L(102, -124.5, 102, -111.5, { sw: 0.7 });
  t += F.PL([[44, -98], [102, -160], [160, -98], [152, -98], [102, -150], [52, -98]], trim, { sw: 1.2 });
  for (const u of [64, 78, 126, 140]) { const v = -98 - (Math.abs(u - 102) < 40 ? (40 - Math.abs(u - 102)) * 1.07 : 0) - 8; t += F.L(u, v, u, v + 6, { sw: 1.1 }); }
  if (snow) t += F.PL([[44, -98], [102, -160], [160, -98], [156, -98], [102, -156], [48, -98]], P.white, { sw: 0 });
  // porch roof (shed) with a fascia carrying the sign, posts with brackets, railings, floor and steps
  t += F.PL([[-8, -84], [212, -84], [202, -100], [2, -100]], roof, { sw: 1.3 }) + F.SH(-4, -98, 210, 14, 'hlines', 0.4);
  if (snow) t += F.PL([[-8, -84], [212, -84], [208, -90], [-4, -90]], P.white, { sw: 0.6 });
  t += F.R(-8, -84, 220, 9, trim, { sw: 1.2 }) + rep(36, i => F.R(-6 + i * 6, -75, 3, 2.5, trim, { sw: 0.5 }));
  // windows and the double door, then the posts in front of them
  for (const u of [16, 56, 128, 168]) t += fwin(c, F, u, -66, 20, 38, { trim, p: 0.85 });
  const doorLit = lit || o.open;
  t += F.R(78, -72, 48, 64, trim, { sw: 1.2 }) + F.R(82, -66, 40, 58, doorLit ? (lit ? P.glow : mix(P.dark, INK, 0.3)) : acc, { sw: 1.1 });
  if (lit) c.hole(rect(F.X(82), F.Y(-66), f1(40 * s), f1(58 * s), '#000', { sw: 0 }));
  if (o.open && !lit) t += F.R(86, -38, 6, 30, P.steel, { sw: 0.7 }) + F.R(112, -38, 6, 30, P.steel, { sw: 0.7 }) + F.L(92, -32, 112, -32, { sw: 1.2, stroke: P.steel }) + rep(4, i => F.L(84, -60 + i * 5, 120, -60 + i * 5, { sw: 0.5, op: 0.4, stroke: P.gray }));
  else t += F.L(102, -66, 102, -8, { sw: 1 }) + F.R(86, -62, 12, 22, lit ? P.glow : GLASS, { sw: 0.8 }) + F.R(106, -62, 12, 22, lit ? P.glow : GLASS, { sw: 0.8 });
  // the sign: an enamel plate hung under the porch fascia, the line bullets beside it
  t += F.R(78, -74, 48, 9, INK, { sw: 0.9 }) + F.T(102, -67.3, 'SUBWAY', { size: 7, fill: P.white, font: HELV, weight: 700, ls: 0.6 });
  [].concat(o.lines || [o.line]).forEach((id, i, a) => { t += bullet(F.X(102 + (i - (a.length - 1) / 2) * 12), F.Y(-89), f1(5 * s), id); });
  for (const u of [0, 44, 160, 204]) {
    t += F.R(u - 3, -75, 6, 67, trim, { sw: 1 }) + F.E(u, -56, 4.2, 3, trim, { sw: 0.9 }) + F.E(u, -26, 4.2, 3, trim, { sw: 0.9 }) + F.R(u - 4.5, -14, 9, 6, trim, { sw: 0.9 });
    t += F.D(`M${u - 3},-75Q${u - 3},-70 ${u - 12},-75Z`, trim, { sw: 0.8 }) + F.D(`M${u + 3},-75Q${u + 3},-70 ${u + 12},-75Z`, trim, { sw: 0.8 });
  }
  for (const [a, b] of [[3, 41], [163, 201]]) { t += F.R(a, -36, b - a, 3, trim, { sw: 0.9 }) + F.R(a, -14, b - a, 2.5, trim, { sw: 0.8 }); for (let u = a + 4; u < b; u += 5) t += F.L(u, -33, u, -14, { sw: 1.1, stroke: trim }); }
  t += F.R(-10, -8, 224, 6, mix(P.slate, P.gray, 0.4), { sw: 1.1 }) + F.R(72, -3, 60, 3, mix(P.concrete, P.gray, 0.3), { sw: 0.9 });
  // a lantern under the porch roof
  const lan = F.R(99, -82, 6, 7, lit ? P.glow : '#f1ecda', { sw: 0.8 });
  t += lit ? shine(c, lan) : lan;
  if (lit) pool(c, F.X(102), F.Y(-70), 22 * s, 14 * s, P.glow, 0.25);
  return { s: t, door: [F.X(102), F.Y(-8)] };
}
// A subway globe lamp on a green post (the entrance sign of the old system): lit green after dark.
function globeLamp(c, x, y, h, s = 1) {
  const col = mix(P.green, P.dark, 0.35);
  let t = rect(f1(x - 3.5 * s), f1(y - 8 * s), f1(7 * s), f1(8 * s), col, { sw: 1 }) + capsule([[x, y - 6 * s], [x, y - h]], Math.max(1, 2.2 * s), col, { sw: 0.9 });
  t += rect(f1(x - 4 * s), f1(y - h - 3 * s), f1(8 * s), f1(4 * s), col, { sw: 0.9 }) + rect(f1(x - 5 * s), f1(y - h * 0.55), f1(10 * s), f1(2 * s), col, { sw: 0.7 });
  const g = circle(f1(x), f1(y - h - 9 * s), f1(7 * s), after(c) ? '#b9f0b0' : mix(P.green, P.sage, 0.45), { sw: 1.1 }) + rect(f1(x - 1.5 * s), f1(y - h - 18 * s), f1(3 * s), f1(3 * s), col, { sw: 0.6 });
  if (after(c)) { t = floorPool(c, x, y, 24 * s, 5 * s, '#c8f5c0', 0.3) + t + shine(c, g); pool(c, x, y - h - 9 * s, 8 * s, 8 * s, '#9be89a', 0.32); }
  else t += g + ellipse(f1(x - 2.4 * s), f1(y - h - 11.5 * s), f1(2 * s), f1(1.4 * s), P.white, { sw: 0, op: 0.7 });
  return t;
}
const DELI_WALL = { siding: mix(P.sky, P.white, 0.45), brick: P.brick, tan: mix(P.sand, P.brick, 0.25), gray: mix(P.gray, P.white, 0.3) };
const AWNS = { red: P.red, green: P.green, blue: P.navy, yellow: P.mustard, plum: P.plum, teal: P.teal };
// The corner deli: two floors of apartments over a shop with an awning. Local width 300, ground 0, top -300.
function deli(c, x0, y0, s, o) {
  const F = frame(x0, y0, s), r = c.r, lit = after(c), wallC = DELI_WALL[o.deliWall] || o.deliWall || DELI_WALL.siding, awn = AWNS[o.awning] || o.awning || P.red;
  let t = F.R(0, -300, 300, 300, wallC, { sw: 1.4 }) + F.SH(0, -300, 300, 190, o.deliWall === 'brick' ? 'brick' : 'hlines', 0.4) + F.R(-6, -306, 312, 10, mix(wallC, INK, 0.3), { sw: 1.2 });
  for (const v of [-282, -200]) for (const u of [22, 96, 178, 252]) t += fwin(c, F, u, v, 28, 46, { p: 0.6 });
  t += F.R(180, -170, 24, 12, P.white, { sw: 0.9 }) + F.SH(181, -169, 22, 10, 'vlines', 0.6);
  t += F.R(0, -122, 300, 10, P.steel, { sw: 1 }) + F.SH(0, -121, 300, 8, 'hlines', 0.6);
  // the awning
  t += F.PL([[-6, -112], [306, -112], [316, -86], [-16, -86]], awn, { sw: 1.4 }) + F.R(-16, -86, 332, 10, mix(awn, INK, 0.2), { sw: 1.2 });
  t += F.T(150, -93, o.deliName, { size: Math.min(20, 300 / (String(o.deliName).length * 0.62)), fill: P.white, ls: 1, weight: 700 });
  t += F.T(150, -78.6, o.deliSub, { size: 6.4, fill: P.white, ls: 0.4 });
  if (c.wx === 'snow') t += F.PL([[-6, -112], [306, -112], [304, -116], [-4, -116]], P.white, { sw: 0.6 });
  // storefront: windows, door, kickplate
  const glass = lit ? WARM : GLASS;
  t += F.R(0, -76, 300, 76, mix(awn, INK, 0.55), { sw: 1.3 });
  const wins = [[8, 142], [208, 86]];
  for (const [u, w] of wins) {
    const g = F.R(u, -72, w, 56, glass, { sw: 1.2 });
    t += lit ? shine(c, g) : g;
    for (let i = 0; i < 3; i++) { t += F.R(u + 2, -60 + i * 16, w - 4, 2, P.wood, { sw: 0.5 }); for (let k = 0; k < Math.floor((w - 6) / 7); k++) t += F.R(u + 3 + k * 7, -67 + i * 16, 5, 7, r.pick([P.red, P.yellow, P.blue, P.green, P.orange, P.white]), { sw: 0.4 }); }
  }
  // signs taped in the windows: coffee, the egg sandwich, ATM, hours
  t += F.R(14, -68, 44, 24, P.yellow, { sw: 0.9 }) + F.T(36, -58, 'HOT', { size: 7, font: HELV, weight: 700 }) + F.T(36, -50, 'COFFEE', { size: 6.4, font: HELV, weight: 700 });
  t += F.D('M24,-48L26,-44L31,-44L33,-48Z', P.white, { sw: 0.6 });
  t += F.R(64, -70, 80, 30, P.white, { sw: 0.9 }) + F.T(104, -61, 'BACON EGG', { size: 7.5, fill: P.red, font: HELV, weight: 700 }) + F.T(104, -53, '& CHEESE', { size: 7.5, fill: P.red, font: HELV, weight: 700 }) + F.T(104, -44.5, o.price, { size: 6.4, fill: INK, font: HELV, weight: 700 });
  t += F.R(20, -34, 116, 9, P.red, { sw: 0.7 }) + F.T(78, -27.5, 'BREAKFAST ALL DAY', { size: 6, fill: P.white, font: HELV, weight: 700 });
  t += F.R(214, -68, 34, 18, P.white, { sw: 0.8 }) + F.T(231, -60, 'ICE COLD', { size: 5, fill: P.blue, font: HELV, weight: 700 }) + F.T(231, -53.4, 'SODA', { size: 5.6, fill: P.blue, font: HELV, weight: 700 });
  t += F.R(252, -68, 36, 14, P.white, { sw: 0.8 }) + F.T(270, -59, 'OPEN 24H', { size: 5, fill: INK, font: HELV, weight: 700 });
  // the door with its stickers
  t += F.R(156, -78, 46, 78, mix(awn, INK, 0.4), { sw: 1.2 });
  const dg = F.R(161, -72, 36, 50, glass, { sw: 1 });
  t += (lit ? shine(c, dg) : dg) + F.R(164, -20, 30, 4, P.steel, { sw: 0.6 });
  t += F.R(165, -58, 18, 11, P.blue, { sw: 0.7, rx: 1 }) + F.T(174, -50.5, 'ATM', { size: 6.2, fill: P.white, font: HELV, weight: 700 });
  t += F.R(185, -44, 9, 7, P.mustard, { sw: 0.5 }) + F.R(166, -44, 14, 7, P.white, { sw: 0.5 }) + F.T(173, -39, 'EBT', { size: 4.6, fill: P.green, font: HELV, weight: 700 });
  const neon = F.R(166, -70, 26, 9, lit ? '#ff7a6a' : mix(P.red, P.white, 0.3), { sw: 0.8, rx: 3 }) + F.T(179, -63.3, 'OPEN', { size: 6.4, fill: lit ? P.white : P.red, font: HELV, weight: 700 });
  if (lit) { c.lit(neon); pool(c, F.X(179), F.Y(-66), 22 * s, 12 * s, '#ff7a6a', 0.35); } else t += neon;
  t += F.R(0, -16, 300, 16, mix(P.concrete, P.gray, 0.3), { sw: 1.1 }) + F.SH(0, -16, 300, 16, 'tile', 0.7);
  // the shop cat on the sill
  // out front: the ice chest, newspapers on a crate, flowers in buckets
  t += F.R(36, -40, 58, 40, P.white, { sw: 1.2 }) + F.R(38, -38, 54, 8, P.blue, { sw: 0.6 }) + F.T(65, -31.6, 'ICE', { size: 7, fill: P.white, font: HELV, weight: 700 }) + F.SH(38, -28, 54, 26, 'vlines', 0.3);
  t += pr('milk-crate', F.X(112), F.Y(2), 1.0 * s) + pr('newspaper-bundle', F.X(112), F.Y(-17), 1.0 * s) + pr('newspaper-bundle', F.X(112), F.Y(-27), 0.95 * s);
  t += pr('newspaper-box', F.X(226), F.Y(2), 0.95 * s);
  for (const u of [256, 280]) t += pr('flower-bucket', F.X(u), F.Y(2), 0.9 * s);
  if (o.cat) t += animal('cat', F.X(o.cat === 'right' ? 243 : 138), F.Y(o.cat === 'right' ? 1 : -16), 0.85 * s, o.catCol, o.cat !== 'right');
  return { s: t, door: [F.X(179), F.Y(0)] };
}
// A row of big old houses seen across the cut (or the street), small: gables, a turret, porches.
function farHouses(c, x0, x1, y, s, season) {
  const r = c.r, keys = Object.keys(HOUSES);
  let t = '';
  for (let x = x0; x < x1; x += r.range(95, 120) * s) {
    const F = frame(x, y, s), [body, trim, acc] = houseCols(r.pick(keys)), turret = r.chance(0.5);
    t += F.R(0, -120, 90, 120, body, { sw: 1.2 }) + F.SH(0, -120, 90, 120, 'hlines', 0.4);
    t += F.PL([[-6, -116], [96, -116], [45, -168]], mix(P.slate, P.dark, 0.3), { sw: 1.2 }) + F.PL([[14, -116], [76, -116], [45, -150]], body, { sw: 1 }) + fwin(c, F, 38, -142, 14, 18, { trim, p: 0.5 });
    if (turret) t += F.R(62, -150, 30, 110, mix(body, P.white, 0.1), { sw: 1.1 }) + F.PL([[58, -150], [96, -150], [77, -196]], mix(P.slate, P.dark, 0.3), { sw: 1.1 }) + fwin(c, F, 70, -134, 14, 22, { trim, p: 0.5 });
    for (const u of [10, 36]) t += fwin(c, F, u, -100, 16, 26, { trim, p: 0.5 });
    t += F.R(-8, -52, 106, 6, acc, { sw: 1 }) + rep(4, i => F.R(-4 + i * 32, -46, 4, 40, trim, { sw: 0.8 })) + F.R(-8, -8, 106, 8, mix(P.slate, P.gray, 0.4), { sw: 0.9 });
    if (c.wx === 'snow') t += F.PL([[-6, -116], [96, -116], [92, -121], [-2, -121]], P.white, { sw: 0 });
  }
  return t;
}
function sidewalk2(c, y0, y1, o = {}) {
  const r = c.r;
  let s = rect(-2, y0, 404, y1 - y0, o.col || mix(P.concrete, P.white, 0.25), { sw: 0 }) + line(-2, y0, 402, y0, { sw: 1.3 });
  for (let x = o.off ?? 24; x < 430; x += o.step || 62) s += line(x, y0, x - (o.lean ?? 14), y1, { sw: 0.8, op: 0.4 });
  if (c.wx === 'snow') s += rect(-2, y1 - 7, 404, 8, '#f4f6f6', { sw: 0, rx: 3 }) + rect(-2, y0, 404, 3, '#f4f6f6', { sw: 0 });
  if (c.wx === 'rain') for (let i = 0; i < 5; i++) s += ellipse(r.range(20, 380), r.range(y0 + 8, y1 - 4), r.range(10, 22), 2, '#c9d4d8', { sw: 0, op: 0.7 });
  return s;
}
function roadway(c, y0, y1) {
  const r = c.r;
  let s = rect(-2, y0, 404, y1 - y0, c.wx === 'snow' ? '#e3e7e7' : ROAD, { sw: 0 }) + shade(-2, y0, 404, y1 - y0, 'dots', 0.3);
  if (c.wx === 'rain') for (let i = 0; i < 6; i++) s += rect(r.range(0, 380), r.range(y0 + 2, y1 - 2), r.range(16, 40), 1.4, '#c9d4d8', { sw: 0, op: 0.6 });
  return s;
}
// a cobra-head street lamp
function cobra(c, x, y, h = 150, dir = 1) {
  const hx = x + dir * 22;
  let s = capsule([[x, y], [x, y - h]], 3, P.slate, { sw: 1.1 }) + path(`M${x} ${y - h + 2}Q${x + dir * 4} ${y - h - 10} ${hx} ${y - h - 8}`, 'none', { sw: 2.6, stroke: P.slate }) + rect(hx - 8, y - h - 12, 16, 6, P.slate, { sw: 1, rx: 2 });
  if (after(c)) { s = floorPool(c, hx, y - 4, 60, 9, P.glow, 0.3) + s + shine(c, rect(hx - 6, y - h - 7, 12, 3, P.glow, { sw: 0 })); pool(c, hx, y - h - 4, 14, 8, P.glow, 0.4); }
  return s;
}
// A small walker for the far sidewalk (ambient commuters).
const walker = (c, x, y, s, face) => person(c.extra(), { x, y, s, face, pose: c.r.pick(['walk', 'stand', 'walk']) });

function stationView(c, o) {
  const r = c.r, season = seasonOf(c, o), G = 214;
  let back = sky(c, 0, 0, 400, 200, { skyline: false });
  // across the cut: big old houses behind their trees
  back += farHouses(c, 150, 420, 160, 0.55, season);
  for (const x of [196, 262, 318]) { const t = tree(c, x, 176, r.range(92, 120), season, { wide: 0.38 }); back += t.trunk + t.canopy; }
  // the far wall of the cut with its fence and weeds; the cut drops away behind the near fence
  back += rect(180, 166, 230, 48, mix(P.concrete, P.dark, 0.45), { sw: 1.2 }) + shade(180, 166, 230, 48, 'brick', 0.35) + chainFence(c, 180, 410, 150, 166, { step: 30, op: 0.7 }) + weeds(c, 180, 410, 166, 8, season);
  back += rep(4, () => { const x = r.range(190, 400); return path(`M${f1(x)} 168q2 14 -1 26`, 'none', { sw: 2.4, stroke: mix(P.olive, INK, 0.5), op: 0.35 }); });
  if (o.train) back += c.clip(rect(180, 160, 230, 54, '#fff', { sw: 0 }), trainSide(c, r.range(30, 150), 420, 176, 230, o.line, 200));
  // the covered stairway stepping down into the cut beside the station house
  const sr = mix(P.green, P.dark, 0.35), [, trim] = STATION_COLS[o.palette] || STATION_COLS.butter;
  let stair = '';
  for (let i = 0; i < 3; i++) {
    const x = 212 + i * 22, y = 152 + i * 14;
    stair += rect(x, y, 24, 6, sr, { sw: 1.1 }) + rect(x, y + 6, 24, 3, trim, { sw: 0.8 }) + line(x + 22, y + 9, x + 22, 216, { sw: 1.6, stroke: trim });
  }
  stair += line(212, 186, 276, 226, { sw: 1.8, stroke: trim }) + line(212, 194, 276, 234, { sw: 1.2, stroke: trim });
  back += c.clip(rect(200, 140, 210, G - 140, '#fff', { sw: 0 }), stair);
  // the near fence along the cut, weeds at its foot, a sign
  back += chainFence(c, 214, 296, 172, G, { step: 27, op: 0.55 }) + weeds(c, 214, 296, G, 12, season);
  back += rect(266, 196, 26, 12, P.white, { sw: 0.8 }) + text(279, 201, 'NO', { size: 4.2, fill: P.red, font: HELV, weight: 700 }) + text(279, 206, 'TRESPASSING', { size: 4, fill: P.red, font: HELV, weight: 700 });
  // the corner across the street: the deli
  back += rect(296, 200, 110, 14, ROAD, { sw: 0 }) + rect(296, 203, 110, 3, mix(P.concrete, P.white, 0.2), { sw: 0.8 }) + deli(c, 300, 203, 0.33, o).s;
  // the station house
  const sh = stationHouse(c, 14, G, 1, o);
  back += sh.s;
  // sidewalk, curb, street
  back += sidewalk2(c, G, 280, { step: 58 }) + rect(-2, 280, 404, 5, P.gray, { sw: 1.2 }) + roadway(c, 285, 300);
  if (o.leaves) back += rep(30, () => ellipse(f1(r.range(0, 400)), f1(r.range(G + 4, 278)), 2.6, 1.4, r.pick(LEAVES.fall), { sw: 0 }));
  // globe lamps flanking the steps
  back += globeLamp(c, 74, 228, 78) + globeLamp(c, 158, 228, 78);
  back += pr('newspaper-box', 30, 236, 0.9) + pr('corner-trash-basket', 196, 238, 0.75) + cobra(c, 386, 280, 170, -1);
  if (ambient(c)) {
    back += walker(c, 318, 206, 0.33, 1) + walker(c, 396, 206, 0.33, r.pick([1, -1]));
    if (r.chance(0.6)) back += animal('pigeon', 132, 230, 1.1, null, true) + animal('pigeon', 240, 232, 1.0);
  }
  let front = precip(c);
  return {
    back, front,
    slots: {
      left: { x: 110, y: 278, s: 1.8 }, center: { x: 205, y: 282, s: 1.85 }, right: { x: 292, y: 278, s: 1.8 },
      'back-left': { x: 62, y: 238, s: 1.36 }, 'back-center': { x: 200, y: 236, s: 1.34 }, 'back-right': { x: 306, y: 238, s: 1.36 },
      'at-station-door': { x: sh.door[0], y: sh.door[1] - 1, s: 0.78 }, 'at-deli-door': { x: f1(300 + 179 * 0.33), y: 203, s: 0.33, face: -1 },
      'on-porch': { x: 160, y: 207, s: 0.8, face: -1 },
    },
    crowd: [{ x: 336, y: 205, s: 0.33 }, { x: 252, y: 222, s: 1.24 }, { x: 36, y: 224, s: 1.26 }, { x: 330, y: 226, s: 1.3 }, { x: 150, y: 230, s: 1.32 },
      { x: 60, y: 256, s: 1.6 }, { x: 345, y: 258, s: 1.62 }, { x: 160, y: 260, s: 1.66 }, { x: 250, y: 264, s: 1.7 }, { x: 18, y: 294, s: 1.95 }],
  };
}

function deliView(c, o) {
  const r = c.r, season = seasonOf(c, o), G = 214, Gs = 196;
  let back = sky(c, 0, 0, 400, 200, { skyline: false });
  // across the cross street: the station house small, its globes, the cut fence and trees
  back += farHouses(c, -60, 120, 150, 0.45, season);
  for (const x of [78, 118]) { const t = tree(c, x, 172, 96, season, { wide: 0.36 }); back += t.trunk + t.canopy; }
  back += rect(60, 166, 80, 30, mix(P.concrete, P.dark, 0.45), { sw: 1 });
  if (o.train) back += c.clip(rect(60, 150, 80, 46, '#fff', { sw: 0 }), trainSide(c, 30, 140, 170, 206, o.line, 130));
  back += chainFence(c, 62, 130, 170, Gs, { step: 17 }) + weeds(c, 62, 130, Gs, 8, season);
  back += stationHouse(c, -30, Gs, 0.46, o).s + globeLamp(c, -2, Gs + 6, 36, 0.46) + globeLamp(c, 36, Gs + 6, 36, 0.46);
  back += rect(-2, Gs, 404, 6, mix(P.concrete, P.white, 0.25), { sw: 1 }) + roadway(c, Gs + 6, G);
  for (let i = 0; i < 6; i++) back += rect(4 + i * 12, Gs + 7, 7, G - Gs - 8, P.white, { sw: 0, op: 0.85 });
  if (ambient(c)) back += walker(c, 52, Gs + 1, 0.3, 1) + (r.chance(0.6) ? walker(c, 12, Gs + 2, 0.3, 2) : '');
  // the deli, square-on
  const d = deli(c, 96, G, 1.02, o);
  back += d.s;
  back += sidewalk2(c, G, 280, { step: 64, off: 40 }) + rect(-2, 280, 404, 5, P.gray, { sw: 1.2 }) + roadway(c, 285, 300);
  if (after(c)) back += floorPool(c, 96 + 150 * 1.02, G + 10, 150, 9, P.glow, 0.35);
  back += rect(56, G, 40, 66, mix(P.concrete, P.white, 0.15), { sw: 0 }) + rect(60, G + 2, 30, 8, P.yellow, { sw: 0.8 }) + shade(60, G + 2, 30, 8, 'dots', 0.6);
  if (o.leaves) back += rep(26, () => ellipse(f1(r.range(0, 400)), f1(r.range(G + 4, 278)), 2.6, 1.4, r.pick(LEAVES.fall), { sw: 0 }));
  back += pr('fire-hydrant', 40, 270, 1.0);
  if (ambient(c) && r.chance(0.5)) back += animal('pigeon', 250, 248, 1.15, null, true);
  let front = precip(c);
  return {
    back, front,
    slots: {
      left: { x: 112, y: 278, s: 1.8 }, center: { x: 205, y: 282, s: 1.85 }, right: { x: 292, y: 278, s: 1.8 },
      'back-left': { x: 120, y: 238, s: 1.36 }, 'back-center': { x: 205, y: 236, s: 1.34 }, 'back-right': { x: 330, y: 238, s: 1.36 },
      'at-deli-door': { x: d.door[0], y: d.door[1] + 2, s: 1.0 }, 'at-station-door': { x: f1(-30 + 102 * 0.46), y: Gs - 4, s: 0.34 },
    },
    crowd: [{ x: 70, y: 199, s: 0.3 }, { x: 160, y: 222, s: 1.24 }, { x: 360, y: 224, s: 1.26 }, { x: 70, y: 228, s: 1.3 }, { x: 250, y: 230, s: 1.32 },
      { x: 40, y: 256, s: 1.6 }, { x: 345, y: 258, s: 1.62 }, { x: 160, y: 260, s: 1.66 }, { x: 255, y: 264, s: 1.7 }, { x: 385, y: 294, s: 1.95 }],
  };
}

export const bases = {
  // A quiet street dead-ends at the railway embankment (guardrail, bollards, a DEAD END sign); only a narrow, low,
  // dim walkway tunnel goes under the tracks to the street on the other side.
  // opts: view ('approach'|'inside'), train (false), line ('Q'), season ('fall'|'summer'|'spring'|'winter'), leaves (fall),
  //   pigeons (4), steel ('green'|'black'|'gray'|'rust'|'blue'), house ('sage'|'plum'|'butter'|'gray'|'blue'|'white'),
  //   lamps ('auto'|'on'|'off'), walls ('tile'|'concrete'|'brick'), tag (true), cars (2, approach: 0-2),
  //   scooters (0-14: an imagined swarm of e-scooters and bikes squeezing through toward us)
  'rail-underpass': {
    label: 'Dead end at the tracks, with a pedestrian passage under them',
    draw(c) {
      const o = def(c, { view: 'approach', train: false, line: 'Q', season: 'fall', leaves: null, pigeons: 4, steel: 'green', house: 'sage', lamps: 'auto',
        walls: 'tile', tag: true, cars: 2, scooters: 0 });
      if (o.leaves == null) o.leaves = seasonOf(c, o) === 'fall';
      return o.view === 'inside' ? inside(c, o) : approach(c, o);
    },
  },
  // The little wooden station house at the edge of the cut (clapboard, cross gable, cupola, porch, green globe lamps,
  // a covered stairway down to the platforms), and the corner deli across the street.
  // opts: view ('station'|'deli'), line ('Q'), lines ([..]), train (false), palette ('butter'|'barn'|'sage'|'cream'),
  //   open (station door open, true), season ('fall'), leaves (fall), deliName ('DELI GROCERY'), deliSub, awning ('red'|'green'|'blue'|'yellow'|'plum'|'teal'),
  //   deliWall ('siding'|'brick'|'tan'|'gray'), price ('$4.50'), cat (false|'left'|'right'), catCol
  'station-corner': {
    label: 'Old wooden station house and the corner deli',
    draw(c) {
      const o = def(c, { view: 'station', line: 'Q', lines: null, train: false, palette: 'butter', open: true, season: 'fall', leaves: null, deliName: 'DELI GROCERY',
        deliSub: 'SANDWICHES · COFFEE · GROCERIES', awning: 'red', deliWall: 'siding', price: '$4.50', cat: false, catCol: r => r.pick([P.orange, P.dark, P.gray, P.white]) });
      if (o.leaves == null) o.leaves = seasonOf(c, o) === 'fall';
      if (!o.lines) o.lines = [o.line];
      return o.view === 'deli' ? deliView(c, o) : stationView(c, o);
    },
  },
};

export const locations = [
  { id: 'underpass-under-the-tracks', name: 'Dead end with a passage under the tracks', hood: 'Brooklyn', borough: 'Brooklyn', base: 'rail-underpass',
    opts: { view: 'approach', train: true, line: 'Q', season: 'fall', pigeons: 5, steel: 'green', house: 'sage' }, tags: ['street', 'transit'] },
  { id: 'inside-the-underpass', name: 'Inside the passage under the tracks', hood: 'Brooklyn', borough: 'Brooklyn', base: 'rail-underpass',
    opts: { view: 'inside', train: false, line: 'Q', season: 'fall', pigeons: 4, steel: 'green' }, tags: ['street', 'transit'] },
  { id: 'scooters-swarming-the-passage', name: 'Scooters swarming the passage', hood: 'Brooklyn', borough: 'Brooklyn', base: 'rail-underpass',
    opts: { view: 'inside', train: false, line: 'Q', season: 'fall', pigeons: 1, steel: 'green', scooters: 12 }, tags: ['street', 'transit'] },
  { id: 'old-wooden-station-house', name: 'Old wooden station house', hood: 'Brooklyn', borough: 'Brooklyn', base: 'station-corner',
    opts: { view: 'station', line: 'Q', train: true, palette: 'butter', season: 'fall', awning: 'red' }, tags: ['street', 'transit'] },
  { id: 'deli-across-from-the-station', name: 'Corner deli across from the station', hood: 'Brooklyn', borough: 'Brooklyn', base: 'station-corner',
    opts: { view: 'deli', line: 'Q', palette: 'butter', season: 'fall', awning: 'red', deliWall: 'siding', cat: 'left' }, tags: ['street', 'transit'] },
];
