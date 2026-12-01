// work.js — where the work gets done: counters, offices, kitchens, job sites, waiting rooms,
// the phone in the hand and the still life. See dev/SCENES.md.
import { P, INK, rect, circle, ellipse, path, poly, line, text, g, capsule, shade, pat, mix, sky, precip, pool, scaled } from '../ink.js';
import { person, head, baby, animal } from '../figure.js';
import { prop, PROPS } from '../props.js';

// ---- shared bits ----------------------------------------------------------
const kindOf = (c, list) => (list.includes(c.o.kind) ? c.o.kind : c.r.pick(list));
const fit = (str, w, max) => Math.max(4, Math.min(max, w / (String(str).length * 0.52 + 0.6)));
// a lettered sign: text fitted to the box
function board(x, y, w, h, str, fill = P.white, ink = INK, o = {}) {
  const size = fit(str, w - 4, o.size || h * 0.72);
  return rect(x, y, w, h, fill, { rx: o.rx ?? 1.5, sw: o.sw ?? 1.2 }) + text(x + w / 2, y + h / 2 + size * 0.34, str, { size, fill: ink, ls: o.ls });
}
// draw it, and after dark (in a tinted scene) draw it again at full brightness
const lite = (c, svg) => { if (c.dark && !c.noTint) c.lit(svg); return svg; };
const tube = (x, y, w) => rect(x, y, w, 6, '#fffbe6', { rx: 3 });
const HOUR = { late: 2.6, dawn: 5.9, morning: 8.75, midday: 12.4, afternoon: 15.8, dusk: 18.5, night: 22.2 };
const clockStr = c => { const h = HOUR[c.t], hh = Math.floor(h), m = Math.round((h % 1) * 60); return `${((hh + 11) % 12) + 1}:${String(m).padStart(2, '0')}`; };
const ampm = c => (HOUR[c.t] >= 12 ? 'PM' : 'AM');
function wallClock(c, x, y, rr) {
  const h = HOUR[c.t], ma = (h % 1) * 2 * Math.PI, ha = ((h % 12) / 12) * 2 * Math.PI;
  let s = circle(x, y, rr, P.white, { sw: 1.6 });
  for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; s += line(x + Math.sin(a) * rr * 0.78, y - Math.cos(a) * rr * 0.78, x + Math.sin(a) * rr * 0.9, y - Math.cos(a) * rr * 0.9, { sw: 0.8 }); }
  return s + line(x, y, x + Math.sin(ha) * rr * 0.5, y - Math.cos(ha) * rr * 0.5, { sw: 1.8 }) + line(x, y, x + Math.sin(ma) * rr * 0.76, y - Math.cos(ma) * rr * 0.76, { sw: 1 });
}
// a glazed opening onto the street with no skyline (safe to stand people in front of)
function daylight(c, x, y, w, h, o = {}) {
  let s = sky(c, x, y, w, h, { skyline: false, orb: false });
  if (o.street !== false) s += rect(x, y + h * 0.62, w, h * 0.2, mix(c.T.sky[1], P.slate, c.dark ? 0.8 : 0.5), { sw: 0 }) + rect(x, y + h * 0.82, w, h * 0.18, mix(P.concrete, c.T.sky[1], 0.4), { sw: 0 });
  return s;
}
const steam = (x, y, n = 3, h = 22) => Array.from({ length: n }, (_, i) => path(`M${x + i * 7} ${y}q-4 ${-h / 4} 0 ${-h / 2}t0 ${-h / 2}`, 'none', { sw: 1, stroke: P.white, op: 0.9 })).join('');
const flame = (x, y, k = 1) => path(`M${x - 4 * k} ${y}Q${x - 5 * k} ${y - 6 * k} ${x} ${y - 11 * k}Q${x + 5 * k} ${y - 6 * k} ${x + 4 * k} ${y}Z`, P.orange, { sw: 1 }) + path(`M${x - 1.8 * k} ${y}Q${x - 2 * k} ${y - 3 * k} ${x} ${y - 6 * k}Q${x + 2 * k} ${y - 3 * k} ${x + 1.8 * k} ${y}Z`, P.yellow, { sw: 0 });
const scribble = (r, x, y, w, rows, gap = 4, o = {}) => Array.from({ length: rows }, (_, i) => line(x, y + i * gap, x + w * r.range(0.55, 1), y + i * gap, { sw: 0.8, op: 0.55, ...o })).join('');
const stance = (p, def = 'stand') => ({ stand: 'stand', walk: 'walk', lean: 'lean', bend: 'bend', crouch: 'crouch', sit: 'sit', reach: 'stand' }[p] || def);
const grounded = name => !!(name && PROPS[name] && PROPS[name].ground);

// companions standing in a row from x, stepping dir; babies ride on the hero's chest
function entourage(c, x, y, s, dir, face) {
  let out = '', i = 0;
  for (const k of c.comp) {
    if (k.kind === 'baby') continue;
    const cx = x + dir * i * 24 * s; i++;
    out += k.look ? person(k.look, { x: cx, y, s, face, arm: 'down' }) : animal(k.kind, cx, y, s, k.color, face === -1);
  }
  return out;
}
const chestBaby = (c, x, y, s, f) => { const b = c.comp.find(k => k.kind === 'baby'); return b ? baby(b.look, x + f * 6 * s, y - 62 * s, s) : ''; };
const hardhat = (L, col = P.yellow) => ({ ...L, hair: 'cap', cloth: col });
// a row of rooftops with windows lit inline (safe to stand people in front of; c.lit would paint over them)
function cityline(c, x, y, w, h) {
  const r = c.r;
  let s = '', bx = x - 4;
  const base = mix(c.T.sky[1], P.slate, c.dark ? 0.75 : 0.45);
  while (bx < x + w) {
    const bw = r.range(16, 38), bh = r.range(h * 0.3, h), by = y + h - bh, col = mix(base, r.pick([P.brick, P.sand, P.slate]), 0.25);
    s += rect(bx, by, bw, bh + 2, col, { sw: 1.2 });
    for (let wy = by + 4; wy < y + h - 4; wy += 7) for (let wx = bx + 3; wx < bx + bw - 4; wx += 6) s += rect(wx, wy, 3, 4, c.dark && r.chance(0.45) ? P.glow : mix(col, INK, 0.3), { sw: 0 });
    bx += bw;
  }
  return c.clip(rect(x, y, w, h, '#fff', { sw: 0 }), s);
}
// a carton with tape and a label
function carton(r, x, y, w, h, col) {
  const k = col || r.pick([P.wood, '#b98a5a', '#c49a68', P.sand]);
  return rect(x, y, w, h, k, { sw: 1.3 }) + line(x + w / 2, y, x + w / 2, y + h * 0.3, { sw: 2.2, stroke: mix(k, '#ffffff', 0.45) }) + (w > 22 && r.chance(0.6) ? rect(x + w * 0.58, y + h * 0.5, w * 0.3, h * 0.3, P.white, { sw: 0.7 }) : '');
}

// ---- counter ----------------------------------------------------------------
const COUNTERS = ['deli', 'cafe', 'pharmacy', 'post', 'bank', 'dmv', 'remit', 'retail', 'atm'];
const SHOP = {
  deli: ["SAL'S DELI", 'CORNER DELI', 'LUCKY DELI & GRILL', 'A-1 DELI'],
  cafe: ['DAILY GRIND', 'CAFE LUNA', 'THE PERCOLATOR', 'CAFECITO'],
  pharmacy: ['PHARMACY', 'FARMACIA', 'GOOD HEALTH RX'],
  post: ['POST OFFICE', 'STATION B POST OFFICE'],
  bank: ['SAVINGS BANK', 'BOROUGH FEDERAL', 'CREDIT UNION'],
  dmv: ['MOTOR VEHICLES', 'LICENSE CENTER'],
  remit: ['ENVIOS', 'SEND MONEY', 'ENVIOS Y MAS', 'MONEY TRANSFER'],
  retail: ['HARDWARE', 'VARIETY', 'PANADERIA', 'DISCOUNT', 'HOUSEWARES'],
};
// wall, fascia, floor, floor pattern, counter body
const SHOPCOL = {
  deli: [P.cream, P.red, '#d8d2c2', 'checker', P.white], cafe: ['#dfe3cf', P.teal, P.wood, 'planks', P.woodDark],
  pharmacy: [P.white, P.blue, '#d9dcd6', 'tile', P.white], post: ['#dfe2dc', P.navy, '#b9b3a6', 'tile', P.slate],
  bank: [P.sand, P.green, '#c9bfa6', 'tile', P.woodDark], dmv: ['#d8d3bd', P.slate, '#aaa698', 'dots', '#8d8a7c'],
  remit: ['#f3e3a8', P.blue, '#c9c2b0', 'tile', P.yellow], retail: [P.cream, P.rust, '#bfb8a8', 'planks', P.sage],
};
const COUNTERPROP = { deli: 'sandwich', cafe: 'coffee', pharmacy: 'pill', post: 'package', bank: 'cash', dmv: 'form', remit: 'cash', retail: 'receipt' };

function shopDoor(c, x = 356) {
  return daylight(c, x, 72, 60, 160) + rect(x, 72, 60, 160, 'none', { sw: 2.4 }) + line(x + 4, 150, x + 4, 176, { sw: 3 })
    + board(x + 10, 96, 30, 11, 'PUSH', P.white, INK, { size: 6 });
}
function ropeLine(x0, x1, y) {
  let s = '';
  for (const x of [x0, x1]) s += capsule([[x, y], [x, y - 44]], 3, P.mustard) + ellipse(x, y, 8, 2.6, P.mustard) + circle(x, y - 46, 3, P.mustard);
  return s + path(`M${x0} ${y - 40}Q${(x0 + x1) / 2} ${y - 22} ${x1} ${y - 40}`, 'none', { sw: 3.4, stroke: P.red });
}

const BACK = {
  deli(c) {
    const { r } = c;
    let s = rect(12, 68, 140, 26, P.dark, { rx: 1.5 });
    for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) { const x = 19 + i * 45, y = 76 + j * 9; s += line(x, y, x + r.int(16, 27), y, { stroke: P.cream, sw: 1.6 }) + line(x + 32, y, x + 38, y, { stroke: P.yellow, sw: 1.6 }); }
    s += line(6, 104, 120, 104, { sw: 2 });
    for (let i = 0; i < 5; i++) { const x = 16 + i * 23, l = r.int(20, 36); s += line(x, 104, x, 110, { sw: 1 }) + capsule([[x, 113], [x, 110 + l]], 7.5, r.pick([P.brick, P.rust, P.red, P.sand])); }
    // back counter with the slicer, the paper roll and a jar of pickles
    s += rect(-2, 192, 126, 44, P.steel) + shade(-2, 196, 126, 40, 'vlines', 0.4) + rect(-2, 186, 130, 6, P.white, { rx: 1 });
    s += rect(30, 172, 50, 14, P.white, { rx: 3 }) + rect(30, 150, 9, 24, P.steel, { rx: 1 }) + circle(60, 160, 16, '#d5dbde') + circle(60, 160, 11, 'none', { sw: 0.8, op: 0.5 }) + circle(60, 160, 3, P.dark) + path('M44 160A16 16 0 0 1 60 144', 'none', { sw: 3.2 }) + circle(84, 176, 2, P.red, { sw: 0.8 });
    s += rect(94, 166, 22, 20, P.sea, { rx: 3, op: 0.8 }) + rect(96, 162, 18, 5, P.white, { rx: 1 }) + ellipse(102, 178, 3, 5, P.green, { sw: 0.8 }) + ellipse(109, 176, 3, 5, P.green, { sw: 0.8 });
    s += rect(2, 170, 20, 16, P.white, { rx: 2 }) + line(2, 178, 22, 178, { sw: 0.8, op: 0.5 });
    // customer side: chip rack, drinks sign
    s += rect(296, 120, 44, 112, 'none', { sw: 1.6 });
    for (let j = 0; j < 4; j++) { s += line(296, 146 + j * 26, 340, 146 + j * 26, { sw: 1.4 }); for (let i = 0; i < 3; i++) s += rect(299 + i * 13.5, 126 + j * 26, 11, 19, r.pick([P.yellow, P.red, P.orange, P.blue, P.green, P.plum]), { rx: 2, sw: 1 }); }
    s += board(290, 72, 56, 14, 'CASH ONLY', P.white, P.red) + board(290, 90, 56, 14, 'HOT COFFEE $1.50', P.yellow, INK);
    return s + shopDoor(c);
  },
  cafe(c) {
    const { r } = c;
    let s = rect(10, 68, 144, 34, P.dark, { rx: 1.5 }) + text(46, 79, 'ESPRESSO', { size: 6, fill: P.cream }) + text(118, 79, 'TEA', { size: 6, fill: P.cream });
    for (let i = 0; i < 2; i++) for (let j = 0; j < 3; j++) { const x = 18 + i * 72, y = 85 + j * 5.5; s += line(x, y, x + r.int(26, 40), y, { stroke: P.cream, sw: 1.2, op: 0.8 }) + line(x + 52, y, x + 58, y, { stroke: P.yellow, sw: 1.2 }); }
    // shelf of syrups and stacked cups
    s += line(0, 132, 118, 132, { sw: 2.4 });
    for (let i = 0; i < 4; i++) s += rect(8 + i * 13, 110, 8, 22, r.pick([P.rust, P.mustard, P.plum, P.green]), { rx: 2, sw: 1.1 }) + rect(10 + i * 13, 105, 4, 6, P.dark, { sw: 0.8 });
    for (let i = 0; i < 3; i++) s += poly([[70 + i * 14, 132], [80 + i * 14, 132], [82 + i * 14, 108], [68 + i * 14, 108]], P.white, { sw: 1.1 }) + line(68 + i * 14, 114, 82 + i * 14, 114, { sw: 0.7, op: 0.5 }) + line(68 + i * 14, 120, 82 + i * 14, 120, { sw: 0.7, op: 0.5 });
    // back counter: the espresso machine, grinder, knock box
    s += rect(-2, 192, 126, 44, P.woodDark) + rect(-2, 186, 130, 6, P.cream, { rx: 1 });
    s += rect(20, 148, 74, 38, P.red, { rx: 4 }) + rect(20, 142, 74, 9, P.steel, { rx: 2 }) + rect(26, 168, 62, 18, P.steel, { sw: 1.2 });
    for (const x of [40, 62]) s += rect(x - 5, 160, 10, 6, P.dark, { rx: 1 }) + capsule([[x + 5, 164], [x + 15, 166]], 2.4, P.dark) + rect(x - 3, 174, 7, 8, P.white, { sw: 1 });
    s += circle(30, 156, 3, P.white, { sw: 1 }) + circle(84, 156, 3, P.white, { sw: 1 }) + capsule([[88, 168], [96, 182]], 1.6, P.steel) + steam(96, 164, 2, 16);
    for (let i = 0; i < 5; i++) s += rect(26 + i * 12, 137, 9, 6, P.white, { rx: 1, sw: 1 });
    s += poly([[102, 186], [118, 186], [115, 164], [105, 164]], P.dark) + poly([[104, 164], [116, 164], [120, 150], [100, 150]], P.sea, { op: 0.8 });
    // customer side: a bench of mismatched notices, a plant, the door
    s += rect(292, 76, 52, 62, P.wood, { sw: 1.4 });
    for (let i = 0; i < 5; i++) s += rect(296 + (i % 2) * 24 + r.int(-1, 2), 80 + (i >> 1) * 19, 20, 15, r.pick([P.white, P.yellow, P.pink, P.sky]), { sw: 0.8 }) + circle(306 + (i % 2) * 24, 82 + (i >> 1) * 19, 1, P.red, { sw: 0 });
    s += rect(300, 206, 26, 26, P.rust, { rx: 2 }) + path('M313 206Q300 170 296 160M313 206Q316 176 326 158M313 206Q312 180 310 150', 'none', { sw: 1.4, stroke: P.green }) + ellipse(296, 160, 6, 4, P.green) + ellipse(326, 158, 6, 4, P.green) + ellipse(310, 150, 5, 6, P.green);
    return s + shopDoor(c);
  },
  pharmacy(c) {
    const { r } = c;
    // will-call shelves: white bags hung by letter
    let s = rect(-2, 66, 160, 124, '#e9ecea', { sw: 1.4 });
    const letters = ['A-C', 'D-G', 'H-L', 'M-R', 'S-Z'];
    for (let j = 0; j < 3; j++) {
      s += line(-2, 104 + j * 40, 158, 104 + j * 40, { sw: 2 });
      for (let i = 0; i < 6; i++) {
        if (r.chance(0.18)) continue;
        const x = 4 + i * 26, y = 80 + j * 40;
        s += rect(x, y, 18, 24, P.white, { sw: 1.1 }) + poly([[x, y], [x + 18, y], [x + 16, y - 5], [x + 2, y - 5]], P.white, { sw: 1 }) + rect(x + 3, y + 6, 12, 8, r.pick([P.sky, P.pink, P.yellow]), { sw: 0.6 }) + line(x + 5, y + 18, x + 13, y + 18, { sw: 0.7, op: 0.5 });
      }
    }
    for (let i = 0; i < 5; i++) s += board(2 + i * 31, 66, 28, 9, letters[i], P.blue, P.white, { size: 5.5, sw: 0.8 });
    s += rect(-2, 192, 126, 44, P.white) + rect(-2, 186, 130, 6, P.steel, { rx: 1 }) + rect(64, 164, 34, 22, P.dark, { rx: 2 }) + rect(67, 167, 28, 15, P.sky, { sw: 0.8 }) + rect(8, 168, 9, 18, P.orange, { rx: 2, sw: 1 }) + rect(7, 165, 11, 4, P.white, { sw: 0.8 }) + rect(22, 172, 8, 14, P.orange, { rx: 2, sw: 1 }) + rect(21, 169, 10, 4, P.white, { sw: 0.8 });
    // hanging signs and the front-of-store aisle
    s += line(182, 62, 182, 70, { sw: 1 }) + line(246, 62, 246, 70, { sw: 1 }) + board(160, 70, 44, 15, 'PICK UP', P.blue, P.white) + board(214, 70, 58, 15, 'DROP OFF', P.green, P.white);
    s += rect(292, 96, 66, 136, P.white, { sw: 1.5 });
    for (let j = 0; j < 5; j++) { s += line(292, 120 + j * 26, 358, 120 + j * 26, { sw: 1.5 }); for (let i = 0; i < 6; i++) s += rect(295 + i * 10.4, 120 + j * 26 - r.int(12, 18), 8, 0, P.white) + rect(295 + i * 10.4, 104 + j * 26 + r.int(0, 5), 8, 14, r.pick([P.white, P.sky, P.rose, P.sage, P.mustard, P.red]), { rx: 1, sw: 0.9 }); }
    s += board(292, 72, 66, 16, 'COUGH & COLD', P.white, P.blue) + board(366, 72, 40, 16, 'VITAMINS', P.white, P.blue);
    s += rect(370, 96, 40, 136, P.white, { sw: 1.5 });
    for (let j = 0; j < 5; j++) s += line(370, 120 + j * 26, 400, 120 + j * 26, { sw: 1.5 }) + rect(374, 104 + j * 26, 9, 15, P.mustard, { rx: 2, sw: 0.9 }) + rect(386, 106 + j * 26, 9, 13, P.rust, { rx: 2, sw: 0.9 });
    return s;
  },
  post(c) {
    const { r } = c;
    // sorting cases and tubs of parcels behind the window
    let s = rect(4, 70, 150, 84, P.wood, { sw: 1.5 });
    for (let j = 0; j < 4; j++) for (let i = 0; i < 7; i++) { const x = 8 + i * 20.8, y = 74 + j * 20; s += rect(x, y, 18, 17, P.woodDark, { sw: 0.9 }); if (r.chance(0.7)) s += rect(x + 2, y + r.int(5, 10), r.int(8, 14), 17 - 10, P.white, { sw: 0.6 }); }
    s += rect(-2, 192, 126, 44, P.slate) + rect(-2, 186, 130, 6, P.gray, { rx: 1 });
    s += carton(r, 6, 160, 34, 26) + carton(r, 44, 168, 26, 18) + carton(r, 48, 152, 20, 16) + rect(78, 164, 40, 22, P.white, { rx: 2 }) + shade(78, 164, 40, 22, 'hlines', 0.4) + text(98, 180, 'MAIL', { size: 7, fill: P.blue });
    // lobby wall: the forms rack, a poster of stamps, the wanted clipboard
    s += rect(290, 100, 58, 78, P.steel, { sw: 1.5 });
    for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) s += rect(294 + i * 18, 106 + j * 24, 14, 18, r.pick([P.white, P.cream, P.sky, P.pink, P.yellow]), { sw: 0.9 }) + rect(293 + i * 18, 118 + j * 24, 16, 8, P.steel, { sw: 0.9 });
    s += board(290, 84, 58, 13, 'FORMS', P.navy, P.white);
    s += rect(290, 186, 58, 6, P.gray, { rx: 1 }) + line(300, 192, 300, 232, { sw: 2 }) + line(338, 192, 338, 232, { sw: 2 }) + line(318, 186, 324, 176, { sw: 1 }) + path('M324 176q6 6 2 10', 'none', { sw: 0.8 });
    s += rect(356, 78, 50, 62, P.white, { sw: 1.3 }) + text(380, 90, 'STAMPS', { size: 7, fill: P.navy });
    for (let i = 0; i < 4; i++) s += rect(361 + (i % 2) * 20, 96 + (i >> 1) * 20, 15, 15, r.pick([P.red, P.blue, P.green, P.mustard]), { sw: 0.8, dash: '1.5 1.5' });
    s += rect(360, 150, 30, 82, P.blue, { rx: 3 }) + rect(364, 162, 22, 6, P.dark, { rx: 1, sw: 1 }) + text(375, 186, 'MAIL', { size: 7, fill: P.white });
    return s;
  },
  bank(c) {
    const { r } = c;
    // behind the line: vault door, cash drawers, a wall of beige
    let s = circle(64, 128, 40, P.steel) + circle(64, 128, 33, '#aeb8bd') + circle(64, 128, 9, P.dark);
    for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; s += capsule([[64 + Math.cos(a) * 9, 128 + Math.sin(a) * 9], [64 + Math.cos(a) * 21, 128 + Math.sin(a) * 21]], 2.4, P.dark); }
    for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; s += circle(64 + Math.cos(a) * 36.5, 128 + Math.sin(a) * 36.5, 1.4, P.dark, { sw: 0 }); }
    s += rect(-2, 192, 126, 44, P.woodDark) + rect(-2, 186, 130, 6, P.wood, { rx: 1 }) + rect(8, 198, 44, 12, P.wood, { sw: 1 }) + rect(58, 198, 44, 12, P.wood, { sw: 1 }) + circle(30, 204, 1.6, P.mustard, { sw: 0.8 }) + circle(80, 204, 1.6, P.mustard, { sw: 0.8 });
    s += rect(106, 162, 16, 24, P.dark, { rx: 2 }) + rect(108, 165, 12, 9, P.sage, { sw: 0.7 });
    // lobby: rates board, deposit-slip desk with pens on chains, rope line
    s += rect(288, 70, 64, 44, P.green, { rx: 1.5 }) + text(320, 81, 'TODAY’S RATES', { size: 5.5, fill: P.cream });
    for (let j = 0; j < 3; j++) s += line(294, 89 + j * 8, 324, 89 + j * 8, { stroke: P.cream, sw: 1.3 }) + text(340, 91 + j * 8, `${r.int(0, 4)}.${r.int(10, 95)}%`, { size: 5.5, fill: P.yellow });
    s += rect(362, 158, 44, 8, P.wood, { rx: 1 }) + rect(368, 166, 34, 66, P.woodDark) + rect(368, 144, 6, 14, P.cream, { sw: 0.8 }) + rect(378, 144, 6, 14, P.pink, { sw: 0.8 }) + rect(388, 144, 6, 14, P.sky, { sw: 0.8 }) + path('M366 158q-8 14 -2 22', 'none', { sw: 0.8 });
    s += wallClock(c, 376, 96, 13);
    return s + ropeLine(300, 352, 258);
  },
  dmv(c) {
    const { r } = c;
    // camera station with the blue backdrop, eye chart, filing
    let s = rect(8, 84, 54, 76, P.blue, { sw: 1.4 }) + line(8, 84, 62, 84, { sw: 3 });
    s += rect(84, 78, 34, 56, P.white, { sw: 1.2 }) + text(101, 91, 'E', { size: 12 }) + text(101, 102, 'F P', { size: 8 }) + text(101, 111, 'T O Z', { size: 6 }) + text(101, 119, 'L P E D', { size: 5 }) + text(101, 127, 'P E C F D', { size: 4 });
    s += rect(-2, 192, 126, 44, '#8d8a7c') + rect(-2, 186, 130, 6, P.gray, { rx: 1 });
    for (let i = 0; i < 3; i++) s += rect(6 + i * 38, 198, 32, 14, '#a5a293', { sw: 1 }) + rect(16 + i * 38, 202, 12, 4, P.white, { sw: 0.6 }) + rect(6 + i * 38, 216, 32, 14, '#a5a293', { sw: 1 });
    s += capsule([[40, 186], [40, 150]], 2.4, P.dark) + rect(30, 138, 20, 14, P.dark, { rx: 2 }) + circle(50, 145, 4, P.steel);
    s += rect(72, 166, 40, 20, P.cream, { rx: 2 }) + rect(75, 169, 26, 13, P.dark, { sw: 0.8 }) + rect(86, 160, 22, 8, P.white, { sw: 0.8 });
    // public side: NOW SERVING, the rules, the rope
    const n = r.int(101, 498), w = r.int(2, 9);
    s += rect(282, 68, 84, 44, '#1e1c1a', { rx: 2 }) + text(324, 80, 'NOW SERVING', { size: 6.5, fill: P.cream });
    s += text(308, 103, `${r.pick(['A', 'B', 'C', 'F'])}${n}`, { size: 17, fill: P.red, font: 'monospace', weight: 700 }) + text(350, 91, 'WINDOW', { size: 4.2, fill: P.cream }) + text(350, 105, w, { size: 13, fill: P.red, font: 'monospace', weight: 700 });
    s += board(160, 66, 80, 16, `WINDOW ${w}`, P.slate, P.white);
    s += board(374, 70, 40, 12, 'NO CELL', P.white, P.red, { size: 5 }) + board(374, 86, 40, 12, 'HAVE 6 PTS', P.white, INK, { size: 4.6 }) + board(374, 102, 40, 12, 'OF ID READY', P.white, INK, { size: 4.6 });
    for (let i = 0; i < 4; i++) s += rect(290 + i * 28, 150, 24, 22, P.orange, { rx: 3, sw: 1.2 }) + rect(290 + i * 28, 172, 24, 6, P.orange, { rx: 2, sw: 1.2 }) + line(294 + i * 28, 178, 294 + i * 28, 232, { sw: 1.6 }) + line(310 + i * 28, 178, 310 + i * 28, 232, { sw: 1.6 });
    return s;
  },
  remit(c) {
    const { r } = c;
    // rate board: where the money goes
    const rows = [['DOP', 58 + r.int(0, 3)], ['MXN', 17 + r.int(0, 2)], ['COP', 3900 + r.int(0, 300)], ['BDT', 109 + r.int(0, 9)], ['GHS', 12 + r.int(0, 3)]];
    let s = rect(8, 68, 112, 76, '#1e1c1a', { rx: 2 }) + text(64, 80, 'TASA DE HOY · RATES', { size: 6, fill: P.yellow });
    rows.forEach(([k, v], i) => { s += circle(18, 89 + i * 11.5, 3.4, [P.red, P.green, P.yellow, P.teal, P.orange][i], { sw: 0.6 }) + text(27, 92 + i * 11.5, k, { size: 7, fill: P.cream, anchor: 'start' }) + text(112, 92 + i * 11.5, `${v}.${r.int(10, 95)}`, { size: 7, fill: P.glow, anchor: 'end', font: 'monospace' }); });
    s += rect(-2, 192, 126, 44, P.yellow) + rect(-2, 186, 130, 6, P.white, { rx: 1 });
    s += rect(8, 160, 30, 26, P.cream, { rx: 2 }) + rect(11, 163, 24, 12, P.dark, { sw: 0.8 }) + rect(48, 170, 32, 16, P.dark, { rx: 2 }) + rect(54, 162, 20, 10, P.white, { sw: 0.8 }) + rect(92, 172, 24, 14, P.steel, { rx: 1 }) + line(96, 178, 112, 178, { sw: 0.8 });
    // storefront side: phone cards, bunting, the door, a row of call booths' worth of posters
    for (let i = 0; i < 9; i++) s += poly([[240 + i * 20, 62], [258 + i * 20, 62], [249 + i * 20, 76]], [P.red, P.yellow, P.green, P.blue, P.white, P.orange][i % 6], { sw: 0.9 });
    s += rect(288, 84, 62, 86, P.white, { sw: 1.4 }) + board(288, 84, 62, 12, 'PHONE CARDS', P.red, P.white, { size: 6 });
    for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) s += rect(292 + i * 14.5, 100 + j * 17, 11.5, 14, r.pick([P.blue, P.red, P.green, P.orange, P.plum, P.teal]), { rx: 1, sw: 0.8 }) + text(297.8 + i * 14.5, 111 + j * 17, `$${r.pick([2, 5, 10])}`, { size: 5, fill: P.white });
    s += board(288, 176, 62, 13, 'PAGUE SUS BILLS', P.yellow, P.blue, { size: 5.5 }) + board(288, 192, 62, 13, 'ENVIOS · CELULAR', P.blue, P.white, { size: 5.5 });
    return s + shopDoor(c);
  },
  retail(c) {
    const { r } = c;
    // pegboard and shelves behind the register
    let s = rect(-2, 66, 160, 62, P.sand, { sw: 1.4 }) + shade(-2, 66, 160, 62, 'dots', 0.5);
    for (let i = 0; i < 7; i++) { const x = 8 + i * 21, k = r.int(0, 3); s += line(x + 5, 72, x + 5, 78, { sw: 1 }) + (k === 0 ? rect(x, 78, 10, 30, r.pick([P.red, P.blue, P.yellow]), { rx: 1, sw: 1 }) : k === 1 ? capsule([[x + 5, 80], [x + 5, 112]], 3, P.steel) + rect(x + 1, 106, 8, 12, P.woodDark, { rx: 1.5, sw: 1 }) : k === 2 ? circle(x + 5, 90, 9, 'none', { sw: 3 }) : rect(x - 1, 78, 12, 16, P.white, { sw: 0.9 }) + rect(x + 1, 82, 8, 9, r.pick([P.orange, P.green]), { sw: 0.6 })); }
    for (let j = 0; j < 2; j++) { s += line(-2, 158 + j * 28, 124, 158 + j * 28, { sw: 2 }); if (j === 0) for (let i = 0; i < 8; i++) { const h = r.int(14, 24); s += rect(2 + i * 15, 158 - h, 12, h, r.pick([P.rust, P.teal, P.mustard, P.white, P.slate, P.brick]), { rx: 1, sw: 1 }); } }
    s += rect(-2, 192, 126, 44, P.wood) + rect(-2, 186, 130, 6, P.woodDark, { rx: 1 });
    for (let i = 0; i < 6; i++) s += rect(4 + i * 19, 168, 15, 18, r.pick([P.white, P.cream, P.steel]), { rx: 2, sw: 1 }) + rect(6 + i * 19, 173, 11, 7, r.pick([P.red, P.blue, P.green, P.orange]), { sw: 0.6 });
    // shop floor: an end-cap of goods, a bin of brooms, handwritten specials
    s += rect(290, 112, 54, 120, P.white, { sw: 1.5 });
    for (let j = 0; j < 4; j++) { s += line(290, 140 + j * 30, 344, 140 + j * 30, { sw: 1.5 }); for (let i = 0; i < 4; i++) { const h = r.int(15, 23); s += rect(293 + i * 12.6, 140 + j * 30 - h, 10.5, h, r.pick([P.sage, P.rose, P.mustard, P.sky, P.rust, P.plum]), { rx: 1.5, sw: 0.9 }); } }
    s += board(286, 72, 62, 16, `SALE 2 FOR $${r.int(3, 9)}`, P.yellow, P.red) + board(286, 92, 62, 13, 'NO REFUNDS', P.white, INK, { size: 6 });
    return s + shopDoor(c);
  },
};

