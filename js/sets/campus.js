// sets/campus.js — a 1930s Georgian-revival college campus in central Brooklyn (unnamed: no real college,
// building or street names, no seals). Contract: dev/STUDIO.md §5; conventions: js/sets/reference.js.
// Helper ideas copied (not imported) from js/sets/streets.js, parks.js and civic.js.
//
// One base, `college-campus`, with opts.view:
//   road  (default) the campus road outside: iron fence and brick piers, the Georgian halls and the clock tower
//         beyond the trees, the chiller plant's stack, a crosswalk, parked cars. opts.sunBehind tower|chiller|none.
//   gate  a pedestrian entrance: piers, open iron gate, guard booth with the guard, PLEASE HAVE ID READY, turnstiles.
//   quad  the newer glass-and-terracotta building with its cantilever beside the synthetic-turf soccer field.
//   lawn  the old quad: lawn, brick paths, benches, the clock tower front and centre. opts.sunBehind tower|none.
// Shared opts: season (fall by default; winter in snow), ambient (false: no painted students or guard),
// cars (road: 0–3 parked cars), sunBehind. Every view returns a `sun` slot: where a low sun sits (for `glare`).
import { INK, P, rect, circle, ellipse, path, poly, line, text, capsule, shade, mix, sky, precip, pool, scaled } from '../ink.js';
import { prop, PROPS } from '../props.js';
import { person, animal } from '../figure.js';

