// sets/homes.js — home and residential-building sets: kitchens, living rooms, bedrooms, bathrooms,
// lobbies, landings, rooftops, fire escapes, stoops and backyards, plus named NYC locations built from them.
// Contract: dev/STUDIO.md §5; conventions: js/sets/reference.js. Every base draws no cast and returns
// { back, front, slots, crowd }. Every opt a location passes has a default in its base (see def()).
import { INK, P, rect, circle, ellipse, path, poly, line, text as inkText, g, capsule, shade, mix, sky, precip, pool, scaled } from '../ink.js';
import { prop, PROPS } from '../props.js';
import { head, animal } from '../figure.js';

// ---- shared bits ------------------------------------------------------------
// While a mirrored set is drawn (opts.flip), lettering is mirrored back in place so it still reads.
let UNFLIP = false;
const text = (x, y, str, o) => (UNFLIP ? g(inkText(x, y, str, o), { tf: `translate(${2 * x} 0) scale(-1 1)` }) : inkText(x, y, str, o));
const rep = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
const has = n => !!(n && PROPS[n]);
// a registry prop, or nothing when it has not been drawn yet
const pr = (n, x, y, s) => (has(n) ? prop(n, x, y, s) : '');
// a prop scaled to fit a box of at most w x h
const fit = (n, x, y, w, h, max = 2.2) => (has(n) ? prop(n, x, y, Math.min(max, w / PROPS[n].w, h / PROPS[n].h)) : '');
// location opts over base defaults; a default may be a function of the seeded random
function def(c, d) {
  const o = { ...(c.opts || {}) };
  for (const k of Object.keys(d)) if (o[k] == null) o[k] = typeof d[k] === 'function' ? d[k](c.r) : d[k];
  return o;
}
const WALLS = { cream: P.cream, sage: mix(P.cream, P.sage, 0.4), rose: mix(P.cream, P.rose, 0.4), sky: mix(P.cream, P.sky, 0.5), butter: mix(P.sand, P.mustard, 0.25), sea: mix(P.cream, P.sea, 0.35), lilac: mix(P.cream, P.plum, 0.22), peach: mix(P.cream, P.orange, 0.25), white: P.white, gray: mix(P.white, P.gray, 0.45) };
const wallOf = (c, k) => WALLS[k] || (typeof k === 'string' && k[0] === '#' ? k : c.r.pick(Object.values(WALLS)));
const lamplight = (c, x, y, k = 1, col = P.glow) => { pool(c, x, y, 22 * k, 18 * k, col, 0.2); pool(c, x, y + 6 * k, 50 * k, 38 * k, col, 0.1); pool(c, x, y + 12 * k, 84 * k, 56 * k, col, 0.05); };
const HOUR = { late: 2.6, dawn: 5.9, morning: 8.75, midday: 12.4, afternoon: 15.8, dusk: 18.5, night: 22.2 };
function wallClock(c, x, y, rr, rim = P.dark) {
  const h = HOUR[c.t], ma = (h % 1) * 2 * Math.PI, ha = ((h % 12) / 12) * 2 * Math.PI;
  let s = circle(x, y, rr + 2, rim, { sw: 1.2 }) + circle(x, y, rr, P.white, { sw: 1 });
  for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; s += line(x + Math.sin(a) * rr * 0.78, y - Math.cos(a) * rr * 0.78, x + Math.sin(a) * rr * 0.9, y - Math.cos(a) * rr * 0.9, { sw: 0.8 }); }
  return s + line(x, y, x + Math.sin(ha) * rr * 0.5, y - Math.cos(ha) * rr * 0.5, { sw: 1.8 }) + line(x, y, x + Math.sin(ma) * rr * 0.76, y - Math.cos(ma) * rr * 0.76, { sw: 1 });
}
const outlet = (x, y) => rect(x - 3.5, y - 5, 7, 10, P.white, { rx: 1, sw: 0.9 }) + line(x - 1.2, y - 3, x - 1.2, y - 1, { sw: 0.7 }) + line(x + 1.2, y - 3, x + 1.2, y - 1, { sw: 0.7 }) + line(x - 1.2, y + 1.5, x - 1.2, y + 3.5, { sw: 0.7 }) + line(x + 1.2, y + 1.5, x + 1.2, y + 3.5, { sw: 0.7 });
const frame = (x, y, w, h, inner = P.sky, col = P.woodDark) => rect(x, y, w, h, col, { sw: 1.2 }) + rect(x + 3, y + 3, w - 6, h - 6, inner, { sw: 0.8 });
// a framed photo with two heads in it
function photo(c, x, y, w, h, col) {
  const a = c.extra(), b = c.extra();
  return frame(x, y, w, h, mix(P.sky, P.white, 0.4), col || c.r.pick([P.woodDark, P.mustard, P.dark]))
    + scaled(x + w * 0.36, y + h * 0.55, h / 42, () => head(a, 0, 0, 'front')) + scaled(x + w * 0.66, y + h * 0.58, h / 46, () => head(b, 0, 0, 'front'))
    + rect(x + 3, y + h - 8, w - 6, 5, mix(c.r.pick([P.olive, P.teal, P.rust]), P.white, 0.2), { sw: 0 }) + rect(x + 3, y + 3, w - 6, h - 6, 'none', { sw: 0.8 });
}
// a landscape print
const print = (x, y, w, h, col = P.sea, fr = P.dark) => frame(x, y, w, h, col, fr) + path(`M${x + 4} ${y + h - 4}l${w * 0.3} ${-h * 0.5}l${w * 0.18} ${h * 0.25}l${w * 0.14} ${-h * 0.15}l${w * 0.3} ${h * 0.4}z`, P.white, { sw: 0.7 }) + circle(x + w * 0.75, y + h * 0.3, Math.min(w, h) * 0.1, P.yellow, { sw: 0.6 });
// a wall calendar from a corner business (invented names)
function calendar(c, x, y, name, w = 26, h = 36) {
  const top = c.r.pick([P.red, P.green, P.blue, P.mustard]);
  let s = line(x + w / 2, y - 4, x + w / 2, y, { sw: 0.8 }) + rect(x, y, w, h, P.white, { sw: 1 }) + rect(x + 2, y + 2, w - 4, h * 0.42, top, { sw: 0.7 });
  s += path(`M${x + 4} ${y + h * 0.4}l${w * 0.25} -9l${w * 0.2} 5l${w * 0.25} -7l${w * 0.15} 11z`, mix(top, P.white, 0.5), { sw: 0 });
  s += text(x + w / 2, y + h * 0.42 + 6, name || c.r.pick(['GOLDEN WOK', 'LA ISLA', 'SUNRISE DELI', 'LUCKY PHARMACY', 'NEW CHINA', 'ACE TRAVEL', 'EL MANANTIAL', 'STAR BAKERY']), { size: 4, weight: 'bold' });
  for (let i = 0; i < 4; i++) s += line(x + 3, y + h * 0.42 + 10 + i * 4.5, x + w - 3, y + h * 0.42 + 10 + i * 4.5, { sw: 0.5, op: 0.45 });
  return s;
}
// a tall glass prayer candle (veladora) with a coloured sleeve; flickers after dark
function veladora(c, x, y, col = P.red) {
  let s = rect(x - 4, y - 18, 8, 18, mix(col, P.white, 0.2), { sw: 1, rx: 1 }) + rect(x - 4, y - 14, 8, 9, P.white, { sw: 0.6 }) + circle(x, y - 10, 2, mix(col, P.yellow, 0.4), { sw: 0.4 });
  const fl = path(`M${x - 1.6} ${y - 18}Q${x} ${y - 25} ${x + 1.6} ${y - 18}Z`, P.yellow, { sw: 0.6 });
  s += fl;
  if (c.dark) { c.lit(fl); pool(c, x, y - 20, 14, 12, P.glow, 0.3); }
  return s;
}
// a small tricolour flag or pennant pinned up: cols left to right (dir v) or top to bottom (dir h)
function flag(x, y, w, h, cols, dir = 'v') {
  if (cols[0] === 'v' || cols[0] === 'h') { dir = cols[0]; cols = cols.slice(1); }
  const n = cols.length;
  let s = '';
  cols.forEach((col, i) => { s += dir === 'v' ? rect(x + i * w / n, y, w / n, h, col, { sw: 0 }) : rect(x, y + i * h / n, w, h / n, col, { sw: 0 }); });
  return s + rect(x, y, w, h, 'none', { sw: 1 }) + circle(x + 2, y + 2, 1, P.steel, { sw: 0.4 }) + circle(x + w - 2, y + 2, 1, P.steel, { sw: 0.4 });
}
// a cast-iron radiator, feet at y
function radiator(x, y, w, h, col = mix(P.steel, P.white, 0.3)) {
  let s = rect(x + 3, y - 4, w - 6, 4, P.dark, { sw: 1 });
  const n = Math.max(4, Math.round(w / 7)), cw = w / n;
  for (let i = 0; i < n; i++) s += rect(x + i * cw, y - h, cw, h - 3, col, { rx: cw / 2, sw: 1.1 }) + line(x + i * cw + cw / 2, y - h + 5, x + i * cw + cw / 2, y - 8, { sw: 0.6, op: 0.4 });
  s += rect(x - 2, y - h * 0.82, w + 4, 4, col, { rx: 2, sw: 1 });
  s += capsule([[x + w, y - 10], [x + w + 8, y - 10]], 3, P.steel) + circle(x + w + 10, y - 10, 3.4, P.red, { sw: 1 });
  return s;
}
// a floor from y down
const FLOORS = { wood: [P.wood, 'planks'], oak: [mix(P.wood, P.sand, 0.4), 'planks'], dark: [P.woodDark, 'planks'], checker: [P.cream, 'checker'], tile: [mix(P.white, P.gray, 0.3), 'smalltile'], lino: [mix(P.sand, P.olive, 0.18), 'dots'], carpet: [mix(P.rose, P.sand, 0.4), 'dots'], terrazzo: [mix(P.concrete, P.white, 0.35), 'dots'], hex: [P.white, 'smalltile'], parquet: [mix(P.wood, P.mustard, 0.25), 'cross'] };
function floor(c, y, kind = 'wood', base = P.white) {
  const [col, pt] = FLOORS[kind] || FLOORS.wood;
  let s = rect(0, y, 400, 300 - y, col, { sw: 0 }) + shade(0, y, 400, 300 - y, pt, kind === 'checker' ? 0.7 : 0.55);
  if (base) s += rect(0, y - 7, 400, 7, base, { sw: 1.2 });
  return s + line(0, y, 400, y, { sw: 1.4 });
}
// a plain chair seen from the side: seat top at sy, feet at fy, back on the far side from dir (dir 1 = sitter faces right)
function sideChair(x, sy, fy, dir, col, o = {}) {
  const k = (fy - sy) / 46, bx = x - dir * 15 * k, w = 30 * k;
  let s = capsule([[bx, fy], [bx, sy - 44 * k]], 2.6 * k, col);
  if (o.slats !== false) s += capsule([[bx, sy - 40 * k], [bx, sy - 22 * k]], 6 * k, col);
  s += rect(Math.min(bx, bx + dir * w), sy, w, 5 * k, o.seat || col, { sw: 1.2, rx: 1.5 }) + capsule([[bx + dir * (w - 2 * k), sy + 5 * k], [bx + dir * (w - 2 * k), fy]], 2.6 * k, col);
  return s + capsule([[bx, sy + 28 * k], [bx + dir * (w - 2 * k), sy + 28 * k]], 1.3 * k, col);
}
// a white plastic stacking chair, seen front-on: seat top at sy, feet at fy
function plasticChair(x, sy, fy, col = P.white) {
  const k = (fy - sy) / 46;
  let s = path(`M${x - 20 * k} ${sy}Q${x - 22 * k} ${sy - 30 * k} ${x - 16 * k} ${sy - 46 * k}Q${x} ${sy - 52 * k} ${x + 16 * k} ${sy - 46 * k}Q${x + 22 * k} ${sy - 30 * k} ${x + 20 * k} ${sy}Z`, col, { sw: 1.3 });
  s += rep(3, i => rect(x - 11 * k, sy - 40 * k + i * 8 * k, 22 * k, 3 * k, mix(col, INK, 0.25), { sw: 0.6, rx: 1 }));
  s += path(`M${x - 22 * k} ${sy}L${x - 24 * k} ${fy}M${x + 22 * k} ${sy}L${x + 24 * k} ${fy}M${x - 15 * k} ${sy + 4 * k}L${x - 13 * k} ${fy - 2 * k}M${x + 15 * k} ${sy + 4 * k}L${x + 13 * k} ${fy - 2 * k}`, 'none', { sw: 3.2 * k, stroke: INK });
  s += path(`M${x - 22 * k} ${sy}L${x - 24 * k} ${fy}M${x + 22 * k} ${sy}L${x + 24 * k} ${fy}M${x - 15 * k} ${sy + 4 * k}L${x - 13 * k} ${fy - 2 * k}M${x + 15 * k} ${sy + 4 * k}L${x + 13 * k} ${fy - 2 * k}`, 'none', { sw: 1.8 * k, stroke: col });
  return s + ellipse(x, sy + 2 * k, 24 * k, 6 * k, col, { sw: 1.3 });
}
// a hanging lamp: cord from the ceiling, a shade whose bottom is at y; lit after dark
function pendant(c, x, y, col = P.white, w = 24) {
  const d = `M${x - w} ${y}Q${x} ${y - w * 1.2} ${x + w} ${y}Z`;
  let s = line(x, 0, x, y - w * 0.85, { sw: 1.2 }) + rect(x - 4, y - w * 0.95, 8, 6, P.dark, { sw: 1 }) + path(d, c.dark ? P.glow : col, { sw: 1.4 }) + ellipse(x, y, 6, 2.5, P.glow, { sw: 1 });
  if (c.dark || c.dim) { c.lit(path(d, c.dark ? P.glow : col, { sw: 1.4 }) + ellipse(x, y + 1, 7, 3, '#fffbe6', { sw: 1 })); lamplight(c, x, y + 50, 1.4); }
  return s;
}
// a flush ceiling fixture at the top edge
function ceilingLight(c, x, kind = 'dome') {
  if (kind === 'tube') {
    let s = rect(x - 46, 0, 92, 9, P.white, { sw: 1.2 }) + rect(x - 42, 9, 84, 4, c.dark ? '#f4f7ec' : mix(P.white, P.sky, 0.2), { sw: 1 });
    if (c.dark) pool(c, x, 40, 140, 40, '#eef6f0', 0.12);
    return s;
  }
  const dome = path(`M${x - 18} 6Q${x} 26 ${x + 18} 6Z`, c.dark ? P.glow : P.white, { sw: 1.3 });
  let s = rect(x - 22, 0, 44, 7, P.white, { sw: 1.2 }) + dome + circle(x, 18, 1.6, P.mustard, { sw: 0.7 });
  if (c.dark) lamplight(c, x, 40, 1.7);
  return s;
}

// ---- views through windows ----------------------------------------------------
// what you see out of an apartment window, clipped to the glass. kind: street airshaft el bridge trees
// projects skyline water yard. Lit windows after dark are drawn in place (and cut out of the night tint
// when the set is tinted).
function outside(c, x, y, w, h, kind = 'street') {
  const r = c.r;
  let s = sky(c, x, y, w, h, { skyline: kind === 'skyline' });
  let b = '';
  const inBox = (wx, wy, ww, wh) => wx >= x && wx + ww <= x + w && wy >= y && wy + wh <= y + h;
  const win = (wx, wy, ww, wh, col = '#3d4656', p = 0.45) => {
    if (c.dark && r.chance(p)) { b += rect(wx, wy, ww, wh, P.glow, { sw: 0 }); if (!c.noTint && inBox(wx, wy, ww, wh)) c.hole(rect(wx, wy, ww, wh, '#000', { sw: 0 })); }
    else b += rect(wx, wy, ww, wh, col, { sw: 0 });
  };
  const facade = (top, col, ww = 12, wh = 16, gx = 22, gy = 26) => {
    b += rect(x - 4, top, w + 8, y + h - top + 4, col, { sw: 1.2 }) + shade(x - 4, top, w + 8, y + h - top + 4, 'brick', 0.3) + rect(x - 4, top - 3, w + 8, 4, mix(col, INK, 0.3), { sw: 1 });
    const off = r.int(0, gx - 4);
    for (let wy = top + 8; wy < y + h - 4; wy += gy) for (let wx = x + 4 - off; wx < x + w - 2; wx += gx) { win(wx, wy, ww, wh); b += rect(wx - 1, wy + wh, ww + 2, 2, P.cream, { sw: 0 }); }
  };
  if (kind === 'street') {
    facade(y + h * r.range(0.12, 0.3), r.pick([P.brick, mix(P.brick, P.sand, 0.5), P.sand, mix(P.rust, P.brick, 0.5)]));
    const fy = y + h * 0.55;
    b += line(x + w * 0.45, fy, x + w + 4, fy, { sw: 1.4 }) + line(x + w * 0.45, fy - 12, x + w + 4, fy - 12, { sw: 0.8 }) + rep(5, i => line(x + w * 0.45 + i * 9, fy - 12, x + w * 0.45 + i * 9, fy, { sw: 0.7 }));
  } else if (kind === 'airshaft') {
    const col = mix(P.brick, P.sand, r.range(0.2, 0.6)), top = y + h * 0.1;
    b += rect(x - 4, top, w + 8, h, col, { sw: 1.2 }) + shade(x - 4, top, w + 8, h, 'brick', 0.45);
    const wx = x + w * 0.3, wy = top + h * 0.22;
    win(wx, wy, w * 0.4, h * 0.36, '#3d4656', 0.7);
    b += rect(wx, wy, w * 0.4, h * 0.36, 'none', { sw: 1.4, stroke: P.white }) + rect(wx + 2, wy + 2, w * 0.15, h * 0.32, P.rose, { sw: 0.6, op: 0.85 }) + rect(wx - 3, wy + h * 0.36, w * 0.4 + 6, 3, P.white, { sw: 0.8 });
    b += capsule([[x + w * 0.12, top], [x + w * 0.12, y + h]], 4, P.steel) + capsule([[x + w * 0.88, top + 10], [x + w * 0.88, y + h]], 2, P.dark);
  } else if (kind === 'el') {
    facade(y + h * 0.42, mix(P.brick, P.sand, 0.4), 9, 12, 16, 20);
    const ty = y + h * 0.42, col = r.pick([P.green, mix(P.green, P.dark, 0.3), P.slate]);
    if (r.chance(0.55)) {
      b += rect(x - 4, ty - 26, w + 8, 22, mix(P.steel, P.white, 0.25), { sw: 1.2 }) + rep(Math.ceil(w / 18) + 1, i => rect(x - 2 + i * 18, ty - 21, 10, 8, c.dark ? P.glow : '#3d4656', { sw: 0.7 })) + line(x - 4, ty - 10, x + w + 4, ty - 10, { sw: 0.6 });
    }
    b += rect(x - 4, ty - 4, w + 8, 12, col, { sw: 1.2 }) + rep(Math.ceil(w / 10) + 1, i => line(x + i * 10, ty - 4, x + i * 10 + 10, ty + 8, { sw: 0.6 }));
    for (let cx = x + r.int(4, 20); cx < x + w; cx += 46) b += rect(cx, ty + 8, 6, h, col, { sw: 1 });
  } else if (kind === 'bridge') {
    const wy = y + h * 0.7;
    b += rect(x - 4, wy, w + 8, h, mix(P.sea, P.slate, c.dark ? 0.6 : 0.2), { sw: 1 }) + rep(5, i => line(x + r.range(0, w), wy + 4 + i * 5, x + r.range(0, w), wy + 4 + i * 5, { sw: 0.6, op: 0.4 }));
    b += rep(Math.ceil(w / 14) + 1, i => rect(x - 4 + i * 14, wy - r.range(6, 22), 14, 40, mix(P.slate, c.T.sky[1], 0.4), { sw: 0.8 }));
    const deck = y + h * 0.56, t1 = x + w * 0.22, t2 = x + w * 0.85, tt = y + h * 0.14, col = mix(P.sand, P.gray, 0.4);
    b += path(`M${x - 10} ${deck - 30}Q${(t1 + x) / 2 - 8} ${deck - 6} ${t1} ${tt + 4}Q${(t1 + t2) / 2} ${deck - 4} ${t2} ${tt + 4}Q${t2 + 30} ${deck - 20} ${x + w + 30} ${deck - 4}`, 'none', { sw: 1.1 });
    for (const tx of [t1, t2]) b += rect(tx - 6, tt, 12, deck - tt + 4, col, { sw: 1.2 }) + path(`M${tx - 3} ${deck - 4}v-12q3 -5 6 0v12z`, mix(c.T.sky[1], P.white, 0.2), { sw: 0.8 }) + path(`M${tx - 3} ${tt + 22}v-8q3 -5 6 0v8z`, mix(c.T.sky[1], P.white, 0.2), { sw: 0.8 });
    b += rect(x - 4, deck, w + 8, 4, mix(col, INK, 0.25), { sw: 1 });
    if (c.dark) for (let lx = x + 4; lx < x + w; lx += 10) b += circle(lx, deck - 1, 1, P.glow, { sw: 0 });
  } else if (kind === 'trees') {
    b += poly([[x - 4, y + h * 0.5], [x + w * 0.5, y + h * 0.3], [x + w + 4, y + h * 0.5], [x + w + 4, y + h], [x - 4, y + h]], mix(P.sand, P.gray, 0.3), { sw: 1.2 }) + shade(x, y + h * 0.3, w, h, 'hlines', 0.4);
    win(x + w * 0.35, y + h * 0.6, w * 0.3, h * 0.25, '#3d4656', 0.6);
    for (let i = 0; i < 5; i++) b += circle(x + r.range(-4, w + 4), y + r.range(h * 0.05, h * 0.5), r.range(12, 20), mix(P.green, P.olive, r.range(0, 0.5)), { sw: 1.1 });
  } else if (kind === 'projects') {
    for (const [fx, fw, top] of [[x + w * 0.55, w * 0.6, y + h * 0.28], [x - w * 0.1, w * 0.55, y + h * 0.12]]) {
      b += rect(fx, top, fw, h, mix(P.brick, P.rust, 0.35), { sw: 1.2 }) + shade(fx, top, fw, h, 'brick', 0.3);
      for (let wy = top + 5; wy < y + h; wy += 11) for (let wx = fx + 4; wx < fx + fw - 4; wx += 9) win(wx, wy, 5, 6, '#3d4656', 0.5);
    }
  } else if (kind === 'water') {
    const wy = y + h * 0.62;
    b += rect(x - 4, wy, w + 8, h, mix(P.sea, P.blue, 0.3), { sw: 1 }) + rep(6, i => line(x + r.range(0, w), wy + 4 + i * 5, x + r.range(0, w), wy + 4 + i * 5, { sw: 0.6, op: 0.4 }));
    b += rect(x - 4, wy - 6, w + 8, 6, mix(P.olive, P.slate, 0.4), { sw: 0.8 });
    if (r.chance(0.6)) b += path(`M${x + w * 0.5} ${wy + 6}h22l-4 5h-16z`, P.white, { sw: 0.8 }) + rect(x + w * 0.5 + 6, wy + 1, 8, 5, P.white, { sw: 0.7 });
  } else if (kind === 'yard') {
    b += rect(x - 4, y + h * 0.62, w + 8, h, mix(P.wood, P.sand, 0.3), { sw: 1 }) + shade(x - 4, y + h * 0.62, w + 8, h, 'vlines', 0.6);
    b += circle(x + w * 0.3, y + h * 0.45, 18, P.green, { sw: 1.1 }) + circle(x + w * 0.5, y + h * 0.35, 16, mix(P.green, P.olive, 0.3), { sw: 1.1 });
    b += line(x - 4, y + h * 0.3, x + w + 4, y + h * 0.38, { sw: 0.7 }) + rect(x + w * 0.6, y + h * 0.36, 8, 12, P.white, { sw: 0.6 }) + rect(x + w * 0.74, y + h * 0.37, 7, 10, P.rose, { sw: 0.6 });
  }
  return s + c.clip(rect(x, y, w, h, '#fff', { sw: 0 }), b);
}
// a double-hung window with a view, trim, a child guard or an AC, optional curtains, blinds, plants on the sill
function windowAt(c, x, y, w, h, o = {}) {
  let s = outside(c, x, y, w, h, o.view);
  const trim = o.trim || P.white, mid = y + h * 0.5;
  if (o.blinds) s += rect(x + 2, y + 2, w - 4, h * 0.32, o.blinds === true ? P.cream : o.blinds, { sw: 0.8 }) + shade(x + 2, y + 2, w - 4, h * 0.32, 'hlines', 0.8) + line(x + w - 8, y + h * 0.32, x + w - 8, y + h * 0.48, { sw: 0.6 });
  s += rect(x, y, w, h, 'none', { sw: 5, stroke: trim }) + rect(x - 3, y - 3, w + 6, h + 6, 'none', { sw: 1.3 }) + rect(x + 3, y + 3, w - 6, h - 6, 'none', { sw: 1 });
  s += rect(x, mid - 3, w, 6, trim, { sw: 1.1 });
  if (o.ac && has('ac')) s += prop('ac', x + w / 2, y + h - 4, Math.min(2.6, (w * 0.72) / PROPS.ac.w));
  else if (o.guard !== false) {
    const gy = mid + 6, gh = h * 0.5 - 10;
    s += line(x + 4, gy + 4, x + w - 4, gy + 4, { sw: 1.6, stroke: P.dark });
    for (let gx = x + 8; gx < x + w - 4; gx += 9) s += line(gx, gy + 4, gx, gy + gh, { sw: 1.4, stroke: P.dark });
  }
  s += rect(x - 8, y + h + 1, w + 16, 5, trim, { sw: 1.2 });
  if (o.plants) s += fit('plant', x + 10, y + h + 1, 16, 26) + fit('plant', x + w - 12, y + h + 1, 12, 20);
  if (o.curtain) {
    const cc = o.curtain;
    s += line(x - 16, y - 12, x + w + 16, y - 12, { sw: 2.2 });
    s += path(`M${x - 14} ${y - 12}h${w * 0.24}q-6 ${h * 0.5} 4 ${h + 14}h${-w * 0.24 - 6}Z`, cc, { sw: 1.3 }) + path(`M${x + w + 14} ${y - 12}h${-w * 0.24}q6 ${h * 0.5} -4 ${h + 14}h${w * 0.24 + 6}Z`, cc, { sw: 1.3 });
    s += line(x - 6, y - 8, x - 8, y + h, { sw: 0.6, op: 0.4 }) + line(x + w + 6, y - 8, x + w + 8, y + h, { sw: 0.6, op: 0.4 });
  }
  return s;
}
// standard interior crowd spots, far to near (avoiding the central band)
const ROOM_CROWD = [{ x: 32, y: 236, s: 1.38 }, { x: 368, y: 236, s: 1.38 }, { x: 140, y: 238, s: 1.4 }, { x: 262, y: 239, s: 1.4 }, { x: 64, y: 254, s: 1.55 }, { x: 338, y: 256, s: 1.55 }, { x: 18, y: 284, s: 1.9 }, { x: 384, y: 286, s: 1.9 }, { x: 160, y: 296, s: 2.0 }];

