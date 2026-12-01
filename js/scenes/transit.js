// transit.js — getting around: platform, turnstile, bus, car, bike, street, gate, stoop.
// See dev/SCENES.md. Conventions follow subway.js.
import { P, INK, rect, circle, ellipse, path, poly, line, text, g, capsule, shade, mix, sky, precip, pool, scaled } from '../ink.js';
import { person, baby, animal } from '../figure.js';
import { prop, PROPS } from '../props.js';
import { bullet, ANYLINE, LINES } from './kit.js';

// ---- shared bits -----------------------------------------------------------
const K = '#000', ROAD = '#6d6964', GLASS = mix(P.sky, P.slate, 0.4), WARM = '#f3e3a4', SHED = '#2f6b4a';
const SHOPS = ['LUCKY DELI', 'SUNSHINE LAUNDROMAT', 'GOLDEN 99¢ & UP', 'LA ESQUINA GROCERY', 'STAR PIZZA', 'NEW HOPE PHARMACY', 'AVENUE HARDWARE', 'ROYAL FRUIT & VEG', 'MI PUEBLO BAKERY', 'EAST WIND NOODLE', 'KINGS BARBER', 'CORNER CANDY & NEWS'];
const AWN = [P.red, P.green, P.navy, P.teal, P.plum, P.blue, P.brick, P.mustard];
const GOODS = [P.red, P.mustard, P.teal, P.white, P.orange, P.blue, P.sage, P.rose, P.yellow, P.cream];
const BRICKS = [P.brick, mix(P.brick, P.dark, 0.3), P.sand, mix(P.sand, P.gray, 0.5), P.rust, mix(P.brick, P.cream, 0.35), mix(P.plum, P.brick, 0.6)];
const CARS = [P.slate, P.navy, P.white, P.gray, P.brick, P.teal, '#3a3d44', P.sand, P.steel, P.plum];
const STATIONS = ['GRAND ST', 'CHURCH AV', '116 ST', 'FORDHAM RD', 'JUNCTION BLVD', 'MYRTLE AV', '7 AV', 'BERGEN ST', '145 ST', 'PARSONS BLVD', 'KINGS HWY', 'DELANCEY ST'];
const STREETS = ['3 AV', 'BROADWAY', 'FLATBUSH AV', 'JEROME AV', 'STEINWAY ST', 'NOSTRAND AV', 'E 116 ST', 'W 181 ST', 'MAIN ST', 'ROOSEVELT AV', '5 AV', 'GRAND CONCOURSE'];

const kindOf = (c, list) => (list.includes(c.o.kind) ? c.o.kind : c.r.pick(list));
const crowdOf = c => c.o.crowd ?? c.r.int(0, 2);
const fit = (str, w, max = 14) => +Math.max(4.5, Math.min(max, w / (String(str).length * 0.56))).toFixed(1);
const after = c => c.dark || c.dim;
// black stand-in of a figure, to cut its shape out of a glow behind it
const sil = L => ({ ...L, skin: K, hairC: K, top: K, bot: K, cloth: K, shoe: K, vest: false, apron: false, backpack: false, headphones: false, glasses: false, beard: false });
// after dark, light `shape` (a window) with `figs` (black figures) standing in front of it
const lightUp = (c, shape, figs = '', op = 0.6) => (c.dark ? c.glow(g(shape, { op }) + figs) : '');
const bagOf = c => (c.wx === 'rain' && c.r.chance(0.6) ? 'umbrella' : c.r.pick([null, null, null, 'phone', 'coffee', 'groceries']));
const heroCarry = c => c.o.prop || (c.wx === 'rain' ? 'umbrella' : null);
const EATS = ['coffee', 'sandwich', 'pizza', 'bottle', 'thermos', 'mug'];

// The hero with every companion from o.with. Side-on (face 1 | -1) or front/back (0 | 2).
// o: { pose, face, arm, arm2, carry, mask }   mask draws the whole group in black (see lightUp)
function party(c, x, y, s, o = {}) {
  const { hero, comp } = c, m = o.mask ? sil : L => L;
  let pose = o.pose || 'stand', arm = o.arm, arm2 = o.arm2, carry = o.carry ?? null;
  if (pose === 'reach') { pose = 'stand'; arm = arm || 'up'; }
  if (pose === 'lie') pose = 'sit';
  const flat = o.face === 0 || o.face === 2, f = o.face === -1 ? -1 : 1, still = pose !== 'walk';
  const infant = comp.find(k => k.kind === 'baby'), up = pose === 'stand' || pose === 'walk';
  const pram = infant && !flat && up && PROPS.stroller && (!carry || carry === 'stroller' || carry === 'umbrella');
  if (pram) { carry = 'stroller'; arm = 'push'; }
  let back = '', front = '', n = 0, pets = 0;
  for (const k of comp) {
    if (k.kind === 'baby') continue;
    if (k.kind === 'dog' || k.kind === 'cat') {
      const as = s * (k.kind === 'cat' ? 0.85 : 1), ax = x + f * (flat ? 36 : 48 + (pram ? 30 : 0) + pets * 26) * s;
      let hand = [x + f * 11 * s, y - 50 * s];
      if (flat) hand = [x + 12 * s, y - (pose === 'sit' ? 31 : 47) * s];
      else if (pose === 'sit') { hand = [x + f * 12 * s, y - 39 * s]; }
      else if (pose === 'bend' || pose === 'crouch') hand = [x + f * 14 * s, y - 30 * s];
      else if (!carry) arm = 'low'; else arm2 = 'low';
      const neck = k.kind === 'dog' ? [ax + f * 9 * as, y - 21 * as] : [ax + f * 6 * as, y - 9 * as];
      front += path(`M${hand[0]} ${hand[1]}Q${(hand[0] + neck[0]) / 2} ${y - 14 * s} ${neck[0]} ${neck[1]}`, 'none', { sw: 1.3, stroke: o.mask ? K : P.red })
        + animal(k.kind, ax, y, as, o.mask ? K : k.color, f < 0);
      pets++;
      continue;
    }
    const L = m(k.look), i = n++, cp = still ? 'stand' : 'walk';
    if (flat) back += person(L, { x: x + (i % 2 ? 1 : -1) * (27 + (i >> 1) * 24) * s, y: y - 1, s, pose: pose === 'sit' ? 'sit' : cp, face: o.face });
    else if (k.kind === 'child') { back += person(L, { x: x - f * (18 + i * 20) * s, y: y - 1, s, pose: cp, face: f, arm: 'out' }); if (!i && up) arm2 = 'back'; }
    else if (k.kind === 'elder') { back += person(L, { x: x - f * (16 + i * 22) * s, y: y - 2, s, pose: cp, face: f, arm: 'fwd' }); if (!i && up) arm2 = 'hip'; }
    else back += person(L, { x: x - f * (30 + i * 24) * s, y: y - 3, s, pose: cp, face: f, arm: still ? 'hip' : undefined });
  }
  let me = person(m(hero), { x, y, s, pose, face: flat ? o.face : f, arm, arm2, carry });
  if (infant) {
    const bl = o.mask ? sil(infant.look) : infant.look;
    if (pram) me += baby(bl, x + f * (16 + PROPS.stroller.w / 2) * s, y - PROPS.stroller.h * 0.5 * s, s * 0.8);
    else if (o.face === 2) me = baby(bl, x - 7 * s, y - (pose === 'sit' ? 64 : 80) * s, s * 0.9) + me;
    else if (flat) me += baby(bl, x, y - (pose === 'sit' ? 46 : 62) * s, s * 0.95);
    else me += baby(bl, x + f * (pose === 'bend' ? 16 : 6) * s, y - (pose === 'sit' ? 46 : pose === 'crouch' ? 36 : 62) * s, s * 0.95);
  }
  return back + me + front;
}

// One sash window with lintel and sill. Lit after dark when it is clear of the figures (o.lit !== false).
function sash(c, x, y, w, h, o = {}) {
  const r = c.r, on = c.dark && o.lit !== false && y + h < (o.litBelow ?? 96) && r.chance(o.p ?? 0.45);
  const trim = o.trim || P.cream, k = r.int(0, 6);
  let s = rect(x, y, w, h, on ? WARM : mix(P.navy, P.slate, c.dark ? 0.2 : 0.55), { sw: 1.3 });
  if (k === 0) s += rect(x, y, w, h * r.range(0.3, 0.6), P.cream, { sw: 1 });
  if (k === 1) s += path(`M${x} ${y}h${w * 0.4}q0 ${h * 0.6} ${-w * 0.4} ${h * 0.8}Z`, on ? P.rose : P.white, { sw: 1 }) + path(`M${x + w} ${y}h${-w * 0.4}q0 ${h * 0.6} ${w * 0.4} ${h * 0.8}Z`, on ? P.rose : P.white, { sw: 1 });
  if (k === 2) s += line(x + 2, y + h * 0.25, x + w - 2, y + h * 0.25, { sw: 0.8, op: 0.5 }) + line(x + 2, y + h * 0.36, x + w - 2, y + h * 0.36, { sw: 0.8, op: 0.5 });
  s += line(x, y + h / 2, x + w, y + h / 2, { sw: 1.3 }) + line(x + w / 2, y, x + w / 2, y + h / 2, { sw: 0.9 });
  if (k === 3) s += rect(x + 2, y + h - 11, w - 4, 11, P.cream, { sw: 1, rx: 1 }) + shade(x + 3, y + h - 10, w - 6, 9, 'hlines', 0.7);
  if (k === 4) s += rect(x + 1, y + h - 5, w - 2, 5, P.wood, { sw: 1 }) + circle(x + w * 0.3, y + h - 7, 3, P.green, { sw: 0.8 }) + circle(x + w * 0.65, y + h - 8, 3.5, P.green, { sw: 0.8 });
  if (on) c.lit(s); else s = s;
  return rect(x - 2, y - 5, w + 4, 5, trim, { sw: 1 }) + (on ? '' : s) + rect(x - 3, y + h, w + 6, 3.5, trim, { sw: 1 });
}
// A brick wall with rows of windows. o: { ww, wh, top, vgap, lit, p, litBelow, plain }
function wall(c, x, y, w, h, col, o = {}) {
  let s = rect(x, y, w, h, col, { sw: 1.4 }) + shade(x, y, w, h, o.pat || 'brick', o.op ?? 0.55);
  if (o.plain) return s;
  const ww = o.ww || 24, wh = o.wh || 40, n = Math.max(1, Math.floor(w / (ww * 2.2))), gap = (w - n * ww) / (n + 1);
  for (let wy = o.top ?? y + 14; wy + wh < y + h - 4; wy += wh + (o.vgap || 26))
    for (let i = 0; i < n; i++) s += sash(c, x + gap + i * (ww + gap), wy, ww, wh, o);
  return s;
}
function fireEscape(x, y, w, floors = 2, dy = 66) {
  let s = '';
  for (let i = 0; i < floors; i++) {
    const py = y - i * dy;
    s += line(x, py - 16, x + w, py - 16, { sw: 1.4 });
    for (let bx = x; bx <= x + w + 0.1; bx += w / 10) s += line(bx, py - 16, bx, py, { sw: 0.9 });
    s += rect(x - 2, py, w + 4, 3, P.dark, { sw: 1 });
    if (i < floors - 1) s += line(x + w * 0.25, py, x + w * 0.7, py - dy + 3, { sw: 1.4 }) + line(x + w * 0.35, py, x + w * 0.8, py - dy + 3, { sw: 1.4 });
  }
  return s;
}
// Sidewalk from y0 to y1 with the curb and the roadway below it (the view from the street).
function pavement(c, y0, y1) {
  const r = c.r;
  let s = rect(0, y0, 400, y1 - y0, P.concrete, { sw: 0 }) + line(0, y0, 400, y0);
  for (let x = r.int(10, 50); x < 420; x += 64) s += line(x, y0 + 1, x - 12, y1, { sw: 0.8, op: 0.4 });
  s += line(0, y0 + (y1 - y0) * 0.45, 400, y0 + (y1 - y0) * 0.45, { sw: 0.8, op: 0.3 });
  for (let i = 0; i < 7; i++) s += ellipse(r.range(0, 400), r.range(y0 + 6, y1 - 4), 1.6, 1, P.dark, { sw: 0, op: 0.35 });
  s += rect(-2, y1, 404, 6, mix(P.concrete, P.white, 0.45), { sw: 1.2 });
  s += rect(0, y1 + 6, 400, 300 - y1 - 6, ROAD, { sw: 0 }) + shade(0, y1 + 6, 400, 300 - y1 - 6, 'dots', 0.4);
  return s + ground(c, y0 + 8, y1 - 2, y1 + 8);
}
// weather lying on the ground: puddles between ya..yb, a snow bank along curbY
function ground(c, ya, yb, curbY) {
  const r = c.r;
  let s = '';
  if (c.wx === 'rain') for (let i = 0; i < 4; i++) s += ellipse(r.range(20, 380), r.range(ya, yb), r.range(12, 26), r.range(2, 4), '#8fa3ad', { sw: 0.8, op: 0.75 });
  if (c.wx === 'snow') {
    for (let i = 0; i < 5; i++) s += ellipse(r.range(10, 390), r.range(ya, yb), r.range(14, 34), r.range(2.5, 5), P.white, { sw: 0, op: 0.9 });
    if (curbY != null) { let d = `M-5 ${curbY + 3}`; for (let x = -5; x < 410; x += 28) d += `q14 ${-r.range(8, 16)} 28 0`; s += path(d + 'Z', P.white, { sw: 1.2 }); }
  }
  if (c.wx === 'heat' && !c.dark) s += line(r.range(40, 120), ya + 3, r.range(160, 220), ya + 3, { sw: 0.8, op: 0.25, dash: '6 5' });
  return s;
}
function lamp(c, x, y, h = 196, dir = 1) {
  const hx = x + dir * 30, hy = y - h - 12, on = after(c);
  let s = rect(x - 4.5, y - 16, 9, 16, P.slate, { rx: 1.5 }) + capsule([[x, y - 14], [x, y - h]], 3, P.slate)
    + path(`M${x} ${y - h}Q${x} ${y - h - 14} ${x + dir * 24} ${y - h - 12}`, 'none', { sw: 2.6 }) + ellipse(hx, hy, 10, 3.6, on ? P.glow : P.gray);
  if (on) { c.lit(ellipse(hx, hy + 1.2, 8, 2.4, '#fff8d2', { sw: 1 })); pool(c, hx, y + 2, 70, 14); pool(c, hx, hy + 14, 26, 16, P.glow, 0.25); }
  return s;
}
const hydrant = (x, y, s = 1, col = P.red) => scaled(x, y, s, () => rect(-6, -3, 12, 3, col, { rx: 1 }) + rect(-4.5, -17, 9, 15, col, { rx: 1 }) + rect(-8.5, -13, 4, 5, col, { rx: 1 }) + rect(4.5, -13, 4, 5, col, { rx: 1 })
  + circle(0, -10.5, 2.2, mix(col, P.dark, 0.3), { sw: 0.9 }) + path('M-5.5 -17Q0 -25 5.5 -17Z', col) + rect(-1.5, -24.5, 3, 3, col, { rx: 0.8 }));
// the green wire litter basket of every corner
const basket = (x, y, s = 1) => scaled(x, y, s, () => poly([[-9, 0], [9, 0], [11, -26], [-11, -26]], mix(P.green, P.dark, 0.25)) + shade(-11, -26, 22, 26, 'cross', 0.8)
  + rect(-12, -29, 24, 4, mix(P.green, P.dark, 0.35), { rx: 2 }) + circle(-3, -30, 3, P.white, { sw: 0.9 }) + rect(1, -33, 6, 5, P.sand, { sw: 0.9 }));
const trashcan = (x, y, s = 1, col = P.steel, lid = true) => scaled(x, y, s, () => poly([[-9, 0], [9, 0], [10.5, -26], [-10.5, -26]], col) + shade(-10, -25, 20, 25, 'vlines', 0.7)
  + (lid ? rect(-12, -29, 24, 4, mix(col, P.dark, 0.2), { rx: 1.5 }) + rect(-3, -31.5, 6, 3, P.dark, { rx: 1, sw: 0.9 }) : ellipse(0, -26, 10.5, 2.4, P.dark, { sw: 1 })));
function bags(c, x, y, n = 3, s = 1) {
  let t = '';
  for (let i = 0; i < n; i++) {
    const bx = x + (i - (n - 1) / 2) * 15 * s + c.r.range(-3, 3), bw = c.r.range(10, 13) * s, bh = c.r.range(9, 13) * s, col = c.r.chance(0.75) ? '#2b2a2c' : mix(P.white, P.sky, 0.4);
    t += path(`M${bx - bw} ${y}Q${bx - bw - 2} ${y - bh} ${bx - 2} ${y - bh - 2}L${bx} ${y - bh - 6 * s}L${bx + 2} ${y - bh - 2}Q${bx + bw + 2} ${y - bh} ${bx + bw} ${y}Z`, col, { sw: 1.3 })
      + line(bx - bw * 0.4, y - bh * 0.5, bx - bw * 0.1, y - bh * 0.85, { sw: 0.8, stroke: P.gray, op: 0.7 });
  }
  return t;
}
function tree(c, x, y, s = 1, o = {}) {
  const r = c.r, bare = c.wx === 'snow' || o.bare, h = (o.h || 150) * s;
  let t = rect(x - 22 * s, y - 2, 44 * s, 5, mix(P.woodDark, P.dark, 0.4), { sw: 1, rx: 1 });
  if (o.guard !== false) for (const k of [-1, 1]) t += path(`M${x + k * 20 * s} ${y}v${-12 * s}h${-k * 12 * s}`, 'none', { sw: 1.4 });
  t += capsule([[x, y], [x + 2 * s, y - h * 0.55], [x - 3 * s, y - h]], 6 * s, mix(P.woodDark, P.gray, 0.3));
  t += capsule([[x + 1 * s, y - h * 0.6], [x + 22 * s, y - h * 0.95]], 3.4 * s, mix(P.woodDark, P.gray, 0.3)) + capsule([[x, y - h * 0.72], [x - 24 * s, y - h * 1.02]], 3 * s, mix(P.woodDark, P.gray, 0.3));
  if (bare) {
    for (const [dx, dy] of [[22, -0.95], [-24, -1.02], [-3, -1]]) t += line(x + dx * s, y + dy * h, x + (dx + r.range(-14, 14)) * s, y + dy * h - 26 * s, { sw: 1.3 }) + line(x + dx * s, y + dy * h, x + (dx + r.range(-22, 22)) * s, y + dy * h - 16 * s, { sw: 1.1 });
    if (c.wx === 'snow') t += ellipse(x, y - 1, 18 * s, 3.5, P.white, { sw: 1 });
  } else {
    const leaf = mix(P.green, c.wx === 'heat' ? P.olive : P.sage, 0.35);
    for (const [dx, dy, rr] of [[-26, -1.05, 24], [24, -1.0, 22], [0, -1.2, 28], [-8, -0.95, 20], [12, -1.22, 20]]) t += circle(x + dx * s, y + dy * h, rr * s, leaf, { sw: 1.4 });
    t += shade(x - 40 * s, y - h * 1.3, 80 * s, h * 0.5, 'dots', 0.25);
  }
  return t;
}
function signpost(x, y, h, plates) {
  let s = capsule([[x, y], [x, y - h]], 2, P.sage);
  let py = y - h + 2;
  for (const p of plates) { s += p(x, py); py += 30; }
  return s;
}
// alternate-side parking: red on white, the P with a broom through it
const aspSign = (days, hours) => (x, y) => rect(x - 11, y, 22, 27, P.white, { rx: 1.5, sw: 1.2, stroke: P.red }) + circle(x, y + 8, 5.2, P.white, { sw: 1.2, stroke: P.red }) + text(x, y + 10.8, 'P', { size: 7.5, fill: P.red, weight: 700, font: 'Helvetica,Arial,sans-serif' })
  + line(x - 5, y + 13, x + 5, y + 3, { sw: 1.4, stroke: P.red }) + text(x, y + 19.5, days, { size: 4.6, fill: P.red }) + text(x, y + 25, hours, { size: 4.4, fill: P.red });
const noStand = (x, y) => rect(x - 11, y, 22, 20, P.white, { rx: 1.5, sw: 1.2, stroke: P.red }) + text(x, y + 8, 'NO', { size: 6.5, fill: P.red }) + text(x, y + 15, 'STANDING', { size: 4.4, fill: P.red });
const crate = (x, y, w, h, col) => rect(x, y, w, h, col, { rx: 1.5, sw: 1.3 }) + shade(x + 1, y + 3, w - 2, h - 5, 'cross', 0.9) + rect(x + w * 0.3, y + 2.5, w * 0.4, 3.5, mix(col, P.dark, 0.5), { rx: 1.5, sw: 0.8 });
// two stacked milk crates under a seated side figure (seat is 32*s above the feet)
const crateSeat = (c, x, y, s) => crate(x - 11 * s, y - 32 * s, 21 * s, 16 * s, c.r.pick([P.red, P.blue, P.green])) + crate(x - 11 * s, y - 16 * s, 21 * s, 16 * s, c.r.pick([P.blue, P.orange, P.dark]));

