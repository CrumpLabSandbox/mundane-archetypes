// sets/transit.js — getting around: subway cars and platforms (underground and elevated), the station
// mezzanine, bus interiors and bus shelters, ferry decks, the back seat of a cab, airport terminals, the big
// train hall, bike-share docks and parking garages, plus named NYC locations built from them.
// Contract: dev/STUDIO.md §5; conventions: js/sets/reference.js. Every base draws no cast and returns
// { back, front, slots, crowd }. Every opt a location passes has a default in its base (see def()).
// Helper ideas are copied from js/scenes/transit.js and subway.js (not imported).
import { INK, P, rect, circle, ellipse, path, poly, line, text, g, capsule, shade, mix, sky, precip, pool, scaled } from '../ink.js';
import { prop, PROPS } from '../props.js';
import { animal } from '../figure.js';

// ---- shared bits ------------------------------------------------------------
const rep = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
const has = n => !!(n && PROPS[n]);
const pr = (n, x, y, s) => (has(n) ? prop(n, x, y, s) : '');
// location opts over base defaults; a default may be a function of the seeded random
function def(c, d) {
  const o = { ...(c.opts || {}) };
  for (const k of Object.keys(d)) if (o[k] == null) o[k] = typeof d[k] === 'function' ? d[k](c.r) : d[k];
  return o;
}
const ambient = c => c.o?.ambient !== false;
const after = c => c.dark || c.dim;
const fit = (str, w, max = 14) => +Math.max(4.5, Math.min(max, w / (String(str).length * 0.56))).toFixed(1);
const HELV = 'Helvetica,Arial,sans-serif';
const ROAD = '#6d6964', GLASS = mix(P.sky, P.slate, 0.4), WARM = '#f3e3a4', AMBER = '#ffb340', LED = '#ff5a44';
const pick = (c, v, list) => (v == null ? c.r.pick(list) : v);

// subway line colours and the round bullet (letters and numbers only; no logos)
const LINES = {
  1: '#d82233', 2: '#d82233', 3: '#d82233', 4: '#009952', 5: '#009952', 6: '#009952', 7: '#9a38a1',
  A: '#0062cf', C: '#0062cf', E: '#0062cf', B: '#eb6800', D: '#eb6800', F: '#eb6800', M: '#eb6800',
  G: '#799534', J: '#8e5c33', Z: '#8e5c33', L: '#7c858c', S: '#7c858c', N: '#f6bc26', Q: '#f6bc26', R: '#f6bc26', W: '#f6bc26',
  SIR: '#2d6db5',
};
const ANYLINE = ['R', 'Q', 'B', 'D', 'N', 'F', 'G', 'A', 'C', '2', '3', '4', '5', 'L', 'J', 'M', '7', '1'];
function bullet(x, y, rr, id) {
  id = String(id);
  const col = LINES[id] || P.slate, dark = ['N', 'Q', 'R', 'W'].includes(id), long = id.length > 1;
  return circle(x, y, rr, col, { sw: 1.2 }) + text(x, y + rr * (long ? 0.3 : 0.38), id, { size: rr * (long ? 0.8 : 1.25), fill: dark ? INK : '#fff', font: HELV, weight: 700 });
}
const bullets = (x, y, rr, ids) => [].concat(ids).map((id, i) => bullet(x + i * (rr * 2 + 2), y, rr, id)).join('');

const STATIONS = ['GRAND ST', 'CHURCH AV', '116 ST', 'FORDHAM RD', 'JUNCTION BLVD', 'MYRTLE AV', '7 AV', 'BERGEN ST', '145 ST', 'PARSONS BLVD', 'KINGS HWY', 'DELANCEY ST'];
const STREETS = ['3 AV', 'BROADWAY', 'FLATBUSH AV', 'JEROME AV', 'STEINWAY ST', 'NOSTRAND AV', 'E 116 ST', 'W 181 ST', 'MAIN ST', 'ROOSEVELT AV', '5 AV', 'GRAND CONCOURSE'];
const DIRS = ['Uptown & The Bronx', 'Downtown & Brooklyn', 'Manhattan', 'Queens-bound', 'Coney Island', 'Jamaica Center', 'Forest Hills', 'Far Rockaway', 'Bronx-bound', 'Brooklyn-bound'];
const TRIMS = { green: P.green, red: P.red, blue: P.blue, mustard: P.mustard, teal: P.teal, plum: P.plum, brick: P.brick, navy: P.navy, olive: P.olive };
const COLS = { navy: P.navy, teal: P.teal, green: mix(P.green, P.dark, 0.25), blue: mix(P.blue, P.navy, 0.4), dark: P.dark, red: mix(P.red, P.dark, 0.3), cream: mix(P.cream, P.gray, 0.3) };
const colOf = (map, k) => map[k] || (typeof k === 'string' && k[0] === '#' ? k : Object.values(map)[0]);
const ADS = ['INJURED? CALL NOW', 'GED CLASSES', 'COURTESY COUNTS', 'NIGHT SCHOOL', 'MATTRESS SALE', 'SKIN CLINIC', 'LEARN TO CODE', 'COMMUNITY COLLEGE', 'IF YOU SEE SOMETHING', 'FLU SHOTS HERE', 'ESL CLASSES', 'LAW OFFICES'];

// an advertising card with a headline and two lines of copy
function adCard(c, x, y, w, h, col, head) {
  return rect(x, y, w, h, col, { sw: 1.2 }) + text(x + 5, y + h * 0.42, head, { size: fit(head, w - 10, 7), anchor: 'start', font: HELV, weight: 700 })
    + line(x + 5, y + h * 0.66, x + c.r.int(w * 0.4, w - 8), y + h * 0.66, { sw: 1, op: 0.5 }) + line(x + 5, y + h * 0.82, x + c.r.int(w * 0.3, w * 0.7), y + h * 0.82, { sw: 1, op: 0.5 });
}
// the line map strip: a coloured line with station dots and a few names
function stripMap(c, x, y, w, h, id) {
  const col = LINES[id] || P.slate;
  let s = rect(x, y, w, h, P.white, { sw: 1.2 }) + bullet(x + 9, y + 9, 5.5, id) + line(x + 18, y + h * 0.62, x + w - 6, y + h * 0.62, { stroke: col, sw: 3 });
  for (let i = 0; i < 7; i++) { const dx = x + 22 + i * (w - 30) / 6; s += circle(dx, y + h * 0.62, 1.8, P.white, { sw: 0.8 }) + line(dx, y + h * 0.62 - 4, dx + 4, y + h * 0.62 - 9, { sw: 0.6, op: 0.6 }); }
  return s;
}

// black hanging sign with bullets and a direction, hung on two rods
function hangSign(x, y, w, ids, dir, rod = 30) {
  ids = [].concat(ids);
  const bw = ids.length * 16;
  let s = line(x + 14, y - rod, x + 14, y, { sw: 1.2 }) + line(x + w - 14, y - rod, x + w - 14, y, { sw: 1.2 });
  s += rect(x, y, w, 22, '#1d1d1f', { sw: 1.3, rx: 1.5 }) + line(x + 2, y + 4, x + w - 2, y + 4, { stroke: P.white, sw: 0.8 });
  return s + bullets(x + 13, y + 13.5, 7, ids) + text(x + 8 + bw, y + 17, dir, { size: fit(dir, w - bw - 12, 9), fill: P.white, anchor: 'start', font: HELV });
}
// the countdown clock: bullet, terminal, minutes in amber
function countdown(c, x, y, id, to, mins) {
  const m = mins ?? c.r.int(1, 14);
  let s = line(x + 10, y - 14, x + 10, y, { sw: 1.2 }) + line(x + 74, y - 14, x + 74, y, { sw: 1.2 }) + rect(x, y, 84, 22, '#151517', { sw: 1.3, rx: 1.5 });
  return s + bullet(x + 9, y + 11, 5, id) + text(x + 17, y + 14, to, { size: fit(to, 40, 6.5), fill: AMBER, anchor: 'start', font: HELV }) + text(x + 80, y + 14, m === 0 ? 'now' : m + ' min', { size: 6.5, fill: AMBER, anchor: 'end', font: HELV });
}
// a station name plate: 'tablet' (white panel in a coloured tile frame) or 'mosaic' (an older cartouche with a border)
function namePlate(x, y, w, name, col, style = 'tablet') {
  if (style === 'mosaic') {
    let s = rect(x - 6, y - 5, w + 12, 42, mix(col, P.dark, 0.2), { sw: 1.3 }) + shade(x - 6, y - 5, w + 12, 42, 'checker', 0.6);
    s += rect(x, y + 1, w, 30, mix(P.cream, P.sand, 0.4), { sw: 1.1 }) + shade(x, y + 1, w, 30, 'smalltile', 0.4) + rect(x + 3, y + 4, w - 6, 24, 'none', { sw: 0.8, stroke: col });
    s += text(x + w / 2, y + 22, name, { size: fit(name, w - 14, 13), weight: 700, font: 'Georgia,serif', fill: mix(col, INK, 0.4), ls: 0.6 });
    return s;
  }
  let s = rect(x, y, w, 32, col, { sw: 1.3 }) + shade(x, y, w, 32, 'smalltile', 0.6) + rect(x + 6, y + 6, w - 12, 20, P.white, { sw: 1 });
  return s + text(x + w / 2, y + 21, name, { size: fit(name, w - 20, 14), weight: 700, font: HELV });
}
// tiled wall with a trim band and name plates at xs (top at ty)
function tileWall(x, y, w, h, name, col, xs, ty, style) {
  let s = rect(x, y, w, h, mix(P.cream, P.white, 0.35), { sw: 0 }) + shade(x, y, w, h, 'tile', 0.55);
  s += rect(x, y + 10, w, 7, col, { sw: 1 }) + shade(x, y + 10, w, 7, 'smalltile', 0.8) + rect(x, y + h - 22, w, 22, mix(col, P.cream, 0.45), { sw: 1 }) + shade(x, y + h - 22, w, 22, 'smalltile', 0.6);
  for (const tx of xs) s += namePlate(tx, ty, 120, name, col, style);
  return s;
}
// the track pit seen from the platform: ballast, ties, rails, third rail under its board
function trackbed(c, y0, y1, o = {}) {
  const r = c.r, h = y1 - y0;
  let s = rect(0, y0, 400, h, o.open ? mix(c.T.sky[1], P.gray, 0.5) : '#3a3633', { sw: 0 }) + (o.open ? '' : shade(0, y0, 400, h, 'dots', 0.6));
  if (o.open) s += rect(0, y0 + h * 0.3, 400, h * 0.25, mix(ROAD, P.dark, 0.2), { sw: 0 });
  for (let x = -4; x < 404; x += 12) s += rect(x, y0 + h * 0.3, 6.5, h * 0.62, o.open ? P.woodDark : '#5a4a3e', { sw: 0.8 });
  for (const k of [0.45, 0.8]) s += rect(-2, y0 + h * k - 2, 404, 4, P.steel, { sw: 1 });
  s += rect(-2, y0 + 5, 404, 4, mix(P.steel, P.dark, 0.3), { sw: 0.9 }) + rect(-2, y0 + 1, 404, 3.5, o.open ? P.wood : P.mustard, { sw: 0.9 });
  if (!o.open && ambient(c) && r.chance(0.5)) s += animal('rat', r.int(40, 360), y0 + h * 0.72, 1.2, null, r.chance(0.5));
  if (!o.open && r.chance(0.6)) s += rect(r.int(20, 360), y0 + h * 0.62, 8, 5, r.pick([P.white, P.red, P.mustard]), { sw: 0.8, tf: `rotate(${r.int(-30, 30)} 200 ${y0 + h * 0.6})` });
  return s;
}
// the platform from its edge (at y) to the bottom: white edge, yellow tactile strip, gum spots
function platformFloor(c, y, col = mix(P.concrete, P.gray, 0.4)) {
  const r = c.r;
  let s = rect(0, y, 400, 300 - y, col, { sw: 0 }) + line(0, y, 400, y);
  s += rect(-2, y, 404, 5, P.white, { sw: 1.2 }) + rect(-2, y + 5, 404, 13, P.yellow, { sw: 1.2 }) + shade(-2, y + 5, 404, 13, 'dots', 0.9);
  s += line(0, y + 26, 400, y + 26, { sw: 0.8, op: 0.25 });
  for (let i = 0; i < 16; i++) s += ellipse(r.range(0, 400), r.range(y + 24, 296), r.range(1.4, 2.4), 1.1, P.dark, { sw: 0, op: 0.4 });
  return s;
}
// painted I-beam column with rivets; o.name puts an enamel name plate on it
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
function tubes(y, h, xs) {
  let s = rect(0, 0, 400, y + h, '#45423e', { sw: 0 }) + shade(0, 0, 400, y + h, 'hlines', 0.4) + line(0, y + h, 400, y + h, { sw: 1.4 });
  for (const x of xs) s += rect(x, y + h - 6, 64, 6, '#fffbe6', { rx: 3, sw: 1.1 });
  return s;
}
// a slatted bench; seat top at y - 32*s for a sitter with feet at y
const bench = (x, y, w, s = 1.6, col = P.wood) => rect(x - w / 2, y - 33 * s, w, 5 * s, col, { sw: 1.3, rx: 1 }) + rect(x - w / 2, y - 52 * s, w, 5 * s, col, { sw: 1.3, rx: 1 })
  + [-w / 2 + 8, w / 2 - 8].map(d => capsule([[x + d, y - 54 * s], [x + d, y]], 2.4, P.dark)).join('') + line(x - w / 2 + 6, y, x + w / 2 - 6, y, { sw: 1, op: 0.4 });
const trashcan = (x, y, s = 1, col = P.steel) => scaled(x, y, s, () => poly([[-9, 0], [9, 0], [10.5, -26], [-10.5, -26]], col) + shade(-10, -25, 20, 25, 'vlines', 0.7)
  + rect(-12, -29, 24, 4, mix(col, P.dark, 0.2), { rx: 1.5 }) + rect(-3, -31.5, 6, 3, P.dark, { rx: 1, sw: 0.9 }));
const basket = (x, y, s = 1) => scaled(x, y, s, () => poly([[-9, 0], [9, 0], [11, -26], [-11, -26]], mix(P.green, P.dark, 0.25)) + shade(-11, -26, 22, 26, 'cross', 0.8)
  + rect(-12, -29, 24, 4, mix(P.green, P.dark, 0.35), { rx: 2 }));

// weather lying on the ground between ya and yb
function ground(c, ya, yb) {
  const r = c.r;
  let s = '';
  if (c.wx === 'rain') for (let i = 0; i < 4; i++) s += ellipse(r.range(20, 380), r.range(ya, yb), r.range(12, 26), r.range(2, 4), '#8fa3ad', { sw: 0.8, op: 0.75 });
  if (c.wx === 'snow') for (let i = 0; i < 5; i++) s += ellipse(r.range(10, 390), r.range(ya, yb), r.range(14, 34), r.range(2.5, 5), P.white, { sw: 0, op: 0.9 });
  return s;
}
// a street lamp, base at (x,y), arm pointing dir; lit after dark
function lamp(c, x, y, h = 196, dir = 1) {
  const hx = x + dir * 30, hy = y - h - 12, on = after(c);
  let s = rect(x - 4.5, y - 16, 9, 16, P.slate, { rx: 1.5 }) + capsule([[x, y - 14], [x, y - h]], 3, P.slate)
    + path(`M${x} ${y - h}Q${x} ${y - h - 14} ${x + dir * 24} ${y - h - 12}`, 'none', { sw: 2.6 }) + ellipse(hx, hy, 10, 3.6, on ? P.glow : P.gray);
  if (on) { c.lit(ellipse(hx, hy + 1.2, 8, 2.4, '#fff8d2', { sw: 1 })); pool(c, hx, y + 2, 70, 14); pool(c, hx, hy + 14, 26, 16, P.glow, 0.25); }
  return s;
}
// one window of a building facade; lit after dark at random
function sash(c, x, y, w, h, o = {}) {
  const r = c.r, on = c.dark && r.chance(o.p ?? 0.45), trim = o.trim || P.cream;
  let s = rect(x - 2, y - 4, w + 4, 4, trim, { sw: 1 }) + rect(x, y, w, h, on ? WARM : mix(P.navy, P.slate, c.dark ? 0.2 : 0.55), { sw: 1.2 });
  if (!on && r.chance(0.35)) s += rect(x, y, w, h * r.range(0.3, 0.55), r.pick([P.cream, P.white, P.rose]), { sw: 0.9 });
  s += line(x, y + h / 2, x + w, y + h / 2, { sw: 1 }) + rect(x - 3, y + h, w + 6, 3, trim, { sw: 1 });
  if (on && y + h < (o.litBelow ?? 1e9)) c.hole(rect(x, y, w, h, '#000', { sw: 0 }));
  return s;
}
// a building face from y down to yb with rows of windows
function facade(c, x, y, w, yb, col, o = {}) {
  let s = rect(x, y, w, yb - y, col, { sw: 1.4 }) + shade(x, y, w, yb - y, o.pat || 'brick', o.op ?? 0.5);
  if (o.cornice !== false) s += rect(x - 2, y, w + 4, 6, mix(col, INK, 0.3), { sw: 1.2 });
  const ww = o.ww || 20, wh = o.wh || 28, n = Math.max(1, Math.floor(w / (ww * 2))), gap = (w - n * ww) / (n + 1);
  for (let wy = y + (o.top ?? 14); wy + wh < yb - 6; wy += wh + (o.vgap || 18)) for (let i = 0; i < n; i++) s += sash(c, x + gap + i * (ww + gap), wy, ww, wh, o);
  return s;
}
const AWNS = [[P.red, P.white], [P.green, P.cream], [P.navy, P.white], [P.mustard, P.dark], [P.plum, P.cream], [P.teal, P.white], [P.blue, P.white]];
// a ground-floor shop from x to x+w, sign at top..top+18, window and door down to base
function shopfront(c, x, w, top, base, name, k) {
  const r = c.r, [awn, ink] = AWNS[k ?? r.int(0, AWNS.length - 1)];
  let s = rect(x, top, w, base - top, mix(P.sand, P.brick, r.range(0, 0.5)), { sw: 1.3 }) + rect(x + 4, top + 4, w - 8, 18, awn, { sw: 1.2 }) + text(x + w / 2, top + 17, name, { size: fit(name, w - 14, 10), fill: ink, ls: 0.5 });
  const wy = top + 28, wh = base - wy - 4, ww = w * 0.6;
  s += rect(x + 6, wy, ww, wh, c.dark ? WARM : mix(GLASS, P.white, 0.25), { sw: 1.3 });
  if (c.dark) pool(c, x + 6 + ww / 2, wy + wh / 2, ww * 0.5, wh * 0.5, P.glow, 0.1);
  for (let i = 0; i < 2; i++) s += rect(x + 10, wy + 8 + i * wh * 0.4, ww - 8, 3, P.wood, { sw: 0.7 }) + rep(Math.floor((ww - 10) / 8), k2 => rect(x + 11 + k2 * 8, wy + 2 + i * wh * 0.4, 6, 6, r.pick([P.red, P.yellow, P.blue, P.green, P.orange, P.white]), { sw: 0.5 }));
  const dx = x + 12 + ww, dw = x + w - dx - 6;
  s += rect(dx, wy - 2, dw, base - wy + 2, mix(awn, INK, 0.35), { sw: 1.3 }) + rect(dx + 3, wy + 3, dw - 6, (base - wy) * 0.5, c.dark ? WARM : GLASS, { sw: 0.9 });
  return s + rect(x + 4, top - 1, w - 8, 4, P.steel, { sw: 0.8 });
}

