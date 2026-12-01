// sets/work.js — workplaces: offices, kitchens, warehouses, job sites, wards, classrooms, garages,
// garment floors, docks and lobbies. Set bases and named NYC locations.
// Contract: dev/STUDIO.md §5; conventions: js/sets/reference.js. Ideas borrowed (copied) from the
// book's js/scenes/work.js. Interiors are lit the same all day (c.noTint) and show the hour in
// their windows; outdoor bases use sky() and end with precip(c). Business names are invented.
import { INK, P, rect, circle, ellipse, path, poly, line, text, capsule, shade, mix, sky, precip, pool } from '../ink.js';
import { prop, PROPS } from '../props.js';
import { person } from '../figure.js';

// ---- shared helpers ------------------------------------------------------------
const fit = (str, w, max) => Math.max(4, Math.min(max, w / (String(str).length * 0.54 + 0.6)));
function board(x, y, w, h, str, fill = P.white, ink = INK, o = {}) {
  const size = fit(str, w - 4, o.size || h * 0.72);
  return rect(x, y, w, h, fill, { rx: o.rx ?? 1.5, sw: o.sw ?? 1.2 }) + text(x + w / 2, y + h / 2 + size * 0.34, str, { size, fill: ink, ls: o.ls, weight: o.weight });
}
const has = name => !!PROPS[name];
const P_ = (name, x, y, s, fb = '') => (has(name) ? prop(name, x, y, s) : fb);
const ambient = c => c.o.ambient !== false;
const tube = (x, y, w, off) => rect(x, y, w, 6, off ? P.gray : '#fffbe6', { rx: 3 });
const HOUR = { late: 2.6, dawn: 5.9, morning: 8.75, midday: 12.4, afternoon: 15.8, dusk: 18.5, night: 22.2 };
const clockStr = c => { const h = HOUR[c.t] ?? 12, hh = Math.floor(h), m = Math.round((h % 1) * 60); return `${((hh + 11) % 12) + 1}:${String(m).padStart(2, '0')}`; };
function wallClock(c, x, y, rr) {
  const h = HOUR[c.t] ?? 12, ma = (h % 1) * 2 * Math.PI, ha = ((h % 12) / 12) * 2 * Math.PI;
  let s = circle(x, y, rr, P.white, { sw: 1.6 });
  for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; s += line(x + Math.sin(a) * rr * 0.78, y - Math.cos(a) * rr * 0.78, x + Math.sin(a) * rr * 0.9, y - Math.cos(a) * rr * 0.9, { sw: 0.8 }); }
  return s + line(x, y, x + Math.sin(ha) * rr * 0.5, y - Math.cos(ha) * rr * 0.5, { sw: 1.8 }) + line(x, y, x + Math.sin(ma) * rr * 0.76, y - Math.cos(ma) * rr * 0.76, { sw: 1 });
}
const scribble = (r, x, y, w, rows, gap = 4, o = {}) => Array.from({ length: rows }, (_, i) => line(x, y + i * gap, x + w * r.range(0.55, 1), y + i * gap, { sw: 0.8, op: 0.55, ...o })).join('');
const steam = (x, y, n = 3, h = 22) => Array.from({ length: n }, (_, i) => path(`M${x + i * 7} ${y}q-4 ${-h / 4} 0 ${-h / 2}t0 ${-h / 2}`, 'none', { sw: 1, stroke: P.white, op: 0.9 })).join('');
const flame = (x, y, k = 1) => path(`M${x - 4 * k} ${y}Q${x - 5 * k} ${y - 6 * k} ${x} ${y - 11 * k}Q${x + 5 * k} ${y - 6 * k} ${x + 4 * k} ${y}Z`, P.orange, { sw: 1 }) + path(`M${x - 1.8 * k} ${y}Q${x - 2 * k} ${y - 3 * k} ${x} ${y - 6 * k}Q${x + 2 * k} ${y - 3 * k} ${x + 1.8 * k} ${y}Z`, P.yellow, { sw: 0 });
function carton(r, x, y, w, h, col) {
  const k = col || r.pick([P.wood, '#b98a5a', '#c49a68', P.sand]);
  return rect(x, y, w, h, k, { sw: 1.3 }) + line(x + w / 2, y, x + w / 2, y + h * 0.3, { sw: 2.2, stroke: mix(k, '#ffffff', 0.45) }) + (w > 22 && r.chance(0.6) ? rect(x + w * 0.58, y + h * 0.5, w * 0.3, h * 0.3, P.white, { sw: 0.7 }) : '');
}
const plant = (x, y, k = 1, col = P.green) => rect(x - 7 * k, y - 14 * k, 14 * k, 14 * k, P.white, { sw: 1.1, rx: 2 })
  + [[-9, -30], [0, -38], [9, -30], [-4, -24], [5, -26]].map(([dx, dy]) => ellipse(x + dx * k, y + dy * k, 5 * k, 9 * k, col, { sw: 1, tf: `rotate(${dx * 3} ${x + dx * k} ${y + dy * k})` })).join('');
// a rooftop line with its windows lit inline (no holes, so people can stand in front)
function cityline(c, x, y, w, h, o = {}) {
  const r = c.r;
  let s = '', bx = x - 4;
  const base = mix(c.T.sky[1], P.slate, c.dark ? 0.75 : 0.45);
  while (bx < x + w) {
    const bw = r.range(o.min || 16, o.max || 38), bh = r.range(h * (o.lo ?? 0.3), h), by = y + h - bh, col = mix(base, r.pick([P.brick, P.sand, P.slate]), 0.25);
    s += rect(bx, by, bw, bh + 2, col, { sw: 1.2 });
    if (o.tanks && bh < h * 0.7 && r.chance(0.4)) { const tx = bx + bw * 0.3; s += line(tx, by, tx, by - 5, { sw: 1 }) + line(tx + 8, by, tx + 8, by - 5, { sw: 1 }) + rect(tx - 1, by - 13, 10, 8, mix(col, P.wood, 0.5), { sw: 1 }) + poly([[tx - 2, by - 13], [tx + 4, by - 17], [tx + 10, by - 13]], mix(col, P.dark, 0.4), { sw: 1 }); }
    for (let wy = by + 4; wy < y + h - 4; wy += 7) for (let wx = bx + 3; wx < bx + bw - 4; wx += 6) s += rect(wx, wy, 3, 4, c.dark && r.chance(0.45) ? P.glow : mix(col, INK, 0.3), { sw: 0 });
    bx += bw;
  }
  return c.clip(rect(x, y, w, h, '#fff', { sw: 0 }), s);
}
// The view through a window, so the hour shows. kind: towers river bridge low street yard
function view(c, x, y, w, h, kind = 'towers') {
  const r = c.r;
  let s = sky(c, x, y, w, h, { skyline: false });
  if (kind === 'towers') {
    // somebody else's glass tower, close: a grid of windows, a few lit
    for (let bx = x - r.range(0, 30); bx < x + w;) {
      const bw = r.range(60, 110), top = y + r.range(-10, h * 0.25), col = r.pick(['#8fa5b4', '#a6aeb0', mix(P.sand, P.gray, 0.4), '#7d8f9c']);
      s += rect(bx, top, bw - 6, y + h - top + 4, mix(col, c.T.sky[1], c.dark ? 0.1 : 0.25), { sw: 1.1 });
      for (let wy = top + 6; wy < y + h; wy += 10) for (let wx = bx + 4; wx < bx + bw - 12; wx += 9) s += rect(wx, wy, 6, 6, c.dark ? (r.chance(0.4) ? P.glow : '#2a3550') : mix(col, P.white, r.chance(0.2) ? 0.6 : 0.25), { sw: 0.5 });
      bx += bw;
    }
  } else if (kind === 'river' || kind === 'bridge') {
    const wl = y + h * 0.62;
    s += cityline(c, x, y + h * 0.3, w, wl - (y + h * 0.3) + 1, { lo: 0.25 });
    s += rect(x, wl, w, y + h - wl, c.dark ? '#24304a' : mix(P.sea, P.blue, 0.3), { sw: 0 });
    for (let i = 0; i < 5; i++) { const lx = x + r.range(0, w); s += line(lx, wl + r.range(4, h * 0.35), lx + r.range(8, 20), wl + r.range(4, h * 0.35), { sw: 0.8, stroke: P.white, op: 0.6 }); }
    if (kind === 'bridge') {
      const by = y + h * 0.5, t1 = x + w * 0.25, t2 = x + w * 0.85;
      for (const tx of [t1, t2]) s += rect(tx - 4, y + h * 0.12, 8, wl - y - h * 0.12, mix(P.slate, c.T.sky[1], 0.3), { sw: 1 }) + rect(tx - 6, y + h * 0.2, 12, 4, mix(P.slate, c.T.sky[1], 0.3), { sw: 0.8 });
      s += path(`M${x - 10} ${by - 30}Q${(x + t1) / 2} ${by} ${t1} ${y + h * 0.13}Q${(t1 + t2) / 2} ${by + 4} ${t2} ${y + h * 0.13}Q${t2 + 30} ${by - 10} ${x + w + 10} ${by - 20}`, 'none', { sw: 1.3 });
      s += rect(x - 2, by, w + 4, 5, mix(P.slate, c.T.sky[1], 0.2), { sw: 1 });
      if (c.dark) for (let lx = x + 6; lx < x + w; lx += 14) s += circle(lx, by + 2.5, 1.2, P.glow, { sw: 0 });
    }
  } else if (kind === 'low' || kind === 'yard') {
    s += cityline(c, x, y + h * 0.35, w, h * 0.65, { tanks: true, lo: 0.35, min: 24, max: 50 });
    if (kind === 'yard') {
      s += rect(x, y + h * 0.78, w, h * 0.22, mix(P.concrete, c.T.sky[1], 0.3), { sw: 0 });
      for (let i = 0; i < 3; i++) { const cx = x + r.range(0, w - 30); s += rect(cx, y + h * 0.7, 34, h * 0.14, r.pick([P.rust, P.blue, P.green, P.red]), { sw: 1 }) + shade(cx, y + h * 0.7, 34, h * 0.14, 'vlines', 0.6); }
    }
  } else { // street: the building across, the sidewalk
    const gy = y + h * 0.84;
    for (let bx = x - 10; bx < x + w + 10;) {
      const bw = r.range(34, 60), col = mix(r.pick([P.brick, P.sand, P.gray, P.rust]), c.T.sky[1], 0.2), bt = y + h * r.range(0.05, 0.25);
      s += rect(bx, bt, bw, gy - bt, col, { sw: 1.1 });
      for (let wy = bt + 6; wy < gy - 20; wy += 14) for (let wx = bx + 5; wx < bx + bw - 8; wx += 11) s += rect(wx, wy, 6, 8, c.dark && r.chance(0.5) ? P.glow : mix(P.navy, P.slate, 0.5), { sw: 0.6 });
      s += rect(bx + 2, gy - 22, bw - 4, 5, r.pick([P.red, P.green, P.navy, P.mustard]), { sw: 0.7 }) + rect(bx + 3, gy - 17, bw - 6, 17, c.dark ? mix(P.glow, P.wood, 0.3) : mix(P.navy, P.slate, 0.4), { sw: 0.8 });
      bx += bw;
    }
    s += rect(x, gy, w, y + h - gy, mix(P.concrete, c.T.sky[1], 0.25), { sw: 0 }) + line(x, gy, x + w, gy, { sw: 0.8 });
    if (kind === 'el') {
      const ey = y + h * 0.28, ec = mix(P.green, P.dark, 0.45);
      s += rect(x, ey, w, 12, ec, { sw: 1.2 }) + shade(x, ey, w, 12, 'cross', 0.6) + rect(x, ey + 12, w, 4, mix(P.green, P.dark, 0.6), { sw: 0.8 });
      for (let px = x + 12; px < x + w; px += 46) s += rect(px, ey + 16, 6, gy - ey - 16, ec, { sw: 1 });
    }
    if (c.dark || c.dim) { const lx = x + w * 0.7; s += line(lx, gy, lx, y + h * 0.3, { sw: 2, stroke: P.slate }) + ellipse(lx, y + h * 0.3, 5, 2.5, P.glow, { sw: 0.6 }); }
  }
  if (c.wx === 'snow' && kind !== 'towers') s += rect(x, y + h - 4, w, 4, '#f4f6f6', { sw: 0 });
  s += precip(c, x, y, w, h);
  return c.clip(rect(x, y, w, h, '#fff', { sw: 0 }), s);
}
// A ribbon window: view, mullions, sill
function windows(c, x, y, w, h, kind, o = {}) {
  let s = view(c, x, y, w, h, kind);
  if (o.blinds) for (let i = 0; i < o.blinds; i++) s += rect(x, y + 1 + i * 6, w, 4.5, P.cream, { sw: 0.7 });
  s += rect(x, y, w, h, 'none', { sw: 2.4 });
  const n = o.panes || Math.max(1, Math.round(w / 64));
  for (let i = 1; i < n; i++) s += line(x + (w * i) / n, y, x + (w * i) / n, y + h, { sw: o.mull || 2 });
  if (o.grid) s += line(x, y + h * 0.55, x + w, y + h * 0.55, { sw: 1.4 });
  if (o.sill !== false) s += rect(x - 3, y + h, w + 6, 5, o.sillCol || P.white, { sw: 1.3 });
  return s;
}
// a task chair seen from the front, its seat at sy (chair under a sitter of scale s)
function taskChair(x, fy, s, col = P.dark) {
  const sy = fy - 32 * s;
  return rect(x - 15 * s, sy - 48 * s, 30 * s, 40 * s, col, { rx: 6 * s, sw: 1.4 }) + rect(x - 16 * s, sy - 3 * s, 32 * s, 6 * s, col, { rx: 3 }) + line(x, sy + 3 * s, x, fy - 6, { sw: 3 })
    + line(x - 14 * s, fy - 2, x + 14 * s, fy - 2, { sw: 2.4 }) + circle(x - 14 * s, fy, 2.4, col) + circle(x + 14 * s, fy, 2.4, col);
}
const CARPET = { gray: ['#7d8792', 'dots'], blue: ['#5d6f8c', 'dots'], green: ['#6f7f6a', 'dots'], wood: [P.wood, 'planks'], concrete: ['#b7b2a6', null], tan: ['#a8977a', 'dots'] };

// ---- 1. open-office -----------------------------------------------------------------
// Two desks facing us (seats cut at the desktop), an aisle between them, a ribbon window onto the
// city, a company sign on the end wall. opts: view, sign, palette (gray blue green wood concrete tan),
// wall, layout ('open' | 'cubicles'), ceiling ('drop' | 'loft'), plants, accent
function openOffice(c) {
  const o = c.opts, r = c.r;
  c.noTint = true;
  const FY = 196, loft = o.ceiling === 'loft', cub = o.layout === 'cubicles';
  const wall = o.wall || (loft ? '#e6ddd0' : '#e4e0d2'), accent = o.accent || P.teal;
  const [floor, fpat] = CARPET[o.palette] || CARPET[loft ? 'wood' : 'gray'];
  let back = rect(0, 0, 400, FY, wall, { sw: 0 });
  if (loft) back += shade(0, 0, 400, FY, 'brick', 0.35);
  back += rect(0, FY, 400, 104, floor, { sw: 0 }) + (fpat ? shade(0, FY, 400, 104, fpat, 0.4) : '') + line(0, FY, 400, FY, { sw: 1.4 });
  // the window wall
  back += windows(c, 96, 30, 304, 118, o.view || 'towers', { panes: loft ? 6 : 5, blinds: loft ? 0 : r.int(1, 3), grid: loft, sillCol: loft ? P.wood : P.white });
  // the end wall: the company name, a clock
  back += rect(0, 0, 96, FY, accent, { sw: 1.4 });
  const sign = String(o.sign || r.pick(['HARBORLINE', 'NORTHSTAR & CO.', 'BRIGHTWORK'])).toUpperCase();
  back += text(48, 66, sign.split(' ')[0], { size: fit(sign.split(' ')[0], 76, 13), fill: P.white, ls: 1 }) + text(48, 82, sign.split(' ').slice(1).join(' '), { size: 8, fill: P.white, ls: 1 });
  back += wallClock(c, 48, 118, 13) + rect(14, 140, 68, 40, P.white, { sw: 1.2 }) + text(48, 150, o.boardText || 'SPRINT 14', { size: 6 }) + Array.from({ length: 3 }, (_, i) => rect(18 + i * 21, 155, 18, 20, P.white, { sw: 0.6 }) + rect(20 + i * 21, 157 + r.int(0, 6), 7, 6, r.pick([P.yellow, P.pink, P.sky]), { sw: 0.5 })).join('');
  // ceiling
  if (loft) {
    back += rect(0, 0, 400, 14, mix(wall, INK, 0.15), { sw: 0 }) + capsule([[-4, 20], [404, 20]], 8, P.steel);
    for (const x of [150, 250, 350]) back += line(x, 0, x, 30, { sw: 1 }) + path(`M${x - 9} 38Q${x} 26 ${x + 9} 38Z`, INK, { sw: 1 }) + ellipse(x, 38, 9, 2, P.glow, { sw: 0.8 });
  } else {
    back += rect(0, 0, 400, 22, P.white, { sw: 0 }) + shade(0, 0, 400, 22, 'tile', 0.3) + line(0, 22, 400, 22, { sw: 1.2 });
    for (const x of [30, 160, 290]) back += tube(x, 8, 84);
  }
  // the far team: a partition with monitors and heads over it
  back += rect(96, 152, 304, 44, cub ? mix(P.sage, P.gray, 0.3) : P.white, { sw: 1.3 }) + (cub ? shade(96, 152, 304, 44, 'cross', 0.3) : '');
  for (let x = 110; x < 390; x += r.int(34, 46)) {
    if (ambient(c) && r.chance(0.35)) back += circle(x + 10, 142, 7, r.pick(['#3b2a20', '#1f1a17', '#c9c2b8', '#a8763e']), { sw: 1 }) + rect(x + 3, 148, 14, 6, r.pick([P.navy, P.plum, P.rust]), { rx: 3, sw: 1 });
    back += rect(x, 134, 22, 16, P.dark, { rx: 1.5, sw: 1.1 }) + rect(x + 2, 136, 18, 12, '#cfe6ec', { sw: 0 }) + rect(x + 9, 150, 4, 3, P.dark, { sw: 0.8 });
  }
  if (o.plants !== false) back += plant(92, 196, 1.3) + plant(392, 152, 0.9, P.olive);
  // two desks facing us
  const DT = 200, s1 = 1.45, fy = DT + Math.round(44 * s1);
  const desk = (x0, w) => {
    let s = '';
    if (cub) s += rect(x0 - 6, 124, w + 12, 76, mix(P.sage, P.gray, 0.3), { sw: 1.4 }) + shade(x0 - 6, 124, w + 12, 76, 'cross', 0.3) + rect(x0 - 8, 120, w + 16, 6, P.gray, { rx: 1.5, sw: 1.2 })
      + rect(x0 + 6, 134, 20, 24, P.white, { sw: 0.8 }) + rect(x0 + 6, 134, 20, 5, P.red, { sw: 0.6 }) + rect(x0 + w - 24, 132, 12, 12, P.yellow, { sw: 0.6 }) + rect(x0 + w - 20, 148, 12, 12, P.pink, { sw: 0.6 });
    const cx = x0 + w / 2;
    s += taskChair(cx, fy, s1, o.chair || P.dark);
    s += rect(x0, DT, w, 6, o.desk || P.white, { rx: 1.5, sw: 1.4 }) + rect(x0 + 4, DT + 6, w - 8, 44, mix(o.desk || P.white, P.gray, 0.35), { sw: 1.3 }) + line(x0 + 6, DT + 50, x0 + 6, DT + 52, { sw: 2 });
    // monitor at the side, a mug, a phone, papers
    s += rect(x0 + w - 34, DT - 30, 30, 22, P.dark, { rx: 2, sw: 1.2 }) + rect(x0 + w - 21, DT - 8, 4, 8, P.dark, { sw: 1 }) + rect(x0 + w - 27, DT - 2, 16, 3, P.dark, { sw: 0.8 });
    s += rect(x0 + 4, DT - 6, 18, 6, P.white, { sw: 0.8, tf: `rotate(-4 ${x0 + 13} ${DT - 3})` }) + rect(x0 + 26, DT - 9, 7, 9, r.pick([P.red, P.teal, P.mustard, P.white]), { rx: 1.5, sw: 1 });
    return s;
  };
  back += desk(26, 108) + desk(266, 108);
  if (has('filing-cabinet') && !cub) back += prop('filing-cabinet', 190, FY + 2, 0.9);
  else back += rect(176, 150, 28, 48, P.gray, { sw: 1.2 }) + line(176, 166, 204, 166, { sw: 1 }) + line(176, 182, 204, 182, { sw: 1 });
  back += rect(184, 140, 14, 10, P.white, { sw: 0.8 });
  return {
    back,
    slots: {
      left: { x: 120, y: 280, s: 1.85 }, center: { x: 200, y: 282, s: 1.9 }, right: { x: 284, y: 280, s: 1.85 },
      'back-left': { x: 158, y: 226, s: 1.35 }, 'back-center': { x: 200, y: 222, s: 1.3 }, 'back-right': { x: 244, y: 226, s: 1.35 },
      'desk-1': { x: 80, y: fy, s: s1, seat: true, cut: DT + 1, face: 0 }, 'desk-2': { x: 320, y: fy, s: s1, seat: true, cut: DT + 1, face: 0 },
    },
    crowd: [{ x: 180, y: 200, s: 1.1 }, { x: 226, y: 204, s: 1.15 }, { x: 150, y: 214, s: 1.25 }, { x: 252, y: 218, s: 1.3 }, { x: 10, y: 262, s: 1.7 }, { x: 392, y: 264, s: 1.7 }, { x: 60, y: 288, s: 1.95 }, { x: 340, y: 290, s: 1.95 }, { x: 150, y: 296, s: 2 }],
  };
}

