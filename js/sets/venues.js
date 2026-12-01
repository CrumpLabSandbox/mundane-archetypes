// sets/venues.js — indoor leisure, nightlife, celebration and care: bars, clubs, music rooms, movie
// houses, bowling and arcades, gyms and boxing gyms, dance and yoga studios, banquet halls, hotel
// lobbies, karaoke rooms, hospital rooms, rooftop bars. Contract: dev/STUDIO.md §5; conventions:
// js/sets/reference.js. Interiors are lit the same all day (c.noTint) and show the hour in their
// windows. Business names are invented; no brands. Every base honours `ambient: false` (no painted
// background people) besides its own opts.
import { INK, P, rect, circle, ellipse, path, poly, line, text, capsule, shade, mix as mix6, sky, precip, pool, scaled } from '../ink.js';
// mix() that also takes 3-digit hex colours
const long = h => (typeof h === 'string' && /^#[0-9a-f]{3}$/i.test(h) ? '#' + [...h.slice(1)].map(ch => ch + ch).join('') : h);
const mix = (a, b, t) => mix6(long(a), long(b), t);
import { prop, PROPS } from '../props.js';
import { person, animal } from '../figure.js';

// ---- shared helpers ------------------------------------------------------------
const rep = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
const has = n => !!PROPS[n];
const pr = (n, x, y, s) => (has(n) ? prop(n, x, y, s) : '');
const amb = c => c.o.ambient !== false;
const fit = (str, w, max) => +Math.max(4, Math.min(max, w / (String(str).length * 0.56 + 0.6))).toFixed(1);
const night = c => c.dark || c.dim;
// location opts over base defaults (a default may be a function of the seeded random)
function def(c, d) {
  const o = { ...c.opts };
  for (const k of Object.keys(d)) if (o[k] == null) o[k] = typeof d[k] === 'function' ? d[k](c.r) : d[k];
  return o;
}
function board(x, y, w, h, str, fill = P.white, ink = INK, o = {}) {
  const size = fit(str, w - 4, o.size || h * 0.72);
  return rect(x, y, w, h, fill, { rx: o.rx ?? 1.5, sw: o.sw ?? 1.2 }) + text(x + w / 2, y + h / 2 + size * 0.34, str, { size, fill: ink, ls: o.ls, weight: o.weight, font: o.font });
}
// glowing tube lettering: a dark outline, the colour, a soft halo
function neon(c, x, y, str, col, size = 10, o = {}) {
  const t = text(x, y, str, { size, fill: col, ls: o.ls ?? 0.6, font: o.font || "'Abril Fatface',Georgia,serif", rot: o.rot });
  if (c.dark || o.glow) pool(c, x, y - size * 0.35, String(str).length * size * 0.3 + 6, size * 0.8, col, 0.22);
  return `<g stroke="${INK}" stroke-width="2.2" paint-order="stroke">${t}</g>`;
}
// a floor from y to 300
const FLOORS = { wood: [P.wood, 'planks'], oak: [mix(P.wood, P.sand, 0.45), 'planks'], dark: [mix(P.woodDark, INK, 0.15), 'planks'], tile: [mix(P.white, P.gray, 0.3), 'checker'], hex: [P.white, 'smalltile'], carpet: [mix(P.red, P.plum, 0.4), 'dots'], bluecarpet: [mix(P.navy, P.blue, 0.4), 'dots'], rubber: ['#3c3b3a', 'dots'], lino: [mix(P.sand, P.sage, 0.3), 'tile'], terrazzo: [mix(P.concrete, P.white, 0.35), 'dots'], concrete: [mix(P.concrete, P.gray, 0.4), null], marble: [mix(P.white, P.cream, 0.5), 'tile'] };
function floor(y, kind = 'wood', col) {
  const [f, p] = FLOORS[kind] || FLOORS.wood;
  return rect(0, y, 400, 300 - y, col || f, { sw: 0 }) + (p ? shade(0, y, 400, 300 - y, p, 0.4) : '') + line(0, y, 400, y, { sw: 1.4 });
}
const HOUR = { late: 2.6, dawn: 5.9, morning: 8.75, midday: 12.4, afternoon: 15.8, dusk: 18.5, night: 22.2 };
function clock(c, x, y, rr, rim = P.dark) {
  const hh = HOUR[c.t] || 12, a = (hh % 12) / 12 * Math.PI * 2, b = (hh % 1) * Math.PI * 2;
  return circle(x, y, rr, rim, { sw: 1.2 }) + circle(x, y, rr * 0.82, P.white, { sw: 0.6 }) + line(x, y, x + Math.sin(a) * rr * 0.45, y - Math.cos(a) * rr * 0.45, { sw: 1.3 }) + line(x, y, x + Math.sin(b) * rr * 0.7, y - Math.cos(b) * rr * 0.7, { sw: 0.9 });
}

// The street seen through a window, so the hour shows: sky, buildings across, the sidewalk, a lamp
// after dark, weather. kind: avenue brownstone el towers water park
function view(c, x, y, w, h, kind = 'avenue') {
  const r = c.r;
  let s = sky(c, x, y, w, h, { skyline: kind === 'water' || kind === 'park' });
  const gy = y + h * 0.86;
  if (kind === 'water') {
    s += rect(x, y + h * 0.6, w, h * 0.26, c.dark ? '#24304a' : mix(P.sea, P.blue, 0.3), { sw: 0 });
    for (let i = 0; i < 4; i++) s += line(x + r.range(0, w), y + h * r.range(0.64, 0.82), x + r.range(0, w), y + h * r.range(0.64, 0.82), { sw: 0.8, stroke: P.white, op: 0.6 });
  } else if (kind === 'park') {
    for (let tx = x - 6; tx < x + w + 6; tx += r.range(16, 28)) s += rect(tx - 1.5, y + h * 0.5, 3, h * 0.36, P.woodDark, { sw: 0 }) + circle(tx, y + h * 0.48, r.range(9, 14), mix(c.wx === 'snow' ? '#e8ecec' : P.green, P.dark, c.dark ? 0.5 : r.range(0, 0.25)), { sw: 1 });
  } else {
    const fac = { avenue: mix(P.brick, P.sand, 0.3), brownstone: mix(P.woodDark, P.rust, 0.35), el: P.sand, towers: mix(P.slate, P.sand, 0.3) }[kind] || P.brick;
    const top = kind === 'towers' ? y - 2 : y + h * 0.2;
    for (let bx = x - 10; bx < x + w + 10;) {
      const bw = r.range(30, 56), col = mix(fac, r.pick([P.brick, P.sand, P.gray, P.rust]), 0.25), bt = top + r.range(0, h * 0.12);
      s += rect(bx, bt, bw, gy - bt, mix(col, c.T.sky[1], 0.18), { sw: 1.1 });
      for (let wy = bt + 6; wy < gy - 20; wy += 14) for (let wx = bx + 5; wx < bx + bw - 8; wx += 10) s += rect(wx, wy, 5.5, 8, c.dark && r.chance(0.5) ? P.glow : mix(P.navy, P.slate, 0.5), { sw: 0.5 });
      s += rect(bx + 3, gy - 18, bw - 6, 18, c.dark ? mix(P.glow, P.wood, 0.3) : mix(P.navy, P.slate, 0.4), { sw: 0.7 }) + rect(bx + 2, gy - 22, bw - 4, 4, r.pick([P.red, P.green, P.navy, P.mustard, P.plum]), { sw: 0.6 });
      bx += bw;
    }
    if (kind === 'el') {
      const ey = y + h * 0.3;
      s += rect(x, ey, w, 11, mix(P.green, P.dark, 0.45), { sw: 1.1 }) + shade(x, ey, w, 11, 'cross', 0.6);
      for (let px = x + 10; px < x + w; px += 44) s += rect(px, ey + 11, 5, gy - ey - 11, mix(P.green, P.dark, 0.45), { sw: 0.9 });
    }
  }
  s += rect(x, gy, w, y + h - gy, mix(P.concrete, c.T.sky[1], 0.25), { sw: 0 }) + line(x, gy, x + w, gy, { sw: 0.8 });
  if (c.wx === 'snow') s += rect(x, gy - 2, w, 4, '#f4f6f6', { sw: 0, rx: 2 });
  if (r.chance(0.5)) {
    const px = x + r.range(6, w - 6), ph = h * 0.3;
    s += rect(px - 2.5, y + h - ph * 0.6 - 4, 5, ph * 0.6, mix(P.dark, c.T.sky[1], 0.2), { sw: 0, rx: 2 }) + circle(px, y + h - ph * 0.6 - 8, 3.4, mix(P.dark, c.T.sky[1], 0.2), { sw: 0 });
    if (c.wx === 'rain') s += path(`M${px - 9} ${y + h - ph * 0.6 - 10}q9 -10 18 0z`, P.dark, { sw: 0.6 });
  }
  if (night(c)) { const lx = x + w * 0.7; s += line(lx, gy, lx, y + h * 0.25, { sw: 2, stroke: P.slate }) + ellipse(lx, y + h * 0.25, 5, 2.5, P.glow, { sw: 0.6 }) + ellipse(lx, gy, 22, 4, P.glow, { sw: 0, op: 0.35 }); }
  s += precip(c, x, y, w, h);
  return c.clip(rect(x, y, w, h, '#fff', { sw: 0 }), s);
}
function windowOn(c, x, y, w, h, kind, o = {}) {
  let s = view(c, x, y, w, h, kind);
  s += line(x + w * 0.12, y + 6, x + w * 0.3, y + h * 0.35, { sw: 1.2, stroke: P.white, op: 0.45 });
  s += rect(x, y, w, h, 'none', { sw: o.sw ?? 2.4 });
  for (const f of o.mull || []) s += line(x + w * f, y, x + w * f, y + h, { sw: 1.6 });
  for (const f of o.tran || []) s += line(x, y + h * f, x + w, y + h * f, { sw: 1.6 });
  return s;
}
// A city skyline across the water at a distance: kind midtown downtown brooklyn queens harbor
function skyline(c, x, y, w, h, kind = 'midtown', o = {}) {
  const r = c.r, base = y + h, far = mix(c.T.sky[1], P.slate, c.dark ? 0.7 : 0.4), near = mix(c.T.sky[1], P.navy, c.dark ? 0.8 : 0.5);
  let s = '';
  const tower = (tx, tw, th, col, spire) => {
    let t = rect(tx, base - th, tw, th + 2, col, { sw: 1 });
    if (spire === 'empire') t += rect(tx + tw * 0.2, base - th - 14, tw * 0.6, 14, col, { sw: 1 }) + rect(tx + tw * 0.35, base - th - 26, tw * 0.3, 12, col, { sw: 1 }) + line(tx + tw / 2, base - th - 26, tx + tw / 2, base - th - 40, { sw: 1.2 });
    if (spire === 'chrysler') t += path(`M${tx} ${base - th}Q${tx + tw / 2} ${base - th - 30} ${tx + tw} ${base - th}Z`, mix(col, P.steel, 0.4), { sw: 1 }) + line(tx + tw / 2, base - th - 16, tx + tw / 2, base - th - 34, { sw: 1 });
    if (spire === 'needle') t += poly([[tx + tw * 0.2, base - th], [tx + tw / 2, base - th - 8], [tx + tw * 0.8, base - th]], col, { sw: 1 }) + line(tx + tw / 2, base - th - 8, tx + tw / 2, base - th - 36, { sw: 1.1 });
    if (spire === 'pencil') t = rect(tx, base - th, tw * 0.5, th + 2, col, { sw: 1 });
    for (let wy = base - th + 4; wy < base - 3; wy += 5) for (let wx = tx + 2; wx < tx + tw - 3; wx += 4) {
      if (c.dark && r.chance(0.42)) { t += rect(wx, wy, 2, 2.6, P.glow, { sw: 0 }); c.hole(rect(wx, wy, 2, 2.6, '#000', { sw: 0 })); }
      else if (c.dim && r.chance(0.15)) t += rect(wx, wy, 2, 2.6, mix(P.glow, col, 0.3), { sw: 0 });
    }
    return t;
  };
  // the far towers
  const plan = {
    midtown: [[0.08, 14, 0.42], [0.16, 18, 0.55], [0.26, 12, 0.48], [0.34, 22, 0.78, 'empire'], [0.44, 14, 0.6], [0.5, 16, 0.7, 'chrysler'], [0.58, 10, 0.92, 'pencil'], [0.64, 20, 0.62], [0.74, 12, 0.5], [0.82, 18, 0.66], [0.9, 14, 0.44]],
    downtown: [[0.06, 16, 0.4], [0.16, 14, 0.5], [0.26, 20, 0.58], [0.38, 24, 0.95, 'needle'], [0.5, 16, 0.66], [0.6, 18, 0.56], [0.7, 12, 0.48], [0.8, 20, 0.5], [0.9, 14, 0.38]],
    brooklyn: [[0.1, 14, 0.36], [0.22, 18, 0.5], [0.34, 12, 0.42], [0.46, 22, 0.72, 'needle'], [0.58, 16, 0.46], [0.7, 14, 0.4], [0.82, 18, 0.5]],
    queens: [[0.08, 20, 0.36], [0.2, 16, 0.5], [0.3, 24, 0.64], [0.44, 14, 0.42], [0.56, 18, 0.46], [0.7, 22, 0.52], [0.84, 16, 0.38]],
    harlem: [[0.06, 22, 0.3], [0.18, 18, 0.34], [0.3, 30, 0.26], [0.46, 18, 0.32], [0.6, 26, 0.36], [0.76, 20, 0.28], [0.9, 24, 0.34]],
  }[kind] || [];
  for (let bx = x - 6; bx < x + w; bx += r.range(10, 20)) s += rect(bx, base - h * r.range(0.12, 0.3), r.range(9, 18), h, far, { sw: 0.8 });
  for (const [fx, tw, fh, sp] of plan) s += tower(x + w * fx + r.range(-4, 4), tw, h * fh, mix(far, P.slate, 0.2), sp);
  if (o.bridge) {
    const bx0 = x + w * o.bridge[0], bx1 = x + w * o.bridge[1], dy = base - 10, L = bx1 - bx0;
    s += rect(bx0, dy - 2, L, 5, near, { sw: 0.9 }) + rect(bx0 + L * 0.25 - 4, dy - 46, 8, 48, near, { sw: 0.9 }) + rect(bx0 + L * 0.75 - 4, dy - 46, 8, 48, near, { sw: 0.9 });
    s += path(`M${bx0} ${dy - 2}Q${bx0 + L * 0.12} ${dy - 14} ${bx0 + L * 0.25} ${dy - 44}Q${bx0 + L * 0.5} ${dy - 6} ${bx0 + L * 0.75} ${dy - 44}Q${bx0 + L * 0.88} ${dy - 14} ${bx1} ${dy - 2}`, 'none', { sw: 1.4, stroke: near });
    for (let i = 1; i < 14; i++) { const bx = bx0 + L * i / 14; s += line(bx, dy - 2, bx, dy - 2 - (i < 7 ? Math.abs(Math.sin(i / 7 * Math.PI)) * 6 + (i < 4 ? (4 - i) * 6 : 0) : 6), { sw: 0.5, stroke: near }); }
    if (c.dark) for (let i = 0; i <= 12; i++) s += circle(bx0 + (bx1 - bx0) * i / 12, dy - 1, 0.9, P.glow, { sw: 0 });
  }
  return s;
}
// a soft upward glow of light from a fixture into the room (screen blend; harmless by day)
// Only after dark, and kept off the places people stand: the glow layer lies over the cast.
const halo = (c, x, y, rx, ry, col = P.glow, op = 0.22) => { if (c.dark) { pool(c, x, y, rx, ry, col, op); pool(c, x, y, rx * 0.5, ry * 0.5, col, op); } };

// A TV set showing a game. sport: baseball football soccer hockey basketball cricket
function tvGame(c, x, y, w, h, sport = 'baseball') {
  const r = c.r;
  let s = rect(x - 3, y - 3, w + 6, h + 6, '#26262a', { sw: 1.4, rx: 2 });
  let g = '';
  const dots = (n, cols, y0, y1) => rep(n, i => { const px = x + r.range(6, w - 6), py = r.range(y0, y1); return rect(px - 1, py - 3, 2.2, 3.6, cols[i % 2], { sw: 0 }) + circle(px + 0.1, py - 4, 0.9, '#f0c8a0', { sw: 0 }); });
  if (sport === 'baseball') {
    g += rect(x, y, w, h, '#4f8d4a', { sw: 0 }) + shade(x, y, w, h * 0.5, 'vlines', 0.15) + path(`M${x + w * 0.2} ${y + h}Q${x + w / 2} ${y + h * 0.55} ${x + w * 0.8} ${y + h}Z`, '#b98a5a', { sw: 0 }) + circle(x + w / 2, y + h * 0.62, w * 0.04, '#c79a6a', { sw: 0 });
    g += rect(x + w / 2 - 1.5, y + h * 0.5, 3, 7, P.white, { sw: 0 }) + rect(x + w * 0.44, y + h * 0.78, 3, 9, P.navy, { sw: 0 }) + rect(x + w * 0.52, y + h * 0.8, 4, 7, P.dark, { sw: 0 });
  } else if (sport === 'football') {
    g += rect(x, y, w, h, '#4c8a46', { sw: 0 });
    for (let i = 1; i < 8; i++) g += line(x + i * w / 8, y, x + i * w / 8 - 4, y + h, { sw: 0.6, stroke: P.white, op: 0.9 });
    g += dots(10, [P.red, P.white], y + h * 0.35, y + h * 0.75) + line(x + w * 0.52, y, x + w * 0.49, y + h, { sw: 0.8, stroke: P.yellow });
  } else if (sport === 'soccer') {
    g += rect(x, y, w, h, '#4f9450', { sw: 0 });
    for (let i = 0; i < 6; i += 2) g += rect(x + i * w / 6, y, w / 6, h, '#5aa058', { sw: 0 });
    g += line(x + w / 2, y, x + w / 2, y + h, { sw: 0.6, stroke: P.white }) + circle(x + w / 2, y + h / 2, h * 0.2, 'none', { sw: 0.6, stroke: P.white }) + dots(8, [P.sky, P.red], y + h * 0.25, y + h * 0.8) + circle(x + w * 0.4, y + h * 0.6, 1, P.white, { sw: 0 });
  } else if (sport === 'hockey') {
    g += rect(x, y, w, h, '#e9eef0', { sw: 0 }) + line(x + w / 2, y, x + w / 2, y + h, { sw: 1.2, stroke: P.red }) + line(x + w * 0.3, y, x + w * 0.3, y + h, { sw: 1, stroke: P.blue }) + line(x + w * 0.7, y, x + w * 0.7, y + h, { sw: 1, stroke: P.blue }) + circle(x + w / 2, y + h / 2, h * 0.16, 'none', { sw: 0.6, stroke: P.blue }) + dots(8, [P.navy, P.red], y + h * 0.3, y + h * 0.85);
  } else if (sport === 'basketball') {
    g += rect(x, y, w, h, '#d6a46a', { sw: 0 }) + shade(x, y, w, h, 'vlines', 0.2) + rect(x + w * 0.72, y + h * 0.3, w * 0.28, h * 0.4, '#3d6aa0', { sw: 0 }) + dots(7, [P.white, P.orange], y + h * 0.35, y + h * 0.8);
  } else {
    g += rect(x, y, w, h, '#6aa25a', { sw: 0 }) + ellipse(x + w / 2, y + h * 0.6, w * 0.14, h * 0.08, '#d9c48a', { sw: 0 }) + dots(5, [P.white, P.white], y + h * 0.3, y + h * 0.8);
  }
  // the score bug
  g += rect(x + 2, y + 2, w * 0.5, 6, '#1f2b44', { sw: 0 }) + text(x + 2 + w * 0.25, y + 6.8, sport === 'cricket' ? '212/4  38.2' : `${r.int(0, 6)} - ${r.int(0, 6)}  ${sport === 'baseball' ? r.pick(['▲7', '▼8', '▲3']) : r.pick(['Q3', '2nd', "71'", 'P2'])}`, { size: 4, fill: P.white });
  s += c.clip(rect(x, y, w, h, '#fff', { sw: 0 }), g) + line(x + 3, y + 3, x + w * 0.25, y + h * 0.4, { sw: 1, stroke: P.white, op: 0.25 });
  return s;
}
// a row of liquor bottles on a shelf line at y
function bottles(r, x0, x1, y, k = 1) {
  let s = '';
  for (let x = x0 + 3; x < x1 - 6 * k; x += r.range(5.5, 8) * k) {
    const h = r.range(14, 22) * k, w = r.range(4, 6) * k, col = r.pick(['#8a5a2a', '#b77a2e', '#d9e4dc', '#3f6a3a', '#c9a04a', '#7a2e2e', '#e6dcc4', '#2f4f5a', '#a8c8b8']);
    s += path(`M${x} ${y}V${y - h * 0.62}Q${x} ${y - h * 0.75} ${x + w * 0.3} ${y - h * 0.8}V${y - h}H${x + w * 0.7}V${y - h * 0.8}Q${x + w} ${y - h * 0.75} ${x + w} ${y - h * 0.62}V${y}Z`, col, { sw: 0.7 });
    if (r.chance(0.6)) s += rect(x + 0.6, y - h * 0.5, w - 1.2, h * 0.22, r.pick([P.cream, P.white, P.yellow, INK]), { sw: 0 });
  }
  return s;
}
// a bar stool with its seat surface at sy and its feet on the floor at fy
const stool = (x, sy, fy, col = P.red, k = 1) => line(x - 9 * k, sy + 3, x - 12 * k, fy, { sw: 1.8 * k }) + line(x + 9 * k, sy + 3, x + 12 * k, fy, { sw: 1.8 * k }) + line(x, sy + 3, x, fy - 2, { sw: 1.6 * k }) + line(x - 11 * k, sy + (fy - sy) * 0.62, x + 11 * k, sy + (fy - sy) * 0.62, { sw: 1.4 * k }) + ellipse(x, sy + 3, 14 * k, 4 * k, mix(col, INK, 0.25)) + ellipse(x, sy, 14 * k, 4 * k, col);
// a side chair seen side-on, seat at sy, feet at fy; dir 1 = back on the left
function chair(x, sy, fy, dir, col = P.woodDark, k = 1) {
  const bx = x - dir * 13 * k;
  return line(bx, sy, bx, fy, { sw: 1.8 * k }) + line(x + dir * 11 * k, sy, x + dir * 11 * k, fy, { sw: 1.8 * k }) + rect(Math.min(bx, x + dir * 13 * k), sy - 3 * k, 26 * k, 5 * k, col, { sw: 1.1 * k, rx: 1.5 }) + rect(bx - 2.5 * k, sy - 34 * k, 5 * k, 34 * k, col, { sw: 1.1 * k, rx: 2 });
}
// a chair seen from the front (seat facing us), seat at sy
const frontChair = (x, sy, fy, col = P.woodDark, k = 1, back = true) => (back ? rect(x - 13 * k, sy - 36 * k, 26 * k, 34 * k, col, { sw: 1.2 * k, rx: 3 * k }) : '') + line(x - 11 * k, sy, x - 12 * k, fy, { sw: 1.8 * k }) + line(x + 11 * k, sy, x + 12 * k, fy, { sw: 1.8 * k }) + rect(x - 14 * k, sy - 3 * k, 28 * k, 6 * k, mix(col, P.white, 0.1), { sw: 1.1 * k, rx: 2 });
// a pendant lamp hanging from the ceiling with a pool of light below
function pendant(c, x, y, col = P.dark, w = 22, cordTop = 0) {
  return line(x, cordTop, x, y - 8, { sw: 1 }) + path(`M${x - w / 2} ${y}Q${x - w / 2} ${y - 10} ${x} ${y - 10}Q${x + w / 2} ${y - 10} ${x + w / 2} ${y}Z`, col, { sw: 1.2 }) + ellipse(x, y, w / 2 - 1, 2.2, P.glow, { sw: 0.8 });
}
// a string of bulbs between two points with a sag
function bulbs(c, x0, y0, x1, y1, sag = 12, n = 10, col = P.glow, br = 2.2) {
  let s = path(`M${x0} ${y0}Q${(x0 + x1) / 2} ${(y0 + y1) / 2 + sag * 2} ${x1} ${y1}`, 'none', { sw: 0.9 });
  for (let i = 1; i < n; i++) {
    const t = i / n, bx = (1 - t) * (1 - t) * x0 + 2 * t * (1 - t) * (x0 + x1) / 2 + t * t * x1, by = (1 - t) * (1 - t) * y0 + 2 * t * (1 - t) * ((y0 + y1) / 2 + sag * 2) + t * t * y1;
    s += circle(bx, by + br + 1, br, col, { sw: 0.7 });
    if (c.dark) pool(c, bx, by + br + 1, br * 2.4, br * 2.4, col, 0.3);
  }
  return s;
}
// a country flag (stripes or simple marks), w wide
function flag(kind, x, y, w = 24) {
  const h = w * 0.62, b = (cols, dir = 'v') => cols.map((col, i) => dir === 'v' ? rect(x + i * w / cols.length, y, w / cols.length, h, col, { sw: 0 }) : rect(x, y + i * h / cols.length, w, h / cols.length, col, { sw: 0 })).join('');
  let s = '';
  if (kind === 'ireland') s = b([P.green, P.white, P.orange]);
  else if (kind === 'italy') s = b([P.green, P.white, P.red]);
  else if (kind === 'poland') s = b([P.white, P.red], 'h');
  else if (kind === 'ukraine') s = b([P.blue, P.yellow], 'h');
  else if (kind === 'colombia' || kind === 'ecuador') s = rect(x, y, w, h / 2, P.yellow, { sw: 0 }) + rect(x, y + h / 2, w, h / 4, P.blue, { sw: 0 }) + rect(x, y + h * 0.75, w, h / 4, P.red, { sw: 0 });
  else if (kind === 'mexico') s = b([P.green, P.white, P.red]) + circle(x + w / 2, y + h / 2, 1.6, P.wood, { sw: 0 });
  else if (kind === 'dr') s = rect(x, y, w, h, P.white, { sw: 0 }) + rect(x, y, w / 2 - 1.5, h / 2 - 1.5, P.navy, { sw: 0 }) + rect(x + w / 2 + 1.5, y, w / 2 - 1.5, h / 2 - 1.5, P.red, { sw: 0 }) + rect(x, y + h / 2 + 1.5, w / 2 - 1.5, h / 2 - 1.5, P.red, { sw: 0 }) + rect(x + w / 2 + 1.5, y + h / 2 + 1.5, w / 2 - 1.5, h / 2 - 1.5, P.navy, { sw: 0 });
  else if (kind === 'pr') { s = rep(5, i => rect(x, y + i * h / 5, w, h / 5, i % 2 ? P.white : P.red, { sw: 0 })) + poly([[x, y], [x + w * 0.42, y + h / 2], [x, y + h]], P.blue, { sw: 0 }) + circle(x + w * 0.13, y + h / 2, 1.3, P.white, { sw: 0 }); }
  else if (kind === 'jamaica') s = rect(x, y, w, h, P.green, { sw: 0 }) + poly([[x, y], [x + w / 2, y + h / 2], [x, y + h]], INK, { sw: 0 }) + poly([[x + w, y], [x + w / 2, y + h / 2], [x + w, y + h]], INK, { sw: 0 }) + line(x, y, x + w, y + h, { sw: 2, stroke: P.yellow }) + line(x + w, y, x, y + h, { sw: 2, stroke: P.yellow });
  else if (kind === 'trinidad') s = rect(x, y, w, h, P.red, { sw: 0 }) + line(x, y, x + w, y + h, { sw: 4, stroke: P.white }) + line(x, y, x + w, y + h, { sw: 2.4, stroke: INK });
  else if (kind === 'guyana') s = rect(x, y, w, h, P.green, { sw: 0 }) + poly([[x, y], [x + w, y + h / 2], [x, y + h]], P.yellow, { sw: 0 }) + poly([[x, y + 2], [x + w * 0.5, y + h / 2], [x, y + h - 2]], P.red, { sw: 0 });
  else if (kind === 'korea') s = rect(x, y, w, h, P.white, { sw: 0 }) + circle(x + w / 2, y + h / 2, h * 0.24, P.red, { sw: 0 }) + path(`M${x + w / 2 - h * 0.24} ${y + h / 2}a${h * 0.12} ${h * 0.12} 0 0 0 ${h * 0.24} 0a${h * 0.12} ${h * 0.12} 0 0 1 ${h * 0.24} 0a${h * 0.24} ${h * 0.24} 0 0 1 ${-h * 0.48} 0z`, P.blue, { sw: 0 });
  else if (kind === 'greece') s = rep(9, i => rect(x, y + i * h / 9, w, h / 9, i % 2 ? P.white : P.blue, { sw: 0 })) + rect(x, y, w * 0.38, h * 5 / 9, P.blue, { sw: 0 }) + rect(x + w * 0.16, y, w * 0.06, h * 5 / 9, P.white, { sw: 0 }) + rect(x, y + h * 2 / 9, w * 0.38, h / 9, P.white, { sw: 0 });
  else if (kind === 'usa') s = rep(7, i => rect(x, y + i * h / 7, w, h / 14, P.red, { sw: 0 })) + rect(x, y, w * 0.4, h * 0.54, P.navy, { sw: 0 });
  else return '';
  return rect(x, y, w, h, P.white, { sw: 0 }) + s + rect(x, y, w, h, 'none', { sw: 0.9 });
}
// a balloon arch over a span; cols cycle
function balloonArch(x0, x1, base, rise, cols, k = 1) {
  let s = '';
  const n = Math.round((x1 - x0) / (7 * k) + rise / (5 * k));
  for (let i = 0; i <= n; i++) {
    const t = i / n, a = Math.PI * t, bx = (x0 + x1) / 2 - Math.cos(a) * (x1 - x0) / 2, by = base - Math.sin(a) * rise;
    [[-3, -2, 5.2], [3, 2, 5.2], [0, 0, 5.8]].forEach(([dx, dy, rr], j) => { s += circle(bx + dx * k, by + dy * k, rr * k, cols[(i * 3 + j) % cols.length], { sw: 0.9 }); });
  }
  return s;
}

// ---- 1. neighbourhood bar -------------------------------------------------------------
// kind: irish dive polish dominican tavern sports — palette and furnishings. Opts: sign, kind, tv (sport),
// tvs (1–3), jukebox (classic digital false), darts, neon [window signs], flag, view, floor, special (chalkboard line)
// wall: a colour that overrides the kind's wall
const BAR = {
  irish: { wall: '#2f4a3a', pan: P.woodDark, bar: mix(P.woodDark, INK, 0.25), top: P.wood, stool: mix(P.green, P.dark, 0.3), floor: 'dark', neon: ['#9be58a', '#ffd38a'], tv: 'soccer', flag: 'ireland', jukebox: 'classic', darts: true, lamps: 'green' },
  dive: { wall: '#4a2326', pan: '#2b1d1e', bar: '#2a2224', top: '#3b3133', stool: P.red, floor: 'tile', neon: ['#ff6a8a', '#8ad8ff'], tv: 'hockey', flag: null, jukebox: 'digital', darts: false, lamps: 'xmas' },
  polish: { wall: '#ede1c6', pan: mix(P.wood, P.red, 0.2), bar: mix(P.wood, P.red, 0.25), top: P.woodDark, stool: P.red, floor: 'tile', neon: ['#ff6a5a', '#fff2a0'], tv: 'soccer', flag: 'poland', jukebox: 'classic', darts: false, lamps: 'globe' },
  dominican: { wall: '#2c3f6e', pan: mix(P.navy, INK, 0.3), bar: '#1f2638', top: P.steel, stool: P.white, floor: 'marble', neon: ['#7ae8ff', '#ff7ad9'], tv: 'baseball', flag: 'dr', jukebox: 'digital', darts: false, lamps: 'led' },
  tavern: { wall: mix(P.wood, P.woodDark, 0.4), pan: P.woodDark, bar: mix(P.woodDark, INK, 0.1), top: mix(P.wood, P.mustard, 0.2), stool: mix(P.green, P.olive, 0.4), floor: 'wood', neon: ['#ffd38a', '#ff8a6a'], tv: 'baseball', flag: null, jukebox: 'classic', darts: true, lamps: 'brass' },
  sports: { wall: mix(P.slate, P.navy, 0.3), pan: P.dark, bar: '#2d2a28', top: P.woodDark, stool: P.navy, floor: 'dark', neon: ['#8ad8ff', '#ffd38a'], tv: 'football', flag: 'usa', jukebox: 'digital', darts: true, lamps: 'brass', tvs: 3 },
};
function bar(c) {
  c.noTint = true;
  const r = c.r, K = BAR[c.opts.kind] || BAR.irish;
  const o = def(c, { kind: 'irish', sign: 'THE CORNER TAP', tv: K.tv, tvs: K.tvs || 1, jukebox: K.jukebox, darts: K.darts, neon: () => r.pick([['COLD BEER', 'OPEN'], ['COCKTAILS', 'OPEN']]), flag: K.flag, view: 'avenue', floor: K.floor, special: 'HAPPY HOUR 4–7', stools: 4 });
  const FY = 214, CT = 170, CB = 234, X0 = 76, X1 = 338;
  let back = rect(0, 0, 400, FY, c.opts.wall || K.wall, { sw: 0 }) + shade(0, 0, 400, FY, c.opts.kind === 'tavern' ? 'vlines' : 'hatch', 0.12);
  back += rect(0, 150, 400, FY - 150, K.pan, { sw: 1.2 }) + rep(8, i => rect(6 + i * 50, 158, 40, 48, 'none', { sw: 0.9, op: 0.6 }));
  back += rect(0, 0, 400, 16, mix(K.wall, INK, 0.45), { sw: 0 }) + shade(0, 0, 400, 16, 'tile', 0.5) + line(0, 16, 400, 16, { sw: 1.4 }) + rect(0, 16, 400, 4, K.pan, { sw: 1 });
  back += floor(FY, o.floor);
  // the front window on the left with its neon
  const wy = o.tvs >= 3 ? 64 : 40;
  back += rect(2, wy - 4, 70, 120 - (wy - 40) + 8, K.pan, { sw: 1.4 }) + windowOn(c, 6, wy, 62, 116 - (wy - 40), o.view, { mull: [0.5] });
  const nn = [].concat(o.neon || []);
  if (nn[0]) back += neon(c, 37, wy + 38, nn[0], K.neon[0], fit(nn[0], 56, 11), { font: "'Patrick Hand SC',sans-serif" });
  if (nn[1]) back += neon(c, 37, wy + 62, nn[1], K.neon[1], fit(nn[1], 50, 12));
  if (o.flag) back += flag(o.flag, 25, wy + 82 - (wy - 40) * 0.2, 24);
  // the back bar: the name over the mirror, two shelves of bottles, the cabinet and the register
  back += rect(X0 + 6, 24, X1 - X0 - 12, 18, mix(K.pan, INK, 0.2), { sw: 1.4 }) + text((X0 + X1) / 2, 37.5, o.sign, { size: fit(o.sign, X1 - X0 - 30, 12), fill: c.opts.kind === 'dive' ? '#ff9ab0' : P.cream, ls: 1, font: "'Abril Fatface',Georgia,serif" });
  back += rect(X0 + 6, 42, X1 - X0 - 12, 94, '#c9d6d6', { sw: 1.4 }) + shade(X0 + 6, 42, X1 - X0 - 12, 94, 'hatch', 0.08);
  back += line(X0 + 20, 50, X0 + 60, 120, { sw: 2, stroke: P.white, op: 0.4 }) + line(X1 - 70, 48, X1 - 34, 112, { sw: 1.4, stroke: P.white, op: 0.35 });
  for (const sy of [86, 132]) back += bottles(r, X0 + 8, X1 - 8, sy) + rect(X0 + 6, sy, X1 - X0 - 12, 4, mix(K.pan, P.white, 0.15), { sw: 1 });
  back += rect(X0 + 2, 136, X1 - X0 - 4, 8, K.top, { sw: 1.2 }) + rect(X0 + 4, 144, X1 - X0 - 8, CT - 144, mix(K.bar, P.steel, 0.25), { sw: 1.2 });
  for (let i = 0; i < 4; i++) back += rect(X0 + 10 + i * 62, 148, 54, 20, '#9fb4b8', { sw: 0.9 }) + rect(X0 + 50 + i * 62, 155, 2, 8, P.steel, { sw: 0.5 });
  back += rect(X1 - 62, 120, 30, 16, P.cream, { sw: 1, rx: 1.5 }) + rect(X1 - 58, 110, 22, 11, P.dark, { sw: 1 }) + rect(X1 - 56, 112, 18, 6, '#9fd5b0', { sw: 0.4 });
  // the TV high on the right, more for a sports bar
  back += tvGame(c, 340, 28, 52, 32, o.tv) + line(366, 20, 366, 25, { sw: 2 });
  if (o.tvs >= 2) back += tvGame(c, 8, 22, 56, 34, r.pick(['basketball', 'hockey', 'baseball'])) + line(36, 20, 36, 19, { sw: 2 });
  if (o.tvs >= 3) back += tvGame(c, 180, 46, 44, 28, r.pick(['soccer', 'baseball', 'basketball']));
  // lamps over the bar
  if (K.lamps === 'xmas') back += bulbs(c, X0 + 8, 44, X1 - 8, 44, 3, 16, '#ff8ab0', 1.6) + bulbs(c, X0 + 8, 44, X1 - 8, 44, 5, 13, '#9ad8ff', 1.6);
  else if (K.lamps === 'led') { back += rect(X0 + 6, 42, X1 - X0 - 12, 2, '#7ae8ff', { sw: 0 }); c.glow(rect(X0 + 6, 40, X1 - X0 - 12, 8, '#7ae8ff', { sw: 0, op: 0.35 })); }
  else for (const lx of [X0 + 50, (X0 + X1) / 2, X1 - 50]) back += K.lamps === 'globe' ? line(lx, 20, lx, 52, { sw: 1 }) + circle(lx, 58, 7, P.cream, { sw: 1.1 }) + circle(lx - 2, 56, 2, P.white, { sw: 0 }) : pendant(c, lx, 56, K.lamps === 'green' ? mix(P.green, INK, 0.2) : P.mustard, 20, 20);
  // the jukebox and the darts on the right wall
  if (o.jukebox === 'classic') {
    back += path('M346 214V150Q346 124 369 124Q392 124 392 150V214Z', mix(P.wood, P.red, 0.3), { sw: 1.4 }) + path('M351 196V152Q351 131 369 131Q387 131 387 152V196Z', P.cream, { sw: 1 });
    back += rep(5, i => line(352, 140 + i * 11, 386, 140 + i * 11, { sw: 2.4, stroke: [P.red, P.yellow, P.green, P.orange, P.blue][i], op: 0.85 })) + rect(355, 170, 28, 16, P.dark, { sw: 0.8 }) + rep(6, i => rect(357 + (i % 3) * 9, 172 + (i >> 1 & 1) * 7 + (i > 2 ? 0 : 0), 7, 5, P.white, { sw: 0.4 }));
  } else if (o.jukebox === 'digital') {
    back += rect(350, 112, 40, 70, P.dark, { sw: 1.4, rx: 3 }) + rect(354, 116, 32, 44, '#2b3e6a', { sw: 0.8 }) + rep(4, i => rect(357 + (i % 2) * 14, 119 + (i >> 1) * 20, 12, 17, [P.red, P.teal, P.mustard, P.plum][i], { sw: 0.4 })) + rect(358, 166, 24, 8, P.steel, { sw: 0.6 }) + text(370, 108, 'MUSIC', { size: 6, fill: '#9ad8ff' });
  }
  if (o.darts) back += circle(370, o.jukebox === 'classic' ? 96 : 92, 12, INK, { sw: 1 }) + circle(370, o.jukebox === 'classic' ? 96 : 92, 9, P.cream, { sw: 0.6 }) + rep(10, i => line(370, o.jukebox === 'classic' ? 96 : 92, 370 + Math.cos(i * 0.628) * 9, (o.jukebox === 'classic' ? 96 : 92) + Math.sin(i * 0.628) * 9, { sw: 0.5 })) + circle(370, o.jukebox === 'classic' ? 96 : 92, 2, P.red, { sw: 0.4 });
  // the sandwich board on the floor under the window
  if (o.special) back += poly([[14, 216], [22, 176], [52, 176], [60, 216]], P.woodDark, { sw: 1.2 }) + rect(21, 180, 32, 30, '#2e3b34', { sw: 1 }) + text(37, 189, 'TONIGHT', { size: 5, fill: P.yellow }) + rep(2, i => text(37, 198 + i * 7, String(o.special).split('·')[i] || '', { size: fit(String(o.special).split('·')[i] || 'x', 30, 5.5), fill: P.white }));
  // the bar itself: taps, glasses, tip jar, the front with its brass rail
  back += rect(X0 - 4, CT, X1 - X0 + 8, 7, K.top, { sw: 1.4, rx: 1.5 }) + rect(X0, CT + 7, X1 - X0, CB - CT - 7, K.bar, { sw: 1.5 });
  back += rep(5, i => rect(X0 + 8 + i * 52, CT + 14, 44, CB - CT - 30, 'none', { sw: 0.9, op: 0.6 }));
  back += line(X0 - 2, CB - 10, X1 + 2, CB - 10, { sw: 3, stroke: P.mustard }) + line(X0 - 2, CB - 10, X1 + 2, CB - 10, { sw: 0.6 });
  back += rect(X0 + 30, CT - 4, 46, 4, P.steel, { sw: 0.9 }) + rep(5, i => rect(X0 + 33 + i * 9, CT - 22, 3, 18, P.steel, { sw: 0.6 }) + rect(X0 + 32 + i * 9, CT - 34, 5, 13, r.pick([P.red, P.green, P.cream, INK, P.mustard, P.orange]), { sw: 0.7, rx: 1.5 }));
  back += rect(X1 - 40, CT - 12, 10, 12, '#e8f0ee', { sw: 0.8, op: 0.9 }) + rect(X1 - 39, CT - 7, 8, 6, '#7fa86a', { sw: 0 }) + text(X1 - 35, CT - 14, 'TIPS', { size: 4 });
  for (const gx of r.chance(0.5) ? [X0 + 104, X1 - 70] : [X0 + 120]) back += rect(gx, CT - 11, 6, 11, '#e9b54a', { sw: 0.8 }) + rect(gx, CT - 11, 6, 3, P.white, { sw: 0 });
  // the stools in front of the bar
  const SX = [104, 164, 236, 296].slice(0, Math.max(2, Math.min(4, o.stools)));
  for (const sx of SX) back += stool(sx, 212, 270, K.stool, 1.05);
  return {
    back, front: '',
    slots: {
      left: { x: 112, y: 280, s: 1.85 }, center: { x: 200, y: 284, s: 1.9 }, right: { x: 290, y: 280, s: 1.85 },
      'back-left': { x: 40, y: 244, s: 1.5 }, 'back-center': { x: 200, y: 248, s: 1.48 }, 'back-right': { x: 360, y: 246, s: 1.5 },
      'behind-bar': { x: 200, y: 222, s: 1.45, cut: CT + 1, face: 0 }, 'behind-bar-taps': { x: 132, y: 222, s: 1.45, cut: CT + 1, face: 1 },
      ...Object.fromEntries(SX.map((x, i) => ['stool-' + (i + 1), { x: x + (x < 200 ? -4 : 4), y: 212 + 32 * 1.7, s: 1.7, seat: true, face: x < 200 ? 1 : -1 }])),
      ...(o.jukebox ? { 'at-jukebox': { x: 362, y: 252, s: 1.55, face: 2 } } : {}),
      'at-window': { x: 40, y: 250, s: 1.55, face: -1 },
    },
    crowd: [{ x: 120, y: 222, s: 1.45, cut: CT + 1 }, { x: 22, y: 236, s: 1.4 }, { x: 376, y: 238, s: 1.42 }, { x: 60, y: 246, s: 1.5 }, { x: 334, y: 248, s: 1.52 }, { x: SX[0] - 4, y: 266, s: 1.7, seat: true }, { x: SX[SX.length - 1] + 4, y: 266, s: 1.7, seat: true }, { x: 30, y: 288, s: 1.95 }, { x: 376, y: 292, s: 2 }].filter(p => !p.cut),
  };
}

// ---- 2. dance club or party floor ----------------------------------------------------
// kind: warehouse lounge latin disco soundsystem desi. Opts: sign (the night's banner), booth (DJ booth text),
// kind, floor (concrete led wood tile), ball (mirror ball), beams (light colours), flags, bar (left bar), windows
const CLUB = {
  warehouse: { wall: '#4a2a24', pat: 'brick', floor: 'concrete', beams: ['#ff5ab4', '#5ad2ff'], ball: false, windows: true, booth: P.wood, bar: true },
  lounge: { wall: '#3a1f36', pat: 'vlines', floor: 'wood', beams: ['#ffcf6a', '#ff7aa8'], ball: true, windows: false, booth: '#1f1a20', bar: false, banquette: true },
  latin: { wall: '#1f3f44', pat: 'hatch', floor: 'tile', beams: ['#ff5a5a', '#ffd34a', '#4ad8a0'], ball: true, windows: false, booth: P.red, bar: true, palm: true },
  disco: { wall: '#1d1a2e', pat: 'cross', floor: 'led', beams: ['#ff6ad5', '#6af0ff', '#fff36a'], ball: true, windows: false, booth: '#d6d0e8', bar: false },
  soundsystem: { wall: '#202322', pat: 'hatch', floor: 'concrete', beams: ['#5aff8a', '#ffd34a', '#ff5a5a'], ball: false, windows: false, booth: '#2a2a2a', bar: false, stacks: true },
  desi: { wall: '#4a1a3e', pat: 'dots', floor: 'wood', beams: ['#ffb34a', '#ff5ab4', '#6ae0ff'], ball: true, windows: false, booth: P.mustard, bar: false, garlands: true },
};
function club(c) {
  c.noTint = true;
  const r = c.r, K = CLUB[c.opts.kind] || CLUB.warehouse;
  const o = def(c, { kind: 'warehouse', sign: 'SATURDAY NIGHT', booth: 'DJ', floor: K.floor, ball: K.ball, beams: K.beams, flags: [], bar: K.bar, windows: K.windows, wall: K.wall, stacks: !!K.stacks, garlands: !!K.garlands, banquette: !!K.banquette, palm: !!K.palm });
  const FY = 196, BT = 168, BX0 = 242, BX1 = 334;
  let back = rect(0, 0, 400, FY, o.wall, { sw: 0 }) + shade(0, 0, 400, FY, K.pat, 0.35);
  // industrial windows: daylight at a day party, the street lights at night
  if (o.windows) for (const wx of [18, 132]) back += rect(wx - 4, 30, 96, 66, mix(o.wall, INK, 0.3), { sw: 1.2 }) + windowOn(c, wx, 34, 88, 58, 'towers', { mull: [0.25, 0.5, 0.75], tran: [0.33, 0.66], sw: 2 });
  // the ceiling truss and the cans
  back += rect(0, 0, 400, 12, '#141214', { sw: 0 }) + line(0, 14, 400, 14, { sw: 3, stroke: P.steel }) + line(0, 22, 400, 22, { sw: 3, stroke: P.steel }) + rep(20, i => line(i * 20, 14, i * 20 + 10, 22, { sw: 1.2, stroke: P.steel }));
  const cans = [40, 120, 280, 360];
  // light beams fall behind the people, then their spots on the floor
  cans.forEach((cx, i) => {
    const col = o.beams[i % o.beams.length], tx = cx + (i % 2 ? -1 : 1) * r.range(40, 90), ty = r.range(240, 290);
    back += poly([[cx - 3, 28], [cx + 3, 28], [tx + 26, ty], [tx - 26, ty]], col, { sw: 0, op: 0.26 }) + rect(cx - 6, 22, 12, 8, '#222', { sw: 1, rx: 2 });
  });
  // the mirror ball and its sparkles on the walls
  if (o.ball) {
    back += line(200, 12, 200, 34, { sw: 1 }) + circle(200, 46, 13, '#c9ccd6', { sw: 1.3 }) + `<g clip-path="none">${shade(187, 33, 26, 26, 'checker', 0.6)}</g>`.replace('<g clip-path="none">', '<g>') + circle(195, 41, 3, P.white, { sw: 0 });
    back += rep(26, () => { const sx = r.range(4, 396), sy = r.range(30, FY - 6); return circle(sx, sy, r.range(0.8, 1.8), r.pick([P.white, ...o.beams]), { sw: 0 }); });
  }
  if (o.garlands) for (let i = 0; i < 5; i++) back += path(`M${i * 84} 24Q${i * 84 + 42} 52 ${i * 84 + 84} 24`, 'none', { sw: 4, stroke: '#f0a020', dash: '2 2' });
  // the night's banner over the booth
  back += rect(BX0 - 14, 36, BX1 - BX0 + 28, 26, mix(o.wall, INK, 0.5), { sw: 1.2 }) + neon(c, (BX0 + BX1) / 2, 55, o.sign, o.beams[0], fit(o.sign, BX1 - BX0 + 16, 13), { glow: true });
  const fl = o.flags || [];
  fl.forEach((f, i) => { back += flag(f, BX0 - 16 - (fl.length - i) * 28, 74, 24); });
  // speakers: a pair by the booth, or a whole sound-system wall
  const cab = (x, y, w, h) => rect(x, y, w, h, '#1c1c1c', { sw: 1.3 }) + circle(x + w / 2, y + h * 0.62, Math.min(w, h) * 0.3, '#3a3a3a', { sw: 1 }) + circle(x + w / 2, y + h * 0.62, Math.min(w, h) * 0.1, '#555', { sw: 0.8 }) + circle(x + w / 2, y + h * 0.22, Math.min(w, h) * 0.12, '#3a3a3a', { sw: 0.8 });
  if (o.stacks) { for (const sx of [0, 344]) for (let j = 0; j < 3; j++) for (let i = 0; i < 2; i++) back += cab(sx + i * 28, 112 + j * 28, 28, 28); }
  else back += cab(BX1 + 10, 120, 44, 76) + cab(BX0 - 38, 140, 30, 56);
  // a bar along the left wall
  if (o.bar) {
    back += rect(0, 104, 96, 4, P.steel, { sw: 1 }) + bottles(r, 0, 94, 104, 0.9) + rect(0, 74, 96, 30, mix(o.wall, INK, 0.25), { sw: 1 }) + text(48, 94, 'BAR', { size: 14, fill: o.beams[1] || P.white, font: "'Abril Fatface',Georgia,serif" });
    back += rect(-4, 150, 104, 6, '#2d2a2a', { sw: 1.2 }) + rect(0, 156, 96, FY - 156 + 14, '#1e1b1c', { sw: 1.3 }) + line(0, 162, 96, 162, { sw: 2, stroke: o.beams[1] || P.white, op: 0.8 });
  }
  // a velvet banquette with little cocktail tables along the left wall
  if (o.banquette) {
    back += rect(0, 112, 118, 58, mix(o.beams[1], '#3a1f36', 0.55), { sw: 1.4, rx: 6 }) + rep(5, i => rep(2, j => circle(12 + i * 24, 128 + j * 20, 1.5, INK, { sw: 0 }))) + rect(0, 166, 122, 14, mix(o.beams[1], '#3a1f36', 0.4), { sw: 1.3, rx: 4 }) + rect(0, 180, 118, 16, '#1a1218', { sw: 1 });
    for (const tx of [30, 92]) back += ellipse(tx, 196, 15, 4, '#d9b46a', { sw: 1.1 }) + line(tx, 199, tx, 222, { sw: 2 }) + ellipse(tx, 223, 9, 2.5, '#222', { sw: 0.9 }) + rect(tx - 7, 186, 3, 9, '#e8f0ee', { sw: 0.6 }) + rect(tx + 3, 184, 4, 11, '#5a2a3a', { sw: 0.6 });
  }
  if (o.palm) {
    const px = 60, py = 150, pc = '#4ad8a0';
    let palm = path(`M${px} ${py}Q${px + 6} ${py - 40} ${px + 2} ${py - 76}`, 'none', { sw: 3, stroke: '#ffb34a' });
    for (const [dx, dy] of [[-34, -6], [-26, 14], [30, -8], [26, 14], [4, -26]]) palm += path(`M${px + 2} ${py - 76}q${dx / 2} ${dy / 2 - 14} ${dx} ${dy}`, 'none', { sw: 3, stroke: pc });
    back += `<g stroke-linecap="round">${palm}</g>`;
    if (c.dark) c.glow(`<g opacity="0.5">${palm}</g>`);
  }
  // the floor
  const F = o.floor;
  if (F === 'led') {
    back += rect(0, FY, 400, 104, '#141018', { sw: 0 });
    for (let j = 0; j < 5; j++) { const y0 = FY + j * j * 3.4 + j * 10, y1 = FY + (j + 1) * (j + 1) * 3.4 + (j + 1) * 10, n = 10; for (let i = 0; i < n; i++) back += rect(i * 40 + 2, y0 + 1.5, 36, y1 - y0 - 3, r.pick([...o.beams, '#2a2433', '#2a2433', '#2a2433']), { sw: 0.8, op: 0.75 }); }
  } else back += floor(FY, F === 'concrete' ? 'concrete' : F === 'tile' ? 'tile' : 'dark', F === 'concrete' ? '#4a4846' : F === 'tile' ? '#3c4a4c' : null);
  if (F !== 'led') cans.forEach((cx, i) => { back += ellipse(cx + (i % 2 ? -1 : 1) * 64, 262, 40, 10, o.beams[i % o.beams.length], { sw: 0, op: 0.22 }); });
  // the booth: decks, laptop, a little lamp; its front with the DJ's name
  back += rect(BX0, BT, BX1 - BX0, 4, '#222', { sw: 1 }) + rect(BX0 + 6, BT - 5, 24, 5, '#333', { sw: 0.8 }) + circle(BX0 + 18, BT - 5, 8, '#1a1a1a', { sw: 0.8 }) + rect(BX1 - 30, BT - 5, 24, 5, '#333', { sw: 0.8 }) + circle(BX1 - 18, BT - 5, 8, '#1a1a1a', { sw: 0.8 });
  back += rect(BX0 + 34, BT - 3, 24, 3, P.steel, { sw: 0.6 }) + poly([[BX0 + 36, BT - 3], [BX0 + 56, BT - 3], [BX0 + 52, BT - 18], [BX0 + 40, BT - 18]], '#c9ccd2', { sw: 0.8 });
  const front = rect(BX0 - 2, BT + 4, BX1 - BX0 + 4, FY + 10 - BT, mix(K.booth, INK, 0.1), { sw: 1.4 }) + text((BX0 + BX1) / 2, BT + 24, o.booth, { size: fit(o.booth, BX1 - BX0 - 10, 12), fill: o.kind === 'disco' ? '#5a3a8a' : P.white, ls: 1, font: "'Abril Fatface',Georgia,serif" }) + line(BX0, BT + 32, BX1, BT + 32, { sw: 2, stroke: o.beams[0], op: 0.8 });
  back += front;
  return {
    back, front: '',
    slots: {
      left: { x: 110, y: 274, s: 1.85 }, center: { x: 200, y: 280, s: 1.9 }, right: { x: 290, y: 274, s: 1.85 },
      'back-left': { x: 118, y: 222, s: 1.4 }, 'back-center': { x: 196, y: 226, s: 1.42 }, 'back-right': { x: 372, y: 226, s: 1.42 },
      'dj-booth': { x: (BX0 + BX1) / 2, y: 208, s: 1.32, cut: BT + 4, face: 0 },
      ...(o.bar ? { 'at-bar': { x: 52, y: 232, s: 1.5, face: -1 } } : {}),
      ...(o.banquette ? { banquette: { x: 62, y: 166 + 32 * 1.45, s: 1.45, seat: true, face: 1 } } : {}),
      'on-floor': { x: 160, y: 250, s: 1.62 }, 'on-floor-2': { x: 244, y: 252, s: 1.64 },
    },
    crowd: [{ x: 150, y: 214, s: 1.32 }, { x: 70, y: 220, s: 1.36 }, { x: 228, y: 216, s: 1.34 }, { x: 380, y: 224, s: 1.4 }, { x: 30, y: 236, s: 1.5 }, { x: 330, y: 240, s: 1.55 }, { x: 120, y: 246, s: 1.6 }, { x: 274, y: 246, s: 1.6 }, { x: 22, y: 286, s: 1.95 }, { x: 378, y: 290, s: 1.98 }],
  };
}

// ---- 3. small music venue, jazz club, open mic -------------------------------------------
// kind: jazz basement rock folk latin. Opts: sign (over the stage), kind, curtain, tables, piano, drums, bass,
// congas, amps, photos, window (a street window on the left), wall, floor
const STAGE = {
  jazz: { wall: '#4a1e22', back: 'curtain', curtain: '#8a1f2a', floor: 'carpet', stage: P.woodDark, cloth: '#8a1f2a', piano: true, drums: true, bass: true, photos: true },
  basement: { wall: mix(P.brick, P.dark, 0.35), back: 'brick', curtain: null, floor: 'dark', stage: '#2a2422', cloth: '#26303a', piano: true, drums: true, bass: true, photos: true, low: true },
  rock: { wall: '#1c1b1d', back: 'black', curtain: null, floor: 'dark', stage: '#222222', cloth: null, tables: false, drums: true, amps: true },
  folk: { wall: mix(P.wood, P.sand, 0.35), back: 'wood', curtain: null, floor: 'oak', stage: P.wood, cloth: null, window: true, acoustic: true },
  latin: { wall: '#244a5a', back: 'curtain', curtain: '#c8a23a', floor: 'tile', stage: P.woodDark, cloth: '#c84a2a', piano: true, congas: true, photos: true },
};
function musicRoom(c) {
  c.noTint = true;
  const r = c.r, K = STAGE[c.opts.kind] || STAGE.jazz;
  const o = def(c, { kind: 'jazz', sign: 'LIVE MUSIC TONIGHT', wall: K.wall, curtain: K.curtain, tables: K.tables !== false, piano: !!K.piano, drums: !!K.drums, bass: !!K.bass, congas: !!K.congas, amps: !!K.amps, acoustic: !!K.acoustic, photos: !!K.photos, window: !!K.window, floor: K.floor, cloth: K.cloth || '#3a3a3a' });
  const ST = 176, SF = 196, FY = SF;
  let back = rect(0, 0, 400, FY, o.wall, { sw: 0 });
  if (K.low) back += rect(0, 0, 400, 26, mix(P.brick, P.dark, 0.5), { sw: 0 }) + shade(0, 0, 400, 26, 'brick', 0.4) + line(0, 26, 400, 26, { sw: 1.4 }) + rep(4, i => rect(i * 110 + 20, 26, 8, 12, P.dark, { sw: 1 }));
  // the stage wall: curtain, brick, black, or boards
  const SX0 = 40, SX1 = 360, top = K.low ? 38 : 26;
  if (K.back === 'curtain') {
    back += rect(SX0, top, SX1 - SX0, ST - top, o.curtain, { sw: 1.4 });
    for (let x = SX0 + 10; x < SX1; x += 16) back += path(`M${x} ${top}Q${x + 4} ${(top + ST) / 2} ${x - 1} ${ST}`, 'none', { sw: 1, stroke: mix(o.curtain, INK, 0.45) });
    back += path(`M${SX0} ${top}H${SX1}V${top + 16}Q${(SX0 + SX1) / 2} ${top + 30} ${SX0} ${top + 16}Z`, mix(o.curtain, INK, 0.2), { sw: 1.2 }) + rep(12, i => circle(SX0 + 13 + i * 26.5, top + 18 + Math.sin(i / 11 * Math.PI) * 9, 2, P.mustard, { sw: 0.5 }));
  } else if (K.back === 'brick') back += rect(SX0, top, SX1 - SX0, ST - top, mix(P.brick, P.rust, 0.3), { sw: 1.4 }) + shade(SX0, top, SX1 - SX0, ST - top, 'brick', 0.6);
  else if (K.back === 'black') {
    back += rect(SX0, top, SX1 - SX0, ST - top, '#121112', { sw: 1.4 });
    back += rep(24, () => { const x = r.range(0, 390), y = r.range(30, 180); return rect(x, y, r.range(8, 16), r.range(5, 9), r.pick([P.yellow, P.white, P.red, P.sky, P.pink, P.green]), { sw: 0.5, tf: `rotate(${r.range(-20, 20).toFixed(0)} ${x} ${y})` }); });
    back += rect(SX0, top, SX1 - SX0, ST - top, '#121112', { sw: 1.4 });
  } else back += rect(SX0, top, SX1 - SX0, ST - top, mix(P.wood, P.woodDark, 0.4), { sw: 1.4 }) + shade(SX0, top, SX1 - SX0, ST - top, 'vlines', 0.4);
  // the name over the stage
  const signY = K.back === 'curtain' ? top + 46 : top + 22;
  if (K.back === 'black') back += neon(c, 200, signY + 6, o.sign, '#ff5a8a', fit(o.sign, 230, 16), { glow: true });
  else if (K.back === 'brick') back += neon(c, 200, signY + 6, o.sign, '#6ad2ff', fit(o.sign, 200, 16), { glow: true });
  else back += board(200 - Math.min(130, String(o.sign).length * 5.4 + 14), signY - 10, Math.min(260, String(o.sign).length * 10.8 + 28), 18, o.sign, K.back === 'wood' ? P.cream : '#1a1414', K.back === 'wood' ? P.woodDark : P.mustard, { font: "'Abril Fatface',Georgia,serif" });
  if (o.kind === 'folk') back += bulbs(c, SX0, top + 4, SX1, top + 4, 8, 18, P.glow);
  // side walls: framed photographs of players, or the street window
  if (o.photos) for (const [x, y] of [[6, 44], [6, 96], [366, 44], [366, 96]]) back += rect(x, y, 28, 36, P.dark, { sw: 1 }) + rect(x + 3, y + 3, 22, 30, mix(P.cream, P.gray, 0.4), { sw: 0.6 }) + circle(x + 14, y + 14, 5, P.gray, { sw: 0.6 }) + path(`M${x + 6} ${y + 33}q8 -14 16 0`, P.gray, { sw: 0.6 });
  if (o.window) back += windowOn(c, 0, 52, 36, 90, 'brownstone', { tran: [0.5] }) + rect(364, 60, 34, 46, '#2e3b34', { sw: 1.2 }) + text(381, 72, 'OPEN MIC', { size: 5, fill: P.yellow }) + rep(4, i => line(368, 80 + i * 6, 394 - r.range(0, 10), 80 + i * 6, { sw: 0.7, stroke: P.white }));
  // stage lights on a pipe, a warm wash on the boards
  back += line(SX0, 30, SX1, 30, { sw: 2.4, stroke: P.dark });
  for (const lx of [90, 160, 240, 310]) back += rect(lx - 6, 30, 12, 10, '#222', { sw: 1, rx: 2 }) + poly([[lx - 4, 40], [lx + 4, 40], [lx + 34, ST], [lx - 34, ST]], o.kind === 'rock' ? r.pick(['#ff5a8a', '#6ad2ff']) : P.glow, { sw: 0, op: 0.12 });
  // the stage deck and its front
  back += rect(SX0 - 6, ST - 2, SX1 - SX0 + 12, 4, mix(K.stage, P.white, 0.15), { sw: 1.2 }) + rect(SX0 - 6, ST + 2, SX1 - SX0 + 12, SF - ST - 2, mix(K.stage, INK, 0.25), { sw: 1.3 }) + shade(SX0 - 6, ST + 2, SX1 - SX0 + 12, SF - ST - 2, 'vlines', 0.3);
  // instruments
  if (o.piano) {
    back += rect(48, 100, 70, 76, '#1c1818', { sw: 1.4, rx: 2 }) + rect(44, 96, 78, 6, '#2a2424', { sw: 1.2 }) + rect(48, 136, 70, 8, P.white, { sw: 0.8 }) + rep(14, i => rect(49 + i * 5, 136, 2.4, 5, INK, { sw: 0 })) + rect(52, 112, 22, 4, P.wood, { sw: 0.6 }) + rect(56, 176 - 14, 26, 4, '#2a2424', { sw: 0.8 });
    back += rect(70, 108, 12, 8, P.cream, { sw: 0.5 });
  }
  if (o.drums) back += has('drum-kit') ? prop('drum-kit', 300, ST, 1.3) : rect(270, 140, 60, 36, P.red, { sw: 1 });
  if (o.bass) back += path('M346 176c-12 0 -14 -12 -8 -20c4 -6 -2 -10 2 -16c3 -5 12 -5 15 0c4 6 -2 10 2 16c6 8 4 20 -8 20z', P.woodDark, { sw: 1.2 }) + line(349, 140, 351, 70, { sw: 2.2 }) + rect(348, 64, 5, 8, P.dark, { sw: 0.6 }) + line(346, 150, 351, 150, { sw: 0.8 });
  if (o.congas) for (const [cx, ch] of [[300, 46], [322, 40], [278, 36]]) back += path(`M${cx - 9} ${ST}l-2 ${-ch * 0.6}q1 ${-ch * 0.3} 3 ${-ch * 0.4}h16q2 ${ch * 0.1} 3 ${ch * 0.4}l-2 ${ch * 0.6}z`, P.wood, { sw: 1.1 }) + ellipse(cx, ST - ch, 8, 2.4, P.cream, { sw: 0.9 }) + rep(3, i => line(cx - 10, ST - ch * (0.2 + i * 0.3), cx + 10, ST - ch * (0.2 + i * 0.3), { sw: 0.8, stroke: P.steel }));
  if (o.amps) back += (has('guitar-amp') ? prop('guitar-amp', 90, ST, 1.4) + prop('guitar-amp', 128, ST, 1.2) : rect(70, 130, 40, 46, '#222', { sw: 1 })) + (has('electric-guitar') ? '' : '');
  if (o.acoustic) back += (has('step-stool') ? '' : '') + stool(200, 150, ST, P.woodDark, 0.9) + (has('acoustic-guitar') ? prop('acoustic-guitar', 236, ST, 1.1) : '');
  if (o.kind !== 'folk' && has('mic-stand')) back += prop('mic-stand', o.kind === 'rock' ? 200 : 228, ST, 1.25);
  // the room floor
  back += floor(FY, o.floor);
  // café tables with a candle, two chairs each
  const seats = {};
  if (o.tables) for (const [tx, side] of [[78, 'l'], [322, 'r']]) {
    const ty = 194;
    back += chair(tx - 30, 226, 268, 1, P.woodDark, 1.05) + chair(tx + 30, 226, 268, -1, P.woodDark, 1.05);
    back += line(tx, ty + 3, tx, 266, { sw: 2.4 }) + ellipse(tx, 268, 14, 3.4, '#222', { sw: 1 }) + ellipse(tx, ty, 26, 6, o.cloth, { sw: 1.3 }) + path(`M${tx - 26} ${ty}v8q26 8 52 0v-8`, o.cloth, { sw: 1.2 });
    back += rect(tx - 3, ty - 9, 6, 8, '#c85a3a', { sw: 0.7, op: 0.85 }) + ellipse(tx, ty - 10, 1.2, 2.2, P.yellow, { sw: 0 }) + rect(tx + 8, ty - 9, 5, 8, '#e8f0ee', { sw: 0.6 }) + rect(tx - 16, ty - 11, 4, 10, '#8a2a2a', { sw: 0.6 });
    seats['table-' + side + '1'] = { x: tx - 30, y: 226 + 32 * 1.42, s: 1.42, seat: true, face: 1 };
    seats['table-' + side + '2'] = { x: tx + 30, y: 226 + 32 * 1.42, s: 1.42, seat: true, face: -1 };
  }
  return {
    back, front: '',
    slots: {
      left: { x: 118, y: 278, s: 1.85 }, center: { x: 200, y: 282, s: 1.9 }, right: { x: 282, y: 278, s: 1.85 },
      'back-left': { x: 150, y: 224, s: 1.45 }, 'back-center': { x: 200, y: 226, s: 1.45 }, 'back-right': { x: 250, y: 224, s: 1.45 },
      'stage-left': { x: 120, y: ST, s: 1.32, face: 0 }, 'stage-center': { x: 204, y: ST + 1, s: 1.35, face: 0 }, 'stage-right': { x: 282, y: ST, s: 1.32, face: 0 },
      ...(o.piano ? { 'at-piano': { x: 80, y: 168 + 32 * 1.2, s: 1.2, seat: true, face: 2 } } : {}),
      ...seats,
    },
    crowd: o.tables
      ? [{ x: 22, y: 210, s: 1.3 }, { x: 378, y: 212, s: 1.3 }, { x: 140, y: 214, s: 1.34 }, { x: 262, y: 214, s: 1.34 }, { x: 48, y: 226 + 32 * 1.42, s: 1.42, seat: true }, { x: 352, y: 226 + 32 * 1.42, s: 1.42, seat: true }, { x: 170, y: 236, s: 1.5 }, { x: 232, y: 238, s: 1.52 }, { x: 22, y: 290, s: 1.95 }, { x: 380, y: 292, s: 1.98 }]
      : [{ x: 60, y: 210, s: 1.3 }, { x: 340, y: 212, s: 1.3 }, { x: 140, y: 216, s: 1.35 }, { x: 260, y: 216, s: 1.35 }, { x: 30, y: 232, s: 1.5 }, { x: 370, y: 234, s: 1.5 }, { x: 96, y: 244, s: 1.6 }, { x: 306, y: 246, s: 1.62 }, { x: 22, y: 290, s: 1.95 }, { x: 380, y: 292, s: 1.98 }],
  };
}

// ---- 4. movie theater, seen from the screen ---------------------------------------------
// We look up the raked rows at the audience, lit by the screen; the projector beam comes at us from the
// booth window. Painted audience fills the far rows (more with crowd); cast seats are in the near rows and
// are cut by the seat backs in front of them. The crowd level sets how full the house is. kind: palace multiplex arthouse recliner. Opts: sign (on the
// booth wall), kind, seat (colour), wall, lights ('down' or 'up'), rows (3 or 4), popcorn
const CINEMA = {
  palace: { wall: '#3a1a22', seat: '#9a2430', trim: '#c9a24a', rows: 4, ornate: true },
  multiplex: { wall: '#1c2230', seat: '#3a4f78', trim: '#6a7a90', rows: 4, panels: true },
  arthouse: { wall: '#2c2220', seat: '#6a2a3a', trim: P.wood, rows: 3, wood: true },
  recliner: { wall: '#1e1c22', seat: '#4a3a30', trim: '#7a6a5a', rows: 3, panels: true, big: true },
};
function cinema(c) {
  c.noTint = true;
  const r = c.r, K = CINEMA[c.opts.kind] || CINEMA.multiplex;
  const o = def(c, { kind: 'multiplex', sign: '', seat: K.seat, wall: K.wall, lights: 'down', rows: K.rows, popcorn: true });
  const up = o.lights === 'up', crowd = +(c.o.crowd || 0);
  const wall = up ? mix(o.wall, P.cream, 0.25) : o.wall;
  let back = rect(0, 0, 400, 300, wall, { sw: 0 });
  if (K.panels) back += rep(10, i => rect(i * 40 + 3, 4, 34, 120, mix(wall, P.white, 0.06), { sw: 0.8, rx: 3 }));
  if (K.wood) back += shade(0, 0, 400, 140, 'vlines', 0.3);
  if (K.ornate) {
    back += rect(0, 0, 400, 14, mix(wall, K.trim, 0.3), { sw: 1 }) + rep(20, i => circle(10 + i * 20, 14, 5, K.trim, { sw: 0.8 }));
    for (const x of [14, 386]) back += rect(x - 8, 14, 16, 160, mix(wall, K.trim, 0.25), { sw: 1 }) + rep(6, j => rect(x - 5, 22 + j * 24, 10, 18, 'none', { sw: 0.8, stroke: K.trim }));
    for (const x of [50, 350]) back += path(`M${x - 8} 70q8 14 16 0z`, K.trim, { sw: 1 }) + ellipse(x, 66, 6, 5, up ? P.glow : mix(P.glow, wall, 0.4), { sw: 0.8 });
  }
  // the booth wall with the projection port; the beam comes toward us
  const by = 26;
  back += rect(176, by, 48, 22, '#0e0f14', { sw: 1.4 }) + rect(182, by + 5, 14, 12, up ? '#5a5e6a' : '#eaf4ff', { sw: 0.8 }) + rect(204, by + 5, 14, 12, '#3a3e4a', { sw: 0.8 });
  if (!up) {
    back += poly([[184, by + 10], [194, by + 10], [400, 300], [0, 300]], '#cfe4ff', { sw: 0, op: 0.07 }) + poly([[186, by + 10], [192, by + 10], [290, 300], [110, 300]], '#cfe4ff', { sw: 0, op: 0.07 });
    back += rep(16, () => circle(r.range(120, 280), r.range(50, 250), 0.6, P.white, { sw: 0, op: 0.6 }));
  }
  if (o.sign) back += text(200, by - 6, o.sign, { size: fit(o.sign, 160, 9), fill: up ? P.cream : mix(K.trim, wall, 0.3), ls: 1.2 });
  for (const x of [44, 356]) { back += rect(x - 12, 92, 24, 10, '#0e1a12', { sw: 1 }) + text(x, 100, 'EXIT', { size: 7, fill: '#5aff8a' }); if (c.dark) c.lit(text(x, 100, 'EXIT', { size: 7, fill: '#5aff8a' })); }
  // the rows, far to near
  const RS = o.rows >= 4 ? [[0.95, 122], [1.18, 168], [1.45, 222], [1.75, 288]] : [[1.15, 150], [1.45, 216], [1.78, 288]];
  const X0 = 38, X1 = 362, seats = {}, castX = [];
  const near = RS.length - 1, mid = RS.length - 2;
  const top = k => (k < RS.length ? RS[k][1] - (RS[k][0] * (K.big ? 72 : 64)) : 999);
  // which seats belong to the cast (kept empty of painted audience)
  const pitch = k => RS[k][0] * (K.big ? 40 : 30);
  const seatXs = k => { const p = pitch(k), n = Math.floor((X1 - X0) / p), off = X0 + ((X1 - X0) - n * p) / 2 + p / 2; return Array.from({ length: n }, (_, i) => off + i * p); };
  const pickNear = (xs, want) => want.map(w => xs.reduce((a, b) => (Math.abs(b - w) < Math.abs(a - w) ? b : a)));
  const castNear = pickNear(seatXs(near), [130, 200, 270]), castMid = pickNear(seatXs(mid), [160, 246]);
  const fill = [0.1, 0.4, 0.65, 0.9][Math.max(0, Math.min(3, crowd))];
  RS.forEach(([sc, fy], k) => {
    const sy = fy - 32 * sc, bh = (K.big ? 40 : 32) * sc, xs = seatXs(k), p = pitch(k);
    // the riser this row stands on
    back += rect(0, fy - 6 * sc, 400, (k < near ? RS[k + 1][1] : 300) - fy + 6 * sc, mix(wall, INK, 0.35), { sw: 1 }) + line(X0, fy - 4 * sc, X1, fy - 4 * sc, { sw: 1.2, stroke: up ? P.steel : '#3a4050' });
    // step lights in the aisles
    for (const ax of [20, 380]) back += rect(ax - 14, fy - 6 * sc, 28, 4, mix(wall, P.steel, 0.3), { sw: 0.8 }) + circle(ax + 10, fy - 4 * sc, 1.2, P.glow, { sw: 0 });
    // the seat backs as a run, then cushions and arms
    for (const x of xs) {
      back += rect(x - p * 0.44, sy - bh, p * 0.88, bh + 2, o.seat, { sw: 1.2, rx: 5 * sc }) + rect(x - p * 0.36, sy - bh + 4 * sc, p * 0.72, bh * 0.6, mix(o.seat, P.white, 0.08), { sw: 0.6, rx: 4 * sc });
      if (K.ornate) back += rect(x - p * 0.44, sy - bh - 3 * sc, p * 0.88, 4 * sc, K.trim, { sw: 0.7, rx: 2 });
    }
    for (const x of xs) back += rect(x - p * 0.4, sy - 3 * sc, p * 0.8, 8 * sc, mix(o.seat, INK, 0.15), { sw: 1, rx: 3 * sc });
    for (let i = 0; i <= xs.length; i++) { const ax = (xs[0] - p / 2) + i * p; back += rect(ax - 2.5 * sc, sy - 13 * sc, 5 * sc, 15 * sc, mix(K.trim, INK, 0.3), { sw: 0.9, rx: 2 }) + (K.panels ? circle(ax, sy - 13 * sc, 3 * sc, '#222', { sw: 0.7 }) : ''); }
    // the painted audience in this row
    const reserved = k === near ? castNear : k === mid ? castMid : [];
    const blocked = k === near ? castMid : [];
    if (amb(c)) for (const x of xs) {
      if (reserved.some(v => Math.abs(v - x) < 1) || blocked.some(v => Math.abs(v - x) < p * 0.9)) continue;
      if (!r.chance(fill)) continue;
      back += person(c.extra(), { x, y: fy, s: sc, pose: 'sit', face: 0, expression: r.pick(['neutral', 'neutral', 'smile', 'surprised', 'laugh']) });
      if (o.popcorn && r.chance(0.2)) back += pr('popcorn', x + 8 * sc, sy - 14 * sc, sc * 1.3);
    }
    if (k === near) castNear.forEach((x, i) => { seats['seat-' + (i + 1)] = { x, y: fy, s: sc, seat: true, face: 0 }; });
    if (k === mid) castMid.forEach((x, i) => { seats['row-behind-' + (i + 1)] = { x, y: fy, s: sc, seat: true, face: 0, cut: top(near) }; });
  });
  if (!up) c.glow(rect(0, 0, 400, 300, '#9fc4ff', { sw: 0, op: 0.05 }));
  const [ns, ny] = RS[near], [ms, my] = RS[mid];
  return {
    back, front: '',
    slots: {
      left: { x: 110, y: 298, s: 1.9 }, center: { x: 200, y: 299, s: 1.92 }, right: { x: 290, y: 298, s: 1.9 },
      'back-left': { x: 20, y: my, s: ms }, 'back-center': { x: 200, y: my, s: ms, cut: top(near) }, 'back-right': { x: 380, y: my, s: ms },
      'aisle-left': { x: 20, y: ny - 4, s: ns }, 'aisle-right': { x: 380, y: ny - 4, s: ns },
      ...seats,
    },
    crowd: [], // the audience is painted into the rows (it must face the screen and sit behind the seat backs)
  };
}

// ---- 5. bowling alley or arcade --------------------------------------------------------
// kind: bowling arcade. Bowling opts: sign, palette (retro modern), cosmic (blacklight after dark), names
// (on the score monitors), lane (the first lane number). Arcade opts: sign, claws, skee, prizes (counter), lang
const BOWL = {
  retro: { wall: '#2e5a6a', mask: ['#e85a3a', '#f0c040', '#3ab0a0'], carpet: '#5a2a4a', trim: '#f0c040' },
  modern: { wall: '#1e2a44', mask: ['#3a8ad8', '#e83a8a', '#8ad83a'], carpet: '#1e1e3a', trim: '#3ad8e8' },
  borough: { wall: '#6a2a22', mask: [P.navy, P.white, P.red], carpet: '#2a3a5a', trim: P.white },
};
function cosmicCarpet(r, y, h, base, cols) {
  let s = rect(0, y, 400, h, base, { sw: 0 });
  for (let i = 0; i < 46; i++) {
    const x = r.range(0, 400), yy = r.range(y + 2, y + h - 2), k = r.int(0, 3), col = r.pick(cols);
    s += k === 0 ? circle(x, yy, r.range(1.5, 3), col, { sw: 0 }) : k === 1 ? path(`M${x} ${yy}l3 -5l3 5l-3 5z`, col, { sw: 0 }) : k === 2 ? path(`M${x} ${yy}q4 -6 8 0t8 0`, 'none', { sw: 1.2, stroke: col }) : rect(x, yy, 3, 3, col, { sw: 0 });
  }
  return s;
}
function bowling(c) {
  c.noTint = true;
  const r = c.r;
  const o = def(c, { kind: 'bowling', sign: 'BOROUGH LANES', palette: 'retro', cosmic: true, names: ['ANA', 'JOE', 'KIM', 'DES'], lane: () => r.int(3, 21), claws: true, skee: true, prizes: true, lang: 'en' });
  if (o.kind === 'arcade') return arcade(c, o);
  const B = BOWL[o.palette] || BOWL.retro, cosmic = o.cosmic && c.dark;
  const FAR = 100, FOUL = 214, APP = 246, VX = 200, K = 3.4;
  const wall = cosmic ? mix(B.wall, '#0a0a20', 0.7) : B.wall;
  let back = rect(0, 0, 400, FAR, wall, { sw: 0 }) + rect(0, 0, 400, 12, '#1a1a1a', { sw: 0 });
  back += neon(c, 200, 34, o.sign, B.trim, fit(o.sign, 84, 12), { glow: cosmic });
  // five lanes from the pin deck to the foul line
  const XF = [70, 122, 174, 226, 278, 330], xn = x => VX + (x - VX) * K;
  const lerp = (a, b, t) => a + (b - a) * t;
  back += poly([[0, FAR], [400, FAR], [400, FOUL], [0, FOUL]], cosmic ? '#141228' : mix(P.woodDark, INK, 0.2), { sw: 0 });
  for (let i = 0; i < 5; i++) {
    const a = XF[i], b = XF[i + 1], g = (b - a) * 0.12;
    const lane = cosmic ? r.pick(['#2a1a5a', '#1a2a5a']) : mix(P.wood, P.sand, 0.45);
    back += poly([[a + g, FAR], [b - g, FAR], [xn(b - g), FOUL], [xn(a + g), FOUL]], lane, { sw: 1 });
    back += poly([[a, FAR], [a + g, FAR], [xn(a + g), FOUL], [xn(a), FOUL]], cosmic ? '#0a0a18' : '#4a4440', { sw: 0.8 }) + poly([[b - g, FAR], [b, FAR], [xn(b), FOUL], [xn(b - g), FOUL]], cosmic ? '#0a0a18' : '#4a4440', { sw: 0.8 });
    for (let k = 1; k < 6; k++) { const t = k / 6; back += line(lerp(a + g, xn(a + g), 0.02) + (b - a - 2 * g) * t, FAR, xn(a + g) + (xn(b - g) - xn(a + g)) * t, FOUL, { sw: 0.5, op: 0.25, stroke: cosmic ? '#6af' : INK }); }
    // the arrows two-thirds of the way down
    const ay = lerp(FOUL, FAR, 0.22), ax0 = lerp(xn(a + g), a + g, 0.22), ax1 = lerp(xn(b - g), b - g, 0.22);
    for (let k = 1; k < 6; k++) { const x = ax0 + (ax1 - ax0) * k / 6; back += poly([[x, ay - 4], [x - 2, ay + 2], [x + 2, ay + 2]], cosmic ? '#ff5ad8' : P.dark, { sw: 0 }); }
    // the pins in their triangle and the pinsetter mask
    const pc = (a + b) / 2;
    for (const [row, n] of [[0, 4], [1, 3], [2, 2], [3, 1]]) for (let j = 0; j < n; j++) back += ellipse(pc - (n - 1) * 3 + j * 6, FAR - 6 + row * 2.2, 1.6, 4, P.white, { sw: 0.6 }) + rect(pc - (n - 1) * 3 + j * 6 - 1.4, FAR - 8 + row * 2.2, 2.8, 1, P.red, { sw: 0 });
    back += rect(a + 1, 52, b - a - 2, 38, B.mask[i % 3], { sw: 1.2, rx: 3 }) + text(pc, 76, String(o.lane + i), { size: 14, fill: P.white, font: "'Abril Fatface',Georgia,serif" }) + path(`M${a + 4} 84q${(b - a) / 2} -12 ${b - a - 8} 0`, 'none', { sw: 2, stroke: B.mask[(i + 1) % 3] });
    if (cosmic) c.glow(rect(a + 1, 52, b - a - 2, 38, B.mask[i % 3], { sw: 0, op: 0.25 }));
  }
  back += line(-200, FOUL, 600, FOUL, { sw: 2.4, stroke: cosmic ? '#ff5ad8' : '#9a2a2a' });
  // the approach and the carpet behind the bowlers
  back += rect(0, FOUL + 1, 400, APP - FOUL, cosmic ? '#22204a' : mix(P.wood, P.sand, 0.6), { sw: 0 }) + shade(0, FOUL + 1, 400, APP - FOUL, 'planks', 0.25) + rep(8, i => circle(30 + i * 48, FOUL + 18, 1.5, P.dark, { sw: 0 })) + line(0, APP, 400, APP, { sw: 1.3 });
  back += cosmicCarpet(r, APP, 300 - APP, cosmic ? '#0e0c22' : B.carpet, cosmic ? ['#ff5ad8', '#5afcff', '#fff35a'] : [B.trim, mix(B.trim, P.white, 0.4), B.mask[0]]);
  // overhead score monitors
  for (const [mx, nm] of [[112, o.names.slice(0, 2)], [288, o.names.slice(2, 4)]]) {
    const my = 8;
    back += rect(mx - 42, my, 84, 36, '#18181c', { sw: 1.4, rx: 2 }) + rect(mx - 38, my + 4, 76, 28, '#1a3050', { sw: 0.6 });
    nm.forEach((n, j) => { back += text(mx - 36, my + 14 + j * 11, n, { size: 6, fill: P.white, anchor: 'start' }) + rep(6, k => rect(mx - 16 + k * 9, my + 7 + j * 11, 8, 9, 'none', { sw: 0.5, stroke: '#6a8ab0' }) + text(mx - 12 + k * 9, my + 14 + j * 11, r.pick(['X', '9', '/', '7', '8', '-']), { size: 5, fill: P.yellow })); });
    back += line(mx - 30, my, mx - 30, 0, { sw: 1.6 }) + line(mx + 30, my, mx + 30, 0, { sw: 1.6 });
  }
  // ball returns between the lanes
  for (const bx of [116, 284]) {
    back += path(`M${bx - 20} ${APP + 6}V${APP - 12}Q${bx - 20} ${APP - 30} ${bx} ${APP - 30}Q${bx + 20} ${APP - 30} ${bx + 20} ${APP - 12}V${APP + 6}Z`, B.mask[0], { sw: 1.3 }) + rect(bx - 24, APP - 4, 48, 10, '#2a2a2a', { sw: 1.1, rx: 4 });
    for (let k = 0; k < 4; k++) back += circle(bx - 15 + k * 10, APP - 8, 5, r.pick(['#2a3a8a', '#8a2a5a', '#2a8a6a', '#d86a2a', '#6a2a8a', '#111']), { sw: 0.9 });
  }
  // the settee on the left front with a pair of rental shoes
  const front = '';
  back += rect(0, 236, 70, 28, mix(B.mask[2], INK, 0.2), { sw: 1.3, rx: 5 }) + rect(-4, 262, 78, 10, mix(B.mask[2], INK, 0.35), { sw: 1.2, rx: 3 }) + rect(4, 272, 4, 12, P.dark, { sw: 0.6 }) + rect(62, 272, 4, 12, P.dark, { sw: 0.6 });
  back += pr('shoes', 76, 288, 1.2) || '';
  return {
    back, front,
    slots: {
      left: { x: 118, y: 282, s: 1.88 }, center: { x: 200, y: 280, s: 1.9 }, right: { x: 290, y: 282, s: 1.88 },
      'back-left': { x: 150, y: 238, s: 1.5 }, 'back-center': { x: 200, y: 234, s: 1.48 }, 'back-right': { x: 250, y: 238, s: 1.5, face: 2 },
      'on-approach': { x: 200, y: 226, s: 1.42, face: 2 }, 'at-ball-return': { x: 330, y: 260, s: 1.65, face: -1 },
      settee: { x: 34, y: 262 + 32 * 1.6 - 4, s: 1.6, seat: true, face: 1 },
    },
    crowd: [{ x: 360, y: 228, s: 1.4 }, { x: 40, y: 228, s: 1.4 }, { x: 330, y: 244, s: 1.55 }, { x: 72, y: 246, s: 1.55 }, { x: 380, y: 268, s: 1.75 }, { x: 160, y: 262, s: 1.7 }, { x: 250, y: 264, s: 1.72 }, { x: 18, y: 294, s: 1.98 }, { x: 382, y: 296, s: 2 }],
  };
}
// The arcade: cabinets along the back, claw machines, skee-ball ramps, the prize counter.
function arcade(c, o) {
  const r = c.r, FY = 200;
  let back = rect(0, 0, 400, FY, '#1a1630', { sw: 0 }) + shade(0, 0, 400, FY, 'dots', 0.25) + rect(0, 0, 400, 14, '#0e0c18', { sw: 0 });
  back += neon(c, 200, 34, o.sign, '#ff5ad8', fit(o.sign, 230, 16), { glow: true });
  if (o.lang === 'zh') back += neon(c, 200, 52, '遊戲中心', '#5afcff', 11, { glow: true });
  // arcade cabinets in a row
  const cab = (x, col, kind) => {
    let s = path(`M${x} ${FY}V${FY - 70}l4 -26h34l4 26V${FY}Z`, col, { sw: 1.3 }) + rect(x + 6, FY - 92, 30, 12, '#111', { sw: 0.8 }) + text(x + 21, FY - 83, kind, { size: fit(kind, 28, 6), fill: P.yellow });
    s += rect(x + 6, FY - 76, 30, 24, '#0c1830', { sw: 1 });
    const sc = r.int(0, 2);
    s += sc === 0 ? rep(5, i => rect(x + 9 + i * 5.5, FY - 72 + (i % 2) * 4, 4, 3, r.pick(['#ff5a5a', '#5aff8a', '#5ad2ff']), { sw: 0 })) + rect(x + 18, FY - 58, 6, 3, P.yellow, { sw: 0 }) : sc === 1 ? path(`M${x + 8} ${FY - 56}l8 -10l6 6l8 -12`, 'none', { sw: 1.2, stroke: '#5aff8a' }) + circle(x + 30, FY - 70, 2, P.yellow, { sw: 0 }) : rect(x + 10, FY - 62, 22, 4, '#888', { sw: 0 }) + circle(x + 14, FY - 68, 3, '#ff5a8a', { sw: 0 }) + circle(x + 28, FY - 68, 3, '#5ad2ff', { sw: 0 });
    s += rect(x + 2, FY - 50, 38, 10, mix(col, INK, 0.3), { sw: 1 }) + circle(x + 12, FY - 46, 2.2, P.red, { sw: 0.6 }) + line(x + 12, FY - 46, x + 12, FY - 51, { sw: 1.2 }) + circle(x + 26, FY - 45, 1.8, P.yellow, { sw: 0.5 }) + circle(x + 32, FY - 45, 1.8, P.blue, { sw: 0.5 }) + rect(x + 17, FY - 32, 8, 10, '#222', { sw: 0.8 }) + rect(x + 19, FY - 29, 4, 2, P.yellow, { sw: 0 });
    return s;
  };
  const names = ['GALAXY', 'TURBO', 'DRAGON', 'BLASTER', 'NINJA 2', 'RALLY'];
  let cx = 104;
  for (let i = 0; i < 4; i++, cx += 46) back += cab(cx, r.pick(['#2a3a8a', '#8a2a3a', '#2a6a4a', '#5a2a7a', '#8a5a1a']), names[(i + r.int(0, 5)) % names.length]);
  // claw machines on the left
  if (o.claws) for (const x of [4, 52]) {
    back += rect(x, FY - 130, 46, 130, '#e83a8a', { sw: 1.3, rx: 3 }) + rect(x + 4, FY - 124, 38, 72, '#cfeaf4', { sw: 1, op: 0.85 });
    back += rep(9, i => circle(x + 9 + (i % 4) * 9, FY - 58 - Math.floor(i / 4) * 8, 5, r.pick([P.yellow, P.pink, P.sky, P.white, P.orange, '#a0e0a0']), { sw: 0.7 })) + line(x + 22, FY - 124, x + 22, FY - 96, { sw: 0.8 }) + path(`M${x + 16} ${FY - 92}l6 -4l6 4M${x + 18} ${FY - 88}l-2 -4M${x + 26} ${FY - 88}l2 -4`, 'none', { sw: 1.2, stroke: P.steel });
    back += rect(x + 4, FY - 48, 38, 20, mix('#e83a8a', INK, 0.3), { sw: 1 }) + circle(x + 30, FY - 38, 3, P.red, { sw: 0.6 }) + rect(x + 10, FY - 42, 5, 8, '#222', { sw: 0.6 }) + rect(x + 6, FY - 24, 34, 10, '#222', { sw: 0.8 });
  }
  // the prize counter on the right
  if (o.prizes) {
    back += rect(290, 40, 110, 110, '#2a2240', { sw: 1.2 });
    for (let j = 0; j < 3; j++) for (let i = 0; i < 6; i++) back += circle(298 + i * 18, 58 + j * 30, 8, r.pick([P.pink, P.yellow, P.sky, '#a0e0a0', P.orange, P.white]), { sw: 0.9 }) + circle(294 + i * 18, 51 + j * 30, 3, r.pick([P.pink, P.yellow, P.sky]), { sw: 0.6 }) + circle(302 + i * 18, 51 + j * 30, 3, r.pick([P.pink, P.yellow, P.sky]), { sw: 0.6 });
    back += board(300, 140, 90, 12, o.lang === 'zh' ? '獎品 PRIZES' : 'PRIZES', P.yellow, P.red, { size: 8 });
  }
  back += cosmicCarpet(r, FY, 100, '#141032', ['#ff5ad8', '#5afcff', '#fff35a', '#5aff8a']) + line(0, FY, 400, FY, { sw: 1.4 });
  let front = '';
  if (o.prizes) {
    back += rect(282, 176, 120, 6, '#e8e4f0', { sw: 1.2 }) + rect(286, 182, 116, 44, '#cfeaf4', { sw: 1.3, op: 0.9 }) + rep(10, i => rect(292 + i * 10.5, 196 + (i % 2) * 8, 7, 9, r.pick([P.red, P.yellow, P.blue, P.green, P.pink]), { sw: 0.6 })) + rect(286, 182, 116, 44, 'none', { sw: 1.3 });
    back += path('M300 176q-6 -10 2 -16q8 -4 10 6t-4 10z', '#ff5a8a', { sw: 0.8 }) + text(348, 172, 'TICKETS', { size: 6, fill: P.yellow });
  }
  // skee-ball ramps in front on the right corner
  if (o.skee) for (const x of [330]) {
    front += poly([[x, 300], [x + 14, 220], [x + 60, 220], [x + 74, 300]], '#6a3a1a', { sw: 1.4 }) + poly([[x + 6, 300], [x + 18, 228], [x + 56, 228], [x + 68, 300]], mix(P.wood, P.sand, 0.4), { sw: 1 }) + ellipse(x + 37, 232, 10, 3, '#222', { sw: 0.8 }) + ellipse(x + 37, 240, 15, 4, 'none', { sw: 1 }) + rect(x + 18, 196, 38, 24, '#2a2a5a', { sw: 1.2 }) + text(x + 37, 212, String(r.int(1, 45) * 10), { size: 10, fill: '#ff5a5a', font: "'Abril Fatface',Georgia,serif" });
  }
  return {
    back, front,
    slots: {
      left: { x: 112, y: 278, s: 1.86 }, center: { x: 200, y: 282, s: 1.9 }, right: { x: 274, y: 278, s: 1.86 },
      'back-left': { x: 120, y: 228, s: 1.45, face: 2 }, 'back-center': { x: 200, y: 230, s: 1.45, face: 2 }, 'back-right': { x: 250, y: 228, s: 1.45 },
      ...(o.claws ? { 'at-claw': { x: 50, y: 236, s: 1.5, face: 2 } } : {}),
      ...(o.prizes ? { 'behind-counter': { x: 344, y: 200, s: 1.35, cut: 177, face: 0 } } : {}),
    },
    crowd: [{ x: 172, y: 210, s: 1.32 }, { x: 240, y: 212, s: 1.34 }, { x: 30, y: 224, s: 1.42 }, { x: 260, y: 230, s: 1.46 }, { x: 140, y: 244, s: 1.58 }, { x: 80, y: 260, s: 1.7 }, { x: 236, y: 262, s: 1.72 }, { x: 22, y: 292, s: 1.96 }, { x: 160, y: 296, s: 2 }],
  };
}

// ---- 6. gym and boxing gym -----------------------------------------------------------------
// kind: iron sleek community crossfit boxing. Opts: sign, kind, wall, accent, slogan, flag, view; left (squat
// treadmills bikes garage), center (mirror windows rig), right (bench mirror rower) override the kind's modules.
// Boxing: posters, canvas, ropes
const GYM = {
  iron: { wall: '#2b2a2c', accent: P.red, floor: 'rubber', left: 'squat', center: 'mirror', right: 'bench', slogan: 'NO EXCUSES' },
  sleek: { wall: '#eef0ee', accent: P.teal, floor: 'rubber', left: 'treadmills', center: 'windows', right: 'mirror', slogan: 'MOVE BETTER' },
  community: { wall: mix(P.cream, P.sky, 0.25), accent: P.blue, floor: 'lino', left: 'bikes', center: 'mirror', right: 'bench', slogan: 'RESPECT THE EQUIPMENT · WIPE IT DOWN' },
  crossfit: { wall: '#3a3c3e', accent: P.yellow, floor: 'rubber', left: 'garage', center: 'rig', right: 'rower', slogan: 'WOD' },
  boxing: { wall: '#6a2a22', accent: P.red, floor: 'concrete', slogan: 'TRAIN HARD · FIGHT EASY' },
};
const hexBell = (x, y, k = 1, col = '#2a2a2a') => rect(x - 7 * k, y - 1.2 * k, 14 * k, 2.4 * k, P.steel, { sw: 0.6 }) + rect(x - 9 * k, y - 3.5 * k, 4 * k, 7 * k, col, { sw: 0.7, rx: 0.6 }) + rect(x + 5 * k, y - 3.5 * k, 4 * k, 7 * k, col, { sw: 0.7, rx: 0.6 });
function mirrorPanel(x, y, w, h) {
  let s = rect(x, y, w, h, '#cfdde0', { sw: 1.6 }) + rect(x, y + h * 0.62, w, h * 0.38, mix('#cfdde0', P.gray, 0.3), { sw: 0 });
  for (let i = 1; i < Math.round(w / 70); i++) s += line(x + i * w / Math.round(w / 70), y, x + i * w / Math.round(w / 70), y + h, { sw: 1 });
  return s + line(x + 14, y + 8, x + 44, y + h * 0.5, { sw: 2, stroke: P.white, op: 0.6 }) + line(x + w - 50, y + 10, x + w - 26, y + h * 0.4, { sw: 1.5, stroke: P.white, op: 0.5 });
}
function gym(c) {
  c.noTint = true;
  let K = GYM[c.opts.kind] || GYM.iron;
  const r = c.r;
  if ((c.opts.kind || 'iron') === 'boxing') return boxingGym(c, K);
  const o = def(c, { kind: 'iron', sign: 'IRON TEMPLE', wall: K.wall, accent: K.accent, slogan: K.slogan, view: 'avenue', flag: null, left: K.left, center: K.center, right: K.right });
  K = { ...K, left: o.left, center: o.center, right: o.right };
  const FY = 204, dark = mix(o.wall, INK, 0.2), light = mix(o.wall, P.white, 0.5), lw = o.kind === 'sleek' || o.kind === 'community';
  let back = rect(0, 0, 400, FY, o.wall, { sw: 0 }) + (o.kind === 'community' ? shade(0, 0, 400, FY, 'brick', 0.25) : '') + rect(0, 26, 400, 8, o.accent, { sw: 1 }) + rect(0, 0, 400, 16, mix(o.wall, INK, 0.5), { sw: 0 }) + rep(5, i => rect(20 + i * 84, 4, 50, 6, '#fffbe6', { sw: 0.8, rx: 3 }));
  back += text(200, 52, o.sign, { size: fit(o.sign, 160, 16), fill: lw ? o.accent : P.white, ls: 2, font: "'Abril Fatface',Georgia,serif" });
  back += clock(c, 360, 50, 10);
  if (o.flag) back += flag(o.flag, 20, 40, 30);
  back += floor(FY, K.floor) + (K.floor === 'rubber' ? rep(5, i => line(i * 90 + 40, FY, i * 90 - 10, 300, { sw: 0.8, op: 0.4 })) : '');
  // the centre: mirrors, windows on the street, or a pull-up rig
  if (K.center === 'mirror') back += mirrorPanel(96, 64, 208, FY - 64);
  else if (K.center === 'windows') back += rect(92, 60, 216, 104, '#d8dcd8', { sw: 1.2 }) + windowOn(c, 96, 64, 208, 96, o.view, { mull: [0.33, 0.66] });
  else if (K.center === 'rig') {
    back += rect(96, 64, 208, 70, '#2e3032', { sw: 1 }) + text(200, 80, o.slogan, { size: 9, fill: o.accent }) + rep(5, i => line(110, 92 + i * 8, 150 + r.range(0, 120), 92 + i * 8, { sw: 1, stroke: P.white, op: 0.8 }));
    for (const x of [92, 168, 232, 308]) back += rect(x - 3, 58, 6, FY - 58, '#222', { sw: 1 });
    back += rect(88, 56, 224, 6, '#222', { sw: 1 }) + line(92, 66, 308, 66, { sw: 2.4, stroke: P.steel });
    back += rep(5, i => circle(110 + i * 22, FY - 9, 9, i % 2 ? o.accent : '#444', { sw: 1 }));
  }
  // the dumbbell rack in front of the centre
  if (K.center !== 'rig') {
    back += rect(108, 172, 184, 4, P.steel, { sw: 1 }) + rect(108, 188, 184, 4, P.steel, { sw: 1 }) + line(112, 172, 112, FY, { sw: 2.2 }) + line(288, 172, 288, FY, { sw: 2.2 });
    for (let i = 0; i < 9; i++) back += hexBell(122 + i * 20, 170, 0.7 + i * 0.04) + hexBell(122 + i * 20, 186, 0.9 + i * 0.05);
  }
  // the left module
  if (K.left === 'squat') {
    back += rect(10, 70, 6, FY - 70, '#2a2a2a', { sw: 1 }) + rect(70, 70, 6, FY - 70, '#2a2a2a', { sw: 1 }) + rect(6, 66, 74, 6, '#2a2a2a', { sw: 1 }) + line(0, 118, 88, 118, { sw: 3.4, stroke: P.steel }) + rect(0, 104, 8, 28, o.accent, { sw: 1, rx: 1 }) + rect(80, 104, 8, 28, o.accent, { sw: 1, rx: 1 });
    back += rep(3, i => circle(40, FY - 14 - i * 2, 18 - i * 3, i % 2 ? o.accent : '#2a2a2a', { sw: 1 }));
  } else if (K.left === 'treadmills') {
    for (const [x, k] of [[8, 0.9], [52, 1]]) back += poly([[x, FY - 4], [x + 40 * k, FY - 10], [x + 42 * k, FY - 2], [x + 2, FY + 4]], '#333', { sw: 1 }) + line(x + 36 * k, FY - 8, x + 34 * k, FY - 58, { sw: 3 }) + rect(x + 26 * k, FY - 68, 18 * k, 12, '#333', { sw: 1, rx: 2 }) + rect(x + 28 * k, FY - 66, 14 * k, 6, '#5ad2ff', { sw: 0.4 });
    back += rect(10, 70, 80, 46, '#1e1e22', { sw: 1.2 }) + tvGame(c, 14, 74, 72, 38, 'basketball');
  } else if (K.left === 'bikes') {
    for (const x of [20, 62]) back += circle(x, FY - 10, 9, '#333', { sw: 1 }) + line(x, FY - 10, x + 14, FY - 40, { sw: 3 }) + rect(x + 8, FY - 44, 14, 4, '#222', { sw: 0.8 }) + line(x + 26, FY - 10, x + 30, FY - 48, { sw: 3 }) + rect(x + 26, FY - 54, 12, 6, P.dark, { sw: 0.8 }) + line(x - 6, FY, x + 30, FY, { sw: 2.4 });
    back += rect(10, 60, 70, 52, P.woodDark, { sw: 1.2 }) + rect(14, 64, 62, 44, '#c9a87a', { sw: 0.6 }) + rep(5, i => rect(18 + (i % 3) * 19, 68 + Math.floor(i / 3) * 20, 16, 16, r.pick([P.white, P.yellow, P.pink, P.sky]), { sw: 0.5 })) + text(45, 58, 'CLASSES', { size: 6, fill: o.accent });
  } else if (K.left === 'garage') {
    back += rect(0, 56, 84, FY - 56, '#8a8a88', { sw: 1.4 }) + windowOn(c, 4, 96, 76, FY - 96, o.view, {}) + rep(6, i => line(0, 60 + i * 6, 84, 60 + i * 6, { sw: 1 }));
  }
  // the right module
  if (K.right === 'bench') {
    back += rect(318, 166, 70, 8, '#2a2a2a', { sw: 1.1, rx: 3 }) + line(326, 174, 326, FY + 2, { sw: 2.6 }) + line(380, 174, 380, FY + 2, { sw: 2.6 }) + line(372, 120, 372, FY, { sw: 3, stroke: '#333' }) + line(392, 120, 392, FY, { sw: 3, stroke: '#333' }) + line(352, 126, 400, 126, { sw: 3, stroke: P.steel }) + circle(398, 126, 14, '#2a2a2a', { sw: 1 });
    back += has('weight-plate') ? prop('weight-plate', 340, FY, 0.9) : '';
  } else if (K.right === 'mirror') {
    back += mirrorPanel(314, 60, 86, FY - 60) + rep(4, i => circle(330 + i * 18, FY - 8, 8, mix(o.accent, P.white, i * 0.15), { sw: 1 }));
  } else if (K.right === 'rower') {
    back += line(316, FY - 4, 396, FY - 8, { sw: 3, stroke: '#333' }) + circle(388, FY - 22, 14, '#2a2a2a', { sw: 1.1 }) + rect(330, FY - 14, 14, 6, '#222', { sw: 0.8 }) + line(388, FY - 36, 382, FY - 60, { sw: 2.4 }) + rect(372, FY - 70, 18, 12, '#333', { sw: 0.8 });
    back += rep(4, i => circle(330 + i * 16, 150, 6.5, o.accent, { sw: 1 }) + line(330 + i * 16, 143, 330 + i * 16, 140, { sw: 2 })) + rect(316, 156, 84, 4, '#222', { sw: 0.8 });
  }
  // the slogan, stencilled over the mirror or the windows
  if (o.slogan && K.center === 'mirror') back += text(200, 80, o.slogan, { size: fit(o.slogan, 190, 8), fill: mix(INK, '#cfdde0', 0.3), ls: 1 });
  // a water fountain and a towel bin at the floor line
  back += rect(300, 140, 12, 16, P.steel, { sw: 1, rx: 2 }) + rect(296, 154, 20, 4, P.steel, { sw: 0.8 });
  back += pr('gym-bag', 92, FY + 6, 1.1);
  return {
    back, front: '',
    slots: {
      left: { x: 112, y: 278, s: 1.88 }, center: { x: 200, y: 282, s: 1.9 }, right: { x: 288, y: 278, s: 1.88 },
      'back-left': { x: 70, y: 232, s: 1.52 }, 'back-center': { x: 200, y: 226, s: 1.48, face: 2 }, 'back-right': { x: 340, y: 232, s: 1.52 },
      ...(K.right === 'bench' ? { 'on-bench': { x: 352, y: 166 + 32 * 1.4, s: 1.4, seat: true, face: -1 } } : {}),
      ...(K.left === 'treadmills' ? { 'on-treadmill': { x: 76, y: FY - 4, s: 1.32, face: 1 } } : {}),
      ...(K.left === 'squat' ? { 'in-rack': { x: 44, y: FY + 6, s: 1.38, face: 0 } } : {}),
      'at-mirror': { x: 150, y: 244, s: 1.6, face: 2 },
    },
    crowd: [{ x: 30, y: 214, s: 1.36 }, { x: 370, y: 214, s: 1.36 }, { x: 150, y: 212, s: 1.34 }, { x: 260, y: 216, s: 1.38 }, { x: 50, y: 246, s: 1.62 }, { x: 350, y: 248, s: 1.64 }, { x: 240, y: 250, s: 1.66 }, { x: 22, y: 292, s: 1.96 }, { x: 382, y: 294, s: 1.98 }],
  };
}
function boxingGym(c, K) {
  const r = c.r;
  const o = def(c, { kind: 'boxing', sign: 'NEIGHBORHOOD BOXING CLUB', wall: K.wall, accent: K.accent, slogan: K.slogan, flag: null, posters: ['FRI · AMATEUR NIGHT', 'GOLDEN GLOVES TRYOUTS'], canvas: '#d9d3c0', ropes: [P.red, P.white, P.blue] });
  const FY = 150, CF = 168, CN = 214;
  let back = rect(0, 0, 400, FY + 10, o.wall, { sw: 0 }) + shade(0, 0, 400, FY + 10, 'brick', 0.35) + rect(0, 0, 400, 14, '#222', { sw: 0 }) + rep(4, i => rect(30 + i * 100, 4, 50, 5, '#fffbe6', { sw: 0.7, rx: 2 }));
  back += text(200, 38, o.sign, { size: fit(o.sign, 300, 16), fill: P.white, ls: 1.5, font: "'Abril Fatface',Georgia,serif" });
  // fight posters, the round timer, a flag
  o.posters.slice(0, 2).forEach((t, i) => { const x = i ? 312 : 26; back += rect(x, 48, 62, 80, i ? P.yellow : P.white, { sw: 1.1 }) + rect(x + 4, 52, 54, 34, i ? P.red : P.navy, { sw: 0.6 }) + circle(x + 20, 66, 7, P.sand, { sw: 0.6 }) + circle(x + 42, 66, 7, P.rust, { sw: 0.6 }) + text(x + 31, 98, String(t).split('·')[0].trim(), { size: fit(String(t).split('·')[0], 54, 7), fill: INK }) + text(x + 31, 110, (String(t).split('·')[1] || '').trim(), { size: fit(String(t).split('·')[1] || 'x', 54, 7), fill: P.red }); });
  back += rect(176, 46, 48, 22, '#111', { sw: 1.2 }) + text(200, 63, '2:59', { size: 15, fill: '#ff5a3a', font: 'monospace' }) + circle(232, 52, 3, '#5aff8a', { sw: 0.6 }) + circle(232, 62, 3, '#ff5a3a', { sw: 0.6 });
  if (o.flag) back += flag(o.flag, 106, 46, 36);
  if (o.slogan) back += text(200, 84, o.slogan, { size: fit(o.slogan, 150, 8), fill: mix(P.white, o.wall, 0.2) });
  back += floor(FY + 10, 'concrete');
  // the ring: far ropes, the canvas, the apron and its skirt; near posts at the edges; the near ropes are left out
  const FP = [86, 314], NP = [24, 376];
  back += poly([[FP[0], CF], [FP[1], CF], [NP[1], CN], [NP[0], CN]], o.canvas, { sw: 1.4 }) + shade(110, CF + 4, 180, CN - CF - 6, 'dots', 0.2) + ellipse(200, (CF + CN) / 2, 46, 9, 'none', { sw: 1, stroke: o.accent, op: 0.6 });
  back += rect(NP[0] - 10, CN, NP[1] - NP[0] + 20, 22, mix(o.accent, INK, 0.2), { sw: 1.4 }) + text(200, CN + 16, o.sign, { size: fit(o.sign, 260, 11), fill: P.white, ls: 1 });
  for (const x of FP) back += rect(x - 3, CF - 62, 6, 62, '#444', { sw: 1 }) + rep(3, i => rect(x - 4.5, CF - 56 + i * 18, 9, 9, o.ropes[i], { sw: 0.8, rx: 2 }));
  for (let i = 0; i < 3; i++) back += line(FP[0], CF - 52 + i * 18, FP[1], CF - 52 + i * 18, { sw: 2.6, stroke: o.ropes[i] }) + line(FP[0], CF - 52 + i * 18, NP[0], CN - 80 + i * 26, { sw: 3, stroke: o.ropes[i] }) + line(FP[1], CF - 52 + i * 18, NP[1], CN - 80 + i * 26, { sw: 3, stroke: o.ropes[i] });
  for (const x of NP) back += rect(x - 5, CN - 92, 10, 92, '#3a3a3a', { sw: 1.2 }) + rep(3, i => rect(x - 7, CN - 86 + i * 26, 14, 14, o.ropes[i], { sw: 0.9, rx: 3 }));
  back += rect(0, CN + 22, 400, 300 - CN - 22, '#5a5856', { sw: 0 }) + shade(0, CN + 22, 400, 300 - CN - 22, 'dots', 0.3) + line(0, CN + 22, 400, CN + 22, { sw: 1.3 });
  // a stool in the corner, gloves on the apron, a bucket
  back += stool(52, CN - 20, CN, '#333', 0.8) + (has('boxing-gloves') ? prop('boxing-gloves', 352, CN, 1) : '') + rect(362, CN + 32, 18, 16, P.red, { sw: 1 });
  // heavy bags hang at the front corners, over the people
  let front = '';
  const bag = (x) => line(x, 0, x, 26, { sw: 1.4 }) + rect(x - 14, 26, 28, 84, '#7a2a22', { sw: 1.5, rx: 10 }) + rect(x - 14, 40, 28, 6, '#222', { sw: 0.8 }) + rect(x - 14, 92, 28, 6, '#222', { sw: 0.8 });
  front += bag(6) + bag(394);
  return {
    back, front,
    slots: {
      left: { x: 112, y: 282, s: 1.88 }, center: { x: 200, y: 286, s: 1.9 }, right: { x: 288, y: 282, s: 1.88 },
      'back-left': { x: 50, y: 258, s: 1.7 }, 'back-center': { x: 200, y: 256, s: 1.66 }, 'back-right': { x: 350, y: 258, s: 1.7 },
      'in-ring-left': { x: 150, y: 196, s: 1.4, face: 1 }, 'in-ring-right': { x: 250, y: 196, s: 1.4, face: -1 }, 'in-ring-back': { x: 200, y: 178, s: 1.25, face: 0 },
      'ringside-stool': { x: 58, y: CN - 20 + 32 * 1.3, s: 1.3, seat: true, face: 1 },
    },
    crowd: [{ x: 110, y: 166, s: 1.05 }, { x: 300, y: 166, s: 1.05 }, { x: 30, y: 248, s: 1.62 }, { x: 370, y: 250, s: 1.62 }, { x: 140, y: 254, s: 1.66 }, { x: 262, y: 256, s: 1.68 }, { x: 70, y: 276, s: 1.84 }, { x: 330, y: 278, s: 1.86 }, { x: 18, y: 296, s: 2 }],
  };
}

// ---- 7. dance or yoga studio -------------------------------------------------------------
// kind: ballet yoga salsa hiphop indian kids. Opts: sign, kind, wall, accent, barre, mirror, piano, mats,
// view (the window), bench (parents' bench), schedule (lines on the board)
const STUDIO = {
  ballet: { wall: mix(P.pink, P.white, 0.45), accent: P.rose, floor: 'oak', barre: true, mirror: true, piano: true },
  yoga: { wall: mix(P.orange, P.cream, 0.6), accent: P.green, floor: 'wood', barre: false, mirror: false, mats: true, plants: true },
  salsa: { wall: mix(P.red, P.cream, 0.7), accent: P.red, floor: 'oak', barre: false, mirror: true, speaker: true },
  hiphop: { wall: '#2e2e34', accent: '#ffcf3a', floor: 'dark', barre: false, mirror: true, speaker: true, mural: true },
  indian: { wall: mix(P.mustard, P.cream, 0.6), accent: P.orange, floor: 'wood', barre: false, mirror: true, mats: true, garland: true, lamp: true },
  kids: { wall: mix(P.sky, P.white, 0.55), accent: P.plum, floor: 'oak', barre: true, mirror: true, bench: true },
};
function studio(c) {
  c.noTint = true;
  const r = c.r, K = STUDIO[c.opts.kind] || STUDIO.ballet;
  const o = def(c, { kind: 'ballet', sign: 'STUDIO B', wall: K.wall, accent: K.accent, barre: !!K.barre, mirror: !!K.mirror, piano: !!K.piano, mats: !!K.mats, bench: !!K.bench, view: 'brownstone', schedule: ['MON 4:00 BEGINNERS', 'WED 6:30 OPEN LEVEL', 'SAT 10:00 KIDS'] });
  const FY = 196;
  let back = rect(0, 0, 400, FY, o.wall, { sw: 0 }) + rect(0, 0, 400, 12, mix(o.wall, INK, 0.2), { sw: 0 }) + line(0, 12, 400, 12, { sw: 1.2 });
  // tall windows on the left with the hour in them
  back += rect(4, 26, 52, 150, mix(o.wall, P.white, 0.4), { sw: 1.2 }) + windowOn(c, 8, 30, 44, 142, o.view, { tran: [0.32] }) + rect(4, 174, 52, 5, P.white, { sw: 1 });
  if (K.plants) back += rect(14, 160, 14, 14, P.rust, { sw: 1 }) + rep(5, i => path(`M21 160q${-10 + i * 5} -16 ${-6 + i * 3} -24`, 'none', { sw: 2, stroke: P.green })) + rect(34, 162, 12, 12, P.cream, { sw: 1 }) + path('M40 162q-8 -10 -2 -18q8 6 2 18z', P.green, { sw: 0.8 });
  // the mirror wall (or a painted wall with a mural)
  const MX0 = 66, MX1 = 334;
  if (o.mirror) {
    back += mirrorPanel(MX0, 36, MX1 - MX0, FY - 36);
    // the windows reflected
    back += rect(MX1 - 50, 40, 30, 90, mix('#cfdde0', P.sky, 0.4), { sw: 0.6, op: 0.6 });
  } else back += rect(MX0, 34, MX1 - MX0, 50, mix(o.wall, P.white, 0.3), { sw: 0 }) + text(200, 66, 'breathe in · breathe out', { size: 13, fill: mix(o.accent, o.wall, 0.2) });
  if (K.mural) {
    const cols = ['#ff5a8a', '#5ad2ff', '#ffcf3a', '#5aff8a'];
    back += rect(MX0, 36, MX1 - MX0, 40, '#1e1e24', { sw: 1.2 }) + rep(4, i => text(110 + i * 60, 60, ['B', 'O', 'O', 'M'][i], { size: 26, fill: cols[i], font: "'Abril Fatface',Georgia,serif", rot: -6 + i * 4 }));
  }
  if (K.garland) back += rep(14, i => circle(MX0 + 10 + i * 19, 36 + Math.sin(i / 13 * Math.PI) * 12, 4.5, i % 2 ? P.orange : P.yellow, { sw: 0.6 }));
  // the name over the mirror, the schedule board on the right
  back += text(200, 30, o.sign, { size: fit(o.sign, 250, 14), fill: mix(o.accent, INK, 0.25), ls: 2, font: "'Abril Fatface',Georgia,serif" });
  if (o.kind === 'salsa') back += ['pr', 'dr', 'colombia', 'mexico', 'pr', 'dr', 'colombia', 'mexico'].map((f, i) => flag(f, 76 + i * 32, 42, 20)).join('');
  back += rect(340, 26, 56, 78, P.white, { sw: 1.2 }) + text(368, 38, o.sign, { size: fit(o.sign, 52, 7), fill: o.accent }) + o.schedule.slice(0, 5).map((t, i) => text(343, 52 + i * 10, t, { size: fit(t, 50, 5), anchor: 'start' })).join('');
  back += floor(FY, K.floor) + rep(8, i => line(200 + (i - 3.5) * 40, FY, 200 + (i - 3.5) * 130, 300, { sw: 0.7, op: 0.35 }));
  // the barre
  if (o.barre) back += line(MX0 - 60, 142, MX1 + 60, 142, { sw: 4.4 }) + line(MX0 - 60, 142, MX1 + 60, 142, { sw: 2.8, stroke: P.wood }) + rep(5, i => line(30 + i * 85, 142, 30 + i * 85, 150, { sw: 2 }) + rect(27 + i * 85, 148, 6, 3, P.steel, { sw: 0.6 }));
  // cubbies with shoes and bags, the piano or a speaker
  back += rect(340, 112, 56, 66, P.wood, { sw: 1.2 }) + rep(6, i => rect(343 + (i % 3) * 17.5, 115 + Math.floor(i / 3) * 31, 15, 28, mix(P.wood, INK, 0.4), { sw: 0.7 })) + rep(4, i => rect(345 + (i % 3) * 17.5, 128 + Math.floor(i / 3) * 31, 11, 14, r.pick([P.pink, P.navy, P.teal, P.mustard, P.red]), { sw: 0.6, rx: 2 }));
  if (o.piano) back += rect(300, 134, 34, 62, '#1c1818', { sw: 1.3 }) + rect(298, 130, 38, 5, '#2a2424', { sw: 1 }) + rect(300, 160, 34, 5, P.white, { sw: 0.6 }) + rep(6, i => rect(301 + i * 5.5, 160, 2, 3, INK, { sw: 0 })) + rect(306, 188, 22, 4, '#2a2424', { sw: 0.8 });
  if (K.speaker) back += rect(300, 148, 28, 46, '#222', { sw: 1.2, rx: 2 }) + circle(314, 178, 9, '#3a3a3a', { sw: 0.8 }) + circle(314, 158, 4, '#3a3a3a', { sw: 0.6 });
  if (K.lamp) back += rect(296, 180, 16, 16, P.mustard, { sw: 1 }) + path('M298 180l6 -18l6 18z', P.mustard, { sw: 1 }) + ellipse(304, 160, 2, 4, P.orange, { sw: 0.5 }) + circle(318, 192, 4, P.red, { sw: 0.5 }) + rep(5, i => circle(312 + i * 3, 196 - (i % 2) * 2, 2, P.orange, { sw: 0 }));
  // rolled mats and blocks along the floor line, or laid out
  if (o.mats) {
    back += rep(4, i => rect(60 + i * 12, FY - 26, 10, 30, [P.teal, P.plum, P.green, P.rose][i], { sw: 1, rx: 5 }) + ellipse(65 + i * 12, FY - 26, 5, 2, mix([P.teal, P.plum, P.green, P.rose][i], P.white, 0.3), { sw: 0.7 }));
    back += poly([[130, 226], [194, 226], [202, 252], [118, 252]], mix(P.teal, P.white, 0.2), { sw: 1.1 }) + poly([[214, 226], [278, 226], [290, 252], [206, 252]], mix(P.plum, P.white, 0.3), { sw: 1.1 }) + rect(140, 214, 14, 10, P.sky, { sw: 0.8, rx: 1.5 });
  }
  // the parents' bench on the left
  if (o.bench) back += rect(4, 216, 96, 8, P.wood, { sw: 1.2, rx: 2 }) + line(10, 224, 10, 256, { sw: 2.4 }) + line(94, 224, 94, 256, { sw: 2.4 }) + pr('diaper-bag', 90, 216, 1.1);
  return {
    back, front: '',
    slots: {
      left: { x: 112, y: 280, s: 1.86 }, center: { x: 200, y: 284, s: 1.9 }, right: { x: 288, y: 280, s: 1.86 },
      'back-left': { x: 120, y: 226, s: 1.5 }, 'back-center': { x: 200, y: 224, s: 1.48 }, 'back-right': { x: 280, y: 226, s: 1.5 },
      ...(o.barre ? { 'at-barre': { x: 96, y: 216, s: 1.46, face: 1 }, 'at-barre-2': { x: 304, y: 216, s: 1.46, face: -1 } } : {}),
      teacher: { x: 200, y: 246, s: 1.62, face: 0 },
      ...(o.mats ? { 'on-mat': { x: 160, y: 244, s: 1.6, face: 1 }, 'on-mat-2': { x: 248, y: 244, s: 1.6, face: -1 } } : {}),
      ...(o.bench ? { 'parents-bench': { x: 40, y: 216 + 32 * 1.5, s: 1.5, seat: true, face: 1 } } : {}),
    },
    crowd: [{ x: 140, y: 208, s: 1.38 }, { x: 260, y: 208, s: 1.38 }, { x: 80, y: 214, s: 1.42 }, { x: 320, y: 214, s: 1.42 }, { x: 40, y: 236, s: 1.58 }, { x: 360, y: 238, s: 1.6 }, { x: 150, y: 256, s: 1.7 }, { x: 250, y: 258, s: 1.72 }, { x: 22, y: 292, s: 1.96 }, { x: 380, y: 294, s: 1.98 }],
  };
}

// ---- 8. banquet hall: wedding, quinceañera, sweet sixteen, birthday ------------------------------
// The head table on a dais under an arch, round tables at the sides, the dance floor in the middle.
// kind: wedding quince sweet16 chinese russian indian. Opts: sign (on the backdrop), kind, cols (the theme
// colours: cloth, accent, arch...), wall, monogram (on the dance floor), lanterns, cake
const HALL = {
  wedding: { wall: mix(P.cream, P.white, 0.4), cols: [P.white, '#e8c9b5', '#d9b46a', '#f4e0d8'], arch: 'flowers', cloth: P.white, sash: '#e8c9b5', chandelier: true, floor: 'marble' },
  quince: { wall: mix(P.plum, P.cream, 0.7), cols: ['#e86ab0', '#b07ad8', '#f4f4f8', '#c9c9d6'], arch: 'balloons', cloth: '#f4e8f4', sash: '#e86ab0', chandelier: true, floor: 'marble', throne: true },
  sweet16: { wall: '#2a2a34', cols: ['#3ad0c0', '#f4f4f8', '#222', '#c9c9d6'], arch: 'balloons', cloth: '#1e1e24', sash: '#3ad0c0', chandelier: false, floor: 'dark', number: '16' },
  chinese: { wall: '#7a1e1e', cols: [P.red, '#e8b830', '#f4d27a', P.red], arch: 'none', cloth: '#c22a2a', sash: '#e8b830', chandelier: false, floor: 'carpet', lanterns: true, glyph: '囍' },
  russian: { wall: '#1e2a4a', cols: ['#d9b46a', '#3a6ab0', P.white, '#d9b46a'], arch: 'none', cloth: P.white, sash: '#3a6ab0', chandelier: true, floor: 'marble', mirrors: true },
  indian: { wall: mix(P.red, P.cream, 0.55), cols: ['#f0a020', P.red, '#f4d27a', '#e86a20'], arch: 'marigold', cloth: '#f4e8d0', sash: P.red, chandelier: false, floor: 'carpet', mandap: true },
};
function chandelier(c, x, y, k = 1) {
  let s = line(x, 0, x, y - 14 * k, { sw: 1.2 }) + path(`M${x - 22 * k} ${y}Q${x} ${y - 16 * k} ${x + 22 * k} ${y}`, 'none', { sw: 1.4, stroke: '#c9a24a' }) + ellipse(x, y, 22 * k, 4 * k, 'none', { sw: 1.2, stroke: '#c9a24a' });
  for (let i = 0; i < 9; i++) { const dx = -20 * k + i * 5 * k; s += line(x + dx, y + 2, x + dx, y + (8 + (i % 3) * 4) * k, { sw: 0.6, stroke: P.steel }) + ellipse(x + dx, y + (9 + (i % 3) * 4) * k, 1.4 * k, 2.4 * k, '#eaf4ff', { sw: 0.5 }); }
  for (const dx of [-16, -6, 6, 16]) s += rect(x + dx * k - 1.4 * k, y - 8 * k, 2.8 * k, 7 * k, P.white, { sw: 0.5 }) + ellipse(x + dx * k, y - 10 * k, 1.4 * k, 2.4 * k, P.glow, { sw: 0.4 });
  return s;
}
function roundTable(r, x, y, rx, cloth, centre, k = 1) {
  let s = path(`M${x - rx} ${y}v${30 * k}q${rx} ${12 * k} ${rx * 2} 0v${-30 * k}`, cloth, { sw: 1.3 }) + rep(5, i => line(x - rx * 0.8 + i * rx * 0.4, y + 4 * k, x - rx * 0.86 + i * rx * 0.43, y + 34 * k, { sw: 0.6, op: 0.3 })) + ellipse(x, y, rx, 9 * k, mix(cloth, P.white, 0.15), { sw: 1.3 });
  for (let i = 0; i < 5; i++) s += ellipse(x - rx * 0.7 + i * rx * 0.35, y + (i % 2 ? 3 : -2) * k, 5 * k, 1.6 * k, P.white, { sw: 0.6 }) + rect(x - rx * 0.7 + i * rx * 0.35 + 4 * k, y - 8 * k + (i % 2 ? 3 : -2) * k, 2 * k, 6 * k, '#e8f0ee', { sw: 0.4 });
  if (centre === 'flowers') s += rect(x - 2 * k, y - 34 * k, 4 * k, 32 * k, '#e8f0ee', { sw: 0.7, op: 0.85 }) + rep(7, i => circle(x + Math.cos(i) * 8 * k, y - 38 * k + Math.sin(i * 2) * 5 * k, 4 * k, r.pick([P.white, P.pink, P.rose, P.cream]), { sw: 0.6 })) + path(`M${x - 12 * k} ${y - 34 * k}q12 ${-6 * k} 24 0`, 'none', { sw: 1, stroke: P.green });
  else if (centre === 'lazy') s += ellipse(x, y - 2 * k, rx * 0.5, 4 * k, '#e8f0ee', { sw: 0.8, op: 0.8 }) + rep(4, i => ellipse(x - 12 * k + i * 8 * k, y - 4 * k, 4 * k, 1.8 * k, r.pick([P.orange, P.red, P.green, P.mustard]), { sw: 0.5 }));
  else if (centre === 'candles') s += rep(3, i => rect(x - 7 * k + i * 6 * k, y - (8 + i % 2 * 6) * k, 3.4 * k, (6 + i % 2 * 6) * k, P.white, { sw: 0.5 }) + ellipse(x - 5.3 * k + i * 6 * k, y - (10 + i % 2 * 6) * k, 1, 2, P.yellow, { sw: 0 }));
  else if (centre === 'balloon') s += line(x, y - 2 * k, x, y - 34 * k, { sw: 0.6 }) + circle(x, y - 40 * k, 6 * k, r.pick([P.pink, P.white, '#3ad0c0']), { sw: 0.8 }) + rect(x - 4 * k, y - 4 * k, 8 * k, 4 * k, P.steel, { sw: 0.5 });
  else if (centre === 'food') s += rep(5, i => ellipse(x - rx * 0.6 + i * rx * 0.3, y - 1 * k, 5 * k, 2 * k, r.pick([P.red, P.orange, P.green, P.cream, '#c86a5a']), { sw: 0.5 })) + rect(x + rx * 0.3, y - 14 * k, 3 * k, 12 * k, '#e8f0ee', { sw: 0.5 }) + rect(x - rx * 0.4, y - 12 * k, 4 * k, 10 * k, '#3a5a3a', { sw: 0.5 });
  return s;
}
// a banquet chair seen from behind or the side, with a cover and a sash bow
const coverChair = (x, sy, fy, cover, sash, k = 1) => rect(x - 11 * k, sy - 32 * k, 22 * k, 32 * k, cover, { sw: 1, rx: 4 * k }) + path(`M${x - 11 * k} ${sy}h${22 * k}l${2 * k} ${fy - sy}h${-26 * k}z`, cover, { sw: 1 }) + rect(x - 11 * k, sy - 18 * k, 22 * k, 5 * k, sash, { sw: 0.7 }) + path(`M${x} ${sy - 16 * k}l-5 6l5 -2l5 2z`, sash, { sw: 0.6 });
function banquet(c) {
  c.noTint = true;
  const r = c.r, K = HALL[c.opts.kind] || HALL.wedding;
  const o = def(c, { kind: 'wedding', sign: 'ANA & LUIS', cols: K.cols, wall: K.wall, monogram: '', lanterns: !!K.lanterns, cake: true, cloth: K.cloth, sash: K.sash });
  const FY = 168, cols = o.cols, gold = '#d9b46a';
  let back = rect(0, 0, 400, FY, o.wall, { sw: 0 });
  // walls: drapery columns, or mirrors for the Brighton Beach hall
  if (K.mirrors) back += rep(8, i => rect(i * 50 + 3, 16, 44, FY - 16, '#4a5a7a', { sw: 1 }) + line(i * 50 + 10, 24, i * 50 + 30, 90, { sw: 1.4, stroke: P.white, op: 0.4 }));
  else for (let x = 0; x < 400; x += 34) back += path(`M${x} 0q8 ${FY / 2} 0 ${FY}`, 'none', { sw: 1, stroke: mix(o.wall, INK, 0.15) });
  back += rect(0, 0, 400, 14, mix(o.wall, INK, 0.3), { sw: 0 }) + line(0, 14, 400, 14, { sw: 1.2, stroke: gold });
  // uplights along the walls
  for (const x of [20, 110, 290, 380]) back += poly([[x - 6, FY], [x + 6, FY], [x + 16, 20], [x - 16, 20]], cols[0], { sw: 0, op: 0.14 });
  // the backdrop and the arch over the dais
  const BX0 = 120, BX1 = 280;
  if (K.mandap) {
    back += rect(BX0 - 10, 40, BX1 - BX0 + 20, 12, P.red, { sw: 1.2 }) + rep(9, i => path(`M${BX0 - 10 + i * 20} 52q10 12 20 0`, cols[0], { sw: 0.8 }));
    for (const x of [BX0 - 4, BX1 + 4]) back += rect(x - 5, 52, 10, FY - 52, '#e8b830', { sw: 1.2 }) + rep(6, j => circle(x, 62 + j * 18, 4, j % 2 ? cols[0] : P.red, { sw: 0.6 }));
  }
  back += rect(BX0, 56, BX1 - BX0, FY - 56, mix(cols[2], P.white, 0.3), { sw: 1.2 }) + rep(8, i => path(`M${BX0 + i * 20} 56q6 ${(FY - 56) / 2} 0 ${FY - 56}`, 'none', { sw: 0.9, stroke: mix(cols[2], INK, 0.2) }));
  if (K.glyph) back += text(200, 116, K.glyph, { size: 46, fill: '#e8b830', font: 'serif' });
  back += text(200, K.glyph ? 76 : 88, o.sign, { size: fit(o.sign, BX1 - BX0 - 16, 15), fill: K.glyph ? '#e8b830' : mix(cols[0], INK, 0.35), font: "'Abril Fatface',Georgia,serif" });
  if (K.number) back += text(200, 128, K.number, { size: 40, fill: P.steel, font: "'Abril Fatface',Georgia,serif" }) + text(200, 128, K.number, { size: 40, fill: 'none', font: "'Abril Fatface',Georgia,serif" });
  if (K.arch === 'balloons') back += balloonArch(BX0 - 18, BX1 + 18, FY - 6, 128, cols, 1.25);
  else if (K.arch === 'flowers') back += balloonArch(BX0 - 10, BX1 + 10, FY - 6, 116, [P.white, cols[1], P.white, cols[3], '#9ac08a'], 0.85);
  else if (K.arch === 'marigold') back += balloonArch(BX0 - 18, BX1 + 18, FY - 6, 128, [cols[0], cols[3], P.red], 0.7);
  if (K.throne) back += rect(186, 74, 28, 70, gold, { sw: 1.3, rx: 10 }) + rect(190, 80, 20, 58, cols[0], { sw: 0.8, rx: 8 }) + path('M194 72l3 -8l3 6l3 -8l3 8l3 -6l3 8z', gold, { sw: 0.8 });
  // chandeliers or lanterns
  if (K.chandelier) back += chandelier(c, 62, 44) + chandelier(c, 338, 44);
  if (o.lanterns) for (const x of [30, 90, 310, 370]) back += line(x, 0, x, 22, { sw: 1 }) + ellipse(x, 36, 13, 15, P.red, { sw: 1.2 }) + rect(x - 7, 20, 14, 4, '#e8b830', { sw: 0.8 }) + rect(x - 7, 49, 14, 4, '#e8b830', { sw: 0.8 }) + line(x, 53, x, 62, { sw: 1.4, stroke: '#e8b830' });
  // floor: carpet at the sides, the dance floor in the middle with the monogram projected on it
  back += floor(FY, K.floor);
  back += poly([[150, FY], [250, FY], [330, 300], [70, 300]], K.floor === 'dark' ? '#3a3a44' : mix(P.white, P.cream, 0.4), { sw: 1.2 }) + shade(0, FY, 400, 0, 'tile', 0);
  for (let j = 1; j < 6; j++) { const y = FY + j * j * 4.4; back += line(150 - (y - FY) * 0.61, y, 250 + (y - FY) * 0.61, y, { sw: 0.6, op: 0.3 }); }
  for (let i = 1; i < 6; i++) back += line(150 + i * 100 / 6, FY, 70 + i * 260 / 6, 300, { sw: 0.6, op: 0.3 });
  const mono = o.monogram || String(o.sign).split(/[ &·]+/).filter(Boolean).map(w => w[0]).slice(0, 2).join('');
  if (mono) back += ellipse(200, 244, 48, 13, cols[0], { sw: 0, op: 0.25 }) + text(200, 250, mono, { size: 16, fill: mix(cols[0], INK, 0.2), op: 0.6, font: "'Abril Fatface',Georgia,serif" });
  // the dais and the head table
  back += rect(BX0 - 20, FY - 8, BX1 - BX0 + 40, 12, mix(cols[2], INK, 0.25), { sw: 1.2 });
  back += rect(BX0 + 2, 146, BX1 - BX0 - 4, 18, o.cloth, { sw: 1.2 }) + path(`M${BX0 + 2} 150q${(BX1 - BX0) / 4} 10 ${(BX1 - BX0) / 2 - 2} 0q${(BX1 - BX0) / 4} 10 ${(BX1 - BX0) / 2 - 2} 0`, 'none', { sw: 1.4, stroke: o.sash });
  back += rep(6, i => circle(BX0 + 8 + i * 4, 144, 4, r.pick([P.white, cols[1], cols[3]]), { sw: 0.5 })) + rep(6, i => circle(BX1 - 28 + i * 4, 144, 4, r.pick([P.white, cols[1], cols[3]]), { sw: 0.5 }));
  // the cake on its own table at the back left; a DJ at the back right
  if (o.cake) back += rect(70, 140, 34, 26, o.cloth, { sw: 1.1 }) + rect(76, 124, 22, 16, P.white, { sw: 1 }) + rect(79, 112, 16, 12, P.white, { sw: 1 }) + rect(82, 103, 10, 9, P.white, { sw: 1 }) + line(76, 132, 98, 132, { sw: 1.2, stroke: cols[0] }) + line(79, 118, 95, 118, { sw: 1.2, stroke: cols[0] }) + circle(87, 101, 2.2, cols[1], { sw: 0.5 });
  back += rect(300, 136, 50, 30, '#222', { sw: 1.2 }) + rect(306, 130, 38, 6, '#333', { sw: 0.8 }) + text(325, 155, 'DJ', { size: 10, fill: cols[0], font: "'Abril Fatface',Georgia,serif" }) + rect(354, 112, 20, 54, '#222', { sw: 1 }) + circle(364, 148, 7, '#3a3a3a', { sw: 0.7 });
  // far tables in the corners, near tables at the sides with their chairs
  const centre = o.kind === 'chinese' ? 'lazy' : o.kind === 'russian' ? 'food' : o.kind === 'sweet16' || o.kind === 'quince' ? 'balloon' : o.kind === 'indian' ? 'candles' : 'flowers';
  back += roundTable(r, 30, 186, 34, o.cloth, centre, 0.7) + roundTable(r, 370, 186, 34, o.cloth, centre, 0.7);
  if (amb(c)) back += coverChair(4, 196, 214, o.cloth, o.sash, 0.7) + coverChair(394, 196, 214, o.cloth, o.sash, 0.7);
  const seats = {};
  for (const [tx, sd] of [[54, 1], [346, -1]]) {
    back += coverChair(tx + sd * 4, 218, 258, o.cloth, o.sash, 1.05);
    back += roundTable(r, tx, 224, 50, o.cloth, centre, 1.05);
    back += coverChair(tx + sd * 64, 238, 276, o.cloth, o.sash, 1.1);
    seats[(sd > 0 ? 'left' : 'right') + '-table'] = { x: tx + sd * 4, y: 262, s: 1.52, seat: true, face: 0, cut: 222 };
    seats[(sd > 0 ? 'left' : 'right') + '-table-side'] = { x: tx + sd * 64 - sd * 4, y: 238 + 32 * 1.6, s: 1.6, seat: true, face: -sd };
  }
  return {
    back, front: '',
    slots: {
      left: { x: 126, y: 280, s: 1.86 }, center: { x: 200, y: 284, s: 1.9 }, right: { x: 274, y: 280, s: 1.86 },
      'back-left': { x: 150, y: 214, s: 1.42 }, 'back-center': { x: 200, y: 218, s: 1.45 }, 'back-right': { x: 250, y: 214, s: 1.42 },
      'head-table': { x: 176, y: 172, s: 1.14, seat: true, face: 0, cut: 146 }, 'head-table-2': { x: 224, y: 172, s: 1.14, seat: true, face: 0, cut: 146 },
      'on-dais': { x: 200, y: 170, s: 1.16, face: 0 }, 'at-cake': { x: 120, y: 190, s: 1.3, face: -1 }, 'dj-booth': { x: 325, y: 178, s: 1.08, cut: 136, face: 0 },
      'dance-floor': { x: 160, y: 250, s: 1.66 }, 'dance-floor-2': { x: 240, y: 252, s: 1.66 },
      ...seats,
    },
    crowd: [{ x: 140, y: 196, s: 1.28 }, { x: 260, y: 196, s: 1.28 }, { x: 110, y: 206, s: 1.36 }, { x: 290, y: 206, s: 1.36 }, { x: 175, y: 226, s: 1.5 }, { x: 228, y: 228, s: 1.52 }, { x: 140, y: 262, s: 1.74 }, { x: 262, y: 264, s: 1.76 }, { x: 22, y: 294, s: 1.98 }, { x: 380, y: 296, s: 2 }],
  };
}

// ---- 9. hotel lobby -------------------------------------------------------------------------
// kind: grand boutique airport budget business. Opts: sign, kind, wall, accent, clocks (world clocks over the
// desk), view (through the door), cart (luggage cart), board (flight board, airport)
const LOBBY = {
  grand: { wall: mix(P.cream, P.mustard, 0.25), accent: '#c9a24a', desk: P.woodDark, top: mix(P.white, P.gray, 0.3), floor: 'marble', chair: mix(P.red, P.plum, 0.3), chandelier: true, clocks: true, palms: true },
  boutique: { wall: mix(P.concrete, P.gray, 0.3), accent: '#ff7a5a', desk: '#3a3a3a', top: P.wood, floor: 'concrete', chair: P.mustard, plants: true, neon: true },
  airport: { wall: mix(P.sky, P.white, 0.55), accent: P.blue, desk: mix(P.navy, P.slate, 0.4), top: P.white, floor: 'bluecarpet', chair: P.slate, board: true },
  budget: { wall: mix(P.sand, P.cream, 0.5), accent: P.red, desk: mix(P.wood, P.sand, 0.3), top: P.white, floor: 'tile', chair: P.navy, plexi: true, rack: true },
  business: { wall: mix(P.wood, P.cream, 0.55), accent: P.teal, desk: mix(P.wood, P.woodDark, 0.5), top: P.white, floor: 'oak', chair: P.teal, slats: true },
};
function armchair(x, sy, fy, dir, col, k = 1) {
  const b = x - dir * 14 * k;
  return rect(b - 7 * k, sy - 40 * k, 14 * k, 44 * k, mix(col, INK, 0.1), { sw: 1.2, rx: 5 * k }) + rect(Math.min(b, x + dir * 16 * k), sy - 4 * k, 30 * k, 10 * k, col, { sw: 1.2, rx: 3 * k }) + rect(Math.min(b, x + dir * 16 * k), sy - 16 * k, 30 * k, 8 * k, mix(col, INK, 0.2), { sw: 1, rx: 3 * k }) + line(b, sy + 6 * k, b, fy, { sw: 2 * k }) + line(x + dir * 14 * k, sy + 6 * k, x + dir * 14 * k, fy, { sw: 2 * k });
}
function lobby(c) {
  c.noTint = true;
  const r = c.r, K = LOBBY[c.opts.kind] || LOBBY.grand;
  const o = def(c, { kind: 'grand', sign: 'THE CARLISLE', wall: K.wall, accent: K.accent, clocks: !!K.clocks, view: 'avenue', cart: true, board: !!K.board, langs: '' });
  const FY = 200, DX0 = 214, DX1 = 372, DT = 168;
  let back = rect(0, 0, 400, FY, o.wall, { sw: 0 });
  if (K.slats) back += rep(40, i => rect(i * 10 + 2, 0, 5, FY, mix(o.wall, P.woodDark, 0.25), { sw: 0 }));
  if (o.kind === 'grand') back += rep(5, i => rect(i * 84 + 4, 30, 6, FY - 30, mix(o.wall, P.white, 0.3), { sw: 1 }) + rect(i * 84, 26, 14, 6, o.accent, { sw: 0.8 })) + rect(0, 0, 400, 22, mix(o.wall, P.white, 0.2), { sw: 0 }) + shade(0, 0, 400, 22, 'cross', 0.3) + line(0, 22, 400, 22, { sw: 1.2, stroke: o.accent });
  else back += rect(0, 0, 400, 14, mix(o.wall, INK, 0.25), { sw: 0 }) + line(0, 14, 400, 14, { sw: 1.2 });
  // the entrance on the left: a revolving door or glass doors with the street
  back += rect(6, 44, 92, FY - 44, mix(o.accent, INK, 0.3), { sw: 1.4 }) + windowOn(c, 12, 50, 80, FY - 54, o.view, { mull: [0.5], sw: 1.8 });
  if (o.kind === 'grand') back += path(`M12 50Q52 34 92 50`, mix(o.accent, INK, 0.2), { sw: 1.2 }) + line(52, 50, 52, FY - 4, { sw: 2.6, stroke: o.accent }) + line(30, 56, 30, FY - 8, { sw: 1.6, stroke: o.accent, op: 0.8 }) + line(74, 56, 74, FY - 8, { sw: 1.6, stroke: o.accent, op: 0.8 });
  else back += rect(48, 110, 3, 26, P.steel, { sw: 0.6 }) + rect(54, 110, 3, 26, P.steel, { sw: 0.6 });
  // the wall behind the desk: the name, world clocks or a flight board, a key rack
  back += rect(DX0 - 6, 34, DX1 - DX0 + 12, 98, mix(o.wall, o.kind === 'grand' ? P.woodDark : INK, 0.3), { sw: 1.3 });
  if (K.neon) back += neon(c, (DX0 + DX1) / 2, 62, o.sign.toLowerCase(), o.accent, fit(o.sign, DX1 - DX0 - 10, 18), { font: "'Patrick Hand',sans-serif", glow: true });
  else back += text((DX0 + DX1) / 2, 60, o.sign, { size: fit(o.sign, DX1 - DX0 - 20, 15), fill: o.kind === 'grand' ? o.accent : P.white, ls: 2, font: "'Abril Fatface',Georgia,serif" });
  if (o.clocks) ['NEW YORK', 'LONDON', 'TOKYO'].forEach((n, i) => { const cx = DX0 + 34 + i * 45, cc = { ...c, t: ['midday', 'dusk', 'late'][(['late', 'dawn', 'morning', 'midday', 'afternoon', 'dusk', 'night'].indexOf(c.t) + i) % 3] }; back += clock(i === 0 ? c : cc, cx, 92, 11, o.accent) + text(cx, 115, n, { size: 5, fill: P.cream }); });
  else if (o.board) {
    back += rect(DX0 + 6, 72, DX1 - DX0 - 12, 54, '#111827', { sw: 1 }) + text(DX0 + 12, 82, 'JFK DEPARTURES', { size: 6, fill: P.yellow, anchor: 'start' });
    ['LHR 21:40 ON TIME', 'SDQ 22:05 BOARDING', 'KIN 22:30 DELAYED', 'DEL 23:55 ON TIME'].forEach((t, i) => { back += text(DX0 + 12, 93 + i * 9, t, { size: 6, fill: i === 2 ? '#ff7a5a' : P.white, anchor: 'start', font: 'monospace' }); });
  } else back += rep(12, i => rect(DX0 + 24 + (i % 6) * 20, 78 + Math.floor(i / 6) * 22, 12, 16, mix(P.wood, P.cream, 0.3), { sw: 0.7 }) + circle(DX0 + 30 + (i % 6) * 20, 88 + Math.floor(i / 6) * 22, 1.6, P.mustard, { sw: 0.4 }));
  if (o.langs) back += text((DX0 + DX1) / 2, 128, o.langs, { size: fit(o.langs, DX1 - DX0 - 10, 7), fill: P.cream });
  back += floor(FY, K.floor);
  if (K.floor === 'marble') back += rep(6, i => line(i * 80 - 40, FY, i * 120 - 160, 300, { sw: 0.7, op: 0.3 })) + poly([[150, FY + 30], [250, FY + 30], [280, 290], [120, 290]], mix(P.red, P.plum, 0.4), { sw: 1, op: 0.8 });
  // the front desk with its bell and screens
  back += rect(DX0, DT, DX1 - DX0, 6, K.top, { sw: 1.3, rx: 1.5 }) + rect(DX0 + 4, DT + 6, DX1 - DX0 - 8, FY + 14 - DT - 6, K.desk, { sw: 1.4 }) + shade(DX0 + 4, DT + 6, DX1 - DX0 - 8, FY + 8 - DT, o.kind === 'grand' ? 'vlines' : 'hatch', 0.25) + text((DX0 + DX1) / 2, DT + 26, o.kind === 'budget' ? 'RECEPTION · 前台' : 'RECEPTION', { size: 7, fill: o.kind === 'grand' ? o.accent : P.white, ls: 1.4 });
  back += circle(DX0 + 30, DT - 3, 4, '#d9b46a', { sw: 0.8 }) + rect(DX0 + 29, DT - 9, 2, 3, '#d9b46a', { sw: 0.4 }) + rect(DX1 - 56, DT - 22, 26, 18, '#222', { sw: 1 }) + rect(DX1 - 54, DT - 20, 22, 13, '#9fc0d8', { sw: 0.4 }) + rect(DX0 + 60, DT - 6, 16, 6, P.white, { sw: 0.6 });
  if (K.plexi) back += rect(DX0 + 6, DT - 52, DX1 - DX0 - 12, 50, '#d6ecef', { sw: 1.2, op: 0.35 }) + rect(DX0 + 6, DT - 52, DX1 - DX0 - 12, 50, 'none', { sw: 1.2 });
  // the lounge: two armchairs and a low table, plants or palms, a lamp
  back += armchair(96, 232, 262, 1, K.chair, 1.1) + armchair(178, 238, 268, -1, K.chair, 1.1);
  back += ellipse(138, 238, 22, 5, o.kind === 'grand' ? mix(P.white, P.gray, 0.3) : P.wood, { sw: 1.1 }) + line(126, 242, 124, 262, { sw: 2 }) + line(150, 242, 152, 262, { sw: 2 }) + rect(130, 228, 14, 8, P.white, { sw: 0.6 }) + rect(132, 229, 10, 2, o.accent, { sw: 0 });
  if (K.palms || K.plants) for (const [px, k] of [[200, 1], [392, 0.9]]) back += path(`M${px - 10 * k} ${FY}l3 ${-22 * k}h${14 * k}l3 ${22 * k}z`, K.palms ? '#c9a24a' : P.cream, { sw: 1.1 }) + rep(7, i => path(`M${px} ${FY - 22 * k}q${(-30 + i * 10) * k} ${-30 * k} ${(-36 + i * 12) * k} ${(-6 - (i % 2) * 14) * k}`, 'none', { sw: 3 * k, stroke: P.green }));
  if (K.rack) back += rect(108, 116, 34, 70, P.steel, { sw: 1.1 }) + rep(8, i => rect(111 + (i % 3) * 10, 120 + Math.floor(i / 3) * 22, 8, 18, r.pick([P.yellow, P.sky, P.pink, P.white, P.green]), { sw: 0.5 })) + text(125, 112, 'TOURS', { size: 6 });
  if (o.kind === 'grand') back += chandelier(c, 140, 52, 1.3);
  else back += pendant(c, 140, 40, o.accent, 22, 14) + pendant(c, 290, 22, o.accent, 18, 14);
  // the brass luggage cart by the desk, with suitcases
  let front = '';
  if (o.cart) {
    const lx = 386;
    back += path(`M${lx - 26} 270V196Q${lx} 178 ${lx + 26} 196V270`, 'none', { sw: 2.4, stroke: '#d9b46a' }) + rect(lx - 30, 268, 60, 6, '#b8922a', { sw: 1 }) + circle(lx - 24, 280, 4, '#222', { sw: 0.8 }) + circle(lx + 24, 280, 4, '#222', { sw: 0.8 });
    back += rect(lx - 24, 236, 26, 32, P.navy, { sw: 1.1, rx: 2 }) + rect(lx + 2, 244, 22, 24, P.red, { sw: 1.1, rx: 2 }) + rect(lx - 20, 222, 30, 14, P.wood, { sw: 1, rx: 2 }) + rect(lx - 12, 218, 12, 4, 'none', { sw: 1, rx: 2 });
  }
  return {
    back, front,
    slots: {
      left: { x: 112, y: 284, s: 1.88 }, center: { x: 210, y: 286, s: 1.9 }, right: { x: 296, y: 282, s: 1.88 },
      'back-left': { x: 120, y: 214, s: 1.45 }, 'back-center': { x: 196, y: 214, s: 1.45 }, 'back-right': { x: 270, y: 222, s: 1.5, face: 1 },
      'behind-desk': { x: 292, y: 206, s: 1.42, cut: DT + 1, face: 0 }, 'at-desk': { x: 250, y: 236, s: 1.56, face: 1 },
      'armchair-1': { x: 98, y: 232 + 32 * 1.5, s: 1.5, seat: true, face: 1 }, 'armchair-2': { x: 176, y: 238 + 32 * 1.5, s: 1.5, seat: true, face: -1 },
      'in-doorway': { x: 52, y: FY + 4, s: 1.4, face: 1 },
    },
    crowd: [{ x: 76, y: 206, s: 1.38 }, { x: 330, y: 206, s: 1.4, cut: DT + 1 }, { x: 200, y: 212, s: 1.42 }, { x: 30, y: 222, s: 1.48 }, { x: 352, y: 238, s: 1.6 }, { x: 220, y: 254, s: 1.68 }, { x: 40, y: 262, s: 1.74 }, { x: 150, y: 296, s: 2 }, { x: 330, y: 298, s: 2 }].filter(p => !p.cut),
  };
}

// ---- 10. karaoke room ---------------------------------------------------------------------------
// A private room: the lyrics screen on the back wall, couches down both sides, a low table of drinks.
// kind: neon gold retro ocean. Opts: sign (the room name on the door), kind, lyric (two lines), lang (en ko zh es tl),
// couch (colour), wall
const KTV = {
  neon: { wall: '#2a1a3e', couch: '#7a3ab0', trim: '#ff5ad8', floor: 'carpet', fcol: '#3a2050' },
  gold: { wall: '#5a1a1a', couch: '#c8a23a', trim: '#ffd34a', floor: 'carpet', fcol: '#4a1818' },
  retro: { wall: mix(P.wood, P.woodDark, 0.5), couch: P.orange, trim: P.mustard, floor: 'carpet', fcol: '#5a3a2a' },
  ocean: { wall: '#173a4a', couch: '#2ab0b0', trim: '#5ad2ff', floor: 'bluecarpet', fcol: null },
};
const LYRICS = {
  en: ['I will always love you', 'oh-oh-oh...'], ko: ['사랑해요 영원히', '내 마음 알잖아'], zh: ['月亮代表我的心', '你问我爱你有多深'],
  es: ['Y volver, volver, volver', 'a tus brazos otra vez'], tl: ['Sa iyo ang puso ko', 'ngayon at kailanman'],
};
function karaoke(c) {
  c.noTint = true;
  const r = c.r, K = KTV[c.opts.kind] || KTV.neon;
  const o = def(c, { kind: 'neon', sign: 'ROOM 7', lang: 'en', lyric: null, couch: K.couch, wall: K.wall });
  const ly = o.lyric || LYRICS[o.lang] || LYRICS.en, FY = 196;
  let back = rect(0, 0, 400, FY, o.wall, { sw: 0 }) + rep(30, () => { const x = r.range(0, 400), y = r.range(16, FY - 10); return path(`M${x} ${y - 3}l1 2l3 1l-3 1l-1 2l-1 -2l-3 -1l3 -1z`, mix(K.trim, o.wall, 0.5), { sw: 0 }); });
  back += rect(0, 0, 400, 12, mix(o.wall, INK, 0.4), { sw: 0 }) + line(0, 12, 400, 12, { sw: 1.2 }) + line(0, 15, 400, 15, { sw: 2.4, stroke: K.trim, op: 0.8 });
  // the screen with the song video and the lyrics
  const SX = 106, SY = 30, SW = 188, SH = 104;
  let v = rect(SX, SY, SW, SH, '#f0a070', { sw: 0 }) + rect(SX, SY + SH * 0.5, SW, SH * 0.5, '#5a7ab0', { sw: 0 }) + circle(SX + SW * 0.7, SY + SH * 0.5, 16, '#ffd38a', { sw: 0 }) + rect(SX, SY + SH * 0.5, SW, 3, '#ffd38a', { sw: 0, op: 0.6 });
  v += path(`M${SX + 40} ${SY + SH * 0.5}q4 -26 10 -30q6 4 4 30z`, '#2a2030', { sw: 0 }) + circle(SX + 47, SY + SH * 0.5 - 32, 5, '#2a2030', { sw: 0 }) + path(`M${SX + 60} ${SY + SH * 0.5}q4 -22 9 -26q6 4 3 26z`, '#2a2030', { sw: 0 }) + circle(SX + 65, SY + SH * 0.5 - 28, 4.6, '#2a2030', { sw: 0 });
  const done = r.range(0.3, 0.8), l1 = ly[0], l2 = ly[1] || '';
  const fs = fit(l1, SW - 16, 13);
  v += `<g stroke="${INK}" stroke-width="2.4" paint-order="stroke">` + text(SX + SW / 2, SY + SH - 26, l1, { size: fs, fill: P.white }) + text(SX + SW / 2, SY + SH - 10, l2, { size: fit(l2 || 'x', SW - 16, 11), fill: P.white }) + '</g>';
  v += c.clip(rect(SX + SW / 2 - l1.length * fs * 0.27, SY + SH - 40, l1.length * fs * 0.54 * done, 18, '#fff', { sw: 0 }), `<g stroke="${INK}" stroke-width="2.4" paint-order="stroke">` + text(SX + SW / 2, SY + SH - 26, l1, { size: fs, fill: '#5ad2ff' }) + '</g>');
  v += rect(SX + 6, SY + 6, 40, 8, '#0008', { sw: 0 }) + text(SX + 26, SY + 12.5, '♪ 03:12', { size: 6, fill: P.white });
  back += rect(SX - 6, SY - 6, SW + 12, SH + 12, '#111', { sw: 1.4, rx: 3 }) + c.clip(rect(SX, SY, SW, SH, '#fff', { sw: 0 }), v);
  // speakers, the disco light, the door with its little window
  for (const x of [80, 308]) back += rect(x, 40, 14, 26, '#1a1a1a', { sw: 1, rx: 2 }) + circle(x + 7, 56, 4, '#333', { sw: 0.6 });
  back += circle(200, 14, 6, '#c9ccd6', { sw: 1 }) + rep(8, i => circle(r.range(10, 390), r.range(20, FY - 20), r.range(2, 4), r.pick(['#ff5ad8', '#5ad2ff', '#ffd34a', '#5aff8a']), { sw: 0, op: 0.7 }));
  back += rect(344, 44, 48, FY - 44, mix(o.wall, INK, 0.3), { sw: 1.3 }) + rect(356, 56, 24, 30, '#9fb4c8', { sw: 1 }) + line(356, 71, 380, 71, { sw: 0.8 }) + rect(348, 124, 4, 14, P.steel, { sw: 0.6 }) + board(352, 96, 32, 10, o.sign, K.trim, INK, { size: 6 });
  if (o.kind === 'retro') back += shade(0, 16, 400, FY - 16, 'vlines', 0.35) + rep(3, i => circle(30 + i * 22, 130 + (i % 2) * 18, 9, '#1a1a1a', { sw: 1 }) + circle(30 + i * 22, 130 + (i % 2) * 18, 3, [P.red, P.yellow, P.sky][i], { sw: 0.5 }));
  if (o.kind === 'gold') for (const x of [62, 330]) back += line(x, 12, x, 20, { sw: 1 }) + ellipse(x, 30, 9, 11, P.red, { sw: 1.1 }) + rect(x - 5, 18, 10, 3, '#e8b830', { sw: 0.6 }) + rect(x - 5, 39, 10, 3, '#e8b830', { sw: 0.6 }) + line(x, 42, x, 50, { sw: 1.2, stroke: '#e8b830' });
  if (o.kind === 'ocean') back += rect(14, 116, 52, 34, '#5ab0d0', { sw: 1.3 }) + rect(14, 140, 52, 10, P.sand, { sw: 0 }) + rect(14, 116, 52, 34, 'none', { sw: 1.3 }) + path('M30 130q4 -4 8 0q-4 4 -8 0l-3 -3v6z', P.orange, { sw: 0.6 }) + path('M48 124q3 -3 6 0q-3 3 -6 0l-2 -2v4z', P.yellow, { sw: 0.5 }) + path('M22 150q2 -10 0 -16M58 150q-3 -8 0 -14', 'none', { sw: 1.4, stroke: P.green });
  back += rect(16, 60, 40, 40, '#111', { sw: 1.1 }) + text(36, 72, o.lang === 'ko' ? '메뉴' : o.lang === 'zh' ? '點歌' : 'MENU', { size: 7, fill: K.trim }) + rep(3, i => line(22, 80 + i * 6, 50, 80 + i * 6, { sw: 0.8, stroke: P.white, op: 0.6 }));
  back += floor(FY, K.floor, K.fcol);
  // couches down both sides, seen side-on, and the low table between
  const couch = (x0, x1, dir) => {
    const bx = dir > 0 ? x0 : x1;
    return rect(Math.min(x0, x1), 208, Math.abs(x1 - x0), 16, o.couch, { sw: 1.3, rx: 5 }) + rect(Math.min(x0, x1), 222, Math.abs(x1 - x0), 34, mix(o.couch, INK, 0.25), { sw: 1.3, rx: 3 }) + rect(bx - (dir > 0 ? 0 : 18), 150, 18, 106, mix(o.couch, INK, 0.1), { sw: 1.3, rx: 7 }) + rep(3, i => line(Math.min(x0, x1) + 30 + i * 30, 210, Math.min(x0, x1) + 30 + i * 30, 222, { sw: 0.8, op: 0.5 }));
  };
  back += couch(-6, 128, 1) + couch(406, 272, -1);
  back += rect(150, 226, 100, 8, '#1a1a1a', { sw: 1.2, rx: 2 }) + rect(158, 234, 84, 22, mix('#1a1a1a', K.trim, 0.1), { sw: 1.1 });
  back += rep(5, i => rect(158 + i * 16, 210 + (i % 2) * 4, 7, 14 - (i % 2) * 4, r.pick(['#e8f0ee', '#e9b54a', '#3f6a3a', '#7ab0d8']), { sw: 0.7, op: 0.9 })) + ellipse(222, 222, 14, 4, P.white, { sw: 0.8 }) + rep(6, i => circle(214 + i * 3.2, 220 - (i % 2) * 2, 2.4, r.pick([P.red, P.orange, '#a0e070', P.yellow]), { sw: 0.4 }));
  back += circle(244, 218, 6, 'none', { sw: 2, stroke: K.trim }) + rect(168, 222, 14, 3, '#333', { sw: 0.5 }) + (has('microphone') ? prop('microphone', 192, 225, 1.1) : '');
  return {
    back, front: '',
    slots: {
      left: { x: 150, y: 284, s: 1.88 }, center: { x: 200, y: 288, s: 1.9 }, right: { x: 250, y: 284, s: 1.88 },
      'back-left': { x: 150, y: 214, s: 1.42 }, 'back-center': { x: 200, y: 216, s: 1.44 }, 'back-right': { x: 250, y: 214, s: 1.42 },
      singer: { x: 200, y: 262, s: 1.74, face: 0 },
      'couch-left': { x: 46, y: 210 + 32 * 1.6, s: 1.6, seat: true, face: 1 }, 'couch-left-2': { x: 96, y: 210 + 32 * 1.6, s: 1.6, seat: true, face: 1 },
      'couch-right': { x: 354, y: 210 + 32 * 1.6, s: 1.6, seat: true, face: -1 }, 'couch-right-2': { x: 304, y: 210 + 32 * 1.6, s: 1.6, seat: true, face: -1 },
      'in-doorway': { x: 368, y: FY + 6, s: 1.38, face: -1 },
    },
    crowd: [{ x: 66, y: 210 + 32 * 1.6, s: 1.6, seat: true }, { x: 334, y: 210 + 32 * 1.6, s: 1.6, seat: true }, { x: 26, y: 210 + 32 * 1.6, s: 1.6, seat: true }, { x: 374, y: 210 + 32 * 1.6, s: 1.6, seat: true }, { x: 120, y: 210 + 32 * 1.6, s: 1.6, seat: true }, { x: 280, y: 210 + 32 * 1.6, s: 1.6, seat: true }, { x: 160, y: 206, s: 1.36 }, { x: 240, y: 206, s: 1.36 }, { x: 368, y: 206, s: 1.4 }],
  };
}

// ---- 11. hospital room, on a visit ------------------------------------------------------------
// Calm and ordinary: the bed side-on with its head raised, the patient sitting up under the blanket (the
// 'in-bed' slot is cut at the blanket), a visitor's chair, the window, the whiteboard, flowers and a card.
// kind: modern public community maternity pediatric. Opts: kind, wall, nurse (name on the whiteboard),
// goal, view, balloon (text on the foil balloon), shared (a drawn curtain and the next bed), bassinet, tv
const WARD = {
  modern: { wall: mix(P.sky, P.white, 0.6), trim: P.teal, floor: 'lino', blanket: P.white, view: 'water' },
  public: { wall: mix(P.sand, P.cream, 0.4), trim: P.blue, floor: 'terrazzo', blanket: mix(P.sky, P.white, 0.4), view: 'avenue', shared: true },
  community: { wall: mix(P.sage, P.white, 0.55), trim: P.green, floor: 'lino', blanket: P.white, view: 'brownstone' },
  maternity: { wall: mix(P.pink, P.white, 0.6), trim: P.rose, floor: 'lino', blanket: P.white, view: 'park', bassinet: true },
  pediatric: { wall: mix(P.yellow, P.white, 0.65), trim: P.orange, floor: 'lino', blanket: mix(P.sky, P.white, 0.3), view: 'park', murals: true },
};
function hospital(c) {
  c.noTint = true;
  const r = c.r, K = WARD[c.opts.kind] || WARD.modern;
  const o = def(c, { kind: 'modern', wall: K.wall, nurse: () => r.pick(['ROSA', 'KWAME', 'MEI', 'PATRICK', 'ANJALI', 'DENISE']), goal: () => r.pick(['WALK TWICE TODAY', 'SIT IN CHAIR FOR LUNCH', 'DISCHARGE TOMORROW?', 'REST & FLUIDS']), view: K.view, balloon: 'GET WELL', shared: !!K.shared, bassinet: !!K.bassinet, tv: true });
  const FY = 190;
  let back = rect(0, 0, 400, FY, o.wall, { sw: 0 }) + rect(0, 120, 400, 4, K.trim, { sw: 0.8 }) + rect(0, 0, 400, 12, P.white, { sw: 0 }) + shade(0, 0, 400, 12, 'tile', 0.3) + line(0, 12, 400, 12, { sw: 1.1 });
  if (K.murals) back += rep(4, i => circle(180 + i * 46, 150, 12, [P.orange, P.green, P.sky, P.pink][i], { sw: 0.9 }) + circle(176 + i * 46, 146, 1.4, INK, { sw: 0 }) + circle(184 + i * 46, 146, 1.4, INK, { sw: 0 }) + path(`M${176 + i * 46} 153q4 3 8 0`, 'none', { sw: 0.8 }));
  // the window with its blinds half up
  back += rect(4, 30, 74, 96, P.white, { sw: 1.3 }) + windowOn(c, 8, 34, 66, 88, o.view, { mull: [0.5], sw: 1.4 }) + rep(6, i => rect(8, 34 + i * 5, 66, 4, P.white, { sw: 0.5 })) + line(70, 64, 70, 100, { sw: 0.6 });
  // the wall behind the bed: oxygen and suction panel, the monitor on its arm, the whiteboard
  back += rect(92, 98, 66, 16, mix(P.white, P.gray, 0.3), { sw: 1 }) + circle(104, 106, 3, P.green, { sw: 0.6 }) + circle(116, 106, 3, P.white, { sw: 0.6 }) + rect(128, 102, 10, 8, P.steel, { sw: 0.5 });
  back += line(160, 60, 170, 76, { sw: 3, stroke: P.gray }) + rect(146, 36, 46, 30, '#222', { sw: 1.2, rx: 2 }) + rect(149, 39, 40, 24, '#0c1a14', { sw: 0.4 }) + path('M151 52h6l2 -5l3 9l2 -4h7l2 -4l3 7l2 -3h7', 'none', { sw: 0.9, stroke: '#5aff8a' }) + text(186, 46, '72', { size: 6, fill: '#5aff8a', anchor: 'end' }) + text(186, 61, '98%', { size: 5, fill: '#5ad2ff', anchor: 'end' });
  back += rect(222, 30, 96, 62, P.white, { sw: 1.3 }) + rect(222, 30, 96, 9, K.trim, { sw: 0.8 }) + text(270, 37, 'WELCOME', { size: 6, fill: P.white }) + text(226, 50, 'NURSE: ' + o.nurse, { size: 6.5, fill: P.blue, anchor: 'start', font: "'Patrick Hand',sans-serif" }) + text(226, 61, 'DOCTOR: DR. ' + r.pick(['OKAFOR', 'LEVINE', 'CHEN', 'REYES']), { size: 6, fill: P.red, anchor: 'start', font: "'Patrick Hand',sans-serif" }) + text(226, 72, 'GOAL: ' + o.goal, { size: fit('GOAL: ' + o.goal, 88, 6), fill: P.green, anchor: 'start', font: "'Patrick Hand',sans-serif" }) + rep(5, i => circle(232 + i * 9, 84, 3, ['#5ac05a', '#a0d05a', P.yellow, P.orange, P.red][i], { sw: 0.4 }));
  // the TV high in the corner, the hand sanitizer and the door with the curtain track
  if (o.tv) back += line(352, 12, 352, 22, { sw: 2 }) + rect(326, 22, 52, 32, '#222', { sw: 1.2, rx: 2 }) + rect(329, 25, 46, 26, '#4a7ab0', { sw: 0.4 }) + rect(332, 42, 40, 6, P.white, { sw: 0 }) + text(352, 47, r.pick(['COOKING', 'GAME SHOW', 'WEATHER']), { size: 4, fill: INK });
  back += rect(318, 70, 10, 16, P.white, { sw: 0.8, rx: 1 }) + rect(321, 86, 4, 3, P.steel, { sw: 0.4 });
  back += line(0, 18, 400, 18, { sw: 1.4, stroke: P.steel });
  back += rep(5, i => path(`M${368 + i * 7} 20q4 ${(FY - 30) / 2} 0 ${FY - 28}`, mix(K.trim, P.white, 0.55), { sw: 0.9 })) + rect(366, 20, 34, FY - 28, mix(K.trim, P.white, 0.55), { sw: 0, op: 0.5 });
  back += floor(FY, K.floor);
  // the next bed behind a drawn curtain, in a shared room
  if (o.shared) back += rep(6, i => path(`M${4 + i * 14} 20q5 ${(FY - 20) / 2} 0 ${FY - 14}`, mix(P.sky, P.white, 0.4), { sw: 0.9 })) + rect(0, 20, 88, FY - 14, mix(P.sky, P.white, 0.4), { sw: 0, op: 0.6 });
  // the bed: frame, wheels, raised head, pillow, the blanket over the legs, a rail, the call button
  const BX0 = 100, BX1 = 312, MT = 202;
  back += rect(BX0, MT + 8, BX1 - BX0, 12, P.steel, { sw: 1.2 }) + rect(BX0 - 6, MT - 30, 8, 82, mix(P.steel, P.white, 0.3), { sw: 1.1, rx: 2 }) + rect(BX1 - 2, MT - 14, 8, 66, mix(P.steel, P.white, 0.3), { sw: 1.1, rx: 2 });
  for (const wx of [BX0 + 14, BX1 - 14]) back += line(wx, MT + 20, wx, MT + 44, { sw: 2.4 }) + circle(wx, MT + 48, 5, '#333', { sw: 0.9 });
  back += rect(BX0, MT - 4, BX1 - BX0, 14, P.white, { sw: 1.1, rx: 3 });
  back += poly([[BX0 + 2, MT - 2], [BX0 + 30, MT - 2], [BX0 + 18, MT - 66], [BX0 - 4, MT - 70]], mix(P.white, P.gray, 0.25), { sw: 1.1 }) + path(`M${BX0 - 2} ${MT - 72}q14 -10 26 4l6 22q-14 6 -26 0z`, P.white, { sw: 1.1 });
  const blanket = path(`M${BX0 + 40} ${MT + 10}V${MT - 10}Q${BX0 + 60} ${MT - 16} ${BX0 + 110} ${MT - 12}Q${BX0 + 150} ${MT - 22} ${BX0 + 170} ${MT - 10}Q${BX1 - 6} ${MT - 6} ${BX1} ${MT + 10}Z`, o.wall === K.wall ? K.blanket : P.white, { sw: 1.3 }) + line(BX0 + 44, MT - 6, BX1 - 6, MT - 2, { sw: 1.8, stroke: K.trim, op: 0.7 });
  back += blanket + rect(BX0 + 120, MT + 2, 80, 10, mix(P.steel, P.white, 0.3), { sw: 1, rx: 4 }) + line(BX0 + 130, MT + 6, BX0 + 190, MT + 6, { sw: 0.8, op: 0.4 });
  back += path(`M${BX0 + 6} ${MT - 30}q-14 20 -8 50`, 'none', { sw: 1, stroke: P.gray }) + rect(BX0 - 6, MT + 18, 8, 12, P.white, { sw: 0.8, rx: 2 }) + circle(BX0 - 2, MT + 22, 2, P.red, { sw: 0.3 });
  // the IV pole at the head of the bed
  back += has('iv-pole') ? prop('iv-pole', 84, 262, 1.15) : line(84, 262, 84, 140, { sw: 2.4, stroke: P.steel }) + rect(76, 140, 16, 22, '#e8f0f4', { sw: 0.8, rx: 3 });
  // the overbed table with lunch and the get-well things; a foil balloon tied to the rail
  back += rect(250, 172, 56, 6, mix(P.wood, P.sand, 0.4), { sw: 1.1 }) + line(300, 178, 300, 252, { sw: 2.2, stroke: P.steel }) + line(284, 252, 316, 252, { sw: 2.4, stroke: P.steel });
  back += rect(254, 162, 30, 10, P.cream, { sw: 0.8, rx: 1 }) + ellipse(262, 162, 5, 2, '#d84a5a', { sw: 0.5 }) + rect(286, 156, 8, 16, '#d8eef0', { sw: 0.7, op: 0.9 }) + line(292, 156, 295, 148, { sw: 0.8, stroke: P.pink });
  back += (has('flowers') ? prop('flowers', 330, 210, 1.1) : '') + path('M322 206l14 -18l12 18z', P.white, { sw: 0.9 }) + text(335, 202, '♥', { size: 6, fill: P.red });
  // the windowsill shelf for the flowers and card
  back += rect(316, 210, 42, 4, P.white, { sw: 0.9 }) + rect(318, 214, 38, 50, mix(P.wood, P.sand, 0.5), { sw: 1.1 }) + line(318, 238, 356, 238, { sw: 0.8 });
  const BLX = 204;
  if (o.balloon) back += line(BX0 + 30, MT - 40, BLX, 92, { sw: 0.7 }) + path(`M${BLX} 92c-16 0 -22 -20 -10 -32c6 -6 10 -2 10 2c0 -4 4 -8 10 -2c12 12 6 32 -10 32z`, K.trim, { sw: 1.1 }) + text(BLX, 76, String(o.balloon).split(' ')[0], { size: 5, fill: P.white }) + text(BLX, 83, String(o.balloon).split(' ').slice(1).join(' '), { size: fit(String(o.balloon).split(' ').slice(1).join(' ') || 'x', 24, 5), fill: P.white });
  // a bassinet by the bed in the maternity room
  if (o.bassinet) back += rect(28, 214, 54, 24, '#e8f4f8', { sw: 1.2, rx: 4, op: 0.9 }) + rect(32, 222, 46, 10, P.pink, { sw: 0.6, rx: 3 }) + circle(40, 222, 5, '#f3d3b8', { sw: 0.7 }) + path('M36 219q4 -5 8 0', mix(P.pink, P.white, 0.3), { sw: 0.6 }) + line(55, 238, 55, 262, { sw: 2.2, stroke: P.steel }) + line(38, 262, 72, 262, { sw: 2.2, stroke: P.steel });
  // the visitor's chair at the foot
  back += armchair(348, 230, 282, -1, mix(K.trim, P.dark, 0.25), 1.1);
  return {
    back, front: '',
    slots: {
      left: { x: 96, y: 286, s: 1.86 }, center: { x: 200, y: 288, s: 1.9 }, right: { x: 296, y: 286, s: 1.88 },
      'back-left': { x: 60, y: 214, s: 1.42 }, 'back-center': { x: 216, y: 228, s: 1.5, face: -1 }, 'back-right': { x: 360, y: 210, s: 1.4, face: -1 },
      'in-bed': { x: BX0 + 22, y: MT + 32 * 1.42, s: 1.42, seat: true, face: 1, cut: MT - 8 },
      'visitor-chair': { x: 348, y: 230 + 32 * 1.55, s: 1.55, seat: true, face: -1 },
      'bedside': { x: 236, y: 252, s: 1.66, face: -1 }, 'at-window': { x: 40, y: 236, s: 1.56, face: 2 },
    },
    crowd: [{ x: 386, y: 206, s: 1.38 }, { x: 40, y: 226, s: 1.5 }, { x: 260, y: 262, s: 1.74 }, { x: 140, y: 276, s: 1.82 }, { x: 360, y: 296, s: 2 }],
  };
}

// ---- 12. rooftop bar ------------------------------------------------------------------------------
// Outdoors: the sky and a skyline across the water, a glass railing, string lights, a bar on the right,
// a low sofa on the left. Opts: sign, skyline (midtown downtown brooklyn queens harlem), water, bridge
// ([from, to] as fractions of the width), statue (the harbor statue, small), towers (water towers in front),
// deck (wood or tile), heaters, accent
function rooftop(c) {
  const r = c.r;
  const o = def(c, { sign: 'SKY BAR', skyline: 'midtown', water: true, bridge: null, statue: false, towers: false, deck: 'wood', heaters: c.wx === 'snow' || c.wx === 'gray', accent: P.teal });
  const HZ = 168, after = c.dark || c.dim;
  let back = sky(c, 0, 0, 400, HZ, { skyline: false });
  // the far shore
  back += skyline(c, 0, 40, 400, HZ - 40 - (o.water ? 22 : 0), o.skyline, { bridge: o.bridge });
  if (o.water) {
    back += rect(0, HZ - 22, 400, 22, c.dark ? '#1c2640' : mix(P.sea, P.blue, 0.35), { sw: 0 });
    for (let i = 0; i < 6; i++) back += line(r.range(0, 380), HZ - r.range(4, 18), r.range(0, 400), HZ - r.range(4, 18), { sw: 0.8, stroke: c.dark ? '#ffe9a0' : P.white, op: 0.5 });
    if (o.statue) back += rect(296, HZ - 30, 8, 10, '#5a8a80', { sw: 0.6 }) + path(`M298 ${HZ - 30}l1 -12l2 0l1 12z`, '#5a8a80', { sw: 0.6 }) + line(301, HZ - 42, 303, HZ - 48, { sw: 1, stroke: '#5a8a80' }) + circle(303, HZ - 49, 1.2, P.glow, { sw: 0 });
    if (r.chance(0.6)) { const bx = r.range(40, 300); back += path(`M${bx} ${HZ - 8}h30l-4 5h-22z`, P.white, { sw: 0.7 }) + rect(bx + 8, HZ - 13, 12, 5, c.dark ? P.glow : P.orange, { sw: 0.6 }); }
  }
  // water towers on the roofs right in front, for a Manhattan roof
  if (o.towers) for (const [tx, k] of [[60, 1], [330, 0.8]]) back += rect(tx - 30 * k, HZ - 10, 60 * k, 10, mix(P.brick, P.dark, 0.3), { sw: 1 }) + line(tx - 10 * k, HZ - 10, tx - 12 * k, HZ - 34 * k, { sw: 1.2 }) + line(tx + 10 * k, HZ - 10, tx + 12 * k, HZ - 34 * k, { sw: 1.2 }) + rect(tx - 14 * k, HZ - 62 * k, 28 * k, 28 * k, mix(P.wood, P.dark, 0.3), { sw: 1.1 }) + shade(tx - 14 * k, HZ - 62 * k, 28 * k, 28 * k, 'vlines', 0.5) + poly([[tx - 16 * k, HZ - 62 * k], [tx, HZ - 74 * k], [tx + 16 * k, HZ - 62 * k]], mix(P.wood, P.dark, 0.5), { sw: 1 });
  // the parapet and the glass railing
  back += rect(0, HZ, 400, 30, mix(P.brick, P.sand, 0.3), { sw: 1.3 }) + shade(0, HZ, 400, 30, 'brick', 0.4) + rect(0, HZ - 2, 400, 4, P.concrete, { sw: 1 });
  back += rect(0, HZ - 36, 400, 36, '#d6ecef', { sw: 0, op: 0.22 }) + line(0, HZ - 36, 400, HZ - 36, { sw: 2, stroke: P.steel }) + rep(6, i => line(i * 80 + 10, HZ - 36, i * 80 + 10, HZ, { sw: 1.4, stroke: P.steel }));
  // the deck
  const DY = HZ + 30;
  const dcol = o.deck === 'tile' ? mix(P.concrete, P.white, 0.2) : mix(P.wood, P.sand, 0.35);
  back += rect(0, DY, 400, 300 - DY, c.wx === 'snow' ? mix(dcol, '#f2f4f3', 0.7) : c.wx === 'rain' ? mix(dcol, P.slate, 0.2) : dcol, { sw: 0 }) + shade(0, DY, 400, 300 - DY, o.deck === 'tile' ? 'tile' : 'planks', 0.4) + line(0, DY, 400, DY, { sw: 1.4 });
  if (c.wx === 'rain') back += rep(5, () => ellipse(r.range(20, 380), r.range(DY + 10, 290), r.range(12, 26), 2.4, '#c9d4d8', { sw: 0, op: 0.7 }));
  // string lights over the deck: lit after dark
  for (const [x0, y0, x1, y1] of [[-10, 18, 410, 30], [-10, 40, 410, 24]]) {
    let st = path(`M${x0} ${y0}Q200 ${(y0 + y1) / 2 + 26} ${x1} ${y1}`, 'none', { sw: 0.9 });
    let bl = '';
    for (let i = 1; i < 16; i++) { const t = i / 16, bx = (1 - t) * (1 - t) * x0 + 2 * t * (1 - t) * 200 + t * t * x1, by = (1 - t) * (1 - t) * y0 + 2 * t * (1 - t) * ((y0 + y1) / 2 + 26) + t * t * y1; bl += circle(bx, by + 3.4, 2.4, after ? P.glow : P.cream, { sw: 0.7 }); }
    back += st + bl;
    if (after) { c.lit(bl); }
  }
  // the bar on the right, its sign and the shelf of bottles
  const BX0 = 300, BT = 214;
  back += rect(BX0 + 6, 120, 100, 4, P.woodDark, { sw: 1 }) + bottles(r, BX0 + 8, 400, 120, 0.85) + rect(BX0 + 10, 92, 86, 18, mix(o.accent, INK, 0.2), { sw: 1.2 }) + text(BX0 + 53, 105, o.sign, { size: fit(o.sign, 80, 11), fill: P.white, ls: 1, font: "'Abril Fatface',Georgia,serif" });
  if (after) c.lit(text(BX0 + 53, 105, o.sign, { size: fit(o.sign, 80, 11), fill: P.glow, ls: 1, font: "'Abril Fatface',Georgia,serif" }));
  back += line(BX0 + 12, 110, BX0 + 12, 124, { sw: 1.4 }) + line(BX0 + 94, 110, BX0 + 94, 124, { sw: 1.4 });
  const barFront = rect(BX0, BT, 110, 6, P.woodDark, { sw: 1.3 }) + rect(BX0 + 4, BT + 6, 106, 56, mix(o.accent, P.dark, 0.45), { sw: 1.4 }) + shade(BX0 + 4, BT + 6, 106, 56, 'vlines', 0.3) + rect(BX0 + 20, BT - 12, 7, 12, '#e8f0ee', { sw: 0.7 }) + rect(BX0 + 22, BT - 9, 3, 6, P.orange, { sw: 0 }) + path(`M${BX0 + 40} ${BT}l-4 -12h12l-4 12z`, '#e8f0ee', { sw: 0.7 }) + circle(BX0 + 42, BT - 10, 2, P.green, { sw: 0.4 });
  back += barFront;
  // planters and a low sofa with a table on the left
  for (const px of [20, 262]) back += rect(px - 16, DY - 14, 32, 22, P.dark, { sw: 1.1 }) + rep(5, i => path(`M${px} ${DY - 14}q${-14 + i * 7} -18 ${-16 + i * 8} -30`, 'none', { sw: 2.4, stroke: c.wx === 'snow' ? mix(P.green, P.white, 0.5) : P.green }));
  back += rect(30, 222, 92, 14, mix(o.accent, P.white, 0.25), { sw: 1.2, rx: 4 }) + rect(26, 200, 100, 24, mix(o.accent, P.dark, 0.1), { sw: 1.2, rx: 5 }) + rect(28, 236, 96, 18, P.dark, { sw: 1.1 }) + rect(140, 244, 44, 6, P.woodDark, { sw: 1 }) + line(146, 250, 146, 266, { sw: 2 }) + line(178, 250, 178, 266, { sw: 2 }) + path('M154 244l-2 -9h8l-2 9z', '#e8f0ee', { sw: 0.6 }) + rect(164, 236, 6, 8, '#e9b54a', { sw: 0.6 });
  if (o.heaters) for (const hx of [230]) { back += line(hx, DY + 50, hx, DY - 40, { sw: 2.4, stroke: P.steel }) + path(`M${hx - 16} ${DY - 40}h32l-8 -8h-16z`, P.steel, { sw: 1 }) + ellipse(hx, DY + 52, 12, 3, P.steel, { sw: 1 }) + rect(hx - 4, DY - 30, 8, 14, P.orange, { sw: 0.6 }); if (after) c.lit(rect(hx - 4, DY - 30, 8, 14, P.orange, { sw: 0.6 })); }
  const front = precip(c);
  return {
    back, front,
    slots: {
      left: { x: 112, y: 284, s: 1.88 }, center: { x: 200, y: 286, s: 1.9 }, right: { x: 270, y: 282, s: 1.88 },
      'back-left': { x: 150, y: 216, s: 1.42 }, 'back-center': { x: 200, y: 218, s: 1.44 }, 'back-right': { x: 246, y: 216, s: 1.42 },
      'at-railing': { x: 190, y: 206, s: 1.36, face: 2 }, 'at-railing-2': { x: 240, y: 206, s: 1.36, face: 2 },
      'behind-bar': { x: 356, y: 270, s: 1.62, cut: BT + 1, face: -1 }, 'at-bar': { x: 288, y: 254, s: 1.66, face: 1 },
      sofa: { x: 52, y: 222 + 32 * 1.55, s: 1.55, seat: true, face: 1 }, 'sofa-2': { x: 100, y: 222 + 32 * 1.55, s: 1.55, seat: true, face: 1 },
    },
    crowd: [{ x: 240, y: 206, s: 1.34 }, { x: 90, y: 208, s: 1.36 }, { x: 286, y: 212, s: 1.38 }, { x: 160, y: 224, s: 1.48 }, { x: 72, y: 222 + 32 * 1.55, s: 1.55, seat: true }, { x: 232, y: 244, s: 1.62 }, { x: 140, y: 268, s: 1.8 }, { x: 386, y: 292, s: 1.98 }, { x: 20, y: 296, s: 2 }],
  };
}

export const bases = {
  'neighborhood-bar': { label: 'Neighbourhood bar or tavern', draw: bar },
  'dance-club': { label: 'Dance floor or club', draw: club },
  'music-room': { label: 'Small music venue or jazz club', draw: musicRoom },
  'movie-theater': { label: 'Movie theater, the audience seen from the screen', draw: cinema },
  'bowling-arcade': { label: 'Bowling alley or arcade', draw: bowling },
  gym: { label: 'Gym or boxing gym', draw: gym },
  'dance-studio': { label: 'Dance or yoga studio', draw: studio },
  'banquet-hall': { label: 'Banquet hall: wedding, quinceañera, sweet sixteen', draw: banquet },
  'hotel-lobby': { label: 'Hotel lobby', draw: lobby },
  'karaoke-room': { label: 'Karaoke room', draw: karaoke },
  'hospital-room': { label: 'Hospital room, visiting hours', draw: hospital },
  'rooftop-bar': { label: 'Rooftop bar with a skyline', draw: rooftop },
};
export const locations = [
  { id: 'bay-ridge-irish-bar', name: "Irish bar on Third Avenue", hood: 'Bay Ridge', borough: 'Brooklyn', base: 'neighborhood-bar',
    opts: { kind: 'irish', sign: "MULCAHY'S", neon: ['IRISH WHISKEY', 'OPEN'], tv: 'soccer', view: 'avenue', special: 'TRIVIA TUES·WINGS $1' }, tags: ['bar', 'nightlife', 'irish'] },
  { id: 'woodside-irish-pub', name: 'Pub under the 7 train', hood: 'Woodside', borough: 'Queens', base: 'neighborhood-bar',
    opts: { kind: 'irish', wall: '#5e2a28', sign: 'THE DONEGAL ROSE', neon: ['FULL IRISH', 'OPEN 8AM'], tv: 'football', tvs: 2, jukebox: 'digital', darts: false, view: 'el', special: 'BREAKFAST ALL DAY·€ & $ WELCOME' }, tags: ['bar', 'irish', 'breakfast'] },
  { id: 'greenpoint-polish-bar', name: 'Polish bar on Nassau Avenue', hood: 'Greenpoint', borough: 'Brooklyn', base: 'neighborhood-bar',
    opts: { kind: 'polish', sign: 'POD ORŁEM', neon: ['PIWO', 'OTWARTE'], tv: 'soccer', view: 'brownstone', special: 'ŻUREK DZIŚ·PIWO $5' }, tags: ['bar', 'polish'] },
  { id: 'washington-heights-lounge', name: 'Bar on St. Nicholas Avenue', hood: 'Washington Heights', borough: 'Manhattan', base: 'neighborhood-bar',
    opts: { kind: 'dominican', sign: 'EL RINCÓN DE LA 181', neon: ['CERVEZA FRÍA', 'BACHATA'], tv: 'baseball', tvs: 2, view: 'avenue', special: 'JUEVES·DOMINÓ' }, tags: ['bar', 'dominican', 'nightlife'] },
  { id: 'throggs-neck-tavern', name: 'Old tavern on East Tremont', hood: 'Throggs Neck', borough: 'Bronx', base: 'neighborhood-bar',
    opts: { kind: 'tavern', sign: "KEARNEY'S · EST. 1934", neon: ['TAVERN', 'COLD BEER'], tv: 'baseball', flag: 'usa', view: 'avenue', special: 'FISH FRY FRIDAY·CASH ONLY' }, tags: ['bar', 'old-timers'] },
  { id: 'east-village-dive', name: 'Dive bar on Avenue A', hood: 'East Village', borough: 'Manhattan', base: 'neighborhood-bar',
    opts: { kind: 'dive', sign: 'THE BLUE RAT', neon: ['BEER', 'OPEN TIL 4'], tv: 'hockey', view: 'brownstone', stools: 3, special: 'BEER & A SHOT·NO ATM' }, tags: ['bar', 'dive', 'nightlife'] },
  { id: 'great-kills-sports-bar', name: 'Sports bar on Hylan Boulevard', hood: 'Great Kills', borough: 'Staten Island', base: 'neighborhood-bar',
    opts: { kind: 'sports', sign: 'HYLAN HALFTIME', neon: ['GAME DAY', 'WINGS'], tv: 'football', tvs: 3, view: 'avenue', special: 'SUNDAY TICKET·50¢ WINGS' }, tags: ['bar', 'sports'] },
  { id: 'bushwick-warehouse-party', name: 'Warehouse dance night off Morgan Avenue', hood: 'Bushwick', borough: 'Brooklyn', base: 'dance-club',
    opts: { kind: 'warehouse', sign: 'NO SLEEP TIL', booth: 'DJ LUZ', floor: 'concrete' }, tags: ['club', 'nightlife', 'dance'] },
  { id: 'meatpacking-lounge', name: 'Lounge on Little West 12th', hood: 'Meatpacking District', borough: 'Manhattan', base: 'dance-club',
    opts: { kind: 'lounge', sign: 'VELOUR', booth: 'VELOUR', floor: 'wood' }, tags: ['club', 'nightlife', 'lounge'] },
  { id: 'fordham-salsa-club', name: 'Salsa and bachata club on Fordham Road', hood: 'Fordham', borough: 'Bronx', base: 'dance-club',
    opts: { kind: 'latin', sign: 'NOCHE DE SALSA', booth: 'LA ZONA', flags: ['pr', 'dr', 'mexico'] }, tags: ['club', 'salsa', 'dance'] },
  { id: 'ridgewood-disco', name: 'Queer disco night on Myrtle Avenue', hood: 'Ridgewood', borough: 'Queens', base: 'dance-club',
    opts: { kind: 'disco', sign: 'GLITTERBOX', booth: '♥ DISCO ♥' }, tags: ['club', 'disco', 'queer', 'dance'] },
  { id: 'flatbush-soundsystem', name: 'Soca and dancehall fete on Church Avenue', hood: 'Flatbush', borough: 'Brooklyn', base: 'dance-club',
    opts: { kind: 'soundsystem', sign: 'FETE TONIGHT', booth: 'KING SELECTA', flags: ['jamaica', 'trinidad', 'guyana'] }, tags: ['club', 'caribbean', 'dance'] },
  { id: 'jackson-heights-bhangra', name: 'Bhangra and Bollywood night on 74th Street', hood: 'Jackson Heights', borough: 'Queens', base: 'dance-club',
    opts: { kind: 'desi', sign: 'BHANGRA NIGHT', booth: 'DJ RANI' }, tags: ['club', 'south-asian', 'dance'] },
  { id: 'harlem-jazz-club', name: 'Jazz club on Lenox Avenue', hood: 'Harlem', borough: 'Manhattan', base: 'music-room',
    opts: { kind: 'jazz', sign: 'THE BLUE LANTERN' }, tags: ['music', 'jazz', 'nightlife'] },
  { id: 'west-village-jazz-cellar', name: 'Basement jazz room on Seventh Avenue South', hood: 'West Village', borough: 'Manhattan', base: 'music-room',
    opts: { kind: 'basement', sign: 'JAZZ' }, tags: ['music', 'jazz', 'basement'] },
  { id: 'lower-east-side-rock-club', name: 'Rock club on Ludlow Street', hood: 'Lower East Side', borough: 'Manhattan', base: 'music-room',
    opts: { kind: 'rock', sign: 'THE PIT' }, tags: ['music', 'rock', 'nightlife'] },
  { id: 'st-george-open-mic', name: 'Coffeehouse open mic on Bay Street', hood: 'St. George', borough: 'Staten Island', base: 'music-room',
    opts: { kind: 'folk', sign: 'FERRY LIGHTS COFFEEHOUSE' }, tags: ['music', 'open-mic', 'coffee'] },
  { id: 'mott-haven-latin-jazz', name: 'Latin jazz night on Alexander Avenue', hood: 'Mott Haven', borough: 'Bronx', base: 'music-room',
    opts: { kind: 'latin', sign: 'CLUB TUMBAO · LATIN JAZZ' }, tags: ['music', 'latin-jazz', 'salsa'] },
  { id: 'williamsburg-indie-room', name: 'Back room on Grand Street', hood: 'Williamsburg', borough: 'Brooklyn', base: 'music-room',
    opts: { kind: 'rock', sign: 'THE GOOD ROOM', wall: '#2a2f3a', amps: true, drums: true, tables: false, floor: 'concrete' }, tags: ['music', 'indie'] },
  { id: 'grand-concourse-movie-palace', name: 'Old movie palace on the Grand Concourse', hood: 'Fordham', borough: 'Bronx', base: 'movie-theater',
    opts: { kind: 'palace', sign: 'THE ROYALE · 1929' }, tags: ['movies', 'historic'] },
  { id: 'kips-bay-multiplex', name: 'Multiplex on Second Avenue', hood: 'Kips Bay', borough: 'Manhattan', base: 'movie-theater',
    opts: { kind: 'multiplex', sign: 'THEATER 7' }, tags: ['movies'] },
  { id: 'astoria-screening-room', name: 'Repertory screening room near Steinway Street', hood: 'Astoria', borough: 'Queens', base: 'movie-theater',
    opts: { kind: 'arthouse', sign: 'CINEMA KASTRO · REPERTORY' }, tags: ['movies', 'arthouse'] },
  { id: 'new-springville-recliners', name: 'Recliner multiplex off Richmond Avenue', hood: 'New Springville', borough: 'Staten Island', base: 'movie-theater',
    opts: { kind: 'recliner', sign: 'AUDITORIUM 4 · RECLINERS' }, tags: ['movies', 'mall'] },
  { id: 'harlem-125th-cinema', name: 'Cinema on 125th Street, lights up before the show', hood: 'Harlem', borough: 'Manhattan', base: 'movie-theater',
    opts: { kind: 'multiplex', sign: 'SCREEN 3', seat: '#7a2a5a', wall: '#2a1e34', lights: 'up' }, tags: ['movies'] },
  { id: 'park-slope-two-screen', name: 'Neighbourhood two-screen on Seventh Avenue', hood: 'Park Slope', borough: 'Brooklyn', base: 'movie-theater',
    opts: { kind: 'arthouse', sign: 'THE SLOPE · SCREEN 2', seat: '#2f5a4a', wall: '#22282a', popcorn: true }, tags: ['movies', 'family'] },
  { id: 'mill-basin-bowl', name: 'Bowling alley by Kings Plaza', hood: 'Mill Basin', borough: 'Brooklyn', base: 'bowling-arcade',
    opts: { kind: 'bowling', sign: 'MILL BASIN BOWL', palette: 'modern', cosmic: true, names: ['TASHA', 'MIKEY', 'ROSA', 'DEV'] }, tags: ['bowling', 'family', 'birthday'] },
  { id: 'new-dorp-lanes', name: 'League night at a Hylan Boulevard lanes', hood: 'New Dorp', borough: 'Staten Island', base: 'bowling-arcade',
    opts: { kind: 'bowling', sign: 'NEW DORP LANES · SINCE 1961', palette: 'retro', cosmic: false, names: ['SAL', 'DOT', 'RITCH', 'ANGIE'] }, tags: ['bowling', 'league'] },
  { id: 'pelham-bay-bowl', name: 'Bowling alley off Bruckner Boulevard', hood: 'Pelham Bay', borough: 'Bronx', base: 'bowling-arcade',
    opts: { kind: 'bowling', sign: 'STRIKE & SPARE', palette: 'borough', cosmic: true, names: ['JUNIOR', 'YESI', 'TONY', 'MARI'] }, tags: ['bowling'] },
  { id: 'coney-island-arcade', name: 'Arcade on Surf Avenue', hood: 'Coney Island', borough: 'Brooklyn', base: 'bowling-arcade',
    opts: { kind: 'arcade', sign: 'SURF AVENUE ARCADE', skee: true, claws: true, prizes: true }, tags: ['arcade', 'boardwalk', 'family'] },
  { id: 'flushing-game-center', name: 'Game center off Main Street', hood: 'Flushing', borough: 'Queens', base: 'bowling-arcade',
    opts: { kind: 'arcade', sign: 'MAIN ST GAME ZONE', lang: 'zh', skee: false, claws: true, prizes: true }, tags: ['arcade', 'teens'] },
  { id: 'hells-kitchen-arcade-bar', name: 'Retro arcade bar on Ninth Avenue', hood: "Hell's Kitchen", borough: 'Manhattan', base: 'bowling-arcade',
    opts: { kind: 'arcade', sign: 'EXTRA LIFE', skee: true, claws: false, prizes: false }, tags: ['arcade', 'bar', 'nightlife'] },
  { id: 'bensonhurst-iron-gym', name: 'Old-school weight room on 86th Street', hood: 'Bensonhurst', borough: 'Brooklyn', base: 'gym',
    opts: { kind: 'iron', sign: 'IRON TEMPLE', flag: 'italy' }, tags: ['gym', 'weights'] },
  { id: 'midtown-fitness-club', name: 'Lunch-hour fitness club on Madison Avenue', hood: 'Midtown', borough: 'Manhattan', base: 'gym',
    opts: { kind: 'sleek', sign: 'FORM · FITNESS', view: 'towers' }, tags: ['gym', 'office'] },
  { id: 'jamaica-rec-center-gym', name: 'Recreation center weight room', hood: 'Jamaica', borough: 'Queens', base: 'gym',
    opts: { kind: 'community', sign: 'JAMAICA REC CENTER', accent: P.green }, tags: ['gym', 'community', 'public'] },
  { id: 'long-island-city-crossfit', name: 'Garage gym under the Pulaski Bridge', hood: 'Long Island City', borough: 'Queens', base: 'gym',
    opts: { kind: 'crossfit', sign: 'BRIDGE BOX', slogan: 'WOD · 5 ROUNDS', view: 'el' }, tags: ['gym', 'crossfit'] },
  { id: 'brownsville-boxing-gym', name: 'Boxing gym on Pitkin Avenue', hood: 'Brownsville', borough: 'Brooklyn', base: 'gym',
    opts: { kind: 'boxing', sign: 'PITKIN AVENUE BOXING', posters: ['FRI · AMATEUR NIGHT', 'GOLDEN GLOVES · TRYOUTS'] }, tags: ['boxing', 'gym', 'youth'] },
  { id: 'hunts-point-boxing-club', name: 'Boxing club off Southern Boulevard', hood: 'Hunts Point', borough: 'Bronx', base: 'gym',
    opts: { kind: 'boxing', sign: 'SOUTHERN BLVD BOXING CLUB', wall: '#24405a', accent: P.blue, flag: 'pr', canvas: '#c9d6e0', ropes: [P.blue, P.white, P.red], slogan: 'DISCIPLINE · HEART' }, tags: ['boxing', 'gym'] },
  { id: 'tompkinsville-community-gym', name: 'Community gym on Victory Boulevard', hood: 'Tompkinsville', borough: 'Staten Island', base: 'gym',
    opts: { kind: 'community', sign: 'VICTORY COMMUNITY GYM', wall: mix(P.cream, P.sage, 0.3), accent: P.orange, left: 'treadmills', center: 'windows', right: 'bench', view: 'water' }, tags: ['gym', 'community'] },
  { id: 'upper-west-side-ballet', name: 'Ballet school on Broadway', hood: 'Upper West Side', borough: 'Manhattan', base: 'dance-studio',
    opts: { kind: 'ballet', sign: 'WEST END BALLET', schedule: ['BALLET I 4:00', 'POINTE 5:30', 'ADULT BARRE 7:00'] }, tags: ['dance', 'ballet', 'kids'] },
  { id: 'park-slope-yoga', name: 'Yoga studio over a shop on Fifth Avenue', hood: 'Park Slope', borough: 'Brooklyn', base: 'dance-studio',
    opts: { kind: 'yoga', sign: 'SLOPE YOGA', schedule: ['7AM VINYASA', '12PM GENTLE', '6PM PRENATAL', '8PM YIN'] }, tags: ['yoga', 'wellness'] },
  { id: 'harlem-hip-hop-studio', name: 'Hip-hop dance studio on Frederick Douglass Boulevard', hood: 'Harlem', borough: 'Manhattan', base: 'dance-studio',
    opts: { kind: 'hiphop', sign: 'UPTOWN MOVES', view: 'avenue', schedule: ['TEENS 4PM', 'HOUSE 6PM', 'BREAKING 7:30', 'CYPHER FRI'] }, tags: ['dance', 'hip-hop', 'teens'] },
  { id: 'jackson-heights-bharatanatyam', name: 'Classical Indian dance academy on 37th Avenue', hood: 'Jackson Heights', borough: 'Queens', base: 'dance-studio',
    opts: { kind: 'indian', sign: 'NRITYA ACADEMY', view: 'el', schedule: ['BHARATANATYAM SAT', 'KATHAK SUN', 'ARANGETRAM PREP'] }, tags: ['dance', 'south-asian', 'kids'] },
  { id: 'parkchester-salsa-school', name: 'Salsa school over the avenue', hood: 'Parkchester', borough: 'Bronx', base: 'dance-studio',
    opts: { kind: 'salsa', sign: 'SALSA PARKCHESTER', view: 'avenue', schedule: ['SALSA ON 2 TUE', 'BACHATA WED', 'SOCIAL FRI 9PM'] }, tags: ['dance', 'salsa'] },
  { id: 'eltingville-dance-academy', name: 'Kids dance academy before the recital', hood: 'Eltingville', borough: 'Staten Island', base: 'dance-studio',
    opts: { kind: 'kids', sign: 'ELTINGVILLE DANCE', view: 'avenue', schedule: ['TAP & BALLET 3-5', 'JAZZ 6-8', 'RECITAL JUNE 14!'] }, tags: ['dance', 'kids', 'recital'] },
  { id: 'flushing-banquet-hall', name: 'Wedding banquet on the second floor off Main Street', hood: 'Flushing', borough: 'Queens', base: 'banquet-hall',
    opts: { kind: 'chinese', sign: '陳 · 林 WEDDING', monogram: '囍' }, tags: ['wedding', 'banquet', 'chinese'] },
  { id: 'castle-hill-quinceanera', name: 'Quinceañera at a catering hall on Castle Hill Avenue', hood: 'Castle Hill', borough: 'Bronx', base: 'banquet-hall',
    opts: { kind: 'quince', sign: 'MIS XV · VALERIA', monogram: 'XV' }, tags: ['quinceañera', 'party', 'family'] },
  { id: 'south-shore-wedding', name: 'Wedding reception at a South Shore catering hall', hood: 'Huguenot', borough: 'Staten Island', base: 'banquet-hall',
    opts: { kind: 'wedding', sign: 'GINA & MICHAEL' }, tags: ['wedding', 'banquet'] },
  { id: 'brighton-beach-banquet', name: 'Birthday banquet in a Brighton Beach restaurant', hood: 'Brighton Beach', borough: 'Brooklyn', base: 'banquet-hall',
    opts: { kind: 'russian', sign: 'С ДНЁМ РОЖДЕНИЯ · 60', monogram: '60', cake: true }, tags: ['birthday', 'banquet', 'russian'] },
  { id: 'richmond-hill-wedding', name: 'Indo-Caribbean wedding reception on Liberty Avenue', hood: 'Richmond Hill', borough: 'Queens', base: 'banquet-hall',
    opts: { kind: 'indian', sign: 'PRIYA & DEVON', cake: false }, tags: ['wedding', 'indo-caribbean'] },
  { id: 'inwood-sweet-sixteen', name: 'Sweet sixteen in a party room on Broadway', hood: 'Inwood', borough: 'Manhattan', base: 'banquet-hall',
    opts: { kind: 'sweet16', sign: 'SWEET 16 · JAZMÍN', monogram: 'J' }, tags: ['sweet-sixteen', 'party', 'teens'] },
  { id: 'midtown-grand-hotel', name: 'Old grand hotel lobby off Park Avenue', hood: 'Midtown East', borough: 'Manhattan', base: 'hotel-lobby',
    opts: { kind: 'grand', sign: 'THE CARLISLE', view: 'towers' }, tags: ['hotel', 'travel', 'historic'] },
  { id: 'long-island-city-boutique-hotel', name: 'Boutique hotel by Court Square', hood: 'Long Island City', borough: 'Queens', base: 'hotel-lobby',
    opts: { kind: 'boutique', sign: 'The Ravel', view: 'el' }, tags: ['hotel', 'travel'] },
  { id: 'jamaica-airport-hotel', name: 'Airport hotel by the AirTrain', hood: 'Jamaica', borough: 'Queens', base: 'hotel-lobby',
    opts: { kind: 'airport', sign: 'JFK GATEWAY INN', view: 'avenue' }, tags: ['hotel', 'airport', 'travel'] },
  { id: 'flushing-budget-hotel', name: 'Small hotel on 39th Avenue', hood: 'Flushing', borough: 'Queens', base: 'hotel-lobby',
    opts: { kind: 'budget', sign: 'GOLDEN LOTUS HOTEL', langs: '欢迎 · 환영합니다 · WELCOME', cart: false }, tags: ['hotel', 'travel'] },
  { id: 'downtown-brooklyn-hotel', name: 'Business hotel on Flatbush Avenue Extension', hood: 'Downtown Brooklyn', borough: 'Brooklyn', base: 'hotel-lobby',
    opts: { kind: 'business', sign: 'FULTON HOUSE HOTEL', view: 'towers' }, tags: ['hotel', 'travel', 'business'] },
  { id: 'st-george-waterfront-hotel', name: 'Waterfront hotel by the ferry', hood: 'St. George', borough: 'Staten Island', base: 'hotel-lobby',
    opts: { kind: 'business', sign: 'HARBOR VIEW HOTEL', view: 'water', wall: mix(P.sky, P.cream, 0.5), accent: P.navy, clocks: false }, tags: ['hotel', 'travel', 'waterfront'] },
  { id: 'sunnyside-karaoke-room', name: 'Karaoke room over Queens Boulevard', hood: 'Sunnyside', borough: 'Queens', base: 'karaoke-room',
    opts: { kind: 'retro', sign: 'ROOM 3', lang: 'tl' }, tags: ['karaoke', 'nightlife', 'birthday'] },
  { id: 'koreatown-noraebang', name: 'Noraebang on West 32nd Street', hood: 'Koreatown', borough: 'Manhattan', base: 'karaoke-room',
    opts: { kind: 'neon', sign: 'ROOM 12', lang: 'ko' }, tags: ['karaoke', 'korean', 'nightlife'] },
  { id: 'flushing-ktv', name: 'KTV room on Prince Street', hood: 'Flushing', borough: 'Queens', base: 'karaoke-room',
    opts: { kind: 'gold', sign: '包廂 8', lang: 'zh' }, tags: ['karaoke', 'chinese'] },
  { id: 'sunset-park-ktv', name: 'KTV over Eighth Avenue', hood: 'Sunset Park', borough: 'Brooklyn', base: 'karaoke-room',
    opts: { kind: 'ocean', sign: 'ROOM 5', lang: 'zh', lyric: ['甜蜜蜜 你笑得甜蜜蜜', '好像花儿开在春风里'] }, tags: ['karaoke', 'chinese', 'family'] },
  { id: 'grand-concourse-karaoke', name: 'Birthday karaoke room off the Grand Concourse', hood: 'Concourse', borough: 'Bronx', base: 'karaoke-room',
    opts: { kind: 'neon', sign: 'SALA 2', lang: 'es', wall: '#3a1a2a', couch: '#c83a5a' }, tags: ['karaoke', 'birthday'] },
  { id: 'upper-east-side-hospital-room', name: 'Hospital room over the East River', hood: 'Upper East Side', borough: 'Manhattan', base: 'hospital-room',
    opts: { kind: 'modern', view: 'water' }, tags: ['hospital', 'visit', 'care'] },
  { id: 'bronx-shared-hospital-room', name: 'Shared room at a public hospital', hood: 'Morris Park', borough: 'Bronx', base: 'hospital-room',
    opts: { kind: 'public', shared: true, balloon: 'GET WELL ABUELA' }, tags: ['hospital', 'visit', 'care', 'public'] },
  { id: 'flatbush-hospital-room', name: 'Medical floor at a community hospital', hood: 'Flatbush', borough: 'Brooklyn', base: 'hospital-room',
    opts: { kind: 'community', balloon: 'GET WELL SOON' }, tags: ['hospital', 'visit', 'care'] },
  { id: 'forest-hills-maternity-room', name: 'Maternity room the morning after', hood: 'Forest Hills', borough: 'Queens', base: 'hospital-room',
    opts: { kind: 'maternity', balloon: "IT'S A GIRL", goal: 'FEEDING EVERY 3 HRS' }, tags: ['hospital', 'birth', 'family'] },
  { id: 'staten-island-pediatric-room', name: 'Children’s ward room', hood: 'Ocean Breeze', borough: 'Staten Island', base: 'hospital-room',
    opts: { kind: 'pediatric', balloon: 'BE BRAVE', goal: 'POPSICLE AFTER LUNCH' }, tags: ['hospital', 'kids', 'care'] },
  { id: 'long-island-city-rooftop', name: 'Rooftop bar facing Midtown across the East River', hood: 'Long Island City', borough: 'Queens', base: 'rooftop-bar',
    opts: { sign: 'THE WATERLINE', skyline: 'midtown', accent: P.teal }, tags: ['rooftop', 'bar', 'view', 'nightlife'] },
  { id: 'williamsburg-rooftop', name: 'Hotel rooftop by the Williamsburg Bridge', hood: 'Williamsburg', borough: 'Brooklyn', base: 'rooftop-bar',
    opts: { sign: 'HIGH NORTH', skyline: 'midtown', bridge: [0.0, 0.45], accent: P.rust, deck: 'tile' }, tags: ['rooftop', 'bar', 'view'] },
  { id: 'dumbo-rooftop', name: 'Rooftop under the bridges looking at Lower Manhattan', hood: 'DUMBO', borough: 'Brooklyn', base: 'rooftop-bar',
    opts: { sign: 'FERRY TERRACE', skyline: 'downtown', bridge: [0.55, 1.05], accent: P.navy }, tags: ['rooftop', 'bar', 'view'] },
  { id: 'garment-district-rooftop', name: 'Rooftop bar among the water towers', hood: 'Garment District', borough: 'Manhattan', base: 'rooftop-bar',
    opts: { sign: 'THE 38TH FLOOR', skyline: 'midtown', water: false, towers: true, accent: P.plum }, tags: ['rooftop', 'bar', 'after-work'] },
  { id: 'mott-haven-rooftop', name: 'Rooftop over the Harlem River', hood: 'Mott Haven', borough: 'Bronx', base: 'rooftop-bar',
    opts: { sign: 'LA AZOTEA', skyline: 'harlem', accent: P.orange, deck: 'tile' }, tags: ['rooftop', 'bar', 'view'] },
  { id: 'st-george-rooftop', name: 'Rooftop by the ferry terminal facing the harbor', hood: 'St. George', borough: 'Staten Island', base: 'rooftop-bar',
    opts: { sign: 'HARBOR DECK', skyline: 'downtown', statue: true, accent: P.green }, tags: ['rooftop', 'bar', 'view', 'harbor'] },
];
