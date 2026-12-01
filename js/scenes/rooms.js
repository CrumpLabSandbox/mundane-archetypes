// rooms.js — the in-between rooms of a building: the front door, the halls and stairs,
// the window, the elevator. See dev/SCENES.md.
import { P, INK, rect, circle, ellipse, path, poly, line, text, g, capsule, shade, mix, sky, precip, pool, scaled } from '../ink.js';
import { person, head, baby, animal } from '../figure.js';
import { prop, PROPS } from '../props.js';

// ---- shared bits ----------------------------------------------------------
const kindOf = (c, list) => (list.includes(c.o.kind) ? c.o.kind : c.r.pick(list));
const fit = (str, w, max) => Math.max(4, Math.min(max, w / (String(str).length * 0.52 + 0.6)));
function board(x, y, w, h, str, fill = P.white, ink = INK, o = {}) {
  const size = fit(str, w - 4, o.size || h * 0.72);
  return rect(x, y, w, h, fill, { rx: o.rx ?? 1.5, sw: o.sw ?? 1.2 }) + text(x + w / 2, y + h / 2 + size * 0.34, str, { size, fill: ink, ls: o.ls, weight: o.weight });
}
const rot = (deg, cx, cy, inner) => g(inner, { tf: `rotate(${deg} ${cx} ${cy})` });
const grounded = name => !!(name && PROPS[name] && PROPS[name].ground);
const APT = c => `${c.r.int(1, 6)}${c.r.pick(['A', 'B', 'C', 'D', 'E', 'F', 'R', 'L'])}`;
const WALLS = ['#e6dcc0', '#d9dcc8', '#e8d6b8', '#dfe4dc', '#efe3c9', '#d8cdb6'];
const HALLS = [['#d8cfae', '#8a6a4a'], ['#cfd6c4', '#5c6f5c'], ['#e2d2b0', '#7a4f3a'], ['#d6d2c4', '#6d6964'], ['#e4d9bd', '#4f6274']];
const DOORS = ['#6d4a63', '#3b4a63', '#5c6f5c', '#7a5234', '#8d3b2f', '#4a443e', '#5d6b78'];

// companions in a row from x, stepping dir; dogs and cats on the floor
function entourage(c, x, y, s, dir, face) {
  let out = '', i = 0;
  for (const k of c.comp) {
    if (k.kind === 'baby') continue;
    const cx = x + dir * i * 30 * s; i++;
    out += k.look ? person(k.look, { x: cx, y, s, face, arm: 'down' }) : animal(k.kind, cx, y, s * 1.2, k.color, face === -1);
  }
  return out;
}
const chestBaby = (c, x, y, s, f) => { const b = c.comp.find(k => k.kind === 'baby'); return b ? baby(b.look, x + f * 6 * s, y - 62 * s, s) : ''; };
// a prop the hero is not holding, set down on the floor (or on a shelf) beside them
// sky() with its lit windows kept inside the box (they would otherwise spill past the frame)
function skyIn(c, x, y, w, h, o) {
  const q = [], lit = c.lit;
  c.lit = v => { q.push(v); return ''; };
  let out;
  try { out = sky(c, x, y, w, h, o); } finally { c.lit = lit; }
  if (q.length) c.lit(c.clip(rect(x, y, w, h, '#fff', { sw: 0 }), q.join('')));
  return out;
}
// a soft pool of light, three stacked ellipses so the edge falls off
const soft = (c, x, y, rx, ry, op = 0.3, col = P.glow) => { for (const k of [1, 0.82, 0.64, 0.46, 0.3]) pool(c, x, y, rx * k, ry * k, col, op * 0.26); return ''; };
const setDown = (name, x, y, s) => (name ? prop(name, x, y, s) : '');

// A front door seen face on: x,y top-left, w,h. o: { col, side: 'in'|'out', lockSide: -1 left | 1 right, letter }
function frontDoor(c, x, y, w, h, o = {}) {
  const { r } = c, col = o.col || r.pick(DOORS), ls = o.lockSide ?? -1;
  const lx = ls < 0 ? x + 12 : x + w - 12; // lock stile
  let s = rect(x - 8, y - 8, w + 16, h + 8, mix(col, P.white, 0.55), { sw: 1.6 }); // casing
  s += rect(x, y, w, h, col, { sw: 1.8 });
  // the panels: steel fire doors still carry the ghost of panels in the paint
  s += rect(x + 12, y + 14, w - 24, h * 0.36, 'none', { sw: 1, op: 0.55 }) + rect(x + 12, y + h * 0.5, w - 24, h * 0.42, 'none', { sw: 1, op: 0.55 });
  // peephole
  const py = y + h * 0.3;
  s += circle(x + w / 2, py, 3.4, P.mustard, { sw: 1.2 }) + circle(x + w / 2, py, 1.4, o.side === 'in' ? '#e8f0f0' : INK, { sw: 0.6 });
  if (o.side === 'in') s += rect(x + w / 2 - 5, py + 5, 10, 3, P.mustard, { sw: 0.8, rx: 1 });
  // knob + two deadbolts
  const ky = y + h * 0.52;
  if (o.side === 'in') {
    s += rect(lx - 4, ky - 30, 8, 12, P.mustard, { rx: 2, sw: 1.1 }) + rect(lx - 1, ky - 30.5, 2, 13, P.dark, { sw: 0.6, rx: 0.8 }); // thumb-turn, top bolt
    s += rect(lx - 4, ky - 12, 8, 10, P.mustard, { rx: 2, sw: 1.1 }) + rect(lx - 3.5, ky - 8, 7, 2, P.dark, { sw: 0.6, rx: 0.8 });
  } else {
    s += circle(lx, ky - 24, 4.2, P.mustard, { sw: 1.1 }) + rect(lx - 0.7, ky - 26.5, 1.4, 4, INK, { sw: 0 });
    s += circle(lx, ky - 7, 4.2, P.steel, { sw: 1.1 }) + rect(lx - 0.7, ky - 9.5, 1.4, 4, INK, { sw: 0 });
  }
  s += circle(lx, ky + 8, 5.4, P.mustard, { sw: 1.2 }) + circle(lx - 1.4, ky + 6.6, 1.4, P.white, { sw: 0, op: 0.7 }) + rect(lx - 2.5, ky + 13, 5, 3, P.mustard, { sw: 0.8 });
  if (o.side === 'in') {
    // the chain: track on the door, chain looping to the frame
    const cy = y + h * 0.4, tx = lx + ls * -6;
    s += rect(tx - 7, cy - 3, 14, 6, P.steel, { rx: 1.5, sw: 1 }) + line(tx - 5, cy, tx + 5, cy, { sw: 1.4 });
    const fx = ls < 0 ? x - 4 : x + w + 4;
    s += rect(fx - 3, cy - 4, 6, 9, P.steel, { sw: 0.9 }) + line(fx, cy + 4, fx + ls * 2, cy + 22, { sw: 1.8, stroke: P.steel, dash: '2 1.2' }) + circle(fx + ls * 2, cy + 24, 2, P.steel, { sw: 0.8 });
    // the police lock: a steel bar wedged from the door to a plate in the floor
    if (o.fox) s += rect(x + w / 2 - 9, ky - 18, 18, 14, P.steel, { rx: 2, sw: 1.2 }) + circle(x + w / 2, ky - 11, 2.4, P.mustard, { sw: 0.8 })
      + capsule([[x + w / 2 + (ls < 0 ? 6 : -6), ky - 6], [x + w / 2 + (ls < 0 ? 24 : -24), y + h - 2]], 3, P.steel) + rect(x + w / 2 + (ls < 0 ? 18 : -30), y + h - 3, 12, 4, P.dark, { sw: 0.8 });
    // a hook on the back of the door with a bag, and a notice taped up
    if (o.hook) s += rect(x + w / 2 - 3, y + 30, 6, 4, P.steel, { sw: 0.8 }) + path(`M${x + w / 2} ${y + 34}q0 8 5 6`, 'none', { sw: 1.4 })
      + path(`M${x + w / 2 - 12} ${y + 40}L${x + w / 2 + 12} ${y + 40}L${x + w / 2 + 14} ${y + 66}L${x + w / 2 - 14} ${y + 66}Z`, o.hook, { sw: 1.2 })
      + path(`M${x + w / 2 - 6} ${y + 40}Q${x + w / 2} ${y + 30} ${x + w / 2 + 6} ${y + 40}`, 'none', { sw: 1.2 });
  } else {
    // apartment letter, kick plate, door viewer label
    s += board(x + w / 2 - 11, y + 8, 22, 13, o.letter || APT(c), P.mustard, INK, { size: 9, weight: 'bold' });
    s += rect(x + 2, y + h - 18, w - 4, 16, mix(P.mustard, P.steel, 0.4), { sw: 1 }) + line(x + 6, y + h - 10, x + w - 6, y + h - 10, { sw: 0.6, op: 0.4 });
    s += rect(x - 6, y + h * 0.6, 4, 16, P.dark, { sw: 0.6 }) + rect(x + w + 2, y + h * 0.6, 4, 16, P.dark, { sw: 0.6 }); // hinges / frame strike
  }
  return s;
}

