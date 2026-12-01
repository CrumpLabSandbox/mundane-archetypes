// sets/parks.js — parks and outdoor leisure: lawns, walks, playgrounds, courts, beaches, midways,
// gardens, dog runs, pools, ballfields, piers, botanic gardens and zoos. Contract: dev/STUDIO.md §5;
// conventions: js/sets/reference.js. Helper ideas (tree, lamp, bench, hexes, hoops) follow js/scenes/places.js.
//
// Every base honours two panel opts besides its own: `season` (spring summer fall winter; default from
// the weather: snow → winter, gray → fall, otherwise summer) and `ambient` (false hides background
// people and animals painted into the set).
import { INK, P, rect, circle, ellipse, path, poly, line, text, capsule, shade, mix, sky, precip, pool, scaled } from '../ink.js';
import { animal } from '../figure.js';
import { ANIMALS } from '../animals.js';

// ---- shared bits -------------------------------------------------------------
const PARKGREEN = '#2f5a3e', LEAF = mix(P.green, P.sage, 0.3), SNOW = '#f2f4f3', ASPHALT = '#77736c';
const fit = (str, w, max = 12) => +Math.max(4.5, Math.min(max, w / (String(str).length * 0.56))).toFixed(1);
const after = c => c.dark || c.dim;
const amb = c => c.o.ambient !== false;
const season = c => c.opts.season || (c.wx === 'snow' ? 'winter' : c.wx === 'gray' ? 'fall' : 'summer');
const winter = c => season(c) === 'winter' || c.wx === 'snow';
const near = (x, w) => [x - w, x + w];
// ground colour after weather: snow lies white, rain darkens
const wet = (c, col) => (c.wx === 'snow' ? mix(col, SNOW, 0.78) : c.wx === 'rain' ? mix(col, P.slate, 0.18) : col);
function turf(c, col = LEAF) {
  const sn = season(c);
  if (c.wx === 'snow') return mix(SNOW, P.sage, 0.15);
  if (c.wx === 'heat') return mix(col, P.mustard, 0.42);
  if (sn === 'fall') return mix(col, P.mustard, 0.28);
  if (sn === 'winter') return mix(col, P.sand, 0.45);
  if (sn === 'spring') return mix(col, '#9cc27a', 0.4);
  return col;
}
function leafCol(c, r = c.r) {
  const sn = season(c);
  if (c.wx === 'heat') return mix(P.green, P.olive, 0.5);
  if (sn === 'fall') return r.pick([P.orange, P.mustard, P.rust, mix(P.orange, P.green, 0.3)]);
  if (sn === 'spring') return mix(P.green, '#a9d18e', 0.55);
  return mix(P.green, P.sage, 0.35);
}

// Weather and season lying on the ground between ya..yb: puddles, snow drifts, fallen leaves, heat shimmer.
function groundFx(c, ya, yb, xa = 0, xb = 400) {
  const r = c.r, sn = season(c);
  let s = '';
  if (c.wx === 'rain') for (let i = 0; i < 5; i++) { const x = r.range(xa + 20, xb - 20), y = r.range(ya, yb); s += ellipse(x, y, r.range(12, 26), r.range(2, 4), '#9fb0b8', { sw: 0.8, op: 0.8 }) + line(x - 6, y, x + 4, y, { sw: 0.8, stroke: P.white, op: 0.7 }); }
  if (c.wx === 'snow') for (let i = 0; i < 6; i++) s += ellipse(r.range(xa + 10, xb - 10), r.range(ya, yb), r.range(14, 34), r.range(2.5, 5), '#ffffff', { sw: 0.8, op: 0.95 });
  if (sn === 'fall' && c.wx !== 'snow') for (let i = 0; i < 26; i++) { const x = r.range(xa, xb), y = r.range(ya, yb); s += ellipse(x, y, 2.4, 1.2, r.pick([P.orange, P.mustard, P.rust, P.brick]), { sw: 0.5, tf: `rotate(${r.int(-40, 40)} ${x.toFixed(1)} ${y.toFixed(1)})` }); }
  if (c.wx === 'heat' && !c.dark) for (let i = 0; i < 5; i++) { const x = r.range(xa + 10, xb - 60), y = r.range(ya - 8, ya + (yb - ya) * 0.4); s += path(`M${x} ${y}q6 -3 12 0t12 0t12 0t12 0`, 'none', { sw: 0.9, stroke: P.white, op: 0.55 }); }
  return s;
}

// A park tree: trunk and round canopy, by season (bare in winter, blossom in spring if o.bloom).
function tree(c, x, y, s = 1, o = {}) {
  const r = c.r, bare = winter(c) || o.bare, h = (o.h || 150) * s, bark = mix(P.woodDark, P.gray, 0.3);
  let t = capsule([[x, y], [x + 2 * s, y - h * 0.55], [x - 3 * s, y - h]], 6 * s, bark);
  t += capsule([[x + 1 * s, y - h * 0.6], [x + 22 * s, y - h * 0.95]], 3.4 * s, bark) + capsule([[x, y - h * 0.72], [x - 24 * s, y - h * 1.02]], 3 * s, bark);
  if (bare) {
    for (const [dx, dy] of [[22, -0.95], [-24, -1.02], [-3, -1]]) t += line(x + dx * s, y + dy * h, x + (dx + r.range(-14, 14)) * s, y + dy * h - 26 * s, { sw: 1.3 }) + line(x + dx * s, y + dy * h, x + (dx + r.range(-22, 22)) * s, y + dy * h - 16 * s, { sw: 1.1 });
    if (c.wx === 'snow') t += ellipse(x, y - 1, 18 * s, 3.5, '#ffffff', { sw: 1 }) + line(x - 24 * s, y - h * 1.02, x - 10 * s, y - h * 0.8, { sw: 2, stroke: '#ffffff' });
  } else {
    const leaf = o.leaf || (o.bloom && season(c) === 'spring' ? o.bloom : leafCol(c, r));
    for (const [dx, dy, rr] of [[-26, -1.05, 24], [24, -1.0, 22], [0, -1.2, 28], [-8, -0.95, 20], [12, -1.22, 20]]) t += circle(x + dx * s, y + dy * h, rr * s, o.mixed ? leafCol(c, r) : leaf, { sw: 1.4 });
    t += shade(x - 40 * s, y - h * 1.3, 80 * s, h * 0.5, 'dots', 0.25);
  }
  return t;
}
// a far band of park trees on the horizon at y
function treeline(c, y, col) {
  const r = c.r;
  if (winter(c)) { let s = ''; for (let x = -10; x < 410; x += r.range(8, 15)) s += line(x, y, x + r.range(-4, 4), y - r.range(16, 32), { sw: 1, op: 0.7 }); return s; }
  col = col || mix(leafCol(c), P.dark, 0.3);
  let d = `M-10 ${y}`;
  for (let x = -10; x < 410;) { const w = r.range(18, 34); d += `q${(w / 2).toFixed(1)} ${(-r.range(14, 30)).toFixed(1)} ${w.toFixed(1)} 0`; x += w; }
  return path(d + `L410 ${y + 4}L-10 ${y + 4}Z`, col, { sw: 1.3 }) + shade(0, y - 30, 400, 30, 'dots', 0.2);
}
// Rooftops standing on y, up to h tall; o.tall adds a few towers (midtown). Lit windows drawn in place and cut from the night tint.
function skyline(c, y, h, o = {}) {
  const r = c.r, base = mix(c.T.sky[1], P.slate, c.dark ? 0.75 : 0.45);
  let s = '', bx = -4;
  while (bx < 404) {
    const tower = o.tall && r.chance(0.3), bw = r.range(o.min || 14, o.max || 34), bh = tower ? r.range(h * 1.2, h * 2) : r.range(h * 0.3, h), by = y - bh;
    const col = mix(base, r.pick([P.brick, P.sand, P.slate, P.steel]), 0.25);
    s += rect(bx, by, bw, bh + 2, col, { sw: 1.1 });
    if (tower && r.chance(0.5)) s += poly([[bx + 2, by], [bx + bw / 2, by - 10], [bx + bw - 2, by]], col, { sw: 1 }) + line(bx + bw / 2, by - 10, bx + bw / 2, by - 18, { sw: 0.8 });
    else if (!tower && bh > h * 0.7 && r.chance(0.35)) {
      const tx = bx + bw * 0.3;
      s += line(tx, by, tx, by - 4, { sw: 0.9 }) + line(tx + 7, by, tx + 7, by - 4, { sw: 0.9 }) + rect(tx - 1, by - 11, 9, 7, mix(col, P.wood, 0.5), { sw: 0.9 }) + poly([[tx - 2, by - 11], [tx + 3.5, by - 15], [tx + 9, by - 11]], mix(col, P.dark, 0.4), { sw: 0.9 });
    }
    const ww = o.win || 2.6;
    for (let wy = by + 4; wy < y - 3; wy += ww * 2.3) for (let wx = bx + 3; wx < bx + bw - ww - 1; wx += ww * 2) {
      if (c.dark && r.chance(0.42)) { s += rect(wx, wy, ww, ww * 1.3, P.glow, { sw: 0 }); c.hole(rect(wx, wy, ww, ww * 1.3, '#000', { sw: 0 })); }
      else s += rect(wx, wy, ww, ww * 1.3, mix(col, INK, 0.3), { sw: 0 });
    }
    bx += bw;
  }
  return s;
}
// A row of brick or project buildings behind a park (bigger windows than skyline()).
function blockRow(c, y, h, o = {}) {
  const r = c.r;
  let s = '', x = -6;
  while (x < 406) {
    const w = r.range(o.min || 50, o.max || 90), hh = h * r.range(0.7, 1), col = mix(o.col || r.pick([P.brick, mix(P.brick, P.sand, 0.5), P.sand, mix(P.rust, P.brick, 0.5)]), c.T.sky[1], 0.2);
    s += rect(x, y - hh, w, hh, col, { sw: 1.2 }) + rect(x - 1, y - hh - 3, w + 2, 4, mix(col, INK, 0.25), { sw: 1 });
    for (let wy = y - hh + 8; wy < y - 10; wy += 15) for (let wx = x + 6; wx < x + w - 10; wx += 13) {
      const on = c.dark && r.chance(0.45), f = on ? P.glow : r.chance(0.2) ? mix(P.cream, col, 0.3) : '#3d4656';
      s += rect(wx, wy, 7, 9, f, { sw: 0.8 });
      if (on) c.hole(rect(wx, wy, 7, 9, '#000', { sw: 0 }));
    }
    if (o.fireEscape !== false && r.chance(0.4)) s += rect(x + w * 0.3, y - hh + 20, 26, 1.6, INK, { sw: 0 }) + rect(x + w * 0.3, y - hh + 35, 26, 1.6, INK, { sw: 0 });
    x += w;
  }
  return s;
}
// A park lamppost: green post, fluted base, glass lantern. Lit at dusk and after (lantern cut from the tint).
function lamp(c, x, y, h = 170, col = PARKGREEN) {
  const on = after(c), post = mix(col, P.dark, 0.3);
  let s = rect(x - 6, y - 22, 12, 22, post, { sw: 1.3, rx: 2 }) + rect(x - 8, y - 4, 16, 4, post, { sw: 1.2 }) + shade(x - 6, y - 22, 12, 18, 'vlines', 0.7);
  s += capsule([[x, y - 22], [x, y - h + 10]], 3.4, post) + rect(x - 5, y - h + 6, 10, 5, post, { sw: 1.1 });
  const shape = `M${x - 7} ${y - h + 6}L${x - 9} ${y - h - 14}Q${x} ${y - h - 24} ${x + 9} ${y - h - 14}L${x + 7} ${y - h + 6}Z`;
  s += path(shape, on ? '#fff3b8' : mix(P.white, P.sky, 0.3), { sw: 1.2 }) + line(x, y - h + 6, x, y - h - 18, { sw: 0.8, op: 0.6 }) + circle(x, y - h - 22, 2.2, post, { sw: 1 });
  if (on) { c.hole(path(shape, '#000', { sw: 0 })); pool(c, x, y + 2, 70, 14); pool(c, x, y - h - 6, 30, 26, P.glow, 0.3); }
  return s;
}
// Floodlight on a tall pole (courts, fields, pools). Lit after dark.
function flood(c, x, y, h = 200, n = 3) {
  let s = capsule([[x, y], [x, y - h]], 3, P.slate) + rect(x - n * 6, y - h - 8, n * 12, 6, P.slate, { sw: 1 });
  for (let i = 0; i < n; i++) {
    const fx = x - n * 6 + 2 + i * 12;
    s += rect(fx, y - h - 16, 8, 8, after(c) ? '#fff8d2' : P.steel, { sw: 1 });
    if (after(c)) c.hole(rect(fx, y - h - 16, 8, 8, '#000', { sw: 0 }));
  }
  return s;
}
// The classic park bench seen from the front: iron ends, green slats. Seat top 32*s above y.
function bench(x, y, w, s = 1.6, col = PARKGREEN) {
  const seat = y - 32 * s, iron = mix(P.dark, INK, 0.3);
  let b = '';
  for (const k of [-1, 1]) {
    const ex = x + k * (w / 2 - 6 * s);
    b += capsule([[ex, y], [ex, seat], [ex - k * 2 * s, seat - 36 * s]], 3.2 * s, iron) + capsule([[ex, seat + 2], [ex + k * 4 * s, seat - 8 * s]], 2.4 * s, iron);
  }
  for (let i = 0; i < 3; i++) b += rect(x - w / 2, seat - 38 * s + i * 9 * s, w, 5.5 * s, col, { rx: 1.5, sw: 1.2 });
  b += rect(x - w / 2 - 2, seat - 2.5 * s, w + 4, 5 * s, mix(col, P.white, 0.15), { rx: 1.5, sw: 1.2 }) + line(x - w / 2, seat + 3 * s, x + w / 2, seat + 3 * s, { sw: 1, op: 0.5 });
  return b;
}
// A backless plank bench / bleacher plank. Seat top 32*s above y.
function plank(x, y, w, s = 1.4, col = P.wood) {
  const seat = y - 32 * s;
  return rect(x - w / 2 + 4, seat, 5 * s, 32 * s, P.slate, { sw: 1 }) + rect(x + w / 2 - 4 - 5 * s, seat, 5 * s, 32 * s, P.slate, { sw: 1 }) + rect(x - w / 2, seat - 3 * s, w, 6 * s, col, { sw: 1.2, rx: 1 });
}
// Hexagonal asphalt pavers between y0 and y1 (the old park walks).
function hexes(c, y0, y1, col = '#8b8780') {
  let s = rect(0, y0, 400, y1 - y0, wet(c, col), { sw: 0 }), d = '';
  const a = 7, hgt = a * 1.732;
  for (let row = 0, y = y0; y < y1 + hgt; row++, y += hgt / 2) {
    const off = row % 2 ? a * 1.5 : 0;
    for (let x = -a * 3 + off; x < 410; x += a * 3) d += `M${(x - a).toFixed(1)} ${y.toFixed(1)}l${a / 2} ${(-hgt / 2).toFixed(1)}h${a}l${a / 2} ${(hgt / 2).toFixed(1)}`;
  }
  return s + c.clip(rect(0, y0, 400, y1 - y0, '#fff', { sw: 0 }), path(d, 'none', { sw: 0.6, op: 0.35 })) + line(0, y0, 400, y0);
}
// The low iron hoop fence along park lawns.
function hoops(y, x0 = -10, x1 = 410, h = 12) {
  let d = '';
  for (let x = x0; x < x1; x += 14) d += `M${x} ${y}q7 ${-h * 2} 14 0`;
  return path(d, 'none', { sw: 1.4 }) + line(x0, y - h * 0.6, x1, y - h * 0.6, { sw: 1.1 });
}
// Chain-link between x0..x1, from top yt down to ground yb, posts every `step`.
function chainlink(c, x0, x1, yt, yb, step = 70, col = P.steel) {
  let s = c.clip(rect(x0, yt, x1 - x0, yb - yt, '#fff', { sw: 0 }), shade(x0, yt, x1 - x0, yb - yt, 'cross', 0.75));
  for (let x = x0; x <= x1 + 1; x += step) s += capsule([[x, yb], [x, yt - 2]], 2.4, col);
  return s + line(x0, yt, x1, yt, { sw: 2, stroke: col }) + line(x0, yb - 2, x1, yb - 2, { sw: 1, stroke: col, op: 0.7 });
}
// Tall iron picket fence.
function pickets(x0, x1, yt, yb, col = INK) {
  let s = '';
  for (let x = x0; x <= x1; x += 6) s += line(x, yb, x, yt, { sw: 1.1, stroke: col }) + circle(x, yt - 1.5, 1.3, col, { sw: 0 });
  return s + line(x0, yt + 4, x1, yt + 4, { sw: 1.4, stroke: col }) + line(x0, yb - 4, x1, yb - 4, { sw: 1.4, stroke: col });
}
// Green wire litter basket.
const basket = (x, y, s = 1) => scaled(x, y, s, () => poly([[-9, 0], [9, 0], [11, -26], [-11, -26]], mix(P.green, P.dark, 0.25)) + shade(-11, -26, 22, 26, 'cross', 0.8)
  + rect(-12, -29, 24, 4, mix(P.green, P.dark, 0.35), { rx: 2 }) + circle(-3, -30, 3, P.white, { sw: 0.9 }) + rect(1, -33, 6, 5, P.sand, { sw: 0.9 }));
// Green park sign on two posts with a white leaf and the name.
function parkSign(x, y, name, w = 76, col = PARKGREEN) {
  const h = 18;
  return capsule([[x - w / 2 + 6, y], [x - w / 2 + 6, y - 30]], 2, P.dark) + capsule([[x + w / 2 - 6, y], [x + w / 2 - 6, y - 30]], 2, P.dark)
    + rect(x - w / 2, y - 30 - h, w, h, col, { rx: 2, sw: 1.3 }) + path(`M${x - w / 2 + 6} ${y - 30 - h / 2}q4 -6 8 0q-4 6 -8 0Z`, P.white, { sw: 0.8 })
    + text(x + 6, y - 30 - h / 2 + 3, name, { size: fit(name, w - 22, 8), fill: P.white });
}
// A board sign on a wall/fence: w x h, text centred.
const board = (x, y, w, h, str, bg, fg = P.white, o = {}) => rect(x - w / 2, y, w, h, bg, { sw: 1.3, rx: o.rx ?? 1.5 }) + text(x, y + h / 2 + fit(str, w - 8, o.max || 10) * 0.35, str, { size: fit(str, w - 8, o.max || 10), fill: fg, ls: o.ls });
const pigeons = (c, n, xa, xb, ya, yb, s = 1) => { let t = ''; for (let i = 0; i < n; i++) t += animal('pigeon', c.r.range(xa, xb), c.r.range(ya, yb), s, null, c.r.chance(0.5)); return t; };
// a seagull in flight (a ink 'm')
const gull = (x, y, s = 1) => path(`M${x - 7 * s} ${y}q3.5 -4 7 0q3.5 -4 7 0`, 'none', { sw: 1.2 });
// open water band y0..y1 with wave dashes and night reflections
function water(c, y0, y1, col) {
  const r = c.r;
  col = col || (c.dark ? mix(P.navy, P.slate, 0.3) : mix(P.sea, P.slate, c.wx === 'gray' || c.wx === 'rain' ? 0.6 : c.wx === 'snow' ? 0.5 : 0.25));
  let s = rect(0, y0, 400, y1 - y0, col, { sw: 0 }) + line(0, y0, 400, y0, { sw: 1.2 });
  for (let i = 0; i < 24; i++) { const x = r.range(0, 400), y = r.range(y0 + 3, y1 - 2), w = r.range(6, 22) * (0.5 + (y - y0) / Math.max(1, y1 - y0)); s += line(x, y, x + w, y, { sw: 0.9, stroke: c.dark ? P.slate : P.white, op: 0.6 }); }
  if (c.dark) for (let i = 0; i < 8; i++) { const x = r.range(0, 400), y = r.range(y0 + 4, y1 - 2); c.glow(line(x, y, x + r.range(6, 16), y, { sw: 1.2, stroke: P.glow, op: 0.6 })); }
  return s;
}
// a suspension bridge across the view: deck at `deck`, towers `tow` high
function bridge(c, x0, x1, deck, tow = 60, col = mix(P.steel, P.slate, 0.4)) {
  const t1 = x0 + (x1 - x0) * 0.25, t2 = x0 + (x1 - x0) * 0.75;
  let s = path(`M${x0} ${deck - 6}Q${(x0 + t1) / 2} ${deck - 10} ${t1} ${deck - tow}Q${(t1 + t2) / 2} ${deck - 6} ${t2} ${deck - tow}Q${(t2 + x1) / 2} ${deck - 10} ${x1} ${deck - 6}`, 'none', { sw: 1.3 });
  for (let x = x0 + 8; x < x1; x += 8) {
    const tt = x < t1 ? (x - x0) / (t1 - x0) : x < t2 ? Math.abs((x - (t1 + t2) / 2) / ((t2 - t1) / 2)) : (x1 - x) / (x1 - t2);
    s += line(x, deck, x, deck - 6 - (tow - 6) * tt * tt * 0.95, { sw: 0.5, op: 0.6 });
  }
  for (const tx of [t1, t2]) s += rect(tx - 4, deck - tow - 4, 8, tow + 22, col, { sw: 1.2 }) + rect(tx - 3, deck - tow + 8, 6, 8, mix(col, INK, 0.3), { sw: 0.6 });
  s += rect(x0, deck - 2, x1 - x0, 5, col, { sw: 1.2 });
  if (c.dark) for (let x = x0 + 6; x < x1; x += 14) { s += circle(x, deck - 3, 1.3, P.glow, { sw: 0 }); c.hole(circle(x, deck - 3, 1.6, '#000', { sw: 0 })); }
  return s;
}
// a steel arch bridge (Hell Gate style) between x0..x1 with deck at y
function archBridge(c, x0, x1, y, h = 40, col = mix(P.rust, P.slate, 0.5)) {
  const m = (x0 + x1) / 2;
  let s = rect(x0 - 10, y - h - 6, 16, h + 30, P.concrete, { sw: 1.2 }) + rect(x1 - 6, y - h - 6, 16, h + 30, P.concrete, { sw: 1.2 });
  s += path(`M${x0 + 6} ${y}Q${m} ${y - h * 2} ${x1 - 6} ${y}`, 'none', { sw: 3, stroke: col }) + path(`M${x0 + 6} ${y - 8}Q${m} ${y - h * 1.6} ${x1 - 6} ${y - 8}`, 'none', { sw: 1.4 });
  for (let x = x0 + 16; x < x1 - 10; x += 10) { const t = (x - x0) / (x1 - x0), ay = y - 4 * h * t * (1 - t) * 1.0; s += line(x, y, x, ay, { sw: 0.7, op: 0.7 }); }
  return s + rect(x0 + 6, y - 2, x1 - x0 - 12, 4, col, { sw: 1 });
}
// the striped beach / patio umbrella (pole bottom at x,y)
function umbrella(x, y, s = 1, col = P.red, col2 = P.white, tilt = 0) {
  const top = y - 62 * s, tx = x + tilt * s;
  let u = line(x, y, tx, top, { sw: 1.6 });
  const w = 34 * s;
  u += path(`M${tx - w} ${top + 8 * s}Q${tx} ${top - 16 * s} ${tx + w} ${top + 8 * s}Z`, col, { sw: 1.3 });
  for (const k of [-0.5, 0.5]) u += path(`M${tx + k * w * 0.9 - 6 * s} ${top + 4 * s}Q${tx + k * w * 0.4} ${top - 10 * s} ${tx} ${top - 8 * s}L${tx + k * w * 0.35} ${top + 2 * s}Z`, col2, { sw: 0.9 });
  return u;
}
// a little standing figure painted into the set (far background walkers) — a simple silhouette so sets draw no cast
function tiny(x, y, s, col = P.slate, r) {
  const h = 30 * s;
  return rect(x - 2.4 * s, y - h * 0.62, 4.8 * s, h * 0.34, col, { sw: 0.8, rx: 1.5 }) + circle(x, y - h * 0.75, 2.4 * s, r ? r.pick(['#e6b790', '#8a5a3a', '#cf9a6c', '#5e3d28']) : '#cf9a6c', { sw: 0.7 })
    + line(x - 1.2 * s, y - h * 0.3, x - 1.6 * s, y, { sw: 1.2 * s }) + line(x + 1.2 * s, y - h * 0.3, x + 1.8 * s, y, { sw: 1.2 * s });
}
// a lying sunbather/picnicker blob on a blanket
const lounger = (x, y, s, blanket, r) => rect(x - 14 * s, y - 3 * s, 28 * s, 7 * s, blanket, { sw: 0.8, rx: 1 }) + rect(x - 9 * s, y - 3 * s, 14 * s, 3.4 * s, r.pick([P.rose, P.teal, P.navy, P.mustard]), { sw: 0.6, rx: 1.5 }) + circle(x + 7 * s, y - 1.6 * s, 2 * s, r.pick(['#e6b790', '#8a5a3a', '#cf9a6c']), { sw: 0.6 });

