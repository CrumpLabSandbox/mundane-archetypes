// sets/shops.js — shops and places to eat: set bases and named NYC locations.
// Contract: dev/STUDIO.md §5; conventions: js/sets/reference.js. Every interior is lit the same all day
// (c.noTint) and shows the hour through its windows. Business names are invented; no brands.
import { INK, P, rect, circle, ellipse, path, poly, line, text, g, capsule, shade, mix, sky, precip, pool, scaled } from '../ink.js';
import { prop, PROPS } from '../props.js';
import { animal, person } from '../figure.js';

// ---- shared helpers ------------------------------------------------------------
const fit = (str, w, max) => Math.max(4, Math.min(max, w / (String(str).length * 0.54 + 0.6)));
// a sign board with its text fitted to the width
function board(x, y, w, h, str, fill = P.white, ink = INK, o = {}) {
  const size = fit(str, w - 4, o.size || h * 0.72);
  return rect(x, y, w, h, fill, { rx: o.rx ?? 1.5, sw: o.sw ?? 1.2 }) + text(x + w / 2, y + h / 2 + size * 0.34, str, { size, fill: ink, ls: o.ls, weight: o.weight, font: o.font });
}
const tube = (x, y, w) => rect(x, y, w, 6, '#fffbe6', { rx: 3 });
const steam = (x, y, n = 3, h = 22) => Array.from({ length: n }, (_, i) => path(`M${x + i * 7} ${y}q-4 ${-h / 4} 0 ${-h / 2}t0 ${-h / 2}`, 'none', { sw: 1, stroke: P.white, op: 0.9 })).join('');
const has = name => !!PROPS[name];
const ambient = c => c.o.ambient !== false;
const GOODS = [P.red, P.mustard, P.teal, P.white, P.orange, P.blue, P.sage, P.rose, P.yellow, P.cream, P.green, P.plum];
const pick = (v, map, def) => map[v] || map[def];

// The room: drop ceiling with tubes, wall, floor (pattern), the line where they meet.
function room(c, { wall = P.cream, floor = '#d8d2c2', fpat = 'checker', FY = 226, ceil = true, wpat = null, wop = 0.4 } = {}) {
  let s = rect(0, 0, 400, FY, wall, { sw: 0 });
  if (wpat) s += shade(0, 0, 400, FY, wpat, wop);
  s += rect(0, FY, 400, 300 - FY, floor, { sw: 0 }) + (fpat ? shade(0, FY, 400, 300 - FY, fpat, 0.45) : '') + line(0, FY, 400, FY, { sw: 1.4 });
  if (ceil) {
    s += rect(0, 0, 400, 22, P.white, { sw: 0 }) + shade(0, 0, 400, 22, 'tile', 0.3) + line(0, 22, 400, 22, { sw: 1.2 });
    for (const x of [30, 160, 290]) s += tube(x, 8, 84);
  }
  return s;
}

// The street through a window or door, so the hour shows: sky, the building across, the sidewalk,
// a lamp after dark, weather. kind: avenue brownstone el water park towers chinatown
function view(c, x, y, w, h, kind = 'avenue') {
  const r = c.r;
  let s = sky(c, x, y, w, h, { skyline: kind === 'water' || kind === 'park' });
  const gy = y + h * 0.86; // the far curb
  if (kind === 'water') {
    s += rect(x, y + h * 0.55, w, h * 0.31, c.dark ? '#24304a' : mix(P.sea, P.blue, 0.3), { sw: 0 });
    for (let i = 0; i < 4; i++) s += line(x + r.range(0, w), y + h * r.range(0.6, 0.8), x + r.range(0, w), y + h * r.range(0.6, 0.8), { sw: 0.8, stroke: P.white, op: 0.6 });
    s += rect(x, y + h * 0.78, w, 3, P.wood, { sw: 0.8 });
    for (let px = x + 4; px < x + w; px += 10) s += line(px, y + h * 0.78, px, gy, { sw: 0.8 });
  } else if (kind === 'park') {
    s += rect(x, y + h * 0.7, w, h * 0.16, mix(P.green, c.T.sky[1], c.dark ? 0.1 : 0.3), { sw: 0 });
    for (let tx = x - 6; tx < x + w + 6; tx += r.range(18, 30)) s += rect(tx - 1.5, y + h * 0.5, 3, h * 0.3, P.woodDark, { sw: 0 }) + circle(tx, y + h * 0.48, r.range(9, 14), mix(c.wx === 'snow' ? '#e8ecec' : P.green, P.dark, c.dark ? 0.5 : r.range(0, 0.25)), { sw: 1 });
    s += rect(x, gy - 6, w, 6, P.concrete, { sw: 0.8 });
  } else {
    const fac = { avenue: mix(P.brick, P.sand, 0.3), brownstone: mix(P.woodDark, P.rust, 0.35), el: P.sand, towers: mix(P.brick, P.dark, 0.2), chinatown: mix(P.cream, P.gray, 0.4) }[kind] || P.brick;
    const top = kind === 'towers' ? y - 2 : y + h * 0.18;
    for (let bx = x - 10; bx < x + w + 10;) {
      const bw = r.range(34, 60), col = mix(fac, r.pick([P.brick, P.sand, P.gray, P.rust]), 0.25), bt = top + r.range(0, h * 0.12);
      s += rect(bx, bt, bw, gy - bt, mix(col, c.T.sky[1], c.dark ? 0.15 : 0.2), { sw: 1.1 });
      for (let wy = bt + 6; wy < gy - 22; wy += 15) for (let wx = bx + 5; wx < bx + bw - 8; wx += 11) {
        const on = c.dark ? r.chance(0.5) : false;
        s += rect(wx, wy, 6, 8, on ? P.glow : mix(P.navy, P.slate, 0.5), { sw: 0.6 });
      }
      if (kind === 'brownstone') s += poly([[bx + bw * 0.3, gy - 22], [bx + bw * 0.55, gy - 22], [bx + bw * 0.7, gy], [bx + bw * 0.2, gy]], mix(col, P.dark, 0.2), { sw: 0.8 });
      if (kind === 'chinatown') { const sc = r.pick([P.red, P.yellow, P.green, P.white]); s += rect(bx + bw * 0.6, bt + 10, 9, 40, sc, { sw: 0.8 }) + line(bx + bw * 0.6 + 4.5, bt + 16, bx + bw * 0.6 + 4.5, bt + 44, { sw: 2.5, stroke: sc === P.red ? P.yellow : P.red, dash: '3 3' }); }
      // the shop at street level across the way
      s += rect(bx + 3, gy - 20, bw - 6, 20, c.dark ? mix(P.glow, P.wood, 0.3) : mix(P.navy, P.slate, 0.4), { sw: 0.8 }) + rect(bx + 2, gy - 25, bw - 4, 5, r.pick([P.red, P.green, P.navy, P.mustard, P.plum]), { sw: 0.7 });
      bx += bw;
    }
    if (kind === 'el') {
      const ey = y + h * 0.3;
      s += rect(x, ey, w, 12, mix(P.green, P.dark, 0.45), { sw: 1.2 }) + shade(x, ey, w, 12, 'cross', 0.6);
      for (let px = x + 12; px < x + w; px += 46) s += rect(px, ey + 12, 6, gy - ey - 12, mix(P.green, P.dark, 0.45), { sw: 1 });
      s += rect(x, ey + 12, w, 4, mix(P.green, P.dark, 0.6), { sw: 0.8 });
    }
  }
  // sidewalk, a parked car or a passer-by
  s += rect(x, gy, w, y + h - gy, mix(P.concrete, c.T.sky[1], 0.25), { sw: 0 }) + line(x, gy, x + w, gy, { sw: 0.8 });
  if (c.wx === 'snow') s += rect(x, gy - 2, w, 4, '#f4f6f6', { sw: 0, rx: 2 });
  if (kind !== 'water' && r.chance(0.6)) {
    const cx = x + r.range(0, w - 30), col = r.pick([P.red, P.blue, P.white, P.gray, P.dark, P.yellow]);
    s += rect(cx, gy - 12, 44, 10, col, { sw: 1, rx: 3 }) + rect(cx + 8, gy - 19, 24, 8, col, { sw: 1, rx: 3 }) + rect(cx + 11, gy - 17, 8, 5, mix(P.sky, P.navy, c.dark ? 0.7 : 0.2), { sw: 0.5 }) + rect(cx + 21, gy - 17, 8, 5, mix(P.sky, P.navy, c.dark ? 0.7 : 0.2), { sw: 0.5 }) + circle(cx + 9, gy - 2, 3, P.dark, { sw: 0.7 }) + circle(cx + 35, gy - 2, 3, P.dark, { sw: 0.7 });
  }
  if (r.chance(0.5)) {
    const px = x + r.range(6, w - 6), ph = h * 0.3;
    s += rect(px - 2.5, y + h - ph * 0.6 - 4, 5, ph * 0.6, mix(P.dark, c.T.sky[1], 0.2), { sw: 0, rx: 2 }) + circle(px, y + h - ph * 0.6 - 8, 3.4, mix(P.dark, c.T.sky[1], 0.2), { sw: 0 });
    if (c.wx === 'rain') s += path(`M${px - 9} ${y + h - ph * 0.6 - 10}q9 -10 18 0z`, P.dark, { sw: 0.6 });
  }
  if (c.dark || c.dim) {
    const lx = x + w * 0.7;
    s += line(lx, gy, lx, y + h * 0.25, { sw: 2, stroke: P.slate }) + ellipse(lx, y + h * 0.25, 5, 2.5, P.glow, { sw: 0.6 }) + ellipse(lx, gy, 24, 4, P.glow, { sw: 0, op: 0.35 });
  }
  if (c.wx === 'rain') for (let i = 0; i < 3; i++) s += ellipse(x + r.range(0, w), gy + r.range(3, (y + h - gy) - 2), r.range(5, 12), 1.5, '#e1e8ea', { sw: 0, op: 0.7 });
  s += precip(c, x, y, w, h);
  return c.clip(rect(x, y, w, h, '#fff', { sw: 0 }), s);
}
// a framed window with the view, mullions and an optional decal on the glass
function windowOn(c, x, y, w, h, kind, o = {}) {
  let s = view(c, x, y, w, h, kind);
  if (o.decal) s += text(x + w / 2, y + (o.decalY ?? h * 0.18), o.decal, { size: fit(o.decal, w - 8, 9), fill: o.decalCol || P.red, ls: 0.5 });
  s += line(x + w * 0.12, y + 6, x + w * 0.3, y + h * 0.35, { sw: 1.2, stroke: P.white, op: 0.5 });
  s += rect(x, y, w, h, 'none', { sw: o.sw ?? 2.4 });
  for (const f of o.mull || []) s += line(x + w * f, y, x + w * f, y + h, { sw: 1.6 });
  return s;
}
// a glass door to the street, with the push bar and the hours
function door(c, x, y, w, h, kind, o = {}) {
  let s = rect(x - 3, y - 3, w + 6, h + 3, o.frame || P.steel, { sw: 1.4 }) + view(c, x, y, w, h, kind);
  s += rect(x, y, w, h, 'none', { sw: 1.8 }) + rect(x + 3, y + h * 0.55, w - 6, 4, P.steel, { sw: 1, rx: 2 });
  if (o.hours) s += board(x + 4, y + h * 0.3, w - 8, 12, o.hours, P.white, INK, { size: 5.5, sw: 0.8 });
  if (o.open !== false) s += rect(x + 4, y + 8, Math.min(26, w - 8), 10, '#3a2230', { rx: 2, sw: 1 }) + text(x + 4 + Math.min(26, w - 8) / 2, y + 16, 'OPEN', { size: 6.5, fill: P.red });
  return s;
}
// A small flag on a stick or taped up: country colours only.
function flag(kind, x, y, w = 22) {
  const h = w * 0.62;
  let s = '';
  if (kind === 'dr') s += rect(x, y, w / 2, h / 2, P.navy, { sw: 0 }) + rect(x + w / 2, y, w / 2, h / 2, P.red, { sw: 0 }) + rect(x, y + h / 2, w / 2, h / 2, P.red, { sw: 0 }) + rect(x + w / 2, y + h / 2, w / 2, h / 2, P.navy, { sw: 0 }) + rect(x + w / 2 - 1.5, y, 3, h, P.white, { sw: 0 }) + rect(x, y + h / 2 - 1.5, w, 3, P.white, { sw: 0 });
  else if (kind === 'pr') { for (let i = 0; i < 5; i++) s += rect(x, y + i * h / 5, w, h / 5, i % 2 ? P.white : P.red, { sw: 0 }); s += poly([[x, y], [x + w * 0.42, y + h / 2], [x, y + h]], P.blue, { sw: 0 }) + circle(x + w * 0.13, y + h / 2, 1.4, P.white, { sw: 0 }); }
  else if (kind === 'yemen') s += rect(x, y, w, h / 3, P.red, { sw: 0 }) + rect(x, y + h / 3, w, h / 3, P.white, { sw: 0 }) + rect(x, y + 2 * h / 3, w, h / 3, INK, { sw: 0 });
  else if (kind === 'mexico') s += rect(x, y, w / 3, h, P.green, { sw: 0 }) + rect(x + w / 3, y, w / 3, h, P.white, { sw: 0 }) + rect(x + 2 * w / 3, y, w / 3, h, P.red, { sw: 0 }) + circle(x + w / 2, y + h / 2, 1.6, P.wood, { sw: 0 });
  else if (kind === 'bangladesh') s += rect(x, y, w, h, '#2f6b4a', { sw: 0 }) + circle(x + w * 0.45, y + h / 2, h * 0.3, P.red, { sw: 0 });
  else if (kind === 'jamaica') s += rect(x, y, w, h, P.green, { sw: 0 }) + poly([[x, y], [x + w / 2, y + h / 2], [x, y + h]], INK, { sw: 0 }) + poly([[x + w, y], [x + w / 2, y + h / 2], [x + w, y + h]], INK, { sw: 0 }) + line(x, y, x + w, y + h, { sw: 2, stroke: P.yellow }) + line(x + w, y, x, y + h, { sw: 2, stroke: P.yellow });
  else if (kind === 'ecuador' || kind === 'colombia') s += rect(x, y, w, h / 2, P.yellow, { sw: 0 }) + rect(x, y + h / 2, w, h / 4, P.blue, { sw: 0 }) + rect(x, y + 3 * h / 4, w, h / 4, P.red, { sw: 0 });
  else if (kind === 'italy') s += rect(x, y, w / 3, h, P.green, { sw: 0 }) + rect(x + w / 3, y, w / 3, h, P.white, { sw: 0 }) + rect(x + 2 * w / 3, y, w / 3, h, P.red, { sw: 0 });
  else if (kind === 'trinidad') s += rect(x, y, w, h, P.red, { sw: 0 }) + line(x, y, x + w, y + h, { sw: 4, stroke: P.white }) + line(x, y, x + w, y + h, { sw: 2.4, stroke: INK });
  else if (kind === 'lebanon') s += rect(x, y, w, h / 4, P.red, { sw: 0 }) + rect(x, y + h / 4, w, h / 2, P.white, { sw: 0 }) + rect(x, y + 3 * h / 4, w, h / 4, P.red, { sw: 0 }) + poly([[x + w / 2, y + h * 0.3], [x + w / 2 - 3, y + h * 0.68], [x + w / 2 + 3, y + h * 0.68]], P.green, { sw: 0 });
  else return '';
  return s + rect(x, y, w, h, 'none', { sw: 0.9 });
}
// rows of small goods on one shelf line
function goodsRow(r, x0, x1, y, h, cols = GOODS) {
  let s = '', x = x0 + 2;
  while (x < x1 - 6) {
    const type = r.int(0, 3), col = r.pick(cols), n = r.int(2, 4);
    const w = type === 0 ? r.range(7, 11) : type === 1 ? 6 : type === 2 ? 5 : 9, ih = h * (type === 0 ? r.range(0.65, 0.95) : type === 1 ? 0.5 : type === 2 ? 0.85 : 0.6);
    for (let i = 0; i < n && x + w < x1; i++, x += w + 1) {
      if (type === 2) s += path(`M${x} ${y}L${x} ${y - ih * 0.6}Q${x} ${y - ih * 0.75} ${x + 1.6} ${y - ih * 0.8}L${x + 1.6} ${y - ih}L${x + 3.4} ${y - ih}L${x + 3.4} ${y - ih * 0.8}Q${x + 5} ${y - ih * 0.75} ${x + 5} ${y - ih * 0.6}L${x + 5} ${y}Z`, col, { sw: 0.8 });
      else s += rect(x, y - ih, w, ih, col, { sw: 0.8, rx: type === 1 ? 1 : 0 }) + (type === 0 ? rect(x + 1.2, y - ih * 0.7, w - 2.4, ih * 0.28, P.white, { sw: 0, op: 0.8 }) : '');
    }
    x += 2;
  }
  return s;
}
function shelves(r, x0, x1, top, rows, gap, o = {}) {
  let s = rect(x0, top, x1 - x0, rows * gap + 4, o.col || '#e9e6dc', { sw: 1.3 });
  for (let j = 0; j < rows; j++) {
    const y = top + (j + 1) * gap;
    s += goodsRow(r, x0, x1, y - 1, gap - 6, o.goods) + rect(x0, y - 1, x1 - x0, 4, o.edge || P.white, { sw: 1 });
    if (o.tags !== false) for (let x = x0 + 6; x < x1 - 8; x += r.int(16, 28)) s += rect(x, y, 6, 3, r.chance(0.15) ? P.red : P.yellow, { sw: 0.4 });
  }
  return s;
}
// a plastic chair, side-on or front-on
const plasticChair = (x, y, s, col) => scaled(x, y, s, () => line(-9, -30, -10, 0, { sw: 1.6 }) + line(9, -30, 10, 0, { sw: 1.6 }) + rect(-12, -58, 22, 26, col, { rx: 4 }) + rect(-12, -33, 24, 5, col, { rx: 2 }));
// a menu board: dark panel, title, lines of items and prices
function menuBoard(r, x, y, w, h, title, items, o = {}) {
  const bg = o.bg || P.dark, fg = o.fg || P.white, acc = o.acc || P.yellow;
  let s = rect(x, y, w, h, bg, { sw: 1.4, rx: 1.5 }) + text(x + w / 2, y + 10, title, { size: fit(title, w - 8, 8), fill: acc, ls: 0.6 });
  const n = items.length, lh = Math.min(9, (h - 16) / Math.max(1, n));
  items.forEach((it, i) => {
    const [name, price] = Array.isArray(it) ? it : [it, null];
    const yy = y + 18 + i * lh;
    s += text(x + 5, yy, name, { size: Math.max(4, Math.min(5.6, lh * 0.75)), fill: fg, anchor: 'start' });
    if (price) s += text(x + w - 5, yy, price, { size: Math.max(4, Math.min(5.6, lh * 0.75)), fill: acc, anchor: 'end' });
  });
  return s;
}
const price = (r, lo, hi) => `$${r.int(lo, hi)}.${r.pick(['00', '25', '50', '75', '99'])}`;

// ---- 1. bodega -----------------------------------------------------------------
const BODEGA_PAL = {
  cream: { wall: '#efe9d8', counter: P.woodDark, top: P.wood, floor: '#d8d2c2' },
  mint: { wall: '#dfe8dc', counter: P.teal, top: P.steel, floor: '#d3d6cc' },
  yellow: { wall: '#f1dd9c', counter: P.red, top: P.wood, floor: '#d8cfbf' },
  blue: { wall: '#d6e2ea', counter: P.navy, top: P.steel, floor: '#cfd2d2' },
  pink: { wall: '#efd6cf', counter: P.plum, top: P.wood, floor: '#d8cfc6' },
};
function bodega(c) {
  c.noTint = true;
  const r = c.r, o = c.opts;
  const pal = pick(o.palette, BODEGA_PAL, 'cream');
  const name = String(o.sign || 'CORNER DELI GROCERY').toUpperCase();
  const grill = o.grill !== false, plexi = o.plexi !== false, lang = o.lang || 'en';
  const CT = 163, CB = 242, X0 = 92, X1 = 308;
  let back = room(c, { wall: pal.wall, floor: pal.floor, FY: 228 });
  back += board(98, 26, 202, 12, name, P.red, P.white, { size: 8, ls: 0.8 });
  // left: the grill counter, the hood, the breakfast board, the coffee
  if (grill) {
    back += poly([[-4, 74], [70, 74], [80, 98], [-4, 98]], P.steel, { sw: 1.4 }) + shade(-4, 76, 82, 20, 'vlines', 0.4) + line(-4, 98, 80, 98, { sw: 2 });
    const bec = lang === 'es' ? 'DESAYUNO' : lang === 'ar' ? 'BREAKFAST · HALAL' : 'BACON EGG & CHEESE';
    back += board(2, 30, 88, 20, bec, P.dark, P.yellow, { size: 7 }) + text(46, 59, `${price(r, 4, 6)} · ROLL OR HERO`, { size: 5, fill: P.dark });
    back += menuBoard(r, 2, 102, 56, 52, lang === 'es' ? 'SANDWICHES' : 'HEROES', [['CHOPPED CHEESE', price(r, 8, 11)], ['CHICKEN CUTLET', price(r, 9, 12)], ['TURKEY & SWISS', price(r, 8, 10)], [lang === 'es' ? 'CUBANO' : 'TUNA', price(r, 7, 10)]], { bg: P.white, fg: INK, acc: P.red });
    back += rect(-4, 164, 96, 8, P.dark, { sw: 1.3 }) + rect(-4, 172, 96, 56, P.steel, { sw: 1.4 }) + shade(-4, 172, 96, 56, 'vlines', 0.35);
    back += rect(0, 157, 56, 7, '#55504a', { sw: 1.2 }) + ellipse(14, 156, 8, 2.6, P.yellow, { sw: 0.9 }) + circle(14, 155.5, 2.2, P.orange, { sw: 0.5 }) + rect(28, 151, 18, 5, P.wood, { rx: 2.5, sw: 0.9 }) + rect(30, 149, 12, 3, P.rust, { rx: 1.5, sw: 0.7 }) + steam(14, 146, 3, 26);
    for (const ux of [66, 82]) back += rect(ux - 6, 132, 12, 32, P.steel, { rx: 2 }) + rect(ux - 7, 128, 14, 5, P.dark, { rx: 2, sw: 1 }) + rect(ux - 2, 157, 4, 5, P.dark, { sw: 0.7 });
    back += board(60, 118, 30, 8, 'COFFEE', P.white, INK, { size: 5 });
  } else {
    back += shelves(r, -4, 90, 34, 5, 26) + rect(-4, 164, 96, 64, mix(pal.wall, P.dark, 0.2), { sw: 1.3 });
  }
  // the wall behind the clerk: cigarettes, lotto, the camera monitor
  back += rect(98, 54, 202, 5, P.woodDark) + rect(98, 59, 202, 70, '#3a3430', { sw: 1.4 });
  for (let j = 0; j < 4; j++) for (let i = 0; i < 19; i++) {
    const x = 101 + i * 10.4, y = 62 + j * 16.6, col = mix(r.pick(GOODS), '#3a3430', 0.25);
    back += rect(x, y, 8.2, 11, mix(P.cream, '#3a3430', 0.15), { sw: 0.5 }) + rect(x, y, 8.2, 4, col, { sw: 0 });
  }
  back += board(188, 40, 74, 12, 'LOTTO · PLAY HERE', P.yellow, P.red, { size: 7 }) + rect(266, 38, 30, 16, P.dark, { rx: 1.5 });
  for (let i = 0; i < 4; i++) back += rect(268 + (i % 2) * 13.5, 40 + (i >> 1) * 6.5, 12.5, 5.5, ['#8fa3a8', '#7f9499', '#9aaeb2', '#8a9ea2'][i], { sw: 0.3 });
  back += board(102, 40, 40, 12, lang === 'es' ? 'SE HABLA ESPAÑOL' : lang === 'ar' ? 'HALAL MEAT' : 'NO LOOSIES', P.white, P.red, { size: 5 });
  if (o.flag) back += flag(o.flag, 148, 38, 26);
  // shelf below: aspirin cards, candles, coffee cans
  back += line(98, 146, 300, 146, { sw: 2 });
  for (let i = 0; i < 6; i++) back += rect(102 + i * 9, 133, 7, 13, P.yellow, { rx: 1, sw: 0.8 }) + rect(102 + i * 9, 133, 7, 3, P.red, { sw: 0 });
  for (let i = 0; i < 5; i++) back += rect(168 + i * 8, 127, 6, 19, P.white, { rx: 2.5, sw: 0.8 }) + rect(168 + i * 8, 133, 6, 8, r.pick([P.red, P.blue, P.mustard, P.green]), { sw: 0 });
  for (let i = 0; i < 4; i++) back += rect(236 + i * 15, 131, 13, 15, P.white, { sw: 0.8 }) + rect(238 + i * 15, 134, 9, 5, r.pick([P.red, P.blue, P.orange]), { sw: 0 });
  // right: the cooler and the door
  back += rect(310, 46, 50, 182, P.steel, { sw: 1.5 }) + board(313, 50, 44, 11, 'ICE COLD', P.blue, P.white, { size: 7 });
  for (const dx of [313, 336]) {
    back += rect(dx, 64, 21, 162, '#d8eef0', { sw: 1.2 });
    for (let j = 0; j < 5; j++) {
      back += line(dx, 94 + j * 30, dx + 21, 94 + j * 30, { sw: 0.9 });
      for (let i = 0; i < 3; i++) { const bx = dx + 2.5 + i * 6.2; back += rect(bx, 94 + j * 30 - 20, 4.4, 20, r.pick([P.red, P.orange, P.green, P.blue, P.yellow, P.teal, P.white]), { rx: 1.4, sw: 0.6 }); }
    }
    back += capsule([[dx + 18, 120], [dx + 18, 156]], 1.5, P.dark);
  }
  back += door(c, 366, 48, 40, 178, o.view || 'avenue', { hours: lang === 'es' ? 'ABIERTO 24' : 'OPEN 24 HRS' });
  // the counter
  back += rect(X0, CT + 6, X1 - X0, CB - CT - 6, pal.counter, { sw: 1.6 }) + shade(X0, CT + 10, X1 - X0, CB - CT - 10, 'planks', 0.35);
  back += rect(X0 + 8, CT + 18, 38, 24, P.yellow, { sw: 1 }) + text(X0 + 27, CT + 28, 'WE ACCEPT', { size: 4.5 }) + text(X0 + 27, CT + 38, 'EBT', { size: 9, fill: P.blue, weight: 700 });
  back += rect(X0 + 54, CT + 14, 64, 40, P.white, { sw: 1.1 });
  for (let j = 0; j < 3; j++) for (let i = 0; i < 6; i++) back += rect(X0 + 57 + i * 10, CT + 17 + j * 12, 8, 10, r.pick([P.red, P.yellow, P.blue, P.green, P.orange, P.pink]), { sw: 0.6 });
  back += board(X1 - 70, CT + 16, 60, 13, lang === 'es' ? 'TARJETA $5 MÍN' : 'CARDS $5 MIN', P.white, P.red, { size: 6 }) + rect(X1 - 70, CT + 34, 60, 13, P.red, { sw: 1 }) + text(X1 - 40, CT + 43, 'ATM INSIDE', { size: 5.5, fill: P.white });
  back += rect(X0 - 4, CT, X1 - X0 + 8, 7, pal.top, { rx: 1.5 });
  // on the counter: scratch-offs, gum, register, card reader
  back += rect(X0 + 6, CT - 20, 58, 20, '#d8eef0', { op: 0.85 });
  for (let i = 0; i < 6; i++) back += rect(X0 + 9 + i * 9, CT - 17, 7, 13, r.pick([P.red, P.yellow, P.blue, P.green, P.orange, P.plum]), { sw: 0.5 });
  back += rect(X0 + 6, CT - 20, 58, 20, 'none', { sw: 1.2 }) + rect(X0 + 70, CT - 8, 26, 8, P.red, { sw: 1 });
  for (let i = 0; i < 4; i++) back += rect(X0 + 72 + i * 6, CT - 13, 4.4, 6, r.pick([P.yellow, P.blue, P.green, P.pink]), { rx: 1, sw: 0.5 });
  back += rect(250, CT - 13, 34, 13, P.cream, { rx: 2 }) + rect(256, CT - 26, 22, 14, P.dark, { rx: 1.5 }) + rect(258, CT - 24, 18, 8, '#9fd5b0', { sw: 0.5 });
  back += rect(290, CT - 9, 12, 9, P.dark, { rx: 1, sw: 1 });
  // the plexiglass: two panes with the wide pass-through between them
  if (plexi) {
    for (const [a, b] of [[X0 + 2, 168], [244, X1 - 2]]) {
      back += rect(a, 82, b - a, CT - 82 - (a < 200 ? 20 : 26), '#d6ecef', { op: 0.25, sw: 0 }) + rect(a, 82, b - a, CT - 82 - (a < 200 ? 20 : 26), 'none', { sw: 1.2 });
      back += line(a + 8, 90, a + 24, 108, { sw: 1.2, stroke: P.white, op: 0.7 });
    }
    back += rect(X0, 79, X1 - X0, 4, P.steel, { sw: 1 });
    back += rect(X0 + 10, 112, 22, 12, P.white, { sw: 0.7 }) + text(X0 + 21, 120, 'NO CHECKS', { size: 4 });
  }
  // cases of water stacked by the cooler, the cat asleep on them
  back += rect(312, 238, 46, 14, P.sky, { rx: 2, sw: 1.2 }) + rect(312, 252, 46, 16, P.sky, { rx: 2, sw: 1.2 }) + shade(312, 238, 46, 30, 'vlines', 0.5) + text(335, 263, 'SPRING', { size: 5, fill: P.blue });
  if (o.cat !== false && ambient(c)) back += animal('cat', 336, 239, 1.2, o.catColor || P.orange, true);
  // a stack of newspapers by the counter foot
  back += rect(X0 + 2, CB - 10, 30, 10, P.white, { sw: 1 }) + line(X0 + 2, CB - 6, X0 + 32, CB - 6, { sw: 0.6 });
  // front: the chip rack at the left edge overlaps people near the grill
  let front = '';
  if (o.chips !== false) {
    front += capsule([[2, 300], [2, 196]], 1.6, P.dark) + capsule([[46, 300], [46, 196]], 1.6, P.dark);
    for (let j = 0; j < 3; j++) {
      front += line(0, 214 + j * 30, 48, 214 + j * 30, { sw: 1.3 });
      for (let i = 0; i < 4; i++) front += path(`M${4 + i * 11} ${216 + j * 30}l9 0l-1 20q-3.5 2 -7 0z`, r.pick([P.yellow, P.red, P.orange, P.blue, P.green, P.plum]), { sw: 0.9 });
    }
    front += rect(0, 194, 48, 11, P.red, { rx: 1.5, sw: 1.1 }) + text(24, 202, 'CHIPS 2/$3', { size: 5.5, fill: P.white });
  }
  return {
    back, front,
    slots: {
      left: { x: 122, y: 272, s: 1.88 }, center: { x: 205, y: 276, s: 1.95 }, right: { x: 290, y: 272, s: 1.88 },
      'back-left': { x: 70, y: 252, s: 1.48 }, 'back-center': { x: 160, y: 250, s: 1.45 }, 'back-right': { x: 326, y: 252, s: 1.48 },
      'behind-counter': { x: 205, y: 232, s: 1.5, cut: CT + 1, face: 0 },
      ...(grill ? { 'at-grill': { x: 40, y: 230, s: 1.48, cut: 166, face: -1 } } : {}),
      'at-cooler': { x: 330, y: 262, s: 1.7, face: 2 },
      'in-doorway': { x: 386, y: 236, s: 1.42 },
      'cat-spot': { x: 316, y: CT, s: 1.2 }, // a cat dropped here sleeps on the counter by the register
    },
    crowd: [{ x: 244, y: 244, s: 1.4 }, { x: 110, y: 246, s: 1.42 }, { x: 300, y: 248, s: 1.45 }, { x: 70, y: 254, s: 1.5 }, { x: 380, y: 256, s: 1.55 }, { x: 160, y: 262, s: 1.7 }, { x: 250, y: 266, s: 1.75 }, { x: 40, y: 284, s: 1.95 }, { x: 372, y: 290, s: 2 }],
  };
}