// takeout menus slid under the door, fanned on the floor
function menus(r, x, y, n = 3) {
  let s = '';
  for (let i = 0; i < n; i++) {
    const mx = x + i * 13 + r.int(-3, 3), deg = r.int(-14, 14), col = r.pick([P.white, P.yellow, P.pink, '#f6e6a8', P.sky]);
    s += rot(deg, mx, y, poly([[mx - 10, y - 2], [mx + 10, y - 3], [mx + 12, y + 5], [mx - 8, y + 6]], col, { sw: 0.9 })
      + text(mx + 1, y + 3, r.pick(['MENU', 'WOK', 'PIZZA', 'THAI', 'DELI']), { size: 4.2, fill: P.red, weight: 'bold' }));
  }
  return s;
}

// a mat with a pair or two of shoes kicked off on it
function shoeMat(r, x, y, w, h, col) {
  let s = poly([[x + 6, y], [x + w - 6, y], [x + w, y + h], [x, y + h]], col, { sw: 1.2 }) + shade(x + 4, y + 2, w - 8, h - 3, 'vlines', 0.5);
  const pairs = r.int(1, 3);
  for (let i = 0; i < pairs; i++) {
    const sx = x + 14 + i * (w - 28) / Math.max(1, pairs - 0.5), sy = y + h * r.range(0.4, 0.85), sc = r.pick([P.dark, P.white, P.brick, P.navy, P.sand]);
    s += ellipse(sx, sy, 8, 3.4, sc, { sw: 1 }) + ellipse(sx + 7, sy + 2, 8, 3.4, sc, { sw: 1 }) + ellipse(sx - 2, sy - 0.6, 3, 1.4, mix(sc, INK, 0.4), { sw: 0 });
  }
  return s;
}

// ---- doorway --------------------------------------------------------------
// kind: inside (the apartment side of the front door) | outside (in the hall, at one's own door).
// prop steers the action: keys at the lock, bags set down, shoes on the mat, a package in arms.
function doorway(c) {
  const { r, o, hero } = c;
  const kind = kindOf(c, ['inside', 'outside']);
  return kind === 'inside' ? doorIn(c) : doorOut(c);
}

function doorIn(c) {
  const { r, o, hero } = c;
  const wall = r.pick(WALLS), floorC = r.pick([P.wood, '#b88a5e', '#9c7350']), doorC = r.pick(DOORS);
  const DX = 140, DY = 52, DW = 94, DH = 198, FLOOR = 250;
  let s = rect(0, 0, 400, FLOOR, wall, { sw: 0 });
  // crown molding, a smoke detector, a framed photo
  s += rect(0, 0, 400, 14, mix(wall, P.white, 0.45), { sw: 0 }) + line(0, 14, 400, 14, { sw: 1.2 }) + line(0, 18, 400, 18, { sw: 0.8, op: 0.5 });
  s += ellipse(200, 22, 9, 3.4, P.white, { sw: 1 }) + circle(204, 22, 0.9, P.red, { sw: 0 });
  s += rect(30, 40, 34, 26, P.woodDark, { sw: 1.2 }) + rect(34, 44, 26, 18, r.pick([P.sky, P.sage, P.rose]), { sw: 0.8 }) + path('M34 62L44 52L50 57L54 54L60 62Z', P.green, { sw: 0.6 }) + circle(54, 49, 2, P.yellow, { sw: 0.5 });
  // floor: worn parquet strips, a baseboard
  s += rect(0, FLOOR, 400, 50, floorC, { sw: 0 }) + shade(0, FLOOR, 400, 50, 'planks', 0.55) + line(0, FLOOR, 400, FLOOR);
  s += rect(0, FLOOR - 8, 400, 8, mix(wall, P.white, 0.4), { sw: 1.2 });
  // coat hooks at left: a rail of pegs with coats, a scarf, a tote
  s += rect(4, 92, 120, 8, P.woodDark, { sw: 1.2 });
  const coats = r.int(2, 3);
  for (let i = 0; i < coats; i++) {
    const hx = 22 + i * 34, col = r.pick([P.navy, P.olive, P.brick, P.dark, P.plum, P.mustard, P.slate]), len = r.int(70, 100);
    s += circle(hx, 96, 2.4, P.mustard, { sw: 0.8 });
    s += path(`M${hx - 6} ${98}L${hx - 15} ${98 + len}L${hx + 15} ${98 + len}L${hx + 6} ${98}Z`, col, { sw: 1.3 })
      + path(`M${hx - 6} 98Q${hx} 108 ${hx + 6} 98`, mix(col, INK, 0.25), { sw: 1 }) + line(hx, 106, hx, 98 + len, { sw: 0.8, op: 0.45 });
    if (r.chance(0.4)) s += path(`M${hx - 4} 98L${hx - 8} ${98 + len * 0.7}L${hx - 2} ${98 + len * 0.7}Z`, r.pick([P.red, P.mustard, P.teal, P.cream]), { sw: 1 });
  }
  const tx = 22 + coats * 34;
  s += circle(tx, 96, 2.4, P.mustard, { sw: 0.8 }) + path(`M${tx - 10} 120L${tx - 13} 160L${tx + 13} 160L${tx + 10} 120Z`, r.pick([P.cream, P.sand, P.sage]), { sw: 1.2 }) + path(`M${tx - 6} 121Q${tx} 92 ${tx + 6} 121`, 'none', { sw: 1.2 })
    + text(tx, 145, r.pick(['NYC', 'I ♥', 'BOOKS', '']), { size: 5, fill: P.red });
  // the umbrella hanging from the rail, the shoe pile under the coats
  s += capsule([[10, 102], [10, 186]], 3, P.dark) + path('M8 186q2 8 6 4', 'none', { sw: 1.4 });
  s += shoeMat(r, 10, 226, 118, 18, r.pick([P.sage, P.rust, P.slate, P.mustard]));
  // the door
  const fox = r.chance(0.35), bagCol = r.pick([P.cream, P.sage, P.rose, P.sky]);
  s += frontDoor(c, DX, DY, DW, DH, { col: doorC, side: 'in', lockSide: 1, fox, hook: !fox && r.chance(0.5) ? bagCol : null });
  // light from the hall leaks under the door; menus slid through
  const gap = rect(DX + 2, FLOOR - 2, DW - 4, 3, '#fff3c0', { sw: 0 });
  if (c.dark) c.lit(gap); else s += gap;
  s += menus(r, DX + 22, FLOOR + 10, r.int(1, 4));
  // the intercom handset and light switch beside the door
  s += rect(290, 104, 22, 40, P.cream, { rx: 2, sw: 1.2 }) + rect(293, 108, 16, 20, P.white, { rx: 3, sw: 1 }) + circle(301, 134, 2.2, P.red, { sw: 0.8 }) + circle(301, 140, 1.6, P.steel, { sw: 0.6 })
    + text(301, 152, 'DOOR', { size: 4.2 });
  s += rect(292, 160, 12, 18, P.white, { rx: 1.5, sw: 1 }) + rect(296, 165, 4, 8, P.cream, { sw: 0.7 });
  // key bowl on a little console at right, mail piled beside it, a mirror over it, a lamp
  s += rect(320, 168, 80, 8, P.woodDark, { sw: 1.3 }) + capsule([[328, 176], [328, FLOOR - 4]], 2.4, P.woodDark) + capsule([[392, 176], [392, FLOOR - 4]], 2.4, P.woodDark);
  s += rect(326, 80, 46, 66, P.mustard, { rx: 22, sw: 1.4 }) + rect(331, 85, 36, 56, mix(P.sky, wall, 0.4), { rx: 18, sw: 1 }) + line(338, 98, 348, 90, { sw: 1.4, stroke: P.white, op: 0.8 });
  s += path('M330 168Q332 158 344 158Q356 158 358 168Z', r.pick([P.teal, P.rust, P.blue]), { sw: 1.2 });
  s += prop('keys', 341, 162, 1.2) + prop('mail', 366, 168, 1.2);
  const shade1 = poly([[378, 122], [394, 122], [400, 144], [372, 144]], P.cream, { sw: 1.3 });
  s += rect(380, 162, 12, 6, P.dark, { sw: 1 }) + capsule([[386, 162], [386, 144]], 1.4, P.mustard) + shade1;
  if (c.dark) { c.lit(poly([[378, 122], [394, 122], [400, 144], [372, 144]], P.glow, { sw: 1.3 })); soft(c, 384, 150, 92, 84, 0.5); pool(c, 190, FLOOR + 4, 60, 8, P.glow, 0.35); }
  else if (c.dim) pool(c, 386, 150, 60, 44, P.glow, 0.25);
  // the hero
  const p = o.prop, s0 = 1.8, hx = 254, fy = 288;
  const pose = o.pose === 'sit' ? 'crouch' : o.pose === 'lie' ? 'stand' : o.pose;
  let fig = '';
  if (pose === 'bend' || pose === 'crouch' || p === 'shoes') {
    // shoes on (or a child's), bent over by the door
    const kid = c.comp.find(k => k.look && k.kind === 'child');
    const bx = 262;
    if (kid) fig += person(kid.look, { x: bx - 46, y: fy - 4, s: s0 * 0.95, face: 1, arm: 'down' }) + prop('shoes', bx - 40, fy, s0 * 0.9);
    else if (p && p !== 'shoes') fig += setDown(p, bx - 48, fy, s0);
    else fig += prop('shoes', bx - 40, fy, s0);
    fig += entourage({ ...c, comp: c.comp.filter(k => k !== kid) }, 330, fy - 6, s0 * 0.95, 1, -1);
    fig += person(hero, { x: bx, y: fy, s: s0, face: -1, pose: pose === 'crouch' ? 'crouch' : 'bend', arm: 'hang', arm2: 'hang' });
    return s + fig;
  }
  const atLock = p === 'keys' || pose === 'reach' || (!p && r.chance(0.5)) || r.chance(0.4);
  const carry = p && !grounded(p) && p !== 'keys' ? p : null;
  const small = carry && (PROPS[carry] || {}).h <= 14;
  if (p && grounded(p)) fig += setDown(p, hx + 44, fy, s0);
  if (atLock) {
    // working the locks: near arm out to the deadbolt, the load set down or in the other hand
    fig += entourage(c, hx + 60, fy - 8, s0 * 0.95, 1, -1);
    if (carry && !small) fig += setDown(carry, hx + 30, fy, s0);
    fig += person(hero, { x: hx, y: fy, s: s0, face: -1, pose: pose === 'lean' ? 'lean' : 'stand', arm: 'fwd', arm2: 'down', carry: p === 'keys' ? 'keys' : small ? carry : null });
    fig += chestBaby(c, hx, fy, s0, -1);
  } else {
    // just in, facing the room, the load still in hand
    fig += entourage(c, hx + 58, fy - 6, s0 * 0.95, 1, -1);
    fig += person(hero, { x: hx, y: fy, s: s0, face: 0, pose: 'stand', arm: carry ? 'fwd' : 'down', arm2: 'down', carry });
    fig += chestBaby(c, hx - 6, fy, s0, 0);
  }
  return s + fig;
}