// A sedan seen from the side, nose to the right, wheels on (x,y). 250 x 84 units at s = 1.
// o: { flip, taxi, driver: look, carry, riders: [look], on: headlights, snow, suv }
function car(c, x, y, s, col, o = {}) {
  const dir = o.flip ? -1 : 1, win1 = [[-14, -55], [-14, -77], [22, -77], [30, -74], [56, -55]], win2 = [[-84, -55], [-62, -77], [-20, -77], [-20, -55]];
  const body = o.suv
    ? 'M-124 -16L-124 -70Q-123 -83 -110 -84L22 -84Q30 -84 36 -79L66 -56L112 -50Q124 -47 124 -36L124 -16Z'
    : 'M-124 -16L-124 -40Q-123 -50 -112 -52L-92 -54L-66 -80Q-63 -84 -56 -84L22 -84Q30 -84 36 -79L66 -55L112 -47Q124 -45 124 -34L124 -16Z';
  const out = scaled(x, y, s, () => {
    const glass = c.dark ? mix(P.navy, P.slate, 0.4) : GLASS;
    let t = ellipse(0, 0, 122, 4, INK, { sw: 0, op: 0.2 }) + path(body, col);
    if (o.suv) t += poly([[-116, -56], [-116, -77], [-90, -77], [-90, -56]], glass, { sw: 1.2 });
    t += poly(win2, glass, { sw: 1.3 }) + poly(win1, glass, { sw: 1.3 });
    (o.riders || []).forEach((L, i) => { t += c.clip(poly(win2, '#fff', { sw: 0 }), person(L, { x: -58 + i * 18, y: 8 + (L.age === 'child' ? -10 : 0), pose: 'sit', face: 1 })); });
    if (o.driver) t += c.clip(poly(win1, '#fff', { sw: 0 }), person(o.driver, { x: 6, y: 9, pose: 'sit', arm: o.carry ? 'mouth' : 'out', arm2: 'out', carry: o.carry }) + circle(31, -52, 8, 'none', { sw: 2.2 }));
    t += line(-17, -55, -17, -19, { sw: 1, op: 0.6 }) + line(-88, -54, -90, -24, { sw: 1, op: 0.6 }) + line(60, -54, 62, -24, { sw: 1, op: 0.6 }) + line(-122, -36, 122, -36, { sw: 0.8, op: 0.3 });
    t += rect(-10, -50, 10, 2.6, mix(col, INK, 0.35), { rx: 1.2, sw: 0.8 }) + rect(-80, -50, 10, 2.6, mix(col, INK, 0.35), { rx: 1.2, sw: 0.8 }) + rect(54, -62, 8, 5.5, col, { rx: 2, sw: 1.1 });
    t += rect(113, -45, 10, 6.5, o.on ? P.glow : P.white, { rx: 2.5, sw: 1 }) + rect(-124.5, -48, 6, 9, P.red, { rx: 1.5, sw: 1 });
    t += rect(-128, -25, 11, 7, P.gray, { rx: 2.5, sw: 1.1 }) + rect(117, -25, 11, 7, P.gray, { rx: 2.5, sw: 1.1 });
    if (o.taxi) t += rect(-12, -93, 27, 9, o.on ? P.glow : P.white, { rx: 2, sw: 1.1 }) + text(1.5, -86, 'TAXI', { size: 6.5 }) + shade(-88, -45, 146, 6, 'checker', 0.9) + rect(-70, -34, 40, 9, P.white, { sw: 0.8, rx: 1 }) + text(-50, -27, 'NYC TAXI', { size: 5.5 });
    if (o.snow || c.wx === 'snow' && o.parked) t += path(o.suv ? 'M-120 -84q60 -10 140 0Z' : 'M-62 -84q40 -10 86 0Z', P.white, { sw: 1.1 }) + path('M70 -54q24 -6 44 6Z', P.white, { sw: 1 });
    for (const wx of [-78, 80]) t += path(`M${wx - 22} -16A22 22 0 0 1 ${wx + 22} -16`, mix(col, INK, 0.5), { sw: 1 }) + circle(wx, -17, 17, '#2b2a28') + circle(wx, -17, 8.5, P.gray, { sw: 1 }) + circle(wx, -17, 2.4, P.dark, { sw: 0 });
    return t;
  }, o.flip);
  if (o.on && after(c)) { c.lit(circle(x + dir * 118 * s, y - 41.5 * s, 3.2 * s, '#fff8d2', { sw: 0.8 }) + rect(x - dir * 124.5 * s - 2 * s, y - 47 * s, 4 * s, 6 * s, '#ff5a44', { sw: 0, rx: 1 })); pool(c, x + dir * 165 * s, y - 2, 50 * s, 6 * s); }
  return out;
}

// A bicycle seen from the side, front wheel to the right, tyres on (x,y); the saddle is over x.
// A rider is person({ pose:'sit', arm:'fwd', y: y - 16*s }) at the same x.
// o: { col, fat, motor, share, rack, load: prop on the rack, bags, mitts, lightOn, flip }
function bike(c, x, y, s, o = {}) {
  const col = o.col || P.red, R = 19, rw = [-27, -R], fw = [36, -R], bb = [9, -15], seat = [-3, -48], ht = [26, -54];
  const out = scaled(x, y, s, () => {
    const tube = (a, b, w = 2.6, cl = col) => capsule([a, b], w, cl);
    let t = '';
    for (const w of [rw, fw]) {
      t += circle(w[0], w[1], R - (o.fat ? 2.2 : 1.2), 'none', { sw: o.fat ? 5 : 2.8 });
      for (let a = 0; a < 6; a++) t += line(w[0], w[1], w[0] + Math.cos(a * 1.047 + 0.3) * (R - 3), w[1] + Math.sin(a * 1.047 + 0.3) * (R - 3), { sw: 0.6, op: 0.45 });
      t += circle(w[0], w[1], o.motor && w === rw ? 6 : 2.2, o.motor && w === rw ? P.dark : P.steel, { sw: 1 });
    }
    if (o.share || o.motor) t += path(`M${rw[0] - R - 2} ${rw[1] - 4}A${R + 3} ${R + 3} 0 0 1 ${rw[0] + 12} ${rw[1] - R - 0.5}`, 'none', { sw: 2 }) + path(`M${fw[0] - 12} ${fw[1] - R - 0.5}A${R + 3} ${R + 3} 0 0 1 ${fw[0] + R + 1} ${fw[1] - 8}`, 'none', { sw: 2 });
    t += line(rw[0], rw[1], bb[0], bb[1] + 2, { sw: 0.9, op: 0.7 });
    t += tube(rw, bb) + tube(rw, [seat[0] + 2, seat[1] + 14], 2.2) + tube(bb, [seat[0], seat[1] + 3]);
    if (o.share) t += capsule([bb, [16, -30], ht], 4.4, col);
    else t += tube(bb, [ht[0] - 1, ht[1] + 6], o.motor ? 4.6 : 2.6) + tube([seat[0] + 1, seat[1] + 12], ht);
    if (o.motor) t += rect(11, -42, 6, 20, P.dark, { rx: 2, sw: 1, tf: 'rotate(-28 14 -32)' });
    t += capsule([[ht[0] + 1, ht[1] + 2], fw], 2.2, P.steel) + capsule([ht, [23, -66], [15, -69]], 2, P.dark) + capsule([[19, -68.2], [13, -69]], 3.2, P.dark);
    t += capsule([[seat[0], seat[1] + 4], [seat[0], seat[1]]], 1.6, P.steel) + rect(seat[0] - 8, seat[1] - 3, 15, 4.2, P.dark, { rx: 2 });
    t += circle(bb[0], bb[1], 4.6, P.steel, { sw: 1 }) + line(bb[0], bb[1], bb[0] + 8, bb[1] - 1, { sw: 1.6 }) + rect(bb[0] + 5, bb[1] - 2.6, 8, 2.6, P.dark, { rx: 1, sw: 0.8 });
    if (o.share) t += rect(26, -66, 13, 9, P.dark, { rx: 1.5, sw: 1 }) + shade(26, -66, 13, 9, 'cross', 0.8) + rect(-9, -42, 11, 7, col, { sw: 0.9, rx: 1 });
    if (o.rack || o.load) {
      t += line(-46, -42, -8, -42, { sw: 1.8 }) + line(-40, -42, rw[0], rw[1], { sw: 1.1 }) + line(-16, -42, rw[0], rw[1], { sw: 1.1 });
      if (o.load) t += prop(o.load, -28, -42.5, 1);
    }
    if (o.bags) t += path('M17 -66q-5 6 -4 15q4 3 8 0q1 -9 -4 -15Z', P.white, { sw: 1 }) + text(17, -55, '☺', { size: 4.5, fill: P.red });
    if (o.mitts) t += rect(9, -74, 13, 10, P.dark, { rx: 4, sw: 1.1 });
    t += rect(27, -60, 5, 4, o.lightOn ? P.glow : P.white, { rx: 1, sw: 0.8 }) + rect(-47, -45, 3, 4, P.red, { sw: 0.7 });
    return t;
  }, o.flip);
  if (o.lightOn && after(c)) { const d = o.flip ? -1 : 1; c.lit(circle(x + d * 31 * s, y - 58 * s, 2.4 * s, '#fff8d2', { sw: 0.8 })); pool(c, x + d * 80 * s, y, 46 * s, 7 * s); }
  return out;
}

// what a shop shows in its window; type 0 goods, 1 washers, 2 cakes, 3 flyers, 4 shoes
function display(c, x, y, w, h, type) {
  const r = c.r;
  let s = '';
  if (type === 1) {
    for (let bx = x + 4; bx + 20 < x + w; bx += 23) s += rect(bx, y + h - 31, 20, 31, P.white, { sw: 1, rx: 1 }) + circle(bx + 10, y + h - 13, 7, mix(P.sky, P.slate, 0.4), { sw: 1 }) + rect(bx + 3, y + h - 29, 14, 4, P.gray, { sw: 0.6 });
    s += line(x + 2, y + 8, x + w - 2, y + 8, { sw: 0.8, op: 0.5 });
  } else if (type === 2) {
    for (let bx = x + 14; bx < x + w - 10; bx += r.range(20, 30)) {
      const ch = r.range(8, 14), st = r.range(5, 18);
      s += line(bx, y + h, bx, y + h - st, { sw: 1.2 }) + rect(bx - 10, y + h - st - 2, 20, 2, P.white, { sw: 0.9 }) + rect(bx - 7, y + h - st - 2 - ch, 14, ch, r.pick([P.pink, P.cream, P.rose, P.white, P.wood]), { sw: 1, rx: 2 }) + circle(bx, y + h - st - 3.5 - ch, 1.7, P.red, { sw: 0.6 });
    }
  } else if (type === 3) {
    for (let bx = x + 4; bx < x + w - 18; bx += r.range(18, 28)) { const pw = r.range(12, 17), ph = r.range(14, 22), py = y + r.range(3, h - ph - 3); s += rect(bx, py, pw, ph, r.pick([P.yellow, P.white, P.rose, P.sea, P.orange]), { sw: 0.9 }) + line(bx + 2, py + 5, bx + pw - 2, py + 5, { sw: 1.6, op: 0.6 }) + line(bx + 2, py + 10, bx + pw - 4, py + 10, { sw: 0.8, op: 0.5 }); }
  } else if (type === 4) {
    for (let j = 0; j < 2; j++) for (let bx = x + 8 + j * 9; bx < x + w - 16; bx += 21) { const by = y + h - 3 - j * h * 0.42; s += rect(bx - 3, by - 7, 19, 7, P.white, { sw: 0.8 }) + path(`M${bx} ${by - 7}v-5q4 -1 6 2l7 1q2 0 2 2Z`, r.pick(GOODS), { sw: 0.9 }); }
  } else {
    for (let j = 0; j < 2; j++) {
      const sy = y + h - 3 - j * h * 0.45;
      s += line(x + 2, sy, x + w - 2, sy, { sw: 1 });
      for (let bx = x + 4; bx < x + w - 9;) { const bw = r.range(4, 8.5), bh = r.range(6, h * 0.32); s += rect(bx, sy - bh, bw, bh, r.pick(GOODS), { sw: 0.9, rx: r.chance(0.3) ? bw / 2.4 : 0.5 }); bx += bw + r.range(0.5, 3); }
    }
  }
  return s;
}
const neon = (c, x, y, word = 'OPEN') => { const s = rect(x, y, 26, 11, '#3a2230', { rx: 2, sw: 1 }) + text(x + 13, y + 8.4, word, { size: 7.5, fill: c.dark ? '#ffd0c0' : P.red }); if (c.dark) { c.lit(s); return ''; } return s; };

// A ground-floor shop under its awning, between y 96 and 188. o: { col, door, type, figs (black figures for the glow) }
function shop(c, x, w, name, o = {}) {
  const r = c.r, y0 = 96, y1 = 188, col = o.col || r.pick(AWN), type = o.type ?? r.int(0, 4);
  const left = o.door ?? r.chance(0.5), dw = 30, dx = left ? x + 7 : x + w - 7 - dw, wx = left ? x + dw + 13 : x + 7, ww = w - dw - 20;
  const glass = c.dark ? (o.shut ? mix(P.navy, P.slate, 0.3) : WARM) : GLASS;
  let s = rect(x, y0, w, y1 - y0, mix(col, P.dark, 0.6), { sw: 1.4 });
  s += rect(wx, y0 + 28, ww, 44, glass) + display(c, wx, y0 + 28, ww, 44, type) + line(wx + 4, y0 + 64, wx + 22, y0 + 32, { stroke: P.white, sw: 1.4, op: 0.35 });
  s += rect(wx, y0 + 72, ww, y1 - y0 - 72, mix(col, P.dark, 0.35)) + shade(wx, y0 + 72, ww, y1 - y0 - 72, 'smalltile', 0.8);
  s += rect(dx, y0 + 28, dw, y1 - y0 - 28, mix(col, P.dark, 0.4)) + rect(dx + 4, y0 + 32, dw - 8, 40, glass, { sw: 1.1 }) + rect(dx + 4, y0 + 75, dw - 8, 12, mix(col, P.dark, 0.5), { sw: 0.9 });
  s += line(left ? dx + dw - 6 : dx + 6, y0 + 56, left ? dx + dw - 6 : dx + 6, y0 + 68, { sw: 2 }) + rect(dx + 8, y0 + 37, 14, 7, P.white, { sw: 0.8 }) + text(dx + 15, y0 + 42.6, o.shut ? 'SHUT' : 'OPEN', { size: 5, fill: P.red });
  if (!o.shut && type !== 3) s += neon(c, wx + ww - 30, y0 + 31);
  if (type === 0) s += rect(wx + 3, y0 + 31, 22, 10, P.yellow, { sw: 0.9 }) + text(wx + 14, y0 + 38.8, 'LOTTO', { size: 6 });
  // awning with the name, scalloped valance
  s += poly([[x - 1, y0 + 2], [x + w + 1, y0 + 2], [x + w + 5, y0 + 21], [x - 5, y0 + 21]], col);
  if (r.chance(0.4)) for (let ax = x + 6; ax < x + w - 4; ax += 16) s += poly([[ax, y0 + 2], [ax + 7, y0 + 2], [ax + 8, y0 + 21], [ax - 0.5, y0 + 21]], mix(col, P.white, 0.75), { sw: 0, op: 0.35 });
  let d = `M${x - 5} ${y0 + 21}`;
  for (let ax = x - 5; ax < x + w + 4; ax += (w + 10) / Math.round((w + 10) / 11)) d += `q${(w + 10) / Math.round((w + 10) / 11) / 2} 7 ${(w + 10) / Math.round((w + 10) / 11)} 0`;
  s += path(d + 'Z', col, { sw: 1.3 });
  s += text(x + w / 2, y0 + 17, name, { size: fit(name, w - 14, 13), fill: P.white, weight: 700 });
  if (c.dark && !o.shut) lightUp(c, rect(wx, y0 + 28, ww, 44, P.glow, { sw: 0 }) + rect(dx + 4, y0 + 32, dw - 8, 40, P.glow, { sw: 0 }), o.figs || '', 0.5);
  return s;
}
const cellar = (x, y) => poly([[x, y], [x + 46, y], [x + 50, y + 13], [x - 4, y + 13]], P.steel, { sw: 1.3 }) + shade(x - 3, y + 1, 52, 12, 'cross', 0.6) + line(x + 23, y, x + 23, y + 13, { sw: 1.2 });

// ---- street ----------------------------------------------------------------
// A sidewalk seen from the roadway: wall to y 188, sidewalk to 258, curb, street.
function street(c) {
  const kind = kindOf(c, ['plain', 'crosswalk', 'scaffold', 'curb', 'storefront', 'back']);
  return { plain: stPlain, crosswalk: stCross, scaffold: stScaffold, curb: stCurb, storefront: stFront, back: stBack }[kind](c) + precip(c);
}
// passers-by on a walking line; xs are candidate positions, n how many
function passers(c, n, xs, y, s, o = {}) {
  const r = c.r, pool_ = [...xs];
  let out = '';
  for (let i = 0; i < n && pool_.length; i++) {
    const x = pool_.splice(r.int(0, pool_.length - 1), 1)[0] + r.range(-8, 8), still = r.chance(o.still ?? 0.2);
    out += person(c.extra(), { x, y: y + r.range(-3, 3), s: s * r.range(0.96, 1.04), pose: still ? 'stand' : 'walk', face: r.pick([1, -1]), carry: bagOf(c), arm: still ? r.pick(['fwd', 'down', 'hip']) : undefined });
  }
  return out;
}
function stPlain(c) {
  const { r, o } = c, name = o.sign || r.pick(SHOPS);
  const hx = r.int(170, 230), f = r.pick([1, -1]), hy = 252, hs = 1.6;
  let pose = o.pose || 'walk';
  const carry = heroCarry(c), eat = EATS.includes(carry);
  const figs = mask => party(c, hx, hy, hs, { pose, face: f, carry, mask, arm: pose === 'walk' ? undefined : carry ? (eat && pose !== 'bend' ? 'mouth' : 'fwd') : pose === 'lean' ? 'hip' : undefined });
  const treeX = r.pick([44, 352]);
  let s = '';
  // three buildings: upper storeys, fire escape, then the shops
  const edge = [-30, 100, 300, 430];
  for (let i = 0; i < 3; i++) {
    const x = edge[i], w = edge[i + 1] - x, hid = (treeX < 200) === (i === 0) && i !== 1;
    s += wall(c, x, -40, w, 138, r.pick(BRICKS), { top: -34, wh: 42, vgap: 22, lit: !hid, litBelow: 80 }) + rect(x - 2, 90, w + 4, 6, P.sand, { sw: 1.2 });
  }
  s += fireEscape(r.pick([118, 196]), 78, 84, 2, 64);
  s += shop(c, -30, 126, r.pick(SHOPS), { door: false }) + shop(c, 304, 126, r.pick(SHOPS), { door: true, shut: r.chance(0.3) }) + shop(c, 100, 200, name, { figs: c.dark ? figs(true) : '' });
  for (const x of [98, 300]) s += rect(x - 2, 96, 6, 92, P.sand, { sw: 1.2 });
  // standpipe, cellar doors, the things shops put out front
  s += circle(304, 170, 2.6, P.red, { sw: 1 }) + circle(311, 170, 2.6, P.red, { sw: 1 }) + rect(300, 160, 15, 5, P.red, { sw: 0.9, rx: 1 }) + text(307.5, 164.2, 'FDC', { size: 4.2, fill: P.white });
  s += pavement(c, 188, 258) + cellar(r.pick([24, 330]), 191);
  const out = r.int(0, 2);
  if (out === 0) for (let i = 0; i < 3; i++) { const bx = 108 + i * 22; s += poly([[bx, 190], [bx + 20, 190], [bx + 18, 204], [bx + 2, 204]], P.wood, { sw: 1.1 }); for (let j = 0; j < 4; j++) s += circle(bx + 4 + j * 4, 189, 2.6, [P.orange, P.red, P.green][i], { sw: 0.8 }); }
  if (out === 1) s += rect(110, 172, 30, 32, P.white, { sw: 1.2, rx: 1 }) + text(125, 186, 'ICE', { size: 11, fill: P.blue, weight: 700 }) + line(125, 190, 125, 202, { sw: 0.8 });
  if (out === 2) s += poly([[262, 204], [268, 176], [284, 176], [290, 204]], P.yellow, { sw: 1.2 }) + text(276, 188, 'HOT', { size: 6 }) + text(276, 196, 'COFFEE', { size: 4.6 });
  s += lamp(c, treeX < 200 ? 300 : 100, 260, 200, treeX < 200 ? 1 : -1);
  s += tree(c, treeX, 257, 1.05, { h: 160 });
  s += passers(c, [0, 1, 3, 6][crowdOf(c)], [20, 70, 120, 280, 330, 380, 150, 250], 243, 1.5);
  if (pose === 'sit') s += crateSeat(c, hx, hy, hs);
  s += figs(false);
  s += hydrant(treeX < 200 ? r.int(300, 330) : r.int(70, 100), 259, 1.15, r.pick([P.red, P.red, P.mustard, '#3a3d44']));
  if (r.chance(0.6)) s += animal('pigeon', r.int(100, 290), 262, 0.9, null, r.chance(0.5));
  s += car(c, treeX < 200 ? 418 : -18, 298, 0.8, r.pick(CARS), { parked: true, flip: treeX >= 200 });
  return s;
}