// what stands on the counter, by kind. x0..x1 is the slab, y its top.
function counterTop(c, kind, x0, x1, y) {
  const { r } = c;
  let s = '';
  if (kind === 'cafe') {
    // pastry case toward the customer, tip jar, card reader
    s += rect(x1 - 30, y - 30, 28, 30, P.sky, { rx: 3, op: 0.55 }) + rect(x1 - 30, y - 30, 28, 30, 'none', { rx: 3, sw: 1.4 }) + line(x1 - 30, y - 15, x1 - 2, y - 15, { sw: 1 });
    s += ellipse(x1 - 22, y - 19, 4.5, 3, P.mustard, { sw: 0.9 }) + ellipse(x1 - 11, y - 19, 4.5, 3, P.wood, { sw: 0.9 }) + ellipse(x1 - 20, y - 4, 5, 3.4, P.rust, { sw: 0.9 }) + circle(x1 - 9, y - 5, 3.6, P.pink, { sw: 0.9 });
    s += rect(x0 + 4, y - 14, 10, 14, P.sea, { rx: 2, op: 0.75, sw: 1.1 }) + rect(x0 + 6, y - 6, 6, 5, P.green, { sw: 0.5 }) + board(x0 + 1, y - 22, 16, 7, 'TIPS', P.white, INK, { size: 4.5, sw: 0.7 });
  } else if (kind === 'deli') {
    // take-a-number snail, a jar of lollipops
    s += circle(x1 - 12, y - 10, 9, P.red, { sw: 1.4 }) + circle(x1 - 12, y - 10, 3.4, P.white, { sw: 1 }) + rect(x1 - 6, y - 8, 8, 9, P.white, { sw: 0.9 }) + text(x1 - 2, y - 1.5, String(r.int(11, 89)), { size: 4.6 });
    s += rect(x0 + 5, y - 13, 12, 13, P.white, { rx: 3, op: 0.7, sw: 1.1 }) + circle(x0 + 8, y - 16, 2.4, P.orange, { sw: 0.8 }) + circle(x0 + 13, y - 18, 2.4, P.green, { sw: 0.8 });
  } else if (kind === 'pharmacy') {
    s += rect(x1 - 20, y - 12, 12, 12, P.dark, { rx: 1.5 }) + rect(x1 - 18, y - 10, 8, 5, P.sage, { sw: 0.6 }) + capsule([[x1 - 14, y - 12], [x1 - 6, y - 20]], 1.2, P.dark);
    s += rect(x0 + 4, y - 9, 16, 9, P.white, { rx: 1, sw: 1 }) + text(x0 + 12, y - 2, 'Rx', { size: 6, fill: P.blue });
  } else if (kind === 'post') {
    s += rect(x0 + 3, y - 5, 22, 5, P.steel, { rx: 1 }) + rect(x0 + 5, y - 8, 18, 3, P.gray, { sw: 1 }) + rect(x0 + 8, y - 16, 12, 6, P.dark, { rx: 1, sw: 1 }) + line(x0 + 14, y - 10, x0 + 14, y - 8, { sw: 1.4 });
  } else if (kind === 'bank') {
    s += rect(x1 - 18, y - 9, 10, 9, P.dark, { rx: 1 }) + path(`M${x1 - 13} ${y - 9}q8 -10 12 0`, 'none', { sw: 0.8 }) + rect(x0 + 5, y - 12, 14, 12, P.cream, { rx: 1, sw: 1 }) + rect(x0 + 7, y - 10, 10, 5, P.dark, { sw: 0.6 });
  } else if (kind === 'dmv') {
    s += rect(x0 + 4, y - 11, 14, 11, P.cream, { rx: 1, sw: 1 }) + rect(x0 + 6, y - 9, 10, 5, P.dark, { sw: 0.6 }) + rect(x1 - 20, y - 4, 14, 4, P.white, { sw: 0.9 }) + capsule([[x1 - 10, y - 5], [x1 - 4, y - 11]], 1.2, P.blue);
  } else if (kind === 'remit') {
    s += rect(x0 + 4, y - 10, 15, 10, P.dark, { rx: 1 }) + rect(x0 + 6, y - 8, 11, 4, P.sage, { sw: 0.6 }) + rect(x1 - 22, y - 3, 16, 3, P.white, { sw: 0.9 }) + capsule([[x1 - 9, y - 4], [x1 - 4, y - 10]], 1.2, P.blue);
  } else {
    // register and a dish of pennies
    s += rect(x0 + 4, y - 16, 24, 16, P.cream, { rx: 2 }) + rect(x0 + 7, y - 26, 18, 11, P.dark, { rx: 1.5 }) + rect(x0 + 9, y - 24, 14, 6, P.sage, { sw: 0.6 }) + rect(x0 + 7, y - 11, 18, 7, P.white, { sw: 0.7 }) + shade(x0 + 7, y - 11, 18, 7, 'smalltile', 0.9);
    s += ellipse(x1 - 10, y - 2, 7, 2.4, P.sea, { sw: 1 }) + circle(x1 - 12, y - 3, 1.6, P.rust, { sw: 0.6 }) + circle(x1 - 8, y - 3.4, 1.6, P.rust, { sw: 0.6 });
  }
  return s;
}

function counter(c) {
  const { r, o, hero } = c;
  const kind = kindOf(c, COUNTERS);
  if (kind === 'atm') return atm(c);
  c.noTint = true;
  const staff = !!o.staff, glass = ['post', 'bank', 'dmv', 'remit'].includes(kind);
  const name = String(o.sign || r.pick(SHOP[kind])).toUpperCase();
  const [wall, trim, floorC, floorP, body] = SHOPCOL[kind];
  const FY = 232, GY = 272, S = 1.8, CT = kind === 'pharmacy' ? 176 : kind === 'deli' ? 180 : 188;
  const x0 = kind === 'deli' ? 166 : 170, x1 = kind === 'deli' ? 234 : 230;
  let s = rect(0, 0, 400, FY, wall, { sw: 0 }) + rect(0, FY, 400, 68, floorC, { sw: 0 }) + shade(0, FY, 400, 68, floorP, 0.5) + line(0, FY, 400, FY);
  s += rect(0, 0, 400, 32, mix(wall, '#ffffff', 0.55), { sw: 0 }) + tube(56, 12, 96) + tube(248, 12, 96);
  const nsize = fit(name, 230, 16);
  s += rect(-2, 34, 404, 28, trim) + text(200, 48 + nsize * 0.34, name, { size: nsize, fill: P.white, ls: 1 });
  s += BACK[kind](c);

  // people: worker at the left, customer and the line at the right
  const WEAR = { deli: { apron: true }, cafe: { apron: true }, retail: { apron: true }, pharmacy: { top: P.white, coat: true }, post: { top: '#8fb0d0', bot: P.navy, skirt: false }, bank: { top: P.navy, bot: P.navy, skirt: false }, dmv: {}, remit: {} }[kind];
  const worker = staff ? hero : { ...c.extra(), ...WEAR }, cust = staff ? c.extra() : hero;
  const carry = o.prop || COUNTERPROP[kind];
  const give = glass ? 'push' : 'out', take = glass ? 'push' : 'fwd';
  const wx = x0 - 28, cx = x1 + 28;
  // the line forms behind the customer; the hero's people stand closest
  let qx = cx + 44;
  if (staff) s += entourage(c, wx - 46, GY, S, -1, 1);
  else { s += entourage(c, qx, GY, S, 1, -1); qx += 44 * c.comp.filter(k => k.kind !== 'baby').length; }
  const nq = [0, 1, 2, 3][o.crowd ?? r.int(0, 2)];
  for (let i = 0; i < nq && qx < 420; i++, qx += 44) s += person(c.extra(), { x: qx, y: GY, s: S, face: r.pick([-1, -1, -1, 0]), arm: r.pick(['down', 'hip', 'fwd']), carry: r.pick([null, null, 'phone', 'groceries', 'coffee']) });
  if ((o.crowd ?? 0) >= 3) s += person({ ...c.extra(), ...WEAR }, { x: 70, y: GY - 6, s: S * 0.95, face: 2 });
  s += person(worker, { x: wx, y: GY, s: S, face: 1, arm: staff ? give : take, arm2: 'down', carry: staff ? carry : null });
  if (staff) s += chestBaby(c, wx, GY, S, 1);

  // the counter itself, end on
  if (kind === 'deli') {
    s += rect(x0, 214, x1 - x0, 62, body) + shade(x0, 250, x1 - x0, 26, 'vlines', 0.4) + line(x0, 250, x1, 250, { sw: 1 });
    s += path(`M${x0} 214L${x0} ${CT}L${x1 - 10} ${CT}Q${x1 + 2} ${CT + 12} ${x1} 214Z`, P.sky, { op: 0.6 }) + path(`M${x0} 214L${x0} ${CT}L${x1 - 10} ${CT}Q${x1 + 2} ${CT + 12} ${x1} 214Z`, 'none', { sw: 1.6 });
    s += rect(x0 + 5, 203, 16, 10, P.rose, { rx: 2, sw: 1 }) + rect(x0 + 24, 201, 16, 12, P.yellow, { rx: 2, sw: 1 }) + rect(x0 + 43, 204, 16, 9, P.sage, { rx: 2, sw: 1 }) + ellipse(x0 + 14, 193, 8, 4, P.brick, { sw: 1 }) + ellipse(x0 + 38, 192, 9, 4.5, P.pink, { sw: 1 });
    s += board(x0 + 4, 256, 34, 12, `$${r.int(7, 12)}.99 LB`, P.yellow, P.red, { size: 5.5 });
  } else {
    s += rect(x0, CT + 5, x1 - x0, GY + 4 - CT - 5, body) + (kind === 'cafe' || kind === 'bank' ? shade(x0, CT + 5, x1 - x0, GY - CT, 'planks', 0.45) : '') + rect(x0 + 6, CT + 16, x1 - x0 - 12, GY - CT - 26, 'none', { sw: 1, op: 0.5 });
    s += rect(x0 - 4, CT, x1 - x0 + 8, 6, kind === 'cafe' || kind === 'bank' || kind === 'retail' ? P.wood : P.gray, { rx: 1.5 });
    if (kind === 'pharmacy') s += board(x0 + 6, CT + 22, x1 - x0 - 12, 13, 'CONSULTATION', P.white, P.blue, { size: 5 }) + rect(x1 - 2, GY - 12, 26, 16, mix(body, P.gray, 0.4), { sw: 1.3 });
    if (kind === 'retail') s += board(x0 + 8, CT + 22, x1 - x0 - 16, 14, 'THANK YOU', P.white, P.red, { size: 5.5 });
  }
  s += counterTop(c, kind, x0, x1, CT);
  if (glass) {
    // plexiglass to the header, speak-holes, a pass slot at the bottom
    s += rect(197, 62, 6, CT - 74, '#cfe3e6', { op: 0.6, sw: 1.2 }) + rect(194, 62, 12, 5, P.steel, { sw: 1.2 }) + rect(195, CT - 13, 10, 3, P.steel, { sw: 1 });
    for (let i = 0; i < 3; i++) s += circle(200, 118 + i * 5, 1.1, INK, { sw: 0 });
    s += path(`M${x0 + 22} ${CT}q8 5 16 0`, P.steel, { sw: 1 });
  }
  s += person(cust, { x: cx, y: GY, s: S, face: -1, arm: staff ? take : give, arm2: staff ? r.pick(['down', 'hip']) : 'down', carry: staff ? null : carry });
  if (!staff) s += chestBaby(c, cx, GY, S, -1);
  return s;
}

function atm(c) {
  const { r, o, hero } = c;
  const bodega = r.chance(0.4), GY = 274, S = 1.8, FY = 236;
  const wall = bodega ? P.cream : '#d9d6c8';
  let s = rect(0, 0, 400, FY, wall, { sw: 0 }) + (bodega ? '' : shade(0, 40, 400, FY - 40, 'tile', 0.35));
  s += rect(0, FY, 400, 64, bodega ? '#cfc8b8' : '#8f8b84', { sw: 0 }) + shade(0, FY, 400, 64, bodega ? 'checker' : 'dots', 0.45) + line(0, FY, 400, FY);
  s += rect(0, 0, 400, 30, P.white, { sw: 0 }) + line(0, 30, 400, 30, { sw: 1 }) + lite(c, tube(130, 12, 110)) + circle(300, 30, 8, P.dark) + circle(300, 33, 3, P.steel, { sw: 0.8 });
  // the street door
  s += sky(c, 322, 60, 90, 176) + rect(322, 196, 90, 40, mix(P.concrete, c.T.sky[1], 0.4), { sw: 0 }) + line(322, 196, 400, 196, { sw: 1 });
  s += rect(322, 60, 90, 176, 'none', { sw: 2.6 }) + line(366, 60, 366, 236, { sw: 2 }) + capsule([[358, 140], [358, 172]], 2.2, P.steel) + board(330, 72, 30, 10, 'PULL', P.white, INK, { size: 5.5 });
  if (bodega) {
    // the corner by the chips and the lotto machine
    s += rect(-2, 70, 124, 166, P.white, { sw: 1.5 });
    for (let j = 0; j < 5; j++) { s += line(-2, 100 + j * 32, 122, 100 + j * 32, { sw: 1.6 }); for (let i = 0; i < 7; i++) s += rect(2 + i * 17, 76 + j * 32 + r.int(0, 4), 14, 20, r.pick([P.yellow, P.red, P.orange, P.blue, P.green, P.plum, P.teal]), { rx: 2, sw: 1 }); }
    s += lite(c, board(20, 40, 80, 20, 'LOTTO · PLAY HERE', P.yellow, P.red, { size: 7 }));
  } else {
    // a second machine, out of order, and the deposit-slip shelf
    s += rect(52, 84, 76, 160, P.steel, { rx: 3 }) + rect(52, 84, 76, 20, P.blue, { rx: 3 }) + text(90, 99, 'ATM', { size: 12, fill: P.white, weight: 700 }) + rect(62, 112, 56, 38, '#2a2d36', { rx: 2 });
    s += rect(60, 118, 60, 30, P.white, { sw: 1, tf: 'rotate(-4 90 133)' }) + text(90, 131, 'OUT OF', { size: 7, rot: -4 }) + text(90, 141, 'ORDER', { size: 7, rot: -4 }) + rect(72, 158, 36, 26, P.gray, { rx: 2, sw: 1.2 });
    s += rect(0, 150, 40, 5, P.steel, { rx: 1 }) + rect(6, 136, 8, 14, P.white, { sw: 0.8 }) + rect(18, 136, 8, 14, P.white, { sw: 0.8 }) + path('M30 150q4 12 -4 20', 'none', { sw: 0.8 });
    s += lite(c, board(140, 40, 100, 20, String(o.sign || '24 HOUR BANKING').toUpperCase(), P.blue, P.white, { size: 9 }));
  }
  // the machine in use
  const mx = 150;
  s += rect(mx, 78, 78, 166, P.steel, { rx: 3 }) + rect(mx, 78, 78, 20, bodega ? P.green : P.blue, { rx: 3 }) + lite(c, text(mx + 39, 93, 'ATM', { size: 12, fill: P.white, weight: 700 }));
  const scr = rect(mx + 10, 106, 58, 40, '#bfe3ea', { rx: 2 }) + text(mx + 39, 119, 'ENTER PIN', { size: 6.5, fill: P.navy }) + rect(mx + 22, 126, 34, 10, P.white, { sw: 0.8, rx: 1 }) + text(mx + 39, 135, '* * *', { size: 8, fill: P.navy });
  s += lite(c, scr);
  for (let i = 0; i < 3; i++) s += rect(mx + 3, 110 + i * 11, 5, 6, P.gray, { sw: 0.8 }) + rect(mx + 70, 110 + i * 11, 5, 6, P.gray, { sw: 0.8 });
  s += rect(mx + 12, 154, 34, 30, P.gray, { rx: 2, sw: 1.2 });
  for (let j = 0; j < 4; j++) for (let i = 0; i < 3; i++) s += rect(mx + 15.5 + i * 10, 157 + j * 6.6, 7, 4.6, j === 3 && i !== 1 ? [P.red, 0, P.green][i] : P.white, { sw: 0.6 });
  s += rect(mx + 52, 156, 20, 5, P.dark, { rx: 1, sw: 1 }) + lite(c, circle(mx + 62, 166, 1.8, P.green, { sw: 0.6 })) + rect(mx + 14, 194, 50, 7, P.dark, { rx: 1, sw: 1 }) + rect(mx + 52, 174, 20, 4, P.dark, { rx: 1, sw: 1 }) + rect(mx + 56, 176, 12, 9, P.white, { sw: 0.7 });
  s += board(mx + 10, 208, 58, 12, bodega ? `FEE $${r.int(2, 3)}.${r.pick([50, 75, 95])}` : 'DEPOSITS AVAILABLE NEXT DAY', P.yellow, INK, { size: 5.5 });
  // receipts nobody wanted
  s += rect(116, 250, 22, 30, P.dark, { rx: 2 }) + rect(119, 246, 9, 7, P.white, { sw: 0.7, tf: 'rotate(-12 123 249)' }) + rect(236, 280, 12, 5, P.white, { sw: 0.7, tf: 'rotate(8 242 282)' }) + rect(196, 286, 10, 5, P.white, { sw: 0.7, tf: 'rotate(-20 201 288)' });
  const hx = 258;
  s += entourage(c, hx + 46, GY, S, 1, -1);
  s += person(hero, { x: hx, y: GY, s: S, face: -1, pose: stance(o.pose) === 'sit' ? 'stand' : stance(o.pose), arm: 'fwd', arm2: 'down', carry: o.prop }) + chestBaby(c, hx, GY, S, -1);
  if ((o.crowd ?? 0) >= 2) s += person(c.extra(), { x: 368, y: GY + 4, s: S, face: -1, arm: 'hip' });
  if (c.dark) pool(c, 205, 130, 80, 70, '#cdeef2', 0.4) + pool(c, 190, 200, 170, 110, P.glow, 0.22);
  return s;
}