// ---- 2. deli or appetizing counter -------------------------------------------------
// kind: jewish (pastrami) appetizing (smoked fish) italian (pork store) russian (gastronom) polish (delikatesy)
const DELI = {
  jewish: { sign: 'KATZMAN\'S DELICATESSEN', wall: '#f3eedf', trim: P.red, case: P.white, menu: [['PASTRAMI ON RYE', '$24.95'], ['CORNED BEEF', '$22.95'], ['TONGUE', '$23.50'], ['POTATO KNISH', '$6.50'], ['MATZO BALL SOUP', '$9.75'], ['CELERY TONIC', '$3.25']], title: 'SANDWICHES', hang: 'salami' },
  appetizing: { sign: 'FELD & DAUGHTERS APPETIZING', wall: '#eef1ec', trim: P.navy, case: P.white, menu: [['NOVA LB', '$52'], ['GASPÉ', '$56'], ['SABLE LB', '$68'], ['WHITEFISH SALAD', '$26'], ['SCALLION CREAM CHEESE', '$14'], ['BIALY', '$2.25']], title: 'SMOKED FISH', hang: null },
  italian: { sign: 'SANTANGELO PORK STORE', wall: '#f1e6c8', trim: P.green, case: P.cream, menu: [['ITALIAN COMBO HERO', '$15'], ['FRESH MOZZ LB', '$11'], ['PROSCIUTTO DI PARMA', '$28'], ['SOPPRESSATA', '$19'], ['RICE BALLS', '$4'], ['BRACIOLE', '$16']], title: 'HEROS · SALUMERIA', hang: 'italian' },
  russian: { sign: 'ГАСТРОНОМ ODESSA', wall: '#e9e4d4', trim: P.plum, case: P.white, menu: [['КОЛБАСА · KIELBASA', '$9.99'], ['HERRING', '$6.99'], ['OLIVIER SALAD', '$7.99'], ['PELMENI', '$8.49'], ['SMOKED MACKEREL', '$10.99'], ['BLINI', '$5.99']], title: 'ПРОДУКТЫ · FOODS', hang: 'sausage' },
  polish: { sign: 'POD LIPĄ DELIKATESY', wall: '#eadfc6', trim: P.red, case: P.white, menu: [['KIEŁBASA LB', '$7.99'], ['KABANOSY', '$9.99'], ['PIEROGI DOZ', '$8.50'], ['SMALEC', '$4.99'], ['PĄCZKI', '$2.25'], ['CHLEB ŻYTNI', '$4.50']], title: 'DELIKATESY', hang: 'sausage' },
};
// the deli's things laid out on trays in the case
function deliTray(r, kind, x, y, w) {
  let s = rect(x, y - 3, w, 3, P.steel, { sw: 0.8 });
  const t = r.int(0, 3);
  if (kind === 'appetizing') {
    if (t === 0) for (let i = 0; i < Math.floor(w / 16); i++) s += path(`M${x + 2 + i * 16} ${y - 3}l14 -6l0 4l-14 4z`, '#ef8f62', { sw: 0.8 }) + line(x + 5 + i * 16, y - 5, x + 13 + i * 16, y - 8, { sw: 0.5, stroke: P.white });
    else if (t === 1) for (let i = 0; i < Math.floor(w / 18); i++) s += ellipse(x + 9 + i * 18, y - 6, 8, 3.4, P.mustard, { sw: 0.8 }) + path(`M${x + 16 + i * 18} ${y - 6}l4 -3l0 6z`, P.mustard, { sw: 0.7 });
    else if (t === 2) for (let i = 0; i < Math.floor(w / 12); i++) s += rect(x + 2 + i * 12, y - 12, 10, 9, P.white, { sw: 0.8, rx: 1 }) + rect(x + 2 + i * 12, y - 9, 10, 3, r.pick([P.green, P.rose, P.sky, P.orange]), { sw: 0 });
    else s += rect(x + 2, y - 8, w - 4, 5, '#c08a5a', { sw: 0.8, rx: 2 }) + shade(x + 2, y - 8, w - 4, 5, 'hlines', 0.5);
  } else if (kind === 'russian' || kind === 'polish') {
    if (t < 2) for (let i = 0; i < Math.floor(w / 14); i++) s += rect(x + 2 + i * 14, y - 9, 12, 6, r.pick(['#d98a9a', '#e9d48a', '#c7d9a0', '#e6b6a0']), { sw: 0.7, rx: 2 });
    else for (let i = 0; i < Math.floor(w / 10); i++) s += ellipse(x + 5 + i * 10, y - 6, 4.6, 3, r.pick([P.rust, '#b04a4a', P.wood]), { sw: 0.7 });
  } else if (kind === 'italian') {
    if (t === 0) for (let i = 0; i < Math.floor(w / 9); i++) s += circle(x + 5 + i * 9, y - 7, 4, P.white, { sw: 0.8 });
    else if (t === 1) for (let i = 0; i < Math.floor(w / 6); i++) s += circle(x + 3 + i * 6, y - 5, 2.4, i % 3 ? '#4a5a2a' : P.olive, { sw: 0.5 });
    else if (t === 2) s += path(`M${x + 3} ${y - 3}q${w / 4} -8 ${w / 2} -3t${w / 2 - 6} -2l0 5z`, P.red, { sw: 0.8 }) + path(`M${x + 8} ${y - 5}q${w / 4} -5 ${w / 2} -1`, 'none', { sw: 0.8, stroke: P.yellow });
    else for (let i = 0; i < Math.floor(w / 13); i++) s += circle(x + 7 + i * 13, y - 8, 5.6, '#e2b46a', { sw: 0.8 });
  } else {
    if (t === 0) for (let i = 0; i < Math.floor(w / 20); i++) s += rect(x + 2 + i * 20, y - 11, 18, 8, '#b4524a', { sw: 0.8, rx: 3 }) + rect(x + 2 + i * 20, y - 11, 18, 2.5, INK, { sw: 0, op: 0.7 });
    else if (t === 1) for (let i = 0; i < Math.floor(w / 18); i++) s += rect(x + 2 + i * 18, y - 10, 16, 7, '#d27a6a', { sw: 0.8, rx: 2 });
    else if (t === 2) for (let i = 0; i < Math.floor(w / 12); i++) s += ellipse(x + 6 + i * 12, y - 6, 5.4, 3.6, '#d9a55a', { sw: 0.8 });
    else s += rect(x + 2, y - 9, w - 4, 6, '#e7c86a', { sw: 0.8, rx: 2 }) + shade(x + 2, y - 9, w - 4, 6, 'dots', 0.5);
  }
  return s;
}
// a rail of hanging meats and cheeses
function hanging(r, kind, x0, x1, y) {
  let s = line(x0, y, x1, y, { sw: 2.2 });
  for (let x = x0 + 8; x < x1 - 6; x += r.range(10, 16)) {
    const h = r.range(18, 34);
    s += line(x, y, x, y + 4, { sw: 0.8 });
    if (kind === 'italian' && r.chance(0.4)) s += path(`M${x} ${y + 4}q-9 ${h * 0.5} -3 ${h}q3 3 6 0q6 ${-h * 0.5} -3 ${-h}z`, '#e2b46a', { sw: 1 }) + line(x - 4, y + 4 + h * 0.4, x + 4, y + 4 + h * 0.4, { sw: 0.6 });
    else if (kind === 'italian' && r.chance(0.3)) s += path(`M${x} ${y + 4}q-8 ${h * 0.6} -2 ${h * 1.2}l6 0q4 ${-h * 0.6} -4 ${-h * 1.2}z`, '#c86a5a', { sw: 1 });
    else if (kind === 'sausage') s += path(`M${x} ${y + 4}q${r.range(-10, 10)} ${h * 0.5} ${r.range(-4, 4)} ${h}`, 'none', { sw: 5.6, stroke: INK }) + path(`M${x} ${y + 4}q${r.range(-2, 2)} ${h * 0.5} 0 ${h - 1}`, 'none', { sw: 3.6, stroke: r.pick(['#9a4a3a', '#b8603e', '#7a3a2e']) });
    else s += rect(x - 3, y + 4, 6, h, r.pick(['#9a4a3a', '#b8603e', '#c9805a']), { sw: 1, rx: 3 }) + line(x - 3, y + 4 + h * 0.3, x + 3, y + 4 + h * 0.3, { sw: 0.5 }) + line(x - 3, y + 4 + h * 0.6, x + 3, y + 4 + h * 0.6, { sw: 0.5 });
  }
  return s;
}
function deli(c) {
  c.noTint = true;
  const r = c.r, o = c.opts;
  const kind = DELI[o.kind] ? o.kind : 'jewish', K = DELI[kind];
  const name = String(o.sign || K.sign).toUpperCase(), trim = o.trim ? P[o.trim] || o.trim : K.trim;
  const CT = 156;
  let back = room(c, { wall: K.wall, floor: o.floor === 'wood' ? '#b98c62' : '#d6d0c2', fpat: o.floor === 'wood' ? 'planks' : 'checker', FY: 228, wpat: 'tile', wop: 0.35 });
  back += rect(0, 22, 400, 6, trim, { sw: 1 });
  // the boards: the name, the menu, the specials
  back += board(40, 30, 200, 16, name, trim, P.white, { size: 10, ls: 0.8 });
  back += menuBoard(r, 244, 30, 112, 66, K.title, K.menu, { bg: kind === 'appetizing' ? P.navy : P.dark, acc: P.yellow });
  // the door to the street at the far left
  back += door(c, 2, 46, 32, 182, o.view || 'avenue', { open: true, hours: '7AM–7PM' });
  // shelves of jars and tins over the back counter
  const jarCols = { jewish: [P.green, P.yellow, P.red, P.cream], appetizing: [P.mustard, P.rose, P.wood, P.cream, P.red], italian: [P.green, P.red, P.yellow, P.olive, P.white], russian: [P.red, P.blue, P.yellow, P.green, P.plum], polish: [P.red, P.white, P.yellow, P.green] }[kind];
  back += shelves(r, 44, 238, 52, 2, 26, { goods: jarCols, col: mix(K.wall, P.wood, 0.25), edge: P.wood, tags: false });
  if (K.hang) back += hanging(r, K.hang === 'salami' ? 'salami' : K.hang, 44, 238, 112);
  else back += shelves(r, 44, 238, 112, 1, 24, { goods: [P.mustard, P.cream, P.rose], col: mix(K.wall, P.wood, 0.25), edge: P.wood, tags: false });
  // the back counter: slicer, wrapping paper, bins of bread or bagels
  back += rect(40, 166, 320, 62, mix(P.steel, K.wall, 0.3), { sw: 1.3 }) + rect(38, 162, 324, 6, P.steel, { sw: 1 });
  back += scaled(120, 162, 1, () => rect(-12, -6, 28, 6, P.steel, { sw: 1 }) + circle(-2, -16, 12, '#dfe5e6', { sw: 1.3 }) + circle(-2, -16, 4, P.steel, { sw: 0.8 }) + rect(10, -14, 10, 8, P.steel, { sw: 0.9 }) + line(14, -14, 20, -24, { sw: 1.4 }));
  back += rect(150, 140, 30, 22, P.white, { sw: 1 }) + circle(165, 151, 6, P.white, { sw: 0.8 }) + text(165, 160, 'PAPER', { size: 4 });
  if (kind === 'appetizing' || kind === 'jewish') {
    for (let i = 0; i < 3; i++) { back += rect(190 + i * 30, 134, 28, 28, P.wood, { sw: 1 }); for (let k = 0; k < 4; k++) back += ellipse(197 + i * 30 + (k % 2) * 13, 146 + (k >> 1) * 8, 6, 3.8, r.pick(['#d9a55a', '#c4884a', '#e3c48a']), { sw: 0.7 }) + ellipse(197 + i * 30 + (k % 2) * 13, 146 + (k >> 1) * 8, 1.6, 1, K.wall, { sw: 0 }); }
    back += text(235, 131, kind === 'appetizing' ? 'BAGELS · BIALYS' : 'RYE · CHALLAH', { size: 5 });
  } else {
    for (let i = 0; i < 4; i++) back += path(`M${192 + i * 22} 162l0 -22q10 -8 20 0l0 22z`, r.pick(['#d9a55a', '#b77c48', '#e3c48a', '#8a5a3a']), { sw: 1 }) + line(196 + i * 22, 146, 208 + i * 22, 146, { sw: 0.6 });
  }
  back += rect(286, 140, 30, 22, P.white, { rx: 2 }) + rect(290, 128, 22, 12, P.dark, { rx: 1 }) + rect(292, 130, 18, 6, '#9fd5b0', { sw: 0.4 }); // the scale
  back += rect(326, 120, 30, 42, P.steel, { sw: 1 }) + rect(328, 124, 26, 22, '#d8eef0', { sw: 0.8 }) + text(341, 156, 'COFFEE', { size: 4.5 });
  // NOW SERVING over the right end, the ticket dispenser on its pole
  back += rect(362, 46, 36, 34, P.dark, { rx: 2 }) + text(380, 56, 'NOW', { size: 5, fill: P.white }) + text(380, 63, 'SERVING', { size: 4.6, fill: P.white }) + rect(366, 66, 28, 12, '#2a1a1a', { sw: 0.6 }) + text(380, 76, String(r.int(10, 99)), { size: 10, fill: '#ff5a3a', font: 'monospace' });
  back += capsule([[382, 252], [382, 180]], 2.4, P.steel) + ellipse(382, 254, 10, 3, P.steel, { sw: 1 });
  back += path('M372 160l20 0l2 22l-24 0z', P.red, { sw: 1.3 }) + rect(376, 176, 12, 4, P.white, { sw: 0.6 }) + path('M378 180l2 8l4 -1l-2 -7', P.white, { sw: 0.6 }) + text(382, 172, 'TAKE A', { size: 4, fill: P.white });
  back += board(362, 88, 36, 28, 'TAKE A NUMBER', P.yellow, P.red, { size: 5 });
  // the case: enamel front, glass bowed over trays, the ledge
  const X0 = 40, X1 = 356;
  back += rect(X0, CT + 40, X1 - X0, 50, K.case, { sw: 1.6 }) + rect(X0, CT + 82, X1 - X0, 8, mix(K.case, P.dark, 0.4), { sw: 1.2 });
  back += rect(X0, CT + 40, X1 - X0, 5, trim, { sw: 1 });
  back += rect(X0 + 2, CT + 4, X1 - X0 - 4, 36, '#eef3ee', { sw: 0 });
  const nT = 5, tw = (X1 - X0 - 12) / nT;
  for (let i = 0; i < nT; i++) {
    back += deliTray(r, kind, X0 + 6 + i * tw, CT + 38, tw - 3) + deliTray(r, kind, X0 + 12 + i * tw, CT + 24, tw - 12);
    if (r.chance(0.6)) back += board(X0 + 8 + i * tw, CT + 26, 20, 7, `${price(r, 5, 18)}`, P.white, INK, { size: 4.5, sw: 0.6 });
  }
  back += path(`M${X0} ${CT + 40}L${X0} ${CT + 8}Q${X0 + 4} ${CT} ${X0 + 14} ${CT}L${X1 - 14} ${CT}Q${X1 - 4} ${CT} ${X1} ${CT + 8}L${X1} ${CT + 40}`, '#d6ecef', { op: 0.25, sw: 1.4 });
  for (let i = 0; i < 4; i++) back += line(X0 + 30 + i * 80, CT + 8, X0 + 46 + i * 80, CT + 30, { sw: 1.2, stroke: P.white, op: 0.7 });
  back += rect(X0 - 2, CT - 4, X1 - X0 + 4, 5, P.steel, { sw: 1 });
  // on top: a tray of samples or a jar of pickles, toothpicks
  back += rect(X0 + 20, CT - 18, 18, 14, '#d6ecef', { sw: 1, op: 0.9 }) + rect(X0 + 22, CT - 14, 14, 10, kind === 'appetizing' ? P.orange : P.green, { sw: 0, op: 0.7 }) + rect(X0 + 20, CT - 21, 18, 4, P.red, { sw: 0.8 });
  back += rect(X1 - 50, CT - 10, 26, 6, P.white, { sw: 0.8 }) + text(X1 - 37, CT - 12, 'TASTE', { size: 4 });
  if (kind === 'italian' && ambient(c)) back += flag('italy', 4, 32, 26);
  if (kind === 'jewish') back += rect(340, 230, 30, 34, P.woodDark, { sw: 1.3, rx: 3 }) + line(340, 240, 370, 240, { sw: 1 }) + line(340, 254, 370, 254, { sw: 1 }) + text(355, 249, 'PICKLES', { size: 4.4, fill: P.cream });
  return {
    back,
    slots: {
      left: { x: 112, y: 272, s: 1.88 }, center: { x: 200, y: 276, s: 1.95 }, right: { x: 288, y: 272, s: 1.88 },
      'back-left': { x: 70, y: 250, s: 1.45 }, 'back-center': { x: 186, y: 248, s: 1.42 }, 'back-right': { x: 318, y: 250, s: 1.45 },
      'behind-counter': { x: 200, y: 230, s: 1.5, cut: CT + 2, face: 0 },
      'behind-counter-2': { x: 296, y: 230, s: 1.48, cut: CT + 2 },
      'at-slicer': { x: 110, y: 228, s: 1.46, cut: CT + 2, face: 2 },
      'take-a-number': { x: 358, y: 266, s: 1.76, face: -1 },
      'in-doorway': { x: 18, y: 236, s: 1.42 },
    },
    crowd: [{ x: 150, y: 244, s: 1.4 }, { x: 250, y: 245, s: 1.4 }, { x: 40, y: 250, s: 1.46 }, { x: 330, y: 252, s: 1.48 }, { x: 96, y: 258, s: 1.6 }, { x: 386, y: 262, s: 1.7 }, { x: 150, y: 268, s: 1.8 }, { x: 250, y: 270, s: 1.82 }, { x: 30, y: 288, s: 2 }],
  };
}

// ---- 3. diner --------------------------------------------------------------------
const DINER_PAL = {
  red: { vinyl: P.red, wall: '#f0e2c4', trim: P.steel, counter: '#c9cfd2', floor: 'checker', fcol: '#e3ddd0' },
  teal: { vinyl: P.teal, wall: '#e9eee6', trim: P.steel, counter: '#c9d6d2', floor: 'checker', fcol: '#e0e2da' },
  green: { vinyl: P.green, wall: '#efe7cf', trim: P.wood, counter: P.woodDark, floor: 'tile', fcol: '#cfc4a8' },
  brown: { vinyl: '#8a5a3a', wall: '#e8d9bd', trim: P.wood, counter: P.woodDark, floor: 'planks', fcol: '#b98c62' },
  blue: { vinyl: P.navy, wall: '#e6ecf1', trim: P.steel, counter: '#c3ccd6', floor: 'checker', fcol: '#dfe3e6' },
};
function diner(c) {
  c.noTint = true;
  const r = c.r, o = c.opts, pal = pick(o.palette, DINER_PAL, 'red');
  const name = String(o.sign || 'CROSSTOWN DINER').toUpperCase();
  const booths = o.booths !== false, CT = 176;
  let back = room(c, { wall: pal.wall, floor: pal.fcol, fpat: pal.floor, FY: 228 });
  back += rect(0, 22, 400, 8, pal.vinyl, { sw: 1 }) + (o.greekKey ? path(Array.from({ length: 34 }, (_, i) => `M${i * 12} 28l0 -5l8 0l0 3l-4 0`).join(''), 'none', { sw: 0.8, stroke: P.white }) : '');
  // the windows over the booths, the name in neon on the glass
  back += windowOn(c, 0, 42, 188, 104, o.view || 'avenue', { mull: [0.5], sw: 2.6 });
  const neon = o.neon || 'OPEN 24 HOURS';
  back += rect(104, 50, 76, 16, '#3a2230', { rx: 3, sw: 1 }) + text(142, 61.5, neon, { size: fit(neon, 70, 8), fill: '#ff8a6a', weight: 700 });
  back += rect(-2, 146, 192, 6, pal.trim, { sw: 1.2 });
  // the booths: bench backs edge-on, tables in front (the tables go in front of the sitters)
  let front = '';
  const BS = 1.42, BY = 244;
  if (booths) {
    for (const [x0, x1] of [[4, 102], [104, 196]]) {
      for (const bx of [x0, x1 - 14]) back += rect(bx, 150, 14, BY - 150 - 4, pal.vinyl, { sw: 1.4, rx: 4 }) + shade(bx, 154, 14, 60, 'vlines', 0.35) + rect(bx - 1, 148, 16, 6, mix(pal.vinyl, INK, 0.25), { sw: 1, rx: 3 });
      back += rect(x0 + 10, BY - 46, 22, 10, pal.vinyl, { sw: 1.2, rx: 3 }) + rect(x1 - 32, BY - 46, 22, 10, pal.vinyl, { sw: 1.2, rx: 3 });
      const tx = (x0 + x1) / 2;
      back += rect(tx - 2.5, 184, 5, BY - 184, P.steel, { sw: 1 }) + ellipse(tx, BY, 12, 2.6, P.steel, { sw: 1 });
      back += rect(tx - 22, 178, 44, 7, o.tableCol || '#e6dcc4', { sw: 1.3, rx: 1.5 }) + rect(tx - 22, 184, 44, 3, pal.trim, { sw: 0.8 });
      back += rect(tx - 5, 168, 10, 10, P.steel, { sw: 0.9 }) + rect(tx - 3.5, 170, 7, 6, P.white, { sw: 0.4 }) + rect(tx + 8, 167, 4, 11, P.red, { sw: 0.8, rx: 1.5 }) + rect(tx - 12, 170, 4, 8, '#e9e2c8', { sw: 0.8 });
      back += rect(tx - 20, 175, 10, 3, P.white, { sw: 0.6 });
    }
    // a jukebox selector box on each table's wall end
    back += rect(44, 132, 14, 12, P.steel, { sw: 0.9, rx: 2 }) + rect(146, 132, 14, 12, P.steel, { sw: 0.9, rx: 2 });
  } else {
    // tables for two along the windows
    for (const tx of [52, 146]) {
      back += plasticChair(tx - 26, 242, 1.4, pal.vinyl) + scaled(tx + 26, 242, 1.4, () => line(-9, -30, -10, 0, { sw: 1.6 }) + line(9, -30, 10, 0, { sw: 1.6 }) + rect(-10, -58, 22, 26, pal.vinyl, { rx: 4 }) + rect(-12, -33, 24, 5, pal.vinyl, { rx: 2 }));
      back += rect(tx - 2.5, 186, 5, 56, P.steel, { sw: 1 }) + rect(tx - 22, 180, 44, 7, '#e6dcc4', { sw: 1.3 });
    }
  }
  // right side: menu boards, the clock, the kitchen pass, the coffee station
  back += board(204, 34, 120, 16, name, pal.vinyl, P.white, { size: 9.5, ls: 0.8 });
  back += menuBoard(r, 330, 34, 66, 70, o.specialsTitle || 'SPECIALS', o.specials || [['MEATLOAF', price(r, 14, 18)], ['DISCO FRIES', price(r, 9, 12)], ['MATZO BALL', price(r, 6, 8)], ['DEEP DISH APPLE', price(r, 5, 7)], ['EGG CREAM', price(r, 3, 5)]], { bg: P.white, fg: INK, acc: P.red });
  back += circle(212, 76, 10, P.white, { sw: 1.4 }) + line(212, 76, 212, 69, { sw: 1.3 }) + line(212, 76, 217, 78, { sw: 1 });
  back += rect(228, 62, 96, 56, mix(P.steel, INK, 0.2), { sw: 1.4 }) + rect(232, 70, 88, 46, '#5a5650', { sw: 1 });
  back += rect(230, 64, 92, 6, P.steel, { sw: 0.8 }) + line(232, 96, 320, 96, { sw: 1 });
  for (let i = 0; i < 6; i++) back += rect(236 + i * 14, 70, 10, 13, P.white, { sw: 0.6 }) + line(238 + i * 14, 74, 244 + i * 14, 74, { sw: 0.5 }) + line(238 + i * 14, 77, 243 + i * 14, 77, { sw: 0.5 });
  for (let i = 0; i < 3; i++) back += ellipse(250 + i * 28, 112, 11, 3, P.white, { sw: 1 }) + ellipse(250 + i * 28, 110, 7, 2.6, r.pick([P.yellow, '#b4524a', P.green, P.orange]), { sw: 0.7 });
  back += ellipse(276, 66, 18, 3, P.glow, { sw: 0, op: 0.8 });
  back += rect(332, 112, 64, 64, P.steel, { sw: 1.3 });
  for (let i = 0; i < 3; i++) back += rect(338 + i * 19, 150, 14, 4, P.dark, { sw: 0.8 }) + path(`M${340 + i * 19} 150l0 -12q0 -6 5 -6l1 0q5 0 5 6l0 12z`, i === 2 ? P.orange : P.dark, { sw: 0.9, op: 0.9 }) + rect(339 + i * 19, 132, 12, 4, i === 2 ? P.orange : P.dark, { sw: 0.7 });
  back += text(364, 124, 'DECAF · REG', { size: 4.6 });
  // the counter with its pie case and a sugar shaker
  back += rect(196, CT + 4, 204, 68, pal.counter, { sw: 1.6 }) + shade(196, CT + 10, 204, 50, pal.counter === P.woodDark ? 'planks' : 'vlines', 0.35) + rect(196, CT + 4, 204, 6, pal.vinyl, { sw: 1 });
  back += rect(194, CT - 1, 208, 6, mix(P.white, pal.trim, 0.3), { sw: 1.2, rx: 1.5 });
  if (o.pie !== false) {
    back += rect(206, CT - 50, 54, 50, '#e4f1f2', { sw: 1.4, op: 0.95 }) + rect(204, CT - 54, 58, 5, P.steel, { sw: 1 });
    for (let j = 0; j < 3; j++) {
      back += line(208, CT - 14 - j * 14, 258, CT - 14 - j * 14, { sw: 0.8 });
      for (let i = 0; i < 2; i++) { const px = 220 + i * 24, py = CT - 14 - j * 14; back += path(`M${px - 10} ${py}l0 -5q10 -5 20 0l0 5z`, r.pick(['#e3b25e', '#c84a4a', '#f3e9c8', '#6b3a2a', '#e8d070']), { sw: 0.8 }) + line(px - 10, py - 5, px + 10, py - 5, { sw: 0.5, op: 0.6 }); }
    }
    back += text(233, CT - 44, 'PIES', { size: 5 });
  }
  back += rect(300, CT - 14, 8, 14, '#e8f2f2', { sw: 0.9 }) + rect(300, CT - 17, 8, 4, P.steel, { sw: 0.7 }) + rect(312, CT - 9, 12, 9, P.white, { sw: 0.8 }) + rect(372, CT - 8, 20, 8, P.white, { sw: 0.8 }) + ellipse(382, CT - 9, 9, 2.4, P.white, { sw: 0.8 });
  // stools along the counter
  const stools = [244, 300, 356];
  for (const sx of stools) back += rect(sx - 2.5, 214, 5, 48, P.steel, { sw: 1 }) + ellipse(sx, 263, 12, 3, P.steel, { sw: 1 }) + rect(sx - 14, 205, 28, 9, pal.vinyl, { sw: 1.4, rx: 4 }) + rect(sx - 14, 212, 28, 3, P.steel, { sw: 0.8 });
  const slots = {
    left: { x: 108, y: 274, s: 1.9 }, center: { x: 200, y: 278, s: 1.95 }, right: { x: 282, y: 280, s: 1.95 },
    'back-left': { x: 64, y: 252, s: 1.48 }, 'back-center': { x: 172, y: 250, s: 1.45 }, 'back-right': { x: 270, y: 252, s: 1.48 },
    'behind-counter': { x: 334, y: 236, s: 1.45, cut: CT + 1, face: 0 },
    'at-coffee': { x: 372, y: 234, s: 1.42, cut: CT + 1, face: 2 },
    'stool-1': { x: stools[0], y: 263, s: 1.65, seat: true, face: 2 }, 'stool-2': { x: stools[1], y: 263, s: 1.65, seat: true, face: 2 }, 'stool-3': { x: stools[2], y: 263, s: 1.65, seat: true, face: 2 },
  };
  if (booths) Object.assign(slots, {
    'booth-1': { x: 30, y: BY, s: BS, seat: true, face: 1 }, 'booth-2': { x: 76, y: BY, s: BS, seat: true, face: -1 },
    'booth-3': { x: 130, y: BY, s: BS, seat: true, face: 1 }, 'booth-4': { x: 170, y: BY, s: BS, seat: true, face: -1 },
  });
  else Object.assign(slots, { 'table-1': { x: 26, y: 242, s: 1.4, seat: true, face: 1 }, 'table-2': { x: 172, y: 242, s: 1.4, seat: true, face: -1 } });
  return {
    back, front, slots,
    crowd: [{ x: 30, y: BY, s: BS, seat: true }, { x: 170, y: BY, s: BS, seat: true }, { x: 356, y: 263, s: 1.65, seat: true }, { x: 76, y: BY, s: BS, seat: true }, { x: 220, y: 250, s: 1.45 }, { x: 130, y: BY, s: BS, seat: true }, { x: 244, y: 263, s: 1.65, seat: true }, { x: 30, y: 290, s: 2 }, { x: 380, y: 292, s: 2 }],
  };
}