function stCross(c) {
  const { r, o } = c, f = r.pick([1, -1]), hx = r.int(180, 225), walk = o.pose !== 'stand' && o.pose !== 'lean';
  const carry = heroCarry(c);
  let s = sky(c, 0, 0, 400, 152);
  // the far corner: one tall building, then the avenue running away
  s += wall(c, -10, -40, 236, 150, r.pick(BRICKS), { top: -34, wh: 40, vgap: 22, litBelow: 100 });
  const sh = r.pick(AWN), nm = o.sign || r.pick(SHOPS);
  s += rect(-10, 104, 236, 48, mix(sh, P.dark, 0.55), { sw: 1.3 }) + rect(0, 118, 150, 26, c.dark ? WARM : GLASS, { sw: 1.2 }) + display(c, 2, 118, 146, 26, 0) + rect(160, 118, 22, 34, c.dark ? WARM : GLASS, { sw: 1.2 });
  s += poly([[-10, 104], [226, 104], [229, 116], [-10, 116]], sh) + text(108, 114, nm, { size: fit(nm, 190, 9), fill: P.white, weight: 700 });
  if (c.dark) lightUp(c, rect(0, 118, 150, 26, P.glow, { sw: 0 }), '', 0.5);
  s += rect(0, 152, 400, 13, P.concrete, { sw: 0 }) + line(0, 152, 400, 152, { sw: 1.2 }) + rect(-2, 164, 404, 4, mix(P.concrete, P.white, 0.45), { sw: 1 });
  // roadway with the stop line and the zebra the hero is on
  s += rect(0, 168, 400, 132, ROAD, { sw: 0 }) + shade(0, 168, 400, 132, 'dots', 0.35);
  for (let x = 236; x < 400; x += 15) s += poly([[x, 169], [x + 8, 169], [x + 7, 180], [x - 1, 180]], P.white, { sw: 0, op: 0.8 });
  for (let x = -6; x < 400; x += 44) s += poly([[x + 6, 236], [x + 28, 236], [x + 24, 300], [x - 2, 300]], P.white, { sw: 0, op: 0.88 }) + shade(x, 236, 28, 64, 'dots', 0.25);
  s += ground(c, 190, 228);
  if (r.chance(0.5)) s += circle(r.int(60, 330), 224, 9, mix(ROAD, P.dark, 0.5), { sw: 1.1 }) + shade(0, 0, 0, 0);
  // people waiting on the far corner
  const far = [0, 1, 2, 4][crowdOf(c)];
  for (let i = 0; i < far; i++) s += person(c.extra(), { x: r.int(250, 390), y: 163, s: 0.62, face: 0, pose: 'stand', carry: bagOf(c) });
  // signal pole: street blades, one-way arrow, walk signal, mast arm with the light
  const px = 232, cross = r.pick(STREETS), cross2 = r.pick(STREETS.filter(x => x !== cross)), walkOn = walk;
  s += capsule([[px, 166], [px, 30]], 3.4, P.sage) + capsule([[px, 42], [px + 80, 38]], 2.6, P.sage);
  s += rect(px + 62, 40, 15, 40, P.yellow, { rx: 2, sw: 1.3 });
  [P.red, P.mustard, P.green].forEach((col, i) => { const on = i === (walkOn ? 0 : 2), d = circle(px + 69.5, 48 + i * 12, 4.2, on ? col : mix(col, P.dark, 0.7), { sw: 1 }); if (on && after(c)) { c.lit(d); pool(c, px + 69.5, 48 + i * 12, 12, 12, col, 0.35); } else s += d; });
  s += rect(px - 46, 52, 44, 11, P.green, { sw: 1.1, rx: 1 }) + text(px - 24, 60.6, cross, { size: fit(cross, 40, 7.5), fill: P.white }) + rect(px + 2, 64, 5, 10, P.green, { sw: 1 });
  s += rect(px - 40, 66, 38, 11, INK, { sw: 0, rx: 1 }) + poly([[px - 36, 71.5], [px - 29, 67.5], [px - 29, 70], [px - 6, 70], [px - 6, 73], [px - 29, 73], [px - 29, 75.5]], P.white, { sw: 0 }) + text(px - 17, 73.3, 'ONE WAY', { size: 4.2, fill: INK });
  const ped = rect(px - 22, 96, 18, 20, INK, { rx: 2, sw: 1 }) + (walkOn
    ? circle(px - 13, 101, 2, P.white, { sw: 0 }) + path(`M${px - 13} 103.5v6l-3 5M${px - 13} 109.5l3 5M${px - 16.5} 106l3.5 -2l3.5 2.5`, 'none', { stroke: P.white, sw: 1.5 })
    : path(`M${px - 16} 110v-7q0 -4 3 -4t3 4v7q-3 3 -6 0Z`, P.orange, { sw: 0 }));
  if (after(c)) c.lit(ped); else s += ped;
  s += basket(px + 22, 165, 0.8) + lamp(c, 20, 166, 120, 1);
  if (r.chance(0.4)) { s += poly([[70, 232], [82, 232], [80, 178], [72, 178]], P.white, { sw: 1.2 }); for (let y = 186; y < 230; y += 16) s += poly([[71.7, y], [80.3, y], [80.6, y + 8], [71.4, y + 8]], P.orange, { sw: 0 }); s += rect(60, 152, 34, 12, P.white, { sw: 0, rx: 6, op: 0.85 }) + rect(72, 140, 30, 12, P.white, { sw: 0, rx: 6, op: 0.7 }); }
  // cross traffic held at the line
  const taxi = r.chance(0.6);
  s += car(c, r.int(300, 340), 226, 0.62, taxi ? P.yellow : r.pick(CARS), { taxi, flip: true, on: true, driver: c.extra() });
  if (crowdOf(c) > 1) s += car(c, r.int(60, 100), 222, 0.6, r.pick(CARS), { on: true, driver: c.extra(), suv: r.chance(0.5) });
  const n = [0, 1, 2, 4][crowdOf(c)];
  for (let i = 0; i < n; i++) s += person(c.extra(), { x: [60, 330, 130, 290][i] + r.range(-12, 12), y: r.int(258, 266), s: 1.55, pose: 'walk', face: i % 2 ? f : -f, carry: bagOf(c) });
  s += party(c, hx, 276, 1.7, { pose: walk ? (o.pose === 'reach' ? 'reach' : 'walk') : o.pose, face: f, carry });
  return s;
}

function stScaffold(c) {
  const { r, o } = c, name = o.sign || r.pick(SHOPS), f = r.pick([1, -1]), hx = r.int(205, 250);
  const carry = heroCarry(c) === 'umbrella' ? null : heroCarry(c);
  let s = wall(c, -5, -40, 410, 100, r.pick(BRICKS), { top: -30, wh: 44, vgap: 30, lit: false });
  s += rect(0, 0, 400, 58, P.dark, { sw: 0, op: 0.3 }) + shade(0, 0, 400, 58, 'cross', 0.7);
  for (let x = 30; x < 400; x += 60) s += line(x, 0, x, 58, { sw: 1.4 });
  s += line(0, 26, 400, 26, { sw: 1.2 });
  // in the gloom under the deck: three shopfronts
  s += rect(0, 98, 400, 92, mix(P.brick, P.dark, 0.5), { sw: 0 });
  for (let i = 0; i < 3; i++) {
    const x = -24 + i * 142, col = r.pick(AWN);
    s += rect(x + 4, 104, 134, 16, col, { sw: 1.2 }) + (i === 1 ? text(x + 71, 116.5, name, { size: fit(name, 122, 11), fill: P.white, weight: 700 }) : line(x + 20, 112, x + 110, 112, { sw: 3, stroke: P.white, op: 0.6 }));
    s += rect(x + 8, 124, 86, 44, GLASS, { sw: 1.2 }) + display(c, x + 8, 124, 86, 44, r.int(0, 4)) + rect(x + 8, 168, 86, 22, mix(col, P.dark, 0.5), { sw: 1.2 }) + rect(x + 100, 124, 32, 66, mix(col, P.dark, 0.45), { sw: 1.2 }) + rect(x + 105, 129, 22, 36, GLASS, { sw: 1 });
  }
  s += shade(0, 98, 400, 92, 'hatch', 0.5);
  s += pavement(c, 190, 258) + shade(0, 190, 400, 44, 'hatch', 0.3);
  for (let x = 14; x < 400; x += 120) s += capsule([[x, 98], [x, 196]], 2.6, P.dark);
  // the deck: green plywood parapet, stencil, permit, banner, work lights
  s += rect(-5, 56, 410, 42, SHED, { sw: 1.5 }) + rect(-5, 94, 410, 7, mix(SHED, P.dark, 0.4), { sw: 1.2 });
  for (let x = 40; x < 400; x += 80) s += line(x, 57, x, 94, { sw: 0.9, op: 0.5 });
  s += text(58, 82, 'POST NO BILLS', { size: 7, fill: P.white, op: 0.9 }) + text(344, 82, 'POST NO BILLS', { size: 7, fill: P.white, op: 0.9 });
  s += rect(126, 61, 148, 29, P.white, { sw: 1.2 }) + text(200, 74, name, { size: fit(name, 136, 11), fill: P.red, weight: 700 }) + text(200, 85, 'OPEN DURING CONSTRUCTION', { size: 6.2 });
  for (const x of [128, 272]) s += circle(x, 64, 1.5, P.dark, { sw: 0 }) + circle(x, 87, 1.5, P.dark, { sw: 0 });
  s += rect(290, 62, 22, 16, P.white, { sw: 1 }) + line(293, 67, 309, 67, { sw: 1.4, op: 0.6 }) + line(293, 71, 305, 71, { sw: 0.8, op: 0.5 }) + line(293, 74, 307, 74, { sw: 0.8, op: 0.5 });
  if (r.chance(0.6)) for (let i = 0; i < 4; i++) s += rect(22 + i * 15, 62 + r.int(-2, 2), 13, 18, r.pick([P.yellow, P.rose, P.white, P.sea]), { sw: 0.8 });
  for (let x = 50; x < 400; x += 100) {
    const b = line(x, 101, x, 106, { sw: 1 }) + circle(x, 110, 4, '#fff3b8', { sw: 1 }) + path(`M${x - 5} 108v5q5 5 10 0v-5`, 'none', { sw: 0.8 });
    if (after(c)) { c.lit(b); pool(c, x, 236, 52, 16, P.glow, 0.3); pool(c, x, 118, 20, 14, P.glow, 0.3); } else s += b;
  }
  s += passers(c, [0, 1, 3, 5][crowdOf(c)], [40, 100, 150, 300, 350, 180, 270], 242, 1.5, { still: 0.1 });
  if (o.pose === 'sit') s += crateSeat(c, hx, 250, 1.6);
  s += party(c, hx, 250, 1.6, { pose: o.pose || 'walk', face: f, carry, arm: o.pose && o.pose !== 'walk' && carry ? 'fwd' : undefined });
  // curb-side posts on their mud sills, knee braces, one cross-braced bay
  for (let x = 50; x < 420; x += 120) {
    s += rect(x - 9, 254, 18, 5, P.wood, { sw: 1.1 }) + capsule([[x, 101], [x, 254]], 3.6, P.steel) + line(x - 30, 101, x, 132, { sw: 2 }) + line(x + 30, 101, x, 132, { sw: 2 }) + rect(x - 3.5, 130, 7, 5, P.dark, { sw: 0.9 });
    if (r.chance(0.5)) { s += rect(x - 5, 196, 10, 52, P.yellow, { rx: 3, sw: 1.2 }); for (let y = 204; y < 244; y += 14) s += poly([[x - 5, y], [x + 5, y - 5], [x + 5, y + 1], [x - 5, y + 6]], INK, { sw: 0, op: 0.8 }); }
  }
  s += line(290, 134, 410, 250, { sw: 1.8 }) + line(410, 134, 290, 250, { sw: 1.8 }) + line(290, 196, 410, 196, { sw: 1.8 });
  return s;
}

function stCurb(c) {
  const { r, o } = c, found = o.prop || r.pick(['chair', 'lamp', 'box']), taking = o.pose === 'walk';
  const pose = o.pose || r.pick(['stand', 'bend', 'crouch']), hx = taking ? 150 : r.int(150, 172);
  const col = r.pick(BRICKS);
  let s = wall(c, -5, -40, 410, 196, col, { top: -24, wh: 46, vgap: 30, ww: 28, litBelow: 60 });
  s += rect(-5, 152, 410, 38, mix(P.sand, P.gray, 0.5), { sw: 1.3 }) + shade(-5, 152, 410, 38, 'hlines', 0.5);
  // the areaway fence with the building's cans behind it
  s += trashcan(40, 189, 1.1) + trashcan(66, 189, 1.1, P.steel) + trashcan(92, 189, 1.1, P.blue, false);
  s += line(0, 158, 400, 158, { sw: 1.6 }) + line(0, 185, 400, 185, { sw: 1.6 });
  for (let x = 4; x < 400; x += 8) s += line(x, 152, x, 189, { sw: 1.1 }) + (x % 16 === 4 ? circle(x, 151, 1.4, INK, { sw: 0 }) : '');
  s += pavement(c, 190, 258);
  s += tree(c, 356, 257, 1, { h: 170 });
  s += lamp(c, 60, 260, 200, 1);
  // the pile: mattress against the tree, a dresser missing a drawer, a tube TV, bags, bundled cardboard
  s += poly([[300, 252], [344, 138], [360, 142], [322, 256]], P.white, { sw: 1.4 }) + path('M312 236L346 148M318 240L352 152', 'none', { sw: 0.8, op: 0.4, stroke: P.blue }) + ellipse(332, 196, 6, 9, P.sand, { sw: 0, op: 0.7 });
  s += rect(262, 198, 48, 58, P.wood, { sw: 1.4, rx: 1 }) + rect(266, 203, 40, 13, P.woodDark, { sw: 1.1 }) + rect(266, 220, 40, 13, INK, { sw: 1.1, op: 0.75 }) + rect(266, 237, 40, 13, P.woodDark, { sw: 1.1 }) + circle(286, 209.5, 1.6, P.mustard, { sw: 0.8 }) + circle(286, 243.5, 1.6, P.mustard, { sw: 0.8 });
  s += rect(270, 176, 30, 22, P.dark, { sw: 1.3, rx: 2 }) + rect(273, 179, 19, 16, mix(P.slate, P.sage, 0.5), { sw: 1, rx: 3 }) + circle(296, 183, 1.3, P.gray, { sw: 0 }) + circle(296, 188, 1.3, P.gray, { sw: 0 });
  s += rect(272, 224, 22, 10, P.white, { sw: 0.9, tf: 'rotate(-6 283 229)' }) + text(283, 232, 'FREE', { size: 7, fill: P.red, rot: -6 });
  s += bags(c, 352, 262, 3, 1.25);
  s += rect(196, 251, 40, 6, P.wood, { sw: 1.1 }) + rect(198, 246, 38, 5, mix(P.wood, P.sand, 0.5), { sw: 1.1 }) + line(210, 245, 210, 257, { sw: 0.9 }) + line(226, 245, 226, 257, { sw: 0.9 });
  s += passers(c, [0, 1, 2, 4][crowdOf(c)], [30, 90, 330, 380, 250], 240, 1.5);
  if (!taking) s += prop(found, 228, 258, 1.6);
  if (pose === 'sit') s += crateSeat(c, hx, 256, 1.6);
  s += party(c, hx, 256, 1.6, { pose, face: 1, carry: taking ? found : null, arm: taking ? undefined : 'fwd', arm2: pose === 'stand' ? 'hip' : undefined });
  s += car(c, -40, 298, 0.8, r.pick(CARS), { parked: true });
  return s;
}

function stFront(c) {
  const { r, o } = c, name = o.sign || r.pick(SHOPS), col = r.pick(AWN), type = r.pick([0, 2, 4, 0, 1]);
  const pose = o.pose || 'stand', side = pose === 'walk' || pose === 'lean' || pose === 'bend' || pose === 'crouch' || pose === 'sit', hx = r.int(150, 215), f = r.pick([1, -1]);
  const carry = heroCarry(c);
  const figs = mask => party(c, hx, 288, 1.85, side ? { pose, face: f, carry, mask, arm: carry && pose !== 'walk' ? 'fwd' : undefined } : { pose, face: 2, carry, mask, arm: pose === 'reach' ? 'up' : undefined });
  const glass = c.dark ? WARM : mix(P.sky, P.cream, 0.45);
  let s = wall(c, -5, -40, 410, 280, r.pick(BRICKS), { top: -52, wh: 44, vgap: 40, ww: 30, litBelow: 20 });
  // signboard with gooseneck lamps, the gate box, glass, door
  const board = rect(30, 20, 340, 40, col, { sw: 1.5 }) + rect(34, 24, 332, 32, 'none', { sw: 0.9, stroke: P.white }) + text(200, 49, name, { size: fit(name, 310, 24), fill: P.white, weight: 700 });
  s += board + rect(36, 60, 328, 12, mix(P.steel, P.dark, 0.3), { sw: 1.3 });
  for (const x of [90, 200, 310]) { s += path(`M${x} 6q0 -10 10 -8`, 'none', { sw: 1.6 }) + poly([[x - 6, 12], [x + 6, 12], [x + 3, 5], [x - 3, 5]], P.dark, { sw: 1 }); if (c.dark) pool(c, x, 34, 44, 20, P.glow, 0.4); }
  s += rect(40, 72, 320, 166, mix(col, P.dark, 0.6), { sw: 1.4 });
  s += rect(48, 78, 240, 134, glass, { sw: 1.4 });
  s += rect(48, 190, 240, 22, mix(P.cream, P.sand, 0.5), { sw: 1 });
  s += scaled(52, 190, 2, () => display(c, 0, -52, 116, 52, type));
  s += neon(c, 54, 82) + line(60, 180, 110, 84, { stroke: P.white, sw: 2, op: 0.35 }) + line(74, 180, 118, 96, { stroke: P.white, sw: 1.2, op: 0.3 });
  s += rect(48, 212, 240, 26, mix(col, P.dark, 0.35), { sw: 1.3 }) + shade(48, 212, 240, 26, 'smalltile', 0.8);
  s += rect(298, 78, 56, 160, mix(col, P.dark, 0.4), { sw: 1.4 }) + rect(304, 84, 44, 104, glass, { sw: 1.2 }) + rect(304, 194, 44, 38, mix(col, P.dark, 0.55), { sw: 1 }) + capsule([[310, 140], [310, 166]], 2, P.steel);
  s += rect(314, 92, 24, 13, P.white, { sw: 0.9 }) + text(326, 101.5, 'PUSH', { size: 7, fill: P.red }) + rect(316, 110, 20, 22, P.white, { sw: 0.8 }) + line(319, 116, 333, 116, { sw: 0.8, op: 0.6 }) + line(319, 121, 333, 121, { sw: 0.8, op: 0.6 }) + line(319, 126, 330, 126, { sw: 0.8, op: 0.6 });
  s += rect(322, 160, 14, 9, P.yellow, { sw: 0.8 }) + text(329, 167, 'ATM', { size: 5.5 });
  if (c.dark) { c.lit(board); lightUp(c, rect(48, 78, 240, 134, P.glow, { sw: 0 }) + rect(304, 84, 44, 104, P.glow, { sw: 0 }), figs(true), 0.55); pool(c, 180, 262, 150, 20, P.glow, 0.25); }
  // sidewalk right up close
  s += rect(0, 238, 400, 62, P.concrete, { sw: 0 }) + line(0, 238, 400, 238);
  for (let x = r.int(20, 80); x < 400; x += 110) s += line(x, 239, x - 16, 300, { sw: 0.9, op: 0.4 });
  s += ground(c, 250, 292) + cellar(r.pick([8, 344]), 242);
  s += passers(c, [0, 0, 1, 3][crowdOf(c)], [20, 60, 340, 385], 282, 1.8, { still: 0 });
  if (pose === 'sit') s += crateSeat(c, hx, 288, 1.85);
  return s + figs(false);
}

function stBack(c) {
  const { r, o } = c, pose = o.pose && o.pose !== 'walk' ? o.pose : r.pick(['sit', 'lean', 'stand', 'sit']);
  const hx = r.int(176, 206), carry = c.o.prop || null, eat = EATS.includes(carry);
  const figs = mask => party(c, hx, 264, 1.7, { pose, face: 1, carry, mask, arm: carry ? (eat ? 'mouth' : 'fwd') : pose === 'sit' ? 'lap' : 'hip' });
  const bcol = mix(r.pick(BRICKS), P.dark, 0.2);
  let s = wall(c, -5, -40, 410, 256, bcol, { plain: true });
  s += rect(-5, 150, 410, 66, mix(bcol, P.cream, 0.45), { sw: 0, op: 0.6 }) + line(0, 150, 400, 150, { sw: 0.9, op: 0.5 });
  // kitchen exhaust, grease, conduit, a barred window
  s += rect(138, 36, 46, 34, P.steel, { sw: 1.4 }) + shade(140, 38, 42, 30, 'hlines', 1) + path('M146 70q2 30 -2 62M160 70q1 22 3 46M174 70q-2 16 1 30', 'none', { sw: 3.5, stroke: P.dark, op: 0.25 });
  s += capsule([[330, -5], [330, 30], [396, 30]], 3, P.steel) + capsule([[110, -5], [110, 118]], 2, P.dark) + rect(104, 118, 12, 16, P.gray, { sw: 1.1 });
  const wn = rect(336, 54, 44, 40, c.dark ? WARM : mix(P.cream, P.steel, 0.5), { sw: 1.4 });
  if (c.dark) c.lit(wn + [344, 352, 360, 368, 376].map(x => line(x, 54, x, 94, { sw: 1.4 })).join('')); else s += wn;
  for (const x of [344, 352, 360, 368, 376]) s += line(x, 54, x, 94, { sw: 1.4 });
  // the service door, propped with a crate, light in its cage above
  s += rect(244, 66, 68, 150, P.dark, { sw: 1.5 }) + rect(248, 70, 60, 146, c.dark ? mix(P.slate, P.glow, 0.3) : P.slate, { sw: 1.3 }) + rect(248, 196, 60, 20, P.steel, { sw: 1 }) + shade(248, 196, 60, 20, 'cross', 0.6);
  s += rect(258, 90, 40, 20, P.white, { sw: 1 }) + text(278, 99, 'EMPLOYEES', { size: 6 }) + text(278, 106.5, 'ONLY', { size: 6 }) + capsule([[254, 140], [254, 156]], 2, P.steel) + rect(262, 118, 32, 9, P.red, { sw: 0.9 }) + text(278, 125, 'DELIVERIES', { size: 5.2, fill: P.white });
  const bulb = rect(270, 48, 16, 6, P.dark, { sw: 1 }) + path('M272 54v8q6 5 12 0v-8Z', '#fff3b8', { sw: 1 }) + line(278, 54, 278, 64, { sw: 0.7 });
  if (after(c)) { c.lit(bulb); pool(c, 278, 232, 96, 26, P.glow, 0.4); pool(c, 278, 70, 30, 22, P.glow, 0.35); } else s += bulb;
  // the yard
  s += rect(0, 216, 400, 84, mix(P.concrete, P.gray, 0.5), { sw: 0 }) + line(0, 216, 400, 216) + shade(0, 216, 400, 84, 'dots', 0.25);
  s += path('M0 258l60 -8l40 14l70 -4M260 290l50 -22l90 6', 'none', { sw: 0.8, op: 0.45 }) + ellipse(332, 250, 13, 4, P.dark, { sw: 1.1, op: 0.8 }) + shade(320, 247, 24, 6, 'vlines', 0.8);
  s += ground(c, 236, 290);
  // dumpster with its lids, flattened boxes against it
  const dc = r.pick([P.green, P.teal, mix(P.navy, P.slate, 0.5)]);
  s += poly([[-20, 150], [96, 150], [102, 142], [-20, 132]], '#2b2a2c', { sw: 1.4 }) + poly([[-20, 150], [100, 150], [92, 240], [-20, 240]], dc, { sw: 1.5 }) + rect(-20, 150, 122, 8, mix(dc, P.dark, 0.3), { sw: 1.2 }) + rect(62, 176, 24, 10, mix(dc, P.dark, 0.35), { sw: 1.1 }) + shade(-20, 160, 112, 78, 'hatch', 0.3);
  s += text(34, 208, 'NO PARKING', { size: 9, fill: P.white, op: 0.85 }) + circle(-4, 242, 5, P.dark, { sw: 1 }) + circle(84, 242, 5, P.dark, { sw: 1 });
  s += poly([[98, 244], [104, 168], [112, 168], [118, 246]], P.wood, { sw: 1.2 }) + poly([[108, 246], [116, 178], [122, 178], [130, 248]], mix(P.wood, P.sand, 0.5), { sw: 1.2 }) + line(112, 200, 119, 200, { sw: 0.8 });
  s += bags(c, 36, 140, 2, 1.2);
  // spare crates, the butt can, a wedge crate at the door
  s += crate(318, 189, 30, 27, P.blue) + crate(346, 216, 34, 28, P.red) + crate(350, 188, 34, 28, P.green);
  s += rect(142, 252, 13, 15, P.red, { sw: 1.1, rx: 1 }) + ellipse(148.5, 252, 6.5, 2, P.sand, { sw: 1 }) + line(146, 251, 145, 247, { sw: 1.2, stroke: P.white }) + line(151, 251, 152, 246.5, { sw: 1.2, stroke: P.white });
  if (c.dark) lightUp(c, rect(248, 70, 60, 126, P.glow, { sw: 0 }), figs(true), 0.25);
  s += r.chance(0.5) ? animal(c.dark ? 'rat' : 'pigeon', r.int(60, 120), 262, 1.2, null, true) : animal('cat', 368, 188, 1.1, r.pick([P.dark, P.rust, P.gray]), true);
  const n = [0, 1, 2, 3][crowdOf(c)];
  for (let i = 0; i < n; i++) { const x = [300, 258, 336][i]; s += person(c.extra(), { x, y: 258 + i * 3, s: 1.65, pose: i === 1 ? 'lean' : 'stand', face: -1, arm: r.pick(['mouth', 'hip', 'fwd']), carry: r.pick(['coffee', 'phone', null]) }); }
  if (pose === 'sit') s += crateSeat(c, hx, 264, 1.7);
  return s + figs(false);
}