// ---- office -----------------------------------------------------------------
const upright = p => ['stand', 'walk', 'lean', 'reach', 'bend'].includes(p);

function deskScene(c) {
  const { r, o, hero } = c;
  if (!c.dark) c.noTint = true; // after hours the floor goes dark and the monitor does the lighting
  const standing = upright(o.pose), carry = grounded(o.prop) ? null : o.prop;
  const fabric = r.pick([P.sage, '#b9b3c6', P.sea, '#c9bfa6']);
  let s = rect(0, 0, 400, 230, '#e4e0d2', { sw: 0 }) + rect(0, 0, 400, 24, P.white, { sw: 0 }) + line(0, 24, 400, 24, { sw: 1 });
  s += c.dark ? rect(40, 9, 100, 6, P.gray, { rx: 3 }) + rect(250, 9, 100, 6, P.gray, { rx: 3 }) : tube(40, 9, 100) + tube(250, 9, 100);
  // the window: somebody else's building, half-lowered blinds
  s += sky(c, 206, 36, 182, 84) + rect(206, 36, 182, 84, 'none', { sw: 2.4 }) + line(267, 36, 267, 120, { sw: 1.4 }) + line(328, 36, 328, 120, { sw: 1.4 });
  const bl = r.int(2, 5);
  for (let i = 0; i < bl; i++) s += rect(206, 37 + i * 6, 182, 4.5, P.cream, { sw: 0.7 });
  s += line(384, 36, 384, 60 + bl * 6, { sw: 0.8 }) + rect(202, 120, 190, 5, P.white, { sw: 1.4 });
  // far wall: clock, a framed certificate, the fire-drill map
  s += wallClock(c, 60, 62, 15) + rect(100, 44, 44, 34, P.white, { sw: 1.4 }) + scribble(r, 106, 54, 32, 4, 5) + circle(134, 70, 3, P.mustard, { sw: 0.7 });
  s += rect(150, 48, 36, 28, P.white, { sw: 1 }) + rect(155, 53, 26, 12, P.sage, { sw: 0.6 }) + line(156, 70, 178, 70, { sw: 2, stroke: P.red });
  // heads over the partition
  const nh = [0, 1, 2, 3][o.crowd ?? r.int(0, 1)];
  [[52, 0], [352, 0], [108, 0]].slice(0, nh).forEach(([x]) => { s += scaled(x, 146, 1.7, () => rect(-10, 8, 20, 20, r.pick([P.navy, P.plum, P.teal, P.rust]), { rx: 5 }) + head(c.extra(), 0, 0, r.pick(['front', 'side', 'back']))); });
  s += rect(-2, 152, 404, 78, fabric, { sw: 1.6 }) + shade(-2, 152, 404, 78, 'cross', 0.35) + rect(-2, 148, 404, 6, P.gray, { rx: 1.5 });
  // pinned to the partition: calendar, a kid's drawing, a takeout menu, sticky notes
  s += rect(22, 162, 34, 40, P.white, { sw: 1 }) + rect(22, 162, 34, 9, P.red, { sw: 1 }) + shade(22, 171, 34, 31, 'smalltile', 0.9) + circle(39, 160, 1.4, P.dark, { sw: 0 });
  s += rect(64, 166, 30, 24, P.cream, { sw: 1, tf: 'rotate(-4 79 178)' }) + circle(74, 176, 4, P.yellow, { sw: 0.8 }) + path('M68 186l6 -6l5 4l6 -8l5 10', 'none', { sw: 1, stroke: P.green });
  for (let i = 0; i < 4; i++) s += rect(346 + (i % 2) * 20 + r.int(-2, 2), 160 + (i >> 1) * 20 + r.int(-2, 2), 15, 15, r.pick([P.yellow, P.pink, P.sky, P.yellow]), { sw: 0.8 });
  // carpet
  s += rect(0, 230, 400, 70, '#7d8792', { sw: 0 }) + shade(0, 230, 400, 70, 'dots', 0.4) + line(0, 230, 400, 230);
  s += entourage(c, 80, 286, 1.9, -1, 1);
  // task chair
  const chairX = standing ? 152 : 150;
  const chair = capsule([[chairX - 18, 222], [chairX - 22, 158]], 7, P.dark) + rect(chairX - 22, 218, 46, 8, P.dark, { rx: 3 }) + line(chairX, 226, chairX, 262, { sw: 3.4 })
    + line(chairX - 22, 274, chairX, 262, { sw: 2.4 }) + line(chairX + 22, 274, chairX, 262, { sw: 2.4 }) + circle(chairX - 22, 277, 3, P.dark) + circle(chairX + 22, 277, 3, P.dark) + circle(chairX, 278, 3, P.dark);
  s += chair;
  // bin and tower under the desk
  s += poly([[214, 250], [240, 250], [237, 282], [217, 282]], P.steel) + shade(216, 252, 22, 28, 'cross', 0.6) + rect(219, 244, 12, 8, P.white, { sw: 0.8, tf: 'rotate(-14 225 248)' });
  if (!standing) s += person(hero, { x: 150, y: 278, s: 1.9, pose: 'sit', face: 1, arm: 'fwd', arm2: 'fwd', carry }) + chestBaby(c, 146, 308, 1.9, 1);
  // desk: slab, drawer pedestal
  s += rect(170, 196, 174, 7, P.wood, { rx: 1.5 }) + line(178, 203, 178, 282, { sw: 3 }) + rect(294, 203, 44, 79, '#b9b3a6') + line(294, 229, 338, 229, { sw: 1 }) + line(294, 255, 338, 255, { sw: 1 });
  for (const y of [216, 242, 268]) s += line(310, y, 322, y, { sw: 2 });
  // keyboard, monitor on its stand, lamp, coffee
  s += rect(184, 192, 36, 4, P.cream, { rx: 1, sw: 1.1 }) + rect(224, 193, 8, 3, P.cream, { rx: 1.5, sw: 1 });
  s += rect(256, 180, 10, 14, P.dark, { sw: 1.2 }) + rect(244, 192, 34, 4, P.dark, { rx: 1 }) + rect(228, 126, 68, 56, P.dark, { rx: 3 });
  let scr = rect(232, 130, 60, 44, '#dfeef0', { sw: 0 }) + rect(232, 130, 60, 7, P.blue, { sw: 0 });
  for (let j = 0; j < 5; j++) for (let i = 0; i < 4; i++) scr += rect(235 + i * 14, 141 + j * 6.4, 12, 4.4, j === 0 ? P.sage : r.chance(0.2) ? P.yellow : P.white, { sw: 0.4 });
  s += lite(c, scr);
  s += rect(222, 138, 9, 9, P.yellow, { sw: 0.7, tf: 'rotate(-6 226 142)' }) + rect(294, 150, 9, 9, P.pink, { sw: 0.7, tf: 'rotate(5 298 154)' }) + rect(293, 132, 9, 9, P.yellow, { sw: 0.7 });
  s += prop(PROPS.mug ? 'mug' : 'coffee', 310, 196, 1.9);
  s += rect(322, 192, 18, 4, P.dark, { rx: 1 }) + path('M331 192L331 168L318 152', 'none', { sw: 2 }) + lite(c, poly([[308, 158], [326, 146], [318, 140], [304, 150]], c.dark ? P.glow : P.green, { sw: 1.3 }));
  if (grounded(o.prop)) s += prop(o.prop, 100, 286, 1.9);
  if (standing) s += person(hero, { x: 128, y: 286, s: 1.9, pose: stance(o.pose), face: 1, arm: o.pose === 'reach' ? 'out' : 'fwd', carry }) + chestBaby(c, 128, 286, 1.9, 1);
  if (c.dark) pool(c, 222, 160, 80, 66, '#cdeef2', 0.42) + pool(c, 300, 186, 46, 22, P.glow, 0.4);
  return s;
}

function meetingScene(c) {
  const { r, o, hero } = c;
  c.noTint = true;
  const presenting = upright(o.pose), carry = grounded(o.prop) ? null : o.prop;
  let s = rect(0, 0, 400, 228, '#e6e2d6', { sw: 0 }) + rect(0, 0, 400, 22, P.white, { sw: 0 }) + line(0, 22, 400, 22, { sw: 1 }) + tube(140, 8, 120);
  s += rect(0, 228, 400, 72, '#8b8f86', { sw: 0 }) + shade(0, 228, 400, 72, 'dots', 0.4) + line(0, 228, 400, 228);
  // the screen: this week's numbers
  s += rect(102, 36, 174, 86, P.dark, { rx: 3 }) + rect(107, 41, 164, 76, P.white, { sw: 0 });
  s += text(152, 54, r.pick(['WEEKLY NUMBERS', 'Q3 TARGETS', 'ROADMAP', 'HEADCOUNT']), { size: 8, fill: P.navy });
  for (let i = 0; i < 6; i++) { const h = r.int(8, 44); s += rect(116 + i * 13, 110 - h, 9, h, i === 5 ? P.red : P.blue, { sw: 0.6 }); }
  s += line(112, 110, 196, 110, { sw: 1 }) + circle(232, 82, 22, P.sage, { sw: 0.8 }) + path('M232 82L232 60A22 22 0 0 1 252 91Z', P.mustard, { sw: 0.8 }) + scribble(r, 206, 108, 54, 2, 4);
  // whiteboard nobody erased, and a window
  s += rect(8, 48, 84, 68, P.white, { sw: 1.6 }) + path('M16 62q10 -8 20 0t20 0', 'none', { sw: 1.2, stroke: P.blue }) + circle(34, 88, 10, 'none', { sw: 1.2, stroke: P.red }) + line(46, 88, 64, 88, { sw: 1.2, stroke: P.red }) + poly([[64, 84], [72, 88], [64, 92]], P.red, { sw: 0 }) + rect(72, 80, 14, 14, 'none', { sw: 1.2, stroke: P.green }) + rect(8, 116, 84, 4, P.gray, { sw: 1 }) + rect(20, 113, 12, 3, P.red, { sw: 0.6 }) + rect(36, 113, 12, 3, P.blue, { sw: 0.6 });
  s += sky(c, 300, 40, 92, 84) + rect(300, 40, 92, 84, 'none', { sw: 2.4 }) + line(346, 40, 346, 124, { sw: 1.4 }) + rect(296, 124, 100, 5, P.white, { sw: 1.4 });
  // presenter, or the hero if standing
  const others = [], kids = c.comp.filter(k => k.look && k.kind !== 'baby');
  kids.forEach(k => others.push(k.look));
  const n = [1, 2, 3, 3][o.crowd ?? r.int(1, 2)];
  while (others.length < n) others.push(c.extra());
  const seats = [142, 192, 242];
  if (!presenting && (o.crowd ?? 1) >= 1) s += person({ ...c.extra(), top: P.navy }, { x: 76, y: 282, s: 1.8, face: 1, arm: 'up', arm2: 'hip' });
  others.slice(0, 3).forEach((L, i) => {
    const x = seats[i];
    s += rect(x - 16, 154, 32, 52, P.dark, { rx: 6 }) + person(L, { x, y: 264, s: 1.55, pose: 'sit', face: 0, arm: r.pick(['fwd', 'lap', 'mouth']), arm2: 'fwd' });
  });
  // the table and its clutter
  s += rect(150, 212, 10, 58, P.dark) + rect(236, 212, 10, 58, P.dark) + rect(132, 268, 46, 5, P.dark, { rx: 2 }) + rect(218, 268, 46, 5, P.dark, { rx: 2 });
  s += rect(106, 203, 200, 9, P.wood, { rx: 3 });
  others.slice(0, 3).forEach((L, i) => { s += r.chance(0.6) ? prop('laptop', seats[i], 203, 1.5) : rect(seats[i] - 10, 199, 20, 4, P.white, { sw: 0.9 }) + prop('coffee', seats[i] + 18, 203, 1.5); });
  s += poly([[208, 203], [226, 203], [217, 196]], P.dark, { sw: 1 }) + rect(118, 190, 9, 13, P.sky, { rx: 2, op: 0.8, sw: 1 });
  if (presenting) s += person(hero, { x: 76, y: 284, s: 1.85, pose: stance(o.pose), face: 1, arm: o.prop ? 'fwd' : 'up', arm2: 'hip', carry }) + chestBaby(c, 76, 284, 1.85, 1);
  else {
    s += capsule([[312, 226], [318, 164]], 7, P.dark) + rect(272, 222, 46, 8, P.dark, { rx: 3 }) + line(294, 230, 294, 268, { sw: 3.4 }) + line(274, 280, 294, 268, { sw: 2.4 }) + line(314, 280, 294, 268, { sw: 2.4 }) + circle(274, 282, 3, P.dark) + circle(314, 282, 3, P.dark);
    s += person(hero, { x: 294, y: 284, s: 1.8, pose: 'sit', face: -1, arm: 'fwd', arm2: 'lap', carry }) + chestBaby(c, 298, 312, 1.8, -1);
  }
  if (grounded(o.prop)) s += prop(o.prop, 350, 288, 1.8);
  c.comp.filter(k => !k.look).forEach((k, i) => { s += animal(k.kind, 340 + i * 30, 288, 1.7, k.color, true); });
  return s;
}

function timeclockScene(c) {
  const { r, o, hero } = c;
  c.noTint = true;
  let s = rect(0, 0, 400, 236, '#e3dcc4', { sw: 0 }) + rect(0, 150, 400, 86, '#9fb0a2', { sw: 0 }) + line(0, 150, 400, 150, { sw: 1 }) + rect(0, 0, 400, 22, P.white, { sw: 0 }) + line(0, 22, 400, 22, { sw: 1 }) + tube(150, 8, 110);
  s += rect(0, 236, 400, 64, '#c9c2b0', { sw: 0 }) + shade(0, 236, 400, 64, 'checker', 0.4) + line(0, 236, 400, 236);
  // staff door with a wired-glass light
  s += rect(24, 50, 92, 186, P.dark, { sw: 1.6 }) + rect(29, 55, 82, 181, '#8d99a3') + daylight(c, 52, 70, 36, 48) + shade(52, 70, 36, 48, 'cross', 0.7) + rect(52, 70, 36, 48, 'none', { sw: 1.6 });
  s += board(36, 126, 68, 13, 'EMPLOYEES ONLY', P.red, P.white, { size: 6 }) + rect(34, 164, 72, 7, P.steel, { rx: 2 }) + rect(29, 212, 82, 24, P.steel, { sw: 1.2 });
  s += rect(120, 142, 12, 18, P.dark, { rx: 2 }) + circle(126, 147, 1.6, P.red, { sw: 0.5 }) + rect(122, 172, 9, 30, P.red, { rx: 3 }) + rect(124, 166, 5, 7, P.dark, { sw: 1 });
  // the week's schedule
  s += rect(132, 36, 84, 58, P.white, { sw: 1.3 }) + text(174, 47, 'SCHEDULE', { size: 7.5 });
  for (let j = 0; j < 5; j++) for (let i = 0; i < 7; i++) s += rect(137 + i * 10.8, 52 + j * 7.6, 9.6, 6.2, r.chance(0.55) ? r.pick([P.sky, P.yellow, P.pink, P.sage]) : P.white, { sw: 0.5 });
  s += circle(174, 36, 1.8, P.red, { sw: 0.6 });
  // the clock, and the racks: IN and OUT
  const t = clockStr(c);
  s += rect(222, 108, 40, 50, P.steel, { rx: 3 }) + rect(226, 113, 32, 15, '#1e1c1a', { rx: 1.5 }) + text(242, 125, t, { size: 10, fill: P.red, font: 'monospace', weight: 700 }) + rect(226, 134, 6, 12, P.dark, { rx: 1, sw: 1 }) + board(236, 134, 22, 9, ampm(c), P.white, INK, { size: 6, sw: 0.7 }) + line(236, 150, 258, 150, { sw: 1, op: 0.5 });
  s += board(222, 92, 40, 12, 'PUNCH IN', P.navy, P.white, { size: 5.6 });
  for (let k = 0; k < 2; k++) {
    const x = 272 + k * 40;
    s += board(x, 84, 34, 12, k ? 'OUT' : 'IN', k ? P.red : P.green, P.white, { size: 7 }) + rect(x, 98, 34, 104, P.steel, { sw: 1.4 });
    for (let j = 0; j < 9; j++) {
      const y = 101 + j * 11;
      if (r.chance(k ? 0.35 : 0.7)) s += rect(x + 4, y, 26, 9, P.cream, { sw: 0.8 }) + line(x + 6, y + 2.5, x + 6 + r.int(8, 18), y + 2.5, { sw: 1, stroke: r.pick([P.red, P.blue, P.green]) });
      s += rect(x + 2, y + 6, 30, 4, P.steel, { sw: 0.8 });
    }
  }
  s += rect(270, 36, 78, 40, P.green, { rx: 2 }) + text(309, 47, 'THIS SITE HAS WORKED', { size: 5, fill: P.white }) + rect(296, 51, 26, 14, P.white, { sw: 0.8 }) + text(309, 62.5, String(r.int(3, 212)), { size: 11 }) + text(309, 73, 'DAYS WITHOUT INJURY', { size: 5, fill: P.white });
  // coat hooks and a bench
  s += line(354, 104, 400, 104, { sw: 2.4 });
  for (let i = 0; i < 2; i++) s += line(366 + i * 22, 104, 366 + i * 22, 110, { sw: 1.4 }) + path(`M${358 + i * 22} 110h16l3 ${44 + i * 10}h-22Z`, i ? P.white : r.pick([P.navy, P.olive, P.brick]), { sw: 1.3 });
  s += rect(352, 206, 52, 6, P.wood, { rx: 1 }) + line(360, 212, 360, 236, { sw: 2.4 }) + prop('backpack', 380, 206, 1.6);
  // queue of coworkers, then the hero at the clock
  const hx = 180, GY = 284, S = 1.9;
  let qx = hx - 48;
  for (const k of c.comp) if (k.kind !== 'baby') { s += k.look ? person(k.look, { x: qx, y: GY, s: S, face: 1 }) : animal(k.kind, qx, GY, S, k.color); qx -= 46; }
  const nq = [0, 1, 2, 3][o.crowd ?? r.int(0, 1)];
  for (let i = 0; i < nq && qx > -20; i++, qx -= 46) s += person(c.extra(), { x: qx, y: GY, s: S, face: 1, arm: r.pick(['down', 'hip', 'fwd']), carry: r.pick([null, 'coffee', 'phone', null]) });
  const carry = grounded(o.prop) ? null : o.prop;
  if (!carry) s += rect(212, 138, 16, 10, P.cream, { sw: 0.9 }) + line(215, 141, 224, 141, { sw: 0.8, stroke: P.blue });
  s += person(hero, { x: hx, y: GY, s: S, pose: o.pose === 'lean' ? 'lean' : 'stand', face: 1, arm: 'out', arm2: 'down', carry }) + chestBaby(c, hx, GY, S, 1);
  if (grounded(o.prop)) s += prop(o.prop, 250, 288, S);
  return s;
}

function breakroomScene(c) {
  const { r, o, hero } = c;
  c.noTint = true;
  const atMicro = upright(o.pose), carry = grounded(o.prop) ? null : o.prop;
  let s = rect(0, 0, 400, 236, '#e9e2c8', { sw: 0 }) + rect(0, 0, 400, 22, P.white, { sw: 0 }) + line(0, 22, 400, 22, { sw: 1 }) + tube(150, 8, 110);
  s += rect(0, 236, 400, 64, '#b8b3a2', { sw: 0 }) + shade(0, 236, 400, 64, 'tile', 0.5) + line(0, 236, 400, 236);
  // lockers
  const lk = r.pick([P.slate, P.teal, '#8a8f7a']);
  for (let i = 0; i < 4; i++) {
    const x = 2 + i * 27;
    s += rect(x, 58, 27, 178, lk, { sw: 1.4 });
    for (let j = 0; j < 3; j++) s += line(x + 7, 68 + j * 4.5, x + 20, 68 + j * 4.5, { sw: 1.1 });
    s += rect(x + 7, 88, 13, 6, P.white, { sw: 0.6 }) + rect(x + 20, 140, 3, 10, P.steel, { sw: 0.8 }) + (r.chance(0.7) ? path(`M${x + 19.5} 153a2.4 2.4 0 0 1 4.8 0`, 'none', { sw: 1 }) + rect(x + 18.6, 153, 6.6, 6, r.pick([P.mustard, P.red, P.dark]), { rx: 1, sw: 0.8 }) : '');
    if (r.chance(0.4)) s += rect(x + 6, 104 + r.int(0, 20), 12, 9, r.pick([P.yellow, P.pink, P.sky]), { sw: 0.6, tf: `rotate(${r.int(-8, 8)} ${x + 12} 112)` });
  }
  s += carton(r, 14, 40, 34, 18) + rect(62, 50, 30, 8, P.yellow, { rx: 3, sw: 1.2 });
  // fridge with its warnings
  s += rect(114, 86, 54, 150, P.white, { rx: 2 }) + line(114, 128, 168, 128, { sw: 1.3 }) + line(120, 100, 120, 120, { sw: 2.4 }) + line(120, 138, 120, 178, { sw: 2.4 }) + board(128, 136, 34, 16, 'LABEL YOUR FOOD', P.yellow, INK, { size: 4.2, sw: 0.7 }) + rect(132, 158, 14, 12, P.pink, { sw: 0.6 }) + circle(152, 100, 3, P.red, { sw: 0.6 });
  // notices and a clock
  s += wallClock(c, 142, 58, 14) + rect(176, 40, 118, 54, '#c49a68', { sw: 1.5 });
  s += rect(181, 45, 34, 42, P.white, { sw: 0.8 }) + scribble(r, 185, 52, 26, 7, 5) + rect(220, 45, 30, 20, P.yellow, { sw: 0.8 }) + text(235, 58, 'SHIFT SWAP', { size: 4.4 }) + rect(220, 69, 30, 20, P.pink, { sw: 0.8 }) + scribble(r, 224, 75, 22, 3, 4.5) + rect(255, 45, 34, 26, P.sky, { sw: 0.8 }) + text(272, 61, 'POTLUCK FRI', { size: 4.4 }) + rect(256, 75, 32, 13, P.white, { sw: 0.8 }) + scribble(r, 259, 79, 26, 2, 4);
  s += board(180, 100, 110, 14, 'YOUR MOTHER DOES NOT WORK HERE', P.white, P.red, { size: 5 });
  // counter: coffee maker, microwave
  s += rect(178, 182, 128, 54, '#a59c86') + line(220, 182, 220, 236, { sw: 1 }) + line(262, 182, 262, 236, { sw: 1 }) + circle(214, 204, 1.6, P.dark, { sw: 0 }) + circle(226, 204, 1.6, P.dark, { sw: 0 }) + circle(268, 204, 1.6, P.dark, { sw: 0 }) + rect(174, 176, 136, 7, P.cream, { rx: 1.5 });
  s += rect(182, 142, 30, 34, P.dark, { rx: 2 }) + poly([[188, 174], [206, 174], [208, 158], [186, 158]], P.sea, { sw: 1, op: 0.85 }) + rect(187, 165, 20, 9, P.woodDark, { sw: 0 }) + rect(186, 146, 22, 8, P.steel, { sw: 0.8 }) + circle(197, 150, 1.4, P.red, { sw: 0 });
  s += rect(226, 134, 74, 42, P.white, { rx: 3 }) + rect(231, 139, 46, 32, atMicro ? '#f3d98a' : '#3a3632', { rx: 2, sw: 1.2 }) + shade(231, 139, 46, 32, 'dots', 0.4) + rect(282, 139, 14, 9, '#1e1c1a', { sw: 0.8 }) + text(289, 146.5, atMicro ? `0:${r.int(11, 58)}` : clockStr(c), { size: 5, fill: P.green, font: 'monospace' });
  for (let j = 0; j < 3; j++) for (let i = 0; i < 2; i++) s += rect(283 + i * 6.5, 151 + j * 6, 5, 4.4, P.gray, { sw: 0.5 });
  if (atMicro) s += ellipse(254, 164, 14, 3, P.white, { sw: 0.8 }) + rect(246, 153, 16, 10, P.sea, { rx: 2, sw: 0.8 });
  // vending machine
  const vend = rect(316, 54, 80, 184, r.pick([P.navy, P.brick, '#2f5d4f']), { rx: 3 }) + rect(322, 62, 50, 130, '#f6f1dc', { sw: 1.3 })
    + Array.from({ length: 5 }, (_, j) => line(322, 86 + j * 26, 372, 86 + j * 26, { sw: 1.2 }) + Array.from({ length: 4 }, (_, i) => rect(325 + i * 11.8, 67 + j * 26 + r.int(0, 3), 9, 15, r.pick([P.red, P.yellow, P.orange, P.blue, P.green, P.plum, P.white]), { rx: j > 2 ? 4 : 1.5, sw: 0.8 })).join('')).join('')
    + rect(377, 80, 14, 20, P.dark, { sw: 0.9 }) + shade(377, 80, 14, 20, 'smalltile', 0.9) + rect(378, 106, 12, 4, P.steel, { sw: 0.7 }) + rect(379, 116, 10, 12, P.steel, { sw: 0.7 }) + rect(326, 204, 44, 16, P.dark, { rx: 2 }) + text(348, 215, 'PUSH', { size: 6, fill: P.cream }) + board(376, 62, 16, 12, '$2', P.yellow, INK, { size: 6, sw: 0.6 });
  s += vend;
  const crowd = o.crowd ?? r.int(0, 1), S = 1.8, GY = 286;
  if (crowd >= 2) s += person(c.extra(), { x: 300, y: 274, s: 1.7, face: 1, arm: 'out', arm2: 'hip' });
  if (crowd >= 3) s += person(c.extra(), { x: 58, y: 276, s: 1.7, face: 2, arm: 'up' });
  if (atMicro) s += person(hero, { x: 196, y: 280, s: 1.9, pose: stance(o.pose), face: 1, arm: 'out', arm2: carry ? 'fwd' : 'hip', carry }) + chestBaby(c, 196, 280, 1.9, 1);
  // the table: two chairs, yesterday's paper
  const tx = 96, tw = 156, ty = 214;
  const chairAt = (x, f) => capsule([[x - f * 20, GY - 58], [x - f * 23, GY - 118]], 6, P.orange) + rect(x - 22, GY - 60, 44, 7, P.orange, { rx: 3 }) + line(x - 18, GY - 53, x - 20, GY, { sw: 2.4 }) + line(x + 18, GY - 53, x + 20, GY, { sw: 2.4 });
  const mate = c.comp.find(k => k.look && k.kind !== 'baby');
  s += chairAt(126, 1) + chairAt(224, -1);
  if (!atMicro) s += person(hero, { x: 126, y: GY, s: S, pose: 'sit', face: 1, arm: carry ? 'fwd' : 'mouth', arm2: 'lap', carry }) + chestBaby(c, 122, GY + 28, S, 1);
  if (mate || crowd >= 1) s += person(mate ? mate.look : c.extra(), { x: 224, y: GY, s: S, pose: 'sit', face: -1, arm: r.pick(['fwd', 'mouth']), arm2: 'lap', carry: r.pick(['phone', 'coffee', null]) });
  s += rect(tx + tw / 2 - 5, ty + 7, 10, GY - ty - 9, P.steel) + rect(tx + tw / 2 - 26, GY - 4, 52, 5, P.steel, { rx: 2 }) + rect(tx, ty, tw, 8, P.white, { rx: 3 });
  s += rect(164, ty - 14, 8, 14, P.red, { rx: 1.5, sw: 1 }) + rect(165, ty - 16, 6, 3, P.steel, { sw: 0.7 }) + rect(178, ty - 4, 26, 4, P.white, { sw: 0.9 }) + line(182, ty - 2, 198, ty - 2, { sw: 0.7, op: 0.5 }) + rect(148, ty - 3, 12, 3, P.cream, { sw: 0.8 });
  c.comp.filter(k => k !== mate && k.kind !== 'baby').forEach((k, i) => { s += k.look ? person(k.look, { x: 280 + i * 30, y: GY + 4, s: S, face: -1 }) : animal(k.kind, 286 + i * 30, GY + 6, S, k.color, true); });
  if (grounded(o.prop)) s += prop(o.prop, 60, 288, S);
  return s;
}

