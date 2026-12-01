// props/work.js — objects of work and study: office and school, electronics, trades and tools,
// logistics and retail, food-service kit, medical and lab, safety. See dev/STUDIO.md §3 and the
// header of js/props.js (origin bottom-centre, y up negative, adult = 100 tall).
import { INK, P, SKIN, rect, circle, ellipse, path, poly, line, text, capsule, mix, g } from '../ink.js';

// ---- small helpers ------------------------------------------------------
const K = mix(P.wood, P.sand, 0.55); // cardboard
const ln = (x1, y1, x2, y2, w = 0.8, stroke, op, dash) => line(x1, y1, x2, y2, { sw: w, stroke, op, dash });
const rep = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
const rot = (deg, cx, cy, inner) => g(inner, { tf: `rotate(${deg} ${cx} ${cy})` });
const mv = (dx, dy, inner) => g(inner, { tf: `translate(${dx} ${dy})` });
const arc = (cx, cy, rx, ry, a0, a1, n = 8) => Array.from({ length: n + 1 }, (_, i) => {
  const a = (a0 + (a1 - a0) * i / n) * Math.PI / 180;
  return [+(cx + rx * Math.cos(a)).toFixed(2), +(cy + ry * Math.sin(a)).toFixed(2)];
});
const barcode = (x, y, w, h, n = 10) => rep(n, i => ln(x + i * w / (n - 1), y, x + i * w / (n - 1), y + h, i % 3 ? 0.5 : 1));
const col = (o, d) => (o && o.color) || d;
const lt = (c, t = 0.3) => mix(c, P.white, t);
const dk = (c, t = 0.25) => mix(c, INK, t);
// A box seen from the front and a little above-right: front face x,y,w,h; depth offset dx,dy.
const block = (x, y, w, h, dx, dy, c, o = {}) => poly([[x, y], [x + dx, y - dy], [x + w + dx, y - dy], [x + w, y]], lt(c, 0.25), o)
  + poly([[x + w, y], [x + w + dx, y - dy], [x + w + dx, y + h - dy], [x + w, y + h]], dk(c, 0.2), o) + rect(x, y, w, h, c, o);
const wheel = (x, y, r, c = P.dark) => circle(x, y, r, c, { sw: 1 }) + circle(x, y, r * 0.42, P.gray, { sw: 0.7 }) + circle(x, y, r * 0.12, INK, { sw: 0 });
const caster = (x, y, r = 1.4) => circle(x, y - r, r, P.dark, { sw: 0.9 }) + circle(x, y - r, r * 0.35, P.gray, { sw: 0 });
const screw = (x, y, r = 0.4) => circle(x, y, r, P.steel, { sw: 0.5 }) + ln(x - r * 0.6, y, x + r * 0.6, y, 0.35);
const shine = (x1, y1, x2, y2, w = 0.8) => ln(x1, y1, x2, y2, w, P.white, 0.6);
const grid = (x, y, cols, rows, dx, dy, f) => rep(cols * rows, i => f(x + (i % cols) * dx, y + Math.floor(i / cols) * dy, i));
const hlines = (x1, x2, y, n, dy, w = 0.45, stroke, op) => rep(n, i => ln(x1, y + i * dy, x2, y + i * dy, w, stroke, op));
// a long handle with a grip sleeve
const longHandle = (top, bottom, c, w = 1.3) => capsule([[0, top], [0, bottom]], w, c);