// ---- 4. pizzeria -----------------------------------------------------------------
const PIZZA_PAL = {
  red: { wall: P.white, tile: P.red, trim: P.red, floor: '#d9d2c2' },
  green: { wall: '#f4efdf', tile: P.green, trim: P.green, floor: '#d6cfbc' },
  black: { wall: P.white, tile: P.dark, trim: P.dark, floor: '#d8d8d2' },
  yellow: { wall: '#f6e6a8', tile: P.orange, trim: P.red, floor: '#d8cfba' },
  cream: { wall: '#efe2c2', tile: P.woodDark, trim: P.woodDark, floor: '#b98c62' },
};
// a whole pie in its tray, seen from slightly above, a few slices gone
function pie(r, cx, cy, rx, kind = 'plain', gone = 2) {
  const ry = rx * 0.32;
  let s = ellipse(cx, cy + 1.5, rx + 2, ry + 1.2, P.steel, { sw: 1 }) + ellipse(cx, cy, rx, ry, '#e9b65a', { sw: 1 }) + ellipse(cx, cy, rx - 2.5, ry - 1, kind === 'white' ? '#f6efda' : kind === 'grandma' ? '#c8463a' : '#e7c05e', { sw: 0 });
  if (kind === 'pepperoni') for (let i = 0; i < 9; i++) s += ellipse(cx + r.range(-rx * 0.7, rx * 0.7), cy + r.range(-ry * 0.6, ry * 0.6), 2.2, 0.9, '#b03a2e', { sw: 0 });
  if (kind === 'grandma') for (let i = 0; i < 6; i++) s += circle(cx + r.range(-rx * 0.6, rx * 0.6), cy + r.range(-ry * 0.5, ry * 0.5), 1.4, P.white, { sw: 0 });
  if (kind === 'white') for (let i = 0; i < 4; i++) s += circle(cx + r.range(-rx * 0.6, rx * 0.6), cy + r.range(-ry * 0.5, ry * 0.5), 1.2, P.green, { sw: 0 });
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 4; s += line(cx - Math.cos(a) * rx, cy - Math.sin(a) * ry, cx + Math.cos(a) * rx, cy + Math.sin(a) * ry, { sw: 0.5, op: 0.6 }); }
  if (gone) s += path(`M${cx} ${cy}L${cx + rx} ${cy}A${rx} ${ry} 0 0 1 ${cx + rx * Math.cos(gone * 0.785)} ${cy + ry * Math.sin(gone * 0.785)}Z`, P.steel, { sw: 0.8 });
  return s;
}
function pizzeria(c) {
  c.noTint = true;
  const r = c.r, o = c.opts, pal = pick(o.palette, PIZZA_PAL, 'red');
  const name = String(o.sign || 'TRE FRATELLI PIZZERIA').toUpperCase(), slice = o.slicePrice || '$3.50', CT = 172;
  let back = room(c, { wall: pal.wall, floor: pal.floor, fpat: pal.floor === '#b98c62' ? 'planks' : 'checker', FY: 228, wpat: 'smalltile', wop: 0.35 });
  // a band of coloured tile at waist height and the name over everything
  back += rect(0, 140, 400, 12, pal.tile, { sw: 1 }) + shade(0, 140, 400, 12, 'smalltile', 0.5);
  back += rect(0, 22, 400, 20, pal.trim, { sw: 1.2 }) + text(200, 37, name, { size: fit(name, 300, 13), fill: P.white, ls: 1.2 });
  // the menu
  const items = o.menu || [['PLAIN SLICE', slice], ['PEPPERONI', o.dollar ? '$2.00' : '$4.25'], ['GRANDMA', o.dollar ? '$2.50' : '$4.50'], ['SICILIAN', o.dollar ? '$2.50' : '$4.25'], ['CALZONE', '$8.00'], ['GARLIC KNOTS 6', '$3.00']];
  back += menuBoard(r, 160, 46, 110, 70, o.dollar ? 'HOT SLICE' : 'PIZZA', items.slice(0, 6), { bg: P.dark, acc: P.yellow });
  back += menuBoard(r, 274, 46, 56, 70, 'HEROS', [['MEATBALL', '$11'], ['CHICKEN PARM', '$13'], ['EGGPLANT', '$11'], ['SAUSAGE & PEP', '$12']], { bg: P.dark, acc: P.yellow });
  // the ovens
  if (o.oven === 'coal') {
    back += rect(10, 74, 140, 154, mix(P.brick, P.dark, 0.15), { sw: 1.5 }) + shade(10, 74, 140, 154, 'brick', 0.6);
    back += path('M38 168L38 140Q80 104 122 140L122 168Z', '#2a1a14', { sw: 1.6 }) + path('M50 168Q80 150 110 168Z', '#f3a040', { sw: 0 }) + path('M62 168Q80 158 98 168Z', P.glow, { sw: 0 });
    back += rect(26, 168, 108, 6, P.dark, { sw: 1 }) + text(80, 92, 'COAL OVEN', { size: 8, fill: P.cream, ls: 1 }) + text(80, 102, 'EST. 1933', { size: 5, fill: P.cream });
    back += capsule([[140, 70], [146, 174]], 2, P.wood) + rect(136, 172, 18, 10, P.steel, { sw: 1 });
  } else {
    for (let j = 0; j < 2; j++) {
      const y = 76 + j * 44;
      back += rect(16, y, 136, 42, P.steel, { sw: 1.4 }) + shade(16, y, 136, 42, 'vlines', 0.3) + rect(24, y + 14, 120, 20, '#4a4540', { sw: 1.2 }) + rect(24, y + 12, 120, 4, P.dark, { sw: 0.8 }) + capsule([[36, y + 10], [132, y + 10]], 2, P.dark);
      back += circle(140, y + 5, 3, P.white, { sw: 0.8 }) + line(140, y + 5, 142, y + 3, { sw: 0.6 });
      if (r.chance(0.5)) back += ellipse(64 + j * 30, y + 26, 16, 4, '#e7c05e', { sw: 0.8 });
    }
    back += rect(16, 164, 136, 64, P.steel, { sw: 1.4 }) + line(16, 196, 152, 196, { sw: 1 });
  }
  // pizza boxes, the cans of tomatoes, the shaker shelf, a picture of the old country
  for (let i = 0; i < 7; i++) back += rect(276, 134 - i * 5, 50, 5, P.white, { sw: 0.9 }) + line(280, 136.5 - i * 5, 322, 136.5 - i * 5, { sw: 0.5, stroke: P.red });
  for (let i = 0; i < 3; i++) back += rect(162 + i * 14, 120, 12, 16, P.red, { sw: 0.9 }) + rect(162 + i * 14, 124, 12, 6, P.green, { sw: 0 });
  if (o.photos !== false) {
    for (let i = 0; i < 4; i++) {
      const fx = 336 + (i % 2) * 30, fy = 50 + (i >> 1) * 40;
      back += rect(fx, fy, 26, 34, P.woodDark, { sw: 1.1 }) + rect(fx + 3, fy + 3, 20, 28, r.pick(['#d8d0bc', '#c9c2b0', '#e2d8c0']), { sw: 0.6 });
      back += circle(fx + 13, fy + 14, 5, r.pick(['#e6b790', '#cf9a6c', '#b07a4f']), { sw: 0.6 }) + rect(fx + 7, fy + 20, 12, 11, r.pick([P.dark, P.navy, P.slate]), { sw: 0.5, rx: 3 });
    }
  }
  // the window and the standing ledge on the right
  back += windowOn(c, 334, 136, 66, 70, o.view || 'avenue', { sw: 2.2 });
  back += rect(330, 200, 70, 7, P.wood, { sw: 1.2 }) + rect(334, 207, 4, 34, P.dark, { sw: 0.8 });
  for (let i = 0; i < 4; i++) back += rect(344 + i * 11, 186, 7, 14, ['#f3e2c0', '#c84a3a', '#7a8a3a', '#f6f1e0'][i], { sw: 0.8, rx: 1.5 }) + rect(344 + i * 11, 184, 7, 3, P.steel, { sw: 0.6 });
  back += rect(388, 186, 10, 14, P.steel, { sw: 0.8 }) + rect(389, 188, 8, 6, P.white, { sw: 0 });
  // the counter: tiled front, slices under the sneeze glass at the left end, register at the right
  const X0 = 30, X1 = 326;
  back += rect(X0, CT + 4, X1 - X0, 68, pal.wall, { sw: 1.6 }) + shade(X0, CT + 4, X1 - X0, 68, 'smalltile', 0.5) + rect(X0, CT + 4, X1 - X0, 10, pal.tile, { sw: 1 });
  back += board(X0 + 80, CT + 26, 60, 20, `SLICE ${slice}`, P.yellow, P.red, { size: 9 }) + board(X0 + 150, CT + 26, 50, 14, 'NO CHECKS', P.white, INK, { size: 5.5 });
  back += rect(X0 - 2, CT - 2, X1 - X0 + 4, 7, P.steel, { sw: 1.2 });
  back += rect(96, CT - 38, 126, 36, '#e7f2f2', { sw: 1.3, op: 0.6 });
  back += pie(r, 124, CT - 9, 22, 'plain', 3) + pie(r, 172, CT - 9, 22, 'pepperoni', 1) + pie(r, 124, CT - 25, 19, o.dollar ? 'plain' : 'white', 2) + pie(r, 194, CT - 25, 19, 'grandma', 0);
  back += rect(94, CT - 40, 130, 4, P.steel, { sw: 1 }) + line(100, CT - 34, 112, CT - 20, { sw: 1.2, stroke: P.white, op: 0.8 });
  back += rect(270, CT - 14, 34, 12, P.cream, { rx: 2 }) + rect(276, CT - 27, 22, 13, P.dark, { rx: 1.5 }) + rect(278, CT - 25, 18, 7, '#9fd5b0', { sw: 0.4 }) + rect(240, CT - 6, 22, 4, P.white, { sw: 0.7 }) + rect(240, CT - 9, 22, 3, P.white, { sw: 0.7 });
  back += path(`M${X0 + 8} ${CT - 2}l26 0l-3 -6l-20 0z`, P.wood, { sw: 0.9 });
  return {
    back,
    slots: {
      left: { x: 110, y: 272, s: 1.88 }, center: { x: 196, y: 276, s: 1.95 }, right: { x: 284, y: 274, s: 1.9 },
      'back-left': { x: 66, y: 250, s: 1.45 }, 'back-center': { x: 186, y: 248, s: 1.42 }, 'back-right': { x: 300, y: 250, s: 1.45 },
      'behind-counter': { x: 254, y: 232, s: 1.5, cut: CT, face: 0 },
      'at-oven': { x: 88, y: 230, s: 1.48, cut: CT, face: -1 },
      'at-ledge': { x: 356, y: 266, s: 1.78, face: 1 },
    },
    crowd: [{ x: 150, y: 244, s: 1.4 }, { x: 236, y: 245, s: 1.4 }, { x: 40, y: 250, s: 1.46 }, { x: 330, y: 252, s: 1.48 }, { x: 380, y: 262, s: 1.7 }, { x: 150, y: 266, s: 1.75 }, { x: 240, y: 268, s: 1.8 }, { x: 24, y: 288, s: 2 }, { x: 376, y: 292, s: 2 }],
  };
}

// ---- 5. takeout counter ----------------------------------------------------------
// cuisine: chinese caribbean halal dominican chicken mexican
const TAKEOUT = {
  chinese: { sign: 'NEW LUCKY STAR KITCHEN', wall: '#f3e7c8', board: P.red, ink: P.yellow, plates: [P.orange, P.green, '#d9b27a', P.yellow, '#b4423a', '#c97a3a', P.white, '#7a4a2a'],
    items: ['GENERAL TSO', 'BROCCOLI BEEF', 'LO MEIN', 'FRIED RICE', 'SPARE RIBS', 'SESAME CHICKEN', 'WONTON SOUP', 'BEEF CHOW FUN'], list: [['EGG ROLL', '$2.25'], ['4 WINGS W/ FRIES', '$8.50'], ['QT FRIED RICE', '$9.75'], ['LUNCH SPECIAL', '$8.95']] },
  caribbean: { sign: 'ISLAND POT ROTI & DOUBLES', wall: '#f4e6a4', board: P.green, ink: P.yellow, plates: ['#a8642e', P.yellow, '#7a3a1e', P.orange, P.green, '#c8a05a', P.red, '#e8c87a'],
    items: ['CURRY GOAT', 'DOUBLES', 'OXTAIL', 'ROTI', 'STEW CHICKEN', 'PELAU', 'BAKE & SHARK', 'CALLALOO'], list: [['DOUBLES', '$2.50'], ['ROTI SM/LG', '$12/$16'], ['SORREL', '$4'], ['MAUBY', '$3']] },
  jerk: { sign: 'YARD TASTE JERK CENTER', wall: '#efe0b4', board: INK, ink: P.yellow, plates: ['#5a2a1e', P.orange, '#7a3a1e', P.yellow, P.green, '#a8642e', P.red, '#e8c87a'],
    items: ['JERK CHICKEN', 'OXTAIL', 'CURRY GOAT', 'ESCOVITCH FISH', 'ACKEE & SALTFISH', 'BROWN STEW', 'PATTIES', 'RICE & PEAS'], list: [['BEEF PATTY', '$3'], ['COCO BREAD', '$1.50'], ['SM OXTAIL', '$16'], ['CARROT JUICE', '$5']] },
  halal: { sign: 'LAHORE GRILL', wall: '#e3efe1', board: '#2f6b4a', ink: P.white, plates: ['#c8803a', P.yellow, '#b4523a', P.white, P.green, '#e0a04a', P.red, '#8a5a3a'],
    items: ['CHICKEN TIKKA', 'SEEKH KABAB', 'BIRYANI', 'NIHARI', 'CHANA', 'HALEEM', 'GYRO OVER RICE', 'NAAN'], list: [['CHAI', '$2'], ['SAMOSA 2', '$3'], ['LASSI', '$4.50'], ['PLATTER', '$12']] },
  dominican: { sign: 'EL SABOR RESTAURANT', wall: '#f1dcc4', board: P.navy, ink: P.white, plates: ['#8a5a3a', P.yellow, '#c8a05a', '#6a3a2a', P.green, P.orange, '#e8d8a0', P.red],
    items: ['PERNIL', 'MOROS', 'POLLO GUISADO', 'MANGÚ', 'TOSTONES', 'SANCOCHO', 'CHICHARRÓN', 'HABICHUELAS'], list: [['PLATO DEL DÍA', '$12'], ['MORIR SOÑANDO', '$4'], ['BATIDA', '$5'], ['CAFÉ', '$1.50']] },
  chicken: { sign: 'SUNRISE CHICKEN & FISH', wall: '#f6ecd6', board: P.red, ink: P.white, plates: ['#c8803a', P.yellow, '#b4623a', '#e0a04a', P.white, '#d9b27a', P.red, P.green],
    items: ['2PC & FRIES', 'WINGS 10PC', 'WHITING', 'SHRIMP BASKET', 'TENDERS', 'FISH SANDWICH', 'PHILLY', 'BURGER DELUXE'], list: [['4 WINGS', '$5.99'], ['FRIES', '$3.50'], ['BISCUIT', '$1.25'], ['COMBO', '$9.99']] },
  mexican: { sign: 'TAQUERÍA PUEBLA', wall: '#f3d6c0', board: P.green, ink: P.white, plates: ['#a8642e', P.green, P.red, P.yellow, '#7a3a1e', P.orange, P.white, '#c8a05a'],
    items: ['TACOS AL PASTOR', 'CEMITA', 'TORTA', 'MOLE POBLANO', 'TAMALES', 'ENCHILADAS', 'POZOLE', 'TLAYUDA'], list: [['TACO', '$3.50'], ['HORCHATA', '$4'], ['QUESADILLA', '$9'], ['TAMAL', '$2.50']] },
};
// a photo tile of a plate of food for the backlit board
function plateTile(r, x, y, w, h, col, cap, n) {
  let s = rect(x, y, w, h, '#fffaf0', { sw: 0.9 }) + rect(x + 1, y + 1, w - 2, h - 9, mix(P.cream, P.wood, 0.25), { sw: 0 });
  const cx = x + w / 2, cy = y + (h - 9) / 2 + 1;
  s += ellipse(cx, cy, w * 0.38, (h - 9) * 0.36, P.white, { sw: 0.7 }) + ellipse(cx - 3, cy, w * 0.22, (h - 9) * 0.22, col, { sw: 0.5 }) + ellipse(cx + 5, cy + 1, w * 0.13, (h - 9) * 0.16, r.pick([P.white, P.green, P.yellow, '#e8d8a0']), { sw: 0.5 });
  s += rect(x + 1, y + 1, 7, 6, P.red, { sw: 0 }) + text(x + 4.5, y + 6, String(n), { size: 4.5, fill: P.white });
  s += text(cx, y + h - 2.5, cap, { size: fit(cap, w - 2, 4.6) });
  return s;
}
function takeout(c) {
  c.noTint = true;
  const r = c.r, o = c.opts;
  const cu = TAKEOUT[o.cuisine] ? o.cuisine : 'chinese', K = TAKEOUT[cu];
  const name = String(o.sign || K.sign).toUpperCase(), turn = !!o.turnstile, CT = 170;
  let back = room(c, { wall: o.wall || K.wall, floor: '#d6d0c2', fpat: 'tile', FY: 228 });
  // the backlit board: the name, two rows of numbered photos, a list
  back += rect(10, 24, 380, 80, P.dark, { sw: 1.6 }) + rect(14, 27, 372, 14, K.board, { sw: 1 }) + text(200, 37.5, name, { size: fit(name, 300, 10), fill: K.ink, ls: 1 });
  for (let i = 0; i < 8; i++) back += plateTile(r, 16 + (i % 4) * 46, 44 + (i >> 2) * 30, 44, 28, K.plates[i], K.items[i], i + 1);
  back += menuBoard(r, 202, 44, 86, 58, cu === 'dominican' ? 'MENÚ' : 'MENU', K.list, { bg: '#2a2622', acc: P.yellow });
  back += rect(292, 44, 92, 58, '#fffaf0', { sw: 0.9 }) + text(338, 56, cu === 'chinese' ? 'LUNCH SPECIAL' : cu === 'dominican' ? 'ESPECIAL' : 'DAILY SPECIAL', { size: 6, fill: P.red }) + text(338, 70, cu === 'chinese' ? '11AM–3PM' : 'MON–SAT', { size: 5.5 }) + text(338, 86, cu === 'chinese' ? '$8.95' : '$12', { size: 12, fill: P.red, weight: 700 }) + text(338, 97, 'W/ SODA', { size: 4.6 });
  // the door at the left, the kitchen doorway with its strip curtain, the TV
  back += door(c, 2, 108, 34, 120, o.view || 'avenue', { hours: cu === 'chinese' ? '11AM–1AM' : '7AM–11PM' });
  back += rect(268, 110, 40, 60, '#3a3430', { sw: 1.3 });
  for (let i = 0; i < 6; i++) back += rect(270 + i * 6.2, 110, 5.4, 58, '#d6ecef', { sw: 0.4, op: 0.75 });
  back += rect(318, 108, 40, 26, P.dark, { rx: 2 }) + rect(321, 111, 34, 20, r.pick(['#8fb4c8', '#9fc8a8', '#c8a89f']), { sw: 0.5 }) + line(338, 134, 338, 140, { sw: 1.2 });
  // a calendar, a flag, a waving cat — what the shop keeps on its wall
  if (cu === 'chinese') back += rect(214, 112, 20, 28, P.red, { sw: 0.9 }) + rect(216, 120, 16, 18, P.white, { sw: 0.5 }) + text(224, 118, '福', { size: 6, fill: P.yellow });
  if (o.flag) back += flag(o.flag, 210, 114, 26);
  // the counter
  const X0 = 40, X1 = turn ? 300 : 310;
  back += rect(X0, CT + 4, X1 - X0, 70, o.counter || mix(K.board, P.dark, 0.2), { sw: 1.6 }) + shade(X0, CT + 8, X1 - X0, 66, turn ? 'vlines' : 'planks', 0.35);
  back += rect(X0 - 2, CT - 2, X1 - X0 + 4, 7, P.steel, { sw: 1.2 });
  back += board(X0 + 20, CT + 22, 60, 14, cu === 'dominican' ? 'NO FIAMOS' : 'CASH ONLY', P.white, P.red, { size: 6 }) + board(X0 + 90, CT + 22, 56, 14, 'WE DELIVER', P.yellow, INK, { size: 6 });
  back += rect(X0 + 156, CT + 20, 28, 34, P.white, { sw: 0.8 }) + text(X0 + 170, CT + 30, 'MENU', { size: 5 }) + line(X0 + 160, CT + 36, X0 + 180, CT + 36, { sw: 0.5 }) + line(X0 + 160, CT + 42, X0 + 180, CT + 42, { sw: 0.5 });
  // the warmer, the sauce packets, the bag waiting with a receipt stapled on
  if (cu === 'caribbean' || cu === 'jerk') {
    back += rect(X0 + 4, CT - 30, 52, 28, '#f3d39a', { sw: 1.3, op: 0.95 }) + text(X0 + 30, CT - 22, 'PATTIES', { size: 5.5, fill: P.red });
    for (let i = 0; i < 4; i++) back += path(`M${X0 + 8 + i * 12} ${CT - 4}l10 0q0 -8 -5 -9q-5 1 -5 9z`, '#e8b04a', { sw: 0.8 });
  } else if (cu === 'halal') {
    back += rect(X0 + 22, CT - 50, 4, 48, P.steel, { sw: 0.8 }) + path(`M${X0 + 12} ${CT - 44}l24 0l-4 36l-16 0z`, '#9a5a3a', { sw: 1.2 }) + shade(X0 + 12, CT - 44, 24, 36, 'hlines', 0.5) + rect(X0 + 40, CT - 44, 8, 40, '#d84a2a', { sw: 0.8, op: 0.8 });
  } else if (cu === 'chicken') {
    back += rect(X0 + 4, CT - 34, 56, 32, '#f3c08a', { sw: 1.3 }) + rect(X0 + 4, CT - 34, 56, 6, P.red, { sw: 1 });
    for (let i = 0; i < 5; i++) back += ellipse(X0 + 12 + i * 10, CT - 8, 5, 4, '#c8803a', { sw: 0.8 });
  } else if (cu === 'dominican' || cu === 'mexican') {
    back += rect(X0 + 2, CT - 16, 120, 14, P.steel, { sw: 1.2 });
    for (let i = 0; i < 4; i++) back += rect(X0 + 5 + i * 29, CT - 14, 26, 8, r.pick(['#8a5a3a', P.yellow, '#c8a05a', P.red, P.green]), { sw: 0.7 });
    back += rect(X0, CT - 40, 124, 4, P.steel, { sw: 1 }) + rect(X0 + 2, CT - 36, 120, 22, '#e7f2f2', { sw: 1, op: 0.4 });
  } else {
    back += scaled(X0 + 28, CT - 2, 1.4, () => circle(0, -14, 7, P.white, { sw: 1 }) + rect(-7, -10, 14, 10, P.white, { sw: 1, rx: 3 }) + path('M5 -16l5 -8l2 3z', P.white, { sw: 0.8 }) + circle(-3, -15, 0.8, INK, { sw: 0 }) + circle(3, -15, 0.8, INK, { sw: 0 }) + rect(-5, -6, 10, 3, P.red, { sw: 0 }));
  }
  back += path(`M${X0 + 134} ${CT - 2}l18 0l2 -24l-22 0z`, P.white, { sw: 1 }) + path(`M${X0 + 136} ${CT - 26}q9 -6 18 0`, 'none', { sw: 0.8 }) + rect(X0 + 140, CT - 22, 10, 6, P.white, { sw: 0.6 });
  back += rect(X0 + 166, CT - 8, 18, 6, P.red, { sw: 0.7 }) + rect(X0 + 170, CT - 12, 10, 4, P.green, { sw: 0.5 });
  back += rect(X1 - 44, CT - 14, 30, 12, P.cream, { rx: 2 }) + rect(X1 - 40, CT - 26, 22, 12, P.dark, { rx: 1.5 });
  let front = '';
  if (turn) {
    // bulletproof plexi to the ceiling of the counter, the speaking holes, the turnstile drum
    back += rect(X0, 104, X1 - X0, CT - 106, '#d6ecef', { op: 0.3, sw: 0 }) + rect(X0, 102, X1 - X0, 4, P.steel, { sw: 1 });
    for (const px of [X0 + 2, X1 - 4]) back += rect(px, 104, 3, CT - 106, P.steel, { sw: 0.8 });
    for (let i = 0; i < 12; i++) back += circle(196 + (i % 4) * 4, 124 + (i >> 2) * 4, 1, P.dark, { sw: 0 });
    back += path(`M172 ${CT - 2}L172 ${CT - 30}Q200 ${CT - 40} 228 ${CT - 30}L228 ${CT - 2}Z`, P.steel, { sw: 1.4 }) + path(`M176 ${CT - 4}L176 ${CT - 26}Q200 ${CT - 34} 224 ${CT - 26}L224 ${CT - 4}Z`, '#d6ecef', { sw: 0.9, op: 0.7 }) + rect(184, CT - 14, 16, 10, P.white, { sw: 0.7 });
    back += board(X1 - 70, 108, 56, 12, 'PAY HERE', P.yellow, P.red, { size: 6 });
    front += rect(152, 104, 4, CT - 110, P.steel, { sw: 0.9 }) + rect(246, 104, 4, CT - 110, P.steel, { sw: 0.9 });
    front += line(160, 112, 172, 130, { sw: 1.2, stroke: P.white, op: 0.5 }) + line(230, 112, 240, 126, { sw: 1.2, stroke: P.white, op: 0.5 });
  }
  // the waiting bench along the right wall
  const BX = turn ? 310 : 318;
  back += rect(BX, 172, 86, 30, mix(o.bench || P.wood, P.dark, 0.1), { sw: 1.3 }) + rect(BX - 2, 206, 90, 8, o.bench || P.wood, { sw: 1.3 }) + rect(BX + 4, 214, 5, 38, P.dark, { sw: 0.8 }) + rect(BX + 76, 214, 5, 38, P.dark, { sw: 0.8 });
  back += rect(BX + 30, 199, 18, 7, P.white, { sw: 0.7 }) + line(BX + 32, 202, BX + 46, 202, { sw: 0.4 });
  return {
    back, front,
    slots: {
      left: { x: 112, y: 272, s: 1.88 }, center: { x: 200, y: 276, s: 1.95 }, right: { x: 282, y: 274, s: 1.9 },
      'back-left': { x: 70, y: 250, s: 1.45 }, 'back-center': { x: 176, y: 248, s: 1.42 }, 'back-right': { x: 262, y: 250, s: 1.45 },
      'behind-counter': { x: 200, y: 232, s: 1.5, cut: CT, face: 0 },
      'in-kitchen-door': { x: 288, y: 226, s: 1.3, cut: CT },
      'at-window': { x: 202, y: 262, s: 1.8, face: 2 },
      'bench-1': { x: BX + 22, y: 252, s: 1.55, seat: true, face: 0 }, 'bench-2': { x: BX + 62, y: 252, s: 1.55, seat: true, face: 0 },
      'in-doorway': { x: 20, y: 232, s: 1.4 },
    },
    crowd: [{ x: BX + 62, y: 252, s: 1.55, seat: true }, { x: 140, y: 246, s: 1.4 }, { x: 240, y: 247, s: 1.42 }, { x: 40, y: 252, s: 1.48 }, { x: BX + 22, y: 252, s: 1.55, seat: true }, { x: 160, y: 266, s: 1.75 }, { x: 250, y: 268, s: 1.8 }, { x: 28, y: 288, s: 2 }, { x: 378, y: 292, s: 2 }],
  };
}

