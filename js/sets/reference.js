// sets/reference.js — the reference set bases. Every other set file follows these conventions:
// draw(c) paints an empty place and returns { back, front, slots, crowd } (dev/STUDIO.md §5).
import { INK, P, rect, circle, ellipse, path, poly, line, text, shade, mix, sky, precip, pool } from '../ink.js';
import { prop } from '../props.js';

const AWN = { red: [P.red, P.white], green: [P.green, P.cream], blue: [P.navy, P.white], yellow: [P.mustard, P.dark], plum: [P.plum, P.cream] };

// A storefront with awning, sign, window display and door, between x0 and x0 + w.
function store(c, x0, w, top, name, col, o = {}) {
  const r = c.r, [awn, ink] = AWN[col] || AWN.red, base = 232;
  let s = rect(x0, top, w, base - top, o.wall || mix(P.brick, P.sand, r.range(0, 0.5)), { sw: 1.4 });
  s += rect(x0 + 4, top + 6, w - 8, 18, awn, { sw: 1.2 }) + text(x0 + w / 2, top + 19, name, { size: 11, fill: ink, ls: 0.6 });
  const wx = x0 + 8, ww = w * 0.62, wy = top + 32, wh = base - wy - 6;
  s += rect(wx, wy, ww, wh, c.dark ? '#f3e2a0' : '#c9dbe0', { sw: 1.4 });
  if (c.dark) c.hole(rect(wx, wy, ww, wh, '#000', { sw: 0 }));
  for (let i = 0; i < 3; i++) s += rect(wx + 4, wy + 10 + i * (wh / 3.2), ww - 8, 3, P.wood, { sw: 0.8 }) + Array.from({ length: Math.floor(ww / 9) }, (_, k) => rect(wx + 6 + k * 9, wy + 3 + i * (wh / 3.2), 6, 7, r.pick([P.red, P.yellow, P.blue, P.green, P.orange, P.white]), { sw: 0.6 })).join('');
  s += line(wx + ww / 2, wy, wx + ww / 2, wy + wh, { sw: 1.2 });
  const dx = wx + ww + 6, dw = x0 + w - dx - 6;
  s += rect(dx, wy - 4, dw, base - wy + 4, mix(awn, INK, 0.35), { sw: 1.4 }) + rect(dx + 4, wy + 2, dw - 8, (base - wy) * 0.55, c.dark ? '#f3e2a0' : '#bcd2d8', { sw: 1 }) + circle(dx + dw - 6, wy + (base - wy) * 0.65, 1.4, P.mustard, { sw: 0.6 });
  if (o.open !== false) s += rect(wx + 6, wy + 6, 22, 9, P.red, { sw: 0.8, rx: 4 }) + text(wx + 17, wy + 13, 'OPEN', { size: 6, fill: '#fff' });
  // a roll-down gate housing over the awning
  s += rect(x0 + 4, top + 1, w - 8, 5, P.steel, { sw: 0.9 });
  return s;
}