// ---- distant views (harbour, skylines, bridges) ---------------------------------------------
// a row of towers between x0 and x1 standing on y; hmax their tallest. o.spire adds a needle to the tallest.
function towers(c, x0, x1, y, hmax, o = {}) {
  const r = c.r, base = o.col || mix(c.T.sky[1], P.slate, c.dark ? 0.75 : 0.5);
  let s = '', x = x0, top = null;
  while (x < x1) {
    const w = r.range(o.minW || 8, o.maxW || 20), h = r.range(hmax * (o.low ?? 0.25), hmax), col = mix(base, r.pick([P.slate, P.sand, P.navy, P.steel]), 0.2);
    s += rect(x, y - h, w, h, col, { sw: 0.9 });
    if (r.chance(0.3)) s += rect(x + w * 0.25, y - h - h * 0.08, w * 0.5, h * 0.08, col, { sw: 0.8 });
    if (c.dark) for (let k = 0; k < h / 9; k++) if (r.chance(0.35)) { const lx = x + r.range(2, w - 3), ly = y - h + 4 + k * 8; s += rect(lx, ly, 1.6, 2.4, P.glow, { sw: 0 }); }
    if (!top || h > top.h) top = { x: x + w / 2, h, y: y - h };
    x += w + r.range(-1, 2);
  }
  if (o.spire && top) s += rect(top.x - 3, top.y - 10, 6, 10, mix(base, P.slate, 0.3), { sw: 0.8 }) + line(top.x, top.y - 10, top.x, top.y - 30, { sw: 1.2 });
  return s;
}
// a suspension bridge across the view: two towers and the cable swags; deck at y
function suspension(x0, x1, y, h, col = P.slate) {
  const t1 = x0 + (x1 - x0) * 0.22, t2 = x0 + (x1 - x0) * 0.78;
  let s = rect(x0, y - 3, x1 - x0, 5, col, { sw: 1 });
  for (const t of [t1, t2]) s += rect(t - 4, y - h, 8, h + 2, col, { sw: 1 }) + rect(t - 5, y - h * 0.7, 10, 3, col, { sw: 0.6 });
  s += path(`M${x0} ${y - h * 0.4}Q${(x0 + t1) / 2} ${y - h * 0.3} ${t1} ${y - h}Q${(t1 + t2) / 2} ${y - 4} ${t2} ${y - h}Q${(t2 + x1) / 2} ${y - h * 0.3} ${x1} ${y - h * 0.4}`, 'none', { sw: 1.3, stroke: col });
  for (let k = 1; k < 10; k++) { const x = t1 + (t2 - t1) * k / 10, cy = y - h + (h - 4) * (1 - Math.pow((x - (t1 + t2) / 2) / ((t2 - t1) / 2), 2)); s += line(x, cy, x, y - 2, { sw: 0.5, op: 0.6, stroke: col }); }
  return s;
}
// the statue in the harbour, a small green silhouette on its pedestal, base at (x,y)
function statue(x, y, s = 1, col = mix(P.sea, P.slate, 0.35)) {
  return scaled(x, y, s, () => rect(-7, -14, 14, 14, mix(P.sand, P.slate, 0.4), { sw: 0.8 }) + rect(-5, -20, 10, 6, mix(P.sand, P.slate, 0.3), { sw: 0.7 })
    + path('M-3 -20L-4 -34Q-4 -38 -1 -40L1 -40Q4 -38 3 -34L3 -20Z', col, { sw: 0.7 }) + circle(0, -42, 2, col, { sw: 0.6 }) + line(2, -38, 5, -50, { sw: 1.6, stroke: col }) + circle(5, -51, 1.4, mix(P.mustard, col, 0.3), { sw: 0.5 }));
}
// a low far shore with trees, houses and the odd crane
function farShore(c, x0, x1, y, o = {}) {
  const r = c.r, col = mix(c.T.sky[1], P.green, c.dark ? 0.35 : 0.3);
  let d = `M${x0} ${y}`;
  for (let x = x0; x <= x1; x += 18) d += `L${x} ${y - r.range(2, o.hill || 7)}`;
  let s = path(d + `L${x1} ${y}Z`, col, { sw: 0.9 });
  for (let i = 0; i < (o.houses ?? 5); i++) { const hx = r.range(x0, x1); s += rect(hx, y - 6, 5, 4, mix(col, P.cream, 0.4), { sw: 0.5 }); if (c.dark) s += rect(hx + 1.5, y - 5, 1.6, 1.6, P.glow, { sw: 0 }); }
  if (o.cranes) for (const cx of o.cranes) s += line(cx, y, cx, y - 22, { sw: 1.2 }) + line(cx - 4, y - 20, cx + 16, y - 20, { sw: 1.2 }) + line(cx + 12, y - 20, cx + 12, y - 12, { sw: 0.6 });
  return s;
}
// open water between y0 and y1, with chop and a wake line
function water(c, x, y0, w, y1, o = {}) {
  const r = c.r, col = o.col || (c.dark ? '#2a3550' : mix(c.T.sky[1], P.sea, 0.6));
  let s = rect(x, y0, w, y1 - y0, col, { sw: 0 }) + rect(x, y0, w, (y1 - y0) * 0.35, mix(col, c.T.sky[1], 0.35), { sw: 0 });
  for (let i = 0; i < 18; i++) { const yy = r.range(y0 + 3, y1 - 2), ww = r.range(5, 16) * (0.5 + (yy - y0) / (y1 - y0)); const xx = x + r.range(0, w); s += line(xx, yy, xx + ww, yy, { stroke: c.dark ? '#6c7aa0' : P.white, sw: 1, op: 0.7 }); }
  if (c.dark) for (let i = 0; i < 6; i++) { const xx = x + r.range(0, w); s += line(xx, y0 + r.range(2, 10), xx + r.range(4, 10), y0 + r.range(2, 10), { stroke: P.glow, sw: 1, op: 0.6 }); }
  return s;
}
// what a moving window shows: tunnel | station | rooftops | water | bridge | skyline | street
function view(c, kind, x, y, w, h, o = {}) {
  const r = c.r;
  let s = '';
  const streaks = (col, n = 3) => rep(n, i => { const ly = y + h * (0.25 + i * 0.25) + r.int(-4, 4); return line(x + r.int(4, w * 0.3), ly, x + r.int(w * 0.5, w - 4), ly, { stroke: col, sw: 1.6, op: 0.7 }); });
  if (kind === 'tunnel') {
    s = rect(x, y, w, h, '#2a2d36', { sw: 0 }) + streaks('#5a6170');
    if (r.chance(0.4)) s += circle(x + r.range(10, w - 10), y + h * 0.4, 2.2, r.pick(['#46c46a', P.red, AMBER]), { sw: 0 });
  } else if (kind === 'station') {
    s = tileWall(x - 40, y - 30, w + 80, h + 60, o.station || 'STATION', o.trim || P.green, [x + w / 2 - 60], y + h * 0.3, o.style);
  } else {
    const sk = kind === 'rooftops' || kind === 'street';
    s = sky(c, x, y, w, h, { skyline: sk, orb: o.orb });
    if (kind === 'water') s += water(c, x, y + h * 0.58, w, y + h) + farShore(c, x, x + w, y + h * 0.6, { houses: 2 }) + rep(5, i => line(x + r.range(0, w), y + h * 0.6, x + r.range(0, w) + 2, y + h * 0.6 - r.range(3, 7), { sw: 0.8, stroke: P.olive }));
    if (kind === 'skyline') s += towers(c, x - 6, x + w + 6, y + h * 0.86, h * 0.6, { spire: true }) + rect(x, y + h * 0.86, w, h * 0.14, mix(P.slate, c.T.sky[1], 0.4), { sw: 0 });
    if (kind === 'bridge') {
      s += towers(c, x - 6, x + w + 6, y + h * 0.9, h * 0.55, { spire: true }) + water(c, x, y + h * 0.9, w, y + h);
      for (let k = -1; k < 4; k++) s += line(x + k * w / 3, y + h, x + k * w / 3 + w / 2.4, y, { sw: 3, stroke: P.dark }) + line(x + k * w / 3 + w / 2.4, y + h, x + k * w / 3, y, { sw: 1.4, stroke: P.dark });
      s += rect(x, y + h * 0.1, w, 4, P.dark, { sw: 0 });
    }
    if (kind === 'street') s += rect(x, y + h * 0.62, w, h * 0.38, mix(P.brick, c.T.sky[1], 0.2), { sw: 0.8 }) + rep(4, i => rect(x + 6 + i * w / 4, y + h * 0.7, w / 8, h * 0.18, c.dark ? WARM : GLASS, { sw: 0.6 }));
    s += streaks(c.dark ? '#6c7aa0' : P.white, 2);
  }
  return c.clip(rect(x, y, w, h, '#fff', { sw: 0 }), s);
}

// ============================================================================
export const bases = {
  // ---- 1. inside a subway car, side-on: bench under the windows, doors at both ends --------------
  // opts: line, to, next, seat (orange|blue|mustard|red|teal|gray), model (new|classic), outside (tunnel|station|rooftops|water|bridge|skyline),
  //       elevated (true shows daylight: rooftops), station (stopped at a station: its name in the windows), trim, centerPole, ads
  'subway-car': {
    label: 'Subway car interior',
    draw(c) {
      c.noTint = true;
      const o = def(c, { line: r => r.pick(ANYLINE), to: r => r.pick(DIRS), next: r => r.pick(STATIONS), seat: r => r.pick(['orange', 'blue', 'mustard']), model: 'new', outside: null, elevated: false, station: null, trim: 'green', centerPole: false, ads: null });
      const r = c.r, id = String(o.line), lc = LINES[id] || P.slate, classic = o.model === 'classic';
      const outside = o.outside || (o.station ? 'station' : o.elevated ? 'rooftops' : 'tunnel');
      const seat = { orange: P.orange, blue: P.blue, mustard: P.mustard, red: mix(P.red, P.orange, 0.25), teal: P.teal, gray: mix(P.steel, P.slate, 0.5) }[o.seat] || o.seat;
      const shell = classic ? '#e3d9bd' : '#dad9d0';
      let back = rect(0, 0, 400, 300, shell, { sw: 0 });
      // ceiling: light diffusers, and on old cars the vent grilles
      back += rect(0, 0, 400, 30, classic ? '#efe6cc' : P.white, { sw: 0 }) + line(0, 30, 400, 30) + rect(96, 9, 110, 7, '#fffbe6', { rx: 3.5 }) + rect(226, 9, 110, 7, '#fffbe6', { rx: 3.5 });
      if (classic) for (const x of [60, 214, 368]) back += rect(x - 10, 2, 20, 7, P.gray, { sw: 0.9 }) + shade(x - 10, 2, 20, 7, 'vlines', 0.8);
      // ad strip: the line map first, then ads
      back += stripMap(c, 90, 35, 78, 23, id);
      const ads = o.ads || [r.pick(ADS), r.pick(ADS)];
      [172, 254].forEach((ax, i) => { back += adCard(c, ax, 35, 78, 23, r.pick([P.sky, P.rose, P.sage, P.mustard, P.cream, P.sea]), ads[i % ads.length]); });
      // two wide windows over the bench, with what is outside
      const vo = { station: o.station, trim: colOf(TRIMS, o.trim) };
      for (const wx of [100, 222]) back += view(c, outside, wx, 70, 110, 76, { ...vo, orb: wx < 200 ? false : undefined }) + rect(wx, 70, 110, 76, 'none', { rx: 5, sw: 2.2 }) + line(wx + 55, 70, wx + 55, 146, { sw: 1.4 });
      // doors at both ends; their windows show the same outside
      const dview = outside === 'tunnel' ? '#2a2d36' : outside === 'station' ? mix(P.cream, P.white, 0.3) : mix(c.T.sky[0], c.T.sky[1], 0.5);
      for (const dx of [6, 42, 340, 372]) back += rect(dx, 40, dx < 300 ? 36 : 32, 196, P.steel) + rect(dx + 7, 62, dx < 300 ? 22 : 18, 72, dview, { rx: 9 }) + shade(dx + 2, 140, dx < 300 ? 32 : 28, 90, 'vlines', 0.25);
      back += rect(8, 176, 30, 12, P.white, { sw: 1 }) + text(23, 185, 'DO NOT LEAN', { size: 4.2 }) + rect(376, 176, 24, 12, P.white, { sw: 1 }) + text(388, 185, 'DO NOT LEAN', { size: 3.6 });
      // the line and destination over the left doors; the next stop in red LEDs over the right
      back += rect(4, 30, 80, 14, '#151517', { sw: 1.2 }) + bullet(13, 37, 5.2, id) + text(21, 40.5, o.to, { size: fit(o.to, 60, 7), fill: classic ? AMBER : P.white, anchor: 'start', font: HELV });
      if (!classic) back += rect(340, 30, 62, 12, '#151517', { sw: 1.1 }) + text(371, 39, 'Next: ' + o.next, { size: fit('Next: ' + o.next, 56, 6.5), fill: LED, font: HELV });
      else back += rect(340, 30, 62, 12, P.white, { sw: 1.1 }) + bullet(349, 36, 4.5, id) + line(357, 36, 398, 36, { stroke: lc, sw: 2.4 });
      // bench: back, seat, kick plate; bucket seats on the new cars
      back += rect(92, 152, 240, 48, seat, { rx: 4 });
      if (!classic) for (let x = 140; x < 330; x += 48) back += line(x, 156, x, 196, { sw: 1, op: 0.45 });
      else back += shade(92, 152, 240, 48, 'hlines', 0.25);
      back += rect(89, 199, 246, 14, mix(seat, '#ffffff', 0.2), { rx: 3 }) + rect(92, 213, 240, 23, '#8d9399') + shade(92, 213, 240, 23, 'vlines', 0.5);
      // the floor, yellow strips at the doors
      back += rect(0, 236, 400, 64, classic ? '#7a6c5e' : '#6d6964', { sw: 0 }) + shade(0, 236, 400, 64, 'dots', 0.45) + line(0, 236, 400, 236);
      back += rect(8, 238, 68, 5, P.yellow, { sw: 1 }) + rect(342, 238, 58, 5, P.yellow, { sw: 1 });
      // overhead grab bar
      back += capsule([[84, 64], [410, 64]], 3, P.steel);
      // poles stand in front of everyone
      let front = '';
      for (const x of [86, 336, ...(o.centerPole ? [212] : [])]) front += capsule([[x, 30], [x, 300]], 4.5, P.steel);
      const seats = [116, 164, 212, 260, 308];
      const seatSlot = i => ({ x: seats[i], y: 262, s: 1.6, seat: true, face: 0 });
      return {
        back, front,
        slots: {
          left: { x: 126, y: 292, s: 1.95 }, center: { x: 214, y: 294, s: 2 }, right: { x: 300, y: 292, s: 1.95 },
          'back-left': { x: 42, y: 240, s: 1.5 }, 'back-center': { x: 186, y: 268, s: 1.65 }, 'back-right': { x: 372, y: 240, s: 1.5 },
          'seat-3': seatSlot(2), 'seat-4': seatSlot(3), 'seat-2': seatSlot(1), 'seat-5': seatSlot(4), 'seat-1': seatSlot(0),
          'left-doors': { x: 42, y: 240, s: 1.5 }, 'right-doors': { x: 372, y: 240, s: 1.5 }, 'by-pole': { x: 312, y: 294, s: 2, face: 1 },
        },
        crowd: [{ x: 372, y: 240, s: 1.5 }, { ...seatSlot(4) }, { ...seatSlot(0) }, { x: 40, y: 240, s: 1.5 }, { ...seatSlot(1) }, { x: 26, y: 296, s: 2 }, { ...seatSlot(3) }, { x: 386, y: 298, s: 2.05 }, { ...seatSlot(2) }],
      };
    },
  },

  // ---- 2. an underground platform: tiled wall with the name, the track pit, columns -------------
  // opts: line, lines (all bullets on the sign), station, trim, columns, style (tablet|mosaic), tunnel (left|right),
  //       train (none|coming|stopped), dir, to, bench
  'subway-platform': {
    label: 'Underground subway platform',
    draw(c) {
      c.noTint = true;
      const o = def(c, { line: r => r.pick(ANYLINE), lines: null, station: r => r.pick(STATIONS), trim: r => r.pick(Object.keys(TRIMS)), columns: r => r.pick(['navy', 'teal', 'green', 'blue', 'dark']), style: 'tablet', tunnel: r => r.pick(['left', 'right']), train: 'none', dir: r => r.pick(DIRS), to: r => r.pick(['Jamaica', 'Brooklyn', 'Bronx', 'Manhattan', 'Queens', 'Coney Is']), bench: true });
      const r = c.r, id = String(o.line), ids = o.lines || [id], trim = colOf(TRIMS, o.trim), ccol = colOf(COLS, o.columns), tr = o.tunnel === 'right';
      let back = tileWall(-5, 24, 410, 130, o.station, trim, tr ? [59, 197] : [83, 221], 62, o.style);
      // posters under the plates
      for (const px of tr ? [94, 232] : [118, 256]) back += adCard(c, px, 98, 50, 30, r.pick([P.sky, P.rose, P.sage, P.mustard, P.sea, P.orange]), r.pick(ADS));
      // the tunnel mouth, its signal, and an arriving train's headlights
      const tx = tr ? 330 : -10, coming = o.train === 'coming';
      back += rect(tx, 40, 80, 114, '#141416', { sw: 1.4 }) + line(tx + (tr ? 0 : 80), 40, tx + (tr ? 0 : 80), 154, { sw: 2.2 });
      const sigx = tr ? 346 : 54;
      back += rect(sigx - 5, 92, 10, 22, P.dark, { sw: 1, rx: 2 }) + circle(sigx, 98, 2.8, coming ? '#46c46a' : P.red, { sw: 0.8 }) + circle(sigx, 107, 2.8, '#3a2a2a', { sw: 0.8 });
      if (coming) for (const d of [12, 34]) { const hx = tr ? 362 + d * 0.6 : 38 - d * 0.6; back += circle(hx, 142, 3.4, '#fff8d2', { sw: 0.8 }) + circle(hx, 142, 7, '#fff8d2', { sw: 0, op: 0.35 }); }
      back += tubes(0, 22, [20, 130, 240, 350]);
      back += trackbed(c, 154, 202);
      for (const x of tr ? [50, 188, 326] : [74, 212, 350]) back += column(x, 22, 182, 12, ccol);
      // a train standing at the platform, doors open
      if (o.train === 'stopped') {
        back += rect(-10, 62, 420, 142, '#c6ccd0', { sw: 1.5, rx: 6 }) + shade(-10, 62, 420, 142, 'vlines', 0.25) + rect(-10, 170, 420, 6, mix(P.steel, P.dark, 0.3), { sw: 0.8 });
        for (const wx of [20, 200, 360]) back += rect(wx, 84, 70, 44, '#2f3540', { sw: 1.2, rx: 4 }) + rect(wx + 4, 88, 62, 12, '#fffbe6', { sw: 0, op: 0.25 });
        for (const dx of [110, 290]) back += rect(dx, 72, 70, 130, '#fffbe6', { sw: 1.4 }) + rect(dx + 4, 150, 62, 52, mix(P.gray, P.dark, 0.2), { sw: 0 }) + rect(dx + 6, 104, 58, 30, mix(P.orange, P.mustard, 0.4), { sw: 0.8 }) + rect(dx - 8, 72, 8, 130, P.steel, { sw: 1 }) + rect(dx + 70, 72, 8, 130, P.steel, { sw: 1 });
        back += bullet(196, 148, 9, id) + rect(208, 141, 60, 14, '#151517', { sw: 1 }) + text(212, 151.5, o.to, { size: fit(o.to, 52, 8), fill: P.white, anchor: 'start', font: HELV });
      }
      back += platformFloor(c, 202);
      back += hangSign(158, 32, 150, ids, o.dir, 10) + countdown(c, 66, 36, id, o.to, o.train === 'stopped' ? 0 : coming ? 1 : null);
      if (o.bench) back += bench(300, 260, 70, 1.55);
      back += trashcan(tr ? 130 : 150, 236, 1.2, P.slate);
      let front = column(40, -4, 300, 28, ccol, { name: o.station, nameY: 90 }) + column(360, -4, 300, 28, ccol, { name: o.station, nameY: 90 });
      const slots = {
        left: { x: 112, y: 272, s: 1.85 }, center: { x: 200, y: 276, s: 1.9 }, right: { x: 296, y: o.bench || o.canopy ? 286 : 274, s: 1.9 },
        'back-left': { x: 110, y: 228, s: 1.45 }, 'back-center': { x: 200, y: 230, s: 1.45 }, 'back-right': { x: 326, y: 228, s: 1.45 },
        'platform-edge': { x: 236, y: 221, s: 1.42 },
      };
      if (o.bench) { slots["bench-1"] = { x: 286, y: 260, s: 1.55, seat: true, face: 0 }; slots["bench-2"] = { x: 315, y: 260, s: 1.55, seat: true, face: 0 }; }
      if (o.train === 'stopped') { slots['train-door'] = { x: 145, y: 203, s: 1.36, face: 0 }; slots['train-door-2'] = { x: 325, y: 203, s: 1.36, face: 0 }; }
      return {
        back, front, slots,
        crowd: [{ x: 80, y: 224, s: 1.4 }, { x: 150, y: 226, s: 1.42 }, { x: 262, y: 225, s: 1.42 }, { x: 340, y: 224, s: 1.4 }, { x: 176, y: 240, s: 1.5 }, { x: 232, y: 246, s: 1.55 }, { x: 70, y: 262, s: 1.75 }, { x: 248, y: 262, s: 1.7 }, { x: 18, y: 296, s: 2 }, { x: 384, y: 296, s: 2 }],
      };
    },
  },

  // ---- 3. an elevated platform: canopy, the far platform or a railing, what lies beyond ------------
  // opts: line, lines, station, columns, dir, view (rooftops|skyline|ocean|yard|street), canopy, far (far platform windscreen), train (none|stopped)
  'el-platform': {
    label: 'Elevated subway platform',
    draw(c) {
      const o = def(c, { line: r => r.pick(ANYLINE), lines: null, station: r => r.pick(STATIONS), columns: r => r.pick(['green', 'teal', 'cream', 'dark']), dir: r => r.pick(DIRS), view: 'rooftops', canopy: true, far: true, train: 'none' });
      const r = c.r, id = String(o.line), ids = o.lines || [id], ccol = colOf(COLS, o.columns);
      let back = sky(c, 0, 0, 400, 176, { skyline: false });
      if (o.view === 'rooftops') back += towers(c, -10, 410, 150, 46, { low: 0.35, minW: 22, maxW: 44, col: mix(c.T.sky[1], P.brick, c.dark ? 0.6 : 0.35) });
      // the view beyond the far side
      if (o.view === 'skyline') back += farShore(c, 0, 400, 150, { houses: 0, hill: 3 }) + towers(c, 0, 400, 146, 100, { spire: true, low: 0.3 });
      if (o.view === 'ocean') {
        back += water(c, 0, 112, 400, 156, { col: c.dark ? '#26304a' : mix(P.sea, P.blue, 0.3) }) + rect(0, 140, 400, 16, mix(P.sand, P.white, 0.2), { sw: 0.9 });
        back += rep(14, i => line(i * 30, 146, i * 30, 156, { sw: 0.6, op: 0.4 })) + rect(0, 152, 400, 4, P.woodDark, { sw: 0.6 });
        // a far tower of the amusement park, generic
        back += path('M330 140L338 64L346 140M334 100L342 100M332 120L344 120', 'none', { sw: 1.3, stroke: mix(P.red, P.slate, 0.3) }) + rect(326, 58, 24, 8, mix(P.red, P.slate, 0.3), { sw: 1 });
      }
      if (o.view === 'yard') {
        back += rect(0, 120, 400, 56, mix(P.gray, ROAD, 0.4), { sw: 0 });
        for (let y = 128; y < 176; y += 12) back += line(0, y, 400, y, { sw: 1, stroke: P.steel });
        for (const [x, y] of [[-20, 132], [150, 144], [80, 158]]) back += rect(x, y - 18, 130, 18, '#c6ccd0', { sw: 1.1, rx: 3 }) + rep(5, k => rect(x + 8 + k * 24, y - 14, 14, 7, '#2f3540', { sw: 0.6 })) + line(x, y - 4, x + 130, y - 4, { stroke: r.pick([LINES[id] || P.slate, P.slate]), sw: 1.6 });
      }
      if (o.view === 'street') {
        back += facade(c, -10, 56, 140, 176, mix(P.sand, P.brick, 0.3), { ww: 14, wh: 18, litBelow: 90 }) + facade(c, 130, 70, 150, 176, P.brick, { ww: 14, wh: 18, litBelow: 90 }) + facade(c, 280, 50, 140, 176, mix(P.rust, P.sand, 0.4), { ww: 14, wh: 18, litBelow: 90 });
        back += rect(0, 150, 400, 6, mix(P.red, P.brick, 0.3), { sw: 0.8 }) + text(80, 155, 'FARMACIA', { size: 5, fill: P.white }) + text(320, 155, 'BAKERY', { size: 5, fill: P.white });
      }
      // far platform windscreen, or a plain railing
      if (o.far) back += rect(-2, 150, 404, 22, mix(P.concrete, P.gray, 0.4), { sw: 1.3 }) + shade(-2, 150, 404, 22, 'vlines', 0.5) + rect(-2, 146, 404, 5, ccol, { sw: 1.1 });
      else back += rect(-2, 154, 404, 3, ccol, { sw: 1 }) + rep(41, i => line(i * 10, 157, i * 10, 172, { sw: 1, stroke: ccol })) + rect(-2, 170, 404, 3, ccol, { sw: 1 });
      back += trackbed(c, 172, 204, { open: true });
      if (o.train === 'stopped') {
        back += rect(-10, 92, 420, 112, '#c6ccd0', { sw: 1.5, rx: 6 }) + shade(-10, 92, 420, 112, 'vlines', 0.25);
        for (const wx of [20, 200, 360]) back += rect(wx, 108, 70, 36, '#2f3540', { sw: 1.2, rx: 4 });
        for (const dx of [110, 290]) back += rect(dx, 100, 70, 104, '#fffbe6', { sw: 1.4 }) + rect(dx + 6, 116, 58, 26, mix(P.orange, P.mustard, 0.4), { sw: 0.8 }) + rect(dx - 8, 100, 8, 104, P.steel, { sw: 1 }) + rect(dx + 70, 100, 8, 104, P.steel, { sw: 1 });
        back += bullet(196, 160, 9, id);
      }
      back += platformFloor(c, 204, mix(P.concrete, P.sand, 0.25)) + ground(c, 230, 294);
      // canopy: deck, the saw-tooth valance, lamps underneath; or just a lamp post line
      if (o.canopy) {
        back += rect(-2, -2, 404, 28, mix(ccol, P.dark, 0.3), { sw: 1.4 }) + shade(-2, -2, 404, 28, 'vlines', 0.4);
        let d = 'M-2 26';
        for (let x = -2; x < 404; x += 12) d += 'l6 8l6 -8';
        back += path(d + 'Z', ccol, { sw: 1.2 });
        for (const x of [100, 200, 300]) {
          back += line(x - 16, 26, x - 16, 36, { sw: 1 }) + line(x + 16, 26, x + 16, 36, { sw: 1 });
          const t = rect(x - 22, 36, 44, 5, '#fffbe6', { rx: 2.5, sw: 1 });
          if (after(c)) { c.lit(t); pool(c, x, 262, 60, 10, P.glow, 0.14); pool(c, x, 44, 26, 8, P.glow, 0.2); } else back += t;
        }
        back += hangSign(130, 50, 140, ids, o.dir, 10);
      } else {
        back += capsule([[144, 204], [144, 40]], 2.4, ccol) + hangSign(130, 50, 140, ids, o.dir, 4);
        for (const x of [100, 300]) back += lamp(c, x, 210, 186, x < 200 ? 1 : -1);
      }
      if (ambient(c) && r.chance(0.6)) back += animal('pigeon', r.int(40, 360), 172, 0.9, null, r.chance(0.5));
      if (ambient(c)) back += animal('pigeon', r.int(120, 280), 218, 1.1, null, r.chance(0.5));
      back += basket(150, 236, 1.1);
      if (o.canopy) back += bench(300, 260, 70, 1.55, mix(P.wood, P.green, 0.2));
      let front = '';
      for (const x of [44, 356]) front += column(x, o.canopy ? 30 : 60, 300, 22, ccol, { name: o.station, nameY: 96, dark: true }) + (o.canopy ? poly([[x - 18, 30], [x + 18, 30], [x + 11, 40], [x - 11, 40]], ccol, { sw: 1.2 }) : rect(x - 14, 54, 28, 8, ccol, { sw: 1.1 }));
      front += precip(c);
      const slots = {
        left: { x: 112, y: 274, s: 1.85 }, center: { x: 200, y: 278, s: 1.9 }, right: { x: 296, y: o.bench || o.canopy ? 286 : 274, s: 1.9 },
        'back-left': { x: 110, y: 230, s: 1.45 }, 'back-center': { x: 200, y: 232, s: 1.45 }, 'back-right': { x: 326, y: 230, s: 1.45 },
        'platform-edge': { x: 236, y: 223, s: 1.42 },
      };
      if (o.canopy) { slots["bench-1"] = { x: 286, y: 260, s: 1.55, seat: true, face: 0 }; slots["bench-2"] = { x: 315, y: 260, s: 1.55, seat: true, face: 0 }; }
      if (o.train === 'stopped') slots['train-door'] = { x: 145, y: 205, s: 1.36, face: 0 };
      return {
        back, front, slots,
        crowd: [{ x: 80, y: 226, s: 1.4 }, { x: 150, y: 228, s: 1.42 }, { x: 262, y: 227, s: 1.42 }, { x: 340, y: 226, s: 1.4 }, { x: 176, y: 242, s: 1.5 }, { x: 232, y: 248, s: 1.55 }, { x: 70, y: 264, s: 1.75 }, { x: 248, y: 264, s: 1.7 }, { x: 18, y: 296, s: 2 }, { x: 384, y: 296, s: 2 }],
      };
    },
  },
};