// ---- kitchens -----------------------------------------------------------------
const CAB = { white: [P.white, mix(P.gray, P.white, 0.3)], wood: [mix(P.wood, P.sand, 0.3), mix(P.cream, P.wood, 0.3)], mint: [mix(P.sage, P.white, 0.3), mix(P.gray, P.white, 0.3)], yellow: [mix(P.yellow, P.white, 0.45), mix(P.red, P.white, 0.35)], dark: [P.woodDark, mix(P.gray, P.white, 0.2)], blue: [mix(P.sky, P.white, 0.3), P.dark], gray: [mix(P.slate, P.white, 0.45), P.white] };
const TILE = { white: P.white, mint: mix(P.sea, P.white, 0.5), butter: mix(P.yellow, P.white, 0.55), pink: mix(P.rose, P.white, 0.5), blue: mix(P.blue, P.white, 0.55), terracotta: mix(P.rust, P.white, 0.35) };
const ENAMEL = { white: P.white, almond: mix(P.cream, P.sand, 0.5), steel: mix(P.steel, P.white, 0.4), black: P.dark };
const steam = (x, y, n = 3, h = 22) => rep(n, i => path(`M${x + i * 7} ${y}q-4 ${-h / 4} 0 ${-h / 2}t0 ${-h / 2}`, 'none', { sw: 1, stroke: P.white, op: 0.9 }));
const flame = (x, y, k = 1) => path(`M${x - 4 * k} ${y}Q${x - 5 * k} ${y - 6 * k} ${x} ${y - 11 * k}Q${x + 5 * k} ${y - 6 * k} ${x + 4 * k} ${y}Z`, P.sky, { sw: 1 }) + path(`M${x - 1.8 * k} ${y}Q${x - 2 * k} ${y - 3 * k} ${x} ${y - 6 * k}Q${x + 2 * k} ${y - 3 * k} ${x + 1.8 * k} ${y}Z`, P.blue, { sw: 0 });
const bagOfBags = (x, y) => circle(x, y - 3, 1.6, P.steel, { sw: 0.8 }) + path(`M${x - 5} ${y + 2}q-8 6 -7 16q-1 8 3 12l3 -3l2 4l3 -3l3 3l3 -4q4 -6 2 -14q0 -8 -7 -11z`, P.white, { sw: 1.1 }) + text(x - 1, y + 17, 'THANK', { size: 4, fill: P.red, weight: 'bold' }) + text(x - 1, y + 22, 'YOU', { size: 4, fill: P.red, weight: 'bold' });

// kitchen pieces between top (counter top) and fl (floor line)
function counterRun(x, w, top, fl, pal, tile) {
  let s = rect(x, top - 56, w, 56, tile, { sw: 0 }) + shade(x, top - 56, w, 56, 'smalltile', 0.7);
  s += rect(x, top + 4, w, fl - top - 12, pal[0], { sw: 1.3 }) + rect(x, fl - 8, w, 8, P.dark, { sw: 1 });
  const n = Math.max(1, Math.round(w / 44));
  for (let i = 0; i < n; i++) {
    const dx = x + i * w / n;
    s += rect(dx + 4, top + 18, w / n - 8, fl - top - 32, 'none', { sw: 1 }) + line(dx + w / n - 10, top + 24, dx + w / n - 10, top + 36, { sw: 2.2, stroke: P.steel });
  }
  s += rect(x, top + 4, w, 10, 'none', { sw: 0.9 });
  return s + rect(x - 2, top - 4, w + 4, 8, pal[1], { sw: 1.4, rx: 1.5 });
}
function upperCab(x, w, y0, y1, pal) {
  let s = rect(x, y0, w, y1 - y0, pal[0], { sw: 1.3 });
  const n = Math.max(1, Math.round(w / 36));
  for (let i = 0; i < n; i++) { const dx = x + i * w / n; s += rect(dx + 3, y0 + 4, w / n - 6, y1 - y0 - 8, 'none', { sw: 0.9 }) + line(dx + (i % 2 ? 7 : w / n - 7), y1 - 20, dx + (i % 2 ? 7 : w / n - 7), y1 - 8, { sw: 2.2, stroke: P.steel }); }
  return s;
}
function stove(c, x, w, top, fl, col, tile, cooking) {
  let s = rect(x, top - 56, w, 56, tile, { sw: 0 }) + shade(x, top - 56, w, 56, 'smalltile', 0.7);
  s += poly([[x - 4, top - 84], [x + w + 4, top - 84], [x + w + 10, top - 64], [x - 10, top - 64]], mix(P.steel, P.white, 0.3), { sw: 1.3 }) + rect(x + 6, top - 124, w - 12, 40, mix(P.steel, P.white, 0.3), { sw: 1.3 }) + rect(x - 10, top - 64, w + 20, 5, P.dark, { sw: 1 });
  s += rect(x, top - 20, w, 20, col, { sw: 1.3 }) + text(x + w / 2, top - 8, c.r.pick(['3:42', '12:00', '7:15', '0:00']), { size: 6, fill: P.green, font: 'monospace' });
  s += rect(x, top, w, fl - top, col, { sw: 1.4 }) + rect(x - 2, top - 2, w + 4, 4, P.dark, { sw: 1 });
  for (let i = 0; i < 4; i++) s += circle(x + 10 + i * (w - 20) / 3, top + 8, 3, P.dark, { sw: 1 });
  s += rect(x + 5, top + 16, w - 10, fl - top - 34, col, { sw: 1.2 }) + rect(x + 12, top + 24, w - 24, (fl - top) * 0.3, P.dark, { sw: 1, rx: 2 }) + capsule([[x + 8, top + 20], [x + w - 8, top + 20]], 2.4, P.steel);
  s += rect(x + 5, fl - 16, w - 10, 12, col, { sw: 1.1 }) + line(x + w / 2 - 8, fl - 10, x + w / 2 + 8, fl - 10, { sw: 1.8 });
  s += path(`M${x + 20} ${top + 20}h14v22l-3 -2l-3 2l-3 -2l-3 2l-2 -2z`, c.r.pick([P.red, P.blue, P.white, P.green]), { sw: 1 });
  s += path(`M${x + 6} ${top - 2}l4 -3h12l4 3M${x + w - 26} ${top - 2}l4 -3h12l4 3`, 'none', { sw: 1.2 });
  if (cooking) {
    s += flame(x + 16, top - 3, 0.55) + flame(x + 20, top - 3, 0.55) + pr('pot', x + 18, top - 4, 1.5) + steam(x + 12, top - 26, 2, 18);
    if (c.dark) c.glow(flame(x + 16, top - 3, 0.55) + flame(x + 20, top - 3, 0.55));
  }
  return s + pr(cooking ? 'kettle' : 'pot', x + w - 16, top - 4, 1.35);
}
function fridge(c, x, w, top, fl, col, o = {}) {
  let s = rect(x + 6, top - 24, 16, 24, c.r.pick([P.red, P.yellow, P.blue]), { sw: 1.1 }) + rect(x + 8, top - 18, 12, 8, P.white, { sw: 0.6 }) + rect(x + 24, top - 16, 22, 16, c.r.pick([P.orange, P.green]), { sw: 1.1, rx: 3 }) + path(`M${x + 50} ${top}l2 -12h14l2 12z`, P.wood, { sw: 1.1 });
  s += rect(x, top, w, fl - top, col, { rx: 5, sw: 1.5 }) + line(x, top + 50, x + w, top + 50, { sw: 1.2 }) + rect(x + 6, fl - 8, w - 12, 8, P.dark, { sw: 1 }) + shade(x + 8, fl - 7, w - 16, 6, 'vlines', 0.8);
  const hx = o.hinge === 'right' ? x + 8 : x + w - 8;
  s += capsule([[hx, top + 12], [hx, top + 36]], 3, P.steel) + capsule([[hx, top + 58], [hx, top + 92]], 3, P.steel);
  // magnets: a takeout menu, a kid's drawing, a school photo, a plumber's magnet
  const mx = o.hinge === 'right' ? x + 16 : x + 8;
  s += rect(mx, top + 8, 18, 26, P.white, { sw: 0.8 }) + rect(mx, top + 8, 18, 5, P.red, { sw: 0.6 }) + rep(4, i => line(mx + 2, top + 17 + i * 4, mx + 15, top + 17 + i * 4, { sw: 0.5, op: 0.5 }));
  s += rect(mx + 22, top + 12, 20, 16, P.white, { sw: 0.8 }) + circle(mx + 29, top + 20, 3.5, P.yellow, { sw: 0.6 }) + path(`M${mx + 24} ${top + 26}l6 -5l5 4l5 -6`, 'none', { sw: 0.8, stroke: P.green });
  s += rect(mx + 4, top + 62, 16, 20, mix(P.sky, P.white, 0.4), { sw: 0.8 }) + circle(mx + 12, top + 70, 3.6, c.r.pick([P.dark, P.woodDark, P.mustard]), { sw: 0.5 }) + rect(mx + 24, top + 66, 14, 8, c.r.pick([P.yellow, P.orange, P.blue]), { sw: 0.6, rx: 1 });
  return s;
}
function sinkRun(c, x, w, top, fl, pal, tile) {
  let s = counterRun(x, w, top, fl, pal, tile);
  s += rect(x + w * 0.18, top - 3, w * 0.64, 5, P.dark, { sw: 1 }) + capsule([[x + w / 2, top - 4], [x + w / 2, top - 18], [x + w / 2 + 9, top - 18]], 2.4, P.steel) + circle(x + w / 2 - 9, top - 6, 2.2, P.steel, { sw: 0.8 }) + circle(x + w / 2 + 9, top - 6, 2.2, P.steel, { sw: 0.8 });
  // dish soap and a sponge on the ledge
  s += rect(x + w - 14, top - 16, 6, 12, P.green, { sw: 0.8, rx: 1.5 }) + rect(x + w - 6, top - 7, 7, 4, P.yellow, { sw: 0.7 });
  return s;
}
// things on a counter top at y, from x0 rightwards, about k tall
function counterThings(list, x0, x1, y, k = 1.5) {
  let s = '', x = x0;
  for (const n of list) {
    if (!has(n)) continue;
    const w = PROPS[n].w * Math.min(k, 34 / PROPS[n].h);
    if (x + w > x1) break;
    s += prop(n, x + w / 2, y, Math.min(k, 34 / PROPS[n].h));
    x += w + 6;
  }
  return s;
}

