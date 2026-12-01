// props/home.js — objects of the apartment. See dev/STUDIO.md §3 and the header of js/props.js.
// Units: a standing adult is 100 tall. Origin bottom-centre, y negative upward.
// Furniture and big appliances are ground: true. o.color recolours the main body where it makes sense.
import { INK, P, rect, circle, ellipse, path, poly, line, text, capsule, mix, g, rng, SKIN } from '../ink.js';

// ---- helpers ------------------------------------------------------------
const ln = (x1, y1, x2, y2, w = 0.8, stroke, op, dash) => line(x1, y1, x2, y2, { sw: w, stroke, op, dash });
const rep = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
const rot = (deg, cx, cy, inner) => g(inner, { tf: `rotate(${deg} ${cx} ${cy})` });
const mv = (dx, dy, inner) => g(inner, { tf: `translate(${dx} ${dy})` });
const arc = (cx, cy, rx, ry, a0, a1, n = 8) => Array.from({ length: n + 1 }, (_, i) => {
  const a = (a0 + (a1 - a0) * i / n) * Math.PI / 180;
  return [+(cx + rx * Math.cos(a)).toFixed(2), +(cy + ry * Math.sin(a)).toFixed(2)];
});
const C = (o, d) => (o && o.color) || d;
const lite = (c, t = 0.3) => mix(c, P.white, t);
const dim = (c, t = 0.2) => mix(c, INK, t);
const BLK = mix(P.dark, INK, 0.45);           // black plastic, rubber handles
const GLASS = mix(P.sky, P.white, 0.55);
const K = mix(P.wood, P.sand, 0.55);          // cardboard
const shine = (x1, y1, x2, y2, w = 0.8) => ln(x1, y1, x2, y2, w, P.white, 0.6);
const steam = (x, y, s = 1) => path(`M${x} ${y}Q${x - s} ${y - 1.2 * s} ${x} ${y - 2.4 * s}Q${x + 0.8 * s} ${y - 3.4 * s} ${x} ${y - 4.4 * s}`, 'none', { sw: 0.8, op: 0.5 });
const knob = (x, y, r = 0.5, col = P.steel) => circle(x, y, r, col, { sw: 0.6 });
const dots = (pts, r, col = INK) => pts.map(([x, y]) => circle(x, y, r, col, { sw: 0 })).join('');
// a box seen a little from above and to the right: front face (x,y,w,h), depth d
const block = (x, y, w, h, d, col, o = {}) => {
  const dx = d * 0.5, dy = d * 0.4;
  return poly([[x + w, y], [x + w + dx, y - dy], [x + w + dx, y + h - dy], [x + w, y + h]], dim(col, 0.22), { sw: o.sw })
    + poly([[x, y], [x + dx, y - dy], [x + w + dx, y - dy], [x + w, y]], lite(col, 0.22), { sw: o.sw })
    + rect(x, y, w, h, col, { sw: o.sw, rx: o.rx });
};
const drawer = (x, y, w, h, col, n = w > 12 ? 2 : 1) => rect(x, y, w, h, col, { sw: 1, rx: 0.4 })
  + (n === 2 ? knob(x + w * 0.25, y + h / 2, 0.55, P.mustard) + knob(x + w * 0.75, y + h / 2, 0.55, P.mustard) : knob(x + w / 2, y + h / 2, 0.55, P.mustard));
const grain = (x, y, w, h, n = 3, op = 0.3) => rep(n, i => {
  const yy = y + h * (i + 0.6) / (n + 0.4);
  return path(`M${x + w * 0.08} ${yy}Q${x + w * 0.35} ${yy - h * 0.04} ${x + w * 0.55} ${yy}T${x + w * 0.92} ${yy}`, 'none', { sw: 0.5, op });
});
const leg = (pts, w, col) => capsule(pts, w, col);
// tufted cushion with a seam line
const cushion = (x, y, w, h, col, r = 1.6) => rect(x, y, w, h, col, { rx: r }) + ln(x + 1, y + h * 0.35, x + w - 1, y + h * 0.35, 0.4, undefined, 0.3);

// a little potted-plant top: fan of leaves rising from (x,y)
const sprig = (x, y, col = P.green) => rep(5, i => rot(-60 + i * 30, x, y, ellipse(x, y - 2.6, 0.9, 2.6, col, { sw: 0.7 })));
// shoes in profile, toe to the right, sole on y
const shoe = (k, x, y, col) => {
  if (k === 'boot') return path(`M${x - 3} ${y}L${x - 3} ${y - 7.4}L${x - 0.4} ${y - 7.4}L${x - 0.2} ${y - 3}Q${x + 3} ${y - 2.6} ${x + 3.2} ${y - 0.8}L${x + 3.2} ${y}Z`, col, { sw: 1 }) + rect(x - 3.1, y - 0.7, 6.4, 0.7, BLK, { sw: 0.6 });
  if (k === 'heel') return path(`M${x - 3} ${y - 3.2}Q${x - 1} ${y - 3} ${x + 0.4} ${y - 1.6}Q${x + 1.6} ${y - 0.6} ${x + 3.2} ${y - 0.8}L${x + 3.2} ${y}L${x - 0.6} ${y}Q${x - 1.6} ${y - 1.6} ${x - 2.2} ${y - 1.8}L${x - 2.4} ${y}L${x - 3} ${y}Z`, col, { sw: 1 });
  if (k === 'slipper') return path(`M${x - 3} ${y}Q${x - 3.2} ${y - 1.6} ${x - 1.6} ${y - 1.6}L${x + 0.4} ${y - 2.6}Q${x + 3.2} ${y - 2.6} ${x + 3.2} ${y - 0.6}L${x + 3.2} ${y}Z`, col, { sw: 1 }) + path(`M${x + 0.4} ${y - 2.6}Q${x + 0.8} ${y - 1.4} ${x + 0.2} ${y - 0.6}`, 'none', { sw: 0.5, op: 0.5 });
  return path(`M${x - 3.2} ${y}L${x - 3.2} ${y - 2.8}Q${x - 2.8} ${y - 3.6} ${x - 1.6} ${y - 3.2}L${x + 0.8} ${y - 2}Q${x + 3.2} ${y - 1.8} ${x + 3.4} ${y - 0.6}L${x + 3.4} ${y}Z`, col, { sw: 1 })
    + rect(x - 3.3, y - 0.8, 6.8, 0.8, P.white, { sw: 0.7, rx: 0.3 }) + ln(x - 1.4, y - 2.6, x - 0.2, y - 2, 0.4);
};