export const locations = [
  // subway cars
  { id: 'q-train-kings-highway', name: 'Q train pulling into Kings Highway', hood: 'Midwood', borough: 'Brooklyn', base: 'subway-car',
    opts: { line: 'Q', to: 'Coney Island', next: 'Kings Hwy', elevated: true, outside: 'rooftops', seat: 'orange', model: 'classic' }, tags: ['subway', 'train', 'elevated'] },
  { id: 'q-train-manhattan-bridge', name: 'Q train over the Manhattan Bridge', hood: 'Dumbo', borough: 'Brooklyn', base: 'subway-car',
    opts: { line: 'Q', to: '96 St', next: 'Canal St', outside: 'bridge', seat: 'blue', centerPole: true }, tags: ['subway', 'train', 'bridge'] },
  { id: 'a-train-broad-channel', name: 'A train across Jamaica Bay', hood: 'Broad Channel', borough: 'Queens', base: 'subway-car',
    opts: { line: 'A', to: 'Far Rockaway', next: 'Broad Channel', outside: 'water', seat: 'mustard', model: 'classic' }, tags: ['subway', 'train', 'water'] },
  { id: 'l-train-bedford-car', name: 'L train under the river', hood: 'Williamsburg', borough: 'Brooklyn', base: 'subway-car',
    opts: { line: 'L', to: '8 Av', next: '1 Av', outside: 'tunnel', seat: 'gray', centerPole: true }, tags: ['subway', 'train'] },
  { id: '7-train-skyline', name: '7 train toward Queensboro Plaza', hood: 'Long Island City', borough: 'Queens', base: 'subway-car',
    opts: { line: '7', to: '34 St-Hudson Yards', next: 'Queensboro Plaza', outside: 'skyline', seat: 'teal' }, tags: ['subway', 'train', 'elevated'] },
  { id: '4-train-at-125', name: '4 train stopped at 125th Street', hood: 'East Harlem', borough: 'Manhattan', base: 'subway-car',
    opts: { line: '4', to: 'Woodlawn', next: '138 St', station: '125 ST', trim: 'green', seat: 'red' }, tags: ['subway', 'train', 'station'] },
  // underground platforms
  { id: 'a-train-fulton-street', name: 'A/C platform, Fulton Street', hood: 'Financial District', borough: 'Manhattan', base: 'subway-platform',
    opts: { line: 'A', lines: ['A', 'C'], station: 'FULTON ST', trim: 'blue', columns: 'blue', style: 'tablet', dir: 'Downtown & Brooklyn', to: 'Far Rockaway', train: 'coming' }, tags: ['subway', 'station'] },
  { id: 'l-train-bedford-avenue', name: 'L platform, Bedford Avenue', hood: 'Williamsburg', borough: 'Brooklyn', base: 'subway-platform',
    opts: { line: 'L', station: 'BEDFORD AV', trim: 'teal', columns: 'dark', dir: 'Manhattan', to: '8 Av', train: 'stopped', tunnel: 'right', bench: false }, tags: ['subway', 'station'] },
  { id: 'astor-place-platform', name: '6 platform, Astor Place', hood: 'East Village', borough: 'Manhattan', base: 'subway-platform',
    opts: { line: '6', station: 'ASTOR PLACE', trim: 'green', columns: 'green', style: 'mosaic', dir: 'Uptown & The Bronx', to: 'Pelham Bay' }, tags: ['subway', 'station', 'historic'] },
  { id: 'jay-street-platform', name: 'F platform, Jay St–MetroTech', hood: 'Downtown Brooklyn', borough: 'Brooklyn', base: 'subway-platform',
    opts: { line: 'F', lines: ['A', 'C', 'F', 'R'], station: 'JAY ST', trim: 'plum', columns: 'navy', dir: 'Coney Island', to: 'Coney Is', tunnel: 'left' }, tags: ['subway', 'station', 'transfer'] },
  { id: 'grand-concourse-149', name: '4 platform, 149 St–Grand Concourse', hood: 'Mott Haven', borough: 'Bronx', base: 'subway-platform',
    opts: { line: '4', lines: ['2', '4', '5'], station: '149 ST', trim: 'brick', columns: 'red', style: 'mosaic', dir: 'Bronx-bound', to: 'Woodlawn', train: 'coming' }, tags: ['subway', 'station'] },
  // elevated platforms
  { id: '7-train-74th-street', name: '7 platform, 74 St–Broadway', hood: 'Jackson Heights', borough: 'Queens', base: 'el-platform',
    opts: { line: '7', station: '74 ST', columns: 'green', dir: 'Manhattan', view: 'street' }, tags: ['subway', 'station', 'elevated'] },
  { id: 'q-train-kings-highway-platform', name: 'B/Q platform, Kings Highway', hood: 'Midwood', borough: 'Brooklyn', base: 'el-platform',
    opts: { line: 'Q', lines: ['B', 'Q'], station: 'KINGS HWY', columns: 'cream', dir: 'Coney Island', view: 'rooftops', far: false }, tags: ['subway', 'station', 'elevated'] },
  { id: '2-train-gun-hill-road', name: '2/5 platform, Gun Hill Road', hood: 'Williamsbridge', borough: 'Bronx', base: 'el-platform',
    opts: { line: '2', lines: ['2', '5'], station: 'GUN HILL RD', columns: 'teal', dir: 'Manhattan', view: 'rooftops', train: 'stopped' }, tags: ['subway', 'station', 'elevated'] },
  { id: 'queensboro-plaza', name: 'Queensboro Plaza', hood: 'Long Island City', borough: 'Queens', base: 'el-platform',
    opts: { line: '7', lines: ['7', 'N', 'W'], station: 'QUEENSBORO PLZ', columns: 'dark', dir: 'Manhattan', view: 'skyline', far: false, canopy: false }, tags: ['subway', 'station', 'elevated', 'skyline'] },
  { id: 'rockaway-beach-36', name: 'Beach 36 St platform', hood: 'Edgemere', borough: 'Queens', base: 'el-platform',
    opts: { line: 'A', station: 'BEACH 36 ST', columns: 'teal', dir: 'Far Rockaway', view: 'ocean', far: false }, tags: ['subway', 'station', 'elevated', 'beach'] },
  { id: 'sir-st-george', name: 'Staten Island Railway, St. George', hood: 'St. George', borough: 'Staten Island', base: 'el-platform',
    opts: { line: 'SIR', station: 'ST GEORGE', columns: 'blue', dir: 'Tottenville', view: 'yard', train: 'stopped', far: false }, tags: ['train', 'station', 'ferry'] },
];

// ============================================================================
// stations, buses
const ROUTES = ['B41', 'Bx12', 'Q44', 'M15', 'B46', 'Bx19', 'Q58', 'B6', 'S79', 'M14', 'B44', 'Bx41', 'Q23', 'B38'];
const BUSTO = ['FLATBUSH AV', 'FORDHAM PLZ', 'JAMAICA', 'SOUTH FERRY', 'KINGS PLZ', 'RIVERDALE', 'RIDGEWOOD', 'ST GEORGE', 'BAY RIDGE', 'CROWN HTS', 'FLUSHING', 'E HARLEM'];
const SHOPS = ['LUCKY DELI', 'SUNSHINE LAUNDROMAT', 'GOLDEN 99¢ & UP', 'LA ESQUINA GROCERY', 'STAR PIZZA', 'NEW HOPE PHARMACY', 'AVENUE HARDWARE', 'ROYAL FRUIT & VEG', 'MI PUEBLO BAKERY', 'EAST WIND NOODLE', 'KINGS BARBER', 'CORNER CANDY & NEWS'];
const BRICKS = { brick: P.brick, dark: mix(P.brick, P.dark, 0.3), sand: P.sand, gray: mix(P.sand, P.gray, 0.5), rust: P.rust, rose: mix(P.brick, P.cream, 0.35), plum: mix(P.plum, P.brick, 0.6) };
// a stainless turnstile cabinet in profile, entry end at x (left), floor at y; riders pass left to right
function cabinet(x, y, s, go) {
  return scaled(x, y, s, () => {
    let t = rect(0, -44, 72, 44, P.steel, { rx: 3, sw: 1.4 }) + shade(1, -42, 70, 40, 'vlines', 0.35) + rect(0, -44, 72, 6, mix(P.steel, P.white, 0.45), { rx: 3, sw: 1.2 });
    t += rect(4, -12, 64, 8, mix(P.steel, P.dark, 0.35), { sw: 1 }) + line(22, -41, 52, -41, { sw: 1.4 });
    t += rect(5, -50, 5, 7, P.dark, { sw: 1 }) + poly([[0, -50], [16, -54], [17, -63], [1, -60]], '#1d1d1f', { sw: 1.2 }) + poly([[2.5, -52.5], [14, -55.5], [14.6, -61], [3.3, -58.5]], go ? '#46c46a' : mix(P.sky, P.white, 0.3), { sw: 0.6 });
    if (go) t += text(8.6, -55.2, 'GO', { size: 4.4, fill: P.white, font: HELV, weight: 700, rot: -14 });
    t += circle(52, -30, 6.5, mix(P.steel, P.white, 0.3), { sw: 1.2 });
    for (const a of [200, 320, 80]) { const rd = a * Math.PI / 180; t += capsule([[52, -30], [52 + Math.cos(rd) * 26, -30 + Math.sin(rd) * 12]], 3, mix(P.steel, P.white, 0.2)); }
    return t + circle(52, -30, 2.4, P.dark, { sw: 0.8 });
  });
}
// the blue bus-stop plate: a bus pictogram over the route numbers
const busPlate = (x, y, route) => rect(x - 15, y, 30, 40, P.blue, { rx: 2, sw: 1.3 }) + rect(x - 10, y + 5, 20, 12, P.white, { rx: 2.5, sw: 0 }) + rect(x - 8, y + 7, 7, 4.5, P.blue, { sw: 0 }) + rect(x + 1, y + 7, 7, 4.5, P.blue, { sw: 0 })
  + circle(x - 5, y + 17.5, 2, P.white, { sw: 0 }) + circle(x + 5, y + 17.5, 2, P.white, { sw: 0 }) + text(x, y + 30, route, { size: fit(route, 26, 9), fill: P.white, font: HELV, weight: 700 }) + text(x, y + 37, 'BUS STOP', { size: 4.2, fill: P.white, font: HELV });
// a forward-facing bus seat (facing right), sitter's feet at (x,y)
const busSeat = (x, y, s, col) => rect(x - 16 * s, y - 92 * s, 10 * s, 62 * s, col, { rx: 3, sw: 1.3 }) + capsule([[x - 14 * s, y - 94 * s], [x - 7 * s, y - 94 * s]], 2, P.steel)
  + rect(x - 18 * s, y - 36 * s, 34 * s, 7 * s, col, { rx: 2.5, sw: 1.3 }) + capsule([[x - 2 * s, y - 29 * s], [x - 2 * s, y - 4 * s], [x + 8 * s, y]], 2.2, P.dark);
// a high-backed coach seat with a white headrest cover
const coachSeat = (x, y, s, col) => rect(x - 19 * s, y - 104 * s, 13 * s, 76 * s, col, { rx: 4, sw: 1.3 }) + shade(x - 19 * s, y - 104 * s, 13 * s, 76 * s, 'cross', 0.3) + rect(x - 20 * s, y - 106 * s, 15 * s, 16 * s, P.white, { rx: 3, sw: 1 })
  + rect(x - 19 * s, y - 36 * s, 36 * s, 9 * s, col, { rx: 3, sw: 1.3 }) + rect(x - 8 * s, y - 27 * s, 6 * s, 27 * s, P.dark, { sw: 1 }) + capsule([[x - 6 * s, y - 52 * s], [x + 4 * s, y - 52 * s]], 2, P.dark);

