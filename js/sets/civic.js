// sets/civic.js — civic, public-service and faith places: libraries, museums, houses of worship,
// courts, service offices, clinics, post offices, community rooms and the steps of city and borough halls.
// Contract: dev/STUDIO.md §5; conventions: js/sets/reference.js. Ideas borrowed (copied, not imported)
// from js/scenes/places.js and js/scenes/work.js.
//
// Interiors are lit the same all day (c.noTint) and show the hour through windows or on a wall clock.
// Faith spaces are drawn plainly: furniture, light, cloth, books and offerings; no holy figures anywhere
// (icon screens and shrines are plain gilded panels, closed doors or empty pedestals).
// Seats seen from behind (pews, benches, chairs) use `cut` at the backrest top so the backrest stays in
// front of whoever sits there; far rows are filled by ambient congregants drawn into `back` by crowd.
// Every base honours `ambient: false` (no painted background people).
import { INK, P, rect, circle, ellipse, path, poly, line, text, capsule, shade, mix, sky, precip, pool, scaled } from '../ink.js';
import { prop, PROPS } from '../props.js';
import { person } from '../figure.js';

// ---- shared helpers ------------------------------------------------------------
const fit = (str, w, max) => Math.max(4, Math.min(max, w / (String(str).length * 0.54 + 0.6)));
function board(x, y, w, h, str, fill = P.white, ink = INK, o = {}) {
  const size = fit(str, w - 4, o.size || h * 0.72);
  return rect(x, y, w, h, fill, { rx: o.rx ?? 1.5, sw: o.sw ?? 1.2 }) + text(x + w / 2, y + h / 2 + size * 0.34, str, { size, fill: ink, ls: o.ls, weight: o.weight, font: o.font });
}
const has = name => !!PROPS[name];
const pr = (name, x, y, s, alt = '') => (has(name) ? prop(name, x, y, s) : alt);
const amb = c => c.o.ambient !== false;
const crowdOf = c => Math.max(0, Math.min(3, +c.o.crowd || 0));
const pick = (v, map, def) => map[v] || map[def];
const tube = (x, y, w) => rect(x, y, w, 6, '#fffbe6', { rx: 3 });
const HOUR = { late: 3, dawn: 6.2, morning: 9.3, midday: 12.4, afternoon: 15.8, dusk: 18.6, night: 21.3 };
const scribble = (r, x, y, w, rows, gap = 4, col = INK) => Array.from({ length: rows }, (_, i) => line(x, y + i * gap, x + w * r.range(0.5, 1), y + i * gap, { sw: 0.6, stroke: col, op: 0.55 })).join('');

// a wall clock showing the hour of the panel
function clock(c, x, y, rr, face = P.white) {
  const h = HOUR[c.t] ?? 12, a = ((h % 12) / 12) * Math.PI * 2, m = ((h % 1) * Math.PI * 2);
  return circle(x, y, rr, face, { sw: 1.4 }) + circle(x, y, rr - 2, 'none', { sw: 0.6, op: 0.5 })
    + line(x, y, x + Math.sin(a) * rr * 0.5, y - Math.cos(a) * rr * 0.5, { sw: 1.4 }) + line(x, y, x + Math.sin(m) * rr * 0.78, y - Math.cos(m) * rr * 0.78, { sw: 1 }) + circle(x, y, 1, INK, { sw: 0 });
}

// the room shell: ceiling band, wall, floor with a pattern, the floor line
function room(c, { wall = P.cream, floor = '#d8d2c2', fpat = 'tile', FY = 210, ceil = 'drop', wpat = null, wop = 0.35, ceilCol = P.white } = {}) {
  let s = rect(0, 0, 400, FY, wall, { sw: 0 });
  if (wpat) s += shade(0, 0, 400, FY, wpat, wop);
  s += rect(0, FY, 400, 300 - FY, floor, { sw: 0 }) + (fpat ? shade(0, FY, 400, 300 - FY, fpat, 0.42) : '') + line(0, FY, 400, FY, { sw: 1.4 });
  if (ceil === 'drop') {
    s += rect(0, 0, 400, 22, ceilCol, { sw: 0 }) + shade(0, 0, 400, 22, 'tile', 0.3) + line(0, 22, 400, 22, { sw: 1.2 });
    for (const x of [30, 160, 290]) s += tube(x, 8, 84);
  }
  return s;
}

// The street through a window: sky, buildings across, the sidewalk, a lamp after dark, weather.
// kind: avenue brownstone el water park towers plaza
function view(c, x, y, w, h, kind = 'avenue') {
  const r = c.r;
  let s = sky(c, x, y, w, h, { skyline: kind === 'water' || kind === 'park' });
  const gy = y + h * 0.86;
  if (kind === 'water') {
    s += rect(x, y + h * 0.58, w, h * 0.28, c.dark ? '#24304a' : mix(P.sea, P.blue, 0.3), { sw: 0 });
    for (let i = 0; i < 4; i++) { const lx = x + r.range(0, w); s += line(lx, y + h * r.range(0.62, 0.8), lx + r.range(6, 16), y + h * r.range(0.62, 0.8), { sw: 0.8, stroke: P.white, op: 0.6 }); }
    // the orange ferry, small, on the water
    if (r.chance(0.6)) { const fx = x + r.range(4, w - 34); s += rect(fx, y + h * 0.6, 30, 6, P.orange, { sw: 0.8 }) + rect(fx + 6, y + h * 0.56, 18, 4, P.white, { sw: 0.6 }); }
    s += rect(x, y + h * 0.82, w, 3, P.steel, { sw: 0.8 });
  } else if (kind === 'park') {
    s += rect(x, y + h * 0.7, w, h * 0.16, mix(P.green, c.T.sky[1], c.dark ? 0.1 : 0.3), { sw: 0 });
    for (let tx = x - 6; tx < x + w + 6; tx += r.range(18, 30)) s += rect(tx - 1.5, y + h * 0.5, 3, h * 0.3, P.woodDark, { sw: 0 }) + circle(tx, y + h * 0.48, r.range(9, 14), mix(c.wx === 'snow' ? '#e8ecec' : P.green, P.dark, c.dark ? 0.5 : r.range(0, 0.25)), { sw: 1 });
  } else {
    const fac = { avenue: mix(P.brick, P.sand, 0.3), brownstone: mix(P.woodDark, P.rust, 0.35), el: P.sand, towers: mix(P.brick, P.dark, 0.2), plaza: mix(P.concrete, P.sand, 0.4) }[kind] || P.brick;
    const top = kind === 'towers' ? y - 2 : y + h * 0.18;
    for (let bx = x - 10; bx < x + w + 10;) {
      const bw = r.range(34, 60), col = mix(fac, r.pick([P.brick, P.sand, P.gray, P.rust]), 0.25), bt = top + r.range(0, h * 0.12);
      s += rect(bx, bt, bw, gy - bt, mix(col, c.T.sky[1], c.dark ? 0.15 : 0.2), { sw: 1.1 });
      for (let wy = bt + 6; wy < gy - 22; wy += 15) for (let wx = bx + 5; wx < bx + bw - 8; wx += 11) s += rect(wx, wy, 6, 8, c.dark && r.chance(0.5) ? P.glow : mix(P.navy, P.slate, 0.5), { sw: 0.6 });
      if (kind === 'brownstone') s += poly([[bx + bw * 0.3, gy - 22], [bx + bw * 0.55, gy - 22], [bx + bw * 0.7, gy], [bx + bw * 0.2, gy]], mix(col, P.dark, 0.2), { sw: 0.8 });
      s += rect(bx + 3, gy - 20, bw - 6, 20, c.dark ? mix(P.glow, P.wood, 0.3) : mix(P.navy, P.slate, 0.4), { sw: 0.8 }) + rect(bx + 2, gy - 25, bw - 4, 5, r.pick([P.red, P.green, P.navy, P.mustard, P.plum]), { sw: 0.7 });
      bx += bw;
    }
    if (kind === 'el') {
      const ey = y + h * 0.3;
      s += rect(x, ey, w, 12, mix(P.green, P.dark, 0.45), { sw: 1.2 }) + shade(x, ey, w, 12, 'cross', 0.6);
      for (let px = x + 12; px < x + w; px += 46) s += rect(px, ey + 12, 6, gy - ey - 12, mix(P.green, P.dark, 0.45), { sw: 1 });
    }
  }
  s += rect(x, gy, w, y + h - gy, mix(P.concrete, c.T.sky[1], 0.25), { sw: 0 }) + line(x, gy, x + w, gy, { sw: 0.8 });
  if (c.wx === 'snow') s += rect(x, gy - 2, w, 4, '#f4f6f6', { sw: 0, rx: 2 });
  if (kind !== 'water' && r.chance(0.5)) {
    const px = x + r.range(6, w - 6), ph = h * 0.3;
    s += rect(px - 2.5, y + h - ph * 0.6 - 4, 5, ph * 0.6, mix(P.dark, c.T.sky[1], 0.2), { sw: 0, rx: 2 }) + circle(px, y + h - ph * 0.6 - 8, 3.4, mix(P.dark, c.T.sky[1], 0.2), { sw: 0 });
  }
  if (c.dark || c.dim) { const lx = x + w * 0.7; s += line(lx, gy, lx, y + h * 0.25, { sw: 2, stroke: P.slate }) + ellipse(lx, y + h * 0.25, 5, 2.5, P.glow, { sw: 0.6 }); }
  s += precip(c, x, y, w, h);
  return c.clip(rect(x, y, w, h, '#fff', { sw: 0 }), s);
}
// a framed window (square or arched) with the view and mullions
function win(c, x, y, w, h, kind, o = {}) {
  const d = o.arch ? `M${x} ${y + h}V${y + w / 2}A${w / 2} ${w / 2} 0 0 1 ${x + w} ${y + w / 2}V${y + h}Z` : null;
  let s = d ? c.clip(path(d, '#fff', { sw: 0 }), view(c, x, y, w, h, kind)) : view(c, x, y, w, h, kind);
  s += line(x + w * 0.15, y + h * 0.3, x + w * 0.35, y + h * 0.55, { sw: 1.2, stroke: P.white, op: 0.45 });
  s += d ? path(d, 'none', { sw: o.sw ?? 2.2 }) : rect(x, y, w, h, 'none', { sw: o.sw ?? 2.2 });
  for (const f of o.mull ?? [0.5]) s += line(x + w * f, y + (d ? w * 0.1 : 0), x + w * f, y + h, { sw: 1.3 });
  for (const f of o.trans ?? [0.5]) s += line(x, y + h * f, x + w, y + h * f, { sw: 1.3 });
  if (o.sill !== false) s += rect(x - 4, y + h, w + 8, 4, o.sillCol || P.white, { sw: 1 });
  return s;
}
// stained glass in plain geometric panes, after dark the panes go deep
function glassWin(c, x, y, w, h, cols) {
  const d = `M${x} ${y + h}V${y + w / 2}A${w / 2} ${w / 2} 0 0 1 ${x + w} ${y + w / 2}V${y + h}Z`;
  let panes = '';
  for (let py = y; py < y + h; py += 11) for (let px = x, i = 0; px < x + w - 0.5; px += w / 3, i++) panes += rect(px, py, w / 3, 11, c.r.pick(cols), { sw: 0.6, op: c.dark ? 0.45 : 0.9 });
  return path(d, c.dark ? mix(P.navy, P.slate, 0.3) : P.sky, { sw: 0 }) + c.clip(path(d, '#fff', { sw: 0 }), panes) + path(d, 'none', { sw: 1.6 }) + line(x + w / 2, y + 3, x + w / 2, y + h, { sw: 0.9 });
}

// bookcase face with rows of spines
const SPINES = [P.red, P.navy, P.green, P.mustard, P.plum, P.teal, P.cream, P.rust, P.slate, P.blue, P.sand, P.dark];
function books(r, x, y, w, h, rows, o = {}) {
  const rh = h / rows;
  let s = rect(x, y, w, h, o.case || mix(P.wood, P.dark, 0.25), { sw: 1.3 });
  for (let i = 0; i < rows; i++) {
    const sy = y + i * rh;
    for (let bx = x + 3; bx < x + w - 4;) {
      const bw = r.range(2.4, 5.5) * Math.min(1.3, rh / 22), bh = rh * r.range(0.6, 0.86);
      if (r.chance(o.gaps ?? 0.06)) { bx += bw * 2; continue; }
      s += rect(bx, sy + rh - 2 - bh, Math.min(bw, x + w - 3 - bx), bh, r.pick(o.spines || SPINES), { sw: 0.5 });
      if (o.slips && r.chance(0.35)) s += rect(bx + 0.5, sy + rh - 2 - bh - 4, Math.max(1.5, bw - 1), 5, P.white, { sw: 0.3 });
      bx += bw + 0.3;
    }
    s += rect(x, sy + rh - 2.5, w, 2.5, o.shelf || mix(P.wood, P.cream, 0.2), { sw: 0.7 });
  }
  return s;
}
// the green banker's lamp on a table top at (x,y)
function bankLamp(c, x, y, s = 1, col = mix(P.green, P.dark, 0.25)) {
  let t = scaled(x, y, s, () => rect(-7, -2, 14, 2, P.mustard, { sw: 0.9 }) + line(0, -2, 0, -14, { sw: 1.4 }));
  const sh = scaled(x, y, s, () => path('M-10 -12L-8 -18Q0 -21 8 -18L10 -12Z', col, { sw: 1 }) + rect(-9, -12.5, 18, 1.5, P.glow, { sw: 0 }));
  t += sh;
  pool(c, x, y - 2 * s, 30 * s, 6 * s, P.glow, 0.35);
  return t;
}
// a table seen from the front: top, apron, legs. top = the table-top y, y = the floor line
function table(x0, x1, top, y, col = P.wood, o = {}) {
  const leg = o.leg || mix(col, P.dark, 0.35), t = o.thick ?? 5;
  let s = '';
  if (o.cloth) return rect(x0, top, x1 - x0, y - top - 2, o.cloth, { sw: 1.3 }) + line(x0, top + 4, x1, top + 4, { sw: 0.7, op: 0.4 });
  s += rect(x0 + 5, top + t, 4, y - top - t, leg, { sw: 1 }) + rect(x1 - 9, top + t, 4, y - top - t, leg, { sw: 1 });
  if (o.apron !== false) s += rect(x0 + 2, top + t, x1 - x0 - 4, o.apronH ?? 8, mix(col, P.dark, 0.2), { sw: 1 });
  if (o.folding) s += line(x0 + 9, y - 4, x0 + 26, top + t + 2, { sw: 1.2, stroke: P.steel }) + line(x1 - 9, y - 4, x1 - 26, top + t + 2, { sw: 1.2, stroke: P.steel });
  return s + rect(x0, top, x1 - x0, t, col, { sw: 1.3 });
}
// a chair seen from the front (feet at y, scale s) and seen from behind
const chairFront = (x, y, s, col = P.blue, legs = P.steel) => line(x - 11 * s, y, x - 10 * s, y - 32 * s, { sw: 1.6, stroke: legs }) + line(x + 11 * s, y, x + 10 * s, y - 32 * s, { sw: 1.6, stroke: legs }) + rect(x - 12 * s, y - 62 * s, 24 * s, 26 * s, col, { rx: 3 * s, sw: 1.2 }) + rect(x - 13 * s, y - 36 * s, 26 * s, 5 * s, col, { rx: 2 * s, sw: 1.1 });
const chairBack = (x, y, s, col = P.steel, seat = P.steel) => line(x - 11 * s, y, x - 11 * s, y - 52 * s, { sw: 1.8, stroke: mix(col, INK, 0.2) }) + line(x + 11 * s, y, x + 11 * s, y - 52 * s, { sw: 1.8, stroke: mix(col, INK, 0.2) }) + rect(x - 13 * s, y - 36 * s, 26 * s, 4 * s, seat, { sw: 1 }) + rect(x - 13 * s, y - 54 * s, 26 * s, 10 * s, col, { rx: 2 * s, sw: 1.1 });
// linked waiting-room chairs from the front: xs are seat centres, y the floor
function chairRow(xs, y, s, col, o = {}) {
  if (!xs.length) return '';
  const x0 = xs[0] - 16 * s, x1 = xs[xs.length - 1] + 16 * s;
  if (o.bench) return rect(x0 - 4, y - 70 * s, x1 - x0 + 8, 34 * s, o.bench, { rx: 2 }) + line(x0, y - 52 * s, x1, y - 52 * s, { sw: 1, op: 0.5 })
    + rect(x0 - 6, y - 36 * s, x1 - x0 + 12, 6 * s, mix(o.bench, P.wood, 0.5), { rx: 2 }) + rect(x0 - 2, y - 30 * s, 6 * s, 30 * s, o.bench) + rect(x1 + 2 - 6 * s, y - 30 * s, 6 * s, 30 * s, o.bench);
  let s2 = rect(x0, y - 18 * s, x1 - x0, 3 * s, P.steel, { sw: 1 }) + line(x0 + 4, y - 16 * s, x0 + 2, y, { sw: 2 }) + line(x1 - 4, y - 16 * s, x1 - 2, y, { sw: 2 });
  for (const x of xs) s2 += line(x, y - 33 * s, x, y - 17 * s, { sw: 1.6 }) + rect(x - 13 * s, y - 68 * s, 26 * s, 30 * s, col, { rx: 5 * s }) + rect(x - 14 * s, y - 37 * s, 28 * s, 5 * s, col, { rx: 2 * s });
  for (let i = 0; i < xs.length - 1; i++) { const m = (xs[i] + xs[i + 1]) / 2; s2 += rect(m - 2 * s, y - 46 * s, 4 * s, 12 * s, P.dark, { rx: 1 }); }
  return s2;
}
// a cork board with flyers and a headline
function flyers(r, x, y, w, h, head) {
  let s = rect(x, y, w, h, mix(P.wood, P.sand, 0.5), { sw: 1.2 }) + rect(x, y, w, h, 'none', { sw: 2, stroke: P.woodDark });
  const n = Math.max(2, Math.floor(w / 15));
  for (let i = 0; i < n; i++) {
    const fx = x + 3 + i * ((w - 6) / n), fy = y + 3 + (i % 2) * 4, fw = (w - 6) / n - 2, fh = h - 10 - (i % 3) * 3;
    s += rect(fx, fy, fw, fh, r.pick([P.yellow, P.white, P.sky, P.rose, P.white, P.sage]), { sw: 0.6 }) + scribble(r, fx + 2, fy + 5, fw - 4, Math.floor(fh / 5), 4) + circle(fx + fw / 2, fy + 1.5, 1, P.red, { sw: 0 });
  }
  if (head) s += board(x, y - 10, w, 9, head, P.white, INK, { size: 5.5, sw: 0.9 });
  return s;
}
// ambient background person (honours ambient: false)
const amby = (c, code, o) => (amb(c) ? person(c.extra(code), o) : '');