// an animal from the registry, if it has been drawn yet (empty otherwise)
const beast = (kind, x, y, s = 1, flip = false) => (ANIMALS[kind] ? scaled(x, y, s, () => ANIMALS[kind].draw({}), !!flip) : '');

const STD = (o = {}) => ({
  left: { x: 110, y: 272, s: 1.8 }, center: { x: 200, y: 276, s: 1.85 }, right: { x: 290, y: 272, s: 1.8 },
  'back-left': { x: 100, y: 228, s: 1.35 }, 'back-center': { x: 205, y: 224, s: 1.3 }, 'back-right': { x: 300, y: 230, s: 1.35 }, ...o,
});

export const bases = {
  // ---------------------------------------------------------------------------
  // A great lawn under open sky: horizon of trees (and city or hills), an asphalt path, a landmark.
  // opts: sign, skyline (tall low hills none), landmark (none globe lake flagpole boathouse), path (bool), kites (bool)
  'park-lawn': {
    label: 'Park lawn with trees and paths',
    draw(c) {
      const o = c.opts, r = c.r, hz = 150, sn = season(c);
      const sk = o.skyline || 'low', lm = o.landmark || 'none';
      let back = sky(c, 0, 0, 400, hz + 4, { skyline: false });
      if (sk === 'tall') back += skyline(c, hz - 10, 70, { tall: true, min: 12, max: 26 });
      else if (sk === 'low') back += skyline(c, hz - 6, 34, { min: 14, max: 34 });
      else if (sk === 'hills') back += path(`M-10 ${hz - 4}Q80 ${hz - 40} 180 ${hz - 18}T410 ${hz - 26}L410 ${hz + 4}L-10 ${hz + 4}Z`, mix(turf(c, mix(LEAF, P.slate, 0.4)), c.T.sky[1], 0.35), { sw: 1.2 });
      back += treeline(c, hz + 4);
      back += rect(0, hz + 4, 400, 300 - hz - 4, turf(c), { sw: 0 }) + shade(0, hz + 4, 400, 300 - hz - 4, 'dots', 0.16);
      if (lm === 'lake') {
        // a lake across the middle distance with a stone footbridge
        back += path(`M-10 ${hz + 18}Q120 ${hz + 10} 260 ${hz + 16}T410 ${hz + 14}L410 ${hz + 46}Q250 ${hz + 54} 120 ${hz + 44}T-10 ${hz + 48}Z`, winter(c) && c.wx === 'snow' ? mix(SNOW, P.sky, 0.4) : c.dark ? mix(P.navy, P.slate, 0.3) : mix(P.sea, P.sky, 0.4), { sw: 1.2 });
        for (let i = 0; i < 8; i++) { const x = r.range(10, 380), y = r.range(hz + 20, hz + 42); back += line(x, y, x + r.range(8, 18), y, { sw: 0.8, stroke: P.white, op: 0.6 }); }
        const bx = 300;
        back += path(`M${bx - 46} ${hz + 30}L${bx - 46} ${hz + 16}L${bx + 46} ${hz + 16}L${bx + 46} ${hz + 30}L${bx + 22} ${hz + 30}Q${bx} ${hz + 18} ${bx - 22} ${hz + 30}Z`, mix(P.concrete, P.sand, 0.4), { sw: 1.3 }) + shade(bx - 46, hz + 16, 92, 14, 'brick', 0.5);
        back += line(bx - 46, hz + 12, bx + 46, hz + 12, { sw: 1.2 }) + path(`M${bx - 22} ${hz + 30}Q${bx} ${hz + 44} ${bx + 22} ${hz + 30}`, 'none', { sw: 1, op: 0.5 });
        if (!c.dark && !winter(c) && amb(c)) back += path(`M${80} ${hz + 30}q3 -4 7 -3q2 -3 4 0l-1 3Z`, P.white, { sw: 0.8 }) + path(`M${100} ${hz + 34}q3 -4 7 -3q2 -3 4 0l-1 3Z`, P.white, { sw: 0.8 });
      }
      if (lm === 'globe') {
        // a great steel globe on a tripod in a round fountain pool
        const gx = 300, gy = hz - 30, R = 44;
        back += ellipse(gx, hz + 22, 84, 10, c.wx === 'snow' ? SNOW : mix(P.sea, P.sky, 0.3), { sw: 1.3 }) + ellipse(gx, hz + 22, 84, 10, 'none', { sw: 2.2, stroke: P.concrete });
        back += line(gx - 20, hz + 20, gx, gy + R - 4, { sw: 2.4 }) + line(gx + 20, hz + 20, gx, gy + R - 4, { sw: 2.4 }) + line(gx, hz + 22, gx, gy + R, { sw: 2.4 });
        back += circle(gx, gy, R, 'none', { sw: 1.6 });
        for (let k = 1; k < 4; k++) back += ellipse(gx, gy, R * k / 4, R, 'none', { sw: 0.9 }) + ellipse(gx, gy - R + (R * 2 * k) / 4, Math.sqrt(1 - ((k - 2) / 2) ** 2) * R, 1.5, 'none', { sw: 0.9 });
        back += ellipse(gx, gy, R, R * 0.14, 'none', { sw: 1.3 }) + path(`M${gx - 30} ${gy - 18}q8 -6 18 -2l6 10q-10 6 -20 2Z`, mix(P.steel, P.slate, 0.3), { sw: 0.8 }) + path(`M${gx + 6} ${gy - 4}q10 -4 18 4l-4 14q-10 2 -14 -6Z`, mix(P.steel, P.slate, 0.3), { sw: 0.8 });
        for (const k of [-1, 1]) back += ellipse(gx + k * 26, gy + 4, 10, 30, 'none', { sw: 1, op: 0.6, tf: `rotate(${k * 30} ${gx + k * 26} ${gy + 4})` });
        if (!winter(c) && !c.dark) for (let i = -2; i <= 2; i++) back += path(`M${gx + i * 22} ${hz + 20}q${i * 4} -16 ${i * 8} -2`, 'none', { sw: 1, stroke: P.white, op: 0.8 });
      }
      if (lm === 'flagpole') {
        // a fieldstone house on a rise and a tall flagpole at the edge of the parade ground
        back += rect(36, hz - 18, 60, 22, mix(P.concrete, P.gray, 0.4), { sw: 1.2 }) + shade(36, hz - 18, 60, 22, 'brick', 0.6) + poly([[32, hz - 18], [66, hz - 34], [100, hz - 18]], P.slate, { sw: 1.2 });
        for (let i = 0; i < 4; i++) back += rect(42 + i * 14, hz - 12, 6, 8, c.dark ? P.glow : '#3d4656', { sw: 0.8 });
        back += line(330, hz + 8, 330, 40, { sw: 1.6 }) + circle(330, 39, 2, P.mustard, { sw: 0.8 });
        const flap = c.wx === 'clear' ? 0 : 3;
        back += rect(331, 44, 28, 17, P.white, { sw: 1 }) + rect(331, 44, 12, 9, P.navy, { sw: 0.8 });
        for (let i = 0; i < 3; i++) back += line(343, 46 + i * 3 + flap * 0, 359, 46 + i * 3, { sw: 1.3, stroke: P.red });
        back += line(331, 56, 359, 56, { sw: 1.3, stroke: P.red }) + line(331, 59.5, 359, 59.5, { sw: 1.3, stroke: P.red });
        // cross-country course flags
        for (let i = 0; i < 6; i++) back += line(120 + i * 40, hz + 30, 120 + i * 40, hz + 20, { sw: 0.8 }) + poly([[120 + i * 40, hz + 20], [126 + i * 40, hz + 22], [120 + i * 40, hz + 24]], i % 2 ? P.red : P.yellow, { sw: 0.5 });
      }
      if (lm === 'boathouse') {
        back += rect(250, hz - 12, 110, 26, P.cream, { sw: 1.2 }) + poly([[244, hz - 12], [305, hz - 34], [366, hz - 12]], P.sea, { sw: 1.2 });
        for (let i = 0; i < 6; i++) back += rect(258 + i * 17, hz - 6, 10, 14, c.dark ? P.glow : mix(P.sea, INK, 0.3), { sw: 0.8 });
        if (c.dark) c.hole(rect(258, hz - 6, 95, 14, '#000', { sw: 0 }));
      }
      // distant picnickers and sunbathers on the lawn
      if (amb(c) && !winter(c) && c.wx !== 'rain' && !c.dark) for (let i = 0; i < 6; i++) back += lounger(r.range(20, 380), r.range(hz + 50, hz + 70), 0.7, r.pick([P.red, P.blue, P.yellow, P.white, P.plum]), r);
      // the asphalt path sweeping through the lawn
      if (o.path !== false) {
        const d = `M-10 ${hz + 64}Q120 ${hz + 58} 230 ${hz + 78}Q330 ${hz + 96} 410 ${hz + 90}L410 ${hz + 106}Q320 ${hz + 112} 226 ${hz + 94}Q120 ${hz + 74} -10 ${hz + 80}Z`;
        back += path(d, wet(c, '#8b8780'), { sw: 1.3 });
      }
      // trees: two big ones framing the edges, one far
      back += tree(c, 382, 240, 1.0, { h: 150, mixed: sn === 'fall' }) + tree(c, 150, hz + 20, 0.45, { h: 150 });
      let front = tree(c, 28, 300, 1.25, { h: 170, mixed: sn === 'fall' });
      if (o.sign !== '') back += parkSign(310, 206, o.sign || 'PARK', 84);
      back += groundFx(c, hz + 60, 298) + basket(388, 290, 1.2);
      if (o.kites && !c.dark && c.wx !== 'rain' && amb(c)) back += poly([[250, 40], [258, 30], [266, 40], [258, 54]], P.red, { sw: 1 }) + path('M258 54q-6 30 -30 60', 'none', { sw: 0.6, op: 0.6 }) + poly([[110, 60], [116, 52], [122, 60], [116, 70]], P.yellow, { sw: 1 });
      // a picnic blanket where a cast member can sit
      if (!winter(c) && c.wx !== 'rain') back += poly([[118, 262], [196, 262], [204, 278], [110, 278]], o.blanket || P.red, { sw: 1.2 }) + c.clip(poly([[118, 262], [196, 262], [204, 278], [110, 278]], '#fff', { sw: 0 }), shade(100, 258, 110, 22, 'checker', 0.8));
      front += precip(c);
      return {
        back, front,
        slots: STD({ 'back-left': { x: 110, y: 222, s: 1.3 }, 'back-center': { x: 220, y: 218, s: 1.25 }, 'back-right': { x: 300, y: 226, s: 1.35 }, blanket: { x: 156, y: 272, s: 1.75 }, 'under-tree': { x: 330, y: 250, s: 1.55 }, path: { x: 240, y: hz + 94, s: 1.1 } }),
        crowd: [{ x: 40, y: hz + 40, s: 0.7 }, { x: 260, y: hz + 38, s: 0.7 }, { x: 180, y: hz + 46, s: 0.8 }, { x: 330, y: hz + 50, s: 0.85 }, { x: 70, y: hz + 66, s: 1 }, { x: 250, y: 236, s: 1.25 }, { x: 30, y: 250, s: 1.45 }, { x: 375, y: 262, s: 1.6 }, { x: 60, y: 288, s: 1.9 }],
      };
    },
  },

  // ---------------------------------------------------------------------------
  // A paved walk with a row of benches facing us, lampposts, a lawn behind, and a backdrop.
  // opts: sign, backdrop (elms arch column bridge buildings), benchColor, paving (hex gravel brick), lamps (bool)
  'park-bench-walk': {
    label: 'Park walk with benches and lampposts',
    draw(c) {
      const o = c.opts, r = c.r, hz = 150, bd = o.backdrop || 'buildings', bc = o.benchColor || PARKGREEN;
      let back = sky(c, 0, 0, 400, hz + 4, { skyline: false }), front = '';
      if (bd === 'buildings' || bd === 'arch') back += blockRow(c, hz + 4, 80, { min: 40, max: 70 });
      else back += skyline(c, hz, 40);
      if (bd === 'arch') {
        // a white marble triumphal arch at the head of the walk, a fountain in front
        const ax = 200, aw = 96, top = 34;
        back += rect(ax - aw / 2, top, aw, hz + 6 - top, mix(P.white, P.concrete, 0.4), { sw: 1.5 }) + rect(ax - aw / 2 - 4, top - 6, aw + 8, 12, mix(P.white, P.concrete, 0.3), { sw: 1.3 });
        back += path(`M${ax - 24} ${hz + 6}L${ax - 24} ${top + 58}Q${ax} ${top + 30} ${ax + 24} ${top + 58}L${ax + 24} ${hz + 6}Z`, c.T.sky[1], { sw: 1.3 }) + shade(ax - aw / 2, top + 10, aw, 8, 'vlines', 0.5);
        back += rect(ax - 30, top + 16, 60, 10, mix(P.white, P.concrete, 0.2), { sw: 0.8 }) + text(ax, top + 24, 'WASHINGTON', { size: 6.5, ls: 1 });
        back += treeline(c, hz + 4);
        back += ellipse(200, hz + 14, 70, 8, mix(P.concrete, P.white, 0.3), { sw: 1.2 }) + ellipse(200, hz + 12, 62, 5, c.wx === 'snow' || winter(c) ? mix(P.concrete, SNOW, 0.5) : mix(P.sea, P.sky, 0.3), { sw: 1 });
        if (!winter(c) && !c.dark) back += path('M200 156q-4 -16 -10 -2M200 156q4 -16 10 -2M200 156v-18', 'none', { sw: 1.1, stroke: P.white });
      } else if (bd === 'column') {
        // a hill with a stair and a tall Doric column on top
        back += path(`M60 ${hz + 4}Q200 ${hz - 40} 340 ${hz + 4}Z`, turf(c), { sw: 1.3 }) + treeline(c, hz + 4);
        back += rect(194, 22, 12, hz - 62, mix(P.white, P.concrete, 0.5), { sw: 1.3 }) + shade(194, 22, 12, hz - 62, 'vlines', 0.5) + rect(190, 18, 20, 6, P.concrete, { sw: 1.1 }) + path('M196 18q4 -10 8 0', mix(P.mustard, P.olive, 0.4), { sw: 1 });
        back += rect(170, hz - 40, 60, 6, P.concrete, { sw: 1.1 }) + shade(150, hz - 34, 100, 30, 'hlines', 0.4);
      } else if (bd === 'bridge') {
        back += water(c, hz - 6, hz + 4) + archBridge(c, 60, 360, hz - 12, 36) + treeline(c, hz + 4);
      } else if (bd === 'elms') back += treeline(c, hz + 4);
      else back += treeline(c, hz + 4);
      back += rect(0, hz + 4, 400, 230 - hz - 4, turf(c), { sw: 0 }) + shade(0, hz + 4, 400, 230 - hz - 4, 'dots', 0.16);
      back += tree(c, 30, 226, 0.9, { h: 140, mixed: true }) + tree(c, 396, 228, 0.95, { h: 150, mixed: true });
      back += hoops(230, -10, 410, 9) + groundFx(c, hz + 10, 228);
      // the walk
      const pv = o.paving || 'hex';
      if (pv === 'hex') back += hexes(c, 230, 300);
      else if (pv === 'brick') back += rect(0, 230, 400, 70, wet(c, mix(P.brick, P.sand, 0.4)), { sw: 0 }) + shade(0, 230, 400, 70, 'brick', 0.5) + line(0, 230, 400, 230);
      else back += rect(0, 230, 400, 70, wet(c, mix(P.sand, P.concrete, 0.5)), { sw: 0 }) + shade(0, 230, 400, 70, 'dots', 0.35) + line(0, 230, 400, 230);
      back += groundFx(c, 250, 298);
      if (o.sign) back += parkSign(bd === 'arch' ? 314 : 200, 168, o.sign, 84);
      // three benches at the back edge of the walk
      const seats = {};
      [[86, 'bench-1'], [200, 'bench-2'], [314, 'bench-3']].forEach(([bx, id]) => {
        back += bench(bx, 238, 92, 1.3, bc);
        seats[id] = { x: bx - 16, y: 238, s: 1.3, seat: true };
        seats[id + 'b'] = { x: bx + 18, y: 238, s: 1.3, seat: true };
        if (c.wx === 'snow') back += rect(bx - 46, 238 - 32 * 1.3 - 4, 92, 3, '#fff', { sw: 0.6, rx: 1.5 });
      });
      back += basket(146, 240, 1.0) + basket(258, 240, 1.0);
      if (o.lamps !== false) back += lamp(c, 143, 232, 150) + lamp(c, 257, 232, 150);
      if (bd === 'elms') {
        // the elm allée: tall trunks either side and a canopy closing overhead (in front)
        for (const x of [14, 386]) back += capsule([[x, 300], [x + (x < 200 ? 8 : -8), 60]], 12, mix(P.woodDark, P.gray, 0.35));
        if (!winter(c)) {
          for (let i = 0; i < 16; i++) { const x = r.range(-20, 420), y = r.range(-10, 46 - Math.abs(x - 200) * -0.05); front += circle(x, y, r.range(18, 30), leafCol(c, r), { sw: 1.3 }); }
          front += shade(0, 0, 400, 50, 'dots', 0.25);
        } else for (let i = 0; i < 10; i++) { const x = r.range(0, 400); front += line(x, 0, x + r.range(-30, 30), r.range(20, 50), { sw: 1.2 }); }
      }
      if (amb(c) && c.wx !== 'rain') back += pigeons(c, r.int(2, 5), 60, 340, 282, 298, 1.2);
      front += precip(c);
      return {
        back, front,
        slots: { ...STD({ 'back-left': { x: 136, y: 246, s: 1.4 }, 'back-center': { x: 236, y: 248, s: 1.4 }, 'back-right': { x: 360, y: 250, s: 1.45 } }), ...seats },
        crowd: [{ x: 120, y: hz + 40, s: 0.6 }, { x: 290, y: hz + 44, s: 0.65 }, { x: 30, y: 244, s: 1.35 }, { x: 370, y: 246, s: 1.35 }, { x: 352, y: 238, s: 1.3, seat: true }, { x: 50, y: 238, s: 1.3, seat: true }, { x: 160, y: 258, s: 1.6 }, { x: 255, y: 262, s: 1.65 }, { x: 20, y: 290, s: 1.95 }],
      };
    },
  },
  // ---------------------------------------------------------------------------
  // A city playground: rubber surface, play structure with slide, swings, spray shower, benches by the fence.
  // opts: sign, backdrop (rowhouses towers trees), surface (rubber sand), surfaceColor, palette (primary pastel green), spray (bool)
  playground: {
    label: 'Playground with swings, slide and sprinkler',
    draw(c) {
      const o = c.opts, r = c.r, hz = 140, bd = o.backdrop || 'rowhouses', sn = season(c);
      const PAL = { primary: [P.red, P.yellow, P.blue], pastel: [P.rose, P.sea, P.cream], green: [PARKGREEN, P.mustard, P.orange] }[o.palette || 'primary'] || [P.red, P.yellow, P.blue];
      let back = sky(c, 0, 0, 400, hz + 4, { skyline: false }), front = '';
      if (bd === 'towers') {
        back += skyline(c, hz - 30, 30);
        for (const [x, w, h] of [[-10, 90, 120], [120, 70, 96], [300, 110, 128]]) {
          const col = mix(P.brick, c.T.sky[1], 0.15);
          back += rect(x, hz + 4 - h, w, h, col, { sw: 1.3 }) + shade(x, hz + 4 - h, w, h, 'brick', 0.25);
          for (let wy = hz + 10 - h; wy < hz - 4; wy += 11) for (let wx = x + 5; wx < x + w - 8; wx += 10) { const on = c.dark && r.chance(0.5); back += rect(wx, wy, 5, 6, on ? P.glow : '#3d4656', { sw: 0.6 }); if (on) c.hole(rect(wx, wy, 5, 6, '#000', { sw: 0 })); }
        }
      } else if (bd === 'rowhouses') back += blockRow(c, hz + 4, 70, { min: 44, max: 60 });
      else back += skyline(c, hz - 8, 30);
      back += treeline(c, hz + 4);
      back += rect(0, hz + 4, 400, 52, turf(c), { sw: 0 });
      // the surface
      const surf = o.surface || 'rubber', sc = o.surfaceColor || mix(P.rust, P.brick, 0.4);
      back += rect(0, 196, 400, 104, wet(c, surf === 'sand' ? P.sand : sc), { sw: 0 }) + shade(0, 196, 400, 104, surf === 'sand' ? 'dots' : 'smalltile', surf === 'sand' ? 0.35 : 0.2) + line(0, 196, 400, 196);
      if (surf !== 'sand') back += circle(200, 258, 30, wet(c, mix(sc, P.yellow, 0.5)), { sw: 1, op: 0.7 }) + circle(200, 258, 18, wet(c, mix(sc, P.blue, 0.5)), { sw: 1, op: 0.7 });
      // tall iron fence round the playground, a sign, benches along it
      back += pickets(0, 400, 160, 196, INK);
      back += lamp(c, 216, 198, 130) + bench(140, 204, 74, 1.15, PARKGREEN) + bench(262, 204, 74, 1.15, PARKGREEN);
      // the spray shower: a pole with a mushroom cap and ground jets
      const spray = o.spray !== false && !winter(c) && !c.dark && c.wx !== 'rain';
      back += rect(196, 168, 8, 50, PAL[2], { sw: 1.3, rx: 2 }) + ellipse(200, 168, 20, 7, PAL[0], { sw: 1.3 }) + circle(200, 218, 6, P.steel, { sw: 1 });
      if (spray) {
        for (let k = -3; k <= 3; k++) back += path(`M${200 + k * 3} 166q${k * 10} -18 ${k * 18} 18`, 'none', { sw: 1.2, stroke: '#e8f4f6', op: 0.9 });
        back += ellipse(200, 228, 40, 6, mix(sc, P.sky, 0.5), { sw: 0.8, op: 0.8 });
        for (const k of [-1, 1]) back += path(`M${200 + k * 30} 236q${k * 4} -24 ${k * 12} -2`, 'none', { sw: 1.2, stroke: '#e8f4f6', op: 0.9 });
      }
      // play structure at the left: posts, a deck, a roof, a curving slide coming forward
      const sx = 22, deck = 176;
      for (const x of [sx, sx + 46, sx + 92]) back += rect(x - 3, deck - 54, 6, 260 - deck + 54, PAL[2], { sw: 1.2 });
      back += poly([[sx - 10, deck - 54], [sx + 46, deck - 82], [sx + 102, deck - 54]], PAL[0], { sw: 1.4 }) + rect(sx - 6, deck, 104, 8, PAL[1], { sw: 1.3 }) + shade(sx - 6, deck, 104, 8, 'vlines', 0.4);
      back += rect(sx - 4, deck - 26, 100, 4, PAL[2], { sw: 1 }) + pickets(sx, sx + 90, deck - 24, deck, mix(PAL[2], INK, 0.2));
      back += path(`M${sx + 92} ${deck + 2}C${sx + 130} ${deck + 10} ${sx + 110} ${deck + 70} ${sx + 128} ${262}L${sx + 146} ${262}C${sx + 128} ${deck + 66} ${sx + 150} ${deck + 6} ${sx + 96} ${deck - 10}Z`, PAL[1], { sw: 1.4 }) + path(`M${sx + 96} ${deck - 4}C${sx + 136} ${deck + 8} ${sx + 118} ${deck + 66} ${sx + 137} ${262}`, 'none', { sw: 0.9, op: 0.5 });
      back += board(sx + 46, deck - 21, 96, 15, o.sign || 'PLAYGROUND', PARKGREEN, P.white, { max: 8 });
      for (let i = 0; i < 5; i++) back += line(sx + 6, deck + 14 + i * 14, sx + 38, deck + 14 + i * 14, { sw: 2, stroke: PAL[0] });
      back += line(sx + 6, deck + 8, sx + 6, 262, { sw: 2 }) + line(sx + 38, deck + 8, sx + 38, 262, { sw: 2 });
      if (c.wx === 'snow') back += rect(sx - 6, deck - 3, 104, 4, '#fff', { sw: 0.5, rx: 2 }) + path(`M${sx - 10} ${deck - 54}L${sx + 46} ${deck - 82}L${sx + 102} ${deck - 54}L${sx + 46} ${deck - 76}Z`, '#fff', { sw: 0.6 });
      // swing set at the right: A-frame, two belt swings and a bucket swing
      const top = 112, sw0 = 292, sw1 = 398, seatY = 222;
      for (const x of [sw0, sw1]) back += capsule([[x - 16, 262], [x, top], [x + 16, 262]], 4, PAL[2]);
      back += capsule([[sw0 - 2, top], [sw1 + 2, top]], 5, PAL[0]);
      const swings = {};
      [[318, 'swing-1', 0], [352, 'swing-2', 0], [384, 'swing-3', 1]].forEach(([x, id, bucket]) => {
        const sy = bucket ? seatY - 10 : seatY;
        back += line(x - 9, top + 2, x - 9, sy, { sw: 1.1 }) + line(x + 9, top + 2, x + 9, sy, { sw: 1.1 });
        if (bucket) back += path(`M${x - 11} ${sy}h22l-2 14h-18Z`, PAL[1], { sw: 1.2 }) + line(x - 6, sy + 5, x + 6, sy + 5, { sw: 1 });
        else { back += path(`M${x - 11} ${sy}q11 6 22 0v3q-11 6 -22 0Z`, INK, { sw: 0.8 }); swings[id] = { x, y: sy + 32 * 1.35, s: 1.35, seat: true }; }
        if (c.wx === 'snow') back += rect(x - 10, sy - 2, 20, 2.5, '#fff', { sw: 0 });
      });
      back += groundFx(c, 230, 298);
      if (amb(c) && !c.dark && c.wx !== 'rain') back += pigeons(c, r.int(1, 3), 160, 380, 284, 298, 1.1);
      front += precip(c);
      return {
        back, front,
        slots: { ...STD({ left: { x: 96, y: 278, s: 1.8 }, 'back-left': { x: 104, y: 232, s: 1.4 }, 'back-center': { x: 232, y: 236, s: 1.4 }, 'back-right': { x: 270, y: 232, s: 1.4 } }),
          'bench-1': { x: 126, y: 204, s: 1.15, seat: true }, 'bench-2': { x: 154, y: 204, s: 1.15, seat: true }, 'bench-3': { x: 262, y: 204, s: 1.15, seat: true },
          'slide-bottom': { x: 172, y: 268, s: 1.6 }, 'on-deck': { x: 66, y: deck, s: 1.1 }, spray: { x: 214, y: 232, s: 1.4 }, ...swings },
        crowd: [{ x: 40, y: 192, s: 0.9 }, { x: 380, y: 190, s: 0.9 }, { x: 248, y: 204, s: 1.15, seat: true }, { x: 182, y: 214, s: 1.2 }, { x: 236, y: 244, s: 1.45 }, { x: 60, y: 250, s: 1.5 }, { x: 160, y: 262, s: 1.6 }, { x: 260, y: 266, s: 1.7 }, { x: 380, y: 292, s: 1.95 }],
      };
    },
  },

  // ---------------------------------------------------------------------------
  // Basketball or handball court behind chain-link.
  // opts: game (basketball handball), sign, backdrop (buildings towers trees el), surface (hex colour), mural (text or ''), bleachers (bool), lines (hex)
  'park-court': {
    label: 'Basketball / handball court behind chain-link',
    draw(c) {
      const o = c.opts, r = c.r, hz = 132, game = o.game || 'basketball', bd = o.backdrop || 'buildings';
      let back = sky(c, 0, 0, 400, hz + 4, { skyline: false }), front = '';
      if (bd === 'buildings') back += blockRow(c, hz + 4, 76, { min: 50, max: 80 });
      else if (bd === 'towers') back += skyline(c, hz + 4, 60, { tall: true, min: 18, max: 30, win: 3 });
      else if (bd === 'el') {
        back += blockRow(c, hz + 4, 60, { min: 40, max: 70 });
        // an elevated subway structure crossing behind
        back += rect(0, 72, 400, 14, mix(P.green, P.slate, 0.5), { sw: 1.4 }) + shade(0, 72, 400, 14, 'cross', 0.6);
        for (let x = 20; x < 400; x += 70) back += rect(x, 86, 8, hz - 82, mix(P.green, P.slate, 0.5), { sw: 1.2 });
        if (!c.dark || true) back += rect(120, 54, 180, 18, P.steel, { sw: 1.2 }) + Array.from({ length: 9 }, (_, i) => rect(126 + i * 19, 58, 12, 8, c.dark ? P.glow : '#3d4656', { sw: 0.6 })).join('');
        if (c.dark) c.hole(rect(120, 54, 180, 18, '#000', { sw: 0 }));
      } else back += skyline(c, hz - 6, 30) + treeline(c, hz + 4);
      back += rect(0, hz + 4, 400, 200 - hz - 4, mix(turf(c), P.dark, 0.2), { sw: 0 });
      // the wall behind the fence carries a mural
      const mural = o.mural ?? '';
      if (mural && game === 'basketball') {
        back += rect(10, 130, 150, 70, mix(P.cream, P.sand, 0.3), { sw: 1.3 }) + path('M10 200Q40 150 80 170T160 150L160 200Z', P.orange, { sw: 1 }) + circle(124, 154, 14, P.yellow, { sw: 1 }) + path('M10 170Q60 140 100 160', 'none', { sw: 3, stroke: P.blue });
        back += text(85, 148, mural, { size: fit(mural, 140, 14), fill: P.plum, weight: 700 });
      }
      const surf = o.surface || mix(P.green, P.slate, 0.55), lc = o.lines || P.white;
      back += rect(0, 200, 400, 100, wet(c, surf), { sw: 0 }) + line(0, 200, 400, 200) + shade(0, 200, 400, 100, 'dots', 0.2);
      if (game === 'handball') {
        // the big wall with service line, the side lines
        const wc = o.wall || mix(P.blue, P.slate, 0.4);
        back += chainlink(c, 0, 400, 60, 200, 80);
        back += rect(90, 70, 220, 160, wc, { sw: 1.5 }) + rect(90, 70, 220, 8, mix(wc, INK, 0.2), { sw: 1.2 }) + rect(90, 226, 220, 6, mix(wc, INK, 0.2), { sw: 1 });
        back += line(90, 196, 310, 196, { sw: 2, stroke: lc }) + text(270, 104, r.pick(['COURT 3', 'NO BIKES', 'R.I.P. TONE']), { size: 9, fill: lc, op: 0.7 });
        for (let i = 0; i < 6; i++) back += circle(r.range(110, 290), r.range(90, 190), 2.4, mix(wc, INK, 0.35), { sw: 0, op: 0.5 });
        back += line(90, 232, 40, 300, { sw: 2, stroke: lc, op: 0.85 }) + line(310, 232, 360, 300, { sw: 2, stroke: lc, op: 0.85 }) + line(66, 268, 334, 268, { sw: 2, stroke: lc, op: 0.85 });
        if (o.sign) back += board(200, 82, 110, 13, o.sign, P.white, P.navy, { max: 8 });
      } else {
        back += chainlink(c, 0, 400, 60, 200, 80);
        const hx = 304;
        back += line(0, 262, 400, 262, { sw: 2, stroke: lc, op: 0.85 }) + path('M236 262Q304 214 372 262', 'none', { sw: 2, stroke: lc, op: 0.85 }) + rect(276, 210, 56, 52, mix(surf, P.rust, 0.4), { sw: 1.5, stroke: lc, op: 0.9 });
        back += capsule([[hx + 46, 230], [hx + 46, 90], [hx + 22, 90]], 5, P.slate);
        back += rect(hx - 26, 62, 50, 36, o.backboard || P.white, { sw: 1.4 }) + rect(hx - 10, 76, 20, 15, 'none', { sw: 1.3, stroke: P.red }) + ellipse(hx - 1, 98, 11, 3, 'none', { sw: 2, stroke: P.orange });
        if (!winter(c)) for (let i = 0; i < 4; i++) back += line(hx - 10 + i * 6, 99, hx - 7 + i * 4, 112, { sw: 0.9, stroke: P.steel });
        if (o.sign) back += board(110, 70, 120, 14, o.sign, P.white, P.navy, { max: 9 });
      }
      // aluminium bleachers along the left fence
      const seats = {};
      if (o.bleachers) {
        for (let i = 0; i < 3; i++) back += rect(4, 168 + i * 12, 112, 4, P.steel, { sw: 1 }) + rect(4, 172 + i * 12, 112, 6, mix(P.steel, P.dark, 0.3), { sw: 0.6 });
        back += line(10, 168, 10, 206, { sw: 2 }) + line(110, 168, 110, 206, { sw: 2 });
        seats['bleacher-1'] = { x: 36, y: 168 + 2 * 12 + 32 * 1.15 - 2, s: 1.15, seat: true };
        seats['bleacher-2'] = { x: 84, y: 168 + 2 * 12 + 32 * 1.15 - 2, s: 1.15, seat: true };
      } else back += plank(60, 214, 80, 1.2, P.wood) + (r.chance(0.6) ? rect(20, 204, 14, 10, P.navy, { sw: 1, rx: 2 }) : '');
      if (!o.bleachers) { seats['bench-1'] = { x: 44, y: 214, s: 1.2, seat: true }; seats['bench-2'] = { x: 76, y: 214, s: 1.2, seat: true }; }
      back += groundFx(c, 220, 298);
      if (c.wx === 'snow') back += rect(0, 196, 400, 6, '#fff', { sw: 0, rx: 3 });
      if (after(c)) { back += flood(c, 392, 200, 160, 2) + flood(c, 8, 200, 160, 2); pool(c, 200, 250, 230, 50, P.glow, 0.28); }
      // the gate post in the foreground and a water bottle
      front += capsule([[396, 300], [396, 40]], 4, P.steel) + precip(c);
      return {
        back, front,
        slots: { ...STD({ 'back-left': { x: 150, y: 236, s: 1.45 }, 'back-center': { x: 222, y: 230, s: 1.4 }, 'back-right': { x: 330, y: 238, s: 1.45 } }),
          [game === 'basketball' ? 'under-hoop' : 'at-wall']: game === 'basketball' ? { x: 300, y: 252, s: 1.55 } : { x: 200, y: 240, s: 1.5 },
          'at-fence': { x: 370, y: 214, s: 1.25 }, ...seats },
        crowd: [{ x: 40, y: 150, s: 0.8 }, { x: 360, y: 150, s: 0.8 }, { x: 130, y: 208, s: 1.2 }, { x: 260, y: 210, s: 1.2 }, { x: 350, y: 222, s: 1.3 }, { x: 30, y: 236, s: 1.4 }, { x: 250, y: 252, s: 1.55 }, { x: 160, y: 262, s: 1.65 }, { x: 20, y: 290, s: 1.95 }],
      };
    },
  },

  // ---------------------------------------------------------------------------
  // The beach looking out to sea; optionally from the boardwalk behind a railing.
  // opts: sign, boardwalk (wood concrete none), landmark (tower apartments pavilion bridge jetty none), umbrellas (0–6), lifeguard (bool), sand (hex), sea (hex)
  'beach-boardwalk': {
    label: 'Beach and boardwalk',
    draw(c) {
      const o = c.opts, r = c.r, hz = 124, shore = 176, bw = o.boardwalk || 'none', lm = o.landmark || 'none', cold = winter(c);
      const onBoard = bw !== 'none';
      let back = sky(c, 0, 0, 400, hz + 2, { skyline: false }), front = '';
      // landmarks along the far shore
      if (lm === 'bridge') back += bridge(c, 150, 470, hz - 2, 50);
      if (lm === 'apartments') for (const [x, w, h] of [[300, 34, 70], [336, 40, 90], [378, 30, 60]]) {
        const col = mix(P.sand, c.T.sky[1], 0.3);
        back += rect(x, hz - h, w, h + 2, col, { sw: 1.2 }) + shade(x, hz - h, w, h, 'hlines', 0.5);
        for (let wy = hz - h + 6; wy < hz - 4; wy += 9) for (let wx = x + 4; wx < x + w - 5; wx += 8) if (c.dark && r.chance(0.5)) { back += rect(wx, wy, 4, 4, P.glow, { sw: 0 }); c.hole(rect(wx, wy, 4, 4, '#000', { sw: 0 })); }
      }
      // the sea
      back += water(c, hz, shore, o.sea || (cold ? mix(P.slate, P.sea, 0.4) : null));
      back += path(`M-10 ${shore - 4}Q60 ${shore - 10} 130 ${shore - 4}T270 ${shore - 4}T410 ${shore - 4}L410 ${shore + 2}L-10 ${shore + 2}Z`, '#f4f8f6', { sw: 1 });
      if (lm === 'tower') {
        // a tall open-lattice tower with a crown of arms on the shore at the left
        const tx = 54;
        back += poly([[tx - 18, shore + 6], [tx - 6, 30], [tx + 6, 30], [tx + 18, shore + 6]], 'none', { sw: 1.6, stroke: P.red }) + c.clip(poly([[tx - 18, shore + 6], [tx - 6, 30], [tx + 6, 30], [tx + 18, shore + 6]], '#fff', { sw: 0 }), shade(tx - 20, 30, 40, shore - 24, 'cross', 0.9));
        for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; back += line(tx, 30, tx + Math.cos(a) * 30, 30 + Math.sin(a) * 9, { sw: 1.2, stroke: P.red }); }
        back += ellipse(tx, 30, 30, 9, 'none', { sw: 1.2, stroke: P.red }) + rect(tx - 5, 18, 10, 12, P.red, { sw: 1 });
        if (c.dark) for (let i = 0; i < 6; i++) { const y = 40 + i * 22; back += circle(tx, y, 1.8, P.glow, { sw: 0 }); c.hole(circle(tx, y, 2, '#000', { sw: 0 })); }
      }
      if (lm === 'pavilion') {
        // a long colonnaded bathhouse pavilion curving away at the right
        back += rect(250, hz - 18, 170, 34, mix(P.cream, P.sand, 0.4), { sw: 1.3 }) + rect(246, hz - 24, 180, 7, mix(P.sand, P.brick, 0.3), { sw: 1.2 });
        for (let x = 256; x < 420; x += 12) back += rect(x, hz - 14, 5, 28, mix(P.white, P.cream, 0.4), { sw: 0.8 });
      }
      if (lm === 'jetty') { back += path(`M170 ${shore + 2}L236 ${hz + 20}L250 ${hz + 18}L262 ${hz + 20}L320 ${shore + 2}Z`, mix(P.gray, P.slate, 0.3), { sw: 1.2 }); for (let i = 0; i < 14; i++) { const t = r(), y = shore - t * (shore - hz - 20), x = 245 + r.range(-1, 1) * (1 - t) * 60; back += ellipse(x, y, (1 - t) * 8 + 2, (1 - t) * 3 + 1, P.gray, { sw: 0.7 }); } }
      // sand
      const sand = o.sand || mix(P.sand, P.cream, 0.3);
      back += rect(0, shore, 400, 300 - shore, cold && c.wx === 'snow' ? mix(SNOW, sand, 0.25) : c.wx === 'rain' ? mix(sand, P.wood, 0.25) : sand, { sw: 0 }) + rect(0, shore, 400, 6, mix(sand, P.wood, 0.3), { sw: 0 }) + shade(0, shore + 6, 400, 300 - shore, 'dots', 0.28);
      for (let i = 0; i < 10; i++) { const x = r.range(0, 400), y = r.range(shore + 12, 290); back += path(`M${x} ${y}q4 -2 8 0`, 'none', { sw: 0.7, op: 0.4 }); }
      back += groundFx(c, shore + 20, 296);
      // far bathers in the surf and on the sand
      if (amb(c) && !cold && !c.dark && c.wx !== 'rain') {
        for (let i = 0; i < 5; i++) { const x = r.range(20, 380); back += circle(x, r.range(hz + 24, shore - 8), 1.8, '#8a5a3a', { sw: 0.6 }) + line(x - 3, shore - 6, x + 3, shore - 6, { sw: 0.6, stroke: P.white }); }
        for (let i = 0; i < 6; i++) back += lounger(r.range(20, 380), r.range(shore + 12, shore + 28), 0.75, r.pick([P.red, P.blue, P.yellow, P.white, P.teal]), r);
      }
      // lifeguard chair (white wooden tower with a ladder)
      const lg = o.lifeguard !== false, lgX = 334, lgY = onBoard ? 206 : 230, lgS = onBoard ? 0.75 : 1.05, lgSeat = lgY - 74 * lgS;
      if (lg) {
        back += line(lgX - 18 * lgS, lgY, lgX - 10 * lgS, lgSeat, { sw: 2.4 }) + line(lgX + 18 * lgS, lgY, lgX + 10 * lgS, lgSeat, { sw: 2.4 });
        for (let k = 1; k < 5; k++) back += line(lgX - 18 * lgS + k * 2 * lgS, lgY - k * 15 * lgS, lgX + 18 * lgS - k * 2 * lgS, lgY - k * 15 * lgS, { sw: 1.4 });
        back += rect(lgX - 14 * lgS, lgSeat - 3, 28 * lgS, 5, P.white, { sw: 1.2 }) + rect(lgX - 14 * lgS, lgSeat - 26 * lgS, 4 * lgS, 24 * lgS, P.white, { sw: 1 }) + rect(lgX + 10 * lgS, lgSeat - 26 * lgS, 4 * lgS, 24 * lgS, P.white, { sw: 1 });
        if (!cold) back += line(lgX + 18 * lgS, lgSeat - 4, lgX + 18 * lgS, lgSeat - 60 * lgS, { sw: 1 }) + poly([[lgX + 18 * lgS, lgSeat - 60 * lgS], [lgX + 34 * lgS, lgSeat - 54 * lgS], [lgX + 18 * lgS, lgSeat - 48 * lgS]], P.red, { sw: 0.8 });
      }
      // umbrellas, a towel
      const nU = cold || c.wx === 'rain' ? 0 : o.umbrellas ?? 3, cols = [[P.red, P.white], [P.blue, P.yellow], [P.teal, P.white], [P.orange, P.cream], [P.plum, P.pink], [P.yellow, P.red]];
      const spots = onBoard ? [[90, 214, 0.7], [250, 222, 0.75], [170, 200, 0.6], [30, 230, 0.8], [380, 216, 0.7], [300, 196, 0.6]] : [[300, 252, 1.35], [70, 226, 1.0], [170, 206, 0.8], [250, 196, 0.7], [390, 216, 0.9], [20, 260, 1.3]];
      for (let i = 0; i < Math.min(6, nU); i++) { const [x, y, s] = spots[i], [a, b] = cols[(i + (o.palette || 0)) % cols.length]; back += ellipse(x + 10 * s, y + 2, 30 * s, 5 * s, mix(sand, P.wood, 0.35), { sw: 0, op: 0.6 }) + umbrella(x, y, s, a, b, r.range(-6, 6)); }
      const towel = (x, y, s, col) => poly([[x - 26 * s, y - 6 * s], [x + 30 * s, y - 6 * s], [x + 34 * s, y + 6 * s], [x - 30 * s, y + 6 * s]], col, { sw: 1.1 }) + line(x - 22 * s, y - 2 * s, x + 26 * s, y - 2 * s, { sw: 1.6 * s, stroke: P.white, op: 0.8 });
      if (!cold) back += onBoard ? towel(140, 238, 0.6, P.teal) : towel(130, 270, 1.3, o.towel || P.teal);
      if (amb(c) && !c.dark) back += gull(240, 60) + gull(262, 52, 0.8) + gull(110, 80, 0.7);
      let slots;
      if (onBoard) {
        // the boardwalk deck in the foreground and its railing
        const deckC = bw === 'concrete' ? mix(P.concrete, P.white, 0.2) : mix(P.wood, P.sand, 0.25), dy = 246;
        back += rect(0, dy, 400, 300 - dy, wet(c, deckC), { sw: 0 }) + line(0, dy, 400, dy, { sw: 1.4 });
        if (bw === 'wood') { for (let y = dy + 6; y < 300; y += 7) back += line(0, y, 400, y, { sw: 0.6, op: 0.4 }); for (let i = 0; i < 18; i++) back += line(r.range(0, 400), dy + r.int(0, 7) * 7 + 6, 0, 0, { sw: 0 }); back += shade(0, dy, 400, 54, 'vlines', 0.15); }
        else for (let x = -20; x < 420; x += 50) back += line(x, dy, x - 30, 300, { sw: 0.7, op: 0.4 });
        const rc = bw === 'concrete' ? P.steel : mix(P.wood, P.dark, 0.3);
        for (let x = 6; x < 400; x += 44) back += capsule([[x, dy + 2], [x, dy - 34]], 3, rc);
        back += capsule([[-5, dy - 34], [405, dy - 34]], 4, rc) + line(-5, dy - 16, 405, dy - 16, { sw: 1.6, stroke: rc });
        if (c.wx === 'snow') back += rect(0, dy - 38, 400, 3, '#fff', { sw: 0 }) + groundFx(c, dy + 10, 298);
        back += lamp(c, 22, dy + 2, 180, P.navy) + lamp(c, 378, dy + 2, 180, P.navy);
        if (o.sign) back += board(200, dy - 56, 100, 13, o.sign, P.navy, P.white, { max: 8 });
        slots = { ...STD({ 'back-left': { x: 104, y: 256, s: 1.55 }, 'back-center': { x: 200, y: 254, s: 1.5 }, 'back-right': { x: 300, y: 256, s: 1.55 } }),
          'at-rail': { x: 236, y: 262, s: 1.65, face: 2 }, 'on-towel': { x: 146, y: 240, s: 0.62 }, 'water-edge': { x: 180, y: 182, s: 0.55 }, 'under-umbrella': { x: 262, y: 222, s: 0.75 } };
        if (lg) slots.lifeguard = { x: lgX, y: lgSeat + 32 * 0.7, s: 0.7, seat: true };
      } else {
        if (o.sign) back += capsule([[36, 236], [36, 196]], 2.4, P.dark) + board(36, 178, 64, 18, o.sign, P.white, P.red, { max: 8 });
        slots = { ...STD({ 'back-left': { x: 96, y: 222, s: 1.2 }, 'back-center': { x: 200, y: 214, s: 1.1 }, 'back-right': { x: 270, y: 222, s: 1.2 } }),
          'on-towel': { x: 128, y: 274, s: 1.75 }, 'water-edge': { x: 180, y: 184, s: 0.75 }, 'in-surf': { x: 240, y: 172, s: 0.75, cut: 166 }, 'under-umbrella': { x: 292, y: 262, s: 1.6 } };
        if (lg) slots.lifeguard = { x: lgX, y: lgSeat + 32 * 1.0, s: 1.0, seat: true };
      }
      front += precip(c);
      return {
        back, front, slots,
        crowd: onBoard
          ? [{ x: 60, y: 200, s: 0.55 }, { x: 300, y: 204, s: 0.6 }, { x: 150, y: 224, s: 0.7 }, { x: 40, y: 254, s: 1.5 }, { x: 360, y: 255, s: 1.5 }, { x: 160, y: 258, s: 1.55 }, { x: 260, y: 262, s: 1.6 }, { x: 70, y: 286, s: 1.9 }, { x: 380, y: 292, s: 1.95 }]
          : [{ x: 60, y: 182, s: 0.65 }, { x: 330, y: 184, s: 0.65 }, { x: 140, y: 196, s: 0.8 }, { x: 260, y: 200, s: 0.85 }, { x: 30, y: 216, s: 1.05 }, { x: 370, y: 236, s: 1.25 }, { x: 170, y: 240, s: 1.35 }, { x: 40, y: 270, s: 1.7 }, { x: 380, y: 292, s: 1.95 }],
      };
    },
  },

  // ---------------------------------------------------------------------------
  // A midway: a row of game booths under string lights, a generic Ferris wheel and coaster beyond.
  // opts: booths ([3 names]), booth (striped tent), wheel (bool), coaster (bool), carousel (bool), ground (asphalt grass), palette (red blue green), skyline (bool), tents (bool)
  'amusement-midway': {
    label: 'Amusement midway with game booths',
    draw(c) {
      const o = c.opts, r = c.r, hz = 150;
      const PAL = { red: [P.red, P.white], blue: [P.blue, P.cream], green: [P.green, P.cream], yellow: [P.mustard, P.white] }[o.palette || 'red'] || [P.red, P.white];
      let back = sky(c, 0, 0, 400, hz, { skyline: false }), front = '';
      if (o.skyline) back += skyline(c, hz - 4, 60, { tall: true });
      back += treeline(c, hz);
      // the Ferris wheel
      if (o.wheel !== false) {
        const wx = 300, wy = 78, R = 64, col = o.wheelColor || P.white;
        back += line(wx - 34, hz, wx, wy, { sw: 3 }) + line(wx + 34, hz, wx, wy, { sw: 3 });
        back += circle(wx, wy, R, 'none', { sw: 3, stroke: INK }) + circle(wx, wy, R, 'none', { sw: 1.6, stroke: col }) + circle(wx, wy, R * 0.8, 'none', { sw: 1 });
        for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; back += line(wx, wy, wx + Math.cos(a) * R, wy + Math.sin(a) * R, { sw: 0.8 }); }
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * Math.PI * 2, cx = wx + Math.cos(a) * R, cy = wy + Math.sin(a) * R;
          back += line(cx, cy, cx, cy + 4, { sw: 0.8 }) + rect(cx - 5, cy + 4, 10, 8, [P.red, P.yellow, P.blue, P.green][i % 4], { sw: 1, rx: 2 });
        }
        back += circle(wx, wy, 6, P.red, { sw: 1.2 });
        if (after(c)) for (let i = 0; i < 32; i++) { const a = (i / 32) * Math.PI * 2, x = wx + Math.cos(a) * R, y = wy + Math.sin(a) * R; back += circle(x, y, 1.6, P.glow, { sw: 0 }); c.hole(circle(x, y, 2, '#000', { sw: 0 })); c.glow(circle(x, y, 4, P.glow, { sw: 0, op: 0.5 })); }
      }
      // the coaster: lattice hills of white timber
      if (o.coaster !== false) {
        const pts = [[-10, 120], [30, 40], [70, 118], [110, 76], [150, 124], [190, 100], [230, 140]];
        let d = `M${pts[0][0]} ${pts[0][1]}`;
        for (let i = 1; i < pts.length; i++) { const [x0, y0] = pts[i - 1], [x1, y1] = pts[i]; d += `C${x0 + 20} ${y0} ${x1 - 20} ${y1} ${x1} ${y1}`; }
        back += c.clip(path(d + `L230 ${hz}L-10 ${hz}Z`, '#fff', { sw: 0 }), shade(-10, 30, 240, hz - 30, 'cross', 0.9) + Array.from({ length: 24 }, (_, i) => line(-10 + i * 10, 30, -10 + i * 10, hz, { sw: 0.8 })).join(''));
        back += path(d, 'none', { sw: 3.4, stroke: INK }) + path(d, 'none', { sw: 1.8, stroke: o.coasterColor || P.white });
        if (!c.dark) back += rect(18, 34, 22, 8, P.red, { sw: 1, rx: 2, tf: 'rotate(-40 29 38)' });
      }
      if (o.carousel) {
        // a small carousel with a striped tent roof at the left
        const cx = 70, top = 96;
        back += poly([[cx - 64, top + 26], [cx, top - 4], [cx + 64, top + 26]], PAL[0], { sw: 1.4 }) + rect(cx - 64, top + 26, 128, 8, PAL[1], { sw: 1.2 });
        for (let i = -3; i <= 3; i++) back += line(cx, top - 4, cx + i * 20, top + 26, { sw: 0.8 }) + line(cx + i * 18, top + 34, cx + i * 18, hz, { sw: 1.4, stroke: P.mustard });
        for (let i = -2; i <= 2; i++) back += ellipse(cx + i * 22, hz - 12 + (i % 2) * 4, 8, 4, [P.white, P.mustard, P.rose][(i + 3) % 3], { sw: 1 }) + circle(cx + i * 22 + 7, hz - 16 + (i % 2) * 4, 3, P.white, { sw: 0.8 });
        back += circle(cx, top - 6, 3, P.mustard, { sw: 1 });
      }
      if (o.tents) for (const [x, w] of [[10, 60], [340, 70]]) back += poly([[x, hz], [x, hz - 22], [x + w / 2, hz - 40], [x + w, hz - 22], [x + w, hz]], P.white, { sw: 1.3 }) + line(x + w / 2, hz - 40, x + w / 2, hz - 48, { sw: 1 }) + poly([[x + w / 2, hz - 48], [x + w / 2 + 8, hz - 45], [x + w / 2, hz - 42]], P.red, { sw: 0.6 });
      // ground
      const gr = o.ground || 'asphalt';
      back += rect(0, hz, 400, 300 - hz, gr === 'grass' ? turf(c) : wet(c, ASPHALT), { sw: 0 }) + shade(0, hz, 400, 300 - hz, 'dots', 0.2);
      if (gr === 'grass') back += path(`M120 300L180 ${hz + 60}L220 ${hz + 60}L280 300Z`, wet(c, mix(P.sand, P.wood, 0.3)), { sw: 0 });
      // the booths
      const names = o.booths || ['RING TOSS', 'WATER RACE', 'BALLOON DARTS'];
      const booth = (x0, w, name, i) => {
        const [a, b] = i % 2 ? [PAL[1], PAL[0]] : PAL;
        let s = rect(x0, 162, w, 66, mix(P.wood, P.dark, 0.2), { sw: 1.4 }) + rect(x0 + 4, 168, w - 8, 38, mix(P.cream, P.sand, 0.3), { sw: 1 });
        // prizes: rows of plush toys hanging
        for (let row = 0; row < 2; row++) for (let k = 0; k < Math.floor((w - 12) / 11); k++) {
          const px = x0 + 10 + k * 11, py = 176 + row * 14;
          s += circle(px, py, 4.4, r.pick([P.pink, P.yellow, P.sky, P.rose, P.white, P.orange, P.sage]), { sw: 0.8 }) + circle(px - 2.4, py - 3.6, 1.6, P.white, { sw: 0.5 }) + circle(px + 2.4, py - 3.6, 1.6, P.white, { sw: 0.5 });
        }
        s += rect(x0 - 2, 206, w + 4, 22, b, { sw: 1.3 }) + shade(x0 - 2, 206, w + 4, 22, 'vlines', 0.25);
        // striped awning and name board
        s += rect(x0 - 4, 146, w + 8, 16, b, { sw: 1.3 });
        for (let k = 0; k < (w + 8) / 12; k++) s += rect(x0 - 4 + k * 12, 146, 6, 16, a, { sw: 0 });
        s += path(Array.from({ length: Math.ceil((w + 8) / 12) }, (_, k) => `M${x0 - 4 + k * 12} 162q6 6 12 0`).join(''), a, { sw: 1 }) + rect(x0 - 4, 146, w + 8, 16, 'none', { sw: 1.3 });
        if (o.booth === 'tent') {
          // a peaked canvas top instead of the boardwalk awning
          s += poly([[x0 - 6, 162], [x0 + w / 2, 112], [x0 + w + 6, 162]], P.white, { sw: 1.4 });
          for (let k = 1; k < 4; k++) s += line(x0 + w / 2, 112, x0 - 6 + (w + 12) * k / 4, 162, { sw: 0.8, op: 0.6 });
          s += line(x0 + w / 2, 112, x0 + w / 2, 102, { sw: 1 }) + poly([[x0 + w / 2, 102], [x0 + w / 2 + 9, 105], [x0 + w / 2, 108]], a === P.white || a === P.cream ? b : a, { sw: 0.6 });
          s += rect(x0 + 8, 146, w - 16, 15, P.cream, { sw: 1.2, rx: 2 }) + text(x0 + w / 2, 157, name, { size: fit(name, w - 24, 10), fill: P.red, weight: 700 });
        } else s += rect(x0 + 8, 130, w - 16, 15, P.cream, { sw: 1.2, rx: 2 }) + text(x0 + w / 2, 141, name, { size: fit(name, w - 24, 10), fill: P.red, weight: 700 });
        if (after(c)) { c.hole(rect(x0 + 4, 168, w - 8, 38, '#000', { sw: 0 })); pool(c, x0 + w / 2, 232, w * 0.6, 10, P.glow, 0.2); }
        return s;
      };
      back += booth(-6, 116, names[0], 0) + booth(142, 116, names[1], 1) + booth(290, 116, names[2], 0);
      // string lights across the top
      for (const [x0, x1] of [[-10, 200], [200, 410]]) {
        const d = `M${x0} 112Q${(x0 + x1) / 2} 136 ${x1} 112`;
        back += path(d, 'none', { sw: 0.9 });
        for (let k = 1; k < 10; k++) { const t = k / 10, x = x0 + (x1 - x0) * t, y = 112 + 24 * 2 * t * (1 - t) * 1.0; const col = [P.red, P.yellow, P.blue, P.green][k % 4]; back += circle(x, y + 2, 2.2, after(c) ? P.glow : col, { sw: 0.7 }); if (after(c)) { c.hole(circle(x, y + 2, 2.4, '#000', { sw: 0 })); c.glow(circle(x, y + 2, 6, col, { sw: 0, op: 0.5 })); } }
      }
      back += groundFx(c, 236, 298);
      if (amb(c) && !c.dark) back += rect(26, 236, 18, 26, P.white, { sw: 1 }) + text(35, 252, 'ICE', { size: 5 }) + circle(36, 232, 6, P.pink, { sw: 0.8 });
      front += precip(c);
      return {
        back, front,
        slots: { ...STD({ 'back-left': { x: 100, y: 244, s: 1.5 }, 'back-center': { x: 236, y: 242, s: 1.45 }, 'back-right': { x: 320, y: 246, s: 1.5 } }),
          'at-booth': { x: 200, y: 246, s: 1.3, cut: 206 }, 'booth-front': { x: 170, y: 256, s: 1.6 } },
        crowd: [{ x: 120, y: 236, s: 1.3 }, { x: 290, y: 236, s: 1.3 }, { x: 30, y: 240, s: 1.4 }, { x: 370, y: 242, s: 1.4 }, { x: 150, y: 252, s: 1.55 }, { x: 260, y: 254, s: 1.6 }, { x: 60, y: 270, s: 1.75 }, { x: 345, y: 274, s: 1.8 }, { x: 15, y: 292, s: 1.95 }],
      };
    },
  },

  // ---------------------------------------------------------------------------
  // A community garden in a city lot: raised beds, a casita with a porch, rain barrels, a fence and a sign.
  // opts: sign, casita (bool), casitaColor, flag (pr none), mural (text or ''), fence (chainlink iron), sunflowers (bool), backdrop (tenements rowhouses towers)
  'community-garden': {
    label: 'Community garden with raised beds and casita',
    draw(c) {
      const o = c.opts, r = c.r, hz = 150, sn = season(c), cold = winter(c);
      let back = sky(c, 0, 0, 400, hz, { skyline: false }), front = '';
      const bd = o.backdrop || 'tenements';
      if (bd === 'towers') back += skyline(c, hz, 90, { tall: true, min: 20, max: 40, win: 3 });
      else back += blockRow(c, hz + 40, bd === 'rowhouses' ? 90 : 140, { min: 60, max: 100 });
      // a firewall mural on the building behind
      if (o.mural) {
        back += rect(230, 30, 150, 110, mix(P.brick, P.sand, 0.2), { sw: 1.3 }) + path('M230 140Q270 70 320 100T380 60L380 140Z', P.teal, { sw: 1 }) + circle(330, 64, 16, P.yellow, { sw: 1 }) + path('M240 120q30 -40 60 -10', 'none', { sw: 4, stroke: P.red });
        back += text(305, 52, o.mural, { size: fit(o.mural, 140, 14), fill: P.white, weight: 700 });
      }
      // the lot: packed earth and wood-chip paths
      back += rect(0, hz + 40, 400, 110, wet(c, cold ? mix(P.wood, SNOW, 0.6) : mix(P.wood, P.sand, 0.5)), { sw: 0 }) + shade(0, hz + 40, 400, 110, 'dots', 0.4) + line(0, hz + 40, 400, hz + 40);
      // the back fence
      if ((o.fence || 'chainlink') === 'chainlink') back += chainlink(c, 0, 400, 150, hz + 42, 80);
      else back += pickets(0, 400, 150, hz + 42, INK);
      back += board(250, 158, 120, 16, o.sign || 'COMMUNITY GARDEN', P.white, PARKGREEN, { max: 9 });
      // the casita: a little wooden house on posts with a porch and a tin roof
      const seats = {};
      if (o.casita !== false) {
        const cc = o.casitaColor || P.sea, x0 = 6, x1 = 148, fl = 212;
        back += rect(x0 + 40, 128, x1 - x0 - 40, fl - 128, cc, { sw: 1.4 }) + shade(x0 + 40, 128, x1 - x0 - 40, fl - 128, 'hlines', 0.35);
        back += poly([[x0 + 30, 130], [x0 + 92, 92], [x1 + 8, 130]], P.steel, { sw: 1.4 }) + shade(x0 + 30, 92, x1 - x0, 38, 'vlines', 0.4);
        if (c.wx === 'snow') back += poly([[x0 + 34, 128], [x0 + 92, 94], [x1 + 4, 128], [x0 + 92, 100]], '#fff', { sw: 0.6 });
        back += rect(x0 + 64, 150, 22, 62, mix(cc, INK, 0.35), { sw: 1.2 }) + rect(x0 + 104, 146, 26, 22, c.dark ? P.glow : '#3d4656', { sw: 1.2 }) + line(x0 + 117, 146, x0 + 117, 168, { sw: 1 });
        if (c.dark) c.hole(rect(x0 + 104, 146, 26, 22, '#000', { sw: 0 }));
        // porch roof on two posts, porch floor, railing
        back += poly([[x0 - 4, 140], [x0 + 46, 128], [x0 + 46, 136], [x0 - 4, 146]], P.steel, { sw: 1.2 }) + line(x0, 146, x0, fl, { sw: 2.2 }) + rect(x0 - 4, fl, x1 - x0 + 8, 6, P.wood, { sw: 1.2 });
        for (let x = x0 + 4; x < x1; x += 18) back += line(x, fl + 6, x, 236, { sw: 2 });
        back += rect(x0 + 2, fl - 4, 2, 0, 'none', { sw: 0 });
        // a folding chair on the porch
        back += rect(x0 + 18, fl - 32 * 1.2, 22, 3, P.red, { sw: 1 }) + line(x0 + 18, fl, x0 + 40, fl - 32 * 1.2, { sw: 1.2 }) + line(x0 + 40, fl, x0 + 18, fl - 32 * 1.2, { sw: 1.2 }) + line(x0 + 40, fl - 32 * 1.2, x0 + 42, fl - 64 * 1.2, { sw: 1.2 });
        seats.porch = { x: x0 + 29, y: fl, s: 1.2, seat: true };
        if ((o.flag || 'pr') === 'pr') {
          back += line(x1 - 2, 130, x1 - 2, 76, { sw: 1.4 });
          for (let i = 0; i < 5; i++) back += rect(x1 - 2, 76 + i * 4, 30, 4, i % 2 ? P.white : P.red, { sw: 0 });
          back += poly([[x1 - 2, 76], [x1 + 14, 86], [x1 - 2, 96]], P.blue, { sw: 0.8 }) + circle(x1 + 3, 86, 1.6, P.white, { sw: 0 }) + rect(x1 - 2, 76, 30, 20, 'none', { sw: 1 });
        }
        back += rect(x0 + 4, fl + 6, x1 - x0 - 8, 2, 'none', { sw: 0 });
      }
      // raised beds (wood boxes) with what's growing this season
      const crop = (x0, w, y, sc = 1) => {
        let s = '';
        if (cold) return c.wx === 'snow' ? rect(x0 + 2, y - 4, w - 4, 6, '#fff', { sw: 0.8, rx: 3 }) : Array.from({ length: Math.floor(w / 14) }, (_, i) => line(x0 + 8 + i * 14, y, x0 + 6 + i * 14, y - 10 * sc, { sw: 1, stroke: P.woodDark })).join('');
        for (let i = 0; i < Math.floor(w / 12); i++) {
          const px = x0 + 8 + i * 12;
          if (sn === 'spring') s += path(`M${px} ${y}q-3 -6 -5 -4M${px} ${y}q3 -7 5 -5`, 'none', { sw: 1.1, stroke: P.green });
          else if (sn === 'fall') s += line(px, y, px + r.range(-2, 2), y - 18 * sc, { sw: 1.1, stroke: P.wood }) + (i % 3 === 0 ? ellipse(px, y - 3, 6 * sc, 4 * sc, P.orange, { sw: 1 }) : '');
          else s += circle(px, y - 8 * sc, 7 * sc, mix(P.green, c.wx === 'heat' ? P.olive : P.sage, 0.3), { sw: 1 }) + (i % 2 ? circle(px + 2, y - 7 * sc, 2 * sc, P.red, { sw: 0.6 }) + circle(px - 3, y - 11 * sc, 1.8 * sc, P.red, { sw: 0.6 }) : '');
        }
        return s;
      };
      const bed = (x0, w, y, h, sc) => crop(x0, w, y - h + 2, sc) + rect(x0, y - h, w, h, mix(P.wood, P.sand, 0.15), { sw: 1.3 }) + shade(x0, y - h, w, h, 'planks', 0.6) + rect(x0 + 3, y - h, w - 6, 3, mix(P.woodDark, INK, 0.3), { sw: 0 });
      back += bed(170, 70, 214, 14, 0.8) + bed(258, 72, 214, 14, 0.8) + bed(346, 60, 214, 14, 0.8);
      if (o.sunflowers !== false && (sn === 'summer' || sn === 'fall') && !cold) for (const x of [180, 196, 212]) {
        const h = r.range(70, 90), y = 200;
        back += line(x, y, x, y - h, { sw: 1.6, stroke: P.green }) + path(`M${x} ${y - h * 0.5}q8 -6 12 0q-6 4 -12 0Z`, P.green, { sw: 0.8 });
        back += sn === 'fall' ? circle(x, y - h, 6, P.woodDark, { sw: 1 }) : circle(x, y - h, 9, P.yellow, { sw: 1 }) + circle(x, y - h, 4.5, P.woodDark, { sw: 0.8 });
      }
      // rain barrels and a hose, a wheelbarrow
      for (const x of [372, 392]) back += rect(x - 9, 178, 18, 30, P.blue, { sw: 1.3, rx: 3 }) + line(x - 9, 186, x + 9, 186, { sw: 0.8, op: 0.6 }) + line(x - 9, 200, x + 9, 200, { sw: 0.8, op: 0.6 });
      back += path('M384 206q-20 14 -40 6q-20 -6 -26 10', 'none', { sw: 1.6, stroke: P.green });
      // a near bed at the right edge with a watering can
      back += groundFx(c, 230, 298);
      front += bed(338, 80, 300, 22, 1.2) + precip(c);
      return {
        back, front,
        slots: { ...STD({ right: { x: 286, y: 272, s: 1.8 }, 'back-left': { x: 160, y: 236, s: 1.4 }, 'back-center': { x: 226, y: 232, s: 1.35 }, 'back-right': { x: 310, y: 236, s: 1.4 } }),
          'at-bed': { x: 214, y: 236, s: 1.4 }, 'near-bed': { x: 330, y: 288, s: 1.85 }, ...seats },
        crowd: [{ x: 360, y: 214, s: 1.1 }, { x: 290, y: 220, s: 1.2 }, { x: 180, y: 226, s: 1.25 }, { x: 70, y: 244, s: 1.4 }, { x: 250, y: 248, s: 1.45 }, { x: 380, y: 250, s: 1.5 }, { x: 150, y: 262, s: 1.65 }, { x: 40, y: 280, s: 1.85 }, { x: 250, y: 294, s: 1.95 }],
      };
    },
  },

  // ---------------------------------------------------------------------------
  // A fenced dog run: gravel, a double gate, benches, a water fountain, dogs at play.
  // opts: sign, surface (gravel turf dirt sand), backdrop (trees buildings bridge water), pool (bool), dogs (0–5)
  'dog-run': {
    label: 'Dog run',
    draw(c) {
      const o = c.opts, r = c.r, hz = 146, bd = o.backdrop || 'trees';
      let back = sky(c, 0, 0, 400, hz, { skyline: false }), front = '';
      if (bd === 'buildings') back += blockRow(c, hz, 80, { min: 50, max: 80 }) + treeline(c, hz);
      else if (bd === 'bridge') back += water(c, hz - 14, hz) + bridge(c, -40, 460, hz - 18, 56) + treeline(c, hz, mix(LEAF, P.dark, 0.3));
      else if (bd === 'water') back += skyline(c, hz - 12, 26) + water(c, hz - 12, hz) + treeline(c, hz);
      else back += skyline(c, hz - 6, 30) + treeline(c, hz);
      back += rect(0, hz, 400, 40, turf(c), { sw: 0 });
      const sf = o.surface || 'gravel', SF = { gravel: mix(P.concrete, P.gray, 0.4), turf: mix(P.green, P.sage, 0.5), dirt: mix(P.wood, P.sand, 0.4), sand: mix(P.sand, P.cream, 0.2) }[sf] || P.concrete;
      back += rect(0, 186, 400, 114, sf === 'turf' ? turf(c, SF) : wet(c, SF), { sw: 0 }) + shade(0, 186, 400, 114, sf === 'turf' ? 'vlines' : 'dots', 0.45) + line(0, 186, 400, 186);
      // the tall fence round the run, with a double gate at the left
      back += chainlink(c, 0, 400, 112, 190, 60, mix(P.steel, PARKGREEN, 0.3));
      back += rect(18, 120, 44, 70, 'none', { sw: 2.4, stroke: mix(P.steel, INK, 0.3) }) + line(40, 120, 40, 190, { sw: 1.6 }) + rect(54, 150, 4, 8, P.mustard, { sw: 0.8 });
      back += board(130, 124, 92, 22, o.sign || 'DOG RUN', PARKGREEN, P.white, { max: 9 }) + text(130, 143, 'OFF-LEASH · CLEAN UP', { size: 4.5, fill: P.white });
      // benches along the fence
      back += plank(230, 204, 66, 1.15, P.wood) + plank(330, 204, 66, 1.15, P.wood);
      // the water fountain with a dog bowl at its foot
      back += rect(84, 186, 10, 26, mix(PARKGREEN, P.dark, 0.2), { sw: 1.2 }) + ellipse(89, 186, 10, 4, P.steel, { sw: 1.1 }) + ellipse(100, 212, 8, 3, P.steel, { sw: 1 });
      if (o.pool && !winter(c) && !c.dark) back += ellipse(300, 236, 38, 9, P.sky, { sw: 1.4 }) + ellipse(300, 234, 32, 6, mix(P.sky, P.white, 0.4), { sw: 0 }) + ellipse(300, 236, 38, 9, 'none', { sw: 2.4, stroke: P.blue });
      // dogs at play and tennis balls
      if (amb(c)) {
        const cols = [P.wood, P.sand, P.dark, P.white, P.gray, P.rust, '#1f1a17'];
        const pos = [[150, 206, 0.9], [270, 214, 1.0], [60, 224, 1.1], [360, 226, 1.15], [196, 200, 0.85]];
        for (let i = 0; i < Math.min(5, o.dogs ?? 3); i++) { const [x, y, s] = pos[i]; back += animal('dog', x, y, s, r.pick(cols), r.chance(0.5)); }
        for (let i = 0; i < 3; i++) back += circle(r.range(40, 360), r.range(240, 296), 2.6, '#d6e05a', { sw: 0.8 });
      }
      back += groundFx(c, 210, 298);
      if (after(c)) back += lamp(c, 380, 200, 150);
      // the near fence corner post and a poop-bag dispenser
      front += capsule([[6, 300], [6, 112]], 3, mix(P.steel, PARKGREEN, 0.3)) + rect(10, 160, 12, 16, PARKGREEN, { sw: 1, rx: 2 }) + rect(13, 176, 6, 4, P.white, { sw: 0.6 }) + precip(c);
      return {
        back, front,
        slots: { ...STD({ 'back-left': { x: 120, y: 236, s: 1.4 }, 'back-center': { x: 200, y: 232, s: 1.35 }, 'back-right': { x: 300, y: 238, s: 1.4 } }),
          'bench-1': { x: 216, y: 204, s: 1.15, seat: true }, 'bench-2': { x: 244, y: 204, s: 1.15, seat: true }, 'bench-3': { x: 330, y: 204, s: 1.15, seat: true },
          'run-1': { x: 176, y: 276, s: 1.55 }, 'run-2': { x: 286, y: 262, s: 1.45 }, gate: { x: 40, y: 192, s: 1.15 } },
        crowd: [{ x: 40, y: 192, s: 1.15 }, { x: 352, y: 204, s: 1.15, seat: true }, { x: 160, y: 214, s: 1.25 }, { x: 290, y: 222, s: 1.3 }, { x: 60, y: 244, s: 1.45 }, { x: 370, y: 248, s: 1.5 }, { x: 150, y: 260, s: 1.6 }, { x: 250, y: 268, s: 1.7 }, { x: 370, y: 294, s: 1.95 }],
      };
    },
  },

  // ---------------------------------------------------------------------------
  // A public outdoor pool: bathhouse beyond, lanes, a lifeguard chair, chain-link. Drained and shut in winter.
  // opts: sign, bathhouse (arches deco brick modern), bridge (bool), water (hex), lanes (bool), deck (hex)
  'public-pool': {
    label: 'Public outdoor pool',
    draw(c) {
      const o = c.opts, r = c.r, hz = 124, bh = o.bathhouse || 'brick', closed = winter(c);
      let back = sky(c, 0, 0, 400, hz + 4, { skyline: false }), front = '';
      if (o.bridge) back += bridge(c, -60, 470, 70, 50) + treeline(c, hz + 4);
      else back += skyline(c, hz - 30, 30) + treeline(c, hz + 4);
      const bc = { arches: P.brick, deco: mix(P.cream, P.sand, 0.4), brick: mix(P.brick, P.rust, 0.4), modern: P.concrete }[bh] || P.brick;
      // the bathhouse along the far side
      if (bh === 'arches') {
        back += rect(60, 70, 280, 116, bc, { sw: 1.5 }) + shade(60, 70, 280, 116, 'brick', 0.45);
        back += path('M140 186L140 120Q200 56 260 120L260 186Z', mix(bc, INK, 0.45), { sw: 1.4 }) + path('M150 186L150 124Q200 70 250 124L250 186Z', c.T.sky[1], { sw: 1 });
        for (const x of [80, 280]) back += path(`M${x} 186L${x} 140Q${x + 20} 116 ${x + 40} 140L${x + 40} 186Z`, mix(bc, INK, 0.4), { sw: 1.2 });
        back += rect(56, 64, 288, 8, mix(bc, INK, 0.2), { sw: 1.2 });
      } else if (bh === 'deco') {
        back += rect(40, 110, 320, 76, bc, { sw: 1.4 });
        for (const x of [60, 340]) back += rect(x - 18, 72, 36, 114, bc, { sw: 1.4 }) + path(`M${x - 18} 72Q${x} 56 ${x + 18} 72Z`, bc, { sw: 1.2 }) + rect(x - 4, 84, 8, 60, mix(P.sky, INK, 0.3), { sw: 1 });
        for (let i = 0; i < 3; i++) back += line(40, 120 + i * 5, 360, 120 + i * 5, { sw: 1.2, stroke: P.teal });
        for (let x = 100; x < 310; x += 30) back += rect(x, 140, 14, 30, mix(P.teal, INK, 0.3), { sw: 1 });
      } else if (bh === 'modern') {
        back += rect(30, 130, 340, 56, bc, { sw: 1.4 }) + rect(24, 124, 352, 8, P.slate, { sw: 1.2 }) + shade(30, 130, 340, 56, 'vlines', 0.3);
        for (const [x, col] of [[80, P.blue], [180, P.yellow], [280, P.red]]) back += rect(x, 148, 40, 38, col, { sw: 1.2 });
      } else {
        back += rect(30, 100, 340, 86, bc, { sw: 1.5 }) + shade(30, 100, 340, 86, 'brick', 0.45) + rect(26, 94, 348, 8, P.concrete, { sw: 1.2 });
        for (let x = 50; x < 360; x += 36) back += rect(x, 116, 18, 26, c.dark ? P.glow : '#3d4656', { sw: 1 }) + path(`M${x} 116q9 -8 18 0`, P.concrete, { sw: 1 });
        if (c.dark) for (let x = 50; x < 360; x += 36) c.hole(rect(x, 116, 18, 26, '#000', { sw: 0 }));
      }
      if (o.sign !== '') back += board(bh === 'deco' ? 200 : 336, bh === 'arches' ? 76 : 104, bh === 'deco' ? 130 : 96, 13, o.sign || 'POOL', P.white, P.navy, { max: 8 });
      // far deck, chain-link along it
      const deck = wet(c, o.deck || mix(P.concrete, P.white, 0.3));
      back += rect(0, 186, 400, 16, deck, { sw: 1.2 }) + chainlink(c, 0, 400, 158, 188, 60);
      // the water: lane lines, ropes, ripples; or the empty basin in winter
      const wy0 = 202, wy1 = 242;
      if (!closed) {
        const wc = o.water || (c.dark ? mix(P.teal, P.navy, 0.5) : mix(P.sky, P.sea, 0.45));
        back += rect(0, wy0, 400, wy1 - wy0, wc, { sw: 1.2 });
        if (o.lanes !== false) for (let i = 1; i < 5; i++) { const y = wy0 + (wy1 - wy0) * i / 5; back += line(0, y, 400, y, { sw: 1.6, stroke: i % 2 ? P.red : P.white, dash: '3 3' }); }
        for (let i = 0; i < 14; i++) { const x = r.range(0, 400), y = r.range(wy0 + 3, wy1 - 2); back += path(`M${x} ${y}q3 -2 6 0t6 0`, 'none', { sw: 0.8, stroke: P.white, op: 0.7 }); }
        if (c.dark) pool(c, 200, 222, 220, 26, P.sky, 0.35);
        if (amb(c) && !c.dark && c.wx !== 'rain') for (let i = 0; i < 5; i++) { const x = r.range(20, 380), y = r.range(wy0 + 6, wy1 - 6); back += circle(x, y - 2, 3, r.pick(['#e6b790', '#8a5a3a', '#5e3d28']), { sw: 0.7 }) + path(`M${x - 6} ${y + 1}q6 -3 12 0`, 'none', { sw: 0.8, stroke: P.white }); }
      } else {
        back += rect(0, wy0, 400, wy1 - wy0, mix(P.sky, P.white, 0.5), { sw: 1.2 }) + shade(0, wy0, 400, wy1 - wy0, 'tile', 0.4) + rect(0, wy0, 400, 6, mix(P.sky, INK, 0.2), { sw: 0 });
        if (c.wx === 'snow') back += path(`M0 ${wy1}Q100 ${wy1 - 10} 200 ${wy1 - 6}T400 ${wy1 - 8}L400 ${wy1}Z`, '#fff', { sw: 0.8 });
        else for (let i = 0; i < 12; i++) back += ellipse(r.range(10, 390), r.range(wy1 - 8, wy1 - 2), 2.4, 1.2, r.pick([P.orange, P.mustard, P.rust]), { sw: 0.4 });
        back += board(300, 168, 70, 14, 'POOL CLOSED', P.red, P.white, { max: 8 });
      }
      // near deck
      back += rect(0, wy1, 400, 300 - wy1, deck, { sw: 0 }) + rect(0, wy1, 400, 5, mix(deck, P.blue, 0.25), { sw: 1.1 }) + shade(0, wy1 + 5, 400, 300 - wy1, 'tile', 0.3);
      back += groundFx(c, wy1 + 12, 298);
      // a ladder into the water, the lifeguard chair
      back += path(`M60 ${wy1 + 4}v-12q0 -8 8 -8M76 ${wy1 + 4}v-12q0 -8 8 -8`, 'none', { sw: 2, stroke: P.steel });
      const lgX = 356, lgS = 1.15, lgY = 270, lgSeat = lgY - 76 * lgS;
      back += line(lgX - 18 * lgS, lgY, lgX - 10 * lgS, lgSeat, { sw: 2.6, stroke: INK }) + line(lgX + 18 * lgS, lgY, lgX + 10 * lgS, lgSeat, { sw: 2.6 });
      for (let k = 1; k < 5; k++) back += line(lgX - 18 * lgS + k * 2 * lgS, lgY - k * 15 * lgS, lgX + 18 * lgS - k * 2 * lgS, lgY - k * 15 * lgS, { sw: 1.4 });
      back += rect(lgX - 14 * lgS, lgSeat - 3, 28 * lgS, 5, P.white, { sw: 1.2 }) + rect(lgX - 14 * lgS, lgSeat - 26 * lgS, 28 * lgS, 4, P.white, { sw: 1 });
      if (!closed && !c.dark) back += line(lgX + 14 * lgS, lgSeat - 26 * lgS, lgX + 14 * lgS, lgSeat - 100, { sw: 1.2 }) + path(`M${lgX - 14} ${lgSeat - 92}Q${lgX + 16} ${lgSeat - 116} ${lgX + 46} ${lgSeat - 92}Z`, P.red, { sw: 1.2 }) + path(`M${lgX + 4} ${lgSeat - 96}Q${lgX + 16} ${lgSeat - 112} ${lgX + 28} ${lgSeat - 96}Z`, P.white, { sw: 0.8 });
      if (after(c)) back += flood(c, 18, 202, 170, 2);
      // a white plastic deck chair at the near left, a towel over its back
      { const x = 52, y = 286, k = 1.8, seat = y - 32 * k;
        back += line(x - 16, y, x - 14, seat, { sw: 2.2 }) + line(x + 16, y, x + 14, seat, { sw: 2.2 }) + rect(x - 18, seat - 3, 36, 6, P.white, { sw: 1.3, rx: 2 })
          + rect(x - 16, seat - 50, 32, 46, P.white, { sw: 1.3, rx: 4 }) + shade(x - 14, seat - 46, 28, 36, 'hlines', 0.5) + (closed ? '' : rect(x - 12, seat - 52, 14, 30, o.towel || P.orange, { sw: 1, rx: 1 })); }
      front += precip(c);
      return {
        back, front,
        slots: { ...STD({ left: { x: 120, y: 276, s: 1.8 }, right: { x: 276, y: 276, s: 1.8 }, 'back-left': { x: 100, y: 254, s: 1.5 }, 'back-center': { x: 190, y: 252, s: 1.45 }, 'back-right': { x: 280, y: 254, s: 1.5 } }),
          lifeguard: { x: lgX, y: lgSeat + 32 * 1.1, s: 1.1, seat: true }, 'in-pool-1': { x: 150, y: 290, s: 1.2, cut: 226 }, 'in-pool-2': { x: 250, y: 284, s: 1.1, cut: 220 },
          'far-deck': { x: 220, y: 200, s: 0.95 }, 'deck-chair': { x: 52, y: 286, s: 1.8, seat: true } },
        crowd: [{ x: 40, y: 200, s: 0.95 }, { x: 330, y: 200, s: 0.95 }, { x: 150, y: 200, s: 0.95 }, { x: 260, y: 196, s: 0.9 }, { x: 30, y: 256, s: 1.5 }, { x: 330, y: 252, s: 1.5 }, { x: 170, y: 264, s: 1.65 }, { x: 300, y: 294, s: 1.95 }, { x: 395, y: 296, s: 1.95 }],
      };
    },
  },

  // ---------------------------------------------------------------------------
  // A park ballfield seen from beside home plate: the diamond, the dugout at the left, outfield fence, backstop.
  // opts: sign (scoreboard text), backdrop (towers trees stadium el water), bleachers (bool), dirt (hex), fence (hex)
  ballfield: {
    label: 'Ballfield with dugout and backstop',
    draw(c) {
      const o = c.opts, r = c.r, hz = 118, bd = o.backdrop || 'trees';
      let back = sky(c, 0, 0, 400, hz + 4, { skyline: false }), front = '';
      if (bd === 'towers') back += skyline(c, hz + 4, 56, { tall: true, min: 14, max: 28 });
      else if (bd === 'stadium') {
        // a great generic ballpark wall rising beyond the field
        back += skyline(c, hz - 30, 24) + rect(150, 40, 260, hz - 36, mix(P.concrete, P.sand, 0.3), { sw: 1.5 }) + shade(150, 40, 260, hz - 36, 'hlines', 0.4);
        for (let x = 160; x < 410; x += 24) back += rect(x, 50, 14, 22, mix(P.slate, P.sky, 0.3), { sw: 1 });
        back += rect(146, 36, 268, 6, P.navy, { sw: 1.2 });
        if (after(c)) for (const x of [180, 300]) back += flood(c, x, 40, 20, 4);
      } else if (bd === 'el') {
        back += blockRow(c, hz + 4, 60, { min: 40, max: 70 }) + rect(0, 70, 400, 12, mix(P.green, P.slate, 0.5), { sw: 1.3 }) + shade(0, 70, 400, 12, 'cross', 0.6);
        for (let x = 30; x < 400; x += 80) back += rect(x, 82, 7, hz - 78, mix(P.green, P.slate, 0.5), { sw: 1.1 });
      } else if (bd === 'water') back += skyline(c, hz - 6, 20) + water(c, hz - 6, hz + 4);
      else back += skyline(c, hz - 4, 28);
      back += treeline(c, hz + 4);
      // outfield fence with a yellow top, and the scoreboard
      back += rect(0, hz + 4, 400, 300 - hz - 4, turf(c), { sw: 0 });
      back += chainlink(c, 0, 400, hz + 4, 146, 40, o.fence || PARKGREEN) + line(0, hz + 4, 400, hz + 4, { sw: 3, stroke: P.yellow });
      if (o.sign !== '') {
        const sx = 74;
        back += rect(sx - 2, hz - 20, 4, 30, P.dark, { sw: 0.8 }) + rect(sx + 50, hz - 20, 4, 30, P.dark, { sw: 0.8 }) + rect(sx - 10, hz - 44, 74, 28, PARKGREEN, { sw: 1.3 }) + text(sx + 27, hz - 34, o.sign || 'FIELD 1', { size: fit(o.sign || 'FIELD 1', 66, 7), fill: P.white });
        for (let i = 0; i < 6; i++) back += rect(sx - 6 + i * 11, hz - 28, 8, 9, P.dark, { sw: 0.6 }) + (i === 2 || i === 5 ? text(sx - 2 + i * 11, hz - 21, String(r.int(0, 9)), { size: 7, fill: after(c) ? P.glow : P.yellow }) : '');
      }
      // outfield grass stripes, then the infield
      if (c.wx !== 'snow') for (let i = 0; i < 6; i++) back += rect(0, 150 + i * 10, 400, 5, mix(turf(c), P.white, 0.08), { sw: 0 });
      const dirt = c.wx === 'snow' ? mix(SNOW, P.rust, 0.12) : wet(c, o.dirt || mix(P.rust, P.sand, 0.45));
      const home = [200, 266], b1 = [326, 214], b2 = [200, 178], b3 = [74, 214];
      back += path(`M${home[0] - 70} 300L${b3[0] - 24} ${b3[1]}Q${b2[0]} ${b2[1] - 44} ${b1[0] + 24} ${b1[1]}L${home[0] + 70} 300Z`, dirt, { sw: 1.2 });
      back += poly([[home[0], home[1] - 12], [b1[0] - 18, b1[1]], [b2[0], b2[1] + 12], [b3[0] + 18, b3[1]]], turf(c), { sw: 1 });
      back += ellipse(200, 216, 18, 5, dirt, { sw: 1 }) + rect(195, 214, 10, 2, P.white, { sw: 0.6 });
      const lc = c.wx === 'snow' ? 'none' : P.white;
      if (c.wx !== 'snow') {
        back += line(home[0], home[1], -20, 156, { sw: 1.6, stroke: lc }) + line(home[0], home[1], 420, 156, { sw: 1.6, stroke: lc });
        for (const [x, y] of [b1, b2, b3]) back += poly([[x - 5, y], [x, y - 2.4], [x + 5, y], [x, y + 2.4]], P.white, { sw: 0.9 });
        back += poly([[home[0] - 7, home[1] - 3], [home[0] + 7, home[1] - 3], [home[0] + 7, home[1]], [home[0], home[1] + 3], [home[0] - 7, home[1]]], P.white, { sw: 1 });
        back += rect(home[0] - 26, home[1] - 8, 16, 14, 'none', { sw: 1, stroke: P.white }) + rect(home[0] + 10, home[1] - 8, 16, 14, 'none', { sw: 1, stroke: P.white });
      }
      if (o.bleachers) {
        for (let i = 0; i < 4; i++) back += rect(330, 156 + i * 9, 70, 4, P.steel, { sw: 0.9 });
        back += line(334, 156, 334, 196, { sw: 1.6 }) + line(396, 156, 396, 196, { sw: 1.6 });
      }
      back += groundFx(c, 230, 298);
      // the dugout at the left: back wall, roof, bench
      const dy = 248, ds = 1.25;
      back += rect(-4, 196, 116, dy - 196, mix(P.concrete, P.gray, 0.3), { sw: 1.3 }) + shade(-4, 196, 116, dy - 196, 'brick', 0.35);
      back += poly([[-6, 188], [118, 188], [112, 198], [-6, 198]], o.fence || PARKGREEN, { sw: 1.3 });
      back += rect(4, dy - 32 * ds - 2, 104, 5, P.wood, { sw: 1.1 }) + line(14, dy - 32 * ds + 3, 14, dy, { sw: 1.6 }) + line(98, dy - 32 * ds + 3, 98, dy, { sw: 1.6 });
      back += rect(70, 206, 12, 14, P.navy, { sw: 1, rx: 2 }) + line(30, 200, 26, 230, { sw: 2, stroke: P.wood }) + line(36, 200, 32, 230, { sw: 2, stroke: P.wood });
      // the dugout's low chain-link front and the backstop panel at the right (both over people)
      front += chainlink(c, -4, 112, 226, 252, 58) + chainlink(c, 362, 404, 60, 300, 40) + capsule([[362, 300], [362, 58]], 3, P.steel) + precip(c);
      if (after(c)) { back += flood(c, 392, hz + 4, 100, 3) + flood(c, 8, hz + 4, 100, 3); pool(c, 200, 230, 240, 60, P.glow, 0.25); }
      return {
        back, front,
        slots: { ...STD({ left: { x: 136, y: 276, s: 1.8 }, right: { x: 286, y: 276, s: 1.8 }, 'back-left': { x: 150, y: 232, s: 1.45 }, 'back-center': { x: 250, y: 226, s: 1.4 }, 'back-right': { x: 300, y: 236, s: 1.45 } }),
          'home-plate': { x: 186, y: 266, s: 1.7 }, 'on-mound': { x: 200, y: 214, s: 1.25 }, 'first-base': { x: 326, y: 212, s: 1.2 }, 'on-deck': { x: 136, y: 256, s: 1.6 },
          'dugout-1': { x: 30, y: dy, s: ds, seat: true }, 'dugout-2': { x: 58, y: dy, s: ds, seat: true }, 'dugout-3': { x: 86, y: dy, s: ds, seat: true } },
        crowd: [{ x: 120, y: 160, s: 0.75 }, { x: 290, y: 162, s: 0.75 }, { x: 350, y: 192, s: 1.0, seat: false }, { x: 84, y: 214, s: 1.15 }, { x: 250, y: 200, s: 1.1 }, { x: 340, y: 240, s: 1.45 }, { x: 160, y: 244, s: 1.5 }, { x: 250, y: 258, s: 1.65 }, { x: 330, y: 290, s: 1.95 }],
      };
    },
  },

  // ---------------------------------------------------------------------------
  // A fishing pier: deck, railing with rods leaning on it, water and a far shore.
  // opts: sign, backdrop (bridge skyline sea marsh planes), deck (wood concrete), rail (hex), rods (0–4)
  'fishing-pier': {
    label: 'Fishing pier with rods and railing',
    draw(c) {
      const o = c.opts, r = c.r, hz = 136, bd = o.backdrop || 'sea';
      let back = sky(c, 0, 0, 400, hz + 2, { skyline: false }), front = '';
      if (bd === 'skyline') back += skyline(c, hz, 56, { tall: true, min: 10, max: 24, win: 2 });
      if (bd === 'marsh') back += path(`M-10 ${hz}Q120 ${hz - 12} 240 ${hz - 6}T410 ${hz - 10}L410 ${hz + 2}L-10 ${hz + 2}Z`, mix(LEAF, P.slate, 0.4), { sw: 1 }) + skyline(c, hz - 6, 14, { min: 8, max: 16, win: 2 });
      back += water(c, hz, 210, o.water);
      if (bd === 'bridge') back += bridge(c, -80, 360, hz - 4, 60);
      if (bd === 'sea') {
        // a freighter on the horizon and a channel buoy
        back += path(`M250 ${hz}l6 -8h70l4 8Z`, P.red, { sw: 1.1 }) + rect(306, hz - 16, 16, 8, P.white, { sw: 0.9 }) + rect(262, hz - 14, 40, 6, P.blue, { sw: 0.8 }) + rect(276, hz - 18, 14, 4, P.mustard, { sw: 0.7 });
        back += path(`M90 ${hz + 30}l4 -16l4 16Z`, P.red, { sw: 1 }) + ellipse(94, hz + 30, 8, 2, P.red, { sw: 1 });
      }
      if (bd === 'marsh') for (let i = 0; i < 16; i++) { const x = r.range(0, 400); back += line(x, 190, x + r.range(-3, 3), 172, { sw: 1, stroke: P.olive }); }
      if (bd === 'planes' && !c.dark) back += path('M280 50l26 -4l6 -6l3 0l-2 6l12 -2l3 -3l2 0l-1 4l-48 8Z', P.white, { sw: 1 }) + line(200, 60, 270, 52, { sw: 0.6, op: 0.4 });
      if (bd === 'planes') back += skyline(c, hz, 12, { min: 8, max: 14, win: 2 });
      if (amb(c) && !c.dark) back += gull(120, 70) + gull(140, 62, 0.8) + gull(330, 90, 0.7);
      // a boat
      if (!c.dark && r.chance(0.5)) { const bx = r.range(160, 340); back += path(`M${bx - 20} 176l4 6h30l6 -6Z`, P.white, { sw: 1 }) + rect(bx - 6, 168, 12, 8, P.white, { sw: 0.9 }); }
      // the deck
      const dk = o.deck || 'wood', dc = dk === 'wood' ? mix(P.wood, P.gray, 0.35) : mix(P.concrete, P.white, 0.2);
      back += rect(0, 210, 400, 90, wet(c, dc), { sw: 0 }) + line(0, 210, 400, 210, { sw: 1.4 });
      if (dk === 'wood') for (let y = 216; y < 300; y += 6 + (y - 210) * 0.12) back += line(0, y, 400, y, { sw: 0.6, op: 0.4 });
      else for (let x = -40; x < 440; x += 60) back += line(x + 30, 210, x - 20, 300, { sw: 0.7, op: 0.4 });
      back += groundFx(c, 230, 298);
      if (amb(c) && c.wx !== 'snow') for (let i = 0; i < 4; i++) back += ellipse(r.range(30, 370), r.range(232, 292), 4, 1.6, '#9fb0b8', { sw: 0.6, op: 0.7 });
      // railing
      const rc = o.rail || P.navy;
      for (let x = 8; x < 400; x += 48) back += capsule([[x, 212], [x, 172]], 3.2, rc);
      back += capsule([[-5, 172], [405, 172]], 3.6, rc) + line(-5, 190, 405, 190, { sw: 1.6, stroke: rc }) + line(-5, 204, 405, 204, { sw: 1.2, stroke: rc, op: 0.8 });
      if (c.wx === 'snow') back += rect(0, 168, 400, 3, '#fff', { sw: 0 });
      // rods leaning on the rail with lines to the water; a bait bucket, a cooler
      const nR = c.wx === 'snow' ? 1 : o.rods ?? 3;
      for (const [i, x] of [[0, 70], [1, 250], [2, 330], [3, 160]]) if (i < nR) {
        back += line(x, 226, x + 18, 120, { sw: 1.6 }) + circle(x + 4, 206, 3, P.slate, { sw: 0.8 }) + path(`M${x + 18} 120Q${x + 40} 140 ${x + 46} 196`, 'none', { sw: 0.5, op: 0.7 });
        back += rect(x - 10, 214, 16, 14, i % 2 ? P.white : P.orange, { sw: 1, rx: 1 }) + line(x - 10, 216, x + 6, 216, { sw: 0.8 });
      }
      const cs = 1.75, cy = 286, coolH = 32 * cs;
      back += rect(312, cy - coolH, 50, coolH, o.cooler || P.red, { sw: 1.4, rx: 3 }) + rect(310, cy - coolH - 4, 54, 7, P.white, { sw: 1.2, rx: 2 }) + rect(330, cy - coolH + 14, 14, 4, P.white, { sw: 0.8 });
      if (bd !== 'marsh') back += lamp(c, 200, 212, 150, rc);
      if (o.sign) back += board(110, 146, 92, 14, o.sign, P.white, P.navy, { max: 8 });
      front += precip(c);
      return {
        back, front,
        slots: { ...STD({ 'back-left': { x: 110, y: 234, s: 1.45 }, 'back-center': { x: 220, y: 236, s: 1.45 }, 'back-right': { x: 300, y: 238, s: 1.5 } }),
          'at-rail-1': { x: 130, y: 232, s: 1.5, face: 2 }, 'at-rail-2': { x: 280, y: 236, s: 1.5, face: 2 }, 'on-cooler': { x: 337, y: cy, s: cs, seat: true } },
        crowd: [{ x: 30, y: 222, s: 1.3 }, { x: 380, y: 224, s: 1.3 }, { x: 180, y: 226, s: 1.35 }, { x: 90, y: 240, s: 1.45 }, { x: 260, y: 244, s: 1.5 }, { x: 360, y: 252, s: 1.55 }, { x: 160, y: 262, s: 1.65 }, { x: 40, y: 284, s: 1.9 }, { x: 250, y: 296, s: 1.95 }],
      };
    },
  },

  // ---------------------------------------------------------------------------
  // Botanic garden: cherry esplanade, glasshouse exterior, inside the palm house, a moon gate, or a formal garden.
  // opts: mode (cherry conservatory greenhouse moongate formal), sign, bloom (hex), hedge (bool), fountain (bool)
  'botanic-garden': {
    label: 'Botanic garden path or greenhouse',
    draw(c) {
      const o = c.opts, r = c.r, mode = o.mode || 'formal', hz = 140, cold = winter(c);
      const bloom = o.bloom || P.pink;
      let back = '', front = '';
      const benchSeats = (x, y, s, w = 86, col = PARKGREEN) => { back += bench(x, y, w, s, col); return { 'bench-1': { x: x - w / 4, y, s, seat: true }, 'bench-2': { x: x + w / 4, y, s, seat: true } }; };
      let seats = {};
      if (mode === 'greenhouse') {
        // inside the palm house: glass roof ribs overhead, palms, a brick path, potted plants on staging
        const glass = mix(c.T.sky[1], P.white, 0.4);
        back += rect(0, 0, 400, 300, glass, { sw: 0 }) + rect(0, 0, 400, 200, mix(c.T.sky[0], P.white, 0.3), { sw: 0 });
        for (let x = -40; x <= 440; x += 40) back += path(`M200 -40Q${x} 40 ${x} 210`, 'none', { sw: 1.4, stroke: P.white }) + path(`M200 -40Q${x} 40 ${x} 210`, 'none', { sw: 0.7, op: 0.6 });
        for (let y = 30; y < 210; y += 30) back += line(0, y, 400, y, { sw: 0.7, stroke: P.white, op: 0.9 });
        // palms
        const palm = (x, y, h, sc = 1) => {
          let s = capsule([[x, y], [x + 4 * sc, y - h * 0.5], [x - 2 * sc, y - h]], 6 * sc, P.wood) + shade(x - 6, y - h, 12, h, 'hlines', 0.4);
          for (let k = 0; k < 7; k++) { const a = -Math.PI + (k / 6) * Math.PI, ex = x + Math.cos(a) * 46 * sc, ey = y - h + Math.sin(a) * 16 * sc + 18 * sc; s += path(`M${x} ${y - h}Q${(x + ex) / 2} ${y - h - 20 * sc} ${ex} ${ey}Q${(x + ex) / 2} ${y - h - 6 * sc} ${x} ${y - h}Z`, mix(P.green, P.teal, 0.3), { sw: 1.1 }); }
          return s;
        };
        back += palm(60, 220, 150, 1.1) + palm(340, 216, 170, 1.2) + palm(250, 200, 110, 0.8);
        // big-leaf plants and staging benches with pots
        for (const [x, y, sc] of [[20, 240, 1.2], [110, 222, 0.9], [300, 224, 1], [390, 244, 1.2]]) for (let k = 0; k < 4; k++) back += ellipse(x + (k - 1.5) * 12 * sc, y - 14 * sc - (k % 2) * 6, 14 * sc, 6 * sc, mix(P.green, P.olive, k * 0.15), { sw: 1, tf: `rotate(${(k - 1.5) * 25} ${x + (k - 1.5) * 12 * sc} ${y - 14 * sc})` });
        back += rect(0, 200, 400, 100, mix(P.brick, P.sand, 0.4), { sw: 0 }) + shade(0, 200, 400, 100, 'brick', 0.4) + line(0, 200, 400, 200);
        back += rect(120, 186, 160, 8, P.wood, { sw: 1.1 }) + line(126, 194, 126, 210, { sw: 1.4 }) + line(274, 194, 274, 210, { sw: 1.4 });
        for (let x = 130; x < 275; x += 16) back += path(`M${x - 5} 186l1 -8h8l1 8Z`, P.rust, { sw: 0.8 }) + circle(x, 174, 5, r.pick([P.rose, P.red, P.yellow, P.white, P.plum]), { sw: 0.8 });
        back += path('M0 300L150 200L250 200L400 300Z', mix(P.brick, P.sand, 0.55), { sw: 1 }) + c.clip(path('M0 300L150 200L250 200L400 300Z', '#fff', { sw: 0 }), shade(0, 200, 400, 100, 'brick', 0.5));
        if (after(c)) for (const x of [100, 300]) { back += circle(x, 30, 6, P.glow, { sw: 1 }); c.hole(circle(x, 30, 6, '#000', { sw: 0 })); pool(c, x, 240, 80, 20, P.glow, 0.16); }
        if (o.sign) back += board(200, 150, 100, 13, o.sign, P.white, PARKGREEN, { max: 8 });
        // a fern frond hangs over the front corner
        front += path('M400 0Q340 30 330 90Q350 40 400 30Z', mix(P.green, P.teal, 0.2), { sw: 1.2 }) + path('M0 0Q50 20 60 70Q40 30 0 26Z', mix(P.green, P.olive, 0.2), { sw: 1.2 });
        seats = { bench: { x: 330, y: 262, s: 1.6, seat: true } };
        back += plank(330, 262, 80, 1.6, P.wood);
      } else {
        back += sky(c, 0, 0, 400, hz + 4, { skyline: false });
        if (mode === 'conservatory') {
          // a white Victorian glasshouse with a central dome and two wings, a reflecting pool
          const gx = 200, base = hz + 16, wh = mix(P.white, P.sky, 0.2);
          back += treeline(c, hz + 4);
          for (const [x0, x1] of [[20, 140], [260, 380]]) { back += rect(x0, base - 40, x1 - x0, 40, wh, { sw: 1.3 }) + path(`M${x0} ${base - 40}Q${(x0 + x1) / 2} ${base - 66} ${x1} ${base - 40}Z`, wh, { sw: 1.3 }); for (let x = x0 + 10; x < x1; x += 10) back += line(x, base, x, base - 40, { sw: 0.6, op: 0.5 }); }
          back += rect(gx - 60, base - 60, 120, 60, wh, { sw: 1.4 }) + path(`M${gx - 50} ${base - 60}Q${gx - 50} ${base - 122} ${gx} ${base - 126}Q${gx + 50} ${base - 122} ${gx + 50} ${base - 60}Z`, wh, { sw: 1.4 }) + rect(gx - 8, base - 140, 16, 14, wh, { sw: 1.1 });
          for (let k = -3; k <= 3; k++) back += path(`M${gx + k * 14} ${base - 60}Q${gx + k * 10} ${base - 116} ${gx} ${base - 126}`, 'none', { sw: 0.6, op: 0.5 });
          for (let x = gx - 54; x < gx + 60; x += 12) back += line(x, base, x, base - 60, { sw: 0.6, op: 0.5 });
          if (after(c)) { c.hole(path(`M${gx - 50} ${base - 60}Q${gx - 50} ${base - 122} ${gx} ${base - 126}Q${gx + 50} ${base - 122} ${gx + 50} ${base - 60}Z`, '#000', { sw: 0 })); pool(c, gx, base - 60, 80, 60, P.glow, 0.35); }
          back += rect(0, base, 400, 300 - base, turf(c), { sw: 0 }) + rect(80, base + 8, 240, 20, c.wx === 'snow' ? SNOW : mix(P.sky, P.sea, 0.4), { sw: 1.3 }) + rect(76, base + 4, 248, 4, P.concrete, { sw: 1 });
          if (!c.dark) back += c.clip(rect(80, base + 8, 240, 20, '#fff', { sw: 0 }), path(`M${gx - 50} ${base + 8}Q${gx} ${base + 34} ${gx + 50} ${base + 8}Z`, mix(P.white, P.sky, 0.5), { sw: 0, op: 0.6 }));
        } else if (mode === 'moongate') {
          // white garden walls with dark tile copings, a round moon gate opening onto a far courtyard
          back += treeline(c, hz + 4) + rect(0, hz + 4, 400, 40, turf(c), { sw: 0 });
          const wallC = mix(P.white, P.cream, 0.4);
          back += rect(-4, 70, 408, 150, wallC, { sw: 1.4 }) + poly([[-8, 70], [408, 70], [400, 58], [0, 58]], P.dark, { sw: 1.2 }) + shade(0, 58, 400, 12, 'vlines', 0.6);
          const mx = 250, my = 140, R = 54;
          back += c.clip(circle(mx, my, R, '#fff', { sw: 0 }), sky(c, mx - R, my - R, 2 * R, R * 1.1, { skyline: false, orb: false }) + rect(mx - R, my + R * 0.1 - 2, 2 * R, R, turf(c), { sw: 0 }) + tree(c, mx + 20, my + R, 0.45, { h: 160, leaf: mix(P.green, P.olive, 0.3) }) + rect(mx - 40, my + 20, 28, 14, P.dark, { sw: 1 }) + poly([[mx - 46, my + 20], [mx - 26, my + 10], [mx - 6, my + 20]], P.dark, { sw: 1 }));
          back += circle(mx, my, R, 'none', { sw: 4, stroke: P.dark }) + circle(mx, my, R, 'none', { sw: 1.4 });
          // a leak window with a lattice
          back += rect(40, 110, 50, 40, P.dark, { sw: 1.2 }) + c.clip(rect(42, 112, 46, 36, '#fff', { sw: 0 }), shade(40, 110, 50, 40, 'cross', 1)) + rect(40, 110, 50, 40, 'none', { sw: 2, stroke: P.dark });
          back += rect(0, 220, 400, 80, wet(c, P.gray), { sw: 0 }) + shade(0, 220, 400, 80, 'smalltile', 0.4) + line(0, 220, 400, 220);
          // pond with koi and a scholar's rock
          back += ellipse(70, 258, 66, 16, c.wx === 'snow' ? SNOW : mix(P.teal, P.sea, 0.4), { sw: 1.4 });
          if (!cold) for (const [x, y] of [[50, 256], [86, 262]]) back += ellipse(x, y, 6, 2.4, P.orange, { sw: 0.7 }) + poly([[x - 6, y], [x - 10, y - 2], [x - 10, y + 2]], P.orange, { sw: 0.6 });
          back += path('M360 220q-10 -40 6 -60q-8 -20 14 -30q20 10 10 30q16 20 0 60Z', mix(P.gray, P.slate, 0.3), { sw: 1.3 }) + circle(374, 172, 5, mix(P.gray, P.white, 0.3), { sw: 0.8 }) + circle(368, 196, 4, mix(P.gray, P.white, 0.3), { sw: 0.8 });
          // bamboo at the left edge
          for (const x of [8, 18, 30]) back += line(x, 220, x + 2, 40, { sw: 3, stroke: P.olive }) + line(x, 220, x + 2, 40, { sw: 0.8 });
          if (!cold) for (let i = 0; i < 10; i++) { const x = r.range(0, 46), y = r.range(40, 200); back += path(`M${x} ${y}q8 -2 14 4q-8 0 -14 -4Z`, mix(P.green, P.olive, 0.4), { sw: 0.7 }); }
          if (o.sign) back += board(220, 74, 100, 13, o.sign, P.dark, P.white, { max: 8 });
        } else {
          // cherry or formal: a lawn or path between flowering trees and hedges
          back += skyline(c, hz, mode === 'formal' && o.skyline ? 50 : 24, { tall: mode === 'formal' && o.skyline }) + treeline(c, hz + 4);
          back += rect(0, hz + 4, 400, 300 - hz - 4, turf(c), { sw: 0 }) + shade(0, hz + 4, 400, 300 - hz - 4, 'dots', 0.14);
          if (mode === 'cherry') {
            // two rows of cherry trees down an esplanade
            for (const [x, y, s] of [[120, hz + 30, 0.5], [280, hz + 30, 0.5], [90, hz + 56, 0.65], [310, hz + 56, 0.65], [50, hz + 96, 0.85], [350, hz + 96, 0.85]]) back += tree(c, x, y, s, { h: 120, bloom, leaf: season(c) === 'spring' && !cold ? (r.chance(0.5) ? bloom : mix(bloom, P.white, 0.4)) : undefined });
            if (season(c) === 'spring' && !cold) for (let i = 0; i < 40; i++) back += ellipse(r.range(0, 400), r.range(hz + 60, 298), 1.8, 1, mix(bloom, P.white, 0.3), { sw: 0.3 });
            front += c.clip(rect(0, 0, 400, 300, '#fff', { sw: 0 }), tree(c, -10, 330, 1.4, { h: 200, bloom, leaf: season(c) === 'spring' && !cold ? bloom : undefined }));
          } else {
            // formal garden: clipped hedges, a fountain basin, a wisteria pergola
            if (o.pergola !== false) {
              back += rect(40, 110, 320, 8, P.white, { sw: 1.2 });
              for (let x = 48; x < 360; x += 52) back += rect(x, 118, 8, 60, P.white, { sw: 1.1 });
              if (!cold) for (let i = 0; i < 18; i++) { const x = r.range(46, 356); back += ellipse(x, 124, 4, r.range(8, 14), season(c) === 'spring' ? P.plum : mix(P.green, P.olive, 0.3), { sw: 0.7, op: 0.9 }); }
            }
            if (o.fountain !== false) {
              back += ellipse(200, 196, 70, 12, P.concrete, { sw: 1.4 }) + ellipse(200, 194, 62, 8, c.wx === 'snow' || cold ? mix(P.concrete, SNOW, 0.6) : mix(P.sky, P.sea, 0.4), { sw: 1 });
              back += rect(194, 160, 12, 34, P.concrete, { sw: 1.1 }) + ellipse(200, 160, 18, 4, P.concrete, { sw: 1.1 });
              if (!cold && !c.dark) back += path('M200 158q-10 -14 -18 4M200 158q10 -14 18 4M200 158v-12', 'none', { sw: 1, stroke: P.white });
            }
            const hedge = (x0, x1, y, h) => rect(x0, y - h, x1 - x0, h, wet(c, mix(PARKGREEN, P.green, 0.4)), { sw: 1.3, rx: 3 }) + shade(x0, y - h, x1 - x0, h, 'dots', 0.4) + (c.wx === 'snow' ? rect(x0, y - h - 2, x1 - x0, 4, '#fff', { sw: 0.5, rx: 2 }) : '');
            back += hedge(-10, 120, 222, 22) + hedge(280, 410, 222, 22);
            // flower beds along the hedges
            if (!cold) for (let x = 0; x < 400; x += 9) if (x < 120 || x > 280) back += circle(x, 226, 3.4, season(c) === 'fall' ? r.pick([P.orange, P.mustard, P.rust]) : r.pick([bloom, P.red, P.yellow, P.white, P.plum]), { sw: 0.6 });
          }
        }
        if (mode !== 'moongate') {
          back += path(`M140 300L${mode === 'conservatory' ? 186 : 180} ${hz + 60}L${mode === 'conservatory' ? 214 : 220} ${hz + 60}L260 300Z`, wet(c, mix(P.sand, P.concrete, 0.4)), { sw: 1.2 });
          back += groundFx(c, hz + 60, 298);
          if (o.sign) back += parkSign(330, 236, o.sign, 92);
          seats = benchSeats(70, 254, 1.4, 96);
        } else { back += groundFx(c, 226, 298); seats = { 'rock-seat': { x: 290, y: 250, s: 1.5, seat: true } }; back += rect(266, 250 - 32 * 1.5, 50, 32 * 1.5, mix(P.gray, P.slate, 0.2), { sw: 1.3, rx: 8 }); }
      }
      front += mode === 'greenhouse' ? '' : precip(c);
      return {
        back, front,
        slots: { ...STD({ 'back-left': { x: 130, y: 232, s: 1.4 }, 'back-center': { x: 210, y: 228, s: 1.35 }, 'back-right': { x: 290, y: 232, s: 1.4 } }), ...seats },
        crowd: [{ x: 190, y: hz + 60, s: 0.75 }, { x: 222, y: hz + 66, s: 0.8 }, { x: 150, y: 214, s: 1.15 }, { x: 260, y: 216, s: 1.2 }, { x: 40, y: 236, s: 1.4 }, { x: 360, y: 240, s: 1.45 }, { x: 170, y: 256, s: 1.6 }, { x: 250, y: 262, s: 1.7 }, { x: 380, y: 292, s: 1.95 }],
      };
    },
  },

  // ---------------------------------------------------------------------------
  // Zoo or aquarium viewing area: visitors on a plaza at a railing; the exhibit beyond (slot 'exhibit' for animals).
  // opts: exhibit (yard pool jungle ice tank), sign, glass (bool), species ([registry names drawn when ambient]), plaza (hex)
  'zoo-exhibit': {
    label: 'Zoo or aquarium viewing area',
    draw(c) {
      const o = c.opts, r = c.r, ex = o.exhibit || 'yard', tank = ex === 'tank';
      let back = '', front = '';
      if (tank) {
        // indoors: a dark gallery and a great lit tank
        c.noTint = true;
        back += rect(0, 0, 400, 300, '#1e2635', { sw: 0 }) + rect(0, 0, 400, 30, '#151b26', { sw: 0 });
        const tx = 20, ty = 40, tw = 360, th = 190;
        back += rect(tx, ty, tw, th, mix(P.blue, P.teal, 0.5), { sw: 2 }) + rect(tx, ty, tw, 40, mix(P.sky, P.teal, 0.4), { sw: 0 }) + rect(tx, ty + 40, tw, 70, mix(P.blue, P.teal, 0.3), { sw: 0 });
        for (let i = 0; i < 6; i++) { const x = tx + 20 + i * 60; back += path(`M${x} ${ty}l${r.range(-10, 10)} ${th}`, 'none', { sw: 6, stroke: P.white, op: 0.08 }); }
        back += path(`M${tx} ${ty + th}Q${tx + 60} ${ty + th - 30} ${tx + 120} ${ty + th - 10}T${tx + 240} ${ty + th - 20}T${tx + tw} ${ty + th - 6}L${tx + tw} ${ty + th}Z`, mix(P.sand, P.slate, 0.3), { sw: 1.2 });
        for (const x of [60, 90, 330]) back += path(`M${x} ${ty + th - 10}q-10 -40 4 -80q6 40 -4 80Z`, mix(P.green, P.olive, 0.3), { sw: 1 });
        for (let i = 0; i < 12; i++) back += circle(r.range(tx + 10, tx + tw - 10), r.range(ty + 10, ty + th - 30), r.range(1, 2.4), 'none', { sw: 0.7, stroke: P.white, op: 0.8 });
        back += rect(tx - 6, ty - 6, tw + 12, th + 12, 'none', { sw: 6, stroke: '#0f141d' });
        back += rect(0, 236, 400, 64, '#2a3242', { sw: 0 }) + line(0, 236, 400, 236, { sw: 1.4 });
        if (o.sign) back += board(200, 10, 140, 16, o.sign, '#0f141d', P.sky, { max: 10 });
        if (amb(c)) for (const [k, x, y, s, f] of (o.species || ['cownose-ray', 'sand-tiger-shark']).map((k, i) => [k, [90, 280, 180][i % 3], [100, 150, 190][i % 3], [0.6, 0.5, 0.7][i % 3], i % 2])) back += beast(k, x, y, s, f);
        return {
          back, front,
          slots: { ...STD({ 'back-left': { x: 100, y: 248, s: 1.5 }, 'back-center': { x: 200, y: 246, s: 1.45 }, 'back-right': { x: 300, y: 248, s: 1.5 } }),
            'at-glass': { x: 160, y: 252, s: 1.6, face: 2 }, exhibit: { x: 220, y: 170, s: 1.2 }, 'exhibit-2': { x: 300, y: 120, s: 0.9 } },
          crowd: [{ x: 40, y: 244, s: 1.45 }, { x: 360, y: 246, s: 1.45 }, { x: 130, y: 248, s: 1.5 }, { x: 270, y: 250, s: 1.5 }, { x: 80, y: 262, s: 1.65 }, { x: 330, y: 264, s: 1.65 }, { x: 200, y: 268, s: 1.7 }, { x: 20, y: 290, s: 1.95 }, { x: 390, y: 292, s: 1.95 }],
        };
      }
      const hz = 120;
      back += sky(c, 0, 0, 400, hz + 4, { skyline: false });
      back += (o.skyline ? skyline(c, hz, 40, { tall: true }) : '') + treeline(c, hz + 4);
      // the habitat
      if (ex === 'yard') {
        back += rect(0, hz + 4, 400, 110, turf(c, mix(P.sand, P.olive, 0.35)), { sw: 0 }) + shade(0, hz + 4, 400, 110, 'dots', 0.25);
        back += path(`M300 ${hz + 40}q-6 -50 4 -60`, 'none', { sw: 4, stroke: P.woodDark }) + ellipse(306, hz - 24, 50, 12, winter(c) ? 'none' : mix(P.olive, P.green, 0.3), { sw: winter(c) ? 0 : 1.3 });
        back += path(`M20 ${hz + 60}q20 -30 50 -24q30 -4 40 24Z`, mix(P.gray, P.sand, 0.4), { sw: 1.3 }) + shade(20, hz + 30, 90, 30, 'hatch', 0.3);
      } else if (ex === 'pool' || ex === 'ice') {
        const iceC = mix(P.white, P.sky, 0.3);
        back += rect(0, hz + 4, 400, 110, ex === 'ice' ? iceC : mix(P.gray, P.sand, 0.3), { sw: 0 });
        back += path(`M0 ${hz + 40}Q60 ${hz - 10} 130 ${hz + 20}Q180 ${hz - 20} 250 ${hz + 30}L250 ${hz + 60}L0 ${hz + 60}Z`, ex === 'ice' ? mix(P.white, P.sky, 0.15) : mix(P.gray, P.slate, 0.2), { sw: 1.3 }) + shade(0, hz, 250, 60, 'hatch', 0.25);
        back += water(c, hz + 60, hz + 110, ex === 'ice' ? mix(P.teal, P.navy, 0.3) : mix(P.sea, P.teal, 0.4));
        back += rect(260, hz + 30, 140, 30, mix(P.gray, P.slate, 0.2), { sw: 1.2 });
      } else {
        // jungle: dense foliage, a log, hanging vines
        back += rect(0, hz + 4, 400, 110, mix(P.green, P.dark, 0.35), { sw: 0 });
        for (let i = 0; i < 30; i++) back += ellipse(r.range(-10, 410), r.range(hz - 20, hz + 100), r.range(16, 30), r.range(8, 14), mix(P.green, r.pick([P.olive, P.teal, P.sage]), r.range(0.1, 0.5)), { sw: 1 });
        back += capsule([[40, hz + 90], [220, hz + 70]], 12, P.woodDark);
        for (const x of [120, 260, 330]) back += path(`M${x} 0q-10 60 4 ${hz + 20}`, 'none', { sw: 1.4, stroke: P.olive });
      }
      // ambient animals from the registry where they exist
      if (amb(c)) for (const [i, k] of (o.species || []).entries()) back += beast(k, [250, 120, 330][i % 3], [hz + 80, hz + 96, hz + 66][i % 3], [0.9, 0.8, 0.7][i % 3], i % 2);
      // the moat wall, glass, the railing and the plaza
      const plaza = wet(c, o.plaza || mix(P.concrete, P.sand, 0.3));
      back += rect(0, 230, 400, 70, plaza, { sw: 0 }) + shade(0, 230, 400, 70, 'tile', 0.3) + line(0, 230, 400, 230, { sw: 1.4 });
      back += rect(0, 214, 400, 16, mix(P.concrete, P.gray, 0.3), { sw: 1.3 }) + shade(0, 214, 400, 16, 'brick', 0.5);
      if (o.glass) {
        back += rect(0, 130, 400, 84, mix(P.sky, P.white, 0.5), { sw: 0, op: 0.18 });
        for (let x = 0; x <= 400; x += 100) back += line(x, 130, x, 214, { sw: 2.4, stroke: P.slate });
        back += line(0, 130, 400, 130, { sw: 2, stroke: P.slate });
        for (let x = 30; x < 400; x += 100) back += line(x, 200, x + 30, 140, { sw: 2, stroke: P.white, op: 0.45 }) + line(x + 12, 204, x + 36, 156, { sw: 1, stroke: P.white, op: 0.4 });
      }
      const rc = o.rail || mix(P.wood, P.dark, 0.2);
      for (let x = 10; x < 400; x += 56) back += capsule([[x, 232], [x, 196]], 3, rc);
      back += capsule([[-5, 196], [405, 196]], 4, rc) + line(-5, 214, 405, 214, { sw: 1.4, stroke: rc });
      if (c.wx === 'snow') back += rect(0, 192, 400, 3, '#fff', { sw: 0 });
      // the information panel on the rail
      const nm = o.sign || 'ANIMAL YARD';
      back += capsule([[46, 232], [46, 196]], 2.4, P.dark) + rect(10, 160, 74, 40, PARKGREEN, { sw: 1.3, rx: 2 }) + text(47, 172, nm, { size: fit(nm, 66, 8), fill: P.white }) + rect(18, 178, 24, 16, P.cream, { sw: 0.8 }) + line(48, 182, 76, 182, { sw: 0.8, stroke: P.white }) + line(48, 188, 72, 188, { sw: 0.8, stroke: P.white });
      back += groundFx(c, 240, 298);
      if (after(c)) back += lamp(c, 380, 240, 170);
      front += precip(c);
      return {
        back, front,
        slots: { ...STD({ 'back-left': { x: 110, y: 244, s: 1.5 }, 'back-center': { x: 210, y: 242, s: 1.45 }, 'back-right': { x: 300, y: 246, s: 1.5 } }),
          'at-rail': { x: 160, y: 248, s: 1.6, face: 2 }, exhibit: { x: 240, y: hz + 84, s: 1.0 }, 'exhibit-2': { x: 330, y: hz + 62, s: 0.8 } },
        crowd: [{ x: 120, y: 236, s: 1.4 }, { x: 280, y: 236, s: 1.4 }, { x: 30, y: 240, s: 1.45 }, { x: 370, y: 242, s: 1.45 }, { x: 160, y: 254, s: 1.6 }, { x: 250, y: 258, s: 1.65 }, { x: 70, y: 274, s: 1.8 }, { x: 340, y: 276, s: 1.8 }, { x: 395, y: 294, s: 1.95 }],
      };
    },
  },

};