Object.assign(bases, {
  // ---- 4. the station mezzanine: fare control, the booth, a tiled wall -------------------------------
  // opts: lines, station, trim, style, dir, exit, booth (open|closed|none), gate (turnstile|hewt)
  'station-mezzanine': {
    label: 'Station mezzanine with turnstiles',
    draw(c) {
      c.noTint = true;
      const o = def(c, { lines: r => [r.pick(ANYLINE)], station: r => r.pick(STATIONS), trim: r => r.pick(Object.keys(TRIMS)), style: 'tablet', dir: r => r.pick(DIRS), exit: r => r.pick(STREETS), booth: 'open', gate: 'turnstile' });
      const r = c.r, ids = [].concat(o.lines), trim = colOf(TRIMS, o.trim), hewt = o.gate === 'hewt';
      let back = tileWall(-5, -10, 410, 220, o.station, trim, [150], 34, o.style);
      back += tubes(-10, 16, [40, 200, 330]);
      back += hangSign(16, 26, 124, ids, o.dir, 18);
      back += rect(286, 26, 110, 20, '#1d1d1f', { sw: 1.3, rx: 1.5 }) + text(292, 40, 'EXIT', { size: 9, fill: P.white, font: HELV, weight: 700, anchor: 'start' }) + text(318, 40, o.exit, { size: fit(o.exit, 72, 8), fill: P.white, font: HELV, anchor: 'start' });
      // posters: how to tap, a service notice
      back += rect(160, 82, 40, 52, P.white, { sw: 1.2 }) + rect(164, 86, 32, 14, P.blue, { sw: 0.8 }) + text(180, 96, 'TAP HERE', { size: 5.5, fill: P.white, font: HELV, weight: 700 }) + path('M172 114q8 -10 16 0M168 120q12 -16 24 0', 'none', { sw: 1.2 }) + rect(176, 116, 8, 13, P.dark, { sw: 0.8, rx: 1.5 });
      back += rect(212, 82, 46, 52, P.yellow, { sw: 1.2 }) + text(235, 93, 'SERVICE', { size: 6, font: HELV, weight: 700 }) + text(235, 101, 'CHANGE', { size: 6, font: HELV, weight: 700 }) + rep(4, i => line(218, 110 + i * 5, 252 - (i % 2) * 8, 110 + i * 5, { sw: 0.8, op: 0.6 }));
      // floor
      back += rect(0, 200, 400, 100, mix(P.concrete, P.sand, 0.2), { sw: 0 }) + line(0, 200, 400, 200) + shade(0, 200, 400, 100, 'dots', 0.3);
      for (let i = 0; i < 10; i++) back += ellipse(r.range(0, 400), r.range(206, 296), 2, 1.1, P.dark, { sw: 0, op: 0.35 });
      // the booth, or fare machines where it was
      const bx = 292, by = 214;
      let front = '';
      if (o.booth === 'none') {
        for (const mx of [300, 350]) {
          back += rect(mx, 104, 44, 110, mix(P.steel, P.navy, 0.15), { sw: 1.4, rx: 2 }) + rect(mx, 104, 44, 12, P.yellow, { sw: 1 }) + text(mx + 22, 112.5, 'FARE CARDS', { size: 5, font: HELV, weight: 700 });
          back += rect(mx + 6, 122, 32, 24, '#1d1d1f', { sw: 1 }) + rect(mx + 8, 124, 28, 20, mix(P.sky, P.white, 0.4), { sw: 0 }) + rect(mx + 10, 152, 10, 4, P.dark, { sw: 0.6 }) + rect(mx + 26, 150, 10, 10, P.dark, { sw: 0.6, rx: 1 }) + rect(mx + 8, 176, 28, 12, P.dark, { sw: 0.8 });
        }
      } else {
        back += rect(bx, by - 140, 120, 140, mix(P.steel, P.dark, 0.2), { sw: 1.4 }) + rect(bx, by - 140, 120, 14, P.dark, { sw: 1.2 }) + text(bx + 56, by - 129.5, 'STATION AGENT', { size: 7, fill: P.white, font: HELV, weight: 700 });
        if (o.booth === 'closed') back += rect(bx + 8, by - 120, 104, 62, P.gray, { sw: 1.3 }) + shade(bx + 8, by - 120, 104, 62, 'hlines', 0.9) + rect(bx + 24, by - 104, 72, 22, P.white, { sw: 1 }) + text(bx + 60, by - 95, 'BOOTH CLOSED', { size: 6.5, fill: P.red, font: HELV, weight: 700 }) + text(bx + 60, by - 87, 'USE MACHINES', { size: 5, font: HELV });
        else {
          back += rect(bx + 8, by - 120, 104, 62, mix(P.sky, P.cream, 0.45), { sw: 1.3 }) + rect(bx + 12, by - 84, 96, 26, mix(P.wood, P.dark, 0.3), { sw: 0.8 });
          back += line(bx + 60, by - 120, bx + 60, by - 58, { sw: 1.2 }) + line(bx + 14, by - 70, bx + 40, by - 116, { stroke: P.white, sw: 2, op: 0.5 }) + rect(bx + 70, by - 112, 24, 12, P.white, { sw: 0.8 }) + text(bx + 82, by - 104, 'NO CASH', { size: 4.6, fill: P.red });
        }
        back += circle(bx + 34, by - 66, 4, P.dark, { sw: 1 }) + shade(bx + 30, by - 70, 8, 8, 'cross', 0.8) + rect(bx + 6, by - 58, 108, 6, P.steel, { sw: 1.1 }) + shade(bx, by - 52, 120, 52, 'vlines', 0.4);
      }
      let slots;
      if (hewt) {
        // the full-height rotating gate: a cage of steel bars and a comb-armed rotor
        back += rect(104, 72, 152, 12, mix(P.steel, P.dark, 0.3), { sw: 1.3 }) + text(180, 81, 'ENTRANCE', { size: 7, fill: P.white, font: HELV, weight: 700 });
        for (const px of [108, 252]) back += capsule([[px, 84], [px, 236]], 4, P.steel);
        back += capsule([[180, 84], [180, 236]], 5, mix(P.steel, P.white, 0.2));
        for (let y = 94; y < 230; y += 12) back += capsule([[118, y + 3], [176, y]], 2.6, P.steel) + capsule([[184, y], [244, y + 4]], 2.6, mix(P.steel, P.white, 0.25));
        back += rect(84, 120, 16, 24, '#1d1d1f', { sw: 1.1, rx: 2 }) + rect(87, 124, 10, 10, '#46c46a', { sw: 0.5 });
        slots = {
          left: { x: 100, y: 284, s: 1.8 }, center: { x: 180, y: 252, s: 1.55 }, right: { x: 290, y: 286, s: 1.85 },
          'back-left': { x: 56, y: 222, s: 1.38 }, 'back-center': { x: 272, y: 216, s: 1.35 }, 'back-right': { x: 330, y: 218, s: 1.35 },
          'at-turnstile': { x: 180, y: 252, s: 1.55 },
        };
      } else {
        const K = 4, base = k => 284 - k * 20, ex = k => 186 - k * 36, sc = k => 1.62 * (1 - k * 0.07);
        const gx = ex(K) + 10, gy = base(K), gs = sc(K);
        back += scaled(gx, gy, gs, () => {
          let t = capsule([[0, 0], [0, -96]], 3, P.steel) + capsule([[62, 0], [62, -96]], 3, P.steel) + rect(4, -86, 54, 80, 'none', { sw: 2.2, stroke: P.steel });
          for (let x = 10; x < 58; x += 8) t += line(x, -86, x, -6, { sw: 1.4 });
          return t + rect(6, -50, 50, 5, P.red, { sw: 1 }) + rect(8, -84, 46, 26, P.white, { sw: 1 }) + text(31, -76, 'EMERGENCY', { size: 6, fill: P.red, font: HELV, weight: 700 }) + text(31, -69, 'EXIT ONLY', { size: 5.2, fill: P.red, font: HELV }) + text(31, -62, 'ALARM WILL SOUND', { size: 4.2, font: HELV });
        });
        for (let k = K - 1; k >= 1; k--) back += cabinet(ex(k), base(k), sc(k), r.chance(0.3));
        front += cabinet(ex(0), base(0), sc(0), true);
        slots = {
          left: { x: 110, y: 288, s: 1.75, face: 1 }, center: { x: 172, y: 276, s: 1.62, face: 1 }, right: { x: 345, y: 294, s: 1.8 },
          'back-left': { x: 56, y: 222, s: 1.38 }, 'back-center': { x: 276, y: 214, s: 1.32 }, 'back-right': { x: 334, y: 218, s: 1.32 },
          'at-turnstile': { x: 172, y: 276, s: 1.62, face: 1 }, 'turnstile-2': { x: 141, y: 256, s: 1.5, face: 1 }, 'through': { x: 345, y: 294, s: 1.8 },
        };
      }
      if (o.booth === 'open') slots['in-booth'] = { x: 352, y: 214, s: 1.12, cut: 156, face: 0 };
      return {
        back, front, slots,
        crowd: [{ x: 300, y: 212, s: 1.3 }, { x: 250, y: 214, s: 1.32 }, { x: 30, y: 222, s: 1.38 }, { x: 88, y: 236, s: 1.45 }, { x: 384, y: 296, s: 1.85 }, { x: 40, y: 292, s: 1.8 }, ...(hewt ? [{ x: 240, y: 270, s: 1.7 }] : [{ x: 141, y: 256, s: 1.5 }]), { x: 380, y: 236, s: 1.5 }, { x: 260, y: 240, s: 1.48 }],
      };
    },
  },

  // ---- 5. inside a city bus, side-on: forward seats under the windows, stanchions, the pull cord ------
  // opts: route, to, next, seat (blue|teal|orange|navy|red), style (local|articulated|express), outside (street|bridge|water|rooftops|skyline)
  'bus-interior': {
    label: 'Bus interior',
    draw(c) {
      c.noTint = true;
      const o = def(c, { route: r => r.pick(ROUTES), to: r => r.pick(BUSTO), next: r => r.pick(STREETS), seat: r => r.pick(['blue', 'teal', 'navy']), style: 'local', outside: 'street', requested: r => r.chance(0.4) });
      const r = c.r, express = o.style === 'express', artic = o.style === 'articulated';
      const seat = { blue: P.blue, teal: P.teal, navy: mix(P.blue, P.navy, 0.4), orange: P.orange, red: mix(P.red, P.plum, 0.3), plum: P.plum }[o.seat] || o.seat;
      let back = rect(0, 0, 400, 300, express ? '#d4cfc2' : '#d9d6cb', { sw: 0 });
      back += rect(0, 0, 400, 26, P.white, { sw: 0 }) + line(0, 26, 400, 26) + rect(24, 8, 352, 7, '#fffbe6', { rx: 3.5, sw: 1 });
      const label = `${o.route} ${o.to}`;
      if (express) {
        // parcel rack, reading lights, the destination sign up front
        back += rect(0, 30, 400, 12, mix(P.steel, P.dark, 0.2), { sw: 1.2 }) + shade(0, 30, 400, 12, 'vlines', 0.6) + rect(0, 42, 400, 8, P.gray, { sw: 1 });
        for (const x of [40, 114, 188, 262, 336]) back += circle(x, 46, 2.6, P.glow, { sw: 0.8 }) + rect(x + 6, 44, 6, 4, P.dark, { sw: 0.5 });
        back += rect(282, 52, 110, 12, '#151517', { sw: 1 }) + text(337, 61, label, { size: fit(label, 104, 7), fill: AMBER, font: HELV });
      } else {
        for (let i = 0; i < 4; i++) { const ax = 6 + i * 84; if (i === 3) continue; back += adCard(c, ax, 30, 78, 22, r.pick([P.sky, P.rose, P.sage, P.mustard, P.cream, P.sea]), r.pick(ADS)); }
        var ledSign = rect(258, 30, 136, 22, '#151517', { sw: 1.2 }) + text(326, 39.5, 'NEXT: ' + o.next, { size: fit('NEXT: ' + o.next, 126, 7), fill: AMBER, font: HELV, weight: 700 }) + text(326, 48, o.requested ? 'STOP REQUESTED' : label, { size: 5.6, fill: o.requested ? LED : AMBER, font: HELV, weight: 700 });
      }
      // windows with the street going by
      for (const wx of [-14, 92, 198, 304]) {
        back += view(c, o.outside, wx, 66, 98, 86, { orb: wx === 198 ? undefined : false });
        if (express) back += rect(wx, 66, 98, 86, P.navy, { sw: 0, op: 0.22 }) + rect(wx + 2, 66, 14, 86, mix(P.navy, P.slate, 0.4), { sw: 0.8 }) + shade(wx + 2, 66, 14, 86, 'vlines', 0.4);
        back += rect(wx, 66, 98, 86, 'none', { sw: 2.4, rx: 4 }) + rect(wx, 66, 98, 22, 'none', { sw: 1.4 });
      }
      if (!express) back += line(0, 61, 400, 61, { stroke: P.yellow, sw: 2 }) + line(0, 61, 400, 61, { sw: 0.6, op: 0.6 }) + rep(6, i => circle(30 + i * 70, 59, 1.8, P.steel, { sw: 0.8 }));
      // wall under the windows, heater grille, the floor with its yellow edge
      back += rect(0, 152, 400, 110, express ? mix(P.navy, P.gray, 0.6) : mix(P.cream, P.gray, 0.45), { sw: 1.2 }) + rect(0, 236, 400, 26, P.steel, { sw: 1.2 }) + shade(0, 236, 400, 26, 'vlines', 0.6);
      back += rect(0, 262, 400, 38, express ? mix(P.navy, P.dark, 0.5) : '#4a4744', { sw: 1.2 }) + shade(0, 262, 400, 38, express ? 'cross' : 'dots', 0.5) + (express ? '' : rect(0, 262, 400, 4, P.yellow, { sw: 0.8 }));
      if (!express) back += rect(150, 160, 56, 26, P.white, { sw: 1 }) + text(178, 171, 'PRIORITY', { size: 5.5, font: HELV, weight: 700 }) + text(178, 179, 'SEATING', { size: 5.5, font: HELV, weight: 700 });
      if (artic) {
        // the accordion joint and its turntable at the left
        back += rect(-2, 26, 40, 236, '#3a3d44', { sw: 1.3 }) + rep(8, i => line(2 + i * 5, 28, 2 + i * 5, 260, { stroke: P.gray, sw: 1, op: 0.7 })) + ellipse(18, 272, 32, 6, P.steel, { sw: 1.2 }) + shade(-14, 266, 64, 12, 'cross', 0.5);
      }
      const xs = [60, 134, 208, 282, 356], hs = 1.55, fy = 262;
      for (const x of xs) back += express ? coachSeat(x, fy, hs, seat) : busSeat(x, fy, hs, seat);
      let front = '';
      if (!express) for (const x of [98, 244, 320]) front += capsule([[x, 26], [x, 300]], 4.4, P.yellow) + rect(x - 4, 120, 8, 22, '#d23a2a', { rx: 2, sw: 1 }) + text(x, 133, 'STOP', { size: 4.2, fill: P.white, font: HELV, rot: -90 });
      if (!express) front += ledSign;
      const seatSlot = i => ({ x: xs[i], y: fy, s: hs, seat: true, face: 1 });
      return {
        back, front,
        slots: {
          left: { x: 150, y: 296, s: 1.85, face: 1 }, center: { x: 226, y: 296, s: 1.9, face: 1 }, right: { x: 300, y: 296, s: 1.85, face: -1 },
          'back-left': { x: 22, y: 258, s: 1.5 }, 'back-center': { x: 171, y: 258, s: 1.5 }, 'back-right': { x: 388, y: 258, s: 1.5, face: -1 },
          'seat-3': seatSlot(2), 'seat-2': seatSlot(1), 'seat-4': seatSlot(3), 'seat-1': seatSlot(0), 'seat-5': seatSlot(4),
          ...(express ? {} : { 'at-pole': { x: 230, y: 296, s: 1.9, face: 1 } }),
        },
        crowd: [seatSlot(4), seatSlot(0), { x: 22, y: 258, s: 1.5 }, seatSlot(3), seatSlot(1), { x: 36, y: 300, s: 1.95 }, { x: 384, y: 300, s: 1.95 }, seatSlot(2), { x: 388, y: 258, s: 1.5 }],
      };
    },
  },

  // ---- 6. a bus stop on an avenue: the shelter, the pole and plate, the bus lane ---------------------
  // opts: route, to, street (shops|el|houses|park), shops [2 names], wall, wall2, lane (red|plain), shelter
  'bus-shelter': {
    label: 'Bus stop with shelter',
    draw(c) {
      const o = def(c, { route: r => r.pick(ROUTES), to: r => r.pick(BUSTO), street: 'shops', shops: r => [r.pick(SHOPS), r.pick(SHOPS)], wall: r => r.pick(Object.keys(BRICKS)), wall2: r => r.pick(Object.keys(BRICKS)), lane: 'red', shelter: true, awnings: null });
      const r = c.r, st = o.street;
      let back = sky(c, 0, 0, 400, 180, { skyline: false });
      let front = '';
      if (st === 'shops' || st === 'el') {
        back += facade(c, -10, -30, 212, 104, colOf(BRICKS, o.wall), { litBelow: 70 }) + facade(c, 200, -16, 220, 104, colOf(BRICKS, o.wall2), { ww: 18, litBelow: 70 });
        back += shopfront(c, -6, 206, 100, 180, o.shops[0], o.awnings?.[0]) + shopfront(c, 200, 206, 100, 180, o.shops[1], o.awnings?.[1]);
      }
      if (st === 'houses') {
        // detached frame houses with gables, set back behind a chain-link fence
        const sid = [mix(P.sky, P.white, 0.3), mix(P.sand, P.white, 0.2), mix(P.sage, P.white, 0.2), mix(P.rose, P.white, 0.3)];
        for (const [hx, i] of [[-30, 0], [120, 1], [270, 2]]) {
          const col = sid[(i + r.int(0, 3)) % 4];
          back += rect(hx, 80, 140, 96, col, { sw: 1.4 }) + shade(hx, 80, 140, 96, 'hlines', 0.4) + poly([[hx - 8, 82], [hx + 70, 36], [hx + 148, 82]], mix(P.slate, P.brick, 0.3), { sw: 1.4 });
          for (const wx of [hx + 18, hx + 98]) back += sash(c, wx, 96, 24, 30, { trim: P.white, litBelow: 80 });
          back += rect(hx + 56, 120, 28, 56, P.woodDark, { sw: 1.2 }) + rect(hx + 46, 112, 48, 6, P.white, { sw: 1 }) + sash(c, hx + 60, 50, 20, 22, { trim: P.white });
        }
        back += rect(0, 170, 400, 10, mix(P.green, P.olive, 0.3), { sw: 0 }) + rect(0, 156, 400, 2, P.steel, { sw: 0.6 }) + shade(0, 158, 400, 16, 'cross', 0.5) + rep(9, i => line(i * 50, 156, i * 50, 180, { sw: 1.2, stroke: P.steel }));
      }
      if (st === 'park') {
        back += rect(0, 120, 400, 60, mix(P.green, P.olive, 0.25), { sw: 0 });
        for (const tx of [20, 110, 220, 330]) back += rect(tx - 4, 100, 8, 60, P.woodDark, { sw: 1 }) + circle(tx - 16, 96, 24, mix(P.green, P.sage, 0.2), { sw: 1.3 }) + circle(tx + 14, 90, 26, P.green, { sw: 1.3 }) + circle(tx, 72, 22, mix(P.green, P.olive, 0.2), { sw: 1.3 });
        back += rect(-2, 158, 404, 22, mix(P.concrete, P.sand, 0.4), { sw: 1.3 }) + shade(-2, 158, 404, 22, 'brick', 0.6) + rect(-2, 154, 404, 5, P.concrete, { sw: 1 });
      }
      // sidewalk, curb, the lane
      back += rect(0, 180, 400, 96, P.concrete, { sw: 0 }) + line(0, 180, 400, 180);
      for (let x = r.int(10, 50); x < 420; x += 64) back += line(x, 181, x - 14, 276, { sw: 0.8, op: 0.4 });
      back += line(0, 226, 400, 226, { sw: 0.8, op: 0.3 }) + rect(-2, 276, 404, 6, mix(P.concrete, P.white, 0.45), { sw: 1.2 });
      back += rect(0, 282, 400, 18, o.lane === 'red' ? mix(P.red, ROAD, 0.35) : ROAD, { sw: 0 }) + shade(0, 282, 400, 18, 'dots', 0.3);
      if (o.lane === 'red') back += text(200, 299, 'BUS ONLY', { size: 14, fill: P.white, op: 0.85, font: HELV, weight: 700 });
      back += ground(c, 190, 272);
      if (c.wx === 'snow') back += path('M-5 280q30 -12 60 -2q40 -10 80 0q60 -12 120 0q50 -10 150 0L405 282L-5 282Z', P.white, { sw: 1.1 });
      // the shelter: back glass, ad panel, bench, roof
      const sx0 = 60, sx1 = 250;
      if (o.shelter) {
        back += rect(sx0, 98, sx1 - sx0, 136, mix(P.sky, P.white, 0.5), { sw: 1.2, op: 0.55 }) + line(sx0 + 20, 140, sx0 + 60, 108, { stroke: P.white, sw: 2, op: 0.6 }) + line(sx0 + 100, 200, sx0 + 130, 170, { stroke: P.white, sw: 1.4, op: 0.5 });
        const ad = r.pick([P.sky, P.rose, P.mustard, P.sea, P.orange, P.sage]), adx = sx1 - 52;
        const adp = rect(adx, 98, 50, 136, ad, { sw: 1.3 }) + rect(adx + 6, 106, 38, 54, mix(ad, P.white, 0.5), { sw: 0.9 }) + text(adx + 25, 176, r.pick(['OPEN LATE', 'NEW SEASON', 'GET TESTED', 'VOTE', 'LIBRARY']), { size: 6, font: HELV, weight: 700 }) + line(adx + 8, 186, adx + 34, 186, { sw: 1.2, op: 0.5 });
        back += adp;
        if (c.dark) pool(c, adx + 25, 166, 34, 66, P.glow, 0.3);
        back += rect(sx0 + 8, 186, 120, 5, P.steel, { sw: 1.1 }) + [sx0 + 16, sx0 + 120].map(x => line(x, 191, x, 234, { sw: 1.6 })).join('');
        back += rect(sx0 - 8, 80, sx1 - sx0 + 16, 12, mix(P.slate, P.dark, 0.3), { sw: 1.4 }) + text((sx0 + sx1) / 2, 89, 'BUS STOP', { size: 7, fill: P.white, font: HELV, weight: 700 });
        for (const x of [sx0, sx1]) back += capsule([[x, 92], [x, 236]], 3, P.slate);
        if (after(c)) { c.lit(rect(sx0 + 30, 92, sx1 - sx0 - 60, 3, '#fffbe6', { sw: 0 })); pool(c, (sx0 + sx1) / 2, 240, 80, 10, P.glow, 0.15); }
      }
      // the pole with its plate and the schedule box
      const px = 318;
      back += capsule([[px, 254], [px, 70]], 2.4, P.steel) + busPlate(px, 64, o.route) + rect(px - 7, 132, 14, 52, P.slate, { sw: 1.2, rx: 1 }) + rect(px - 5, 136, 10, 30, P.white, { sw: 0.8 }) + rep(5, i => line(px - 3, 140 + i * 5, px + 3, 140 + i * 5, { sw: 0.7, op: 0.6 }));
      back += basket(30, 252, 1.1) + lamp(c, 384, 262, 200, -1);
      if (st === 'el') {
        // the elevated overhead: girders across the top, columns at the curb, striped shade on the walk
        front += rect(-4, -4, 408, 40, mix(P.green, P.dark, 0.45), { sw: 1.5 }) + shade(-4, -4, 408, 40, 'cross', 0.5) + rect(-4, 30, 408, 8, mix(P.green, P.dark, 0.3), { sw: 1.2 });
        for (const x of [14, 386]) front += rect(x - 9, 36, 18, 252, mix(P.green, P.dark, 0.3), { sw: 1.4 }) + shade(x - 9, 36, 18, 252, 'vlines', 0.4) + rect(x - 14, 280, 28, 10, mix(P.green, P.dark, 0.5), { sw: 1.2 });
        if (!c.dark) for (let x = -20; x < 420; x += 46) back += poly([[x, 180], [x + 18, 180], [x + 6, 276], [x - 12, 276]], INK, { sw: 0, op: 0.08 });
      }
      front += precip(c);
      return {
        back, front,
        slots: {
          left: { x: 110, y: 270, s: 1.8 }, center: { x: 200, y: 272, s: 1.85 }, right: { x: 290, y: 270, s: 1.8 },
          'back-left': { x: 84, y: 234, s: 1.45 }, 'back-center': { x: 200, y: 234, s: 1.45 }, 'back-right': { x: 350, y: 232, s: 1.45 },
          ...(o.shelter ? { 'shelter-1': { x: 98, y: 236, s: 1.5, seat: true, face: 0 }, 'shelter-2': { x: 138, y: 236, s: 1.5, seat: true, face: 0 } } : {}),
          'at-pole': { x: 300, y: 256, s: 1.6, face: -1 }, curb: { x: 250, y: 284, s: 1.9 },
        },
        crowd: [{ x: 30, y: 196, s: 1.25 }, { x: 370, y: 198, s: 1.25 }, ...(o.shelter ? [{ x: 178, y: 236, s: 1.5, seat: true }] : []), { x: 262, y: 228, s: 1.42 }, { x: 140, y: 248, s: 1.55 }, { x: 330, y: 250, s: 1.55 }, { x: 40, y: 270, s: 1.75 }, { x: 236, y: 252, s: 1.6 }, { x: 370, y: 284, s: 1.9 }],
      };
    },
  },
});