// ---- 1. library reading room ---------------------------------------------------------
// opts: variant 'branch'|'grand', sign, palette (oak cream sage blue), view, arched, shelfSigns [l, r],
// flyer (headline on the board), desk (true), computers (branch: true), kids (false), lamps (grand: true)
const LIB_PAL = {
  oak: { wall: mix(P.sand, P.wood, 0.35), floor: mix(P.wood, P.sand, 0.45), desk: P.woodDark, case: mix(P.wood, P.dark, 0.3) },
  cream: { wall: mix(P.cream, P.white, 0.3), floor: '#cfc6b2', desk: P.wood, case: mix(P.wood, P.dark, 0.2) },
  sage: { wall: mix(P.sage, P.cream, 0.45), floor: '#c9c4ae', desk: mix(P.wood, P.sage, 0.3), case: mix(P.wood, P.dark, 0.25) },
  blue: { wall: mix(P.sky, P.white, 0.45), floor: '#c4c8c6', desk: P.slate, case: mix(P.steel, P.slate, 0.4) },
};
function library(c) {
  c.noTint = true;
  const r = c.r, o = c.opts, grand = o.variant === 'grand', pal = pick(o.palette, LIB_PAL, grand ? 'oak' : 'cream');
  const FY = grand ? 216 : 208, n = crowdOf(c);
  const ss = o.shelfSigns || [r.pick(['FICTION A–K', 'BIOGRAPHY', 'NEW BOOKS', 'MYSTERY']), r.pick(['REFERENCE', 'LARGE PRINT', 'DVDs', 'TEEN'])];
  let back = room(c, { wall: pal.wall, floor: pal.floor, fpat: grand ? 'planks' : 'tile', FY, ceil: grand ? 'none' : 'drop' });
  if (grand) {
    const deco = o.ceiling === 'deco';
    if (deco) {
      // a flat cream ceiling with a stepped cornice and globe pendants
      back += rect(0, 0, 400, 34, mix(P.cream, P.white, 0.4), { sw: 0 });
      for (let i = 0; i < 3; i++) back += rect(-4, 22 + i * 4, 408, 4, mix(P.sand, P.mustard, 0.2 + i * 0.15), { sw: 0.9 });
      for (const x of [60, 200, 340]) { back += line(x, 0, x, 18, { sw: 1 }); const gl = circle(x, 20, 6, P.glow, { sw: 1 }); back += gl; c.lit(gl); }
    }
    // coffered ceiling with a painted sky panel and chandeliers
    if (!deco) back += rect(0, 0, 400, 34, mix(P.wood, P.mustard, 0.3), { sw: 1.2 }) + rect(110, 4, 180, 26, P.sky, { sw: 1.4 }) + rect(110, 4, 180, 26, 'none', { sw: 3, stroke: P.mustard });
    if (!deco) for (const [cx, cw] of [[150, 40], [235, 50]]) back += rect(cx, 10 + (cx % 7), cw, 7, P.white, { sw: 0, rx: 3.5, op: 0.9 });
    if (!deco) for (const x0 of [6, 296]) for (let x = x0; x < x0 + 104; x += 26) back += rect(x, 6, 20, 22, mix(P.wood, P.dark, 0.2), { sw: 1 }) + rect(x + 4, 10, 12, 14, P.mustard, { sw: 0.7 });
    back += line(0, 34, 400, 34, { sw: 1.6 });
    // three tall arched windows above the gallery
    for (const wx of [34, 170, 306]) back += win(c, wx, 42, 60, 70, o.view || 'towers', { arch: !deco, mull: deco ? [0.25, 0.5, 0.75] : [0.33, 0.67], trans: deco ? [0.33, 0.66] : [0.6], sill: false, sw: 2.4 });
    // gallery rail and the upper and lower stacks
    back += books(r, -4, 114, 408, 34, 1, { case: pal.case }) + rect(-4, 112, 408, 5, P.woodDark, { sw: 1.2 });
    for (let x = 4; x < 400; x += 12) back += line(x, 104, x, 112, { sw: 1.1 });
    back += rect(-4, 100, 408, 5, P.wood, { sw: 1.2 });
    back += books(r, -4, 150, 408, FY - 150, 3, { case: pal.case }) + rect(-4, 148, 408, 4, P.woodDark, { sw: 1 });
    for (const x of [96, 304]) back += rect(x - 5, 100, 10, FY - 100, mix(P.wood, P.dark, 0.1), { sw: 1.3 }) + rect(x - 7, 96, 14, 6, P.mustard, { sw: 1 });
    // chandeliers
    if (!deco) for (const x of [60, 340]) {
      back += line(x, 34, x, 64, { sw: 1 }) + rect(x - 18, 64, 36, 3, P.mustard, { sw: 0.9 });
      for (const dx of [-16, -6, 6, 16]) { const b = circle(x + dx, 70, 3.2, P.glow, { sw: 0.8 }); back += b; c.lit(b); }
      pool(c, x, 70, 30, 12, P.glow, 0.35);
    }
    // two far tables with readers under their lamps
    const farN = amb(c) ? [0, 2, 4, 6][n] : 0;
    for (const [ty, s, xs] of [[226, 0.8, [40, 120, 280, 360]], [234, 0.92, [70, 150, 250, 330]]]) {
      const top = ty - 46 * s;
      for (let i = 0; i < Math.min(farN, xs.length); i++) if (r.chance(0.7)) back += person(c.extra(r.pick(['adult', 'elder', 'teen', 'adult'])), { x: xs[i], y: ty, s, pose: 'sit', face: 0, arm: 'fwd', arm2: 'fwd' });
      back += table(-10, 160, top, ty, P.wood, { apronH: 6 }) + table(240, 410, top, ty, P.wood, { apronH: 6 });
      for (const lx of [30, 110, 290, 370]) back += bankLamp(c, lx + (s < 0.85 ? 0 : 20), top, s);
    }
  } else {
    // left stacks, windows on the back wall, low shelves beneath them
    back += books(r, -4, 44, 118, FY - 44, 6, { case: pal.case });
    back += board(10, 30, 92, 11, ss[0], P.white, INK, { size: 6 });
    const wk = o.view || 'avenue';
    if (o.arched) for (const wx of [130, 206]) back += win(c, wx, 40, 64, 96, wk, { arch: true, mull: [0.5], trans: [0.62] });
    else for (const wx of [130, 206]) back += win(c, wx, 48, 64, 82, wk, { mull: [0.5], trans: [0.4] });
    back += books(r, 118, 146, 164, FY - 146, 2, { case: pal.case });
    back += flyers(r, 296, 52, 60, 40, o.flyer || r.pick(['FREE ESOL CLASSES', 'TAX HELP SATURDAYS', 'STORY TIME 11AM', 'JOB SEARCH HELP']));
    back += clock(c, 376, 70, 11);
    // the computer counter in front of the stacks
    if (o.computers !== false) {
      back += rect(-4, 196, 112, 6, mix(pal.desk, P.cream, 0.3), { sw: 1.2 }) + rect(0, 202, 104, FY + 26 - 202, mix(pal.desk, P.dark, 0.2), { sw: 1.1 });
      for (const mx of [18, 62]) { const scr = rect(mx, 172, 28, 19, c.dark ? '#bfe3ea' : '#9fd0dc', { sw: 0.8 }); back += rect(mx - 2, 170, 32, 23, P.dark, { rx: 1.5 }) + scr + rect(mx + 12, 193, 4, 3, P.dark, { sw: 0.6 }) + rect(mx + 2, 194, 26, 2, P.gray, { sw: 0.6 }); }
      back += board(10, 162, 50, 7, 'COMPUTERS · 1 HR', P.yellow, INK, { size: 4.4, sw: 0.7 });
    }
  }
  // the circulation desk at the right with the holds shelf behind it
  if (o.desk !== false) {
    if (!grand) back += books(r, 290, 108, 110, 58, 2, { case: pal.case, slips: true, gaps: 0.15 }) + board(300, 98, 90, 9, 'HOLDS · A–Z', P.white, INK, { size: 5.5, sw: 0.8 });
    back += board(grand ? 300 : 300, grand ? 158 : 168, 90, 11, grand ? 'INFORMATION' : 'CHECKOUT · RETURNS', P.navy, P.white, { size: 6 });
    const dt = 190, dcol = pal.desk;
    back += rect(262, dt + 5, 146, 236 - dt - 5, mix(dcol, P.dark, 0.15), { sw: 1.4 }) + shade(262, dt + 8, 146, 236 - dt - 8, 'vlines', 0.3);
    back += rect(276, 206, 34, 16, P.white, { sw: 0.9 }) + text(293, 216, 'RETURNS', { size: 5.2 }) + rect(282, 218, 22, 2, INK, { sw: 0 });
    back += rect(258, dt, 150, 6, mix(dcol, P.cream, 0.3), { sw: 1.3 });
    back += rect(354, dt - 22, 26, 20, P.dark, { rx: 1.5 }) + rect(356, dt - 20, 22, 14, '#bfe3ea', { sw: 0 }) + rect(364, dt - 2, 6, 2, P.dark, { sw: 0 });
    back += pr('book', 298, dt, 1, rect(290, dt - 6, 16, 6, P.red)) + pr('book', 312, dt, 1, '') + rect(330, dt - 3, 14, 3, P.white, { sw: 0.6 });
  }
  // the reading table in the middle (seats behind it face us; `cut` at the table top)
  const TT = 176, TY = 240;
  for (const x of [150, 250]) back += chairFront(x, TY - 2, 1.32, grand ? P.woodDark : r.pick([P.blue, P.teal, P.wood]), grand ? P.woodDark : P.steel);
  back += table(108, 292, TT, TY, grand ? mix(P.wood, P.dark, 0.1) : mix(P.wood, P.cream, 0.15), { apronH: 9 });
  if (o.lamps ?? grand) back += bankLamp(c, 200, TT, 1.3);
  else back += pr('book', 196, TT, 1.2, '') + pr('notebook', 214, TT, 1.2, '');
  if (grand) back += pr('book', 128, TT, 1.2, '') + pr('laptop', 272, TT, 1.2, '');
  back += board(grand ? 170 : 130, grand ? 150 : 136, 60, 10, o.quiet || 'QUIET PLEASE', P.white, INK, { size: 5.5, sw: 0.9 });
  if (!grand) back += board(306, 32, 70, 11, ss[1], P.white, INK, { size: 6 });
  // a kids' corner (rug and a low table) or a reading armchair at the front right
  if (o.kids) {
    back += poly([[300, 258], [410, 258], [410, 300], [286, 300]], P.yellow, { sw: 1.2 });
    for (let i = 0; i < 6; i++) back += rect(300 + i * 17, 264 + (i % 2) * 12, 12, 12, [P.red, P.blue, P.green, P.orange, P.teal, P.plum][i], { sw: 0.7 }) + text(306 + i * 17, 273 + (i % 2) * 12, 'ABCDEF'[i], { size: 7, fill: P.white });
    back += books(r, 340, 216, 64, 30, 1, { case: P.red }) + board(330, 204, 70, 10, o.kidsSign || 'CHILDREN', P.red, P.white, { size: 6 });
  } else {
    const ac = grand ? mix(P.green, P.dark, 0.3) : mix(P.rust, P.dark, 0.1);
    back += rect(332, 236, 56, 46, ac, { rx: 8, sw: 1.4 }) + rect(328, 268, 64, 20, mix(ac, INK, 0.15), { rx: 4, sw: 1.3 }) + line(338, 288, 338, 296, { sw: 2 }) + line(382, 288, 382, 296, { sw: 2 });
  }
  // front: the book cart at the left edge, arms of the armchair
  let front = '';
  if (o.cart !== false) {
    front += scaled(28, 300, 1.5, () => books(r, -24, -86, 48, 22, 1, { case: P.steel }) + books(r, -24, -58, 48, 22, 1, { case: P.steel })
      + capsule([[-26, -90], [-26, -6]], 2.6, P.steel) + capsule([[26, -90], [26, -6]], 2.6, P.steel) + circle(-20, -3, 4, P.dark, { sw: 1 }) + circle(20, -3, 4, P.dark, { sw: 1 }));
  }
  if (!o.kids) { const ac = grand ? mix(P.green, P.dark, 0.3) : mix(P.rust, P.dark, 0.1); front += rect(324, 248, 12, 36, ac, { rx: 5, sw: 1.3 }) + rect(384, 248, 12, 36, ac, { rx: 5, sw: 1.3 }); }
  return {
    back, front,
    slots: {
      left: { x: 118, y: 278, s: 1.8 }, center: { x: 200, y: 282, s: 1.85 }, right: { x: 284, y: 278, s: 1.8 },
      'back-left': { x: 74, y: 250, s: 1.42 }, 'back-center': { x: 200, y: 252, s: 1.45 }, 'back-right': { x: 236, y: 250, s: 1.42 },
      'table-1': { x: 150, y: TY, s: 1.32, seat: true, cut: TT + 1, face: 0 }, 'table-2': { x: 250, y: TY, s: 1.32, seat: true, cut: TT + 1, face: 0 },
      'behind-desk': { x: 322, y: 234, s: 1.35, cut: 191, face: -1 }, 'at-desk': { x: 300, y: 256, s: 1.5, face: 1 },
      ...(grand ? {} : { 'at-computer': { x: 44, y: 246, s: 1.42, face: 2 }, 'at-stacks': { x: 92, y: 260, s: 1.6, face: -1 } }),
      ...(o.kids ? { 'story-rug': { x: 340, y: 292, s: 1.5, face: -1 } } : { armchair: { x: 360, y: 290, s: 1.65, seat: true, face: 0 } }),
    },
    crowd: [{ x: 120, y: 230, s: 1.25 }, { x: 280, y: 232, s: 1.25 }, { x: 46, y: 238, s: 1.35 }, { x: 186, y: 244, s: 1.38 }, { x: 330, y: 248, s: 1.45 }, { x: 96, y: 262, s: 1.6 }, { x: 160, y: 268, s: 1.7 }, { x: 250, y: 270, s: 1.7 }, { x: 330, y: 294, s: 1.9 }],
  };
}

// ---- 2. museum gallery -------------------------------------------------------------
// opts: wall (white red green gray blue), ceiling 'skylight'|'track', frames 'gold'|'black'|'none',
// art [left, right, extra…] styles (landscape colorfield sea abstract city stilllife photos), hang 'salon'|'sparse',
// plinths (false), rope (false), window (false: a tall window at the right instead of a painting),
// layout 'room'|'panorama' (a model of the city seen from a railed walkway), title (the wall text)
const GAL_WALL = { white: '#f3efe4', red: '#9c3b30', green: '#4f6b55', gray: '#b9b6ae', blue: '#3e5470', cream: '#ece2c6' };
function artwork(c, x, y, w, h, style, frame) {
  const r = c.r;
  let s = '';
  if (style === 'colorfield') {
    const bg = r.pick([P.rust, P.plum, P.navy, P.mustard, P.teal, P.red]);
    s += rect(x, y, w, h, bg, { sw: 0 }) + rect(x + w * 0.08, y + h * 0.08, w * 0.84, h * 0.46, mix(bg, r.pick([P.orange, P.yellow, P.rose, P.sky]), 0.6), { sw: 0, rx: 2 }) + rect(x + w * 0.08, y + h * 0.6, w * 0.84, h * 0.32, mix(bg, r.pick([P.dark, P.red, P.navy]), 0.5), { sw: 0, rx: 2 });
  } else if (style === 'landscape' || style === 'sea') {
    const sk = r.pick([[P.sky, '#f3dcb8'], ['#b9cfe0', P.cream], ['#e8b48a', '#f6dcae']]);
    s += rect(x, y, w, h, sk[0], { sw: 0 }) + rect(x, y + h * 0.35, w, h * 0.25, sk[1], { sw: 0 });
    s += rect(x + w * r.range(0.1, 0.5), y + h * 0.12, w * 0.3, h * 0.07, P.white, { sw: 0, rx: 3, op: 0.8 });
    if (style === 'sea') {
      s += rect(x, y + h * 0.58, w, h * 0.42, mix(P.blue, P.sea, 0.4), { sw: 0 });
      for (let i = 0; i < 5; i++) s += line(x + r.range(0, w * 0.8), y + h * r.range(0.66, 0.95), x + r.range(0.2, 1) * w, y + h * r.range(0.66, 0.95), { sw: 0.6, stroke: P.white, op: 0.7 });
      const bx = x + w * r.range(0.25, 0.65);
      s += poly([[bx, y + h * 0.6], [bx + w * 0.1, y + h * 0.6], [bx + w * 0.05, y + h * 0.32]], P.white, { sw: 0.6 }) + rect(bx - w * 0.03, y + h * 0.6, w * 0.16, h * 0.05, P.woodDark, { sw: 0 });
    } else {
      s += path(`M${x} ${y + h * 0.6}Q${x + w * 0.3} ${y + h * 0.38} ${x + w * 0.55} ${y + h * 0.55}T${x + w} ${y + h * 0.5}V${y + h}H${x}Z`, mix(P.sage, P.slate, 0.25), { sw: 0 });
      s += rect(x, y + h * 0.68, w, h * 0.32, mix(P.green, P.mustard, r.range(0.1, 0.5)), { sw: 0 });
      s += path(`M${x + w * 0.2} ${y + h}Q${x + w * 0.45} ${y + h * 0.8} ${x + w * 0.7} ${y + h * 0.7}`, 'none', { sw: 2.2, stroke: mix(P.sky, P.white, 0.3) });
      for (let i = 0; i < 3; i++) { const tx = x + w * r.range(0.05, 0.95); s += rect(tx - 0.8, y + h * 0.58, 1.6, h * 0.14, P.woodDark, { sw: 0 }) + circle(tx, y + h * 0.56, w * r.range(0.05, 0.08), mix(P.green, P.dark, 0.4), { sw: 0 }); }
    }
  } else if (style === 'abstract') {
    s += rect(x, y, w, h, P.white, { sw: 0 });
    const vx = [x + w * 0.3, x + w * 0.72], hy = [y + h * 0.4, y + h * 0.78];
    s += rect(x, y, vx[0] - x, hy[0] - y, P.red, { sw: 0 }) + rect(vx[1], hy[1], x + w - vx[1], y + h - hy[1], P.blue, { sw: 0 }) + rect(vx[1], y, x + w - vx[1], (hy[0] - y) * 0.5, P.yellow, { sw: 0 });
    for (const v of vx) s += line(v, y, v, y + h, { sw: 2.2 });
    for (const hh of hy) s += line(x, hh, x + w, hh, { sw: 2.2 });
  } else if (style === 'city') {
    s += rect(x, y, w, h, P.navy, { sw: 0 });
    for (let bx = x; bx < x + w - 2;) { const bw = Math.min(r.range(w * 0.1, w * 0.2), x + w - bx), bh = h * r.range(0.3, 0.8); s += rect(bx, y + h - bh, bw, bh, mix(P.dark, P.navy, r.range(0, 0.5)), { sw: 0 }); for (let k = 0; k < 4; k++) s += rect(bx + r.range(1, bw - 3), y + h - bh + r.range(2, bh - 3), 1.6, 2, P.glow, { sw: 0 }); bx += bw; }
  } else if (style === 'stilllife') {
    s += rect(x, y, w, h, mix(P.dark, P.wood, 0.4), { sw: 0 }) + rect(x, y + h * 0.7, w, h * 0.3, mix(P.wood, P.dark, 0.2), { sw: 0 });
    s += path(`M${x + w * 0.3} ${y + h * 0.7}q${w * 0.2} ${h * 0.14} ${w * 0.4} 0Z`, P.cream, { sw: 0.6 }) + circle(x + w * 0.42, y + h * 0.66, w * 0.06, P.red, { sw: 0.5 }) + circle(x + w * 0.54, y + h * 0.65, w * 0.06, P.orange, { sw: 0.5 }) + circle(x + w * 0.48, y + h * 0.6, w * 0.05, P.green, { sw: 0.5 });
    s += rect(x + w * 0.72, y + h * 0.36, w * 0.12, h * 0.34, P.teal, { sw: 0.6, rx: 3 });
  } else if (style === 'photos') {
    s += rect(x, y, w, h, '#e9e6df', { sw: 0 }) + rect(x + w * 0.1, y + h * 0.1, w * 0.8, h * 0.8, r.pick(['#8d8a85', '#6f6b66', '#a3a09a']), { sw: 0 });
    s += rect(x + w * 0.1, y + h * 0.55, w * 0.8, h * 0.35, '#57534e', { sw: 0 }) + rect(x + w * r.range(0.15, 0.6), y + h * 0.3, w * 0.22, h * 0.45, '#3d3a36', { sw: 0 });
  }
  if (frame === 'gold') s += rect(x - 4, y - 4, w + 8, h + 8, 'none', { sw: 5, stroke: P.mustard }) + rect(x - 6.5, y - 6.5, w + 13, h + 13, 'none', { sw: 1.2 }) + rect(x - 1.5, y - 1.5, w + 3, h + 3, 'none', { sw: 0.8 });
  else if (frame === 'black') s += rect(x - 2, y - 2, w + 4, h + 4, 'none', { sw: 3, stroke: INK });
  else s += rect(x, y, w, h, 'none', { sw: 1.2 });
  return s;
}
const wallLabel = (x, y) => rect(x, y, 12, 9, P.white, { sw: 0.6 }) + line(x + 2, y + 3, x + 10, y + 3, { sw: 0.5, op: 0.6 }) + line(x + 2, y + 5.5, x + 8, y + 5.5, { sw: 0.5, op: 0.6 });
function gallery(c) {
  c.noTint = true;
  const r = c.r, o = c.opts, n = crowdOf(c);
  const wall = GAL_WALL[o.wall] || GAL_WALL.white, art = o.art || ['landscape', 'colorfield', 'stilllife', 'sea'];
  const frame = o.frames || 'gold', track = o.ceiling === 'track', pano = o.layout === 'panorama';
  const FY = pano ? 120 : 212;
  let back = rect(0, 0, 400, 300, wall, { sw: 0 });
  // ceiling
  if (track) {
    back += rect(0, 0, 400, 20, P.white, { sw: 0 }) + line(0, 20, 400, 20, { sw: 1.2 }) + rect(20, 12, 360, 3, INK, { sw: 0 });
    for (let x = 40; x < 380; x += 48) { back += path(`M${x} 15l-4 9h8Z`, INK, { sw: 0.6 }); pool(c, x, 32, 10, 6, P.glow, 0.3); }
  } else {
    back += rect(0, 0, 400, 30, mix(wall, P.white, 0.4), { sw: 1.2 });
    const lay = c.dark ? mix(P.navy, P.slate, 0.4) : mix(P.white, c.T.sky[0], 0.4);
    back += rect(60, 4, 280, 20, lay, { sw: 1.2 });
    for (let x = 60; x < 340; x += 20) back += line(x, 4, x, 24, { sw: 0.7 });
    back += line(60, 14, 340, 14, { sw: 0.7 }) + rect(0, 28, 400, 5, mix(wall, P.white, 0.5), { sw: 1 });
  }
  if (pano) {
    // dark room, the city model under a glass rail, walkway in the foreground
    back += rect(0, 20, 400, 100, mix(P.navy, INK, 0.3), { sw: 0 }) + text(200, 60, o.title || 'THE CITY IN MINIATURE', { size: 9, fill: P.cream, ls: 2 });
    back += rect(0, FY, 400, 120, mix(P.concrete, P.white, 0.3), { sw: 1.2 });
    back += path(`M150 ${FY}Q170 170 130 240H170Q206 170 186 ${FY}Z`, mix(P.sky, P.blue, 0.3), { sw: 1 }) + path(`M330 ${FY}Q300 180 340 240H372Q336 180 360 ${FY}Z`, mix(P.sky, P.blue, 0.3), { sw: 1 });
    back += poly([[232, 130], [290, 130], [298, 196], [236, 196]], mix(P.green, P.sage, 0.4), { sw: 1 });
    for (let i = 0; i < 260; i++) {
      const bx = r.range(0, 396), by = r.range(FY + 2, 238), k = 0.5 + (by - FY) / 120;
      if ((bx > 130 && bx < 190 && by > 180) || (bx > 232 && bx < 298 && by > 130 && by < 196)) continue;
      const bh = r.range(2, r.chance(0.08) ? 14 : 6) * k, bw = r.range(2, 5) * k;
      back += rect(bx, by - bh, bw, bh, r.pick([P.white, P.cream, P.sand, '#e9e3d4']), { sw: 0.4 });
    }
    back += line(140, 170, 214, 158, { sw: 1.4 }) + line(300, 210, 372, 200, { sw: 1.4 });
    if (c.dark) for (let i = 0; i < 40; i++) c.lit(circle(r.range(0, 400), r.range(FY, 236), 0.8, P.glow, { sw: 0 }));
    back += rect(0, 236, 400, 64, mix(P.slate, P.dark, 0.3), { sw: 0 }) + shade(0, 236, 400, 64, 'planks', 0.3);
    back += rect(0, 210, 400, 26, '#d6ecef', { sw: 0, op: 0.25 }) + line(0, 210, 400, 210, { sw: 2.2, stroke: P.steel }) + line(0, 236, 400, 236, { sw: 1.4 });
    for (let x = 20; x < 400; x += 80) back += line(x, 210, x, 236, { sw: 1.4, stroke: P.steel });
  } else {
    // the doorway to the next room, with a further wall and a small work in it
    const nw = mix(wall, P.white, 0.25);
    back += rect(168, 96, 64, FY - 96, nw, { sw: 0 }) + rect(168, FY - 18, 64, 18, mix(o.floor || P.wood, P.white, 0.2), { sw: 0 });
    back += artwork(c, 186, 120, 28, 22, art[2] || 'abstract', frame) + rect(160, 90, 80, FY - 90, 'none', { sw: 0 }) + path(`M164 ${FY}V92H236V${FY}`, 'none', { sw: 6, stroke: mix(wall, INK, 0.25) }) + path(`M161 ${FY}V89H239V${FY}`, 'none', { sw: 1.2 }) + path(`M167 ${FY}V95H233V${FY}`, 'none', { sw: 1 });
    if (o.title) back += text(200, 80, o.title, { size: fit(o.title, 150, 9), fill: mix(wall, INK, 0.8), ls: 1.2 });
    // the two big works and their labels
    const big = (x, st) => artwork(c, x, 66, 116, 100, st, frame) + wallLabel(x + 124, 150);
    back += big(26, art[0]);
    if (o.window) back += win(c, 266, 40, 84, 140, o.view || 'water', { mull: [0.5], trans: [0.33, 0.66] }) + rect(258, 34, 100, 6, mix(wall, P.white, 0.4), { sw: 1 });
    else back += big(252, art[1]);
    if (o.hang === 'salon') {
      for (const [x, y, w, h] of [[30, 34, 40, 24], [82, 30, 50, 28], [36, 178, 30, 22], [262, 30, 46, 28], [318, 34, 38, 24]]) if (!(o.window && x > 250)) back += artwork(c, x, y, w, h, r.pick(['landscape', 'stilllife', 'sea']), frame);
    } else if (art[3]) back += artwork(c, 356, 92, 30, 40, art[3], frame);
    back += rect(0, FY - 8, 400, 8, mix(wall, INK, 0.3), { sw: 1 });
    const floor = o.floor || mix(P.wood, P.sand, 0.3);
    back += rect(0, FY, 400, 300 - FY, floor, { sw: 0 }) + shade(0, FY, 400, 300 - FY, o.floor ? 'tile' : 'planks', 0.4) + line(0, FY, 400, FY, { sw: 1.4 });
    // rope stanchions in front of the left work
    if (o.rope) {
      for (const x of [30, 150]) back += rect(x - 2, 194, 4, 34, P.mustard, { sw: 0.9 }) + circle(x, 193, 3, P.mustard, { sw: 0.9 }) + ellipse(x, 228, 6, 2, P.dark, { sw: 0.8 });
      back += path('M30 198Q90 214 150 198', 'none', { sw: 2.2, stroke: P.red });
    }
    if (o.plinths) for (const [x, k] of [[96, 0], [320, 1]]) {
      back += rect(x - 16, 196, 32, 44, P.white, { sw: 1.3 }) + rect(x - 18, 192, 36, 5, P.white, { sw: 1.1 });
      back += k ? path(`M${x - 10} 192C${x - 16} 170 ${x + 14} 172 ${x + 4} 150C${x - 6} 140 ${x + 12} 132 ${x + 8} 124`, 'none', { sw: 4.5, stroke: P.steel }) + path(`M${x - 10} 192C${x - 16} 170 ${x + 14} 172 ${x + 4} 150C${x - 6} 140 ${x + 12} 132 ${x + 8} 124`, 'none', { sw: 1 })
        : circle(x, 176, 15, mix(P.woodDark, P.rust, 0.4), { sw: 1.3 }) + ellipse(x - 5, 171, 5, 3, P.white, { sw: 0, op: 0.4 });
    }
  }
  // the bench in the middle of the room (sitters face the work, away from us)
  const BY = 254, BS = 1.4, bTop = BY - 32 * BS;
  const bcol = o.bench || (frame === 'gold' ? mix(P.red, P.dark, 0.35) : P.dark);
  back += rect(140, bTop, 120, 8, bcol, { rx: 3, sw: 1.3 }) + rect(146, bTop + 8, 108, 10, mix(bcol, INK, 0.2), { sw: 1 }) + rect(152, bTop + 18, 6, BY - bTop - 18, P.steel, { sw: 1 }) + rect(242, bTop + 18, 6, BY - bTop - 18, P.steel, { sw: 1 });
  // the guard's stool by the doorway on the right
  back += rect(366, 226, 22, 5, P.dark, { sw: 1 }) + line(370, 231, 368, 262, { sw: 1.6 }) + line(384, 231, 386, 262, { sw: 1.6 });
  let front = '';
  if (pano) front += rect(0, 296, 400, 4, P.dark, { sw: 0 });
  return {
    back, front,
    slots: {
      left: { x: 118, y: 280, s: 1.82 }, center: { x: 200, y: 286, s: 1.86 }, right: { x: 284, y: 280, s: 1.82 },
      'back-left': { x: 90, y: 246, s: 1.42 }, 'back-center': { x: 200, y: pano ? 246 : 232, s: pano ? 1.42 : 1.3 }, 'back-right': { x: 300, y: 246, s: 1.42 },
      'bench-1': { x: 170, y: BY, s: BS, seat: true, face: 2 }, 'bench-2': { x: 230, y: BY, s: BS, seat: true, face: 2 },
      guard: { x: 350, y: 258, s: 1.5, face: -1 }, 'guard-seat': { x: 377, y: 262, s: 1.38, seat: true, face: -1 },
      'at-painting': pano ? { x: 120, y: 244, s: 1.42, face: 2 } : { x: 84, y: 236, s: 1.34, face: 2 },
      'in-doorway': pano ? { x: 340, y: 250, s: 1.45, face: -1 } : { x: 200, y: FY + 2, s: 1.12, face: 0 },
    },
    crowd: [pano ? { x: 230, y: 240, s: 1.34 } : { x: 194, y: FY + 1, s: 1.08 }, { x: 60, y: 230, s: 1.3 }, { x: 330, y: 232, s: 1.3 }, { x: 130, y: 238, s: 1.35 }, { x: 260, y: 240, s: 1.36 }, { x: 40, y: 262, s: 1.6 }, { x: 160, y: 274, s: 1.72 }, { x: 250, y: 276, s: 1.74 }, { x: 370, y: 296, s: 1.92 }],
  };
}
// ---- seating in rows, seen from behind (church, synagogue, courtroom gallery) ------------------
// Rows in `back` at NAVE_ROWS; the nearest row in `front`. A backrest stays in front of its sitters:
// cast seats carry `cut` at the backrest top; ambient congregants (by crowd) are painted before their row.
const NAVE_FY = 176, NAVE_ROWS = [[200, 0.9], [222, 1.05], [246, 1.26]], NAVE_FRONT = [300, 1.75];
const aisleW = y => 14 + (y - NAVE_FY) * 0.3;
// one row of seating at floor y: style pew | chairs | bench | shtender
function seatRow(y, s, banks, style, col) {
  const top = y - 40 * s, dk = mix(col, P.dark, 0.3);
  let t = '';
  for (const [x0, x1] of banks) {
    if (style === 'chairs') {
      for (let x = x0 + 14 * s; x < x1 - 8 * s; x += 30 * s) t += chairBack(x, y + 2 * s, s, col, mix(col, P.dark, 0.2));
      continue;
    }
    if (style === 'shtender') {
      // a long study table with a slanted top and books on it
      t += poly([[x0, top + 4 * s], [x1, top + 4 * s], [x1, top - 4 * s], [x0, top - 4 * s]], col, { sw: 1.2 }) + rect(x0, top + 4 * s, x1 - x0, y - top - 4 * s + 4 * s, dk, { sw: 1 });
      for (let x = x0 + 10 * s; x < x1 - 10 * s; x += 26 * s) t += rect(x, top - 9 * s, 9 * s, 5 * s, (x * 7) % 3 < 1 ? P.navy : (x * 7) % 3 < 2 ? mix(P.red, P.dark, 0.3) : P.dark, { sw: 0.7 });
      continue;
    }
    const h = 12 * s;
    t += rect(x0, top, x1 - x0, h, col, { sw: 1.3 }) + line(x0, top + 4 * s, x1, top + 4 * s, { sw: 0.8, op: 0.4 }) + rect(x0, top + h, x1 - x0, y - top - h + 5 * s, dk, { sw: 1 });
    if (style === 'bench') t += rect(x0, top - 3 * s, x1 - x0, 3 * s, mix(col, P.cream, 0.3), { sw: 0.9 });
    for (const ex of [x0, x1]) if (ex > 0 && ex < 400) t += rect(ex - 4 * s, top - 6 * s, 8 * s, y - top + 11 * s, dk, { sw: 1.2, rx: 2 });
  }
  return t;
}
const banksAt = (y, aisle = true) => (aisle ? [[-10, 200 - aisleW(y)], [200 + aisleW(y), 410]] : [[-10, 410]]);
// k: { style, col, aisle, dress(L) → L, extras(y, s, i) → svg drawn after each row's furniture }
function nave(c, k) {
  const r = c.r, n = crowdOf(c), style = k.style || 'pew', col = k.col || mix(P.woodDark, P.wood, 0.4), aisle = k.aisle !== false;
  let back = '';
  const per = amb(c) ? [[0, 0, 0], [1, 1, 0], [3, 2, 1], [4, 3, 2]][n] : [0, 0, 0];
  NAVE_ROWS.forEach(([y, s], i) => {
    if (k.skip0 && i === 0) return;
    const xs = [];
    for (const [x0, x1] of banksAt(y, aisle)) for (let x = Math.max(16, x0 + 18 * s); x < Math.min(384, x1 - 14 * s); x += 32 * s) xs.push(x);
    for (let j = 0; j < per[i] && xs.length; j++) {
      const x = xs.splice(r.int(0, xs.length - 1), 1)[0];
      if (i === 2 && Math.abs(x - 118) < 30 || i === 2 && Math.abs(x - 282) < 30) continue;
      const L = k.dress ? k.dress(c.extra(r.pick(['f', 'm', 'f-elder', 'm-elder', 'adult', 'teen'])), r) : c.extra(r.pick(['f', 'm', 'f-elder', 'm-elder', 'adult', 'teen']));
      back += person(L, { x, y: style === 'chairs' ? y + 2 * s : y, s, pose: k.stand ? 'stand' : 'sit', face: 2, arm: 'lap', arm2: 'lap' });
    }
    back += seatRow(y, s, banksAt(y, aisle), style, col) + (k.extras ? k.extras(y, s, i) : '');
  });
  const [fy, fs] = NAVE_FRONT;
  const front = seatRow(fy, fs, banksAt(fy, aisle), style, col) + (k.extras ? k.extras(fy, fs, 3) : '');
  const cutAt = (y, s) => Math.round(y - (style === 'chairs' ? 52 : 40) * s + 1);
  const [y2, s2] = NAVE_ROWS[2], [y1, s1] = NAVE_ROWS[1];
  const slots = {
    left: { x: 120, y: 278, s: 1.8 }, center: { x: 200, y: 284, s: 1.86 }, right: { x: 280, y: 278, s: 1.8 },
    'back-left': { x: 104, y: y2 + 4, s: 1.38, cut: cutAt(y2, s2) }, 'back-center': { x: 200, y: 240, s: 1.32 }, 'back-right': { x: 296, y: y2 + 4, s: 1.38, cut: cutAt(y2, s2) },
    'pew-l': { x: 128, y: y2, s: s2, seat: true, cut: cutAt(y2, s2), face: 2 }, 'pew-r': { x: 272, y: y2, s: s2, seat: true, cut: cutAt(y2, s2), face: 2 },
    'back-pew-l': { x: 140, y: y1, s: s1, seat: true, cut: cutAt(y1, s1), face: 2 }, 'back-pew-r': { x: 260, y: y1, s: s1, seat: true, cut: cutAt(y1, s1), face: 2 },
    'front-pew-l': { x: 104, y: fy, s: fs, seat: true, face: 2 }, 'front-pew-r': { x: 296, y: fy, s: fs, seat: true, face: 2 },
  };
  if (!aisle) { slots.center = { x: 200, y: 278, s: 1.8 }; slots['back-center'] = { x: 200, y: y2 + 4, s: 1.38, cut: cutAt(y2, s2) }; }
  const crowd = [{ x: 200, y: 204, s: 0.95 }, { x: 188, y: 226, s: 1.1 }, { x: 212, y: 252, s: 1.3 }, { x: 34, y: fy, s: fs, seat: true }, { x: 366, y: fy, s: fs, seat: true }, { x: 16, y: 266, s: 1.62 }, { x: 384, y: 266, s: 1.62 }, { x: 180, y: 296, s: 1.9 }];
  return { back, front, slots, crowd };
}