// ---- 2. conference-room ----------------------------------------------------------------
// A long table across the room, three seats behind it facing us (cut at the tabletop), a seat at each end,
// a screen on the far wall. opts: wall ('window' | 'glass' | 'panel'), view, room (name plaque), screen
// (slide title), table ('wood' | 'white' | 'dark'), palette, food ('pizza' | 'bagels' | 'none'), chairs
function conference(c) {
  const o = c.opts, r = c.r;
  c.noTint = true;
  const FY = 200, wallKind = o.wall || 'window';
  const [floor, fpat] = CARPET[o.palette] || CARPET.gray;
  const wallCol = wallKind === 'panel' ? mix(P.woodDark, P.wood, 0.4) : '#e6e2d6';
  let back = rect(0, 0, 400, FY, wallCol, { sw: 0 }) + (wallKind === 'panel' ? shade(0, 0, 400, FY, 'vlines', 0.3) : '');
  back += rect(0, FY, 400, 100, floor, { sw: 0 }) + (fpat ? shade(0, FY, 400, 100, fpat, 0.4) : '') + line(0, FY, 400, FY, { sw: 1.4 });
  back += rect(0, 0, 400, 20, P.white, { sw: 0 }) + line(0, 20, 400, 20, { sw: 1 }) + tube(150, 7, 100);
  // left: window or glass wall onto the floor
  if (wallKind === 'glass') {
    back += rect(0, 20, 96, FY - 20, '#dfe8ea', { sw: 0 }) + rect(0, 110, 96, 36, P.white, { sw: 1 }) + rect(10, 96, 18, 14, P.dark, { sw: 1 }) + rect(54, 98, 18, 12, P.dark, { sw: 1 });
    if (ambient(c)) back += circle(40, 96, 6, '#3b2a20', { sw: 1, op: 0.7 }) + rect(32, 102, 16, 10, P.plum, { rx: 3, sw: 1, op: 0.7 });
    back += rect(0, 120, 96, 6, P.white, { sw: 0, op: 0.7 }) + line(8, 30, 30, 70, { sw: 1.2, stroke: P.white, op: 0.8 }) + rect(0, 20, 96, FY - 20, 'none', { sw: 2.2 }) + line(48, 20, 48, FY, { sw: 1.2 });
  } else back += windows(c, 4, 34, 86, 130, o.view || 'towers', { panes: 2, blinds: r.int(0, 3) });
  // the screen (or the whiteboard in a panelled room)
  const sx = 120, sw_ = 162, sy = 34, sh = 88;
  back += rect(sx, sy, sw_, sh, P.dark, { rx: 3 }) + rect(sx + 5, sy + 5, sw_ - 10, sh - 10, P.white, { sw: 0 });
  const title = String(o.screen || r.pick(['Q3 REVIEW', 'ROADMAP', 'BUDGET FY27', 'WEEKLY SYNC'])).toUpperCase();
  back += text(sx + sw_ / 2, sy + 18, title, { size: fit(title, sw_ - 20, 9), fill: P.navy });
  for (let i = 0; i < 6; i++) { const h = r.int(8, 40); back += rect(sx + 14 + i * 13, sy + 76 - h, 9, h, i === 5 ? P.red : P.blue, { sw: 0.6 }); }
  back += line(sx + 10, sy + 76, sx + 94, sy + 76, { sw: 1 }) + circle(sx + 126, sy + 50, 20, P.sage, { sw: 0.8 }) + path(`M${sx + 126} ${sy + 50}L${sx + 126} ${sy + 30}A20 20 0 0 1 ${sx + 144} ${sy + 58}Z`, P.mustard, { sw: 0.8 });
  back += rect(sx + 60, sy + sh + 6, 42, 8, P.dark, { rx: 2, sw: 1 }) + circle(sx + 81, sy + sh + 10, 2, P.green, { sw: 0 });
  // right wall: the room's name, a whiteboard
  const room = String(o.room || r.pick(['HUDSON', 'BAY 3', 'THE LIBRARY'])).toUpperCase();
  back += rect(302, 30, 96, 84, P.white, { sw: 1.6 }) + path('M312 46q10 -8 20 0t20 0', 'none', { sw: 1.2, stroke: P.blue }) + circle(326, 74, 9, 'none', { sw: 1.2, stroke: P.red }) + line(338, 74, 356, 74, { sw: 1.2, stroke: P.red }) + rect(364, 66, 14, 14, 'none', { sw: 1.2, stroke: P.green }) + scribble(r, 312, 92, 70, 3, 5, { stroke: P.navy }) + rect(302, 114, 96, 4, P.gray, { sw: 1 });
  back += board(316, 128, 70, 14, room, P.navy, P.white, { size: 7 }) + rect(386, 150, 6, 30, P.steel, { sw: 1 });
  // the chairs behind the table and at its ends
  const T = 196, s1 = 1.4, fy = T + Math.round(44 * s1), seats = [146, 200, 254], ch = o.chairs || P.dark;
  for (const x of seats) back += taskChair(x, fy, s1, ch);
  back += taskChair(78, 276, 1.65, ch) + taskChair(322, 276, 1.65, ch);
  // the table
  const tc = { wood: P.wood, white: P.white, dark: P.woodDark }[o.table || 'wood'];
  back += rect(118, T + 6, 10, 56, P.dark, { sw: 1.2 }) + rect(272, T + 6, 10, 56, P.dark, { sw: 1.2 }) + rect(100, 256, 46, 5, P.dark, { rx: 2 }) + rect(254, 256, 46, 5, P.dark, { rx: 2 });
  back += rect(96, T, 208, 8, tc, { rx: 3, sw: 1.5 }) + rect(102, T + 8, 196, 18, mix(tc, INK, 0.25), { sw: 1.2 });
  back += poly([[194, T], [210, T], [202, T - 6]], P.dark, { sw: 1 }) + rect(122, T - 13, 9, 13, P.sky, { rx: 2, op: 0.85, sw: 1 }) + rect(268, T - 4, 20, 4, P.white, { sw: 0.9 });
  const food = o.food || r.pick(['none', 'pizza', 'bagels']);
  if (food === 'pizza') back += rect(214, T - 6, 36, 6, P.white, { sw: 1 }) + rect(216, T - 10, 32, 4, P.white, { sw: 0.9 });
  if (food === 'bagels') back += ellipse(232, T - 2, 18, 3, P.wood, { sw: 1 }) + circle(226, T - 5, 4, P.mustard, { sw: 0.8 }) + circle(236, T - 5, 4, mix(P.wood, P.mustard, 0.5), { sw: 0.8 }) + rect(150, T - 14, 10, 14, P.white, { sw: 1 });
  if (has('laptop')) back += prop('laptop', 166, T, 1.2);
  return {
    back,
    slots: {
      left: { x: 120, y: 282, s: 1.85 }, center: { x: 200, y: 284, s: 1.9 }, right: { x: 282, y: 282, s: 1.85 },
      'back-left': { x: 60, y: 222, s: 1.4 }, 'back-center': { x: 200, y: 216, s: 1.32, cut: T + 1 }, 'back-right': { x: 342, y: 222, s: 1.4 },
      'seat-1': { x: seats[0], y: fy, s: s1, seat: true, cut: T + 1, face: 0 }, 'seat-2': { x: seats[1], y: fy, s: s1, seat: true, cut: T + 1, face: 0 }, 'seat-3': { x: seats[2], y: fy, s: s1, seat: true, cut: T + 1, face: 0 },
      'end-left': { x: 78, y: 276, s: 1.65, seat: true, face: 1 }, 'end-right': { x: 322, y: 276, s: 1.65, seat: true, face: -1 },
      'at-screen': { x: 108, y: 214, s: 1.35, face: 1 },
    },
    crowd: [{ x: 30, y: 222, s: 1.4 }, { x: 372, y: 222, s: 1.4 }, { x: 78, y: 276, s: 1.65, seat: true }, { x: 322, y: 276, s: 1.65, seat: true }, { x: 150, y: 292, s: 1.95 }, { x: 252, y: 294, s: 1.95 }, { x: 16, y: 288, s: 1.95 }, { x: 388, y: 288, s: 1.95 }],
  };
}

// ---- 3. kitchen-line -----------------------------------------------------------------
// Seen from the expo side: the pass across the room (cooks behind it, cut at its top), the range and
// hood behind them, the ticket rail overhead. opts: cuisine (diner italian wok steak soul taqueria),
// tile (wall colour), sign (a sign over the line), tickets (count), hood
function kitchenLine(c) {
  const o = c.opts, r = c.r;
  c.noTint = true;
  const cu = o.cuisine || 'diner', FY = 196, PT = 178;
  const tile = o.tile || { diner: P.white, italian: '#e9e1c6', wok: '#e6efe6', steak: '#2f2b28', soul: '#f1e6c8', taqueria: '#f3e3a8' }[cu] || P.white;
  let back = rect(0, 0, 400, FY, tile, { sw: 0 }) + shade(0, 20, 400, FY - 20, cu === 'steak' ? 'brick' : 'tile', cu === 'steak' ? 0.5 : 0.45);
  back += rect(0, FY, 400, 104, '#a8553c', { sw: 0 }) + shade(0, FY, 400, 104, 'tile', 0.6) + line(0, FY, 400, FY);
  // hood over the range, filters, fire system
  const hood = o.hood || P.steel;
  back += poly([[-4, 0], [404, 0], [404, 58], [-4, 58]], hood, { sw: 1.4 }) + rect(10, 40, 380, 14, '#7f898f', { sw: 1.2 }) + shade(10, 40, 380, 14, 'vlines', 0.8) + rect(330, 14, 46, 12, P.white, { sw: 0.8 }) + text(353, 23, 'FIRE SYS', { size: 5.5 });
  for (const x of [60, 200, 340]) back += rect(x - 12, 56, 24, 5, P.glow, { sw: 0.8 });
  // the back shelf: pans, squeeze bottles, plates; the range under it
  back += rect(0, 112, 400, 5, P.steel, { sw: 1.2 });
  for (let i = 0; i < 6; i++) back += poly([[16 + i * 12, 112], [25 + i * 12, 112], [24 + i * 12, 96], [21.5 + i * 12, 90], [19.5 + i * 12, 90], [17 + i * 12, 96]], r.pick([P.yellow, P.red, P.cream, P.green, P.white]), { sw: 1 });
  for (let i = 0; i < 4; i++) back += ellipse(140 + i * 26, 104, 11, 8, '#3a3632', { sw: 1.1 }) + line(140 + i * 26, 96, 140 + i * 26, 88, { sw: 1.6 });
  back += Array.from({ length: 6 }, (_, i) => rect(300, 108 - i * 3, 34, 3, P.white, { rx: 1.5, sw: 0.9 })).join('') + rect(350, 92, 40, 20, P.steel, { sw: 1.1 }) + line(350, 99, 390, 99, { sw: 0.8 }) + line(350, 105, 390, 105, { sw: 0.8 });
  const sign = o.sign || { diner: 'NO SUBSTITUTIONS', italian: 'FAMIGLIA', wok: 'WOK STATION', steak: 'TEMPS: R MR M MW W', soul: 'SUNDAY SUPPER', taqueria: 'TACOS AL PASTOR' }[cu];
  back += board(130, 66, 140, 16, String(sign).toUpperCase(), cu === 'steak' ? P.cream : P.navy, cu === 'steak' ? INK : P.white, { size: 8 });
  back += board(20, 66, 70, 16, '86: ' + r.pick(['SHORT RIB', 'SALMON', 'FLAN', 'OXTAIL', 'CLAMS']), P.white, P.red, { size: 6.5 });
  back += rect(-4, 140, 408, 56, '#8d9399', { sw: 1.4 }) + rect(-4, 136, 408, 6, '#3a3632', { rx: 1 });
  for (let i = 0; i < 12; i++) back += circle(14 + i * 34, 152, 3, i % 4 === 1 ? P.red : P.dark, { sw: 1 });
  back += rect(10, 162, 120, 34, '#7f858b', { sw: 1.2 }) + rect(140, 162, 120, 34, '#7f858b', { sw: 1.2 }) + rect(270, 162, 126, 34, '#7f858b', { sw: 1.2 }) + capsule([[16, 168], [124, 168]], 2, P.steel) + capsule([[146, 168], [254, 168]], 2, P.steel) + capsule([[276, 168], [390, 168]], 2, P.steel);
  // things cooking on the range (visible between the cooks)
  if (cu === 'wok') for (const x of [70, 200, 330]) back += flame(x - 8, 136, 0.9) + flame(x + 8, 136, 0.9) + path(`M${x - 24} 122Q${x} 142 ${x + 24} 122Z`, '#3a3632', { sw: 1.4 }) + capsule([[x + 22, 124], [x + 40, 114]], 2.4, P.woodDark) + steam(x - 8, 118, 3, 20);
  else {
    back += flame(64, 136, 0.6) + flame(80, 136, 0.6) + rect(52, 104, 40, 32, P.steel, { rx: 2 }) + rect(48, 100, 48, 5, P.steel, { rx: 2 }) + steam(62, 96, 3, 24);
    back += flame(196, 136, 0.5) + rect(182, 128, 36, 8, '#3a3632', { rx: 2 }) + capsule([[218, 131], [236, 126]], 2.4, '#3a3632');
    back += cu === 'diner' || cu === 'taqueria' ? rect(270, 130, 110, 6, '#3a3632', { sw: 1.2 }) + [290, 312, 336, 358].map(x => ellipse(x, 129, 8, 2.4, r.pick([P.mustard, P.wood, P.cream]), { sw: 0.8 })).join('') + steam(300, 124, 2, 16)
      : flame(330, 136, 0.6) + rect(312, 114, 36, 22, P.steel, { rx: 2 }) + steam(322, 110, 2, 18);
  }
  // the ticket rail: a steel shelf high over the pass, tickets hanging
  back += rect(-4, 182, 408, 4, P.steel, { sw: 0 });
  // the pass itself: steel top, heat lamps above, plates up
  let mid = rect(-4, PT, 408, 7, P.steel, { rx: 1, sw: 1.4 }) + rect(-4, PT + 7, 408, 262 - PT - 7, '#aab3b8', { sw: 1.4 }) + shade(-4, 246, 408, 16, 'hlines', 0.6) + line(130, PT + 7, 130, 262, { sw: 1.2 }) + line(270, PT + 7, 270, 262, { sw: 1.2 }) + rect(-4, 262, 408, 4, '#3a3632', { sw: 0 });
  mid += line(30, PT + 20, 60, PT + 20, { sw: 2.6 }) + line(340, PT + 20, 370, PT + 20, { sw: 2.6 });
  const food = { diner: [P.mustard, P.wood], italian: [P.red, P.cream], wok: [P.green, P.orange], steak: [P.woodDark, P.green], soul: [P.wood, P.mustard], taqueria: [P.green, P.red] }[cu] || [P.rust, P.green];
  for (const x of [60, 340]) mid += ellipse(x, PT - 1, 17, 3.6, P.white, { sw: 1.1 }) + ellipse(x - 2, PT - 4, 9, 3.6, food[0], { sw: 0.9 }) + circle(x + 7, PT - 5, 2.6, food[1], { sw: 0.7 });
  mid += circle(160, PT - 4, 4.6, P.mustard, { sw: 1 }) + circle(160, PT - 9, 1.4, P.dark, { sw: 0 });
  // heat lamp shelf and the ticket rail up top (behind everyone's heads)
  let top = rect(-4, 84, 408, 5, P.steel, { sw: 1.2 }) + rect(-4, 89, 408, 3, P.dark, { sw: 0 });
  const nt = o.tickets ?? r.int(5, 11);
  for (let i = 0; i < nt; i++) { const x = 10 + i * (380 / Math.max(1, nt)), h = r.int(14, 22); top += rect(x, 91, 13, h, i === 0 ? P.pink : P.white, { sw: 0.8 }) + scribble(r, x + 2, 95, 9, Math.floor(h / 5) - 1, 4.4); }
  // ambient cooks behind the pass when the room is busy
  const nc = ambient(c) ? [0, 1, 2, 2][c.o.crowd || 0] : 0;
  const whites = L => ({ ...L, top: P.white, bot: '#3b3f4a', apron: true, skirt: false });
  let cooks = '';
  if (nc >= 1) cooks += person(whites(c.extra()), { x: 150, y: 228, s: 1.28, face: 2, arm: 'fwd' });
  if (nc >= 2) cooks += person(whites(c.extra()), { x: 262, y: 246, s: 1.42, face: 0, arm: 'fwd', arm2: 'fwd' });
  if (cooks) back += c.clip(rect(0, 0, 400, PT + 1, '#fff', { sw: 0 }), cooks);
  back += top + mid;
  return {
    back,
    slots: {
      left: { x: 110, y: 282, s: 1.85 }, center: { x: 200, y: 284, s: 1.9 }, right: { x: 292, y: 282, s: 1.85 },
      'back-left': { x: 70, y: 230, s: 1.3, cut: PT + 1, face: 2 }, 'back-center': { x: 236, y: 230, s: 1.3, cut: PT + 1, face: 2 }, 'back-right': { x: 340, y: 230, s: 1.3, cut: PT + 1, face: 2 },
      'line-1': { x: 100, y: 248, s: 1.45, cut: PT + 1, face: 0 }, 'line-2': { x: 200, y: 248, s: 1.45, cut: PT + 1, face: 0 }, 'line-3': { x: 300, y: 248, s: 1.45, cut: PT + 1, face: 0 },
      'at-pass': { x: 150, y: 276, s: 1.8, face: 2 },
    },
    crowd: [{ x: 30, y: 270, s: 1.75 }, { x: 372, y: 270, s: 1.75 }, { x: 250, y: 276, s: 1.8 }, { x: 18, y: 290, s: 1.95 }, { x: 386, y: 290, s: 1.95 }, { x: 60, y: 296, s: 2 }, { x: 140, y: 292, s: 1.95 }, { x: 330, y: 298, s: 2 }],
  };
}