locations.push(
  // station mezzanines
  { id: 'kings-highway-mezzanine', name: 'Fare control, Kings Highway', hood: 'Midwood', borough: 'Brooklyn', base: 'station-mezzanine',
    opts: { lines: ['B', 'Q'], station: 'KINGS HWY', trim: 'mustard', dir: 'To Coney Island', exit: 'KINGS HWY', booth: 'open' }, tags: ['subway', 'station'] },
  { id: 'fulton-street-mezzanine', name: 'Fulton Street fare control', hood: 'Financial District', borough: 'Manhattan', base: 'station-mezzanine',
    opts: { lines: ['A', 'C', '2', '3'], station: 'FULTON ST', trim: 'blue', dir: 'Downtown & Brooklyn', exit: 'BROADWAY', booth: 'none' }, tags: ['subway', 'station', 'transfer'] },
  { id: 'bedford-avenue-entrance', name: 'Bedford Avenue station entrance', hood: 'Williamsburg', borough: 'Brooklyn', base: 'station-mezzanine',
    opts: { lines: ['L'], station: 'BEDFORD AV', trim: 'teal', dir: 'Manhattan', exit: 'N 7 ST', gate: 'hewt', booth: 'closed' }, tags: ['subway', 'station'] },
  { id: '181-street-mezzanine', name: '181 St mezzanine', hood: 'Washington Heights', borough: 'Manhattan', base: 'station-mezzanine',
    opts: { lines: ['1'], station: '181 ST', trim: 'olive', style: 'mosaic', dir: 'Uptown', exit: 'ST NICHOLAS AV', booth: 'open' }, tags: ['subway', 'station', 'historic'] },
  { id: 'jamaica-center-mezzanine', name: 'Jamaica Center fare control', hood: 'Jamaica', borough: 'Queens', base: 'station-mezzanine',
    opts: { lines: ['E', 'J', 'Z'], station: 'JAMAICA CTR', trim: 'plum', dir: 'Manhattan', exit: 'PARSONS BLVD', booth: 'closed' }, tags: ['subway', 'station'] },
  // bus interiors
  { id: 'b41-flatbush-bus', name: 'On the B41 down Flatbush', hood: 'Flatbush', borough: 'Brooklyn', base: 'bus-interior',
    opts: { route: 'B41', to: 'KINGS PLZ', next: 'CHURCH AV', seat: 'blue', outside: 'street' }, tags: ['bus'] },
  { id: 'bx12-fordham-bus', name: 'On the Bx12 along Fordham Road', hood: 'Fordham', borough: 'Bronx', base: 'bus-interior',
    opts: { route: 'Bx12', to: 'ORCHARD BCH', next: 'GRAND CONCOURSE', seat: 'teal', style: 'articulated', outside: 'street', requested: true }, tags: ['bus'] },
  { id: 'm15-first-avenue-bus', name: 'On the M15 up First Avenue', hood: 'East Village', borough: 'Manhattan', base: 'bus-interior',
    opts: { route: 'M15', to: 'E HARLEM', next: 'E 14 ST', seat: 'navy', style: 'articulated', outside: 'skyline', requested: false }, tags: ['bus'] },
  { id: 'q58-grand-avenue-bus', name: 'On the Q58 over the Grand Street bridge', hood: 'Maspeth', borough: 'Queens', base: 'bus-interior',
    opts: { route: 'Q58', to: 'FLUSHING', next: 'GRAND AV', seat: 'orange', outside: 'water' }, tags: ['bus'] },
  { id: 'express-bus-to-manhattan', name: 'Express bus into Manhattan', hood: 'Eltingville', borough: 'Staten Island', base: 'bus-interior',
    opts: { route: 'SIM1C', to: 'E 84 ST', next: 'HYLAN BLVD', seat: 'plum', style: 'express', outside: 'bridge' }, tags: ['bus', 'commute'] },
  // bus stops
  { id: 'b41-kings-highway-stop', name: 'B41 stop, Flatbush at Kings Highway', hood: 'Flatlands', borough: 'Brooklyn', base: 'bus-shelter',
    opts: { route: 'B41', to: 'KINGS PLZ', street: 'shops', shops: ['ISLAND ROTI SHOP', 'KINGS HWY OPTICAL'], wall: 'brick', wall2: 'rose', lane: 'red' }, tags: ['bus', 'street'] },
  { id: 'bx39-white-plains-road', name: 'Bus stop under the White Plains Road el', hood: 'Wakefield', borough: 'Bronx', base: 'bus-shelter',
    opts: { route: 'Bx39', to: 'WAKEFIELD', street: 'el', shops: ['CARIBBEAN BAKERY', 'TAX & TRAVEL'], wall: 'dark', wall2: 'sand', lane: 'plain' }, tags: ['bus', 'street', 'elevated'] },
  { id: 'm15-first-avenue-stop', name: 'M15 stop, First Avenue at 23rd Street', hood: 'Kips Bay', borough: 'Manhattan', base: 'bus-shelter',
    opts: { route: 'M15', to: 'SOUTH FERRY', street: 'shops', shops: ['FIRST AVE DELI', 'DRY CLEANERS'], wall: 'gray', wall2: 'plum', lane: 'red', awnings: [2, 1] }, tags: ['bus', 'street'] },
  { id: 's79-hylan-boulevard', name: 'S79 stop, Hylan Boulevard', hood: 'Great Kills', borough: 'Staten Island', base: 'bus-shelter',
    opts: { route: 'S79', to: 'ST GEORGE', street: 'houses', lane: 'plain' }, tags: ['bus', 'street', 'suburban'] },
  { id: 'q58-grand-avenue-stop', name: 'Q58 stop, Grand Avenue', hood: 'Maspeth', borough: 'Queens', base: 'bus-shelter',
    opts: { route: 'Q58', to: 'RIDGEWOOD', street: 'shops', shops: ['POLSKI DELI', 'MASPETH HARDWARE'], wall: 'sand', wall2: 'brick', lane: 'plain', shelter: false }, tags: ['bus', 'street'] },
  { id: 'bx12-pelham-bay-park', name: 'Bx12 stop by Pelham Bay Park', hood: 'Pelham Bay', borough: 'Bronx', base: 'bus-shelter',
    opts: { route: 'Bx12', to: 'ORCHARD BCH', street: 'park', lane: 'plain' }, tags: ['bus', 'park'] },
);

// ============================================================================
// harbour, cabs, airports
// the far side of the harbour along horizon y: statue | downtown | bridges | open | stgeorge | midtown
function harbourView(c, kind, y) {
  const r = c.r;
  if (kind === 'statue') return farShore(c, 0, 400, y, { cranes: [30, 70], houses: 3 }) + statue(290, y - 3, 1.15) + farShore(c, 250, 330, y + 1, { houses: 0, hill: 3 });
  if (kind === 'downtown') return farShore(c, 0, 400, y, { houses: 0, hill: 3 }) + towers(c, 70, 340, y - 2, 96, { spire: true, low: 0.3 });
  if (kind === 'midtown') return farShore(c, 0, 400, y, { houses: 0, hill: 3 }) + towers(c, 0, 400, y - 2, 120, { spire: true, low: 0.25, maxW: 16 });
  if (kind === 'bridges') return towers(c, 0, 400, y - 2, 84, { spire: true, low: 0.2 }) + suspension(-40, 260, y - 10, 58, mix(c.T.sky[1], P.dark, 0.6)) + suspension(250, 520, y - 6, 44, mix(c.T.sky[1], P.slate, 0.5));
  if (kind === 'stgeorge') {
    let s = farShore(c, -10, 410, y, { hill: 26, houses: 16 });
    s += rect(150, y - 22, 120, 20, mix(P.sand, P.slate, 0.3), { sw: 1 }) + rep(8, i => line(156 + i * 15, y - 20, 156 + i * 15, y - 4, { sw: 0.6, op: 0.6 })) + rect(146, y - 25, 128, 4, mix(P.slate, P.dark, 0.2), { sw: 0.8 });
    return s + towers(c, 300, 360, y - 2, 34, { low: 0.5 });
  }
  return farShore(c, 240, 410, y, { houses: 8, hill: 3 });
}
// gulls wheeling over the water
const gulls = (c, n, x0, x1, y0, y1) => rep(n, () => { const x = c.r.range(x0, x1), y = c.r.range(y0, y1), w = c.r.range(4, 7); return path(`M${x - w} ${y}q${w / 2} -${w / 2} ${w} 0q${w / 2} -${w / 2} ${w} 0`, 'none', { sw: 1.1 }); });

const CABS = { taxi: P.yellow, boro: mix(P.green, P.yellow, 0.45), black: '#2b2a2c', livery: mix(P.plum, P.dark, 0.4) };
const AIRLINES = ['AERO ISLA', 'NORTHSTAR AIR', 'BLUE HARBOR', 'SOL AIRWAYS', 'ATLANTICA', 'PACIFIC CREST'];