export default {
  // ---- cookware ---------------------------------------------------------
  'frying-pan': {
    w: 17, h: 5, grip: [6.8, -4.3], label: 'frying pan',
    draw: (o = {}) => {
      const c = C(o, P.dark);
      return path('M-8.4 -3.6L-7.4 -0.8Q-7.2 0 -6.2 0L-0.2 0Q0.8 0 1 -0.8L2 -3.6Z', c)
        + ellipse(-3.2, -3.6, 5.2, 1.5, mix(P.dark, P.gray, 0.3)) + ellipse(-3.2, -3.4, 4.1, 1, 'none', { sw: 0.5, op: 0.5 })
        + shine(-7, -2.6, -6.4, -1, 0.7) + capsule([[1.6, -3.5], [3.2, -3.9], [8.4, -4.6]], 1.4, BLK)
        + circle(2.4, -3.7, 0.3, P.steel, { sw: 0.3 }) + circle(7.7, -4.5, 0.32, P.gray, { sw: 0.3 });
    },
  },
  wok: {
    w: 26, h: 7.4, grip: [9.6, -6.6], label: 'wok',
    draw: (o = {}) => {
      const c = C(o, mix(P.dark, P.steel, 0.35));
      return capsule(arc(-12.6, -5.4, 1.4, 1, 180, 360, 6), 0.6, BLK)
        + path('M-11.6 -5.2Q-10.6 0.3 -3.4 0.3Q3.8 0.3 4.8 -5.2Z', c) + ellipse(-3.4, -5.2, 8.2, 1.7, dim(c, 0.3))
        + path('M-9.4 -5.2Q-3.4 -3.4 2.6 -5.2', 'none', { sw: 0.5, op: 0.5 }) + path('M-9.6 -3.6Q-8 -1 -5 -0.6', 'none', { sw: 0.8, stroke: P.white, op: 0.4 })
        + capsule([[4.2, -5.4], [6.4, -5.9]], 0.9, P.steel) + capsule([[6.4, -5.9], [12.6, -7.2]], 1.6, P.wood)
        + ln(7.4, -5.6, 7.6, -6.6, 0.4) + ln(11.8, -6.4, 12, -7.4, 0.4);
    },
  },
  saucepan: {
    w: 15, h: 7.4, grip: [6.4, -6.2], label: 'saucepan',
    draw: (o = {}) => {
      const c = C(o, P.steel);
      return rect(-6.2, -6, 8.4, 6, c, { rx: 0.6 }) + ellipse(-2, -6, 4.2, 1.1, dim(c, 0.35)) + ellipse(-2, -6, 4.2, 1.1, 'none', { sw: 1.2 })
        + shine(-5.2, -4.8, -5.2, -1.2) + ln(-6.2, -1, 2.2, -1, 0.5, undefined, 0.4)
        + capsule([[1.8, -5.4], [8.4, -6.8]], 1.2, BLK) + circle(2.6, -5.6, 0.3, P.gray, { sw: 0.3 })
        + steam(-3, -8, 0.8) + steam(-0.6, -7.8, 0.7);
    },
  },
  'rice-cooker': {
    w: 12, h: 11, grip: [0, -10.2], label: 'rice cooker',
    draw: (o = {}) => {
      const c = C(o, P.white), acc = P.rose;
      return rect(-5, -0.8, 1.6, 0.8, P.dark, { sw: 0.6 }) + rect(3.4, -0.8, 1.6, 0.8, P.dark, { sw: 0.6 })
        + path('M-5.6 -6.6Q-5.4 -10.2 0 -10.2Q5.4 -10.2 5.6 -6.6Z', c) + rect(-6, -7, 12, 6.4, c, { rx: 2.4 })
        + ln(-5.8, -6.6, 5.8, -6.6, 0.7) + rect(-6, -3.4, 12, 1.1, acc, { sw: 0.6 })
        + rep(5, i => circle(-4.4 + i * 2.2, -2.85, 0.32, P.white, { sw: 0 }))
        + rect(-2, -6, 4, 2.4, P.sand, { sw: 0.7, rx: 0.4 }) + circle(-1.1, -5.1, 0.35, P.red, { sw: 0.3 }) + circle(-1.1, -4.2, 0.35, P.mustard, { sw: 0.3 })
        + rect(-0.2, -5.6, 1.6, 1.4, P.white, { sw: 0.6, rx: 0.3 }) + capsule([[-2.2, -9.3], [-1.6, -10.6], [1.6, -10.6], [2.2, -9.3]], 0.8, P.gray)
        + circle(3.2, -8.9, 0.5, P.gray, { sw: 0.5 }) + steam(3.2, -9.8, 0.7) + shine(-5.2, -6, -5.2, -4);
    },
  },
  'pressure-cooker': {
    w: 22, h: 12.6, grip: [10.4, -8.2], label: 'pressure cooker',
    draw: (o = {}) => {
      const c = C(o, P.steel);
      return capsule([[-6, -5.6], [-8.6, -5.8]], 1.2, BLK)
        + rect(-6, -7.2, 12, 7.2, c, { rx: 0.8 }) + shine(-5, -6, -5, -1.4) + ln(-6, -1.2, 6, -1.2, 0.5, undefined, 0.4)
        + path('M-6.6 -7.2Q-6 -9.8 0 -9.8Q6 -9.8 6.6 -7.2Z', lite(c, 0.2)) + rect(-6.8, -7.6, 13.6, 0.9, c, { rx: 0.4, sw: 1 })
        + capsule([[5.6, -6.4], [11.6, -7.4]], 1.3, BLK) + capsule([[5, -8.4], [11.6, -8.8]], 1.3, BLK)
        + rect(-0.8, -11.2, 1.6, 1.6, BLK, { sw: 0.8, rx: 0.3 }) + circle(0, -11.7, 0.9, P.steel, { sw: 0.8 })
        + rect(-3.4, -10, 0.8, 0.9, P.red, { sw: 0.5, rx: 0.2 }) + steam(0.6, -12.8, 0.8) + steam(-0.8, -13, 0.6);
    },
  },
  'slow-cooker': {
    w: 17, h: 12, grip: [0, -6],
    label: 'slow cooker',
    draw: (o = {}) => {
      const c = C(o, P.cream);
      return rect(-6, -0.8, 2, 0.8, P.dark, { sw: 0.6 }) + rect(4, -0.8, 2, 0.8, P.dark, { sw: 0.6 })
        + capsule([[-7, -6.4], [-8.4, -6.4], [-8.4, -5.2], [-7, -5.2]], 0.6, BLK) + capsule([[7, -6.4], [8.4, -6.4], [8.4, -5.2], [7, -5.2]], 0.6, BLK)
        + rect(-7.2, -8, 14.4, 7.6, c, { rx: 2.6 }) + rect(-7.2, -3.6, 14.4, 0.8, P.steel, { sw: 0.6 })
        + ellipse(0, -5.4, 2, 1.2, P.steel, { sw: 0.8 }) + ln(0, -5.4, -1, -6.2, 0.6) + text(-3.4, -4.8, 'LOW', { size: 0.9 }) + text(3.4, -4.8, 'HIGH', { size: 0.9 })
        + circle(-5, -6.6, 0.35, P.red, { sw: 0.3 })
        + path('M-6.6 -8Q-6 -10.6 0 -10.6Q6 -10.6 6.6 -8Z', mix(GLASS, P.white, 0.3)) + rect(-6.8, -8.5, 13.6, 0.8, P.dark, { rx: 0.4, sw: 0.8 })
        + path('M-4 -9.4Q-2 -10.2 0 -10.2', 'none', { sw: 0.6, stroke: P.white }) + ellipse(0, -11.2, 1.5, 0.8, BLK, { sw: 0.8 });
    },
  },
  colander: {
    w: 16, h: 8, grip: [7.4, -6.4], label: 'colander',
    draw: (o = {}) => {
      const c = C(o, P.red);
      return capsule(arc(-7.2, -6.2, 1, 1, 90, 270, 6), 0.5, c) + capsule(arc(7.2, -6.2, 1, 1, -90, 90, 6), 0.5, c)
        + rect(-2.8, -1.2, 5.6, 1.2, c, { rx: 0.3 })
        + path('M-6.4 -6.4Q-5.8 -1.4 -2.6 -1.2L2.6 -1.2Q5.8 -1.4 6.4 -6.4Z', c)
        + rep(3, r => rep(7 - r * 2, i => circle(-3.6 + r * 1.1 + i * 1.2, -5.2 + r * 1.3, 0.28, INK, { sw: 0 })))
        + rect(-6.8, -7.2, 13.6, 1, lite(c, 0.15), { rx: 0.5, sw: 1.2 }) + shine(-5.4, -5.4, -4.4, -2.6, 0.7);
    },
  },
  'cutting-board': {
    w: 14, h: 21, grip: [0, -19],
    label: 'cutting board',
    draw: (o = {}) => {
      const c = C(o, P.wood);
      return path('M-2.8 -16.4Q-2.8 -21 0 -21Q2.8 -21 2.8 -16.4Z', c) + rect(-6.6, -17, 13.2, 17, c, { rx: 1.4 })
        + ellipse(0, -18.8, 1, 0.9, dim(c, 0.5), { sw: 0.8 }) + rect(-5.4, -15.8, 10.8, 14.6, 'none', { rx: 1, sw: 0.5, op: 0.5 })
        + grain(-6, -15, 12, 13, 4, 0.3) + rep(4, i => ln(-2 + i * 1.3, -8 + i * 0.4, -0.6 + i * 1.3, -6.4 + i * 0.4, 0.4, undefined, 0.35))
        + ln(5.8, -15.6, 5.8, -1.4, 0.6, dim(c, 0.3));
    },
  },
  'knife-block': {
    w: 13, h: 18, grip: [0, -6], label: 'knife block',
    draw: (o = {}) => {
      const c = C(o, P.wood), hd = (x, y, l) => capsule([[x, y], [x + l * 0.5, y - l * 0.86]], 1.3, BLK) + circle(x + l * 0.2, y - l * 0.34, 0.25, P.steel, { sw: 0 }) + circle(x + l * 0.36, y - l * 0.62, 0.25, P.steel, { sw: 0 });
      return hd(-4.4, -12.6, 5.4) + hd(-2.4, -11.2, 5) + hd(-0.4, -9.8, 4.6) + hd(1.6, -8.4, 4) + hd(3.6, -7, 3.4)
        + poly([[-5.6, 0], [5.6, 0], [5.6, -6.2], [-3.6, -13.2], [-5.6, -12.2]], c) + poly([[-5.6, -12.2], [-3.6, -13.2], [5.6, -6.2], [5.6, -5]], lite(c, 0.2), { sw: 1 })
        + rep(5, i => ln(-4.1 + i * 2, -12.3 + i * 1.4, -3.1 + i * 2, -11.6 + i * 1.4, 0.7))
        + grain(-5, -9, 10, 8, 3, 0.3) + rect(-6, -0.8, 12, 0.8, dim(c, 0.3), { sw: 0.8 });
    },
  },
  'kitchen-knife': {
    w: 19, h: 3.8, grip: [5.8, -1.8], label: 'kitchen knife',
    draw: () => path('M2.2 -3.6L-5 -3.6Q-8 -3.4 -9.6 -2Q-6 0 -2 0L2.2 0Z', P.steel)
      + path('M-8.6 -1.8Q-5.6 -0.6 -2 -0.6L2.2 -0.6', 'none', { sw: 0.5, op: 0.5 }) + shine(-4, -2.8, 1, -2.8, 0.6)
      + rect(2.2, -3.6, 0.9, 3.6, P.steel, { sw: 1, rx: 0.2 }) + rect(3.1, -3.3, 6.2, 3, BLK, { rx: 0.9 })
      + dots([[4.6, -1.8], [6.4, -1.8], [8.1, -1.8]], 0.34, P.steel),
  },
  ladle: {
    w: 8, h: 21, grip: [1.3, -15], label: 'ladle',
    draw: () => capsule([[2.8, -5.8], [3, -8.4], [1.2, -18.6], [1.2, -19.6], [0.4, -20.4]], 0.9, P.steel)
      + circle(1.25, -18.8, 0.3, P.white, { sw: 0.4 })
      + path('M-3.6 -5.6Q-3.6 0 0 0Q3.6 0 3.6 -5.6Z', P.steel) + ellipse(0, -5.6, 3.6, 0.9, dim(P.steel, 0.4))
      + shine(-2.6, -4.2, -1.6, -1.4, 0.7),
  },
  spatula: {
    w: 6.4, h: 21, grip: [0, -15.4], label: 'spatula',
    draw: (o = {}) => capsule([[0, -20], [0, -10]], 1.5, C(o, BLK)) + circle(0, -19, 0.35, P.cream, { sw: 0.4 })
      + capsule([[0, -10], [0, -6.4]], 0.5, P.steel)
      + poly([[-2.4, -6.8], [2.4, -6.8], [3.1, 0], [-3.1, 0]], P.steel) + rep(3, i => rect(-1.6 + i * 1.2, -5.8, 0.55, 4.4, INK, { sw: 0, rx: 0.25 }))
      + ln(-3, -0.4, 3, -0.4, 0.5, undefined, 0.5),
  },
  tongs: {
    w: 6, h: 16, grip: [0, -11], label: 'tongs',
    draw: (o = {}) => {
      const c = C(o, P.red);
      return capsule([[-0.5, -14.4], [-1.6, -3], [-2.4, -0.4]], 0.7, P.steel) + capsule([[0.5, -14.4], [1.6, -3], [2.4, -0.4]], 0.7, P.steel)
        + ellipse(-2.4, -0.8, 0.9, 0.9, P.steel, { sw: 0.8 }) + ellipse(2.4, -0.8, 0.9, 0.9, P.steel, { sw: 0.8 })
        + capsule([[-0.6, -14], [-1.1, -8.6]], 1.2, c) + capsule([[0.6, -14], [1.1, -8.6]], 1.2, c)
        + capsule(arc(0, -15, 1.1, 1, 180, 360, 6), 0.4, P.steel) + rect(-1, -15.4, 2, 1.2, P.steel, { sw: 0.8, rx: 0.4 });
    },
  },
  whisk: {
    w: 6, h: 17, grip: [0, -13.4], label: 'whisk',
    draw: () => [3.1, 2.1, 1.1, 0.25].map(wd => path(`M-0.5 -9Q${-wd - 0.4} -2.4 0 0Q${wd + 0.4} -2.4 0.5 -9`, 'none', { sw: 0.7, stroke: P.steel })
      + path(`M-0.5 -9Q${-wd - 0.4} -2.4 0 0Q${wd + 0.4} -2.4 0.5 -9`, 'none', { sw: 0.35 })).join('')
      + path('M-0.5 -9Q-3.5 -2.4 0 0Q3.5 -2.4 0.5 -9', 'none', { sw: 0.9 })
      + rect(-0.9, -10, 1.8, 1.4, P.steel, { sw: 0.8, rx: 0.3 }) + capsule([[0, -10.4], [0, -16]], 1.4, P.white) + circle(0, -16.2, 0.4, P.steel, { sw: 0.5 }),
  },
  'wooden-spoon': {
    w: 4.4, h: 19, grip: [0, -13.6], label: 'wooden spoon',
    draw: () => capsule([[0, -18.2], [0, -5.2]], 1.1, P.wood) + ellipse(0, -2.9, 2, 2.9, P.wood) + ellipse(0, -2.7, 1.3, 2, mix(P.wood, INK, 0.15), { sw: 0.5 })
      + ln(-0.1, -17, -0.1, -7, 0.4, undefined, 0.3),
  },
  'can-opener': {
    w: 7.4, h: 12.6, grip: [0, -4], label: 'can opener',
    draw: (o = {}) => {
      const c = C(o, BLK);
      return capsule([[-0.9, -8.6], [-1.7, -0.6]], 1.5, c) + capsule([[0.9, -8.6], [1.7, -0.6]], 1.5, c)
        + rect(-2, -12, 4, 3.6, P.steel, { rx: 0.5 }) + circle(0, -10.2, 0.9, P.gray, { sw: 0.7 }) + rep(6, i => ln(0, -10.2, Math.cos(i) * 0.9, -10.2 + Math.sin(i) * 0.9, 0.3))
        + capsule([[2, -10.2], [3, -10.2]], 0.5, P.steel) + poly([[3, -10.2], [4.4, -12.4], [3.4, -10.2], [4.4, -8]], P.steel, { sw: 0.8 })
        + ellipse(3.6, -12, 0.9, 1.2, P.steel, { sw: 0.8 }) + ellipse(3.6, -8.4, 0.9, 1.2, P.steel, { sw: 0.8 });
    },
  },
  cafetera: {
    w: 12, h: 13.6, grip: [5.2, -8], label: 'stovetop espresso pot',
    draw: (o = {}) => {
      const c = C(o, P.steel);
      return capsule([[3, -9.8], [5.6, -9.6], [5.2, -6.2], [3, -6.4]], 1.3, BLK)
        + poly([[-3.4, -10.4], [-5.6, -11.4], [-5.2, -10.8], [-3.2, -9]], c, { sw: 1 })
        + poly([[-3.7, 0], [3.7, 0], [2.8, -5], [-2.8, -5]], c) + ln(-1.2, 0, -0.95, -5, 0.5, undefined, 0.5) + ln(1.2, 0, 0.95, -5, 0.5, undefined, 0.5)
        + rect(-3, -5.8, 6, 0.9, dim(c, 0.15), { sw: 1 })
        + poly([[-2.8, -5.8], [2.8, -5.8], [3.4, -10.6], [-3.4, -10.6]], c) + ln(-1.1, -5.8, -1.3, -10.6, 0.5, undefined, 0.5) + ln(1.1, -5.8, 1.3, -10.6, 0.5, undefined, 0.5)
        + poly([[-3.4, -10.6], [3.4, -10.6], [2.4, -12], [-2.4, -12]], lite(c, 0.2)) + rect(-0.6, -13.2, 1.2, 1.2, BLK, { sw: 0.8, rx: 0.3 })
        + circle(3.2, -2.8, 0.45, P.steel, { sw: 0.5 }) + shine(-2.2, -9.6, -1.9, -6.6, 0.6) + steam(-5.4, -12.4, 0.8);
    },
  },
  'coffee-maker': {
    w: 14, h: 18, grip: [-5, -6], label: 'coffee maker',
    draw: (o = {}) => {
      const c = C(o, P.dark);
      return rect(-6.6, -1.6, 13.2, 1.6, c, { rx: 0.5 }) + rect(2.4, -14, 4.2, 13, c) + rect(3.2, -12.6, 1, 7, GLASS, { sw: 0.6 })
        + ln(3.2, -9, 4.2, -9, 0.4) + rect(4.6, -6.6, 1.4, 1.4, INK, { sw: 0.6, rx: 0.2 }) + text(5.3, -5.6, '7', { size: 1, fill: P.green })
        + circle(5.3, -3.6, 0.5, P.red, { sw: 0.5 })
        + capsule([[-5.8, -7.2], [-7.4, -6.6], [-7.4, -3.6], [-5.8, -3]], 0.8, BLK)
        + path('M-5.8 -1.6Q-6.4 -5 -4.8 -7.4L-4.8 -8.6L1.2 -8.6L1.2 -7.4Q2.8 -5 2.2 -1.6Z', GLASS)
        + path('M-6 -1.8Q-6.2 -4 -5.4 -5.2L1.8 -5.2Q2.6 -4 2.4 -1.8Z', P.woodDark, { sw: 0.8 }) + rect(-5, -9.2, 6.4, 1.3, BLK, { sw: 0.8, rx: 0.3 })
        + shine(-4.6, -6.6, -4.9, -5.6, 0.6)
        + poly([[-5.6, -10.4], [1.8, -10.4], [1, -11.8], [-4.8, -11.8]], dim(c, 0.2), { sw: 0.9 })
        + rect(-6.8, -18, 13.4, 6.4, c, { rx: 1.2 }) + ln(-6, -13.4, 5.8, -13.4, 0.5, P.gray, 0.6) + shine(-6, -17, 1, -17, 0.6);
    },
  },
  'french-press': {
    w: 10, h: 16, grip: [4.6, -6], label: 'french press',
    draw: (o = {}) => {
      const c = C(o, P.steel);
      return capsule([[3.4, -10], [5.6, -9.6], [5.6, -3], [3.4, -2.4]], 1.1, BLK)
        + rect(-3.2, -11, 6.4, 10.4, GLASS, { rx: 0.4 }) + rect(-3.2, -7.8, 6.4, 7.2, P.woodDark, { sw: 0 }) + rect(-3, -8, 6, 0.6, P.sand, { sw: 0 })
        + rect(-3.2, -11, 6.4, 10.4, 'none', { rx: 0.4 }) + ln(0, -14, 0, -9, 0.6) + rect(-3, -9.4, 6, 0.6, c, { sw: 0.6 })
        + rect(-3.6, -1, 7.2, 1, c, { rx: 0.3, sw: 1 }) + ln(-3.6, -1, -3.6, -10.6, 0.9) + ln(3.6, -1, 3.6, -10.6, 0.9)
        + rect(-3.6, -12.2, 7.2, 1.3, c, { rx: 0.5 }) + poly([[-3.6, -11.8], [-4.8, -12.2], [-3.6, -11]], c, { sw: 0.8 })
        + capsule([[0, -12.2], [0, -14.4]], 0.5, c) + circle(0, -15, 0.9, BLK, { sw: 0.9 }) + shine(-2.4, -10.4, -2.4, -8.6, 0.7);
    },
  },
  toaster: {
    w: 14.6, h: 12, grip: [0, -4], label: 'toaster',
    draw: (o = {}) => {
      const c = C(o, P.steel), slice = x => rect(x, -11.6, 3.2, 4.4, P.wood, { rx: 1 }) + rect(x + 0.5, -11.1, 2.2, 3.4, P.sand, { sw: 0, rx: 0.7 });
      return slice(-4.2) + slice(1) + rect(-5.4, -0.6, 1.8, 0.6, BLK, { sw: 0.6 }) + rect(3.6, -0.6, 1.8, 0.6, BLK, { sw: 0.6 })
        + rect(-6.4, -8.2, 12.8, 7.8, c, { rx: 2.2 }) + rect(-4.6, -8.5, 3.6, 0.8, INK, { sw: 0, rx: 0.3 }) + rect(0.6, -8.5, 3.6, 0.8, INK, { sw: 0, rx: 0.3 })
        + shine(-5.4, -6.6, -5.4, -2.6, 0.9) + ln(-6.2, -1.8, 6.2, -1.8, 0.5, undefined, 0.4)
        + rect(6.2, -6.4, 0.8, 4.4, dim(c, 0.3), { sw: 0.5 }) + rect(6.4, -5.6, 1.4, 0.9, BLK, { sw: 0.7, rx: 0.3 })
        + circle(3.6, -4, 0.8, BLK, { sw: 0.6 }) + ln(3.6, -4, 3.9, -4.6, 0.4, P.white);
    },
  },
  blender: {
    w: 9, h: 22, grip: [3.6, -14], label: 'blender',
    draw: (o = {}) => {
      const c = C(o, P.white);
      return capsule([[3.2, -17], [4.8, -16.4], [4.2, -9], [2.8, -8.6]], 1, P.dark)
        + poly([[-2.6, -6.4], [2.6, -6.4], [3.8, -19], [-3.8, -19]], GLASS) + poly([[-2.5, -6.6], [2.5, -6.6], [3.1, -12.6], [-3.1, -12.6]], P.rose, { sw: 0 })
        + ln(-3.1, -12.6, 3.1, -12.6, 0.5) + path('M-1.6 -7.4L1.6 -8M-1.4 -8.2L1.4 -7.2', 'none', { sw: 0.6 })
        + poly([[-2.6, -6.4], [2.6, -6.4], [3.8, -19], [-3.8, -19]], 'none') + rep(3, i => ln(2.2, -14 - i * 1.4, 1.4, -14 - i * 1.4, 0.4))
        + rect(-4.1, -20.4, 8.2, 1.5, BLK, { rx: 0.5 }) + rect(-1, -21.4, 2, 1.1, BLK, { sw: 0.8, rx: 0.3 }) + shine(-2.6, -17.6, -1.8, -9, 0.7)
        + poly([[-4, 0], [4, 0], [3.4, -6.4], [-3.4, -6.4]], c) + rect(-2.6, -4.4, 5.2, 1.8, P.dark, { sw: 0.6, rx: 0.3 })
        + rep(4, i => circle(-1.8 + i * 1.2, -3.5, 0.32, i === 1 ? P.red : P.white, { sw: 0 }));
    },
  },
  microwave: {
    w: 25, h: 14.6, grip: [0, -7], label: 'microwave',
    draw: (o = {}) => {
      const c = C(o, P.white);
      return rect(-10.6, -0.6, 2, 0.6, P.dark, { sw: 0.5 }) + rect(8.6, -0.6, 2, 0.6, P.dark, { sw: 0.5 })
        + block(-12, -14, 24, 13.4, 3, c, { rx: 0.8 })
        + rect(-11, -13, 16, 11.4, lite(c, 0.1), { sw: 1, rx: 0.5 }) + rect(-9.8, -11.8, 13.6, 9, P.dark, { sw: 0.8, rx: 0.4 })
        + ellipse(-3, -3.8, 4.6, 0.9, mix(P.dark, P.glow, 0.25), { sw: 0.5 }) + path('M-5.4 -4.2Q-5.2 -6.6 -3 -6.6Q-0.8 -6.6 -0.6 -4.2Z', P.white, { sw: 0.6 })
        + ln(-8.6, -4.4, -4, -11, 0.8, P.white, 0.25) + ln(-6.4, -3.4, -1.2, -11, 0.8, P.white, 0.2) + rect(3.6, -10.8, 0.8, 7, P.gray, { sw: 0.6, rx: 0.3 })
        + rect(6, -12.6, 5, 2, INK, { sw: 0.6, rx: 0.2 }) + text(8.5, -11.1, '12:00', { size: 1.3, fill: P.green })
        + rep(12, i => rect(6.3 + (i % 3) * 1.55, -9.8 + Math.floor(i / 3) * 1.4, 1.2, 0.9, P.gray, { sw: 0.4, rx: 0.2 }))
        + rect(6.2, -3.6, 4.6, 1.4, P.dark, { sw: 0.6, rx: 0.3 });
    },
  },
  'dish-rack': {
    w: 23, h: 14, grip: [0, -5], label: 'dish rack',
    draw: (o = {}) => {
      const c = C(o, P.white);
      return rep(4, i => circle(-8 + i * 2.2, -8.4 + (i % 2) * 0.3, 4.8, i % 2 ? P.white : P.sky, { sw: 1.1 }) + circle(-8 + i * 2.2, -8.4 + (i % 2) * 0.3, 3.4, 'none', { sw: 0.5, op: 0.5 }))
        + path('M3.4 -3L3.4 -8.6Q3.4 -9.6 4.4 -9.6L7.4 -9.6Q8.4 -9.6 8.4 -8.6L8.4 -3Z', P.mustard)
        + capsule([[3.4, -8.6], [2.4, -8], [2.4, -6], [3.4, -5.4]], 0.5, P.mustard)
        + ln(8.8, -9.4, 9.4, -13, 0.9) + ellipse(9.5, -13.6, 0.6, 0.9, P.steel, { sw: 0.6 }) + capsule([[10.2, -9.4], [10.8, -12.6]], 0.8, P.steel)
        + rect(8.6, -9.2, 3, 6.4, P.gray, { sw: 0.8, rx: 0.3 }) + rep(3, i => ln(8.6, -8 + i * 1.8, 11.6, -8 + i * 1.8, 0.4))
        + rect(-11, -9, 22, 6, 'none', { sw: 1, rx: 0.6 }) + rep(12, i => ln(-10 + i * 1.65, -9, -10 + i * 1.65, -3, 0.6))
        + ln(-11, -6, 11, -6, 0.6) + rect(-11.4, -3, 22.8, 2.2, c, { rx: 0.6 }) + rect(10.6, -2.2, 1.6, 1, c, { sw: 0.8, rx: 0.3 })
        + rect(-10.6, -0.8, 1.4, 0.8, P.dark, { sw: 0.5 }) + rect(9.2, -0.8, 1.4, 0.8, P.dark, { sw: 0.5 });
    },
  },
  'oven-mitt': {
    w: 9, h: 13, grip: [0, -1.4], label: 'oven mitt',
    draw: (o = {}) => {
      const c = C(o, P.red);
      return capsule(arc(0, 0.4, 0.9, 1, 0, 180, 6), 0.4, P.white)
        + path('M-3.2 -4.4Q-5.8 -5.4 -5.4 -8Q-5 -9.4 -3.4 -8.6Z', c)
        + path('M-3.2 0L-3.2 -8.4Q-3.2 -12.4 0 -12.4Q3.2 -12.4 3.2 -8.4L3.2 0Z', c)
        + path('M-2.4 -11L1.8 -6.4M-3 -8.6L2.8 -2.4M-3 -5.4L1.4 -0.6M0 -12L2.8 -9M-1.6 -1.6L2.6 -6.2M-3 -3.4L2.6 -9.6M-1.4 -11.6L1.6 -12', 'none', { sw: 0.5, op: 0.35 })
        + rect(-3.5, -2.2, 7, 2.2, P.white, { rx: 0.4 }) + rep(5, i => ln(-2.8 + i * 1.4, -2, -2.8 + i * 1.4, -0.2, 0.4, c));
    },
  },
  apron: {
    w: 17, h: 35, grip: [0, -33.4], label: 'apron on a hook',
    draw: (o = {}) => {
      const c = C(o, P.sage);
      return rect(-1.4, -35, 2.8, 2.8, P.steel, { rx: 0.5, sw: 0.8 }) + circle(0, -33.6, 0.3, P.dark, { sw: 0 }) + capsule([[0, -33.4], [0, -31.6], [1, -31.2]], 0.6, P.steel)
        + capsule([[-0.3, -31.4], [-3, -26.6]], 0.8, c) + capsule([[0.3, -31.4], [3, -26.6]], 0.8, c)
        + capsule([[-5.6, -17.6], [-7.2, -12.4], [-6.6, -7.6]], 0.8, c) + capsule([[5.6, -17.6], [7.6, -13.4], [7.4, -8.6]], 0.8, c)
        + path('M-3.4 -27.2L3.4 -27.2L4.8 -18.4L8.2 -1Q8.2 0 7.2 0L-7.2 0Q-8.2 0 -8.2 -1L-4.8 -18.4Z', c)
        + path('M-3.4 -27.2Q-3.6 -21 -4.8 -18.4M3.4 -27.2Q3.6 -21 4.8 -18.4', 'none', { sw: 0.5, op: 0.4 })
        + rect(-5.2, -18.8, 10.4, 1.4, dim(c, 0.15), { sw: 0.9, rx: 0.3 }) + path('M-7.6 -4Q0 -2.4 7.6 -4', 'none', { sw: 0.5, op: 0.4 })
        + rect(-4.4, -13, 8.8, 5.4, lite(c, 0.4), { sw: 0.8, rx: 0.4 }) + ln(0, -13, 0, -7.6, 0.6)
        + path('M-2.6 -25.8H2.6', 'none', { sw: 0.5, dash: '0.5 0.4', op: 0.6 }) + rep(3, i => ln(-6.6 + i * 1.6, -1.2, -6.2 + i * 1.6, -5.4, 0.4, undefined, 0.3));
    },
  },
  'mixing-bowl': {
    w: 14, h: 9, grip: [0, -3], label: 'mixing bowl',
    draw: (o = {}) => {
      const c = C(o, P.cream);
      return capsule([[2.4, -5.8], [5.6, -10.4]], 1.1, P.wood) + path('M-6.6 -6Q-6.2 -0.6 -2.6 0L2.6 0Q6.2 -0.6 6.6 -6Z', c)
        + path('M-6.3 -3.6Q0 -2.4 6.3 -3.6L6.1 -2.6Q0 -1.4 -6.1 -2.6Z', P.blue, { sw: 0.6 })
        + ellipse(0, -6, 6.6, 1.4, lite(c, 0.3)) + ellipse(0, -5.8, 5.4, 0.9, P.yellow, { sw: 0.6 })
        + path('M-2 -5.8Q0 -6.6 2 -5.8', 'none', { sw: 0.5, op: 0.5 }) + capsule([[2, -5.8], [3.2, -7.6]], 1.1, P.wood)
        + shine(-5.4, -5, -4.6, -1.6, 0.7);
    },
  },
  'rolling-pin': {
    w: 20, h: 3.4, grip: [8, -1.6], label: 'rolling pin',
    draw: () => capsule([[-9.2, -1.6], [-6.4, -1.6]], 1.4, P.wood) + capsule([[9.2, -1.6], [6.4, -1.6]], 1.4, P.wood)
      + rect(-6.6, -3.3, 13.2, 3.3, P.sand, { rx: 1.4 }) + ln(-5.6, -2.5, 5.6, -2.5, 0.6, P.white, 0.6)
      + path('M-4 -1.4Q-1 -1 2 -1.6T5 -1.2', 'none', { sw: 0.4, op: 0.35 }) + dots([[-2, -0.4], [1, -0.6], [3.4, -0.3], [-4.2, -0.6]], 0.25, P.white),
  },
  'box-grater': {
    w: 8, h: 12.4, grip: [0, -11.6], label: 'box grater',
    draw: () => capsule([[-1.8, -9.6], [-1.8, -11.6], [1.8, -11.6], [1.8, -9.6]], 1, BLK)
      + poly([[3, 0], [4.4, -0.8], [3.4, -9.8], [2.4, -9.4]], dim(P.steel, 0.25))
      + poly([[-3, 0], [3, 0], [2.4, -9.4], [-2.4, -9.4]], P.steel) + rect(-2.6, -10, 5.4, 0.8, P.steel, { sw: 0.9, rx: 0.3 })
      + rep(12, i => path(`M${-1.8 + (i % 4) * 1.2} ${-8 + Math.floor(i / 4) * 1.6}q0.35 0.6 0.7 0`, 'none', { sw: 0.5 }))
      + rep(4, i => ln(-1.6 + i * 1.1, -2.6, -1.3 + i * 1.1, -1.2, 0.5)) + shine(-2.2, -8.6, -2.6, -1, 0.6),
  },
  'measuring-cup': {
    w: 10, h: 8, grip: [4.6, -4.4], label: 'measuring cup',
    draw: () => capsule([[2.8, -6.4], [5.2, -6], [5, -2.6], [2.8, -1.8]], 1, GLASS)
      + path('M-3.4 0L2.8 0L3.2 -7L-3.4 -7L-4.6 -7.6L-3.8 -6.2Z', GLASS) + rect(-3.2, -3.4, 6.2, 3.2, P.white, { sw: 0, op: 0.7 })
      + ln(-3.2, -3.4, 3, -3.4, 0.5, undefined, 0.5)
      + rep(3, i => ln(1.4, -1.6 - i * 1.6, 2.6, -1.6 - i * 1.6, 0.6, P.red)) + text(0.4, -4.4, '1 CUP', { size: 0.95, fill: P.red, anchor: 'end' })
      + path('M-3.4 0L2.8 0L3.2 -7L-3.4 -7L-4.6 -7.6L-3.8 -6.2Z', 'none'),
  },
  'salt-and-pepper': {
    w: 7.6, h: 7, grip: [0, -3], label: 'salt and pepper shakers',
    draw: () => {
      const sh = (x, col) => path(`M${x - 1.5} 0L${x - 1.6} -4.8Q${x - 1.6} -6.4 ${x} -6.4Q${x + 1.6} -6.4 ${x + 1.6} -4.8L${x + 1.5} 0Z`, col)
        + path(`M${x - 1.6} -4.8Q${x - 1.6} -6.4 ${x} -6.4Q${x + 1.6} -6.4 ${x + 1.6} -4.8Z`, P.steel);
      return sh(-2, P.white) + dots([[-2.5, -5.4], [-1.5, -5.4], [-2, -5.9]], 0.2) + text(-2, -2, 'S', { size: 1.6, weight: 'bold' })
        + sh(2, P.dark) + dots([[1.6, -5.6], [2.4, -5.6]], 0.2) + text(2, -2, 'P', { size: 1.6, weight: 'bold', fill: P.white });
    },
  },
  'spice-rack': {
    w: 13, h: 14, grip: [0, -13], label: 'spice rack',
    draw: (o = {}) => {
      const c = C(o, P.wood), jar = (x, y, col) => rect(x, y - 3.8, 2, 3.8, GLASS, { sw: 0.8, rx: 0.3 }) + rect(x + 0.2, y - 2.8, 1.6, 2.6, col, { sw: 0 })
        + rect(x + 0.1, y - 2.4, 1.8, 1.2, P.white, { sw: 0.4 }) + rect(x - 0.1, y - 4.8, 2.2, 1.1, P.dark, { sw: 0.7, rx: 0.2 });
      return rect(-6.4, -14, 1.2, 14, c, { rx: 0.3 }) + rect(5.2, -14, 1.2, 14, c, { rx: 0.3 })
        + [P.red, P.green, P.yellow, P.woodDark].map((col, i) => jar(-4.8 + i * 2.5, -7.6, col)).join('')
        + [P.orange, P.sage, P.brick, P.cream].map((col, i) => jar(-4.8 + i * 2.5, -1.2, col)).join('')
        + rect(-5.6, -7.6, 11.2, 1, c, { sw: 1 }) + rect(-5.6, -1.2, 11.2, 1.2, c, { sw: 1 })
        + ln(-5.2, -10, 5.2, -10, 0.8, dim(c, 0.2)) + ln(-5.2, -3.6, 5.2, -3.6, 0.8, dim(c, 0.2));
    },
  },
  teapot: {
    w: 14, h: 11, grip: [5.4, -6], label: 'teapot',
    draw: (o = {}) => {
      const c = C(o, P.teal);
      return capsule([[3.6, -7.4], [6.4, -7.4], [6.4, -3.4], [4, -2.4]], 1.1, c)
        + path('M-3.8 -4.8Q-6 -5.6 -7 -8.6L-6.2 -9Q-5 -7.4 -3.6 -7.2Z', c)
        + path('M-4 -0.6Q-5.6 -3.4 -4.4 -6.4Q-2.6 -8.4 0 -8.4Q2.6 -8.4 4.4 -6.4Q5.6 -3.4 4 -0.6Z', c) + rect(-3.4, -0.8, 6.8, 0.8, dim(c, 0.2), { sw: 0.8, rx: 0.3 })
        + path('M-3 -8Q0 -9.2 3 -8', 'none', { sw: 0.8 }) + ellipse(0, -9.2, 0.8, 0.6, lite(c, 0.3), { sw: 0.8 })
        + rep(5, i => circle(-3 + i * 1.5, -4.4 + (i % 2) * 0.8, 0.4, P.white, { sw: 0 })) + shine(-3.6, -6, -4.2, -3.2, 0.8)
        + steam(-7, -9.6, 0.7);
    },
  },
  // ---- small appliances -------------------------------------------------
  'space-heater': {
    w: 14, h: 16, grip: [0, -14.4], label: 'space heater',
    draw: (o = {}) => {
      const c = C(o, P.cream);
      return rect(-6.6, -0.9, 13.2, 0.9, P.dark, { rx: 0.4, sw: 0.8 }) + rect(-6, -15.6, 12, 14.8, c, { rx: 1.8 })
        + rect(-2.4, -14.6, 4.8, 1.2, INK, { sw: 0, rx: 0.6 })
        + rect(-4.8, -12.2, 9.6, 6.8, mix(P.orange, P.glow, 0.35), { sw: 1, rx: 0.4 })
        + rep(4, i => path(`M-4.2 ${-11 + i * 1.6}Q-3 ${-11.6 + i * 1.6} -1.8 ${-11 + i * 1.6}T0.6 ${-11 + i * 1.6}T3 ${-11 + i * 1.6}T4.2 ${-11 + i * 1.6}`, 'none', { sw: 0.7, stroke: P.red }))
        + rep(9, i => ln(-3.84 + i * 0.96, -12.2, -3.84 + i * 0.96, -5.4, 0.45))
        + circle(-2, -3, 1, P.dark, { sw: 0.7 }) + ln(-2, -3, -2.4, -3.8, 0.5, P.white) + circle(2, -3, 1, P.dark, { sw: 0.7 }) + ln(2, -3, 2.8, -3.4, 0.5, P.white)
        + circle(4.4, -3, 0.35, P.red, { sw: 0.3 }) + shine(-5.2, -14, -5.2, -10, 0.7);
    },
  },
  radiator: {
    w: 32, h: 27, grip: [0, -20], ground: true, label: 'steam radiator',
    draw: (o = {}) => {
      const c = C(o, mix(P.steel, P.white, 0.3));
      return capsule([[-15.6, 0], [-15.6, -6], [-13.6, -6]], 1.6, P.dark) + capsule([[-15.6, -6], [-15.6, -8.6]], 0.6, P.dark)
        + ellipse(-15.6, -9, 2, 0.7, BLK, { sw: 0.8 })
        + rect(-13.6, -22, 27.2, 1.6, c, { sw: 1 }) + rect(-13.6, -5.4, 27.2, 1.6, c, { sw: 1 })
        + rep(10, i => {
          const x = -13.6 + i * 2.8;
          return rect(x, -25, 2.2, 23.4, c, { rx: 1.1 }) + ln(x + 1.1, -23, x + 1.1, -4, 0.4, undefined, 0.35) + ln(x + 0.6, -23.4, x + 0.6, -17, 0.6, P.white, 0.6);
        })
        + rect(-13.6, -2, 2.2, 2, c, { sw: 1 }) + rect(11.4, -2, 2.2, 2, c, { sw: 1 })
        + rect(13.6, -21.6, 1.2, 1.8, P.steel, { sw: 0.7, rx: 0.3 }) + steam(14.8, -22.4, 0.9);
    },
  },
  humidifier: {
    w: 10, h: 17, grip: [0, -7], label: 'humidifier',
    draw: (o = {}) => {
      const c = C(o, P.white);
      return [[-0.8, -15.2, 0.9], [0.6, -16, 1.1], [-0.2, -16.8, 0.8]].map(([x, y, r]) => circle(x, y, r, P.white, { sw: 0.6, op: 0.7 })).join('')
        + path('M-4.2 -5.6Q-4.8 -11.8 0 -12.4Q4.8 -11.8 4.2 -5.6Z', GLASS) + path('M-4.4 -5.6Q-4.7 -8.4 -4.4 -9L4.4 -9Q4.7 -8.4 4.4 -5.6Z', P.sky, { sw: 0 })
        + ln(-4.4, -9, 4.4, -9, 0.5, undefined, 0.6) + path('M-4.2 -5.6Q-4.8 -11.8 0 -12.4Q4.8 -11.8 4.2 -5.6Z', 'none') + shine(-3.2, -10.6, -3.4, -7, 0.8)
        + rect(-1.1, -14.2, 2.2, 2, c, { rx: 0.6 }) + rect(-4.8, -6, 9.6, 6, c, { rx: 1.6 })
        + circle(0, -3, 1, P.sky, { sw: 0.8 }) + circle(2.6, -3, 0.3, P.blue, { sw: 0 }) + ln(-3.6, -1.2, 3.6, -1.2, 0.5, undefined, 0.4);
    },
  },
  vacuum: {
    w: 17, h: 52, grip: [0, -50], ground: true, label: 'upright vacuum',
    draw: (o = {}) => {
      const c = C(o, P.red);
      return capsule([[-1.6, -44.6], [-2.2, -50.6], [2.2, -50.6], [1.6, -44.6]], 1.1, BLK) + capsule([[0, -45], [0, -30]], 1.3, P.steel)
        + capsule([[4.6, -36], [5.6, -36], [5.6, -16], [4.6, -16]], 0.5, P.dark)
        + rep(5, i => capsule([[3.6, -35 + i * 4.2], [6.4, -33.6 + i * 4.2]], 0.6, BLK))
        + rect(-4.4, -31, 8.8, 23, c, { rx: 2.8 }) + rect(-3, -28, 6, 11, GLASS, { rx: 1.4 })
        + path('M-3 -19.4Q0 -20.4 3 -19.4L3 -18.4Q3 -17 1.6 -17L-1.6 -17Q-3 -17 -3 -18.4Z', P.gray, { sw: 0 }) + dots([[-1.2, -18.6], [0.6, -19], [1.4, -18]], 0.25, P.dark)
        + rect(-3, -28, 6, 11, 'none', { rx: 1.4 }) + shine(-2.2, -26.6, -2.2, -22, 0.7) + circle(0, -12, 1.2, P.dark, { sw: 0.8 })
        + circle(0, -7.6, 2, BLK, { sw: 1 })
        + path('M-8 -0.6L-8 -4Q-8 -6 -6 -6L6 -6Q8 -6 8 -4L8 -0.6Z', c) + rect(-8.4, -1.6, 16.8, 1.6, BLK, { rx: 0.6, sw: 1 })
        + rect(-3, -4.4, 6, 1.2, mix(P.glow, P.white, 0.3), { sw: 0.6, rx: 0.4 }) + circle(-6.4, -0.6, 1, BLK, { sw: 0.7 }) + circle(6.4, -0.6, 1, BLK, { sw: 0.7 });
    },
  },
  iron: {
    w: 15, h: 8.4, grip: [1, -7.4], label: 'clothes iron',
    draw: (o = {}) => {
      const c = C(o, P.sky);
      return capsule([[5.6, -2.6], [7.2, -2.2], [7.6, -0.4]], 0.5, P.dark)
        + path('M-6.4 -1.2Q-4.2 -4.8 0 -5.2L5 -5.2Q5.8 -5.2 5.8 -4.2L5.8 -1.2Z', c)
        + capsule([[-2.8, -5], [-1.6, -7.6], [3.8, -7.6], [5, -5]], 1.2, c)
        + path('M-4.2 -2.6Q-2.6 -4.2 0 -4.4L1.8 -4.4L1.8 -2.6Z', GLASS, { sw: 0.7 }) + path('M-3.4 -2.6Q-1.6 -3.4 1.8 -3.4L1.8 -2.6Z', P.sky, { sw: 0 })
        + ellipse(3.6, -3.6, 1, 0.7, P.white, { sw: 0.6 }) + ln(3.6, -3.6, 4.2, -3.9, 0.4)
        + path('M-6.6 -1.2L5.8 -1.2L5.8 0L-4.4 0Q-6.2 -0.2 -6.6 -1.2Z', P.steel, { sw: 1 }) + dots([[-1, -0.6], [1, -0.6], [3, -0.6]], 0.2);
    },
  },
  'ironing-board': {
    w: 68, h: 50, grip: [-4, -46], ground: true, label: 'ironing board',
    draw: (o = {}) => {
      const c = C(o, P.sky), m = dim(P.steel, 0.3);
      return capsule([[-16, -1], [12, -43]], 1, m) + capsule([[16, -1], [-12, -43]], 1, m)
        + capsule([[-36, -46], [-36, -42.8], [-31.6, -42.8]], 0.5, P.steel)
        + path('M-32 -43L22 -43Q34 -43.6 34 -45.6L34 -44.4Q34 -42 22 -41.6L-32 -41.6Z', dim(c, 0.25), { sw: 1 })
        + path('M-32 -43L-32 -47.6L22 -47.6Q34 -47.2 34 -45.6Q34 -43.6 22 -43Z', c)
        + rep(14, i => circle(-28 + i * 3.8, -45.3 + (i % 2) * 1.2, 0.5, P.white, { sw: 0 }))
        + capsule([[-18, -1], [12, -41.6]], 1.1, P.steel) + capsule([[18, -1], [-12, -41.6]], 1.1, P.steel)
        + rect(-19.6, -1.2, 3.4, 1.2, BLK, { rx: 0.5, sw: 0.7 }) + rect(16.2, -1.2, 3.4, 1.2, BLK, { rx: 0.5, sw: 0.7 })
        + circle(0, -21.4, 0.8, P.dark, { sw: 0.6 });
    },
  },
  'sewing-machine': {
    w: 25, h: 18, grip: [-2, -17], label: 'sewing machine',
    draw: (o = {}) => {
      const c = C(o, P.sea);
      return poly([[-14, -2.6], [-4, -3.4], [-1, -1.2], [-12, -0.4]], P.rose, { sw: 0.8 }) + path('M-12 -1.6L-7 -2.4', 'none', { sw: 0.5, dash: '0.6 0.4' })
        + rect(-11.6, -3, 23.2, 3, dim(c, 0.15), { rx: 0.6 }) + rect(-10.6, -3.6, 6.2, 0.8, P.steel, { sw: 0.6 })
        + rect(5, -13.6, 6.4, 10.8, c, { rx: 1.4 }) + rect(-10, -14.6, 21, 5, c, { rx: 2.2 })
        + rect(-10.6, -14.6, 5, 9, c, { rx: 1.2 }) + ln(-10.4, -10, 10.6, -10, 0.5, undefined, 0.3)
        + capsule([[-8, -5.4], [-8, -3.6]], 0.3, P.steel) + rect(-9.6, -4.2, 3, 0.6, P.steel, { sw: 0.6 })
        + ellipse(11.8, -11.4, 1.3, 2.8, lite(c, 0.3), { sw: 1 }) + ellipse(11.8, -11.4, 0.5, 1.2, P.steel, { sw: 0.5 })
        + circle(8.2, -7.4, 1.4, P.white, { sw: 0.7 }) + ln(8.2, -7.4, 8.2, -8.4, 0.5) + ln(-4, -12.2, 3, -12.2, 0.6, P.mustard)
        + capsule([[-5, -14.4], [-4, -16.6], [0, -16.6], [1, -14.4]], 0.8, BLK)
        + ln(5.6, -14.6, 5.6, -16.4, 0.6) + rect(4.8, -17.8, 1.6, 2.2, P.red, { sw: 0.7, rx: 0.3 }) + path('M5.6 -16.6Q-2 -15.6 -7.6 -14.6L-8 -6', 'none', { sw: 0.4, stroke: P.red });
    },
  },

  // ---- furniture --------------------------------------------------------
  'folding-chair': {
    w: 26, h: 54, grip: [-4, -51], ground: true, label: 'folding chair',
    draw: (o = {}) => {
      const c = C(o, P.sand), fr = (dx, dy, col) => mv(dx, dy, capsule([[8, 0], [-3, -27], [-5, -50]], 1.1, col) + capsule([[-8, 0], [6.4, -26]], 1.1, col)
        + rect(6.8, -0.8, 2.4, 0.8, BLK, { sw: 0.6, rx: 0.3 }) + rect(-9.2, -0.8, 2.4, 0.8, BLK, { sw: 0.6, rx: 0.3 }) + circle(1.2, -12.6, 0.4, P.gray, { sw: 0.4 }));
      return fr(9, -3.4, dim(P.steel, 0.35))
        + poly([[-5.6, -49], [-4.6, -38.4], [4.4, -41.8], [3.4, -52.4]], c) + ln(-4.8, -41.4, 4.2, -44.8, 0.5, undefined, 0.35)
        + poly([[-3.6, -27.4], [7.4, -26.2], [16.4, -29.6], [5.4, -30.8]], c) + poly([[-3.6, -27.4], [7.4, -26.2], [7.4, -25], [-3.6, -26.2]], dim(c, 0.25), { sw: 0.9 })
        + fr(0, 0, P.steel) + ln(-4.4, -48, -3.6, -38, 0.5, P.white, 0.6);
    },
  },
  'step-stool': {
    w: 22, h: 26, grip: [-2, -24], ground: true, label: 'step stool',
    draw: (o = {}) => {
      const c = C(o, P.red), fr = (dx, dy, col) => mv(dx, dy, capsule([[-6.4, 0], [-4.6, -23]], 1.1, col) + capsule([[7.6, 0], [0.2, -23]], 1.1, col)
        + capsule([[-5.6, -8], [4.6, -8]], 0.5, col));
      const tread = (x0, x1, y) => poly([[x0, y], [x1, y], [x1 + 7, y - 3], [x0 + 7, y - 3]], c) + rep(3, i => ln(x0 + 1.4 + i * 0.4, y - 0.8 - i * 0.7, x1 - 0.6 + i * 0.4, y - 0.8 - i * 0.7, 0.4, undefined, 0.4))
        + rect(x0, y, x1 - x0, 1.2, dim(c, 0.25), { sw: 0.9 });
      return fr(7, -3, dim(P.steel, 0.35)) + tread(-5.4, 4.4, -12) + tread(-5.4, 0.8, -23) + fr(0, 0, P.steel)
        + rect(-7.4, -0.8, 2.2, 0.8, BLK, { sw: 0.6 }) + rect(6.6, -0.8, 2.2, 0.8, BLK, { sw: 0.6 });
    },
  },
  ottoman: {
    w: 22, h: 16, grip: [0, -8], ground: true, label: 'ottoman',
    draw: (o = {}) => {
      const c = C(o, P.plum);
      return rect(-9.6, -2.6, 1.8, 2.6, P.woodDark, { sw: 0.8 }) + rect(5.8, -2.6, 1.8, 2.6, P.woodDark, { sw: 0.8 }) + rect(9.2, -4.6, 1.4, 2.6, P.woodDark, { sw: 0.8 })
        + block(-10.6, -13.2, 18, 10.8, 6, c, { rx: 0.6 })
        + [[-6, -14.4], [0, -14.4], [-3, -15.4], [3, -15.4], [6, -14.6]].map(([x, y]) => circle(x, y, 0.4, dim(c, 0.4), { sw: 0.4 })).join('')
        + path('M-6 -14.4L-3 -15.4L0 -14.4L3 -15.4L6 -14.6', 'none', { sw: 0.4, op: 0.4 })
        + ln(-10.2, -11.6, 7, -11.6, 0.5, undefined, 0.4) + rep(3, i => circle(-6 + i * 6, -8, 0.45, dim(c, 0.4), { sw: 0.4 }))
        + path('M-6 -8L-3 -10M0 -8L-3 -10M0 -8L3 -10M6 -8L3 -10M-6 -8L-3 -5.6M0 -8L-3 -5.6M0 -8L3 -5.6M6 -8L3 -5.6', 'none', { sw: 0.4, op: 0.3 });
    },
  },
  nightstand: {
    w: 20, h: 26, grip: [0, -14], ground: true, label: 'nightstand',
    draw: (o = {}) => {
      const c = C(o, P.wood);
      return leg([[-8.4, -4], [-8.8, 0]], 1, dim(c, 0.2)) + leg([[5.6, -4], [6, 0]], 1, dim(c, 0.2)) + leg([[8.4, -5.4], [8.6, -2]], 0.9, dim(c, 0.35))
        + block(-9.8, -24, 16, 20, 5, c)
        + drawer(-8.6, -22.8, 13.6, 5.4, lite(c, 0.12), 1)
        + rect(-8.6, -16.2, 13.6, 11, dim(c, 0.45), { sw: 1 })
        + rect(-7.8, -7.2, 9, 1.6, P.blue, { sw: 0.7 }) + rect(-7.4, -8.6, 8, 1.4, P.cream, { sw: 0.7 }) + rect(-7.8, -10, 8.6, 1.4, P.red, { sw: 0.7 })
        + rect(2.6, -9, 1.2, 3.4, P.plum, { sw: 0.6 }) + ln(-9.4, -23.6, -9.4, -5, 0.6, P.white, 0.4);
    },
  },
  bookshelf: {
    w: 32, h: 74, grip: [0, -40], ground: true, label: 'bookshelf',
    draw: (o = {}) => {
      const c = C(o, P.wood), r = rng(31), cols = [P.red, P.blue, P.mustard, P.teal, P.plum, P.green, P.cream, P.navy, P.rust, P.sage];
      let s = block(-15, -70, 26, 70, 8, c) + rect(-13.4, -68.4, 22.8, 66.8, dim(c, 0.5), { sw: 0.9 });
      [-53.6, -36.8, -20, -3.2].forEach((y, k) => {
        let x = -13;
        while (x < 8) {
          if (k === 1 && x > 1.6 && x < 2.2) { s += sprig(x + 3, y - 4.4) + circle(x + 3, y - 2.6, 2.6, P.rust, { sw: 0.9 }); x += 6.5; continue; }
          const bw = r.range(1.4, 2.6), bh = r.range(9, 13.4), col = r.pick(cols);
          if (x + bw > 9) break;
          if (r.chance(0.08) && x < 4) { s += rot(-14, x, y, rect(x, y - bh, bw, bh, col, { sw: 0.8, rx: 0.2 })); x += bw + 2; continue; }
          s += rect(x, y - bh, bw, bh, col, { sw: 0.8, rx: 0.2 }) + ln(x + 0.3, y - bh + 1.4, x + bw - 0.3, y - bh + 1.4, 0.4, P.white, 0.6);
          x += bw;
        }
        s += rect(-13.4, y, 22.8, 1.6, c, { sw: 1 });
      });
      return s + rect(-15, -70, 26, 1.6, c, { sw: 1 });
    },
  },
  dresser: {
    w: 46, h: 60, grip: [0, -30], ground: true, label: 'dresser',
    draw: (o = {}) => {
      const c = C(o, P.wood), f = lite(c, 0.12);
      return rect(-21.6, -4.4, 3.4, 4.4, dim(c, 0.25), { sw: 0.9 }) + rect(14.6, -4.4, 3.4, 4.4, dim(c, 0.25), { sw: 0.9 }) + rect(19.4, -6, 2.2, 3.4, dim(c, 0.4), { sw: 0.8 })
        + block(-22, -56, 40, 52, 7, c)
        + drawer(-20.6, -54.4, 18.2, 9, f, 1) + drawer(-1.2, -54.4, 17.8, 9, f, 1)
        + rep(3, i => drawer(-20.6, -44.2 + i * 13.2, 37.2, 12.2, f, 2))
        + ln(-21.4, -55, -21.4, -6, 0.6, P.white, 0.4) + grain(-20, -42, 34, 10, 2, 0.2);
    },
  },
  'card-table': {
    w: 52, h: 48, grip: [-20, -40], ground: true, label: 'card table',
    draw: (o = {}) => {
      const c = C(o, P.green);
      return mv(-5, 0, capsule([[-10, -6], [-10, -45]], 1, dim(P.dark, 0.2)) + capsule([[29, -6], [29, -45]], 1, dim(P.dark, 0.2))
        + poly([[-20, -40], [20, -40], [30, -46], [-10, -46]], c) + poly([[-18, -40.8], [18.4, -40.8], [26.6, -45.4], [-9.8, -45.4]], 'none', { sw: 0.5, op: 0.4 })
        + rot(-8, 2, -43, rect(0, -44.4, 2.6, 1.6, P.white, { sw: 0.6, rx: 0.2 }) + text(0.6, -43.1, 'A', { size: 1, fill: P.red })) + rot(12, 5, -43, rect(3.6, -44, 2.6, 1.6, P.white, { sw: 0.6, rx: 0.2 }))
        + rect(-20, -40, 40, 2.6, BLK, { sw: 1 }) + poly([[20, -40], [30, -46], [30, -43.4], [20, -37.4]], dim(BLK, 0.1), { sw: 1 })
        + capsule([[-19, -37.4], [-19, 0]], 1.1, P.dark) + capsule([[19, -37.4], [19, 0]], 1.1, P.dark)
        + capsule([[-19, -30], [-15, -37.4]], 0.4, P.steel) + capsule([[19, -30], [15, -37.4]], 0.4, P.steel));
    },
  },
  crib: {
    w: 60, h: 52, grip: [0, -44], ground: true, label: 'crib',
    draw: (o = {}) => {
      const c = C(o, P.white);
      return rect(-25, -19, 50, 4.6, P.sky, { rx: 1 }) + path('M8 -19Q8 -24 13 -24Q18 -24 18 -19Z', P.mustard)
        + circle(-14, -23.6, 3.4, P.wood, { sw: 1 }) + circle(-16.8, -26.4, 1.3, P.wood, { sw: 0.9 }) + circle(-11.2, -26.4, 1.3, P.wood, { sw: 0.9 })
        + ellipse(-14, -22.4, 1.4, 1, P.sand, { sw: 0.6 }) + dots([[-15.2, -24.4], [-12.8, -24.4]], 0.35)
        + rect(-25, -46, 50, 2.4, c) + rect(-25, -16, 50, 2.4, c)
        + rep(15, i => rect(-23.2 + i * 3.2, -43.6, 1.2, 27.6, c, { sw: 0.8 }))
        + rect(-28.6, -52, 3.6, 52, c, { rx: 1.4 }) + rect(25, -52, 3.6, 52, c, { rx: 1.4 })
        + rect(-25, -12, 50, 1.6, dim(c, 0.1), { sw: 0.8 }) + ln(-27.6, -50, -27.6, -4, 0.6, P.gray, 0.6) + ln(26, -50, 26, -4, 0.6, P.gray, 0.6);
    },
  },
  'high-chair': {
    w: 30, h: 58, grip: [-4, -54], ground: true, label: 'high chair',
    draw: (o = {}) => {
      const c = C(o, P.white), cu = P.mustard;
      return capsule([[-6, 0], [0, -30]], 1.2, dim(c, 0.2)) + capsule([[13, -1], [6, -30]], 1.2, dim(c, 0.2))
        + rect(-7, -55, 8, 25, cu, { rx: 3 }) + rect(-5.6, -53.6, 5.2, 22, 'none', { rx: 2.4, sw: 0.5, op: 0.5 })
        + rep(5, i => circle(-3, -50 + i * 4.4, 0.5, P.white, { sw: 0.4 })) + ln(-5.4, -40, -0.6, -40, 0.9, P.blue)
        + rect(-6, -33, 14, 3.4, cu, { rx: 1.2 }) + capsule([[-6, -38.4], [7, -38.4]], 1.4, c)
        + path('M2 -40L14.4 -40Q16 -40 16 -38.6L15.4 -37.4L2 -37.4Z', c) + ln(3, -39, 14.6, -39, 0.5, undefined, 0.4)
        + rect(5.6, -18.4, 6, 1.2, c, { sw: 0.9, rx: 0.4 }) + capsule([[8, -30], [8.6, -18]], 0.8, c)
        + capsule([[-10, 0], [-3, -30]], 1.3, c) + capsule([[10, 0], [3, -30]], 1.3, c) + capsule([[-7.6, -9], [7.6, -9]], 0.9, c)
        + rect(-11.4, -1, 3, 1, BLK, { sw: 0.6 }) + rect(8.4, -1, 3, 1, BLK, { sw: 0.6 });
    },
  },
  futon: {
    w: 64, h: 36, grip: [0, -30], ground: true, label: 'futon',
    draw: (o = {}) => {
      const c = C(o, P.slate);
      return capsule([[-29, 0], [-29, -24], [-25, -24], [-25, -10]], 1.2, BLK) + capsule([[29, 0], [29, -24], [25, -24], [25, -10]], 1.2, BLK)
        + rect(-27, -35, 54, 19, c, { rx: 3.6 }) + rep(5, i => circle(-20 + i * 10, -27, 0.5, dim(c, 0.4), { sw: 0.4 }))
        + rep(5, i => path(`M${-21.4 + i * 10} -28Q${-20 + i * 10} -27 ${-18.6 + i * 10} -28`, 'none', { sw: 0.4, op: 0.4 }))
        + rect(-28.6, -18, 57.2, 8.4, lite(c, 0.12), { rx: 3.4 }) + rep(5, i => circle(-20 + i * 10, -14.6, 0.5, dim(c, 0.4), { sw: 0.4 }))
        + ln(-26, -16.2, 26, -16.2, 0.5, P.white, 0.35) + rect(-27, -9.8, 54, 1.6, BLK, { sw: 0.9 })
        + capsule([[-24, -8.4], [-24, 0]], 1, BLK) + capsule([[24, -8.4], [24, 0]], 1, BLK);
    },
  },
  recliner: {
    w: 42, h: 40, grip: [-12, -36], ground: true, label: 'recliner',
    draw: (o = {}) => {
      const c = C(o, mix(P.woodDark, P.rust, 0.25));
      return capsule([[11, -11], [17, -6]], 0.6, BLK) + capsule([[11, -6], [17, -11]], 0.6, BLK)
        + path('M10 -17L19.4 -15Q21.4 -14.6 21 -12.6L20.4 -11L10 -11.6Z', c)
        + path('M-16 -10Q-19 -34 -13 -38Q-7.6 -40 -6.2 -35L-3 -16Z', c) + path('M-16.6 -20Q-12 -22 -7 -20.6M-17.4 -28Q-12.4 -30 -7.6 -28.4', 'none', { sw: 0.6, op: 0.5 })
        + rect(-10, -20, 20, 6.4, lite(c, 0.12), { rx: 3 }) + rect(-15, -15, 26, 11, c, { rx: 2.4 })
        + path('M-13 -14Q-14.6 -24 -10 -24.6L8 -24.6Q12.4 -24.4 12.4 -21Q12.4 -17.6 8.6 -17.6L-8 -17.6L-8 -13Z', lite(c, 0.06))
        + ellipse(9.4, -21.2, 2.6, 3.2, dim(c, 0.15), { sw: 0.8 }) + capsule([[12.4, -15], [14.4, -17.6]], 0.7, BLK)
        + rect(-13.4, -4.4, 22, 3, dim(c, 0.35), { sw: 0.9 }) + rect(-12.4, -1.4, 2.4, 1.4, BLK, { sw: 0.6 }) + rect(5.4, -1.4, 2.4, 1.4, BLK, { sw: 0.6 })
        + shine(-14.8, -33, -14.2, -26, 1);
    },
  },
  mattress: {
    w: 50, h: 90, grip: [-10, -50], ground: true, label: 'mattress leaning on a wall',
    draw: (o = {}) => {
      const c = C(o, P.white);
      return rot(9, 0, 0, poly([[14, 0], [18, -1.6], [18, -86], [14, -86]], dim(c, 0.18))
        + poly([[-18, -86], [14, -86], [18, -87.6], [-14, -87.6]], lite(c, 0.1))
        + rect(-18, -86, 32, 86, c, { rx: 2.4 }) + rect(-16.6, -84.6, 29.2, 83.2, 'none', { rx: 1.6, sw: 0.5, dash: '0.7 0.5' })
        + rep(9, i => ln(-16.6, -76 + i * 9 - 9, 12.6, -76 + i * 9 + 6, 0.4, undefined, 0.25)) + rep(9, i => ln(12.6, -76 + i * 9 - 9, -16.6, -76 + i * 9 + 6, 0.4, undefined, 0.25))
        + ellipse(-4, -34, 5, 3.6, P.mustard, { sw: 0, op: 0.35 }) + ellipse(5, -60, 2.6, 2, P.mustard, { sw: 0, op: 0.3 })
        + rect(-14, -8, 4.6, 3.6, P.white, { sw: 0.6 }) + ln(-13.4, -6.8, -10, -6.8, 0.4) + ln(-13.4, -5.8, -10.6, -5.8, 0.4));
    },
  },
  'bunk-bed': {
    w: 76, h: 98, grip: [24, -60], ground: true, label: 'bunk bed',
    draw: (o = {}) => {
      const c = C(o, P.wood), bunk = (y, bl) => rect(-33, y - 5, 66, 5, P.white, { rx: 1 }) + ellipse(-27, y - 6, 5, 2.4, P.white)
        + path(`M-21 ${y - 4}Q-21 ${y - 7} -18 ${y - 7}L32 ${y - 7}L33 ${y}L-21 ${y}Z`, bl) + ln(-20, y - 5.6, 31, y - 5.6, 0.5, P.white, 0.6)
        + rect(-33, y, 66, 4, c);
      return bunk(-26, P.blue) + bunk(-62, P.red)
        + rect(-33, -80, 50, 2.6, c) + rect(-14, -77.4, 2, 11.4, c, { sw: 0.8 }) + rect(4, -77.4, 2, 11.4, c, { sw: 0.8 })
        + rect(-37, -98, 4, 98, c, { rx: 1 }) + rect(33, -98, 4, 98, c, { rx: 1 })
        + rect(20, -82, 1.8, 82, lite(c, 0.1), { sw: 0.9 }) + rect(28, -82, 1.8, 82, lite(c, 0.1), { sw: 0.9 })
        + rep(7, i => rect(21.8, -74 + i * 10.4, 6.2, 1.4, lite(c, 0.1), { sw: 0.8 }))
        + grain(-30, -61, 46, 3, 1, 0.3) + grain(-30, -25, 46, 3, 1, 0.3);
    },
  },
  'coat-rack': {
    w: 30, h: 100, grip: [0, -60], ground: true, label: 'coat rack',
    draw: (o = {}) => {
      const c = C(o, P.woodDark), coat = P.navy;
      return capsule([[0, -5], [-11, 0]], 1.3, c) + capsule([[0, -5], [11, 0]], 1.3, c) + capsule([[0, -5], [2.4, -0.6]], 1.3, dim(c, 0.2))
        + capsule([[0, -4], [0, -95]], 1.8, c) + circle(0, -96.4, 1.8, c, { sw: 1 })
        + capsule([[0, -89], [5.6, -91], [6.6, -93]], 0.8, c) + capsule([[0, -83], [-5.6, -85], [-6.6, -87]], 0.8, c) + capsule([[0, -83], [5.6, -85], [6.6, -87]], 0.8, c)
        + path('M-5.6 -86Q-12.6 -84 -12.6 -76L-14.4 -46L-1.4 -46L-2.6 -76Q-2.8 -84 -5.6 -86Z', coat)
        + path('M-5.6 -86L-8.8 -79L-5.8 -72', 'none', { sw: 0.7 }) + dots([[-5.2, -68], [-5.4, -62], [-5.6, -56]], 0.45, P.sand)
        + rect(-13.2, -64, 11, 1.8, dim(coat, 0.2), { sw: 0.7 }) + ln(-12.6, -74, -13.2, -50, 0.5, P.white, 0.3)
        + capsule([[5.8, -85], [5.2, -64]], 1.6, P.red) + capsule([[6.6, -85.4], [8.2, -70]], 1.6, P.red)
        + rep(3, i => ln(4.4, -80 + i * 6, 6.2, -80 + i * 6, 0.8, P.white) + ln(7.2, -82 + i * 5, 9, -82 + i * 5, 0.8, P.white))
        + rep(3, i => ln(4.6 + i * 0.4, -64, 4.6 + i * 0.4, -62, 0.4)) + rep(3, i => ln(7.4 + i * 0.4, -70, 7.6 + i * 0.4, -68, 0.4))
        + path('M2.6 -91.4Q3 -97 7 -97Q11 -97 11.4 -91.4Z', P.mustard) + rect(1.8, -92.4, 10.4, 1.4, dim(P.mustard, 0.15), { rx: 0.6, sw: 0.9 })
        + circle(7, -97.6, 0.9, P.white, { sw: 0.7 });
    },
  },
  'shoe-rack': {
    w: 34, h: 24, grip: [0, -22], ground: true, label: 'shoe rack',
    draw: (o = {}) => {
      const c = C(o, P.steel);
      return capsule([[-16, 0], [-16, -22]], 0.9, c) + capsule([[16, 0], [16, -22]], 0.9, c)
        + shoe('sneaker', -11, -12.6, P.red) + shoe('sneaker', -9.4, -12.6, P.red) + shoe('heel', -1.6, -12.6, P.plum) + shoe('heel', 0, -12.6, P.plum)
        + shoe('sneaker', 9, -12.6, P.white) + shoe('sneaker', 10.6, -12.6, P.white)
        + shoe('boot', -10.4, -1.4, P.woodDark) + shoe('boot', -8.6, -1.4, P.woodDark) + shoe('slipper', 0.4, -1.4, P.rose) + shoe('slipper', 2, -1.4, P.rose)
        + shoe('sneaker', 9.6, -1.4, P.blue) + shoe('sneaker', 11.2, -1.4, P.blue)
        + capsule([[-16, -12.6], [16, -12.6]], 0.8, c) + capsule([[-16, -1.4], [16, -1.4]], 0.8, c) + capsule([[-16, -22], [16, -22]], 0.8, c);
    },
  },
  couch: {
    w: 82, h: 38, grip: [0, -20], ground: true, label: 'couch',
    draw: (o = {}) => {
      const c = C(o, P.teal);
      return rect(-35, -4, 2.4, 4, P.woodDark, { sw: 0.8 }) + rect(32.6, -4, 2.4, 4, P.woodDark, { sw: 0.8 })
        + rect(-34, -35, 68, 18, dim(c, 0.12), { rx: 3 }) + rep(3, i => rect(-33 + i * 22, -34, 22, 16, c, { rx: 3 }))
        + rect(-36, -16, 72, 12, dim(c, 0.12), { rx: 2 })
        + rep(3, i => rect(-33 + i * 22, -20, 22, 6.6, lite(c, 0.12), { rx: 2.4 }))
        + rot(-12, -26, -24, rect(-30, -29, 8.6, 8.6, P.mustard, { rx: 1.4 }) + circle(-25.7, -24.7, 0.6, dim(P.mustard, 0.3), { sw: 0.4 }))
        + rect(-41, -26, 8, 22, c, { rx: 3.6 }) + rect(33, -26, 8, 22, c, { rx: 3.6 })
        + ln(-40, -24, -40, -8, 0.6, P.white, 0.35) + ln(34, -24, 34, -8, 0.6, P.white, 0.35);
    },
  },
  armchair: {
    w: 40, h: 44, grip: [0, -24], ground: true, label: 'wingback armchair',
    draw: (o = {}) => {
      const c = C(o, P.brick);
      return rect(-14, -3, 2.4, 3, P.woodDark, { sw: 0.8 }) + rect(11.6, -3, 2.4, 3, P.woodDark, { sw: 0.8 })
        + path('M-13 -18L-13 -38Q-13 -44 0 -44Q13 -44 13 -38L13 -18Z', c)
        + path('M-13 -36Q-19 -38 -18.4 -30L-17 -22L-13 -22Z', dim(c, 0.1)) + path('M13 -36Q19 -38 18.4 -30L17 -22L13 -22Z', dim(c, 0.1))
        + rep(6, i => circle(-7.4 + (i % 3) * 7.4, -36 + Math.floor(i / 3) * 7, 0.7, lite(c, 0.4), { sw: 0 }))
        + rect(-15, -20, 30, 8, lite(c, 0.1), { rx: 2.6 }) + rect(-17, -14, 34, 10.6, c, { rx: 1.6 })
        + rep(8, i => ln(-16 + i * 4.4, -6, -16 + i * 4.4, -3.4, 0.5, undefined, 0.4))
        + rect(-20, -24, 6, 20, c, { rx: 3 }) + rect(14, -24, 6, 20, c, { rx: 3 })
        + path('M-20 -21Q-17 -26 -14 -21M14 -21Q17 -26 20 -21', 'none', { sw: 0.6, op: 0.5 });
    },
  },
  'bar-stool': {
    w: 18, h: 46, grip: [0, -44], ground: true, label: 'bar stool',
    draw: (o = {}) => {
      const c = C(o, P.red);
      return capsule([[-2.4, -42], [-3, -1]], 0.9, dim(P.dark, 0.2)) + capsule([[2.4, -42], [3, -1]], 0.9, dim(P.dark, 0.2))
        + ellipse(0, -14, 6.6, 1.6, 'none', { sw: 2.6 }) + ellipse(0, -14, 6.6, 1.6, 'none', { sw: 1.2, stroke: P.steel })
        + capsule([[-5.6, -42], [-7.6, -0.6]], 1.1, P.dark) + capsule([[5.6, -42], [7.6, -0.6]], 1.1, P.dark)
        + rect(-7.2, -44.4, 14.4, 2.6, dim(c, 0.2), { rx: 1 }) + ellipse(0, -44.4, 7.2, 1.8, c) + shine(-4.4, -44.8, -1, -45.4, 0.8);
    },
  },

  // ---- lighting and decor -----------------------------------------------
  'table-lamp': {
    w: 14, h: 24, grip: [0, -6], label: 'table lamp',
    draw: (o = {}) => {
      const c = C(o, P.sea);
      return rect(-3.4, -1, 6.8, 1, P.dark, { rx: 0.4, sw: 0.9 })
        + path('M-2 -1Q-4.6 -4 -4 -7Q-3.4 -10 -1 -11L1 -11Q3.4 -10 4 -7Q4.6 -4 2 -1Z', c) + path('M-3.6 -6.4Q0 -5.2 3.6 -6.4', 'none', { sw: 0.6, op: 0.5 })
        + shine(-2.8, -8.6, -3, -4.4, 0.8) + capsule([[0, -11], [0, -14]], 0.5, P.mustard)
        + ln(2.4, -14, 2.4, -11.2, 0.4) + circle(2.4, -10.9, 0.35, P.mustard, { sw: 0.4 })
        + poly([[-3.6, -22.6], [3.6, -22.6], [6.6, -13.6], [-6.6, -13.6]], P.cream) + rep(5, i => ln(-2.4 + i * 1.2, -22.4, -4.4 + i * 2.2, -13.8, 0.4, undefined, 0.25))
        + circle(0, -23.4, 0.7, P.mustard, { sw: 0.6 });
    },
  },
  'desk-lamp': {
    w: 16, h: 20, grip: [-1, -10], label: 'desk lamp',
    draw: (o = {}) => {
      const c = C(o, P.red);
      return ellipse(-4, -0.8, 4.4, 0.9, P.dark, { sw: 1 }) + rect(-8.4, -1.6, 8.8, 1.2, c, { rx: 0.5, sw: 1 })
        + capsule([[-4, -1.6], [-1, -11], [5, -17]], 0.7, c) + capsule([[-3.4, -1.8], [-0.4, -11], [5.6, -16.6]], 0.3, P.steel)
        + circle(-1, -11, 0.8, P.steel, { sw: 0.7 }) + circle(-4, -1.8, 0.7, P.steel, { sw: 0.6 })
        + path('M7.6 -9.6L4 -10Q2 -12 3.6 -16.2L5.6 -18Q8 -18.4 8.8 -16Z', c) + ellipse(6.2, -9.6, 1.6, 0.6, P.glow, { sw: 0.8 })
        + path('M4.6 -9.4L1 -4M7.6 -9.6L9.6 -4', 'none', { sw: 0.5, op: 0.3, stroke: P.mustard });
    },
  },

  'wall-clock': {
    w: 13, h: 13, grip: [0, -12.6], label: 'wall clock',
    draw: (o = {}) => {
      const c = C(o, P.dark);
      return circle(0, -6.5, 6.3, c) + circle(0, -6.5, 5.3, P.white, { sw: 0.9 })
        + rep(12, i => { const a = i * Math.PI / 6; return ln(4.6 * Math.cos(a), -6.5 + 4.6 * Math.sin(a), 5 * Math.cos(a), -6.5 + 5 * Math.sin(a), i % 3 ? 0.4 : 0.9); })
        + text(0, -9.4, '12', { size: 1.3 }) + text(3.8, -6, '3', { size: 1.3 }) + text(0, -2.5, '6', { size: 1.3 }) + text(-3.8, -6, '9', { size: 1.3 })
        + ln(0, -6.5, 1.8, -8.6, 0.9) + ln(0, -6.5, -0.6, -10.6, 0.6) + ln(0, -6.5, -2.4, -4, 0.3, P.red) + circle(0, -6.5, 0.4, INK, { sw: 0 });
    },
  },
  'framed-photo': {
    w: 9, h: 11, grip: [0, -5], label: 'framed photo',
    draw: (o = {}) => {
      const c = C(o, P.woodDark);
      return poly([[1, -8], [3.6, 0], [2.4, 0]], dim(c, 0.2), { sw: 0.7 }) + rect(-4.2, -10.6, 8.4, 10.6, c, { rx: 0.4 })
        + rect(-3, -9.4, 6, 8.2, P.sky, { sw: 0.7 }) + rect(-3, -4.6, 6, 3.4, P.green, { sw: 0 })
        + circle(-1.2, -6, 1, SKIN[1], { sw: 0.5 }) + path('M-2.8 -1.2Q-2.6 -4.6 -1.2 -4.6Q0.2 -4.6 0.4 -1.2Z', P.red, { sw: 0.5 })
        + circle(1.4, -5.6, 0.9, SKIN[4], { sw: 0.5 }) + path('M0 -1.2Q0.2 -4.2 1.4 -4.2Q2.6 -4.2 2.8 -1.2Z', P.blue, { sw: 0.5 })
        + rect(-3, -9.4, 6, 8.2, 'none', { sw: 0.7 });
    },
  },
  mirror: {
    w: 20, h: 54, grip: [0, -30], ground: true, label: 'full-length mirror',
    draw: (o = {}) => {
      const c = C(o, P.wood);
      return rot(7, 0, 0, rect(-8, -52, 16, 52, c, { rx: 1 }) + rect(-6.4, -50.4, 12.8, 48.8, mix(P.sky, P.white, 0.4), { sw: 0.8 })
        + poly([[-6.4, -38], [-6.4, -30], [6.4, -46], [6.4, -50.4], [3, -50.4]], P.white, { sw: 0, op: 0.55 })
        + poly([[-6.4, -22], [-6.4, -18], [6.4, -32], [6.4, -36]], P.white, { sw: 0, op: 0.45 }) + rect(-6.4, -50.4, 12.8, 48.8, 'none', { sw: 0.8 }));
    },
  },
  curtain: {
    w: 30, h: 50, grip: [0, -48], label: 'curtain on a rod',
    draw: (o = {}) => {
      const c = C(o, P.rose), panel = s => path(`M${s * 13} -47L${s * 4} -47Q${s * 4.6} -30 ${s * 9.4} -26Q${s * 6} -14 ${s * 6.6} 0L${s * 13.6} 0Z`, c)
        + rep(3, i => path(`M${s * (6 + i * 2.2)} -47Q${s * (8 + i * 1.6)} -32 ${s * (10.6 + i * 0.8)} -27M${s * (8.6 + i * 1.6)} -25Q${s * (8.4 + i * 1.6)} -12 ${s * (8.4 + i * 1.8)} 0`, 'none', { sw: 0.5, op: 0.4 }))
        + capsule([[s * 9.4, -27.6], [s * 13.2, -26]], 1, P.mustard);
      return capsule([[-15, -47.6], [15, -47.6]], 0.9, P.woodDark) + circle(-15.4, -47.6, 1, P.woodDark, { sw: 0.8 }) + circle(15.4, -47.6, 1, P.woodDark, { sw: 0.8 })
        + panel(-1) + panel(1) + rep(10, i => circle(-12.4 + i * (i < 5 ? 2 : 2) + (i < 5 ? 0 : 7), -47.6, 0.6, 'none', { sw: 0.6 }));
    },
  },
  'rolled-rug': {
    w: 42, h: 8, grip: [0, -7.4], label: 'rolled rug',
    draw: (o = {}) => {
      const c = C(o, P.brick);
      return rect(-17, -7.6, 34, 7.6, c, { rx: 0.6 }) + rep(6, i => ln(-14 + i * 5.6, -7.4, -14 + i * 5.6, -0.2, 0.9, i % 2 ? P.mustard : P.navy, 0.8))
        + path('M-17 -4L17 -4', 'none', { sw: 0.6, stroke: P.cream, dash: '1 0.8' })
        + ellipse(17, -3.8, 2, 3.8, c) + path('M17 -3.8Q17.8 -2.8 17.4 -5Q16.4 -6.2 15.8 -4Q15.8 -1.4 17.6 -1.2', 'none', { sw: 0.6 })
        + rep(7, i => ln(-17, -7 + i, -18.8, -7.2 + i * 1.1, 0.5)) + rep(7, i => ln(19, -7 + i, 20.6, -7.2 + i * 1.1, 0.5));
    },
  },
  vase: {
    w: 7, h: 13, grip: [0, -5], label: 'vase',
    draw: (o = {}) => {
      const c = C(o, P.blue);
      return path('M-1 -12.6L-0.6 -9.6Q-3.6 -7.6 -3.2 -3.6Q-2.8 -0.4 -1.8 0L1.8 0Q2.8 -0.4 3.2 -3.6Q3.6 -7.6 0.6 -9.6L1 -12.6Z', c)
        + ellipse(0, -12.6, 1.6, 0.5, dim(c, 0.4), { sw: 0.8 }) + path('M-3.3 -5Q0 -4 3.3 -5', 'none', { sw: 1, stroke: P.white }) + path('M-3.2 -3.6Q0 -2.6 3.2 -3.6', 'none', { sw: 0.5, stroke: P.white })
        + rep(3, i => circle(-1.4 + i * 1.4, -7, 0.4, P.white, { sw: 0 })) + shine(-2.2, -7.4, -2.2, -5.8, 0.6);
    },
  },
  'picture-frame': {
    w: 18, h: 16, grip: [0, -15], label: 'framed picture',
    draw: (o = {}) => {
      const c = C(o, P.mustard);
      return path('M-5 -12L0 -15.6L5 -12', 'none', { sw: 0.5 }) + circle(0, -15.6, 0.4, P.steel, { sw: 0.4 })
        + rect(-8.6, -12.4, 17.2, 12.4, c, { rx: 0.3 }) + rect(-7.6, -11.4, 15.2, 10.4, 'none', { sw: 0.5, op: 0.6 })
        + rect(-6.6, -10.4, 13.2, 8.4, P.sky, { sw: 0.8 }) + circle(3.6, -8.4, 1.1, P.yellow, { sw: 0.5 })
        + poly([[-6.6, -4], [-3, -8], [0, -5.4], [2.4, -7], [6.6, -3.4], [6.6, -2], [-6.6, -2]], P.green, { sw: 0.6 })
        + rect(-6.6, -3.4, 13.2, 1.4, P.sage, { sw: 0 }) + rect(-6.6, -10.4, 13.2, 8.4, 'none', { sw: 0.8 });
    },
  },
  calendar: {
    w: 11, h: 16, grip: [0, -15.4], label: 'wall calendar',
    draw: () => ln(0, -15.6, 0, -13.6, 0.5) + rect(-5, -13.6, 10, 6, P.sky, { rx: 0.2 }) + poly([[-5, -9], [-2, -12], [1, -9.6], [3, -11], [5, -9], [5, -7.6], [-5, -7.6]], P.green, { sw: 0.6 })
      + rep(6, i => circle(-3.4 + i * 1.36, -13.6, 0.35, 'none', { sw: 0.5 }))
      + rect(-5, -7.6, 10, 7.6, P.white, { rx: 0.2 }) + rect(-5, -7.6, 10, 1.4, P.red, { sw: 0.6 }) + text(0, -6.6, 'MARCH', { size: 1, fill: P.white, weight: 'bold' })
      + rep(28, i => rect(-4.6 + (i % 7) * 1.31, -5.8 + Math.floor(i / 7) * 1.4, 1.31, 1.4, 'none', { sw: 0.3 }))
      + rep(9, i => path(`M${-4.4 + (i % 7) * 1.31} ${-5.6 + Math.floor(i / 7) * 1.4}l1 1M${-3.4 + (i % 7) * 1.31} ${-5.6 + Math.floor(i / 7) * 1.4}l-1 1`, 'none', { sw: 0.4, stroke: P.red }))
      + circle(1.5, -2.3, 0.8, 'none', { sw: 0.5, stroke: P.blue }),
  },

  // ---- bedding and bath -------------------------------------------------
  pillow: {
    w: 15, h: 8, grip: [0, -4], label: 'pillow',
    draw: (o = {}) => {
      const c = C(o, P.white);
      return path('M-7.2 -0.4Q-6 -4 -7.4 -7.6Q0 -6.6 7.4 -7.6Q6 -4 7.2 -0.4Q0 0.6 -7.2 -0.4Z', c)
        + path('M-6.6 -1.2Q-5.6 -4 -6.6 -6.8Q0 -5.8 6.6 -6.8Q5.6 -4 6.6 -1.2Q0 -0.4 -6.6 -1.2Z', 'none', { sw: 0.5, dash: '0.5 0.4', op: 0.5 })
        + path('M-3 -4Q0 -3.2 2.4 -4.4', 'none', { sw: 0.5, op: 0.4 });
    },
  },
  'folded-blanket': {
    w: 16, h: 8, grip: [0, -4], label: 'folded blanket',
    draw: (o = {}) => {
      const c = C(o, P.red), fold = y => rect(-7, y, 14, 2.4, c, { rx: 1.1 }) + rep(3, i => ln(-4.4 + i * 4.4, y + 0.2, -4.4 + i * 4.4, y + 2.2, 0.7, P.navy, 0.8)) + ln(-6.6, y + 1.2, 6.6, y + 1.2, 0.5, P.cream, 0.8);
      return fold(-2.4) + fold(-4.8) + fold(-7.2) + rep(6, i => ln(7.2, -6.6 + i * 1.2, 8.2, -6.4 + i * 1.2, 0.5));
    },
  },
  comforter: {
    w: 26, h: 13, grip: [0, -6], label: 'quilted comforter',
    draw: (o = {}) => {
      const c = C(o, P.sky), cols = [c, P.cream, P.rose, P.sage];
      return path('M-12 0Q-13.4 -2 -12.4 -4.4Q-13.6 -7 -12.4 -9.4Q-13.4 -12 -11 -12.4L11 -12.4Q13.4 -12 12.4 -9.4Q13.6 -7 12.4 -4.4Q13.4 -2 12 0Z', c)
        + rep(12, i => { const x = -11.2 + (i % 6) * 3.73, y = -12 + Math.floor(i / 6) * 4; return rect(x, y, 3.73, 4, cols[(i + Math.floor(i / 6)) % 4], { sw: 0.5, rx: 1.2 }) + circle(x + 1.86, y + 2, 0.2, INK, { sw: 0, op: 0.4 }); })
        + path('M-12.4 -4.4Q0 -2.6 12.4 -4.4', 'none', { sw: 1 }) + path('M-11 -2.4Q0 -0.8 11 -2.4', 'none', { sw: 0.5, op: 0.4 })
        + path('M-12 0Q-13.4 -2 -12.4 -4.4Q-13.6 -7 -12.4 -9.4Q-13.4 -12 -11 -12.4L11 -12.4Q13.4 -12 12.4 -9.4Q13.6 -7 12.4 -4.4Q13.4 -2 12 0Z', 'none');
    },
  },
  'shower-caddy': {
    w: 11, h: 24, grip: [0, -23], label: 'shower caddy',
    draw: (o = {}) => {
      const c = C(o, P.steel), tier = y => capsule([[-4.6, y], [4.6, y]], 0.5, c) + capsule([[-4.6, y], [-4.6, y - 3]], 0.4, c) + capsule([[4.6, y], [4.6, y - 3]], 0.4, c) + rep(4, i => ln(-2.6 + i * 1.8, y, -2.6 + i * 1.8, y - 2.4, 0.4));
      return capsule([[0, -23.6], [0, -1]], 0.5, c) + capsule(arc(0, -22.4, 1.2, 1.2, 180, 360, 6), 0.5, c)
        + rect(-4, -15.4, 2.4, 6, P.teal, { rx: 0.4 }) + rect(-3.6, -16.4, 1.6, 1, P.white, { sw: 0.6 }) + rect(-1, -14, 2.6, 4.6, P.white, { rx: 0.6 })
        + rect(2, -16, 2.2, 6.6, P.mustard, { rx: 0.4 }) + rect(2.4, -17, 1.4, 1, P.dark, { sw: 0.6 })
        + rect(-3.6, -4.8, 3.6, 3.2, P.rose, { rx: 1.2 }) + rect(0.8, -6, 3.4, 4.4, P.sea, { rx: 0.3 })
        + tier(-9.6) + tier(-1.4);
    },
  },
  'bath-mat': {
    w: 22, h: 4, grip: [0, -2], label: 'bath mat',
    draw: (o = {}) => {
      const c = C(o, P.sea);
      return poly([[-10, 0], [8, 0], [11, -3.6], [-7, -3.6]], c) + rep(22, i => circle(-8.4 + (i % 11) * 1.6 + (i > 10 ? 1.4 : 0), -1 - (i > 10 ? 1.6 : 0), 0.4, lite(c, 0.35), { sw: 0 }))
        + rect(-10, 0, 18, 0.8, dim(c, 0.2), { sw: 0.7 }) + poly([[8, 0], [11, -3.6], [11, -2.8], [8, 0.8]], dim(c, 0.3), { sw: 0.7 });
    },
  },
  plunger: {
    w: 8, h: 22, grip: [0, -16], label: 'plunger',
    draw: (o = {}) => capsule([[0, -21.6], [0, -5]], 1.2, P.wood) + path('M-3.4 -0.4Q-3.8 -4.6 -1.2 -5.8L1.2 -5.8Q3.8 -4.6 3.4 -0.4Z', C(o, P.red))
      + ellipse(0, -0.4, 3.6, 0.6, dim(C(o, P.red), 0.3), { sw: 0.9 }) + shine(-2.4, -3.6, -2, -1.4, 0.6) + circle(0, -21.6, 0.5, P.wood, { sw: 0.5 }),
  },
  'toilet-paper': {
    w: 7, h: 7.6, grip: [0, -3.6], label: 'toilet paper',
    draw: () => rect(-3.4, -7.2, 6.8, 6.6, P.white) + ellipse(0, -0.6, 3.4, 0.6, P.white, { sw: 0 }) + path('M-3.4 -0.6Q0 0.6 3.4 -0.6', 'none', { sw: 1.6 })
      + rep(3, i => ln(-2.6 + i * 2.2, -6, -2.6 + i * 2.2, -1.2, 0.4, undefined, 0.25))
      + ellipse(0, -7.2, 3.4, 1, P.white) + ellipse(0, -7.2, 1, 0.4, P.wood, { sw: 0.6 })
      + path('M-1.4 -6.4L1.8 -6.6L1.8 -0.8L1.2 -1.2L0.4 -0.6L-0.4 -1.2L-1.4 -0.6Z', P.white, { sw: 0.8 }) + ln(-1.4, -3.6, 1.8, -3.6, 0.4, undefined, 0.5, '0.3 0.3'),
  },
  'soap-dispenser': {
    w: 5, h: 10, grip: [0, -3.6], label: 'soap dispenser',
    draw: (o = {}) => {
      const c = C(o, P.sage);
      return rect(-2.2, -6.6, 4.4, 6.6, GLASS, { rx: 0.8 }) + rect(-2, -4.6, 4, 4.4, c, { sw: 0, rx: 0.6 }) + rect(-2.2, -6.6, 4.4, 6.6, 'none', { rx: 0.8 })
        + rect(-1, -7.6, 2, 1, P.steel, { sw: 0.7 }) + rect(-0.4, -9.4, 0.8, 1.8, P.steel, { sw: 0.6 }) + capsule([[-0.2, -9.6], [2.4, -9.6]], 0.6, P.steel)
        + shine(-1.4, -5.6, -1.4, -1.2, 0.6);
    },
  },
  'laundry-hamper': {
    w: 18, h: 28, grip: [0, -18], label: 'laundry hamper',
    draw: (o = {}) => {
      const c = C(o, P.sand);
      return path('M-5 -20Q-6 -25 -2.4 -24.6L-1 -20Z', P.blue) + capsule([[3, -20], [5, -25], [7, -27]], 1.2, P.red)
        + poly([[-7, 0], [7, 0], [8, -20], [-8, -20]], c) + rep(6, i => ln(-7.6 + i * 0.2, -17 + i * 3, 7.6 - i * 0.2, -17 + i * 3, 0.5, undefined, 0.45))
        + rep(7, i => ln(-6 + i * 2, -20, -5.4 + i * 1.8, 0, 0.4, undefined, 0.3))
        + rect(-8.6, -21, 17.2, 1.6, dim(c, 0.15), { rx: 0.6 }) + rect(-2, -16, 4, 1.8, INK, { sw: 0, rx: 0.9 });
    },
  },
  'drying-rack': {
    w: 36, h: 40, grip: [0, -36], ground: true, label: 'clothes drying rack',
    draw: (o = {}) => {
      const c = C(o, P.white);
      return capsule([[-15, 0], [13, -33]], 0.8, c) + capsule([[15, 0], [-13, -33]], 0.8, c)
        + capsule([[-16, -33], [16, -33]], 0.6, c) + capsule([[-12, -24], [12, -24]], 0.5, c)
        + path('M-14 -33.6L-7 -33.6L-7 -18L-14 -18Z', P.blue) + rep(3, i => ln(-13.4, -21 + i * 0.9, -7.6, -21 + i * 0.9, 0.5, P.white, 0.8))
        + path('M-4 -33.6L5 -33.6L8 -30L6.4 -28.6L5 -30L5 -21L-4 -21L-4 -30L-5.4 -28.6L-7 -30Z', P.mustard)
        + path('M8.4 -33L8.4 -27L10.6 -26L11 -27.4L9.8 -28.2L9.8 -33Z', P.red, { sw: 0.9 }) + path('M11.6 -33L11.6 -27.6L13.8 -26.6L14.2 -28L13 -28.8L13 -33Z', P.red, { sw: 0.9 })
        + path('M-2 -24.6L4 -24.6L3.4 -20.4L0.8 -19.8L-1.4 -20.4Z', P.rose, { sw: 0.9 })
        + capsule([[-16, -33.4], [16, -33.4]], 0.4, c) + rep(4, i => circle(-10 + i * 7, -33.4, 0.4, P.steel, { sw: 0.3 }));
    },
  },
  clothespins: {
    w: 12, h: 6, grip: [0, -2], label: 'clothespins',
    draw: () => {
      const pin = (x, y, a) => rot(a, x, y, path(`M${x - 5} ${y - 0.4}L${x + 4.6} ${y - 1.2}Q${x + 5} ${y - 0.6} ${x + 4.6} ${y - 0.2}L${x - 5} ${y}Z`, P.wood, { sw: 0.8 })
        + path(`M${x - 5} ${y + 0.4}L${x + 4.6} ${y + 1.2}Q${x + 5} ${y + 0.6} ${x + 4.6} ${y + 0.2}L${x - 5} ${y}Z`, P.wood, { sw: 0.8 })
        + rect(x - 0.6, y - 1.1, 1.6, 2.2, P.steel, { sw: 0.6, rx: 0.4 }) + ln(x - 0.2, y - 1.1, x - 0.2, y + 1.1, 0.3) + ln(x + 0.6, y - 1.1, x + 0.6, y + 1.1, 0.3));
      return pin(0, -1.4, 0) + pin(0.6, -3.8, -10);
    },
  },
  hangers: {
    w: 17, h: 11, grip: [0, -10], label: 'clothes hangers',
    draw: () => capsule([[1.4, -5.6], [1.4, -8.6], ...arc(2.3, -9, 0.9, 1, 180, 360, 5)], 0.4, P.steel)
      + capsule([[-7, -1.6], [1.4, -5.6], [8.4, -1.6], [-7, -1.6]], 0.35, P.steel)
      + capsule([[0, -4.6], [0, -8.6], ...arc(0.9, -9, 0.9, 1, 180, 360, 5)], 0.5, P.steel)
      + path('M-7.8 -0.6Q-7.8 -1.6 -6.8 -2L-1.4 -4.4Q0 -5 1.4 -4.4L6.8 -2Q7.8 -1.6 7.8 -0.6Q7.8 0 7 0L-7 0Q-7.8 0 -7.8 -0.6Z', P.wood)
      + path('M-6.4 -1.4L-1.2 -3.6Q0 -4 1.2 -3.6L6.4 -1.4Z', P.cream, { sw: 0.7 }) + ln(-5.6, -1.4, 5.6, -1.4, 0.8, P.woodDark),
  },
  'toilet-brush': {
    w: 6, h: 17, grip: [0, -14], label: 'toilet brush',
    draw: (o = {}) => {
      const c = C(o, P.white);
      return capsule([[0, -16.4], [0, -6]], 0.9, c) + circle(0, -16.6, 0.6, c, { sw: 0.6 })
        + path('M-2.6 0L2.6 0L3 -6.4L-3 -6.4Z', c) + rect(-3.3, -7, 6.6, 1, dim(c, 0.1), { rx: 0.4, sw: 0.8 }) + shine(-2, -5.4, -1.8, -1, 0.6);
    },
  },
  'tissue-box': {
    w: 11, h: 9, grip: [0, -3], label: 'tissue box',
    draw: (o = {}) => {
      const c = C(o, P.sea);
      return block(-5, -5.4, 8.6, 5.4, 4, c) + ellipse(0.2, -6.3, 2.4, 0.5, dim(c, 0.4), { sw: 0.6 })
        + path('M-1 -6.4Q-1.6 -8.4 0 -8.8Q0.6 -7.6 2 -8.6Q1.6 -7 1.4 -6.4Z', P.white, { sw: 0.8 })
        + rep(3, i => circle(-2.8 + i * 2.6, -2.8, 0.6, P.white, { sw: 0 }));
    },
  },
  'bathroom-scale': {
    w: 13, h: 6, grip: [0, -2], label: 'bathroom scale',
    draw: (o = {}) => {
      const c = C(o, P.white);
      return rect(-6, -1.4, 12, 1.4, dim(c, 0.12), { rx: 0.4 }) + poly([[-6, -1.4], [6, -1.4], [4.8, -5.6], [-4.8, -5.6]], c)
        + ellipse(0, -4.6, 2, 0.7, P.cream, { sw: 0.7 }) + ln(0, -4.6, 0.8, -5.1, 0.5, P.red) + ln(-1.4, -4.6, 1.4, -4.6, 0.3, undefined, 0.5, '0.2 0.2')
        + poly([[-5.2, -1.8], [-1, -1.8], [-1.2, -3.6], [-4.6, -3.6]], P.gray, { sw: 0.6 }) + poly([[5.2, -1.8], [1, -1.8], [1.2, -3.6], [4.6, -3.6]], P.gray, { sw: 0.6 });
    },
  },
  'hot-water-bottle': {
    w: 9, h: 13, grip: [0, -11], label: 'hot water bottle',
    draw: (o = {}) => {
      const c = C(o, P.rust);
      return path('M-1.4 -10L-1.4 -9Q-4.2 -8.6 -4.2 -6L-4.2 -1Q-4.2 0 -3.2 0L3.2 0Q4.2 0 4.2 -1L4.2 -6Q4.2 -8.6 1.4 -9L1.4 -10Z', c)
        + rep(6, i => ln(-3, -7 + i * 1.1, 3, -7 + i * 1.1, 0.5, undefined, 0.4)) + rect(-1.4, -12, 2.8, 2, P.dark, { rx: 0.4, sw: 0.9 })
        + ln(-1.4, -11, 1.4, -11, 0.4, P.gray);
    },
  },
  // ---- cleaning ---------------------------------------------------------
  'spray-bottle': {
    w: 8, h: 14, grip: [0.6, -10.4], label: 'spray bottle',
    draw: (o = {}) => {
      const c = C(o, P.sky);
      return path('M-2.6 0L2.6 0Q3 -5 2.2 -8L-1.2 -8Q-3 -5 -2.6 0Z', mix(c, P.white, 0.4)) + path('M-2.6 -0.4L2.6 -0.4Q2.9 -3.6 2.5 -5.4L-2.5 -5.4Q-2.9 -3.6 -2.6 -0.4Z', c, { sw: 0 })
        + path('M-2.6 0L2.6 0Q3 -5 2.2 -8L-1.2 -8Q-3 -5 -2.6 0Z', 'none') + rect(-1.6, -4.4, 3.4, 2.4, P.white, { sw: 0.6 }) + ln(-1, -3.6, 1.2, -3.6, 0.4) + ln(-1, -2.8, 0.6, -2.8, 0.4)
        + rect(-1.2, -9, 3.2, 1.2, P.white, { sw: 0.9, rx: 0.3 }) + path('M-1 -9L-1 -12.4L-3.4 -12.4L-3.8 -13.4L2.2 -13.4Q3 -11.6 2 -9Z', P.white)
        + capsule([[-1.4, -11.6], [-2, -9]], 0.7, P.white) + rect(-4.4, -13.2, 1, 0.8, P.red, { sw: 0.6 });
    },
  },
  dustpan: {
    w: 14, h: 10, grip: [4.6, -9], label: 'dustpan and brush',
    draw: (o = {}) => {
      const c = C(o, P.red);
      return capsule([[2, -4], [5, -9.2]], 1.4, c)
        + path('M-6.6 0L4.6 0L4 -4.6L-5 -4.6Z', c) + path('M-6.6 0L4.6 0L4.4 -0.8L-6.4 -0.8Z', dim(c, 0.2), { sw: 0.6 })
        + rep(5, i => ln(-4.4 + i * 1.8, -1.6, -3.4 + i * 1.6, -4, 0.4, undefined, 0.35)) + dots([[-2, -1.6], [-1.2, -1.2], [0.4, -1.6], [1, -1.1]], 0.25)
        + rot(-8, -3, -6, rect(-7, -7.6, 8, 1.8, P.wood, { rx: 0.6 }) + rep(9, i => ln(-6.6 + i * 0.9, -5.8, -6.8 + i * 0.9, -4.6, 0.5)) + rect(1, -7.2, 3, 1.1, P.wood, { rx: 0.5, sw: 0.9 }));
    },
  },
  'dust-mop': {
    w: 16, h: 72, grip: [0, -44], label: 'flat dust mop',
    draw: (o = {}) => {
      const c = C(o, P.sea);
      return capsule([[0, -71], [0, -48]], 0.9, P.steel) + capsule([[0, -48], [0, -26]], 0.9, c) + capsule([[0, -26], [0, -4.4]], 0.9, P.steel)
        + rect(-0.8, -48.8, 1.6, 1.6, P.dark, { sw: 0.6 }) + rect(-0.8, -26.8, 1.6, 1.6, P.dark, { sw: 0.6 }) + rect(-1, -72.4, 2, 2.4, c, { rx: 0.8, sw: 0.9 })
        + circle(0, -3.6, 1, P.dark, { sw: 0.8 }) + poly([[-7.6, -0.4], [7.6, -0.4], [6.4, -3], [-6.4, -3]], c)
        + rect(-7.8, -1, 15.6, 1, P.white, { sw: 0.7, rx: 0.3 }) + rep(10, i => ln(-7 + i * 1.55, -0.1, -7 + i * 1.55, 0.3, 0.4, P.gray));
    },
  },
  'kitchen-trash-can': {
    w: 18, h: 30, grip: [0, -28], ground: true, label: 'step trash can',
    draw: (o = {}) => {
      const c = C(o, P.steel);
      return rect(-3, -1.6, 6, 1.6, BLK, { rx: 0.5, sw: 0.9 })
        + path('M-7.4 -1L-8 -24L8 -24L7.4 -1Q7.4 0 6.4 0L-6.4 0Q-7.4 0 -7.4 -1Z', c)
        + shine(-6, -21, -5.6, -4, 1) + ln(-7.6, -3.4, 7.6, -3.4, 0.5, undefined, 0.4)
        + path('M-6 -24L-6.4 -25.4L-3 -24.8L0 -25.6L3.4 -24.8L6.6 -25.6L6 -24Z', P.dark, { sw: 0.8 })
        + path('M-8.4 -24.6Q-8.4 -28.4 0 -28.4Q8.4 -28.4 8.4 -24.6Z', lite(c, 0.15)) + rect(-8.6, -25, 17.2, 1, c, { rx: 0.4, sw: 1 })
        + rect(-1.4, -28.8, 2.8, 0.9, P.dark, { sw: 0.6, rx: 0.3 });
    },
  },
  'recycling-bag': {
    w: 18, h: 24, grip: [0, -22], label: 'bag of recycling',
    draw: (o = {}) => {
      const c = mix(C(o, P.blue), P.white, 0.45);
      return rect(-5.4, -13, 3, 9, mix(P.green, P.white, 0.3), { rx: 1 }) + rect(-4.8, -14.4, 1.8, 1.6, P.white, { sw: 0.6 })
        + rect(-0.6, -10, 4.4, 7.4, P.red, { rx: 0.4 }) + ln(-0.6, -9.2, 3.8, -9.2, 0.5) + ellipse(3, -14, 2, 3, P.white, { rx: 1 }) + rect(4.4, -9, 3, 6, mix(P.sky, P.white, 0.4), { rx: 1 })
        + poly([[-1.4, -18.4], [-3.6, -21.6], [-1.4, -21], [0, -22.6], [1.4, -21], [3.6, -21.8], [1.4, -18.4]], c)
        + path('M-7.4 0Q-10 -7 -8 -13Q-6 -18 -1.4 -18.4L1.4 -18.4Q6 -18 8 -13Q10 -7 7.4 0Z', c, { op: 0.75 })
        + path('M-7.4 0Q-10 -7 -8 -13Q-6 -18 -1.4 -18.4L1.4 -18.4Q6 -18 8 -13Q10 -7 7.4 0Z', 'none')
        + path('M-6 -14Q-3 -12 -2 -6M5 -15Q4 -10 6 -5', 'none', { sw: 0.5, op: 0.4 }) + ln(-1.6, -18.6, 1.6, -18.6, 1.2, P.white);
    },
  },
  'rubber-gloves': {
    w: 12, h: 13, grip: [0, -3], label: 'rubber gloves',
    draw: (o = {}) => {
      const c = C(o, P.yellow), glove = () => path('M-2.6 0L-2.6 -5L-4 -7.6Q-4.4 -8.6 -3.4 -8.6L-2.2 -7L-2.2 -10.6Q-2.2 -11.4 -1.4 -11.4Q-0.8 -11.4 -0.8 -10.6L-0.8 -12Q-0.8 -12.8 0 -12.8Q0.6 -12.8 0.6 -12L0.6 -11.4Q0.8 -12 1.4 -11.8Q2 -11.6 2 -10.8L2 -10Q2.6 -10.4 3 -10Q3.4 -9.6 3.2 -8.8L2.6 -5L2.6 0Z', c)
        + ln(-2.6, -1.4, 2.6, -1.4, 0.5, undefined, 0.5) + path('M-0.8 -10.6L-0.8 -7.6M0.6 -11.4L0.6 -7.6M2 -10L2 -7.4', 'none', { sw: 0.4, op: 0.5 });
      return rot(-10, -2, 0, mv(-2.2, 0, glove())) + rot(12, 2, 0, mv(2.6, 0, glove()));
    },
  },
  'paper-towels': {
    w: 8, h: 14, grip: [0, -13.4], label: 'paper towels on a holder',
    draw: () => ellipse(0, -0.6, 3.6, 0.8, P.woodDark) + capsule([[0, -1], [0, -13.4]], 0.6, P.woodDark)
      + rect(-3, -12.2, 6, 11, P.white) + rep(3, i => ln(-3, -9 + i * 3, 3, -9 + i * 3, 0.4, undefined, 0.4, '0.4 0.3'))
      + path('M3 -11L3 -3Q4 -2.6 4.4 -1.6L3 -1.2', 'none', { sw: 0.7 }) + rep(3, i => circle(-1.4 + i * 1.4, -7.4, 0.35, P.sky, { sw: 0 }))
      + ellipse(0, -12.2, 3, 0.7, P.white) + ellipse(0, -12.2, 0.9, 0.3, P.wood, { sw: 0.5 }) + circle(0, -13.6, 0.6, P.woodDark, { sw: 0.6 }),
  },
  'bleach-jug': {
    w: 9, h: 15, grip: [3, -11], label: 'bleach jug',
    draw: (o = {}) => {
      const c = C(o, P.white);
      return path('M-4 -1Q-4 0 -3 0L3.4 0Q4.4 0 4.4 -1L4.4 -11Q4.4 -12.4 3 -12.4L0.8 -12.4L-1.4 -12.4Q-4 -11.4 -4 -8.6Z', c)
        + path('M1.4 -11.4L3.2 -11.4L3.2 -7.4L1.4 -7.4Z', INK, { sw: 0 }) + rect(-2.2, -13.8, 2.4, 1.6, P.blue, { rx: 0.3 })
        + rect(-3.4, -6.6, 7, 4.6, P.blue, { sw: 0.7, rx: 0.4 }) + text(0.1, -4.6, 'BLEACH', { size: 1.2, fill: P.white, weight: 'bold' })
        + ln(-2.6, -3.2, 2.8, -3.2, 0.4, P.white) + shine(-3.2, -9, -3.2, -7.6, 0.7);
    },
  },
  'dish-soap': {
    w: 4.4, h: 11, grip: [0, -4], label: 'dish soap',
    draw: (o = {}) => {
      const c = C(o, P.green);
      return path('M-1.8 0L1.8 0Q2.2 -4 1.6 -7.4Q1 -8.4 0 -8.4Q-1 -8.4 -1.6 -7.4Q-2.2 -4 -1.8 0Z', c)
        + rect(-0.8, -9.8, 1.6, 1.6, P.white, { rx: 0.3, sw: 0.8 }) + rect(-0.3, -10.8, 0.6, 1, P.white, { sw: 0.6 })
        + ellipse(0, -4, 1.2, 1.6, P.white, { sw: 0.6 }) + circle(0, -4.2, 0.5, P.yellow, { sw: 0.4 }) + shine(-1.2, -6.6, -1.3, -1.2, 0.6)
        + circle(2.4, -8.6, 0.5, P.white, { sw: 0.5, op: 0.8 }) + circle(2.8, -9.8, 0.35, P.white, { sw: 0.4, op: 0.8 });
    },
  },
  'scrub-brush': {
    w: 11, h: 5, grip: [0, -3], label: 'scrub brush',
    draw: (o = {}) => rect(-4.8, -1.8, 9.6, 1.8, P.mustard, { sw: 0.9 }) + rep(13, i => ln(-4.2 + i * 0.7, -1.6, -4.3 + i * 0.7, 0, 0.4, undefined, 0.6))
      + path('M-5.4 -1.6Q-5.6 -4.4 -2.6 -4.6L2.6 -4.6Q5.6 -4.4 5.4 -1.6Z', C(o, P.wood)) + ellipse(0, -3.4, 2, 0.6, dim(C(o, P.wood), 0.3), { sw: 0.5 }),
  },
  'feather-duster': {
    w: 9, h: 24, grip: [0, -4], label: 'feather duster',
    draw: () => capsule([[0, -1], [0, -12]], 1, P.woodDark) + rect(-0.9, -12.6, 1.8, 1.4, P.mustard, { sw: 0.7 })
      + capsule(arc(0, 0.4, 0.8, 0.8, 0, 180, 5), 0.3, P.dark)
      + [[-3.6, -18, -20], [3.6, -18, 20], [-2, -21, -8], [2, -21, 8], [0, -17, 0]].map(([x, y, a]) => rot(a, x, y, path(`M${x} ${y + 6}Q${x - 2.8} ${y} ${x} ${y - 6}Q${x + 2.8} ${y} ${x} ${y + 6}Z`, [P.plum, P.plum, P.rose, P.rose, P.mustard][Math.abs(a) % 3], { sw: 0.8 })
        + ln(x, y + 5.6, x, y - 5.2, 0.4, undefined, 0.5) + rep(3, i => ln(x, y - 3 + i * 2.4, x - 1.4, y - 4 + i * 2.4, 0.35, undefined, 0.4) + ln(x, y - 3 + i * 2.4, x + 1.4, y - 4 + i * 2.4, 0.35, undefined, 0.4)))).join(''),
  },
  'lint-roller': {
    w: 5, h: 12, grip: [0, -3], label: 'lint roller',
    draw: (o = {}) => capsule([[0, -0.6], [0, -5.6]], 1.4, C(o, P.blue)) + capsule([[0, -5.6], [0, -6.6]], 0.5, P.steel)
      + rect(-2.4, -11.8, 4.8, 5.4, P.white, { rx: 1.2 }) + rep(3, i => ln(-2.2, -10.4 + i * 1.6, 2.2, -10.6 + i * 1.6, 0.4, undefined, 0.4))
      + dots([[-1, -9.4], [0.8, -8], [-0.4, -7.2]], 0.22, P.dark) + path('M1 -10.6q0.6 0.4 0.2 0.9', 'none', { sw: 0.3 }),
  },

  // ---- baby and kid gear ------------------------------------------------
  'baby-bottle': {
    w: 4, h: 10, grip: [0, -4], label: 'baby bottle',
    draw: () => path('M-0.5 -9.8Q0 -10.4 0.5 -9.8L0.8 -8L-0.8 -8Z', P.sand, { sw: 0.7 }) + path('M-1.4 -7.2Q-1.2 -8.4 0 -8.4Q1.2 -8.4 1.4 -7.2Z', P.sand, { sw: 0.7 })
      + rect(-1.8, -7.4, 3.6, 1.2, P.sky, { rx: 0.3, sw: 0.8 }) + rect(-1.6, -6.2, 3.2, 6.2, GLASS, { rx: 0.7 })
      + rect(-1.5, -4, 3, 3.9, P.white, { sw: 0, rx: 0.6 }) + rect(-1.6, -6.2, 3.2, 6.2, 'none', { rx: 0.7 }) + rep(3, i => ln(0.6, -1.6 - i * 1.3, 1.4, -1.6 - i * 1.3, 0.35)),
  },
  'diaper-bag': {
    w: 19, h: 22, grip: [0, -21], label: 'diaper bag',
    draw: (o = {}) => {
      const c = C(o, P.sage);
      return capsule([[-6, -12], [-5, -20.4], [5, -20.4], [6, -12]], 1.1, dim(c, 0.3))
        + rect(-3, -13.6, 4.4, 3, P.white, { rx: 0.6 }) + rect(-2.4, -13.4, 1.6, 1, P.sky, { sw: 0.5 })
        + path('M-8.6 -1Q-8.6 0 -7.6 0L7.6 0Q8.6 0 8.6 -1L8 -12.6L-8 -12.6Z', c) + rep(8, i => circle(-6 + (i % 4) * 4 + (i > 3 ? 2 : 0), -10.4 + Math.floor(i / 4) * 2.6, 0.4, P.white, { sw: 0 }))
        + rect(-6, -6.4, 12, 5.4, lite(c, 0.25), { rx: 0.6, sw: 0.9 }) + ln(-6, -5.4, 6, -5.4, 0.5, undefined, 0.5, '0.4 0.3')
         + rect(8.4, -9.4, 1.8, 4.4, mix(P.sky, P.white, 0.3), { rx: 0.5, sw: 0.8 });
    },
  },
  pacifier: {
    w: 6, h: 6, grip: [0, -5], label: 'pacifier',
    draw: (o = {}) => {
      const c = C(o, P.sky);
      return capsule(arc(0, -4.4, 1.2, 1.2, 160, 380, 8), 0.4, c) + ellipse(0, -2.8, 2.8, 1.4, c) + circle(-1.6, -2.8, 0.35, P.white, { sw: 0.3 }) + circle(1.6, -2.8, 0.35, P.white, { sw: 0.3 })
        + circle(0, -2.8, 0.7, lite(c, 0.4), { sw: 0.6 }) + path('M-0.8 -1.6Q-1.2 0 0 0Q1.2 0 0.8 -1.6Z', P.sand, { sw: 0.7 });
    },
  },
  'baby-bouncer': {
    w: 26, h: 20, grip: [0, -16], ground: true, label: 'baby bouncer',
    draw: (o = {}) => {
      const c = C(o, P.mustard);
      return capsule([[-12, 0], [10, 0], [8, -3], [-6, -12], [-11, -14]], 0.6, P.steel)
        + path('M-11 -16Q-12 -10 -5 -7L6 -4Q9 -3.4 9.6 -5.6Q9 -8 6 -8L-3 -10Q-7 -12 -8 -17Z', c)
        + rep(5, i => circle(-6 + i * 3, -8.6 + i * 0.9, 0.5, P.white, { sw: 0 })) + rect(-3, -8.8, 5, 1, P.dark, { sw: 0.5, rx: 0.3 })
        + capsule([[-9, -10], [-6, -18.6], [6, -18.6], [8, -4.6]], 0.6, P.steel)
        + ln(-2, -18.6, -2, -16, 0.4) + circle(-2, -15.2, 1, P.red, { sw: 0.7 }) + ln(2.4, -18.6, 2.4, -15.4, 0.4) + poly([[2.4, -15.6], [3.6, -13.4], [1.2, -13.4]], P.yellow, { sw: 0.7 })
        + capsule([[-12, 0], [10, 0]], 0.6, P.steel);
    },
  },
  'car-seat': {
    w: 24, h: 20, grip: [0, -19.4], label: 'infant car seat',
    draw: (o = {}) => {
      const c = C(o, P.navy);
      return path('M-11 -12Q-12 -17 -7.6 -17.6Q-4 -18 -3.4 -14L-6 -11Z', c) + rep(3, i => ln(-10.6 + i * 2, -16.6 + i * 0.2, -8.8 + i * 2, -12.6 + i * 0.4, 0.4, undefined, 0.4))
        + path('M-10.6 -10Q-11.4 -1.6 -6 0L8 0Q11 0 10.4 -3Q9.6 -5.6 5 -6L-1 -6.4Q-4.6 -7.4 -6.4 -12Z', P.gray)
        + path('M-8.8 -9Q-9.2 -3.2 -5.6 -2.2L7.4 -2.2Q8.6 -2.4 8.2 -3.6Q7.4 -4.4 4.6 -4.6L-1.6 -5Q-5 -6 -6.4 -10Z', c)
        + ln(-5.4, -7, -3, -3, 0.7, P.dark) + rect(-3.6, -4.4, 1.4, 1, P.red, { sw: 0.5 })
        + capsule(arc(0, -6.6, 9.4, 12.6, 196, 344, 12), 1.3, P.gray)
        + circle(-9, -10, 1.2, P.dark, { sw: 0.8 }) + circle(9, -10, 1.2, P.dark, { sw: 0.8 }) + rect(-2.4, -20.2, 4.8, 1.6, BLK, { rx: 0.6, sw: 0.8 });
    },
  },
  'baby-monitor': {
    w: 6, h: 10, grip: [0, -3], label: 'baby monitor',
    draw: (o = {}) => {
      const c = C(o, P.white);
      return capsule([[1.6, -6.4], [1.6, -9.6]], 0.6, P.gray) + circle(1.6, -9.8, 0.4, P.gray, { sw: 0.4 })
        + rect(-2.4, -7, 4.8, 7, c, { rx: 1 }) + rect(-1.8, -6.4, 3.6, 3, INK, { rx: 0.3, sw: 0.6 })
        + circle(-0.6, -5.2, 0.5, mix(P.sea, P.white, 0.3), { sw: 0 }) + ellipse(0.4, -4.4, 1, 0.5, mix(P.sea, P.white, 0.3), { sw: 0 })
        + rep(3, i => circle(-1 + i, -1.6, 0.3, i === 1 ? P.green : P.gray, { sw: 0.3 }));
    },
  },
  'sippy-cup': {
    w: 7, h: 8, grip: [0, -3], label: 'sippy cup',
    draw: (o = {}) => {
      const c = C(o, P.orange);
      return capsule([[-2.4, -5], [-3.6, -5], [-3.6, -2.6], [-2.4, -2.6]], 0.7, P.sky) + capsule([[2.4, -5], [3.6, -5], [3.6, -2.6], [2.4, -2.6]], 0.7, P.sky)
        + path('M-2.2 0L2.2 0L2.6 -5.6L-2.6 -5.6Z', c) + rep(3, i => circle(-1.2 + i * 1.2, -2.8 + (i % 2) * 0.8, 0.35, P.white, { sw: 0 }))
        + rect(-2.9, -6.6, 5.8, 1.2, P.sky, { rx: 0.4 }) + path('M-0.8 -6.6L-0.4 -8L0.4 -8L0.8 -6.6Z', P.sky, { sw: 0.8 });
    },
  },

  // ---- storage ----------------------------------------------------------
  'file-box': {
    w: 20, h: 14, grip: [0, -9], label: 'file box',
    draw: () => block(-9.6, -12, 16, 12, 6, K) + rect(-10, -12.6, 16.8, 2.6, mix(K, P.white, 0.25), { rx: 0.3 })
      + poly([[6.8, -12.6], [9.8, -15], [9.8, -12.4], [6.8, -10]], mix(K, INK, 0.2), { sw: 0.8 })
      + rect(-4.8, -8.4, 6.4, 1.8, mix(K, INK, 0.5), { rx: 0.9, sw: 0.8 }) + rect(-6, -5.2, 8.8, 3.4, P.white, { sw: 0.7 })
      + text(-1.6, -3.1, 'TAXES 2019', { size: 1.4 }) + ln(-5.4, -2.4, 2.2, -2.4, 0.3),
  },
  'storage-bin': {
    w: 24, h: 14, grip: [0, -12], label: 'plastic storage bin',
    draw: (o = {}) => {
      const c = C(o, P.blue);
      return rect(-8, -9, 5, 7, P.red, { rx: 0.6, sw: 0.8 }) + rect(-2, -8, 7, 6, P.cream, { rx: 0.4, sw: 0.8 }) + circle(7, -5, 2.4, P.mustard, { sw: 0.8 })
        + poly([[-10, 0], [10, 0], [11, -11], [-11, -11]], mix(P.white, P.sky, 0.3), { op: 0.6 })
        + poly([[-10, 0], [10, 0], [11, -11], [-11, -11]], 'none') + ln(-9.6, -2, 9.6, -2, 0.5, undefined, 0.4) + shine(-9.4, -9, -8.8, -3, 0.8)
        + rect(-12, -13, 24, 2.4, c, { rx: 0.6 }) + rect(-12.8, -11.6, 2, 2.6, c, { rx: 0.4, sw: 0.9 }) + rect(10.8, -11.6, 2, 2.6, c, { rx: 0.4, sw: 0.9 });
    },
  },
  'plastic-tub': {
    w: 18, h: 7, grip: [8, -6], label: 'plastic wash tub',
    draw: (o = {}) => {
      const c = C(o, P.red);
      return path('M-7.6 -6Q-7.4 -0.6 -6 0L6 0Q7.4 -0.6 7.6 -6Z', c) + ellipse(0, -6, 8.4, 1.6, dim(c, 0.15))
        + ellipse(0, -5.8, 7.2, 1.1, mix(P.sky, P.white, 0.3), { sw: 0.7 }) + circle(-2, -5.8, 0.5, P.white, { sw: 0.4 }) + circle(-1.2, -6.2, 0.35, P.white, { sw: 0.4 })
        + rect(-9, -6.6, 2.2, 1.2, c, { rx: 0.4, sw: 0.9 }) + rect(6.8, -6.6, 2.2, 1.2, c, { rx: 0.4, sw: 0.9 }) + shine(-6.4, -4.4, -5.6, -1.2, 0.7);
    },
  },
  shoebox: {
    w: 15, h: 8, grip: [0, -3], label: 'shoebox',
    draw: (o = {}) => {
      const c = C(o, P.orange);
      return block(-6.4, -5.4, 11, 5.4, 5, c) + rot(-6, 0, -6, poly([[-6.8, -6], [4.8, -6], [7.8, -8.2], [-3.8, -8.2]], lite(c, 0.25)) + rect(-6.8, -6, 11.6, 1.6, c, { sw: 1 }))
        + path('M-2 -5.6Q0 -7 2 -5.6', 'none', { sw: 0.6, stroke: P.white }) + rect(-5, -3, 4, 2, P.white, { sw: 0.5 }) + ln(-4.6, -2.3, -1.4, -2.3, 0.3) + ln(-4.6, -1.6, -2.2, -1.6, 0.3);
    },
  },
  footlocker: {
    w: 32, h: 18, grip: [-13, -10], ground: true, label: 'footlocker trunk',
    draw: (o = {}) => {
      const c = C(o, P.navy);
      return block(-15, -14, 26, 14, 8, c) + ln(-15, -10, 11, -10, 1) + rect(-15, -14, 26, 14, 'none')
        + [[-15, -14], [8.6, -14], [-15, -2.4], [8.6, -2.4]].map(([x, y]) => rect(x, y, 2.4, 2.4, P.mustard, { sw: 0.7 })).join('')
        + rect(-8, -11.4, 2.2, 3, P.mustard, { sw: 0.7, rx: 0.3 }) + rect(3, -11.4, 2.2, 3, P.mustard, { sw: 0.7, rx: 0.3 }) + rect(-2.2, -10.8, 2.4, 2.6, P.mustard, { sw: 0.7, rx: 0.4 })
        + capsule([[-16, -8], [-16.8, -8], [-16.8, -5], [-16, -5]], 0.6, BLK) + rep(2, i => ln(-15, -6 + i * 3, 11, -6 + i * 3, 0.5, undefined, 0.3));
    },
  },

  // ---- household odds ---------------------------------------------------
  'fire-extinguisher': {
    w: 8, h: 17, grip: [0.6, -15], label: 'fire extinguisher',
    draw: (o = {}) => {
      const c = C(o, P.red);
      return capsule([[1.4, -14], [3.4, -13], [3.8, -6], [3, -3]], 0.6, BLK) + rect(2.4, -3.6, 1.2, 1.6, BLK, { sw: 0.6, rx: 0.3 })
        + rect(-2.6, -12.6, 5.2, 12.6, c, { rx: 1.8 }) + rect(-2.6, -9, 5.2, 4.4, P.white, { sw: 0.7 }) + ln(-1.8, -7.8, 1.8, -7.8, 0.4) + ln(-1.8, -6.8, 1, -6.8, 0.4) + ln(-1.8, -5.8, 1.4, -5.8, 0.4)
        + shine(-1.8, -11.4, -1.8, -9.6, 0.8) + rect(-0.8, -14, 1.6, 1.6, P.steel, { sw: 0.7 }) + circle(-1.6, -13.4, 0.8, P.white, { sw: 0.6 })
        + poly([[-0.6, -14], [3.6, -15], [3.6, -14.4], [0.6, -13.4]], P.dark, { sw: 0.7 }) + poly([[-0.6, -15.4], [3.2, -16.6], [3.4, -16], [0.6, -14.8]], P.dark, { sw: 0.7 })
        + ln(-0.6, -14.8, 0.4, -15.8, 0.4, P.mustard);
    },
  },
  'smoke-detector': {
    w: 9, h: 4, grip: [0, -2], label: 'smoke detector',
    draw: () => ellipse(0, -1.6, 4.4, 1.6, P.white) + ellipse(0, -1.8, 3.2, 1.1, 'none', { sw: 0.5, op: 0.6 })
      + rep(6, i => path(`M${-2.4 + i * 0.95} -2.4q0.3 0.5 0 1`, 'none', { sw: 0.4, op: 0.7 })) + circle(0, -1.9, 0.6, P.gray, { sw: 0.5 })
      + circle(2.4, -1, 0.3, P.red, { sw: 0.3 }) + path('M-4.4 -1.6Q-4.4 -0.4 0 0Q4.4 -0.4 4.4 -1.6', 'none', { sw: 1 }),
  },
  'power-strip': {
    w: 16, h: 6, grip: [-6, -2], label: 'power strip',
    draw: (o = {}) => capsule([[-7, -1.6], [-9, -2], [-9.6, -4], [-8.6, -5.6]], 0.5, P.dark)
      + block(-7, -2.4, 14, 2.4, 3, C(o, P.white), { rx: 0.4 })
      + rep(4, i => ellipse(-3.6 + i * 2.6, -3.1, 0.7, 0.3, P.dark, { sw: 0 })) + rect(-6.4, -3.6, 1.4, 0.8, P.red, { sw: 0.5, rx: 0.2 })
      + rect(2.8, -5.4, 1.6, 2, P.dark, { sw: 0.6 }) + capsule([[3.6, -5.4], [4, -7], [6.4, -7.4]], 0.4, P.dark),
  },
  'light-bulb': {
    w: 4.4, h: 7, grip: [0, -2], label: 'light bulb',
    draw: (o = {}) => path('M-1 -2.6Q-1 -3.6 -1.8 -4.4Q-2.6 -5.4 -2 -6.4Q-1.2 -7.2 0 -7.2Q1.2 -7.2 2 -6.4Q2.6 -5.4 1.8 -4.4Q1 -3.6 1 -2.6Z', C(o, mix(P.glow, P.white, 0.4)))
      + path('M-0.6 -2.8L-0.4 -4.6L0 -4L0.4 -4.6L0.6 -2.8', 'none', { sw: 0.35 })
      + rect(-1.1, -2.6, 2.2, 1.8, P.steel, { sw: 0.7 }) + ln(-1.1, -2, 1.1, -1.8, 0.35) + ln(-1.1, -1.4, 1.1, -1.2, 0.35)
      + path('M-0.6 -0.8L0.6 -0.8L0 0Z', P.dark, { sw: 0.5 }) + shine(-1.4, -6, -1.6, -5, 0.5),
  },
  batteries: {
    w: 6, h: 7, grip: [0, -3], label: 'batteries',
    draw: () => {
      const cell = x => rect(x - 0.9, -5.8, 1.8, 5.8, P.dark, { rx: 0.3, sw: 0.8 }) + rect(x - 0.9, -5.8, 1.8, 2.2, P.mustard, { sw: 0.6 }) + rect(x - 0.35, -6.4, 0.7, 0.6, P.steel, { sw: 0.4 })
        + text(x, -4.2, '+', { size: 1.3, weight: 'bold' }) + ln(x - 0.5, -3, x - 0.5, -0.6, 0.4, P.white, 0.6);
      return cell(-2) + cell(0) + cell(2);
    },
  },
  flashlight: {
    w: 13, h: 4, grip: [-2.6, -1.8], label: 'flashlight',
    draw: (o = {}) => {
      const c = C(o, P.dark);
      return rect(-6.2, -3, 8.6, 2.4, c, { rx: 0.9 }) + rep(4, i => ln(-5 + i * 0.8, -2.8, -5 + i * 0.8, -0.8, 0.4, P.gray))
        + rect(-1.4, -3.4, 1.6, 0.6, P.red, { sw: 0.5, rx: 0.2 }) + path('M2.4 -3L5.6 -3.8L5.6 0.2L2.4 -0.6Z', c)
        + ellipse(5.6, -1.8, 0.6, 2, P.glow, { sw: 0.8 }) + path('M6.4 -3.4L6.6 -3.6M6.6 -1.8L7 -1.8M6.4 -0.2L6.6 0', 'none', { sw: 0.4, op: 0.5 });
    },
  },
  'key-hook': {
    w: 13, h: 12, grip: [0, -11], label: 'key hook rack',
    draw: (o = {}) => {
      const c = C(o, P.wood), key = (x, col) => circle(x, -6.6, 0.8, 'none', { sw: 0.6 }) + path(`M${x - 0.4} -5.8L${x - 0.4} -2.4L${x + 0.6} -2.4L${x + 0.6} -3L${x + 0.2} -3.2L${x + 0.4} -5.8Z`, col, { sw: 0.6 });
      return rect(-6, -11.6, 12, 4, c, { rx: 0.6 }) + circle(-5, -10.8, 0.3, P.steel, { sw: 0.3 }) + circle(5, -10.8, 0.3, P.steel, { sw: 0.3 })
        + rep(4, i => capsule([[-3.6 + i * 2.4, -8.6], [-3.6 + i * 2.4, -7.4], [-3 + i * 2.4, -7.2]], 0.4, P.steel))
        + key(-3.6, P.mustard) + key(-1.2, P.steel) + key(3.6, P.steel) + rect(2.8, -4.4, 1.6, 2.4, P.red, { sw: 0.6, rx: 0.3 });
    },
  },
  doormat: {
    w: 24, h: 5, grip: [0, -2], label: 'doormat',
    draw: (o = {}) => {
      const c = C(o, mix(P.wood, P.sand, 0.4));
      return rect(-11, -0.9, 20, 0.9, dim(c, 0.25), { sw: 0.7 }) + poly([[9, 0], [12, -4], [12, -3.1], [9, 0.9]].map(([x, y]) => [x, y - 0.9]), dim(c, 0.3), { sw: 0.7 })
        + poly([[-11, -0.9], [9, -0.9], [12, -4.9], [-8, -4.9]], c) + rep(18, i => ln(-9 + i * 1.1, -1.4, -6.8 + i * 1.1, -4.4, 0.35, undefined, 0.3))
        + text(0.5, -2.2, 'WELCOME', { size: 1.6, weight: 'bold', fill: P.woodDark });
    },
  },
  'umbrella-stand': {
    w: 10, h: 26, grip: [0, -18], ground: true, label: 'umbrella stand',
    draw: (o = {}) => {
      const c = C(o, P.dark);
      return capsule([[-1.6, -16], [-2.4, -23], [-3.6, -24], [-4.6, -23.2]], 1, P.woodDark) + capsule([[1.4, -16], [2, -21], [3.4, -22.4], [4.6, -21.4]], 1, P.red)
        + poly([[-1.6, -17], [-0.4, -20], [0.8, -17]], P.navy, { sw: 0.8 })
        + rect(-4.2, -17.4, 8.4, 17.4, c, { rx: 0.6 }) + ellipse(0, -17.4, 4.2, 1, dim(c, 0.4)) + ln(-4.2, -2.4, 4.2, -2.4, 0.6, P.gray, 0.6) + ln(-4.2, -14.6, 4.2, -14.6, 0.6, P.gray, 0.6)
        + shine(-3, -13, -3, -4, 0.8);
    },
  },
  'mouse-trap': {
    w: 10, h: 3, grip: [0, -1], label: 'mouse trap',
    draw: () => poly([[-4.6, 0], [3.4, 0], [5, -1.4], [-3, -1.4]], P.sand)
      + capsule([[-2.6, -1], [-0.6, -2.6], [2.4, -2.6], [3.4, -1]], 0.3, P.steel) + capsule([[0, -0.8], [-0.4, -2.4]], 0.25, P.steel)
      + circle(-0.4, -0.9, 0.5, P.steel, { sw: 0.4 }) + poly([[1.6, -0.8], [3.4, -0.8], [3, -1.8]], P.yellow, { sw: 0.6 }) + circle(2.6, -1.1, 0.2, P.mustard, { sw: 0 }),
  },
  'roach-trap': {
    w: 6, h: 3, grip: [0, -1], label: 'roach trap',
    draw: () => poly([[-2.8, 0], [2.4, 0], [3.2, -1.4], [-2, -1.4]], P.dark) + poly([[-2.8, 0], [2.4, 0], [2.4, -0.2], [-2.8, -0.2]], P.dark, { sw: 0.5 })
      + rep(3, i => ellipse(-1.2 + i * 1.4, -0.7, 0.4, 0.25, P.yellow, { sw: 0.3 })) + path('M3.6 -0.6L4.4 -0.9M3.6 -0.3L4.6 -0.2', 'none', { sw: 0.3 })
      + ellipse(4, -0.5, 0.5, 0.3, P.woodDark, { sw: 0.3 }),
  },
  'fly-swatter': {
    w: 5, h: 18, grip: [0, -3], label: 'fly swatter',
    draw: (o = {}) => {
      const c = C(o, P.green);
      return capsule([[0, 0], [0, -11]], 0.5, P.steel) + rect(-2.4, -17.6, 4.8, 6.4, c, { rx: 0.6 })
        + rep(5, i => ln(-1.6 + i * 0.8, -17, -1.6 + i * 0.8, -11.8, 0.35, undefined, 0.6)) + rep(7, i => ln(-1.8, -16.8 + i * 0.8, 1.8, -16.8 + i * 0.8, 0.35, undefined, 0.6))
        + capsule([[0, -0.4], [0, -3]], 0.9, c);
    },
  },
  intercom: {
    w: 7, h: 11, grip: [0, -5], label: 'apartment intercom',
    draw: (o = {}) => rect(-3.2, -10.6, 6.4, 10.6, C(o, P.cream), { rx: 0.5 }) + rep(12, i => circle(-1.6 + (i % 4) * 1.06, -9.2 + Math.floor(i / 4) * 0.9, 0.25, INK, { sw: 0 }))
      + rect(-2.2, -6, 4.4, 1.2, P.white, { sw: 0.6, rx: 0.3 }) + text(-1.2, -5.1, 'TALK', { size: 0.7, anchor: 'start' })
      + rect(-2.2, -4.2, 4.4, 1.2, P.white, { sw: 0.6, rx: 0.3 }) + text(-1.2, -3.3, 'DOOR', { size: 0.7, anchor: 'start' })
      + rect(-2.2, -2.4, 4.4, 1.2, P.white, { sw: 0.6, rx: 0.3 }) + text(-1.2, -1.5, 'LISTEN', { size: 0.7, anchor: 'start' })
      + circle(1.6, -5.4, 0.25, P.red, { sw: 0 }),
  },
};
