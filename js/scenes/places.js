// places.js — public places: park, playground, school, library, worship.
// See dev/SCENES.md. Conventions follow subway.js and transit.js.
import { P, INK, rect, circle, ellipse, path, poly, line, text, g, capsule, shade, mix, sky, precip, pool, scaled } from '../ink.js';
import { person, baby, animal } from '../figure.js';
import { prop, PROPS } from '../props.js';

// ---- shared bits -----------------------------------------------------------
const K = '#000', WARM = '#f3e3a4', LEAF = mix(P.green, P.sage, 0.3), PARKGREEN = '#2f5a3e';
const kindOf = (c, list) => (list.includes(c.o.kind) ? c.o.kind : c.r.pick(list));
const crowdOf = c => c.o.crowd ?? c.r.int(0, 2);
const after = c => c.dark || c.dim;
const fit = (str, w, max = 14) => +Math.max(4.5, Math.min(max, w / (String(str).length * 0.56))).toFixed(1);
const sil = L => ({ ...L, skin: K, hairC: K, top: K, bot: K, cloth: K, shoe: K, vest: false, apron: false, backpack: false, headphones: false, glasses: false, beard: false });
const bagOf = c => (c.wx === 'rain' && c.r.chance(0.6) ? 'umbrella' : c.r.pick([null, null, null, 'phone', 'coffee', 'tote']));
const heroCarry = c => c.o.prop || (c.wx === 'rain' ? 'umbrella' : null);
const EATS = ['coffee', 'sandwich', 'pizza', 'bottle', 'thermos', 'mug', 'takeout'];
const kidsOf = c => c.comp.filter(k => k.look && k.kind !== 'baby');
const infantOf = c => c.comp.find(k => k.kind === 'baby');
const petsOf = c => c.comp.filter(k => !k.look);
const PARKS = ['LINDEN PARK', 'MCCARTHY PLAYGROUND', 'RIVERSIDE OVAL', 'HAMILTON PARK', 'JUNIPER PARK', 'ST. MARY\'S PARK', 'COLUMBUS FIELD', 'WILLOW PLAYGROUND', 'BAYVIEW PARK', 'HIGHBRIDGE GREEN'];

// The hero with every companion from o.with. Side-on (face 1 | -1) or front/back (0 | 2).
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

// weather lying on the ground between ya..yb
function ground(c, ya, yb, xa = 0, xb = 400) {
  const r = c.r;
  let s = '';
  if (c.wx === 'rain') for (let i = 0; i < 4; i++) s += ellipse(r.range(xa + 20, xb - 20), r.range(ya, yb), r.range(12, 26), r.range(2, 4), '#8fa3ad', { sw: 0.8, op: 0.75 });
  if (c.wx === 'snow') for (let i = 0; i < 5; i++) s += ellipse(r.range(xa + 10, xb - 10), r.range(ya, yb), r.range(14, 34), r.range(2.5, 5), P.white, { sw: 0, op: 0.9 });
  return s;
}

// A park tree: trunk and round canopy (bare in snow). h = trunk-to-crown height.
function tree(c, x, y, s = 1, o = {}) {
  const r = c.r, bare = c.wx === 'snow' || o.bare, h = (o.h || 150) * s, bark = mix(P.woodDark, P.gray, 0.3);
  let t = capsule([[x, y], [x + 2 * s, y - h * 0.55], [x - 3 * s, y - h]], 6 * s, bark);
  t += capsule([[x + 1 * s, y - h * 0.6], [x + 22 * s, y - h * 0.95]], 3.4 * s, bark) + capsule([[x, y - h * 0.72], [x - 24 * s, y - h * 1.02]], 3 * s, bark);
  if (bare) {
    for (const [dx, dy] of [[22, -0.95], [-24, -1.02], [-3, -1]]) t += line(x + dx * s, y + dy * h, x + (dx + r.range(-14, 14)) * s, y + dy * h - 26 * s, { sw: 1.3 }) + line(x + dx * s, y + dy * h, x + (dx + r.range(-22, 22)) * s, y + dy * h - 16 * s, { sw: 1.1 });
    if (c.wx === 'snow') t += ellipse(x, y - 1, 18 * s, 3.5, P.white, { sw: 1 });
  } else {
    const leaf = o.leaf || mix(P.green, c.wx === 'heat' ? P.olive : P.sage, 0.35);
    for (const [dx, dy, rr] of [[-26, -1.05, 24], [24, -1.0, 22], [0, -1.2, 28], [-8, -0.95, 20], [12, -1.22, 20]]) t += circle(x + dx * s, y + dy * h, rr * s, leaf, { sw: 1.4 });
    t += shade(x - 40 * s, y - h * 1.3, 80 * s, h * 0.5, 'dots', 0.25);
  }
  return t;
}
// A far band of park trees standing on the horizon at y
function treeline(c, y, col) {
  const r = c.r, bare = c.wx === 'snow';
  let s = '';
  col = col || mix(P.green, P.dark, bare ? 0.6 : 0.25);
  if (bare) { for (let x = -10; x < 410; x += r.range(10, 18)) s += line(x, y, x + r.range(-4, 4), y - r.range(18, 34), { sw: 1, op: 0.7 }); return s; }
  let d = `M-10 ${y}`;
  for (let x = -10; x < 410;) { const w = r.range(18, 34); d += `q${w / 2} ${-r.range(14, 30)} ${w} 0`; x += w; }
  return path(d + `L410 ${y + 4}L-10 ${y + 4}Z`, col, { sw: 1.3 }) + shade(0, y - 30, 400, 30, 'dots', 0.2);
}
// A park lamppost: dark green post, fluted base, glass lantern on top. Lit at dusk and after.
function lamp(c, x, y, h = 170) {
  const on = after(c), post = mix(PARKGREEN, P.dark, 0.3);
  let s = rect(x - 6, y - 22, 12, 22, post, { rx: 2 }) + rect(x - 8, y - 4, 16, 4, post, { sw: 1.2 }) + shade(x - 6, y - 22, 12, 18, 'vlines', 0.7);
  s += capsule([[x, y - 22], [x, y - h + 10]], 3.4, post) + rect(x - 5, y - h + 6, 10, 5, post, { sw: 1.1 });
  const lan = path(`M${x - 7} ${y - h + 6}L${x - 9} ${y - h - 14}Q${x} ${y - h - 24} ${x + 9} ${y - h - 14}L${x + 7} ${y - h + 6}Z`, on ? '#fff3b8' : mix(P.white, P.sky, 0.3), { sw: 1.2 })
    + line(x, y - h + 6, x, y - h - 18, { sw: 0.8, op: 0.6 }) + circle(x, y - h - 22, 2.2, post, { sw: 1 });
  if (on) { c.lit(lan); pool(c, x, y + 2, 70, 14); pool(c, x, y - h - 6, 30, 26, P.glow, 0.3); } else s += lan;
  return s;
}
// The classic park bench seen from the front: concrete ends, green slats. Seat top 32*s above y.
function bench(x, y, w, s = 1.6, col = PARKGREEN) {
  const seat = y - 32 * s, iron = mix(P.dark, INK, 0.3);
  let b = '';
  for (const k of [-1, 1]) {
    const ex = x + k * (w / 2 - 6 * s);
    b += capsule([[ex, y], [ex, seat], [ex - k * 2 * s, seat - 36 * s]], 3.2 * s, iron);
    b += capsule([[ex, seat + 2], [ex + k * 4 * s, seat - 8 * s]], 2.4 * s, iron);
  }
  for (let i = 0; i < 3; i++) b += rect(x - w / 2, seat - 38 * s + i * 9 * s, w, 5.5 * s, col, { rx: 1.5, sw: 1.2 });
  b += rect(x - w / 2 - 2, seat - 2.5 * s, w + 4, 5 * s, mix(col, P.white, 0.15), { rx: 1.5, sw: 1.2 }) + line(x - w / 2, seat + 3 * s, x + w / 2, seat + 3 * s, { sw: 1, op: 0.5 });
  return b;
}
// Bench seen from the side (for figures seated face ±1): seat at y-32s, back on the far side of f.
function sideBench(x, y, w, s = 1.6, f = 1, col = PARKGREEN) {
  const seat = y - 32 * s, iron = mix(P.dark, INK, 0.3), bx = x - f * 14 * s;
  return capsule([[x - w / 2, y], [x - w / 2, seat]], 3 * s, iron) + capsule([[x + w / 2, y], [x + w / 2, seat]], 3 * s, iron)
    + capsule([[bx, seat], [bx - f * 4 * s, seat - 34 * s]], 2.6 * s, iron)
    + rect(x - w / 2 - 3, seat - 3 * s, w + 6, 5 * s, col, { rx: 1.5, sw: 1.2 });
}
// Hexagonal asphalt pavers between y0 and y1 (the old park walks).
function hexes(c, y0, y1, col = '#8b8780') {
  let s = rect(0, y0, 400, y1 - y0, col, { sw: 0 }), d = '';
  const a = 7, hgt = a * 1.732;
  for (let row = 0, y = y0; y < y1 + hgt; row++, y += hgt / 2) {
    const off = row % 2 ? a * 1.5 : 0;
    for (let x = -a * 3 + off; x < 410; x += a * 3) d += `M${(x - a).toFixed(1)} ${y.toFixed(1)}l${a / 2} ${(-hgt / 2).toFixed(1)}h${a}l${a / 2} ${(hgt / 2).toFixed(1)}`;
  }
  s += c.clip(rect(0, y0, 400, y1 - y0, '#fff', { sw: 0 }), path(d, 'none', { sw: 0.6, op: 0.35 }));
  return s + line(0, y0, 400, y0);
}
// The low iron hoop fence along park lawns.
function hoops(y, x0 = -10, x1 = 410, h = 12) {
  let d = '';
  for (let x = x0; x < x1; x += 14) d += `M${x} ${y}q7 ${-h * 2} 14 0`;
  return path(d, 'none', { sw: 1.4 }) + line(x0, y - h * 0.6, x1, y - h * 0.6, { sw: 1.1 });
}
// The green wire litter basket.
const basket = (x, y, s = 1) => scaled(x, y, s, () => poly([[-9, 0], [9, 0], [11, -26], [-11, -26]], mix(P.green, P.dark, 0.25)) + shade(-11, -26, 22, 26, 'cross', 0.8)
  + rect(-12, -29, 24, 4, mix(P.green, P.dark, 0.35), { rx: 2 }) + circle(-3, -30, 3, P.white, { sw: 0.9 }) + rect(1, -33, 6, 5, P.sand, { sw: 0.9 }));
// a green park sign on two posts with the park's name and a white leaf
function parkSign(x, y, name, w = 70) {
  const h = 18;
  return capsule([[x - w / 2 + 6, y], [x - w / 2 + 6, y - 34]], 2, P.dark) + capsule([[x + w / 2 - 6, y], [x + w / 2 - 6, y - 34]], 2, P.dark)
    + rect(x - w / 2, y - 34 - h, w, h, PARKGREEN, { rx: 2 }) + path(`M${x - w / 2 + 6} ${y - 34 - h / 2}q4 -6 8 0q-4 6 -8 0Z`, P.white, { sw: 0.8 })
    + text(x + 6, y - 34 - h / 2 + 3, name, { size: fit(name, w - 22, 8), fill: P.white });
}
const pigeons = (c, n, xa, xb, ya, yb, s = 1) => { let t = ''; for (let i = 0; i < n; i++) t += animal('pigeon', c.r.range(xa, xb), c.r.range(ya, yb), s, null, c.r.chance(0.5)); return t; };

// A row of rooftops standing on y, up to h tall. After dark windows light up, except over the
// x ranges in avoid (where figures or trees will stand in front: lit layers draw above them).
function skyline(c, y, h, avoid = [], o = {}) {
  const r = c.r, base = mix(c.T.sky[1], P.slate, c.dark ? 0.75 : 0.45);
  const hid = x => avoid.some(([a, b]) => x > a && x < b);
  let s = '', bx = -4;
  while (bx < 404) {
    const bw = r.range(o.min || 16, o.max || 38), bh = r.range(h * 0.3, h), by = y - bh;
    const col = mix(base, r.pick([P.brick, P.sand, P.slate, P.steel]), 0.25);
    s += rect(bx, by, bw, bh + 2, col, { sw: 1.2 });
    if (bh > h * 0.75 && r.chance(0.35)) {
      const tx = bx + bw * 0.3;
      s += line(tx, by, tx, by - 5, { sw: 1 }) + line(tx + 8, by, tx + 8, by - 5, { sw: 1 }) + rect(tx - 1, by - 13, 10, 8, mix(col, P.wood, 0.5), { sw: 1 }) + poly([[tx - 2, by - 13], [tx + 4, by - 17], [tx + 10, by - 13]], mix(col, P.dark, 0.4), { sw: 1 });
    }
    const ww = o.win || 3, step = ww * 2;
    for (let wy = by + 4; wy < y - 4; wy += ww * 2.3) for (let wx = bx + 3; wx < bx + bw - ww - 1; wx += step) {
      const on = r.chance(c.dark ? 0.45 : 0.12);
      if (c.dark && on && !hid(wx)) c.lit(rect(wx, wy, ww, ww * 1.3, P.glow, { sw: 0 }));
      else s += rect(wx, wy, ww, ww * 1.3, mix(col, INK, 0.3), { sw: 0 });
    }
    bx += bw;
  }
  return s;
}
const near = (x, w) => [x - w, x + w];

// ---- park ------------------------------------------------------------------
function park(c) {
  const kind = kindOf(c, ['bench', 'path', 'court', 'tables', 'waterfront', 'boardwalk']);
  return { bench: pkBench, path: pkPath, court: pkCourt, tables: pkTables, waterfront: pkWater, boardwalk: pkBoard }[kind](c) + precip(c);
}
// sky, skyline, far trees and lawn down to y0
function parkBack(c, hz = 150, y0 = 200, avoid = []) {
  let s = sky(c, 0, 0, 400, hz + 4, { skyline: false }) + skyline(c, hz + 4, hz * 0.42, avoid) + treeline(c, hz + 4);
  s += rect(0, hz + 4, 400, y0 - hz - 4, c.wx === 'snow' ? mix(P.white, P.sage, 0.2) : c.wx === 'heat' ? mix(LEAF, P.mustard, 0.35) : LEAF, { sw: 0 });
  s += shade(0, hz + 4, 400, y0 - hz - 4, 'dots', 0.18);
  return s;
}