// A tenement hall: two-tone paint with a chair rail, a flush light, hex tile, the neighbor's
// door at the left edge, an extinguisher, an EXIT sign and a notice from management.
function hallBack(c, FLOOR, o = {}) {
  const { r } = c, [up, low] = r.pick(HALLS);
  let s = rect(0, 0, 400, FLOOR, up, { sw: 0 });
  s += rect(0, 150, 400, FLOOR - 150, low, { sw: 0 }) + rect(0, 146, 400, 6, mix(up, P.white, 0.3), { sw: 1.2 });
  s += rect(0, 0, 400, 22, mix(up, P.white, 0.35), { sw: 0 }) + line(0, 22, 400, 22, { sw: 1.2 });
  s += ellipse(110, 22, 24, 7, '#fff6d0', { sw: 1.2 }) + path('M86 22A24 10 0 0 0 134 22', 'none', { sw: 1 });
  s += rect(0, FLOOR, 400, 300 - FLOOR, '#e9e4d6', { sw: 0 }) + shade(0, FLOOR, 400, 300 - FLOOR, 'smalltile', 0.9) + line(0, FLOOR, 400, FLOOR);
  for (let i = 0; i < 8; i++) s += rect(r.int(0, 390), r.int(FLOOR + 6, 296), 5, 5, P.dark, { sw: 0, op: 0.35 });
  s += rect(0, FLOOR - 7, 400, 7, P.dark, { sw: 1 });
  if (o.neighbor !== false) s += rect(-30, 64, 72, FLOOR - 64, mix(r.pick(DOORS), P.white, 0.15), { sw: 1.8 }) + circle(30, 160, 4.2, P.mustard, { sw: 1 })
    + board(-4, 74, 20, 12, APT(c), P.mustard, INK, { size: 8 });
  s += rect(56, 120, 12, 30, P.red, { rx: 4, sw: 1.2 }) + rect(58, 114, 8, 7, P.dark, { sw: 0.9 }) + capsule([[66, 116], [72, 130]], 1.4, P.dark) + rect(52, 104, 20, 8, P.white, { sw: 0.8 }) + text(62, 110, 'FIRE', { size: 4.2, fill: P.red });
  s += board(330, 34, 34, 13, 'EXIT', P.red, P.white, { size: 9 });
  if (o.notice !== false) s += rect(300, 90, 46, 50, P.white, { sw: 1.2 }) + text(323, 100, 'NOTICE', { size: 5.5, weight: 'bold' })
    + Array.from({ length: 6 }, (_, i) => line(306, 108 + i * 5, 306 + r.int(20, 34), 108 + i * 5, { sw: 0.8, op: 0.5 })).join('');
  return s;
}

function doorOut(c) {
  const { r, o, hero } = c;
  c.noTint = true; // the hall is lit the same all day
  const DX = 186, DY = 54, DW = 92, DH = 194, FLOOR = 248;
  let s = hallBack(c, FLOOR);
  // the door, the mat
  s += frontDoor(c, DX, DY, DW, DH, { side: 'out', lockSide: -1, col: r.pick(DOORS) });
  s += poly([[DX - 4, FLOOR + 2], [DX + DW + 4, FLOOR + 2], [DX + DW + 12, FLOOR + 22], [DX - 12, FLOOR + 22]], r.pick([P.rust, P.sage, P.slate, P.mustard]), { sw: 1.2 })
    + text(DX + DW / 2, FLOOR + 16, r.pick(['WELCOME', 'HOME', 'HELLO', '']), { size: 8, fill: P.cream, ls: 1 });
  if (r.chance(0.35)) s += prop('package', DX + DW - 6, FLOOR + 14, 1.8); // a box waiting at the door
  // the hero: key at the lock, the load in the other arm or on the floor
  const p = o.prop, s0 = 1.8, hx = 166, fy = 290;
  const carry = p && p !== 'keys' && !grounded(p) ? p : null;
  const big = carry && (PROPS[carry] || {}).h > 14;
  let fig = '';
  fig += entourage(c, hx - 62, fy - 8, s0 * 0.95, -1, 1);
  if (grounded(p)) fig += setDown(p, hx - 34, fy, s0);
  if (big) fig += setDown(carry, hx - 30, fy, s0);
  if (o.pose === 'bend' || o.pose === 'crouch') fig += person(hero, { x: hx - 10, y: fy, s: s0, face: 1, pose: o.pose, arm: 'hang', carry: big ? null : carry });
  else {
    if (carry && !big) fig += prop(carry, hx + 10 * s0, fy - 50 * s0, s0, { anchor: 'grip' }); // in the far hand
    fig += person(hero, { x: hx, y: fy, s: s0, face: 1, pose: o.pose === 'lean' ? 'lean' : 'stand', arm: 'fwd', arm2: carry && !big ? 'low' : 'down', carry: 'keys' });
  }
  fig += chestBaby(c, hx, fy, s0, 1);
  return s + fig;
}

// ---- hallway --------------------------------------------------------------
// kind: mailboxes (the lobby's brass boxes) | stairs (a walk-up flight, hero climbing with a load)
//       | door (waiting at a closed door: a neighbor's, the super's, the laundry room)
//       | buzzer (the vestibule intercom, hero pressing a button)
function hallway(c) {
  const kind = kindOf(c, ['mailboxes', 'stairs', 'door', 'buzzer']);
  c.noTint = true; // halls are lit the same at every hour; windows still show the time
  return HALL[kind](c);
}

// the hero's load: a held prop if small enough to carry in a hand, else set down
const heldOr = p => (p && !grounded(p) ? p : null);