function office(c) {
  return { desk: deskScene, meeting: meetingScene, timeclock: timeclockScene, breakroom: breakroomScene }[kindOf(c, ['desk', 'meeting', 'timeclock', 'breakroom'])](c);
}

// ---- backhouse --------------------------------------------------------------
// The kitchen shell: tiled wall, quarry floor. The hero works the left end of the bench.
function kitchenShell(c) {
  let s = rect(0, 0, 400, 236, P.white, { sw: 0 }) + shade(0, 22, 400, 214, 'tile', 0.45) + rect(0, 0, 400, 22, '#e9e6da', { sw: 0 }) + line(0, 22, 400, 22, { sw: 1 }) + tube(60, 8, 90);
  s += rect(0, 236, 400, 64, '#a8553c', { sw: 0 }) + shade(0, 236, 400, 64, 'tile', 0.6) + line(0, 236, 400, 236);
  return s;
}
const plateStack = (x, y, n, w = 26) => Array.from({ length: n }, (_, i) => rect(x - w / 2, y - 3 - i * 3, w, 3, P.white, { rx: 1.5, sw: 0.9 })).join('');
const mat = (x, w) => rect(x, 282, w, 9, '#3a3632', { rx: 2 }) + shade(x, 282, w, 9, 'dots', 0.6);

function lineKitchen(c, H) {
  const { r, o } = c;
  let s = kitchenShell(c);
  // hood with filters
  s += poly([[196, 14], [404, 14], [404, 66], [210, 66]], P.steel) + rect(220, 46, 184, 16, '#7f898f', { sw: 1.2 }) + shade(220, 46, 184, 16, 'vlines', 0.8) + line(204, 40, 404, 40, { sw: 1 }) + rect(286, 22, 40, 10, P.white, { sw: 0.8 }) + text(306, 30, 'FIRE SYS', { size: 5 });
  // the pass: tickets on the rail, heat lamps, plates up
  s += rect(30, 80, 158, 76, '#e9c9a0', { sw: 1.8 }) + rect(30, 80, 158, 30, '#d9a877', { sw: 0 }) + circle(64, 126, 7, P.dark, { sw: 0, op: 0.35 }) + rect(54, 132, 20, 20, P.dark, { sw: 0, op: 0.35, rx: 6 }) + circle(150, 124, 7, P.dark, { sw: 0, op: 0.3 }) + rect(140, 130, 20, 22, P.dark, { sw: 0, op: 0.3, rx: 6 });
  s += rect(30, 80, 158, 76, 'none', { sw: 1.8 }) + rect(30, 80, 158, 5, P.steel, { sw: 1.2 });
  const nt = r.int(3, 7);
  for (let i = 0; i < nt; i++) { const x = 36 + i * 21, h = r.int(16, 30); s += rect(x, 84, 15, h, i === 0 ? P.pink : P.white, { sw: 0.9 }) + scribble(r, x + 2, 89, 11, Math.floor(h / 5) - 1, 4.4); }
  for (const x of [84, 132]) s += line(x, 85, x, 108, { sw: 1.2 }) + poly([[x - 9, 118], [x + 9, 118], [x + 5, 108], [x - 5, 108]], P.rust, { sw: 1.2 }) + rect(x - 6, 118, 12, 2.5, P.glow, { sw: 0 });
  s += rect(24, 154, 170, 7, P.steel, { rx: 1 });
  for (const x of [72, 122]) s += ellipse(x, 153, 17, 3.6, P.white, { sw: 1.1 }) + ellipse(x - 2, 150, 9, 3.6, r.pick([P.rust, P.mustard, P.green]), { sw: 0.9 }) + circle(x + 7, 149, 2.6, r.pick([P.green, P.red]), { sw: 0.7 });
  s += circle(160, 150, 4.6, P.mustard, { sw: 1 }) + circle(160, 145, 1.4, P.dark, { sw: 0 });
  // lowboy under the pass
  s += rect(24, 161, 170, 75, '#aab3b8') + line(108, 161, 108, 236, { sw: 1.2 }) + line(34, 176, 60, 176, { sw: 2.6 }) + line(118, 176, 144, 176, { sw: 2.6 }) + shade(24, 220, 170, 16, 'hlines', 0.6);
  // shelf over the range: squeeze bottles, pans, a stack of ninth-pans
  s += rect(214, 104, 190, 5, P.steel, { sw: 1.2 });
  for (let i = 0; i < 5; i++) s += poly([[224 + i * 13, 104], [233 + i * 13, 104], [232 + i * 13, 88], [229.5 + i * 13, 82], [227.5 + i * 13, 82], [225 + i * 13, 88]], r.pick([P.yellow, P.red, P.cream, P.green, P.white]), { sw: 1 });
  s += plateStack(330, 104, 6, 34) + rect(360, 86, 36, 18, P.steel, { sw: 1.1 }) + line(360, 92, 396, 92, { sw: 0.8 }) + line(360, 98, 396, 98, { sw: 0.8 });
  // the range
  s += rect(214, 200, 190, 90, '#8d9399') + rect(210, 194, 198, 7, '#3a3632', { rx: 1 });
  for (let i = 0; i < 9; i++) s += circle(226 + i * 20, 210, 3.4, i % 3 === 1 ? P.red : P.dark, { sw: 1 });
  s += rect(222, 222, 96, 60, '#7f858b', { sw: 1.3 }) + rect(236, 236, 68, 22, '#3a3632', { rx: 2, sw: 1.1 }) + capsule([[228, 228], [312, 228]], 2.2, P.steel) + rect(326, 222, 80, 60, '#7f858b', { sw: 1.3 }) + capsule([[332, 228], [400, 228]], 2.2, P.steel);
  s += rect(288, 228, 14, 30, P.white, { sw: 1 }) + line(288, 250, 302, 250, { sw: 1.6, stroke: P.blue });
  // stock pot and a back pan
  s += flame(306, 194, 0.55) + flame(322, 194, 0.55) + rect(294, 158, 42, 32, P.steel, { rx: 2 }) + rect(290, 154, 50, 5, P.steel, { rx: 2 }) + rect(286, 166, 8, 4, P.dark, { rx: 2, sw: 1 }) + rect(336, 166, 8, 4, P.dark, { rx: 2, sw: 1 }) + steam(304, 150, 3, 26);
  s += flame(372, 194, 0.5) + rect(354, 180, 38, 9, '#3a3632', { rx: 2 }) + capsule([[392, 183], [410, 178]], 2.6, '#3a3632');
  s += mat(140, 90);
  // the pan in hand: a toss over the flame
  const pan = flame(244, 194, 0.8) + flame(258, 194, 0.8) + capsule([[H.x + 30, H.y - 110], [H.x + 54, H.y - 104]], 3, '#3a3632') + poly([[228, 176], [274, 174], [270, 186], [234, 187]], '#3a3632', { sw: 1.5 })
    + [[240, 166], [250, 158], [259, 162], [266, 168], [246, 170]].map(([x, y], i) => circle(x, y, 2.2, [P.green, P.orange, P.red, P.green, P.yellow][i], { sw: 0.7 })).join('') + path('M236 170q14 -22 34 -4', 'none', { sw: 0.8, dash: '2 3', op: 0.6 });
  return { back: s, tool: pan, arm: 'push' };
}

function dishPit(c, H) {
  const { r } = c;
  let s = kitchenShell(c);
  s += wallClock(c, 172, 58, 13) + board(36, 54, 104, 16, 'EMPLOYEES MUST WASH HANDS', P.white, P.red, { size: 5.4 });
  // overhead shelf: clean racks, bowls
  s += rect(214, 94, 190, 5, P.steel, { sw: 1.2 }) + line(224, 99, 224, 110, { sw: 1.4 }) + line(394, 99, 394, 110, { sw: 1.4 });
  for (let i = 0; i < 3; i++) s += rect(300, 82 - i * 13, 62, 12, [P.sea, P.sky, P.sea][i], { sw: 1.1 }) + shade(300, 82 - i * 13, 62, 12, 'cross', 0.8);
  s += plateStack(244, 94, 8, 30) + Array.from({ length: 4 }, (_, i) => path(`M${374} ${92 - i * 5}h24l-4 5h-16Z`, P.white, { sw: 0.9 })).join('');
  // bus cart loaded with tubs
  s += line(40, 150, 40, 284, { sw: 2.6 }) + line(126, 150, 126, 284, { sw: 2.6 }) + rect(36, 196, 94, 5, P.steel, { sw: 1.2 }) + rect(36, 250, 94, 5, P.steel, { sw: 1.2 }) + circle(46, 287, 4, P.dark) + circle(120, 287, 4, P.dark);
  for (const y of [196, 250]) {
    s += poly([[44, y - 26], [122, y - 26], [118, y], [48, y]], P.gray, { sw: 1.4 });
    s += plateStack(64, y - 26, r.int(2, 5), 24) + rect(86, y - 38, 9, 12, P.white, { rx: 1, sw: 0.9 }) + rect(98, y - 36, 9, 10, P.sky, { rx: 1, sw: 0.9, op: 0.8 }) + line(104, y - 36, 110, y - 46, { sw: 1.2, stroke: P.steel });
  }
  // dish table, sink apron, chemicals below
  s += rect(146, 192, 262, 7, '#c9d0d3', { rx: 1 }) + rect(146, 184, 262, 8, 'none', { sw: 0 }) + line(154, 199, 154, 288, { sw: 3 }) + line(292, 199, 292, 288, { sw: 3 }) + rect(190, 199, 96, 36, '#aab3b8', { sw: 1.4 }) + line(238, 235, 238, 252, { sw: 3 }) + rect(150, 256, 146, 5, P.steel, { sw: 1.2 });
  s += rect(204, 232, 20, 24, P.blue, { rx: 3, sw: 1.2 }) + rect(210, 226, 8, 7, P.white, { sw: 0.9 }) + rect(207, 240, 14, 8, P.white, { sw: 0.6 }) + rect(246, 234, 20, 22, P.red, { rx: 3, sw: 1.2 }) + rect(252, 228, 8, 7, P.white, { sw: 0.9 }) + rect(249, 242, 14, 8, P.white, { sw: 0.6 });
  // rack of plates under the spray
  s += Array.from({ length: 6 }, (_, i) => ellipse(206 + i * 9, 170, 2.6, 13, P.white, { sw: 1 })).join('') + rect(196, 176, 62, 16, P.sea, { sw: 1.3 }) + shade(196, 176, 62, 16, 'cross', 0.9);
  // the machine: hood up, steam rolling
  s += rect(300, 100, 104, 92, '#b5bec3', { sw: 1.6 }) + rect(306, 106, 98, 56, '#c9d0d3', { sw: 1.2 }) + capsule([[298, 168], [298, 130], [318, 124]], 2.6, P.dark) + circle(330, 176, 5, P.white, { sw: 1 }) + line(330, 176, 333, 173, { sw: 0.9, stroke: P.red }) + circle(346, 176, 5, P.white, { sw: 1 }) + line(346, 176, 343, 173, { sw: 0.9 }) + rect(362, 170, 34, 12, '#1e1c1a', { sw: 0.8 }) + text(379, 179.5, `${r.int(180, 186)}°F`, { size: 6.5, fill: P.red, font: 'monospace' });
  s += steam(318, 98, 4, 30) + rect(300, 199, 104, 90, '#aab3b8', { sw: 1.4 }) + rect(310, 210, 84, 40, '#9aa5ab', { sw: 1 });
  // wet floor, drain
  s += ellipse(250, 290, 44, 5, '#c98f7e', { sw: 0, op: 0.7 }) + circle(330, 291, 6, P.dark, { sw: 1 }) + shade(324, 285, 12, 12, 'cross', 0.9) + mat(140, 84);
  // pre-rinse sprayer on its spring
  const nx = H.x + 32, ny = H.y - 128;
  let tool = capsule([[268, 192], [268, 78]], 3, P.steel) + path(`M268 78Q268 56 244 60Q${nx} 66 ${nx} ${ny - 16}`, 'none', { sw: 4.6 }) + path(`M268 78Q268 56 244 60Q${nx} 66 ${nx} ${ny - 16}`, 'none', { sw: 2.2, stroke: '#c9d0d3', dash: '2 2.4' }) + rect(260, 110, 16, 6, P.steel, { rx: 1, sw: 1 });
  tool += poly([[nx - 4, ny - 16], [nx + 4, ny - 16], [nx + 7, ny + 2], [nx - 7, ny + 2]], P.dark, { sw: 1.2 }) + capsule([[nx + 5, ny - 12], [nx + 14, ny - 4]], 1.6, P.steel);
  for (let i = -2; i <= 2; i++) tool += line(nx + i * 2, ny + 4, nx + i * 7, 166, { sw: 1, stroke: '#eaf4f6', dash: '4 3' });
  return { back: s, tool, arm: 'fwd' };
}

function prepKitchen(c, H) {
  const { r } = c;
  let s = kitchenShell(c);
  // the walk-in
  s += rect(12, 50, 104, 186, '#c9d0d3', { sw: 1.8 }) + rect(20, 58, 88, 178, '#b5bec3', { sw: 1.2 }) + capsule([[100, 128], [100, 164]], 4, P.steel) + rect(94, 140, 12, 10, P.dark, { rx: 1, sw: 1 }) + circle(40, 78, 7, P.white, { sw: 1 }) + line(40, 78, 43, 74, { sw: 0.9, stroke: P.red }) + board(30, 96, 56, 13, 'KEEP CLOSED', P.yellow, INK, { size: 5.6 }) + rect(34, 118, 40, 30, P.white, { sw: 0.8 }) + scribble(r, 38, 124, 32, 5, 5);
  // knife magnet, dry storage with tape labels
  s += rect(128, 100, 62, 5, P.dark, { rx: 1 });
  [[136, 30, 5], [150, 22, 4], [162, 34, 6], [178, 18, 3]].forEach(([x, l, w]) => { s += rect(x - 1.6, 92, 3.2, 10, P.woodDark, { rx: 1, sw: 0.9 }) + poly([[x - w / 2, 102], [x + w / 2, 102], [x + w / 2, 102 + l * 0.7], [x - w / 2, 102 + l]], '#d5dbde', { sw: 1 }); });
  s += rect(204, 100, 200, 5, P.steel, { sw: 1.2 }) + rect(204, 146, 200, 5, P.steel, { sw: 1.2 });
  ['RICE', 'FLOUR', 'SALT', 'BEANS'].forEach((t, i) => { const x = 210 + i * 48, k = [P.white, P.cream, P.white, P.brick][i]; s += rect(x, 62, 40, 38, '#eef2ee', { rx: 2, sw: 1.2 }) + rect(x + 1.5, 62 + r.int(6, 16), 37, 20, k, { sw: 0, op: 0.8 }) + rect(x, 62, 40, 38, 'none', { rx: 2, sw: 1.2 }) + rect(x - 2, 58, 44, 6, [P.red, P.blue, P.green, P.mustard][i], { rx: 2, sw: 1.1 }) + board(x + 5, 80, 30, 10, t, P.white, P.blue, { size: 5.6, sw: 0.6 }); });
  for (let i = 0; i < 7; i++) { const x = 210 + i * 27, n = r.int(1, 3); for (let j = 0; j < n; j++) s += poly([[x, 146 - j * 12], [x + 18, 146 - j * 12], [x + 20, 135 - j * 12], [x - 2, 135 - j * 12]], r.pick(['#eef2ee', P.sage, P.rust, P.mustard, '#eef2ee']), { sw: 1 }) + rect(x + 4, 138 - j * 12, 10, 4.6, P.sky, { sw: 0.5 }); }
  // steel table, lexans and a sack below
  s += rect(146, 192, 262, 7, '#c9d0d3', { rx: 1 }) + line(154, 199, 154, 288, { sw: 3 }) + line(396, 199, 396, 288, { sw: 3 }) + rect(150, 254, 254, 5, P.steel, { sw: 1.2 });
  for (let i = 0; i < 2; i++) s += rect(214 + i * 62, 222, 54, 32, P.sky, { rx: 2, op: 0.7, sw: 1.2 }) + rect(216 + i * 62, 236, 50, 17, [P.green, P.orange][i], { sw: 0, op: 0.6 }) + rect(212 + i * 62, 218, 58, 6, P.white, { rx: 2, sw: 1.1 }) + rect(232 + i * 62, 228, 18, 6, P.white, { sw: 0.5 });
  s += path('M338 254q-4 -34 14 -36h22q16 4 12 36Z', '#c9a877', { sw: 1.4 }) + shade(340, 222, 44, 30, 'cross', 0.5) + text(362, 242, 'ONIONS', { size: 6 }) + rect(160, 262, 50, 26, P.wood, { sw: 1.3 }) + line(160, 271, 210, 271, { sw: 1 }) + line(160, 280, 210, 280, { sw: 1 }) + circle(176, 262, 5, P.green, { sw: 0.9 }) + circle(190, 260, 5, P.green, { sw: 0.9 });
  // on the table: board, mise, hotel pans, quarts
  s += rect(204, 186, 92, 6, r.pick([P.green, P.cream, P.yellow]), { rx: 1.5 });
  s += ellipse(276, 183, 14, 4.5, P.green, { sw: 1 }) + circle(270, 181, 1.8, P.sage, { sw: 0 }) + circle(281, 182, 1.8, P.sage, { sw: 0 }) + circle(244, 180, 6.5, P.mustard) + path('M244 173.5q1 -4 3 -4', 'none', { sw: 1 }) + capsule([[252, 183], [264, 185]], 3.4, P.orange);
  s += rect(306, 176, 66, 16, '#b5bec3', { sw: 1.3 }) + rect(302, 173, 74, 4, '#c9d0d3', { rx: 1, sw: 1 }) + rect(307, 170, 20, 4, P.red, { sw: 0.7 }) + rect(329, 170, 20, 4, P.green, { sw: 0.7 }) + rect(351, 170, 20, 4, P.cream, { sw: 0.7 });
  for (let j = 0; j < 3; j++) s += poly([[382, 192 - j * 11], [398, 192 - j * 11], [400, 182 - j * 11], [380, 182 - j * 11]], '#eef2ee', { sw: 1 }) + rect(385, 185 - j * 11, 10, 4.4, P.sky, { sw: 0.5 });
  s += mat(140, 84);
  const kx = H.x + 30, ky = H.y - 110;
  const tool = rect(kx - 4, ky - 2.5, 12, 5, P.woodDark, { rx: 1.5, sw: 1, tf: `rotate(14 ${kx} ${ky})` }) + poly([[kx + 7, ky - 2], [kx + 36, ky + 7], [kx + 6, ky + 8]], '#d5dbde', { sw: 1.1 });
  return { back: s, tool, arm: 'push' };
}

function backhouse(c) {
  const { r, o, hero } = c;
  c.noTint = true;
  const kind = kindOf(c, ['line', 'dish', 'prep']);
  const H = { x: 176, y: 286, s: 1.9 };
  const K = { line: lineKitchen, dish: dishPit, prep: prepKitchen }[kind](c, H);
  let s = K.back;
  const crowd = o.crowd ?? r.int(0, 1), whites = { top: P.white, bot: '#3b3f4a', apron: true, skirt: false };
  const kids = c.comp.filter(k => k.kind !== 'baby');
  if (crowd >= 2) s += person({ ...c.extra(), ...whites }, { x: 352, y: 292, s: 1.9, face: 2, arm: 'fwd', arm2: 'fwd' });
  if (crowd >= 1) s += person({ ...c.extra(), ...whites }, { x: kids.length ? 46 : 92, y: 290, s: 1.9, face: 1, arm: 'fwd', carry: r.pick(['plate', 'box', 'pot', null]) });
  if (crowd >= 3) s += person({ ...c.extra(), apron: true }, { x: 22, y: 294, s: 1.9, face: 1, arm: 'hip' });
  s += entourage(c, 118, 288, 1.9, -1, 1);
  const carry = grounded(o.prop) ? null : o.prop;
  if (grounded(o.prop)) s += prop(o.prop, 100, 290, 1.9);
  // tool first so the near hand closes over it
  s += K.tool + person(hero, { x: H.x, y: H.y, s: H.s, face: 1, pose: o.pose === 'lean' ? 'lean' : 'stand', arm: carry ? 'fwd' : K.arm, arm2: carry ? K.arm : 'hip', carry }) + chestBaby(c, H.x, H.y, H.s, 1);
  return s;
}