function pkBench(c) {
  const { r, o } = c, hs = 1.6, by = 262, n = crowdOf(c);
  const pose = o.pose || 'sit', seated = pose === 'sit' || pose === 'lie';
  const lampX = r.pick([96, 312]);
  let s = parkBack(c, 140, 214, [[-30, 110], [290, 430], near(lampX, 22), ...[126, 174, 226, 274].map(x => near(x, 22)), seated ? [0, 0] : [80, 320]]);
  s += tree(c, 40, 206, 1.05, { h: 140 }) + tree(c, 368, 210, 1.0, { h: 150 });
  s += lamp(c, lampX, 214, 160);
  if (r.chance(0.5)) s += parkSign(r.pick([150, 260]), 212, o.sign || r.pick(PARKS), 72);
  s += hoops(214) + hexes(c, 214, 300) + ground(c, 270, 296);
  // far walkers on the walk behind
  if (n >= 2) s += person(c.extra(), { x: r.pick([60, 340]), y: 232, s: 0.9, pose: 'walk', face: r.pick([1, -1]), carry: bagOf(c) });
  // the bench and who's on it
  const bx = 200, bw = 210;
  s += bench(bx, by, bw, hs);
  s += basket(bx + bw / 2 + 26, by, 1.4);
  const kids = kidsOf(c), infant = infantOf(c), pets = petsOf(c);
  const slots = [bx - 74, bx - 26, bx + 26, bx + 74];
  const hi = seated ? r.pick([1, 2]) : -1, used = new Set([hi]);
  let ppl = '';
  if (seated) kids.forEach((k, j) => { const i = hi + (j % 2 ? -1 : 1) * (1 + (j >> 1)); if (i >= 0 && i < 4 && !used.has(i)) { used.add(i); ppl += person(k.look, { x: slots[i], y: by, s: hs, pose: 'sit', face: 0, arm: 'lap' }); } });
  const others = [0, 1, 1, 2][n];
  for (let k = 0, guard = 0; k < others && guard < 20; guard++) {
    const i = r.int(0, 3);
    if (used.has(i)) continue;
    used.add(i); k++;
    ppl += person(c.extra(r.pick(['elder', 'adult', 'adult'])), { x: slots[i], y: by, s: hs, pose: 'sit', face: 0, arm: r.pick(['lap', 'fwd']), carry: r.pick([null, 'newspaper', 'coffee', 'phone', 'book']) });
  }
  if (seated) {
    const hx = slots[hi], carry = heroCarry(c) === 'umbrella' ? 'umbrella' : o.prop;
    ppl += person(c.hero, { x: hx, y: by, s: hs, pose: 'sit', face: 0, arm: carry ? 'fwd' : 'lap', arm2: 'lap', carry });
    if (infant) ppl += baby(infant.look, hx, by - 46 * hs, hs * 0.95);
    pets.forEach((p, j) => { const ax = hx + (hi < 2 ? 1 : -1) * (60 + j * 30); ppl += path(`M${hx + 12 * hs} ${by - 31 * hs}Q${(hx + ax) / 2} ${by - 8} ${ax} ${by + 8 - 21 * 1.4}`, 'none', { sw: 1.3, stroke: P.red }) + animal(p.kind, ax, by + 8, 1.4, p.color, hi >= 2); });
    s += ppl + pigeons(c, r.int(2, 4), 100, 300, 278, 296, 1.2);
  } else {
    s += ppl + pigeons(c, r.int(1, 3), 40, 360, 280, 296, 1.2);
    const hx = r.pick([110, 290]), f = hx < 200 ? 1 : -1;
    s += party(c, hx, 290, 1.75, { pose: pose === 'walk' ? 'walk' : pose, face: f, carry: heroCarry(c), arm: pose === 'reach' ? 'up' : pose === 'walk' ? undefined : heroCarry(c) ? 'fwd' : 'hip' });
  }
  return s;
}

function pkPath(c) {
  const { r, o } = c, n = crowdOf(c), pose = o.pose || 'walk';
  const hx = r.int(250, 290);
  let s = parkBack(c, 132, 300, [[0, 135], [275, 380], [170, 265], near(hx, 34)]);
  // a curving walk from the back left down to the front
  s += path('M150 136Q120 170 160 200Q230 240 150 300L400 300Q330 240 260 200Q200 170 196 136Z', '#8b8780', { sw: 1.4 });
  s += c.clip(path('M150 136Q120 170 160 200Q230 240 150 300L400 300Q330 240 260 200Q200 170 196 136Z', '#fff', { sw: 0 }), shade(100, 130, 300, 170, 'hlines', 0.25));
  s += hoops(206, -10, 132, 9) + hoops(222, 336, 410, 10);
  s += tree(c, 70, 206, 0.95, { h: 140 }) + tree(c, 330, 186, 0.8, { h: 140 }) + tree(c, 22, 300, 1.4, { h: 150 });
  s += lamp(c, 306, 232, 150);
  s += ground(c, 240, 296, 160, 380);
  // tai chi on the lawn when it's busy and early or mid-morning
  let back = '';
  if (n >= 2 && !c.dark) {
    const k = n === 3 ? 4 : 3, armA = r.pick(['out', 'fwd']), armB = armA === 'out' ? 'fwd' : 'out';
    for (let i = 0; i < k; i++) back += person(c.extra(r.pick(['f-elder', 'm-elder', 'elder'])), { x: 30 + i * 30, y: 226 + (i % 2) * 6, s: 0.8, face: 0, arm: armA, arm2: armB });
  }
  // walkers and joggers further up the walk
  const far = [[190, 150, 0.45], [222, 176, 0.6], [252, 206, 0.8]];
  for (let i = 0; i < [1, 1, 2, 3][n]; i++) {
    const [x, y, sc] = far[i], L = c.extra();
    back += person(L, { x, y, s: sc, pose: 'walk', face: r.pick([1, -1]), carry: r.chance(0.4) ? bagOf(c) : null });
  }
  s += back;
  s += basket(372, 270, 1.3);
  const f = r.pick([1, -1]), carry = heroCarry(c);
  s += party(c, hx, 286, 1.7, { pose: pose === 'sit' ? 'stand' : pose, face: f, carry, arm: pose === 'walk' ? undefined : pose === 'reach' ? 'up' : carry ? (EATS.includes(carry) ? 'mouth' : 'fwd') : 'hip' });
  if (n >= 1) s += pigeons(c, 2, 170, 230, 284, 298, 1.1);
  return s;
}

function pkCourt(c) {
  const { r, o } = c, n = crowdOf(c), hoopKind = r.chance(0.5);
  const hx = hoopKind ? 210 : 196;
  let s = sky(c, 0, 0, 400, 130, { skyline: false }) + skyline(c, 130, 60, hoopKind ? [near(hx, 50), [40, 140], [190, 380]] : [[40, 380]]);
  // the chain-link fence on its posts, then the court
  s += rect(0, 130, 400, 70, mix(LEAF, P.dark, 0.2), { sw: 0 }) + treeline(c, 132);
  s += rect(0, 200, 400, 100, mix(P.green, P.slate, 0.55), { sw: 0 }) + line(0, 200, 400, 200);
  s += shade(0, 200, 400, 100, 'dots', 0.25) + ground(c, 220, 296);
  let fence = '';
  for (let x = 0; x <= 400; x += 80) fence += capsule([[x, 200], [x, 60]], 2.4, P.steel);
  fence += line(0, 62, 400, 62, { sw: 2, stroke: P.steel });
  s += c.clip(rect(0, 62, 400, 138, '#fff', { sw: 0 }), shade(0, 62, 400, 138, 'cross', 0.7)) + fence;
  const ball = o.prop === 'ball' || !o.prop;
  if (hoopKind) {
    // basketball: pole, backboard, orange rim, chain net
    const hx = 300;
    s += line(0, 262, 400, 262, { sw: 2, stroke: P.white, op: 0.85 }) + path('M240 262Q300 222 360 262', 'none', { sw: 2, stroke: P.white, op: 0.85 });
    s += capsule([[hx + 40, 262], [hx + 40, 92], [hx + 22, 92]], 5, P.slate);
    s += rect(hx - 26, 62, 50, 36, P.white, { sw: 1.4 }) + rect(hx - 10, 76, 20, 15, 'none', { sw: 1.3, stroke: P.red }) + ellipse(hx - 1, 98, 11, 3, 'none', { sw: 2, stroke: P.orange });
    for (let i = 0; i < 4; i++) s += line(hx - 10 + i * 6, 99, hx - 7 + i * 4, 112, { sw: 0.9, stroke: P.steel });
  } else {
    // handball: the big painted wall with its service line
    s += rect(80, 62, 240, 168, mix(P.blue, P.slate, 0.5), { sw: 1.5 }) + rect(80, 62, 240, 8, mix(P.blue, P.slate, 0.3), { sw: 1.2 });
    s += line(80, 200, 320, 200, { sw: 2, stroke: P.white }) + rect(98, 96, 40, 16, P.white, { sw: 0.8, op: 0.25 });
    s += text(260, 150, r.pick(['NO DOGS', 'R.I.P. TONY', 'COURT 3']), { size: 9, fill: P.white, op: 0.6 });
    s += line(0, 262, 400, 262, { sw: 2, stroke: P.white, op: 0.85 }) + line(200, 230, 200, 300, { sw: 2, stroke: P.white, op: 0.85 });
    s += rect(80, 228, 240, 4, mix(P.blue, P.slate, 0.3), { sw: 1 });
  }
  if (after(c)) { c.lit(rect(10, 40, 18, 8, '#fff8d2', { sw: 1 })); s += capsule([[19, 300], [19, 48]], 3, P.slate); pool(c, 200, 240, 220, 50, P.glow, 0.28); }
  // other players
  const others = [0, 1, 3, 4][n];
  for (let i = 0; i < others; i++) {
    const x = [130, 70, 210, 360][i], L = c.extra(r.pick(['m-teen', 'm', 'f-teen', 'm-adult']));
    s += person(L, { x, y: 258 + (i % 2) * 6, s: 1.3, face: r.pick([1, -1, 2]), pose: r.pick(['stand', 'walk']), arm: r.pick(['out', 'up', 'hip', 'low']) });
  }
  // the hero: shoot with the ball up, stand ready, or crouch
  const pose = o.pose || r.pick(['reach', 'crouch', 'stand']), f = hoopKind ? 1 : 2;
  let hero = '';
  if (pose === 'reach') {
    hero = party(c, hx, 288, 1.65, { pose: 'stand', face: f === 2 ? 1 : f, arm: 'up', arm2: 'up' });
    if (ball) hero += prop('ball', hx + 10 * 1.65 + 4, 288 - 120 * 1.65 + 8, 1.65);
  } else {
    hero = party(c, hx, 288, 1.65, { pose: pose === 'walk' ? 'walk' : pose === 'sit' ? 'crouch' : pose, face: 1, arm: 'low', arm2: 'low', carry: o.prop && o.prop !== 'ball' ? o.prop : null });
    if (ball) hero += prop('ball', hx + 34, 296, 1.65);
  }
  s += hero;
  // a bag and water bottle by the fence
  s += prop(r.pick(['backpack', 'tote']), 40, 214, 1.1) + prop('bottle', 60, 214, 1.1);
  return s;
}

function pkTables(c) {
  const { r, o } = c, n = crowdOf(c), dom = o.prop === 'dominoes' || (!o.prop && r.chance(0.4));
  let s = parkBack(c, 130, 200, [[0, 130], [260, 420], [60, 360]]) + tree(c, 330, 196, 0.85, { h: 140 }) + tree(c, 60, 196, 0.8, { h: 150 });
  s += hoops(200) + hexes(c, 200, 300) + ground(c, 270, 296);
  s += lamp(c, 380, 236, 170);
  // a second table behind with two players
  const table = (x, y, sc, top) => {
    let t = rect(x - 8 * sc, y - 30 * sc, 16 * sc, 30 * sc, P.concrete, { sw: 1.3 }) + rect(x - 14 * sc, y - 3 * sc, 28 * sc, 4 * sc, P.concrete, { sw: 1.1 });
    t += rect(x - 30 * sc, y - 36 * sc, 60 * sc, 7 * sc, mix(P.concrete, P.white, 0.3), { sw: 1.3, rx: 1 });
    if (top) t += poly([[x - 26 * sc, y - 36 * sc], [x + 26 * sc, y - 36 * sc], [x + 20 * sc, y - 42 * sc], [x - 20 * sc, y - 42 * sc]], mix(P.concrete, P.white, 0.4), { sw: 1.1 });
    return t;
  };
  const stool = (x, y, sc) => rect(x - 7 * sc, y - 32 * sc, 14 * sc, 32 * sc, P.concrete, { sw: 1.2 }) + ellipse(x, y - 32 * sc, 10 * sc, 3 * sc, mix(P.concrete, P.white, 0.3), { sw: 1.2 });
  s += stool(90, 228, 0.8) + stool(170, 228, 0.8);
  s += person(c.extra('m-elder'), { x: 92, y: 228, s: 0.8, pose: 'sit', face: 1, arm: 'fwd' }) + person(c.extra(r.pick(['m-elder', 'm', 'f-elder'])), { x: 168, y: 228, s: 0.8, pose: 'sit', face: -1, arm: 'lap' });
  s += table(130, 228, 0.8, true) + shade(114, 228 - 0.8 * 42, 32, 4, 'checker', 0.9);
  // the main table
  const tx = 200, ty = 280, sc = 1.6;
  const hf = r.pick([1, -1]), hx = tx - hf * 46, ox = tx + hf * 46;
  const pose = o.pose || 'sit';
  // onlookers behind the table
  const look = [0, 1, 2, 3][n];
  for (let i = 0; i < look; i++) s += person(c.extra(r.pick(['m-elder', 'm', 'f', 'elder'])), { x: [tx + 8, tx - 70, tx + 80][i], y: 236 + i * 3, s: 1.15, face: 0, arm: r.pick(['hip', 'fwd', 'down']), arm2: r.pick(['hip', 'down']), carry: r.chance(0.3) ? 'coffee' : null });
  s += stool(ox, ty, sc) + person(c.extra(r.pick(['m-elder', 'm', 'f-elder', 'm-elder'])), { x: ox, y: ty, s: sc, pose: 'sit', face: -hf, arm: 'fwd', arm2: 'lap' });
  if (pose === 'sit' || pose === 'lie') {
    s += stool(hx, ty, sc) + party(c, hx, ty, sc, { pose: 'sit', face: hf, arm: 'fwd', arm2: 'lap' });
  } else {
    s += stool(hx, ty, sc) + person(c.extra(r.pick(['m-elder', 'm'])), { x: hx, y: ty, s: sc, pose: 'sit', face: hf, arm: 'fwd', arm2: 'lap' });
    s += party(c, tx - hf * 120, 292, 1.7, { pose: pose === 'walk' ? 'walk' : pose === 'lean' ? 'lean' : 'stand', face: hf, arm: pose === 'reach' ? 'up' : o.prop ? 'fwd' : 'hip', carry: o.prop && o.prop !== 'dominoes' ? o.prop : null });
  }
  s += table(tx, ty, sc, true);
  if (dom) {
    s += prop('dominoes', tx, ty - 41 * sc, sc * 0.9);
    s += rect(tx + 16, ty - 40 * sc - 3, 8, 3, P.white, { sw: 0.8 }) + rect(tx - 26, ty - 40 * sc - 3, 8, 3, P.white, { sw: 0.8 });
  } else {
    // checkerboard top with a few pieces standing on it
    s += c.clip(poly([[tx - 26 * sc, ty - 36 * sc], [tx + 26 * sc, ty - 36 * sc], [tx + 20 * sc, ty - 42 * sc], [tx - 20 * sc, ty - 42 * sc]], '#fff', { sw: 0 }), shade(tx - 26 * sc, ty - 42 * sc, 52 * sc, 6 * sc, 'checker', 1));
    for (let i = 0; i < 6; i++) { const px = tx + r.range(-28, 28), col = i % 2 ? P.white : P.dark; s += rect(px - 1.8, ty - 41 * sc - 7 + r.range(-1, 2), 3.6, 6, col, { rx: 1.2, sw: 0.8 }) + circle(px, ty - 41 * sc - 8 + r.range(-1, 2), 1.8, col, { sw: 0.8 }); }
    if (r.chance(0.6)) s += rect(tx + 30, ty - 36 * sc - 8, 12, 8, P.dark, { sw: 0.8, rx: 1 }) + rect(tx + 32, ty - 36 * sc - 6, 8, 3, P.white, { sw: 0 });
  }
  s += pigeons(c, r.int(1, 3), 40, 360, 286, 298, 1.1);
  if (after(c)) pool(c, tx, ty - 30, 120, 40, P.glow, 0.2);
  return s;
}