const HALL = {
  mailboxes(c) {
    const { r, o, hero } = c;
    const FLOOR = 244;
    // marble wainscot below, plaster above, a pressed-tin ceiling edge
    let s = rect(0, 0, 400, FLOOR, '#e8dfc6', { sw: 0 }) + rect(0, 0, 400, 18, '#d9cfb4', { sw: 0 }) + shade(0, 0, 400, 18, 'cross', 0.6) + line(0, 18, 400, 18, { sw: 1.2 });
    s += rect(0, 168, 400, FLOOR - 168, '#e6e2d6', { sw: 1.2 });
    for (const x of [0, 70, 140, 210, 280, 350]) s += path(`M${x + 8} 176Q${x + 30} 196 ${x + 22} 230M${x + 40} 172Q${x + 50} 200 ${x + 64} 214`, 'none', { sw: 0.7, op: 0.3 }) + line(x, 168, x, FLOOR, { sw: 0.8, op: 0.5 });
    s += rect(0, 164, 400, 6, P.wood, { sw: 1 });
    // floor: black-and-white checker tile
    s += rect(0, FLOOR, 400, 300 - FLOOR, '#efe9da', { sw: 0 }) + shade(0, FLOOR, 400, 300 - FLOOR, 'checker', 1) + line(0, FLOOR, 400, FLOOR);
    // the bank of brass mailboxes: 4 rows x 7, a postal master lock door at the bottom right
    const MX = 120, MY = 92, cw = 24, ch = 22, cols = 7, rows = 4, brass = '#c9a24e';
    s += rect(MX - 8, MY - 10, cols * cw + 16, rows * ch + 34, mix(brass, P.woodDark, 0.35), { sw: 1.6 });
    s += board(MX + 10, MY - 7, cols * cw - 20, 7, 'U.S. MAIL', mix(brass, P.white, 0.3), INK, { size: 5, sw: 0.8 });
    const open = r.int(1, cols - 2) + cols * r.pick([0, 0, rows - 1]);
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const x = MX + i * cw, y = MY + 4 + j * ch, k = j * cols + i;
      if (k === open) {
        s += rect(x + 1, y + 1, cw - 2, ch - 2, INK, { sw: 1 }) + rect(x + 3, y + ch - 9, cw - 8, 6, P.white, { sw: 0.6 }) + rect(x + 4, y + ch - 12, cw - 12, 4, P.yellow, { sw: 0.5 });
        s += poly([[x + 1, y + 1], [x - 10, y + 5], [x - 10, y + ch + 3], [x + 1, y + ch - 1]], brass, { sw: 1.1 }); // door swung open
      } else {
        s += rect(x + 1, y + 1, cw - 2, ch - 2, brass, { sw: 1 }) + rect(x + 4, y + 4, cw - 8, 6, mix(brass, INK, 0.25), { sw: 0.6 });
        for (let v = 0; v < 3; v++) s += line(x + 6 + v * 4, y + 5, x + 6 + v * 4, y + 9, { sw: 0.6, op: 0.5 });
        s += rect(x + 4, y + 13, 10, 4, P.white, { sw: 0.5 }) + circle(x + cw - 6, y + 15, 1.6, mix(brass, INK, 0.5), { sw: 0.5 });
      }
    }
    s += rect(MX, MY + 4 + rows * ch + 2, cols * cw, 14, mix(brass, P.woodDark, 0.2), { sw: 1 }) + rect(MX + cols * cw - 40, MY + 6 + rows * ch + 2, 34, 8, brass, { sw: 0.8 }) + circle(MX + cols * cw - 10, MY + 10 + rows * ch + 2, 1.5, INK, { sw: 0 });
    // a radiator, a pile of packages and circulars on top, the NO MENUS sign
    s += rect(306, 186, 70, 52, P.steel, { rx: 3 }) + Array.from({ length: 9 }, (_, i) => capsule([[312 + i * 7.4, 190], [312 + i * 7.4, 234]], 3.4, '#b8c0c3')).join('');
    s += prop('package', 330, 186, 2) + prop('box', 356, 186, 1.8) + rect(296, 180, 20, 6, P.yellow, { sw: 0.8 });
    s += board(306, 112, 64, 22, 'NO MENUS', P.white, P.red, { size: 10 }) + text(338, 142, 'VIOLATORS PROSECUTED', { size: 4.2 });
    // the lobby door at left: wired glass, the street beyond
    s += rect(-4, 40, 82, FLOOR - 40, P.woodDark, { sw: 1.6 }) + skyIn(c, 8, 54, 58, 112, { orb: false }) + rect(8, 54, 58, 112, 'none', { sw: 1.4 }) + shade(8, 54, 58, 112, 'cross', 0.45);
    s += capsule([[60, 176], [60, 206]], 3, P.mustard);
    // a trash can of flyers below the boxes
    s += poly([[86, FLOOR + 6], [110, FLOOR + 6], [114, FLOOR - 26], [82, FLOOR - 26]], P.slate, { sw: 1.2 }) + rect(84, FLOOR - 34, 10, 10, P.yellow, { sw: 0.7 }) + rect(94, FLOOR - 32, 12, 8, P.pink, { sw: 0.7 });
    // the hero at the open box, the mail in hand
    const p = o.prop || 'mail', s0 = 1.75, ox = MX + (open % cols) * cw, oy = MY + 4 + Math.floor(open / cols) * ch;
    const reachUp = oy < 120, hx = ox + 12 - (reachUp ? 16 : 26), fy = 290;
    let fig = entourage(c, hx - 50, fy - 6, s0 * 0.95, -1, 1);
    if (grounded(p)) fig += setDown(p, hx + 60, fy, s0);
    fig += person(hero, { x: hx, y: fy, s: s0, face: 1, pose: o.pose === 'bend' ? 'bend' : 'stand', arm: reachUp ? 'up' : 'fwd', arm2: 'low', carry: heldOr(p) && !reachUp ? heldOr(p) : null });
    if (reachUp && heldOr(p)) fig += prop(heldOr(p), hx + 14, fy - 92, s0);
    fig += chestBaby(c, hx, fy, s0, 1);
    return s + fig;
  },

  stairs(c) {
    const { r, o, hero } = c;
    // a flight rising left to right to a landing; rise 13, run 26
    const run = 26, rise = 13, x0 = -40, y0 = 372, LX = 300, LY = y0 - ((LX - x0) / run) * rise;
    const wall = r.pick(['#d8cfae', '#cfd6c4', '#e2d2b0', '#dcd4c4']), lower = r.pick(['#8a6a4a', '#5c6f5c', '#6d6964', '#4f6274']);
    let s = rect(0, 0, 400, 300, wall, { sw: 0 });
    // the dado: lower paint follows the stair line
    s += poly([[0, 300], [0, y0 - 60], [LX, LY - 60], [400, LY - 60], [400, 300]], lower, { sw: 0 }) + path(`M0 ${y0 - 60}L${LX} ${LY - 60}L400 ${LY - 60}`, 'none', { sw: 1.4 });
    // the landing window: wire glass, the sky beyond
    s += rect(312, 56, 70, 84, P.white, { sw: 1.6 }) + skyIn(c, 318, 62, 58, 72, { orb: false }) + rect(318, 62, 58, 72, 'none', { sw: 1.2 }) + line(318, 98, 376, 98, { sw: 2 }) + shade(318, 62, 58, 72, 'cross', 0.35) + rect(306, 140, 82, 6, P.white, { sw: 1.2 });
    // stencilled floor number, a caged bulb
    const fl = r.int(2, 5);
    s += text(250, 92, fl, { size: 34, fill: mix(wall, INK, 0.35), font: 'Helvetica,Arial,sans-serif', weight: 700 }) + text(250, 104, 'FLOOR', { size: 7, fill: mix(wall, INK, 0.35) });
    s += line(160, 0, 160, 14, { sw: 1.2 }) + circle(160, 22, 7, '#fff6d0', { sw: 1.2 }) + path('M153 22H167M160 15V29M155 17L165 27', 'none', { sw: 0.7 });
    // the treads and risers
    let steps = '';
    for (let x = x0; x < LX; x += run) {
      const y = y0 - ((x - x0) / run) * rise;
      steps += rect(x, y - rise, run + 1, rise, '#b6ad9c', { sw: 1 }) + rect(x - 1, y - rise - 2, run + 3, 3, P.steel, { sw: 0.8 });
    }
    s += poly([[x0, y0], [LX, LY], [LX, 300], [x0, 300]], '#8f877a', { sw: 0 }) + shade(0, LY, 400, 300 - LY, 'hatch', 0.3) + steps;
    s += rect(LX, LY - rise, 120, 300, '#a39a8a', { sw: 1.2 }) + shade(LX, LY - rise, 120, 300, 'hatch', 0.35) + rect(LX - 1, LY - rise - 2, 120, 4, P.steel, { sw: 0.8 });
    // the hero on the flight
    const stepY = x => y0 - Math.floor((x - x0) / run) * rise - rise;
    const p = o.prop || r.pick(['groceries', 'laundrybag', 'groceries', null]), s0 = 1.7;
    const hx = 196, fy = stepY(hx);
    const carry = heldOr(p);
    let fig = '';
    // those behind climb a few steps lower
    let i = 0;
    for (const k of c.comp) {
      if (k.kind === 'baby') continue;
      const kx = hx - 66 - i * 52; i++;
      fig += k.look ? person(k.look, { x: kx, y: stepY(kx), s: s0, face: 1, pose: 'walk' }) : animal(k.kind, kx, stepY(kx), s0 * 1.2, k.color);
    }
    if (grounded(p)) fig += prop(p, hx + 34, stepY(hx + 34), s0); // cart or stroller hauled up a step ahead
    // a heavy load comes in pairs: a second bag in the far hand
    if (['groceries', 'tote', 'takeout', 'laundrybag'].includes(p) && r.chance(0.6)) fig += prop(p === 'laundrybag' ? 'groceries' : p, hx + 12 * s0, fy - 50 * s0, s0, { anchor: 'grip' });
    // sitting on a flight doesn't fit this pitch: a pause on the stairs, hand on the rail, instead
    const rest = o.pose === 'sit' || o.pose === 'lean' || o.pose === 'stand';
    fig += person(hero, { x: hx, y: fy, s: s0, face: 1, pose: o.pose === 'bend' ? 'bend' : rest ? 'stand' : 'walk', arm: carry ? 'down' : rest ? 'out' : 'back', carry });
    fig += chestBaby(c, hx, fy, s0, 1);
    // the balustrade in front: balusters on every tread, the rail, a newel post
    let bal = '';
    for (let x = x0 + run / 2; x < LX; x += run / 2) { const y = y0 - Math.floor((x - x0) / run) * rise - rise; bal += line(x, y, x, y - 50, { sw: 1.8, stroke: INK }) + line(x, y, x, y - 50, { sw: 0.8, stroke: P.woodDark }); }
    bal += capsule([[x0, y0 - 64], [LX, LY - 64], [LX + 100, LY - 64]], 5, P.woodDark);
    bal += rect(LX - 5, LY - 72, 10, 60, P.woodDark, { sw: 1.2 }) + circle(LX, LY - 76, 6, P.woodDark, { sw: 1.2 });
    return s + fig + g(bal, { op: 0.92 });
  },

  door(c) {
    const { r, o, hero } = c;
    const FLOOR = 248, DX = 214, DY = 58, DW = 88, DH = 190;
    let s = hallBack(c, FLOOR, { notice: false });
    const what = o.sign || r.pick([null, null, null, 'SUPER', 'LAUNDRY ROOM', 'MGMT OFFICE', 'BOILER ROOM', 'ROOF']);
    s += frontDoor(c, DX, DY, DW, DH, { side: 'out', lockSide: -1, letter: what ? '' : APT(c) });
    if (what) s += board(DX + 8, DY + 30, DW - 16, 18, what, P.white, INK, { size: 10 }) + (what === 'ROOF' ? board(DX + 8, DY + 52, DW - 16, 12, 'ALARM WILL SOUND', P.red, P.white, { size: 6 }) : what === 'SUPER' ? board(DX + 14, DY + 52, DW - 28, 12, 'RING BELL', P.yellow, INK, { size: 6 }) : '');
    // a doorbell, the neighbor's mat, a stroller or shoes outside
    s += rect(DX + DW + 12, 150, 8, 12, P.cream, { sw: 0.9 }) + circle(DX + DW + 16, 156, 2, P.mustard, { sw: 0.6 });
    s += poly([[DX - 4, FLOOR + 2], [DX + DW + 4, FLOOR + 2], [DX + DW + 12, FLOOR + 20], [DX - 12, FLOOR + 20]], r.pick([P.rust, P.sage, P.slate]), { sw: 1.2 });
    if (!what && r.chance(0.5)) s += prop(r.pick(['shoes', 'shoes', 'stroller', 'trashbag']), DX + DW + 34, FLOOR + 18, 1.6);
    // the hero: knocking, waiting with something to hand over, leaning on the wall, or sitting on a milk crate
    const p = o.prop, s0 = 1.8, fy = 290, pose = o.pose;
    let fig = '';
    if (pose === 'sit') {
      const cx = 140;
      fig += rect(cx - 18, fy - 32 * s0 * 0.85, 36, 32 * s0 * 0.85, P.blue, { rx: 2, sw: 1.3 }) + shade(cx - 16, fy - 32 * s0 * 0.85 + 3, 32, 32 * s0 * 0.85 - 6, 'cross', 0.7) + text(cx, fy - 8, 'DAIRY', { size: 5, fill: P.white });
      fig += person(hero, { x: cx - 4, y: fy - 32 * s0 * 0.85 + 32 * s0 - 1, s: s0, face: 1, pose: 'sit', arm: heldOr(p) ? 'fwd' : 'lap', carry: heldOr(p) });
      if (grounded(p)) fig += setDown(p, cx + 50, fy, s0);
      fig += entourage(c, cx - 56, fy - 4, s0 * 0.95, -1, 1);
      return s + fig;
    }
    const hx = 182, carry = heldOr(p), knock = !carry || pose === 'reach' || r.chance(0.3);
    if (grounded(p)) fig += setDown(p, hx - 40, fy, s0);
    fig += entourage(c, hx - 60, fy - 6, s0 * 0.95, -1, 1);
    if (pose === 'lean') fig += person(hero, { x: hx - 30, y: fy - 10, s: s0, face: 0, pose: 'lean', arm: carry ? 'fwd' : 'hip', arm2: 'down', carry });
    else fig += person(hero, { x: hx, y: fy, s: s0, face: 1, pose: 'stand', arm: knock ? 'out' : 'fwd', arm2: carry && knock ? 'low' : 'down', carry: knock ? null : carry });
    if (knock && carry && pose !== 'lean') fig += prop(carry, hx + 2, fy - 50 * s0, s0, { anchor: 'grip' });
    fig += chestBaby(c, hx, fy, s0, 1);
    return s + fig;
  },

  buzzer(c) {
    const { r, o, hero } = c;
    const FLOOR = 246;
    // the vestibule: inner door at left (wired glass to the lobby), outer door at right (to the street)
    let s = rect(0, 0, 400, FLOOR, '#d9d0b8', { sw: 0 }) + rect(0, 0, 400, 16, '#cfc5aa', { sw: 0 }) + line(0, 16, 400, 16, { sw: 1.2 });
    s += rect(0, 150, 400, FLOOR - 150, '#c4b899', { sw: 1.2 }) + shade(0, 150, 400, FLOOR - 150, 'brick', 0.5);
    // mosaic floor with the street number set in tile
    const num = r.int(11, 1899);
    s += rect(0, FLOOR, 400, 300 - FLOOR, '#ece6d6', { sw: 0 }) + shade(0, FLOOR, 400, 300 - FLOOR, 'smalltile', 0.8) + line(0, FLOOR, 400, FLOOR);
    s += rect(250, FLOOR + 16, 100, 26, 'none', { sw: 2.4, stroke: P.red }) + text(300, FLOOR + 36, num, { size: 20, fill: P.navy, font: 'Helvetica,Arial,sans-serif', weight: 700 });
    // outer door to the street
    s += rect(318, 30, 90, FLOOR - 30, P.dark, { sw: 1.6 }) + skyIn(c, 330, 44, 66, 130) + rect(330, 44, 66, 130, 'none', { sw: 1.4 }) + text(363, 34 + 4, num, { size: 8, fill: P.mustard });
    s += precip(c, 330, 44, 66, 130) + capsule([[326, 186], [326, 214]], 3, P.mustard);
    // inner lobby door: locked, a sign taped to it
    s += rect(-6, 30, 74, FLOOR - 30, P.woodDark, { sw: 1.6 }) + rect(6, 44, 50, 120, '#c8d4cf', { sw: 1.4 }) + shade(6, 44, 50, 120, 'cross', 0.5) + rect(16, 70, 30, 22, P.white, { sw: 0.8 }) + text(31, 80, 'KEEP', { size: 5 }) + text(31, 88, 'LOCKED', { size: 5 });
    s += circle(58, 180, 4, P.mustard, { sw: 1 });
    // the intercom panel: speaker grille, a column of buttons with names, a camera eye
    const PX = 186, PY = 70, n = r.int(10, 14), bh = 7.2, pw = 58;
    s += rect(PX, PY, pw, 30 + n * bh, P.steel, { rx: 2, sw: 1.6 }) + rect(PX + 3, PY + 3, pw - 6, 24 + n * bh, 'none', { sw: 0.6, op: 0.5 });
    s += circle(PX + pw / 2, PY + 14, 9, '#8f989d', { sw: 1 });
    for (let k = 0; k < 4; k++) s += line(PX + pw / 2 - 6, PY + 9 + k * 3.4, PX + pw / 2 + 6, PY + 9 + k * 3.4, { sw: 0.8 });
    const pick = r.int(2, n - 2);
    for (let k = 0; k < n; k++) {
      const y = PY + 26 + k * bh;
      s += rect(PX + 6, y, 34, 5.6, k === pick ? P.yellow : P.white, { sw: 0.6 }) + line(PX + 9, y + 2.8, PX + 9 + r.int(10, 26), y + 2.8, { sw: 0.8, op: 0.6 }) + circle(PX + 48, y + 2.8, 2.4, P.dark, { sw: 0.7 });
    }
    s += board(PX, PY - 14, pw, 11, r.pick(['PRESS & WAIT', 'RING ONCE', 'DIRECTORY']), P.white, INK, { size: 6 });
    // the mail slot and a pile of menus under the panel
    s += menus(r, 120, FLOOR + 6, r.int(2, 4));
    // the hero presses the bell
    const p = o.prop, s0 = 1.8, fy = 292, by = PY + 26 + pick * bh + 2.8;
    const hx = PX + 48 - 28;
    const hx2 = Math.min(hx, PX + 10), up = by < fy - 140;
    let fig = entourage(c, hx2 - 64, fy - 8, s0 * 0.95, -1, 1);
    if (grounded(p)) fig += setDown(p, hx2 - 34, fy, s0);
    fig += person(hero, { x: hx2 - 4, y: fy, s: s0, face: 1, pose: 'stand', arm: up ? 'up' : 'fwd', arm2: heldOr(p) ? 'low' : 'down' });
    if (heldOr(p)) fig += prop(heldOr(p), hx2 + 2, fy - 50 * s0, s0, { anchor: 'grip' });
    fig += chestBaby(c, hx2, fy, s0, 1);
    return s + fig;
  },
};