// ---- 3. church sanctuary -----------------------------------------------------------------
// opts: kind catholic|baptist|storefront|orthodox|protestant, wall, carpet, sign (storefront banner / board),
// verse (storefront banner line), screen (protestant projector text), flag (storefront: 'haiti'|'dr'|'pr'|null), glass (true)
function church(c) {
  c.noTint = true;
  const r = c.r, o = c.opts, kind = o.kind || 'catholic', FY = NAVE_FY;
  const wall = o.wall || { catholic: mix(P.cream, P.sand, 0.4), baptist: mix(P.cream, P.white, 0.5), storefront: mix(P.cream, P.sky, 0.3), orthodox: mix(P.cream, P.mustard, 0.25), protestant: P.white }[kind];
  const glass = [P.blue, P.red, P.yellow, P.teal, P.mustard, P.sky, P.plum];
  const carpet = o.carpet || mix(P.red, P.dark, 0.2);
  let back = rect(0, 0, 400, 300, wall, { sw: 0 });
  const floor = kind === 'storefront' ? '#c9c2b0' : mix(P.wood, P.sand, 0.4);
  if (kind === 'storefront') {
    back += shade(0, 22, 400, FY - 22, 'vlines', 0.35) + rect(0, 0, 400, 22, P.white, { sw: 0 }) + shade(0, 0, 400, 22, 'tile', 0.3) + line(0, 22, 400, 22, { sw: 1.2 });
    for (const x of [40, 300]) back += tube(x, 8, 70);
    for (const x of [130, 270]) back += line(x, 22, x, 32, { sw: 1.2 }) + ellipse(x, 34, 26, 3, P.dark, { sw: 0.9 }) + circle(x, 34, 4, P.white, { sw: 0.9 });
    // the stage: platform, lectern, drums, keyboard; the banner with the church's name
    const name = o.sign || 'IGLESIA PENTECOSTAL EL BUEN PASTOR';
    back += rect(70, 40, 260, 44, P.white, { sw: 1.3 }) + text(200, 58, name, { size: fit(name, 250, 12), fill: mix(P.navy, P.blue, 0.3), weight: 700 }) + text(200, 74, o.verse || 'JESUCRISTO ES EL SEÑOR', { size: 7, fill: P.red });
    back += rect(196, 92, 8, 40, P.mustard, { sw: 1 }) + rect(184, 104, 32, 7, P.mustard, { sw: 1 });
    if (o.flag === 'haiti') back += rect(28, 50, 30, 10, P.blue, { sw: 0 }) + rect(28, 60, 30, 10, P.red, { sw: 0 }) + rect(28, 50, 30, 20, 'none', { sw: 1 }) + rect(40, 56, 6, 8, P.white, { sw: 0.5 });
    else if (o.flag === 'dr') back += rect(28, 50, 30, 20, P.white, { sw: 1 }) + rect(29, 51, 13, 8, P.navy, { sw: 0 }) + rect(44, 51, 13, 8, P.red, { sw: 0 }) + rect(29, 61, 13, 8, P.red, { sw: 0 }) + rect(44, 61, 13, 8, P.navy, { sw: 0 });
    back += clock(c, 360, 60, 12) + rect(342, 92, 40, 22, P.white, { sw: 1.1 }) + shade(342, 92, 40, 22, 'hlines', 0.6);
    back += rect(60, 146, 280, 30, carpet, { sw: 1.3 }) + rect(60, 146, 280, 4, mix(carpet, P.white, 0.3), { sw: 1 });
    back += path('M186 146l4 -36h20l4 36Z', mix(P.plum, P.dark, 0.1), { sw: 1.2 }) + rect(184, 106, 32, 6, P.wood, { sw: 1 }) + path('M190 112h20v14l-10 6l-10 -6Z', P.mustard, { sw: 0.8 });
    // drum kit at the left of the stage, keyboard and amp at the right
    back += ellipse(100, 138, 12, 4, P.steel, { sw: 0.9 }) + rect(90, 124, 20, 18, P.red, { rx: 2, sw: 1 }) + circle(116, 138, 7, P.white, { sw: 1 }) + line(80, 146, 84, 112, { sw: 1 }) + ellipse(84, 112, 9, 2, P.mustard, { sw: 0.8 }) + line(124, 146, 126, 116, { sw: 1 }) + ellipse(126, 116, 8, 2, P.mustard, { sw: 0.8 });
    back += rect(262, 124, 50, 6, INK, { sw: 0.9 }) + rect(264, 125, 46, 3, P.white, { sw: 0 }) + line(268, 130, 266, 146, { sw: 1.2 }) + line(306, 130, 308, 146, { sw: 1.2 }) + rect(318, 126, 18, 20, P.dark, { sw: 1 }) + shade(320, 128, 14, 16, 'cross', 0.7);
    back += pr('flowers', 160, 146, 0.9, '') + pr('flowers', 240, 146, 0.9, '');
  } else if (kind === 'orthodox') {
    // a barrel vault with gold stars, the icon screen as gilded panels of plain colour, hanging lamps
    back += rect(0, 0, 400, 26, mix(P.navy, P.blue, 0.3), { sw: 1.2 });
    for (let i = 0; i < 14; i++) back += circle(14 + i * 28 + (i % 2) * 8, 8 + (i % 3) * 6, 1.6, P.yellow, { sw: 0 });
    back += glassWin(c, 8, 40, 26, 80, [P.sky, P.yellow, P.blue]) + glassWin(c, 366, 40, 26, 80, [P.sky, P.yellow, P.blue]);
    back += rect(40, 30, 320, FY - 30, mix(P.wood, P.mustard, 0.35), { sw: 1.5 }) + rect(40, 30, 320, 12, P.mustard, { sw: 1.2 });
    for (let i = 0; i < 9; i++) back += rect(48 + i * 34.5, 46, 28, 30, i % 2 ? mix(P.navy, P.blue, 0.2) : mix(P.red, P.dark, 0.3), { sw: 1 }) + rect(52 + i * 34.5, 50, 20, 22, P.mustard, { sw: 0.7, op: 0.85 });
    for (const x of [50, 112, 258, 320]) back += rect(x, 84, 30, 56, P.mustard, { sw: 1.1 }) + rect(x + 4, 88, 22, 48, mix(P.navy, P.blue, 0.25), { sw: 0.8 }) + path(`M${x + 4} 100Q${x + 15} 86 ${x + 26} 100`, 'none', { sw: 1, stroke: P.mustard });
    // the doors: royal doors in the middle, deacons' doors either side
    back += path(`M170 ${FY}V100Q200 72 230 100V${FY}Z`, P.mustard, { sw: 1.4 }) + line(200, 92, 200, FY, { sw: 1.2 }) + path(`M176 ${FY - 6}V104Q200 82 224 104V${FY - 6}`, 'none', { sw: 0.8 });
    for (const x of [86, 290]) back += rect(x, 120, 24, FY - 120, mix(P.wood, P.mustard, 0.15), { sw: 1.2 }) + path(`M${x} 120Q${x + 12} 110 ${x + 24} 120`, P.mustard, { sw: 1 });
    back += rect(30, FY - 6, 340, 8, mix(P.wood, P.dark, 0.2), { sw: 1.2 });
    // lamps on chains, a chandelier, the candle stand with thin candles in sand
    for (const x of [130, 200, 270]) { back += line(x, 26, x, 62, { sw: 0.8 }) + path(`M${x - 5} 62h10l-2 8h-6Z`, P.red, { sw: 0.9 }); const fl = circle(x, 66, 1.6, P.glow, { sw: 0 }); back += fl; c.lit(fl); pool(c, x, 68, 10, 8, P.glow, 0.4); }
    back += rect(344, 150, 40, 8, P.sand, { sw: 1 }) + rect(344, 158, 40, 4, P.mustard, { sw: 1 }) + line(364, 162, 364, 196, { sw: 2.2, stroke: P.mustard }) + ellipse(364, 198, 12, 3, P.mustard, { sw: 1 });
    for (let i = 0; i < 8; i++) { const x = 348 + i * 4.5, h = 10 + (i * 5) % 8; back += line(x, 150, x + (i % 3 - 1), 150 - h, { sw: 1.1, stroke: P.cream }); const fl = ellipse(x + (i % 3 - 1), 148 - h, 1, 2, P.glow, { sw: 0.4 }); back += fl; c.lit(fl); }
  } else if (kind === 'baptist') {
    // organ pipes, the baptistry window, choir loft, pulpit and pulpit chairs
    for (const x0 of [16, 314]) for (let i = 0; i < 7; i++) back += rect(x0 + i * 10, 24 + Math.abs(3 - i) * 6, 8, 80 - Math.abs(3 - i) * 6, P.mustard, { sw: 0.9, rx: 3 }) + rect(x0 + i * 10 + 2, 96, 4, 3, INK, { sw: 0 });
    back += glassWin(c, 100, 26, 30, 70, glass) + glassWin(c, 270, 26, 30, 70, glass);
    back += rect(160, 24, 80, 50, mix(P.sky, P.blue, 0.3), { sw: 1.4 }) + path('M160 52q20 -6 40 0t40 0V74H160Z', mix(P.blue, P.navy, 0.3), { sw: 0.8 }) + path('M156 24q22 18 44 0q22 18 44 0V20H156Z', mix(P.red, P.dark, 0.3), { sw: 1 });
    back += rect(10, 104, 380, 8, P.woodDark, { sw: 1.2 });
    for (const [y, sc] of [[118, 0.55], [134, 0.6]]) for (let x = 40; x < 370; x += 20) back += rect(x - 6, y - 6, 12, 12, mix(P.red, P.plum, 0.5), { sw: 0.8, rx: 2 });
    back += rect(10, 140, 380, 12, P.wood, { sw: 1.2 }) + shade(10, 140, 380, 12, 'vlines', 0.4);
    back += rect(0, 152, 400, FY - 152, mix(carpet, P.dark, 0.1), { sw: 1.2 });
    for (const x of [150, 250]) back += rect(x - 12, 112, 24, 44, mix(P.plum, P.red, 0.3), { rx: 4, sw: 1.2 }) + rect(x - 14, 140, 28, 8, P.woodDark, { sw: 1 });
    back += path('M180 172l4 -46h32l4 46Z', P.woodDark, { sw: 1.3 }) + rect(178, 122, 44, 7, P.wood, { sw: 1.2 }) + rect(188, 136, 24, 14, P.white, { sw: 0.8 }) + line(200, 138, 200, 148, { sw: 1.4, stroke: P.mustard }) + line(195, 142, 205, 142, { sw: 1.4, stroke: P.mustard });
    back += pr('flowers', 140, 174, 1, '') + pr('flowers', 260, 174, 1, '');
  } else {
    // catholic and protestant share a chancel; catholic gets glass, altar, tabernacle, votives
    const cath = kind === 'catholic';
    if (cath) back += glassWin(c, 20, 20, 40, 130, glass) + glassWin(c, 340, 20, 40, 130, glass) + glassWin(c, 94, 30, 30, 104, glass) + glassWin(c, 276, 30, 30, 104, glass);
    else for (const x of [20, 340]) back += win(c, x, 30, 40, 110, 'avenue', { arch: true, mull: [0.5], trans: [0.5], sill: false });
    if (cath) back += rect(150, 24, 100, FY - 24, mix(wall, P.wood, 0.25), { sw: 1.2 }) + path(`M150 ${FY - 12}V60A50 40 0 0 1 250 60V${FY - 12}Z`, mix(P.rose, wall, 0.5), { sw: 1.3 });
    const cw = cath ? 8 : 12, ch = cath ? 62 : 92;
    back += rect(200 - cw / 2, cath ? 46 : 30, cw, ch, P.wood, { sw: 1.2 }) + rect(200 - (cath ? 18 : 26), cath ? 60 : 52, cath ? 36 : 52, cw, P.wood, { sw: 1.2 });
    back += rect(0, FY - 12, 400, 12, mix(P.wood, P.dark, 0.2), { sw: 1.2 });
    if (cath) {
      back += rect(160, 128, 80, 36, P.white, { sw: 1.2 }) + rect(160, 128, 80, 6, P.white, { sw: 1.1 }) + rect(194, 134, 12, 30, mix(P.red, P.mustard, 0.3), { sw: 0.8 }) + rect(190, 112, 20, 16, P.mustard, { sw: 1 }) + path('M190 112l10 -8l10 8Z', P.mustard, { sw: 1 });
      for (const x of [168, 178, 222, 232]) { back += rect(x - 1.5, 116, 3, 12, P.cream, { sw: 0.8 }); const fl = ellipse(x, 113, 1.6, 3, P.glow, { sw: 0.6 }); back += fl; c.lit(fl); }
      back += line(262, 0, 262, 74, { sw: 0.8 }) + path('M256 74h12l-2 10h-8Z', P.red, { sw: 1 }); c.lit(circle(262, 80, 1.8, P.glow, { sw: 0 }));
      // hymn board and the votive stand
      back += rect(56, 82, 24, 40, P.woodDark, { sw: 1.1 });
      for (let i = 0; i < 3; i++) back += rect(59, 86 + i * 12, 18, 9, P.cream, { sw: 0.6 }) + text(68, 93 + i * 12, String(r.int(12, 640)), { size: 6 });
      back += rect(312, 150, 64, 6, P.woodDark, { sw: 1.1 }) + rect(316, 156, 4, 20, P.woodDark, { sw: 1 }) + rect(368, 156, 4, 20, P.woodDark, { sw: 1 });
      for (let j = 0; j < 2; j++) for (let i = 0; i < 7; i++) { const x = 318 + i * 8, y = 142 - j * 10; back += rect(x - 2.6, y, 5.2, 7, P.red, { sw: 0.6, op: 0.9 }); if ((i + j) % 2) { const fl = ellipse(x, y - 1.5, 1.2, 2.2, P.glow, { sw: 0.4 }); back += fl; c.lit(fl); } }
      pool(c, 344, 140, 34, 10, P.glow, 0.35);
    } else {
      // stage with a clear podium, drums behind a shield, a projector screen each side
      back += rect(100, FY - 28, 200, 16, mix(P.wood, P.cream, 0.3), { sw: 1.2 }) + rect(190, 118, 20, 30, '#d6ecef', { sw: 1, op: 0.6 }) + rect(186, 114, 28, 5, '#d6ecef', { sw: 1 });
      back += rect(112, 120, 44, 28, '#d6ecef', { sw: 1, op: 0.35 }) + circle(134, 138, 8, P.white, { sw: 1 }) + ellipse(122, 124, 7, 2, P.mustard, { sw: 0.8 });
      back += rect(250, 136, 40, 5, INK, { sw: 0.8 }) + line(254, 141, 252, 148, { sw: 1 }) + line(286, 141, 288, 148, { sw: 1 });
      const lines = String(o.screen || 'PRAISE AND WORSHIP').split('|');
      for (const sx of [64, 270]) {
        back += rect(sx, 40, 66, 40, c.dark ? '#26324e' : mix(P.navy, P.blue, 0.4), { sw: 1.2 });
        lines.forEach((l, i) => { back += text(sx + 33, 56 + i * 10, l, { size: fit(l, 60, 7), fill: P.white }); });
      }
      back += pr('plant', 90, FY - 12, 1.1, '') + pr('plant', 310, FY - 12, 1.1, '');
    }
  }
  // the floor and the aisle runner
  back += rect(0, FY, 400, 300 - FY, floor, { sw: 0 }) + (kind === 'storefront' ? shade(0, FY, 400, 124, 'tile', 0.4) : shade(0, FY, 400, 124, 'planks', 0.4)) + line(0, FY, 400, FY, { sw: 1.4 });
  if (kind !== 'storefront') back += poly([[200 - aisleW(FY), FY], [200 + aisleW(FY), FY], [200 + aisleW(300), 300], [200 - aisleW(300), 300]], carpet, { sw: 1.1 });
  const style = kind === 'storefront' ? 'chairs' : 'pew';
  const pewCol = { catholic: mix(P.woodDark, P.wood, 0.4), baptist: mix(P.woodDark, P.dark, 0.2), orthodox: mix(P.woodDark, P.wood, 0.3), protestant: mix(P.wood, P.sand, 0.3), storefront: kind === 'storefront' ? (o.chairs || P.steel) : P.steel }[kind];
  // baptist pews carry the cardboard hand fans in the racks
  const fans = kind === 'baptist' ? (y, s, i) => (i >= 2 ? [0, 1, 2, 3].map(j => { const x = [60, 128, 272, 340][j]; return line(x, y - 40 * s, x, y - 46 * s, { sw: 1 }) + ellipse(x, y - 50 * s, 6 * s, 5 * s, [P.white, P.yellow, P.sky, P.rose][j], { sw: 0.8 }); }).join('') : '') : null;
  const nv = nave(c, { style, col: pewCol, extras: fans });
  back += nv.back;
  const slots = { ...nv.slots };
  if (kind === 'storefront') slots.pulpit = { x: 200, y: 150, s: 1.02, cut: 112, face: 0 }, slots['on-stage'] = { x: 250, y: 150, s: 1.02, face: -1 };
  else if (kind === 'baptist') slots.pulpit = { x: 200, y: 168, s: 1.0, cut: 124, face: 0 }, slots['pulpit-chair'] = { x: 150, y: 168, s: 1.0, seat: true, face: 0 };
  else if (kind === 'catholic') slots['behind-altar'] = { x: 200, y: 164, s: 0.95, cut: 128, face: 0 }, slots['at-candles'] = { x: 330, y: 194, s: 1.0, face: 1 };
  else if (kind === 'orthodox') slots['royal-doors'] = { x: 200, y: 176, s: 1.0, face: 0 }, slots['at-candles'] = { x: 340, y: 198, s: 1.0, face: 1 };
  else slots.podium = { x: 200, y: 150, s: 1.0, cut: 118, face: 0 };
  return { back, front: nv.front, slots, crowd: nv.crowd };
}