export const bases = {
  // An avenue block seen square-on: two storefronts, apartments above, sidewalk, curb, street.
  'avenue-block': {
    label: 'Avenue sidewalk with storefronts',
    draw(c) {
      const o = c.opts, r = c.r;
      const names = o.signs || [o.sign || r.pick(['DELI GROCERY', 'NAIL SPA', 'LAUNDROMAT', 'PHARMACY', 'BAKERY']), r.pick(['99¢ PLUS', 'CELL REPAIR', 'PIZZA', 'TAX SERVICE', 'BARBER'])];
      let back = sky(c, 0, 0, 400, 120, { skyline: false });
      // two buildings, four storeys of windows above the shops
      for (const [x0, w, col] of [[-10, 215, o.palette === 'tan' ? P.sand : P.brick], [205, 215, o.palette === 'tan' ? P.concrete : mix(P.brick, P.rust, 0.5)]]) {
        back += rect(x0, 18, w, 120, col, { sw: 1.6 }) + shade(x0, 18, w, 120, 'brick', 0.35) + rect(x0 - 2, 14, w + 4, 6, mix(col, INK, 0.3), { sw: 1.2 });
        for (let fl = 0; fl < 3; fl++) for (let i = 0; i < 4; i++) {
          const wx = x0 + 18 + i * (w / 4.2), wy = 30 + fl * 34, lit = c.dark && r.chance(0.5);
          back += rect(wx, wy, 22, 24, lit ? P.glow : '#3d4656', { sw: 1.2 }) + rect(wx - 2, wy - 3, 26, 3, P.cream, { sw: 0.8 }) + line(wx, wy + 12, wx + 22, wy + 12, { sw: 0.8 });
          if (lit) c.hole(rect(wx, wy, 22, 24, '#000', { sw: 0 }));
          if (!lit && r.chance(0.3)) back += rect(wx + 1, wy + 1, 20, 8, r.pick([P.cream, P.rose, P.sky]), { sw: 0 });
        }
        if (o.fireEscape !== false) back += rect(x0 + w * 0.55, 56, 70, 2, INK, { sw: 0 }) + rect(x0 + w * 0.55, 90, 70, 2, INK, { sw: 0 }) + line(x0 + w * 0.6, 58, x0 + w * 0.68, 90, { sw: 1 });
      }
      back += store(c, -6, 206, 132, names[0], o.awning || r.pick(Object.keys(AWN)));
      back += store(c, 200, 206, 132, names[1], o.awning2 || r.pick(Object.keys(AWN)), { open: !c.dark || r.chance(0.5) });
      // sidewalk, curb, gutter, a strip of street
      back += rect(0, 232, 400, 50, mix(P.concrete, P.white, 0.25), { sw: 0 }) + line(0, 232, 400, 232, { sw: 1.4 });
      for (let x = 30; x < 400; x += 62) back += line(x, 232, x - 14, 282, { sw: 0.8, op: 0.4 });
      back += rect(0, 282, 400, 5, P.gray, { sw: 1.2 }) + rect(0, 287, 400, 13, '#5c5955', { sw: 0 });
      if (c.wx === 'snow') back += rect(0, 276, 400, 7, '#f4f6f6', { sw: 0, rx: 3 });
      if (c.wx === 'rain') for (let i = 0; i < 6; i++) back += ellipse(r.range(20, 380), r.range(245, 278), r.range(10, 24), 2, '#c9d4d8', { sw: 0, op: 0.7 });
      // street furniture, placed by option
      const furn = o.furniture || ['hydrant', 'tree'];
      let front = '';
      if (furn.includes('tree')) {
        const tx = o.treeX ?? 352;
        back += rect(tx - 16, 268, 32, 7, '#6b5a48', { sw: 1 }) + rect(tx - 3, 150, 6, 120, P.woodDark, { sw: 1.2 });
        front += circle(tx - 18, 150, 24, P.green, { sw: 1.4 }) + circle(tx + 14, 142, 26, mix(P.green, P.olive, 0.3), { sw: 1.4 }) + circle(tx, 124, 22, P.green, { sw: 1.4 });
      }
      if (furn.includes('hydrant') && PROPS_OK('fire-hydrant')) back += prop('fire-hydrant', o.hydrantX ?? 40, 284, 1.6);
      else if (furn.includes('hydrant')) back += rect(34, 252, 12, 30, P.red, { sw: 1.2, rx: 3 }) + rect(30, 258, 20, 5, P.red, { sw: 1 });
      // a streetlamp; after dark it throws a pool of light
      const lx = o.lampX ?? 12;
      back += rect(lx - 2, 120, 4, 162, P.slate, { sw: 1 }) + path(`M${lx} 122Q${lx + 4} 112 ${lx + 22} 114`, 'none', { sw: 2.4, stroke: P.slate }) + rect(lx + 16, 112, 14, 6, P.slate, { sw: 1, rx: 2 });
      if (c.dark || c.dim) { c.lit(rect(lx + 18, 117, 10, 3, P.glow, { sw: 0 })); pool(c, lx + 24, 270, 70, 14, P.glow, 0.25); }
      front += precip(c);
      return {
        back, front,
        slots: {
          left: { x: 110, y: 272, s: 1.75 }, center: { x: 200, y: 274, s: 1.8 }, right: { x: 290, y: 272, s: 1.75 },
          'back-left': { x: 80, y: 244, s: 1.45 }, 'back-center': { x: 205, y: 246, s: 1.45 }, 'back-right': { x: 310, y: 244, s: 1.45 },
          'shop-door': { x: 156, y: 236, s: 1.4 }, curb: { x: 250, y: 284, s: 1.85 },
        },
        crowd: [{ x: 30, y: 240, s: 1.3 }, { x: 375, y: 241, s: 1.3 }, { x: 140, y: 242, s: 1.35 }, { x: 260, y: 243, s: 1.35 }, { x: 60, y: 262, s: 1.6 }, { x: 340, y: 264, s: 1.6 }, { x: 170, y: 252, s: 1.5 }, { x: 235, y: 253, s: 1.5 }, { x: 15, y: 280, s: 1.85 }],
      };
    },
  },
};

// fire-hydrant may not exist until the street props land; fall back to a drawn one
import { PROPS } from '../props.js';
function PROPS_OK(name) { return !!PROPS[name]; }

export const locations = [
  { id: 'fifth-avenue-bay-ridge', name: 'Fifth Avenue shops', hood: 'Bay Ridge', borough: 'Brooklyn', base: 'avenue-block',
    opts: { signs: ['FIFTH AVE DELI', 'NAIL SPA'], awning: 'green', awning2: 'plum' }, tags: ['street', 'shops'] },
  { id: 'roosevelt-avenue', name: 'Roosevelt Avenue under the el', hood: 'Jackson Heights', borough: 'Queens', base: 'avenue-block',
    opts: { signs: ['PANADERÍA', 'ENVÍOS'], awning: 'yellow', awning2: 'red', palette: 'tan', furniture: ['hydrant'] }, tags: ['street', 'shops'] },
];
