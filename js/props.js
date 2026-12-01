// props.js — the objects of the Canon.
// Units: a standing adult is 100 tall, so a coffee cup is about 8, a granny cart about 45.
// Each prop draws with its bottom-centre at (0,0), y negative upward.
//   w, h    rough size in those units
//   grip    where a hand holds it
//   ground  true if it stands on the floor beside the person rather than hanging from a hand
// Props are also shown large as still lifes (scale 10+), so give them honest detail.
import FOOD from './props/food.js';
import HOME from './props/home.js';
import WEAR from './props/wear.js';
import WORK from './props/work.js';
import STREET from './props/street.js';
import LEISURE from './props/leisure.js';
import { INK, P, SKIN, rect, circle, ellipse, path, poly, line, text, capsule, scaled, shade, mix, g, rng } from './ink.js';

// ---- small helpers ------------------------------------------------------
const K = mix(P.wood, P.sand, 0.55); // cardboard
const ln = (x1, y1, x2, y2, w = 0.8, stroke, op, dash) => line(x1, y1, x2, y2, { sw: w, stroke, op, dash });
const rep = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
const rot = (deg, cx, cy, inner) => g(inner, { tf: `rotate(${deg} ${cx} ${cy})` });
const mv = (dx, dy, inner) => g(inner, { tf: `translate(${dx} ${dy})` });
// points along an ellipse arc; 0 = right, 90 = down, 270 = up
const arc = (cx, cy, rx, ry, a0, a1, n = 8) => Array.from({ length: n + 1 }, (_, i) => {
  const a = (a0 + (a1 - a0) * i / n) * Math.PI / 180;
  return [+(cx + rx * Math.cos(a)).toFixed(2), +(cy + ry * Math.sin(a)).toFixed(2)];
});
const barcode = (x, y, w, h, n = 10) => rep(n, i => ln(x + i * w / (n - 1), y, x + i * w / (n - 1), y + h, i % 3 ? 0.5 : 1));
const PIPS = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] };
const pips = (cx, cy, n) => (PIPS[n] || []).map(([a, b]) => circle(cx + a * 0.95, cy + b * 0.95, 0.36, INK, { sw: 0 })).join('');
// a domino centred at cx,cy; vert = standing on its short end
const domino = (cx, cy, vert, a, b) => (vert
  ? rect(cx - 1.9, cy - 3.8, 3.8, 7.6, P.white, { rx: 0.5 }) + ln(cx - 1.5, cy, cx + 1.5, cy, 0.7) + pips(cx, cy - 1.9, a) + pips(cx, cy + 1.9, b)
  : rect(cx - 3.8, cy - 1.9, 7.6, 3.8, P.white, { rx: 0.5 }) + ln(cx, cy - 1.5, cx, cy + 1.5, 0.7) + pips(cx - 1.9, cy, a) + pips(cx + 1.9, cy, b))
  + circle(cx, cy, 0.3, P.mustard, { sw: 0.4 });
const sneaker = (dx, col) => mv(dx, 0,
  path('M-8 -1.2L-8 -5Q-7.6 -6.5 -6.2 -5.8L-4.6 -4.8Q-2.6 -3.4 -0.4 -3Q0.8 -2.6 0.8 -1.2Z', col)
  + path('M-1.7 -1.2Q-1.5 -2.6 -0.3 -3Q0.8 -2.6 0.8 -1.2Z', P.white, { sw: 0.8 })
  + path('M-6.9 -1.6L-5.3 -4.4M-5.7 -1.6L-4.3 -4', 'none', { sw: 1, stroke: P.white })
  + rep(3, i => ln(-4.5 + i * 0.9, -4.75 + i * 0.5, -3.7 + i * 0.9, -3.5 + i * 0.35, 0.7, P.white))
  + rect(-8.3, -1.3, 9.3, 1.3, P.white, { rx: 0.65, sw: 1.2 }) + ln(-7.6, -0.65, 0.4, -0.65, 0.4, undefined, 0.5)
  + rect(-8.4, -5.6, 0.7, 1.4, P.white, { sw: 0.6, rx: 0.2 }));
const leaf = (x0, w, tx, ty) => {
  const mx = (x0 + tx) / 2, my = (ty - 9) / 2 - 2;
  return path(`M${x0 - w / 2} -9Q${mx - w} ${my} ${tx} ${ty}Q${mx + w} ${my} ${x0 + w / 2} -9Z`, P.mustard, { sw: 1.2 })
    + path(`M${x0 - w / 4} -9Q${mx - w * 0.55} ${my} ${tx} ${ty + 1.2}Q${mx + w * 0.55} ${my} ${x0 + w / 4} -9Z`, P.green, { sw: 0 })
    + path(`M${x0} -10Q${mx} ${my} ${tx} ${ty + 2}`, 'none', { sw: 0.5, op: 0.45 });
};
const bloom = (x, y, r, col) => circle(x, y, r, col, { sw: 1 }) + circle(x, y, r * 0.5, 'none', { sw: 0.5, op: 0.6 }) + path(`M${x - r * 0.7} ${y}Q${x} ${y + r * 0.5} ${x + r * 0.7} ${y}`, 'none', { sw: 0.5, op: 0.5 });
const longHandle = (top, bottom, col, w = 1.3) => capsule([[0, top], [0, bottom]], w, col);