// ---- 4. synagogue sanctuary -------------------------------------------------------------
// opts: variant old|shtiebel|modern|sephardic, wall, curtain (the parochet colour), sign (shtiebel board),
// balcony (old: true), mechitza (shtiebel: true)
function synagogue(c) {
  c.noTint = true;
  const r = c.r, o = c.opts, v = o.variant || 'old', FY = NAVE_FY;
  const wall = o.wall || { old: mix(P.sky, P.cream, 0.55), shtiebel: mix(P.cream, P.white, 0.4), modern: mix(P.sand, P.white, 0.6), sephardic: mix(P.cream, P.mustard, 0.2) }[v];
  const cur = o.curtain || { old: mix(P.red, P.dark, 0.3), shtiebel: P.navy, modern: mix(P.sky, P.navy, 0.5), sephardic: mix(P.plum, P.navy, 0.3) }[v];
  let back = rect(0, 0, 400, 300, wall, { sw: 0 });
  if (v === 'shtiebel') {
    back += rect(0, 0, 400, 22, P.white, { sw: 0 }) + shade(0, 0, 400, 22, 'tile', 0.3) + line(0, 22, 400, 22, { sw: 1.2 }) + tube(40, 8, 80) + tube(280, 8, 80);
    back += books(r, -4, 40, 100, FY - 40, 6, { spines: [P.navy, P.dark, mix(P.red, P.dark, 0.4), P.woodDark, P.mustard] }) + books(r, 304, 40, 100, FY - 40, 6, { spines: [P.navy, P.dark, mix(P.red, P.dark, 0.4), P.woodDark, P.mustard] });
    back += board(110, 30, 74, 12, o.sign || 'BEIS MEDRASH', P.white, P.navy, { size: 7 }) + clock(c, 270, 40, 11);
    back += rect(226, 60, 24, 34, P.woodDark, { sw: 1 }) + rect(230, 64, 16, 10, P.white, { sw: 0.6 }) + rect(234, 78, 8, 2, INK, { sw: 0 }) + text(238, 90, 'TZEDAKAH', { size: 3.8, fill: P.white });
  } else if (v === 'old') {
    back += rect(0, 0, 400, 30, mix(P.navy, P.blue, 0.2), { sw: 1.2 });
    for (let i = 0; i < 16; i++) back += circle(10 + i * 25 + (i % 2) * 6, 7 + (i % 3) * 7, 1.6, P.yellow, { sw: 0 });
    for (const x of [20, 344]) back += glassWin(c, x, 92, 36, 70, [P.sky, P.blue, P.yellow, P.white]);
    // the women's balcony along the top
    if (o.balcony !== false) { back += rect(0, 62, 400, 22, mix(P.wood, P.dark, 0.15), { sw: 1.3 }); for (let x = 8; x < 400; x += 14) back += rect(x, 66, 8, 14, mix(P.wood, P.mustard, 0.3), { sw: 0.7 }); }
    // a round window over the ark with a six-pointed star in its leading
    back += circle(200, 40, 18, c.dark ? mix(P.navy, P.slate, 0.3) : P.sky, { sw: 1.4 }) + poly([[200, 26], [212, 47], [188, 47]], 'none', { sw: 1.1 }) + poly([[200, 54], [212, 33], [188, 33]], 'none', { sw: 1.1 });
    for (const x of [100, 300]) { back += line(x, 30, x, 96, { sw: 0.8 }) + rect(x - 16, 96, 32, 3, P.mustard, { sw: 0.8 }); for (const dx of [-12, 0, 12]) { const b = circle(x + dx, 101, 2.6, P.glow, { sw: 0.7 }); back += b; c.lit(b); } }
  } else if (v === 'modern') {
    for (const x of [16, 72, 296, 352]) back += win(c, x, 20, 32, 120, o.view || 'park', { mull: [], trans: [0.5], sill: false, sw: 1.6 });
    back += rect(0, 0, 400, 12, mix(P.wood, P.sand, 0.4), { sw: 1 });
  } else {
    back += rect(0, 0, 400, 26, mix(P.wood, P.mustard, 0.3), { sw: 1.2 }) + shade(0, 0, 400, 26, 'checker', 0.25);
    for (const x of [24, 344]) back += glassWin(c, x, 40, 32, 100, [P.sky, P.teal, P.mustard, P.white]);
    for (const x of [90, 310]) { back += line(x, 26, x, 70, { sw: 0.8 }) + rect(x - 20, 70, 40, 4, P.mustard, { sw: 0.8 }); for (let i = 0; i < 5; i++) { const b = circle(x - 16 + i * 8, 76, 2.4, P.glow, { sw: 0.6 }); back += b; c.lit(b); } }
  }
  // the ark: cabinet, curtain with two tablets, steps; the eternal light above
  const ax = 200, aw = v === 'shtiebel' ? 70 : 104, at = v === 'shtiebel' ? 52 : v === 'old' ? 86 : 44;
  back += rect(ax - aw / 2 - 8, at - 8, aw + 16, FY - 22 - at + 8, v === 'modern' ? mix(P.wood, P.sand, 0.4) : P.woodDark, { sw: 1.4 });
  if (v === 'modern') for (let x = ax - aw / 2 - 6; x < ax + aw / 2 + 6; x += 6) back += line(x, at - 6, x, FY - 24, { sw: 0.8, op: 0.5 });
  back += path(`M${ax - aw / 2 - 8} ${at - 8}Q${ax} ${at - 30} ${ax + aw / 2 + 8} ${at - 8}Z`, v === 'modern' ? mix(P.wood, P.sand, 0.3) : P.wood, { sw: 1.3 });
  back += rect(ax - aw / 2, at, aw, FY - 30 - at, cur, { sw: 1.3 }) + rect(ax - aw / 2 + 5, at + 5, aw - 10, FY - 40 - at, 'none', { sw: 1.2, stroke: P.mustard });
  const ty = at + (FY - 30 - at) * 0.3;
  back += path(`M${ax - 13} ${ty + 24}V${ty + 6}q0 -7 6 -7q6 0 6 7V${ty + 24}Z`, 'none', { sw: 1.3, stroke: P.mustard }) + path(`M${ax + 1} ${ty + 24}V${ty + 6}q0 -7 6 -7q6 0 6 7V${ty + 24}Z`, 'none', { sw: 1.3, stroke: P.mustard });
  const ny = at - 34;
  back += line(ax, ny - 20, ax, ny, { sw: 0.9 });
  const ner = path(`M${ax - 6} ${ny}h12l-3 9h-6Z`, P.red, { sw: 1 }) + circle(ax, ny + 6, 2, P.glow, { sw: 0 });
  back += ner; c.lit(ner); pool(c, ax, ny + 6, 14, 10, P.glow, 0.4);
  back += rect(ax - 70, FY - 22, 140, 10, mix(P.wood, P.cream, 0.2), { sw: 1.2 }) + rect(ax - 84, FY - 12, 168, 12, mix(P.wood, P.cream, 0.3), { sw: 1.2 });
  // memorial board with small bulbs
  if (v !== 'modern') {
    const mx = v === 'shtiebel' ? 262 : 272;
    back += rect(mx, 100, 30, 52, P.woodDark, { sw: 1.1 });
    for (let j = 0; j < 5; j++) for (let i = 0; i < 2; i++) { back += rect(mx + 3 + i * 13, 104 + j * 9.5, 11, 7, P.cream, { sw: 0.4 }); if ((i + j * 3) % 4 === 0) { const b = circle(mx + 4 + i * 13, 107.5 + j * 9.5, 1.2, P.glow, { sw: 0 }); back += b; c.lit(b); } }
  }
  back += rect(0, FY, 400, 124, v === 'shtiebel' ? '#cdc6b4' : mix(P.wood, P.sand, 0.5), { sw: 0 }) + shade(0, FY, 400, 124, v === 'shtiebel' ? 'tile' : 'planks', 0.4) + line(0, FY, 400, FY, { sw: 1.4 });
  // the bimah: a platform with a slanted reading table and rail (centre of the room for sephardic)
  const by = v === 'sephardic' ? 212 : 206, bs = v === 'sephardic' ? 1.15 : 1.05;
  back += rect(ax - 50 * bs, by - 16 * bs, 100 * bs, 16 * bs, mix(P.wood, P.dark, 0.1), { sw: 1.3 }) + path(`M${ax - 30 * bs} ${by - 16 * bs}l5 ${-26 * bs}h${50 * bs}l5 ${26 * bs}Z`, P.wood, { sw: 1.2 }) + rect(ax - 26 * bs, by - 45 * bs, 52 * bs, 5 * bs, cur, { sw: 1 });
  back += line(ax - 50 * bs, by - 40 * bs, ax + 50 * bs, by - 40 * bs, { sw: 1.4 }) + line(ax - 50 * bs, by - 40 * bs, ax - 50 * bs, by, { sw: 1.4 }) + line(ax + 50 * bs, by - 40 * bs, ax + 50 * bs, by, { sw: 1.4 });
  if (v === 'sephardic') for (const dx of [-50, 50]) back += line(ax + dx * bs, by - 40 * bs, ax + dx * bs, by - 68 * bs, { sw: 1.2 }) + circle(ax + dx * bs, by - 71 * bs, 3, P.glow, { sw: 0.8 });
  // the mechitza: a curtain on a rail down the right side of a shtiebel
  let mech = '';
  if (v === 'shtiebel' && o.mechitza !== false) mech = rect(330, 70, 80, 4, P.steel, { sw: 1 }) + rect(332, 74, 76, 132, mix(P.white, P.cream, 0.3), { sw: 1.2, op: 0.92 }) + shade(332, 74, 76, 132, 'vlines', 0.5) + rect(330, 200, 80, 10, P.woodDark, { sw: 1 });
  back += mech;
  const style = v === 'shtiebel' ? 'shtender' : 'bench';
  const col = { old: mix(P.woodDark, P.wood, 0.4), shtiebel: mix(P.wood, P.cream, 0.15), modern: mix(P.wood, P.sand, 0.35), sephardic: mix(P.woodDark, P.dark, 0.1) }[v];
  const dress = (L, rr) => { if (L.g === 'm' && L.age !== 'child') L.hair = 'kippah'; else if (L.g === 'f' && rr.chance(0.4)) L.hair = 'hat'; return L; };
  const nv = nave(c, { style, col, dress, skip0: true, aisle: v !== 'shtiebel', extras: style === 'bench' ? (y, s, i) => (i < 3 ? pr('prayer-book', 80 + (i * 37) % 60, y - 43 * s, s * 0.7, '') + pr('prayer-book', 300 - (i * 29) % 50, y - 43 * s, s * 0.7, '') : '') : null });
  back += nv.back;
  const slots = { ...nv.slots, bimah: { x: ax, y: by - 2, s: bs * 1.05, cut: Math.round(by - 42 * bs), face: 0 }, 'at-ark': { x: ax, y: FY - 10, s: 0.95, face: 2 } };
  if (v === 'shtiebel') slots['by-seforim'] = { x: 56, y: 236, s: 1.35, face: -1 };
  return { back, front: nv.front, slots, crowd: nv.crowd };
}
// ---- prayer halls with floor seating (mosque, temples) --------------------------------------
const HALL_FY = 172;
function hallSlots(extra = {}) {
  return {
    left: { x: 120, y: 278, s: 1.8 }, center: { x: 200, y: 284, s: 1.86 }, right: { x: 280, y: 278, s: 1.8 },
    'back-left': { x: 112, y: 240, s: 1.38 }, 'back-center': { x: 200, y: 236, s: 1.34 }, 'back-right': { x: 288, y: 240, s: 1.38 },
    'row-1': { x: 150, y: 216, s: 1.12, face: 2 }, 'row-2': { x: 250, y: 216, s: 1.12, face: 2 },
    ...extra,
  };
}
const HALL_CROWD = [{ x: 118, y: 194, s: 0.95 }, { x: 282, y: 194, s: 0.95 }, { x: 86, y: 216, s: 1.12 }, { x: 314, y: 216, s: 1.12 }, { x: 200, y: 206, s: 1.02 }, { x: 54, y: 242, s: 1.38 }, { x: 346, y: 242, s: 1.38 }, { x: 30, y: 274, s: 1.7 }, { x: 370, y: 274, s: 1.7 }];

// ---- 5. mosque prayer hall --------------------------------------------------------------
// opts: variant purpose|storefront|house, carpet (red green teal blue), wall, sign (name board), partition (false),
// chairs (true: plastic chairs for elders at the right), view (purpose: windows)
const RUGS = { red: mix(P.red, P.dark, 0.15), green: mix(P.green, P.dark, 0.2), teal: mix(P.teal, P.dark, 0.2), blue: mix(P.navy, P.blue, 0.3) };
function mosque(c) {
  c.noTint = true;
  const r = c.r, o = c.opts, v = o.variant || 'purpose', FY = HALL_FY;
  const wall = o.wall || { purpose: P.white, storefront: mix(P.cream, P.white, 0.5), house: mix(P.wood, P.sand, 0.55) }[v];
  const rug = RUGS[o.carpet] || RUGS.red;
  let back = rect(0, 0, 400, 300, wall, { sw: 0 });
  const mx = 200;
  if (v === 'purpose') {
    for (const x of [24, 340]) back += win(c, x, 30, 36, 74, o.view || 'avenue', { arch: true, mull: [0.5], trans: [], sill: false });
    back += rect(0, 120, 400, 52, mix(P.teal, P.white, 0.55), { sw: 1 }) + shade(0, 120, 400, 52, 'tile', 0.6) + rect(0, 114, 400, 6, mix(P.teal, P.navy, 0.3), { sw: 1 });
    back += path(`M${mx - 40} ${FY}V74Q${mx - 40} 30 ${mx} 16Q${mx + 40} 30 ${mx + 40} 74V${FY}Z`, mix(P.mustard, P.white, 0.4), { sw: 1.5 });
    back += path(`M${mx - 30} ${FY}V80Q${mx - 30} 44 ${mx} 32Q${mx + 30} 44 ${mx + 30} 80V${FY}Z`, mix(P.teal, P.navy, 0.35), { sw: 1.3 });
    back += path(`M${mx - 22} ${FY}V88Q${mx - 22} 60 ${mx} 50Q${mx + 22} 60 ${mx + 22} 88V${FY}Z`, mix(P.teal, P.white, 0.3), { sw: 1 }) + shade(mx - 22, 50, 44, 122, 'dots', 0.4);
    const bx = 268;
    back += poly([[bx, FY], [bx, 150], [bx + 44, 104], [bx + 60, 104], [bx + 60, FY]], mix(P.wood, P.dark, 0.1), { sw: 1.3 });
    for (let i = 0; i < 5; i++) back += line(bx + i * 9, 150 - i * 9.2, bx + i * 9 + 9, 150 - i * 9.2, { sw: 1 });
    back += rect(bx + 44, 70, 3, 34, P.wood, { sw: 0.9 }) + rect(bx + 57, 70, 3, 34, P.wood, { sw: 0.9 }) + path(`M${bx + 42} 72Q${bx + 52} 54 ${bx + 62} 72Z`, P.mustard, { sw: 1 });
    // a ring chandelier
    back += line(120, 0, 120, 30, { sw: 0.8 }) + ellipse(120, 34, 26, 5, 'none', { sw: 1.6, stroke: P.mustard });
    for (let i = 0; i < 7; i++) { const b = circle(96 + i * 8, 36 + Math.sin(i / 6 * Math.PI) * 3, 2.2, P.glow, { sw: 0.6 }); back += b; c.lit(b); }
  } else if (v === 'storefront') {
    back += rect(0, 0, 400, 22, P.white, { sw: 0 }) + shade(0, 0, 400, 22, 'tile', 0.3) + line(0, 22, 400, 22, { sw: 1.2 }) + tube(40, 8, 80) + tube(280, 8, 80);
    back += line(300, 22, 300, 30, { sw: 1.2 }) + ellipse(300, 32, 26, 3, P.white, { sw: 0.9 }) + circle(300, 32, 4, P.dark, { sw: 0.8 });
    // a wooden mihrab cabinet with green cloth inside, a three-step minbar
    back += rect(mx - 34, 66, 68, FY - 66, P.woodDark, { sw: 1.4 }) + path(`M${mx - 26} ${FY}V100Q${mx} 72 ${mx + 26} 100V${FY}Z`, mix(P.green, P.dark, 0.25), { sw: 1.2 }) + path(`M${mx - 20} ${FY}V104Q${mx} 82 ${mx + 20} 104V${FY}`, 'none', { sw: 1, stroke: P.mustard });
    back += poly([[248, FY], [248, 150], [262, 150], [262, 136], [276, 136], [276, 122], [290, 122], [290, FY]], P.wood, { sw: 1.3 });
    back += board(70, 30, 260, 14, o.sign || 'MASJID AL-NOOR · ISLAMIC CENTER', mix(P.green, P.dark, 0.3), P.white, { size: 8 });
    back += rect(338, 48, 40, 26, P.white, { sw: 1.2 }) + shade(338, 48, 40, 26, 'hlines', 0.6) + rect(338, 74, 40, 3, P.gray, { sw: 0.8 });
  } else {
    back += shade(0, 0, 400, FY, 'vlines', 0.4) + rect(0, 0, 400, 24, P.white, { sw: 0 }) + line(0, 24, 400, 24, { sw: 1.2 }) + ellipse(200, 24, 22, 5, P.white, { sw: 1 });
    for (const x of [20, 322]) {
      back += win(c, x, 46, 58, 76, o.view || 'brownstone', { mull: [0.5], trans: [0.5] });
      for (let y = 48; y < 76; y += 4) back += line(x, y, x + 58, y, { sw: 0.8, stroke: P.white, op: 0.9 });
      back += rect(x + 4, 136, 50, 28, P.white, { sw: 1.1 }) + shade(x + 4, 136, 50, 28, 'vlines', 0.7);
    }
    back += rect(mx - 36, 56, 72, FY - 56, mix(P.green, P.white, 0.6), { sw: 0 }) + path(`M${mx - 30} ${FY}V96Q${mx} 58 ${mx + 30} 96V${FY}`, 'none', { sw: 3, stroke: mix(P.green, P.dark, 0.3) });
    back += rect(mx - 16, 100, 32, 44, rug, { sw: 1 }) + path(`M${mx - 10} 144V116Q${mx} 106 ${mx + 10} 116V144`, 'none', { sw: 1, stroke: P.mustard });
    back += poly([[250, FY], [250, 152], [266, 152], [266, 138], [282, 138], [282, FY]], P.wood, { sw: 1.2 });
  }
  // the prayer timetable and clocks; a shelf of Qurans
  const tx = v === 'house' ? 96 : 60, ty = v === 'storefront' ? 52 : 36;
  back += rect(tx, ty, 62, 58, P.dark, { sw: 1.3 });
  for (let i = 0; i < 6; i++) { back += line(tx + 4, ty + 6 + i * 9, tx + 26, ty + 6 + i * 9, { sw: 1.4, stroke: P.glow, op: 0.8 }); const t = text(tx + 46, ty + 8.5 + i * 9, `${[5, 1, 4, 6, 8, 1][i]}:${String(r.int(0, 59)).padStart(2, '0')}`, { size: 6.2, fill: '#ff7a5a', font: 'Helvetica,Arial,sans-serif' }); back += t; c.lit(t); }
  back += clock(c, v === 'house' ? 300 : 352, v === 'storefront' ? 100 : 50, 12);
  const qx = v === 'purpose' ? 336 : 304;
  back += books(r, qx, 116, 54, 50, 2, { spines: [mix(P.green, P.dark, 0.3), mix(P.red, P.dark, 0.4), P.navy, P.mustard], case: P.wood });
  // carpet with the rows marked out
  back += rect(0, FY, 400, 300 - FY, rug, { sw: 0 }) + line(0, FY, 400, FY, { sw: 1.4 });
  for (const [y, sc] of [[196, 0.95], [218, 1.12], [242, 1.38], [274, 1.7]]) {
    const ly = y - 6 * sc;
    let d = '';
    for (let x = -10; x < 410; x += 26 * sc) d += `M${x} ${ly}v${-8 * sc}q${13 * sc} ${-10 * sc} ${26 * sc} 0v${8 * sc}`;
    back += path(d, 'none', { sw: 1, stroke: mix(rug, P.white, 0.45) }) + line(0, ly, 400, ly, { sw: 1.4, stroke: mix(rug, P.mustard, 0.6) });
  }
  back += pr('quran-stand', 122, 192, 0.9, '') + pr('prayer-cap', 150, 190, 0.8, '');
  // the shoe shelf at the left, plastic chairs or the women's partition at the right
  back += rect(-4, 150, 60, 80, mix(P.wood, P.cream, 0.2), { sw: 1.3 });
  for (let j = 0; j < 3; j++) for (let i = 0; i < 2; i++) { const cx = 0 + i * 26, cy = 154 + j * 25; back += rect(cx, cy, 24, 22, mix(P.wood, P.dark, 0.4), { sw: 0.9 }); if (r.chance(0.7)) back += pr('shoes', cx + 12, cy + 21, 0.8, ''); }
  if (o.partition) {
    back += rect(326, 80, 84, 4, P.woodDark, { sw: 1 }) + rect(328, 84, 82, 156, mix(P.wood, P.cream, 0.3), { sw: 1.3 }) + shade(328, 84, 82, 156, 'cross', 0.6) + rect(326, 236, 84, 6, P.woodDark, { sw: 1 });
  } else if (o.chairs !== false) {
    for (const x of [356, 384]) back += line(x - 10, 250, x - 8, 222, { sw: 1.6, stroke: P.dark }) + line(x + 8, 250, x + 8, 222, { sw: 1.6, stroke: P.dark }) + rect(x - 12, 216, 22, 6, P.white, { sw: 1.1, rx: 2 }) + rect(x + 6, 188, 6, 30, P.white, { sw: 1.1, rx: 2 });
  }
  const slots = hallSlots({ imam: { x: mx, y: 184, s: 1.0, face: 2 }, 'shoe-shelf': { x: 74, y: 246, s: 1.42, face: -1 } });
  if (!o.partition && o.chairs !== false) slots.chair = { x: 352, y: 250, s: 1.38, seat: true, face: -1 };
  return { back, front: '', slots, crowd: HALL_CROWD };
}

