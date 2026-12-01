// sets/underpass.js — a railroad embankment through a neighbourhood of large old houses in central Brooklyn:
// the street underpass beneath the tracks, and the little wooden station house with the deli across the corner.
// Contract: dev/STUDIO.md §5; conventions: js/sets/reference.js. Every base draws no cast and returns { back, front, slots, crowd }.
import { INK, P, rect, circle, ellipse, path, poly, line, text, shade, mix, sky, precip, pool, capsule } from '../ink.js';
import { prop, PROPS } from '../props.js';
import { animal, person } from '../figure.js';

// ---- shared helpers -----------------------------------------------------------
const after = c => c.dark || c.dim;
const ambient = c => c.o?.ambient !== false;
const has = n => !!(n && PROPS[n]);
const pr = (n, x, y, s) => (has(n) ? prop(n, x, y, s) : '');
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
// A sodium fixture: a small box that glows after dark (and shines its pool below).
function fixture(c, x, y, w, floorY, on, squash = 0.25) {
  const head = rect(f1(x - w / 2), f1(y), f1(w), f1(Math.max(2, w * 0.32)), on ? SODIUM : P.gray, { sw: 0.9, rx: 1 });
  if (!on) return head + line(x, y, x, y - w * 0.3, { sw: 0.8 });
  pool(c, x, y + w * 0.2, w * 0.6, w * 0.4, SODIUM, 0.3);
  return floorPool(c, x, floorY, w * 1.7, w * 1.7 * squash, SODIUM, 0.3) + line(x, y, x, y - w * 0.3, { sw: 0.8 }) + shine(c, head);
}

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
  s += on ? shine(c, g) : g;
  if (!on && c.r.chance(0.5)) s += p.Q([[X, y1 - (y1 - y0) * 0.3, zc - hw], [X, y1, zc - hw], [X, y1, zc + hw], [X, y1 - (y1 - y0) * 0.3, zc + hw]], c.r.pick([P.cream, P.white, P.rose]), { sw: 0 });
  const [a, b] = [p(X, (y0 + y1) / 2, zc - hw), p(X, (y0 + y1) / 2, zc + hw)];
  s += line(a[0], a[1], b[0], b[1], { sw: 0.7 });
  return s;
}

// The far end of the passage (or anything past Z0): sunlit street, big old houses, trees, sky. Clipped to the box.
function farStreet(c, p, Z0, box, season, o) {
  const r = c.r, [bx, by, bw, bh] = box, day = !c.dark;
  const CL = -10.6, CB = -1.6;
  let s = sky(c, bx - 2, by - 2, bw + 4, p.vy - by + 6, { skyline: false, orb: false });
  s += rect(bx - 2, p.vy, bw + 4, by + bh - p.vy + 4, c.wx === 'snow' ? '#eef1f1' : grassOf(season), { sw: 0 });
  // houses on the left, behind their lawns: front facades in the plane X = -17
  const HZ = [[Z0 + 4, Z0 + 13], [Z0 + 16, Z0 + 27], [Z0 + 30, Z0 + 44], [Z0 + 48, Z0 + 66]];
  const hk = Object.keys(HOUSES);
  for (let i = HZ.length - 1; i >= 0; i--) {
    const [za, zb] = HZ[i], zm = (za + zb) / 2, [body, trim, acc] = houseCols(hk[(i + (o.farSeed || 0)) % hk.length]);
    const X = -17 - (i % 2) * 2;
    s += p.Q([[X, 0, za], [X, 7, za], [X, 10.5, zm], [X, 7, zb], [X, 0, zb]], body, { sw: 0.9 }) + p.Q([[X + 0.2, 7, za - 0.6], [X + 0.2, 10.8, zm], [X + 0.2, 7, zb + 0.6]], 'none', { sw: 1.3, stroke: acc });
    s += p.Q([[X + 1.8, 0.4, za + 0.5], [X + 1.8, 0.9, za + 0.5], [X + 1.8, 0.9, zb - 0.5], [X + 1.8, 0.4, zb - 0.5]], mix(body, P.dark, 0.25), { sw: 0.6 }) + p.Q([[X + 1.8, 2.9, za + 0.5], [X + 1.8, 3.3, za + 0.5], [X + 1.8, 3.3, zb - 0.5], [X + 1.8, 2.9, zb - 0.5]], trim, { sw: 0.6 });
    for (let z = za + 0.6; z < zb - 0.4; z += (zb - za - 1) / 4) { const [x1, y1] = p(X + 1.8, 0.9, z), [, y2] = p(X + 1.8, 2.9, z); s += line(x1, y1, x1, y2, { sw: 0.7, stroke: trim }); }
    for (const zc of [za + (zb - za) * 0.25, za + (zb - za) * 0.75]) s += sideWin(c, p, X, zc, (zb - za) * 0.09, 4.2, 5.9, { trim, pl: 0.6 });
  }
  // the road and the two sidewalks running away
  s += p.Q([[CL, 0, Z0], [CB, 0, Z0], [CB, 0, 600], [CL, 0, 600]], c.wx === 'snow' ? '#e9ecec' : mix(ROAD, P.white, 0.25), { sw: 0 });
  s += p.Q([[CB, 0, Z0], [1.6, 0, Z0], [1.6, 0, 600], [CB, 0, 600]], mix(P.concrete, P.white, 0.4), { sw: 0 }) + p.Q([[-13.6, 0, Z0], [CL, 0, Z0], [CL, 0, 600], [-13.6, 0, 600]], mix(P.concrete, P.white, 0.4), { sw: 0 });
  if (c.wx !== 'snow') s += p.Q([[-6.2, 0, Z0], [-6.0, 0, Z0], [-6.0, 0, 600], [-6.2, 0, 600]], P.yellow, { sw: 0 });
  // parked cars along the far curb (rear faces)
  for (const [zc, col] of [[Z0 + 14, r.pick([P.navy, P.red, P.slate])], [Z0 + 26, r.pick([P.white, P.teal, P.gray])]]) {
    s += p.Q([[-10.3, 0.3, zc + 4], [-8.6, 0.3, zc + 4], [-8.6, 0.9, zc + 4], [-10.3, 0.9, zc + 4]], mix(col, INK, 0.3), { sw: 0.6 });
    s += p.Q([[-8.6, 0.25, zc], [-8.6, 1.0, zc], [-8.6, 1.0, zc + 4], [-8.6, 0.25, zc + 4]], col, { sw: 0.7 });
    s += p.Q([[-10.3, 0.25, zc], [-8.6, 0.25, zc], [-8.6, 1.0, zc], [-10.3, 1.0, zc]], col, { sw: 0.8 }) + p.Q([[-10.1, 1.0, zc + 0.6], [-8.8, 1.0, zc + 0.6], [-8.9, 1.45, zc + 1.2], [-10.0, 1.45, zc + 1.2]], mix(P.navy, P.slate, 0.4), { sw: 0.7 });
    const [lx, ly] = p(-10.1, 0.75, zc), [rx2] = p(-8.8, 0.75, zc);
    s += rect(lx - 0.6, ly - 0.6, 1.4, 1.2, P.red, { sw: 0 }) + rect(rx2 - 0.8, ly - 0.6, 1.4, 1.2, P.red, { sw: 0 });
  }
  // street trees on both curbs, far to near
  const trees = [];
  for (const z of [Z0 + 3, Z0 + 15, Z0 + 30, Z0 + 52]) trees.push([-11.3, z]);
  for (const z of [Z0 + 8, Z0 + 24, Z0 + 46]) trees.push([-0.9, z]);
  trees.sort((a, b) => b[1] - a[1]);
  for (const [X, Z] of trees) {
    const [tx, ty] = p(X, 0, Z), k = p.k(Z);
    const t = tree(c, tx, ty, 9 * k, season, { wide: 0.34 });
    s += t.trunk + t.canopy;
  }
  // a cobra-head lamp down the block
  const [lx, ly] = p(-1.3, 0, Z0 + 20), lk = p.k(Z0 + 20);
  s += line(lx, ly, lx, ly - 7.5 * lk, { sw: 0.9, stroke: P.slate }) + line(lx, ly - 7.5 * lk, lx - 1.4 * lk, ly - 7.6 * lk, { sw: 0.9, stroke: P.slate });
  if (after(c)) { s += shine(c, rect(lx - 1.8 * lk, ly - 7.7 * lk, 0.9 * lk, 0.3 * lk + 1, P.glow, { sw: 0 })); pool(c, lx - 1.4 * lk, ly, 30, 4, P.glow, 0.3); }
  if (c.wx === 'rain') s += rep(6, () => ellipse(f1(r.range(bx, bx + bw)), f1(r.range(p.vy + 3, by + bh)), r.range(3, 8), 0.8, '#dfe7ea', { sw: 0, op: 0.7 }));
  // bright daylight washes the far end out a little: the eye is adjusted to the dark
  if (day) s += rect(bx - 2, by - 2, bw + 4, bh + 4, '#fffbea', { sw: 0, op: c.dim ? 0.12 : c.wx === 'gray' || c.wx === 'rain' ? 0.18 : 0.32 });
  return c.clip(rect(bx, by, bw, bh, '#fff', { sw: 0 }), s);
}