// ---- window ---------------------------------------------------------------
// Looking out from inside: a double-hung window over a radiator, hero from behind (face 2)
// or seated beside it. kind: street | fireescape | airshaft | highrise. prop on the sill
// (plant, mug, ac, fan) or in hand. Weather outside; after dark a dark room and the city lit.
const SILL = ['plant', 'ac', 'fan', 'flowers', 'candle'];
const hit = (occ, x, y, w, h) => occ.some(([a, b, c2, d]) => x < c2 && x + w > a && y < d && y + h > b);
// a window of another building: lit at night (above the tint unless something of ours is in front)
function pane(c, occ, x, y, w, h, base, on, o = {}) {
  const r = c.r;
  if (on && c.dark) {
    const glow = rect(x, y, w, h, r.pick([P.glow, P.glow, '#ffd88a', '#cfe3ff']), { sw: o.sw ?? 0 });
    if (hit(occ, x, y, w, h)) return glow;
    c.litQ.push(glow); return '';
  }
  const col = on && !c.dark ? mix(base, P.sky, 0.5) : mix(base, INK, 0.45);
  return rect(x, y, w, h, col, { sw: o.sw ?? 0 }) + (o.shade && !c.dark ? rect(x, y, w, h * r.range(0.2, 0.6), P.cream, { sw: 0 }) : '');
}