// ---- palette and small helpers ------------------------------------------------------------
const BRICK = mix(P.brick, '#8e3a2c', 0.3), BRICK2 = mix(P.brick, P.rust, 0.25), LIME = '#f1ecdf', TRIM = '#f7f4ea';
const ROOF = mix(P.slate, P.dark, 0.35), COPPER = mix(P.sea, P.teal, 0.35), IRON = '#2c2a2b', GLASS = mix(P.navy, P.slate, 0.35);
const TERRA = mix(P.rust, P.brick, 0.35), TURF = '#4e9a58', SNOW = '#f3f5f4';
const CARS = [P.slate, P.navy, P.white, P.gray, P.brick, P.teal, '#3a3d44', P.sand, P.steel, P.plum];
const after = c => c.dark || c.dim;
const amb = c => c.o.ambient !== false;
const has = n => !!PROPS[n];
const season = c => c.opts.season || (c.wx === 'snow' ? 'winter' : 'fall');
const winter = c => season(c) === 'winter' || c.wx === 'snow';
const wetSky = c => c.wx === 'rain' || c.wx === 'gray' || c.wx === 'snow';
const sunUp = c => !c.dark && !wetSky(c);
const fit = (s, w, max) => Math.max(4, Math.min(max, w / (String(s).length * 0.58 + 0.6)));
// something lit drawn in place (people in front cover it) and cut out of the night tint
const shine = (c, svg) => { c.hole(svg.replace(/fill="[^"]*"/g, 'fill="#000"').replace(/stroke="[^"]*"/g, 'stroke="#000"')); return svg; };
const snowCap = (c, x, y, w, h = 2.5) => (c.wx === 'snow' ? rect(x, y - h + 0.5, w, h, SNOW, { sw: 0.6, rx: 1 }) : '');
const HOUR = { late: 3.1, dawn: 6.4, morning: 8.2, midday: 12.4, afternoon: 15.8, dusk: 18.6, night: 21.3 };

// ground colour after season and weather
function lawnCol(c) {
  if (c.wx === 'snow') return mix(SNOW, P.sage, 0.12);
  const sn = season(c), g = mix(P.green, P.sage, 0.3);
  if (c.wx === 'heat') return mix(g, P.mustard, 0.4);
  if (sn === 'fall') return mix(g, P.mustard, 0.22);
  if (sn === 'winter') return mix(g, P.sand, 0.45);
  if (sn === 'spring') return mix(g, '#9cc27a', 0.4);
  return g;
}
const wetGround = (c, col) => (c.wx === 'snow' ? mix(col, SNOW, 0.75) : c.wx === 'rain' ? mix(col, P.slate, 0.2) : col);
function leafPalette(c, r) {
  const sn = season(c);
  if (c.wx === 'heat' || sn === 'summer') return [mix(P.green, P.sage, 0.3), mix(P.green, P.olive, 0.3), P.green];
  if (sn === 'spring') return [mix(P.green, '#a9d18e', 0.55), mix(P.green, '#a9d18e', 0.3)];
  // fall: each tree turns its own way — gold, orange, rust, or still half green
  return r.pick([
    [P.yellow, P.mustard, mix(P.yellow, P.white, 0.2)],
    [P.orange, P.mustard, mix(P.orange, P.red, 0.25)],
    [P.mustard, mix(P.mustard, P.green, 0.35), P.yellow],
    [mix(P.rust, P.red, 0.2), P.orange, P.rust],
    [mix(P.green, P.mustard, 0.45), P.mustard, mix(P.green, P.olive, 0.3)],
  ]);
}
// Fallen leaves, puddles, snow drifts between ya..yb.
function groundFx(c, ya, yb, xa = 0, xb = 400, n = 24) {
  const r = c.r;
  let s = '';
  if (c.wx === 'rain') for (let i = 0; i < 5; i++) { const x = r.range(xa + 16, xb - 16), y = r.range(ya, yb); s += ellipse(x, y, r.range(10, 24), r.range(1.8, 3.4), '#a9b8be', { sw: 0.7, op: 0.8 }) + line(x - 6, y, x + 4, y, { sw: 0.8, stroke: P.white, op: 0.7 }); }
  if (c.wx === 'snow') for (let i = 0; i < 5; i++) s += ellipse(r.range(xa + 10, xb - 10), r.range(ya, yb), r.range(14, 30), r.range(2, 4), '#ffffff', { sw: 0.7, op: 0.95 });
  if (season(c) === 'fall' && c.wx !== 'snow') for (let i = 0; i < n; i++) { const x = r.range(xa, xb), y = r.range(ya, yb), k = 0.6 + (y - ya) / Math.max(1, yb - ya) * 0.8; s += ellipse(x, y, 2.4 * k, 1.1 * k, r.pick([P.orange, P.mustard, P.yellow, P.rust, P.brick]), { sw: 0.45, tf: `rotate(${r.int(-40, 40)} ${x.toFixed(1)} ${y.toFixed(1)})` }); }
  return s;
}
// leaves drifting down through the air (front layer)
function fallingLeaves(c, n = 7, ya = 20, yb = 260) {
  if (season(c) !== 'fall' || c.wx === 'snow' || c.wx === 'rain') return '';
  const r = c.r;
  let s = '';
  for (let i = 0; i < n; i++) { const x = r.range(10, 390), y = r.range(ya, yb); s += ellipse(x, y, 2.8, 1.3, r.pick([P.orange, P.mustard, P.yellow, P.rust]), { sw: 0.5, tf: `rotate(${r.int(-70, 70)} ${x.toFixed(1)} ${y.toFixed(1)})` }); }
  return s;
}

// A mature campus tree rooted at (x,y): returns { trunk, canopy } so the canopy can go in front.
function tree(c, x, y, s = 1, o = {}) {
  const r = c.r, h = (o.h || 130) * s, bark = mix(P.woodDark, P.gray, 0.35), wide = o.wide || 1;
  let trunk = capsule([[x, y], [x + 2 * s, y - h * 0.45], [x - 1 * s, y - h * 0.7]], 7 * s, bark);
  trunk += capsule([[x + 1 * s, y - h * 0.48], [x + 26 * s * wide, y - h * 0.86]], 4 * s, bark) + capsule([[x, y - h * 0.55], [x - 28 * s * wide, y - h * 0.9]], 3.6 * s, bark);
  trunk += line(x - 6 * s, y, x - 12 * s, y + 1, { sw: 1.2 }) + line(x + 6 * s, y, x + 12 * s, y + 1, { sw: 1.2 });
  let canopy = '';
  if (winter(c) || o.bare) {
    for (const [dx, dy] of [[26, -0.86], [-28, -0.9], [-1, -0.7]]) {
      const bx = x + dx * s * wide, by = y + dy * h;
      canopy += line(bx, by, bx + r.range(-18, 18) * s, by - r.range(22, 34) * s, { sw: 1.4 }) + line(bx, by, bx + r.range(-28, 28) * s, by - r.range(12, 22) * s, { sw: 1.1 }) + line(bx, by, bx + r.range(-10, 10) * s, by - r.range(30, 42) * s, { sw: 0.9 });
    }
    if (c.wx === 'snow') trunk += ellipse(x, y - 1, 20 * s, 3.5, '#ffffff', { sw: 0.9 });
  } else {
    const pal = o.pal || leafPalette(c, r), cy = y - h * 1.0;
    const blobs = [[-34, 4, 22], [32, 6, 21], [-14, -14, 26], [16, -16, 25], [0, 10, 24], [-40, -12, 16], [40, -10, 16], [0, -30, 20], [-22, 16, 16], [24, 18, 16]];
    for (const [dx, dy, rr] of blobs) canopy += circle(x + dx * s * wide, cy + dy * s, rr * s, r.pick(pal), { sw: 1.3 });
    canopy += shade(x - 56 * s * wide, cy - 50 * s, 112 * s * wide, 90 * s, 'dots', 0.22);
    // a few lighter leaf flecks on the sunny side
    for (let i = 0; i < 6; i++) canopy += ellipse(x + r.range(-40, 40) * s * wide, cy + r.range(-36, 20) * s, 2.6 * s, 1.4 * s, mix(pal[0], P.white, 0.35), { sw: 0 });
  }
  return { trunk, canopy };
}

// A Georgian multi-pane window: white frame, double-hung sash with muntins, limestone lintel with keystone and sill.
function gwin(c, x, y, w, h, o = {}) {
  const r = c.r, on = (c.dark && r.chance(o.p ?? 0.45)) || (c.dim && r.chance(0.18));
  let s = '';
  if (o.lintel !== false) s += rect(x - 2.5, y - 4.5, w + 5, 4, LIME, { sw: 0.7 }) + poly([[x + w / 2 - 2.2, y - 5.5], [x + w / 2 + 2.2, y - 5.5], [x + w / 2 + 1.5, y - 0.5], [x + w / 2 - 1.5, y - 0.5]], LIME, { sw: 0.6 });
  s += rect(x - 1.2, y - 1.2, w + 2.4, h + 2.4, TRIM, { sw: 0.7 });
  const glass = on ? P.glow : o.glass || GLASS;
  s += rect(x, y, w, h, glass, { sw: 0.5 });
  if (on) c.hole(rect(x, y, w, h, '#000', { sw: 0 }));
  else if (w > 6 && r.chance(0.5)) s += poly([[x + w * 0.15, y + h * 0.95], [x + w * 0.55, y + h * 0.05], [x + w * 0.8, y + h * 0.05], [x + w * 0.4, y + h * 0.95]], '#ffffff', { sw: 0, op: 0.12 });
  if (!on && o.shade !== false && r.chance(0.35)) s += rect(x, y, w, h * r.range(0.15, 0.4), mix(P.cream, glass, 0.25), { sw: 0 });
  // muntins: a heavier meeting rail at mid-height, thin bars in each sash
  const cols = o.cols ?? (w >= 12 ? 3 : 2), rows = o.rows ?? (h >= 24 ? 3 : 2), mw = w >= 10 ? 0.7 : 0.5;
  s += line(x, y + h / 2, x + w, y + h / 2, { sw: w >= 10 ? 1.3 : 0.9, stroke: TRIM });
  for (let i = 1; i < cols; i++) s += line(x + (w * i) / cols, y, x + (w * i) / cols, y + h, { sw: mw, stroke: TRIM });
  for (let j = 1; j < rows; j++) { const dy = (h / 2) * (j / rows); s += line(x, y + dy, x + w, y + dy, { sw: mw, stroke: TRIM }) + line(x, y + h / 2 + dy, x + w, y + h / 2 + dy, { sw: mw, stroke: TRIM }); }
  s += rect(x - 2, y + h + 1, w + 4, 2.4, LIME, { sw: 0.6 });
  return s;
}
// An arched (round-headed) Georgian window, for the tall stair and library windows.
function archWin(c, x, y, w, h, o = {}) {
  const on = (c.dark && c.r.chance(o.p ?? 0.5)) || (c.dim && c.r.chance(0.2)), rr = w / 2;
  const d = `M${x} ${y + h}V${y + rr}A${rr} ${rr} 0 0 1 ${x + w} ${y + rr}V${y + h}Z`;
  let s = path(`M${x - 2} ${y + h + 1}V${y + rr}A${rr + 2} ${rr + 2} 0 0 1 ${x + w + 2} ${y + rr}V${y + h + 1}Z`, TRIM, { sw: 0.7 }) + path(d, on ? P.glow : GLASS, { sw: 0.5 });
  if (on) c.hole(path(d, '#000', { sw: 0 }));
  s += path(`M${x + rr} ${y}V${y + h}M${x} ${y + rr}H${x + w}M${x} ${y + rr + (h - rr) / 2}H${x + w}`, 'none', { sw: 0.7, stroke: TRIM });
  s += path(`M${x + rr} ${y + rr}L${x + 2} ${y + rr * 0.45}M${x + rr} ${y + rr}L${x + w - 2} ${y + rr * 0.45}`, 'none', { sw: 0.5, stroke: TRIM });
  return s + rect(x - 2, y + h + 1, w + 4, 2.4, LIME, { sw: 0.6 }) + poly([[x + rr - 2.4, y - 3], [x + rr + 2.4, y - 3], [x + rr + 1.6, y + 3], [x + rr - 1.6, y + 3]], LIME, { sw: 0.6 });
}

// A Georgian-revival hall: red brick in Flemish bond, limestone water table and belt course, white cornice
// with dentils, a slate roof with dormers (or a white balustrade), rows of multi-pane windows.
// o: rows, ww, wh, step, y0 (first window row offset), roof (height of slate band; 0 none), dormers, balustrade, quoins, skip [x0,x1]
function hall(c, x0, top, w, base, o = {}) {
  const r = c.r, col = o.col || BRICK, h = base - top;
  let s = '';
  const rh = o.roof ?? 12;
  if (rh > 0) {
    s += poly([[x0 + 4, top - 2], [x0 + 12, top - rh], [x0 + w - 12, top - rh], [x0 + w - 4, top - 2]], ROOF, { sw: 1.2 }) + shade(x0 + 6, top - rh, w - 12, rh, 'hlines', 0.35);
    if (c.wx === 'snow') s += poly([[x0 + 8, top - rh * 0.6], [x0 + 12, top - rh], [x0 + w - 12, top - rh], [x0 + w - 8, top - rh * 0.6]], SNOW, { sw: 0.7 });
    if (o.dormers) for (let i = 0; i < o.dormers; i++) {
      const dx = x0 + 24 + (i + 0.5) * ((w - 48) / o.dormers) - 5;
      if (o.skip && dx > o.skip[0] - 8 && dx < o.skip[1]) continue;
      s += rect(dx, top - rh - 1, 10, rh - 2, TRIM, { sw: 0.8 }) + poly([[dx - 1.5, top - rh - 1], [dx + 5, top - rh - 6], [dx + 11.5, top - rh - 1]], ROOF, { sw: 0.8 }) + rect(dx + 2.5, top - rh + 1, 5, rh - 6, c.dark && r.chance(0.3) ? shine(c, rect(dx + 2.5, top - rh + 1, 5, rh - 6, P.glow, { sw: 0 })) && P.glow : GLASS, { sw: 0.5 });
    }
    if (o.chimneys !== false) for (const cx of [x0 + 16, x0 + w - 26]) s += rect(cx, top - rh - 9, 9, rh + 6, col, { sw: 1 }) + rect(cx - 1, top - rh - 11, 11, 3, LIME, { sw: 0.7 }) + snowCap(c, cx - 1, top - rh - 11, 11);
  }
  s += rect(x0, top, w, h, col, { sw: 1.4 }) + shade(x0, top, w, h, 'brick', 0.32);
  if (o.balustrade) {
    s += rect(x0 - 2, top - 9, w + 4, 2.4, TRIM, { sw: 0.7 }) + rect(x0 - 2, top - 2.4, w + 4, 2.4, TRIM, { sw: 0.6 });
    for (let x = x0 + 2; x < x0 + w - 1; x += 3.2) s += line(x, top - 6.6, x, top - 2.4, { sw: 1.1, stroke: TRIM }) + line(x, top - 6.6, x, top - 2.4, { sw: 0.35, op: 0.5 });
    s += snowCap(c, x0 - 2, top - 9, w + 4);
  }
  // the white cornice with its dentil course
  s += rect(x0 - 3, top, w + 6, 5, TRIM, { sw: 1 }) + rect(x0 - 1, top + 5, w + 2, 2.4, TRIM, { sw: 0.6 }) + shade(x0 - 1, top + 5, w + 2, 2.4, 'vlines', 0.7) + snowCap(c, x0 - 3, top, w + 6);
  if (o.quoins !== false) for (const qx of [x0, x0 + w - 6]) for (let y = top + 9; y < base - 6; y += 8) s += rect(qx + (((y - top) / 8) % 2 > 0.9 ? 0 : 0), y, (y / 8) % 2 < 1 ? 6 : 4, 4, LIME, { sw: 0.5 });
  const rows = o.rows || 2, ww = o.ww || 12, wh = o.wh || 22, step = o.step || ww * 2.1, y0 = top + (o.y0 ?? 12), vg = o.vg || (h - (o.y0 ?? 12) - 14) / rows;
  // limestone belt course between the floors
  if (rows > 1) s += rect(x0, y0 + vg - 6, w, 2.4, LIME, { sw: 0.6 });
  for (let j = 0; j < rows; j++) for (let x = x0 + (o.xoff ?? (w % step) / 2 + (step - ww) / 2); x + ww < x0 + w - 3; x += step) {
    if (o.skip && x + ww > o.skip[0] && x < o.skip[1]) continue;
    const y = y0 + j * vg;
    s += o.arched && j === rows - 1 ? archWin(c, x, y, ww, wh) : gwin(c, x, y, ww, wh, { p: o.p });
  }
  s += rect(x0, base - 6, w, 6, LIME, { sw: 0.9 }) + line(x0, base - 6, x0 + w, base - 6, { sw: 0.6, op: 0.5 });
  return s;
}

// A white portico: n columns, entablature, pediment with an oculus, a door with a fanlight, steps.
function portico(c, cx, w, top, base, o = {}) {
  const n = o.n || 4, cw = o.cw || Math.max(4, w / (n * 3)), ent = Math.max(6, w * 0.08), ph = w * 0.2;
  let s = rect(cx - w / 2 + 2, top + ent, w - 4, base - top - ent, mix(BRICK, INK, 0.15), { sw: 1 }) + shade(cx - w / 2 + 2, top + ent, w - 4, base - top - ent, 'brick', 0.3);
  // the door with its fanlight
  const dw = w * 0.2, dt = top + ent + (base - top - ent) * 0.32;
  s += path(`M${cx - dw / 2 - 3} ${base}V${dt}A${dw / 2 + 3} ${dw / 2 + 3} 0 0 1 ${cx + dw / 2 + 3} ${dt}V${base}Z`, TRIM, { sw: 0.9 });
  const lit = after(c);
  s += rect(cx - dw / 2, dt, dw, base - dt, mix(P.woodDark, P.dark, 0.35), { sw: 0.8 }) + line(cx, dt, cx, base, { sw: 0.7 });
  const fan = path(`M${cx - dw / 2} ${dt}A${dw / 2} ${dw / 2} 0 0 1 ${cx + dw / 2} ${dt}Z`, lit ? P.glow : GLASS, { sw: 0.7 });
  s += lit ? shine(c, fan) : fan;
  for (let i = 1; i < 4; i++) { const a = Math.PI * (1 - i / 4); s += line(cx, dt, cx + Math.cos(a) * dw / 2, dt - Math.sin(a) * dw / 2, { sw: 0.5, stroke: TRIM }); }
  if (o.windows !== false) for (const k of [-1, 1]) s += gwin(c, cx + k * w * 0.3 - w * 0.06, dt - 2, w * 0.12, (base - dt) * 0.62, { lintel: false });
  // columns
  for (let i = 0; i < n; i++) {
    const x = cx - w / 2 + cw + (w - 2 * cw) * (i / (n - 1));
    s += rect(x - cw / 2, top + ent, cw, base - top - ent, TRIM, { sw: 1 }) + shade(x - cw / 2, top + ent, cw, base - top - ent, 'vlines', 0.22);
    s += rect(x - cw / 2 - 1.4, top + ent, cw + 2.8, 2.6, TRIM, { sw: 0.8 }) + rect(x - cw / 2 - 1.4, base - 3, cw + 2.8, 3, TRIM, { sw: 0.8 });
  }
  // entablature and pediment
  s += rect(cx - w / 2 - 2, top, w + 4, ent, TRIM, { sw: 1.1 }) + line(cx - w / 2 - 2, top + ent * 0.45, cx + w / 2 + 2, top + ent * 0.45, { sw: 0.6, op: 0.5 });
  s += poly([[cx - w / 2 - 4, top], [cx, top - ph], [cx + w / 2 + 4, top]], TRIM, { sw: 1.2 }) + poly([[cx - w / 2 + 4, top - 1.5], [cx, top - ph + 4], [cx + w / 2 - 4, top - 1.5]], mix(TRIM, P.sand, 0.2), { sw: 0.6 });
  s += circle(cx, top - ph * 0.4, ph * 0.18, lit && c.dark ? P.glow : GLASS, { sw: 0.8 }) + circle(cx, top - ph * 0.4, ph * 0.18 + 1.2, 'none', { sw: 0.6, stroke: TRIM });
  if (c.wx === 'snow') s += path(`M${cx - w / 2 - 4} ${top - 0.5}L${cx} ${top - ph - 1}L${cx + w / 2 + 4} ${top - 0.5}`, 'none', { sw: 2.2, stroke: SNOW });
  // steps
  const sw = w + 10;
  for (let i = 0; i < 3; i++) s += rect(cx - sw / 2 - i * 3, base + i * 2.4, sw + i * 6, 2.4, i % 2 ? LIME : mix(LIME, P.gray, 0.25), { sw: 0.6 });
  if (o.lamps !== false) for (const k of [-1, 1]) {
    const lx = cx + k * (w / 2 + 6);
    const lamp = rect(lx - 2.4, top + ent + 10, 4.8, 7, after(c) ? P.glow : mix(TRIM, P.sky, 0.3), { sw: 0.7 });
    s += line(lx, top + ent + 6, lx, top + ent + 10, { sw: 0.8 }) + (after(c) ? shine(c, lamp) : lamp);
    if (after(c)) pool(c, lx, top + ent + 14, 10, 10, P.glow, 0.4);
  }
  return s;
}

// A wall clock face showing the panel's hour (lit from behind after dark).
function clockFace(c, x, y, rr) {
  const h = HOUR[c.t] ?? 12, a = ((h % 12) / 12) * Math.PI * 2, m = (h % 1) * Math.PI * 2;
  let s = circle(x, y, rr + 1.6, mix(P.mustard, P.woodDark, 0.2), { sw: 0.9 }) + circle(x, y, rr, c.dark ? '#fff4c8' : '#fbf8ef', { sw: 0.8 });
  for (let i = 0; i < 12; i++) { const t = (i / 12) * Math.PI * 2; s += line(x + Math.sin(t) * rr * 0.78, y - Math.cos(t) * rr * 0.78, x + Math.sin(t) * rr * 0.92, y - Math.cos(t) * rr * 0.92, { sw: i % 3 ? 0.5 : 0.9 }); }
  s += line(x, y, x + Math.sin(a) * rr * 0.5, y - Math.cos(a) * rr * 0.5, { sw: 1.3 }) + line(x, y, x + Math.sin(m) * rr * 0.76, y - Math.cos(m) * rr * 0.76, { sw: 0.9 }) + circle(x, y, Math.max(0.6, rr * 0.07), INK, { sw: 0 });
  return s;
}
// The slender clock tower: brick base, white clock stage with a balustrade, an open belfry, a verdigris
// cupola, finial and weathervane. Base centre at (x, y); 166*s tall. Returns { svg, sun: [x, y] behind the cupola }.
function clockTower(c, x, y, s) {
  const X = v => x + v * s, Y = v => y + v * s, W = v => v * s;
  let t = '';
  // brick base with limestone quoins and a round window
  t += rect(X(-22), Y(-40), W(44), W(40), BRICK, { sw: 1.2 }) + shade(X(-22), Y(-40), W(44), W(40), 'brick', 0.35);
  for (const k of [-1, 1]) for (let i = 0; i < 4; i++) t += rect(k < 0 ? X(-22) : X(22 - (i % 2 ? 4 : 6)), Y(-38 + i * 9), W(i % 2 ? 4 : 6), W(4), LIME, { sw: 0.5 });
  t += archWin(c, X(-5), Y(-32), W(10), W(22));
  t += rect(X(-25), Y(-45), W(50), W(5), TRIM, { sw: 1 }) + snowCap(c, X(-25), Y(-45), W(50));
  // the clock stage: white, corner pilasters, the face; then a balustrade
  t += rect(X(-19), Y(-84), W(38), W(39), TRIM, { sw: 1.1 }) + rect(X(-19), Y(-84), W(5), W(39), mix(TRIM, P.sand, 0.15), { sw: 0.7 }) + rect(X(14), Y(-84), W(5), W(39), mix(TRIM, P.sand, 0.25), { sw: 0.7 });
  const face = clockFace(c, x, Y(-64), W(11.5));
  if (c.dark) { t += shine(c, circle(x, Y(-64), W(11.5), '#fff4c8', { sw: 0 })) + face; c.glow(circle(x, Y(-64), W(16), P.glow, { sw: 0, op: 0.5 })); } else t += face;
  t += rect(X(-22), Y(-88), W(44), W(4), TRIM, { sw: 0.9 }) + rect(X(-20), Y(-95), W(40), W(2), TRIM, { sw: 0.6 });
  for (let i = 0; i < 9; i++) t += rect(X(-18 + i * 4.4), Y(-93), W(1.8), W(5), TRIM, { sw: 0.4 });
  t += snowCap(c, X(-20), Y(-95), W(40));
  // the open belfry: three faces of an octagon, arched openings with louvres, little columns
  t += rect(X(-14), Y(-124), W(28), W(29), TRIM, { sw: 1 }) + rect(X(-14), Y(-124), W(6), W(29), mix(TRIM, P.sand, 0.2), { sw: 0.6 }) + rect(X(8), Y(-124), W(6), W(29), mix(TRIM, P.sand, 0.3), { sw: 0.6 });
  const op = `M${X(-6)} ${Y(-98)}V${Y(-114)}A${W(6)} ${W(6)} 0 0 1 ${X(6)} ${Y(-114)}V${Y(-98)}Z`;
  t += path(op, c.dark ? mix(P.navy, INK, 0.3) : mix(P.navy, P.dark, 0.25), { sw: 0.8 });
  for (let i = 0; i < 4; i++) t += line(X(-5), Y(-112 + i * 3.6), X(5), Y(-112 + i * 3.6), { sw: 0.5, stroke: mix(TRIM, P.gray, 0.3) });
  t += rect(X(-17), Y(-128), W(34), W(4), TRIM, { sw: 0.9 }) + snowCap(c, X(-17), Y(-128), W(34));
  // the cupola dome, ribbed, verdigris
  const domeCol = c.wx === 'snow' ? mix(COPPER, SNOW, 0.5) : COPPER;
  t += path(`M${X(-15)} ${Y(-128)}Q${X(-15)} ${Y(-140)} ${X(-6)} ${Y(-144)}Q${X(-1)} ${Y(-146)} ${x} ${Y(-150)}Q${X(1)} ${Y(-146)} ${X(6)} ${Y(-144)}Q${X(15)} ${Y(-140)} ${X(15)} ${Y(-128)}Z`, domeCol, { sw: 1 });
  t += path(`M${X(-6)} ${Y(-128)}Q${X(-6)} ${Y(-140)} ${x} ${Y(-149)}M${X(6)} ${Y(-128)}Q${X(6)} ${Y(-140)} ${x} ${Y(-149)}`, 'none', { sw: 0.6, op: 0.6 });
  // finial and weathervane: arrow over N–S–E–W arms
  t += circle(x, Y(-152), W(2.2), P.mustard, { sw: 0.7 }) + line(x, Y(-152), x, Y(-170), { sw: 1 });
  t += line(X(-6), Y(-159), X(6), Y(-159), { sw: 0.8 }) + circle(X(-6), Y(-159), W(0.9), INK, { sw: 0 }) + circle(X(6), Y(-159), W(0.9), INK, { sw: 0 });
  t += line(X(-11), Y(-166), X(11), Y(-166), { sw: 1.1 }) + poly([[X(11), Y(-166)], [X(6.5), Y(-168.6)], [X(6.5), Y(-163.4)]], INK, { sw: 0.5 })
    + poly([[X(-11), Y(-166)], [X(-7), Y(-166)], [X(-9.5), Y(-170.5)], [X(-13), Y(-170.5)]], INK, { sw: 0.4 }) + poly([[X(-11), Y(-166)], [X(-7), Y(-166)], [X(-9.5), Y(-161.5)], [X(-13), Y(-161.5)]], INK, { sw: 0.4 });
  return { svg: t, sun: [x, Y(-140)] };
}

// The utility chiller plant: a brick block with louvres, a cooling tower on the roof and the tall brick-and-steel stack.
// The stack rises from (sx, base - 56) to `top`. Returns { svg, sun: [x, y] behind the stack top }.
function chiller(c, x0, base, sx, top) {
  const col = mix(BRICK, P.dark, 0.18), steel = mix(P.steel, P.slate, 0.35);
  let s = '';
  // the stack: tapered brick shaft, a steel platform with railing, then steel with bands, the red aviation light
  const mid = base - 56 - (base - 56 - top) * 0.45;
  s += poly([[sx - 10, base - 40], [sx + 10, base - 40], [sx + 7.5, mid], [sx - 7.5, mid]], col, { sw: 1.2 }) + shade(sx - 10, mid, 20, base - 40 - mid, 'brick', 0.4);
  s += rect(sx - 8.5, mid + 10, 17, 2.4, LIME, { sw: 0.6 });
  s += poly([[sx - 6, mid], [sx + 6, mid], [sx + 5, top], [sx - 5, top]], steel, { sw: 1.2 }) + shade(sx - 6, top, 12, mid - top, 'vlines', 0.3);
  for (let y = mid - 12; y > top + 4; y -= 13) s += rect(sx - 6.2, y, 12.4, 2, mix(steel, INK, 0.3), { sw: 0.5 });
  s += rect(sx - 13, mid - 2, 26, 3, steel, { sw: 0.8 }) + line(sx - 13, mid - 8, sx + 13, mid - 8, { sw: 0.7 });
  for (let x = sx - 12; x <= sx + 12; x += 4) s += line(x, mid - 8, x, mid - 2, { sw: 0.5 });
  s += line(sx + 6.5, mid, sx + 5.5, top + 4, { sw: 0.6 }) + rect(sx - 6, top - 3, 12, 3, mix(steel, INK, 0.35), { sw: 0.8 });
  const beacon = circle(sx, top - 4.5, 1.8, c.dark || c.dim ? '#ff5a3c' : P.red, { sw: 0.6 });
  if (c.dark || c.dim) { s += shine(c, beacon); c.glow(circle(sx, top - 4.5, 6, '#ff5a3c', { sw: 0, op: 0.5 })); } else s += beacon;
  // vapour from the stack on cold or grey mornings
  if ((c.wx === 'snow' || c.wx === 'gray' || c.t === 'dawn' || c.t === 'morning' || winter(c)) && c.wx !== 'rain') {
    const vc = c.dark ? mix(P.slate, P.white, 0.3) : '#f4f2ec';
    s += path(`M${sx - 4} ${top - 2}q-6 -8 2 -14q-4 -10 8 -12q2 -8 12 -4q8 -4 10 4q6 2 2 8q-8 4 -14 0q-6 6 -12 4q-4 8 -8 14Z`, vc, { sw: 0.9, op: 0.9 });
  }
  // the plant block, its louvres and roll-up door; cooling tower on the roof
  const bw = sx + 26 - x0;
  s += rect(x0, base - 74, 56, 18, mix(steel, P.white, 0.15), { sw: 1.1 }) + shade(x0, base - 74, 56, 18, 'hlines', 0.55);
  for (const fx of [x0 + 8, x0 + 32]) s += rect(fx, base - 81, 16, 7, steel, { sw: 0.9 }) + ellipse(fx + 8, base - 81, 8, 1.6, mix(steel, INK, 0.3), { sw: 0.7 });
  s += snowCap(c, x0, base - 74, 56);
  s += rect(x0, base - 56, bw, 56, col, { sw: 1.3 }) + shade(x0, base - 56, bw, 56, 'brick', 0.35) + rect(x0 - 2, base - 58, bw + 4, 4, LIME, { sw: 0.8 }) + snowCap(c, x0 - 2, base - 58, bw + 4);
  for (const lx of [x0 + 6, x0 + 30]) s += rect(lx, base - 46, 18, 22, steel, { sw: 0.9 }) + shade(lx, base - 46, 18, 22, 'hlines', 0.8);
  s += rect(x0 + bw - 30, base - 34, 22, 34, mix(P.steel, P.dark, 0.2), { sw: 1 }) + shade(x0 + bw - 30, base - 34, 22, 34, 'hlines', 0.5);
  s += capsule([[x0 + 2, base - 20], [x0 + bw - 34, base - 20]], 2.4, mix(P.mustard, P.dark, 0.2));
  return { svg: s, sun: [sx, top + 6] };
}

// Tall iron fence with spear points between x0..x1, standing on a low limestone curb at yb.
function ironFence(c, x0, x1, yt, yb, step = 6) {
  let s = rect(x0, yb - 5, x1 - x0, 5, LIME, { sw: 0.9 });
  let d = '';
  for (let x = x0 + step / 2; x < x1; x += step) d += `M${x.toFixed(1)} ${yb - 5}V${yt}`;
  s += path(d, 'none', { sw: 1.2, stroke: IRON });
  for (let x = x0 + step / 2; x < x1; x += step) s += poly([[x - 1.3, yt], [x, yt - 4], [x + 1.3, yt]], IRON, { sw: 0.4 });
  s += line(x0, yt + 5, x1, yt + 5, { sw: 1.6, stroke: IRON }) + line(x0, yb - 12, x1, yb - 12, { sw: 1.6, stroke: IRON });
  // rings between the pickets under the top rail
  for (let x = x0 + step; x < x1 - 1; x += step) s += circle(x, yt + 9, step * 0.32, 'none', { sw: 0.7, stroke: IRON });
  s += line(x0, yt + 13, x1, yt + 13, { sw: 1, stroke: IRON });
  if (c.wx === 'snow') s += rect(x0, yb - 7, x1 - x0, 3, SNOW, { sw: 0, rx: 1.5 });
  return s;
}
// A brick pier with limestone base, band and cap, topped by a ball finial or a lantern.
function pier(c, x, yb, w, h, o = {}) {
  const top = yb - h;
  let s = rect(x - w / 2, top, w, h, BRICK, { sw: 1.3 }) + shade(x - w / 2, top, w, h, 'brick', 0.42);
  s += rect(x - w / 2 - 1.5, yb - h * 0.12, w + 3, h * 0.12, LIME, { sw: 0.9 }) + rect(x - w / 2, top + h * 0.22, w, Math.max(2, h * 0.035), LIME, { sw: 0.6 });
  if (o.panel) s += rect(x - w * 0.28, top + h * 0.32, w * 0.56, h * 0.36, mix(BRICK, INK, 0.12), { sw: 0.7 }) + shade(x - w * 0.28, top + h * 0.32, w * 0.56, h * 0.36, 'brick', 0.4);
  s += rect(x - w / 2 - 3, top - 4, w + 6, 5, LIME, { sw: 1 }) + rect(x - w / 2 - 1, top - 7, w + 2, 3, LIME, { sw: 0.8 }) + snowCap(c, x - w / 2 - 3, top - 4, w + 6, 3);
  if (o.lantern) {
    const lh = w * 0.75, lw = w * 0.42, ly = top - 7;
    s += rect(x - lw * 0.35, ly - 4, lw * 0.7, 4, IRON, { sw: 0.7 });
    const glass = poly([[x - lw / 2, ly - 4 - lh * 0.75], [x + lw / 2, ly - 4 - lh * 0.75], [x + lw * 0.35, ly - 4], [x - lw * 0.35, ly - 4]], after(c) ? '#fff3b8' : mix(P.white, P.sky, 0.3), { sw: 0.9 });
    s += after(c) ? shine(c, glass) : glass;
    s += line(x, ly - 4, x, ly - 4 - lh * 0.75, { sw: 0.5, op: 0.6 }) + poly([[x - lw / 2 - 1.5, ly - 4 - lh * 0.75], [x, ly - 4 - lh], [x + lw / 2 + 1.5, ly - 4 - lh * 0.75]], IRON, { sw: 0.7 }) + circle(x, ly - 5 - lh, 1.2, IRON, { sw: 0 });
    if (after(c)) pool(c, x, ly - 4 - lh * 0.4, lw * 1.4, lw * 1.4, P.glow, 0.4);
  } else s += rect(x - w * 0.22, top - 10, w * 0.44, 3, LIME, { sw: 0.7 }) + circle(x, top - 10 - w * 0.22, w * 0.24, LIME, { sw: 0.9 });
  return s;
}
// A black campus lamppost with a lantern head; lit at dusk and after dark.
function lampPost(c, x, y, h = 90) {
  const on = after(c);
  let s = rect(x - 4, y - 12, 8, 12, IRON, { sw: 1, rx: 1.5 }) + rect(x - 5.5, y - 3, 11, 3, IRON, { sw: 0.9 }) + capsule([[x, y - 12], [x, y - h + 6]], 2.4, IRON) + rect(x - 4, y - h + 3, 8, 4, IRON, { sw: 0.8 });
  const shape = `M${x - 5} ${y - h + 3}L${x - 7} ${y - h - 12}Q${x} ${y - h - 19} ${x + 7} ${y - h - 12}L${x + 5} ${y - h + 3}Z`;
  const glass = path(shape, on ? '#fff3b8' : mix(P.white, P.sky, 0.3), { sw: 1 });
  s += on ? shine(c, glass) : glass;
  s += line(x, y - h + 3, x, y - h - 14, { sw: 0.6, op: 0.6 }) + circle(x, y - h - 18, 1.6, IRON, { sw: 0.6 });
  if (on) { pool(c, x, y + 2, 34, 6, P.glow, 0.22); pool(c, x, y - h - 5, 18, 16, P.glow, 0.32); }
  return s;
}
// The park/campus bench seen from the front: iron ends, wood slats. Seat top 32*s above y.
function bench(x, y, w, s = 1.4, col = mix(P.wood, P.woodDark, 0.2)) {
  const seat = y - 32 * s, iron = IRON;
  let b = '';
  for (const k of [-1, 1]) {
    const ex = x + k * (w / 2 - 6 * s);
    b += capsule([[ex, y], [ex, seat], [ex - k * 2 * s, seat - 34 * s]], 2.8 * s, iron) + capsule([[ex, seat + 2], [ex + k * 4 * s, seat - 8 * s]], 2.2 * s, iron);
  }
  for (let i = 0; i < 3; i++) b += rect(x - w / 2, seat - 36 * s + i * 8.5 * s, w, 5 * s, col, { rx: 1.2, sw: 1.1 });
  b += rect(x - w / 2 - 2, seat - 2.5 * s, w + 4, 5 * s, mix(col, P.white, 0.12), { rx: 1.2, sw: 1.1 });
  return b;
}
// Sidewalk, road, curb (copied from streets.js and tuned).
function sidewalk(c, y0, y1, o = {}) {
  const r = c.r;
  let s = rect(-2, y0, 404, y1 - y0, wetGround(c, o.col || mix(P.concrete, P.white, 0.25)), { sw: 0 }) + line(-2, y0, 402, y0, { sw: 1.2 });
  for (let x = o.off ?? 24; x < 440; x += o.step || 62) s += line(x, y0, x - (o.lean ?? 14), y1, { sw: 0.7, op: 0.4 });
  if (o.joint) s += line(-2, (y0 + y1) / 2, 402, (y0 + y1) / 2, { sw: 0.6, op: 0.3 });
  if (c.wx === 'snow') s += rect(-2, y1 - 6, 404, 7, '#f4f6f6', { sw: 0, rx: 3 });
  if (c.wx === 'rain') for (let i = 0; i < 4; i++) s += ellipse(r.range(20, 380), r.range(y0 + 5, y1 - 3), r.range(10, 22), 1.8, '#c9d4d8', { sw: 0, op: 0.7 });
  return s;
}
function roadway(c, y0, y1) {
  const r = c.r;
  let s = rect(-2, y0, 404, y1 - y0, c.wx === 'rain' ? '#5b5956' : '#6a6762', { sw: 0 }) + shade(-2, y0, 404, y1 - y0, 'dots', 0.3);
  if (c.wx === 'snow') for (const y of [y0 + (y1 - y0) * 0.35, y0 + (y1 - y0) * 0.75]) s += rect(-2, y, 404, 3, '#e8ecec', { sw: 0, op: 0.8 });
  if (c.wx === 'rain') for (let i = 0; i < 6; i++) s += rect(r.range(0, 380), r.range(y0 + 3, y1 - 3), r.range(16, 40), 1.4, '#c9d4d8', { sw: 0, op: 0.6 });
  return s;
}
const curb = (y, h = 4) => rect(-2, y, 404, h, P.gray, { sw: 1.1 });
// A parked car from the side, nose right (flip: nose left), wheels on (x,y); ~220 x 75 at s = 1.
function car(c, x, y, s, col, o = {}) {
  const kind = o.kind || 'sedan';
  return scaled(x, y, s, () => {
    const glass = after(c) ? mix(P.navy, P.slate, 0.4) : '#a9c3cc';
    let t = ellipse(0, 0, 108, 4, INK, { sw: 0, op: 0.2 });
    t += path(kind === 'suv'
      ? 'M-110 -14L-110 -62Q-109 -72 -98 -73L22 -73Q28 -73 33 -68L58 -48L100 -43Q110 -40 110 -30L110 -14Z'
      : 'M-110 -14L-110 -36Q-109 -44 -100 -46L-80 -48L-58 -70Q-55 -73 -48 -73L20 -73Q27 -73 32 -69L58 -48L100 -42Q110 -40 110 -30L110 -14Z', col, { sw: 1.4 });
    t += poly(kind === 'suv' ? [[-102, -50], [-102, -66], [-20, -66], [-20, -50]] : [[-74, -48], [-55, -66], [-18, -66], [-18, -48]], glass, { sw: 1.2 });
    t += poly([[-12, -48], [-12, -66], [18, -66], [25, -63], [48, -48]], glass, { sw: 1.2 });
    t += line(-15, -48, -15, -18, { sw: 0.9, op: 0.6 }) + line(52, -46, 54, -20, { sw: 0.9, op: 0.6 }) + line(-110, -30, 110, -30, { sw: 0.7, op: 0.3 });
    t += rect(102, -40, 8, 6, P.white, { rx: 2, sw: 0.9 }) + rect(-111, -42, 5, 8, P.red, { rx: 1.5, sw: 0.9 });
    if (c.wx === 'snow') t += path(kind === 'suv' ? 'M-100 -73q60 -9 120 0Z' : 'M-56 -73q36 -9 76 0Z', P.white, { sw: 1 });
    if (season(c) === 'fall' && c.wx !== 'snow') for (let i = 0; i < 5; i++) t += ellipse(-40 + i * 13, -73 - (i % 2), 3, 1.4, i % 2 ? P.orange : P.mustard, { sw: 0.5 });
    for (const wx of [-68, 70]) t += circle(wx, -15, 15, '#2b2a28', { sw: 1.3 }) + circle(wx, -15, 7, P.gray, { sw: 1 });
    return t;
  }, o.flip);
}
// Far rooftops of the neighbourhood standing on y (copied idea from parks.js skyline()).
function rooftops(c, y, h) {
  const r = c.r, base = mix(c.T.sky[1], P.slate, c.dark ? 0.75 : 0.42);
  let s = '', bx = -4;
  while (bx < 404) {
    const bw = r.range(18, 40), bh = r.range(h * 0.35, h), by = y - bh, col = mix(base, r.pick([P.brick, P.sand, P.slate]), 0.25);
    s += rect(bx, by, bw, bh + 2, col, { sw: 1 });
    if (bh > h * 0.7 && r.chance(0.3)) { const tx = bx + bw * 0.3; s += line(tx, by, tx, by - 4, { sw: 0.8 }) + line(tx + 6, by, tx + 6, by - 4, { sw: 0.8 }) + rect(tx - 1, by - 10, 8, 6, mix(col, P.wood, 0.5), { sw: 0.8 }) + poly([[tx - 2, by - 10], [tx + 3, by - 13], [tx + 8, by - 10]], mix(col, P.dark, 0.4), { sw: 0.8 }); }
    for (let wy = by + 4; wy < y - 3; wy += 6) for (let wx = bx + 3; wx < bx + bw - 4; wx += 5.5) {
      if (c.dark && r.chance(0.4)) { s += rect(wx, wy, 2.6, 3.4, P.glow, { sw: 0 }); c.hole(rect(wx, wy, 2.6, 3.4, '#000', { sw: 0 })); }
      else s += rect(wx, wy, 2.6, 3.4, mix(col, INK, 0.28), { sw: 0 });
    }
    bx += bw;
  }
  return s;
}
// A low sun with a soft halo (flat rings); drawn before whatever stands in front of it.
function lowSun(c, x, y) {
  if (!sunUp(c)) return '';
  const warm = c.dim || c.t === 'afternoon', disc = warm ? '#f8cf8c' : '#fff7dc', halo = warm ? '#fbe2b4' : '#fffbe9';
  return circle(x, y, 40, halo, { sw: 0, op: 0.28 }) + circle(x, y, 26, halo, { sw: 0, op: 0.45 }) + circle(x, y, 17, halo, { sw: 0, op: 0.7 }) + circle(x, y, 11, disc, { sw: 0.9 });
}
// A student painted into the set (ambient): backpack, maybe a coffee.
function student(c, x, y, s, o = {}) {
  const r = c.r, L = c.extra(r.pick(['young', 'young', 'young', 'teen', 'adult']));
  if (o.pack !== false && r.chance(0.75)) L.acc = [...(L.acc || []).filter(a => a !== 'tote'), 'backpack'];
  if (c.wx === 'snow' || winter(c)) { L.outer = r.pick(['puffer', 'parka', 'coat']); L.outerC = r.pick([P.navy, P.dark, P.red, P.olive, P.sand]); }
  const carry = o.carry ?? (c.wx === 'rain' ? 'umbrella' : r.chance(0.35) ? 'coffee' : r.chance(0.2) ? 'phone' : undefined);
  return person(L, { x, y, s, face: o.face ?? r.pick([1, -1, 2, 0]), pose: o.pose || r.pick(['walk', 'walk', 'stand']), carry });
}
const studentsOn = (c, spots) => (amb(c) ? spots.map(([x, y, s, face]) => student(c, x, y, s, { face })).join('') : '');
const leaf = (x, y, rot, col) => ellipse(x, y, 2.6, 1.2, col, { sw: 0.5, tf: `rotate(${rot} ${x} ${y})` });

// =============================================================================================
// view: road — from the campus road outside the fence
// =============================================================================================
function roadView(c) {
  const o = c.opts, r = c.r, sb = o.sunBehind || 'none';
  const FB = 192, CY = 210, NY = 268, HB = 150; // fence base, far curb, near curb, base of the halls
  let back = sky(c, 0, 0, 400, 160, { skyline: false, orb: sb === 'none' });
  back += rooftops(c, HB - 6, 20);
  // what stands beyond the fence, far to near: the chiller stack, the tower, the halls, the trees
  const ch = chiller(c, -8, HB, 62, 12);
  const tw = clockTower(c, 214, 86, 0.5);
  const sun = sb === 'chiller' ? ch.sun : sb === 'tower' ? tw.sun : [334, 40];
  if (sb !== 'none') back += lowSun(c, sun[0], sun[1]);
  back += ch.svg + tw.svg;
  back += hall(c, 88, 102, 60, HB, { rows: 2, ww: 9, wh: 15, step: 17, roof: 9, dormers: 0, chimneys: false, y0: 10 });
  back += hall(c, 140, 94, 212, HB, { rows: 2, ww: 10, wh: 17, step: 20, roof: 11, dormers: 6, skip: [174, 254], y0: 10 });
  back += portico(c, 214, 70, 96, HB - 4, { n: 4, cw: 6 });
  back += hall(c, 348, 104, 70, HB, { rows: 2, ww: 9, wh: 15, step: 18, roof: 9, dormers: 2, chimneys: false, y0: 9 });
  // the lawn inside the fence, a brick path from the gate to the portico
  const lawn = lawnCol(c), walk = [[194, FB], [234, FB], [222, HB], [206, HB]];
  back += rect(-2, HB, 404, FB - HB, lawn, { sw: 0 }) + line(-2, HB, 402, HB, { sw: 1 });
  back += poly(walk, wetGround(c, mix(BRICK2, P.sand, 0.35)), { sw: 1 }) + c.clip(poly(walk, '#fff', { sw: 0 }), shade(190, HB, 70, FB - HB, 'brick', 0.5));
  back += groundFx(c, HB + 4, FB - 4, 0, 400, 20);
  // trees between fence and halls (none in front of the portico and tower)
  const trees = [[-16, 178, 0.92], [136, 172, 0.84], [318, 172, 0.84], [404, 178, 1.05]].map(([x, y, s]) => tree(c, x, y, s, { h: 128 }));
  back += trees.map(t => t.trunk + t.canopy).join('');
  // small students inside, on the path and the lawn
  back += studentsOn(c, [[222, 166, 0.48, 2], [168, 160, 0.4, 1], [300, 170, 0.5, -1]]);
  if (c.wx !== 'snow') for (let x = -4; x < 404; x += 11) if (x < 190 || x > 238) back += ellipse(x, FB - 9, 7, 7, mix(P.green, P.dark, winter(c) ? 0.1 : 0.32), { sw: 0.8 });
  // the fence: piers, pickets, the open pedestrian gate under an iron arch
  const gl = 178, gr = 250, FT = 88;
  back += ironFence(c, -4, 22, FT, FB) + ironFence(c, 46, gl - 13, FT, FB) + ironFence(c, gr + 13, 366, FT, FB) + ironFence(c, 390, 404, FT, FB);
  // the open gate leaves, swung inward and foreshortened
  for (const [hx, k] of [[gl + 13, 1], [gr - 13, -1]]) {
    const fx = hx + k * 11;
    back += poly([[hx, FB - 4], [fx, FB - 10], [fx, FT + 4], [hx, FT]], 'none', { sw: 1.2, stroke: IRON });
    for (let i = 1; i < 4; i++) { const xx = hx + k * i * 2.75; back += line(xx, FB - 4 - i * 1.5, xx, FT + i * 1.2, { sw: 0.9, stroke: IRON }); }
  }
  const am = (gl + gr) / 2;
  back += path(`M${gl + 13} 86Q${am} 70 ${gr - 13} 86`, 'none', { sw: 2.2, stroke: IRON }) + path(`M${gl + 13} 94Q${am} 80 ${gr - 13} 94`, 'none', { sw: 1.3, stroke: IRON });
  for (let i = 1; i < 9; i++) { const t = i / 9, x = gl + 13 + (gr - gl - 26) * t; back += line(x, 86 - Math.sin(t * Math.PI) * 8, x, 94 - Math.sin(t * Math.PI) * 7, { sw: 0.7, stroke: IRON }); }
  back += path(`M${am - 14} 87q7 -9 14 -6q7 -3 14 6`, 'none', { sw: 0.9, stroke: IRON }) + circle(am, 84, 2.4, 'none', { sw: 0.9, stroke: IRON });
  for (const [x, w, h, lant] of [[34, 22, 114, false], [gl, 26, 126, true], [gr, 26, 126, true], [378, 22, 114, false]]) back += pier(c, x, FB, w, h, { lantern: lant, panel: lant });
  // far sidewalk, curb, the road; the crosswalk to the gate; the near sidewalk with its curb ramp
  back += sidewalk(c, FB, CY, { step: 48, off: 10 }) + curb(CY, 4);
  // street furniture on the far sidewalk: lampposts, a school-crossing sign, a hydrant, a bike rack
  back += lampPost(c, 104, FB + 8, 100) + lampPost(c, 322, FB + 8, 100);
  back += capsule([[292, FB + 10], [292, 140]], 1.6, P.steel) + poly([[292, 128], [302, 136], [302, 152], [282, 152], [282, 136]], '#c8d94a', { sw: 1.1 })
    + circle(292, 135.5, 1.8, INK, { sw: 0 }) + path('M292 137.5v6l-3 5M292 143.5l3 5M288.5 140.5l3.5 -2l3.5 2.5', 'none', { sw: 1.1 }) + circle(288, 136.5, 1.3, INK, { sw: 0 }) + path('M288 138v4l-1.6 3.5M288 142l1.6 3.5', 'none', { sw: 0.9 });
  back += has('fire-hydrant') ? prop('fire-hydrant', 166, FB + 12, 0.62) : rect(162, FB - 2, 8, 14, P.red, { sw: 1, rx: 2 });
  if (has('bike-rack')) back += prop('bike-rack', 262, FB + 10, 0.72) + (has('bicycle') ? prop('bicycle', 268, FB + 11, 0.72) : '');
  back += studentsOn(c, [[352, FB + 13, 0.88, -1], [150, FB + 12, 0.86, 1]].slice(0, c.o.crowd >= 2 ? 1 : 2));
  back += roadway(c, CY + 4, NY);
  back += rect(-2, CY + 6, 404, 1.6, P.white, { sw: 0, op: 0.5 });
  // ladder crosswalk: bars parallel to the curb, wider and thicker as they come near
  const xl = y => 158 - (y - CY) * 0.45, xr = y => 264 + (y - CY) * 0.45;
  for (let y = CY + 6, k = 0; y < NY - 2; k++) {
    const hh = 3 + (y - CY) * 0.09;
    back += poly([[xl(y), y], [xr(y), y], [xr(y + hh), y + hh], [xl(y + hh), y + hh]], c.wx === 'snow' ? '#f4f6f6' : P.white, { sw: 0, op: c.wx === 'snow' ? 0.6 : 0.88 });
    y += hh * 1.9;
  }
  back += line(xl(CY + 5), CY + 5, xl(NY), NY, { sw: 1.6, stroke: P.white, op: 0.7 }) + line(xr(CY + 5), CY + 5, xr(NY), NY, { sw: 1.6, stroke: P.white, op: 0.7 });
  // parked cars along the far curb, clear of the crosswalk
  const nCars = Math.max(0, Math.min(3, o.cars ?? 2));
  const carSpots = [[14, 0.74, false], [392, 0.74, true], [-150, 0.74, false]].slice(0, nCars);
  for (const [x, s, flip] of carSpots) back += car(c, x, CY + 26, s, r.pick(CARS), { flip, kind: r.pick(['sedan', 'sedan', 'suv']) });
  back += curb(NY, 5) + sidewalk(c, NY + 5, 300, { off: 30, step: 70, lean: 18 });
  back += poly([[150, NY], [272, NY], [280, NY + 12], [142, NY + 12]], mix(P.concrete, P.white, 0.15), { sw: 1 }) + rect(170, NY + 2, 82, 7, mix(P.red, P.rust, 0.4), { sw: 0.9 }) + shade(170, NY + 2, 82, 7, 'dots', 0.7);
  back += groundFx(c, NY + 8, 298, 0, 400, 16);
  // front: the near street tree at the right edge and drifting leaves
  let front = '';
  const nt = tree(c, 418, 300, 1.25, { h: 200, wide: 0.9 });
  front += nt.trunk + c.clip(rect(300, -40, 140, 150, '#fff', { sw: 0 }), nt.canopy);
  front += fallingLeaves(c, 8) + precip(c);
  return {
    back, front,
    slots: {
      left: { x: 112, y: 282, s: 1.8 }, center: { x: 208, y: 288, s: 1.86 }, right: { x: 296, y: 282, s: 1.8 },
      'back-left': { x: 112, y: 240, s: 1.36 }, 'back-center': { x: 212, y: 234, s: 1.3 }, 'back-right': { x: 300, y: 242, s: 1.38 },
      'in-crosswalk': { x: 196, y: 254, s: 1.55 }, 'far-sidewalk': { x: 126, y: CY - 3, s: 1.04 }, 'at-gate': { x: 212, y: FB + 4, s: 0.96, face: 2 },
      sun: { x: sun[0], y: sun[1], s: 0.4 },
    },
    crowd: [{ x: 250, y: 176, s: 0.5 }, { x: 60, y: CY - 4, s: 1.0 }, { x: 260, y: CY - 2, s: 1.04 }, { x: 352, y: CY - 3, s: 1.05 },
      { x: 150, y: 236, s: 1.32 }, { x: 262, y: 246, s: 1.45 }, { x: 40, y: 284, s: 1.82 }, { x: 362, y: 286, s: 1.84 }, { x: 156, y: 296, s: 1.95 }, { x: 250, y: 298, s: 1.95 }],
  };
}

// =============================================================================================
// view: gate — the pedestrian entrance with its guard booth
// =============================================================================================
function gateView(c) {
  const o = c.opts, r = c.r, FB = 236;
  let back = sky(c, 0, 0, 400, 170, { skyline: false });
  back += rooftops(c, 150, 22);
  // the campus seen through the gate: a hall with the clock tower, trees, lawn, the path in
  const tw = clockTower(c, 196, 104, 0.5);
  back += tw.svg + hall(c, 40, 112, 330, 168, { rows: 2, ww: 9, wh: 15, step: 19, roof: 10, dormers: 7, skip: [164, 228], y0: 10 });
  back += portico(c, 196, 56, 114, 166, { n: 4, cw: 5, lamps: false });
  const lawn = lawnCol(c);
  back += rect(-2, 166, 404, FB - 166, lawn, { sw: 0 }) + line(-2, 166, 402, 166, { sw: 1 });
  const path_ = [[140, FB], [262, FB], [214, 170], [180, 170]];
  back += poly(path_, wetGround(c, mix(BRICK2, P.sand, 0.35)), { sw: 1 }) + c.clip(poly(path_, '#fff', { sw: 0 }), shade(130, 166, 140, FB - 166, 'brick', 0.5));
  back += groundFx(c, 172, FB - 4, 0, 400, 20);
  const trees = [[40, 190, 0.9], [118, 176, 0.62], [282, 178, 0.66], [352, 192, 0.92]].map(([x, y, s]) => tree(c, x, y, s, { h: 125 }));
  back += trees.map(t => t.trunk + t.canopy).join('');
  back += studentsOn(c, [[212, 180, 0.5, 2], [168, 172, 0.44, 1], [80, 196, 0.6, 1]]);
  // the guard booth just inside, to the right of the opening: white-trimmed brick, a sliding side window
  const bx0 = 236, bx1 = 316, bb = 228, bt = 74;
  back += poly([[bx0 - 14, bb + 4], [bx0, bb], [bx0, bt + 6], [bx0 - 14, bt + 12]], mix(BRICK, INK, 0.22), { sw: 1.2 }) + c.clip(poly([[bx0 - 14, bb + 4], [bx0, bb], [bx0, bt + 6], [bx0 - 14, bt + 12]], '#fff', { sw: 0 }), shade(bx0 - 14, bt, 14, bb - bt + 4, 'brick', 0.45));
  back += rect(bx0, bt + 6, bx1 - bx0, bb - bt - 6, BRICK, { sw: 1.3 }) + shade(bx0, bt + 6, bx1 - bx0, bb - bt - 6, 'brick', 0.4);
  // the side (transaction) window and the front window, with the guard inside
  const sideWin = poly([[bx0 - 12, 158], [bx0 - 2, 156], [bx0 - 2, 102], [bx0 - 12, 106]], after(c) ? '#f6e7b0' : mix(P.sky, GLASS, 0.5), { sw: 1 });
  const fw = [bx0 + 8, 96, bx1 - bx0 - 16, 64];
  const winCol = after(c) ? '#f6e7b0' : mix(P.sky, GLASS, 0.45);
  let inside = rect(fw[0], fw[1], fw[2], fw[3], winCol, { sw: 0 });
  if (amb(c)) {
    const G = c.extra(r.pick(['m-middle', 'f-adult', 'm-adult', 'f-middle']));
    Object.assign(G, { top: '#3b4a63', topKind: 'uniform', outer: 'none', headwear: 'none', acc: ['lanyard'] });
    inside += person(G, { x: fw[0] + fw[2] * 0.4, y: 216, s: 1.28, face: 0, pose: 'stand', arm: 'low' });
    inside += rect(fw[0], fw[1] + fw[3] - 12, fw[2], 12, mix(P.wood, P.dark, 0.3), { sw: 0.8 }) + rect(fw[0] + fw[2] - 22, fw[1] + fw[3] - 20, 16, 9, mix(P.dark, INK, 0.3), { sw: 0.7 });
  } else inside += rect(fw[0], fw[1] + fw[3] - 12, fw[2], 12, mix(P.wood, P.dark, 0.3), { sw: 0.8 }) + rect(fw[0] + 8, fw[1] + fw[3] - 22, 14, 10, mix(P.dark, INK, 0.3), { sw: 0.7 });
  back += c.clip(rect(fw[0], fw[1], fw[2], fw[3], '#fff', { sw: 0 }), inside) + rect(fw[0], fw[1], fw[2], fw[3], 'none', { sw: 1.2 });
  back += rect(fw[0] - 2, fw[1] - 3, fw[2] + 4, 3, TRIM, { sw: 0.8 }) + rect(fw[0] - 3, fw[1] + fw[3], fw[2] + 6, 3, TRIM, { sw: 0.8 }) + line(fw[0] + fw[2] / 2, fw[1], fw[0] + fw[2] / 2, fw[1] + fw[3], { sw: 1.2, stroke: TRIM });
  back += sideWin + line(bx0 - 7, 104, bx0 - 7, 157, { sw: 0.9, stroke: TRIM }) + rect(bx0 - 14, 158, 14, 4, TRIM, { sw: 0.8 });
  if (after(c)) { c.hole(rect(fw[0], fw[1], fw[2], fw[3], '#000', { sw: 0 })); pool(c, fw[0] + fw[2] / 2, bb + 8, fw[2] * 0.6, 6, P.glow, 0.25); }
  // the sign under the window
  back += rect(bx0 + 10, 168, bx1 - bx0 - 20, 30, P.white, { sw: 1.1, rx: 1.5 }) + rect(bx0 + 12, 170, bx1 - bx0 - 24, 4, P.red, { sw: 0 })
    + text((bx0 + bx1) / 2, 184, 'PLEASE HAVE', { size: 8.4, fill: P.navy, weight: 700 }) + text((bx0 + bx1) / 2, 194, 'ID READY', { size: 8.4, fill: P.red, weight: 700 });
  // the booth's flat roof with a white cornice and a little light
  back += rect(bx0 - 16, bt, bx1 - bx0 + 22, 8, TRIM, { sw: 1.1 }) + rect(bx0 - 16, bt + 8, bx1 - bx0 + 22, 2.4, TRIM, { sw: 0.6 }) + shade(bx0 - 16, bt + 8, bx1 - bx0 + 22, 2.4, 'vlines', 0.7) + snowCap(c, bx0 - 16, bt, bx1 - bx0 + 22, 3);
  back += rect(bx0 - 2, bb - 6, bx1 - bx0 + 2, 6, LIME, { sw: 0.9 });
  // turnstiles: two waist-high stainless pedestals with tripod arms, an open swing gate by the booth
  const ss = mix(P.steel, P.white, 0.3);
  for (const tx of [140, 176]) {
    back += rect(tx - 6, 176, 12, 42, ss, { sw: 1.1, rx: 3 }) + rect(tx - 6, 176, 12, 6, mix(ss, INK, 0.25), { sw: 0.9, rx: 2 }) + rect(tx - 3, 186, 6, 4, after(c) ? '#7bdc7b' : P.green, { sw: 0.6 });
    back += circle(tx + 7, 186, 3.4, mix(ss, INK, 0.2), { sw: 0.9 }) + capsule([[tx + 7, 186], [tx + 30, 186]], 2.4, ss) + capsule([[tx + 7, 186], [tx + 1, 200]], 2.4, ss) + capsule([[tx + 7, 186], [tx + 12, 176]], 2.4, ss);
  }
  back += capsule([[122, 196], [134, 196]], 2.4, ss);
  // the tall fence, the open iron gate leaf, the gate piers with lanterns and the iron arch
  const gl = 104, gr = 336;
  back += ironFence(c, -4, gl - 18, 66, FB, 7) + ironFence(c, gr + 18, 404, 66, FB, 7);
  // the left leaf swung in against the inside of the fence (seen edge-on, foreshortened)
  back += poly([[gl + 18, FB - 2], [gl + 46, FB - 18], [gl + 46, 92], [gl + 18, 70]], 'none', { sw: 1.6, stroke: IRON });
  for (let i = 1; i < 9; i++) { const xx = gl + 18 + i * 3.2; back += line(xx, FB - 2 - i * 1.8, xx, 70 + i * 2.5, { sw: 1.1, stroke: IRON }); }
  back += line(gl + 18, 84, gl + 46, 104, { sw: 1.3, stroke: IRON }) + line(gl + 18, FB - 16, gl + 46, FB - 30, { sw: 1.3, stroke: IRON });
  back += path(`M${gl + 18} 44Q${(gl + gr) / 2} 6 ${gr - 18} 44`, 'none', { sw: 2.6, stroke: IRON }) + path(`M${gl + 18} 54Q${(gl + gr) / 2} 18 ${gr - 18} 54`, 'none', { sw: 1.4, stroke: IRON });
  for (let i = 1; i < 14; i++) {
    const t = i / 14, x = gl + 18 + (gr - gl - 36) * t, y1 = 44 - Math.sin(t * Math.PI) * 25, y2 = 54 - Math.sin(t * Math.PI) * 23.5;
    back += line(x, y1, x, y2, { sw: 0.8, stroke: IRON });
  }
  for (let i = 0; i < 6; i++) { const t = (i + 0.5) / 6, x = gl + 18 + (gr - gl - 36) * t, y = 54 - Math.sin(t * Math.PI) * 23.5; back += path(`M${x - 5} ${y + 2}q5 6 10 0`, 'none', { sw: 0.8, stroke: IRON }); }
  back += circle((gl + gr) / 2, 22, 7, 'none', { sw: 1.3, stroke: IRON }) + circle((gl + gr) / 2, 22, 3, 'none', { sw: 0.9, stroke: IRON });
  // a lantern hanging from the arch
  const hl = poly([[(gl + gr) / 2 - 5, 50], [(gl + gr) / 2 + 5, 50], [(gl + gr) / 2 + 3.5, 64], [(gl + gr) / 2 - 3.5, 64]], after(c) ? '#fff3b8' : mix(P.white, P.sky, 0.3), { sw: 0.9 });
  back += line((gl + gr) / 2, 29, (gl + gr) / 2, 47, { sw: 1, stroke: IRON }) + poly([[(gl + gr) / 2 - 6, 50], [(gl + gr) / 2, 45], [(gl + gr) / 2 + 6, 50]], IRON, { sw: 0.7 }) + (after(c) ? shine(c, hl) : hl) + rect((gl + gr) / 2 - 4, 64, 8, 2.4, IRON, { sw: 0.6 });
  if (after(c)) { pool(c, (gl + gr) / 2, 58, 18, 18, P.glow, 0.45); pool(c, (gl + gr) / 2, FB + 6, 60, 7, P.glow, 0.15); }
  back += pier(c, gl, FB, 36, 172, { lantern: true, panel: true }) + pier(c, gr, FB, 36, 172, { lantern: true, panel: true });
  // a small brass plaque on the right pier: hours, no names
  back += rect(gr - 11, 136, 22, 16, mix(P.mustard, P.woodDark, 0.2), { sw: 0.9, rx: 1 }) + line(gr - 7, 141, gr + 7, 141, { sw: 0.6 }) + line(gr - 7, 144.5, gr + 5, 144.5, { sw: 0.6 }) + line(gr - 7, 148, gr + 6, 148, { sw: 0.6 });
  // the sidewalk outside; bikes locked to the fence; a lamppost; leaves
  back += sidewalk(c, FB, 300, { step: 66, off: 40, lean: 22, joint: true });
  back += poly([[gl + 18, FB], [gr - 18, FB], [gr - 12, FB + 6], [gl + 12, FB + 6]], mix(LIME, P.gray, 0.2), { sw: 0.8 });
  if (has('bicycle')) back += prop('bicycle', 40, FB + 6, 1.05) + (r.chance(0.6) ? prop('bicycle', 378, FB + 7, 1.05) : '');
  back += groundFx(c, FB + 6, 298, 0, 400, 22);
  if (r.chance(0.6) && c.wx !== 'snow') back += animal('squirrel', 300, FB + 18, 1.9, null, true);
  let front = fallingLeaves(c, 6) + precip(c);
  return {
    back, front,
    slots: {
      left: { x: 96, y: 280, s: 1.8 }, center: { x: 196, y: 286, s: 1.86 }, right: { x: 300, y: 282, s: 1.8 },
      'back-left': { x: 56, y: 252, s: 1.46 }, 'back-center': { x: 166, y: 246, s: 1.4 }, 'back-right': { x: 372, y: 254, s: 1.48 },
      'at-booth': { x: 204, y: 238, s: 1.36, face: 1 }, 'through-gate': { x: 200, y: 214, s: 1.16, face: 2 }, guard: { x: 286, y: 252, s: 1.46, face: -1 },
      sun: { x: 330, y: 40, s: 0.4 },
    },
    crowd: [{ x: 214, y: 186, s: 0.62 }, { x: 160, y: 196, s: 0.72 }, { x: 70, y: 244, s: 1.4 }, { x: 352, y: 246, s: 1.42 }, { x: 226, y: 252, s: 1.5 },
      { x: 130, y: 262, s: 1.6 }, { x: 340, y: 270, s: 1.7 }, { x: 24, y: 290, s: 1.92 }, { x: 250, y: 296, s: 1.95 }],
  };
}

// =============================================================================================
// view: quad — the newer glass-and-terracotta building beside the synthetic-turf soccer field
// =============================================================================================
function quadView(c) {
  const o = c.opts, r = c.r, BB = 168, FF = 214, H0 = 140; // building base, field fence base, horizon
  const sAt = y => Math.max(0.12, (y - H0) * 0.01286);
  let back = sky(c, 0, 0, 400, 160, { skyline: false });
  // beyond the field: the neighbourhood, trees, and the old clock tower peeking over them
  back += rooftops(c, 152, 24);
  const tw = clockTower(c, 334, 132, 0.3);
  back += tw.svg + hall(c, 296, 116, 78, 150, { rows: 1, ww: 6, wh: 9, step: 12, roof: 6, chimneys: false, y0: 8, quoins: false });
  const far = [[248, 156, 0.34], [282, 154, 0.3], [386, 156, 0.36], [414, 154, 0.32]].map(([x, y, s]) => tree(c, x, y, s, { h: 110 }));
  back += far.map(t => t.trunk + t.canopy).join('');
  // the field: synthetic turf in mowing-stripe bands, white lines, the goal, players small in the distance
  const turf = c.wx === 'snow' ? mix(SNOW, TURF, 0.22) : c.wx === 'rain' ? mix(TURF, P.slate, 0.15) : TURF;
  back += rect(160, 150, 244, FF - 150, turf, { sw: 0 }) + line(160, 150, 404, 150, { sw: 1 });
  if (c.wx !== 'snow') for (let i = 0, y = 152; y < FF; i++) { const h = 3 + i * 1.6; if (i % 2) back += rect(160, y, 244, h, mix(turf, P.white, 0.08), { sw: 0 }); y += h; }
  const lc = c.wx === 'snow' ? '#ffffff' : P.white, fl = (pts, w = 1.1) => path(pts, 'none', { sw: w, stroke: lc, op: 0.95 });
  back += fl('M160 154H404', 1) + fl('M160 200H404', 1.5) + fl('M286 154L282 200') + ellipse(284, 176, 30, 9, 'none', { sw: 1.1, stroke: lc }) + circle(284, 176, 1, lc, { sw: 0 });
  back += fl('M404 160H370L364 194H404') + fl('M404 166H388L386 186H404');
  // the goal at the right end (3/4 view), net shaded
  back += c.clip(poly([[384, 156], [404, 152], [404, 186], [396, 186], [384, 170]], '#fff', { sw: 0 }), shade(380, 150, 30, 40, 'cross', 0.85));
  back += line(384, 170, 384, 156, { sw: 1.8, stroke: P.white }) + line(396, 186, 396, 166, { sw: 1.8, stroke: P.white }) + line(384, 156, 396, 166, { sw: 1.8, stroke: P.white }) + line(384, 156, 404, 152, { sw: 0.8, stroke: P.steel }) + line(396, 166, 404, 162, { sw: 0.8, stroke: P.steel });
  if (amb(c) && c.wx !== 'snow') {
    const kits = [mix(P.red, P.orange, 0.2), P.yellow];
    const spots = [[214, 168], [240, 158], [262, 180], [300, 164], [322, 184], [346, 170], [374, 178], [232, 186]];
    for (let i = 0; i < spots.length; i++) {
      const [x0, y0] = spots[i], x = x0 + r.range(-6, 6), y = y0 + r.range(-3, 3);
      const L = c.extra(r.pick(['m-young', 'f-young', 'm-teen', 'm-young', 'f-young']));
      Object.assign(L, { top: kits[i % 2], topKind: 'jersey', botKind: 'shorts', bot: i % 2 ? P.navy : P.dark, outer: 'none', headwear: 'none', acc: [] });
      back += person(L, { x, y, s: sAt(y) * 0.8, face: r.pick([1, -1]), pose: r.pick(['run', 'run', 'walk', 'stand']) });
    }
    back += circle(300 + r.range(-24, 24), 182, 1.8, P.white, { sw: 0.6 });
  }
  // light poles on the far side
  for (const lx of [236, 396]) {
    back += capsule([[lx, 152], [lx, 26]], 2.2, P.slate) + rect(lx - 14, 18, 28, 5, P.slate, { sw: 1 });
    for (let i = 0; i < 4; i++) { const f = rect(lx - 13 + i * 7, 11, 5, 6, after(c) ? '#fff8d2' : P.steel, { sw: 0.7 }); back += after(c) ? shine(c, f) : f; }
    if (after(c)) c.glow(ellipse(lx, 16, 24, 12, P.glow, { sw: 0, op: 0.45 }));
  }
  if (after(c)) pool(c, 300, 176, 90, 16, P.glow, 0.14);
  // the new building: brick base, glass lobby, and the cantilevered terracotta upper storeys
  const dark = mix(BRICK, P.dark, 0.35), glassDay = mix(P.sky, P.slate, 0.35), mull = mix(P.slate, INK, 0.3);
  const pane = (x, y, w, h, p = 0.6) => {
    const on = c.dark ? r.chance(p) : c.dim && r.chance(0.35);
    let t = rect(x, y, w, h, on ? '#f6e7b0' : glassDay, { sw: 0.5 });
    if (on) c.hole(rect(x, y, w, h, '#000', { sw: 0 }));
    else if (r.chance(0.3)) t += poly([[x + w * 0.2, y + h], [x + w * 0.6, y], [x + w * 0.9, y], [x + w * 0.5, y + h]], '#ffffff', { sw: 0, op: 0.18 });
    return t;
  };
  // the field-side walk passes under the cantilever
  back += rect(-2, BB, 190, FF - BB, wetGround(c, mix(P.concrete, P.sand, 0.3)), { sw: 0 }) + line(-2, BB, 170, BB, { sw: 1.1 });
  // lower volume: brick with slot windows at the left, the double-height glass lobby
  back += rect(-6, 112, 58, BB - 112, dark, { sw: 1.3 }) + shade(-6, 112, 58, BB - 112, 'brick', 0.35);
  for (let x = 4; x < 48; x += 11) back += pane(x, 120, 4, 40, 0.5);
  for (let x = 52; x < 172; x += 15) for (let y = 112; y < BB; y += 28) back += pane(x, y, 15, Math.min(28, BB - y), 0.7);
  back += rect(52, 112, 120, BB - 112, 'none', { sw: 1.3 });
  for (let x = 52; x <= 172; x += 15) back += line(x, 112, x, BB, { sw: 1, stroke: mull });
  back += line(52, 140, 172, 140, { sw: 1, stroke: mull });
  const dl = after(c) ? '#f6e7b0' : glassDay;
  back += rect(98, 138, 26, BB - 138, mull, { sw: 1 }) + rect(100, 140, 10, BB - 142, dl, { sw: 0.6 }) + rect(112, 140, 10, BB - 142, dl, { sw: 0.6 }) + line(109, 150, 109, 158, { sw: 1 }) + line(113, 150, 113, 158, { sw: 1 });
  if (after(c)) c.hole(rect(100, 140, 22, BB - 142, '#000', { sw: 0 }));
  back += rect(88, 134, 46, 4, mix(P.steel, P.slate, 0.3), { sw: 0.9 });
  // the cantilevered upper storeys: terracotta baguettes over ribbon glass, floating past the base to the right
  const cx0 = 12, cx1 = 262, ct = 22, cb = 108;
  back += rect(cx0, ct, cx1 - cx0, cb - ct, glassDay, { sw: 1.4 });
  for (let y = ct + 4; y < cb - 8; y += 40) for (let x = cx0 + 2; x < cx1 - 4; x += 18) back += pane(x, y, 18, 34, 0.55);
  for (let fl2 = 0; fl2 < 2; fl2++) back += rect(cx0, ct + fl2 * 40, cx1 - cx0, 5, TERRA, { sw: 0.9 });
  for (let x = cx0 + 3, i = 0; x < cx1 - 2; x += i % 6 === 5 ? 9 : 4.6, i++) back += rect(x, ct + 5, 2.4, cb - ct - 13, mix(TERRA, i % 3 ? P.sand : P.rust, 0.18), { sw: 0.45 });
  back += rect(cx0 - 2, cb - 8, cx1 - cx0 + 4, 8, mix(TERRA, P.dark, 0.15), { sw: 1.2 }) + rect(cx0 - 2, ct - 6, cx1 - cx0 + 4, 7, mix(P.concrete, P.gray, 0.3), { sw: 1.1 }) + snowCap(c, cx0 - 2, ct - 6, cx1 - cx0 + 4, 3);
  // the soffit under the cantilever, with downlights; its shadow on the walk
  back += poly([[172, cb], [cx1 + 2, cb], [cx1 - 6, cb + 5], [172, cb + 5]], mix(P.concrete, P.white, 0.3), { sw: 1 });
  if (!c.dark && !wetSky(c)) back += poly([[172, BB], [cx1 + 10, BB], [cx1 + 30, BB + 16], [172, BB + 16]], INK, { sw: 0, op: 0.08 });
  for (let x = 184; x < cx1 - 6; x += 14) { const d = circle(x, cb + 2.5, 1.2, after(c) ? P.glow : P.white, { sw: 0.4 }); back += after(c) ? shine(c, d) : d; if (after(c)) pool(c, x, BB + 6, 10, 3, P.glow, 0.3); }
  back += rect(56, ct - 16, 80, 10, mix(P.steel, P.slate, 0.2), { sw: 1 }) + shade(56, ct - 16, 80, 10, 'vlines', 0.6);
  // planting bed and a bike rack along the base, little figures at the doors
  back += rect(-6, BB - 2, 92, 6, mix(P.woodDark, P.dark, 0.2), { sw: 0.8 });
  for (let x = -2; x < 86; x += 8) back += circle(x, BB - 4, 4, r.pick(leafPalette(c, r)), { sw: 0.6 });
  if (has('bike-rack')) for (const bx of [140, 154]) back += prop('bike-rack', bx, BB + 3, 0.36);
  if (has('bicycle')) back += prop('bicycle', 148, BB + 4, 0.38);
  back += studentsOn(c, [[110, BB + 2, 0.38, 0], [186, BB + 4, 0.4, 1], [66, BB + 8, 0.46, -1]]);
  // the chain-link fence along the near touchline, with an open gate at its left end
  back += c.clip(rect(206, 96, 200, FF - 96, '#fff', { sw: 0 }), shade(206, 96, 200, FF - 96, 'cross', 0.75));
  for (let x = 206; x <= 404; x += 40) back += capsule([[x, FF], [x, 94]], 2.2, P.steel);
  back += line(206, 96, 404, 96, { sw: 2, stroke: P.steel }) + line(206, FF - 3, 404, FF - 3, { sw: 1, stroke: P.steel, op: 0.7 }) + line(206, 150, 404, 150, { sw: 1, stroke: P.steel, op: 0.6 });
  back += poly([[206, FF], [186, FF - 10], [186, 104], [206, 96]], 'none', { sw: 1.4, stroke: P.steel }) + c.clip(poly([[206, FF], [186, FF - 10], [186, 104], [206, 96]], '#fff', { sw: 0 }), shade(184, 96, 24, FF - 96, 'cross', 0.6));
  back += rect(252, 116, 74, 14, mix(P.navy, P.slate, 0.2), { sw: 1, rx: 1 }) + text(289, 126, 'TURF FIELD · NO FOOD', { size: 6.2, fill: P.white });
  // the plaza: big concrete pavers in perspective
  const paver = wetGround(c, mix(P.concrete, P.sand, 0.25));
  back += rect(-2, FF, 404, 300 - FF, paver, { sw: 0 }) + rect(-2, BB + 16, 190, FF - BB - 16, paver, { sw: 0 });
  for (let y = FF + 8, k = 0; y < 300; k++) { back += line(-2, y, 402, y, { sw: 0.6, op: 0.35 }); y += 8 + k * 4; }
  for (let x = -60; x < 480; x += 40) back += line(x + (x - 200) * -0.35, BB + 16, x + (x - 200) * 0.5, 300, { sw: 0.6, op: 0.3 });
  back += groundFx(c, FF + 4, 298, 0, 400, 20);
  back += studentsOn(c, [[40, 206, 0.84, 1], [168, 196, 0.72, 2]]);
  let front = '';
  // a low concrete planter at the front left with ornamental grass
  front += rect(-10, 280, 78, 20, mix(P.concrete, P.gray, 0.3), { sw: 1.2 }) + rect(-10, 276, 80, 5, mix(P.concrete, P.white, 0.2), { sw: 1 });
  for (let x = -6; x < 64; x += 5) front += path(`M${x} 277q${r.range(-6, 6).toFixed(1)} -14 ${r.range(-8, 8).toFixed(1)} -${r.range(16, 26).toFixed(1)}`, 'none', { sw: 1.2, stroke: winter(c) ? P.sand : mix(P.mustard, P.olive, 0.4) });
  front += fallingLeaves(c, 6) + precip(c);
  return {
    back, front,
    slots: {
      left: { x: 112, y: 280, s: 1.8 }, center: { x: 204, y: 286, s: 1.86 }, right: { x: 296, y: 280, s: 1.8 },
      'back-left': { x: 92, y: 238, s: 1.28 }, 'back-center': { x: 196, y: 234, s: 1.24 }, 'back-right': { x: 300, y: 240, s: 1.3 },
      'on-path': { x: 150, y: 258, s: 1.52 }, 'at-field-fence': { x: 338, y: 222, s: 1.06, face: 2 }, 'in-doorway': { x: 111, y: BB, s: 0.4 },
      sun: { x: 330, y: 40, s: 0.4 },
    },
    crowd: [{ x: 76, y: BB + 6, s: 0.44 }, { x: 160, y: 190, s: 0.66 }, { x: 26, y: 214, s: 0.96 }, { x: 250, y: 222, s: 1.06 },
      { x: 370, y: 226, s: 1.12 }, { x: 140, y: 244, s: 1.34 }, { x: 260, y: 254, s: 1.46 }, { x: 352, y: 270, s: 1.68 }, { x: 150, y: 296, s: 1.95 }, { x: 260, y: 298, s: 1.96 }],
  };
}

// =============================================================================================
// view: lawn — the old quad with its clock tower front and centre
// =============================================================================================
function lawnView(c) {
  const o = c.opts, r = c.r, sb = o.sunBehind || 'none', GB = 186;
  let back = sky(c, 0, 0, 400, 180, { skyline: false, orb: sb === 'none' });
  const tw = clockTower(c, 200, 112, 0.62);
  const sun = sb === 'tower' || sb === 'chiller' ? tw.sun : [72, 34];
  if (sb !== 'none') back += lowSun(c, sun[0], sun[1]);
  back += tw.svg;
  // the main hall across the quad, two wings and a portico
  back += hall(c, -10, 122, 420, GB, { rows: 2, ww: 12, wh: 20, step: 25, roof: 13, dormers: 8, skip: [156, 244], y0: 12, xoff: 4, arched: true });
  back += portico(c, 200, 84, 120, GB - 6, { n: 6, cw: 6 });
  // the lawn and brick walks: one up the middle to the portico, one across
  const lawn = lawnCol(c);
  back += rect(-2, GB, 404, 300 - GB, lawn, { sw: 0 }) + line(-2, GB, 402, GB, { sw: 1.2 });
  const brick = wetGround(c, mix(BRICK2, P.sand, 0.3));
  const walk = [[150, 300], [250, 300], [216, GB], [184, GB]], cross = [[-2, 232], [402, 232], [402, 248], [-2, 248]];
  back += poly(cross, brick, { sw: 1.1 }) + c.clip(poly(cross, '#fff', { sw: 0 }), shade(-2, 232, 404, 16, 'brick', 0.5));
  back += poly(walk, brick, { sw: 1.1 }) + c.clip(poly(walk, '#fff', { sw: 0 }), shade(140, GB, 120, 102, 'brick', 0.5));
  back += line(150, 300, 184, GB, { sw: 1.6, stroke: LIME }) + line(250, 300, 216, GB, { sw: 1.6, stroke: LIME });
  // a small round bed where the walks cross, with mums
  back += ellipse(200, 240, 26, 6, mix(P.woodDark, P.dark, 0.2), { sw: 1 });
  if (!winter(c)) for (let i = 0; i < 9; i++) back += circle(180 + i * 5, 238 + (i % 2) * 2, 2.6, r.pick([P.mustard, P.rust, P.plum, P.orange]), { sw: 0.5 });
  back += groundFx(c, GB + 4, 298, 0, 400, 34);
  if (c.wx !== 'snow' && season(c) === 'fall') for (let i = 0; i < 10; i++) { const x = r.pick([r.range(10, 130), r.range(270, 390)]), y = r.range(254, 296); back += leaf(x, y, r.int(-50, 50), r.pick([P.orange, P.mustard, P.yellow])); }
  // trees: two by the hall, two big ones framing the view (canopies over the top corners)
  const mid = [[96, GB + 6, 0.66], [306, GB + 6, 0.66]].map(([x, y, s]) => tree(c, x, y, s, { h: 125 }));
  back += mid.map(t => t.trunk + t.canopy).join('');
  // lampposts along the middle walk, benches along the cross walk
  back += lampPost(c, 140, 250, 96) + lampPost(c, 260, 250, 96);
  back += bench(72, 236, 64, 1.12) + bench(328, 236, 64, 1.12);
  back += studentsOn(c, [[190, GB - 1, 0.4, 2], [226, GB + 8, 0.52, -1], [120, GB + 14, 0.6, 1], [374, 216, 0.8, -1]]);
  if (amb(c) && r.chance(0.7) && c.wx !== 'snow') back += animal('squirrel', 286, 272, 2.1, null, r.chance(0.5));
  if (r.chance(0.5)) back += animal('pigeon', 116, 262, 0.9, null, false) + animal('pigeon', 128, 266, 0.9, null, true);
  let front = '';
  const big = [[-8, 300, 1.35], [410, 300, 1.35]].map(([x, y, s]) => tree(c, x, y, s, { h: 190, wide: 0.9 }));
  front += big.map(t => t.trunk + c.clip(rect(-60, -60, 520, 160, '#fff', { sw: 0 }), t.canopy)).join('');
  front += fallingLeaves(c, 8) + precip(c);
  return {
    back, front,
    slots: {
      left: { x: 112, y: 278, s: 1.8 }, center: { x: 200, y: 286, s: 1.86 }, right: { x: 288, y: 278, s: 1.8 },
      'back-left': { x: 148, y: 244, s: 1.4 }, 'back-center': { x: 200, y: 224, s: 1.26 }, 'back-right': { x: 254, y: 244, s: 1.4 },
      'bench-1': { x: 60, y: 236, s: 1.12, seat: true, face: 0 }, 'bench-2': { x: 84, y: 236, s: 1.12, seat: true, face: 0 },
      'bench-3': { x: 316, y: 236, s: 1.12, seat: true, face: 0 }, 'bench-4': { x: 340, y: 236, s: 1.12, seat: true, face: 0 },
      'on-steps': { x: 200, y: GB - 1, s: 0.5, face: 0 }, 'on-lawn': { x: 340, y: 268, s: 1.7 },
      sun: { x: sun[0], y: sun[1], s: 0.4 },
    },
    crowd: [{ x: 166, y: GB + 3, s: 0.5 }, { x: 240, y: GB + 6, s: 0.56 }, { x: 40, y: 234, s: 1.1 }, { x: 362, y: 236, s: 1.12 },
      { x: 120, y: 244, s: 1.24 }, { x: 290, y: 246, s: 1.26 }, { x: 54, y: 270, s: 1.62, pose: 'sitfloor', face: 1 }, { x: 362, y: 280, s: 1.72 }, { x: 150, y: 296, s: 1.95 }, { x: 250, y: 298, s: 1.95 }],
  };
}

const VIEWS = { road: roadView, gate: gateView, quad: quadView, lawn: lawnView };

export const bases = {
  'college-campus': {
    label: 'College campus (Georgian revival): road and fence, guard gate, new quad by the soccer field, old quad with the clock tower',
    draw(c) { return (VIEWS[c.opts.view] || roadView)(c); },
  },
};

export const locations = [
  { id: 'campus-road', name: 'College campus from the road', hood: 'Brooklyn', borough: 'Brooklyn', base: 'college-campus',
    opts: { view: 'road', sunBehind: 'none', cars: 2 }, tags: ['campus', 'school'] },
  { id: 'campus-gate', name: 'Campus guard gate', hood: 'Brooklyn', borough: 'Brooklyn', base: 'college-campus',
    opts: { view: 'gate' }, tags: ['campus', 'school'] },
  { id: 'campus-new-quad', name: 'New quad building by the soccer field', hood: 'Brooklyn', borough: 'Brooklyn', base: 'college-campus',
    opts: { view: 'quad' }, tags: ['campus', 'school'] },
  { id: 'campus-old-quad', name: 'The old quad and its clock tower', hood: 'Brooklyn', borough: 'Brooklyn', base: 'college-campus',
    opts: { view: 'lawn', sunBehind: 'none' }, tags: ['campus', 'school'] },
];