export default {
  // ======================================================================
  // ---- office and school -----------------------------------------------
  stapler: {
    w: 7.8, h: 3.6, grip: [0.4, -2.6], label: 'Stapler',
    draw: o => rect(-3.9, -0.9, 7.8, 0.9, P.dark, { rx: 0.35, sw: 1 }) + ln(-3.4, -0.45, 3.4, -0.45, 0.4, P.gray, 0.7)
      + path('M-3.5 -1.1L3.6 -1.1L3.9 -1.5L-3.5 -1.6Z', P.steel, { sw: 0.7 })
      + path('M-3.7 -1.5L-3.7 -2.7Q-3.5 -3.6 -2.4 -3.6L3 -3.3Q3.9 -3.2 3.9 -2.5L3.9 -1.9Q3.8 -1.6 3.4 -1.6Z', col(o, P.red))
      + shine(-2.6, -3.1, 2.4, -2.9, 0.6) + ln(-3.4, -1.95, 3.6, -1.95, 0.4, undefined, 0.5)
      + circle(-3, -1.6, 0.45, P.steel, { sw: 0.5 }) + rect(2.9, -1.1, 0.8, 0.3, P.gray, { sw: 0.4 }),
  },
  'tape-dispenser': {
    w: 8.4, h: 4.6, grip: [-1, -2], label: 'Tape dispenser',
    draw: o => path('M-4.2 0L3.6 0Q4.2 0 4.1 -0.6L3.5 -2.6Q2.8 -4.1 0.2 -4.3Q-3.2 -4.4 -4.2 -2Z', col(o, P.dark))
      + path('M-3.6 -1.2Q-3 -3.4 -0.4 -3.6', 'none', { sw: 0.7, stroke: P.white, op: 0.35 })
      + circle(-0.6, -2.4, 1.75, mix(P.sky, P.white, 0.55), { sw: 0.9 }) + circle(-0.6, -2.4, 1.05, 'none', { sw: 0.4, op: 0.6 })
      + circle(-0.6, -2.4, 0.75, P.cream, { sw: 0.7 }) + ln(-0.3, -4.12, 3.7, -3.1, 0.5, P.sky)
      + path('M3.3 -2.5L3.6 -3.4L3.8 -2.9L4 -3.5L4.2 -2.9L4.3 -3.2L4.2 -2.4Z', P.steel, { sw: 0.5 })
      + rect(-3.6, -0.6, 6.8, 0.6, dk(col(o, P.dark), 0.3), { sw: 0, rx: 0.3 }),
  },
  binder: {
    w: 11, h: 18, grip: [-4.4, -9], label: 'Ring binder',
    draw: o => {
      const c = col(o, P.blue);
      return rect(-4, -17.6, 9, 17.2, P.white, { sw: 0.8 }) + hlines(4.7, 5.2, -16.8, 12, 1.4, 0.35)
        + rect(-5, -18, 9.6, 18, c, { rx: 0.5 }) + rect(-5, -18, 1.8, 18, dk(c, 0.25), { rx: 0.4, sw: 1 })
        + rect(-4.7, -15, 1.2, 4.6, P.white, { sw: 0.6 }) + circle(-4.1, -4, 0.55, P.white, { sw: 0.6 })
        + rect(-2.2, -15.6, 5.6, 4, P.white, { sw: 0.7 }) + ln(-1.6, -14.4, 2.8, -14.4, 0.7) + ln(-1.6, -13.2, 2, -13.2, 0.5)
        + ln(-1.6, -12.4, 1.2, -12.4, 0.5) + rect(-2.9, -17.4, 7, 16.8, 'none', { sw: 0.45, op: 0.35, stroke: P.white, rx: 0.3 })
        + shine(-2.6, -9, -2.6, -2, 0.6);
    },
  },
  'file-folder': {
    w: 14, h: 12, grip: [-5.6, -5], label: 'File folder',
    draw: o => {
      const c = col(o, mix(P.sand, P.mustard, 0.35));
      return path('M-7 0L-7 -10.6L-6.4 -11.2L-6 -12L-1.4 -12L-0.9 -11.2L7 -11.2L7 0Z', dk(c, 0.08))
        + text(-3.7, -11.2, 'TAXES 24', { size: 0.85 })
        + rect(-5.6, -11.6, 9.8, 11, P.white, { sw: 0.8 }) + hlines(-4.8, 2.6, -10.4, 5, 0.9, 0.4)
        + rot(4, 3, -9, rect(-2, -10.8, 9, 10, mix(P.pink, P.white, 0.3), { sw: 0.8 }) + hlines(-1.2, 5.6, -9.8, 4, 0.9, 0.4))
        + path('M-7 0L-6.6 -9.4L7 -9.4L7 0Z', c) + ln(-6.4, -8.8, 6.6, -8.8, 0.4, undefined, 0.4)
        + rect(-6, -3.2, 3.6, 1.4, P.white, { sw: 0.5 });
    },
  },
  clipboard: {
    w: 13, h: 19.6, grip: [-6, -10], label: 'Clipboard',
    draw: o => rect(-6.5, -18.6, 13, 18.6, col(o, mix(P.wood, P.sand, 0.3)), { rx: 0.9 })
      + rect(-5.4, -16.6, 10.8, 15.6, P.white, { sw: 0.8 }) + rect(-4.6, -14.4, 5, 1, P.dark, { sw: 0 })
      + rep(5, i => rect(-4.6, -12.4 + i * 2, 0.9, 0.9, 'none', { sw: 0.5 }) + ln(-3.2, -11.95 + i * 2, 4 - (i % 3) * 1.2, -11.95 + i * 2, 0.5))
      + path('M-4.5 -12L-4.1 -11.6L-3.6 -12.6M-4.5 -10L-4.1 -9.6L-3.6 -10.6', 'none', { sw: 0.6, stroke: P.blue })
      + path('M-3 -19.6Q-3 -18 -3.6 -16.6L3.6 -16.6Q3 -18 3 -19.6Z', P.steel) + rect(-1.6, -19.6, 3.2, 1.4, P.steel, { rx: 0.5, sw: 0.8 })
      + circle(-2, -17.4, 0.35, P.dark, { sw: 0 }) + circle(2, -17.4, 0.35, P.dark, { sw: 0 }) + shine(-2.6, -16.9, 2.6, -16.9, 0.5),
  },
  'legal-pad': {
    w: 12.6, h: 21, grip: [0, -7], label: 'Legal pad',
    draw: o => rect(-6.3, -19.4, 12.6, 19.4, col(o, P.yellow), { rx: 0.2 }) + hlines(-6.3, 6.3, -17, 16, 1.05, 0.4, P.blue, 0.6)
      + ln(-4.4, -19.4, -4.4, 0, 0.5, P.red) + ln(-4.1, -19.4, -4.1, 0, 0.5, P.red)
      + path('M-3.2 -16.2Q-2 -16.8 -0.8 -16.2T1.6 -16.3M-3.2 -15.1Q-1.6 -15.6 0.4 -15.1T3.4 -15.2M-3.2 -14.1Q-2.4 -14.5 -1.4 -14', 'none', { sw: 0.45, stroke: INK, op: 0.8 })
      + rect(-6.5, -21, 13, 2, mix(P.red, P.woodDark, 0.4), { rx: 0.3 }) + ln(-6.3, -19.9, 6.3, -19.9, 0.4, P.white, 0.4)
      + path('M6.3 -2L4.4 0L6.3 0Z', mix(P.yellow, P.white, 0.4), { sw: 0.6 }),
  },
  'sticky-notes': {
    w: 6, h: 4.2, grip: [0, -1.5], label: 'Sticky notes',
    draw: o => {
      const c = col(o, P.yellow);
      return rect(-2.4, -1.8, 4.8, 1.8, c, { sw: 0.8 }) + hlines(-2.4, 2.4, -1.4, 4, 0.36, 0.3, INK, 0.45)
        + poly([[-2.4, -1.8], [-1.2, -3.4], [3.6, -3.4], [2.4, -1.8]], lt(c, 0.25), { sw: 0.8 })
        + poly([[3.6, -3.4], [3.6, -1.6], [2.4, 0], [2.4, -1.8]], dk(c, 0.12), { sw: 0.8 })
        + path('M-0.7 -2.7Q0 -3 0.6 -2.6Q1.2 -2.2 1.8 -2.6', 'none', { sw: 0.4, stroke: P.blue })
        + path('M2.4 -1.8L3.6 -3.4L3.9 -2.4Z', mix(c, P.white, 0.5), { sw: 0.6 });
    },
  },
  'desk-organizer': {
    w: 13, h: 13.4, grip: [-3, -3], label: 'Desk organizer',
    draw: o => {
      const c = col(o, P.dark);
      return rot(-10, -4, -6, rect(-4.6, -13.2, 0.9, 8, P.yellow, { sw: 0.8 }) + poly([[-4.6, -13.2], [-3.7, -13.2], [-4.15, -14.4]], P.sand, { sw: 0.6 }))
        + rot(6, -2, -6, rect(-2.5, -12.6, 1, 8, P.white, { sw: 0.8 }) + rect(-2.6, -13.4, 1.2, 1.6, P.blue, { sw: 0.8, rx: 0.3 }))
        + rect(-1, -11.6, 1, 6.6, P.red, { sw: 0.8, rx: 0.3 })
        + capsule([[0.6, -8.5], ...arc(1.6, -10.4, 1.1, 1.4, 120, 420, 8)], 0.4, P.steel) + capsule([[0.2, -6], [0.9, -9.2]], 0.5, P.orange)
        + rect(-5, -7, 6.6, 7, c, { rx: 0.4 }) + grid(-4.4, -6.4, 6, 6, 1.06, 1.06, (x, y) => circle(x + 0.2, y + 0.2, 0.25, P.gray, { sw: 0 }))
        + rect(1.6, -3.4, 4.8, 3.4, c, { rx: 0.4 }) + rect(2.3, -5, 3.4, 1.8, P.yellow, { sw: 0.6 }) + ln(2.3, -4.6, 5.7, -4.6, 0.3, undefined, 0.5)
        + rect(1.6, -3.4, 4.8, 3.4, 'none', { rx: 0.4 }) + grid(2.2, -2.8, 4, 3, 1.1, 1, (x, y) => circle(x + 0.2, y + 0.2, 0.25, P.gray, { sw: 0 }));
    },
  },
  calculator: {
    w: 5.8, h: 9.2, grip: [0, -3], label: 'Calculator',
    draw: o => rect(-2.9, -9.2, 5.8, 9.2, col(o, P.dark), { rx: 0.7 }) + rect(-2.3, -8.5, 4.6, 2, mix(P.sage, P.white, 0.3), { sw: 0.7, rx: 0.2 })
      + text(2, -6.95, '1,084.5', { size: 1.3, anchor: 'end' }) + rect(-2.3, -6.2, 2, 0.45, P.gray, { sw: 0, op: 0.7 })
      + grid(-2.3, -5.4, 4, 5, 1.2, 1.05, (x, y, i) => rect(x, y, 1, 0.8, i === 19 ? P.orange : i % 4 === 3 ? P.gray : P.white, { sw: 0.4, rx: 0.2 })),
  },
  ruler: {
    w: 18, h: 2.4, grip: [0, -1.2], label: 'Ruler',
    draw: o => rect(-9, -2.4, 18, 2.4, col(o, mix(P.wood, P.sand, 0.4)), { rx: 0.2 })
      + rep(31, i => ln(-8.4 + i * 0.56, -2.4, -8.4 + i * 0.56, -2.4 + (i % 10 === 0 ? 1.2 : i % 5 === 0 ? 0.9 : 0.5), 0.35))
      + [0, 1, 2, 3].map(i => text(-8.4 + i * 5.6, -0.6, String(i * 10 || ''), { size: 0.8 })).join('') + rect(8.2, -1.6, 0.4, 0.8, P.steel, { sw: 0.3 })
      + ln(-9, -0.1, 9, -0.1, 0.5, P.steel),
  },
  scissors: {
    w: 13, h: 5.6, grip: [-4, -2.8], label: 'Scissors',
    draw: o => {
      const c = col(o, P.orange);
      return path('M-1.8 -2.2Q2 -3.4 6.6 -4.6Q4 -3 -0.8 -1.2Z', P.steel) + path('M-1.8 -3.4Q2 -2.2 6.6 -1Q4 -2.6 -0.8 -4.4Z', mix(P.steel, P.white, 0.35))
        + path('M-1.4 -3.4Q-3 -5.6 -5.4 -5.2Q-6.8 -4.6 -6 -3.4Q-5 -2.8 -1.4 -2.9Z', c) + path('M-1.4 -2.2Q-3 0 -5.4 -0.4Q-6.8 -1 -6 -2.2Q-5 -2.8 -1.4 -2.7Z', c)
        + ellipse(-4.4, -4.2, 1.1, 0.5, P.cream, { sw: 0.6 }) + ellipse(-4.4, -1.4, 1.1, 0.5, P.cream, { sw: 0.6 }) + screw(-0.9, -2.8, 0.5);
    },
  },
  'glue-stick': {
    w: 2.2, h: 7.6, grip: [0, -3], label: 'Glue stick',
    draw: o => rect(-1, -6, 2, 6, P.white, { rx: 0.4 }) + rect(-1, -4.6, 2, 3, col(o, P.plum), { sw: 0.6 })
      + text(0, -2.7, 'GLUE', { size: 0.62, fill: P.white, weight: 'bold' }) + rect(-1.1, -7.6, 2.2, 2, col(o, P.plum), { rx: 0.5 })
      + ln(-1, -6.2, 1, -6.2, 0.5) + rect(-0.9, -0.7, 1.8, 0.7, P.gray, { sw: 0.6, rx: 0.2 }) + shine(-0.6, -5.4, -0.6, -1.2, 0.4),
  },
  'crayon-box': {
    w: 6.6, h: 9, grip: [0, -3], label: 'Box of crayons',
    draw: o => [P.red, P.blue, P.green, P.orange, P.plum, P.yellow].map((c, i) => {
      const x = -2.7 + i * 1.08, t = -7.6 - (i % 2) * 0.5;
      return rect(x, t, 0.98, 2, c, { sw: 0.6 }) + poly([[x, t], [x + 0.98, t], [x + 0.49, t - 1.1]], c, { sw: 0.6 });
    }).join('') + poly([[-3.3, 0], [3.3, 0], [3.3, -6.4], [0, -7.4], [-3.3, -6.4]], col(o, P.yellow))
      + path('M-3.3 -6.4L0 -7.4L3.3 -6.4L3.3 -5.2L0 -6.2L-3.3 -5.2Z', P.green, { sw: 0.7 })
      + text(0, -3, 'CRAYONS', { size: 1.1, fill: P.green, weight: 'bold' }) + text(0, -1.4, '24', { size: 1.5, weight: 'bold' })
      + path('M-2.4 -4.4L-1.6 -3.9L-0.8 -4.4L0 -3.9L0.8 -4.4L1.6 -3.9L2.4 -4.4', 'none', { sw: 0.4, stroke: P.green }),
  },
  'marker-set': {
    w: 9.4, h: 9.4, grip: [0, -3], label: 'Set of markers',
    draw: o => [P.red, P.orange, P.yellow, P.green, P.blue, P.plum, INK].map((c, i) => {
      const x = -4 + i * 1.15;
      return rect(x, -8, 1, 6.6, P.white, { sw: 0.6, rx: 0.2 }) + rect(x - 0.05, -9.4, 1.1, 1.8, c, { sw: 0.6, rx: 0.35 }) + rect(x, -5.2, 1, 0.6, c, { sw: 0.3 });
    }).join('') + rect(-4.7, -5, 9.4, 5, col(o, mix(P.sky, P.white, 0.3)), { rx: 0.4, op: 0.85 }) + rect(-4.7, -5, 9.4, 5, 'none', { rx: 0.4 })
      + rect(-3, -3.6, 6, 2.2, P.white, { sw: 0.6 }) + text(0, -2.1, 'MARKERS', { size: 1.1, weight: 'bold' }) + shine(-4.1, -4.4, -4.1, -0.8, 0.5),
  },
  highlighter: {
    w: 2.2, h: 8, grip: [0, -3], label: 'Highlighter',
    draw: o => {
      const c = col(o, '#e8e64a');
      return rect(-1, -5.6, 2, 5.6, c, { rx: 0.4 }) + rect(-1, -2.2, 2, 1.4, dk(c, 0.15), { sw: 0.5 }) + shine(-0.5, -5, -0.5, -2.6, 0.4)
        + rect(-1.1, -8, 2.2, 2.6, P.dark, { rx: 0.4 }) + rect(0.9, -7.8, 0.4, 2.2, P.dark, { sw: 0.5, rx: 0.2 }) + rect(-0.6, -0.4, 1.2, 0.4, c, { sw: 0.4 });
    },
  },
  eraser: {
    w: 5, h: 2.4, grip: [0, -1.2], label: 'Eraser',
    draw: o => poly([[-2.5, 0], [2.5, 0], [2.1, -1.8], [-2.1, -1.8]], col(o, P.pink))
      + poly([[-2.1, -1.8], [-1.6, -2.4], [2.6, -2.4], [2.1, -1.8]], lt(col(o, P.pink), 0.3), { sw: 0.8 })
      + poly([[2.1, -1.8], [2.6, -2.4], [2.9, -0.6], [2.5, 0]], dk(col(o, P.pink), 0.15), { sw: 0.8 })
      + rect(-0.8, -1.8, 2.4, 1.8, P.blue, { sw: 0.6 }) + text(0.4, -0.6, 'ERASE', { size: 0.55, fill: P.white }) + path('M-2 -0.6Q-1.6 -1 -1.3 -0.5', 'none', { sw: 0.3, op: 0.5 }),
  },
  'pencil-case': {
    w: 14, h: 5.6, grip: [0, -2.6], label: 'Pencil case',
    draw: o => {
      const c = col(o, P.teal);
      return rot(-12, 5.6, -4.6, rect(3.6, -5.2, 5.6, 0.9, P.yellow, { sw: 0.7 }) + poly([[9.2, -5.2], [9.2, -4.3], [10.4, -4.75]], P.sand, { sw: 0.6 }) + rect(3, -5.2, 0.7, 0.9, P.rose, { sw: 0.6 }))
        + path('M-6.6 -0.6Q-7 -2.4 -6.2 -4.6Q0 -5.6 6.2 -4.6Q7 -2.4 6.6 -0.6Q0 0.4 -6.6 -0.6Z', c)
        + path('M-6.2 -4.2Q0 -5.1 5 -4.3', 'none', { sw: 0.8, dash: '0.3 0.3', stroke: P.dark }) + rect(5, -4.8, 1.1, 1.2, P.steel, { sw: 0.6, rx: 0.2 })
        + path('M5.6 -3.6L6.6 -2.2', 'none', { sw: 0.8, stroke: P.red }) + path('M-5.6 -1.6Q0 -0.8 5.6 -1.6', 'none', { sw: 0.5, op: 0.35 });
    },
  },
  globe: {
    w: 13, h: 20, grip: [0, -1], label: 'Globe',
    draw: o => ellipse(0, -1, 4.6, 1.2, P.woodDark) + rect(-4.6, -1, 9.2, 1, P.woodDark, { sw: 0 }) + ellipse(0, -1, 4.6, 1.2, 'none') + ellipse(0, -2, 4.4, 1.1, P.wood, { sw: 1 })
      + capsule([[0, -2.4], [0, -4.2]], 0.9, P.mustard)
      + circle(0, -11.6, 6.6, col(o, P.sea)) + path('M-3.2 -15.6Q-1 -17 0.6 -15.4Q2 -14.2 0.4 -12.8Q-1.4 -12.2 -1.2 -10.6Q-1.6 -9 -3 -10Q-4.6 -11.6 -5 -13.4Q-4.4 -15 -3.2 -15.6Z', P.sage, { sw: 0.7 })
      + path('M1.8 -11Q3.6 -11.6 4.8 -10.2Q5 -8.4 3.6 -7.2Q2.6 -6.2 2.2 -7.6Q1.4 -9.4 1.8 -11Z', P.sand, { sw: 0.7 }) + path('M2.8 -16.4Q4.2 -16 4.6 -14.6Q3.4 -14.2 2.6 -15.2Z', P.green, { sw: 0.6 })
      + ellipse(0, -11.6, 6.6, 1.8, 'none', { sw: 0.4, op: 0.5 }) + ellipse(0, -11.6, 2.6, 6.6, 'none', { sw: 0.4, op: 0.4 })
      + capsule([...arc(0, -11.6, 7.6, 7.6, 70, 250, 14)], 0.7, P.mustard) + circle(-2.6, -18.8, 0.5, P.mustard, { sw: 0.5 }) + circle(2.6, -4.5, 0.5, P.mustard, { sw: 0.5 }),
  },
  'whiteboard-easel': {
    w: 52, h: 112, grip: [-22, -80], ground: true, label: 'Whiteboard on an easel',
    draw: o => capsule([[0, -104], [0, -60], [6, 0]], 1.2, P.steel) + capsule([[-18, -66], [-23, 0]], 1.3, P.steel) + capsule([[18, -66], [23, 0]], 1.3, P.steel)
      + rect(-25, -106, 50, 38, P.white, { rx: 0.6, sw: 1.8 }) + rect(-24.2, -105.2, 48.4, 36.4, 'none', { sw: 0.5, stroke: P.gray })
      + rect(-1.6, -110, 3.2, 4.6, P.dark, { rx: 0.6 })
      + path('M-20 -100Q-16 -102 -12 -100M-20 -97.6H-8M-20 -95.4H-11', 'none', { sw: 0.9, stroke: P.blue })
      + path('M-18 -74V-90M-18 -74H2', 'none', { sw: 0.8 }) + rect(-15, -80, 3, 6, P.red, { sw: 0.6 }) + rect(-10, -84, 3, 10, P.blue, { sw: 0.6 }) + rect(-5, -88, 3, 14, P.green, { sw: 0.6 })
      + path('M6 -78Q10 -88 14 -84T21 -96', 'none', { sw: 1, stroke: P.red }) + path('M19.6 -94.4L21 -96L21.4 -94', 'none', { sw: 1, stroke: P.red })
      + text(12, -98, 'Q3?', { size: 4, fill: P.blue }) + rect(-24, -68, 48, 2, P.steel, { rx: 0.4 })
      + rect(-14, -69.6, 5, 1.4, P.blue, { rx: 0.5, sw: 0.7 }) + rect(-7, -69.6, 5, 1.4, P.red, { rx: 0.5, sw: 0.7 }) + rect(4, -70, 6, 2, P.dark, { rx: 0.4, sw: 0.8 }),
  },
  'filing-cabinet': {
    w: 28, h: 75, grip: [-10, -60], ground: true, label: 'Filing cabinet',
    draw: o => {
      const c = col(o, mix(P.steel, P.gray, 0.4));
      return block(-12, -72, 22, 72, 4, 3, c) + rep(4, i => {
        const y = -70.4 + i * 17.6;
        return rect(-11, y, 20, 16.4, lt(c, 0.12), { rx: 0.5, sw: 1 }) + rect(-3.6, y + 2.4, 5.2, 2.4, P.white, { sw: 0.6 }) + ln(-2.8, y + 3.6, 0.8, y + 3.6, 0.4)
          + capsule([[-4.4, y + 6.4], [2.4, y + 6.4]], 0.9, P.steel) + ln(-10.4, y + 15.4, 8.4, y + 15.4, 0.4, undefined, 0.4);
      }) + circle(6.8, -69, 0.7, P.mustard, { sw: 0.6 }) + rect(-11.6, -1.2, 21.2, 1.2, dk(c, 0.3), { sw: 0.6 })
        + rect(-9, -79.4, 7, 5, K, { sw: 0.8 }) + rect(-9.4, -74.4, 7.8, 0.8, mix(K, INK, 0.2), { sw: 0.5 }) + rect(-0.4, -75.2, 4.4, 2, P.white, { sw: 0.6 });
    },
  },
  'office-chair': {
    w: 36, h: 60, grip: [-10, -58], ground: true, label: 'Office chair',
    draw: o => {
      const c = col(o, P.dark);
      return capsule([[0, -4], [-14, -3]], 1, P.dark) + capsule([[0, -4], [14, -3]], 1, P.dark) + capsule([[0, -4], [-6, -1.6]], 1, P.dark) + capsule([[0, -4], [6, -1.6]], 1, P.dark)
        + caster(-14, 0) + caster(14, 0) + caster(-6, 1.2) + caster(6, 1.2) + capsule([[0, -4], [0, -22]], 1.6, P.steel) + rect(-1.6, -12, 3.2, 8, P.dark, { rx: 0.6, sw: 1 })
        + rect(-1.6, -38, 3.2, 14, P.dark, { sw: 1 }) + rect(-11, -59, 22, 26, c, { rx: 6 })
        + rep(5, i => ln(-8 + i * 4, -56, -8 + i * 4, -36, 0.5, P.gray, 0.6)) + rep(5, i => ln(-9.6, -54 + i * 4.4, 9.6, -54 + i * 4.4, 0.5, P.gray, 0.6))
        + rect(-11, -59, 22, 26, 'none', { rx: 6, sw: 1.8 })
        + capsule([[-14, -30], [-14, -22]], 1, P.dark) + capsule([[14, -30], [14, -22]], 1, P.dark) + capsule([[-16, -31], [-12, -31]], 1.8, P.dark) + capsule([[16, -31], [12, -31]], 1.8, P.dark)
        + rect(-14, -26, 28, 5, c, { rx: 2.4 }) + path('M-12.6 -24.6Q0 -25.8 12.6 -24.6', 'none', { sw: 0.5, stroke: P.gray, op: 0.7 })
        + rect(10, -21, 3.6, 1, P.dark, { rx: 0.4, sw: 0.7 });
    },
  },
  desk: {
    w: 76, h: 46, grip: [-30, -44], ground: true, label: 'Desk',
    draw: o => {
      const c = col(o, P.wood);
      return poly([[-36, -43], [-32, -46], [38, -46], [34, -43]], lt(c, 0.2)) + rect(-36, -43, 70, 3, c) + poly([[34, -43], [38, -46], [38, -43], [34, -40]], dk(c, 0.2))
        + rect(-34, -40, 3, 40, dk(c, 0.1)) + rect(-31, -40, 34, 18, dk(c, 0.3), { sw: 1 })
        + rect(10, -40, 24, 40, c) + poly([[34, -40], [37, -43], [37, -3], [34, 0]], dk(c, 0.25))
        + rep(3, i => rect(11.5, -38.6 + i * 12.8, 21, 11.6, lt(c, 0.06), { sw: 0.9, rx: 0.3 }) + capsule([[19, -33 + i * 12.8], [25, -33 + i * 12.8]], 0.7, P.steel))
        + ln(-30, -44.5, 30, -44.5, 0.4, P.white, 0.4) + rect(-3, -36, 12, 2, P.dark, { sw: 0.5, op: 0.5 });
    },
  },
  monitor: {
    w: 26, h: 21, grip: [0, -4], label: 'Computer monitor',
    draw: o => poly([[-5.4, 0], [5.4, 0], [4.4, -1], [-4.4, -1]], P.dark) + rect(-1.4, -6, 2.8, 5.4, P.dark, { sw: 1 })
      + rect(-12.6, -21, 25.2, 15.6, col(o, P.dark), { rx: 0.8 }) + rect(-11.8, -20.2, 23.6, 13.2, P.sky, { sw: 0.8 })
      + rect(-11.8, -20.2, 23.6, 1.2, P.gray, { sw: 0.5 }) + rect(-10.6, -17.8, 12, 9.6, P.white, { sw: 0.5 })
      + hlines(-9.8, -1.2, -16.4, 6, 1.2, 0.4) + rect(2.4, -17.8, 8.2, 4.4, P.mustard, { sw: 0.5 })
      + path('M3 -14L4.6 -16L6.4 -15L8 -17.2L9.8 -16', 'none', { sw: 0.6 }) + rect(2.4, -12.6, 8.2, 4.4, P.white, { sw: 0.5 })
      + rect(-11.8, -8.2, 23.6, 1.2, P.dark, { sw: 0, op: 0.6 }) + circle(11, -6.2, 0.3, P.green, { sw: 0 }),
  },
  keyboard: {
    w: 27, h: 5, grip: [0, -2], label: 'Keyboard',
    draw: o => {
      const c = col(o, P.dark);
      return poly([[-13.5, 0], [13.5, 0], [12.4, -4.4], [-12.4, -4.4]], c) + poly([[-13.5, 0], [13.5, 0], [13.5, 0.6], [-13.5, 0.6]], dk(c, 0.2), { sw: 0.8 })
        + rep(4, r => {
          const y = -4 + r * 0.95, x0 = -12.2 + (4 - r) * 0.27 - r * 0.08, n = 16;
          const span = 24.4 + r * 0.55;
          return rep(n, i => rect(x0 + i * span / n + 0.08, y, span / n - 0.22, 0.72, i === 0 && r > 0 ? P.gray : P.white, { sw: 0.3, rx: 0.12 }));
        }) + poly([[-5.6, -0.2], [4.4, -0.2], [4.6, -0.95], [-5.4, -0.95]], P.white, { sw: 0.3 }) + circle(11.6, -3.4, 0.2, P.green, { sw: 0 });
    },
  },
  mouse: {
    w: 7, h: 4.4, grip: [0, -1.8], label: 'Computer mouse',
    draw: o => capsule([[-3.3, -1.2], [-4.6, -1.6], [-5.6, -0.6], [-6.8, -0.4]], 0.35, P.dark)
      + path('M-3.4 -1.2Q-3.4 -3.6 0 -3.9Q3.4 -3.6 3.5 -1.4Q3.4 -0.2 0 0Q-3.4 -0.1 -3.4 -1.2Z', col(o, P.gray))
      + path('M-3.3 -1.6Q-1.6 -1.6 -0.6 -2.1L-0.4 -3.85', 'none', { sw: 0.6 }) + rect(-2.4, -2.9, 1.2, 0.6, P.dark, { rx: 0.3, sw: 0.5 })
      + path('M0.6 -3.4Q2.8 -3.2 3 -1.8', 'none', { sw: 0.7, stroke: P.white, op: 0.6 }) + ln(-2.6, -0.4, 2.6, -0.4, 0.4, undefined, 0.4),
  },
  printer: {
    w: 26, h: 15, grip: [0, -12], label: 'Printer',
    draw: o => {
      const c = col(o, mix(P.gray, P.white, 0.4));
      return rect(-11, -2, 22, 2, dk(c, 0.15), { rx: 0.4 }) + rect(-7.4, -1.4, 14.8, 1, P.white, { sw: 0.5 })
        + rect(-12, -12, 24, 10.4, c, { rx: 1 }) + poly([[-12, -12], [-10, -14.6], [10, -14.6], [12, -12]], lt(c, 0.3))
        + poly([[-7, -12.6], [-6.2, -14], [6.2, -14], [7, -12.6]], P.dark, { sw: 0.7 })
        + rot(-6, 0, -12.6, poly([[-5.4, -12.8], [5.4, -12.8], [4.6, -15], [-4.6, -15]], P.white, { sw: 0.7 }) + ln(-3.4, -14, 2, -14, 0.4) + ln(-3, -13.5, 3, -13.5, 0.4))
        + rect(-10.6, -9.6, 7, 2.8, P.dark, { rx: 0.3, sw: 0.7 }) + rect(-10, -9, 3.4, 1.6, P.sky, { sw: 0 }) + circle(-5, -8.2, 0.5, P.green, { sw: 0.4 })
        + ln(-12, -5.6, 12, -5.6, 0.6, undefined, 0.6) + rect(-3, -5, 6, 0.8, dk(c, 0.2), { rx: 0.3, sw: 0.5 })
        + rep(5, i => ln(6 + i * 0.9, -10, 6 + i * 0.9, -7.6, 0.4, undefined, 0.5));
    },
  },
  'paper-ream': {
    w: 18, h: 5.4, grip: [0, -2], label: 'Ream of paper',
    draw: o => {
      const c = col(o, P.blue);
      return poly([[-8.6, -3.6], [-7, -5.4], [9, -5.4], [7.6, -3.6]], P.white) + poly([[7.6, -3.6], [9, -5.4], [9, -1.8], [7.6, 0]], P.white)
        + rect(-8.6, -3.6, 16.2, 3.6, P.white) + rect(-8.6, -3.6, 5, 3.6, c, { sw: 0.8 }) + text(-6.1, -1.4, '500', { size: 1.3, fill: P.white, weight: 'bold' })
        + text(1.6, -1.9, 'COPY PAPER', { size: 1.25, weight: 'bold' }) + text(1.6, -0.6, '8½ x 11 · 20 lb', { size: 0.8 })
        + path('M5.4 -5.4L7.2 -4.2L6.4 -3.6L9 -2.8L9 -5.4Z', P.cream, { sw: 0.6 }) + hlines(7.8, 8.8, -4.6, 5, 0.4, 0.3, INK, 0.5)
        + poly([[-7.8, -3.8], [-6.6, -5.2], [-2.8, -5.2], [-4, -3.8]], lt(c, 0.2), { sw: 0.6 });
    },
  },
  'hole-punch': {
    w: 10, h: 5, grip: [0, -4], label: 'Hole punch',
    draw: o => rect(-5, -1.4, 10, 1.4, P.dark, { rx: 0.4 }) + rect(-4.4, -2.6, 2.2, 1.4, P.steel, { sw: 0.8 }) + rect(2.2, -2.6, 2.2, 1.4, P.steel, { sw: 0.8 })
      + rect(-3.6, -3.1, 0.6, 0.6, P.steel, { sw: 0.5 }) + rect(3, -3.1, 0.6, 0.6, P.steel, { sw: 0.5 })
      + path('M-5.2 -3Q-5.2 -4.8 -3 -4.9L4.6 -4.6Q5.4 -4.4 5.4 -3.4L5.2 -2.8L-5 -2.8Z', col(o, P.dark))
      + shine(-3.4, -4.4, 3.8, -4.2, 0.5) + rect(-2.4, -1.1, 4.8, 0.6, P.gray, { sw: 0.4 }) + ln(-1.6, -0.8, 1.6, -0.8, 0.3, undefined, 0.6, '0.3 0.3'),
  },
  'name-plate': {
    w: 13, h: 4.4, grip: [0, -1.6], label: 'Desk name plate',
    draw: o => poly([[-6.5, 0], [6.5, 0], [6, -1.2], [-6, -1.2]], P.woodDark) + poly([[-6, -1.2], [6, -1.2], [5.4, -4.4], [-5.4, -4.4]], col(o, P.wood))
      + poly([[-4.8, -1.6], [4.8, -1.6], [4.4, -4], [-4.4, -4]], P.mustard, { sw: 0.7 })
      + text(0, -2.3, 'D. OKAFOR', { size: 1.4, weight: 'bold' }) + text(0, -1.75, 'MANAGER', { size: 0.5 }) + shine(-4, -3.8, 4, -3.8, 0.4),
  },
  pencil: {
    w: 1.4, h: 10.6, grip: [0, -3.4], label: 'Pencil',
    draw: o => poly([[-0.6, -1.8], [0.6, -1.8], [0, 0]], P.sand, { sw: 0.7 }) + poly([[-0.2, -0.6], [0.2, -0.6], [0, 0]], INK, { sw: 0 })
      + rect(-0.6, -9, 1.2, 7.2, col(o, P.yellow), { sw: 0.9 }) + ln(0.1, -9, 0.1, -1.8, 0.4, undefined, 0.5)
      + rect(-0.65, -9.8, 1.3, 0.9, P.steel, { sw: 0.6 }) + ln(-0.6, -9.35, 0.6, -9.35, 0.3) + rect(-0.6, -10.6, 1.2, 0.9, P.rose, { sw: 0.7, rx: 0.3 }),
  },
  'paper-clips': {
    w: 7, h: 3.6, grip: [0, -1.2], label: 'Paper clips',
    draw: o => {
      const clip = (x, y, a, c) => rot(a, x, y, capsule([[x + 0.9, y + 0.1], [x - 1.2, y + 0.1], ...arc(x - 1.2, y + 0.4, 0.3, 0.3, 270, 90, 4), [x + 1.4, y + 0.7], ...arc(x + 1.4, y + 0.2, 0.5, 0.5, 90, -90, 4), [x - 1.6, y - 0.3]], 0.12, c));
      return ellipse(0, -1, 3.4, 1, mix(P.sky, P.white, 0.4)) + path('M-3.4 -1Q-3.2 0 0 0Q3.2 0 3.4 -1', 'none', { sw: 0.8 })
        + clip(-1.4, -1.4, -10, P.steel) + clip(1.2, -1.4, 20, col(o, P.red)) + clip(0, -2.2, -30, P.blue) + clip(-1.6, -2.6, 40, P.steel) + clip(1.6, -2.7, -5, P.green);
    },
  },
  'rubber-stamp': {
    w: 9, h: 6.6, grip: [-2, -6], label: 'Rubber stamp and ink pad',
    draw: o => ellipse(-2, -5.8, 1.3, 0.9, P.woodDark) + capsule([[-2, -5], [-2, -3]], 0.8, P.wood) + rect(-4, -3, 4, 1.6, P.wood, { rx: 0.2 })
      + rect(-4, -1.4, 4, 0.5, P.dark, { sw: 0.5 }) + rect(-3.8, -0.9, 3.6, 0.9, col(o, P.red), { sw: 0.6 })
      + rect(0.8, -1.4, 4.4, 1.4, P.dark, { rx: 0.3 }) + poly([[0.8, -1.4], [1.6, -2.2], [5.6, -2.2], [5.2, -1.4]], P.navy, { sw: 0.7 })
      + rect(-2.6, -2.6, 1.6, 0.8, P.white, { sw: 0.4 }) + text(3.2, -0.4, 'INK', { size: 0.8, fill: P.white }),
  },

  // ======================================================================
  // ---- electronics -----------------------------------------------------
  tablet: {
    w: 15, h: 20, grip: [-6.4, -9], label: 'Tablet',
    draw: o => rect(-7.5, -20, 15, 20, col(o, P.dark), { rx: 1.2 }) + rect(-6.7, -19.2, 13.4, 18.4, P.sky, { sw: 0.7, rx: 0.4 })
      + rect(-6.7, -19.2, 13.4, 0.9, P.dark, { sw: 0, op: 0.5 })
      + grid(-5.6, -17, 4, 4, 3.1, 3.3, (x, y, i) => rect(x, y, 2.2, 2.2, [P.red, P.green, P.mustard, P.blue, P.white, P.teal, P.orange, P.plum][i % 8], { sw: 0.5, rx: 0.6 }))
      + rect(-5.6, -3.2, 11.2, 2, P.white, { sw: 0.5, rx: 0.8, op: 0.7 }) + circle(0, -19.6, 0.2, P.gray, { sw: 0 }) + shine(4.6, -18.4, 6.2, -16.4, 0.6),
  },
  'phone-stand': {
    w: 8, h: 11.4, grip: [0, -1], label: 'Smartphone on a stand',
    draw: o => poly([[-4, 0], [4, 0], [3.6, -0.9], [-3.6, -0.9]], P.steel) + capsule([[1.6, -1], [3.2, -7]], 0.6, P.steel)
      + rot(12, 0, -1, rect(-2.8, -11.4, 5.6, 10.4, col(o, P.dark), { rx: 0.9 }) + rect(-2.4, -11, 4.8, 9.6, P.sky, { sw: 0.6, rx: 0.4 })
        + circle(0, -7.4, 1.6, SKIN[2], { sw: 0.6 }) + path('M-1.6 -7.6Q-1.6 -9.4 0 -9.4Q1.6 -9.4 1.6 -7.6Q0.8 -8.6 -1.6 -7.6Z', "#3b2a20", { sw: 0.5 })
        + path('M-2.4 -2.4Q-2.4 -5.2 0 -5.4Q2.4 -5.2 2.4 -2.4Z', P.teal, { sw: 0.6 }) + rect(0.6, -10.6, 1.4, 2, P.white, { sw: 0.4 })
        + circle(-1.2, -2, 0.45, P.red, { sw: 0.4 }) + circle(0.2, -2, 0.45, P.gray, { sw: 0.4 }))
      + rect(-3.4, -1.4, 6.6, 0.6, P.steel, { sw: 0.6, rx: 0.2 }),
  },
  'flip-phone': {
    w: 4.4, h: 10, grip: [0, -2.4], label: 'Flip phone',
    draw: o => {
      const c = col(o, P.steel);
      return rot(-8, 0, -5, rect(-1.9, -10, 3.8, 5.2, c, { rx: 0.8 }) + rect(-1.4, -9.4, 2.8, 3.2, P.sage, { sw: 0.6, rx: 0.2 })
        + text(0, -7.6, '12:40', { size: 0.85 }) + rect(-0.5, -5.8, 1, 0.3, P.dark, { sw: 0, rx: 0.15 }) + rect(-0.6, -11, 0.9, 1.2, P.dark, { sw: 0.6, rx: 0.3 }))
        + rect(-2, -5.4, 4, 0.9, dk(c, 0.2), { rx: 0.4, sw: 0.8 })
        + rect(-2, -4.8, 4, 4.8, c, { rx: 0.8 }) + ellipse(0, -3.9, 0.8, 0.45, P.gray, { sw: 0.5 })
        + grid(-1.3, -3.2, 3, 4, 1, 0.72, (x, y) => rect(x - 0.35, y, 0.7, 0.5, P.white, { sw: 0.3, rx: 0.15 }))
        + rect(-1.55, -4.15, 0.7, 0.5, P.green, { sw: 0.3, rx: 0.15 }) + rect(0.85, -4.15, 0.7, 0.5, P.red, { sw: 0.3, rx: 0.15 });
    },
  },
  'digital-camera': {
    w: 9, h: 5.6, grip: [-3, -2.6], label: 'Digital camera',
    draw: o => {
      const c = col(o, P.steel);
      return capsule([[-4.2, -2.8], [-5.4, -1.6], [-5, 0.6]], 0.35, P.dark) + rect(-1.6, -5.6, 1.8, 0.6, P.dark, { sw: 0.6, rx: 0.2 })
        + rect(-4.5, -5.1, 9, 5.1, c, { rx: 1 }) + ln(-4.5, -4.2, 4.5, -4.2, 0.4, undefined, 0.4)
        + circle(1.2, -2.5, 2.3, P.dark) + circle(1.2, -2.5, 1.6, P.gray, { sw: 0.6 }) + circle(1.2, -2.5, 1, P.navy, { sw: 0.6 })
        + circle(0.8, -2.9, 0.35, P.white, { sw: 0 }) + rect(-3.8, -3.8, 1.8, 1, P.white, { sw: 0.5, rx: 0.2 }) + circle(-3, -1.2, 0.35, P.red, { sw: 0.3 })
        + text(3.6, -4.45, '20MP', { size: 0.6 });
    },
  },
  'film-camera': {
    w: 11, h: 8, grip: [-4.2, -3], label: 'Film camera',
    draw: o => rect(-5.5, -4.8, 11, 4.8, P.dark, { rx: 0.8 }) + grid(-5, -4.4, 10, 4, 1.1, 1.1, (x, y) => circle(x + 0.3, y + 0.3, 0.15, INK, { sw: 0, op: 0.5 }))
      + rect(-5.5, -6, 11, 1.4, col(o, P.steel), { rx: 0.5 }) + poly([[-1.8, -6], [-1.2, -8], [1.2, -8], [1.8, -6]], col(o, P.steel))
      + rect(-4.8, -6.9, 1.6, 0.9, P.dark, { sw: 0.6, rx: 0.2 }) + rect(3.4, -6.7, 1.2, 0.7, P.dark, { sw: 0.6, rx: 0.2 }) + circle(2.4, -6.3, 0.35, P.steel, { sw: 0.5 })
      + circle(0, -3.3, 3.1, P.dark) + circle(0, -3.3, 2.5, P.gray, { sw: 0.6 }) + rep(10, i => { const a = i * 36 * Math.PI / 180; return ln(2.5 * Math.cos(a), -3.3 + 2.5 * Math.sin(a), 3.1 * Math.cos(a), -3.3 + 3.1 * Math.sin(a), 0.4); })
      + circle(0, -3.3, 1.7, P.navy, { sw: 0.7 }) + circle(-0.6, -3.9, 0.5, P.white, { sw: 0, op: 0.8 }) + rect(-5.9, -5, 0.5, 1, P.steel, { sw: 0.4 }) + rect(5.4, -5, 0.5, 1, P.steel, { sw: 0.4 }),
  },
  camcorder: {
    w: 12, h: 6.8, grip: [-1, -3], label: 'Camcorder',
    draw: o => {
      const c = col(o, P.dark);
      return rect(-4.4, -6.8, 2.4, 1.6, c, { rx: 0.4, sw: 0.9 }) + rect(-4.4, -5.6, 9, 5.6, c, { rx: 1.2 })
        + rect(4.2, -4.6, 2, 3.4, dk(c, 0.15), { rx: 0.4 }) + ellipse(6.2, -2.9, 0.5, 1.6, P.navy, { sw: 0.7 })
        + path('M-3.6 -1Q0 -0.2 3.6 -1', 'none', { sw: 1.2, stroke: P.gray }) + rect(-6, -5, 1.6, 4, P.dark, { sw: 0.8 }) + rect(-5.8, -4.7, 1.2, 3.4, P.sky, { sw: 0 })
        + circle(1.6, -6, 0.5, P.red, { sw: 0.4 }) + text(0, -3.4, 'HD', { size: 1.1, fill: P.white, weight: 'bold' }) + circle(3.4, -4.6, 0.25, P.red, { sw: 0 });
    },
  },
  'ring-light': {
    w: 28, h: 100, grip: [0, -50], ground: true, label: 'Ring light on a stand',
    draw: o => capsule([[0, -70], [0, -12]], 0.8, P.dark) + capsule([[0, -12], [-12, 0]], 0.8, P.dark) + capsule([[0, -12], [12, 0]], 0.8, P.dark) + capsule([[0, -12], [2, -1]], 0.8, P.dark)
      + rect(-1, -40, 2, 2.4, P.dark, { sw: 0.8, rx: 0.3 }) + rect(-0.9, -14, 1.8, 3, P.dark, { sw: 0.8 })
      + circle(0, -86, 13, 'none', { sw: 1.4 }) + circle(0, -86, 12.2, 'none', { sw: 2.4, stroke: P.white }) + circle(0, -86, 10.8, 'none', { sw: 1.4 })
      + circle(0, -86, 11.5, 'none', { sw: 1.2, stroke: col(o, P.glow) }) + capsule([[0, -72], [0, -86]], 0.5, P.dark)
      + rect(-2.4, -90, 4.8, 8, P.dark, { rx: 0.6 }) + rect(-2, -89.6, 4, 7.2, P.sky, { sw: 0.5, rx: 0.3 }) + rect(-1.4, -72.6, 2.8, 2, P.dark, { rx: 0.4, sw: 0.8 }),
  },
  tripod: {
    w: 30, h: 92, grip: [6, -80], ground: true, label: 'Tripod',
    draw: o => capsule([[0, -62], [-13, 0]], 0.9, P.dark) + capsule([[0, -62], [13, 0]], 0.9, P.dark) + capsule([[0, -62], [2, 0]], 0.9, col(o, P.steel))
      + rep(2, i => rect(-9.8 + i * 3.6, -46 + i * 17, 2, 1.6, P.dark, { sw: 0.7, rx: 0.3 }) + rect(7.8 - i * 3.6, -46 + i * 17, 2, 1.6, P.dark, { sw: 0.7, rx: 0.3 }))
      + capsule([[0, -62], [0, -76]], 1.1, P.steel) + rect(-3, -64, 6, 3, P.dark, { rx: 0.6 }) + capsule([[-6, -38], [0, -48], [6, -38]], 0.4, P.steel)
      + rect(-2, -79, 4, 3, P.dark, { rx: 0.5 }) + capsule([[2, -77], [12, -72]], 0.7, P.dark)
      + rect(-5.5, -86, 11, 6.4, P.dark, { rx: 0.8 }) + rect(-1.6, -88, 3.6, 2, P.dark, { sw: 0.8 }) + circle(5.5, -82.8, 2, P.dark) + circle(6.4, -82.8, 1.2, P.navy, { sw: 0.6 }),
  },
  microphone: {
    w: 3.8, h: 13, grip: [0, -5], label: 'Microphone',
    draw: o => capsule([[0, -0.5], [0.4, 1.6], [1.6, 2.4]], 0.4, P.dark)
      + poly([[-0.7, 0], [0.7, 0], [1.3, -8.4], [-1.3, -8.4]], col(o, P.dark)) + rect(-0.5, -0.5, 1, 0.8, P.steel, { sw: 0.5 })
      + rect(-1.5, -9.2, 3, 1, P.steel, { sw: 0.8, rx: 0.3 }) + circle(0, -11, 1.95, P.gray) + rep(5, i => ln(-1.7 + i * 0.85, -12.6, -1.7 + i * 0.85, -9.4, 0.35, undefined, 0.6))
      + rep(4, i => ln(-1.8, -12.4 + i * 0.95, 1.8, -12.4 + i * 0.95, 0.35, undefined, 0.6)) + circle(0, -11, 1.95, 'none') + shine(-0.6, -5.6, -0.4, -2, 0.4),
  },
  speaker: {
    w: 12, h: 18, grip: [0, -9], label: 'Speaker',
    draw: o => {
      const c = col(o, P.dark);
      return rect(-6, -18, 12, 18, c, { rx: 0.8 }) + ln(5, -17.4, 5, -0.6, 0.4, P.gray, 0.5)
        + circle(0, -13.4, 2, P.dark, { sw: 1 }) + circle(0, -13.4, 1, P.gray, { sw: 0.6 }) + circle(-0.3, -13.7, 0.3, P.white, { sw: 0 })
        + circle(0, -6, 4.6, P.dark, { sw: 1 }) + circle(0, -6, 4, mix(P.dark, P.gray, 0.4), { sw: 0.5 }) + circle(0, -6, 1.6, P.dark, { sw: 0.6 })
        + path('M-2.4 -8.4Q-1.2 -9.4 0.2 -9.4', 'none', { sw: 0.6, stroke: P.white, op: 0.4 }) + rect(-1.2, -1.6, 2.4, 0.6, P.gray, { rx: 0.3, sw: 0 });
    },
  },
  'portable-radio': {
    w: 17, h: 16, grip: [0, -11], label: 'Portable radio',
    draw: o => {
      const c = col(o, P.red);
      return capsule([[5, -10], [8, -16]], 0.35, P.steel) + circle(8, -16, 0.4, P.steel, { sw: 0.5 })
        + capsule([[-4.6, -10], [-4.6, -11.4], [4.6, -11.4], [4.6, -10]], 0.8, P.dark)
        + rect(-8, -10, 16, 10, c, { rx: 1.4 }) + circle(-3.6, -5, 3.6, P.cream, { sw: 0.9 })
        + grid(-6, -7.4, 5, 5, 1.2, 1.2, (x, y) => circle(x, y, 0.3, P.dark, { sw: 0 }))
        + rect(1.2, -8.6, 5.6, 3, P.cream, { sw: 0.8, rx: 0.3 }) + rep(9, i => ln(1.8 + i * 0.6, -8.2, 1.8 + i * 0.6, -7.4 + (i % 2) * 0.3, 0.35))
        + ln(4.6, -8.4, 4.6, -5.8, 0.6, P.red) + text(4, -6, 'FM AM', { size: 0.7 })
        + circle(2.6, -2.8, 1.2, P.dark, { sw: 0.8 }) + ln(2.6, -2.8, 2.6, -3.8, 0.5, P.white) + circle(5.6, -2.8, 1.2, P.dark, { sw: 0.8 }) + ln(5.6, -2.8, 6.3, -3.4, 0.5, P.white)
        + shine(-7.2, -8.6, -7.2, -2, 0.5);
    },
  },
  boombox: {
    w: 34, h: 22, grip: [0, -20.6], label: 'Boombox',
    draw: o => {
      const c = col(o, P.steel);
      const spk = x => circle(x, -7.6, 5.6, P.dark, { sw: 1.2 }) + circle(x, -7.6, 4.6, mix(P.dark, P.gray, 0.35), { sw: 0.5 }) + rep(3, i => circle(x, -7.6, 1.2 + i * 1.1, 'none', { sw: 0.35, op: 0.6 })) + circle(x, -7.6, 1, P.steel, { sw: 0.6 });
      return capsule([[10, -16], [15, -21.4]], 0.35, P.steel) + capsule([[-12, -16], [-12, -20.6], [12, -20.6], [12, -16]], 1.2, P.dark)
        + rect(-16.5, -16, 33, 16, c, { rx: 1.6 }) + spk(-10.6) + spk(10.6)
        + rect(-4.6, -12.4, 9.2, 7.4, P.dark, { sw: 0.9, rx: 0.4 }) + rect(-3.8, -11.6, 7.6, 4.2, mix(P.sky, P.white, 0.2), { sw: 0.6 })
        + circle(-1.6, -9.5, 0.9, P.white, { sw: 0.5 }) + circle(1.6, -9.5, 0.9, P.white, { sw: 0.5 }) + ln(-1.6, -8.5, 1.6, -8.5, 0.5)
        + rep(6, i => rect(-4.2 + i * 1.45, -6.6, 1.2, 1.2, P.gray, { sw: 0.4 })) + rect(-4.6, -15.2, 9.2, 2, P.dark, { sw: 0.6, rx: 0.3 })
        + rep(10, i => ln(-4 + i * 0.9, -14.9, -4 + i * 0.9, -13.6, 0.35, P.gray)) + rect(-4.6, -3.8, 9.2, 2.2, P.dark, { sw: 0.6, rx: 0.3 })
        + circle(-2.4, -2.7, 0.6, P.red, { sw: 0.4 }) + circle(2.4, -2.7, 0.6, P.gray, { sw: 0.4 });
    },
  },
  router: {
    w: 15, h: 11, grip: [0, -1.5], label: 'Wi-fi router',
    draw: o => capsule([[-5, -2], [-6.4, -10.4]], 0.6, P.dark) + capsule([[0, -2], [0, -10.8]], 0.6, P.dark) + capsule([[5, -2], [6.4, -10.4]], 0.6, P.dark)
      + poly([[-7.5, 0], [7.5, 0], [6.6, -2.6], [-6.6, -2.6]], col(o, P.white)) + ln(-7, -0.8, 7, -0.8, 0.4, undefined, 0.5)
      + rep(5, i => circle(-3.6 + i * 1.8, -1.6, 0.3, i === 4 ? P.orange : P.green, { sw: 0.3 }))
      + path('M-1.6 -12.6Q0 -14 1.6 -12.6M-2.6 -13.6Q0 -15.8 2.6 -13.6', 'none', { sw: 0.6, op: 0.6 }),
  },
  'tv-set': {
    w: 30, h: 34, grip: [-12, -14], ground: true, label: 'Old television set',
    draw: o => {
      const c = col(o, P.woodDark);
      return capsule([[-1, -24], [-8, -33.6]], 0.35, P.steel) + capsule([[1, -24], [9, -32]], 0.35, P.steel) + ellipse(0, -24, 3, 1.2, P.dark)
        + rect(-11, -1.4, 3, 1.4, P.dark, { sw: 0.7 }) + rect(8, -1.4, 3, 1.4, P.dark, { sw: 0.7 })
        + rect(-15, -24, 30, 22.6, c, { rx: 1.6 }) + rect(-13, -22, 19.6, 18.6, P.dark, { rx: 1, sw: 1 })
        + rect(-12, -21, 17.6, 16.6, mix(P.slate, P.sky, 0.4), { rx: 3, sw: 0.8 }) + path('M-10 -18.6Q-6 -20 -2 -19.6', 'none', { sw: 1, stroke: P.white, op: 0.5 })
        + rect(7.6, -22, 6, 18.6, mix(c, P.white, 0.15), { rx: 0.4, sw: 0.8 }) + circle(10.6, -18.6, 1.8, P.dark, { sw: 0.8 }) + ln(10.6, -18.6, 11.6, -19.8, 0.5, P.white)
        + circle(10.6, -13.6, 1.4, P.dark, { sw: 0.8 }) + rep(5, i => ln(8.6, -10 + i * 1, 12.6, -10 + i * 1, 0.4)) + circle(10.6, -4.6, 0.5, P.red, { sw: 0.4 });
    },
  },
  'game-controller': {
    w: 10, h: 6.4, grip: [-3.4, -3], label: 'Game controller',
    draw: o => path('M-3 -6Q0 -5.4 3 -6Q4.8 -6.2 5 -4L5 -1.2Q4.8 0.4 3.6 0Q2.8 -0.2 2 -1.6Q0 -2 -2 -1.6Q-2.8 -0.2 -3.6 0Q-4.8 0.4 -5 -1.2L-5 -4Q-4.8 -6.2 -3 -6Z', col(o, P.dark))
      + path('M-3.9 -4.2h0.6v-0.6h0.6v0.6h0.6v0.6h-0.6v0.6h-0.6v-0.6h-0.6Z', P.gray, { sw: 0.4 })
      + circle(3.4, -4.6, 0.38, P.green, { sw: 0.3 }) + circle(4.1, -3.9, 0.38, P.red, { sw: 0.3 }) + circle(2.7, -3.9, 0.38, P.blue, { sw: 0.3 }) + circle(3.4, -3.2, 0.38, P.yellow, { sw: 0.3 })
      + circle(-1.3, -2.8, 0.8, P.gray, { sw: 0.6 }) + circle(1.3, -2.8, 0.8, P.gray, { sw: 0.6 }) + rect(-0.6, -4.8, 1.2, 0.4, P.gray, { sw: 0.3, rx: 0.2 }),
  },
  'e-reader': {
    w: 8, h: 11, grip: [0, -3], label: 'E-reader',
    draw: o => rect(-4, -11, 8, 11, col(o, P.dark), { rx: 0.8 }) + rect(-3.3, -10.3, 6.6, 8.6, mix(P.gray, P.white, 0.6), { sw: 0.6 })
      + text(0, -9.2, 'Chapter 4', { size: 0.8 }) + hlines(-2.7, 2.7, -8.2, 9, 0.65, 0.3, INK, 0.7) + ln(-2.7, -2.4, 0.8, -2.4, 0.3, INK, 0.7)
      + text(0, -0.8, '', { size: 0.5 }) + rect(-1, -1.2, 2, 0.5, P.gray, { sw: 0, rx: 0.25 }),
  },
  smartwatch: {
    w: 3.6, h: 10, grip: [0, -5], label: 'Smartwatch',
    draw: o => rect(-1.2, -10, 2.4, 10, col(o, P.navy), { rx: 0.6 }) + rep(4, i => circle(0, -1.6 - i * 0.8, 0.2, INK, { sw: 0 }))
      + rect(-1.8, -6.8, 3.6, 4, P.dark, { rx: 1 }) + rect(-1.4, -6.4, 2.8, 3.2, INK, { sw: 0, rx: 0.6 })
      + text(0, -4.6, '9:41', { size: 1, fill: P.white }) + path('M-1 -3.8A1 0.4 0 0 0 1 -3.8', 'none', { sw: 0.4, stroke: P.green }) + rect(1.8, -5.4, 0.4, 0.9, P.steel, { sw: 0.4, rx: 0.15 }),
  },
  'power-bank': {
    w: 5, h: 10.4, grip: [0, -3], label: 'Power bank',
    draw: o => capsule([[0.6, -8.4], [0.6, -9.6], [2.4, -10.2], [3.6, -9.4]], 0.3, P.white) + rect(0.2, -8.6, 0.8, 0.8, P.white, { sw: 0.5 })
      + rect(-2.3, -8, 4.6, 8, col(o, P.dark), { rx: 0.7 }) + rep(4, i => circle(-1.2 + i * 0.8, -6.6, 0.22, i < 3 ? P.sky : P.gray, { sw: 0 }))
      + rect(-1, -7.8, 2, 0.3, INK, { sw: 0 }) + ln(-1.6, -5.6, -1.6, -1, 0.5, P.white, 0.3) + text(0, -2.6, '10000', { size: 0.6, fill: P.gray }),
  },
  'earbuds-case': {
    w: 6.4, h: 6.6, grip: [0, -1.4], label: 'Earbuds in their case',
    draw: o => {
      const c = col(o, P.white);
      const bud = x => capsule([[x, -3.2], [x + (x < 0 ? -0.2 : 0.2), -2.2]], 0.5, P.white) + ellipse(x, -3.6, 0.7, 0.55, P.white, { sw: 0.6 }) + circle(x + (x < 0 ? 0.35 : -0.35), -3.6, 0.18, P.gray, { sw: 0 });
      return rot(-35, -2.3, -2.8, path('M-2.3 -2.8Q-2.4 -5.6 0 -5.6Q2.4 -5.6 2.3 -2.8Z', c) + path('M-1.9 -2.9Q-1.9 -4.8 0 -4.8Q1.9 -4.8 1.9 -2.9Z', P.gray, { sw: 0.4 }))
        + bud(-0.9) + bud(0.9) + rect(-2.4, -2.8, 4.8, 2.8, c, { rx: 1.2 }) + ln(-2.2, -2.2, 2.2, -2.2, 0.4, undefined, 0.6) + circle(0, -1.2, 0.18, P.green, { sw: 0 });
    },
  },
  'computer-tower': {
    w: 16, h: 27, grip: [-6, -26], ground: true, label: 'Desktop computer tower',
    draw: o => {
      const c = col(o, P.dark);
      return block(-7, -26, 11, 26, 4, 2, c) + rect(-6, -24.6, 9, 2.4, dk(c, 0.2), { sw: 0.7, rx: 0.3 }) + ln(-5.4, -23.4, 1.6, -23.4, 0.5, P.gray)
        + circle(-1.5, -19.2, 1.1, P.dark, { sw: 0.8 }) + circle(-1.5, -19.2, 0.4, P.sky, { sw: 0 })
        + rect(-5, -16.6, 2.2, 0.8, P.gray, { sw: 0.4 }) + rect(-2, -16.6, 2.2, 0.8, P.gray, { sw: 0.4 })
        + rep(8, i => ln(-5.4, -13 + i * 1.4, 2.4, -13 + i * 1.4, 0.45, P.gray, 0.6)) + rect(-7.4, -0.6, 2, 0.6, P.dark, { sw: 0.5 }) + rect(2, -0.6, 2, 0.6, P.dark, { sw: 0.5 });
    },
  },
  webcam: {
    w: 7, h: 5, grip: [0, -2], label: 'Webcam',
    draw: o => capsule([[-1.2, -2.4], [-1.6, -0.2], [1.6, -0.2], [1.2, -2.4]], 0.5, P.dark)
      + rect(-3.5, -5, 7, 3, col(o, P.dark), { rx: 1.4 }) + circle(0, -3.5, 1.1, P.dark, { sw: 0.7 }) + circle(0, -3.5, 0.6, P.navy, { sw: 0.4 }) + circle(-0.2, -3.7, 0.18, P.white, { sw: 0 })
      + circle(2.4, -3.5, 0.25, P.green, { sw: 0 }) + rect(-3, -4.6, 1.4, 0.4, P.gray, { sw: 0, rx: 0.2 }),
  },
  headset: {
    w: 11, h: 12, grip: [0, -11.5], label: 'Call-centre headset',
    draw: o => capsule(arc(0, -5, 4.4, 6.4, 190, 350, 12), 0.8, P.dark) + rect(-5.6, -6.6, 2.4, 4.6, col(o, P.dark), { rx: 1 }) + ellipse(-3.2, -4.3, 0.5, 2, P.gray, { sw: 0.6 })
      + rect(3.2, -6.6, 2.4, 4.6, col(o, P.dark), { rx: 1 }) + ellipse(3.2, -4.3, 0.5, 2, P.gray, { sw: 0.6 })
      + capsule([[-4.6, -2.8], [-4, 0.2], [-0.6, 0.6]], 0.35, P.dark) + ellipse(0, 0.6, 0.9, 0.6, P.dark, { sw: 0.6 }) + capsule([[4.6, -2], [5.4, 0]], 0.3, P.dark),
  },
  projector: {
    w: 15, h: 6.6, grip: [0, -5], label: 'Projector',
    draw: o => {
      const c = col(o, P.white);
      return rect(-6, -0.8, 1.4, 0.8, P.dark, { sw: 0.5 }) + rect(4.6, -0.8, 1.4, 0.8, P.dark, { sw: 0.5 })
        + poly([[-7, -1], [7, -1], [6, -6], [-6, -6]], c) + rect(-7, -1.6, 14, 0.8, dk(c, 0.1), { sw: 0.6 })
        + circle(3.4, -3.4, 2, P.dark) + circle(3.4, -3.4, 1.3, P.navy, { sw: 0.6 }) + circle(3, -3.8, 0.4, P.white, { sw: 0 })
        + rep(6, i => ln(-5.6 + i * 0.8, -4.8, -5.6 + i * 0.8, -2.6, 0.4)) + circle(0, -5.2, 0.3, P.green, { sw: 0 }) + rect(-1, -5.6, 1.6, 0.4, P.gray, { sw: 0, rx: 0.2 });
    },
  },

  // ======================================================================
  // ---- trades and tools ------------------------------------------------
  hammer: {
    w: 10, h: 18, grip: [0, -5], label: 'Claw hammer',
    draw: o => rect(-0.9, -15, 1.8, 15, P.wood, { rx: 0.6 }) + rect(-1.05, -6.4, 2.1, 6.4, col(o, P.dark), { rx: 0.8 }) + rep(4, i => ln(-1, -5.4 + i * 1.3, 1, -5.4 + i * 1.3, 0.4, P.gray))
      + shine(-0.3, -14, -0.3, -7.6, 0.5)
      + path('M-1.6 -18L1.4 -18L1.4 -15.2L-1.6 -15.2Z', P.steel) + rect(1.4, -17.6, 2.8, 2, P.steel, { sw: 1 }) + rect(4.2, -17.9, 0.8, 2.6, P.steel, { rx: 0.3, sw: 1 })
      + path('M-1.6 -17.8Q-3.6 -17.8 -4.8 -16.2Q-4 -16.6 -3.4 -16.2L-3.2 -15.4Q-2.4 -16.2 -1.6 -15.6Z', P.steel) + ln(-4.4, -16.6, -3.4, -16.4, 0.4),
  },
  screwdriver: {
    w: 2, h: 13, grip: [0, -3], label: 'Screwdriver',
    draw: o => {
      const c = col(o, P.red);
      return rect(-1, -5.6, 2, 5.6, c, { rx: 0.8 }) + rep(3, i => ln(-0.4 + i * 0.4, -5, -0.4 + i * 0.4, -0.8, 0.4, P.white, 0.5)) + ellipse(0, -0.3, 1, 0.35, dk(c, 0.2), { sw: 0.6 })
        + rect(-0.7, -6.6, 1.4, 1.1, P.dark, { sw: 0.7, rx: 0.2 }) + rect(-0.25, -12.2, 0.5, 5.6, P.steel, { sw: 0.7 }) + poly([[-0.4, -12.2], [0.4, -12.2], [0.15, -13], [-0.15, -13]], P.steel, { sw: 0.6 });
    },
  },
  wrench: {
    w: 3.6, h: 14, grip: [0, -6], label: 'Wrench',
    draw: o => {
      const c = col(o, P.steel);
      return rect(-0.65, -11.4, 1.3, 9.2, c, { rx: 0.4 }) + shine(-0.2, -10.4, -0.2, -3.6, 0.4)
        + path('M-0.8 -11.2Q-1.8 -12 -1.8 -12.8Q-1.8 -13.8 -1 -14L-0.6 -12.8L0.6 -12.8L1 -14Q1.8 -13.8 1.8 -12.8Q1.8 -12 0.8 -11.2Z', c)
        + circle(0, -1.6, 1.5, c) + circle(0, -1.6, 0.75, P.cream, { sw: 0.6 }) + rep(6, i => { const a = i * 60 * Math.PI / 180; return ln(0, -1.6, 0.75 * Math.cos(a), -1.6 + 0.75 * Math.sin(a), 0.25, undefined, 0.5); })
        + text(0, -6.4, '13', { size: 0.8, rot: -90 });
    },
  },
  pliers: {
    w: 5, h: 13, grip: [0, -3.5], label: 'Pliers',
    draw: o => {
      const c = col(o, P.red);
      return path('M-0.3 -8.4L-1.8 -0.4Q-2.2 0.2 -2.7 -0.2L-1.2 -8Z', c) + path('M0.3 -8.4L1.8 -0.4Q2.2 0.2 2.7 -0.2L1.2 -8Z', c)
        + path('M-0.8 -8.6L-1.2 -8L-0.6 -10.8L-0.1 -13L0.15 -12.8L0 -9.4Z', P.steel) + path('M0.8 -8.6L1.2 -8L0.6 -10.8L0.1 -13L-0.15 -12.8L0 -9.4Z', mix(P.steel, P.white, 0.3))
        + circle(0, -8.4, 1, P.steel, { sw: 0.8 }) + circle(0, -8.4, 0.35, P.dark, { sw: 0 }) + rep(3, i => ln(-0.4, -11.6 + i * 0.6, 0.4, -11.6 + i * 0.6, 0.3, undefined, 0.6));
    },
  },
  'power-drill': {
    w: 15, h: 14, grip: [-2, -7], label: 'Cordless drill',
    draw: o => {
      const c = col(o, P.yellow);
      return rect(-5.4, -2.6, 7, 2.6, P.dark, { rx: 0.6 }) + rect(-4.8, -2, 5.8, 0.6, P.gray, { sw: 0, rx: 0.3 })
        + path('M-3.8 -2.6L-2.6 -8.8L0.6 -8.8L0.4 -2.6Z', P.dark) + path('M0.6 -7.6Q1.4 -6.8 0.4 -6.2', 'none', { sw: 0.9 })
        + rect(0.4, -7.8, 1, 1.4, P.dark, { sw: 0.7, rx: 0.3 })
        + path('M-6 -9Q-6.4 -13.6 -3 -13.6L3.6 -13.6Q4.6 -13.4 4.6 -12L4.6 -9.6Q4.4 -8.6 3.4 -8.6L-4.8 -8.6Q-6 -8.6 -6 -9Z', c)
        + rect(-3.8, -13, 1.2, 3.8, P.dark, { sw: 0, op: 0.7 }) + rep(3, i => ln(-5.2 + i * 0.6, -12.4, -5.2 + i * 0.6, -9.6, 0.4))
        + rect(4.6, -12.6, 2.4, 3, P.dark, { rx: 0.4 }) + rep(3, i => ln(5 + i * 0.7, -12.4, 5 + i * 0.7, -9.8, 0.35, P.gray))
        + poly([[7, -11.6], [7.8, -11.4], [7.8, -10.8], [7, -10.6]], P.steel, { sw: 0.6 }) + capsule([[7.8, -11.1], [10.4, -11.1]], 0.25, P.steel)
        + shine(-4.4, -12.4, 3, -12.6, 0.5);
    },
  },
  'circular-saw': {
    w: 18, h: 13, grip: [-2, -11], label: 'Circular saw',
    draw: o => {
      const c = col(o, P.teal);
      return rect(-9, -1.2, 18, 1.2, P.steel, { rx: 0.3 }) + path('M-6.6 -1.2A7 7 0 0 1 7.4 -1.2Z', P.steel)
        + rep(16, i => { const a = Math.PI + i * Math.PI / 15; return ln(0.4 + 6.6 * Math.cos(a), -1.2 + 6.6 * Math.sin(a), 0.4 + 7.2 * Math.cos(a), -1.2 + 7.2 * Math.sin(a), 0.4); })
        + path('M-5.4 -1.2A5.8 5.8 0 0 1 6.2 -1.2', mix(P.steel, P.white, 0.3), { sw: 0.6 }) + circle(0.4, -1.8, 0.7, P.dark, { sw: 0.5 })
        + path('M-1 -5.6L5.6 -5.6L7.6 -3L7.6 -1.2L0 -1.2Z', P.dark, { sw: 0.9, op: 0 })
        + rect(-3, -8, 6, 5, c, { rx: 1.2 }) + rep(4, i => ln(-2.2 + i * 1.2, -7.4, -2.2 + i * 1.2, -3.6, 0.4))
        + capsule([[-6.4, -6], [-4.4, -11.6], [1.6, -11.6], [2.2, -7.6]], 1.1, P.dark) + rect(-2.4, -10.6, 1, 1.2, P.red, { sw: 0.5 })
        + capsule([[-9, -5], [-11, -3]], 0.4, P.dark);
    },
  },
  level: {
    w: 34, h: 3.4, grip: [-10, -1.7], label: 'Spirit level',
    draw: o => {
      const c = col(o, P.yellow);
      const vial = x => rect(x - 1.6, -2.6, 3.2, 1.8, P.dark, { rx: 0.3, sw: 0.7 }) + rect(x - 1.3, -2.3, 2.6, 1.2, mix(P.green, P.yellow, 0.5), { rx: 0.5, sw: 0.5 })
        + ellipse(x, -1.7, 0.45, 0.35, P.white, { sw: 0.4 }) + ln(x - 0.6, -2.3, x - 0.6, -1.1, 0.3) + ln(x + 0.6, -2.3, x + 0.6, -1.1, 0.3);
      return rect(-17, -3.4, 34, 3.4, c, { rx: 0.3 }) + rect(-17, -3.4, 1.2, 3.4, P.dark, { rx: 0.3, sw: 0.8 }) + rect(15.8, -3.4, 1.2, 3.4, P.dark, { rx: 0.3, sw: 0.8 })
        + vial(0) + vial(-10) + rect(8, -2.8, 5, 2.2, 'none', { sw: 0.5, rx: 1.1 }) + ln(-15, -0.4, 15, -0.4, 0.4, undefined, 0.4);
    },
  },
  'tape-measure': {
    w: 7, h: 5.2, grip: [-0.6, -2.6], label: 'Tape measure',
    draw: o => {
      const c = col(o, P.yellow);
      return rect(1.6, -1.6, 5, 1, P.yellow, { sw: 0.6 }) + rep(6, i => ln(2.2 + i * 0.75, -1.6, 2.2 + i * 0.75, -1.1 + (i % 2) * 0.2, 0.3)) + rect(6.4, -1.9, 0.5, 1.6, P.steel, { sw: 0.5 })
        + path('M-3.4 0L2.6 0L2.6 -3.8Q2.6 -5.2 1.2 -5.2L-2 -5.2Q-3.4 -5.2 -3.4 -3.8Z', c) + circle(-0.4, -2.6, 1.6, P.dark, { sw: 0.8 }) + circle(-0.4, -2.6, 0.5, P.steel, { sw: 0.5 })
        + rect(-1.4, -5.8, 2, 0.8, P.dark, { rx: 0.3, sw: 0.6 }) + rect(1.6, -1.8, 1, 1.4, P.dark, { sw: 0.5 });
    },
  },
  'utility-knife': {
    w: 10, h: 2.8, grip: [-1.6, -1.3], label: 'Utility knife',
    draw: o => poly([[3.6, -1.6], [6.6, -1.2], [3.6, -0.4]], P.steel, { sw: 0.7 }) + ln(4, -1.3, 5.4, -1.2, 0.3, undefined, 0.5)
      + path('M-5 -0.6Q-5.2 -2.2 -3.6 -2.4L3 -2.2Q4 -2 3.8 -0.8L3.4 0L-4.4 0Q-5 0 -5 -0.6Z', col(o, P.yellow))
      + rect(-3.6, -2, 4, 1, P.dark, { rx: 0.4, sw: 0.6 }) + rep(4, i => ln(-1.6 + i * 0.4, -2.7, -1.6 + i * 0.4, -2.2, 0.4)) + rect(-2, -2.8, 1.6, 0.6, P.dark, { sw: 0.5, rx: 0.2 })
      + screw(2.4, -1.2, 0.35),
  },
  crowbar: {
    w: 7, h: 36, grip: [0, -18], label: 'Crowbar',
    draw: o => {
      const c = col(o, P.red);
      return capsule([[0.4, -0.4], [0, -2], [0, -31], [-0.6, -33.6], [-2.8, -35.2], [-4.6, -34.4], [-5.2, -33]], 1, c)
        + poly([[-5.6, -33.2], [-4.6, -32.8], [-5.6, -31.6]], P.dark, { sw: 0.5 }) + ln(-5.4, -33.2, -5.4, -32, 0.5, P.white)
        + poly([[-0.5, -1.2], [0.5, -1.2], [1.6, 0], [0.2, 0]], P.steel, { sw: 0.6 }) + shine(-0.2, -28, -0.2, -6, 0.4);
    },
  },
  'paint-roller': {
    w: 10, h: 18, grip: [0, -3], label: 'Paint roller',
    draw: o => capsule([[0, -6], [0, -9], [4.6, -11], [4.6, -13.4], [-1.2, -14.4]], 0.35, P.steel)
      + rect(-1, -6.8, 2, 6.8, P.dark, { rx: 0.8 }) + rep(3, i => ln(-0.9, -5.4 + i * 1.4, 0.9, -5.4 + i * 1.4, 0.4, P.gray)) + circle(0, -0.8, 0.35, P.cream, { sw: 0.4 })
      + rect(-5, -17.8, 9.4, 3.6, col(o, P.sky), { rx: 1.6 }) + path('M-4.4 -16.6Q-2 -17.6 0 -16.8Q2 -15.6 3.8 -16.8', 'none', { sw: 0.5, op: 0.5 })
      + rect(-5, -17.8, 1, 3.6, mix(col(o, P.sky), P.white, 0.5), { sw: 0.5, rx: 0.5 }) + path('M1.4 -14.2Q1.6 -13 1.2 -12.4', 'none', { sw: 0.9, stroke: col(o, P.sky) }),
  },
  'paint-can': {
    w: 10.6, h: 12, grip: [0, -11.6], label: 'Can of paint',
    draw: o => {
      const c = col(o, P.teal);
      return capsule(arc(0, -8.4, 5, 3.6, 180, 360, 10), 0.3, P.steel) + rect(-4.4, -9, 8.8, 9, P.steel, { rx: 0.5 })
        + ellipse(0, -9, 4.4, 1, mix(P.steel, P.white, 0.3), { sw: 1 }) + ellipse(0, -9, 3.4, 0.7, c, { sw: 0.6 })
        + rect(-4.4, -7.6, 8.8, 5.6, P.white, { sw: 0.8 }) + rect(-4.4, -7.6, 8.8, 2, c, { sw: 0.6 }) + text(0, -6.1, 'INTERIOR', { size: 1.1, fill: P.white, weight: 'bold' })
        + text(0, -4.2, 'Eggshell', { size: 1 }) + text(0, -2.8, '1 GAL', { size: 0.8 }) + path('M2.6 -8.6Q2.8 -6 2.6 -5.2Q2.4 -4.4 2.2 -5.2Q2 -7 2.2 -8.6Z', c, { sw: 0.5 })
        + circle(-4.6, -8.4, 0.5, P.steel, { sw: 0.5 }) + circle(4.6, -8.4, 0.5, P.steel, { sw: 0.5 }) + capsule([[-1.4, -12.4], [1.4, -12.4]], 0.9, P.woodDark);
    },
  },
  paintbrush: {
    w: 4.6, h: 15, grip: [0, -3], label: 'Paintbrush',
    draw: o => path('M-0.9 -8L0.9 -8L1.1 -2Q1.1 0 0 0Q-1.1 0 -1.1 -2Z', col(o, P.wood)) + circle(0, -1.4, 0.35, P.cream, { sw: 0.5 })
      + rect(-2, -10.6, 4, 2.8, P.steel, { sw: 0.9 }) + ln(-2, -9.2, 2, -9.2, 0.4, undefined, 0.5)
      + path('M-2 -10.6L-2.2 -14.2Q0 -15.2 2.2 -14.2L2 -10.6Z', P.dark) + rep(5, i => ln(-1.4 + i * 0.7, -10.8, -1.6 + i * 0.8, -14, 0.35, P.gray, 0.7))
      + path('M-2.2 -14.2Q0 -15.2 2.2 -14.2L2.1 -12.8Q1 -13.4 0.6 -12.6Q0 -13.6 -1 -12.8Q-1.6 -13.4 -2.1 -12.8Z', P.white, { sw: 0.6 }),
  },
  'caulk-gun': {
    w: 22, h: 9, grip: [-5.8, -3], label: 'Caulk gun',
    draw: o => capsule([[-11, -6.4], [10, -6.4]], 0.35, P.steel) + capsule([[-11, -7.4], [-11, -5.4]], 0.4, P.steel)
      + rect(-3, -8, 11, 3.2, P.white, { rx: 0.6 }) + rect(-1, -8, 5, 3.2, P.blue, { sw: 0.6 }) + text(1.5, -5.9, 'SEAL', { size: 1.1, fill: P.white, weight: 'bold' })
      + poly([[8, -7.4], [11, -6.6], [11, -6.2], [8, -5.4]], P.white, { sw: 0.8 }) + ln(10.6, -6.6, 10.6, -6.2, 0.4)
      + rect(-4.6, -8.6, 1.6, 4.4, col(o, P.red), { sw: 0.8, rx: 0.3 }) + rect(8, -8.6, 1, 4.4, col(o, P.red), { sw: 0.8, rx: 0.3 })
      + capsule([[-3.6, -8.2], [8.4, -8.2]], 0.5, col(o, P.red)) + capsule([[-3.6, -4.8], [8.4, -4.8]], 0.5, col(o, P.red))
      + path('M-4.6 -4.4L-5.4 -0.4Q-5.4 0.2 -6.2 0.2L-7.2 0.2L-6.4 -4.4Z', P.dark) + capsule([[-3.6, -4.2], [-3.2, -0.6]], 0.7, col(o, P.red)),
  },
  'extension-ladder': {
    w: 22, h: 140, grip: [-9, -70], ground: true, label: 'Extension ladder',
    draw: o => {
      const c = col(o, P.steel);
      const rail = (x0, x1, y0, y1) => capsule([[x0, y0], [x1, y1]], 1.4, c);
      return rep(13, i => capsule([[-7.4 + i * 0.12, -6 - i * 7.6], [7.4 - i * 0.12, -6 - i * 7.6]], 0.7, c)) + rail(-8, -6.4, 0, -100) + rail(8, 6.4, 0, -100)
        + rep(12, i => capsule([[-5.4 + i * 0.1, -50 - i * 7.6], [5.4 - i * 0.1, -50 - i * 7.6]], 0.6, lt(c, 0.2))) + rail(-6, -4.6, -42, -140) + rail(6, 4.6, -42, -140)
        + rect(-10, -2, 4, 2, P.dark, { rx: 0.4 }) + rect(6, -2, 4, 2, P.dark, { rx: 0.4 }) + rect(-7.8, -64, 2.6, 3, P.orange, { sw: 0.8 }) + rect(5.2, -64, 2.6, 3, P.orange, { sw: 0.8 })
        + capsule([[-5, -66], [-5.6, -44]], 0.25, P.yellow) + rect(-2, -20, 4, 5, P.yellow, { sw: 0.6 }) + text(0, -16.6, '!', { size: 3, weight: 'bold' })
        + rect(-5.6, -140.6, 2, 1.4, P.dark, { sw: 0.6, rx: 0.4 }) + rect(3.6, -140.6, 2, 1.4, P.dark, { sw: 0.6, rx: 0.4 });
    },
  },
  'step-ladder': {
    w: 28, h: 62, grip: [0, -56], ground: true, label: 'Step ladder',
    draw: o => {
      const c = col(o, P.mustard);
      return capsule([[-6, -58], [-13, 0]], 1.4, dk(c, 0.2)) + capsule([[6, -58], [13, 0]], 1.4, dk(c, 0.2)) + capsule([[-8.6, -26], [8.6, -26]], 0.4, P.steel)
        + rep(4, i => { const y = -12 - i * 12, x = 10.6 - i * 1.2; return rect(-x, y - 1.4, x * 2, 2.6, P.steel, { rx: 0.3 }) + rep(5, j => ln(-x + 1 + j * (x * 2 - 2) / 4, y - 1, -x + 1 + j * (x * 2 - 2) / 4, y + 0.8, 0.3, undefined, 0.4)); })
        + capsule([[-6.4, -60], [-11.8, -1]], 1.6, c) + capsule([[6.4, -60], [11.8, -1]], 1.6, c)
        + rect(-8, -62, 16, 3.6, P.dark, { rx: 0.8 }) + rect(-6.6, -61.4, 4, 2.4, P.gray, { rx: 0.3, sw: 0.5 })
        + rect(-14, -1.4, 3.6, 1.4, P.dark, { rx: 0.4, sw: 0.8 }) + rect(10.4, -1.4, 3.6, 1.4, P.dark, { rx: 0.4, sw: 0.8 })
        + rect(-3, -34, 6, 4.6, P.white, { sw: 0.6 }) + text(0, -31, 'NOT A STEP', { size: 0.8, fill: P.red, weight: 'bold' });
    },
  },
  toolbelt: {
    w: 24, h: 18, grip: [0, -16], label: 'Tool belt',
    draw: o => {
      const c = col(o, P.wood);
      return rect(-8.6, -18, 1.8, 6, P.wood, { rx: 0.6 }) + rect(-9.1, -21.2, 2.8, 3.6, P.steel, { sw: 1 }) + rect(-6.3, -20.8, 1.4, 1.6, P.steel, { sw: 0.7 })
        + rect(6.2, -18.6, 0.9, 6, P.yellow, { sw: 0.7 }) + poly([[6.2, -18.6], [7.1, -18.6], [6.65, -19.6]], P.sand, { sw: 0.5 })
        + rect(3.4, -18, 1.2, 6, P.red, { rx: 0.4, sw: 0.8 }) + rect(3.75, -20, 0.5, 2, P.steel, { sw: 0.5 })
        + rect(-12, -16, 24, 3.4, dk(c, 0.15), { rx: 0.4 }) + rect(-1.6, -16.6, 3.2, 4.6, P.steel, { rx: 0.4, sw: 1 }) + rect(-0.8, -15.8, 1.6, 3, dk(c, 0.15), { sw: 0.6 })
        + path('M-11 -12.6L-3 -12.6L-3.4 -2Q-3.6 0 -5.6 0L-8.4 0Q-10.4 0 -10.6 -2Z', c) + path('M-10.6 -9L-3.2 -9', 'none', { sw: 0.5, dash: '0.5 0.4', stroke: P.cream })
        + path('M3 -12.6L11 -12.6L10.6 -2Q10.4 0 8.4 0L5.6 0Q3.6 0 3.4 -2Z', c) + rect(4.2, -11, 5.6, 4.6, lt(c, 0.1), { rx: 0.6, sw: 0.8 })
        + ln(4.6, -6.8, 9.4, -6.8, 0.5, P.cream, 0.8, '0.5 0.4') + screw(7, -9, 0.4) + ln(-9.6, -5, -4, -5, 0.4, undefined, 0.4);
    },
  },
  'jobsite-gloves': {
    w: 11, h: 10, grip: [0, -2], label: 'Jobsite gloves',
    draw: o => {
      const c = col(o, mix(P.sand, P.mustard, 0.3));
      const glove = (dx, f) => mv(dx, 0, path('M-2.6 0L-2.6 -3.6Q-4.2 -4.6 -4.4 -6Q-4.2 -6.6 -3.4 -6.2L-2.4 -5.2L-2.4 -8.8Q-2.2 -9.6 -1.6 -9.4L-1.4 -6.4L-1.2 -9.8Q-0.8 -10.4 -0.2 -10L-0.2 -6.4L0.2 -9.6Q0.6 -10.2 1.2 -9.6L1 -6.2L1.6 -8.6Q2.2 -9 2.6 -8.4L2.6 -4L2.4 0Z', f)
        + rect(-2.9, -2.2, 5.6, 2.2, P.blue, { rx: 0.3, sw: 1 }) + ln(-2.7, -1.1, 2.5, -1.1, 0.4, P.white, 0.6) + path('M-1.6 -4.4Q0 -3.8 1.4 -4.6', 'none', { sw: 0.4, op: 0.5 }));
      return glove(2.2, dk(c, 0.1)) + glove(-1.6, c);
    },
  },
  'safety-goggles': {
    w: 11, h: 5, grip: [0, -2.4], label: 'Safety goggles',
    draw: o => capsule([[-5.2, -2.6], [-5.6, -1.2]], 0.8, col(o, P.orange)) + capsule([[5.2, -2.6], [5.6, -1.2]], 0.8, col(o, P.orange))
      + path('M-5 -4.4Q0 -5.2 5 -4.4Q5.6 -2 4.4 -0.6Q2.4 0 0.8 -1Q0 -1.8 -0.8 -1Q-2.4 0 -4.4 -0.6Q-5.6 -2 -5 -4.4Z', mix(P.sky, P.white, 0.55))
      + path('M-5 -4.4Q0 -5.2 5 -4.4L4.9 -3.8Q0 -4.6 -4.9 -3.8Z', P.dark, { sw: 0.7 }) + rep(3, i => circle(-3 + i * 0.7, -4.2, 0.18, P.gray, { sw: 0 })) + rep(3, i => circle(1.6 + i * 0.7, -4.2, 0.18, P.gray, { sw: 0 }))
      + ln(-3.8, -1.6, -2.6, -3.4, 0.6, P.white, 0.8) + ln(1.8, -1.6, 3, -3.4, 0.6, P.white, 0.8),
  },
  'ear-protection': {
    w: 12, h: 12.6, grip: [0, -12], label: 'Ear defenders',
    draw: o => {
      const c = col(o, P.red);
      return capsule(arc(0, -6, 4.4, 6, 190, 350, 12), 0.9, P.dark) + capsule(arc(0, -6, 4.4, 6, 205, 335, 10), 0.4, P.steel)
        + capsule([[-4.6, -6], [-4.6, -4.4]], 0.6, P.steel) + capsule([[4.6, -6], [4.6, -4.4]], 0.6, P.steel)
        + rect(-6.2, -5.4, 3.4, 5.4, c, { rx: 1.6 }) + rect(-3.2, -5, 0.9, 4.6, P.dark, { rx: 0.4, sw: 0.7 }) + ln(-5.6, -4, -5.6, -1.4, 0.6, P.white, 0.5)
        + rect(2.8, -5.4, 3.4, 5.4, c, { rx: 1.6 }) + rect(2.3, -5, 0.9, 4.6, P.dark, { rx: 0.4, sw: 0.7 });
    },
  },
  'pipe-wrench': {
    w: 7, h: 21, grip: [0, -6], label: 'Pipe wrench',
    draw: o => {
      const c = col(o, P.red);
      return path('M-1.1 0L1.1 0L1.3 -13.4L-1.3 -13.4Z', c) + rect(-0.5, -12, 1, 10.6, dk(c, 0.2), { sw: 0.5, rx: 0.4 }) + circle(0, -0.9, 0.4, P.cream, { sw: 0.4 })
        + path('M-1.6 -13.4L1.6 -13.4L1.6 -15.6L-3.4 -15.6L-3.4 -14.6L-1.6 -14.6Z', c) + rep(4, i => ln(-3.2 + i * 0.5, -15.6, -3 + i * 0.5, -15.1, 0.35))
        + rect(0.6, -21, 1.6, 6.6, P.steel, { sw: 0.9 }) + path('M2.2 -21L-3.6 -21L-3.6 -19.4L0.6 -19.4Z', P.steel) + rep(4, i => ln(-3.2 + i * 0.6, -19.4, -3 + i * 0.6, -19.9, 0.35))
        + rect(-0.6, -18.4, 3.8, 1.8, P.steel, { rx: 0.8 }) + rep(6, i => ln(-0.2 + i * 0.6, -18.3, -0.2 + i * 0.6, -16.7, 0.3)) + shine(-0.5, -12, -0.5, -2, 0.4);
    },
  },
  multimeter: {
    w: 8, h: 11.4, grip: [0, -4], label: 'Multimeter',
    draw: o => rect(-3.2, -11.4, 6.4, 11, col(o, P.yellow), { rx: 1.1 }) + rect(-2.6, -10.8, 5.2, 9.8, P.dark, { rx: 0.5, sw: 0.8 })
      + rect(-2.1, -10.3, 4.2, 2.4, mix(P.sage, P.white, 0.3), { sw: 0.6 }) + text(0, -8.5, '12.08', { size: 1.4 })
      + circle(0, -5.2, 1.6, P.gray, { sw: 0.8 }) + ln(0, -5.2, 0, -6.6, 0.8) + rep(8, i => { const a = (200 + i * 20) * Math.PI / 180; return circle(2.2 * Math.cos(a), -5.2 + 2.2 * Math.sin(a), 0.12, P.white, { sw: 0 }); })
      + circle(-1.4, -1.8, 0.45, INK, { sw: 0.5 }) + circle(0, -1.8, 0.45, INK, { sw: 0.5 }) + circle(1.4, -1.8, 0.45, P.red, { sw: 0.5 }),
  },
  'work-light': {
    w: 9, h: 11, grip: [-1, -1.4], label: 'Clamp work light',
    draw: o => capsule([[3.6, -3.4], [4.8, -1.2], [6.6, -0.8]], 0.4, P.orange)
      + path('M-2.6 -2Q-4 -1.6 -3.6 -0.2L-1.2 -0.2L-1 -1.6', 'none', { sw: 0.9, stroke: P.dark }) + capsule([[-1.4, -2], [-1.6, -0.2]], 0.7, P.dark)
      + capsule([[-1.4, -2], [0, -4.4]], 0.7, P.dark)
      + rot(-30, 2, -7, path('M-2.4 -6Q-2.4 -11 2 -11Q6.4 -11 6.4 -6Z', col(o, P.steel)) + ellipse(2, -6, 4.4, 1, P.glow, { sw: 0.9 }) + circle(2, -6.4, 1.2, P.white, { sw: 0.6 })
        + rect(1, -12.6, 2, 1.8, P.dark, { sw: 0.7, rx: 0.3 }) + rep(5, i => ln(-0.6 + i * 1.3, -6.2, -0.4 + i * 1.2, -7.2, 0.3, P.gray))),
  },
  wheelbarrow: {
    w: 62, h: 32, grip: [-28, -22], ground: true, label: 'Wheelbarrow',
    draw: o => {
      const c = col(o, P.green);
      return capsule([[-30, -22], [16, -12]], 1.2, P.woodDark) + capsule([[-12, -15], [-14, 0], [-17, 0]], 0.9, P.dark) + capsule([[4, -12], [3, 0], [0, 0]], 0.9, P.dark)
        + wheel(20, -6, 6) + rep(8, i => { const a = i * 45 * Math.PI / 180; return ln(20 + 2.6 * Math.cos(a), -6 + 2.6 * Math.sin(a), 20 + 5.4 * Math.cos(a), -6 + 5.4 * Math.sin(a), 0.4, P.gray); })
        + capsule([[10, -14], [20, -6]], 0.8, P.dark)
        + path('M-18 -30L22 -30L15 -13Q14 -12 12 -12L-6 -12Q-8 -12 -9 -13Z', c) + path('M-18 -30L22 -30L21 -27.6L-16.8 -27.6Z', lt(c, 0.25), { sw: 0.8 })
        + path('M-10 -25Q4 -27 18 -25', 'none', { sw: 0.5, op: 0.4 }) + rect(-31.6, -23.2, 4.6, 2.2, P.dark, { rx: 1, sw: 0.9 })
        + path('M-6 -30Q-2 -34 4 -32Q10 -34 14 -30Z', mix(P.wood, P.sand, 0.3), { sw: 0.9 });
    },
  },
  sledgehammer: {
    w: 12, h: 50, grip: [0, -20], label: 'Sledgehammer',
    draw: o => longHandle(-44, 0, col(o, P.wood), 1.4) + rect(-1.4, -10, 2.8, 10, P.dark, { rx: 0.9 }) + rep(5, i => ln(-1.2, -8.6 + i * 1.6, 1.2, -8.6 + i * 1.6, 0.4, P.gray))
      + rect(-6, -50, 12, 6.4, P.dark, { rx: 0.6 }) + rect(-6.8, -50.4, 1.2, 7.2, P.steel, { rx: 0.4, sw: 1 }) + rect(5.6, -50.4, 1.2, 7.2, P.steel, { rx: 0.4, sw: 1 })
      + ln(-4.4, -48.8, 4.4, -48.8, 0.6, P.white, 0.4) + rect(-1.6, -44, 3.2, 1.6, P.dark, { sw: 0.7 }),
  },
  rake: {
    w: 22, h: 95, grip: [0, -50], label: 'Leaf rake',
    draw: o => longHandle(-95, -16, P.wood) + rect(-1, -95, 2, 3, P.dark, { rx: 0.8, sw: 0.8 })
      + rep(15, i => { const t = (i - 7) / 7; return capsule([[t * 1.4, -15], [t * 9.8, -1.6 + Math.abs(t) * 1.2], [t * 10.6 + 0.3, 0]], 0.3, col(o, P.green)); })
      + capsule([[-6.6, -7.6], [6.6, -7.6]], 0.45, P.steel) + poly([[-1.6, -18], [1.6, -18], [2.4, -14.4], [-2.4, -14.4]], col(o, P.green)),
  },
  'leaf-blower': {
    w: 28, h: 14, grip: [-5, -12], label: 'Leaf blower',
    draw: o => {
      const c = col(o, P.orange);
      return poly([[2, -5.4], [13, -3.6], [13, -1.8], [2, -2.6]], P.dark) + ellipse(13, -2.7, 0.4, 1, P.dark, { sw: 0.8 })
        + path('M-10 0L2 0Q4 0 4 -2.6L4 -6.4Q4 -8.4 2 -8.4L-8 -8.4Q-11 -8.4 -11 -5.4L-11 -1Q-11 0 -10 0Z', c)
        + circle(-6, -4.4, 2.6, P.dark, { sw: 0.8 }) + rep(6, i => ln(-6, -4.4, -6 + 2.2 * Math.cos(i), -4.4 + 2.2 * Math.sin(i), 0.4, P.gray))
        + capsule([[-9, -8.4], [-7, -13], [0, -13], [1, -8.4]], 1, P.dark) + rect(-1.6, -11.2, 1.4, 2.4, P.red, { sw: 0.6 })
        + rect(1, -7, 2.4, 2, P.white, { sw: 0.5 }) + ln(-10, -1.4, 2, -1.4, 0.5, undefined, 0.4) + capsule([[3, -10], [5, -11.6]], 0.4, P.dark);
    },
  },
  'pressure-washer': {
    w: 22, h: 40, grip: [-6, -38], ground: true, label: 'Pressure washer',
    draw: o => {
      const c = col(o, P.yellow);
      return capsule([[-6, -38], [-6, -6]], 1, P.dark) + capsule([[-8, -38], [-4, -38]], 1.6, P.dark)
        + capsule([[-5.6, -30], [-9, -28], [-9.6, -14]], 0.3, P.dark) + capsule([[-9.6, -24], [-9.6, -10]], 0.5, P.dark) + rect(-10.6, -26, 2, 3, P.dark, { sw: 0.7 })
        + rect(-6, -26, 14, 20, c, { rx: 3 }) + circle(1, -16, 5, P.dark, { sw: 1 }) + circle(1, -16, 3.4, mix(P.dark, P.gray, 0.4), { sw: 0.5 })
        + rep(3, i => circle(1, -16, 1.2 + i * 1.1, 'none', { sw: 0.3, op: 0.5 })) + capsule([[1, -16], [3.2, -18]], 0.5, P.yellow)
        + rect(-4, -24, 3, 2, P.dark, { sw: 0.5 }) + rect(6, -4, 4, 2, P.dark, { rx: 0.4, sw: 0.7 })
        + wheel(-6, -4.4, 4.4) + capsule([[-6, -4.4], [8, -2]], 0.6, P.dark);
    },
  },
  'mop-bucket': {
    w: 28, h: 36, grip: [-8, -34], ground: true, label: 'Mop bucket with wringer',
    draw: o => {
      const c = col(o, P.yellow);
      return capsule([[4, -24], [-6, -35], [-9.6, -35]], 1.2, P.dark)
        + rect(-6, -26, 14, 6, P.dark, { rx: 0.8 }) + rep(5, i => ln(-4 + i * 2.4, -25, -4 + i * 2.4, -21, 0.5, P.gray))
        + rect(-4, -21, 10, 3, P.steel, { sw: 0.8 }) + rect(-2.4, -35.6, 2.4, 1.6, P.dark, { rx: 0.4, sw: 0.7 })
        + path('M-12 -18L12 -18L10.6 -4L-10.6 -4Z', c) + rect(-13, -19.4, 26, 2.4, c, { rx: 1 }) + ln(-11, -9, 11, -9, 0.6, undefined, 0.4)
        + rect(-8, -16, 6, 5, P.white, { sw: 0.6 }) + poly([[-5, -15.4], [-3.4, -12.2], [-6.6, -12.2]], P.yellow, { sw: 0.5 }) + text(-5, -12.6, '!', { size: 1.6, weight: 'bold' })
        + rect(-12, -4.6, 24, 1.8, dk(c, 0.15), { rx: 0.6, sw: 1 }) + caster(-10, 0, 1.4) + caster(10, 0, 1.4) + caster(-4, 0, 1.4) + caster(4, 0, 1.4)
        + path('M1 -17.6Q3 -18.6 6 -17.6', 'none', { sw: 0.7, stroke: P.sky });
    },
  },
  squeegee: {
    w: 14, h: 14, grip: [0, -4], label: 'Window squeegee',
    draw: o => rect(-0.9, -9, 1.8, 9, col(o, P.green), { rx: 0.8 }) + rep(4, i => ln(-0.8, -7.4 + i * 1.6, 0.8, -7.4 + i * 1.6, 0.4, P.white, 0.5))
      + rect(-1.4, -10.6, 2.8, 1.8, P.steel, { sw: 0.8 }) + rect(-7, -12.6, 14, 2, P.steel, { rx: 0.3 }) + rect(-6.8, -14, 13.6, 1.4, P.dark, { rx: 0.4, sw: 0.8 })
      + screw(-5.6, -11.6, 0.35) + screw(5.6, -11.6, 0.35),
  },
  handsaw: {
    w: 30, h: 8, grip: [-11.6, -4], label: 'Handsaw',
    draw: o => {
      return path(`M-6 -6.8L15 -2.6L15 -0.5${''}L14.8 0${rep(36, i => `L${14.4 - i * 0.57} ${i % 2 ? -0.5 : 0}`)}L-6 0Z`, P.steel)
        + shine(-4, -4.6, 12, -1.8, 0.5) + circle(13.6, -1.6, 0.3, P.white, { sw: 0.4 })
        + path('M-15 -1Q-15 -7.8 -10 -8Q-6 -8 -5 -6.6L-5 0L-12 0Q-15 0 -15 -1Z', col(o, P.red)) + path('M-12.6 -2.2Q-12.6 -5.8 -9.8 -6Q-7.4 -6 -7.2 -4.4L-7.2 -2.2Z', P.cream, { sw: 0.8 })
        + screw(-5.8, -5, 0.4) + screw(-5.8, -1.4, 0.4);
    },
  },
  'extension-cord': {
    w: 14, h: 14, grip: [0, -12.4], label: 'Extension cord',
    draw: o => {
      const c = col(o, P.orange);
      return rep(4, i => capsule(arc(0 + (i - 1.5) * 0.6, -6.4, 5.4 - i * 0.2, 6, 0, 360, 20), 0.6, c))
        + capsule([[-2, -12], [2, -12]], 1.4, P.dark) + capsule([[3, -1.4], [6, 0], [6.6, -2]], 0.6, c)
        + rect(5.6, -4.6, 2.4, 2.6, c, { rx: 0.4 }) + ln(6.4, -4.6, 6.4, -6, 0.5) + ln(7.2, -4.6, 7.2, -6, 0.5)
        + capsule([[-3.4, -1], [-6.4, -0.4]], 0.6, c) + rect(-9, -2, 3, 3, c, { rx: 0.4 }) + ln(-8.2, -1, -8.2, 0, 0.4) + ln(-6.8, -1, -6.8, 0, 0.4);
    },
  },
  sawhorse: {
    w: 40, h: 34, grip: [0, -32], ground: true, label: 'Sawhorse',
    draw: o => {
      const c = col(o, mix(P.wood, P.sand, 0.4));
      return capsule([[-12, -30], [-16, 0]], 1.4, dk(c, 0.15)) + capsule([[12, -30], [16, 0]], 1.4, dk(c, 0.15))
        + capsule([[-14, -30], [-19, 0]], 1.6, c) + capsule([[14, -30], [19, 0]], 1.6, c) + capsule([[-17, -12], [17, -12]], 1, c)
        + poly([[-20, -34], [20, -34], [20, -30], [-20, -30]], c) + ln(-19, -32, 19, -32, 0.4, undefined, 0.3)
        + rect(-14.6, -30, 3, 3, P.dark, { sw: 0.7 }) + rect(11.6, -30, 3, 3, P.dark, { sw: 0.7 })
        + path('M-8 -34L-7.6 -35L-7 -34M4 -34L4.6 -35.4L5.4 -34', 'none', { sw: 0.5 });
    },
  },
  'staple-gun': {
    w: 11, h: 7.6, grip: [0, -4], label: 'Staple gun',
    draw: o => {
      const c = col(o, P.dark);
      return path('M-5 0L4.6 0Q5.4 0 5.4 -0.8L5.4 -3.4L-5.4 -3.4L-5.4 -0.6Q-5.4 0 -5 0Z', P.steel)
        + rect(3, -5.8, 2.4, 2.4, P.steel, { sw: 0.9 }) + path('M-5.4 -3.6Q-5 -7.4 0 -7.4L5.2 -6.6L5.2 -5.6L-3 -4.4Z', col(o, P.red))
        + shine(-3.4, -5.6, 3.4, -6.6, 0.5) + ln(-4.6, -1.4, 3.8, -1.4, 0.4, undefined, 0.5) + rect(4.4, -0.6, 1, 0.6, c, { sw: 0.4 }) + circle(4.2, -4.6, 0.4, P.dark, { sw: 0 });
    },
  },
  'hard-hat-hook': {
    w: 14, h: 15, grip: [0, -14], label: 'Hard hat on a hook',
    draw: o => rect(-1.6, -15, 3.2, 4, P.woodDark, { rx: 0.4 }) + screw(0, -14, 0.35) + capsule([[0, -12.6], [0, -10], [1.6, -9]], 0.6, P.steel)
      + path('M-6.4 -2Q-6.6 -10 0 -10.2Q6.6 -10 6.4 -2Z', col(o, P.yellow)) + path('M-1 -10.1L-1.4 -2.2M1 -10.1L1.4 -2.2', 'none', { sw: 0.6 })
      + rect(-7.6, -2.4, 15.2, 1.6, col(o, P.yellow), { rx: 0.7 }) + path('M-4.6 -7Q-3.6 -8.8 -1.8 -9.2', 'none', { sw: 0.8, stroke: P.white, op: 0.6 })
      + rect(2.6, -6.4, 2.4, 1.6, P.white, { sw: 0.4 }) + capsule([[-5, -0.8], [-4, 0.8], [4, 0.8], [5, -0.8]], 0.3, P.dark),
  },
  'traffic-vest': {
    w: 20, h: 25, grip: [-4, -24], label: 'Hi-vis safety vest',
    draw: o => {
      const c = col(o, P.orange);
      return path('M-7 -24L-3.6 -24Q-2.6 -18 0 -14Q2.6 -18 3.6 -24L7 -24L7.6 -19Q10 -18 10 -15L10 -1Q10 0 9 0L-9 0Q-10 0 -10 -1L-10 -15Q-10 -18 -7.6 -19Z', c)
        + grid(-9, -16, 9, 7, 2.2, 2.2, (x, y) => circle(x, y, 0.2, dk(c, 0.3), { sw: 0 }))
        + rect(-10, -9, 20, 2.2, P.steel, { sw: 0.8 }) + rect(-10, -4.8, 20, 2.2, P.steel, { sw: 0.8 }) + shine(-9.4, -8, 9.4, -8, 0.6)
        + path('M-6.6 -24L-5.6 -9M6.6 -24L5.6 -9', 'none', { sw: 2.2, stroke: P.steel }) + path('M-6.6 -24L-5.6 -9M6.6 -24L5.6 -9', 'none', { sw: 0.5, stroke: INK, op: 0.5 })
        + ln(0, -14, 0, 0, 0.6, undefined, 0.6) + rect(0.4, -13, 1, 1.4, P.gray, { sw: 0.4 });
    },
  },

  // ======================================================================
  // ---- logistics and retail --------------------------------------------
  'pallet-jack': {
    w: 66, h: 56, grip: [-24, -54], ground: true, label: 'Pallet jack',
    draw: o => {
      const c = col(o, P.red);
      return rect(-14, -4.4, 46, 3, c, { rx: 0.4 }) + ln(-12, -3.8, 30, -3.8, 0.4, P.white, 0.4) + poly([[32, -4.4], [34, -2.6], [32, -1.4]], c, { sw: 0.9 })
        + circle(29, -1.3, 1.3, P.dark, { sw: 0.8 }) + capsule([[-14, -8], [-14, -4]], 1.6, P.dark)
        + rect(-20, -16, 10, 12, c, { rx: 1.4 }) + rect(-17.6, -22, 5, 6.4, P.steel, { rx: 0.4 }) + ln(-16, -21, -16, -16.4, 0.5, P.white, 0.6)
        + wheel(-15, -4, 4) + capsule([[-15, -22], [-24, -53]], 1.2, P.dark) + capsule([[-26.4, -53], [-22, -55.2]], 1.4, P.dark)
        + capsule(arc(-24.4, -52.6, 2.8, 2.6, 180, 360, 8), 0.8, P.dark) + rect(-23.8, -50, 2, 1.2, c, { sw: 0.6 })
        + rect(-19, -13, 7, 4, P.white, { sw: 0.5 }) + text(-15.5, -10.4, '2500 KG', { size: 1.2, weight: 'bold' });
    },
  },
  dolly: {
    w: 32, h: 9, grip: [-12, -6], ground: true, label: 'Furniture dolly',
    draw: o => {
      const c = col(o, P.wood);
      return caster(-12, 0, 1.6) + caster(12, 0, 1.6) + caster(-9, 0.6, 1.3) + caster(9, 0.6, 1.3)
        + rect(-13, -4, 3, 1.4, P.steel, { sw: 0.6 }) + rect(10, -4, 3, 1.4, P.steel, { sw: 0.6 })
        + poly([[-15, -4.4], [-12, -8.6], [15, -8.6], [15, -4.4]], lt(c, 0.15)) + rect(-15, -5.6, 30, 1.8, c, { rx: 0.3 })
        + poly([[-14, -5.6], [-11.6, -8.6], [-6.4, -8.6], [-8.8, -5.6]], P.blue, { sw: 0.7 }) + poly([[8.8, -5.6], [11.2, -8.6], [15, -8.6], [14, -5.6]], P.blue, { sw: 0.7 })
        + rect(-8.8, -5.6, 17.6, 1.8, c, { sw: 0.6 }) + ln(-14, -4.7, 14, -4.7, 0.4, undefined, 0.3);
    },
  },
  'dairy-crate': {
    w: 20, h: 17, grip: [0, -14.6], label: 'Dairy crate',
    draw: o => {
      const c = col(o, P.blue);
      return poly([[-10, -16], [-8, -17], [10, -17], [10, -16]], dk(c, 0.3), { sw: 0.8 }) + rect(-10, -16, 20, 16, c, { rx: 0.8 })
        + rect(-4, -15, 8, 2, dk(c, 0.45), { rx: 1, sw: 0.8 })
        + grid(-8.6, -12, 6, 4, 2.9, 2.9, (x, y) => rect(x, y, 2.1, 2.1, dk(c, 0.45), { rx: 0.3, sw: 0.5 }))
        + rect(-10, -16, 20, 1.2, lt(c, 0.2), { sw: 0.6 }) + rect(-10, -0.9, 20, 0.9, dk(c, 0.2), { sw: 0.6 })
        + text(0, -1.6, 'PROPERTY OF DAIRY', { size: 0.9, fill: P.white });
    },
  },
  'moving-tote': {
    w: 22, h: 14, grip: [0, -12], label: 'Stacking tote with lid',
    draw: o => {
      const c = col(o, P.gray);
      return poly([[-10, -11.4], [10, -11.4], [9, 0], [-9, 0]], c) + rep(4, i => ln(-8.6 + i * 0.2, -9 + i * 2.2, 8.6 - i * 0.2, -9 + i * 2.2, 0.5, undefined, 0.35))
        + rect(-3.4, -10.2, 6.8, 1.6, dk(c, 0.4), { rx: 0.8, sw: 0.7 })
        + poly([[-11, -11.4], [0, -11.4], [0, -13.6], [-10, -13.4]], lt(c, 0.15)) + poly([[0, -11.4], [11, -11.4], [10, -13.4], [0, -13.6]], lt(c, 0.25))
        + rect(-4, -6, 8, 3.4, P.white, { sw: 0.6 }) + text(0, -3.8, 'KITCHEN', { size: 1.3, weight: 'bold' }) + rect(-0.6, -13, 1.2, 1.8, P.yellow, { sw: 0.5 });
    },
  },
  'label-roll': {
    w: 9, h: 7, grip: [0, -3.4], label: 'Roll of shipping labels',
    draw: o => path('M2.4 -5.6L8 -3.8L7.4 -1.8L2.2 -3.2Z', P.white, { sw: 0.8 }) + barcode(4.4, -4, 2.2, 1, 8)
      + circle(0, -3.4, 3.4, P.white) + circle(0, -3.4, 2.6, 'none', { sw: 0.4, op: 0.4 }) + circle(0, -3.4, 1.8, 'none', { sw: 0.4, op: 0.4 })
      + circle(0, -3.4, 1.2, col(o, K), { sw: 0.8 }) + circle(0, -3.4, 0.6, P.cream, { sw: 0.5 }),
  },
  'barcode-scanner': {
    w: 8, h: 11, grip: [-0.6, -4], label: 'Barcode scanner',
    draw: o => {
      const c = col(o, P.dark);
      return poly([[3.6, -9.6], [8, -11], [8, -6], [3.6, -8]], P.red, { sw: 0, op: 0.35 })
        + path('M-1.8 -0.4L-0.8 -6.4L1.6 -6.4L0.6 -0.4Q0.4 0 0 0L-1.4 0Q-1.8 0 -1.8 -0.4Z', c)
        + path('M-3 -7.6Q-3.2 -10.8 0 -10.8L3.6 -10.4L3.8 -7.2L1.6 -6.2L-2 -6.2Q-3 -6.4 -3 -7.6Z', c)
        + rect(3.2, -10.4, 0.8, 3.2, P.red, { sw: 0.6 }) + capsule([[0.2, -5.6], [1, -4.6]], 0.6, P.yellow) + circle(-1.4, -9.6, 0.3, P.green, { sw: 0 })
        + capsule([[-1, 0], [-1.6, 1.6], [-3.4, 1.2]], 0.35, P.dark);
    },
  },
  'price-gun': {
    w: 10, h: 11, grip: [0.6, -3.6], label: 'Price tag gun',
    draw: o => {
      const c = col(o, P.orange);
      return circle(-1.4, -9, 2.2, P.white) + circle(-1.4, -9, 0.9, c, { sw: 0.6 }) + capsule([[-1.4, -6.8], [3.6, -6.2]], 0.3, P.white)
        + path('M-3.6 -6.4L4.4 -6.4L5 -4.4L4 -3.6L-3.6 -3.6Q-4.4 -3.6 -4.4 -4.4L-4.4 -5.6Q-4.4 -6.4 -3.6 -6.4Z', c)
        + path('M0.4 -3.6L-0.2 -0.4Q-0.2 0 0.4 0L1.8 0Q2.4 0 2.4 -0.4L2.4 -3.6Z', P.dark) + capsule([[-1.6, -3.4], [-1.4, -1.4]], 0.6, P.dark)
        + rect(4.4, -5.6, 1.8, 1.2, P.white, { sw: 0.5 }) + text(5.3, -4.7, '.99', { size: 0.6, fill: P.red }) + rect(-3.6, -5.8, 3.2, 1.2, P.dark, { sw: 0.5, rx: 0.2 })
        + text(-2, -4.9, '1.99', { size: 0.8, fill: P.glow });
    },
  },
  'cash-register': {
    w: 26, h: 22, grip: [0, -10], label: 'Cash register',
    draw: o => {
      const c = col(o, mix(P.gray, P.white, 0.3));
      return capsule([[5, -12], [5, -18]], 0.8, P.dark) + rect(1.4, -22, 7.2, 4, P.dark, { rx: 0.4 }) + rect(2, -21.4, 6, 2.8, INK, { sw: 0 }) + text(5, -19.3, '12.75', { size: 2, fill: P.green })
        + rect(-13, -6, 26, 6, c, { rx: 0.6 }) + rect(-11, -4.6, 22, 3, lt(c, 0.2), { sw: 0.7, rx: 0.2 }) + rect(-2, -3.6, 4, 1, P.dark, { rx: 0.4, sw: 0.5 })
        + poly([[-12, -6], [8, -6], [6, -13], [-10, -13]], c) + grid(-8.4, -11.8, 6, 4, 2, 1.4, (x, y, i) => rect(x + (12 - y) * 0, y, 1.5, 1, i % 6 === 5 ? P.orange : P.white, { sw: 0.4, rx: 0.2 }))
        + rect(8, -12, 4.6, 6, c, { rx: 0.4 }) + rect(8.8, -12.8, 3, 1.4, P.white, { sw: 0.6 }) + ln(9.4, -12.2, 11.2, -12.2, 0.3);
    },
  },
  'card-reader': {
    w: 5.6, h: 11, grip: [0, -3], label: 'Card reader',
    draw: o => rect(-2.6, -9, 5.2, 9, col(o, P.dark), { rx: 0.8 }) + rect(-2, -8.4, 4, 2.8, P.sky, { sw: 0.6, rx: 0.2 }) + text(0, -6.6, 'TAP', { size: 1, weight: 'bold' })
      + grid(-1.6, -5, 3, 4, 1.2, 0.95, (x, y, i) => rect(x - 0.4, y, 0.8, 0.65, i === 9 ? P.red : i === 11 ? P.green : P.white, { sw: 0.3, rx: 0.15 }))
      + rect(-1.8, -11, 3.6, 2.4, P.blue, { sw: 0.7, rx: 0.2 }) + rect(-1.4, -10.4, 0.8, 0.6, P.mustard, { sw: 0.3 }) + rect(-2.2, -9.2, 4.4, 0.6, INK, { sw: 0 }),
  },
  'cash-drawer': {
    w: 24, h: 8, grip: [0, -4], label: 'Open cash drawer',
    draw: o => {
      const c = col(o, P.dark);
      return poly([[-12, -4], [-9, -8], [9, -8], [12, -4]], dk(c, 0.2)) + rep(5, i => {
        const x0 = -11 + i * 4.4, x1 = -8.4 + i * 3.5;
        return poly([[x0 + 0.3, -4.2], [x1 + 0.3, -7.6], [x1 + 3.2, -7.6], [x0 + 4.1, -4.2]], [P.sage, P.sage, P.sage, mix(P.sage, P.white, 0.3), P.sage][i], { sw: 0.5 })
          + ln(x0 + 1.2, -4.6, x1 + 1, -7.2, 0.3, undefined, 0.5);
      }) + rep(4, i => ellipse(-8.6 + i * 5.6, -2.4, 1.6, 0.7, P.steel, { sw: 0.5 }))
        + rect(-12, -4, 24, 4, c, { rx: 0.4, op: 0 }) + rect(-12, -1, 24, 1, c, { sw: 0.8 }) + poly([[-12, -4], [12, -4], [12, -1], [-12, -1]], 'none');
    },
  },
  'receipt-printer': {
    w: 9, h: 12, grip: [0, -3], label: 'Receipt printer',
    draw: o => path('M-2.6 -6.2Q-3 -9 -1.6 -10.6Q0 -12 2.4 -11.4L2.8 -6.2Z', P.white) + hlines(-1.6, 1.6, -10.2, 3, 0.8, 0.4)
      + rect(-4.5, -6.6, 9, 6.6, col(o, P.dark), { rx: 1 }) + rect(-3.6, -7, 7.2, 1.2, P.gray, { rx: 0.4, sw: 0.7 }) + circle(3, -2, 0.35, P.green, { sw: 0 })
      + rect(-3, -2.6, 3.6, 0.9, P.gray, { sw: 0.4, rx: 0.3 }),
  },
  'ticket-spike': {
    w: 4.6, h: 10, grip: [0, -0.8], label: 'Order ticket spike',
    draw: o => ellipse(0, -0.8, 2.3, 0.8, col(o, P.dark)) + rect(-2.3, -0.8, 4.6, 0.8, col(o, P.dark), { sw: 0 }) + ellipse(0, 0, 2.3, 0.7, 'none')
      + rot(-8, 0, -3, rect(-1.8, -4.4, 3.6, 2.6, P.white, { sw: 0.6 })) + rot(12, 0, -4.6, rect(-1.6, -6, 3.2, 2.4, P.yellow, { sw: 0.6 }) + ln(-1, -5.2, 1, -5.2, 0.3))
      + rot(-4, 0, -6.6, rect(-1.7, -8, 3.4, 2.4, P.white, { sw: 0.6 }) + ln(-1.1, -7.2, 1.1, -7.2, 0.3) + ln(-1.1, -6.6, 0.4, -6.6, 0.3)) + ln(0, -1, 0, -10, 0.9, P.steel),
  },
  'tip-jar': {
    w: 7.4, h: 10, grip: [0, -4], label: 'Tip jar',
    draw: o => rot(-14, -1, -5, rect(-2.4, -9, 3.4, 2, P.sage, { sw: 0.6 })) + rot(10, 1, -5, rect(-0.6, -8.4, 3.4, 2, P.sage, { sw: 0.6 }))
      + rect(-3.2, -8, 6.4, 8, mix(P.sky, P.white, 0.6), { rx: 1, op: 0.75 }) + rect(-2.6, -3, 5.2, 2.4, P.sage, { sw: 0.5 }) + ellipse(-1, -1, 0.8, 0.3, P.steel, { sw: 0.4 })
      + rect(-3.2, -8, 6.4, 8, 'none', { rx: 1 }) + rect(-3.4, -8.8, 6.8, 1.2, mix(P.sky, P.white, 0.6), { rx: 0.4, sw: 0.9 })
      + rect(-2.4, -6.2, 4.8, 2.4, col(o, P.white), { sw: 0.5 }) + text(0, -4.4, 'TIPS :)', { size: 1.4, weight: 'bold' }) + shine(2.4, -7, 2.4, -1.2, 0.5),
  },
  'money-bag': {
    w: 12, h: 9, grip: [0, -8], label: 'Bank deposit bag',
    draw: o => {
      const c = col(o, P.navy);
      return rect(-6, -8, 12, 8, c, { rx: 0.8 }) + rect(-6, -8, 12, 1.6, dk(c, 0.2), { sw: 0.7, rx: 0.4 }) + ln(-5.4, -7.2, 5.4, -7.2, 0.6, P.steel, 1, '0.3 0.25')
        + rect(3.6, -7.8, 1.4, 2.4, P.steel, { sw: 0.6, rx: 0.3 }) + rect(3.4, -5.8, 1.8, 1.6, P.mustard, { sw: 0.6, rx: 0.3 })
        + rect(-4.6, -5.4, 6, 3.6, P.white, { sw: 0.6 }) + text(-1.6, -3.9, 'DEPOSIT', { size: 1.1, weight: 'bold' }) + ln(-4, -2.6, 0.6, -2.6, 0.35);
    },
  },
  'deli-scale': {
    w: 17, h: 14, grip: [0, -4], label: 'Counter scale',
    draw: o => {
      const c = col(o, P.white);
      return rect(3.4, -13.4, 4.4, 9, c, { rx: 0.6 }) + rect(3.8, -12.8, 3.6, 3, INK, { sw: 0.5 }) + text(5.6, -11.2, '0.48', { size: 1.3, fill: P.red })
        + text(5.6, -10.1, 'LB', { size: 0.6, fill: P.red }) + grid(4, -9, 3, 2, 1.2, 1, (x, y) => rect(x, y, 0.9, 0.7, P.gray, { sw: 0.3 }))
        + rect(-8.5, -3.6, 17, 3.6, c, { rx: 0.8 }) + rect(-6, -2.6, 2, 0.8, P.dark, { sw: 0.3 }) + poly([[-8, -3.6], [-6.4, -5.4], [7.6, -5.4], [8, -3.6]], P.steel)
        + rect(-5.4, -6.6, 7, 1.4, P.white, { sw: 0.5, rx: 0.3 }) + path('M-4.6 -6.4Q-1.6 -8.4 1.2 -6.4', mix(P.pink, P.red, 0.3), { sw: 0.6 });
    },
  },
  pallet: {
    w: 70, h: 9, grip: [-30, -8], ground: true, label: 'Wooden pallet',
    draw: o => {
      const c = col(o, mix(P.wood, P.sand, 0.45));
      return rect(-35, -1.6, 70, 1.6, dk(c, 0.15)) + rep(3, i => rect(-35 + i * 31.5, -6.4, 7, 4.8, dk(c, 0.1)) + ln(-33 + i * 31.5, -5, -30 + i * 31.5, -3, 0.4, undefined, 0.4))
        + rect(-35, -9, 70, 2.6, c) + rep(7, i => ln(-35 + (i + 1) * 8.75, -9, -35 + (i + 1) * 8.75, -6.4, 0.5, undefined, 0.6))
        + rep(14, i => circle(-34 + i * 5, -7.7, 0.25, INK, { sw: 0 }));
    },
  },
  'platform-cart': {
    w: 40, h: 38, grip: [-18, -37], ground: true, label: 'Platform cart',
    draw: o => {
      const c = col(o, P.blue);
      return capsule([[-18, -8], [-18, -37], [-15, -37], [-15, -8]], 1, P.dark) + capsule([[-18, -24], [-15, -24]], 0.6, P.dark)
        + caster(-16, 0, 2) + caster(16, 0, 2) + caster(-11, 0.8, 1.6) + caster(11, 0.8, 1.6)
        + poly([[-19, -6], [-16, -9], [20, -9], [19, -6]], lt(c, 0.2)) + rect(-19, -6, 38, 2.4, c, { rx: 0.4 })
        + block(-10, -19, 12, 10, 3, 2, K) + block(4, -15, 10, 6, 2.6, 1.6, mix(K, P.white, 0.2)) + rect(-8, -16, 4, 2.4, P.white, { sw: 0.5 });
    },
  },

  // ======================================================================
  // ---- food-service equipment ------------------------------------------
  'sheet-pan': {
    w: 26, h: 5, grip: [-11, -1.5], label: 'Sheet pan',
    draw: o => {
      const c = col(o, P.steel);
      return poly([[-13, -1.4], [-10, -5], [13, -5], [10, -1.4]], dk(c, 0.1)) + poly([[-12, -1.8], [-9.6, -4.6], [12, -4.6], [9.6, -1.8]], P.cream, { sw: 0.6 })
        + rep(8, i => ellipse(-7.6 + (i % 4) * 4.6 + Math.floor(i / 4) * 1.4, -2.7 - Math.floor(i / 4) * 1.2, 1.5, 0.55, mix(P.wood, P.sand, 0.3), { sw: 0.6 }))
        + rep(8, i => circle(-8 + (i % 4) * 4.6 + Math.floor(i / 4) * 1.4, -2.8 - Math.floor(i / 4) * 1.2, 0.18, P.woodDark, { sw: 0 }))
        + poly([[-13, -1.4], [10, -1.4], [10, 0], [-13, 0]], c, { sw: 1 }) + poly([[10, -1.4], [13, -5], [13, -3.6], [10, 0]], dk(c, 0.2), { sw: 1 })
        + shine(-11, -0.7, 8, -0.7, 0.5);
    },
  },
  'hotel-pan': {
    w: 20, h: 6, grip: [-9, -5], label: 'Hotel pan',
    draw: o => {
      const c = col(o, P.steel);
      return poly([[-10, -4.6], [-8, -6], [10, -6], [10, -4.6]], dk(c, 0.15)) + ellipse(0, -5.2, 7.6, 0.6, P.mustard, { sw: 0.5 })
        + rep(10, i => circle(-6 + i * 1.3, -5.3 + (i % 2) * 0.2, 0.2, P.cream, { sw: 0 })) + circle(-2, -5.4, 0.35, P.green, { sw: 0.3 }) + circle(3, -5.3, 0.35, P.red, { sw: 0.3 })
        + rect(-10, -4.8, 20, 1, c, { rx: 0.3 }) + poly([[-9, -3.8], [9, -3.8], [8.4, 0], [-8.4, 0]], c) + hlines(-8.6, 8.6, -2.6, 2, 1.2, 0.35, undefined, 0.4)
        + shine(-7.8, -3.2, -7.4, -0.6, 0.6);
    },
  },
  'stock-pot': {
    w: 24, h: 21, grip: [-10.4, -15], label: 'Stock pot',
    draw: o => {
      const c = col(o, P.steel);
      return capsule([[-10.6, -16], [-11.6, -15], [-11.6, -13.8], [-10.6, -13.4]], 0.9, c) + capsule([[10.6, -16], [11.6, -15], [11.6, -13.8], [10.6, -13.4]], 0.9, c)
        + rect(-10, -17, 20, 17, c, { rx: 0.8 }) + shine(-7.6, -14.6, -7.6, -3, 1.2) + ln(-10, -1.4, 10, -1.4, 0.5, undefined, 0.4)
        + path('M-10.4 -17.4Q0 -20.6 10.4 -17.4Z', lt(c, 0.25)) + rect(-10.6, -17.8, 21.2, 1, c, { rx: 0.4 }) + capsule([[-1.6, -20.2], [1.6, -20.2]], 0.8, P.dark)
        + path('M-4 -21Q-5 -22.6 -4 -24M4 -21Q3 -22.4 4 -23.6', 'none', { sw: 0.7, op: 0.45 });
    },
  },
  'deli-slicer': {
    w: 30, h: 22, grip: [-8, -18], label: 'Deli slicer',
    draw: o => {
      const c = col(o, mix(P.steel, P.white, 0.2));
      return rect(-14, -3, 28, 3, c, { rx: 0.6 }) + rect(-12, -1, 3, 1, P.dark, { sw: 0.5 }) + rect(9, -1, 3, 1, P.dark, { sw: 0.5 })
        + path('M-14 -3L-14 -8L-6 -8L-2 -3Z', c) + circle(2, -11, 8.6, P.steel) + circle(2, -11, 7.6, mix(P.steel, P.white, 0.5), { sw: 0.5 }) + circle(2, -11, 2, P.dark, { sw: 0.7 })
        + path('M-6 -15Q2 -21 10.4 -14L10.6 -11Q2 -18 -6 -12Z', c) + ln(-4, -12.6, 8, -14, 0.4, undefined, 0.5)
        + poly([[-13, -8], [-6, -8], [-2, -14], [-9, -14]], lt(c, 0.1)) + rect(-12, -14.6, 6, 3, mix(P.pink, P.red, 0.25), { rx: 1.2, sw: 0.8 })
        + capsule([[-9, -14.6], [-9, -19], [-6, -19]], 0.8, P.dark) + rect(12, -8, 2, 2.4, P.dark, { sw: 0.6, rx: 0.3 }) + circle(11, -4.6, 0.6, P.red, { sw: 0.4 })
        + rep(3, i => ellipse(12.6 + i * 0.4, -3.4 - i * 0.6, 2, 0.4, mix(P.pink, P.red, 0.2), { sw: 0.4 }));
    },
  },
  'coffee-urn': {
    w: 14, h: 28, grip: [-6.4, -18], label: 'Coffee urn',
    draw: o => {
      const c = col(o, P.steel);
      return rect(-5.6, -2.6, 1.4, 2.6, P.dark, { sw: 0.6 }) + rect(4.2, -2.6, 1.4, 2.6, P.dark, { sw: 0.6 }) + ellipse(0, -2.6, 6.2, 1, P.dark)
        + rect(-6, -24, 12, 21.4, c, { rx: 0.6 }) + shine(-4.4, -22, -4.4, -5, 1) + rect(-2.4, -21, 1.2, 14, mix(P.sky, P.white, 0.4), { sw: 0.6, rx: 0.5 })
        + rect(-2.4, -14, 1.2, 7, P.woodDark, { sw: 0, rx: 0.5 }) + rect(-2.4, -21, 1.2, 14, 'none', { sw: 0.6, rx: 0.5 })
        + path('M-6.4 -24Q0 -27.6 6.4 -24Z', lt(c, 0.2)) + circle(0, -26.4, 1, P.dark, { sw: 0.8 })
        + rect(1.6, -7, 3, 1.6, P.dark, { rx: 0.3, sw: 0.7 }) + capsule([[3.4, -7.4], [3.4, -9.4]], 0.7, P.dark) + rect(2.6, -5.6, 1.2, 1.4, P.dark, { sw: 0.5 })
        + capsule([[-6, -19], [-7.4, -18.4], [-7.4, -12.6], [-6, -12]], 0.8, P.dark) + rect(1, -18, 4, 2.4, P.white, { sw: 0.5 }) + text(3, -16.3, 'DECAF', { size: 0.9, fill: P.orange, weight: 'bold' });
    },
  },
  portafilter: {
    w: 15, h: 5, grip: [-5, -2.6], label: 'Espresso portafilter',
    draw: o => capsule([[-1, -3], [-7, -2.4]], 1.2, col(o, P.dark)) + capsule([[-1, -3], [-2.2, -2.9]], 1.3, P.steel)
      + path('M0 -4.4L7 -4.4L6.4 -1.8Q3.6 -1.2 0.6 -1.8Z', P.steel) + ellipse(3.5, -4.4, 3.5, 0.7, P.woodDark, { sw: 0.8 }) + ellipse(3.6, -4.5, 2.4, 0.35, dk(P.woodDark, 0.2), { sw: 0 })
      + rect(-0.4, -5, 0.8, 1.2, P.steel, { sw: 0.5 }) + rect(6.6, -5, 0.8, 1.2, P.steel, { sw: 0.5 }) + poly([[2.6, -1.6], [4.4, -1.6], [4, 0], [3, 0]], P.steel, { sw: 0.6 }) + shine(1.2, -3.4, 5.4, -3.4, 0.5),
  },
  tamper: {
    w: 4.4, h: 7, grip: [0, -5], label: 'Espresso tamper',
    draw: o => rect(-2.2, -1.4, 4.4, 1.4, P.steel, { rx: 0.2 }) + capsule([[0, -1.4], [0, -2.6]], 0.6, P.steel)
      + path('M-0.6 -2.6Q-1.6 -4.4 -1.2 -5.6Q-0.8 -7 0 -7Q0.8 -7 1.2 -5.6Q1.6 -4.4 0.6 -2.6Z', col(o, P.woodDark)) + shine(-0.6, -5.6, -0.6, -4, 0.4),
  },
  'order-pad': {
    w: 6.6, h: 9.6, grip: [0, -3], label: 'Guest check pad',
    draw: o => rect(-3.3, -9.6, 6.6, 9.6, mix(P.sage, P.white, 0.6), { rx: 0.2 }) + rect(-3.3, -9.6, 6.6, 1, P.dark, { sw: 0.6 })
      + text(0, -7.8, 'GUEST CHECK', { size: 0.7, fill: P.green, weight: 'bold' }) + hlines(-3, 3, -7.2, 10, 0.68, 0.3, P.green)
      + ln(1.6, -7.2, 1.6, -0.4, 0.3, P.green) + path('M-2.6 -6.4Q-1.6 -6.9 -0.6 -6.4M-2.6 -5.7Q-1.2 -6.2 0.2 -5.7M-2.6 -5Q-1.8 -5.4 -1 -5', 'none', { sw: 0.35, stroke: P.blue })
      + text(2.4, -6.3, '9.5', { size: 0.55, fill: P.blue }) + text(2.4, -5.6, '4', { size: 0.55, fill: P.blue }) + text(0, -0.5, 'No. 2417', { size: 0.55, fill: P.red }),
  },
  'chef-knife': {
    w: 20, h: 4, grip: [-6.4, -1.4], label: "Chef's knife",
    draw: o => path('M-3.6 -3.4L6 -3.1Q9 -2.8 10.4 -2.1Q6.4 0 0 0L-3.6 0Z', P.steel) + ln(-2.8, -1.4, 6, -1.2, 0.35, undefined, 0.35) + shine(-2.4, -2.4, 6, -2.2, 0.5)
      + rect(-4, -3.2, 0.6, 3.4, P.steel, { sw: 0.7 }) + path('M-4 -2.8L-9.4 -2.6Q-10 -1.6 -9.6 -0.4L-4 -0.4Z', col(o, P.dark))
      + circle(-5.4, -1.5, 0.3, P.steel, { sw: 0.3 }) + circle(-7, -1.5, 0.3, P.steel, { sw: 0.3 }) + circle(-8.6, -1.5, 0.3, P.steel, { sw: 0.3 }),
  },
  cleaver: {
    w: 17, h: 7.6, grip: [-5.8, -2], label: 'Meat cleaver',
    draw: o => path('M-2.4 -7.4L8.2 -7.4Q8.6 -4 8.4 0L-2.4 0Z', P.steel) + circle(6.4, -5.6, 0.8, P.cream, { sw: 0.7 })
      + ln(-1.6, -1, 8.2, -1, 0.4, P.white, 0.7) + rect(-2.6, -7.6, 0.6, 7.8, P.steel, { sw: 0.7 })
      + path('M-2.6 -6L-8.4 -5.8Q-8.8 -4.4 -8.4 -3.4L-2.6 -3.2Z', col(o, P.woodDark)) + circle(-4, -4.6, 0.3, P.steel, { sw: 0.3 }) + circle(-6.6, -4.6, 0.3, P.steel, { sw: 0.3 }),
  },

  // ======================================================================
  // ---- medical and lab -------------------------------------------------
  stethoscope: {
    w: 12, h: 16, grip: [0, -15], label: 'Stethoscope',
    draw: o => {
      const c = col(o, P.navy);
      return capsule([[-3.4, -15.6], [-2.6, -10.6], [0, -8.6], [2.6, -10.6], [3.4, -15.6]], 0.45, P.steel)
        + circle(-3.4, -15.8, 0.6, P.dark, { sw: 0.5 }) + circle(3.4, -15.8, 0.6, P.dark, { sw: 0.5 })
        + capsule([[-2.6, -10.6], [-1.2, -9]], 0.9, c) + capsule([[2.6, -10.6], [1.2, -9]], 0.9, c)
        + capsule([[0, -8.6], [0.2, -5], [-2.6, -2.6], [-1.6, 0], [2.8, -0.6], [4.6, -3]], 0.9, c)
        + circle(5, -3.6, 1.8, P.steel) + circle(5, -3.6, 1.2, mix(P.steel, P.white, 0.4), { sw: 0.5 }) + rect(4.4, -6, 1.2, 1, P.steel, { sw: 0.5 });
    },
  },
  'medical-chart': {
    w: 13, h: 20, grip: [-6, -10], label: 'Patient chart',
    draw: o => {
      const c = col(o, P.steel);
      return rect(-6.5, -18.6, 13, 18.6, c, { rx: 0.6 }) + rect(-6.5, -20, 13, 2.8, dk(c, 0.15), { rx: 0.6 }) + ln(-6, -18.6, 6, -18.6, 0.4)
        + rect(-5.6, -16.8, 11.2, 15.6, P.white, { sw: 0.7 }) + rect(-5.6, -16.8, 11.2, 1.6, P.blue, { sw: 0.5 }) + text(0, -15.6, 'PATIENT', { size: 1, fill: P.white, weight: 'bold' })
        + path('M-4.6 -9L-3 -9L-2.4 -11.4L-1.6 -6.6L-0.8 -9.6L0 -9L4.6 -9', 'none', { sw: 0.6, stroke: P.red })
        + hlines(-4.6, 4.6, -13.6, 2, 1, 0.35) + hlines(-4.6, 2.4, -5.6, 4, 1, 0.35) + rect(-2.6, -20.6, 5.2, 1.4, P.white, { sw: 0.5 })
        + text(0, -19.5, '4B', { size: 1.1, weight: 'bold' });
    },
  },
  'syringe-tray': {
    w: 16, h: 5, grip: [-7, -2], label: 'Tray of syringes',
    draw: o => {
      const syr = (x, y, a) => rot(a, x, y, rect(x - 3, y - 0.5, 5, 1, P.white, { sw: 0.6, rx: 0.2 }) + hlines(x - 2, x + 1.4, y - 0.5, 1, 0, 0.3)
        + rep(4, i => ln(x - 2 + i, y - 0.5, x - 2 + i, y, 0.3)) + rect(x - 4.4, y - 0.2, 1.4, 0.4, P.white, { sw: 0.4 }) + rect(x - 4.8, y - 0.7, 0.4, 1.4, P.white, { sw: 0.4 })
        + rect(x + 2, y - 0.25, 0.6, 0.5, col(o, P.orange), { sw: 0.3 }) + ln(x + 2.6, y, x + 4.4, y, 0.4, P.steel));
      return poly([[-8, -2.2], [-6.4, -4.6], [8, -4.6], [8, -2.2]], mix(P.steel, P.white, 0.3)) + rect(-8, -2.2, 16, 2.2, P.steel, { rx: 0.3 })
        + syr(-2.4, -3.4, -4) + syr(1, -3, 3) + circle(5.6, -3.4, 0.7, P.white, { sw: 0.5 }) + circle(6.6, -3.8, 0.6, P.white, { sw: 0.5 })
        + rect(-6.6, -4.6, 1.4, 2.2, mix(P.sky, P.white, 0.5), { sw: 0.5, rx: 0.2 }) + rect(-6.6, -5, 1.4, 0.6, P.red, { sw: 0.4 });
    },
  },
  'blood-pressure-monitor': {
    w: 22, h: 84, grip: [0, -50], ground: true, label: 'Blood pressure monitor on a stand',
    draw: o => capsule([[0, -70], [0, -6]], 0.9, P.steel) + capsule([[0, -6], [-9, -2]], 0.8, P.dark) + capsule([[0, -6], [9, -2]], 0.8, P.dark) + capsule([[0, -6], [3, -1]], 0.8, P.dark)
      + caster(-9, 0, 1.4) + caster(9, 0, 1.4) + caster(3, 0.6, 1.2)
      + rect(-4, -50, 8, 5, P.dark, { rx: 0.6 }) + rect(-3.4, -51, 6.8, 1.6, col(o, P.navy), { rx: 0.4, sw: 0.7 }) + path('M-3 -49Q-2 -46 -1 -47.6Q0 -45.8 1 -47.4Q2 -46 3 -49', 'none', { sw: 0.5, stroke: P.gray })
      + capsule([[3, -73], [6, -70], [6, -54], [3, -50]], 0.35, P.dark)
      + circle(0, -76, 7, P.white, { sw: 1.4 }) + circle(0, -76, 6, 'none', { sw: 0.5 }) + rep(12, i => { const a = (135 + i * 24.5) * Math.PI / 180; return ln(5.2 * Math.cos(a), -76 + 5.2 * Math.sin(a), 6 * Math.cos(a), -76 + 6 * Math.sin(a), 0.5); })
      + ln(0, -76, 3, -79.6, 0.8, P.red) + circle(0, -76, 0.6, P.dark, { sw: 0 }) + text(0, -72.6, 'mmHg', { size: 1.2 })
      + rect(-3, -48.4, 6, 2, col(o, P.navy), { rx: 1, sw: 0.6 }),
  },
  'specimen-cup': {
    w: 4.6, h: 6.4, grip: [0, -2.6], label: 'Specimen cup',
    draw: o => poly([[-1.9, 0], [1.9, 0], [2.2, -5], [-2.2, -5]], mix(P.sky, P.white, 0.65)) + rect(-2, -3.8, 4, 2.4, P.white, { sw: 0.5 })
      + ln(-1.6, -3.1, 1.4, -3.1, 0.3) + ln(-1.6, -2.4, 0.6, -2.4, 0.3) + rect(-2.4, -6.4, 4.8, 1.5, col(o, P.white), { rx: 0.3 }) + rep(6, i => ln(-2 + i * 0.8, -6.2, -2 + i * 0.8, -5.1, 0.3))
      + shine(1.5, -4.4, 1.3, -0.6, 0.5) + hlines(-1.8, -1.4, -1, 1, 0, 0.3),
  },
  otoscope: {
    w: 5, h: 12, grip: [0, -4], label: 'Otoscope',
    draw: o => rect(-1, -7.6, 2, 7.6, col(o, P.dark), { rx: 0.6 }) + rep(8, i => ln(-0.8, -6.8 + i * 0.8, 0.8, -6.8 + i * 0.8, 0.35, P.gray)) + rect(-1.1, -0.8, 2.2, 0.8, P.steel, { sw: 0.5, rx: 0.2 })
      + rect(-1.2, -8.6, 2.4, 1.2, P.steel, { sw: 0.7 }) + rect(-1.6, -11.6, 3.2, 3, P.steel, { rx: 0.5 })
      + poly([[1.6, -11], [1.6, -9.2], [4, -9.8], [4, -10.4]], P.dark, { sw: 0.7 }) + ln(2.4, -10.8, 3.6, -10.4, 0.4, P.white, 0.6)
      + circle(-1.6, -10.1, 1.1, mix(P.sky, P.white, 0.4), { sw: 0.8 }) + shine(-0.8, -11.2, 1, -11.2, 0.4),
  },
  'iv-pole': {
    w: 24, h: 112, grip: [0, -60], ground: true, label: 'IV pole with drip bag',
    draw: o => capsule([[0, -104], [0, -8]], 0.9, P.steel) + rep(5, i => capsule([[0, -7], [[-10, -6, 5, 10, 4][i] * 1, [-2, 0, -1.4, -2, 0.4][i] - 1]], 0.7, P.steel))
      + caster(-10, 0, 1.3) + caster(10, 0, 1.3) + caster(-6, 0.8, 1.3) + caster(5, 0.4, 1.3) + caster(4, 1.4, 1.2)
      + rect(-1.4, -60, 2.8, 2, P.dark, { rx: 0.4, sw: 0.7 })
      + capsule([[0, -104], [-7, -108], [-8, -106]], 0.5, P.steel) + capsule([[0, -104], [7, -108], [8, -106]], 0.5, P.steel)
      + path('M-11.4 -104.6L-4.6 -104.6L-4.4 -93Q-5 -90 -8 -90Q-11 -90 -11.6 -93Z', mix(P.sky, P.white, 0.6)) + path('M-11.4 -98L-4.5 -98L-4.4 -93Q-5 -90 -8 -90Q-11 -90 -11.6 -93Z', col(o, mix(P.sky, P.white, 0.3)), { sw: 0 })
      + path('M-11.4 -104.6L-4.6 -104.6L-4.4 -93Q-5 -90 -8 -90Q-11 -90 -11.6 -93Z', 'none') + rect(-10.6, -102.6, 5.2, 2.6, P.white, { sw: 0.5 })
      + rect(-8.6, -90, 1.2, 3, P.white, { sw: 0.6 }) + capsule([[-8, -87], [-8, -80], [-3, -70], [-5, -60], [-9, -50]], 0.3, P.white),
  },
  'reflex-hammer': {
    w: 6, h: 11, grip: [0, -3], label: 'Reflex hammer',
    draw: o => rect(-0.35, -8.4, 0.7, 8.4, P.steel, { rx: 0.3, sw: 0.8 }) + ellipse(0, -0.2, 0.6, 0.3, P.steel, { sw: 0.6 })
      + path('M-3 -8.4L3 -8.4L0 -11Z', col(o, P.red)) + path('M-3 -8.4L3 -8.4L2.6 -9Q0 -9.4 -2.6 -9Z', dk(col(o, P.red), 0.2), { sw: 0.5 }) + screw(0, -9.3, 0.4),
  },
  // ---- from the walking-to-work story: a house fire, years ago ----
  'fire-engine': {
    w: 132, h: 46, grip: [0, -20], ground: true, label: 'fire engine',
    draw: o => {
      const c = col(o, '#c2312a'), chrome = '#d9dcd8';
      let s = rect(-64, -40, 128, 30, c, { rx: 3 }) + rect(32, -46, 32, 36, c, { rx: 3 })
        + rect(36, -42, 22, 13, '#9cc0cc', { sw: 1 }) + ln(47, -42, 47, -29, 0.8) + rect(-62, -18, 124, 3, chrome, { sw: 0.6 })
        + rect(-60, -38, 88, 18, dk(c, 0.12), { sw: 0.8 }) + rep(5, k => rect(-58 + k * 17.4, -36, 15, 14, dk(c, 0.2), { sw: 0.6 }) + ln(-50.5 + k * 17.4, -36, -50.5 + k * 17.4, -22, 0.5, chrome))
        + capsule([[-60, -44], [26, -44]], 2.6, chrome) + capsule([[-56, -48], [22, -48]], 1.6, '#b9b3a6') + rep(9, k => ln(-54 + k * 9, -48, -54 + k * 9, -44, 0.8, '#b9b3a6'))
        + rect(36, -50, 22, 4, P.red, { rx: 1.5 }) + circle(40, -48, 1.6, '#ff6a3d', { sw: 0.5 }) + circle(54, -48, 1.6, '#4b77a8', { sw: 0.5 })
        + rect(58, -22, 8, 6, chrome, { rx: 1 }) + text(-14, -26, 'ENGINE', { size: 4.4, fill: P.white, weight: 700 }) + ln(-64, -30, 32, -30, 1.2, P.white);
      s += wheel(-42, -8, 8) + wheel(-24, -8, 8) + wheel(46, -8, 8);
      return s;
    },
  },
  'house-fire': {
    w: 110, h: 180, grip: [0, -60], ground: true, label: 'flames and smoke (to lay over a house)',
    draw: () => {
      const smoke = ['#5d5952', '#78736a', '#8f8a80', '#4a4640'];
      let s = '';
      // a column of smoke billowing up and drifting right
      for (let k = 0; k < 14; k++) { const t = k / 13, x = -10 + t * 48 + Math.sin(k * 1.7) * 8, y = -70 - t * 110, r = 14 + t * 18; s += circle(x, y, r, smoke[k % 4], { sw: 0, op: 0.82 }); }
      // flames at the windows and the roof
      const flame = (x, y, h, w) => path(`M${x - w} ${y}Q${x - w * 0.9} ${y - h * 0.5} ${x - w * 0.2} ${y - h * 0.6}Q${x - w * 0.5} ${y - h} ${x} ${y - h}Q${x + w * 0.3} ${y - h * 0.7} ${x + w * 0.6} ${y - h * 0.85}Q${x + w} ${y - h * 0.4} ${x + w} ${y}Z`, '#e8562a', { sw: 1 })
        + path(`M${x - w * 0.55} ${y}Q${x - w * 0.4} ${y - h * 0.45} ${x} ${y - h * 0.62}Q${x + w * 0.45} ${y - h * 0.4} ${x + w * 0.55} ${y}Z`, '#f6b23a', { sw: 0 })
        + path(`M${x - w * 0.25} ${y}Q${x} ${y - h * 0.35} ${x + w * 0.25} ${y}Z`, '#fde98a', { sw: 0 });
      s += flame(-26, -46, 26, 9) + flame(22, -48, 30, 10) + flame(-24, -92, 30, 10) + flame(20, -96, 36, 12) + flame(-2, -126, 44, 16);
      return s;
    },
  },
  'garbage-truck': {
    w: 124, h: 50, grip: [0, -20], ground: true, label: 'garbage truck',
    draw: o => {
      const c = col(o, '#eef0ec'), green = '#2f6b4f';
      // a white rear-loader: a high rounded body, the cab at the front (right), the hopper at the back (left)
      let s = path('M-60 -12L-60 -40Q-60 -48 -50 -48L26 -48Q32 -48 32 -42L32 -12Z', c, { sw: 1.2 })
        + path('M-62 -12L-62 -30L-54 -36L-50 -12Z', dk(c, 0.15), { sw: 1 }) + rect(-58, -26, 6, 10, '#3a3d3a', { sw: 0.8 })
        + rect(32, -40, 28, 28, c, { rx: 3, sw: 1.2 }) + rect(37, -37, 18, 11, '#9cc0cc', { sw: 1 }) + rect(-60, -14, 120, 3, green, { sw: 0.8 })
        + rep(6, k => ln(-44 + k * 12, -46, -44 + k * 12, -16, 0.6, '#c9ccc6')) + text(-12, -28, 'SANITATION', { size: 5, fill: green, weight: 700 })
        + rect(56, -18, 6, 5, '#b9b3a6', { rx: 1 }) + circle(36, -44, 1.6, '#ecc94b', { sw: 0.5 });
      s += wheel(-36, -8, 8) + wheel(-18, -8, 8) + wheel(44, -8, 8);
      return s;
    },
  },
  'mail-cart': {
    w: 26, h: 40, grip: [-11, -38], ground: true, label: 'postal mail cart',
    draw: o => {
      const c = col(o, '#3b5578');
      // a wheeled frame with a canvas hamper and a tray of letters and flats on top
      return ln(-11, -38, -11, -6, 1.4, P.steel) + ln(11, -26, 11, -6, 1.4, P.steel) + capsule([[-13, -38], [-9, -38]], 1.6, '#22201d')
        + path('M-10 -28L10 -28L9 -8L-9 -8Z', c, { sw: 1.1 }) + ln(-9.5, -18, 9.5, -18, 0.6, mix(c, P.white, 0.35))
        + rect(-11, -32, 22, 4, P.steel, { sw: 0.8 }) + rep(9, k => rect(-10 + k * 2.2, -36 - (k % 3), 1.6, 4 + (k % 3), [P.white, P.cream, P.sky][k % 3], { sw: 0.3 }))
        + wheel(-8, -3, 3) + wheel(8, -3, 3);
    },
  },
  'street-sweeper': {
    w: 96, h: 52, grip: [0, -20], ground: true, label: 'street sweeper',
    draw: o => {
      const c = col(o, '#eef0ec'), green = '#2f6b4f';
      // a stubby sweeper: tall cab at the front (right), hopper behind, a round gutter broom under the cab
      let s = path('M-46 -10L-46 -36Q-46 -42 -40 -42L8 -42Q14 -42 14 -36L14 -10Z', c, { sw: 1.2 })
        + path('M14 -10L14 -50Q14 -54 18 -54L38 -54Q44 -54 44 -48L46 -10Z', c, { sw: 1.2 }) + rect(19, -50, 21, 16, '#9cc0cc', { sw: 1 })
        + rect(-46, -12, 92, 3, green, { sw: 0.8 }) + text(-16, -26, 'SANITATION', { size: 4.4, fill: green, weight: 700 })
        + rect(-44, -40, 12, 6, '#b9b3a6', { sw: 0.6 }) + circle(30, -56, 1.8, '#ecc94b', { sw: 0.5 })
        + ellipse(32, -3, 9, 2.4, '#7a6a52', { sw: 0.8 }) + rep(9, k => ln(24 + k * 2, -4, 22.6 + k * 2.2, -1, 0.6, '#5a4a36'));
      s += wheel(-32, -8, 7) + wheel(8, -8, 7);
      return s;
    },
  },
  'student-driver-car': {
    w: 96, h: 44, grip: [0, -20], ground: true, label: 'driving-school car, mid parallel park',
    draw: o => {
      const c = col(o, '#e9e4d8');
      // a sedan backing in at an awkward angle, with a STUDENT DRIVER topper and a learner and instructor inside
      let car = path('M-44 -12L-44 -22Q-42 -27 -32 -28L-20 -29L-10 -40Q-6 -43 2 -43L18 -43Q24 -43 28 -38L36 -29L44 -27Q48 -25 48 -20L48 -12Z', c, { sw: 1.2 })
        + path('M-7 -30L-1 -39L15 -39L15 -30Z', '#9cc0cc', { sw: 0.9 }) + path('M18 -30L18 -39L24 -39L31 -30Z', '#9cc0cc', { sw: 0.9 })
        + ellipse(6, -34, 3, 3.4, '#b07a4f', { sw: 0.6 }) + ellipse(23, -34, 3, 3.4, '#e6b790', { sw: 0.6 })
        + rect(-2, -51, 24, 8, '#ecc94b', { rx: 1.4, sw: 1 }) + text(10, -45.6, 'STUDENT DRIVER', { size: 3.2, weight: 700 })
        + ln(16, -29, 16, -14, 0.6) + rect(44, -22, 4, 3, '#f6e3a0', { sw: 0.5 }) + rect(-44, -22, 3, 3, '#c2412f', { sw: 0.5 })
        + rect(-44, -14, 92, 2.4, '#b9b3a6', { sw: 0.6 });
      car += wheel(-26, -9, 7.5) + wheel(30, -9, 7.5);
      return g(car, { tf: 'rotate(-4 -26 -1.5)' });
    },
  },
  // ---- a film shoot on a residential street ----
  'film-light': {
    w: 30, h: 120, grip: [0, -60], ground: true, label: 'big film light on a stand',
    draw: o => {
      const st = '#3a3d3a';
      // a wind-up stand with three legs, a big lamp head with barn doors
      return ln(0, -8, -14, 0, 1.6, st) + ln(0, -8, 14, 0, 1.6, st) + ln(0, -8, 3, 0, 1.4, st)
        + rect(-2, -86, 4, 80, '#b9b3a6', { sw: 1 }) + rect(-3, -50, 6, 4, st, { sw: 0.6 }) + capsule([[-6, -90], [6, -90]], 2.4, st)
        + rect(-13, -116, 26, 22, '#4a4d4a', { rx: 2, sw: 1.2 }) + circle(0, -105, 8, '#fff6d2', { sw: 1 }) + circle(0, -105, 4.5, '#ffffff', { sw: 0 })
        + poly([[-13, -116], [-20, -122], [-20, -92], [-13, -96]], '#2b2b2b', { sw: 0.8 }) + poly([[13, -116], [20, -122], [20, -92], [13, -96]], '#2b2b2b', { sw: 0.8 })
        + ln(0, -94, 4, -60, 0.6, '#22201d');
    },
  },
  'director-chair': {
    w: 18, h: 30, grip: [0, -20], ground: true, label: "director's chair",
    draw: o => {
      const c = col(o, '#22262e'), wood = P.wood;
      return ln(-7, 0, 7, -16, 1.4, wood) + ln(7, 0, -7, -16, 1.4, wood) + rect(-8, -17, 16, 2.4, c, { sw: 0.8 })
        + ln(-8, -16, -8, -29, 1.4, wood) + ln(8, -16, 8, -29, 1.4, wood) + rect(-8, -29, 16, 6, c, { sw: 0.8 }) + text(0, -24.6, 'CREW', { size: 2.6, fill: P.white, weight: 700 })
        + capsule([[-9, -20], [-5, -20]], 1, wood) + capsule([[5, -20], [9, -20]], 1, wood);
    },
  },
  'grip-truck': {
    w: 120, h: 56, grip: [0, -20], ground: true, label: 'film crew grip truck',
    draw: o => {
      const c = col(o, '#f1efe8');
      // a box truck with its lift gate down and gear on carts at the back
      let s = rect(-60, -56, 82, 46, c, { rx: 2 }) + rect(22, -40, 32, 30, c, { rx: 3 }) + rect(28, -37, 18, 12, '#9cc0cc', { sw: 1 })
        + rect(-60, -12, 116, 3, '#5d6b78', { sw: 0.6 }) + rect(-70, -8, 12, 2.4, '#b9b3a6', { sw: 0.8 })
        + rect(-57, -53, 34, 40, '#3a3d3a', { sw: 0.8 }) + rep(4, k => rect(-55 + k * 8, -50, 6, 34, ['#b9b3a6', '#22262e', '#c8713f', '#9aa5ab'][k], { sw: 0.4 }))
        + rect(-20, -50, 36, 9, '#e9e2cf', { sw: 0.6 }) + text(-2, -43.6, 'PRODUCTION', { size: 3.6, weight: 700 });
      s += wheel(-40, -6, 7) + wheel(36, -6, 7);
      return s;
    },
  },
  'speeding-car': {
    w: 110, h: 40, grip: [0, -20], ground: true, label: 'car speeding, with motion lines',
    draw: o => {
      const c = col(o, '#2d3c58');
      let s = '';
      for (let k = 0; k < 6; k++) s += ln(-90 + (k % 2) * 10, -30 + k * 4.4, -52 + (k % 3) * 4, -30 + k * 4.4, 1.2, '#6f665a', 0.7);
      s += path('M-44 -12L-44 -22Q-42 -27 -32 -28L-18 -29L-8 -39Q-4 -42 4 -42L18 -42Q24 -42 28 -37L36 -29L44 -27Q48 -25 48 -20L48 -12Z', c, { sw: 1.2 })
        + path('M-5 -30L1 -38L15 -38L15 -30Z', '#9cc0cc', { sw: 0.9 }) + path('M18 -30L18 -38L24 -38L31 -30Z', '#9cc0cc', { sw: 0.9 })
        + ellipse(23, -34, 3, 3.4, '#cf9a6c', { sw: 0.6 }) + path('M21 -36.4L22.8 -35.6M25.4 -36.4L23.6 -35.6', 'none', { sw: 0.6 })
        + rect(44, -22, 4, 3, '#f6e3a0', { sw: 0.5 }) + rect(-44, -14, 92, 2.4, '#b9b3a6', { sw: 0.6 });
      s += wheel(-26, -9, 7.5) + wheel(30, -9, 7.5) + rep(3, k => path(`M${-34 + k * 4} -2Q${-40 + k * 4} -6 ${-46 + k * 4} -3`, 'none', { sw: 0.7, stroke: '#9a907f' }));
      return s;
    },
  },
  'dead-end-sign': {
    w: 20, h: 84, grip: [0, -60], ground: true, label: 'DEAD END sign',
    draw: () => ln(0, 0, 0, -66, 1.8, '#8d9399') + poly([[0, -84], [10, -74], [0, -64], [-10, -74]], '#ecc94b', { sw: 1.2 })
      + text(0, -75.6, 'DEAD', { size: 3.6, weight: 700 }) + text(0, -71.2, 'END', { size: 3.6, weight: 700 }),
  },
};