function view(c, kind, X, Y, W, H, occ) {
  const { r } = c;
  c.litQ = [];
  let s = '';
  if (kind === 'street' || kind === 'fireescape') {
    // the building across the street: brick, lintels, a cornice, a water tower, its own fire escape
    const top = Y + H * (kind === 'street' ? 0.22 : 0.3), brick = r.pick([P.brick, '#a86a4a', '#c9a27a', '#9b5f4a', P.sand]);
    s += skyIn(c, X, Y, W, H, { skyline: false });
    s += rect(X + W * 0.62, top - 30, 4, 30, P.dark, { sw: 0 }) + line(X + W * 0.62 + 2, top - 30, X + W * 0.62 + 2, top, { sw: 1.2 });
    const tx = X + W * r.range(0.15, 0.4);
    s += line(tx + 4, top - 2, tx + 4, top - 12, { sw: 1.4 }) + line(tx + 22, top - 2, tx + 22, top - 12, { sw: 1.4 }) + rect(tx, top - 34, 26, 22, P.wood, { sw: 1.2 }) + shade(tx, top - 34, 26, 22, 'vlines', 0.6) + poly([[tx - 2, top - 34], [tx + 13, top - 44], [tx + 28, top - 34]], P.dark, { sw: 1.2 });
    s += rect(X - 2, top, W + 4, H, brick, { sw: 1.2 }) + shade(X - 2, top, W + 4, H, 'brick', 0.5) + rect(X - 2, top, W + 4, 7, mix(brick, P.cream, 0.5), { sw: 1 }) + shade(X - 2, top + 3, W + 4, 4, 'vlines', 0.8);
    const gap = kind === 'street' ? 34 : 26, ww = kind === 'street' ? 16 : 12, wh = kind === 'street' ? 26 : 20;
    for (let wy = top + 18; wy < Y + H; wy += wh + 22) for (let wx = X + 8; wx < X + W - 8; wx += gap) {
      s += rect(wx - 2, wy - 4, ww + 4, 4, mix(brick, P.cream, 0.55), { sw: 0.8 });
      s += pane(c, occ, wx, wy, ww, wh, P.slate, r.chance(c.dark ? 0.45 : 0.3), { sw: 1, shade: true }) + line(wx, wy + wh / 2, wx + ww, wy + wh / 2, { sw: 0.8 });
      if (r.chance(0.12) && !c.dark) s += prop(r.pick(['ac', 'plant']), wx + ww / 2, wy + wh, 0.6);
    }
    // its fire escape zig-zag
    const fx = X + W * r.range(0.45, 0.6);
    for (let fy = top + 46; fy < Y + H; fy += 48) s += line(fx - 22, fy, fx + 22, fy, { sw: 1.8 }) + line(fx - 22, fy - 12, fx + 22, fy - 12, { sw: 0.9 }) + line(fx - 14, fy, fx + 14, fy + 36, { sw: 1.2 });
    // a street tree's crown at the foot of the view
    if (kind === 'street') {
      const leaf = c.wx === 'snow' ? null : r.pick([P.green, P.olive, P.sage]);
      const tx2 = X + W * r.range(0.2, 0.8);
      if (leaf) for (let i = 0; i < 4; i++) s += circle(tx2 + (i - 1.5) * 22, Y + H - 4 + (i % 2) * 8, 20, leaf, { sw: 1.2 });
      else s += path(`M${tx2} ${Y + H}L${tx2 - 6} ${Y + H - 30}M${tx2} ${Y + H}L${tx2 + 14} ${Y + H - 26}M${tx2 - 6} ${Y + H - 30}L${tx2 - 16} ${Y + H - 40}`, 'none', { sw: 2, stroke: P.dark });
    }
  } else if (kind === 'airshaft') {
    // the shaft: a brick wall an arm's length away, a neighbor's window, a downpipe, a sliver of sky
    const brick = r.pick(['#b08a70', '#c9b08e', '#9b6a52', '#c8b9a2']);
    s += skyIn(c, X, Y, W, 24, { skyline: false, orb: false });
    s += rect(X - 2, Y + 16, W + 4, H, mix(brick, INK, c.dark ? 0.15 : 0.05), { sw: 1.2 }) + shade(X - 2, Y + 16, W + 4, H, 'brick', 0.55);
    s += rect(X - 2, Y + 16, W + 4, 28, INK, { sw: 0, op: 0.12 });
    const nx = X + W * r.range(0.25, 0.42), ny = Y + 50, nw = 58, nh = 74, on = c.dark || r.chance(0.3);
    s += rect(nx - 5, ny - 5, nw + 10, nh + 12, mix(brick, P.cream, 0.5), { sw: 1.2 });
    s += pane(c, occ, nx, ny, nw, nh, P.slate, on, { sw: 1.2 });
    const cur = r.pick([P.rose, P.sage, P.cream, P.sky, P.mustard]);
    const curtain = path(`M${nx} ${ny}L${nx + 18} ${ny}Q${nx + 12} ${ny + nh * 0.5} ${nx + 8} ${ny + nh}L${nx} ${ny + nh}Z`, cur, { sw: 1 })
      + path(`M${nx + nw} ${ny}L${nx + nw - 18} ${ny}Q${nx + nw - 12} ${ny + nh * 0.5} ${nx + nw - 8} ${ny + nh}L${nx + nw} ${ny + nh}Z`, cur, { sw: 1 })
      + line(nx, ny + nh / 2, nx + nw, ny + nh / 2, { sw: 1.4 }) + rect(nx - 6, ny + nh + 2, nw + 12, 6, mix(brick, P.cream, 0.4), { sw: 1 });
    if (c.dark && !hit(occ, nx, ny, nw, nh)) c.litQ.push(curtain + (r.chance(0.5) ? prop('plant', nx + nw / 2, ny + nh, 1.3) : '')); else s += curtain;
    s += capsule([[X + W - 26, Y], [X + W - 26, Y + H]], 5, P.steel) + rect(X + W - 31, Y + 60, 10, 5, P.steel, { sw: 1 }) + rect(X + W - 31, Y + 120, 10, 5, P.steel, { sw: 1 });
    s += capsule([[X, Y + 34], [X + W, Y + 34]], 2, P.dark) + path(`M${X + 40} ${Y + 34}q4 12 0 22`, 'none', { sw: 1 }); // a clothesline
  } else {
    // highrise: towers across the river of rooftops far below
    s += skyIn(c, X, Y, W, H, { skyline: false });
    const hz = Y + H * 0.62;
    for (let i = 0; i < 6; i++) {
      const bw = r.range(22, 40), bx = X + r.range(-10, W - 20), bh = r.range(H * 0.3, H * 0.6), col = mix(r.pick([P.slate, P.steel, P.sand, P.sky]), c.T.sky[1], 0.35);
      s += rect(bx, hz - bh, bw, bh + 4, col, { sw: 1.1 });
      if (r.chance(0.3)) s += poly([[bx + bw * 0.3, hz - bh], [bx + bw * 0.5, hz - bh - 22], [bx + bw * 0.7, hz - bh]], col, { sw: 1 }) + line(bx + bw * 0.5, hz - bh - 22, bx + bw * 0.5, hz - bh - 34, { sw: 1 });
      for (let wy = hz - bh + 5; wy < hz; wy += 6) for (let wx = bx + 3; wx < bx + bw - 3; wx += 5) s += pane(c, occ, wx, wy, 2.6, 3.4, col, r.chance(c.dark ? 0.4 : 0.15));
    }
    // the low city below: flat roofs, water tanks, a street of lights
    s += rect(X - 2, hz, W + 4, Y + H - hz + 2, mix(P.brick, P.slate, 0.5), { sw: 1.1 });
    for (let i = 0; i < 9; i++) {
      const rx = X + i * W / 8 + r.range(-6, 6), ry = hz + r.range(4, 30);
      s += rect(rx, ry, r.range(16, 26), r.range(8, 14), mix(r.pick([P.brick, P.sand, P.concrete, P.slate]), INK, 0.12), { sw: 0.8 });
      if (r.chance(0.35)) s += rect(rx + 4, ry - 6, 5, 6, P.wood, { sw: 0.6 });
    }
    const sy = Y + H - 10;
    s += rect(X - 2, sy - 4, W + 4, 8, P.dark, { sw: 0.8 });
    for (let x = X + 6; x < X + W; x += 14) { const d = circle(x, sy, 1.2, c.dark ? P.glow : P.white, { sw: 0 }); if (c.dark && !hit(occ, x - 1, sy - 1, 2, 2)) c.litQ.push(d); else s += d; }
  }
  // weather on the glass and the sky
  if (c.wx === 'rain') for (let i = 0; i < 26; i++) { const x = X + r.range(0, W), y = Y + r.range(0, H); s += path(`M${x} ${y}q1 5 0 ${r.range(6, 14)}`, 'none', { sw: 1, stroke: '#eef3f5', op: 0.8 }) + circle(x, y, 1.3, '#eef3f5', { sw: 0, op: 0.8 }); }
  s += precip(c, X, Y, W, H);
  if (c.wx === 'heat' && !c.dark) s += rect(X, Y, W, H, P.yellow, { sw: 0, op: 0.12 });
  if (c.litQ.length) c.lit(c.clip(rect(X, Y, W, H, '#fff', { sw: 0 }), c.litQ.join('')));
  return s;
}

// our own fire escape, right outside the glass
function fireEscape(c, X, Y, W, H) {
  const r = c.r, py = Y + H - 16;
  let s = '';
  for (let x = X + 6; x < X + W; x += 12) s += line(x, py - 54, x, py, { sw: 1.6 });
  s += line(X, py - 54, X + W, py - 54, { sw: 2.6 }) + line(X, py - 28, X + W, py - 28, { sw: 1.4 });
  s += capsule([[X + W * 0.55, py - 4], [X + W * 0.95, Y - 10]], 1.4, P.dark) + capsule([[X + W * 0.68, py - 4], [X + W * 1.08, Y - 10]], 1.4, P.dark);
  for (let k = 1; k < 7; k++) { const t = k / 7; s += line(X + W * (0.55 + 0.4 * t), py - 4 - (py - 4 - Y + 10) * t, X + W * (0.68 + 0.4 * t), py - 4 - (py - 4 - Y + 10) * t, { sw: 1.4 }); }
  s += rect(X - 2, py, W + 4, 6, P.dark, { sw: 1 }) + shade(X - 2, py, W + 4, 6, 'vlines', 0.8);
  // what lives out there: pots, a folding chair, a can of butts
  if (r.chance(0.7)) s += prop('plant', X + 24, py, 1.4) + prop('plant', X + 42, py, 1.1);
  if (r.chance(0.4)) s += rect(X + 60, py - 10, 8, 10, P.red, { sw: 0.8 });
  if (c.wx === 'snow') s += rect(X - 2, py - 3, W + 4, 4, P.white, { sw: 0.8, rx: 2 }) + line(X, py - 56, X + W, py - 56, { sw: 3, stroke: P.white });
  return s;
}