// ---- gate ------------------------------------------------------------------
// A shopfront and its roll-down gate. kind open (throwing it up) | close (pulling it down, padlock).
function gate(c) {
  const { r, o } = c, kind = kindOf(c, ['open', 'close']), name = o.sign || r.pick(SHOPS), col = r.pick(AWN);
  let pose = ['bend', 'reach', 'crouch', 'stand'].includes(o.pose) ? o.pose : kind === 'open' ? r.pick(['bend', 'reach', 'bend']) : r.pick(['crouch', 'crouch', 'reach']);
  const gb = pose === 'bend' ? 213 : pose === 'reach' ? 123 : 248, s0 = 1.5, fy = 274;
  const lights = kind === 'close' || (!c.dark && !c.dim) ? gb < 240 : false, inside = lights ? (c.dark ? WARM : mix(P.cream, P.sky, 0.3)) : mix(P.navy, P.slate, 0.35);
  const carry = o.prop || (pose === 'crouch' || pose === 'stand' ? 'keys' : null);
  const figs = mask => pose === 'reach' ? party(c, 178, fy, s0, { pose: 'stand', face: 2, arm: 'up', arm2: 'up', mask })
    : pose === 'bend' ? party(c, 150, fy, s0, { pose: 'bend', face: 1, arm: 'hang', arm2: 'hang', mask })
    : pose === 'crouch' ? party(c, 104, fy, s0, { pose: 'crouch', face: -1, arm: 'low', carry, mask })
    : party(c, 112, fy, s0, { pose: 'stand', face: -1, arm: 'fwd', carry, mask });
  let s = wall(c, -5, -40, 410, 300, r.pick(BRICKS), { top: -44, wh: 44, vgap: 60, ww: 30, litBelow: 12 });
  // neighbours: a shuttered shop to the left, a tenement door to the right
  s += rect(-10, 22, 46, 232, P.dark, { sw: 1.3 }) + slats(-10, 60, 42, 190, mix(P.steel, P.sand, 0.3)) + rect(-10, 22, 46, 36, r.pick(AWN), { sw: 1.3 }) + tag(c, 0, 150, 0.8);
  s += rect(336, 60, 70, 196, mix(P.sand, P.gray, 0.4), { sw: 1.3 }) + rect(346, 82, 44, 172, P.woodDark, { sw: 1.4 }) + rect(352, 90, 32, 50, c.dark ? mix(P.slate, P.glow, 0.4) : GLASS, { sw: 1.1 }) + shade(352, 90, 32, 50, 'cross', 0.5)
    + rect(338, 120, 7, 22, P.steel, { sw: 0.9 }) + text(368, 76, String(r.int(101, 989)), { size: 9 }) + capsule([[380, 160], [380, 176]], 1.8, P.mustard);
  // signboard and the gate's housing
  const board = rect(40, 16, 290, 44, col, { sw: 1.5 }) + rect(44, 20, 282, 36, 'none', { sw: 0.9, stroke: P.white }) + text(185, 47, name, { size: fit(name, 262, 24), fill: P.white, weight: 700 });
  s += board + rect(42, 60, 286, 14, mix(P.steel, P.dark, 0.35), { sw: 1.4 }) + rect(42, 60, 286, 4, P.dark, { sw: 0, op: 0.3 });
  if (c.dark && lights) c.lit(board);
  // the shop behind: window, display, door
  s += rect(50, 74, 270, 176, mix(col, P.dark, 0.6), { sw: 1.3 }) + rect(56, 80, 180, 122, inside, { sw: 1.3 });
  s += scaled(58, 200, 1.9, () => display(c, 0, -52, 92, 52, r.pick([0, 2, 4, 0])));
  if (!lights) s += rect(56, 80, 180, 122, P.navy, { sw: 0, op: 0.45 });
  s += rect(56, 202, 180, 48, mix(col, P.dark, 0.35), { sw: 1.3 }) + shade(56, 202, 180, 48, 'smalltile', 0.8);
  s += rect(246, 80, 68, 170, mix(col, P.dark, 0.4), { sw: 1.3 }) + rect(252, 86, 56, 110, inside, { sw: 1.2 }) + (lights ? '' : rect(252, 86, 56, 110, P.navy, { sw: 0, op: 0.45 })) + capsule([[258, 150], [258, 174]], 2, P.steel)
    + rect(266, 96, 28, 13, P.white, { sw: 0.9 }) + text(280, 105.5, kind === 'open' && !lights ? 'CLOSED' : lights && kind === 'open' ? 'OPEN' : 'CLOSED', { size: 6.2, fill: P.red }) + rect(268, 114, 24, 20, P.white, { sw: 0.8 }) + line(271, 120, 289, 120, { sw: 0.8, op: 0.6 }) + line(271, 125, 289, 125, { sw: 0.8, op: 0.6 });
  if (c.dark && lights) { lightUp(c, rect(56, gb + 4, 180, Math.max(0, 202 - gb - 4), P.glow, { sw: 0 }) + rect(252, gb + 4, 56, Math.max(0, 196 - gb - 4), P.glow, { sw: 0 }), figs(true), 0.55); pool(c, 185, 262, 130, 16, P.glow, 0.25); }
  // the gate: slats, bottom bar with lift handles, guide rails, a tag, padlocks
  const gcol = mix(P.steel, r.pick([P.sand, P.sage, P.gray]), 0.35);
  s += slats(52, 74, 266, gb - 74 - 7, gcol);
  if (gb > 200) s += tag(c, 110, Math.min(gb - 60, 150), 1.5);
  s += rect(50, gb - 8, 270, 8, mix(gcol, P.dark, 0.45), { sw: 1.4 });
  for (const x of [120, 250]) s += path(`M${x - 7} ${gb - 8}v-6h14v6`, 'none', { sw: 1.8 });
  s += rect(46, 74, 7, 176, P.dark, { sw: 1.2 }) + rect(317, 74, 7, 176, P.dark, { sw: 1.2 });
  const lock = (x, y, open) => path(`M${x - 3} ${y}v-4a3 3 0 0 1 6 0${open ? '' : 'v4'}`, 'none', { sw: 1.6 }) + rect(x - 4.5, y, 9, 8, P.mustard, { rx: 1.5, sw: 1.1 });
  if (gb > 240) s += lock(62, 240, kind === 'open' && pose === 'crouch') + lock(308, 240, false);
  else if (kind === 'open') s += lock(72, 252, true) + path('M54 244v-10', 'none', { sw: 1.4 });
  // which way it is going
  if (gb < 240) for (const x of [84, 185, 286]) s += kind === 'open' ? line(x, gb + 6, x, gb + 20, { sw: 1.2, op: 0.55 }) + line(x + 7, gb + 8, x + 7, gb + 15, { sw: 1.2, op: 0.4 }) : line(x, gb - 26, x, gb - 12, { sw: 1.2, op: 0.55, stroke: P.white }) + line(x + 7, gb - 22, x + 7, gb - 14, { sw: 1.2, op: 0.4, stroke: P.white });
  // sidewalk; morning deliveries at the door, or the night's bags
  s += rect(0, 250, 400, 50, P.concrete, { sw: 0 }) + line(0, 250, 400, 250);
  for (let x = r.int(20, 80); x < 400; x += 110) s += line(x, 251, x - 14, 300, { sw: 0.9, op: 0.4 });
  s += ground(c, 262, 294) + cellar(r.pick([8, 340]), 254);
  if (kind === 'open') {
    s += rect(262, 250, 34, 10, P.white, { sw: 1.1 }) + rect(262, 241, 34, 9, P.white, { sw: 1.1 }) + line(279, 241, 279, 260, { sw: 1.1, stroke: P.blue }) + line(266, 245, 292, 245, { sw: 0.8, op: 0.5 }) + line(266, 254, 292, 254, { sw: 0.8, op: 0.5 });
    s += crate(300, 236, 30, 12, P.blue) + crate(300, 248, 30, 12, P.blue) + rect(304, 231, 22, 5, P.wood, { sw: 0.9, rx: 2 });
  } else s += bags(c, 296, 268, 3, 1.3) + rect(246, 258, 30, 5, P.wood, { sw: 1 }) + rect(248, 253, 28, 5, mix(P.wood, P.sand, 0.5), { sw: 1 });
  if (after(c)) s += lamp(c, 372, 300, 250, -1);
  const n = [0, 0, 1, 2][crowdOf(c)];
  for (let i = 0; i < n; i++) s += person(c.extra(), { x: [352, 30][i], y: 292, s: 1.7, pose: 'walk', face: i ? 1 : -1, carry: bagOf(c) });
  return s + figs(false) + precip(c);
}
function slats(x, y, w, h, col) {
  if (h <= 0) return '';
  let s = rect(x, y, w, h, col, { sw: 1.3 });
  for (let ly = y + h - 6; ly > y; ly -= 6) s += line(x + 1, ly, x + w - 1, ly, { sw: 0.8, op: 0.55 });
  return s + rect(x, y, w, Math.min(h, 5), INK, { sw: 0, op: 0.18 });
}
function tag(c, x, y, k = 1) {
  const r = c.r, col = r.pick([P.white, P.navy, P.red, INK, P.plum]);
  return path(`M${x} ${y + 20 * k}q${6 * k} ${-34 * k} ${14 * k} ${-8 * k}t${14 * k} ${-6 * k}q${10 * k} ${-18 * k} ${12 * k} ${8 * k}t${16 * k} ${-10 * k}l${10 * k} ${12 * k}M${x + 4 * k} ${y + 26 * k}q${30 * k} ${-8 * k} ${64 * k} ${-4 * k}`, 'none', { sw: 2.6 * Math.sqrt(k), stroke: col, op: 0.75 });
}

// ---- stoop -----------------------------------------------------------------
// A brownstone stoop, face on. Sit on the steps (default), stand at the newel,
// sweep or shovel (prop broom | shovel | mop), take the trash to the curb (prop trashbag, or pose walk).
function stoop(c) {
  const { r, o, hero } = c, cx = 210, st = 12, base = 258, top = base - 7 * st, hs = 1.5;
  const stone = r.pick(['#8a5a44', '#7a5234', '#9c6b4f', mix(P.plum, P.brick, 0.5), '#6f5a4e']), trim = mix(stone, P.cream, 0.35);
  const sweep = ['broom', 'shovel', 'mop'].includes(o.prop), trash = o.prop === 'trashbag' || (o.pose === 'walk' && !sweep);
  const mode = sweep ? 'sweep' : trash ? 'trash' : o.pose === 'stand' || o.pose === 'lean' || o.pose === 'reach' ? 'stand' : o.pose === 'bend' || o.pose === 'crouch' ? 'low' : 'sit';
  const snow = c.wx === 'snow';
  let s = sky(c, 300, 0, 100, 112);
  // neighbours, then the house itself
  s += wall(c, 318, 96, 92, 164, r.pick(BRICKS), { top: 122, wh: 46, vgap: 30, ww: 26, lit: false }) + rect(314, 90, 96, 9, P.sand, { sw: 1.3 });
  s += wall(c, -10, -40, 84, 300, r.pick(BRICKS), { top: -20, wh: 50, vgap: 40, ww: 26, litBelow: 90 });
  s += rect(70, -10, 248, 270, stone, { sw: 1.5 }) + shade(70, -10, 248, 270, 'hlines', 0.25) + rect(70, top + 4, 248, 6, trim, { sw: 1.1 });
  // parlour windows, garden-level windows behind bars
  const wins = [[92, 56], [262, 44]];
  for (const [wx, ww] of wins) {
    const on = c.dark && r.chance(0.7), wd = rect(wx, 28, ww, 118, on ? WARM : mix(P.navy, P.slate, c.dark ? 0.2 : 0.5), { sw: 1.4 })
      + path(`M${wx} 28h${ww * 0.42}q0 70 ${-ww * 0.42} 96ZM${wx + ww} 28h${-ww * 0.42}q0 70 ${ww * 0.42} 96Z`, on ? P.cream : P.white, { sw: 1 }) + line(wx, 86, wx + ww, 86, { sw: 1.4 }) + line(wx + ww / 2, 28, wx + ww / 2, 146, { sw: 1 });
    s += rect(wx - 5, 16, ww + 10, 12, trim, { sw: 1.2 }) + wd + rect(wx - 6, 146, ww + 12, 6, trim, { sw: 1.2 });
    if (on) { lightUp(c, rect(wx, 28, ww, 118, P.glow, { sw: 0 }), '', 0.5); }
    s += rect(wx + 2, 196, ww - 4, 40, mix(P.navy, P.slate, 0.4), { sw: 1.3 });
    for (let bx = wx + 8; bx < wx + ww - 4; bx += 8) s += line(bx, 196, bx, 236, { sw: 1.2 });
  }
  if (r.chance(0.5)) s += animal('cat', 118, 146, 1.1, r.pick([P.dark, P.rust, P.white, P.gray]));
  else s += rect(100, 136, 40, 10, P.wood, { sw: 1 }) + circle(110, 133, 5, P.green, { sw: 0.9 }) + circle(122, 131, 6, P.green, { sw: 0.9 }) + circle(133, 134, 4.5, P.rose, { sw: 0.9 });
  // door surround, double doors, transom with the number
  const num = String(r.int(11, 698));
  s += rect(166, -10, 88, top + 10, trim, { sw: 1.4 }) + rect(176, 6, 68, top - 6, P.woodDark, { sw: 1.4 }) + rect(176, 6, 68, 22, c.dark ? WARM : GLASS, { sw: 1.2 }) + text(cx, 23, num, { size: 13, fill: c.dark ? INK : P.white, weight: 700 });
  for (const dx of [179, 212]) s += rect(dx, 32, 29, top - 34, mix(P.woodDark, P.dark, 0.25), { sw: 1.2 }) + rect(dx + 5, 40, 19, 56, c.dark ? mix(P.slate, P.glow, 0.45) : GLASS, { sw: 1.1 }) + rect(dx + 5, 104, 19, top - 114, 'none', { sw: 0.9 });
  s += circle(207, 112, 1.8, P.mustard, { sw: 0.8 }) + circle(214, 112, 1.8, P.mustard, { sw: 0.8 }) + rect(248, 92, 5, 16, P.steel, { sw: 0.8 }) + rect(183, 118, 20, 8, P.white, { sw: 0.7 }) + text(193, 124.4, 'NO MENUS', { size: 4.2 });
  const sconce = rect(159, 66, 6, 4, P.dark, { sw: 0.9 }) + rect(157, 70, 10, 13, '#fff3b8', { sw: 1, rx: 2 });
  if (after(c)) { c.lit(sconce); pool(c, 190, 150, 60, 44, P.glow, 0.3); } else s += sconce;
  // areaway: cans behind the iron fence, gate under the stoop
  s += rect(70, 240, 248, 18, mix(P.concrete, P.dark, 0.25), { sw: 1.2 });
  s += trashcan(282, 256, 1.15, P.steel) + trashcan(304, 256, 1.15, mix(P.green, P.dark, 0.3)) + trashcan(92, 256, 1.05, P.blue, false) + (r.chance(0.5) ? bags(c, 118, 256, 2, 1) : '');
  // the stoop: cheek walls, seven steps, landing
  s += poly([[cx - 76, base], [cx - 64, top - 2], [cx + 64, top - 2], [cx + 76, base]], mix(stone, P.dark, 0.2), { sw: 1.4 });
  for (let i = 6; i >= 0; i--) {
    const hw = 64 - i * 1.2, y = base - (i + 1) * st;
    s += rect(cx - hw, y, 2 * hw, st, mix(stone, P.cream, 0.42 - i * 0.02), { sw: 1.2 }) + line(cx - hw + 1, y + 3, cx + hw - 1, y + 3, { sw: 0.7, op: 0.4 });
    if (snow && i > 0 && mode !== 'sweep') s += rect(cx - hw + 2, y - 2.5, 2 * hw - 4, 4, P.white, { sw: 0.8, rx: 2 });
  }
  if (r.chance(0.6)) s += rect(cx + 28, top - 5, 13, 4, P.white, { sw: 0.7, tf: `rotate(-8 ${cx + 30} ${top})` }) + rect(cx + 30, top - 7, 12, 4, P.yellow, { sw: 0.7 });
  s += prop('plant', cx - 50, top, 1.3);
  // railings: newel posts, hand rails, balusters; low fence either side
  const rail = k => {
    const x0 = cx + k * 72, x1 = cx + k * 60;
    let t = '';
    for (let i = 1; i < 7; i++) { const x = x0 + (x1 - x0) * i / 7, y = base - i * st; t += line(x, y - 36, x, y + 2, { sw: 1.1 }); }
    return t + capsule([[x0, base - 40], [x1, top - 38]], 2.4, INK) + capsule([[x1, top - 38], [x1, top]], 2, INK) + capsule([[x0, base], [x0, base - 44]], 4.5, INK) + circle(x0, base - 48, 4.6, INK, { sw: 0 });
  };
  const fence = (xa, xb) => { let t = line(xa, 226, xb, 226, { sw: 1.6 }) + line(xa, 253, xb, 253, { sw: 1.6 }); for (let x = xa + 3; x < xb; x += 7) t += line(x, 220, x, 258, { sw: 1.1 }); return t; };
  s += fence(70, cx - 74) + fence(cx + 74, 318) + rail(-1) + rail(1);
  // sidewalk, curb, the street; tree pit and lamp
  s += rect(0, base, 400, 30, P.concrete, { sw: 0 }) + line(0, base, 400, base);
  for (let x = r.int(10, 60); x < 400; x += 70) s += line(x, base + 1, x - 8, base + 30, { sw: 0.8, op: 0.4 });
  s += rect(-2, 288, 404, 5, mix(P.concrete, P.white, 0.45), { sw: 1.1 }) + rect(0, 293, 400, 7, ROAD, { sw: 0 });
  s += ground(c, 264, 284, mode === 'sweep' ? null : 290);
  if (!snow && r.chance(0.5)) { for (let i = 0; i < 4; i++) s += rect(300 + i * 13, 266 + (i % 2) * 3, 12, 10, 'none', { sw: 0.9, stroke: P.white, op: 0.8 }); }
  s += lamp(c, 372, 290, 226, -1) + tree(c, 34, 288, 1.1, { h: 190 });
  // people
  const tread = i => base - (i + 1) * st;         // top of step i (0 = lowest)
  const sitter = (L, x, i, opt = {}) => person(L, { x, y: tread(i), s: hs, pose: 'sit', face: 0, ...opt });
  const kids = c.comp.filter(k => k.look && k.kind !== 'baby'), infant = c.comp.find(k => k.kind === 'baby'), pets = c.comp.filter(k => !k.look);
  const n = crowdOf(c);
  let ppl = '', fore = '';
  if (n >= 1 && mode !== 'sit') ppl += sitter(c.extra(), cx + r.pick([-24, 22]), 1, { arm: 'lap', carry: r.pick(['coffee', 'phone', null]) });
  if (n >= 1 && mode === 'sit') ppl += sitter(c.extra(), cx + 34, 2, { arm: 'lap', carry: r.pick(['coffee', 'phone', null]) });
  if (n >= 3) ppl += sitter(c.extra('child'), cx - 36, 3) + person(c.extra(), { x: cx + 6, y: top, s: hs * 0.96, face: 0, arm: 'hip' });
  if (n >= 2) fore += person(c.extra(), { x: 330, y: 284, s: 1.55, pose: 'walk', face: -1, carry: bagOf(c) });
  if (n >= 3) fore += person(c.extra(), { x: 84, y: 286, s: 1.55, pose: 'walk', face: 1, carry: bagOf(c) });
  if (mode === 'sit') {
    const hx = cx - (kids.length ? 14 : 8);
    kids.forEach((k, j) => { ppl += sitter(k.look, hx + (j % 2 ? -1 : 1) * (34 + (j >> 1) * 30), k.kind === 'child' ? 2 : 0, { arm: 'lap' }); });
    ppl += sitter(hero, hx, 0, { arm: 'lap', arm2: o.prop ? 'lap' : undefined, carry: o.prop });
    if (infant) ppl += baby(infant.look, hx, tread(0) - 47 * hs, hs * 0.95);
    pets.forEach((p, j) => { const ax = hx - 44 - j * 30; ppl += path(`M${hx - 12 * hs} ${tread(0) - 30 * hs}Q${ax + 20} ${base} ${ax + 8} ${base + 6 - 18}`, 'none', { sw: 1.3, stroke: P.red }) + animal(p.kind, ax, base + 7, 1.4, p.color); });
    s += ppl + fore;
  } else {
    const [hx, hy, f] = mode === 'sweep' ? [r.int(120, 150), 280, 1] : mode === 'trash' ? [r.int(150, 250), 283, r.pick([1, -1])] : mode === 'low' ? [128, 280, 1] : [cx - 92, 276, 1];
    if (mode === 'sweep' && snow) s += path(`M${hx + 40} 286q10 -22 30 -16t30 16Z`, P.white, { sw: 1.2 }) + rect(hx - 60, 268, 100, 16, P.concrete, { sw: 0 });
    if (mode === 'sweep' && !snow) s += path(`M${hx + 42} 284l8 -5l9 4l7 -4l8 5Z`, mix(P.wood, P.olive, 0.5), { sw: 0.9 }) + line(hx + 28, 278, hx + 40, 276, { sw: 0.8, op: 0.5 }) + line(hx + 30, 283, hx + 39, 282, { sw: 0.8, op: 0.5 });
    s += ppl + fore + party(c, hx, hy, hs + 0.1, {
      pose: mode === 'trash' ? 'walk' : mode === 'low' ? o.pose : mode === 'sweep' ? (o.prop === 'shovel' ? 'bend' : 'stand') : o.pose === 'lean' ? 'lean' : 'stand',
      face: f, carry: o.prop || (mode === 'trash' ? 'trashbag' : null), arm: mode === 'sweep' ? (o.prop === 'shovel' ? 'low' : 'fwd') : mode === 'stand' ? (o.pose === 'reach' ? 'up' : o.prop ? 'fwd' : 'hip') : mode === 'low' ? 'low' : undefined, arm2: mode === 'sweep' ? 'low' : undefined,
    });
    if (mode === 'trash') s += bags(c, 60, 292, 2, 1.2);
  }
  return s + precip(c);
}