// ---- 6. temple hall: gurdwara, mandir, Buddhist temple ---------------------------------------
// opts: kind gurdwara|mandir|buddhist, style (buddhist: chinese|thai|lanka), wall, carpet, sign, music (true)
function temple(c) {
  c.noTint = true;
  const r = c.r, o = c.opts, kind = o.kind || 'mandir', FY = HALL_FY, ax = 200;
  const style = o.style || 'chinese';
  const wall = o.wall || { gurdwara: P.white, mandir: mix(P.orange, P.cream, 0.7), buddhist: { chinese: mix(P.yellow, P.cream, 0.55), thai: mix(P.red, P.dark, 0.25), lanka: P.white }[style] }[kind];
  let back = rect(0, 0, 400, 300, wall, { sw: 0 });
  let floorCol = o.carpet || { gurdwara: mix(P.white, P.cream, 0.4), mandir: mix(P.red, P.mustard, 0.3), buddhist: mix(P.red, P.dark, 0.25) }[kind];
  const slotsX = {};
  const lamp = (x, y) => { const fl = ellipse(x, y - 4, 1.8, 3.4, P.glow, { sw: 0.6 }); c.lit(fl); pool(c, x, y - 4, 10, 8, P.glow, 0.45); return path(`M${x - 6} ${y}q6 6 12 0Z`, P.mustard, { sw: 0.9 }) + fl; };
  if (kind === 'gurdwara') {
    for (const x of [56, 344]) back += line(x, 0, x, 14, { sw: 1.2 }) + ellipse(x, 16, 30, 3, P.white, { sw: 0.9 }) + circle(x, 16, 4, P.mustard, { sw: 0.8 });
    back += board(110, 3, 180, 11, o.sign || 'GURDWARA SAHIB · ALL ARE WELCOME', mix(P.orange, P.mustard, 0.3), INK, { size: 7 });
    // the canopy over the raised platform, the scripture resting under cloths
    back += rect(ax - 74, 128, 148, 44, P.white, { sw: 1.3 }) + rect(ax - 74, 128, 148, 6, P.mustard, { sw: 1 }) + rect(ax - 82, 160, 164, 12, mix(P.white, P.cream, 0.5), { sw: 1.2 });
    for (const x of [ax - 60, ax + 56]) back += rect(x, 58, 4, 70, P.mustard, { sw: 1 });
    back += path(`M${ax - 66} 60Q${ax} 18 ${ax + 66} 60Z`, P.mustard, { sw: 1.3 }) + rect(ax - 68, 58, 136, 6, mix(P.mustard, P.orange, 0.3), { sw: 1 }) + circle(ax, 26, 4, P.mustard, { sw: 1 });
    for (let i = 0; i < 11; i++) back += path(`M${ax - 66 + i * 12} 64q6 8 12 0`, 'none', { sw: 1.2, stroke: P.orange });
    back += rect(ax - 30, 104, 60, 24, mix(P.navy, P.blue, 0.2), { rx: 4, sw: 1.2 }) + path(`M${ax - 34} 128V112Q${ax} 92 ${ax + 34} 112V128Z`, P.orange, { sw: 1.2 }) + path(`M${ax - 30} 114Q${ax} 98 ${ax + 30} 114`, 'none', { sw: 1.2, stroke: P.mustard }) + line(ax - 34, 124, ax + 34, 124, { sw: 1, stroke: P.mustard });
    // the khanda above the canopy, drawn as a plain emblem
    back += circle(ax, 44, 7, 'none', { sw: 1.6, stroke: mix(P.navy, P.blue, 0.2) }) + line(ax, 32, ax, 54, { sw: 2, stroke: mix(P.navy, P.blue, 0.2) }) + path(`M${ax - 9} 36q-4 10 4 17M${ax + 9} 36q4 10 -4 17`, 'none', { sw: 1.4, stroke: mix(P.navy, P.blue, 0.2) });
    // the golak (offering box), the kirtan platform at the left with harmonium and tabla
    back += rect(ax - 16, 172, 32, 18, P.woodDark, { sw: 1.2 }) + rect(ax - 8, 175, 16, 2, INK, { sw: 0 }) + text(ax, 186, 'GOLAK', { size: 4.6, fill: P.cream });
    back += rect(10, 146, 100, 26, P.white, { sw: 1.2 }) + rect(10, 146, 100, 4, P.orange, { sw: 0.9 });
    back += rect(28, 130, 34, 16, P.woodDark, { sw: 1.1 }) + rect(30, 132, 30, 4, P.white, { sw: 0.6 }) + shade(30, 137, 30, 8, 'vlines', 0.8);
    back += ellipse(82, 140, 8, 3, P.dark, { sw: 0.9 }) + rect(74, 140, 16, 6, P.dark, { sw: 0.9 }) + ellipse(98, 138, 9, 3, P.steel, { sw: 0.9 }) + rect(89, 138, 18, 8, P.steel, { sw: 0.9, rx: 3 });
    back += board(300, 70, 80, 22, 'LANGAR HALL', P.white, mix(P.orange, P.dark, 0.3), { size: 7 }) + text(340, 98, 'DOWNSTAIRS', { size: 5 }) + clock(c, 336, 126, 11);
    back += rect(0, FY, 400, 128, floorCol, { sw: 0 }) + shade(0, FY, 400, 128, 'hlines', 0.15) + line(0, FY, 400, FY, { sw: 1.4 });
    back += poly([[ax - 18, 190], [ax + 18, 190], [ax + 52, 300], [ax - 52, 300]], mix(P.red, P.dark, 0.35), { sw: 1.1 });
    slotsX.musicians = { x: 60, y: 168, s: 0.95, face: 1 };
    slotsX['at-golak'] = { x: ax, y: 200, s: 1.05, face: 2 };
  } else if (kind === 'mandir') {
    for (const x of [24, 376]) back += line(x, 0, x, 30, { sw: 1 }) + path(`M${x - 8} 44q0 -14 8 -14q8 0 8 14Z`, P.mustard, { sw: 1.1 }) + circle(x, 46, 2, P.dark, { sw: 0 });
    back += board(130, 6, 140, 11, o.sign || 'SHRI MANDIR', mix(P.red, P.dark, 0.2), P.yellow, { size: 8 });
    // three shrine alcoves with their silk curtains drawn closed, garlands of marigolds over them
    const curt = [mix(P.red, P.mustard, 0.2), mix(P.orange, P.yellow, 0.3), mix(P.plum, P.red, 0.4)];
    [[70, 0], [200, 1], [330, 2]].forEach(([x, i]) => {
      const w = i === 1 ? 88 : 72, top = i === 1 ? 26 : 44;
      back += rect(x - w / 2 - 6, top, w + 12, 132 - top + 6, mix(P.mustard, P.wood, 0.3), { sw: 1.4 }) + path(`M${x - w / 2} 132V${top + w * 0.45}Q${x - w / 2} ${top + 6} ${x} ${top + 4}Q${x + w / 2} ${top + 6} ${x + w / 2} ${top + w * 0.45}V132Z`, mix(P.mustard, P.yellow, 0.4), { sw: 1.2 });
      back += rect(x - w / 2 + 6, top + w * 0.4, w / 2 - 6, 132 - top - w * 0.4, curt[i], { sw: 1 }) + rect(x, top + w * 0.4, w / 2 - 6, 132 - top - w * 0.4, curt[i], { sw: 1 }) + shade(x - w / 2 + 6, top + w * 0.4, w - 12, 132 - top - w * 0.4, 'vlines', 0.35);
      back += rect(x - w / 2 + 6, top + w * 0.4, w - 12, 5, P.mustard, { sw: 0.8 });
      let gar = '';
      for (let k = 0; k <= 10; k++) { const t = k / 10; gar += circle(x - w / 2 + t * w, top + w * 0.42 + Math.sin(t * Math.PI) * 10, 2.8, k % 2 ? P.orange : P.yellow, { sw: 0.6 }); }
      back += gar;
    });
    back += rect(20, 132, 360, 20, P.white, { sw: 1.3 }) + rect(20, 132, 360, 4, mix(P.red, P.orange, 0.4), { sw: 1 });
    for (const x of [70, 200, 330]) back += pr('offering-plate', x - 22, 132, 1, '') + lamp(x + 18, 132) + pr('flowers', x + 34, 132, 0.8, '');
    back += pr('incense-holder', 120, 132, 0.9, '') + pr('incense-holder', 280, 132, 0.9, '');
    back += rect(0, 152, 400, 20, mix(P.cream, P.gray, 0.4), { sw: 1 }) + shade(0, 152, 400, 20, 'tile', 0.4);
    back += rect(0, FY, 400, 128, floorCol, { sw: 0 }) + line(0, FY, 400, FY, { sw: 1.4 }) + rect(30, 184, 340, 116, 'none', { sw: 1.2, stroke: P.yellow });
    if (o.music) {
      back += rect(300, 186, 34, 16, P.woodDark, { sw: 1.1 }) + rect(302, 188, 30, 4, P.white, { sw: 0.6 }) + shade(302, 193, 30, 8, 'vlines', 0.8);
      back += rect(344, 188, 30, 14, P.wood, { rx: 7, sw: 1.1 }) + line(348, 190, 348, 200, { sw: 0.8 }) + line(370, 190, 370, 200, { sw: 0.8 });
      slotsX.musicians = { x: 320, y: 226, s: 1.15, face: -1 };
    }
    slotsX['at-shrine'] = { x: 200, y: 182, s: 1.0, face: 2 };
  } else {
    // the altar in tiers, a closed shrine cabinet on a lotus base, offerings, the incense urn
    const lac = style === 'lanka' ? P.white : mix(P.red, P.dark, 0.2), gold = P.mustard;
    if (style === 'lanka') {
      back += path('M0 18Q100 36 200 18T400 18', 'none', { sw: 1 });
      for (let i = 0; i < 20; i++) back += poly([[i * 20 + 2, 18 + Math.sin(i / 2) * 2], [i * 20 + 18, 18 + Math.sin(i / 2) * 2], [i * 20 + 10, 32]], [P.blue, P.yellow, P.red, P.white, P.orange][i % 5], { sw: 0.7 });
    } else if (style === 'chinese') {
      for (const x of [50, 350]) { back += line(x, 0, x, 30, { sw: 1 }) + ellipse(x, 46, 17, 16, P.red, { sw: 1.2 }) + rect(x - 9, 28, 18, 4, gold, { sw: 0.8 }) + rect(x - 9, 60, 18, 4, gold, { sw: 0.8 }) + line(x, 64, x, 76, { sw: 1.4, stroke: gold }); c.lit(ellipse(x, 46, 8, 10, '#ff9a6a', { sw: 0, op: 0.5 })); }
    } else back += shade(0, 0, 400, FY, 'checker', 0.18) + rect(0, 0, 400, 14, gold, { sw: 1 });
    back += board(140, style === 'lanka' ? 36 : 6, 120, 11, o.sign || 'BUDDHIST TEMPLE', style === 'thai' ? gold : P.white, style === 'thai' ? INK : mix(P.red, P.dark, 0.2), { size: 7 });
    for (const [x0, w, y] of [[90, 220, 150], [110, 180, 128], [130, 140, 108]]) back += rect(x0, y, w, 22, lac, { sw: 1.3 }) + rect(x0, y, w, 4, gold, { sw: 0.9 });
    back += path(`M${ax - 30} 108Q${ax - 26} 96 ${ax - 16} 100Q${ax - 8} 90 ${ax} 98Q${ax + 8} 90 ${ax + 16} 100Q${ax + 26} 96 ${ax + 30} 108Z`, mix(P.rose, P.mustard, 0.4), { sw: 1.1 });
    back += rect(ax - 24, 34, 48, 64, gold, { sw: 1.4 }) + path(`M${ax - 28} 36Q${ax} 14 ${ax + 28} 36Z`, gold, { sw: 1.3 }) + rect(ax - 18, 44, 18, 48, mix(lac === P.white ? P.red : lac, P.dark, 0.1), { sw: 1 }) + rect(ax, 44, 18, 48, mix(lac === P.white ? P.red : lac, P.dark, 0.1), { sw: 1 }) + circle(ax - 3, 70, 1.6, gold, { sw: 0.5 }) + circle(ax + 3, 70, 1.6, gold, { sw: 0.5 });
    for (const x of [130, 270]) { back += rect(x - 6, 112, 12, 16, P.white, { sw: 0.9, rx: 3 }) + pr('flowers', x, 112, 0.8, ''); }
    for (const x of [150, 250]) for (let k = 0; k < 3; k++) for (let j = 0; j <= k; j++) back += circle(x - k * 4 + j * 8, 125 - (2 - k) * 6, 3.5, P.orange, { sw: 0.7 });
    for (const x of [112, 288]) { back += rect(x - 2, 136, 4, 14, P.red, { sw: 0.8 }); const fl = ellipse(x, 133, 1.6, 3, P.glow, { sw: 0.5 }); back += fl; c.lit(fl); }
    back += path(`M${ax - 16} 172q-2 -14 4 -18h24q6 4 4 18Z`, mix(P.mustard, P.dark, 0.35), { sw: 1.2 }) + rect(ax - 18, 152, 36, 4, mix(P.mustard, P.dark, 0.3), { sw: 1 });
    for (const dx of [-5, 0, 5]) back += line(ax + dx, 152, ax + dx * 1.4, 138, { sw: 0.8 }) + circle(ax + dx * 1.4, 138, 0.9, P.red, { sw: 0 });
    back += path(`M${ax + 2} 136q-5 -8 1 -14q5 -6 0 -14`, 'none', { sw: 0.8, op: 0.45 });
    // the wooden fish drum and the bowl bell on their stands at the right
    back += rect(318, 150, 34, 22, P.woodDark, { sw: 1.1 }) + ellipse(335, 144, 14, 9, mix(P.red, P.dark, 0.3), { sw: 1.1 }) + rect(356, 150, 30, 22, P.woodDark, { sw: 1.1 }) + path('M358 150q13 -14 26 0Z', P.mustard, { sw: 1.1 });
    back += rect(0, FY, 400, 128, floorCol, { sw: 0 }) + shade(0, FY, 400, 128, 'planks', 0.3) + line(0, FY, 400, FY, { sw: 1.4 });
    // rows of round floor cushions
    for (const [y, sc, xs] of [[196, 0.95, [120, 160, 240, 280]], [220, 1.12, [90, 140, 260, 310]], [246, 1.38, [60, 340]]]) for (const x of xs) back += ellipse(x, y - 2, 13 * sc, 4 * sc, style === 'thai' ? P.mustard : mix(P.mustard, P.orange, 0.4), { sw: 1 });
    slotsX['at-altar'] = { x: 200, y: 186, s: 1.0, face: 2 };
    slotsX['at-drum'] = { x: 326, y: 196, s: 1.0, face: 1 };
  }
  // shoes left at the side
  for (let i = 0; i < 4; i++) back += pr('shoes', 12 + (i % 2) * 8, 196 + i * 14, 1, '');
  return { back, front: '', slots: hallSlots(slotsX), crowd: HALL_CROWD };
}
// ---- 7. courthouse: courtroom or corridor ---------------------------------------------------
// opts: layout courtroom|corridor, wood (dark light), wall, motto (courtroom: 'IN GOD WE TRUST'), part (part number sign),
// seal (text round the seal), modern (corridor: glass and pale stone), view (corridor windows)
function courthouse(c) {
  c.noTint = true;
  const r = c.r, o = c.opts, corridor = o.layout === 'corridor';
  const wood = o.wood === 'light' ? mix(P.wood, P.sand, 0.35) : mix(P.woodDark, P.wood, 0.3);
  const wall = o.wall || (corridor ? mix(P.cream, P.sand, 0.35) : mix(P.cream, P.white, 0.3));
  const part = o.part || `PART ${r.int(2, 72)}`;
  const n = crowdOf(c);
  if (corridor) {
    const FY = 212, modern = !!o.modern;
    let back = rect(0, 0, 400, FY, wall, { sw: 0 });
    back += rect(0, 0, 400, 20, modern ? P.white : mix(wall, P.white, 0.4), { sw: 0 }) + line(0, 20, 400, 20, { sw: 1.2 });
    for (const x of [70, 200, 330]) { const gl = modern ? rect(x - 40, 8, 80, 5, '#fffbe6', { rx: 2.5 }) : circle(x, 30, 8, P.glow, { sw: 1 }); back += (modern ? '' : line(x, 20, x, 22, { sw: 1 })) + gl; if (!modern) c.lit(gl); }
    if (modern) back += win(c, 120, 30, 160, 86, o.view || 'plaza', { mull: [0.25, 0.5, 0.75], trans: [], sill: false, sw: 1.8 });
    else for (const x of [140, 214]) back += win(c, x, 34, 46, 72, o.view || 'towers', { arch: true, mull: [0.5], trans: [0.5] });
    // wainscot
    back += rect(0, 140, 400, FY - 140, modern ? mix(P.concrete, P.white, 0.3) : mix(P.gray, P.concrete, 0.5), { sw: 0 }) + shade(0, 140, 400, FY - 140, modern ? 'hlines' : 'cross', 0.25) + rect(0, 136, 400, 5, modern ? P.steel : P.woodDark, { sw: 1 });
    // two courtroom doors with their part signs, calendars taped up beside them
    for (const [x, p2] of [[24, part], [298, `PART ${r.int(2, 72)}`]]) {
      back += rect(x - 6, 52, 90, FY - 52, wood, { sw: 1.5 }) + rect(x, 60, 37, FY - 60, mix(wood, P.dark, 0.1), { sw: 1.2 }) + rect(x + 41, 60, 37, FY - 60, mix(wood, P.dark, 0.1), { sw: 1.2 });
      back += rect(x + 10, 80, 17, 24, mix(P.sky, P.white, 0.3), { sw: 1 }) + rect(x + 51, 80, 17, 24, mix(P.sky, P.white, 0.3), { sw: 1 }) + rect(x + 32, 130, 4, 16, P.mustard, { sw: 0.8 }) + rect(x + 42, 130, 4, 16, P.mustard, { sw: 0.8 });
      back += board(x + 4, 38, 70, 12, p2, P.navy, P.white, { size: 7 });
      back += rect(x + 88, 96, 18, 24, P.white, { sw: 0.8 }) + scribble(r, x + 90, 100, 14, 5, 3.5);
    }
    back += board(130, 120, 140, 12, 'QUIET · COURT IN SESSION', P.white, P.red, { size: 6.5 });
    back += rect(0, FY, 400, 300 - FY, modern ? '#d7d3cb' : '#b9ad94', { sw: 0 }) + shade(0, FY, 400, 88, modern ? 'tile' : 'checker', 0.35) + line(0, FY, 400, FY, { sw: 1.4 });
    // the bench against the wall
    const xs = [146, 182, 218, 254];
    back += chairRow(xs, 236, 1.35, wood, { bench: wood });
    if (!modern) back += rect(360, 214, 30, 24, mix(P.gray, P.steel, 0.4), { sw: 1.1 }) + ellipse(375, 214, 16, 4, P.dark, { sw: 1 });
    const slots = {
      left: { x: 118, y: 280, s: 1.8 }, center: { x: 200, y: 284, s: 1.86 }, right: { x: 282, y: 280, s: 1.8 },
      'back-left': { x: 100, y: 246, s: 1.4 }, 'back-center': { x: 200, y: 250, s: 1.42 }, 'back-right': { x: 300, y: 246, s: 1.4 },
      'bench-1': { x: 146, y: 236, s: 1.35, seat: true, face: 0 }, 'bench-2': { x: 182, y: 236, s: 1.35, seat: true, face: 0 }, 'bench-3': { x: 218, y: 236, s: 1.35, seat: true, face: 0 }, 'bench-4': { x: 254, y: 236, s: 1.35, seat: true, face: 0 },
      'in-doorway': { x: 63, y: FY + 2, s: 1.2, face: 0 }, officer: { x: 340, y: 244, s: 1.42, face: -1 },
    };
    return { back, front: '', slots, crowd: [{ x: 60, y: 222, s: 1.24 }, { x: 336, y: 224, s: 1.26 }, { x: 182, y: 236, s: 1.35, seat: true }, { x: 254, y: 236, s: 1.35, seat: true }, { x: 30, y: 250, s: 1.45 }, { x: 370, y: 254, s: 1.48 }, { x: 150, y: 266, s: 1.65 }, { x: 250, y: 268, s: 1.68 }, { x: 380, y: 292, s: 1.92 }] };
  }
  // courtroom from the gallery: the bench, flags, witness box, clerk, counsel tables, the bar
  let back = rect(0, 0, 400, 300, wall, { sw: 0 });
  back += rect(0, 0, 400, 16, mix(wall, P.white, 0.4), { sw: 1 }) + rect(0, 88, 400, 108, wood, { sw: 1.2 }) + shade(0, 92, 400, 104, 'vlines', 0.25);
  for (let x = 10; x < 400; x += 56) back += rect(x, 96, 46, 40, 'none', { sw: 0.9, stroke: mix(wood, INK, 0.3) });
  for (const x of [26, 344]) back += win(c, x, 22, 30, 56, o.view || 'towers', { mull: [0.5], trans: [0.5], sill: false });
  if (o.motto !== false) back += text(200, 34, o.motto || 'IN GOD WE TRUST', { size: 10, fill: mix(P.mustard, P.dark, 0.3), ls: 2 });
  back += circle(200, 60, 15, mix(P.mustard, P.cream, 0.4), { sw: 1.3 }) + circle(200, 60, 10, 'none', { sw: 0.8 }) + text(200, 63, o.seal || 'COURT', { size: 5 });
  // judge's chair and bench
  back += rect(184, 78, 32, 46, mix(P.dark, P.red, 0.15), { rx: 6, sw: 1.3 }) + rect(120, 120, 160, 8, mix(wood, P.cream, 0.25), { sw: 1.3 }) + rect(126, 128, 148, 68, mix(wood, P.dark, 0.15), { sw: 1.3 }) + shade(126, 132, 148, 64, 'planks', 0.3);
  back += rect(170, 112, 4, 8, P.dark, { sw: 0.6 }) + ellipse(172, 111, 6, 2.5, P.dark, { sw: 0.8 });
  back += board(160, 140, 80, 12, part, P.navy, P.white, { size: 6.5 });
  // flags on poles
  back += line(102, 196, 102, 52, { sw: 2, stroke: P.mustard }) + circle(102, 50, 3, P.mustard, { sw: 0.8 });
  for (let i = 0; i < 7; i++) back += rect(104, 56 + i * 5, 30, 5, i % 2 ? P.white : P.red, { sw: 0 });
  back += rect(104, 56, 13, 15, P.navy, { sw: 0 }) + rect(104, 56, 30, 35, 'none', { sw: 1 });
  back += line(298, 196, 298, 52, { sw: 2, stroke: P.mustard }) + circle(298, 50, 3, P.mustard, { sw: 0.8 }) + rect(266, 56, 30, 35, mix(P.navy, P.blue, 0.4), { sw: 1 }) + ellipse(281, 73, 7, 9, mix(P.sky, P.cream, 0.4), { sw: 0.6 });
  // witness box at the right, clerk's desk at the left
  back += rect(300, 150, 60, 46, mix(wood, P.cream, 0.1), { sw: 1.3 }) + rect(298, 146, 64, 5, mix(wood, P.cream, 0.3), { sw: 1.1 }) + line(330, 146, 330, 132, { sw: 1 }) + rect(326, 128, 8, 5, P.dark, { sw: 0.8 });
  back += rect(30, 160, 70, 36, mix(wood, P.cream, 0.1), { sw: 1.3 }) + rect(28, 156, 74, 5, mix(wood, P.cream, 0.3), { sw: 1.1 }) + rect(64, 142, 20, 14, P.dark, { rx: 1, sw: 0.9 }) + rect(66, 144, 16, 9, '#bfe3ea', { sw: 0 });
  back += rect(0, 196, 400, 104, mix(P.red, P.dark, 0.45), { sw: 0 }) + shade(0, 196, 400, 104, 'dots', 0.25) + line(0, 196, 400, 196, { sw: 1.4 });
  // counsel tables with their chairs, the lectern
  const CY = 218, CS = 1.15, ctop = CY - 46 * CS + 6;
  back += table(40, 170, ctop - 10, 206, wood, { apronH: 8 }) + table(230, 360, ctop - 10, 206, wood, { apronH: 8 });
  back += pr('file-folder', 80, ctop - 10, 1, '') + pr('legal-pad', 300, ctop - 10, 1, '') + pr('laptop', 130, ctop - 10, 1, '');
  for (const x of [110, 290]) back += chairBack(x, CY, CS, mix(P.dark, P.red, 0.1), P.dark);
  back += path(`M188 ${CY + 6}l4 -40h16l4 40Z`, wood, { sw: 1.2 }) + rect(184, CY - 38, 32, 6, mix(wood, P.cream, 0.3), { sw: 1.1 });
  // the bar: rail and balusters with a swing gate in the middle
  back += rect(0, 232, 400, 6, wood, { sw: 1.3 });
  for (let x = 6; x < 400; x += 12) if (x < 180 || x > 220) back += rect(x, 238, 5, 22, mix(wood, P.cream, 0.2), { sw: 0.8 });
  back += rect(180, 238, 40, 6, wood, { sw: 1 }) + line(180, 244, 180, 262, { sw: 1.3 }) + line(220, 244, 220, 262, { sw: 1.3 });
  // gallery benches: one in back with ambient spectators, the nearest in front
  const GY = 268, GS = 1.48;
  if (amb(c)) for (const x of [[], [40], [40, 350], [40, 330, 370, 170]][n]) back += person(c.extra(), { x, y: GY, s: GS, pose: 'sit', face: 2, arm: 'lap', arm2: 'lap' });
  back += seatRow(GY, GS, [[-10, 176], [224, 410]], 'pew', wood);
  const front = seatRow(300, 1.75, [[-10, 160], [240, 410]], 'pew', wood);
  const gcut = Math.round(GY - 40 * GS + 1);
  const slots = {
    left: { x: 112, y: 286, s: 1.8 }, center: { x: 200, y: 288, s: 1.86 }, right: { x: 288, y: 286, s: 1.8 },
    'back-left': { x: 140, y: 226, s: 1.25 }, 'back-center': { x: 200, y: 246, s: 1.36 }, 'back-right': { x: 262, y: 226, s: 1.25 },
    judge: { x: 200, y: 152, s: 0.9, seat: true, cut: 121, face: 0 }, witness: { x: 322, y: 178, s: 0.95, seat: true, cut: 147, face: -1 },
    clerk: { x: 66, y: 186, s: 0.95, seat: true, cut: 157, face: 0 },
    'counsel-l': { x: 110, y: CY, s: CS, seat: true, cut: Math.round(CY - 52 * CS + 1), face: 2 }, 'counsel-r': { x: 290, y: CY, s: CS, seat: true, cut: Math.round(CY - 52 * CS + 1), face: 2 },
    lectern: { x: 200, y: CY - 2, s: 1.12, face: 2 }, officer: { x: 372, y: 228, s: 1.25, face: -1 },
    'gallery-l': { x: 128, y: GY, s: GS, seat: true, cut: gcut, face: 2 }, 'gallery-r': { x: 272, y: GY, s: GS, seat: true, cut: gcut, face: 2 },
    'front-bench-l': { x: 100, y: 300, s: 1.75, seat: true, face: 2 }, 'front-bench-r': { x: 300, y: 300, s: 1.75, seat: true, face: 2 },
  };
  return { back, front, slots, crowd: [{ x: 360, y: 214, s: 1.12 }, { x: 30, y: 214, s: 1.12 }, { x: 200, y: 270, s: 1.5 }, { x: 36, y: 300, s: 1.75, seat: true }, { x: 364, y: 300, s: 1.75, seat: true }, { x: 214, y: 296, s: 1.9 }, { x: 384, y: 282, s: 1.8 }, { x: 16, y: 284, s: 1.8 }] };
}