// ---- worksite ---------------------------------------------------------------
// The hero at work: pose, prop, a baby on the chest. A seat (when sitting) is the scene's job.
function atWork(c, x, y, s, f, o2 = {}) {
  const { o, hero } = c;
  const sit = o.pose === 'sit' || o.pose === 'lie', reach = o.pose === 'reach';
  const gp = grounded(o.prop), carry = 'carry' in o2 ? o2.carry : sit && gp ? null : o.prop;
  const lift = ['box', 'package', 'plant', 'flowers', 'lamp', 'bottle', 'detergent'].includes(carry), pole = ['mop', 'broom', 'shovel', 'umbrella', 'cane'].includes(carry);
  const arm = o2.arm && !(carry && o2.arm === 'up' && !lift) ? o2.arm : carry ? (gp || pole ? 'push' : reach ? (lift ? 'up' : 'down') : 'fwd') : reach ? 'up' : 'down';
  const arm2 = o2.arm2 || (sit ? 'lap' : reach && carry && !lift ? 'up' : 'down');
  const b = c.comp.find(k => k.kind === 'baby');
  return person(o2.look || hero, { x, y, s, face: f, pose: sit ? 'sit' : stance(o.pose, 'stand'), arm, arm2, carry })
    + (b ? baby(b.look, x + (f === 0 ? 0 : f * 6 * s), y - (sit ? 48 : 62) * s, s) : '');
}
const isSit = c => c.o.pose === 'sit' || c.o.pose === 'lie';
const zig = (x0, y0, x1, y1, n, w) => { // lattice web between two parallel chords (vertical when x0 === x1)
  let d = `M${x0} ${y0}`;
  for (let i = 1; i <= n; i++) { const t = i / n, k = i % 2 ? w : 0; d += x0 === x1 ? `L${x0 + k} ${y0 + (y1 - y0) * t}` : `L${x0 + (x1 - x0) * t} ${y0 + k}`; }
  return path(d, 'none', { sw: 1 });
};
const workers = (c, n, spots, dress) => spots.slice(0, n).map(([x, y, s, f, extra]) => person(dress(c.extra()), { x, y, s, face: f, arm: c.r.pick(['down', 'hip', 'fwd']), ...extra })).join('');

function construction(c, H) {
  const { r, o } = c;
  let s = sky(c, 0, 0, 400, 200, { skyline: false }) + cityline(c, 0, 130, 400, 70);
  // the neighbour's brick wall, wrapped in scaffold and green netting
  s += rect(-2, 34, 160, 204, mix(P.brick, P.gray, 0.25), { sw: 1.4 }) + shade(-2, 34, 160, 204, 'brick', 0.45);
  for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) s += rect(12 + i * 50, 46 + j * 42, 22, 28, '#3a3632', { sw: 1.1 });
  for (const x of [6, 58, 110, 154]) s += capsule([[x, 56], [x, 236]], 2.2, P.steel);
  for (let y = 70; y < 230; y += 36) {
    s += rect(-2, y, 160, 5, P.wood, { sw: 1 }) + line(-2, y + 9, 158, y + 9, { sw: 1.4, stroke: P.steel });
    for (const x of [6, 58, 110]) s += line(x, y + 9, x + (x === 110 ? 44 : 52), y + 36, { sw: 1, stroke: P.dark, op: 0.7 });
  }
  s += rect(-2, 56, 160, 120, P.green, { sw: 0, op: 0.3 }) + shade(-2, 56, 160, 120, 'cross', 0.35);
  // the new building: slabs, columns, rebar with orange caps, a tarp
  const cols = [204, 256, 308, 360];
  for (const y of [66, 110, 154, 198]) {
    s += rect(196, y, 210, 7, P.concrete, { sw: 1.3 });
    if (y < 198) for (const x of cols) s += rect(x, y + 7, 9, 37, '#bdb6a6', { sw: 1.2 });
  }
  for (const x of cols) s += rect(x, 205, 9, 33, '#bdb6a6', { sw: 1.2 });
  s += rect(196, 205, 210, 33, P.dark, { sw: 0, op: 0.28 }) + rect(204, 205, 52, 33, P.gray, { sw: 1 }) + shade(204, 205, 52, 33, 'brick', 0.6);
  for (const x of cols) for (let k = 0; k < 3; k++) s += line(x + 1.5 + k * 3, 66, x + 1.5 + k * 3, 44 + k * 3, { sw: 1.2, stroke: P.rust }) + circle(x + 1.5 + k * 3, 44 + k * 3, 1.8, P.orange, { sw: 0.7 });
  s += line(196, 96, 406, 96, { sw: 0.9 }) + line(196, 140, 406, 140, { sw: 0.9 }) + rect(264, 117, 96, 37, P.blue, { sw: 1.2, op: 0.9 }) + path('M268 121L290 140M320 121L340 150', 'none', { sw: 0.8, op: 0.5 });
  if (c.dark) for (const y of [96, 140, 184]) for (let x = 210; x < 400; x += 26) c.lit(circle(x, y + 2, 1.8, P.glow, { sw: 0.6 }));
  // tower crane: mast, jib, a load of plywood on the hook
  const mx = 334;
  s += capsule([[mx, 16], [mx, 238]], 2.2, P.yellow) + capsule([[mx + 12, 16], [mx + 12, 238]], 2.2, P.yellow) + zig(mx, 16, mx, 238, 18, 12);
  s += capsule([[70, 16], [404, 16]], 2.2, P.yellow) + capsule([[70, 26], [404, 26]], 2.2, P.yellow) + zig(70, 16, 404, 16, 28, 10);
  s += poly([[mx, 16], [mx + 6, -2], [mx + 12, 16]], P.yellow, { sw: 1.2 }) + line(mx + 6, -2, 90, 16, { sw: 0.8 }) + rect(mx - 14, 27, 14, 13, P.yellow, { sw: 1.2 }) + rect(mx - 11, 30, 8, 6, P.sky, { sw: 0.8 });
  const hx = r.int(120, 170);
  s += rect(hx - 3, 26, 6, 4, P.dark, { sw: 1 }) + line(hx, 30, hx, 58, { sw: 1 }) + rect(hx - 4, 58, 8, 7, P.yellow, { sw: 1 }) + line(hx, 65, hx - 18, 78, { sw: 0.9 }) + line(hx, 65, hx + 18, 78, { sw: 0.9 }) + rect(hx - 24, 78, 48, 6, P.wood, { sw: 1.2 }) + rect(hx - 24, 84, 48, 3, mix(P.wood, P.sand, 0.5), { sw: 1 });
  // plywood fence along the street side
  const ply = r.pick(['#2f5d4f', P.blue, P.white]);
  s += rect(-2, 176, 196, 62, ply, { sw: 1.6 }) + rect(-2, 172, 196, 5, P.wood, { sw: 1.2 });
  for (let x = 38; x < 194; x += 40) s += line(x, 177, x, 238, { sw: 1, op: 0.6 });
  const stc = ply === P.white ? P.navy : P.white;
  s += text(56, 222, 'POST NO BILLS', { size: 7, fill: stc, ls: 1, op: 0.8 }) + text(150, 196, 'POST NO BILLS', { size: 7, fill: stc, ls: 1, op: 0.8 });
  s += rect(98, 188, 24, 30, P.white, { sw: 0.9 }) + text(110, 195, 'PERMIT', { size: 4.2 }) + scribble(r, 101, 199, 18, 4, 4) + rect(126, 190, 20, 14, P.yellow, { sw: 0.8 }) + text(136, 199, 'HARD HAT', { size: 4 });
  // dirt, tracks, puddles
  s += rect(0, 238, 400, 62, '#b49c76', { sw: 0 }) + shade(0, 238, 400, 62, 'dots', 0.5) + line(0, 238, 400, 238);
  s += path('M0 262Q120 254 260 270T420 266M0 270Q120 262 260 278T420 274', 'none', { sw: 1, op: 0.35 });
  if (c.wx === 'rain' || c.wx === 'snow') s += ellipse(84, 284, 34, 5, c.wx === 'snow' ? P.white : mix(c.T.sky[1], P.slate, 0.3), { sw: 0.8 });
  // rebar on dunnage, a cone, the seat
  for (const x of [282, 366]) s += rect(x - 10, 274, 20, 9, P.woodDark, { sw: 1 });
  for (let i = 0; i < 7; i++) s += capsule([[254 + (i % 2) * 3, 272 - i * 2.2], [404, 271 - i * 2.2]], 2, P.rust);
  s += poly([[108, 290], [126, 290], [120, 258], [114, 258]], P.orange, { sw: 1.3 }) + rect(104, 288, 26, 4, P.orange, { sw: 1.2 }) + poly([[112.5, 268], [121.5, 268], [122.5, 274], [111.5, 274]], P.white, { sw: 0 });
  if (isSit(c)) {
    for (let i = 0; i < 6; i++) s += rect(H.x - 32, H.y - 61 + i * 10.2, 44, 10.2, i % 2 ? P.sand : mix(P.sand, P.wood, 0.4), { sw: 1 });
    s += rect(H.x + 6, H.y - 61 - 9, 10, 9, P.white, { sw: 1, rx: 1 });
  }
  const dress = L => ({ ...hardhat(L, r.pick([P.white, P.yellow, P.orange, P.blue])), vest: r.chance(0.7) });
  const n = [0, 1, 2, 3][o.crowd ?? r.int(0, 2)];
  s += workers(c, n, [[232, 198, 0.85, 1, { arm: 'fwd' }], [346, 290, 1.85, -1, { pose: 'bend', arm: 'hang' }], [52, 282, 1.75, 1, { carry: r.pick(['coffee', 'form', null]) }]], dress);
  return { back: s, look: hardhat(c.hero, r.pick([P.yellow, P.white, P.orange])), outdoor: true };
}

function warehouse(c, H) {
  const { r, o } = c;
  c.noTint = true;
  const grocer = o.sign ? true : r.chance(0.35);
  let s = rect(0, 0, 400, 240, grocer ? '#e9e4d2' : '#c9c4b4', { sw: 0 }) + (grocer ? '' : shade(0, 30, 400, 210, 'brick', 0.3));
  s += rect(0, 0, 400, 28, grocer ? P.white : '#5d5a55', { sw: 0 }) + line(0, 28, 400, 28, { sw: 1.2 });
  s += rect(0, 240, 400, 60, grocer ? '#d8d2c2' : '#a9a397', { sw: 0 }) + shade(0, 240, 400, 60, grocer ? 'tile' : 'dots', 0.45) + line(0, 240, 400, 240);
  if (grocer) {
    s += tube(30, 12, 120) + tube(250, 12, 120);
    // gondola: five shelves of goods, gaps where the stock ran out
    s += rect(-2, 58, 404, 182, P.white, { sw: 1.4 }) + rect(-2, 50, 404, 10, P.steel, { sw: 1.2 });
    for (let j = 0; j < 5; j++) {
      const y = 100 + j * 36;
      let x = 2;
      while (x < 396) {
        const w = r.int(9, 18), h = r.int(16, 30), col = r.pick([P.red, P.yellow, P.orange, P.blue, P.green, P.plum, P.cream, P.teal, P.rust, P.white]);
        if (r.chance(0.12)) { x += w * 2; continue; }
        for (let k = 0; k < 2 && x < 396; k++, x += w + 1) s += rect(x, y - h, w, h, col, { rx: h < 20 ? 3 : 1, sw: 0.9 }) + rect(x + 2, y - h * 0.65, w - 4, h * 0.3, P.white, { sw: 0, op: 0.7 });
        x += 2;
      }
      s += rect(-2, y, 404, 6, P.steel, { sw: 1.1 });
      for (let x2 = 14; x2 < 400; x2 += r.int(30, 50)) s += rect(x2, y + 0.5, 12, 5, r.chance(0.3) ? P.yellow : P.white, { sw: 0.6 });
    }
    const sign = String(o.sign || r.pick(['AISLE 7', 'AISLE 4', 'AISLE 12'])).toUpperCase();
    s += line(150, 28, 150, 36, { sw: 1 }) + line(250, 28, 250, 36, { sw: 1 }) + board(132, 34, 136, 18, sign, P.blue, P.white) + board(140, 52, 120, 10, r.pick(['RICE · BEANS · CANNED', 'CEREAL · COFFEE · TEA', 'PASTA · SAUCE · OIL']), P.white, P.blue, { size: 5.5 });
  } else {
    for (const x of [80, 200, 320]) s += line(x, 28, x, 38, { sw: 1 }) + poly([[x - 11, 50], [x + 11, 50], [x + 5, 38], [x - 5, 38]], P.steel, { sw: 1.2 }) + ellipse(x, 50, 11, 2.4, P.glow, { sw: 1 });
    // pallet racking: blue uprights, orange beams, cartons on pallets
    const ups = [-4, 128, 260, 392];
    for (const x of ups) s += rect(x, 56, 9, 184, P.blue, { sw: 1.3 }) + shade(x, 56, 9, 184, 'hlines', 0.5);
    for (const y of [104, 168]) for (let b = 0; b < 3; b++) {
      const x0 = ups[b] + 9, x1 = ups[b + 1];
      s += rect(x0, y - 4, x1 - x0, 4, P.wood, { sw: 0.9 });
      let x = x0 + 3;
      while (x < x1 - 14) { const w = r.int(16, 30), h = r.int(18, 34); if (x + w > x1 - 2) break; s += carton(r, x, y - 4 - h, w, h); if (r.chance(0.3) && h < 26) s += carton(r, x + 2, y - 4 - h - 16, w - 4, 16); x += w + 2; }
      s += rect(x0, y, x1 - x0, 6, P.orange, { sw: 1.2 }) + rect(x0 + 8, y + 1, 14, 4, P.white, { sw: 0.5 }) + text(x0 + 30, y + 5, `${String.fromCharCode(65 + b)}-${(y === 104 ? 3 : 2)}${r.int(10, 48)}`, { size: 4.2, anchor: 'start' });
    }
    for (let b = 0; b < 3; b++) { const x0 = ups[b] + 12; s += rect(x0, 232, 110, 8, P.wood, { sw: 1 }) + carton(r, x0 + 4, 196, 48, 36) + carton(r, x0 + 56, 206, 44, 26); }
    s += rect(-2, 250, 404, 4, P.yellow, { sw: 0.8 });
  }
  // the work: a cart of cartons in the foreground
  if (grocer) {
    s += capsule([[286, 196], [286, 290]], 2, P.steel) + capsule([[384, 196], [384, 290]], 2, P.steel) + rect(280, 262, 112, 9, P.steel, { sw: 1.2 });
    s += carton(r, 292, 228, 40, 34) + carton(r, 336, 236, 40, 26) + carton(r, 300, 204, 30, 24) + rect(342, 218, 26, 18, P.yellow, { sw: 1 }) + circle(290, 292, 4, P.dark) + circle(380, 292, 4, P.dark);
  } else {
    s += rect(278, 276, 116, 8, P.wood, { sw: 1.2 }) + line(290, 284, 290, 288, { sw: 3 }) + carton(r, 282, 238, 54, 38) + carton(r, 338, 244, 52, 32) + carton(r, 292, 206, 46, 32) + carton(r, 342, 216, 42, 28);
    s += rect(280, 202, 112, 74, P.sky, { sw: 0, op: 0.22 }) + path('M282 210L390 230M282 250L390 262', 'none', { sw: 0.7, op: 0.4 });
    s += capsule([[272, 286], [250, 226]], 2.2, P.dark) + rect(244, 218, 14, 6, P.red, { rx: 2 }) + circle(274, 288, 4, P.dark);
  }
  if (isSit(c)) s += carton(r, H.x - 32, H.y - 33, 46, 33) + carton(r, H.x - 28, H.y - 61, 40, 28);
  else if (!o.prop) s += carton(r, H.x + 40, H.y - 30, 40, 30);
  const dress = L => ({ ...L, vest: !grocer && r.chance(0.6), apron: grocer });
  const n = [0, 1, 2, 3][o.crowd ?? r.int(0, 2)];
  s += workers(c, n, [[60, 284, 1.8, 1, { carry: grocer ? 'box' : 'form', arm: 'fwd' }], [236, 240, 1.3, 2, { arm: 'up' }], [26, 290, 1.9, 1, { carry: 'phone' }]], dress);
  return { back: s, look: grocer ? { ...c.hero, apron: true } : c.hero };
}

function cleaning(c, H) {
  const { r, o } = c;
  c.noTint = true;
  const lobby = r.chance(0.4), keys = o.prop === 'keys';
  let s = rect(0, 0, 400, 236, lobby ? '#e4dccb' : '#e6e2d6', { sw: 0 });
  if (lobby) for (let i = 0; i < 6; i++) s += path(`M${r.int(130, 400)} ${r.int(30, 120)}q${r.int(-30, 30)} 30 ${r.int(-20, 20)} 70`, 'none', { sw: 0.8, op: 0.3 }) + line(130 + i * 46, 26, 130 + i * 46, 236, { sw: 0.8, op: 0.4 });
  else s += rect(0, 180, 400, 56, '#b9b3a6', { sw: 0 }) + line(0, 180, 400, 180, { sw: 1.6 });
  s += rect(0, 0, 400, 26, P.white, { sw: 0 }) + line(0, 26, 400, 26, { sw: 1 });
  [30, 170, 310].forEach((x, i) => { s += c.dark && i === 1 ? rect(x, 10, 80, 6, P.gray, { rx: 3 }) : tube(x, 10, 80); });
  s += rect(0, 236, 400, 64, lobby ? '#d9d4c6' : '#c4bda8', { sw: 0 }) + shade(0, 236, 400, 64, lobby ? 'checker' : 'tile', 0.45) + line(0, 236, 400, 236);
  // window wall onto the city
  s += sky(c, 0, 30, 124, 206, { skyline: false }) + cityline(c, 0, 130, 124, 106) + rect(0, 30, 124, 206, 'none', { sw: 2.4 }) + line(42, 30, 42, 236, { sw: 1.6 }) + line(84, 30, 84, 236, { sw: 1.6 }) + line(0, 206, 124, 206, { sw: 1.6 });
  if (lobby) {
    // brass elevators and the tenant directory
    for (const x of [144, 216]) s += rect(x, 92, 58, 144, P.dark, { sw: 1.5 }) + rect(x + 4, 96, 25, 140, P.mustard, { sw: 1.1 }) + rect(x + 29, 96, 25, 140, P.mustard, { sw: 1.1 }) + rect(x + 17, 74, 24, 12, '#1e1c1a', { rx: 2 }) + text(x + 29, 83, String(r.int(1, 40)), { size: 7, fill: P.red, font: 'monospace' });
    s += rect(204, 150, 8, 14, P.steel, { rx: 2, sw: 1 }) + circle(208, 155, 1.6, P.white, { sw: 0.6 });
    s += rect(296, 60, 80, 96, '#2a2826', { rx: 2 }) + text(336, 72, 'DIRECTORY', { size: 6, fill: P.white });
    for (let j = 0; j < 9; j++) s += line(304, 80 + j * 8, 304 + r.int(28, 44), 80 + j * 8, { stroke: P.white, sw: 1.1, op: 0.85 }) + text(368, 82 + j * 8, String(r.int(2, 30)), { size: 4.4, fill: P.white, anchor: 'end' });
  } else {
    // office doors, a print, the exit sign
    for (const [x, n] of [[146, r.int(1201, 1240)], [322, r.int(1241, 1290)]]) {
      s += rect(x - 3, 92, 58, 144, P.gray, { sw: 1.3 }) + rect(x, 96, 52, 140, P.wood, { sw: 1.2 }) + rect(x + 8, 106, 14, 70, mix(P.sky, P.white, 0.5), { sw: 1 }) + shade(x + 8, 106, 14, 70, 'cross', 0.4) + rect(x + 40, 160, 8, 3, P.steel, { sw: 1 });
      s += board(x + 26, 110, 22, 10, String(n), P.white, INK, { size: 6, sw: 0.8 });
    }
    s += rect(220, 94, 76, 54, P.white, { sw: 1.6 }) + rect(226, 100, 30, 42, P.mustard, { sw: 0.8 }) + rect(256, 100, 34, 22, P.teal, { sw: 0.8 }) + rect(256, 122, 34, 20, P.rose, { sw: 0.8 });
    s += board(238, 50, 40, 14, 'EXIT', P.red, P.white);
  }
  if (keys) s += rect(H.x + 34, 132, 18, 24, P.steel, { rx: 2 }) + circle(H.x + 43, 140, 2.4, P.dark, { sw: 0.8 }) + text(H.x + 43, 152, 'STA 1', { size: 4 }) + path(`M${H.x + 52} 140q8 10 2 24`, 'none', { sw: 0.8 });
  // janitor's cart: shelves, bottles, the yellow bag
  s += rect(266, 196, 64, 80, P.gray, { sw: 1.4 }) + line(266, 222, 330, 222, { sw: 1.2 }) + line(266, 250, 330, 250, { sw: 1.2 });
  for (let i = 0; i < 3; i++) s += rect(272 + i * 14, 182, 9, 14, [P.blue, P.green, P.pink][i], { rx: 2, sw: 1 }) + rect(272 + i * 14, 176, 6, 6, P.white, { sw: 0.8 }) + line(278 + i * 14, 177, 283 + i * 14, 179, { sw: 1 });
  s += circle(314, 236, 10, P.white, { sw: 1.1 }) + circle(314, 236, 3, P.gray, { sw: 0.8 }) + rect(272, 226, 20, 22, P.yellow, { rx: 2, sw: 1 }) + rect(272, 256, 50, 16, '#2a2826', { rx: 3 });
  s += path('M330 192h28l-4 86h-20Z', P.yellow, { sw: 1.4 }) + line(330, 200, 358, 200, { sw: 1 }) + capsule([[262, 190], [262, 210]], 2.4, P.dark);
  for (const x of [272, 324, 350]) s += circle(x, 283, 4.4, P.dark);
  // mop bucket with wringer, the wet floor sign, the shine
  const bx = 218;
  s += rect(bx, 252, 40, 30, P.yellow, { rx: 3 }) + rect(bx + 6, 238, 28, 14, P.yellow, { rx: 2, sw: 1.2 }) + capsule([[bx + 30, 238], [bx + 36, 214]], 1.8, P.dark) + circle(bx + 6, 285, 3.4, P.dark) + circle(bx + 34, 285, 3.4, P.dark) + rect(bx + 3, 255, 34, 4, mix(P.sea, P.gray, 0.5), { sw: 0 });
  if (o.prop !== 'mop') s += prop('mop', bx + 20, 250, 1.6);
  s += poly([[86, 292], [104, 292], [98, 244], [92, 244]], P.yellow, { sw: 1.4 }) + text(95, 264, 'WET', { size: 5 }) + text(95, 272, 'FLOOR', { size: 4.2 }) + poly([[95, 248], [99, 256], [91, 256]], 'none', { sw: 0.8 });
  for (let i = 0; i < 5; i++) s += ellipse(r.int(130, 260), r.int(256, 296), r.int(14, 30), 2, P.white, { sw: 0, op: 0.6 });
  const n = [0, 0, 1, 2][o.crowd ?? r.int(0, 1)];
  s += workers(c, n, [[370, 288, 1.8, -1, { carry: 'trashbag' }], [176, 244, 1.3, 2, {}]], L => ({ ...L, top: '#3b4a63', bot: '#2b3345', skirt: false }));
  return { back: s, arm: keys ? 'out' : undefined };
}