Object.assign(bases, {
  // ---- 7. a ferry: the open deck at the rail, or the cabin with its long benches -----------------
  // opts: boat (si|nycferry), deck (outer|cabin), view (statue|downtown|bridges|open|stgeorge|midtown), name
  'ferry-deck': {
    label: 'Ferry deck',
    draw(c) {
      const o = def(c, { boat: 'si', deck: 'outer', view: 'statue', name: r => r.pick(['SPIRIT OF THE HARBOR', 'THE ISLANDER', 'HARBOR QUEEN']) });
      const r = c.r, si = o.boat === 'si', hull = si ? P.orange : P.white, trim = si ? mix(P.orange, P.red, 0.3) : P.blue;
      const H = 128;
      let back = '', front = '', slots, crowd;
      if (o.deck === 'cabin') {
        c.noTint = true;
        // the harbour beyond a run of big windows
        const panes = [[14, 60, 116, 100], [142, 60, 116, 100], [270, 60, 116, 100]];
        const shape = panes.map(([x, y, w, h]) => rect(x, y, w, h, '#fff', { sw: 0, rx: 8 })).join('');
        back += rect(0, 0, 400, 300, si ? '#e9dfc4' : mix(P.white, P.sky, 0.25), { sw: 0 });
        back += c.clip(shape, sky(c, 0, 50, 400, 70, { skyline: false }) + water(c, 0, 108, 400, 170) + harbourView(c, o.view, 110) + gulls(c, ambient(c) ? 3 : 0, 20, 380, 70, 95));
        for (const [x, y, w, h] of panes) back += rect(x, y, w, h, 'none', { sw: 2.4, rx: 8 }) + line(x + 6, y + h - 10, x + 30, y + 10, { stroke: P.white, sw: 1.6, op: 0.4 });
        back += rect(0, 0, 400, 40, si ? '#f3ecd6' : P.white, { sw: 0 }) + line(0, 40, 400, 40) + rep(3, i => rect(50 + i * 120, 18, 70, 8, '#fffbe6', { rx: 4, sw: 1 }));
        back += rect(170, 44, 60, 12, si ? P.orange : P.blue, { sw: 1 }) + text(200, 53, 'LIFE JACKETS', { size: 5.5, fill: P.white, font: HELV, weight: 700 });
        back += rect(18, 44, 80, 12, P.white, { sw: 1 }) + text(58, 53, o.name, { size: fit(o.name, 74, 6), font: HELV, weight: 700 });
        // long benches with their backs to the windows
        const bc = si ? mix(P.orange, P.mustard, 0.35) : P.blue;
        back += rect(10, 170, 380, 34, bc, { sw: 1.4, rx: 4 }) + shade(10, 170, 380, 34, 'hlines', 0.5) + rect(6, 204, 388, 10, mix(bc, P.white, 0.2), { sw: 1.3, rx: 3 }) + rect(10, 214, 380, 22, mix(P.steel, P.dark, 0.2), { sw: 1.2 });
        for (const x of [72, 200, 328]) back += line(x, 172, x, 214, { sw: 1.6 });
        back += rect(0, 236, 400, 64, si ? mix(P.sage, P.gray, 0.5) : mix(P.blue, P.gray, 0.55), { sw: 0 }) + shade(0, 236, 400, 64, 'dots', 0.4) + line(0, 236, 400, 236);
        for (const x of [6, 394]) front += capsule([[x, 40], [x, 300]], 5, mix(P.steel, P.white, 0.2));
        const xs = [44, 106, 168, 232, 294, 356], seat = i => ({ x: xs[i], y: 262, s: 1.6, seat: true, face: 0 });
        slots = {
          left: { x: 110, y: 292, s: 1.95 }, center: { x: 200, y: 294, s: 2 }, right: { x: 290, y: 292, s: 1.95 },
          'back-left': { x: 136, y: 264, s: 1.62 }, 'back-center': { x: 200, y: 266, s: 1.62 }, 'back-right': { x: 264, y: 264, s: 1.62 },
          'seat-3': seat(2), 'seat-4': seat(3), 'seat-2': seat(1), 'seat-5': seat(4), 'seat-1': seat(0), 'seat-6': seat(5),
        };
        crowd = [seat(0), seat(5), seat(1), seat(4), { x: 20, y: 296, s: 2 }, seat(2), { x: 384, y: 296, s: 2 }, seat(3), { x: 330, y: 292, s: 1.95 }];
        return { back, front, slots, crowd };
      }
      // the outer deck at the rail
      back += sky(c, 0, 0, 400, H + 4, { skyline: false }) + water(c, 0, H, 400, 236) + harbourView(c, o.view, H + 1);
      if (ambient(c)) back += gulls(c, 4, 20, 380, 40, 100);
      // a wake curling away, a buoy
      back += path(`M400 ${H + 30}Q300 ${H + 40} 240 ${H + 70}`, 'none', { stroke: P.white, sw: 3, op: 0.6 }) + rect(90, H + 22, 6, 9, P.red, { sw: 0.8 }) + poly([[89, H + 22], [93, H + 14], [97, H + 22]], P.red, { sw: 0.8 });
      // the upper deck overhang with its lights
      back += rect(-2, -2, 404, 26, hull, { sw: 1.4 }) + rect(-2, 18, 404, 6, trim, { sw: 1 }) + text(200, 14, o.name, { size: 9, fill: si ? P.white : P.blue, font: HELV, weight: 700, ls: 1 });
      for (const x of [80, 200, 320]) { const lt = rect(x - 12, 24, 24, 5, '#fffbe6', { rx: 2, sw: 1 }); if (after(c)) { c.lit(lt); pool(c, x, 260, 60, 10, P.glow, 0.15); } else back += lt; }
      // the rail: top rail, mid rails, posts, kick plate
      const rc = si ? mix(P.green, P.dark, 0.35) : P.steel;
      back += rect(-2, 222, 404, 14, hull, { sw: 1.2 }) + rect(-2, 230, 404, 3, trim, { sw: 0 });
      for (let x = 0; x <= 400; x += 40) back += capsule([[x, 150], [x, 224]], 3, rc);
      back += capsule([[-4, 182], [404, 182]], 1.8, rc) + capsule([[-4, 204], [404, 204]], 1.8, rc) + capsule([[-4, 148], [404, 148]], 4.5, si ? P.wood : P.steel);
      // a life ring on its post
      back += circle(340, 186, 13, si ? P.orange : P.white, { sw: 1.4 }) + circle(340, 186, 7, 'none', { sw: 1.2 }) + rep(4, i => { const a = i * Math.PI / 2 + 0.6; return line(340 + Math.cos(a) * 7, 186 + Math.sin(a) * 7, 340 + Math.cos(a) * 13, 186 + Math.sin(a) * 13, { stroke: si ? P.white : P.red, sw: 3 }); });
      // the deck
      back += rect(0, 236, 400, 64, si ? mix(P.sage, P.gray, 0.45) : mix(P.blue, P.gray, 0.55), { sw: 0 }) + line(0, 236, 400, 236) + shade(0, 236, 400, 64, si ? 'planks' : 'dots', 0.35) + ground(c, 246, 296);
      // a backless deck bench facing the water
      back += rect(46, 254 - 51, 92, 6, si ? P.wood : P.white, { sw: 1.3, rx: 1 }) + capsule([[54, 209], [54, 256]], 2.4, P.dark) + capsule([[130, 209], [130, 256]], 2.4, P.dark);
      for (const x of [8, 392]) front += rect(x - 7, -2, 14, 304, hull, { sw: 1.4 }) + rect(x - 7, 20, 14, 4, trim, { sw: 0 });
      front += precip(c);
      slots = {
        left: { x: 110, y: 276, s: 1.85 }, center: { x: 200, y: 280, s: 1.9 }, right: { x: 290, y: 276, s: 1.85 },
        'back-left': { x: 100, y: 240, s: 1.5 }, 'back-center': { x: 206, y: 242, s: 1.5 }, 'back-right': { x: 304, y: 240, s: 1.5 },
        'at-rail': { x: 220, y: 240, s: 1.5, face: 2 }, 'at-rail-2': { x: 260, y: 241, s: 1.5, face: 2 },
        'bench-1': { x: 74, y: 254, s: 1.6, seat: true, face: 2 }, 'bench-2': { x: 112, y: 254, s: 1.6, seat: true, face: 2 },
      };
      crowd = [{ x: 30, y: 240, s: 1.48 }, { x: 370, y: 240, s: 1.48 }, { x: 160, y: 241, s: 1.5 }, { x: 340, y: 246, s: 1.55 }, { x: 250, y: 252, s: 1.6 }, { x: 30, y: 280, s: 1.85 }, { x: 160, y: 262, s: 1.7 }, { x: 370, y: 288, s: 1.95 }];
      return { back, front, slots, crowd };
    },
  },

  // ---- 8. the back of a cab seen through its near-side windows: rear bench, partition, driver -----
  // opts: car (taxi|boro|black|livery), outside (midtown|brownstones|bridge|highway|river), partition, screen
  'cab-backseat': {
    label: 'Taxi or car-service back seat',
    draw(c) {
      const o = def(c, { car: 'taxi', outside: 'midtown', partition: null, screen: null, number: r => String(r.int(1, 9)) + 'K' + String(r.int(10, 99)) });
      const r = c.r, body = CABS[o.car] || o.car, yellow = o.car === 'taxi' || o.car === 'boro';
      const partition = o.partition ?? yellow, screen = o.screen ?? yellow;
      // outside, through the far windows: the city sliding by
      let back = sky(c, 0, 0, 400, 200, { skyline: false });
      if (o.outside === 'midtown') back += rect(0, 120, 400, 90, mix(P.slate, P.sand, 0.3), { sw: 1 }) + rep(12, i => rect(i * 34 + 4, 128, 24, 30, c.dark ? WARM : GLASS, { sw: 0.8 })) + rect(0, 168, 400, 30, mix(P.red, P.brick, 0.4), { sw: 1 });
      if (o.outside === 'brownstones') back += facade(c, -10, 60, 210, 210, mix(P.brick, P.dark, 0.35), { ww: 22, wh: 34, litBelow: 0 }) + facade(c, 200, 70, 220, 210, mix(P.rust, P.dark, 0.3), { ww: 22, wh: 34, litBelow: 0 }) + rect(0, 150, 400, 6, P.green, { sw: 0 }) + rep(5, i => circle(40 + i * 80, 120, 26, mix(P.green, P.olive, 0.2), { sw: 1.2 }));
      if (o.outside === 'bridge') back += towers(c, 0, 400, 176, 90, { spire: true }) + water(c, 0, 176, 400, 210) + rep(6, k => line(k * 90 - 40, 210, k * 90 + 20, 40, { sw: 4, stroke: P.dark }) + line(k * 90 + 20, 210, k * 90 - 40, 40, { sw: 2, stroke: P.dark })) + rect(0, 40, 400, 6, P.dark, { sw: 0 });
      if (o.outside === 'highway') back += rect(0, 140, 400, 70, mix(P.concrete, P.gray, 0.4), { sw: 1 }) + shade(0, 140, 400, 70, 'vlines', 0.4) + rect(120, 90, 100, 34, P.green, { sw: 1.3, rx: 2 }) + text(170, 104, 'EXIT 2', { size: 7, fill: P.white, font: HELV, weight: 700 }) + text(170, 117, 'AIRPORT', { size: 8, fill: P.white, font: HELV, weight: 700 }) + capsule([[130, 124], [130, 140]], 2, P.steel) + capsule([[210, 124], [210, 140]], 2, P.steel);
      if (o.outside === 'river') back += water(c, 0, 130, 400, 210) + farShore(c, 0, 400, 132, { houses: 6, hill: 5 }) + towers(c, 200, 340, 130, 40, { low: 0.4 });
      // motion streaks
      back += rep(6, i => { const y = r.int(60, 190); return line(r.int(-20, 200), y, r.int(220, 420), y, { stroke: c.dark ? '#9aa6c8' : P.white, sw: 1.4, op: 0.5 }); });
      if (after(c)) for (const x of [90, 300]) pool(c, x, 130, 50, 40, P.glow, 0.1);
      // the far side of the cabin: door panel, pillars, headliner, the seats
      const trimC = o.car === 'livery' ? mix(P.wood, P.dark, 0.3) : '#2e2c2a';
      back += rect(0, 196, 400, 104, mix('#3a3836', body, 0.08), { sw: 1.2 }) + shade(0, 196, 400, 104, 'dots', 0.3) + rect(0, 196, 400, 6, trimC, { sw: 1 });
      back += rect(214, 70, 30, 130, '#3a3836', { sw: 1.2 }) + rect(0, 0, 400, 64, mix(P.gray, P.white, 0.2), { sw: 1.2 }) + shade(0, 0, 400, 64, 'dots', 0.3);
      // rear bench: the slanted back and the cushion
      const seatC = o.car === 'livery' ? mix(P.sand, P.wood, 0.3) : '#262524';
      back += poly([[34, 210], [48, 92], [74, 92], [66, 210]], seatC, { sw: 1.4 }) + rect(44, 190, 150, 22, seatC, { sw: 1.4, rx: 6 }) + rect(46, 80, 24, 16, seatC, { sw: 1.2, rx: 4 });
      // front seat for the driver
      back += poly([[262, 210], [270, 92], [294, 92], [292, 210]], seatC, { sw: 1.4 }) + rect(266, 190, 100, 20, seatC, { sw: 1.4, rx: 6 }) + rect(268, 76, 26, 18, seatC, { sw: 1.2, rx: 4 });
      // the partition, seen edge on, with the rear-facing screen and the payment slot
      if (partition) {
        back += rect(226, 86, 14, 170, mix(P.sky, P.white, 0.4), { sw: 1.2, op: 0.7 }) + rect(224, 84, 18, 6, P.steel, { sw: 1 }) + rect(224, 200, 18, 54, '#2e2c2a', { sw: 1.1 }) + rect(220, 214, 8, 10, P.steel, { sw: 0.8 });
        if (screen) { const sc = rect(206, 150, 22, 24, '#151517', { sw: 1.1, rx: 2 }) + rect(208, 152, 5, 20, mix(P.sky, P.white, 0.3), { sw: 0 }); back += sc; if (c.dark) c.lit(rect(208, 152, 5, 20, mix(P.sky, P.white, 0.3), { sw: 0 })); }
      }
      // dashboard, meter or phone mount, the wheel
      back += path('M330 168L404 160L404 214L346 214Q330 200 330 168Z', '#2a2826', { sw: 1.3 });
      if (yellow) { const m = rect(350, 150, 26, 14, '#151517', { sw: 1, rx: 2 }) + text(363, 160.5, '$' + (r.int(8, 46) + 0.5).toFixed(2), { size: 6.5, fill: LED, font: HELV }); back += m; if (c.dark) c.lit(m); }
      else { const ph = rect(356, 140, 12, 22, '#151517', { sw: 1, rx: 2 }) + rect(357.5, 142, 9, 17, c.dark ? P.glow : mix(P.sky, P.white, 0.3), { sw: 0 }); back += capsule([[362, 162], [362, 172]], 1.6, P.dark) + ph; if (c.dark) c.lit(ph); }
      back += rect(250, 210, 6, 26, P.steel, { sw: 0.8 });
      // in front: the near side of the car — roof rail, pillars, door panels, the glass
      let front = '';
      front += rect(-4, -4, 408, 74, body, { sw: 1.6 }) + line(0, 58, 400, 58, { sw: 0.9, op: 0.4 });
      if (o.car === 'taxi') front += rect(170, 6, 60, 20, P.white, { sw: 1.2, rx: 3 }) + text(200, 21, o.number, { size: 11, font: HELV, weight: 700 });
      front += poly([[-4, 70], [24, 70], [10, 204], [-4, 204]], body, { sw: 1.6 }) + rect(222, 66, 22, 140, body, { sw: 1.6 }) + poly([[380, 66], [404, 66], [404, 204], [400, 204]], body, { sw: 1.6 });
      front += rect(-4, 200, 408, 104, body, { sw: 1.6 }) + line(0, 236, 400, 236, { sw: 1, op: 0.35 }) + line(233, 206, 233, 300, { sw: 1.4 });
      front += rect(160, 212, 26, 6, mix(body, INK, 0.4), { sw: 1, rx: 3 }) + rect(330, 212, 26, 6, mix(body, INK, 0.4), { sw: 1, rx: 3 });
      if (o.car === 'taxi') front += shade(0, 246, 400, 8, 'checker', 0.9) + text(110, 280, 'NYC TAXI', { size: 13, font: HELV, weight: 700 }) + text(300, 278, o.number, { size: 9, font: HELV, weight: 700 });
      if (o.car === 'boro') front += text(110, 280, 'BORO TAXI', { size: 13, font: HELV, weight: 700 }) + text(300, 278, o.number, { size: 9, font: HELV, weight: 700 });
      if (o.car === 'black' || o.car === 'livery') front += rect(270, 262, 44, 14, P.white, { sw: 1, rx: 1 }) + text(292, 272, 'T&LC', { size: 6.5, font: HELV, weight: 700 });
      for (const [x0, x1] of [[14, 222], [244, 384]]) front += line(x0 + 20, 196, x0 + 70, 80, { stroke: P.white, sw: 2, op: 0.35 }) + line(x0 + 44, 196, x0 + 84, 106, { stroke: P.white, sw: 1.2, op: 0.3 });
      // the wheel, over the driver's hands
      front += g(ellipse(0, 0, 30, 6, 'none', { sw: 4.4 }) + ellipse(0, 0, 30, 6, 'none', { sw: 2.4, stroke: '#2a2826' }), { tf: 'translate(352 176) rotate(-70)' });
      front += precip(c, 0, 0, 400, 70);
      const slots = {
        left: { x: 104, y: 250, s: 1.85, seat: true, face: 1 }, center: { x: 124, y: 244, s: 1.72, seat: true, face: 1 }, right: { x: 312, y: 244, s: 1.72, seat: true, face: 1 },
        'back-left': { x: 114, y: 247, s: 1.78, seat: true, face: 1 }, 'back-center': { x: 186, y: 170, s: 0.72, face: -1 }, 'back-right': { x: 326, y: 250, s: 1.85, seat: true, face: 1 },
        'rear-near': { x: 104, y: 250, s: 1.85, seat: true, face: 1 }, 'rear-far': { x: 124, y: 244, s: 1.72, seat: true, face: 1 },
        driver: { x: 312, y: 244, s: 1.72, seat: true, face: 1 }, 'front-passenger': { x: 326, y: 250, s: 1.85, seat: true, face: 1 }, outside: { x: 186, y: 170, s: 0.72, face: -1 },
      };
      return { back, front, slots, crowd: [{ x: 160, y: 170, s: 0.7 }, { x: 200, y: 171, s: 0.72 }, { x: 150, y: 170, s: 0.7 }, { x: 124, y: 244, s: 1.72, seat: true }] };
    },
  },

  // ---- 9. an airport terminal: the gate lounge, the check-in hall, or baggage claim -------------
  // opts: airport (JFK|LGA), terminal, mode (gate|checkin|baggage), gate, dest, airline, tail, carpet, belt
  'airport-terminal': {
    label: 'Airport terminal',
    draw(c) {
      c.noTint = true;
      const o = def(c, { airport: 'JFK', terminal: '4', mode: 'gate', gate: r => r.pick(['B22', 'C31', 'A4', 'B37', 'D12']), dest: r => r.pick(['SAN JUAN', 'SANTO DOMINGO', 'MIAMI', 'ATLANTA', 'PORT-AU-PRINCE', 'KINGSTON', 'BOGOTÁ']), airline: r => r.pick(AIRLINES), tail: r => r.pick(['blue', 'red', 'teal', 'plum', 'orange']), carpet: r => r.pick(['navy', 'teal', 'plum', 'gray']), belt: '4' });
      const r = c.r, tail = colOf(TRIMS, o.tail) || P.blue, carpet = { navy: mix(P.navy, P.slate, 0.3), teal: mix(P.teal, P.slate, 0.4), plum: mix(P.plum, P.slate, 0.3), gray: mix(P.gray, P.slate, 0.4) }[o.carpet] || o.carpet;
      let back = '', front = '';
      const board = (x, y, w, rows) => rect(x, y, w, 12 + rows * 10, '#151517', { sw: 1.3, rx: 2 }) + text(x + 6, y + 9, 'DEPARTURES', { size: 6, fill: P.white, font: HELV, weight: 700, anchor: 'start' })
        + rep(rows, i => { const d = i === 0 ? o.dest : r.pick(['SAN JUAN', 'MIAMI', 'CHICAGO', 'TORONTO', 'BOSTON', 'ORLANDO', 'ATLANTA', 'DENVER', 'SEOUL', 'LAGOS', 'ACCRA']); const yy = y + 20 + i * 10; return text(x + 6, yy, `${r.int(6, 22)}:${r.pick(['05', '15', '30', '45', '50'])}`, { size: 5.5, fill: AMBER, font: HELV, anchor: 'start' }) + text(x + 34, yy, d, { size: 5.5, fill: AMBER, font: HELV, anchor: 'start' }) + text(x + w - 6, yy, r.pick(['ON TIME', 'ON TIME', 'BOARDING', 'DELAYED']), { size: 5.5, fill: r.chance(0.2) ? LED : '#46c46a', font: HELV, anchor: 'end' }); });
      if (o.mode === 'checkin') {
        back += rect(0, 0, 400, 300, mix(P.white, P.gray, 0.25), { sw: 0 }) + rect(0, 0, 400, 22, P.white, { sw: 0 }) + line(0, 22, 400, 22) + rep(5, i => rect(20 + i * 80, 8, 50, 6, '#fffbe6', { rx: 3, sw: 1 }));
        back += text(70, 48, `TERMINAL ${o.terminal}`, { size: 12, font: HELV, weight: 700, fill: P.slate }) + text(70, 60, o.airport, { size: 8, font: HELV, fill: P.slate });
        back += board(150, 28, 220, 5);
        // the airline wall behind the counters
        back += rect(0, 100, 400, 90, mix(tail, P.white, 0.15), { sw: 1.3 }) + text(200, 128, o.airline, { size: 16, fill: P.white, font: HELV, weight: 700, ls: 2 }) + circle(200 - String(o.airline).length * 6 - 14, 123, 8, P.white, { sw: 1 }) + path(`M${200 - String(o.airline).length * 6 - 19} 126l5 -8l5 8z`, tail, { sw: 0 });
        for (const x of [60, 160, 260, 340]) back += rect(x - 14, 140, 28, 16, '#151517', { sw: 1 }) + text(x, 151, String((x / 20) | 0), { size: 8, fill: P.white, font: HELV });
        back += rect(0, 186, 400, 6, P.steel, { sw: 1.2 }) + rect(0, 192, 400, 44, mix(P.steel, P.white, 0.3), { sw: 1.3 }) + shade(0, 192, 400, 44, 'vlines', 0.3);
        for (const x of [60, 160, 260, 340]) back += rect(x - 10, 176, 22, 12, '#2a2d36', { sw: 1 }) + rect(x + 16, 222, 30, 14, P.dark, { sw: 1 }) + rect(x + 18, 218, 26, 4, P.gray, { sw: 0.8 });
        back += rect(0, 236, 400, 64, mix(P.concrete, P.white, 0.3), { sw: 0 }) + line(0, 236, 400, 236) + shade(0, 236, 400, 64, 'tile', 0.25);
        // queue stanchions and their belt
        for (let x = 30; x < 400; x += 70) back += capsule([[x, 266], [x, 240]], 2.4, P.steel) + ellipse(x, 266, 6, 2, P.dark, { sw: 0.8 });
        back += path(rep(5, i => `M${32 + i * 70} 242Q${65 + i * 70} 250 ${98 + i * 70} 242`), 'none', { stroke: P.blue, sw: 2.4 });
        if (has('suitcase')) back += prop('suitcase', 300, 262, 1.4);
        return {
          back, front,
          slots: {
            left: { x: 110, y: 284, s: 1.85 }, center: { x: 200, y: 288, s: 1.9 }, right: { x: 290, y: 284, s: 1.85 },
            'back-left': { x: 120, y: 254, s: 1.55, face: -1 }, 'back-center': { x: 210, y: 256, s: 1.55 }, 'back-right': { x: 300, y: 254, s: 1.55, face: -1 },
            'behind-counter': { x: 110, y: 236, s: 1.45, cut: 186, face: 0 }, 'behind-counter-2': { x: 290, y: 236, s: 1.45, cut: 186, face: 0 }, 'at-counter': { x: 136, y: 250, s: 1.55, face: -1 },
          },
          crowd: [{ x: 210, y: 236, s: 1.45, cut: 186 }, { x: 40, y: 250, s: 1.52 }, { x: 360, y: 252, s: 1.52 }, { x: 170, y: 256, s: 1.55 }, { x: 250, y: 258, s: 1.56 }, { x: 70, y: 270, s: 1.7 }, { x: 330, y: 272, s: 1.72 }, { x: 20, y: 296, s: 1.95 }, { x: 384, y: 296, s: 1.95 }],
        };
      }
      if (o.mode === 'baggage') {
        back += rect(0, 0, 400, 300, mix(P.cream, P.gray, 0.35), { sw: 0 }) + rect(0, 0, 400, 22, P.white, { sw: 0 }) + line(0, 22, 400, 22) + rep(5, i => rect(20 + i * 80, 8, 50, 6, '#fffbe6', { rx: 3, sw: 1 }));
        back += rect(30, 32, 150, 34, P.yellow, { sw: 1.3, rx: 2 }) + text(105, 47, 'BAGGAGE CLAIM', { size: 10, font: HELV, weight: 700 }) + text(105, 61, `CAROUSEL ${o.belt}`, { size: 8, font: HELV });
        back += rect(250, 30, 120, 66, '#151517', { sw: 1.3, rx: 2 }) + text(256, 41, 'ARRIVALS', { size: 6, fill: P.white, font: HELV, weight: 700, anchor: 'start' }) + rep(5, i => text(256, 53 + i * 9, `${r.pick(['SJU', 'MIA', 'ATL', 'SDQ', 'ORD', 'LAX'])}  ${r.int(1, 9)}`, { size: 5.5, fill: AMBER, font: HELV, anchor: 'start' }));
        back += rect(-2, 100, 404, 90, mix(P.sand, P.white, 0.3), { sw: 1.2 }) + rep(5, i => rect(i * 84 + 6, 108, 70, 50, mix(tail, P.white, 0.6), { sw: 1 }));
        // the chute with its rubber flaps and the carousel
        back += rect(160, 128, 80, 72, P.dark, { sw: 1.3 }) + rep(8, i => rect(162 + i * 9.5, 132, 8, 62, '#2a2826', { sw: 0.6 }));
        back += rect(0, 186, 400, 50, mix(P.concrete, P.white, 0.3), { sw: 0 }) + line(0, 186, 400, 186);
        back += poly([[20, 214], [380, 214], [372, 202], [28, 202]], P.steel, { sw: 1.3 }) + rep(30, i => line(30 + i * 12, 202, 26 + i * 12.2, 214, { sw: 0.7, op: 0.5 })) + rect(20, 214, 360, 26, mix(P.steel, P.dark, 0.25), { sw: 1.3 }) + shade(20, 214, 360, 26, 'vlines', 0.4);
        for (const x of [60, 112, 190, 250, 320]) { const bc = r.pick([P.red, P.navy, P.dark, P.teal, P.plum, P.mustard]); back += rect(x, 192, r.int(22, 30), 14, bc, { sw: 1.1, rx: 2.5 }) + rect(x + 8, 188, 8, 4, 'none', { sw: 1 }); }
        back += rect(0, 240, 400, 60, mix(P.concrete, P.white, 0.3), { sw: 0 }) + line(0, 240, 400, 240) + shade(0, 240, 400, 60, 'tile', 0.25);
        if (has('suitcase')) back += prop('suitcase', 350, 280, 1.5);
        return {
          back, front,
          slots: {
            left: { x: 110, y: 274, s: 1.8 }, center: { x: 200, y: 278, s: 1.85 }, right: { x: 290, y: 274, s: 1.8 },
            'back-left': { x: 70, y: 254, s: 1.55, face: 2 }, 'back-center': { x: 200, y: 256, s: 1.55, face: 2 }, 'back-right': { x: 330, y: 254, s: 1.55, face: 2 },
            'at-carousel': { x: 150, y: 254, s: 1.55, face: 2 }, 'at-carousel-2': { x: 260, y: 254, s: 1.55, face: 2 },
          },
          crowd: [{ x: 20, y: 200, s: 1.25 }, { x: 386, y: 200, s: 1.25 }, { x: 40, y: 250, s: 1.52 }, { x: 110, y: 252, s: 1.53 }, { x: 300, y: 252, s: 1.53 }, { x: 370, y: 254, s: 1.55 }, { x: 60, y: 290, s: 1.9 }, { x: 350, y: 292, s: 1.92 }],
        };
      }
      // the gate: window wall onto the apron, a plane at the jet bridge, seats facing us
      back += sky(c, 0, 20, 400, 130, { skyline: false });
      if (o.airport === 'JFK') back += towers(c, 230, 330, 128, 20, { low: 0.4 });
      else back += water(c, 0, 118, 400, 132) + towers(c, 20, 200, 120, 24, { low: 0.4 });
      back += rect(0, 128, 400, 44, mix(P.gray, ROAD, 0.3), { sw: 0 }) + line(0, 140, 400, 140, { stroke: P.yellow, sw: 1.2, dash: '10 8' });
      // the plane: fuselage, windows, tail with an invented emblem
      back += path('M40 132L40 104Q40 94 54 94L392 94Q404 94 410 100L410 132Z', P.white, { sw: 1.4 }) + rect(40, 118, 370, 5, tail, { sw: 0 }) + rep(22, i => rect(70 + i * 15, 102, 5, 6, '#2f3540', { sw: 0, rx: 2 }));
      back += poly([[330, 94], [372, 40], [396, 40], [380, 94]], tail, { sw: 1.4 }) + circle(378, 64, 7, P.white, { sw: 1 }) + path('M373 67l5 -8l5 8z', tail, { sw: 0 });
      back += rect(130, 132, 6, 10, P.dark, { sw: 0.8 }) + circle(133, 144, 4, P.dark, { sw: 0.8 }) + rect(300, 132, 6, 10, P.dark, { sw: 0.8 }) + circle(303, 144, 4, P.dark, { sw: 0.8 });
      back += rect(-6, 92, 104, 30, mix(P.gray, P.white, 0.3), { sw: 1.3 }) + shade(-6, 92, 104, 30, 'vlines', 0.4) + rect(70, 122, 10, 40, P.steel, { sw: 1 });
      if (ambient(c)) back += rect(200, 140, 40, 16, P.yellow, { sw: 1, rx: 2 }) + rect(204, 143, 12, 8, GLASS, { sw: 0.6 }) + circle(208, 157, 3, P.dark, { sw: 0.6 }) + circle(234, 157, 3, P.dark, { sw: 0.6 });
      // window mullions, ceiling, the wall below the glass
      for (let x = 0; x <= 400; x += 80) back += rect(x - 3, 20, 6, 152, P.steel, { sw: 1 });
      back += line(0, 96, 400, 96, { sw: 1, op: 0.0 });
      back += rect(0, 0, 400, 22, P.white, { sw: 0 }) + line(0, 22, 400, 22) + rep(5, i => rect(20 + i * 80, 8, 50, 6, '#fffbe6', { rx: 3, sw: 1 }));
      back += rect(0, 168, 400, 14, mix(P.steel, P.dark, 0.2), { sw: 1.2 });
      back += rect(0, 182, 400, 118, carpet, { sw: 0 }) + shade(0, 182, 400, 118, 'dots', 0.45) + line(0, 182, 400, 182);
      // the gate sign and the podium
      back += line(40, 22, 40, 30, { sw: 1.2 }) + line(120, 22, 120, 30, { sw: 1.2 }) + rect(20, 30, 120, 40, '#151517', { sw: 1.3, rx: 2 }) + text(46, 59, o.gate, { size: 22, fill: AMBER, font: HELV, weight: 700 }) + text(100, 46, o.dest, { size: fit(o.dest, 60, 7), fill: P.white, font: HELV, weight: 700 }) + text(100, 57, o.airline, { size: fit(o.airline, 60, 5.5), fill: P.white, font: HELV }) + text(100, 66, r.pick(['ON TIME', 'BOARDING', 'DELAYED']), { size: 5.5, fill: '#46c46a', font: HELV });
      back += rect(30, 192, 90, 44, mix(tail, P.dark, 0.2), { sw: 1.3 }) + rect(26, 188, 98, 6, P.steel, { sw: 1.1 }) + rect(54, 176, 24, 13, '#2a2d36', { sw: 1 }) + text(75, 218, `GATE ${o.gate}`, { size: 7, fill: P.white, font: HELV, weight: 700 });
      // a row of connected seats facing us, on its beam
      const xs = [184, 222, 260, 298, 336];
      back += capsule([[164, 224], [356, 224]], 3, P.dark) + capsule([[180, 224], [176, 246]], 2.4, P.dark) + capsule([[340, 224], [344, 246]], 2.4, P.dark);
      for (const x of xs) back += rect(x - 15, 172, 30, 30, '#2e2c2a', { sw: 1.3, rx: 4 }) + rect(x - 16, 199, 32, 8, '#3a3836', { sw: 1.2, rx: 2 }) + rect(x + 16, 192, 3, 14, P.steel, { sw: 0.6 });
      back += rect(372, 186, 14, 50, P.steel, { sw: 1.1, rx: 2 }) + rep(3, i => rect(375, 194 + i * 12, 8, 5, P.dark, { sw: 0.5 }));
      if (has('suitcase')) back += prop('suitcase', 140, 270, 1.5);
      const seat = i => ({ x: xs[i], y: 246, s: 1.5, seat: true, face: 0 });
      return {
        back, front,
        slots: {
          left: { x: 104, y: 284, s: 1.85 }, center: { x: 200, y: 288, s: 1.9 }, right: { x: 296, y: 284, s: 1.85 },
          'back-left': { x: 150, y: 232, s: 1.45 }, 'back-center': { x: 200, y: 228, s: 1.42, face: 2 }, 'back-right': { x: 372, y: 246, s: 1.5 },
          'seat-3': seat(2), 'seat-2': seat(1), 'seat-4': seat(3), 'seat-1': seat(0), 'seat-5': seat(4),
          'behind-desk': { x: 75, y: 232, s: 1.42, cut: 190, face: 0 }, 'at-window': { x: 240, y: 222, s: 1.4, face: 2 },
        },
        crowd: [seat(4), seat(0), { x: 30, y: 250, s: 1.55 }, seat(3), { x: 156, y: 254, s: 1.55 }, { x: 386, y: 260, s: 1.6 }, seat(1), { x: 24, y: 296, s: 1.95 }, { x: 380, y: 296, s: 1.95 }],
      };
    },
  },
});