// ---- 4. warehouse-floor --------------------------------------------------------------
// Pallet racking across the back, a roll-up bay door, a forklift with a driver's seat (cut at the cowl).
// opts: goods (cartons produce paper tires drinks), rack (rack colour), door (bool), forklift (bool),
// liftColor, sign (banner over the racking), aisle (letter), floor
function forklift(c, fx, col, load) {
  const r = c.r;
  let s = '';
  // mast and forks at the front (left), the load on the forks
  s += rect(fx - 74, 128, 7, 150, '#3a3632', { sw: 1.2 }) + rect(fx - 62, 128, 7, 150, '#3a3632', { sw: 1.2 }) + line(fx - 70, 150, fx - 58, 150, { sw: 1.4 }) + line(fx - 70, 200, fx - 58, 200, { sw: 1.4 });
  s += rect(fx - 128, 270, 66, 5, '#3a3632', { sw: 1.1 }) + rect(fx - 72, 246, 10, 30, '#3a3632', { sw: 1 });
  if (load) s += P_('pallet', fx - 98, 270, 0.8, rect(fx - 126, 262, 56, 8, P.wood, { sw: 1 })) + carton(r, fx - 124, 232, 24, 31) + carton(r, fx - 98, 238, 24, 25) + carton(r, fx - 120, 210, 34, 22);
  // the body, counterweight, wheels
  s += path(`M${fx - 56} 278L${fx - 56} 234L${fx - 18} 234L${fx + 4} 214L${fx + 62} 214L${fx + 70} 236L${fx + 70} 278Z`, col, { sw: 1.6 });
  s += rect(fx + 30, 222, 40, 54, mix(col, INK, 0.35), { rx: 4, sw: 1.3 }) + shade(fx + 30, 222, 40, 54, 'hlines', 0.4) + rect(fx - 50, 246, 40, 6, INK, { sw: 0, op: 0.35 });
  s += circle(fx - 34, 280, 15, '#22262e', { sw: 1.4 }) + circle(fx - 34, 280, 6, P.gray, { sw: 1 }) + circle(fx + 48, 282, 12, '#22262e', { sw: 1.4 }) + circle(fx + 48, 282, 5, P.gray, { sw: 1 });
  // overhead guard, seat back, the wheel
  s += capsule([[fx - 44, 234], [fx - 38, 132]], 3, '#3a3632') + capsule([[fx + 46, 214], [fx + 42, 132]], 3, '#3a3632') + rect(fx - 46, 126, 94, 8, '#3a3632', { rx: 2 }) + shade(fx - 40, 126, 82, 8, 'vlines', 0.8);
  s += rect(fx + 10, 168, 18, 50, P.dark, { rx: 5, sw: 1.3 }) + line(fx - 18, 226, fx - 26, 200, { sw: 2.4 }) + ellipse(fx - 26, 198, 9, 3, P.dark, { sw: 1.4 });
  s += rect(fx + 50, 120, 8, 8, P.orange, { rx: 2, sw: 1 }) + text(fx + 20, 262, 'LIFT ' + r.int(2, 9), { size: 6, fill: P.white });
  return s;
}
function warehouseFloor(c) {
  const o = c.opts, r = c.r;
  c.noTint = true;
  const FY = 236, goods = o.goods || 'cartons', rackCol = o.rack || P.blue, door = o.door !== false, lift = o.forklift !== false;
  let back = rect(0, 0, 400, FY, o.wall || '#c9c4b4', { sw: 0 }) + shade(0, 30, 400, FY - 30, 'brick', 0.25);
  back += rect(0, 0, 400, 26, '#5d5a55', { sw: 0 }) + line(0, 26, 400, 26, { sw: 1.2 });
  for (let x = 20; x < 400; x += 40) back += line(x, 0, x + 20, 26, { sw: 0.8, op: 0.5 });
  for (const x of [70, 200, 330]) back += line(x, 26, x, 34, { sw: 1 }) + poly([[x - 11, 46], [x + 11, 46], [x + 5, 34], [x - 5, 34]], P.steel, { sw: 1.2 }) + ellipse(x, 46, 11, 2.4, P.glow, { sw: 1 });
  back += rect(0, FY, 400, 64, o.floor || '#a9a397', { sw: 0 }) + shade(0, FY, 400, 64, 'dots', 0.45) + line(0, FY, 400, FY);
  back += rect(0, 252, 400, 4, P.yellow, { sw: 0.8 }) + rect(0, 294, 400, 4, P.yellow, { sw: 0.8 });
  // the bay door: daylight and the yard
  const x0 = door ? 96 : -4;
  if (door) {
    back += view(c, 6, 76, 80, FY - 76, 'yard') + rect(6, 60, 80, 22, P.steel, { sw: 1.3 }) + shade(6, 60, 80, 22, 'hlines', 0.8) + rect(6, 60, 80, FY - 60, 'none', { sw: 2.2 }) + rect(0, 54, 92, 7, P.yellow, { sw: 1.2 }) + shade(0, 54, 92, 7, 'hatch', 0.6);
    back += rect(-2, 120, 6, 116, P.yellow, { sw: 1 }) + rect(88, 120, 6, 116, P.yellow, { sw: 1 });
  }
  // racking: uprights, beams, goods by level
  const ups = []; for (let x = x0; x < 404; x += 104) ups.push(x);
  const levels = [92, 158, 228];
  for (const x of ups) back += rect(x, 50, 8, FY - 50, rackCol, { sw: 1.3 }) + shade(x, 50, 8, FY - 50, 'hlines', 0.5);
  const piece = (x, yb, w) => {
    if (goods === 'tires') { let t = ''; for (let k = 0; k < Math.floor(w / 20); k++) for (let j = 0; j < 3; j++) t += ellipse(x + 10 + k * 20, yb - 5 - j * 9, 10, 5, '#22262e', { sw: 1 }) + ellipse(x + 10 + k * 20, yb - 6 - j * 9, 5, 2, P.gray, { sw: 0.6 }); return t; }
    if (goods === 'paper') return Array.from({ length: Math.floor(w / 24) }, (_, k) => rect(x + k * 24, yb - 34, 22, 34, P.white, { sw: 1.1, rx: 1 }) + ellipse(x + 11 + k * 24, yb - 34, 11, 3, P.cream, { sw: 1 })).join('');
    if (goods === 'drinks') return Array.from({ length: Math.floor(w / 18) }, (_, k) => rect(x + k * 18, yb - 22, 16, 22, r.pick([P.red, P.blue, P.green, P.yellow]), { sw: 1 }) + rect(x + 2 + k * 18, yb - 30, 12, 8, P.steel, { sw: 0.8, rx: 3 })).join('');
    if (goods === 'produce') { let t = ''; for (let k = 0; k < Math.floor(w / 24); k++) { const col = r.pick([P.yellow, P.orange, P.green, P.red]); t += rect(x + k * 24, yb - 24, 22, 24, P.wood, { sw: 1 }) + Array.from({ length: 3 }, (_, i) => circle(x + 5 + i * 6 + k * 24, yb - 24, 3, col, { sw: 0.7 })).join('') + line(x + k * 24, yb - 12, x + 22 + k * 24, yb - 12, { sw: 0.6 }); } return t; }
    let t = '', xx = x; while (xx < x + w - 14) { const cw = r.int(16, 28), ch = r.int(18, 32); if (xx + cw > x + w) break; t += carton(r, xx, yb - ch, cw, ch); xx += cw + 2; } return t;
  };
  for (let b = 0; b < ups.length; b++) {
    const a = ups[b] + 8, z = (ups[b + 1] ?? 404);
    for (const y of levels) {
      if (y < FY - 10) back += piece(a + 3, y - 4, z - a - 6) + rect(a, y - 4, z - a, 4, P.wood, { sw: 0.8 }) + rect(a, y, z - a, 6, P.orange, { sw: 1.2 }) + rect(a + 6, y + 1, 12, 4, P.white, { sw: 0.5 }) + text(a + 24, y + 5, `${o.aisle || 'C'}-${b + 1}${y < 120 ? 3 : 2}${r.int(0, 9)}`, { size: 4.2, anchor: 'start' });
      else back += P_('pallet', (a + z) / 2, FY, 1, rect(a + 6, FY - 8, z - a - 12, 8, P.wood, { sw: 1 })) + piece(a + 10, FY - 8, z - a - 20);
    }
  }
  if (o.sign) back += board(140, 30, 150, 15, String(o.sign).toUpperCase(), P.navy, P.white, { size: 8 });
  back += board(door ? 106 : 10, 56, 30, 14, o.aisle || 'C', P.yellow, INK, { size: 10 });
  // a hand truck, a fire extinguisher on its post
  back += rect(door ? 98 : 8, 180, 8, 56, P.red, { sw: 1 }) + P_('fire-extinguisher', door ? 102 : 12, 178, 1.3);
  if (has('pallet-jack')) back += prop('pallet-jack', 150, 284, 1.1);
  if (lift) back += forklift(c, 330, o.liftColor || P.yellow, true);
  const slots = {
    left: { x: 110, y: 280, s: 1.85 }, center: { x: 200, y: 282, s: 1.9 }, right: { x: lift ? 250 : 290, y: 280, s: 1.85 },
    'back-left': { x: 120, y: 246, s: 1.38 }, 'back-center': { x: 200, y: 244, s: 1.35 }, 'back-right': { x: 270, y: 246, s: 1.38 },
  };
  if (lift) slots.forklift = { x: 326, y: 280, s: 1.5, seat: true, cut: 236, face: -1 };
  return {
    back, slots,
    crowd: [{ x: 160, y: 240, s: 1.3 }, { x: 240, y: 241, s: 1.3 }, { x: door ? 40 : 30, y: 236, s: 1.28 }, { x: 60, y: 262, s: 1.6 }, { x: 180, y: 262, s: 1.6 }, { x: 18, y: 286, s: 1.95 }, { x: lift ? 230 : 380, y: 290, s: 1.95 }, { x: 150, y: 296, s: 2 }],
  };
}

// ---- 5. construction-site (outdoors) -----------------------------------------------------
// The neighbour's wall in scaffold, the new frame with rebar, a tower crane, a plywood fence.
// opts: stage ('frame' | 'steel'), crane (bool), fence (colour), fenceText, permit, view ('city' | 'river'), materials (bool)
function constructionSite(c) {
  const o = c.opts, r = c.r;
  const zig = (x0, y0, x1, y1, n, w) => { let d = `M${x0} ${y0}`; for (let i = 1; i <= n; i++) { const t = i / n, k = i % 2 ? w : 0; d += x0 === x1 ? `L${x0 + k} ${y0 + (y1 - y0) * t}` : `L${x0 + (x1 - x0) * t} ${y0 + k}`; } return path(d, 'none', { sw: 1 }); };
  let back = sky(c, 0, 0, 400, 200, { skyline: false });
  if (o.view === 'river') back += cityline(c, 0, 150, 400, 40, { lo: 0.2 }) + rect(0, 188, 400, 14, c.dark ? '#24304a' : mix(P.sea, P.blue, 0.3), { sw: 0 });
  else back += cityline(c, 0, 120, 400, 82, { tanks: true });
  // the neighbour's brick wall in scaffold and netting
  const wallCol = o.wallCol || mix(P.brick, P.gray, 0.25);
  back += rect(-2, 40, 160, 198, wallCol, { sw: 1.4 }) + shade(-2, 40, 160, 198, 'brick', 0.45);
  for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) back += rect(12 + i * 50, 50 + j * 42, 22, 28, c.dark && r.chance(0.4) ? P.glow : '#3a3632', { sw: 1.1 });
  for (const x of [6, 58, 110, 154]) back += capsule([[x, 58], [x, 238]], 2.2, P.steel);
  for (const y of [70, 106, 142]) {
    back += rect(-2, y, 160, 5, P.wood, { sw: 1 }) + line(-2, y + 9, 158, y + 9, { sw: 1.4, stroke: P.steel });
    for (const x of [6, 58, 110]) back += line(x, y + 9, x + (x === 110 ? 44 : 52), y + 36, { sw: 1, stroke: P.dark, op: 0.7 });
  }
  back += rect(-2, 76, 160, 64, o.netting || P.green, { sw: 0, op: 0.25 });
  // the new building
  const cols = [204, 256, 308, 360], steel = o.stage === 'steel';
  const slab = steel ? P.red : P.concrete, colc = steel ? mix(P.red, P.dark, 0.2) : '#bdb6a6';
  for (const y of [66, 110, 154, 198]) {
    back += rect(196, y, 210, steel ? 6 : 7, slab, { sw: 1.3 });
    if (y < 198) for (const x of cols) back += rect(x, y + 7, steel ? 6 : 9, 37, colc, { sw: 1.2 });
    if (steel && y < 198) for (const x of cols.slice(0, 3)) back += line(x + 6, y + 7, x + 52, y + 44, { sw: 1, stroke: colc });
  }
  for (const x of cols) back += rect(x, 205, 9, 33, colc, { sw: 1.2 });
  back += rect(196, 205, 210, 33, P.dark, { sw: 0, op: 0.28 });
  if (!steel) {
    for (const x of cols) for (let k = 0; k < 3; k++) back += line(x + 1.5 + k * 3, 66, x + 1.5 + k * 3, 44 + k * 3, { sw: 1.2, stroke: P.rust }) + circle(x + 1.5 + k * 3, 44 + k * 3, 1.8, P.orange, { sw: 0.7 });
    back += rect(264, 117, 96, 37, o.tarp || P.blue, { sw: 1.2, op: 0.9 });
  } else back += rect(220, 40, 160, 4, P.red, { sw: 1 }) + text(300, 36, String(o.flag || '').toUpperCase(), { size: 6 });
  if (c.dark) for (const y of [96, 140, 184]) for (let x = 210; x < 400; x += 26) back += circle(x, y + 2, 1.8, P.glow, { sw: 0.6 });
  if (c.dark) for (const y of [96, 140, 184]) for (let x = 210; x < 400; x += 26) c.lit(circle(x, y + 2, 1.8, P.glow, { sw: 0.6 }));
  // the crane
  if (o.crane !== false) {
    const mx = 334;
    back += capsule([[mx, 16], [mx, 238]], 2.2, P.yellow) + capsule([[mx + 12, 16], [mx + 12, 238]], 2.2, P.yellow) + zig(mx, 16, mx, 238, 18, 12);
    back += capsule([[70, 16], [404, 16]], 2.2, P.yellow) + capsule([[70, 26], [404, 26]], 2.2, P.yellow) + zig(70, 16, 404, 16, 28, 10);
    back += poly([[mx, 16], [mx + 6, -2], [mx + 12, 16]], P.yellow, { sw: 1.2 }) + rect(mx - 14, 27, 14, 13, P.yellow, { sw: 1.2 }) + rect(mx - 11, 30, 8, 6, P.sky, { sw: 0.8 });
    const hx = 150 + r.int(-20, 20);
    back += rect(hx - 3, 26, 6, 4, P.dark, { sw: 1 }) + line(hx, 30, hx, 54, { sw: 1 }) + rect(hx - 4, 54, 8, 7, P.yellow, { sw: 1 }) + line(hx, 61, hx - 18, 72, { sw: 0.9 }) + line(hx, 61, hx + 18, 72, { sw: 0.9 }) + rect(hx - 24, 72, 48, 6, steel ? P.red : P.wood, { sw: 1.2 });
    if (c.dark || c.dim) c.lit(circle(mx + 6, -1, 2.4, P.red, { sw: 0.6 }));
  }
  // plywood fence on the street side
  const ply = o.fence || '#2f5d4f', stc = ply === P.white ? P.navy : P.white;
  back += rect(-2, 176, 196, 62, ply, { sw: 1.6 }) + rect(-2, 172, 196, 5, P.wood, { sw: 1.2 });
  for (let x = 38; x < 194; x += 40) back += line(x, 177, x, 238, { sw: 1, op: 0.6 });
  const ft = String(o.fenceText || 'POST NO BILLS').toUpperCase();
  back += text(96, 196, ft, { size: fit(ft, 180, 9), fill: stc, ls: 1, op: 0.9 }) + text(150, 228, 'POST NO BILLS', { size: 6, fill: stc, ls: 1, op: 0.7 });
  back += rect(16, 204, 26, 30, P.white, { sw: 0.9 }) + text(29, 211, 'PERMIT', { size: 4.2 }) + text(29, 218, String(o.permit || 'NB ' + r.int(100, 999)), { size: 4 }) + scribble(r, 19, 222, 20, 3, 4) + rect(48, 206, 22, 14, P.yellow, { sw: 0.8 }) + text(59, 215, 'HARD HAT', { size: 4 });
  // dirt, tracks, puddles or snow
  back += rect(0, 238, 400, 62, '#b49c76', { sw: 0 }) + shade(0, 238, 400, 62, 'dots', 0.5) + line(0, 238, 400, 238);
  back += path('M0 262Q120 254 260 270T420 266M0 270Q120 262 260 278T420 274', 'none', { sw: 1, op: 0.35 });
  if (c.wx === 'rain') back += ellipse(84, 284, 34, 5, mix(c.T.sky[1], P.slate, 0.3), { sw: 0.8 }) + ellipse(300, 262, 24, 3, mix(c.T.sky[1], P.slate, 0.3), { sw: 0.6 });
  if (c.wx === 'snow') back += rect(0, 236, 400, 6, '#f4f6f6', { sw: 0, rx: 3 }) + ellipse(84, 284, 40, 5, '#f4f6f6', { sw: 0 });
  // materials: rebar on dunnage, a stack of plywood to sit on, cones, a dumpster
  if (o.materials !== false) {
    for (const x of [252, 330]) back += rect(x - 10, 262, 20, 8, P.woodDark, { sw: 1 });
    for (let i = 0; i < 6; i++) back += capsule([[226 + (i % 2) * 3, 260 - i * 2.2], [404, 259 - i * 2.2]], 2, P.rust);
  }
  for (let i = 0; i < 6; i++) back += rect(318, 238 + i * 9.7, 60, 9.7, i % 2 ? P.sand : mix(P.sand, P.wood, 0.4), { sw: 1 });
  back += rect(322, 230, 12, 8, P.white, { sw: 1, rx: 1 });
  back += P_('traffic-cone', 150, 290, 1.4, poly([[142, 290], [158, 290], [153, 262], [147, 262]], P.orange, { sw: 1.3 }));
  if (c.dark || c.dim) { back += rect(196, 160, 4, 78, P.slate, { sw: 1 }) + rect(190, 154, 16, 8, P.slate, { sw: 1 }); c.lit(rect(192, 156, 12, 4, P.glow, { sw: 0 })); pool(c, 198, 262, 90, 16, P.glow, 0.3); }
  return {
    back, front: precip(c),
    slots: {
      left: { x: 110, y: 282, s: 1.85 }, center: { x: 200, y: 284, s: 1.9 }, right: { x: 280, y: 282, s: 1.85 },
      'back-left': { x: 90, y: 246, s: 1.4 }, 'back-center': { x: 220, y: 244, s: 1.38 }, 'back-right': { x: 300, y: 246, s: 1.4 },
      'seat-1': { x: 348, y: 286, s: 1.8, seat: true, face: -1 },
      'on-scaffold': { x: 80, y: 142, s: 0.95 }, 'on-slab': { x: 282, y: 154, s: 0.9 },
    },
    crowd: [{ x: 232, y: 198, s: 0.85 }, { x: 40, y: 106, s: 0.9 }, { x: 260, y: 240, s: 1.3 }, { x: 30, y: 244, s: 1.35 }, { x: 170, y: 246, s: 1.4 }, { x: 60, y: 266, s: 1.65 }, { x: 240, y: 270, s: 1.7 }, { x: 16, y: 290, s: 1.95 }, { x: 386, y: 292, s: 1.95 }],
  };
}