export const bases = {
  // A narrow working kitchen seen square-on: fridge, counter, stove, sink under a window, uppers.
  'galley-kitchen': {
    label: 'Galley kitchen',
    draw(c) {
      c.noTint = true;
      const r = c.r;
      const o = def(c, {
        cabinets: rr => rr.pick(Object.keys(CAB)), wall: rr => rr.pick(Object.keys(WALLS)), tile: rr => rr.pick(Object.keys(TILE)),
        floor: 'checker', fridgeSide: 'left', view: 'airshaft', window: true, curtain: null, ac: false, plants: false,
        stove: 'white', fridge: 'white', counter: ['dish-rack', 'cafetera'], counter2: ['microwave'], cooking: true,
        calendar: null, bags: true, veladora: false, radio: false, broom: true, light: 'tube', flag: null,
      });
      const CT = 156, FY = 226, pal = CAB[o.cabinets] || CAB.white, tile = TILE[o.tile] || o.tile, wall = wallOf(c, o.wall);
      const W = { fridge: 74, a: 72, stove: 64, b: 60, sink: 82, cc: 80 };
      const order = ['fridge', 'a', 'stove', 'b', 'sink', 'cc'];
      const X = {};
      let acc = -10;
      for (const k of order) { X[k] = acc; acc += W[k]; }
      if (o.fridgeSide === 'right') for (const k of order) X[k] = 400 - X[k] - W[k];
      const cx = k => X[k] + W[k] / 2;
      let back = rect(0, 0, 400, FY, wall, { sw: 0 }) + line(0, 16, 400, 16, { sw: 1 });
      back += floor(c, FY, o.floor, null);
      back += counterRun(X.a, W.a, CT, FY, pal, tile) + counterRun(X.b, W.b, CT, FY, pal, tile) + counterRun(X.cc, W.cc, CT, FY, pal, tile);
      back += sinkRun(c, X.sink, W.sink, CT, FY, pal, tile);
      back += upperCab(X.a, W.a, 26, 96, pal) + upperCab(X.b, W.b, 26, 96, pal) + upperCab(X.cc, W.cc, 26, 96, pal);
      back += rect(X.fridge, 26, W.fridge, 28, pal[0], { sw: 1.3 }) + rect(X.fridge + 3, 29, W.fridge - 6, 22, 'none', { sw: 0.9 });
      // over the sink: a window onto the airshaft (or a shelf of spices and a saint)
      if (o.window) back += windowAt(c, X.sink + 8, 30, W.sink - 16, 82, { view: o.view, curtain: o.curtain, ac: o.ac, plants: o.plants, guard: !o.ac });
      else back += rect(X.sink + 4, 70, W.sink - 8, 5, P.woodDark, { sw: 1.1 }) + counterThings(['spice-rack', 'salt-and-pepper', 'teapot'], X.sink + 8, X.sink + W.sink - 4, 70, 1.2) + print(X.sink + 20, 26, 40, 32, P.mustard, P.woodDark);
      back += stove(c, X.stove, W.stove, CT, FY, ENAMEL[o.stove] || P.white, tile, o.cooking);
      back += fridge(c, X.fridge, W.fridge, 62, FY, ENAMEL[o.fridge] || P.white, { hinge: o.fridgeSide === 'right' ? 'right' : 'left' });
      // counter tops
      back += counterThings(o.counter, X.a + 6, X.a + W.a - 2, CT - 4, 1.45) + counterThings(o.counter2, X.cc + 6, X.cc + W.cc - 2, CT - 4, 1.45);
      if (o.radio) back += fit('portable-radio', X.b + W.b / 2, CT - 4, 26, 22);
      if (o.veladora) back += veladora(c, X.b + 12, CT - 4, o.veladora === true ? P.red : o.veladora);
      if (o.bags) back += bagOfBags(X.b + W.b - 12, CT + 22);
      if (o.calendar !== false) back += calendar(c, X.cc + W.cc / 2 - 11, 104, o.calendar || null, 22, 30);
      if (o.flag) back += flag(X.a + 10, 104, 26, 17, o.flag);
      if (o.broom) back += fit('broom', o.fridgeSide === 'right' ? X.fridge - 8 : X.fridge + W.fridge + 6, FY + 2, 14, 92, 1.1);
      back += outlet(X.b + 16, CT - 30);
      back += ceilingLight(c, 200, o.light === 'dome' ? 'dome' : 'tube');
      // a rubber mat at the sink
      back += rect(cx('sink') - 34, FY + 10, 68, 12, mix(P.slate, P.dark, 0.3), { sw: 1, rx: 3 }) + shade(cx('sink') - 34, FY + 10, 68, 12, 'vlines', 0.7);
      const fs = o.fridgeSide === 'right' ? -1 : 1;
      return {
        back,
        slots: {
          left: { x: 112, y: 272, s: 1.85 }, center: { x: 200, y: 276, s: 1.9 }, right: { x: 290, y: 272, s: 1.85 },
          'back-left': { x: 96, y: 236, s: 1.4 }, 'back-center': { x: 206, y: 238, s: 1.4 }, 'back-right': { x: 312, y: 236, s: 1.4 },
          'at-stove': { x: cx('stove'), y: 238, s: 1.42, face: 2 }, 'at-sink': { x: cx('sink'), y: 238, s: 1.42, face: 2 },
          'at-fridge': { x: fs > 0 ? X.fridge + W.fridge + 22 : X.fridge - 22, y: 240, s: 1.42, face: -fs },
        },
        crowd: ROOM_CROWD,
      };
    },
  },

  // A family kitchen with a table by the window: counter run on the left, table with three seats on the right.
  'eat-in-kitchen': {
    label: 'Eat-in kitchen with table',
    draw(c) {
      c.noTint = true;
      const r = c.r;
      const o = def(c, {
        cabinets: rr => rr.pick(Object.keys(CAB)), wall: rr => rr.pick(Object.keys(WALLS)), tile: rr => rr.pick(Object.keys(TILE)),
        floor: 'lino', view: 'street', curtain: rr => rr.pick([P.cream, P.white, P.rose, null]), plants: false, ac: false,
        cloth: 'check', clothCol: P.red, table: ['plate', 'mug'], chairs: P.woodDark, lamp: 'pendant', lampCol: P.white,
        stove: 'white', fridge: 'white', counter: ['rice-cooker'], art: 'photo', calendar: null, flag: null, veladora: false, radiator: true,
      });
      const CT = 158, FY = 232, pal = CAB[o.cabinets] || CAB.white, tile = TILE[o.tile] || o.tile, wall = wallOf(c, o.wall);
      let back = rect(0, 0, 400, FY, wall, { sw: 0 }) + line(0, 16, 400, 16, { sw: 1 });
      back += floor(c, FY, o.floor, P.white);
      // counter run: fridge, stove, sink, a little counter
      back += fridge(c, -14, 66, 66, FY, ENAMEL[o.fridge] || P.white);
      back += stove(c, 52, 58, CT, FY, ENAMEL[o.stove] || P.white, tile, r.chance(0.6));
      back += sinkRun(c, 110, 70, CT, FY, pal, tile) + counterRun(180, 22, CT, FY, pal, tile);
      back += upperCab(110, 92, 28, 98, pal) + rect(-14, 28, 66, 30, pal[0], { sw: 1.3 });
      back += counterThings(o.counter, 182, 206, CT - 4, 1.3);
      // the right wall: window, clock, the art, a radiator
      const wx = 282, wy = 46, ww = 86, wh = 98;
      back += windowAt(c, wx, wy, ww, wh, { view: o.view, curtain: o.curtain, plants: o.plants, ac: o.ac });
      if (o.radiator) back += radiator(wx + 6, FY, 72, 40);
      back += wallClock(c, 236, 48, 12);
      if (o.art === 'photo') back += photo(c, 220, 76, 34, 28);
      else if (o.art === 'print') back += print(218, 76, 40, 30, P.sea, P.mustard);
      else if (o.art === 'saint') back += frame(222, 72, 28, 38, mix(P.sky, P.white, 0.3), P.mustard) + path('M236 80a5 5 0 1 1 0.1 0zM228 106q8 -24 16 0z', P.blue, { sw: 0.8 }) + circle(236, 85, 3.6, P.rose, { sw: 0.6 });
      if (o.calendar !== false) back += calendar(c, 254, 86, o.calendar || null, 22, 30);
      if (o.flag) back += flag(372, 22, 24, 16, o.flag);
      if (o.veladora) back += veladora(c, 190, CT - 4, o.veladora === true ? P.red : o.veladora);
      back += outlet(206, 186);
      // the lamp
      if (o.lamp === 'pendant') back += pendant(c, 278, 98, o.lampCol, 22);
      else back += ceilingLight(c, 220, 'tube');
      // the table: top at TT, between tx0 and tx1; legs come down to the back-seat floor
      const tx0 = 214, tx1 = 342, TT = 182, LF = 246, wood = P.wood;
      // the far chair, its top rail showing either side of whoever sits there
      back += rect(258, 146, 42, 9, o.chairs, { sw: 1.2, rx: 2 }) + capsule([[262, 150], [262, TT]], 3, o.chairs) + capsule([[296, 150], [296, TT]], 3, o.chairs);
      back += capsule([[tx0 + 8, TT + 4], [tx0 + 8, LF]], 5, mix(wood, INK, 0.1)) + capsule([[tx1 - 8, TT + 4], [tx1 - 8, LF]], 5, mix(wood, INK, 0.1));
      back += rect(tx0, TT + 2, tx1 - tx0, 9, wood, { sw: 1.3 });
      if (o.cloth !== 'none') {
        const cp = `M${tx0 - 4} ${TT}L${tx1 + 4} ${TT}L${tx1 + 7} ${TT + 22}L${tx0 - 7} ${TT + 22}Z`;
        if (o.cloth === 'check') back += path(cp, P.white, { sw: 0 }) + c.clip(path(cp, '#fff', { sw: 0 }), shade(tx0 - 8, TT, tx1 - tx0 + 16, 24, 'checker', 1) + rect(tx0 - 8, TT, tx1 - tx0 + 16, 24, o.clothCol, { sw: 0, op: 0.45 })) + path(cp, 'none', { sw: 1.3 });
        else if (o.cloth === 'lace') back += path(cp, P.white, { sw: 1.3 }) + rep(14, i => circle(tx0 - 2 + i * ((tx1 - tx0 + 4) / 13), TT + 22, 3, P.white, { sw: 0.8 })) + shade(tx0, TT, tx1 - tx0, 20, 'dots', 0.5);
        else if (o.cloth === 'plastic') back += path(cp, mix(o.clothCol, P.white, 0.3), { sw: 1.3 }) + rep(6, i => circle(tx0 + 10 + i * 22, TT + 12, 4, mix(o.clothCol, P.yellow, 0.5), { sw: 0.6 })) + path(cp, P.white, { sw: 0, op: 0.25 }) + line(tx0, TT + 3, tx1, TT + 3, { stroke: P.white, sw: 1.2, op: 0.8 });
        else back += path(cp, o.clothCol, { sw: 1.3 });
      }
      back += rect(tx0 - 4, TT - 3, tx1 - tx0 + 8, 5, o.cloth === 'none' ? wood : mix(o.cloth === 'check' ? P.white : o.clothCol, P.white, o.cloth === 'lace' ? 1 : 0.2), { sw: 1.3, rx: 1.5 });
      // on the table
      back += rect(272, TT - 14, 14, 11, P.steel, { sw: 1, rx: 1 }) + poly([[274, TT - 14], [284, TT - 14], [282, TT - 21], [276, TT - 21]], P.white, { sw: 0.9 });
      back += counterThings(o.table, 228, 268, TT - 2, 1.4) + counterThings(o.table.slice(2), 294, 336, TT - 2, 1.4);
      // the two end chairs
      back += sideChair(196, 197, LF, 1, o.chairs) + sideChair(356, 197, LF, -1, o.chairs);
      return {
        back,
        slots: {
          left: { x: 110, y: 272, s: 1.85 }, center: { x: 196, y: 278, s: 1.9 }, right: { x: 296, y: 280, s: 1.9 },
          'back-left': { x: 82, y: 240, s: 1.4 }, 'back-center': { x: 160, y: 242, s: 1.42 }, 'back-right': { x: 380, y: 244, s: 1.42 },
          'seat-left': { x: 196, y: LF, s: 1.45, seat: true, face: 1 }, 'seat-right': { x: 356, y: LF, s: 1.45, seat: true, face: -1 },
          'seat-back': { x: 279, y: 240, s: 1.4, seat: true, face: 0, cut: TT },
          'at-stove': { x: 82, y: 240, s: 1.42, face: 2 }, 'at-sink': { x: 145, y: 240, s: 1.42, face: 2 },
        },
        crowd: ROOM_CROWD,
      };
    },
  },

  // The front room: a couch on the back wall with three seats, a TV on its stand, a window and radiator.
  'living-room': {
    label: 'Living room with couch and TV',
    draw(c) {
      c.noTint = true;
      const r = c.r;
      const o = def(c, {
        wall: rr => rr.pick(Object.keys(WALLS)), floor: 'wood', rug: rr => rr.pick([P.rose, P.sage, P.sand, P.sky, P.mustard]),
        couch: rr => rr.pick([P.olive, P.teal, P.rust, P.navy, P.plum, P.mustard]), cover: 'none', coverCol: P.cream,
        tv: 'flat', screen: 'news', art: 'print', view: 'street', curtain: null, blinds: false, ac: false, plants: false,
        armchair: false, armCol: P.rust, lamp: true, shelf: true, radiator: true, flag: null, veladora: false, crown: true,
      });
      const FL = 236, wall = wallOf(c, o.wall);
      let back = rect(0, 0, 400, FL, wall, { sw: 0 });
      if (o.crown) back += rect(0, 12, 400, 6, P.white, { sw: 1 }) + line(0, 22, 400, 22, { sw: 0.6, op: 0.5 });
      back += floor(c, FL, o.floor, P.white);
      back += ellipse(214, 272, 160, 20, o.rug, { sw: 1.3 }) + ellipse(214, 272, 146, 15, 'none', { sw: 0.8, op: 0.5, dash: '4 3' });
      // window and radiator, left
      back += windowAt(c, 18, 52, 80, 104, { view: o.view, curtain: o.curtain, blinds: o.blinds, ac: o.ac, plants: o.plants });
      if (o.radiator) back += radiator(22, FL, 72, 44);
      // over the couch
      const ax = 160;
      if (o.art === 'print') back += print(ax, 62, 82, 54, P.sea, P.woodDark);
      else if (o.art === 'photos') back += photo(c, ax - 6, 58, 34, 28) + photo(c, ax + 34, 50, 28, 36) + photo(c, ax + 68, 62, 30, 24) + frame(ax + 22, 92, 20, 24, P.white, P.mustard) + frame(ax + 48, 92, 34, 22, mix(P.sky, P.white, 0.3), P.dark);
      else if (o.art === 'mirror') back += path(`M${ax} 112V74Q${ax + 41} 34 ${ax + 82} 74V112Z`, P.mustard, { sw: 1.4 }) + path(`M${ax + 5} 108V76Q${ax + 41} 42 ${ax + 77} 76V108Z`, mix(P.sky, P.white, 0.45), { sw: 1 }) + line(ax + 20, 70, ax + 40, 96, { stroke: P.white, sw: 2, op: 0.8 });
      else if (o.art === 'tapestry') back += rect(ax - 10, 50, 102, 66, P.plum, { sw: 1.3 }) + rect(ax - 4, 56, 90, 54, 'none', { sw: 1, stroke: P.mustard }) + circle(ax + 41, 83, 18, P.mustard, { sw: 1 }) + circle(ax + 41, 83, 10, P.rust, { sw: 1 }) + rep(10, i => line(ax - 8 + i * 10, 116, ax - 8 + i * 10, 124, { sw: 1 }));
      else if (o.art === 'diploma') back += frame(ax, 60, 44, 34, P.white, P.dark) + text(ax + 22, 74, 'DIPLOMA', { size: 4.5 }) + photo(c, ax + 52, 54, 30, 40) + frame(ax + 14, 100, 26, 18, P.white, P.mustard);
      if (o.flag) back += flag(ax + 96, 60, 36, 24, o.flag);
      // the couch: arms at x0/x1, seat top at ST
      const x0 = 116, x1 = 304, ST = 200, fy = 246, col = o.couch;
      back += rect(x0 + 6, 148, x1 - x0 - 12, 56, col, { sw: 1.4, rx: 8 }) + rep(3, i => rect(x0 + 12 + i * (x1 - x0 - 24) / 3, 154, (x1 - x0 - 24) / 3 - 4, 44, mix(col, P.white, 0.1), { sw: 1.1, rx: 6 }));
      back += rect(x0 + 4, ST - 4, x1 - x0 - 8, 22, mix(col, P.white, 0.08), { sw: 1.3, rx: 4 }) + line(x0 + 4 + (x1 - x0 - 8) / 3, ST - 2, x0 + 4 + (x1 - x0 - 8) / 3, ST + 16, { sw: 0.9 }) + line(x0 + 4 + 2 * (x1 - x0 - 8) / 3, ST - 2, x0 + 4 + 2 * (x1 - x0 - 8) / 3, ST + 16, { sw: 0.9 });
      back += rect(x0 + 4, ST + 18, x1 - x0 - 8, fy - ST - 26, mix(col, INK, 0.15), { sw: 1.3 }) + rect(x0 + 14, fy - 8, 6, 8, P.woodDark, { sw: 0.9 }) + rect(x1 - 20, fy - 8, 6, 8, P.woodDark, { sw: 0.9 });
      for (const ex of [x0 - 10, x1 - 12]) back += rect(ex, 172, 22, fy - 180, col, { sw: 1.4, rx: 8 }) + rect(ex - 2, 168, 26, 14, mix(col, P.white, 0.12), { sw: 1.3, rx: 7 });
      if (o.cover === 'plastic') back += rect(x0 - 12, 150, x1 - x0 + 24, fy - 156, P.white, { sw: 0, op: 0.28 }) + rep(5, i => line(x0 + 10 + i * 40, 160, x0 + 22 + i * 40, 230, { stroke: P.white, sw: 1.4, op: 0.8 })) + path(`M${x0 - 12} ${fy - 8}q${(x1 - x0) / 2 + 12} 6 ${x1 - x0 + 24} 0`, 'none', { sw: 0.8, op: 0.6 });
      else if (o.cover === 'throw') back += path(`M${x1 - 70} 150h50q4 30 -4 66l-6 -4l-6 6l-6 -4l-6 6l-6 -4l-6 6l-6 -4l-6 4q-6 -40 2 -72z`, o.coverCol, { sw: 1.2 }) + shade(x1 - 70, 150, 54, 70, 'hlines', 0.4);
      else if (o.cover === 'doilies') back += rep(3, i => ellipse(x0 + 44 + i * 60, 150, 12, 6, P.white, { sw: 0.8, dash: '2 1' })) + ellipse(x0, 170, 10, 5, P.white, { sw: 0.8, dash: '2 1' }) + ellipse(x1, 170, 10, 5, P.white, { sw: 0.8, dash: '2 1' });
      // a throw pillow or two
      back += path(`M${x0 + 10} ${ST - 2}q-4 -22 4 -32q14 -2 22 4q2 16 -2 28z`, r.pick([P.mustard, P.rose, P.cream, P.teal]), { sw: 1.1 }) + path(`M${x1 - 38} ${ST - 2}q-2 -20 4 -28q14 -2 20 4q2 14 -2 24z`, r.pick([P.mustard, P.rose, P.cream, P.teal]), { sw: 1.1 });
      // the lamp at the couch end, the shelf on the side wall
      if (o.lamp && has('lamp')) {
        back += prop('lamp', 100, fy - 4, 1.25);
        if (c.dark || c.dim) lamplight(c, 100, fy - 80, 1.3);
      }
      // the TV on its stand, right
      const tvx = 352, sy = 196;
      back += rect(tvx - 46, sy, 92, FL + 8 - sy, P.woodDark, { sw: 1.3 }) + rect(tvx - 40, sy + 8, 36, FL - sy - 12, mix(P.woodDark, INK, 0.2), { sw: 1 }) + rect(tvx + 4, sy + 8, 36, FL - sy - 12, mix(P.woodDark, INK, 0.2), { sw: 1 }) + circle(tvx - 8, sy + 26, 1.6, P.mustard, { sw: 0.6 }) + circle(tvx + 8, sy + 26, 1.6, P.mustard, { sw: 0.6 });
      if (o.shelf) back += rect(tvx - 46, 80, 92, 4, P.woodDark, { sw: 1 }) + counterThings(['book', 'teddy-bear', 'candle', 'speaker'], tvx - 40, tvx + 44, 80, 1.1) + photo(c, tvx - 40, 46, 22, 30);
      if (o.veladora) back += veladora(c, tvx + 34, sy, o.veladora === true ? P.red : o.veladora);
      if (o.tv !== 'none') {
        const crt = o.tv === 'crt', tw = crt ? 54 : 78, th = crt ? 44 : 46, tx = tvx - tw / 2, ty = sy - th - (crt ? 2 : 8);
        if (crt) back += rect(tx, ty, tw, th, P.dark, { sw: 1.3, rx: 4 }) + rect(tx + 38, ty + 4, 12, th - 8, mix(P.dark, P.gray, 0.3), { sw: 0.8 }) + line(tx + 20, ty, tx + 10, ty - 16, { sw: 1 }) + line(tx + 26, ty, tx + 36, ty - 16, { sw: 1 });
        else back += rect(tvx - 10, sy - 8, 20, 8, P.dark, { sw: 1 }) + rect(tx, ty, tw, th, P.dark, { sw: 1.3, rx: 1 });
        const scx = tx + 4, scy = ty + 4, scw = crt ? 32 : tw - 8, sch = th - 8;
        let sc = rect(scx, scy, scw, sch, '#2b3440', { sw: 0 });
        if (o.screen === 'news') sc += rect(scx, scy, scw, sch, mix(P.blue, P.navy, 0.4), { sw: 0 }) + rect(scx + scw * 0.3, scy + 6, scw * 0.4, sch * 0.6, P.rose, { sw: 0, rx: 4 }) + circle(scx + scw * 0.5, scy + 10, 5, P.wood, { sw: 0 }) + rect(scx, scy + sch - 8, scw, 8, P.red, { sw: 0 }) + rect(scx, scy + sch - 4, scw, 4, P.white, { sw: 0 });
        else if (o.screen === 'ballgame') sc += rect(scx, scy, scw, sch, P.green, { sw: 0 }) + path(`M${scx + scw / 2} ${scy + sch}l-12 -12l12 -12l12 12z`, mix(P.sand, P.rust, 0.3), { sw: 0 }) + rect(scx + 2, scy + 2, 20, 6, P.navy, { sw: 0 }) + circle(scx + scw * 0.7, scy + 8, 1.4, P.white, { sw: 0 });
        else if (o.screen === 'novela') sc += rect(scx, scy, scw, sch, mix(P.rose, P.plum, 0.4), { sw: 0 }) + circle(scx + scw * 0.35, scy + sch * 0.45, 7, P.wood, { sw: 0 }) + circle(scx + scw * 0.65, scy + sch * 0.5, 7, P.pink, { sw: 0 }) + rect(scx + scw * 0.25, scy + sch * 0.6, 14, 20, P.navy, { sw: 0 }) + rect(scx + scw * 0.55, scy + sch * 0.65, 14, 20, P.red, { sw: 0 });
        else if (o.screen === 'game') sc += rect(scx, scy, scw, sch, P.sky, { sw: 0 }) + rect(scx, scy + sch - 8, scw, 8, P.green, { sw: 0 }) + rep(4, i => rect(scx + 8 + i * 14, scy + sch - 18 - (i % 2) * 8, 8, 8, P.mustard, { sw: 0 })) + rect(scx + 12, scy + sch - 16, 5, 8, P.red, { sw: 0 });
        else if (o.screen === 'cartoon') sc += rect(scx, scy, scw, sch, P.yellow, { sw: 0 }) + circle(scx + scw * 0.4, scy + sch * 0.5, 10, P.orange, { sw: 0 }) + circle(scx + scw * 0.65, scy + sch * 0.4, 6, P.sky, { sw: 0 });
        back += sc + rect(scx, scy, scw, sch, 'none', { sw: 0.8 });
        if (o.screen !== 'off' && (c.dark || c.dim)) { c.lit(sc); pool(c, tvx, sy - 10, 80, 50, '#cdeef2', 0.18); }
        if (has('game-controller') && o.screen === 'game') back += prop('game-controller', tvx - 24, sy, 1.2);
        else if (has('remote')) back += prop('remote', tvx + 28, sy, 1.2);
      }
      // the armchair, front left, its sitter facing the TV
      let front = '';
      if (o.armchair) {
        const acx = 64, afy = 262, as = 1.6, ast = afy - 32 * as;
        back += rect(acx - 30, ast - 54, 18, 80, o.armCol, { sw: 1.4, rx: 8 }) + rect(acx - 28, ast - 2, 64, 14, mix(o.armCol, P.white, 0.1), { sw: 1.3, rx: 5 }) + rect(acx - 28, ast + 12, 64, afy - ast - 16, mix(o.armCol, INK, 0.15), { sw: 1.3 }) + rect(acx - 26, afy - 6, 5, 7, P.woodDark, { sw: 0.8 }) + rect(acx + 28, afy - 6, 5, 7, P.woodDark, { sw: 0.8 });
      }
      const slots = {
        left: { x: 108, y: 274, s: 1.85 }, center: { x: 204, y: 278, s: 1.9 }, right: { x: 296, y: 276, s: 1.88 },
        'back-left': { x: 92, y: 244, s: 1.42 }, 'back-center': { x: 210, y: 246, s: 1.44 }, 'back-right': { x: 318, y: 244, s: 1.42 },
        'couch-1': { x: x0 + 30, y: fy, s: 1.5, seat: true, face: 1 }, 'couch-2': { x: (x0 + x1) / 2 + 6, y: fy, s: 1.5, seat: true, face: -1 }, 'couch-3': { x: x1 - 24, y: fy, s: 1.5, seat: true, face: -1 },
        'at-tv': { x: tvx - 4, y: 252, s: 1.52, face: 2 }, 'at-window': { x: 58, y: 248, s: 1.45, face: 2 },
      };
      if (o.armchair) slots.armchair = { x: 70, y: 262, s: 1.6, seat: true, face: 1 };
      return { back, front, slots, crowd: ROOM_CROWD };
    },
  },

  // A bedroom: the bed side-on along the back wall (two seats on its edge), nightstand and lamp, a window over the bed.
  'apartment-bedroom': {
    label: 'Bedroom',
    draw(c) {
      c.noTint = true;
      const r = c.r;
      const o = def(c, {
        wall: rr => rr.pick(Object.keys(WALLS)), floor: 'wood', rug: rr => rr.pick([P.rose, P.sage, P.sand, P.sky]),
        quilt: rr => rr.pick([P.plum, P.teal, P.rust, P.navy, P.olive, P.rose, P.blue]), quiltPat: 'plain', headboard: 'wood',
        view: 'street', curtain: rr => rr.pick([P.cream, P.rose, P.sage, P.sky, null]), blinds: false, ac: false, plants: false,
        side: 'dresser', posters: false, posterCols: [P.red, P.navy, P.yellow], lampCol: P.mustard, art: 'photo', fan: false, prayerRug: false, crack: true, laundry: false, stuffed: false,
      });
      const FL = 240, wall = wallOf(c, o.wall);
      let back = rect(0, 0, 400, FL, wall, { sw: 0 }) + line(0, 22, 400, 22, { sw: 1.1 });
      if (o.crack) back += path(`M${r.int(300, 360)} 0l-6 8l4 6l-8 10`, 'none', { sw: 0.7, op: 0.5 });
      back += floor(c, FL, o.floor, P.white);
      back += ellipse(222, 276, 116, 13, o.rug, { sw: 1.2 }) + ellipse(222, 276, 100, 9, 'none', { sw: 0.7, op: 0.5, dash: '3 2' });
      back += windowAt(c, 176, 40, 96, 100, { view: o.view, curtain: o.curtain, blinds: o.blinds, ac: o.ac, plants: o.plants });
      if (o.posters) {
        const [a, b2, d] = o.posterCols;
        back += rect(122, 44, 34, 48, a, { sw: 1.1 }) + circle(139, 62, 9, mix(a, P.white, 0.5), { sw: 0.8 }) + rect(126, 78, 26, 8, P.white, { sw: 0 }) + circle(124, 46, 1.4, P.steel, { sw: 0.4 });
        back += rect(292, 40, 40, 30, b2, { sw: 1.1 }) + path('M296 66l10-18l8 10l6-6l8 14z', mix(b2, P.white, 0.6), { sw: 0 }) + rect(298, 74, 26, 34, d, { sw: 1.1 }) + rect(302, 78, 18, 4, P.white, { sw: 0 }) + rect(302, 86, 18, 16, mix(d, INK, 0.3), { sw: 0 });
        back += rep(4, i => rect(338 + (i % 2) * 14, 50 + Math.floor(i / 2) * 18, 12, 16, P.white, { sw: 0.7 }) + rect(339 + (i % 2) * 14, 51 + Math.floor(i / 2) * 18, 10, 10, r.pick([P.sky, P.rose, P.mustard, P.sage]), { sw: 0 }));
      } else if (o.art === 'photo') back += photo(c, 296, 70, 36, 30) + print(124, 58, 30, 38, P.rose, P.dark);
      else if (o.art === 'cross') back += path('M139 50v40M129 62h20', 'none', { sw: 4, stroke: P.woodDark }) + photo(c, 296, 70, 36, 30);
      else if (o.art === 'calligraphy') back += frame(116, 56, 46, 30, P.cream, P.mustard) + path('M122 76q6 -12 12 -2t12 -4q4 -6 10 2', 'none', { sw: 1.4, stroke: P.green }) + photo(c, 296, 70, 36, 30);
      // bed: headboard left, mattress top MT, front fy
      const bx0 = 108, bx1 = 336, MT = 204, fy = 252;
      if (o.headboard === 'wood') back += rect(bx0 - 10, 140, 18, fy - 140, P.woodDark, { sw: 1.4, rx: 3 }) + rect(bx0 - 8, 136, 22, 8, P.woodDark, { sw: 1.2, rx: 2 });
      else if (o.headboard === 'metal') back += capsule([[bx0 - 4, fy], [bx0 - 4, 146]], 3, P.dark) + capsule([[bx0 + 8, fy], [bx0 + 8, 146]], 3, P.dark) + capsule([[bx0 - 6, 148], [bx0 + 10, 148]], 3, P.dark) + capsule([[bx0 - 6, 170], [bx0 + 10, 170]], 2, P.dark);
      else if (o.headboard === 'tufted') back += rect(bx0 - 12, 134, 22, fy - 134, mix(P.gray, P.white, 0.3), { sw: 1.4, rx: 9 }) + shade(bx0 - 10, 140, 18, 60, 'dots', 0.7);
      back += rect(bx0, MT + 18, bx1 - bx0, fy - MT - 24, P.woodDark, { sw: 1.3 }) + rect(bx0 + 6, fy - 8, 6, 8, P.woodDark, { sw: 0.8 }) + rect(bx1 - 12, fy - 8, 6, 8, P.woodDark, { sw: 0.8 });
      back += rect(bx0 + 2, MT - 6, bx1 - bx0 - 2, 22, P.white, { sw: 1.3, rx: 4 });
      back += path(`M${bx0 + 14} ${MT - 26}q-6 4 -4 26h46q4 -24 -6 -28z`, P.white, { sw: 1.2 }) + path(`M${bx0 + 22} ${MT - 22}q-4 4 -2 20h36q2 -18 -4 -22z`, mix(P.white, o.quilt, 0.15), { sw: 1 });
      const qd = `M${bx0 + 64} ${MT - 10}Q${(bx0 + bx1) / 2} ${MT - 22} ${bx1 + 4} ${MT - 8}L${bx1 + 6} ${MT + 30}L${bx0 + 60} ${MT + 30}Z`;
      back += path(qd, o.quilt, { sw: 1.3 });
      if (o.quiltPat === 'patch') back += c.clip(path(qd, '#fff', { sw: 0 }), rep(18, i => rect(bx0 + 60 + (i % 9) * 32, MT - 24 + Math.floor(i / 9) * 28, 32, 28, r.pick([mix(o.quilt, P.white, 0.3), o.quilt, mix(o.quilt, P.mustard, 0.4), mix(o.quilt, P.rose, 0.4)]), { sw: 0.6 })));
      else if (o.quiltPat === 'stripe') back += c.clip(path(qd, '#fff', { sw: 0 }), rep(10, i => rect(bx0 + 60 + i * 28, MT - 30, 12, 70, mix(o.quilt, P.white, 0.45), { sw: 0 })));
      else if (o.quiltPat === 'tiger') back += c.clip(path(qd, '#fff', { sw: 0 }), rep(10, i => path(`M${bx0 + 66 + i * 26} ${MT - 26}q8 20 -2 56`, 'none', { sw: 3, stroke: P.dark })));
      back += path(`M${bx0 + 60} ${MT + 30}h${bx1 - bx0 - 54}`, 'none', { sw: 1.3 });
      if (o.stuffed) back += pr('teddy-bear', bx1 - 20, MT - 12, 1.2);
      if (o.laundry) back += path(`M${bx1 - 70} ${MT - 12}q10 -14 30 -8q14 4 22 -2l4 10q-24 8 -56 2z`, r.pick([P.sky, P.white, P.rose]), { sw: 1 }) + rect(bx1 - 56, MT - 22, 18, 8, P.navy, { sw: 0.8, rx: 2 });
      // nightstand and lamp, left
      const nx = 64;
      back += rect(nx - 28, 196, 56, fy - 196, P.wood, { sw: 1.3 }) + line(nx - 28, 216, nx + 28, 216, { sw: 1 }) + circle(nx, 206, 1.6, P.mustard, { sw: 0.6 }) + circle(nx, 230, 1.6, P.mustard, { sw: 0.6 });
      back += lampOn(c, nx - 6, 196, 1.25, o.lampCol) + pr('alarm', nx + 16, 196, 1.2) + pr('phone', nx + 6, 196, 0.9);
      back += outlet(nx + 40, 228);
      if (o.prayerRug) back += path(`M${nx - 22} 196l2 -6h40l2 6z`, P.green, { sw: 1 }) + line(nx - 18, 192, nx + 18, 192, { sw: 0.6, stroke: P.mustard });
      // the side piece, right: dresser with a mirror and TV, a crib, or a desk with a laptop
      const dx = 352;
      if (o.side === 'dresser') {
        back += rect(dx - 34, 168, 82, fy - 168, P.wood, { sw: 1.3 }) + rep(3, i => rect(dx - 30, 172 + i * 25, 74, 22, mix(P.wood, P.white, 0.1), { sw: 1 }) + circle(dx - 10, 183 + i * 25, 1.6, P.mustard, { sw: 0.5 }) + circle(dx + 24, 183 + i * 25, 1.6, P.mustard, { sw: 0.5 }));
        back += rect(dx - 24, 104, 56, 64, P.woodDark, { sw: 1.2, rx: 3 }) + rect(dx - 19, 109, 46, 54, mix(P.sky, P.white, 0.45), { sw: 1 }) + line(dx - 10, 114, dx + 6, 140, { stroke: P.white, sw: 2, op: 0.7 });
        back += counterThings(['comb', 'candle'], dx - 30, dx + 40, 168, 1.1);
      } else if (o.side === 'crib') {
        back += rect(dx - 34, 192, 86, 6, P.white, { sw: 1.2 }) + rect(dx - 34, 240, 86, 6, P.white, { sw: 1.2 }) + rep(10, i => line(dx - 30 + i * 9, 198, dx - 30 + i * 9, 240, { sw: 2, stroke: P.white })) + rep(10, i => line(dx - 30 + i * 9, 198, dx - 30 + i * 9, 240, { sw: 0.6 })) + capsule([[dx - 34, fy], [dx - 34, 186]], 3, P.white) + capsule([[dx + 52, fy], [dx + 52, 186]], 3, P.white);
        back += rect(dx - 28, 228, 74, 12, P.sky, { sw: 0.8 }) + line(dx + 8, 80, dx + 8, 140, { sw: 0.8 }) + rep(4, i => circle(dx - 6 + i * 10, 146 + (i % 2) * 4, 4, [P.yellow, P.rose, P.sky, P.sage][i], { sw: 0.8 })) + line(dx - 6, 140, dx + 24, 140, { sw: 1 });
      } else if (o.side === 'desk') {
        back += rect(dx - 38, 178, 86, 6, P.white, { sw: 1.2 }) + capsule([[dx - 34, 184], [dx - 34, fy]], 2.4, P.steel) + capsule([[dx + 44, 184], [dx + 44, fy]], 2.4, P.steel);
        back += pr('laptop', dx, 178, 1.3) + pr('book', dx + 34, 178, 1.1) + pr('mug', dx - 28, 178, 1.1) + rect(dx - 34, 100, 76, 4, P.white, { sw: 1 }) + counterThings(['book', 'book', 'globe'], dx - 30, dx + 40, 100, 1);
        if (c.dark && has('laptop')) { c.lit(prop('laptop', dx, 178, 1.3)); pool(c, dx, 160, 40, 28, '#cdeef2', 0.25); }
      }
      if (o.fan) back += fit('fan', 30, FL + 30, 40, 44, 1.6);
      return {
        back,
        slots: {
          left: { x: 108, y: 276, s: 1.85 }, center: { x: 204, y: 280, s: 1.9 }, right: { x: 298, y: 278, s: 1.88 },
          'back-left': { x: 84, y: 254, s: 1.45 }, 'back-center': { x: 200, y: 256, s: 1.46 }, 'back-right': { x: 360, y: 256, s: 1.46 },
          'bed-edge': { x: 220, y: fy, s: 1.5, seat: true, face: 1 }, 'bed-edge-2': { x: 310, y: fy, s: 1.5, seat: true, face: -1 },
          'at-window': { x: 224, y: 262, s: 1.6, face: 2 }, 'at-side': { x: dx - 50, y: 258, s: 1.55, face: 1 },
        },
        crowd: ROOM_CROWD,
      };
    },
  },

  // A small tiled bathroom: toilet left, pedestal sink and medicine-cabinet mirror, tub with a shower curtain right.
  'apartment-bathroom': {
    label: 'Bathroom with mirror and tub',
    draw(c) {
      c.noTint = true;
      const r = c.r;
      const o = def(c, {
        tile: 'white', trim: P.dark, wall: 'white', floor: 'hex', curtain: rr => rr.pick([P.sky, P.rose, P.sage, P.yellow, P.white]), curtainPat: 'plain',
        window: true, mat: P.sky, towels: [P.rose, P.white], tubCol: P.white, radiator: false, caddy: true, duck: false, hamper: true, plant: false,
      });
      const TILES = { white: P.white, pink: mix(P.rose, P.white, 0.45), mint: mix(P.sage, P.white, 0.35), blue: mix(P.sky, P.white, 0.2), beige: mix(P.sand, P.white, 0.4), yellow: mix(P.yellow, P.white, 0.5), black: P.dark };
      const tile = TILES[o.tile] || o.tile, FL = 244, TW = 156;
      let back = rect(0, 0, 400, FL, wallOf(c, o.wall), { sw: 0 });
      back += rect(0, TW, 400, FL - TW, tile, { sw: 0 }) + shade(0, TW, 400, FL - TW, 'tile', 0.7) + rect(0, TW - 4, 400, 6, o.trim, { sw: 1 });
      back += floor(c, FL, o.floor, null);
      // a frosted window high on the wall
      if (o.window) {
        back += rect(30, 36, 56, 48, c.dark ? mix(c.T.sky[0], P.white, 0.15) : mix(c.T.sky[1], P.white, 0.55), { sw: 1.2 }) + shade(30, 36, 56, 48, 'dots', 0.4) + rect(30, 36, 56, 48, 'none', { sw: 4, stroke: P.white }) + rect(27, 33, 62, 54, 'none', { sw: 1.2 }) + line(30, 60, 86, 60, { sw: 3, stroke: P.white }) + rect(24, 85, 68, 4, P.white, { sw: 1 });
        if (o.plant) back += fit('plant', 46, 85, 14, 24) + pr('toothbrush', 70, 85, 0.9);
      }
      // the toilet, left, seen from the side facing right
      const tx = 58;
      back += rect(tx - 34, 150, 24, 52, P.white, { sw: 1.3, rx: 3 }) + rect(tx - 36, 146, 28, 6, P.white, { sw: 1.2, rx: 2 }) + capsule([[tx - 28, 158], [tx - 20, 158]], 2, P.steel);
      back += path(`M${tx - 14} ${FL + 6}l2 -26q-2 -8 -10 -10h2l-2 -8h56q4 8 -4 14q-10 8 -26 10l-4 20z`, P.white, { sw: 1.3 }) + rect(tx - 16, 196, 56, 6, P.white, { sw: 1.2, rx: 3 });
      // the sink and the medicine cabinet
      const sx = 150;
      back += rect(sx - 30, 56, 60, 76, P.white, { sw: 1.3, rx: 2 }) + rect(sx - 26, 60, 52, 68, mix(P.sky, P.white, 0.5), { sw: 1 }) + line(sx - 16, 66, sx + 4, 100, { stroke: P.white, sw: 2.2, op: 0.8 }) + line(sx - 6, 64, sx + 14, 96, { stroke: P.white, sw: 1.2, op: 0.7 });
      back += rect(sx - 24, 36, 48, 10, P.white, { sw: 1.1 }) + rep(3, i => circle(sx - 14 + i * 14, 41, 3, c.dark ? P.glow : P.cream, { sw: 0.8 }));
      if (c.dark) lamplight(c, sx, 60, 0.9);
      back += rect(sx - 34, 176, 68, 12, P.white, { sw: 1.3, rx: 4 }) + path(`M${sx - 26} 188q2 14 18 16v${FL - 210}h16v${-(FL - 210)}q16 -2 18 -16z`, P.white, { sw: 1.3 }) + capsule([[sx, 176], [sx, 166], [sx + 8, 166]], 2.2, P.steel) + circle(sx - 12, 172, 2.4, P.steel, { sw: 0.8 }) + circle(sx + 14, 172, 2.4, P.steel, { sw: 0.8 });
      back += pr('toothbrush', sx - 24, 176, 0.9) + rect(sx + 18, 166, 7, 10, P.rose, { sw: 0.8, rx: 1.5 });
      // towels on a bar
      back += line(196, 140, 246, 140, { sw: 2.2, stroke: P.steel });
      o.towels.slice(0, 2).forEach((tc, i) => { back += rect(200 + i * 22, 140, 20, 34, tc, { sw: 1.1 }) + line(200 + i * 22, 164, 220 + i * 22, 164, { sw: 0.7, op: 0.5 }); });
      if (o.radiator) back += radiator(196, FL, 50, 34);
      else if (o.hamper) back += rect(204, 206, 34, FL - 202, mix(P.wood, P.sand, 0.4), { sw: 1.2, rx: 3 }) + shade(204, 206, 34, FL - 202, 'cross', 0.6) + rect(202, 200, 38, 7, mix(P.wood, P.sand, 0.4), { sw: 1.2, rx: 2 });
      // the tub, right: rim TR
      const t0 = 262, TR = 214, tc = o.tubCol;
      back += rect(t0, TR - 2, 150, FL + 8 - TR, tc, { sw: 1.4 }) + rect(t0 - 4, TR - 6, 154, 8, tc, { sw: 1.3, rx: 3 }) + line(t0 + 10, TR + 12, 410, TR + 12, { sw: 0.6, op: 0.4 });
      back += capsule([[t0 + 16, 176], [t0 + 16, 168], [t0 + 26, 168]], 2.6, P.steel) + circle(t0 + 16, 184, 3, P.steel, { sw: 0.8 }) + capsule([[t0 + 16, 120], [t0 + 16, 84], [t0 + 26, 80]], 2.2, P.steel) + path(`M${t0 + 22} 80l10 -4l2 8z`, P.steel, { sw: 0.9 });
      if (o.caddy) back += rect(t0 + 50, 150, 40, 4, P.steel, { sw: 0.9 }) + rect(t0 + 54, 134, 8, 16, P.yellow, { sw: 0.8, rx: 1.5 }) + rect(t0 + 64, 130, 8, 20, P.teal, { sw: 0.8, rx: 1.5 }) + rect(t0 + 74, 138, 10, 12, P.rose, { sw: 0.8, rx: 1.5 });
      if (o.duck) back += circle(t0 + 120, TR - 12, 5, P.yellow, { sw: 0.9 }) + circle(t0 + 125, TR - 19, 3.4, P.yellow, { sw: 0.8 }) + path(`M${t0 + 128} ${TR - 19}l4 1l-4 1z`, P.orange, { sw: 0.5 });
      // the shower curtain, gathered at the far right
      back += line(t0 - 6, 34, 404, 34, { sw: 2.4, stroke: P.steel }) + rep(6, i => circle(t0 + 120 + i * 6, 34, 2, 'none', { sw: 0.8 }));
      const cd = `M${t0 + 112} 34h${400 - t0 - 108}v${TR - 40}q-20 6 -30 -2q-6 -60 0 -120q-4 -50 -${400 - t0 - 140} -50z`;
      back += path(cd, o.curtain, { sw: 1.3 }) + rep(4, i => line(t0 + 124 + i * 7, 40, t0 + 126 + i * 7, TR - 14, { sw: 0.7, op: 0.5 }));
      if (o.curtainPat === 'fish') back += c.clip(path(cd, '#fff', { sw: 0 }), rep(9, i => path(`M${t0 + 118 + (i % 3) * 10} ${60 + Math.floor(i / 3) * 40}q5 -4 10 0q-5 4 -10 0zl-3 -3v6z`, P.orange, { sw: 0.6 })));
      else if (o.curtainPat === 'map') back += c.clip(path(cd, '#fff', { sw: 0 }), shade(t0 + 110, 34, 40, 180, 'tile', 0.9) + rep(5, i => line(t0 + 112, 60 + i * 30, 404, 60 + i * 30, { sw: 1.4, stroke: P.red, op: 0.6 })));
      // bath mat
      back += rect(210, FL + 12, 60, 14, o.mat, { sw: 1.1, rx: 4 }) + shade(210, FL + 12, 60, 14, 'vlines', 0.5);
      return {
        back,
        slots: {
          left: { x: 104, y: 276, s: 1.88 }, center: { x: 196, y: 280, s: 1.92 }, right: { x: 290, y: 280, s: 1.9 },
          'back-left': { x: 102, y: 252, s: 1.5 }, 'back-center': { x: 200, y: 254, s: 1.52 }, 'back-right': { x: 240, y: 254, s: 1.52 },
          'at-mirror': { x: sx, y: 258, s: 1.55, face: 2 }, 'on-toilet': { x: tx - 6, y: 258, s: 1.55, seat: true, face: 1 },
          'tub-edge': { x: t0 + 26, y: 264, s: 1.6, seat: true, face: -1 }, 'in-tub': { x: t0 + 74, y: 258, s: 1.42, seat: true, face: 0, cut: TR - 4 },
        },
        crowd: [{ x: 30, y: 262, s: 1.6 }, { x: 370, y: 270, s: 1.7 }, { x: 140, y: 290, s: 2.0 }, { x: 262, y: 292, s: 2.0 }, { x: 18, y: 290, s: 1.95 }, { x: 386, y: 292, s: 1.95 }, { x: 70, y: 296, s: 2.05 }, { x: 330, y: 298, s: 2.05 }],
      };
    },
  },

  // An apartment-building lobby: mailbox bank on the left, elevator(s) at the back, the street door on the right.
  // style prewar (marble, brass), nycha (glazed tile, steel, notices), modern (doorman desk, stone, package shelf).
  'building-lobby': {
    label: 'Building lobby with mailboxes',
    draw(c) {
      c.noTint = true;
      const r = c.r;
      const o = def(c, {
        style: 'prewar', sign: null, elevators: 1, desk: o0 => false, notices: null, bench: false, plants: false, deskSign: 'CONCIERGE',
        wallCol: null, lowCol: null, floor: null, doorCol: null, number: rr => String(rr.int(100, 2400)), packages: true, camera: null,
      });
      const st = o.style;
      const SKIN = {
        prewar: { wall: mix(P.cream, P.sand, 0.3), low: mix(P.rose, P.sand, 0.5), floor: 'terrazzo', box: P.mustard, el: P.mustard, frame: P.woodDark },
        nycha: { wall: mix(P.cream, P.white, 0.4), low: mix(P.sky, P.white, 0.25), floor: 'lino', box: mix(P.steel, P.white, 0.2), el: mix(P.steel, P.white, 0.2), frame: P.red },
        modern: { wall: mix(P.concrete, P.white, 0.2), low: P.woodDark, floor: 'tile', box: P.dark, el: mix(P.steel, P.white, 0.35), frame: P.dark },
      }[st] || {};
      const wall = o.wallCol || SKIN.wall, low = o.lowCol || SKIN.low, FL = 226, LW = 140;
      let back = rect(0, 0, 400, FL, wall, { sw: 0 });
      if (st === 'prewar') {
        back += rep(7, i => path(`M${i * 60 + r.int(0, 30)} ${r.int(20, 60)}q${r.int(10, 30)} 20 ${r.int(-10, 20)} 50t${r.int(5, 25)} 40`, 'none', { sw: 0.6, op: 0.35 }));
        back += rect(0, 18, 400, 8, P.cream, { sw: 1 }) + rep(20, i => rect(i * 20 + 4, 20, 8, 4, mix(P.cream, P.mustard, 0.3), { sw: 0.5 }));
      } else if (st === 'nycha') back += shade(0, 0, 400, LW, 'brick', 0.25);
      else back += rep(14, i => line(i * 30, 0, i * 30, LW, { sw: 0.5, op: 0.3 }));
      back += rect(0, LW, 400, FL - LW, low, { sw: 0 }) + (st === 'nycha' ? shade(0, LW, 400, FL - LW, 'tile', 0.6) : st === 'modern' ? shade(0, LW, 400, FL - LW, 'vlines', 0.4) : '') + rect(0, LW - 3, 400, 5, st === 'nycha' ? P.navy : mix(low, INK, 0.3), { sw: 1 });
      back += floor(c, FL, o.floor || SKIN.floor, st === 'prewar' ? P.dark : st === 'nycha' ? P.navy : P.dark);
      if (st === 'prewar') back += rect(60, FL + 30, 280, 40, 'none', { sw: 1.4, stroke: P.rust, op: 0.6 }) + rect(68, FL + 34, 264, 32, 'none', { sw: 0.8, stroke: P.rust, op: 0.5 });
      // lights
      if (st === 'prewar') for (const lx of [126, 270]) { back += rect(lx - 3, 54, 6, 14, P.mustard, { sw: 0.9 }) + path(`M${lx - 9} 54q9 -18 18 0z`, c.dark ? P.glow : P.cream, { sw: 1 }); if (c.dark) lamplight(c, lx, 50, 0.8); }
      else if (st === 'nycha') back += ceilingLight(c, 200, 'tube');
      else back += rep(4, i => ellipse(60 + i * 95, 4, 10, 3, c.dark ? P.glow : P.white, { sw: 0.8 }));
      // mailbox bank, left
      const mx = 14, my = 76, cols = 6, rows = 6, bw = 15, bh = 15;
      back += rect(mx - 5, my - 14, cols * bw + 10, rows * bh + 22, mix(SKIN.box, INK, 0.25), { sw: 1.3 }) + text(mx + cols * bw / 2, my - 4, st === 'nycha' ? 'U.S. MAIL' : 'LETTERS', { size: 6, fill: st === 'prewar' ? P.cream : P.white });
      for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
        const bx = mx + i * bw, by = my + j * bh;
        back += rect(bx, by, bw - 2, bh - 2, SKIN.box, { sw: 0.8 }) + rect(bx + 2, by + 2, 8, 3, P.white, { sw: 0.4 }) + circle(bx + bw - 6, by + bh - 6, 1.1, INK, { sw: 0 });
      }
      if (st === 'nycha') back += rect(mx + 20, my + 34, 26, 8, P.white, { sw: 0.6, tf: `rotate(-6 ${mx + 30} ${my + 38})` });
      // elevators, centre back
      const els = Math.max(1, Math.min(2, o.elevators)), ew = 64, ex0 = els === 2 ? 146 : 168;
      for (let k = 0; k < els; k++) {
        const ex = ex0 + k * (ew + 26);
        back += rect(ex - 6, 70, ew + 12, FL - 70, SKIN.frame, { sw: 1.3 }) + rect(ex, 78, ew, FL - 78, SKIN.el, { sw: 1.2 }) + line(ex + ew / 2, 78, ex + ew / 2, FL, { sw: 1.2 });
        if (st === 'prewar') back += rect(ex + 6, 92, ew / 2 - 12, 50, 'none', { sw: 0.8 }) + rect(ex + ew / 2 + 6, 92, ew / 2 - 12, 50, 'none', { sw: 0.8 }) + rect(ex + 6, 150, ew / 2 - 12, 60, 'none', { sw: 0.8 }) + rect(ex + ew / 2 + 6, 150, ew / 2 - 12, 60, 'none', { sw: 0.8 });
        else back += line(ex + 6, 80, ex + 6, FL - 2, { stroke: P.white, sw: 1.4, op: 0.6 });
        // floor indicator: a dial (prewar) or a number
        if (st === 'prewar') back += path(`M${ex + ew / 2 - 16} 66a16 16 0 0 1 32 0z`, P.mustard, { sw: 1 }) + line(ex + ew / 2, 66, ex + ew / 2 + 9, 56, { sw: 1.2 });
        else back += rect(ex + ew / 2 - 10, 56, 20, 11, P.dark, { sw: 1 }) + text(ex + ew / 2, 65, String(r.int(1, 9)), { size: 8, fill: P.red, font: 'monospace' });
        back += rect(ex + ew + 9, 136, 7, 14, mix(SKIN.el, P.white, 0.2), { sw: 0.8 }) + circle(ex + ew + 12.5, 141, 1.6, c.dark ? P.glow : P.white, { sw: 0.6 }) + circle(ex + ew + 12.5, 146, 1.6, P.white, { sw: 0.6 });
      }
      // notices taped up, or a building directory
      const nx = els === 2 ? 126 : 252;
      if (o.notices ?? st === 'nycha') {
        back += rect(nx - 2, 92, 32, 22, P.white, { sw: 0.8, tf: `rotate(-3 ${nx} 92)` }) + text(nx + 14, 100, 'NOTICE', { size: 5, weight: 'bold', fill: P.red }) + rep(3, i => line(nx + 2, 104 + i * 3, nx + 26, 104 + i * 3, { sw: 0.5, op: 0.5 }));
        back += rect(nx + 2, 118, 26, 18, P.yellow, { sw: 0.8, tf: `rotate(2 ${nx} 118)` }) + text(nx + 15, 126, 'TENANT', { size: 4.2 }) + text(nx + 15, 131, 'MEETING', { size: 4.2 });
      } else if (st === 'prewar') back += rect(nx, 86, 40, 52, P.dark, { sw: 1.2 }) + rep(9, i => rect(nx + 5, 92 + i * 5, 30, 2, P.white, { sw: 0, op: 0.8 }));
      // the camera in the corner
      if (o.camera ?? st !== 'prewar') back += rect(140, 20, 12, 7, P.white, { sw: 0.9, rx: 2 }) + circle(138, 25, 2.4, P.dark, { sw: 0.6 }) + line(150, 20, 156, 14, { sw: 1 });
      // the street door, right, with the hour outside
      const dx = 328, dw = 66;
      back += rect(dx - 6, 50, dw + 12, FL - 50, SKIN.frame === P.red ? P.dark : SKIN.frame, { sw: 1.4 });
      back += outside(c, dx, 58, dw, FL - 64, 'street');
      back += rect(dx, 58, dw, FL - 64, 'none', { sw: 4, stroke: st === 'modern' ? P.steel : st === 'prewar' ? P.woodDark : P.dark }) + line(dx + dw / 2, 58, dx + dw / 2, FL - 6, { sw: 3, stroke: st === 'prewar' ? P.woodDark : P.dark }) + capsule([[dx + dw / 2 - 6, 130], [dx + dw / 2 - 6, 160]], 2, P.steel) + capsule([[dx + dw / 2 + 6, 130], [dx + dw / 2 + 6, 160]], 2, P.steel);
      if (st === 'prewar') back += path(`M${dx - 6} 50q${dw / 2 + 6} -34 ${dw + 12} 0z`, P.woodDark, { sw: 1.3 }) + path(`M${dx} 50q${dw / 2} -26 ${dw} 0z`, mix(c.T.sky[1], P.white, 0.3), { sw: 1 });
      const sign = o.sign || (st === 'prewar' ? 'THE ' + r.pick(['ROXBURY', 'BEVERLY', 'ALDEN', 'MARLBOROUGH', 'CLAREMONT']) : o.number);
      back += text(dx + dw / 2, 40, sign, { size: 7, fill: st === 'prewar' ? P.mustard : INK, ls: 0.6 });
      // the buzzer panel
      back += rect(dx - 24, 120, 12, 26, P.steel, { sw: 0.9 }) + rep(5, i => circle(dx - 18, 125 + i * 4.5, 1.2, P.dark, { sw: 0 }));
      if (o.bench) back += rect(30, 196, 80, 6, st === 'prewar' ? P.woodDark : P.wood, { sw: 1.2 }) + capsule([[36, 202], [36, FL + 4]], 3, P.dark) + capsule([[104, 202], [104, FL + 4]], 3, P.dark);
      if (o.plants) back += fit('plant', 310, FL + 2, 24, 50, 1.6);
      // the desk
      const slots = {
        left: { x: 110, y: 272, s: 1.85 }, center: { x: 204, y: 276, s: 1.9 }, right: { x: 292, y: 274, s: 1.88 },
        'back-left': { x: 96, y: 236, s: 1.42 }, 'back-center': { x: 200, y: 238, s: 1.44 }, 'back-right': { x: 300, y: 236, s: 1.42 },
        'at-mailboxes': { x: 60, y: 240, s: 1.45, face: 2 }, 'at-elevator': { x: ex0 + ew / 2, y: 236, s: 1.42, face: 2 }, 'in-doorway': { x: dx + dw / 2, y: 232, s: 1.36, face: -1 },
      };
      if (o.desk) {
        const kx = els === 2 ? 66 : 262, kw = 74, kt = 178;
        if (els === 2) { slots['at-mailboxes'] = { x: 140, y: 242, s: 1.45, face: -1 }; }
        if (o.packages && els === 2) back += rep(4, i => pr(i % 2 ? 'box' : 'package', kx + kw + 12 + (i % 2) * 14, FL + 4 - Math.floor(i / 2) * 14, 1.1));
        else if (o.packages) back += rect(kx - 6, 92, kw + 12, 4, P.woodDark, { sw: 1 }) + rect(kx - 6, 128, kw + 12, 4, P.woodDark, { sw: 1 }) + rep(5, i => pr(i % 2 ? 'box' : 'package', kx + 6 + i * 15, 92, 0.9)) + rep(4, i => pr(i % 2 ? 'package' : 'box', kx + 10 + i * 17, 128, 1.0));
        back += rect(kx, kt, kw, FL + 10 - kt, st === 'modern' ? P.woodDark : P.wood, { sw: 1.4 }) + rect(kx - 4, kt - 4, kw + 8, 6, st === 'modern' ? P.concrete : mix(P.wood, INK, 0.2), { sw: 1.2 }) + rect(kx + 12, kt + 10, kw - 24, 10, P.dark, { sw: 0.8 }) + text(kx + kw / 2, kt + 18, o.deskSign, { size: 5.5, fill: P.white });
        back += rect(kx + kw - 22, kt - 16, 18, 12, P.dark, { sw: 1 }) + rect(kx + kw - 20, kt - 14, 14, 8, c.r.pick(['#4b6a7a', '#3f5a4a']), { sw: 0 }) + rect(kx + 6, kt - 4, 14, 3, P.white, { sw: 0.5 });
        slots['behind-desk'] = { x: kx + kw / 2 - 6, y: 222, s: 1.4, face: 0, cut: kt - 4 };
        if (els !== 2) slots['back-right'] = { x: 316, y: 240, s: 1.44 };
      }
      return { back, slots, crowd: [{ x: 30, y: 232, s: 1.36 }, { x: 250, y: 234, s: 1.38 }, { x: 150, y: 236, s: 1.4 }, { x: 362, y: 238, s: 1.4 }, { x: 56, y: 254, s: 1.55 }, { x: 340, y: 256, s: 1.58 }, { x: 18, y: 284, s: 1.9 }, { x: 384, y: 286, s: 1.9 }, { x: 160, y: 296, s: 2.0 }] };
    },
  },

  // A hallway landing: stairs climbing off to the left, two apartment doors (or a door and the elevator).
  // style tenement (two-tone paint, pressed tin, hex tile), nycha (painted block, steel doors), brownstone (carpet, wallpaper), prewar.
  'stairwell-landing': {
    label: 'Stairwell and hallway landing',
    draw(c) {
      c.noTint = true;
      const r = c.r;
      const o = def(c, {
        style: 'tenement', doors: ['4A', '4B'], doorCol: null, wallTop: null, wallLow: null, elevator: false, stroller: false, shoes: false,
        mezuzah: false, menus: true, bike: false, sign: null, mat: P.rust, floorNum: '4', wreath: false, window: false,
      });
      const st = o.style;
      const SK = {
        tenement: { top: mix(P.cream, P.sand, 0.3), low: mix(P.olive, P.wood, 0.4), door: P.woodDark, floor: 'hex', step: mix(P.concrete, P.white, 0.3), rail: P.dark },
        nycha: { top: mix(P.cream, P.white, 0.3), low: mix(P.sage, P.teal, 0.3), door: P.red, floor: 'terrazzo', step: mix(P.concrete, P.slate, 0.25), rail: mix(P.sage, P.teal, 0.4) },
        brownstone: { top: mix(P.rose, P.cream, 0.6), low: P.woodDark, door: P.woodDark, floor: 'carpet', step: P.rust, rail: P.woodDark },
        prewar: { top: mix(P.cream, P.sky, 0.25), low: mix(P.cream, P.sand, 0.6), door: P.dark, floor: 'tile', step: mix(P.concrete, P.white, 0.4), rail: P.dark },
      }[st] || {};
      const FL = 230, top = o.wallTop || SK.top, low = o.wallLow || SK.low, doorCol = o.doorCol || SK.door;
      let back = rect(0, 0, 400, FL, top, { sw: 0 });
      if (st === 'tenement') back += shade(0, 0, 400, 22, 'cross', 0.6) + rect(0, 0, 400, 22, 'none', { sw: 0 }) + line(0, 22, 400, 22, { sw: 1.2 });
      if (st === 'brownstone') back += rep(14, i => path(`M${i * 30 + 15} 30q-6 8 0 16q6 8 0 16`, 'none', { sw: 0.8, stroke: mix(P.rose, P.plum, 0.4), op: 0.6 })) + rep(14, i => circle(i * 30 + 15, 80, 2.4, mix(P.rose, P.plum, 0.3), { sw: 0 }));
      if (st === 'nycha') back += shade(0, 0, 400, FL, 'brick', 0.25);
      back += rect(0, 140, 400, FL - 140, low, { sw: 0 }) + (st === 'brownstone' ? shade(0, 140, 400, FL - 140, 'vlines', 0.5) : '') + rect(0, 137, 400, 5, mix(low, INK, 0.3), { sw: 1 });
      back += floor(c, FL, SK.floor, null);
      // the light
      if (st === 'nycha') back += ceilingLight(c, 250, 'tube');
      else back += ceilingLight(c, 250, 'dome');
      back += text(260, 48, o.sign || '', { size: 6, fill: P.red });
      if (!o.sign) back += text(250, 56, o.floorNum, { size: 18, fill: mix(low, INK, 0.25), font: 'Georgia,serif' });
      // doors
      const doorAt = (x, num, k) => {
        let d = rect(x - 6, 64, 72, FL - 64, mix(top, INK, 0.25), { sw: 1.3 }) + rect(x, 70, 60, FL - 70, doorCol, { sw: 1.3 });
        if (st !== 'nycha') d += rect(x + 7, 80, 46, 60, 'none', { sw: 0.9 }) + rect(x + 7, 150, 46, 66, 'none', { sw: 0.9 });
        d += circle(x + 30, 98, 2, P.mustard, { sw: 0.8 }) + text(x + 30, 116, num, { size: 8, fill: st === 'nycha' ? P.white : P.mustard, font: 'Georgia,serif' });
        // a stack of locks and the knob
        d += rep(st === 'tenement' ? 3 : 2, i => rect(x + 46, 130 + i * 10, 7, 7, P.mustard, { sw: 0.7, rx: 1 })) + circle(x + 50, 166, 3.4, P.mustard, { sw: 0.9 });
        if (o.mezuzah && k === 0) d += rect(x + 62, 120, 3, 16, P.mustard, { sw: 0.6, rx: 1, tf: `rotate(18 ${x + 63} 128)` });
        if (o.wreath && k === 1) d += circle(x + 30, 136, 12, 'none', { sw: 4.5, stroke: P.green }) + circle(x + 30, 148, 2.4, P.red, { sw: 0.6 });
        d += rect(x + 2, FL + 2, 56, 9, k ? mix(o.mat, P.slate, 0.4) : o.mat, { sw: 1, rx: 2 });
        if (o.menus && k === 1) d += rect(x + 10, FL + 1, 14, 5, P.white, { sw: 0.6, tf: `rotate(-8 ${x + 16} ${FL + 3})` }) + rect(x + 22, FL + 2, 12, 5, P.yellow, { sw: 0.6, tf: `rotate(10 ${x + 28} ${FL + 4})` });
        return d;
      };
      const d1 = 160, d2 = 300;
      back += doorAt(d1, o.doors[0], 0);
      if (o.elevator) {
        back += rect(d2 - 6, 64, 76, FL - 64, P.dark, { sw: 1.3 }) + rect(d2, 72, 64, FL - 72, mix(P.steel, P.white, 0.3), { sw: 1.2 }) + line(d2 + 32, 72, d2 + 32, FL, { sw: 1.2 }) + rect(d2 + 74, 130, 7, 14, P.steel, { sw: 0.8 }) + circle(d2 + 77.5, 137, 1.8, c.dark ? P.glow : P.white, { sw: 0.6 }) + rect(d2 + 22, 54, 20, 9, P.dark, { sw: 0.9 }) + text(d2 + 32, 61.5, o.floorNum, { size: 7, fill: P.red, font: 'monospace' });
      } else back += doorAt(d2, o.doors[1], 1);
      if (o.shoes) back += pr('shoes', d1 + 74, FL + 8, 1.2) + pr('shoes', d1 + 92, FL + 10, 1.1);
      if (o.stroller) back += fit('stroller', d1 + 98, FL + 12, 50, 74, 1.3);
      if (o.bike) back += circle(380, FL - 8, 16, 'none', { sw: 2 }) + circle(330, FL - 8, 16, 'none', { sw: 2 }) + path(`M330 ${FL - 8}l18 -24h24l8 24M348 ${FL - 32}l8 24l16 -24`, 'none', { sw: 2, stroke: P.blue });
      // stairs climbing to the left: rise 16, run 12, from x B at the floor
      const B = 128, RI = 16, RU = 12, N = 8;
      let prof = `M${B} ${FL}`;
      for (let i = 0; i < N; i++) prof += `V${FL - (i + 1) * RI}H${B - (i + 1) * RU}`;
      prof += `V${FL}Z`;
      back += path(prof, SK.step, { sw: 1.3 });
      for (let i = 0; i < N; i++) back += rect(B - (i + 1) * RU, FL - (i + 1) * RI, RU + 2, 3, mix(SK.step, INK, 0.2), { sw: 0 });
      back += line(B + 4, FL, B - N * RU - 10, FL - N * RI - 14, { sw: 1.2 });
      if (o.window) back += windowAt(c, 10, 16, 54, 66, { view: o.window === true ? 'airshaft' : o.window, guard: true });
      // the railing on the open (near) side
      for (let i = 0; i < N; i += 1) back += line(B - i * RU - 6, FL - i * RI - RI, B - i * RU - 6, FL - i * RI - RI - 56, { sw: 1.6, stroke: SK.rail });
      back += capsule([[B + 4, FL - 62], [B - N * RU, FL - N * RI - 62]], 3.4, SK.rail) + rect(B + 1, FL - 74, 7, 74, SK.rail, { sw: 1.2 }) + circle(B + 4.5, FL - 76, 4.5, SK.rail, { sw: 1 });
      return {
        back,
        slots: {
          left: { x: 112, y: 272, s: 1.85 }, center: { x: 210, y: 276, s: 1.9 }, right: { x: 298, y: 274, s: 1.88 },
          'back-left': { x: 150, y: 240, s: 1.42 }, 'back-center': { x: 232, y: 240, s: 1.44 }, 'back-right': { x: 372, y: 240, s: 1.42 },
          'in-doorway': { x: d1 + 30, y: 236, s: 1.42, face: 0 }, 'at-door-2': { x: d2 + 30, y: 236, s: 1.42, face: o.elevator ? 2 : 0 },
          'on-stairs': { x: B - 4.5 * RU, y: FL - 5 * RI + 1, s: 1.34, face: 1 },
          'stair-seat': { x: B - 4.5 * RU, y: FL - 1.6 * RI, s: 1.3, seat: true, face: 1 },
        },
        crowd: [{ x: 360, y: 236, s: 1.38 }, { x: 270, y: 238, s: 1.4 }, { x: 196, y: 240, s: 1.42 }, { x: 340, y: 256, s: 1.58 }, { x: 60, y: 262, s: 1.62 }, { x: 384, y: 286, s: 1.9 }, { x: 18, y: 286, s: 1.9 }, { x: 160, y: 296, s: 2.0 }],
      };
    },
  },

  // Tar beach: a flat roof behind its parapet, the stair bulkhead on the left, a water tower and the skyline.
  'tar-beach-rooftop': {
    label: 'Rooftop (tar beach)',
    draw(c) {
      const r = c.r;
      const o = def(c, {
        skyline: 'midtown', roof: 'silver', parapet: P.brick, chairs: 2, chairCol: [P.blue, P.white], lights: true, coop: false, grill: false,
        garden: false, waterTower: true, dish: false, towel: false, cooler: true, flag: null, bulkheadCol: null, mural: null,
      });
      const HZ = 176, PT = 190, PB = 210;
      let back = sky(c, 0, 0, 400, HZ + 10, { skyline: false });
      back += farSkyline(c, HZ, o.skyline);
      // neighbouring roofs just beyond the parapet
      back += rect(-4, HZ - 6, 140, 26, mix(P.brick, P.sand, 0.4), { sw: 1.2 }) + rect(280, HZ - 14, 130, 34, mix(P.sand, P.gray, 0.4), { sw: 1.2 }) + rect(282, HZ - 18, 126, 5, mix(P.sand, INK, 0.25), { sw: 1 });
      if (o.waterTower) back += waterTower(330, HZ - 14, 1.5);
      back += rect(150, HZ - 24, 10, 28, P.brick, { sw: 1 }) + rect(148, HZ - 26, 14, 4, P.dark, { sw: 0.8 }) + capsule([[180, HZ + 10], [180, HZ - 12]], 3, P.steel) + path(`M174 ${HZ - 14}h12l-3 -6h-6z`, P.steel, { sw: 0.8 });
      // the parapet with its terracotta coping
      back += rect(-4, PT, 408, PB - PT, o.parapet, { sw: 1.4 }) + shade(-4, PT, 408, PB - PT, 'brick', 0.45) + rect(-4, PT - 5, 408, 6, mix(P.rust, P.sand, 0.4), { sw: 1.2 });
      if (o.mural) back += text(150, PB - 5, o.mural, { size: 12, fill: P.white, font: "'Abril Fatface',Georgia,serif", ls: 1 });
      // the roof deck
      const ROOF = { silver: mix(P.steel, P.white, 0.35), tar: mix(P.dark, P.slate, 0.3), green: mix(P.green, P.sage, 0.5), pavers: mix(P.concrete, P.rust, 0.15) }[o.roof] || o.roof;
      back += rect(0, PB, 400, 90, ROOF, { sw: 0 }) + line(0, PB, 400, PB, { sw: 1.3 });
      if (o.roof === 'pavers') back += shade(0, PB, 400, 90, 'tile', 0.6);
      else back += rep(6, i => path(`M${r.int(0, 380)} ${r.int(PB + 8, 290)}l${r.int(10, 30)} ${r.int(-4, 4)}`, 'none', { sw: 0.8, op: 0.35 })) + shade(0, PB, 400, 90, 'dots', 0.25);
      if (c.wx === 'snow') back += rect(0, PB, 400, 10, '#f4f6f6', { sw: 0 }) + rect(-4, PT - 8, 408, 4, '#f4f6f6', { sw: 0, rx: 2 });
      if (c.wx === 'rain') back += rep(5, i => ellipse(r.range(60, 380), r.range(PB + 20, 290), r.range(14, 30), 3, mix(ROOF, P.sky, 0.5), { sw: 0, op: 0.8 }));
      // the stair bulkhead, left, with its steel door
      const bc = o.bulkheadCol || mix(P.brick, P.sand, 0.3);
      back += rect(-6, 96, 92, PB + 30 - 96, bc, { sw: 1.4 }) + shade(-6, 96, 92, PB + 30 - 96, 'brick', 0.35) + rect(-8, 90, 96, 7, mix(bc, INK, 0.3), { sw: 1.2 });
      back += rect(22, 126, 44, PB + 30 - 126, P.slate, { sw: 1.3 }) + circle(58, 186, 2.4, P.steel, { sw: 0.8 }) + rect(28, 136, 32, 10, P.red, { sw: 0.8 }) + text(44, 143, 'ALARM', { size: 5.5, fill: P.white });
      back += rect(30, 110, 22, 10, P.dark, { sw: 0.8 });
      if (c.dark || c.dim) { c.lit(rect(36, 110, 10, 6, P.glow, { sw: 0.8 })); pool(c, 44, 150, 34, 40, P.glow, 0.18); }
      if (o.flag) back += line(80, 92, 80, 50, { sw: 1.4 }) + flag(80, 50, 30, 20, o.flag, 'h');
      // things on the roof
      if (o.lights) back += stringLights(c, 86, 100, 404, 112, 14, 14);
      if (o.garden) back += rep(4, i => rect(104 + i * 30, PB - 2 - 16, 26, 18, P.wood, { sw: 1.1 }) + rep(3, j => circle(110 + i * 30 + j * 7, PB - 20 - (j % 2) * 5, 6, mix(P.green, P.olive, j * 0.3), { sw: 0.8 })) + circle(112 + i * 30, PB - 18, 1.8, P.red, { sw: 0.5 }));
      if (o.coop) {
        const kx = 296, ky = PB + 4;
        back += rect(kx, ky - 64, 96, 54, mix(P.wood, P.sand, 0.4), { sw: 1.3 }) + shade(kx + 4, ky - 60, 88, 30, 'cross', 0.9) + poly([[kx - 6, ky - 64], [kx + 48, ky - 80], [kx + 102, ky - 64]], P.white, { sw: 1.2 }) + rep(4, i => line(kx + 6 + i * 28, ky - 10, kx + 6 + i * 28, ky + 6, { sw: 2 })) + rect(kx + 60, ky - 28, 26, 16, P.white, { sw: 1 }) + capsule([[kx + 98, ky - 60], [kx + 98, ky - 110]], 1.4, P.dark) + path(`M${kx + 98} ${ky - 110}l18 4l-18 4`, P.red, { sw: 0.8 });
        for (let i = 0; i < 4; i++) back += animal('pigeon', kx + 10 + i * 22, ky - 64 - (i % 2 ? 0 : 2), 1, null, i % 2 === 1);
        for (let i = 0; i < 5; i++) back += animal('pigeon', 160 + i * 34 + r.range(-8, 8), 40 + r.range(-12, 12), 0.8, null, i % 2 === 0);
      }
      if (o.dish) back += path(`M362 ${PB - 30}a16 16 0 0 1 22 22z`, P.white, { sw: 1.2 }) + line(373, PB - 19, 380, PB - 4, { sw: 1.4 }) + line(373, PB - 19, 362, PB - 26, { sw: 0.8 });
      if (o.grill) back += path(`M108 ${PB + 6}q0 -24 20 -24q20 0 20 24z`, P.dark, { sw: 1.3 }) + line(112, PB + 6, 108, PB + 30, { sw: 1.6 }) + line(144, PB + 6, 148, PB + 30, { sw: 1.6 }) + line(128, PB + 6, 128, PB + 28, { sw: 1.6 }) + path(`M124 ${PB - 22}q-6 -10 2 -20t0 -18M132 ${PB - 22}q-6 -10 2 -20`, 'none', { sw: 1, stroke: P.white, op: 0.8 });
      if (o.cooler) back += rect(342, PB + 16, 34, 22, P.blue, { sw: 1.2, rx: 2 }) + rect(340, PB + 12, 38, 6, P.white, { sw: 1.1, rx: 2 }) + rect(352, PB + 22, 14, 3, P.white, { sw: 0.6 });
      if (o.towel) back += rect(150, 262, 90, 26, P.yellow, { sw: 1.1 }) + rep(4, i => rect(150, 264 + i * 6, 90, 3, P.red, { sw: 0, op: 0.7 }));
      // folding beach chairs (seats)
      const cs = [[252, 262, 1.6], [336, 270, 1.7]].slice(0, o.chairs);
      cs.forEach(([x, fy, s], i) => {
        const st = fy - 32 * s, col = o.chairCol[i % o.chairCol.length];
        back += capsule([[x - 22 * s / 1.6, fy], [x + 12, st - 4]], 2, P.steel) + capsule([[x + 22 * s / 1.6, fy], [x - 12, st - 4]], 2, P.steel);
        back += poly([[x - 18, st - 2], [x + 18, st - 2], [x + 16, st - 50 * s / 1.6], [x - 16, st - 50 * s / 1.6]], col, { sw: 1.2 }) + shade(x - 18, st - 50 * s / 1.6, 36, 48 * s / 1.6, 'vlines', 0.5) + rect(x - 20, st - 4, 40, 6, col, { sw: 1.1 });
      });
      const slots = {
        left: { x: 116, y: 272, s: 1.8 }, center: { x: 196, y: 276, s: 1.85 }, right: { x: 292, y: 280, s: 1.85 },
        'back-left': { x: 120, y: 226, s: 1.4 }, 'back-center': { x: 200, y: 228, s: 1.42 }, 'back-right': { x: 300, y: 228, s: 1.42 },
        'at-parapet': { x: 220, y: 222, s: 1.36, face: 2 }, 'on-parapet': { x: 150, y: 238, s: 1.4, seat: true, face: 1 },
        'in-doorway': { x: 44, y: PB + 30, s: 1.45, face: 1 },
      };
      cs.forEach(([x, fy, s], i) => { slots['chair-' + (i + 1)] = { x, y: fy, s, seat: true, face: i ? -1 : 1 }; });
      return { back, front: precip(c), slots, crowd: [{ x: 108, y: 222, s: 1.32 }, { x: 368, y: 226, s: 1.36 }, { x: 250, y: 226, s: 1.38 }, { x: 150, y: 236, s: 1.45 }, { x: 96, y: 256, s: 1.6 }, { x: 352, y: 262, s: 1.65 }, { x: 24, y: 286, s: 1.9 }, { x: 384, y: 290, s: 1.95 }, { x: 160, y: 296, s: 2.0 }] };
    },
  },

  // Outside a window on the fire escape: the landing grate underfoot, the railing in front, the open window behind.
  'fire-escape': {
    label: 'Fire escape outside a window',
    draw(c) {
      const r = c.r;
      const o = def(c, {
        brick: P.brick, trim: P.white, iron: P.dark, curtain: P.rose, plants: true, chair: true, laundry: false, flag: null,
        cat: false, ac: true, lights: false, ladder: true, gap: 'street', interior: P.cream,
      });
      const WB = 236, SILL = 206, EDGE = 284;
      // the gap at the left edge: sky and the block beyond
      let back = sky(c, 0, 0, 60, WB, { skyline: false });
      back += c.clip(rect(0, 0, 60, WB, '#fff', { sw: 0 }), rect(-4, 60, 70, 200, mix(P.sand, P.slate, 0.3), { sw: 1.1 }) + rep(6, i => facadeWin(c, 6 + (i % 2) * 26, 72 + Math.floor(i / 2) * 40, 14, 22, { p: 0.5 })));
      // the facade
      back += rect(40, -4, 364, WB + 4, o.brick, { sw: 1.4 }) + shade(40, -4, 364, WB + 4, 'brick', 0.45);
      // the window we climb out of: open lower sash, curtains blowing, the room inside
      const wx = 144, ww = 112, wt = 44;
      back += rect(wx - 8, wt - 8, ww + 16, 6, o.trim, { sw: 1.2 }) + rect(wx - 6, SILL, ww + 12, 7, o.trim, { sw: 1.3 });
      const roomLit = c.dark || c.dim;
      back += rect(wx, wt, ww, SILL - wt, roomLit ? mix(o.interior, P.glow, 0.5) : mix(o.interior, INK, 0.35), { sw: 1.3 });
      if (roomLit) c.hole(rect(wx, wt, ww, SILL - wt, '#000', { sw: 0 }));
      back += rect(wx + 6, wt + 30, 30, 36, mix(o.interior, INK, 0.2), { sw: 0.8 }) + rect(wx + 76, wt + 70, 30, 40, mix(o.interior, INK, 0.15), { sw: 0.8 }) + circle(wx + 56, wt + 14, 5, roomLit ? P.glow : P.white, { sw: 0.8 });
      if (roomLit) pool(c, wx + ww / 2, SILL - 30, 70, 40, P.glow, 0.2);
      back += rect(wx, wt, ww, (SILL - wt) * 0.48, c.dark ? mix('#3d4656', P.glow, 0.25) : mix(c.T.sky[1], '#3d4656', 0.4), { sw: 1.2 }) + line(wx + 10, wt + 8, wx + 30, wt + 40, { stroke: P.white, sw: 1.2, op: 0.5 }) + rect(wx - 2, wt + (SILL - wt) * 0.48 - 3, ww + 4, 6, o.trim, { sw: 1.1 });
      back += path(`M${wx + 2} ${wt}h${ww * 0.22}q-4 ${(SILL - wt) * 0.6} 10 ${SILL - wt - 4}q-18 2 -${ww * 0.22 + 10} 4z`, o.curtain, { sw: 1.1 }) + path(`M${wx + ww - 2} ${wt}h-${ww * 0.2}q8 ${(SILL - wt) * 0.5} -2 ${SILL - wt - 2}h${ww * 0.2}z`, o.curtain, { sw: 1.1 });
      back += rect(wx - 6, wt - 4, ww + 12, 4, o.trim, { sw: 0 }) + rect(wx, wt, ww, SILL - wt, 'none', { sw: 4, stroke: o.trim }) + rect(wx - 3, wt - 3, ww + 6, SILL - wt + 6, 'none', { sw: 1.2 });
      // neighbour windows: one with an AC, one with blinds
      back += rect(300, wt - 2, 70, 6, o.trim, { sw: 1 }) + facadeWin(c, 304, wt + 6, 62, 120, { p: 0.45 }) + rect(298, wt + 126, 74, 6, o.trim, { sw: 1.1 });
      if (o.ac && has('ac')) back += prop('ac', 335, wt + 122, 1.9);
      back += rect(58, wt - 2, 66, 6, o.trim, { sw: 1 }) + facadeWin(c, 62, wt + 6, 58, 120, { p: 0.4 }) + rect(56, wt + 126, 70, 6, o.trim, { sw: 1.1 });
      // the upper landing's underside and its ladder
      back += rect(40, -6, 364, 14, o.iron, { sw: 1.2 }) + shade(40, -6, 364, 14, 'cross', 0.9);
      if (o.ladder) {
        const lx0 = 296, lx1 = 330;
        back += line(lx0, 8, lx0 + 40, WB, { sw: 2.2, stroke: o.iron }) + line(lx1, 8, lx1 + 40, WB, { sw: 2.2, stroke: o.iron });
        for (let i = 1; i < 11; i++) { const t = i / 11; back += line(lx0 + 40 * t, 8 + (WB - 8) * t, lx1 + 40 * t, 8 + (WB - 8) * t, { sw: 1.6, stroke: o.iron }); }
      }
      // the landing grate, seen from a little above
      back += poly([[0, WB], [400, WB], [400, EDGE], [0, EDGE]], mix(o.iron, P.slate, 0.3), { sw: 1.3 }) + c.clip(poly([[0, WB], [400, WB], [400, EDGE], [0, EDGE]], '#fff', { sw: 0 }), rep(60, i => line(i * 8 - 40, WB, i * 8 - 20, EDGE, { sw: 1.2, stroke: mix(o.iron, P.steel, 0.4) })));
      if (c.wx === 'snow') back += rect(0, WB, 400, 6, '#f4f6f6', { sw: 0 }) + rect(wx - 6, SILL - 3, ww + 12, 4, '#f4f6f6', { sw: 0, rx: 2 });
      back += rect(0, EDGE, 400, 6, o.iron, { sw: 1.2 }) + rect(0, EDGE + 6, 400, 12, mix(P.slate, INK, 0.45), { sw: 0 });
      // below the edge: the street far down
      back += rect(30, EDGE + 8, 30, 8, P.red, { sw: 0.6 }) + rect(210, EDGE + 9, 26, 7, P.yellow, { sw: 0.6 }) + line(0, EDGE + 7, 400, EDGE + 7, { sw: 0.6, op: 0.5 });
      // on the landing
      if (o.plants) back += fit('plant', 76, WB + 8, 18, 34, 1.2) + rect(96, WB - 4, 20, 14, P.rust, { sw: 1 }) + rep(3, i => circle(100 + i * 6, WB - 10 - (i % 2) * 4, 5, P.green, { sw: 0.8 })) + circle(104, WB - 12, 1.6, P.red, { sw: 0.4 }) + circle(110, WB - 8, 1.6, P.red, { sw: 0.4 });
      if (o.chair) back += plasticChair(334, WB + 4, WB + 46, o.chair === true ? P.white : o.chair);
      back += rect(270, WB - 2, 12, 12, mix(P.steel, P.white, 0.2), { sw: 0.9 }) + text(276, WB + 6, 'Café', { size: 4 });
      if (o.cat) back += animal('cat', 104, WB + 14, 1.3, o.cat === true ? P.dark : o.cat, true);
      // front: the railing, laundry or a flag on it, the weather
      const RT = 206;
      let front = rect(-4, RT, 408, 4, o.iron, { sw: 1.2 }) + rect(-4, RT + 34, 408, 3, o.iron, { sw: 1 });
      for (let x = 4; x < 400; x += 13) front += line(x, RT + 4, x, EDGE, { sw: 1.8, stroke: o.iron });
      front += line(-4, RT + 2, 30, WB - 2, { sw: 2.2, stroke: o.iron }) + line(404, RT + 2, 372, WB - 2, { sw: 2.2, stroke: o.iron });
      if (o.laundry) front += [[20, P.white], [52, P.sky], [300, P.rose], [334, P.yellow]].map(([x, col]) => rect(x, RT + 3, 24, 30, col, { sw: 1.1 }) + line(x + 4, RT + 3, x + 4, RT + 6, { sw: 1.6 })).join('');
      if (o.flag) front += flag(360, RT + 4, 34, 22, o.flag, 'h');
      if (o.lights) front += stringLights(c, 0, RT - 2, 400, RT - 2, 4, 16);
      front += precip(c);
      return {
        back, front,
        slots: {
          left: { x: 108, y: 268, s: 1.72 }, center: { x: 200, y: 272, s: 1.76 }, right: { x: 292, y: 268, s: 1.72 },
          'back-left': { x: 92, y: 246, s: 1.48 }, 'back-center': { x: 200, y: 248, s: 1.5 }, 'back-right': { x: 300, y: 246, s: 1.48 },
          'on-sill': { x: 176, y: 252, s: 1.44, seat: true, face: 1 }, 'in-window': { x: 186, y: 254, s: 1.45, face: 1, cut: SILL },
          'landing-chair': { x: 334, y: WB + 46, s: 1.44, seat: true, face: -1 },
        },
        crowd: [{ x: 120, y: 244, s: 1.46 }, { x: 266, y: 244, s: 1.46 }, { x: 60, y: 256, s: 1.58 }, { x: 350, y: 258, s: 1.6 }, { x: 20, y: 276, s: 1.74 }, { x: 384, y: 278, s: 1.76 }, { x: 150, y: 280, s: 1.78 }, { x: 250, y: 282, s: 1.8 }],
      };
    },
  },

  // A house front seen square-on with its stoop coming down to the sidewalk. Seats on the steps.
  // style brownstone | limestone | queens-brick (short stoop, awning, front yard) | si-porch (frame house, porch) | bronx-walkup.
  'stoop-exterior': {
    label: 'Stoop and house front',
    draw(c) {
      const r = c.r;
      const o = def(c, {
        style: 'brownstone', facade: null, trim: null, door: null, number: rr => String(rr.int(12, 480)), awning: [P.green, P.white], cans: true, tree: true,
        planters: false, flag: null, wreath: false, virgin: false, sign: null, lights: false, bike: false, fence: null, siding: null,
      });
      const ST = {
        brownstone: { facade: mix(P.woodDark, P.rust, 0.3), trim: mix(P.woodDark, INK, 0.25), door: P.woodDark, NS: 6, RI: 18, W: 96, rail: 'iron', DH: 130, DW: 54, roof: 16 },
        limestone: { facade: mix(P.cream, P.sand, 0.55), trim: mix(P.sand, P.gray, 0.4), door: P.dark, NS: 5, RI: 18, W: 92, rail: 'stone', DH: 124, DW: 50, roof: 18 },
        'queens-brick': { facade: P.brick, trim: P.white, door: P.white, NS: 4, RI: 17, W: 70, rail: 'pipe', DH: 108, DW: 42, roof: 28 },
        'si-porch': { facade: mix(P.sky, P.white, 0.35), trim: P.white, door: P.red, NS: 3, RI: 17, W: 74, rail: 'porch', DH: 104, DW: 40, roof: 40 },
        'bronx-walkup': { facade: mix(P.brick, P.sand, 0.25), trim: P.cream, door: P.dark, NS: 3, RI: 15, W: 128, rail: 'pipe', DH: 118, DW: 64, roof: -10 },
      };
      const S = ST[o.style] || ST.brownstone, sty = o.style;
      const facade = o.facade || o.siding || S.facade, trim = o.trim || S.trim, doorCol = o.door || S.door;
      const G = 278, BL = 250, NS = S.NS, RI = S.RI, T = G - NS * RI, cx = 200;
      // sky and the house
      let back = sky(c, 0, 0, 400, 120, { skyline: false });
      if (sty === 'si-porch') {
        back += poly([[-10, 70], [200, -30], [410, 70]], mix(P.dark, P.slate, 0.4), { sw: 1.4 }) + rect(-6, 64, 412, BL - 64, facade, { sw: 1.4 }) + shade(-6, 64, 412, BL - 64, 'hlines', 0.5);
        back += facadeWin(c, 176, 2, 48, 44, { trim, p: 0.5 });
      } else {
        back += rect(-6, S.roof, 412, BL - S.roof, facade, { sw: 1.4 });
        if (sty !== 'limestone') back += shade(-6, S.roof, 412, BL - S.roof, sty === 'brownstone' ? 'hlines' : 'brick', 0.35);
        else back += rect(-6, S.roof, 150, BL - S.roof, mix(facade, INK, 0.06), { sw: 0 }) + line(144, S.roof, 144, BL, { sw: 0.8, op: 0.5 }) + rep(10, i => line(-6, S.roof + 20 + i * 22, 412, S.roof + 20 + i * 22, { sw: 0.5, op: 0.3 }));
        if (sty === 'brownstone' || sty === 'limestone') back += rect(-8, S.roof - 10, 416, 14, trim, { sw: 1.3 }) + rep(26, i => rect(i * 16 - 4, S.roof + 4, 8, 6, trim, { sw: 0.7 }));
        else if (sty === 'queens-brick') back += rect(-8, S.roof - 6, 416, 8, mix(P.sand, P.gray, 0.3), { sw: 1.2 });
      }
      // windows: tall parlor windows (or two storeys of plain ones) either side of the door, garden-level ones under them
      const winCols = sty === 'bronx-walkup' ? [30, 92, 290, 352] : [52, 112, 270, 330];
      const ww = sty === 'bronx-walkup' ? 32 : 38;
      if (sty === 'brownstone' || sty === 'limestone') {
        for (const wx of winCols) back += facadeWin(c, wx - ww / 2, T - 112, ww, 100, { trim, p: 0.55 }) + rect(wx - ww / 2 - 4, T - 118, ww + 8, 8, trim, { sw: 1.1 });
        for (const wx of winCols) back += facadeWin(c, wx - ww / 2, 20 + S.roof, ww, Math.max(10, T - 150 - S.roof), { trim, p: 0.4 });
      } else if (sty === 'bronx-walkup') {
        for (let fl = 0; fl < 2; fl++) for (const wx of winCols) back += facadeWin(c, wx - ww / 2, 26 + fl * 72, ww, 52, { trim, p: 0.5 });
        back += rect(250, 50, 140, 3, P.dark, { sw: 0 }) + rect(250, 122, 140, 3, P.dark, { sw: 0 }) + rep(10, i => line(254 + i * 14, 34, 254 + i * 14, 50, { sw: 0.8 })) + line(270, 53, 300, 122, { sw: 1.2 }) + line(280, 53, 310, 122, { sw: 1.2 });
      } else {
        for (const wx of [winCols[0] + 20, winCols[3] - 20]) back += facadeWin(c, wx - 26, S.roof + 22, 52, 56, { trim, p: 0.5 }) + rect(wx - 30, S.roof + 78, 60, 5, trim, { sw: 1 });
        if (sty === 'queens-brick') back += rect(cx - 40, S.roof + 12, 80, 72, mix(facade, INK, 0.15), { sw: 1.2 }) + facadeWin(c, cx - 32, S.roof + 20, 64, 54, { trim, p: 0.5 });
        for (const wx of [winCols[0] + 20, winCols[3] - 20]) back += facadeWin(c, wx - 26, T - 86, 52, 62, { trim, p: 0.5 }) + rect(wx - 30, T - 24, 60, 5, trim, { sw: 1 });
      }
      // garden-level windows with grilles behind the areaway
      if (sty === 'brownstone' || sty === 'limestone' || sty === 'bronx-walkup') for (const wx of [winCols[1], winCols[2]]) {
        back += facadeWin(c, wx - 16, BL - 46, 32, 34, { p: 0.3 });
        back += rep(5, i => line(wx - 14 + i * 7, BL - 46, wx - 14 + i * 7, BL - 12, { sw: 1.4 })) + line(wx - 16, BL - 30, wx + 16, BL - 30, { sw: 1.2 });
      }
      // sidewalk, curb, street
      back += rect(0, BL, 400, 42, mix(P.concrete, P.white, 0.25), { sw: 0 }) + line(0, BL, 400, BL, { sw: 1.4 });
      for (let x = 20; x < 400; x += 70) back += line(x, BL, x - 12, 292, { sw: 0.8, op: 0.4 });
      back += rect(0, 292, 400, 4, P.gray, { sw: 1.1 }) + rect(0, 296, 400, 8, '#5c5955', { sw: 0 });
      if (c.wx === 'snow') back += rect(0, 286, 400, 7, '#f4f6f6', { sw: 0, rx: 3 });
      if (c.wx === 'rain') for (let i = 0; i < 5; i++) back += ellipse(r.range(20, 380), r.range(258, 288), r.range(10, 22), 2, '#c9d4d8', { sw: 0, op: 0.7 });
      // the areaway or front yard: fence, cans, planters, a statue
      const fenceCol = o.fence || (sty === 'queens-brick' || sty === 'si-porch' ? P.steel : P.dark);
      if (sty === 'queens-brick' || sty === 'si-porch') {
        for (const [a, b] of [[-4, cx - S.W / 2 - 14], [cx + S.W / 2 + 14, 404]]) {
          back += rect(a, BL - 2, b - a, 3, fenceCol, { sw: 0.8 }) + rect(a, BL - 26, b - a, 2, fenceCol, { sw: 0.6 }) + c.clip(rect(a, BL - 26, b - a, 24, '#fff', { sw: 0 }), shade(a, BL - 26, b - a, 24, 'cross', 1)) + rep(Math.ceil((b - a) / 40), i => capsule([[a + i * 40, BL], [a + i * 40, BL - 30]], 2, fenceCol));
        }
      } else {
        for (const [a, b] of [[-4, cx - S.W / 2 - 12], [cx + S.W / 2 + 12, 404]]) {
          for (let x = a + 4; x < b; x += 7) back += line(x, BL, x, BL - 30, { sw: 1.4, stroke: fenceCol }) + poly([[x - 2, BL - 30], [x, BL - 35], [x + 2, BL - 30]], fenceCol, { sw: 0.5 });
          back += line(a, BL - 26, b, BL - 26, { sw: 1.4, stroke: fenceCol }) + line(a, BL - 6, b, BL - 6, { sw: 1.4, stroke: fenceCol });
        }
      }
      if (o.cans) {
        const cxs = sty === 'si-porch' ? [] : [22, 46, 70];
        cxs.forEach((x, i) => { const col = i === 2 ? P.blue : mix(P.slate, P.gray, 0.4); back += rect(x - 10, BL - 30, 20, 30, col, { sw: 1.2, rx: 2 }) + rect(x - 12, BL - 34, 24, 5, mix(col, INK, 0.2), { sw: 1.1, rx: 2 }) + line(x - 6, BL - 24, x - 6, BL - 6, { sw: 0.6, op: 0.4 }) + line(x + 6, BL - 24, x + 6, BL - 6, { sw: 0.6, op: 0.4 }); });
      }
      if (o.planters) back += rep(2, i => rect(cx + S.W / 2 + 30 + i * 50, BL - 24, 34, 22, P.rust, { sw: 1.1 }) + rep(3, j => circle(cx + S.W / 2 + 38 + i * 50 + j * 9, BL - 28 - (j % 2) * 4, 7, mix(P.green, P.olive, j * 0.3), { sw: 0.9 })) + circle(cx + S.W / 2 + 44 + i * 50, BL - 30, 2, i ? P.rose : P.red, { sw: 0.5 }));
      if (o.virgin) { const vx = 70; back += path(`M${vx - 18} ${BL - 2}v-34q18 -22 36 0v34z`, P.sky, { sw: 1.2 }) + path(`M${vx - 6} ${BL - 4}q-2 -18 6 -26q8 8 6 26z`, P.white, { sw: 1 }) + circle(vx, BL - 34, 4, P.pink, { sw: 0.8 }) + path(`M${vx - 6} ${BL - 30}q6 -10 12 0`, P.blue, { sw: 0.8 }); }
      // the porch (si-porch): deck, posts, roof, plastic chairs
      if (sty === 'si-porch') {
        back += rect(-6, T, 412, 6, P.white, { sw: 1.2 }) + rect(-6, T + 6, 412, BL - T - 6, mix(P.dark, facade, 0.5), { sw: 1.2 }) + shade(-6, T + 6, 412, BL - T - 6, 'cross', 0.6);
        back += rect(-6, 64, 412, 10, P.white, { sw: 1.3 }) + rep(5, i => rect(10 + i * 95, 74, 8, T - 74, P.white, { sw: 1.1 }));
        back += plasticChair(96, T - 44, T, P.white) + plasticChair(306, T - 44, T, P.white);
      }
      // the door, its transom and lights
      const dx = cx - S.DW / 2, dt = T - S.DH;
      back += rect(dx - 8, dt - 12, S.DW + 16, S.DH + 12, trim, { sw: 1.3 });
      if (sty === 'brownstone' || sty === 'limestone') back += rect(dx - 14, dt - 22, S.DW + 28, 12, trim, { sw: 1.3 }) + path(`M${dx - 14} ${dt - 22}l6 -10h${S.DW + 16}l6 10z`, trim, { sw: 1.2 });
      back += rect(dx, dt + 24, S.DW, S.DH - 24, doorCol, { sw: 1.3 }) + rect(dx, dt, S.DW, 22, c.dark ? P.glow : mix(c.T.sky[1], '#3d4656', 0.5), { sw: 1.1 }) + text(cx, dt + 15, o.number, { size: 9, fill: c.dark ? INK : P.white, font: 'Georgia,serif' });
      if (c.dark) c.hole(rect(dx, dt, S.DW, 22, '#000', { sw: 0 }));
      if (S.DW > 46) back += line(cx, dt + 24, cx, T, { sw: 1.2 }) + rect(dx + 6, dt + 32, S.DW / 2 - 12, 44, sty === 'bronx-walkup' ? (c.dark ? P.glow : '#3d4656') : 'none', { sw: 0.9 }) + rect(cx + 6, dt + 32, S.DW / 2 - 12, 44, sty === 'bronx-walkup' ? (c.dark ? P.glow : '#3d4656') : 'none', { sw: 0.9 });
      else back += rect(dx + 7, dt + 32, S.DW - 14, 30, mix(c.T.sky[1], '#3d4656', 0.5), { sw: 0.9 }) + rect(dx + 7, dt + 70, S.DW - 14, S.DH - 100, 'none', { sw: 0.9 });
      back += circle(dx + S.DW - 8, dt + S.DH * 0.6, 2.4, P.mustard, { sw: 0.8 });
      if (sty === 'bronx-walkup') back += rep(8, i => line(dx + 6 + i * 7, dt + 32, dx + 6 + i * 7, dt + 76, { sw: 0.9 })) + rect(dx - 22, dt + 50, 12, 24, P.steel, { sw: 0.9 }) + rep(5, i => circle(dx - 16, dt + 55 + i * 4, 1.1, P.dark, { sw: 0 }));
      if (o.wreath) back += circle(cx - (S.DW > 46 ? S.DW / 4 : 0), dt + 56, 10, 'none', { sw: 4.5, stroke: P.green }) + circle(cx - (S.DW > 46 ? S.DW / 4 : 0), dt + 66, 2.4, P.red, { sw: 0.6 });
      for (const lx of [dx - 16, dx + S.DW + 16]) {
        back += rect(lx - 4, dt + 20, 8, 12, c.dark || c.dim ? P.glow : P.cream, { sw: 1 }) + path(`M${lx - 6} ${dt + 20}l6 -6l6 6z`, P.dark, { sw: 0.9 });
        if (c.dark || c.dim) { c.lit(rect(lx - 4, dt + 20, 8, 12, P.glow, { sw: 1 })); pool(c, lx, dt + 30, 26, 22, P.glow, 0.25); }
      }
      if (sty === 'queens-brick' && o.awning) {
        const [a1, a2] = o.awning;
        back += poly([[dx - 20, dt - 14], [dx + S.DW + 20, dt - 14], [dx + S.DW + 28, dt + 14], [dx - 28, dt + 14]], a1, { sw: 1.3 }) + c.clip(poly([[dx - 20, dt - 14], [dx + S.DW + 20, dt - 14], [dx + S.DW + 28, dt + 14], [dx - 28, dt + 14]], '#fff', { sw: 0 }), rep(8, i => rect(dx - 28 + i * 14, dt - 16, 7, 32, a2, { sw: 0 }))) + path(`M${dx - 28} ${dt + 14}h${S.DW + 56}`, 'none', { sw: 1.3 }) + rep(10, i => path(`M${dx - 28 + i * ((S.DW + 56) / 10)} ${dt + 14}q${(S.DW + 56) / 20} 6 ${(S.DW + 56) / 10} 0`, a1, { sw: 1 }));
      }
      if (o.sign) back += rect(cx + S.DW / 2 + 22, dt + 60, 36, 14, P.white, { sw: 0.9 }) + text(cx + S.DW / 2 + 40, dt + 70, o.sign, { size: 4.6, fill: P.red, weight: 'bold' });
      if (o.flag) back += line(dx + S.DW + 30, dt + 10, dx + S.DW + 56, dt - 16, { sw: 1.4 }) + flag(dx + S.DW + 44, dt - 34, 30, 20, o.flag, 'h');
      if (o.lights) back += stringLights(c, 0, S.roof + 6, 400, S.roof + 6, 6, 18);
      // the stoop: risers and treads, cheek walls, rails
      const stepCol = sty === 'brownstone' ? mix(facade, P.white, 0.08) : sty === 'limestone' ? mix(facade, P.white, 0.15) : sty === 'si-porch' ? P.white : sty === 'queens-brick' ? mix(P.concrete, P.rust, 0.2) : mix(P.concrete, P.slate, 0.2);
      const half = i => S.W / 2 - i * 1.2;
      for (let i = NS - 1; i >= 0; i--) {
        const y0 = G - (i + 1) * RI;
        back += rect(cx - half(i), y0, half(i) * 2, RI, mix(stepCol, INK, 0.12), { sw: 1.1 }) + rect(cx - half(i) - 2, y0, half(i) * 2 + 4, 4, stepCol, { sw: 1 });
      }
      if (S.rail === 'stone') for (const sgn of [-1, 1]) back += poly([[cx + sgn * (S.W / 2 + 2), G], [cx + sgn * (S.W / 2 + 18), G], [cx + sgn * (S.W / 2 + 18), T - 24], [cx + sgn * (S.W / 2 + 2), T - 24]], mix(facade, INK, 0.1), { sw: 1.3 }) + rect(cx + sgn * (S.W / 2 + 10) - 10, G - 50, 20, 8, facade, { sw: 1.1 });
      else if (S.rail === 'iron') for (const sgn of [-1, 1]) {
        const rx0 = cx + sgn * (S.W / 2 + 6);
        back += rect(cx + sgn * (S.W / 2 + 2) - (sgn < 0 ? 10 : 0), T, 10, G - T, mix(facade, INK, 0.2), { sw: 1.1 });
        back += path(`M${rx0} ${T - 40}L${rx0} ${G - 54}q0 14 ${sgn * 12} 22q${sgn * 6} 6 ${sgn * 2} 14`, 'none', { sw: 3, stroke: P.dark }) + rep(NS, i => line(rx0, G - i * RI - RI, rx0, G - i * RI - RI - 36, { sw: 1.2 })) + circle(rx0 + sgn * 14, G - 18, 4, P.dark, { sw: 0.8 });
      } else if (S.rail === 'pipe' || S.rail === 'porch') for (const sgn of [-1, 1]) {
        const rx0 = cx + sgn * (S.W / 2 - 4);
        back += capsule([[rx0, G], [rx0, T - 44]], 2.4, S.rail === 'porch' ? P.white : P.dark) + capsule([[rx0, T - 44], [rx0 + sgn * 4, T - 44]], 2.4, S.rail === 'porch' ? P.white : P.dark);
      }
      if (o.bike) back += circle(334, G - 12, 14, 'none', { sw: 2 }) + circle(378, G - 12, 14, 'none', { sw: 2 }) + path(`M334 ${G - 12}l16 -20h20l8 20M350 ${G - 32}l6 20l14 -20`, 'none', { sw: 2, stroke: P.red });
      // the street tree in its pit; the canopy goes in front
      let front = '';
      if (o.tree) {
        back += rect(352, 282, 36, 7, '#6b5a48', { sw: 1 }) + rect(367, 120, 6, 166, P.woodDark, { sw: 1.2 });
        front += c.wx === 'snow' || c.wx === 'gray' ? path('M370 130l-20 -40M370 140l26 -50M370 110l-6 -50M350 90l-14 -10M396 90l10 -16', 'none', { sw: 2.4, stroke: P.woodDark }) : circle(348, 112, 26, P.green, { sw: 1.4 }) + circle(390, 104, 28, mix(P.green, P.olive, 0.3), { sw: 1.4 }) + circle(370, 82, 24, P.green, { sw: 1.4 });
      }
      front += precip(c);
      const k = Math.min(NS, Math.round(52 / RI)), ss = +(k * RI / 32).toFixed(2);
      const slots = {
        left: { x: 92, y: 284, s: 1.82 }, center: { x: 200, y: 292, s: 1.88 }, right: { x: 300, y: 284, s: 1.82 },
        'back-left': { x: 70, y: 258, s: 1.52 }, 'back-center': { x: 200, y: G - 2 * RI, s: 1.5 }, 'back-right': { x: 330, y: 258, s: 1.52 },
        'step-low': { x: cx - Math.min(34, S.W / 2 - 6), y: G, s: ss, seat: true, face: 1 }, 'step-low-2': { x: cx + Math.min(32, S.W / 2 - 6), y: G, s: ss, seat: true, face: -1 },
        'in-doorway': { x: cx, y: T, s: +Math.min(1.35, S.DH / 112).toFixed(2), face: 0 },
      };
      if (NS > k) slots['step-high'] = { x: cx + 4, y: G - (NS - k) * RI, s: +(ss * 0.94).toFixed(2), seat: true, face: -1 };
      if (sty === 'si-porch') { slots['porch-chair'] = { x: 96, y: T, s: 1.38, seat: true, face: 1 }; slots['porch-chair-2'] = { x: 306, y: T, s: 1.38, seat: true, face: -1 }; }
      return { back, front, slots, crowd: [{ x: 20, y: 256, s: 1.48 }, { x: 384, y: 258, s: 1.5 }, { x: 120, y: 260, s: 1.52 }, { x: 278, y: 262, s: 1.54 }, { x: 40, y: 276, s: 1.72 }, { x: 352, y: 278, s: 1.74 }, { x: 140, y: 290, s: 1.88 }, { x: 260, y: 292, s: 1.9 }, { x: 12, y: 296, s: 1.95 }] };
    },
  },

  // Out back: a fenced yard behind the rowhouses (fig tree, grill, plastic chairs, a laundry line) or a
  // shared courtyard between apartment walls (benches, lines strung window to window).
  'backyard-courtyard': {
    label: 'Backyard or courtyard',
    draw(c) {
      const r = c.r;
      const o = def(c, {
        style: 'yard', fence: 'wood', ground: 'concrete', fig: true, figWrapped: false, grill: true, laundry: true, chairs: 2, chairCol: P.white,
        table: false, umbrella: null, grotto: false, tomatoes: true, pool: false, flag: null, lights: false, wall: P.brick, wall2: mix(P.sand, P.brick, 0.3), hopscotch: false, benchCol: P.green,
      });
      const FB = 214;
      let back = sky(c, 0, 0, 400, 150, { skyline: false }), front = '';
      const ylow = o.style === 'courtyard' ? 236 : FB;
      const wrapped = o.figWrapped || c.wx === 'snow';
      if (o.style === 'courtyard') {
        // three walls of windows
        back += rect(56, -6, 288, ylow + 6, o.wall, { sw: 1.4 }) + shade(56, -6, 288, ylow + 6, 'brick', 0.4);
        for (let fl = 0; fl < 4; fl++) for (let i = 0; i < 6; i++) back += facadeWin(c, 70 + i * 46, 6 + fl * 50, 22, 32, { trim: P.cream, p: 0.45 });
        back += poly([[-4, -6], [56, -6], [56, ylow], [-4, ylow + 26]], o.wall2, { sw: 1.4 }) + poly([[404, -6], [344, -6], [344, ylow], [404, ylow + 26]], o.wall2, { sw: 1.4 });
        for (let fl = 0; fl < 4; fl++) { back += poly([[10, 6 + fl * 52], [40, 10 + fl * 50], [40, 40 + fl * 50], [10, 42 + fl * 52]], c.dark && r.chance(0.5) ? P.glow : '#3d4656', { sw: 1.1 }); back += poly([[390, 6 + fl * 52], [360, 10 + fl * 50], [360, 40 + fl * 50], [390, 42 + fl * 52]], c.dark && r.chance(0.5) ? P.glow : '#3d4656', { sw: 1.1 }); }
        // the ground: paving, a drain, chalk
        back += poly([[-4, ylow + 26], [56, ylow], [344, ylow], [404, ylow + 26], [404, 300], [-4, 300]], o.ground === 'pavers' ? mix(P.concrete, P.rust, 0.15) : mix(P.concrete, P.slate, 0.25), { sw: 1.3 }) + shade(0, ylow, 400, 300 - ylow, o.ground === 'pavers' ? 'tile' : 'dots', 0.4);
        back += ellipse(200, 282, 10, 3, P.dark, { sw: 1 });
        if (o.hopscotch) back += [[180, 278], [180, 262], [166, 248], [194, 248], [180, 236]].map(([x, y], i) => rect(x - 9, y - 7, 18, 14, 'none', { sw: 1.4, stroke: P.white }) + text(x, y + 3, String(i + 1), { size: 7, fill: P.white })).join('');
        // benches along the back wall, a tree in a planter
        for (const bx of [72, 248]) back += rect(bx, ylow - 40, 82, 6, o.benchCol, { sw: 1.2 }) + rect(bx, ylow - 62, 82, 5, o.benchCol, { sw: 1.1 }) + rect(bx, ylow - 54, 82, 5, o.benchCol, { sw: 1.1 }) + capsule([[bx + 6, ylow - 34], [bx + 6, ylow]], 2.4, P.dark) + capsule([[bx + 76, ylow - 34], [bx + 76, ylow]], 2.4, P.dark);
        back += rect(180, ylow - 26, 40, 26, P.concrete, { sw: 1.2 }) + rect(197, ylow - 90, 6, 66, P.woodDark, { sw: 1.1 });
        back += c.wx === 'snow' ? path(`M200 ${ylow - 80}l-16 -24M200 ${ylow - 70}l18 -26`, 'none', { sw: 2, stroke: P.woodDark }) : circle(186, ylow - 100, 18, P.green, { sw: 1.2 }) + circle(214, ylow - 104, 18, mix(P.green, P.olive, 0.3), { sw: 1.2 }) + circle(200, ylow - 118, 16, P.green, { sw: 1.2 });
        // lines strung window to window across the court
        if (o.laundry) for (const [y0, y1] of [[40, 70], [96, 84]]) {
          back += line(40, y0, 360, y1, { sw: 0.8 }) + circle(40, y0, 2.4, P.steel, { sw: 0.8 }) + circle(360, y1, 2.4, P.steel, { sw: 0.8 });
          for (let i = 0; i < 6; i++) { const t = 0.12 + i * 0.14, x = 40 + 320 * t, y = y0 + (y1 - y0) * t + 3; back += rect(x - 7, y, 14, r.int(12, 20), r.pick([P.white, P.sky, P.rose, P.yellow, P.navy, P.red]), { sw: 0.9 }); }
        }
      } else {
        // backs of the rowhouses beyond the fence
        let x = -10;
        const cols = [mix(P.brick, P.sand, 0.2), mix(P.sand, P.gray, 0.4), P.brick, mix(P.sky, P.white, 0.5), mix(P.brick, P.rust, 0.4)];
        let n = 0;
        while (x < 410) {
          const w = r.int(84, 110), top = r.int(30, 60), col = cols[n++ % cols.length];
          back += rect(x, top, w, FB - top, col, { sw: 1.3 }) + (col === cols[3] ? shade(x, top, w, FB - top, 'hlines', 0.4) : shade(x, top, w, FB - top, 'brick', 0.3)) + rect(x - 2, top - 4, w + 4, 5, mix(col, INK, 0.3), { sw: 1 });
          for (let fl = 0; fl < 2; fl++) for (let i = 0; i < 2; i++) back += facadeWin(c, x + 16 + i * (w / 2), top + 14 + fl * 52, 20, 30, { trim: P.white, p: 0.45 });
          if (r.chance(0.5)) back += rect(x + 8, top + 96, w - 16, 3, P.dark, { sw: 0 }) + rep(Math.floor((w - 16) / 8), i => line(x + 10 + i * 8, top + 84, x + 10 + i * 8, top + 96, { sw: 0.7 }));
          x += w;
        }
        // the fence
        if (o.fence === 'wood') back += rect(-4, 146, 408, FB - 146, mix(P.wood, P.sand, 0.25), { sw: 1.3 }) + rep(30, i => line(i * 14, 146, i * 14, FB, { sw: 0.8 })) + rep(30, i => poly([[i * 14, 146], [i * 14 + 7, 140], [i * 14 + 14, 146]], mix(P.wood, P.sand, 0.25), { sw: 0.8 }));
        else if (o.fence === 'chainlink') back += rect(-4, 150, 408, FB - 150, mix(P.steel, P.white, 0.2), { sw: 0, op: 0.4 }) + shade(-4, 150, 408, FB - 150, 'cross', 0.9) + line(-4, 150, 404, 150, { sw: 2, stroke: P.steel }) + rep(6, i => capsule([[i * 80, FB], [i * 80, 148]], 2, P.steel)) + rep(16, i => line(i * 26, 152, i * 26, FB, { sw: 5, stroke: i % 2 ? P.green : P.white, op: 0.7 }));
        else back += rect(-4, 140, 408, FB - 140, o.wall, { sw: 1.3 }) + shade(-4, 140, 408, FB - 140, 'brick', 0.5) + rect(-6, 136, 412, 6, P.concrete, { sw: 1.1 }) + rep(9, i => path(`M${i * 46 + 10} 140q6 20 -4 40q10 10 2 30`, 'none', { sw: 2.4, stroke: P.green }) + rep(4, j => ellipse(i * 46 + 12 + (j % 2 ? 4 : -4), 150 + j * 16, 5, 3, P.green, { sw: 0.6 })));
        // the ground
        const GC = { concrete: mix(P.concrete, P.white, 0.15), grass: mix(P.green, P.sage, 0.45), pavers: mix(P.concrete, P.rust, 0.18) }[o.ground] || o.ground;
        back += rect(0, FB, 400, 300 - FB, GC, { sw: 0 }) + line(0, FB, 400, FB, { sw: 1.4 }) + (o.ground === 'pavers' ? shade(0, FB, 400, 86, 'tile', 0.6) : o.ground === 'grass' ? shade(0, FB, 400, 86, 'vlines', 0.4) : path(`M60 ${FB + 30}l40 6l20 -4l30 10M250 ${FB + 50}l30 -6l24 8`, 'none', { sw: 0.8, op: 0.4 }));
        if (c.wx === 'snow') back += rect(0, FB, 400, 14, '#f4f6f6', { sw: 0 }) + rect(-4, 140, 408, 6, '#f4f6f6', { sw: 0, rx: 3 });
        if (c.wx === 'rain') back += rep(5, i => ellipse(r.range(40, 360), r.range(FB + 20, 290), r.range(14, 28), 3, '#c9d4d8', { sw: 0, op: 0.7 }));
        if (o.tomatoes) back += rep(4, i => rect(110 + i * 34, FB - 18, 18, 18, i % 2 ? P.white : P.orange, { sw: 1 }) + capsule([[119 + i * 34, FB - 18], [119 + i * 34, FB - 62]], 1, P.wood) + rep(4, j => circle(115 + i * 34 + (j % 2) * 8, FB - 26 - j * 9, 6, mix(P.green, P.olive, 0.3), { sw: 0.8 })) + circle(117 + i * 34, FB - 34, 2.2, P.red, { sw: 0.5 }) + circle(122 + i * 34, FB - 48, 2.2, P.red, { sw: 0.5 }));
        if (o.grotto) { const gx = 54; back += path(`M${gx - 26} ${FB + 6}v-40q26 -40 52 0v40z`, mix(P.white, P.sky, 0.3), { sw: 1.4 }) + path(`M${gx - 8} ${FB + 2}q-2 -26 8 -36q10 10 8 36z`, P.white, { sw: 1 }) + path(`M${gx - 8} ${FB + 2}q-2 -26 8 -36q2 18 -8 36z`, P.sky, { sw: 0.8 }) + circle(gx, FB - 40, 4.5, P.pink, { sw: 0.8 }) + rep(4, i => circle(gx - 20 + i * 13, FB + 8, 4, [P.red, P.yellow, P.rose, P.white][i], { sw: 0.6 })); }
        if (o.pool) back += ellipse(118, 276, 50, 12, P.sky, { sw: 1.4 }) + ellipse(118, 272, 44, 8, mix(P.sky, P.white, 0.4), { sw: 1 });
        if (o.grill) { const gx = o.grotto ? 120 : 52; back += path(`M${gx - 20} ${FB + 18}q0 -26 20 -26q20 0 20 26z`, P.dark, { sw: 1.3 }) + rect(gx - 22, FB + 16, 44, 4, P.dark, { sw: 1 }) + line(gx - 16, FB + 20, gx - 20, FB + 46, { sw: 1.6 }) + line(gx + 16, FB + 20, gx + 20, FB + 46, { sw: 1.6 }) + line(gx, FB + 20, gx, FB + 44, { sw: 1.6 }) + path(`M${gx - 4} ${FB - 10}q-6 -10 2 -20t0 -18M${gx + 6} ${FB - 10}q-6 -10 2 -20`, 'none', { sw: 1, stroke: P.white, op: 0.8 }); }
        // the fig tree (or wrapped for winter)
        if (o.fig) {
          if (wrapped) back += path(`M346 ${FB + 24}q-14 -60 -6 -120q10 -12 22 0q8 60 -4 120z`, mix(P.sand, P.wood, 0.4), { sw: 1.3 }) + shade(330, FB - 100, 36, 124, 'cross', 0.6) + rep(4, i => line(334, FB - 76 + i * 24, 360, FB - 80 + i * 24, { sw: 1.2, stroke: P.woodDark })) + path(`M338 ${FB - 98}l4 -14h18l4 14z`, P.orange, { sw: 1.1 });
          else {
            back += path(`M342 ${FB + 24}q4 -40 -6 -70l-18 -30M346 ${FB - 30}q12 -26 28 -40M340 ${FB - 46}q4 -30 -2 -50`, 'none', { sw: 5, stroke: mix(P.gray, P.woodDark, 0.4) }) + rect(330, FB + 20, 28, 6, '#6b5a48', { sw: 1 });
            const leaf = (x, y, k, col) => path(`M${x} ${y}q${-10 * k} ${-4 * k} ${-12 * k} ${-14 * k}q${6 * k} ${2 * k} ${8 * k} ${-2 * k}q${-2 * k} ${-8 * k} ${4 * k} ${-12 * k}q${6 * k} ${4 * k} ${4 * k} ${12 * k}q${4 * k} ${2 * k} ${8 * k} ${2 * k}q${-2 * k} ${10 * k} ${-12 * k} ${14 * k}z`, col, { sw: 1 });
            for (let i = 0; i < 22; i++) front += leaf(r.range(304, 404), r.range(30, 150), r.range(1.4, 2.1), mix(P.green, P.olive, r.range(0, 0.4)));
            front += circle(330, 120, 3, P.plum, { sw: 0.6 }) + circle(372, 96, 3, P.plum, { sw: 0.6 }) + circle(350, 70, 3, P.green, { sw: 0.6 });
          }
        }
        // the laundry line from the back window pulley to a pole
        if (o.laundry) {
          back += capsule([[300, FB + 8], [300, 60]], 2.2, P.steel) + line(0, 50, 300, 62, { sw: 0.8 }) + circle(300, 62, 2.4, P.steel, { sw: 0.8 });
          for (let i = 0; i < 7; i++) { const x = 30 + i * 36, y = 50 + (x / 300) * 12 + 2; back += rect(x - 9, y, 18, r.int(14, 24), r.pick([P.white, P.sky, P.rose, P.yellow, P.navy, P.red, P.green]), { sw: 0.9 }) + line(x - 6, y - 2, x - 6, y + 2, { sw: 1.4 }) + line(x + 6, y - 2, x + 6, y + 2, { sw: 1.4 }); }
        }
        if (o.umbrella) back += capsule([[204, FB + 20], [204, 70]], 1.6, P.white) + path(`M150 84q54 -40 108 0z`, o.umbrella, { sw: 1.3 }) + rep(4, i => path(`M${150 + i * 27} 84q13.5 6 27 0`, o.umbrella, { sw: 1 }));
        if (o.table) back += ellipse(204, FB + 18, 34, 7, o.chairCol, { sw: 1.2 }) + path(`M176 ${FB + 20}l-4 26M232 ${FB + 20}l4 26M196 ${FB + 24}l-2 24M212 ${FB + 24}l2 24`, 'none', { sw: 2.4 });
      }
      if (o.flag) back += flag(o.style === 'courtyard' ? 76 : 20, o.style === 'courtyard' ? 110 : 100, 34, 22, o.flag, 'h');
      if (o.lights) back += stringLights(c, 0, 60, 400, 70, 12, 16);
      // chairs (seats)
      const seats = {};
      if (o.style === 'courtyard') {
        seats['bench-1'] = { x: 104, y: ylow + 6, s: 1.44, seat: true, face: 1 };
        seats['bench-2'] = { x: 300, y: ylow + 6, s: 1.44, seat: true, face: -1 };
      } else {
        const pcs = [[142, 258, 1.5, 1], [266, 258, 1.5, -1], [330, 280, 1.7, -1]].slice(0, o.chairs);
        pcs.forEach(([x, fy, s, f], i) => { back += plasticChair(x, fy - 32 * s, fy, o.chairCol); seats['chair-' + (i + 1)] = { x, y: fy, s, seat: true, face: f }; });
      }
      front += precip(c);
      const yb = o.style === 'courtyard' ? ylow + 8 : FB + 22;
      return {
        back, front,
        slots: {
          left: { x: 104, y: 278, s: 1.82 }, center: { x: 204, y: 282, s: 1.86 }, right: { x: 296, y: 280, s: 1.84 },
          'back-left': { x: 84, y: yb, s: 1.4 }, 'back-center': { x: 200, y: yb + 2, s: 1.42 }, 'back-right': { x: 316, y: yb, s: 1.4 },
          ...seats, ...(o.grill && o.style !== 'courtyard' ? { 'at-grill': { x: (o.grotto ? 120 : 52) + 30, y: FB + 40, s: 1.5, face: -1 } } : {}),
        },
        crowd: [{ x: 30, y: yb, s: 1.38 }, { x: 370, y: yb, s: 1.38 }, { x: 150, y: yb + 4, s: 1.42 }, { x: 250, y: yb + 4, s: 1.42 }, { x: 56, y: 262, s: 1.62 }, { x: 352, y: 264, s: 1.64 }, { x: 18, y: 290, s: 1.92 }, { x: 384, y: 292, s: 1.94 }, { x: 160, y: 298, s: 2.0 }],
      };
    },
  },
};