// ---- waiting rooms: linked chairs, a front pair at each side ------------------------------------
function waitRoom(c, col, FY) {
  const r = c.r;
  const mid = [96, 134, 172, 228, 266, 304], MY = 246, MS = 1.36;
  let back = chairRow(mid.slice(0, 3), MY, MS, col) + chairRow(mid.slice(3), MY, MS, col);
  back += chairRow([42, 80], 298, 1.85, col) + chairRow([320, 358], 298, 1.85, col);
  back += rect(r.int(140, 260), 292, 8, 4, P.white, { sw: 0.7, tf: `rotate(${r.int(-30, 30)} 200 294)` });
  const slots = {
    left: { x: 130, y: 280, s: 1.8 }, center: { x: 200, y: 286, s: 1.86 }, right: { x: 270, y: 280, s: 1.8 },
    'back-left': { x: 40, y: FY + 28, s: 1.35 }, 'back-center': { x: 200, y: FY + 32, s: 1.36 }, 'back-right': { x: 362, y: FY + 28, s: 1.35 },
    'front-l': { x: 80, y: 298, s: 1.85, seat: true, face: 0 }, 'front-r': { x: 320, y: 298, s: 1.85, seat: true, face: 0 },
  };
  mid.forEach((x, i) => { slots[`seat-${i + 1}`] = { x, y: MY, s: MS, seat: true, face: 0 }; });
  const crowd = [{ x: 150, y: FY + 18, s: 1.25 }, { x: 250, y: FY + 18, s: 1.25 }, { x: 134, y: MY, s: MS, seat: true }, { x: 266, y: MY, s: MS, seat: true }, { x: 96, y: MY, s: MS, seat: true }, { x: 304, y: MY, s: MS, seat: true }, { x: 42, y: 298, s: 1.85, seat: true }, { x: 358, y: 298, s: 1.85, seat: true }, { x: 200, y: 262, s: 1.6 }];
  return { back, slots, crowd };
}
// a television on a bracket showing the news
function tvSet(c, x, y, w, h) {
  const r = c.r;
  let scr = rect(x + 3, y + 3, w - 6, h - 6, r.pick(['#3f6c9c', '#2d3c58', '#5c8a5a']), { sw: 0 }) + rect(x + w * 0.35, y + h * 0.3, w * 0.3, h * 0.5, P.navy, { sw: 0, rx: 3 }) + circle(x + w / 2, y + h * 0.3, h * 0.14, mix(P.rust, P.sand, 0.5), { sw: 0 });
  scr += rect(x + 3, y + h - 12, w - 6, 8, P.red, { sw: 0 }) + text(x + 6, y + h - 6, r.pick(['WEATHER', 'TRAFFIC', 'LOCAL NEWS', 'GAME SHOW']), { size: 5, fill: P.white, anchor: 'start' });
  return line(x + w / 2, y - 8, x + w / 2, y, { sw: 2.4 }) + rect(x, y, w, h, '#1e1c1a', { rx: 2 }) + scr;
}

// ---- 8. government service office ------------------------------------------------------------
// opts: kind dmv|ssa|hra|idnyc|workforce, sign (the big wall sign), windows (count 3–6), palette (chair colour),
// wall, guard (true: a guard desk with the metal detector), lang (signs: 'multi')
function serviceOffice(c) {
  c.noTint = true;
  const r = c.r, o = c.opts, kind = o.kind || 'dmv', FY = 208;
  const wall = o.wall || { dmv: '#dcdccf', ssa: '#d9dde0', hra: '#e3dcc6', idnyc: '#dfe6e8', workforce: '#e6e0d0' }[kind];
  const col = o.palette || { dmv: P.blue, ssa: P.slate, hra: P.orange, idnyc: P.teal, workforce: P.navy }[kind];
  const sign = o.sign || { dmv: 'MOTOR VEHICLES · LICENSES · REGISTRATIONS', ssa: 'SOCIAL SECURITY · CHECK IN AT THE KIOSK', hra: 'SNAP · CASH ASSISTANCE · MEDICAID', idnyc: 'IDNYC ENROLLMENT CENTER', workforce: 'WORKFORCE CAREER CENTER' }[kind];
  let back = room(c, { wall, floor: '#cfc8b4', FY, fpat: 'tile' });
  back += board(60, 26, 280, 14, sign, P.navy, P.white, { size: 8.5 });
  // the windows along the back counter, clerks behind some of them
  const nw = Math.max(3, Math.min(6, o.windows || 5)), x0 = 40, x1 = 360, ww = (x1 - x0) / nw, CT = 168;
  back += rect(x0 - 6, 92, x1 - x0 + 12, CT - 92, mix(wall, P.dark, 0.15), { sw: 1.3 });
  const clerkAt = [];
  for (let i = 0; i < nw; i++) {
    const wx = x0 + i * ww;
    if (amb(c) && r.chance(0.55) && i !== Math.floor(nw / 2)) { clerkAt.push(i); back += c.clip(rect(0, 0, 400, CT, '#fff', { sw: 0 }), person(c.extra(), { x: wx + ww / 2, y: 206, s: 1.15, face: 0, arm: 'fwd', arm2: 'fwd' })); }
    back += rect(wx + 3, 104, ww - 6, CT - 108, '#d6ecef', { sw: 1.1, op: 0.35 }) + rect(wx + 3, 104, ww - 6, CT - 108, 'none', { sw: 1.2 }) + rect(wx + ww / 2 - 9, CT - 8, 18, 4, P.steel, { sw: 0.7 });
    back += rect(wx + ww / 2 - 9, 94, 18, 9, P.dark, { sw: 0.9 }) + text(wx + ww / 2, 101.5, String(i + 1), { size: 7.5, fill: P.white });
    back += line(wx + 8, 112, wx + 18, 124, { sw: 1, stroke: P.white, op: 0.7 });
  }
  back += rect(x0 - 10, CT, x1 - x0 + 20, 6, mix(P.concrete, P.white, 0.3), { sw: 1.3 }) + rect(x0 - 8, CT + 6, x1 - x0 + 16, FY - CT - 6, mix(wall, P.slate, 0.35), { sw: 1.3 });
  for (let i = 0; i < nw; i++) back += rect(x0 + i * ww + 6, CT + 12, ww - 12, 10, P.white, { sw: 0.6, op: 0.6 });
  // the now-serving board, the kiosk, the clock
  const lit = text(182, 70, `${r.pick(['A', 'B', 'C', 'R', 'D'])}${r.int(10, 199)}`, { size: 15, fill: '#ff7a5a', font: 'monospace', weight: 700 }) + text(246, 70, String(r.int(1, nw)), { size: 15, fill: '#ff7a5a', font: 'monospace', weight: 700 });
  back += rect(150, 46, 110, 32, '#1e1c1a', { rx: 2 }) + text(182, 55, 'NOW SERVING', { size: 5, fill: P.cream }) + text(246, 55, 'WINDOW', { size: 5, fill: P.cream }) + lit; c.lit(lit);
  back += clock(c, 300, 60, 11) + board(320, 48, 60, 22, o.lang === 'multi' ? 'TAKE A NUMBER · TOME UN NÚMERO' : 'NO CELL PHONE CALLS', P.yellow, INK, { size: 4.4 });
  back += rect(10, 120, 24, 60, P.white, { sw: 1.2 }) + rect(13, 124, 18, 14, '#bfe3ea', { sw: 0.7 }) + rect(14, 144, 16, 4, P.dark, { sw: 0.6 }) + rect(8, 180, 28, FY - 180 + 22, P.steel, { sw: 1.2 }) + board(6, 106, 32, 10, 'START HERE', P.red, P.white, { size: 5 });
  // per kind: a photo station, a document drop box, computers, or a guard desk
  if (kind === 'dmv' || kind === 'idnyc') back += rect(366, 100, 30, 70, P.blue, { sw: 1.1 }) + rect(372, 184, 18, 6, P.dark, { sw: 0.8 }) + line(381, 190, 381, 214, { sw: 1.4 }) + board(362, 88, 38, 10, 'PHOTO', P.white, INK, { size: 5.5 });
  if (kind === 'dmv') back += board(60, 46, 80, 32, 'HAVE YOUR DOCUMENTS READY', P.white, P.navy, { size: 5 });
  if (kind === 'hra') back += rect(368, 150, 26, 58, P.blue, { sw: 1.2 }) + rect(372, 160, 18, 3, INK, { sw: 0 }) + text(381, 176, 'DROP', { size: 4.6, fill: P.white }) + text(381, 183, 'BOX', { size: 4.6, fill: P.white }) + flyers(r, 60, 50, 80, 30, 'SE HABLA ESPAÑOL · 我们说中文');
  if (kind === 'workforce') for (const x of [60, 100]) back += rect(x, 52, 32, 22, P.dark, { rx: 1.5 }) + rect(x + 2, 54, 28, 16, '#bfe3ea', { sw: 0 });
  if (kind === 'ssa' || o.guard) back += rect(364, 196, 34, 30, P.woodDark, { sw: 1.2 }) + rect(362, 192, 38, 5, P.wood, { sw: 1 }) + rect(350, 120, 6, 104, P.steel, { sw: 1 }) + rect(390, 120, 6, 104, P.steel, { sw: 1 }) + rect(350, 116, 46, 8, P.steel, { sw: 1 });
  const w = waitRoom(c, col, FY);
  back += w.back;
  const slots = { ...w.slots, 'at-window': { x: x0 + ww * 1.5, y: 214, s: 1.2, face: 2 }, 'behind-window': { x: x0 + ww * Math.floor(nw / 2) + ww / 2, y: 206, s: 1.15, cut: CT, face: 0 }, 'at-kiosk': { x: 46, y: 232, s: 1.3, face: -1 } };
  if (kind === 'ssa' || o.guard) slots.guard = { x: 372, y: 250, s: 1.45, face: -1 };
  return { back, front: '', slots, crowd: w.crowd };
}

// ---- 9. clinic waiting room -----------------------------------------------------------------
// opts: kind health|er|pediatric|urgent|dental, sign, palette (chairs), wall, lang ('es'|'zh'|null), wheelchair (er: true)
function clinic(c) {
  c.noTint = true;
  const r = c.r, o = c.opts, kind = o.kind || 'health', FY = 208;
  const wall = o.wall || { health: '#e8e4d4', er: '#dfe6e2', pediatric: '#f1ead2', urgent: '#e4e6e8', dental: '#e2ecea' }[kind];
  const col = o.palette || { health: P.teal, er: P.blue, pediatric: P.yellow, urgent: P.slate, dental: P.sea }[kind];
  let back = room(c, { wall, floor: kind === 'pediatric' ? '#d5cdb4' : '#cfd0c8', FY });
  if (kind === 'pediatric') for (let i = 0; i < 9; i++) back += circle(30 + i * 44, 50 + (i % 3) * 26, 10 + (i % 2) * 6, [P.red, P.yellow, P.blue, P.green, P.orange, P.teal][i % 6], { sw: 1, op: 0.6 });
  back += board(30, 28, 140, 13, o.sign || { health: 'COMMUNITY HEALTH CENTER', er: 'EMERGENCY', pediatric: 'PEDIATRICS', urgent: 'URGENT CARE · WALK-INS', dental: 'DENTAL CLINIC' }[kind], kind === 'er' ? P.red : P.navy, P.white, { size: 8 });
  // check-in window with plexiglass and the receptionist
  back += rect(20, 74, 150, 8, P.gray, { sw: 1.3 });
  if (amb(c)) back += c.clip(rect(0, 0, 400, 168, '#fff', { sw: 0 }), person({ ...c.extra(), top: kind === 'er' ? P.sea : r.pick([P.navy, P.plum, P.white, P.slate]) }, { x: 50, y: 208, s: 1.2, face: 0, arm: 'fwd', arm2: 'fwd' }));
  back += rect(24, 82, 70, 86, P.sky, { sw: 1.2, op: 0.3 }) + rect(96, 82, 70, 86, P.sky, { sw: 1.2, op: 0.3 }) + rect(24, 82, 142, 86, 'none', { sw: 1.4 }) + rect(120, 112, 30, 22, P.dark, { rx: 1.5 }) + rect(123, 115, 24, 15, '#bfe3ea', { sw: 0 });
  back += rect(18, 168, 154, 7, mix(P.wood, P.cream, 0.3), { sw: 1.2 }) + rect(22, 175, 146, FY - 175, mix(wall, P.wood, 0.5), { sw: 1.3 });
  back += board(40, 60, 100, 11, kind === 'er' ? 'TRIAGE' : o.lang === 'es' ? 'CHECK IN · REGISTRO' : o.lang === 'zh' ? 'CHECK IN · 登记' : 'CHECK IN', kind === 'er' ? P.red : P.teal, P.white, { size: 7 });
  back += rect(130, 172, 22, 26, P.wood, { rx: 1.5 }) + rect(132, 176, 18, 20, P.white, { sw: 0.7 }) + scribble(r, 134, 180, 14, 4, 4) + pr('hand-sanitizer', 40, 168, 0.9, '');
  // posters, clock, television, water cooler
  back += rect(190, 50, 40, 52, P.white, { sw: 1 }) + text(210, 62, kind === 'dental' ? 'BRUSH' : 'FLU SHOTS', { size: 5.2, fill: P.blue }) + text(210, 70, kind === 'dental' ? 'TWICE A DAY' : 'AVAILABLE', { size: 4.4 }) + rect(200, 76, 20, 20, P.sky, { sw: 0.7 });
  back += rect(236, 60, 34, 40, P.yellow, { sw: 1 }) + text(253, 74, 'PLEASE', { size: 4.6 }) + text(253, 81, 'SILENCE', { size: 4.6 }) + text(253, 88, 'PHONES', { size: 4.6 });
  back += clock(c, 210, 128, 11);
  if (kind === 'er') {
    back += win(c, 330, 50, 66, 158, 'avenue', { mull: [0.5], trans: [], sill: false, sw: 2.4 }) + board(334, 36, 58, 10, 'AMBULANCE ENTRANCE', P.red, P.white, { size: 4.5 });
    if (o.wheelchair !== false) back += pr('wheelchair', 290, 226, 1.25, circle(290, 216, 10, 'none', { sw: 2 }));
  } else {
    back += tvSet(c, 288, 44, 80, 50) + rect(372, 140, 22, 58, P.white, { rx: 2 }) + rect(374, 118, 18, 24, P.sky, { rx: 4, op: 0.7 }) + rect(378, 150, 10, 6, P.blue, { sw: 0.8 });
    back += rect(290, 110, 64, FY - 110, mix(wall, P.slate, 0.25), { sw: 1.4 }) + rect(296, 116, 52, FY - 116, mix(wall, P.wood, 0.3), { sw: 1.2 }) + rect(340, 160, 4, 14, P.steel, { sw: 0.8 }) + board(300, 124, 44, 9, 'PATIENTS ONLY', P.white, P.red, { size: 4.6 });
  }
  if (kind === 'pediatric') back += rect(236, 196, 46, 16, P.red, { sw: 1.1 }) + capsule([[242, 196], [250, 170], [268, 178], [276, 196]], 2, P.blue) + circle(252, 176, 3, P.yellow, { sw: 0.7 }) + circle(266, 180, 3, P.green, { sw: 0.7 });
  const w = waitRoom(c, col, FY);
  back += w.back;
  const slots = { ...w.slots, 'at-checkin': { x: 110, y: 222, s: 1.24, face: 2 }, receptionist: { x: 100, y: 208, s: 1.2, cut: 168, face: 0 }, 'in-doorway': kind === 'er' ? { x: 362, y: 212, s: 1.22, face: -1 } : { x: 322, y: 210, s: 1.2, face: 0 } };
  return { back, front: '', slots, crowd: w.crowd };
}
// ---- 10. post office lobby --------------------------------------------------------------------
// opts: variant grand|station|contract, sign (station name), windows (2–5), closed (indexes of closed windows),
// mural (grand: a band of plain colour panels), lang ('multi')
function postOffice(c) {
  c.noTint = true;
  const r = c.r, o = c.opts, v = o.variant || 'station', FY = 210, grand = v === 'grand', contract = v === 'contract';
  const wall = o.wall || { grand: mix(P.cream, P.sand, 0.4), station: '#dfe3dc', contract: mix(P.cream, P.white, 0.3) }[v];
  let back = room(c, { wall, floor: grand ? mix(P.concrete, P.sand, 0.3) : '#cfcab8', FY, fpat: grand ? 'checker' : 'tile', ceil: grand ? 'none' : 'drop' });
  if (grand) {
    back += rect(0, 0, 400, 26, mix(P.cream, P.mustard, 0.25), { sw: 1.2 }) + shade(0, 0, 400, 26, 'tile', 0.4);
    for (const x of [120, 280]) { back += line(x, 26, x, 40, { sw: 1 }) + rect(x - 14, 40, 28, 4, P.mustard, { sw: 0.8 }); for (const dx of [-10, 0, 10]) { const b = circle(x + dx, 47, 2.6, P.glow, { sw: 0.6 }); back += b; c.lit(b); } }
    back += rect(0, 120, 400, FY - 120, mix(P.gray, P.cream, 0.4), { sw: 0 }) + shade(0, 120, 400, FY - 120, 'cross', 0.15);
    if (o.mural !== false) { back += rect(98, 30, 204, 34, P.cream, { sw: 1.2 }); [P.sage, P.sky, P.rust, P.mustard, P.slate, P.sand].forEach((cc, i) => { back += rect(100 + i * 33.3, 32, 33.3, 30, mix(cc, P.cream, 0.25), { sw: 0.5 }); }); back += path('M100 54Q150 40 200 52T300 46', 'none', { sw: 1, op: 0.5 }); }
  }
  back += board(grand ? 120 : 110, grand ? 68 : 28, grand ? 160 : 180, 13, o.sign || 'POST OFFICE', grand ? mix(P.navy, P.dark, 0.2) : P.navy, P.white, { size: 8 });
  // the counter with its windows
  const nw = Math.max(1, Math.min(5, o.windows || (contract ? 1 : 4)));
  const cx0 = contract ? 230 : 110, cx1 = contract ? 330 : 370, ww = (cx1 - cx0) / nw, CT = 166, closed = o.closed || [nw - 1];
  back += rect(cx0 - 4, 88, cx1 - cx0 + 8, CT - 88, grand ? mix(P.wood, P.dark, 0.25) : mix(wall, P.slate, 0.3), { sw: 1.3 });
  for (let i = 0; i < nw; i++) {
    const wx = cx0 + i * ww, shut = closed.includes(i) && nw > 1;
    if (!shut && amb(c) && i !== 1 && r.chance(0.7)) back += c.clip(rect(0, 0, 400, CT, '#fff', { sw: 0 }), person({ ...c.extra(), top: P.navy }, { x: wx + ww / 2, y: 204, s: 1.12, face: 0, arm: 'fwd', arm2: 'fwd' }));
    back += rect(wx + 4, 98, ww - 8, CT - 100, shut ? mix(P.gray, P.white, 0.3) : '#d6ecef', { sw: 1.1, op: shut ? 1 : 0.35 }) + rect(wx + 4, 98, ww - 8, CT - 100, 'none', { sw: 1.2 });
    if (grand) for (let x = wx + 8; x < wx + ww - 6; x += 6) back += line(x, 98, x, 122, { sw: 0.9, stroke: P.mustard });
    if (shut) back += board(wx + ww / 2 - 18, 126, 36, 12, 'CLOSED', P.white, P.red, { size: 5.5 });
    back += rect(wx + ww / 2 - 7, 90, 14, 8, P.dark, { sw: 0.8 }) + text(wx + ww / 2, 96.5, String(i + 1), { size: 6, fill: P.white });
  }
  back += rect(cx0 - 8, CT, cx1 - cx0 + 16, 6, grand ? mix(P.gray, P.white, 0.3) : mix(P.wood, P.cream, 0.3), { sw: 1.3 }) + rect(cx0 - 6, CT + 6, cx1 - cx0 + 12, FY - CT - 6, grand ? mix(P.woodDark, P.dark, 0.2) : P.navy, { sw: 1.3 });
  back += rect(cx0 + ww / 2 - 10, CT - 4, 20, 4, P.steel, { sw: 0.8 });
  // stamp posters, the PO boxes (or card racks in a contract station), the forms desk
  for (const [x, y] of contract ? [[340, 60], [366, 60]] : [[30, 30], [56, 30]]) { back += rect(x, y, 22, 28, P.white, { sw: 1 }) + rect(x + 3, y + 3, 16, 18, r.pick([P.red, P.blue, P.green, P.mustard]), { sw: 0.6 }); for (let k = 0; k < 6; k++) back += circle(x + 2 + k * 3.6, y, 1, wall, { sw: 0 }); }
  if (contract) {
    back += board(90, 46, 120, 12, o.shop || 'STATIONERY · CARDS · COPIES', P.red, P.white, { size: 6.5 });
    for (let j = 0; j < 4; j++) for (let i = 0; i < 9; i++) back += rect(20 + i * 20, 70 + j * 32, 16, 24, r.pick([P.white, P.rose, P.sky, P.yellow, P.sage, P.pink]), { sw: 0.7 }) + rect(23 + i * 20, 74 + j * 32, 10, 3, r.pick([P.red, P.blue, P.mustard]), { sw: 0 });
    back += rect(14, 196, 190, 14, P.wood, { sw: 1 });
  } else {
    back += rect(-4, 66, 100, FY - 66, mix(P.mustard, P.wood, 0.35), { sw: 1.4 });
    for (let j = 0; j < 9; j++) for (let i = 0; i < 6; i++) { const bx = 1 + i * 15.5, by = 70 + j * 15.2; back += rect(bx, by, 13, 12.6, mix(P.mustard, P.cream, 0.2), { sw: 0.7 }) + rect(bx + 2, by + 2, 6, 3, mix(P.mustard, P.dark, 0.3), { sw: 0 }) + circle(bx + 10, by + 8, 1, INK, { sw: 0 }); }
  }
  back += rect(306, 196, 90, 6, mix(P.wood, P.cream, 0.2), { sw: 1.2 }) + rect(312, 202, 6, 34, P.woodDark, { sw: 1 }) + rect(384, 202, 6, 34, P.woodDark, { sw: 1 }) + rect(320, 190, 22, 6, P.white, { sw: 0.7 }) + rect(350, 188, 22, 8, P.yellow, { sw: 0.7 }) + path('M336 196q4 8 10 4', 'none', { sw: 0.7 });
  back += clock(c, contract ? 260 : 340, contract ? 62 : 52, 11);
  // the queue: belted stanchions and a WAIT HERE sign
  const post = (x, y, s) => rect(x - 1.6 * s, y - 28 * s, 3.2 * s, 28 * s, P.steel, { sw: 0.8 }) + ellipse(x, y, 6 * s, 2 * s, P.dark, { sw: 0.8 }) + circle(x, y - 28 * s, 2.2 * s, P.steel, { sw: 0.8 });
  const posts = contract ? [[150, 232, 1.3], [210, 232, 1.3]] : [[120, 236, 1.35], [190, 236, 1.35], [250, 236, 1.35], [160, 266, 1.6], [230, 266, 1.6]];
  for (let i = 0; i < posts.length - 1; i++) { const [a, b] = [posts[i], posts[i + 1]]; if (Math.abs(a[1] - b[1]) < 2) back += line(a[0], a[1] - 22 * a[2], b[0], b[1] - 22 * b[2], { sw: 2.2, stroke: P.navy }); }
  for (const p2 of posts) back += post(...p2);
  back += board(contract ? 160 : 126, contract ? 186 : 182, 40, 13, o.lang === 'multi' ? 'WAIT HERE · ESPERE' : 'WAIT HERE', P.yellow, INK, { size: 5 }) + line(contract ? 180 : 146, contract ? 199 : 195, contract ? 180 : 146, contract ? 228 : 232, { sw: 1.4 });
  const w1 = cx0 + ww / 2;
  return {
    back, front: '',
    slots: {
      left: { x: 112, y: 282, s: 1.82 }, center: { x: 200, y: 286, s: 1.86 }, right: { x: 288, y: 282, s: 1.82 },
      'back-left': { x: 62, y: 240, s: 1.38 }, 'back-center': { x: 200, y: 246, s: 1.4 }, 'back-right': { x: 300, y: 240, s: 1.38 },
      'at-counter': { x: w1, y: 216, s: 1.22, face: 2 }, 'behind-counter': { x: cx0 + ww * (nw > 1 ? 1.5 : 0.5), y: 204, s: 1.12, cut: CT, face: 0 },
      'line-1': { x: 150, y: 250, s: 1.45, face: 1 }, 'line-2': { x: 220, y: 254, s: 1.5, face: 1 }, 'line-3': { x: 196, y: 280, s: 1.78, face: -1 },
      'po-boxes': { x: 48, y: 252, s: 1.45, face: -1 }, 'forms-desk': { x: 330, y: 250, s: 1.45, face: 1 },
    },
    crowd: [{ x: w1 + ww, y: 214, s: 1.2 }, { x: 260, y: 232, s: 1.3 }, { x: 120, y: 246, s: 1.42 }, { x: 186, y: 250, s: 1.45 }, { x: 250, y: 254, s: 1.5 }, { x: 30, y: 262, s: 1.6 }, { x: 370, y: 264, s: 1.6 }, { x: 140, y: 280, s: 1.78 }, { x: 260, y: 284, s: 1.82 }],
  };
}