function boilerRoom(c, H) {
  const { r, o } = c;
  c.noTint = true;
  let s = rect(0, 0, 400, 240, '#9c6a55', { sw: 0 }) + shade(0, 0, 400, 240, 'brick', 0.55);
  s += rect(0, 0, 400, 20, P.dark, { sw: 0 }) + line(0, 20, 400, 20);
  s += rect(0, 240, 400, 60, '#a39d90', { sw: 0 }) + shade(0, 240, 400, 60, 'dots', 0.45) + line(0, 240, 400, 240) + ellipse(120, 272, 30, 4, P.dark, { sw: 0, op: 0.25 }) + circle(196, 292, 6, P.dark, { sw: 1 }) + shade(190, 286, 12, 12, 'cross', 0.9);
  // pipes: lagged steam main, a bare return, risers with valves and a gauge
  s += capsule([[-4, 34], [404, 34]], 12, P.white) + Array.from({ length: 9 }, (_, i) => line(20 + i * 46, 28, 20 + i * 46, 40, { sw: 1 })).join('');
  s += capsule([[-4, 52], [404, 52]], 5, P.rust);
  for (const x of [26, 44]) s += capsule([[x, 34], [x, 240]], 5, x === 26 ? P.rust : P.steel);
  s += circle(35, 130, 11, P.red, { sw: 1.3 }) + circle(35, 130, 3, P.dark) + line(24, 130, 46, 130, { sw: 1.2 }) + line(35, 119, 35, 141, { sw: 1.2 });
  s += line(44, 92, 58, 92, { sw: 2 }) + circle(64, 92, 8, P.white, { sw: 1.3 }) + line(64, 92, 68, 87, { sw: 1, stroke: P.red }) + circle(64, 92, 1.4, INK, { sw: 0 });
  const vx = H.x + 22;
  s += capsule([[vx, 52], [vx, 112]], 4, P.rust) + circle(vx, 96, 9, P.red, { sw: 1.3 }) + circle(vx, 96, 2.4, P.dark) + line(vx - 9, 96, vx + 9, 96, { sw: 1.1 }) + line(vx, 87, vx, 105, { sw: 1.1 });
  // signs, the log on its nail, a bulb
  s += board(80, 64, 86, 16, 'BOILER ROOM', P.red, P.white) + board(80, 82, 86, 10, 'AUTHORIZED PERSONNEL ONLY', P.white, P.red, { size: 4.2 });
  s += rect(96, 108, 30, 40, P.wood, { rx: 2 }) + rect(99, 114, 24, 32, P.white, { sw: 0.8 }) + text(111, 120, 'LOG', { size: 4.4 }) + scribble(r, 101, 125, 20, 5, 4) + rect(106, 106, 10, 4, P.steel, { sw: 0.8 });
  s += line(150, 20, 150, 50, { sw: 1 }) + circle(150, 56, 6, P.glow, { sw: 1.2 }) + rect(147, 46, 6, 5, P.steel, { sw: 0.8 }) + line(153, 52, 153, 76, { sw: 0.6 });
  // the boiler: breeching to the ceiling, burner, gauges, sight glass
  const bc = r.pick(['#7a2e2a', '#3f5a4a', '#6d6a5e']);
  s += rect(296, 20, 32, 80, P.steel, { sw: 1.4 }) + line(296, 48, 328, 48, { sw: 1 }) + line(296, 76, 328, 76, { sw: 1 });
  s += rect(194, 244, 196, 10, P.concrete, { sw: 1.2 }) + rect(204, 96, 182, 150, bc, { rx: 10, sw: 1.8 }) + line(204, 130, 386, 130, { sw: 1, op: 0.6 }) + line(204, 216, 386, 216, { sw: 1, op: 0.6 });
  s += rect(312, 140, 54, 24, P.steel, { rx: 1.5, sw: 1 }) + text(339, 150, 'H.P. STEAM', { size: 4.4 }) + text(339, 159, `NO. ${r.int(1000, 9999)}`, { size: 4.2 });
  for (const [x, red] of [[236, 1], [264, 0]]) s += circle(x, 114, 9, P.white, { sw: 1.3 }) + circle(x, 114, 6, 'none', { sw: 0.6, op: 0.5 }) + line(x, 114, x + (red ? 5 : -3), 109, { sw: 1, stroke: red ? P.red : INK }) + circle(x, 114, 1.2, INK, { sw: 0 });
  s += rect(194, 120, 7, 54, P.white, { sw: 1.1 }) + rect(195, 146, 5, 27, P.sea, { sw: 0 }) + line(194, 146, 201, 146, { sw: 0.8 });
  s += rect(212, 172, 54, 40, P.steel, { rx: 6 }) + circle(232, 192, 11, P.dark) + circle(232, 192, 5, P.gray, { sw: 1 }) + rect(266, 184, 18, 16, P.steel, { sw: 1.2 }) + circle(256, 180, 3.4, P.orange, { sw: 1 }) + c.lit(circle(256, 180, 2, P.yellow, { sw: 0 }));
  // an oil drum, a coffee can of rags
  s += rect(126, 186, 40, 54, P.blue, { rx: 3 }) + line(126, 204, 166, 204, { sw: 1 }) + line(126, 222, 166, 222, { sw: 1 }) + ellipse(146, 186, 20, 3, P.blue, { sw: 1.2 });
  return { back: s, arm: o.pose === 'reach' ? 'up' : undefined };
}

function loading(c, H) {
  const { r, o } = c;
  let s = sky(c, 0, 0, 400, 150, { skyline: false }) + cityline(c, 200, 90, 200, 60);
  // the store: brick, windows with AC units, an awning, the gate half up
  s += rect(-2, 14, 214, 224, P.brick, { sw: 1.6 }) + shade(-2, 14, 214, 224, 'brick', 0.45);
  for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) {
    const x = 10 + i * 50, y = 24 + j * 40;
    s += rect(x, y, 26, 30, '#3a3632', { sw: 1.2 }) + rect(x - 2, y + 30, 30, 3, P.concrete, { sw: 0.9 });
    if (c.dark && r.chance(0.45)) s += rect(x + 2, y + 2, 22, 26, P.glow, { sw: 0 });
    if (r.chance(0.35)) s += rect(x + 4, y + 18, 18, 11, P.cream, { sw: 1 }) + shade(x + 4, y + 18, 18, 11, 'vlines', 0.6);
  }
  const name = String(o.sign || r.pick(['WHOLESALE', 'FRUTAS Y VEGETALES', 'DISCOUNT 99', 'GENERAL SUPPLY'])).toUpperCase();
  s += rect(-2, 146, 214, 22, P.green, { sw: 1.4 }) + text(105, 157 + fit(name, 200, 12) * 0.34, name, { size: fit(name, 200, 12), fill: P.white, ls: 1 });
  s += rect(6, 172, 196, 66, '#3a3632', { sw: 1.4 }) + rect(6, 172, 196, 30, P.steel, { sw: 1.2 }) + shade(6, 172, 196, 30, 'hlines', 0.7) + rect(96, 200, 16, 4, P.dark, { sw: 1 });
  for (let i = 0; i < 4; i++) s += carton(r, 14 + i * 44, 212, 36, 26);
  // sidewalk and street, the curb running out under the truck
  s += rect(0, 238, 400, 62, P.concrete, { sw: 0 }) + line(0, 238, 400, 238) + line(80, 238, 40, 300, { sw: 1, op: 0.5 });
  s += poly([[226, 238], [404, 238], [404, 300], [190, 300]], '#5f5a54', { sw: 0 }) + line(226, 238, 190, 300, { sw: 1.8 }) + shade(200, 238, 204, 62, 'dots', 0.4);
  // the truck, back open: boxes inside, the lift gate down
  const tx = 222, tw = 172;
  s += rect(tx + 10, 252, 30, 38, '#22262e', { rx: 4 }) + rect(tx + tw - 40, 252, 30, 38, '#22262e', { rx: 4 });
  s += rect(tx, 50, tw, 196, '#e9e4d6', { sw: 1.8 }) + rect(tx + 10, 72, tw - 20, 168, '#3a3632', { sw: 1.4 }) + rect(tx + 10, 56, tw - 20, 16, P.steel, { sw: 1.2 }) + shade(tx + 10, 56, tw - 20, 16, 'hlines', 0.7) + line(tx + tw / 2, 72, tx + tw / 2, 92, { sw: 1.6, stroke: P.yellow });
  s += poly([[tx + 10, 240], [tx + tw - 10, 240], [tx + tw - 36, 210], [tx + 36, 210]], '#55504a', { sw: 1 }) + rect(tx + 36, 96, tw - 72, 114, '#4a453f', { sw: 1 });
  for (let i = 0; i < 3; i++) s += carton(r, tx + 40 + i * 30, 178 - (i % 2) * 6, 26, 32 + (i % 2) * 6);
  s += carton(r, tx + 46, 150, 28, 28) + carton(r, tx + 104, 142, 24, 30) + carton(r, tx + 16, 196, 30, 42) + carton(r, tx + tw - 50, 188, 36, 50);
  s += rect(tx - 4, 240, tw + 8, 10, P.steel, { sw: 1.4 }) + shade(tx - 4, 240, tw + 8, 10, 'cross', 0.6);
  s += poly([[tx - 2, 278], [tx + tw + 2, 278], [tx + tw + 10, 294], [tx - 12, 294]], '#aab3b8', { sw: 1.4 }) + shade(tx - 8, 280, tw + 14, 14, 'cross', 0.5) + line(tx + 4, 250, tx + 2, 278, { sw: 1 }) + line(tx + tw - 4, 250, tx + tw - 2, 278, { sw: 1 });
  s += lite(c, rect(tx + 2, 214, 6, 20, P.red, { rx: 2, sw: 1 }) + rect(tx + tw - 8, 214, 6, 20, P.red, { rx: 2, sw: 1 }));
  s += rect(tx + tw - 62, 222, 50, 14, P.white, { sw: 0.9 }) + text(tx + tw - 37, 228, "HOW'S MY DRIVING?", { size: 4 }) + text(tx + tw - 37, 234, `USDOT ${r.int(1000000, 3999999)}`, { size: 4 });
  if (isSit(c)) s += rect(H.x - 30, H.y - 61, 60, 6, '#aab3b8', { sw: 1.2 });
  const n = [0, 1, 1, 2][o.crowd ?? r.int(0, 2)];
  s += workers(c, n, [[tx + 64, 210, 1.25, 0, { carry: 'box', arm: 'fwd' }], [40, 292, 1.85, 1, { carry: 'handtruck', arm: 'push' }]], L => ({ ...L, top: r.pick([P.brick, P.navy, '#6b5a48']) }));
  return { back: s, outdoor: true };
}

function ward(c, H) {
  const { r, o } = c;
  c.noTint = true;
  let s = rect(0, 0, 400, 236, '#d6e2d4', { sw: 0 }) + rect(0, 0, 400, 24, P.white, { sw: 0 }) + shade(0, 0, 400, 24, 'tile', 0.4) + line(0, 24, 400, 24, { sw: 1 }) + tube(40, 8, 90) + tube(250, 8, 90);
  s += rect(0, 236, 400, 64, '#d3ccb9', { sw: 0 }) + shade(0, 236, 400, 64, 'tile', 0.4) + line(0, 236, 400, 236) + rect(0, 228, 400, 8, P.slate, { sw: 1 });
  s += capsule([[0, 184], [190, 184]], 4, P.wood);
  // patient room: open door, curtain, the foot of a bed
  s += rect(8, 66, 92, 162, '#eef2ec', { sw: 1.8 }) + path('M14 70H96V200Q86 208 76 200Q66 208 56 200Q46 208 36 200Q26 208 14 200Z', P.sea, { sw: 1.3 }) + path('M30 72V196M50 72V198M70 72V198', 'none', { sw: 0.8, op: 0.5 });
  s += rect(14, 206, 60, 8, P.white, { sw: 1 }) + line(18, 214, 18, 228, { sw: 2 }) + line(68, 214, 68, 228, { sw: 2 }) + board(28, 46, 44, 14, String(r.int(401, 448)), P.navy, P.white);
  s += rect(108, 128, 14, 22, P.white, { rx: 2 }) + rect(111, 140, 8, 6, P.blue, { sw: 0.6 }) + rect(113, 150, 4, 4, P.steel, { sw: 0.8 });
  s += wallClock(c, 150, 64, 14) + board(110, 96, 64, 12, 'QUIET PLEASE', P.white, P.navy, { size: 5.5 });
  // behind the station: the assignment board, telemetry, charts
  s += rect(190, 40, 116, 74, P.white, { sw: 1.6 }) + text(248, 50, 'TODAY · RN · BED', { size: 5.4, fill: P.blue });
  for (let j = 0; j < 5; j++) s += line(196, 58 + j * 11, 300, 58 + j * 11, { sw: 0.6, op: 0.4 }) + text(204, 65 + j * 11, String(r.int(401, 448)), { size: 5, fill: P.red, anchor: 'start' }) + line(226, 62 + j * 11, 226 + r.int(20, 56), 62 + j * 11, { sw: 1, stroke: P.blue });
  s += rect(316, 42, 76, 54, '#1e1c1a', { rx: 3 });
  for (let j = 0; j < 3; j++) s += path(`M320 ${54 + j * 14}h10l3 -7l4 12l3 -5h18l3 -7l4 12l3 -5h16`, 'none', { sw: 1, stroke: [P.green, P.yellow, P.sea][j] });
  s += rect(196, 120, 196, 4, P.steel, { sw: 1 });
  for (let i = 0; i < 14; i++) s += rect(198 + i * 13.5, 124, 11, 24, r.pick([P.red, P.blue, P.green, P.yellow, P.plum, P.teal]), { rx: 1, sw: 0.9 }) + rect(200 + i * 13.5, 128, 7, 4, P.white, { sw: 0.5 });
  // a nurse at the desk behind the counter
  const n = [0, 1, 2, 3][o.crowd ?? r.int(0, 2)];
  const scrub = L => ({ ...L, top: r.pick([P.sea, P.navy, P.plum, '#7fa7c9']), skirt: false, bot: undefined }), fix = L => ({ ...L, bot: L.top });
  if (n >= 1) s += person(fix(scrub(c.extra())), { x: 262, y: 236, s: 1.6, pose: 'sit', face: 0, arm: 'fwd', arm2: 'fwd' });
  s += rect(330, 142, 40, 28, P.dark, { rx: 2 }) + rect(333, 145, 34, 21, '#bfe3ea', { sw: 0 }) + rect(346, 170, 8, 6, P.dark, { sw: 1 });
  s += rect(194, 176, 210, 60, '#b9c4cc', { sw: 1.6 }) + shade(194, 186, 210, 50, 'vlines', 0.25) + rect(190, 170, 216, 7, '#e9e4d6', { rx: 1.5 });
  s += rect(206, 160, 22, 10, P.white, { sw: 0.9 }) + rect(236, 158, 10, 12, P.navy, { rx: 1, sw: 1 }) + line(238, 158, 236, 150, { sw: 0.9, stroke: P.red }) + line(242, 158, 244, 151, { sw: 0.9, stroke: P.blue }) + rect(290, 162, 18, 8, P.dark, { rx: 2 });
  // the gurney in the corridor
  s += rect(6, 246, 116, 8, P.white, { rx: 3 }) + rect(10, 240, 30, 7, P.white, { rx: 3, sw: 1 }) + path('M50 246q20 -6 60 0', 'none', { sw: 0.8, op: 0.5 }) + rect(4, 254, 120, 4, P.steel, { sw: 1.1 }) + line(14, 258, 14, 284, { sw: 2.2 }) + line(114, 258, 114, 284, { sw: 2.2 }) + line(14, 270, 114, 270, { sw: 1.4 }) + circle(14, 288, 4, P.dark) + circle(114, 288, 4, P.dark) + line(20, 236, 20, 246, { sw: 1.2 }) + line(20, 236, 60, 236, { sw: 1.2 });
  if (isSit(c)) s += capsule([[H.x - 20, H.y - 60], [H.x - 24, H.y - 116]], 6, P.slate) + rect(H.x - 24, H.y - 63, 44, 7, P.slate, { rx: 3 }) + line(H.x - 2, H.y - 56, H.x - 2, H.y - 10, { sw: 3 }) + line(H.x - 20, H.y, H.x + 16, H.y, { sw: 2.4 });
  s += workers(c, Math.max(0, n - 1), [[360, 288, 1.85, -1, { carry: 'form', arm: 'fwd' }], [146, 250, 1.4, 2, {}]], L => (r.chance(0.5) ? { ...L, top: P.white, coat: true } : fix(scrub(L))));
  return { back: s, look: c.o.wear ? c.hero : { ...c.hero, top: P.sea, bot: P.sea, skirt: false }, arm: o.prop ? 'fwd' : 'out' };
}

function worksite(c) {
  const { o } = c;
  let kind = kindOf(c, ['construction', 'warehouse', 'cleaning', 'loading', 'ward']);
  if (kind === 'cleaning' && o.prop === 'toolbox') kind = 'boiler';
  const H = { construction: { x: 190, y: 288 }, warehouse: { x: 196, y: 286 }, cleaning: { x: 170, y: 288 }, boiler: { x: 166, y: 288 }, loading: { x: 146, y: 290 }, ward: { x: 160, y: 288 } }[kind];
  if (kind === 'loading' && isSit(c)) Object.assign(H, { x: 272, y: 296 });
  const S = 1.9;
  const K = { construction, warehouse, cleaning, boiler: boilerRoom, loading, ward }[kind](c, H);
  let s = K.back;
  const f = kind === 'loading' && isSit(c) ? 0 : 1;
  s += entourage(c, H.x - 50, H.y, S * 0.97, -1, 1);
  if (isSit(c) && grounded(o.prop)) s += prop(o.prop, H.x + 64, H.y, S);
  s += atWork(c, H.x, H.y, kind === 'loading' && isSit(c) ? 1.75 : S, f, { look: K.look, arm: K.arm });
  if (c.dark && K.outdoor) pool(c, H.x, H.y - 70, 60, 90, P.glow, 0.16) + c.lit(kind === 'construction' ? line(60, 140, 60, 238, { sw: 2 }) + rect(48, 128, 24, 14, P.steel, { rx: 2 }) + rect(51, 131, 18, 8, P.glow, { sw: 0.8 }) : '');
  return s + (K.outdoor ? precip(c) : '');
}

// ---- waitingroom ------------------------------------------------------------
// linked chairs seen from the front: backs, seats, a shared beam. xs are seat centres, y the floor.
function chairRow(xs, y, s, col, bench) {
  if (!xs.length) return '';
  const x0 = xs[0] - 16 * s, x1 = xs[xs.length - 1] + 16 * s;
  if (bench) return rect(x0 - 4, y - 70 * s, x1 - x0 + 8, 34 * s, P.woodDark, { rx: 2 }) + line(x0, y - 52 * s, x1, y - 52 * s, { sw: 1, op: 0.5 })
    + rect(x0 - 6, y - 36 * s, x1 - x0 + 12, 6 * s, P.wood, { rx: 2 }) + rect(x0 - 2, y - 30 * s, 6 * s, 30 * s, P.woodDark) + rect(x1 + 2 - 6 * s, y - 30 * s, 6 * s, 30 * s, P.woodDark);
  let s2 = rect(x0, y - 18 * s, x1 - x0, 3 * s, P.steel, { sw: 1 }) + line(x0 + 4, y - 16 * s, x0 + 2, y, { sw: 2 }) + line(x1 - 4, y - 16 * s, x1 - 2, y, { sw: 2 });
  for (const x of xs) s2 += line(x, y - 33 * s, x, y - 17 * s, { sw: 1.6 }) + rect(x - 13 * s, y - 68 * s, 26 * s, 30 * s, col, { rx: 5 * s }) + rect(x - 14 * s, y - 37 * s, 28 * s, 5 * s, col, { rx: 2 * s });
  for (let i = 0; i < xs.length - 1; i++) { const m = (xs[i] + xs[i + 1]) / 2; s2 += rect(m - 2 * s, y - 46 * s, 4 * s, 12 * s, P.dark, { rx: 1 }); }
  return s2;
}
// the seat lips drawn again over the sitters' laps, so a front-facing sitter reads as seated
const seatLips = (xs, y, s, col, bench) => (bench ? rect(xs[0] - 22 * s, y - 36 * s, xs[xs.length - 1] - xs[0] + 44 * s, 6 * s, P.wood, { rx: 2 }) : xs.map(x => rect(x - 15 * s, y - 36 * s, 30 * s, 6 * s, col, { rx: 2 * s })).join(''));
function tvSet(c, x, y, w, h) {
  const { r } = c;
  let scr = rect(x + 3, y + 3, w - 6, h - 6, r.pick(['#3f6c9c', '#2d3c58', '#5c8a5a']), { sw: 0 });
  scr += c.clip(rect(x + 3, y + 3, w - 6, h - 6, '#fff', { sw: 0 }), scaled(x + w * 0.45, y + h * 0.48, h / 34, () => rect(-11, 9, 22, 20, P.navy, { rx: 5 }) + head(c.extra(), 0, 0, 'front')));
  const cap = r.pick(['WEATHER', 'TRAFFIC', 'BREAKING', 'LOCAL NEWS', 'GAME SHOW']);
  scr += rect(x + 3, y + h - 14, w - 6, 9, P.red, { sw: 0 }) + text(x + 6, y + h - 7.5, cap, { size: 5.5, fill: P.white, anchor: 'start' });
  return line(x + w / 2, y - 10, x + w / 2, y, { sw: 2.4 }) + rect(x, y, w, h, '#1e1c1a', { rx: 2 }) + scr;
}

function waitingroom(c) {
  const { r, o, hero } = c;
  c.noTint = true;
  const kind = kindOf(c, ['clinic', 'agency', 'er']);
  const court = kind === 'agency' && r.chance(0.3);
  const wall = { clinic: '#e8e4d4', agency: '#ddd8c2', er: '#dfe6e2' }[kind], seatC = { clinic: P.teal, agency: P.orange, er: P.blue }[kind];
  let s = rect(0, 0, 400, 236, court ? P.cream : wall, { sw: 0 }) + rect(0, 0, 400, 24, P.white, { sw: 0 }) + shade(0, 0, 400, 24, 'tile', 0.4) + line(0, 24, 400, 24, { sw: 1 }) + tube(50, 8, 100) + tube(250, 8, 100);
  if (court) s += rect(0, 150, 400, 86, P.wood, { sw: 0 }) + shade(0, 150, 400, 86, 'planks', 0.4) + line(0, 150, 400, 150, { sw: 1.6 });
  else s += rect(0, 196, 400, 40, mix(wall, P.slate, 0.25), { sw: 0 }) + line(0, 196, 400, 196, { sw: 1.2 });
  s += rect(0, 236, 400, 64, court ? '#b9ad94' : '#cfc8b4', { sw: 0 }) + shade(0, 236, 400, 64, court ? 'checker' : 'tile', 0.4) + line(0, 236, 400, 236);
  // the window where your name gets called
  const clerk = { ...c.extra(), top: kind === 'er' ? P.sea : r.pick([P.navy, P.plum, P.white, P.slate]) };
  if (court) {
    s += rect(20, 50, 70, 186, P.woodDark, { sw: 1.6 }) + rect(28, 58, 54, 70, P.wood, { sw: 1 }) + rect(28, 136, 54, 92, P.wood, { sw: 1 }) + rect(42, 70, 26, 34, P.cream, { sw: 0.9 }) + circle(78, 160, 3, P.mustard, { sw: 1 });
    s += board(14, 32, 84, 14, `PART ${r.int(2, 52)} · ROOM ${r.int(201, 580)}`, P.navy, P.white, { size: 6 }) + board(104, 70, 60, 34, 'CALENDAR', P.white, INK, { size: 6 }) + scribble(r, 108, 92, 50, 2, 4);
  } else {
    s += person(clerk, { x: 80, y: 230, s: 1.45, face: 0, arm: 'fwd', arm2: 'fwd' });
    s += rect(14, 76, 132, 96, 'none', { sw: 0 }) + rect(10, 72, 140, 8, P.gray, { sw: 1.3 }) + rect(14, 80, 64, 92, P.sky, { sw: 1.2, op: 0.35 }) + rect(80, 80, 64, 92, P.sky, { sw: 1.2, op: 0.35 }) + rect(14, 80, 130, 92, 'none', { sw: 1.4 });
    s += rect(14, 172, 132, 64, mix(wall, P.wood, 0.5), { sw: 1.4 }) + rect(8, 166, 144, 8, P.wood, { rx: 1.5 });
    s += rect(30, 120, 16, 10, P.white, { sw: 0.8 }) + rect(104, 112, 30, 22, P.dark, { rx: 1.5 }) + rect(107, 115, 24, 15, '#bfe3ea', { sw: 0 });
    s += board(40, 52, 80, 16, { clinic: 'CHECK IN', agency: `WINDOW ${r.int(1, 9)}`, er: 'TRIAGE' }[kind], kind === 'er' ? P.red : P.navy, P.white);
    // the sign-in clipboard on its chain
    s += path('M128 174q4 14 -2 22', 'none', { sw: 0.8, dash: '1.5 1' }) + rect(116, 196, 20, 26, P.wood, { rx: 1.5 }) + rect(118, 200, 16, 20, P.white, { sw: 0.7 }) + scribble(r, 120, 204, 12, 4, 4) + rect(122, 194, 8, 4, P.steel, { sw: 0.8 });
  }
  // the board that calls numbers, the clock, the television
  if (kind === 'agency') {
    s += rect(170, 34, 108, 40, '#1e1c1a', { rx: 2 }) + text(224, 45, 'NOW SERVING', { size: 6.5, fill: P.cream });
    s += text(202, 67, `${r.pick(['A', 'B', 'C', 'R'])}${r.int(10, 199)}`, { size: 16, fill: P.red, font: 'monospace', weight: 700 }) + text(258, 53, 'WINDOW', { size: 4.2, fill: P.cream }) + text(258, 68, r.int(1, 12), { size: 13, fill: P.red, font: 'monospace', weight: 700 });
    s += board(170, 80, 50, 12, 'TAKE A NUMBER', P.yellow, INK, { size: 4.6 }) + board(226, 80, 52, 12, 'NO FOOD OR DRINK', P.white, P.red, { size: 4.4 });
  } else if (kind === 'clinic') {
    s += rect(176, 40, 70, 26, '#1e1c1a', { rx: 2 }) + text(198, 50, 'NOW', { size: 5, fill: P.cream }) + text(198, 59, 'SERVING', { size: 5, fill: P.cream }) + text(228, 60, r.int(10, 99), { size: 14, fill: P.red, font: 'monospace', weight: 700 });
    s += rect(176, 76, 40, 52, P.white, { sw: 1 }) + text(196, 88, 'FLU SHOTS', { size: 5.2, fill: P.blue }) + text(196, 96, 'AVAILABLE', { size: 4.4 }) + rect(186, 102, 20, 20, P.sky, { sw: 0.7 }) + line(190, 118, 202, 106, { sw: 2, stroke: P.red });
    s += rect(222, 82, 40, 44, P.yellow, { sw: 1 }) + text(242, 96, 'PLEASE', { size: 5 }) + text(242, 104, 'TURN OFF', { size: 4.6 }) + text(242, 112, 'CELL PHONES', { size: 4.2 });
  } else {
    s += board(170, 34, 104, 22, 'EMERGENCY', P.red, P.white) + rect(176, 64, 92, 30, P.white, { sw: 1 }) + text(222, 74, 'PATIENTS ARE SEEN BY', { size: 4.4 }) + text(222, 82, 'SEVERITY, NOT ARRIVAL', { size: 4.4 }) + line(186, 88, 258, 88, { sw: 0.7, op: 0.4 });
    // sliding doors onto the ambulance bay
    s += daylight(c, 336, 60, 64, 176) + rect(336, 60, 64, 176, 'none', { sw: 2.4 }) + line(368, 60, 368, 236, { sw: 1.6 }) + board(340, 70, 24, 8, 'EXIT', P.red, P.white, { size: 5 });
  }
  s += wallClock(c, kind === 'er' ? 306 : 158, kind === 'er' ? 110 : 110, 13);
  if (kind !== 'er') s += tvSet(c, 300, 40, 84, 54);
  // pamphlets, water cooler or a wheelchair by the wall
  if (kind === 'er') s += circle(300, 226, 10, 'none', { sw: 2 }) + rect(290, 196, 22, 4, P.blue, { sw: 1 }) + line(310, 176, 312, 200, { sw: 2 }) + rect(306, 176, 10, 3, P.dark, { sw: 1 }) + circle(286, 232, 3, P.dark);
  else s += rect(372, 150, 22, 60, P.white, { rx: 2 }) + rect(374, 128, 18, 24, P.sky, { rx: 4, op: 0.7 }) + rect(372, 210, 22, 26, P.white, { sw: 1.2 }) + rect(378, 160, 10, 6, P.blue, { sw: 0.8 });
  // the back row against the wall
  const sitters = [];
  const crowd = o.crowd ?? r.int(1, 3);
  const backX = court ? [190, 226, 262, 298] : kind === 'er' ? [178, 212, 246] : [178, 212, 246, 280, 314, 348].slice(0, 6);
  const backN = [1, 2, 4, 6][crowd];
  s += chairRow(backX, 238, 1.4, seatC, court);
  const takenB = new Set();
  for (let n = 0, g = 0; n < Math.min(backN, backX.length) && g < 40; g++) { const i = r.int(0, backX.length - 1); if (takenB.has(i)) continue; takenB.add(i); n++; s += person(c.extra(r.chance(0.2) ? 'elder' : undefined), { x: backX[i], y: 238, s: 1.4, pose: 'sit', face: 0, arm: r.pick(['lap', 'fwd', 'lap']), arm2: r.pick(['lap', 'fwd']), carry: r.pick([null, 'phone', 'form', null, 'coffee']) }); }
  s += seatLips(backX.filter((x, i) => takenB.has(i)), 238, 1.4, seatC, court);
  // the front row with the hero in it
  const heroSit = o.staff ? false : (o.pose ? !upright(o.pose) : true);
  const frontX = heroSit ? [104, 164, 224, 284, 344] : [250, 310, 370];
  const hi = heroSit ? r.pick([1, 2]) : -1;
  s += chairRow(frontX, 294, 1.85, seatC, court);
  const people = c.comp.filter(k => k.look && k.kind !== 'baby'), pets = c.comp.filter(k => !k.look);
  const taken = new Set(hi >= 0 ? [hi] : []);
  let side = 1;
  for (const k of people) { let i = hi >= 0 ? hi + side : 0; while (taken.has(i) || i < 0 || i >= frontX.length) { i = (i + 1) % frontX.length; } taken.add(i); side = -side; s += person(k.look, { x: frontX[i], y: 294, s: 1.85, pose: 'sit', face: 0, arm: 'lap', arm2: 'lap' }); }
  const frontN = [0, 1, 2, 3][crowd];
  for (let n = 0, g = 0; n < frontN && g < 40; g++) { const i = r.int(0, frontX.length - 1); if (taken.has(i)) continue; taken.add(i); n++; s += person(c.extra(), { x: frontX[i], y: 294, s: 1.85, pose: 'sit', face: 0, arm: r.pick(['lap', 'fwd']), arm2: r.pick(['lap', 'fwd', 'mouth']), carry: r.pick([null, 'phone', 'form', 'tote']) }); }
  const gp = grounded(o.prop);
  if (hi >= 0) {
    const hx = frontX[hi];
    if (gp) s += prop(o.prop, hx + 40, 298, 1.85);
    s += atWork(c, hx, 294, 1.85, 0, { carry: gp ? null : o.prop, arm: o.prop && !gp ? 'fwd' : 'lap', arm2: 'lap' });
  } else {
    const hx = 170, look = o.staff && kind === 'er' && !o.wear ? { ...hero, top: P.sea, bot: P.sea, skirt: false } : hero;
    s += atWork(c, hx, 294, 1.9, o.staff ? 1 : -1, { look, carry: o.staff && !o.prop ? 'form' : undefined, arm: o.prop || o.staff ? 'fwd' : 'down' });
  }
  s += seatLips(frontX.filter((x, i) => taken.has(i)), 294, 1.85, seatC, court);
  pets.forEach((k, i) => { s += animal(k.kind, (hi >= 0 ? frontX[hi] : 170) + 36 + i * 30, 298, 1.6, k.color, true); });
  if (kind === 'er' && crowd >= 2) s += person({ ...c.extra(), top: P.white, bot: P.dark, skirt: false }, { x: 390, y: 290, s: 1.9, face: -1, arm: 'hip' });
  // tickets and wrappers on the floor
  s += rect(r.int(40, 120), 290, 8, 4, P.white, { sw: 0.7, tf: `rotate(${r.int(-30, 30)} 80 292)` });
  return s;
}