// ---- outdoor helpers ------------------------------------------------------------
// a window in an outdoor facade: lit (and cut out of the night tint) after dark with chance p
function facadeWin(c, x, y, w, h, o = {}) {
  const lit = c.dark ? c.r.chance(o.p ?? 0.5) : c.dim && c.r.chance(0.2);
  let s = rect(x, y, w, h, lit ? P.glow : o.glass || '#3d4656', { sw: 1.2 });
  if (lit) c.hole(rect(x, y, w, h, '#000', { sw: 0 }));
  if (!lit && o.shade !== false && c.r.chance(0.4)) s += rect(x + 1, y + 1, w - 2, h * c.r.range(0.2, 0.5), c.r.pick([P.cream, P.white, P.rose, P.sky]), { sw: 0 });
  if (o.sash !== false) s += line(x, y + h / 2, x + w, y + h / 2, { sw: 1 });
  if (o.trim) s += rect(x - 2, y - 3, w + 4, 3, o.trim, { sw: 0.8 }) + rect(x - 3, y + h, w + 6, 3, o.trim, { sw: 0.8 });
  return s;
}
// a wooden water tank on its steel legs, base at y
function waterTower(x, y, s = 1, col = mix(P.wood, P.gray, 0.3)) {
  return scaled(x, y, s, () => {
    let t = rep(4, i => line(-14 + i * 9.3, 0, -12 + i * 8, -24, { sw: 1.4 })) + line(-14, -8, 14, -8, { sw: 0.8 }) + line(-14, -16, 14, -16, { sw: 0.8 });
    t += rect(-16, -26, 32, 3, P.dark, { sw: 1 }) + rect(-14, -56, 28, 30, col, { sw: 1.2 }) + shade(-14, -56, 28, 30, 'vlines', 0.6);
    t += line(-14, -48, 14, -48, { sw: 1.4 }) + line(-14, -36, 14, -36, { sw: 1.4 }) + poly([[-16, -56], [0, -68], [16, -56]], mix(col, P.dark, 0.4), { sw: 1.2 }) + rect(-1.5, -71, 3, 4, P.dark, { sw: 0.8 });
    return t;
  });
}
// a far city skyline from x0..x1 with its base at y; kind midtown | downtown | brooklyn | bronx | queens | harbor
function farSkyline(c, y, kind = 'midtown', x0 = 0, x1 = 400) {
  const r = c.r;
  let s = '';
  const base = mix(c.T.sky[1], P.slate, c.dark ? 0.7 : 0.45);
  const tower = (x, w, h, col, spire) => {
    let t = rect(x, y - h, w, h + 2, col, { sw: 1.1 });
    if (spire === 'needle') t += poly([[x + w * 0.3, y - h], [x + w / 2, y - h - 28], [x + w * 0.7, y - h]], col, { sw: 1 }) + line(x + w / 2, y - h - 28, x + w / 2, y - h - 44, { sw: 1 });
    else if (spire === 'steps') t += rect(x + w * 0.15, y - h - 10, w * 0.7, 10, col, { sw: 1 }) + rect(x + w * 0.3, y - h - 18, w * 0.4, 8, col, { sw: 1 }) + line(x + w / 2, y - h - 18, x + w / 2, y - h - 30, { sw: 1 });
    else if (spire === 'crown') t += path(`M${x} ${y - h}q${w / 2} -22 ${w} 0z`, col, { sw: 1 }) + rep(3, i => line(x + w * (0.3 + i * 0.2), y - h - 3, x + w * (0.3 + i * 0.2), y - h - 12, { sw: 0.6 }));
    for (let wy = y - h + 4; wy < y - 3; wy += 6) for (let wx = x + 2; wx < x + w - 3; wx += 5) {
      if (c.dark && r.chance(0.35)) { t += rect(wx, wy, 2.4, 3, P.glow, { sw: 0 }); c.hole(rect(wx, wy, 2.4, 3, '#000', { sw: 0 })); }
      else if (r.chance(0.5)) t += rect(wx, wy, 2.4, 3, mix(col, INK, 0.25), { sw: 0 });
    }
    return t;
  };
  if (kind === 'harbor' || kind === 'bridge') {
    s += rect(x0, y - 4, x1 - x0, 8, mix(P.sea, P.slate, c.dark ? 0.6 : 0.25), { sw: 0 });
  }
  const tall = { midtown: [40, 110], downtown: [50, 120], brooklyn: [12, 40], bronx: [20, 60], queens: [14, 50], harbor: [30, 90], bridge: [20, 70] }[kind] || [30, 90];
  for (let x = x0 - 6; x < x1;) {
    const w = r.range(14, 30), h = r.range(tall[0], tall[1]) * (Math.abs(x - (x0 + x1) / 2) < 90 ? 1 : 0.7);
    const col = mix(base, r.pick([P.sand, P.slate, P.steel, P.brick]), 0.22);
    const spire = kind === 'midtown' && r.chance(0.18) ? r.pick(['needle', 'steps', 'crown']) : kind === 'downtown' && r.chance(0.1) ? 'needle' : null;
    s += tower(x, w, h, col, spire);
    if ((kind === 'brooklyn' || kind === 'queens') && r.chance(0.3)) s += waterTower(x + w / 2, y - h, 0.4, mix(base, P.wood, 0.3));
    x += w + r.range(-2, 4);
  }
  if (kind === 'bridge') {
    const t1 = x0 + (x1 - x0) * 0.25, t2 = x0 + (x1 - x0) * 0.75, dk = y - 16, tt = y - 70, col = mix(base, P.sand, 0.3);
    s += rect(x0, dk, x1 - x0, 4, col, { sw: 1 }) + path(`M${x0} ${dk - 20}Q${(x0 + t1) / 2} ${dk} ${t1} ${tt}Q${(t1 + t2) / 2} ${dk - 4} ${t2} ${tt}Q${(t2 + x1) / 2} ${dk} ${x1} ${dk - 20}`, 'none', { sw: 1.1 });
    for (const tx of [t1, t2]) s += rect(tx - 5, tt, 10, y - tt, col, { sw: 1.1 }) + path(`M${tx - 2.5} ${dk - 2}v-10q2.5 -4 5 0v10z`, c.T.sky[1], { sw: 0.6 });
    if (c.dark) for (let lx = x0 + 4; lx < x1; lx += 9) s += circle(lx, dk + 1, 1, P.glow, { sw: 0 });
  }
  return s;
}
const OUT_CROWD = [{ x: 40, y: 236, s: 1.36 }, { x: 362, y: 236, s: 1.36 }, { x: 140, y: 240, s: 1.4 }, { x: 262, y: 240, s: 1.4 }, { x: 70, y: 256, s: 1.55 }, { x: 336, y: 258, s: 1.58 }, { x: 22, y: 284, s: 1.88 }, { x: 382, y: 286, s: 1.9 }, { x: 160, y: 296, s: 2.0 }];
// string lights between two points, sagging; bulbs lit after dark
function stringLights(c, x0, y0, x1, y1, sag = 16, n = 12) {
  let s = path(`M${x0} ${y0}Q${(x0 + x1) / 2} ${(y0 + y1) / 2 + sag * 2} ${x1} ${y1}`, 'none', { sw: 0.9 }), lit = '';
  for (let i = 1; i < n; i++) {
    const t = i / n, x = (1 - t) * (1 - t) * x0 + 2 * t * (1 - t) * (x0 + x1) / 2 + t * t * x1, y = (1 - t) * (1 - t) * y0 + 2 * t * (1 - t) * ((y0 + y1) / 2 + sag * 2) + t * t * y1;
    const b = circle(x, y + 3, 2.2, c.dark || c.dim ? P.glow : P.white, { sw: 0.7 });
    s += b; lit += b;
  }
  if (c.dark || c.dim) { c.lit(lit); c.glow(path(`M${x0} ${y0 + 3}Q${(x0 + x1) / 2} ${(y0 + y1) / 2 + sag * 2 + 3} ${x1} ${y1 + 3}`, 'none', { sw: 10, stroke: P.glow, op: 0.25 })); }
  return s;
}