// ---- 6. bakery or café -------------------------------------------------------------
// kind: panaderia chinese lebanese italian kosher cafe
const BAKERY = {
  panaderia: { sign: 'PANADERÍA SANTA ROSA', wall: '#f6d9c4', trim: P.rose, ink: P.white, board: [['CONCHAS', '$1.25'], ['OREJAS', '$1.50'], ['BOLILLO', '$0.75'], ['TRES LECHES', '$4.50'], ['CHAMPURRADO', '$3']], title: 'PAN DULCE', espresso: false, tongs: true },
  chinese: { sign: 'FRAGRANT HARBOR BAKERY', wall: '#f4ecd6', trim: P.red, ink: P.yellow, board: [['EGG TART', '$1.75'], ['BBQ PORK BUN', '$1.95'], ['PINEAPPLE BUN', '$1.50'], ['SWISS ROLL', '$2.50'], ['MILK TEA', '$3.25']], title: '餅家 · BAKERY', espresso: false, tongs: true },
  lebanese: { sign: 'CEDAR OVEN BAKERY', wall: '#eee6d0', trim: P.green, ink: P.white, board: [['ZAATAR MANAKISH', '$4'], ['CHEESE PIE', '$4.50'], ['SPINACH PIE', '$4'], ['BAKLAVA LB', '$16'], ['KNAFEH', '$6']], title: 'FROM THE OVEN', espresso: false, tongs: false },
  italian: { sign: 'PASTICCERIA DEL VECCHIO', wall: '#f1e2d0', trim: P.green, ink: P.white, board: [['CANNOLI', '$3.75'], ['SFOGLIATELLA', '$4'], ['RAINBOW COOKIES LB', '$22'], ['ESPRESSO', '$2.50'], ['CAPPUCCINO', '$4']], title: 'PASTICCERIA', espresso: true, tongs: false },
  kosher: { sign: 'GOTTLIEB\'S BAKE SHOP', wall: '#eef0ea', trim: P.navy, ink: P.white, board: [['BLACK & WHITE', '$3.25'], ['CHOCOLATE BABKA', '$14'], ['RUGELACH LB', '$16'], ['CHALLAH', '$7'], ['HAMANTASCHEN', '$2']], title: 'KOSHER · PAREVE', espresso: false, tongs: false },
  cafe: { sign: 'SMALL HOURS CAFÉ', wall: '#e4e8e0', trim: P.dark, ink: P.white, board: [['DRIP', '$3'], ['CORTADO', '$4.50'], ['OAT LATTE', '$6'], ['CROISSANT', '$4.25'], ['EGG SANDWICH', '$9']], title: 'COFFEE', espresso: true, tongs: false },
};
// one pastry, about 10 units wide, sitting on y
function pastry(r, kind, x, y) {
  const k = kind === 'cafe' ? r.pick(['croissant', 'muffin', 'cookie', 'scone']) : r.pick({ panaderia: ['concha', 'concha', 'oreja', 'cuerno'], chinese: ['tart', 'bun', 'bun', 'roll'], lebanese: ['manakish', 'baklava', 'pie', 'baklava'], italian: ['cannoli', 'rainbow', 'sfog', 'cookie'], kosher: ['bw', 'babka', 'rugelach', 'bw'] }[kind]);
  switch (k) {
    case 'concha': return path(`M${x - 5} ${y}q0 -7 5 -7q5 0 5 7z`, r.pick(['#f3c8d0', '#f6efe0', '#8a5a3a', '#f3dd8a']), { sw: 0.8 }) + path(`M${x - 3} ${y - 3}l6 0M${x - 2} ${y - 5}l4 0`, 'none', { sw: 0.5 });
    case 'oreja': return path(`M${x} ${y}q-6 -2 -5 -6q3 -2 5 1q2 -3 5 -1q1 4 -5 6z`, '#d9a55a', { sw: 0.8 });
    case 'cuerno': return path(`M${x - 6} ${y}q6 -9 12 0z`, '#e0a04a', { sw: 0.8 }) + line(x - 2, y - 4, x - 1, y, { sw: 0.5 }) + line(x + 2, y - 4, x + 1, y, { sw: 0.5 });
    case 'tart': return path(`M${x - 5} ${y}l1 -4l8 0l1 4z`, '#e0b060', { sw: 0.8 }) + ellipse(x, y - 4, 4, 1.4, '#f6d84a', { sw: 0.5 });
    case 'bun': return ellipse(x, y - 3, 5.4, 3.4, r.pick(['#d9963a', '#e8b860', '#f6efe0']), { sw: 0.8 }) + (r.chance(0.5) ? path(`M${x - 3} ${y - 5}l6 0`, 'none', { sw: 0.5 }) : '');
    case 'roll': return rect(x - 6, y - 6, 12, 6, '#f3dfb0', { sw: 0.8, rx: 3 }) + path(`M${x - 4} ${y - 3}q2 -3 4 0t4 0`, 'none', { sw: 0.6, stroke: '#8a5a3a' });
    case 'manakish': return ellipse(x, y - 2, 6, 2.2, '#e0b060', { sw: 0.8 }) + ellipse(x, y - 2.6, 4.6, 1.4, '#6a7a3a', { sw: 0 });
    case 'baklava': return poly([[x - 5, y], [x, y - 4], [x + 5, y], [x, y + 0.01]], '#d9a040', { sw: 0.7 }) + circle(x, y - 2, 0.8, P.green, { sw: 0 });
    case 'pie': return path(`M${x - 5} ${y}l5 -6l5 6z`, '#e3b06a', { sw: 0.8 });
    case 'cannoli': return rect(x - 6, y - 4, 12, 4, '#d9a050', { sw: 0.8, rx: 2 }) + circle(x - 6, y - 2, 1.8, P.white, { sw: 0.5 }) + circle(x + 6, y - 2, 1.8, P.white, { sw: 0.5 });
    case 'rainbow': return rect(x - 5, y - 6, 10, 2, P.green, { sw: 0.4 }) + rect(x - 5, y - 4, 10, 2, P.yellow, { sw: 0.4 }) + rect(x - 5, y - 2, 10, 2, P.red, { sw: 0.4 }) + rect(x - 5, y - 7, 10, 1, '#4a2a1a', { sw: 0 });
    case 'sfog': return path(`M${x - 5} ${y}q0 -6 5 -7q5 2 5 7z`, '#e0a04a', { sw: 0.8 }) + path(`M${x - 3} ${y - 1}q1 -4 3 -5M${x} ${y}q1 -4 3 -4`, 'none', { sw: 0.5 });
    case 'bw': return ellipse(x, y - 1.6, 5.6, 2, P.white, { sw: 0.8 }) + path(`M${x} ${y - 3.6}a5.6 2 0 0 1 0 4z`, '#3a2a1e', { sw: 0 });
    case 'babka': return rect(x - 6, y - 7, 12, 7, '#8a5a3a', { sw: 0.8, rx: 2 }) + path(`M${x - 5} ${y - 4}q2 -3 4 0t4 0`, 'none', { sw: 0.6, stroke: '#e8c88a' });
    case 'rugelach': return path(`M${x - 4} ${y}q-2 -5 2 -6q5 0 6 6z`, '#c8803a', { sw: 0.8 });
    case 'croissant': return path(`M${x - 6} ${y}q6 -10 12 0q-6 -3 -12 0z`, '#e0a04a', { sw: 0.8 });
    case 'muffin': return rect(x - 4, y - 4, 8, 4, P.white, { sw: 0.6 }) + ellipse(x, y - 5, 5, 3, '#8a5a3a', { sw: 0.7 });
    case 'scone': return path(`M${x - 5} ${y}l5 -6l5 6z`, '#e3c07a', { sw: 0.8 });
    default: return circle(x, y - 2.5, 3.4, '#d9a050', { sw: 0.8 }) + circle(x - 1, y - 3, 0.6, '#3a2a1e', { sw: 0 });
  }
}
function espressoMachine(x, y, col = P.steel) {
  return rect(x, y - 30, 56, 30, col, { sw: 1.4, rx: 2 }) + rect(x - 2, y - 34, 60, 5, P.dark, { sw: 1 }) + rect(x + 6, y - 26, 44, 8, mix(col, P.white, 0.3), { sw: 0.8 })
    + rect(x + 10, y - 16, 8, 5, P.dark, { sw: 0.7 }) + rect(x + 38, y - 16, 8, 5, P.dark, { sw: 0.7 }) + line(x + 14, y - 11, x + 14, y - 6, { sw: 1 }) + line(x + 42, y - 11, x + 42, y - 6, { sw: 1 }) + circle(x + 28, y - 22, 3, P.white, { sw: 0.7 })
    + rect(x + 22, y - 38, 12, 4, P.white, { sw: 0.6 }) + rect(x + 36, y - 38, 12, 4, P.white, { sw: 0.6 });
}
function bakery(c) {
  c.noTint = true;
  const r = c.r, o = c.opts, kind = BAKERY[o.kind] ? o.kind : 'cafe', K = BAKERY[kind];
  const name = String(o.sign || K.sign).toUpperCase(), CT = 160, trim = o.trim || K.trim;
  const floorWood = kind === 'cafe' || kind === 'italian' || o.floor === 'wood';
  let back = room(c, { wall: o.wall || K.wall, floor: floorWood ? '#b98c62' : '#e0d8c8', fpat: floorWood ? 'planks' : 'checker', FY: 228, ceil: kind !== 'cafe' });
  if (kind === 'cafe') { back += rect(0, 0, 400, 20, mix(K.wall, INK, 0.5), { sw: 0 }) + line(0, 20, 400, 20, { sw: 1.2 }); for (const x of [150, 250, 350]) back += line(x, 0, x, 26, { sw: 1 }) + path(`M${x - 6} 34l2 -8l8 0l2 8z`, P.dark, { sw: 1 }) + ellipse(x, 35, 5, 2, P.glow, { sw: 0.6 }); }
  if (kind === 'kosher' || kind === 'italian') back += rect(0, 140, 400, 4, trim, { sw: 0.8 }) + shade(0, 144, 400, 84, 'smalltile', 0.3);
  // the window with the name on it and the café table under it
  back += windowOn(c, 0, 44, 104, 140, o.view || 'avenue', { mull: [0.5], decal: name.split(' ')[0], decalCol: trim });
  back += rect(-2, 184, 108, 6, P.wood, { sw: 1.2 });
  const T1 = 52;
  for (const [cx, f] of [[T1 - 26, 1], [T1 + 26, -1]]) back += scaled(cx, 244, 1.4, () => line(-8, -30, -9, 0, { sw: 1.4 }) + line(8, -30, 9, 0, { sw: 1.4 }) + rect(-10, -33, 20, 4, o.chairs || P.dark, { sw: 1 }) + (f > 0 ? rect(-11, -58, 4, 26, o.chairs || P.dark, { sw: 1 }) : rect(7, -58, 4, 26, o.chairs || P.dark, { sw: 1 })));
  back += rect(T1 - 2, 204, 4, 40, P.dark, { sw: 0.9 }) + ellipse(T1, 244, 10, 2.4, P.dark, { sw: 0.8 }) + ellipse(T1, 202, 22, 3.6, o.tableTop || P.white, { sw: 1.2 }) + rect(T1 - 4, 192, 7, 9, P.white, { sw: 0.8 }) + (kind === 'cafe' ? rect(T1 + 6, 194, 4, 7, P.green, { sw: 0.6 }) : '');
  // the board and the name
  back += board(118, 26, 210, 16, name, trim, K.ink, { size: 10, ls: 0.9 });
  back += menuBoard(r, 334, 26, 62, 78, K.title, K.board, kind === 'cafe' ? { bg: '#2e3430', acc: P.white } : { bg: P.white, fg: INK, acc: trim === P.dark ? P.red : trim });
  // the back wall: bread racks or shelves of boxes and tins, the espresso machine
  if (kind === 'panaderia' || kind === 'lebanese' || kind === 'kosher' || kind === 'chinese') {
    back += rect(118, 48, 210, 104, mix(P.wood, K.wall, 0.4), { sw: 1.3 });
    for (let j = 0; j < 4; j++) {
      back += line(118, 72 + j * 26, 328, 72 + j * 26, { sw: 1.4 });
      for (let x = 124; x < 318; x += r.int(14, 20)) {
        const y = 72 + j * 26;
        if (kind === 'lebanese') back += ellipse(x + 6, y - 3, 8, 3, '#e8c88a', { sw: 0.8 }) + ellipse(x + 6, y - 6, 8, 3, '#e3c07a', { sw: 0.8 });
        else if (kind === 'chinese' && j < 2) back += rect(x, y - 14, 14, 14, r.pick([P.red, '#e8c060', P.white]), { sw: 0.8 }) + rect(x + 2, y - 10, 10, 4, P.red, { sw: 0 });
        else if (kind === 'kosher' && j === 0) back += path(`M${x} ${y}q2 -10 8 -10q6 0 8 10z`, '#c8803a', { sw: 0.8 }) + path(`M${x + 3} ${y - 6}l10 0`, 'none', { sw: 0.5 });
        else back += path(`M${x} ${y}q1 -9 7 -9q6 0 7 9z`, r.pick(['#d9a55a', '#c8883a', '#e3c48a']), { sw: 0.8 }) + line(x + 4, y - 6, x + 10, y - 6, { sw: 0.5 });
      }
    }
  } else {
    back += shelves(r, 118, 328, 48, 2, 26, { goods: kind === 'italian' ? [P.white, P.red, P.green, P.sky] : [P.cream, P.wood, P.dark, P.sage, P.white], col: mix(P.wood, K.wall, 0.4), edge: P.wood, tags: false });
    back += rect(118, 104, 210, 48, mix(P.wood, K.wall, 0.4), { sw: 1.2 });
    for (let i = 0; i < 6; i++) back += rect(126 + i * 32, 114, 22, 28, kind === 'italian' ? P.white : r.pick([P.sand, P.white, P.cream]), { sw: 0.9 }) + rect(126 + i * 32, 120, 22, 8, kind === 'italian' ? r.pick([P.red, P.green, P.sky]) : P.dark, { sw: 0 });
  }
  back += rect(112, 156, 230, 72, mix(P.steel, K.wall, 0.35), { sw: 1.2 }) + rect(110, 152, 234, 6, P.wood, { sw: 1 });
  if (K.espresso || o.espresso) back += espressoMachine(262, 152, kind === 'italian' ? P.red : P.steel) + rect(240, 136, 14, 16, P.dark, { sw: 0.9 }) + path('M240 136l7 -12l7 12z', '#e8ddc8', { sw: 0.8, op: 0.9 });
  else back += rect(268, 130, 26, 22, P.steel, { sw: 1 }) + rect(272, 134, 18, 10, '#f3e2c0', { sw: 0.6 }) + text(281, 150, kind === 'chinese' ? 'TEA' : 'COFFEE', { size: 4.5 });
  // the cake fridge on the right
  back += rect(344, 108, 54, 120, P.steel, { sw: 1.4 }) + rect(348, 114, 46, 108, '#e6f2f2', { sw: 1 });
  for (let j = 0; j < 3; j++) {
    back += line(348, 148 + j * 36, 394, 148 + j * 36, { sw: 0.9 });
    const cy = 148 + j * 36, col = r.pick(['#f3c8d0', '#f6efe0', '#6b3a2a', '#e8d070', '#f3dd8a', P.white]);
    back += rect(354, cy - 16, 34, 16, col, { sw: 0.9, rx: 2 }) + line(354, cy - 8, 388, cy - 8, { sw: 0.6, stroke: r.pick([P.red, P.white, '#6b3a2a']) });
  }
  // the pastry case: three shelves behind curved glass
  const X0 = 112, X1 = 338;
  back += rect(X0, CT + 36, X1 - X0, 52, o.caseFront || mix(trim, P.dark, 0.15), { sw: 1.6 }) + rect(X0, CT + 82, X1 - X0, 6, P.dark, { sw: 1 });
  if (kind === 'cafe' || kind === 'italian') back += shade(X0, CT + 40, X1 - X0, 42, 'planks', 0.3);
  back += rect(X0 + 2, CT + 2, X1 - X0 - 4, 34, '#f1f6f2', { sw: 0 });
  for (let j = 0; j < 3; j++) {
    const y = CT + 12 + j * 12;
    back += rect(X0 + 4, y, X1 - X0 - 8, 2, P.steel, { sw: 0.6 });
    for (let x = X0 + 12 + (j % 2) * 6; x < X1 - 12; x += 13) back += pastry(r, kind, x, y);
    if (j < 2) for (let x = X0 + 30; x < X1 - 30; x += 64) back += rect(x, y - 1, 16, 5, P.white, { sw: 0.5 }) + text(x + 8, y + 3, price(r, 1, 4), { size: 4 });
  }
  back += path(`M${X0} ${CT + 36}L${X0} ${CT + 6}Q${X0 + 4} ${CT - 2} ${X0 + 14} ${CT - 2}L${X1 - 14} ${CT - 2}Q${X1 - 4} ${CT - 2} ${X1} ${CT + 6}L${X1} ${CT + 36}`, '#d6ecef', { op: 0.25, sw: 1.4 });
  for (let i = 0; i < 3; i++) back += line(X0 + 30 + i * 70, CT + 4, X0 + 44 + i * 70, CT + 24, { sw: 1.2, stroke: P.white, op: 0.7 });
  back += rect(X0 - 2, CT - 4, X1 - X0 + 4, 4, P.steel, { sw: 1 });
  // on top: trays and tongs, or a cake stand, the register, the tip jar
  if (K.tongs) {
    for (let i = 0; i < 4; i++) back += rect(X0 + 6, CT - 6 - i * 2.4, 34, 2.4, P.steel, { sw: 0.6 });
    back += path(`M${X0 + 46} ${CT - 4}l14 -10M${X0 + 46} ${CT - 4}l16 -6`, 'none', { sw: 1.2, stroke: P.steel }) + path(`M${X0 + 50} ${CT - 4}l14 -10M${X0 + 50} ${CT - 4}l16 -6`, 'none', { sw: 1.2, stroke: P.steel });
    back += board(X0 + 6, CT - 30, 52, 12, kind === 'chinese' ? 'TRAY & TONGS' : 'TOME CHAROLA', P.white, P.red, { size: 5 });
  } else back += rect(X0 + 14, CT - 10, 30, 3, P.white, { sw: 0.8 }) + rect(X0 + 27, CT - 7, 4, 7, P.white, { sw: 0.7 }) + path(`M${X0 + 16} ${CT - 10}q13 -14 26 0`, '#e6f2f2', { sw: 0.9, op: 0.8 }) + pastry(r, kind, X0 + 29, CT - 10);
  back += rect(X1 - 52, CT - 14, 30, 12, P.cream, { rx: 2 }) + rect(X1 - 48, CT - 26, 22, 12, P.dark, { rx: 1.5 }) + rect(X1 - 46, CT - 24, 18, 6, '#9fd5b0', { sw: 0.4 });
  back += rect(X1 - 16, CT - 16, 10, 12, '#e6f2f2', { sw: 0.8, op: 0.9 }) + rect(X1 - 15, CT - 9, 8, 4, P.green, { sw: 0 }) + text(X1 - 11, CT - 18, 'TIPS', { size: 4 });
  if (o.flag) back += flag(o.flag, 300, 112, 24);
  if (kind === 'cafe') back += path('M372 228l-6 -26l20 0l-6 26z', P.rust, { sw: 1 }) + path('M376 202q-14 -20 -4 -34M376 202q6 -24 16 -30M376 202q-2 -18 -16 -22', 'none', { sw: 2.4, stroke: P.green });
  return {
    back,
    slots: {
      left: { x: 124, y: 272, s: 1.88 }, center: { x: 205, y: 276, s: 1.95 }, right: { x: 288, y: 274, s: 1.9 },
      'back-left': { x: 100, y: 250, s: 1.45 }, 'back-center': { x: 190, y: 248, s: 1.42 }, 'back-right': { x: 300, y: 250, s: 1.45 },
      'behind-counter': { x: 224, y: 232, s: 1.5, cut: CT - 2, face: 0 },
      'at-espresso': { x: 290, y: 230, s: 1.48, cut: CT - 2, face: 2 },
      'table-1': { x: T1 - 26, y: 244, s: 1.42, seat: true, face: 1 }, 'table-2': { x: T1 + 26, y: 244, s: 1.42, seat: true, face: -1 },
      'at-cake-fridge': { x: 362, y: 264, s: 1.75, face: 2 },
    },
    crowd: [{ x: T1 + 26, y: 244, s: 1.42, seat: true }, { x: 160, y: 245, s: 1.4 }, { x: 250, y: 246, s: 1.42 }, { x: 330, y: 252, s: 1.48 }, { x: T1 - 26, y: 244, s: 1.42, seat: true }, { x: 160, y: 266, s: 1.75 }, { x: 250, y: 268, s: 1.8 }, { x: 30, y: 290, s: 2 }, { x: 380, y: 292, s: 2 }],
  };
}

// ---- 7. supermarket: an aisle in perspective, or a checkout lane ------------------------
const MARKET_COL = { green: P.green, red: P.red, blue: P.navy, orange: P.orange, teal: P.teal };
function aisleView(c, pal, name) {
  const r = c.r, o = c.opts, VY = 128;
  let back = rect(0, 0, 400, 300, '#e9e6dc', { sw: 0 });
  // the ceiling in perspective, tubes running to the far end
  back += poly([[-10, 0], [410, 0], [250, 82], [150, 82]], P.white, { sw: 0 }) + shade(0, 0, 400, 82, 'tile', 0.25);
  for (const [a, b] of [[60, 160], [200, 200], [340, 240]]) for (let t = 0.05; t < 0.9; t += 0.24) {
    const k = 1 - t, x = b + (a - b) * k, y = 82 * (1 - k) + 6 * k, w = 34 * k + 4;
    back += rect(x - w / 2, y, w, 3 * k + 1.5, '#fffbe6', { sw: 0.8, rx: 1 });
  }
  // the far end: the front windows of the store, the registers small against them
  back += rect(150, 82, 100, 122, '#dfe2da', { sw: 1.2 }) + view(c, 154, 90, 92, 60, o.outside || 'avenue') + rect(154, 90, 92, 60, 'none', { sw: 1.2 }) + line(200, 90, 200, 150, { sw: 1 });
  for (const lx of [166, 200, 234]) back += line(lx, 150, lx, 196, { sw: 1, stroke: P.steel }) + rect(lx - 5, 150, 10, 8, P.white, { sw: 0.6 }) + text(lx, 156.5, String((lx - 132) / 34 | 0), { size: 5, fill: pal });
  back += rect(154, 182, 92, 14, P.slate, { sw: 0.8 });
  // the floor and its shine
  back += poly([[150, 204], [250, 204], [410, 300], [-10, 300]], '#d9d4c6', { sw: 0 }) + line(150, 204, 250, 204, { sw: 1 });
  for (let t of [0.2, 0.45, 0.75]) back += line(200 - 40 * t - 10, 204 + 96 * t, 200 + 20 * t, 204 + 96 * t, { sw: 1.4, stroke: P.white, op: 0.6 });
  // the two gondolas: shelf lines converge, goods shrink with distance
  const side = (nearX, farX) => {
    const dir = Math.sign(farX - nearX);
    let s = poly([[nearX, 20], [farX, 82], [farX, 204], [nearX, 300]], '#efece4', { sw: 1.4 });
    const rows = 5;
    for (let j = 0; j <= rows; j++) {
      const f = 0.06 + j * 0.172, yN = 20 + 280 * f, yF = 82 + 122 * f;
      if (j > 0) {
        // goods sitting on shelf line j, between it and line j-1
        const fp = 0.06 + (j - 1) * 0.172, ypN = 20 + 280 * fp, ypF = 82 + 122 * fp;
        let t = 0;
        while (t < 0.98) {
          const x = nearX + (farX - nearX) * t, yb = yN + (yF - yN) * t, yt = ypN + (ypF - ypN) * t, h = (yb - yt) * r.range(0.55, 0.85), w = Math.max(2, (1 - t) * 13 + 1.6);
          const col = r.pick(o.goodsCols || GOODS), n = r.int(2, 4);
          for (let i = 0; i < n && t < 0.98; i++) {
            const xx = nearX + (farX - nearX) * t, yy = yN + (yF - yN) * t, ww = Math.max(2, (1 - t) * 13 + 1.6), hh = h * (1 - t * 0.2);
            s += rect(dir > 0 ? xx : xx - ww, yy - hh, ww, hh, col, { sw: t < 0.5 ? 0.8 : 0.5 });
            t += (ww + 1) / Math.abs(farX - nearX);
          }
          t += 0.01;
        }
      }
      s += line(nearX, yN, farX, yF, { sw: 2.2, stroke: INK }) + line(nearX, yN + 2, farX, yF + 1, { sw: 2, stroke: P.white });
      // a few yellow tags close to us
      if (j > 0 && j < rows) for (let t = 0.03; t < 0.45; t += r.range(0.1, 0.16)) { const x = nearX + (farX - nearX) * t, y = yN + (yF - yN) * t; s += rect(dir > 0 ? x : x - 7 * (1 - t), y + 1, 7 * (1 - t) + 1, 4 * (1 - t) + 1, r.chance(0.2) ? P.red : P.yellow, { sw: 0.4 }); }
    }
    s += poly([[nearX, 270], [farX, 196], [farX, 204], [nearX, 300]], P.slate, { sw: 1.2 });
    return s;
  };
  back += side(-10, 150) + side(410, 250);
  // the aisle signs hanging over the middle
  const cats = o.aisle || ['RICE', 'BEANS', 'SPICES'], no = o.aisleNo ?? 7;
  back += line(170, 0, 170, 30, { sw: 1 }) + line(230, 0, 230, 30, { sw: 1 }) + rect(132, 30, 136, 26, pal, { rx: 2, sw: 1.4 }) + circle(150, 43, 9, P.yellow, { sw: 1 }) + text(150, 47, String(no), { size: 10, weight: 700 }) + text(212, 47, cats.join(' · '), { size: fit(cats.join(' · '), 104, 8), fill: P.white });
  back += line(190, 40, 190, 66, { sw: 0.7 }) + line(210, 40, 210, 66, { sw: 0.7 }) + rect(178, 66, 44, 11, pal, { rx: 1.5, sw: 0.9 }) + text(200, 74, String(no + 1), { size: 6, fill: P.white });
  back += board(4, 4, 90, 12, name, pal, P.white, { size: 7 });
  // a sale sign stuck out from the shelf, a stock cart left in the aisle
  back += rect(46, 150, 22, 16, P.red, { sw: 1 }) + text(57, 161, 'SALE', { size: 6, fill: P.white }) + line(46, 158, 34, 160, { sw: 1 });
  back += rect(328, 168, 22, 16, P.yellow, { sw: 1 }) + text(339, 179, '2/$5', { size: 6 }) + line(350, 176, 362, 178, { sw: 1 });
  return {
    back,
    slots: {
      left: { x: 128, y: 272, s: 1.9 }, center: { x: 202, y: 278, s: 1.98 }, right: { x: 276, y: 272, s: 1.9 },
      'back-left': { x: 168, y: 240, s: 1.48 }, 'back-center': { x: 206, y: 230, s: 1.35 }, 'back-right': { x: 238, y: 240, s: 1.48 },
      'at-shelf-left': { x: 76, y: 264, s: 1.78, face: -1 }, 'at-shelf-right': { x: 326, y: 264, s: 1.78, face: 1 },
      'far-end': { x: 196, y: 212, s: 1.1 },
    },
    crowd: [{ x: 190, y: 210, s: 1.08 }, { x: 214, y: 216, s: 1.16 }, { x: 176, y: 224, s: 1.28 }, { x: 228, y: 228, s: 1.32 }, { x: 150, y: 248, s: 1.58 }, { x: 258, y: 250, s: 1.6 }, { x: 100, y: 262, s: 1.75 }, { x: 304, y: 266, s: 1.78 }, { x: 40, y: 292, s: 2 }],
  };
}
function checkoutView(c, pal, name) {
  const r = c.r, o = c.opts, FY = 200, CT = 192, CB = 258;
  let back = room(c, { wall: '#e9e6dc', floor: '#d9d4c6', fpat: 'tile', FY });
  back += rect(0, 26, 400, 16, pal, { sw: 1.2 }) + text(200, 38, name, { size: fit(name, 300, 10), fill: P.white, ls: 1 });
  back += view(c, 0, 46, 400, 124, o.outside || 'avenue');
  for (let x = 0; x <= 400; x += 80) back += rect(x - 3, 46, 6, 124, P.steel, { sw: 1.2 });
  back += rect(-2, 168, 404, 8, P.steel, { sw: 1.2 }) + line(0, 46, 400, 46, { sw: 1.6 });
  const POST = [['SALE', P.red, P.yellow], ['2 FOR $5', P.yellow, P.red], ['WE ACCEPT EBT', P.white, P.blue], ['FRESH MEAT', P.white, P.red], ['NOW HIRING', P.white, P.green], ['GALLON MILK $3.99', P.yellow, P.blue]];
  for (let i = 0; i < 5; i++) { const [t, bg, fg] = POST[(i + (o.lane || 3)) % POST.length]; back += board(12 + i * 80 + r.int(0, 18), 54 + r.int(0, 8), 44, 24, t, bg, fg, { size: 7.5 }); }
  const lane = o.lane || 4;
  for (const [x, n] of [[50, -1], [352, 1]]) back += rect(x - 2, 60, 4, FY - 60, P.steel, { sw: 1 }) + rect(x - 9, 58, 18, 14, P.white, { rx: 2, sw: 1.1 }) + text(x, 68.5, String(lane + n), { size: 9, fill: P.navy, weight: 700 });
  back += rect(14, 164, 84, 36, P.slate, { sw: 1.2 }) + rect(304, 164, 96, 36, P.slate, { sw: 1.2 });
  back += rect(298, 72, 4, 120, P.steel, { sw: 1 }) + rect(288, 58, 24, 18, P.white, { rx: 2, sw: 1.3 }) + text(300, 72, String(lane), { size: 13, fill: pal, weight: 700 });
  if (o.express) back += board(254, 80, 92, 12, 'EXPRESS 10 ITEMS OR LESS', P.yellow, INK, { size: 5.5 });
  // our lane: belt, scanner, bag carousel
  back += rect(14, CT, 330, CB - CT, P.slate, { sw: 1.6 }) + rect(14, CT + 8, 330, CB - CT - 8, mix(P.slate, P.steel, 0.4), { sw: 0 }) + shade(14, CT + 8, 330, CB - CT - 8, 'vlines', 0.35);
  back += rect(10, CT - 5, 222, 7, '#2e2b28', { rx: 3 }) + rect(232, CT - 5, 116, 7, P.steel, { rx: 1.5 });
  let bx = 26;
  while (bx < 196) {
    const t = r.int(0, 3), col = r.pick(GOODS);
    if (t === 0) { const h = r.int(14, 22); back += rect(bx, CT - 5 - h, 12, h, col, { sw: 1 }) + rect(bx + 2, CT - 5 - h * 0.6, 8, h * 0.3, P.white, { sw: 0 }); bx += 14; }
    else if (t === 1) { back += path(`M${bx} ${CT - 5}l0 -14q0 -3 3 -4l0 -5l4 0l0 5q3 1 3 4l0 14z`, col, { sw: 1 }); bx += 12; }
    else if (t === 2) { back += rect(bx, CT - 15, 8, 10, col, { rx: 1, sw: 1 }) + rect(bx + 9, CT - 15, 8, 10, col, { rx: 1, sw: 1 }); bx += 19; }
    else { back += ellipse(bx + 6, CT - 9, 7, 4, r.pick([P.red, P.orange, P.green]), { sw: 1 }) + ellipse(bx + 14, CT - 9, 6, 4, r.pick([P.yellow, P.sage]), { sw: 1 }); bx += 22; }
    if (r.chance(0.14)) { back += rect(bx, CT - 9, 22, 4, P.dark, { rx: 1.5, sw: 1 }); bx += 26; }
  }
  back += rect(236, CT - 7, 34, 4, '#9fd5d0', { sw: 1 }) + rect(272, CT - 22, 14, 18, P.dark, { rx: 2 });
  back += capsule([[214, CT - 5], [214, CT - 26]], 2, P.dark) + rect(206, CT - 40, 16, 18, P.dark, { rx: 2 }) + rect(208, CT - 38, 12, 7, '#9fd5b0', { sw: 0.5 });
  back += capsule([[322, CT - 5], [322, CT - 48]], 2.2, P.dark) + rect(302, CT - 72, 40, 26, P.dark, { rx: 2 }) + rect(305, CT - 69, 34, 18, '#9fd5b0', { sw: 0.6 }) + text(322, CT - 57, `$${r.int(8, 140)}.${r.int(10, 99)}`, { size: 7, fill: P.dark, font: 'monospace' });
  back += capsule([[352, CT - 4], [352, CT - 46]], 1.8, P.steel);
  for (let i = 0; i < 3; i++) back += path(`M${338 + i * 10} ${CT - 44}l4 0l1 20q-2 6 -6 0z`, P.white, { sw: 0.9, op: 0.9 });
  back += rect(18, CT + 14, 44, 22, P.white, { sw: 1 }) + text(40, CT + 24, 'LANE', { size: 5 }) + text(40, CT + 33, String(lane), { size: 8, fill: pal, weight: 700 });
  // the impulse rack at the near end of the lane: it overlaps whoever stands by it
  let front = rect(-4, 150, 40, 150, P.dark, { sw: 1.4 });
  for (let j = 0; j < 5; j++) for (let i = 0; i < 3; i++) front += rect(-1 + i * 12.5, 154 + j * 18, 10, 14, r.pick(GOODS), { sw: 0.7 });
  front += rect(0, 246, 32, 26, P.rose, { sw: 0.8 }) + rect(3, 258, 26, 9, '#e6b790', { sw: 0 }) + line(3, 251, 29, 251, { sw: 1.4, stroke: P.red });
  return {
    back, front,
    slots: {
      left: { x: 112, y: 280, s: 1.9 }, center: { x: 190, y: 284, s: 1.95 }, right: { x: 300, y: 282, s: 1.92 },
      'back-left': { x: 66, y: 214, s: 1.28, cut: CT - 4 }, 'back-center': { x: 150, y: 216, s: 1.3, cut: CT - 4 }, 'back-right': { x: 372, y: 214, s: 1.28, cut: 164 },
      'behind-counter': { x: 244, y: 254, s: 1.7, cut: CT - 4, face: -1 },
      'bagging': { x: 368, y: 266, s: 1.8, face: -1 },
      'next-lane': { x: 26, y: 210, s: 1.25, cut: 164, face: 1 },
    },
    crowd: [{ x: 100, y: 210, s: 1.22 }, { x: 330, y: 212, s: 1.24 }, { x: 180, y: 212, s: 1.25 }, { x: 236, y: 214, s: 1.26 }, { x: 52, y: 286, s: 1.95 }, { x: 384, y: 290, s: 2 }, { x: 154, y: 292, s: 2.02 }, { x: 244, y: 294, s: 2.04 }, { x: 12, y: 296, s: 2.05 }],
  };
}
function supermarket(c) {
  c.noTint = true;
  const o = c.opts, pal = MARKET_COL[o.palette] || o.palette || P.green, name = String(o.sign || 'FRESH FARM MARKET').toUpperCase();
  return o.view === 'checkout' ? checkoutView(c, pal, name) : aisleView(c, pal, name);
}

