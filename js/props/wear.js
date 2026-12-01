// props/wear.js — see dev/STUDIO.md §3 and the header of js/props.js.
// Things people wear, carry on their person or use on their body, as loose objects.
// Units: a standing adult is 100 tall. Origin bottom-centre, y up negative. o.color recolours the main cloth/body.
import { INK, P, SKIN, rect, circle, ellipse, path, poly, line, text, capsule, mix, g } from '../ink.js';

// ---- helpers --------------------------------------------------------------
const ln = (x1, y1, x2, y2, w = 0.8, stroke, op, dash) => line(x1, y1, x2, y2, { sw: w, stroke, op, dash });
const rep = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
const rot = (deg, cx, cy, inner) => g(inner, { tf: `rotate(${deg} ${cx} ${cy})` });
const mv = (dx, dy, inner) => g(inner, { tf: `translate(${dx} ${dy})` });
const flipX = inner => g(inner, { tf: 'scale(-1 1)' });
const arc = (cx, cy, rx, ry, a0, a1, n = 8) => Array.from({ length: n + 1 }, (_, i) => {
  const a = (a0 + (a1 - a0) * i / n) * Math.PI / 180;
  return [+(cx + rx * Math.cos(a)).toFixed(2), +(cy + ry * Math.sin(a)).toFixed(2)];
});
const C = (o, d) => (o && o.color) || d;           // honour o.color
const dk = (c, t = 0.25) => mix(c, INK, t);
const lt = (c, t = 0.35) => mix(c, P.white, t);
const crease = (d, op = 0.45) => path(d, 'none', { sw: 0.6, op });
const stitch = (d, col = P.mustard) => path(d, 'none', { sw: 0.5, stroke: col, dash: '0.6 0.5' });
const GOLD = P.mustard, STEEL = P.steel;

// a wooden hanger whose bar tips sit on the shoulders at y = top; hook rises to top - 6
const hanger = (top, sh) => capsule([[0, top - 2.2], [0, top - 4.4], ...arc(1.4, top - 4.6, 1.4, 1.4, 175, 400, 8)], 0.35, STEEL)
  + capsule([[-(sh + 0.4), top + 0.8], [0, top - 2.4], [sh + 0.4, top + 0.8]], 1, P.woodDark);
// body of a hung top: neck half-width nw, shoulders ±sh at top, hem ±hw at bot
const hungBody = (top, sh, hw, bot, col, nw = 2.4) => path(`M${-nw} ${top - 0.4}L${-sh} ${top + 1.6}Q${-sh - 0.6} ${top + 6} ${-hw} ${bot}L${hw} ${bot}Q${sh + 0.6} ${top + 6} ${sh} ${top + 1.6}L${nw} ${top - 0.4}Z`, col);
// sleeves hanging beside a hung top; sl = sleeve length from top, sw = cuff width
const sleeves = (top, sh, sl, sw, col, cuff) => [-1, 1].map(s => poly([[s * sh, top + 1.6], [s * (sh + 1.8), top + 3.4], [s * (sh + 2.6), top + sl], [s * (sh + 2.6 - sw), top + sl + 0.3], [s * (sh - 0.4), top + 7]], col)
  + (cuff ? poly([[s * (sh + 2.5), top + sl - 1.8], [s * (sh + 2.6), top + sl], [s * (sh + 2.6 - sw), top + sl + 0.3], [s * (sh + 2.75 - sw), top + sl - 1.5]], cuff, { sw: 0.9 }) : '')).join('');
// a hood hanging behind the neck
const hood = (top, col) => path(`M-5.4 ${top + 2}Q-6 ${top - 3} 0 ${top - 3.2}Q6 ${top - 3} 5.4 ${top + 2}Z`, dk(col, 0.15)) + path(`M-4 ${top + 0.6}Q-4.2 ${top - 1.8} 0 ${top - 2}Q4.2 ${top - 1.8} 4 ${top + 0.6}`, 'none', { sw: 0.6, op: 0.5 });
// ribbing: vertical short lines across a band
const ribs = (x0, x1, y0, y1, n, op = 0.45) => rep(n, i => ln(x0 + (x1 - x0) * (i + 0.5) / n, y0, x0 + (x1 - x0) * (i + 0.5) / n, y1, 0.45, undefined, op));

// a glove (fingers up, cuff at y 0, 13.8 tall), mitten, sock
const GLOVE = 'M-3.2 0L-3.4 -6L-5.6 -8.4Q-6.2 -9.6 -5 -9.8L-3.2 -8.2L-3.2 -11.8Q-3.2 -12.6 -2.5 -12.6Q-1.8 -12.6 -1.8 -11.8L-1.7 -9.4L-1.6 -13Q-1.6 -13.8 -0.85 -13.8Q-0.1 -13.8 -0.1 -13L-0.05 -9.4L0 -12.6Q0 -13.4 0.75 -13.4Q1.5 -13.4 1.5 -12.6L1.55 -9.4L1.7 -11.2Q1.7 -12 2.4 -12Q3.1 -12 3.1 -11.2L3.1 -6L3 0Z';
const MITTEN = 'M-3.4 0L-3.6 -6L-5.8 -8.6Q-6.6 -10.4 -4.8 -10.6L-3.4 -9.2L-3.4 -11Q-3.4 -14.6 0 -14.6Q3.4 -14.6 3.4 -11L3.2 0Z';
const SOCK = 'M-2.4 -14L2.2 -14L2.2 -5.2Q2.2 -3.4 4 -3L8 -2.4Q9.8 -2 9.6 -0.6Q9.4 0.2 8 0.2L-0.6 0.2Q-2.6 0.2 -2.6 -2Z';


