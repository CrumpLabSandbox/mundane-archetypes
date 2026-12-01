// sets/streets.js — streets and the public way: corners, side streets, the el, plazas, bridges,
// waterfronts, alleys, parking lots, fairs and block parties. Contract: dev/STUDIO.md §5;
// conventions: js/sets/reference.js. Every base draws no cast and returns { back, front, slots, crowd }.
import { INK, P, rect, circle, ellipse, path, poly, line, text, shade, mix, sky, precip, pool, capsule, scaled } from '../ink.js';
import { prop, PROPS } from '../props.js';
import { animal } from '../figure.js';

// ---- shared helpers ---------------------------------------------------------
const after = c => c.dark || c.dim;
const has = n => !!PROPS[n];
const GLASS = '#c9dbe0', WARM = '#f3e2a0', ROAD = '#6a6762';
const BRICKS = [P.brick, mix(P.brick, P.rust, 0.5), mix(P.brick, P.dark, 0.25), mix(P.sand, P.brick, 0.35), mix(P.brick, P.plum, 0.3)];
const CARS = [P.slate, P.navy, P.white, P.gray, P.brick, P.teal, '#3a3d44', P.sand, P.steel, P.plum];
const AWN = { red: P.red, green: P.green, blue: P.navy, yellow: P.mustard, plum: P.plum, teal: P.teal, orange: P.orange, brick: P.brick };
const awnCol = (c, k) => AWN[k] || k || c.r.pick(Object.values(AWN));
const fit = (s, w, max) => Math.max(4, Math.min(max, w / (String(s).length * 0.58 + 0.6)));
const label = (x, y, s, w, max, fill = P.white, o = {}) => text(x, y, s, { size: fit(s, w, max), fill, ls: 0.4, ...o });