// ---- 8. laundromat ----------------------------------------------------------------
function tumble(r, cx, cy, rr, spin = true) {
  let s = circle(cx, cy, rr, '#cfe3e6', { sw: 0 });
  if (spin) for (let i = 0; i < 6; i++) { const a = r.range(0, 6.28), d = r.range(0, rr * 0.55); s += ellipse(cx + Math.cos(a) * d, cy + rr * 0.25 + Math.sin(a) * d * 0.5, rr * r.range(0.28, 0.45), rr * r.range(0.18, 0.3), r.pick([P.rose, P.sky, P.white, P.navy, P.mustard, P.red, P.sage]), { sw: 0.8, tf: `rotate(${r.int(-40, 40)} ${cx} ${cy})` }); }
  else s += ellipse(cx, cy + rr * 0.55, rr * 0.8, rr * 0.3, P.white, { sw: 0, op: 0.6 });
  return s;
}
function dryer(r, x, y, w, h, col = P.white) {
  let s = rect(x, y, w, h, col, { sw: 1.4 }) + rect(x, y, w, 12, P.steel, { sw: 1.2 });
  s += rect(x + 4, y + 3, 12, 6.5, P.dark, { sw: 0.7 }) + text(x + 10, y + 8, String(r.int(10, 59)), { size: 4.5, fill: P.glow, font: 'monospace' }) + rect(x + w - 14, y + 3, 5, 6.5, P.gray, { sw: 0.7 }) + rect(x + w - 8, y + 3, 4, 6.5, P.gray, { sw: 0.7 });
  const cx = x + w / 2, cy = y + 12 + (h - 12) / 2, rr = Math.min(w, h - 12) * 0.34;
  s += circle(cx, cy, rr + 4, P.steel, { sw: 1.4 }) + tumble(r, cx, cy, rr, r.chance(0.65)) + circle(cx, cy, rr, 'none', { sw: 1.2 }) + path(`M${cx - rr * 0.6} ${cy - rr * 0.5}q${rr * 0.3} ${-rr * 0.35} ${rr * 0.7} ${-rr * 0.4}`, 'none', { sw: 1.2, stroke: P.white, op: 0.9 });
  return s;
}
function washer(r, x, y, w, h, col = P.white) {
  const spin = r.chance(0.65);
  let s = rect(x, y, w, h, col, { sw: 1.4 }) + rect(x, y, w, 13, P.steel, { sw: 1.2 }) + rect(x + 3, y + 3, 13, 7.5, P.dark, { sw: 0.7 });
  s += text(x + 9.5, y + 8.8, spin ? `${r.int(3, 28)}` : 'OPEN', { size: 4.2, fill: spin ? P.red : P.green, font: 'monospace' }) + rect(x + w - 14, y + 3, 10, 4.5, P.white, { sw: 0.7 }) + rect(x + w - 14, y + 8.5, 10, 3, P.gray, { sw: 0.6 });
  const cx = x + w / 2, cy = y + 13 + (h - 13) * 0.45, rr = w * 0.3;
  s += circle(cx, cy, rr + 3, P.steel, { sw: 1.4 }) + tumble(r, cx, cy, rr, spin) + (spin ? path(`M${cx - rr} ${cy + rr * 0.2}q${rr} ${-rr * 0.5} ${rr * 2} 0l0 ${rr * 0.6}q${-rr} ${rr * 0.6} ${-rr * 2} 0z`, P.white, { sw: 0, op: 0.55 }) : '') + circle(cx, cy, rr, 'none', { sw: 1.2 });
  s += rect(x + 4, y + h - 10, w - 8, 6, P.steel, { sw: 0.8 }) + line(x + 8, y + h - 7, x + w - 8, y + h - 7, { sw: 0.6, op: 0.6 });
  return s;
}
function laundryCart(r, x, y, s = 1) {
  return scaled(x, y, s, () => {
    let t = capsule([[-14, -46], [-14, -76], [14, -76], [14, -46]], 1.6, P.steel);
    t += rect(-18, -46, 36, 26, P.steel, { sw: 0, op: 0.35 }) + ellipse(-6, -46, 10, 6, r.pick([P.rose, P.sky, P.white]), { sw: 1 }) + ellipse(7, -47, 9, 7, r.pick([P.navy, P.mustard, P.sage]), { sw: 1 });
    for (let i = 0; i < 7; i++) t += line(-18 + i * 6, -46, -18 + i * 6, -20, { sw: 0.7 });
    t += line(-18, -33, 18, -33, { sw: 0.7 }) + rect(-18, -46, 36, 26, 'none', { sw: 1.4 });
    t += line(-16, -20, -16, -4, { sw: 1.6 }) + line(16, -20, 16, -4, { sw: 1.6 }) + circle(-16, -2.5, 2.5, P.dark, { sw: 0.8 }) + circle(16, -2.5, 2.5, P.dark, { sw: 0.8 });
    return t;
  });
}
const LAUNDRY_LANG = {
  en: { dye: 'NO DYEING IN MACHINES', resp: 'NOT RESPONSIBLE FOR LOST ITEMS', att: 'ATTENDANT ON DUTY', fold: 'WASH & FOLD' },
  es: { dye: 'NO TEÑIR EN LAS MÁQUINAS', resp: 'NO NOS HACEMOS RESPONSABLES', att: 'ENCARGADA PRESENTE', fold: 'LAVADO Y DOBLADO' },
  zh: { dye: '請勿染色 NO DYEING', resp: '遺失物品概不負責', att: 'ATTENDANT 有服務員', fold: 'WASH & FOLD 洗衣' },
  ru: { dye: 'NO DYEING · НЕ КРАСИТЬ', resp: 'NOT RESPONSIBLE', att: 'ATTENDANT ON DUTY', fold: 'WASH & FOLD · СТИРКА' },
};
function laundromat(c) {
  c.noTint = true;
  const r = c.r, o = c.opts, L = LAUNDRY_LANG[o.lang] || LAUNDRY_LANG.en;
  const name = String(o.sign || 'SUDS CITY LAUNDROMAT').toUpperCase(), FY = 230;
  const mcol = o.machines || P.white, ccol = o.chairColor || P.orange;
  let back = room(c, { wall: o.wall || '#dfe8e4', floor: '#d9d4c6', fpat: o.floor || 'tile', FY });
  // the big front window on the left, the name painted on it backwards
  back += view(c, 0, 30, 110, 200, o.view || 'avenue');
  const short = name.length > 14 ? name.split(' ')[0] : name;
  back += g(text(-55, 58, short, { size: fit(short, 100, 11), fill: o.lettering || P.red, ls: 0.5 }), { tf: 'scale(-1 1)' }) + g(text(-55, 70, 'WASH · DRY · FOLD', { size: 6, fill: P.blue }), { tf: 'scale(-1 1)' });
  back += rect(0, 30, 110, 200, 'none', { sw: 2.4 }) + line(55, 30, 55, 230, { sw: 1.6 }) + rect(-2, 222, 114, 8, P.steel, { sw: 1.2 });
  back += rect(10, 86, 32, 12, '#3a2230', { rx: 2, sw: 1 }) + text(26, 95, 'OPEN', { size: 8, fill: '#ff7a6a' }) + board(62, 86, 42, 14, o.hours || '6AM–11PM', P.white, INK, { size: 6 });
  // chairs under the window
  for (const x of [34, 76]) back += plasticChair(x, 258, 1.55, ccol);
  // signs over the machines, the clock, the TV
  back += board(118, 30, 84, 12, L.dye, P.white, P.red, { size: 5 }) + board(118, 45, 84, 12, L.resp, P.white, INK, { size: 5 });
  back += board(206, 30, 76, 27, `${L.fold} ${o.price || '$1.50'}/LB`, P.yellow, P.blue, { size: 7 });
  back += circle(298, 46, 10, P.white, { sw: 1.4 }) + line(298, 46, 298, 39, { sw: 1.3 }) + line(298, 46, 303, 48, { sw: 1 });
  back += rect(318, 28, 46, 32, P.dark, { rx: 2 }) + rect(321, 31, 40, 24, r.pick(['#8fb4c8', '#9fc8a8', '#c8a89f']), { sw: 0.5 }) + rect(324, 42, 20, 9, P.white, { sw: 0, op: 0.5 });
  back += board(118, 62, 60, 12, L.att, P.white, P.green, { size: 5 });
  // the row of front-loaders, soap on top
  for (let i = 0; i < 3; i++) back += washer(r, 118 + i * 42, 144, 41, 84, mcol);
  back += rect(116, 226, 130, 4, P.slate, { sw: 1 });
  for (let i = 0; i < 3; i++) if (r.chance(0.5)) back += has('detergent') ? prop('detergent', 132 + i * 42, 144, 1.05) : rect(126 + i * 42, 132, 10, 12, P.orange, { sw: 0.8, rx: 1.5 });
  // the change machine and a soap vending machine
  back += rect(246, 82, 30, 146, P.steel, { sw: 1.4 }) + rect(246, 82, 30, 14, P.blue, { sw: 1.2 }) + text(261, 92, 'CHANGE', { size: 5.5, fill: P.white });
  back += rect(251, 104, 20, 12, P.dark, { rx: 1 }) + rect(254, 107, 14, 3, P.glow, { sw: 0 }) + rect(253, 128, 16, 7, P.gray, { sw: 1 }) + text(261, 146, 'QUARTERS', { size: 4 }) + rect(251, 174, 20, 14, P.dark, { rx: 2 }) + board(249, 200, 24, 12, 'CARD', P.white, P.blue, { size: 5 });
  // stacked dryers on the right wall
  for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) back += dryer(r, 280 + i * 60, 72 + j * 74, 60, 72, mcol);
  // a wire cart parked by the washers
  back += laundryCart(r, 226, 246, 1.4);
  // the folding table in front of the dryers (someone can stand behind it)
  const TT = 212;
  back += poly([[292, TT - 6], [404, TT - 6], [404, TT + 2], [286, TT + 2]], o.table || '#e3ddd0', { sw: 1.4 }) + rect(286, TT + 2, 118, 5, P.steel, { sw: 1.2 });
  back += line(292, TT + 7, 292, 268, { sw: 2.4 }) + line(398, TT + 7, 398, 268, { sw: 2.4 }) + rect(288, 242, 114, 3, P.steel, { sw: 0.8 });
  for (let i = 0; i < 4; i++) back += rect(360 + (i % 2) * 2, TT - 11 - i * 4.4, 28, 4.4, r.pick([P.rose, P.sky, P.white, P.navy, P.sage, P.mustard]), { rx: 1.5, sw: 0.8 });
  back += has('basket') ? prop('basket', 316, TT - 6, 1.3) : rect(302, TT - 22, 30, 16, P.sky, { sw: 1 });
  back += has('laundrybag') ? prop('laundrybag', 334, 268, 1.2) : '';
  return {
    back,
    slots: {
      left: { x: 128, y: 274, s: 1.9 }, center: { x: 204, y: 278, s: 1.95 }, right: { x: 270, y: 276, s: 1.92 },
      'back-left': { x: 118, y: 246, s: 1.46 }, 'back-center': { x: 186, y: 244, s: 1.44 }, 'back-right': { x: 262, y: 246, s: 1.46 },
      'chair-1': { x: 34, y: 258, s: 1.55, seat: true, face: 0 }, 'chair-2': { x: 76, y: 258, s: 1.55, seat: true, face: 0 },
      'at-folding-table': { x: 344, y: 254, s: 1.6, cut: TT - 4, face: 0 },
      'at-washer': { x: 160, y: 250, s: 1.5, face: 2 },
    },
    crowd: [{ x: 76, y: 258, s: 1.55, seat: true }, { x: 150, y: 244, s: 1.42 }, { x: 236, y: 246, s: 1.44 }, { x: 34, y: 258, s: 1.55, seat: true }, { x: 312, y: 262, s: 1.7 }, { x: 100, y: 270, s: 1.85 }, { x: 236, y: 268, s: 1.82 }, { x: 20, y: 292, s: 2 }, { x: 384, y: 292, s: 2 }],
  };
}

// ---- 9. barbershop, hair salon, nail salon, braiding ------------------------------------
// kind: barber salon nails braids
const SALON = {
  barber: { sign: 'FRESH CUTS BARBERSHOP', wall: '#e9e2d0', trim: P.red, floor: 'checker', prices: [['HAIRCUT', '$30'], ['SHAPE-UP', '$15'], ['BEARD', '$12'], ['KIDS', '$22'], ['SENIORS', '$20']], title: 'PRICES' },
  salon: { sign: 'SALÓN BELLEZA DOMINICANA', wall: '#f3dce0', trim: P.plum, floor: 'tile', prices: [['WASH & SET', '$35'], ['BLOWOUT', '$40'], ['ROLLOS', '$30'], ['COLOR', '$60+'], ['CEJAS', '$10']], title: 'PRECIOS' },
  nails: { sign: 'PRETTY NAILS SPA', wall: '#f2e6ea', trim: P.rose, floor: 'tile', prices: [['MANICURE', '$15'], ['PEDICURE', '$28'], ['GEL', '$35'], ['FULL SET', '$45'], ['EYEBROW', '$8']], title: 'MENU' },
  braids: { sign: 'AMINATA AFRICAN HAIR BRAIDING', wall: '#f1e2c2', trim: P.orange, floor: 'tile', prices: [['BOX BRAIDS', '$180+'], ['KNOTLESS', '$220+'], ['CORNROWS', '$60+'], ['LOCS RETWIST', '$90'], ['KIDS', '$80+']], title: 'STYLES' },
};
// a barber or salon chair seen from the front, for a sitter at (x, y) scale s
function salonChair(x, y, s, col) {
  return scaled(x, y, s, () => rect(-3, -22, 6, 26, P.steel, { sw: 1 }) + ellipse(0, 4, 14, 2.6, P.steel, { sw: 1 }) + rect(-12, -2, 24, 3, P.steel, { sw: 0.9 })
    + rect(-15, -84, 30, 52, col, { sw: 1.3, rx: 5 }) + rect(-10, -92, 20, 9, col, { sw: 1.1, rx: 3 }) + rect(-17, -36, 34, 10, col, { sw: 1.3, rx: 3 })
    + rect(-21, -50, 6, 18, P.steel, { sw: 1 }) + rect(15, -50, 6, 18, P.steel, { sw: 1 }) + rect(-22, -52, 8, 4, col, { sw: 0.9, rx: 2 }) + rect(14, -52, 8, 4, col, { sw: 0.9, rx: 2 }));
}
// a little poster of haircuts: heads with different cuts
function cutsPoster(r, x, y) {
  let s = rect(x, y, 48, 54, P.white, { sw: 1.1 }) + text(x + 24, y + 7, 'STYLES', { size: 5 });
  const cuts = ['fade', 'flat', 'waves', 'part', 'afro', 'buzz'];
  for (let i = 0; i < 6; i++) {
    const hx = x + 10 + (i % 3) * 14, hy = y + 20 + (i >> 1 & 1) * 0 + (i >= 3 ? 18 : 0), sk = r.pick(['#8a5a3a', '#5e3d28', '#b07a4f', '#cf9a6c']);
    s += circle(hx, hy, 5, sk, { sw: 0.7 });
    const k = cuts[i];
    if (k === 'flat') s += rect(hx - 5, hy - 9, 10, 5, INK, { sw: 0 });
    else if (k === 'afro') s += circle(hx, hy - 3, 6.4, INK, { sw: 0 }) + circle(hx, hy + 0.5, 4.4, sk, { sw: 0 });
    else if (k === 'part') s += path(`M${hx - 5} ${hy - 1}q0 -6 5 -6q5 0 5 6l-2 -3l-6 0z`, INK, { sw: 0 }) + line(hx - 1, hy - 6, hx - 2, hy - 3, { sw: 0.5, stroke: P.white });
    else s += path(`M${hx - 5} ${hy - 1}q0 -6 5 -6q5 0 5 6z`, k === 'fade' ? '#3a3430' : INK, { sw: 0, op: k === 'buzz' ? 0.6 : 1 });
    s += rect(hx - 4, hy + 5, 8, 4, r.pick([P.white, P.navy, P.red]), { sw: 0.4 });
  }
  return s;
}
function salon(c) {
  c.noTint = true;
  const r = c.r, o = c.opts, kind = SALON[o.kind] ? o.kind : 'barber', K = SALON[kind];
  const name = String(o.sign || K.sign).toUpperCase(), trim = o.trim || K.trim, ccol = o.chairColor || (kind === 'barber' ? P.red : kind === 'salon' ? P.dark : P.plum);
  let back = room(c, { wall: o.wall || K.wall, floor: kind === 'barber' ? '#e3ddd0' : '#ddd6cc', fpat: o.floor || K.floor, FY: 228 });
  back += board(20, 26, 236, 16, name, trim, P.white, { size: 10, ls: 0.8 });
  back += menuBoard(r, 262, 26, 86, 58, K.title, K.prices, { bg: P.white, fg: INK, acc: trim });
  // the door to the street on the right, a striped pole or a neon in it
  back += door(c, 356, 52, 42, 176, o.view || 'avenue', { hours: kind === 'barber' ? 'WALK-INS' : 'NO APPT' });
  if (kind === 'barber') { back += rect(340, 90, 10, 50, P.white, { sw: 1.1, rx: 4 }); for (let i = 0; i < 5; i++) back += path(`M340 ${96 + i * 9}l10 -6l0 4l-10 6z`, i % 2 ? P.blue : P.red, { sw: 0 }); back += rect(339, 86, 12, 5, P.steel, { sw: 0.9 }) + rect(339, 139, 12, 5, P.steel, { sw: 0.9 }); }
  const slots = {
    left: { x: 116, y: 274, s: 1.9 }, center: { x: 200, y: 278, s: 1.95 }, right: { x: 288, y: 276, s: 1.92 },
    'back-left': { x: 70, y: 248, s: 1.45 }, 'back-center': { x: 190, y: 246, s: 1.44 }, 'back-right': { x: 300, y: 248, s: 1.45 },
    'in-doorway': { x: 376, y: 234, s: 1.42 },
  };
  let crowd;
  if (kind === 'nails') {
    // the wall of polish, two manicure tables with lamps and dust fans, the pedicure thrones at the back
    back += rect(20, 48, 236, 78, P.white, { sw: 1.3 });
    for (let j = 0; j < 5; j++) {
      back += line(22, 62 + j * 15, 254, 62 + j * 15, { sw: 1 });
      for (let i = 0; i < 26; i++) back += rect(25 + i * 8.8, 52 + j * 15, 5, 9, r.pick([P.red, P.rose, P.pink, P.plum, '#e64a6a', P.white, P.navy, P.teal, '#f3c8d0', P.orange, '#b02a4a', P.mustard]), { sw: 0.5, rx: 1 }) + rect(26 + i * 8.8, 49 + j * 15, 3, 3.4, INK, { sw: 0 });
    }
    for (const px of [270, 312]) back += rect(px, 150, 38, 56, mix(ccol, P.white, 0.2), { sw: 1.3, rx: 6 }) + rect(px - 4, 190, 46, 10, mix(ccol, P.white, 0.2), { sw: 1.2, rx: 3 }) + rect(px - 2, 200, 42, 28, P.white, { sw: 1.2 }) + ellipse(px + 19, 214, 14, 4, '#bfe0e4', { sw: 0.8 });
    back += board(270, 132, 80, 12, 'PEDICURE SPA', trim, P.white, { size: 6 });
    for (const tx of [106, 232]) {
      back += rect(tx - 34, 196, 68, 8, P.white, { sw: 1.3 }) + rect(tx - 32, 204, 64, 40, mix(P.white, ccol, 0.15), { sw: 1.2 }) + rect(tx - 6, 182, 12, 14, P.dark, { sw: 0.9 }) + rect(tx - 8, 192, 16, 4, P.steel, { sw: 0.7 });
      back += capsule([[tx + 22, 196], [tx + 22, 164], [tx + 10, 158]], 1.6, P.dark) + path(`M${tx + 2} 160l10 -6l6 8z`, P.dark, { sw: 0.9 }) + rect(tx - 28, 190, 14, 6, P.white, { sw: 0.7 }) + rect(tx - 26, 186, 3, 4, P.red, { sw: 0.4 }) + rect(tx - 22, 186, 3, 4, P.rose, { sw: 0.4 });
      back += plasticChair(tx - 46, 252, 1.45, ccol) + scaled(tx + 46, 252, 1.45, () => line(-9, -30, -10, 0, { sw: 1.6 }) + line(9, -30, 10, 0, { sw: 1.6 }) + rect(-10, -58, 22, 26, P.dark, { rx: 4 }) + rect(-12, -33, 24, 5, P.dark, { rx: 2 }));
    }
    Object.assign(slots, {
      'chair-1': { x: 60, y: 252, s: 1.45, seat: true, face: 1 }, 'tech-1': { x: 152, y: 252, s: 1.45, seat: true, face: -1 },
      'chair-2': { x: 186, y: 252, s: 1.45, seat: true, face: 1 }, 'tech-2': { x: 278, y: 252, s: 1.45, seat: true, face: -1 },
      'pedicure-1': { x: 289, y: 226, s: 1.3, seat: true, face: 0 }, 'pedicure-2': { x: 331, y: 226, s: 1.3, seat: true, face: 0 },
    });
    slots['back-right'] = { x: 330, y: 250, s: 1.45 };
    crowd = [{ x: 289, y: 226, s: 1.3, seat: true }, { x: 152, y: 252, s: 1.45, seat: true }, { x: 331, y: 226, s: 1.3, seat: true }, { x: 278, y: 252, s: 1.45, seat: true }, { x: 230, y: 258, s: 1.6 }, { x: 330, y: 262, s: 1.7 }, { x: 30, y: 290, s: 2 }, { x: 380, y: 292, s: 2 }, { x: 160, y: 296, s: 2.05 }];
  } else {
    // the long mirror with the counter under it
    back += rect(14, 48, 318, 104, P.steel, { sw: 1.6 }) + rect(18, 52, 310, 96, '#cfdde0', { sw: 1 });
    for (let i = 0; i < 4; i++) back += line(40 + i * 80, 56, 70 + i * 80, 144, { sw: 2, stroke: P.white, op: 0.6 });
    back += rect(18, 120, 310, 28, mix(o.wall || K.wall, '#cfdde0', 0.6), { sw: 0 }) + line(18, 120, 328, 120, { sw: 0.6, op: 0.4 });
    if (kind === 'salon') for (let i = 0; i < 12; i++) back += circle(24 + i * 27.5, 50, 3.4, P.glow, { sw: 0.8 });
    back += rect(10, 152, 326, 10, P.white, { sw: 1.2 }) + rect(14, 162, 318, 66, mix(o.wall || K.wall, P.wood, 0.35), { sw: 1.2 });
    for (let i = 0; i < 3; i++) back += line(14 + i * 106 + 106, 162, 14 + i * 106 + 106, 228, { sw: 0.8 });
    // tools on the counter
    for (const bx of [40, 196]) {
      back += rect(bx, 136, 12, 16, '#4a8ad8', { sw: 1, op: 0.85 }) + rect(bx + 1, 132, 10, 4, P.dark, { sw: 0.6 }) + line(bx + 4, 132, bx + 3, 146, { sw: 0.8 }) + line(bx + 7, 132, bx + 8, 146, { sw: 0.8 });
      back += rect(bx + 18, 144, 18, 6, P.dark, { sw: 0.8, rx: 2 }) + rect(bx + 40, 136, 7, 16, P.white, { sw: 0.8, rx: 1 }) + rect(bx + 41, 132, 5, 4, P.red, { sw: 0.5 }) + capsule([[bx + 56, 152], [bx + 66, 140]], 1, P.dark);
    }
    if (kind === 'barber') back += cutsPoster(r, 262, 92);
    if (kind === 'braids') {
      // packs of braiding hair hung on the wall by the mirror, a printed cloth
      back += rect(262, 88, 86, 60, P.white, { sw: 1 });
      for (let i = 0; i < 9; i++) back += rect(266 + i * 9, 92, 7, 50, r.pick(['#1f1a17', '#3b2a20', '#6b4a2e', '#a8763e', '#b5462e', '#8a2a4a', '#2a3a6a']), { sw: 0.6, rx: 2 }) + rect(265 + i * 9, 92, 9, 8, P.white, { sw: 0.5 });
      back += rect(-2, 26, 16, 202, P.orange, { sw: 1 }) + shade(-2, 26, 16, 202, 'checker', 0.6);
    }
    // the chairs
    const xs = [108, 270];
    for (const x of xs) back += salonChair(x, 262, 1.7, ccol);
    Object.assign(slots, {
      'chair-1': { x: xs[0], y: 262, s: 1.7, seat: true, face: 0 }, 'chair-2': { x: xs[1], y: 262, s: 1.7, seat: true, face: 0 },
      'stylist-1': { x: xs[0] + 52, y: 266, s: 1.82, face: -1 }, 'stylist-2': { x: xs[1] - 52, y: 266, s: 1.82, face: 1 },
    });
    // waiting: a bench under the poster for barbers and braiders, hood dryers for the salon
    if (kind === 'salon') {
      for (const hx of [300, 336]) back += rect(hx - 3, 150, 6, 74, P.steel, { sw: 1 }) + ellipse(hx, 226, 12, 3, P.steel, { sw: 1 }) + path(`M${hx - 16} 128q0 -22 16 -22q16 0 16 22l-4 8l-24 0z`, mix(ccol, P.white, 0.25), { sw: 1.3 }) + rect(hx - 14, 190, 28, 8, ccol, { sw: 1.1, rx: 3 });
      Object.assign(slots, { 'dryer-1': { x: 300, y: 226, s: 1.3, seat: true, face: 0 }, 'dryer-2': { x: 336, y: 226, s: 1.3, seat: true, face: 0 } });
    } else {
      back += rect(296, 190, 56, 8, P.wood, { sw: 1.2 }) + rect(300, 198, 4, 30, P.dark, { sw: 0.8 }) + rect(344, 198, 4, 30, P.dark, { sw: 0.8 });
      Object.assign(slots, { 'waiting-1': { x: 310, y: 228, s: 1.3, seat: true, face: 0 }, 'waiting-2': { x: 338, y: 228, s: 1.3, seat: true, face: 0 } });
    }
    // hair on the floor around the chairs
    for (let i = 0; i < 24; i++) { const hx = r.pick(xs) + r.range(-30, 30), hy = r.range(264, 280); back += line(hx, hy, hx + r.range(-4, 4), hy + r.range(-1, 1), { sw: 0.8, stroke: r.pick([INK, '#3b2a20', '#6b4a2e']) }); }
    crowd = [{ x: 310, y: 228, s: 1.3, seat: true }, { x: 338, y: 228, s: 1.3, seat: true }, { x: 190, y: 246, s: 1.44 }, { x: 40, y: 250, s: 1.46 }, { x: 330, y: 260, s: 1.65 }, { x: 196, y: 262, s: 1.7 }, { x: 24, y: 290, s: 2 }, { x: 382, y: 292, s: 2 }, { x: 150, y: 296, s: 2.05 }];
  }
  if (o.flag) back += flag(o.flag, 230, 130, 22);
  return { back, slots, crowd };
}