// a suspension bridge across the river
function bridge(c, x0, x1, deck, tow = 60) {
  const t1 = x0 + (x1 - x0) * 0.25, t2 = x0 + (x1 - x0) * 0.75, col = mix(P.steel, P.slate, 0.4);
  let s = '';
  s += path(`M${x0} ${deck - 6}Q${(x0 + t1) / 2} ${deck - 10} ${t1} ${deck - tow}Q${(t1 + t2) / 2} ${deck - 6} ${t2} ${deck - tow}Q${(t2 + x1) / 2} ${deck - 10} ${x1} ${deck - 6}`, 'none', { sw: 1.4 });
  for (let x = x0 + 8; x < x1; x += 8) {
    const tt = x < t1 ? (x - x0) / (t1 - x0) : x < t2 ? Math.abs((x - (t1 + t2) / 2) / ((t2 - t1) / 2)) : (x1 - x) / (x1 - t2);
    s += line(x, deck, x, deck - 6 - (tow - 6) * tt * tt * 0.95, { sw: 0.5, op: 0.6 });
  }
  for (const tx of [t1, t2]) s += rect(tx - 4, deck - tow - 4, 8, tow + 22, col, { sw: 1.2 }) + rect(tx - 3, deck - tow + 8, 6, 8, mix(col, INK, 0.3), { sw: 0.6 });
  s += rect(x0, deck - 2, x1 - x0, 5, col, { sw: 1.2 });
  if (c.dark) for (let x = x0 + 6; x < x1; x += 14) c.lit(circle(x, deck - 3, 1.2, P.glow, { sw: 0 }));
  return s;
}
function water(c, y0, y1, col) {
  const r = c.r;
  col = col || (c.dark ? mix(P.navy, P.slate, 0.3) : mix(P.sea, P.slate, c.wx === 'gray' || c.wx === 'rain' ? 0.6 : 0.3));
  let s = rect(0, y0, 400, y1 - y0, col, { sw: 0 }) + line(0, y0, 400, y0, { sw: 1.2 });
  for (let i = 0; i < 22; i++) { const x = r.range(0, 400), y = r.range(y0 + 4, y1 - 2), w = r.range(6, 22) * (0.5 + (y - y0) / (y1 - y0)); s += line(x, y, x + w, y, { sw: 0.9, stroke: c.dark ? P.slate : P.white, op: 0.6 }); }
  return s;
}

function pkWater(c) {
  const { r, o } = c, n = crowdOf(c), pose = o.pose || r.pick(['lean', 'walk', 'stand']);
  const hx = r.int(170, 230), lampX = r.pick([56, 344]), xs = [70, 330, 130];
  const avoid = [near(hx, 42), near(lampX, 24), ...xs.slice(0, [0, 1, 2, 3][n]).map(x => near(x, 26))];
  let s = sky(c, 0, 0, 400, 150, { skyline: false });
  s += skyline(c, 150, 72, avoid, { min: 10, max: 26, win: 2 }) + water(c, 150, 214);
  s += bridge(c, -30, r.pick([300, 360]), 132, 70);
  if (!c.dark && r.chance(0.6)) { const fx = r.range(240, 360); s += path(`M${fx - 22} 176l4 7h36l6 -7Z`, P.orange, { sw: 1.1 }) + rect(fx - 12, 168, 22, 8, P.white, { sw: 1 }) + rect(fx - 6, 162, 10, 6, P.white, { sw: 0.9 }); }
  if (c.dark) for (let i = 0; i < 10; i++) { const x = r.range(0, 400), y = r.range(156, 210); c.glow(line(x, y, x + r.range(6, 16), y, { sw: 1.2, stroke: P.glow, op: 0.6 })); }
  // esplanade: granite edge, pavers, railing
  s += rect(0, 214, 400, 8, P.concrete, { sw: 1.2 }) + hexes(c, 222, 300, '#9a958c') + ground(c, 262, 296);
  const rail = y => {
    let t = '';
    for (let x = 10; x < 400; x += 46) t += capsule([[x, y + 26], [x, y - 40]], 2.6, '#3a3d44');
    t += capsule([[-5, y - 40], [405, y - 40]], 3, '#3a3d44') + line(-5, y - 14, 405, y - 14, { sw: 1.4 }) + line(-5, y + 6, 405, y + 6, { sw: 1.2 });
    for (let x = 4; x < 400; x += 6) t += line(x, y - 38, x, y + 24, { sw: 0.6, op: 0.4 });
    return t;
  };
  s += rail(222);
  s += lamp(c, lampX, 252, 180);
  // others on the walk
  for (let i = 0; i < [0, 1, 2, 3][n]; i++) {
    const x = xs[i];
    s += person(c.extra(), { x, y: 260 + i * 3, s: 1.2, face: i === 1 ? 2 : r.pick([1, -1]), pose: i === 1 ? 'lean' : r.pick(['walk', 'walk', 'stand']), carry: bagOf(c), arm: i === 1 ? 'fwd' : undefined });
  }
  if (r.chance(0.5)) s += animal('pigeon', 370, 216, 1, null, true);
  const carry = heroCarry(c);
  if (pose === 'lean' || pose === 'stand' || pose === 'reach') s += party(c, hx, 282, 1.75, { pose: 'stand', face: 2, arm: 'fwd', arm2: 'fwd', carry });
  else if (pose === 'sit') s += sideBench(hx, 290, 110, 1.75, 1) + party(c, hx, 290, 1.75, { pose: 'sit', face: 1, arm: carry ? 'fwd' : 'lap', carry });
  else s += party(c, hx, 290, 1.75, { pose: pose === 'walk' ? 'walk' : pose, face: r.pick([1, -1]), carry, arm: pose === 'walk' ? undefined : carry ? 'fwd' : 'hip' });
  return s;
}

function pkBoard(c) {
  const { r, o } = c, n = crowdOf(c), pose = o.pose || r.pick(['walk', 'lean', 'stand']);
  let s = sky(c, 0, 0, 400, 120, { skyline: false });
  s += water(c, 120, 168, c.dark ? mix(P.navy, P.slate, 0.3) : mix(P.sea, P.blue, 0.3));
  for (let i = 0; i < 3; i++) { const y = 156 + i * 5; s += path(`M0 ${y}q20 -4 40 0t40 0t40 0t40 0t40 0t40 0t40 0t40 0t40 0t40 0`, 'none', { sw: 1, stroke: P.white, op: 0.8 }); }
  s += rect(0, 168, 400, 44, c.wx === 'snow' ? mix(P.white, P.sand, 0.3) : P.sand, { sw: 0 }) + line(0, 168, 400, 168, { sw: 1.2 }) + shade(0, 168, 400, 44, 'dots', 0.3);
  // on the sand: lifeguard chair, umbrellas in summer, a jetty
  s += rect(r.pick([20, 300]), 160, 90, 8, P.concrete, { sw: 1.1 });
  const lg = r.int(60, 330);
  s += capsule([[lg - 10, 206], [lg - 6, 172]], 2.4, P.white) + capsule([[lg + 10, 206], [lg + 6, 172]], 2.4, P.white) + rect(lg - 10, 170, 20, 4, P.white, { sw: 1.1 }) + rect(lg - 9, 156, 18, 14, P.white, { sw: 1.1 }) + line(lg - 7, 186, lg + 7, 186, { sw: 1.2 });
  if (c.wx === 'heat' || (c.t === 'midday' || c.t === 'afternoon') && c.wx === 'clear') for (let i = 0; i < [1, 2, 3, 4][n]; i++) { const ux = r.range(20, 380), col = r.pick([P.red, P.yellow, P.blue, P.orange, P.teal]); s += line(ux, 204, ux, 180, { sw: 1.2 }) + path(`M${ux - 16} 182Q${ux} 168 ${ux + 16} 182Z`, col, { sw: 1.1 }) + rect(ux - 14, 200, 20, 4, r.pick([P.white, P.rose, P.sky]), { sw: 0.8 }); }
  // boardwalk: railing then the planks in perspective
  s += rect(0, 212, 400, 88, mix(P.wood, P.sand, 0.3), { sw: 0 }) + line(0, 212, 400, 212);
  let d = '';
  for (let y = 214, k = 3; y < 300; y += k, k *= 1.18) d += `M0 ${y.toFixed(1)}H400`;
  s += path(d, 'none', { sw: 0.8, op: 0.5 });
  for (let x = -400; x < 800; x += 26) s += line(200 + (x - 200) * 0.18, 212, x, 300, { sw: 0.5, op: 0.15 });
  s += ground(c, 240, 296);
  let rail = '';
  for (let x = 6; x < 400; x += 38) rail += rect(x - 3, 176, 6, 38, mix(P.wood, P.dark, 0.2), { sw: 1.1 });
  rail += rect(-4, 174, 408, 6, mix(P.wood, P.dark, 0.1), { sw: 1.2 }) + line(-4, 196, 404, 196, { sw: 1.3 });
  s += rail;
  s += lamp(c, r.pick([44, 356]), 226, 170);
  if (n >= 1) s += sideBench(330, 252, 70, 1.25, -1, mix(P.wood, P.dark, 0.3)) + person(c.extra('elder'), { x: 330, y: 252, s: 1.25, pose: 'sit', face: -1, arm: 'lap', carry: r.chance(0.4) ? 'newspaper' : null });
  for (let i = 0; i < [0, 0, 2, 3][n]; i++) s += person(c.extra(), { x: [80, 250, 140][i], y: 236 + i * 4, s: 1.05, pose: 'walk', face: r.pick([1, -1]), carry: bagOf(c) });
  s += pigeons(c, r.int(1, 3), 40, 360, 270, 296, 1.1);
  const hx = r.int(170, 230), carry = heroCarry(c);
  if (pose === 'lean' || pose === 'stand' || pose === 'reach') s += party(c, hx, 286, 1.75, { pose: pose === 'reach' ? 'reach' : 'stand', face: pose === 'lean' ? 2 : r.pick([1, -1]), arm: pose === 'lean' ? 'fwd' : carry ? 'fwd' : 'hip', arm2: pose === 'lean' ? 'fwd' : undefined, carry });
  else if (pose === 'sit') s += sideBench(hx, 290, 110, 1.75, 1, mix(P.wood, P.dark, 0.3)) + party(c, hx, 290, 1.75, { pose: 'sit', face: 1, arm: carry ? 'fwd' : 'lap', carry });
  else s += party(c, hx, 290, 1.75, { pose: pose === 'walk' ? 'walk' : pose, face: r.pick([1, -1]), carry, arm: pose === 'walk' ? undefined : carry ? 'fwd' : 'hip' });
  return s;
}