locations.push(
  // ferries
  { id: 'staten-island-ferry-deck', name: 'Staten Island Ferry, outer deck', hood: 'New York Harbor', borough: 'Manhattan', base: 'ferry-deck',
    opts: { boat: 'si', deck: 'outer', view: 'statue', name: 'THE ISLANDER' }, tags: ['ferry', 'water', 'harbor'] },
  { id: 'staten-island-ferry-cabin', name: 'Staten Island Ferry, main cabin', hood: 'New York Harbor', borough: 'Staten Island', base: 'ferry-deck',
    opts: { boat: 'si', deck: 'cabin', view: 'downtown', name: 'SPIRIT OF THE HARBOR' }, tags: ['ferry', 'water', 'commute'] },
  { id: 'si-ferry-into-st-george', name: 'Ferry pulling into St. George', hood: 'St. George', borough: 'Staten Island', base: 'ferry-deck',
    opts: { boat: 'si', deck: 'outer', view: 'stgeorge', name: 'HARBOR QUEEN' }, tags: ['ferry', 'water'] },
  { id: 'east-river-ferry', name: 'East River ferry under the bridges', hood: 'Dumbo', borough: 'Brooklyn', base: 'ferry-deck',
    opts: { boat: 'nycferry', deck: 'outer', view: 'bridges', name: 'RIVER SPARROW' }, tags: ['ferry', 'water', 'bridge'] },
  { id: 'rockaway-ferry', name: 'Rockaway ferry, open water', hood: 'Rockaway Park', borough: 'Queens', base: 'ferry-deck',
    opts: { boat: 'nycferry', deck: 'outer', view: 'open', name: 'SEA BREEZE' }, tags: ['ferry', 'water', 'beach'] },
  { id: 'astoria-ferry-cabin', name: 'Astoria ferry cabin', hood: 'Astoria', borough: 'Queens', base: 'ferry-deck',
    opts: { boat: 'nycferry', deck: 'cabin', view: 'midtown', name: 'HELL GATE' }, tags: ['ferry', 'water', 'commute'] },
  // cabs
  { id: 'yellow-cab-midtown', name: 'Yellow cab up Sixth Avenue', hood: 'Midtown', borough: 'Manhattan', base: 'cab-backseat',
    opts: { car: 'taxi', outside: 'midtown' }, tags: ['taxi', 'car'] },
  { id: 'green-cab-harlem', name: 'Green cab along Lenox Avenue', hood: 'Harlem', borough: 'Manhattan', base: 'cab-backseat',
    opts: { car: 'boro', outside: 'brownstones' }, tags: ['taxi', 'car'] },
  { id: 'rideshare-van-wyck', name: 'Rideshare on the Van Wyck to JFK', hood: 'South Ozone Park', borough: 'Queens', base: 'cab-backseat',
    opts: { car: 'black', outside: 'highway' }, tags: ['rideshare', 'car', 'airport'] },
  { id: 'car-service-bronx', name: 'Car service home over the Third Avenue Bridge', hood: 'Mott Haven', borough: 'Bronx', base: 'cab-backseat',
    opts: { car: 'livery', outside: 'river' }, tags: ['car-service', 'car'] },
  { id: 'taxi-queensboro-bridge', name: 'Cab across the Queensboro Bridge', hood: 'Long Island City', borough: 'Queens', base: 'cab-backseat',
    opts: { car: 'taxi', outside: 'bridge' }, tags: ['taxi', 'car', 'bridge'] },
  // airports
  { id: 'jfk-terminal-4-gate', name: 'JFK Terminal 4, gate to San Juan', hood: 'JFK Airport', borough: 'Queens', base: 'airport-terminal',
    opts: { airport: 'JFK', terminal: '4', mode: 'gate', gate: 'B32', dest: 'SAN JUAN', airline: 'AERO ISLA', tail: 'blue', carpet: 'navy' }, tags: ['airport', 'travel'] },
  { id: 'lga-terminal-b-gate', name: 'LaGuardia Terminal B gate', hood: 'East Elmhurst', borough: 'Queens', base: 'airport-terminal',
    opts: { airport: 'LGA', terminal: 'B', mode: 'gate', gate: 'D12', dest: 'ATLANTA', airline: 'NORTHSTAR AIR', tail: 'red', carpet: 'gray' }, tags: ['airport', 'travel'] },
  { id: 'jfk-terminal-1-checkin', name: 'JFK Terminal 1 check-in hall', hood: 'JFK Airport', borough: 'Queens', base: 'airport-terminal',
    opts: { airport: 'JFK', terminal: '1', mode: 'checkin', airline: 'PACIFIC CREST', dest: 'SEOUL', tail: 'teal' }, tags: ['airport', 'travel'] },
  { id: 'lga-baggage-claim', name: 'LaGuardia baggage claim', hood: 'East Elmhurst', borough: 'Queens', base: 'airport-terminal',
    opts: { airport: 'LGA', terminal: 'C', mode: 'baggage', belt: '7', tail: 'plum' }, tags: ['airport', 'travel'] },
  { id: 'jfk-terminal-8-checkin', name: 'JFK Terminal 8, Caribbean flights', hood: 'JFK Airport', borough: 'Queens', base: 'airport-terminal',
    opts: { airport: 'JFK', terminal: '8', mode: 'checkin', airline: 'SOL AIRWAYS', dest: 'KINGSTON', tail: 'mustard' }, tags: ['airport', 'travel'] },
);

// ============================================================================
// halls, bikes, garages
const HOUR = { late: 2.6, dawn: 5.9, morning: 8.75, midday: 12.4, afternoon: 15.8, dusk: 18.5, night: 22.2 };
function clockFace(c, x, y, rr, rim = P.dark, face = P.white) {
  const h = HOUR[c.t], ma = (h % 1) * 2 * Math.PI, ha = ((h % 12) / 12) * 2 * Math.PI;
  let s = circle(x, y, rr + 2, rim, { sw: 1.2 }) + circle(x, y, rr, face, { sw: 1 });
  for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; s += line(x + Math.sin(a) * rr * 0.78, y - Math.cos(a) * rr * 0.78, x + Math.sin(a) * rr * 0.9, y - Math.cos(a) * rr * 0.9, { sw: 0.8 }); }
  return s + line(x, y, x + Math.sin(ha) * rr * 0.5, y - Math.cos(ha) * rr * 0.5, { sw: 1.8 }) + line(x, y, x + Math.sin(ma) * rr * 0.76, y - Math.cos(ma) * rr * 0.76, { sw: 1 });
}
// a departures board: rows of time, destination, track and status in amber
function trainBoard(c, x, y, w, rows, dests, head = 'DEPARTURES') {
  const r = c.r;
  let s = rect(x, y, w, 14 + rows * 10, '#151517', { sw: 1.4, rx: 2 }) + text(x + 6, y + 10, head, { size: 6.5, fill: P.white, font: HELV, weight: 700, anchor: 'start' }) + text(x + w - 6, y + 10, 'TRACK', { size: 5.5, fill: P.white, font: HELV, anchor: 'end' });
  for (let i = 0; i < rows; i++) {
    const yy = y + 22 + i * 10, d = dests[i % dests.length];
    s += text(x + 6, yy, `${r.int(5, 11)}:${r.pick(['02', '14', '27', '38', '49', '53'])}`, { size: 5.6, fill: AMBER, font: HELV, anchor: 'start' }) + text(x + 34, yy, d, { size: fit(d, w - 90, 5.6), fill: AMBER, font: HELV, anchor: 'start' })
      + text(x + w - 40, yy, r.chance(0.2) ? 'LATE' : 'ON TIME', { size: 5, fill: r.chance(0.2) ? LED : '#46c46a', font: HELV, anchor: 'start' }) + text(x + w - 6, yy, String(r.int(11, 42)), { size: 5.6, fill: AMBER, font: HELV, anchor: 'end' });
  }
  return s;
}
// a bike-share bike seen from the side, wheels on (x,y), front wheel to the right
function shareBike(x, y, s, col) {
  return scaled(x, y, s, () => {
    let t = '';
    for (const wx of [-26, 30]) t += circle(wx, -17, 16, 'none', { sw: 3.2 }) + circle(wx, -17, 2.4, P.steel, { sw: 0.8 }) + rep(6, a => line(wx, -17, wx + Math.cos(a * 1.05) * 14, -17 + Math.sin(a * 1.05) * 14, { sw: 0.5, op: 0.45 }));
    t += path('M-46 -22A20 20 0 0 1 -12 -36', 'none', { sw: 2 }) + path('M16 -36A20 20 0 0 1 48 -26', 'none', { sw: 2 });
    t += capsule([[-26, -17], [2, -14], [16, -38], [24, -56]], 4.6, col) + capsule([[2, -14], [-6, -44]], 3.4, col) + capsule([[24, -56], [30, -17]], 2.6, P.steel);
    t += rect(-15, -50, 16, 5, P.dark, { rx: 2 }) + capsule([[24, -56], [20, -62], [12, -63]], 2.2, P.dark) + rect(26, -62, 16, 11, P.dark, { rx: 1.5, sw: 1 }) + shade(26, -62, 16, 11, 'cross', 0.8);
    return t + rect(-6, -36, 12, 8, col, { sw: 0.9, rx: 1 }) + circle(2, -14, 4, P.steel, { sw: 1 });
  });
}
// a car seen from the front, wheels on y, centred on x; 92 x 64 at s = 1
function carFront(c, x, y, s, col) {
  return scaled(x, y, s, () => {
    let t = rect(-40, -10, 14, 12, '#2b2a28', { rx: 3 }) + rect(26, -10, 14, 12, '#2b2a28', { rx: 3 });
    t += path('M-46 -8L-46 -30Q-46 -36 -40 -37L-30 -38L-22 -58Q-20 -62 -14 -62L14 -62Q20 -62 22 -58L30 -38L40 -37Q46 -36 46 -30L46 -8Z', col, { sw: 1.4 });
    t += poly([[-20, -40], [-14, -57], [14, -57], [20, -40]], c.dark ? mix(P.navy, P.slate, 0.4) : GLASS, { sw: 1.1 }) + rect(-16, -28, 32, 10, mix(col, INK, 0.5), { sw: 1, rx: 2 }) + shade(-16, -28, 32, 10, 'vlines', 0.7);
    t += rect(-42, -30, 16, 7, P.white, { sw: 1, rx: 2 }) + rect(26, -30, 16, 7, P.white, { sw: 1, rx: 2 }) + rect(-46, -14, 92, 6, P.gray, { sw: 1.1, rx: 2 }) + rect(-10, -14, 20, 6, P.white, { sw: 0.8 });
    return t + rect(-51, -40, 6, 5, col, { sw: 1, rx: 1.5 }) + rect(45, -40, 6, 5, col, { sw: 1, rx: 1.5 });
  });
}
const CARCOLS = [P.slate, P.navy, P.white, P.gray, P.brick, P.teal, '#3a3d44', P.sand, P.steel, P.red];