// ---- platform --------------------------------------------------------------
const HELV = 'Helvetica,Arial,sans-serif';
const DIRS = ['Uptown & The Bronx', 'Downtown & Brooklyn', 'Manhattan', 'Queens-bound', 'Coney Island', 'Jamaica Center', 'Forest Hills', 'Far Rockaway', 'Bronx-bound', 'Brooklyn-bound'];
const TRIM = [P.green, P.red, P.blue, P.mustard, P.teal, P.plum, P.brick, P.navy];
const lineOf = c => (c.o.sign && LINES[c.o.sign] ? c.o.sign : c.o.sign && /^[A-Z0-9]$/.test(c.o.sign) ? c.o.sign : c.r.pick(ANYLINE));
// black hanging sign with the bullet and a direction, hung from two rods
function hangSign(x, y, w, id, dir, rod = 30) {
  let s = line(x + 14, y - rod, x + 14, y, { sw: 1.2 }) + line(x + w - 14, y - rod, x + w - 14, y, { sw: 1.2 });
  s += rect(x, y, w, 22, '#1d1d1f', { sw: 1.3, rx: 1.5 }) + line(x + 2, y + 4, x + w - 2, y + 4, { stroke: P.white, sw: 0.8 });
  return s + bullet(x + 13, y + 13.5, 7, id) + text(x + 24, y + 17, dir, { size: fit(dir, w - 30, 9), fill: P.white, anchor: 'start', font: HELV });
}
// the countdown clock: bullet, terminal, minutes in amber
function countdown(c, x, y, id) {
  const amb = '#ffb340', m = c.r.int(1, 14), to = c.r.pick(['Jamaica', 'Brooklyn', 'Bronx', 'Manhattan', 'Queens', 'Coney Is']);
  let s = line(x + 10, y - 14, x + 10, y, { sw: 1.2 }) + line(x + 74, y - 14, x + 74, y, { sw: 1.2 }) + rect(x, y, 84, 22, '#151517', { sw: 1.3, rx: 1.5 });
  s += bullet(x + 9, y + 11, 5, id) + text(x + 17, y + 14, to, { size: 6.5, fill: amb, anchor: 'start', font: HELV }) + text(x + 80, y + 14, m + ' min', { size: 6.5, fill: amb, anchor: 'end', font: HELV });
  return s;
}
// tiled wall with a trim band and mosaic name tablets at xs (top at ty)
function tileWall(x, y, w, h, name, col, xs = [x + 26, x + 216], ty = y + 38) {
  let s = rect(x, y, w, h, mix(P.cream, P.white, 0.35), { sw: 0 }) + shade(x, y, w, h, 'tile', 0.55);
  s += rect(x, y + 10, w, 7, col, { sw: 1 }) + shade(x, y + 10, w, 7, 'smalltile', 0.8) + rect(x, y + h - 22, w, 22, mix(col, P.cream, 0.45), { sw: 1 }) + shade(x, y + h - 22, w, 22, 'smalltile', 0.6);
  for (const tx of xs) {
    s += rect(tx, ty, 120, 32, col, { sw: 1.3 }) + shade(tx, ty, 120, 32, 'smalltile', 0.6) + rect(tx + 6, ty + 6, 108, 20, P.white, { sw: 1 });
    s += text(tx + 60, ty + 21, name, { size: fit(name, 100, 14), weight: 700, font: HELV });
  }
  return s;
}
// the pit seen from the platform: ballast, ties, rails, the third rail under its board
function trackbed(c, y0, y1, o = {}) {
  const r = c.r, h = y1 - y0;
  let s = rect(0, y0, 400, h, o.open ? mix(c.T.sky[1], P.gray, 0.5) : '#3a3633', { sw: 0 }) + (o.open ? '' : shade(0, y0, 400, h, 'dots', 0.6));
  if (o.open) s += rect(0, y0 + h * 0.3, 400, h * 0.25, mix(ROAD, P.dark, 0.2), { sw: 0 });
  for (let x = -4; x < 404; x += 12) s += rect(x, y0 + h * 0.3, 6.5, h * 0.62, o.open ? P.woodDark : '#5a4a3e', { sw: 0.8 });
  for (const k of [0.45, 0.8]) s += rect(-2, y0 + h * k - 2, 404, 4, P.steel, { sw: 1 });
  s += rect(-2, y0 + 5, 404, 4, mix(P.steel, P.dark, 0.3), { sw: 0.9 }) + rect(-2, y0 + 1, 404, 3.5, o.open ? P.wood : P.mustard, { sw: 0.9 });
  if (!o.open && r.chance(0.5)) s += animal('rat', r.int(40, 360), y0 + h * 0.72, 1.2, null, r.chance(0.5));
  if (!o.open && r.chance(0.6)) s += rect(r.int(20, 360), y0 + h * 0.62, 8, 5, r.pick([P.white, P.red, P.mustard]), { sw: 0.8, tf: `rotate(${r.int(-30, 30)} 200 ${y0 + h * 0.6})` });
  return s;
}
// the platform from its edge (at y) down to the bottom of the panel
function platformFloor(c, y, col = mix(P.concrete, P.gray, 0.4)) {
  const r = c.r;
  let s = rect(0, y, 400, 300 - y, col, { sw: 0 }) + line(0, y, 400, y);
  s += rect(-2, y, 404, 5, P.white, { sw: 1.2 }) + rect(-2, y + 5, 404, 13, P.yellow, { sw: 1.2 }) + shade(-2, y + 5, 404, 13, 'dots', 0.9);
  s += line(0, y + 26, 400, y + 26, { sw: 0.8, op: 0.25 });
  for (let i = 0; i < 16; i++) s += ellipse(r.range(0, 400), r.range(y + 24, 296), r.range(1.4, 2.4), 1.1, P.dark, { sw: 0, op: 0.4 });
  return s;
}
// painted I-beam column, rivets; o.name puts a white enamel name plate on it
function column(x, y0, y1, w, col, o = {}) {
  let s = rect(x - w / 2, y0, w, y1 - y0, col, { sw: 1.4 }) + line(x - w / 2 + 3, y0, x - w / 2 + 3, y1, { sw: 0.8, op: 0.45 }) + line(x + w / 2 - 3, y0, x + w / 2 - 3, y1, { sw: 0.8, op: 0.45 });
  for (let y = y0 + 8; y < y1 - 8; y += 12) s += circle(x - w / 2 + 5.5, y, 0.9, INK, { sw: 0, op: 0.5 }) + circle(x + w / 2 - 5.5, y, 0.9, INK, { sw: 0, op: 0.5 });
  s += rect(x - w / 2 - 2, y1 - 7, w + 4, 7, mix(col, P.dark, 0.45), { sw: 1 });
  if (o.name) {
    const words = String(o.name).split(' '), py = o.nameY ?? y0 + 60, ph = 8 + words.length * 11;
    s += rect(x - w / 2 + 2, py, w - 4, ph, o.dark ? '#1d1d1f' : P.white, { sw: 1, rx: 1 });
    words.forEach((wd, i) => { s += text(x, py + 13 + i * 11, wd, { size: fit(wd, w - 8, 9), weight: 700, font: HELV, fill: o.dark ? P.white : INK }); });
  }
  return s;
}
// the fluorescent ceiling: a dark band with tube fixtures
function tubes(c, y, h, xs) {
  let s = rect(0, 0, 400, y + h, '#45423e', { sw: 0 }) + shade(0, 0, 400, y + h, 'hlines', 0.4) + line(0, y + h, 400, y + h, { sw: 1.4 });
  for (const x of xs) {
    const t = rect(x, y + h - 6, 64, 6, '#fffbe6', { rx: 3, sw: 1.1 });
    if (after(c) && !c.noTint) { c.lit(t); pool(c, x + 32, y + h + 30, 60, 30, P.glow, 0.25); } else s += t;
  }
  return s;
}
// a wooden platform bench, seat top at y - 32*s for a sitter with feet at y
const bench = (x, y, w, s = 1.6) => rect(x - w / 2, y - 33 * s, w, 5 * s, P.wood, { sw: 1.3, rx: 1 }) + rect(x - w / 2, y - 52 * s, w, 5 * s, P.wood, { sw: 1.3, rx: 1 })
  + [-w / 2 + 8, w / 2 - 8].map(d => capsule([[x + d, y - 54 * s], [x + d, y]], 2.4, P.dark)).join('') + line(x - w / 2 + 6, y, x + w / 2 - 6, y, { sw: 1, op: 0.4 });

// the hero leaning out past the yellow strip, tipped toward the tunnel
function leanOut(c, x, y, s, f = 1) {
  return g(party(c, x, y, s, { pose: 'stand', face: f, arm: 'back', arm2: 'hip', carry: c.o.prop && !PROPS[c.o.prop]?.ground ? c.o.prop : null }), { tf: `rotate(${f * 13} ${x} ${y})` });
}
// waiting riders on the platform: some near the edge, some close to us at the sides
function riders(c, n, near, far, s) {
  const r = c.r;
  let back = '', front = '';
  const xs = [...far];
  for (let i = 0; i < n; i++) {
    if (i % 2 === 0 && xs.length) back += person(c.extra(), { x: xs.splice(r.int(0, xs.length - 1), 1)[0] + r.range(-8, 8), y: near + r.range(-2, 3), s: s * r.range(0.92, 1), face: r.pick([1, -1, 0, 2]), arm: r.pick(['down', 'fwd', 'hip']), carry: r.pick([null, 'phone', 'coffee', 'tote', 'phone']) });
    else front += person(c.extra(), { x: r.pick([r.int(10, 60), r.int(345, 395)]), y: 298, s: s * 1.22, face: r.pick([2, 1, -1]), arm: r.pick(['down', 'fwd']), carry: r.pick([null, 'phone', 'backpack']) });
  }
  return [back, front];
}

function platform(c) {
  const kind = kindOf(c, ['wait', 'stairs', 'corridor', 'elevated']);
  return { wait: plWait, stairs: plStairs, corridor: plCorridor, elevated: plElevated }[kind](c);
}

function plWait(c) {
  const { r, o } = c, id = lineOf(c), name = r.pick(STATIONS), trim = r.pick(TRIM), ccol = r.pick([P.navy, P.teal, P.green, mix(P.blue, P.navy, 0.4), P.dark]);
  c.noTint = true;
  const pose = o.pose || r.pick(['stand', 'stand', 'lean', 'sit']), f = r.pick([1, -1]);
  const tunnelRight = pose === 'lean' ? f === 1 : r.chance(0.5);
  let s = tileWall(-5, 24, 410, 130, name, trim, tunnelRight ? [34, 196] : [90, 252], 62);
  // posters under the tablets
  for (const px of tunnelRight ? [60, 250] : [116, 306]) { const pc = r.pick([P.sky, P.rose, P.sage, P.mustard, P.sea, P.orange]); s += rect(px, 98, 34, 30, pc, { sw: 1.2 }) + rect(px + 4, 101, 26, 12, mix(pc, P.white, 0.5), { sw: 0.8 }) + line(px + 5, 118, px + 28, 118, { sw: 2, op: 0.6 }) + line(px + 5, 123, px + 22, 123, { sw: 1, op: 0.5 }); }
  // the tunnel mouth with its signal and, sometimes, the train's headlights
  const tx = tunnelRight ? 330 : -10;
  s += rect(tx, 40, 80, 114, '#141416', { sw: 1.4 }) + line(tx + (tunnelRight ? 0 : 80), 40, tx + (tunnelRight ? 0 : 80), 154, { sw: 2.2 });
  const sigx = tunnelRight ? 346 : 54, coming = r.chance(0.5);
  s += rect(sigx - 5, 92, 10, 22, P.dark, { sw: 1, rx: 2 }) + circle(sigx, 98, 2.8, coming ? '#46c46a' : P.red, { sw: 0.8 }) + circle(sigx, 107, 2.8, '#3a2a2a', { sw: 0.8 });
  if (coming) for (const d of [12, 34]) { const hx = tunnelRight ? 362 + d * 0.6 : 38 - d * 0.6; s += circle(hx, 142, 3.4, '#fff8d2', { sw: 0.8 }) + circle(hx, 142, 6, '#fff8d2', { sw: 0, op: 0.35 }); }
  s += tubes(c, 0, 22, [20, 130, 240, 350]);
  s += trackbed(c, 154, 202);
  // columns between the tracks and on the platform
  for (let x = 70; x < 400; x += 110) s += column(x, 22, 182, 12, ccol);
  s += platformFloor(c, 202);
  s += hangSign(158, 32, 150, id, r.pick(DIRS), 10) + countdown(c, 66, 36, id);
  // a bench or a can along the platform
  const hx = pose === 'lean' ? (f === 1 ? r.int(212, 240) : r.int(160, 188)) : r.int(170, 230);
  const [back, front] = riders(c, [0, 2, 4, 7][crowdOf(c)], 226, [100, 140, 260, 300, 330, 80], 1.5);
  s += back;
  if (pose === 'sit') s += bench(hx - 4, 270, 76, 1.65);
  else s += trashcan(r.pick([110, 290]), 236, 1.2, P.slate);
  if (pose === 'lean') s += leanOut(c, hx, 222, 1.55, f);
  else s += party(c, hx, pose === 'sit' ? 270 : 262, 1.65, { pose: pose === 'stand' && r.chance(0.3) ? 'stand' : pose, face: pose === 'stand' && !c.comp.length ? r.pick([f, 0, 2]) : f, carry: o.prop, arm: o.prop && pose !== 'walk' ? 'fwd' : pose === 'sit' ? 'lap' : undefined });
  s += column(46, -4, 300, 30, ccol, { name, nameY: 90 }) + column(356, -4, 300, 30, ccol, { name, nameY: 90 });
  s += front;
  return s;
}

// the street entrance at the top of a stair: daylight, the outside flight, a green globe
function streetMouth(c, x, y, w, h) {
  let s = sky(c, x, y, w, h);
  s += poly([[x, y + h], [x + w, y + h - w * 0.9], [x + w, y + h]], mix(P.concrete, P.gray, 0.3), { sw: 1.3 });
  for (let i = 1; i < 6; i++) s += line(x + i * w / 6, y + h - i * w * 0.15, x + w, y + h - i * w * 0.15, { sw: 0.8, op: 0.5 });
  s += capsule([[x + 6, y + h - 40], [x + w + 4, y + h - 40 - w * 0.9]], 2.2, P.green) + capsule([[x + w - 18, y + h - 70], [x + w - 18, y + 30]], 2.6, P.green);
  const globe = circle(x + w - 18, y + 22, 9, c.dark || c.dim ? '#a8e6b0' : P.green, { sw: 1.3 }) + line(x + w - 25, y + 22, x + w - 11, y + 22, { sw: 0.8, op: 0.5 });
  if (c.dark || c.dim) { s += globe; pool(c, x + w - 18, y + 22, 22, 20, '#a8e6b0', 0.35); } else s += globe;
  return s + rect(x, y, w, h, 'none', { sw: 2 });
}

function plStairs(c) {
  const { r, o, hero } = c, id = lineOf(c), trim = r.pick(TRIM);
  c.noTint = true;
  const x0 = 46, y0 = 292, run = 24, rise = 14, n = 12, xTop = x0 + n * run, tread = i => y0 - (i + 1) * rise, yTop = tread(n - 1);
  const onStep = i => tread(Math.max(-1, Math.min(n - 1, i)));
  const stepAt = x => Math.floor((x - x0) / run);
  let s = rect(0, 0, 400, 300, mix(P.cream, P.white, 0.35), { sw: 0 }) + shade(0, 0, 400, 300, 'tile', 0.55);
  // wainscot and trim band parallel to the stair, the soffit of the flight above
  const sl = rise / run, at = (x, hgt) => y0 - (x - x0) * sl - hgt;
  s += poly([[0, at(0, 74)], [400, at(400, 74)], [400, 300], [0, 300]], mix(trim, P.cream, 0.55), { sw: 0 }) + shade(0, at(400, 74), 400, 300, 'smalltile', 0.35);
  s += poly([[0, at(0, 74)], [400, at(400, 74)], [400, at(400, 66)], [0, at(0, 66)]], trim, { sw: 1 });
  s += poly([[0, 0], [190, 0], [0, 108]], '#45423e', { sw: 1.4 }) + poly([[16, 86], [120, 26], [124, 32], [20, 92]], '#fffbe6', { sw: 1 });
  s += streetMouth(c, 322, -6, 84, yTop + 6);
  // signs: exit, the line and direction
  s += rect(200, 26, 70, 22, '#1d1d1f', { sw: 1.3, rx: 1.5 }) + text(235, 41, 'EXIT', { size: 11, fill: P.white, font: HELV, weight: 700 }) + path('M256 42l6 -8l6 8', 'none', { sw: 1.6, stroke: P.white });
  s += rect(150, 56, 120, 22, '#1d1d1f', { sw: 1.3, rx: 1.5 }) + bullet(163, 67, 7, id) + text(174, 70.5, r.pick(['to Street', 'to ' + r.pick(STREETS)]), { size: 8, fill: P.white, anchor: 'start', font: HELV });
  // the flight: solid stringer, treads with steel nosings
  const pts = [[0, y0], [x0, y0]];
  for (let i = 0; i < n; i++) pts.push([x0 + i * run, tread(i)], [x0 + (i + 1) * run, tread(i)]);
  pts.push([400, yTop], [400, 300], [0, 300]);
  s += poly(pts, mix(P.concrete, P.gray, 0.45), { sw: 1.4 }) + shade(0, yTop, 400, 300 - yTop, 'dots', 0.2);
  for (let i = 0; i < n; i++) s += rect(x0 + i * run, tread(i), run, 3.4, P.steel, { sw: 0.9 }) + line(x0 + i * run + 1, tread(i) + 6, x0 + i * run + 1, tread(i) + rise - 1, { sw: 0.7, op: 0.35 });
  if (c.wx === 'snow' || c.wx === 'rain') for (let i = n - 4; i < n; i++) s += c.wx === 'snow' ? [4, 11, 18].map(d => circle(x0 + i * run + d, tread(i) - 1.5, 1.3, P.white, { sw: 0.5 })).join('') : ellipse(x0 + i * run + 12, tread(i) - 0.5, 9, 1.5, '#8fa3ad', { sw: 0, op: 0.8 });
  // wall rail on its brackets
  s += capsule([[x0 - 30, at(x0 - 30, 54)], [xTop + 30, at(xTop + 30, 54)]], 2.6, P.steel);
  for (let x = x0; x < xTop; x += 72) s += line(x, at(x, 54), x, at(x, 46), { sw: 1.6 });
  // people: a far lane along the wall, then the centre rail, then the hero's lane
  const up = o.pose === 'stand' ? r.chance(0.5) : r.chance(0.6), f = up ? 1 : -1, hs = 1.5;
  const walker = (L, step, opt = {}) => {
    const sc = opt.s || hs, fw = opt.face ?? f, st = opt.pose || 'walk';
    const lowX = x0 + (step + 0.5) * run, x = st === 'walk' ? lowX + (fw === 1 ? 12 : 11) * sc : lowX;
    return person(L, { x, y: onStep(step), s: sc, face: fw, pose: st, carry: opt.carry, arm: opt.arm, arm2: opt.arm2 });
  };
  const crowd = crowdOf(c), want = [0, 2, 4, 7][crowd];
  let far = '';
  const steps = [0, 2, 8, 1, 7, 3, 9];
  for (let i = 0; i < want; i++) { const st = steps[i]; far += walker(c.extra(), st, { s: 1.32, face: r.chance(0.5) ? 1 : -1, carry: bagOf(c) }); }
  s += far;
  s += capsule([[x0 - 10, at(x0 - 10, 48)], [xTop + 10, at(xTop + 10, 48)]], 3, P.steel);
  for (let i = 0; i < n; i += 3) s += capsule([[x0 + i * run + run / 2, at(x0 + i * run + run / 2, 48)], [x0 + i * run + run / 2, tread(i)]], 2, P.steel);
  const hstep = up ? 4 : 5, pose = o.pose === 'stand' || o.pose === 'lean' ? 'stand' : 'walk';
  let me = '';
  const kids = c.comp.filter(k => k.look && k.kind !== 'baby'), pets = c.comp.filter(k => !k.look), infant = c.comp.find(k => k.kind === 'baby');
  kids.forEach((k, j) => { me += walker(k.look, hstep - f * (j + 1) * 2, { face: f, pose, arm: k.kind === 'child' ? 'out' : undefined }); });
  pets.forEach((p, j) => { const st = hstep + f * (2 + j); me += animal(p.kind, x0 + (st + 0.5) * run, onStep(st), 1.3, p.color, f < 0); });
  const carry = o.prop || (c.wx === 'rain' ? 'umbrella' : null);
  me += walker(hero, hstep, { pose, carry, arm: carry ? 'fwd' : 'back', arm2: 'down' });
  if (infant) { const hx = x0 + (hstep + 0.5) * run + (pose === 'walk' ? 12 * hs * (f === 1 ? 1 : 0.92) : 0); me += baby(infant.look, hx + f * 6 * hs, onStep(hstep) - 62 * hs, hs * 0.95); }
  s += me;
  // a newel and a short front rail at the foot of the flight
  s += capsule([[x0 - 18, 300], [x0 - 18, 236]], 4, P.steel) + capsule([[x0 - 18, 238], [x0 + 40, at(x0 + 40, 58)]], 2.6, P.steel);
  return s;
}