// ---- 1. rail-underpass -----------------------------------------------------------
// The street passes beneath the embankment: a steel plate-girder bridge on stone abutments.
// Shared geometry (metres): walls at X -13.6 and +1.6 (we walk on the right sidewalk, X -1.6..1.6),
// road X -10.6..-1.6, clearance 3.4 m, deck underside 3.9 m; the passage is 16 m long.
const WL = -13.6, WR = 1.6, CB = -1.6, CL = -10.6, HC = 3.4, HD = 3.9;

// Leaves fallen on the projected ground, heaped toward the curb.
function leafLitter(c, p, n, z0, z1, x0, x1) {
  const r = c.r, cols = LEAVES.fall;
  let s = '';
  for (let i = 0; i < n; i++) {
    const Z = r.range(z0, z1), X = r.chance(0.45) ? r.range(CB - 0.45, CB - 0.05) : r.range(x0, x1), [x, y] = p(X, X > CB ? 0.15 : 0, Z), k = p.k(Z);
    if (y > 305 || x < -10 || x > 410) continue;
    s += ellipse(x, y, f1(Math.max(0.8, 0.065 * k)), f1(Math.max(0.5, 0.03 * k)), r.pick(cols), { sw: k > 30 ? 0.5 : 0, tf: `rotate(${r.int(-40, 40)} ${x} ${y})` });
  }
  return s;
}
// Hairline cracks across sidewalk slabs.
function cracks(c, p, n, z0, z1) {
  const r = c.r;
  let s = '';
  for (let i = 0; i < n; i++) {
    let X = r.range(CB + 0.2, WR - 0.3), Z = r.range(z0, z1), d = '';
    const [x, y] = p(X, 0.15, Z);
    d = `M${x} ${y}`;
    for (let k = 0; k < 4; k++) { X += r.range(-0.35, 0.35); Z += r.range(0.15, 0.5); const [a, b] = p(Math.max(CB + 0.1, Math.min(WR - 0.1, X)), 0.15, Z); d += `L${a} ${b}`; }
    s += path(d, 'none', { sw: 0.7, op: 0.6 });
  }
  return s;
}
// A riveted steel column at (X, Z): front face lit, side face dark.
function column(c, p, X, Z, steel, lit = 0.25) {
  const w = 0.2;
  let s = p.Q([[X - w - 0.12, 0, Z - 0.12], [X + w + 0.12, 0, Z - 0.12], [X + w + 0.12, 0.45, Z - 0.12], [X - w - 0.12, 0.45, Z - 0.12]], mix(P.concrete, P.dark, 0.35), { sw: 0.8 });
  s += p.Q([[X + w, 0.45, Z], [X + w, HC, Z], [X + w, HC, Z + 0.4], [X + w, 0.45, Z + 0.4]], mix(steel, INK, 0.45), { sw: 0.8 });
  s += p.Q([[X - w, 0.45, Z], [X + w, 0.45, Z], [X + w, HC, Z], [X - w, HC, Z]], mix(steel, P.sand, lit), { sw: 1 });
  const [a] = p(X - w * 0.45, 0, Z), [b] = p(X + w * 0.45, 0, Z), [, yt] = p(X, HC, Z), [, yb] = p(X, 0.45, Z), k = p.k(Z);
  s += line(a, yt, a, yb, { sw: 0.6, op: 0.7 }) + line(b, yt, b, yb, { sw: 0.6, op: 0.7 });
  if (k > 14) for (let y = yt + 3; y < yb - 2; y += Math.max(3, k * 0.18)) s += circle(f1(a - k * 0.04), f1(y), f1(Math.max(0.35, k * 0.012)), INK, { sw: 0 }) + circle(f1(b + k * 0.04), f1(y), f1(Math.max(0.35, k * 0.012)), INK, { sw: 0 });
  // knee braces to the floor beam
  for (const sgn of [-1, 1]) { const [x1, y1] = p(X + sgn * w, HC - 0.7, Z), [x2, y2] = p(X + sgn * 0.85, HC, Z); s += line(x1, y1, x2, y2, { sw: Math.max(0.8, k * 0.03), stroke: mix(steel, INK, 0.3) }); }
  return s;
}