// ---- 6. hospital-station ------------------------------------------------------------------
// A corridor with a patient room door on the left and the nurses' station on the right
// (behind-counter slots cut at the counter top). opts: unit (sign), wall, kind (ward er peds icu),
// gurney (bool), wheelchair (bool), stripe (colour of the wall rail)
function hospitalStation(c) {
  const o = c.opts, r = c.r;
  c.noTint = true;
  const kind = o.kind || 'ward', wall = o.wall || '#d6e2d4', CT = 172;
  let back = rect(0, 0, 400, 236, wall, { sw: 0 }) + rect(0, 0, 400, 24, P.white, { sw: 0 }) + shade(0, 0, 400, 24, 'tile', 0.4) + line(0, 24, 400, 24, { sw: 1 });
  back += c.dark && kind === 'icu' ? tube(40, 8, 90, true) + tube(250, 8, 90) : tube(40, 8, 90) + tube(250, 8, 90);
  back += rect(0, 236, 400, 64, '#d3ccb9', { sw: 0 }) + shade(0, 236, 400, 64, 'tile', 0.4) + line(0, 236, 400, 236) + rect(0, 228, 400, 8, o.stripe || P.slate, { sw: 1 });
  back += capsule([[0, 184], [190, 184]], 4, P.wood);
  if (kind === 'peds') {
    // a painted mural: hills, a sun, a bus
    back += path('M0 180Q50 140 100 176T190 170V228H0Z', P.sage, { sw: 1.2 }) + circle(160, 70, 14, P.yellow, { sw: 1.2 }) + rect(110, 150, 50, 22, P.yellow, { rx: 4, sw: 1.2 }) + circle(122, 174, 5, P.dark) + circle(148, 174, 5, P.dark) + rect(116, 155, 10, 8, P.sky, { sw: 0.8 }) + rect(130, 155, 10, 8, P.sky, { sw: 0.8 });
  }
  // patient room or triage bay: door, curtain, the foot of a bed
  const curtain = kind === 'er' ? P.sky : kind === 'peds' ? P.yellow : P.sea;
  back += rect(8, 66, 92, 162, '#eef2ec', { sw: 1.8 }) + path('M14 70H96V200Q86 208 76 200Q66 208 56 200Q46 208 36 200Q26 208 14 200Z', curtain, { sw: 1.3 }) + path('M30 72V196M50 72V198M70 72V198', 'none', { sw: 0.8, op: 0.5 });
  back += rect(14, 206, 60, 8, P.white, { sw: 1 }) + line(18, 214, 18, 228, { sw: 2 }) + line(68, 214, 68, 228, { sw: 2 });
  back += board(28, 44, 44, 14, kind === 'er' ? 'BAY ' + r.int(3, 12) : String(r.int(401, 448)), P.navy, P.white);
  back += rect(108, 128, 14, 22, P.white, { rx: 2 }) + rect(111, 140, 8, 6, P.blue, { sw: 0.6 }) + rect(113, 150, 4, 4, P.steel, { sw: 0.8 });
  back += wallClock(c, 150, 64, 14);
  const unit = String(o.unit || { ward: '4 WEST', er: 'EMERGENCY', peds: 'PEDIATRICS', icu: 'ICU 7' }[kind]).toUpperCase();
  back += board(110, 92, 72, 14, unit, kind === 'er' ? P.red : P.navy, P.white, { size: 7 });
  if (kind !== 'peds') back += board(110, 110, 72, 10, kind === 'er' ? 'NO CELL PHONES' : 'QUIET PLEASE', P.white, P.navy, { size: 5 });
  // behind the station: the assignment board, telemetry, the chart rack
  back += rect(190, 40, 116, 74, P.white, { sw: 1.6 }) + text(248, 50, 'TODAY · RN · BED', { size: 5.4, fill: P.blue });
  for (let j = 0; j < 5; j++) back += line(196, 58 + j * 11, 300, 58 + j * 11, { sw: 0.6, op: 0.4 }) + text(204, 65 + j * 11, String(r.int(401, 448)), { size: 5, fill: P.red, anchor: 'start' }) + line(226, 62 + j * 11, 226 + r.int(20, 56), 62 + j * 11, { sw: 1, stroke: P.blue });
  back += rect(316, 42, 76, 54, '#1e1c1a', { rx: 3 });
  for (let j = 0; j < 3; j++) back += path(`M320 ${54 + j * 14}h10l3 -7l4 12l3 -5h18l3 -7l4 12l3 -5h16`, 'none', { sw: 1, stroke: [P.green, P.yellow, P.sea][j] });
  back += rect(196, 120, 196, 4, P.steel, { sw: 1 });
  for (let i = 0; i < 14; i++) back += rect(198 + i * 13.5, 124, 11, 22, r.pick([P.red, P.blue, P.green, P.yellow, P.plum, P.teal]), { rx: 1, sw: 0.9 }) + rect(200 + i * 13.5, 128, 7, 4, P.white, { sw: 0.5 });
  // ambient: a nurse at the far computer when the floor is busy
  if (ambient(c) && (c.o.crowd || 0) >= 2) back += c.clip(rect(0, 0, 400, CT + 1, '#fff', { sw: 0 }), person({ ...c.extra(), top: P.navy, bot: P.navy, skirt: false }, { x: 376, y: 232, s: 1.4, face: 0, arm: 'fwd', arm2: 'fwd' }));
  // the counter: computer, phone, a pump of sanitizer, a jar of pens
  back += rect(330, CT - 30, 40, 28, P.dark, { rx: 2 }) + rect(333, CT - 27, 34, 21, '#bfe3ea', { sw: 0 }) + rect(346, CT - 2, 8, 4, P.dark, { sw: 1 });
  back += rect(194, CT + 4, 210, 60, o.counter || '#b9c4cc', { sw: 1.6 }) + shade(194, CT + 14, 210, 50, 'vlines', 0.25) + rect(190, CT - 2, 216, 7, '#e9e4d6', { rx: 1.5 });
  back += rect(206, CT - 12, 22, 10, P.white, { sw: 0.9 }) + rect(236, CT - 14, 10, 12, P.navy, { rx: 1, sw: 1 }) + line(238, CT - 14, 236, CT - 22, { sw: 0.9, stroke: P.red }) + line(242, CT - 14, 244, CT - 21, { sw: 0.9, stroke: P.blue }) + rect(290, CT - 10, 18, 8, P.dark, { rx: 2 }) + rect(266, CT - 16, 8, 14, P.white, { rx: 2, sw: 0.9 }) + rect(268, CT - 20, 4, 4, P.steel, { sw: 0.7 });
  if (kind === 'peds') back += circle(212, CT - 18, 6, P.red, { sw: 1 }) + line(212, CT - 12, 212, CT - 2, { sw: 0.8 });
  // the corridor: gurney or wheelchair, an IV pole
  if (o.gurney ?? kind !== 'peds') back += rect(6, 246, 116, 8, P.white, { rx: 3 }) + rect(10, 240, 30, 7, P.white, { rx: 3, sw: 1 }) + rect(4, 254, 120, 4, P.steel, { sw: 1.1 }) + line(14, 258, 14, 284, { sw: 2.2 }) + line(114, 258, 114, 284, { sw: 2.2 }) + line(14, 270, 114, 270, { sw: 1.4 }) + circle(14, 288, 4, P.dark) + circle(114, 288, 4, P.dark);
  if (o.wheelchair ?? (kind === 'er' || kind === 'peds')) back += P_('wheelchair', 150, 252, 1.3);
  if (kind === 'icu' || kind === 'er') back += P_('iv-pole', 176, 238, 1.2);
  return {
    back,
    slots: {
      left: { x: 112, y: 282, s: 1.85 }, center: { x: 200, y: 284, s: 1.9 }, right: { x: 290, y: 282, s: 1.85 },
      'back-left': { x: 60, y: 240, s: 1.4 }, 'back-center': { x: 150, y: 242, s: 1.4 }, 'back-right': { x: 238, y: 250, s: 1.45 },
      'behind-counter': { x: 300, y: 242, s: 1.5, cut: CT + 1, face: 0 }, 'behind-counter-2': { x: 226, y: 240, s: 1.45, seat: true, cut: CT + 1, face: 0 },
      'in-doorway': { x: 54, y: 228, s: 1.35 },
    },
    crowd: [{ x: 120, y: 236, s: 1.3 }, { x: 30, y: 238, s: 1.35 }, { x: 170, y: 244, s: 1.4 }, { x: 80, y: 254, s: 1.5 }, { x: 140, y: 268, s: 1.7 }, { x: 384, y: 284, s: 1.9 }, { x: 16, y: 290, s: 1.95 }, { x: 250, y: 296, s: 2 }],
  };
}

// ---- 7. classroom ---------------------------------------------------------------------
// From the back of the room: the board, the teacher's spot in front of it, desks with seats (students seen
// from behind). opts: board ('chalk' | 'white'), boardLines (array of strings), grade (elementary middle high
// adult), room (number on the door), wall, view, strip (text over the board), flag (bool)
function studentDesk(x, fy, s, col, top) {
  const sy = fy - 32 * s, ty = fy - 46 * s;
  // desk (farther, so drawn first), then the chair back seen from behind
  let d = rect(x - 26 * s, ty, 52 * s, 5 * s, top, { rx: 1.5, sw: 1.3 }) + line(x - 22 * s, ty + 5 * s, x - 22 * s, ty + 30 * s, { sw: 1.8 }) + line(x + 22 * s, ty + 5 * s, x + 22 * s, ty + 30 * s, { sw: 1.8 });
  d += rect(x - 14 * s, sy - 2 * s, 28 * s, 5 * s, col, { rx: 2, sw: 1.2 }) + line(x - 12 * s, sy + 3 * s, x - 13 * s, fy, { sw: 1.8 }) + line(x + 12 * s, sy + 3 * s, x + 13 * s, fy, { sw: 1.8 });
  d += line(x - 11 * s, sy, x - 11 * s, sy - 18 * s, { sw: 1.6 }) + line(x + 11 * s, sy, x + 11 * s, sy - 18 * s, { sw: 1.6 }) + rect(x - 14 * s, sy - 30 * s, 28 * s, 13 * s, col, { rx: 3, sw: 1.3 });
  return d;
}
function classroom(c) {
  const o = c.opts, r = c.r;
  c.noTint = true;
  const FY = 212, grade = o.grade || 'middle', chalk = (o.board || 'chalk') === 'chalk';
  const wall = o.wall || { elementary: '#f1e6c8', middle: '#e3e6d8', high: '#dfe2dc', adult: '#e9e2d4' }[grade];
  let back = rect(0, 0, 400, FY, wall, { sw: 0 }) + rect(0, FY - 40, 400, 40, mix(wall, P.gray, 0.35), { sw: 0 }) + line(0, FY - 40, 400, FY - 40, { sw: 1 });
  back += rect(0, 0, 400, 22, P.white, { sw: 0 }) + shade(0, 0, 400, 22, 'tile', 0.3) + line(0, 22, 400, 22, { sw: 1.2 }) + tube(110, 8, 80) + tube(230, 8, 80);
  back += rect(0, FY, 400, 88, '#c9c2ae', { sw: 0 }) + shade(0, FY, 400, 88, 'tile', 0.45) + line(0, FY, 400, FY, { sw: 1.4 });
  // windows on the left wall, the radiator under them
  back += windows(c, 4, 40, 64, 116, o.view || 'street', { panes: 2, grid: true }) + rect(6, 170, 60, 30, P.cream, { sw: 1.2 }) + shade(6, 170, 60, 30, 'vlines', 0.7);
  // the board, its tray, what's written on it
  const bx = 92, bw = 214, by = 54, bh = 92;
  back += rect(bx - 4, by - 4, bw + 8, bh + 8, P.wood, { sw: 1.4 }) + rect(bx, by, bw, bh, chalk ? '#2f5d4f' : P.white, { sw: 1.2 }) + rect(bx - 4, by + bh + 4, bw + 8, 4, P.wood, { sw: 1 }) + rect(bx + 20, by + bh + 1, 14, 3, P.white, { sw: 0.6 }) + rect(bx + 40, by + bh + 1, 10, 3, chalk ? P.yellow : P.blue, { sw: 0.6 });
  const ink = chalk ? '#f4f1e6' : P.navy;
  const lines = o.boardLines || { elementary: ['Today is ' + ['Monday', 'Tuesday', 'Friday'][r.int(0, 2)], 'Spelling: CAT HAT BAT'], middle: ['DO NOW: p. 214 #1-6', 'HW due Thurs'], high: ['2H2 + O2 -> 2H2O', 'Lab report due Fri'], adult: ['Where do you live?', 'I live in ______.'] }[grade];
  lines.forEach((t, i) => { back += text(bx + 12, by + 22 + i * 20, t, { size: fit(t, bw - 30, 11), fill: ink, anchor: 'start' }); });
  back += text(bx + bw - 10, by + bh - 8, o.date || 'Date: ' + r.int(1, 28) + '/' + r.int(1, 12), { size: 6.5, fill: ink, anchor: 'end' });
  // above the board: alphabet strip, or a periodic table
  if (grade === 'elementary') for (let i = 0; i < 13; i++) back += rect(bx + i * 16.5, 28, 15, 18, [P.red, P.yellow, P.blue, P.green][i % 4], { sw: 0.8 }) + text(bx + 7.5 + i * 16.5, 41, String.fromCharCode(65 + i) + String.fromCharCode(97 + i), { size: 6.5, fill: P.white });
  else back += board(bx + 30, 28, bw - 60, 18, String(o.strip || { middle: 'RESPECT · RESPONSIBILITY · RIGOR', high: 'THINK LIKE A SCIENTIST', adult: 'WELCOME · BIENVENIDOS · BIENVENUE' }[grade]), P.white, P.navy, { size: 7 });
  back += wallClock(c, 330, 50, 12);
  if (o.flag !== false) { back += line(330, 70, 330, 110, { sw: 1.2 }); for (let i = 0; i < 6; i++) back += rect(331, 72 + i * 3, 20, 3, i % 2 ? P.white : P.red, { sw: 0 }); back += rect(331, 72, 9, 9, P.navy, { sw: 0 }) + rect(331, 72, 20, 18, 'none', { sw: 0.8 }); }
  // the door (right), the cubbies or a bookcase, posters
  const room = String(o.room || r.int(101, 342));
  back += rect(354, 56, 46, FY - 56, P.wood, { sw: 1.4 }) + rect(364, 66, 18, 30, mix(P.sky, P.white, 0.4), { sw: 1 }) + shade(364, 66, 18, 30, 'cross', 0.4) + board(360, 104, 26, 10, room, P.white, INK, { size: 6, sw: 0.8 }) + rect(390, 130, 6, 3, P.steel, { sw: 0.8 });
  back += rect(312, 120, 36, 46, grade === 'elementary' ? P.yellow : P.sky, { sw: 1 }) + scribble(r, 316, 130, 28, 6, 5);
  if (grade === 'elementary') for (let j = 0; j < 2; j++) for (let i = 0; i < 3; i++) back += rect(300 + i * 18, 174 + j * 18, 16, 16, P.wood, { sw: 1 }) + rect(302 + i * 18, 182 + j * 18, 12, 7, r.pick([P.red, P.blue, P.green, P.yellow]), { sw: 0.6 });
  else back += rect(70, 130, 18, 40, P.white, { sw: 0.8 }) + text(79, 152, grade === 'high' ? 'H' : 'A', { size: 9 });
  // the teacher's desk, angled at the front corner
  back += rect(236, 178, 62, 6, P.woodDark, { sw: 1.3 }) + rect(240, 184, 54, 28, P.wood, { sw: 1.2 }) + rect(246, 168, 18, 10, P.white, { sw: 0.8 }) + circle(282, 172, 5, P.red, { sw: 0.9 }) + rect(281, 165, 2, 3, P.green, { sw: 0 });
  // student desks: two rows (we sit behind the back row)
  const top = grade === 'adult' ? P.cream : '#d9c49a', chair = { elementary: P.orange, middle: P.blue, high: P.teal, adult: P.slate }[grade];
  const far = 1.38, near = 1.72, fyF = 250, fyN = 292;
  // a far row with ambient heads
  for (const x of [56, 150, 250, 344]) back += studentDesk(x, 232, 1.2, chair, top);
  back += studentDesk(120, fyF, far, chair, top) + studentDesk(280, fyF, far, chair, top) + studentDesk(80, fyN, near, chair, top) + studentDesk(320, fyN, near, chair, top);
  back += rect(100, 186 - 46 * far + 34, 18, 4, P.white, { sw: 0.7 });
  return {
    back,
    slots: {
      left: { x: 150, y: 284, s: 1.85 }, center: { x: 200, y: 286, s: 1.9 }, right: { x: 250, y: 284, s: 1.85 },
      'back-left': { x: 70, y: 222, s: 1.3 }, 'back-center': { x: 200, y: 232, s: 1.36 }, 'back-right': { x: 332, y: 222, s: 1.3 },
      teacher: { x: 196, y: 214, s: 1.28, face: 0 },
      'seat-1': { x: 80, y: fyN, s: near, seat: true, face: 2 }, 'seat-2': { x: 320, y: fyN, s: near, seat: true, face: 2 },
      'seat-3': { x: 120, y: fyF, s: far, seat: true, face: 2 }, 'seat-4': { x: 280, y: fyF, s: far, seat: true, face: 2 },
    },
    crowd: [{ x: 56, y: 232, s: 1.2, seat: true }, { x: 344, y: 232, s: 1.2, seat: true }, { x: 150, y: 232, s: 1.2, seat: true }, { x: 250, y: 232, s: 1.2, seat: true }, { x: 120, y: fyF, s: far, seat: true }, { x: 280, y: fyF, s: far, seat: true }, { x: 80, y: fyN, s: near, seat: true }, { x: 320, y: fyN, s: near, seat: true }],
  };
}