function window(c) {
  const { r, o, hero } = c;
  const kind = kindOf(c, ['street', 'fireescape', 'airshaft', 'highrise']);
  const wall = r.pick(WALLS), FLOOR = 256, s0 = 1.8, fy = 294;
  const pose = o.pose || r.pick(['stand', 'stand', 'reach', 'sit']);
  const sitting = pose === 'sit' || pose === 'lie';
  const X = sitting ? 166 : 112, Y = 44, W = 176, H = 150, SY = Y + H; // glass, sill
  // what sits on the sill
  const p = o.prop || (c.wx === 'heat' ? r.pick(['ac', 'fan']) : null);
  const onSill = p && (SILL.includes(p) || (p === 'mug' && sitting));
  const onFloor = p && !onSill && (grounded(p) || ['umbrella', 'suitcase', 'basket', 'laundrybag', 'trashbag'].includes(p));
  const carry = p && !onSill && !onFloor ? p : null;
  // where the hero stands, to keep lit windows behind them from glowing through
  const hx = sitting ? 112 : pose === 'bend' || pose === 'crouch' ? 150 : r.pick([226, 238, 176]);
  const occ = sitting ? [[hx - 20, 140, hx + 50, 300]] : pose === 'bend' || pose === 'crouch' ? [[hx - 20, 140, hx + 60, 300]] : [[hx - 24, 106, hx + 24, 300]];
  if (c.comp.some(k => k.look)) occ.push([hx - 78, 120, hx - 30, 300]);
  if (onSill) occ.push([150, SY - 50, 260, SY]);
  let s = rect(0, 0, 400, FLOOR, wall, { sw: 0 }) + rect(0, 0, 400, 12, mix(wall, P.white, 0.4), { sw: 0 }) + line(0, 12, 400, 12, { sw: 1.2 });
  s += rect(0, FLOOR, 400, 44, r.pick([P.wood, '#b88a5e', '#9c7350']), { sw: 0 }) + shade(0, FLOOR, 400, 44, 'planks', 0.55) + line(0, FLOOR, 400, FLOOR);
  s += rect(0, FLOOR - 8, 400, 8, mix(wall, P.white, 0.4), { sw: 1.2 });
  // the view, then our fire escape, then the window itself
  let out = view(c, kind, X, Y, W, H, occ);
  if (kind === 'fireescape') out += fireEscape(c, X, Y, W, H);
  s += c.clip(rect(X, Y, W, H, '#fff', { sw: 0 }), out);
  const frameC = r.pick([P.white, P.cream, '#e9e4d6']), meet = Y + H * 0.5;
  s += rect(X - 12, Y - 12, W + 24, 12, frameC, { sw: 1.4 }) + rect(X - 12, Y, 12, H, frameC, { sw: 1.4 }) + rect(X + W, Y, 12, H, frameC, { sw: 1.4 });
  const bars = rect(X, Y, W, H, 'none', { sw: 2.4 }) + rect(X, meet - 4, W, 8, frameC, { sw: 1.4 }) + (r.chance(0.5) ? line(X + W / 2, Y, X + W / 2, SY, { sw: 2.6 }) : '')
    + rect(X + W / 2 - 7, meet - 7, 14, 4, P.mustard, { sw: 0.8 });
  s += bars;
  // a window guard (the city requires them where kids live) and the sill
  if (c.comp.some(k => k.kind === 'child' || k.kind === 'baby') || r.chance(0.25)) for (let x = X + 10; x < X + W; x += 16) s += line(x, SY - 44, x, SY, { sw: 1.8, stroke: P.dark });
  s += rect(X - 20, SY, W + 40, 10, frameC, { sw: 1.4 }) + rect(X - 14, SY + 10, W + 28, 6, frameC, { sw: 1.2 });
  // curtains or a roller shade
  const cur = r.pick([P.rose, P.sage, P.cream, P.sky, P.mustard, P.teal]);
  if (r.chance(0.6)) s += rect(X - 30, Y - 22, W + 60, 6, P.woodDark, { sw: 1, rx: 3 })
    + path(`M${X - 30} ${Y - 18}L${X + 4} ${Y - 18}Q${X - 4} ${Y + 60} ${X + 6} ${SY + 6}L${X - 34} ${SY + 6}Z`, cur, { sw: 1.3 })
    + path(`M${X + W + 30} ${Y - 18}L${X + W - 4} ${Y - 18}Q${X + W + 4} ${Y + 60} ${X + W - 6} ${SY + 6}L${X + W + 34} ${SY + 6}Z`, cur, { sw: 1.3 });
  else s += rect(X - 2, Y - 2, W + 4, r.range(14, 40), mix(P.cream, wall, 0.3), { sw: 1.2 }) + circle(X + W / 2, Y + 30, 2, 'none', { sw: 1 });
  // the radiator, a towel or a pot of water on it, the valve
  s += rect(X + 4, SY + 22, W - 8, FLOOR - SY - 26, '#b8c0c3', { sw: 1.4, rx: 3 });
  for (let x = X + 12; x < X + W - 8; x += 9) s += capsule([[x, SY + 26], [x, FLOOR - 8]], 4.6, '#c9d0d2');
  s += circle(X + W + 2, FLOOR - 14, 4, P.dark, { sw: 1 }) + capsule([[X + W - 4, FLOOR - 14], [X + W + 2, FLOOR - 14], [X + W + 2, FLOOR + 2]], 2.6, P.steel);
  if (r.chance(0.4)) s += rect(X + 30, SY + 18, 30, 26, r.pick([P.sky, P.rose, P.yellow]), { sw: 1.1 });
  // sill things: the chosen prop, a couple of plants or a cat
  const cat = c.comp.find(k => k.kind === 'cat');
  if (p === 'ac') {
    s += rect(X + 30, meet + 6, W - 60, SY - meet - 6, P.white, { sw: 1.2 }) + shade(X + 30, meet + 6, W - 60, SY - meet - 6, 'vlines', 0.7) + prop('ac', X + W / 2, SY, 2.4);
  } else if (onSill) s += prop(p, X + W * 0.42, SY, p === 'fan' ? 2.2 : 2);
  if (!onSill || p === 'mug') { if (r.chance(0.6)) s += prop('plant', X + 26, SY, 1.4); if (r.chance(0.4)) s += prop('candle', X + W - 24, SY, 1.4); }
  if (cat) s += animal('cat', X + W - 56, SY, 2, cat.color, true);
  if (onFloor) s += prop(p, sitting ? X + W + 30 : 340, fy - 6, p === 'umbrella' ? 1.4 : s0); // an umbrella left open to dry
  // the hero and company
  let fig = '';
  let i = 0;
  for (const k of c.comp) {
    if (k.kind === 'baby' || k.kind === 'cat') continue;
    const kx = hx - 54 - i * 40; i++;
    fig += k.look ? person(k.look, { x: kx, y: fy - 4, s: s0 * 0.98, face: 2, arm: 'down' }) : animal(k.kind, kx - 10, fy, s0 * 1.2, k.color);
  }
  const b = c.comp.find(k => k.kind === 'baby');
  if (sitting) {
    // an armchair turned to the glass
    const ch = r.pick([P.olive, P.rust, P.teal, P.plum]), cx = hx;
    fig += rect(cx - 32, fy - 100, 22, 100, ch, { rx: 6, sw: 1.4 });
    fig += person(hero, { x: cx, y: fy, s: s0, face: 1, pose: 'sit', arm: carry || p === 'mug' ? 'fwd' : 'lap', carry: carry || (p === 'mug' ? 'mug' : null) });
    fig += rect(cx - 30, fy - 58, 70, 26, ch, { rx: 6, sw: 1.4 }) + rect(cx - 30, fy - 34, 70, 34, mix(ch, INK, 0.2), { rx: 4, sw: 1.4 });
    if (b) fig += baby(b.look, cx + 20, fy - 70, s0);
  } else if (pose === 'bend' || pose === 'crouch') {
    fig += person(hero, { x: hx, y: fy, s: s0, face: 1, pose, arm: 'fwd', arm2: 'hang', carry });
  } else {
    fig += person(hero, { x: hx, y: fy, s: s0, face: 2, pose: 'stand', arm: pose === 'reach' ? 'up' : carry ? 'fwd' : 'down', arm2: pose === 'reach' ? 'up' : pose === 'lean' ? 'hip' : 'down', carry });
    if (b) fig += baby(b.look, hx + 9, fy - 86 * s0, s0);
  }
  s += fig;
  // after dark: the room unlit, the glass the brightest thing; a cool spill on the floor
  return s;
}