// a long tiled transfer passage in one-point perspective
function plCorridor(c) {
  const { r, o, hero } = c, id = lineOf(c), trim = r.pick(TRIM), id2 = r.pick(ANYLINE.filter(x => x !== id));
  c.noTint = true;
  const VX = 200 + r.int(-16, 16), VY = 126, Z = 6.5;
  const p3 = (X, H, z) => [+(VX + X / z).toFixed(2), +(VY + (172 - H) / z).toFixed(2)];
  const quad = (X1, X2, H1, H2, z1, z2) => [p3(X1, H1, z1), p3(X2, H2, z1), p3(X2, H2, z2), p3(X1, H1, z2)];
  const wallQ = (X, H1, H2, z1, z2) => [p3(X, H1, z1), p3(X, H2, z1), p3(X, H2, z2), p3(X, H1, z2)];
  const W = 215, tile = mix(P.cream, P.white, 0.35);
  let s = rect(0, 0, 400, 300, tile, { sw: 0 });
  // far end: a bright turn with an arrow
  const [ex0, ey0] = p3(-W, 300, Z), [ex1, ey1] = p3(W, 0, Z);
  s += rect(ex0, ey0, ex1 - ex0, ey1 - ey0, '#fdf6dc', { sw: 1.2 }) + rect(ex0 + 6, ey0 + 8, 18, 8, '#1d1d1f', { sw: 0.8 }) + path(`M${ex0 + 9} ${ey0 + 12}h10l-3 -2.5M${ex0 + 19} ${ey0 + 12}l-3 2.5`, 'none', { sw: 1, stroke: P.white });
  // walls, floor, ceiling
  for (const X of [-W, W]) {
    s += poly(wallQ(X, 0, 300, 1, Z), tile, { sw: 1.2 });
    s += poly(wallQ(X, 0, 120, 1, Z), mix(trim, P.cream, 0.6), { sw: 0 }) + poly(wallQ(X, 120, 132, 1, Z), trim, { sw: 1 });
    for (let H = 20; H < 300; H += 20) if (H !== 120) s += line(...p3(X, H, 1), ...p3(X, H, Z), { sw: 0.6, op: 0.35 });
    for (let z = 1.1; z < Z; z *= 1.16) s += line(...p3(X, 0, z), ...p3(X, 300, z), { sw: 0.6, op: 0.3 });
  }
  s += poly(quad(-W, W, 0, 0, 1, Z), mix(P.concrete, P.gray, 0.55), { sw: 1.2 });
  for (let X = -160; X <= 160; X += 64) s += line(...p3(X, 0, 1), ...p3(X, 0, Z), { sw: 0.6, op: 0.3 });
  for (let z = 1.2; z < Z; z *= 1.35) s += line(...p3(-W, 0, z), ...p3(W, 0, z), { sw: 0.6, op: 0.3 });
  s += poly(quad(-W, W, 300, 300, 1, Z), '#57534d', { sw: 1.2 });
  for (const z of [1.25, 1.8, 2.6, 3.7, 5.2]) s += poly(quad(-26, 26, 300, 300, z, z * 1.12), '#fffbe6', { sw: 1 });
  // posters on the walls, a map frame, the leak and its bucket
  for (const [X, z1, z2] of [[-W, 1.5, 2.1], [-W, 2.7, 3.5], [W, 1.7, 2.3], [W, 3.0, 3.8]]) {
    const pc = r.pick([P.sky, P.rose, P.sage, P.mustard, P.sea, P.orange, P.yellow]);
    s += poly(wallQ(X, 150, 240, z1, z2), pc, { sw: 1.2 }) + poly(wallQ(X, 200, 228, z1 + 0.06, z2 - 0.06), mix(pc, P.white, 0.55), { sw: 0.8 }) + line(...p3(X, 180, z1 + 0.08), ...p3(X, 180, z2 - 0.1), { sw: 2, op: 0.55 });
  }
  if (r.chance(0.6)) {
    const lz = 2.4, [bx, by] = p3(60, 0, lz);
    s += ellipse(bx, by, 26 / lz * 1.4, 6 / lz * 1.2, '#8fa3ad', { sw: 0.8, op: 0.8 }) + prop('bucket', bx, by, 1.6 / lz * 1.4);
    for (let i = 0; i < 3; i++) s += line(bx - 1, p3(60, 290, lz)[1] + 6 + i * 16, bx - 1, p3(60, 290, lz)[1] + 10 + i * 16, { sw: 1, stroke: P.blue, op: 0.7 });
  }
  // the sign that says where this passage goes
  const [sx0, sy0] = p3(-110, 268, 2.1), [sx1, sy1] = p3(110, 232, 2.1);
  s += line(sx0 + 12, p3(0, 300, 2.1)[1], sx0 + 12, sy0, { sw: 1 }) + line(sx1 - 12, p3(0, 300, 2.1)[1], sx1 - 12, sy0, { sw: 1 });
  s += rect(sx0, sy0, sx1 - sx0, sy1 - sy0, '#1d1d1f', { sw: 1.2, rx: 1 }) + text(sx0 + 6, sy0 + (sy1 - sy0) * 0.68, 'Transfer to', { size: 7, fill: P.white, anchor: 'start', font: HELV })
    + bullet(sx1 - 22, (sy0 + sy1) / 2, 5.5, id) + bullet(sx1 - 9, (sy0 + sy1) / 2, 5.5, id2);
  // the busker against the left wall, case open
  let figs = [];
  const crowd = crowdOf(c);
  if (crowd >= 1 && r.chance(0.6)) {
    const bz = 1.9, [bx, by] = p3(-178, 0, bz), bs = 1.7 / bz;
    figs.push([bz, rect(bx - 14 * bs, by - 30 * bs, 22 * bs, 30 * bs, P.dark, { sw: 1 }) + person(c.extra(), { x: bx, y: by, s: bs, pose: 'sit', face: 1, arm: 'lap', arm2: 'fwd' })
      + g(ellipse(bx + 20 * bs, by - 36 * bs, 9 * bs, 7 * bs, P.wood, { sw: 1.2 }) + circle(bx + 20 * bs, by - 36 * bs, 2.4 * bs, INK, { sw: 0 }) + capsule([[bx + 26 * bs, by - 40 * bs], [bx + 46 * bs, by - 58 * bs]], 2.4 * bs, P.woodDark), {})
      + poly([[bx + 30 * bs, by + 10 * bs], [bx + 70 * bs, by + 10 * bs], [bx + 66 * bs, by + 2 * bs], [bx + 34 * bs, by + 2 * bs]], P.plum, { sw: 1 }) + circle(bx + 48 * bs, by + 6 * bs, 1.4 * bs, P.mustard, { sw: 0.6 }) + rect(bx + 54 * bs, by + 4 * bs, 6 * bs, 3 * bs, P.sage, { sw: 0.5 })]);
  }
  const want = [0, 2, 5, 9][crowd];
  for (let i = 0; i < want; i++) {
    const z = r.range(1.5, 5.4), X = r.pick([-1, 1]) * r.range(20, 150), [x, y] = p3(X, 0, z);
    figs.push([z, person(c.extra(), { x, y, s: 1.72 / z, face: r.pick([0, 2, 2]), pose: 'walk', carry: r.pick([null, 'phone', 'coffee', 'tote', 'backpack']) })]);
  }
  figs.sort((a, b) => b[0] - a[0]);
  s += figs.map(f => f[1]).join('');
  // the hero, nearest
  const pose = o.pose || 'walk', hz = 1.12;
  if (pose === 'lean' || pose === 'sit') {
    const [x, y] = p3(118, 0, hz);
    s += party(c, x, y, 1.6, { pose: pose === 'lean' ? 'lean' : 'crouch', face: -1, carry: o.prop, arm: o.prop ? 'fwd' : 'hip' });
  } else {
    const [x, y] = p3(r.int(-50, 40), 0, hz);
    s += party(c, x, y, 1.72 / hz, { pose: pose === 'reach' ? 'reach' : pose === 'stand' ? 'stand' : 'walk', face: r.chance(0.7) ? 2 : 0, carry: o.prop });
  }
  return s;
}

// an outdoor elevated platform under its canopy, the rooftops beyond the tracks
function plElevated(c) {
  const { r, o } = c, id = lineOf(c), name = r.pick(STATIONS), ccol = r.pick([mix(P.green, P.dark, 0.25), P.teal, mix(P.sage, P.green, 0.5)]);
  const pose = o.pose || r.pick(['stand', 'stand', 'lean', 'sit']), f = r.pick([1, -1]);
  let s = sky(c, 0, 0, 400, 172);
  // the far platform's parapet and windscreen
  s += rect(-2, 150, 404, 22, mix(P.concrete, P.gray, 0.4), { sw: 1.3 }) + shade(-2, 150, 404, 22, 'vlines', 0.5) + rect(-2, 146, 404, 5, ccol, { sw: 1.1 });
  s += trackbed(c, 172, 204, { open: true });
  s += platformFloor(c, 204, mix(P.concrete, P.sand, 0.25)) + ground(c, 230, 294);
  // canopy: deck, the saw-tooth valance, lamps underneath
  s += rect(-2, -2, 404, 28, mix(ccol, P.dark, 0.3), { sw: 1.4 }) + shade(-2, -2, 404, 28, 'vlines', 0.4);
  let d = 'M-2 26';
  for (let x = -2; x < 404; x += 12) d += 'l6 8l6 -8';
  s += path(d + 'Z', ccol, { sw: 1.2 });
  for (const x of [100, 200, 300]) {
    const t = rect(x - 22, 36, 44, 5, '#fffbe6', { rx: 2.5, sw: 1 }) + line(x - 16, 26, x - 16, 36, { sw: 1 }) + line(x + 16, 26, x + 16, 36, { sw: 1 });
    if (after(c)) { s += line(x - 16, 26, x - 16, 36, { sw: 1 }) + line(x + 16, 26, x + 16, 36, { sw: 1 }); c.lit(rect(x - 22, 36, 44, 5, '#fffbe6', { rx: 2.5, sw: 1 })); pool(c, x, 262, 60, 10, P.glow, 0.14); pool(c, x, 44, 26, 8, P.glow, 0.2); } else s += t;
  }
  s += hangSign(130, 50, 140, id, r.pick(DIRS), 10);
  if (r.chance(0.6)) s += animal('pigeon', r.int(40, 360), 172, 0.9, null, r.chance(0.5));
  const hx = pose === 'lean' ? (f === 1 ? r.int(212, 240) : r.int(160, 188)) : r.int(170, 230);
  const [back, front] = riders(c, [0, 2, 4, 7][crowdOf(c)], 228, [100, 140, 260, 300, 330, 80], 1.5);
  s += back;
  if (pose === 'sit') s += bench(hx - 4, 272, 76, 1.65);
  else s += basket(r.pick([110, 290]), 236, 1.1);
  const carry = o.prop || (c.wx === 'rain' ? 'umbrella' : null);
  if (pose === 'lean') s += leanOut(c, hx, 224, 1.55, f);
  else s += party(c, hx, pose === 'sit' ? 272 : 264, 1.65, { pose, face: f, carry, arm: carry && pose !== 'walk' ? 'fwd' : pose === 'sit' ? 'lap' : undefined });
  // cast-iron columns with the station name in black enamel
  for (const x of [44, 356]) s += column(x, 30, 300, 22, ccol, { name, nameY: 96, dark: true }) + poly([[x - 18, 30], [x + 18, 30], [x + 11, 40], [x - 11, 40]], ccol, { sw: 1.2 });
  s += front;
  return s + precip(c);
}



// ---- turnstile -------------------------------------------------------------
// One stainless turnstile cabinet in profile, entry end at x (left), floor at y; riders pass left to right.
// o: { go: the reader shows GO, card: the slot arrow }
function cabinet(c, x, y, s, o = {}) {
  return scaled(x, y, s, () => {
    let t = rect(0, -44, 72, 44, P.steel, { rx: 3, sw: 1.4 }) + shade(1, -42, 70, 40, 'vlines', 0.35) + rect(0, -44, 72, 6, mix(P.steel, P.white, 0.45), { rx: 3, sw: 1.2 });
    t += rect(4, -12, 64, 8, mix(P.steel, P.dark, 0.35), { sw: 1 }) + line(22, -41, 52, -41, { sw: 1.4 }) + path('M44 -36h6l-2 -2M50 -36l-2 2', 'none', { sw: 0.8, op: 0.6 });
    // the tap reader on its neck at the entry end
    t += rect(5, -50, 5, 7, P.dark, { sw: 1 }) + poly([[0, -50], [16, -54], [17, -63], [1, -60]], '#1d1d1f', { sw: 1.2 }) + poly([[2.5, -52.5], [14, -55.5], [14.6, -61], [3.3, -58.5]], o.go ? '#46c46a' : mix(P.sky, P.white, 0.3), { sw: 0.6 });
    if (o.go) t += text(8.6, -55.2, 'GO', { size: 4.4, fill: P.white, font: HELV, weight: 700, rot: -14 });
    // rotor hub and three arms
    t += circle(52, -30, 6.5, mix(P.steel, P.white, 0.3), { sw: 1.2 });
    for (const a of [200, 320, 80]) { const rd = a * Math.PI / 180; t += capsule([[52, -30], [52 + Math.cos(rd) * 26, -30 + Math.sin(rd) * 12]], 3, mix(P.steel, P.white, 0.2)); }
    return t + circle(52, -30, 2.4, P.dark, { sw: 0.8 });
  });
}

function turnstile(c) {
  const { r, o } = c, id = lineOf(c), name = r.pick(STATIONS), trim = r.pick(TRIM);
  c.noTint = true;
  let s = tileWall(-5, -10, 410, 220, name, trim, [168], 40);
  s += tubes(c, -10, 16, [40, 200, 330]);
  s += hangSign(30, 28, 128, id, r.pick(DIRS), 18);
  // poster: how to tap
  s += rect(160, 92, 40, 52, P.white, { sw: 1.2 }) + rect(164, 96, 32, 14, P.blue, { sw: 0.8 }) + text(180, 106, 'TAP HERE', { size: 5.5, fill: P.white, font: HELV, weight: 700 }) + path('M172 124q8 -10 16 0M168 130q12 -16 24 0', 'none', { sw: 1.2 }) + rect(176, 126, 8, 13, P.dark, { sw: 0.8, rx: 1.5 });
  // floor
  s += rect(0, 200, 400, 100, mix(P.concrete, P.sand, 0.2), { sw: 0 }) + line(0, 200, 400, 200) + shade(0, 200, 400, 100, 'dots', 0.3);
  for (let i = 0; i < 10; i++) s += ellipse(r.range(0, 400), r.range(206, 296), 2, 1.1, P.dark, { sw: 0, op: 0.35 });
  // the booth: steel skirt, glass, speaker, the clerk inside
  const bx = 292, by = 214;
  s += rect(bx, by - 140, 120, 140, mix(P.steel, P.dark, 0.2), { sw: 1.4 }) + rect(bx, by - 140, 120, 14, P.dark, { sw: 1.2 }) + text(bx + 56, by - 129.5, 'STATION AGENT', { size: 7, fill: P.white, font: HELV, weight: 700 });
  const glass = rect(bx + 8, by - 120, 104, 62, mix(P.sky, P.cream, 0.45), { sw: 1.3 });
  s += glass + c.clip(rect(bx + 8, by - 120, 104, 62, '#fff', { sw: 0 }), person(c.extra(), { x: bx + 52, y: by - 18, s: 1.15, pose: 'sit', face: 0, arm: 'lap', arm2: 'fwd' }) + rect(bx + 8, by - 76, 104, 18, P.dark, { sw: 0, op: 0.4 }));
  s += line(bx + 60, by - 120, bx + 60, by - 58, { sw: 1.2 }) + circle(bx + 34, by - 66, 4, P.dark, { sw: 1 }) + shade(bx + 30, by - 70, 8, 8, 'cross', 0.8) + rect(bx + 6, by - 58, 108, 6, P.steel, { sw: 1.1 });
  s += rect(bx + 70, by - 112, 24, 12, P.white, { sw: 0.8 }) + text(bx + 82, by - 104, 'NO CASH', { size: 4.6, fill: P.red }) + shade(bx, by - 52, 120, 52, 'vlines', 0.4);
  // the row, far to near: emergency gate at the far end, cabinets stepping toward us
  const K = 4, base = k => 284 - k * 20, ex = k => 186 - k * 36, sc = k => 1.62 * (1 - k * 0.07);
  const gk = K, gx = ex(gk) + 10, gy = base(gk), gs = sc(gk);
  s += scaled(gx, gy, gs, () => {
    let t = capsule([[0, 0], [0, -96]], 3, P.steel) + capsule([[62, 0], [62, -96]], 3, P.steel) + rect(4, -86, 54, 80, 'none', { sw: 2.2, stroke: P.steel });
    for (let bxx = 10; bxx < 58; bxx += 8) t += line(bxx, -86, bxx, -6, { sw: 1.4 });
    t += rect(6, -50, 50, 5, P.red, { sw: 1 }) + rect(8, -84, 46, 26, P.white, { sw: 1 }) + text(31, -76, 'EMERGENCY', { size: 6, fill: P.red, font: HELV, weight: 700 }) + text(31, -69, 'EXIT ONLY', { size: 5.2, fill: P.red, font: HELV }) + text(31, -62, 'ALARM WILL SOUND', { size: 4.2, font: HELV });
    return t;
  });
  const pose = o.pose === 'crouch' ? 'crouch' : o.pose === 'walk' ? 'walk' : 'stand';
  const tap = o.prop === 'metrocard' || o.prop === 'phone' ? o.prop : r.pick(['phone', 'metrocard', 'phone']);
  const crowd = crowdOf(c);
  const who = k => crowd >= 3 || (crowd >= 1 && (k === 1 || (crowd >= 2 && k === 3)));
  for (let k = K - 1; k >= 0; k--) {
    const y = base(k), x = ex(k), ss = sc(k);
    if (k === 0) {
      // the hero at the near reader, a queue behind
      const hx = x - 8 * 1.62, hy = y - 8;
      if (crowd >= 2) s += person(c.extra(), { x: hx - 58, y: hy + 4, s: 1.6, face: 1, carry: r.pick([tap, 'coffee', null]), arm: 'fwd' });
      s += party(c, hx, hy, 1.6, { pose, face: 1, arm: pose === 'crouch' ? 'low' : 'push', carry: pose === 'crouch' ? null : o.prop && o.prop !== tap ? o.prop : tap });
      if (o.prop && o.prop !== tap && pose !== 'crouch') s += prop(tap, hx + 25 * 1.6, hy - 56 * 1.6, 1.6);
    } else if (who(k)) {
      const out = r.chance(0.4);
      s += person(c.extra(), out ? { x: x + 66 * ss, y: y - 8, s: ss, face: -1, pose: 'walk', carry: bagOf(c) } : { x: x - 6 * ss, y: y - 8, s: ss, face: 1, arm: 'push', carry: r.pick(['phone', 'metrocard']) });
    }
    s += cabinet(c, x, y, ss, { go: k === 0 ? pose !== 'crouch' : r.chance(0.3) });
  }
  // someone already through, heading for the stairs
  if (crowd >= 1) s += person(c.extra(), { x: r.int(330, 370), y: 296, s: 1.75, face: r.pick([1, 2]), pose: 'walk', carry: bagOf(c) });
  return s;
}

// ---- bus -------------------------------------------------------------------
const ROUTES = ['B41', 'Bx12', 'Q44', 'M15', 'B46', 'Bx19', 'Q58', 'B6', 'S79', 'M14', 'B44', 'Bx41', 'Q23', 'B38'];
const BUSTO = ['FLATBUSH AV', 'FORDHAM PLZ', 'JAMAICA', 'SOUTH FERRY', 'KINGS PLZ', 'RIVERDALE', 'RIDGEWOOD', 'ST GEORGE', 'BAY RIDGE', 'CROWN HTS', 'FLUSHING', 'E HARLEM'];
const AMBER = '#ffb340';
// A city bus from the side, nose to the right, tyres on (x,y). 706 x 186 units at s = 1.
// o: { route, to, school, flip, on (lights), riders (0-1 share of windows with a head) }
function busSide(c, x, y, s, o = {}) {
  const school = o.school, body = school ? P.yellow : P.white, glass = c.dark ? mix(P.navy, P.slate, 0.3) : mix(GLASS, P.dark, 0.15);
  const label = school ? 'SCHOOL BUS' : `${o.route || 'B41'} ${o.to || 'LIMITED'}`, d = o.flip ? -1 : 1, words = [];
  // lettering is set after the body so a flipped bus still reads left to right
  const say = (lx, ly, str, opt) => { words.push(text(x + d * lx * s, y + ly * s, str, { ...opt, size: opt.size * s })); return ''; };
  const out = scaled(x, y, s, () => {
    let t = ellipse(0, 0, 340, 6, INK, { sw: 0, op: 0.2 });
    t += path('M-350 -18L-350 -170Q-350 -184 -336 -184L330 -184Q350 -184 352 -166L356 -30Q356 -18 344 -18Z', body);
    if (school) t += rect(-350, -84, 706, 7, INK, { sw: 0 }) + rect(-350, -62, 706, 4, INK, { sw: 0 }) + say(-40, -40, 'SCHOOL BUS', { size: 22, weight: 700, font: HELV }) + say(-40, -24, 'DISTRICT 15', { size: 9, font: HELV });
    else t += rect(-350, -74, 706, 16, P.blue, { sw: 1.2 }) + rect(-350, -56, 706, 5, P.sky, { sw: 0.8 }) + say(-150, -30, 'MTA  NEW YORK CITY TRANSIT', { size: 11, fill: P.blue, font: HELV, weight: 700 }) + say(-260, -30, String(c.r.int(4100, 8999)), { size: 10, font: HELV });
    for (let wx = -334; wx < 160; wx += 82) {
      t += rect(wx, -164, 74, 64, glass, { sw: 1.3, rx: 3 }) + line(wx, -146, wx + 74, -146, { sw: 0.8, op: 0.6 });
      if (c.r.chance(o.riders ?? 0.4)) { const L = c.extra(); t += c.clip(rect(wx, -164, 74, 64, '#fff', { sw: 0 }), person(L, { x: wx + c.r.int(20, 54), y: -44, s: 1, pose: 'sit', face: c.r.pick([1, -1, 0]) })); }
    }
    t += rect(176, -164, 66, 64, glass, { sw: 1.3, rx: 3 });
    // the front door, the wrap-around windshield, destination signs
    t += rect(250, -170, 74, 152, mix(body, P.dark, 0.08), { sw: 1.3 }) + rect(255, -162, 31, 132, glass, { sw: 1.1 }) + rect(289, -162, 31, 132, glass, { sw: 1.1 }) + line(287, -162, 287, -30, { sw: 2 });
    t += path('M328 -172L342 -172Q352 -172 352 -158L354 -98L328 -98Z', glass, { sw: 1.3 });
    const sign = rect(176, -182, 148, 15, '#151517', { sw: 1.1 }) + say(250, -170.5, label, { size: fit(label, 140, 10), fill: AMBER, font: HELV, weight: 700 });
    t += sign;
    if (!school) t += rect(-344, -178, 70, 12, '#151517', { sw: 1 }) + say(-309, -169, o.route || 'B41', { size: 8, fill: AMBER, font: HELV, weight: 700 });
    // wheels in their arches, the mirror, bike rack, lamps
    for (const wx of [-220, 186]) t += path(`M${wx - 38} -18A38 38 0 0 1 ${wx + 38} -18`, mix(body, INK, 0.6), { sw: 1 }) + circle(wx, -28, 28, '#2b2a28') + circle(wx, -28, 13, P.gray, { sw: 1 }) + circle(wx, -28, 4, P.dark, { sw: 0 });
    t += capsule([[352, -150], [376, -156]], 2.4, P.dark) + rect(372, -170, 7, 26, P.dark, { rx: 2, sw: 1 });
    t += capsule([[356, -36], [374, -36], [374, -60]], 2, P.steel) + capsule([[356, -46], [370, -46]], 2, P.steel);
    t += rect(346, -46, 8, 10, o.on ? P.glow : P.white, { rx: 2, sw: 1 }) + rect(-352, -50, 6, 14, P.red, { rx: 1.5, sw: 1 });
    return t;
  }, o.flip);
  if (o.on && after(c)) { c.lit(scaled(x, y, s, () => rect(176, -182, 148, 15, '#151517', { sw: 1.1 }), o.flip) + words[2]); pool(c, x + d * 400 * s, y - 2, 60 * s, 8 * s); }
  return out + words.join('');
}
// the blue bus-stop plate: a bus pictogram over the route numbers
const busPlate = (x, y, route) => rect(x - 15, y, 30, 40, P.blue, { rx: 2, sw: 1.3 }) + rect(x - 10, y + 5, 20, 12, P.white, { rx: 2.5, sw: 0 }) + rect(x - 8, y + 7, 7, 4.5, P.blue, { sw: 0 }) + rect(x + 1, y + 7, 7, 4.5, P.blue, { sw: 0 })
  + circle(x - 5, y + 17.5, 2, P.white, { sw: 0 }) + circle(x + 5, y + 17.5, 2, P.white, { sw: 0 }) + text(x, y + 30, route, { size: fit(route, 26, 9), fill: P.white, font: HELV, weight: 700 }) + text(x, y + 37, 'BUS STOP', { size: 4.2, fill: P.white, font: HELV });