// a bedside lamp, lit after dark
function lampOn(c, x, y, s, col) {
  const shadeP = [[x - 7 * s, y - 30 * s], [x + 7 * s, y - 30 * s], [x + 11 * s, y - 17 * s], [x - 11 * s, y - 17 * s]];
  let o = ellipse(x, y - 1.5 * s, 7 * s, 1.8 * s, P.dark, { sw: 1 }) + capsule([[x, y - 2 * s], [x, y - 18 * s]], 1.6 * s, P.mustard);
  o += path(`M${x - 5 * s} ${y - 2 * s}Q${x - 9 * s} ${y - 10 * s} ${x} ${y - 12 * s}Q${x + 9 * s} ${y - 10 * s} ${x + 5 * s} ${y - 2 * s}Z`, col, { sw: 1.2 });
  o += poly(shadeP, c.dark ? P.glow : P.cream, { sw: 1.2 });
  if (c.dark || c.dim) lamplight(c, x, y - 20 * s, s * 0.9);
  return o;
}

// Every base takes opts.flip (default false): the whole set is drawn mirrored left to right,
// slots and crowd spots with it, lettering kept readable, night light (lit, glow, holes) mirrored too.
const FLIP = 'translate(400 0) scale(-1 1)';
function withFlip(draw) {
  return function (c) {
    if (!(c.opts && c.opts.flip)) return draw.call(this, c);
    const fc = Object.assign({}, c, { hole: s => c.hole(g(s, { tf: FLIP })), lit: s => c.lit(g(s, { tf: FLIP })), glow: s => c.glow(g(s, { tf: FLIP })) });
    let res;
    UNFLIP = true;
    try { res = draw.call(this, fc); } finally { UNFLIP = false; }
    if (fc.noTint) c.noTint = true;
    const slots = {};
    for (const [k, v] of Object.entries(res.slots || {})) slots[k] = { ...v, x: 400 - v.x, ...(v.face === 1 || v.face === -1 ? { face: -v.face } : {}) };
    return { back: g(res.back || '', { tf: FLIP }), front: res.front ? g(res.front, { tf: FLIP }) : '', slots, crowd: (res.crowd || []).map(p => ({ ...p, x: 400 - p.x })) };
  };
}
for (const b of Object.values(bases)) b.draw = withFlip(b.draw);