// ---- 10. pharmacy counter (independent, or a Chinese herbal pharmacy) ----------------------
function pharmacy(c) {
  c.noTint = true;
  const r = c.r, o = c.opts, herbal = o.kind === 'herbal', trim = o.trim || (herbal ? P.red : P.navy);
  const name = String(o.sign || (herbal ? 'WING ON HERBS 永安參茸' : 'KINGSBRIDGE PHARMACY')).toUpperCase(), CT = 166;
  let back = room(c, { wall: o.wall || (herbal ? '#efe2c4' : '#e6ece8'), floor: herbal ? '#b98c62' : '#dcd8cc', fpat: herbal ? 'planks' : 'tile', FY: 226 });
  back += board(94, 26, 212, 18, name, trim, herbal ? P.yellow : P.white, { size: 11, ls: 0.9 });
  // behind the counter
  if (herbal) {
    // the wall of little drawers with their labels, jars of roots and dried things on top
    back += rect(96, 48, 208, 112, P.woodDark, { sw: 1.4 });
    for (let j = 0; j < 6; j++) for (let i = 0; i < 10; i++) {
      const dx = 99 + i * 20.4, dy = 51 + j * 18;
      back += rect(dx, dy, 18.4, 16, P.wood, { sw: 0.8 }) + rect(dx + 4, dy + 2, 10.4, 6, P.cream, { sw: 0.4 }) + circle(dx + 9.2, dy + 12, 1.4, P.mustard, { sw: 0.5 });
    }
    for (let i = 0; i < 7; i++) back += rect(100 + i * 29, CT - 22, 20, 22, '#e6f2f2', { sw: 0.9, op: 0.9 }) + rect(102 + i * 29, CT - 14, 16, 13, r.pick(['#a8642e', '#d9b27a', '#7a3a1e', '#c8a05a', '#e8d8a0']), { sw: 0, op: 0.85 }) + rect(99 + i * 29, CT - 26, 22, 4, P.red, { sw: 0.7 });
  } else {
    back += rect(96, 52, 208, 108, '#f3f1ea', { sw: 1.3 });
    for (let j = 0; j < 4; j++) {
      back += line(96, 78 + j * 26, 304, 78 + j * 26, { sw: 1.2 });
      for (let i = 0; i < 13; i++) back += rect(100 + i * 15.6, 58 + j * 26, 13, 19, P.white, { sw: 0.7 }) + rect(102 + i * 15.6, 60 + j * 26, 9, 4, r.pick([P.sky, P.yellow, P.rose, P.sage, P.white]), { sw: 0 });
    }
    // white bags hanging in alphabet bins
    back += rect(100, CT - 28, 200, 28, P.white, { sw: 1 });
    for (let i = 0; i < 9; i++) back += text(110 + i * 22, CT - 22, 'ABCDEFGHI'[i], { size: 4.5 }) + path(`M${104 + i * 22} ${CT - 2}l0 -16l12 0l0 16z`, P.white, { sw: 0.8 }) + rect(106 + i * 22, CT - 12, 8, 4, r.pick([P.red, P.blue, P.green]), { sw: 0 });
  }
  // the counter
  back += rect(90, CT + 4, 220, 66, herbal ? P.woodDark : mix(trim, P.white, 0.15), { sw: 1.6 }) + shade(90, CT + 8, 220, 62, herbal ? 'planks' : 'vlines', 0.3) + rect(88, CT - 2, 224, 7, herbal ? P.wood : P.white, { sw: 1.2 });
  if (herbal) {
    back += rect(108, CT - 12, 30, 10, P.dark, { sw: 1 }) + line(110, CT - 8, 136, CT - 8, { sw: 0.5, stroke: P.white }); // calculator
    back += line(170, CT - 2, 170, CT - 30, { sw: 1 }) + line(158, CT - 30, 182, CT - 30, { sw: 1.4 }) + path(`M154 ${CT - 30}l4 10l-8 0z`, P.steel, { sw: 0.7 }) + path(`M186 ${CT - 30}l4 10l-8 0z`, P.steel, { sw: 0.7 }); // the balance
    for (let i = 0; i < 4; i++) back += rect(210 + i * 22, CT - 6, 18, 5, P.white, { sw: 0.7 }) + path(`M${213 + i * 22} ${CT - 6}q6 -4 12 0`, r.pick(['#a8642e', '#7a3a1e', '#d9b27a']), { sw: 0.5 });
    back += board(112, CT + 18, 70, 16, 'HERBAL · 中藥', P.red, P.yellow, { size: 7 }) + board(196, CT + 18, 90, 16, 'GINSENG · 花旗參', P.cream, P.red, { size: 6.5 });
  } else {
    // the pin pad, the signature pad, the pick-up and drop-off windows
    back += rect(230, CT - 16, 14, 14, P.dark, { rx: 2 }) + rect(232, CT - 14, 10, 5, '#9fd5b0', { sw: 0.4 }) + rect(150, CT - 10, 40, 8, P.cream, { sw: 0.8 }) + text(170, CT - 4, 'SIGN HERE', { size: 4 });
    back += board(104, CT + 16, 76, 14, 'PICK UP', trim, P.white, { size: 8 }) + board(220, CT + 16, 76, 14, 'DROP OFF', trim, P.white, { size: 8 });
    back += board(104, CT + 36, 76, 10, 'PLEASE WAIT HERE', P.white, INK, { size: 5 }) + board(220, CT + 36, 76, 10, 'CONSULTATION', P.white, INK, { size: 5 });
  }
  // the left wall: a tall shelf of goods (cough drops, bandages; or boxes of tea and dried mushrooms)
  back += shelves(r, -4, 84, 40, 6, 30, herbal ? { goods: [P.red, P.yellow, P.cream, '#a8642e', P.white], col: P.wood, edge: P.woodDark, tags: false } : { goods: [P.white, P.blue, P.red, P.sky, P.yellow, P.rose, P.green] });
  back += rect(-4, 222, 88, 6, P.dark, { sw: 1 });
  // the right: window to the street, waiting chairs, a blood-pressure machine or a stack of gift boxes
  back += windowOn(c, 316, 40, 84, 110, o.view || 'avenue', { mull: [0.5], decal: herbal ? '參茸' : 'Rx', decalCol: trim });
  for (const x of [330, 368]) back += plasticChair(x, 250, 1.45, herbal ? P.red : P.blue);
  if (herbal) for (let i = 0; i < 4; i++) back += rect(314 + (i % 2) * 6, 216 - i * 14, 40, 14, i % 2 ? P.red : P.yellow, { sw: 1 }) + text(334 + (i % 2) * 6, 226 - i * 14, '禮', { size: 6, fill: i % 2 ? P.yellow : P.red });
  else back += rect(276, 176, 30, 52, P.steel, { sw: 1.2 }) + rect(280, 180, 22, 12, '#9fd5b0', { sw: 0.6 }) + text(291, 200, 'BLOOD', { size: 4 }) + text(291, 206, 'PRESSURE', { size: 4 }) + ellipse(291, 214, 8, 3, P.dark, { sw: 0.8 });
  // signs: flu shots, notary, a calendar
  if (!herbal) back += board(316, 154, 84, 14, o.poster || 'FLU SHOTS · WALK-INS', P.yellow, P.red, { size: 6 });
  else back += rect(316, 154, 28, 30, P.red, { sw: 0.9 }) + rect(318, 162, 24, 20, P.white, { sw: 0.5 }) + text(330, 160, '2026', { size: 4.5, fill: P.yellow });
  return {
    back,
    slots: {
      left: { x: 122, y: 272, s: 1.88 }, center: { x: 204, y: 276, s: 1.95 }, right: { x: 290, y: 274, s: 1.9 },
      'back-left': { x: 104, y: 248, s: 1.45 }, 'back-center': { x: 200, y: 246, s: 1.42 }, 'back-right': { x: 290, y: 248, s: 1.45 },
      'behind-counter': { x: 200, y: 232, s: 1.5, cut: CT, face: 0 },
      'behind-counter-2': { x: 262, y: 230, s: 1.46, cut: CT, face: 2 },
      'seat-1': { x: 330, y: 250, s: 1.45, seat: true, face: 0 }, 'seat-2': { x: 368, y: 250, s: 1.45, seat: true, face: 0 },
      'at-shelf': { x: 66, y: 262, s: 1.75, face: -1 },
    },
    crowd: [{ x: 368, y: 250, s: 1.45, seat: true }, { x: 150, y: 245, s: 1.4 }, { x: 250, y: 246, s: 1.42 }, { x: 330, y: 250, s: 1.45, seat: true }, { x: 40, y: 258, s: 1.65 }, { x: 160, y: 264, s: 1.75 }, { x: 250, y: 266, s: 1.78 }, { x: 22, y: 290, s: 2 }, { x: 382, y: 292, s: 2 }],
  };
}

// ---- 11. hardware or 99-cent store: crowded shelves, goods hung from the ceiling -------------
function hungGoods(r, x0, x1, y, kind) {
  let s = line(x0, y, x1, y, { sw: 1.6 });
  for (let x = x0 + 10; x < x1 - 8; x += r.range(16, 26)) {
    const k = kind === 'hardware' ? r.pick(['bucket', 'broom', 'hose', 'cord', 'mop']) : r.pick(['basket', 'float', 'pinata', 'bucket', 'broom', 'balloon']);
    s += line(x, y, x, y + 4, { sw: 0.8 });
    if (k === 'bucket') s += path(`M${x - 7} ${y + 6}l14 0l-2 14l-10 0z`, r.pick([P.red, P.blue, P.yellow, P.green, P.orange]), { sw: 1 }) + path(`M${x - 7} ${y + 6}q7 -6 14 0`, 'none', { sw: 0.7 });
    else if (k === 'broom') s += line(x, y + 4, x, y + 30, { sw: 1.6, stroke: P.wood }) + path(`M${x - 5} ${y + 30}l10 0l2 10l-14 0z`, r.pick([P.red, P.blue, P.green]), { sw: 0.9 });
    else if (k === 'mop') s += line(x, y + 4, x, y + 26, { sw: 1.4, stroke: P.steel }) + path(`M${x - 6} ${y + 26}q6 14 12 0z`, P.white, { sw: 0.9 });
    else if (k === 'hose') s += circle(x, y + 14, 9, P.green, { sw: 1 }) + circle(x, y + 14, 5, 'none', { sw: 0.7 });
    else if (k === 'cord') s += circle(x, y + 13, 8, P.orange, { sw: 1 }) + circle(x, y + 13, 4.5, 'none', { sw: 0.7 });
    else if (k === 'basket') s += rect(x - 9, y + 5, 18, 12, r.pick([P.sky, P.pink, P.white, P.yellow]), { sw: 1, rx: 2 }) + shade(x - 9, y + 5, 18, 12, 'cross', 0.5);
    else if (k === 'float') s += ellipse(x, y + 14, 10, 8, r.pick([P.pink, P.yellow, P.sky]), { sw: 1 }) + ellipse(x, y + 14, 4, 3, mix(P.cream, P.wood, 0.2), { sw: 0.7 });
    else if (k === 'pinata') s += path(`M${x - 8} ${y + 8}l12 0l4 -4l2 8l-2 10l-4 0l0 4l-3 0l0 -4l-6 0l0 4l-3 0z`, r.pick([P.pink, P.yellow, P.sky, P.orange]), { sw: 0.9 }) + shade(x - 8, y + 6, 18, 14, 'hlines', 0.6);
    else s += line(x, y + 4, x, y + 14, { sw: 0.5 }) + ellipse(x, y + 20, 6, 7, r.pick([P.red, P.yellow, P.blue, P.pink]), { sw: 0.9 });
  }
  return s;
}
function variety(c) {
  c.noTint = true;
  const r = c.r, o = c.opts, hw = o.kind === 'hardware', trim = o.trim || (hw ? P.red : P.yellow);
  const name = String(o.sign || (hw ? 'TREMONT HARDWARE & PAINT' : '99¢ DREAM & MORE')).toUpperCase(), CT = 178;
  let back = room(c, { wall: hw ? '#e4dccb' : '#efe8d6', floor: hw ? '#c9bfa8' : '#dcd6c8', fpat: hw ? 'planks' : 'tile', FY: 226 });
  back += rect(0, 22, 400, 18, trim, { sw: 1.2 }) + text(200, 35, name, { size: fit(name, 300, 12), fill: trim === P.yellow ? P.red : P.white, ls: 1 });
  // the aisle going back: shelves left and right of it, the back wall full too
  back += shelves(r, 118, 282, 52, 4, 30, { goods: hw ? [P.red, P.slate, P.yellow, P.orange, P.steel, P.green] : GOODS }) + rect(118, 176, 164, 50, mix(P.slate, P.steel, 0.4), { sw: 1 });
  back += poly([[40, 40], [118, 52], [118, 226], [40, 260]], '#e9e6dc', { sw: 1.3 }) + poly([[360, 40], [282, 52], [282, 226], [360, 260]], '#e9e6dc', { sw: 1.3 });
  for (let j = 0; j < 6; j++) {
    const fy = 0.08 + j * 0.16;
    const yl = 40 + 220 * fy, yr = 52 + 174 * fy;
    back += line(40, yl, 118, yr, { sw: 1.6 }) + line(360, yl, 282, yr, { sw: 1.6 });
    if (j) for (let t = 0; t < 0.95; t += 0.11) {
      const x = 40 + 78 * t, y = yl + (yr - yl) * t, w = 8 * (1 - t * 0.4), h = 18 * (1 - t * 0.35);
      back += rect(x, y - h, w, h, r.pick(hw ? [P.red, P.slate, P.yellow, P.orange, P.steel, P.green, P.white] : GOODS), { sw: 0.6 });
      const x2 = 360 - 78 * t - w;
      back += rect(x2, y - h, w, h, r.pick(hw ? [P.red, P.slate, P.yellow, P.orange, P.steel, P.green, P.white] : GOODS), { sw: 0.6 });
    }
  }
  // goods hung from the ceiling over the aisle
  back += hungGoods(r, 50, 350, 44, hw ? 'hardware' : '99');
  // the left wall: the door, a pegboard (hardware) or a bin of plastic toys (99¢)
  back += door(c, 2, 48, 34, 178, o.view || 'avenue', { hours: hw ? '8AM–6PM' : '8AM–10PM' });
  if (hw) {
    // a stack of paint cans and a key-cutting machine on the counter
    for (let i = 0; i < 3; i++) for (let k = 0; k < 2; k++) back += rect(44 + i * 18, 210 - k * 16, 16, 16, P.white, { sw: 1 }) + rect(44 + i * 18, 214 - k * 16, 16, 6, r.pick([P.blue, P.red, P.green, P.sand]), { sw: 0 }) + ellipse(52 + i * 18, 210 - k * 16, 8, 1.6, P.steel, { sw: 0.7 });
    back += board(44, 168, 54, 12, 'PAINT MIXED', P.white, P.red, { size: 5.5 });
  } else {
    back += rect(42, 206, 58, 22, P.blue, { sw: 1.2 }) + text(71, 220, 'EVERYTHING 99¢', { size: 4.6, fill: P.white });
    for (let i = 0; i < 6; i++) back += circle(48 + i * 9, 204, 5, r.pick([P.red, P.yellow, P.green, P.pink, P.orange]), { sw: 0.8 });
  }
  // the register counter at the right front
  const X0 = 286, X1 = 404;
  back += rect(X0, CT + 4, X1 - X0, 66, hw ? P.woodDark : P.white, { sw: 1.6 }) + shade(X0, CT + 8, X1 - X0, 62, hw ? 'planks' : 'vlines', 0.35) + rect(X0 - 2, CT - 2, X1 - X0 + 4, 7, hw ? P.wood : P.steel, { sw: 1.2 });
  back += rect(X1 - 70, CT - 14, 30, 12, P.cream, { rx: 2 }) + rect(X1 - 66, CT - 26, 22, 12, P.dark, { rx: 1.5 }) + rect(X1 - 64, CT - 24, 18, 6, '#9fd5b0', { sw: 0.4 });
  if (hw) {
    back += rect(X0 + 6, CT - 18, 28, 16, P.steel, { sw: 1.1 }) + circle(X0 + 14, CT - 10, 4, P.dark, { sw: 0.7 }) + circle(X0 + 26, CT - 10, 4, P.dark, { sw: 0.7 }) + board(X0 + 4, CT + 14, 50, 14, 'KEYS MADE', P.yellow, INK, { size: 6 });
    back += rect(X0 + 70, CT + 14, 40, 30, P.white, { sw: 0.8 });
    for (let i = 0; i < 12; i++) back += path(`M${X0 + 74 + (i % 6) * 6} ${CT + 18 + (i / 6 | 0) * 12}l2 0l0 6l-1 2l-1 -2z`, r.pick([P.mustard, P.steel, P.red, P.blue]), { sw: 0.5 });
  } else {
    back += rect(X0 + 6, CT - 30, 26, 28, P.dark, { sw: 1 });
    for (let i = 0; i < 6; i++) back += rect(X0 + 8 + (i % 3) * 8, CT - 28 + (i / 3 | 0) * 13, 6, 11, r.pick([P.pink, P.sky, P.white, P.dark, P.yellow]), { sw: 0.5, rx: 1 });
    back += board(X0 + 4, CT + 14, 60, 14, 'NO RETURNS', P.white, P.red, { size: 6 }) + board(X0 + 4, CT + 32, 60, 12, 'PHONE CASES', P.yellow, INK, { size: 5.5 });
  }
  // stuff on the floor in front: a bin of mops, stacked laundry baskets, a sale table
  let front = '';
  if (hw) front += rect(-6, 236, 40, 64, '#6a5a48', { sw: 1.3 }) + text(14, 262, 'SALT', { size: 7, fill: P.white }) + rect(-6, 270, 40, 30, P.white, { sw: 1.2 }) + text(14, 290, 'ICE MELT', { size: 5.5, fill: P.blue });
  else { front += rect(-6, 244, 44, 56, P.sky, { sw: 1.3 }) + shade(-6, 244, 44, 56, 'cross', 0.5); for (let i = 0; i < 5; i++) front += line(2 + i * 8, 244, 4 + i * 8, 200 + r.int(0, 20), { sw: 1.6, stroke: r.pick([P.red, P.blue, P.green, P.yellow]) }); }
  return {
    back, front,
    slots: {
      left: { x: 112, y: 272, s: 1.88 }, center: { x: 196, y: 276, s: 1.95 }, right: { x: 268, y: 276, s: 1.92 },
      'back-left': { x: 148, y: 240, s: 1.42 }, 'back-center': { x: 200, y: 232, s: 1.32 }, 'back-right': { x: 250, y: 240, s: 1.42 },
      'behind-counter': { x: 350, y: 238, s: 1.5, cut: CT, face: -1 },
      'down-the-aisle': { x: 204, y: 222, s: 1.2 },
      'at-shelf-left': { x: 72, y: 262, s: 1.72, face: -1 }, 'at-shelf-right': { x: 326, y: 270, s: 1.85, face: 1 },
    },
    crowd: [{ x: 196, y: 220, s: 1.18 }, { x: 214, y: 226, s: 1.26 }, { x: 160, y: 236, s: 1.38 }, { x: 244, y: 238, s: 1.4 }, { x: 90, y: 256, s: 1.65 }, { x: 320, y: 262, s: 1.72 }, { x: 150, y: 268, s: 1.82 }, { x: 240, y: 272, s: 1.86 }, { x: 384, y: 294, s: 2 }],
  };
}