export default {
  // ---- clothes on hangers ------------------------------------------------------
  'jacket-on-hanger': {
    w: 22, h: 36, grip: [1.2, -35.6], label: 'Jacket on a hanger',
    draw: o => {
      const c = C(o, P.slate), t = -30;
      return hanger(t, 7.6) + hungBody(t, 7.6, 8.4, 0, c) + poly([[-2.4, t - 0.4], [0, t + 12], [2.4, t - 0.4]], P.white, { sw: 0.8 })
        + capsule([[0, t + 1], [0, t + 10]], 0.9, P.red)
        + poly([[-2.4, t - 0.4], [-4.8, t + 3.4], [-3.6, t + 4.4], [-0.2, t + 13]], dk(c, 0.15), { sw: 0.9 }) + poly([[2.4, t - 0.4], [4.8, t + 3.4], [3.6, t + 4.4], [0.2, t + 13]], dk(c, 0.15), { sw: 0.9 })
        + ln(0, t + 13, 0.4, 0, 0.8) + circle(0.9, t + 16, 0.55, P.dark, { sw: 0.5 }) + circle(0.9, t + 21, 0.55, P.dark, { sw: 0.5 })
        + ln(-6.6, t + 20, -2.6, t + 20, 0.9) + ln(2.6, t + 20, 6.6, t + 20, 0.9) + ln(-6.2, t + 8, -3.6, t + 8, 0.8)
        + sleeves(t, 7.6, 25, 3.8, c) + rep(2, i => circle(-9.4 + i * 0.6, t + 21.6 + i * 1.1, 0.3, P.dark, { sw: 0 }) + circle(9.4 - i * 0.6, t + 21.6 + i * 1.1, 0.3, P.dark, { sw: 0 }));
    },
  },
  'winter-coat': {
    w: 25, h: 54, grip: [1.2, -53.6], label: 'Winter coat on a hanger',
    draw: o => {
      const c = C(o, mix(P.wood, P.sand, 0.3)), t = -48;
      return hanger(t, 8.6) + hungBody(t, 8.6, 10.4, 0, c, 2.6) + poly([[-2.6, t - 0.4], [0, t + 8], [2.6, t - 0.4]], P.red, { sw: 0.8 })
        + rep(5, i => ln(-1.6 + i * 0.8, t + 0.4, -1.2 + i * 0.6, t + 6, 0.4, P.white, 0.6))
        + poly([[-2.6, t - 0.6], [-6.4, t + 3.6], [-5, t + 5.4], [-6.6, t + 7], [-1.6, t + 15]], dk(c, 0.12), { sw: 0.9 })
        + poly([[2.6, t - 0.6], [6.4, t + 3.6], [5, t + 5.4], [6.6, t + 7], [1.6, t + 15]], dk(c, 0.12), { sw: 0.9 })
        + ln(1.6, t + 15, 2.4, 0, 0.9) + rep(3, i => circle(-3.4, t + 16 + i * 4.4, 0.75, P.woodDark, { sw: 0.6 }) + circle(4.4, t + 16 + i * 4.4, 0.75, P.woodDark, { sw: 0.6 }))
        + rect(-9.6, t + 21.4, 19.2, 2.4, c, { sw: 1 }) + rect(-1.4, t + 21, 2.8, 3.2, 'none', { sw: 0.9, rx: 0.3 })
        + ln(-8.6, t + 31, -4.4, t + 31, 1) + ln(4.6, t + 31, 8.8, t + 31, 1) + stitch(`M-9.4 ${t + 44}L9.6 ${t + 44}`, dk(c, 0.3))
        + sleeves(t, 8.6, 31, 4.4, c, dk(c, 0.1));
    },
  },
  puffer: {
    w: 27, h: 46, grip: [1.2, -45.6], label: 'Puffer jacket on a hanger',
    draw: o => {
      const c = C(o, P.blue), t = -40, d = dk(c, 0.18);
      const sl = rep(6, i => [-1, 1].map(s => rect(s * (9.6 + i * 0.4) - 2.4, t + 2 + i * 4.3, 4.8, 4.9, s < 0 ? d : d, { rx: 2.4, sw: 1.2 })).join(''))
        + [-1, 1].map(s => rect(s * 11.6 - 2.2, t + 27.6, 4.4, 2.2, dk(c, 0.35), { rx: 0.6, sw: 1 })).join('');
      const rows = rep(8, i => {
        const hw = 7.4 + i * 0.28, y = t + 2 + i * 4.75;
        return rect(-hw, y, hw * 2, 5.4, c, { rx: 2.6, sw: 1.3 }) + path(`M${-hw + 1.6} ${y + 1.4}Q${-hw + 3} ${y + 0.7} ${-hw + 5} ${y + 1}`, 'none', { sw: 0.8, stroke: P.white, op: 0.45 });
      });
      return hanger(t, 7) + sl + rows + rect(-3.6, t - 3.2, 7.2, 5.6, c, { rx: 1.4, sw: 1.3 }) + ln(0, t - 3, 0, 0, 1.1, P.dark)
        + rect(0.2, t + 3, 1, 2.4, STEEL, { rx: 0.3, sw: 0.6 }) + ln(-3, t - 1, 3, -1 + t, 0.5, undefined, 0.4);
    },
  },
  hoodie: {
    w: 22, h: 38, grip: [1.2, -37.6], label: 'Hoodie on a hanger',
    draw: o => {
      const c = C(o, mix(P.gray, P.dark, 0.25)), t = -32;
      return hood(t, c) + hanger(t, 7.6) + hungBody(t, 7.6, 7.6, 0, c, 3)
        + path(`M-3 ${t - 0.4}Q0 ${t + 3.4} 3 ${t - 0.4}Q0 ${t + 1.4} -3 ${t - 0.4}Z`, dk(c, 0.3), { sw: 0.8 })
        + capsule([[-1.2, t + 2], [-1.6, t + 11]], 0.4, P.white) + capsule([[1.2, t + 2], [1.4, t + 10]], 0.4, P.white)
        + rect(-2, t + 11, 0.8, 1.4, STEEL, { sw: 0.5 }) + rect(1, t + 10, 0.8, 1.4, STEEL, { sw: 0.5 })
        + path(`M-5.6 -3L-4 ${t + 19}L4 ${t + 19}L5.6 -3Z`, c, { sw: 1 }) + ln(-5.2, -4, -3.8, t + 19.6, 0.6) + crease(`M-4.6 ${t + 21}Q-5.4 ${t + 24} -5 -4M4.6 ${t + 21}Q5.4 ${t + 24} 5 -4`, 0.8)
        + rect(-7.6, -3, 15.2, 3, dk(c, 0.1), { sw: 1, rx: 0.4 }) + ribs(-7.4, 7.4, -2.7, -0.3, 18)
        + sleeves(t, 7.6, 27, 3.6, c, dk(c, 0.1));
    },
  },
  'dress-on-hanger': {
    w: 24, h: 58, grip: [1.2, -57.6], label: 'Dress on a hanger',
    draw: o => {
      const c = C(o, P.teal), t = -52, d = dk(c, 0.2);
      const dots = [[-4, -38], [2, -40], [-1, -34], [4, -33], [-6, -26], [0, -27], [6, -25], [-3, -20], [3, -19], [-8, -12], [-2, -13], [4, -12], [9, -10], [-6, -5], [1, -6], [7, -4], [-1, -48], [-3, -43], [3, -45]];
      return hanger(t, 5.6) + ln(-4, t + 0.6, -3.6, t + 6, 0.8) + ln(4, t + 0.6, 3.6, t + 6, 0.8)
        + path(`M-4.6 ${t + 6}Q0 ${t + 8.4} 4.6 ${t + 6}L4.2 ${t + 16}L-4.2 ${t + 16}Z`, c)
        + path(`M-4.2 ${t + 17.6}L4.2 ${t + 17.6}Q8 -14 11.6 -1.4Q6 0.6 0 -0.4Q-6 0.6 -11.6 -1.4Q-8 -14 -4.2 ${t + 17.6}Z`, c)
        + crease(`M-2.6 ${t + 20}Q-5 -18 -6.6 -1M0.4 ${t + 20}Q0.6 -16 0.4 -0.6M3 ${t + 20}Q5 -18 6.8 -1`)
        + dots.map(([x, y]) => circle(x, y, 0.6, P.white, { sw: 0.4 }) + circle(x, y, 0.22, P.yellow, { sw: 0 })).join('')
        + rect(-4.6, t + 15.6, 9.2, 2.4, d, { sw: 1, rx: 0.4 }) + path(`M0 ${t + 16.8}L-1.6 ${t + 22}M0 ${t + 16.8}L1.4 ${t + 21.6}`, 'none', { sw: 1, stroke: d }) + circle(0, t + 16.8, 0.8, d, { sw: 0.7 });
    },
  },
  raincoat: {
    w: 23, h: 52, grip: [1.2, -51.6], label: 'Raincoat on a hanger',
    draw: o => {
      const c = C(o, P.yellow), t = -46;
      return hood(t, c) + hanger(t, 8) + hungBody(t, 8, 10, 0, c, 2.8) + path(`M-2.8 ${t - 0.4}Q0 ${t + 2.6} 2.8 ${t - 0.4}`, 'none', { sw: 0.8 })
        + ln(1.4, t + 2, 1.8, 0, 0.9) + rep(4, i => capsule([[-1, t + 7 + i * 7], [2.6, t + 7 + i * 7]], 0.7, P.woodDark) + path(`M2.6 ${t + 6.4 + i * 7}Q4.2 ${t + 7 + i * 7} 2.6 ${t + 7.6 + i * 7}`, 'none', { sw: 0.6 }))
        + rect(-8.4, t + 27, 5, 1.6, dk(c, 0.12), { sw: 0.9, rx: 0.3 }) + rect(4.6, t + 27, 5, 1.6, dk(c, 0.12), { sw: 0.9, rx: 0.3 })
        + path(`M-6.4 ${t + 6}Q-7.6 ${t + 20} -7.2 ${t + 38}`, 'none', { sw: 1.4, stroke: P.white, op: 0.55 })
        + sleeves(t, 8, 30, 4.4, c, dk(c, 0.1));
    },
  },
  'dress-shirt': {
    w: 21, h: 42, grip: [1.2, -41.6], label: 'Dress shirt on a hanger',
    draw: o => {
      const c = C(o, mix(P.sky, P.white, 0.35)), t = -36;
      return hanger(t, 7.4) + path(`M-2.2 ${t - 0.4}L-7.4 ${t + 1.6}Q-8 ${t + 8} -7.4 -3Q-4 0 -1 -1Q0 -1.6 1 -1Q4 0 7.4 -3Q8 ${t + 8} 7.4 ${t + 1.6}L2.2 ${t - 0.4}Z`, c)
        + rect(-2.4, t - 1.2, 4.8, 1.6, c, { sw: 0.9, rx: 0.3 }) + poly([[-2.6, t - 0.6], [-0.2, t + 4.2], [-3.8, t + 2.6]], c, { sw: 0.9 }) + poly([[2.6, t - 0.6], [0.2, t + 4.2], [3.8, t + 2.6]], c, { sw: 0.9 })
        + ln(-0.9, t + 4, -0.9, -1.2, 0.5) + ln(0.9, t + 4, 0.9, -1.2, 0.5) + rep(5, i => circle(0, t + 6 + i * 6.4, 0.45, P.white, { sw: 0.5 }))
        + rect(-6, t + 9, 3.6, 4, 'none', { sw: 0.6 }) + sleeves(t, 7.4, 30, 3.4, c, c)
        + rep(5, i => ln(-6.6 + i * 0.4, t + 5 + i * 6, -6.2 + i * 0.3, t + 8 + i * 6, 0.4, undefined, 0.35));
    },
  },
  'garment-bag': {
    w: 17, h: 60, grip: [1.2, -59.6], label: 'Garment bag',
    draw: o => {
      const c = C(o, P.navy);
      return capsule([[0, -53], [0, -56.4], ...arc(1.4, -56.6, 1.4, 1.4, 175, 400, 8)], 0.35, STEEL)
        + path('M-8 -47Q-8 -52 -2 -53.4L2 -53.4Q8 -52 8 -47L8 -1Q8 0 7 0L-7 0Q-8 0 -8 -1Z', c)
        + rect(-5.6, -47, 11.2, 7.4, mix(P.sky, P.white, 0.4), { sw: 0.9, rx: 0.6 }) + poly([[-2, -47], [0, -42], [2, -47]], P.white, { sw: 0.6 }) + poly([[-5.6, -46], [-2, -47], [0, -42], [-1.4, -39.6], [-5.6, -39.6]], P.dark, { sw: 0.6 }) + poly([[5.6, -46], [2, -47], [0, -42], [1.4, -39.6], [5.6, -39.6]], P.dark, { sw: 0.6 })
        + ln(0, -38.6, 0, -2.4, 0.9, STEEL, 1, '0.5 0.4') + rect(-0.5, -30, 1, 2.6, STEEL, { sw: 0.6, rx: 0.3 })
        + rect(-8.6, -26, 17.2, 2.6, dk(c, 0.3), { sw: 1, rx: 0.6 }) + capsule([[-2.6, -23.6], [-2.2, -20.4], [2.2, -20.4], [2.6, -23.6]], 0.9, dk(c, 0.3))
        + ln(-6.8, -46, -6.8, -2, 0.5, P.white, 0.3) + rect(-6, -6, 4.4, 2.4, P.white, { sw: 0.6, rx: 0.3 });
    },
  },
  'safety-vest': {
    w: 19, h: 36, grip: [1.2, -35.6], label: 'Hi-vis safety vest',
    draw: o => {
      const c = C(o, P.orange), t = -30, sv = mix(P.steel, P.white, 0.35);
      return hanger(t, 6) + path(`M-2.6 ${t}L-6 ${t + 1}L-6.4 ${t + 6}Q-8.6 ${t + 8} -8.6 ${t + 12}L-8.6 0L8.6 0L8.6 ${t + 12}Q8.6 ${t + 8} 6.4 ${t + 6}L6 ${t + 1}L2.6 ${t}L0 ${t + 10}Z`, c)
        + [-1, 1].map(s => poly([[s * 3.2, t + 0.4], [s * 5.2, t + 1], [s * 5.6, t + 19.6], [s * 3.6, t + 19.6]], sv, { sw: 0.8 })).join('')
        + rect(-8.6, t + 19.6, 17.2, 2.4, sv, { sw: 0.8 }) + rect(-8.6, t + 25, 17.2, 2.4, sv, { sw: 0.8 })
        + ln(0, t + 10, 0, 0, 0.9) + rect(-7.4, t + 14, 4, 3.4, 'none', { sw: 0.6 }) + rect(-7.4, t + 14, 4, 1, dk(c, 0.15), { sw: 0.6 });
    },
  },

  // ---- folded clothes and small cloth -----------------------------------------
  'folded-t-shirt': {
    w: 14, h: 16, grip: [0, -8], label: 'Folded T-shirt',
    draw: o => {
      const c = C(o, P.red);
      return rect(-6.8, -1.8, 13.6, 1.8, dk(c, 0.15), { rx: 0.9 }) + poly([[-6.8, -1.2], [6.8, -1.2], [6.8, -12.8], [4.6, -14.6], [2.6, -15.4], [-2.6, -15.4], [-4.6, -14.6], [-6.8, -12.8]], c)
        + path('M-2.6 -15.4Q0 -16.2 2.6 -15.4Q0 -11.8 -2.6 -15.4Z', dk(c, 0.35), { sw: 0.8 }) + path('M-3 -15.3Q0 -10.6 3 -15.3Q0 -12 -3 -15.3Z', c, { sw: 0.8 })
        + rect(-0.8, -15.1, 1.6, 0.9, P.white, { sw: 0.4 }) + crease('M-6.8 -12.8L-4.6 -10.2L-4.6 -1.6M6.8 -12.8L4.6 -10.2L4.6 -1.6') + crease('M-4 -6Q0 -5.4 4 -6', 0.25);
    },
  },
  'folded-jeans': {
    w: 13, h: 20, grip: [0, -10], label: 'Folded jeans',
    draw: o => {
      const c = C(o, mix(P.blue, P.navy, 0.35)), s = P.mustard;
      return rect(-6, -19.6, 12, 19.6, c, { rx: 1.2 }) + rect(-6, -19.6, 12, 2.6, dk(c, 0.12), { rx: 0.6 })
        + rep(3, i => rect(-4.8 + i * 4.8, -20, 0.9, 3.2, c, { sw: 0.6, rx: 0.2 })) + circle(3.4, -18.3, 0.65, GOLD, { sw: 0.6 })
        + stitch('M2.2 -17L2.2 -12.2Q2.2 -10.6 0.8 -10.4', s) + stitch('M-6 -15.6Q-3 -15.4 -2.4 -17', s) + ln(-6, -15.6, -2.4, -17, 0.6)
        + stitch('M-5.6 -17.2L5.6 -17.2', s) + crease('M-1 -10Q0 -5 -0.4 -0.6M-5.6 -2.4Q0 -1.4 5.6 -2.4') + circle(-4.4, -16.2, 0.3, GOLD, { sw: 0.3 })
        + rect(-6, -2.4, 12, 2.4, lt(c, 0.1), { rx: 1.2, sw: 1 });
    },
  },
  'folded-sweater': {
    w: 15, h: 16, grip: [0, -8], label: 'Folded sweater',
    draw: o => {
      const c = C(o, P.green);
      return rect(-7.2, -2, 14.4, 2, dk(c, 0.15), { rx: 1 }) + poly([[-7.2, -1.4], [7.2, -1.4], [7.2, -13], [5, -15], [-5, -15], [-7.2, -13]], c)
        + rep(2, k => rep(6, i => path(`M${-3 + k * 6 - 0.8} ${-13 + i * 2}Q${-3 + k * 6 + 0.8} ${-12 + i * 2} ${-3 + k * 6 - 0.8} ${-11 + i * 2}`, 'none', { sw: 0.5, op: 0.55 })))
        + path('M-2.8 -15Q0 -11.4 2.8 -15Z', dk(c, 0.35), { sw: 0.9 }) + path('M-3.6 -15Q0 -10 3.6 -15', 'none', { sw: 1.4, stroke: dk(c, 0.1) }) + path('M-3.6 -15Q0 -10 3.6 -15', 'none', { sw: 0.5 })
        + poly([[-7.2, -12.6], [-5.6, -14], [3.4, -6.6], [2.4, -4.6]], c, { sw: 1 }) + poly([[7.2, -12.6], [5.6, -14], [-3.4, -6.6], [-2.4, -4.6]], c, { sw: 1 })
        + poly([[3.4, -6.6], [2.4, -4.6], [3.6, -3.6], [4.6, -5.6]], dk(c, 0.12), { sw: 0.8 }) + poly([[-3.4, -6.6], [-2.4, -4.6], [-3.6, -3.6], [-4.6, -5.6]], dk(c, 0.12), { sw: 0.8 })
        + ribs(-7, 7, -1.9, -0.1, 22);
    },
  },
  socks: {
    w: 14, h: 14.2, grip: [-2, -12], label: 'Pair of socks',
    draw: o => {
      const c = C(o, P.white), one = (k) => path(SOCK, c) + path('M-2.5 -4.4Q-0.4 -4 0.4 -1.4Q0.4 0.2 -0.6 0.2Q-2.6 0.2 -2.6 -2Z', k, { sw: 0 })
        + path('M7.4 -2.5L8 -2.4Q9.8 -2 9.6 -0.6Q9.4 0.2 8 0.2L7 0.2Q7.8 -1.2 7.4 -2.5Z', k, { sw: 0 }) + path(SOCK, 'none')
        + rect(-2.4, -14, 4.6, 1.2, k, { sw: 0 }) + rect(-2.4, -12, 4.6, 0.8, k, { sw: 0 }) + rect(-2.4, -14, 4.6, 3.4, 'none', { sw: 0.6 }) + ribs(-2.4, 2.2, -13.8, -10.8, 6, 0.3);
      return mv(-6.2, -0.8, rot(-6, 0, 0, one(P.red))) + mv(-2.4, 0, one(P.blue));
    },
  },
  scarf: {
    w: 11, h: 37, grip: [0, -35], label: 'Scarf',
    draw: o => {
      const c = C(o, P.red), plaid = (x, w, y0, y1) => rect(x, y0, w, y1 - y0, c, { sw: 0 })
        + rep(Math.floor((y1 - y0) / 6), i => rect(x, y0 + 2 + i * 6, w, 1.6, P.navy, { sw: 0, op: 0.8 }) + ln(x, y0 + 4.2 + i * 6, x + w, y0 + 4.2 + i * 6, 0.5, P.cream))
        + ln(x + w * 0.33, y0, x + w * 0.33, y1, 1, P.navy, 0.6) + ln(x + w * 0.7, y0, x + w * 0.7, y1, 0.5, P.cream) + rect(x, y0, w, y1 - y0, 'none');
      return plaid(-5, 4.2, -33, -2.4) + rep(6, i => ln(-4.7 + i * 0.7, -2.4, -4.8 + i * 0.75, 0, 0.6, c)) + plaid(0.4, 4.4, -33, -7) + rep(6, i => ln(0.7 + i * 0.75, -7, 0.8 + i * 0.75, -4.6, 0.6, c))
        + path('M-5 -32Q-5 -37 -0.2 -37Q4.8 -37 4.8 -32L0.4 -32L-0.8 -33.4L-5 -32Z', c) + path('M-1.4 -36.6Q-0.6 -34 0.4 -32', 'none', { sw: 0.8 }) + ln(-4.4, -34.6, 4.2, -34.6, 1, P.navy, 0.6);
    },
  },
  gloves: {
    w: 14, h: 14, grip: [0, -7], label: 'Leather gloves',
    draw: o => {
      const c = C(o, P.woodDark), one = (f) => path(GLOVE, c) + rect(-3.4, -3, 6.6, 3, dk(c, 0.2), { sw: 1, rx: 0.4 })
        + stitch('M-1.4 -9L-1 -5M0.6 -9L0.6 -5M2.2 -8L1.8 -5', lt(c, 0.4)) + (f ? circle(2, -1.5, 0.45, GOLD, { sw: 0.4 }) : '');
      return mv(-2.6, 0, rot(-14, 0, 0, one(false))) + mv(2.8, 0, rot(10, 0, 0, flipX(one(true))));
    },
  },
  mittens: {
    w: 15, h: 16, grip: [0, -8], label: 'Mittens on a string',
    draw: o => {
      const c = C(o, P.red), one = () => path(MITTEN, c) + rect(-3.6, -3.6, 7, 3.6, P.white, { sw: 1, rx: 0.5 }) + ribs(-3.4, 3.2, -3.3, -0.3, 8, 0.35)
        + rect(-3.5, -9, 6.8, 1.6, P.white, { sw: 0.6 }) + rep(5, i => path(`M${-2.8 + i * 1.4} -9L${-2.1 + i * 1.4} -7.4L${-1.4 + i * 1.4} -9`, 'none', { sw: 0.5, stroke: c }));
      return path('M-4.2 -1Q-1 3 3.8 -1', 'none', { sw: 0.7, stroke: P.white }) + path('M-4.2 -1Q-1 3 3.8 -1', 'none', { sw: 0.4, op: 0.6 })
        + mv(-4, 0, rot(-12, 0, 0, one())) + mv(4, 0, rot(10, 0, 0, flipX(one())));
    },
  },
  'work-gloves': {
    w: 15, h: 15, grip: [0, -7], label: 'Work gloves',
    draw: o => {
      const c = C(o, P.blue), knit = mix(P.white, P.gray, 0.3);
      const back = path(GLOVE, knit) + path('M-3.2 -8.2L-3.2 -11.8Q-3.2 -12.6 -2.5 -12.6Q-1.8 -12.6 -1.8 -11.8L-1.7 -9.4L-1.6 -13Q-1.6 -13.8 -0.85 -13.8Q-0.1 -13.8 -0.1 -13L-0.05 -9.4L0 -12.6Q0 -13.4 0.75 -13.4Q1.5 -13.4 1.5 -12.6L1.55 -9.4L1.7 -11.2Q1.7 -12 2.4 -12Q3.1 -12 3.1 -11.2L3.1 -9.6Q0 -10.6 -3.2 -9.6Z', c, { sw: 0.8 })
        + path('M-5.6 -8.4Q-6.2 -9.6 -5 -9.8L-4.2 -9.1Q-4.6 -8.2 -5.6 -8.4Z', c, { sw: 0.6 }) + rect(-3.4, -3, 6.6, 3, knit, { sw: 1 }) + ln(-3.4, -1.8, 3.2, -1.8, 0.9, P.orange) + ribs(-3.3, 3.1, -2.8, -0.2, 9, 0.3);
      const palm = path(GLOVE, c) + rep(14, i => circle(-2.4 + (i % 4) * 1.5, -8 + Math.floor(i / 4) * 1.5, 0.3, dk(c, 0.3), { sw: 0 })) + rect(-3.4, -3, 6.6, 3, knit, { sw: 1 }) + ln(-3.4, -1.8, 3.2, -1.8, 0.9, P.orange) + ribs(-3.3, 3.1, -2.8, -0.2, 9, 0.3);
      return mv(-3, 0, rot(-12, 0, 0, back)) + mv(3.2, 0, rot(9, 0, 0, flipX(palm)));
    },
  },

  // ---- hats ------------------------------------------------------------------------
  'winter-hat': {
    w: 13, h: 17, grip: [0, -6], label: 'Knit winter hat',
    draw: o => {
      const c = C(o, P.mustard);
      return path('M-6 -4Q-6.6 -13.4 0 -13.6Q6.6 -13.4 6 -4Z', c) + rep(7, i => { const x = -4.5 + i * 1.5; return path(`M${x * 1.1} -4.4Q${x * 0.9} -10 ${x * 0.4} -13`, 'none', { sw: 0.45, op: 0.45 }); })
        + rect(-6.6, -5, 13.2, 5, dk(c, 0.15), { rx: 1.2 }) + ribs(-6.4, 6.4, -4.6, -0.4, 16) + rect(-5.6, -11, 11.2, 1.6, P.white, { sw: 0, op: 0.9 }) + path('M-5.8 -11Q0 -11.8 5.8 -11M-5.9 -9.4Q0 -10 5.9 -9.4', 'none', { sw: 0.5 })
        + rep(10, i => { const a = i * 36 * Math.PI / 180; return circle(Math.cos(a) * 1.6, -15 + Math.sin(a) * 1.5, 1.1, P.white, { sw: 0.8 }); }) + circle(0, -15, 1.7, P.white, { sw: 0 });
    },
  },
  'baseball-cap': {
    w: 17, h: 9, grip: [-2, -4], label: 'Baseball cap',
    draw: o => {
      const c = C(o, P.red);
      return path('M2 -1.6Q6 -2.8 9.6 -1.2Q10 -0.2 8.6 0L2 -0.2Z', dk(c, 0.15)) + path('M-8 -1Q-8.8 -8.8 -2 -8.8Q3.4 -8.8 4 -1.4Q-2 -0.4 -8 -1Z', c)
        + path('M-2 -8.8Q-1 -5 -1.4 -0.8M-2 -8.8Q1.6 -6 3 -1.4M-2 -8.8Q-5.6 -6 -6.6 -1', 'none', { sw: 0.5, op: 0.5 }) + rect(-2.8, -9.6, 1.6, 0.9, c, { rx: 0.4, sw: 0.8 })
        + circle(0.6, -6.4, 0.3, dk(c, 0.4), { sw: 0 }) + circle(-4.6, -6.6, 0.3, dk(c, 0.4), { sw: 0 }) + path('M-8 -1Q-7.6 -3 -6.2 -3.2L-5.6 -0.8Z', lt(c, 0.5), { sw: 0.7 })
        + stitch('M3.4 -1.3Q6 -2.2 8.8 -1.1', lt(c, 0.4));
    },
  },
  fedora: {
    w: 19, h: 10, grip: [0, -7], label: 'Fedora',
    draw: o => {
      const c = C(o, mix(P.slate, P.dark, 0.3));
      return path('M-9.4 -2.4Q-9.6 -0.6 -6 -0.8L6 -0.8Q9.6 -0.6 9.4 -2.4Q9 -2.4 7.6 -2L-7.6 -2Q-9 -2.4 -9.4 -2.4Z', c)
        + path('M-5.4 -2L-5 -8Q-3 -10.4 0 -8.8Q3 -10.4 5 -8L5.4 -2Z', c) + path('M-1.6 -8.6Q-0.8 -6.6 -1.6 -5M1.6 -8.6Q0.8 -6.6 1.6 -5', 'none', { sw: 0.6, op: 0.6 })
        + rect(-5.3, -4.2, 10.6, 2, P.dark, { sw: 0.9 }) + path('M-4.6 -3.2L-6.4 -4.6L-6.2 -2L-4.6 -3.2', P.dark, { sw: 0.7 }) + rect(-5.3, -4.2, 10.6, 2, 'none', { sw: 0.9 })
        + path('M-7 -1.6Q0 -1 7 -1.6', 'none', { sw: 0.5, op: 0.4 }) + ln(-3.4, -8, -3.6, -5, 0.8, P.white, 0.3);
    },
  },
  'sun-hat': {
    w: 27, h: 9.4, grip: [-9, -2], label: 'Straw sun hat',
    draw: o => {
      const c = C(o, P.rose), straw = mix(P.sand, P.mustard, 0.25);
      return ellipse(0, -2.6, 13.4, 2.6, straw) + ellipse(0, -2.6, 10.4, 1.9, 'none', { sw: 0.4, op: 0.5, dash: '0.8 0.6' }) + ellipse(0, -2.6, 12, 2.25, 'none', { sw: 0.4, op: 0.5, dash: '0.8 0.6' })
        + path('M-5.6 -3Q-6 -9.4 0 -9.4Q6 -9.4 5.6 -3Q0 -1.8 -5.6 -3Z', straw) + rep(4, i => path(`M${-5.6 + i * 0.1} ${-4.6 - i * 1.2}Q0 ${-3.6 - i * 1.3} ${5.6 - i * 0.1} ${-4.6 - i * 1.2}`, 'none', { sw: 0.4, op: 0.5, dash: '0.8 0.6' }))
        + path('M-5.8 -5.4Q0 -4.2 5.8 -5.4L5.7 -3.2Q0 -2 -5.7 -3.2Z', c, { sw: 0.9 }) + path('M-5.4 -4L-8.4 -0.6L-7 -0.2L-5 -3.2M-5.2 -4.2L-6.6 0.2L-5.4 0.4L-4.4 -3.4', c, { sw: 0.8 });
    },
  },
  'hard-hat': {
    w: 19, h: 10.6, grip: [0, -5], label: 'Hard hat',
    draw: o => {
      const c = C(o, P.yellow);
      return path('M-8.6 0Q-8.8 -1.8 -7.2 -1.8L7.4 -1.8Q9.8 -1.8 10.4 -0.4L10.4 0Z', c) + path('M-7.4 -1.6Q-7.8 -9.8 0 -10.2Q7.2 -10 7.6 -1.6Z', c)
        + path('M-1.4 -10Q-1 -6 -1.2 -1.8M1.4 -10Q1.2 -6 1.4 -1.8', 'none', { sw: 0.8 }) + path('M-4 -2Q-4 -7.4 -1 -9.2M4 -2Q4 -7 1.6 -9.2', 'none', { sw: 0.5, op: 0.45 })
        + path('M-6 -5Q-5 -8 -2.6 -9', 'none', { sw: 1, stroke: P.white, op: 0.6 }) + rect(2.2, -6, 3, 2.2, P.white, { sw: 0.6, rx: 0.3 }) + rect(2.6, -5.4, 2.2, 0.5, P.green, { sw: 0 });
    },
  },
  earmuffs: {
    w: 15, h: 13, grip: [0, -12.4], label: 'Earmuffs',
    draw: o => {
      const c = C(o, P.white), pad = (x) => rep(11, i => { const a = i * 32.7 * Math.PI / 180; return circle(x + Math.cos(a) * 2.6, -3.6 + Math.sin(a) * 2.6, 1.15, c, { sw: 0.9 }); }) + circle(x, -3.6, 2.7, c, { sw: 0 }) + circle(x, -3.6, 1.2, 'none', { sw: 0.4, op: 0.3 });
      return capsule(arc(0, -4, 5, 8.2, 180, 360, 12), 1, P.plum) + pad(-5.2) + pad(5.2);
    },
  },
  beret: {
    w: 16, h: 7, grip: [0, -3], label: 'Beret',
    draw: o => {
      const c = C(o, P.navy);
      return path('M-7.6 -1.8Q-8.2 -5.8 -1 -6Q7.8 -5.8 7.8 -2.4Q4 -0.6 -7.6 -1.8Z', c) + capsule([[0.4, -6], [0.9, -7]], 0.6, c)
        + path('M-5.6 -1.4Q0 -0.6 5 -1.2L5 -0.2Q0 0.4 -5.6 -0.4Z', dk(c, 0.35), { sw: 0.8 }) + path('M-5 -4.6Q-1 -5.6 2.4 -5.1', 'none', { sw: 0.9, stroke: P.white, op: 0.35 });
    },
  },
  'bucket-hat': {
    w: 16, h: 10, grip: [0, -5], label: 'Bucket hat',
    draw: o => {
      const c = C(o, P.olive);
      return path('M-4.6 -3L-4 -8.8Q0 -10 4 -8.8L4.6 -3Z', c) + path('M-4 -8.8Q0 -7.8 4 -8.8', 'none', { sw: 0.6 })
        + path('M-4.8 -3.6L-7.8 -0.5Q0 1 7.8 -0.5L4.8 -3.6Q0 -2.4 -4.8 -3.6Z', c) + stitch('M-6 -1.6Q0 -0.4 6 -1.6M-6.8 -0.9Q0 0.4 6.8 -0.9', dk(c, 0.4))
        + circle(-2.4, -6.6, 0.4, STEEL, { sw: 0.5 }) + circle(2.4, -6.6, 0.4, STEEL, { sw: 0.5 }) + stitch('M-4.4 -4.6Q0 -3.6 4.4 -4.6', dk(c, 0.4));
    },
  },

  // ---- footwear (pairs, toes to the right; one shoe is about 11 long) -------------
  boots: {
    w: 15, h: 17, grip: [-3, -15], label: 'Tall boots',
    draw: o => {
      const c = C(o, P.woodDark), one = () => path('M-4.8 -0.6L-4.8 -15.6Q-2.6 -16.6 -0.4 -15.8L-0.6 -5.4Q0 -3.6 3 -3Q5.8 -2.4 5.8 -0.8L5.8 0L-4.6 0Z', c)
        + rect(-4.9, -1.8, 2.6, 1.8, dk(c, 0.45), { sw: 0.8 }) + rect(-2.3, -0.8, 8.1, 0.8, dk(c, 0.45), { sw: 0.7, rx: 0.3 })
        + path('M-4.8 -15.6Q-2.6 -16.6 -0.4 -15.8Q-2.6 -15 -4.8 -15.6Z', dk(c, 0.45), { sw: 0.6 }) + stitch('M-2.4 -15.2L-2.4 -4.4', lt(c, 0.3))
        + ln(-4.1, -14, -4.1, -4, 0.9, P.white, 0.3) + path('M1 -3.6Q3.6 -3.4 5.2 -1.8', 'none', { sw: 0.7, stroke: P.white, op: 0.35 });
      return mv(-2.6, -0.4, one()) + mv(1.6, 0, one());
    },
  },
  heels: {
    w: 14, h: 7, grip: [-3, -5], label: 'High heels',
    draw: o => {
      const c = C(o, P.red), one = () => path('M-4.8 -5.4Q-4.4 -6.2 -3.6 -5.8Q-1 -4.6 1.6 -3.4Q4.8 -2.6 5.6 -1Q5.8 0 4.6 0L0.2 0Q-1.4 -2 -3.4 -2.4L-4.4 -2.8Q-5 -3.6 -4.8 -5.4Z', c)
        + poly([[-4.5, -2.9], [-3.3, -2.5], [-3.7, 0], [-4.2, 0]], dk(c, 0.4), { sw: 0.8 }) + path('M-4.5 -5.3Q-1 -4.2 1.8 -3.3Q-1 -3.5 -4.6 -4.5Z', dk(c, 0.5), { sw: 0.5 })
        + path('M2 -2.6Q4 -2.4 5 -1.4', 'none', { sw: 0.7, stroke: P.white, op: 0.5 });
      return mv(-2.4, -0.6, one()) + mv(1.8, 0, one());
    },
  },
  sandals: {
    w: 15, h: 7, grip: [-3, -6], label: 'Sandals',
    draw: o => {
      const c = C(o, P.wood), one = () => rect(-5, -1.4, 10.6, 1.4, mix(P.sand, P.wood, 0.3), { rx: 0.6 }) + rect(-5, -0.55, 10.6, 0.55, dk(c, 0.4), { sw: 0.6, rx: 0.2 })
        + capsule(arc(3, -1.4, 2.3, 1.6, 190, 350, 6), 0.6, c) + capsule(arc(-0.2, -1.4, 1.8, 2.6, 195, 345, 6), 0.6, c)
        + capsule([[-4.6, -1.4], [-4.5, -4.6]], 0.6, c) + capsule(arc(-2.6, -4.6, 2, 0.7, 180, 360, 6), 0.5, c) + rect(-1.1, -5.3, 1, 1.4, 'none', { sw: 0.7, stroke: GOLD, rx: 0.2 });
      return mv(-2.6, -0.6, one()) + mv(1.8, 0, one());
    },
  },
  slippers: {
    w: 15, h: 7, grip: [-2, -5], label: 'House slippers',
    draw: o => {
      const c = C(o, P.pink), one = () => rect(-5, -1.6, 10.8, 1.6, lt(c, 0.5), { rx: 0.8 }) + path('M-1.6 -1.6Q-1.4 -5.6 2.4 -5.6Q5.8 -5.2 5.6 -1.6Z', c)
        + arc(2, -1.6, 3.8, 4, 195, 345, 8).map(([x, y]) => circle(x, y, 0.95, lt(c, 0.55), { sw: 0.8 })).join('') + rep(6, i => circle(0.6 + i * 0.9, -2.8 - (i % 2) * 0.6, 0.18, dk(c, 0.3), { sw: 0 }))
        + ln(-4.4, -0.8, 5.2, -0.8, 0.4, undefined, 0.4);
      return mv(-2.6, -0.6, one()) + mv(1.8, 0, one());
    },
  },
  'work-boots': {
    w: 17, h: 13, grip: [-3, -11], label: 'Work boots',
    draw: o => {
      const c = C(o, mix(P.mustard, P.wood, 0.45)), one = () => path('M-4.8 -1.8L-5 -11Q-2.8 -12.2 -0.4 -11.4L0.2 -6.6Q1.2 -4.8 4 -4Q6.2 -3.4 6.2 -1.8Z', c)
        + rect(-5.4, -2.4, 11.8, 2.4, P.dark, { rx: 0.5 }) + rep(6, i => ln(-4.4 + i * 1.9, -1.2, -4.4 + i * 1.9, 0, 0.6, mix(P.dark, P.white, 0.3))) + ln(-5.2, -2, 6.2, -2, 0.6, GOLD)
        + path('M-5.2 -11Q-2.8 -13 -0.2 -11.6L-0.3 -10.2Q-2.8 -11.4 -5.1 -9.8Z', P.woodDark, { sw: 0.8 })
        + path('M-0.4 -10.4L0.8 -9.4L0 -8.4L1.4 -7.4L0.6 -6.4L2 -5.6', 'none', { sw: 0.7, stroke: P.woodDark }) + rep(4, i => circle(-0.4 + i * 0.6, -10 + i * 1.4, 0.3, GOLD, { sw: 0.4 }))
        + stitch('M1 -4.8Q3.6 -4.6 5.6 -2.8', dk(c, 0.45)) + stitch('M-4.4 -7.4L-0.2 -7.6', dk(c, 0.45));
      return mv(-2.8, -0.6, one()) + mv(1.8, 0, one());
    },
  },
  'rain-boots': {
    w: 15, h: 22, grip: [-3, -20], label: 'Rain boots',
    draw: o => {
      const c = C(o, P.green), one = () => path('M-4.6 -1.6L-5 -20Q-2.4 -20.8 0.4 -20L0.2 -6.4Q0.8 -4.4 3.6 -3.6Q5.8 -3 5.8 -1.6Z', c)
        + rect(-5.2, -2.4, 11.4, 2.4, dk(c, 0.45), { rx: 0.6 }) + rep(5, i => ln(-4 + i * 2.2, -1, -3.4 + i * 2.2, 0, 0.6, P.white, 0.4))
        + rect(-5.2, -21, 5.8, 1.8, dk(c, 0.2), { rx: 0.5 }) + rect(-0.4, -22, 1.4, 2.6, dk(c, 0.2), { rx: 0.5, sw: 0.8 })
        + ln(-3.7, -18, -3.9, -4, 1.1, P.white, 0.5) + path('M1 -4.4Q3 -3.8 4.6 -2.8', 'none', { sw: 0.9, stroke: P.white, op: 0.5 });
      return mv(-2.6, -0.4, one()) + mv(1.8, 0, one());
    },
  },
  cleats: {
    w: 15, h: 7, grip: [-3, -5], label: 'Soccer cleats',
    draw: o => {
      const c = C(o, P.dark), one = () => rep(5, i => poly([[-4.4 + i * 2.2, -1], [-3.4 + i * 2.2, -1], [-3.6 + i * 2.2, 0], [-4.2 + i * 2.2, 0]], P.white, { sw: 0.6 }))
        + path('M-5 -1.8L-5 -5.4Q-4.4 -6.6 -3 -6L-1.2 -5.2Q1.4 -4.2 4 -3.6Q5.8 -3.2 5.8 -1.8Z', c)
        + rect(-5.2, -2, 11, 1.1, P.yellow, { rx: 0.5, sw: 0.9 }) + path('M-5 -5.4Q-4.4 -6.6 -3 -6L-3.4 -2L-5 -2Z', P.yellow, { sw: 0.8 })
        + path('M-2.6 -2.4Q0 -4.6 3.6 -3.2', 'none', { sw: 1.2, stroke: P.yellow }) + rep(4, i => ln(-1.8 + i * 0.9, -5.2 + i * 0.4, -1 + i * 0.9, -4.4 + i * 0.3, 0.6, P.white));
      return mv(-2.6, -0.6, one()) + mv(1.8, 0, one());
    },
  },
  'flip-flops': {
    w: 13, h: 15, grip: [0, -8], label: 'Flip-flops',
    draw: o => {
      const c = C(o, P.blue), one = () => path('M0 -15Q3.1 -15 3.1 -11.4Q3.1 -9 2.4 -7Q2.1 -5 2.8 -2.6Q3 0 0 0Q-3 0 -2.8 -2.6Q-2.3 -5 -2.7 -7.2Q-3.3 -9 -3.1 -11.4Q-3.1 -15 0 -15Z', P.yellow)
        + path('M0 -14.2Q2.3 -14.2 2.3 -11.4Q2.3 -9 1.7 -7Q1.4 -5 2 -2.6Q2.2 -0.8 0 -0.8Q-2.2 -0.8 -2 -2.6Q-1.6 -5 -1.9 -7.2Q-2.5 -9 -2.3 -11.4Q-2.3 -14.2 0 -14.2Z', lt(P.yellow, 0.4), { sw: 0 })
        + capsule([[-2.8, -8.2], [-0.2, -12.4], [2.6, -8.4]], 0.9, c) + circle(-0.2, -12.4, 0.65, dk(c, 0.2), { sw: 0.7 });
      return mv(-3.3, 0, rot(-6, 0, 0, one())) + mv(3.3, 0, rot(6, 0, 0, flipX(one())));
    },
  },
  loafers: {
    w: 15, h: 6, grip: [-3, -4], label: 'Loafers',
    draw: o => {
      const c = C(o, P.woodDark), one = () => path('M-5 -1L-5 -3.8Q-4.6 -4.6 -3.6 -4.4Q-1 -4 1.4 -3.9Q4.6 -3.4 5.6 -1.6Q5.8 -1 5.4 -0.8Z', c)
        + rect(-5.1, -1.2, 10.8, 1.2, dk(c, 0.45), { rx: 0.4, sw: 0.9 }) + rect(-5.1, -1.8, 2.6, 1.8, dk(c, 0.3), { sw: 0.8, rx: 0.2 })
        + path('M-4.6 -4.1Q-2 -3.4 0.4 -3.8', 'none', { sw: 0.8 }) + path('M0.2 -3.8Q1.4 -1.8 4.8 -2.4', 'none', { sw: 0.6 }) + poly([[-0.4, -3.8], [1.8, -3.7], [2.2, -2.7], [-0.2, -2.8]], dk(c, 0.15), { sw: 0.7 })
        + rect(0.3, -3.5, 1.2, 0.4, dk(c, 0.5), { sw: 0, rx: 0.2 }) + path('M2.6 -3.4Q4.4 -2.8 5.2 -1.8', 'none', { sw: 0.7, stroke: P.white, op: 0.4 });
      return mv(-2.6, -0.6, one()) + mv(1.8, 0, one());
    },
  },
  'high-tops': {
    w: 15, h: 11, grip: [-3, -9], label: 'High-top sneakers',
    draw: o => {
      const c = C(o, P.dark), one = () => path('M-4.8 -1.4L-4.8 -9.4Q-3 -10.2 -1.2 -9.6L-0.6 -4.6Q1.6 -3.4 4.4 -2.8Q5.8 -2.4 5.8 -1.4Z', c)
        + rect(-5.1, -1.8, 11.2, 1.8, P.white, { rx: 0.6 }) + ln(-4.6, -0.9, 5.6, -0.9, 0.6, P.red) + path('M2.6 -1.8Q3.2 -3.4 4.8 -2.8Q5.8 -2.4 5.8 -1.8Z', P.white, { sw: 0.8 })
        + circle(-3.2, -6.8, 1.1, P.white, { sw: 0.6 }) + circle(-3.2, -6.8, 0.45, P.red, { sw: 0 })
        + rep(5, i => ln(-1.5 + i * 0.4, -8.8 + i * 1.05, -0.4 + i * 0.5, -8.2 + i * 1.05, 0.7, P.white)) + rect(-2.2, -10.4, 1.2, 1.2, c, { sw: 0.7, rx: 0.3 });
      return mv(-2.6, -0.5, one()) + mv(1.8, 0, one());
    },
  },
  'dress-shoes': {
    w: 15, h: 6.4, grip: [-3, -4], label: 'Dress shoes',
    draw: o => {
      const c = C(o, mix(P.dark, INK, 0.45)), one = () => path('M-5 -1L-5 -4.4Q-4.6 -5 -3.8 -4.8Q-1.4 -4.6 0.4 -4.6Q3 -4 5.2 -2.4Q5.8 -1.8 5.6 -1Z', c)
        + rect(-5.1, -1.1, 10.9, 1.1, P.woodDark, { rx: 0.3, sw: 0.8 }) + rect(-5.1, -1.7, 2.6, 1.7, P.woodDark, { sw: 0.8, rx: 0.2 })
        + path('M-1.2 -4.6Q-0.6 -2.6 -2.4 -1.2M2.6 -3.4Q3.4 -2.2 3 -1.2', 'none', { sw: 0.6, stroke: P.gray }) + rep(3, i => ln(-0.8 + i * 0.5, -4.6, -0.2 + i * 0.5, -3.9, 0.5, P.gray))
        + path('M3.4 -3.3Q4.6 -2.6 5 -2', 'none', { sw: 0.9, stroke: P.white, op: 0.6 }) + path('M-4.4 -3.8Q-3 -3.6 -2 -3.8', 'none', { sw: 0.7, stroke: P.white, op: 0.4 });
      return mv(-2.6, -0.6, one()) + mv(1.8, 0, one());
    },
  },

  // ---- bags --------------------------------------------------------------------------
  handbag: {
    w: 18, h: 20, grip: [0, -19.4], label: 'Handbag',
    draw: o => {
      const c = C(o, P.brick);
      return capsule(arc(0, -11, 4.8, 8.2, 180, 360, 12), 1, dk(c, 0.2)) + [-4.8, 4.8].map(x => circle(x, -11.4, 0.8, 'none', { sw: 1.1, stroke: GOLD })).join('')
        + path('M-8.6 -0.8Q-8.6 0 -7.6 0L7.6 0Q8.6 0 8.6 -0.8L7.6 -11Q7.6 -11.6 7 -11.6L-7 -11.6Q-7.6 -11.6 -7.6 -11Z', c)
        + path('M-7.6 -11Q-7.6 -11.6 -7 -11.6L7 -11.6Q7.6 -11.6 7.6 -11L7.9 -6.6Q0 -4.6 -7.9 -6.6Z', dk(c, 0.12), { sw: 1 })
        + rect(-1.2, -6.6, 2.4, 1.8, GOLD, { rx: 0.4, sw: 0.8 }) + stitch('M-7.2 -10.8L7.2 -10.8', lt(c, 0.3)) + stitch('M-8.2 -1L8.2 -1', lt(c, 0.3))
        + ln(-6.6, -9.6, -7.2, -2, 0.9, P.white, 0.3) + [-7.4, 7.4].map(x => circle(x, -0.2, 0.4, GOLD, { sw: 0.4 })).join('');
    },
  },
  crossbody: {
    w: 12, h: 31, grip: [0, -30.4], label: 'Crossbody bag',
    draw: o => {
      const c = C(o, P.teal);
      return capsule([[-4.6, -8.4], [-0.4, -30.4], [0.4, -30.4], [4.6, -8.4]], 0.7, dk(c, 0.3)) + rect(-5.2, -8.8, 1.4, 1.2, STEEL, { sw: 0.6, rx: 0.3 }) + rect(3.8, -8.8, 1.4, 1.2, STEEL, { sw: 0.6, rx: 0.3 })
        + rect(-5.6, -8, 11.2, 8, c, { rx: 1.6 }) + ln(-5, -6.8, 5, -6.8, 0.8, STEEL, 1, '0.4 0.3') + rect(2.8, -7.4, 0.8, 1.6, STEEL, { sw: 0.5, rx: 0.2 })
        + rect(-4, -5.2, 8, 3.8, dk(c, 0.12), { rx: 0.8, sw: 0.9 }) + ln(-3.4, -4.2, 3.4, -4.2, 0.6, STEEL, 1, '0.4 0.3') + stitch('M-5 -0.8L5 -0.8', lt(c, 0.3));
    },
  },
  clutch: {
    w: 15, h: 8, grip: [0, -3.6], label: 'Clutch purse',
    draw: o => {
      const c = C(o, P.plum);
      return rect(-7.4, -7.6, 14.8, 7.6, c, { rx: 0.8 }) + path('M-7.4 -7Q-7.4 -7.6 -6.8 -7.6L6.8 -7.6Q7.4 -7.6 7.4 -7L7.4 -6.4L0 -2.6L-7.4 -6.4Z', dk(c, 0.15), { sw: 1 })
        + circle(0, -2.9, 0.9, GOLD, { sw: 0.8 }) + circle(0, -2.9, 0.35, lt(GOLD, 0.4), { sw: 0 }) + ln(-6.4, -1.2, 6.4, -1.2, 0.5, undefined, 0.3)
        + path('M-5.6 -6.6L-1.8 -4.6', 'none', { sw: 0.8, stroke: P.white, op: 0.35 });
    },
  },
  duffel: {
    w: 30, h: 22, grip: [0, -21.4], label: 'Duffel bag',
    draw: o => {
      const c = C(o, P.navy), trim = P.woodDark;
      return capsule([[-12, -12], [-6, -23], [6, -23], [12, -12]], 0.6, dk(c, 0.3))
        + rect(-14.6, -15.6, 29.2, 15.6, c, { rx: 6.4 }) + ellipse(-12.4, -7.8, 2.6, 7, dk(c, 0.25), { sw: 1 }) + ellipse(12.4, -7.8, 2.6, 7, dk(c, 0.25), { sw: 1 })
        + rect(-10, -1.8, 20, 1.8, trim, { sw: 0.8, rx: 0.5 }) + ln(-9.6, -15.1, 9.6, -15.1, 0.9, STEEL, 1, '0.5 0.4') + rect(6, -15.8, 1.2, 2.6, STEEL, { sw: 0.6, rx: 0.3 })
        + capsule([[-4.4, -11], ...arc(0, -13.8, 4.4, 7.6, 200, 340, 8), [4.4, -11]], 1.2, trim) + rect(-1.8, -22.2, 3.6, 2, trim, { sw: 0.9, rx: 0.5 })
        + rect(-5, -12.4, 1.6, 2.6, trim, { sw: 0.8, rx: 0.3 }) + rect(3.4, -12.4, 1.6, 2.6, trim, { sw: 0.8, rx: 0.3 })
        + stitch('M-11 -2.8Q0 -2 11 -2.8', lt(c, 0.4)) + rect(-12.6, -9.4, 1.4, 3, STEEL, { sw: 0.6, rx: 0.3 });
    },
  },
  'gym-bag': {
    w: 25, h: 19, grip: [0, -18.4], label: 'Gym bag',
    draw: o => {
      const c = C(o, P.dark), a = P.red;
      return capsule([[-4, -12.4], ...arc(0, -12.4, 4, 6, 180, 360, 10), [4, -12.4]], 1.1, a)
        + rect(-12, -12.6, 24, 12.6, c, { rx: 2.4 }) + rect(-12, -4, 24, 4, a, { rx: 1.6 }) + rect(-12, -12.6, 24, 12.6, 'none', { rx: 2.4 })
        + rect(-10.8, -11, 4.6, 6, mix(c, P.gray, 0.4), { rx: 1, sw: 0.9 }) + rep(10, i => circle(-10 + (i % 3) * 1.4 + (Math.floor(i / 3) % 2) * 0.7, -10.2 + Math.floor(i / 3) * 1.5, 0.35, c, { sw: 0 }))
        + ln(-9, -12.1, 9, -12.1, 0.9, STEEL, 1, '0.5 0.4') + rect(3, -12.8, 1.2, 2.6, STEEL, { sw: 0.6, rx: 0.3 }) + capsule([[-1, -8.6], [6, -8.6]], 0.9, mix(c, P.white, 0.25))
        + stitch('M-11.4 -4.6L11.4 -4.6', P.white);
    },
  },
  briefcase: {
    w: 22, h: 18, grip: [0, -17.4], label: 'Briefcase',
    draw: o => {
      const c = C(o, P.woodDark);
      return capsule([[-3.2, -14.8], [-3, -17.4], [3, -17.4], [3.2, -14.8]], 1.2, dk(c, 0.2)) + rect(-4.4, -15.4, 1.6, 1.2, GOLD, { sw: 0.6 }) + rect(2.8, -15.4, 1.6, 1.2, GOLD, { sw: 0.6 })
        + rect(-10.6, -14.6, 21.2, 14.6, c, { rx: 1.2 }) + rect(-10.6, -14.6, 21.2, 3.6, dk(c, 0.12), { rx: 1 }) + ln(-10.6, -11, 10.6, -11, 1)
        + rect(-7.6, -12.4, 2.6, 2.4, GOLD, { rx: 0.4, sw: 0.8 }) + rect(5, -12.4, 2.6, 2.4, GOLD, { rx: 0.4, sw: 0.8 }) + ln(-6.9, -11.2, -5.7, -11.2, 0.5) + ln(5.7, -11.2, 6.9, -11.2, 0.5)
        + stitch('M-9.8 -10L9.8 -10M-9.8 -0.9L9.8 -0.9', lt(c, 0.3)) + ln(-9.4, -9, -9.4, -2, 1, P.white, 0.25)
        + rect(-9.6, -0.5, 1.6, 0.6, GOLD, { sw: 0.5 }) + rect(8, -0.5, 1.6, 0.6, GOLD, { sw: 0.5 });
    },
  },
  'messenger-bag': {
    w: 20, h: 34, grip: [0, -33.4], label: 'Messenger bag',
    draw: o => {
      const c = C(o, P.slate);
      return capsule([[-8.4, -13], [-1.2, -33.4], [1.6, -33.4], [8.4, -13]], 1.4, P.dark) + rect(-2, -27, 3.2, 1.8, STEEL, { sw: 0.7, rx: 0.3 })
        + rect(-9.4, -14.6, 18.8, 14.6, c, { rx: 1.4 }) + path('M-9.6 -14.4Q-9.6 -15 -9 -15L9 -15Q9.6 -15 9.6 -14.4L9.6 -4.4Q9.6 -3.6 8.8 -3.6L-8.8 -3.6Q-9.6 -3.6 -9.6 -4.4Z', dk(c, 0.12))
        + [-4.6, 4.6].map(x => rect(x - 0.9, -11, 1.8, 7.8, P.dark, { sw: 0.8 }) + rect(x - 1.3, -6.8, 2.6, 2, 'none', { sw: 0.8, stroke: STEEL, rx: 0.3 })).join('')
        + stitch('M-8.8 -4.4L8.8 -4.4M-8.8 -14.2L8.8 -14.2', lt(c, 0.3)) + rect(-2, -11.6, 4, 2.2, P.white, { sw: 0.6, rx: 0.3 });
    },
  },
  'fanny-pack': {
    w: 22, h: 9, grip: [0, -4.4], label: 'Fanny pack',
    draw: o => {
      const c = C(o, P.dark), a = P.teal;
      return capsule([[-10.6, -5.4], [-6, -5.8]], 1.2, P.dark) + capsule([[6, -5.8], [10.6, -5.4]], 1.2, P.dark) + rect(-11.2, -6.4, 2.2, 2.2, P.dark, { sw: 0.8, rx: 0.3 })
        + path('M-6.6 -6.6Q0 -8.6 6.6 -6.6Q7.6 -3 5.6 -0.8Q0 0.4 -5.6 -0.8Q-7.6 -3 -6.6 -6.6Z', c) + path('M-6.2 -4.6Q0 -6.2 6.2 -4.6', 'none', { sw: 0.9, stroke: STEEL, dash: '0.5 0.4' })
        + rect(4.4, -5.6, 0.8, 1.8, STEEL, { sw: 0.5, rx: 0.2 }) + path('M-5.6 -3.6Q0 -4.8 5.6 -3.6Q5.4 -1.6 4.6 -1.2Q0 -0.4 -4.6 -1.2Q-5.4 -1.6 -5.6 -3.6Z', a, { sw: 0.9 })
        + ln(-3.8, -2.4, 3.6, -2.4, 0.7, STEEL, 1, '0.4 0.3');
    },
  },
  'reusable-bag': {
    w: 18, h: 31, grip: [0, -30.4], label: 'Reusable shopping bag',
    draw: o => {
      const c = C(o, P.blue), b = dk(c, 0.3);
      return capsule(arc(0.8, -16.6, 4.6, 12.6, 180, 360, 14), 1, dk(b, 0.3)) + capsule(arc(-0.4, -16.6, 4.6, 13.4, 180, 360, 14), 1, b)
        + rect(-8.4, -17, 16.8, 17, c, { rx: 0.4 }) + rect(-8.4, -17, 16.8, 1.4, b, { sw: 0.8 }) + rep(9, i => ln(-8 + i * 2, -15.4, -8 + i * 2, -0.4, 0.4, P.white, 0.25))
        + rect(-8.4, -1.4, 16.8, 1.4, b, { sw: 0.8 }) + ln(-8.4, -17, -8.4, 0, 1.2, b) + ln(8.4, -17, 8.4, 0, 1.2, b)
        + path('M-8.4 -9L-6.6 -11L-6.6 -2.4', 'none', { sw: 0.5, op: 0.45 }) + circle(0, -8.4, 3, P.white, { sw: 0.8, op: 0.9 }) + path('M-1.4 -8.4Q0 -11 1.4 -8.4Q0 -6.2 -1.4 -8.4Z', P.green, { sw: 0.5 });
    },
  },
  'plastic-bag': {
    w: 14, h: 22, grip: [0, -21.4], label: 'Black plastic bag',
    draw: o => {
      const c = C(o, mix(P.dark, INK, 0.3));
      return capsule([[-5, -14.6], ...arc(-2.8, -16, 2.2, 5.4, 190, 350, 8), [-0.8, -14.4]], 1.1, c) + capsule([[0.8, -14.4], ...arc(2.8, -16, 2.2, 5.4, 190, 350, 8), [5, -14.6]], 1.1, c)
        + path('M-5.6 -15Q-7.6 -8 -6.4 -1.4Q-6 0 -4 0L4 0Q6.4 0 6.6 -1.4Q7.6 -8 5.6 -15Q0 -13.6 -5.6 -15Z', c)
        + path('M-4 -12Q-2 -7 -4.6 -2M2 -13Q3.6 -9 1.4 -5M4.6 -6Q2.6 -3 4 -1M-1 -4Q0 -2 -2 -0.6', 'none', { sw: 0.7, stroke: P.gray, op: 0.7 })
        + path('M-5.4 -10Q-5.8 -6 -5 -3', 'none', { sw: 1.2, stroke: P.white, op: 0.4 }) + path('M3 -13.6Q4.6 -10.8 4.2 -8', 'none', { sw: 1, stroke: P.white, op: 0.3 });
    },
  },
  'paper-bag': {
    w: 18, h: 30, grip: [0, -29.4], label: 'Paper shopping bag',
    draw: o => {
      const c = C(o, mix(P.wood, P.sand, 0.55));
      return capsule([[-3.4, -20.6], ...arc(0, -20.6, 3.4, 8.6, 180, 360, 10), [3.4, -20.6]], 0.7, mix(c, P.woodDark, 0.4))
        + rect(-8.4, -21.6, 16.8, 21.6, c, { rx: 0.2 }) + rect(-8.4, -21.6, 16.8, 2.4, mix(c, P.white, 0.2), { sw: 0.8 })
        + path('M-8.4 -19.2L-6.6 -15L-8.4 0M8.4 -19.2L6.6 -15L8.4 0', 'none', { sw: 0.5, op: 0.45 }) + ln(-8.4, -3, 8.4, -3, 0.5, undefined, 0.4)
        + [-3.4, 3.4].map(x => circle(x, -20.6, 0.5, INK, { sw: 0 })).join('') + rect(-4.4, -13.6, 8.8, 5.2, P.white, { sw: 0.7 }) + rect(-3.6, -12.8, 7.2, 3.6, P.red, { sw: 0 }) + ln(-3, -11, 3, -11, 0.6, P.white);
    },
  },
  'rolling-backpack': {
    w: 18, h: 52, grip: [0, -51.4], ground: true, label: 'Rolling backpack',
    draw: o => {
      const c = C(o, P.plum);
      return capsule([[-3, -24], [-3, -50.4]], 0.7, STEEL) + capsule([[3, -24], [3, -50.4]], 0.7, STEEL) + capsule([[-4, -51], [4, -51]], 1.6, P.dark)
        + circle(-5, -2.2, 2.2, P.dark, { sw: 1 }) + circle(5, -2.2, 2.2, P.dark, { sw: 1 }) + circle(-5, -2.2, 0.7, P.gray, { sw: 0 }) + circle(5, -2.2, 0.7, P.gray, { sw: 0 })
        + rect(-7.6, -26, 15.2, 23, c, { rx: 4.6 }) + rect(-7.6, -6, 15.2, 3, P.dark, { rx: 1.4, sw: 1 })
        + path('M-6 -16Q-6 -23.6 0 -23.6Q6 -23.6 6 -16', 'none', { sw: 0.8, dash: '0.7 0.5', stroke: P.gray })
        + rect(-5, -14.4, 10, 7.6, lt(c, 0.2), { rx: 1.6, sw: 1.1 }) + ln(-4, -12.4, 4, -12.4, 0.8, P.gray) + circle(2.8, -10, 1.3, P.yellow, { sw: 0.7 }) + path('M2.8 -11.1L3.1 -10.3L3.9 -10.2L3.3 -9.7L3.5 -8.9L2.8 -9.3L2.1 -8.9L2.3 -9.7L1.7 -10.2L2.5 -10.3Z', P.white, { sw: 0.3 })
        + capsule(arc(0, -25.6, 1.8, 1.8, 180, 360, 6), 0.7, P.dark);
    },
  },

  // ---- wallets and cards -------------------------------------------------------------
  'card-holder': {
    w: 6.4, h: 4.6, grip: [0, -2], label: 'Card holder',
    draw: o => {
      const c = C(o, P.dark);
      return rect(-2.4, -4.6, 4.6, 2, P.blue, { sw: 0.6, rx: 0.2 }) + rect(-2, -4.2, 4.6, 1.6, P.white, { sw: 0.6, rx: 0.2 })
        + rect(-3.2, -3.6, 6.4, 3.6, c, { rx: 0.5 }) + path('M-3.2 -3Q0 -1.8 3.2 -3', 'none', { sw: 0.6, stroke: lt(c, 0.4) }) + stitch('M-2.8 -0.4L2.8 -0.4M-2.8 -3.3L-2.8 -0.4M2.8 -3.3L2.8 -0.4', lt(c, 0.4));
    },
  },
  'id-card': {
    w: 5.6, h: 3.6, grip: [0, -1.2], label: 'ID card',
    draw: o => {
      const c = C(o, P.blue);
      return rect(-2.8, -3.6, 5.6, 3.6, P.white, { rx: 0.3, sw: 1 }) + rect(-2.8, -3.6, 5.6, 0.8, c, { sw: 0, rx: 0.2 }) + rect(-2.4, -2.5, 1.7, 2.1, P.sky, { sw: 0.5 })
        + circle(-1.55, -1.85, 0.42, SKIN[2], { sw: 0.35 }) + path('M-2.3 -0.45Q-1.55 -1.6 -0.8 -0.45Z', P.dark, { sw: 0.35 })
        + ln(-0.2, -2.2, 2.2, -2.2, 0.5) + ln(-0.2, -1.6, 1.6, -1.6, 0.4) + ln(-0.2, -1.05, 2, -1.05, 0.4) + circle(1.8, -0.55, 0.3, P.mustard, { sw: 0.3 }) + rect(-2.8, -3.6, 5.6, 3.6, 'none', { rx: 0.3, sw: 1 });
    },
  },
  'coin-purse': {
    w: 6.6, h: 7, grip: [0, -5.6], label: 'Coin purse',
    draw: o => {
      const c = C(o, P.red);
      return path('M-3 -4.6Q-3.6 -2 -2.6 -0.6Q-1.6 0 0 0Q1.6 0 2.6 -0.6Q3.6 -2 3 -4.6Z', c) + capsule(arc(0, -3.8, 3.3, 1.6, 200, 340, 10), 0.45, GOLD) + circle(-0.5, -6.1, 0.55, GOLD, { sw: 0.6 }) + circle(0.5, -6.1, 0.55, GOLD, { sw: 0.6 })
        + rep(5, i => circle(-1.8 + i * 0.9, -2.8 + (i % 2) * 0.8, 0.22, lt(c, 0.5), { sw: 0 })) + path('M-2.2 -3.8Q-2.6 -2.4 -2 -1.4', 'none', { sw: 0.6, stroke: P.white, op: 0.4 });
    },
  },
  'money-clip': {
    w: 8, h: 4, grip: [0, -1.8], label: 'Money clip',
    draw: o => rect(-3.8, -3.6, 7.6, 3.4, P.sage, { rx: 0.2, sw: 0.8 }) + rect(-3.6, -3.4, 7.6, 3.4, P.sage, { rx: 0.2, sw: 0.8 }) + ln(-3, -1.6, 3, -1.6, 0.4, undefined, 0.4)
      + ellipse(1.2, -1.7, 0.8, 0.9, lt(P.sage, 0.5), { sw: 0.5 }) + text(-2.7, -2.4, '10', { size: 0.8 })
      + path('M-4 -2.4L-4.6 -2.4Q-5 -2.4 -5 -2Q-5 -1.5 -4.6 -1.5L0.6 -1.5', 'none', { sw: 0.5 }) + rect(-4.2, -2.6, 4.4, 1.2, C(o, STEEL), { rx: 0.5, sw: 0.7 })
      + ln(-3.6, -2.3, -0.6, -2.3, 0.4, P.white, 0.8),
  },

  // ---- jewellery and accessories -------------------------------------------------------
  watch: {
    w: 4.6, h: 10, grip: [0, -5], label: 'Wristwatch',
    draw: o => {
      const c = C(o, P.woodDark);
      return rect(-1.3, -10, 2.6, 10, c, { rx: 0.5 }) + rep(3, i => circle(0, -2.2 + i * -1.1 + 0, 0.22, INK, { sw: 0 })) + rect(-1.6, -9.6, 3.2, 1, 'none', { sw: 0.7, stroke: STEEL, rx: 0.2 })
        + rect(2.1, -5.4, 0.6, 0.8, STEEL, { sw: 0.5 }) + circle(0, -5, 2.3, STEEL, { sw: 1 }) + circle(0, -5, 1.75, P.white, { sw: 0.6 })
        + rep(12, i => { const a = i * 30 * Math.PI / 180; return ln(Math.cos(a) * 1.45, -5 + Math.sin(a) * 1.45, Math.cos(a) * 1.65, -5 + Math.sin(a) * 1.65, i % 3 ? 0.25 : 0.5); })
        + ln(0, -5, 0, -6.2, 0.5) + ln(0, -5, 0.9, -4.6, 0.5) + circle(0, -5, 0.18, INK, { sw: 0 });
    },
  },
  earrings: {
    w: 6, h: 6, grip: [0, -5], label: 'Earrings',
    draw: o => {
      const c = C(o, P.teal), one = () => capsule([[0, -4.4], [0.7, -4.8], [0.8, -5.6], [0.2, -6], [-0.3, -5.6]], 0.2, GOLD) + circle(0, -3.9, 0.5, GOLD, { sw: 0.4 })
        + path('M0 -3.4L1.1 -1.4L0 0L-1.1 -1.4Z', c, { sw: 0.6 }) + path('M0 -3L0.4 -1.6', 'none', { sw: 0.4, stroke: P.white, op: 0.7 });
      return mv(-1.6, 0, one()) + mv(1.6, 0, one());
    },
  },
  'chain-necklace': {
    w: 10, h: 15, grip: [0, -14.4], label: 'Chain necklace',
    draw: o => {
      const c = C(o, GOLD), pts = arc(0, -13.4, 4.2, 10, 180, 360 + 180, 36).filter(([, y]) => y > -14.4);
      return capsule(pts, 0.35, c) + pts.map(([x, y], i) => i % 2 ? ln(x - 0.2, y, x + 0.2, y, 0.5, undefined, 0.6) : '').join('')
        + capsule(arc(0, -2.4, 0.4, 0.4, 0, 360, 10), 0.2, c) + circle(0, -1.2, 1.2, c, { sw: 0.7 }) + circle(0, -1.2, 0.7, 'none', { sw: 0.35 }) + ln(-0.4, -1.6, -0.1, -1.9, 0.4, P.white);
    },
  },
  'ring-box': {
    w: 5, h: 5.6, grip: [0, -1.2], label: 'Ring box',
    draw: o => {
      const c = C(o, P.navy);
      return poly([[-2.3, -2.4], [2.3, -2.4], [2.5, -5.4], [-2.5, -5.4]], dk(c, 0.15)) + poly([[-1.9, -2.6], [1.9, -2.6], [2.05, -5], [-2.05, -5]], P.cream, { sw: 0.5 })
        + rect(-2.4, -2.6, 4.8, 2.6, c, { rx: 0.3 }) + rect(-2, -2.6, 4, 1.1, P.cream, { sw: 0.5, rx: 0.2 }) + ln(-1.6, -1.95, 1.6, -1.95, 0.4, undefined, 0.6)
        + capsule(arc(0, -2.4, 0.9, 1, 180, 360, 10), 0.3, GOLD) + path('M-0.5 -3.5L0 -4.2L0.5 -3.5L0 -3.2Z', P.white, { sw: 0.4 })
        + ln(-2.2, -0.5, 2.2, -0.5, 0.4, P.white, 0.25);
    },
  },
  sunglasses: {
    w: 10.4, h: 4.4, grip: [0, -3], label: 'Sunglasses',
    draw: o => {
      const c = C(o, mix(P.dark, INK, 0.3)), lens = 'M-0.6 -3.9L-4.4 -3.9Q-5 -3.8 -4.9 -3Q-4.6 -0.4 -2.6 -0.4Q-0.8 -0.6 -0.6 -2.6Z';
      return ln(-4.6, -1.4, 4.6, -1.2, 0.9, undefined, 0.4) + path(lens, c, { sw: 1.2 }) + flipX(path(lens, c, { sw: 1.2 }))
        + ln(-0.6, -3.7, 0.6, -3.7, 0.9, GOLD) + path('M-0.6 -2.8Q0 -3.3 0.6 -2.8', 'none', { sw: 0.6, stroke: GOLD }) + ln(-4.9, -3.8, -5.2, -3.9, 1.1) + ln(4.9, -3.8, 5.2, -3.9, 1.1)
        + path('M-3.9 -3.2L-2.6 -1.2', 'none', { sw: 0.8, stroke: P.white, op: 0.45 }) + path('M1.6 -3.2L2.6 -1.6', 'none', { sw: 0.8, stroke: P.white, op: 0.45 });
    },
  },
  'glasses-case': {
    w: 9.6, h: 6.4, grip: [0, -1.4], label: 'Glasses case',
    draw: o => {
      const c = C(o, P.teal);
      return path('M-4.6 -2.8Q-4.4 -6.2 -1 -6.4L1 -6.4Q4.4 -6.2 4.6 -2.8Z', dk(c, 0.2)) + path('M-3.9 -2.8Q-3.7 -5.4 -1 -5.6L1 -5.6Q3.7 -5.4 3.9 -2.8Z', P.cream, { sw: 0.5 })
        + ellipse(-1.8, -3, 1.6, 1.2, mix(P.sky, P.white, 0.5), { sw: 1 }) + ellipse(1.8, -3, 1.6, 1.2, mix(P.sky, P.white, 0.5), { sw: 1 }) + path('M-0.3 -3.2Q0 -3.6 0.3 -3.2', 'none', { sw: 0.7 })
        + path('M-4.6 -2.8L4.6 -2.8Q4.6 0 1.4 0L-1.4 0Q-4.6 0 -4.6 -2.8Z', c) + stitch('M-4 -2.2L4 -2.2', lt(c, 0.4)) + ln(-3.4, -1.2, -1.4, -0.8, 0.7, P.white, 0.35);
    },
  },
  'hair-clip': {
    w: 6.4, h: 5.4, grip: [0, -1], label: 'Claw hair clip',
    draw: o => {
      const c = C(o, P.wood), tooth = (x, col) => capsule([[x, -1.2], [x * 1.15, -3.4], [x * 0.45, -5]], 0.55, col);
      return rep(4, i => tooth(-2.25 + i * 1.5, dk(c, 0.2))) + rep(4, i => tooth(-1.5 + i * 1.5 + 0.01, c))
        + rect(-3, -1.6, 6, 1.6, c, { rx: 0.8 }) + circle(-1.6, -0.8, 0.4, dk(c, 0.5), { sw: 0 }) + circle(1.2, -0.9, 0.5, dk(c, 0.5), { sw: 0 }) + circle(2.4, -0.6, 0.3, dk(c, 0.5), { sw: 0 })
        + rect(-3, -1.6, 6, 1.6, 'none', { rx: 0.8 });
    },
  },
  scrunchie: {
    w: 6, h: 5.6, grip: [0, -2.8], label: 'Scrunchie',
    draw: o => {
      const c = C(o, P.rose);
      return arc(0, -2.8, 2, 1.85, 0, 360, 12).slice(1).map(([x, y], i) => ellipse(x, y, 1.2, 1.1, i % 2 ? c : dk(c, 0.08), { sw: 0.7 })).join('')
        + ellipse(0, -2.8, 1, 0.9, P.cream, { sw: 0.7 }) + arc(0, -2.8, 2, 1.85, 15, 375, 12).slice(1).map(([x, y]) => ln(x * 0.85, -2.8 + (y + 2.8) * 0.85, x * 1.2, -2.8 + (y + 2.8) * 1.2, 0.4, undefined, 0.4)).join('');
    },
  },
  tie: {
    w: 7, h: 30, grip: [0, -29], label: 'Necktie, knotted',
    draw: o => {
      const c = C(o, P.red), d = dk(c, 0.3);
      return capsule([[-1, -21.8], [-3.2, -25.4], ...arc(0, -25.4, 3.2, 3.6, 180, 360, 10), [1, -21.8]], 0.9, d) + path('M-1.3 -21.6L1.3 -21.6L0.8 -19.6L-0.8 -19.6Z', c, { sw: 0.9 })
        + path('M-0.8 -19.6L0.8 -19.6L3.2 -3Q3.3 -1.6 0 0Q-3.3 -1.6 -3.2 -3Z', c) + rep(6, i => { const hw = y => 0.8 + (y + 19.6) / 16.6 * 2.4 - 0.1, y1 = -15.4 + i * 2.4, y2 = y1 - 2.2; return poly([[-hw(y1), y1], [hw(y2), y2], [hw(y2 + 0.9), y2 + 0.9], [-hw(y1 + 0.9), y1 + 0.9]], P.navy, { sw: 0 }); })
        + path('M-0.8 -19.6L0.8 -19.6L3.2 -3Q3.3 -1.6 0 0Q-3.3 -1.6 -3.2 -3Z', 'none') + path('M-0.6 -19Q0 -17.4 0.2 -15', 'none', { sw: 0.5, op: 0.5 });
    },
  },
  'bow-tie': {
    w: 8, h: 4, grip: [0, -2], label: 'Bow tie',
    draw: o => {
      const c = C(o, P.navy), wing = 'M-0.6 -2Q-2 -3.6 -3.6 -3.8Q-4.2 -2 -3.6 -0.2Q-2 -0.4 -0.6 -2Z';
      return path(wing, c) + flipX(path(wing, c)) + path('M-1.2 -2.6L-3 -3.1M-1.2 -1.4L-3 -0.9', 'none', { sw: 0.5, op: 0.5 }) + path('M1.2 -2.6L3 -3.1M1.2 -1.4L3 -0.9', 'none', { sw: 0.5, op: 0.5 })
        + [[-2.6, -2.6], [-2.8, -1.4], [-1.6, -2], [2.6, -2.6], [2.8, -1.4], [1.6, -2]].map(([x, y]) => circle(x, y, 0.25, P.white, { sw: 0 })).join('')
        + rect(-0.75, -2.8, 1.5, 1.6, dk(c, 0.15), { rx: 0.4, sw: 0.8 });
    },
  },
  belt: {
    w: 9, h: 9, grip: [0, -8.4], label: 'Rolled belt',
    draw: o => {
      const c = C(o, P.woodDark), sp = Array.from({ length: 49 }, (_, i) => { const t = i / 48 * 2.6 * Math.PI, r = 3.8 - t / (2 * Math.PI) * 1.2; return [+(Math.cos(t - Math.PI / 2) * r).toFixed(2), +(-4.2 + Math.sin(t - Math.PI / 2) * r).toFixed(2)]; });
      return capsule(sp, 1.1, c) + circle(0, -4.2, 0.9, dk(c, 0.3), { sw: 0.6 }) + rect(-1.9, -9.4, 3.8, 2.6, GOLD, { sw: 1, rx: 0.5 }) + rect(-1.2, -8.8, 2.4, 1.4, c, { sw: 0.7 }) + ln(0, -9.2, 0, -7.4, 0.9, STEEL) + rep(3, i => circle(-3.3 + i * 0.6, -6 + i * 0.6, 0.18, INK, { sw: 0 }));
    },
  },
  bangles: {
    w: 6, h: 5, grip: [0, -2.4], label: 'Stack of bangles',
    draw: o => rep(5, i => capsule(arc(0, -0.9 - i * 0.85, 2.6, 0.75, 0, 360, 28), 0.45, [C(o, GOLD), P.red, GOLD, P.teal, GOLD][i])),
  },

  // ---- beauty and grooming -----------------------------------------------------------
  lipstick: {
    w: 4.6, h: 7.4, grip: [0, -2.4], label: 'Lipstick',
    draw: o => {
      const c = C(o, P.red);
      return rect(1.1, -4.4, 1.9, 4.4, P.dark, { rx: 0.3, sw: 0.9 }) + ln(1.5, -4, 1.5, -0.6, 0.5, P.white, 0.4)
        + path('M-1.8 -5.6L-1.8 -6.6L-0.6 -7.4L-0.6 -5.6Z', c, { sw: 0.8 }) + rect(-1.9, -5.8, 1.4, 0.6, GOLD, { sw: 0.5 })
        + rect(-2.2, -5.3, 2, 5.3, P.dark, { rx: 0.3, sw: 0.9 }) + rect(-2.2, -5.3, 2, 1.2, GOLD, { sw: 0.6 }) + ln(-1.8, -3.6, -1.8, -0.6, 0.5, P.white, 0.4);
    },
  },
  'compact-mirror': {
    w: 6, h: 7, grip: [0, -1], label: 'Compact mirror',
    draw: o => {
      const c = C(o, GOLD);
      return ellipse(0, -4.6, 2.7, 2.6, c, { sw: 1 }) + ellipse(0, -4.6, 2.1, 2, mix(P.sky, P.white, 0.4), { sw: 0.5 }) + path('M-1 -5.8L0.4 -3.6M0 -6.2L0.8 -5', 'none', { sw: 0.5, stroke: P.white })
        + ellipse(0, -1.2, 2.8, 1.2, c, { sw: 1 }) + ellipse(0, -1.4, 2.1, 0.8, P.pink, { sw: 0.5 }) + ellipse(0, -1.2, 2.8, 1.2, 'none', { sw: 0.4, op: 0 }) + rect(-2.8, -1.2, 5.6, 1.2, c, { sw: 0 })
        + path('M-2.8 -1.2Q-2.8 0 0 0Q2.8 0 2.8 -1.2', 'none', { sw: 1 }) + rect(-0.5, -2.4, 1, 0.6, c, { sw: 0.5 });
    },
  },
  'makeup-bag': {
    w: 12, h: 10, grip: [0, -7], label: 'Makeup bag',
    draw: o => {
      const c = C(o, P.pink);
      return capsule([[1.2, -6], [3.4, -9.6]], 0.6, P.dark) + path('M3.1 -9.4L3.4 -11L4.6 -10.6Q4.4 -9.4 3.6 -9.1Z', P.sand, { sw: 0.6 }) + rect(-2, -9.4, 1.4, 3, P.red, { sw: 0.6, rx: 0.3 }) + rect(-2.1, -10.2, 1.6, 0.9, GOLD, { sw: 0.5 })
        + path('M-5.6 -6.6Q0 -7.4 5.6 -6.6L6 -0.8Q6 0 5 0L-5 0Q-6 0 -6 -0.8Z', c) + ln(-5.4, -6.4, 5.4, -6.4, 0.8, GOLD, 1, '0.4 0.3') + capsule([[4.4, -6.6], [5.2, -4.6]], 0.4, GOLD)
        + rep(6, i => circle(-4 + i * 1.6, -2.8 - (i % 2) * 1.2, 0.35, P.white, { sw: 0 })) + stitch('M-5.6 -0.8L5.6 -0.8', dk(c, 0.3));
    },
  },
  'nail-polish': {
    w: 3, h: 5.4, grip: [0, -1.4], label: 'Nail polish',
    draw: o => {
      const c = C(o, P.red);
      return rect(-0.55, -5.4, 1.1, 2.8, P.dark, { rx: 0.25, sw: 0.8 }) + rect(-1.4, -2.8, 2.8, 2.8, mix(c, P.white, 0.2), { rx: 0.4, sw: 0.9 }) + rect(-1.1, -2.4, 2.2, 2.1, c, { rx: 0.3, sw: 0 })
        + ln(-0.8, -2.2, -0.8, -0.6, 0.5, P.white, 0.7) + rect(-1.4, -2.8, 2.8, 2.8, 'none', { rx: 0.4, sw: 0.9 });
    },
  },
  perfume: {
    w: 7.6, h: 7, grip: [-0.6, -3], label: 'Perfume bottle',
    draw: o => {
      const c = C(o, P.rose), gl = mix(P.pink, P.white, 0.4);
      return capsule([[0.4, -5.8], [2.4, -6], [3.4, -4.6]], 0.25, P.dark) + ellipse(3.6, -3.3, 1.2, 1.4, P.plum, { sw: 0.8 }) + capsule([[3.6, -1.9], [3.7, -0.6]], 0.25, GOLD) + capsule([[3.4, -1.9], [3.1, -0.7]], 0.25, GOLD)
        + rect(-1.5, -6.4, 2, 1.2, GOLD, { sw: 0.7, rx: 0.2 }) + path('M-3 -5.2L1.8 -5.2L2.4 -1Q2.4 0 1.4 0L-2.6 0Q-3.6 0 -3.6 -1Z', gl)
        + path('M-2.6 -4L1.4 -4L1.8 -1Q1.8 -0.6 1.2 -0.6L-2.2 -0.6Q-2.8 -0.6 -2.9 -1Z', c, { sw: 0 }) + path('M-3 -5.2L1.8 -5.2L2.4 -1Q2.4 0 1.4 0L-2.6 0Q-3.6 0 -3.6 -1Z', 'none')
        + ln(-2.6, -4.6, -3, -1.2, 0.6, P.white, 0.8);
    },
  },
  cologne: {
    w: 3.6, h: 8, grip: [0, -3], label: 'Cologne',
    draw: o => {
      const c = C(o, mix(P.teal, P.navy, 0.5));
      return rect(-1.2, -8, 2.4, 2, P.dark, { rx: 0.3, sw: 0.9 }) + rect(-0.6, -6.2, 1.2, 0.6, STEEL, { sw: 0.5 })
        + rect(-1.8, -5.8, 3.6, 5.8, lt(c, 0.25), { rx: 0.4 }) + rect(-1.4, -5.2, 2.8, 4.8, c, { sw: 0, rx: 0.3 }) + rect(-1.1, -3.4, 2.2, 1.4, P.white, { sw: 0.5 })
        + ln(-1.3, -5, -1.3, -0.8, 0.6, P.white, 0.6) + rect(-1.8, -5.8, 3.6, 5.8, 'none', { rx: 0.4 });
    },
  },
  'hair-pick': {
    w: 4.4, h: 11, grip: [0, -2.6], label: 'Hair pick',
    draw: o => {
      const c = C(o, P.dark);
      return rep(6, i => capsule([[-1.75 + i * 0.7, -5], [-1.75 + i * 0.7, -10.6]], 0.3, c)) + rect(-2.2, -5.6, 4.4, 1.4, c, { rx: 0.4, sw: 1 })
        + path('M-1.2 -4.4L1.2 -4.4L1.4 -0.6Q1.4 0 0.8 0L-0.8 0Q-1.4 0 -1.4 -0.6Z', P.red) + rect(-1.3, -2.8, 2.6, 0.8, P.green, { sw: 0.5 }) + rect(-1.3, -3.6, 2.6, 0.8, P.black || P.dark, { sw: 0.5 });
    },
  },
  'hair-dryer': {
    w: 12, h: 12, grip: [-0.6, -3.6], label: 'Hair dryer',
    draw: o => {
      const c = C(o, P.white);
      return path('M-0.8 -0.6Q-2.4 1 -4 -0.4Q-5.2 -1.6 -4 -2.4Q-2.6 -3.4 -4.4 -4.8', 'none', { sw: 0.6 }) 
        + capsule([[-0.6, -6.2], [-0.2, -1.2]], 2.4, c) + rect(-1.4, -5.8, 1.6, 1, P.red, { sw: 0.6, rx: 0.3 }) + rect(-1.4, -4.6, 1.6, 0.8, P.sky, { sw: 0.5, rx: 0.3 })
        + rect(-4, -11.4, 8.4, 5.8, c, { rx: 2.9 }) + circle(-2.2, -8.5, 2.4, dk(c, 0.15), { sw: 0.8 }) + rep(5, i => ln(-3.4, -10 + i * 0.7, -1, -10 + i * 0.7, 0.4))
        + rect(4, -10.8, 2.4, 4.6, P.dark, { rx: 0.8 }) + rep(4, i => ln(4.4 + i * 0.5, -10.2, 4.4 + i * 0.5, -6.8, 0.4, P.gray));
    },
  },
  'flat-iron': {
    w: 7, h: 15, grip: [0, -3], label: 'Flat iron',
    draw: o => {
      const c = C(o, P.dark);
      return path('M0 -0.2Q1.6 0.8 3 -0.4', 'none', { sw: 0.6 }) + rot(-10, 0, -2, rect(-1.6, -14.4, 1.6, 13.4, c, { rx: 0.7 }) + rect(-0.6, -14, 0.8, 5.6, STEEL, { sw: 0.5 }))
        + rot(10, 0, -2, rect(0, -14.4, 1.6, 13.4, c, { rx: 0.7 }) + rect(-0.2, -14, 0.8, 5.6, STEEL, { sw: 0.5 }) + circle(0.8, -5, 0.35, P.red, { sw: 0 }) + rect(0.3, -4, 1, 0.5, P.gray, { sw: 0 }))
        + circle(0, -1.4, 0.9, c, { sw: 0.8 });
    },
  },
  'edge-brush': {
    w: 3, h: 10, grip: [0, -4], label: 'Edge brush',
    draw: o => {
      const c = C(o, P.plum);
      return rot(12, 0, -5, rect(-1.7, -8.9, 1.2, 2.4, P.dark, { rx: 0.2, sw: 0.8 }) + rep(5, i => ln(-1.6, -8.6 + i * 0.45, -0.7, -8.6 + i * 0.45, 0.4, P.gray)) + rect(-0.6, -9, 1.2, 9, c, { rx: 0.5 })
        + rep(8, i => rect(0.5, -3.2 + i * 0.38, 0.9, 0.2, c, { sw: 0.3 })) + ln(-0.2, -6, -0.2, -3.4, 0.5, P.white, 0.4));
    },
  },
  razor: {
    w: 4, h: 8, grip: [0, -2.6], label: 'Razor',
    draw: o => {
      const c = C(o, P.blue);
      return rot(-8, 0, -4, capsule([[0, -0.6], [0, -6]], 1.3, c) + rep(4, i => ln(-0.5, -1.4 - i * 0.8, 0.5, -1.4 - i * 0.8, 0.4, P.white))
        + rect(-1.9, -7.8, 3.8, 1.8, c, { rx: 0.5 }) + rect(-1.6, -7.5, 3.2, 1, STEEL, { sw: 0.5 }) + ln(-1.5, -7.1, 1.5, -7.1, 0.3) + rect(-1.6, -7.9, 3.2, 0.4, P.yellow, { sw: 0 }));
    },
  },
  'shaving-cream': {
    w: 3.6, h: 9.6, grip: [0, -4], label: 'Shaving cream can',
    draw: o => {
      const c = C(o, P.sky);
      return path('M-0.6 -8.6L-0.6 -9.2L0.8 -9.4L1.2 -8.8L0.6 -8.6Z', P.white, { sw: 0.6 }) + path('M-1.6 -7.4Q-1.4 -8.6 0 -8.6Q1.4 -8.6 1.6 -7.4Z', P.white, { sw: 0.8 })
        + rect(-1.7, -7.6, 3.4, 7.6, c, { rx: 0.4 }) + rect(-1.7, -5.8, 3.4, 2.8, P.white, { sw: 0.6 }) + path('M-1 -4.4Q0 -5.4 1 -4.4', 'none', { sw: 0.6, stroke: P.blue })
        + ln(-1.1, -7, -1.1, -0.6, 0.6, P.white, 0.6) + rect(-1.7, -0.6, 3.4, 0.6, STEEL, { sw: 0.6 }) + rect(-1.7, -7.6, 3.4, 0.6, STEEL, { sw: 0.6 });
    },
  },
  deodorant: {
    w: 3.6, h: 7.2, grip: [0, -3], label: 'Deodorant stick',
    draw: o => {
      const c = C(o, P.white), a = P.teal;
      return rect(-1.7, -7.2, 3.4, 2.4, a, { rx: 1 }) + rect(-1.7, -5, 3.4, 4.2, c, { rx: 0.3 }) + rect(-1.7, -3.8, 3.4, 1.2, a, { sw: 0.6 })
        + rect(-1.4, -0.9, 2.8, 0.9, dk(c, 0.2), { rx: 0.2, sw: 0.7 }) + ln(-1.1, -0.8, -1.1, -0.1, 0.3) + ln(0, -0.8, 0, -0.1, 0.3) + ln(1.1, -0.8, 1.1, -0.1, 0.3) + ln(-1.2, -4.6, -1.2, -1.4, 0.5, P.gray, 0.6);
    },
  },
  lotion: {
    w: 4.4, h: 10.4, grip: [0, -4], label: 'Lotion pump bottle',
    draw: o => {
      const c = C(o, P.cream);
      return capsule([[0, -8], [0, -9.6], [1.8, -9.6], [1.9, -9]], 0.6, P.white) + rect(-0.9, -8.2, 1.8, 1, P.white, { sw: 0.7 }) + rect(-1, -9.9, 1.6, 0.8, P.white, { sw: 0.6, rx: 0.2 })
        + path('M-2 -6.4Q-2 -7.4 -1 -7.4L1 -7.4Q2 -7.4 2 -6.4L2 -0.4Q2 0 1.6 0L-1.6 0Q-2 0 -2 -0.4Z', c) + rect(-1.6, -5, 3.2, 3, P.sage, { sw: 0.6 })
        + path('M-0.6 -3.4Q0 -4.6 0.6 -3.4Q0 -2.8 -0.6 -3.4Z', P.green, { sw: 0.4 }) + ln(-1.5, -6.6, -1.5, -5.4, 0.6, P.white, 0.7);
    },
  },
  'hair-grease': {
    w: 6, h: 4, grip: [0, -2], label: 'Jar of hair grease',
    draw: o => {
      const c = C(o, P.green);
      return rect(-2.8, -3, 5.6, 3, P.yellow, { rx: 0.6 }) + rect(-2.4, -2.3, 4.8, 1.8, c, { sw: 0.5 }) + text(0, -0.9, 'HAIR', { size: 1, fill: P.white, weight: 'bold' })
        + rect(-3, -4, 6, 1.2, c, { rx: 0.4 }) + rep(10, i => ln(-2.7 + i * 0.6, -3.9, -2.7 + i * 0.6, -2.9, 0.3, undefined, 0.5)) + ln(-2.5, -2.6, -2.5, -0.4, 0.5, P.white, 0.4);
    },
  },
  bonnet: {
    w: 12, h: 7, grip: [0, -6], label: 'Satin bonnet',
    draw: o => {
      const c = C(o, P.plum);
      return path('M-5.8 -1.6Q-6.6 -7 0 -7Q6.6 -7 5.8 -1.6Z', c) + path('M-3.6 -5.6Q-1 -6.6 2 -6', 'none', { sw: 1.2, stroke: P.white, op: 0.4 })
        + path('M-4.6 -2Q-4 -4.6 -2.6 -6M-1 -1.8Q-1 -4.4 0 -6.6M2 -1.8Q2.8 -4.6 2.4 -6.6M4.6 -2Q4.6 -4 3.8 -5.6', 'none', { sw: 0.5, op: 0.4 })
        + rep(13, i => circle(-6 + i * 1, -1, 1, dk(c, 0.12), { sw: 0.8 })) + rect(-6.2, -1.8, 12.4, 1.6, dk(c, 0.12), { sw: 0 }) + path('M-6.2 -2Q0 -1.2 6.2 -2', 'none', { sw: 0.7 });
    },
  },
  durag: {
    w: 11, h: 17, grip: [0, -16], label: 'Durag',
    draw: o => {
      const c = C(o, P.navy), l = lt(c, 0.2);
      return path('M-2.6 -10.4Q-3.6 -4 -3.2 0L-1.4 0Q-1.6 -5 -1 -10Z', l) + path('M2.6 -10.4Q3.6 -4 2.8 -1L1 -1Q1.6 -5 1 -10Z', l)
        + path('M-0.8 -10Q-0.6 -4 0.8 -2.6L2 -3.2Q0.8 -5.6 0.8 -10Z', c) + path('M-5.2 -9.6Q-5.6 -16.4 0 -16.6Q5.6 -16.4 5.2 -9.6Q0 -8.4 -5.2 -9.6Z', c)
        + stitch('M0 -16.6L0 -9', lt(c, 0.5)) + path('M-3.6 -14.6Q-2.4 -15.8 -0.8 -16', 'none', { sw: 1, stroke: P.white, op: 0.4 }) + rect(-5.4, -10.4, 10.8, 1.4, dk(c, 0.15), { rx: 0.5, sw: 0.9 });
    },
  },
  'hair-rollers': {
    w: 9, h: 5, grip: [0, -2.4], label: 'Hair rollers',
    draw: o => {
      const roll = (x, y, c, l) => rect(x - l / 2, y - 1.1, l, 2.2, c, { rx: 0.4 }) + rep(Math.floor(l / 0.7), i => ln(x - l / 2 + 0.35 + i * 0.7, y - 1.1, x - l / 2 + 0.35 + i * 0.7, y + 1.1, 0.35, undefined, 0.5)) + ellipse(x + l / 2, y, 0.5, 1.1, dk(c, 0.2), { sw: 0.6 });
      return roll(-1.4, -1.1, C(o, P.pink), 5) + roll(2, -1.1, P.sky, 4.4) + roll(0.2, -3.3, P.yellow, 5);
    },
  },
  'nail-clippers': {
    w: 6, h: 2.6, grip: [0, -1.3], label: 'Nail clippers',
    draw: o => path('M-3 -0.4L2.4 -0.4Q2.8 -0.4 2.8 -0.9L2.8 -1.2L-3 -1.4Z', STEEL, { sw: 0.7 }) + path('M-3 -1.4L2.6 -1.4Q2.9 -1.4 2.9 -1.8L-2.4 -2.4Q-3 -2.4 -3 -1.4Z', lt(STEEL, 0.3), { sw: 0.7 })
      + path('M-2.8 -2.3Q0 -3.4 2.6 -2.6L2.6 -2.2Q0 -2.8 -2.6 -1.9Z', STEEL, { sw: 0.7 }) + circle(-2.6, -2.4, 0.35, STEEL, { sw: 0.5 }) + circle(-2.4, -0.9, 0.3, 'none', { sw: 0.4 }),
  },

  // ---- health and medical -------------------------------------------------------------
  inhaler: {
    w: 5, h: 7, grip: [-0.6, -3], label: 'Asthma inhaler',
    draw: o => {
      const c = C(o, P.blue);
      return rect(-1.8, -7, 2.6, 4.4, STEEL, { rx: 1 }) + ln(-1.2, -6.4, -1.2, -3.2, 0.6, P.white, 0.6)
        + path('M-2.4 -4L1.4 -4L1.4 -1.6L3.6 -1.6Q4.2 -1.6 4.2 -1L4.2 0L-1.8 0Q-2.4 0 -2.4 -0.6Z', c) + rect(3.6, -1.4, 0.6, 1.2, dk(c, 0.3), { sw: 0.5 })
        + ln(-1.8, -3.4, -1.8, -0.8, 0.6, P.white, 0.5) + rect(-1.4, -3.2, 2.2, 1.2, P.white, { sw: 0.4, rx: 0.2 });
    },
  },
  thermometer: {
    w: 3, h: 9, grip: [0, -3], label: 'Digital thermometer',
    draw: o => rot(10, 0, -4, path('M-0.9 -0.4L-0.9 -7Q-0.9 -8.4 0 -8.4Q0.9 -8.4 0.9 -7L0.9 -0.4Q0.9 0 0.5 0L-0.5 0Q-0.9 0 -0.9 -0.4Z', P.white)
      + rect(-0.6, -6.6, 1.2, 2.2, mix(P.sage, P.white, 0.3), { sw: 0.5, rx: 0.2 }) + text(0, -5.2, '98.6', { size: 0.5, rot: -90 })
      + circle(0, -3.4, 0.4, C(o, P.blue), { sw: 0.4 }) + path('M-0.4 -8.2Q0 -9.4 0.4 -8.2', STEEL, { sw: 0.6 }) + rect(-0.9, -1.6, 1.8, 1.6, C(o, P.blue), { sw: 0.6, rx: 0.3 })),
  },
  'bandage-box': {
    w: 7, h: 8.4, grip: [0, -3], label: 'Box of adhesive bandages',
    draw: o => {
      const c = C(o, P.red), tan = mix(P.sand, P.rose, 0.4);
      return rot(-12, 0, -7, rect(-0.6, -9, 5.4, 1.6, tan, { rx: 0.8, sw: 0.8 }) + rect(1.2, -9, 1.8, 1.6, lt(tan, 0.3), { sw: 0.5 }) + rep(3, i => circle(0.2 + i * 0.4, -8.2, 0.1, INK, { sw: 0 })))
        + rect(-2.8, -7, 5.6, 7, P.white) + rect(-2.8, -7, 5.6, 1.6, c, { sw: 0 }) + rect(-2.8, -1.4, 5.6, 1.4, c, { sw: 0 }) + rect(-2.8, -7, 5.6, 7, 'none')
        + rect(-1.8, -4.8, 3.6, 2, tan, { rx: 1, sw: 0.7 }) + rect(-0.6, -4.8, 1.2, 2, lt(tan, 0.3), { sw: 0.5 }) + rect(1.5, -6.6, 0.9, 0.9, c, { sw: 0 }) + ln(1.95, -6.5, 1.95, -5.8, 0.4, P.white) + ln(1.6, -6.15, 2.3, -6.15, 0.4, P.white);
    },
  },
  'first-aid-kit': {
    w: 14, h: 12, grip: [0, -11.4], label: 'First-aid kit',
    draw: o => {
      const c = C(o, P.red);
      return capsule([[-3, -9], [-3, -11.4], [3, -11.4], [3, -9]], 1, P.dark) + rect(-7, -9.4, 14, 9.4, c, { rx: 1.4 }) + ln(-7, -6.4, 7, -6.4, 0.8)
        + rect(-3.6, -8.6, 1.4, 1.6, P.white, { sw: 0.6, rx: 0.3 }) + rect(2.2, -8.6, 1.4, 1.6, P.white, { sw: 0.6, rx: 0.3 })
        + rect(-1, -5.6, 2, 4.8, P.white, { sw: 0.7 }) + rect(-2.4, -4.2, 4.8, 2, P.white, { sw: 0.7 }) + rect(-0.9, -4.1, 1.8, 1.8, P.white, { sw: 0 })
        + ln(-6.2, -8.6, -6.2, -1, 0.8, P.white, 0.35);
    },
  },
  'pill-bottle': {
    w: 3.6, h: 6.2, grip: [0, -2.4], label: 'Prescription pill bottle',
    draw: o => rect(-1.6, -4.8, 3.2, 4.8, mix(C(o, P.orange), P.white, 0.15), { rx: 0.4 }) + rect(-1.6, -3.9, 3.2, 2.6, P.white, { sw: 0.6 }) + text(0, -3, 'Rx', { size: 0.9, weight: 'bold' })
      + ln(-1.2, -2.3, 1.2, -2.3, 0.35) + ln(-1.2, -1.8, 0.8, -1.8, 0.35) + ln(-1.2, -4.4, -1.2, -0.6, 0.5, P.white, 0.5)
      + rect(-1.9, -6.2, 3.8, 1.6, P.white, { rx: 0.3 }) + rep(5, i => ln(-1.4 + i * 0.7, -5.9, -1.4 + i * 0.7, -4.9, 0.35)),
  },
  'blood-pressure-cuff': {
    w: 13, h: 8, grip: [3, -4], label: 'Blood pressure monitor',
    draw: o => {
      const c = C(o, P.navy);
      return path('M-1 -2.6Q0 -0.6 1.4 -1.4', 'none', { sw: 0.6 }) + capsule([[-1.2, -2.6], [-2.6, -3.2]], 0.3, P.gray)
        + rect(-6.6, -5.4, 5.8, 5.4, c, { rx: 1.4 }) + rect(-6, -3.4, 4.6, 2.4, P.gray, { sw: 0.6, rx: 0.3 }) + rect(-6.6, -5.4, 2, 5.4, dk(c, 0.2), { rx: 1, sw: 0.8 })
        + rect(1, -7.8, 5.6, 7.8, P.white, { rx: 0.9 }) + rect(1.6, -7, 4.4, 3.4, mix(P.sage, P.white, 0.3), { sw: 0.6, rx: 0.3 })
        + text(3.8, -5.4, '120', { size: 1.2, weight: 'bold' }) + text(3.8, -4, '80', { size: 1, weight: 'bold' }) + circle(3.8, -1.8, 0.9, P.blue, { sw: 0.6 }) + circle(5.6, -2.8, 0.3, P.red, { sw: 0 });
    },
  },
  'glucose-meter': {
    w: 7, h: 6.4, grip: [-1, -3], label: 'Glucose meter',
    draw: o => {
      const c = C(o, P.white);
      return rect(-3, -6, 4, 6, c, { rx: 1 }) + rect(-2.5, -5.4, 3, 2.4, mix(P.sage, P.white, 0.2), { sw: 0.6, rx: 0.3 }) + text(-1, -3.7, '104', { size: 1.1, weight: 'bold' })
        + circle(-1.9, -1.6, 0.45, P.blue, { sw: 0.4 }) + circle(-0.1, -1.6, 0.45, P.blue, { sw: 0.4 }) + rect(-1.6, -6.9, 1.2, 1.2, P.white, { sw: 0.5 }) + rect(-1.5, -7.4, 1, 0.6, P.yellow, { sw: 0.4 })
        + rot(-20, 3, -2, rect(2.2, -6.2, 1.4, 6, P.plum, { rx: 0.6 }) + rect(2.4, -6.8, 1, 0.8, P.gray, { sw: 0.5 }) + rect(2.3, -2, 1.2, 0.6, P.white, { sw: 0.4 }));
    },
  },
  'eye-drops': {
    w: 2.4, h: 5.6, grip: [0, -2], label: 'Eye drops',
    draw: o => path('M-1.1 -3.6Q-1.1 -4.2 -0.4 -4.4L-0.3 -5.4Q0 -5.7 0.3 -5.4L0.4 -4.4Q1.1 -4.2 1.1 -3.6L1.1 -0.3Q1.1 0 0.8 0L-0.8 0Q-1.1 0 -1.1 -0.3Z', P.white)
      + rect(-1.1, -3, 2.2, 1.8, C(o, P.teal), { sw: 0.5 }) + path('M0 -2.6Q-0.5 -2 0 -1.6Q0.5 -2 0 -2.6Z', P.white, { sw: 0.3 }) + circle(0, -6.2, 0.25, P.sky, { sw: 0.3 }),
  },
  'face-mask': {
    w: 11, h: 6.4, grip: [-4.8, -3.6], label: 'Face mask',
    draw: o => {
      const c = C(o, mix(P.sky, P.white, 0.25));
      return path('M-3.4 -5.4Q-6.4 -6.6 -5.6 -3.4Q-5.2 -1 -3.4 -1.2M3.4 -5.4Q6.4 -6.6 5.6 -3.4Q5.2 -1 3.4 -1.2', 'none', { sw: 0.8 })
        + path('M-3.6 -5.8Q0 -6.6 3.6 -5.8L3.6 -1Q0 0.4 -3.6 -1Z', c) + rep(3, i => path(`M-3.6 ${-4.6 + i * 1.3}Q0 ${-5.2 + i * 1.5} 3.6 ${-4.6 + i * 1.3}`, 'none', { sw: 0.5, op: 0.5 }))
        + rect(-1.6, -6.1, 3.2, 0.5, P.white, { sw: 0.4, rx: 0.2 });
    },
  },
  'hand-sanitizer': {
    w: 3.4, h: 7, grip: [0, -3], label: 'Hand sanitizer',
    draw: o => {
      const c = C(o, P.sky);
      return rect(-1.1, -7, 2.2, 1.4, P.white, { rx: 0.4, sw: 0.8 }) + ln(-1.1, -6.3, 1.1, -6.3, 0.4) + path('M-1.6 -5.2Q-1.6 -5.8 -1 -5.8L1 -5.8Q1.6 -5.8 1.6 -5.2L1.6 -0.4Q1.6 0 1.2 0L-1.2 0Q-1.6 0 -1.6 -0.4Z', lt(c, 0.5))
        + path('M-1.3 -3.8L1.3 -3.8L1.3 -0.4Q1.3 -0.3 1.1 -0.3L-1.1 -0.3Q-1.3 -0.3 -1.3 -0.4Z', c, { sw: 0 }) + circle(-0.4, -2.4, 0.25, P.white, { sw: 0 }) + circle(0.5, -1.4, 0.2, P.white, { sw: 0 })
        + rect(-1.2, -3.4, 2.4, 1, P.white, { sw: 0.4 }) + path('M-1.6 -5.2Q-1.6 -5.8 -1 -5.8L1 -5.8Q1.6 -5.8 1.6 -5.2L1.6 -0.4Q1.6 0 1.2 0L-1.2 0Q-1.6 0 -1.6 -0.4Z', 'none');
    },
  },
  crutches: {
    w: 14, h: 64, grip: [0, -36], ground: true, label: 'Crutches',
    draw: o => {
      const c = C(o, STEEL), one = () => capsule([[0, -0.8], [0, -26], [-2.2, -30], [-2.6, -61]], 0.8, c) + capsule([[0, -26], [2.2, -30], [2.6, -61]], 0.8, c)
        + rect(-3.6, -63.4, 7.2, 2.6, P.dark, { rx: 1.3 }) + rect(-3, -37, 6, 1.8, P.dark, { rx: 0.8 }) + rect(-0.8, -1.6, 1.6, 1.6, P.dark, { rx: 0.4, sw: 1 })
        + rep(5, i => circle(0, -6 - i * 2, 0.22, INK, { sw: 0 }));
      return mv(-3.4, 0, rot(-3, 0, 0, one())) + mv(3.4, 0, rot(3, 0, 0, one()));
    },
  },
  walker: {
    w: 26, h: 50, grip: [-7, -48], ground: true, label: 'Walker',
    draw: o => {
      const c = C(o, STEEL), side = (op) => capsule([[-8, -1.8], [-7, -48], [7, -48], [8, -3.6]], 0.9, c) + capsule([[-7.6, -22], [7.6, -22]], 0.7, c)
        + rect(-9, -49.2, 5, 2.4, P.dark, { rx: 1.1 }) + circle(8, -2.4, 2.4, P.dark, { sw: 1 }) + circle(8, -2.4, 0.7, P.gray, { sw: 0 })
        + circle(-8, -1.8, 1.8, mix(P.yellow, P.green, 0.25), { sw: 1 }) + path('M-9.6 -1.6Q-8 -2.6 -6.4 -1.4', 'none', { sw: 0.4, stroke: P.white });
      return mv(3.4, -2.2, g(side(), { op: 0.75 })) + capsule([[-6.6, -46], [-3.4, -48.2]], 0.6, c) + capsule([[6.8, -46], [10, -48.2]], 0.6, c) + side();
    },
  },
  wheelchair: {
    w: 40, h: 54, grip: [-14.6, -53], ground: true, label: 'Wheelchair',
    draw: o => {
      const c = C(o, P.blue), rim = (x, y, r) => circle(x, y, r, 'none', { sw: 2.6 }) + circle(x, y, r - 1.4, 'none', { sw: 0.7, stroke: STEEL })
        + rep(12, i => { const a = i * 15 * Math.PI / 180; return ln(x + Math.cos(a) * (r - 1.6), y + Math.sin(a) * (r - 1.6), x - Math.cos(a) * (r - 1.6), y - Math.sin(a) * (r - 1.6), 0.4, STEEL); }) + circle(x, y, 1.4, P.gray, { sw: 0.8 });
      return mv(2.6, -1.6, g(rim(-4, -17, 17), { op: 0.5 }))
        + capsule([[-12, -29], [-13.6, -51], [-15.6, -53]], 1, c) + capsule([[-15.6, -53], [-14.2, -53]], 1.6, P.dark)
        + poly([[-12.6, -32], [-13.4, -48], [-11, -48], [-10.2, -32]], P.dark, { sw: 1 }) + rect(-12.4, -31, 20, 3, P.dark, { rx: 0.8 })
        + capsule([[-12, -28.6], [8, -28.6], [12.6, -9], [17.6, -8]], 1, c) + rect(14.6, -9.4, 5.8, 1.4, P.dark, { sw: 0.8, rx: 0.3 })
        + capsule([[-10, -36], [4, -36], [6, -29]], 1, c) + rect(-8, -37, 10, 1.8, P.dark, { rx: 0.8, sw: 0.9 })
        + capsule([[8, -28], [15.8, -6]], 0.7, c) + capsule([[15.8, -6], [16, -3.6]], 0.6, c) + circle(16, -3.4, 3.4, P.dark, { sw: 1.2 }) + circle(16, -3.4, 1, P.gray, { sw: 0 })
        + rim(-4, -17, 17) + capsule([[-4, -17], [-12, -28.6]], 0.7, c);
    },
  },
  'hearing-aid-case': {
    w: 6, h: 4.6, grip: [0, -1.2], label: 'Hearing aid case',
    draw: o => {
      const c = C(o, P.dark), aid = (x) => path(`M${x - 0.6} -2.6Q${x - 1} -4.2 ${x} -4.4Q${x + 1} -4.2 ${x + 0.6} -2.6Z`, SKIN[1], { sw: 0.6 }) + capsule([[x + 0.4, -4.2], [x + 1, -4.6], [x + 1.2, -3.8]], 0.12, mix(P.sky, P.white, 0.4));
      return path('M-2.8 -2.2Q-2.8 -4.6 0 -4.6Q2.8 -4.6 2.8 -2.2Z', dk(c, 0.2)) + path('M-2.3 -2.2Q-2.3 -4 0 -4Q2.3 -4 2.3 -2.2Z', P.sand, { sw: 0.5 })
        + aid(-1) + aid(1) + path('M-2.8 -2.2L2.8 -2.2Q2.8 0 0 0Q-2.8 0 -2.8 -2.2Z', c) + ln(-1.8, -1.2, 1.8, -1.2, 0.4, P.white, 0.3);
    },
  },
  'knee-brace': {
    w: 7, h: 12, grip: [0, -10], label: 'Knee brace',
    draw: o => {
      const c = C(o, P.dark);
      return path('M-3 -12Q-3.6 -6 -2.4 0L2.4 0Q3.6 -6 3 -12Z', c) + ellipse(0, -6, 1.3, 1.6, P.cream, { sw: 0.9 }) + ellipse(0, -6, 1.9, 2.2, 'none', { sw: 0.6, stroke: P.gray })
        + rect(-3.4, -10.6, 6.8, 1.6, P.gray, { sw: 0.8, rx: 0.4 }) + rect(-3.3, -2.8, 6.6, 1.6, P.gray, { sw: 0.8, rx: 0.4 })
        + ln(-2.9, -8.8, -2.6, -3.2, 0.8, STEEL) + ln(2.9, -8.8, 2.6, -3.2, 0.8, STEEL) + ln(-2.6, -11.4, 2.6, -11.4, 0.4, P.white, 0.3);
    },
  },
  'cough-syrup': {
    w: 3.6, h: 8.4, grip: [0, -3], label: 'Cough syrup',
    draw: o => {
      const c = C(o, P.red), amber = mix(P.wood, P.rust, 0.4);
      return path('M-1.6 -5.4Q-1.6 -6.2 -0.8 -6.4L-0.8 -6.8L0.8 -6.8L0.8 -6.4Q1.6 -6.2 1.6 -5.4L1.6 -0.3Q1.6 0 1.3 0L-1.3 0Q-1.6 0 -1.6 -0.3Z', amber)
        + rect(-1.6, -4.4, 3.2, 3, P.white, { sw: 0.5 }) + rect(-1.6, -4.4, 3.2, 0.9, c, { sw: 0.5 }) + ln(-1.1, -2.8, 1.1, -2.8, 0.35) + ln(-1.1, -2.2, 0.6, -2.2, 0.35)
        + poly([[-1.1, -8.4], [1.1, -8.4], [0.9, -6.6], [-0.9, -6.6]], lt(P.sky, 0.6), { sw: 0.6 }) + rep(3, i => ln(-0.8, -8 + i * 0.45, -0.3, -8 + i * 0.45, 0.3));
    },
  },
  'ice-pack': {
    w: 8.6, h: 6, grip: [-3, -3], label: 'Gel ice pack',
    draw: o => {
      const c = C(o, P.sky);
      return rect(-4.2, -5.6, 8.4, 5.6, lt(c, 0.3), { rx: 0.4 }) + rect(-3.4, -4.8, 6.8, 4, c, { rx: 1.4, sw: 0.7 })
        + rep(14, i => ln(-4 + i * 0.6, -5.6, -4 + i * 0.6, -5.1, 0.3, undefined, 0.6)) + rep(14, i => ln(-4 + i * 0.6, -0.5, -4 + i * 0.6, 0, 0.3, undefined, 0.6))
        + circle(-1.2, -3.2, 0.4, P.white, { sw: 0, op: 0.7 }) + circle(1.4, -2.2, 0.3, P.white, { sw: 0, op: 0.7 }) + path('M-2.6 -4.2Q-1 -4.6 0.4 -4.2', 'none', { sw: 0.7, stroke: P.white, op: 0.6 });
    },
  },
  'arm-sling': {
    w: 13, h: 24, grip: [0, -23.6], label: 'Arm sling',
    draw: o => {
      const c = C(o, P.blue);
      return capsule([[-5, -9], [-2, -23.4], [2, -23.4], [5.6, -9.6]], 0.9, P.dark) + rect(1.6, -19, 2.2, 1.8, STEEL, { sw: 0.7, rx: 0.3 })
        + path('M-6.4 -10Q0 -11 6.4 -10L5.6 -1.4Q5 0 3.6 0L-5 0Q-6.4 0 -6.4 -1.4Z', c) + path('M-6.4 -10Q0 -11 6.4 -10Q0 -8.4 -6.4 -10Z', dk(c, 0.3), { sw: 0.8 })
        + stitch('M-5.8 -1.2L4.8 -1.2M-5.8 -8.6L5.8 -8.6', lt(c, 0.5)) + rect(-6.8, -6.6, 1.6, 2, P.dark, { sw: 0.7, rx: 0.3 });
    },
  },
  'wrist-brace': {
    w: 5, h: 10, grip: [0, -5], label: 'Wrist brace',
    draw: o => {
      const c = C(o, P.dark);
      return path('M-2.2 0L-2.4 -7Q-2.6 -8.6 -1.6 -9.2L-0.6 -10L1.8 -9.6Q2.6 -8.8 2.4 -7L2.2 0Z', c) + path('M-1.6 -9.2Q-2.8 -9.4 -2.6 -8.4L-2.4 -7.6', 'none', { sw: 0.8 })
        + rep(3, i => rect(-2.6, -7.4 + i * 2.6, 5.2, 1.4, P.gray, { sw: 0.7, rx: 0.3 }) + rect(1.2, -7.4 + i * 2.6, 1.4, 1.4, mix(P.gray, P.white, 0.4), { sw: 0.5 }))
        + ln(0, -9.4, 0, -0.4, 0.4, P.gray, 0.5);
    },
  },
  'contact-lens-case': {
    w: 6, h: 2.8, grip: [0, -1], label: 'Contact lens case',
    draw: o => rect(-1, -1.2, 2, 0.8, P.white, { sw: 0.6 }) + [-1.8, 1.8].map((x, i) => rect(x - 1.2, -2.6, 2.4, 2.6, i ? C(o, P.green) : P.white, { rx: 0.4 }) + rep(5, k => ln(x - 0.9 + k * 0.45, -2.5, x - 0.9 + k * 0.45, -1.9, 0.3)) + text(x, -0.7, i ? 'R' : 'L', { size: 1, weight: 'bold', fill: i ? P.white : INK })).join(''),
  },

  // ---- faith and culture -------------------------------------------------------------
  'prayer-cap': {
    w: 10, h: 6, grip: [0, -3], label: 'Prayer cap (kufi)',
    draw: o => {
      const c = C(o, P.white);
      return path('M-4.8 0L-4.8 -4.2Q-4.6 -6 0 -6Q4.6 -6 4.8 -4.2L4.8 0Q0 0.8 -4.8 0Z', c) + path('M-4.8 -4.2Q0 -2.8 4.8 -4.2', 'none', { sw: 0.7 })
        + rep(9, i => circle(-4 + i * 1, -2, 0.3, 'none', { sw: 0.4, op: 0.6 })) + rep(8, i => path(`M${-3.6 + i * 1} -1Q${-3.1 + i * 1} -0.4 ${-2.6 + i * 1} -1`, 'none', { sw: 0.4, op: 0.5 }))
        + rep(5, i => circle(-2 + i * 1, -5.1 + (i === 0 || i === 4 ? 0.2 : 0), 0.3, 'none', { sw: 0.4, op: 0.6 })) + ln(-4.4, -3.2, 4.4, -3.2, 0.4, undefined, 0.3);
    },
  },
  'folded-hijab': {
    w: 13, h: 7, grip: [0, -3], label: 'Folded hijab',
    draw: o => {
      const c = C(o, P.plum);
      return path('M5.4 -3Q7 -2 6.6 0.6L5.4 0.4Q5.6 -1.4 4.6 -2.2Z', dk(c, 0.1), { sw: 0.8 })
        + rect(-6, -2.6, 12, 2.6, dk(c, 0.1), { rx: 1.2 }) + rect(-6.2, -4.8, 12.2, 2.4, c, { rx: 1.2 }) + rect(-5.8, -6.8, 11.4, 2.2, lt(c, 0.1), { rx: 1.1 })
        + rep(8, i => circle(-4.8 + i * 1.3, -5.7, 0.3, P.white, { sw: 0, op: 0.8 })) + crease('M-4 -3.6Q0 -3.2 4 -3.6M-4 -1.4Q0 -1 4 -1.4', 0.35)
        + path('M-5.2 -6.2Q-3 -6.6 -1 -6.4', 'none', { sw: 0.8, stroke: P.white, op: 0.4 });
    },
  },
  'tallit-bag': {
    w: 12, h: 10, grip: [0, -5], label: 'Tallit bag',
    draw: o => {
      const c = C(o, P.navy), tri = (s) => poly([[0, -6.6 + s * 0], [1.7, -3.7], [-1.7, -3.7]].map(([x, y]) => s ? [x, -10.3 - y] : [x, y]), 'none', { sw: 0 });
      return rect(-6, -9.6, 12, 9.6, c, { rx: 1 }) + ln(-5.6, -9, 5.6, -9, 0.8, GOLD, 1, '0.5 0.4') + rect(4, -9.8, 1, 2, GOLD, { sw: 0.5, rx: 0.3 })
        + capsule([[0, -7], [1.9, -3.7], [-1.9, -3.7], [0, -7]], 0.35, GOLD) + capsule([[0, -2.6], [1.9, -5.9], [-1.9, -5.9], [0, -2.6]], 0.35, GOLD)
        + rect(-5.2, -1.6, 10.4, 0.7, GOLD, { sw: 0.4 }) + rect(-6, -9.6, 12, 9.6, 'none', { rx: 1 }) + tri(0);
    },
  },
  rosary: {
    w: 8, h: 15, grip: [0, -14.4], label: 'Rosary',
    draw: o => {
      const c = C(o, P.white), pts = arc(0, -10.4, 3.4, 4, 0, 360, 40).slice(0, 40);
      return capsule(arc(0, -10.4, 3.4, 4, 0, 360, 40), 0.12, STEEL) + capsule([[0, -6.4], [0, -2.8]], 0.12, STEEL)
        + pts.map(([x, y], i) => i === 10 ? '' : circle(x, y, i % 10 === 0 ? 0.55 : 0.4, i % 10 === 0 ? P.sky : c, { sw: 0.5 })).join('')
        + [-5.6, -4.6, -3.8].map(y => circle(0, y, 0.4, c, { sw: 0.5 })).join('') + circle(0, -6.6, 0.6, STEEL, { sw: 0.5 })
        + rect(-0.3, -2.8, 0.6, 2.8, STEEL, { sw: 0.6 }) + rect(-1, -2.1, 2, 0.6, STEEL, { sw: 0.6 });
    },
  },
  mala: {
    w: 9, h: 16, grip: [0, -15.4], label: 'Mala beads',
    draw: o => {
      const c = C(o, mix(P.wood, P.sand, 0.3)), pts = arc(0, -10, 3.8, 5, 90, 450, 54).slice(1, 54);
      return pts.map(([x, y]) => circle(x, y, 0.42, c, { sw: 0.45 })).join('') + circle(0, -4.6, 0.75, P.red, { sw: 0.6 })
        + rect(-0.4, -3.9, 0.8, 0.8, GOLD, { sw: 0.4 }) + path('M-0.5 -3.1L0.5 -3.1L1.3 0L-1.3 0Z', P.orange, { sw: 0.8 }) + rep(4, i => ln(-0.7 + i * 0.45, -2.6, -0.95 + i * 0.6, -0.2, 0.35, undefined, 0.6));
    },
  },
  kippah: {
    w: 8, h: 3, grip: [0, -1.4], label: 'Kippah',
    draw: o => {
      const c = C(o, P.navy);
      return path('M-3.8 0Q-3.6 -2.8 0 -2.9Q3.6 -2.8 3.8 0Q0 0.6 -3.8 0Z', c) + path('M-3.5 -0.9Q0 -0.2 3.5 -0.9L3.7 -0.2Q0 0.4 -3.7 -0.2Z', GOLD, { sw: 0.5 })
        + rep(6, i => circle(-2.6 + i * 1.04, -0.55 + Math.abs(i - 2.5) * -0.03, 0.18, c, { sw: 0 })) + path('M-2 -2.2Q0 -2.8 1.6 -2.4', 'none', { sw: 0.7, stroke: P.white, op: 0.35 });
    },
  },
  'head-wrap': {
    w: 12, h: 10, grip: [0, -5], label: 'Tied head wrap',
    draw: o => {
      const c = C(o, P.orange), pr = (x, y) => circle(x, y, 0.7, P.navy, { sw: 0 }) + circle(x, y, 0.3, P.yellow, { sw: 0 });
      return path('M-5.6 0Q-6.4 -6.6 -1 -7.4Q5 -8 5.8 -2Q6 -0.4 5.2 0Z', c) + [[-3.4, -4.4], [-0.6, -5.8], [2.6, -5], [4, -2.2], [-1.6, -2], [1.4, -2.6], [-4.4, -1.4]].map(([x, y]) => pr(x, y)).join('')
        + path('M-5.4 -2.2Q0 -4.6 5.6 -2.6M-5 -4.6Q-1 -6.8 4.4 -5.6', 'none', { sw: 0.7, op: 0.55 })
        + path('M0.6 -6.6Q-2.6 -10 -3.4 -8Q-3.2 -6.4 0.4 -6.4Z', c, { sw: 1 }) + path('M1.2 -6.6Q3.8 -10.2 4.8 -8.4Q4.6 -6.8 1.2 -6.2Z', c, { sw: 1 }) + circle(0.8, -6.6, 1, dk(c, 0.15), { sw: 0.9 })
        + pr(-2, -8) + pr(3.6, -8.2);
    },
  },
};