// ---- 11. community or senior center room --------------------------------------------------
// opts: kind bingo|class|meeting|pantry|polling, sign, wall, board (class: whiteboard lines 'a|b|c'), banner (meeting),
// lunch (bingo: today's lunch), lang ('es'|'zh'|'multi')
function communityRoom(c) {
  c.noTint = true;
  const r = c.r, o = c.opts, kind = o.kind || 'bingo', n = crowdOf(c), gym = kind === 'polling', FY = gym ? 214 : 206;
  const wall = o.wall || { bingo: mix(P.sage, P.cream, 0.55), class: mix(P.sky, P.cream, 0.55), meeting: mix(P.cream, P.sand, 0.4), pantry: mix(P.yellow, P.cream, 0.6), polling: mix(P.cream, P.white, 0.3) }[kind];
  let back = room(c, { wall, floor: gym ? mix(P.wood, P.sand, 0.35) : '#cbc5b0', FY, fpat: gym ? 'planks' : 'tile', ceil: gym ? 'none' : 'drop', wpat: gym ? null : 'brick', wop: 0.2 });
  const sign = o.sign || { bingo: 'SENIOR CENTER', class: 'COMMUNITY CENTER · ADULT LEARNING', meeting: 'COMMUNITY BOARD PUBLIC MEETING', pantry: 'FOOD PANTRY · TUES & THURS', polling: 'VOTE HERE · POLL SITE' }[kind];
  const slotsX = {};
  if (gym) {
    back += rect(0, 0, 400, 16, P.white, { sw: 1 });
    for (const x of [30, 140, 250, 360]) back += win(c, x - 20, 22, 40, 36, 'avenue', { mull: [0.5], trans: [0.5], sill: false }) + shade(x - 20, 22, 40, 36, 'cross', 0.6);
    back += rect(0, 150, 400, FY - 150, mix(P.blue, P.white, 0.45), { sw: 1 }) + rect(170, 64, 60, 40, P.white, { sw: 1.3 }) + rect(190, 80, 20, 16, 'none', { sw: 1.2, stroke: P.red }) + line(200, 104, 200, 116, { sw: 2 }) + ellipse(200, 116, 10, 3, 'none', { sw: 1.6, stroke: P.orange });
  }
  back += board(110, gym ? 128 : 28, 180, 14, sign, gym ? P.red : P.navy, P.white, { size: 8.5 });
  // per kind, the back wall feature
  if (kind === 'bingo') {
    back += rect(120, 50, 160, 72, P.dark, { sw: 1.4 });
    'BINGO'.split('').forEach((L, i) => { back += text(130, 62 + i * 13.5, L, { size: 9, fill: P.yellow, weight: 700 }); for (let k = 0; k < 15; k++) { const on = r.chance(0.3), cell = circle(142 + k * 9, 59 + i * 13.5, 3.4, on ? '#ff7a5a' : '#5a534c', { sw: 0.5 }); back += cell; if (on) c.lit(cell); } });
    back += rect(30, 50, 70, 60, P.white, { sw: 1.1 }) + text(65, 62, 'TODAY\'S LUNCH', { size: 5.5, fill: P.red }) + text(65, 74, o.lunch || 'BAKED CHICKEN', { size: fit(o.lunch || 'BAKED CHICKEN', 62, 6) }) + scribble(r, 36, 84, 58, 4, 5);
    back += clock(c, 330, 70, 12) + rect(300, 96, 70, 40, P.cork || mix(P.wood, P.sand, 0.5), { sw: 1 }) + flyers(r, 300, 96, 70, 40);
  } else if (kind === 'class') {
    back += rect(90, 50, 220, 90, P.white, { sw: 1.4 }) + rect(86, 140, 228, 5, P.steel, { sw: 1 });
    const lines = String(o.board || 'ESL LEVEL 2|Where do you live?|I live in ______.|homework: p. 34').split('|');
    lines.forEach((l, i) => { back += text(106, 70 + i * 17, l, { size: 9, anchor: 'start', fill: i ? P.blue : P.red, font: "'Patrick Hand',sans-serif" }); });
    back += rect(30, 54, 46, 34, P.sky, { sw: 1 }) + path('M34 70q8 -10 14 -2t14 -4t10 6', 'none', { sw: 1, stroke: P.green }) + text(53, 96, 'THE WORLD', { size: 4.6 });
    back += clock(c, 346, 70, 12) + rect(326, 160, 54, 6, P.wood, { sw: 1.1 }) + rect(330, 166, 46, FY - 166, mix(P.wood, P.dark, 0.2), { sw: 1 });
    slotsX.teacher = { x: 200, y: 214, s: 1.22, face: 0 };
  } else if (kind === 'meeting') {
    back += board(60, 48, 280, 14, o.banner || 'COMMUNITY BOARD 12 · ALL WELCOME', P.white, P.navy, { size: 7 });
    // the dais with members behind it, nameplates and mics
    const DT = 156;
    if (amb(c)) for (const x of [80, 140, 260, 320].slice(0, [1, 2, 3, 4][n])) back += person(c.extra(r.pick(['adult', 'elder', 'adult'])), { x, y: 196, s: 1.05, pose: 'sit', face: 0, arm: 'fwd', arm2: 'fwd' });
    back += rect(40, DT, 320, FY - DT - 4, mix(P.navy, P.blue, 0.2), { sw: 1.3 }) + rect(40, DT, 320, 4, P.white, { sw: 0.9 });
    for (const x of [80, 140, 200, 260, 320]) back += rect(x - 12, DT - 7, 24, 7, P.white, { sw: 0.7 }) + line(x + 10, DT, x + 14, DT - 14, { sw: 1 }) + circle(x + 14, DT - 15, 1.6, INK, { sw: 0 });
    back += line(370, 30, 370, FY, { sw: 2, stroke: P.mustard });
    for (let i = 0; i < 7; i++) back += rect(372, 36 + i * 5, 26, 5, i % 2 ? P.white : P.red, { sw: 0 });
    back += rect(372, 36, 11, 15, P.navy, { sw: 0 }) + rect(372, 36, 26, 35, 'none', { sw: 1 });
    // the public mic in the aisle
    back += line(200, 250, 200, 214, { sw: 1.6 }) + ellipse(200, 250, 8, 2.5, P.dark, { sw: 0.8 }) + rect(197, 208, 6, 8, P.dark, { rx: 2, sw: 0.8 });
    slotsX['dais-1'] = { x: 200, y: 196, s: 1.05, seat: true, cut: DT, face: 0 };
    slotsX['at-mic'] = { x: 214, y: 252, s: 1.45, face: 2 };
  } else if (kind === 'pantry') {
    back += rect(20, 50, 140, 130, P.steel, { sw: 1.2 });
    for (let j = 0; j < 4; j++) { back += rect(20, 78 + j * 30, 140, 3, P.dark, { sw: 0.6 }); for (let i = 0; i < 12; i++) back += rect(24 + i * 11, 62 + j * 30, 9, 16, r.pick([P.red, P.white, P.yellow, P.green, P.orange, P.blue]), { sw: 0.6, rx: 1 }); }
    for (let i = 0; i < 4; i++) back += rect(250 + (i % 2) * 52, 130 - (i >> 1) * 30, 48, 30, mix(P.wood, P.sand, 0.4), { sw: 1.1 }) + line(250 + (i % 2) * 52, 145 - (i >> 1) * 30, 298 + (i % 2) * 52, 145 - (i >> 1) * 30, { sw: 0.6, op: 0.5 });
    back += board(250, 60, 100, 26, o.lang === 'es' ? 'ONE BAG PER FAMILY · UNA BOLSA' : 'ONE BAG PER FAMILY', P.white, P.red, { size: 5.5 });
  } else {
    // polling: check-in table at the left, the scanner at the right
    back += rect(10, 180, 110, 6, P.wood, { sw: 1.1 }) + rect(14, 186, 102, FY - 186, P.white, { sw: 1 }) + board(20, 190, 90, 12, 'CHECK IN · ED/AD 64', P.navy, P.white, { size: 5 });
    if (amb(c)) for (const x of [40, 90]) back += c.clip(rect(0, 0, 400, 180, '#fff', { sw: 0 }), person(c.extra(r.pick(['elder', 'adult'])), { x, y: 214, s: 1.15, pose: 'sit', face: 0, arm: 'fwd', arm2: 'fwd' }));
    back += rect(320, 160, 46, 50, P.dark, { sw: 1.2 }) + rect(324, 150, 38, 12, P.slate, { sw: 1 }) + rect(330, 154, 26, 2, INK, { sw: 0 }) + rect(330, 168, 26, 14, '#bfe3ea', { sw: 0.6 }) + board(316, 118, 54, 14, 'SCAN BALLOT', P.white, P.navy, { size: 5.5 });
    back += board(240, 60, 110, 16, o.lang === 'multi' ? 'VOTE AQUÍ · 在此投票 · 투표소' : 'VOTE HERE', P.white, P.red, { size: 7 });
    slotsX['poll-worker'] = { x: 65, y: 214, s: 1.15, seat: true, cut: 180, face: 0 };
    slotsX.scanner = { x: 300, y: 222, s: 1.25, face: 1 };
  }
  // the middle furniture: a folding table with people behind it facing us (bingo, pantry),
  // tables or chairs with people facing the front (class, meeting), or privacy booths (polling)
  const TY = 244, TS = 1.32, TT = Math.round(TY - 46 * TS + 2);
  if (kind === 'bingo' || kind === 'pantry') {
    for (const x of [140, 260]) back += chairFront(x, TY - 2, TS, P.steel, P.steel);
    back += table(96, 304, TT, TY, P.white, { cloth: kind === 'pantry' ? P.white : null, folding: true, thick: 4 });
    if (kind === 'bingo') for (const x of [118, 166, 234, 282]) { back += rect(x - 9, TT - 2, 18, 3, P.white, { sw: 0.6 }); }
    else for (const [x, nm] of [[116, 'apple'], [140, 'onion'], [176, 'can-of-beans'], [224, 'rice-sack'], [262, 'potato'], [286, 'bread-loaf']]) back += pr(nm, x, TT, 1.1, rect(x - 5, TT - 8, 10, 8, P.orange));
    slotsX['table-1'] = { x: 140, y: TY, s: TS, seat: kind === 'bingo', cut: TT + 1, face: 0 };
    slotsX['table-2'] = { x: 260, y: TY, s: TS, seat: kind === 'bingo', cut: TT + 1, face: 0 };
    if (kind === 'bingo') back += circle(200, TT - 10, 9, 'none', { sw: 1.4, stroke: P.steel }) + circle(198, TT - 9, 2, P.red, { sw: 0.5 }) + circle(203, TT - 12, 2, P.blue, { sw: 0.5 }) + rect(194, TT - 2, 12, 2, P.steel, { sw: 0.6 });
  } else if (kind === 'class' || kind === 'meeting') {
    const cy = 252, cs = 1.36, cut = Math.round(cy - 52 * cs + 1);
    if (kind === 'class') back += table(70, 190, 200, 214, mix(P.wood, P.cream, 0.3), { folding: true, thick: 4 }) + table(210, 330, 200, 214, mix(P.wood, P.cream, 0.3), { folding: true, thick: 4 });
    const xs = kind === 'class' ? [100, 160, 240, 300] : [70, 112, 154, 246, 288, 330];
    if (amb(c)) for (const x of xs.filter((_, i) => i % 2 === 1).slice(0, [0, 1, 2, 3][n])) back += person(c.extra(), { x, y: cy, s: cs, pose: 'sit', face: 2, arm: 'fwd', arm2: 'lap' });
    for (const x of xs) back += chairBack(x, cy + 2, cs, P.steel, P.steel);
    slotsX['seat-1'] = { x: xs[0], y: cy, s: cs, seat: true, cut, face: 2 };
    slotsX['seat-2'] = { x: xs[2], y: cy, s: cs, seat: true, cut, face: 2 };
    slotsX['seat-3'] = { x: xs[xs.length - 1], y: cy, s: cs, seat: true, cut, face: 2 };
  } else {
    for (const x of [150, 250]) back += table(x - 30, x + 30, 196, 238, P.steel, { thick: 3, apron: false }) + poly([[x - 28, 196], [x - 28, 168], [x - 20, 164], [x + 20, 164], [x + 28, 168], [x + 28, 196]], mix(P.navy, P.blue, 0.4), { sw: 1.2 }) + text(x, 184, 'VOTE', { size: 6, fill: P.white });
    slotsX['booth-1'] = { x: 150, y: 242, s: 1.3, face: 2 };
    slotsX['booth-2'] = { x: 250, y: 242, s: 1.3, face: 2 };
  }
  // chairs stacked against the wall on a dolly
  back += rect(364, 196, 30, 6, P.dark, { sw: 1 });
  for (let i = 0; i < 6; i++) back += rect(366, 160 - i * 4 + 30, 26, 4, P.steel, { sw: 0.7 });
  return {
    back, front: '',
    slots: {
      left: { x: 112, y: 282, s: 1.82 }, center: { x: 200, y: 286, s: 1.86 }, right: { x: 288, y: 282, s: 1.82 },
      'back-left': { x: 60, y: 242, s: 1.38 }, 'back-center': { x: 200, y: 262, s: 1.52 }, 'back-right': { x: 340, y: 242, s: 1.38 },
      ...slotsX,
    },
    crowd: [{ x: 40, y: 228, s: 1.26 }, { x: 360, y: 228, s: 1.26 }, { x: 100, y: 236, s: 1.32 }, { x: 300, y: 236, s: 1.32 }, { x: 30, y: 262, s: 1.6 }, { x: 370, y: 262, s: 1.6 }, { x: 150, y: 272, s: 1.7 }, { x: 250, y: 274, s: 1.72 }, { x: 386, y: 296, s: 1.92 }],
  };
}

// ---- 12. city hall or borough hall steps (outdoors) -------------------------------------------
// opts: style cityhall|portico|deco|colonial|tower, stone (colour), name (lettering on the frieze), presser (false: podium and mics),
// barricades (false), flags (true), trees (false)
function hallSteps(c) {
  const r = c.r, o = c.opts, st = o.style || 'portico';
  const stone = o.stone || { cityhall: '#ece6d6', portico: '#e0dccf', deco: '#d9cfb6', colonial: P.brick, tower: mix(P.brick, P.sand, 0.3) }[st];
  const trim = st === 'colonial' || st === 'tower' ? P.white : mix(stone, P.white, 0.4);
  const ST = 192, SB = 240; // top of the steps, foot of the steps
  let back = sky(c, 0, 0, 400, 140, { skyline: st !== 'deco' });
  const winAt = (x, y, w, h, arch) => {
    const lit = c.dark && r.chance(0.5), col = lit ? P.glow : mix(P.navy, P.slate, 0.4);
    const d = arch ? `M${x} ${y + h}V${y + w / 2}A${w / 2} ${w / 2} 0 0 1 ${x + w} ${y + w / 2}V${y + h}Z` : null;
    const s2 = d ? path(d, col, { sw: 1 }) : rect(x, y, w, h, col, { sw: 1 });
    if (lit) c.hole(d ? path(d, '#000', { sw: 0 }) : rect(x, y, w, h, '#000', { sw: 0 }));
    return s2 + line(x + w / 2, y + (arch ? w / 2 : 0), x + w / 2, y + h, { sw: 0.7 });
  };
  const colonnade = (x0, x1, top, bot, nCol, cw) => {
    let s2 = '';
    for (let i = 0; i < nCol; i++) { const x = x0 + (x1 - x0) * (i / (nCol - 1)); s2 += rect(x - cw / 2, top, cw, bot - top, trim, { sw: 1.2 }) + shade(x - cw / 2, top, cw, bot - top, 'vlines', 0.3) + rect(x - cw / 2 - 2, top - 4, cw + 4, 4, trim, { sw: 1 }) + rect(x - cw / 2 - 2, bot - 3, cw + 4, 3, trim, { sw: 1 }); }
    return s2;
  };
  if (st === 'cityhall') {
    // two arcaded wings and a central portico, the cupola with its clock
    back += rect(182, 18, 36, 30, stone, { sw: 1.2 }) + path('M178 18Q200 -4 222 18Z', mix(P.sea, P.teal, 0.3), { sw: 1.2 }) + clock(c, 200, 34, 8);
    back += rect(-10, 60, 420, ST - 60, stone, { sw: 1.4 }) + rect(-10, 56, 420, 6, trim, { sw: 1.1 }) + rect(-10, 120, 420, 4, trim, { sw: 1 });
    for (let x = 6; x < 400; x += 32) if (x < 140 || x > 250) back += winAt(x, 70, 16, 40, true) + winAt(x, 132, 16, 52, true);
    back += poly([[140, 56], [200, 40], [260, 56]], stone, { sw: 1.2 }) + rect(140, 56, 120, 8, trim, { sw: 1 }) + colonnade(146, 254, 68, ST, 6, 10) + rect(146, 120, 108, 4, trim, { sw: 0.8 });
    for (const x of [166, 190, 214]) back += rect(x, 132, 16, ST - 132, mix(P.navy, P.dark, 0.3), { sw: 1 });
  } else if (st === 'portico') {
    back += rect(-10, 50, 420, ST - 50, stone, { sw: 1.4 }) + shade(-10, 50, 420, ST - 50, 'hlines', 0.15);
    back += rect(176, 10, 48, 34, stone, { sw: 1.2 }) + path('M172 12Q200 -10 228 12Z', mix(P.slate, P.dark, 0.2), { sw: 1.2 }) + clock(c, 200, 28, 9);
    for (let x = 6; x < 400; x += 34) if (x < 104 || x > 290) back += winAt(x, 70, 18, 40) + winAt(x, 128, 18, 46);
    back += poly([[96, 58], [200, 30], [304, 58]], stone, { sw: 1.3 }) + poly([[110, 55], [200, 36], [290, 55]], 'none', { sw: 0.8 }) + rect(96, 58, 208, 12, trim, { sw: 1.1 }) + colonnade(108, 292, 74, ST, 6, 14);
    for (const x of [150, 186, 222]) back += rect(x + 4, 120, 20, ST - 120, mix(P.woodDark, P.dark, 0.3), { sw: 1 });
  } else if (st === 'deco') {
    back += rect(30, 20, 340, ST - 20, stone, { sw: 1.4 }) + rect(110, 6, 180, 16, stone, { sw: 1.2 });
    for (let x = 40; x < 370; x += 26) back += rect(x, 30, 6, ST - 40, mix(stone, P.white, 0.3), { sw: 0.8 });
    for (let x = 48; x < 360; x += 26) for (let y = 34; y < 150; y += 22) back += winAt(x, y, 14, 16);
    back += rect(160, 130, 80, ST - 130, mix(P.navy, P.dark, 0.3), { sw: 1.2 }) + rect(150, 120, 100, 10, trim, { sw: 1 }) + shade(160, 132, 80, 20, 'vlines', 0.6);
  } else if (st === 'colonial') {
    back += rect(-10, 60, 420, ST - 60, stone, { sw: 1.4 }) + shade(-10, 60, 420, ST - 60, 'brick', 0.45) + rect(-10, 56, 420, 6, trim, { sw: 1 });
    back += rect(184, 14, 32, 30, trim, { sw: 1.2 }) + path('M184 14L200 -2L216 14Z', P.slate, { sw: 1 }) + rect(190, 24, 20, 14, mix(P.navy, P.slate, 0.3), { sw: 0.8 });
    for (let x = 10; x < 400; x += 36) if (x < 120 || x > 270) back += winAt(x, 74, 18, 34) + rect(x - 2, 72, 22, 3, trim, { sw: 0.6 }) + winAt(x, 128, 18, 40) + rect(x - 2, 126, 22, 3, trim, { sw: 0.6 });
    back += poly([[120, 62], [200, 42], [280, 62]], trim, { sw: 1.2 }) + rect(120, 62, 160, 8, trim, { sw: 1 }) + colonnade(130, 270, 76, ST, 4, 12) + rect(184, 124, 32, ST - 124, P.navy, { sw: 1.2 }) + path('M184 124Q200 110 216 124Z', P.glow, { sw: 1 });
  } else {
    // brick and stone with a tall clock tower at the right
    back += rect(300, -10, 60, ST + 10, stone, { sw: 1.4 }) + shade(300, -10, 60, ST, 'brick', 0.4) + clock(c, 330, 34, 14, P.white) + path('M296 0h68', 'none', { sw: 2 });
    back += rect(-10, 60, 314, ST - 60, stone, { sw: 1.4 }) + shade(-10, 60, 314, ST - 60, 'brick', 0.4) + rect(-10, 56, 314, 6, trim, { sw: 1 }) + rect(360, 60, 50, ST - 60, stone, { sw: 1.3 });
    for (let x = 10; x < 300; x += 34) if (x < 150 || x > 250) back += winAt(x, 72, 18, 36, true) + winAt(x, 124, 18, 44, true);
    back += path(`M160 ${ST}V110A40 40 0 0 1 240 110V${ST}Z`, trim, { sw: 1.3 }) + path(`M172 ${ST}V116A28 28 0 0 1 228 116V${ST}Z`, mix(P.navy, P.dark, 0.3), { sw: 1.1 });
  }
  if (o.name && (st === 'deco' || st === 'tower')) back += rect(124, st === 'deco' ? 106 : 40, 152, 14, trim, { sw: 1.1 });
  if (o.name) back += text(200, st === 'cityhall' ? 52 : st === 'deco' ? 116 : st === 'tower' ? 50 : 68, o.name, { size: fit(o.name, st === 'deco' ? 170 : 150, 8), fill: mix(stone, INK, 0.75), ls: 1.5 });
  // flags on poles at each side of the steps
  if (o.flags !== false) for (const x of [70, 330]) { back += line(x, ST + 2, x, 60, { sw: 2, stroke: P.steel }) + circle(x, 58, 2.4, P.mustard, { sw: 0.8 }); for (let i = 0; i < 5; i++) back += rect(x + 2, 62 + i * 4, 26, 4, i % 2 ? P.white : P.red, { sw: 0 }); back += rect(x + 2, 62, 11, 12, P.navy, { sw: 0 }) + rect(x + 2, 62, 26, 20, 'none', { sw: 0.9 }); }
  // the steps
  const nStep = 7, sh = (SB - ST) / nStep;
  for (let i = 0; i < nStep; i++) { const y = ST + i * sh; back += rect(-10, y, 420, sh, mix(stone === P.brick ? P.concrete : stone, P.gray, 0.1 + i * 0.03), { sw: 1 }) + line(-10, y + 1.5, 410, y + 1.5, { sw: 0.6, op: 0.4 }); if (c.wx === 'snow') back += rect(-10, y, 420, 2.5, '#f4f6f6', { sw: 0 }); }
  for (const x of [130, 270]) back += line(x, ST - 26, x, SB, { sw: 2.2, stroke: P.dark }) + line(x - 4, ST - 26, x + 4, ST - 26, { sw: 2, stroke: P.dark });
  back += rect(0, SB, 400, 60, c.wx === 'snow' ? '#eef0ee' : mix(P.concrete, P.white, 0.2), { sw: 0 }) + line(0, SB, 400, SB, { sw: 1.4 });
  for (let x = 20; x < 400; x += 50) back += line(x, SB, x - 20, 300, { sw: 0.7, op: 0.35 });
  if (c.wx === 'rain') for (let i = 0; i < 5; i++) back += ellipse(r.range(20, 380), r.range(250, 294), r.range(10, 24), 2, '#c9d4d8', { sw: 0, op: 0.7 });
  // lamps after dark
  let front = '';
  for (const x of [26, 374]) { back += rect(x - 3, 150, 6, 140, P.dark, { sw: 1 }) + rect(x - 7, 138, 14, 14, mix(P.glow, P.white, 0.3), { sw: 1.2 }) + path(`M${x - 8} 138L${x} 130L${x + 8} 138Z`, P.dark, { sw: 1 }); if (c.dark || c.dim) { c.lit(rect(x - 6, 139, 12, 12, P.glow, { sw: 0 })); pool(c, x, 286, 50, 10, P.glow, 0.3); } }
  const slots = {
    left: { x: 116, y: 278, s: 1.78 }, center: { x: 200, y: 284, s: 1.84 }, right: { x: 284, y: 278, s: 1.78 },
    'back-left': { x: 96, y: 248, s: 1.42 }, 'back-center': { x: 200, y: 250, s: 1.44 }, 'back-right': { x: 304, y: 248, s: 1.42 },
    'top-of-steps': { x: 200, y: ST + 2, s: 1.08, face: 0 }, 'on-steps-l': { x: 160, y: ST + 26, s: 1.24 }, 'on-steps-r': { x: 244, y: ST + 26, s: 1.24 },
    'sitting-steps': { x: 316, y: SB - 2, s: 1.3, seat: true, face: 0 },
  };
  if (o.presser) {
    back += path(`M188 ${ST + 4}l3 -38h18l3 38Z`, mix(P.wood, P.dark, 0.2), { sw: 1.2 }) + rect(184, ST - 38, 32, 6, P.wood, { sw: 1 }) + rect(192, ST - 26, 16, 10, P.navy, { sw: 0.8 });
    for (let i = 0; i < 5; i++) back += line(196 + i * 2, ST - 38, 186 + i * 7, ST - 52, { sw: 1 }) + rect(184 + i * 7, ST - 56, 5, 5, [P.red, P.blue, P.dark, P.yellow, P.green][i], { sw: 0.6, rx: 1 });
    slots.podium = { x: 200, y: ST - 2, s: 1.06, cut: ST - 38, face: 0 };
    // a camera on a tripod at the front right
    front += line(330, 300, 340, 236, { sw: 1.6 }) + line(350, 300, 340, 236, { sw: 1.6 }) + line(340, 300, 340, 236, { sw: 1.6 }) + rect(322, 214, 36, 22, P.dark, { rx: 3, sw: 1.2 }) + rect(312, 220, 12, 10, P.dark, { sw: 1 }) + circle(316, 225, 3, '#7a8a99', { sw: 0.6 });
  }
  if (o.barricades) back += pr('police-barricade', 44, 252, 1.05, rect(14, 236, 60, 6, P.steel, { sw: 1 })) + pr('police-barricade', 356, 252, 1.05, rect(326, 236, 60, 6, P.steel, { sw: 1 }));
  if (o.trees) for (const x of [8, 392]) front += circle(x, 120, 34, mix(P.green, P.dark, c.dark ? 0.4 : 0.1), { sw: 1.4 }) + circle(x + (x < 200 ? 20 : -20), 96, 26, mix(P.green, P.olive, 0.3), { sw: 1.4 });
  front += precip(c);
  return {
    back, front, slots,
    crowd: [{ x: 120, y: ST + 4, s: 1.06 }, { x: 290, y: ST + 6, s: 1.08 }, { x: 60, y: ST + 30, s: 1.24 }, { x: 340, y: ST + 30, s: 1.24 }, { x: 30, y: 256, s: 1.5 }, { x: 370, y: 258, s: 1.5 }, { x: 160, y: 262, s: 1.6 }, { x: 250, y: 264, s: 1.62 }, { x: 20, y: 294, s: 1.9 }],
  };
}