export const locations = [
  // park-lawn
  { id: 'prospect-park-long-meadow', name: 'Long Meadow', hood: 'Prospect Park', borough: 'Brooklyn', base: 'park-lawn',
    opts: { sign: 'LONG MEADOW', skyline: 'low', landmark: 'none', kites: true, blanket: P.red }, tags: ['park', 'lawn', 'picnic'] },
  { id: 'central-park-sheep-meadow', name: 'Sheep Meadow', hood: 'Central Park', borough: 'Manhattan', base: 'park-lawn',
    opts: { sign: 'SHEEP MEADOW', skyline: 'tall', landmark: 'none', path: false, blanket: P.blue }, tags: ['park', 'lawn', 'picnic'] },
  { id: 'flushing-meadows-globe-lawn', name: 'Lawn by the steel globe', hood: 'Flushing Meadows–Corona Park', borough: 'Queens', base: 'park-lawn',
    opts: { sign: 'FLUSHING MEADOWS', skyline: 'none', landmark: 'globe', blanket: P.yellow }, tags: ['park', 'lawn', 'landmark'] },
  { id: 'van-cortlandt-parade-ground', name: 'Parade Ground', hood: 'Van Cortlandt Park', borough: 'Bronx', base: 'park-lawn',
    opts: { sign: 'VAN CORTLANDT PARK', skyline: 'hills', landmark: 'flagpole', blanket: P.plum }, tags: ['park', 'lawn', 'running'] },
  { id: 'clove-lakes-park', name: 'Lakeside lawn', hood: 'Clove Lakes Park', borough: 'Staten Island', base: 'park-lawn',
    opts: { sign: 'CLOVE LAKES PARK', skyline: 'hills', landmark: 'lake', path: true, blanket: P.teal }, tags: ['park', 'lawn', 'lake'] },
  { id: 'central-park-great-lawn-boathouse', name: 'Lakeside lawn by the boathouse', hood: 'Central Park', borough: 'Manhattan', base: 'park-lawn',
    opts: { sign: 'THE LAKE', skyline: 'tall', landmark: 'boathouse', path: true, blanket: P.white }, tags: ['park', 'lawn', 'lake'] },

  // park-bench-walk
  { id: 'central-park-the-mall', name: 'The Mall', hood: 'Central Park', borough: 'Manhattan', base: 'park-bench-walk',
    opts: { backdrop: 'elms', paving: 'hex', benchColor: PARKGREEN }, tags: ['park', 'bench', 'walk'] },
  { id: 'washington-square-park', name: 'Under the arch', hood: 'Greenwich Village', borough: 'Manhattan', base: 'park-bench-walk',
    opts: { backdrop: 'arch', paving: 'brick', sign: 'WASHINGTON SQ PARK', benchColor: PARKGREEN }, tags: ['park', 'bench', 'landmark'] },
  { id: 'fort-greene-park', name: 'Walk below the monument', hood: 'Fort Greene', borough: 'Brooklyn', base: 'park-bench-walk',
    opts: { backdrop: 'column', paving: 'hex', sign: 'FORT GREENE PARK', benchColor: mix(PARKGREEN, P.teal, 0.4) }, tags: ['park', 'bench', 'landmark'] },
  { id: 'astoria-park-promenade', name: 'Promenade by the river', hood: 'Astoria', borough: 'Queens', base: 'park-bench-walk',
    opts: { backdrop: 'bridge', paving: 'gravel', sign: 'ASTORIA PARK', benchColor: P.wood }, tags: ['park', 'bench', 'waterfront'] },
  { id: 'st-marys-park-bronx', name: 'Benches on the hill walk', hood: 'Mott Haven', borough: 'Bronx', base: 'park-bench-walk',
    opts: { backdrop: 'buildings', paving: 'hex', sign: "ST. MARY'S PARK", lamps: true, benchColor: mix(P.navy, PARKGREEN, 0.5) }, tags: ['park', 'bench'] },
  // playground
  { id: 'tompkins-square-playground', name: 'Playground on Avenue A', hood: 'East Village', borough: 'Manhattan', base: 'playground',
    opts: { sign: 'TOMPKINS SQ PLAYGROUND', backdrop: 'rowhouses', palette: 'primary', surfaceColor: mix(P.rust, P.brick, 0.4) }, tags: ['park', 'playground', 'kids'] },
  { id: 'mccarren-park-playground', name: 'Playground by the ballfields', hood: 'Williamsburg', borough: 'Brooklyn', base: 'playground',
    opts: { sign: 'McCARREN PLAYGROUND', backdrop: 'trees', palette: 'green', surfaceColor: mix(P.teal, P.sea, 0.4) }, tags: ['park', 'playground', 'kids'] },
  { id: 'travers-park-playground', name: 'Playground on 78th Street', hood: 'Jackson Heights', borough: 'Queens', base: 'playground',
    opts: { sign: 'TRAVERS PARK', backdrop: 'rowhouses', palette: 'pastel', surfaceColor: mix(P.blue, P.sky, 0.3) }, tags: ['park', 'playground', 'kids'] },
  { id: 'patterson-houses-playground', name: 'Houses playground', hood: 'Mott Haven', borough: 'Bronx', base: 'playground',
    opts: { sign: 'PATTERSON PLAYGROUND', backdrop: 'towers', palette: 'primary', surfaceColor: mix(P.green, P.slate, 0.4) }, tags: ['park', 'playground', 'kids', 'nycha'] },
  { id: 'faber-park-playground', name: 'Sandy playground by the Kill', hood: 'Port Richmond', borough: 'Staten Island', base: 'playground',
    opts: { sign: 'FABER PARK', backdrop: 'trees', palette: 'green', surface: 'sand', spray: false }, tags: ['park', 'playground', 'kids'] },

  // park-court
  { id: 'west-4th-street-courts', name: 'The cage on West 4th', hood: 'Greenwich Village', borough: 'Manhattan', base: 'park-court',
    opts: { game: 'basketball', backdrop: 'buildings', surface: mix(P.navy, P.slate, 0.4), lines: P.yellow, sign: 'W 4 ST COURTS', bleachers: false }, tags: ['park', 'court', 'basketball'] },
  { id: 'rucker-park', name: 'Holcombe Rucker Park', hood: 'Harlem', borough: 'Manhattan', base: 'park-court',
    opts: { game: 'basketball', backdrop: 'towers', surface: mix(P.blue, P.sky, 0.2), mural: 'HARLEM HOOPS', bleachers: true, backboard: P.cream }, tags: ['park', 'court', 'basketball'] },
  { id: 'coney-island-handball', name: 'Handball courts off the boardwalk', hood: 'Coney Island', borough: 'Brooklyn', base: 'park-court',
    opts: { game: 'handball', backdrop: 'el', surface: mix(P.red, P.rust, 0.5), wall: mix(P.sea, P.slate, 0.4), sign: 'WEST 3 ST HANDBALL' }, tags: ['park', 'court', 'handball'] },
  { id: 'mullaly-park-courts', name: 'Courts under the el', hood: 'Concourse', borough: 'Bronx', base: 'park-court',
    opts: { game: 'basketball', backdrop: 'el', surface: mix(P.green, P.slate, 0.55), sign: 'MULLALY PARK', bleachers: true }, tags: ['park', 'court', 'basketball'] },
  { id: 'kissena-park-handball', name: 'Handball wall by the lake', hood: 'Flushing', borough: 'Queens', base: 'park-court',
    opts: { game: 'handball', backdrop: 'trees', surface: mix(P.green, P.sage, 0.3), wall: mix(P.cream, P.sand, 0.4), lines: P.navy, sign: 'KISSENA PARK' }, tags: ['park', 'court', 'handball'] },

  // beach-boardwalk
  { id: 'coney-island-boardwalk', name: 'Riegelmann Boardwalk', hood: 'Coney Island', borough: 'Brooklyn', base: 'beach-boardwalk',
    opts: { boardwalk: 'wood', landmark: 'tower', umbrellas: 5, sign: 'CONEY ISLAND BEACH' }, tags: ['beach', 'boardwalk', 'summer'] },
  { id: 'brighton-beach', name: 'Brighton Beach sand', hood: 'Brighton Beach', borough: 'Brooklyn', base: 'beach-boardwalk',
    opts: { boardwalk: 'none', landmark: 'apartments', umbrellas: 4, palette: 3, sign: 'NO SWIMMING' }, tags: ['beach', 'summer'] },
  { id: 'rockaway-beach-90th', name: 'Beach 90th Street', hood: 'Rockaway Beach', borough: 'Queens', base: 'beach-boardwalk',
    opts: { boardwalk: 'concrete', landmark: 'jetty', umbrellas: 3, palette: 2, sign: 'BEACH 90 ST' }, tags: ['beach', 'boardwalk', 'surf'] },
  { id: 'orchard-beach', name: 'Orchard Beach', hood: 'Pelham Bay Park', borough: 'Bronx', base: 'beach-boardwalk',
    opts: { boardwalk: 'none', landmark: 'pavilion', umbrellas: 6, palette: 1, sand: mix(P.sand, P.white, 0.3), sea: mix(P.sea, P.slate, 0.4) }, tags: ['beach', 'summer'] },
  { id: 'south-beach-staten-island', name: 'South Beach', hood: 'South Beach', borough: 'Staten Island', base: 'beach-boardwalk',
    opts: { boardwalk: 'none', landmark: 'bridge', umbrellas: 2, palette: 4, lifeguard: false, sign: 'SOUTH BEACH' }, tags: ['beach', 'bridge'] },
  // amusement-midway
  { id: 'coney-island-midway', name: 'Midway off the Bowery', hood: 'Coney Island', borough: 'Brooklyn', base: 'amusement-midway',
    opts: { booths: ['RING TOSS', 'BALL TOSS', 'WATER RACE'], palette: 'red', wheel: true, coaster: true, ground: 'asphalt' }, tags: ['amusement', 'summer', 'boardwalk'] },
  { id: 'coney-island-arcade-row', name: 'Arcade row by the wheel', hood: 'Coney Island', borough: 'Brooklyn', base: 'amusement-midway',
    opts: { booths: ['ROLL-A-BALL', 'BALLOON DARTS', 'FRIED CLAMS'], palette: 'blue', wheel: true, coaster: false, wheelColor: P.mustard, ground: 'asphalt' }, tags: ['amusement', 'summer'] },
  { id: 'central-park-kiddie-rides', name: 'Kiddie rides by the rink', hood: 'Central Park', borough: 'Manhattan', base: 'amusement-midway',
    opts: { booths: ['DUCK POND', 'FROG HOP', 'COTTON CANDY'], palette: 'green', wheel: false, coaster: false, carousel: true, skyline: true, ground: 'asphalt' }, tags: ['amusement', 'kids', 'park'] },
  { id: 'queens-county-fair', name: 'County fair on the farm', hood: 'Glen Oaks', borough: 'Queens', base: 'amusement-midway',
    opts: { booths: ['PIE CONTEST', 'HOOP SHOT', 'CORN DOGS'], palette: 'yellow', booth: 'tent', wheel: true, coaster: false, tents: true, ground: 'grass' }, tags: ['amusement', 'fair', 'fall'] },
  { id: 'richmond-county-fair', name: 'Fairgrounds midway', hood: 'Historic Richmond Town', borough: 'Staten Island', base: 'amusement-midway',
    opts: { booths: ['MILK BOTTLES', 'GUESS YOUR WEIGHT', 'ZEPPOLE'], palette: 'blue', booth: 'tent', wheel: false, coaster: false, carousel: true, tents: false, ground: 'grass' }, tags: ['amusement', 'fair'] },

  // community-garden
  { id: 'la-plaza-cultural-garden', name: 'La Plaza Cultural', hood: 'Loisaida', borough: 'Manhattan', base: 'community-garden',
    opts: { sign: 'LA PLAZA CULTURAL', casita: true, casitaColor: P.yellow, flag: 'pr', mural: 'LOISAIDA', fence: 'iron', backdrop: 'tenements' }, tags: ['garden', 'community'] },
  { id: 'garden-of-happiness', name: 'Garden of Happiness', hood: 'Crotona', borough: 'Bronx', base: 'community-garden',
    opts: { sign: 'GARDEN OF HAPPINESS', casita: true, casitaColor: P.sea, flag: 'pr', mural: '', fence: 'chainlink', backdrop: 'tenements' }, tags: ['garden', 'community'] },
  { id: 'hattie-carthan-garden', name: 'Hattie Carthan Community Garden', hood: 'Bed-Stuy', borough: 'Brooklyn', base: 'community-garden',
    opts: { sign: 'HATTIE CARTHAN GARDEN', casita: false, mural: 'GROW BED-STUY', fence: 'iron', backdrop: 'rowhouses', sunflowers: true }, tags: ['garden', 'community'] },
  { id: 'smiling-hogshead-ranch', name: 'Garden on the old rail spur', hood: 'Long Island City', borough: 'Queens', base: 'community-garden',
    opts: { sign: 'HOGSHEAD RANCH', casita: true, casitaColor: P.rose, flag: 'none', mural: '', fence: 'chainlink', backdrop: 'towers' }, tags: ['garden', 'community'] },
  { id: 'snug-harbor-heritage-farm', name: 'Heritage farm beds', hood: 'Livingston', borough: 'Staten Island', base: 'community-garden',
    opts: { sign: 'HERITAGE FARM', casita: true, casitaColor: P.red, flag: 'none', mural: '', fence: 'iron', backdrop: 'rowhouses', sunflowers: true }, tags: ['garden', 'farm'] },

  // dog-run
  { id: 'tompkins-square-dog-run', name: 'Dog run on 7th Street', hood: 'East Village', borough: 'Manhattan', base: 'dog-run',
    opts: { sign: 'TOMPKINS DOG RUN', surface: 'gravel', backdrop: 'buildings', pool: true, dogs: 4 }, tags: ['park', 'dogs'] },
  { id: 'hillside-dog-park', name: 'Hillside Dog Park', hood: 'Brooklyn Heights', borough: 'Brooklyn', base: 'dog-run',
    opts: { sign: 'HILLSIDE DOG PARK', surface: 'dirt', backdrop: 'trees', pool: false, dogs: 5 }, tags: ['park', 'dogs'] },
  { id: 'little-bay-dog-run', name: 'Dog run by the bridge', hood: 'Bayside', borough: 'Queens', base: 'dog-run',
    opts: { sign: 'LITTLE BAY DOG RUN', surface: 'sand', backdrop: 'bridge', pool: true, dogs: 3 }, tags: ['park', 'dogs', 'waterfront'] },
  { id: 'williamsbridge-oval-dog-run', name: 'Oval dog run', hood: 'Norwood', borough: 'Bronx', base: 'dog-run',
    opts: { sign: 'OVAL DOG RUN', surface: 'turf', backdrop: 'buildings', dogs: 2 }, tags: ['park', 'dogs'] },
  { id: 'silver-lake-dog-run', name: 'Dog run by the reservoir', hood: 'Silver Lake', borough: 'Staten Island', base: 'dog-run',
    opts: { sign: 'SILVER LAKE DOG RUN', surface: 'gravel', backdrop: 'water', dogs: 3 }, tags: ['park', 'dogs'] },

  // public-pool
  { id: 'mccarren-park-pool', name: 'McCarren Park Pool', hood: 'Williamsburg', borough: 'Brooklyn', base: 'public-pool',
    opts: { sign: 'McCARREN POOL', bathhouse: 'arches' }, tags: ['pool', 'summer'] },
  { id: 'astoria-park-pool', name: 'Astoria Pool', hood: 'Astoria', borough: 'Queens', base: 'public-pool',
    opts: { sign: 'ASTORIA POOL', bathhouse: 'modern', bridge: true, water: mix(P.sky, P.blue, 0.3) }, tags: ['pool', 'summer', 'bridge'] },
  { id: 'crotona-park-pool', name: 'Crotona Pool', hood: 'Crotona', borough: 'Bronx', base: 'public-pool',
    opts: { sign: 'CROTONA POOL', bathhouse: 'deco', deck: mix(P.sand, P.white, 0.4) }, tags: ['pool', 'summer'] },
  { id: 'hamilton-fish-pool', name: 'Hamilton Fish Pool', hood: 'Lower East Side', borough: 'Manhattan', base: 'public-pool',
    opts: { sign: 'HAMILTON FISH POOL', bathhouse: 'brick', lanes: true }, tags: ['pool', 'summer'] },
  { id: 'lyons-pool', name: 'Lyons Pool', hood: 'Tompkinsville', borough: 'Staten Island', base: 'public-pool',
    opts: { sign: 'LYONS POOL', bathhouse: 'brick', lanes: false, water: mix(P.sea, P.teal, 0.3), deck: mix(P.concrete, P.sand, 0.3) }, tags: ['pool', 'summer'] },
  // ballfield
  { id: 'heckscher-ballfields', name: 'Heckscher Ballfields', hood: 'Central Park', borough: 'Manhattan', base: 'ballfield',
    opts: { sign: 'HECKSCHER FIELD 3', backdrop: 'towers', fence: PARKGREEN }, tags: ['park', 'baseball', 'softball'] },
  { id: 'prospect-park-parade-ground', name: 'Parade Ground diamonds', hood: 'Flatbush', borough: 'Brooklyn', base: 'ballfield',
    opts: { sign: 'PARADE GROUND 7', backdrop: 'trees', bleachers: true, fence: P.navy }, tags: ['park', 'baseball', 'little league'] },
  { id: 'macombs-dam-park', name: 'Ballfield across from the stadium', hood: 'Concourse', borough: 'Bronx', base: 'ballfield',
    opts: { sign: 'MACOMBS DAM FIELD', backdrop: 'stadium', bleachers: true, dirt: mix(P.rust, P.brick, 0.3) }, tags: ['park', 'baseball'] },
  { id: 'flushing-meadows-ballfield', name: 'Ballfield by the bay', hood: 'Flushing Meadows–Corona Park', borough: 'Queens', base: 'ballfield',
    opts: { sign: 'FIELD 12', backdrop: 'el', fence: mix(P.blue, P.slate, 0.3) }, tags: ['park', 'baseball', 'cricket'] },
  { id: 'great-kills-park-fields', name: 'Ballfields by the marina', hood: 'Great Kills', borough: 'Staten Island', base: 'ballfield',
    opts: { sign: 'GREAT KILLS PARK', backdrop: 'water', dirt: mix(P.sand, P.rust, 0.35), bleachers: true }, tags: ['park', 'softball'] },

  // fishing-pier
  { id: 'canarsie-pier', name: 'Canarsie Pier', hood: 'Canarsie', borough: 'Brooklyn', base: 'fishing-pier',
    opts: { sign: 'CANARSIE PIER', backdrop: 'planes', deck: 'concrete', rail: P.navy, rods: 3 }, tags: ['pier', 'fishing', 'jamaica bay'] },
  { id: 'steeplechase-pier', name: 'Steeplechase Pier', hood: 'Coney Island', borough: 'Brooklyn', base: 'fishing-pier',
    opts: { sign: 'STEEPLECHASE PIER', backdrop: 'sea', deck: 'wood', rail: mix(P.wood, P.dark, 0.3), rods: 4, cooler: P.blue }, tags: ['pier', 'fishing', 'ocean'] },
  { id: 'ferry-point-pier', name: 'Fishing pier under the bridge', hood: 'Throggs Neck', borough: 'Bronx', base: 'fishing-pier',
    opts: { sign: 'FERRY POINT PARK', backdrop: 'bridge', deck: 'concrete', rail: PARKGREEN, rods: 2 }, tags: ['pier', 'fishing', 'bridge'] },
  { id: 'hudson-river-pier-84', name: 'Pier 84', hood: "Hell's Kitchen", borough: 'Manhattan', base: 'fishing-pier',
    opts: { sign: 'PIER 84', backdrop: 'skyline', deck: 'wood', rail: P.slate, rods: 2, cooler: P.yellow }, tags: ['pier', 'fishing', 'hudson'] },
  { id: 'lemon-creek-pier', name: 'Lemon Creek Pier', hood: "Prince's Bay", borough: 'Staten Island', base: 'fishing-pier',
    opts: { sign: 'LEMON CREEK PIER', backdrop: 'marsh', deck: 'wood', rail: mix(P.wood, P.gray, 0.4), rods: 3, cooler: P.white }, tags: ['pier', 'fishing', 'marsh'] },

  // botanic-garden
  { id: 'brooklyn-botanic-cherry-esplanade', name: 'Cherry Esplanade', hood: 'Prospect Heights', borough: 'Brooklyn', base: 'botanic-garden',
    opts: { mode: 'cherry', season: 'spring', bloom: P.pink, sign: 'CHERRY ESPLANADE' }, tags: ['garden', 'spring', 'botanic'] },
  { id: 'nybg-conservatory', name: 'The glasshouse lawn', hood: 'Bedford Park', borough: 'Bronx', base: 'botanic-garden',
    opts: { mode: 'conservatory', sign: 'CONSERVATORY' }, tags: ['garden', 'botanic', 'landmark'] },
  { id: 'nybg-palm-dome', name: 'Under the palm dome', hood: 'Bedford Park', borough: 'Bronx', base: 'botanic-garden',
    opts: { mode: 'greenhouse', sign: 'PALMS OF THE WORLD' }, tags: ['garden', 'botanic', 'greenhouse'] },
  { id: 'central-park-conservatory-garden', name: 'Conservatory Garden', hood: 'East Harlem', borough: 'Manhattan', base: 'botanic-garden',
    opts: { mode: 'formal', sign: 'CONSERVATORY GARDEN', bloom: P.plum, pergola: true, fountain: true, skyline: true }, tags: ['garden', 'park'] },
  { id: 'queens-botanical-garden-roses', name: 'Rose garden walk', hood: 'Flushing', borough: 'Queens', base: 'botanic-garden',
    opts: { mode: 'formal', sign: 'ROSE GARDEN', bloom: P.red, pergola: false, fountain: true }, tags: ['garden', 'botanic'] },
  { id: 'snug-harbor-scholars-garden', name: "Chinese scholar's garden", hood: 'Livingston', borough: 'Staten Island', base: 'botanic-garden',
    opts: { mode: 'moongate', sign: 'SCHOLAR GARDEN' }, tags: ['garden', 'botanic'] },

  // zoo-exhibit
  { id: 'bronx-zoo-african-plains', name: 'Plains overlook', hood: 'West Farms', borough: 'Bronx', base: 'zoo-exhibit',
    opts: { exhibit: 'yard', sign: 'AFRICAN PLAINS', species: ['ostrich'] }, tags: ['zoo', 'animals'] },
  { id: 'central-park-zoo-sea-lions', name: 'Sea lion pool', hood: 'Central Park', borough: 'Manhattan', base: 'zoo-exhibit',
    opts: { exhibit: 'pool', sign: 'SEA LIONS', glass: true, skyline: true }, tags: ['zoo', 'animals'] },
  { id: 'prospect-park-zoo-jungle', name: 'Primate house yard', hood: 'Prospect Park', borough: 'Brooklyn', base: 'zoo-exhibit',
    opts: { exhibit: 'jungle', sign: 'BABOON ROCK', rail: P.dark }, tags: ['zoo', 'animals', 'kids'] },
  { id: 'queens-zoo-aviary', name: 'Penguin rocks', hood: 'Flushing Meadows–Corona Park', borough: 'Queens', base: 'zoo-exhibit',
    opts: { exhibit: 'ice', sign: 'PENGUINS', glass: true, species: ['penguin', 'penguin'] }, tags: ['zoo', 'animals'] },
  { id: 'new-york-aquarium-tank', name: 'Shark tank gallery', hood: 'Coney Island', borough: 'Brooklyn', base: 'zoo-exhibit',
    opts: { exhibit: 'tank', sign: 'OCEAN WONDERS', species: ['sand-tiger-shark', 'cownose-ray', 'striped-bass'] }, tags: ['aquarium', 'animals', 'indoor'] },
  { id: 'staten-island-zoo-yard', name: 'Farm yard', hood: 'West Brighton', borough: 'Staten Island', base: 'zoo-exhibit',
    opts: { exhibit: 'yard', sign: 'CHILDREN\'S FARM', species: ['chicken', 'rooster', 'turkey'], rail: P.red }, tags: ['zoo', 'animals', 'kids'] },
];