// Something lit drawn in place (so people in front cover it) and cut out of the night tint.
const shine = (c, svg) => { c.hole(svg.replace(/fill="[^"]*"/g, 'fill="#000"').replace(/stroke="[^"]*"/g, 'stroke="#000"')); return svg; };
// A window; after dark it may be lit (drawn in place and cut out of the night tint).
function win(c, x, y, w, h, o = {}) {
  const on = (c.dark && c.r.chance(o.p ?? 0.5)) || (c.dim && c.r.chance(0.2));
  let s = rect(x, y, w, h, on ? P.glow : o.glass || '#3d4656', { sw: o.sw ?? 1.1 });
  if (on) c.hole(rect(x, y, w, h, '#000', { sw: 0 }));
  else if (c.r.chance(0.3)) s += rect(x + 1, y + 1, w - 2, h * 0.35, c.r.pick([P.cream, P.rose, P.sky, P.white]), { sw: 0 });
  if (h > 10 && o.bar !== false) s += line(x, y + h / 2, x + w, y + h / 2, { sw: 0.7 });
  return s;
}
// A building face from x0, top, w wide and h tall, with a grid of windows.
// o: cols, rows, ww, wh, vg (row pitch), y0 (first row), sill, cornice, pat, p (lit chance)
function facade(c, x0, top, w, h, col, o = {}) {
  let s = rect(x0, top, w, h, col, { sw: 1.4 }) + shade(x0, top, w, h, o.pat || 'brick', o.patOp ?? 0.3);
  if (o.cornice !== false) s += rect(x0 - 2, top - 4, w + 4, 6, mix(col, INK, 0.3), { sw: 1.1 });
  const cols = o.cols || Math.max(1, Math.round(w / 45)), rows = o.rows || 3, ww = o.ww || 18, wh = o.wh || 22, vg = o.vg || 32, step = w / cols;
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const wx = x0 + step * i + (step - ww) / 2, wy = top + (o.y0 ?? 10) + j * vg;
    s += rect(wx - 2, wy + wh, ww + 4, 2.5, o.sill || P.cream, { sw: 0.8 }) + win(c, wx, wy, ww, wh, { p: o.p });
  }
  return s;
}
// A fire escape: platforms at the given ys between x and x + w, with ladders.
function fireEscape(x, ys, w) {
  let s = '';
  ys.forEach((y, i) => {
    s += rect(x, y, w, 2.4, INK, { sw: 0 }) + rect(x, y - 12, w, 1.4, INK, { sw: 0 });
    for (let k = 0; k <= w; k += 8) s += line(x + k, y - 12, x + k, y, { sw: 0.6 });
    if (i < ys.length - 1) s += line(x + w * 0.2, y, x + w * 0.45, ys[i + 1], { sw: 1 }) + line(x + w * 0.27, y, x + w * 0.52, ys[i + 1], { sw: 1 });
  });
  return s;
}
// Goods in a lit or daylit shop window.
function display(c, x, y, w, h) {
  let s = '';
  const rows = Math.max(1, Math.floor(h / 12));
  for (let i = 0; i < rows; i++) {
    const sy = y + 4 + i * (h / rows);
    s += rect(x + 2, sy + 7, w - 4, 2, P.wood, { sw: 0.6 });
    for (let k = 0; k < Math.floor((w - 6) / 7); k++) s += rect(x + 4 + k * 7, sy + 1, 5, 6, c.r.pick([P.red, P.yellow, P.blue, P.green, P.orange, P.white]), { sw: 0.5 });
  }
  return s;
}
// A ground-floor shop between x0 and x0 + w, from y0 down to y1: sign band, window, door.
function shopfront(c, x0, y0, w, y1, name, col, o = {}) {
  const r = c.r;
  let s = rect(x0, y0, w, y1 - y0, o.wall || mix(col, P.dark, 0.5), { sw: 1.3 });
  const sh = Math.min(16, (y1 - y0) * 0.24);
  s += rect(x0 + 2, y0 + 2, w - 4, sh, col, { sw: 1.1 }) + label(x0 + w / 2, y0 + 2 + sh * 0.74, name, w - 10, sh * 0.8, o.ink || P.white);
  const wy = y0 + sh + 6, wh = y1 - wy - 3, dw = Math.min(22, w * 0.22), ww = w - dw - 12;
  const doorLeft = o.doorLeft ?? r.chance(0.5), wx = doorLeft ? x0 + dw + 8 : x0 + 4, dx = doorLeft ? x0 + 4 : x0 + w - dw - 4;
  const lit = after(c) && o.open !== false;
  s += rect(wx, wy, ww, wh, lit ? WARM : GLASS, { sw: 1.2 }) + display(c, wx, wy + wh * 0.25, ww, wh * 0.75);
  if (lit) c.hole(rect(wx, wy, ww, wh, '#000', { sw: 0 }));
  s += rect(dx, wy - 2, dw, y1 - wy + 2, mix(col, INK, 0.35), { sw: 1.2 }) + rect(dx + 3, wy + 2, dw - 6, (y1 - wy) * 0.5, lit ? WARM : '#bcd2d8', { sw: 0.9 });
  if (o.gate) s += rect(wx, wy, ww, wh, P.steel, { sw: 1.1 }) + shade(wx, wy, ww, wh, 'hlines', 0.8);
  else if (o.open !== false && r.chance(0.6)) s += rect(wx + 4, wy + 4, 20, 8, P.red, { sw: 0.7, rx: 4 }) + text(wx + 14, wy + 10.5, 'OPEN', { size: 5.2, fill: '#fff' });
  return s;
}
// Sidewalk from y0 to y1 with joints, snow banks and puddles.
function sidewalk(c, y0, y1, o = {}) {
  const r = c.r;
  let s = rect(-2, y0, 404, y1 - y0, o.col || mix(P.concrete, P.white, 0.25), { sw: 0 }) + line(-2, y0, 402, y0, { sw: 1.3 });
  for (let x = o.off ?? 24; x < 430; x += o.step || 62) s += line(x, y0, x - (o.lean ?? 14), y1, { sw: 0.8, op: 0.4 });
  if (c.wx === 'snow') s += rect(-2, y1 - 7, 404, 8, '#f4f6f6', { sw: 0, rx: 3 }) + rect(-2, y0, 404, 3, '#f4f6f6', { sw: 0 });
  if (c.wx === 'rain') for (let i = 0; i < 5; i++) s += ellipse(r.range(20, 380), r.range(y0 + 8, y1 - 4), r.range(10, 22), 2, '#c9d4d8', { sw: 0, op: 0.7 });
  return s;
}
function roadway(c, y0, y1, o = {}) {
  const r = c.r;
  let s = rect(-2, y0, 404, y1 - y0, o.col || ROAD, { sw: 0 }) + shade(-2, y0, 404, y1 - y0, 'dots', 0.3);
  if (o.center) for (let x = -10; x < 410; x += 40) s += rect(x, o.center, 22, 2.4, P.yellow, { sw: 0 });
  if (c.wx === 'snow') for (const y of [y0 + (y1 - y0) * 0.3, y0 + (y1 - y0) * 0.75]) s += rect(-2, y, 404, 3, '#e8ecec', { sw: 0, op: 0.8 });
  if (c.wx === 'rain') for (let i = 0; i < 6; i++) s += rect(r.range(0, 380), r.range(y0 + 3, y1 - 3), r.range(16, 40), 1.6, '#c9d4d8', { sw: 0, op: 0.6 });
  return s;
}
const curb = (y, h = 5) => rect(-2, y, 404, h, P.gray, { sw: 1.2 });
// A cobra-head street lamp rooted at (x,y), h tall, arm pointing dir.
function lamp(c, x, y, h = 150, dir = 1, col = P.slate) {
  const hx = x + dir * 22;
  let s = capsule([[x, y], [x, y - h]], 3.2, col) + path(`M${x} ${y - h + 2}Q${x + dir * 4} ${y - h - 10} ${hx} ${y - h - 8}`, 'none', { sw: 2.6, stroke: col })
    + rect(hx - 8, y - h - 12, 16, 6, col, { sw: 1, rx: 2 });
  if (after(c)) { s += shine(c, rect(hx - 6, y - h - 7, 12, 3, P.glow, { sw: 0 })); pool(c, hx, y + 2, 70, 14, P.glow, 0.25); pool(c, hx, y - h - 4, 16, 10, P.glow, 0.4); }
  return s;
}
// A post lamp with a globe or lantern head (parks, promenades).
function postLamp(c, x, y, h = 90, col = P.dark, globe = true) {
  let s = rect(x - 4, y - 8, 8, 8, col, { sw: 1 }) + capsule([[x, y - 6], [x, y - h]], 2.6, col);
  const head = globe ? circle(x, y - h - 7, 7, after(c) ? P.glow : '#f1ecda', { sw: 1.1 }) : poly([[x - 6, y - h - 14], [x + 6, y - h - 14], [x + 4, y - h], [x - 4, y - h]], after(c) ? P.glow : '#e8e2cc', { sw: 1.1 });
  s += rect(x - 3, y - h - 1, 6, 3, col, { sw: 0.8 });
  if (after(c)) { s += shine(c, head); pool(c, x, y - h - 7, 18, 14, P.glow, 0.45); pool(c, x, y + 2, 50, 10, P.glow, 0.2); } else s += head;
  return s;
}
// A street tree: returns { trunk, canopy } so the canopy can go in front.
function tree(c, x, y, s = 1, o = {}) {
  const r = c.r, bare = c.wx === 'snow' || o.bare, h = (o.h || 130) * s;
  let trunk = rect(x - 18 * s, y - 2, 36 * s, 5, mix(P.woodDark, P.dark, 0.4), { sw: 1, rx: 1 });
  trunk += capsule([[x, y], [x + 2 * s, y - h * 0.55], [x - 2 * s, y - h * 0.85]], 5 * s, mix(P.woodDark, P.gray, 0.3));
  let canopy = '';
  if (bare) {
    for (const [dx, dy] of [[20, -0.92], [-22, -0.98], [-2, -1.02]]) canopy += line(x, y - h * 0.7, x + dx * s, y + dy * h, { sw: 1.6 }) + line(x + dx * s, y + dy * h, x + (dx + r.range(-14, 14)) * s, y + dy * h - 24 * s, { sw: 1.1 });
    if (c.wx === 'snow') trunk += ellipse(x, y - 1, 16 * s, 3, P.white, { sw: 1 });
  } else {
    const leaf = o.fall ? r.pick([P.orange, P.mustard, P.rust]) : mix(P.green, c.wx === 'heat' ? P.olive : P.sage, 0.35);
    for (const [dx, dy, rr] of [[-24, -1.02, 22], [22, -0.98, 21], [0, -1.18, 26], [-8, -0.92, 18], [12, -1.2, 18]]) canopy += circle(x + dx * s, y + dy * h, rr * s, o.fall ? mix(leaf, r.pick([P.orange, P.mustard, P.green]), 0.3) : leaf, { sw: 1.4 });
    canopy += shade(x - 40 * s, y - h * 1.36, 80 * s, h * 0.6, 'dots', 0.2);
  }
  return { trunk, canopy };
}
// A car from the side, nose right (flip: nose left), wheels on (x,y); ~220 x 75 units at s = 1.
// o: { kind: sedan|suv|van|taxi, flip, on: headlights, name: lettering on a van }
function car(c, x, y, s, col, o = {}) {
  const kind = o.kind || 'sedan', dir = o.flip ? -1 : 1;
  let out = scaled(x, y, s, () => {
    const glass = after(c) ? mix(P.navy, P.slate, 0.4) : '#a9c3cc';
    let t = ellipse(0, 0, 108, 4, INK, { sw: 0, op: 0.2 });
    if (kind === 'van') {
      t += rect(-110, -100, 152, 86, col, { sw: 1.4, rx: 2 }) + path('M42 -14L42 -78L78 -78Q86 -78 92 -68L106 -46Q110 -42 110 -32L110 -14Z', mix(col, P.white, 0.2));
      t += poly([[48, -72], [78, -72], [96, -48], [48, -48]], glass, { sw: 1.2 }) + line(-110, -24, 110, -24, { sw: 0.8, op: 0.4 });
      if (o.name) t += text(-34, -52, o.name, { size: fit(o.name, 140, 16), fill: mix(col, INK, 0.7) });
    } else {
      t += path(kind === 'suv'
        ? 'M-110 -14L-110 -62Q-109 -72 -98 -73L22 -73Q28 -73 33 -68L58 -48L100 -43Q110 -40 110 -30L110 -14Z'
        : 'M-110 -14L-110 -36Q-109 -44 -100 -46L-80 -48L-58 -70Q-55 -73 -48 -73L20 -73Q27 -73 32 -69L58 -48L100 -42Q110 -40 110 -30L110 -14Z', col, { sw: 1.4 });
      t += poly(kind === 'suv' ? [[-102, -50], [-102, -66], [-20, -66], [-20, -50]] : [[-74, -48], [-55, -66], [-18, -66], [-18, -48]], glass, { sw: 1.2 });
      t += poly([[-12, -48], [-12, -66], [18, -66], [25, -63], [48, -48]], glass, { sw: 1.2 });
      t += line(-15, -48, -15, -18, { sw: 0.9, op: 0.6 }) + line(52, -46, 54, -20, { sw: 0.9, op: 0.6 }) + line(-110, -30, 110, -30, { sw: 0.7, op: 0.3 });
      if (kind === 'taxi') t += rect(-14, -82, 26, 9, P.white, { rx: 2, sw: 1 }) + text(-1, -75, 'TAXI', { size: 6.5 }) + shade(-80, -40, 130, 6, 'checker', 0.9);
    }
    t += rect(102, -40, 8, 6, P.white, { rx: 2, sw: 0.9 }) + rect(-111, -42, 5, 8, P.red, { rx: 1.5, sw: 0.9 });
    if (c.wx === 'snow' && o.parked) t += path(kind === 'van' ? 'M-108 -100q70 -9 148 0Z' : 'M-56 -73q36 -9 76 0Z', P.white, { sw: 1 });
    for (const wx of [-68, 70]) t += circle(wx, -15, 15, '#2b2a28', { sw: 1.3 }) + circle(wx, -15, 7, P.gray, { sw: 1 });
    return t;
  }, o.flip);
  if (o.on && after(c)) { out += shine(c, circle(x + dir * 106 * s, y - 37 * s, 3 * s, '#fff8d2', { sw: 0.6 })); pool(c, x + dir * 150 * s, y - 2, 46 * s, 6 * s); }
  return out;
}
// A city bus from the side, nose right; ~400 x 110 at s = 1.
function bus(c, x, y, s, route = 'B41', o = {}) {
  return scaled(x, y, s, () => {
    const glass = after(c) ? WARM : '#a9c3cc';
    let t = rect(-200, -112, 400, 98, P.white, { sw: 1.5, rx: 8 }) + rect(-200, -46, 400, 10, P.blue, { sw: 0 }) + rect(-200, -36, 400, 6, P.yellow, { sw: 0 });
    for (let x0 = -186; x0 < 150; x0 += 46) t += rect(x0, -96, 40, 40, glass, { sw: 1.1 });
    t += rect(160, -100, 34, 80, glass, { sw: 1.2 }) + rect(150, -110, 48, 12, INK, { sw: 0.8 }) + text(174, -101, route, { size: 9, fill: P.orange, font: 'Helvetica,Arial,sans-serif', weight: 700 });
    for (const wx of [-130, 130]) t += circle(wx, -15, 17, '#2b2a28', { sw: 1.3 }) + circle(wx, -15, 8, P.gray, { sw: 1 });
    return t;
  }, o.flip);
}
// A traffic signal head; state 'red' | 'yellow' | 'green'.
function signal(c, x, y, state = 'green') {
  let s = rect(x - 7, y, 14, 38, P.yellow, { rx: 2, sw: 1.2 });
  [['red', P.red], ['yellow', P.mustard], ['green', P.green]].forEach(([k, col], i) => {
    const on = k === state, d = circle(x, y + 7 + i * 12, 4, on ? col : mix(col, P.dark, 0.7), { sw: 0.9 });
    if (on && after(c)) { c.lit(d); pool(c, x, y + 7 + i * 12, 12, 12, col, 0.4); } else s += d;
  });
  return s;
}
const hydrant = (c, x, y, s = 1.3) => has('fire-hydrant') ? prop('fire-hydrant', x, y, s * 0.75)
  : rect(x - 6 * s, y - 24 * s, 12 * s, 24 * s, P.red, { sw: 1.2, rx: 3 }) + rect(x - 9 * s, y - 18 * s, 18 * s, 5 * s, P.red, { sw: 1 });
const basket = (x, y, s = 1) => has('corner-trash-basket') ? prop('corner-trash-basket', x, y, s * 0.7)
  : scaled(x, y, s, () => poly([[-9, 0], [9, 0], [11, -26], [-11, -26]], mix(P.green, P.dark, 0.25)) + shade(-11, -26, 22, 26, 'cross', 0.8));
const crate = (x, y, w, h, col) => rect(x, y, w, h, col, { rx: 1.5, sw: 1.2 }) + shade(x + 1, y + 3, w - 2, h - 5, 'cross', 0.9) + rect(x + w * 0.3, y + 2.5, w * 0.4, 3, mix(col, P.dark, 0.5), { rx: 1.5, sw: 0.7 });
const bench = (x, y, w, col = P.wood) => rect(x - w / 2, y - 34, w, 5, col, { sw: 1.1 }) + rect(x - w / 2, y - 48, w, 4, col, { sw: 1 }) + rect(x - w / 2, y - 42, w, 4, col, { sw: 1 })
  + [-1, 1].map(k => rect(x + k * (w / 2 - 6) - 2, y - 34, 4, 34, P.dark, { sw: 0.9 }) + rect(x + k * (w / 2 - 6) - 2, y - 48, 4, 14, P.dark, { sw: 0.9 })).join('');
// String lights between points; bulbs glow after dark.
function stringLights(c, pts, n = 10, col = P.glow) {
  let s = '', bulbs = '';
  for (let i = 0; i < pts.length - 1; i++) {
    const [x1, y1] = pts[i], [x2, y2] = pts[i + 1], mx = (x1 + x2) / 2, my = Math.max(y1, y2) + 14;
    s += path(`M${x1} ${y1}Q${mx} ${my} ${x2} ${y2}`, 'none', { sw: 0.9 });
    for (let k = 1; k < n; k++) {
      const t = k / n, bx = (1 - t) * (1 - t) * x1 + 2 * (1 - t) * t * mx + t * t * x2, by = (1 - t) * (1 - t) * y1 + 2 * (1 - t) * t * my + t * t * y2;
      bulbs += circle(bx, by + 2.5, 2, after(c) ? col : P.white, { sw: 0.7 });
    }
  }
  if (after(c)) { s += shine(c, bulbs); c.glow(bulbs.replace(/r="2"/g, 'r="3.6"').replace(/stroke="[^"]*"/g, 'stroke="none"')); return s; }
  return s + bulbs;
}
const pigeons = (c, n, x0, x1, y) => Array.from({ length: n }, () => animal('pigeon', c.r.int(x0, x1), y + c.r.range(-2, 2), 0.9, null, c.r.chance(0.5))).join('');

// ---- bases ------------------------------------------------------------------
export const bases = {
  // Standing on the near corner of an avenue, looking across the cross street at the far corner.
  // opts: signs [far corner shop, second shop, shop down the avenue], streets [cross, avenue], wall ('brick'|'tan'|'glass'),
  //   awning, traffic ('taxi'|'bus'|'cars'|'quiet'), route (bus), busStop, taxiStand, walk (signal shows WALK), el (an el on the avenue)
  'street-corner': {
    label: 'Street corner with crosswalk',
    draw(c) {
      const o = c.opts, r = c.r;
      const signs = o.signs || [r.pick(['LUCKY DELI', 'NEW HOPE PHARMACY', 'STAR PIZZA']), r.pick(['CELL REPAIR', 'KINGS BARBER', 'TAX SERVICE']), r.pick(['BAKERY', 'SHOES', 'BANK'])];
      const [cross, ave] = o.streets || ['E 23 ST', '3 AV'];
      const wallStyle = o.wall || 'brick', walk = o.walk ?? true, traffic = o.traffic || 'cars';
      let back = sky(c, 0, 0, 400, 172);
      // down the avenue: a lower block further off, and the vanishing roadway
      const farCol = wallStyle === 'tan' ? P.sand : wallStyle === 'glass' ? mix(P.sky, P.slate, 0.4) : mix(P.brick, P.sand, 0.4);
      back += facade(c, 250, 46, 170, 124, farCol, { cols: 4, rows: 3, ww: 12, wh: 15, vg: 26, y0: 8 });
      back += shopfront(c, 250, 130, 160, 166, signs[2] || 'SHOES', awnCol(c, o.awning2), { open: !c.dark });
      if (o.el) {
        back += rect(-2, 62, 404, 16, mix(P.green, P.dark, 0.35), { sw: 1.4 }) + shade(-2, 62, 404, 16, 'cross', 0.5);
        for (let x = 248; x < 400; x += 38) back += rect(x, 78, 6, 92, mix(P.green, P.dark, 0.35), { sw: 1.1 });
      }
      // the far corner building
      const nearCol = wallStyle === 'tan' ? mix(P.sand, P.concrete, 0.4) : wallStyle === 'glass' ? mix(P.slate, P.sky, 0.3) : r.pick(BRICKS);
      if (wallStyle === 'glass') {
        back += rect(-10, -10, 248, 120, nearCol, { sw: 1.4 });
        for (let x = -6; x < 236; x += 20) back += line(x, -10, x, 110, { sw: 0.8, op: 0.7 });
        for (let y = 8; y < 110; y += 22) back += line(-10, y, 238, y, { sw: 0.8, op: 0.7 });
        if (after(c)) for (let i = 0; i < 14; i++) { const wx = -6 + r.int(0, 11) * 20, wy = 8 + r.int(0, 4) * 22; back += rect(wx, wy, 20, 22, P.glow, { sw: 0.8 }); c.hole(rect(wx, wy, 20, 22, '#000', { sw: 0 })); }
      } else {
        back += facade(c, -10, -10, 248, 120, nearCol, { cols: 5, rows: 3, vg: 34, y0: 4, ww: 20, wh: 24 });
        if (o.fireEscape !== false && wallStyle === 'brick') back += fireEscape(130, [36, 70, 104], 64);
      }
      back += shopfront(c, -10, 110, 132, 172, signs[0], awnCol(c, o.awning), { doorLeft: false });
      back += shopfront(c, 122, 110, 116, 172, signs[1], awnCol(c, o.awning2), { gate: c.dark && r.chance(0.5) });
      back += sidewalk(c, 172, 180, { step: 40 }) + curb(178, 4);
      // the cross street and the crosswalk running away from us to the far corner
      back += roadway(c, 182, 248);
      for (let i = -4; i <= 4; i++) {
        const xb = 200 + i * 36, xt = 200 + i * 27;
        back += poly([[xt - 8, 184], [xt + 8, 184], [xb + 11, 246], [xb - 11, 246]], P.white, { sw: 0, op: 0.85 }) + shade(xb - 11, 184, 22, 62, 'dots', 0.2);
      }
      back += rect(-2, 182, 70, 2.5, P.white, { sw: 0, op: 0.8 }) + rect(332, 182, 70, 2.5, P.white, { sw: 0, op: 0.8 });
      // traffic held either side of the crosswalk
      const carY = 240, cs = 0.8;
      if (traffic === 'bus') back += bus(c, -110, carY - 6, 0.72, o.route || 'B41') + car(c, 440, carY, cs, r.pick(CARS), { flip: true, on: true });
      else if (traffic === 'taxi') back += car(c, -40, carY - 14, cs * 0.85, P.yellow, { kind: 'taxi', on: true }) + car(c, 440, carY, cs, P.yellow, { kind: 'taxi', flip: true, on: true });
      else if (traffic === 'cars') back += car(c, -40, carY - 14, cs * 0.85, r.pick(CARS), { on: true, kind: r.pick(['sedan', 'suv']) }) + car(c, 440, carY, cs, r.pick(CARS), { flip: true, on: true, kind: r.pick(['sedan', 'van']), name: 'FRESH PRODUCE' });
      if (o.taxiStand) {
        back += car(c, 270, 200, 0.42, P.yellow, { kind: 'taxi', flip: true, on: true }) + car(c, 362, 200, 0.42, P.yellow, { kind: 'taxi', flip: true, on: true });
      }
      // near sidewalk with a curb ramp and its yellow tactile pad
      back += curb(248, 5) + sidewalk(c, 253, 300, { off: 40 });
      back += poly([[168, 248], [232, 248], [240, 262], [160, 262]], mix(P.concrete, P.white, 0.15), { sw: 1 }) + rect(178, 250, 44, 8, P.yellow, { sw: 0.9 }) + shade(178, 250, 44, 8, 'dots', 0.6);
      back += hydrant(c, 52, 286, 1.4);
      back += lamp(c, 244, 178, 124, -1);
      if (o.busStop && has('bus-stop-pole')) back += prop('bus-stop-pole', 24, 288, 0.95);
      if (o.taxiStand) back += capsule([[34, 288], [34, 200]], 2, P.slate) + rect(16, 200, 36, 22, P.white, { sw: 1.1 }) + text(34, 210, 'TAXI', { size: 7, fill: P.blue }) + text(34, 218, 'STAND', { size: 6, fill: P.blue });
      if (r.chance(0.6)) back += pigeons(c, 2, 130, 280, 268);
      // the signal pole on the near corner, in front of people
      const px = 352;
      let front = capsule([[px, 296], [px, 30]], 4, P.sage) + capsule([[px, 40], [px - 96, 36]], 3, P.sage);
      front += signal(c, px - 84, 40, walk ? 'red' : 'green') + signal(c, px - 18, 46, walk ? 'red' : 'green');
      front += rect(px - 54, 66, 50, 12, P.green, { sw: 1.1, rx: 1 }) + label(px - 29, 75, cross, 44, 8) + rect(px + 4, 82, 50, 12, P.green, { sw: 1.1, rx: 1 }) + label(px + 29, 91, ave, 44, 8);
      const ped = rect(px - 22, 126, 18, 20, INK, { rx: 2, sw: 1 }) + (walk
        ? circle(px - 13, 131, 2, P.white, { sw: 0 }) + path(`M${px - 13} 133.5v6l-3 5M${px - 13} 139.5l3 5M${px - 16.5} 136l3.5 -2l3.5 2.5`, 'none', { stroke: P.white, sw: 1.5 })
        : path(`M${px - 16} 140v-7q0 -4 3 -4t3 4v7q-3 3 -6 0Z`, P.orange, { sw: 0 }));
      if (after(c)) c.lit(ped); else front += ped;
      front += rect(px - 6, 190, 12, 14, P.steel, { sw: 1, rx: 2 }) + circle(px, 197, 3, P.dark, { sw: 0.8 });
      front += basket(px + 26, 296, 1.1);
      front += precip(c);
      return {
        back, front,
        slots: {
          left: { x: 110, y: 280, s: 1.8 }, center: { x: 205, y: 284, s: 1.85 }, right: { x: 292, y: 280, s: 1.8 },
          'back-left': { x: 118, y: 236, s: 1.35 }, 'back-center': { x: 205, y: 228, s: 1.25 }, 'back-right': { x: 292, y: 234, s: 1.32 },
          curb: { x: 250, y: 262, s: 1.65 }, 'at-signal': { x: 330, y: 288, s: 1.85, face: -1 }, 'far-corner': { x: 100, y: 178, s: 0.75 },
          'in-crosswalk': { x: 160, y: 214, s: 1.1 },
        },
        crowd: [{ x: 30, y: 177, s: 0.72 }, { x: 170, y: 176, s: 0.72 }, { x: 300, y: 178, s: 0.72 }, { x: 150, y: 220, s: 1.15 }, { x: 255, y: 224, s: 1.2 },
          { x: 60, y: 266, s: 1.6 }, { x: 330, y: 268, s: 1.6 }, { x: 160, y: 270, s: 1.7 }, { x: 22, y: 296, s: 1.95 }, { x: 395, y: 296, s: 1.95 }],
      };
    },
  },
};

export const locations = [
  { id: 'flatbush-at-church', name: 'Flatbush Avenue at Church Avenue', hood: 'Flatbush', borough: 'Brooklyn', base: 'street-corner',
    opts: { signs: ['ISLAND PATTY HUT', 'BEAUTY SUPPLY', 'ROTI SHOP'], streets: ['CHURCH AV', 'FLATBUSH AV'], awning: 'yellow', awning2: 'green', traffic: 'bus', route: 'B35', busStop: true }, tags: ['street', 'corner', 'bus'] },
  { id: 'canal-at-lafayette', name: 'Canal Street at Lafayette', hood: 'Chinatown', borough: 'Manhattan', base: 'street-corner',
    opts: { signs: ['GOLDEN LOTUS BAKERY', 'WATCH & PHONE', 'HERBS & TEA'], streets: ['LAFAYETTE ST', 'CANAL ST'], awning: 'red', awning2: 'yellow', traffic: 'cars', wall: 'tan' }, tags: ['street', 'corner'] },
  { id: 'fordham-at-concourse', name: 'Fordham Road at the Grand Concourse', hood: 'Fordham', borough: 'Bronx', base: 'street-corner',
    opts: { signs: ['FORDHAM SNEAKER CITY', 'DOLLAR PLUS', 'CHECK CASHING'], streets: ['E FORDHAM RD', 'GRAND CONCOURSE'], awning: 'blue', awning2: 'orange', traffic: 'bus', route: 'Bx12', wall: 'tan', walk: false }, tags: ['street', 'corner', 'bus'] },
  { id: 'main-at-roosevelt', name: 'Main Street at Roosevelt Avenue', hood: 'Flushing', borough: 'Queens', base: 'street-corner',
    opts: { signs: ['NEW GARDEN DUMPLING', 'GINSENG HOUSE', 'TRAVEL AGENCY'], streets: ['ROOSEVELT AV', 'MAIN ST'], awning: 'teal', awning2: 'red', traffic: 'cars', el: false, wall: 'glass' }, tags: ['street', 'corner'] },
  { id: 'victory-at-forest', name: 'Victory Boulevard at Forest Avenue', hood: 'Silver Lake', borough: 'Staten Island', base: 'street-corner',
    opts: { signs: ['VICTORY BAGELS', 'SILVER LAKE CLEANERS', 'PIZZERIA'], streets: ['FOREST AV', 'VICTORY BLVD'], awning: 'green', awning2: 'plum', traffic: 'quiet', fireEscape: false, wall: 'tan' }, tags: ['street', 'corner', 'quiet'] },
  { id: 'eighth-avenue-taxi-stand', name: 'Taxi stand, Eighth Avenue', hood: 'Midtown', borough: 'Manhattan', base: 'street-corner',
    opts: { signs: ['GOOD LUCK COFFEE SHOP', 'LUGGAGE & GIFTS', 'HOTEL'], streets: ['W 33 ST', '8 AV'], awning: 'blue', awning2: 'plum', traffic: 'taxi', taxiStand: true, wall: 'glass' }, tags: ['street', 'taxi', 'transit'] },
];

// ---- residential side street ------------------------------------------------
const HOUSE_COL = {
  brownstone: [mix(P.woodDark, P.rust, 0.25), mix(P.woodDark, P.brick, 0.4), mix(P.wood, P.woodDark, 0.6), mix(P.woodDark, P.plum, 0.25)],
  frame: [mix(P.sky, P.white, 0.4), P.cream, mix(P.sage, P.white, 0.3), mix(P.rose, P.white, 0.4), mix(P.sand, P.white, 0.3), mix(P.mustard, P.white, 0.55)],
  'brick-row': [P.brick, mix(P.brick, P.sand, 0.4), mix(P.brick, P.dark, 0.2), mix(P.rust, P.sand, 0.3)],
  apartment: [mix(P.sand, P.brick, 0.25), mix(P.brick, P.sand, 0.55), P.sand, mix(P.concrete, P.sand, 0.5)],
  detached: [P.white, mix(P.sky, P.white, 0.5), mix(P.sand, P.white, 0.4), mix(P.sage, P.white, 0.45), mix(P.gray, P.white, 0.3)],
};
// One house front between x0 and x0 + w, standing on y (the areaway / yard line). Returns { s, stoop: [x, y] }.
function house(c, x0, w, y, style, col, o = {}) {
  const r = c.r;
  let s = '', door, stoopTop;
  if (style === 'brownstone') {
    const top = -8;
    s += rect(x0, top, w, y - top, col, { sw: 1.4 }) + shade(x0, top, w, y - top, 'hlines', 0.18) + rect(x0 - 2, top, w + 4, 10, mix(col, INK, 0.35), { sw: 1.2 });
    for (let k = 0; k < 6; k++) s += rect(x0 + 6 + k * (w - 14) / 5, top + 10, 4, 6, mix(col, INK, 0.35), { sw: 0.8 });
    const dx = o.stoopLeft ? x0 + 10 : x0 + w - 40;
    for (const wy of [28, 82]) for (let i = 0; i < 3; i++) {
      const wx = x0 + 8 + i * (w - 16) / 3 + 4;
      s += rect(wx - 2, wy - 6, 24, 5, mix(col, P.sand, 0.4), { sw: 0.9 }) + win(c, wx, wy, 20, 36, { p: 0.55 });
    }
    door = [dx, 128, 30, 40]; stoopTop = 168;
    s += rect(dx - 4, 122, 38, 6, mix(col, P.sand, 0.4), { sw: 1 }) + rect(dx, 128, 30, 40, mix(P.woodDark, INK, 0.2), { sw: 1.3 }) + rect(dx + 4, 132, 9, 32, P.wood, { sw: 0.8 }) + rect(dx + 17, 132, 9, 32, P.wood, { sw: 0.8 });
    // garden-level windows and the iron areaway railing
    const gx = o.stoopLeft ? x0 + w - 44 : x0 + 8;
    s += win(c, gx, y - 28, 34, 20, { p: 0.6 }) + rect(gx - 2, y - 30, 38, 3, P.dark, { sw: 0.6 });
  } else if (style === 'frame') {
    const top = 70;
    s += poly([[x0 - 4, top], [x0 + w / 2, top - 38], [x0 + w + 4, top]], mix(col, P.dark, 0.35), { sw: 1.4 }) + win(c, x0 + w / 2 - 8, top - 26, 16, 14, { p: 0.4 });
    s += rect(x0, top, w, y - top, col, { sw: 1.4 }) + shade(x0, top, w, y - top, 'hlines', 0.4);
    const dx = o.stoopLeft ? x0 + 10 : x0 + w - 38;
    for (let i = 0; i < 2; i++) s += win(c, x0 + 12 + i * 34 + (o.stoopLeft ? 36 : 0), top + 14, 22, 30, { p: 0.5 }) + rect(x0 + 10 + i * 34 + (o.stoopLeft ? 36 : 0), top + 44, 26, 3, P.white, { sw: 0.7 });
    s += win(c, o.stoopLeft ? x0 + w - 42 : x0 + 14, top + 70, 30, 30, { p: 0.55 }) + win(c, dx + 2, top + 14, 22, 30, { p: 0.5 });
    door = [dx, top + 66, 28, y - top - 76]; stoopTop = y - 10;
    s += rect(dx, top + 66, 28, y - top - 76, o.doorCol || mix(P.navy, P.dark, 0.2), { sw: 1.2 }) + rect(dx + 7, top + 70, 14, 16, '#bcd2d8', { sw: 0.8 });
    // the aluminium awning over the door
    s += poly([[dx - 8, top + 58], [dx + 36, top + 58], [dx + 40, top + 66], [dx - 12, top + 66]], o.awn || P.green, { sw: 1.1 }) + shade(dx - 10, top + 58, 50, 8, 'vlines', 0.6);
  } else if (style === 'brick-row') {
    const top = 50;
    s += rect(x0, top, w, y - top, col, { sw: 1.4 }) + shade(x0, top, w, y - top, 'brick', 0.35) + rect(x0 - 2, top - 5, w + 4, 7, mix(col, INK, 0.3), { sw: 1.1 });
    // a three-sided bay up front
    const bx = o.stoopLeft ? x0 + w - 62 : x0 + 8;
    s += rect(bx, top + 8, 54, y - top - 20, mix(col, P.sand, 0.15), { sw: 1.2 }) + win(c, bx + 6, top + 16, 42, 34, { p: 0.5 }) + win(c, bx + 6, top + 72, 42, 34, { p: 0.6 });
    const dx = o.stoopLeft ? x0 + 8 : x0 + w - 36;
    door = [dx, y - 72, 26, 50]; stoopTop = y - 22;
    s += win(c, dx, top + 16, 24, 30, { p: 0.4 }) + rect(dx, y - 72, 26, 50, mix(P.wood, P.white, 0.2), { sw: 1.2 }) + rect(dx + 5, y - 66, 16, 14, '#bcd2d8', { sw: 0.8 });
    s += poly([[dx - 6, y - 80], [dx + 32, y - 80], [dx + 36, y - 72], [dx - 10, y - 72]], o.awn || P.mustard, { sw: 1 });
  } else if (style === 'apartment') {
    const top = -10;
    s += facade(c, x0, top, w, y - top, col, { cols: Math.max(2, Math.round(w / 34)), rows: 5, vg: 32, y0: 10, ww: 16, wh: 22 });
    s += rect(x0 - 2, top, w + 4, 8, mix(col, P.white, 0.3), { sw: 1 });
    const dx = x0 + w / 2 - 18;
    door = [dx, y - 52, 36, 46]; stoopTop = y - 6;
    s += rect(dx - 8, y - 62, 52, 56, mix(col, P.white, 0.4), { sw: 1.2 }) + path(`M${dx - 4} ${y - 52}Q${dx + 18} ${y - 72} ${dx + 40} ${y - 52}`, 'none', { sw: 1.2 }) + rect(dx, y - 52, 36, 46, mix(P.dark, P.wood, 0.2), { sw: 1.2 }) + rect(dx + 4, y - 48, 12, 30, '#bcd2d8', { sw: 0.8 }) + rect(dx + 20, y - 48, 12, 30, '#bcd2d8', { sw: 0.8 });
    if (o.number) s += text(dx + 18, y - 56, o.number, { size: 7, fill: INK });
    if (after(c)) { const l = circle(dx - 4, y - 40, 3.5, P.glow, { sw: 0.8 }) + circle(dx + 40, y - 40, 3.5, P.glow, { sw: 0.8 }); s += shine(c, l); pool(c, dx + 18, y - 30, 40, 26, P.glow, 0.25); }
  } else { // detached
    const top = 88;
    s += poly([[x0 - 10, top], [x0 + w / 2, top - 46], [x0 + w + 10, top]], mix(P.slate, P.dark, 0.3), { sw: 1.4 }) + shade(x0, top - 40, w, 40, 'hlines', 0.3);
    s += rect(x0, top, w, y - top - 30, col, { sw: 1.4 }) + shade(x0, top, w, y - top - 30, 'hlines', 0.35);
    s += rect(x0 - 4, y - 32, w + 8, 32, mix(P.brick, P.sand, 0.3), { sw: 1.2 }) + shade(x0 - 4, y - 32, w + 8, 32, 'brick', 0.4);
    for (let i = 0; i < 2; i++) s += win(c, x0 + 12 + i * (w - 48), top + 14, 24, 28, { p: 0.5 }) + rect(x0 + 8 + i * (w - 48), top + 14, 4, 28, o.awn || P.green, { sw: 0.7 }) + rect(x0 + 36 + i * (w - 48), top + 14, 4, 28, o.awn || P.green, { sw: 0.7 });
    const dx = x0 + w / 2 - 13;
    door = [dx, y - 72, 26, 40]; stoopTop = y - 4;
    s += rect(dx, y - 72, 26, 40, o.doorCol || P.red, { sw: 1.2 }) + rect(dx - 4, y - 80, 34, 6, P.white, { sw: 1 });
  }
  // the stoop: steps coming toward us from the door
  const sx = door[0] + door[2] / 2, th = door[1] + door[3], steps = Math.max(1, Math.round((y + 14 - th) / 7));
  for (let i = 0; i < steps; i++) {
    const sy = th + i * (y + 14 - th) / steps, sw2 = door[2] / 2 + 6 + i * 1.6;
    s += rect(sx - sw2, sy, sw2 * 2, (y + 14 - th) / steps, mix(style === 'brownstone' ? col : P.concrete, P.white, 0.12 + (i % 2) * 0.06), { sw: 1 });
  }
  if (steps > 3) for (const k of [-1, 1]) s += line(sx + k * (door[2] / 2 + 4), th - 14, sx + k * (door[2] / 2 + 6 + steps * 1.6), y + 2, { sw: 2.2 }) + line(sx + k * (door[2] / 2 + 6 + steps * 1.6), y - 16, sx + k * (door[2] / 2 + 6 + steps * 1.6), y + 14, { sw: 1.6 });
  return { s, stoop: [sx, y + 14], top: th };
}

Object.assign(bases, {
  // A quiet residential block: houses behind small yards, a sidewalk with street trees, cars parked at the curb.
  // opts: style ('brownstone'|'frame'|'brick-row'|'apartment'|'detached'), colors [..], fence ('iron'|'chain'|'none'),
  //   trees (true), fall (autumn leaves), cars (true), awn (door awning colour), extras: ['bins','planters','statue','flag','bikes'], number (apartment)
  'residential-street': {
    label: 'Quiet residential side street',
    draw(c) {
      const o = c.opts, r = c.r, style = o.style || 'brownstone', yard = 206;
      const cols = o.colors || HOUSE_COL[style];
      let back = sky(c, 0, 0, 400, 150, { skyline: style !== 'apartment' && style !== 'brownstone' });
      const widths = style === 'apartment' ? [[-20, 210], [190, 230]] : style === 'detached' ? [[-40, 120], [140, 120], [320, 120]] : [[-30, 108], [78, 108], [186, 108], [294, 116]];
      let stoop = [200, 220];
      widths.forEach(([x0, w], i) => {
        if (style === 'detached') { back += rect(x0 + w + 4, yard - 34, 56, 34, P.concrete, { sw: 1 }) + shade(x0 + w + 4, yard - 34, 56, 34, 'hlines', 0.4); }
        const h = house(c, x0, w, yard, style, cols[i % cols.length], { stoopLeft: i % 2 === 1, awn: o.awn, number: o.number && (+o.number + i * 2) + '' });
        back += h.s;
        if (Math.abs(h.stoop[0] - 280) < Math.abs(stoop[0] - 280) || i === 0) stoop = h.stoop;
      });
      // yards / areaways and the fence along the sidewalk
      back += rect(-2, yard, 404, 16, style === 'detached' || style === 'frame' ? mix(P.green, P.sage, 0.4) : mix(P.concrete, P.gray, 0.3), { sw: 1.1 });
      const fence = o.fence || (style === 'brownstone' || style === 'apartment' ? 'iron' : 'chain');
      if (fence === 'iron') { back += line(-2, 202, 402, 202, { sw: 1.4 }) + line(-2, 220, 402, 220, { sw: 1.2 }); for (let x = 0; x < 400; x += 6) back += line(x, 199, x, 222, { sw: 0.9 }) + circle(x, 198, 0.9, INK, { sw: 0 }); }
      if (fence === 'chain') { back += rect(-2, 196, 404, 26, 'none', { sw: 0 }) + shade(-2, 196, 404, 26, 'cross', 0.7) + line(-2, 196, 402, 196, { sw: 1.4, stroke: P.steel }); for (let x = 0; x < 400; x += 50) back += line(x, 194, x, 222, { sw: 1.6, stroke: P.steel }); }
      const ex = o.extras || [];
      if (ex.includes('statue')) back += rect(46, 196, 14, 6, P.white, { sw: 0.9 }) + path('M48 196q-2 -16 5 -22q7 6 5 22Z', mix(P.sky, P.white, 0.4), { sw: 1 }) + circle(53, 172, 3.5, P.white, { sw: 0.9 });
      if (ex.includes('planters')) for (const x of [40, 140, 250]) back += rect(x, 206, 22, 14, P.woodDark, { sw: 1 }) + circle(x + 6, 204, 6, P.red, { sw: 0.8 }) + circle(x + 15, 203, 6, P.pink, { sw: 0.8 });
      if (ex.includes('flag')) back += line(112, 120, 140, 100, { sw: 1.4 }) + poly([[140, 100], [162, 104], [150, 118], [128, 114]], P.white, { sw: 0.9 }) + rect(132, 104, 8, 6, P.navy, { sw: 0, tf: 'rotate(10 136 107)' });
      // sidewalk, trees, curb, a strip of street
      back += sidewalk(c, 222, 272, { step: 56 });
      if (o.fall) for (let i = 0; i < 26; i++) back += ellipse(r.range(0, 400), r.range(226, 270), 2.4, 1.3, r.pick([P.orange, P.mustard, P.rust]), { sw: 0 });
      if (ex.includes('bins')) back += [[28, 'recycling-bin'], [52, 'recycling-bin']].map(([x, n]) => has(n) ? prop(n, x, 232, 0.6) : rect(x - 8, 210, 16, 22, P.blue, { sw: 1 })).join('') + rect(60, 214, 18, 20, P.dark, { sw: 1, rx: 2 });
      if (ex.includes('bikes')) back += circle(330, 246, 9, 'none', { sw: 1.6 }) + circle(356, 246, 9, 'none', { sw: 1.6 }) + path('M330 246L342 234L356 246M342 234L340 228', 'none', { sw: 1.4, stroke: P.red });
      back += curb(272, 5) + roadway(c, 277, 300);
      let front = '';
      if (o.trees !== false) for (const x of [44, 362]) { const t = tree(c, x, 268, 1.05, { fall: o.fall, h: 120 }); back += t.trunk; front += t.canopy; }
      back += lamp(c, 380, 272, 150, -1);
      if (r.chance(0.5)) back += hydrant(c, 300, 270, 1.2);
      if (o.cars !== false) front += car(c, -86, 304, 1.05, o.carCol || r.pick(CARS), { parked: true, kind: r.pick(['sedan', 'suv']) }) + car(c, 486, 304, 1.05, r.pick(CARS), { parked: true, flip: true });
      if (r.chance(0.4)) back += animal('cat', stoop[0] + 22, stoop[1] - 4, 0.9, r.pick([P.dark, P.orange, P.gray]), true);
      front += precip(c);
      const sx = stoop[0];
      return {
        back, front,
        slots: {
          left: { x: 115, y: 266, s: 1.75 }, center: { x: 200, y: 268, s: 1.8 }, right: { x: 285, y: 266, s: 1.75 },
          'back-left': { x: 95, y: 236, s: 1.4 }, 'back-center': { x: 205, y: 234, s: 1.4 }, 'back-right': { x: 300, y: 236, s: 1.4 },
          'on-stoop': { x: sx, y: stoop[1] - 4, s: 1.35, seat: true, face: -1 }, 'at-gate': { x: sx - 34, y: 226, s: 1.45 }, curb: { x: 240, y: 276, s: 1.85 },
        },
        crowd: [{ x: 20, y: 228, s: 1.35 }, { x: 150, y: 230, s: 1.35 }, { x: 255, y: 229, s: 1.35 }, { x: 385, y: 230, s: 1.35 }, { x: 60, y: 250, s: 1.6 }, { x: 340, y: 252, s: 1.6 }, { x: 160, y: 255, s: 1.65 }, { x: 245, y: 256, s: 1.65 }, { x: 10, y: 272, s: 1.85 }],
      };
    },
  },
});
locations.push(
  { id: 'park-slope-brownstones', name: 'Brownstone block off Seventh Avenue', hood: 'Park Slope', borough: 'Brooklyn', base: 'residential-street',
    opts: { style: 'brownstone', extras: ['planters', 'bins'], fall: true }, tags: ['street', 'residential', 'quiet'] },
  { id: 'strivers-row', name: "Strivers' Row, West 139th Street", hood: 'Harlem', borough: 'Manhattan', base: 'residential-street',
    opts: { style: 'brick-row', colors: [mix(P.sand, P.brick, 0.6), mix(P.sand, P.white, 0.2), mix(P.brick, P.sand, 0.4)], fence: 'iron', awn: P.navy, extras: ['planters'] }, tags: ['street', 'residential', 'historic'] },
  { id: 'astoria-frame-houses', name: 'Two-family houses on 29th Street', hood: 'Astoria', borough: 'Queens', base: 'residential-street',
    opts: { style: 'frame', awn: P.green, extras: ['statue', 'flag', 'bins'], fence: 'chain' }, tags: ['street', 'residential'] },
  { id: 'grand-concourse-side-street', name: 'Apartment block off the Grand Concourse', hood: 'Concourse', borough: 'Bronx', base: 'residential-street',
    opts: { style: 'apartment', number: '1150', extras: ['bikes'] }, tags: ['street', 'residential', 'apartments'] },
  { id: 'tottenville-lane', name: 'Detached houses near Amboy Road', hood: 'Tottenville', borough: 'Staten Island', base: 'residential-street',
    opts: { style: 'detached', fence: 'none', awn: P.navy, extras: ['flag', 'bikes'] }, tags: ['street', 'residential', 'suburban'] },
  { id: 'sunnyside-rowhouses', name: 'Rowhouses on 47th Street', hood: 'Sunnyside', borough: 'Queens', base: 'residential-street',
    opts: { style: 'brick-row', awn: P.green, fence: 'chain', extras: ['planters', 'bins'], trees: false }, tags: ['street', 'residential'] },
  { id: 'bed-stuy-block', name: 'Brownstone block on Macon Street', hood: 'Bedford-Stuyvesant', borough: 'Brooklyn', base: 'residential-street',
    opts: { style: 'brownstone', colors: [mix(P.woodDark, P.brick, 0.5), mix(P.sand, P.wood, 0.4), mix(P.woodDark, P.plum, 0.3)], extras: ['bikes', 'bins'] }, tags: ['street', 'residential'] },
);

// ---- under the el and the housing plaza ---------------------------------------
const LINE_COL = { 1: '#d82233', 2: '#d82233', 3: '#d82233', 4: '#009952', 5: '#009952', 6: '#009952', 7: '#9a38a1', A: '#0062cf', B: '#eb6800', D: '#eb6800', F: '#eb6800', M: '#eb6800', J: '#8e5c33', Z: '#8e5c33', N: '#f6bc26', Q: '#f6bc26', W: '#f6bc26' };
const lineBullet = (x, y, rr, id) => circle(x, y, rr, LINE_COL[id] || P.slate, { sw: 1 }) + text(x, y + rr * 0.4, id, { size: rr * 1.2, fill: ['N', 'Q', 'W'].includes(id) ? INK : '#fff', font: 'Helvetica,Arial,sans-serif', weight: 700 });
// A train of el cars along the deck, roofline at y, cars from x0 rightward.
function elTrain(c, x0, y, h, id) {
  let s = '';
  for (let x = x0; x < 420; x += 152) {
    s += rect(x, y, 148, h, mix(P.steel, P.white, 0.35), { sw: 1.4, rx: 3 }) + shade(x, y + h * 0.7, 148, h * 0.3, 'vlines', 0.4);
    for (let k = 0; k < 4; k++) {
      const wx = x + 10 + k * 36, w = rect(wx, y + 6, 22, h * 0.38, after(c) ? P.glow : mix(P.navy, P.slate, 0.3), { sw: 1 });
      s += after(c) ? shine(c, w) : w;
    }
    for (const dx of [32, 104]) s += rect(x + dx, y + 4, 12, h - 4, mix(P.steel, P.white, 0.15), { sw: 1 });
    s += lineBullet(x + 74, y + h * 0.66, 4.6, id);
  }
  return s;
}
// A riveted steel el column at x, from y0 down to y1.
function elColumn(x, y0, y1, w, col) {
  let s = rect(x - w / 2, y0, w, y1 - y0, col, { sw: 1.4 }) + rect(x - w / 2 + 3, y0, 3, y1 - y0, mix(col, P.white, 0.2), { sw: 0 }) + line(x + w / 2 - 4, y0, x + w / 2 - 4, y1, { sw: 0.8, op: 0.6 });
  for (let y = y0 + 10; y < y1 - 20; y += 14) s += circle(x - w / 2 + 5, y, 0.9, INK, { sw: 0 }) + circle(x + w / 2 - 6, y, 0.9, INK, { sw: 0 });
  s += poly([[x - w / 2 - 22, y0 + 2], [x + w / 2 + 22, y0 + 2], [x + w / 2, y0 + 26], [x - w / 2, y0 + 26]], col, { sw: 1.2 }) + shade(x - w / 2 - 20, y0 + 2, w + 40, 22, 'cross', 0.4);
  s += rect(x - w / 2 - 6, y1 - 22, w + 12, 22, mix(col, INK, 0.2), { sw: 1.3 }) + rect(x - w / 2 - 9, y1 - 6, w + 18, 6, P.concrete, { sw: 1.1 });
  return s;
}

Object.assign(bases, {
  // The sidewalk under an elevated line: shops in the shade, steel columns, the girder overhead, a train passing.
  // opts: signs [3 shops], awnings [3], line ('4'), train (true), steel ('green'|'dark'|'blue'|'rust'), station (stairs sign text or ''), wall
  'under-el': {
    label: 'Under the elevated train',
    draw(c) {
      const o = c.opts, r = c.r, id = o.line || '4';
      const col = { green: mix(P.green, P.dark, 0.35), dark: mix(P.slate, P.dark, 0.5), blue: mix(P.blue, P.slate, 0.5), rust: mix(P.rust, P.dark, 0.35) }[o.steel || 'green'] || o.steel;
      const signs = o.signs || ['DELI GROCERY', 'TIRE SHOP', 'CHECK CASHING'], aw = o.awnings || [];
      let back = sky(c, 0, 0, 400, 60, { skyline: false });
      back += facade(c, -10, 20, 420, 100, o.wall || r.pick(BRICKS), { cols: 9, rows: 2, y0: 56, vg: 30, ww: 16, wh: 20, cornice: false });
      // shops at street level, in the el's shadow
      [[-10, 140], [130, 140], [270, 140]].forEach(([x0, w], i) => { back += shopfront(c, x0, 116, w, 214, signs[i] || 'BODEGA', awnCol(c, aw[i]), { doorLeft: i === 1, gate: c.dark && i === 2 }); });
      back += rect(-2, 74, 404, 54, INK, { sw: 0, op: after(c) ? 0.1 : 0.32 }) + shade(-2, 74, 404, 54, 'cross', 0.35);
      // the structure: train, deck girder, the underside
      if (o.train !== false) back += elTrain(c, r.int(-140, -20), 2, 34, id);
      else back += rect(-2, 28, 404, 8, mix(col, P.dark, 0.3), { sw: 1 }) + Array.from({ length: 30 }, (_, i) => line(i * 14, 24, i * 14 + 4, 36, { sw: 0.8 })).join('');
      back += rect(-2, 36, 404, 36, col, { sw: 1.5 }) + shade(-2, 36, 404, 36, 'vlines', 0.25);
      for (let x = 10; x < 400; x += 40) back += line(x, 36, x, 72, { sw: 1.1 }) + Array.from({ length: 4 }, (_, k) => circle(x + 4, 42 + k * 8, 0.9, INK, { sw: 0 })).join('');
      back += rect(-2, 72, 404, 8, mix(col, INK, 0.45), { sw: 1.2 });
      for (let x = -30; x < 420; x += 40) back += line(x, 80, x + 40, 92, { sw: 0.9, op: 0.6 }) + line(x + 40, 80, x, 92, { sw: 0.9, op: 0.6 });
      back += rect(-2, 90, 404, 4, mix(col, INK, 0.3), { sw: 1 });
      if (o.station) {
        // the station stair climbing to the mezzanine, right side
        back += poly([[300, 214], [330, 214], [396, 94], [372, 94]], mix(col, P.gray, 0.3), { sw: 1.3 }) + shade(300, 94, 96, 120, 'hlines', 0.5);
        back += line(296, 196, 368, 92, { sw: 1.6 }) + line(296, 196, 296, 214, { sw: 1.6 });
        back += rect(302, 166, 54, 14, INK, { sw: 1 }) + label(329, 176, o.station, 50, 8) + lineBullet(366, 173, 6, id);
        for (const gx of [296, 286]) { const gl = circle(gx, 186, 4, P.green, { sw: 1 }); back += after(c) ? shine(c, gl) : gl; }
        back += capsule([[291, 214], [291, 190]], 2, P.dark);
      }
      // sidewalk, striped with the shadow of the ties
      back += sidewalk(c, 214, 300, { step: 70 });
      if (!c.dark && c.wx !== 'rain' && c.wx !== 'gray') for (let x = -60; x < 420; x += 34) back += poly([[x, 214], [x + 12, 214], [x + 52, 300], [x + 34, 300]], INK, { sw: 0, op: 0.13 });
      if (c.wx === 'rain') for (let i = 0; i < 8; i++) back += ellipse(r.range(10, 390), r.range(222, 296), r.range(8, 18), 1.8, '#c9d4d8', { sw: 0, op: 0.7 });
      // sodium lamps under the girder
      for (const x of [110, 290]) {
        const l = rect(x - 8, 94, 16, 5, after(c) ? '#ffcf7a' : P.gray, { sw: 1, rx: 2 });
        back += after(c) ? shine(c, l) : l; if (after(c)) pool(c, x, 250, 80, 18, '#ffcf7a', 0.25);
      }
      if (r.chance(0.7)) back += pigeons(c, 3, 100, 300, 246);
      back += basket(250, 232, 0.9);
      // the near columns in front of people
      let front = elColumn(24, 80, 302, 22, col) + elColumn(378, 80, 302, 22, col);
      if (o.signs2 !== false) front += rect(10, 170, 28, 30, P.white, { sw: 1 }) + text(24, 180, 'NO', { size: 6, fill: P.red }) + text(24, 188, 'PARKING', { size: 4.4, fill: P.red }) + text(24, 195, 'ANYTIME', { size: 4.4, fill: P.red });
      front += precip(c, 0, 94, 400, 206);
      return {
        back, front,
        slots: {
          left: { x: 112, y: 278, s: 1.8 }, center: { x: 200, y: 282, s: 1.85 }, right: { x: 288, y: 278, s: 1.8 },
          'back-left': { x: 90, y: 236, s: 1.4 }, 'back-center': { x: 205, y: 232, s: 1.35 }, 'back-right': { x: 300, y: 236, s: 1.4 },
          'by-column': { x: 58, y: 292, s: 1.9, face: 1 }, 'in-doorway': { x: 145, y: 214, s: 1.32 },
          ...(o.station ? { 'on-stairs': { x: 330, y: 170, s: 1.05, face: 1 } } : {}),
        },
        crowd: [{ x: 30, y: 222, s: 1.3 }, { x: 250, y: 224, s: 1.3 }, { x: 370, y: 226, s: 1.3 }, { x: 150, y: 228, s: 1.35 }, { x: 65, y: 252, s: 1.6 }, { x: 340, y: 254, s: 1.6 }, { x: 165, y: 258, s: 1.65 }, { x: 240, y: 260, s: 1.65 }, { x: 330, y: 296, s: 1.95 }],
      };
    },
  },

  // The open ground between public-housing towers: lawns behind hoop fences, paths, benches, a playground edge.
  // opts: brick, towers (2|3), sign (building number), playground (true), chess, garden, board (tenant notice text), trees (true)
  'housing-plaza': {
    label: 'Housing development plaza',
    draw(c) {
      const o = c.opts, r = c.r, brick = o.brick || mix(P.brick, P.rust, 0.3);
      let back = sky(c, 0, 0, 400, 200);
      const tower = (x0, w, top, col, small) => {
        let s = facade(c, x0, top, w, 210 - top, col, { cols: Math.round(w / (small ? 14 : 20)), rows: Math.floor((200 - top) / (small ? 14 : 20)), ww: small ? 6 : 9, wh: small ? 7 : 11, vg: small ? 14 : 20, y0: 8, sill: mix(col, P.white, 0.4), p: 0.45, patOp: small ? 0.15 : 0.3 });
        s += rect(x0 + w * 0.42, top - 6, w * 0.16, 210 - top + 6, mix(col, P.white, 0.15), { sw: 1.2 }) + shade(x0 + w * 0.42, top - 6, w * 0.16, 210 - top, 'brick', 0.25);
        s += rect(x0 + w * 0.4, top - 14, w * 0.2, 9, mix(col, INK, 0.35), { sw: 1 });
        return s;
      };
      if ((o.towers || 3) >= 3) back += tower(150, 100, 70, mix(brick, P.sky, 0.45), true);
      back += tower(-30, 180, -20, brick) + tower(250, 180, 12, mix(brick, P.sand, 0.15));
      // entry canopies with the building numbers
      for (const [x, n] of [[90, o.sign || 'BLDG 3'], [330, o.sign2 || 'BLDG 4']]) {
        back += rect(x - 26, 176, 52, 34, mix(P.dark, P.wood, 0.3), { sw: 1.2 }) + rect(x - 20, 182, 18, 28, '#bcd2d8', { sw: 0.9 }) + rect(x + 2, 182, 18, 28, '#bcd2d8', { sw: 0.9 });
        back += rect(x - 34, 168, 68, 9, P.steel, { sw: 1.1 }) + rect(x - 18, 158, 36, 10, P.white, { sw: 1 }) + text(x, 166, n, { size: 7 });
        if (after(c)) { back += shine(c, rect(x - 30, 177, 60, 2, P.glow, { sw: 0 })); pool(c, x, 200, 30, 12, P.glow, 0.2); }
      }
      // lawns behind hoop fences, the path, a planted island
      back += rect(-2, 210, 404, 30, c.wx === 'snow' ? '#eef1ef' : mix(P.green, P.sage, 0.45), { sw: 1.2 }) + shade(-2, 210, 404, 30, 'dots', 0.25);
      back += rect(60, 210, 60, 30, mix(P.concrete, P.white, 0.2), { sw: 1 }) + poly([[300, 210], [360, 210], [372, 240], [312, 240]], mix(P.concrete, P.white, 0.2), { sw: 1 });
      if (o.trees !== false) for (const x of [30, 230]) { const t = tree(c, x, 232, 0.95, { h: 120 }); back += t.trunk + t.canopy; }
      if (o.garden) for (let i = 0; i < 3; i++) { const gx = 140 + i * 30; back += rect(gx, 222, 26, 12, P.woodDark, { sw: 1 }); if (c.wx !== 'snow') back += capsule([[gx + 8, 222], [gx + 8, 196]], 1.2, P.green) + circle(gx + 8, 194, 4.5, P.yellow, { sw: 0.9 }) + circle(gx + 8, 194, 1.8, P.woodDark, { sw: 0 }) + circle(gx + 18, 218, 4, P.green, { sw: 0.8 }); }
      if (o.playground !== false) {
        // the playground edge: safety surface, swing frame, a spring rider
        back += rect(240, 214, 66, 24, mix(P.rust, P.red, 0.4), { sw: 1 }) + line(244, 230, 252, 186, { sw: 2 }) + line(260, 230, 252, 186, { sw: 2 }) + line(286, 230, 294, 186, { sw: 2 }) + line(302, 230, 294, 186, { sw: 2 }) + line(250, 186, 296, 186, { sw: 2.4 });
        for (const sx of [264, 282]) back += line(sx, 187, sx, 216, { sw: 0.8 }) + line(sx + 8, 187, sx + 8, 216, { sw: 0.8 }) + rect(sx - 1, 215, 10, 3, INK, { sw: 0 });
        back += rect(246, 224, 4, 8, P.dark, { sw: 0 }) + ellipse(248, 222, 8, 4, P.yellow, { sw: 1 });
      }
      // hoop fence along the lawn edge
      for (let x = -4; x < 404; x += 12) back += path(`M${x} 240Q${x + 6} 230 ${x + 12} 240`, 'none', { sw: 1.2, stroke: mix(P.green, P.dark, 0.4) });
      back += rect(130, 226, 30, 12, P.white, { sw: 0.9 }) + text(145, 231.5, 'NO BALL', { size: 4.4, fill: P.red }) + text(145, 236.5, 'PLAYING', { size: 4.4, fill: P.red });
      back += sidewalk(c, 240, 300, { col: mix(P.concrete, P.gray, 0.15), step: 50, lean: 0 });
      for (let x = 0; x < 400; x += 50) back += line(-2, 270, 402, 270, { sw: 0.6, op: 0.3 });
      if (o.chess) back += [36].map(x => ellipse(x, 252, 20, 5, P.concrete, { sw: 1.2 }) + rect(x - 5, 252, 10, 20, P.concrete, { sw: 1.1 }) + shade(x - 10, 248, 20, 6, 'checker', 0.8) + rect(x + 22, 262, 10, 12, P.concrete, { sw: 1 })).join('');
      back += bench(330, 256, 72, mix(P.green, P.dark, 0.25));
      if (o.board) back += capsule([[372, 256], [372, 214]], 2, P.dark) + rect(356, 196, 34, 22, P.cream, { sw: 1 }) + label(373, 205, 'TENANTS', 30, 5, INK) + label(373, 213, o.board, 30, 4.6, P.red);
      back += postLamp(c, 392, 248, 100, P.dark, false) + postLamp(c, 8, 248, 100, P.dark, false);
      if (r.chance(0.6)) back += pigeons(c, 2, 150, 260, 262);
      return {
        back, front: precip(c),
        slots: {
          left: { x: 110, y: 280, s: 1.8 }, center: { x: 200, y: 284, s: 1.85 }, right: { x: 285, y: 282, s: 1.8 },
          'back-left': { x: 80, y: 252, s: 1.45 }, 'back-center': { x: 175, y: 250, s: 1.42 }, 'back-right': { x: 268, y: 254, s: 1.45 },
          'seat-1': { x: 316, y: 256, s: 1.4, seat: true, face: -1 }, 'seat-2': { x: 346, y: 256, s: 1.4, seat: true, face: -1 },
          'at-entrance': { x: 90, y: 212, s: 1.05, face: 0 },
        },
        crowd: [{ x: 330, y: 212, s: 0.95 }, { x: 140, y: 213, s: 0.95 }, { x: 60, y: 246, s: 1.4 }, { x: 240, y: 248, s: 1.42 }, { x: 380, y: 250, s: 1.45 }, { x: 150, y: 262, s: 1.6 }, { x: 30, y: 276, s: 1.75 }, { x: 370, y: 284, s: 1.85 }, { x: 250, y: 266, s: 1.65 }],
      };
    },
  },
});
locations.push(
  { id: 'jerome-avenue-el', name: 'Jerome Avenue under the 4', hood: 'Kingsbridge Heights', borough: 'Bronx', base: 'under-el',
    opts: { signs: ['JEROME AUTO GLASS', 'CUCHIFRITOS', 'MUFFLERS & BRAKES'], awnings: ['blue', 'yellow', 'red'], line: '4', steel: 'green', station: 'KINGSBRIDGE RD' }, tags: ['street', 'el', 'transit'] },
  { id: 'broadway-bushwick-el', name: 'Broadway under the J', hood: 'Bushwick', borough: 'Brooklyn', base: 'under-el',
    opts: { signs: ['RAINBOW FASHIONS', 'LA FAVORITA BAKERY', 'FURNITURE & MATTRESS'], awnings: ['plum', 'orange', 'teal'], line: 'J', steel: 'dark', train: true, wall: mix(P.brick, P.dark, 0.2) }, tags: ['street', 'el', 'transit'] },
  { id: 'brighton-beach-avenue', name: 'Brighton Beach Avenue under the Q', hood: 'Brighton Beach', borough: 'Brooklyn', base: 'under-el',
    opts: { signs: ['BLACK SEA GOURMET', 'PHARMACY', 'PELMENI HOUSE'], awnings: ['blue', 'green', 'red'], line: 'Q', steel: 'blue', station: 'BRIGHTON BEACH', wall: P.sand }, tags: ['street', 'el', 'transit'] },
  { id: 'thirty-first-street-astoria', name: '31st Street under the N', hood: 'Astoria', borough: 'Queens', base: 'under-el',
    opts: { signs: ['ATHENS GRILL', 'ASTORIA LOCKSMITH', 'CAFE LYRA'], awnings: ['blue', 'brick', 'teal'], line: 'N', steel: 'dark', train: false }, tags: ['street', 'el', 'transit'] },
  { id: 'westchester-avenue-el', name: 'Westchester Avenue under the 6', hood: 'Parkchester', borough: 'Bronx', base: 'under-el',
    opts: { signs: ['WESTCHESTER SNEAKERS', 'COCO HELADO', 'BEEPER & PHONE'], awnings: ['red', 'yellow', 'plum'], line: '6', steel: 'rust', station: 'CASTLE HILL AV' }, tags: ['street', 'el', 'transit'] },
  { id: 'broadway-manhattanville-viaduct', name: 'Broadway under the 1 at 125th', hood: 'Manhattanville', borough: 'Manhattan', base: 'under-el',
    opts: { signs: ['VIADUCT DINER', 'COPY & PRINT', 'BROADWAY WINES'], awnings: ['red', 'green', 'blue'], line: '1', steel: 'green', train: true, wall: mix(P.sand, P.concrete, 0.4) }, tags: ['street', 'el', 'transit'] },

  { id: 'mott-haven-houses', name: 'Housing plaza off Brook Avenue', hood: 'Mott Haven', borough: 'Bronx', base: 'housing-plaza',
    opts: { sign: 'BLDG 2', sign2: 'BLDG 3', chess: true, board: 'MEETING THURS', playground: true }, tags: ['housing', 'plaza', 'residential'] },
  { id: 'avenue-d-houses', name: 'Housing plaza on Avenue D', hood: 'Lower East Side', borough: 'Manhattan', base: 'housing-plaza',
    opts: { brick: mix(P.brick, P.dark, 0.25), sign: '120', sign2: '130', garden: true, board: 'COAT DRIVE', playground: false }, tags: ['housing', 'plaza', 'residential'] },
  { id: 'red-hook-houses', name: 'Housing plaza near Lorraine Street', hood: 'Red Hook', borough: 'Brooklyn', base: 'housing-plaza',
    opts: { brick: mix(P.brick, P.sand, 0.35), towers: 2, sign: 'BLDG 7', sign2: 'BLDG 8', playground: true, garden: true }, tags: ['housing', 'plaza', 'residential'] },
  { id: 'astoria-waterfront-houses', name: 'Housing plaza by 8th Street', hood: 'Astoria', borough: 'Queens', base: 'housing-plaza',
    opts: { brick: mix(P.rust, P.sand, 0.35), sign: '4-10', sign2: '4-20', chess: true, trees: true, board: 'FAMILY DAY' }, tags: ['housing', 'plaza', 'residential'] },
  { id: 'stapleton-houses', name: 'Housing plaza on Tompkins Avenue', hood: 'Stapleton', borough: 'Staten Island', base: 'housing-plaza',
    opts: { brick: mix(P.brick, P.plum, 0.3), towers: 2, sign: 'BLDG 1', sign2: 'BLDG 5', playground: true, board: 'BINGO FRI' }, tags: ['housing', 'plaza', 'residential'] },
);

// ---- bridges and waterfronts ----------------------------------------------------
// The far shore standing on the waterline y: 'manhattan' (towers), 'downtown', 'brooklyn' (low, a few towers),
// 'jersey' (mid towers), 'queens' (low, stacks), 'hills' (Staten Island / New Jersey green), 'bronx' (cliffs and apartments).
function shore(c, y, kind = 'manhattan') {
  const r = c.r, base = mix(c.T.sky[1], P.slate, c.dark ? 0.7 : 0.4);
  let s = '';
  const spec = { manhattan: [40, 130, 0.9], downtown: [50, 150, 0.9], brooklyn: [14, 60, 0.5], jersey: [24, 90, 0.7], queens: [10, 40, 0.35], hills: [0, 0, 0], bronx: [20, 54, 0.5] }[kind] || [30, 100, 0.7];
  if (kind === 'hills' || kind === 'bronx') s += path(`M-4 ${y}Q60 ${y - 34} 140 ${y - 22}T300 ${y - 30}T404 ${y - 18}L404 ${y}Z`, mix(P.green, base, 0.55), { sw: 1.2 });
  let x = -6;
  while (x < 406) {
    const w = r.range(12, 30), tall = r.chance(spec[2]), h = tall ? r.range(spec[0], spec[1]) : r.range(8, 26), col = mix(base, r.pick([P.sand, P.steel, P.brick, P.slate, P.sky]), 0.3);
    if (spec[1] === 0 && r.chance(0.7)) { x += w; continue; }
    s += rect(x, y - h, w, h, col, { sw: 1 });
    if (tall && h > 80 && r.chance(0.3)) s += poly([[x + w * 0.2, y - h], [x + w / 2, y - h - 14], [x + w * 0.8, y - h]], col, { sw: 1 }) + line(x + w / 2, y - h - 14, x + w / 2, y - h - 24, { sw: 0.8 });
    for (let wy = y - h + 4; wy < y - 3; wy += 6) for (let wx = x + 3; wx < x + w - 3; wx += 5) {
      if (c.dark && r.chance(0.4)) { s += rect(wx, wy, 2.4, 3, P.glow, { sw: 0 }); c.hole(rect(wx, wy, 2.4, 3, '#000', { sw: 0 })); } else if (r.chance(0.35)) s += rect(wx, wy, 2.4, 3, mix(col, INK, 0.25), { sw: 0 });
    }
    if (kind === 'queens' && r.chance(0.15)) s += rect(x + w / 2 - 3, y - h - 40, 6, 40, P.brick, { sw: 1 }) + rect(x + w / 2 - 3, y - h - 40, 6, 5, P.white, { sw: 0.6 });
    x += w + r.range(0, 4);
  }
  return s;
}
function water(c, y0, y1) {
  const r = c.r, col = mix(c.T.sky[1], P.teal, c.dark ? 0.5 : 0.55);
  let s = rect(-2, y0, 404, y1 - y0, col, { sw: 1 });
  for (let i = 0; i < 18; i++) { const x = r.range(-10, 390), y = r.range(y0 + 3, y1 - 2); s += line(x, y, x + r.range(8, 24), y, { sw: 0.8, stroke: mix(col, P.white, 0.5), op: 0.7 }); }
  if (c.dark) for (let i = 0; i < 10; i++) { const x = r.range(0, 400), y = r.range(y0 + 3, y1 - 2); s += shine(c, rect(x, y, r.range(4, 12), 1.2, P.glow, { sw: 0, op: 0.7 })); }
  return s;
}
function ferry(c, x, y, s, o = {}) {
  return scaled(x, y, s, () => {
    let t = path('M-60 0L-66 -14L66 -14L58 0Z', o.hull || P.orange, { sw: 1.3 }) + rect(-48, -28, 96, 14, P.white, { sw: 1.2 }) + rect(-36, -38, 72, 10, P.white, { sw: 1.1 }) + rect(-6, -46, 12, 8, o.hull || P.orange, { sw: 1 });
    for (let k = -44; k < 44; k += 10) t += rect(k, -25, 6, 6, after(c) ? P.glow : '#a9c3cc', { sw: 0.7 });
    if (o.name) t += text(0, -4, o.name, { size: 6, fill: P.white });
    return t;
  });
}
const RAIL = (y0, y1, col, kind = 'pipe') => {
  let s = '';
  if (kind === 'lattice') { s += rect(-2, y0, 404, 3, col, { sw: 1 }) + rect(-2, y1 - 3, 404, 3, col, { sw: 1 }); for (let x = -2; x < 404; x += 10) s += line(x, y0 + 3, x + 10, y1 - 3, { sw: 0.9, stroke: col }) + line(x + 10, y0 + 3, x, y1 - 3, { sw: 0.9, stroke: col }); }
  else if (kind === 'fence') { s += rect(-2, y0, 404, y1 - y0, 'none', { sw: 0 }) + shade(-2, y0, 404, y1 - y0, 'cross', 0.8) + line(-2, y0, 402, y0, { sw: 1.6, stroke: col }); for (let x = 0; x < 404; x += 40) s += line(x, y0, x, y1, { sw: 2, stroke: col }); }
  else if (kind === 'iron') { s += line(-2, y0, 402, y0, { sw: 2.4, stroke: col }) + line(-2, y1 - 2, 402, y1 - 2, { sw: 1.4, stroke: col }); for (let x = 0; x < 404; x += 7) s += line(x, y0, x, y1, { sw: 0.9, stroke: col }); for (let x = 0; x < 404; x += 56) s += rect(x - 2.5, y0 - 4, 5, y1 - y0 + 4, col, { sw: 0.8 }) + circle(x, y0 - 5, 2.6, col, { sw: 0.8 }); }
  else { s += line(-2, y0, 402, y0, { sw: 2.6, stroke: col }) + line(-2, (y0 + y1) / 2, 402, (y0 + y1) / 2, { sw: 1.4, stroke: col }); for (let x = 0; x < 404; x += 48) s += line(x, y0, x, y1, { sw: 2, stroke: col }); }
  return s;
};

Object.assign(bases, {
  // On a bridge walkway, looking out across the railing at the river and the far shore.
  // opts: kind ('brooklyn'|'manhattan'|'williamsburg'|'queensboro'|'highbridge'), view (shore kind), train (a line letter or ''), tram
  'bridge-promenade': {
    label: 'Bridge promenade',
    draw(c) {
      const o = c.opts, r = c.r, kind = o.kind || 'brooklyn';
      const steel = { brooklyn: mix(P.sand, P.gray, 0.5), manhattan: mix(P.sky, P.slate, 0.5), williamsburg: mix(P.rust, P.rose, 0.35), queensboro: mix(P.sand, P.concrete, 0.3), highbridge: P.dark }[kind];
      let back = sky(c, 0, 0, 400, 200, { skyline: false });
      const shoreY = kind === 'highbridge' ? 190 : 176;
      back += shore(c, shoreY, o.view || (kind === 'highbridge' ? 'bronx' : 'manhattan'));
      back += water(c, shoreY, 214);
      if (o.tram) back += line(-2, 60, 402, 120, { sw: 1 }) + line(-2, 66, 402, 126, { sw: 1 }) + scaled(o.tramX ?? 120, 84, 1, () => line(0, -8, 0, 4, { sw: 1.2 }) + rect(-16, 4, 32, 20, P.red, { sw: 1.2, rx: 3 }) + rect(-12, 8, 24, 8, after(c) ? P.glow : '#a9c3cc', { sw: 0.8 }));
      let front = '';
      if (kind === 'brooklyn') {
        // the granite tower with its two pointed arches, cables fanning from the top
        const tx = 300;
        back += rect(tx - 10, -10, 130, 230, mix(P.sand, P.gray, 0.35), { sw: 1.6 }) + shade(tx - 10, -10, 130, 230, 'brick', 0.25);
        for (const ax of [tx + 8, tx + 66]) back += path(`M${ax} 220L${ax} 80Q${ax + 22} 30 ${ax + 44} 80L${ax + 44} 220Z`, mix(c.T.sky[1], P.white, 0.2), { sw: 1.4 });
        back += rect(tx - 14, 40, 138, 8, mix(P.sand, P.dark, 0.3), { sw: 1.2 });
        for (let i = 0; i < 9; i++) back += line(tx - 6, 20 + i * 2, -10, 70 + i * 22, { sw: 0.8, stroke: INK, op: 0.75 });
        back += path(`M${tx - 6} 14Q140 150 -10 120`, 'none', { sw: 3, stroke: steel });
        for (let x = 10; x < tx - 10; x += 16) { const yy = 14 + (1 - (x - (-10)) / (tx + 4)) * 0 + 0; back += line(x, 128 - (x * 0.1) + (x < 140 ? 0 : 0), x, 206, { sw: 0.7, op: 0.6 }); }
        back += RAIL(184, 214, mix(P.dark, steel, 0.2), 'lattice');
        back += rect(-2, 214, 404, 86, mix(P.wood, P.sand, 0.35), { sw: 1.2 });
        for (let y = 220; y < 300; y += 7 + (y - 214) * 0.08) back += line(-2, y, 402, y, { sw: 0.7, op: 0.45 });
        back += rect(-2, 250, 404, 2.4, P.white, { sw: 0, op: 0.7 }) + text(60, 270, 'PEDESTRIANS', { size: 7, fill: P.white, op: 0.8 });
        front += postLamp(c, 22, 298, 150, mix(P.dark, P.navy, 0.3), false);
      } else if (kind === 'queensboro') {
        // cantilever trusses overhead: diagonals and the spiky finials
        back += RAIL(184, 214, steel, 'fence');
        for (let x = -40; x < 420; x += 60) back += line(x, 0, x + 60, 110, { sw: 3, stroke: steel }) + line(x + 60, 0, x, 110, { sw: 3, stroke: steel }) + line(x, 0, x, 214, { sw: 4, stroke: steel });
        back += rect(-2, 104, 404, 10, steel, { sw: 1.2 }) + rect(-2, -2, 404, 12, steel, { sw: 1.2 }) + shade(-2, -2, 404, 12, 'cross', 0.4);
        for (let x = -40; x < 420; x += 60) back += poly([[x - 4, -2], [x, -14], [x + 4, -2]], steel, { sw: 1 });
        back += rect(-2, 214, 404, 86, mix(P.concrete, P.gray, 0.35), { sw: 1.2 }) + shade(-2, 214, 404, 86, 'dots', 0.3);
      } else if (kind === 'highbridge') {
        // the old aqueduct walk: brick paving, a low ornamental rail, the water tower beyond
        back += rect(330, 60, 28, 130, mix(P.sand, P.gray, 0.2), { sw: 1.3 }) + poly([[326, 60], [344, 36], [362, 60]], mix(P.slate, P.dark, 0.3), { sw: 1.2 }) + rect(338, 76, 8, 14, P.dark, { sw: 0.8 });
        back += RAIL(190, 214, P.dark, 'iron');
        back += rect(-2, 214, 404, 86, mix(P.brick, P.sand, 0.45), { sw: 1.2 }) + shade(-2, 214, 404, 86, 'brick', 0.5);
        front += postLamp(c, 22, 298, 130, P.dark, true) + postLamp(c, 380, 298, 130, P.dark, true);
      } else {
        // manhattan / williamsburg: a fenced path along steel trusses, a train beyond the fence
        const fenceTop = 100;
        if (o.train) back += elTrain(c, r.int(-120, -10), 150, 30, o.train);
        for (let x = -20; x < 420; x += 70) back += line(x, 30, x + 70, 180, { sw: 3.4, stroke: steel }) + line(x + 70, 30, x, 180, { sw: 3.4, stroke: steel }) + line(x, 20, x, 214, { sw: 5, stroke: steel });
        back += rect(-2, 18, 404, 14, steel, { sw: 1.3 }) + shade(-2, 18, 404, 14, 'cross', 0.4);
        back += rect(-2, fenceTop, 404, 114, 'none', { sw: 0 }) + shade(-2, fenceTop, 404, 114, 'cross', 0.55) + line(-2, fenceTop, 402, fenceTop, { sw: 2, stroke: P.steel }) + line(-2, 214, 402, 214, { sw: 2 });
        const pathCol = kind === 'manhattan' ? mix(P.green, P.sage, 0.3) : mix(P.concrete, P.gray, 0.3);
        back += rect(-2, 214, 404, 86, pathCol, { sw: 1.2 }) + shade(-2, 214, 404, 86, 'dots', 0.25) + rect(-2, 256, 404, 2.4, P.white, { sw: 0, op: 0.8 });
        back += scaled(300, 280, 0.6, () => circle(-14, 0, 9, 'none', { sw: 2, stroke: P.white }) + circle(14, 0, 9, 'none', { sw: 2, stroke: P.white }) + path('M-14 0L-2 -12L14 0M-2 -12L-4 -18', 'none', { sw: 2, stroke: P.white }));
        if (kind === 'williamsburg') back += label(120, 150, o.tag || 'HOLA BK', 60, 10, P.yellow, { rot: -4 });
        front += postLamp(c, 380, 298, 160, steel, false);
      }
      if (c.wx === 'snow') back += rect(-2, 214, 404, 6, '#f4f6f6', { sw: 0 });
      if (c.wx === 'rain') for (let i = 0; i < 6; i++) back += ellipse(r.range(20, 380), r.range(230, 296), r.range(10, 22), 2, '#c9d4d8', { sw: 0, op: 0.6 });
      if (r.chance(0.4)) back += pigeons(c, 1, 60, 340, 222);
      front += precip(c);
      return {
        back, front,
        slots: {
          left: { x: 112, y: 282, s: 1.8 }, center: { x: 200, y: 286, s: 1.85 }, right: { x: 288, y: 282, s: 1.8 },
          'back-left': { x: 90, y: 238, s: 1.42 }, 'back-center': { x: 200, y: 236, s: 1.4 }, 'back-right': { x: 300, y: 238, s: 1.42 },
          'at-railing': { x: 160, y: 224, s: 1.3, face: 2 }, 'at-railing-2': { x: 245, y: 224, s: 1.3, face: 2 },
        },
        crowd: [{ x: 30, y: 222, s: 1.25 }, { x: 360, y: 223, s: 1.25 }, { x: 130, y: 226, s: 1.3 }, { x: 270, y: 228, s: 1.32 }, { x: 60, y: 250, s: 1.55 }, { x: 345, y: 252, s: 1.58 }, { x: 160, y: 258, s: 1.65 }, { x: 250, y: 262, s: 1.68 }, { x: 20, y: 290, s: 1.9 }],
      };
    },
  },

  // A riverside walk: paving, a railing, the water with a ferry, the far shore.
  // opts: view (shore kind), ferry (name or ''), ferryCol, paving ('hex'|'planks'|'concrete'|'brick'), rail ('pipe'|'iron'|'lattice'),
  //   gantry (Long Island City gantries), bridge ('verrazzano'|'brooklyn'|''), trees, pier (pilings)
  'waterfront-esplanade': {
    label: 'Waterfront esplanade',
    draw(c) {
      const o = c.opts, r = c.r;
      let back = sky(c, 0, 0, 400, 190, { skyline: false });
      if (o.bridge === 'verrazzano') {
        back += rect(40, 70, 8, 110, mix(P.steel, c.T.sky[1], 0.4), { sw: 1 }) + rect(360, 70, 8, 110, mix(P.steel, c.T.sky[1], 0.4), { sw: 1 });
        back += path('M-10 140Q44 60 44 70Q204 170 364 70Q370 62 410 130', 'none', { sw: 1.6 }) + rect(-2, 138, 404, 5, mix(P.steel, c.T.sky[1], 0.3), { sw: 1 });
        if (after(c)) for (let x = 0; x < 400; x += 18) c.lit(circle(x, 137, 1.2, P.glow, { sw: 0 }));
      }
      back += shore(c, 176, o.view || 'manhattan');
      if (o.bridge === 'brooklyn') { back += rect(250, 90, 26, 86, mix(P.sand, P.gray, 0.4), { sw: 1.2 }) + path('M150 170Q210 110 252 92M274 92Q330 120 410 160', 'none', { sw: 1.3 }) + rect(-2, 150, 404, 5, mix(P.sand, P.gray, 0.4), { sw: 1 }); }
      back += water(c, 176, 212);
      if (o.ferry !== '' && o.ferry !== false) back += ferry(c, o.ferryX ?? r.int(60, 160), 198, 0.7, { hull: o.ferryCol || P.orange, name: o.ferry || '' });
      if (o.gantry) for (const gx of [30, 120]) back += rect(gx, 110, 8, 100, P.dark, { sw: 1 }) + rect(gx + 50, 110, 8, 100, P.dark, { sw: 1 }) + rect(gx - 6, 100, 70, 14, P.dark, { sw: 1.1 }) + text(gx + 29, 111, 'LONG ISLAND', { size: 6.4, fill: P.white }) + line(gx, 150, gx + 58, 120, { sw: 1.4 });
      if (o.pier) for (let x = 230; x < 400; x += 18) back += rect(x, 196, 5, 18, P.woodDark, { sw: 0.9 });
      const railCol = o.railCol || (o.rail === 'iron' ? P.dark : P.steel);
      back += RAIL(192, 216, railCol, o.rail || 'pipe');
      const pav = o.paving || 'concrete', pc = { hex: mix(P.gray, P.slate, 0.25), planks: mix(P.wood, P.sand, 0.4), concrete: mix(P.concrete, P.white, 0.2), brick: mix(P.brick, P.sand, 0.5) }[pav];
      back += rect(-2, 216, 404, 84, pc, { sw: 1.2 }) + shade(-2, 216, 404, 84, { hex: 'smalltile', planks: 'planks', concrete: 'tile', brick: 'brick' }[pav], 0.5);
      if (c.wx === 'snow') back += rect(-2, 216, 404, 6, '#f4f6f6', { sw: 0 });
      if (c.wx === 'rain') for (let i = 0; i < 6; i++) back += ellipse(r.range(20, 380), r.range(230, 296), r.range(10, 22), 2, '#c9d4d8', { sw: 0, op: 0.6 });
      if (o.trees) { const t = tree(c, 360, 236, 0.9, { h: 120 }); back += t.trunk + t.canopy; back += rect(340, 228, 40, 10, mix(P.green, P.dark, 0.3), { sw: 1 }); }
      back += bench(o.trees ? 290 : 330, 244, 70, o.benchCol || P.wood);
      back += postLamp(c, 30, 246, 120, o.lampCol || P.dark, o.globe !== false);
      if (o.lifering !== false) back += circle(240, 204, 7, P.orange, { sw: 1.2 }) + circle(240, 204, 3.5, mix(P.teal, P.dark, 0.2), { sw: 1 });
      if (r.chance(0.5)) back += animal('pigeon', r.int(100, 300), 226, 0.8);
      return {
        back, front: precip(c),
        slots: {
          left: { x: 110, y: 282, s: 1.8 }, center: { x: 200, y: 286, s: 1.85 }, right: { x: 288, y: 282, s: 1.8 },
          'back-left': { x: 85, y: 236, s: 1.42 }, 'back-center': { x: 190, y: 234, s: 1.4 }, 'back-right': { x: 250, y: 238, s: 1.42 },
          'seat-1': { x: (o.trees ? 290 : 330) - 16, y: 244, s: 1.4, seat: true, face: 2 }, 'seat-2': { x: (o.trees ? 290 : 330) + 16, y: 244, s: 1.4, seat: true, face: 2 },
          'at-railing': { x: 150, y: 222, s: 1.28, face: 2 },
        },
        crowd: [{ x: 60, y: 222, s: 1.25 }, { x: 370, y: 224, s: 1.28 }, { x: 140, y: 228, s: 1.3 }, { x: 230, y: 228, s: 1.3 }, { x: 40, y: 254, s: 1.55 }, { x: 350, y: 258, s: 1.6 }, { x: 160, y: 262, s: 1.65 }, { x: 250, y: 264, s: 1.7 }, { x: 380, y: 292, s: 1.9 }],
      };
    },
  },
});
locations.push(
  { id: 'brooklyn-bridge-promenade', name: 'Brooklyn Bridge promenade', hood: 'Brooklyn Bridge', borough: 'Manhattan', base: 'bridge-promenade',
    opts: { kind: 'brooklyn', view: 'downtown' }, tags: ['bridge', 'river', 'landmark'] },
  { id: 'manhattan-bridge-bike-path', name: 'Manhattan Bridge bike path', hood: 'Dumbo', borough: 'Brooklyn', base: 'bridge-promenade',
    opts: { kind: 'manhattan', view: 'brooklyn', train: 'B' }, tags: ['bridge', 'bike', 'river'] },
  { id: 'williamsburg-bridge-walkway', name: 'Williamsburg Bridge walkway', hood: 'Williamsburg', borough: 'Brooklyn', base: 'bridge-promenade',
    opts: { kind: 'williamsburg', view: 'manhattan', train: 'J', tag: 'HOLA BK' }, tags: ['bridge', 'bike', 'river'] },
  { id: 'queensboro-bridge-path', name: 'Queensboro Bridge north outer roadway', hood: 'Long Island City', borough: 'Queens', base: 'bridge-promenade',
    opts: { kind: 'queensboro', view: 'manhattan', tram: true }, tags: ['bridge', 'bike', 'river'] },
  { id: 'high-bridge-walk', name: 'The High Bridge over the Harlem River', hood: 'Highbridge', borough: 'Bronx', base: 'bridge-promenade',
    opts: { kind: 'highbridge', view: 'bronx' }, tags: ['bridge', 'river', 'landmark', 'quiet'] },

  { id: 'brooklyn-bridge-park-pier', name: 'Brooklyn Bridge Park, Pier 1', hood: 'Brooklyn Heights', borough: 'Brooklyn', base: 'waterfront-esplanade',
    opts: { view: 'downtown', ferry: 'NYC FERRY', ferryCol: P.navy, paving: 'planks', rail: 'pipe', bridge: 'brooklyn', trees: true }, tags: ['waterfront', 'park', 'river'] },
  { id: 'gantry-plaza', name: 'Gantry Plaza waterfront', hood: 'Hunters Point', borough: 'Queens', base: 'waterfront-esplanade',
    opts: { view: 'manhattan', gantry: true, ferry: '', paving: 'planks', rail: 'pipe', railCol: P.dark, benchCol: P.steel, globe: false }, tags: ['waterfront', 'park', 'river'] },
  { id: 'battery-park-city-esplanade', name: 'Battery Park City esplanade', hood: 'Battery Park City', borough: 'Manhattan', base: 'waterfront-esplanade',
    opts: { view: 'jersey', ferry: 'WATER TAXI', ferryCol: P.yellow, paving: 'hex', rail: 'iron', trees: true }, tags: ['waterfront', 'park', 'river'] },
  { id: 'carl-schurz-esplanade', name: 'East River esplanade at Carl Schurz Park', hood: 'Yorkville', borough: 'Manhattan', base: 'waterfront-esplanade',
    opts: { view: 'queens', ferry: '', paving: 'hex', rail: 'iron', trees: true, lifering: false }, tags: ['waterfront', 'park', 'river', 'quiet'] },
  { id: 'st-george-esplanade', name: 'St. George waterfront by the ferry terminal', hood: 'St. George', borough: 'Staten Island', base: 'waterfront-esplanade',
    opts: { view: 'downtown', ferry: 'STATEN ISLAND', ferryCol: P.orange, ferryX: 230, paving: 'brick', rail: 'pipe', pier: true }, tags: ['waterfront', 'ferry', 'harbor'] },
  { id: 'shore-road-promenade', name: 'Shore Road promenade', hood: 'Bay Ridge', borough: 'Brooklyn', base: 'waterfront-esplanade',
    opts: { view: 'hills', bridge: 'verrazzano', ferry: '', paving: 'concrete', rail: 'pipe', railCol: P.green, lampCol: P.green }, tags: ['waterfront', 'harbor', 'quiet'] },
);

// ---- alleys and parking lots --------------------------------------------------
// Goods stacked by a kitchen door, by cuisine.
function deliveries(c, x, y, kind) {
  const r = c.r;
  let s = '';
  const box = (bx, by, w, h, col, lab) => rect(bx, by - h, w, h, col, { sw: 1.1 }) + line(bx, by - h + 4, bx + w, by - h + 4, { sw: 0.6, op: 0.5 }) + (lab ? text(bx + w / 2, by - h / 2 + 2, lab, { size: Math.min(6, w / (lab.length * 0.6)), fill: INK }) : '');
  if (kind === 'chinese') s += box(x, y, 30, 16, mix(P.sand, P.wood, 0.3), 'BOK CHOY') + box(x + 2, y - 16, 26, 14, mix(P.sand, P.wood, 0.3), 'GINGER') + rect(x + 34, y - 26, 18, 26, P.white, { sw: 1 }) + text(x + 43, y - 10, '米', { size: 9, fill: P.red });
  else if (kind === 'italian' || kind === 'pizza') s += rect(x, y - 24, 22, 24, P.white, { sw: 1, rx: 3 }) + text(x + 11, y - 9, 'FLOUR', { size: 4.8 }) + Array.from({ length: 3 }, (_, i) => rect(x + 26 + i * 10, y - 14, 9, 14, P.red, { sw: 0.9 }) + rect(x + 26 + i * 10, y - 10, 9, 5, P.green, { sw: 0 })).join('') + box(x + 2, y - 24, 20, 10, mix(P.sand, P.wood, 0.3), '');
  else if (kind === 'caribbean') s += box(x, y, 30, 18, mix(P.sand, P.wood, 0.3), 'PLANTAIN') + Array.from({ length: 3 }, (_, i) => ellipse(x + 8 + i * 8, y - 21, 5, 2.4, P.green, { sw: 0.8 })).join('') + rect(x + 34, y - 22, 18, 22, P.yellow, { sw: 1, rx: 2 }) + text(x + 43, y - 9, 'OIL', { size: 5 });
  else s += box(x, y, 30, 18, mix(P.sand, P.wood, 0.3), 'EGGS') + box(x + 32, y, 22, 26, mix(P.sand, P.wood, 0.3), 'BUNS');
  return s;
}
const crateStack = (c, x, y, h, cols) => { let s = '', yy = y; for (let i = 0; yy > y - h + 1; i++) { s += crate(x - 12, yy - 16, 24, 16, cols[i % cols.length]); yy -= 16; } return s; };

Object.assign(bases, {
  // Behind a restaurant: the service door under a caged bulb, crates, a dumpster, the fire escape, a slice of street at the alley's end.
  // opts: name, cuisine ('chinese'|'italian'|'pizza'|'caribbean'|'diner'), wall, door (colour), dumpster (colour), carter (name on dumpster),
  //   lights (string lights over the alley), mural (text), cat
  'restaurant-alley': {
    label: 'Alley behind a restaurant',
    draw(c) {
      const o = c.opts, r = c.r, wall = o.wall || r.pick(BRICKS), kind = o.cuisine || 'diner';
      let back = rect(-2, -2, 404, 240, wall, { sw: 1.4 }) + shade(-2, -2, 404, 240, 'brick', 0.45);
      // the end of the alley: a bright slice of the street beyond
      back += c.clip(rect(206, 40, 46, 198, '#fff', { sw: 0 }), sky(c, 206, 40, 46, 120, { skyline: false }) + rect(206, 120, 46, 118, mix(P.brick, P.sand, 0.4), { sw: 1 }) + win(c, 214, 132, 12, 16) + win(c, 232, 132, 12, 16) + rect(206, 196, 46, 42, mix(P.concrete, P.white, 0.2), { sw: 1 }) + car(c, 230, 236, 0.26, r.pick(CARS), { on: true }));
      back += rect(204, 38, 50, 200, 'none', { sw: 2 }) + rect(198, -2, 8, 240, mix(wall, INK, 0.25), { sw: 1.2 }) + rect(252, -2, 8, 240, mix(wall, INK, 0.25), { sw: 1.2 });
      // upper storeys: barred windows and the fire escape
      for (const wx of [30, 110, 290, 350]) back += win(c, wx, 30, 26, 32, { p: 0.4 }) + Array.from({ length: 4 }, (_, k) => line(wx + 4 + k * 6, 30, wx + 4 + k * 6, 62, { sw: 0.8 })).join('');
      back += fireEscape(280, [76, 130], 110) + line(300, 130, 300, 176, { sw: 1 }) + line(308, 130, 308, 176, { sw: 1 });
      for (let y = 136; y < 176; y += 6) back += line(300, y, 308, y, { sw: 0.7 });
      // kitchen exhaust and the service door with its caged bulb
      back += rect(118, 92, 34, 26, P.steel, { sw: 1.2 }) + shade(118, 92, 34, 26, 'hlines', 0.7) + rect(124, 76, 22, 16, P.steel, { sw: 1 });
      if (c.wx === 'snow' || c.dim || c.dark || c.t === 'morning') for (let i = 0; i < 3; i++) back += circle(135 + i * 8, 66 - i * 12, 7 + i * 2, '#f1efe8', { sw: 0.8, op: 0.75 });
      const dx = 42;
      back += rect(dx - 6, 126, 66, 112, mix(wall, INK, 0.2), { sw: 1.2 }) + rect(dx, 134, 54, 104, o.door || mix(P.slate, P.dark, 0.2), { sw: 1.4 }) + shade(dx, 134, 54, 104, 'vlines', 0.15);
      back += rect(dx + 42, 186, 8, 3, P.steel, { sw: 0.8 }) + rect(dx + 6, 146, 42, 14, P.white, { sw: 1 }) + label(dx + 27, 155, o.name || 'KITCHEN', 38, 7, INK);
      back += text(dx + 27, 172, 'DELIVERIES', { size: 5.6, fill: P.white }) + text(dx + 27, 179, 'RING BELL', { size: 5, fill: P.white });
      const bulb = circle(dx + 27, 116, 4.5, after(c) ? P.glow : P.white, { sw: 1 }) + path(`M${dx + 22} 116q5 -10 10 0M${dx + 27} 111v10`, 'none', { sw: 0.8 });
      back += after(c) ? shine(c, bulb) : bulb;
      if (after(c)) { pool(c, dx + 27, 118, 20, 16, P.glow, 0.35); pool(c, dx + 27, 250, 70, 16, P.glow, 0.3); }
      if (o.mural) back += rect(264, 136, 132, 40, mix(P.teal, P.white, 0.3), { sw: 1.1 }) + circle(282, 156, 11, P.yellow, { sw: 1 }) + path('M264 176q30 -16 60 -4t72 -6v10h-132Z', mix(P.green, P.teal, 0.4), { sw: 1 }) + label(340, 160, o.mural, 86, 12, P.plum);
      // ground: cracked asphalt, a drain, a wet strip
      back += rect(-2, 236, 404, 64, mix(ROAD, P.concrete, 0.35), { sw: 1.2 }) + shade(-2, 236, 404, 64, 'dots', 0.3);
      back += path('M60 260l14 6l-4 10l16 8M300 248l-10 12l12 6', 'none', { sw: 0.8, op: 0.6 }) + rect(180, 268, 40, 8, P.dark, { sw: 1 }) + shade(180, 268, 40, 8, 'vlines', 0.9);
      if (c.wx === 'rain' || r.chance(0.5)) back += ellipse(200, 272, 60, 6, '#b6c3c7', { sw: 0, op: 0.6 });
      if (c.wx === 'snow') back += rect(-2, 236, 404, 6, '#f4f6f6', { sw: 0 }) + rect(300, 186, 100, 4, '#f4f6f6', { sw: 0 });
      // the stuff: deliveries, crates, a grease drum, the dumpster, cardboard
      back += deliveries(c, 100, 240, kind);
      back += rect(164, 206, 22, 32, P.yellow, { sw: 1.2, rx: 2 }) + line(164, 216, 186, 216, { sw: 0.8 }) + line(164, 228, 186, 228, { sw: 0.8 }) + text(175, 224, 'GREASE', { size: 4.2 });
      const dcol = o.dumpster || P.green;
      back += poly([[296, 190], [402, 190], [402, 246], [300, 246]], dcol, { sw: 1.4 }) + poly([[292, 182], [404, 182], [404, 192], [294, 192]], mix(dcol, INK, 0.3), { sw: 1.2 }) + label(350, 222, o.carter || 'A&J CARTING', 90, 8, P.white);
      back += rect(270, 210, 26, 30, mix(P.sand, P.wood, 0.4), { sw: 1.1 }) + rect(274, 200, 26, 30, mix(P.sand, P.wood, 0.25), { sw: 1.1 }) + line(276, 214, 298, 214, { sw: 0.6, op: 0.5 });
      back += crateStack(c, 140, 272, 48, [P.blue, P.red, P.green]);
      if (o.lights) back += stringLights(c, [[-2, 70], [200, 86], [404, 66]], 12);
      if (o.cat || r.chance(0.3)) back += animal('cat', 320, 182, 0.9, r.pick([P.dark, P.orange, P.gray]), true);
      if (r.chance(0.2)) back += animal('rat', 250, 246, 0.9);
      return {
        back, front: precip(c),
        slots: {
          left: { x: 108, y: 280, s: 1.8 }, center: { x: 205, y: 284, s: 1.85 }, right: { x: 292, y: 280, s: 1.8 },
          'back-left': { x: 120, y: 248, s: 1.5 }, 'back-center': { x: 228, y: 244, s: 1.42 }, 'back-right': { x: 330, y: 254, s: 1.5 },
          'in-doorway': { x: 69, y: 240, s: 1.55, face: 1 }, 'on-crate': { x: 140, y: 272, s: 1.5, seat: true, face: 1 },
          'far-end': { x: 228, y: 236, s: 0.55 },
        },
        crowd: [{ x: 222, y: 234, s: 0.5 }, { x: 238, y: 236, s: 0.52 }, { x: 330, y: 250, s: 1.45 }, { x: 70, y: 252, s: 1.5 }, { x: 260, y: 258, s: 1.6 }, { x: 30, y: 270, s: 1.7 }, { x: 370, y: 280, s: 1.8 }, { x: 160, y: 288, s: 1.85 }],
      };
    },
  },

  // A one-storey strip of shops behind its parking lot, a pylon sign, light poles, carts.
  // opts: tenants [4-5], plaza (pylon name), wall, signCols [..], backdrop ('houses'|'apartments'|'hills'|'highway'), carts, pylon
  'strip-mall-lot': {
    label: 'Strip-mall parking lot',
    draw(c) {
      const o = c.opts, r = c.r;
      const tenants = o.tenants || ['NAIL SPA', 'PIZZA', 'CHINESE TAKE OUT', 'DRY CLEANERS', 'DOLLAR PLUS'], cols = o.signCols || [P.red, P.navy, P.green, P.plum, P.teal];
      let back = sky(c, 0, 0, 400, 150, { skyline: o.backdrop === 'apartments' });
      const bd = o.backdrop || 'houses';
      if (bd === 'hills') back += path('M-4 100Q80 50 180 76T404 64L404 110L-4 110Z', mix(P.green, c.T.sky[1], 0.45), { sw: 1.2 });
      if (bd === 'houses') for (let x = -10; x < 410; x += 46) back += poly([[x, 90], [x + 20, 72], [x + 40, 90]], mix(P.slate, c.T.sky[1], 0.4), { sw: 1 }) + rect(x + 2, 90, 36, 14, mix(r.pick([P.sand, P.white, P.sky]), c.T.sky[1], 0.3), { sw: 1 });
      if (bd === 'highway') back += rect(-2, 70, 404, 10, P.concrete, { sw: 1.2 }) + Array.from({ length: 6 }, (_, i) => rect(20 + i * 70, 80, 8, 30, P.concrete, { sw: 1 })).join('') + rect(-2, 64, 404, 6, P.steel, { sw: 0.8 }) + car(c, 120, 64, 0.16, r.pick(CARS), { kind: 'van' }) + car(c, 300, 64, 0.16, P.white);
      // the strip
      const wall = o.wall || mix(P.sand, P.white, 0.3), y0 = 122, y1 = 214, n = tenants.length, w = 420 / n;
      back += rect(-10, y0 - 22, 420, y1 - y0 + 22, wall, { sw: 1.4 }) + rect(-10, y0 - 24, 420, 6, mix(wall, INK, 0.25), { sw: 1.1 });
      if (o.roof === 'mansard') back += poly([[-10, y0 - 22], [410, y0 - 22], [404, y0 - 36], [-4, y0 - 36]], mix(P.brick, P.dark, 0.35), { sw: 1.2 }) + shade(-6, y0 - 36, 412, 14, 'hlines', 0.6);
      tenants.forEach((t, i) => {
        const x = -10 + i * w, col = cols[i % cols.length];
        const sign = rect(x + 6, y0 - 16, w - 12, 18, after(c) ? mix(col, P.white, 0.2) : col, { sw: 1.2, rx: 2 }) + label(x + w / 2, y0 - 3, t, w - 20, 11, P.white);
        back += after(c) ? shine(c, sign) : sign;
        const lit = after(c) && !(c.dark && i % 3 === 2);
        back += rect(x + 4, y0 + 10, w - 8, y1 - y0 - 10, lit ? WARM : GLASS, { sw: 1.2 }) + line(x + w / 2, y0 + 10, x + w / 2, y1, { sw: 1 }) + display(c, x + 6, y0 + 62, w - 12, y1 - y0 - 64);
        if (lit) c.hole(rect(x + 4, y0 + 10, w - 8, y1 - y0 - 10, '#000', { sw: 0 }));
        back += rect(x + 10, y0 + 14, 26, 14, P.white, { sw: 0.8 }) + text(x + 23, y0 + 23.5, r.pick(['SALE', 'OPEN', 'WE DELIVER', 'NOW HIRING']), { size: 4.2, fill: P.red });
      });
      back += rect(-10, y0 + 2, 420, 8, mix(wall, INK, 0.15), { sw: 1.1 });
      for (let i = 0; i <= n; i++) back += rect(-12 + i * w, y0 + 2, 4, y1 - y0, mix(wall, INK, 0.2), { sw: 1 });
      back += rect(-2, y1, 404, 6, P.concrete, { sw: 1.2 });
      // the lot
      back += roadway(c, y1 + 6, 300, { col: mix(ROAD, P.concrete, 0.2) });
      for (let x = -20; x < 420; x += 52) back += line(x, 222, x - 14, 250, { sw: 1.6, stroke: P.white, op: 0.85 });
      back += line(-2, 290, 402, 290, { sw: 1.4, stroke: P.yellow, op: 0.8 }) + poly([[200, 268], [210, 276], [200, 284], [190, 276]], P.white, { sw: 0, op: 0.6 });
      const parked = [[-40, P.white], [446, r.pick(CARS)]];
      for (const [x, col] of parked) back += car(c, x, 250, 0.95, col, { kind: r.pick(['sedan', 'suv', 'suv']), flip: x > 200, parked: true });
      if (o.carts !== false) back += scaled(250, 246, 0.9, () => Array.from({ length: 3 }, (_, i) => path(`M${i * 6} 0l-4 -20h26l-4 14h-16`, 'none', { sw: 1.3, stroke: P.red }) + circle(i * 6 + 2, 2, 1.6, INK, { sw: 0 }) + circle(i * 6 + 16, 2, 1.6, INK, { sw: 0 })).join('') + rect(-8, -24, 40, 2, P.steel, { sw: 0.8 }));
      // light pole and the pylon sign
      back += capsule([[150, 250], [150, 60]], 3, P.steel) + rect(130, 52, 40, 8, P.steel, { sw: 1.1 });
      if (after(c)) { back += shine(c, rect(132, 58, 36, 3, P.glow, { sw: 0 })); pool(c, 150, 258, 110, 20, P.glow, 0.25); }
      if (o.pylon !== false) {
        back += rect(354, 30, 6, 220, P.steel, { sw: 1.2 }) + rect(372, 30, 6, 220, P.steel, { sw: 1.2 });
        const panel = rect(340, 20, 52, 20, mix(P.navy, P.dark, 0.2), { sw: 1.3 }) + label(366, 34, o.plaza || 'PLAZA', 48, 9, P.yellow);
        back += after(c) ? shine(c, panel) : panel;
        tenants.slice(0, 3).forEach((t, i) => { back += rect(342, 44 + i * 14, 48, 12, P.white, { sw: 1 }) + label(366, 53 + i * 14, t, 44, 7, cols[i % cols.length]); });
      }
      if (r.chance(0.6)) back += pigeons(c, 2, 120, 300, 258);
      let front = car(c, 440, 304, 0.8, r.pick(CARS), { flip: true, kind: 'suv', parked: true }) + precip(c);
      return {
        back, front,
        slots: {
          left: { x: 110, y: 280, s: 1.8 }, center: { x: 200, y: 284, s: 1.85 }, right: { x: 285, y: 280, s: 1.8 },
          'back-left': { x: 70, y: 226, s: 1.25 }, 'back-center': { x: 210, y: 224, s: 1.22 }, 'back-right': { x: 300, y: 228, s: 1.28 },
          'by-car': { x: 318, y: 290, s: 1.9, face: -1 }, 'at-storefront': { x: 120, y: 218, s: 1.15 },
        },
        crowd: [{ x: 40, y: 218, s: 1.1 }, { x: 180, y: 218, s: 1.1 }, { x: 260, y: 219, s: 1.1 }, { x: 330, y: 220, s: 1.12 }, { x: 120, y: 236, s: 1.3 }, { x: 60, y: 262, s: 1.6 }, { x: 250, y: 262, s: 1.62 }, { x: 160, y: 258, s: 1.6 }, { x: 22, y: 292, s: 1.9 }],
      };
    },
  },
});
locations.push(
  { id: 'mott-street-kitchen-alley', name: 'Behind a restaurant off Mott Street', hood: 'Chinatown', borough: 'Manhattan', base: 'restaurant-alley',
    opts: { name: 'JADE GARDEN', cuisine: 'chinese', door: P.red, dumpster: P.navy, carter: 'CHAN BROS CARTING' }, tags: ['alley', 'work', 'restaurant'] },
  { id: 'arthur-avenue-alley', name: 'Back of a trattoria off Arthur Avenue', hood: 'Belmont', borough: 'Bronx', base: 'restaurant-alley',
    opts: { name: 'MAMMA ROSA', cuisine: 'italian', wall: mix(P.sand, P.brick, 0.4), door: P.green, lights: true, dumpster: P.green, carter: 'BELMONT CARTING' }, tags: ['alley', 'work', 'restaurant'] },
  { id: 'sunset-park-kitchen-door', name: 'Kitchen door off Eighth Avenue', hood: 'Sunset Park', borough: 'Brooklyn', base: 'restaurant-alley',
    opts: { name: 'LUCKY STAR', cuisine: 'chinese', door: P.slate, mural: 'SUNSET PARK', dumpster: P.blue }, tags: ['alley', 'work', 'restaurant'] },
  { id: 'new-dorp-pizzeria-back', name: 'Behind a pizzeria on New Dorp Lane', hood: 'New Dorp', borough: 'Staten Island', base: 'restaurant-alley',
    opts: { name: "SAL'S PIZZA", cuisine: 'pizza', wall: mix(P.concrete, P.sand, 0.4), door: P.brick, dumpster: mix(P.blue, P.slate, 0.3), cat: true }, tags: ['alley', 'work', 'restaurant'] },
  { id: 'liberty-avenue-roti-back', name: 'Back of a roti shop on Liberty Avenue', hood: 'Richmond Hill', borough: 'Queens', base: 'restaurant-alley',
    opts: { name: 'SPICE ISLAND ROTI', cuisine: 'caribbean', wall: mix(P.brick, P.rust, 0.5), door: P.mustard, mural: 'ONE LOVE', dumpster: P.green, lights: true }, tags: ['alley', 'work', 'restaurant'] },
  { id: 'hells-kitchen-diner-alley', name: 'Behind a diner on Ninth Avenue', hood: "Hell's Kitchen", borough: 'Manhattan', base: 'restaurant-alley',
    opts: { name: 'OLYMPIA DINER', cuisine: 'diner', door: P.navy, dumpster: P.dark, carter: 'WEST SIDE CARTING' }, tags: ['alley', 'work', 'restaurant'] },

  { id: 'hylan-boulevard-plaza', name: 'Strip mall on Hylan Boulevard', hood: 'Great Kills', borough: 'Staten Island', base: 'strip-mall-lot',
    opts: { tenants: ['BAGEL BOSS-MAN', 'NAILS BY GINA', 'GREAT KILLS PHARMACY', 'SUBS & HEROES', 'TAX & INSURANCE'], plaza: 'HYLAN PLAZA', backdrop: 'houses', roof: 'mansard' }, tags: ['shops', 'parking', 'suburban'] },
  { id: 'richmond-avenue-lot', name: 'Shopping center lot, Richmond Avenue', hood: 'New Springville', borough: 'Staten Island', base: 'strip-mall-lot',
    opts: { tenants: ['MATTRESS WORLD', 'PARTY CITYWIDE', 'PET SUPPLY'], signCols: [P.blue, P.orange, P.green], plaza: 'SPRINGVILLE CTR', backdrop: 'hills', wall: mix(P.concrete, P.sand, 0.3) }, tags: ['shops', 'parking', 'suburban'] },
  { id: 'queens-boulevard-strip', name: 'Strip of shops on Queens Boulevard', hood: 'Rego Park', borough: 'Queens', base: 'strip-mall-lot',
    opts: { tenants: ['KOSHER BAKERY', 'OPTICAL', 'BUKHARAN GRILL', 'PHONES', 'LAUNDROMAT'], plaza: 'REGO CENTER', backdrop: 'apartments', wall: mix(P.brick, P.sand, 0.55) }, tags: ['shops', 'parking'] },
  { id: 'cross-bay-boulevard-plaza', name: 'Plaza on Cross Bay Boulevard', hood: 'Howard Beach', borough: 'Queens', base: 'strip-mall-lot',
    opts: { tenants: ['CROSS BAY BAKERY', 'PIZZERIA', 'BRIDAL', 'DELI'], signCols: [P.plum, P.red, P.rose, P.green], plaza: 'BAYVIEW PLAZA', backdrop: 'houses', roof: 'mansard', wall: P.cream }, tags: ['shops', 'parking', 'suburban'] },
  { id: 'bruckner-boulevard-lot', name: 'Shopping lot off Bruckner Boulevard', hood: 'Throgs Neck', borough: 'Bronx', base: 'strip-mall-lot',
    opts: { tenants: ['AUTO PARTS', 'WINGS & THINGS', 'DISCOUNT SHOES', 'URGENT CARE'], signCols: [P.red, P.orange, P.navy, P.teal], plaza: 'BRUCKNER SQ', backdrop: 'highway', carts: false }, tags: ['shops', 'parking'] },
  { id: 'avenue-u-plaza', name: 'Strip mall on Avenue U', hood: 'Marine Park', borough: 'Brooklyn', base: 'strip-mall-lot',
    opts: { tenants: ['MARINE PARK DELI', 'KARATE', 'CHECK CASHING', 'HAIR SALON'], signCols: [P.green, P.red, P.mustard, P.plum], plaza: 'AVENUE U', backdrop: 'houses', pylon: true }, tags: ['shops', 'parking'] },
);

// ---- street fairs and block parties --------------------------------------------
// Goods laid out along a table top at y from x to x + w.
function goods(c, kind, x, y, w) {
  const r = c.r;
  let s = '';
  if (kind === 'produce' || kind === 'greenmarket') for (let k = 0; k < Math.floor(w / 22); k++) {
    const bx = x + 2 + k * 22, col = r.pick([P.red, P.orange, P.green, P.yellow, P.plum]);
    s += rect(bx, y - 9, 20, 9, P.wood, { sw: 1 }) + Array.from({ length: 4 }, (_, i) => circle(bx + 3 + i * 4.6, y - 10, 2.8, col, { sw: 0.7 })).join('');
  } else if (kind === 'flea') {
    for (let k = 0; k < Math.floor(w / 16); k++) {
      const bx = x + 3 + k * 16, t = r.int(0, 3);
      if (t === 0) s += rect(bx, y - 12, 10, 12, r.pick([P.navy, P.red, P.teal]), { sw: 0.8 }) + rect(bx + 1, y - 12, 2, 12, P.cream, { sw: 0 });
      else if (t === 1) s += circle(bx + 6, y - 6, 6, INK, { sw: 0.8 }) + circle(bx + 6, y - 6, 2, r.pick([P.red, P.yellow]), { sw: 0 });
      else if (t === 2) s += path(`M${bx} ${y}q2 -12 6 -12q4 0 6 12Z`, r.pick([P.sand, P.white, P.sky]), { sw: 0.8 });
      else s += rect(bx, y - 8, 12, 8, P.mustard, { sw: 0.8, rx: 1 }) + rect(bx + 3, y - 11, 6, 3, P.dark, { sw: 0.6 });
    }
  } else if (kind === 'crafts') {
    for (let k = 0; k < Math.floor(w / 14); k++) s += rect(x + 3 + k * 14, y - 14, 10, 14, P.white, { sw: 0.8 }) + circle(x + 8 + k * 14, y - 8, 3, r.pick([P.rose, P.teal, P.mustard]), { sw: 0 });
  } else { // food: trays, a grill with smoke
    s += rect(x + 2, y - 6, w * 0.45, 6, P.steel, { sw: 0.9 }) + Array.from({ length: 4 }, (_, i) => ellipse(x + 8 + i * (w * 0.1), y - 6, 3.4, 1.6, r.pick([P.rust, P.mustard, P.woodDark]), { sw: 0.6 })).join('');
    s += rect(x + w * 0.55, y - 10, w * 0.4, 10, P.dark, { sw: 1 }) + Array.from({ length: 5 }, (_, i) => line(x + w * 0.57 + i * w * 0.075, y - 10, x + w * 0.57 + i * w * 0.075, y - 4, { sw: 0.6, stroke: P.gray })).join('');
    s += [0, 1, 2].map(i => circle(x + w * 0.65 + i * 8, y - 18 - i * 8, 5 + i, '#f1efe8', { sw: 0.7, op: 0.7 })).join('');
  }
  return s;
}
// A pop-up canopy tent with its valance name, legs to the ground y.
function tent(c, x0, w, y, col, name, stripe = true, h = 120) {
  let s = '';
  for (const lx of [x0 + 4, x0 + w - 4]) s += line(lx, y - h, lx, y, { sw: 2, stroke: P.steel });
  s += poly([[x0 - 4, y - h], [x0 + w / 2, y - h - 26], [x0 + w + 4, y - h]], col, { sw: 1.3 });
  if (stripe) for (let k = 1; k < 4; k++) s += line(x0 + w / 2, y - h - 26, x0 - 4 + k * (w + 8) / 4, y - h, { sw: 0.8, op: 0.5 });
  s += rect(x0 - 4, y - h - 1, w + 8, 14, mix(col, P.white, 0.15), { sw: 1.2 }) + label(x0 + w / 2, y - h + 9.5, name, w - 4, 9, col === P.white || col === P.cream ? INK : P.white);
  return s;
}
const foldTable = (x, y, w, h, cloth) => rect(x, y - h, w, 5, cloth, { sw: 1.1 }) + rect(x, y - h + 5, w, 8, cloth, { sw: 1 }) + line(x + 6, y - h + 13, x + 6, y, { sw: 1.4 }) + line(x + w - 6, y - h + 13, x + w - 6, y, { sw: 1.4 });
const foldChair = (x, y, s = 1, col = P.steel) => scaled(x, y, s, () => line(-8, 0, 6, -30, { sw: 1.6, stroke: col }) + line(8, 0, -6, -30, { sw: 1.6, stroke: col }) + rect(-9, -32, 18, 3, col, { sw: 1 }) + line(6, -30, 8, -56, { sw: 1.6, stroke: col }) + rect(2, -56, 9, 14, col, { sw: 1 }));

Object.assign(bases, {
  // A closed street lined with tents and tables, string lights overhead, a near stall at right.
  // opts: kind ('feast'|'greenmarket'|'flea'|'night-market'|'fair'), banner, stalls [3 names], tentCols [3], stallName (near stall), stallGoods, wall
  'street-fair': {
    label: 'Street fair or market',
    draw(c) {
      const o = c.opts, r = c.r, kind = o.kind || 'fair';
      const stalls = o.stalls || ['ROASTED CORN', 'SOCKS 3/$10', 'LEMONADE'], tc = o.tentCols || (kind === 'greenmarket' ? [P.white, P.white, P.cream] : [P.red, P.blue, P.green]);
      const gk = { greenmarket: 'produce', flea: 'flea', feast: 'food', 'night-market': 'food', fair: 'food' }[kind];
      let back = sky(c, 0, 0, 400, 150, { skyline: false });
      const wall = o.wall || r.pick(BRICKS);
      if (kind === 'greenmarket') { // a park edge: a low row of buildings beyond the trees
        back = sky(c, 0, 0, 400, 150, { skyline: true }) + facade(c, -10, 40, 420, 110, mix(P.sand, P.concrete, 0.4), { cols: 9, rows: 2, y0: 14, ww: 14, wh: 20 });
        for (const x of [40, 140, 260, 360]) { const t = tree(c, x, 150, 1, { h: 110 }); back += t.trunk + t.canopy; }
      } else {
        back += facade(c, -10, -10, 210, 160, wall, { cols: 4, rows: 4, vg: 34, y0: 6 }) + facade(c, 200, 4, 210, 146, mix(wall, P.sand, 0.4), { cols: 4, rows: 4, vg: 32, y0: 6 });
        back += fireEscape(120, [40, 74, 108], 60) + fireEscape(300, [52, 86, 120], 60);
      }
      back += rect(-2, 150, 404, 10, mix(P.concrete, P.white, 0.2), { sw: 1.1 }) + roadway(c, 160, 300, { col: kind === 'greenmarket' ? mix(P.concrete, P.gray, 0.3) : ROAD });
      // the row of tents behind
      [[-10, 120], [130, 120], [270, 130]].forEach(([x0, w], i) => {
        back += tent(c, x0, w, 220, tc[i % tc.length], stalls[i] || 'STALL', kind !== 'greenmarket');
        back += foldTable(x0 + 6, 220, w - 12, 48, i % 2 ? P.white : mix(tc[i % tc.length], P.white, 0.6)) + goods(c, i === 1 && kind === 'fair' ? 'crafts' : gk, x0 + 8, 172, w - 16);
      });
      if (kind === 'flea') back += line(150, 150, 150, 200, { sw: 1.4 }) + line(250, 150, 250, 200, { sw: 1.4 }) + line(150, 150, 250, 150, { sw: 1.4 }) + Array.from({ length: 9 }, (_, i) => path(`M${156 + i * 10} 151l-5 5v26h10v-26Z`, r.pick([P.red, P.navy, P.mustard, P.sage, P.plum]), { sw: 0.8 })).join('');
      // overhead: lights, lantern strings or the feast's arches, the banner
      let front = '';
      if (kind === 'feast') for (const [x, h] of [[60, 0], [200, -10], [340, 0]]) back += stringLights(c, [[x - 70, 120], [x, 40 + h], [x + 70, 120]], 7, '#ffd36b') + path(`M${x - 70} 120Q${x} ${10 + h} ${x + 70} 120`, 'none', { sw: 2, stroke: P.red });
      else if (kind === 'night-market') for (let i = 0; i < 9; i++) { const lx = 20 + i * 45, ly = 60 + (i % 2) * 10, lan = ellipse(lx, ly, 8, 10, P.red, { sw: 1 }) + rect(lx - 4, ly - 12, 8, 3, P.mustard, { sw: 0.6 }); back += line(lx, ly - 12, lx, 40, { sw: 0.7 }) + (after(c) ? shine(c, lan) : lan); if (after(c)) pool(c, lx, ly, 16, 16, P.red, 0.35); }
      else back += stringLights(c, [[-2, 50], [200, 70], [404, 46]], 14);
      if (o.banner) back += line(-2, 24, 402, 24, { sw: 1 }) + rect(90, 22, 220, 22, o.bannerCol || P.yellow, { sw: 1.3 }) + label(200, 38, o.banner, 210, 13, INK);
      // the near stall at right; a vendor can stand behind its table
      const nx = 314;
      back += line(nx, 84, nx, 262, { sw: 2.2, stroke: P.steel }) + line(410, 84, 410, 262, { sw: 2.2, stroke: P.steel });
      back += poly([[nx - 6, 84], [420, 84], [420, 70], [nx + 6, 60]], o.stallCol || P.orange, { sw: 1.3 }) + rect(nx - 6, 84, 110, 16, mix(o.stallCol || P.orange, P.white, 0.15), { sw: 1.2 }) + label(nx + 49, 96, o.stallName || 'EMPANADAS', 100, 10, P.white);
      front += rect(nx, 200, 100, 8, o.cloth || P.white, { sw: 1.2 }) + rect(nx, 208, 100, 58, o.cloth || P.white, { sw: 1.1 }) + shade(nx, 208, 100, 58, kind === 'greenmarket' ? 'checker' : 'vlines', 0.3) + goods(c, o.stallGoods || gk, nx + 4, 200, 92);
      front += rect(nx + 10, 216, 40, 14, P.white, { sw: 0.8 }) + label(nx + 30, 226, o.price || '$5', 36, 8, P.red);
      if (kind !== 'greenmarket') back += has('police-barricade') ? prop('police-barricade', 60, 160, 0.5) : rect(30, 146, 60, 6, P.blue, { sw: 1 });
      if (r.chance(0.6)) back += pigeons(c, 2, 120, 280, 262);
      front += precip(c);
      return {
        back, front,
        slots: {
          left: { x: 105, y: 282, s: 1.8 }, center: { x: 195, y: 286, s: 1.85 }, right: { x: 278, y: 282, s: 1.8, face: 1 },
          'back-left': { x: 70, y: 236, s: 1.38 }, 'back-center': { x: 200, y: 234, s: 1.36 }, 'back-right': { x: 270, y: 238, s: 1.4 },
          'behind-table': { x: 362, y: 260, s: 1.65, cut: 201, face: -1 }, 'at-tent': { x: 130, y: 224, s: 1.15 },
        },
        crowd: [{ x: 30, y: 226, s: 1.25 }, { x: 110, y: 228, s: 1.28 }, { x: 240, y: 227, s: 1.28 }, { x: 160, y: 236, s: 1.38 }, { x: 300, y: 240, s: 1.42 }, { x: 50, y: 258, s: 1.6 }, { x: 150, y: 262, s: 1.65 }, { x: 240, y: 264, s: 1.68 }, { x: 15, y: 290, s: 1.9 }, { x: 330, y: 298, s: 1.95 }],
      };
    },
  },

  // A residential street closed for a block party: barricade, hydrant sprinkler, folding tables, the DJ's speakers.
  // opts: style (house style), banner, sprinkler (true), dj (true), food (true), chalk (true), balloons [cols], street (blade text)
  'block-party': {
    label: 'Block party',
    draw(c) {
      const o = c.opts, r = c.r, style = o.style || 'brownstone', yard = 186;
      let back = sky(c, 0, 0, 400, 140, { skyline: false });
      const cols = o.colors || HOUSE_COL[style] || HOUSE_COL.brownstone;
      const widths = style === 'apartment' ? [[-20, 210], [190, 230]] : style === 'detached' ? [[-40, 120], [140, 120], [320, 120]] : [[-30, 108], [78, 108], [186, 108], [294, 116]];
      widths.forEach(([x0, w], i) => { back += scaled(0, -20, 1, () => house(c, x0, w, yard + 20, style, cols[i % cols.length], { stoopLeft: i % 2 === 1, awn: o.awn }).s); });
      back += rect(-2, yard, 404, 14, mix(P.concrete, P.gray, 0.2), { sw: 1 }) + sidewalk(c, 200, 222, { step: 50 }) + curb(222, 4);
      back += roadway(c, 226, 300);
      // chalk on the asphalt: hopscotch and a sun
      if (o.chalk !== false && c.wx !== 'snow') {
        for (let i = 0; i < 4; i++) back += rect(110 + i * 22, 270, 20, 12, 'none', { sw: 1.1, stroke: P.pink }) + text(120 + i * 22, 279, String(i + 1), { size: 7, fill: P.pink });
        back += circle(320, 286, 8, 'none', { sw: 1.2, stroke: P.yellow }) + Array.from({ length: 8 }, (_, k) => { const a = k * Math.PI / 4; return line(320 + Math.cos(a) * 11, 286 + Math.sin(a) * 4 * 1.2, 320 + Math.cos(a) * 16, 286 + Math.sin(a) * 6, { sw: 1, stroke: P.yellow }); }).join('');
      }
      // banner across the street, tied lamppost to lamppost
      back += lamp(c, 18, 224, 170, 1) + lamp(c, 384, 224, 170, -1);
      back += line(18, 70, 384, 70, { sw: 0.9 }) + rect(110, 66, 180, 22, o.bannerCol || P.white, { sw: 1.3 }) + label(200, 82, o.banner || 'BLOCK PARTY', 170, 13, o.bannerInk || P.red);
      // the barricade at the far end with its sign and balloons
      const bal = o.balloons || [P.red, P.yellow, P.blue];
      back += (has('police-barricade') ? prop('police-barricade', 200, 228, 0.7) : rect(160, 212, 80, 8, P.blue, { sw: 1 })) + rect(176, 196, 48, 14, P.white, { sw: 1 }) + text(200, 206, 'STREET CLOSED', { size: 5.2, fill: P.red });
      bal.forEach((b, i) => { back += line(170 + i * 4, 212, 160 + i * 10, 172, { sw: 0.6 }) + ellipse(160 + i * 10, 166, 6, 7.5, b, { sw: 1 }); });
      // the hydrant sprinkler
      const hx = 60;
      back += hydrant(c, hx, 222, 1.1);
      if (o.sprinkler !== false && c.wx !== 'snow') {
        for (let k = 0; k < 4; k++) back += path(`M${hx + 8} 206Q${hx + 50 + k * 14} ${170 + k * 4} ${hx + 70 + k * 22} ${244 + k * 6}`, 'none', { sw: 2.4 - k * 0.4, stroke: '#e6f2f6', op: 0.9 }) + path(`M${hx + 8} 206Q${hx + 50 + k * 14} ${170 + k * 4} ${hx + 70 + k * 22} ${244 + k * 6}`, 'none', { sw: 0.6, stroke: P.blue, op: 0.5 });
        for (let i = 0; i < 14; i++) back += circle(hx + r.range(60, 150), r.range(200, 260), r.range(0.8, 1.8), '#e6f2f6', { sw: 0.4 });
        back += ellipse(hx + 100, 266, 60, 7, mix(ROAD, P.sky, 0.45), { sw: 0, op: 0.8 });
      }
      // food tables on the left, chairs
      if (o.food !== false) back += foldTable(4, 262, 80, 56, o.cloth || P.red) + shade(4, 206, 80, 13, 'checker', 0.25) + Array.from({ length: 3 }, (_, i) => rect(10 + i * 22, 200, 18, 6, P.steel, { sw: 0.8 }) + ellipse(19 + i * 22, 200, 7, 2.2, r.pick([P.rust, P.mustard, P.green, P.orange]), { sw: 0.5 })).join('') + rect(70, 186, 11, 16, P.blue, { sw: 0.8, rx: 2 }) + rect(70, 182, 6, 4, P.white, { sw: 0.6 });
      back += foldChair(96, 262, 1.6, P.steel) + foldChair(136, 250, 1.4, P.white);
      // DJ: speakers and a table, near right
      let front = '';
      if (o.dj !== false) {
        const sp = (x, y, h, w = 40) => rect(x, y - h, w, h, '#26252a', { sw: 1.3 }) + circle(x + w / 2, y - h * 0.3, w * 0.34, '#3a393f', { sw: 1 }) + circle(x + w / 2, y - h * 0.3, w * 0.13, P.dark, { sw: 0.8 }) + circle(x + w / 2, y - h * 0.72, w * 0.18, '#3a393f', { sw: 0.8 });
        back += sp(364, 262, 116) + sp(366, 146, 44, 36);
        front += rect(312, 204, 100, 6, P.dark, { sw: 1.2 }) + rect(312, 210, 100, 56, o.djCloth || P.dark, { sw: 1.1 }) + label(362, 244, o.dj || 'DJ', 86, 12, P.yellow);
        front += ellipse(334, 202, 12, 3.4, '#1d1d1f', { sw: 0.9 }) + ellipse(364, 202, 12, 3.4, '#1d1d1f', { sw: 0.9 }) + rect(382, 195, 24, 8, P.steel, { sw: 0.8 });
        if (after(c)) { pool(c, 360, 206, 60, 18, P.plum, 0.35); front += shine(c, circle(404, 199, 2, P.red, { sw: 0 })); }
      }
      if (r.chance(0.5)) back += animal('dog', 150, 236, 0.9, r.pick([P.wood, P.sand, P.dark]));
      front += precip(c);
      return {
        back, front,
        slots: {
          left: { x: 110, y: 282, s: 1.8 }, center: { x: 200, y: 286, s: 1.85 }, right: { x: 284, y: 282, s: 1.8 },
          'back-left': { x: 120, y: 236, s: 1.4 }, 'back-center': { x: 240, y: 234, s: 1.36 }, 'back-right': { x: 300, y: 238, s: 1.42 },
          'at-dj': { x: 360, y: 262, s: 1.65, cut: 205, face: -1 }, 'by-hydrant': { x: 84, y: 230, s: 1.35 }, 'in-sprinkler': { x: 150, y: 252, s: 1.45 },
          'seat-1': { x: 96, y: 262, s: 1.6, seat: true, face: 1 }, 'seat-2': { x: 136, y: 250, s: 1.4, seat: true, face: 1 },
        },
        crowd: [{ x: 30, y: 206, s: 1.05 }, { x: 260, y: 208, s: 1.05 }, { x: 330, y: 210, s: 1.08 }, { x: 140, y: 232, s: 1.35 }, { x: 260, y: 240, s: 1.42 }, { x: 40, y: 262, s: 1.62 }, { x: 160, y: 264, s: 1.65 }, { x: 240, y: 266, s: 1.7 }, { x: 20, y: 292, s: 1.9 }],
      };
    },
  },
});
locations.push(
  { id: 'mulberry-street-feast', name: 'The feast on Mulberry Street', hood: 'Little Italy', borough: 'Manhattan', base: 'street-fair',
    opts: { kind: 'feast', banner: 'MULBERRY STREET FEAST', bannerCol: P.white, stalls: ['ZEPPOLE', 'SAUSAGE & PEPPERS', 'CANNOLI'], tentCols: [P.green, P.red, P.green], stallName: 'TORRONE', stallCol: P.red, price: '2 FOR $8' }, tags: ['fair', 'food', 'festival', 'night'] },
  { id: 'union-square-greenmarket', name: 'Greenmarket at Union Square', hood: 'Union Square', borough: 'Manhattan', base: 'street-fair',
    opts: { kind: 'greenmarket', stalls: ['HUDSON VALLEY ORCHARD', 'MUSHROOMS', 'BREAD'], stallName: 'RIVER FARM', stallCol: P.green, cloth: P.white, price: 'APPLES $3/LB' }, tags: ['market', 'food', 'produce'] },
  { id: 'hells-kitchen-flea', name: 'Weekend flea market on West 39th Street', hood: "Hell's Kitchen", borough: 'Manhattan', base: 'street-fair',
    opts: { kind: 'flea', stalls: ['VINTAGE', 'RECORDS', 'OLD MAPS'], tentCols: [P.navy, P.plum, P.teal], stallName: 'ODDS & ENDS', stallCol: P.plum, stallGoods: 'flea', price: 'ALL $10', wall: mix(P.brick, P.dark, 0.2) }, tags: ['market', 'vintage'] },
  { id: 'flushing-meadows-night-market', name: 'Night market by Flushing Meadows', hood: 'Corona', borough: 'Queens', base: 'street-fair',
    opts: { kind: 'night-market', stalls: ['MOMOS', 'AREPAS', 'SKEWERS'], tentCols: [P.navy, P.red, P.teal], stallName: 'BUBBLE TEA', stallCol: P.teal, banner: 'NIGHT MARKET', bannerCol: P.red, price: '$5' }, tags: ['market', 'food', 'night'] },
  { id: 'fifth-avenue-park-slope-fair', name: 'Street fair on Fifth Avenue', hood: 'Park Slope', borough: 'Brooklyn', base: 'street-fair',
    opts: { kind: 'fair', stalls: ['ROASTED CORN', 'HANDMADE SOAP', 'FRESH LEMONADE'], tentCols: [P.orange, P.white, P.yellow], stallName: 'MOZZARELLA AREPAS', stallCol: P.blue, banner: 'FIFTH AVE FAIR', price: '$6' }, tags: ['fair', 'food', 'festival'] },
  { id: 'poe-park-greenmarket', name: 'Greenmarket at Poe Park', hood: 'Fordham', borough: 'Bronx', base: 'street-fair',
    opts: { kind: 'greenmarket', stalls: ['PEPPERS & GREENS', 'EGGS', 'CILANTRO'], tentCols: [P.white, P.cream, P.white], stallName: 'BRONX FARM STAND', stallCol: P.orange, price: '3 FOR $5' }, tags: ['market', 'food', 'produce'] },

  { id: 'bed-stuy-block-party', name: 'Block party on Hancock Street', hood: 'Bedford-Stuyvesant', borough: 'Brooklyn', base: 'block-party',
    opts: { style: 'brownstone', banner: 'HANCOCK ST BLOCK PARTY', dj: 'DJ KEISHA', balloons: [P.red, P.yellow, P.green] }, tags: ['party', 'summer', 'residential'] },
  { id: 'sedgwick-avenue-jam', name: 'Summer jam off Sedgwick Avenue', hood: 'Morris Heights', borough: 'Bronx', base: 'block-party',
    opts: { style: 'apartment', banner: 'SEDGWICK SUMMER JAM', bannerCol: P.yellow, bannerInk: INK, dj: 'DJ CRUZ', food: true, balloons: [P.blue, P.white, P.red] }, tags: ['party', 'music', 'summer'] },
  { id: 'harlem-block-party', name: 'Block party on West 132nd Street', hood: 'Harlem', borough: 'Manhattan', base: 'block-party',
    opts: { style: 'brick-row', colors: [mix(P.sand, P.brick, 0.6), mix(P.brick, P.dark, 0.2), mix(P.sand, P.white, 0.2)], banner: 'W 132 ST FAMILY DAY', dj: 'DJ SMOOTH', cloth: P.green }, tags: ['party', 'summer', 'residential'] },
  { id: 'jackson-heights-block-party', name: 'Block party on 84th Street', hood: 'Jackson Heights', borough: 'Queens', base: 'block-party',
    opts: { style: 'brick-row', awn: P.teal, banner: '84 ST BLOCK PARTY', bannerCol: P.orange, bannerInk: P.white, dj: 'DJ ROJAS', balloons: [P.yellow, P.blue, P.red], sprinkler: false }, tags: ['party', 'summer', 'residential'] },
  { id: 'port-richmond-block-party', name: 'Block party on Heberton Avenue', hood: 'Port Richmond', borough: 'Staten Island', base: 'block-party',
    opts: { style: 'frame', awn: P.green, banner: 'HEBERTON AVE BLOCK PARTY', dj: 'DJ PAPI', cloth: P.blue, balloons: [P.pink, P.white, P.sky] }, tags: ['party', 'summer', 'residential'] },
);

// ---- more locations on the reference base (avenue-block, js/sets/reference.js) -----
locations.push(
  { id: 'east-116th-street', name: 'East 116th Street shops', hood: 'East Harlem', borough: 'Manhattan', base: 'avenue-block',
    opts: { signs: ['CUCHIFRITO KING', 'BOTÁNICA'], awning: 'red', awning2: 'plum', palette: 'tan', furniture: ['hydrant'] }, tags: ['street', 'shops'] },
  { id: 'canal-street-shops', name: 'Canal Street storefronts', hood: 'Chinatown', borough: 'Manhattan', base: 'avenue-block',
    opts: { signs: ['BAGS & WATCHES', 'DRIED SEAFOOD'], awning: 'yellow', awning2: 'red', furniture: ['hydrant'], fireEscape: true }, tags: ['street', 'shops'] },
  { id: 'bay-street-stapleton', name: 'Bay Street storefronts', hood: 'Stapleton', borough: 'Staten Island', base: 'avenue-block',
    opts: { signs: ['BAY ST DELI', 'BARBER'], awning: 'green', awning2: 'blue', palette: 'tan', furniture: ['tree'] }, tags: ['street', 'shops'] },
);