export const PROPS = {
  _unknown: { w: 8, h: 8, grip: [0, -4], draw: () => rect(-4, -8, 8, 8, P.sand, { rx: 1 }) },

  // ---- drinks -----------------------------------------------------------
  coffee: {
    w: 7.4, h: 9.6, grip: [0, -4],
    draw: () => poly([[-2.6, 0], [2.6, 0], [3.3, -7.5], [-3.3, -7.5]], P.white)
      + poly([[-2.85, -2.6], [2.85, -2.6], [3.1, -5.6], [-3.1, -5.6]], P.wood, { sw: 0.8 }) + ln(-2.2, -4.1, 2.2, -4.1, 0.5, undefined, 0.4)
      + rect(-3.7, -9, 7.4, 1.8, P.white, { rx: 0.8 }) + rect(-1, -9.6, 2, 0.9, P.white, { sw: 0.8, rx: 0.4 }) + ln(1.4, -8.4, 2.6, -8.4, 0.6),
  },
  mug: {
    w: 10, h: 12.4, grip: [0, -3.6],
    draw: () => capsule([[3.4, -5.6], [5.6, -5.2], [5.6, -2.6], [3.4, -2]], 1, P.teal) + rect(-3.6, -7.2, 7.2, 7.2, P.teal, { rx: 1 })
      + rect(-3.6, -4.6, 7.2, 1.3, P.white, { sw: 0.6 }) + rect(-3.6, -7.2, 7.2, 7.2, 'none', { rx: 1 }) + ellipse(0, -7.2, 3.6, 0.9, P.woodDark, { sw: 1.2 })
      + path('M-1.2 -8.8Q-2.2 -9.8 -1.2 -10.8Q-0.4 -11.6 -1.2 -12.4M1 -8.8Q0.2 -9.6 1 -10.4Q1.6 -11 1 -11.6', 'none', { sw: 0.8, op: 0.55 }),
  },
  thermos: {
    w: 8, h: 16, grip: [0, -7],
    draw: () => capsule([[2.4, -9.6], [4.2, -9.2], [4.2, -4.6], [2.4, -4.2]], 0.9, P.dark) + rect(-2.4, -12.6, 4.8, 12.6, P.green, { rx: 0.8 })
      + rect(-2.4, -1.6, 4.8, 1.6, P.steel, { sw: 0.8, rx: 0.4 }) + rect(-2.4, -11.4, 4.8, 1.2, P.steel, { sw: 0.8 })
      + rect(-2.7, -16, 5.4, 3.8, P.steel, { rx: 0.9 }) + ln(-2.7, -13.6, 2.7, -13.6, 0.7) + ln(-1.3, -9.2, -1.3, -2.6, 0.9, P.white, 0.6)
      + ln(-1.6, -15.2, -1.6, -14.2, 0.7, P.white, 0.7),
  },
  bottle: {
    w: 5, h: 14, grip: [0, -5],
    draw: () => path('M-2.2 0L-2.2 -9Q-2.2 -11 -1 -11.7L-1 -12.5L1 -12.5L1 -11.7Q2.2 -11 2.2 -9L2.2 0Z', mix(P.sky, P.white, 0.45))
      + rect(-2.2, -7.8, 4.4, 3.4, P.blue, { sw: 0.8 }) + path('M-2.2 -6Q-1.1 -7.2 0 -6Q1.1 -4.8 2.2 -6', 'none', { sw: 0.8, stroke: P.white })
      + ln(-2.2, -2.8, 2.2, -2.8, 0.5, undefined, 0.45) + ln(-2.2, -1.6, 2.2, -1.6, 0.5, undefined, 0.45) + ln(-2, -9.6, 2, -9.6, 0.5, undefined, 0.45)
      + rect(-1.3, -14, 2.6, 1.7, P.white, { rx: 0.4, sw: 1.2 }) + ln(-0.5, -13.7, -0.5, -12.6, 0.4) + ln(0.5, -13.7, 0.5, -12.6, 0.4),
  },

  // ---- pocket things ----------------------------------------------------
  phone: {
    w: 4.4, h: 8.6, grip: [0, -2.5],
    draw: () => rect(-2.2, -8.6, 4.4, 8.6, P.dark, { rx: 0.9 }) + rect(-1.8, -8.1, 3.6, 7.6, P.sky, { sw: 0, rx: 0.5 })
      + rect(-0.5, -7.95, 1, 0.35, P.dark, { sw: 0, rx: 0.2 }) + rect(-1.4, -6.9, 2, 0.9, P.white, { sw: 0, rx: 0.4 })
      + rect(-0.5, -5.6, 1.9, 0.9, P.green, { sw: 0, rx: 0.4 }) + rect(-1.4, -4.3, 2.4, 0.9, P.white, { sw: 0, rx: 0.4 })
      + rect(-0.1, -3, 1.5, 0.9, P.green, { sw: 0, rx: 0.4 }) + rect(-1.4, -1.5, 2.8, 0.7, P.white, { sw: 0, rx: 0.35, op: 0.7 }),
  },
  keys: {
    w: 9.4, h: 9.4, grip: [0, -8],
    draw: () => circle(0, -6.5, 2.4, 'none', { sw: 1.2 })
      + path('M-0.5 -4.3L-3.4 0.2L-2.4 0.9L-1.7 -0.2L-1 0.3L0.5 -4', P.mustard, { sw: 0.8 })
      + path('M0.6 -4.2L2.8 0.6L3.9 0L3.3 -1.2L4 -1.6L1.6 -4.6', P.steel, { sw: 0.8 }) + rect(-4.6, -6, 2.6, 3.6, P.red, { rx: 0.6, sw: 0.8 })
      + circle(-3.3, -5.2, 0.35, P.white, { sw: 0.4 }),
  },
  wallet: {
    w: 9, h: 7.6, grip: [0, -3],
    draw: () => rect(-3.4, -7.5, 6, 2.6, P.sage, { sw: 0.8 }) + ln(-2.8, -6.8, 1.9, -6.8, 0.5, undefined, 0.5) + rect(-0.4, -7, 3.6, 2.2, P.blue, { sw: 0.8, rx: 0.3 })
      + rect(-4.5, -6, 9, 6, P.woodDark, { rx: 1 }) + ln(0, -6, 0, 0, 0.8)
      + rect(-4, -5.5, 3.5, 5, 'none', { sw: 0.6, dash: '0.6 0.6', rx: 0.6, stroke: P.sand }) + rect(0.5, -5.5, 3.5, 5, 'none', { sw: 0.6, dash: '0.6 0.6', rx: 0.6, stroke: P.sand })
      + rect(-0.9, -3.7, 1.8, 1.4, P.wood, { sw: 0.8, rx: 0.4 }) + circle(0, -3, 0.35, P.mustard, { sw: 0 }),
  },
  metrocard: {
    w: 6.4, h: 4, grip: [0, -1.2],
    draw: () => rect(-3.2, -4, 6.4, 4, P.yellow, { rx: 0.4 }) + rect(-3.2, -3.6, 6.4, 1.3, P.blue, { sw: 0 })
      + text(0, -2.62, 'FARE CARD', { size: 1.05, fill: P.white, weight: 'bold' })
      + path('M-2.6 -1.7H-0.9M-1.4 -2.05L-0.9 -1.7L-1.4 -1.35', 'none', { sw: 0.6 })
      + circle(1.3, -1.7, 0.16, INK, { sw: 0 }) + path('M1.7 -2.05Q2.05 -1.7 1.7 -1.35M2.15 -2.2Q2.65 -1.7 2.15 -1.2', 'none', { sw: 0.5 })
      + rect(-3.2, -0.95, 6.4, 0.5, INK, { sw: 0 }) + rect(-3.2, -4, 6.4, 4, 'none', { rx: 0.4 }),
  },
  receipt: {
    w: 7, h: 17, grip: [0, -14.5],
    draw: () => path('M-2.2 -16.6L-1.5 -17L-0.7 -16.6L0 -17L0.7 -16.6L1.5 -17L2.2 -16.6L2.2 -4Q2.2 0 -1 0Q-3.6 0 -3.4 -2Q-3.2 -3.4 -1.9 -3Q-2.2 -3.8 -2.2 -5Z', P.white)
      + path('M-1.9 -3Q-0.8 -2.6 -1 -1.6', 'none', { sw: 0.7 }) + text(0, -14.6, 'DELI', { size: 1.4, weight: 'bold' })
      + rep(6, i => ln(-1.7, -13.2 + i * 1.05, -0.3 + (i % 3) * 0.3, -13.2 + i * 1.05, 0.5) + ln(1, -13.2 + i * 1.05, 1.7, -13.2 + i * 1.05, 0.5))
      + ln(-1.7, -7, 1.7, -7, 0.5, undefined, 1, '0.4 0.3') + text(-1.7, -5.7, 'TOTAL', { size: 0.9, anchor: 'start', weight: 'bold' }) + text(1.8, -5.7, '8.75', { size: 0.9, anchor: 'end' })
      + barcode(-1.4, -4.9, 2.8, 1.2, 9),
  },
  cash: {
    w: 10, h: 6.6, grip: [0, -2.4],
    draw: () => {
      const bill = deg => rot(deg, 0, -3, rect(-4.4, -5, 8.8, 4, P.sage, { rx: 0.3 }) + rect(-3.9, -4.5, 7.8, 3, 'none', { sw: 0.5 })
        + ellipse(0, -3, 1.2, 1.25, mix(P.sage, P.white, 0.5), { sw: 0.6 }) + text(-3, -2.5, '20', { size: 1.3 }) + text(3, -2.5, '20', { size: 1.3 }));
      return bill(-13) + bill(10) + bill(-2) + rot(-2, 0, -3, ln(0.4, -5, 0.4, -1, 0.6, undefined, 0.45) + circle(0, -3.2, 0.45, P.green, { sw: 0.4 }));
    },
  },
  coins: {
    w: 7.4, h: 4.6, grip: [0, -1.5],
    draw: () => rep(5, i => ellipse(-1, -0.7 - i * 0.62, 1.9, 0.65, P.steel, { sw: 0.9 })) + ellipse(-1, -3.18, 1.2, 0.36, 'none', { sw: 0.4, op: 0.6 })
      + circle(2.4, -1.55, 1.5, P.steel, { sw: 0.9 }) + circle(2.4, -1.55, 1.05, 'none', { sw: 0.4 }) + text(2.4, -1.12, '25', { size: 1.15 })
      + ellipse(-3.4, -0.5, 0.9, 0.42, P.rust, { sw: 0.7 }),
  },

  // ---- paper ------------------------------------------------------------
  envelope: {
    w: 10, h: 6.4, grip: [0, -2.4],
    draw: () => rect(-5, -6.4, 10, 6.4, P.white, { rx: 0.3 }) + rect(3, -5.8, 1.4, 1.6, P.red, { sw: 0.6 }) + circle(3.7, -5, 0.35, P.white, { sw: 0 })
      + path('M0.4 -5.4Q1 -5.9 1.6 -5.4Q2.2 -4.9 2.8 -5.4M0.4 -4.7Q1 -5.2 1.6 -4.7Q2.2 -4.2 2.8 -4.7', 'none', { sw: 0.5, op: 0.6 })
      + ln(-4.3, -5.5, -2.2, -5.5, 0.6) + ln(-4.3, -4.8, -2.8, -4.8, 0.6) + ln(-1.6, -3, 2, -3, 0.8) + ln(-1.6, -2.2, 1.4, -2.2, 0.8) + ln(-1.6, -1.4, 1.8, -1.4, 0.8),
  },
  mail: {
    w: 12, h: 9.4, grip: [0, -3],
    draw: () => rot(-8, 0, -4, rect(-5, -9, 8.6, 8.4, P.yellow, { rx: 0.2 }) + text(-0.8, -7, 'MENU', { size: 1.5, fill: P.red, weight: 'bold' }))
      + rot(5, 0, -4, rect(-4.6, -7.4, 10, 6.6, P.sand, { rx: 0.3 }) + ln(1.6, -6.6, 4.4, -6.6, 0.5))
      + rect(-5.4, -6.2, 10.6, 6.2, P.white, { rx: 0.3 }) + rect(-4.4, -3.4, 4.6, 2.2, P.sky, { sw: 0.6, rx: 0.3 })
      + ln(-3.8, -2.7, -0.8, -2.7, 0.5) + ln(-3.8, -2, -1.4, -2, 0.5) + ln(-4.6, -5.4, -2.4, -5.4, 0.5) + ln(-4.6, -4.8, -3, -4.8, 0.5)
      + rect(3.4, -5.7, 1.3, 1.5, P.teal, { sw: 0.6 }) + rect(1.1, -8.2, 0.9, 8.2, P.rust, { sw: 0.8, rx: 0.4 }),
  },
  package: {
    w: 14, h: 11, grip: [0, -6],
    draw: () => poly([[-7, -9], [-5, -11], [7, -11], [5, -9]], mix(K, P.white, 0.25)) + poly([[5, -9], [7, -11], [7, -2], [5, 0]], mix(K, INK, 0.18))
      + rect(-7, -9, 12, 9, K) + poly([[-2, -9], [-0.8, -11], [1, -11], [-0.2, -9]], P.cream, { sw: 0.6 }) + rect(-2, -9, 1.8, 2.6, P.cream, { sw: 0.6 })
      + rect(-6, -5.6, 5.6, 4.4, P.white, { sw: 0.8 }) + ln(-5.4, -4.8, -2.6, -4.8, 0.5) + ln(-5.4, -4.1, -3.2, -4.1, 0.5) + barcode(-5.4, -3.3, 4.2, 1.5, 11)
      + path('M1.6 -1.4V-4.2M0.9 -3.5L1.6 -4.2L2.3 -3.5M3.5 -1.4V-4.2M2.8 -3.5L3.5 -4.2L4.2 -3.5M0.8 -1.1H4.3', 'none', { sw: 0.7 }),
  },
  box: {
    w: 20, h: 13.6, grip: [0, -5],
    draw: () => poly([[-6.4, -9], [-5.4, -13.6], [5.4, -13.6], [6.4, -9]], mix(K, P.white, 0.3)) + poly([[-7, -9], [-6, -10.4], [6, -10.4], [7, -9]], mix(K, INK, 0.45), { sw: 1 })
      + rect(-7, -9, 14, 9, K) + poly([[-7, -9], [-10, -11.8], [-9.3, -12.8], [-6.2, -10]], mix(K, P.white, 0.15)) + poly([[7, -9], [10, -11.8], [9.3, -12.8], [6.2, -10]], mix(K, P.white, 0.15))
      + poly([[-7, -9], [7, -9], [6.3, -6], [-6.3, -6]], mix(K, INK, 0.1)) + rect(-1.8, -4.3, 3.6, 1.2, mix(K, INK, 0.5), { rx: 0.6, sw: 0.8 })
      + rect(-0.9, -6, 1.8, 1.4, P.cream, { sw: 0.5, op: 0.8 }) + ln(-6.2, -1, -4.6, -1, 0.5, undefined, 0.4) + ln(4, -2.2, 6.2, -2.2, 0.5, undefined, 0.4),
  },
  form: {
    w: 10, h: 13, grip: [0, -3],
    draw: () => poly([[-5, -13], [3.4, -13], [5, -11.4], [5, 0], [-5, 0]], P.white) + poly([[3.4, -13], [3.4, -11.4], [5, -11.4]], P.gray, { sw: 0.8 })
      + rect(-4.2, -12.2, 5.6, 1.4, P.dark, { sw: 0 }) + text(-1.4, -11.15, 'FORM 12-B', { size: 0.95, fill: P.white })
      + rep(3, i => rect(-4.2, -9.9 + i * 1.5, 0.9, 0.9, 'none', { sw: 0.6 }) + ln(-2.8, -9.3 + i * 1.5, 3.8 - i * 0.9, -9.3 + i * 1.5, 0.6))
      + path('M-4.1 -9.5L-3.8 -9.1L-3.2 -10.1', 'none', { sw: 0.8, stroke: P.blue }) + rep(6, i => rect(-4.2 + i * 1.3, -5, 1.3, 1.4, 'none', { sw: 0.6 }))
      + text(-3.55, -3.95, '1', { size: 1 }) + text(-2.25, -3.95, '0', { size: 1 }) + text(-0.95, -3.95, '4', { size: 1 })
      + text(-4.2, -1.2, 'X', { size: 1.2, anchor: 'start' }) + ln(-3.2, -1.2, 4, -1.2, 0.7)
      + path('M-2.6 -1.6Q-2 -3.2 -1.4 -1.8Q-1 -0.8 -0.4 -2Q0 -2.8 0.6 -1.8L2.4 -2.2', 'none', { sw: 0.8, stroke: P.blue }),
  },
  pen: {
    w: 2.6, h: 10, grip: [0, -3.4],
    draw: () => rect(-0.55, -8.4, 1.1, 7, P.white, { rx: 0.2, sw: 1.2 }) + ln(0, -7.2, 0, -2, 0.6, P.blue)
      + poly([[-0.55, -1.4], [0.55, -1.4], [0.14, 0], [-0.14, 0]], P.mustard, { sw: 0.8 }) + rect(0.7, -9.5, 0.45, 2.8, P.blue, { sw: 0.8 })
      + rect(-0.7, -10, 1.4, 2.6, P.blue, { rx: 0.4, sw: 1.2 }) + ln(-0.55, -3, 0.55, -3, 0.5),
  },
  book: {
    w: 10, h: 13.4, grip: [0, -4],
    draw: () => rect(1.2, -13.4, 1, 1.6, P.red, { sw: 0.7 }) + rect(-4.2, -12, 9, 11.6, P.white, { sw: 0.8 }) + ln(4.3, -11.6, 4.3, -0.8, 0.4) + ln(4.55, -11.6, 4.55, -0.8, 0.4)
      + rect(-5, -12.4, 9, 12.4, P.plum, { rx: 0.4 }) + rect(-5, -12.4, 1.3, 12.4, mix(P.plum, INK, 0.3), { sw: 0.8, rx: 0.3 })
      + rect(-2.7, -10.6, 5.6, 3.6, P.cream, { sw: 0.8 }) + ln(-1.9, -9.4, 2.1, -9.4, 0.9) + ln(-1.3, -8.2, 1.5, -8.2, 0.6)
      + circle(0.1, -4, 1.3, P.mustard, { sw: 0.8 }) + ln(-2.2, -1.4, 2.4, -1.4, 0.6, P.cream) + rect(-4.9, -2.8, 1.1, 1.7, P.white, { sw: 0.5 }),
  },
  notebook: {
    w: 11.4, h: 11.2, grip: [-1, -4],
    draw: () => {
      const r = rng(7);
      return rect(-5.4, -11, 8.6, 11, INK, { rx: 0.3 }) + rep(46, () => ellipse(r.range(-3.8, 2.9), r.range(-10.6, -0.4), r.range(0.18, 0.55), r.range(0.14, 0.36), P.white, { sw: 0 }))
        + rect(-5.4, -11, 1.3, 11, INK, { sw: 0.8 }) + rect(-3.1, -8.6, 5.2, 3.6, P.white, { rx: 0.5, sw: 0.8 })
        + text(-0.5, -7.3, 'COMPOSITION', { size: 0.72, weight: 'bold' }) + ln(-2.5, -6.5, 1.5, -6.5, 0.4) + ln(-2.5, -5.7, 1.5, -5.7, 0.4)
        + rot(7, 4.6, 0, rect(4, -9, 1.1, 7.2, P.yellow, { sw: 1 }) + ln(4.55, -9, 4.55, -1.8, 0.4, undefined, 0.5) + poly([[4, -1.8], [5.1, -1.8], [4.55, 0]], P.sand, { sw: 0.8 })
          + poly([[4.35, -0.6], [4.75, -0.6], [4.55, 0]], INK, { sw: 0 }) + rect(4, -9.8, 1.1, 0.8, P.steel, { sw: 0.7 }) + rect(4, -10.9, 1.1, 1.1, P.rose, { sw: 0.8, rx: 0.3 }));
    },
  },
  newspaper: {
    w: 13, h: 9, grip: [0, -4],
    draw: () => {
      const np = mix(P.white, P.gray, 0.25);
      return rect(-6.2, -9, 12.4, 2, np, { sw: 0.8, rx: 0.2 }) + rect(-6.35, -8.6, 12.7, 2, np, { sw: 0.8, rx: 0.2 }) + rect(-6.5, -8.2, 13, 8.2, np, { rx: 0.2 })
        + text(0, -6.3, 'CITY NEWS', { size: 1.7, weight: 'bold' }) + ln(-5.8, -5.7, 5.8, -5.7, 0.8) + rect(-5.8, -5.1, 6.6, 1, INK, { sw: 0 })
        + rect(1.6, -5.1, 4.2, 3.2, P.gray, { sw: 0.6 }) + circle(3.2, -3.7, 0.6, np, { sw: 0.4 }) + path('M2 -1.9Q3.2 -3.8 4.4 -1.9', np, { sw: 0.4 })
        + rep(4, i => ln(-5.8, -3.4 + i * 0.75, -2.9, -3.4 + i * 0.75, 0.45) + ln(-2.3, -3.4 + i * 0.75, 0.8, -3.4 + i * 0.75, 0.45))
        + ln(1.6, -1.2, 5.8, -1.2, 0.45) + ln(1.6, -0.6, 4.6, -0.6, 0.45);
    },
  },

  // ---- electronics ------------------------------------------------------
  laptop: {
    w: 24, h: 16, grip: [0, -8],
    draw: () => rect(-9.5, -16, 19, 13.4, P.dark, { rx: 0.8 }) + rect(-8.7, -15.2, 17.4, 11.6, P.sky, { sw: 0 })
      + rect(-7.6, -14.2, 9.4, 9, P.white, { sw: 0.6 }) + rect(-7.6, -14.2, 9.4, 1.1, P.gray, { sw: 0.6 })
      + rep(6, i => ln(-6.8, -12 + i * 1.1, i % 3 === 2 ? -2 : 0.8, -12 + i * 1.1, 0.5))
      + rect(2.8, -13.4, 5, 3.8, P.mustard, { sw: 0.6 }) + path('M3.2 -10.2L4.6 -12L5.8 -11L7.4 -12.8', 'none', { sw: 0.7 }) + rect(2.8, -8.6, 5, 3.4, P.white, { sw: 0.6 })
      + ln(3.4, -7.6, 7, -7.6, 0.5) + ln(3.4, -6.6, 6, -6.6, 0.5) + circle(0, -15.6, 0.2, P.gray, { sw: 0 })
      + poly([[-9.5, -2.8], [9.5, -2.8], [12, 0], [-12, 0]], P.steel) + poly([[-8.4, -2.4], [8.4, -2.4], [9.5, -1.1], [-9.5, -1.1]], P.dark, { sw: 0.6 })
      + ln(-8.9, -1.75, 8.9, -1.75, 0.35, P.gray) + rep(11, i => ln(-7 + i * 1.4, -2.3, -7.6 + i * 1.52, -1.2, 0.35, P.gray))
      + poly([[-2, -0.85], [2, -0.85], [2.2, -0.2], [-2.2, -0.2]], P.gray, { sw: 0.5 }),
  },
  alarm: {
    w: 10, h: 6.6, grip: [0, -3],
    draw: () => rect(-4, -0.5, 1.5, 0.5, P.dark, { sw: 0.6 }) + rect(2.5, -0.5, 1.5, 0.5, P.dark, { sw: 0.6 }) + rect(-3, -6.6, 6, 1.2, P.gray, { rx: 0.4, sw: 0.9 })
      + rect(-5, -5.9, 10, 5.5, P.cream, { rx: 1 }) + rect(-4.2, -5.1, 8.4, 3.9, INK, { rx: 0.4, sw: 0.8 })
      + text(-0.3, -2.05, '6:15', { size: 3, fill: P.red, weight: 'bold' }) + circle(3.5, -4.4, 0.25, P.red, { sw: 0 }),
  },
  remote: {
    w: 3.6, h: 11, grip: [0, -3],
    draw: () => rect(-1.6, -11, 3.2, 11, P.dark, { rx: 0.9 }) + circle(-0.75, -10, 0.42, P.red, { sw: 0 }) + circle(0.8, -10, 0.28, P.gray, { sw: 0 })
      + circle(0, -7.7, 1.05, P.gray, { sw: 0.6 }) + circle(0, -7.7, 0.42, P.dark, { sw: 0.5 })
      + rect(-1.05, -5.9, 0.7, 1.6, P.gray, { sw: 0, rx: 0.3 }) + rect(0.35, -5.9, 0.7, 1.6, P.gray, { sw: 0, rx: 0.3 })
      + rep(9, i => circle(-0.8 + (i % 3) * 0.8, -3.4 + Math.floor(i / 3) * 0.9, 0.26, i === 4 ? P.yellow : P.white, { sw: 0 })),
  },
  charger: {
    w: 10.4, h: 8.4, grip: [-3.2, -2.3],
    draw: () => capsule([[-1.6, -2.4], [0, -2.5], ...arc(2, -5.4, 2.6, 2.6, 115, 440, 16), [4.3, -2.2], [4.6, -1.4]], 0.45, P.white)
      + rect(4.15, -1.5, 0.9, 1.5, P.steel, { sw: 0.8, rx: 0.2 }) + rect(4.3, -1.9, 0.6, 0.5, P.white, { sw: 0.6 })
      + rect(-4.4, -6.2, 0.5, 1.7, P.steel, { sw: 0.6 }) + rect(-2.5, -6.2, 0.5, 1.7, P.steel, { sw: 0.6 })
      + rect(-5, -4.6, 3.6, 4.6, P.white, { rx: 0.7 }) + ln(-4.2, -0.9, -2.2, -0.9, 0.4, undefined, 0.5) + circle(-1.9, -2.4, 0.3, P.gray, { sw: 0.4 }),
  },
  headphones: {
    w: 12.4, h: 12.8, grip: [0, -12],
    draw: () => capsule(arc(0, -5.6, 4.8, 6.4, 185, 355, 12), 1.1, P.dark) + capsule(arc(0, -5.6, 4.8, 6.4, 240, 300, 5), 1.5, P.gray)
      + rect(-6.1, -6.6, 2.5, 6.4, P.red, { rx: 1.1 }) + rect(-3.9, -6, 1.4, 5.2, P.gray, { rx: 0.6, sw: 1 })
      + rect(3.6, -6.6, 2.5, 6.4, P.red, { rx: 1.1 }) + rect(2.5, -6, 1.4, 5.2, P.gray, { rx: 0.6, sw: 1 })
      + ln(-5.4, -5.2, -5.4, -1.6, 0.6, P.white, 0.6) + circle(4.9, -1.4, 0.3, P.glow, { sw: 0 }),
  },
  glasses: {
    w: 10.4, h: 4.2, grip: [0, -2.6],
    draw: () => ln(-4.4, -1.3, 4.4, -1, 0.9, undefined, 0.4) + rect(-4.7, -3.8, 3.9, 3.3, mix(P.sky, P.white, 0.5), { rx: 1.1, sw: 2.2 })
      + rect(0.8, -3.8, 3.9, 3.3, mix(P.sky, P.white, 0.5), { rx: 1.1, sw: 2.2 }) + path('M-0.8 -2.6Q0 -3.3 0.8 -2.6', 'none', { sw: 1.8 })
      + ln(-4.7, -3, -5.1, -3.1, 1.8) + ln(4.7, -3, 5.1, -3.1, 1.8) + ln(-3.9, -1.5, -3, -3, 0.6, P.white) + ln(1.6, -1.5, 2.5, -3, 0.6, P.white),
  },

  // ---- bathroom, health -------------------------------------------------
  pill: {
    w: 17, h: 8.2, grip: [0, -2],
    draw: () => rep(7, i => {
      const x = -8.3 + i * 1.75, d = 'SMTWTFS'[i], c = i % 2 ? P.sky : P.white;
      if (i !== 2) return rect(x, -2.8, 1.75, 2.8, c, { rx: 0.3, sw: 1 }) + text(x + 0.88, -0.9, d, { size: 1.4 });
      return poly([[x, -2.8], [x + 1.75, -2.8], [x + 2.1, -4.9], [x + 0.35, -4.9]], c, { sw: 1 }) + text(x + 1.1, -3.3, d, { size: 1.3 })
        + rect(x, -2.8, 1.75, 2.8, mix(c, P.gray, 0.4), { rx: 0.3, sw: 1 }) + circle(x + 0.6, -0.8, 0.42, P.red, { sw: 0.5 }) + ellipse(x + 1.1, -1.7, 0.5, 0.3, P.white, { sw: 0.5 });
    }) + rect(5, -6.2, 3.2, 6.2, P.orange, { rx: 0.5 }) + circle(5.9, -0.7, 0.4, P.white, { sw: 0.4 }) + circle(7, -0.6, 0.4, P.white, { sw: 0.4 }) + circle(6.5, -1.3, 0.4, P.white, { sw: 0.4 })
      + rect(5, -5, 3.2, 3, P.white, { sw: 0.7 }) + text(6.6, -3.6, 'Rx', { size: 1.2, weight: 'bold' }) + ln(5.5, -2.9, 7.7, -2.9, 0.4) + ln(5.5, -2.4, 7, -2.4, 0.4)
      + rect(4.7, -8.1, 3.8, 2, P.white, { rx: 0.4 }) + rep(4, i => ln(5.4 + i * 0.8, -7.7, 5.4 + i * 0.8, -6.5, 0.4)),
  },
  toothbrush: {
    w: 10, h: 14, grip: [-1, -3],
    draw: () => rot(-9, -1, -4, rect(-1.5, -13.4, 0.8, 10, P.red, { rx: 0.4, sw: 1 }) + rect(-0.7, -13.4, 1.1, 2.4, P.white, { sw: 0.7 }) + rep(3, i => ln(-0.7, -12.8 + i * 0.6, 0.4, -12.8 + i * 0.6, 0.35)))
      + rot(13, -0.6, -4, rect(-0.9, -12.2, 0.8, 9, P.blue, { rx: 0.4, sw: 1 }) + rect(-0.1, -12.2, 1.1, 2.2, P.white, { sw: 0.7 }) + rep(3, i => ln(-0.1, -11.7 + i * 0.6, 1, -11.7 + i * 0.6, 0.35)))
      + poly([[-3.7, -6], [1.9, -6], [1.4, 0], [-3.2, 0]], P.sage) + ln(-3.55, -4.4, 1.75, -4.4, 0.6, P.white) + ln(-3.5, -3.8, 1.7, -3.8, 0.6, P.white)
      + poly([[2.7, -1.3], [4.7, -1.3], [5.4, -8.6], [2, -8.6]], P.white) + rect(1.8, -9.4, 3.8, 0.9, P.white, { sw: 0.9 })
      + poly([[2.45, -4], [4.95, -4], [5.15, -6.4], [2.25, -6.4]], P.teal, { sw: 0.6 }) + text(3.7, -4.75, 'MINT', { size: 0.95, fill: P.white, weight: 'bold' })
      + ln(2.4, -3.2, 5, -3.2, 0.7, P.red) + rect(3, -1.3, 1.4, 1.3, P.red, { sw: 0.9, rx: 0.2 }),
  },
  towel: {
    w: 14, h: 7, grip: [0, -3.4],
    draw: () => rect(-7, -3.5, 14, 3.5, P.teal, { rx: 1.6 }) + rect(3.2, -3.5, 0.8, 3.5, P.white, { sw: 0 }) + rect(4.6, -3.5, 0.8, 3.5, P.white, { sw: 0 }) + rect(-7, -3.5, 14, 3.5, 'none', { rx: 1.6 })
      + rect(-7, -7, 14, 3.7, P.teal, { rx: 1.7 }) + rect(3.2, -7, 0.8, 3.7, P.white, { sw: 0 }) + rect(4.6, -7, 0.8, 3.7, P.white, { sw: 0 }) + rect(-7, -7, 14, 3.7, 'none', { rx: 1.7 })
      + path('M-6.8 -5.2Q-5.6 -5.2 2.4 -5.2M-6.8 -1.8H2.4', 'none', { sw: 0.5, op: 0.45 }) + path('M6.9 -5.6Q6 -5.2 6.9 -4.8M6.9 -2.2Q6 -1.8 6.9 -1.4', 'none', { sw: 0.5, op: 0.5 })
      + rect(-6, -0.9, 1.2, 0.9, P.white, { sw: 0.5 }),
  },
  comb: {
    w: 12, h: 12.6, grip: [-3.6, -4],
    draw: () => rep(9, i => ln(-5.7 + i * 0.55, -11, -5.7 + i * 0.55, -12.4, 0.9)) + rect(-6, -11.2, 4.8, 1.9, P.gray, { sw: 1.2 })
      + path('M-5.6 -9.4L-1.6 -9.4L-2 -1Q-2.2 0 -3.6 0Q-5 0 -5.2 -1Z', P.steel) + rect(-4.9, -5.8, 2.6, 4.6, P.dark, { rx: 0.6, sw: 0.8 })
      + rep(4, i => ln(-4.4, -5 + i * 1, -2.8, -5 + i * 1, 0.4, P.gray)) + rect(-4.2, -8.5, 1.2, 1.5, P.red, { sw: 0.7, rx: 0.2 })
      + rep(8, i => ln(2.9, -11.3 + i * 0.72, 5.6, -11.3 + i * 0.72, 1.1)) + rep(12, i => ln(2.9, -5.5 + i * 0.42, 5.6, -5.5 + i * 0.42, 0.6))
      + rect(1.6, -12, 1.3, 12, P.dark, { rx: 0.5 }),
  },

  // ---- food -------------------------------------------------------------
  tupperware: {
    w: 14, h: 6.4, grip: [0, -3],
    draw: () => rect(-4.9, -3.5, 9.8, 3.3, P.mustard, { sw: 0 }) + circle(-2.6, -2.7, 0.9, P.rust, { sw: 0.6 }) + circle(-0.8, -3, 0.7, P.rust, { sw: 0.6 })
      + circle(1.2, -2.6, 0.7, P.green, { sw: 0.6 }) + circle(3, -2.9, 0.65, P.red, { sw: 0.6 }) + circle(2.2, -1.4, 0.5, P.green, { sw: 0.5 })
      + poly([[-5, 0], [5, 0], [5.8, -4.6], [-5.8, -4.6]], P.white, { sw: 0, op: 0.4 }) + poly([[-5, 0], [5, 0], [5.8, -4.6], [-5.8, -4.6]], 'none')
      + ln(-4.9, -3.9, -4.5, -0.7, 0.7, P.white, 0.8) + rect(-6.3, -6, 12.6, 1.6, P.blue, { rx: 0.6 }) + rect(5.9, -5.3, 1.1, 0.6, P.blue, { sw: 0.8, rx: 0.2 })
      + ln(-5, -5.2, 4.6, -5.2, 0.5, P.white, 0.6),
  },
  sandwich: {
    w: 13, h: 6.4, grip: [0, -3],
    draw: () => path('M-6 -1.2Q-6.4 -5.6 -3 -5.8L3.4 -5.8Q4.6 -3 3.6 0L-4.6 0Q-5.8 0 -6 -1.2Z', P.white)
      + path('M-6 -1.2Q-6.4 -5.6 -3 -5.8L-0.4 -5.8L-1.6 0L-4.6 0Q-5.8 0 -6 -1.2Z', mix(P.steel, P.white, 0.45))
      + path('M-5 -4.2L-3.8 -2.8L-4.6 -1M-2.8 -5.2L-2.2 -3.4L-3 -1.4M-4.2 -5L-3.4 -4.2', 'none', { sw: 0.5, op: 0.6 }) + ln(0.6, -5.8, 2, 0, 0.5, undefined, 0.4)
      + ellipse(4, -2.9, 1.9, 2.9, P.sand) + path('M2.5 -4.2Q4 -6.6 5.5 -4.2', mix(P.wood, P.sand, 0.4), { sw: 0.6 })
      + ln(2.5, -3.6, 5.5, -3.6, 1.3, P.green) + ln(2.3, -2.8, 5.7, -2.8, 1.3, P.rose) + ln(2.4, -2, 5.6, -2, 1.1, P.yellow) + ln(2.6, -1.3, 5.4, -1.3, 0.9, P.red)
      + ellipse(4, -2.9, 1.9, 2.9, 'none'),
  },
  takeout: {
    w: 11.4, h: 13.6, grip: [0, -12.6],
    draw: () => {
      const bag = mix(P.wood, P.sand, 0.7);
      return poly([[-5, 0], [5, 0], [5.4, -11], [-5.4, -11]], bag) + ln(-3.7, -11, -3.9, 0, 0.5, undefined, 0.4) + ln(3.7, -11, 3.9, 0, 0.5, undefined, 0.4)
        + ellipse(2.4, -2.2, 1.5, 0.9, mix(bag, P.wood, 0.5), { sw: 0, op: 0.7 }) + ellipse(-3, -4, 0.8, 0.5, mix(bag, P.wood, 0.5), { sw: 0, op: 0.7 })
        + rect(-5.6, -13.6, 11.2, 2.8, mix(bag, P.white, 0.2), { rx: 0.2 }) + rect(-1.7, -12.6, 3.4, 8.2, P.white, { sw: 0.8 })
        + text(0, -10.3, 'ORDER 47', { size: 0.85, weight: 'bold' }) + rep(5, i => ln(-1.2, -9.4 + i * 0.85, i % 2 ? 0.4 : 1.2, -9.4 + i * 0.85, 0.4))
        + ln(-0.7, -12, 0.7, -12, 1.2);
    },
  },
  pizza: {
    w: 14, h: 8.6, grip: [0, -2],
    draw: () => ellipse(0, -4.2, 6.8, 4.2, P.white) + ellipse(0, -4.2, 5.2, 3.1, 'none', { sw: 0.5, op: 0.6 })
      + rep(20, i => { const a = i * 18 * Math.PI / 180; return ln(5.3 * Math.cos(a), -4.2 + 3.2 * Math.sin(a), 6.5 * Math.cos(a), -4.2 + 3.95 * Math.sin(a), 0.4, undefined, 0.5); })
      + ellipse(-1.6, -2.2, 1.6, 0.6, P.sand, { sw: 0, op: 0.8 }) + poly([[-5, -3.4], [3.2, -7], [4.6, -2.2]], mix(P.yellow, P.orange, 0.3))
      + poly([[-3.6, -3.6], [2.9, -6.3], [4, -2.7]], P.yellow, { sw: 0 }) + capsule([[3.2, -7], [4.6, -2.2]], 1.3, mix(P.wood, P.sand, 0.4))
      + circle(-0.8, -4.2, 0.8, P.red, { sw: 0.7 }) + circle(1.5, -5.3, 0.8, P.red, { sw: 0.7 }) + circle(1.9, -3.3, 0.75, P.red, { sw: 0.7 }) + circle(-2.8, -3.7, 0.5, P.red, { sw: 0.6 }),
  },
  plate: {
    w: 15, h: 8.6, grip: [0, -2],
    draw: () => ellipse(0, -4.2, 6.8, 4.2, P.white) + ellipse(0, -4.2, 6, 3.6, 'none', { sw: 1.6, stroke: P.blue }) + ellipse(0, -4.3, 4.7, 2.7, 'none', { sw: 0.5, op: 0.5 })
      + ellipse(-1.6, -5, 2.7, 1.6, P.cream, { sw: 1 }) + rep(6, i => ln(-3 + i * 0.6, -5.4 + (i % 2) * 0.7, -2.7 + i * 0.6, -5.3 + (i % 2) * 0.7, 0.5, undefined, 0.5))
      + ellipse(1.7, -3.5, 2.4, 1.4, P.woodDark, { sw: 1 }) + circle(1, -3.6, 0.35, P.brick, { sw: 0 }) + circle(2.2, -3.1, 0.35, P.brick, { sw: 0 }) + circle(2.6, -3.9, 0.35, P.brick, { sw: 0 })
      + ellipse(-2, -2.7, 1.2, 0.6, P.orange, { sw: 0.8 }) + ellipse(-0.2, -2.2, 1.1, 0.55, P.orange, { sw: 0.8 }) + circle(0.6, -6, 0.7, P.green, { sw: 0.7 }) + circle(1.7, -5.7, 0.6, P.green, { sw: 0.7 })
      + rep(3, i => ln(6.35 + i * 0.4, -4.7, 6.75 + i * 0.4, -6.3, 0.8)) + capsule([[5.2, -0.8], [6.7, -4.6]], 0.5, P.steel),
  },
  pot: {
    w: 15, h: 12, grip: [-6.2, -4.8],
    draw: () => path('M2.6 -9.2Q1.6 -10.4 2.6 -11.6M-2.6 -9Q-3.6 -10 -2.8 -11', 'none', { sw: 0.8, op: 0.5 })
      + rect(-7.3, -5.5, 2.2, 1.4, P.dark, { rx: 0.5, sw: 1.2 }) + rect(5.1, -5.5, 2.2, 1.4, P.dark, { rx: 0.5, sw: 1.2 })
      + rect(-5.4, -6.4, 10.8, 6.4, P.steel, { rx: 1 }) + ln(-4, -5, -4, -1.4, 1, P.white, 0.7) + ln(-5.4, -1.2, 5.4, -1.2, 0.5, undefined, 0.5)
      + path('M-5.5 -6.6Q0 -9.8 5.5 -6.6Z', mix(P.steel, P.white, 0.35)) + rect(-5.8, -7, 11.6, 1, P.steel, { rx: 0.5, sw: 1.2 })
      + rect(-0.9, -9.5, 1.8, 1.4, P.dark, { rx: 0.5, sw: 1 }),
  },
  kettle: {
    w: 15, h: 12.6, grip: [0, -11.6],
    draw: () => path('M7.3 -7.2Q8 -8.4 7.2 -9.6', 'none', { sw: 0.8, op: 0.5 }) + capsule(arc(0, -4.6, 3.8, 7, 185, 355, 10), 1.1, P.dark)
      + poly([[3.4, -3.8], [6.6, -6.8], [7.2, -6], [4.6, -1.8]], P.red) + path('M-4.8 0L4.8 0Q5.4 -5.6 0 -7Q-5.4 -5.6 -4.8 0Z', P.red)
      + rect(-4.9, -1, 9.8, 1, P.dark, { sw: 0.8, rx: 0.3 }) + path('M-2.2 -6.5Q0 -7.6 2.2 -6.5', 'none', { sw: 0.8 }) + circle(0, -7.4, 0.75, P.dark, { sw: 0.9 })
      + path('M-3.5 -1.9Q-3.7 -4.4 -1.9 -5.6', 'none', { sw: 0.9, stroke: P.white, op: 0.7 }),
  },
  dishes: {
    w: 14.4, h: 11.8, grip: [0, -3],
    draw: () => capsule([[-0.8, -8.4], [1.2, -11.4]], 0.5, P.steel) + capsule([[-2.6, -8.4], [-3.4, -11.4]], 0.5, P.steel)
      + rep(5, i => rect(-6.6 + (i % 2) * 0.25, -1.1 * (i + 1), 9.6, 1.1, P.white, { rx: 0.55, sw: 1 }))
      + path('M-5.6 -8.9L1.8 -8.9Q1.6 -5.5 -1.9 -5.5Q-5.4 -5.5 -5.6 -8.9Z', P.sky) + ln(-5.3, -8, 1.5, -8, 0.6, P.white)
      + poly([[4.2, 0], [6.7, 0], [7.1, -7.6], [3.8, -7.6]], mix(P.sky, P.white, 0.6)) + ln(4.7, -6.6, 4.9, -1.2, 0.7, P.white) + ln(4.15, -0.9, 6.75, -0.9, 0.5, undefined, 0.5)
      + circle(2.4, -6, 0.6, P.white, { sw: 0.6 }) + circle(3.1, -6.5, 0.4, P.white, { sw: 0.5 }) + circle(2.1, -6.9, 0.35, P.white, { sw: 0.5 }),
  },
  sponge: {
    w: 8.4, h: 5.8, grip: [0, -2],
    draw: () => rect(-3.8, -3, 7.6, 3, P.yellow, { rx: 0.6 })
      + [[-2.6, -1.9, 0.4], [-1.2, -1, 0.3], [0.2, -2, 0.42], [1.6, -1.1, 0.3], [2.8, -2, 0.36], [-0.4, -0.7, 0.24], [2.4, -0.7, 0.24], [-2.8, -0.7, 0.26]].map(([x, y, r]) => circle(x, y, r, mix(P.yellow, P.wood, 0.6), { sw: 0 })).join('')
      + rect(-3.8, -4.3, 7.6, 1.5, P.green, { rx: 0.5 }) + rep(7, i => ln(-3.2 + i, -3.9, -2.8 + i, -3.2, 0.4, undefined, 0.5))
      + circle(3.1, -4.9, 0.7, P.white, { sw: 0.6 }) + circle(4, -4.4, 0.45, P.white, { sw: 0.5 }) + circle(2.4, -5.4, 0.4, P.white, { sw: 0.5 }),
  },
  lunchbox: {
    w: 13, h: 12, grip: [0, -11.3],
    draw: () => capsule([[-2.6, -9], [-2.6, -11.3], [2.6, -11.3], [2.6, -9]], 1, P.dark) + rect(-6.4, -9, 12.8, 9, P.teal, { rx: 1.4 })
      + ln(-6.4, -5.6, 6.4, -5.6, 1) + rect(-4.4, -6.6, 1.6, 2.1, P.steel, { sw: 0.8, rx: 0.3 }) + rect(2.8, -6.6, 1.6, 2.1, P.steel, { sw: 0.8, rx: 0.3 })
      + rect(-2.2, -8.3, 4.4, 1.6, P.white, { sw: 0.6 }) + path('M-1.6 -7.4Q-1 -8 -0.4 -7.4Q0.2 -6.9 0.8 -7.5L1.6 -7.4', 'none', { sw: 0.5, stroke: P.blue })
      + circle(0, -2.7, 1.5, P.red, { sw: 0.8 }) + path('M0 -4.1Q0.4 -5 1.2 -4.9Q0.9 -4.2 0 -4.1', P.green, { sw: 0.5 }) + ln(-5.6, -4.6, -5.6, -1.4, 0.6, P.white, 0.5),
  },

  // ---- bags -------------------------------------------------------------
  groceries: {
    w: 13, h: 19, grip: [0, -18],
    draw: () => path('M-3.5 -12Q0 -21 3.5 -12', 'none', { sw: 1.2 })
      + path('M-4 -12L-3 -15.5L-0.5 -12', P.green, { sw: 0.8 }) + circle(2.6, -12.4, 1.9, P.orange, { sw: 0.8 })
      + path('M-6 -12L6 -12L6.5 -1Q6.5 0 5.5 0L-5.5 0Q-6.5 0 -6.5 -1Z', P.white)
      + path('M-4.6 -11.6Q-4.2 -8 -5.4 -4M4.4 -11.6Q4.2 -9 5 -6', 'none', { sw: 0.5, op: 0.4 })
      + text(0, -6.6, 'THANK YOU', { size: 1.9, fill: P.red }) + text(0, -4.4, 'THANK YOU', { size: 1.9, fill: P.red }) + text(0, -2.2, 'THANK YOU', { size: 1.9, fill: P.red }),
  },
  tote: {
    w: 16, h: 22, grip: [0, -21],
    draw: () => {
      const bread = mix(P.wood, P.sand, 0.45);
      return capsule([[3, -12], [5.2, -18.6]], 2.2, bread) + ln(3.6, -14.6, 4.8, -15.2, 0.6) + ln(4.2, -16.6, 5.4, -17.2, 0.6)
        + poly([[-4.6, -12], [-5.8, -18.4], [-4, -15.4], [-3.4, -19], [-2, -12]], P.green, { sw: 1 })
        + capsule(arc(0.4, -12.6, 3.6, 8, 180, 360, 10), 1, mix(P.navy, INK, 0.3)) + rect(-7, -13, 14, 13, P.cream, { rx: 0.5 })
        + ln(-7, -11.8, 7, -11.8, 0.5, undefined, 0.5, '0.8 0.6') + capsule([[-3.6, -11], ...arc(0, -12.4, 3.6, 8.6, 180, 360, 10), [3.6, -11]], 1.1, P.navy)
        + circle(0, -5.4, 2.6, P.rust, { sw: 0.8 }) + path('M-1.6 -5.4Q0 -7.6 1.6 -5.4Q0 -3.2 -1.6 -5.4', P.cream, { sw: 0.5 })
        + text(0, -1, 'GREENMARKET DAY', { size: 1.15 });
    },
  },
  backpack: {
    w: 17.4, h: 21.6, grip: [0, -21],
    draw: () => capsule(arc(0, -19.4, 1.8, 2, 180, 360, 6), 0.8, P.dark) + capsule([[-6, -17], [-8, -10], [-6.6, -3]], 1.4, P.dark)
      + rect(6.2, -9.6, 1.4, 2.8, P.sky, { sw: 0.8, rx: 0.4 }) + rect(5.8, -7, 2, 5.6, mix(P.navy, INK, 0.3), { rx: 0.6, sw: 1 })
      + rect(-6.6, -19.6, 13.2, 19.6, P.navy, { rx: 4.5 }) + path('M-5.2 -11.4Q-5.4 -18 0 -18Q5.4 -18 5.2 -11.4', 'none', { sw: 0.8, dash: '0.7 0.5', stroke: P.gray })
      + rect(-4.6, -9.6, 9.2, 8, mix(P.navy, P.white, 0.2), { rx: 1.6, sw: 1.2 }) + ln(-3.6, -7.8, 3.6, -7.8, 0.8, P.gray)
      + rect(3, -7.9, 0.5, 1.5, P.red, { sw: 0.5 }) + rect(4.9, -12.4, 0.5, 1.5, P.red, { sw: 0.5 }) + rect(-1.4, -3.6, 2.8, 0.9, P.gray, { sw: 0.5 })
      + circle(-3, -14.6, 0.9, P.yellow, { sw: 0.6 }),
  },
  laundrybag: {
    w: 22, h: 31, grip: [0, -30],
    draw: () => {
      const lb = mix(P.blue, P.white, 0.45);
      return capsule([[-0.8, -25.4], ...arc(0, -28.4, 2, 2.2, 150, 390, 8), [0.8, -25.4]], 0.6, P.white)
        + poly([[-2, -24.4], [-4.4, -27.6], [-2.2, -26.8], [-1, -28.4], [0.4, -26.8], [1.8, -28.2], [2.6, -26.6], [4.4, -27.2], [2, -24.4]], lb)
        + path('M-8.5 0Q-11.5 -9 -8.5 -17Q-6.5 -23 -2 -24.4L2 -24.4Q7 -23 9 -16Q11.5 -8 8.5 0Z', lb) + ln(-2.2, -24.4, 2.2, -24.4, 1.6, P.white)
        + path('M-1 -23.6Q-3 -19 -6 -16M0.4 -23.6Q1 -18 0 -13M1.6 -23.6Q5 -20 6.4 -14M-9.4 -8Q-5 -6 -4 -1.6M5 -1Q6 -5 9.8 -7', 'none', { sw: 0.8, op: 0.5 })
        + rot(-8, 4, -9, rect(2.4, -10.4, 3.6, 2.6, P.pink, { sw: 0.7 }) + text(4.2, -8.5, '14', { size: 1.7, weight: 'bold' }) + circle(2.9, -9.9, 0.25, P.steel, { sw: 0.3 }));
    },
  },
  basket: {
    w: 25, h: 18, grip: [0, -10.8],
    draw: () => {
      const b = mix(P.white, P.sky, 0.35), slot = mix(b, INK, 0.5);
      return path('M-10 -11Q-9 -16.4 -3.6 -15.2L-1 -11Z', P.mustard) + path('M-4.6 -11Q-3.6 -18.4 2.6 -16.8Q5.4 -15 4.8 -11Z', P.red) + path('M2 -11Q4 -16 9 -14.8Q10.6 -13 10 -11Z', P.teal)
        + path('M-7.6 -14.6Q-6 -13 -5.6 -11.4M-1.6 -16.6Q0 -14 -0.4 -11.6M6.4 -14.6Q6.8 -13 6.2 -11.6', 'none', { sw: 0.6, op: 0.5 })
        + poly([[-9, 0], [9, 0], [11, -10.4], [-11, -10.4]], b)
        + rep(18, i => rect(-8.6 + (i % 9) * 2.05, -8.8 + Math.floor(i / 9) * 3.9, 0.9, 2.7, slot, { sw: 0, rx: 0.4 }))
        + ln(-9.2, -1, 9.2, -1, 0.5, undefined, 0.5) + rect(-11.8, -11.9, 23.6, 2, b, { rx: 1 })
        + capsule([[5.6, -11.9], [5.6, -7.4], [4.2, -6.4]], 1.5, P.white) + ln(4.9, -10.2, 6.3, -10.2, 0.8, P.red) + ln(4.9, -9.2, 6.3, -9.2, 0.8, P.red);
    },
  },
  detergent: {
    w: 12, h: 15.6, grip: [5.2, -7.4],
    draw: () => capsule([[1.6, -11], [5.2, -9.8], [5.2, -5], [3, -4]], 1.5, P.orange)
      + path('M-4 0L2.6 0Q3.6 0 3.6 -1L3.6 -9.4Q3.6 -11.4 1.6 -12L1.2 -13.4L-2.4 -13.4L-2.6 -12Q-5 -11.2 -5 -9L-5 -1Q-5 0 -4 0Z', P.orange)
      + rect(-2.8, -15.6, 4.4, 2.4, P.blue, { rx: 0.4 }) + rep(4, i => ln(-2 + i * 0.95, -15.2, -2 + i * 0.95, -13.6, 0.4))
      + ellipse(-0.7, -5.4, 3.5, 3.1, P.white, { sw: 0.8 }) + text(-0.7, -4.9, 'SUDS', { size: 2, fill: P.blue, weight: 'bold' })
      + path('M-2.8 -3.8Q-0.6 -2.8 1.6 -4', 'none', { sw: 0.8, stroke: P.red }) + circle(1.4, -7.2, 0.4, P.sky, { sw: 0.4 }) + circle(-2.4, -7, 0.3, P.sky, { sw: 0.4 })
      + ln(-4.2, -9.4, -4.2, -2, 0.7, P.white, 0.5),
  },
  trashbag: {
    w: 20, h: 27, grip: [0, -25],
    draw: () => poly([[-1.6, -21], [-5, -25.4], [-2.4, -24.6], [-1.4, -26.6], [0.4, -24.4], [2.6, -26.4], [3, -24.2], [5.2, -24.6], [1.6, -21]], P.dark)
      + path('M-7.5 0Q-11 -8 -8.5 -15Q-6.5 -20 -1.6 -21L1.6 -21Q7 -20 9 -14Q11 -7 7.5 0Z', P.dark)
      + path('M-1 -20Q-4 -15 -7 -12M1 -20Q3.6 -14 2.6 -8M-8.8 -6Q-5 -5 -3.6 -1M6 -1Q6.6 -6 9.4 -8M-2 -9Q-1 -5 -2.4 -2', 'none', { sw: 0.8, stroke: P.gray, op: 0.7 })
      + path('M5 -17Q7.2 -14 7.6 -11', 'none', { sw: 1.2, stroke: P.white, op: 0.5 }) + path('M2 -21.2Q4.8 -21 5.2 -18.4', 'none', { sw: 1.2, stroke: P.red })
      + ln(-2, -21.2, 2, -21.2, 1.8, P.red),
  },

  // ---- wheels -----------------------------------------------------------
  cart: {
    w: 24, h: 46, grip: [-10, -44], ground: true,
    draw: () => path('M-10 -44L-7 -44L-7 -4', 'none', { sw: 1.6 }) + circle(7, -2.4, 2.4, P.dark, { sw: 1 })
      + path('M-3 -34L-2 -38L1 -34', P.green, { sw: 0.8 }) + circle(5, -35, 2.2, P.orange, { sw: 0.8 })
      + rect(-7, -34, 17, 28, P.white, { rx: 1, sw: 0, op: 0.55 }) + rect(-5, -30, 8, 10, P.sand, { sw: 0.8, rx: 0.6 }) + rect(1, -22, 7, 14, P.sky, { sw: 0.8, rx: 0.6 })
      + rep(6, i => ln(-4.2 + i * 2.8, -34, -4.2 + i * 2.8, -6, 0.6, undefined, 0.6)) + rep(6, i => ln(-7, -30 + i * 4.4, 10, -30 + i * 4.4, 0.6, undefined, 0.6))
      + rect(-7, -34, 17, 28, 'none', { rx: 1 }) + circle(-6, -3.6, 3.6, P.dark) + circle(-6, -3.6, 1.1, P.gray, { sw: 0 }) + ln(9, -6, 8, -3, 1.4)
      + capsule([[-10.4, -44], [-8, -44]], 1.2, P.dark),
  },
  stroller: {
    w: 42, h: 62, grip: [-19, -57], ground: true,
    draw: () => capsule([[-3, -36.5], [-12, -6]], 1.3, P.steel)
      + poly([[-9, -17], [8, -17], [6, -10], [-9, -10]], mix(P.dark, P.gray, 0.5), { sw: 1 }) + rect(-6, -15.4, 6, 4.6, P.mustard, { sw: 0.8, rx: 0.8 })
      + rep(5, i => ln(-6.4 + i * 3.2, -17, -6.6 + i * 2.9, -10, 0.5, undefined, 0.5)) + ln(-9, -13.5, 7, -13.5, 0.5, undefined, 0.5)
      + poly([[-6, -42], [3, -25], [13, -24], [13.6, -20.6], [0, -20.6], [-9, -38]], P.teal) + path('M-4 -37Q0 -30 4 -25.6L11 -25', 'none', { sw: 0.6, op: 0.45 })
      + path('M-2.4 -31Q3 -34 8 -30L10.6 -24.6L2 -25Z', P.pink, { sw: 0.9 }) + capsule([[13, -22.6], [15, -14.6]], 1.8, P.teal)
      + capsule([[2.4, -34.4], [10.6, -32], [12, -24.6]], 0.9, P.dark)
      + path('M-4 -42L-11 -54.1A14 14 0 0 1 9.2 -46.8Z', P.teal) + ln(-4, -42, 0.8, -55.2, 0.6, undefined, 0.6) + ln(-4, -42, 6, -52, 0.6, undefined, 0.6)
      + path('M-11 -54.1A14 14 0 0 1 9.2 -46.8', 'none', { sw: 2.2, stroke: P.white, op: 0.55 })
      + ln(-17.6, -56.8, -18.6, -50.4, 0.8) + ln(-14.6, -56.6, -13.8, -50.4, 0.8) + rect(-19.6, -50.6, 7, 8.4, P.mustard, { rx: 1, sw: 1.2 }) + ln(-19.6, -48.4, -12.6, -48.4, 0.5)
      + capsule([[13.4, -7], [-14, -56.8], [-19, -57]], 1.3, P.steel) + capsule([[-19.5, -57], [-15.6, -57.2]], 2, P.dark)
      + circle(-12, -5, 5, P.dark) + circle(-12, -5, 1.7, P.gray, { sw: 0.8 }) + circle(14, -4, 4, P.dark) + circle(14, -4, 1.4, P.gray, { sw: 0.8 })
      + circle(-4, -42, 0.9, P.dark, { sw: 0.6 }),
  },
  suitcase: {
    w: 17, h: 50, grip: [-7, -49], ground: true,
    draw: () => capsule([[-6.4, -33], [-6.4, -48]], 0.5, P.steel) + capsule([[-3.8, -33], [-3.8, -48]], 0.5, P.steel) + capsule([[-8, -48.6], [-2.2, -48.6]], 1.5, P.dark)
      + capsule([[-0.4, -34], [-0.4, -35.6], [4, -35.6], [4, -34]], 0.8, P.dark) + rect(-6.9, -3.6, 3.4, 2.4, P.dark, { sw: 0.8, rx: 0.4 }) + rect(3.5, -3.6, 3.4, 2.4, P.dark, { sw: 0.8, rx: 0.4 })
      + circle(-5.2, -1.6, 1.6, P.dark, { sw: 1 }) + circle(5.2, -1.6, 1.6, P.dark, { sw: 1 }) + circle(-5.2, -1.6, 0.5, P.gray, { sw: 0 }) + circle(5.2, -1.6, 0.5, P.gray, { sw: 0 })
      + rect(-7.5, -34, 15, 31, P.teal, { rx: 2.6 }) + rep(4, i => ln(-5.1 + i * 3.4, -32, -5.1 + i * 3.4, -5, 0.7, undefined, 0.35))
      + rect(-6.4, -32.9, 12.8, 28.8, 'none', { rx: 1.8, sw: 0.6, dash: '0.8 0.6', stroke: P.white }) + rect(6.6, -20, 1, 2.6, P.steel, { sw: 0.6, rx: 0.3 })
      + rot(-12, -1.6, -13, rect(-4.2, -15, 5.2, 4, P.mustard, { sw: 0.7, rx: 0.4 }) + ln(-3.6, -13.6, 0.4, -13.6, 0.6, P.red) + ln(-3.6, -12.6, -0.6, -12.6, 0.6))
      + ln(3.4, -35.2, 4.6, -31.6, 0.6) + rot(14, 4.6, -31.6, rect(3.3, -31.6, 2.6, 3.8, P.white, { sw: 0.7, rx: 0.3 }) + ln(3.8, -29.8, 5.4, -29.8, 0.4) + ln(3.8, -29, 5, -29, 0.4)),
  },
  handtruck: {
    w: 30, h: 58, grip: [-14, -56], ground: true,
    draw: () => rect(-9, -1.4, 22, 1.4, P.steel, { rx: 0.3 })
      + rect(-6.6, -19.4, 18, 18, K) + rect(-6.6, -12, 18, 1.6, P.cream, { sw: 0.5 }) + rect(4.4, -18, 5.6, 4.4, P.white, { sw: 0.7 }) + barcode(5, -17.2, 4.4, 1.6, 8) + ln(5, -14.6, 8.6, -14.6, 0.4)
      + path('M-4 -3.4V-7.4M-5 -6.4L-4 -7.4L-3 -6.4M-1.4 -3.4V-7.4M-2.4 -6.4L-1.4 -7.4L-0.4 -6.4M-5.2 -2.8H-0.2', 'none', { sw: 0.8 })
      + rect(-5.8, -33.4, 14.6, 14, mix(K, P.white, 0.14)) + rect(-5.8, -29.6, 14.6, 1.6, P.cream, { sw: 0.5 }) + text(1.5, -22.6, 'FRAGILE', { size: 2.4, fill: P.red, weight: 'bold' })
      + path('M-8.9 -38L8.8 -33.6L12.4 -1.6', 'none', { sw: 1.3, stroke: P.blue }) + circle(-8.9, -38, 0.6, P.steel, { sw: 0.5 })
      + capsule([[-8, -4], [-9.6, -52], [-11, -55.4], [-14.4, -56.4]], 1.4, P.red) + capsule([[-11.8, -55.7], [-14.4, -56.4]], 2.1, P.dark)
      + rect(-10.2, -22, 2.2, 1.2, P.red, { sw: 0.8 }) + rect(-10.6, -41, 2.2, 1.2, P.red, { sw: 0.8 })
      + circle(-10, -5, 5, P.dark) + circle(-10, -5, 2, P.gray, { sw: 0.8 }) + circle(-10, -5, 0.6, P.dark, { sw: 0 }),
  },

  // ---- long things ------------------------------------------------------
  umbrella: {
    w: 50, h: 68, grip: [0, -3],
    draw: () => capsule([[0, -4], [0, -53]], 0.5, P.steel) + rect(-0.8, -50, 1.6, 1.8, P.dark, { sw: 0.7, rx: 0.3 })
      + rect(-0.45, -68, 0.9, 2.6, P.steel, { sw: 0.8, rx: 0.3 })
      + path('M-25 -52Q-23 -66 0 -66Q23 -66 25 -52Q18.75 -55.5 12.5 -52Q6.25 -55.5 0 -52Q-6.25 -55.5 -12.5 -52Q-18.75 -55.5 -25 -52Z', P.navy)
      + path('M0 -66Q-9 -62 -12.5 -52M0 -66Q9 -62 12.5 -52M0 -66L0 -52', 'none', { sw: 0.8, stroke: P.steel, op: 0.8 })
      + path('M-20 -57Q-14 -63.4 -5 -64.6', 'none', { sw: 1, stroke: P.white, op: 0.35 })
      + [-25, -12.5, 0, 12.5, 25].map(x => circle(x, -51.8, 0.5, P.steel, { sw: 0.5 })).join('')
      + capsule([[0, -6.4], [0, -1.6], [-0.8, -0.6], [-2, -0.5], [-2.8, -1.4], [-2.8, -2.8]], 1.2, P.woodDark),
  },
  broom: {
    w: 13, h: 85, grip: [0, -48],
    draw: () => longHandle(-84, -15, P.wood) + rect(-0.95, -85, 1.9, 2.4, P.red, { rx: 0.7, sw: 1 })
      + path('M-1.4 -15L1.4 -15Q4 -12 6 0L-6 0Q-4 -12 -1.4 -15Z', P.mustard) + rep(8, i => ln(-3.4 + i * 0.97, -5.6, -4.9 + i * 1.4, -0.4, 0.5, undefined, 0.5))
      + rect(-1.6, -16.4, 3.2, 2, P.steel, { sw: 0.9 }) + ln(-3.3, -9.4, 3.3, -9.4, 1, P.red) + ln(-3.9, -7.4, 3.9, -7.4, 1, P.red) + ln(-2.6, -11.6, 2.6, -11.6, 1, P.red),
  },
  mop: {
    w: 15, h: 85, grip: [0, -48],
    draw: () => longHandle(-84, -13, P.steel, 1.1) + capsule([[0, -84.4], [0, -72]], 1.7, P.blue)
      + [0, 8, 1, 7, 2, 6, 3, 5, 4].map(i => { const x = -3.2 + i * 0.8; return capsule([[x, -11.8], [x * 1.5 + (i % 2 ? 0.6 : -0.6), -6], [x * 2.1, -0.7]], 1, mix(P.white, P.gray, i % 2 ? 0.2 : 0.45)); }).join('')
      + rect(-3.8, -14.6, 7.6, 2.8, P.blue, { rx: 0.6 }) + circle(2.4, -13.2, 0.7, P.steel, { sw: 0.6 }) + ln(-3, -13.2, 1, -13.2, 0.5, P.white, 0.6),
  },
  shovel: {
    w: 18, h: 86, grip: [0, -48],
    draw: () => longHandle(-78, -17, P.wood) + capsule([[0, -78], [-3, -80], [-3, -85], [3, -85], [3, -80], [0, -78]], 1.2, P.dark)
      + path('M-7.5 -17L7.5 -17L8.6 -1Q8.6 0 7.6 0L-7.6 0Q-8.6 0 -8.6 -1Z', P.blue) + rep(5, i => ln(-5 + i * 2.5, -15.6, -5.6 + i * 2.8, -2.4, 0.7, undefined, 0.45))
      + rect(-8.6, -1.7, 17.2, 1.7, P.steel, { sw: 1, rx: 0.4 }) + rect(-1.5, -19.4, 3, 3.4, P.dark, { sw: 1, rx: 0.4 })
      + path('M-8.5 -1.7Q-7 -5.6 -4 -4Q-2 -5 -1 -1.7Z', P.white, { sw: 0.8 }),
  },
  cane: {
    w: 8, h: 49, grip: [-2.6, -48.4],
    draw: () => capsule([[0, -1.5], [0, -44], [-0.6, -46.6], [-2.2, -48], [-4.2, -48], [-5.6, -46.6], [-5.8, -44.6]], 1.3, P.woodDark)
      + rect(-1.05, -2.2, 2.1, 2.2, P.dark, { rx: 0.5, sw: 1 }) + rect(-0.8, -41.4, 1.6, 1.1, P.mustard, { sw: 0.6 })
      + ln(-0.2, -38, -0.2, -6, 0.5, P.wood, 0.7) + path('M0.6 -41Q2.6 -38 1.4 -35Q0.8 -34 0.6 -36', 'none', { sw: 0.7 }),
  },
  lamp: {
    w: 22, h: 76, grip: [0, -40],
    draw: () => path('M5.4 -0.8Q8.4 -1.4 9.6 -0.5', 'none', { sw: 0.9 }) + rect(9.4, -1.1, 1.6, 1.1, P.dark, { sw: 0.6, rx: 0.2 })
      + path('M-3.2 -1.6Q0 -4.2 3.2 -1.6Z', P.dark) + rect(-6, -1.6, 12, 1.6, P.dark, { rx: 0.8 })
      + capsule([[0, -3], [0, -58.5]], 0.9, P.mustard) + rect(-0.95, -32, 1.9, 1.7, P.dark, { sw: 0.7, rx: 0.3 })
      + ln(3, -58, 3, -52.2, 0.6) + circle(3, -51.6, 0.6, P.mustard, { sw: 0.6 })
      + poly([[-5.5, -74], [5.5, -74], [10.5, -58], [-10.5, -58]], P.cream) + rep(7, i => ln(-4.1 + i * 1.37, -73.6, -7.8 + i * 2.6, -58.4, 0.5, undefined, 0.3))
      + ln(-10.1, -59.3, 10.1, -59.3, 1, P.rust) + ln(-5.9, -72.8, 5.9, -72.8, 1, P.rust) + circle(0, -75, 0.85, P.mustard, { sw: 0.8 }),
  },

  // ---- cleaning, tools --------------------------------------------------
  bucket: {
    w: 17, h: 18, grip: [0, -17.4],
    draw: () => capsule(arc(0, -11.4, 7, 6, 180, 360, 12), 0.5, P.steel) + capsule([[-1.7, -17.35], [1.7, -17.35]], 1.3, P.white)
      + poly([[-5.6, 0], [5.6, 0], [7.2, -11], [-7.2, -11]], P.yellow) + ln(-6.6, -8.4, 6.6, -8.4, 0.6, undefined, 0.5) + ln(-5.8, -1.2, 5.8, -1.2, 0.6, undefined, 0.5)
      + rect(-7.8, -12.2, 15.6, 1.7, P.yellow, { rx: 0.8 }) + circle(-7, -11.4, 0.7, P.steel, { sw: 0.6 }) + circle(7, -11.4, 0.7, P.steel, { sw: 0.6 })
      + poly([[0, -7.4], [2.2, -3.4], [-2.2, -3.4]], P.white, { sw: 0.9 }) + text(0, -3.9, '!', { size: 2.6, weight: 'bold' }) + ln(-5.2, -9.6, -4.6, -2.4, 0.9, P.white, 0.6),
  },
  toolbox: {
    w: 22, h: 14.6, grip: [0, -13.6],
    draw: () => capsule([[-4, -11], [-4, -13.6], [4, -13.6], [4, -11]], 1.2, P.dark) + rect(-10, -8, 20, 8, P.red, { rx: 0.8 })
      + poly([[-10, -8], [10, -8], [8.6, -11.2], [-8.6, -11.2]], mix(P.red, INK, 0.2)) + rect(-10.3, -8.6, 20.6, 1.2, P.red, { rx: 0.4, sw: 1.2 })
      + rect(-7, -9.2, 2, 3.4, P.steel, { sw: 0.8, rx: 0.3 }) + rect(5, -9.2, 2, 3.4, P.steel, { sw: 0.8, rx: 0.3 }) + rect(-1.1, -9, 2.2, 2.4, P.steel, { sw: 0.8, rx: 0.3 }) + circle(0, -7.6, 0.4, INK, { sw: 0 })
      + ln(-9, -4, 9, -4, 0.6, undefined, 0.45) + ln(-9, -2.4, 9, -2.4, 0.6, undefined, 0.45) + ln(-8.6, -5.8, -8.6, -1, 0.9, P.white, 0.4)
      + path('M4.4 -1L6.4 -1.8M2.4 -0.8L3.4 -1.2', 'none', { sw: 0.6, stroke: P.steel }),
  },

  // ---- home -------------------------------------------------------------
  plant: {
    w: 17, h: 32, grip: [0, -5],
    draw: () => leaf(-3.4, 2.4, -7.6, -19) + leaf(3.4, 2.4, 7.8, -20) + leaf(-1.4, 2.8, -3, -31.4) + leaf(1.6, 2.8, 3.4, -28.6) + leaf(-2.6, 2.6, -6.4, -25.4) + leaf(2.6, 2.6, 6.6, -26)
      + leaf(0, 2.4, 0.6, -22) + poly([[-4.2, 0], [4.2, 0], [5.2, -8], [-5.2, -8]], P.rust) + rect(-5.8, -9.8, 11.6, 2.2, P.rust, { rx: 0.5 })
      + rect(-5.4, -0.9, 10.8, 0.9, mix(P.rust, INK, 0.2), { rx: 0.4, sw: 1 }) + ln(-3.8, -6.6, -3.4, -2, 0.9, P.white, 0.4)
      + path('M1 -5.4Q2.4 -4 3.8 -5.6', 'none', { sw: 0.6, stroke: P.white, op: 0.6 }),
  },
  flowers: {
    w: 17, h: 25, grip: [0, -5],
    draw: () => ln(-0.8, -3.6, -1.3, 0, 1.3, P.green) + ln(0, -3.6, 0.1, 0, 1.3, P.green) + ln(0.8, -3.6, 1.4, -0.2, 1.3, P.green)
      + poly([[-7.4, -16.6], [-5, -21], [0, -17.6], [5.6, -21.4], [7.4, -16.6]], mix(P.white, P.sand, 0.5))
      + poly([[-5.4, -17], [-8, -21.4], [-3.6, -19]], P.green, { sw: 0.9 }) + poly([[5.4, -17.4], [8.2, -20.6], [4, -19.6]], P.green, { sw: 0.9 }) + poly([[-1, -20], [-1.6, -24.4], [0.8, -21]], P.green, { sw: 0.9 })
      + poly([[-1.6, -3], [1.6, -3], [7.4, -16.6], [-7.4, -16.6]], P.white) + poly([[-1.6, -3], [1.6, -3], [7.4, -16.6], [0.6, -12.4]], mix(P.white, P.pink, 0.6))
      + ln(-2.3, -4.8, 2.3, -4.8, 1.2, P.rust) + circle(-2.8, -10.4, 1.6, P.orange, { sw: 0.7 }) + text(-2.8, -9.8, '$8', { size: 1.6, weight: 'bold' })
      + bloom(-3.8, -18.6, 2.4, P.rose) + bloom(3.6, -19, 2.4, P.red) + bloom(0, -17.4, 2.1, P.yellow)
      + rep(8, i => rot(i * 45, 0.4, -21.8, ellipse(0.4, -23.2, 0.55, 1.1, P.white, { sw: 0.6 }))) + circle(0.4, -21.8, 0.75, P.mustard, { sw: 0.6 })
      + circle(6.2, -17.6, 1.2, P.plum, { sw: 0.8 }) + circle(-6.4, -16.8, 1.2, P.plum, { sw: 0.8 })
      + [[-1.8, -20.6], [2, -16.4], [-5.6, -20.4], [5.8, -21.4], [3, -22.4]].map(([x, y]) => circle(x, y, 0.45, P.white, { sw: 0.5 })).join(''),
  },
  candle: {
    w: 5.6, h: 14.6, grip: [0, -6],
    draw: () => {
      const gl = mix(P.sky, P.white, 0.7);
      return rect(-2.4, -14, 4.8, 14, gl, { rx: 0.5 }) + rect(-2, -10.6, 4, 10, P.red, { sw: 0.7, rx: 0.3 }) + ellipse(0, -10.6, 2, 0.4, mix(P.red, P.white, 0.3), { sw: 0.6 })
        + ellipse(0, -14, 2.4, 0.5, gl, { sw: 1 }) + ln(0, -10.6, 0, -11.5, 0.8) + path('M0 -13.7Q-1.1 -12.4 0 -11.4Q1.1 -12.4 0 -13.7Z', P.glow, { sw: 0.8 })
        + ln(-1.5, -9.6, -1.5, -1.6, 0.8, P.white, 0.6) + rect(-2.4, -1, 4.8, 1, gl, { sw: 0.8, rx: 0.4 });
    },
  },
  beads: {
    w: 10, h: 17, grip: [0, -16.4],
    draw: () => ellipse(0, -11, 4, 5.4, 'none', { sw: 0.6 }) + ln(0, -5.6, 0, -2.8, 0.6)
      + arc(0, -11, 4, 5.4, 90, 450, 24).slice(1).map(([x, y], i) => circle(x, y, 0.62, (i + 1) % 8 === 0 ? P.red : P.woodDark, { sw: 0.6 })).join('')
      + circle(0, -4.6, 0.85, P.red, { sw: 0.7 }) + circle(0, -3.3, 0.5, P.woodDark, { sw: 0.5 })
      + poly([[-0.5, -2.8], [0.5, -2.8], [1.2, 0], [-1.2, 0]], P.red, { sw: 0.9 }) + ln(-0.6, -2.2, 0.6, -2.2, 0.6, P.mustard) + ln(-0.3, -1.8, -0.5, -0.2, 0.4) + ln(0.3, -1.8, 0.5, -0.2, 0.4),
  },
  lottery: {
    w: 7.6, h: 10.6, grip: [0, -3],
    draw: () => rect(-3.8, -10.6, 7.6, 10.6, P.yellow, { rx: 0.3 }) + rect(-3.8, -10.3, 7.6, 2.3, P.red, { sw: 0 }) + text(0, -8.6, 'LUCKY 7s', { size: 1.7, fill: P.white, weight: 'bold' })
      + text(0, -6.9, 'WIN UP TO $500', { size: 0.85, weight: 'bold' })
      + rep(6, i => {
        const x = -3.1 + (i % 3) * 2.15, y = -6.3 + Math.floor(i / 3) * 2.15, open = { 0: '7', 1: '$2', 4: '7' }[i];
        return open ? rect(x, y, 1.9, 1.9, P.white, { sw: 0.6 }) + text(x + 0.95, y + 1.4, open, { size: 1.3, weight: 'bold', fill: P.red })
          : rect(x, y, 1.9, 1.9, P.gray, { sw: 0.6 }) + path(`M${x + 0.3} ${y + 1.3}L${x + 0.8} ${y + 0.5}L${x + 1.1} ${y + 1.4}L${x + 1.6} ${y + 0.6}`, 'none', { sw: 0.4, op: 0.6 });
      }) + barcode(-3, -1.7, 3.4, 1.2, 9) + text(3.2, -0.75, 'No. 0412', { size: 0.7, anchor: 'end' }) + rect(-3.8, -10.6, 7.6, 10.6, 'none', { rx: 0.3 })
      + circle(-3.3, -2.3, 0.14, P.dark, { sw: 0 }) + circle(1.6, -2.1, 0.14, P.dark, { sw: 0 }),
  },
  dominoes: {
    w: 13, h: 8, grip: [0, -3],
    draw: () => domino(-4.3, -3.8, true, 5, 3) + domino(2, -1.9, false, 6, 4) + rot(-9, 2.4, -5.7, domino(2.4, -5.75, false, 2, 1)),
  },
  ball: {
    w: 14, h: 14, grip: [0, -7],
    draw: () => circle(0, -7, 7, P.orange) + ln(0, -14, 0, 0, 1) + ln(-7, -7, 7, -7, 1)
      + path('M-4.9 -12Q-1.6 -7 -4.9 -2M4.9 -12Q1.6 -7 4.9 -2', 'none', { sw: 1 }) + path('M-4.4 -10.6Q-2.6 -12.6 -0.8 -12.9', 'none', { sw: 1, stroke: P.white, op: 0.5 }),
  },
  ac: {
    w: 25, h: 14.6, grip: [0, -8],
    draw: () => capsule([[11, -2.6], [12.4, -2.3], [12.6, -0.9]], 0.5, P.dark) + rect(11.9, -1, 1.5, 1, P.dark, { sw: 0.6, rx: 0.2 })
      + rect(-9, -0.6, 3, 0.6, P.dark, { sw: 0.6 }) + rect(6, -0.6, 3, 0.6, P.dark, { sw: 0.6 }) + rect(-11, -14.6, 22, 14, P.cream, { rx: 1 })
      + rect(-9.8, -13.4, 14, 8.6, mix(P.cream, P.gray, 0.45), { sw: 0.8, rx: 0.3 }) + rep(7, i => ln(-9.4, -12.4 + i * 1.1, 3.8, -12.4 + i * 1.1, 0.7)) + ln(-2.8, -13.4, -2.8, -4.8, 0.7)
      + rect(5.2, -13.4, 4.8, 8.6, P.sand, { sw: 0.8, rx: 0.3 }) + rect(5.9, -12.7, 3.4, 1.9, INK, { sw: 0, rx: 0.2 }) + text(7.6, -11.2, '72', { size: 1.6, fill: P.glow, weight: 'bold' })
      + circle(6.7, -8.6, 0.95, P.dark, { sw: 0.7 }) + ln(6.7, -8.6, 6.7, -9.4, 0.6, P.white) + circle(8.8, -8.6, 0.95, P.dark, { sw: 0.7 }) + ln(8.8, -8.6, 9.4, -9.1, 0.6, P.white)
      + rect(6, -6.6, 1.2, 0.8, P.gray, { sw: 0.4 }) + rect(8, -6.6, 1.2, 0.8, P.gray, { sw: 0.4 })
      + rect(-9.8, -3.8, 19.8, 2.4, mix(P.cream, P.gray, 0.45), { sw: 0.8, rx: 0.3 }) + rep(16, i => ln(-9.2 + i * 1.24, -3.5, -9.2 + i * 1.24, -1.7, 0.5)),
  },
  fan: {
    w: 21, h: 22.6, grip: [0, -22.3],
    draw: () => capsule([[-2.6, -20.4], [-2.6, -22.3], [2.6, -22.3], [2.6, -20.4]], 0.9, P.dark) + rect(-9, -0.6, 3.4, 0.6, P.dark, { sw: 0.6 }) + rect(5.6, -0.6, 3.4, 0.6, P.dark, { sw: 0.6 })
      + rect(-10, -20.6, 20, 20, P.white, { rx: 1.4 }) + circle(0, -10.6, 8.7, mix(P.sky, P.white, 0.5), { sw: 1.2 })
      + rep(5, i => rot(i * 72, 0, -10.6, path('M0 -10.6Q-3.6 -15 -1.2 -18.2Q3.2 -17.2 2.8 -13.4Z', P.teal, { sw: 0.9 })))
      + circle(0, -10.6, 2.8, 'none', { sw: 0.45 }) + circle(0, -10.6, 4.8, 'none', { sw: 0.45 }) + circle(0, -10.6, 6.8, 'none', { sw: 0.45 })
      + rep(12, i => { const a = i * 30 * Math.PI / 180; return ln(1.7 * Math.cos(a), -10.6 + 1.7 * Math.sin(a), 8.7 * Math.cos(a), -10.6 + 8.7 * Math.sin(a), 0.45); })
      + circle(0, -10.6, 1.7, P.gray, { sw: 1 }) + circle(8.3, -18.9, 0.9, P.dark, { sw: 0.8 }) + ln(8.3, -18.9, 8.8, -19.4, 0.5, P.white),
  },
  chair: {
    w: 26, h: 58, grip: [-11.2, -52],
    draw: () => {
      const W = P.wood, D = P.woodDark;
      return capsule([[11, -4], [11, -29]], 1.6, D) + capsule([[-5, -4], [-6, -57]], 1.6, D) + capsule([[-5.2, -14], [11, -14]], 0.8, D) + capsule([[6, -15], [11, -19]], 0.8, D)
        + poly([[-11.3, -53.6], [-5.9, -57.2], [-5.8, -51.6], [-11.2, -48]], W) + poly([[-11, -41], [-5.6, -44.6], [-5.6, -42], [-11, -38.4]], W)
        + rep(3, i => ln(-9.9 + i * 1.4, -48.8 - i * 0.93, -9.9 + i * 1.4, -39.4 - i * 0.93, 1.5, D))
        + poly([[-10.6, -28], [6, -28], [11, -32], [-5.6, -32]], W) + path('M-6 -30.6L5 -30.6M-7.6 -29.2L4 -29.2', 'none', { sw: 0.5, op: 0.35 })
        + poly([[-10.6, -28], [6, -28], [6, -25.8], [-10.6, -25.8]], mix(W, INK, 0.15)) + poly([[6, -28], [11, -32], [11, -29.8], [6, -25.8]], D)
        + capsule([[-10.2, -11], [6, -11]], 0.8, W) + capsule([[-10, -0.8], [-11.4, -54]], 1.6, W) + capsule([[6, -0.8], [6, -26]], 1.6, W)
        + rot(-4, -2.6, -22, rect(-6.6, -26.6, 8, 5.6, P.white, { sw: 0.8 }) + text(-2.6, -22.6, 'FREE', { size: 3, weight: 'bold' })
          + rect(-3.6, -27.2, 2, 1.1, P.sand, { sw: 0.5, op: 0.9 }));
    },
  },
  shoes: {
    w: 17, h: 6.6, grip: [-5.6, -5.4],
    draw: () => sneaker(7.4, P.red) + sneaker(0, P.red),
  },
  helmet: {
    w: 15.6, h: 10, grip: [-1, -0.6],
    draw: () => ln(-4.6, -3, -1, -0.6, 1, P.dark) + ln(2.2, -3, -1, -0.6, 1, P.dark) + rect(-1.7, -1.1, 1.4, 1, P.dark, { sw: 0.6, rx: 0.2 })
      + path('M6.2 -3.8L8.4 -2.8L6.6 -2.2Z', P.dark, { sw: 1 }) + path('M-7 -2.6Q-7.6 -9.6 0 -9.8Q6.4 -9.6 7.2 -3.6L6.6 -2.4Q0 -3.6 -7 -2.6Z', P.red)
      + rep(4, i => rot(-34 + i * 16, -4.2 + i * 2.7, -6.3, ellipse(-4.2 + i * 2.7, -6.3 - (i === 1 || i === 2 ? 0.5 : 0), 0.7, 1.9, P.dark, { sw: 0.6 })))
      + path('M-6.9 -3.8Q0 -4.9 6.9 -4', 'none', { sw: 0.8, stroke: P.white }) + circle(-6.5, -3.3, 0.7, P.gray, { sw: 0.7 }),
  },
  deliverybag: {
    w: 25, h: 27.6, grip: [0, -27],
    draw: () => capsule([[-10.5, -22], [-13.2, -14], [-10.5, -4]], 1.6, P.dark) + capsule([[-3, -25], [-3, -27], [3, -27], [3, -25]], 1, P.dark)
      + rect(-10.5, -25, 21, 25, P.red, { rx: 1.4 }) + ln(-10.5, -19.4, 10.5, -19.4, 1) + ln(-10, -18.5, 10, -18.5, 0.6, P.white, 0.8, '0.9 0.7')
      + rect(-3, -21.2, 6, 3.8, mix(P.red, INK, 0.3), { rx: 0.6, sw: 1 }) + rect(-6.4, -16.8, 12.8, 6.8, P.white, { sw: 0.8, rx: 0.4 })
      + text(0, -12.4, 'HOT FOOD', { size: 2.4, fill: P.red, weight: 'bold' }) + rect(-10.5, -7.6, 21, 2.2, P.gray, { sw: 0.8 })
      + rep(13, i => ln(-9.6 + i * 1.6, -5.6, -8.6 + i * 1.6, -7.4, 0.5, P.white)) + ln(-9.3, -24.4, -9.3, -0.6, 0.5, undefined, 0.35) + ln(9.3, -24.4, 9.3, -0.6, 0.5, undefined, 0.35)
      + rect(10.5, -14, 1, 3, P.dark, { sw: 0.6, rx: 0.3 }),
  },
  badge: {
    w: 8, h: 21.4, grip: [0, -20.6],
    draw: () => capsule([[-0.3, -8.6], [-2.4, -20.2], ...arc(0, -20.2, 2.4, 0.9, 180, 360, 6), [0.3, -8.6]], 0.8, P.blue)
      + rect(-0.7, -9, 1.4, 2, P.steel, { sw: 0.7, rx: 0.3 }) + rect(-3.2, -7.4, 6.4, 7.4, P.white, { rx: 0.5 }) + rect(-3.2, -7, 6.4, 1.2, P.teal, { sw: 0 })
      + rect(-3.2, -7.4, 6.4, 7.4, 'none', { rx: 0.5 }) + rect(-2.5, -5.3, 2.4, 2.9, P.sky, { sw: 0.6 }) + circle(-1.3, -4.2, 0.6, SKIN[3], { sw: 0.4 })
      + path('M-2.3 -2.4Q-1.3 -4 -0.3 -2.4Z', P.navy, { sw: 0.4 }) + text(1.5, -4.4, 'STAFF', { size: 0.95, weight: 'bold' }) + ln(0.4, -3.6, 2.6, -3.6, 0.45) + ln(0.4, -2.9, 2, -2.9, 0.45)
      + barcode(-2.4, -1.7, 4.8, 1.1, 12),
  },
};
for (const k in PROPS) PROPS[k].cat ||= 'core';
// Category files add the rest of the ~750 objects. Names must be unique across files.
for (const [cat, set] of Object.entries({ food: FOOD, home: HOME, wear: WEAR, work: WORK, street: STREET, leisure: LEISURE })) {
  for (const [k, d] of Object.entries(set)) {
    if (PROPS[k]) { console.warn('duplicate prop', k, cat); continue; }
    PROPS[k] = { ...d, cat: d.cat || cat };
  }
}

// prop(name, x, y, s, { anchor: 'base' | 'grip', flip })
// Places the prop's bottom-centre (or its grip point) at (x,y), scaled by s.
export function prop(name, x, y, s = 1, o = {}) {
  const d = PROPS[name] || PROPS._unknown;
  const [gx, gy] = o.anchor === 'grip' ? d.grip : [0, 0];
  return scaled(x - (o.flip ? -gx : gx) * s, y - gy * s, s, () => d.draw(o), o.flip);
}