// ---- playground ------------------------------------------------------------
// Swings at the left, a climbing tower and slide at the right, rubber matting, iron fence.
function playground(c) {
  const { r, o } = c, n = crowdOf(c), pose = o.pose || r.pick(['sit', 'stand', 'reach']);
  const kids = kidsOf(c), pets = petsOf(c), infant = infantOf(c);
  const mode = pose === 'sit' || pose === 'lie' ? 'bench' : pose === 'crouch' || pose === 'bend' ? 'low' : pose === 'walk' ? 'walk' : 'push';
  const swingX = [92, 142, 192], top = 92, seatY = 198, gy = 236;
  let s = sky(c, 0, 0, 400, 150, { skyline: false }) + skyline(c, 150, 70, [[40, 236], [250, 420]]);
  s += treeline(c, 156) + rect(0, 156, 400, 40, mix(LEAF, P.dark, 0.1), { sw: 0 });
  // iron picket fence along the back, with its sign
  let fence = line(-5, 160, 405, 160, { sw: 1.6 }) + line(-5, 190, 405, 190, { sw: 1.6 });
  for (let x = 0; x < 405; x += 7) fence += line(x, 156, x, 198, { sw: 1.2 }) + poly([[x - 1.8, 157], [x, 152], [x + 1.8, 157]], INK, { sw: 0 });
  s += fence + rect(212, 164, 40, 22, P.white, { sw: 1.1 }) + text(232, 171, 'NO ADULTS', { size: 4.4 }) + text(232, 176.5, 'UNLESS WITH', { size: 4.2 }) + text(232, 182, 'A CHILD', { size: 4.2 });
  // the safety matting
  const mat = c.wx === 'snow' ? mix(P.white, P.rust, 0.15) : r.pick([mix(P.rust, P.dark, 0.2), mix(P.green, P.dark, 0.2), mix(P.blue, P.slate, 0.4)]);
  s += rect(0, 198, 400, 102, mat, { sw: 0 }) + line(0, 198, 400, 198) + shade(0, 198, 400, 102, 'tile', 0.6);
  s += ellipse(142, 246, 80, 10, mix(mat, P.dark, 0.25), { sw: 0 });
  s += ground(c, 250, 296);
  // swings: A-frame, top bar, chains, flat seats
  const iron = mix(P.green, P.dark, 0.45);
  for (const x of [60, 224]) s += capsule([[x - 12, gy], [x, top]], 3.4, iron) + capsule([[x + 12, gy], [x, top]], 3.4, iron);
  s += capsule([[56, top], [228, top]], 4, iron);
  // the tower and slide
  const tx = 300, ty = 168, col = r.pick([P.red, P.yellow, P.blue, P.teal]);
  s += poly([[tx - 36, ty - 52], [tx, ty - 80], [tx + 36, ty - 52]], col) + rect(tx - 36, ty - 54, 72, 4, mix(col, P.dark, 0.3), { sw: 1 });
  for (const x of [tx - 32, tx + 32]) s += capsule([[x, gy + 4], [x, ty - 52]], 4, iron);
  s += rect(tx - 36, ty, 72, 6, P.yellow, { sw: 1.3 }) + rect(tx - 34, ty - 26, 68, 4, iron, { sw: 1 });
  for (let x = tx - 28; x < tx + 30; x += 10) s += line(x, ty - 22, x, ty, { sw: 1.2 });
  s += path(`M${tx + 34} ${ty}C${tx + 70} ${ty + 6} ${tx + 74} ${gy - 10} ${tx + 104} ${gy - 2}L${tx + 104} ${gy + 4}C${tx + 70} ${gy + 4} ${tx + 64} ${ty + 16} ${tx + 34} ${ty + 12}Z`, P.yellow, { sw: 1.4 });
  s += path(`M${tx + 34} ${ty - 4}C${tx + 70} ${ty + 2} ${tx + 74} ${gy - 14} ${tx + 104} ${gy - 6}`, 'none', { sw: 1.2 });
  for (let i = 0; i < 6; i++) { const y = ty + 6 + i * 11; s += line(tx - 52 + i * 3, y, tx - 36 + i * 3, y, { sw: 1.4 }); }
  s += capsule([[tx - 54, ty + 4], [tx - 36, gy + 4]], 2.4, iron);
  // monkey-bars climber, low, in the middle
  // lamp
  s += lamp(c, 392, 240, 180);
  // children: on swings, up the tower, down the slide, running
  const want = [1, 2, 4, 5][n];
  const swingKids = [], spots = [];
  let ppl = '';
  const swingKid = (L, i, dx) => {
    const x = swingX[i];
    swingKids.push(i);
    return line(x - 6, top, x - 6 + dx, seatY, { sw: 1 }) + line(x + 6, top, x + 6 + dx, seatY, { sw: 1 })
      + person(L, { x: x + dx - 2, y: seatY + 30, s: 1.4, pose: 'sit', face: 1, arm: 'up', arm2: 'up' }) + rect(x - 9 + dx, seatY - 1, 18, 4, P.dark, { rx: 1.5, sw: 1 });
  };
  const emptySwing = i => { const x = swingX[i]; return line(x - 6, top, x - 6, seatY, { sw: 1 }) + line(x + 6, top, x + 6, seatY, { sw: 1 }) + rect(x - 9, seatY - 1, 18, 4, P.dark, { rx: 1.5, sw: 1 }); };
  // the hero's own child goes on the swing the hero pushes
  const pushI = mode === 'push' ? 1 : -1;
  const own = kids.filter(k => k.kind === 'child');
  if (pushI >= 0) ppl += swingKid(own.length ? own[0].look : c.extra('child'), pushI, 6);
  const places = ['swing0', 'swing2', 'ladder', 'slide', 'deck', 'run1', 'run2'];
  let got = 0;
  for (const pl of places) {
    if (got >= want) break;
    if (pl === 'swing0' || pl === 'swing2') { const i = pl === 'swing0' ? 0 : 2; ppl += swingKid(c.extra('child'), i, r.range(-14, 14)); got++; continue; }
    const L = c.extra('child');
    if (pl === 'ladder') ppl += person(L, { x: tx - 42, y: ty + 40, s: 1.3, face: 1, arm: 'up', arm2: 'fwd' });
    if (pl === 'slide') ppl += person(L, { x: tx + 64, y: ty + 72, s: 1.3, pose: 'sit', face: 1, arm: 'out', arm2: 'up' });
    if (pl === 'deck') ppl += person(L, { x: tx + 6, y: ty, s: 1.3, face: 0, arm: 'up', arm2: 'down' });
    if (pl === 'run1') ppl += person(L, { x: 226, y: 262, s: 1.35, pose: 'walk', face: -1, arm: 'out' });
    if (pl === 'run2') ppl += person(L, { x: 60, y: 284, s: 1.4, pose: 'walk', face: 1, arm: 'up' });
    got++;
  }
  for (const i of [0, 1, 2]) if (!swingKids.includes(i)) s += emptySwing(i);
  s += ppl;
  // grown-ups watching at the fence when busy
  if (n >= 2) s += person(c.extra(), { x: 248, y: 214, s: 1.0, face: 0, arm: r.pick(['hip', 'fwd']), carry: r.pick([null, 'coffee', 'phone']) });
  if (n >= 3) s += person(c.extra(r.pick(['f', 'f-elder'])), { x: 18, y: 222, s: 1.05, face: 1, arm: 'fwd', carry: 'stroller' });
  // the hero
  const carry = o.prop && o.prop !== 'stroller' ? o.prop : null;
  if (mode === 'push') {
    const hx = swingX[1] - 32;
    s += person(c.hero, { x: hx, y: 262, s: 1.7, face: 1, arm: pose === 'reach' ? 'out' : 'push', arm2: carry ? 'fwd' : 'push', carry });
    if (infant) s += baby(infant.look, hx - 10, 262 - 80 * 1.7, 1.5);
    kids.slice(own.length ? 1 : 0).forEach((k, j) => { s += person(k.look, { x: hx - 40 - j * 26, y: 270, s: 1.5, face: 1, arm: 'out' }); });
    pets.forEach((p, j) => { s += path(`M${hx + 4} ${262 - 60}Q${hx - 20} 270 ${hx - 46} ${282 - 21 * 1.4}`, 'none', { sw: 1.3, stroke: P.red }) + animal(p.kind, hx - 58 - j * 26, 284, 1.4, p.color); });
  } else if (mode === 'bench') {
    const bx = 232, by = 292;
    s += sideBench(bx, by, 120, 1.75, -1);
    s += party(c, bx + 10, by, 1.75, { pose: 'sit', face: -1, arm: carry ? 'fwd' : 'lap', carry: carry || (o.prop === 'stroller' ? null : null) });
    if (o.prop === 'stroller' && !infant) s += prop('stroller', bx + 110, by, 1.6);
  } else if (mode === 'low') {
    const hx = 180, ch = kids[0] ? kids[0].look : c.extra('child');
    s += person(ch, { x: hx + 62, y: 290, s: 1.6, face: -1, arm: 'down' });
    s += person(c.hero, { x: hx, y: 292, s: 1.75, pose: pose === 'bend' ? 'bend' : 'crouch', face: 1, arm: 'fwd', arm2: 'low', carry });
    kids.slice(1).forEach((k, j) => { s += person(k.look, { x: hx - 50 - j * 28, y: 288, s: 1.6, face: 1, arm: 'out' }); });
    if (infant) s += prop('stroller', hx - 70, 292, 1.6) + baby(infant.look, hx - 70, 292 - 26 * 1.6, 1.3);
    pets.forEach((p, j) => { s += animal(p.kind, hx - 90 - j * 26, 294, 1.4, p.color); });
  } else {
    s += party(c, 220, 292, 1.75, { pose: 'walk', face: -1, carry: o.prop || null });
  }
  return s + precip(c);
}

// ---- school ----------------------------------------------------------------
const SCHOOLS = ['P.S. 19', 'P.S. 153', 'P.S. 87', 'I.S. 61', 'P.S. 214', 'P.S. 32', 'M.S. 118', 'P.S. 9', 'P.S. 276', 'J.H.S. 50'];
const withPack = L => ({ ...L, backpack: true });
function school(c) {
  const kind = kindOf(c, ['gate', 'classroom']);
  return kind === 'gate' ? scGate(c) : scRoom(c);
}
// the stop paddle in a crossing guard's raised hand (person at x,y, scale s, facing f)
const paddle = (x, y, s, f) => {
  const hx = x + f * 9 * s, hy = y - 100 * s;
  let o = capsule([[hx, hy + 3 * s], [hx, hy - 16 * s]], 1.6 * s, P.wood);
  const pts = [];
  for (let i = 0; i < 8; i++) { const a = (i * 45 + 22.5) * Math.PI / 180; pts.push([hx + Math.cos(a) * 9 * s, hy - 24 * s + Math.sin(a) * 9 * s]); }
  return o + poly(pts, P.red, { sw: 1.3 }) + text(hx, hy - 22 * s, 'STOP', { size: 5 * s, fill: P.white, weight: 700, font: 'Helvetica,Arial,sans-serif' });
};