// ---- phone ------------------------------------------------------------------
// The screen fills the box (X,Y,W,H). Invented, generic UI: short words, no real apps.
const T = (x, y, s, size, fill = INK, anchor = 'start', weight) => text(x, y, s, { size, fill, anchor, weight, font: 'Helvetica,Arial,sans-serif' });
const WXTEMP = { clear: [64, 'Sunny'], rain: [48, 'Rain'], snow: [29, 'Snow'], heat: [94, 'Hot'], gray: [52, 'Cloudy'] };
function wxIcon(wx, x, y, k = 1, dark) {
  const cloud = (cx, cy, col) => circle(cx - 5 * k, cy, 5 * k, col, { sw: 1 }) + circle(cx + 3 * k, cy - 3 * k, 7 * k, col, { sw: 1 }) + rect(cx - 10 * k, cy, 20 * k, 5 * k, col, { rx: 2.5 * k, sw: 1 });
  if (wx === 'clear' && dark) return circle(x, y, 9 * k, '#f3efd9', { sw: 1 }) + circle(x + 4 * k, y - 3 * k, 8 * k, '#2d3c58', { sw: 0 });
  if (wx === 'clear') return circle(x, y, 8 * k, P.yellow, { sw: 1 }) + Array.from({ length: 8 }, (_, i) => { const a = i * Math.PI / 4; return line(x + Math.cos(a) * 11 * k, y + Math.sin(a) * 11 * k, x + Math.cos(a) * 14 * k, y + Math.sin(a) * 14 * k, { sw: 1.2, stroke: P.orange }); }).join('');
  if (wx === 'heat') return circle(x, y, 10 * k, P.orange, { sw: 1 }) + circle(x, y, 6 * k, P.yellow, { sw: 0 });
  let s = cloud(x, y, wx === 'gray' ? P.gray : P.white);
  if (wx === 'rain') for (let i = 0; i < 3; i++) s += line(x - 6 * k + i * 6 * k, y + 8 * k, x - 8 * k + i * 6 * k, y + 13 * k, { sw: 1.2, stroke: P.blue });
  if (wx === 'snow') for (let i = 0; i < 3; i++) s += circle(x - 6 * k + i * 6 * k, y + 10 * k, 1.3 * k, P.white, { sw: 0.6 });
  return s;
}
function statusBar(c, X, Y, W, ink = INK) {
  let s = T(X + 6, Y + 8, clockStr(c), 6, ink, 'start', 700);
  for (let i = 0; i < 4; i++) s += rect(X + W - 34 + i * 3, Y + 7 - i * 1.4, 2, 1.4 + i * 1.4, ink, { sw: 0 });
  const lowBatt = c.o.screen === 'battery';
  return s + rect(X + W - 19, Y + 2.5, 12, 5.5, 'none', { sw: 0.8, stroke: ink, rx: 1 }) + rect(X + W - 18, Y + 3.5, lowBatt ? 1.2 : 8, 3.5, lowBatt ? P.red : ink, { sw: 0 }) + rect(X + W - 7, Y + 4, 1.2, 2.5, ink, { sw: 0 });
}
function mapTiles(c, X, Y, W, H, route = true) {
  const { r } = c;
  let s = rect(X, Y, W, H, '#efe8d8', { sw: 0 }) + rect(X, Y, 18, H, '#a9cbd6', { sw: 0 }) + rect(X + W * 0.55, Y + H * 0.1, W * 0.3, H * 0.25, '#b8d4a0', { sw: 0 });
  for (let i = 0; i < 6; i++) s += rect(X + 10, Y + 14 + i * H / 6, W, 4.5, P.white, { sw: 0 });
  for (let i = 0; i < 5; i++) s += rect(X + 28 + i * W / 5, Y, 4.5, H, P.white, { sw: 0 });
  s += line(X + 24, Y + H, X + W, Y + 10, { sw: 6, stroke: '#f3d98a' }) + T(X + 40, Y + 14 + 2 * H / 6 + 3.6, r.pick(['ATLANTIC AV', 'FULTON ST', 'BROADWAY', '5 AV', 'JAMAICA AV']), 4.4, P.slate);
  if (route) {
    const pts = [[X + 40, Y + H - 16], [X + 40, Y + 14 + 3 * H / 6 + 2], [X + 30 + 3 * W / 5, Y + 14 + 3 * H / 6 + 2], [X + 30 + 3 * W / 5, Y + 26]];
    s += path('M' + pts.map(p => p.join(' ')).join('L'), 'none', { sw: 4, stroke: P.blue }) + circle(pts[0][0], pts[0][1], 4.5, P.blue, { sw: 1.4, stroke: P.white });
    s += path(`M${pts[3][0]} ${pts[3][1]}c-7 -8 -7 -15 0 -15s7 7 0 15Z`, P.red, { sw: 1 }) + circle(pts[3][0], pts[3][1] - 10, 2.2, P.white, { sw: 0 });
  }
  return s;
}
const button = (x, y, w, h, label, fill, ink = P.white, size = 7) => rect(x, y, w, h, fill, { rx: h / 2, sw: 0 }) + T(x + w / 2, y + h / 2 + size * 0.36, label, size, ink, 'middle', 700);

const SCREENS = {
  chat(c, X, Y, W, H) {
    const { r } = c;
    const threads = [
      ['Mom', [['r', 'did u lock the door'], ['l', 'yes'], ['r', 'the bottom lock?'], ['l', 'YES'], ['r', 'ok love u']]],
      ['Dani', [['l', 'where are you'], ['r', 'on the train'], ['l', 'which one'], ['r', 'Q. stuck at Dekalb'], ['l', 'ok text me']]],
      ['Shift Swap', [['l', 'can u cover sat?'], ['r', 'what time'], ['l', '7 to 3'], ['r', 'ok yes'], ['l', 'ur the best']]],
      ['Tia Rosa', [['l', 'bring milk'], ['l', 'and eggs'], ['r', 'ok'], ['l', 'the brown ones'], ['r', 'ok']]],
      ['4B Tenants (12)', [['l', 'heat is out again'], ['l', 'anyone call 311?'], ['r', 'calling now'], ['l', 'thank you!!']]],
      ['Doorman', [['r', 'is 6C locked?'], ['l', 'yes ma’am'], ['l', 'checked it'], ['r', 'thank you!']]],
    ];
    const [name, msgs] = r.pick(threads);
    let s = rect(X, Y, W, H, P.white, { sw: 0 }) + rect(X, Y + 12, W, 24, '#eef0ec', { sw: 0 }) + line(X, Y + 36, X + W, Y + 36, { sw: 0.6, op: 0.4 });
    s += path(`M${X + 10} ${Y + 19}l-4 5l4 5`, 'none', { sw: 1.2, stroke: P.blue }) + circle(X + 24, Y + 24, 7, r.pick([P.rose, P.sage, P.mustard, P.sky]), { sw: 0.8 }) + T(X + 35, Y + 27, name, 7, INK, 'start', 700);
    let y = Y + 46;
    for (const [side, m] of msgs) {
      const w = Math.min(W - 24, m.length * 3.9 + 12), x = side === 'r' ? X + W - 6 - w : X + 6;
      s += rect(x, y, w, 14, side === 'r' ? P.blue : '#e4e4de', { rx: 7, sw: 0 }) + T(x + 6, y + 9.6, m, 7, side === 'r' ? P.white : INK);
      y += 19;
    }
    s += rect(X + 6, y, 26, 13, '#e4e4de', { rx: 6.5, sw: 0 }) + [0, 1, 2].map(i => circle(X + 13 + i * 6, y + 6.5, 1.6, P.gray, { sw: 0 })).join('');
    s += rect(X + 6, Y + H - 22, W - 30, 15, P.white, { rx: 7.5, sw: 0.8, stroke: P.gray }) + T(X + 13, Y + H - 12, 'Message', 6, P.gray) + circle(X + W - 13, Y + H - 14.5, 7.5, P.blue, { sw: 0 }) + path(`M${X + W - 13} ${Y + H - 10}v-9m-3.5 3.5l3.5 -3.5l3.5 3.5`, 'none', { sw: 1.3, stroke: P.white });
    return s;
  },
  feed(c, X, Y, W, H) {
    const { r } = c;
    let s = rect(X, Y, W, H, P.white, { sw: 0 }) + T(X + 8, Y + 26, 'Home', 10, INK, 'start', 700) + circle(X + W - 14, Y + 22, 4, 'none', { sw: 1.1 }) + line(X, Y + 32, X + W, Y + 32, { sw: 0.6, op: 0.4 });
    let y = Y + 38;
    for (let k = 0; k < 2; k++) {
      s += circle(X + 12, y + 7, 6, r.pick([P.rose, P.sage, P.mustard, P.sky, P.plum]), { sw: 0.8 }) + T(X + 22, y + 9.5, r.pick(['jaybee_bk', 'mamacita.eats', 'queens.walks', 'tony_nails', 'rooftopdan']), 6.5, INK, 'start', 700);
      y += 16;
      const ih = 84, pic = r.int(0, 2);
      let img = rect(X, y, W, ih, mix(c.T.sky[0], P.white, 0.3), { sw: 0 });
      if (pic === 0) for (let i = 0; i < 6; i++) { const bh = r.int(24, 64); img += rect(X + i * 20, y + ih - bh, 19, bh, r.pick([P.brick, P.sand, P.slate, P.rust]), { sw: 0.6 }); }
      else if (pic === 1) img = rect(X, y, W, ih, P.wood, { sw: 0 }) + ellipse(X + W / 2, y + ih / 2, 34, 28, P.white, { sw: 1 }) + ellipse(X + W / 2 - 6, y + ih / 2 - 2, 18, 14, P.mustard, { sw: 0.8 }) + circle(X + W / 2 + 14, y + ih / 2 + 6, 7, P.red, { sw: 0.8 }) + circle(X + W / 2 + 6, y + ih / 2 - 12, 4, P.green, { sw: 0.8 });
      else img = rect(X, y, W, ih, P.sage, { sw: 0 }) + rect(X, y + ih - 20, W, 20, P.green, { sw: 0 }) + animal('dog', X + W / 2, y + ih - 8, 1.9, r.pick([P.wood, P.sand, P.dark]));
      s += c.clip(rect(X, y, W, ih, '#fff', { sw: 0 }), img);
      y += ih + 5;
      s += path(`M${X + 10} ${y + 9}c-4 -3 -6 -6 -3 -8c2 -1 3 0 3 1c0 -1 1 -2 3 -1c3 2 1 5 -3 8Z`, k ? 'none' : P.red, { sw: 1 }) + circle(X + 24, y + 5, 3.4, 'none', { sw: 1 }) + T(X + 34, y + 8, `${r.int(2, 980)} likes`, 6, INK, 'start', 700);
      y += 14;
      s += line(X + 8, y, X + W - r.int(20, 50), y, { sw: 1.2, op: 0.4 }) + line(X + 8, y + 6, X + W - r.int(30, 60), y + 6, { sw: 1.2, op: 0.4 });
      y += 14;
    }
    return s;
  },
  battery(c, X, Y, W, H) {
    const pct = c.r.int(1, 4), cx = X + W / 2, cy = Y + H * 0.42;
    return rect(X, Y, W, H, '#111', { sw: 0 }) + rect(cx - 30, cy - 14, 58, 28, 'none', { sw: 2, stroke: P.white, rx: 5 }) + rect(cx + 29, cy - 5, 4, 10, P.white, { sw: 0, rx: 1 }) + rect(cx - 27, cy - 11, 3 + pct, 22, P.red, { sw: 0, rx: 2 })
      + T(cx, cy + 46, `${pct}%`, 26, P.white, 'middle', 700) + T(cx, cy + 64, 'Battery Low', 8, P.white, 'middle') + T(cx, cy + 76, 'Connect to power', 6, P.gray, 'middle')
      + button(X + 14, Y + H - 40, W - 28, 16, 'Low Power Mode', '#333', P.yellow, 6.5);
  },
  bank(c, X, Y, W, H) {
    const { r } = c;
    const bal = `$${r.int(3, 340)}.${String(r.int(0, 99)).padStart(2, '0')}`;
    let s = rect(X, Y, W, H, '#f4f6f2', { sw: 0 }) + rect(X, Y, W, 72, P.green, { sw: 0 }) + T(X + 8, Y + 24, `Checking ••${r.int(1000, 9999)}`, 6.5, P.white) + T(X + 8, Y + 34, 'Available balance', 5, P.cream) + T(X + 8, Y + 58, bal, 20, P.white, 'start', 700);
    s += button(X + 8, Y + 80, 46, 14, 'Transfer', P.white, P.green, 6) + button(X + 60, Y + 80, 44, 14, 'Pay bills', P.white, P.green, 6) + T(X + 8, Y + 110, 'Recent', 7, INK, 'start', 700);
    const rows = [['RENT ONLINE', -r.int(1100, 2400)], ['MTA FARE', -2.9], ['CORNER DELI', -r.int(4, 14) - 0.5], ['PAYROLL', r.int(380, 1200) + 0.4], ['LAUNDROMAT', -4.75], ['OVERDRAFT FEE', -35], ['PHARMACY', -r.int(5, 40)], ['ZELLE FROM D.', r.int(20, 80)]];
    const pick = [0, 1, 2, 3, 4, 5, 6, 7].sort(() => r() - 0.5).slice(0, 5);
    pick.forEach((k, i) => { const [n, a] = rows[k], y = Y + 124 + i * 20; s += rect(X + 4, y - 8, W - 8, 17, P.white, { rx: 3, sw: 0 }) + T(X + 9, y + 3, n, 5.6) + T(X + W - 8, y + 3, `${a < 0 ? '-' : '+'}${Math.abs(a).toFixed(2)}`, 6, a < 0 ? P.red : P.green, 'end', 700); });
    return s;
  },
  alarm(c, X, Y, W, H) {
    const { r } = c;
    return rect(X, Y, W, H, '#1b2238', { sw: 0 }) + T(X + W / 2, Y + 36, r.pick(['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']) + ' · Alarm', 6.5, P.gray, 'middle')
      + T(X + W / 2, Y + 82, clockStr(c), 34, P.white, 'middle', 300) + T(X + W / 2, Y + 104, r.pick(['GET UP FOR REAL', 'Alarm 4', 'WORK', 'meds!!', 'school run', 'up up up']), 8, P.yellow, 'middle', 700)
      + rect(X + W / 2 - 22, Y + 120, 44, 44, P.orange, { rx: 22, sw: 0 }) + T(X + W / 2, Y + 145, 'SNOOZE', 7, P.white, 'middle', 700)
      + rect(X + 10, Y + H - 40, W - 20, 20, '#2e3a5c', { rx: 10, sw: 0 }) + circle(X + 20, Y + H - 30, 8, P.white, { sw: 0 }) + T(X + W / 2 + 6, Y + H - 27.5, 'slide to stop', 6.5, P.gray, 'middle');
  },
  map(c, X, Y, W, H) {
    const { r } = c, min = r.int(4, 38);
    return mapTiles(c, X, Y, W, H) + rect(X + 6, Y + 16, W - 12, 18, P.white, { rx: 4, sw: 0.6 }) + T(X + 12, Y + 28, r.pick(['Home', 'Work', 'Clinic', 'Mom’s', 'Pickup']), 7, INK, 'start', 700)
      + rect(X, Y + H - 52, W, 52, P.white, { sw: 0.6 }) + T(X + 8, Y + H - 34, `${min} min`, 13, P.green, 'start', 700) + T(X + 8, Y + H - 22, `${(min / 18).toFixed(1)} mi · walking`, 5.6, P.slate) + button(X + W - 46, Y + H - 44, 40, 16, 'Start', P.blue);
  },
  call(c, X, Y, W, H) {
    const { r } = c;
    const who = r.pick(['311', 'Landlord', 'Pharmacy', 'Unemployment', 'Insurance', 'Super']);
    let s = rect(X, Y, W, H, '#2d3c58', { sw: 0 }) + circle(X + W / 2, Y + 48, 18, P.gray, { sw: 0 }) + T(X + W / 2, Y + 53, who.slice(0, 2).toUpperCase(), 12, P.white, 'middle', 700);
    s += T(X + W / 2, Y + 82, who, 10, P.white, 'middle', 700) + T(X + W / 2, Y + 94, 'On hold', 7, P.yellow, 'middle') + T(X + W / 2, Y + 118, `${r.int(12, 88)}:${String(r.int(0, 59)).padStart(2, '0')}`, 18, P.white, 'middle', 300);
    ['mute', 'keypad', 'speaker', 'add', 'video', 'contacts'].forEach((l, i) => { const x = X + 22 + (i % 3) * 34, y = Y + 146 + (i >> 1 >> 0) * 0 + Math.floor(i / 3) * 38; s += circle(x, y, 12, l === 'speaker' ? P.white : '#46557a', { sw: 0 }) + T(x, y + 20, l, 5, P.white, 'middle'); });
    s += path(`M${X + 56} ${Y + 146}m-6 -4q6 -4 12 0l0 3l-3 1q-3 -2 -6 0l-3 -1Z`, P.dark, { sw: 0.8 });
    return s + circle(X + W / 2, Y + H - 30, 14, P.red, { sw: 0 }) + path(`M${X + W / 2 - 8} ${Y + H - 29}q8 -6 16 0l0 3l-4 1q-4 -3 -8 0l-4 -1Z`, P.white, { sw: 0 });
  },
  password(c, X, Y, W, H) {
    const { r } = c;
    let s = rect(X, Y, W, H, P.white, { sw: 0 }) + circle(X + W / 2, Y + 42, 12, P.sky, { sw: 0 }) + rect(X + W / 2 - 6, Y + 40, 12, 9, P.navy, { rx: 1.5, sw: 0 }) + path(`M${X + W / 2 - 4} ${Y + 40}v-3a4 4 0 0 1 8 0v3`, 'none', { sw: 1.4, stroke: P.navy });
    s += T(X + W / 2, Y + 72, 'Sign in', 11, INK, 'middle', 700) + T(X + 10, Y + 92, 'Username', 5.5, P.slate) + rect(X + 8, Y + 95, W - 16, 17, P.white, { rx: 3, sw: 0.8, stroke: P.gray }) + T(X + 13, Y + 106.5, r.pick(['m.rivera84', 'dolores.j', 'kchen_ny', 'tdavis']), 6.5);
    s += T(X + 10, Y + 124, 'Password', 5.5, P.slate) + rect(X + 8, Y + 127, W - 16, 17, P.white, { rx: 3, sw: 1.3, stroke: P.red }) + T(X + 13, Y + 139.5, '• • • • • • • •', 7) + circle(X + W - 18, Y + 135.5, 5, P.red, { sw: 0 }) + T(X + W - 18, Y + 138, '!', 7, P.white, 'middle', 700);
    s += T(X + 10, Y + 155, 'Incorrect password.', 6, P.red, 'start', 700) + T(X + 10, Y + 163, `${r.int(1, 2)} attempts left`, 5.5, P.red);
    return s + button(X + 8, Y + 176, W - 16, 18, 'SIGN IN', P.blue) + T(X + W / 2, Y + 212, 'Forgot password?', 6, P.blue, 'middle');
  },
  // a campus ID in a phone wallet; o.loading shows it still loading
  idcard(c, X, Y, W, H) {
    const loading = !!c.o.loading;
    let s = rect(X, Y, W, H, '#f4f2ec', { sw: 0 }) + T(X + W / 2, Y + 22, 'Campus ID', 8, INK, 'middle', 700);
    if (loading) {
      s += circle(X + W / 2, Y + H / 2 - 8, 16, 'none', { sw: 3, stroke: '#d8d4ca' })
        + path(`M${X + W / 2} ${Y + H / 2 - 24}A16 16 0 0 1 ${X + W / 2 + 16} ${Y + H / 2 - 8}`, 'none', { sw: 3, stroke: P.blue })
        + T(X + W / 2, Y + H / 2 + 24, 'Loading your ID…', 7, P.slate, 'middle') + T(X + W / 2, Y + H / 2 + 36, 'Please wait', 5.5, P.gray, 'middle');
      return s;
    }
    const cx = X + 10, cy = Y + 34, cw = W - 20, ch = H * 0.62;
    s += rect(cx, cy, cw, ch, P.white, { rx: 6, sw: 0.8, stroke: P.gray }) + rect(cx, cy, cw, 18, '#7a1f2b', { rx: 6, sw: 0 }) + rect(cx, cy + 10, cw, 8, '#7a1f2b', { sw: 0 })
      + T(cx + cw / 2, cy + 12, 'FACULTY', 7, P.white, 'middle', 700)
      + rect(cx + cw / 2 - 18, cy + 24, 36, 40, '#cfd8dc', { sw: 0.6 }) + c.clip(rect(cx + cw / 2 - 18, cy + 24, 36, 40, '#fff', { sw: 0 }), scaled(cx + cw / 2, cy + 50, 1.9, () => head(c.hero, 0, 0, 'front', 'neutral')))
      + rect(cx + 12, cy + 72, cw - 24, 4, '#d8d4ca', { rx: 2, sw: 0 }) + rect(cx + 20, cy + 81, cw - 40, 3, '#e4e0d6', { rx: 1.5, sw: 0 });
    for (let i = 0; i < 24; i++) s += rect(cx + 14 + i * ((cw - 28) / 24), cy + ch - 22, i % 3 ? 1 : 2, 14, INK, { sw: 0 });
    return s + button(X + 14, Y + H - 26, W - 28, 16, 'TAP TO SCAN', P.blue);
  },
  gig(c, X, Y, W, H) {
    const { r } = c, ride = r.chance(0.4), sec = r.int(4, 14);
    let s = mapTiles(c, X, Y, W, H * 0.5) + rect(X, Y + H * 0.42, W, H * 0.58, P.white, { rx: 8, sw: 0.6 });
    const y = Y + H * 0.42;
    s += T(X + 8, y + 16, ride ? 'RIDE REQUEST' : 'NEW ORDER', 6.5, P.slate, 'start', 700) + circle(X + W - 18, y + 16, 10, 'none', { sw: 2, stroke: '#ddd' }) + path(`M${X + W - 18} ${y + 6}A10 10 0 ${sec > 8 ? 1 : 0} 1 ${X + W - 18 + 10 * Math.sin(sec / 15 * 6.28)} ${y + 16 - 10 * Math.cos(sec / 15 * 6.28)}`, 'none', { sw: 2, stroke: P.green }) + T(X + W - 18, y + 19, sec, 7, INK, 'middle', 700);
    s += T(X + 8, y + 44, `$${r.int(4, 19)}.${r.pick(['00', '25', '50', '75', '10'])}`, 20, P.green, 'start', 700) + T(X + 8, y + 58, `${r.int(1, 4)}.${r.int(0, 9)} mi · ${r.int(8, 25)} min`, 6.5, P.slate);
    s += T(X + 8, y + 74, ride ? `Pickup: ${r.pick(['Nostrand Av', 'Main St', 'Gates Av'])}` : `Pickup: ${r.pick(['Corner Pizza', 'Lucky Wok', 'Taqueria'])}`, 6, INK) + T(X + 8, y + 84, ride ? `Rider ★ 4.${r.int(6, 9)}` : `${r.int(1, 3)} bags · cash tip`, 5.6, P.slate);
    return s + button(X + 8, y + 94, W - 16, 22, 'ACCEPT', P.green, P.white, 9) + T(X + W / 2, y + 128, 'Decline', 6, P.slate, 'middle');
  },
  weather(c, X, Y, W, H) {
    const { r } = c, [t0, cond] = WXTEMP[c.wx] || WXTEMP.clear, t = t0 + r.int(-4, 4);
    const bg = { clear: c.dark ? '#2d3c58' : '#4b8fc4', rain: '#6b7a86', snow: '#9fb0bf', heat: '#d98a3c', gray: '#7d8792' }[c.wx] || '#4b8fc4';
    let s = rect(X, Y, W, H, bg, { sw: 0 }) + T(X + W / 2, Y + 32, 'New York', 9, P.white, 'middle', 700) + T(X + W / 2 + 4, Y + 76, `${t}°`, 36, P.white, 'middle', 300) + T(X + W / 2, Y + 90, cond, 8, P.white, 'middle') + T(X + W / 2, Y + 101, `H:${t + r.int(2, 7)}°  L:${t - r.int(4, 10)}°`, 6.5, P.white, 'middle');
    s += wxIcon(c.wx, X + W / 2, Y + 124, 1.3, c.dark) + rect(X + 6, Y + 150, W - 12, 64, '#ffffff', { rx: 6, sw: 0, op: 0.2 }) + T(X + 12, Y + 161, 'HOURLY', 5, P.white, 'start', 700);
    const h0 = Math.floor(HOUR[c.t]);
    for (let i = 0; i < 4; i++) { const x = X + 22 + i * 24; s += T(x, Y + 174, i ? `${((h0 + i + 11) % 12) + 1}${(h0 + i) % 24 < 12 ? 'a' : 'p'}` : 'Now', 5.5, P.white, 'middle') + wxIcon(c.wx, x, Y + 188, 0.5, c.dark && (h0 + i) % 24 > 18 || (h0 + i) % 24 < 6) + T(x, Y + 208, `${t + r.int(-2, 2)}°`, 6.5, P.white, 'middle', 700); }
    return s;
  },
  photo(c, X, Y, W, H) {
    const vh = H - 70, vy = Y + 26;
    let v = sky(c, X, vy, W, vh, { skyline: false }) + cityline(c, X, vy + vh * 0.35, W, vh * 0.5) + rect(X, vy + vh * 0.85, W, vh * 0.15, mix(P.concrete, P.dark, c.dark ? 0.6 : 0.2), { sw: 0 });
    let s = rect(X, Y, W, H, '#111', { sw: 0 }) + c.clip(rect(X, vy, W, vh, '#fff', { sw: 0 }), v);
    for (const k of [1, 2]) s += line(X + W * k / 3, vy, X + W * k / 3, vy + vh, { sw: 0.6, stroke: P.white, op: 0.6 }) + line(X, vy + vh * k / 3, X + W, vy + vh * k / 3, { sw: 0.6, stroke: P.white, op: 0.6 });
    s += rect(X + W / 2 - 14, vy + vh / 2 - 14, 28, 28, 'none', { sw: 1.2, stroke: P.yellow }) + T(X + W / 2, Y + 18, '1x', 6, P.white, 'middle', 700);
    s += T(X + W / 2 - 18, Y + H - 36, 'VIDEO', 5, P.white, 'middle') + T(X + W / 2 + 14, Y + H - 36, 'PHOTO', 5, P.yellow, 'middle', 700);
    return s + circle(X + W / 2, Y + H - 16, 12, P.white, { sw: 1.4, stroke: '#888' }) + rect(X + 10, Y + H - 24, 16, 16, P.sky, { rx: 3, sw: 0.8, stroke: P.white });
  },
  video(c, X, Y, W, H) {
    const { r } = c, them = c.comp.find(k => k.look)?.look || c.extra(r.pick(['elder', 'adult', 'child', 'elder']));
    let v = rect(X, Y, W, H, r.pick([P.cream, P.sage, P.rose, P.sand]), { sw: 0 }) + rect(X + 10, Y + 30, 40, 50, mix(c.T.sky[0], P.white, 0.3), { sw: 1 }) + line(X + 30, Y + 30, X + 30, Y + 80, { sw: 0.8 });
    v += scaled(X + W / 2, Y + H * 0.52, 3.6, () => rect(-16, 10, 32, 40, them.top, { rx: 9 }) + head(them, 0, 0, 'front'));
    let s = c.clip(rect(X, Y, W, H, '#fff', { sw: 0 }), v);
    s += rect(X + W - 38, Y + 18, 32, 44, P.slate, { rx: 4, sw: 1, stroke: P.white }) + c.clip(rect(X + W - 38, Y + 18, 32, 44, '#fff', { sw: 0 }), scaled(X + W - 22, Y + 44, 1.5, () => rect(-11, 9, 22, 20, c.hero.top, { rx: 6 }) + head(c.hero, 0, 0, 'front')));
    s += rect(X + 6, Y + 18, 50, 18, '#000', { rx: 4, sw: 0, op: 0.35 }) + T(X + 10, Y + 26, r.pick(['Mami', 'Grandpa', 'Abu', 'Nana', 'Priya', 'Baba']), 6, P.white, 'start', 700) + T(X + 10, Y + 33, `${r.int(0, 48)}:${String(r.int(0, 59)).padStart(2, '0')}`, 5, P.white);
    [['#555', 0], ['#555', 1], [P.red, 2]].forEach(([col, i]) => { s += circle(X + W / 2 - 30 + i * 30, Y + H - 22, 10, col, { sw: 0 }); });
    return s + path(`M${X + W / 2 + 22} ${Y + H - 21}q8 -5 16 0l0 2l-3 1q-5 -2 -10 0l-3 -1Z`, P.white, { sw: 0 }) + rect(X + W / 2 - 34, Y + H - 26, 8, 8, P.white, { rx: 2, sw: 0 }) + rect(X + W / 2 - 4, Y + H - 27, 8, 10, P.white, { rx: 4, sw: 0 });
  },
};