function approach(c, o) {
  const r = c.r, p = cam(240, 112, 300), season = seasonOf(c, o), steel = STEEL[o.steel] || o.steel || STEEL.green;
  const Z0 = 15, Z1 = 37, day = !c.dark, lamps = after(c) || o.lamps === 'on';
  const [, yTop] = p(0, 4.4, Z0), [, yBot] = p(0, HC, Z0), [, yG] = p(0, 0, Z0), [xWR] = p(WR, 0, Z0);
  let back = sky(c, 0, 0, 400, 150, { skyline: false });
  // trees on the embankment beyond the tracks
  const cols = LEAVES[season] || [mix(P.woodDark, P.gray, 0.5)];
  for (let x = -20; x < 430; x += r.range(18, 30)) back += circle(f1(x), f1(r.range(36, 52)), f1(r.range(14, 22)), mix(r.pick(cols), c.T.sky[1], 0.3), { sw: 1 });
  back += rect(-2, 50, 404, 110, mix(grassOf(season), P.dark, 0.3), { sw: 0 });
  // the train crossing on the bridge (or the empty track: the far rail and ties)
  if (o.train) back += trainSide(c, r.range(-230, -60), 420, 16, 66, o.line, 262);
  else back += rect(-2, 50, 404, 6, mix(P.woodDark, P.dark, 0.4), { sw: 0.8 }) + rep(40, i => rect(i * 10 + 2, 51, 5, 3, mix(P.woodDark, P.dark, 0.2), { sw: 0 })) + line(-2, 49, 402, 49, { sw: 1.4, stroke: P.steel });

  // ---- inside the passage, far to near
  const [ax, ay] = p(WL, HC, Z1), [bx, by] = p(WR, 0, Z1);
  back += farStreet(c, p, Z1, [ax, ay, bx - ax, by - ay], season, o);
  const dark = mix(P.dark, INK, 0.6), wall = mix(P.dark, INK, 0.45);
  // deck underside, then the floor beams with their lit faces
  back += p.Q([[WL - 1, HD, Z0], [WR + 1, HD, Z0], [WR + 1, HD, Z1], [WL - 1, HD, Z1]], dark, { sw: 0 });
  for (let Z = Z1 - 1.3; Z > Z0; Z -= 1.6) back += p.Q([[WL, HC, Z], [WR, HC, Z], [WR, HD, Z], [WL, HD, Z]], mix(steel, INK, 0.45), { sw: 0.7 });
  // the walls
  back += p.Q([[WL, 0, Z0], [WL, HD, Z0], [WL, HD, Z1], [WL, 0, Z1]], wall, { sw: 0.9 }) + p.Q([[WR, 0, Z0], [WR, HD, Z0], [WR, HD, Z1], [WR, 0, Z1]], mix(wall, P.concrete, 0.25), { sw: 0.9 });
  for (const Y of [1.1, 2.2]) { const [x1, y1] = p(WL, Y, Z0), [x2, y2] = p(WL, Y, Z1); back += line(x1, y1, x2, y2, { sw: 0.6, op: 0.4 }); }
  for (const Z of [19, 24, 29, 34]) back += p.Q([[WL, 0, Z], [WL, HD, Z], [WL, HD, Z + 0.6], [WL, 0, Z + 0.6]], mix(wall, P.concrete, 0.15), { sw: 0.6 });
  // damp streaks and white salts on the wall
  for (let i = 0; i < 5; i++) {
    const Z = r.range(16, 34), w = r.range(0.4, 1.2), Y = r.range(0.6, 2.2);
    back += p.Q([[WL, HD, Z], [WL, Y, Z + w * 0.3], [WL, Y - 0.3, Z + w * 0.5], [WL, HD, Z + w]], mix(P.olive, INK, 0.6), { sw: 0, op: 0.45 });
  }
  // a tag on the wall
  { const pts = Array.from({ length: 7 }, (_, i) => p(WL, 1.1 + Math.sin(i * 1.7) * 0.35, 20 + i * 0.45)); back += path('M' + pts.map(q => q.join(' ')).join('L'), 'none', { sw: 1.1, stroke: mix(P.blue, P.white, 0.2), op: 0.6 }); }
  // the floor: sidewalks and road, lighter toward the sunny far end
  const bands = [Z0, 20, 25, 30, 34, Z1];
  for (let i = 0; i < bands.length - 1; i++) {
    const t = i / (bands.length - 2), za = bands[i], zb = bands[i + 1];
    const sw2 = mix(mix(P.concrete, INK, 0.68), mix(P.concrete, P.white, 0.2), day ? t * t * t * 0.85 : 0), rd = mix(mix(ROAD, INK, 0.62), ROAD, day ? t * t * t : 0);
    back += p.Q([[CL, 0, za], [CB, 0, za], [CB, 0, zb], [CL, 0, zb]], rd, { sw: 0 }) + p.Q([[CB, 0.15, za], [WR, 0.15, za], [WR, 0.15, zb], [CB, 0.15, zb]], sw2, { sw: 0 }) + p.Q([[WL, 0.15, za], [CL, 0.15, za], [CL, 0.15, zb], [WL, 0.15, zb]], sw2, { sw: 0 });
  }
  for (const X of [CB, CL]) { const [x1, y1] = p(X, 0.15, Z0), [x2, y2] = p(X, 0.15, Z1); back += line(x1, y1, x2, y2, { sw: 0.8 }); }
  if (c.wx !== 'snow') { const [x1, y1] = p(-6.1, 0, Z0), [x2, y2] = p(-6.1, 0, Z1); back += line(x1, y1, x2, y2, { sw: 1, stroke: mix(P.yellow, INK, 0.3) }); }
  // lights hung under the deck; after dark they pool on the floor
  for (const [X, Z] of [[-6.1, 18], [-0.2, 23], [-6.1, 28], [-0.2, 33]]) { const [x, y] = p(X, HD - 0.2, Z), [, fy] = p(X, 0, Z); back += fixture(c, x, y, 0.8 * p.k(Z), fy, lamps, 1.6 / Z); }
  // the drip: water working through the deck, a dark wet patch below it
  { const X = -0.4, Z = 15.8, [x, yt] = p(X, HC, Z), [, yb] = p(X, 0.15, Z), k = p.k(Z);
    back += ellipse(x, yb, f1(0.7 * k), f1(0.12 * k), mix(P.dark, INK, 0.4), { sw: 0, op: 0.6 }) + ellipse(x, yb, f1(0.3 * k), f1(0.06 * k), 'none', { sw: 0.5, stroke: P.gray, op: 0.7 });
    for (const t of [0.22, 0.55, 0.82]) back += ellipse(x, f1(yt + (yb - yt) * t), 0.9, 1.5, mix(P.sky, P.white, 0.4), { sw: 0.4 }); }
  // steel columns along both curbs, silhouetted against the far end
  if (o.columns) for (const Z of [33, 27, 21]) back += column(c, p, CL, Z, steel, 0.1) + column(c, p, CB, Z, steel, 0.1);
  // leaves blown in
  if (o.leaves) back += leafLitter(c, p, 18, Z0, Z0 + 3, CB, WR);
  // a pigeon or two strutting in the passage
  if (ambient(c) && o.pigeons > 0) back += pigeon(c, ...p(-0.9, 0.15, 17.5), p.k(17.5) * 0.32 / 12, false);

  // ---- the bridge face
  // deck fence (chain-link) running the length of the embankment, weeds at its foot
  back += chainFence(c, -6, 406, 30, yTop, { step: 48, op: 0.8 });
  back += weeds(c, -4, 404, yTop, 10, season);
  // plate girder: web, flanges, stiffeners, rivets, rust
  const gx1 = xWR + 22;
  back += rect(-6, yTop, gx1 + 6, yBot - yTop, steel, { sw: 1.5 }) + rect(-6, yTop - 1.5, gx1 + 6, 3.5, mix(steel, P.white, 0.15), { sw: 1 }) + rect(-6, yBot - 3, gx1 + 9, 3.5, mix(steel, P.white, 0.15), { sw: 1 });
  for (let X = -15; X <= WR + 1; X += 1.5) {
    const [x] = p(X, 0, Z0);
    back += rect(f1(x - 2), yTop + 2, 4, yBot - yTop - 5, mix(steel, P.white, 0.08), { sw: 0.8 }) + rep(4, k => circle(f1(x), f1(yTop + 5 + k * 3.4), 0.55, INK, { sw: 0 }));
    if (r.chance(0.45)) back += poly([[x + 2, yBot - 3], [x + 3.4, yBot - 3], [x + 2.8, yBot - 3 - r.range(5, 12)]], mix(P.rust, P.brick, 0.3), { sw: 0, op: 0.8 });
    if (r.chance(0.3)) back += ellipse(f1(x + r.range(6, 22)), f1(r.range(yTop + 5, yBot - 6)), r.range(2, 4), r.range(1, 2), mix(steel, P.sage, 0.45), { sw: 0.4 });
  }
  for (let x = -4; x < gx1; x += 3.6) back += circle(f1(x), f1(yTop + 0.2), 0.45, INK, { sw: 0 }) + circle(f1(x), f1(yBot - 1.3), 0.45, INK, { sw: 0 });
  // clearance sign over the road
  const [sx] = p(-6.1, 0, Z0);
  back += rect(f1(sx - 22), yTop + 3, 44, 14, P.yellow, { sw: 1.1, rx: 1 }) + text(f1(sx), yTop + 8.6, 'CLEARANCE', { size: 4.6, font: HELV, weight: 700 }) + text(f1(sx), yTop + 14.8, o.clearance, { size: 6, font: HELV, weight: 700 });

  // the right abutment: dressed stone under a coping, the wing wall above
  const ab = mix(P.concrete, P.sand, 0.25);
  back += rect(xWR, yBot, 140, yG - yBot, ab, { sw: 1.4 });
  for (let y = yBot + 2, row = 0; y < yG - 2; y += 11, row++) {
    back += line(xWR, f1(y + 11), 410, f1(y + 11), { sw: 0.6, op: 0.45 });
    for (let x = xWR + (row % 2 ? 14 : 0); x < 410; x += r.range(22, 34)) back += line(f1(x), f1(y), f1(x), f1(y + 11), { sw: 0.6, op: 0.45 });
  }
  back += rect(xWR + gx1 - xWR - 2, yTop - 2, 140, yBot - yTop + 2, mix(P.concrete, P.gray, 0.3), { sw: 1.2 }) + shade(gx1 - 2, yTop, 140, yBot - yTop, 'hlines', 0.3);
  back += rect(xWR - 3, yBot - 2, 140, 5, mix(ab, P.white, 0.35), { sw: 1.1 });
  // damp: dark streaks under the coping, pale salts, moss at the foot
  for (let i = 0; i < 6; i++) { const x = xWR + r.range(4, 120), w = r.range(4, 12), l = r.range(12, 40); back += path(`M${f1(x)} ${yBot + 3}h${f1(w)}q${f1(-w * 0.2)} ${f1(l * 0.7)} ${f1(-w * 0.45)} ${f1(l)}q${f1(-w * 0.3)} ${f1(-l * 0.4)} ${f1(-w * 0.55)} ${f1(-l)}Z`, mix(P.olive, INK, 0.55), { sw: 0, op: 0.38 }); }
  back += rep(5, () => { const x = xWR + r.range(6, 120), y = r.range(yBot + 12, yG - 10); return path(`M${f1(x)} ${f1(y)}q4 2 9 0q3 3 7 1`, 'none', { sw: 0.7, stroke: P.white, op: 0.55 }); });
  back += rep(14, () => circle(f1(xWR + r.range(2, 128)), f1(yG - r.range(1, 6)), r.range(1, 2.4), mix(P.green, P.olive, 0.5), { sw: 0, op: 0.8 }));
  // the ledge: pigeon spikes on part of it, pigeons on the rest, and what pigeons leave below
  const ledgeY = yBot - 3;
  back += spikes(4, 36, ledgeY, 4) + spikes(92, 208, ledgeY, 4);
  const perches = [[42, 86], [214, xWR - 6], [xWR + 4, xWR + 60]];
  const n = Math.max(0, Math.min(10, +o.pigeons || 0));
  for (let i = 0; i < n; i++) {
    const [a, b] = perches[i % perches.length], x = r.range(a, b), y = x > xWR ? yBot - 2 : ledgeY;
    back += pigeon(c, f1(x), y, 0.62) + rep(3, () => circle(f1(x + r.range(-3, 3)), f1(y + r.range(6, 26)), 0.7, P.white, { sw: 0, op: 0.8 }));
  }
  if (c.wx === 'snow') back += rect(xWR - 3, yBot - 4.5, 140, 2.6, P.white, { sw: 0 }) + rect(-6, yTop - 3.5, gx1 + 6, 2.2, P.white, { sw: 0 });

  // ---- the street in front: road, our sidewalk, the hedge, the big house on the right
  back += rect(-2, yG, 404, 310 - yG, c.wx === 'snow' ? '#e8ecec' : ROAD, { sw: 0 }) + shade(-2, yG, 404, 310 - yG, 'dots', 0.25);
  back += p.Q([[WL, 0.15, Z0], [CL, 0.15, Z0], [CL, 0.15, 2], [WL, 0.15, 2]], mix(P.concrete, P.white, 0.25), { sw: 0 });
  if (c.wx !== 'snow') back += p.Q([[-6.2, 0, Z0], [-6.0, 0, Z0], [-6.0, 0, 3], [-6.2, 0, 3]], P.yellow, { sw: 0 }) + p.Q([[-6.45, 0, Z0], [-6.25, 0, Z0], [-6.25, 0, 3], [-6.45, 0, 3]], P.yellow, { sw: 0 });
  const walk = c.wx === 'snow' ? '#f1f3f2' : mix(P.concrete, P.white, 0.3);
  back += p.Q([[CB, 0, Z0], [CB, 0.15, Z0], [CB, 0.15, 1.6], [CB, 0, 1.6]], P.gray, { sw: 0.9 }) + p.Q([[CB, 0.15, Z0], [WR + 0.5, 0.15, Z0], [WR + 0.5, 0.15, 1.6], [CB, 0.15, 1.6]], walk, { sw: 0 });
  for (let Z = 2; Z < Z0; Z += 1.5) { const [x1, y1] = p(CB, 0.15, Z), [x2, y2] = p(WR, 0.15, Z); back += line(x1, y1, x2, y2, { sw: 0.8, op: 0.4 }); }
  { const [x1, y1] = p(0, 0.15, 1.6), [x2, y2] = p(0, 0.15, Z0); back += line(x1, y1, x2, y2, { sw: 0.7, op: 0.25 }); }
  if (c.wx !== 'snow') {
    back += cracks(c, p, 5, 3.2, 10);
    // one slab heaved by the roots of the street tree
  }
  if (c.wx === 'rain') for (const [X, Z] of [[0.4, 4.2], [-0.8, 7.5], [0.6, 11]]) { const [x, y] = p(X, 0.15, Z), k = p.k(Z); back += ellipse(x, y, f1(0.8 * k), f1(0.1 * k), mix(c.T.sky[1], '#8f989e', 0.5), { sw: 0.5, op: 0.85 }) + line(x - 0.3 * k, y, x + 0.2 * k, y, { sw: 0.8, stroke: P.white, op: 0.6 }); }
  if (c.wx === 'snow') for (const X of [CB + 0.4, -0.2]) { const [x1, y1] = p(X, 0.15, 2), [x2, y2] = p(X, 0.15, Z0); back += line(x1, y1, x2, y2, { sw: 2.2, stroke: mix(P.concrete, P.gray, 0.3), op: 0.5 }); }
  if (o.leaves) back += leafLitter(c, p, 70, 2.6, Z0, CB, WR) + leafLitter(c, p, 18, 4, Z0, -9, CB - 0.4);

  // the house: a big Queen Anne with a deep porch, set behind a hedge
  const [body, trim, acc] = houseCols(o.house);
  const HX = 3.8, za = 3.4, zb = 13.8, PX = 2.2;
  back += p.Q([[HX, 0, za], [HX, 9.5, za], [HX, 9.5, zb], [HX, 0, zb]], body, { sw: 1.3 });
  for (let Y = 1.0; Y < 9.5; Y += 0.32) { const [x1, y1] = p(HX, Y, za), [x2, y2] = p(HX, Y, zb); back += line(x1, y1, x2, y2, { sw: 0.5, op: 0.35 }); }
  back += p.Q([[HX, 0, za], [HX, 0.9, za], [HX, 0.9, zb], [HX, 0, zb]], mix(P.brick, P.sand, 0.3), { sw: 1 });
  for (const zc of [8.3, 10.6, 12.8]) back += sideWin(c, p, HX, zc, 0.5, 4.3, 6.1, { trim, pl: 0.5 });
  back += p.Q([[HX, 6.6, za], [HX, 6.9, za], [HX, 6.9, zb], [HX, 6.6, zb]], trim, { sw: 0.8 });
  back += sideWin(c, p, HX, 8.3, 0.5, 1.5, 3.0, { trim, pl: 0.7 }) + sideWin(c, p, HX, 12.8, 0.5, 1.5, 3.0, { trim, pl: 0.7 });
  back += p.Q([[HX, 0.95, 10.1], [HX, 2.9, 10.1], [HX, 2.9, 11.0], [HX, 0.95, 11.0]], acc, { sw: 1 }) + p.Q([[HX, 2.1, 10.25], [HX, 2.7, 10.25], [HX, 2.7, 10.85], [HX, 2.1, 10.85]], after(c) ? P.glow : GLASS, { sw: 0.7 });
  // porch: ceiling (blue, as porch ceilings are), floor, posts, railing, steps
  back += p.Q([[PX, 3.05, za], [HX, 3.05, za], [HX, 3.05, zb], [PX, 3.05, zb]], mix(P.sky, P.white, 0.35), { sw: 0.9 });
  back += p.Q([[PX, 0.95, za], [HX, 0.95, za], [HX, 0.95, zb], [PX, 0.95, zb]], mix(P.slate, P.gray, 0.4), { sw: 0.9 });
  back += p.Q([[PX, 0, za], [PX, 0.95, za], [PX, 0.95, zb], [PX, 0, zb]], mix(trim, P.dark, 0.15), { sw: 1 });
  back += c.clip(p.Q([[PX, 0.1, za], [PX, 0.85, za], [PX, 0.85, zb], [PX, 0.1, zb]], '#fff', { sw: 0 }), shade(280, 100, 140, 200, 'cross', 0.7));
  for (const Z of [zb - 0.15, 12.1, 10.4, 8.7, za + 0.2]) {
    if (Z > 10.0 && Z < 11.2) continue;
    back += p.Q([[PX, 0.95, Z], [PX, 3.05, Z], [PX, 3.05, Z + 0.18], [PX, 0.95, Z + 0.18]], trim, { sw: 0.9 });
  }
  for (const [z1, z2] of [[za + 0.3, 10.0], [11.2, zb - 0.2]]) {
    const [x1, y1] = p(PX, 1.85, z1), [x2, y2] = p(PX, 1.85, z2);
    back += line(x1, y1, x2, y2, { sw: 1.2, stroke: trim });
    for (let Z = z1; Z < z2; Z += 0.28) { const [a, b] = p(PX, 1.0, Z), [, d] = p(PX, 1.85, Z); back += line(a, b, a, d, { sw: 0.6, stroke: mix(trim, P.dark, 0.2) }); }
  }
  for (let i = 0; i < 3; i++) back += p.Q([[PX - 0.3 * (i + 1), 0.3 * (2 - i), 10.1], [PX - 0.3 * i, 0.3 * (2 - i), 10.1], [PX - 0.3 * i, 0.3 * (2 - i), 11.0], [PX - 0.3 * (i + 1), 0.3 * (2 - i), 11.0]], mix(P.slate, P.gray, 0.5 + i * 0.1), { sw: 0.7 });
  back += p.Q([[PX - 0.15, 3.05, za], [PX - 0.15, 3.45, za], [PX - 0.15, 3.45, zb], [PX - 0.15, 3.05, zb]], acc, { sw: 1.1 });
  { const [x, y] = p(HX - 0.1, 2.7, 9.9); const l = circle(x, y, 2.4, after(c) ? P.glow : '#f1ecda', { sw: 0.8 }); back += after(c) ? shine(c, l) : l; if (after(c)) pool(c, x, y + 2, 7, 6, P.glow, 0.4); }
  // the hedge along the property line, with a gate between stone posts
  const hedge = season === 'fall' ? mix(P.green, P.olive, 0.55) : season === 'winter' ? mix(P.woodDark, P.olive, 0.4) : mix(P.green, P.dark, 0.15);
  back += p.Q([[WR, 0, 1.5], [PX, 0, 1.5], [PX, 0, Z0], [WR, 0, Z0]], grassOf(season), { sw: 0 }) + p.Q([[WR, 0, 1.5], [WR, 0.25, 1.5], [WR, 0.25, 7.6], [WR, 0, 7.6]], mix(P.concrete, P.sand, 0.3), { sw: 1 });
  if (o.leaves) for (let i = 0; i < 30; i++) { const [x, y] = p(r.range(WR + 0.1, PX), 0, r.range(2, 8)); back += ellipse(x, y, 2.2, 1.1, r.pick(LEAVES.fall), { sw: 0 }); }
  { const [x1, y1] = p(WR, 0.95, 1.5), [x2, y2] = p(WR, 0.95, 7.6), [x3, y3] = p(WR, 0.4, 1.5), [x4, y4] = p(WR, 0.4, 7.6); back += line(x1, y1, x2, y2, { sw: 1.6 }) + line(x3, y3, x4, y4, { sw: 1.2 });
    for (let Z = 1.6; Z < 7.6; Z += 0.13) { const [a, b] = p(WR, 0.25, Z), [, d] = p(WR, 1.05, Z); back += line(a, b, a, d, { sw: Math.min(1.3, p.k(Z) * 0.012) }); } }
  for (const [z1, z2] of [[7.6, 10.0], [11.2, Z0 - 0.2]]) {
    const top = [], bot = [];
    for (let Z = z1; Z <= z2 + 0.01; Z += 0.4) { top.push(p(WR + 0.25, 0.95 + r.range(-0.05, 0.06), Z)); bot.push(p(WR, 0.15, Z)); }
    back += poly([...bot, ...top.slice().reverse()], hedge, { sw: 1.2 }) + c.clip(poly([...bot, ...top.slice().reverse()], '#fff', { sw: 0 }), shade(0, 100, 420, 220, 'dots', 0.5));
    for (let Z = z1 + 0.2; Z < z2; Z += 0.5) { const [x, y] = p(WR + 0.25, 0.92, Z), k = p.k(Z); back += circle(x, y, f1(0.2 * k), mix(hedge, P.white, 0.08), { sw: 0.8 }); }
    if (season === 'fall') back += rep(10, () => { const [x, y] = p(WR, r.range(0.4, 1.05), r.range(z1, z2)); return circle(x, y, f1(r.range(0.8, 1.8)), r.pick([P.rust, P.mustard, P.red]), { sw: 0 }); });
    if (c.wx === 'snow') back += poly(top.map(([x, y]) => [x, y]).concat(top.slice().reverse().map(([x, y]) => [x, y + 3])), P.white, { sw: 0 });
  }
  for (const Z of [10.0, 11.05]) back += p.Q([[WR, 0.15, Z], [WR, 1.35, Z], [WR, 1.35, Z + 0.25], [WR, 0.15, Z + 0.25]], mix(P.concrete, P.sand, 0.3), { sw: 0.9 }) + circle(...p(WR, 1.45, Z + 0.12), f1(0.13 * p.k(Z)), mix(P.concrete, P.sand, 0.3), { sw: 0.8 });
  // pigeons pecking on the sidewalk
  if (ambient(c) && o.pigeons > 0) for (const [X, Z] of [[-0.6, 7.2], [0.2, 8.4]]) back += pigeon(c, ...p(X, 0.15, Z), p.k(Z) * 0.32 / 12, false);

  // ---- front: the near street tree framing the left edge, rain or snow
  let front = '';
  const tr = tree(c, 24, 200, 230, season, { wide: 0.36, n: 8 });
  front += capsule([[50, 330], [46, 140], [36, 40]], 17, mix(P.woodDark, P.gray, 0.3), { sw: 1.5 }) + c.clip(capsule([[50, 330], [46, 140], [36, 40]], 17, '#fff', { sw: 0 }), shade(20, 30, 50, 300, 'vlines', 0.35));
  front += tr.canopy;
  if (o.leaves && c.wx !== 'rain' && c.wx !== 'snow') front += rep(5, () => { const x = r.chance(0.5) ? r.range(60, 110) : r.range(310, 390), y = r.range(70, 230); return ellipse(f1(x), f1(y), 2.4, 1.2, r.pick(LEAVES.fall), { sw: 0.5, tf: `rotate(${r.int(-60, 60)} ${f1(x)} ${f1(y)})` }); });
  front += precip(c);

  const S = (X, Z, e) => p.slot(X, Z, e);
  return {
    back, front,
    slots: {
      left: { x: 120, y: 280, s: 1.8 }, center: { x: 205, y: 284, s: 1.85 }, right: { x: 292, y: 280, s: 1.8 },
      'back-left': { x: 150, y: 238, s: 1.36 }, 'back-center': { x: 212, y: 234, s: 1.3 }, 'back-right': { x: 292, y: 238, s: 1.34 },
      'in-passage': S(-0.3, 21, { face: 2 }), 'far-end': S(-0.4, 40), 'at-gate': S(1.15, 10.6, { face: -1 }),
    },
    crowd: [S(-0.7, 24, { face: 0 }), S(0.6, 18, { face: 2 }), S(-0.9, 13.5), S(0.8, 10.5, { face: 0 }), S(-0.8, 8.2, { face: 2 }), S(1.0, 6.4),
      S(-1.0, 4.9, { face: 0 }), S(1.2, 3.9), S(1.35, 3.0, { face: 2 })],
  };
}