function scGate(c) {
  const { r, o } = c, n = crowdOf(c), name = o.sign || r.pick(SCHOOLS), brick = r.pick([P.brick, mix(P.brick, P.dark, 0.25), mix(P.brick, P.sand, 0.4), P.rust]);
  const lime = mix(P.cream, P.sand, 0.5), cx = 200;
  let s = sky(c, 0, 0, 400, 30, { skyline: false });
  s += rect(-5, 6, 410, 210, brick, { sw: 1.4 }) + shade(-5, 6, 410, 210, 'brick', 0.5);
  s += rect(-5, 4, 410, 9, lime, { sw: 1.2 }) + rect(-5, 100, 410, 6, lime, { sw: 1.1 });
  // tall school windows with the class's art taped inside
  const win = (x, y, w, h) => {
    const on = c.dark && y < 100 && r.chance(0.3);
    let t = rect(x - 3, y - 4, w + 6, 4, lime, { sw: 1 }) + rect(x, y, w, h, on ? WARM : mix(P.navy, P.slate, c.dark ? 0.2 : 0.5), { sw: 1.3 });
    for (let i = 1; i < 3; i++) t += line(x + i * w / 3, y, x + i * w / 3, y + h, { sw: 0.9 });
    t += line(x, y + h * 0.55, x + w, y + h * 0.55, { sw: 1.2 });
    if (!c.dark) for (let i = 0; i < 3; i++) { const px = x + 3 + i * w / 3; t += rect(px, y + h * 0.6, w / 3 - 7, h * 0.25, r.pick([P.yellow, P.rose, P.sky, P.white, P.orange]), { sw: 0.8 }); }
    t += rect(x - 3, y + h, w + 6, 4, lime, { sw: 1 });
    if (on) { c.lit(t); return ''; }
    return t;
  };
  for (const x of [14, 82, 270, 338]) s += win(x, 26, 48, 64) + win(x, 118, 48, 60);
  // the entrance: limestone surround, carved name, double doors, lamp, steps
  s += rect(cx - 56, 20, 112, 196, lime, { sw: 1.4 }) + shade(cx - 56, 20, 112, 196, 'hlines', 0.18);
  s += rect(cx - 46, 30, 92, 26, mix(lime, P.white, 0.3), { sw: 1.1 }) + text(cx, 49, name, { size: fit(name, 84, 17), weight: 700, fill: mix(P.dark, P.slate, 0.3) });
  s += text(cx, 68, r.pick(['PUBLIC SCHOOL', 'BOYS & GIRLS', 'ELEMENTARY']), { size: 6, fill: mix(P.dark, P.slate, 0.3), ls: 1 });
  const door = r.pick([P.red, P.blue, mix(P.green, P.dark, 0.3), P.mustard]);
  s += path(`M${cx - 38} 206V112Q${cx} 82 ${cx + 38} 112V206Z`, mix(P.dark, P.slate, 0.3), { sw: 1.4 });
  for (const dx of [-36, 1]) s += rect(cx + dx, 116, 35, 90, door, { sw: 1.3 }) + rect(cx + dx + 7, 124, 21, 34, c.dark ? mix(P.slate, P.glow, 0.4) : mix(P.sky, P.slate, 0.4), { sw: 1 }) + rect(cx + dx + 4, 168, 27, 4, P.steel, { sw: 0.9 });
  s += rect(cx - 30, 186, 20, 8, P.white, { sw: 0.7 }) + text(cx - 20, 192, 'VISITORS', { size: 4.2 }) + rect(cx + 10, 186, 20, 8, P.white, { sw: 0.7 }) + text(cx + 20, 192, 'SIGN IN', { size: 4.2 });
  const sconce = rect(cx - 5, 92, 10, 12, '#fff3b8', { sw: 1, rx: 2 });
  if (after(c)) { c.lit(sconce); pool(c, cx, 190, 70, 50, P.glow, 0.3); } else s += sconce;
  s += rect(cx - 62, 206, 124, 6, mix(lime, P.gray, 0.3), { sw: 1.2 }) + rect(cx - 70, 212, 140, 6, mix(lime, P.gray, 0.4), { sw: 1.2 });
  // flag on its bracket pole
  s += line(cx + 70, 96, cx + 112, 40, { sw: 2.2 }) + circle(cx + 113, 39, 2, P.mustard, { sw: 0.8 });
  const fl = c.wx === 'rain' || c.wx === 'gray' ? 0 : 1;
  const fx = cx + 92, fy = 66;
  let flag = '';
  for (let i = 0; i < 7; i++) flag += path(`M${fx} ${fy + i * 3.4}q14 ${fl * -4} 30 ${fl * 2 + 1}`, 'none', { sw: 3.4, stroke: i % 2 ? P.white : P.red });
  s += c.clip(path(`M${fx - 18} ${fy - 30}L${fx + 12} ${fy - 36}L${fx + 40} ${fy - 2}L${fx + 40} ${fy + 26}L${fx} ${fy + 24}Z`, '#fff', { sw: 0 }), flag + rect(fx - 2, fy - 2, 14, 12, P.navy, { sw: 0 }));
  // iron fence with a registration banner
  let fence = line(-5, 178, cx - 72, 178, { sw: 1.4 }) + line(cx + 72, 178, 405, 178, { sw: 1.4 }) + line(-5, 206, cx - 72, 206, { sw: 1.4 }) + line(cx + 72, 206, 405, 206, { sw: 1.4 });
  for (let x = 0; x < 405; x += 8) if (x < cx - 72 || x > cx + 72) fence += line(x, 172, x, 214, { sw: 1.1 }) + circle(x, 171, 1.4, INK, { sw: 0 });
  s += fence + rect(18, 180, 92, 22, P.white, { sw: 1.1 }) + text(64, 190, 'PRE-K & 3-K', { size: 7, fill: P.blue, weight: 700 }) + text(64, 198, 'APPLY NOW', { size: 5.5, fill: P.red });
  // sidewalk, curb, crosswalk
  s += rect(0, 214, 400, 56, P.concrete, { sw: 0 }) + line(0, 214, 400, 214);
  for (let x = r.int(10, 50); x < 420; x += 64) s += line(x, 215, x - 10, 270, { sw: 0.8, op: 0.4 });
  if (!c.dark) for (let i = 0; i < 4; i++) s += path(`M${r.range(40, 360)} ${r.range(228, 262)}q4 -6 8 0q4 6 8 0`, 'none', { sw: 1.2, stroke: r.pick([P.pink, P.sky, P.yellow]), op: 0.8 });
  s += rect(-2, 270, 404, 6, mix(P.concrete, P.white, 0.45), { sw: 1.2 }) + rect(0, 276, 400, 24, '#6d6964', { sw: 0 }) + shade(0, 276, 400, 24, 'dots', 0.4);
  for (let x = 220; x < 400; x += 22) s += rect(x, 278, 12, 22, P.white, { sw: 0, op: 0.85 });
  s += ground(c, 222, 266);
  if (c.wx === 'snow') s += path('M-5 273q30 -10 60 0t60 0t60 0Z', P.white, { sw: 1.1 });
  // traffic: kids with backpacks walking in with grown-ups
  const want = [0, 2, 4, 6][n];
  const lanes = [[cx - 14, 216, 0.95, 2], [cx + 18, 218, 0.95, 2], [70, 236, 1.2, 1], [330, 236, 1.2, -1], [118, 244, 1.25, 1], [292, 246, 1.25, -1]];
  for (let i = 0; i < want; i++) {
    const [x, y, sc, f] = lanes[i], kid = withPack(c.extra('child'));
    if (i % 2 === 0 && f !== 2) s += person(c.extra(), { x: x - f * 22, y: y - 2, s: sc, pose: 'walk', face: f, carry: bagOf(c) });
    s += person(kid, { x, y, s: sc, pose: f === 2 ? 'stand' : 'walk', face: f, arm: f === 2 ? 'down' : 'out' });
  }
  const pose = o.pose || 'stand', staff = !!o.staff, carry = heroCarry(c);
  if (staff) {
    c.hero = { ...c.hero, vest: true };
    const hx = 250, hy = 296, f = -1, hs = 1.7;
    s += person(c.hero, { x: hx, y: hy, s: hs, face: f, arm: 'up', arm2: carry ? 'fwd' : 'out', carry }) + paddle(hx, hy, hs, f);
    for (const k of kidsOf(c)) s += person(withPack(k.look), { x: hx - 70, y: 290, s: 1.5, pose: 'walk', face: -1 });
  } else {
    const hx = r.int(150, 250), f = hx < 200 ? 1 : -1;
    const kids = kidsOf(c);
    if ((pose === 'bend' || pose === 'crouch') && kids.length) {
      const k = kids[0];
      s += person(withPack(k.look), { x: hx + f * 48, y: 266, s: 1.6, face: -f, arm: 'fwd' });
      s += person(c.hero, { x: hx, y: 268, s: 1.65, pose, face: f, arm: 'fwd', arm2: 'low', carry });
      kids.slice(1).forEach((kk, j) => { s += person(withPack(kk.look), { x: hx - f * (40 + j * 26), y: 264, s: 1.6, face: f }); });
    } else {
      c.comp = c.comp.map(k => (k.look && k.kind === 'child' ? { ...k, look: withPack(k.look) } : k));
      s += party(c, hx, 268, 1.65, { pose: pose === 'sit' ? 'stand' : pose, face: f, carry, arm: pose === 'walk' ? undefined : pose === 'reach' ? 'up' : carry ? (EATS.includes(carry) ? 'mouth' : 'fwd') : 'hip' });
    }
  }
  return s + precip(c);
}

// A classroom from the side: windows at the left, the board at the right, desks facing it.
function scRoom(c) {
  const { r, o, hero } = c, n = crowdOf(c), pose = o.pose || 'sit';
  const young = hero.age === 'child' || hero.age === 'teen';
  const wall = r.pick([mix(P.cream, P.sage, 0.35), mix(P.cream, P.sky, 0.35), mix(P.cream, P.mustard, 0.25)]);
  let s = rect(0, 0, 400, 206, wall, { sw: 0 }) + rect(0, 0, 400, 10, mix(P.white, P.gray, 0.3), { sw: 1 });
  // windows with radiator and plants
  for (const x of [8, 82]) {
    s += c.dark ? rect(x, 36, 64, 104, mix(P.navy, P.slate, 0.3), { sw: 1.4 }) : sky(c, x, 36, 64, 104);
    s += rect(x, 36, 64, 104, 'none', { sw: 1.4 }) + line(x + 32, 36, x + 32, 140, { sw: 1.2 }) + line(x, 88, x + 64, 88, { sw: 1.4 });
    s += rect(x - 4, 140, 72, 5, P.white, { sw: 1.1 }) + rect(x + 4, 160, 56, 30, P.cream, { sw: 1.2 }) + shade(x + 4, 160, 56, 30, 'vlines', 0.8);
  }
  s += prop('plant', 30, 140, 0.9) + rect(100, 132, 14, 8, P.wood, { sw: 0.9 }) + circle(107, 128, 5, P.green, { sw: 0.8 });
  // paper snowflakes / cutouts on the glass
  for (let i = 0; i < 4; i++) s += circle(r.range(16, 140), r.range(46, 80), 4, P.white, { sw: 0.8 });
  // bulletin board
  s += rect(160, 50, 64, 82, P.wood, { sw: 1.3 }) + rect(164, 54, 56, 74, r.pick([P.rose, P.sky, P.yellow]), { sw: 0.8 });
  for (let i = 0; i < 6; i++) s += rect(168 + (i % 3) * 17, 60 + Math.floor(i / 3) * 32, 14, 24, r.pick([P.white, P.cream, P.white]), { sw: 0.7 }) + line(170 + (i % 3) * 17, 66 + Math.floor(i / 3) * 32, 179 + (i % 3) * 17, 66 + Math.floor(i / 3) * 32, { sw: 0.8, op: 0.5 });
  s += text(192, 46, r.pick(['OUR WORK', 'READERS!', 'STAR WRITERS']), { size: 6, fill: P.red });
  // alphabet strip, clock, board, flag
  for (let i = 0; i < 12; i++) s += rect(232 + i * 13, 18, 12, 14, r.pick([P.white, P.cream]), { sw: 0.7 }) + text(238 + i * 13, 28, 'ABCDEFGHIJKL'[i] + 'abcdefghijkl'[i], { size: 5 });
  s += circle(196, 24, 9, P.white, { sw: 1.3 }) + line(196, 24, 196, 18, { sw: 1 }) + line(196, 24, 200, 26, { sw: 1 });
  const chalk = r.chance(0.5), board = chalk ? '#355a45' : P.white;
  s += rect(232, 40, 168, 104, mix(P.wood, P.steel, 0.4), { sw: 1.3 }) + rect(238, 46, 162, 92, board, { sw: 1.1 });
  const ink = chalk ? P.white : r.pick([P.blue, P.red, P.dark]);
  s += text(300, 62, r.pick(['Do Now:', 'Monday', 'Fractions', 'Spelling', 'Aim:']), { size: 9, fill: ink });
  for (let i = 0; i < 4; i++) s += line(250, 76 + i * 13, 250 + r.range(50, 130), 76 + i * 13, { sw: 1.4, stroke: ink, op: 0.75 });
  s += text(370, 100, `${r.int(2, 9)}×${r.int(2, 9)}=`, { size: 8, fill: ink });
  s += rect(236, 138, 164, 4, mix(P.wood, P.steel, 0.4), { sw: 1 });
  s += line(226, 40, 226, 76, { sw: 1.2 }) + rect(204, 40, 22, 14, P.white, { sw: 0.8 }) + rect(204, 40, 9, 7, P.navy, { sw: 0 });
  for (let i = 0; i < 3; i++) s += line(213, 42 + i * 4, 226, 42 + i * 4, { sw: 1.5, stroke: P.red });
  // floor: tile, baseboard; cubbies along the back
  s += rect(0, 196, 400, 10, P.dark, { sw: 1 }) + rect(0, 206, 400, 94, mix(P.cream, P.gray, 0.4), { sw: 0 }) + shade(0, 206, 400, 94, 'tile', 0.5) + line(0, 206, 400, 206);
  for (let i = 0; i < 3; i++) s += rect(150 + i * 22, 168, 20, 28, mix(P.wood, P.cream, 0.4), { sw: 1 }) + rect(153 + i * 22, 172, 14, 10, r.pick([P.red, P.blue, P.green, P.yellow]), { sw: 0.8, rx: 3 });
  c.noTint = true; // lit by the ceiling tubes at every hour; only the windows go dark
  s += rect(80, 2, 120, 6, '#fffbe6', { rx: 3 }) + rect(240, 2, 120, 6, '#fffbe6', { rx: 3 });
  // desks: chair under the student, desk to the right
  const desk = (x, y, S, top) => {
    let t = rect(x + 10 * S, y - 50 * S, 40 * S, 5 * S, mix(P.wood, P.cream, 0.3), { sw: 1.2 }) + capsule([[x + 14 * S, y - 46 * S], [x + 14 * S, y]], 2 * S, P.steel) + capsule([[x + 46 * S, y - 46 * S], [x + 46 * S, y]], 2 * S, P.steel);
    if (top) t += prop(top, x + 32 * S, y - 50 * S, S * 0.9);
    return t;
  };
  const chair = (x, y, S, col) => rect(x - 10 * S, y - 33 * S, 18 * S, 4 * S, col, { sw: 1, rx: 1 }) + capsule([[x - 9 * S, y - 31 * S], [x - 9 * S, y]], 1.6 * S, P.steel) + capsule([[x + 6 * S, y - 31 * S], [x + 6 * S, y]], 1.6 * S, P.steel) + rect(x - 14 * S, y - 58 * S, 5 * S, 24 * S, col, { sw: 1, rx: 1.5 });
  const seatKid = (L, x, y, S, top) => chair(x, y, S, r.pick([P.blue, P.orange, P.green, P.red])) + person(L, { x, y, s: S / 0.62, pose: 'sit', face: 1, arm: r.pick(['fwd', 'fwd', 'up']), arm2: 'fwd' }) + desk(x, y, S, top);
  // the teacher, at the board (unless the hero is the one at the front)
  const front = !young && (o.staff ? pose !== 'bend' && pose !== 'crouch' : pose !== 'sit' && pose !== 'bend' && pose !== 'crouch');
  if (!front) s += person(c.extra(r.pick(['f', 'm', 'f'])), { x: 324, y: 232, s: 1.3, face: -1, arm: r.pick(['up', 'fwd']), carry: r.chance(0.4) ? 'book' : null });
  // the back row and the front row
  const back = [60, 140, 220].slice(0, [1, 2, 3, 3][n]);
  for (const x of back) s += seatKid(c.extra('child'), x, 246, 0.85, r.pick([null, 'notebook', 'book']));
  let kids = kidsOf(c).map(k => k.look);
  const heroKid = young;
  const frontRow = [40, 150, 260];
  let hero_ = '';
  if (heroKid) {
    const hx = 150, carry = o.prop && !['chair', 'backpack'].includes(o.prop) ? o.prop : 'notebook';
    if (n >= 2) s += seatKid(kids.shift() || c.extra('child'), 30, 300, 1.15, 'notebook');
    hero_ += chair(hx, 300, 1.25, P.orange) + person(hero, { x: hx, y: 300, s: 1.25 / 0.62 * (hero.age === 'teen' ? 0.7 : 1), pose: 'sit', face: 1, arm: pose === 'reach' ? 'up' : 'fwd', arm2: 'fwd' }) + desk(hx, 300, 1.25, carry);
    if (o.prop === 'backpack') hero_ += prop('backpack', hx - 30, 300, 1.4);
    if (kids.length || n >= 3) hero_ += seatKid(kids.shift() || c.extra('child'), 300, 300, 1.15, 'pen');
    s += hero_;
  } else if (front) {
    for (const x of frontRow.slice(0, [0, 1, 2, 2][n])) s += seatKid(kids.shift() || c.extra('child'), x === 150 ? 40 : x - 20, 300, 1.15, 'notebook');
    const hx = 300, carry = o.prop && o.prop !== 'chair' ? o.prop : null;
    if (pose === 'sit' || pose === 'lie') {
      s += chair(hx + 20, 270, 1.4, P.dark) + person(hero, { x: hx + 20, y: 270, s: 1.6, pose: 'sit', face: -1, arm: 'fwd', arm2: 'fwd' });
      s += rect(hx - 60, 270 - 52 * 1.4, 64, 7, P.wood, { sw: 1.3 }) + rect(hx - 56, 270 - 45 * 1.4, 56, 45 * 1.4, mix(P.wood, P.dark, 0.25), { sw: 1.3 });
      s += prop(carry || r.pick(['mug', 'book', 'laptop']), hx - 22, 270 - 52 * 1.4, 1.3) + prop('notebook', hx - 46, 270 - 52 * 1.4, 1.2);
    } else s += person(hero, { x: hx, y: 270, s: 1.65, pose: pose === 'walk' ? 'walk' : pose === 'lean' ? 'lean' : 'stand', face: -1, arm: carry ? 'fwd' : 'out', arm2: pose === 'reach' || o.staff ? 'up' : 'down', carry });
    if (o.prop === 'chair') s += prop('chair', hx - 40, 272, 1.4);
    kids.forEach((k, j) => { s += person(k, { x: hx - 60 - j * 30, y: 276, s: 1.55, face: 1, arm: 'out' }); });
    const inf = infantOf(c);
    if (inf) s += baby(inf.look, hx - 8, 270 - 62 * 1.65, 1.5);
  } else {
    // a grown-up beside a child's desk: sitting on the little chair or bending over the work
    const kx = 150, k = kids.shift() || c.extra('child');
    if (n >= 1) s += seatKid(c.extra('child'), 30, 300, 1.15, 'notebook');
    s += seatKid(k, kx, 300, 1.25, o.prop === 'pen' ? 'notebook' : null);
    const carry = o.prop && !['chair'].includes(o.prop) ? o.prop : null;
    if (pose === 'sit') s += chair(kx + 110, 300, 1.25, P.blue) + person(hero, { x: kx + 110, y: 300, s: 1.5, pose: 'sit', face: -1, arm: 'fwd', carry });
    else s += person(hero, { x: kx + 104, y: 298, s: 1.65, pose: pose === 'crouch' ? 'crouch' : 'bend', face: -1, arm: 'fwd', arm2: 'hang', carry });
  }
  if (c.dark) s += '';
  return s;
}