// ---- 8. school-cafeteria ----------------------------------------------------------------
// A long table across the room with bench seats on both sides (far side cut at the tabletop, near side
// seen from behind), the serving line behind with its own behind-counter slot. opts: banner, menu (array),
// tile, kind ('school' | 'senior'), mascot
function cafeteria(c) {
  const o = c.opts, r = c.r;
  c.noTint = true;
  const FY = 196, kind = o.kind || 'school', tile = o.tile || P.sea, CT = 152;
  let back = rect(0, 0, 400, FY, P.cream, { sw: 0 }) + rect(0, 110, 400, FY - 110, tile, { sw: 0 }) + shade(0, 110, 400, FY - 110, 'tile', 0.5) + line(0, 110, 400, 110, { sw: 1.2 });
  back += rect(0, 0, 400, 20, P.white, { sw: 0 }) + line(0, 20, 400, 20, { sw: 1 }) + tube(40, 7, 90) + tube(270, 7, 90);
  back += rect(0, FY, 400, 104, '#c4bda8', { sw: 0 }) + shade(0, FY, 400, 104, 'checker', 0.35) + line(0, FY, 400, FY, { sw: 1.4 });
  // high windows with wire glass
  for (const x of [10, 74]) back += windows(c, x, 30, 54, 52, o.view || 'street', { panes: 2, sill: false }) + shade(x, 30, 54, 52, 'cross', 0.25);
  // the banner and a poster
  const banner = String(o.banner || (kind === 'senior' ? 'BINGO FRIDAY 1 PM' : 'GO TIGERS!')).toUpperCase();
  back += path('M10 92H186L180 104L186 116H10L16 104Z', kind === 'senior' ? P.plum : P.orange, { sw: 1.3 }) + text(98, 108, banner, { size: fit(banner, 150, 9), fill: P.white, ls: 0.6 });
  back += rect(140, 32, 46, 52, P.white, { sw: 1 }) + text(163, 44, kind === 'senior' ? 'FLU SHOTS' : 'EAT YOUR', { size: 5.6 }) + text(163, 52, kind === 'senior' ? 'HERE TUES' : 'GREENS', { size: 5.6 }) + circle(163, 68, 9, P.green, { sw: 1 });
  // the serving line: menu board, sneeze guard, steam table, a milk cooler
  const menu = o.menu || (kind === 'senior' ? ['BAKED FISH', 'RICE & PEAS', 'SOUP OF DAY'] : ['PIZZA FRIDAY', 'CHICKEN TACOS', 'MILK · JUICE']);
  back += rect(210, 30, 150, 58, P.dark, { rx: 2 }) + text(285, 44, 'TODAY', { size: 7, fill: P.yellow });
  menu.slice(0, 3).forEach((m, i) => { back += text(220, 58 + i * 11, m, { size: fit(m, 130, 7.5), fill: P.white, anchor: 'start' }); });
  back += rect(200, 96, 204, 56, '#e9e4d6', { sw: 1.2 }) + shade(200, 96, 204, 56, 'tile', 0.4);
  // ambient lunch staff behind the line
  if (ambient(c) && (c.o.crowd || 0) >= 1) back += c.clip(rect(0, 0, 400, CT + 1, '#fff', { sw: 0 }), person({ ...c.extra('f'), top: P.white, apron: true, hair: 'bun' }, { x: 260, y: 196, s: 1.15, face: 0, arm: 'fwd' }));
  back += line(206, 118, 400, 118, { sw: 1.2, stroke: P.steel }) + rect(206, 118, 194, 26, mix(P.sky, P.white, 0.6), { sw: 0, op: 0.5 }) + line(206, 118, 206, CT, { sw: 1.2 });
  back += rect(200, CT, 204, 6, P.steel, { sw: 1.3 }) + rect(200, CT + 6, 204, FY - CT - 6, '#aab3b8', { sw: 1.3 }) + shade(200, CT + 30, 204, 14, 'hlines', 0.5);
  for (let i = 0; i < 4; i++) back += rect(214 + i * 44, CT - 4, 36, 5, r.pick([P.mustard, P.rust, P.green, P.cream, P.orange]), { sw: 0.9 });
  back += rect(200, CT + 10, 204, 6, P.steel, { sw: 1 }) + Array.from({ length: 5 }, (_, i) => rect(220 + i * 8, CT + 4, 22, 3, P.sky, { sw: 0.6 })).join('');
  back += rect(140, 128, 50, 68, P.white, { rx: 2, sw: 1.3 }) + rect(146, 138, 38, 30, mix(P.sky, P.white, 0.5), { sw: 1 }) + Array.from({ length: 6 }, (_, i) => rect(149 + (i % 3) * 11, 142 + Math.floor(i / 3) * 12, 9, 10, i % 2 ? P.red : P.blue, { sw: 0.6 })).join('') + text(165, 180, 'MILK', { size: 7, fill: P.blue });
  back += rect(100, 150, 30, 46, P.blue, { rx: 3, sw: 1.2 }) + text(115, 168, kind === 'senior' ? 'TRAYS' : 'TRASH', { size: 5.5, fill: P.white }) + rect(60, 150, 30, 46, P.green, { rx: 3, sw: 1.2 }) + text(75, 168, 'RECYCLE', { size: 4.5, fill: P.white });
  // the long table: far bench, tabletop, near bench
  const T = 206, sF = 1.36, fyF = T + Math.round(44 * sF), sN = 1.75, fyN = 294;
  const tcol = kind === 'senior' ? P.white : '#d6c9a8';
  back += rect(-4, fyF - 32 * sF - 2, 408, 5, P.steel, { sw: 1.1 });
  back += rect(-4, T, 408, 7, tcol, { rx: 2, sw: 1.4 }) + rect(-4, T + 7, 408, 4, P.steel, { sw: 1 });
  for (const x of [30, 200, 370]) back += line(x - 14, T + 11, x - 24, fyF + 8, { sw: 2.4 }) + line(x + 14, T + 11, x + 24, fyF + 8, { sw: 2.4 });
  // trays on the table
  const tray = (x) => rect(x - 18, T - 4, 36, 5, r.pick([P.orange, P.sea, P.mustard]), { rx: 1.5, sw: 1 }) + ellipse(x - 6, T - 5, 6, 2, P.white, { sw: 0.7 }) + rect(x + 4, T - 12, 6, 8, P.white, { sw: 0.7 }) + rect(x + 4, T - 12, 6, 3, P.blue, { sw: 0 });
  for (const x of [60, 160, 240, 340]) back += tray(x);
  back += rect(-4, fyN - 32 * sN - 2, 408, 6, P.steel, { sw: 1.2 }) + line(20, fyN - 32 * sN + 4, 20, fyN, { sw: 2.4 }) + line(380, fyN - 32 * sN + 4, 380, fyN, { sw: 2.4 });
  return {
    back,
    slots: {
      left: { x: 112, y: 284, s: 1.85 }, center: { x: 200, y: 286, s: 1.9 }, right: { x: 288, y: 284, s: 1.85 },
      'back-left': { x: 40, y: 200, s: 1.2 }, 'back-center': { x: 120, y: 200, s: 1.2 }, 'back-right': { x: 180, y: 202, s: 1.22 },
      'behind-counter': { x: 330, y: 196, s: 1.15, cut: CT + 1, face: 0 },
      'seat-1': { x: 110, y: fyF, s: sF, seat: true, cut: T + 1, face: 0 }, 'seat-2': { x: 200, y: fyF, s: sF, seat: true, cut: T + 1, face: 0 }, 'seat-3': { x: 290, y: fyF, s: sF, seat: true, cut: T + 1, face: 0 },
      'seat-4': { x: 50, y: fyN, s: sN, seat: true, face: 2 }, 'seat-5': { x: 350, y: fyN, s: sN, seat: true, face: 2 },
    },
    crowd: [{ x: 70, y: 200, s: 1.2 }, { x: 150, y: 201, s: 1.2 }, { x: 236, y: 202, s: 1.22 }, { x: 20, y: fyN, s: sN, seat: true }, { x: 380, y: fyN, s: sN, seat: true }, { x: 130, y: fyN, s: sN, seat: true }, { x: 270, y: fyN, s: sN, seat: true }, { x: 200, y: fyN, s: sN, seat: true }],
  };
}

// ---- 9. auto-garage ----------------------------------------------------------------------
// One bay: the tool wall and bench on the left, the roll-up door to the street, a car up on the lift
// (or on the floor with its hood up). opts: sign, kind (repair tire body), lift (bool), carColor, view, wall
function car(x, y, w, col, o = {}) { // side view, facing left, wheels' bottom at y
  const h = w * 0.3;
  let s = path(`M${x} ${y - h * 0.3}L${x + w * 0.04} ${y - h * 0.62}L${x + w * 0.24} ${y - h * 0.7}L${x + w * 0.36} ${y - h}L${x + w * 0.72} ${y - h}L${x + w * 0.86} ${y - h * 0.66}L${x + w} ${y - h * 0.6}L${x + w} ${y - h * 0.25}L${x} ${y - h * 0.25}Z`, col, { sw: 1.6 });
  s += poly([[x + w * 0.39, y - h * 0.94], [x + w * 0.53, y - h * 0.94], [x + w * 0.53, y - h * 0.68], [x + w * 0.29, y - h * 0.68]], '#9fc0cc', { sw: 1.1 }) + poly([[x + w * 0.56, y - h * 0.94], [x + w * 0.7, y - h * 0.94], [x + w * 0.8, y - h * 0.68], [x + w * 0.56, y - h * 0.68]], '#9fc0cc', { sw: 1.1 });
  s += line(x + w * 0.54, y - h * 0.68, x + w * 0.54, y - h * 0.28, { sw: 1 }) + rect(x + w * 0.44, y - h * 0.55, 8, 2.4, P.dark, { sw: 0 }) + rect(x + 2, y - h * 0.52, 8, 5, P.glow, { sw: 0.8 }) + rect(x + w - 8, y - h * 0.55, 7, 6, P.red, { sw: 0.8 });
  if (o.primer) s += rect(x + w * 0.62, y - h * 0.6, w * 0.22, h * 0.3, '#9a9a92', { sw: 0.8 });
  for (const wx of [x + w * 0.2, x + w * 0.8]) s += circle(wx, y - h * 0.18, h * 0.2, '#22262e', { sw: 1.3 }) + circle(wx, y - h * 0.18, h * 0.09, P.gray, { sw: 1 });
  return s;
}
function autoGarage(c) {
  const o = c.opts, r = c.r;
  c.noTint = true;
  const FY = 230, kind = o.kind || 'repair', lift = o.lift ?? kind !== 'body';
  const wall = o.wall || '#cfcac0';
  let back = rect(0, 0, 400, FY, wall, { sw: 0 }) + shade(0, 0, 400, FY, 'brick', 0.4);
  back += rect(0, FY, 400, 70, '#8f8a80', { sw: 0 }) + shade(0, FY, 400, 70, 'dots', 0.5) + line(0, FY, 400, FY, { sw: 1.4 });
  for (let i = 0; i < 4; i++) back += ellipse(r.range(30, 370), r.range(240, 296), r.range(12, 26), r.range(2, 4), '#3a3632', { sw: 0, op: 0.35 });
  back += line(0, 20, 400, 20, { sw: 1 }) + rect(0, 0, 400, 20, '#5d5a55', { sw: 0 });
  for (const x of [70, 330]) back += line(x, 20, x, 28, { sw: 1 }) + rect(x - 30, 28, 60, 6, '#fffbe6', { rx: 3 });
  // tool wall and bench
  back += rect(8, 62, 120, 92, '#c49a68', { sw: 1.4 }) + shade(8, 62, 120, 92, 'dots', 0.5);
  for (let i = 0; i < 9; i++) { const x = 16 + (i % 5) * 22, y = 70 + Math.floor(i / 5) * 34; back += i % 3 === 0 ? capsule([[x, y + 4], [x + 6, y + 26]], 2.4, P.steel) + circle(x, y + 3, 3.4, 'none', { sw: 1.4 }) : i % 3 === 1 ? rect(x - 2, y + 2, 5, 22, r.pick([P.red, P.yellow, P.blue]), { rx: 2, sw: 1 }) + line(x + 0.5, y + 24, x + 0.5, y + 30, { sw: 1.2 }) : path(`M${x - 4} ${y + 4}h10v6h-6v18h-4Z`, P.steel, { sw: 1 }); }
  back += rect(4, 154, 128, 7, P.woodDark, { sw: 1.3 }) + rect(10, 161, 116, 69, '#7a1f1a', { sw: 1.3 }) + Array.from({ length: 4 }, (_, i) => line(10, 175 + i * 14, 126, 175 + i * 14, { sw: 1 }) + line(60, 168 + i * 14, 76, 168 + i * 14, { sw: 2 })).join('') + rect(100, 140, 20, 14, P.slate, { sw: 1.1 }) + rect(106, 132, 8, 8, P.slate, { sw: 1 });
  back += P_('toolbox', 40, 154, 1.2) + rect(80, 140, 10, 14, P.red, { rx: 2, sw: 0.9 }) + rect(82, 136, 6, 4, P.steel, { sw: 0.7 });
  // the roll-up door to the street
  const dx = 146, dw = 110;
  back += view(c, dx, 40, dw, FY - 40, o.view || 'street') + rect(dx, 40, dw, 30, P.steel, { sw: 1.3 }) + shade(dx, 40, dw, 30, 'hlines', 0.8) + rect(dx, 40, dw, FY - 40, 'none', { sw: 2.4 }) + rect(dx - 6, 34, dw + 12, 7, P.yellow, { sw: 1.1 }) + shade(dx - 6, 34, dw + 12, 7, 'hatch', 0.6);
  const sign = String(o.sign || 'AUTO REPAIR').toUpperCase();
  back += board(dx - 4, 2, dw + 8, 16, sign, kind === 'tire' ? P.yellow : kind === 'body' ? P.blue : P.red, kind === 'tire' ? INK : P.white, { size: 9 });
  back += board(dx + 8, 74, 44, 11, kind === 'tire' ? 'USED TIRES $40' : 'NO CHECKS', P.white, P.red, { size: 5.4, sw: 0.8 }) + board(dx + 58, 74, 44, 11, kind === 'tire' ? 'GOMERÍA' : 'CASH ONLY', P.white, INK, { size: 5.4, sw: 0.8 });
  // calendar and the license on the wall
  back += rect(126, 168, 18, 24, P.white, { sw: 0.9 }) + rect(126, 168, 18, 7, P.red, { sw: 0.6 }) + shade(126, 175, 18, 17, 'smalltile', 0.9) + rect(262, 52, 26, 18, P.cream, { sw: 0.9 }) + text(275, 60, 'DMV', { size: 5 }) + text(275, 66, 'REPAIR #' + r.int(100, 999), { size: 3.8 });
  // tires stacked by the door
  for (let j = 0; j < (kind === 'tire' ? 6 : 3); j++) back += ellipse(272 + (j > 2 ? 0 : 0), 226 - j * 11, 17, 7, '#22262e', { sw: 1.2 }) + ellipse(272, 225 - j * 11, 8, 3, P.gray, { sw: 0.7 });
  if (kind === 'tire') for (let j = 0; j < 5; j++) back += ellipse(132, 226 - j * 11, 15, 6, '#22262e', { sw: 1.2 }) + ellipse(132, 225 - j * 11, 7, 2.6, P.gray, { sw: 0.7 });
  // the car: on the lift, or on the floor
  const col = o.carColor || P.blue;
  if (lift) {
    back += rect(280, 30, 9, FY - 30, '#3a3632', { sw: 1.2 }) + rect(276, FY - 4, 17, 4, '#3a3632', { sw: 1 });
    back += car(270, 100, 190, col) + rect(282, 100, 130, 4, P.yellow, { sw: 1 }) + rect(276, 98, 14, 6, P.red, { sw: 1 });
    back += rect(300, 102, 100, 6, P.dark, { sw: 0, op: 0.4 }) + rect(330, 106, 22, 10, P.steel, { sw: 1 }) + capsule([[341, 116], [366, 122]], 3, '#7f858b');
    back += rect(310, 200, 30, 30, P.yellow, { rx: 3, sw: 1.2 }) + rect(308, 196, 34, 6, P.yellow, { sw: 1 }) + text(325, 220, 'OIL', { size: 6 });
  } else {
    back += car(262, FY + 2, 200, col, { primer: kind === 'body' }) + P_('step-ladder', 380, FY, 1.1);
    if (kind === 'body') back += rect(270, 40, 130, 4, P.steel, { sw: 0.8 }) + rect(272, 44, 126, 140, mix(P.sky, P.white, 0.6), { sw: 0.8, op: 0.45 }) + path('M290 44v140M330 44v140M370 44v140', 'none', { sw: 0.6, op: 0.4 });
  }
  if (o.radio !== false) back += rect(150, 186, 26, 14, P.dark, { rx: 2, sw: 1 }) + circle(157, 193, 4, P.gray, { sw: 0.7 }) + circle(169, 193, 4, P.gray, { sw: 0.7 });
  const slots = {
    left: { x: 110, y: 282, s: 1.85 }, center: { x: 200, y: 284, s: 1.9 }, right: { x: 290, y: 282, s: 1.85 },
    'back-left': { x: 70, y: 240, s: 1.4 }, 'back-center': { x: 200, y: 238, s: 1.38 }, 'back-right': { x: 250, y: 240, s: 1.4 },
    'at-bench': { x: 60, y: 244, s: 1.45, face: 2 },
    'seat-1': { x: 140, y: 270, s: 1.7, seat: true, face: 1 },
  };
  if (lift) slots['under-lift'] = { x: 340, y: 238, s: 1.36, face: 2 };
  else slots['at-hood'] = { x: 250, y: 246, s: 1.45, face: 1 };
  back += rect(124, 270 - 32 * 1.7 - 2, 32, 4, P.dark, { sw: 1 }) + rect(126, 270 - 32 * 1.7 + 2, 28, 52, mix(P.orange, P.wood, 0.3), { rx: 2, sw: 1.2 }) + text(140, 250, '5 GAL', { size: 5 });
  return {
    back, slots,
    crowd: [{ x: 230, y: 234, s: 1.3 }, { x: 180, y: 236, s: 1.32 }, { x: 100, y: 246, s: 1.45 }, { x: 360, y: 250, s: 1.5 }, { x: 30, y: 270, s: 1.75 }, { x: 250, y: 272, s: 1.75 }, { x: 380, y: 290, s: 1.95 }, { x: 20, y: 292, s: 1.95 }],
  };
}