// ---- 12. produce: a fruit stand under an awning, or a greenmarket stall ---------------------
const FRUIT = [[P.red, 4.2], [P.orange, 4.4], [P.green, 3.4], [P.yellow, 0], [mix(P.green, P.dark, 0.4), 4.6], [P.mustard, 4.6], [P.plum, 2.8], [P.rose, 4]];
const LABELS = ['3/$1', '2/$3', '$1 LB', '99¢', '5 FOR $2', '$1.49', '4/$1', '$2 LB'];
// tiered bins of fruit on a stand with a turf skirt, from x0 to x1, top tier at `top`, skirt down to `foot`
function fruitStand(r, x0, x1, top, foot, o = {}) {
  let t = rect(x0, top + 54, x1 - x0, foot - top - 54, o.skirt || P.green, { sw: 1.4 });
  for (let x = x0 + 3; x < x1 - 2; x += 4) t += line(x, top + 54, x + r.int(-2, 2), foot, { sw: 0.7, stroke: mix(o.skirt || P.green, '#ffffff', 0.3), op: 0.8 });
  const fruit = o.fruit || FRUIT;
  for (let j = 0; j < 3; j++) {
    const y = top + j * 18, inset = (2 - j) * 6;
    let x = x0 + inset;
    while (x < x1 - inset - 30) {
      const w = r.int(30, 44), [col, rr] = r.pick(fruit);
      t += rect(x, y + 8, w, 12, P.wood, { sw: 1.1 }) + line(x, y + 14, x + w, y + 14, { sw: 0.6, op: 0.5 });
      if (rr === 0) for (let k = 0; k < Math.floor(w / 9); k++) t += path(`M${x + 3 + k * 9} ${y + 8}q2 -9 8 -10`, 'none', { sw: 4.6, stroke: INK }) + path(`M${x + 3 + k * 9} ${y + 8}q2 -9 8 -10`, 'none', { sw: 3, stroke: col });
      else for (let k = 0; k < Math.floor(w / (rr * 2)); k++) t += circle(x + rr + k * rr * 2, y + 8 - rr * 0.6 - (k % 2) * 2, rr, col, { sw: 0.9 });
      if (r.chance(0.5)) t += line(x + w / 2, y + 10, x + w / 2, y - 6, { sw: 0.8 }) + board(x + w / 2 - 11, y - 12, 22, 9, r.pick(o.labels || LABELS), r.pick([P.white, P.yellow, P.cream]), INK, { size: 5.5, sw: 0.8 });
      x += w + 2;
    }
  }
  return t;
}
function produceStand(c) {
  const r = c.r, o = c.opts, FY = 236;
  const name = String(o.sign || 'GOLDEN FARM FRUIT & VEGETABLE').toUpperCase();
  const [awn, awn2] = { green: [P.green, P.white], red: [P.red, P.white], navy: [P.navy, P.yellow], yellow: [P.mustard, P.white] }[o.awning] || [P.green, P.white];
  let back = sky(c, 0, 0, 100, 250, { skyline: false });
  // the avenue going away on the left
  for (const [bx, bw, bt, col] of [[-6, 34, 120, P.sand], [26, 30, 150, P.gray], [52, 44, 104, mix(P.brick, P.cream, 0.4)]]) {
    back += rect(bx, bt, bw, 240 - bt, mix(col, c.T.sky[1], 0.35), { sw: 1.1 });
    for (let wy = bt + 6; wy < 226; wy += 12) for (let wx = bx + 5; wx < bx + bw - 6; wx += 9) {
      const on = c.dark && r.chance(0.4);
      back += rect(wx, wy, 4, 6, on ? P.glow : mix(col, INK, 0.35), { sw: 0 });
      if (on) c.hole(rect(wx, wy, 4, 6, '#000', { sw: 0 }));
    }
  }
  if (o.el) { back += rect(-4, 70, 104, 14, mix(P.green, P.dark, 0.45), { sw: 1.2 }) + shade(-4, 70, 104, 14, 'cross', 0.6); for (const px of [20, 70]) back += rect(px, 84, 7, 152, mix(P.green, P.dark, 0.45), { sw: 1 }); }
  // the building, the shop window, the awning with the name
  const brick = o.brick || P.brick;
  back += rect(92, -4, 312, FY + 4, brick, { sw: 1.6 }) + shade(92, -4, 312, FY + 4, 'brick', 0.5);
  for (let i = 0; i < 4; i++) {
    const wx = 112 + i * 72, on = c.dark && r.chance(0.5);
    back += rect(wx, 6, 32, 40, on ? P.glow : mix(P.navy, P.slate, 0.5), { sw: 1.3 }) + line(wx, 26, wx + 32, 26, { sw: 1 }) + rect(wx - 3, 46, 38, 4, P.cream, { sw: 1 });
    if (on) c.hole(rect(wx, 6, 32, 40, '#000', { sw: 0 }));
  }
  const win = mix(P.navy, P.slate, 0.35);
  back += rect(100, 100, 296, FY - 100, win, { sw: 1.4 });
  for (let j = 0; j < 3; j++) back += line(110, 130 + j * 30, 300, 130 + j * 30, { sw: 1, stroke: P.steel, op: 0.7 });
  back += rect(310, 104, 50, FY - 104, mix(win, P.dark, 0.3), { sw: 1.3 }) + line(316, 160, 316, 180, { sw: 2.5 });
  if (c.dark) { back += rect(100, 100, 296, FY - 100, mix(P.glow, P.wood, 0.3), { sw: 1.4, op: 0.45 }); pool(c, 250, 150, 150, 40, P.glow, 0.18); }
  back += poly([[96, 56], [404, 56], [404, 86], [88, 86]], awn, { sw: 1.6 });
  for (let x = 110; x < 404; x += 28) back += poly([[x, 56], [x + 14, 56], [x + 13, 86], [x - 1, 86]], awn2, { sw: 0 });
  back += poly([[96, 56], [404, 56], [404, 86], [88, 86]], 'none', { sw: 1.6 }) + rect(88, 86, 316, 16, awn, { sw: 1.4 }) + text(246, 98, name, { size: fit(name, 280, 11), fill: awn2 === P.white ? P.white : P.yellow, ls: 1 });
  for (let x = 130; x < 400; x += 60) { const b = line(x, 102, x, 112, { sw: 1 }) + circle(x, 115, 3.4, c.dark || c.dim ? P.glow : P.white, { sw: 1 }); back += b; if (c.dark || c.dim) c.lit(b); }
  // the sidewalk and a lamp post
  back += rect(-4, FY, 408, 300 - FY, mix(P.concrete, c.T.sky[1], 0.2), { sw: 0 }) + line(-4, FY, 404, FY);
  for (let x = -20; x < 400; x += 70) back += line(x, FY, x - 30, 300, { sw: 0.8, op: 0.4 });
  if (c.wx === 'snow') back += rect(-4, FY, 104, 6, '#f4f6f6', { sw: 0 }) + rect(88, 52, 316, 5, '#f4f6f6', { sw: 0.8, rx: 2 });
  if (c.wx === 'rain') for (let i = 0; i < 5; i++) back += ellipse(r.range(10, 390), r.range(262, 296), r.range(10, 22), 2, '#c9d4d8', { sw: 0, op: 0.7 });
  back += capsule([[40, FY + 8], [40, 70]], 4, P.dark) + capsule([[40, 70], [40, 62], [60, 58]], 2.4, P.dark) + rect(54, 56, 18, 6, P.dark, { rx: 2 });
  if (c.dark || c.dim) { c.lit(ellipse(63, 63, 7, 3, P.glow, { sw: 0 })); pool(c, 60, 240, 40, 8, P.glow, 0.2); }
  // the hanging scale and the roll of bags
  back += line(272, 102, 272, 128, { sw: 1 }) + circle(272, 136, 9, P.white, { sw: 1.4 }) + line(272, 136, 276, 131, { sw: 1 }) + path('M262 152q10 8 20 0', P.steel, { sw: 1.2 }) + line(272, 145, 262, 152, { sw: 0.8 }) + line(272, 145, 282, 152, { sw: 0.8 });
  back += line(370, 102, 370, 120, { sw: 1 }) + rect(362, 120, 16, 10, P.white, { rx: 2 }) + path('M366 130l0 14l8 0l0 -14', P.white, { sw: 0.9, op: 0.9 });
  const fruit = o.greens ? [[P.green, 3.4], [mix(P.green, P.dark, 0.3), 4], [P.sage, 3.6], [P.red, 4], [P.white, 3.2], [P.orange, 4.4]] : FRUIT;
  back += fruitStand(r, 104, 250, 158, FY + 16, { fruit, skirt: o.skirt }) + fruitStand(r, 280, 404, 182, FY + 16, { fruit, skirt: o.skirt });
  back += rect(352, 244, 40, 24, P.wood, { sw: 1.2 }) + rect(352, 268, 40, 24, P.wood, { sw: 1.2 }) + text(372, 260, o.crate || 'MANGOS', { size: 5.5, fill: P.woodDark });
  if (o.flowers) for (let i = 0; i < 4; i++) { const fx = 116 + i * 30; back += rect(fx - 8, 246, 16, 22, P.dark, { sw: 1 }); for (let k = 0; k < 5; k++) back += line(fx, 248, fx + r.range(-8, 8), 230, { sw: 0.8, stroke: P.green }) + circle(fx + r.range(-8, 8), 230 - r.range(0, 6), 3, r.pick([P.red, P.yellow, P.pink, P.white, P.orange]), { sw: 0.6 }); }
  return {
    back, front: precip(c),
    slots: {
      left: { x: 120, y: 282, s: 1.9 }, center: { x: 204, y: 286, s: 1.95 }, right: { x: 290, y: 284, s: 1.92 },
      'back-left': { x: 66, y: 250, s: 1.48 }, 'back-center': { x: 266, y: 252, s: 1.5 }, 'back-right': { x: 380, y: 252, s: 1.5 },
      'behind-stand': { x: 330, y: 250, s: 1.6, cut: 196, face: -1 }, 'in-doorway': { x: 334, y: 230, s: 1.35 },
      'at-scale': { x: 254, y: 272, s: 1.78, face: 1 },
    },
    crowd: [{ x: 14, y: 244, s: 1.4 }, { x: 80, y: 246, s: 1.45 }, { x: 50, y: 256, s: 1.58 }, { x: 160, y: 262, s: 1.7 }, { x: 240, y: 266, s: 1.75 }, { x: 20, y: 274, s: 1.85 }, { x: 330, y: 280, s: 1.9 }, { x: 90, y: 290, s: 2 }, { x: 386, y: 296, s: 2.05 }],
  };
}
function greenmarket(c) {
  const r = c.r, o = c.opts, TT = 214;
  const farm = String(o.sign || 'HILLTOP ORCHARDS').toUpperCase(), tent = o.tent || P.white;
  let back = sky(c, 0, 0, 400, 200, { skyline: o.skyline !== false });
  // the park or the plaza behind: trees, a low fence, other stalls
  const leaf = c.wx === 'snow' ? '#e8ecec' : o.season === 'fall' ? P.orange : P.green;
  for (let tx = -10; tx < 420; tx += r.range(34, 56)) back += rect(tx - 3, 120, 6, 70, P.woodDark, { sw: 1 }) + circle(tx, 112, r.range(20, 30), mix(leaf, P.dark, r.range(0, 0.25)), { sw: 1.2 }) + circle(tx + 14, 124, r.range(12, 18), mix(leaf, P.olive, 0.3), { sw: 1.1 });
  if (o.landmark === 'arch') back += rect(30, 60, 70, 130, '#d8d0bc', { sw: 1.4 }) + path('M44 190L44 120Q65 92 86 120L86 190Z', mix(c.T.sky[1], P.gray, 0.3), { sw: 1.2 }) + rect(26, 56, 78, 8, '#cfc6b0', { sw: 1.2 });
  if (o.landmark === 'ferry') back += rect(0, 150, 140, 40, c.dark ? '#24304a' : mix(P.sea, P.blue, 0.3), { sw: 0 }) + rect(30, 132, 70, 16, P.orange, { sw: 1.2 }) + rect(42, 122, 46, 10, P.white, { sw: 1 });
  back += rect(0, 186, 400, 6, P.dark, { sw: 0 });
  for (let x = 0; x < 400; x += 8) back += line(x, 176, x, 190, { sw: 1, stroke: P.dark });
  // other tents far off
  for (const [tx, col] of [[60, P.white], [340, P.sky]]) back += poly([[tx - 40, 160], [tx + 40, 160], [tx + 46, 172], [tx - 46, 172]], col, { sw: 1.2 }) + line(tx - 40, 172, tx - 40, 200, { sw: 1 }) + line(tx + 40, 172, tx + 40, 200, { sw: 1 });
  // the plaza pavers
  back += rect(-4, 192, 408, 112, mix(o.ground || P.concrete, c.T.sky[1], 0.15), { sw: 0 }) + line(-4, 192, 404, 192) + shade(0, 192, 400, 108, 'tile', 0.25);
  if (c.wx === 'snow') back += rect(-4, 192, 408, 8, '#f4f6f6', { sw: 0 });
  if (c.wx === 'rain') for (let i = 0; i < 6; i++) back += ellipse(r.range(10, 390), r.range(240, 296), r.range(10, 22), 2, '#c9d4d8', { sw: 0, op: 0.7 });
  // our tent: canopy, valance with the farm's name, the back legs
  back += poly([[78, 66], [330, 66], [358, 96], [50, 96]], tent, { sw: 1.6 }) + rect(50, 96, 308, 16, tent, { sw: 1.4 }) + text(204, 108, farm, { size: fit(farm, 280, 11), fill: o.ink || P.green, ls: 1 });
  back += line(78, 66, 204, 96, { sw: 0.6, op: 0.4 }) + line(330, 66, 204, 96, { sw: 0.6, op: 0.4 });
  back += line(84, 112, 84, 200, { sw: 2.4, stroke: P.steel }) + line(324, 112, 324, 200, { sw: 2.4, stroke: P.steel });
  // a chalk board of prices, the bins of greens hanging
  back += rect(260, 120, 54, 60, '#2e3430', { sw: 1.3 }) + text(287, 130, 'TODAY', { size: 5.5, fill: P.white });
  (o.prices || [['APPLES', '$3 LB'], ['CIDER', '$6'], ['SQUASH', '$2 LB'], ['KALE', '$3']]).forEach(([a, b], i) => { back += text(264, 141 + i * 9, a, { size: 4.6, fill: P.white, anchor: 'start' }) + text(310, 141 + i * 9, b, { size: 4.6, fill: P.yellow, anchor: 'end' }); });
  back += rect(96, 130, 40, 30, P.white, { sw: 1 }) + text(116, 142, o.snap === false ? 'CASH' : 'SNAP', { size: 7, fill: P.blue }) + text(116, 152, 'ACCEPTED', { size: 5 });
  // the folding tables with crates
  back += rect(40, TT, 320, 8, P.white, { sw: 1.4 }) + rect(40, TT + 8, 320, 44, o.cloth || P.green, { sw: 1.3 }) + shade(40, TT + 8, 320, 44, 'checker', 0.25);
  const goods = o.goods || [[P.red, 4.2], [P.orange, 5.4], [P.green, 3.4], [P.mustard, 4.8], [P.yellow, 3.6], [P.plum, 2.6]];
  for (let i = 0; i < 7; i++) {
    const x = 46 + i * 44, [col, rr] = goods[i % goods.length];
    back += rect(x, TT - 14, 40, 14, P.wood, { sw: 1.1 }) + line(x, TT - 7, x + 40, TT - 7, { sw: 0.6, op: 0.5 });
    for (let k = 0; k < Math.floor(36 / (rr * 2)); k++) back += circle(x + 3 + rr + k * rr * 2, TT - 14 - rr * 0.5 - (k % 2) * 1.6, rr, col, { sw: 0.8 });
    if (i % 2) back += board(x + 8, TT - 32, 24, 9, r.pick(['$3 LB', '$2', '4/$5', '$4', '$5 BAG']), P.white, INK, { size: 5.5, sw: 0.8 });
  }
  back += rect(166, TT - 22, 24, 8, P.steel, { sw: 1 }) + rect(172, TT - 30, 12, 8, P.white, { sw: 0.8 });
  // crates stacked on the ground, a cooler
  back += rect(366, 230, 34, 22, P.wood, { sw: 1.2 }) + rect(366, 252, 34, 22, P.wood, { sw: 1.2 }) + rect(4, 238, 34, 24, P.blue, { sw: 1.2, rx: 2 }) + rect(4, 234, 34, 6, P.white, { sw: 1, rx: 2 });
  // the front tent legs and weights overlap people standing by them
  let front = line(50, 112, 50, 290, { sw: 3, stroke: P.steel }) + line(358, 112, 358, 290, { sw: 3, stroke: P.steel }) + rect(42, 278, 16, 14, P.dark, { sw: 1, rx: 2 }) + rect(350, 278, 16, 14, P.dark, { sw: 1, rx: 2 });
  if (c.dark || c.dim) { for (const bx of [120, 204, 288]) c.lit(line(bx, 112, bx, 118, { sw: 0.8 }) + circle(bx, 121, 3, P.glow, { sw: 0.8 })); pool(c, 204, 150, 130, 26, P.glow, 0.2); }
  front += precip(c);
  return {
    back, front,
    slots: {
      left: { x: 118, y: 280, s: 1.9 }, center: { x: 204, y: 284, s: 1.95 }, right: { x: 292, y: 282, s: 1.92 },
      'back-left': { x: 24, y: 220, s: 1.4 }, 'back-center': { x: 204, y: 206, s: 1.26 }, 'back-right': { x: 382, y: 222, s: 1.42 },
      'behind-stand': { x: 150, y: 248, s: 1.52, cut: TT, face: 0 }, 'behind-stand-2': { x: 262, y: 248, s: 1.52, cut: TT, face: 0 },
      'at-scale': { x: 178, y: 270, s: 1.82, face: 2 },
    },
    crowd: [{ x: 40, y: 200, s: 1.2 }, { x: 330, y: 202, s: 1.22 }, { x: 120, y: 204, s: 1.24 }, { x: 10, y: 250, s: 1.55 }, { x: 392, y: 256, s: 1.6 }, { x: 80, y: 270, s: 1.8 }, { x: 330, y: 274, s: 1.85 }, { x: 150, y: 296, s: 2.05 }, { x: 256, y: 298, s: 2.05 }],
  };
}

// ---- 13. fish market or butcher (kind: fish butcher halal poultry) ------------------------------
function fish(r, x, y, len, col, ang = 0) {
  return g(path(`M${-len / 2} 0q${len * 0.3} ${-len * 0.22} ${len * 0.7} -1l${len * 0.3} ${-len * 0.12}l0 ${len * 0.26}l${-len * 0.3} ${-len * 0.12}q${-len * 0.4} ${len * 0.2} ${-len * 0.7} -1z`, col, { sw: 0.9 }) + circle(-len * 0.36, -len * 0.03, 1, INK, { sw: 0 }) + line(-len * 0.26, -len * 0.08, -len * 0.24, len * 0.06, { sw: 0.6 }), { tf: `translate(${x} ${y}) rotate(${ang})` });
}
function fishButcher(c) {
  c.noTint = true;
  const r = c.r, o = c.opts, kind = ['fish', 'butcher', 'halal', 'poultry'].includes(o.kind) ? o.kind : 'fish';
  const trim = o.trim || { fish: P.blue, butcher: P.red, halal: P.green, poultry: P.orange }[kind];
  const name = String(o.sign || { fish: 'EMMONS AVENUE FISH MARKET', butcher: 'CAPPUCCIO MEAT MARKET', halal: 'AL-AQSA HALAL MEAT', poultry: 'JAMAICA LIVE POULTRY' }[kind]).toUpperCase();
  const CT = 168;
  let back = room(c, { wall: '#f1f2ec', floor: kind === 'butcher' ? '#d8c8a8' : '#d6d8d2', fpat: kind === 'butcher' ? 'dots' : 'tile', FY: 226, wpat: 'tile', wop: 0.4 });
  back += rect(0, 22, 400, 20, trim, { sw: 1.2 }) + text(200, 37, name, { size: fit(name, 330, 12), fill: P.white, ls: 1 });
  // the street door on the left
  back += door(c, 2, 50, 34, 176, o.view || 'avenue', { hours: kind === 'fish' ? '8AM–7PM' : '7AM–8PM' });
  // the back wall
  if (kind === 'fish') {
    back += rect(48, 50, 70, 56, '#2e3430', { sw: 1.3 }) + text(83, 61, 'TODAY', { size: 6, fill: P.white });
    (o.today || [['PORGY', '$6.99'], ['WHITING', '$3.99'], ['BLUEFISH', '$5.99'], ['SCALLOPS', '$22'], ['CLAMS DOZ', '$9']]).forEach(([a, b], i) => { back += text(52, 72 + i * 7.5, a, { size: 4.6, fill: P.white, anchor: 'start' }) + text(114, 72 + i * 7.5, b, { size: 4.6, fill: P.yellow, anchor: 'end' }); });
    // the lobster tank
    back += rect(318, 84, 78, 84, P.dark, { sw: 1.4 }) + rect(322, 90, 70, 74, '#7fb8c8', { sw: 1 });
    for (let i = 0; i < 6; i++) { const lx = 330 + r.range(0, 54), ly = 112 + r.range(0, 46); back += ellipse(lx, ly, 8, 3.4, '#3a5a4a', { sw: 0.8 }) + line(lx - 8, ly, lx - 14, ly - 4, { sw: 1.2 }) + line(lx - 8, ly, lx - 14, ly + 3, { sw: 1.2 }); }
    for (let i = 0; i < 5; i++) back += circle(330 + i * 14, 100 - (i % 2) * 4, 1.6, P.white, { sw: 0.5 });
    back += board(326, 70, 62, 12, 'LIVE LOBSTER', P.red, P.white, { size: 6 });
    // the cutting table and the hanging scale
    back += line(250, 42, 250, 70, { sw: 1 }) + circle(250, 80, 10, P.white, { sw: 1.4 }) + line(250, 80, 254, 74, { sw: 1 }) + path('M238 98q12 8 24 0', P.steel, { sw: 1.2 }) + line(250, 90, 238, 98, { sw: 0.8 }) + line(250, 90, 262, 98, { sw: 0.8 });
    back += rect(124, 112, 180, 10, P.wood, { sw: 1.2 }) + rect(128, 122, 172, 46, P.steel, { sw: 1.2 });
  } else if (kind === 'poultry') {
    // stacked crates of live birds along the back
    for (let j = 0; j < 3; j++) for (let i = 0; i < 6; i++) {
      const bx = 48 + i * 44, by = 56 + j * 36;
      back += rect(bx, by, 42, 34, P.wood, { sw: 1.2 });
      for (let k = 0; k < 2; k++) { const hx = bx + 12 + k * 18, col = r.pick([P.white, P.white, '#c8803a', P.dark]); back += ellipse(hx, by + 22, 8, 6, col, { sw: 0.8 }) + circle(hx + 5, by + 15, 3.4, col, { sw: 0.7 }) + path(`M${hx + 5} ${by + 11}l1 -3l1 3z`, P.red, { sw: 0 }) + path(`M${hx + 8} ${by + 15}l3 1l-3 1z`, P.mustard, { sw: 0 }); }
      for (let k = 0; k < 6; k++) back += line(bx + 3 + k * 7, by, bx + 3 + k * 7, by + 34, { sw: 0.8, stroke: P.woodDark });
    }
    back += rect(318, 60, 78, 50, P.white, { sw: 1.2 }) + text(357, 74, 'LIVE POULTRY', { size: 8, fill: P.red }) + text(357, 87, 'CHICKEN · DUCK', { size: 6 }) + text(357, 97, 'RABBIT · QUAIL', { size: 6 }) + text(357, 106, 'FRESH KILLED', { size: 5, fill: P.red });
    back += board(318, 116, 78, 30, 'WE KILL · YOU CHOOSE', P.yellow, INK, { size: 5.5 });
  } else {
    // the rail of hooks, a side of beef or lamb, sausages, the band saw
    back += hanging(r, 'sausage', 48, 210, 52);
    back += line(212, 52, 312, 52, { sw: 2.2 }) + path('M236 56l0 4q-14 20 -8 60q6 18 16 18q10 -4 12 -30q2 -30 -12 -48l0 -4z', '#c8605a', { sw: 1.3 }) + path('M232 80q8 -4 18 4M230 104q10 -2 20 6', 'none', { sw: 1, stroke: P.white }) + path('M286 56l0 4q-10 14 -6 44q4 12 10 12q8 -2 8 -22q0 -24 -12 -34z', '#d88a7a', { sw: 1.2 });
    back += rect(318, 50, 76, 60, P.white, { sw: 1.2 }) + text(356, 62, kind === 'halal' ? 'HALAL · ZABIHA' : 'PRIME MEATS', { size: 6, fill: trim });
    (kind === 'halal' ? [['GOAT', '$7.99'], ['LAMB CHOPS', '$12.99'], ['CHICKEN', '$2.49'], ['BEEF CUBES', '$8.99']] : [['VEAL CUTLET', '$16.99'], ['SAUSAGE', '$6.99'], ['BRACIOLE', '$12.99'], ['PORK CHOPS', '$5.99']]).forEach(([a, b], i) => { back += text(322, 74 + i * 9, a, { size: 4.8, anchor: 'start' }) + text(390, 74 + i * 9, b, { size: 4.8, fill: P.red, anchor: 'end' }); });
    back += rect(128, 122, 172, 46, P.steel, { sw: 1.2 }) + rect(134, 108, 40, 14, P.woodDark, { sw: 1.2 }) + shade(134, 108, 40, 14, 'hlines', 0.4) + rect(268, 92, 26, 30, P.steel, { sw: 1 }) + circle(281, 100, 5, P.white, { sw: 0.8 }) + line(281, 104, 281, 122, { sw: 1.4 });
    if (kind === 'halal' && o.flag) back += flag(o.flag, 326, 118, 30);
  }
  // the counter: an ice bed for fish, a meat case for the rest
  const X0 = 42, X1 = 316;
  if (kind === 'fish') {
    back += rect(X0, CT + 18, X1 - X0, 58, P.white, { sw: 1.6 }) + shade(X0, CT + 18, X1 - X0, 58, 'smalltile', 0.5) + rect(X0, CT + 18, X1 - X0, 6, trim, { sw: 1 });
    back += poly([[X0, CT + 18], [X1, CT + 18], [X1 - 6, CT - 14], [X0 + 6, CT - 14]], '#eef4f6', { sw: 1.4 }) + shade(X0 + 6, CT - 14, X1 - X0 - 12, 32, 'dots', 0.35);
    const cols = ['#8a9aa8', '#c8a8a0', '#a8b8c0', '#7a8a8a', '#d0a080', '#b0b8a0'];
    for (let i = 0; i < 9; i++) back += fish(r, X0 + 26 + i * 30, CT + 2 + (i % 2) * 6, r.range(26, 34), r.pick(cols), r.range(-18, 18));
    for (let i = 0; i < 3; i++) back += circle(X0 + 40 + i * 90, CT + 12, 3, P.yellow, { sw: 0.7 }) + board(X0 + 50 + i * 90, CT - 26, 26, 10, price(r, 3, 14), P.white, INK, { size: 5.5, sw: 0.8 }) + line(X0 + 63 + i * 90, CT - 16, X0 + 63 + i * 90, CT - 4, { sw: 0.8 });
    back += rect(X1 - 70, CT - 14, 40, 8, P.steel, { sw: 0.8 });
    for (let i = 0; i < 6; i++) back += path(`M${X1 - 66 + i * 6} ${CT - 10}q3 -4 5 0`, 'none', { sw: 2.4, stroke: '#e88a6a' });
  } else {
    back += rect(X0, CT + 34, X1 - X0, 42, o.caseFront || P.white, { sw: 1.6 }) + rect(X0, CT + 34, X1 - X0, 5, trim, { sw: 1 }) + rect(X0, CT + 70, X1 - X0, 6, P.dark, { sw: 1 });
    back += rect(X0 + 2, CT + 2, X1 - X0 - 4, 32, '#f3f0ee', { sw: 0 });
    for (let i = 0; i < 8; i++) {
      const tx = X0 + 6 + i * 33;
      back += rect(tx, CT + 26, 30, 8, P.white, { sw: 0.7 });
      const col = kind === 'poultry' ? r.pick(['#f3d6b8', '#e8c098', '#f6e2cc']) : r.pick(['#c8504a', '#b4423a', '#d8705a', '#e8a090', '#a03a32']);
      for (let k = 0; k < 2; k++) back += ellipse(tx + 8 + k * 14, CT + 24, 7, 3.4, col, { sw: 0.7 }) + (kind === 'poultry' ? '' : path(`M${tx + 4 + k * 14} ${CT + 24}q4 -2 8 0`, 'none', { sw: 0.6, stroke: P.white }));
      if (i % 2) back += board(tx + 4, CT + 6, 22, 8, price(r, 3, 15), P.white, INK, { size: 5, sw: 0.6 });
    }
    back += path(`M${X0} ${CT + 34}L${X0} ${CT + 4}Q${X0 + 4} ${CT - 2} ${X0 + 14} ${CT - 2}L${X1 - 14} ${CT - 2}Q${X1 - 4} ${CT - 2} ${X1} ${CT + 4}L${X1} ${CT + 34}`, '#d6ecef', { op: 0.25, sw: 1.4 }) + rect(X0 - 2, CT - 5, X1 - X0 + 4, 4, P.steel, { sw: 1 });
    back += rect(X0 + 10, CT - 16, 26, 11, P.white, { sw: 0.9 }) + rect(X0 + 14, CT - 14, 18, 5, '#9fd5b0', { sw: 0.4 }) + rect(X1 - 60, CT - 10, 40, 5, P.white, { sw: 0.7 }) + rect(X1 - 62, CT - 14, 44, 4, '#c8a8a0', { sw: 0.5, op: 0.6 });
  }
  // the right corner: an ice machine or a cooler of drinks, a bucket of sawdust or ice
  if (kind !== 'fish') back += rect(320, 150, 76, 76, P.steel, { sw: 1.4 }) + rect(324, 156, 68, 50, '#e6f2f2', { sw: 1 }) + board(326, 210, 64, 12, kind === 'poultry' ? 'EGGS · FRESH' : 'FREEZER', P.white, trim, { size: 5.5 });
  else back += rect(320, 168, 76, 58, P.white, { sw: 1.3 }) + board(326, 176, 64, 14, 'ICE · HIELO', P.blue, P.white, { size: 6 });
  return {
    back,
    slots: {
      left: { x: 112, y: 274, s: 1.9 }, center: { x: 198, y: 278, s: 1.95 }, right: { x: 288, y: 276, s: 1.92 },
      'back-left': { x: 70, y: 252, s: 1.46 }, 'back-center': { x: 180, y: 250, s: 1.44 }, 'back-right': { x: 336, y: 252, s: 1.48 },
      'behind-counter': { x: 196, y: 232, s: 1.5, cut: kind === 'fish' ? CT - 12 : CT - 2, face: 0 },
      'behind-counter-2': { x: 270, y: 232, s: 1.48, cut: kind === 'fish' ? CT - 10 : CT - 2, face: -1 },
      'at-block': { x: 136, y: 230, s: 1.46, cut: kind === 'fish' ? CT - 12 : CT - 2, face: 2 },
      'in-doorway': { x: 20, y: 234, s: 1.42 },
    },
    crowd: [{ x: 140, y: 246, s: 1.42 }, { x: 240, y: 247, s: 1.43 }, { x: 46, y: 252, s: 1.48 }, { x: 330, y: 254, s: 1.5 }, { x: 380, y: 266, s: 1.7 }, { x: 150, y: 268, s: 1.8 }, { x: 240, y: 270, s: 1.82 }, { x: 24, y: 290, s: 2 }, { x: 384, y: 294, s: 2 }],
  };
}

// ---- bases ---------------------------------------------------------------------
export const bases = {
  'bodega-counter': { label: 'Bodega: counter, plexiglass, grill and the cat', draw: bodega },
  'deli-appetizing-counter': { label: 'Deli or appetizing counter: glass case, slicer, take-a-number', draw: deli },
  'diner-interior': { label: 'Diner: booths by the window, counter with stools, pie case', draw: diner },
  'pizzeria-counter': { label: 'Pizzeria: slices under glass, ovens, standing ledge', draw: pizzeria },
  'takeout-counter': { label: 'Takeout counter: photo menu, warmer, waiting bench (turnstile window variant)', draw: takeout },
  'bakery-cafe': { label: 'Bakery or café: pastry case, espresso or tea, a table by the window', draw: bakery },
  'supermarket-interior': { label: 'Supermarket: an aisle in perspective (view: aisle) or a checkout lane (view: checkout)', draw: supermarket },
  'laundromat-interior': { label: 'Laundromat: washers, stacked dryers, folding table, chairs by the window', draw: laundromat },
  'barbershop-salon': { label: 'Barbershop, hair salon, nail salon or braiding shop (kind): chairs, mirrors, stations', draw: salon },
  'pharmacy-counter': { label: 'Pharmacy counter: pick-up and drop-off, waiting chairs (or a herbal pharmacy)', draw: pharmacy },
  'hardware-99-store': { label: 'Hardware or 99-cent store (kind): crowded shelves, hanging goods, register counter', draw: variety },
  'produce-stand': { label: 'Fruit and vegetable stand under an awning, on the sidewalk', draw: produceStand },
  'greenmarket-stall': { label: 'Greenmarket stall: a farm tent with crates on folding tables', draw: greenmarket },
  'fish-butcher-counter': { label: 'Fish market or butcher (kind: fish, butcher, halal, poultry): ice bed or meat case', draw: fishButcher },
  // @bases
};