function bus(c) {
  const kind = kindOf(c, ['stop', 'inside', 'driver']);
  return { stop: busStop, inside: busInside, driver: busDriver }[kind](c);
}

function busStop(c) {
  const { r, o } = c, route = o.sign || r.pick(ROUTES), school = /SCHOOL/i.test(route), to = r.pick(BUSTO);
  const left = r.chance(0.5), arriving = school || o.pose === 'walk' || o.pose === 'reach' || r.chance(0.45);
  const hasShelter = !school && r.chance(0.65), pose = o.pose || r.pick(['stand', 'stand', 'sit', 'lean']);
  const sx0 = left ? 170 : 46, sx1 = sx0 + 184, f = left ? -1 : 1, px = left ? sx0 - 22 : sx1 + 22, sitFace = r.chance(0.5) ? 0 : f;
  // waiting riders and the hero, drawn later; masks of them cut the shop-window glow
  const n = [0, 1, 3, 5][crowdOf(c)], spots = left ? [190, 330, 140, 370, 290] : [70, 210, 30, 260, 110];
  const waiting = Array.from({ length: n }, (_, i) => [c.extra(), { x: spots[i] + r.range(-6, 6), y: 250 + r.range(-2, 2), s: 1.5, face: r.pick([f, f, 0, -f]), arm: r.pick(['down', 'fwd', 'hip']), carry: bagOf(c) || r.pick(['phone', null]) }]);
  const carry = heroCarry(c);
  const hx = hasShelter ? (left ? r.int(214, 262) : r.int(136, 186)) : r.int(170, 230), hy = 258;
  const figs = mask => waiting.map(([L, opt]) => person(mask ? sil(L) : L, opt)).join('') + (pose === 'lean'
    ? party(c, hasShelter ? (left ? sx1 - 6 : sx0 + 6) : px + f * 8, hy, 1.6, { pose: 'lean', face: hasShelter ? (left ? -1 : 1) : f, carry, arm: carry ? 'fwd' : 'hip', mask })
    : party(c, hx, hy, 1.6, { pose, face: pose === 'sit' ? sitFace : f, carry, arm: pose === 'reach' ? 'up' : carry && pose !== 'walk' ? 'fwd' : pose === 'sit' ? 'lap' : undefined, mask }));
  let s = '';
  // buildings, shops, the sidewalk, a red bus lane
  for (let i = 0; i < 3; i++) s += wall(c, -30 + i * 150, -40, 150, 138, r.pick(BRICKS), { top: -34, wh: 42, vgap: 22, litBelow: 80 });
  s += rect(-32, 90, 464, 6, P.sand, { sw: 1.2 }) + shop(c, -30, 216, r.pick(SHOPS), { figs: c.dark ? figs(true) : '' }) + shop(c, 186, 220, r.pick(SHOPS), { door: true, figs: c.dark ? figs(true) : '' });
  s += pavement(c, 188, 258);
  s += rect(0, 264, 400, 36, mix(P.red, ROAD, 0.35), { sw: 0 }) + shade(0, 264, 400, 36, 'dots', 0.3) + text(left ? 300 : 100, 294, 'BUS ONLY', { size: 18, fill: P.white, op: 0.85, font: HELV, weight: 700 });
  // the stop: shelter (roof, back glass, ad panel, bench) and the pole with its plate and schedule
  let shel = '';
  if (hasShelter) {
    const ad = r.pick([P.sky, P.rose, P.mustard, P.sea, P.orange, P.sage]), adx = left ? sx1 - 54 : sx0 + 4;
    shel += rect(sx0, 98, sx1 - sx0, 136, mix(P.sky, P.white, 0.5), { sw: 1.2, op: 0.55 }) + line(sx0 + 20, 140, sx0 + 60, 108, { stroke: P.white, sw: 2, op: 0.6 }) + line(sx0 + 120, 200, sx0 + 150, 170, { stroke: P.white, sw: 1.4, op: 0.5 });
    const adp = rect(adx, 98, 50, 136, ad, { sw: 1.3 }) + rect(adx + 6, 106, 38, 54, mix(ad, P.white, 0.5), { sw: 0.9 }) + line(adx + 8, 176, adx + 42, 176, { sw: 3, op: 0.6 }) + line(adx + 8, 186, adx + 34, 186, { sw: 1.2, op: 0.5 });
    shel += adp + (c.dark ? rect(adx, 98, 50, 136, P.glow, { sw: 0, op: 0.35 }) : '');
    shel += rect(sx0 + (left ? 8 : 60), 204, 110, 5, P.steel, { sw: 1.1 }) + [sx0 + (left ? 16 : 68), sx0 + (left ? 110 : 162)].map(x => line(x, 209, x, 234, { sw: 1.6 })).join('');
    shel += rect(sx0 - 8, 80, sx1 - sx0 + 16, 12, mix(P.slate, P.dark, 0.3), { sw: 1.4 }) + text((sx0 + sx1) / 2, 89, 'BUS STOP', { size: 7, fill: P.white, font: HELV, weight: 700 });
    for (const x of [sx0, sx1]) shel += capsule([[x, 92], [x, 236]], 3, P.slate);
    if (after(c)) { c.lit(rect(sx0 + 30, 92, sx1 - sx0 - 60, 3, '#fffbe6', { sw: 0 })); pool(c, (sx0 + sx1) / 2, 240, 80, 10, P.glow, 0.15); }
  }
  shel += capsule([[px, 262], [px, 66]], 2.4, P.steel) + busPlate(px, 64, route);
  if (!school) shel += rect(px - 7, 132, 14, 52, P.slate, { sw: 1.2, rx: 1 }) + rect(px - 5, 136, 10, 30, P.white, { sw: 0.8 }) + [140, 145, 150, 155, 160].map(y => line(px - 3, y, px + 3, y, { sw: 0.7, op: 0.6 })).join('');
  s += shel;
  if (pose === 'sit' && !hasShelter) s += crateSeat(c, hx, hy, 1.6);
  s += figs(false);
  if (arriving) s += busSide(c, left ? 142 - 356 * 1.1 : 258 + 356 * 1.1, 310, 1.1, { flip: !left, route, to, school, on: true });
  else if (crowdOf(c) > 1) s += car(c, left ? 420 : -20, 302, 0.8, r.pick(CARS), { flip: !left, on: true });
  if (!hasShelter) s += lamp(c, left ? 360 : 40, 262, 200, left ? -1 : 1);
  return s + precip(c);
}

// a forward-facing bus seat, sitter's feet at (x,y), facing right
const busSeat = (x, y, s, col) => rect(x - 16 * s, y - 92 * s, 10 * s, 62 * s, col, { rx: 3, sw: 1.3 }) + capsule([[x - 14 * s, y - 94 * s], [x - 7 * s, y - 94 * s]], 2, P.steel)
  + rect(x - 18 * s, y - 36 * s, 34 * s, 7 * s, col, { rx: 2.5, sw: 1.3 }) + capsule([[x - 2 * s, y - 29 * s], [x - 2 * s, y - 4 * s], [x + 8 * s, y]], 2.2, P.dark);

function busInside(c) {
  const { r, o, hero } = c, route = o.sign || r.pick(ROUTES), seat = r.pick([P.blue, P.teal, mix(P.blue, P.navy, 0.3), P.orange]);
  c.noTint = true;
  const pose = o.pose === 'reach' || o.pose === 'stand' || o.pose === 'walk' ? (o.pose === 'walk' ? 'stand' : o.pose) : o.pose || r.pick(['sit', 'sit', 'reach']);
  const sitting = pose === 'sit' || pose === 'lean' || pose === 'lie';
  let s = rect(0, 0, 400, 300, '#d9d6cb', { sw: 0 });
  s += rect(0, 0, 400, 26, P.white, { sw: 0 }) + line(0, 26, 400, 26) + rect(24, 8, 352, 7, '#fffbe6', { rx: 3.5, sw: 1 });
  for (let i = 0; i < 4; i++) { const ax = 6 + i * 84, col = r.pick([P.sky, P.rose, P.sage, P.mustard, P.cream, P.sea]); s += rect(ax, 30, 78, 22, col, { sw: 1.2 }) + line(ax + 6, 38, ax + r.int(30, 66), 38, { sw: 2.4, op: 0.7 }) + line(ax + 6, 45, ax + r.int(20, 50), 45, { sw: 1, op: 0.5 }); }
  const req = pose === 'reach' || r.chance(0.4);
  s += rect(342, 30, 58, 22, '#151517', { sw: 1.2 }) + text(371, 39.5, 'STOP', { size: 7, fill: req ? '#ff5a44' : '#553330', font: HELV, weight: 700 }) + text(371, 48, 'REQUESTED', { size: 5.2, fill: req ? '#ff5a44' : '#553330', font: HELV, weight: 700 });
  // windows with the street going by, the yellow pull cord along their tops
  for (const wx of [-14, 92, 198, 304]) s += sky(c, wx, 66, 98, 86) + rect(wx, 66, 98, 86, 'none', { sw: 2.4, rx: 4 }) + rect(wx, 66, 98, 22, 'none', { sw: 1.4 });
  s += line(0, 61, 400, 61, { stroke: P.yellow, sw: 2 }) + line(0, 61, 400, 61, { sw: 0.6, op: 0.6 });
  for (let x = 30; x < 400; x += 70) s += circle(x, 59, 1.8, P.steel, { sw: 0.8 });
  // the wall under the windows, heater grille, floor with its yellow step edge
  s += rect(0, 152, 400, 110, mix(P.cream, P.gray, 0.45), { sw: 1.2 }) + rect(0, 236, 400, 26, P.steel, { sw: 1.2 }) + shade(0, 236, 400, 26, 'vlines', 0.6);
  s += rect(0, 262, 400, 38, '#4a4744', { sw: 1.2 }) + shade(0, 262, 400, 38, 'dots', 0.5) + rect(0, 262, 400, 4, P.yellow, { sw: 0.8 });
  s += rect(150, 160, 56, 26, P.white, { sw: 1 }) + text(178, 171, 'PRIORITY', { size: 5.5, font: HELV, weight: 700 }) + text(178, 179, 'SEATING', { size: 5.5, font: HELV, weight: 700 });
  s += rect(40, 164, 70, 16, '#151517', { sw: 1 }) + text(75, 175.5, `${route} ${r.pick(BUSTO)}`, { size: fit(`${route} ${r.pick(BUSTO)}`, 64, 7), fill: AMBER, font: HELV });
  // seats in a row facing the front (right); the hero in one when sitting
  const xs = [44, 120, 196, 272, 348], hs = 1.55, fy = 262;
  const heroSeat = sitting ? r.pick([2, 3]) : -1, taken = new Set([heroSeat]);
  const kids = c.comp.filter(k => k.look && k.kind !== 'baby'), infant = c.comp.find(k => k.kind === 'baby');
  if (sitting) kids.forEach((k, j) => { const i = heroSeat - 1 - j; if (i >= 0) taken.add(i); });
  const want = [1, 2, 3, 4][crowdOf(c)];
  for (let n = 0, guard = 0; n < want && guard < 30; guard++) { const i = r.int(0, 4); if (taken.has(i)) continue; taken.add(i); n++; }
  xs.forEach((x, i) => {
    s += busSeat(x, fy, hs, seat);
    if (i === heroSeat) {
      s += person(hero, { x, y: fy, s: hs, pose: 'sit', face: 1, arm: o.prop ? 'fwd' : 'lap', carry: o.prop });
      if (infant) s += baby(infant.look, x + 8, fy - 46 * hs, hs * 0.9);
    } else if (sitting && kids.some((k, j) => heroSeat - 1 - j === i)) s += person(kids[heroSeat - 1 - i].look, { x, y: fy, s: hs, pose: 'sit', face: 1, arm: 'lap' });
    else if (taken.has(i) && i !== -1) s += person(c.extra(), { x, y: fy, s: hs, pose: 'sit', face: 1, arm: r.pick(['lap', 'fwd', 'mouth']), carry: r.pick([null, 'phone', 'phone', 'groceries', 'coffee']) });
  });
  // yellow stanchions; standing riders hold them
  const poles = sitting ? [84, 312] : [84, 232, 312];
  for (const x of poles) s += capsule([[x, 26], [x, 300]], 4.4, P.yellow) + rect(x - 4, 120, 8, 22, '#d23a2a', { rx: 2, sw: 1 }) + text(x, 133, 'STOP', { size: 4.2, fill: P.white, font: HELV, rot: -90 });
  if (!sitting) {
    const hx = 232 - 14, hy = 296;
    kids.forEach((k, j) => { s += person(k.look, { x: hx - 40 - j * 34, y: hy, s: 1.8, face: 1, arm: 'up' }); });
    s += person(hero, { x: hx, y: hy, s: 1.8, face: 1, arm2: 'up', arm: o.prop ? 'fwd' : pose === 'reach' ? 'up' : 'down', carry: o.prop });
    if (infant) s += baby(infant.look, hx + 12, hy - 112, 1.7);
  }
  const standing = [0, 0, 1, 2][crowdOf(c)];
  for (let i = 0; i < standing; i++) s += person(c.extra(), { x: i ? r.int(340, 380) : r.int(20, 60), y: 300, s: 1.9, face: r.pick([2, 1, -1]), arm: 'up', carry: r.pick([null, 'tote', 'backpack']) });
  return s;
}

function busDriver(c) {
  const { r, o, hero } = c, route = o.sign || r.pick(ROUTES), to = r.pick(BUSTO);
  c.noTint = true;
  let s = rect(0, 0, 400, 300, '#cfcabd', { sw: 0 });
  // the windshield: the avenue ahead; the driver's side window behind
  s += sky(c, 236, 14, 170, 150);
  s += rect(236, 136, 170, 28, ROAD, { sw: 0 }) + line(320, 164, 330, 136, { stroke: P.white, sw: 2, dash: '8 8' });
  s += car(c, 300, 158, 0.3, r.pick(CARS), { on: true }) + (r.chance(0.5) ? car(c, 380, 150, 0.22, P.yellow, { taxi: true, on: true }) : '');
  s += precip(c, 236, 14, 170, 150);
  s += path('M236 14L400 14L400 164L236 164Z', 'none', { sw: 2.4 }) + line(250, 160, 300, 128, { sw: 2.2 }) + rect(236, 14, 170, 10, P.dark, { sw: 1.2, op: 0.85 });
  s += sky(c, -6, 40, 110, 104) + rect(-6, 40, 110, 104, 'none', { sw: 2.4, rx: 3 }) + line(-6, 92, 104, 92, { sw: 1.4 }) + capsule([[96, 64], [118, 60]], 2, P.dark) + rect(116, 46, 8, 26, P.dark, { rx: 2, sw: 1 });
  s += precip(c, -6, 40, 110, 104);
  // ceiling, sun visor, the route display
  s += rect(0, 0, 400, 14, P.white, { sw: 1.2 }) + poly([[226, 14], [330, 14], [326, 30], [232, 30]], P.dark, { sw: 1.2 }) + rect(140, 16, 80, 16, '#151517', { sw: 1 }) + text(180, 27.5, `${route} ${to}`, { size: fit(`${route} ${to}`, 74, 7.5), fill: AMBER, font: HELV });
  // the partition behind the driver
  s += rect(110, 30, 8, 230, P.steel, { sw: 1.2 }) + rect(118, 34, 30, 150, mix(P.sky, P.white, 0.5), { sw: 1.2, op: 0.5 }) + line(124, 60, 140, 40, { stroke: P.white, sw: 1.6, op: 0.7 });
  // dashboard with gauges and the kneel switch, floor
  s += rect(0, 262, 400, 38, '#4a4744', { sw: 1.2 }) + shade(0, 262, 400, 38, 'dots', 0.5);
  s += path('M224 164L404 164L404 236L250 236Q226 220 224 190Z', '#3a3d44', { sw: 1.4 });
  for (const [gx, gy] of [[262, 186], [292, 184]]) { s += circle(gx, gy, 10, '#151517', { sw: 1.2 }) + line(gx, gy, gx + 6, gy - 5, { stroke: AMBER, sw: 1.2 }); }
  s += rect(312, 178, 24, 12, '#151517', { sw: 1 }) + text(324, 187, 'KNEEL', { size: 4.6, fill: P.white, font: HELV }) + circle(344, 184, 4, P.red, { sw: 1 });
  // seat, steering column and the big flat wheel
  const hx = 168, hy = 268, hs = 1.6;
  s += rect(hx - 24, hy - 112, 14, 82, P.dark, { rx: 5, sw: 1.3 }) + rect(hx - 26, hy - 56, 46, 10, P.dark, { rx: 4, sw: 1.3 }) + capsule([[hx - 4, hy - 46], [hx - 4, hy]], 3, P.steel);
  s += capsule([[248, 236], [218, 186]], 6, P.dark);
  s += party({ ...c, comp: [] }, hx, hy, hs, { pose: 'sit', face: 1, arm: 'out', arm2: 'out' });
  s += g(ellipse(0, 0, 36, 7, 'none', { sw: 4.2 }) + ellipse(0, 0, 36, 7, 'none', { sw: 2.2, stroke: P.dark }) + line(-30, 0, 30, 0, { sw: 1.6 }), { tf: `translate(214 180) rotate(-62)` });
  // the fare box at the door, a rider tapping in
  s += rect(298, 196, 46, 104, P.steel, { sw: 1.4, rx: 2 }) + shade(298, 196, 46, 104, 'vlines', 0.4) + rect(304, 204, 34, 14, '#1d1d1f', { sw: 1 }) + text(321, 214, '$2.90', { size: 6.5, fill: '#46c46a', font: HELV });
  s += rect(310, 226, 22, 4, P.dark, { sw: 0.8 }) + rect(306, 240, 30, 16, P.gray, { sw: 1 }) + line(310, 248, 332, 248, { sw: 2 }) + poly([[300, 196], [342, 196], [338, 184], [304, 184]], '#1d1d1f', { sw: 1.2 }) + rect(308, 186, 26, 7, '#46c46a', { sw: 0.6 });
  if (crowdOf(c) >= 1) s += person(c.extra(), { x: 384, y: 298, s: 1.75, face: -1, arm: 'fwd', carry: r.pick(['metrocard', 'phone', 'coins']) });
  if (o.prop) s += prop(o.prop, 270, 236, 1.6);
  return s;
}