// ---- 10. garment-floor ---------------------------------------------------------------------
// A loft floor: factory windows, bolts of cloth on the left, a rack of finished garments, a far row of
// machines and two near machine tables with seats facing us (cut at the tabletop).
// opts: kind ('sewing' | 'sample'), cloth (array of colours), sign, notice, view, wall, light
function garmentFloor(c) {
  const o = c.opts, r = c.r;
  c.noTint = true;
  const FY = 198, kind = o.kind || 'sewing', cloth = o.cloth || [P.red, P.navy, P.mustard, P.teal, P.rose, P.cream, P.plum, P.sky];
  const wall = o.wall || '#e9e1cc';
  let back = rect(0, 0, 400, FY, wall, { sw: 0 }) + shade(0, 0, 400, FY, 'brick', 0.22);
  back += rect(0, FY, 400, 102, o.floor || '#9c8f78', { sw: 0 }) + shade(0, FY, 400, 102, 'planks', 0.5) + line(0, FY, 400, FY, { sw: 1.4 });
  // factory windows with small panes
  const wy = 26, wh = 104;
  for (const [x, w] of [[104, 140], [254, 140]]) {
    back += view(c, x, wy, w, wh, o.view || 'low');
    for (let i = 1; i < 5; i++) back += line(x + (w * i) / 5, wy, x + (w * i) / 5, wy + wh, { sw: 1.2 });
    for (let j = 1; j < 4; j++) back += line(x, wy + (wh * j) / 4, x + w, wy + (wh * j) / 4, { sw: 1.2 });
    back += rect(x, wy, w, wh, 'none', { sw: 2.4 }) + rect(x - 3, wy + wh, w + 6, 5, P.gray, { sw: 1.2 });
  }
  // pipes and hanging lights on chains, a fan
  back += capsule([[-4, 12], [404, 12]], 6, P.steel) + capsule([[-4, 20], [404, 20]], 3, P.rust);
  for (const x of [70, 190, 310]) back += line(x - 20, 12, x - 20, 34, { sw: 0.8 }) + line(x + 20, 12, x + 20, 34, { sw: 0.8 }) + rect(x - 28, 34, 56, 7, P.white, { sw: 1.1 }) + rect(x - 24, 40, 48, 3, '#fffbe6', { sw: 0 });
  // bolts of cloth end-on on the shelves
  back += rect(0, 40, 96, FY - 40, P.woodDark, { sw: 1.4 });
  for (let j = 0; j < 4; j++) {
    const y = 46 + j * 38;
    back += rect(0, y + 32, 96, 4, P.wood, { sw: 1 });
    for (let i = 0; i < 5; i++) { const col = r.pick(cloth); back += circle(10 + i * 18, y + 22, 9, col, { sw: 1.1 }) + circle(10 + i * 18, y + 22, 2.4, P.cream, { sw: 0.7 }); }
  }
  // the notice: piece rates, or help wanted
  const notice = String(o.notice || 'SE BUSCA OPERADORAS').toUpperCase();
  back += board(108, 136, 92, 14, notice, P.yellow, INK, { size: 6.5 });
  if (o.sign) back += board(254, 136, 140, 14, String(o.sign).toUpperCase(), P.navy, P.white, { size: 7 });
  // the far row: machines on a long table, or dress forms and the cutting table
  if (kind === 'sample') {
    back += rect(110, 170, 170, 6, P.white, { sw: 1.3 }) + rect(116, 176, 158, 22, mix(P.wood, P.cream, 0.4), { sw: 1.1 }) + rect(126, 162, 60, 8, P.cream, { sw: 0.8 }) + path('M136 166q10 -6 20 0t20 0', 'none', { sw: 0.8, stroke: P.red }) + rect(200, 164, 50, 6, r.pick(cloth), { sw: 0.9 });
    for (const x of [300, 340]) back += path(`M${x - 11} 122Q${x - 14} 136 ${x - 8} 150L${x - 12} 168H${x + 12}L${x + 8} 150Q${x + 14} 136 ${x + 11} 122Z`, x === 300 ? P.cream : r.pick(cloth), { sw: 1.2 }) + rect(x - 4, 116, 8, 6, P.cream, { sw: 1 }) + line(x, 168, x, 196, { sw: 2 }) + line(x - 10, 196, x + 10, 196, { sw: 2 });
  } else {
    back += rect(104, 168, 190, 5, P.wood, { sw: 1.2 }) + rect(108, 173, 182, 25, '#6b5a48', { sw: 1 });
    for (let i = 0; i < 4; i++) {
      const x = 126 + i * 46;
      if (ambient(c) && i % 2 === 0 && (c.o.crowd || 0) >= 1) back += circle(x, 150, 7, r.pick(['#1f1a17', '#3b2a20', '#8d8a85']), { sw: 1 }) + rect(x - 8, 156, 16, 12, r.pick([P.rose, P.teal, P.mustard, P.navy]), { rx: 3, sw: 1 });
      back += rect(x + 6, 156, 18, 12, P.white, { rx: 2, sw: 1 }) + rect(x + 20, 150, 5, 18, P.white, { sw: 1 }) + circle(x + 26, 168, 1.6, P.glow, { sw: 0.5 });
    }
  }
  // the rack of finished garments under plastic
  back += line(300, 132, 396, 132, { sw: 2 }) + line(304, 132, 304, 196, { sw: 1.6 }) + line(392, 132, 392, 196, { sw: 1.6 });
  for (let i = 0; i < 8; i++) { const x = 308 + i * 11; back += path(`M${x} 134h12l2 ${30 + (i % 3) * 6}h-16Z`, r.pick(cloth), { sw: 1 }); }
  back += rect(306, 132, 86, 44, P.white, { sw: 0, op: 0.25 }) + circle(304, 198, 3, P.dark) + circle(392, 198, 3, P.dark);
  // two machine tables facing us
  const T = 208, s1 = 1.45, fy = T + Math.round(44 * s1), seats = [86, 314];
  const machine = (x) => has('sewing-machine') ? prop('sewing-machine', x, T, 1.6) : rect(x - 18, T - 12, 36, 12, P.white, { rx: 2, sw: 1.2 }) + rect(x + 10, T - 26, 10, 26, P.white, { sw: 1.2 }) + rect(x - 18, T - 28, 38, 8, P.white, { rx: 3, sw: 1.2 });
  for (const sx of seats) {
    back += rect(sx - 12 * s1, fy - 32 * s1 - 2, 24 * s1, 6, P.dark, { rx: 2 }) + rect(sx - 13 * s1, fy - 32 * s1 - 40 * s1, 26 * s1, 34 * s1, mix(P.wood, P.dark, 0.3), { rx: 4, sw: 1.2 });
    const x0 = sx - 62, x1 = sx + 62;
    back += rect(x0, T, x1 - x0, 6, P.wood, { sw: 1.3 }) + rect(x0 + 6, T + 6, 4, 50, P.dark, { sw: 0.8 }) + rect(x1 - 10, T + 6, 4, 50, P.dark, { sw: 0.8 });
    const fab = r.pick(cloth);
    back += path(`M${x0 + 14} ${T + 2}H${sx + 6}V${T + 30}Q${sx - 14} ${T + 38} ${x0 + 14} ${T + 26}Z`, fab, { sw: 1.2 });
    back += machine(sx + 36) + line(sx + 48, T - 30, sx + 48, T - 40, { sw: 1 }) + rect(sx + 44, T - 46, 8, 7, r.pick(cloth), { rx: 2, sw: 0.8 });
    back += rect(x0 + 2, T - 7, 6, 7, r.pick(cloth), { rx: 2, sw: 0.8 }) + rect(x0 + 10, T - 9, 6, 9, r.pick(cloth), { rx: 2, sw: 0.8 });
    // a bin of cut pieces under the table
    back += rect(sx - 52, 248, 36, 22, P.wood, { sw: 1.1 }) + Array.from({ length: 4 }, (_, i) => rect(sx - 50 + i * 8, 244 - (i % 2) * 3, 10, 6, r.pick(cloth), { sw: 0.6 })).join('');
  }
  if (o.radio !== false) back += rect(176, 186, 24, 12, P.dark, { rx: 2, sw: 1 }) + circle(183, 192, 3.4, P.gray, { sw: 0.6 }) + circle(193, 192, 3.4, P.gray, { sw: 0.6 }) + line(190, 186, 196, 174, { sw: 0.8 });
  return {
    back,
    slots: {
      left: { x: 120, y: 282, s: 1.85 }, center: { x: 200, y: 284, s: 1.9 }, right: { x: 280, y: 282, s: 1.85 },
      'back-left': { x: 136, y: 228, s: 1.36, cut: T + 1 }, 'back-center': { x: 200, y: 226, s: 1.34 }, 'back-right': { x: 262, y: 228, s: 1.36, cut: T + 1 },
      'machine-1': { x: seats[0], y: fy, s: s1, seat: true, cut: T + 1, face: 0 }, 'machine-2': { x: seats[1], y: fy, s: s1, seat: true, cut: T + 1, face: 0 },
      'at-rack': { x: 350, y: 202, s: 1.2, face: 1 },
    },
    crowd: [{ x: 200, y: 204, s: 1.15 }, { x: 160, y: 206, s: 1.18 }, { x: 244, y: 207, s: 1.2 }, { x: 200, y: 236, s: 1.4 }, { x: 14, y: 270, s: 1.75 }, { x: 388, y: 272, s: 1.75 }, { x: 60, y: 292, s: 1.95 }, { x: 340, y: 294, s: 1.95 }],
  };
}

// ---- 11. loading-dock (outdoors) ------------------------------------------------------------
// The dock seen from the yard: a brick wall with two dock doors at shoulder height, a box truck backed into
// the right-hand door. Slots on the ground, on the dock, in the truck.
// opts: kind (produce fish bakery printing beverage), sign, truck (colour), truckText, brick, canopy (bool)
function loadingDock(c) {
  const o = c.opts, r = c.r;
  const kind = o.kind || 'produce', DT = 146, GY = 240;
  let back = sky(c, 0, 0, 400, 40, { skyline: false }) + cityline(c, 0, 4, 400, 28, { tanks: true });
  const brick = o.brick || P.brick;
  back += rect(-2, 26, 404, DT - 26, brick, { sw: 1.6 }) + shade(-2, 26, 404, DT - 26, 'brick', 0.45) + rect(-4, 22, 408, 6, mix(brick, INK, 0.3), { sw: 1.2 });
  const sign = String(o.sign || 'WHOLESALE PRODUCE').toUpperCase();
  back += board(20, 32, 180, 16, sign, o.signCol || P.green, P.white, { size: 9 });
  // the left door: open, the cold room inside, goods on pallets
  const inside = c.dark ? '#3a3a38' : '#4a4640';
  back += rect(18, 54, 164, DT - 54, inside, { sw: 1.6 }) + rect(18, 54, 164, 18, P.steel, { sw: 1.2 }) + shade(18, 54, 164, 18, 'hlines', 0.8) + rect(14, 50, 172, 5, P.yellow, { sw: 1 });
  back += rect(30, 76, 140, 4, '#fffbe6', { sw: 0, op: 0.7 });
  const crate = (x, y, w, h) => {
    if (kind === 'fish') return rect(x, y, w, h, P.white, { sw: 1.1 }) + rect(x + 2, y + 2, w - 4, 4, P.sky, { sw: 0 }) + text(x + w / 2, y + h - 4, 'ICE', { size: 4.5, fill: P.blue });
    if (kind === 'bakery') return rect(x, y, w, h, r.pick([P.green, P.blue, P.red]), { sw: 1.1 }) + shade(x, y, w, h, 'cross', 0.5) + ellipse(x + w / 2, y + 2, w * 0.35, 3, P.wood, { sw: 0.8 });
    if (kind === 'printing') return rect(x, y, w, h, P.white, { sw: 1.1 }) + line(x, y + h / 3, x + w, y + h / 3, { sw: 0.6, op: 0.5 }) + line(x, y + 2 * h / 3, x + w, y + 2 * h / 3, { sw: 0.6, op: 0.5 }) + rect(x + 3, y + 3, 8, 4, P.blue, { sw: 0 });
    if (kind === 'beverage') return rect(x + 2, y, w - 4, h, P.steel, { rx: 4, sw: 1.1 }) + line(x + 2, y + h * 0.3, x + w - 2, y + h * 0.3, { sw: 0.8 }) + line(x + 2, y + h * 0.7, x + w - 2, y + h * 0.7, { sw: 0.8 });
    const col = r.pick([P.yellow, P.orange, P.green, P.red]);
    return rect(x, y, w, h, P.wood, { sw: 1.1 }) + Array.from({ length: Math.max(1, Math.floor(w / 7)) }, (_, i) => circle(x + 4 + i * 7, y, 3, col, { sw: 0.6 })).join('') + line(x, y + h / 2, x + w, y + h / 2, { sw: 0.6 });
  };
  for (const [x, n] of [[34, 3], [104, 2]]) { back += rect(x, DT - 6, 56, 6, P.wood, { sw: 1 }); for (let j = 0; j < n; j++) back += crate(x + 2, DT - 6 - (j + 1) * 20, 25, 20) + crate(x + 29, DT - 6 - (j + 1) * 20, 25, 20); }
  // the dock: concrete face, bumpers, stripes; the leveler plate under the truck
  back += rect(-4, DT, 408, 6, P.concrete, { sw: 1.4 }) + rect(-4, DT + 6, 408, GY - DT - 6, '#a59e90', { sw: 1.2 }) + shade(-4, DT + 6, 408, GY - DT - 6, 'dots', 0.4);
  for (const x of [22, 168, 210, 380]) back += rect(x - 7, DT + 10, 14, 24, '#22262e', { rx: 2, sw: 1.1 });
  back += rect(-4, DT + 6, 408, 5, P.yellow, { sw: 0.8 }) + shade(-4, DT + 6, 408, 5, 'hatch', 0.7);
  // steps up to the dock on the left
  for (let i = 0; i < 4; i++) back += rect(-4, DT + 20 + i * 18, 22 + i * 10, 18, P.concrete, { sw: 1.1 });
  back += capsule([[30, DT + 20], [62, GY]], 2, P.yellow);
  // the truck: rear of the box against the right door, cargo inside, wheels underneath
  const tx = 214, tw = 172, tcol = o.truck || P.white;
  back += rect(tx - 4, 52, tw + 8, 6, mix(brick, INK, 0.4), { sw: 0 }) + rect(tx - 10, 46, 14, 100, '#22262e', { sw: 1 }) + rect(tx + tw - 4, 46, 14, 100, '#22262e', { sw: 1 });
  back += rect(tx, 50, tw, DT - 50 + 4, tcol, { sw: 1.8 }) + rect(tx + 10, 64, tw - 20, DT - 64, '#3a3632', { sw: 1.4 }) + rect(tx + 10, 54, tw - 20, 10, P.steel, { sw: 1.1 }) + shade(tx + 10, 54, tw - 20, 10, 'hlines', 0.7);
  back += poly([[tx + 10, DT], [tx + tw - 10, DT], [tx + tw - 34, DT - 26], [tx + 34, DT - 26]], '#55504a', { sw: 1 }) + rect(tx + 34, 74, tw - 68, DT - 26 - 74, '#4a453f', { sw: 1 });
  for (let i = 0; i < 4; i++) back += crate(tx + 38 + i * 24, DT - 46, 22, 20) + (i % 2 ? crate(tx + 38 + i * 24, DT - 66, 22, 20) : '');
  back += crate(tx + 14, DT - 40, 22, 40) + crate(tx + tw - 38, DT - 40, 26, 40);
  const tt = String(o.truckText || '').toUpperCase();
  back += rect(tx + 2, DT + 6, tw - 4, 12, P.steel, { sw: 1.3 }) + shade(tx + 2, DT + 6, tw - 4, 12, 'cross', 0.5);
  back += rect(tx + 12, DT + 18, tw - 24, 50, '#22262e', { sw: 0, op: 0.85 }) + circle(tx + 34, GY - 16, 16, '#22262e', { sw: 1.4 }) + circle(tx + 34, GY - 16, 6, P.gray, { sw: 1 }) + circle(tx + tw - 34, GY - 16, 16, '#22262e', { sw: 1.4 }) + circle(tx + tw - 34, GY - 16, 6, P.gray, { sw: 1 });
  back += rect(tx + 6, DT + 24, 10, 14, P.red, { rx: 2, sw: 1 }) + rect(tx + tw - 16, DT + 24, 10, 14, P.red, { rx: 2, sw: 1 });
  if (c.dark || c.dim) { c.lit(rect(tx + 6, DT + 24, 10, 14, P.red, { rx: 2, sw: 1 }) + rect(tx + tw - 16, DT + 24, 10, 14, P.red, { rx: 2, sw: 1 })); }
  if (tt) back += text(tx + tw / 2, 47, tt, { size: fit(tt, tw, 8), fill: P.white, ls: 1 });
  back += rect(tx + tw / 2 - 30, DT + 40, 60, 12, P.white, { sw: 0.9 }) + text(tx + tw / 2, DT + 48.5, 'USDOT ' + r.int(1000000, 3999999), { size: 5.4 });
  // lights over the doors
  for (const x of [100, 300]) {
    back += rect(x - 8, 38 - (x === 300 ? 0 : -4), 16, 6, P.slate, { sw: 1, rx: 2 });
    if (c.dark || c.dim) { c.lit(rect(x - 6, 43 + (x === 300 ? 0 : 4), 12, 3, P.glow, { sw: 0 })); pool(c, x, DT + 60, 80, 18, P.glow, 0.25); }
  }
  // the yard: asphalt, a stripe, a pallet jack, puddles or snow
  back += rect(0, GY, 400, 60, '#5f5a54', { sw: 0 }) + shade(0, GY, 400, 60, 'dots', 0.4) + line(0, GY, 400, GY, { sw: 1.4 });
  back += poly([[20, 300], [40, 248], [48, 248], [30, 300]], P.yellow, { sw: 0, op: 0.8 });
  if (c.wx === 'rain') for (let i = 0; i < 5; i++) back += ellipse(r.range(20, 380), r.range(250, 296), r.range(12, 26), 2, '#8e989c', { sw: 0, op: 0.8 });
  if (c.wx === 'snow') back += rect(0, GY, 400, 5, '#f4f6f6', { sw: 0 }) + rect(0, DT - 3, 210, 4, '#f4f6f6', { sw: 0 });
  if (has('pallet-jack')) back += prop('pallet-jack', 364, 296, 1.2);
  back += P_('pallet', 70, 296, 1.2);
  return {
    back, front: precip(c),
    slots: {
      left: { x: 110, y: 282, s: 1.85 }, center: { x: 200, y: 284, s: 1.9 }, right: { x: 288, y: 282, s: 1.85 },
      'back-left': { x: 90, y: 250, s: 1.42 }, 'back-center': { x: 200, y: 252, s: 1.44 }, 'back-right': { x: 320, y: 252, s: 1.44 },
      'on-dock': { x: 76, y: DT + 2, s: 1.28 }, 'on-dock-2': { x: 150, y: DT + 2, s: 1.28 }, 'in-truck': { x: 300, y: DT - 2, s: 1.2 },
    },
    crowd: [{ x: 50, y: DT + 2, s: 1.25 }, { x: 186, y: DT + 4, s: 1.28 }, { x: 260, y: DT - 2, s: 1.18 }, { x: 150, y: 250, s: 1.42 }, { x: 250, y: 254, s: 1.45 }, { x: 40, y: 270, s: 1.7 }, { x: 370, y: 272, s: 1.7 }, { x: 20, y: 292, s: 1.95 }, { x: 384, y: 294, s: 1.95 }],
  };
}