// ---- named locations -------------------------------------------------------------
export const locations = [
  // bodegas
  { id: 'bodega-sunset-park-5th-ave', name: 'La Esquina Deli Grocery, Fifth Avenue', hood: 'Sunset Park', borough: 'Brooklyn', base: 'bodega-counter',
    opts: { sign: 'LA ESQUINA DELI GROCERY', palette: 'yellow', lang: 'es', flag: 'mexico', view: 'avenue' }, tags: ['food', 'shop', 'bodega'] },
  { id: 'bodega-bed-stuy-halsey', name: 'Halsey Star Deli, corner of Halsey and Lewis', hood: 'Bedford-Stuyvesant', borough: 'Brooklyn', base: 'bodega-counter',
    opts: { sign: 'HALSEY STAR DELI', palette: 'cream', lang: 'ar', flag: 'yemen', view: 'brownstone', catColor: P.dark }, tags: ['food', 'shop', 'bodega'] },
  { id: 'bodega-washington-heights', name: 'Quisqueya Grocery, St. Nicholas Avenue', hood: 'Washington Heights', borough: 'Manhattan', base: 'bodega-counter',
    opts: { sign: 'QUISQUEYA MINI MARKET', palette: 'blue', lang: 'es', flag: 'dr', view: 'avenue', catColor: P.gray }, tags: ['food', 'shop', 'bodega'] },
  { id: 'bodega-mott-haven', name: 'Boricua Deli, Willis Avenue', hood: 'Mott Haven', borough: 'Bronx', base: 'bodega-counter',
    opts: { sign: 'BORICUA DELI & GROCERY', palette: 'pink', lang: 'es', flag: 'pr', view: 'el', grill: true, catColor: P.white }, tags: ['food', 'shop', 'bodega'] },
  { id: 'bodega-jackson-heights', name: 'Bismillah Food Center, 73rd Street', hood: 'Jackson Heights', borough: 'Queens', base: 'bodega-counter',
    opts: { sign: 'BISMILLAH FOOD CENTER', palette: 'mint', lang: 'ar', flag: 'bangladesh', view: 'el', grill: false, catColor: P.wood }, tags: ['food', 'shop', 'bodega'] },
  { id: 'bodega-st-george', name: 'Bay Street Deli, by the ferry', hood: 'St. George', borough: 'Staten Island', base: 'bodega-counter',
    opts: { sign: 'BAY STREET DELI', palette: 'cream', lang: 'en', view: 'water', plexi: false, catColor: P.dark }, tags: ['food', 'shop', 'bodega'] },
  // delis and appetizing counters
  { id: 'appetizing-lower-east-side', name: 'Feld & Daughters Appetizing, East Houston Street', hood: 'Lower East Side', borough: 'Manhattan', base: 'deli-appetizing-counter',
    opts: { kind: 'appetizing', view: 'chinatown' }, tags: ['food', 'shop', 'deli'] },
  { id: 'deli-forest-hills-kosher', name: 'Ben-Zion\'s Kosher Deli, Queens Boulevard', hood: 'Forest Hills', borough: 'Queens', base: 'deli-appetizing-counter',
    opts: { kind: 'jewish', sign: 'BEN-ZION\'S KOSHER DELI', view: 'avenue', floor: 'wood' }, tags: ['food', 'shop', 'deli'] },
  { id: 'gastronom-brighton-beach', name: 'Gastronom Odessa, Brighton Beach Avenue', hood: 'Brighton Beach', borough: 'Brooklyn', base: 'deli-appetizing-counter',
    opts: { kind: 'russian', view: 'el' }, tags: ['food', 'shop', 'deli'] },
  { id: 'pork-store-carroll-gardens', name: 'Santangelo Pork Store, Court Street', hood: 'Carroll Gardens', borough: 'Brooklyn', base: 'deli-appetizing-counter',
    opts: { kind: 'italian', view: 'brownstone', floor: 'wood' }, tags: ['food', 'shop', 'deli'] },
  { id: 'delikatesy-greenpoint', name: 'Pod Lipą Delikatesy, Manhattan Avenue', hood: 'Greenpoint', borough: 'Brooklyn', base: 'deli-appetizing-counter',
    opts: { kind: 'polish', view: 'avenue' }, tags: ['food', 'shop', 'deli'] },
  { id: 'italian-deli-tottenville', name: 'Amboy Road Italian Deli', hood: 'Tottenville', borough: 'Staten Island', base: 'deli-appetizing-counter',
    opts: { kind: 'italian', sign: 'AMBOY ROAD SALUMERIA', trim: 'red', view: 'park' }, tags: ['food', 'shop', 'deli'] },
  // diners
  { id: 'diner-midwood-24-hour', name: 'Kings Highway Diner, open 24 hours', hood: 'Midwood', borough: 'Brooklyn', base: 'diner-interior',
    opts: { sign: 'KINGS HIGHWAY DINER', palette: 'red', neon: 'OPEN 24 HOURS', view: 'el' }, tags: ['food', 'diner', 'late-night'] },
  { id: 'diner-astoria-ditmars', name: 'Olympia Diner, Ditmars Boulevard', hood: 'Astoria', borough: 'Queens', base: 'diner-interior',
    opts: { sign: 'OLYMPIA DINER', palette: 'blue', greekKey: true, neon: 'BREAKFAST ALL DAY', view: 'el', specialsTitle: 'TODAY', specials: [['SPANAKOPITA', '$13.95'], ['GYRO PLATTER', '$16.95'], ['MOUSSAKA', '$18.95'], ['GREEK SALAD', '$12.95'], ['RICE PUDDING', '$5.50']] }, tags: ['food', 'diner'] },
  { id: 'coffee-shop-hells-kitchen', name: 'Ninth Avenue Coffee Shop', hood: 'Hell\'s Kitchen', borough: 'Manhattan', base: 'diner-interior',
    opts: { sign: 'NINTH AVE COFFEE SHOP', palette: 'teal', neon: 'COFFEE SHOP', view: 'avenue', booths: false, specials: [['TUNA MELT', '$13.50'], ['GRILLED CHEESE', '$9.75'], ['BLT', '$11.25'], ['CHOCOLATE EGG CREAM', '$4.50'], ['BLACK & WHITE', '$3.25']] }, tags: ['food', 'diner'] },
  { id: 'diner-pelham-bay', name: 'Crosstown Diner, Westchester Avenue', hood: 'Pelham Bay', borough: 'Bronx', base: 'diner-interior',
    opts: { sign: 'CROSSTOWN DINER', palette: 'green', neon: 'COCKTAILS', view: 'el' }, tags: ['food', 'diner'] },
  { id: 'diner-great-kills', name: 'Hylan Boulevard Diner', hood: 'Great Kills', borough: 'Staten Island', base: 'diner-interior',
    opts: { sign: 'HYLAN BLVD DINER', palette: 'brown', neon: 'EARLY BIRD 3–6', view: 'park', pie: true, specials: [['CHICKEN FRANÇAISE', '$19.95'], ['EARLY BIRD', '$15.95'], ['BAKED ZITI', '$15.50'], ['CHEESECAKE', '$7.25'], ['RICE PUDDING', '$5.50']] }, tags: ['food', 'diner'] },
  // pizzerias
  { id: 'pizzeria-bensonhurst-86th', name: 'Tre Fratelli Pizzeria, 86th Street', hood: 'Bensonhurst', borough: 'Brooklyn', base: 'pizzeria-counter',
    opts: { sign: 'TRE FRATELLI PIZZERIA', palette: 'green', view: 'el' }, tags: ['food', 'pizza'] },
  { id: 'dollar-slice-herald-square', name: 'Fresh Hot Slice, off Herald Square', hood: 'Midtown', borough: 'Manhattan', base: 'pizzeria-counter',
    opts: { sign: 'FRESH HOT SLICE · 24 HRS', palette: 'yellow', slicePrice: '$1.50', dollar: true, photos: false, view: 'towers' }, tags: ['food', 'pizza', 'late-night'] },
  { id: 'coal-oven-east-harlem', name: 'Rocco\'s Coal Oven Pizza, First Avenue', hood: 'East Harlem', borough: 'Manhattan', base: 'pizzeria-counter',
    opts: { sign: 'ROCCO\'S COAL OVEN PIZZA', palette: 'black', oven: 'coal', slicePrice: '$4.00', view: 'towers' }, tags: ['food', 'pizza'] },
  { id: 'pizzeria-morris-park', name: 'Williamsbridge Road Pizza', hood: 'Morris Park', borough: 'Bronx', base: 'pizzeria-counter',
    opts: { sign: 'WILLIAMSBRIDGE PIZZA', palette: 'red', view: 'avenue' }, tags: ['food', 'pizza'] },
  { id: 'pizzeria-west-brighton', name: 'Victory Boulevard Pizza', hood: 'West Brighton', borough: 'Staten Island', base: 'pizzeria-counter',
    opts: { sign: 'VICTORY PIZZA & PASTA', palette: 'cream', oven: 'deck', slicePrice: '$3.75', view: 'park' }, tags: ['food', 'pizza'] },
  { id: 'pizzeria-ridgewood', name: 'Fresh Pond Road Pizza', hood: 'Ridgewood', borough: 'Queens', base: 'pizzeria-counter',
    opts: { sign: 'FRESH POND PIZZERIA', palette: 'red', oven: 'deck', photos: false, view: 'el' }, tags: ['food', 'pizza'] },
  // takeout counters
  { id: 'chinese-takeout-brownsville', name: 'New Lucky Star Kitchen, Rockaway Avenue', hood: 'Brownsville', borough: 'Brooklyn', base: 'takeout-counter',
    opts: { cuisine: 'chinese', turnstile: true, view: 'towers' }, tags: ['food', 'takeout', 'late-night'] },
  { id: 'roti-shop-flatbush', name: 'Island Pot Roti & Doubles, Nostrand Avenue', hood: 'Flatbush', borough: 'Brooklyn', base: 'takeout-counter',
    opts: { cuisine: 'caribbean', flag: 'trinidad', view: 'avenue' }, tags: ['food', 'takeout'] },
  { id: 'jerk-center-wakefield', name: 'Yard Taste Jerk Center, White Plains Road', hood: 'Wakefield', borough: 'Bronx', base: 'takeout-counter',
    opts: { cuisine: 'jerk', flag: 'jamaica', view: 'el', turnstile: true }, tags: ['food', 'takeout'] },
  { id: 'halal-grill-coney-island-ave', name: 'Lahore Grill, Coney Island Avenue', hood: 'Midwood', borough: 'Brooklyn', base: 'takeout-counter',
    opts: { cuisine: 'halal', view: 'avenue', bench: P.green }, tags: ['food', 'takeout'] },
  { id: 'dominican-lunch-inwood', name: 'El Sabor Restaurant, Dyckman Street', hood: 'Inwood', borough: 'Manhattan', base: 'takeout-counter',
    opts: { cuisine: 'dominican', flag: 'dr', view: 'park' }, tags: ['food', 'takeout'] },
  { id: 'chicken-fish-concourse', name: 'Sunrise Chicken & Fish, Grand Concourse', hood: 'Concourse', borough: 'Bronx', base: 'takeout-counter',
    opts: { cuisine: 'chicken', turnstile: true, view: 'avenue', counter: P.red }, tags: ['food', 'takeout', 'late-night'] },
  { id: 'taqueria-port-richmond', name: 'Taquería Puebla, Port Richmond Avenue', hood: 'Port Richmond', borough: 'Staten Island', base: 'takeout-counter',
    opts: { cuisine: 'mexican', flag: 'mexico', view: 'avenue', bench: P.orange }, tags: ['food', 'takeout'] },
  // bakeries and cafés
  { id: 'panaderia-sunset-park', name: 'Panadería Santa Rosa, Fifth Avenue', hood: 'Sunset Park', borough: 'Brooklyn', base: 'bakery-cafe',
    opts: { kind: 'panaderia', flag: 'mexico', view: 'avenue', chairs: P.red }, tags: ['food', 'bakery'] },
  { id: 'chinese-bakery-flushing', name: 'Fragrant Harbor Bakery, Main Street', hood: 'Flushing', borough: 'Queens', base: 'bakery-cafe',
    opts: { kind: 'chinese', view: 'chinatown', chairs: P.steel }, tags: ['food', 'bakery'] },
  { id: 'lebanese-bakery-bay-ridge', name: 'Cedar Oven Bakery, Fifth Avenue', hood: 'Bay Ridge', borough: 'Brooklyn', base: 'bakery-cafe',
    opts: { kind: 'lebanese', flag: 'lebanon', view: 'avenue', chairs: P.green }, tags: ['food', 'bakery'] },
  { id: 'pasticceria-arthur-avenue', name: 'Pasticceria Del Vecchio, Arthur Avenue', hood: 'Belmont', borough: 'Bronx', base: 'bakery-cafe',
    opts: { kind: 'italian', view: 'avenue', chairs: P.woodDark, tableTop: '#e8e0d0' }, tags: ['food', 'bakery', 'cafe'] },
  { id: 'kosher-bakery-borough-park', name: 'Gottlieb\'s Bake Shop, Thirteenth Avenue', hood: 'Borough Park', borough: 'Brooklyn', base: 'bakery-cafe',
    opts: { kind: 'kosher', view: 'avenue', chairs: P.navy }, tags: ['food', 'bakery'] },
  { id: 'cafe-fort-greene', name: 'Small Hours Café, DeKalb Avenue', hood: 'Fort Greene', borough: 'Brooklyn', base: 'bakery-cafe',
    opts: { kind: 'cafe', view: 'brownstone', chairs: P.dark, tableTop: P.woodDark }, tags: ['food', 'cafe'] },
  { id: 'cafe-stapleton', name: 'Bay Street Coffee Bar', hood: 'Stapleton', borough: 'Staten Island', base: 'bakery-cafe',
    opts: { kind: 'cafe', sign: 'BAY STREET COFFEE BAR', wall: '#efe0c8', trim: P.teal, view: 'water', chairs: P.teal }, tags: ['food', 'cafe'] },
  { id: 'cafe-harlem-lenox', name: 'Lenox Avenue Coffee & Cake', hood: 'Harlem', borough: 'Manhattan', base: 'bakery-cafe',
    opts: { kind: 'cafe', sign: 'LENOX COFFEE & CAKE', wall: '#f0dcc0', trim: P.plum, view: 'brownstone', chairs: P.plum }, tags: ['food', 'cafe'] },
  // supermarkets
  { id: 'supermarket-crown-heights-aisle', name: 'Fresh Farm Market, Nostrand Avenue: aisle 7', hood: 'Crown Heights', borough: 'Brooklyn', base: 'supermarket-interior',
    opts: { view: 'aisle', sign: 'FRESH FARM MARKET', palette: 'green', aisle: ['RICE', 'BEANS', 'CARIBBEAN'], aisleNo: 7, outside: 'brownstone' }, tags: ['shop', 'supermarket'] },
  { id: 'supermarket-flushing-checkout', name: 'Golden Mountain Supermarket, Roosevelt Avenue: the checkout', hood: 'Flushing', borough: 'Queens', base: 'supermarket-interior',
    opts: { view: 'checkout', sign: 'GOLDEN MOUNTAIN SUPERMARKET 金山超市', palette: 'red', lane: 6, outside: 'chinatown' }, tags: ['shop', 'supermarket'] },
  { id: 'supermarket-fordham-checkout', name: 'Fordham Value Foods: express lane', hood: 'Fordham', borough: 'Bronx', base: 'supermarket-interior',
    opts: { view: 'checkout', sign: 'FORDHAM VALUE FOODS', palette: 'orange', lane: 2, express: true, outside: 'el' }, tags: ['shop', 'supermarket'] },
  { id: 'supermarket-upper-west-side-aisle', name: 'Broadway Gourmet Market: the coffee aisle', hood: 'Upper West Side', borough: 'Manhattan', base: 'supermarket-interior',
    opts: { view: 'aisle', sign: 'BROADWAY GOURMET', palette: 'blue', aisle: ['COFFEE', 'TEA', 'CEREAL'], aisleNo: 4, outside: 'towers', goodsCols: [P.dark, P.red, P.cream, P.wood, P.navy, P.white, P.mustard] }, tags: ['shop', 'supermarket'] },
  { id: 'supermarket-new-dorp-checkout', name: 'Hylan Supermarket, New Dorp Lane', hood: 'New Dorp', borough: 'Staten Island', base: 'supermarket-interior',
    opts: { view: 'checkout', sign: 'NEW DORP SUPERMARKET', palette: 'teal', lane: 9, outside: 'park' }, tags: ['shop', 'supermarket'] },
  { id: 'supermarket-jamaica-aisle', name: 'Jamaica Avenue Food Center: international aisle', hood: 'Jamaica', borough: 'Queens', base: 'supermarket-interior',
    opts: { view: 'aisle', sign: 'JAMAICA AVE FOOD CENTER', palette: 'red', aisle: ['HISPANIC', 'ASIAN', 'HALAL'], aisleNo: 11, outside: 'el' }, tags: ['shop', 'supermarket'] },
  // laundromats
  { id: 'laundromat-washington-heights', name: 'Lavandería La Familia, Amsterdam Avenue', hood: 'Washington Heights', borough: 'Manhattan', base: 'laundromat-interior',
    opts: { sign: 'LAVANDERÍA LA FAMILIA', lang: 'es', wall: '#f1e6c8', chairColor: P.blue, view: 'avenue', price: '$1.25' }, tags: ['laundromat', 'shop'] },
  { id: 'laundromat-sunset-park-8th-ave', name: 'Lucky 88 Laundromat, Eighth Avenue', hood: 'Sunset Park', borough: 'Brooklyn', base: 'laundromat-interior',
    opts: { sign: 'LUCKY 88 LAUNDROMAT', lang: 'zh', wall: '#e4e0ec', chairColor: P.red, view: 'chinatown', lettering: P.red, price: '$1.40' }, tags: ['laundromat', 'shop'] },
  { id: 'laundromat-brighton-beach', name: 'Ocean Wash, Brighton Beach Avenue', hood: 'Brighton Beach', borough: 'Brooklyn', base: 'laundromat-interior',
    opts: { sign: 'OCEAN WASH', lang: 'ru', wall: '#dfe8f0', chairColor: P.teal, view: 'el', machines: '#eef2f2', lettering: P.blue, price: '$1.75' }, tags: ['laundromat', 'shop'] },
  { id: 'laundromat-soundview', name: 'Soundview Super Wash, Westchester Avenue', hood: 'Soundview', borough: 'Bronx', base: 'laundromat-interior',
    opts: { sign: 'SUPER WASH', lang: 'es', wall: '#f3e7c0', chairColor: P.orange, view: 'el', floor: 'checker', hours: 'OPEN 24 HRS' }, tags: ['laundromat', 'shop', 'late-night'] },
  { id: 'laundromat-bushwick', name: 'Spin City Laundromat, Knickerbocker Avenue', hood: 'Bushwick', borough: 'Brooklyn', base: 'laundromat-interior',
    opts: { sign: 'SPIN CITY', lang: 'en', wall: '#e8d4dc', chairColor: P.yellow, view: 'avenue', machines: '#f6f1e0', lettering: P.plum, price: '$1.60' }, tags: ['laundromat', 'shop'] },
  { id: 'laundromat-tompkinsville', name: 'Victory Boulevard Laundromat', hood: 'Tompkinsville', borough: 'Staten Island', base: 'laundromat-interior',
    opts: { sign: 'VICTORY LAUNDROMAT', lang: 'en', wall: '#e0e8dc', chairColor: P.green, view: 'brownstone', table: '#d8e0e6' }, tags: ['laundromat', 'shop'] },
  // barbers and salons
  { id: 'barbershop-harlem', name: 'Fresh Cuts Barbershop, Frederick Douglass Boulevard', hood: 'Harlem', borough: 'Manhattan', base: 'barbershop-salon',
    opts: { kind: 'barber', view: 'brownstone' }, tags: ['shop', 'barber'] },
  { id: 'barbershop-east-new-york', name: 'Kingz Barber Lounge, Pitkin Avenue', hood: 'East New York', borough: 'Brooklyn', base: 'barbershop-salon',
    opts: { kind: 'barber', sign: 'KINGZ BARBER LOUNGE', chairColor: P.dark, trim: P.dark, wall: '#dfe4ea', view: 'el' }, tags: ['shop', 'barber'] },
  { id: 'salon-dominicano-corona', name: 'Salón Belleza Dominicana, Roosevelt Avenue', hood: 'Corona', borough: 'Queens', base: 'barbershop-salon',
    opts: { kind: 'salon', flag: 'dr', view: 'el' }, tags: ['shop', 'salon'] },
  { id: 'nail-salon-bayside', name: 'Pretty Nails Spa, Bell Boulevard', hood: 'Bayside', borough: 'Queens', base: 'barbershop-salon',
    opts: { kind: 'nails', view: 'avenue' }, tags: ['shop', 'salon'] },
  { id: 'nail-salon-new-springville', name: 'Richmond Avenue Nails', hood: 'New Springville', borough: 'Staten Island', base: 'barbershop-salon',
    opts: { kind: 'nails', sign: 'RICHMOND AVE NAILS & SPA', trim: P.teal, wall: '#e2eeec', chairColor: P.teal, view: 'park' }, tags: ['shop', 'salon'] },
  { id: 'braiding-bedford-park', name: 'Aminata African Hair Braiding, Webster Avenue', hood: 'Bedford Park', borough: 'Bronx', base: 'barbershop-salon',
    opts: { kind: 'braids', view: 'avenue' }, tags: ['shop', 'salon'] },
  // pharmacies
  { id: 'pharmacy-kingsbridge', name: 'Kingsbridge Pharmacy, West 231st Street', hood: 'Kingsbridge', borough: 'Bronx', base: 'pharmacy-counter',
    opts: { sign: 'KINGSBRIDGE PHARMACY', view: 'el', poster: 'FLU SHOTS · WALK-INS' }, tags: ['shop', 'pharmacy', 'health'] },
  { id: 'pharmacy-flatbush-church-ave', name: 'Church Avenue Chemists', hood: 'Flatbush', borough: 'Brooklyn', base: 'pharmacy-counter',
    opts: { sign: 'CHURCH AVE CHEMISTS', trim: P.green, wall: '#eef0e2', view: 'avenue', poster: 'WE SPEAK KREYÒL' }, tags: ['shop', 'pharmacy', 'health'] },
  { id: 'herbal-pharmacy-chinatown', name: 'Wing On Herbs, Mott Street', hood: 'Chinatown', borough: 'Manhattan', base: 'pharmacy-counter',
    opts: { kind: 'herbal', view: 'chinatown' }, tags: ['shop', 'pharmacy', 'health'] },
  { id: 'herbal-pharmacy-flushing', name: 'Golden Root Ginseng & Herbs, Prince Street', hood: 'Flushing', borough: 'Queens', base: 'pharmacy-counter',
    opts: { kind: 'herbal', sign: 'GOLDEN ROOT GINSENG 金根參茸', trim: P.green, view: 'chinatown' }, tags: ['shop', 'pharmacy', 'health'] },
  { id: 'pharmacy-great-kills', name: 'Amboy Road Pharmacy & Surgical', hood: 'Great Kills', borough: 'Staten Island', base: 'pharmacy-counter',
    opts: { sign: 'AMBOY PHARMACY & SURGICAL', trim: P.teal, wall: '#e8eef2', view: 'park', poster: 'NOTARY · FREE DELIVERY' }, tags: ['shop', 'pharmacy', 'health'] },
  // hardware and 99-cent stores
  { id: '99-cent-bushwick-broadway', name: '99¢ Dream & More, Broadway under the J', hood: 'Bushwick', borough: 'Brooklyn', base: 'hardware-99-store',
    opts: { kind: '99', sign: '99¢ DREAM & MORE', view: 'el' }, tags: ['shop', 'discount'] },
  { id: '99-cent-jackson-heights', name: 'Paradise 99 Cents, 37th Avenue', hood: 'Jackson Heights', borough: 'Queens', base: 'hardware-99-store',
    opts: { kind: '99', sign: 'PARADISE 99 CENTS & UP', trim: P.green, view: 'avenue' }, tags: ['shop', 'discount'] },
  { id: 'hardware-tremont', name: 'Tremont Hardware & Paint, East Tremont Avenue', hood: 'Tremont', borough: 'Bronx', base: 'hardware-99-store',
    opts: { kind: 'hardware', view: 'avenue' }, tags: ['shop', 'hardware'] },
  { id: 'hardware-ridgewood', name: 'Myrtle Avenue Hardware', hood: 'Ridgewood', borough: 'Queens', base: 'hardware-99-store',
    opts: { kind: 'hardware', sign: 'MYRTLE AVE HARDWARE', trim: P.navy, view: 'el' }, tags: ['shop', 'hardware'] },
  { id: 'hardware-port-richmond', name: 'Port Richmond Hardware & Locksmith', hood: 'Port Richmond', borough: 'Staten Island', base: 'hardware-99-store',
    opts: { kind: 'hardware', sign: 'PORT RICHMOND HARDWARE', trim: P.green, view: 'park' }, tags: ['shop', 'hardware'] },
  { id: 'discount-washington-heights', name: '181st Street Discount', hood: 'Washington Heights', borough: 'Manhattan', base: 'hardware-99-store',
    opts: { kind: '99', sign: '181 DISCOUNT · TODO A 99¢', trim: P.red, view: 'avenue' }, tags: ['shop', 'discount'] },
  // produce stands and greenmarkets
  { id: 'fruit-stand-corona', name: 'Golden Farm Fruit & Vegetable, Roosevelt Avenue', hood: 'Corona', borough: 'Queens', base: 'produce-stand',
    opts: { sign: 'GOLDEN FARM FRUIT & VEGETABLE', awning: 'green', el: true, crate: 'MANGOS' }, tags: ['food', 'produce', 'outdoor'] },
  { id: 'fruit-stand-east-harlem', name: 'El Barrio Frutas y Vegetales, East 116th Street', hood: 'East Harlem', borough: 'Manhattan', base: 'produce-stand',
    opts: { sign: 'EL BARRIO FRUTAS Y VEGETALES', awning: 'red', crate: 'PLÁTANOS', brick: mix(P.brick, P.dark, 0.25) }, tags: ['food', 'produce', 'outdoor'] },
  { id: 'produce-sunset-park-8th-ave', name: 'Eighth Avenue Produce, under the awning', hood: 'Sunset Park', borough: 'Brooklyn', base: 'produce-stand',
    opts: { sign: '新鮮蔬果 FRESH PRODUCE 8 AVE', awning: 'yellow', greens: true, crate: 'BOK CHOY', brick: mix(P.sand, P.brick, 0.4) }, tags: ['food', 'produce', 'outdoor'] },
  { id: 'fruit-stand-fordham-road', name: 'Fordham Road Fruit & Flowers', hood: 'Fordham', borough: 'Bronx', base: 'produce-stand',
    opts: { sign: 'FORDHAM FRUIT & FLOWERS 24 HRS', awning: 'navy', flowers: true, crate: 'AVOCADO', brick: P.rust }, tags: ['food', 'produce', 'outdoor', 'late-night'] },
  { id: 'greenmarket-union-square', name: 'Union Square Greenmarket: an orchard stall', hood: 'Union Square', borough: 'Manhattan', base: 'greenmarket-stall',
    opts: { sign: 'HILLTOP ORCHARDS', season: 'fall', snap: true }, tags: ['food', 'produce', 'outdoor', 'market'] },
  { id: 'greenmarket-grand-army-plaza', name: 'Grand Army Plaza Greenmarket: a vegetable stall', hood: 'Prospect Heights', borough: 'Brooklyn', base: 'greenmarket-stall',
    opts: { sign: 'TWO RIVERS FARM', landmark: 'arch', tent: '#e8f0e0', cloth: P.navy, goods: [[P.green, 3.4], [P.red, 4], [P.orange, 3.2], [P.plum, 3.6], [P.white, 3], [P.yellow, 4.4]], prices: [['KALE', '$3'], ['BEETS', '$4'], ['CARROTS', '$3'], ['EGGS DOZ', '$7']], ink: P.navy }, tags: ['food', 'produce', 'outdoor', 'market'] },
  { id: 'greenmarket-jackson-heights', name: 'Jackson Heights Greenmarket, 34th Avenue', hood: 'Jackson Heights', borough: 'Queens', base: 'greenmarket-stall',
    opts: { sign: 'LA FINQUITA FARM', tent: P.sky, ink: P.red, cloth: P.red, skyline: false, prices: [['TOMATILLOS', '$3 LB'], ['CHILES', '$4'], ['CILANTRO', '$2'], ['CORN 4', '$3']] }, tags: ['food', 'produce', 'outdoor', 'market'] },
  { id: 'greenmarket-st-george', name: 'St. George Greenmarket, by the ferry', hood: 'St. George', borough: 'Staten Island', base: 'greenmarket-stall',
    opts: { sign: 'NORTH SHORE BAKE & FARM', landmark: 'ferry', tent: '#f3e7c8', ink: P.rust, cloth: P.mustard, prices: [['SOURDOUGH', '$8'], ['PEACHES', '$4 LB'], ['HONEY', '$12'], ['JAM', '$9']] }, tags: ['food', 'produce', 'outdoor', 'market'] },
  { id: 'greenmarket-poe-park', name: 'Poe Park Greenmarket', hood: 'Fordham', borough: 'Bronx', base: 'greenmarket-stall',
    opts: { sign: 'SUNNY ACRES FARM', tent: P.white, ink: P.orange, cloth: P.green, season: 'summer' }, tags: ['food', 'produce', 'outdoor', 'market'] },
  // fish markets and butchers
  { id: 'butcher-arthur-avenue', name: 'Cappuccio Meat Market, Arthur Avenue', hood: 'Belmont', borough: 'Bronx', base: 'fish-butcher-counter',
    opts: { kind: 'butcher', view: 'avenue' }, tags: ['food', 'shop', 'butcher'] },
  { id: 'fish-market-sheepshead-bay', name: 'Emmons Avenue Fish Market', hood: 'Sheepshead Bay', borough: 'Brooklyn', base: 'fish-butcher-counter',
    opts: { kind: 'fish', view: 'water' }, tags: ['food', 'shop', 'fish'] },
  { id: 'fish-market-chinatown', name: 'New Canal Seafood, Mulberry Street', hood: 'Chinatown', borough: 'Manhattan', base: 'fish-butcher-counter',
    opts: { kind: 'fish', sign: '新運河海鮮 NEW CANAL SEAFOOD', trim: P.red, view: 'chinatown', today: [['TILAPIA LIVE', '$4.99'], ['BUFFALO FISH', '$2.99'], ['CRAB', '$5.99'], ['SHRIMP', '$8.99'], ['CONCH', '$9.99']] }, tags: ['food', 'shop', 'fish'] },
  { id: 'live-poultry-jamaica', name: 'Jamaica Live Poultry, Liberty Avenue', hood: 'South Jamaica', borough: 'Queens', base: 'fish-butcher-counter',
    opts: { kind: 'poultry', view: 'el' }, tags: ['food', 'shop', 'butcher'] },
  { id: 'halal-meat-kensington', name: 'Al-Aqsa Halal Meat, Church Avenue', hood: 'Kensington', borough: 'Brooklyn', base: 'fish-butcher-counter',
    opts: { kind: 'halal', flag: 'bangladesh', view: 'avenue' }, tags: ['food', 'shop', 'butcher'] },
  { id: 'fish-market-great-kills', name: 'Great Kills Harbor Seafood, Hylan Boulevard', hood: 'Great Kills', borough: 'Staten Island', base: 'fish-butcher-counter',
    opts: { kind: 'fish', sign: 'GREAT KILLS HARBOR SEAFOOD', trim: P.teal, view: 'water', today: [['FLUKE', '$14.99'], ['STRIPED BASS', '$16.99'], ['CLAMS DOZ', '$10'], ['SOFT SHELL', '$7 EA'], ['LOBSTER LB', '$15.99']] }, tags: ['food', 'shop', 'fish'] },
  // @locs
];