// ---- elevator -------------------------------------------------------------
// Inside the car, looking at the doors: the floor indicator over them, the button panel on the
// return, the certificate notice on the side wall. Riders face the doors (face 2); the hero stands
// at the panel in profile, looking up at the numbers or pressing a floor.
function elevator(c) {
  const { r, o, hero } = c;
  c.noTint = true; // lit the same at every hour
  const steel = r.pick(['#b9bfc0', '#c4c2b6', '#aeb5b8']), wood = r.chance(0.3);
  const wallC = wood ? mix(P.wood, P.sand, 0.4) : steel;
  const L = 56, R = 344, T = 22, B = 250; // the front wall's box in the one-point view
  let s = rect(0, 0, 400, 300, wallC, { sw: 0 });
  // side walls, ceiling, floor in perspective
  s += poly([[0, 0], [L, T], [L, B], [0, 300]], mix(wallC, INK, 0.12), { sw: 1.2 }) + poly([[400, 0], [R, T], [R, B], [400, 300]], mix(wallC, INK, 0.08), { sw: 1.2 });
  s += poly([[0, 0], [400, 0], [R, T], [L, T]], P.white, { sw: 1.2 });
  for (let i = 1; i < 6; i++) s += line(i * 66.6, 0, L + i * (R - L) / 6, T, { sw: 0.8, op: 0.5 });
  s += poly([[L, B], [R, B], [400, 300], [0, 300]], r.pick(['#5d5a55', '#6d6964', '#4f5a5e']), { sw: 1.2 }) + shade(0, B, 400, 50, 'dots', 0.5);
  s += rect(L, T, R - L, B - T, wallC, { sw: 1.4 });
  if (!wood) s += shade(L, T, R - L, B - T, 'vlines', 0.25); else s += shade(L, T, R - L, B - T, 'planks', 0.35);
  // handrails on the side walls, a padded blanket hook on one
  s += capsule([[0, 196], [L, 172]], 3.4, P.steel) + capsule([[400, 196], [R, 172]], 3.4, P.steel);
  if (r.chance(0.3)) s += poly([[2, 40], [L - 4, 48], [L - 4, 150], [2, 170]], P.navy, { sw: 1.2 }) + shade(2, 44, L - 6, 120, 'cross', 0.5);
  // the doors and the indicator over them
  const DX = 110, DW = 150, DY = 58;
  s += rect(DX - 8, DY - 8, DW + 16, B - DY + 8, mix(steel, INK, 0.2), { sw: 1.4 });
  s += rect(DX, DY, DW / 2, B - DY, steel, { sw: 1.4 }) + rect(DX + DW / 2, DY, DW / 2, B - DY, steel, { sw: 1.4 }) + shade(DX, DY, DW, B - DY, 'vlines', 0.35);
  s += path(`M${DX + 10} ${DY + 20}L${DX + 30} ${DY + 6}M${DX + 10} ${DY + 44}L${DX + 56} ${DY + 10}M${DX + DW / 2 + 10} ${DY + 40}L${DX + DW / 2 + 50} ${DY + 12}`, 'none', { sw: 1.4, stroke: P.white, op: 0.5 });
  const top = r.int(6, 42), fl = r.int(2, top), up = r.chance(0.5);
  s += rect(DX + DW / 2 - 30, 28, 60, 22, '#1e1c1a', { rx: 2, sw: 1.4 });
  s += text(DX + DW / 2 + 8, 45, fl, { size: 16, fill: '#ff6a3d', font: 'monospace', weight: 700 }) + poly(up ? [[DX + DW / 2 - 22, 44], [DX + DW / 2 - 12, 44], [DX + DW / 2 - 17, 34]] : [[DX + DW / 2 - 22, 35], [DX + DW / 2 - 12, 35], [DX + DW / 2 - 17, 45]], '#ff6a3d', { sw: 0 });
  // the button panel on the return
  const PX = 278, PY = 70, PW = 44, rows = Math.min(10, Math.ceil(top / 2)), mine = r.int(0, rows * 2 - 1);
  s += rect(PX, PY, PW, 150, mix(steel, P.white, 0.25), { rx: 2, sw: 1.4 });
  s += rect(PX + 6, PY + 6, PW - 12, 14, '#1e1c1a', { rx: 1.5, sw: 0.8 }) + text(PX + PW / 2, PY + 17, fl, { size: 10, fill: '#ff6a3d', font: 'monospace', weight: 700 });
  const gap = Math.min(11, 96 / rows);
  for (let j = 0; j < rows; j++) for (let i = 0; i < 2; i++) {
    const k = j * 2 + i, bx = PX + 14 + i * 16, by = PY + 120 - j * gap, n = k === 0 ? 'L' : k + 1;
    if (k >= top) continue;
    s += circle(bx, by, 4, k === mine ? '#ffd27a' : P.white, { sw: 1 }) + text(bx + (i ? 7.5 : -7.5), by + 1.6, n, { size: 4.2 });
  }
  s += circle(PX + 14, PY + 134, 4, P.white, { sw: 1 }) + path(`M${PX + 11.5} ${PY + 134}l2 -2v4zM${PX + 16.5} ${PY + 134}l-2 -2v4z`, INK, { sw: 0 });
  s += circle(PX + 30, PY + 134, 4, P.white, { sw: 1 }) + path(`M${PX + 27} ${PY + 132}l2 2l-2 2M${PX + 33} ${PY + 132}l-2 2l2 2`, 'none', { sw: 0.7 });
  s += circle(PX + 22, PY + 144, 4.4, P.yellow, { sw: 1 }) + text(PX + 22, PY + 145.6, '!', { size: 5, weight: 'bold' });
  s += rect(PX + 8, PY + 156, PW - 16, 18, P.red, { rx: 1.5, sw: 1 }) + text(PX + PW / 2, PY + 164, 'FIREFIGHTER', { size: 4.2, fill: P.white }) + circle(PX + PW / 2, PY + 169, 2, P.mustard, { sw: 0.6 });
  // on the right side wall: the certificate notice and the capacity plate
  const notice = (x, y, w, h, fill) => poly([[x, y], [x + w, y - w * 0.36], [x + w, y - w * 0.36 + h], [x, y + h]], fill, { sw: 1.1 });
  s += notice(350, 76, 40, 46, P.white) + line(354, 82, 386, 70, { sw: 1.2 }) + line(354, 90, 384, 79, { sw: 0.7, op: 0.6 }) + line(354, 96, 380, 87, { sw: 0.7, op: 0.6 }) + line(354, 102, 384, 91, { sw: 0.7, op: 0.6 }) + line(354, 108, 378, 99, { sw: 0.7, op: 0.6 });
  s += text(370, 78, 'CERT. ON FILE', { size: 4.2, rot: -20 });
  s += notice(352, 130, 34, 14, P.mustard) + text(368, 135, '2500 LBS', { size: 4.2, rot: -20 });
  // a taped-up building notice beside the doors
  if (r.chance(0.6)) s += rect(70, 84, 30, 40, r.pick([P.white, P.yellow, P.pink]), { sw: 1 }) + rect(80, 81, 10, 5, P.sand, { sw: 0.6, op: 0.9 }) + text(85, 94, r.pick(['WATER OFF', 'NOTICE', 'MOVING?', 'LOST CAT']), { size: 4.2, weight: 'bold' }) + Array.from({ length: 4 }, (_, i) => line(74, 102 + i * 5, 74 + r.int(12, 22), 102 + i * 5, { sw: 0.7, op: 0.5 })).join('');
  // the ceiling light: a bright panel (no glow needed, the car is all light)
  s += poly([[120, 4], [280, 4], [270, 16], [130, 16]], '#fff9e0', { sw: 1.1 });
  // riders: a back row higher and smaller, a front row; all face the doors
  const n = [0, r.int(1, 2), r.int(3, 4), r.int(5, 6)][o.crowd ?? r.int(0, 2)];
  const backX = [130, 196, 92, 160], frontX = [96, 150, 330];
  let fig = '';
  for (let i = 0; i < Math.min(n, 3); i++) fig += person(c.extra(), { x: backX[i] + r.int(-6, 6), y: 268, s: 1.55, face: 2, arm: r.pick(['down', 'down', 'fwd']), carry: r.pick([null, null, 'phone', 'coffee']) });
  // the hero, at the panel
  const p = o.prop, s0 = 1.75, hx = 256, fy = 292;
  const press = o.pose === 'reach' || (o.pose !== 'bend' && r.chance(0.35));
  const carry = p && !grounded(p) ? p : null;
  const kids = c.comp.filter(k => k.kind !== 'baby');
  kids.forEach((k, i) => { const kx = 200 - i * 46; fig += k.look ? person(k.look, { x: kx, y: fy - 2, s: s0 * 0.98, face: 2, arm: 'down' }) : animal(k.kind, kx, fy, s0 * 1.2, k.color); });
  if (grounded(p)) fig += prop(p, hx - 40, fy + 2, s0);
  if (press && carry) fig += prop(carry, hx + 10 * s0, fy - 50 * s0, s0, { anchor: 'grip' });
  fig += person(hero, { x: hx, y: fy, s: s0, face: 1, pose: o.pose === 'lean' ? 'lean' : o.pose === 'bend' ? 'bend' : 'stand', arm: press ? 'fwd' : carry ? 'low' : 'down', arm2: press && carry ? 'low' : 'down', carry: press ? null : carry });
  fig += chestBaby(c, hx, fy, s0, 1);
  for (let i = 3; i < n; i++) fig += person(c.extra(), { x: frontX[i - 3] + r.int(-8, 8), y: 304, s: 1.95, face: 2, arm: r.pick(['down', 'fwd']) });
  return s + fig;
}

export const scenes = { doorway, hallway, window, elevator };