// ---- car -------------------------------------------------------------------
// The far side of the street from the roadway: houses or shops to y 188, sidewalk to `curb`.
// o: { figs: black masks of the people in front of shop windows, shops: true | false, low: ground-floor windows may light }
function farSide(c, curb, o = {}) {
  const r = c.r, figs = o.figs || '';
  let s = '';
  for (let i = 0; i < 3; i++) s += wall(c, -30 + i * 150, -40, 150, 138, r.pick(BRICKS), { top: -34, wh: 42, vgap: 22, litBelow: 80 });
  s += rect(-32, 90, 464, 6, P.sand, { sw: 1.2 });
  if (o.shops ?? r.chance(0.5)) s += shop(c, -30, 216, r.pick(SHOPS), { figs }) + shop(c, 186, 220, r.pick(SHOPS), { door: true, figs });
  else {
    // a row of house fronts: doors up two steps, areaway fences
    s += wall(c, -30, 96, 460, 92, mix(r.pick(BRICKS), P.sand, 0.2), { top: 108, wh: 46, ww: 26, litBelow: o.low === false ? 0 : 160, p: 0.5 });
    for (const dx of [60, 260]) s += rect(dx, 104, 34, 80, P.woodDark, { sw: 1.3 }) + rect(dx + 5, 110, 24, 30, c.dark ? mix(P.slate, P.glow, 0.4) : GLASS, { sw: 1 }) + rect(dx - 6, 184, 46, 4, P.concrete, { sw: 1 });
  }
  return s + pavement(c, 188, curb);
}
// alternate-side sign on its pole, feet at (x,y)
const aspPost = (c, x, y) => signpost(x, y, 150, [aspSign(c.r.pick(['TUES & FRI', 'MON & THURS', 'WED & SAT']), c.r.pick(['8:30-10AM', '11:30AM-1PM', '9-10:30AM'])), noStand]);
// the street sweeper, nose to the right, wheels on (x,y); about 300 x 176 at s = 1
function sweeper(c, x, y, s, flip = false) {
  const out = scaled(x, y, s, () => {
    const body = P.white, glass = c.dark ? mix(P.navy, P.slate, 0.3) : GLASS;
    let t = ellipse(0, 0, 150, 5, INK, { sw: 0, op: 0.2 });
    t += path('M-150 -24L-150 -150Q-150 -166 -134 -166L60 -166Q72 -166 72 -152L72 -24Z', body) + rect(-150, -70, 222, 12, P.green, { sw: 1.1 }) + text(-40, -88, 'SANITATION', { size: 13, fill: P.green, font: HELV, weight: 700 });
    t += rect(-120, -150, 40, 30, mix(P.steel, P.white, 0.3), { sw: 1 }) + shade(-120, -150, 40, 30, 'hlines', 0.7);
    t += path('M72 -24L72 -150Q72 -160 82 -160L120 -160Q132 -160 136 -146L150 -80L150 -24Z', body) + poly([[82, -148], [124, -148], [134, -100], [82, -100]], glass, { sw: 1.2 }) + rect(84, -96, 20, 3, P.dark, { sw: 0.6 });
    t += c.clip(poly([[82, -148], [124, -148], [134, -100], [82, -100]], '#fff', { sw: 0 }), person(c.extra(), { x: 106, y: -46, s: 1, pose: 'sit', face: 1, arm: 'out' }));
    t += rect(94, -170, 16, 10, P.orange, { rx: 3, sw: 1 });
    // gutter broom spinning at the front, the main broom underneath, water spray
    t += ellipse(150, -12, 22, 6, mix(P.wood, P.dark, 0.3), { sw: 1.1 });
    for (let a = 0; a < 8; a++) t += line(150, -12, 150 + Math.cos(a * 0.8) * 26, -12 + Math.sin(a * 0.8) * 7, { sw: 0.8, op: 0.7 });
    t += rect(-40, -26, 80, 18, P.dark, { rx: 8, sw: 1.1 }) + shade(-40, -26, 80, 18, 'vlines', 0.8);
    for (let i = 0; i < 9; i++) t += circle(140 + c.r.range(-10, 30), -4 - c.r.range(0, 14), 1.3, P.sky, { sw: 0, op: 0.9 });
    for (const wx of [-108, 110]) t += circle(wx, -20, 20, '#2b2a28') + circle(wx, -20, 9, P.gray, { sw: 1 });
    return t;
  }, flip);
  const d = flip ? -1 : 1, beacon = circle(x + d * 102 * s, y - 165 * s, 6 * s, '#ffb340', { sw: 1 });
  if (after(c)) { c.lit(beacon); pool(c, x + d * 102 * s, y - 165 * s, 30 * s, 20 * s, '#ffb340', 0.4); } else c.glow(circle(x + d * 102 * s, y - 165 * s, 12 * s, '#ffb340', { sw: 0, op: 0.35 }));
  return out;
}
// an orange ticket envelope tucked under the wiper of a car at (x,y,s)
const ticket = (x, y, s, flip) => rect(x + (flip ? -1 : 1) * 30 * s, y - 70 * s, 10 * s, 6 * s, P.orange, { sw: 0.9, tf: `rotate(${flip ? 20 : -20} ${x + (flip ? -1 : 1) * 35 * s} ${y - 67 * s})` });

function carScene(c) {
  const kind = kindOf(c, ['driving', 'parked', 'doublepark']);
  return { driving: carDriving, parked: carParked, doublepark: carDouble }[kind](c) + precip(c);
}
const riderLooks = c => c.comp.filter(k => k.look && k.kind !== 'baby').map(k => k.look).slice(0, 3);

function carDriving(c) {
  const { r, o, hero } = c, col = r.pick(CARS), n = crowdOf(c);
  let s = farSide(c, 214);
  // the far lane: traffic going the other way, a cab, a box truck
  const lane = [];
  for (let i = 0; i < [1, 2, 3, 4][n]; i++) lane.push(r.int(-20, 420));
  lane.sort((a, b) => a - b).forEach(x => { const taxi = r.chance(0.3); s += car(c, x, 246, 0.56, taxi ? P.yellow : r.pick(CARS), { taxi, flip: false, suv: r.chance(0.3) }); });
  s += line(0, 254, 400, 254, { stroke: P.yellow, sw: 2 }) + line(0, 257, 400, 257, { stroke: P.yellow, sw: 2 });
  for (let x = r.int(-30, 10); x < 400; x += 90) s += line(x, 296, x + 44, 296, { stroke: P.white, sw: 2.4 });
  // speed lines, the car ahead's bumper, the hero's car
  for (let i = 0; i < 5; i++) { const y = r.int(200, 286); s += line(r.int(-10, 20), y, r.int(30, 60), y, { sw: 1, op: 0.4 }); }
  if (n >= 1) s += car(c, 470, 296, 1.4, r.pick(CARS), { on: true });
  s += car(c, 196, 294, 1.42, col, { driver: hero, carry: o.prop && !PROPS[o.prop]?.ground ? o.prop : null, riders: riderLooks(c), on: true, suv: r.chance(0.25) });
  return s;
}

function carParked(c) {
  const { r, o, hero } = c, col = r.pick(CARS), pose = o.pose || r.pick(['sit', 'stand', 'sit']), snow = c.wx === 'snow';
  const inside = pose === 'sit' || pose === 'lie';
  const carry = o.prop || (pose === 'walk' || pose === 'reach' ? 'keys' : heroCarry(c)), eat = EATS.includes(carry);
  const opt = pose === 'lean' ? { x: 250, pose: 'lean', face: -1, arm: carry ? (eat ? 'mouth' : 'fwd') : 'hip' }
    : pose === 'bend' ? { x: 236, pose: 'bend', face: 1, arm: 'hang' }
    : pose === 'reach' ? { x: 262, pose: 'stand', face: -1, arm: 'out' }
    : pose === 'walk' ? { x: 290, pose: 'walk', face: -1 }
    : pose === 'crouch' ? { x: 150, pose: 'crouch', face: 1, arm: 'low' }
    : { x: 250, pose: 'stand', face: r.pick([-1, 0]), arm: carry ? (carry === 'towel' && snow ? 'out' : 'fwd') : 'hip' };
  const figs = mask => party(c, opt.x, 298, 1.6, { ...opt, carry, mask });
  let s = farSide(c, 250, inside ? {} : { figs: c.dark ? figs(true) : '', low: false });
  s += aspPost(c, 312, 248) + hydrant(r.pick([60, 120]), 249, 1.05, r.pick([P.red, P.mustard]));
  if (r.chance(0.5)) s += tree(c, r.pick([30, 370]), 248, 0.9, { h: 150 });
  // bumper to bumper along the curb
  const cs = inside ? 1.12 : 1.18, cy = inside ? 298 : 284;
  s += car(c, 200 - 270 * cs, cy - 2, cs, r.pick(CARS), { parked: true }) + car(c, 200 + 272 * cs, cy - 2, cs, r.pick(CARS), { parked: true, suv: r.chance(0.4) });
  const tk = r.chance(0.35);
  if (inside) {
    s += car(c, 200, cy, cs, col, { parked: true, driver: hero, carry: o.prop && !PROPS[o.prop]?.ground ? o.prop : null, riders: riderLooks(c), snow });
    if (tk) s += ticket(200 + 20 * cs, cy, cs);
    if (crowdOf(c) >= 1) s += person(c.extra(), { x: r.int(60, 110), y: 248, s: 1.25, pose: 'walk', face: 1, carry: bagOf(c) });
    return s;
  }
  s += car(c, 210, cy, cs, col, { parked: true, snow }) + (tk ? ticket(210 + 20 * cs, cy, cs) : '');
  const n = [0, 0, 1, 2][crowdOf(c)];
  for (let i = 0; i < n; i++) s += person(c.extra(), { x: [40, 360][i], y: 246, s: 1.2, pose: 'walk', face: i ? -1 : 1, carry: bagOf(c) });
  return s + figs(false);
}

function carDouble(c) {
  const { r, o, hero } = c, col = r.pick(CARS);
  let s = farSide(c, 236, { shops: false, low: false });
  s += aspPost(c, 300, 234) + hydrant(84, 236, 1, P.red);
  // the curb lane, empty and wet behind the sweeper
  s += rect(0, 242, 400, 22, mix(ROAD, P.slate, 0.25), { sw: 0 }) + ellipse(60, 254, 50, 4, '#8fa3ad', { sw: 0, op: 0.6 });
  s += sweeper(c, r.int(104, 132), 266, 0.66);
  // the double-parked row; the hero waits in one
  s += car(c, -70, 296, 0.95, r.pick(CARS), { driver: c.extra(), on: false }) + car(c, 470, 296, 0.95, r.pick(CARS), { driver: r.chance(0.5) ? c.extra() : null });
  const prop_ = o.prop && !PROPS[o.prop]?.ground ? o.prop : r.pick(['coffee', 'phone', 'newspaper', null]);
  s += car(c, 210, 298, 1.05, col, { driver: hero, carry: prop_, riders: riderLooks(c), snow: c.wx === 'snow' });
  if (crowdOf(c) >= 2) s += person(c.extra(), { x: 340, y: 232, s: 1.2, pose: 'walk', face: -1, carry: 'keys' });
  return s;
}

// ---- bike ------------------------------------------------------------------
const isCourier = c => c.o.prop === 'deliverybag' || c.o.staff || /vest|uniform/.test(c.o.wear || '');
// a rider on a bike, tyres on (x,y), facing f. o: { bag: delivery bag on the back, helmet, bike: bike() options, mask }
function rider(c, L, x, y, s, f = 1, o = {}) {
  const bs = s * ({ child: 0.62, teen: 0.9 }[L.age] || 1), L2 = o.mask ? sil(L) : L;
  let t = bike(c, x, y, bs, { flip: f < 0, ...o.bike });
  if (o.bag) t += prop('deliverybag', x - f * 15 * bs, y - 16 * bs - 40 * bs, bs * 1.05);
  t += person(L2, { x, y: y - 16 * bs, s, pose: 'sit', face: f, arm: 'fwd', arm2: 'fwd' });
  if (o.helmet) t += scaled(x + f * 0.5 * bs, y - 16 * bs - 74 * bs + 2 * bs, bs * 1.2, () => prop('helmet', 0, 0, 1), f < 0);
  return t;
}
// the green bike lane along the bottom of the panel, from y
function bikeLane(c, y) {
  let s = rect(0, y, 400, 300 - y, mix(P.green, ROAD, 0.35), { sw: 0 }) + shade(0, y, 400, 300 - y, 'dots', 0.3) + line(0, y, 400, y, { stroke: P.white, sw: 2.2, dash: '14 8' });
  const sx = c.r.pick([70, 330]), sy = y + (300 - y) * 0.62;
  s += g(circle(sx - 10, sy, 6, 'none', { stroke: P.white, sw: 1.8 }) + circle(sx + 10, sy, 6, 'none', { stroke: P.white, sw: 1.8 }) + path(`M${sx - 10} ${sy}L${sx - 2} ${sy - 9}L${sx + 8} ${sy - 9}L${sx + 10} ${sy}M${sx - 2} ${sy - 9}L${sx} ${sy}`, 'none', { stroke: P.white, sw: 1.6 }) + circle(sx - 1, sy - 15, 2.4, P.white, { sw: 0 }), { op: 0.85 });
  return s + ground(c, y + 6, 296);
}

function bikeScene(c) {
  const kind = kindOf(c, ['ride', 'dock', 'handoff']);
  return { ride: bkRide, dock: bkDock, handoff: bkHandoff }[kind](c) + precip(c);
}

function bkRide(c) {
  const { r, o, hero } = c, deliver = isCourier(c) || o.prop === 'takeout', f = r.pick([1, -1]);
  const bx = 200 + r.int(-24, 24), by = 292, bs = 1.5, col = deliver ? P.dark : r.pick([P.red, P.teal, P.mustard, P.navy, P.green, P.white]);
  const opt = { bag: deliver && o.prop !== 'takeout', helmet: o.prop === 'helmet' || (deliver ? r.chance(0.7) : r.chance(0.4)), bike: { col, motor: deliver, lightOn: true, bags: o.prop === 'takeout', mitts: c.wx === 'snow' || (deliver && c.wx === 'rain') } };
  const figs = mask => person(mask ? sil(hero) : hero, { x: bx, y: by - 16 * bs, s: bs, pose: 'sit', face: f, arm: 'fwd', arm2: 'fwd' });
  let s = farSide(c, 226, { figs: c.dark ? figs(true) : '' });
  s += lamp(c, f > 0 ? 40 : 360, 226, 180, f > 0 ? 1 : -1);
  // the travel lane: traffic, a cab; then the lane
  s += rect(0, 232, 400, 30, ROAD, { sw: 0 });
  const n = crowdOf(c);
  for (let i = 0; i < [0, 1, 2, 3][n]; i++) { const taxi = r.chance(0.3); s += car(c, r.pick([60, 200, 340]) + r.int(-30, 30), 262, 0.55, taxi ? P.yellow : r.pick(CARS), { taxi, flip: f < 0, on: true }); }
  s += bikeLane(c, 266);
  // companions ride behind; then the hero
  const kids = c.comp.filter(k => k.look && k.kind !== 'baby');
  kids.forEach((k, j) => { s += rider(c, k.look, bx - f * (120 + j * 100), by - 4, bs, f, { helmet: true, bike: { col: r.pick([P.red, P.teal, P.mustard, P.rose]) } }); });
  if (n >= 2) s += rider(c, c.extra(), bx + f * 150, by - 6, 1.4, f, { bike: { col: r.pick([P.navy, P.green, P.blue]), share: r.chance(0.5) } });
  s += rider(c, hero, bx, by, bs, f, opt);
  if (o.prop === 'phone') s += rect(bx + f * 22 * bs - 3, by - 76 * bs, 6, 10, P.dark, { rx: 1.2, sw: 0.9 }) + rect(bx + f * 22 * bs - 2, by - 75 * bs, 4, 7, c.dark ? P.glow : P.sky, { sw: 0 });
  return s;
}

function bkDock(c) {
  const { r, o, hero } = c, pose = o.pose || r.pick(['stand', 'walk', 'reach', 'sit']), dockCol = P.blue;
  let s = farSide(c, 228, { low: false, shops: false });
  s += rect(0, 234, 400, 66, ROAD, { sw: 0 }) + shade(0, 234, 400, 66, 'dots', 0.35) + ground(c, 240, 296);
  // the station: base plate, kiosk with map and screen, docked bikes nose-in to their posts
  s += rect(-4, 284, 330, 8, mix(P.steel, P.dark, 0.3), { sw: 1.2, rx: 2 });
  const kx = 330;
  s += rect(kx, 150, 46, 138, dockCol, { sw: 1.4, rx: 3 }) + rect(kx + 5, 158, 36, 52, P.white, { sw: 1 }) + path(`M${kx + 8} 170h12v10h10v14M${kx + 12} 162v40M${kx + 26} 166l8 30`, 'none', { sw: 0.9, op: 0.6 }) + circle(kx + 22, 186, 2, P.red, { sw: 0.6 });
  s += rect(kx + 9, 218, 28, 18, '#1d1d1f', { sw: 1 }) + rect(kx + 11, 220, 24, 14, c.dark ? P.glow : mix(P.sky, P.white, 0.4), { sw: 0 }) + rect(kx + 15, 242, 16, 6, P.dark, { sw: 0.8, rx: 1 }) + text(kx + 23, 268, 'BIKE', { size: 7, fill: P.white, font: HELV, weight: 700 }) + text(kx + 23, 277, 'SHARE', { size: 6, fill: P.white, font: HELV });
  if (c.dark) c.lit(rect(kx + 11, 220, 24, 14, P.glow, { sw: 0 }));
  const taking = pose === 'walk' || pose === 'sit';
  const slots = [-6, 56, 118, 180, 242];
  const empty = taking ? 3 : -1;
  slots.forEach((x, i) => {
    const post = rect(x + 34, 244, 9, 44, mix(P.steel, P.dark, 0.25), { sw: 1.2, rx: 2 }) + circle(x + 38.5, 252, 2, i === empty ? P.red : '#46c46a', { sw: 0.7 });
    if (i !== empty && !(pose === 'stand' && i === 3)) s += bike(c, x, 288, 1.05, { share: true, col: dockCol });
    s += post;
  });
  // the hero: unlocking at the dock, at the kiosk, walking a bike out, or already on one
  const hx = 214, hy = 296, hs = 1.6, carry = heroCarry(c);
  if (pose === 'sit') s += rider(c, hero, 150, hy, hs, 1, { helmet: o.prop === 'helmet', bike: { share: true, col: dockCol, lightOn: true } });
  else if (pose === 'walk') s += bike(c, 250, hy, 1.4, { share: true, col: dockCol, lightOn: true }) + party(c, 222, hy, hs, { pose: 'walk', face: 1, arm: 'fwd', arm2: 'fwd' });
  else if (pose === 'reach') s += party(c, 300, hy, hs, { pose: 'stand', face: 1, arm: 'out', carry: carry === 'umbrella' ? null : carry || 'phone' });
  else s += bike(c, 180, 288, 1.05, { share: true, col: dockCol }) + party(c, hx + 40, hy, hs, { pose: pose === 'bend' || pose === 'crouch' ? pose : 'stand', face: -1, arm: pose === 'bend' ? 'hang' : 'fwd', carry: carry || 'phone' });
  if (crowdOf(c) >= 2) s += person(c.extra(), { x: 40, y: 232, s: 1.15, pose: 'walk', face: 1, carry: bagOf(c) });
  return s;
}

function bkHandoff(c) {
  const { r, o, hero } = c, courierHero = isCourier(c) || (o.prop !== 'phone' && r.chance(0.5));
  const courier = courierHero ? hero : c.extra(), customer = courierHero ? c.extra() : hero;
  const col = r.pick(BRICKS), num = String(r.int(12, 980));
  const cx = 214, cy = 294, ux = 150, uy = 268, s0 = 1.6;
  const courierArm2 = r.pick(['down', 'low']);
  const courierFig = mask => person(mask ? sil(courier) : courier, { x: cx, y: cy, s: s0, face: -1, arm: 'fwd', arm2: courierArm2, carry: 'takeout' });
  const custFig = mask => courierHero ? person(mask ? sil(customer) : customer, { x: ux, y: uy, s: s0, face: 1, arm: 'fwd', arm2: r.pick(['down', 'hip']), carry: r.chance(0.3) ? 'phone' : null })
    : party(c, ux, uy, s0, { face: 1, arm: 'fwd', mask, carry: o.prop === 'phone' ? null : null });
  let s = wall(c, -10, -40, 420, 302, col, { top: -30, wh: 48, vgap: 34, ww: 30, litBelow: 60 });
  // the entrance: limestone surround, transom with the number, glass door open on a lit hall
  s += rect(80, 66, 136, 200, mix(P.sand, P.cream, 0.3), { sw: 1.4 }) + rect(80, 66, 136, 14, mix(P.sand, P.dark, 0.15), { sw: 1.2 });
  const hall = c.dark ? WARM : mix(P.cream, P.sand, 0.3);
  s += rect(96, 84, 104, 26, c.dark ? WARM : GLASS, { sw: 1.2 }) + text(148, 103, num, { size: 15, fill: c.dark ? INK : P.white, weight: 700 });
  s += rect(96, 114, 104, 150, hall, { sw: 1.4 }) + rect(150, 120, 46, 140, mix(hall, P.dark, 0.15), { sw: 0.8 }) + line(98, 260, 198, 260, { sw: 0.8, op: 0.5 });
  for (let i = 0; i < 4; i++) s += rect(160 + i * 9, 150, 7, 10, P.steel, { sw: 0.7 });
  s += poly([[96, 114], [70, 120], [70, 262], [96, 264]], mix(P.woodDark, P.dark, 0.2), { sw: 1.3 }) + rect(74, 130, 18, 80, c.dark ? mix(P.slate, P.glow, 0.4) : GLASS, { sw: 1 }) + shade(74, 130, 18, 80, 'cross', 0.5);
  if (c.dark) lightUp(c, rect(96, 114, 104, 150, P.glow, { sw: 0 }), custFig(true) + courierFig(true), 0.5);
  // buzzer panel, the takeout menus stuffed by the door, the light over it
  s += rect(222, 136, 20, 40, P.steel, { sw: 1.2, rx: 1 });
  for (let i = 0; i < 6; i++) s += rect(225, 140 + i * 5.5, 9, 3.5, P.white, { sw: 0.6 }) + circle(238, 141.7 + i * 5.5, 1.3, P.dark, { sw: 0 });
  s += rect(226, 174, 12, 5, P.dark, { sw: 0.7 }) + shade(226, 174, 12, 5, 'dots', 0.9);
  s += rect(84, 236, 10, 22, P.yellow, { sw: 0.8, tf: 'rotate(-8 89 247)' }) + rect(86, 240, 10, 20, P.white, { sw: 0.8, tf: 'rotate(6 91 250)' });
  const sconce = rect(144, 48, 8, 5, P.dark, { sw: 0.9 }) + rect(141, 53, 14, 12, '#fff3b8', { sw: 1, rx: 2 });
  if (after(c)) { c.lit(sconce); pool(c, 148, 260, 80, 18, P.glow, 0.25); } else s += sconce;
  // step, sidewalk, the street edge with the courier's e-bike
  s += rect(70, 264, 160, 6, mix(P.concrete, P.dark, 0.15), { sw: 1.2 }) + rect(0, 270, 400, 30, P.concrete, { sw: 0 }) + line(0, 270, 400, 270) + ground(c, 276, 296);
  for (let x = r.int(10, 40); x < 400; x += 90) s += line(x, 271, x - 8, 300, { sw: 0.8, op: 0.4 });
  s += trashcan(36, 272, 1.1, P.steel) + (r.chance(0.5) ? bags(c, 52, 274, 2, 1) : '');
  s += bike(c, 336, 298, 1.2, { col: P.dark, motor: true, rack: true, load: 'deliverybag', lightOn: true });
  // the handoff
  s += custFig(false);
  if (o.prop === 'deliverybag' || !courierHero || r.chance(0.5)) s += prop('deliverybag', cx + 15 * s0, cy - 40 * s0, s0 * 1.05);
  s += courierFig(false);
  if (courierHero || r.chance(0.6)) s += scaled(cx + 0.5 * s0, cy - 74 * s0 - 6, s0 * 1.2, () => prop('helmet', 0, 0, 1), true);
  return s;
}

export const scenes = { street, gate, stoop, platform, turnstile, bus, car: carScene, bike: bikeScene };