// ---- library ---------------------------------------------------------------
const SPINES = [P.red, P.navy, P.green, P.mustard, P.plum, P.teal, P.cream, P.rust, P.slate, P.blue, P.sand, P.dark];
// a bookcase face with rows of spines
function books(c, x, y, w, h, rows) {
  const r = c.r, rh = h / rows;
  let s = rect(x, y, w, h, mix(P.wood, P.dark, 0.25), { sw: 1.3 });
  for (let i = 0; i < rows; i++) {
    const sy = y + i * rh;
    for (let bx = x + 3; bx < x + w - 4;) {
      const bw = r.range(2.4, 5.5) * (rh / 22), bh = rh * r.range(0.62, 0.86);
      if (r.chance(0.06)) { bx += bw * 2; continue; }
      s += rect(bx, sy + rh - 2 - bh, bw, bh, r.pick(SPINES), { sw: 0.6 });
      bx += bw + 0.3;
    }
    s += rect(x, sy + rh - 2.5, w, 2.5, mix(P.wood, P.cream, 0.2), { sw: 0.8 });
  }
  return s;
}
// the green banker's lamp on a table top at (x,y)
function bankLamp(c, x, y, s = 1) {
  let t = scaled(x, y, s, () => rect(-7, -2, 14, 2, P.mustard, { sw: 0.9 }) + line(0, -2, 0, -14, { sw: 1.4 }) + line(0, -14, 4, -14, { sw: 1 }));
  const shadeL = scaled(x, y, s, () => path('M-10 -12L-8 -18Q0 -21 8 -18L10 -12Z', mix(P.green, P.dark, 0.25), { sw: 1 }) + rect(-9, -12.5, 18, 1.5, P.glow, { sw: 0 }));
  if (c.dark || c.r.chance(0.6)) { c.lit(shadeL); pool(c, x, y - 4 * s, 34 * s, 10 * s, P.glow, 0.4); } else t += shadeL;
  return t;
}
function library(c) {
  const { r, o, hero } = c, n = crowdOf(c), pose = o.pose || 'sit', staff = !!o.staff;
  c.noTint = true; // lit inside at every hour; the windows show the time
  const wall = r.pick([mix(P.cream, P.sand, 0.5), mix(P.cream, P.sage, 0.3), mix(P.white, P.gray, 0.3)]);
  let s = rect(0, 0, 400, 300, wall, { sw: 0 });
  // a tall arched window at the back, shelves either side
  const ax = 200;
  const arch = `M${ax - 34} 160V48Q${ax} 8 ${ax + 34} 48V160Z`;
  s += rect(ax - 42, 18, 84, 148, mix(P.wood, P.cream, 0.3), { sw: 1.3 });
  s += c.clip(path(arch, '#fff', { sw: 0 }), c.dark ? rect(ax - 40, 0, 80, 170, mix(P.navy, P.slate, 0.25), { sw: 0 }) : sky(c, ax - 40, 0, 80, 170));
  s += path(arch, 'none', { sw: 1.5 }) + line(ax, 22, ax, 160, { sw: 1.2 }) + line(ax - 34, 100, ax + 34, 100, { sw: 1.2 }) + line(ax - 34, 60, ax + 34, 60, { sw: 1 });
  s += books(c, -4, 20, ax - 50, 176, 6) + books(c, ax + 46, 20, 360 - ax, 176, 6);
  s += rect(-4, 12, 410, 10, mix(P.wood, P.dark, 0.1), { sw: 1.2 });
  // signs and the flyer board
  s += rect(60, 30, 48, 12, P.white, { sw: 0.9 }) + text(84, 38.5, r.pick(['FICTION A–F', 'BIOGRAPHY', '900 HISTORY', 'NEW BOOKS']), { size: 5.5 });
  s += rect(282, 30, 48, 12, P.white, { sw: 0.9 }) + text(306, 38.5, r.pick(['REFERENCE', 'LARGE PRINT', 'ESPAÑOL', '中文 BOOKS']), { size: 5.5 });
  s += rect(ax - 30, 168, 60, 26, P.cork || mix(P.wood, P.sand, 0.5), { sw: 1.1 });
  for (let i = 0; i < 4; i++) s += rect(ax - 27 + i * 14, 171 + (i % 2) * 3, 11, 15, r.pick([P.yellow, P.white, P.sky, P.rose]), { sw: 0.6 });
  s += text(ax, 165, r.pick(['FREE ESOL CLASSES', 'TAX HELP SATURDAYS', 'STORY TIME 11AM', 'JOB SEARCH HELP']), { size: 4.6 });
  // floor
  s += rect(0, 196, 400, 104, mix(P.wood, P.sand, 0.45), { sw: 0 }) + line(0, 196, 400, 196) + shade(0, 196, 400, 104, 'planks', 0.5);
  // a ceiling light band
  // back table with readers, the desk at the right
  const backTable = (x, y, w) => rect(x - w / 2, y - 40, w, 5, P.wood, { sw: 1.2 }) + rect(x - w / 2 + 4, y - 35, 4, 35, P.woodDark, { sw: 1 }) + rect(x + w / 2 - 8, y - 35, 4, 35, P.woodDark, { sw: 1 });
  let mid = '';
  const midN = [1, 2, 3, 4][n];
  const midSeats = [[70, 1], [150, -1], [250, 1], [330, -1]];
  for (let i = 0; i < midN; i++) {
    const [x, f] = midSeats[i], L = c.extra(r.pick(['adult', 'elder', 'teen', 'adult']));
    mid += person(L, { x, y: 236, s: 0.95, pose: 'sit', face: f, arm: 'fwd', arm2: 'fwd' });
  }
  s += mid + backTable(110, 236, 90) + backTable(290, 236, 90);
  for (const [x] of midSeats.slice(0, midN)) s += prop(r.pick(['laptop', 'book', 'notebook', 'newspaper']), x + (x === 70 || x === 250 ? 22 : -22), 196, 0.95);
  s += bankLamp(c, 110, 196, 0.9) + bankLamp(c, 290, 196, 0.9);
  // the foreground reading table, front view
  const ty = 314, hs = 1.9, top = ty - 46 * hs;
  const table = rect(40, top, 320, 7, mix(P.wood, P.dark, 0.1), { sw: 1.4 }) + rect(46, top + 7, 308, 14, mix(P.wood, P.dark, 0.3), { sw: 1.2 }) + rect(52, top + 21, 10, 90, P.woodDark, { sw: 1.2 }) + rect(338, top + 21, 10, 90, P.woodDark, { sw: 1.2 });
  const kids = kidsOf(c).map(k => k.look), carry = o.prop;
  const heroAtTable = !staff && (pose === 'sit' || pose === 'lie' || pose === 'bend' || pose === 'lean');
  const slots = [104, 200, 296];
  const hx = heroAtTable ? r.pick([150, 200, 250]) : -99;
  let sitters = '', onTop = '';
  const others = [];
  if (heroAtTable) kids.forEach((L, j) => others.push([hx + (j % 2 ? -1 : 1) * 80 * (1 + (j >> 1)), L, true]));
  const extraN = [0, 1, 1, 2][n];
  for (let i = 0; i < extraN; i++) { const x = r.pick(slots.filter(x => Math.abs(x - hx) > 60 && !others.some(q => Math.abs(q[0] - x) < 60))); if (x != null) others.push([x, c.extra(), false]); }
  for (const [x, L] of others) {
    if (x < 70 || x > 330 || !heroAtTable) continue;
    const it = r.pick(['book', 'laptop', 'notebook', 'newspaper', 'phone']);
    const held = it === 'newspaper' || it === 'phone';
    sitters += person(L, { x, y: ty, s: hs, pose: 'sit', face: 0, arm: 'fwd', arm2: 'fwd', carry: held ? it : null });
    if (!held) onTop += prop(it, x, top, hs * 0.8);
  }
  if (heroAtTable) {
    const held = ['newspaper', 'phone', 'form', 'book', 'coffee'].includes(carry);
    sitters += person(hero, { x: hx, y: ty, s: hs, pose: 'sit', face: 0, arm: 'fwd', arm2: 'fwd', carry: held ? carry : null });
    if (carry && !held) onTop += prop(carry, hx, top, hs * 0.8);
    if (carry === 'form' || carry === 'notebook') onTop += prop('pen', hx + 14, top, hs);
    const inf = infantOf(c);
    if (inf) sitters += baby(inf.look, hx, ty - 46 * hs, hs * 0.95);
  }
  if (heroAtTable) s += sitters + table + onTop + bankLamp(c, hx < 200 ? hx + 50 : hx - 50, top, 1.6);
  // standing heroes: browsing the stacks, or the librarian with the cart or at the desk
  if (!heroAtTable) {
    if (staff && (pose === 'walk' || pose === 'stand' || pose === 'reach')) {
      // book cart
      const cx2 = 250, cy = 298, k = 1.45;
      const cart = scaled(cx2, cy, k, () => books(c, -28, -84, 56, 22, 1).replace(/^<rect[^>]*>/, '') + books(c, -28, -56, 56, 22, 1).replace(/^<rect[^>]*>/, '')
        + rect(-30, -62, 60, 4, P.steel, { sw: 1.2 }) + rect(-30, -34, 60, 4, P.steel, { sw: 1.2 }) + capsule([[-30, -66], [-30, -6]], 2.4, P.steel) + capsule([[30, -66], [30, -6]], 2.4, P.steel)
        + circle(-24, -3, 4, P.dark, { sw: 1 }) + circle(24, -3, 4, P.dark, { sw: 1 }));
      s += person(hero, { x: cx2 - 66, y: 296, s: 1.75, pose: pose === 'walk' ? 'walk' : 'stand', face: 1, arm: 'push', arm2: pose === 'reach' ? 'up' : 'push' }) + cart;
      if (carry && carry !== 'keys') s += prop(carry, cx2, cy - 66 * k, 1.4);
    } else if (staff) {
      // circulation desk
      s += party(c, 238, 284, 1.7, { pose: 'stand', face: -1, arm: 'fwd', arm2: 'fwd', carry: carry || null });
      s += rect(150, 210, 250, 12, mix(P.wood, P.cream, 0.2), { sw: 1.4 }) + rect(156, 222, 244, 78, mix(P.wood, P.dark, 0.2), { sw: 1.3 }) + shade(156, 222, 244, 78, 'vlines', 0.4);
      s += rect(300, 186, 30, 24, P.dark, { sw: 1.1 }) + rect(303, 189, 24, 17, c.dark ? P.glow : P.sky, { sw: 0.8 }) + prop('book', 200, 210, 1.3) + prop('book', 216, 210, 1.3) + rect(170, 228, 50, 14, P.white, { sw: 0.8 }) + text(195, 238, 'RETURNS', { size: 6 });
    } else {
      // browsing the stacks: a foreground bookcase at the left
      s += books(c, -10, 40, 100, 260, 8);
      s += party(c, 150, 294, 1.75, { pose: pose === 'walk' ? 'walk' : 'stand', face: -1, arm: pose === 'reach' || pose === 'stand' ? 'up' : undefined, carry: carry || null });
      if (n >= 1) s += person(c.extra(), { x: 300, y: 290, s: 1.6, pose: 'sit', face: 0, arm: 'fwd', arm2: 'fwd', carry: 'book' }) + rect(250, 290 - 46 * 1.6, 150, 7, mix(P.wood, P.dark, 0.1), { sw: 1.4 }) + rect(256, 290 - 46 * 1.6 + 7, 150, 14, mix(P.wood, P.dark, 0.3), { sw: 1.2 });
    }
  }
  s += rect(330, 60, 46, 14, P.white, { sw: 1 }) + text(353, 70, 'QUIET PLEASE', { size: 5 });
  return s;
}