// ---- 12. lobby-desk -----------------------------------------------------------------------
// An office or apartment lobby: the entrance on the left, the security (or concierge) desk with its
// behind-desk slot, turnstiles or mailboxes, the elevators. opts: style (deco modern residential municipal),
// name (address over the desk), packages (bool), notice
function lobbyDesk(c) {
  const o = c.opts, r = c.r;
  c.noTint = true;
  const st = o.style || 'deco', FY = 214, CT = 178, res = st === 'residential';
  const pal = {
    deco: { wall: '#e8dcc0', vein: '#c9b48a', floor: '#d9cfb8', fpat: 'checker', desk: '#5b3a2a', trim: P.mustard, door: P.mustard },
    modern: { wall: '#e9e9e4', vein: null, floor: '#cfcfca', fpat: 'tile', desk: P.white, trim: P.steel, door: P.steel },
    residential: { wall: '#d9e1cf', vein: null, floor: '#c9b89a', fpat: 'checker', desk: P.woodDark, trim: P.wood, door: P.mustard },
    municipal: { wall: '#d8d6cc', vein: null, floor: '#b9b5aa', fpat: 'tile', desk: '#8d8a7c', trim: P.slate, door: P.steel },
  }[st] || {};
  let back = rect(0, 0, 400, FY, pal.wall, { sw: 0 });
  if (pal.vein) for (let i = 0; i < 9; i++) back += path(`M${r.int(70, 400)} ${r.int(30, 120)}q${r.int(-30, 30)} 30 ${r.int(-20, 20)} 70`, 'none', { sw: 0.8, op: 0.35, stroke: pal.vein }) + line(70 + i * 40, 22, 70 + i * 40, FY, { sw: 0.7, op: 0.3 });
  if (st === 'modern') for (let x = 70; x < 210; x += 7) back += rect(x, 30, 4, 140, P.wood, { sw: 0.5 });
  if (res) back += shade(0, 22, 400, FY - 22, 'vlines', 0.15) + rect(0, 150, 400, 4, P.wood, { sw: 0.9 });
  back += rect(0, 0, 400, 22, st === 'deco' ? '#d6c49a' : P.white, { sw: 0 }) + line(0, 22, 400, 22, { sw: 1.2 });
  if (st === 'deco') for (let x = 10; x < 400; x += 30) back += path(`M${x} 22l8 -10l8 10`, 'none', { sw: 1, stroke: P.woodDark });
  else for (const x of [100, 250]) back += tube(x, 8, 80);
  back += rect(0, FY, 400, 86, pal.floor, { sw: 0 }) + shade(0, FY, 400, 86, pal.fpat, 0.4) + line(0, FY, 400, FY, { sw: 1.4 });
  for (let i = 0; i < 3; i++) back += ellipse(r.range(60, 360), r.range(236, 290), r.range(20, 40), 2, P.white, { sw: 0, op: 0.4 });
  // the entrance: glass doors onto the street
  back += rect(-2, 26, 66, FY - 26, pal.trim, { sw: 1.4 }) + view(c, 4, 32, 54, FY - 32, 'street') + line(31, 32, 31, FY, { sw: 2 }) + rect(4, 32, 54, FY - 32, 'none', { sw: 1.6 }) + rect(22, 126, 6, 22, pal.trim, { sw: 1 }) + rect(34, 126, 6, 22, pal.trim, { sw: 1 });
  back += ellipse(40, FY + 8, 30, 5, '#5d5a55', { sw: 1, op: 0.8 });
  // over the desk: the name, then the directory or the package shelves
  const name = String(o.name || { deco: '417 LEXINGTON', modern: 'ONE RIVERSIDE', residential: 'THE HALSEY', municipal: 'MUNICIPAL BUILDING' }[st]).toUpperCase();
  back += text(134, 44, name, { size: fit(name, 120, 11), fill: st === 'modern' ? P.dark : st === 'deco' ? P.woodDark : P.navy, ls: 1.5, weight: 700 });
  const pk = o.packages ?? res;
  if (pk) {
    back += rect(80, 54, 110, 104, P.wood, { sw: 1.3 });
    for (let j = 0; j < 4; j++) {
      back += rect(80, 78 + j * 24, 110, 3, P.woodDark, { sw: 0.8 });
      let x = 84; while (x < 182) { const w = r.int(10, 24), h = r.int(8, 19); if (x + w > 186) break; back += carton(r, x, 78 + j * 24 - h, w, h, r.chance(0.3) ? P.white : null); x += w + 2; }
    }
  } else {
    back += rect(84, 54, 100, 80, st === 'modern' ? P.dark : '#1e1c1a', { rx: 2, sw: 1.3 }) + text(134, 66, st === 'modern' ? 'WELCOME' : 'DIRECTORY', { size: 6, fill: P.white });
    for (let j = 0; j < 7; j++) back += line(92, 74 + j * 8, 92 + r.int(30, 52), 74 + j * 8, { stroke: P.white, sw: 1.1, op: 0.85 }) + text(176, 76 + j * 8, String(r.int(2, 40)), { size: 4.4, fill: P.white, anchor: 'end' });
  }
  back += wallClock(c, 196, 74, 10);
  // the desk: CCTV monitors, a sign-in tablet, a lamp
  back += rect(92, CT - 26, 30, 22, P.dark, { rx: 2, sw: 1.2 }) + rect(95, CT - 23, 11, 8, '#9fb0a2', { sw: 0 }) + rect(108, CT - 23, 11, 8, '#a6b2bf', { sw: 0 }) + rect(95, CT - 14, 11, 8, '#b0a99f', { sw: 0 }) + rect(108, CT - 14, 11, 8, '#9fb0a2', { sw: 0 }) + rect(104, CT - 4, 6, 4, P.dark, { sw: 0.8 });
  back += rect(150, CT - 6, 16, 6, P.dark, { rx: 1, sw: 1 }) + line(176, CT, 176, CT - 22, { sw: 1.4 }) + path(`M168 ${CT - 22}h16l-4 -8h-8Z`, st === 'deco' ? P.green : P.white, { sw: 1.1 });
  // municipal: flags and the ID notice
  if (st === 'municipal') back += line(226, 60, 226, FY, { sw: 1.4 }) + rect(227, 62, 22, 14, P.blue, { sw: 0.8 }) + rect(227, 76, 22, 3, P.white, { sw: 0 }) + board(240, 100, 50, 16, o.notice || 'SHOW ID', P.white, P.red, { size: 7 });
  // turnstiles (office) or mailboxes (residential)
  if (res) {
    back += rect(214, 70, 76, 100, P.mustard, { sw: 1.4 });
    for (let j = 0; j < 7; j++) for (let i = 0; i < 4; i++) back += rect(218 + i * 18, 74 + j * 13.4, 15, 11, mix(P.mustard, P.white, 0.25), { sw: 0.7 }) + circle(229 + i * 18, 79 + j * 13.4, 1.1, P.dark, { sw: 0 });
    back += plant(250, FY, 1.6) + rect(214, 170, 76, 4, P.woodDark, { sw: 1 });
  } else if (st !== 'municipal') {
    for (const x of [214, 248, 282]) back += rect(x, 180, 12, FY - 178, P.steel, { rx: 2, sw: 1.3 }) + rect(x + 1, 176, 10, 6, P.dark, { rx: 1, sw: 1 }) + circle(x + 6, 179, 1.4, P.green, { sw: 0 }) + rect(x + 12, 184, 20, 18, mix(P.sky, P.white, 0.5), { sw: 0.9, op: 0.7 });
  } else back += rect(256, 128, 40, FY - 128, P.gray, { sw: 1.4 }) + rect(262, 134, 28, FY - 134, pal.wall, { sw: 1 }) + text(276, 124, 'SECURITY', { size: 5 });
  // elevators
  const ex0 = 304;
  for (const x of res ? [ex0 + 30] : [ex0, ex0 + 52]) {
    back += rect(x, 92, 46, FY - 92, P.dark, { sw: 1.5 }) + rect(x + 3, 96, 20, FY - 96, pal.door, { sw: 1.1 }) + rect(x + 23, 96, 20, FY - 96, pal.door, { sw: 1.1 }) + rect(x + 11, 76, 24, 11, '#1e1c1a', { rx: 2 }) + text(x + 23, 84.5, String(r.int(1, 40)), { size: 7, fill: P.red });
    if (st === 'deco') back += path(`M${x + 6} 130l7 -12l7 12M${x + 26} 130l7 -12l7 12`, 'none', { sw: 1, stroke: P.woodDark });
  }
  back += rect(ex0 + (res ? 82 : 100), 140, 6, 12, P.steel, { rx: 2, sw: 1 });
  // the desk front, in back (people behind it are cut)
  back += rect(72, CT, 124, 6, st === 'modern' ? P.white : pal.trim, { rx: 1.5, sw: 1.4 }) + rect(76, CT + 6, 116, FY + 22 - CT - 6, pal.desk, { sw: 1.5 });
  if (st === 'deco') back += Array.from({ length: 4 }, (_, i) => line(90 + i * 30, CT + 10, 90 + i * 30, FY + 18, { sw: 1.4, stroke: P.mustard })).join('');
  else if (st === 'modern') back += rect(76, CT + 20, 116, 4, P.steel, { sw: 0 });
  back += board(110, CT + 22, 48, 11, res ? 'CONCIERGE' : 'SECURITY', P.white, INK, { size: 6, sw: 0.8 });
  if (o.notice && st !== 'municipal') back += board(80, CT + 40, 108, 10, o.notice, P.yellow, INK, { size: 5.5, sw: 0.8 });
  return {
    back,
    slots: {
      left: { x: 120, y: 282, s: 1.85 }, center: { x: 210, y: 284, s: 1.9 }, right: { x: 300, y: 282, s: 1.85 },
      'back-left': { x: 40, y: 230, s: 1.4 }, 'back-center': { x: 230, y: 236, s: 1.42 }, 'back-right': { x: 340, y: 232, s: 1.4 },
      'behind-desk': { x: 134, y: 244, s: 1.48, cut: CT + 1, face: 0 },
      'in-doorway': { x: 31, y: 216, s: 1.3, face: 1 },
      'at-elevator': { x: res ? 356 : 330, y: 222, s: 1.35, face: 2 },
    },
    crowd: [{ x: 250, y: 222, s: 1.32 }, { x: 370, y: 224, s: 1.34 }, { x: 290, y: 230, s: 1.38 }, { x: 60, y: 240, s: 1.45 }, { x: 210, y: 252, s: 1.55 }, { x: 384, y: 266, s: 1.72 }, { x: 20, y: 286, s: 1.95 }, { x: 260, y: 294, s: 2 }],
  };
}

export const bases = {
  'garment-floor': { label: 'Garment floor: machines, bolts of cloth, factory windows', draw: garmentFloor },
  'loading-dock': { label: 'Loading dock with a box truck backed in', draw: loadingDock },
  'lobby-desk': { label: 'Lobby with a security or concierge desk', draw: lobbyDesk },
  'classroom': { label: 'Classroom: the board, the teacher, rows of desks', draw: classroom },
  'school-cafeteria': { label: 'Cafeteria: long table with benches, the serving line', draw: cafeteria },
  'auto-garage': { label: 'Auto repair bay: tool wall, roll-up door, car on the lift', draw: autoGarage },
  'warehouse-floor': { label: 'Warehouse: pallet racking, bay door, forklift', draw: warehouseFloor },
  'construction-site': { label: 'Construction site: scaffold, new frame, crane, plywood fence', draw: constructionSite },
  'hospital-station': { label: 'Hospital corridor and nurses\' station', draw: hospitalStation },
  'open-office': { label: 'Open-plan office: two desks, window wall, the far team', draw: openOffice },
  'conference-room': { label: 'Conference room: long table, screen, seats', draw: conference },
  'kitchen-line': { label: 'Restaurant kitchen line seen from the pass', draw: kitchenLine },
};