Object.assign(bases, {
  // ---- 10. the big hall of a station or terminal --------------------------------------------------
  // opts: style (arch|skylight|low|terminal), name, dests, view (for terminal), booth, shops
  'train-hall': {
    label: 'Train hall or terminal concourse',
    draw(c) {
      c.noTint = true;
      const o = def(c, { style: 'arch', wall: 'cream', kiosk: 'red', name: 'MAIN CONCOURSE', dests: ['NEW HAVEN', 'STAMFORD', 'CROTON-HARMON', 'POUGHKEEPSIE', 'WASSAIC', 'NORTH WHITE PLAINS'], view: 'statue', booth: null, shops: ['NEWS', 'PRETZELS'] });
      const r = c.r, st = o.style, booth = o.booth ?? st === 'arch';
      let back = '', front = '';
      const slots = {
        left: { x: 104, y: 280, s: 1.85 }, center: { x: 200, y: 284, s: 1.9 }, right: { x: 296, y: 280, s: 1.85 },
        'back-left': { x: 80, y: 242, s: 1.4 }, 'back-center': { x: 150, y: 244, s: 1.42 }, 'back-right': { x: 320, y: 242, s: 1.4 },
      };
      if (st === 'arch') {
        // Beaux-Arts: a starry teal vault, three great arched windows, the board over the ticket windows
        back += rect(0, 0, 400, 300, mix(P.sand, P.cream, 0.4), { sw: 0 }) + shade(0, 0, 400, 236, 'brick', 0.15);
        back += rect(0, 0, 400, 34, mix(P.teal, P.sea, 0.35), { sw: 1.2 }) + rep(24, i => circle(r.range(4, 396), r.range(4, 30), 1.2, P.yellow, { sw: 0 })) + path(`M40 10L80 22L120 14L160 26M240 8L290 20L340 12`, 'none', { stroke: P.mustard, sw: 0.8, op: 0.7 });
        for (const wx of [30, 150, 270]) {
          const sh = path(`M${wx} 160L${wx} 80A50 50 0 0 1 ${wx + 100} 80L${wx + 100} 160Z`, '#fff', { sw: 0 });
          back += c.clip(sh, sky(c, wx, 30, 100, 130, { skyline: false })) + path(`M${wx} 160L${wx} 80A50 50 0 0 1 ${wx + 100} 80L${wx + 100} 160Z`, 'none', { sw: 2 });
          for (let k = 1; k < 4; k++) back += line(wx + k * 25, 34 + (k === 2 ? 0 : 8), wx + k * 25, 160, { sw: 1, op: 0.7 });
          for (const y of [80, 106, 133]) back += line(wx, y, wx + 100, y, { sw: 1, op: 0.7 });
          if (!c.dark && !c.dim) back += poly([[wx + 10, 80], [wx + 90, 80], [wx + 150, 236], [wx + 70, 236]], P.white, { sw: 0, op: 0.12 });
        }
        back += rect(0, 160, 400, 10, mix(P.sand, P.dark, 0.15), { sw: 1.2 }) + trainBoard(c, 92, 174, 96, 3, o.dests) + trainBoard(c, 212, 174, 96, 3, o.dests.slice(2).concat(o.dests.slice(0, 2)), 'TRAINS');
        for (const tx of [10, 50, 330, 370]) back += path(`M${tx} 236L${tx} 192A14 14 0 0 1 ${tx + 28} 192L${tx + 28} 236Z`, mix(P.mustard, P.wood, 0.4), { sw: 1.2 }) + shade(tx + 4, 186, 20, 30, 'vlines', 0.8);
        back += text(70, 186, 'TICKETS', { size: 6, font: 'Georgia,serif', weight: 700 }) + text(350, 186, 'TICKETS', { size: 6, font: 'Georgia,serif', weight: 700 });
        back += rect(0, 236, 400, 64, mix(P.sand, P.white, 0.45), { sw: 0 }) + line(0, 236, 400, 236) + shade(0, 236, 400, 64, 'tile', 0.2);
        if (booth) {
          // the information booth with its four-faced clock
          back += rect(152, 204, 96, 40, mix(P.mustard, P.wood, 0.35), { sw: 1.4, rx: 3 }) + rect(156, 208, 88, 14, mix(P.sky, P.white, 0.4), { sw: 1 }) + rect(148, 198, 104, 7, mix(P.mustard, P.dark, 0.3), { sw: 1.2 });
          back += rect(196, 176, 8, 22, P.mustard, { sw: 1 }) + clockFace(c, 190, 168, 10, P.mustard, P.white) + clockFace(c, 210, 168, 10, P.mustard, P.white) + circle(200, 152, 5, P.mustard, { sw: 1 });
          front += rect(152, 222, 96, 22, mix(P.mustard, P.wood, 0.35), { sw: 1.4 }) + text(200, 236, 'INFORMATION', { size: 6, font: 'Georgia,serif', weight: 700 });
          slots['at-booth'] = { x: 200, y: 240, s: 1.32, cut: 222, face: 0 };
          slots['back-center'] = { x: 120, y: 244, s: 1.42 };
        }
        if (o.name) back += text(200, 152, '', {});
      } else if (st === 'skylight') {
        // a modern hall under a skylight on white steel trusses, a big hanging clock
        back += sky(c, 0, 0, 400, 140, { skyline: false });
        for (let x = -40; x < 440; x += 70) back += path(`M${x} 140Q${x + 35} 20 ${x + 70} 140`, 'none', { stroke: P.white, sw: 5 }) + path(`M${x} 140Q${x + 35} 20 ${x + 70} 140`, 'none', { sw: 1 });
        back += rep(6, i => line(0, 24 + i * 20, 400, 24 + i * 20, { stroke: P.white, sw: 2 }));
        back += rect(0, 140, 400, 96, mix(P.white, P.gray, 0.25), { sw: 1.3 }) + rep(10, i => line(i * 40 + 20, 140, i * 40 + 20, 236, { sw: 0.8, op: 0.3 }));
        back += trainBoard(c, 40, 160, 160, 4, o.dests) + trainBoard(c, 210, 160, 150, 4, o.dests.slice().reverse(), 'ARRIVALS');
        back += line(200, 0, 200, 70, { sw: 1.4 }) + clockFace(c, 200, 92, 22, '#151517', P.white);
        back += rect(0, 236, 400, 64, mix(P.gray, P.white, 0.5), { sw: 0 }) + line(0, 236, 400, 236) + shade(0, 236, 400, 64, 'tile', 0.2);
        if (o.name) back += text(200, 152, o.name, { size: 7, font: HELV, weight: 700, ls: 2, fill: P.slate });
      } else if (st === 'low') {
        // a low concourse: tube lights, the board, track stairs and a kiosk
        back += rect(0, 0, 400, 300, { cream: mix(P.cream, P.gray, 0.4), sage: mix(P.sage, P.cream, 0.4), blue: mix(P.sky, P.gray, 0.4) }[o.wall] || o.wall, { sw: 0 }) + shade(0, 56, 400, 180, 'tile', 0.3);
        back += rect(0, 0, 400, 56, mix(P.gray, P.dark, 0.25), { sw: 1.3 }) + shade(0, 0, 400, 56, 'hlines', 0.4) + rep(5, i => rect(12 + i * 80, 46, 60, 6, '#fffbe6', { rx: 3, sw: 1 }));
        back += trainBoard(c, 30, 64, 340, 5, o.dests);
        for (const [tx, n] of [[30, r.int(13, 21)], [250, r.int(14, 21) + 2]]) {
          back += rect(tx, 140, 120, 96, mix(P.dark, P.slate, 0.3), { sw: 1.3 }) + rect(tx, 130, 120, 14, '#151517', { sw: 1.2 }) + text(tx + 60, 140.5, `TRACK ${n}`, { size: 8, fill: P.white, font: HELV, weight: 700 });
          for (let k = 0; k < 6; k++) back += line(tx + 6, 150 + k * 14, tx + 114, 150 + k * 14, { stroke: P.steel, sw: 1.4 });
          back += capsule([[tx + 4, 236], [tx + 4, 160]], 2.6, P.steel) + capsule([[tx + 116, 236], [tx + 116, 160]], 2.6, P.steel);
        }
        back += rect(160, 160, 80, 76, colOf(TRIMS, o.kiosk), { sw: 1.3 }) + rect(160, 150, 80, 14, P.yellow, { sw: 1.2 }) + text(200, 160.5, o.shops[0], { size: 7.5, font: HELV, weight: 700 }) + rep(3, i => rect(166 + i * 24, 172, 18, 26, r.pick([P.sky, P.rose, P.cream, P.sage]), { sw: 0.8 })) + rect(164, 206, 72, 30, mix(P.wood, P.dark, 0.2), { sw: 1.1 });
        back += rect(0, 236, 400, 64, mix(P.concrete, P.gray, 0.3), { sw: 0 }) + line(0, 236, 400, 236) + shade(0, 236, 400, 64, 'smalltile', 0.25);
        slots['behind-kiosk'] = { x: 200, y: 236, s: 1.32, cut: 206, face: 0 };
        slots['back-center'] = { x: 200, y: 252, s: 1.5 };
        slots['at-track-stairs'] = { x: 90, y: 240, s: 1.4, face: 2 };
      } else {
        // a ferry terminal: a wall of glass onto the harbour, the next-boat clock, benches facing us
        back += rect(0, 0, 400, 300, mix(P.white, P.gray, 0.3), { sw: 0 });
        back += sky(c, 0, 30, 400, 110, { skyline: false }) + water(c, 0, 140, 400, 200) + harbourView(c, o.view, 141);
        for (let x = 0; x <= 400; x += 50) back += rect(x - 2, 30, 4, 170, P.steel, { sw: 0.8 });
        back += line(0, 110, 400, 110, { stroke: P.steel, sw: 2.4 }) + rect(0, 0, 400, 30, mix(P.white, P.gray, 0.2), { sw: 1.2 }) + rep(5, i => rect(20 + i * 80, 12, 50, 6, '#fffbe6', { rx: 3, sw: 1 }));
        back += rect(130, 40, 140, 30, '#151517', { sw: 1.4, rx: 2 }) + text(200, 52, 'NEXT BOAT', { size: 7, fill: P.white, font: HELV, weight: 700 }) + text(200, 65, `${r.int(1, 11)}:${r.pick(['00', '15', '30', '45'])}`, { size: 10, fill: AMBER, font: HELV, weight: 700 });
        back += rect(0, 200, 400, 100, mix(P.concrete, P.white, 0.35), { sw: 0 }) + line(0, 200, 400, 200) + shade(0, 200, 400, 100, 'tile', 0.2);
        back += rect(0, 196, 400, 6, P.steel, { sw: 1.1 });
        // a long bench with its back to the glass
        const bc = mix(P.orange, P.mustard, 0.3);
        back += rect(60, 196, 280, 26, bc, { sw: 1.3, rx: 3 }) + shade(60, 196, 280, 26, 'hlines', 0.4) + rect(56, 222, 288, 8, mix(bc, P.white, 0.2), { sw: 1.2, rx: 2 }) + rect(60, 230, 280, 18, P.steel, { sw: 1.1 });
        const xs = [88, 144, 200, 256, 312];
        xs.forEach((x, i) => { slots['bench-' + (i + 1)] = { x, y: 272, s: 1.55, seat: true, face: 0 }; });
        slots['back-left'] = { x: 30, y: 230, s: 1.4 }; slots['back-center'] = { x: 200, y: 214, s: 1.3, face: 2 }; slots['back-right'] = { x: 370, y: 230, s: 1.4 };
        slots.left = { x: 110, y: 290, s: 1.9 }; slots.center = { x: 200, y: 294, s: 1.95 }; slots.right = { x: 290, y: 290, s: 1.9 };
        if (o.name) back += rect(20, 40, 90, 18, P.white, { sw: 1 }) + text(65, 52, o.name, { size: fit(o.name, 84, 7), font: HELV, weight: 700 });
      }
      if (st === 'arch' && o.name) back += rect(150, 36, 100, 14, P.white, { sw: 1 }) + text(200, 46, o.name, { size: fit(o.name, 94, 7), font: 'Georgia,serif', weight: 700 });
      const crowd = st === 'terminal'
        ? [{ x: 30, y: 220, s: 1.35 }, { x: 370, y: 222, s: 1.35 }, { ...slots['bench-1'] }, { ...slots['bench-5'] }, { x: 150, y: 214, s: 1.3 }, { ...slots['bench-3'] }, { x: 24, y: 296, s: 2 }, { x: 384, y: 296, s: 2 }, { ...slots['bench-2'] }]
        : [{ x: 40, y: 240, s: 1.38 }, { x: 360, y: 240, s: 1.38 }, { x: 250, y: 244, s: 1.42 }, { x: 110, y: 246, s: 1.44 }, { x: 290, y: 252, s: 1.5 }, { x: 60, y: 266, s: 1.7 }, { x: 340, y: 268, s: 1.72 }, { x: 150, y: 262, s: 1.66 }, { x: 18, y: 296, s: 2 }, { x: 386, y: 296, s: 2 }];
      return { back, front, slots, crowd };
    },
  },

  // ---- 11. a bike-share dock in the parking lane, a green bike lane in front -----------------------
  // opts: hood (brownstones|tenements|towers|waterfront), dock (colour), wall, view (waterfront), docked (0-5)
  'bike-share-dock': {
    label: 'Bike-share dock and bike lane',
    draw(c) {
      const o = def(c, { hood: 'brownstones', dock: 'blue', wall: r => r.pick(Object.keys(BRICKS)), view: 'downtown', docked: 4, shops: r => [r.pick(SHOPS), r.pick(SHOPS)] });
      const r = c.r, dc = colOf(TRIMS, o.dock) || P.blue;
      let back = sky(c, 0, 0, 400, 182, { skyline: false }), front = '';
      if (o.hood === 'brownstones') {
        for (const [x, w, col] of [[-20, 150, mix(P.brick, P.dark, 0.35)], [130, 140, mix(P.rust, P.dark, 0.3)], [270, 150, mix(P.brick, P.dark, 0.3)]]) {
          back += facade(c, x, 20, w, 178, col, { ww: 20, wh: 30, top: 16, litBelow: 80, pat: 'hatch', op: 0.15 });
          back += poly([[x + w * 0.3, 178], [x + w * 0.3 + 14, 130], [x + w * 0.3 + 48, 130], [x + w * 0.3 + 62, 178]], mix(col, P.sand, 0.3), { sw: 1.2 }) + rect(x + w * 0.3 + 18, 92, 26, 38, P.woodDark, { sw: 1.2 });
        }
      } else if (o.hood === 'tenements') {
        back += facade(c, -10, 10, 210, 140, colOf(BRICKS, o.wall), { litBelow: 90 }) + facade(c, 200, 20, 220, 140, mix(P.sand, P.brick, 0.3), { litBelow: 90 });
        back += shopfront(c, -6, 206, 116, 178, o.shops[0]) + shopfront(c, 200, 206, 116, 178, o.shops[1]);
      } else if (o.hood === 'towers') {
        for (const [x, w, top] of [[-10, 140, -10], [130, 120, 20], [250, 160, -20]]) {
          back += rect(x, top, w, 178 - top, mix(P.sky, P.slate, 0.45), { sw: 1.3 });
          for (let gx = x + 10; gx < x + w; gx += 14) back += line(gx, top, gx, 178, { sw: 0.7, op: 0.5 });
          for (let gy = top + 12; gy < 178; gy += 12) back += line(x, gy, x + w, gy, { sw: 0.7, op: 0.5 });
          if (c.dark) back += rep(8, () => rect(x + r.int(2, w / 14 - 1) * 14 - 12, top + r.int(1, (178 - top) / 12 - 1) * 12 + 2, 12, 9, P.glow, { sw: 0 }));
        }
        back += rect(0, 150, 400, 28, mix(P.slate, P.dark, 0.3), { sw: 1.2 }) + rect(0, 156, 400, 16, c.dark ? WARM : GLASS, { sw: 0.8, op: 0.8 });
      } else {
        back += water(c, 0, 120, 400, 168) + harbourView(c, o.view, 121);
        back += rect(0, 162, 400, 16, mix(P.concrete, P.sand, 0.3), { sw: 1.2 }) + capsule([[-4, 150], [404, 150]], 2.4, P.dark) + rep(21, i => line(i * 20, 150, i * 20, 166, { sw: 1.2 }));
        for (const lx of [60, 340]) back += lamp(c, lx, 178, 120, lx < 200 ? 1 : -1);
      }
      // the sidewalk, the curb, the dock in the parking lane, the green lane
      back += rect(0, 178, 400, 44, P.concrete, { sw: 0 }) + line(0, 178, 400, 178) + rep(8, i => line(20 + i * 56, 179, 8 + i * 56, 222, { sw: 0.8, op: 0.4 })) + rect(-2, 222, 404, 5, mix(P.concrete, P.white, 0.45), { sw: 1.2 });
      back += rect(0, 227, 400, 37, ROAD, { sw: 0 }) + shade(0, 227, 400, 37, 'dots', 0.35);
      back += rect(-4, 254, 334, 8, mix(P.steel, P.dark, 0.3), { sw: 1.2, rx: 2 });
      const kx = 330;
      back += rect(kx, 140, 46, 118, dc, { sw: 1.4, rx: 3 }) + rect(kx + 5, 148, 36, 46, P.white, { sw: 1 }) + path(`M${kx + 8} 160h12v10h10v14M${kx + 12} 152v40M${kx + 26} 156l8 30`, 'none', { sw: 0.9, op: 0.6 }) + circle(kx + 22, 176, 2, P.red, { sw: 0.6 });
      const scr = rect(kx + 11, 204, 24, 14, c.dark ? P.glow : mix(P.sky, P.white, 0.4), { sw: 0 });
      back += rect(kx + 9, 202, 28, 18, '#1d1d1f', { sw: 1 }) + scr + rect(kx + 15, 224, 16, 6, P.dark, { sw: 0.8, rx: 1 }) + text(kx + 23, 244, 'BIKE', { size: 7, fill: P.white, font: HELV, weight: 700 }) + text(kx + 23, 252, 'SHARE', { size: 6, fill: P.white, font: HELV });
      if (c.dark) c.lit(scr);
      [30, 106, 182, 258].forEach((x, i) => {
        if (i < o.docked) back += shareBike(x, 258, 0.92, dc);
        back += rect(x + 38, 222, 9, 36, mix(P.steel, P.dark, 0.25), { sw: 1.2, rx: 2 }) + circle(x + 42.5, 230, 2, i < o.docked ? '#46c46a' : P.red, { sw: 0.7 });
      });
      back += rect(0, 264, 400, 36, mix(P.green, ROAD, 0.35), { sw: 0 }) + shade(0, 264, 400, 36, 'dots', 0.3) + line(0, 264, 400, 264, { stroke: P.white, sw: 2.2, dash: '14 8' });
      back += g(circle(330, 288, 6, 'none', { stroke: P.white, sw: 1.8 }) + circle(350, 288, 6, 'none', { stroke: P.white, sw: 1.8 }) + path('M330 288L338 279L348 279L350 288M338 279L340 288', 'none', { stroke: P.white, sw: 1.6 }) + circle(339, 273, 2.4, P.white, { sw: 0 }), { op: 0.85 });
      back += ground(c, 184, 296);
      front += precip(c);
      return {
        back, front,
        slots: {
          left: { x: 100, y: 286, s: 1.85 }, center: { x: 200, y: 288, s: 1.9 }, right: { x: 290, y: 286, s: 1.85 },
          'back-left': { x: 80, y: 212, s: 1.38 }, 'back-center': { x: 200, y: 214, s: 1.4 }, 'back-right': { x: 296, y: 212, s: 1.38 },
          'at-dock': { x: 160, y: 266, s: 1.6, face: -1 }, 'at-kiosk': { x: 316, y: 268, s: 1.6, face: 1 },
        },
        crowd: [{ x: 30, y: 200, s: 1.3 }, { x: 370, y: 202, s: 1.3 }, { x: 140, y: 208, s: 1.35 }, { x: 250, y: 210, s: 1.36 }, { x: 40, y: 270, s: 1.65 }, { x: 236, y: 270, s: 1.65 }, { x: 20, y: 296, s: 1.95 }, { x: 384, y: 296, s: 1.95 }],
      };
    },
  },

  // ---- 12. a parking garage: a level of a deck, an underground level, the roof, or a Manhattan stacker -----
  // opts: style (deck|underground|rooftop|stacker), level, color, name, rates
  'parking-garage': {
    label: 'Parking garage',
    draw(c) {
      const o = def(c, { style: 'deck', level: r => 'P' + r.int(1, 4), color: r => r.pick(['blue', 'green', 'red', 'mustard', 'plum', 'teal']), name: 'PUBLIC PARKING', rates: ['1/2 HR $19', '1 HR $26', '24 HR $54'] });
      const r = c.r, st = o.style, lc = colOf(TRIMS, o.color) || P.blue, under = st === 'underground';
      if (st !== 'rooftop') c.noTint = true;
      let back = '', front = '';
      const conc = mix(P.concrete, P.gray, 0.35);
      if (st === 'rooftop') {
        back += sky(c, 0, 0, 400, 170, { skyline: false }) + towers(c, -10, 410, 160, 70, { low: 0.2, minW: 18, maxW: 40 });
        back += rect(0, 150, 400, 28, conc, { sw: 1.3 }) + rect(0, 150, 400, 6, lc, { sw: 1 }) + text(70, 172, `ROOF ${o.level}`, { size: 9, fill: P.white, font: HELV, weight: 700 });
        for (const lx of [90, 310]) back += lamp(c, lx, 178, 150, lx < 200 ? 1 : -1);
        back += rect(240, 104, 120, 28, P.white, { sw: 1.3 }) + text(300, 122, o.name, { size: fit(o.name, 110, 10), fill: lc, font: HELV, weight: 700 }) + capsule([[260, 132], [260, 150]], 2, P.steel) + capsule([[340, 132], [340, 150]], 2, P.steel);
      } else {
        // the deck above: beams, lights; pipes underground
        back += rect(0, 0, 400, 300, under ? mix(conc, P.dark, 0.15) : conc, { sw: 0 });
        back += rect(0, 0, 400, 54, mix(conc, P.dark, 0.2), { sw: 1.2 }) + rep(5, i => rect(i * 90 - 10, 30, 30, 26, mix(conc, P.dark, 0.3), { sw: 1.1 }));
        for (const x of [60, 200, 340]) back += rect(x - 26, 46, 52, 6, under ? '#ffe3a0' : '#fffbe6', { sw: 1, rx: 2 });
        if (under) back += capsule([[-4, 22], [404, 22]], 4, P.red) + capsule([[-4, 12], [404, 12]], 3, P.steel) + rep(4, i => rect(40 + i * 100, 20, 6, 8, P.red, { sw: 0.8 }));
        if (st === 'deck') {
          // the open side: a parapet with the street beyond
          back += c.clip(rect(0, 60, 400, 92, '#fff', { sw: 0 }), sky(c, 0, 60, 400, 92, { skyline: false }) + towers(c, -10, 410, 152, 60, { low: 0.3, minW: 20, maxW: 40 }));
          back += rect(0, 54, 400, 8, mix(conc, P.dark, 0.2), { sw: 1 }) + rep(6, i => rect(i * 80 - 6, 54, 12, 100, conc, { sw: 1.1 }));
        } else {
          back += rect(0, 54, 400, 100, mix(conc, P.white, 0.1), { sw: 0 }) + shade(0, 54, 400, 100, 'brick', 0.15);
          back += rect(0, 92, 400, 18, lc, { sw: 1.2 }) + text(200, 106, `LEVEL ${o.level}`, { size: 12, fill: P.white, font: HELV, weight: 700, ls: 2 });
        }
        back += rect(0, 150, 400, 30, mix(conc, P.white, 0.15), { sw: 1.2 }) + rect(0, 150, 400, 10, lc, { sw: 1 });
      }
      // elevator door and pay station at the side
      if (st !== 'stacker') {
        back += rect(12, 92, 50, 88, P.steel, { sw: 1.3 }) + line(37, 96, 37, 180, { sw: 1.2 }) + rect(14, 76, 46, 14, lc, { sw: 1.1 }) + text(37, 86, 'ELEVATOR', { size: 6, fill: P.white, font: HELV, weight: 700 });
        back += rect(352, 120, 30, 60, mix(P.steel, P.navy, 0.2), { sw: 1.3, rx: 2 }) + rect(356, 126, 22, 14, '#1d1d1f', { sw: 0.8 }) + rect(358, 128, 18, 10, mix(P.sky, P.white, 0.3), { sw: 0 }) + rect(360, 146, 14, 4, P.dark, { sw: 0.6 }) + text(367, 162, 'PAY', { size: 6, fill: P.white, font: HELV, weight: 700 });
      }
      // the floor and stall lines
      back += rect(0, 178, 400, 122, mix(conc, P.dark, 0.1), { sw: 0 }) + line(0, 178, 400, 178) + shade(0, 178, 400, 122, 'dots', 0.3);
      for (let x = 70; x < 380; x += 70) back += line(x, 180, x - 10, 232, { stroke: P.white, sw: 2.2 });
      back += ellipse(r.range(80, 320), 262, 26, 4, '#2a2826', { sw: 0, op: 0.4 });
      back += g(path('M250 284L300 284L300 278L314 288L300 298L300 292L250 292Z', P.white, { sw: 0 }), { op: 0.8 }) + text(220, 294, 'EXIT', { size: 10, fill: P.white, font: HELV, weight: 700, op: 0.8 });
      let slots = {
        left: { x: 104, y: 282, s: 1.85 }, center: { x: 200, y: 286, s: 1.9 }, right: { x: 300, y: 282, s: 1.85 },
        'back-left': { x: 66, y: 246, s: 1.5 }, 'back-center': { x: 172, y: 248, s: 1.5 }, 'back-right': { x: 274, y: 246, s: 1.5 },
        'by-car': { x: 240, y: 248, s: 1.5 }, 'at-pay-station': { x: 344, y: 196, s: 1.25, face: 1 },
      };
      if (st === 'stacker') {
        // car lifts: cars on raised platforms over cars below; the attendant's booth with the key board
        for (const x of [180, 300]) {
          back += capsule([[x - 54, 178], [x - 54, 60]], 4, lc) + capsule([[x + 54, 178], [x + 54, 60]], 4, lc) + rect(x - 58, 116, 116, 8, lc, { sw: 1.2 }) + shade(x - 58, 116, 116, 8, 'cross', 0.6);
          back += carFront(c, x, 114, 0.9, r.pick(CARCOLS)) + carFront(c, x, 232, 1.05, r.pick(CARCOLS));
        }
        back += rect(10, 96, 84, 140, mix(P.white, P.gray, 0.3), { sw: 1.3 }) + rect(16, 104, 72, 50, mix(P.sky, P.white, 0.4), { sw: 1.1 }) + rect(10, 84, 84, 14, P.dark, { sw: 1.2 }) + text(52, 94, 'CASHIER', { size: 6.5, fill: P.white, font: HELV, weight: 700 });
        back += rect(20, 160, 36, 30, mix(P.wood, P.dark, 0.2), { sw: 1 }) + rep(12, i => circle(25 + (i % 4) * 9, 166 + ((i / 4) | 0) * 9, 1.2, P.steel, { sw: 0.4 }));
        front += rect(10, 154, 84, 82, mix(P.white, P.gray, 0.3), { sw: 1.3 }) + rect(10, 154, 84, 6, P.steel, { sw: 1 }) + rect(24, 180, 56, 34, P.white, { sw: 1 }) + rep(o.rates.length, i => text(52, 190 + i * 9, o.rates[i], { size: 5.5, font: HELV, weight: 700, fill: i ? INK : P.red }));
        slots['in-booth'] = { x: 52, y: 236, s: 1.3, cut: 154, face: 0 };
        slots['back-left'] = { x: 120, y: 246, s: 1.5 };
      } else {
        // a row of parked cars nose out between the stall lines
        [[40, 0.95], [110, 1], [250, 1], [320, 0.98]].forEach(([x, s], i) => { if (!(i === 2 && r.chance(0.35))) back += carFront(c, x, 236, s, r.pick(CARCOLS)); });
      }
      // painted columns in front
      for (const x of [16, 384]) front += rect(x - 12, st === 'rooftop' ? 150 : 46, 24, 254, conc, { sw: 1.4 }) + rect(x - 12, 190, 24, 22, lc, { sw: 1.1 }) + text(x, 205, o.level, { size: 9, fill: P.white, font: HELV, weight: 700 });
      if (st === 'rooftop') front += precip(c);
      return {
        back, front, slots,
        crowd: [{ x: 60, y: 194, s: 1.2 }, { x: 330, y: 196, s: 1.22 }, { x: 180, y: 244, s: 1.48 }, { x: 140, y: 252, s: 1.52 }, { x: 290, y: 254, s: 1.54 }, { x: 50, y: 290, s: 1.9 }, { x: 350, y: 292, s: 1.92 }],
      };
    },
  },
});

locations.push(
  // halls
  { id: 'grand-central-main-concourse', name: 'Grand Central main concourse', hood: 'Midtown East', borough: 'Manhattan', base: 'train-hall',
    opts: { style: 'arch', name: 'GRAND CENTRAL', dests: ['NEW HAVEN', 'STAMFORD', 'CROTON-HARMON', 'POUGHKEEPSIE', 'WASSAIC'] }, tags: ['train', 'station', 'landmark'] },
  { id: 'moynihan-train-hall', name: 'Moynihan Train Hall', hood: 'Midtown West', borough: 'Manhattan', base: 'train-hall',
    opts: { style: 'skylight', name: 'MOYNIHAN TRAIN HALL', dests: ['PHILADELPHIA', 'WASHINGTON', 'BOSTON', 'ALBANY', 'RONKONKOMA', 'MONTAUK'] }, tags: ['train', 'station'] },
  { id: 'penn-station-lirr-concourse', name: 'Penn Station LIRR concourse', hood: 'Midtown West', borough: 'Manhattan', base: 'train-hall',
    opts: { style: 'low', name: 'LIRR', dests: ['BABYLON', 'PORT WASHINGTON', 'HEMPSTEAD', 'RONKONKOMA', 'FAR ROCKAWAY', 'LONG BEACH'], wall: 'blue', kiosk: 'red', shops: ['NEWS', 'PRETZELS'] }, tags: ['train', 'station', 'commute'] },
  { id: 'jamaica-station-concourse', name: 'Jamaica Station concourse', hood: 'Jamaica', borough: 'Queens', base: 'train-hall',
    opts: { style: 'low', name: 'JAMAICA', wall: 'sage', kiosk: 'teal', dests: ['ATLANTIC TERMINAL', 'PENN STATION', 'GRAND CENTRAL', 'BABYLON', 'HUNTINGTON', 'OYSTER BAY'], shops: ['COFFEE'] }, tags: ['train', 'station', 'transfer'] },
  { id: 'st-george-ferry-terminal', name: 'St. George Ferry Terminal waiting room', hood: 'St. George', borough: 'Staten Island', base: 'train-hall',
    opts: { style: 'terminal', name: 'ST. GEORGE', view: 'downtown' }, tags: ['ferry', 'terminal', 'water'] },
  { id: 'whitehall-ferry-terminal', name: 'Whitehall Ferry Terminal', hood: 'South Ferry', borough: 'Manhattan', base: 'train-hall',
    opts: { style: 'terminal', name: 'WHITEHALL', view: 'statue' }, tags: ['ferry', 'terminal', 'water'] },
  // bike share
  { id: 'bike-dock-park-slope', name: 'Bike-share dock, Seventh Avenue', hood: 'Park Slope', borough: 'Brooklyn', base: 'bike-share-dock',
    opts: { hood: 'brownstones', docked: 3 }, tags: ['bike', 'street'] },
  { id: 'bike-dock-lower-east-side', name: 'Bike-share dock, Allen Street', hood: 'Lower East Side', borough: 'Manhattan', base: 'bike-share-dock',
    opts: { hood: 'tenements', wall: 'rust', shops: ['DUMPLING HOUSE', 'BODEGA & GRILL'], docked: 4 }, tags: ['bike', 'street'] },
  { id: 'bike-dock-hudson-greenway', name: 'Bike-share by the Hudson River Greenway', hood: 'Chelsea', borough: 'Manhattan', base: 'bike-share-dock',
    opts: { hood: 'waterfront', view: 'open', docked: 2 }, tags: ['bike', 'water', 'park'] },
  { id: 'bike-dock-long-island-city', name: 'Bike-share dock under the towers', hood: 'Long Island City', borough: 'Queens', base: 'bike-share-dock',
    opts: { hood: 'towers', dock: 'teal', docked: 4 }, tags: ['bike', 'street'] },
  { id: 'bike-dock-mott-haven', name: 'Bike-share dock, Willis Avenue', hood: 'Mott Haven', borough: 'Bronx', base: 'bike-share-dock',
    opts: { hood: 'tenements', wall: 'brick', shops: ['WILLIS AVE DELI', 'BOTANICA'], docked: 1 }, tags: ['bike', 'street'] },
  { id: 'bike-dock-brooklyn-bridge-park', name: 'Bike-share at Brooklyn Bridge Park', hood: 'Brooklyn Heights', borough: 'Brooklyn', base: 'bike-share-dock',
    opts: { hood: 'waterfront', view: 'downtown', docked: 4 }, tags: ['bike', 'water', 'park'] },
  // garages
  { id: 'midtown-stacker-garage', name: 'Stacker garage, West 46th Street', hood: 'Hell\'s Kitchen', borough: 'Manhattan', base: 'parking-garage',
    opts: { style: 'stacker', level: 'P1', color: 'mustard', rates: ['1/2 HR $24', '1 HR $33', '24 HR $68'] }, tags: ['parking', 'car'] },
  { id: 'mall-rooftop-parking', name: 'Mall rooftop parking, Richmond Avenue', hood: 'New Springville', borough: 'Staten Island', base: 'parking-garage',
    opts: { style: 'rooftop', level: '3', color: 'teal', name: 'ROOF PARKING' }, tags: ['parking', 'car', 'suburban'] },
  { id: 'hospital-garage-bronx', name: 'Hospital garage, level 2', hood: 'Norwood', borough: 'Bronx', base: 'parking-garage',
    opts: { style: 'deck', level: 'P2', color: 'blue', name: 'VISITOR PARKING' }, tags: ['parking', 'car'] },
  { id: 'downtown-brooklyn-underground-garage', name: 'Underground garage, Downtown Brooklyn', hood: 'Downtown Brooklyn', borough: 'Brooklyn', base: 'parking-garage',
    opts: { style: 'underground', level: 'B2', color: 'red' }, tags: ['parking', 'car'] },
  { id: 'flushing-municipal-garage', name: 'Municipal garage, Flushing', hood: 'Flushing', borough: 'Queens', base: 'parking-garage',
    opts: { style: 'deck', level: 'P3', color: 'green' }, tags: ['parking', 'car'] },
);