// ---- worship ---------------------------------------------------------------
// Seen from behind the congregation. Rows recede: [floor y, scale] from back to front.
const ROWS = [[196, 0.8], [222, 1.0], [254, 1.25], [296, 1.6]];
// someone sitting on the floor, seen from behind: the body above the floor, soles showing
function floorSit(c, L, x, y, s, face = 2) {
  const body = person(L, { x, y: y + 28 * s, s, pose: 'sit', face, arm: 'lap', arm2: 'lap' });
  const sc = s * (L.age === 'child' ? 0.62 : 1);
  return ellipse(x, y - 2 * sc, 15 * sc, 4 * sc, L.bot, { sw: 1.1 }) + c.clip(rect(x - 40 * s, y - 120 * s, 80 * s, 120 * s - 3 * sc, '#fff', { sw: 0 }), body)
    + ellipse(x - 6 * sc, y - 2 * sc, 3.2 * sc, 2 * sc, L.skin, { sw: 0.9 }) + ellipse(x + 6 * sc, y - 2 * sc, 3.2 * sc, 2 * sc, L.skin, { sw: 0.9 });
}
// a prayer shawl over a seated or standing back-view figure
const tallit = (x, y, s, sit) => scaled(x, y, s, () => { const dy = sit ? 16 : 0; return rect(-12, -82 + dy, 24, 26, P.white, { rx: 4, sw: 1.1 }) + line(-12, -62 + dy, 12, -62 + dy, { sw: 1.6, stroke: P.navy }) + line(-12, -59 + dy, 12, -59 + dy, { sw: 1.6, stroke: P.navy }); });
// a congregant from the code: covered heads where custom has it
function congregant(c, kind, code) {
  const L = c.extra(code);
  if (kind === 'mosque' && L.g === 'f') L.hair = 'hijab';
  if (kind === 'mosque' && L.g !== 'f' && c.r.chance(0.5)) L.hair = 'kufi';
  if (kind === 'synagogue' && L.g !== 'f' && L.age !== 'child') L.hair = 'kippah';
  if (kind === 'synagogue' && L.g === 'f' && c.r.chance(0.4)) L.hair = 'hat';
  if (kind === 'temple' && L.g === 'f' && c.r.chance(0.3)) L.hair = 'wrap';
  return L;
}
function worship(c) {
  const kind = kindOf(c, ['church', 'mosque', 'synagogue', 'temple']);
  c.noTint = true; // lamps inside; the windows tell the hour
  return { church: wsChurch, mosque: wsMosque, synagogue: wsShul, temple: wsTemple }[kind](c, kind);
}
// tall arched window; stained glass in plain geometric panes
function archWin(c, x, y, w, h, glass) {
  const d = `M${x} ${y + h}V${y + w / 2}A${w / 2} ${w / 2} 0 0 1 ${x + w} ${y + w / 2}V${y + h}Z`;
  let s = path(d, c.dark ? mix(P.navy, P.slate, 0.3) : P.sky, { sw: 1.4 });
  if (glass) {
    let panes = '';
    for (let py = y; py < y + h; py += 12) for (let px = x; px < x + w; px += w / 3) panes += rect(px, py, w / 3, 12, c.r.pick(glass), { sw: 0.6, op: c.dark ? 0.35 : 0.85 });
    s += c.clip(path(d, '#fff', { sw: 0 }), panes);
  }
  return s + path(d, 'none', { sw: 1.5 }) + line(x + w / 2, y + 4, x + w / 2, y + h, { sw: 0.9 });
}
// who sits where: fills rows with congregants, puts the hero (and companions) in row hr at x hx
function congregation(c, kind, o) {
  const r = c.r, n = crowdOf(c), per = [[1, 1, 1, 0], [2, 2, 1, 1], [3, 3, 2, 1], [4, 4, 3, 2]][n];
  const rows = ROWS.map(() => []);
  for (let i = 0; i < 4; i++) {
    const xs = o.xs[i].slice();
    for (let k = 0; k < per[i] && xs.length; k++) {
      const x = xs.splice(r.int(0, xs.length - 1), 1)[0];
      if (o.taken && o.taken(i, x)) continue;
      const g = c.hero.g === 'f' ? 'f' : 'm', pews = kind === 'church' || kind === 'synagogue';
      const codes = kind === 'mosque' ? [g, g, g + '-elder', g + '-teen', pews ? g : g + '-child'] : ['f', 'm', 'f-elder', 'm-elder', 'adult', pews ? 'teen' : 'child', 'm', 'f'];
      rows[i].push([x, congregant(c, kind, r.pick(codes))]);
    }
  }
  return rows;
}

// pew backs in front of a row at floor y: a backrest band, end panels at the aisle, legs
function pews(y, sc, banks, legs) {
  const top = y - 40 * sc, h = 12 * sc, wood = mix(P.woodDark, P.wood, 0.4), dk = mix(P.woodDark, P.dark, 0.2);
  let t = '';
  for (const [x0, x1] of banks) {
    t += rect(x0, top, x1 - x0, h, wood, { sw: 1.3 }) + line(x0, top + 4 * sc, x1, top + 4 * sc, { sw: 0.8, op: 0.4 }) + rect(x0, top + h, x1 - x0, y - top - h + 5 * sc, dk, { sw: 1 }) + line(x0, top + h + 6 * sc, x1, top + h + 6 * sc, { sw: 0.8, op: 0.4 });
    for (const ex of [x0, x1]) if (ex > 0 && ex < 400) t += rect(ex - 4 * sc, top - 6 * sc, 8 * sc, y - top + 11 * sc, dk, { sw: 1.2, rx: 2 });
  }
  return t;
}
function wsChurch(c, kind) {
  const { r, o, hero } = c, pose = o.pose || 'sit';
  const wall = r.pick([mix(P.cream, P.white, 0.4), mix(P.sand, P.cream, 0.5), mix(P.cream, P.sky, 0.25)]);
  const glass = [P.blue, P.red, P.yellow, P.teal, P.mustard, P.sky, P.plum];
  let s = rect(0, 0, 400, 300, wall, { sw: 0 });
  // the far wall: tall windows, a plain cross, the sanctuary step, altar and pulpit
  s += archWin(c, 22, 20, 40, 130, glass) + archWin(c, 338, 20, 40, 130, glass);
  s += archWin(c, 96, 30, 30, 104, glass) + archWin(c, 274, 30, 30, 104, glass);
  s += rect(150, 24, 100, 140, mix(wall, P.wood, 0.25), { sw: 1.2 }) + path('M150 164V60A50 40 0 0 1 250 60V164Z', mix(P.rose, wall, 0.5), { sw: 1.3 });
  s += rect(196, 48, 8, 62, P.wood, { sw: 1.2 }) + rect(182, 62, 36, 8, P.wood, { sw: 1.2 });
  s += rect(0, 164, 400, 14, mix(P.wood, P.dark, 0.2), { sw: 1.2 }) + rect(0, 178, 400, 122, mix(P.wood, P.sand, 0.4), { sw: 0 }) + line(0, 178, 400, 178);
  s += rect(160, 128, 80, 36, P.white, { sw: 1.2 }) + rect(160, 128, 80, 6, P.white, { sw: 1.1 }) + rect(194, 134, 12, 30, P.red, { sw: 0.8 });
  for (const x of [170, 230]) { s += rect(x - 2, 114, 4, 14, P.cream, { sw: 0.9 }); const fl = ellipse(x, 110, 2.2, 4, P.glow, { sw: 0.7 }); s += c.dark || c.dim ? '' : fl; c.lit(fl); }
  s += prop('flowers', 148, 164, 1.1) + prop('flowers', 252, 164, 1.1);
  s += path('M296 164l6 -40h40l6 40Z', P.woodDark, { sw: 1.3 }) + rect(296, 118, 52, 8, P.wood, { sw: 1.2 }) + rect(306, 132, 32, 18, P.red, { sw: 0.9, op: 0.8 });
  // hymn board
  s += rect(60, 158 - 50, 26, 40, P.woodDark, { sw: 1.1 });
  for (let i = 0; i < 3; i++) s += rect(63, 112 + i * 12, 20, 9, P.cream, { sw: 0.6 }) + text(73, 119 + i * 12, String(r.int(12, 640)), { size: 6.5 });
  // red carpet up the aisle
  s += poly([[186, 178], [214, 178], [250, 300], [150, 300]], mix(P.red, P.dark, 0.2), { sw: 1.1 });
  // pews: two banks either side of the aisle, a person sits behind each pew back
  const xs = [[40, 80, 120, 160, 240, 280, 320, 360], [30, 80, 130, 270, 320, 370], [20, 80, 136, 264, 320, 380], [40, 112, 288, 360]];
  const hr = pose === 'sit' || pose === 'stand' || pose === 'reach' || pose === 'lie' ? 3 : -1, side = r.pick([-1, 1]);
  const hx = hr >= 0 ? (side < 0 ? 120 : 280) : 0;
  const kids = kidsOf(c), petsN = 0;
  const near = (i, x) => i === hr && Math.abs(x - hx) < 40 + kids.length * 34;
  const rows = congregation(c, kind, { xs, taken: near });
  ROWS.forEach(([y, sc], i) => {
    let row = '';
    for (const [x, L] of rows[i]) row += person(L, { x, y, s: sc, pose: 'sit', face: 2, arm: 'lap', arm2: 'lap' });
    if (i === hr) {
      kids.forEach((k, j) => { const small = k.kind === 'child'; row += person(k.look, { x: hx + (side < 0 ? -1 : 1) * (j % 2 ? -1 : 1) * 34 * sc * (1 + (j >> 1)), y, s: sc, pose: small ? 'stand' : 'sit', face: 2 }); });
      const up = (pose !== 'sit' && pose !== 'lie') || hero.age === 'child';
      row += person(hero, { x: hx, y: up ? y + 2 : y, s: sc, pose: up ? 'stand' : 'sit', face: 2, arm: o.prop || up ? 'fwd' : 'lap', arm2: up ? 'fwd' : 'lap', carry: o.prop && o.prop !== 'chair' ? o.prop : null });
      const inf = infantOf(c);
      if (inf) row = baby(inf.look, hx - 7 * sc, y - (up ? 80 : 64) * sc, sc * 0.9) + row;
    }
    // pew back in front of this row: two benches with ends
    row += pews(y, sc, [[-10, 182 - (3 - i) * 4 - (i * 10)], [218 + (3 - i) * 4 + i * 10, 410]]);
    s += row;
  });
  // standing or walking heroes: up the aisle, or at the candle stand
  if (hr < 0) {
    if (pose === 'bend' || pose === 'crouch' || o.prop === 'candle') {
      const vx = 330;
      s += rect(vx - 40, 226, 80, 8, mix(P.wood, P.dark, 0.3), { sw: 1.2 }) + rect(vx - 36, 234, 6, 60, P.woodDark, { sw: 1 }) + rect(vx + 30, 234, 6, 60, P.woodDark, { sw: 1 });
      for (let i = 0; i < 7; i++) { const x = vx - 32 + i * 10, fl = ellipse(x, 214, 1.6, 3, P.glow, { sw: 0.6 }); s += rect(x - 3, 218, 6, 8, P.red, { sw: 0.7, op: 0.9 }); if (i % 2 || i === 3) c.lit(fl); }
      pool(c, vx, 216, 50, 14, P.glow, 0.35);
      s += party(c, vx - 70, 296, 1.65, { pose: pose === 'crouch' ? 'crouch' : 'bend', face: 1, arm: 'fwd', arm2: 'hang', carry: o.prop === 'candle' ? 'candle' : o.prop && o.prop !== 'chair' ? o.prop : null });
    } else {
      s += party(c, 200, 292, 1.6, { pose: pose === 'walk' ? 'walk' : 'stand', face: 2, carry: o.prop && o.prop !== 'chair' ? o.prop : null });
    }
  }
  return s;
}

function wsMosque(c, kind) {
  const { r, o, hero } = c, pose = o.pose || 'stand';
  const wall = r.pick([P.white, mix(P.cream, P.white, 0.5), mix(P.sea, P.white, 0.7)]);
  const rug = r.pick([mix(P.red, P.dark, 0.15), mix(P.green, P.dark, 0.2), mix(P.teal, P.dark, 0.2), mix(P.navy, P.blue, 0.3)]);
  let s = rect(0, 0, 400, 300, wall, { sw: 0 });
  // the qibla wall: tiled band, mihrab niche, minbar steps, prayer-times board, clock
  s += rect(0, 120, 400, 52, mix(P.teal, P.white, 0.55), { sw: 1 }) + shade(0, 120, 400, 52, 'tile', 0.6);
  const mx = 200;
  s += path(`M${mx - 40} 172V74Q${mx - 40} 30 ${mx} 16Q${mx + 40} 30 ${mx + 40} 74V172Z`, mix(P.mustard, P.white, 0.4), { sw: 1.5 });
  s += path(`M${mx - 30} 172V80Q${mx - 30} 44 ${mx} 32Q${mx + 30} 44 ${mx + 30} 80V172Z`, mix(P.teal, P.navy, 0.35), { sw: 1.3 });
  s += path(`M${mx - 22} 172V88Q${mx - 22} 60 ${mx} 50Q${mx + 22} 60 ${mx + 22} 88V172Z`, mix(P.teal, P.white, 0.3), { sw: 1 }) + shade(mx - 22, 50, 44, 122, 'dots', 0.4);
  // minbar: stairs up to a little canopy
  const bx = 268;
  s += poly([[bx, 172], [bx, 150], [bx + 44, 104], [bx + 60, 104], [bx + 60, 172]], mix(P.wood, P.dark, 0.1), { sw: 1.3 });
  for (let i = 0; i < 5; i++) s += line(bx + i * 9, 150 - i * 9.2, bx + i * 9 + 9, 150 - i * 9.2, { sw: 1 });
  s += rect(bx + 44, 70, 3, 34, P.wood, { sw: 0.9 }) + rect(bx + 57, 70, 3, 34, P.wood, { sw: 0.9 }) + path(`M${bx + 42} 72Q${bx + 52} 54 ${bx + 62} 72Z`, P.mustard, { sw: 1 });
  // prayer timetable and clock
  s += rect(60, 30, 70, 64, P.dark, { sw: 1.3 });
  for (let i = 0; i < 6; i++) { s += rect(64, 34 + i * 10, 30, 8, P.dark, { sw: 0 }) + line(66, 38 + i * 10, 88, 38 + i * 10, { sw: 1.4, stroke: P.glow, op: 0.8 }); const t = text(112, 40.5 + i * 10, `${[5, 1, 4, 6, 8, 1][i]}:${String(r.int(0, 59)).padStart(2, '0')}`, { size: 6.5, fill: '#ff7a5a', font: 'Helvetica,Arial,sans-serif' }); c.dark ? c.lit(t) : (s += t); }
  s += circle(345, 50, 14, P.white, { sw: 1.3 }) + line(345, 50, 345, 41, { sw: 1.2 }) + line(345, 50, 352, 53, { sw: 1.2 });
  // carpet with the rows marked out: a line and a band of small arches for each row
  s += rect(0, 172, 400, 128, rug, { sw: 0 }) + line(0, 172, 400, 172);
  for (const [y, sc] of ROWS) {
    const ly = y - 6 * sc;
    let d = '';
    for (let x = -10; x < 410; x += 26 * sc) d += `M${x} ${ly}v${-8 * sc}q${13 * sc} ${-10 * sc} ${26 * sc} 0v${8 * sc}`;
    s += path(d, 'none', { sw: 1, stroke: mix(rug, P.white, 0.45) }) + line(0, ly, 400, ly, { sw: 1.4, stroke: mix(rug, P.mustard, 0.6) });
  }
  // shoe shelf by the door at the left, shoes in the cubbies
  const sh = (x, y) => {
    let t = rect(x, y - 70, 64, 70, mix(P.wood, P.cream, 0.2), { sw: 1.3 });
    for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) { const cx = x + 4 + i * 20, cy = y - 66 + j * 22; t += rect(cx, cy, 18, 20, mix(P.wood, P.dark, 0.4), { sw: 0.9 }); if (r.chance(0.7)) t += prop('shoes', cx + 9, cy + 19, 0.9); }
    return t;
  };
  // rows of worshippers, shoulder to shoulder, all facing the qibla
  const prostrate = pose === 'sit' || pose === 'lie' || pose === 'crouch';
  const xs = [[110, 140, 170, 200, 230, 260, 290], [90, 128, 166, 204, 242, 280, 318], [70, 118, 166, 214, 262, 310], [70, 120, 280, 330]];
  const special = o.prop === 'shoes' || o.prop === 'broom';
  const hr = special ? -1 : 3, hx = 200, kids = kidsOf(c);
  const rows = congregation(c, kind, { xs, taken: (i, x) => i === hr && Math.abs(x - hx) < 30 + kids.length * 48 });
  // whole rows share a posture
  const rowPose = rows.map((_, i) => (i === hr ? (prostrate ? 'sit' : pose === 'bend' ? 'bend' : 'stand') : r.pick(['stand', 'stand', 'sit'])));
  const fig = (L, x, y, sc, p) => (p === 'sit' ? floorSit(c, L, x, y, sc) : p === 'bend' ? person(L, { x, y, s: sc, pose: 'bend', face: 1, arm: 'hang', arm2: 'hang' }) : person(L, { x, y, s: sc, face: 2, arm: r.chance(0.5) ? 'fwd' : 'down', arm2: r.chance(0.5) ? 'fwd' : 'down' }));
  ROWS.forEach(([y, sc], i) => {
    let row = '';
    for (const [x, L] of rows[i]) row += fig(L, x, y, sc, rowPose[i]);
    if (i === hr) {
      kids.forEach((k, j) => { const L = { ...k.look }; if (L.g === 'f' && L.age !== 'child') L.hair = 'hijab'; row += fig(L, hx + (j % 2 ? -1 : 1) * 48 * sc * (1 + (j >> 1)), y, sc, rowPose[i]); });
      row += fig(hero, hx, y, sc, rowPose[i]);
    }
    s += row;
  });
  if (special) {
    s += sh(10, 296);
    if (o.prop === 'shoes') s += party(c, 120, 296, 1.65, { pose: pose === 'bend' || pose === 'crouch' ? pose : 'stand', face: -1, arm: 'fwd', carry: 'shoes' });
    else s += party(c, 260, 296, 1.65, { pose: 'bend', face: -1, arm: 'low', arm2: 'low', carry: 'broom' });
  } else s += c.clip(rect(0, 0, 60, 300, '#fff', { sw: 0 }), sh(-20, 296));
  return s;
}