export const bases = {
  'library-reading-room': { label: 'Public library reading room: stacks, reading table, circulation desk', draw: library },
  'museum-gallery': { label: 'Museum gallery: paintings, a bench, the guard by the door', draw: gallery },
  'church-sanctuary': { label: 'Church sanctuary from the back pews: catholic, baptist, storefront, orthodox, protestant', draw: church },
  'synagogue-sanctuary': { label: 'Synagogue sanctuary: ark, bimah, benches; shtiebel variant', draw: synagogue },
  'mosque-prayer-hall': { label: 'Mosque prayer hall: carpet rows, mihrab, minbar, shoe shelf', draw: mosque },
  'temple-hall': { label: 'Temple hall with floor seating: gurdwara, mandir or Buddhist temple', draw: temple },
  'courthouse-interior': { label: 'Courthouse: courtroom from the gallery, or the corridor outside the parts', draw: courthouse },
  'service-office': { label: 'Government service office: numbered windows, now-serving board, rows of chairs', draw: serviceOffice },
  'clinic-waiting-room': { label: 'Clinic or ER waiting room: check-in window, chairs, TV', draw: clinic },
  'post-office-lobby': { label: 'Post office lobby: counter windows, the line, PO boxes, forms desk', draw: postOffice },
  'community-room': { label: 'Community or senior center room: bingo, a class, a board meeting, a pantry, a poll site', draw: communityRoom },
  'civic-hall-steps': { label: 'City hall or borough hall steps, outdoors', draw: hallSteps },
};

export const locations = [
  // libraries
  { id: 'central-library-grand-army-plaza', name: 'Central library reading room, Grand Army Plaza', hood: 'Prospect Heights', borough: 'Brooklyn', base: 'library-reading-room',
    opts: { variant: 'grand', palette: 'cream', ceiling: 'deco', view: 'park', quiet: 'BROOKLYN COLLECTION' }, tags: ['library', 'civic', 'quiet'] },
  { id: 'fifth-avenue-main-reading-room', name: 'Main reading room of the research library on Fifth Avenue', hood: 'Midtown', borough: 'Manhattan', base: 'library-reading-room',
    opts: { variant: 'grand', palette: 'oak', view: 'towers', desk: true, cart: false }, tags: ['library', 'civic', 'quiet', 'landmark'] },
  { id: 'jackson-heights-branch-library', name: 'Branch library under the 7 train', hood: 'Jackson Heights', borough: 'Queens', base: 'library-reading-room',
    opts: { palette: 'blue', view: 'el', shelfSigns: ['ESPAÑOL · বাংলা · 中文', 'NEW AMERICANS'], flyer: 'ESOL · CITIZENSHIP · IDNYC' }, tags: ['library', 'civic', 'immigrant'] },
  { id: 'mott-haven-carnegie-branch', name: 'Carnegie branch library', hood: 'Mott Haven', borough: 'Bronx', base: 'library-reading-room',
    opts: { palette: 'oak', arched: true, view: 'avenue', kids: true, kidsSign: 'CHILDREN · NIÑOS', shelfSigns: ['FICCIÓN · FICTION', 'HOMEWORK HELP'], flyer: 'HOMEWORK HELP 3–6PM' }, tags: ['library', 'civic', 'kids'] },
  { id: 'st-george-library-center', name: 'Library by the ferry terminal', hood: 'St. George', borough: 'Staten Island', base: 'library-reading-room',
    opts: { palette: 'sage', view: 'water', computers: false, cart: false, shelfSigns: ['STATEN ISLAND HISTORY', 'LARGE PRINT'], flyer: 'RESUME WORKSHOP THURS' }, tags: ['library', 'civic', 'waterfront'] },
  // museums
  { id: 'museum-mile-european-paintings', name: 'European paintings gallery on Museum Mile', hood: 'Upper East Side', borough: 'Manhattan', base: 'museum-gallery',
    opts: { wall: 'red', frames: 'gold', hang: 'salon', art: ['landscape', 'stilllife', 'sea'], rope: true }, tags: ['museum', 'art', 'quiet'] },
  { id: 'midtown-modern-art-gallery', name: 'Modern art gallery off Fifth Avenue', hood: 'Midtown', borough: 'Manhattan', base: 'museum-gallery',
    opts: { wall: 'white', frames: 'none', ceiling: 'track', art: ['colorfield', 'abstract', 'colorfield', 'colorfield'], floor: '#d8d4cc', title: 'COLOR AND FIELD' }, tags: ['museum', 'art', 'modern'] },
  { id: 'eastern-parkway-museum-landscapes', name: 'American landscapes gallery on Eastern Parkway', hood: 'Prospect Heights', borough: 'Brooklyn', base: 'museum-gallery',
    opts: { wall: 'green', frames: 'gold', art: ['landscape', 'landscape', 'sea', 'landscape'], title: 'AMERICAN LANDSCAPES' }, tags: ['museum', 'art'] },
  { id: 'flushing-meadows-city-panorama', name: 'The model of the whole city, Flushing Meadows', hood: 'Flushing Meadows', borough: 'Queens', base: 'museum-gallery',
    opts: { layout: 'panorama', ceiling: 'track', title: 'THE CITY IN MINIATURE' }, tags: ['museum', 'landmark', 'kids'] },
  { id: 'grand-concourse-contemporary-gallery', name: 'Contemporary gallery on the Grand Concourse', hood: 'Concourse', borough: 'Bronx', base: 'museum-gallery',
    opts: { wall: 'gray', frames: 'black', ceiling: 'track', art: ['photos', 'city', 'photos', 'photos'], plinths: true, floor: '#cfcac0', title: 'BRONX: NEW WORK' }, tags: ['museum', 'art', 'modern'] },
  { id: 'snug-harbor-maritime-gallery', name: 'Maritime gallery in the old sailors\' home', hood: 'Snug Harbor', borough: 'Staten Island', base: 'museum-gallery',
    opts: { wall: 'cream', frames: 'gold', art: ['sea', 'sea', 'sea'], window: true, view: 'water', bench: '#7a5234', title: 'THE HARBOR' }, tags: ['museum', 'art', 'waterfront'] },
  // churches
  { id: 'flatbush-storefront-church', name: 'Haitian storefront church on Church Avenue', hood: 'Flatbush', borough: 'Brooklyn', base: 'church-sanctuary',
    opts: { kind: 'storefront', sign: 'ÉGLISE DE DIEU DE LA RÉCONCILIATION', verse: 'JÉSUS-CHRIST EST LE SEIGNEUR', flag: 'haiti', carpet: '#6d4a63' }, tags: ['faith', 'church', 'storefront'] },
  { id: 'hunts-point-iglesia', name: 'Pentecostal storefront church on Southern Boulevard', hood: 'Hunts Point', borough: 'Bronx', base: 'church-sanctuary',
    opts: { kind: 'storefront', sign: 'IGLESIA PENTECOSTAL EL BUEN PASTOR', verse: 'SALMOS 23 · EL SEÑOR ES MI PASTOR', flag: 'dr', wall: '#f1e3b8', chairs: '#b5533c' }, tags: ['faith', 'church', 'storefront'] },
  { id: 'astoria-greek-orthodox-church', name: 'Greek Orthodox church off Ditmars Boulevard', hood: 'Astoria', borough: 'Queens', base: 'church-sanctuary',
    opts: { kind: 'orthodox', carpet: '#2d3c58' }, tags: ['faith', 'church'] },
  { id: 'harlem-baptist-church', name: 'Baptist church on Adam Clayton Powell Boulevard', hood: 'Harlem', borough: 'Manhattan', base: 'church-sanctuary',
    opts: { kind: 'baptist', carpet: '#8c2f2f' }, tags: ['faith', 'church'] },
  { id: 'rosebank-catholic-parish', name: 'Italian Catholic parish church', hood: 'Rosebank', borough: 'Staten Island', base: 'church-sanctuary',
    opts: { kind: 'catholic' }, tags: ['faith', 'church'] },
  { id: 'flushing-korean-church', name: 'Korean Presbyterian church on Northern Boulevard', hood: 'Flushing', borough: 'Queens', base: 'church-sanctuary',
    opts: { kind: 'protestant', screen: '주일 예배|SUNDAY WORSHIP|HYMN 405', carpet: '#4b77a8' }, tags: ['faith', 'church'] },
  // synagogues
  { id: 'crown-heights-shtiebel', name: 'Shtiebel off Eastern Parkway', hood: 'Crown Heights', borough: 'Brooklyn', base: 'synagogue-sanctuary',
    opts: { variant: 'shtiebel', sign: 'ANSHEI KINGSTON · BEIS MEDRASH' }, tags: ['faith', 'synagogue', 'small'] },
  { id: 'lower-east-side-historic-synagogue', name: 'Historic synagogue on a Lower East Side side street', hood: 'Lower East Side', borough: 'Manhattan', base: 'synagogue-sanctuary',
    opts: { variant: 'old' }, tags: ['faith', 'synagogue', 'landmark'] },
  { id: 'forest-hills-bukharian-synagogue', name: 'Bukharian synagogue on 108th Street', hood: 'Forest Hills', borough: 'Queens', base: 'synagogue-sanctuary',
    opts: { variant: 'sephardic' }, tags: ['faith', 'synagogue'] },
  { id: 'riverdale-modern-synagogue', name: 'Modern Orthodox synagogue', hood: 'Riverdale', borough: 'Bronx', base: 'synagogue-sanctuary',
    opts: { variant: 'modern', view: 'park' }, tags: ['faith', 'synagogue'] },
  { id: 'willowbrook-conservative-synagogue', name: 'Conservative synagogue off Victory Boulevard', hood: 'Willowbrook', borough: 'Staten Island', base: 'synagogue-sanctuary',
    opts: { variant: 'modern', wall: '#e6ecea', curtain: '#5c8a5a', view: 'avenue' }, tags: ['faith', 'synagogue'] },
  // mosques
  { id: 'bay-ridge-mosque', name: 'Mosque on Fifth Avenue', hood: 'Bay Ridge', borough: 'Brooklyn', base: 'mosque-prayer-hall',
    opts: { variant: 'purpose', carpet: 'red', view: 'avenue' }, tags: ['faith', 'mosque'] },
  { id: 'steinway-street-storefront-masjid', name: 'Storefront masjid on Steinway Street', hood: 'Astoria', borough: 'Queens', base: 'mosque-prayer-hall',
    opts: { variant: 'storefront', carpet: 'green', sign: 'MASJID AL-SALAM · STEINWAY ST', partition: true }, tags: ['faith', 'mosque', 'storefront'] },
  { id: 'parkchester-bangladeshi-masjid', name: 'Bangladeshi masjid off Starling Avenue', hood: 'Parkchester', borough: 'Bronx', base: 'mosque-prayer-hall',
    opts: { variant: 'storefront', carpet: 'blue', sign: 'BAITUL AMAN MASJID · ISLAMIC CENTER', wall: '#e8efe9' }, tags: ['faith', 'mosque', 'storefront'] },
  { id: 'harlem-116th-street-masjid', name: 'West African masjid on 116th Street', hood: 'Harlem', borough: 'Manhattan', base: 'mosque-prayer-hall',
    opts: { variant: 'purpose', carpet: 'teal', view: 'brownstone', wall: '#f1ead6' }, tags: ['faith', 'mosque'] },
  { id: 'port-richmond-house-masjid', name: 'Masjid in a converted house', hood: 'Port Richmond', borough: 'Staten Island', base: 'mosque-prayer-hall',
    opts: { variant: 'house', carpet: 'green', view: 'brownstone' }, tags: ['faith', 'mosque', 'small'] },
  // temples
  { id: 'richmond-hill-gurdwara', name: 'Gurdwara on 101st Avenue', hood: 'Richmond Hill', borough: 'Queens', base: 'temple-hall',
    opts: { kind: 'gurdwara', sign: 'GURDWARA SAHIB · ALL ARE WELCOME' }, tags: ['faith', 'gurdwara', 'sikh'] },
  { id: 'richmond-hill-indo-caribbean-mandir', name: 'Indo-Caribbean mandir on Liberty Avenue', hood: 'Richmond Hill', borough: 'Queens', base: 'temple-hall',
    opts: { kind: 'mandir', sign: 'SHRI LAKSHMI NARAYAN MANDIR', music: true, wall: '#f0d9d2' }, tags: ['faith', 'mandir', 'hindu'] },
  { id: 'flushing-bowne-street-mandir', name: 'Big temple near Bowne Street', hood: 'Flushing', borough: 'Queens', base: 'temple-hall',
    opts: { kind: 'mandir', sign: 'SHRI MAHA VALLABHA MANDIR', carpet: '#8a3a2a' }, tags: ['faith', 'mandir', 'hindu'] },
  { id: 'chinatown-buddhist-temple', name: 'Buddhist temple on Mott Street', hood: 'Chinatown', borough: 'Manhattan', base: 'temple-hall',
    opts: { kind: 'buddhist', style: 'chinese', sign: '佛 · BUDDHIST ASSOCIATION' }, tags: ['faith', 'buddhist'] },
  { id: 'elmhurst-thai-temple', name: 'Thai Buddhist temple', hood: 'Elmhurst', borough: 'Queens', base: 'temple-hall',
    opts: { kind: 'buddhist', style: 'thai', sign: 'WAT THAI · ELMHURST' }, tags: ['faith', 'buddhist'] },
  { id: 'staten-island-sri-lankan-vihara', name: 'Sri Lankan Buddhist vihara', hood: 'Tompkinsville', borough: 'Staten Island', base: 'temple-hall',
    opts: { kind: 'buddhist', style: 'lanka', sign: 'BUDDHIST VIHARA', carpet: '#c8713f' }, tags: ['faith', 'buddhist'] },
  // courts
  { id: 'adams-street-courtroom', name: 'Courtroom in the courthouse on Adams Street', hood: 'Downtown Brooklyn', borough: 'Brooklyn', base: 'courthouse-interior',
    opts: { layout: 'courtroom', seal: 'KINGS COUNTY', part: 'PART 14' }, tags: ['court', 'civic'] },
  { id: 'centre-street-criminal-court-hallway', name: 'Hallway outside the arraignment parts, Centre Street', hood: 'Civic Center', borough: 'Manhattan', base: 'courthouse-interior',
    opts: { layout: 'corridor', part: 'AR-1 ARRAIGNMENTS', view: 'towers' }, tags: ['court', 'civic', 'waiting'] },
  { id: 'grand-concourse-courthouse-courtroom', name: 'Courtroom in the county courthouse on the Grand Concourse', hood: 'Concourse', borough: 'Bronx', base: 'courthouse-interior',
    opts: { layout: 'courtroom', wood: 'dark', wall: '#e6dcc0', seal: 'BRONX COUNTY', part: 'PART 3' }, tags: ['court', 'civic', 'landmark'] },
  { id: 'kew-gardens-courthouse-corridor', name: 'Corridor in the courthouse on Queens Boulevard', hood: 'Kew Gardens', borough: 'Queens', base: 'courthouse-interior',
    opts: { layout: 'corridor', modern: true, wood: 'light', part: 'PART K-12', view: 'plaza' }, tags: ['court', 'civic', 'waiting'] },
  { id: 'st-george-courthouse-courtroom', name: 'Courtroom in the new courthouse by the ferry', hood: 'St. George', borough: 'Staten Island', base: 'courthouse-interior',
    opts: { layout: 'courtroom', wood: 'light', wall: '#eef0ec', motto: false, seal: 'RICHMOND COUNTY', part: 'PART 2', view: 'water' }, tags: ['court', 'civic'] },
  // service offices
  { id: 'harlem-dmv-office', name: 'DMV office on East 125th Street', hood: 'East Harlem', borough: 'Manhattan', base: 'service-office',
    opts: { kind: 'dmv', windows: 6 }, tags: ['civic', 'waiting', 'errand'] },
  { id: 'jamaica-social-security-office', name: 'Social Security office off Jamaica Avenue', hood: 'Jamaica', borough: 'Queens', base: 'service-office',
    opts: { kind: 'ssa', windows: 4 }, tags: ['civic', 'waiting', 'benefits'] },
  { id: 'bushwick-benefits-center', name: 'SNAP and benefits center', hood: 'Bushwick', borough: 'Brooklyn', base: 'service-office',
    opts: { kind: 'hra', windows: 5, lang: 'multi', guard: true }, tags: ['civic', 'waiting', 'benefits'] },
  { id: 'borough-hall-idnyc-office', name: 'IDNYC enrollment office in Borough Hall', hood: 'St. George', borough: 'Staten Island', base: 'service-office',
    opts: { kind: 'idnyc', windows: 3, lang: 'multi', wall: '#ece6d6' }, tags: ['civic', 'waiting', 'errand'] },
  { id: 'fordham-career-center', name: 'Workforce career center on Fordham Road', hood: 'Fordham', borough: 'Bronx', base: 'service-office',
    opts: { kind: 'workforce', windows: 4, palette: '#c8713f' }, tags: ['civic', 'waiting', 'work'] },
  // clinics
  { id: 'sunset-park-health-center', name: 'Community health center on Fourth Avenue', hood: 'Sunset Park', borough: 'Brooklyn', base: 'clinic-waiting-room',
    opts: { kind: 'health', lang: 'es', sign: 'SUNSET FAMILY HEALTH CENTER' }, tags: ['health', 'waiting'] },
  { id: 'first-avenue-public-hospital-er', name: 'Emergency waiting room, public hospital on First Avenue', hood: 'Kips Bay', borough: 'Manhattan', base: 'clinic-waiting-room',
    opts: { kind: 'er' }, tags: ['health', 'waiting', 'hospital'] },
  { id: 'tremont-pediatric-clinic', name: 'Pediatric clinic on East Tremont Avenue', hood: 'Tremont', borough: 'Bronx', base: 'clinic-waiting-room',
    opts: { kind: 'pediatric', sign: 'TREMONT KIDS PEDIATRICS', lang: 'es' }, tags: ['health', 'waiting', 'kids'] },
  { id: 'main-street-flushing-urgent-care', name: 'Urgent care on Main Street', hood: 'Flushing', borough: 'Queens', base: 'clinic-waiting-room',
    opts: { kind: 'urgent', lang: 'zh', sign: 'MAIN ST URGENT CARE · WALK-INS' }, tags: ['health', 'waiting'] },
  { id: 'new-dorp-dental-clinic', name: 'Dental clinic on New Dorp Lane', hood: 'New Dorp', borough: 'Staten Island', base: 'clinic-waiting-room',
    opts: { kind: 'dental', sign: 'NEW DORP FAMILY DENTAL' }, tags: ['health', 'waiting'] },
  // post offices
  { id: 'eighth-avenue-main-post-office', name: 'The big post office on Eighth Avenue', hood: 'Midtown West', borough: 'Manhattan', base: 'post-office-lobby',
    opts: { variant: 'grand', sign: 'GENERAL POST OFFICE', windows: 5, closed: [0, 4], mural: false }, tags: ['errand', 'civic', 'landmark'] },
  { id: 'grand-concourse-post-office', name: 'Post office with the murals on the Grand Concourse', hood: 'Concourse', borough: 'Bronx', base: 'post-office-lobby',
    opts: { variant: 'grand', sign: 'BRONX GENERAL POST OFFICE', windows: 4, wall: '#e4dcc4' }, tags: ['errand', 'civic', 'landmark'] },
  { id: 'flatbush-post-office', name: 'Neighbourhood post office on Flatbush Avenue', hood: 'Flatbush', borough: 'Brooklyn', base: 'post-office-lobby',
    opts: { variant: 'station', sign: 'POST OFFICE · FLATBUSH STATION', windows: 4, closed: [2, 3] }, tags: ['errand', 'civic'] },
  { id: 'jackson-heights-post-office', name: 'Post office on 37th Avenue', hood: 'Jackson Heights', borough: 'Queens', base: 'post-office-lobby',
    opts: { variant: 'station', sign: 'POST OFFICE · JACKSON HEIGHTS', windows: 3, closed: [], lang: 'multi', wall: '#e6ddc8' }, tags: ['errand', 'civic', 'immigrant'] },
  { id: 'great-kills-postal-counter', name: 'Postal counter in the back of a stationery store', hood: 'Great Kills', borough: 'Staten Island', base: 'post-office-lobby',
    opts: { variant: 'contract', sign: 'POSTAL SERVICE COUNTER', shop: 'HYLAN STATIONERY · CARDS · COPIES', windows: 1 }, tags: ['errand', 'shop'] },
  // community rooms
  { id: 'co-op-city-senior-center-bingo', name: 'Bingo afternoon at the senior center', hood: 'Co-op City', borough: 'Bronx', base: 'community-room',
    opts: { kind: 'bingo', sign: 'CO-OP CITY SENIOR CENTER', lunch: 'BAKED CHICKEN · RICE' }, tags: ['community', 'seniors', 'leisure'] },
  { id: 'corona-esl-class', name: 'English class at a community center', hood: 'Corona', borough: 'Queens', base: 'community-room',
    opts: { kind: 'class', sign: 'CORONA COMMUNITY CENTER · CLASES DE INGLÉS', board: 'ESL LEVEL 2|Where do you live?|I live in Corona.|homework: p. 34' }, tags: ['community', 'class', 'immigrant'] },
  { id: 'washington-heights-community-board', name: 'Community board meeting in a school auditorium annex', hood: 'Washington Heights', borough: 'Manhattan', base: 'community-room',
    opts: { kind: 'meeting', banner: 'COMMUNITY BOARD 12 · PUBLIC SESSION · ALL WELCOME' }, tags: ['community', 'civic', 'meeting'] },
  { id: 'bed-stuy-church-basement-pantry', name: 'Food pantry in a church basement', hood: 'Bedford-Stuyvesant', borough: 'Brooklyn', base: 'community-room',
    opts: { kind: 'pantry', sign: 'FOOD PANTRY · TUES & THURS 10–1', lang: 'es' }, tags: ['community', 'food', 'volunteer'] },
  { id: 'tottenville-school-gym-poll-site', name: 'Poll site in a school gym on election day', hood: 'Tottenville', borough: 'Staten Island', base: 'community-room',
    opts: { kind: 'polling', lang: 'multi' }, tags: ['community', 'civic', 'election'] },
  // hall steps
  { id: 'city-hall-steps', name: 'The steps of City Hall', hood: 'Civic Center', borough: 'Manhattan', base: 'civic-hall-steps',
    opts: { style: 'cityhall', presser: true, barricades: true }, tags: ['outdoor', 'civic', 'landmark'] },
  { id: 'brooklyn-borough-hall-steps', name: 'Borough Hall steps on Joralemon Street', hood: 'Downtown Brooklyn', borough: 'Brooklyn', base: 'civic-hall-steps',
    opts: { style: 'portico', name: 'BOROUGH HALL', trees: true }, tags: ['outdoor', 'civic', 'landmark'] },
  { id: 'bronx-county-courthouse-steps', name: 'County courthouse steps on the Grand Concourse', hood: 'Concourse', borough: 'Bronx', base: 'civic-hall-steps',
    opts: { style: 'deco', name: 'BRONX COUNTY BUILDING' }, tags: ['outdoor', 'civic', 'court'] },
  { id: 'queens-borough-hall-steps', name: 'Borough Hall on Queens Boulevard', hood: 'Kew Gardens', borough: 'Queens', base: 'civic-hall-steps',
    opts: { style: 'colonial', name: 'BOROUGH HALL', trees: true, presser: false }, tags: ['outdoor', 'civic'] },
  { id: 'staten-island-borough-hall-steps', name: 'Borough Hall by the ferry, St. George', hood: 'St. George', borough: 'Staten Island', base: 'civic-hall-steps',
    opts: { style: 'tower', name: 'BOROUGH HALL' }, tags: ['outdoor', 'civic', 'landmark'] },
];