// what's behind the phone: a few flat, quiet shapes
function phoneSetting(c) {
  const { r, o } = c;
  const home = /pajamas|robe/.test(o.wear || '');
  const where = home ? r.pick(['bed', 'room']) : c.dark ? r.pick(['bed', 'room', 'street', 'train']) : r.pick(['room', 'street', 'train', 'street']);
  let s = '';
  if (where === 'street') {
    s += sky(c, 0, 0, 400, 300, { skyline: false }) + cityline(c, 0, 90, 400, 130) + rect(0, 220, 400, 80, mix(P.concrete, c.T.sky[1], 0.3), { sw: 0 }) + line(0, 220, 400, 220);
    s += rect(330, 60, 8, 160, P.dark, { sw: 1 }) + rect(26, 150, 70, 70, P.dark, { sw: 0, op: 0.35 });
  } else if (where === 'train') {
    c.noTint = true;
    s += rect(0, 0, 400, 300, '#dcd8c9', { sw: 0 }) + rect(0, 60, 400, 70, '#2a2d36', { sw: 0 }) + rect(0, 180, 400, 120, r.pick([P.orange, P.blue, P.mustard]), { sw: 0 }) + line(0, 180, 400, 180) + capsule([[60, 0], [60, 300]], 6, P.steel) + capsule([[350, 0], [350, 300]], 6, P.steel);
    for (let x = 0; x < 400; x += 60) s += line(x, 186, x, 300, { sw: 1, op: 0.3 });
  } else if (where === 'bed') {
    s += rect(0, 0, 400, 300, c.dark ? '#3b3f5a' : '#d8cfc0', { sw: 0 }) + rect(-10, 30, 220, 110, P.white, { rx: 30 }) + rect(0, 170, 420, 140, r.pick([P.sky, P.rose, P.sage, P.cream]), { rx: 20 }) + path('M0 200Q120 180 220 210T420 196', 'none', { sw: 1, op: 0.4 });
  } else {
    s += rect(0, 0, 400, 300, r.pick(['#e7dcc4', '#d9e0d0', '#e4d6cf']), { sw: 0 }) + sky(c, 280, 30, 100, 130, { skyline: false }) + rect(280, 30, 100, 130, 'none', { sw: 2.4 }) + line(330, 30, 330, 160, { sw: 1.4 });
    s += rect(0, 230, 400, 70, P.wood, { sw: 0 }) + line(0, 230, 400, 230) + rect(20, 60, 50, 40, P.white, { sw: 1.2 }) + rect(26, 66, 38, 28, P.sage, { sw: 0 });
    if (c.dark) c.lit(poly([[24, 140], [64, 140], [56, 116], [32, 116]], P.glow, { sw: 1.2 })) + pool(c, 44, 160, 70, 60);
    s += line(44, 140, 44, 230, { sw: 2 });
  }
  return s;
}

function phone(c) {
  const { r, o, hero } = c;
  const scr = SCREENS[o.screen] ? o.screen : r.pick(Object.keys(SCREENS));
  let s = phoneSetting(c);
  const X = 144, Y = 42, W = 112, H = 232, rot = r.range(-5, 3).toFixed(1), tf = `rotate(${rot} 200 160)`;
  const skin = hero.skin, sleeve = hero.coat ? hero.top : hero.top;
  // wrist and palm under the phone, fingertips over the right edge, the thumb up the left
  let back = capsule([[214, 300], [226, 360]], 54, sleeve) + capsule([[206, 268], [214, 310]], 46, skin) + ellipse(204, 274, 58, 26, skin);
  let ph = rect(X - 8, Y - 12, W + 16, H + 26, '#1e1c1a', { rx: 16, sw: 1.8 }) + rect(X + W / 2 - 14, Y - 6, 28, 5, '#000', { rx: 2.5, sw: 0 }) + rect(X + W + 7, Y + 50, 3, 18, '#1e1c1a', { rx: 1, sw: 1 });
  let front = '';
  for (let i = 0; i < 4; i++) front += capsule([[274, 182 + i * 21], [262, 186 + i * 21]], 13 - i * 0.8, skin);
  front += capsule([[160, 288], [140, 250], [139, 222]], 15, skin) + path('M134 226q5 -5 10 0', 'none', { sw: 0.8, op: 0.5 });
  const screen = SCREENS[scr](c, X, Y, W, H);
  const screenG = rect(X, Y, W, H, P.white, { rx: 6, sw: 0 }) + c.clip(rect(X, Y, W, H, '#fff', { rx: 6, sw: 0 }), screen + (scr === 'battery' ? '' : statusBar(c, X, Y, W, ['alarm', 'call', 'video', 'photo', 'weather', 'battery'].includes(scr) ? P.white : INK)));
  // under a tint the screen is drawn again above it, so it stays its own colour at every hour
  const tinted = c.T.tint && !c.noTint;
  s += g(back + ph + screenG + front, { tf });
  if (tinted) c.lit(g(screenG, { tf }));
  if (c.dark) pool(c, 200, 160, 96, 120, '#cdeef2', 0.14);
  return s;
}

// ---- still ------------------------------------------------------------------
// One object large, on its surface, with a companion or two at the same scale.
const LONG = ['broom', 'mop', 'shovel', 'cane', 'umbrella'];
const MATES = {
  table: ['mug', 'keys', 'mail', 'receipt', 'pen', 'coins', 'glasses', 'newspaper', 'metrocard', 'envelope', 'coffee'],
  counter: ['mug', 'sponge', 'kettle', 'bottle', 'tupperware', 'coffee', 'pill', 'keys', 'mail'],
  sill: ['plant', 'mug', 'candle', 'bottle', 'coins'],
  floor: ['shoes', 'mail', 'ball', 'box', 'envelope', 'backpack'],
  nightstand: ['glasses', 'book', 'alarm', 'phone', 'pill', 'charger', 'remote'],
  hand: ['coins', 'metrocard', 'receipt'],
};
const STILLBASE = { table: 252, counter: 250, sill: 232, floor: 264, nightstand: 232, hand: 246 };

function stillSurface(c, kind) {
  const { r } = c;
  let s = '';
  if (kind === 'table') {
    s += rect(0, 0, 400, 180, r.pick(['#e7dcc4', '#d9e0d0', '#e4d6cf', '#d8d3bd']), { sw: 0 }) + (r.chance(0.5) ? shade(0, 0, 400, 180, 'vlines', 0.25) : '');
    s += sky(c, 290, 20, 90, 110, { skyline: false }) + cityline(c, 290, 80, 90, 50) + rect(290, 20, 90, 110, 'none', { sw: 2.4 }) + line(335, 20, 335, 130, { sw: 1.4 }) + rect(286, 130, 98, 5, P.white, { sw: 1.2 });
    s += rect(30, 40, 46, 56, P.wood, { sw: 1.4 }) + rect(36, 46, 34, 44, P.cream, { sw: 0.8 }) + circle(53, 62, 7, P.rose, { sw: 0.8 }) + rect(44, 70, 18, 20, P.slate, { sw: 0.8, rx: 4 });
    const top = r.pick([['#f1e6c8', 'checker'], [P.wood, 'planks'], [P.sea, 'dots'], ['#e8c3b5', 'checker']]);
    s += rect(0, 180, 400, 120, top[0], { sw: 0 }) + shade(0, 180, 400, 120, top[1], 0.4) + line(0, 180, 400, 180, { sw: 1.8 });
  } else if (kind === 'counter') {
    s += rect(0, 0, 400, 180, P.white, { sw: 0 }) + shade(0, 60, 400, 120, 'tile', 0.5) + rect(0, 0, 400, 58, P.wood, { sw: 1.4 }) + line(130, 0, 130, 58, { sw: 1.2 }) + line(270, 0, 270, 58, { sw: 1.2 }) + rect(120, 44, 4, 10, P.steel, { sw: 0.8 }) + rect(276, 44, 4, 10, P.steel, { sw: 0.8 });
    s += rect(330, 110, 18, 26, P.cream, { rx: 2, sw: 1.1 }) + rect(335, 116, 3, 5, INK, { sw: 0 }) + rect(340, 116, 3, 5, INK, { sw: 0 }) + rect(335, 126, 3, 5, INK, { sw: 0 }) + rect(340, 126, 3, 5, INK, { sw: 0 });
    s += rect(24, 92, 70, 8, P.wood, { sw: 1 }) + [0, 1, 2, 3].map(i => rect(28 + i * 16, 70, 12, 22, [P.red, P.mustard, P.green, P.rust][i], { rx: 2, sw: 1 })).join('');
    s += rect(0, 180, 400, 120, r.pick(['#e2cfa5', '#cfc8b8', '#c9d0d3', '#b8a07a']), { sw: 0 }) + shade(0, 180, 400, 120, 'dots', 0.35) + line(0, 180, 400, 180, { sw: 1.8 });
  } else if (kind === 'sill') {
    s += rect(0, 0, 400, 300, r.pick(['#e7dcc4', '#d9e0d0', '#e4d6cf']), { sw: 0 });
    s += sky(c, 36, 10, 328, 206, { skyline: false }) + cityline(c, 36, 120, 328, 96);
    s += rect(36, 10, 328, 206, 'none', { sw: 3 }) + rect(36, 108, 328, 10, P.white, { sw: 1.4 }) + rect(190, 102, 20, 6, P.steel, { rx: 2, sw: 1 }) + line(200, 10, 200, 108, { sw: 2 });
    for (let x = 52; x < 360; x += 22) s += capsule([[x, 150], [x, 216]], 2.2, P.white);
    s += capsule([[40, 152], [360, 152]], 2.4, P.white) + rect(28, 214, 344, 18, P.white, { sw: 1.6 }) + rect(20, 232, 360, 10, P.white, { sw: 1.4 });
    s += rect(40, 252, 320, 60, P.cream, { rx: 3 }) + Array.from({ length: 14 }, (_, i) => line(52 + i * 22, 256, 52 + i * 22, 300, { sw: 1.2 })).join('');
  } else if (kind === 'floor') {
    s += rect(0, 0, 400, 150, r.pick(['#e7dcc4', '#d9e0d0', '#e4d6cf']), { sw: 0 }) + rect(0, 140, 400, 12, P.white, { sw: 1.3 });
    s += rect(-10, 0, 96, 140, P.wood, { sw: 1.6 }) + rect(4, 20, 70, 50, P.wood, { sw: 1 }) + rect(14, 100, 50, 9, P.steel, { rx: 1.5, sw: 1 }) + circle(78, 86, 4, P.mustard, { sw: 1 });
    s += rect(0, 152, 400, 148, P.wood, { sw: 0 }) + shade(0, 152, 400, 148, 'planks', 0.5) + line(0, 152, 400, 152);
    s += rect(-6, 158, 112, 34, r.pick([P.brick, P.olive, P.navy]), { rx: 3, sw: 1.2 }) + shade(-6, 158, 112, 34, 'cross', 0.4);
    if (r.chance(0.6)) s += rect(40, 194, 30, 20, P.white, { sw: 0.9, tf: 'rotate(-12 55 204)' }) + text(55, 206, 'MENU', { size: 5, fill: P.red, rot: -12 });
  } else if (kind === 'nightstand') {
    s += rect(0, 0, 400, 300, r.pick(['#d8cfc0', '#cfd6cf', '#d9c9c4']), { sw: 0 }) + (r.chance(0.5) ? shade(0, 0, 400, 300, 'dots', 0.2) : '');
    s += rect(320, 150, 100, 160, r.pick([P.sky, P.rose, P.sage, P.cream]), { rx: 12 }) + rect(330, 120, 90, 44, P.white, { rx: 14 }) + path('M320 210q40 -10 100 6', 'none', { sw: 1, op: 0.4 });
    s += rect(30, 216, 300, 16, P.woodDark, { rx: 2 }) + rect(40, 232, 280, 70, P.wood, { sw: 1.4 }) + line(40, 266, 320, 266, { sw: 1 }) + circle(180, 249, 3, P.mustard, { sw: 1 }) + circle(180, 283, 3, P.mustard, { sw: 1 });
  }
  return s;
}

function still(c) {
  const { r, o, hero } = c;
  const name = PROPS[o.prop] ? o.prop : r.pick(Object.keys(PROPS).filter(k => k !== '_unknown'));
  const d = PROPS[name];
  let kind = kindOf(c, ['table', 'counter', 'sill', 'floor', 'hand', 'nightstand']);
  if ((d.ground || d.h >= 40) && kind !== 'floor') kind = 'floor';
  if (kind === 'hand' && Math.max(d.w, d.h) > 22) kind = 'table';
  const long = LONG.includes(name);
  const hand = kind === 'hand';
  let s = hand ? phoneSetting(c) : stillSurface(c, kind);
  const by = STILLBASE[kind], cx = hand ? 196 : 200;
  const S = Math.min(hand ? 120 / d.w : 190 / d.w, hand ? 110 / d.h : long ? 250 / d.h : 165 / d.h, hand ? 14 : 22);
  if (hand) {
    const sk = hero.skin;
    s += capsule([[430, 330], [300, 282]], 60, hero.top) + capsule([[300, 280], [250, 268]], 48, sk);
    for (let i = 3; i >= 0; i--) s += capsule([[150, 250 + i * 6], [106, 248 + i * 6], [98, 242 + i * 6]], 9.5, sk);
    s += ellipse(192, 262, 64, 20, sk) + path('M150 270q40 8 84 -4', 'none', { sw: 1, op: 0.35 });
  }
  // companions at the same scale, if they fit
  const MS = S * (hand ? 0.9 : 0.8), mates = [...MATES[kind], 'coins', 'receipt', 'pen'].filter(k => k !== name && PROPS[k] && PROPS[k].w * MS < 150 && PROPS[k].h * MS < 140);
  const nm = mates.length ? r.int(1, hand ? 1 : 2) : 0;
  const mw = d.w * S * (long ? 0.4 : 1);
  for (let i = 0; i < nm; i++) {
    const k = r.pick(mates), side = i ? -1 : r.pick([1, -1]), w = PROPS[k].w * MS;
    const x = cx + side * (mw / 2 + w / 2 + r.int(10, 26)), y = by - (hand ? 0 : r.int(8, 18));
    if (hand) { if (x > 120 && x < 290) s += prop(k, x, by + 4, MS); continue; }
    s += ellipse(x + w * 0.08, y, w * 0.55, Math.max(3, w * 0.07), INK, { sw: 0, op: 0.16 }) + prop(k, x, y, MS);
  }
  if (kind === 'nightstand') { s += prop('lamp', 70, 222, 1.7); if (c.dark) c.lit(scaled(70, 222, 1.7, () => PROPS.lamp.draw({}))) + pool(c, 70, 160, 80, 70, P.glow, 0.2); }
  // the shadow, then the thing itself
  s += ellipse(cx + mw * 0.1, by, mw * 0.56, Math.max(4, mw * 0.06), INK, { sw: 0, op: 0.2 });
  s += long ? g(prop(name, cx, by, S), { tf: `rotate(14 ${cx} ${by})` }) : prop(name, cx, by, S);
  if (hand) s += capsule([[236, 258], [250, 240], [244, 231]], 12, hero.skin);
  if (c.dark) pool(c, cx, by - d.h * S * 0.5, Math.max(120, mw * 0.8), 120, P.glow, 0.14);
  return s;
}

export const scenes = { counter, office, backhouse, worksite, waitingroom, phone, still };