function wsShul(c, kind) {
  const { r, o, hero } = c, pose = o.pose || r.pick(['sit', 'stand']);
  const wall = r.pick([mix(P.cream, P.sand, 0.4), mix(P.white, P.sky, 0.25), mix(P.cream, P.white, 0.5)]);
  let s = rect(0, 0, 400, 300, wall, { sw: 0 });
  s += archWin(c, 24, 26, 44, 120, [P.sky, P.blue, P.yellow, P.white]) + archWin(c, 332, 26, 44, 120, [P.sky, P.blue, P.yellow, P.white]);
  // the ark: a wooden cabinet behind a curtain, steps, eternal light above
  const ax = 200, cur = r.pick([P.navy, mix(P.red, P.dark, 0.3), mix(P.plum, P.navy, 0.4)]);
  s += rect(ax - 56, 30, 112, 128, P.woodDark, { sw: 1.4 }) + path(`M${ax - 56} 40Q${ax} 10 ${ax + 56} 40Z`, P.wood, { sw: 1.3 });
  s += rect(ax - 46, 50, 92, 102, cur, { sw: 1.3 }) + rect(ax - 46, 50, 92, 102, 'none', { sw: 1 }) + rect(ax - 40, 56, 80, 90, 'none', { sw: 1.2, stroke: P.mustard });
  // two tablets embroidered on the curtain
  s += path(`M${ax - 15} 104V82q0 -8 7 -8q7 0 7 8V104Z`, 'none', { sw: 1.3, stroke: P.mustard }) + path(`M${ax + 1} 104V82q0 -8 7 -8q7 0 7 8V104Z`, 'none', { sw: 1.3, stroke: P.mustard });
  s += line(ax, 0, ax, 10, { sw: 1 });
  const ner = path(`M${ax - 6} 10h12l-3 9h-6Z`, P.red, { sw: 1 }) + circle(ax, 16, 2, P.glow, { sw: 0 });
  c.lit(ner); pool(c, ax, 16, 14, 10, P.glow, 0.4);
  s += rect(ax - 70, 158, 140, 7, mix(P.wood, P.cream, 0.2), { sw: 1.2 }) + rect(ax - 80, 165, 160, 7, mix(P.wood, P.cream, 0.3), { sw: 1.2 });
  s += rect(0, 172, 400, 128, mix(P.wood, P.sand, 0.5), { sw: 0 }) + line(0, 172, 400, 172) + shade(0, 172, 400, 128, 'planks', 0.45);
  // memorial board with small bulbs
  s += rect(272, 50, 46, 70, P.woodDark, { sw: 1.2 });
  for (let j = 0; j < 6; j++) for (let i = 0; i < 2; i++) { s += rect(276 + i * 21, 54 + j * 11, 18, 8, P.cream, { sw: 0.5 }); if (r.chance(0.3)) c.lit(circle(277 + i * 21, 58 + j * 11, 1.4, P.glow, { sw: 0 })); }
  // the bimah in the middle: a raised platform with a slanted reading table and rail
  const bimah = rect(140, 168, 120, 30, mix(P.wood, P.dark, 0.1), { sw: 1.3 }) + path('M164 168l6 -18h60l6 18Z', P.wood, { sw: 1.2 }) + rect(168, 146, 64, 6, cur, { sw: 1 })
    + line(140, 160, 260, 160, { sw: 1.4 }) + line(140, 160, 140, 198, { sw: 1.4 }) + line(260, 160, 260, 198, { sw: 1.4 });
  s += bimah;
  // benches with a book ledge, people sitting (men in kippot, some in tallitot)
  const xs = [[40, 90, 310, 360], [36, 92, 148, 252, 308, 364], [30, 96, 162, 238, 304, 370], [40, 120, 280, 360]];
  const hr = 3, kids = kidsOf(c), hx = r.pick([170, 230]);
  const rows = congregation(c, kind, { xs, taken: (i, x) => i === hr && Math.abs(x - hx) < 40 + kids.length * 30 });
  const up = pose !== 'sit' && pose !== 'lie';
  if (hero.g !== 'f' && hero.age !== 'child' && !['cap', 'hat', 'beanie', 'hood'].includes(hero.hair)) c.hero = { ...hero, hair: 'kippah' };
  ROWS.forEach(([y, sc], i) => {
    let row = '';
    for (const [x, L] of rows[i]) {
      row += person(L, { x, y: up ? y + 1 : y, s: sc, pose: up ? 'stand' : 'sit', face: 2, arm: 'fwd', arm2: 'fwd' });
      if (L.g === 'm' && L.age !== 'child' && r.chance(0.45)) row += tallit(x, up ? y + 1 : y, sc * (L.age === 'teen' ? 0.9 : 1), !up);
    }
    if (i === hr) {
      kids.forEach((k, j) => { const L = { ...k.look }; if (L.g === 'm' && L.hair !== 'hijab') L.hair = 'kippah'; row += person(L, { x: hx + (j % 2 ? -1 : 1) * 36 * sc * (1 + (j >> 1)), y, s: sc, pose: up || k.kind === 'child' ? 'stand' : 'sit', face: 2 }); });
      row += person(c.hero, { x: hx, y, s: sc, pose: up || hero.age === 'child' ? 'stand' : 'sit', face: 2, arm: 'fwd', arm2: 'fwd', carry: o.prop || (up ? 'book' : null) });
      if (hero.g === 'm' && hero.age === 'adult' && r.chance(0.5)) row += tallit(hx, y, sc, !up);
    }
    row += pews(y, sc, [[-10, 410]], true);
    if (i < 3) for (let k = 0; k < 4; k++) row += prop('book', 60 + k * 90 + r.range(-10, 10), y - 44 * sc, sc * 0.8);
    s += row;
  });
  return s;
}

function wsTemple(c, kind) {
  const { r, o, hero } = c, pose = o.pose || 'sit';
  const wall = r.pick([mix(P.orange, P.cream, 0.7), mix(P.rose, P.cream, 0.6), mix(P.yellow, P.cream, 0.65)]);
  let s = rect(0, 0, 400, 300, wall, { sw: 0 });
  // shrine: a gilded arch over a curtained alcove, garlands of marigolds, bells
  const ax = 200;
  s += rect(ax - 80, 20, 160, 140, mix(P.mustard, P.wood, 0.3), { sw: 1.4 }) + path(`M${ax - 64} 160V70Q${ax - 64} 34 ${ax} 30Q${ax + 64} 34 ${ax + 64} 70V160Z`, mix(P.red, P.dark, 0.35), { sw: 1.3 });
  s += path(`M${ax - 50} 160V80Q${ax - 50} 50 ${ax} 46Q${ax + 50} 50 ${ax + 50} 80V160Z`, mix(P.mustard, P.yellow, 0.4), { sw: 1.2 });
  s += circle(ax, 92, 24, mix(P.yellow, P.white, 0.4), { sw: 1 }) + circle(ax, 92, 16, 'none', { sw: 1, stroke: P.orange });
  let gar = '';
  for (let i = 0; i <= 14; i++) { const t = i / 14, x = ax - 62 + t * 124, y = 38 + Math.sin(t * Math.PI) * 26; gar += circle(x, y, 3.4, i % 2 ? P.orange : P.yellow, { sw: 0.7 }); }
  for (const k of [-1, 1]) for (let i = 0; i < 9; i++) gar += circle(ax + k * 58, 46 + i * 7, 3.2, i % 2 ? P.orange : P.yellow, { sw: 0.7 });
  s += gar;
  for (const bx of [60, 340]) s += line(bx, 0, bx, 40, { sw: 1 }) + path(`M${bx - 8} 54q0 -14 8 -14q8 0 8 14Z`, P.mustard, { sw: 1.1 }) + circle(bx, 56, 2, P.dark, { sw: 0 });
  // the altar step with offerings: fruit, flowers, plates, oil lamps, incense
  s += rect(ax - 110, 150, 220, 22, P.white, { sw: 1.3 }) + rect(ax - 110, 150, 220, 5, mix(P.red, P.orange, 0.4), { sw: 1 });
  for (const px of [ax - 80, ax + 76]) s += prop('plate', px, 150, 1.1) + circle(px - 4, 145, 3.6, P.orange, { sw: 0.8 }) + circle(px + 3, 144, 3.6, P.yellow, { sw: 0.8 }) + circle(px, 141, 3.2, P.green, { sw: 0.8 });
  s += prop('flowers', ax - 40, 150, 0.9) + prop('flowers', ax + 40, 150, 0.9);
  for (const lx of [ax - 60, ax - 20, ax + 20, ax + 60]) { s += path(`M${lx - 6} 146q6 6 12 0Z`, P.mustard, { sw: 0.9 }) + rect(lx - 1, 146, 2, 4, P.mustard, { sw: 0.6 }); const fl = ellipse(lx, 142, 1.8, 3.6, P.glow, { sw: 0.7 }); c.lit(fl); pool(c, lx, 142, 10, 10, P.glow, 0.45); }
  s += line(ax + 96, 150, ax + 92, 128, { sw: 0.8 }) + line(ax + 100, 150, ax + 101, 128, { sw: 0.8 }) + path(`M${ax + 92} 126q-4 -8 2 -14q5 -6 0 -14`, 'none', { sw: 0.8, op: 0.5 });
  // floor: a long mat; shoes left by the wall at the side
  s += rect(0, 172, 400, 128, mix(P.cream, P.gray, 0.4), { sw: 0 }) + line(0, 172, 400, 172) + shade(0, 172, 400, 128, 'tile', 0.4);
  s += rect(40, 184, 320, 116, mix(P.red, P.mustard, 0.35), { sw: 1.2 }) + rect(48, 190, 304, 110, 'none', { sw: 1, stroke: P.yellow });
  for (let i = 0; i < 4; i++) s += prop('shoes', 14 + (i % 2) * 6, 196 + i * 16, 1);
  // people seated on the floor in loose rows; the hero among them, or making an offering
  const xs = [[130, 170, 230, 270], [110, 160, 240, 290], [90, 150, 250, 310], [120, 280]];
  const front = pose === 'bend' || pose === 'stand' || pose === 'reach' || pose === 'walk' || o.prop === 'plate' && pose !== 'sit';
  const hr = front ? -1 : 2, hx = 200, kids = kidsOf(c);
  const rows = congregation(c, kind, { xs, taken: (i, x) => i === hr && Math.abs(x - hx) < 36 + kids.length * 44 });
  ROWS.forEach(([y, sc], i) => {
    let row = '';
    for (const [x, L] of rows[i]) row += floorSit(c, L, x, y, sc);
    if (i === hr) {
      kids.forEach((k, j) => { row += floorSit(c, k.look, hx + (j % 2 ? -1 : 1) * 44 * sc * (1 + (j >> 1)), y, sc); });
      row += floorSit(c, hero, hx, y, sc);
      if (o.prop) row += prop(o.prop, hx + 22 * sc, y, sc * 0.8);
    }
    s += row;
  });
  if (front) s += party(c, 132, 236, 1.25, { pose: pose === 'walk' ? 'walk' : pose === 'bend' ? 'bend' : 'stand', face: 1, arm: 'fwd', arm2: pose === 'bend' ? 'fwd' : 'down', carry: o.prop || (pose === 'bend' ? 'flowers' : null) });
  return s;
}

export const scenes = { park, playground, school, library, worship };