export const locations = [
  // galley kitchens
  { id: 'washington-heights-galley', name: 'Galley kitchen off the airshaft, W. 181st St', hood: 'Washington Heights', borough: 'Manhattan', base: 'galley-kitchen',
    opts: { cabinets: 'white', wall: 'butter', tile: 'blue', floor: 'checker', view: 'airshaft', counter: ['cafetera', 'dish-rack'], counter2: ['blender'], veladora: P.blue, radio: true, calendar: 'EL MANANTIAL', curtain: P.rose }, tags: ['home', 'kitchen'] },
  { id: 'chinatown-tenement-kitchen', name: 'Tenement kitchen, Eldridge St walk-up', hood: 'Chinatown', borough: 'Manhattan', base: 'galley-kitchen',
    opts: { cabinets: 'mint', wall: 'sea', tile: 'white', floor: 'lino', fridgeSide: 'right', view: 'street', counter: ['rice-cooker', 'kettle'], counter2: ['microwave'], stove: 'almond', fridge: 'almond', calendar: 'GOLDEN WOK', light: 'dome', plants: true }, tags: ['home', 'kitchen'] },
  { id: 'astoria-galley-kitchen', name: 'Renovated galley, 31st Ave near the el', hood: 'Astoria', borough: 'Queens', base: 'galley-kitchen',
    opts: { cabinets: 'gray', wall: 'white', tile: 'white', floor: 'oak', view: 'el', counter: ['coffee-maker', 'knife-block'], counter2: ['toaster'], stove: 'steel', fridge: 'steel', calendar: false, bags: false, broom: false, cooking: false, light: 'dome' }, tags: ['home', 'kitchen'] },
  { id: 'sunset-park-kitchen', name: 'Kitchen over Fifth Avenue, 44th St', hood: 'Sunset Park', borough: 'Brooklyn', base: 'galley-kitchen',
    opts: { cabinets: 'yellow', wall: 'peach', tile: 'terracotta', floor: 'checker', fridgeSide: 'right', view: 'street', counter: ['pressure-cooker'], counter2: ['blender', 'teapot'], veladora: P.green, flag: [P.green, P.white, P.red], calendar: 'STAR BAKERY', ac: true, curtain: P.white }, tags: ['home', 'kitchen'] },
  { id: 'mott-haven-nycha-kitchen', name: 'Kitchen in the Mill Brook Houses', hood: 'Mott Haven', borough: 'Bronx', base: 'galley-kitchen',
    opts: { cabinets: 'wood', wall: 'gray', tile: 'butter', floor: 'lino', view: 'projects', window: true, counter: ['dish-rack', 'rice-cooker'], counter2: ['microwave'], radio: true, calendar: 'LA ISLA', curtain: P.sky }, tags: ['home', 'kitchen', 'public housing'] },
  // eat-in kitchens
  { id: 'bensonhurst-eat-in-kitchen', name: 'Eat-in kitchen, 18th Ave two-family', hood: 'Bensonhurst', borough: 'Brooklyn', base: 'eat-in-kitchen',
    opts: { cabinets: 'wood', wall: 'butter', tile: 'butter', floor: 'checker', view: 'yard', cloth: 'plastic', clothCol: P.rose, table: ['plate', 'grapes', 'mug'], chairs: P.woodDark, art: 'saint', calendar: 'STAR BAKERY', curtain: P.white }, tags: ['home', 'kitchen', 'table'] },
  { id: 'flushing-eat-in-kitchen', name: 'Family table, Kissena Blvd co-op', hood: 'Flushing', borough: 'Queens', base: 'eat-in-kitchen',
    opts: { flip: true, cabinets: 'white', wall: 'white', tile: 'white', floor: 'tile', view: 'street', cloth: 'none', table: ['rice-cooker', 'teapot', 'plate'], counter: ['kettle'], chairs: P.dark, lamp: 'tube', art: 'print', calendar: 'NEW CHINA', curtain: null, plants: true }, tags: ['home', 'kitchen', 'table'] },
  { id: 'harlem-eat-in-kitchen', name: 'Sunday table, Strivers\' Row brownstone', hood: 'Harlem', borough: 'Manhattan', base: 'eat-in-kitchen',
    opts: { cabinets: 'dark', wall: 'sage', tile: 'mint', floor: 'oak', view: 'trees', cloth: 'lace', table: ['plate', 'teapot', 'plate'], chairs: P.woodDark, lampCol: P.green, art: 'photo', calendar: false, curtain: P.cream }, tags: ['home', 'kitchen', 'table'] },
  { id: 'parkchester-eat-in-kitchen', name: 'Kitchen table, Parkchester apartment', hood: 'Parkchester', borough: 'Bronx', base: 'eat-in-kitchen',
    opts: { flip: true, cabinets: 'blue', wall: 'sky', tile: 'blue', floor: 'lino', view: 'projects', cloth: 'check', clothCol: P.blue, table: ['dominoes', 'mug', 'newspaper'], chairs: P.red, art: 'photo', calendar: 'LA ISLA', flag: ['h', P.red, P.white, P.red, P.white, P.red], ac: true }, tags: ['home', 'kitchen', 'table'] },
  { id: 'tottenville-eat-in-kitchen', name: 'Eat-in kitchen, Hylan Blvd split-level', hood: 'Tottenville', borough: 'Staten Island', base: 'eat-in-kitchen',
    opts: { cabinets: 'white', wall: 'cream', tile: 'white', floor: 'oak', view: 'water', cloth: 'none', table: ['coffee-maker', 'mail', 'mug'], counter: ['toaster'], stove: 'steel', fridge: 'steel', chairs: P.white, lampCol: P.dark, art: 'print', calendar: 'ACE TRAVEL', radiator: false, plants: true, curtain: null }, tags: ['home', 'kitchen', 'table'] },
  // living rooms
  { id: 'co-op-city-living-room', name: 'Living room, Building 14, Co-op City', hood: 'Co-op City', borough: 'Bronx', base: 'living-room',
    opts: { wall: 'butter', floor: 'parquet', couch: P.mustard, cover: 'plastic', tv: 'flat', screen: 'novela', art: 'photos', view: 'projects', blinds: true, armchair: true, armCol: P.rust, rug: P.rose }, tags: ['home', 'living room'] },
  { id: 'bed-stuy-parlor', name: 'Parlor floor, Hancock St brownstone', hood: 'Bedford-Stuyvesant', borough: 'Brooklyn', base: 'living-room',
    opts: { wall: 'sage', floor: 'dark', couch: P.plum, cover: 'throw', coverCol: P.mustard, tv: 'none', art: 'mirror', view: 'trees', curtain: P.cream, plants: true, rug: P.rust, shelf: true }, tags: ['home', 'living room'] },
  { id: 'jackson-heights-living-room', name: 'Front room, 37th Ave garden co-op', hood: 'Jackson Heights', borough: 'Queens', base: 'living-room',
    opts: { wall: 'peach', floor: 'oak', couch: P.teal, cover: 'doilies', tv: 'flat', screen: 'ballgame', art: 'tapestry', view: 'el', curtain: P.white, flag: ['h', P.mustard, P.mustard, P.blue, P.red], veladora: P.mustard, rug: P.sage }, tags: ['home', 'living room'] },
  { id: 'lower-east-side-living-room', name: 'Railroad-flat front room, Ludlow St', hood: 'Lower East Side', borough: 'Manhattan', base: 'living-room',
    opts: { flip: true, wall: 'white', floor: 'wood', couch: P.navy, tv: 'crt', screen: 'game', art: 'print', view: 'street', ac: true, lamp: true, rug: P.sky, crown: false, radiator: true }, tags: ['home', 'living room'] },
  { id: 'st-george-living-room', name: 'Living room with a harbor view, St. Marks Pl', hood: 'St. George', borough: 'Staten Island', base: 'living-room',
    opts: { wall: 'sky', floor: 'carpet', couch: P.gray, tv: 'flat', screen: 'news', art: 'diploma', view: 'water', blinds: P.white, armchair: true, armCol: P.navy, rug: P.sand, radiator: false }, tags: ['home', 'living room'] },
  // bedrooms
  { id: 'flatbush-teen-bedroom', name: 'Teen bedroom, Rogers Ave walk-up', hood: 'Flatbush', borough: 'Brooklyn', base: 'apartment-bedroom',
    opts: { wall: 'lilac', floor: 'wood', quilt: P.navy, quiltPat: 'stripe', headboard: 'metal', posters: true, posterCols: [P.red, P.teal, P.yellow], side: 'desk', view: 'street', curtain: null, blinds: true, stuffed: true, rug: P.sky }, tags: ['home', 'bedroom'] },
  { id: 'elmhurst-shared-bedroom', name: 'Bedroom with a crib, Whitney Ave', hood: 'Elmhurst', borough: 'Queens', base: 'apartment-bedroom',
    opts: { wall: 'sky', floor: 'lino', quilt: P.rose, quiltPat: 'tiger', headboard: 'none', side: 'crib', view: 'el', curtain: P.rose, laundry: true, art: 'photo', fan: true, rug: P.sand }, tags: ['home', 'bedroom'] },
  { id: 'inwood-bedroom', name: 'Corner bedroom over Isham Park, Seaman Ave', hood: 'Inwood', borough: 'Manhattan', base: 'apartment-bedroom',
    opts: { wall: 'sage', floor: 'oak', quilt: P.teal, quiltPat: 'patch', headboard: 'wood', side: 'dresser', view: 'trees', curtain: P.cream, art: 'cross', plants: true, rug: P.rose }, tags: ['home', 'bedroom'] },
  { id: 'kingsbridge-bedroom', name: 'Back bedroom, Kingsbridge Rd prewar', hood: 'Kingsbridge', borough: 'Bronx', base: 'apartment-bedroom',
    opts: { flip: true, wall: 'butter', floor: 'parquet', quilt: P.olive, headboard: 'tufted', side: 'dresser', view: 'airshaft', curtain: P.sage, art: 'calligraphy', prayerRug: true, ac: true, rug: P.rust, crack: false }, tags: ['home', 'bedroom'] },
  { id: 'port-richmond-bedroom', name: 'Upstairs bedroom, Port Richmond Ave frame house', hood: 'Port Richmond', borough: 'Staten Island', base: 'apartment-bedroom',
    opts: { flip: true, wall: 'rose', floor: 'carpet', quilt: P.plum, quiltPat: 'patch', headboard: 'wood', side: 'dresser', view: 'yard', curtain: P.white, art: 'photo', fan: true, rug: P.cream, crack: false }, tags: ['home', 'bedroom'] },
  // bathrooms
  { id: 'ridgewood-pink-bathroom', name: 'Pink-tile bathroom, Seneca Ave rowhouse', hood: 'Ridgewood', borough: 'Queens', base: 'apartment-bathroom',
    opts: { tile: 'pink', trim: P.dark, wall: 'rose', floor: 'hex', curtain: P.white, curtainPat: 'fish', mat: P.rose, towels: [P.plum, P.rose], duck: true }, tags: ['home', 'bathroom'] },
  { id: 'upper-west-side-bathroom', name: 'Prewar bathroom, West End Ave', hood: 'Upper West Side', borough: 'Manhattan', base: 'apartment-bathroom',
    opts: { tile: 'white', trim: P.dark, wall: 'gray', floor: 'hex', curtain: P.navy, mat: P.white, towels: [P.white, P.navy], radiator: true, plant: true }, tags: ['home', 'bathroom'] },
  { id: 'fordham-nycha-bathroom', name: 'Bathroom in the Fordham Hill Houses', hood: 'Fordham', borough: 'Bronx', base: 'apartment-bathroom',
    opts: { flip: true, tile: 'blue', trim: P.navy, wall: 'white', floor: 'tile', curtain: P.yellow, curtainPat: 'map', window: false, mat: P.green, towels: [P.yellow, P.sky], hamper: true }, tags: ['home', 'bathroom', 'public housing'] },
  { id: 'bay-ridge-bathroom', name: 'Mint bathroom, 72nd St two-family', hood: 'Bay Ridge', borough: 'Brooklyn', base: 'apartment-bathroom',
    opts: { tile: 'mint', trim: P.teal, wall: 'sea', floor: 'checker', curtain: P.sage, mat: P.sand, towels: [P.teal, P.cream], tubCol: mix(P.sage, P.white, 0.5), plant: true, caddy: true }, tags: ['home', 'bathroom'] },
  { id: 'kew-gardens-bathroom', name: 'Yellow-tile bathroom, Austin St co-op', hood: 'Kew Gardens', borough: 'Queens', base: 'apartment-bathroom',
    opts: { flip: true, tile: 'yellow', trim: P.dark, wall: 'butter', floor: 'tile', curtain: P.rose, mat: P.sky, towels: [P.sky, P.white], duck: false, hamper: false, radiator: true }, tags: ['home', 'bathroom'] },
  // lobbies
  { id: 'grand-concourse-lobby', name: 'Art deco lobby, Grand Concourse at 167th St', hood: 'Concourse', borough: 'Bronx', base: 'building-lobby',
    opts: { style: 'prewar', sign: 'THE CLAREMONT', elevators: 1, bench: true, lowCol: mix(P.teal, P.sand, 0.5), floor: 'terrazzo' }, tags: ['home', 'lobby'] },
  { id: 'red-hook-houses-lobby', name: 'Lobby, Red Hook Houses West', hood: 'Red Hook', borough: 'Brooklyn', base: 'building-lobby',
    opts: { flip: true, style: 'nycha', number: '62 MILL ST', elevators: 2, notices: true, lowCol: mix(P.sage, P.white, 0.2) }, tags: ['home', 'lobby', 'public housing'] },
  { id: 'co-op-city-lobby', name: 'Lobby with a security desk, Co-op City Building 22', hood: 'Co-op City', borough: 'Bronx', base: 'building-lobby',
    opts: { style: 'nycha', number: 'BUILDING 22', elevators: 1, desk: true, deskSign: 'SECURITY', packages: false, notices: false, lowCol: mix(P.mustard, P.white, 0.4), wallCol: mix(P.cream, P.sand, 0.4) }, tags: ['home', 'lobby'] },
  { id: 'long-island-city-tower-lobby', name: 'Doorman lobby, Center Blvd tower', hood: 'Long Island City', borough: 'Queens', base: 'building-lobby',
    opts: { style: 'modern', sign: 'ONE RIVERVIEW', elevators: 2, desk: true, deskSign: 'CONCIERGE', plants: true, packages: true }, tags: ['home', 'lobby', 'doorman'] },
  { id: 'stuyvesant-town-elevator-lobby', name: 'Elevator lobby, 18 Stuyvesant Oval', hood: 'Stuyvesant Town', borough: 'Manhattan', base: 'building-lobby',
    opts: { style: 'nycha', number: '18 STUYVESANT OVAL', elevators: 2, notices: false, wallCol: mix(P.cream, P.white, 0.2), lowCol: mix(P.wood, P.sand, 0.5), floor: 'tile', plants: true }, tags: ['home', 'lobby', 'elevator'] },
  { id: 'upper-east-side-lobby', name: 'Prewar lobby with a doorman, East End Ave', hood: 'Upper East Side', borough: 'Manhattan', base: 'building-lobby',
    opts: { style: 'prewar', sign: 'THE MARLBOROUGH', elevators: 1, desk: true, deskSign: 'DOORMAN', packages: true, floor: 'checker' }, tags: ['home', 'lobby', 'doorman'] },
  // hallways and stairs
  { id: 'orchard-street-tenement-landing', name: 'Fourth-floor landing, Orchard St tenement', hood: 'Lower East Side', borough: 'Manhattan', base: 'stairwell-landing',
    opts: { style: 'tenement', doors: ['4R', '4F'], mezuzah: true, menus: true, floorNum: '4', window: 'airshaft' }, tags: ['home', 'hallway', 'stairs'] },
  { id: 'van-dyke-houses-stairwell', name: 'Seventh-floor landing, Van Dyke Houses', hood: 'Brownsville', borough: 'Brooklyn', base: 'stairwell-landing',
    opts: { style: 'nycha', doors: ['7C', '7D'], elevator: true, floorNum: '7', stroller: true, doorCol: P.blue, mat: P.slate }, tags: ['home', 'hallway', 'stairs', 'public housing'] },
  { id: 'park-slope-brownstone-stairs', name: 'Top-floor hall, Garfield Pl brownstone', hood: 'Park Slope', borough: 'Brooklyn', base: 'stairwell-landing',
    opts: { flip: true, style: 'brownstone', doors: ['3', '3R'], wreath: true, bike: true, menus: false, floorNum: '3', mat: P.green }, tags: ['home', 'hallway', 'stairs'] },
  { id: 'sunnyside-gardens-hallway', name: 'Second-floor hallway, Skillman Ave co-op', hood: 'Sunnyside', borough: 'Queens', base: 'stairwell-landing',
    opts: { style: 'prewar', doors: ['2E', '2F'], shoes: true, floorNum: '2', doorCol: P.navy, mat: P.sage, window: 'trees' }, tags: ['home', 'hallway', 'stairs'] },
  { id: 'riverdale-elevator-hall', name: 'Elevator hall, Johnson Ave high-rise', hood: 'Riverdale', borough: 'Bronx', base: 'stairwell-landing',
    opts: { flip: true, style: 'prewar', doors: ['12G', '12H'], elevator: true, floorNum: '12', doorCol: P.plum, wallTop: mix(P.cream, P.sage, 0.3), wallLow: mix(P.sage, P.wood, 0.4), mat: P.rose }, tags: ['home', 'hallway', 'elevator'] },
  // rooftops
  { id: 'williamsburg-tar-beach', name: 'Tar beach on a Bedford Ave walk-up', hood: 'Williamsburg', borough: 'Brooklyn', base: 'tar-beach-rooftop',
    opts: { skyline: 'bridge', roof: 'silver', chairs: 2, chairCol: [P.teal, P.mustard], lights: true, cooler: true, towel: true }, tags: ['home', 'rooftop', 'outdoors'] },
  { id: 'bushwick-pigeon-coop-roof', name: 'Pigeon coop on a Knickerbocker Ave roof', hood: 'Bushwick', borough: 'Brooklyn', base: 'tar-beach-rooftop',
    opts: { flip: true, skyline: 'brooklyn', roof: 'tar', chairs: 1, chairCol: [P.white], lights: false, coop: true, cooler: false, waterTower: true, parapet: mix(P.brick, P.sand, 0.3) }, tags: ['home', 'rooftop', 'outdoors', 'pigeons'] },
  { id: 'east-harlem-rooftop-garden', name: 'Rooftop garden, E. 116th St', hood: 'East Harlem', borough: 'Manhattan', base: 'tar-beach-rooftop',
    opts: { skyline: 'midtown', roof: 'pavers', chairs: 2, chairCol: [P.red, P.white], garden: true, lights: true, flag: [P.red, P.white, P.blue], grill: true, cooler: false }, tags: ['home', 'rooftop', 'outdoors', 'garden'] },
  { id: 'astoria-rooftop', name: 'Roof over Ditmars Blvd, looking at the Triborough', hood: 'Astoria', borough: 'Queens', base: 'tar-beach-rooftop',
    opts: { skyline: 'harbor', roof: 'silver', chairs: 2, chairCol: [P.blue, P.white], dish: true, grill: true, waterTower: false, flag: [P.blue, P.white, P.blue] }, tags: ['home', 'rooftop', 'outdoors'] },
  { id: 'highbridge-rooftop', name: 'Roof of a Nelson Ave walk-up', hood: 'Highbridge', borough: 'Bronx', base: 'tar-beach-rooftop',
    opts: { flip: true, skyline: 'bronx', roof: 'tar', chairs: 1, chairCol: [P.green], lights: true, dish: true, cooler: true, mural: 'HIGHBRIDGE', bulkheadCol: mix(P.slate, P.sand, 0.4) }, tags: ['home', 'rooftop', 'outdoors'] },
  // fire escapes
  { id: 'east-village-fire-escape', name: 'Fire escape over E. 7th St', hood: 'East Village', borough: 'Manhattan', base: 'fire-escape',
    opts: { brick: P.brick, trim: P.white, iron: P.dark, curtain: P.rose, plants: true, chair: true, lights: true, cat: true }, tags: ['home', 'fire escape', 'outdoors'] },
  { id: 'hamilton-heights-fire-escape', name: 'Fire escape on Convent Ave', hood: 'Hamilton Heights', borough: 'Manhattan', base: 'fire-escape',
    opts: { flip: true, brick: mix(P.sand, P.brick, 0.3), trim: P.green, iron: mix(P.green, P.dark, 0.6), curtain: P.yellow, plants: true, chair: false, laundry: true, flag: [P.navy, P.white, P.red] }, tags: ['home', 'fire escape', 'outdoors'] },
  { id: 'crown-heights-fire-escape', name: 'Fire escape off Eastern Pkwy', hood: 'Crown Heights', borough: 'Brooklyn', base: 'fire-escape',
    opts: { brick: mix(P.brick, P.rust, 0.5), trim: P.cream, iron: P.dark, curtain: P.sky, plants: true, chair: P.red, flag: [P.yellow, P.green, P.dark], ac: false }, tags: ['home', 'fire escape', 'outdoors'] },
  { id: 'woodside-fire-escape', name: 'Fire escape over Roosevelt Ave', hood: 'Woodside', borough: 'Queens', base: 'fire-escape',
    opts: { brick: mix(P.sand, P.gray, 0.3), trim: P.white, iron: P.slate, curtain: P.white, plants: false, chair: true, laundry: true, ladder: false, interior: mix(P.sky, P.white, 0.3) }, tags: ['home', 'fire escape', 'outdoors'] },
  // stoops and house fronts
  { id: 'bed-stuy-brownstone-stoop', name: 'Brownstone stoop, Macon St', hood: 'Bedford-Stuyvesant', borough: 'Brooklyn', base: 'stoop-exterior',
    opts: { style: 'brownstone', number: '247', cans: true, tree: true, planters: true, wreath: false }, tags: ['home', 'stoop', 'outdoors', 'street'] },
  { id: 'harlem-limestone-stoop', name: 'Limestone stoop, W. 139th St', hood: 'Harlem', borough: 'Manhattan', base: 'stoop-exterior',
    opts: { style: 'limestone', number: '216', tree: true, cans: true, door: P.green, lights: true }, tags: ['home', 'stoop', 'outdoors', 'street'] },
  { id: 'astoria-rowhouse-stoop', name: 'Attached two-family, 23rd Rd', hood: 'Astoria', borough: 'Queens', base: 'stoop-exterior',
    opts: { style: 'queens-brick', number: '28-14', awning: [P.green, P.white], virgin: true, planters: true, tree: false, cans: false, flag: [P.blue, P.white, P.blue] }, tags: ['home', 'stoop', 'outdoors', 'street'] },
  { id: 'ridgewood-rowhouse-stoop', name: 'Brick rowhouse, Linden St', hood: 'Ridgewood', borough: 'Queens', base: 'stoop-exterior',
    opts: { flip: true, style: 'queens-brick', number: '1874', facade: mix(P.sand, P.brick, 0.35), awning: [P.red, P.white], tree: true, cans: false, sign: 'NO MENUS', bike: true }, tags: ['home', 'stoop', 'outdoors', 'street'] },
  { id: 'west-brighton-porch', name: 'Front porch, Henderson Ave frame house', hood: 'West Brighton', borough: 'Staten Island', base: 'stoop-exterior',
    opts: { style: 'si-porch', number: '411', siding: mix(P.sage, P.white, 0.35), door: P.navy, tree: true, cans: false, flag: [P.red, P.white, P.blue], wreath: true }, tags: ['home', 'porch', 'outdoors'] },
  { id: 'mott-haven-walkup-steps', name: 'Walk-up steps, Alexander Ave', hood: 'Mott Haven', borough: 'Bronx', base: 'stoop-exterior',
    opts: { style: 'bronx-walkup', number: '322', tree: false, cans: true, flag: [P.blue, P.white, P.red], sign: 'NO LOITERING' }, tags: ['home', 'stoop', 'outdoors', 'street'] },
  // yards and courtyards
  { id: 'carroll-gardens-backyard', name: 'Backyard with a fig tree, Union St', hood: 'Carroll Gardens', borough: 'Brooklyn', base: 'backyard-courtyard',
    opts: { style: 'yard', fence: 'wood', ground: 'pavers', fig: true, grill: true, laundry: true, chairs: 2, grotto: true, tomatoes: true, flag: ['v', P.green, P.white, P.red] }, tags: ['home', 'yard', 'outdoors'] },
  { id: 'corona-backyard', name: 'Backyard behind a 104th St two-family', hood: 'Corona', borough: 'Queens', base: 'backyard-courtyard',
    opts: { flip: true, style: 'yard', fence: 'chainlink', ground: 'concrete', fig: false, grill: true, laundry: true, chairs: 3, chairCol: P.white, umbrella: P.red, table: true, pool: true, tomatoes: false, lights: true }, tags: ['home', 'yard', 'outdoors'] },
  { id: 'great-kills-backyard', name: 'Backyard with a wrapped fig, Nelson Ave', hood: 'Great Kills', borough: 'Staten Island', base: 'backyard-courtyard',
    opts: { style: 'yard', fence: 'wood', ground: 'grass', fig: true, figWrapped: true, grill: true, laundry: false, chairs: 2, chairCol: mix(P.green, P.white, 0.3), tomatoes: true }, tags: ['home', 'yard', 'outdoors'] },
  { id: 'morris-park-backyard', name: 'Back patio, Hone Ave', hood: 'Morris Park', borough: 'Bronx', base: 'backyard-courtyard',
    opts: { flip: true, style: 'yard', fence: 'brick', ground: 'pavers', fig: true, grill: false, laundry: true, chairs: 2, grotto: true, tomatoes: true, lights: true, flag: ['v', P.green, P.white, P.red] }, tags: ['home', 'yard', 'outdoors'] },
  { id: 'jackson-heights-courtyard', name: 'Garden-apartment courtyard, 34th Ave', hood: 'Jackson Heights', borough: 'Queens', base: 'backyard-courtyard',
    opts: { flip: true, style: 'courtyard', ground: 'pavers', wall: mix(P.brick, P.sand, 0.3), wall2: mix(P.brick, P.sand, 0.45), laundry: false, benchCol: P.green }, tags: ['home', 'courtyard', 'outdoors'] },
  { id: 'chinatown-tenement-courtyard', name: 'Tenement airshaft courtyard, Henry St', hood: 'Chinatown', borough: 'Manhattan', base: 'backyard-courtyard',
    opts: { style: 'courtyard', ground: 'concrete', wall: P.brick, wall2: mix(P.brick, P.rust, 0.4), laundry: true, hopscotch: true, benchCol: P.slate }, tags: ['home', 'courtyard', 'outdoors'] },
  // more Staten Island
  { id: 'stapleton-houses-lobby', name: 'Lobby, Stapleton Houses', hood: 'Stapleton', borough: 'Staten Island', base: 'building-lobby',
    opts: { style: 'nycha', number: '230 TOMPKINS AVE', elevators: 1, notices: true, lowCol: mix(P.mustard, P.white, 0.35), wallCol: mix(P.cream, P.sky, 0.2), bench: true }, tags: ['home', 'lobby', 'public housing'] },
  { id: 'stapleton-houses-stairwell', name: 'Fifth-floor landing, Stapleton Houses', hood: 'Stapleton', borough: 'Staten Island', base: 'stairwell-landing',
    opts: { style: 'nycha', doors: ['5B', '5C'], floorNum: '5', doorCol: P.green, wallLow: mix(P.mustard, P.olive, 0.3), shoes: true, menus: true, mat: P.navy }, tags: ['home', 'hallway', 'stairs', 'public housing'] },
];