function inside(c, o) {
  const r = c.r, p = cam(210, 112, 220), season = seasonOf(c, o), steel = STEEL[o.steel] || o.steel || STEEL.green;
  const E = 13, Zn = 1.2, day = !c.dark, lamps = after(c) || o.lamps !== 'off';
  const [ax, ay] = p(WL, HC, E), [bx, by] = p(WR, 0, E);
  let back = rect(-2, -2, 404, 304, mix(P.dark, INK, 0.3), { sw: 0 });
  back += farStreet(c, p, E, [ax, ay, bx - ax, by - ay], season, { ...o, farSeed: 2 });
  const dark = mix(P.dark, INK, 0.2), wall = mix(P.concrete, P.dark, 0.45), lit = mix(steel, P.sand, 0.35);
  // deck underside, stringers, then the floor beams: their faces catch the light from the entrance behind us
  back += p.Q([[WL - 2, HD, Zn], [WR + 2, HD, Zn], [WR + 2, HD, E], [WL - 2, HD, E]], dark, { sw: 0 });
  for (const X of [-12.1, -8.6, -5.1, -1.6, 0.6]) back += p.Q([[X, HC + 0.15, Zn], [X, HD, Zn], [X, HD, E], [X, HC + 0.15, E]], mix(steel, INK, 0.5), { sw: 0.7 });
  for (let Z = E - 0.2; Z > 2.6; Z -= 1.6) {
    const [x1, y1] = p(WL - 2, HD, Z), [x2, y2] = p(WR + 2, HC, Z), k = p.k(Z);
    back += rect(x1, y1, x2 - x1, y2 - y1, mix(lit, P.dark, Math.min(0.6, (Z - 3) / 16)), { sw: 1.1 }) + rect(x1, f1(y2 - k * 0.07), x2 - x1, f1(k * 0.07), mix(steel, P.white, 0.15), { sw: 0.6 });
    for (let x = Math.max(-4, x1); x < Math.min(404, x2); x += Math.max(3, k * 0.22)) back += circle(f1(x), f1(y2 - k * 0.035), f1(Math.max(0.35, k * 0.012)), INK, { sw: 0 });
    if (r.chance(0.5)) { const x = r.range(0, 260); back += poly([[x, y2], [x + k * 0.04, y2], [x + k * 0.02, y2 + k * 0.25]], mix(P.rust, P.brick, 0.3), { sw: 0, op: 0.7 }); }
  }
  // right wall: pilasters, formwork lines, conduit, the damp patch, a tag, the caged lamp
  back += p.Q([[WR, 0, Zn], [WR, HD, Zn], [WR, HD, E], [WR, 0, E]], wall, { sw: 1.1 });
  for (const Y of [0.9, 1.8, 2.7]) { const [x1, y1] = p(WR, Y, Zn), [x2, y2] = p(WR, Y, E); back += line(x1, y1, x2, y2, { sw: 0.6, op: 0.35 }); }
  for (let Z = 1.4; Z < E; Z += Z < 4 ? 0.22 : 0.4) { const [x, y1] = p(WR, HC, Z), [, y2] = p(WR, 0, Z); back += line(x, y1, x, y2, { sw: 0.5, op: 0.16 }); }
  // an old stencil and the ghost of a torn bill
  { const [x, y] = p(WR - 0.02, 1.0, 4.4), [x2, y2] = p(WR - 0.02, 1.0, 4.0), ang = Math.atan2(y2 - y, x2 - x) * 180 / Math.PI;
    back += `<g transform="translate(${x} ${y}) skewY(${f1(ang)})">${text(0, 0, 'POST NO BILLS', { size: 7, fill: mix(P.white, wall, 0.4), font: HELV, weight: 700 })}</g>`;
    back += p.Q([[WR - 0.02, 1.5, 2.9], [WR - 0.02, 2.3, 2.9], [WR - 0.02, 2.25, 3.4], [WR - 0.02, 1.55, 3.45]], mix(P.cream, wall, 0.45), { sw: 0.6 }) + p.Q([[WR - 0.02, 1.7, 3.0], [WR - 0.02, 1.9, 3.0], [WR - 0.02, 1.9, 3.3], [WR - 0.02, 1.7, 3.3]], mix(P.red, wall, 0.45), { sw: 0 }); }
  for (const Z of [11.5, 8, 4.5]) back += p.Q([[WR - 0.15, 0, Z], [WR - 0.15, HC, Z], [WR - 0.15, HC, Z + 0.7], [WR - 0.15, 0, Z + 0.7]], mix(wall, P.concrete, 0.3), { sw: 0.8 }) + p.Q([[WR - 0.15, 0, Z], [WR - 0.15, HC, Z], [WR, HC, Z], [WR, 0, Z]], mix(wall, P.concrete, 0.55), { sw: 0.6 });
  { const [x1, y1] = p(WR - 0.05, 3.0, Zn), [x2, y2] = p(WR - 0.05, 3.0, E); back += line(x1, y1, x2, y2, { sw: 2.2, stroke: mix(P.steel, P.dark, 0.3) }); }
  { const pts = [];
    for (let i = 0; i <= 10; i++) pts.push([WR - 0.16, i % 2 ? r.range(0.4, 0.9) : r.range(0.2, 0.6), 5.4 + i * 0.32]);
    for (let i = 10; i >= 0; i--) pts.push([WR - 0.16, HC - r.range(0, 0.4), 5.4 + i * 0.32 + r.range(-0.15, 0.15)]);
    back += p.Q(pts, mix(P.olive, INK, 0.55), { sw: 0, op: 0.5 }) + path('M' + pts.slice(0, 11).map(q => p(...q).join(' ')).join('L'), 'none', { sw: 1, stroke: P.white, op: 0.55 });
    for (let i = 0; i < 6; i++) { const Z = r.range(5.5, 8.6), [x, y1] = p(WR - 0.16, HC, Z), [, y2] = p(WR - 0.16, r.range(0.3, 1.4), Z); back += line(x, y1, x, y2, { sw: 1.2, stroke: mix(P.olive, INK, 0.6), op: 0.5 }); } }
  { const pts = Array.from({ length: 9 }, (_, i) => p(WR - 0.16, 1.3 + Math.sin(i * 1.9) * 0.4 + (i % 3) * 0.1, 9.2 + i * 0.28)); back += path('M' + pts.map(q => q.join(' ')).join('L'), 'none', { sw: 2, stroke: mix(P.red, P.white, 0.15), op: 0.55 }) + path('M' + pts.map(([x, y]) => `${x} ${f1(y + 7)}`).join('L'), 'none', { sw: 1.2, stroke: mix(P.sky, P.white, 0.2), op: 0.5 }); }
  { const [x, y] = p(WR - 0.2, 2.5, 6.6), k = p.k(6.6), w = 0.32 * k;
    const head = rect(f1(x - w / 2), f1(y - w * 0.7), f1(w), f1(w * 1.2), lamps ? SODIUM : P.gray, { sw: 0.9, rx: 2 });
    back += rect(f1(x - w * 0.65), f1(y - w * 0.85), f1(w * 1.3), f1(w * 0.25), mix(P.steel, P.dark, 0.3), { sw: 0.8 }) + (lamps ? shine(c, head) : head) + rep(3, i => line(f1(x - w / 2 + (i + 1) * w / 4), f1(y - w * 0.7), f1(x - w / 2 + (i + 1) * w / 4), f1(y + w * 0.5), { sw: 0.8 }));
    if (lamps) { pool(c, x, y, w * 1.3, w * 1.1, SODIUM, after(c) ? 0.4 : 0.15); if (after(c)) back += floorPool(c, x - 34, p(WR, 0.15, 6.6)[1], 60, 9, SODIUM, 0.3); } }
  // the ledge along the top of the wall: spikes on part of it, pigeons on the rest
  { const [x1, y1] = p(WR - 0.2, HC - 0.05, 2.2), [x2, y2] = p(WR - 0.2, HC - 0.05, E); back += line(x1, y1, x2, y2, { sw: 1.6, stroke: mix(P.concrete, P.white, 0.2) }); }
  for (let Z = 9; Z < 12.2; Z += 0.25) { const [x, y] = p(WR - 0.2, HC - 0.05, Z), k = p.k(Z); back += path(`M${x} ${y}l${f1(-k * 0.02)} ${f1(-k * 0.09)}M${x} ${y}v${f1(-k * 0.1)}M${x} ${y}l${f1(k * 0.02)} ${f1(-k * 0.09)}`, 'none', { sw: 0.5, stroke: P.steel }); }
  const n = Math.max(0, Math.min(8, +o.pigeons || 0));
  for (let i = 0; i < n; i++) {
    const Z = 3.6 + i * 1.1 + r.range(0, 0.5);
    if (Z > 8.8) break;
    const [x, y] = p(WR - 0.25, HC - 0.05, Z), k = p.k(Z);
    back += pigeon(c, x, y, k * 0.3 / 12) + rep(3, () => circle(f1(x + r.range(-0.2, 0.2) * k), f1(y + r.range(0.4, 1.6) * k), f1(Math.max(0.6, k * 0.015)), P.white, { sw: 0, op: 0.75 }));
  }
  // floor: our sidewalk, the curb, the road; dark in the middle, light at both ends
  const bands = [Zn, 2.2, 3.2, 5, 7.5, 10, 11.8, E];
  for (let i = 0; i < bands.length - 1; i++) {
    const za = bands[i], zb = bands[i + 1], near = i === 0 ? 0.55 : i === 1 ? 0.3 : 0, far = Math.max(0, (zb - 8) / 5);
    const t = day ? Math.max(near, far * 0.7) : 0;
    back += p.Q([[CB, 0.15, za], [WR, 0.15, za], [WR, 0.15, zb], [CB, 0.15, zb]], mix(mix(P.concrete, INK, 0.5), mix(P.concrete, P.white, 0.3), t), { sw: 0 });
    back += p.Q([[CL - 3, 0, za], [CB, 0, za], [CB, 0, zb], [CL - 3, 0, zb]], mix(mix(ROAD, INK, 0.45), ROAD, t * 1.2), { sw: 0 });
  }
  back += p.Q([[CB, 0, Zn], [CB, 0.15, Zn], [CB, 0.15, E], [CB, 0, E]], mix(P.gray, P.dark, 0.3), { sw: 0.9 });
  for (let Z = 2.0; Z < E; Z += 1.5) { const [x1, y1] = p(CB, 0.15, Z), [x2, y2] = p(WR, 0.15, Z); back += line(x1, y1, x2, y2, { sw: 0.8, op: 0.35 }); }
  { const [x1, y1] = p(-6.1, 0, Zn), [x2, y2] = p(-6.1, 0, E); if (c.wx !== 'snow') back += line(x1, y1, x2, y2, { sw: 2, stroke: mix(P.yellow, INK, 0.35) }); }
  back += cracks(c, p, 4, 1.6, 6);
  // the drip, and the wet patch it keeps alive
  { const X = 1.05, Z = 5.2, [x, yt] = p(X, HD, Z), [, yb] = p(X, 0.15, Z), k = p.k(Z);
    back += ellipse(x, yt + 3, f1(0.5 * k), f1(0.12 * k), mix(P.olive, INK, 0.5), { sw: 0, op: 0.6 });
    back += ellipse(x, yb, f1(0.9 * k), f1(0.16 * k), mix(P.dark, INK, 0.35), { sw: 0, op: 0.65 }) + ellipse(x, yb, f1(0.45 * k), f1(0.08 * k), 'none', { sw: 0.7, stroke: mix(P.gray, P.white, 0.3), op: 0.7 }) + ellipse(x, yb, f1(0.2 * k), f1(0.04 * k), 'none', { sw: 0.6, stroke: P.white, op: 0.6 });
    for (const t of [0.12, 0.38, 0.66, 0.9]) back += path(`M${x} ${f1(yt + (yb - yt) * t - 3)}q2 3.2 0 4.2q-2 -1 0 -4.2Z`, mix(P.sky, P.white, 0.45), { sw: 0.5 });
    back += path(`M${x - 4} ${yb - 1}l-2 -3M${x + 4} ${yb - 1}l2 -3M${x} ${yb - 2}v-3`, 'none', { sw: 0.6, stroke: P.white, op: 0.7 }); }
  // riveted columns along the curb, against the light
  if (o.columns) for (const Z of [11, 7.5]) back += column(c, p, CB, Z, steel, 0.2);
  // lamps hung from the deck
  for (const Z of [9.8, 5.6]) { const [x, y] = p(-1.0, HC + 0.1, Z), [, fy] = p(-1.0, 0, Z); back += fixture(c, x, y, 0.7 * p.k(Z), fy, after(c), 1.6 / Z); }
  if (o.leaves) back += leafLitter(c, p, 26, Zn + 0.3, 4.5, CB, WR) + leafLitter(c, p, 6, 9, E, CB, WR);
  if (ambient(c) && o.pigeons > 0) back += pigeon(c, ...p(-1.2, 0.15, 3.4), p.k(3.4) * 0.3 / 12, false);
  if (c.wx === 'rain') back += ellipse(...p(-2.4, 0, 6), 40, 4, mix(P.slate, P.sky, 0.3), { sw: 0, op: 0.5 });
  // a train overhead: grit shaken loose from the deck
  if (o.train) for (let i = 0; i < 40; i++) { const Z = r.range(3, E), [x, y] = p(r.range(-8, 1.4), r.range(0.4, HC), Z); back += circle(x, y, f1(Math.max(0.4, p.k(Z) * 0.01)), P.gray, { sw: 0, op: 0.8 }); }
  // ---- front: everyone in here stands in shade; the light from behind us warms the ground at our feet
  let front = path(`M-4 -4H404V304H-4ZM${ax} ${ay}H${bx}V${by}H${ax}Z`, INK, { sw: 0, op: c.dark ? 0.06 : 0.22 }).replace('<path', '<path fill-rule="evenodd"');
  front += precip(c, ax, ay, bx - ax, by - ay);
  if (o.train) front += rep(6, i => { const [x1, y1] = p(-9 + i * 1.8, HD + 0.1, 3.4 + i * 0.4); return path(`M${x1} ${f1(y1 + 6)}q4 -2 8 0t8 0`, 'none', { sw: 1, stroke: P.white, op: 0.5 }); });
  const S = (X, Z, e) => p.slot(X, Z, e);
  return {
    back, front,
    slots: {
      left: { x: 112, y: 278, s: 1.8 }, center: { x: 200, y: 282, s: 1.85 }, right: { x: 292, y: 278, s: 1.8 },
      'back-left': { x: 138, y: 236, s: 1.32 }, 'back-center': { x: 205, y: 232, s: 1.28 }, 'back-right': { x: 282, y: 236, s: 1.32 },
      'in-passage': S(-0.3, 8, { face: 2 }), 'far-end': S(-0.6, 14.5),
    },
    crowd: [S(-0.9, 12.5, { face: 0 }), S(0.4, 10.5, { face: 2 }), S(-0.4, 9, { face: 0 }), S(0.7, 6.8, { face: 2 }), S(-1.0, 5.6), S(1.0, 4.4, { face: 0 }),
      S(-1.1, 3.4, { face: 2 }), S(1.2, 2.7), S(-1.2, 2.2, { face: 0 })],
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
  // A short, dim street underpass beneath a railroad embankment: riveted plate girders on stone abutments,
  // pigeons on the ledges, a dripping spot, bright fall daylight at both ends.
  // opts: view ('approach'|'inside'), train (false), line ('Q'), season ('fall'|'summer'|'spring'|'winter'), leaves (fall),
  //   pigeons (4), steel ('green'|'black'|'gray'|'rust'|'blue'), house ('sage'|'plum'|'butter'|'gray'|'blue'|'white'), columns (true),
  //   clearance (sign text), lamps ('auto'|'on'|'off')
  'rail-underpass': {
    label: 'Street underpass beneath the train tracks',
    draw(c) {
      const o = def(c, { view: 'approach', train: false, line: 'Q', season: 'fall', leaves: null, pigeons: 4, steel: 'green', house: 'sage', columns: true, clearance: "11'-6\"", lamps: 'auto' });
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
  { id: 'underpass-under-the-tracks', name: 'Underpass under the train tracks', hood: 'Brooklyn', borough: 'Brooklyn', base: 'rail-underpass',
    opts: { view: 'approach', train: true, line: 'Q', season: 'fall', pigeons: 5, steel: 'green', house: 'sage' }, tags: ['street', 'transit'] },
  { id: 'inside-the-underpass', name: 'Inside the underpass', hood: 'Brooklyn', borough: 'Brooklyn', base: 'rail-underpass',
    opts: { view: 'inside', train: false, line: 'Q', season: 'fall', pigeons: 4, steel: 'green' }, tags: ['street', 'transit'] },
  { id: 'old-wooden-station-house', name: 'Old wooden station house', hood: 'Brooklyn', borough: 'Brooklyn', base: 'station-corner',
    opts: { view: 'station', line: 'Q', train: true, palette: 'butter', season: 'fall', awning: 'red' }, tags: ['street', 'transit'] },
  { id: 'deli-across-from-the-station', name: 'Corner deli across from the station', hood: 'Brooklyn', borough: 'Brooklyn', base: 'station-corner',
    opts: { view: 'deli', line: 'Q', palette: 'butter', season: 'fall', awning: 'red', deliWall: 'siding', cat: 'left' }, tags: ['street', 'transit'] },
];