export const locations = [
  { id: 'sunset-park-garment-floor', name: 'Garment factory floor, Eighth Avenue', hood: 'Sunset Park', borough: 'Brooklyn', base: 'garment-floor',
    opts: { kind: 'sewing', notice: 'SE BUSCA OPERADORAS', sign: 'GOLDEN THREAD APPAREL', view: 'low' }, tags: ['work', 'factory'] },
  { id: 'garment-district-sample-room', name: 'Sample room, West 37th Street', hood: 'Garment District', borough: 'Manhattan', base: 'garment-floor',
    opts: { kind: 'sample', notice: 'FITTINGS 2 PM', sign: 'ATELIER THIRTY-SEVEN', view: 'towers', cloth: [P.cream, P.white, P.navy, P.dark, P.rose, P.gray], wall: '#efeae0' }, tags: ['work', 'factory', 'fashion'] },
  { id: 'chinatown-sewing-loft', name: 'Sewing loft, Division Street', hood: 'Chinatown', borough: 'Manhattan', base: 'garment-floor',
    opts: { kind: 'sewing', notice: 'PIECE RATE POSTED FRIDAY', sign: 'EAST BROADWAY GARMENT', view: 'bridge', cloth: [P.red, P.pink, P.white, P.sky, P.yellow] }, tags: ['work', 'factory'] },
  { id: 'port-morris-uniform-factory', name: 'Uniform factory, Bruckner Boulevard', hood: 'Port Morris', borough: 'Bronx', base: 'garment-floor',
    opts: { kind: 'sewing', notice: 'SAFETY FIRST', sign: 'BRUCKNER UNIFORM CO.', view: 'yard', cloth: [P.navy, '#3b4a63', P.slate, P.white, P.sky], wall: '#dfe2dc', radio: false }, tags: ['work', 'factory'] },
  { id: 'navy-yard-cut-and-sew', name: 'Cut-and-sew studio, Navy Yard', hood: 'Brooklyn Navy Yard', borough: 'Brooklyn', base: 'garment-floor',
    opts: { kind: 'sample', notice: 'MADE IN BROOKLYN', sign: 'DRYDOCK DENIM', view: 'river', cloth: [P.blue, P.navy, '#3b4a63', P.sky, P.mustard], floor: '#8f8a80' }, tags: ['work', 'factory', 'fashion'] },

  { id: 'hunts-point-produce-dock', name: 'Produce market dock, Hunts Point', hood: 'Hunts Point', borough: 'Bronx', base: 'loading-dock',
    opts: { kind: 'produce', sign: 'SOUNDVIEW PRODUCE · UNIT 112', truck: P.white, truckText: 'GARDEN STATE FARMS' }, tags: ['work', 'outdoor', 'food', 'dock'] },
  { id: 'hunts-point-fish-dock', name: 'Fish market dock before dawn', hood: 'Hunts Point', borough: 'Bronx', base: 'loading-dock',
    opts: { kind: 'fish', sign: 'BAY 7 SEAFOOD WHOLESALE', signCol: P.blue, truck: P.sky, truckText: 'MONTAUK DAY BOAT', brick: mix(P.concrete, P.slate, 0.3) }, tags: ['work', 'outdoor', 'food', 'dock'] },
  { id: 'industry-city-bakery-dock', name: 'Bakery dock, 36th Street', hood: 'Sunset Park', borough: 'Brooklyn', base: 'loading-dock',
    opts: { kind: 'bakery', sign: 'BAY RIDGE BREAD CO.', signCol: P.rust, truck: P.mustard, truckText: 'FRESH BREAD DAILY' }, tags: ['work', 'outdoor', 'food', 'dock'] },
  { id: 'lic-printing-dock', name: 'Printing plant dock, 47th Avenue', hood: 'Long Island City', borough: 'Queens', base: 'loading-dock',
    opts: { kind: 'printing', sign: 'QUEENSBORO PRESS', signCol: P.navy, truck: P.white, truckText: 'MORNING EDITION', brick: mix(P.brick, P.sand, 0.4) }, tags: ['work', 'outdoor', 'dock'] },
  { id: 'howland-hook-beverage-dock', name: 'Beverage depot dock, Western Avenue', hood: 'Port Ivory', borough: 'Staten Island', base: 'loading-dock',
    opts: { kind: 'beverage', sign: 'KILL VAN KULL BEVERAGE', signCol: P.red, truck: P.red, truckText: 'KEGS · CASES · ICE' }, tags: ['work', 'outdoor', 'dock'] },

  { id: 'midtown-deco-lobby', name: 'Art deco lobby, Lexington Avenue', hood: 'Midtown East', borough: 'Manhattan', base: 'lobby-desk',
    opts: { style: 'deco', name: '417 LEXINGTON' }, tags: ['work', 'office', 'lobby'] },
  { id: 'fidi-glass-lobby', name: 'Glass tower lobby, Water Street', hood: 'Financial District', borough: 'Manhattan', base: 'lobby-desk',
    opts: { style: 'modern', name: '88 WATER STREET', notice: 'ALL VISITORS CHECK IN' }, tags: ['work', 'office', 'lobby'] },
  { id: 'grand-concourse-doorman-lobby', name: 'Doorman building on the Concourse', hood: 'Concourse', borough: 'Bronx', base: 'lobby-desk',
    opts: { style: 'residential', name: 'THE MERIDIAN COURT' }, tags: ['work', 'home', 'lobby'] },
  { id: 'lic-tower-package-room', name: 'Rental tower lobby and package room', hood: 'Long Island City', borough: 'Queens', base: 'lobby-desk',
    opts: { style: 'modern', name: 'ONE JACKSON SQUARE', packages: true, notice: 'PACKAGES: SHOW YOUR CODE' }, tags: ['work', 'home', 'lobby'] },
  { id: 'court-street-municipal-lobby', name: 'Municipal building lobby, Court Street', hood: 'Downtown Brooklyn', borough: 'Brooklyn', base: 'lobby-desk',
    opts: { style: 'municipal', name: 'BOROUGH OFFICES', notice: 'SHOW ID' }, tags: ['work', 'civic', 'lobby'] },
  { id: 'st-george-courthouse-lobby', name: 'County building lobby, Stuyvesant Place', hood: 'St. George', borough: 'Staten Island', base: 'lobby-desk',
    opts: { style: 'municipal', name: 'RICHMOND COUNTY BUILDING', notice: 'NO PHONES PAST THIS POINT' }, tags: ['work', 'civic', 'lobby'] },

  { id: 'mott-haven-science-class', name: 'High school chemistry room', hood: 'Mott Haven', borough: 'Bronx', base: 'classroom',
    opts: { grade: 'high', board: 'white', room: '318', view: 'low' }, tags: ['work', 'school'] },
  { id: 'bensonhurst-second-grade', name: 'Second-grade classroom, Bay Parkway', hood: 'Bensonhurst', borough: 'Brooklyn', base: 'classroom',
    opts: { grade: 'elementary', board: 'chalk', room: '104', view: 'street' }, tags: ['work', 'school', 'kids'] },
  { id: 'sunset-park-esl-night-class', name: 'Adult English class, Eighth Avenue', hood: 'Sunset Park', borough: 'Brooklyn', base: 'classroom',
    opts: { grade: 'adult', board: 'white', room: '2F', boardLines: ['Where do you work?', 'I work in a ______.'], flag: false, wall: '#efe0c4' }, tags: ['work', 'school'] },
  { id: 'washington-heights-middle-school', name: 'Sixth-grade math, Audubon Avenue', hood: 'Washington Heights', borough: 'Manhattan', base: 'classroom',
    opts: { grade: 'middle', board: 'chalk', room: '227', boardLines: ['DO NOW: 3/4 + 2/3 = ?', 'Quiz Thursday!'] }, tags: ['work', 'school', 'kids'] },
  { id: 'jamaica-community-college', name: 'Community college lecture room', hood: 'Jamaica', borough: 'Queens', base: 'classroom',
    opts: { grade: 'adult', board: 'white', room: 'L-112', boardLines: ['ECON 101: supply & demand', 'Midterm: Oct 14'], strip: 'OFFICE HOURS TUES 4-6', view: 'el' }, tags: ['work', 'school'] },

  { id: 'bronx-middle-school-lunch', name: 'Middle school lunchroom', hood: 'Morrisania', borough: 'Bronx', base: 'school-cafeteria',
    opts: { banner: 'GO TIGERS!', tile: P.sea, menu: ['PIZZA FRIDAY', 'CHICKEN TACOS', 'MILK · JUICE'] }, tags: ['school', 'food', 'kids'] },
  { id: 'flatbush-elementary-lunch', name: 'Elementary cafeteria, Flatbush', hood: 'Flatbush', borough: 'Brooklyn', base: 'school-cafeteria',
    opts: { banner: 'READERS ARE LEADERS', tile: P.yellow, menu: ['BEEF PATTY', 'CORN · APPLES', 'MILK'] }, tags: ['school', 'food', 'kids'] },
  { id: 'bayside-high-cafeteria', name: 'High school cafeteria', hood: 'Bayside', borough: 'Queens', base: 'school-cafeteria',
    opts: { banner: 'COMMODORES PROM · MAY 30', tile: P.blue, menu: ['GRAB & GO', 'CHICKEN SANDWICH', 'SALAD BAR'] }, tags: ['school', 'food'] },
  { id: 'chinatown-senior-lunch', name: 'Senior center lunch, Eldridge Street', hood: 'Chinatown', borough: 'Manhattan', base: 'school-cafeteria',
    opts: { kind: 'senior', banner: 'TAI CHI 10 AM · MAHJONG 2 PM', tile: P.rose, menu: ['STEAMED FISH', 'BOK CHOY · RICE', 'SOUP'] }, tags: ['food', 'seniors'] },
  { id: 'new-dorp-senior-lunch', name: 'Senior center lunch, New Dorp Lane', hood: 'New Dorp', borough: 'Staten Island', base: 'school-cafeteria',
    opts: { kind: 'senior', banner: 'BINGO FRIDAY 1 PM', tile: P.sage, menu: ['MEATLOAF', 'MASHED · PEAS', 'RICE PUDDING'] }, tags: ['food', 'seniors'] },

  { id: 'willets-point-repair', name: 'Repair shop in the Iron Triangle', hood: 'Willets Point', borough: 'Queens', base: 'auto-garage',
    opts: { sign: 'TRIANGLE AUTO REPAIR', kind: 'repair', carColor: P.white, view: 'yard' }, tags: ['work', 'garage'] },
  { id: 'jerome-avenue-tire-shop', name: 'Tire shop under the 4 train', hood: 'Highbridge', borough: 'Bronx', base: 'auto-garage',
    opts: { sign: 'JEROME TIRE & GOMERÍA', kind: 'tire', carColor: P.red, view: 'street', wall: '#d9cfae' }, tags: ['work', 'garage'] },
  { id: 'gowanus-body-shop', name: 'Collision and body shop', hood: 'Gowanus', borough: 'Brooklyn', base: 'auto-garage',
    opts: { sign: 'CANAL COLLISION', kind: 'body', carColor: P.green, view: 'yard', wall: '#c7cbc7' }, tags: ['work', 'garage'] },
  { id: 'richmond-avenue-garage', name: 'Service station bay, Richmond Avenue', hood: 'Graniteville', borough: 'Staten Island', base: 'auto-garage',
    opts: { sign: 'RICHMOND AVE SERVICE', kind: 'repair', carColor: P.mustard, view: 'low', radio: false }, tags: ['work', 'garage'] },
  { id: 'harlem-livery-garage', name: 'Livery cab garage, 145th Street', hood: 'Harlem', borough: 'Manhattan', base: 'auto-garage',
    opts: { sign: 'SUGAR HILL LIVERY SERVICE', kind: 'repair', carColor: P.dark, view: 'street', wall: '#d6c3b0' }, tags: ['work', 'garage'] },

  { id: 'lic-warehouse', name: 'Distribution warehouse, Skillman Avenue', hood: 'Long Island City', borough: 'Queens', base: 'warehouse-floor',
    opts: { goods: 'cartons', rack: P.blue, sign: 'SUNNYSIDE LOGISTICS', aisle: 'C' }, tags: ['work', 'warehouse'] },
  { id: 'red-hook-fulfillment', name: 'Fulfillment center on the piers', hood: 'Red Hook', borough: 'Brooklyn', base: 'warehouse-floor',
    opts: { goods: 'cartons', rack: P.orange, sign: 'PIER 9 FULFILLMENT', aisle: 'K', liftColor: P.orange, floor: '#b7b2a6' }, tags: ['work', 'warehouse'] },
  { id: 'maspeth-beverage-warehouse', name: 'Beverage distributor, Grand Avenue', hood: 'Maspeth', borough: 'Queens', base: 'warehouse-floor',
    opts: { goods: 'drinks', rack: P.green, sign: 'NEWTOWN CREEK BEVERAGE', aisle: 'B', liftColor: P.red }, tags: ['work', 'warehouse'] },
  { id: 'hunts-point-produce-cooler', name: 'Produce cooler, Food Center Drive', hood: 'Hunts Point', borough: 'Bronx', base: 'warehouse-floor',
    opts: { goods: 'produce', rack: P.blue, sign: 'BRUCKNER PRODUCE COOLER', aisle: 'A', door: false, wall: '#dfe2dc' }, tags: ['work', 'warehouse', 'food'] },
  { id: 'staten-island-tire-depot', name: 'Tire depot, Bloomfield', hood: 'Bloomfield', borough: 'Staten Island', base: 'warehouse-floor',
    opts: { goods: 'tires', rack: P.orange, sign: 'GOETHALS TIRE SUPPLY', aisle: 'T', liftColor: P.yellow }, tags: ['work', 'warehouse'] },
  { id: 'army-terminal-paper-stock', name: 'Paper stockroom, Army Terminal', hood: 'Sunset Park', borough: 'Brooklyn', base: 'warehouse-floor',
    opts: { goods: 'paper', rack: P.slate, sign: 'BAY RIDGE PRINT SUPPLY', aisle: 'P', forklift: false }, tags: ['work', 'warehouse'] },

  { id: 'hudson-yards-tower-site', name: 'Tower going up, West 33rd Street', hood: 'Hudson Yards', borough: 'Manhattan', base: 'construction-site',
    opts: { stage: 'steel', fence: P.white, fenceText: 'COMING 2028 · WEST 33', view: 'river' }, tags: ['work', 'outdoor', 'construction'] },
  { id: 'downtown-brooklyn-site', name: 'Concrete frame, Flatbush Avenue Extension', hood: 'Downtown Brooklyn', borough: 'Brooklyn', base: 'construction-site',
    opts: { stage: 'frame', fence: '#2f5d4f', fenceText: 'THE FLATBUSH · LEASING SOON' }, tags: ['work', 'outdoor', 'construction'] },
  { id: 'jerome-avenue-site', name: 'Affordable housing site, Jerome Avenue', hood: 'Highbridge', borough: 'Bronx', base: 'construction-site',
    opts: { stage: 'frame', fence: P.blue, fenceText: 'JEROME HOUSES · 210 UNITS', tarp: P.orange, crane: false, wallCol: mix(P.sand, P.gray, 0.3) }, tags: ['work', 'outdoor', 'construction'] },
  { id: 'astoria-waterfront-site', name: 'Waterfront towers, Hallets Point', hood: 'Astoria', borough: 'Queens', base: 'construction-site',
    opts: { stage: 'frame', fence: P.white, fenceText: 'HALLETS COVE RESIDENCES', view: 'river', netting: P.blue }, tags: ['work', 'outdoor', 'construction'] },
  { id: 'stapleton-site', name: 'Steel going up on Bay Street', hood: 'Stapleton', borough: 'Staten Island', base: 'construction-site',
    opts: { stage: 'steel', fence: '#2f5d4f', fenceText: 'BAY STREET LANDING', crane: false, flag: 'topping out' }, tags: ['work', 'outdoor', 'construction'] },

  { id: 'bronx-hospital-corridor', name: 'Medical ward corridor, the Concourse', hood: 'Concourse', borough: 'Bronx', base: 'hospital-station',
    opts: { kind: 'ward', unit: '6 NORTH', wall: '#d6e2d4' }, tags: ['work', 'hospital'] },
  { id: 'elmhurst-er', name: 'Emergency department, Broadway', hood: 'Elmhurst', borough: 'Queens', base: 'hospital-station',
    opts: { kind: 'er', unit: 'EMERGENCY · ADULT', wall: '#e3e0d0', stripe: P.red }, tags: ['work', 'hospital'] },
  { id: 'harlem-pediatrics', name: 'Children\'s clinic, 135th Street', hood: 'Harlem', borough: 'Manhattan', base: 'hospital-station',
    opts: { kind: 'peds', unit: 'PEDIATRICS 3', wall: '#f1e6c8', stripe: P.teal, counter: P.sky }, tags: ['work', 'hospital', 'kids'] },
  { id: 'staten-island-icu', name: 'ICU, night shift', hood: 'Grasmere', borough: 'Staten Island', base: 'hospital-station',
    opts: { kind: 'icu', unit: 'ICU 7', wall: '#cfd8de', stripe: P.navy, gurney: false }, tags: ['work', 'hospital'] },
  { id: 'brooklyn-maternity-ward', name: 'Labor and delivery ward', hood: 'East Flatbush', borough: 'Brooklyn', base: 'hospital-station',
    opts: { kind: 'ward', unit: 'LABOR & DELIVERY', wall: '#ecd9d4', stripe: P.plum, gurney: true, wheelchair: true }, tags: ['work', 'hospital'] },

  { id: 'midtown-open-office', name: 'Open office, Sixth Avenue', hood: 'Midtown', borough: 'Manhattan', base: 'open-office',
    opts: { sign: 'HARBORLINE PARTNERS', view: 'towers', palette: 'gray', accent: P.navy }, tags: ['work', 'office'] },
  { id: 'dumbo-startup-loft', name: 'Startup loft by the bridge', hood: 'DUMBO', borough: 'Brooklyn', base: 'open-office',
    opts: { sign: 'PIGEONLAB', view: 'bridge', ceiling: 'loft', palette: 'wood', accent: P.orange, boardText: 'SHIP IT FRI', desk: P.wood, chair: P.teal }, tags: ['work', 'office'] },
  { id: 'downtown-brooklyn-cubicles', name: 'Cubicle farm, Jay Street', hood: 'Downtown Brooklyn', borough: 'Brooklyn', base: 'open-office',
    opts: { sign: 'KINGS COUNTY BENEFITS', layout: 'cubicles', view: 'low', palette: 'blue', accent: P.slate, plants: false, boardText: 'CASELOAD' }, tags: ['work', 'office'] },
  { id: 'lic-media-office', name: 'Media office on the waterfront', hood: 'Long Island City', borough: 'Queens', base: 'open-office',
    opts: { sign: 'EAST RIVER MEDIA', view: 'river', palette: 'concrete', accent: P.red, boardText: 'ON AIR 6PM', desk: P.white, chair: P.red }, tags: ['work', 'office'] },
  { id: 'fidi-insurance-floor', name: 'Insurance floor, Water Street', hood: 'Financial District', borough: 'Manhattan', base: 'open-office',
    opts: { sign: 'BOWLING GREEN MUTUAL', layout: 'cubicles', view: 'towers', palette: 'tan', accent: P.green, boardText: 'CLAIMS Q4', chair: P.navy }, tags: ['work', 'office'] },

  { id: 'midtown-boardroom', name: 'Boardroom, 40th floor', hood: 'Midtown East', borough: 'Manhattan', base: 'conference-room',
    opts: { wall: 'panel', view: 'towers', room: 'BOARDROOM', screen: 'Q3 REVIEW', table: 'dark', palette: 'blue', food: 'none' }, tags: ['work', 'office', 'meeting'] },
  { id: 'hudson-yards-glass-room', name: 'Glass meeting room', hood: 'Hudson Yards', borough: 'Manhattan', base: 'conference-room',
    opts: { wall: 'glass', room: 'THE HIGH LINE', screen: 'ROADMAP 2027', table: 'white', palette: 'concrete', food: 'bagels', chairs: P.orange }, tags: ['work', 'office', 'meeting'] },
  { id: 'bronx-nonprofit-meeting', name: 'Community board meeting room', hood: 'Mott Haven', borough: 'Bronx', base: 'conference-room',
    opts: { wall: 'window', view: 'street', room: 'ROOM 2B', screen: 'TENANT TOWN HALL', table: 'wood', palette: 'green', food: 'pizza', chairs: P.slate }, tags: ['work', 'meeting', 'civic'] },
  { id: 'staten-island-ferry-office', name: 'Port office over the ferry slips', hood: 'St. George', borough: 'Staten Island', base: 'conference-room',
    opts: { wall: 'window', view: 'river', room: 'HARBOR ROOM', screen: 'SAFETY BRIEFING', table: 'white', palette: 'tan', food: 'bagels', chairs: P.navy }, tags: ['work', 'meeting'] },

  { id: 'astoria-diner-kitchen', name: 'Diner kitchen, Ditmars', hood: 'Astoria', borough: 'Queens', base: 'kitchen-line',
    opts: { cuisine: 'diner', sign: 'NO SUBSTITUTIONS' }, tags: ['work', 'food', 'kitchen'] },
  { id: 'arthur-avenue-kitchen', name: 'Trattoria kitchen, Arthur Avenue', hood: 'Belmont', borough: 'Bronx', base: 'kitchen-line',
    opts: { cuisine: 'italian', sign: 'FAMIGLIA PRIMA' }, tags: ['work', 'food', 'kitchen'] },
  { id: 'flushing-wok-line', name: 'Wok line, Main Street', hood: 'Flushing', borough: 'Queens', base: 'kitchen-line',
    opts: { cuisine: 'wok', sign: 'WOK STATION 1 2 3', hood: '#b9c2c6' }, tags: ['work', 'food', 'kitchen'] },
  { id: 'williamsburg-grill-kitchen', name: 'Open grill kitchen, Wythe Avenue', hood: 'Williamsburg', borough: 'Brooklyn', base: 'kitchen-line',
    opts: { cuisine: 'steak', sign: 'TEMPS: R  MR  M  MW  W', hood: P.dark }, tags: ['work', 'food', 'kitchen'] },
  { id: 'harlem-soul-food-kitchen', name: 'Soul food kitchen, Lenox Avenue', hood: 'Harlem', borough: 'Manhattan', base: 'kitchen-line',
    opts: { cuisine: 'soul', sign: 'SUNDAY SUPPER ALL DAY' }, tags: ['work', 'food', 'kitchen'] },
  { id: 'sunset-park-taqueria-kitchen', name: 'Taqueria kitchen, Fifth Avenue', hood: 'Sunset Park', borough: 'Brooklyn', base: 'kitchen-line',
    opts: { cuisine: 'taqueria', sign: 'AL PASTOR · SUADERO · TRIPA' }, tags: ['work', 'food', 'kitchen'] },
];
